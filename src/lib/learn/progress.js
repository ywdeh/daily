// Saved progress, kept in step with the course.
import { LEGACY_LESSONS, LEGACY_ITEMS } from './legacy-ids.js';

/** Which way ids are written in saved progress. 2: stable ids (see course.js). */
const IDS = 2;

/**
 * Progress saved before ids were stable lists lessons and items by position. Moves it
 * onto the stable ids, once; anything already moved, or unknown, is left as it is.
 * @template {{ done?: Record<string, string>, items?: Record<string, any>, ids?: number }} T
 * @param {T} learn
 * @returns {T}
 */
export function upgradeLearn(learn) {
	if (!learn || learn.ids === IDS) return learn;
	const move = (map, from) =>
		Object.fromEntries(Object.entries(from ?? {}).map(([id, v]) => [map[id] ?? id, v]));
	return { ...learn, done: move(LEGACY_LESSONS, learn.done), items: move(LEGACY_ITEMS, learn.items), ids: IDS };
}
