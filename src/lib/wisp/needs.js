// What the wisp wants, moment to moment: a few needs that rise and fall on their own and
// with what happens, so what it does next comes from how it is, not from a dice roll.
//   energy     up in the day and with its glow, down at night and as it plays; low, it
//              rests, and with you gone quiet a while, it dozes off
//   curiosity  grows while nothing's new; exploring and looking things over satisfy it
//   longing    grows while you're away or busy elsewhere; time together eases it, and
//              while it's high it comes to you sooner and stays longer
//   joy        a lift from things getting done and right answers, fading slowly; high, it
//              sings to itself and plays more
// Each 0–1. Not saved: it wakes up a little curious, missing you a little.

const clamp = (value) => Math.min(1, Math.max(0, value));

/** How awake a time of day leaves it: lively in the day, drowsy late, sleepy at night. */
export function daylight(hour) {
	if (hour >= 8 && hour < 21) return 1;
	if (hour >= 21 && hour < 23) return 0.6;
	if (hour >= 6 && hour < 8) return 0.6;
	return 0.25;
}

export class WispNeeds {
	energy = 0.8;
	curiosity = 0.4;
	longing = 0.3;
	joy = 0.3;

	/**
	 * @param {number} dt
	 * @param {{ hour: number, glow: number, company: number, active: boolean }} now
	 *   company: seconds spent with you this frame; active: off doing something lively
	 */
	step(dt, { hour, glow, company, active }) {
		// Energy settles toward what the hour and its glow allow, and playing tires it.
		const rested = daylight(hour) * (0.35 + glow * 0.65);
		this.energy = clamp(this.energy + (rested - this.energy) * dt / 90 - (active ? dt / 400 : 0));
		this.curiosity = clamp(this.curiosity + dt / 70);
		this.longing = clamp(this.longing + (company > 0 ? -company / 25 : dt / 300));
		this.joy = clamp(this.joy - dt / 120);
	}

	/** It just looked something over. */
	explored() {
		this.curiosity *= 0.35;
	}

	/** Something got done (a task, a lesson): `amount` of joy. */
	cheered(amount) {
		this.joy = clamp(this.joy + amount);
		this.energy = clamp(this.energy + amount * 0.3);
	}

	/** You're back after `seconds` away: missed you. */
	missed(seconds) {
		this.longing = clamp(this.longing + Math.min(0.6, seconds / 1800));
	}

	/** A while asleep: rested. */
	slept(dt) {
		this.energy = clamp(this.energy + dt / 100);
	}

	/**
	 * How keen it is on something, as a speed for counting down to it (1: as usual).
	 * @param {'explore' | 'vibe' | 'teleport' | 'hide' | 'knock' | 'lead'} what
	 */
	keen(what) {
		switch (what) {
			case 'explore':
				return 0.4 + this.curiosity * 1.6;
			case 'vibe':
				return 0.3 + this.joy * 2.2;
			case 'teleport':
				return 0.2 + this.energy * 1.3;
			case 'hide':
				return 0.3 + this.energy * 0.8 + this.joy * 0.6;
			case 'knock':
				return 0.4 + this.longing * 1.6;
			case 'lead':
				return 0.6 + this.longing * 0.8;
		}
	}
}
