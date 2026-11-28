// Keeping an open tab current: the day, the others' moods, saving on the way out, and
// only one tab writing at a time.
import { todayKey } from './dates.js';

/**
 * Starts it all for this tab; returns a cleanup.
 * @param {import('./hub.svelte.js').Hub} hub
 * @param {string} accountId
 */
export function connect(hub, accountId) {
	// Roll over to the new day if the tab stays open past midnight, and keep the hour (the
	// "dynamic" accent follows it).
	const day = setInterval(() => {
		const t = todayKey();
		if (t !== hub.today) hub.today = t;
		const h = new Date().getHours();
		if (h !== hub.hour) hub.hour = h;
	}, 30_000);
	// The others: checked every minute while this tab is in view, and on coming back to it.
	const peek = setInterval(() => document.visibilityState === 'visible' && hub.refreshPeople(), 60_000);

	const flush = () => hub.flush({ keepalive: true });
	const onVis = () => (document.visibilityState === 'hidden' ? flush() : hub.refreshPeople());
	window.addEventListener('pagehide', flush);
	document.addEventListener('visibilitychange', onVis);

	// One tab at a time: a tab that opens takes over; any older tab saves what it has,
	// hands it over, and pauses so it can't write stale data over the new one.
	const channel = 'BroadcastChannel' in window ? new BroadcastChannel(`hub:${accountId}`) : null;
	if (channel) {
		channel.onmessage = async ({ data: msg }) => {
			if (msg.type === 'hello' && !hub.halted) {
				await hub.flush();
				hub.status = 'paused';
				channel.postMessage({ type: 'handover', rev: hub.rev, state: $state.snapshot(hub.data) });
			} else if (msg.type === 'handover') {
				hub.adopt(msg.state, msg.rev);
			}
		};
		channel.postMessage({ type: 'hello' });
	}

	return () => {
		clearInterval(day);
		clearInterval(peek);
		channel?.close();
		window.removeEventListener('pagehide', flush);
		document.removeEventListener('visibilitychange', onVis);
	};
}
