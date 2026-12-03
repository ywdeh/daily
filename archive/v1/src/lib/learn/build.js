// Turns a course as it's written (see courses/sr/units.js for the format) into what the
// lessons run on: units, lessons and items with their ids, the path, lookups by id,
// and the course's own Russian, typing help and voice.
//
// A course is a folder under courses/ with an index.js that exports its definition:
//
//   id        short and fixed forever: progress is saved under it ('sr', 'de')
//   name      the language in English, lowercase ('serbian'); its Russian goes in ru
//   units     U(...) units of L(...) lessons of [text, english, extra?] items
//   about     a few words per unit id, shown under the unit's name
//   ru        Russian for every English text of the course, keyed by the English
//   ui        { write, type, build }: "write it in serbian" and the like, in English
//   words     { word: [english, russian] }: each word's meaning on its own, for hovering
//   sense     { phrase id: { word: [english, russian] } }: where a word means something else
//   letters   the letters a usual keyboard lacks, as buttons under the answer field
//   cycle     { c: ['c', 'č', 'ć'] }: pressing a letter again turns it into the next one
//   hint      one line under the letter buttons, in English
//   fold      (cleaned text) => text without the marks, so plain letters still count
//   voice     { lang, device, spell?, key? }: the speech service's language code, the
//             device voices to fall back on, how to spell a text for the service, and
//             under what its audio is stored
//   levels    optional: { A1: { name, about }, ... } to say what a level means here
import { t } from '../i18n.svelte.js';

/** @typedef {{ alt?: string[], note?: string, id?: string }} Extra */

/** A unit: its id, its name in the language, in English, its level, its lessons. */
export const U = (id, native, en, level, lessons, opts = {}) => ({ id, native, en, level, lessons, ...opts });
/** A lesson: its id, title, the tip it opens with, its items. */
export const L = (id, title, tip, items) => ({ id, title, tip, items });

/** An item's id: its text, lowercase, without punctuation. */
export const itemKey = (text) =>
	text.normalize('NFC').toLowerCase().replace(/[.,!?¿¡;:"“”„'’()…]/g, '').replace(/\s+/g, ' ').trim();

/** What every level means, unless a course says otherwise (CEFR, the European scale). */
export const LEVELS = {
	A1: { name: 'beginner', about: 'say who you are, count, order, find your way and read signs, in short set phrases' },
	A2: { name: 'elementary', about: 'talk about your day, yesterday and tomorrow, and get through shops, trips and the doctor' }
};

/**
 * @typedef {{ id: string, course: string, text: string, en: string, alt: string[], note?: string, read: boolean,
 *   sentence: boolean, unit: string, lesson: string }} Item
 * @typedef {{ id: string, title: string, tip: string, unit: string, index: number, items: Item[] }} Lesson
 * @typedef {{ id: string, native: string, en: string, about: string, level: string, read: boolean, lessons: Lesson[], items: Item[] }} Unit
 * @typedef {{ kind: 'lesson' | 'test', id: string, unit: string }} Node
 * @typedef {ReturnType<typeof buildCourse>} Course
 */

export function buildCourse(def) {
	/** @type {Unit[]} */
	const units = def.units.map((u) => {
		const lessons = u.lessons.map((l, li) => ({
			id: l.id,
			title: l.title,
			tip: l.tip,
			unit: u.id,
			index: li,
			items: l.items.map(([text, en, extra = {}]) => ({
				id: extra.id ?? itemKey(text),
				course: def.id,
				text,
				en,
				alt: extra.alt ?? [],
				note: extra.note,
				read: !!u.read,
				sentence: !u.read && text.trim().split(/\s+/).length >= 3,
				unit: u.id,
				lesson: l.id
			}))
		}));
		return { id: u.id, native: u.native, en: u.en, about: def.about?.[u.id] ?? '', level: u.level, read: !!u.read, lessons, items: lessons.flatMap((l) => l.items) };
	});
	const lessons = units.flatMap((u) => u.lessons);
	const items = units.flatMap((u) => u.items);

	// Two things with one id would share (and scramble) progress: refuse to start instead.
	for (const [what, list] of /** @type {const} */ ([['unit', units], ['lesson', lessons], ['item', items]])) {
		const seen = new Set();
		for (const x of list) {
			if (!x.id) throw new Error(`${def.id} course: a ${what} has no id`);
			if (seen.has(x.id)) throw new Error(`${def.id} course: two ${what}s share the id "${x.id}"`);
			seen.add(x.id);
		}
	}

	const ru = def.ru ?? {};
	const voice = def.voice ?? {};
	return {
		id: /** @type {string} */ (def.id),
		name: /** @type {string} */ (def.name),
		units,
		lessons,
		items,
		item: Object.fromEntries(items.map((i) => [i.id, i])),
		lesson: Object.fromEntries(lessons.map((l) => [l.id, l])),
		unit: Object.fromEntries(units.map((u) => [u.id, u])),
		/**
		 * The whole path in order: each unit's lessons, then its checkpoint.
		 * A step is open once everything before it is done.
		 * @type {Node[]}
		 */
		path: units.flatMap((u) => [
			...u.lessons.map((l) => ({ kind: /** @type {const} */ ('lesson'), id: l.id, unit: u.id })),
			{ kind: /** @type {const} */ ('test'), id: u.id, unit: u.id }
		]),
		levels: { ...LEVELS, ...(def.levels ?? {}) },
		/** Translate a text of this course (its own Russian first, then the interface's). */
		t: (s, vars) => t(s, vars, ru),
		ui: { write: 'write it', type: 'type your answer', build: 'put it together', ...(def.ui ?? {}) },
		words: def.words ?? {},
		sense: def.sense ?? {},
		/** @type {string[]} */
		letters: def.letters ?? [],
		/** @type {Record<string, string[]>} */
		cycle: def.cycle ?? {},
		hint: def.hint ?? '',
		/** @type {(s: string) => string} */
		fold: def.fold ?? ((s) => s),
		/** Every bit of the language the course can say: words, sentences, their other forms, unit names. */
		speakable: new Set([...items.flatMap((i) => [i.text, ...i.alt]), ...units.map((u) => u.native)]),
		voice: {
			lang: voice.lang ?? def.id,
			/** @type {string[]} */
			device: voice.device ?? [def.id],
			/** @type {(s: string) => string} */
			spell: voice.spell ?? ((s) => s),
			/** @type {(s: string) => string} */
			key: voice.key ?? ((s) => `${def.id}:${s}`)
		}
	};
}
