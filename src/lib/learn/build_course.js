// A course as it's written (see courses/serbian/) turned into what lessons run on.
//
//   unit(id, title, level, lessons, { reading?, sentences? })
//                                   reading: the text is a script to read, its meaning is
//                                   how it's read in Latin
//                                   sentences: every item is a sentence to build (else a
//                                   course says by word count)
//   lesson(id, title, items)
//   item: [text, meaning, { alt?, note?, example? }?]
//                                   alt: other accepted answers
//                                   example: a sentence using the text word for word, to
//                                   fill the gap in
//
// A course with `range: true` has no path to follow: it's a pool to practise from, any
// topic, any time (see courses/english/).
//
// Progress is saved by lesson id and by item text, so ids never change once used.

// A course can also say it all in Russian (see courses/*/ru.js): { units, lessons } give
// titles by id, and `items` what each item means by its id, or [meaning, note] (a null
// meaning keeps the course's own). When the app is in Russian, those are what show.
import { words } from '#lib/ui/words.svelte.js';

/** `object[key]` reads the Russian when the app is in Russian and there is one. */
function in_both(object, key, english, russian) {
	Object.defineProperty(object, key, {
		get: () => (russian && words.language === 'ru' ? russian : english),
		enumerable: true
	});
	return object;
}

export const unit = (id, title, level, lessons, options = {}) => ({ id, title, level, lessons, reading: !!options.reading, sentences: options.sentences });
export const lesson = (id, title, items) => ({ id, title, items });

/** An item's id: its text, lowercase, without punctuation. */
export const item_key = (text) =>
	text.normalize('NFC').toLowerCase().replace(/[.,!?;:"“”„'’()…]/g, '').replace(/\s+/g, ' ').trim();

/**
 * @typedef {{ id: string, course: string, text: string, meaning: string, alt: string[], note: string,
 *   example: string, reading: boolean, sentence: boolean, unit: string, lesson: string }} Item
 * @typedef {{ id: string, title: string, unit: string, items: Item[] }} Lesson
 * @typedef {{ id: string, title: string, level: string, reading: boolean, lessons: Lesson[], items: Item[] }} Unit
 * @typedef {{ kind: 'lesson' | 'checkpoint', id: string, unit: string }} PathStep
 * @typedef {ReturnType<typeof build_course>} Course
 */

export function build_course(definition) {
	const ru = { units: {}, lessons: {}, items: {}, ...definition.ru };
	/** @type {Unit[]} */
	const units = definition.units.map((u) => {
		const lessons = u.lessons.map((l) => {
			const lesson = in_both({ id: l.id, unit: u.id }, 'title', l.title, ru.lessons[l.id]);
			lesson.items = l.items.map(([text, meaning, extra = {}]) => {
				const id = item_key(text);
				const [ru_meaning, ru_note] = [ru.items[id]].flat();
				const item = {
					id,
					course: definition.id,
					text,
					alt: extra.alt ?? [],
					example: extra.example ?? '',
					reading: u.reading,
					// A range says which topics are sentences; a course goes by length.
					sentence: u.sentences ?? (!definition.range && !u.reading && text.trim().split(/\s+/).length >= 3),
					unit: u.id,
					lesson: l.id
				};
				in_both(item, 'meaning', meaning, ru_meaning);
				return in_both(item, 'note', extra.note ?? '', ru_note);
			});
			return lesson;
		});
		const unit = in_both({ id: u.id, level: u.level, reading: u.reading, lessons }, 'title', u.title, ru.units[u.id]);
		unit.items = lessons.flatMap((l) => l.items);
		return unit;
	});
	const lessons = units.flatMap((u) => u.lessons);
	const items = units.flatMap((u) => u.items);

	// Two things sharing an id would share progress: refuse to start instead.
	for (const [what, list] of [['unit', units], ['lesson', lessons], ['item', items]]) {
		const seen = new Set();
		for (const thing of list) {
			if (seen.has(thing.id)) throw new Error(`${definition.id}: two ${what}s share the id "${thing.id}"`);
			seen.add(thing.id);
		}
	}
	// The Russian has to be for something that's there (a misspelt id would never show).
	for (const [what, ids, known] of [['unit', ru.units, units], ['lesson', ru.lessons, lessons], ['item', ru.items, items]]) {
		const there = new Set(known.map((thing) => thing.id));
		for (const id of Object.keys(ids)) if (!there.has(id)) throw new Error(`${definition.id}: the Russian names a ${what} "${id}" that isn't in the course`);
	}
	// A gap can only be cut where the text really is.
	for (const item of items) {
		if (item.example && !item.example.toLowerCase().includes(item.text.toLowerCase())) throw new Error(`${definition.id}: the example for "${item.text}" doesn't use it`);
	}
	const range = !!definition.range;

	return {
		id: definition.id,
		name: definition.name,
		range,
		units,
		lessons,
		items,
		item_by_id: Object.fromEntries(items.map((i) => [i.id, i])),
		lesson_by_id: Object.fromEntries(lessons.map((l) => [l.id, l])),
		unit_by_id: Object.fromEntries(units.map((u) => [u.id, u])),
		/** @type {PathStep[]} every unit's lessons, then its checkpoint (none in a range) */
		path: range ? [] : units.flatMap((u) => [
			...u.lessons.map((l) => ({ kind: /** @type {const} */ ('lesson'), id: l.id, unit: u.id })),
			{ kind: /** @type {const} */ ('checkpoint'), id: u.id, unit: u.id }
		]),
		/** @type {string[]} letters a usual keyboard lacks */
		letters: definition.letters,
		/** @type {(text: string) => string} without the marks, so plain letters count too */
		fold: definition.fold,
		/** the speech service's language code */
		voice: definition.voice,
		/** @type {(text: string) => string} */
		spell_for_voice: definition.spell_for_voice ?? ((text) => text),
		speakable: new Set(items.flatMap((i) => [i.text, ...i.alt, ...(i.example ? [i.example] : [])]))
	};
}
