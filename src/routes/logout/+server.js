import { redirect } from '@sveltejs/kit';
import { SESSION_COOKIE, destroySession } from '#lib/server/store.js';

export function POST({ cookies }) {
	destroySession(cookies.get(SESSION_COOKIE));
	cookies.delete(SESSION_COOKIE, { path: '/' });
	redirect(303, '/login');
}
