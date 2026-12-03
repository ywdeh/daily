import { redirect } from '@sveltejs/kit';
import { session_cookie, session_account } from '#lib/server/accounts.js';

const public_paths = ['/access', '/favicon.svg', '/robots.txt'];

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	const { pathname } = event.url;
	const is_public = public_paths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
	event.locals.account = await session_account(event.cookies.get(session_cookie));

	if (!event.locals.account && !is_public) {
		if (pathname.startsWith('/api/')) return Response.json({ error: 'signed out' }, { status: 401 });
		redirect(303, '/access');
	}

	const response = await resolve(event);
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'same-origin');
	response.headers.set('X-Robots-Tag', 'noindex, nofollow');
	return response;
}
