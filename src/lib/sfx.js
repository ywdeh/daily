// Small sounds for the lessons, made in the browser (no files to load): short, soft
// sine and triangle notes through a gentle low-pass, quiet under the spoken words.
// The first one plays from a click or key press, which is what lets a page make sound.

/** @type {AudioContext | null} */
let ctx = null;
/** @type {AudioNode | null} */
let out = null;

function audio() {
	if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
	if (!ctx) {
		ctx = new AudioContext();
		const gain = ctx.createGain();
		gain.gain.value = 0.16;
		const soft = ctx.createBiquadFilter();
		soft.type = 'lowpass';
		soft.frequency.value = 3200;
		gain.connect(soft).connect(ctx.destination);
		out = gain;
	}
	if (ctx.state === 'suspended') ctx.resume();
	return ctx;
}

/**
 * One note: a quick rise, then it dies away.
 * @param {number} freq  Hz
 * @param {number} at  seconds from now
 * @param {number} len  seconds
 * @param {{ type?: OscillatorType, level?: number, to?: number }} [o]  `to` glides the pitch
 */
function note(freq, at, len, { type = 'sine', level = 1, to } = {}) {
	const a = audio();
	if (!a || !out) return;
	const t0 = a.currentTime + at;
	const osc = a.createOscillator();
	const env = a.createGain();
	osc.type = type;
	osc.frequency.setValueAtTime(freq, t0);
	if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + len);
	env.gain.setValueAtTime(0, t0);
	env.gain.linearRampToValueAtTime(level, t0 + 0.008);
	env.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
	osc.connect(env).connect(out);
	osc.start(t0);
	osc.stop(t0 + len + 0.02);
}

// Notes, Hz.
const C5 = 523.25, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, E6 = 1318.5;

export const sfx = {
	/** Placing a word, picking a letter, choosing a word to pair: barely there. */
	tap: () => note(1400, 0, 0.05, { level: 0.35, to: 1100 }),
	/** A right answer: two notes going up. */
	right: () => (note(E5, 0, 0.16, { level: 0.8 }), note(A5, 0.08, 0.26, { level: 0.8 })),
	/** A pair matched: one bright note. */
	pair: () => note(G5, 0, 0.18, { level: 0.6 }),
	/** Not quite: one low, soft note sinking a little. No buzzer. */
	wrong: () => note(220, 0, 0.32, { type: 'triangle', level: 0.9, to: 185 }),
	/** A lesson, practice or passed checkpoint: a little chord going up. */
	done: () => [C5, E5, G5, C6, E6].forEach((f, i) => note(f, i * 0.075, 0.5 + i * 0.06, { level: 0.55 })),
	/** A checkpoint not passed yet: two calm notes, settling, not sad. */
	nearly: () => (note(G5, 0, 0.22, { level: 0.5 }), note(E5, 0.12, 0.36, { level: 0.5 }))
};
