// Date helpers. Days are stored as local "YYYY-MM-DD" keys.
import { i18n, locale, t } from './i18n.svelte.js';

const pad = (n) => String(n).padStart(2, '0');

/** @param {Date} d */
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Parse at local noon so DST shifts never move the day. */
export function fromKey(key) {
	const [y, m, d] = key.split('-').map(Number);
	return new Date(y, m - 1, d, 12);
}

export const todayKey = () => toKey(new Date());

export function addDays(key, n) {
	const d = fromKey(key);
	d.setDate(d.getDate() + n);
	return toKey(d);
}

/** 0 = Sunday … 6 = Saturday */
export const weekday = (key) => fromKey(key).getDay();

export function diffDays(a, b) {
	return Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 864e5);
}

/** Monday-first week containing `key`. */
export function weekOf(key) {
	const offset = (weekday(key) + 6) % 7;
	const start = addDays(key, -offset);
	return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

const SHORT = {
	en: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
	ru: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
};
// Two letters, so no two days look alike (one letter made two T's and two S's).
const MIN = {
	en: ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'],
	ru: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
};
/** Weekday names in the interface language, Sunday first: weekdaysShort()[0] is Sunday. */
export const weekdaysShort = () => SHORT[i18n.lang] ?? SHORT.en;
export const weekdaysMin = () => MIN[i18n.lang] ?? MIN.en;
/** Display order, Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** "nov 27" (with the year when it isn't this one), in the interface language. */
export function formatShort(key) {
	const d = fromKey(key);
	const year = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
	return d.toLocaleDateString(locale(), { month: 'short', day: 'numeric', year }).toLowerCase();
}

/** "friday, november 27" (with the year when it isn't this one). */
export function formatLong(key) {
	const d = fromKey(key);
	const year = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
	return d.toLocaleDateString(locale(), { weekday: 'long', month: 'long', day: 'numeric', year }).toLowerCase();
}

export function greeting(date = new Date()) {
	const h = date.getHours();
	if (h < 5) return t('good night');
	if (h < 12) return t('good morning');
	if (h < 18) return t('good afternoon');
	return t('good evening');
}
