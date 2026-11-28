// Accounts, sign-ins and each account's hub, in Cloudflare D1 (binding DB).
// The tables are in migrations/. Accounts are managed with `npm run account`.
import { env } from 'cloudflare:workers';
import { checkPassword, hashPassword, randomHex, sha256 } from './passwords.js';

export const SESSION_COOKIE = 'hub_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** @returns {D1Database} */
const db = () => /** @type {any} */ (env).DB;
const one = (sql, ...args) => db().prepare(sql).bind(...args).first();
const all = async (sql, ...args) => (await db().prepare(sql).bind(...args).all()).results;
const run = (sql, ...args) => db().prepare(sql).bind(...args).run();

/** Names are how you sign in: trimmed, lowercase, compared as such. */
export const normalizeName = (name) => String(name ?? '').trim().toLowerCase();

// ---------- the guest ----------
// Not an account at all: nothing about it is stored. Its cookie holds the plain word
// below instead of a session token, and its hub lives only in the visitor's browser.
export const GUEST = 'guest';
export const isGuest = (id) => id === GUEST;

// ---------- accounts ----------
/** Checks a new name. Returns an error message, or null when it's fine. */
export async function nameProblem(name, self = null) {
	const n = normalizeName(name);
	if (!n) return 'name can’t be empty';
	if (!/^[a-z0-9]+$/.test(n)) return 'only english letters and numbers';
	if (n.length > 40) return 'keep it under 40 characters';
	const owner = await findAccount(n);
	if (owner && owner !== self) return 'that name is taken';
	return null;
}
export const passwordProblem = (pw) => (typeof pw !== 'string' || pw.length < 4 ? 'use at least 4 characters' : null);

export async function findAccount(name) {
	const n = normalizeName(name);
	if (n === GUEST) return GUEST;
	return (await one('SELECT id FROM accounts WHERE name = ?', n))?.id ?? null;
}
export async function accountName(id) {
	if (isGuest(id)) return GUEST;
	return (await one('SELECT name FROM accounts WHERE id = ?', id))?.name ?? null;
}
/** Everyone with a hub of their own except `id` (the guest has none). */
export const othersThan = (id) => all('SELECT id, name, last_seen AS lastSeen FROM accounts WHERE id != ?', id);

/** Checks an account's code; quietly stores a fresh hash when it matched an older kind. */
export async function verifyPassword(id, pw) {
	if (typeof pw !== 'string') return false;
	const row = isGuest(id) ? null : await one('SELECT hash FROM accounts WHERE id = ?', id);
	const { ok, upgrade } = await checkPassword(pw, row?.hash);
	if (ok && upgrade) await run('UPDATE accounts SET hash = ? WHERE id = ?', await hashPassword(pw), id);
	return ok;
}

/** New code for one account; signs that account out everywhere. */
export async function setPassword(id, pw) {
	await db().batch([
		db().prepare('UPDATE accounts SET hash = ? WHERE id = ?').bind(await hashPassword(pw), id),
		db().prepare('DELETE FROM sessions WHERE account = ?').bind(id)
	]);
}

/** Renames an account; the new name is also what it signs in with. Returns an error, or null. */
export async function renameAccount(id, name) {
	if (isGuest(id)) return 'the guest name can’t be changed';
	const n = normalizeName(name);
	if (n === (await accountName(id))) return null;
	const err = await nameProblem(n, id);
	if (err) return err;
	await run('UPDATE accounts SET name = ? WHERE id = ?', n, id);
	return null;
}

// ---------- sessions ----------
export async function createSession(id) {
	if (isGuest(id)) return GUEST; // nothing to store
	const token = randomHex(32);
	const now = Date.now();
	await db().batch([
		db().prepare('DELETE FROM sessions WHERE exp < ?').bind(now),
		db().prepare('INSERT INTO sessions (token, account, exp) VALUES (?, ?, ?)').bind(await sha256(token), id, now + SESSION_MAX_AGE * 1000)
	]);
	return token;
}

/** The account a session token belongs to, or null. Also notes that it was just seen. */
export async function sessionAccount(token) {
	if (token === GUEST) return GUEST;
	if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
	const now = Date.now();
	const row = await one(
		'SELECT s.account, a.last_seen FROM sessions s JOIN accounts a ON a.id = s.account WHERE s.token = ? AND s.exp > ?',
		await sha256(token),
		now
	);
	if (!row) return null;
	// "Here right now" for the others: written at most once a minute.
	if (now - row.last_seen > 60_000) await run('UPDATE accounts SET last_seen = ? WHERE id = ?', now, row.account);
	return row.account;
}

export async function destroySession(token) {
	if (!token || token === GUEST) return;
	await run('DELETE FROM sessions WHERE token = ?', await sha256(token));
}

// ---------- each account's hub ----------
export async function getState(id) {
	if (isGuest(id)) return null;
	const row = await one('SELECT data, rev FROM hubs WHERE account = ?', id);
	return row ? { ...JSON.parse(row.data), rev: row.rev } : null;
}
export async function getStates(ids) {
	if (!ids.length) return new Map();
	const rows = await all(`SELECT account, data FROM hubs WHERE account IN (${ids.map(() => '?').join(',')})`, ...ids);
	return new Map(rows.map((r) => [r.account, JSON.parse(r.data)]));
}

/**
 * Saves a hub, but only if it's still at `rev` (0 = nothing stored yet). Checked and
 * written in one statement, so two saves can't both win. Returns the new revision,
 * or null when someone saved in between.
 */
export async function saveState(id, state, rev) {
	const { rev: _rev, ...data } = state;
	const json = JSON.stringify(data);
	const now = Date.now();
	const res = rev
		? await run('UPDATE hubs SET data = ?, rev = rev + 1, updated_at = ? WHERE account = ? AND rev = ?', json, now, id, rev)
		: await run('INSERT INTO hubs (account, data, rev, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(account) DO NOTHING', id, json, now);
	return res.meta.changes === 1 ? rev + 1 : null;
}
export async function currentRev(id) {
	return (await one('SELECT rev FROM hubs WHERE account = ?', id))?.rev ?? 0;
}
/** Deletes an account's hub for good; it starts over as new. */
export async function clearState(id) {
	await run('DELETE FROM hubs WHERE account = ?', id);
}

// ---------- brute-force throttle: after 5 misses, exponential lockout ----------
const LOCK_MAX = 15 * 60_000;
export async function lockoutMs(ip) {
	const m = await one('SELECT count, last FROM misses WHERE ip = ?', ip);
	if (!m || m.count < 5) return 0;
	const wait = Math.min(2 ** (m.count - 5) * 30_000, LOCK_MAX);
	return Math.max(0, m.last + wait - Date.now());
}
export async function recordMiss(ip) {
	const now = Date.now();
	await db().batch([
		// Forget addresses that have been quiet longer than the longest lockout.
		db().prepare('DELETE FROM misses WHERE last < ?').bind(now - LOCK_MAX),
		db().prepare('INSERT INTO misses (ip, count, last) VALUES (?, 1, ?) ON CONFLICT(ip) DO UPDATE SET count = count + 1, last = excluded.last').bind(ip, now)
	]);
}
export const clearMisses = (ip) => run('DELETE FROM misses WHERE ip = ?', ip);

// ---------- pronunciation cache ----------
export async function getSpeech(key) {
	const row = await one('SELECT audio FROM speech WHERE key = ?', key);
	return row ? new Uint8Array(row.audio) : null;
}
export const putSpeech = (key, audio) => run('INSERT OR REPLACE INTO speech (key, audio) VALUES (?, ?)', key, audio);
