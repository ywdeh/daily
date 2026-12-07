// Painting the wisp: light with no edge anywhere. A wide faint haze, a lumpy bloom, a few
// faint brush strokes (./brush.js) swirling inside it for a touch of paint, and a small hot
// centre. Its trail is brushed on, and what it sheds are little four-pointed stars. Then
// maybe its eyes, and maybe a sign over it. On the dark page its light adds up.

import { dab_kinds, dab_width, dabs_in } from './brush.js';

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

/** A steady pseudo-random 0…1 for a number (the same every time). */
const fixed = (n) => {
	const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

/**
 * Its brush strokes, laid out once: where each sits round its middle (angle, how far out
 * as a share of its size), how big, which brush, and which way it leans off the swirl.
 * All inside its bloom: most pale, a few at the heart palest of all.
 * @type {{ angle: number, out: number, size: number, kind: number, lean: number, tone: number, seed: number }[]}
 */
const strokes = [
	...Array.from({ length: 14 }, (_, i) => ({ angle: fixed(i + 200) * Math.PI * 2, out: 0.1 + fixed(i + 240) * 0.4, size: 0.5 + fixed(i + 280) * 0.35, kind: (i + 2) % dab_kinds, lean: (fixed(i + 320) - 0.5) * 1.8, tone: 1, seed: i * 5.1 + 100 })),
	...Array.from({ length: 4 }, (_, i) => ({ angle: (i / 4) * Math.PI * 2 + fixed(i + 400), out: fixed(i + 440) * 0.15, size: 0.45 + fixed(i + 480) * 0.2, kind: (i + 4) % dab_kinds, lean: fixed(i + 520) * Math.PI, tone: 2, seed: i * 3.7 + 200 }))
];

/**
 * Its body, in brush strokes swirling slowly round (x, y), `size` across, smeared back a
 * little the way it's going.
 */
function paint_body(ctx, { x, y, size, color, strength, time, breath, vx, vy, restless }) {
	const tones = [dabs_in(color), dabs_in(whiten(color, 0.3)), dabs_in(whiten(color, 0.7))];
	const strengths = [0, 0.16, 0.3];
	const smear = Math.min(1, Math.hypot(vx, vy) / 500);
	const back = Math.atan2(-vy, -vx);
	for (const stroke of strokes) {
		// Round it goes, slowly, each stroke swaying a little on its own.
		const angle = stroke.angle + time * 0.25 + noise(time * 0.5, stroke.seed) * 0.25 * restless;
		const reach = stroke.out * size * breath * (1 + noise(time * 0.7, stroke.seed + 9) * 0.08 * restless);
		const trail_off = smear * stroke.out * size * 0.6;
		const sx = x + Math.cos(angle) * reach + Math.cos(back) * trail_off;
		const sy = y + Math.sin(angle) * reach + Math.sin(back) * trail_off;
		const length = stroke.size * size * breath;
		const scale = length / dab_width;
		ctx.save();
		ctx.translate(sx, sy);
		// Along the swirl (across from the middle), leaning a little; moving, they turn to
		// lie along the way it's going.
		const swirl = angle + Math.PI / 2 + stroke.lean;
		ctx.rotate(swirl + (back - swirl) * smear * 0.6 * Math.min(1, stroke.out * 2));
		ctx.scale(scale * (1 + smear * 0.4), scale);
		ctx.globalAlpha = Math.max(0, strengths[stroke.tone] * strength * (0.8 + noise(time * 0.9, stroke.seed + 3) * 0.2));
		ctx.drawImage(tones[stroke.tone][stroke.kind], -dab_width / 2, -dab_width / 4);
		ctx.restore();
	}
	ctx.globalAlpha = 1;
}

/** A little four-pointed star, its sides curving in, like a painted twinkle. */
function twinkle(ctx, x, y, r) {
	ctx.beginPath();
	ctx.moveTo(x, y - r);
	ctx.quadraticCurveTo(x, y, x + r, y);
	ctx.quadraticCurveTo(x, y, x, y + r);
	ctx.quadraticCurveTo(x, y, x - r, y);
	ctx.quadraticCurveTo(x, y, x, y - r);
	ctx.fill();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{
 *   x: number, y: number, vx: number, vy: number, time: number, color: number[], glow: number,
 *   shimmer: number, trail: import('./trail.js').WispTrail,
 *   eyes: import('./eyes.js').WispEyes, emote: import('./emote.js').WispEmote, presence: number,
 *   hush: number
 * }} wisp
 */
export function draw_wisp(ctx, { x, y, vx, vy, time, color, glow, shimmer, trail, eyes, emote, presence, hush }) {
	// Tucked in (you're busy): its centre stays as bright, but the light around it draws in
	// close and it flickers less.
	const spread = 1 - hush * 0.4;
	const restless = 1 - hush * 0.7;
	ctx.globalCompositeOperation = 'lighter';
	// Specks and rings stay at full strength, so they still show while it's gone.
	const trail_strength = (0.35 + glow * 0.65) * shimmer;

	// What it sheds: little stars, flaring as they go and shrinking away.
	for (const speck of trail.specks) {
		const left = 1 - speck.age / speck.life;
		ctx.fillStyle = rgba(whiten(color, 0.35), left * 0.75 * trail_strength);
		twinkle(ctx, speck.x, speck.y, speck.size * 1.9 * (0.35 + left * 0.65) * (1 + Math.sin(speck.age * 14) * 0.18));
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
	// The light around it stays soft: a wide faint haze, and a bloom of a few glows
	// drifting round the middle on their own, so its shape is lumpy and shifting, like a
	// flame. Only inside it, faintly, a few brush strokes swirl, for a touch of paint.
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(breath, breath);
	soft_glow(ctx, (60 + glow * 90) * spread, color, 0.16 * strength * (1 - travel * 0.4), 2.4);
	ctx.restore();
	draw_streak(ctx, trail.path, color, strength, glow);

	const bloom = (20 + glow * 16) * (1 - hush * 0.3);
	const lumps = 4;
	for (let i = 0; i < lumps; i++) {
		ctx.save();
		ctx.translate(x + noise(time * 1.3, i * 7.1) * bloom * 0.45 * restless, y + noise(time * 1.3, i * 3.7 + 50) * bloom * 0.4 * restless);
		ctx.scale(breath, breath);
		const size = bloom * (0.75 + 0.25 * noise(time * 2, i * 11));
		soft_glow(ctx, size, whiten(color, 0.15), (0.5 * strength * (1 - travel * 0.35) * 1.6) / lumps, 2.1);
		ctx.restore();
	}
	paint_body(ctx, { x, y, size: bloom * 0.9, color, strength: strength * (1 - travel * 0.3), time, breath, vx, vy, restless });

	// The centre: small and bright, still without an edge, trembling a little.
	ctx.save();
	ctx.translate(x + noise(time * 3, 90) * 1.2, y + noise(time * 3, 130) * 1.2);
	ctx.scale(breath, breath);
	const core = 6 + glow * 3 + eyes.open * 5;
	soft_glow(ctx, core * 1.8 * (1 + noise(time * 4, 170) * 0.08), whiten(color, 0.75), 0.95 * strength, 1.9);
	ctx.restore();

	// Sparkles: a few tiny stars in its light, each lasting a moment, then one elsewhere.
	const sparkles = Math.round((2 + glow * 3) * restless);
	for (let i = 0; i < sparkles; i++) {
		const beat = time * 0.9 + i * 0.37;
		const which = Math.floor(beat);
		const life = beat - which;
		const angle = fixed(which * 13 + i) * Math.PI * 2;
		const reach = (0.4 + fixed(which * 7 + i) * 0.8) * bloom;
		ctx.fillStyle = rgba(whiten(color, 0.6), Math.sin(life * Math.PI) * 0.7 * strength);
		twinkle(ctx, x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, 1.5 + Math.sin(life * Math.PI) * 2.2);
	}

	ctx.globalCompositeOperation = 'source-over';
	// Its eyes fade with it, from about half there, rather than snapping in or out.
	const eyes_seen = Math.min(1, Math.max(0, (presence - 0.35) / 0.4));
	if (eyes.open > 0.02 && eyes_seen > 0.01) {
		ctx.save();
		ctx.globalAlpha = eyes_seen;
		draw_eyes(ctx, x, y, core * breath, eyes);
		ctx.restore();
	}
	if (emote.alpha > 0) draw_emote(ctx, x, y - core - 22 - emote.rise, emote, color);
}

/**
 * Its light along the way it just went, like a comet's: one smooth shape, widest and
 * brightest at the wisp and narrowing to nothing behind, fading as it goes. A soft wide
 * glow and a brighter core inside it, each a single outline, so it never beads or steps.
 */
function draw_streak(ctx, path, color, strength, glow) {
	if (path.length < 3) return;
	let length = 0;
	for (let i = 1; i < path.length; i++) length += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
	if (length < 6) return;
	const show = Math.min(1, (length - 6) / 40);
	const base = 2.5 + glow * 3;
	const alpha = strength * show;
	// One point a frame is coarse enough to show as kinks: made into a fine smooth curve first.
	path = smooth_path(path, 5);
	ctx.save();
	ctx.shadowColor = rgba(color, 0.6 * alpha);
	ctx.shadowBlur = 18;
	tapered(ctx, path, base * 2.3, color, 0.2 * alpha);
	ctx.restore();
	brushed(ctx, path, base, whiten(color, 0.45), 0.6 * alpha);
}

/**
 * Brush strokes laid along `path` (oldest first), each lying the way it runs: long and
 * full at the wisp, thinning and fading toward the tail, like the streak of a painted comet.
 */
function brushed(ctx, path, base, rgb, alpha) {
	const brushes = dabs_in(rgb);
	const n = path.length;
	// Walk back from the head a stroke's spacing at a time.
	let carried = 0;
	let count = 0;
	for (let i = n - 1; i > 0; i--) {
		const a = path[i];
		const b = path[i - 1];
		carried += Math.hypot(a.x - b.x, a.y - b.y);
		if (carried < 5) continue;
		carried = 0;
		const t = i / (n - 1);
		const ahead = path[Math.min(n - 1, i + 4)];
		const behind = path[Math.max(0, i - 4)];
		const length = base * (2 + t * 5);
		ctx.save();
		ctx.translate(a.x, a.y);
		ctx.rotate(Math.atan2(ahead.y - behind.y, ahead.x - behind.x));
		ctx.scale(length / dab_width, (base * (0.8 + t * 1.6)) / (dab_width / 2));
		ctx.globalAlpha = alpha * Math.pow(t, 1.4);
		ctx.drawImage(brushes[count++ % dab_kinds], -dab_width / 2, -dab_width / 4);
		ctx.restore();
	}
	ctx.globalAlpha = 1;
}

/** A smooth curve through `points` (Catmull-Rom), with `between` more points in each gap. */
function smooth_path(points, between) {
	const out = [];
	const n = points.length;
	for (let i = 0; i < n - 1; i++) {
		const p0 = points[Math.max(0, i - 1)];
		const p1 = points[i];
		const p2 = points[i + 1];
		const p3 = points[Math.min(n - 1, i + 2)];
		for (let s = 0; s < between; s++) {
			const t = s / between;
			const t2 = t * t;
			const t3 = t2 * t;
			const at = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
			out.push({ x: at(p0.x, p1.x, p2.x, p3.x), y: at(p0.y, p1.y, p2.y, p3.y) });
		}
	}
	out.push(points[n - 1]);
	return out;
}

/**
 * Fills a shape along `path` (oldest first): `half` wide either side at its newest end,
 * rounded off there, narrowing smoothly to a point at its oldest, and fading out that way.
 */
function tapered(ctx, path, half, rgb, alpha) {
	const n = path.length;
	const left = [];
	const right = [];
	let heading = 0;
	for (let i = 0; i < n; i++) {
		// Which way the path runs here, over a few points either side: it wobbles point to
		// point, and the outline shouldn't.
		const a = path[Math.max(0, i - 6)];
		const b = path[Math.min(n - 1, i + 6)];
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const run = Math.hypot(dx, dy) || 1;
		const nx = -dy / run;
		const ny = dx / run;
		if (i === n - 1) heading = Math.atan2(dy, dx);
		const t = i / (n - 1);
		const w = half * Math.pow(t, 1.3);
		left.push({ x: path[i].x + nx * w, y: path[i].y + ny * w });
		right.push({ x: path[i].x - nx * w, y: path[i].y - ny * w });
	}
	const tail = path[0];
	const head = path[n - 1];
	const gradient = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
	gradient.addColorStop(0, rgba(rgb, 0));
	gradient.addColorStop(0.55, rgba(rgb, alpha * 0.45));
	gradient.addColorStop(1, rgba(rgb, alpha));
	ctx.fillStyle = gradient;
	ctx.beginPath();
	ctx.moveTo(tail.x, tail.y);
	for (let i = 1; i < n; i++) ctx.lineTo(left[i].x, left[i].y);
	// Round over the front, from one side to the other.
	ctx.arc(head.x, head.y, half, heading + Math.PI / 2, heading - Math.PI / 2, true);
	for (let i = n - 2; i > 0; i--) ctx.lineTo(right[i].x, right[i].y);
	ctx.closePath();
	ctx.fill();
}

/** Two small dark ovals on the core, looking where it looks; squeezed, they're > <. */
function draw_eyes(ctx, x, y, core, eyes) {
	if (eyes.asleep > 0.5) return draw_asleep(ctx, x, y, core, eyes);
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
	ctx.fillStyle = `rgba(32, 24, 44, ${0.85 * eyes.open * eyes.lid})`;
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
	ctx.strokeStyle = `rgba(32, 24, 44,${0.92 * eyes.open})`;
	ctx.lineWidth = Math.max(2.4, core * 0.2);
	ctx.lineCap = 'round';
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(side * gap, size * 0.6, size, Math.PI * 1.15, Math.PI * 1.85);
		ctx.stroke();
	}
	ctx.restore();
}

/** Asleep: eyes shut softly, two gentle curves down, ‿ ‿, the head tipped a little. */
function draw_asleep(ctx, x, y, core, eyes) {
	const gap = core * 0.42;
	const size = core * 0.2;
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(eyes.tilt);
	ctx.strokeStyle = `rgba(32, 24, 44,${0.8 * eyes.asleep})`;
	ctx.lineWidth = Math.max(2, core * 0.17);
	ctx.lineCap = 'round';
	for (const side of [-1, 1]) {
		ctx.beginPath();
		ctx.arc(side * gap, -size * 0.3, size, Math.PI * 0.2, Math.PI * 0.8);
		ctx.stroke();
	}
	ctx.restore();
}

/** Eyes shut tight: a > and a <, pinched toward each other. */
function draw_squeezed(ctx, x, y, core, eyes) {
	const gap = core * 0.46;
	const size = core * 0.27;
	ctx.save();
	ctx.strokeStyle = `rgba(32, 24, 44,${0.92 * eyes.open})`;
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
function draw_emote(ctx, x, y, emote, color) {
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
	ctx.fillStyle = rgba(whiten(color, 0.4), emote.alpha);
	ctx.fillText(text, 0, 0);
	ctx.restore();
}
