// The open course and where you are in it, for the views that show it.
import { course_by_id } from './courses/index.js';
import { progress_of, current_index, due_items, lessons_done, percent_done } from './progress.js';
import { clock } from '#lib/state/clock.svelte.js';

/** @param {import('#lib/state/app_state.svelte.js').AppState} app */
export function current_course(app) {
	const course = $derived(course_by_id[app.data.learning.course]);
	const progress = $derived(progress_of(app.data, course.id));
	const index = $derived(current_index(course, progress));
	return {
		get course() {
			return course;
		},
		get progress() {
			return progress;
		},
		/** where you are on the path */
		get index() {
			return index;
		},
		get step() {
			return course.path[index] ?? null;
		},
		get due() {
			return due_items(course, progress, clock.today).length;
		},
		get lessons_done() {
			return lessons_done(course, progress);
		},
		/** how far through it, 0 to 100 */
		get percent() {
			return percent_done(course, progress);
		}
	};
}
