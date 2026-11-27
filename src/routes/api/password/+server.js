import { json } from '@sveltejs/kit';
import { dev } from '$app/env';
import {
	SESSION_COOKIE,
	SESSION_MAX_AGE,
	clearMisses,
	createSession,
	isGuest,
	lockoutMs,
	passwordProblem,
	recordMiss,
	setPassword,
	verifyPassword
} from '#lib/server/store.js';

export async function POST({ request, cookies, locals, getClientAddress }) {
	if (isGuest(locals.account)) return json({ error: 'The guest has no access code' }, { status: 400 });
	const ip = getClientAddress();
	const wait = lockoutMs(ip);
	if (wait) return json({ error: `Too many attempts, try again in ${Math.ceil(wait / 1000)}s` }, { status: 429 });
	const { current, next } = await request.json().catch(() => ({}));
	if (!verifyPassword(locals.account, String(current ?? ''))) {
		recordMiss(ip);
		return json({ error: 'Current access code is wrong' }, { status: 401 });
	}
	clearMisses(ip);
	const err = passwordProblem(next);
	if (err) return json({ error: err }, { status: 400 });
	setPassword(locals.account, next); // signs this account out on every other device
	cookies.set(SESSION_COOKIE, createSession(locals.account), {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: !dev,
		maxAge: SESSION_MAX_AGE
	});
	return json({ ok: true });
}
