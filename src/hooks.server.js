import { redirect } from '@sveltejs/kit';
import { SESSION_COOKIE, sessionAccount, touch } from '#lib/server/store.js';

const PUBLIC_PATHS = ['/login', '/favicon.svg', '/grain.png', '/robots.txt'];

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	const token = event.cookies.get(SESSION_COOKIE);
	event.locals.account = sessionAccount(token);
	touch(event.locals.account);

	const { pathname } = event.url;
	const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));

	if (!event.locals.account && !isPublic) {
		if (pathname.startsWith('/api/')) {
			return new Response(JSON.stringify({ error: 'Unauthorized' }), {
				status: 401,
				headers: { 'content-type': 'application/json' }
			});
		}
		redirect(303, '/login');
	}

	const response = await resolve(event);
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'no-referrer');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	// Private hub: keep it out of search engines.
	response.headers.set('X-Robots-Tag', 'noindex, nofollow');
	return response;
}
