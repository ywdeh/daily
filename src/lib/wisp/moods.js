// The wisp's moods, each a colour and how lively it is.
//   faint     tired or asleep: a sleepy blue, sinking low and drifting slowly
//   calm      wandering, content
//   curious   you're close: it comes to look
//   playful   chased, caught, played with
//   shy       you rushed at it before it knew you
//   joyful    something just got done
//   longing   something is still undone: it waits by it

export const moods = {
	faint: { color: [135, 180, 240], pace: 0.35, flicker: 0.2 },
	calm: { color: [120, 220, 215], pace: 0.7, flicker: 0.25 },
	curious: { color: [255, 236, 190], pace: 0.9, flicker: 0.15 },
	playful: { color: [255, 140, 210], pace: 1.3, flicker: 0.35 },
	shy: { color: [190, 170, 255], pace: 1.2, flicker: 0.6 },
	joyful: { color: [255, 205, 90], pace: 1.4, flicker: 0.2 },
	longing: { color: [150, 240, 150], pace: 0.6, flicker: 0.3 }
};

/** Moves `current` (an [r, g, b]) a step toward `target`. */
export function blend_toward(current, target, amount) {
	for (let i = 0; i < 3; i++) current[i] += (target[i] - current[i]) * amount;
}
