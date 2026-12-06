// Talking with the wisp, in a little bubble beside it: one conversation, about anything,
// kept in this tab (sessionStorage: it stays through a reload, and nowhere else). Each
// thing you say goes with a few lines on what's on the page (see page_context.js); the
// replies stream in from /api/tutor.

import { sounds } from '#lib/ui/sounds.js';
import { shown_of, kept_from } from './memory.js';

/** @typedef {{ role: 'user' | 'assistant', content: string, shown?: string, thought?: string }} Message  shown: what the bubble shows of it, when that's shorter; thought: what it thought, keeping something about you */

const kept_key = 'daily_wisp_talk';
/** How much of it is kept here (it's sent only the last few turns, see server/tutor.js). */
const longest_kept = 60;

function load_kept() {
	try {
		const kept = JSON.parse(sessionStorage.getItem(kept_key) ?? '[]');
		return Array.isArray(kept) ? kept.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string') : [];
	} catch {
		return [];
	}
}

class Tutor {
	/** whether it's come over to talk */
	open = $state(false);
	busy = $state(false);
	/** @type {'resting' | 'talked_out' | null} why it couldn't answer: something went wrong, or today's questions are used up */
	problem = $state(null);
	/** @type {number | null} questions left today (null: not known yet) */
	left = $state(null);
	/** @type {Message[]} the conversation, oldest first */
	messages = $state(typeof sessionStorage === 'undefined' ? [] : load_kept());
	/** @type {{ x: number, y: number } | null} where it should come to talk (null: its usual spot) */
	spot = $state(null);
	/** where it is right now (the wisp writes it every frame; the bubble follows) */
	where = { x: 0, y: 0 };
	/** @type {() => string} what's on the page now (the layout sets it) */
	describe = () => '';
	/** @type {(fact: string) => boolean} keeps a fact about you, if its memory's on and it's new (the layout sets it) */
	remember = (fact) => false;

	#keep() {
		try {
			sessionStorage.setItem(kept_key, JSON.stringify(this.messages.slice(-longest_kept)));
		} catch {
			// Full or not allowed: it just isn't kept.
		}
	}

	/** whether it's there, beside where it talks (the bubble shows once it is) */
	arrived = $state(false);
	/** whether to put you in the field once it's open (not when it opened to answer something) */
	typing = $state(true);

	/**
	 * It comes over to talk (to `spot`, if given); `typing`: puts you in the field to say
	 * something (not when it came to answer something you asked elsewhere).
	 */
	start(spot = null, { typing = true } = {}) {
		this.spot = spot;
		this.typing = typing;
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
	 * Says `text` to it; it comes over first (to `spot`, if given) if it's not already here.
	 * `shown`: what the bubble shows of it instead. Whether it answered.
	 * @param {string} text
	 * @param {{ spot?: { x: number, y: number } | null, shown?: string }} [options]
	 */
	async ask(text, { spot = null, shown } = {}) {
		text = text.trim();
		if (!this.open) this.start(spot, { typing: false });
		else if (spot) this.spot = spot;
		if (!text || this.busy) return false;
		this.messages.push({ role: 'user', content: text, shown });
		this.busy = true;
		this.problem = null;
		try {
			const response = await fetch('/api/tutor', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ page: this.describe(), messages: this.messages.filter((m) => m.content).map(({ role, content }) => ({ role, content })) })
			});
			if (response.status === 429) this.left = 0;
			if (!response.ok || !response.body) throw new Error(String(response.status));
			if (this.left !== null) this.left = Math.max(0, this.left - 1);
			this.messages.push({ role: 'assistant', content: '' });
			const reply = this.messages[this.messages.length - 1];
			const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
			// All of it as it comes; shown without the line where it keeps something.
			let raw = '';
			for (;;) {
				const { done, value } = await reader.read();
				if (done) break;
				raw += value;
				reply.content = shown_of(raw);
			}
			if (!reply.content.trim()) throw new Error('empty');
			// Something about you it decided to keep: kept, and what it thought shows under its reply.
			const kept = kept_from(raw);
			if (kept && this.remember(kept.fact) && kept.thought) reply.thought = kept.thought;
			this.#keep();
			return true;
		} catch {
			// Take the question back, so it can be asked again.
			if (this.messages.at(-1)?.role === 'assistant' && !this.messages.at(-1)?.content.trim()) this.messages.pop();
			if (this.messages.at(-1)?.role === 'user') this.messages.pop();
			this.problem = this.left === 0 ? 'talked_out' : 'resting';
			return false;
		} finally {
			this.busy = false;
		}
	}

	/** Forgets the conversation. */
	forget() {
		this.messages = [];
		this.#keep();
	}
}

export const tutor = new Tutor();
