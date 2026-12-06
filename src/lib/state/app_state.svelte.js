// The app's state on this tab. Every change shows at once; a debounced save sends the
// whole state to the server, on top of the revision it was loaded at.
//
// One tab at a time: a tab that opens takes over, and any older one saves what it has,
// hands it over and pauses, so two tabs never write over each other.
//
// Another device saving in between is met by catching up, not by stopping: coming back
// to this tab, or a save turned down, it fetches what's saved, and takes it whenever
// nothing of yours would be lost: you changed nothing since, or what's saved already has
// your changes (a save that got there though its answer didn't). The wisp's own
// bookkeeping (its glow, the time spent with it) never counts as a change of yours: it's
// merged in. Only real changes on both sides stop the tab ('stale').
import { getContext, setContext } from 'svelte';
import { fresh_state } from './fresh_state.js';

const save_delay = 600;
const context_key = Symbol('app_state');

/** The state without the wisp's bookkeeping, to compare what you changed. */
const yours = (data) => JSON.stringify({ ...data, wisp: undefined });

/** The wisp as kept on both sides: the longer time together. */
function merge_wisp(here, there) {
	if (!here) return there;
	if (!there) return here;
	return { bond: Math.max(here.bond ?? 0, there.bond ?? 0) };
}

export class AppState {
	data = $state(fresh_state());
	/**
	 * paused: open in another tab now. stale: changed here and elsewhere both. Either way
	 * this tab no longer saves, and says so.
	 * @type {'saved' | 'saving' | 'error' | 'paused' | 'stale'}
	 */
	status = $state('saved');
	rev = 0;
	#timer = 0;
	/** @type {Promise<void> | null} */
	#sending = null;
	#pending = false;
	/** A change that came from elsewhere: already saved, so not sent again. */
	#adopted = false;
	/** What's saved at `rev`, as `yours` gives it: what your changes are measured from. */
	#base = '';

	/** @param {{ data: any, rev: number }} saved */
	constructor(saved) {
		if (saved.data) this.data = saved.data;
		this.rev = saved.rev;
		this.#base = yours(this.data);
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
		const data = $state.snapshot(this.data);
		const body = JSON.stringify({ data, rev: this.rev });
		try {
			const response = await fetch('/api/state', { method: 'PUT', headers: { 'content-type': 'application/json' }, body, keepalive: keepalive && body.length < 60_000 });
			if (response.status === 401) location.href = '/access';
			else if (response.status === 409) await this.catch_up(true);
			else if (!response.ok) throw new Error(String(response.status));
			else {
				this.rev = (await response.json()).rev;
				this.#base = yours(data);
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

	/**
	 * Takes what's saved if it's newer and nothing of yours would be lost; `turned_down`: a
	 * save just was, so if it can't, this tab stops.
	 */
	async catch_up(turned_down = false) {
		if (this.halted || (!turned_down && (this.#sending || this.status !== 'saved'))) return;
		let saved;
		try {
			const response = await fetch('/api/state', { cache: 'no-store' });
			if (!response.ok) throw new Error(String(response.status));
			saved = await response.json();
		} catch {
			// Can't tell now: try the save again in a while (it's checked again then).
			if (turned_down) {
				this.status = 'error';
				this.#timer = setTimeout(() => this.save_now(), 4000);
			}
			return;
		}
		if (saved.rev <= this.rev && !turned_down) return;
		const here = $state.snapshot(this.data);
		const unchanged = yours(here) === this.#base;
		const already_there = saved.data && yours(here) === yours(saved.data);
		// Elsewhere only the wisp's bookkeeping moved on: yours go on top of it.
		const only_wisp_there = saved.data && yours(saved.data) === this.#base;
		if (!saved.data || !(unchanged || already_there || only_wisp_there)) {
			if (turned_down) this.status = 'stale';
			return;
		}
		const wisp = merge_wisp(here.wisp, saved.data.wisp);
		if (!unchanged && !already_there) {
			this.rev = saved.rev;
			this.#base = yours(saved.data);
			this.data = { ...here, wisp };
			this.status = 'saving';
			this.save_soon();
			return;
		}
		const wisp_newer = JSON.stringify(wisp) !== JSON.stringify(saved.data.wisp);
		this.#adopted = true;
		this.data = { ...saved.data, wisp };
		this.rev = saved.rev;
		this.#base = yours(saved.data);
		this.status = 'saved';
		// The wisp had more here than what's saved: that goes on top.
		if (wisp_newer) queueMicrotask(() => this.save_soon());
	}

	/** Everything sent that's waiting to be. */
	async flush() {
		if (this.status === 'saving') await this.save_now();
		while (this.#sending) await this.#sending;
	}

	/** Takes over from any older tab, and catches up on coming back to it; returns the stop. */
	share() {
		const on_back = () => document.visibilityState === 'visible' && this.catch_up();
		document.addEventListener('visibilitychange', on_back);
		addEventListener('focus', on_back);
		const channel = 'BroadcastChannel' in window ? new BroadcastChannel('daily_state') : null;
		if (channel) {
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
					this.#base = yours(message.data);
				}
			};
			channel.postMessage({ type: 'hello' });
		}
		return () => {
			document.removeEventListener('visibilitychange', on_back);
			removeEventListener('focus', on_back);
			channel?.close();
		};
	}
}

/** @param {AppState} app */
export const set_app = (app) => setContext(context_key, app);
/** @returns {AppState} */
export const get_app = () => getContext(context_key);
