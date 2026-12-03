import { redirect } from '@sveltejs/kit';
import { SESSION_COOKIE, sessionAccount } from '#lib/server/store.js';

const PUBLIC_PATHS = ['/access', '/favicon.png', '/grain.png', '/robots.txt'];

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	const { pathname } = event.url;
	const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));

	event.locals.account = await sessionAccount(event.cookies.get(SESSION_COOKIE));

	if (!event.locals.account && !isPublic) {
		if (pathname.startsWith('/api/')) {
			return new Response(JSON.stringify({ error: 'Unauthorized' }), {
				status: 401,
				headers: { 'content-type': 'application/json' }
			});
		}
		redirect(303, '/access');
	}

	const response = await resolve(event);
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	// Nothing goes to other sites. Not "no-referrer": that makes browsers send `Origin: null`
	// on form posts, which SvelteKit then blocks as cross-site (sign-in, sign-out).
	response.headers.set('Referrer-Policy', 'same-origin');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	if (event.url.protocol === 'https:') response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
	// Private hub: keep it out of search engines.
	response.headers.set('X-Robots-Tag', 'noindex, nofollow');
	return response;
}
