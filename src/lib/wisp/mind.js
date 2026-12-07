// What the wisp does, moment to moment. Each frame it looks at what's around it (the
// senses) and picks where to go, how fast, which mood it's in, what to look at, and now
// and then a sign to show.
//
//   wander   drifts from place to place, now and then looking over at you (stopping to,
//            or just turning its eyes as it goes)
//   rest     tired: sinks toward the bottom and barely moves
//   twirl    you're going round in circles with your pointer: it plays along, chasing it
//            round the same circle
//   vibe     stops and bobs its head side to side to a beat only it hears, eyes swaying
//   survey   stops, glances from one thing to another, then settles on one of them
//   explore  goes to something on the page and looks it over, sometimes puzzled by it;
//            now and then it pours its colour into it for a moment and draws it back, or
//            gives it a playful bump or two
//   cling    you came close slowly: it stays by your pointer, circling it
//   knock    your pointer sat still: it backs off, then dashes and bumps into it
//   flee     you rushed at it: it darts away (catch it, and it's play)
//   lead     something is undone and you've gone quiet: it waits by it, wondering, and
//            when you come near it drifts toward you and back, as if to show the way
//   joy      something got done: it rushes over and circles it
//   teleport squeezes its eyes shut hard, shivers, winks out, and pops up somewhere else
//            (now and then on its own, or to get to something far away)
//   hide     slips behind a button or a task and stays there, peeking out at you now and
//            then; point at where it's hiding and it's found (and off it darts, playing)
//   talk     you're talking with it: it comes over and stays, facing you, while it answers
//   welcome  you're back after a while away: it rushes over, gladder the longer you were gone
//   sleep    worn out (late at night, or after a lot of play) and you've gone quiet: it
//            dozes off where it is, eyes shut, sinking slowly; it wakes with a start when
//            you come near or get going again
//
// What it picks comes from how it is (./needs.js): curious, it explores sooner; missing
// you, it comes over sooner and bumps you more; happy, it sings and hides; tired, it
// rests and sleeps. While you type, it glances over at what you're writing now and then.
//
// On top of whatever it's doing, it feels things for a moment: a right answer in a lesson
// (a hop, eyes ^ ^), a wrong one (it droops and looks down).
//
// While you're in a lesson it keeps out of it, so it doesn't get in your way; it only
// comes in if you bring it, clinging to your pointer.

/**
 * @typedef {import('./pointer.js').Spot} Spot
 * @typedef {{ x: number, y: number, width: number, height: number, left: number }} Place
 * @typedef {{ x: number, y: number, vx: number, vy: number, speed: number, present: boolean }} Pointer
 * @typedef {{ pointer: Pointer, width: number, height: number, glow: number, ease: number,
 *   lead: Spot | null, idle_for: number, still_for: number, busy: number, swirl: number,
 *   quiet: { left: number, top: number, right: number, bottom: number } | null,
 *   hour: number, typing: { x: number, y: number } | null,
 *   find_spots: (count: number) => Spot[], find_cover: (near: { x: number, y: number } | null) => Spot | null,
 *   locate: (spot: Spot) => Place | null }} Senses
 * @typedef {{ target: { x: number, y: number }, top_speed: number, sway: number, mood: string,
 *   looking: boolean, look_at: { x: number, y: number } | null, company: number, caught: boolean,
 *   emote: string | null, knock: { x: number, y: number, dx: number, dy: number } | null,
 *   direct: boolean, squint: number, presence: number, jump_to: { x: number, y: number } | null,
 *   tilt: number, content: number, asleep: number, cover: Spot | null,
 *   infuse: { element: Element, amount: number, taking: boolean } | null,
 *   bump: { element: Element, x: number, y: number, dx: number, dy: number } | null,
 *   nudge: { x: number, y: number } | null, blink: boolean }} Intent
 *   nudge: a push to its speed, once (a hop); blink: blink now
 */

import { WispNeeds } from './needs.js';

/** How long each passing feeling lasts, seconds. */
const feelings = { right: 0.9, wrong: 1.5 };

/** States it can feel something in (the rest are busy with something of their own). */
const can_feel = ['wander', 'rest', 'survey', 'explore', 'vibe', 'hide', 'lead', 'cling'];

