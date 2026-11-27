import { json } from '@sveltejs/kit';
import { presence } from '#lib/server/presence.js';

/** Everyone else, in brief: today's mood and where they are in the course. */
export function GET({ locals, url }) {
	return json(presence(locals.account, url.searchParams.get('today')));
}
