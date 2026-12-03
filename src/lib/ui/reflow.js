// Things changing size ease to it instead of jumping, so what's below slides along.
import { durations } from './motion.js';

const ease_out = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** use:glide_height on a block whose content reflows: it eases to its new height. @param {HTMLElement} node */
export function glide_height(node) {
	let last = 0;
	/** @type {Animation | null} */
	let running = null;
	const observer = new ResizeObserver(() => {
		if (!node.isConnected) return observer.disconnect();
		if (running) return;
		const now = node.offsetHeight;
		if (last && now !== last && durations.base) {
			const frame = (h) => ({ height: `${h}px`, overflow: 'hidden' });
			running = node.animate([frame(last), frame(now)], { duration: durations.base, easing: ease_out });
			running.finished
				.catch(() => {})
				.finally(() => {
					running = null;
					last = node.offsetHeight;
				});
		}
		last = now;
	});
	observer.observe(node);
	return { destroy: () => (observer.disconnect(), running?.cancel()) };
}
