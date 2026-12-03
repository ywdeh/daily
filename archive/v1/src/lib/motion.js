// Motion in JS: the timing tokens from tokens.css, and the small effects that are played
// from code rather than by a class.
import { quintOut } from 'svelte/easing';
import { fade, slide } from 'svelte/transition';

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A duration, or 0 with reduced motion. @param {number} ms */
export const d = (ms) => (reduced() ? 0 : ms);

export const DUR = {
	get fast() { return d(140); },
	get base() { return d(220); },
	get slow() { return d(360); }
};
export const ease = quintOut; // --ease-out, cubic-bezier(0.22, 1, 0.36, 1), is this curve
export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'; // for element.animate()
const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

// ---- One-shot effects, played on the element itself so they don't replace an animation
// it already has. They mirror the `shake` and `pop` keyframes in app.css. ----

/** A wrong answer or entry: a quick shake. @param {HTMLElement} node */
export function shake(node) {
	const x = [0, -1, 2, -4, 4, -4, 4, -4, 2, -1, 0];
	node.animate(
		x.map((px) => ({ transform: `translateX(${px}px)` })),
		{ duration: d(420), easing: EASE_IN_OUT }
	);
}

/**
 * Something you just did, like ticking a box: it swells a touch and settles. Call it from
 * the click, not from a class, so things already done don't pop when a page loads.
 * @param {HTMLElement | null | undefined} node
 * @param {number} [size] how big it gets at most
 */
export function pop(node, size = 1.08) {
	if (!node || !DUR.base) return;
	node.animate([{ transform: 'scale(1)' }, { transform: `scale(${size})`, offset: 0.4 }, { transform: 'scale(1)' }], {
		duration: d(280),
		easing: EASE_OUT
	});
}
// Rows of a list that falls back to built-in placeholders. Use
//   in:rowIn={{ swap: hub.placeholders || hub.routines.length === 1, first: i === 0 }}
//   out:rowOut={{ swap: hub.placeholders, first: i === 0 }}
// (one item right after a change means there were none before). Rows slide open and
// closed. When the whole list swaps between your items and the placeholders, the top row
// changes in place: the old one fades out, then the new one fades in where it was.
const SWAP_OUT = 120;

/** @param {HTMLElement} node @param {{ swap: boolean, first: boolean }} p */
export function rowIn(node, { swap, first }) {
	// In place only if a row is really leaving from here (Svelte marks leaving rows inert).
	const replacing = !!node.parentElement?.querySelector(':scope > [inert]');
	if (swap && first && replacing) return fade(node, { delay: d(SWAP_OUT), duration: DUR.base, easing: ease });
	return slide(node, { duration: DUR.base, easing: ease });
}

/** @param {HTMLElement} node @param {{ swap: boolean, first: boolean }} p */
export function rowOut(node, { swap, first }) {
	swap ||= node.classList.contains('placeholder'); // a placeholder only leaves for your own items
	if (!swap) return slide(node, { duration: DUR.base, easing: ease });
	if (!first) {
		// Svelte lifts leaving rows out of the flow so the rest can glide up. In a swap
		// nothing stays to glide, so keep them in the flow and let them close instead.
		Object.assign(node.style, { position: '', width: '', height: '', transform: '' });
		return slide(node, { duration: DUR.base, easing: ease });
	}
	// Pinned where it was, out of the flow, so the row taking its place sits under it.
	const parent = /** @type {HTMLElement} */ (node.offsetParent ?? node.parentElement);
	if (parent && getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
	const { offsetTop: top, offsetLeft: left, offsetWidth: width, offsetHeight: height } = node;
	Object.assign(node.style, { position: 'absolute', top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px`, margin: '0', zIndex: '1', pointerEvents: 'none' });
	return fade(node, { duration: d(SWAP_OUT), easing: ease });
}
