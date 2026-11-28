// Serbian: what the course is, beyond its lessons. See build.js for every field.
import { UNITS, ABOUT, toCyrillic } from './units.js';
import { COURSE_RU } from './ru.js';
import { WORDS, SENSE } from './words.js';

export default {
	id: 'sr',
	name: 'serbian',
	units: UNITS,
	about: ABOUT,
	ru: COURSE_RU,
	ui: { write: 'write it in serbian', type: 'type in serbian', build: 'put it together in serbian' },
	words: WORDS,
	sense: SENSE,
	letters: ['č', 'ć', 'š', 'ž', 'đ'],
	// No answer in the course has any of these doubled, so nothing is lost.
	cycle: { c: ['c', 'č', 'ć'], s: ['s', 'š'], z: ['z', 'ž'], d: ['d', 'đ'] },
	hint: 'or press c, s, z or d again for the next one. plain letters count too',
	/** Without the marks, for keyboards that don't have them: č ć → c, š → s, ž → z, đ → dj. */
	fold: (s) => s.replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'dj').replace(/dž/g, 'dz'),
	voice: {
		lang: 'sr',
		// Croatian and Bosnian voices sound the same at this level.
		device: ['sr', 'hr', 'bs'],
		// The speech service reads Serbian best in Cyrillic.
		spell: toCyrillic,
		// Serbian came first: its stored audio is under the bare text.
		key: (s) => s
	}
};
