// Pronunciation: fetched once per phrase from a speech service, then kept in the database.
import { get_one, run } from './db.js';
import { to_hex } from './passwords.js';

const source = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob';

const key_of = async (lang, text) => to_hex(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(`${lang}:${text}`)));

async function fetch_audio(lang, text) {
	const response = await fetch(`${source}&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`, { headers: { 'user-agent': 'Mozilla/5.0' } });
	if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/')) return null;
	return new Uint8Array(await response.arrayBuffer());
}

/** Audio for `text` (already spelled for the service), or null when there's none right now. */
export async function speech_for(lang, text) {
	const key = await key_of(lang, text);
	const row = await get_one('SELECT audio FROM speech WHERE key = ?', key);
	if (row) return new Uint8Array(row.audio);
	const audio = await fetch_audio(lang, text);
	if (audio) await run('INSERT OR REPLACE INTO speech (key, audio) VALUES (?, ?)', key, audio);
	return audio;
}
