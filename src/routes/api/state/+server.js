import { error, json } from '@sveltejs/kit';
import { getState, isGuest, setState } from '#lib/server/store.js';

export function GET({ locals }) {
	return json({ state: isGuest(locals.account) ? null : getState(locals.account) });
}

// Every save says which account and which revision it was based on. If the tab
// belongs to another account (someone signed in as someone else in this browser),
// or someone saved in between, it's refused instead of overwriting anything.
export async function PUT({ request, locals }) {
	if (!request.headers.get('content-type')?.includes('application/json')) error(415, 'JSON only');
	const body = await request.json().catch(() => null);
	// Guest data stays in each visitor's browser; nothing of it is stored here.
	if (isGuest(locals.account)) return json({ error: 'Guest data is kept in the browser' }, { status: 403 });
	if (!body || typeof body.state !== 'object' || body.state === null || Array.isArray(body.state)) error(400, 'Missing state');
	const current = getState(locals.account)?.rev ?? 0;
	if (body.account !== locals.account || body.rev !== current) {
		return json({ error: 'Changed elsewhere', rev: current }, { status: 409 });
	}
	const rev = current + 1;
	await setState(locals.account, { ...body.state, rev });
	return json({ ok: true, rev });
}
