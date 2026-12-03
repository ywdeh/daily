// Talking with the wisp: it knows the language you're learning and answers in a little
// bubble beside itself. One conversation per course is kept while the page is open (the
// bubble only shows the last exchange); replies stream in from /api/tutor.

import { sounds } from '#lib/ui/sounds.js';

/** @typedef {{ role: 'user' | 'assistant', content: string, shown?: string }} Message  shown: what the bubble shows of it, when that's shorter */

class Tutor {
	/** whether it's come over to talk */
	open = $state(false);
	busy = $state(false);
	/** @type {'resting' | 'talked_out' | null} why it couldn't answer: something went wrong, or today's questions are used up */
	problem = $state(null);
	/** @type {number | null} questions left today (null: not known yet) */
	left = $state(null);
	/** @type {Record<string, Message[]>} course id → conversation */
	threads = $state({});
	/** @type {{ x: number, y: number } | null} where it should come to talk (null: its usual spot) */
	spot = $state(null);
	/** where it is right now (the wisp writes it every frame; the bubble follows) */
	where = { x: 0, y: 0 };

	/** @param {string} course_id */
	thread(course_id) {
		// Read back after setting: the state keeps its own (reactive) copy of the new array,
		// and pushing into the plain one would go unseen.
		if (!this.threads[course_id]) this.threads[course_id] = [];
		return this.threads[course_id];
	}

	/** It comes over to talk (to `spot`, if given). */
	start(spot = null) {
		this.spot = spot;
		if (!this.open) sounds.talk_open();
		this.open = true;
		fetch('/api/tutor')
			.then((response) => response.json())
			.then(({ left }) => (this.left = left))
			.catch(() => {});
	}

	end() {
		if (this.open) sounds.talk_close();
		this.open = false;
		this.problem = null;
	}

	toggle() {
		if (this.open) this.end();
		else this.start();
	}

	/**
	 * Says `text` to it about `course_id`; it comes over first (to `spot`, if given) if it's
	 * not already here. `shown`: what the bubble shows of the question instead. Whether it answered.
	 * @param {string} course_id @param {string} text
	 * @param {{ spot?: { x: number, y: number } | null, shown?: string }} [options]
	 */
	async ask(course_id, text, { spot = null, shown } = {}) {
		text = text.trim();
		if (!this.open) this.start(spot);
		else if (spot) this.spot = spot;
		if (!text || this.busy) return false;
		const thread = this.thread(course_id);
		thread.push({ role: 'user', content: text, shown });
		this.busy = true;
		this.problem = null;
		try {
			const response = await fetch('/api/tutor', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ course: course_id, messages: thread.filter((m) => m.content).map(({ role, content }) => ({ role, content })) })
			});
			if (response.status === 429) this.left = 0;
			if (!response.ok || !response.body) throw new Error(String(response.status));
			if (this.left !== null) this.left = Math.max(0, this.left - 1);
			thread.push({ role: 'assistant', content: '' });
			const reply = thread[thread.length - 1];
			const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
			for (;;) {
				const { done, value } = await reader.read();
				if (done) break;
				reply.content += value;
			}
			if (!reply.content.trim()) throw new Error('empty');
			return true;
		} catch {
			// Take the question back, so it can be asked again.
			if (thread.at(-1)?.role === 'assistant' && !thread.at(-1)?.content.trim()) thread.pop();
			if (thread.at(-1)?.role === 'user') thread.pop();
			this.problem = this.left === 0 ? 'talked_out' : 'resting';
			return false;
		} finally {
			this.busy = false;
		}
	}
}

export const tutor = new Tutor();
