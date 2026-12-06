// Checking a typed or built answer.
//   right   spot on
//   close   only the marks (č, ä) or one letter off: still counts
//   wrong   comes round again later
import { course_by_id } from './courses/index.js';

/** Lowercase, no punctuation, single spaces. */
export const clean = (text) =>
	String(text ?? '')
		.normalize('NFC')
		.toLowerCase()
		.replace(/[.,!?;:"“”„'’()…–—-]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

function distance(a, b) {
	if (Math.abs(a.length - b.length) > 1) return 2;
	const row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		let previous = row[0];
		row[0] = i;
		for (let j = 1; j <= b.length; j++) {
			const kept = row[j];
			row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
			previous = kept;
		}
	}
	return row[b.length];
}

/** What an answer should match: the text and its alternatives, or for reading, how it's read. */
export const answers_for = (item) => (item.reading ? [item.meaning] : [item.text, ...item.alt]);

/**
 * How `input` did against `item`: the verdict, the answer it should be, and what was given.
 * @param {string} input @param {import('./build_course.js').Item} item
 */
export function check_answer(input, item) {
	const fold = (text) => course_by_id[item.course].fold(clean(text));
	const given = clean(input);
	const all = answers_for(item);
	const said = String(input ?? '').trim();
	const exact = all.find((answer) => clean(answer) === given);
	if (exact) return { result: 'right', answer: exact, given: said };
	const unmarked = all.find((answer) => fold(answer) === fold(input));
	if (unmarked) return { result: 'close', answer: unmarked, given: said };
	const typo = given && all.find((answer) => clean(answer).length >= 6 && distance(fold(answer), fold(input)) <= 1);
	if (typo) return { result: 'close', answer: typo, given: said };
	return { result: 'wrong', answer: all[0], given: said };
}
