import { error } from '@sveltejs/kit';
import { COURSES } from '#lib/learn/courses/index.js';
import { getSpeech, putSpeech } from '#lib/server/store.js';
import { toHex } from '#lib/server/passwords.js';

// Pronunciation for the courses. Only a course's own words and sentences can be asked
// for; each is fetched once from a speech service and kept in the database.
const SOURCE = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob';

/** @param {import('#lib/learn/build.js').Course} course */
async function fetchSpeech(text, course) {
	const url = `${SOURCE}&tl=${encodeURIComponent(course.voice.lang)}&q=${encodeURIComponent(course.voice.spell(text))}`;
	const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
	if (!res.ok || !res.headers.get('content-type')?.startsWith('audio/')) throw new Error(`speech ${res.status}`);
	return new Uint8Array(await res.arrayBuffer());
}

export async function GET({ url }) {
	const text = url.searchParams.get('text') ?? '';
	const course = COURSES[url.searchParams.get('course') ?? 'sr']; // links from before there were courses are Serbian
	if (!course || !course.speakable.has(text)) error(404, 'Not in the course');
	const key = toHex(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(course.voice.key(text))));
	let audio = await getSpeech(key);
	if (!audio) {
		audio = await fetchSpeech(text, course).catch(() => null);
		if (audio) await putSpeech(key, audio);
	}
	if (!audio) error(503, 'No voice right now');
	return new Response(audio, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=31536000, immutable' } });
}