const random_between = (a, b) => a + Math.random() * (b - a);
/** Eased 0…1: slow at both ends. @param {number} u */
const smooth = (u) => u * u * (3 - 2 * u);
/** 0…1 to 0…1, slow at the end and a little past 1 before it gets there. @param {number} u */
const swell_back = (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;

/**
 * Somewhere on screen well away from where it is now (a teleport that lands next door
 * looks like a glitch): the farthest of a few random picks, or the first that's far enough.
 */
function far_from(self, { width, height }) {
	const enough = Math.max(260, Math.hypot(width, height) * 0.35);
	let best = { x: width / 2, y: height / 2 };
	let best_distance = -1;
	for (let tries = 0; tries < 12; tries++) {
		const to = { x: random_between(80, width - 80), y: random_between(90, height - 80) };
		const distance = Math.hypot(to.x - self.x, to.y - self.y);
		if (distance >= enough) return to;
		if (distance > best_distance) {
			best = to;
			best_distance = distance;
		}
	}
	return best;
}

/**
 * The point, or if it's inside the quiet box (with a margin), the nearest place just
 * outside it that's still on screen.
 */
function keep_out(point, box, { width, height }) {
	const margin = 44;
	const left = box.left - margin;
	const right = box.right + margin;
	const top = box.top - margin;
	const bottom = box.bottom + margin;
	if (point.x < left || point.x > right || point.y < top || point.y > bottom) return point;
	const ways = [
		{ x: left, y: point.y, cost: point.x - left, fits: left > 24 },
		{ x: right, y: point.y, cost: right - point.x, fits: right < width - 24 },
		{ x: point.x, y: top, cost: point.y - top, fits: top > 24 },
		{
			x: point.x,
			y: bottom,
			cost: bottom - point.y,
			fits: bottom < height - 24
		}
	].filter((way) => way.fits);
	if (!ways.length) return point;
	ways.sort((a, b) => a.cost - b.cost);
	return { x: ways[0].x, y: ways[0].y };
}

export class WispMind {
	state = 'wander';
	needs = new WispNeeds();
	/** a glance over at what you're typing: when the next comes, how long it lasts */
	#typing_wait = random_between(2, 4);
	#typing_look = 0;
	/** how long it's been asleep, and where it nodded off */
	#slept_for = 0;
	/** @type {{ x: number, y: number }} */
	#sleep_at = { x: 0, y: 0 };
	#timer = 0;
	#wander_target = { x: 200, y: 200 };
	#orbit = Math.random() * Math.PI * 2;
	#close_for = 0;
	#far_for = 0;
	#cling_for = 0;
	#catch_cooldown = 0;
	#playful_for = 0;
	#lead_wait = random_between(20, 40);
	#explore_wait = random_between(6, 14);
	#knock_wait = random_between(20, 40);
	#joy_at = { x: 0, y: 0 };
	#lead_swing = 0;
	/** @type {Spot | null} */
	#spot = null;
	#knock_phase = 'back';
	/** @type {{ x: number, y: number }} */
	#knock_from = { x: 0, y: 0 };
	/** @type {string | null} a sign to show on the next think */
	#emote = null;
	#teleport_wait = random_between(40, 80);
	#teleport_t = 0;
	/** @type {{ x: number, y: number }} */
	#teleport_to = { x: 0, y: 0 };
	#jumped = false;
	/** What it does once it's there: back to wandering, or on with exploring. */
	#after_teleport = 'wander';
	/** @type {Spot[]} what it glances between before choosing */
	#candidates = [];
	#glance = 0;
	#glance_in = 0;
	#squeeze = 0.8;
	/** more hops to make before it settles, when it's in a hopping mood */
	#hops_left = 0;
	/** more bumps to give in a row */
	#hits_left = 0;
	#hide_wait = random_between(30, 70);
	/** counts down to the next peek out; below 0 it's peeking */
	#peek_in = 0;
	#peek_side = 1;
	/** 0.5 while you're going round, draining once you stop */
	#swirl_for = 0;
	#turned = 0;
	/** @type {{ x: number, y: number } | null} the middle of the circle you're drawing */
	#twirl_center = null;
	#twirl_radius = 80;
	#twirl_dir = 1;
	#vibe_wait = random_between(25, 60);
	#vibe_t = 0;
	/** beats per second of the song in its head */
	#vibe_tempo = 1;
	/** @type {{ x: number, y: number }} */
	#vibe_at = { x: 0, y: 0 };
	/** @type {'right' | 'wrong' | null} what it's feeling for a moment, for how long, and whether it just began */
	#feeling = null;
	#feel_t = 0;
	#feel_new = false;
	/** @type {{ x: number, y: number }} where it talks with you, and how long it's been */
	#talk_at = { x: 0, y: 0 };
	#talk_t = 0;
	/** working out what to say (it looks up, pondering) */
	thinking = false;
	#welcome_strength = 0;
	/** a look over at you: when the next comes, how long it lasts, and where it stopped for it (null: it keeps going) */
	#look_wait = random_between(5, 12);
	#look_for = 0;
	/** @type {{ x: number, y: number } | null} */
	#look_stops = null;
	/** whether this look is one where it colours the thing in, and how far along that is */
	#infusing = false;
	#infuse_t = 0;
	/** whether this look is a playful one: bumps it (once there), from which side, how many more */
	#bumping = false;
	#bumping_now = false;
	#bump_t = 0;
	#bump_side = 1;
	#bumps_left = 0;

	/** Something got done at (x, y): it goes there. */
	rejoice(x, y, strength = 0.3) {
		this.needs.cheered(strength);
		if (this.state === 'talk') return;
		this.#joy_at = { x, y };
		this.#enter('joy', 1.8, '♪');
	}

	/** A right answer in the lesson: a happy hop. */
	cheer() {
		this.needs.cheered(0.08);
		this.#feel('right');
	}

	/** A wrong one: it droops with you. */
	sigh() {
		this.#feel('wrong');
	}

	/** It comes over to `spot` to talk with you, and stays there till `stop_talking`. */
	talk(spot, self = null) {
		this.#talk_at = spot;
		if (this.state === 'talk' || (this.state === 'teleport' && this.#after_teleport === 'talk')) return;
		this.#talk_t = 0;
		// Far off: it doesn't fly over, it pops over, quickly.
		if (self && Math.hypot(spot.x - self.x, spot.y - self.y) > 140) {
			this.#hops_left = 0;
			this.#start_teleport(spot, 'talk', 0.25);
			return;
		}
		this.#enter('talk', 0, '?');
	}

	/** Done talking: off it goes again. */
	stop_talking() {
		if (this.state === 'teleport' && this.#after_teleport === 'talk') this.#after_teleport = 'wander';
		if (this.state !== 'talk') return;
		this.thinking = false;
		this.#enter('wander');
	}

	/** You're back after `away` seconds somewhere else. */
	welcome(away) {
		this.needs.missed(away);
		if (this.state === 'teleport' || this.state === 'talk' || away < 120) return;
		// Gladder the longer it's been, up to about an hour.
		this.#welcome_strength = Math.min(1, away / 3600);
		this.#enter('welcome', 2 + this.#welcome_strength * 2.5, '♥');
	}

	#feel(kind) {
		this.#feeling = kind;
		this.#feel_t = 0;
		this.#feel_new = true;
	}

	#enter(state, seconds = 0, emote = null) {
		this.state = state;
		this.#timer = seconds;
		if (emote) this.#emote = emote;
	}

	#pick_wander(senses, low = false) {
		const top = low ? senses.height * 0.7 : 60;
		// A few tries for somewhere outside the quiet place (and, while you're busy, away from
		// your pointer); failing that, its edge will do.
		const { pointer } = senses;
		for (let tries = 0; tries < 8; tries++) {
			const to = {
				x: random_between(60, senses.width - 60),
				y: random_between(top, senses.height - 50)
			};
			this.#wander_target = to;
			const quiet_ok = !senses.quiet || keep_out(to, senses.quiet, senses) === to;
			const clear_ok = senses.busy <= 0.35 || !pointer.present || Math.hypot(to.x - pointer.x, to.y - pointer.y) > 280;
			if (quiet_ok && clear_ok) break;
		}
		this.#timer = random_between(4, 9);
	}

	#back_to_wander(senses) {
		this.#spot = null;
		this.#enter('wander');
		this.#pick_wander(senses);
	}

	/** @param {number} dt @param {{ x: number, y: number }} self @param {Senses} senses @returns {Intent} */
	think(dt, self, senses) {
		const { pointer, ease } = senses;
		const { energy, longing } = this.needs;
		const tired = energy < 0.3;
		const to_pointer = Math.hypot(pointer.x - self.x, pointer.y - self.y);
		// How quickly you're coming at it (px/s, toward it is positive).
		const approach = pointer.present && to_pointer > 0 ? (pointer.vx * (self.x - pointer.x) + pointer.vy * (self.y - pointer.y)) / to_pointer : 0;
		// Missing you, it comes to you from farther and sooner.
		const cling_reach = 110 + 90 * ease + 60 * longing;
		const warm_to_you = 0.9 - ease * 0.6 - longing * 0.25;
		const lively = 0.4 + energy * 0.6;
		this.#timer -= dt;
		this.#catch_cooldown -= dt;
		this.#playful_for -= dt;
		this.#lead_wait -= dt * this.needs.keen('lead');
		this.#explore_wait -= dt * this.needs.keen('explore');
		this.#knock_wait -= dt * this.needs.keen('knock');
		this.#teleport_wait -= dt * this.needs.keen('teleport');
		this.#vibe_wait -= dt * this.needs.keen('vibe');
		this.#hide_wait -= dt * this.needs.keen('hide');

		// Close and slow: the start of clinging.
		if (pointer.present && to_pointer < cling_reach && pointer.speed < 420) this.#close_for += dt;
		else this.#close_for = 0;

		// How far round you've gone, one way, without stopping (radians). A curve or a
		// half-circle doesn't add up to much; going round and round does.
		const circling = pointer.present && Math.abs(senses.swirl) > 2.5 && pointer.speed > 180;
		if (circling) {
			if (Math.sign(senses.swirl) !== Math.sign(this.#turned)) this.#turned = 0;
			this.#turned += senses.swirl * dt;
			this.#swirl_for = 0.5;
		} else {
			this.#turned *= Math.max(0, 1 - dt * 3);
			this.#swirl_for = Math.max(0, this.#swirl_for - dt);
		}
		// Already by your side, and you go round it a couple of times: a game! It joins in.
		if (this.state === 'cling' && Math.abs(this.#turned) > Math.PI * 2 * 1.75) {
			this.#twirl_center = null;
			this.#enter('twirl', 0, '♪');
		}

		// Rushed at: away it goes, from anything but joy and its own knock and teleport (and
		// not while you're playing round in circles).
		if (!['joy', 'flee', 'knock', 'teleport', 'twirl', 'welcome', 'talk'].includes(this.state) && this.#swirl_for < 0.2 && pointer.present && to_pointer < 220 && approach > 750) {
			this.#enter('flee', 1.4, ease > 0.15 ? null : '!');
		}

		/** @type {Intent} */
		const intent = {
			target: this.#wander_target,
			top_speed: 60 * lively,
			sway: 14,
			mood: tired ? 'faint' : 'calm',
			looking: false,
			look_at: null,
			company: 0,
			caught: false,
			emote: null,
			knock: null,
			direct: false,
			squint: 0,
			presence: 1,
			jump_to: null,
			tilt: 0,
			content: 0,
			asleep: 0,
			cover: null,
			infuse: null,
			bump: null,
			nudge: null,
			blink: false
		};

		// Its pointer sat still a while, near enough: a bump, now and then, once it knows you.
		// Never during a lesson.
		const may_knock = !senses.quiet && pointer.present && senses.still_for > 2.5 && to_pointer > 90 && to_pointer < 520 && !tired && ease > 0.05 && this.#knock_wait <= 0;

		switch (this.state) {
			case 'wander':
			case 'rest': {
				// Tired: it rests (a little rested, back it comes).
				const low = this.state === 'rest' ? energy < 0.38 : tired;
				if (this.state === 'wander' && low) this.#enter('rest', 0, '…');
				if (this.state === 'rest' && !low) this.#enter('wander');
				// You're busy: it tries not to be a bother. It drifts slowly, keeps clear of
				// your pointer, doesn't stare, and saves its tricks for later.
				const busy = senses.busy > 0.35;
				// Resting, with you gone quiet a while: it nods off.
				if (this.state === 'rest' && !busy && !senses.quiet && senses.idle_for > 25 && !(pointer.present && to_pointer < 200)) {
					this.#slept_for = 0;
					this.#sleep_at = { x: self.x, y: Math.max(self.y, senses.height * 0.6) };
					this.#enter('sleep', 0, 'z');
					break;
				}
				// While you type, a glance over at what you're writing now and then.
				if (busy && senses.typing) {
					this.#typing_wait -= dt;
					if (this.#typing_wait <= 0) {
						this.#typing_wait = random_between(4, 7);
						this.#typing_look = 0.8;
					}
				}
				if (this.#typing_look > 0) {
					this.#typing_look -= dt;
					if (senses.typing) {
						intent.looking = true;
						intent.look_at = senses.typing;
					}
				}
				const in_your_way = busy && pointer.present && Math.hypot(this.#wander_target.x - pointer.x, this.#wander_target.y - pointer.y) < 240;
				if (this.#timer <= 0 || in_your_way || Math.hypot(this.#wander_target.x - self.x, this.#wander_target.y - self.y) < 30) this.#pick_wander(senses, low);
				intent.top_speed = low ? 22 : (busy ? 35 : 55) * lively;
				intent.sway = low || busy ? 6 : 14;
				if (!busy && pointer.present && to_pointer < 170) {
					intent.mood = 'curious';
					intent.looking = to_pointer < 140;
				}
				// Now and then it looks over at you: sometimes it stops to, sometimes it just
				// turns its eyes your way as it goes.
				this.#look_wait -= dt;
				if (this.#look_wait <= 0 && this.#look_for <= 0) {
					this.#look_wait = random_between(8, 20);
					if (!busy && !low && pointer.present && to_pointer > 140 && to_pointer < 1100) {
						this.#look_for = random_between(1, 2.4);
						this.#look_stops = Math.random() < 0.4 ? { x: self.x, y: self.y } : null;
					}
				}
				if (this.#look_for > 0) {
					this.#look_for -= dt;
					intent.looking = true;
					if (this.#look_stops) {
						intent.target = this.#look_stops;
						intent.top_speed = 30;
						intent.sway = 3;
					}
					if (busy || !pointer.present) this.#look_for = 0;
				}

				// It warms to you sooner once it knows you.
				if (this.#close_for > warm_to_you) this.#enter('cling');
				else if (busy || this.#look_for > 0) break;
				else if (senses.lead && !low && (senses.idle_for > 12 || this.#lead_wait <= 0)) {
					this.#spot = senses.lead;
					this.#enter('lead', 10, '?');
				} else if (may_knock) this.#start_knock(self, pointer);
				else if (!low && this.#vibe_wait <= 0 && !(pointer.present && to_pointer < 200)) {
					this.#vibe_wait = random_between(40, 90);
					this.#vibe_t = 0;
					this.#vibe_tempo = random_between(0.8, 1.15);
					this.#vibe_at = { x: self.x, y: self.y };
					this.#enter('vibe', random_between(4, 8), '♪');
				} else if (!low && this.#hide_wait <= 0) {
					this.#hide_wait = random_between(45, 100);
					const cover = senses.find_cover(self);
					if (cover) this.#start_hide(cover, random_between(6, 12));
				} else if (!low && this.#teleport_wait <= 0) {
					// Now and then it gets carried away and hops a few times in a row.
					this.#hops_left = Math.random() < 0.35 ? 1 + Math.floor(Math.random() * 3) : 0;
					this.#start_teleport(far_from(self, senses), 'wander');
				} else if (!low && this.#explore_wait <= 0) {
					this.#explore_wait = random_between(10, 22);
					this.#candidates = senses.find_spots(random_between(2, 4) | 0);
					if (this.#candidates.length) {
						this.#glance = -1;
						this.#glance_in = 0.35;
						this.needs.explored();
						this.#enter('survey', random_between(1, 1.6));
					}
				}
				break;
			}

			case 'sleep': {
				// Eyes shut, sinking a little, breathing slowly; a 'z' now and then.
				this.#slept_for += dt;
				this.needs.slept(dt);
				const breath = Math.sin(this.#slept_for * 1.3);
				intent.target = { x: this.#sleep_at.x + Math.sin(this.#slept_for * 0.4) * 6, y: this.#sleep_at.y + breath * 4 + Math.min(20, this.#slept_for * 0.5) };
				intent.top_speed = 14;
				intent.sway = 2;
				intent.mood = 'faint';
				intent.looking = true;
				intent.look_at = { x: self.x, y: self.y + 40 };
				intent.asleep = 1;
				intent.presence = 0.9 + breath * 0.04;
				if (Math.random() < dt * 0.18) this.#emote = 'z';
				// You come near, get going again, or it's slept enough: it wakes with a start.
				const stirred = (pointer.present && to_pointer < 150) || senses.busy > 0.35 || senses.idle_for < 0.5 || !!senses.quiet;
				if (stirred || this.needs.energy > 0.7) {
					intent.blink = true;
					// Just up: a moment to come round before any tricks.
					this.#teleport_wait = Math.max(this.#teleport_wait, 20);
					this.#vibe_wait = Math.max(this.#vibe_wait, 15);
					this.#back_to_wander(senses);
					this.#emote = stirred ? '!' : null;
				}
				break;
			}

			case 'twirl': {
				// Round the same circle as your pointer, the same way, a little behind it, as
				// if chasing it.
				const swirl = senses.swirl;
				if (Math.abs(swirl) > 1.5 && pointer.speed > 120) {
					this.#twirl_dir = Math.sign(swirl);
					const radius = Math.min(260, Math.max(35, pointer.speed / Math.abs(swirl)));
					// The middle sits off to the side your pointer is turning toward.
					const side_x = (-pointer.vy / pointer.speed) * this.#twirl_dir;
					const side_y = (pointer.vx / pointer.speed) * this.#twirl_dir;
					const center = {
						x: pointer.x + side_x * radius,
						y: pointer.y + side_y * radius
					};
					const settle = Math.min(1, dt * 4);
					if (!this.#twirl_center) this.#twirl_center = center;
					this.#twirl_center.x += (center.x - this.#twirl_center.x) * settle;
					this.#twirl_center.y += (center.y - this.#twirl_center.y) * settle;
					this.#twirl_radius += (radius - this.#twirl_radius) * settle;
				}
				const center = this.#twirl_center ?? { x: pointer.x, y: pointer.y };
				const pointer_angle = Math.atan2(pointer.y - center.y, pointer.x - center.x);
				const chase = pointer_angle - this.#twirl_dir * 0.85;
				intent.target = {
					x: center.x + Math.cos(chase) * this.#twirl_radius,
					y: center.y + Math.sin(chase) * this.#twirl_radius
				};
				intent.top_speed = 300 + pointer.speed * 1.2;
				intent.sway = 0;
				intent.direct = true;
				intent.mood = 'playful';
				intent.looking = true;
				intent.company = dt;
				this.#playful_for = 4;
				if (Math.random() < dt * 0.35) this.#emote = '♪';
				// You stopped going round: it stays by you, still playful for a bit.
				// You pulled away (got far from it, or dashed off): the game's over, it lets you
				// go and drifts off on its own.
				const pulled_away = !pointer.present || to_pointer > 220 || (this.#swirl_for <= 0.3 && pointer.speed > 450);
				if (pulled_away) {
					this.#turned = 0;
					this.#swirl_for = 0;
					this.#back_to_wander(senses);
				} else if (this.#swirl_for <= 0) {
					// You just stopped: it stays by you, fond.
					this.#turned = 0;
					this.#enter('cling', 0, '♥');
				}
				break;
			}

			case 'hide': {
				const place = this.#spot ? senses.locate(this.#spot) : null;
				if (!place || this.#timer <= 0) {
					this.#back_to_wander(senses);
					break;
				}
				intent.cover = this.#spot;
				const over_it = pointer.present && Math.abs(pointer.x - place.x) < place.width / 2 + 6 && Math.abs(pointer.y - place.y) < place.height / 2 + 6;
				const behind = Math.abs(self.x - place.x) < place.width / 2 && Math.abs(self.y - place.y) < place.height / 2;
				// Found! Out it darts, and the game goes on.
				if (over_it && behind) {
					this.#playful_for = 5;
					this.#enter('flee', 1.2, '!');
					break;
				}
				this.#peek_in -= dt;
				if (this.#peek_in < -1.3) {
					this.#peek_in = random_between(2.5, 4.5);
					this.#peek_side = pointer.x < place.x ? -1 : 1;
				}
				const peeking = this.#peek_in < 0;
				// Tucked in the middle; peeking, just its edge out the side you're on.
				const inset = Math.min(place.width / 2 - 8, place.height);
				intent.target = peeking ? { x: place.x + this.#peek_side * (place.width / 2 + 4), y: place.y } : { x: place.x - this.#peek_side * Math.max(0, inset - 20), y: place.y };
				intent.top_speed = peeking ? 120 : 240 * lively;
				intent.sway = 3;
				intent.mood = this.#playful_for > 0 ? 'playful' : 'shy';
				intent.looking = peeking;
				break;
			}

			case 'vibe': {
				// Eyes shut happily, head tipping to one shoulder and the other in time, with a
				// nod down on each beat, as if lost in headphones. It looks nowhere.
				this.#vibe_t += dt;
				const phase = this.#vibe_t * Math.PI * this.#vibe_tempo;
				const raw = Math.sin(phase);
				// Snappier than a sine: it lands on each side and holds a moment.
				const swing = Math.sign(raw) * Math.pow(Math.abs(raw), 0.55);
				const nod = Math.pow(Math.abs(Math.sin(phase)), 4);
				intent.target = {
					x: this.#vibe_at.x + swing * 4,
					y: this.#vibe_at.y + nod * 6
				};
				intent.top_speed = 90;
				intent.sway = 0;
				intent.direct = true;
				intent.mood = 'joyful';
				intent.looking = true;
				intent.look_at = { x: self.x, y: self.y };
				intent.content = 1;
				intent.tilt = swing * 0.42;
				if (Math.random() < dt * 0.3) this.#emote = '♪';
				if (this.#close_for > warm_to_you) this.#enter('cling', 0, '♪');
				else if (this.#timer <= 0) this.#back_to_wander(senses);
				break;
			}

			case 'survey': {
				// Stops where it is, looks about, from one thing to the next…
				intent.target = { x: self.x, y: self.y };
				intent.top_speed = 20;
				intent.sway = 5;
				intent.mood = 'curious';
				intent.looking = true;
				this.#glance_in -= dt;
				if (this.#glance_in <= 0) {
					this.#glance = (this.#glance + 1) % this.#candidates.length;
					this.#glance_in = random_between(0.35, 0.6);
				}
				const glanced = this.#glance >= 0 ? this.#candidates[this.#glance] : null;
				const seen = glanced ? senses.locate(glanced) : null;
				// Before the first glance, just off to one side and the other.
				intent.look_at = seen ? { x: seen.x, y: seen.y } : { x: self.x + Math.sin(this.#timer * 5) * 80, y: self.y - 20 };
				if (this.#close_for > warm_to_you) this.#enter('cling');
				else if (this.#timer <= 0) {
					// …and settles on the one it's looking at.
					const spot = glanced ?? this.#candidates[0];
					const place = senses.locate(spot);
					if (!place) {
						this.#back_to_wander(senses);
						break;
					}
					this.#spot = spot;
					const far = Math.hypot(place.x - self.x, place.y - self.y) > 450;
					// Somewhere far: sometimes it doesn't bother flying.
					if (far && this.#teleport_wait < 25 && Math.random() < 0.5) {
						this.#hops_left = 0;
						this.#start_teleport(
							{
								x: place.x + random_between(-40, 40),
								y: Math.max(40, place.y - place.height / 2 - 30)
							},
							'explore'
						);
					} else this.#start_explore(random_between(2, 3.2), spot.undone || Math.random() < 0.3 ? '?' : '!');
				}
				break;
			}

			case 'teleport': {
				// Squeeze (eyes shut hard, shivering) → wink out → gone → pop up there.
				// A hop in a chain is quicker: it's already got the knack.
				const squeeze = this.#squeeze;
				const fade = 0.3;
				const out = squeeze + fade;
				const gone = out + (squeeze < 0.5 ? 0.2 : 0.32);
				const swell = squeeze < 0.5 ? 0.42 : 0.55;
				const back = gone + swell;
				this.#teleport_t += dt;
				const t = this.#teleport_t;
				intent.target = { x: self.x, y: self.y };
				intent.top_speed = 0;
				intent.sway = 0;
				intent.direct = true;
				intent.mood = 'shy';
				intent.looking = t < out;
				intent.squint = t < squeeze ? Math.min(1, t / Math.min(0.18, squeeze * 0.5)) : t < out ? 1 : 0;
				// Every step eased, nothing linear: it draws in, slips away to a point, and comes
				// back swelling a touch past its size before it settles.
				intent.presence =
					t < squeeze ? 1 - smooth(t / squeeze) * 0.12
					: t < out ? 0.88 * (1 - smooth((t - squeeze) / fade))
					: t < gone ? 0
					: swell_back(Math.min(1, (t - gone) / swell));
				if (t >= out && !this.#jumped) {
					this.#jumped = true;
					intent.jump_to = this.#teleport_to;
				}
				if (t >= back && this.#hops_left > 0) {
					// And again, somewhere else, before it settles.
					this.#hops_left--;
					this.#start_teleport(far_from(self, senses), this.#after_teleport, 0.3);
				} else if (t >= back) {
					if (this.#after_teleport === 'talk') this.#enter('talk', 0, '?');
					else if (this.#after_teleport === 'explore' && this.#spot) this.#start_explore(random_between(1.6, 2.6), Math.random() < 0.5 ? '!' : '?');
					else this.#back_to_wander(senses);
				}
				break;
			}

			case 'explore': {
				const place = this.#spot ? senses.locate(this.#spot) : null;
				if (!place || this.#timer <= 0) {
					this.#back_to_wander(senses);
					break;
				}
				// Floats over to it, then hovers just above, drifting side to side as if
				// reading it, its eyes on it.
				const along = Math.sin(this.#timer * 0.9) * Math.min(place.width * 0.35, 80);
				intent.target = {
					x: place.x + along,
					y: Math.max(30, place.y - place.height / 2 - 30)
				};
				intent.top_speed = 260 * lively;
				intent.sway = 12;
				intent.mood = this.#spot?.undone ? 'longing' : 'curious';
				intent.looking = true;
				intent.look_at = { x: place.x, y: place.y };
				// Sometimes, once it's there, it pours some of its colour into it, lets it glow a
				// moment, and draws it back in.
				// Or it gives it a playful bump or two: winds up just above it, then dashes in.
				if (this.#bumping && Math.hypot(intent.target.x - self.x, intent.target.y - self.y) < 70) this.#bumping_now = true;
				if (this.#bumping_now) {
					this.#bump_t += dt;
					const box = { left: place.x - place.width / 2, right: place.x + place.width / 2, top: place.y - place.height / 2, bottom: place.y + place.height / 2 };
					intent.mood = 'playful';
					intent.sway = 0;
					intent.direct = true;
					if (this.#bump_t < 0.7) {
						// Wind up: back a little, off to one side, eyes on it.
						intent.target = { x: place.x + this.#bump_side * Math.min(place.width / 2, 60), y: box.top - 70 };
						intent.top_speed = 160;
					} else {
						intent.target = { x: place.x + this.#bump_side * Math.min(place.width / 4, 30), y: place.y };
						intent.top_speed = 800;
						const inside = self.x > box.left - 6 && self.x < box.right + 6 && self.y > box.top - 6 && self.y < box.bottom + 6;
						if (inside || this.#bump_t > 2.2) {
							const dx = intent.target.x - self.x;
							const dy = intent.target.y - self.y;
							const length = Math.hypot(dx, dy) || 1;
							if (inside) intent.bump = { element: this.#spot.element, x: self.x, y: self.y, dx: dx / length, dy: dy / length };
							if (this.#bumps_left > 0) {
								// Again, from the other side.
								this.#bumps_left--;
								this.#bump_t = 0;
								this.#bump_side *= -1;
							} else {
								this.#playful_for = 4;
								this.#back_to_wander(senses);
								this.#emote = Math.random() < 0.5 ? '♪' : null;
							}
						}
					}
					break;
				}
				if (this.#infusing && Math.hypot(intent.target.x - self.x, intent.target.y - self.y) < 70) this.#infuse_t += dt;
				if (this.#infuse_t > 0 && this.#spot) {
					const t = this.#infuse_t;
					const pour = 1.2;
					const hold = pour + 1.6;
					const back = hold + 0.9;
					const amount = t < pour ? t / pour : t < hold ? 1 : Math.max(0, 1 - (t - hold) / (back - hold));
					intent.infuse = { element: this.#spot.element, amount, taking: t >= hold };
					intent.top_speed *= 0.4;
					// Pouring, it squeezes its eyes shut with the effort and gives a little of
					// itself; taking it back, it's pleased.
					if (t < hold) {
						intent.presence = 1 - amount * 0.12;
						intent.squint = t < pour ? 1 : 0;
					} else {
						intent.content = 1;
						intent.mood = 'joyful';
					}
					if (t >= back) this.#back_to_wander(senses);
				}
				if (this.state !== 'explore') break;
				if (this.#close_for > 1.2) this.#enter('cling', 0, '!');
				else if (may_knock) this.#start_knock(self, pointer);
				break;
			}

			case 'cling': {
				this.#orbit += dt * (1.2 + pointer.speed * 0.004);
				this.#cling_for += dt;
				const radius = 30 + Math.sin(this.#orbit * 0.7) * 8;
				intent.target = {
					x: pointer.x + Math.cos(this.#orbit) * radius,
					y: pointer.y + Math.sin(this.#orbit) * radius * 0.8
				};
				intent.top_speed = 260 + pointer.speed * 0.8;
				intent.sway = 6;
				intent.mood = this.#playful_for > 0 ? 'playful' : 'curious';
				intent.looking = true;
				intent.company = dt;
				// A long while together, and it shows it's fond of you.
				if (this.#cling_for > 8 && ease > 0.3) {
					this.#emote = '♥';
					this.#cling_for = -12;
				}
				this.#far_for = !pointer.present || to_pointer > 200 ? this.#far_for + dt : 0;
				if (this.#far_for > 1.2) {
					this.#far_for = 0;
					this.#cling_for = 0;
					this.#back_to_wander(senses);
				} else if (may_knock && senses.still_for > 4) this.#start_knock(self, pointer);
				break;
			}

			case 'knock': {
				intent.mood = 'playful';
				intent.looking = true;
				intent.sway = 0;
				intent.direct = true;
				// It moved off: never mind.
				if (!pointer.present || pointer.speed > 260 || this.#timer <= 0) {
					this.#back_to_wander(senses);
					break;
				}
				const dx = pointer.x - this.#knock_from.x;
				const dy = pointer.y - this.#knock_from.y;
				const length = Math.hypot(dx, dy) || 1;
				if (this.#knock_phase === 'back') {
					// Backs off along the line, winding up.
					intent.target = {
						x: pointer.x - (dx / length) * (length + 70),
						y: pointer.y - (dy / length) * (length + 70)
					};
					intent.top_speed = 140;
					if (this.#timer < 1.4) this.#knock_phase = 'dash';
				} else {
					// Straight through where your pointer is.
					intent.target = {
						x: pointer.x + (dx / length) * 240,
						y: pointer.y + (dy / length) * 240
					};
					intent.top_speed = 950;
					if (to_pointer < 20) {
						intent.knock = {
							x: pointer.x,
							y: pointer.y,
							dx: dx / length,
							dy: dy / length
						};
						this.#playful_for = 5;
						this.#knock_wait = random_between(30, 60);
						if (this.#hits_left > 0) {
							// Again! Winding up from a slightly different side each time, quicker.
							this.#hits_left--;
							const angle = Math.atan2(-dy, -dx) + random_between(-0.7, 0.7);
							this.#knock_from = { x: pointer.x + Math.cos(angle) * 120, y: pointer.y + Math.sin(angle) * 120 };
							this.#knock_phase = 'back';
							this.#enter('knock', 1.4 + random_between(0.35, 0.6));
						} else this.#enter('cling', 0, '!');
					}
				}
				break;
			}

			case 'flee': {
				const away_x = self.x - pointer.x;
				const away_y = self.y - pointer.y;
				const length = Math.hypot(away_x, away_y) || 1;
				// Away, and a little to the side, so it curves.
				intent.target = {
					x: self.x + (away_x / length) * 220 - (away_y / length) * 80,
					y: self.y + (away_y / length) * 220 + (away_x / length) * 80
				};
				intent.top_speed = 520;
				intent.sway = 30;
				intent.mood = ease > 0.15 ? 'playful' : 'shy';
				if (to_pointer < 22 && this.#catch_cooldown <= 0) {
					intent.caught = true;
					this.#catch_cooldown = 3;
					this.#playful_for = 6;
					this.#enter('cling', 0, '♪');
				} else if (this.#timer <= 0) {
					// Got away: sometimes it ducks behind the nearest thing (not where you are).
					const cover = Math.random() < 0.45 ? senses.find_cover(self) : null;
					const place = cover ? senses.locate(cover) : null;
					const yours = place && Math.abs(pointer.x - place.x) < place.width / 2 + 30 && Math.abs(pointer.y - place.y) < place.height / 2 + 30;
					if (cover && place && !yours) this.#start_hide(cover, random_between(5, 10));
					else this.#back_to_wander(senses);
				}
				break;
			}

			case 'lead': {
				const place = this.#spot ? senses.locate(this.#spot) : null;
				if (!place || this.#timer <= 0 || !this.#spot?.element.hasAttribute('data-wisp-target')) {
					this.#lead_wait = random_between(45, 90);
					this.#back_to_wander(senses);
					break;
				}
				const spot = { x: Math.max(24, place.left - 22), y: place.y };
				intent.mood = 'longing';
				intent.sway = 10;
				intent.top_speed = 180;
				intent.target = spot;
				intent.looking = true;
				intent.look_at = { x: place.x, y: place.y };
				const pointer_to_spot = Math.hypot(pointer.x - place.x, pointer.y - place.y);
				if (pointer.present && to_pointer < 240 && pointer_to_spot > 90) {
					// Toward you, then back to it, again and again.
					this.#lead_swing += dt * 1.3;
					const reach = (Math.sin(this.#lead_swing) + 1) / 2;
					intent.target = {
						x: spot.x + (pointer.x - spot.x) * reach * 0.6,
						y: spot.y + (pointer.y - spot.y) * reach * 0.6
					};
					intent.look_at = reach > 0.5 ? null : intent.look_at;
					this.#timer = Math.max(this.#timer, 3);
				} else if (Math.random() < dt * 0.25) this.#emote = '?';
				break;
			}

			case 'joy': {
				this.#orbit += dt * 5;
				intent.target = {
					x: this.#joy_at.x + Math.cos(this.#orbit) * 26,
					y: this.#joy_at.y + Math.sin(this.#orbit) * 18
				};
				intent.top_speed = 600;
				intent.sway = 4;
				intent.mood = 'joyful';
				intent.looking = pointer.present && to_pointer < 200;
				if (this.#timer <= 0) {
					this.#lead_wait = random_between(30, 60);
					this.#back_to_wander(senses);
				}
				break;
			}

			case 'talk': {
				// Over to where it talks, quickly, then it hovers there facing you; working out what
				// to say, it glances up and about.
				this.#talk_t += dt;
				const far = Math.hypot(this.#talk_at.x - self.x, this.#talk_at.y - self.y);
				intent.target = this.#talk_at;
				intent.top_speed = far > 40 ? 320 : 24;
				intent.sway = far > 40 ? 4 : 3;
				intent.direct = far > 120;
				intent.looking = true;
				intent.mood = this.thinking ? 'curious' : 'calm';
				intent.look_at = this.thinking
					? { x: self.x + Math.sin(this.#talk_t * 2.2) * 60, y: self.y - 70 }
					: pointer.present ? pointer : { x: self.x, y: self.y + 60 };
				break;
			}

			case 'welcome': {
				// To you (or the middle, till your pointer shows up), round and round, eyes shut
				// happily; wider and longer the longer you were gone.
				const strength = this.#welcome_strength;
				const at = pointer.present ? pointer : { x: senses.width / 2, y: senses.height / 2 };
				this.#orbit += dt * (4 + strength * 2);
				const radius = 34 + strength * 30;
				intent.target = { x: at.x + Math.cos(this.#orbit) * radius, y: at.y + Math.sin(this.#orbit) * radius * 0.8 };
				intent.top_speed = 520;
				intent.sway = 4;
				intent.mood = 'joyful';
				intent.looking = true;
				intent.content = this.#timer > 1 ? 1 : 0;
				intent.company = dt;
				if (Math.random() < dt * (0.4 + strength)) this.#emote = '♥';
				if (this.#timer <= 0) {
					if (pointer.present) this.#enter('cling');
					else this.#back_to_wander(senses);
				}
				break;
			}
		}

		// A passing feeling, over whatever it's doing.
		if (this.#feeling && !can_feel.includes(this.state)) this.#feeling = null;
		if (this.#feeling) {
			const kind = this.#feeling;
			this.#feel_t += dt;
			const fresh = this.#feel_new;
			this.#feel_new = false;
			if (kind === 'right') {
				intent.looking = true;
				intent.content = 1;
				intent.mood = 'joyful';
				if (fresh) intent.nudge = { x: 0, y: -240 };
			} else if (kind === 'wrong') {
				// Droops and looks down; dimmer and slower for a moment.
				intent.looking = true;
				intent.look_at = { x: self.x, y: self.y + 80 };
				intent.presence = Math.min(intent.presence, 0.85);
				intent.top_speed *= 0.3;
				intent.mood = 'shy';
				if (fresh) intent.nudge = { x: 0, y: 70 };
			}
			if (this.#feel_t >= feelings[kind]) this.#feeling = null;
		}

		// Out of the lesson's way, unless you brought it there (or it's celebrating).
		if (senses.quiet && !['cling', 'twirl', 'joy', 'teleport', 'welcome', 'talk'].includes(this.state)) {
			intent.target = keep_out(intent.target, senses.quiet, senses);
		}
		if (intent.jump_to && senses.quiet && this.#after_teleport !== 'talk') intent.jump_to = keep_out(intent.jump_to, senses.quiet, senses);

		const active = ['twirl', 'knock', 'flee', 'joy', 'welcome', 'teleport'].includes(this.state) || this.#bumping_now;
		this.needs.step(dt, { hour: senses.hour, glow: senses.glow, company: intent.company, active });

		intent.emote = this.#emote;
		this.#emote = null;
		return intent;
	}

	/** @param {{ x: number, y: number }} to @param {string} after @param {number} [squeeze] seconds of eyes shut first */
	#start_teleport(to, after, squeeze = 0.8) {
		this.#squeeze = squeeze;
		this.#teleport_to = to;
		this.#after_teleport = after;
		this.#teleport_t = 0;
		this.#jumped = false;
		this.#teleport_wait = random_between(45, 100);
		this.#enter('teleport');
	}

	/** Off to look at #spot; now and then to colour it in for a moment, too. */
	#start_explore(seconds, emote) {
		// Mostly it just looks; sometimes it colours it in; sometimes it plays with it.
		const roll = Math.random();
		this.#infusing = roll < 0.3;
		this.#bumping = !this.#infusing && roll < 0.5;
		this.#bumping_now = false;
		this.#infuse_t = 0;
		this.#bump_t = 0;
		this.#bump_side = Math.random() < 0.5 ? -1 : 1;
		this.#bumps_left = Math.random() < 0.4 ? 1 : 0;
		this.#enter('explore', this.#infusing ? seconds + 4.5 : this.#bumping ? seconds + 3 : seconds, emote);
	}

	/** @param {Spot} cover @param {number} seconds */
	#start_hide(cover, seconds) {
		this.#spot = cover;
		this.#peek_in = random_between(2, 3.5);
		this.#peek_side = Math.random() < 0.5 ? -1 : 1;
		this.#enter('hide', seconds);
	}

	#start_knock(self, pointer) {
		this.#knock_from = { x: self.x, y: self.y };
		this.#knock_phase = 'back';
		this.#knock_wait = random_between(15, 30);
		// Usually one bump; sometimes it can't stop at one.
		const roll = Math.random();
		this.#hits_left = roll < 0.55 ? 0 : roll < 0.85 ? 1 : 2;
		this.#enter('knock', 2.6);
	}
}
