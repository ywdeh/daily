// Painting the wisp: light with no edge anywhere. A wide faint haze, a warmer bloom, a small
// hot centre, each fading out like a soft glow does (a bell curve, not a ring), stretched a
// little the way it moves and breathing slowly. Then its specks, its rings, maybe its eyes,
// and maybe a sign over it. On a dark page light adds up; on a light page it's a mist.

const rgba = (rgb, alpha) => `rgba(${rgb[0] | 0}, ${rgb[1] | 0}, ${rgb[2] | 0}, ${Math.max(0, alpha)})`;

/** A radial glow that falls off smoothly to nothing. */
function soft_glow(ctx, radius, rgb, alpha, falloff = 2.2) {
	const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
	const steps = 10;
	for (let i = 0; i <= steps; i++) {
		const t = i / steps;
		gradient.addColorStop(t, rgba(rgb, alpha * Math.exp(-Math.pow(t * falloff, 2))));
	}
	ctx.fillStyle = gradient;
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.fill();
}

const whiten = (rgb, amount) => rgb.map((c) => c + (255 - c) * amount);

/** Smooth wandering noise, about -1…1: a few sines at odd rates, offset by seed. */
const noise = (t, seed) => (Math.sin(t * 1.7 + seed) * 0.5 + Math.sin(t * 2.9 + seed * 1.3) * 0.3 + Math.sin(t * 5.3 + seed * 0.7) * 0.2);

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{
 *   x: number, y: number, vx: number, vy: number, time: number, color: number[], glow: number,
 *   shimmer: number, dark: boolean, trail: import('./trail.js').WispTrail,
 *   eyes: import('./eyes.js').WispEyes, emote: import('./emote.js').WispEmote, presence: number,
 *   hush: number
 * }} wisp
 */
export function draw_wisp(ctx, { x, y, vx, vy, time, color, glow, shimmer, dark, trail, eyes, emote, presence, hush }) {
	// Tucked in (you're busy): its centre stays as bright, but the light around it draws in
	// close and it flickers less.
	const spread = 1 - hush * 0.4;
	const restless = 1 - hush * 0.7;
	ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
	// Specks and rings stay at full strength, so they still show while it's gone.
	const trail_strength = (0.35 + glow * 0.65) * shimmer;

	for (const speck of trail.specks) {
		const left = 1 - speck.age / speck.life;
		ctx.fillStyle = rgba(color, left * 0.6 * trail_strength);
		ctx.beginPath();
		ctx.arc(speck.x, speck.y, speck.size * (0.4 + left * 0.6), 0, Math.PI * 2);
		ctx.fill();
	}
	for (const ring of trail.rings) {
		const p = ring.age / ring.life;
		ctx.strokeStyle = rgba(color, (1 - p) * 0.5);
		ctx.lineWidth = 2 * (1 - p) + 0.5;
		ctx.beginPath();
		ctx.arc(ring.x, ring.y, 6 + p * 34, 0, Math.PI * 2);
		ctx.stroke();
	}
	if (presence < 0.01) return;
	// Its light never holds steady: a restless flicker on top of everything else.
	const strength = trail_strength * presence * (1 + noise(time, 0) * 0.14 * restless);

	// Breathing. Moving, its light draws out behind it along the way it went, bending as
	// it turns; still, that line shrinks back into a point.
	// Winking out, it shrinks to a point as it fades; popping back, it swells from one.
	const breath = (1 + Math.sin(time * 1.7) * 0.05 + Math.sin(time * 0.6) * 0.03) * (0.25 + presence * 0.75);
	const travel = Math.min(1, Math.hypot(vx, vy) / 700);
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(breath, breath);
	soft_glow(ctx, (60 + glow * 90) * spread, color, (dark ? 0.16 : 0.12) * strength * (1 - travel * 0.4), 2.4);
	ctx.restore();
	draw_streak(ctx, trail.path, color, strength, glow, dark);

	// The bloom isn't one round glow but a few, each drifting around the middle on its
	// own, so its shape is lumpy and always shifting, like a flame.
	const bloom = (20 + glow * 16) * (1 - hush * 0.3);
	const lumps = 4;
	for (let i = 0; i < lumps; i++) {
		ctx.save();
		ctx.translate(x + noise(time * 1.3, i * 7.1) * bloom * 0.45 * restless, y + noise(time * 1.3, i * 3.7 + 50) * bloom * 0.4 * restless);
		ctx.scale(breath, breath);
		const size = bloom * (0.75 + 0.25 * noise(time * 2, i * 11));
		soft_glow(ctx, size, whiten(color, 0.15), ((dark ? 0.5 : 0.32) * strength * (1 - travel * 0.35) * 1.6) / lumps, 2.1);
		ctx.restore();
	}

	// The centre: small and bright, still without an edge, trembling a little.
	ctx.save();
	ctx.translate(x + noise(time * 3, 90) * 1.2, y + noise(time * 3, 130) * 1.2);
	ctx.scale(breath, breath);
	const core = 6 + glow * 3 + eyes.open * 5;
	soft_glow(ctx, core * 1.8 * (1 + noise(time * 4, 170) * 0.08), dark ? whiten(color, 0.75) : color.map((c) => c * 0.8), (dark ? 0.95 : 0.85) * strength, 1.9);
	ctx.restore();

	// Sparks: tiny points flaring and dying inside the glow, new ones every frame.
	const sparks = Math.round((3 + glow * 5) * restless);
	for (let i = 0; i < sparks; i++) {
		const angle = Math.random() * Math.PI * 2;
		const reach = Math.sqrt(Math.random()) * bloom * 1.1;
		ctx.fillStyle = rgba(dark ? whiten(color, 0.5) : color, Math.random() * 0.45 * strength);
		ctx.beginPath();
		ctx.arc(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 0.6 + Math.random() * 1.1, 0, Math.PI * 2);
		ctx.fill();
	}

	ctx.globalCompositeOperation = 'source-over';
	if (eyes.open > 0.02 && presence > 0.5) draw_eyes(ctx, x, y, core * breath, eyes);
	if (emote.alpha > 0) draw_emote(ctx, x, y - core - 22 - emote.rise, emote, color, dark);
}

