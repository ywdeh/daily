// use:glide={selector} on a container: a highlight behind whichever child matches the
// selector, sliding to the next one instead of jumping. The edge facing the way it goes
// leads and the other follows a beat later, so it stretches a little on the way and
// settles as it lands, with no bounce. The container needs class has-glide; the highlight
// is a .glide span behind the children, wearing the chosen child's data-accent if any.
import { DUR, ease } from './motion.js';

const clamp = (p) => Math.min(1, Math.max(0, p));
const lerp = (a, b, p) => a + (b - a) * p;
const LAG = 0.08; // how far behind the trailing edge starts, as a share of the move

/**
 * The frames of one move, from one box to another.
 * @param {{ l: number, t: number, w: number, h: number }} a
 * @param {{ l: number, t: number, w: number, h: number }} b
 */
function frames(a, b) {
	const right = b.l + b.w / 2 >= a.l + a.w / 2;
	const out = [];
	const N = 24;
	for (let i = 0; i <= N; i++) {
		const p = i / N;
		const lead = ease(clamp(p / (1 - LAG)));
		const trail = ease(clamp((p - LAG) / (1 - LAG)));
		// Moving right the right edge leads; moving left, the left one does.
		const L = lerp(a.l, b.l, right ? trail : lead);
		const R = lerp(a.l + a.w, b.l + b.w, right ? lead : trail);
		const T = lerp(a.t, b.t, (lead + trail) / 2);
		const B = lerp(a.t + a.h, b.t + b.h, (lead + trail) / 2);
		// Each frame is how far off the target the edges are, not where they are: the
		// animation adds it to wherever the target sits (composite 'add'), so if the layout
		// shifts mid-move it still lands on the tab.
		const px = (v) => `${Math.round(v * 100) / 100}px`;
		out.push({ left: px(L - b.l), right: px(b.l + b.w - R), top: px(T - b.t), bottom: px(b.t + b.h - B) });
	}
	return out;
}
/** @param {HTMLElement} node @param {string} selector */
export function glide(node, selector) {
	const ind = document.createElement('span');
	ind.className = 'glide';
	ind.setAttribute('aria-hidden', 'true');
	node.append(ind); // last, so :nth-child rules on the real children still hold

	let first = true;
	/** @type {{ l: number, t: number, w: number, h: number } | null} */
	let at = null;
	let inside = ''; // the container's inner size it was last set for
	/** @type {HTMLElement | null} the child it's on */
	let atEl = null;
	/** @type {Animation | null} */
	let moving = null;

	/** Where an element sits inside the container, unrounded (offsetLeft rounds). @param {Element} el */
	const box = (el) => {
		const r = el.getBoundingClientRect();
		const n = node.getBoundingClientRect();
		return { l: r.left - n.left - node.clientLeft, t: r.top - n.top - node.clientTop, w: r.width, h: r.height };
	};

	const place = () => {
		const el = /** @type {HTMLElement | null} */ (node.querySelector(selector));
		if (!el || el.offsetParent === null) {
			ind.style.opacity = '0';
			return;
		}
		const to = box(el);
		// Set by its four edges, so the container's size counts too: when it grows or wraps
		// around a child that stays put, the right and bottom edges must follow.
		const n = node.getBoundingClientRect();
		const w = n.width - (node.offsetWidth - node.clientWidth);
		const h = n.height - (node.offsetHeight - node.clientHeight);
		const moved = !at || to.l !== at.l || to.t !== at.t || to.w !== at.w || to.h !== at.h || inside !== `${w}x${h}`;
		// Only touch it when it changes: the observer below would see every write.
		const accent = el.dataset.accent;
		if (accent && ind.dataset.accent !== accent) ind.dataset.accent = accent;
		else if (!accent && ind.dataset.accent) delete ind.dataset.accent;
		ind.style.opacity = '1';
		const instant = first;
		first = false;
		if (!moved) return;

		const set = () => {
			// By its four edges, from the container's inside (unrounded: clientWidth rounds).
			ind.style.left = `${to.l}px`;
			ind.style.top = `${to.t}px`;
			ind.style.right = `${w - to.l - to.w}px`;
			ind.style.bottom = `${h - to.t - to.h}px`;
			at = to;
			inside = `${w}x${h}`;
		};
		// Same child, new size or place: the layout changed under it. Follow it; a move under
		// way carries on toward where it now is.
		if (el === atEl) return set();
		atEl = el;
		const from = at && !instant && DUR.slow ? (moving ? box(ind) : at) : null;
		moving?.cancel();
		moving = null;
		set();
		if (!from) return; // appear in place, move from then on
		// Quick, so a pick feels instant; further goes a little longer, up to the slow beat.
		const far = Math.abs(to.l - from.l) + Math.abs(to.t - from.t);
		moving = ind.animate(frames(from, to), { duration: DUR.base + Math.min(far, 300) * 0.3, easing: 'linear', composite: 'add' });
		moving.finished.then(() => (moving = null), () => {});
	};

	// Watched for size: the container and each child, since a child can grow inside a
	// container that doesn't (a longer label), moving the ones after it.
	const ro = new ResizeObserver(place);
	const watch = () => {
		for (const child of node.children) if (child !== ind) ro.observe(child);
	};
	const mo = new MutationObserver((list) => {
		if (list.some((m) => m.type === 'childList')) watch();
		place();
	});
	mo.observe(node, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected', 'data-accent'] });
	ro.observe(node);
	watch();
	place();

	return {
		update(next) {
			selector = next;
			place();
		},
		destroy() {
			mo.disconnect();
			ro.disconnect();
			moving?.cancel();
			ind.remove();
		}
	};
}
