// A highlight that slides to whichever child is current, instead of jumping.
// Use on a container: <nav use:glide={'[aria-current="page"]'}>. The container
// needs class has-glide; the highlight is a .glide span layered behind the children.
// It copies the chosen child's data-accent, so it can take that child's colour.

/** @param {HTMLElement} node @param {string} selector */
export function glide(node, selector) {
	const ind = document.createElement('span');
	ind.className = 'glide';
	ind.setAttribute('aria-hidden', 'true');
	node.append(ind); // last, so :nth-child rules on the real children still hold

	let first = true;
	const place = () => {
		const el = /** @type {HTMLElement | null} */ (node.querySelector(selector));
		if (!el || el.offsetParent === null) {
			ind.style.opacity = '0';
			return;
		}
		if (first) ind.style.transition = 'none'; // appear in place, slide from then on
		ind.style.opacity = '1';
		ind.style.left = `${el.offsetLeft}px`;
		ind.style.top = `${el.offsetTop}px`;
		ind.style.width = `${el.offsetWidth}px`;
		ind.style.height = `${el.offsetHeight}px`;
		// Only touch it when it changes: the observer below would see every write.
		const accent = el.dataset.accent;
		if (accent && ind.dataset.accent !== accent) ind.dataset.accent = accent;
		else if (!accent && ind.dataset.accent) delete ind.dataset.accent;
		if (first) {
			ind.getBoundingClientRect();
			ind.style.transition = '';
			first = false;
		}
	};

	const mo = new MutationObserver(place);
	mo.observe(node, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected', 'data-accent'] });
	const ro = new ResizeObserver(() => {
		first = true; // a resize moves things for other reasons: follow, don't animate
		place();
	});
	ro.observe(node);
	place();

	return {
		update(next) {
			selector = next;
			place();
		},
		destroy() {
			mo.disconnect();
			ro.disconnect();
			ind.remove();
		}
	};
}
