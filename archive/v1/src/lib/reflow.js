// Things changing size ease to it instead of jumping, so what's beside or below slides along.
import { DUR, EASE_OUT } from './motion.js';

/**
 * use:glideHeight, a block whose content reflows (wraps onto another line, a button
 * swapped for a field): it eases to its new height.
 * @param {HTMLElement} node
 */
export function glideHeight(node) {
	let last = 0;
	/** @type {Animation | null} */
	let running = null;
	const ro = new ResizeObserver(() => {
		if (!node.isConnected) return ro.disconnect();
		if (running) return; // our own animation resizing it
		const now = node.offsetHeight;
		if (last && now !== last && DUR.base) {
			// Runs before the frame is painted, so the jump is never seen.
			const frame = (h) => ({ height: `${h}px`, overflow: 'hidden' });
			running = node.animate([frame(last), frame(now)], { duration: DUR.base, easing: EASE_OUT });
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
 * Every flex row set to wrap, site-wide, glides as above: found as it's added to the page,
 * so a new one needs nothing extra. Call once with the page's root; returns a cleanup.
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
