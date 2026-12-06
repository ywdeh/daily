// What the wisp remembers about you: a few short facts it picked up talking with you
// ("learning serbian for a trip in may"), kept with your account so it knows them next
// time. You can see, forget and switch it off in settings.
//
// It decides itself when something's worth keeping: then its reply ends with a hidden line,
// [remember: the fact | a little thought about it], which is taken off what's shown; the
// thought shows under its reply, the fact is kept.

/** Most it keeps; past that, the oldest go. */
export const most_facts = 24;
/** Longest a fact may be. */
const longest_fact = 120;

/** @typedef {{ text: string, at: number }} Fact */
/** @typedef {{ on: boolean, facts: Fact[] }} Memory */

/** @returns {Memory} */
export const fresh_memory = () => ({ on: true, facts: [] });

/** Its memory in the state, made if it isn't there yet (accounts from before it). @param {any} data @returns {Memory} */
export function memory_of(data) {
	data.memory ??= fresh_memory();
	return data.memory;
}

/**
 * Keeps a fact, unless it's off or already known; the oldest go past the limit. Whether it was kept.
 * @param {Memory} memory @param {string} text
 */
export function remember(memory, text) {
	text = text.trim().replace(/\s+/g, ' ').replace(/[.]+$/, '').slice(0, longest_fact);
	if (!memory.on || !text) return false;
	const same = text.toLowerCase();
	if (memory.facts.some((fact) => fact.text.toLowerCase() === same)) return false;
	memory.facts.push({ text, at: Date.now() });
	if (memory.facts.length > most_facts) memory.facts.splice(0, memory.facts.length - most_facts);
	return true;
}

const marker = /\[remember:\s*([^|\]]*?)\s*(?:\|\s*([^\]]*?)\s*)?\](?:\s*)/i;
const opening = '[remember:';

/**
 * A reply as it streams in, with the hidden line taken off: all of it once it's there, and
 * any start of it at the very end (so it never flashes up half-written).
 * @param {string} raw
 */
export function shown_of(raw) {
	const at = raw.toLowerCase().indexOf('[remember');
	if (at >= 0) return raw.slice(0, at).trimEnd();
	for (let n = Math.min(opening.length - 1, raw.length); n > 0; n--) {
		if (opening.startsWith(raw.slice(-n).toLowerCase())) return raw.slice(0, -n).trimEnd();
	}
	return raw;
}

/**
 * What it decided to keep from a finished reply, if anything.
 * @param {string} raw
 * @returns {{ fact: string, thought: string } | null}
 */
export function kept_from(raw) {
	const found = raw.match(marker);
	if (!found || !found[1]) return null;
	return { fact: found[1], thought: (found[2] ?? '').trim() };
}
