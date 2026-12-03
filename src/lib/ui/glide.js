// use:glide={selector} on a container (class has_glide): a highlight behind whichever child
// matches the selector, sliding to the next one instead of jumping. The leading edge goes
// first and the other follows a beat later, so it stretches a little and settles as it lands.
import { durations, ease } from './motion.js';

const clamp = (p) => Math.min(1, Math.max(0, p));
const lerp = (a, b, p) => a + (b - a) * p;
const lag = 0.08;

/** The frames of one move, as offsets from the target (composite 'add'). */
function frames(a, b) {
	const right = b.l + b.w / 2 >= a.l + a.w / 2;
	const out = [];
	const steps = 24;
	const px = (v) => `${Math.round(v * 100) / 100}px`;
	for (let i = 0; i <= steps; i++) {
		const p = i / steps;
		const lead = ease(clamp(p / (1 - lag)));
		const trail = ease(clamp((p - lag) / (1 - lag)));
		const left = lerp(a.l, b.l, right ? trail : lead);
		const right_edge = lerp(a.l + a.w, b.l + b.w, right ? lead : trail);
		const top = lerp(a.t, b.t, (lead + trail) / 2);
		const bottom = lerp(a.t + a.h, b.t + b.h, (lead + trail) / 2);
		out.push({ left: px(left - b.l), right: px(b.l + b.w - right_edge), top: px(top - b.t), bottom: px(b.t + b.h - bottom) });
	}
	return out;
}

/** @param {HTMLElement} node @param {string} selector */
export function glide(node, selector) {
	const highlight = document.createElement('span');
	highlight.className = 'glide';
	highlight.setAttribute('aria-hidden', 'true');
	node.append(highlight);

	let first = true;
	/** @type {{ l: number, t: number, w: number, h: number } | null} */
	let at = null;
	let inside = '';
	/** @type {Element | null} */
	let at_element = null;
	/** @type {Animation | null} */
	let moving = null;

	const box = (el) => {
		const r = el.getBoundingClientRect();
		const n = node.getBoundingClientRect();
		return { l: r.left - n.left - node.clientLeft, t: r.top - n.top - node.clientTop, w: r.width, h: r.height };
	};

	const place = () => {
		const el = /** @type {HTMLElement | null} */ (node.querySelector(selector));
		if (!el || el.offsetParent === null) {
			highlight.style.opacity = '0';
			return;
		}
		const to = box(el);
		const n = node.getBoundingClientRect();
		const w = n.width - (node.offsetWidth - node.clientWidth);
		const h = n.height - (node.offsetHeight - node.clientHeight);
		const moved = !at || to.l !== at.l || to.t !== at.t || to.w !== at.w || to.h !== at.h || inside !== `${w}x${h}`;
		highlight.style.opacity = '1';
		const instant = first;
		first = false;
		if (!moved) return;

		const set = () => {
			highlight.style.left = `${to.l}px`;
			highlight.style.top = `${to.t}px`;
			highlight.style.right = `${w - to.l - to.w}px`;
			highlight.style.bottom = `${h - to.t - to.h}px`;
			at = to;
			inside = `${w}x${h}`;
		};
		if (el === at_element) return set();
		at_element = el;
		const from = at && !instant && durations.slow ? (moving ? box(highlight) : at) : null;
		moving?.cancel();
		moving = null;
		set();
		if (!from) return;
		const far = Math.abs(to.l - from.l) + Math.abs(to.t - from.t);
		moving = highlight.animate(frames(from, to), { duration: durations.base + Math.min(far, 300) * 0.3, easing: 'linear', composite: 'add' });
		moving.finished.then(() => (moving = null), () => {});
	};

	const resize = new ResizeObserver(place);
	const watch = () => {
		for (const child of node.children) if (child !== highlight) resize.observe(child);
	};
	const mutation = new MutationObserver((list) => {
		if (list.some((m) => m.type === 'childList')) watch();
		place();
	});
	mutation.observe(node, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected'] });
	resize.observe(node);
	watch();
	place();

	return {
		update(next) {
			selector = next;
			place();
		},
		destroy() {
			mutation.disconnect();
			resize.disconnect();
			moving?.cancel();
			highlight.remove();
		}
	};
}
