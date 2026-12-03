import { error } from '@sveltejs/kit';
import { course_by_id } from '#lib/learn/courses/index.js';
import { speech_for } from '#lib/server/speech.js';

/** Pronunciation of a phrase from one of the courses (nothing else can be asked for). */
export async function GET({ url }) {
	const course = course_by_id[url.searchParams.get('course') ?? ''];
	const text = url.searchParams.get('text') ?? '';
	if (!course || !course.speakable.has(text)) error(404, 'not in the course');
	const audio = await speech_for(course.voice, course.spell_for_voice(text));
	if (!audio) error(503, 'no voice right now');
	return new Response(audio, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=31536000, immutable' } });
}
