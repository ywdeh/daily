// The screens of a session.
//   intro      meet a new item
//   pick       choose its meaning            pick_text  choose the phrase for a meaning
//   type       write it                      tiles      build the sentence from words
//   match      pair up words and meanings    gap        fill it into its example sentence
import { course_by_id } from './courses/index.js';
import { progress_of, due_items } from './progress.js';
import { clean } from './check_answer.js';

/** @typedef {import('./build_course.js').Item} Item */
/** @typedef {{ kind: string, item?: Item, items?: Item[], options?: string[], tiles?: string[], before?: string, after?: string, review?: boolean }} Step */

const shuffle = (list) => {
	const copy = [...list];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
};
const sample = (list, n) => shuffle(list).slice(0, n);

/** Other answers like this one, from its unit first, to choose between. */
function look_alikes(item, n, side) {
	const course = course_by_id[item.course];
	const alike = (other) => other.id !== item.id && other.reading === item.reading && other.sentence === item.sentence && other[side] !== item[side];
	const pool = [...shuffle(course.unit_by_id[item.unit].items.filter(alike)), ...shuffle(course.items.filter(alike))];
	return [...new Set(pool.map((other) => other[side]))].slice(0, n);
}

const words_of = (text) => text.normalize('NFC').replace(/[.,!?;:"“”„'’()…–—-]/g, ' ').split(/\s+/).filter(Boolean);

const pick = (item) => ({ kind: 'pick', item, options: shuffle([item.meaning, ...look_alikes(item, 3, 'meaning')]) });
const pick_text = (item) => ({ kind: 'pick_text', item, options: shuffle([item.text, ...look_alikes(item, 3, 'text')]) });
const type = (item) => ({ kind: 'type', item });
function tiles(item) {
	const own = words_of(item.text);
	const unit_items = course_by_id[item.course].unit_by_id[item.unit].items;
	const extra = shuffle(unit_items.filter((other) => other.sentence && other.id !== item.id).flatMap((other) => words_of(other.text)))
		.filter((word, i, all) => !own.some((o) => clean(o) === clean(word)) && all.findIndex((w) => clean(w) === clean(word)) === i)
		.slice(0, 3);
	return { kind: 'tiles', item, tiles: shuffle([...own, ...extra]) };
}

/** A review question: harder once the item has settled in. */
const recall = (item, box) => (item.sentence ? tiles(item) : box > 0 ? type(item) : item.reading ? pick(item) : pick_text(item));

/** A lesson: a short warm-up, each new item met then practised, a matching round, two to write. */
export function lesson_steps(data, course, lesson_id, today) {
	const items = course.lesson_by_id[lesson_id].items;
	const progress = progress_of(data, course.id);
	const fresh = new Set(items.map((i) => i.id));
	const warm_up = due_items(course, progress, today, 2).filter((i) => !fresh.has(i.id));
	/** @type {Step[]} */
	const steps = warm_up.map((i) => ({ ...recall(i, progress.items[i.id].box), review: true }));
	const practise = (item, k) => (item.sentence ? tiles(item) : k % 2 ? pick_text(item) : pick(item));
	items.forEach((item, k) => {
		steps.push({ kind: 'intro', item });
		if (k > 0) steps.push(practise(items[k - 1], k - 1));
	});
	steps.push(practise(items.at(-1), items.length - 1));
	steps.push({ kind: 'match', items: sample(items, Math.min(5, items.length)) });
	const writable = items.filter((i) => !i.sentence);
	for (const item of sample(writable.length ? writable : items, 2)) steps.push(item.sentence ? tiles(item) : type(item));
	return steps;
}

/** A checkpoint: up to ten questions from the unit, no new words. 8 in 10 passes. */
export const pass_mark = 0.8;
export function checkpoint_steps(course, unit_id) {
	return sample(course.unit_by_id[unit_id].items, 10).map((item, k) => (item.sentence ? tiles(item) : k % 3 === 2 ? pick_text(item) : type(item)));
}

/**
 * Fill the gap: the example sentence with the item cut out where it stands.
 * @param {Item} item
 */
function gap(item) {
	const at = item.example.toLowerCase().indexOf(item.text.toLowerCase());
	return { kind: 'gap', item, before: item.example.slice(0, at), after: item.example.slice(at + item.text.length) };
}

/**
 * From a range (no path): ten at most, what's due among `units` first (weakest first),
 * then a few new ones (each met, then asked a little later), then, if that's still short,
 * some you know. Something you know well is asked harder: written into its sentence.
 * @param {string[]} unit_ids
 */
export function range_steps(data, course, unit_ids, today) {
	const progress = progress_of(data, course.id);
	const pool = unit_ids.flatMap((id) => course.unit_by_id[id].items);
	const in_pool = new Set(pool.map((i) => i.id));
	const due = due_items(course, progress, today).filter((i) => in_pool.has(i.id)).slice(0, 7);
	const fresh = shuffle(pool.filter((i) => !progress.items[i.id])).slice(0, Math.min(4, 10 - due.length));
	const chosen = new Set([...due, ...fresh].map((i) => i.id));
	const known = sample(pool.filter((i) => progress.items[i.id] && !chosen.has(i.id)), 10 - due.length - fresh.length);
	const ask = (item) => {
		const box = progress.items[item.id]?.box ?? 0;
		if (item.sentence) return tiles(item);
		if (box === 0) return Math.random() < 0.5 ? pick_text(item) : pick(item);
		return item.example && Math.random() < 0.75 ? gap(item) : type(item);
	};
	/** @type {Step[]} */
	const steps = [];
	const first_ask = (item) => (item.sentence ? tiles(item) : pick_text(item));
	fresh.forEach((item, k) => {
		steps.push({ kind: 'intro', item });
		if (k > 0) steps.push(first_ask(fresh[k - 1]));
	});
	if (fresh.length) steps.push(first_ask(fresh.at(-1)));
	for (const item of shuffle([...due, ...known])) steps.push({ ...ask(item), review: true });
	return steps;
}

/** Practice: what's due, weakest first, ten at most. */
export function practice_steps(data, course, today) {
	const progress = progress_of(data, course.id);
	let items = due_items(course, progress, today, 10);
	if (!items.length) items = sample(Object.keys(progress.items).map((id) => course.item_by_id[id]).filter(Boolean), 10);
	return items.map((item) => recall(item, progress.items[item.id].box));
}
