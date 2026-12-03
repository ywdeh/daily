// How bright the wisp is. Glow fades with time and comes back from what you do: tasks
// done, lessons, and time spent playing with it. Saved as { glow, at, bond }.
//   glow  0–1, as of `at` (ms)
//   bond  how used to you it has grown (only goes up): it comes closer more readily

/** Faint, never gone. */
export const min_glow = 0.08;
/** Full to faint in about two days. */
const fade_per_hour = 1 / 48;

/** What each thing gives. */
export const gifts = {
	task: 0.1,
	lesson: 0.15,
	checkpoint: 0.2,
	practice: 0.08,
	catch: 0.03,
	/** per second spent close to it */
	company: 0.0025
};

export function glow_now(wisp, now = Date.now()) {
	const hours = Math.max(0, now - wisp.at) / 3_600_000;
	return Math.max(min_glow, wisp.glow - hours * fade_per_hour);
}

/** Adds to its glow (and to the bond, for time together). */
export function brighten(wisp, amount, now = Date.now()) {
	wisp.glow = Math.min(1, glow_now(wisp, now) + amount);
	wisp.at = now;
}

export function grow_bond(wisp, seconds) {
	wisp.bond = Math.round((wisp.bond + seconds) * 10) / 10;
}

/** 0 → a stranger, 1 → fully at ease with you (after about an hour together). */
export const ease_with_you = (wisp) => Math.min(1, wisp.bond / 3600);
