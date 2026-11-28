import { accountName, getState, isGuest } from '#lib/server/store.js';
import { presence } from '#lib/server/presence.js';

export async function load({ locals }) {
	const guest = isGuest(locals.account);
	const [state, name, people] = await Promise.all([
		guest ? null : getState(locals.account), // guest data lives in each visitor's browser, never here
		accountName(locals.account),
		presence(locals.account)
	]);
	return { state, account: { id: locals.account, name, guest }, people };
}
