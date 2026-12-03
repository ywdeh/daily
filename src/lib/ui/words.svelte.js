// The app's own words, in the language picked in settings (english or russian). Every
// string is written in English where it's used, and `t` swaps it for its Russian when
// that's the language: so English needs nothing, and a string with no Russian yet still
// shows, in English. `{name}` in a string is filled from `values`.
//
// The same rules hold in both: lowercase, plain marks, no special symbols.
import { ru } from './ru.js';

/** @typedef {'en' | 'ru'} Language */

export const languages = /** @type {const} */ (['en', 'ru']);

/** The language now (read it in a template or $derived, and it follows the setting). */
export const words = $state({ /** @type {Language} */ language: 'en' });

/** @param {unknown} language */
export const set_language = (language) => (words.language = language === 'ru' ? 'ru' : 'en');

/**
 * @param {string} text the English
 * @param {Record<string, string | number>} [values]
 */
export function t(text, values) {
	const said = words.language === 'ru' ? (ru[text] ?? text) : text;
	return values ? said.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? '')) : said;
}

/**
 * A count with its noun: "1 day", "3 days"; "1 день", "3 дня", "5 дней".
 * @param {number} n
 * @param {[string, string]} english one, many
 * @param {[string, string, string]} russian one (1, 21), few (2 to 4, 22), many (5 to 20, 0)
 */
export function count(n, english, russian) {
	if (words.language !== 'ru') return `${n} ${n === 1 ? english[0] : english[1]}`;
	const tens = n % 100;
	const ones = n % 10;
	const form = tens >= 11 && tens <= 14 ? 2 : ones === 1 ? 0 : ones >= 2 && ones <= 4 ? 1 : 2;
	return `${n} ${russian[form]}`;
}

/** For dates: the browser's own names for months and days. */
export const date_locale = () => (words.language === 'ru' ? 'ru-RU' : 'en-GB');
