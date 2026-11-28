// German: what the course is, beyond its lessons. See build.js for every field.
import { UNITS, ABOUT } from './units.js';
import { COURSE_RU } from './ru.js';
import { WORDS, SENSE } from './words.js';

export default {
	id: 'de',
	name: 'german',
	units: UNITS,
	about: ABOUT,
	ru: COURSE_RU,
	ui: { write: 'write it in german', type: 'type in german', build: 'put it together in german' },
	words: WORDS,
	sense: SENSE,
	letters: ['ä', 'ö', 'ü', 'ß'],
	// No cycle: German doubles letters all the time (Boot, Tee, Wasser).
	hint: 'plain letters count too: a or ae for ä, ss for ß',
	/** Without the marks, for keyboards that don't have them: ä, ae → a; ö, oe → o; ü, ue → u; ß → ss. */
	fold: (s) => s.replace(/ß/g, 'ss').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u'),
	voice: { lang: 'de', device: ['de'] }
};
