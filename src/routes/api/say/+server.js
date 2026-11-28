import { error } from '@sveltejs/kit';
import { SPEAKABLE, toCyrillic } from '#lib/learn/course.js';
import { getSpeech, putSpeech } from '#lib/server/store.js';
import { toHex } from '#lib/server/passwords.js';

// Serbian pronunciation for the course. Only the course's own words and sentences
// can be asked for; each is fetched once from a speech service and kept in the database.
const SOURCE = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=sr&q=';

async function fetchSpeech(text) {
	const res = await fetch(SOURCE + encodeURIComponent(toCyrillic(text)), { headers: { 'user-agent': 'Mozilla/5.0' } });
	if (!res.ok || !res.headers.get('content-type')?.startsWith('audio/')) throw new Error(`speech ${res.status}`);
	return new Uint8Array(await res.arrayBuffer());
}

export async function GET({ url }) {
	const text = url.searchParams.get('text') ?? '';
	if (!SPEAKABLE.has(text)) error(404, 'Not in the course');
	const key = toHex(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text)));
	let audio = await getSpeech(key);
	if (!audio) {
		audio = await fetchSpeech(text).catch(() => null);
		if (audio) await putSpeech(key, audio);
	}
	if (!audio) error(503, 'No voice right now');
	return new Response(audio, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=31536000, immutable' } });
}
