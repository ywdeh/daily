// Access-code hashing with Web Crypto, shared by the app and scripts/account.mjs.
// Stored as "pbkdf2$<iterations>$<salt hex>$<hash hex>".
const iterations = 100_000; // the most Workers allows for PBKDF2
const encoder = new TextEncoder();

export const to_hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
const from_hex = (hex) => new Uint8Array(hex.match(/../g)?.map((h) => parseInt(h, 16)) ?? []);
export const random_hex = (bytes) => to_hex(crypto.getRandomValues(new Uint8Array(bytes)));
export const sha256 = async (text) => to_hex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));

async function derive(code, salt_hex, rounds) {
	const key = await crypto.subtle.importKey('raw', encoder.encode(code), 'PBKDF2', false, ['deriveBits']);
	const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: from_hex(salt_hex), iterations: rounds }, key, 256);
	return to_hex(bits);
}

/** Compares in time that doesn't depend on where the strings differ. */
function same(a, b) {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return diff === 0;
}

export async function hash_code(code) {
	const salt = random_hex(16);
	return `pbkdf2$${iterations}$${salt}$${await derive(code, salt, iterations)}`;
}

/** An unknown account still takes as long as a real check. */
export async function check_code(code, stored) {
	const [kind, rounds, salt, hash] = String(stored ?? '').split('$');
	if (kind !== 'pbkdf2') {
		await derive(code, '00', iterations);
		return false;
	}
	return same(await derive(code, salt, +rounds), hash);
}
