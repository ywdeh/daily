// How the wisp moves: it floats toward a target along a curve, never a straight line, and
// arrives softly, with a slow sway of its own on top. Each trip bends one way or the other,
// most at the start, straightening as it nears.

const random_between = (a, b) => a + Math.random() * (b - a);

export class WispBody {
	x = 0;
	y = 0;
	vx = 0;
	vy = 0;
	#phase = Math.random() * 1000;
	/** How far this trip bends, radians (+ one way, − the other). */
	#bend = 0;
	/** @type {{ x: number, y: number } | null} the target the bend was picked for */
	#bent_for = null;

	constructor(x, y) {
		this.x = x;
		this.y = y;
	}

	get speed() {
		return Math.hypot(this.vx, this.vy);
	}

	/**
	 * @param {number} dt seconds
	 * @param {{ x: number, y: number }} target
	 * @param {number} top_speed px/s
	 * @param {number} sway px/s of drift on top
	 * @param {boolean} [direct] straight at it, no curve (a dash)
	 */
	step(dt, target, top_speed, sway, direct = false) {
		this.#phase += dt;
		const dx = target.x - this.x;
		const dy = target.y - this.y;
		const distance = Math.hypot(dx, dy) || 1;

		// A new place to go: pick how this trip curves.
		if (!this.#bent_for || Math.hypot(target.x - this.#bent_for.x, target.y - this.#bent_for.y) > 90) {
			this.#bend = (Math.random() < 0.5 ? -1 : 1) * random_between(0.35, 0.85);
			this.#bent_for = { x: target.x, y: target.y };
		}
		const bend = direct ? 0 : this.#bend * Math.min(1, distance / 260);
		const cos = Math.cos(bend);
		const sin = Math.sin(bend);
		const along_x = (dx / distance) * cos - (dy / distance) * sin;
		const along_y = (dx / distance) * sin + (dy / distance) * cos;

		// Full speed far away, easing off within 140px of the target.
		const wanted = top_speed * Math.min(1, distance / 140);
		const want_x = along_x * wanted + Math.sin(this.#phase * 0.9) * sway + Math.sin(this.#phase * 2.3) * sway * 0.4;
		// A slow bob, so even resting it floats.
		const want_y = along_y * wanted + Math.cos(this.#phase * 0.7) * sway + Math.sin(this.#phase * 1.9) * sway * 0.4 + Math.sin(this.#phase * 1.3) * 6;
		// A loose grip: it carries its speed a little, like something in air.
		const grip = Math.min(1, dt * (direct ? 4 : 2.4));
		this.vx += (want_x - this.vx) * grip;
		this.vy += (want_y - this.vy) * grip;
		this.x += this.vx * dt;
		this.y += this.vy * dt;
	}

	/**
	 * The screen's edges are soft: heading at one fast, it feels it coming, slows and turns
	 * along it, the faster the sooner, instead of hitting it.
	 */
	shy_of_edges(dt, width, height) {
		const feel = 60 + this.speed * 0.35;
		const edges = [
			{ gap: this.x, axis: 'vx', toward: -1 },
			{ gap: width - this.x, axis: 'vx', toward: 1 },
			{ gap: this.y, axis: 'vy', toward: -1 },
			{ gap: height - this.y, axis: 'vy', toward: 1 }
		];
		for (const { gap, axis, toward } of edges) {
			const into = this[axis] * toward;
			if (gap > feel || into <= 0) continue;
			// 0 at the edge of feeling it … 1 right at the wall.
			const close = 1 - Math.max(0, gap - 24) / (feel - 24);
			this[axis] -= toward * into * Math.min(1, dt * 14 * close * close);
		}
	}

	/** Back inside the screen, with a margin, and no speed left into the wall. */
	keep_within(width, height, margin = 24) {
		if ((this.x < margin && this.vx < 0) || (this.x > width - margin && this.vx > 0)) this.vx = 0;
		if ((this.y < margin && this.vy < 0) || (this.y > height - margin && this.vy > 0)) this.vy = 0;
		this.x = Math.min(width - margin, Math.max(margin, this.x));
		this.y = Math.min(height - margin, Math.max(margin, this.y));
	}
}
