import { redirect } from '@sveltejs/kit';
import { session_cookie, end_session } from '#lib/server/accounts.js';

export async function POST({ cookies }) {
	await end_session(cookies.get(session_cookie));
	cookies.delete(session_cookie, { path: '/' });
	redirect(303, '/access');
}
