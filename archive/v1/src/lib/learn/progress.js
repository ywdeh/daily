// Saved progress, kept in step with the courses.
//
// What's saved, in hub.data.learn:
//   {
//     v: 3,
//     course: 'sr',                     the course open on the learn page
//     courses: {
//       sr: { done, tests, items, days }, one entry per course you've started, by its id
//     }
//   }
// done:  lessons finished (lesson id → day)
// tests: checkpoints passed (unit id → day)
// items: every word met, with its review box and next due day (item id → { b, due })
// days:  how many sessions were finished on each day (day → count)
// last:  when anything last changed in the course (ms), to list the latest one first
//
// A course gets its entry the first time you do something in it; just looking at one
// saves nothing. Progress of a course that's no longer offered is kept as it is.
import { LEGACY_LESSONS, LEGACY_ITEMS } from './courses/sr/legacy-ids.js';

export const VERSION = 3;

/** @typedef {{ done: Record<string, string>, tests: Record<string, string>, items: Record<string, { b: number, due: string }>, days: Record<string, number>, last?: number }} Progress */
/** @typedef {{ v: number, course: string, courses: Record<string, Progress> }} Learn */

/** @returns {Progress} */
export const emptyProgress = () => ({ done: {}, tests: {}, items: {}, days: {} });

/** Nothing done yet, to read from for a course not started. Never written to. */
export const NO_PROGRESS = Object.freeze({ done: Object.freeze({}), tests: Object.freeze({}), items: Object.freeze({}), days: Object.freeze({}) });

/** @param {string} first  the course to start on @returns {Learn} */
export const emptyLearn = (first) => ({ v: VERSION, course: first, courses: {} });

/** One course's progress with all four parts, whatever was saved. @returns {Progress} */
const tidy = (p) => {
	const out = { done: p?.done ?? {}, tests: p?.tests ?? {}, items: p?.items ?? {}, days: p?.days ?? {} };
	return typeof p?.last === 'number' ? { ...out, last: p.last } : out;
};

/**
 * When a course was last used: its saved time, or for saves from before that was kept,
 * the latest day anything was finished in it.
 * @param {Progress} p
 */
export function lastUsed(p) {
	if (typeof p.last === 'number') return p.last;
	const days = [...Object.keys(p.days), ...Object.values(p.done), ...Object.values(p.tests)].sort();
	return days.length ? Date.parse(days[days.length - 1]) || 0 : 0;
}
const hasAny = (p) => ['done', 'tests', 'items', 'days'].some((k) => Object.keys(p[k]).length);

/**
 * Anything saved, as it's saved now. Before version 3 there was only Serbian, saved flat
 * ({ done, tests, items, days, ids }); before ids 2 its lessons and items were listed by
 * position. Each is moved on once; anything unknown is left as it is.
 * @param {any} learn
 * @param {string} first  the course to start on
 * @returns {Learn}
 */
export function upgradeLearn(learn, first) {
	if (!learn || typeof learn !== 'object') return emptyLearn(first);
	if (learn.v === VERSION) {
		const courses = Object.fromEntries(Object.entries(learn.courses ?? {}).map(([id, p]) => [id, tidy(p)]));
		return { v: VERSION, course: typeof learn.course === 'string' ? learn.course : first, courses };
	}
	let sr = tidy(learn);
	if (learn.ids !== 2) {
		const move = (map, from) => Object.fromEntries(Object.entries(from).map(([id, v]) => [map[id] ?? id, v]));
		sr = { ...sr, done: move(LEGACY_LESSONS, sr.done), items: move(LEGACY_ITEMS, sr.items) };
	}
	return { v: VERSION, course: 'sr', courses: hasAny(sr) ? { sr } : {} };
}