/**
 * Its light along the way it just went: a soft line, widest and brightest at the wisp and
 * thinning out behind. Drawn as a few strokes, each over a shorter, newer stretch of the
 * path and a little wider, so where they all overlap (by the wisp) it's fullest. One stroke
 * per layer, so the line never beads where segments meet.
 */
function draw_streak(ctx, path, color, strength, glow, dark) {
	if (path.length < 3) return;
	let length = 0;
	for (let i = 1; i < path.length; i++) length += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
	if (length < 6) return;
	const show = Math.min(1, (length - 6) / 40);
	const layers = 6;
	const base = 2.5 + glow * 3;
	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.shadowColor = rgba(color, 0.7 * strength * show);
	ctx.shadowBlur = 18;
	for (let k = 0; k < layers; k++) {
		const from = Math.floor((path.length - 1) * (k / layers));
		ctx.strokeStyle = rgba(k === 0 && dark ? whiten(color, 0.6) : color, (dark ? 0.16 : 0.12) * strength * show);
		ctx.lineWidth = base * (0.6 + k * 0.55);
		ctx.beginPath();
		ctx.moveTo(path[from].x, path[from].y);
		// Through the midpoints, so the bends are curves, not corners.
		for (let i = from + 1; i < path.length - 1; i++) {
			ctx.quadraticCurveTo(path[i].x, path[i].y, (path[i].x + path[i + 1].x) / 2, (path[i].y + path[i + 1].y) / 2);
		}
		const end = path[path.length - 1];
		ctx.lineTo(end.x, end.y);
		ctx.stroke();
	}
	ctx.restore();
}

/** Two small dark ovals on the core, looking where it looks; squeezed, they're > <. */
function draw_eyes(ctx, x, y, core, eyes) {
	if (eyes.squint > 0.5) return draw_squeezed(ctx, x, y, core, eyes);
	if (eyes.content > 0.5) return draw_content(ctx, x, y, core, eyes);
	const gap = core * 0.42;
	// Far over toward what it looks at, so you can tell where its eyes point.
	const shift_x = eyes.look_x * core * 0.42;
	const shift_y = eyes.look_y * core * 0.38;
	// Blinking fades them (and shrinks them a touch), it doesn't squash them flat.
	const height = core * 0.32 * eyes.open * (0.8 + eyes.lid * 0.2);
	const width = core * 0.17 * eyes.open * (0.8 + eyes.lid * 0.2);
	ctx.save();
	// Its head tipped: the pair turns around the middle.
	ctx.translate(x, y);
	ctx.rotate(eyes.tilt);
	ctx.fillStyle = `rgba(20, 22, 30, ${0.85 * eyes.open * eyes.lid})`;
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.ellipse(side * gap + shift_x, shift_y - core * 0.05, width, height, 0, 0, Math.PI * 2);
		ctx.fill();
	}
	ctx.restore();
}

