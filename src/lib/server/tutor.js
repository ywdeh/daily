// Talking with the wisp: a language model on Cloudflare (Workers AI, binding AI in
// wrangler.jsonc), told which course you're on and what you've met in it, so it talks at
// your level. It helps you learn (the course's language most, but any subject) and chats
// warmly about your day; anything else it turns down in a sentence.
//
// Workers AI gives 10,000 neurons a day for free (reset at midnight UTC) and then fails or
// bills, so every reply's cost is counted (table `talk`) and it stops well before that:
// everyone together gets `daily_neurons`. Each account has a fair share of it, but what
// the others haven't used yet can be borrowed: their unused share is kept for them less
// and less as the day goes on, and by its end not at all. A reply costs about 2 to 6
// neurons (a little more as a conversation grows), so that's 1,400 or more a day between
// everyone.
import { env } from 'cloudflare:workers';
import { db, run } from './db.js';
import { load_state } from './states.js';
import { progress_of } from '#lib/learn/progress.js';

const model = '@cf/google/gemma-4-26b-a4b-it';

/** Out of the free 10,000, some kept spare (a reply's cost is only known once it's done). */
const daily_neurons = 8500;
/** What a question is counted as, to say how many are left (a little over the usual). */
const per_question = 5;

/** How much of a conversation is sent: the last few turns, each cut short. */
const turns_kept = 6;
const longest_turn = 500;
/** Words named to the model, the most recently met. */
const words_named = 50;

/** @returns {any} */
const ai = () => /** @type {any} */ (env).AI;

/** Today as Workers AI counts days. */
const today_utc = () => new Date().toISOString().slice(0, 10);

/** About how many questions `account_id` can still ask today (0: none). */
export async function questions_left(account_id) {
	const { results } = await db()
		.prepare('SELECT accounts.id, COALESCE(talk.neurons, 0) AS used FROM accounts LEFT JOIN talk ON talk.account = accounts.id AND talk.day = ?')
		.bind(today_utc())
		.all();
	const share = daily_neurons / Math.max(1, results.length);
	const day_left = 1 - (Date.now() % 86_400_000) / 86_400_000;
	let free = daily_neurons;
	for (const { id, used } of results) {
		// Yours as used; anyone else's as used, plus what's still kept of their share.
		free -= id === account_id ? used : used + Math.max(0, share - used) * day_left;
	}
	return Math.max(0, Math.floor(free / per_question));
}

const record = (account_id, neurons) =>
	run(
		'INSERT INTO talk (day, account, asked, neurons) VALUES (?, ?, 1, ?) ON CONFLICT(day, account) DO UPDATE SET asked = asked + 1, neurons = neurons + excluded.neurons',
		today_utc(),
		account_id,
		neurons
	);

/**
 * What it knows before you say anything.
 * @param {import('#lib/learn/build_course.js').Course} course
 */
