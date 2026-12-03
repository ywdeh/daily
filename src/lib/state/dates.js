// Days are stored as local "YYYY-MM-DD" keys; they're shown in the app's language.
import { t, count, date_locale } from '#lib/ui/words.svelte.js';

const pad = (n) => String(n).padStart(2, '0');

export const to_key = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Parsed at local noon, so daylight-saving shifts never move the day. */
export function from_key(key) {
	const [y, m, d] = key.split('-').map(Number);
	return new Date(y, m - 1, d, 12);
}

export const today_key = () => to_key(new Date());

export function add_days(key, n) {
	const date = from_key(key);
	date.setDate(date.getDate() + n);
	return to_key(date);
}

/** Whole days from a to b. */
export const days_between = (a, b) => Math.round((from_key(b).getTime() - from_key(a).getTime()) / 86_400_000);

/** Monday is 0, sunday 6. */
export const weekday = (key) => (from_key(key).getDay() + 6) % 7;

/** In the app's way: lowercase, without the dots and commas some languages put in ("3 дек." is "3 дек"). */
const plain = (text) => text.toLowerCase().replace(/[.,]/g, '').replace(/\s+г$/, '');

/** "3 dec", "3 дек" */
export const short_date = (key) => plain(from_key(key).toLocaleDateString(date_locale(), { day: 'numeric', month: 'short' }));

/** "dec", "дек" */
export const short_month = (key) => plain(from_key(key).toLocaleDateString(date_locale(), { month: 'short' })).slice(0, 3);

/** How long ago a moment was: "just now", "5 minutes ago", "yesterday", "5 days ago", then "10 december 2026". */
export function time_ago(when, now = Date.now()) {
	const seconds = Math.max(0, (now - when.getTime()) / 1000);
	const ago = (counted) => t('{time} ago', { time: counted });
	if (seconds < 60) return t('just now');
	if (seconds < 3600) return ago(count(Math.floor(seconds / 60), ['minute', 'minutes'], ['минуту', 'минуты', 'минут']));
	if (seconds < 86_400) return ago(count(Math.floor(seconds / 3600), ['hour', 'hours'], ['час', 'часа', 'часов']));
	const days = days_between(to_key(when), to_key(new Date(now)));
	if (days <= 1) return t('yesterday');
	if (days < 14) return ago(count(days, ['day', 'days'], ['день', 'дня', 'дней']));
	return plain(when.toLocaleDateString(date_locale(), { day: 'numeric', month: 'long', year: 'numeric' }));
}

/** "wednesday 3 december", "среда 3 декабря" */
export const long_date = (key) => plain(from_key(key).toLocaleDateString(date_locale(), { weekday: 'long', day: 'numeric', month: 'long' }));
