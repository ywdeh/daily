// JS mirror of the motion tokens in tokens.css, for Svelte transitions and animate().
import { quintOut } from 'svelte/easing';
import { fade, slide } from 'svelte/transition';

const reduced = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const d = (ms) => (reduced() ? 0 : ms);

export const DUR = {
	get fast() { return d(140); },
	get base() { return d(220); },
	get slow() { return d(360); },
	get shake() { return d(420); }
};
// --ease-out, cubic-bezier(0.22, 1, 0.36, 1), is the quint ease-out curve.
export const ease = quintOut;
export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'; // for element.animate()
const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

/**
 * Shakes something once, the way a wrong answer does: the `shake` keyframes in app.css,
 * played on the element itself so they don't replace an animation it already has.
 * @param {HTMLElement} node
 */
export function shake(node) {
	const x = (px) => ({ transform: `translateX(${px}px)` });
	node.animate(
		[
			{ offset: 0, ...x(0) },
			{ offset: 0.1, ...x(-1) },
			{ offset: 0.2, ...x(2) },
			{ offset: 0.3, ...x(-4) },
			{ offset: 0.4, ...x(4) },
			{ offset: 0.5, ...x(-4) },
			{ offset: 0.6, ...x(4) },
			{ offset: 0.7, ...x(-4) },
			{ offset: 0.8, ...x(2) },
			{ offset: 0.9, ...x(-1) },
			{ offset: 1, ...x(0) }
		],
		{ duration: DUR.shake, easing: EASE_IN_OUT }
	);
}

// ---- A block whose content reflows: use:glideHeight ----
// When what's inside wraps onto another line or unwraps (a button swapped for a field,
// a narrower window), the block eases to its new height instead of jumping, and
// whatever is below slides with it.
/** @param {HTMLElement} node */
export function glideHeight(node) {
	let last = 0;
	/** @type {Animation | null} */
	let running = null;
	node.dataset.glide = ''; // glideSizes leaves it to this
	const ro = new ResizeObserver(() => {
		if (!node.isConnected) return ro.disconnect(); // gone from the page
		if (running) return; // our own animation resizing it
		const now = node.offsetHeight;
		if (last && now !== last && DUR.base) {
			// Runs before the frame is painted, so the jump is never seen.
			running = node.animate([{ height: `${last}px`, overflow: 'hidden' }, { height: `${now}px`, overflow: 'hidden' }], {
				duration: DUR.base,
				easing: EASE_OUT
			});
			running.finished.catch(() => {}).finally(() => {
				running = null;
				last = node.offsetHeight; // it may have changed again meanwhile
			});
		}
		last = now;
	});
	ro.observe(node);
	return { destroy: () => (ro.disconnect(), running?.cancel()) };
}

/**
 * The whole site at once: every flex row set to wrap glides as above, found as it's
 * added to the page, so a new one needs nothing extra. Call once with the page's root.
 * @param {HTMLElement} root
 */
export function glideWraps(root) {
	const seen = new WeakSet();
	/** @param {Element} el */
	const take = (el) => {
		if (!(el instanceof HTMLElement) || seen.has(el)) return;
		const s = getComputedStyle(el);
		if (s.flexWrap !== 'wrap' || !s.display.endsWith('flex')) return;
		seen.add(el);
		glideHeight(el);
	};
	/** @param {Node} node */
	const scan = (node) => {
		if (!(node instanceof Element)) return;
		take(node);
		node.querySelectorAll('*').forEach(take);
	};
	scan(root);
	const mo = new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(scan)));
	mo.observe(root, { childList: true, subtree: true });
	return () => mo.disconnect();
}

// ---- Everything that changes size at once: glideSizes(roots, change) ----
// For a change that resizes much of the screen in one go (a new language: every label
// gets longer or shorter). Each visible box, such as a button, a pill or a card, is
// measured before and after, and the ones that changed ease from the old size to the new,
// so what sits beside or below them slides along instead of jumping. The words themselves
// change at once. Rows already gliding on their own (glideHeight) are left to that.
const BOXY = 'button, a, input, select, textarea, label, [role="tab"], [role="radio"]';
/** @param {Element} el */
const boxy = (el) => {
	if (el.matches(BOXY)) return true;
	const s = getComputedStyle(el);
	return s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.borderTopWidth !== '0px' || s.borderLeftWidth !== '0px';
};
/**
 * @param {Element[]} roots
 * @param {() => Promise<void> | void} change  makes the change and resolves once the DOM shows it
 */
export async function glideSizes(roots, change) {
	if (!DUR.base) return change();
	/** @type {Map<HTMLElement, { w: number, h: number }>} */
	const before = new Map();
	for (const root of roots) {
		for (const el of root.querySelectorAll('*')) {
			if (!(el instanceof HTMLElement) || el.closest('[data-glide]') === el || !el.offsetParent) continue;
			const d = getComputedStyle(el).display;
			if (d === 'inline' || d === 'contents' || !boxy(el)) continue;
			before.set(el, { w: el.offsetWidth, h: el.offsetHeight });
		}
	}
	await change();
	for (const [el, was] of before) {
		if (!el.isConnected) continue;
		const w = el.offsetWidth, h = el.offsetHeight;
		if (w === was.w && h === was.h) continue;
		const from = { overflow: 'hidden', boxSizing: 'border-box', width: `${was.w}px`, height: `${was.h}px` };
		const to = { overflow: 'hidden', boxSizing: 'border-box', width: `${w}px`, height: `${h}px` };
		if (w === was.w) (delete from.width, delete to.width);
		// A box growing round a longer label would wrap it until it's wide enough: keep the
		// label on one line meanwhile (it's clipped, and revealed as the box widens).
		else from.whiteSpace = to.whiteSpace = 'nowrap';
		if (h === was.h) (delete from.height, delete to.height);
		el.animate([from, to], { duration: DUR.base, easing: EASE_OUT });
	}
}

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
