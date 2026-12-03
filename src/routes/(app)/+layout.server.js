import { account_name } from '#lib/server/accounts.js';
import { load_state } from '#lib/server/states.js';

export async function load({ locals }) {
	const [name, saved] = await Promise.all([account_name(locals.account), load_state(locals.account)]);
	return { name, saved };
}
