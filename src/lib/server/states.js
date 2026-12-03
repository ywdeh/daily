// Each account's saved state, with a revision so two tabs never overwrite each other.
import { get_one, run } from './db.js';

export async function load_state(account_id) {
	const row = await get_one('SELECT data, rev FROM states WHERE account = ?', account_id);
	return row ? { data: JSON.parse(row.data), rev: row.rev } : { data: null, rev: 0 };
}

/** Saves only if still at `rev` (0: nothing saved yet). Returns the new rev, or null when it changed elsewhere. */
export async function save_state(account_id, data, rev) {
	const json = JSON.stringify(data);
	const now = Date.now();
	const result = rev
		? await run('UPDATE states SET data = ?, rev = rev + 1, updated_at = ? WHERE account = ? AND rev = ?', json, now, account_id, rev)
		: await run('INSERT INTO states (account, data, rev, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(account) DO NOTHING', account_id, json, now);
	return result.meta.changes === 1 ? rev + 1 : null;
}
