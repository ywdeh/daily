import { accountName, getState, isGuest } from '#lib/server/store.js';
import { presence } from '#lib/server/presence.js';

export function load({ locals }) {
	return {
		// Guest data lives in each visitor's browser, never here.
		state: isGuest(locals.account) ? null : getState(locals.account),
		account: { id: locals.account, name: accountName(locals.account), guest: isGuest(locals.account) },
		people: presence(locals.account)
	};
}
