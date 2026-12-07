// The few ways the wisp reaches into the page: it wears its colour as the page's accent and
// nudges what it bumps into. (What it pours itself into lights up: see glow_through.js.)

/** The page's accent becomes the wisp's colour; null gives it back to the page's own. @param {number[] | null} rgb */
export function wear_colour(rgb) {
	const root = document.documentElement;
	if (!rgb) return root.style.removeProperty('--accent');
	root.style.setProperty('--accent', `rgb(${rgb[0] | 0} ${rgb[1] | 0} ${rgb[2] | 0})`);
}

/**
 * Nudges `element`, or whatever sits under the point, the way the wisp was going.
 * @param {{ x: number, y: number, dx: number, dy: number, element?: Element }} knock
 */
export function bump_element({ x, y, dx, dy, element }) {
	const under = element ?? document.elementFromPoint(x, y)?.closest('button, li, h1, .add, .chip, p');
	if (!under || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	under.animate(
		[{ translate: '0 0' }, { translate: `${dx * 6}px ${dy * 6}px` }, { translate: `${-dx * 2}px ${-dy * 2}px` }, { translate: '0 0' }],
		{ duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
	);
}
