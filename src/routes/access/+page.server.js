import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { session_cookie, session_max_age, create_session, sign_in } from '#lib/server/accounts.js';
import { lockout_ms, record_miss, clear_misses } from '#lib/server/throttle.js';

// Before signing in there's no saved language yet: the browser's, if it's Russian.
export function load({ locals, request }) {
	if (locals.account) redirect(303, '/');
	return { language: /^ru\b/i.test(request.headers.get('accept-language') ?? '') ? 'ru' : 'en' };
}

export const actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		const ip = getClientAddress();
		const wait = await lockout_ms(ip);
		// Errors in English, with what goes in them: the page says them in its language.
		if (wait) return fail(429, { error: 'too many tries, wait {seconds}s', seconds: Math.ceil(wait / 1000) });

		const form = await request.formData();
		const name = String(form.get('name') ?? '');
		const account_id = await sign_in(name, String(form.get('code') ?? ''));
		if (!account_id) {
			await record_miss(ip);
			return fail(401, { error: 'name or code doesn’t match', name });
		}
		await clear_misses(ip);
		cookies.set(session_cookie, await create_session(account_id), {
			path: '/',
			httpOnly: true,
			sameSite: 'strict',
			secure: !dev,
			maxAge: session_max_age
		});
		redirect(303, '/');
	}
};