/** Eyes shut happily, ^ ^, tipped with its head. */
function draw_content(ctx, x, y, core, eyes) {
	const gap = core * 0.42;
	const size = core * 0.2;
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(eyes.tilt);
	ctx.strokeStyle = `rgba(20, 22, 30, ${0.92 * eyes.open})`;
	ctx.lineWidth = Math.max(2.4, core * 0.2);
	ctx.lineCap = 'round';
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(side * gap, size * 0.6, size, Math.PI * 1.15, Math.PI * 1.85);
		ctx.stroke();
	}
	ctx.restore();
}

/** Eyes shut tight: a > and a <, pinched toward each other. */
function draw_squeezed(ctx, x, y, core, eyes) {
	const gap = core * 0.46;
	const size = core * 0.27;
	ctx.save();
	ctx.strokeStyle = `rgba(20, 22, 30, ${0.92 * eyes.open})`;
	ctx.lineWidth = Math.max(2.4, core * 0.2);
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	for (const side of [-1, 1]) {
		// Left eye is >, right eye is <: the points face in.
		const tip_x = x + side * gap * 0.55;
		const back_x = x + side * (gap + size * 0.6);
		ctx.beginPath();
		ctx.moveTo(back_x, y - size);
		ctx.lineTo(tip_x, y);
		ctx.lineTo(back_x, y + size);
		ctx.stroke();
	}
	ctx.restore();
}

/**
 * The sign over it, glowing in its colour, each with a little life of its own: it pops in,
 * then ? tilts back and forth, ! jolts, ♪ bobs along, … types itself out, ♥ beats.
 */
function draw_emote(ctx, x, y, emote, color, dark) {
	const t = emote.age;
	// A springy pop in: over-big, then settling.
	const pop = t < 0.45 ? 1 + Math.sin(Math.min(1, t / 0.45) * Math.PI) * 0.35 * (1 - t / 0.45) : 1;
	let text = emote.text;
	let scale = pop * Math.min(1, 0.4 + t * 4);
	let angle = 0;
	let dx = 0;
	let dy = 0;
	switch (text) {
		case '?':
			angle = Math.sin(t * 4.2) * 0.22;
			break;
		case '!':
			// Jolts side to side at first, then stands still.
			dx = Math.sin(t * 55) * 3 * Math.max(0, 1 - t / 0.4);
			scale *= 1 + Math.max(0, 1 - t / 0.25) * 0.25;
			break;
		case '♪':
			dy = -Math.abs(Math.sin(t * 5)) * 5;
			angle = Math.sin(t * 5) * 0.25;
			dx = Math.sin(t * 2.5) * 4;
			break;
		case '…':
			text = '.'.repeat(1 + (Math.floor(t * 3) % 3)).padEnd(3, ' ');
			break;
		case '♥': {
			// Two quick beats, then a rest.
			const beat = (t * 1.4) % 1;
			let thump = 0;
			if (beat < 0.12) thump = Math.sin((beat / 0.12) * Math.PI);
			else if (beat > 0.18 && beat < 0.3) thump = Math.sin(((beat - 0.18) / 0.12) * Math.PI) * 0.7;
			scale *= 1 + thump * 0.22;
			break;
		}
	}
	ctx.save();
	ctx.translate(x + dx, y + dy);
	ctx.rotate(angle);
	ctx.scale(scale, scale);
	ctx.font = '700 20px "Commissioner Variable", system-ui, sans-serif';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.shadowColor = rgba(color, 0.8 * emote.alpha);
	ctx.shadowBlur = 12;
	ctx.fillStyle = rgba(dark ? whiten(color, 0.4) : color, emote.alpha);
	ctx.fillText(text, 0, 0);
	ctx.restore();
}
