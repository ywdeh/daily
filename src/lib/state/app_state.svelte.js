// The app's state on this tab. Every change shows at once; a debounced save sends the
// whole state to the server, on top of the revision it was loaded at.
//
// One tab at a time: a tab that opens takes over, and any older one saves what it has,
// hands it over and pauses, so two tabs never write over each other. Another device
// saving in between is caught by the revision instead: this tab then stops ('stale').
import { getContext, setContext } from 'svelte';
import { fresh_state } from './fresh_state.js';

const save_delay = 600;
const context_key = Symbol('app_state');

export class AppState {
	data = $state(fresh_state());
	/**
	 * paused: open in another tab now. stale: saved elsewhere first. Either way this tab
	 * no longer saves, and says so.
	 * @type {'saved' | 'saving' | 'error' | 'paused' | 'stale'}
	 */
	status = $state('saved');
	rev = 0;
	#timer = 0;
	/** @type {Promise<void> | null} */
	#sending = null;
	#pending = false;
	/** A change that came from another tab: already saved, so not sent again. */
	#adopted = false;

	/** @param {{ data: any, rev: number }} saved */
	constructor(saved) {
		if (saved.data) this.data = saved.data;
		this.rev = saved.rev;
	}

	get halted() {
		return this.status === 'paused' || this.status === 'stale';
	}

	save_soon() {
		if (this.#adopted) return void (this.#adopted = false);
		if (this.halted) return;
		this.status = 'saving';
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.save_now(), save_delay);
	}

	async save_now(keepalive = false) {
		clearTimeout(this.#timer);
		if (this.status !== 'saving' && this.status !== 'error') return;
		if (this.#sending) return void (this.#pending = true);
		this.#sending = this.#send(keepalive);
		await this.#sending;
	}

	async #send(keepalive) {
		const body = JSON.stringify({ data: $state.snapshot(this.data), rev: this.rev });
		try {
			const response = await fetch('/api/state', { method: 'PUT', headers: { 'content-type': 'application/json' }, body, keepalive: keepalive && body.length < 60_000 });
			if (response.status === 401) location.href = '/access';
			else if (response.status === 409) this.status = 'stale';
			else if (!response.ok) throw new Error(String(response.status));
			else {
				this.rev = (await response.json()).rev;
				if (!this.#pending) this.status = 'saved';
			}
		} catch {
			this.status = 'error';
			this.#timer = setTimeout(() => this.save_now(), 4000);
		} finally {
			this.#sending = null;
			if (this.#pending) {
				this.#pending = false;
				await this.save_now();
			}
		}
	}

	/** Everything sent that's waiting to be. */
	async flush() {
		if (this.status === 'saving') await this.save_now();
		while (this.#sending) await this.#sending;
	}

	/** Takes over from any older tab; returns the stop. */
	share() {
		if (!('BroadcastChannel' in window)) return () => {};
		const channel = new BroadcastChannel('daily_state');
		channel.onmessage = async ({ data: message }) => {
			if (message.type === 'hello' && !this.halted) {
				await this.flush();
				if (this.status === 'stale') return;
				this.status = 'paused';
				channel.postMessage({ type: 'handover', rev: this.rev, data: $state.snapshot(this.data) });
			} else if (message.type === 'handover' && message.rev > this.rev && !this.halted) {
				// Newer than what this tab loaded with: what the other tab had just saved.
				this.#adopted = true;
				this.data = message.data;
				this.rev = message.rev;
			}
		};
		channel.postMessage({ type: 'hello' });
		return () => channel.close();
	}
}

/** @param {AppState} app */
export const set_app = (app) => setContext(context_key, app);
/** @returns {AppState} */
export const get_app = () => getContext(context_key);
