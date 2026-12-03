import { accountName, getState, isGuest } from '#lib/server/store.js';
import { presence } from '#lib/server/presence.js';
import { panelFromCookies } from '#lib/panel.svelte.js';

export async function load({ locals, cookies }) {
	const guest = isGuest(locals.account);
	const [state, name, people] = await Promise.all([
		guest ? null : getState(locals.account), // guest data lives in each visitor's browser, never here
		accountName(locals.account),
		presence(locals.account)
	]);
	return { state, account: { id: locals.account, name, guest }, people, panel: panelFromCookies(cookies) };
}
