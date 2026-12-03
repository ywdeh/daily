import { error, json } from '@sveltejs/kit';
import { course_by_id } from '#lib/learn/courses/index.js';
import { tutor_reply, questions_left } from '#lib/server/tutor.js';

/** How many questions are left today. */
export async function GET({ locals }) {
	return json({ left: await questions_left(/** @type {string} */ (locals.account)) });
}

/** The wisp's next reply, streamed as plain text. Body: { course, messages }. 429: talked out for today. */
export async function POST({ request, locals }) {
	const account = /** @type {string} */ (locals.account);
	const { course: course_id, messages } = await request.json();
	const course = course_by_id[course_id];
	const valid = Array.isArray(messages) && messages.length > 0 && messages.every((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string');
	if (!course || !valid || messages.at(-1).role !== 'user') error(400, 'nothing to answer');
	if ((await questions_left(account)) <= 0) error(429, 'talked out for today');
	try {
		const text = await tutor_reply(account, course, messages);
		return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
	} catch (problem) {
		console.error('tutor', problem);
		error(503, 'resting');
	}
}
