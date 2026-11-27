import { json } from '@sveltejs/kit';
import { accountName, renameAccount } from '#lib/server/store.js';

// Renames the signed-in account. The new name is also the sign-in name.
export async function POST({ request, locals }) {
	const { name } = await request.json().catch(() => ({}));
	const err = renameAccount(locals.account, String(name ?? ''));
	if (err) return json({ error: err }, { status: 400 });
	return json({ ok: true, name: accountName(locals.account) });
}
