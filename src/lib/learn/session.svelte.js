// The session open right now (a lesson, a checkpoint or practice), shown over any page.
import { lesson_steps, checkpoint_steps, practice_steps, range_steps, pass_mark } from './session_steps.js';
import { finish_lesson, pass_checkpoint, finish_practice } from './progress.js';
import { feed_wisp } from '#lib/wisp/feed.js';
import { t } from '#lib/ui/words.svelte.js';

/**
 * @typedef {{ key: number, course: import('./build_course.js').Course, mode: 'lesson' | 'checkpoint' | 'practice',
 *   title: string, steps: import('./session_steps.js').Step[], path_index: number }} Session
 */
export const session = $state({
	/** @type {Session | null} */ current: null,
	/**
	 * What's on screen in it right now, for the wisp to know (set by the lesson player).
	 * @type {{ step: import('./session_steps.js').Step, feedback: { result: string, answer: string, given?: string } | null, position: number, total: number, finished: boolean } | null}
	 */
	showing: null
});
let opened = 0;

/** Open a step of the course's path. */
export function open_path_step(data, course, index, today) {
	const step = course.path[index];
	if (!step) return close_session();
	const is_lesson = step.kind === 'lesson';
	session.current = {
		key: ++opened,
		course,
		mode: is_lesson ? 'lesson' : 'checkpoint',
		title: is_lesson ? course.lesson_by_id[step.id].title : t('checkpoint: {title}', { title: course.unit_by_id[step.id].title }),
		steps: is_lesson ? lesson_steps(data, course, step.id, today) : checkpoint_steps(course, step.id),
		path_index: index
	};
}

export function open_practice(data, course, today) {
	session.current = { key: ++opened, course, mode: 'practice', title: t('practice'), steps: practice_steps(data, course, today), path_index: -1 };
}

/** Practice from a range: some of its units (all of them, for a mix), counted as practice. */
export function open_range(data, course, unit_ids, title, today) {
	session.current = { key: ++opened, course, mode: 'practice', title, steps: range_steps(data, course, unit_ids, today), path_index: -1 };
}

export const close_session = () => {
	session.current = null;
	session.showing = null;
};

/** Saves what the session did. Returns whether it counts as passed. */
export function complete_session(app, today, right, asked) {
	const current = session.current;
	if (!current) return false;
	const { course, mode, path_index } = current;
	const step = course.path[path_index];
	if (mode === 'lesson') {
		finish_lesson(app.data, course.id, step.id, today);
		feed_wisp(app, 'lesson', `lesson:${course.id}:${step.id}`);
		return true;
	}
	if (mode === 'practice') {
		finish_practice(app.data, course.id, today);
		feed_wisp(app, 'practice', `practice:${course.id}`);
		return true;
	}
	const passed = right / Math.max(1, asked) >= pass_mark;
	if (passed) {
		pass_checkpoint(app.data, course.id, step.id, today);
		feed_wisp(app, 'checkpoint', `checkpoint:${course.id}:${step.id}`);
	}
	return passed;
}
