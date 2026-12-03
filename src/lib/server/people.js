// The others: whether they're here, how their wisp glows, and where they are on each
// course they've started. Nothing else of theirs leaves the server.
import { db, run } from './db.js';
import { glow_now, min_glow } from '#lib/wisp/glow.js';
import { course_list } from '#lib/learn/courses/index.js';
import { progress_of, current_index } from '#lib/learn/progress.js';

/** Seen within this long counts as here now (the page checks in every 30 seconds). */
const online_for = 75_000;

/**
 * @typedef {{ name: string, online: boolean, glow: number, at: Record<string, number> }} Person
 *   at: course id → where they are on its path (the step they'd do next)
 */

/** Marks this account as here, and says how everyone else is. @returns {Promise<Person[]>} */
export async function check_in(account_id) {
	const now = Date.now();
	await run('UPDATE accounts SET last_seen = ? WHERE id = ?', now, account_id);
	const { results } = await db()
		// Not you, and not the preview account (it's for trying things, nobody's own).
		.prepare("SELECT accounts.name, accounts.last_seen, states.data FROM accounts LEFT JOIN states ON states.account = accounts.id WHERE accounts.id != ? AND accounts.name != 'preview' ORDER BY accounts.name")
		.bind(account_id)
		.all();
	return results.map(({ name, last_seen, data: json }) => {
		const data = json ? JSON.parse(json) : null;
		/** @type {Record<string, number>} */
		const at = {};
		for (const course of course_list) {
			// On a course once they've started it or have it open (a range has no path to be on).
			if (!course.range && data && (data.learning.progress[course.id] || data.learning.course === course.id)) {
				at[course.id] = current_index(course, progress_of(data, course.id));
			}
		}
		return { name, online: !!last_seen && now - last_seen < online_for, glow: data ? glow_now(data.wisp, now) : min_glow, at };
	});
}
