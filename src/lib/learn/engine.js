// How lessons, checkpoints and practice are put together, and how answers are checked.
import { ITEMS, UNIT, LESSON, PATH } from './course.js';

/** @typedef {import('./course.js').Item} Item */
/**
 * One screen of a session.
 *  intro: meet a new item.  pick: choose the meaning.  pickSr: choose the Serbian.
 *  type: write it.  tiles: build the sentence from words.  match: pair them up.
 * @typedef {{ kind: 'intro' | 'pick' | 'pickSr' | 'type' | 'tiles' | 'match', item?: Item, items?: Item[], options?: string[], tiles?: string[], review?: boolean }} Step
 */

// ---------------------------------------------------------------- checking

/** Lowercase, no punctuation, single spaces. */
export const clean = (s) =>
	String(s ?? '')
		.normalize('NFC')
		.toLowerCase()
		.replace(/[.,!?¿¡;:"“”„'’()…–—-]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Without Serbian marks, for keyboards that don't have them: č ć → c, š → s, ž → z, đ → dj. */
export const fold = (s) =>
	clean(s).replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'dj').replace(/dž/g, 'dz');

function distance(a, b) {
	if (Math.abs(a.length - b.length) > 1) return 2;
	const row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		let prev = row[0];
		row[0] = i;
		for (let j = 1; j <= b.length; j++) {
			const tmp = row[j];
			row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
			prev = tmp;
		}
	}
	return row[b.length];
}

/** What a typed or built answer should match: the Serbian (and its alternatives), or for reading, the Latin. */
export const targets = (item) => (item.read ? [item.en] : [item.sr, ...item.alt]);

/**
 * 'right': spot on. 'close': only the marks or one letter off, which still counts.
 * 'wrong': try again later.
 * @returns {{ result: 'right' | 'close' | 'wrong', answer: string }}
 */
export function check(input, item) {
	const given = clean(input);
	const all = targets(item);
	const exact = all.find((t) => clean(t) === given);
	if (exact) return { result: 'right', answer: exact };
	const folded = all.find((t) => fold(t) === fold(input));
	if (folded) return { result: 'close', answer: folded };
	const typo = all.find((t) => clean(t).length >= 6 && distance(fold(t), fold(input)) <= 1);
	if (typo && given) return { result: 'close', answer: typo };
	return { result: 'wrong', answer: all[0] };
}

// ---------------------------------------------------------------- building sessions

const shuffle = (arr) => {
	const a = [...arr];
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
};
const sample = (arr, n) => shuffle(arr).slice(0, n);

/** Items like this one (same unit first, then anywhere) to fill out the choices. */
function lookalikes(item, n, side) {
	const same = (x) => x.id !== item.id && x.read === item.read && x.sentence === item.sentence && x[side] !== item[side];
	const pool = [...shuffle(UNIT[item.unit].items.filter(same)), ...shuffle(ITEMS.filter(same))];
	const out = [];
	for (const x of pool) {
		if (out.length >= n) break;
		if (!out.includes(x[side])) out.push(x[side]);
	}
	return out;
}

const pick = (item) => ({ kind: 'pick', item, options: shuffle([item.en, ...lookalikes(item, 3, 'en')]) });
const pickSr = (item) => ({ kind: 'pickSr', item, options: shuffle([item.sr, ...lookalikes(item, 3, 'sr')]) });
const words = (s) => clean(s).split(' ').filter(Boolean);
function tiles(item) {
	const own = words(item.sr);
	const extra = shuffle(UNIT[item.unit].items.filter((x) => x.sentence && x.id !== item.id).flatMap((x) => words(x.sr)))
		.filter((w) => !own.includes(w))
		.filter((w, i, a) => a.indexOf(w) === i)
		.slice(0, 3);
	return { kind: 'tiles', item, tiles: shuffle([...own, ...extra]) };
}
const type = (item) => ({ kind: 'type', item });

/** The way to make you produce an item: build a sentence, or write a word. */
const produce = (item) => (item.sentence ? tiles(item) : type(item));

// ---------------------------------------------------------------- spaced review
// Every item you've met sits in a box. Right answers move it up a box and further
// out; a miss sends it back to the start, due again today.
export const INTERVALS = [0, 1, 2, 4, 8, 16, 32];

/** Items you've met that are due for review, the weakest first. */
export function dueItems(learn, today, limit = Infinity) {
	return Object.entries(learn.items)
		.filter(([id, r]) => r.due <= today && ITEMS.some((i) => i.id === id))
		.sort(([, a], [, b]) => a.b - b.b || a.due.localeCompare(b.due))
		.slice(0, limit)
		.map(([id]) => ITEMS.find((i) => i.id === id));
}

