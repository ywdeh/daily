import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import {
	SESSION_COOKIE,
	SESSION_MAX_AGE,
	clearMisses,
	createSession,
	findAccount,
	GUEST,
	isGuest,
	lockoutMs,
	recordMiss,
	verifyPassword
} from '#lib/server/store.js';

export function load({ locals }) {
	if (locals.account) redirect(303, '/');
}

function startSession(cookies, id) {
	cookies.set(SESSION_COOKIE, createSession(id), {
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
		const wait = lockoutMs(ip);
		if (wait) return fail(429, { error: `Too many attempts, try again in ${Math.ceil(wait / 1000)}s` });

		const form = await request.formData();
		const name = String(form.get('who') ?? '');
		const id = findAccount(name);
		if (id && isGuest(id)) {
			startSession(cookies, id);
			redirect(303, '/');
		}
		if (!id || !verifyPassword(id, String(form.get('code') ?? ''))) {
			recordMiss(ip);
			await new Promise((r) => setTimeout(r, 350));
			return fail(401, { error: 'Name or access code doesn’t match', name });
		}
		clearMisses(ip);
		startSession(cookies, id);
		redirect(303, '/');
	},

	// Stores nothing: the cookie just says "guest", and the hub lives in this browser.
	guest: async ({ cookies }) => {
		startSession(cookies, GUEST);
		redirect(303, '/');
	}
};
