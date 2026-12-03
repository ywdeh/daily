// The few ways the wisp reaches into the page: it wears its colour as the page's accent,
// nudges what it bumps into, and pours its colour into things (and takes it back).

/** @type {HTMLElement | null} what holds its colour now */
let infused = null;

/** Gives an element back as it was. @param {HTMLElement} element */
function drain(element) {
	element.classList.remove('wisp_infused');
	for (const name of ['--infuse_x', '--infuse_y', '--infuse_front', '--infuse_rgb']) element.style.removeProperty(name);
	if (element.hasAttribute('data-wisp-relative')) {
		element.style.removeProperty('position');
		element.removeAttribute('data-wisp-relative');
	}
}

/**
 * Its colour flows into something like energy: spreading from where the wisp is (`at`,
 * relative to the element's corner) until, at `amount` 1, it has filled it, tinting it and
 * everything in it (words, icons, marks); going back down, it drains toward the same
 * place. 0 gives it back as it was. (base.css draws the tint.)
 * @param {HTMLElement | null} element
 * @param {number} amount 0…1
 * @param {number[]} rgb
 * @param {{ x: number, y: number }} [at]
 */
export function infuse(element, amount, rgb, at = { x: 0, y: 0 }) {
	if (infused && (infused !== element || amount < 0.005)) {
		drain(infused);
		infused = null;
	}
	if (!element || amount < 0.005) return;
	if (!infused) {
		infused = element;
		if (getComputedStyle(element).position === 'static') {
			element.style.position = 'relative';
			element.setAttribute('data-wisp-relative', '');
		}
		element.classList.add('wisp_infused');
	}
	// Far enough to reach every corner from where it started, with a soft front.
	const { width, height } = element.getBoundingClientRect();
	const reach = Math.hypot(Math.max(at.x, width - at.x), Math.max(at.y, height - at.y)) + 30;
	element.style.setProperty('--infuse_x', `${at.x.toFixed(1)}px`);
	element.style.setProperty('--infuse_y', `${at.y.toFixed(1)}px`);
	element.style.setProperty('--infuse_front', `${(amount * reach).toFixed(1)}px`);
	element.style.setProperty('--infuse_rgb', `${rgb[0] | 0} ${rgb[1] | 0} ${rgb[2] | 0}`);
}

/** The page's accent becomes the wisp's colour; null gives it back to the theme. @param {number[] | null} rgb */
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
