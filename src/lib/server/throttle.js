// Wrong access codes per address: after 5 misses, an exponential lockout.
import { get_one, run, statement, batch } from './db.js';

const longest_lock = 15 * 60_000;

export async function lockout_ms(ip) {
	const miss = await get_one('SELECT count, last FROM misses WHERE ip = ?', ip);
	if (!miss || miss.count < 5) return 0;
	const wait = Math.min(2 ** (miss.count - 5) * 30_000, longest_lock);
	return Math.max(0, miss.last + wait - Date.now());
}

export async function record_miss(ip) {
	const now = Date.now();
	await batch([
		statement('DELETE FROM misses WHERE last < ?', now - longest_lock),
		statement('INSERT INTO misses (ip, count, last) VALUES (?, 1, ?) ON CONFLICT(ip) DO UPDATE SET count = count + 1, last = excluded.last', ip, now)
	]);
}

export const clear_misses = (ip) => run('DELETE FROM misses WHERE ip = ?', ip);
