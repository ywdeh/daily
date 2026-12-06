// What the wisp says, laid out: short paragraphs (split by a blank line), little lists
// (lines starting "- " or "1. "), and **words** it points at, in bold. Nothing else of
// markdown; anything it doesn't know stays as it was written.

/** @typedef {{ text: string, bold: boolean }} Run */
/** @typedef {{ kind: 'p', lines: Run[][] } | { kind: 'ul' | 'ol', items: Run[][] }} Block */

/** Plain quotes and commas for dashes, the way the whole app writes. */
const plain_marks = (text) => text.replace(/[«»“”„]/g, '"').replace(/\s*[—–]\s+/g, ', ');

/** @param {string} line @returns {Run[]} */
function runs(line) {
	const parts = line.split('**');
	// An odd count means one is still open (the reply is still coming in): that one is text.
	if (parts.length % 2 === 0) parts[parts.length - 2] += '**' + parts.pop();
	return parts.map((text, i) => ({ text, bold: i % 2 === 1 })).filter((run) => run.text);
}

/** @param {string} text @returns {Block[]} */
export function lay_out(text) {
	/** @type {Block[]} */
	const blocks = [];
	for (const chunk of plain_marks(text).trim().split(/\n\s*\n/)) {
		/** @type {Block | null} */
		let block = null;
		for (const raw of chunk.split('\n')) {
			const line = raw.trim();
			if (!line) continue;
			const bullet = /^[-*•]\s+(.*)$/.exec(line);
			const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
			const kind = bullet ? 'ul' : numbered ? 'ol' : 'p';
			const content = runs(bullet?.[1] ?? numbered?.[1] ?? line);
			if (block?.kind !== kind) blocks.push((block = kind === 'p' ? { kind, lines: [] } : { kind, items: [] }));
			if (block.kind === 'p') block.lines.push(content);
			else block.items.push(content);
		}
	}
	return blocks;
}
