// Progress in a course, saved in data.learning.progress[course id]:
//   lessons      lesson id → day finished
//   checkpoints  unit id → day passed
//   items        item id → { box, due }: spaced review (see review_gaps)
//   days         day → sessions finished that day
import { add_days } from '#lib/state/dates.js';

/** Days until an item comes up again, by box. A right answer moves it up a box; a miss, back to 0. */
export const review_gaps = [0, 1, 2, 4, 8, 16, 32];

const empty = () => ({ lessons: {}, checkpoints: {}, items: {}, days: {} });
const nothing_yet = Object.freeze(empty());

/** To read. A course not started reads as empty (and nothing is saved for it). */
export const progress_of = (data, course_id) => data.learning.progress[course_id] ?? nothing_yet;

/** To change: made the first time it's needed. */
const own_progress = (data, course_id) => (data.learning.progress[course_id] ??= empty());

export function meet_item(data, course_id, item_id, today) {
	own_progress(data, course_id).items[item_id] ??= { box: 0, due: add_days(today, 1) };
}

export function grade_item(data, course_id, item_id, ok, today) {
	const record = (own_progress(data, course_id).items[item_id] ??= { box: 0, due: today });
	record.box = ok ? Math.min(record.box + 1, review_gaps.length - 1) : 0;
	record.due = add_days(today, ok ? review_gaps[record.box] : 0);
}

function count_session(data, course_id, today) {
	const days = own_progress(data, course_id).days;
	days[today] = (days[today] ?? 0) + 1;
}

export function finish_lesson(data, course_id, lesson_id, today) {
	own_progress(data, course_id).lessons[lesson_id] ??= today;
	count_session(data, course_id, today);
}

export function pass_checkpoint(data, course_id, unit_id, today) {
	own_progress(data, course_id).checkpoints[unit_id] ??= today;
	count_session(data, course_id, today);
}

export const finish_practice = count_session;

/** @param {import('./build_course.js').PathStep} step */
export const is_step_done = (progress, step) => !!(step.kind === 'lesson' ? progress.lessons[step.id] : progress.checkpoints[step.id]);

/** Where you are on the path: the first step not done (the path's length once it's all done). */
export function current_index(course, progress) {
	const index = course.path.findIndex((step) => !is_step_done(progress, step));
	return index === -1 ? course.path.length : index;
}

/** @returns {'done' | 'current' | 'locked'} */
export const step_state = (course, progress, index) => {
	if (is_step_done(progress, course.path[index])) return 'done';
	return index === current_index(course, progress) ? 'current' : 'locked';
};

/** Items due for review, weakest first. */
export function due_items(course, progress, today, limit = Infinity) {
	return Object.entries(progress.items)
		.filter(([id, record]) => record.due <= today && course.item_by_id[id])
		.sort(([, a], [, b]) => a.box - b.box || a.due.localeCompare(b.due))
		.slice(0, limit)
		.map(([id]) => course.item_by_id[id]);
}

export const lessons_done = (course, progress) => course.lessons.filter((l) => progress.lessons[l.id]).length;
export const words_met = (course, progress) => Object.keys(progress.items).filter((id) => course.item_by_id[id]).length;

/** How far through a course you are, 0 to 100: the path's steps done, or for a range, its items met. */
export function percent_done(course, progress) {
	const [done, total] = course.range
		? [words_met(course, progress), course.items.length]
		: [course.path.filter((step) => is_step_done(progress, step)).length, course.path.length];
	if (!total || !done) return 0;
	// Never 0% once started, nor 100% till it's all done.
	return done === total ? 100 : Math.min(99, Math.max(1, Math.round((done / total) * 100)));
}
