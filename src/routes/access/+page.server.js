import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import {
	GUEST,
	SESSION_COOKIE,
	SESSION_MAX_AGE,
	clearMisses,
	createSession,
	findAccount,
	isGuest,
	lockoutMs,
	recordMiss,
	verifyPassword
} from '#lib/server/store.js';

export function load({ locals }) {
	if (locals.account) redirect(303, '/');
}

async function startSession(cookies, id) {
	cookies.set(SESSION_COOKIE, await createSession(id), {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: !dev,
		maxAge: SESSION_MAX_AGE
	});
}

export const actions = {
	login: async ({ request, cookies, getClientAddress }) => {
		const ip = getClientAddress();
		const wait = await lockoutMs(ip);
		if (wait) return fail(429, { error: `Too many attempts, try again in ${Math.ceil(wait / 1000)}s` });

		const form = await request.formData();
		const name = String(form.get('who') ?? '');
		const id = await findAccount(name);
		if (id && isGuest(id)) {
			await startSession(cookies, id);
			redirect(303, '/');
		}
		if (!(await verifyPassword(id, String(form.get('code') ?? '')))) {
			await recordMiss(ip);
			return fail(401, { error: 'name or access code doesn’t match', name });
		}
		await clearMisses(ip);
		await startSession(cookies, id);
		redirect(303, '/');
	},

	// Stores nothing: the cookie just says "guest", and the hub lives in this browser.
	guest: async ({ cookies }) => {
		await startSession(cookies, GUEST);
		redirect(303, '/');
	}
};
