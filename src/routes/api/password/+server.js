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
	if (isGuest(locals.account)) return json({ error: 'the guest has no access code' }, { status: 400 });
	const ip = getClientAddress();
	const wait = await lockoutMs(ip);
	if (wait) return json({ error: `Too many attempts, try again in ${Math.ceil(wait / 1000)}s` }, { status: 429 });
	const { current, next } = await request.json().catch(() => ({}));
	if (!(await verifyPassword(locals.account, String(current ?? '')))) {
		await recordMiss(ip);
		return json({ error: 'current access code is wrong' }, { status: 401 });
	}
	await clearMisses(ip);
	const err = passwordProblem(next);
	if (err) return json({ error: err }, { status: 400 });
	await setPassword(locals.account, next); // signs this account out on every other device
	cookies.set(SESSION_COOKIE, await createSession(locals.account), {
		path: '/',
		httpOnly: true,
		sameSite: 'strict',
		secure: !dev,
		maxAge: SESSION_MAX_AGE
	});
	return json({ ok: true });
}
