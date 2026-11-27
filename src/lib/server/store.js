// File-backed storage + password auth, one hub per account.
// Data lives in ./data (or $DATA_DIR):
//   auth.json          accounts (name + password hash) and sessions (hashed tokens)
//   users/<id>.json    one account's hub
// Back that folder up. Accounts are managed with `npm run account` (scripts/account.mjs),
// which uses this same module, so its changes are picked up by a running server.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve(process.env.DATA_DIR || 'data');
const USERS_DIR = path.join(DATA_DIR, 'users');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');
export const SESSION_COOKIE = 'hub_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

fs.mkdirSync(USERS_DIR, { recursive: true });

const mtime = (file) => {
	try {
		return fs.statSync(file).mtimeMs;
	} catch {
		return 0;
	}
};
function readJson(file, fallback) {
	try {
		return JSON.parse(fs.readFileSync(file, 'utf8'));
	} catch {
		return fallback;
	}
}
/** Atomic write (tmp + rename): a crash never leaves half a file. */
function writeJsonSync(file, data) {
	const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
	fs.writeFileSync(tmp, JSON.stringify(data, null, '\t'));
	fs.renameSync(tmp, file);
}

const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const newId = () => crypto.randomBytes(6).toString('hex');
/** Names are how you sign in: trimmed, lowercase, compared as such. */
export const normalizeName = (name) => String(name ?? '').trim().toLowerCase();

// ---------- the guest ----------
// Not an account at all: nothing about it is stored on the server. Its cookie holds
// the plain word below instead of a session token, so opening it writes no file,
// and its hub lives only in each visitor's own browser.
export const GUEST = 'guest';
export const isGuest = (id) => id === GUEST;

// ---------- accounts ----------
/**
 * @typedef {{ name: string, salt: string, hash: string, createdAt: number }} Account
 * @typedef {{ accounts: Record<string, Account>, sessions: Record<string, { account: string, exp: number }> }} Auth
 */
/** @type {Auth} */
let auth = { accounts: {}, sessions: {} };
let authStamp = -1;

/** Re-reads auth.json when something else (the account script) changed it. */
function fresh() {
	const m = mtime(AUTH_FILE);
	if (m === authStamp) return auth;
	const read = readJson(AUTH_FILE, null);
	auth = { accounts: read?.accounts ?? {}, sessions: read?.sessions ?? {} };
	authStamp = m;
	return auth;
}
function saveAuth() {
	writeJsonSync(AUTH_FILE, auth);
	authStamp = mtime(AUTH_FILE);
}

// ---------- one-time tidy of older files ----------
// The guest used to be a stored account with sessions of its own; drop it.
{
	fresh();
	let changed = false;
	for (const [id, a] of Object.entries(auth.accounts)) {
		if (!(/** @type {any} */ (a).guest)) continue;
		delete auth.accounts[id];
		fs.rmSync(path.join(USERS_DIR, `${id}.json`), { force: true });
		changed = true;
	}
	const now = Date.now();
	for (const [k, s] of Object.entries(auth.sessions)) {
		if (s.exp < now || !auth.accounts[s.account]) (delete auth.sessions[k], (changed = true));
	}
	if (changed) saveAuth();
	if (!Object.keys(auth.accounts).length && process.env.HUB_QUIET !== '1') {
		console.log('[hub] no accounts yet: add one with  npm run account -- add <name>');
	}
}

/** Checks a new name. Returns an error message, or null when it's fine. */
export function nameProblem(name, self = null) {
	const n = normalizeName(name);
	if (!n) return 'Name can’t be empty';
	if (!/^[a-z0-9]+$/.test(n)) return 'Only English letters and numbers';
	if (n.length > 40) return 'Keep it under 40 characters';
	const owner = findAccount(n);
	if (owner && owner !== self) return 'That name is taken';
	return null;
}

export function findAccount(name) {
	const n = normalizeName(name);
	if (n === GUEST) return GUEST;
	const a = fresh().accounts;
	return Object.keys(a).find((id) => a[id].name === n) ?? null;
}
export const accountName = (id) => (isGuest(id) ? GUEST : (fresh().accounts[id]?.name ?? null));

/** Every account with a hub of its own (the guest has none). */
export const listAccounts = () =>
	Object.entries(fresh().accounts).map(([id, a]) => ({ id, name: a.name, createdAt: a.createdAt }));
export const othersThan = (id) => listAccounts().filter((a) => a.id !== id);

/** Adds an account. Returns its id, or throws with the reason. */
export function createAccount(name, pw) {
	const err = nameProblem(name) ?? passwordProblem(pw);
	if (err) throw new Error(err);
	const id = newId();
	const salt = crypto.randomBytes(16).toString('hex');
	fresh().accounts[id] = { name: normalizeName(name), salt, hash: hash(pw, salt), createdAt: Date.now() };
	saveAuth();
	return id;
}

/** Removes an account, its sign-ins and its hub, for good. */
export async function deleteAccount(id) {
	const a = fresh();
	if (!a.accounts[id]) return;
	delete a.accounts[id];
	for (const [k, s] of Object.entries(a.sessions)) if (s.account === id) delete a.sessions[k];
	saveAuth();
	await clearState(id);
}

export const passwordProblem = (pw) => (typeof pw !== 'string' || pw.length < 4 ? 'Use at least 4 characters' : null);

