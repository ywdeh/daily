// What you do that brightens the wisp: it gets the glow, and goes to where it happened.
// Each thing feeds it once a day, so ticking a task off and on again gives nothing more.
import { brighten, gifts } from './glow.js';
import { tell_wisp, center_of } from './wisp_events.js';
import { clock } from '#lib/state/clock.svelte.js';

/**
 * @param {import('#lib/state/app_state.svelte.js').AppState} app
 * @param {keyof typeof gifts} kind
 * @param {string} key  what was done, e.g. a task's id
 * @param {Element | null} [at]  where on screen it happened
 */
export function feed_wisp(app, kind, key, at = null) {
	const wisp = app.data.wisp;
	if (wisp.fed.day !== clock.today) wisp.fed = { day: clock.today, keys: [] };
	const first_time = !wisp.fed.keys.includes(key);
	if (first_time) {
		wisp.fed.keys.push(key);
		brighten(wisp, gifts[kind]);
	}
	tell_wisp('joy', at ? center_of(at) : { x: innerWidth / 2, y: innerHeight / 3 });
}
