// Serbian, A1 to A2, in Latin script, with one unit for reading Cyrillic signs.
import { a1_units } from './a1.js';
import { reading_unit } from './reading.js';
import { a2_units } from './a2.js';
import { to_cyrillic } from './to_cyrillic.js';
import { ru } from './ru.js';

export default {
	id: 'serbian',
	ru,
	name: 'serbian',
	voice: 'sr',
	// The speech service reads Serbian best in Cyrillic.
	spell_for_voice: to_cyrillic,
	letters: ['č', 'ć', 'š', 'ž', 'đ'],
	fold: (text) => text.replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'dj'),
	units: [...a1_units, reading_unit, ...a2_units]
};
