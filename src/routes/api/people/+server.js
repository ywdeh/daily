import { json } from '@sveltejs/kit';
import { check_in } from '#lib/server/people.js';

/** Checks in (you're here) and returns how everyone else is. */
export async function GET({ locals }) {
	return json(await check_in(locals.account));
}
