import { error, json } from '@sveltejs/kit';
import { currentRev, getState, isGuest, saveState } from '#lib/server/store.js';

const MAX_BYTES = 1_900_000; // a D1 value holds up to 2 MB

export async function GET({ locals }) {
	return json({ state: isGuest(locals.account) ? null : await getState(locals.account) });
}

// Every save says which account and which revision it was based on. If the tab
// belongs to another account (someone signed in as someone else in this browser),
// or someone saved in between, it's refused instead of overwriting anything.
export async function PUT({ request, locals }) {
	if (!request.headers.get('content-type')?.includes('application/json')) error(415, 'JSON only');
	// Guest data stays in each visitor's browser; nothing of it is stored here.
	if (isGuest(locals.account)) return json({ error: 'Guest data is kept in the browser' }, { status: 403 });
	const text = await request.text();
	if (text.length > MAX_BYTES) return json({ error: 'Too much to save in one hub' }, { status: 413 });
	let body = null;
	try {
		body = JSON.parse(text);
	} catch {}
	if (!body || typeof body.state !== 'object' || body.state === null || Array.isArray(body.state)) error(400, 'Missing state');
	if (body.account !== locals.account || !Number.isInteger(body.rev) || body.rev < 0) {
		return json({ error: 'Changed elsewhere', rev: await currentRev(locals.account) }, { status: 409 });
	}
	const rev = await saveState(locals.account, body.state, body.rev);
	if (rev === null) return json({ error: 'Changed elsewhere', rev: await currentRev(locals.account) }, { status: 409 });
	return json({ ok: true, rev });
}
