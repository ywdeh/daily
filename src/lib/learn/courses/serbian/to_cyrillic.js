// Serbian Latin to Cyrillic, letter for letter (lj, nj and dž are one letter each).
const single = { a: 'а', b: 'б', c: 'ц', č: 'ч', ć: 'ћ', d: 'д', đ: 'ђ', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ј', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', š: 'ш', t: 'т', u: 'у', v: 'в', z: 'з', ž: 'ж' };
const double = { dž: 'џ', lj: 'љ', nj: 'њ' };

export function to_cyrillic(text) {
	return text.replace(/d[žŽ]|[lLnN][jJ]|\p{L}/gu, (match) => {
		const low = match.toLowerCase();
		const out = double[low] ?? single[low] ?? match;
		return match[0] !== match[0].toLowerCase() ? out.toUpperCase() : out;
	});
}
