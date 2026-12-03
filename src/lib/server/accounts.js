// Accounts and sign-in sessions. Accounts are managed with `npm run account`.
import { get_one, run, statement, batch } from './db.js';
import { check_code, random_hex, sha256 } from './passwords.js';

export const session_cookie = 'daily_session';
export const session_max_age = 60 * 60 * 24 * 30; // 30 days

export async function find_account(name) {
	const row = await get_one('SELECT id, hash FROM accounts WHERE name = ?', String(name).trim().toLowerCase());
	return row ?? null;
}

export async function account_name(id) {
	return (await get_one('SELECT name FROM accounts WHERE id = ?', id))?.name ?? null;
}

/** The account id when the name and code match, else null. */
export async function sign_in(name, code) {
	const account = await find_account(name);
	const ok = await check_code(code, account?.hash);
	return ok ? account.id : null;
}

export async function create_session(account_id) {
	const token = random_hex(32);
	const now = Date.now();
	await batch([
		statement('DELETE FROM sessions WHERE exp < ?', now),
		statement('INSERT INTO sessions (token, account, exp) VALUES (?, ?, ?)', await sha256(token), account_id, now + session_max_age * 1000)
	]);
	return token;
}

export async function session_account(token) {
	if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
	const row = await get_one('SELECT account FROM sessions WHERE token = ? AND exp > ?', await sha256(token), Date.now());
	return row?.account ?? null;
}

export async function end_session(token) {
	if (token) await run('DELETE FROM sessions WHERE token = ?', await sha256(token));
}