/** A couple of items from before this lesson to warm up with: due ones first, then the weakest. */
function warmUp(learn, today, exclude, n = 2) {
	const met = Object.entries(learn.items).filter(([id]) => !exclude.has(id) && ITEMS.some((i) => i.id === id));
	const ranked = met.sort(([, a], [, b]) => (a.due <= today ? 0 : 1) - (b.due <= today ? 0 : 1) || a.b - b.b || Math.random() - 0.5);
	return ranked.slice(0, n).map(([id]) => ITEMS.find((i) => i.id === id));
}

/** A review question for something you've seen before: harder once it's settled in. */
const recall = (item, box = 0) =>
	item.read ? (box > 0 ? type(item) : pick(item)) : item.sentence ? tiles(item) : box > 0 ? type(item) : pickSr(item);

/**
 * A lesson: a short warm-up from earlier lessons, then each new item is met and
 * practised one step later, then a matching round and a couple to write out.
 * @returns {Step[]}
 */
export function lessonSteps(lessonId, learn, today) {
	const lesson = LESSON[lessonId];
	const items = lesson.items;
	/** @type {Step[]} */
	const steps = warmUp(learn, today, new Set(items.map((i) => i.id))).map((i) => ({ ...recall(i, learn.items[i.id]?.b ?? 0), review: true }));
	const practice = (item, k) => (item.sentence ? tiles(item) : k % 2 ? pickSr(item) : pick(item));
	items.forEach((item, k) => {
		steps.push({ kind: 'intro', item });
		if (k > 0) steps.push(practice(items[k - 1], k - 1));
	});
	steps.push(practice(items.at(-1), items.length - 1));
	steps.push({ kind: 'match', items: sample(items, Math.min(5, items.length)) });
	const writable = items.filter((i) => !i.sentence);
	for (const item of sample(writable.length ? writable : items, 2)) steps.push(item.sentence ? tiles(item) : type(item));
	return steps;
}

/**
 * A checkpoint: ten questions from the unit. No new words, no hints. 8 of 10 passes.
 * @returns {Step[]}
 */
export function testSteps(unitId, n = 10) {
	const pool = UNIT[unitId].items;
	return sample(pool, Math.min(n, pool.length)).map((item, k) =>
		item.read ? (k % 2 ? type(item) : pick(item)) : item.sentence ? tiles(item) : k % 3 === 2 ? pickSr(item) : type(item)
	);
}
export const PASS = 0.8;

/** Practice: whatever's due, weakest first, ten at most. */
export function practiceSteps(learn, today, n = 10) {
	let items = dueItems(learn, today, n);
	if (!items.length) items = warmUp(learn, today, new Set(), n);
	return items.map((i) => recall(i, learn.items[i.id]?.b ?? 0));
}

// ---------------------------------------------------------------- the path

/** @param {{ done: Record<string, string>, tests: Record<string, string> }} learn */
export const isDone = (learn, node) => (node.kind === 'lesson' ? !!learn.done[node.id] : !!learn.tests[node.id]);

/**
 * Where you are: the first step not done after the furthest one you've done
 * (PATH.length when the course is finished). Steps before it that aren't done are
 * lessons added to the course after you'd passed that point: open, but never in your way.
 */
export const currentIndex = (learn) => {
	let last = -1;
	PATH.forEach((n, i) => isDone(learn, n) && (last = i));
	const i = PATH.findIndex((n, k) => k > last && !isDone(learn, n));
	return i === -1 ? PATH.length : i;
};

/** @returns {'done' | 'new' | 'current' | 'locked'} */
export const stepState = (learn, i, cur = currentIndex(learn)) =>
	isDone(learn, PATH[i]) ? 'done' : i < cur ? 'new' : i === cur ? 'current' : 'locked';

// ---------------------------------------------------------------- speaking
// The hub's own Serbian voice first (see /api/say); if it can't be reached, a Serbian,
// Croatian or Bosnian voice on the device, which sound the same at this level.

/** @returns {SpeechSynthesisVoice | null} */
function deviceVoice() {
	if (typeof speechSynthesis === 'undefined') return null;
	const all = speechSynthesis.getVoices();
	for (const lang of ['sr', 'hr', 'bs']) {
		const v = all.find((x) => x.lang.toLowerCase().startsWith(lang));
		if (v) return v;
	}
	return null;
}

/** @type {HTMLAudioElement | null} */
let playing = null;

/** Says a bit of Serbian. Resolves false when there's no way to say it. */
export async function speak(text) {
	if (typeof window === 'undefined') return false;
	playing?.pause();
	if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
	const audio = new Audio(`/api/say?text=${encodeURIComponent(text)}`);
	playing = audio;
	try {
		await audio.play();
		return true;
	} catch {
		if (playing !== audio) return true; // another word took over: not a failure
		const voice = deviceVoice();
		if (!voice) return false;
		const u = new SpeechSynthesisUtterance(text);
		u.voice = voice;
		u.lang = voice.lang;
		u.rate = 0.9;
		speechSynthesis.speak(u);
		return true;
	}
}
