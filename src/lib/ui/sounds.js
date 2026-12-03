// Small sounds, made in the browser: short, soft sine and triangle notes through a gentle
// low-pass, quiet under the spoken words. Only where a sound says something counted.
// The wisp's own sounds are a little ghostly: a faint waver and one quick, soft echo.
let enabled = true;
export const set_sounds = (on) => (enabled = on);

/** @type {AudioContext | null} */
let audio = null;
/** @type {AudioNode | null} */
let out = null;
/** @type {AudioNode | null} where the wisp's sounds go: to `out`, and into the echoes */
let haunt = null;

function context() {
	if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
	if (!audio) {
		audio = new AudioContext();
		const gain = audio.createGain();
		gain.gain.value = 0.16;
		const soft = audio.createBiquadFilter();
		soft.type = 'lowpass';
		soft.frequency.value = 3200;
		gain.connect(soft).connect(audio.destination);
		out = gain;

		// One short, soft echo that dies away after a bounce or two: airy, not eerie.
		haunt = audio.createGain();
		haunt.connect(out);
		for (const [time, keep] of [[0.09, 0.18]]) {
			const delay = audio.createDelay(1);
			delay.delayTime.value = time;
			const feedback = audio.createGain();
			feedback.gain.value = keep;
			const dull = audio.createBiquadFilter();
			dull.type = 'lowpass';
			dull.frequency.value = 2600;
			const wet = audio.createGain();
			wet.gain.value = 0.22;
			haunt.connect(delay);
			delay.connect(dull).connect(feedback).connect(delay);
			dull.connect(wet).connect(out);
		}
	}
	if (audio.state === 'suspended') audio.resume();
	return audio;
}

/**
 * One note: a quick rise, then it dies away. `glide_to` slides the pitch; `ghost` makes it
 * the wisp's: a softer start, a slight waver, and echoes.
 */
function note(frequency, at, length, { type = 'sine', level = 1, glide_to = 0, ghost = false } = {}) {
	if (!enabled) return;
	const a = context();
	if (!a || !out || !haunt) return;
	const start = a.currentTime + at;
	const oscillator = a.createOscillator();
	const envelope = a.createGain();
	oscillator.type = type;
	oscillator.frequency.setValueAtTime(frequency, start);
	if (glide_to) oscillator.frequency.exponentialRampToValueAtTime(glide_to, start + length);
	envelope.gain.setValueAtTime(0, start);
	envelope.gain.linearRampToValueAtTime(level, start + (ghost ? 0.02 : 0.008));
	envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
	oscillator.connect(envelope).connect(ghost ? haunt : out);
	if (ghost) {
		const waver = a.createOscillator();
		const depth = a.createGain();
		waver.frequency.value = 6;
		depth.gain.value = 5;
		waver.connect(depth).connect(oscillator.detune);
		waver.start(start);
		waver.stop(start + length + 0.02);
	}
	oscillator.start(start);
	oscillator.stop(start + length + 0.02);
}

const c5 = 523.25, e5 = 659.25, g5 = 783.99, a5 = 880, c6 = 1046.5, e6 = 1318.5;

export const sounds = {
	/** Placing a word, choosing one to pair: barely there. */
	tap: () => note(1400, 0, 0.05, { level: 0.35, glide_to: 1100 }),
	/** A right answer: two notes going up. */
	right: () => (note(e5, 0, 0.16, { level: 0.8 }), note(a5, 0.08, 0.26, { level: 0.8 })),
	/** A pair matched: one bright note. */
	pair: () => note(g5, 0, 0.18, { level: 0.6 }),
	/** Not quite: one low, soft note sinking a little. */
	wrong: () => note(220, 0, 0.32, { type: 'triangle', level: 0.9, glide_to: 185 }),
	/** A lesson, practice or passed checkpoint: a little chord going up. */
	done: () => [c5, e5, g5, c6, e6].forEach((f, i) => note(f, i * 0.075, 0.5 + i * 0.06, { level: 0.55 })),
	/** A checkpoint not passed yet: two calm notes, settling. */
	nearly: () => (note(g5, 0, 0.22, { level: 0.5 }), note(e5, 0.12, 0.36, { level: 0.5 })),
	/** Ticked done. */
	tick: () => note(a5, 0, 0.2, { level: 0.6 }),
	/** Unticked: a small step down. */
	untick: () => note(900, 0, 0.07, { level: 0.3, glide_to: 700 }),
	/** The last open task of the day done. */
	all_done: () => (note(e5, 0, 0.18, { level: 0.75 }), note(a5, 0.09, 0.22, { level: 0.75 }), note(e6, 0.18, 0.4, { level: 0.5 })),
	/** A hold button filled to the end: one low, soft note. */
	hold: () => note(196, 0, 0.3, { level: 0.9 }),
	/** The wisp bumping into your pointer: one tiny squeak. */
	boop: () => note(c6, 0, 0.08, { level: 0.3, glide_to: 1400, ghost: true }),
	/**
	 * The wisp teleporting: a quick shimmering sweep up as it winks out (two voices a hair
	 * apart, so it wobbles), then a little sparkle tumbling down as it pops up elsewhere.
	 */
	teleport: () => {
		note(320, 0, 0.16, { level: 0.45, glide_to: 2600, ghost: true });
		note(336, 0, 0.16, { type: 'triangle', level: 0.3, glide_to: 2750, ghost: true });
		note(2400, 0.26, 0.14, { level: 0.25, glide_to: 1500, ghost: true });
		note(1760, 0.32, 0.12, { level: 0.22, glide_to: 1200, ghost: true });
		note(c6, 0.38, 0.22, { level: 0.3, ghost: true });
	},
	/** The wisp coming over to talk: two soft notes rising, like a `hm?` */
	talk_open: () => (note(e5, 0, 0.08, { level: 0.3, ghost: true }), note(a5, 0.06, 0.12, { level: 0.3, ghost: true })),
	/** And off again: the same two, falling. */
	talk_close: () => (note(a5, 0, 0.08, { level: 0.24, ghost: true }), note(e5, 0.05, 0.1, { level: 0.24, ghost: true })),
	/** The wisp talking: one tiny blip of babble, a different pitch each time, tipping up or down. */
	chatter: () => {
		const pitch = 620 + Math.random() * 760;
		note(pitch, 0, 0.06, { type: 'triangle', level: 0.26, glide_to: pitch * (Math.random() < 0.5 ? 1.25 : 0.82), ghost: true });
	},
	/** Undo: a quick sweep down. */
	undo: () => note(880, 0, 0.16, { level: 0.4, glide_to: 440 })
};
