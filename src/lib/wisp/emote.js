// A little sign over the wisp for a moment: ? when it wonders, ! when it's surprised,
// ♪ when it's happy, … when it's tired, ♥ when it's fond of you.

export class WispEmote {
	text = '';
	#age = 0;
	#life = 0;

	/** Shows a sign; the same one already showing just stays a little longer. */
	show(text, seconds = 2.2) {
		if (this.text === text && this.#age < this.#life) {
			this.#life = Math.max(this.#life, this.#age + seconds);
			return;
		}
		this.text = text;
		this.#age = 0;
		this.#life = seconds;
	}

	step(dt) {
		this.#age += dt;
	}

	/** Seconds since it appeared, for its little animation. */
	get age() {
		return this.#age;
	}

	/** 0…1: fades in quickly, out slowly. */
	get alpha() {
		if (!this.text || this.#age >= this.#life) return 0;
		return Math.min(1, this.#age / 0.2, (this.#life - this.#age) / 0.6);
	}

	/** How far it has floated up, px. */
	get rise() {
		return Math.min(1, this.#age / 0.35) * 6 + this.#age * 2;
	}
}
