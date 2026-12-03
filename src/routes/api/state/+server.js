import { error, json } from '@sveltejs/kit';
import { save_state } from '#lib/server/states.js';

const max_bytes = 1_900_000; // a D1 value holds up to 2 MB

/** Saves the whole state, only on top of the revision it was based on. */
export async function PUT({ request, locals }) {
	const text = await request.text();
	if (text.length > max_bytes) error(413, 'too large');
	const body = JSON.parse(text);
	if (typeof body?.data !== 'object' || !Number.isInteger(body.rev)) error(400, 'bad state');
	const rev = await save_state(locals.account, body.data, body.rev);
	if (rev === null) return json({ error: 'changed elsewhere' }, { status: 409 });
	return json({ rev });
}
