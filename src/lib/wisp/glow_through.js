// Behind something, the wisp still shows: its light comes through what covers it, soft and
// spread out, the way a torch held to your fingers lights them from inside. Drawn on a
// canvas over the page, only within the things that cover it.

/** @typedef {{ left: number, top: number, width: number, height: number, radius: number }} Cover */

/** How opaque a computed background colour is, 0…1. @param {string} colour */
function opacity_of(colour) {
	if (!colour || colour === 'transparent') return 0;
	const slash = colour.match(/\/\s*([\d.]+)(%?)\s*\)$/);
	if (slash) return parseFloat(slash[1]) / (slash[2] ? 100 : 1);
	const rgba = colour.match(/^rgba\([^)]*,\s*([\d.]+)\s*\)$/);
	return rgba ? parseFloat(rgba[1]) : 1;
}

/** How far its light reaches through things. */
export const reach = 130;

/**
 * Everything on the page with a body (a background) its light could come through: looked
 * for now and then, not every frame (the page changes, but not that fast).
 * @returns {{ element: Element, radius: number }[]}
 */
export function find_bodies() {
	const found = [];
	for (const element of document.body.querySelectorAll('*')) {
		if (element instanceof HTMLCanvasElement || element.closest('[data-wisp-talk]')) continue;
		const style = getComputedStyle(element);
		if (opacity_of(style.backgroundColor) <= 0.3 && style.backgroundImage === 'none') continue;
		if (element.checkVisibility && !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
		found.push({ element, radius: parseFloat(style.borderTopLeftRadius) || 0 });
	}
	return found;
}

/**
 * Of those, what its light at (x, y) falls on: anything within its reach, the same all round.
 * @param {{ element: Element, radius: number }[]} bodies @param {number} x @param {number} y
 * @returns {Cover[]}
 */
export function find_covers(bodies, x, y) {
	const covers = [];
	for (const { element, radius } of bodies) {
		const box = element.getBoundingClientRect();
		if (!box.width || !box.height) continue;
		const dx = Math.max(box.left - x, 0, x - box.right);
		const dy = Math.max(box.top - y, 0, y - box.bottom);
		if (dx * dx + dy * dy > reach * reach) continue;
		covers.push({ left: box.left, top: box.top, width: box.width, height: box.height, radius: Math.min(radius, box.width / 2, box.height / 2) });
	}
	return covers;
}

/**
 * Its light, through what covers it: a wide soft spread and a brighter, paler heart right
 * over it, only inside the covers.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Cover[]} covers
 * @param {{ x: number, y: number, color: number[], strength: number, width: number, height: number }} light
 */
export function draw_through(ctx, covers, { x, y, color, strength, width, height }) {
	ctx.clearRect(0, 0, width, height);
	if (!covers.length || strength < 0.01) return;
	ctx.save();
	ctx.beginPath();
	for (const cover of covers) ctx.roundRect(cover.left, cover.top, cover.width, cover.height, cover.radius);
	ctx.clip();
	ctx.globalCompositeOperation = 'lighter';
	const [r, g, b] = color.map((c) => c | 0);
	// The spread: light scattered all through the thing.
	const wide = ctx.createRadialGradient(x, y, 0, x, y, reach);
	wide.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.3 * strength})`);
	wide.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${0.11 * strength})`);
	wide.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
	ctx.fillStyle = wide;
	ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
	// Where it's closest, a little more, melting into the rest (no bright spot).
	const heart = ctx.createRadialGradient(x, y, 0, x, y, 70);
	heart.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.14 * strength})`);
	heart.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${0.05 * strength})`);
	heart.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
	ctx.fillStyle = heart;
	ctx.fillRect(x - 70, y - 70, 140, 140);
	ctx.restore();
}
