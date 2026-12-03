// The others, kept current: the page checks in every 30 seconds while it's in front
// (which is also what shows you as here to them), and once more when you come back to it.
const every = 30_000;

class People {
	/** @type {import('#lib/server/people.js').Person[]} */
	list = $state([]);
	#timer = 0;
	#users = 0;

	async #check_in() {
		clearTimeout(this.#timer);
		if (document.visibilityState !== 'visible') return;
		try {
			const response = await fetch('/api/people');
			if (response.ok) this.list = await response.json();
		} catch {
			// Offline for a moment: keep what we had.
		}
		this.#timer = setTimeout(() => this.#check_in(), every);
	}

	#on_visible = () => this.#check_in();

	/** Starts checking in while something shows them; returns the stop. */
	watch() {
		if (this.#users++ === 0) {
			document.addEventListener('visibilitychange', this.#on_visible);
			this.#check_in();
		}
		return () => {
			if (--this.#users > 0) return;
			clearTimeout(this.#timer);
			document.removeEventListener('visibilitychange', this.#on_visible);
		};
	}
}

export const people = new People();
