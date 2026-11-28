// Word by word: what each word of a phrase means on its own, shown when you hover it in
// a lesson. The meanings live with each course (its words.js).

/**
 * A phrase in pieces: each word with its meaning (when there is one), and what's between
 * the words as it is. A single word gets no meanings: the lesson already shows it.
 * @param {import('./build.js').Course} course
 * @param {string} text  the phrase, in the course's language
 * @param {string} id    the item's id
 * @param {'en' | 'ru'} lang
 * @returns {{ text: string, tip?: string }[]}
 */
export function glossed(course, text, id, lang) {
	const parts = text.split(/([\p{L}]+)/u).filter(Boolean);
	const words = parts.filter((p) => /\p{L}/u.test(p));
	if (words.length < 2) return [{ text }];
	const k = lang === 'ru' ? 1 : 0;
	return parts.map((p) => {
		const w = p.toLowerCase();
		const g = course.sense[id]?.[w] ?? course.words[w];
		return g ? { text: p, tip: g[k] } : { text: p };
	});
}
