// Its eyes: hidden most of the time. They open when it comes close to you with interest,
// follow you, and blink now and then.

export class WispEyes {
	/** 0 hidden … 1 open */
	open = 0;
	/** where they look, -1…1 on each axis */
	look_x = 0;
	look_y = 0;
	/** 0 relaxed … 1 squeezed shut as hard as it can */
	squint = 0;
	/** how far its head is tipped, radians */
	tilt = 0;
	/** 0 open … 1 shut happily, like ^ ^ */
	content = 0;
	/** 0 awake … 1 asleep, eyes shut softly, like ‿ ‿ */
	asleep = 0;
	#blink_in = 3;
	#blink = 0;

	/**
	 * @param {number} dt
	 * @param {boolean} wanted  whether it wants to look at you right now
	 * @param {{ x: number, y: number } | null} at  what it looks at (relative to itself)
	 * @param {{ squint?: number, tilt?: number, content?: number, asleep?: number }} [face]
	 *   squeezed shut, head tipped (radians), shut happily, asleep: each 0–1
	 */
	step(dt, wanted, at, { squint = 0, tilt = 0, content = 0, asleep = 0 } = {}) {
		this.squint += (squint - this.squint) * Math.min(1, dt * 14);
		this.content += (content - this.content) * Math.min(1, dt * 8);
		// Nodding off slowly; waking with a start.
		this.asleep += (asleep - this.asleep) * Math.min(1, dt * (asleep > this.asleep ? 1.2 : 9));
		this.tilt += (tilt - this.tilt) * Math.min(1, dt * 10);
		this.open += ((wanted ? 1 : 0) - this.open) * Math.min(1, dt * (wanted ? 3 : 5));
		if (at) {
			const distance = Math.hypot(at.x, at.y) || 1;
			const reach = Math.min(1, distance / 60);
			this.look_x += ((at.x / distance) * reach - this.look_x) * Math.min(1, dt * 8);
			this.look_y += ((at.y / distance) * reach - this.look_y) * Math.min(1, dt * 8);
		}
		this.#blink_in -= dt;
		if (this.#blink_in <= 0) this.blink();
		this.#blink = Math.max(0, this.#blink - dt);
	}

	/** A blink, now. */
	blink() {
		this.#blink = 0.16;
		this.#blink_in = 2.5 + Math.random() * 4;
	}

	/**
	 * How much of the eyes shows, blinks included: a blink fades them out and back in, so
	 * they never become thin lines.
	 */
	get lid() {
		if (this.#blink <= 0) return 1;
		return 1 - Math.sin((1 - this.#blink / 0.16) * Math.PI);
	}
}