// Checked against when the name doesn't exist, so a wrong name takes as long as a wrong code.
const DECOY = { salt: crypto.randomBytes(16).toString('hex'), hash: '00'.repeat(64) };
export function verifyPassword(id, pw) {
	const a = fresh().accounts[id] ?? DECOY;
	if (typeof pw !== 'string') return false;
	const x = Buffer.from(hash(pw, a.salt), 'hex');
	const y = Buffer.from(a.hash, 'hex');
	return a !== DECOY && x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** New password for one account; signs that account out everywhere. */
export function setPassword(id, pw) {
	const a = fresh().accounts[id];
	if (!a) return;
	a.salt = crypto.randomBytes(16).toString('hex');
	a.hash = hash(pw, a.salt);
	for (const [k, s] of Object.entries(auth.sessions)) if (s.account === id) delete auth.sessions[k];
	saveAuth();
}

/**
 * Renames an account; the new name is also what it signs in with.
 * Returns an error message, or null when it's done. Sessions stay signed in.
 */
export function renameAccount(id, name) {
	const a = fresh().accounts[id];
	if (!a) return isGuest(id) ? 'The guest name can’t be changed' : 'No such account';
	const n = normalizeName(name);
	if (n === a.name) return null;
	const err = nameProblem(n, id);
	if (err) return err;
	a.name = n;
	saveAuth();
	return null;
}

// ---------- sessions (only hashes of tokens are stored) ----------
export function createSession(id) {
	if (isGuest(id)) return GUEST; // nothing to store
	const now = Date.now();
	const a = fresh();
	for (const [k, s] of Object.entries(a.sessions)) if (s.exp < now) delete a.sessions[k];
	const token = crypto.randomBytes(32).toString('hex');
	a.sessions[sha(token)] = { account: id, exp: now + SESSION_MAX_AGE * 1000 };
	saveAuth();
	return token;
}

/** The account a session token belongs to, or null. */
export function sessionAccount(token) {
	if (token === GUEST) return GUEST;
	if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
	const a = fresh();
	const s = a.sessions[sha(token)];
	return s && s.exp > Date.now() && a.accounts[s.account] ? s.account : null;
}

export function destroySession(token) {
	if (!token || token === GUEST) return;
	const a = fresh();
	const k = sha(token);
	if (!a.sessions[k]) return;
	delete a.sessions[k];
	saveAuth();
}

// When each account last did anything; only kept in memory, the file's age stands in after a restart.
const seen = new Map();
export const touch = (id) => id && !isGuest(id) && seen.set(id, Date.now());
export const lastSeen = (id) => seen.get(id) ?? mtime(stateFile(id));

// ---------- each account's hub ----------
// Cached in memory, and re-read when the file changed underneath (a reset by the script).
/** @type {Map<string, { data: any, stamp: number, writing: number }>} */
const states = new Map();
const stateFile = (id) => path.join(USERS_DIR, `${id}.json`);
const safeId = (id) => typeof id === 'string' && /^[a-f0-9]{12}$/.test(id);

let chain = Promise.resolve();
/** Writes go one at a time, in order, so a later save never lands before an earlier one. */
const queue = (job) => (chain = chain.then(job).catch((err) => console.error('[hub] write failed', err)));

export function getState(id) {
	if (!safeId(id)) return null;
	const cached = states.get(id);
	if (cached?.writing) return cached.data;
	const stamp = mtime(stateFile(id));
	if (cached && cached.stamp === stamp) return cached.data;
	const data = stamp ? readJson(stateFile(id), null) : null;
	states.set(id, { data, stamp, writing: 0 });
	return data;
}
export function setState(id, next) {
	if (!safeId(id) || !fresh().accounts[id]) return Promise.resolve();
	const entry = states.get(id) ?? { data: null, stamp: 0, writing: 0 };
	entry.data = next;
	entry.writing++;
	states.set(id, entry);
	return queue(async () => {
		const file = stateFile(id);
		const tmp = `${file}.${process.pid}.tmp`;
		await fsp.writeFile(tmp, JSON.stringify(next, null, '\t'));
		await fsp.rename(tmp, file);
	}).finally(() => {
		entry.writing--;
		entry.stamp = mtime(stateFile(id));
	});
}
/** Deletes an account's hub for good; it starts over as new. Queued behind any pending write. */
export function clearState(id) {
	if (!safeId(id)) return Promise.resolve();
	states.set(id, { data: null, stamp: 0, writing: 0 });
	return queue(() => fsp.rm(stateFile(id), { force: true }));
}

// ---------- brute-force throttle: after 5 misses, exponential lockout ----------
const misses = new Map();
const LOCK_MAX = 15 * 60_000;
export function lockoutMs(ip) {
	const m = misses.get(ip);
	if (!m || m.count < 5) return 0;
	const wait = Math.min(2 ** (m.count - 5) * 30_000, LOCK_MAX);
	return Math.max(0, m.last + wait - Date.now());
}
export function recordMiss(ip) {
	const now = Date.now();
	// Forget addresses that have been quiet longer than the longest lockout, so this can't grow forever.
	if (misses.size > 1000) for (const [k, m] of misses) if (now - m.last > LOCK_MAX) misses.delete(k);
	const m = misses.get(ip) ?? { count: 0, last: 0 };
	m.count++;
	m.last = now;
	misses.set(ip, m);
}
export const clearMisses = (ip) => misses.delete(ip);
