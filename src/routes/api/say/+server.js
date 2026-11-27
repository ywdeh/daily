import { error } from '@sveltejs/kit';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { SPEAKABLE, toCyrillic } from '#lib/learn/course.js';

// Serbian pronunciation for the course. Only the course's own words and sentences
// can be asked for; each is fetched once from a speech service and kept on disk.
const DIR = path.resolve(process.env.DATA_DIR || 'data', 'speech');
const SOURCE = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=sr&q=';

/** @type {Map<string, Promise<Buffer>>} */
const pending = new Map();

async function fetchSpeech(text, file) {
	const res = await fetch(SOURCE + encodeURIComponent(toCyrillic(text)), { headers: { 'user-agent': 'Mozilla/5.0' } });
	if (!res.ok || !res.headers.get('content-type')?.startsWith('audio/')) throw new Error(`speech ${res.status}`);
	const buf = Buffer.from(await res.arrayBuffer());
	await fs.mkdir(DIR, { recursive: true });
	await fs.writeFile(file, buf);
	return buf;
}

export async function GET({ url }) {
	const text = url.searchParams.get('text') ?? '';
	if (!SPEAKABLE.has(text)) error(404, 'Not in the course');
	const file = path.join(DIR, crypto.createHash('sha1').update(text).digest('hex') + '.mp3');
	let buf = await fs.readFile(file).catch(() => null);
	if (!buf) {
		if (!pending.has(file)) pending.set(file, fetchSpeech(text, file).finally(() => pending.delete(file)));
		buf = await pending.get(file).catch(() => null);
	}
	if (!buf) error(503, 'No voice right now');
	return new Response(buf, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=31536000, immutable' } });
}
