<script>
	// The wisp: lives over every page, on a canvas that never takes a click. The page's
	// accent wears its colour, so the whole site shifts with its mood.
	import { onMount } from 'svelte';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { WispBody } from './body.js';
	import { WispMind } from './mind.js';
	import { WispEyes } from './eyes.js';
	import { WispTrail } from './trail.js';
	import { WispEmote } from './emote.js';
	import { moods, blend_toward } from './moods.js';
	import { draw_wisp } from './draw.js';
	import { glow_now, grow_bond, ease_with_you } from './glow.js';
	import { track_pointer, find_lead_target, find_spots, find_cover, find_quiet, find_obstacles, locate } from './pointer.js';
	import { on_wisp_event } from './wisp_events.js';
	import { bump_element, wear_colour } from './touch_page.js';
	import { find_bodies, find_covers, draw_through, draw_filled } from './glow_through.js';
	import { sounds } from '#lib/ui/sounds.js';
	import { tutor } from '#lib/tutor/tutor.svelte.js';

	const app = get_app();

	/** @type {HTMLCanvasElement} */
	let canvas;
	/** @type {HTMLCanvasElement} its light through what covers it, over the page */
	let through_canvas;

	onMount(() => {
		const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
		const through_ctx = /** @type {CanvasRenderingContext2D} */ (through_canvas.getContext('2d'));
		const calm_motion = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// It drifts in from just past one side of the screen as the page opens, rather than
		// popping up in the middle (unless motion's to be kept calm).
		const from_left = Math.random() < 0.5;
		const body = calm_motion
			? new WispBody(innerWidth * 0.75, innerHeight * 0.6)
			: new WispBody(from_left ? -40 : innerWidth + 40, innerHeight * (0.3 + Math.random() * 0.4));
		// Coming in with a little push, so it glides well onto the page before it slows to wander.
		if (!calm_motion) body.vx = from_left ? 320 : -320;
		const mind = new WispMind();
		const eyes = new WispEyes();
		const trail = new WispTrail();
		const emote = new WispEmote();
		const senses = track_pointer();
		const color = [...moods.calm.color];

		let width = 0;
		let height = 0;
		// Sized to what it really covers on screen (a scrollbar takes a little off the window),
		// so where it draws is exactly where things are.
		const fit = () => {
			const ratio = devicePixelRatio || 1;
			const box = canvas.getBoundingClientRect();
			width = box.width || innerWidth;
			height = box.height || innerHeight;
			canvas.width = through_canvas.width = width * ratio;
			canvas.height = through_canvas.height = height * ratio;
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			through_ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
		};
		fit();
		addEventListener('resize', fit);
		// On a phone there's no room beside what you asked about: it talks from low on the
		// right, just over the dock (and the keyboard, when that's up), its words over it.
		const phone_spot = () => {
			const view = visualViewport;
			const bottom = view ? view.offsetTop + view.height : innerHeight;
			const dock = document.querySelector('nav.dock')?.getBoundingClientRect();
			return { x: width - 44, y: Math.min(bottom, dock && dock.top < bottom ? dock.top : bottom) - 44 };
		};
		// A scrollbar coming or going changes its size without the window changing.
		const refit = new ResizeObserver(fit);
		refit.observe(canvas);
		// The page scrolls under it and it's carried along a little, much slower, like
		// something floating a way above the page.
		let scrolled = scrollY;
		const drift = () => {
			const by = (scrollY - scrolled) * 0.3;
			scrolled = scrollY;
			body.y -= by;
			for (const point of trail.path) point.y -= by;
		};
		addEventListener('scroll', drift, { passive: true });

		// Read now and then, not every frame.
		const glow = glow_now();
		let ease = ease_with_you(app.data.wisp);
		let lead = find_lead_target();
		let company = 0;
		let hour = new Date().getHours();
		const every_second = setInterval(() => {
			ease = ease_with_you(app.data.wisp);
			lead = find_lead_target();
			hour = new Date().getHours();
		}, 1000);
		// What you're typing into, and when you last did: it glances over now and then.
		/** @type {{ x: number, y: number, at: number } | null} */
		let typed = null;
		/** @param {Event} event */
		const on_input = (event) => {
			const field = event.target instanceof Element ? event.target.closest('input, textarea, [contenteditable="true"]') : null;
			if (!field || field.closest('[data-wisp-talk]')) return;
			const box = field.getBoundingClientRect();
			typed = { x: Math.min(box.right - 12, box.left + 24 + (/** @type {HTMLInputElement} */ (field).value?.length ?? 0) * 7), y: box.top + box.height / 2, at: performance.now() };
		};
		addEventListener('input', on_input, true);
		// Where not to go: a few times a second, since a lesson opens and closes quickly.
		// And what it passes behind, as often (the page scrolls and changes under it).
		let quiet = find_quiet();
		let obstacles = find_obstacles();
		const every_glance = setInterval(() => {
			quiet = find_quiet();
			obstacles = find_obstacles();
		}, 250);
		// The page's accent follows its colour, a few times a second.
		const every_moment = setInterval(() => wear_colour(color), 160);
		// Time spent together, saved in one go now and then (a save each time is a write).
		const keep_company = () => {
			if (company < 10) return;
			grow_bond(app.data.wisp, company);
			company = 0;
		};
		const every_while = setInterval(keep_company, 120_000);

		const stop_listening = on_wisp_event((event) => {
			if (event.kind === 'joy' && event.x !== undefined) mind.rejoice(event.x, event.y, event.strength);
			if (event.kind === 'right') {
				mind.cheer();
				trail.burst(body.x, body.y, 8);
			}
			if (event.kind === 'wrong') mind.sigh();
		});

		// A press right on it (not on something of the page's): it comes to talk.
		/** @param {PointerEvent} event */
		const on_press = (event) => {
			if (Math.hypot(event.clientX - body.x, event.clientY - body.y) > 30) return;
			if (event.target instanceof Element && event.target.closest('button, a, input, textarea, select, label, [contenteditable="true"], [data-wisp-talk]')) return;
			tutor.toggle();
		};
		addEventListener('pointerdown', on_press, { passive: true });

		// Gone a while (another tab, another app) and back: it's glad.
		let hidden_at = 0;
		const on_visibility = () => {
			if (document.visibilityState === 'hidden') hidden_at = performance.now();
			else if (hidden_at) mind.welcome((performance.now() - hidden_at) / 1000);
		};
		document.addEventListener('visibilitychange', on_visibility);

		let last = performance.now();
		let time = 0;
		let frame = 0;
		/** 0 itself … 1 dimmed and small, keeping out of your way */
		let hush = 0;
		/** @type {Element | null} what it's coming up to, and whether it'll go over it */
		let approached = null;
		let over_it = false;
		/** over the page rather than under it */
		let in_front = false;
		/** @type {HTMLElement | null} what holds some of its colour, and how much */
		let tinted = null;
		/** jumped, and not yet showing where it landed */
		let arriving = false;
		let tint = 0;
		/** what on the page its light could come through (looked for now and then), and how much it does */
		/** @type {ReturnType<typeof find_bodies>} */
		let bodies = [];
		let bodies_at = -Infinity;
		let through = 0;
		/** its colour as drawn: paler while some of it is somewhere else */
		const drawn_color = [0, 0, 0];
		/** the mood its colour follows, and how long another one has been showing instead */
		let settled_mood = 'calm';
		let mood_for = 0;
		const mood_color = [0, 0, 0];
		const tick = (now) => {
			frame = requestAnimationFrame(tick);
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			time += dt;
			senses.settle(dt);

			// Talking with you: over to where it talks (beside what you asked about, or just right
			// of the middle, a little high, so what it says sits in the middle, well over the dock), till you're done.
			if (tutor.open) mind.talk(width < 600 ? phone_spot() : (tutor.spot ?? { x: Math.min(width - 60, width / 2 + 194), y: height * 0.46 }), body);
			else mind.stop_talking();
			// What it says shows once it's there.
			const arrived = mind.state === 'talk';
			if (tutor.arrived !== arrived) tutor.arrived = arrived;
			mind.thinking = tutor.busy;
			tutor.where.x = body.x;
			tutor.where.y = body.y;

			const intent = mind.think(dt, body, {
				pointer: senses.pointer,
				width,
				height,
				glow,
				ease,
				lead,
				idle_for: senses.idle_for(),
				still_for: senses.still_for(),
				busy: senses.busy(),
				swirl: senses.swirl(),
				quiet,
				hour,
				typing: typed && performance.now() - typed.at < 1500 ? typed : null,
				find_spots,
				find_cover,
				locate
			});
			const mood = moods[intent.mood];
			const pace = calm_motion ? 0.4 : 1;
			if (intent.jump_to) {
				// Gone from here in a puff; the puff there waits till it starts to show.
				trail.ring(body.x, body.y);
				trail.burst(body.x, body.y, 10);
				body.x = intent.jump_to.x;
				body.y = intent.jump_to.y;
				body.vx = body.vy = 0;
				body.keep_within(width, height);
				trail.path.length = 0;
				arriving = true;
				sounds.teleport();
			}
			if (arriving && intent.presence > 0.02) {
				arriving = false;
				trail.ring(body.x, body.y);
				trail.burst(body.x, body.y, 10);
			}
			// Never aim it at the very edge; its own curve and carry would take it into the wall.
			const target = { x: Math.min(width - 56, Math.max(56, intent.target.x)), y: Math.min(height - 56, Math.max(56, intent.target.y)) };
			body.step(dt, target, intent.top_speed * mood.pace * pace, intent.sway * pace, intent.direct);
			body.shy_of_edges(dt, width, height);
			if (intent.nudge && !calm_motion) {
				body.vx += intent.nudge.x;
				body.vy += intent.nudge.y;
			}
			body.keep_within(width, height);
			// On its own, not with you (by your pointer, talking), celebrating, or hiding.
			const free_roaming = !intent.cover && !['cling', 'twirl', 'knock', 'joy', 'welcome', 'talk'].includes(mind.state);
			const look = intent.look_at ?? senses.pointer;
			if (intent.blink) eyes.blink();
			eyes.step(dt, intent.looking, { x: look.x - body.x, y: look.y - body.y }, intent);
			if (intent.emote) emote.show(intent.emote);
			emote.step(dt);
			if (!calm_motion) trail.step(dt, { x: body.x, y: body.y, speed: body.speed }, glow);

			company += intent.company;
			if (intent.caught) {
				trail.burst(body.x, body.y, 12);
			}
			if (intent.knock) {
				// Bounces off your pointer and nudges whatever is under it.
				body.vx = -intent.knock.dx * 260;
				body.vy = -intent.knock.dy * 260;
				trail.ring(intent.knock.x, intent.knock.y);
				trail.burst(intent.knock.x, intent.knock.y, 8);
				bump_element(intent.knock);
				sounds.boop();
			}
			if (intent.bump) {
				// Bumped something it was playing with: it bounces off, and the thing jolts.
				body.vx = -intent.bump.dx * 300;
				body.vy = -intent.bump.dy * 300;
				trail.ring(intent.bump.x, intent.bump.y);
				trail.burst(intent.bump.x, intent.bump.y, 6);
				bump_element(intent.bump);
				sounds.boop();
			}
			if ((mind.state === 'joy' || mind.state === 'welcome') && Math.random() < dt * 2) trail.burst(body.x, body.y, 6);

			// Its colour follows a mood only once it's lasted a while: a passing one (a right
			// or wrong answer, a glance) only tints it a little, so it never flickers from
			// colour to colour as moods come and go.
			if (intent.mood === settled_mood) mood_for = 0;
			else if ((mood_for += dt) > 1.6) {
				settled_mood = intent.mood;
				mood_for = 0;
			}
			const settled = moods[settled_mood];
			const passing = Math.min(1, mood_for / 1.6) * 0.45;
			for (let i = 0; i < 3; i++) {
				mood_color[i] = settled.color[i] + (mood.color[i] - settled.color[i]) * passing;
			}
			blend_toward(color, mood_color, Math.min(1, dt * 0.8));
			const shimmer = 1 - mood.flicker * 0.25 * (0.5 + 0.5 * Math.sin(time * 7.3) * Math.sin(time * 3.1));

			// While you're busy and it's only drifting (no eyes, nothing to show), it tucks its
			// light in close and holds still-er; it opens back up slowly once you pause.
			const idle_drift = (mind.state === 'wander' || mind.state === 'rest') && eyes.open < 0.1 && emote.alpha === 0;
			const want_hush = (idle_drift && senses.busy() > 0.3) ? 1 : 0;
			hush += (want_hush - hush) * Math.min(1, dt * (want_hush ? 1.6 : 0.6));

			// It lives behind the page: things on it cover it as it drifts past. Coming up to one,
			// now and then it floats over it instead. With you or celebrating, it's in front;
			// hiding, behind. It only changes sides away from things, so nothing pops.
			const near = obstacles.find((box) => body.x > box.left - 60 && body.x < box.right + 60 && body.y > box.top - 60 && body.y < box.bottom + 60);
			if (near?.element !== approached) {
				approached = near?.element ?? null;
				over_it = Math.random() < 0.25;
			}
			const want_front = intent.cover ? false : !free_roaming || (!!near && over_it);
			if (want_front !== in_front && (!near || !free_roaming)) {
				in_front = want_front;
				canvas.classList.toggle('front', in_front);
			}

			// Its colour, poured into something and drawn back: a thread of specks runs between
			// them, out while it pours, home while it takes it back.
			if (intent.infuse && intent.infuse.element !== tinted) tinted = /** @type {HTMLElement} */ (intent.infuse.element);
			tint += ((intent.infuse?.amount ?? 0) - tint) * Math.min(1, dt * 6);
			if (tinted && tint < 0.005) tinted = null;
			if (intent.infuse && tinted && !calm_motion && Math.random() < dt * 14) {
				const box = tinted.getBoundingClientRect();
				const there = { x: box.left + Math.random() * box.width, y: box.top + Math.random() * box.height };
				const here = { x: body.x, y: body.y };
				if (intent.infuse.taking) trail.stream(there, here);
				else if (intent.infuse.amount < 1) trail.stream(here, there);
			}

			// Squeezing hard, it shivers.
			const shiver = calm_motion ? 0 : Math.sin(time * 60) * eyes.squint * 1.6;

			// Some of its colour is out in something: it's that much paler till it's back.
			const gray = (color[0] + color[1] + color[2]) / 3;
			for (let i = 0; i < 3; i++) drawn_color[i] = color[i] + (gray - color[i]) * tint * 0.75;

			ctx.clearRect(0, 0, width, height);
			draw_wisp(ctx, {
				x: body.x + shiver,
				y: body.y,
				vx: body.vx,
				vy: body.vy,
				time,
				color: drawn_color,
				glow,
				shimmer,
				trail,
				eyes,
				emote,
				presence: intent.presence,
				hush
			});

			// Behind something, its light comes through it, soft and spread, like a torch
			// through fingers. Over the page, nothing covers it, so it fades away.
			through += ((in_front ? 0 : 1) - through) * Math.min(1, dt * 5);
			if (through > 0.01 && now - bodies_at > 400) {
				bodies_at = now;
				bodies = find_bodies();
			}
			draw_through(through_ctx, through > 0.01 ? find_covers(bodies, body.x + shiver, body.y) : [], {
				x: body.x + shiver,
				y: body.y,
				color: drawn_color,
				strength: through * (0.35 + glow * 0.65) * shimmer * intent.presence * (1 - hush * 0.3),
				width,
				height
			});
			// What it pours itself into lights up from inside with the same light, its own
			// colour, the part it gave.
			if (tinted) draw_filled(through_ctx, tinted, { x: body.x, y: body.y, color, amount: tint });
		};
		// It waits for the page to finish loading, and a moment more, before it comes in.
		/** @type {ReturnType<typeof setTimeout> | undefined} */
		let entrance;
		const come_in = () => (entrance = setTimeout(() => (frame = requestAnimationFrame(tick)), calm_motion ? 0 : 500));
		if (document.readyState === 'complete') come_in();
		else addEventListener('load', come_in, { once: true });

		return () => {
			clearTimeout(entrance);
			removeEventListener('load', come_in);
			cancelAnimationFrame(frame);
			clearInterval(every_second);
			clearInterval(every_glance);
			clearInterval(every_moment);
			clearInterval(every_while);
			keep_company();
			stop_listening();
			senses.stop();
			wear_colour(null);
			removeEventListener('resize', fit);
			refit.disconnect();
			removeEventListener('scroll', drift);
			removeEventListener('pointerdown', on_press);
			removeEventListener('input', on_input, true);
			document.removeEventListener('visibilitychange', on_visibility);
		};
	});
</script>

<canvas bind:this={canvas} class="wisp" aria-hidden="true"></canvas>
<canvas bind:this={through_canvas} class="through" aria-hidden="true"></canvas>

<style>
	/* Under the page (anything with a background covers it), or over it. */
	.wisp {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		z-index: -1;
		pointer-events: none;
	}
	.wisp:global(.front) {
		z-index: 40;
	}
	/* Its light through what covers it: added on top of the page, under its talk. */
	.through {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		z-index: 39;
		pointer-events: none;
		/* Light only adds: it brightens what it's on, never greys it. */
		mix-blend-mode: screen;
	}
</style>
