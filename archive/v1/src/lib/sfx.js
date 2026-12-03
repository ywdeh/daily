// Small sounds, made in the browser (no files to load): short, soft sine and triangle
// notes through a gentle low-pass, quiet under the spoken words. Only where a sound says
// something counted: answers in lessons, ticks and counts on Today, a hold finishing,
// an undo. Nothing on hover, menus, pages or typing. The first one plays from a click or
// key press, which is what lets a page make sound.

/** The Sounds setting, kept in step by the app's layout. Off, nothing here plays. */
let on = true;
/** @param {boolean} v */
export const setSfx = (v) => (on = v);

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
	if (!on) return;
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
// Counting up a routine like "water x8" climbs this scale, a step a press.
const STEPS = [C5, 587.33, E5, G5, A5, C6, 1174.7, E6, 1568, 1760];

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
	nearly: () => (note(G5, 0, 0.22, { level: 0.5 }), note(E5, 0.12, 0.36, { level: 0.5 })),

	// ---- Elsewhere ----
	/** Ticked done. */
	tick: () => note(A5, 0, 0.2, { level: 0.6 }),
	/** Unticked, or one taken off a count: a small step down. */
	untick: () => note(900, 0, 0.07, { level: 0.3, to: 700 }),
	/** One more on a count, the nth: each a step higher than the last. */
	count: (/** @type {number} */ n) => note(STEPS[Math.min(Math.max(n, 1), STEPS.length) - 1], 0, 0.18, { level: 0.55 }),
	/** A count reaching its goal: three quick notes up. */
	goal: () => [G5, C6, E6].forEach((f, i) => note(f, i * 0.07, 0.34, { level: 0.5 })),
	/** The last open thing of the day done: the lesson's right answer, a touch longer. */
	allDone: () => (note(E5, 0, 0.18, { level: 0.75 }), note(A5, 0.09, 0.22, { level: 0.75 }), note(E6, 0.18, 0.4, { level: 0.5 })),
	/** A hold button filled to the end: one low, soft note. */
	hold: () => note(196, 0, 0.3, { level: 0.9 }),
	/** Undo: a quick sweep down, things going back. */
	undo: () => note(880, 0, 0.16, { level: 0.4, to: 440 }),

	// ---- The pet ----
	/** Fed: two little bites. */
	munch: () => (note(392, 0, 0.09, { type: 'triangle', level: 0.7, to: 330 }), note(440, 0.13, 0.09, { type: 'triangle', level: 0.7, to: 370 })),
	/** Petted: a soft rising coo. */
	coo: () => (note(G5, 0, 0.22, { level: 0.45, to: A5 }), note(C6, 0.14, 0.3, { level: 0.35 })),
	/** Poked: one tiny squeak. */
	boop: () => note(1046.5, 0, 0.08, { level: 0.3, to: 1400 }),
	/** Thawed: the ice going, then a bright note. */
	thaw: () => (note(1568, 0, 0.1, { level: 0.3, to: 900 }), note(E5, 0.12, 0.2, { level: 0.6 }), note(A5, 0.2, 0.3, { level: 0.6 }))
};
