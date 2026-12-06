// What's on the page right now, in a few plain lines for the wisp: where you are, the
// lesson step in front of you and how you answered it, and how today's tasks stand. Sent
// with each thing you say, so it can talk about what you're looking at.
import { page } from '$app/state';
import { session } from '#lib/learn/session.svelte.js';
import { tasks_for } from '#lib/tasks/tasks.js';
import { clock } from '#lib/state/clock.svelte.js';

const places = { '/': 'the home page', '/path': 'the path page (every lesson of their course in order)', '/settings': 'settings' };
const verdicts = { right: 'right', close: 'almost right (only the marks or one letter off)', wrong: 'wrong' };

/** One step, as it's asked. @param {import('#lib/learn/session_steps.js').Step} step */
function describe_step(step) {
	const item = step.item;
	switch (step.kind) {
		case 'intro':
			return `meeting a new one: "${item.text}" (${item.meaning})`;
		case 'pick':
			return item.reading ? `choosing how "${item.text}" is read, from: ${step.options?.join(', ')}` : `choosing what "${item.text}" means, from: ${step.options?.join(', ')}`;
		case 'pick_text':
			return `choosing the phrase for "${item.meaning}", from: ${step.options?.join(', ')}`;
		case 'type':
			return `writing "${item.meaning}" in the language`;
		case 'gap':
			return `filling the gap in "${step.before}___${step.after}" (${item.meaning})`;
		case 'tiles':
			return `building the sentence for "${item.meaning}" from word tiles: ${step.tiles?.join(', ')}`;
		case 'match':
			return `pairing up words and meanings: ${step.items?.map((i) => `${i.text} = ${i.meaning}`).join('; ')}`;
		default:
			return '';
	}
}

/** @param {import('#lib/state/app_state.svelte.js').AppState} app */
export function page_context(app) {
	const lines = [];
	const current = session.current;
	const showing = session.showing;
	if (current) {
		lines.push(`They're in a ${current.mode} of their ${current.course.name} course: "${current.title}".`);
		if (showing?.finished) lines.push('They just finished it.');
		else if (showing?.step) {
			lines.push(`Step ${showing.position + 1} of ${showing.total}: ${describe_step(showing.step)}.`);
			const feedback = showing.feedback;
			if (feedback) {
				const given = feedback.given ? `"${feedback.given}"` : 'something';
				lines.push(`They answered ${given}: ${verdicts[feedback.result] ?? feedback.result}${feedback.result === 'right' ? '' : `; the right answer is "${feedback.answer}"`}.`);
			}
		}
	} else {
		lines.push(`They're on ${places[page.url.pathname] ?? 'a page of the app'}.`);
	}
	const today = tasks_for(app.data, clock.today);
	if (today.length) {
		const open = today.filter((entry) => !entry.done).map((entry) => entry.task.title);
		lines.push(`Today's tasks: ${today.length - open.length} of ${today.length} done${open.length ? `; still to do: ${open.slice(0, 5).join('; ')}` : ''}.`);
	} else lines.push('No tasks for today.');
	return lines.join('\n').slice(0, 1200);
}
