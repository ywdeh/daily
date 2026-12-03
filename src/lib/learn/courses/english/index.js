// English, B1 to C2: not a course to follow but a range to keep sharp in. No path, nothing
// locked: practise a level or a topic whenever you like, and what you've met comes back
// when it's due. Words come with a sentence that uses them, to fill in.
import { b1_units } from './b1.js';
import { b2_units } from './b2.js';
import { c1_units } from './c1.js';
import { c2_units } from './c2.js';
import { ru } from './ru.js';

export default {
	id: 'english',
	ru,
	name: 'english',
	range: true,
	voice: 'en',
	letters: [],
	fold: (text) => text,
	units: [...b1_units, ...b2_units, ...c1_units, ...c2_units]
};
