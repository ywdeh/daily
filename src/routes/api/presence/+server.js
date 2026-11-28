import { json } from '@sveltejs/kit';
import { presence } from '#lib/server/presence.js';

/** Everyone else, in brief: today's mood and where they are in the course. */
export async function GET({ locals, url }) {
	return json(await presence(locals.account, url.searchParams.get('today')));
}