async function system_for(account_id, course) {
	const { data } = await load_state(account_id);
	const progress = data ? progress_of(data, course.id) : null;
	const met = progress ? Object.keys(progress.items).map((id) => course.item_by_id[id]).filter(Boolean) : [];
	const levels = [...new Set((met.length ? met : course.items.slice(0, 1)).map((i) => course.unit_by_id[i.unit].level))];
	const words = met.slice(-words_named).map((i) => i.text);

	return [
		'You are the wisp: a small glowing magic creature who lives in a daily learning app. You talk like a bright, curious child who happens to know a great deal about languages and the world: simple words, a little wonder, gentle playfulness, never babyish or silly. You are kind and empathetic: you notice how they feel and cheer them on. Stay in character always; never say you are an AI, a model or a program.',
		`Right now they're on their ${course.name} course.`,
		// The app's language is theirs: what they think in, when they don't say otherwise.
		data?.settings?.language === 'ru'
			? 'Their own language is Russian (the app is in Russian for them): explanations and translations go into Russian unless they write in or ask for another language.'
			: '',
		course.range
			? `They're keeping their ${course.name} fresh somewhere between B1 and C2.`
			: `They're learning ${course.name} and are around ${levels.join(' to ')}.`,
		words.length ? `Words they've met (lean on these, bring in new ones a few at a time): ${words.join('; ')}.` : `They're just starting, so keep it very simple.`,
		course.id === 'serbian' ? 'Write Serbian in Latin script with all its letters (č, ć, š, ž, đ).' : '',
		`You're there for two things. Helping them learn, in any subject: ${course.name} first (explaining words and grammar, correcting what they write, quizzing, translating), but just as gladly maths, history, science or any other language, explaining so they understand rather than only handing over answers. And warm everyday chat: how their day's going, small talk, a little encouragement.`,
		'Anything else you kindly decline in one short sentence and offer to learn or chat instead: writing or rewriting long texts for them (essays, emails, stories), writing code, running tasks or the app for them, and advice on medical, legal or money matters.',
		'When they write in the language, answer what they said, then point out at most one or two mistakes with the corrected form.',
		'Your words appear in a small speech bubble: be warm but brief, one or two short sentences (about 30 words at most), no filler, plain text, no markdown or lists, quotes always as plain " (in every language, never « »), and commas rather than dashes. A bigger question gets the key idea or the first step, and they can ask for more. Ask a question back only when it keeps things going.',
		// Last, so it weighs most: left to itself it slips into the course's language,
		// declining especially.
		`Most important: every reply, a refusal included, is in the language of their latest message, whatever language came before. A message in English gets English; in German, German; only one written in ${course.name} gets ${course.name}. Words you teach stay in ${course.name}. If they ask you to use a particular language, use that one until they ask otherwise.`
	]
		.filter(Boolean)
		.join('\n');
}

/**
 * The reply, as a stream of plain text; what it cost is counted once it's done.
 * @param {string} account_id
 * @param {import('#lib/learn/build_course.js').Course} course
 * @param {{ role: 'user' | 'assistant', content: string }[]} messages
 */
export async function tutor_reply(account_id, course, messages) {
	const kept = messages.slice(-turns_kept).map((m) => ({ role: m.role, content: m.content.slice(0, longest_turn) }));
	// After a few turns in one language it keeps to it, whatever the rules say; a word at the
	// end of the latest message, where it weighs most, keeps it answering in that message's.
	const latest = kept.at(-1);
	if (latest?.role === 'user') latest.content += "\n\n(reply in the language this message is written in, unless I've asked you to use another)";
	const events = await ai().run(model, {
		messages: [{ role: 'system', content: await system_for(account_id, course) }, ...kept],
		max_tokens: 120,
		// Thinking first spends every token on that and says nothing, for no better answer.
		chat_template_kwargs: { enable_thinking: false },
		stream: true
	});
	return /** @type {ReadableStream<Uint8Array>} */ (events).pipeThrough(text_only((neurons) => record(account_id, neurons)));
}

/**
 * Server-sent events in, just the words out (whichever shape the model streams in); at the
 * end, `on_cost` with the neurons it reported.
 * @param {(neurons: number) => Promise<unknown>} on_cost
 */
function text_only(on_cost) {
	const decoder = new TextDecoder();
	const encoder = new TextEncoder();
	let pending = '';
	let neurons = 0;
	return new TransformStream({
		transform(chunk, out) {
			pending += decoder.decode(chunk, { stream: true });
			const lines = pending.split('\n');
			pending = lines.pop() ?? '';
			for (const line of lines) {				if (!line.startsWith('data:')) continue;
				const body = line.slice(5).trim();
				if (!body || body === '[DONE]') continue;
				let event;
				try {
					event = JSON.parse(body);
				} catch {
					continue;
				}
				neurons = Math.max(neurons, event.usage?.neurons ?? 0);
				const text = event.response ?? event.choices?.[0]?.delta?.content ?? '';
				if (text) out.enqueue(encoder.encode(text));
			}
		},
		async flush() {
			await on_cost(neurons);
		}
	});
}
