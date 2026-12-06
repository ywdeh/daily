// How bright the wisp is, and how used to you it has grown. Its glow is always the same,
// bright and steady; only `bond` (saved in data.wisp) changes:
//   bond  seconds spent together (only goes up): it comes closer more readily

/** Its glow, 0–1: the same always. */
export const glow = 0.9;

/** Its glow now (always `glow`; kept a function for the places that ask). */
export const glow_now = () => glow;

export function grow_bond(wisp, seconds) {
	wisp.bond = Math.round(((wisp.bond ?? 0) + seconds) * 10) / 10;
}

/** 0 → a stranger, 1 → fully at ease with you (after about an hour together). */
export const ease_with_you = (wisp) => Math.min(1, (wisp.bond ?? 0) / 3600);
