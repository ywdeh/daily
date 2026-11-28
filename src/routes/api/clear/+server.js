import { json } from '@sveltejs/kit';
import { clearMisses, clearState, isGuest, lockoutMs, recordMiss, verifyPassword } from '#lib/server/store.js';

// Wipes the signed-in account's hub. Asks for the access code again, so an open
// tab on someone else's screen isn't enough. Guests clear in their own browser.
export async function POST({ request, locals, getClientAddress }) {
	if (isGuest(locals.account)) return json({ error: 'Guest data is kept in the browser' }, { status: 400 });
	const ip = getClientAddress();
	const wait = await lockoutMs(ip);
	if (wait) return json({ error: `Too many attempts, try again in ${Math.ceil(wait / 1000)}s` }, { status: 429 });
	const { code } = await request.json().catch(() => ({}));
	if (!(await verifyPassword(locals.account, String(code ?? '')))) {
		await recordMiss(ip);
		return json({ error: 'Wrong code' }, { status: 401 });
	}
	await clearMisses(ip);
	await clearState(locals.account);
	return json({ ok: true });
}
