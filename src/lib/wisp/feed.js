// Something you did (a task, a lesson): the wisp is glad, and goes to where it happened.
import { tell_wisp, center_of } from './wisp_events.js';

/**
 * @param {unknown} _app
 * @param {'task' | 'lesson' | 'checkpoint' | 'practice'} kind
 * @param {string} _key  what was done, e.g. a task's id
 * @param {Element | null} [at]  where on screen it happened
 */
export function feed_wisp(_app, kind, _key, at = null) {
	// A finished lesson or checkpoint lifts it more than one ticked-off task.
	const strength = kind === 'task' ? 0.25 : kind === 'practice' ? 0.3 : 0.45;
	tell_wisp('joy', { ...(at ? center_of(at) : { x: innerWidth / 2, y: innerHeight / 3 }), strength });
}
