// The specks of light it leaves behind (more when it's fast or bright), and rings that
// spread from where it bumped into something.

export class WispTrail {
	/** @type {{ x: number, y: number, vx: number, vy: number, life: number, age: number, size: number }[]} */
	specks = [];
	/** @type {{ x: number, y: number, age: number, life: number }[]} */
	rings = [];
	/** Where it has just been, oldest first: its light is drawn along this, so it bends. */
	/** @type {{ x: number, y: number, age: number }[]} */
	path = [];
	#due = 0;

	/** How long the light lingers along the way, seconds. */
	static path_life = 0.22;

	/** @param {number} dt @param {{ x: number, y: number, speed: number }} from @param {number} glow 0–1 */
	step(dt, from, glow) {
		for (const point of this.path) point.age += dt;
		this.path.push({ x: from.x, y: from.y, age: 0 });
		while (this.path.length > 2 && this.path[0].age > WispTrail.path_life) this.path.shift();

		this.#due += dt * (4 + from.speed * 0.06) * (0.4 + glow);
		while (this.#due >= 1) {
			this.#due -= 1;
			this.specks.push({
				x: from.x + (Math.random() - 0.5) * 8,
				y: from.y + (Math.random() - 0.5) * 8,
				vx: (Math.random() - 0.5) * 14,
				vy: -6 - Math.random() * 10,
				life: 0.6 + Math.random() * 0.9,
				age: 0,
				size: 1 + Math.random() * 1.8
			});
		}
		for (const speck of this.specks) {
			speck.age += dt;
			speck.x += speck.vx * dt;
			speck.y += speck.vy * dt;
		}
		this.specks = this.specks.filter((speck) => speck.age < speck.life);
		for (const ring of this.rings) ring.age += dt;
		this.rings = this.rings.filter((ring) => ring.age < ring.life);
	}

	/** A burst all around, for something done. */
	burst(x, y, count = 18) {
		for (let i = 0; i < count; i++) {
			const angle = (i / count) * Math.PI * 2;
			const speed = 40 + Math.random() * 60;
			this.specks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0.7 + Math.random() * 0.6, age: 0, size: 1.5 + Math.random() * 1.5 });
		}
	}

	/** One speck floating from one place toward another, arriving as it fades. */
	stream(from, to) {
		const life = 0.5 + Math.random() * 0.3;
		this.specks.push({ x: from.x, y: from.y, vx: (to.x - from.x) / life, vy: (to.y - from.y) / life, life, age: 0, size: 1.2 + Math.random() * 1.3 });
	}

	/** A ring spreading from a bump. */
	ring(x, y) {
		this.rings.push({ x, y, age: 0, life: 0.6 });
	}
}
