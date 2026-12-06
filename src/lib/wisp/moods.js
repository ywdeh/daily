// The wisp's moods, each a colour (on a dark page and on a light one) and how lively it is.
//   faint     tired or asleep: a sleepy blue, sinking low and drifting slowly
//   calm      wandering, content
//   curious   you're close: it comes to look
//   playful   chased, caught, played with
//   shy       you rushed at it before it knew you
//   joyful    something just got done
//   longing   something is still undone: it waits by it

export const moods = {
	faint: { dark: [135, 180, 240], light: [60, 105, 190], pace: 0.35, flicker: 0.2 },
	calm: { dark: [120, 220, 215], light: [20, 150, 150], pace: 0.7, flicker: 0.25 },
	curious: { dark: [255, 236, 190], light: [205, 150, 40], pace: 0.9, flicker: 0.15 },
	playful: { dark: [255, 140, 210], light: [215, 60, 150], pace: 1.3, flicker: 0.35 },
	shy: { dark: [190, 170, 255], light: [120, 90, 220], pace: 1.2, flicker: 0.6 },
	joyful: { dark: [255, 205, 90], light: [225, 140, 0], pace: 1.4, flicker: 0.2 },
	longing: { dark: [150, 240, 150], light: [40, 160, 70], pace: 0.6, flicker: 0.3 }
};

/** Moves `current` (an [r, g, b]) a step toward `target`. */
export function blend_toward(current, target, amount) {
	for (let i = 0; i < 3; i++) current[i] += (target[i] - current[i]) * amount;
}
