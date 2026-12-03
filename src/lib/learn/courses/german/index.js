// German, A1 to A2. Nouns come with their article: it's part of the word.
import { a1_units } from './a1.js';
import { a2_units } from './a2.js';
import { ru } from './ru.js';

export default {
	id: 'german',
	ru,
	name: 'german',
	voice: 'de',
	letters: ['ä', 'ö', 'ü', 'ß'],
	fold: (text) =>
		text.replace(/ß/g, 'ss').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u'),
	units: [...a1_units, ...a2_units]
};
