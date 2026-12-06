// A painter's kit for the wisp, so it looks a little painted rather than drawn: a few brush
// dabs (soft, irregular, with the streaks of bristles in them), made once, in white, then
// tinted to its colour as it changes. Small canvases, made in the browser the first time
// they're needed.

/** Repeatable randomness, so every visit paints the same brushes. */
function seeded(seed) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const canvas = (width, height) => {
	const element = document.createElement('canvas');
	element.width = width;
	element.height = height;
	return element;
};

export const dab_width = 96;
const dab_height = 48;

/**
 * One dab, lying along x: a soft body, its edge broken up, and bristle streaks running
 * through it, thicker in the middle, each a little curved, some longer than others.
 */
function make_dab(seed) {
	const random = seeded(seed);
	const dab = canvas(dab_width, dab_height);
	const ctx = /** @type {CanvasRenderingContext2D} */ (dab.getContext('2d'));
	const cx = dab_width / 2;
	const cy = dab_height / 2;
	const rx = dab_width * 0.44;
	const ry = dab_height * 0.36;
	// The body: a soft lozenge, faint, so the bristles carry the shape.
	ctx.save();
	ctx.translate(cx, cy);
	ctx.scale(1, ry / rx);
	const body = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
	body.addColorStop(0, 'rgba(255,255,255,0.42)');
	body.addColorStop(0.6, 'rgba(255,255,255,0.22)');
	body.addColorStop(1, 'rgba(255,255,255,0)');
	ctx.fillStyle = body;
	ctx.beginPath();
	ctx.arc(0, 0, rx, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();
	// The bristles: across the dab, each from a ragged start to a ragged end.
	const bend = (random() - 0.5) * 10;
	ctx.lineCap = 'round';
	for (let i = 0; i < 34; i++) {
		const across = (random() * 2 - 1) * 0.95;
		const reach = Math.sqrt(1 - across * across);
		const from = cx - rx * reach * (0.55 + random() * 0.45);
		const to = cx + rx * reach * (0.55 + random() * 0.45);
		const y = cy + across * ry;
		ctx.strokeStyle = `rgba(255,255,255,${0.12 + random() * 0.3 * reach})`;
		ctx.lineWidth = 0.6 + random() * 2.2 * reach;
		ctx.beginPath();
		ctx.moveTo(from, y);
		ctx.quadraticCurveTo(cx, y + bend * (0.5 + random() * 0.5), to, y + (random() - 0.5) * 2);
		ctx.stroke();
	}
	return dab;
}

/** @type {HTMLCanvasElement[] | null} */
let dabs = null;
/** The dabs, in white (made the first time). */
function white_dabs() {
	return (dabs ??= [11, 23, 37, 41, 59].map(make_dab));
}
export const dab_kinds = 5;

/** Dabs tinted to a colour, kept for the last few colours asked for (it changes slowly). */
const tinted = new Map();
/**
 * The dabs in `rgb` (rounded, so a colour drifting slowly doesn't make new ones every frame).
 * @param {number[]} rgb
 * @returns {HTMLCanvasElement[]}
 */
export function dabs_in(rgb) {
	const key = rgb.map((c) => Math.round(c / 6) * 6).join(',');
	let set = tinted.get(key);
	if (set) return set;
	set = white_dabs().map((white) => {
		const dab = canvas(dab_width, dab_height);
		const ctx = /** @type {CanvasRenderingContext2D} */ (dab.getContext('2d'));
		ctx.drawImage(white, 0, 0);
		ctx.globalCompositeOperation = 'source-in';
		ctx.fillStyle = `rgb(${key})`;
		ctx.fillRect(0, 0, dab_width, dab_height);
		return dab;
	});
	tinted.set(key, set);
	// Only the last few: older colours are gone for good.
	if (tinted.size > 24) tinted.delete(tinted.keys().next().value);
	return set;
}
