// Access-code hashing, shared by the app (Workers) and the account script (Node):
// both have Web Crypto, so the same code produces the same hashes in either place.
const ITERATIONS = 100_000; // the most Workers allows for PBKDF2
const enc = new TextEncoder();

export const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/../g)?.map((h) => parseInt(h, 16)) ?? []);
export const randomHex = (bytes) => toHex(crypto.getRandomValues(new Uint8Array(bytes)));

async function pbkdf2(pw, saltHex, iterations) {
	const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
	const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
	return toHex(bits);
}

/** Compares two hex strings in time that doesn't depend on where they differ. */
function same(a, b) {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return diff === 0;
}

export async function hashPassword(pw) {
	const salt = randomHex(16);
	return `pbkdf2$${ITERATIONS}$${salt}$${await pbkdf2(pw, salt, ITERATIONS)}`;
}

/**
 * Checks a code against a stored hash. `upgrade` is true when it matched an older
 * kind of hash, so the caller can store a fresh one.
 * @returns {Promise<{ ok: boolean, upgrade: boolean }>}
 */
export async function checkPassword(pw, stored) {
	const [kind, ...rest] = String(stored ?? '').split('$');
	if (kind === 'pbkdf2') {
		const [iter, salt, hash] = rest;
		return { ok: same(await pbkdf2(pw, salt, +iter), hash), upgrade: +iter !== ITERATIONS };
	}
	if (kind === 'scrypt') {
		// Codes from the old file storage. Node's scrypt with its defaults, 64 bytes.
		const [salt, hash] = rest;
		const { scryptSync } = await import('node:crypto');
		return { ok: same(scryptSync(pw, salt, 64).toString('hex'), hash), upgrade: true };
	}
	await pbkdf2(pw, '00', ITERATIONS); // no such account: take as long as a real check
	return { ok: false, upgrade: false };
}

export const sha256 = async (s) => toHex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
