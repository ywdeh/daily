// Interface language. English is the source: every string is written in English in
// the code and looked up here for Russian. A string with no translation stays English.
import { RU } from './i18n-ru.js';
import { COURSE_RU } from './learn/course-ru.js';

/** @typedef {'en' | 'ru'} Lang */
export const LANGS = /** @type {const} */ ([
	{ v: 'en', l: 'English' },
	{ v: 'ru', l: 'Русский' }
]);

export const i18n = $state({ lang: /** @type {Lang} */ ('en') });

const DICT = { ...COURSE_RU, ...RU };

/**
 * Translate. `{name}` placeholders are filled from vars:
 * t('{n} of {total} done', { n: 2, total: 5 })
 */
export function t(s, vars) {
	let out = i18n.lang === 'ru' ? (DICT[s] ?? s) : s;
	if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
	return out;
}

/** Russian plural forms for the English singulars used with counts. */
const RU_PLURAL = {
	day: ['день', 'дня', 'дней'],
	'day old': ['день', 'дня', 'дней'],
	lesson: ['урок', 'урока', 'уроков'],
	word: ['слово', 'слова', 'слов'],
	time: ['раз', 'раза', 'раз'],
	minute: ['минуту', 'минуты', 'минут'],
	hour: ['час', 'часа', 'часов']
};
/** "1 day", "3 days" / "1 день", "3 дня", "5 дней". Returns only the word. */
export function plural(n, one, many) {
	if (i18n.lang !== 'ru') return n === 1 ? one : many;
	const forms = RU_PLURAL[one];
	if (!forms) return t(n === 1 ? one : many);
	const a = Math.abs(n) % 100;
	const b = a % 10;
	return a > 10 && a < 20 ? forms[2] : b === 1 ? forms[0] : b >= 2 && b <= 4 ? forms[1] : forms[2];
}

/** The locale for dates. */
export const locale = () => (i18n.lang === 'ru' ? 'ru-RU' : 'en-US');
