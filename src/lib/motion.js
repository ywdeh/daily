// JS mirror of the motion tokens in tokens.css, for Svelte transitions.
import { cubicOut } from 'svelte/easing';
import { fade, slide } from 'svelte/transition';

const reduced = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const d = (ms) => (reduced() ? 0 : ms);

export const DUR = {
	get fast() { return d(140); },
	get base() { return d(220); },
	get slow() { return d(360); }
};
export const ease = cubicOut;

// ---- Rows of a list that falls back to built-in placeholders ----
// Use in:rowIn={{ swap: hub.placeholders || hub.routines.length === 1, first: i === 0 }}
// (one item right after a change means there were none before) and
// out:rowOut={{ swap: hub.placeholders, first: i === 0 }}.
// Rows slide open and closed. When the whole list swaps between your own items and
// the placeholders, the top row changes in place instead: the old one fades out where
// it is, then the new one fades in under it, one after the other so the two names never
// overlap. Rows past the first still slide.
const SWAP_OUT = 120;

/** @param {HTMLElement} node @param {{ swap: boolean, first: boolean }} p */
export function rowIn(node, { swap, first }) {
	// In place only if a row is really leaving from here (Svelte marks leaving rows inert);
	// a row that stays, like a used starter turning back into a placeholder, leaves no gap.
	const replacing = !!node.parentElement?.querySelector(':scope > [inert]');
	if (swap && first && replacing) return fade(node, { delay: d(SWAP_OUT), duration: DUR.base, easing: ease });
	return slide(node, { duration: DUR.base, easing: ease });
}

/** @param {HTMLElement} node @param {{ swap: boolean, first: boolean }} p */
export function rowOut(node, { swap, first }) {
	// A placeholder only ever leaves because your own items replace it.
	swap ||= node.classList.contains('placeholder');
	if (swap && !first) {
		// Svelte lifts leaving rows out of the flow so the rest can glide into place. In a
		// swap nothing stays to glide, so the list would lose their height at once and
		// whatever is below would jump. Keep them in the flow and let them close instead.
		Object.assign(node.style, { position: '', width: '', height: '', transform: '' });
		return slide(node, { duration: DUR.base, easing: ease });
	}
	if (!swap) return slide(node, { duration: DUR.base, easing: ease });
	// Out of the flow, pinned where it was, so the row taking its place sits under it.
	const parent = /** @type {HTMLElement} */ (node.offsetParent ?? node.parentElement);
	if (parent && getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
	const { offsetTop: top, offsetLeft: left, offsetWidth: width, offsetHeight: height } = node;
	Object.assign(node.style, { position: 'absolute', top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px`, margin: '0', zIndex: '1', pointerEvents: 'none' });
	return fade(node, { duration: d(SWAP_OUT), easing: ease });
}
