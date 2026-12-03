// Interface language. English is the source: every string is written in English in
// the code and looked up here for Russian. A string with no translation stays English.
import { RU } from './i18n-ru.js';

/** @typedef {'en' | 'ru'} Lang */
export const LANGS = /** @type {const} */ ([
	{ v: 'en', l: 'english' },
	{ v: 'ru', l: 'русский' }
]);

export const i18n = $state({ lang: /** @type {Lang} */ ('en') });

/**
 * Translate. `{name}` placeholders are filled from vars:
 * t('{n} of {total} done', { n: 2, total: 5 })
 * A course passes its own Russian as `own`, looked at first (see learn/build.js).
 * @param {string} s
 * @param {Record<string, any>} [vars]
 * @param {Record<string, string>} [own]
 */
export function t(s, vars, own) {
	let out = i18n.lang === 'ru' ? (own?.[s] ?? RU[s] ?? s) : s;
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

/**
 * How long ago a moment was: "just now", "30m ago", "1h ago", "2d ago" (in Russian in
 * full: "30 минут назад").
 * @param {number} then  ms
 * @param {number} [now] ms
 */
export function ago(then, now = Date.now()) {
	const m = Math.max(0, Math.floor((now - then) / 60_000));
	const h = Math.floor(m / 60);
	const d = Math.floor(h / 24);
	if (m < 1) return t('just now');
	if (m < 60) return t('{n}m ago', { n: m, unit: plural(m, 'minute', 'minutes') });
	if (h < 24) return t('{n}h ago', { n: h, unit: plural(h, 'hour', 'hours') });
	return t('{n}d ago', { n: d, unit: plural(d, 'day', 'days') });
}

/** The locale for dates. */
export const locale = () => (i18n.lang === 'ru' ? 'ru-RU' : 'en-US');
