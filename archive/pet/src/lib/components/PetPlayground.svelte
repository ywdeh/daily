<script>
	// The pet's room on its own page: a plain floor and a wall with a window, and its things.
	// Its bed (naps, and sleeps there through its hours with the lights off), two bowls (feeding
	// drops a leaf in one, watering fills the other, and it goes over), a ball it pushes about
	// and a plush it cuddles. Otherwise it potters: walks, looks round, hops, sits, gazes out of
	// the window. Its character colours all of it: a brave one walks quicker and hops more, a
	// shy one shrinks from pokes and naps more; a playful one plays, a calm one sits and gazes.
	// Poke it, click the floor to call it, roll its ball, squeak its plush: time together. While
	// you try something on in the wardrobe it stops and stands still for you (unless asleep).
	import { onMount, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { t } from '#lib/i18n.svelte.js';
	import { sfx } from '#lib/sfx.js';
	import { DUR } from '#lib/motion.js';
	import Icon from './Icon.svelte';
	import Critter from './PetCritter.svelte';

	/**
	 * @type {{
	 *   feeling: any, stage: number, wear: any, name: string, line: string,
	 *   hop?: number, hearts?: number, treat?: number, drink?: number, water?: number,
	 *   focus?: boolean, asleep?: boolean, daypart?: 'morning' | 'day' | 'evening' | 'night',
	 *   caption?: string, traits?: { brave: number, playful: number } | null, wish?: string,	 *   onplay?: (n: number) => void
	 * }}
	 */
	let {
		feeling,
		stage,
		wear,
		name,
		line,
		hop = 0,
		hearts = 0,
		treat = 0,
		drink = 0,
		water = 50,
		focus = false,
		asleep = false,
		daypart = 'day',
		caption = '',
		traits = null,
		wish = '',
		onplay = () => {}
	} = $props();

	const PAD = 12;
	let w = $state(0);
	const small = $derived(w > 0 && w < 560);
	const size = $derived(small ? 128 : w < 900 ? 176 : 210);
	const brave = $derived(traits?.brave ?? 0);
	const playful = $derived(traits?.playful ?? 0);
	// px a second, matched to its steps so its feet don't skate; a brave one strides out.
	const speed = $derived(size * 0.38 * (1 + brave * 0.12));

	// Its things, placed by width: the bed to the left with the plush beside it, the bowls to
	// the right, the window on the wall between, the ball wherever it was last kicked.
	const BED = $derived(Math.round(size * 1.05));
	const bedC = $derived(PAD + 8 + BED / 2);
	const BOWL = $derived(Math.round(size * 0.42));
	const bowlC = $derived(w - PAD - 8 - BOWL / 2);
	const waterC = $derived(bowlC - BOWL - 10);
	const winC = $derived(w * (small ? 0.58 : 0.52));
	const plushC = $derived(bedC + BED / 2 + size * 0.2);
	const R = $derived(Math.round(size * 0.1)); // ball radius
	let ballX = $state(0);
	let ballSpin = $state(0);
	let ballDur = $state(0);
	let squeak = $state(0);

	/** @type {HTMLElement | undefined} */ let el = $state();
	let ready = $state(false);
	let still = false; // reduced motion: it stays where it is

	let x = $state(0); // its left edge
	let dur = $state(0);
	let face = $state(1); // 1 = right, -1 = left
	/** @type {'idle' | 'walk' | 'sit' | 'sleep' | 'gaze'} */
	let mode = $state('idle');
	let myHop = $state(0);
	let hug = $state(0);
	let wiggle = $state(0);
	let bubble = $state('');
	let thought = $state(false); // the bubble is a thought (a wish), drawn as one
	/** A leaf in the bowl, waiting to be eaten; fresh water, waiting to be drunk. */
	let food = $state(0);
	let fresh = $state(0);

	const frozen = $derived(feeling === 'frozen');
	const shown = $derived(mode === 'sleep' && !frozen ? 'sleepy' : feeling);
	const pose = $derived(mode === 'walk' ? 'walk' : mode === 'sit' || mode === 'gaze' ? 'sit' : mode === 'sleep' ? 'sleep' : 'stand');

	// ---- Timing ----
	let timer = 0;
	let bubbleTimer = 0;
	let wishTimer = 0;
	const later = (ms, fn) => {
		clearTimeout(timer);
		timer = setTimeout(fn, ms);
	};
	const rand = (a, b) => a + Math.random() * (b - a);
	const maxX = () => Math.max(PAD, w - size - PAD);
	const clamp = (v) => Math.max(PAD, Math.min(maxX(), v));
	/** Free to do as it likes right now? */
	const can = () => !still && !focus && !frozen && !asleep && !food && !fresh && !document.hidden;
	/** Can you play with it right now? */
	const awake = () => !frozen && !asleep;

	/** Where it is this moment, even halfway through a walk. */
	const here = () => (el ? new DOMMatrix(getComputedStyle(el).transform).m41 : x);
	function stopHere() {
		const at = here();
		dur = 0;
		x = at;
	}
	function walkTo(nx, then, sp = speed) {
		nx = clamp(nx);
		const from = here();
		const d = Math.abs(nx - from);
		if (d < 6) return then();
		face = nx > from ? 1 : -1;
		mode = 'walk';
		dur = d / sp;
		x = nx;
		later(dur * 1000, then);
	}

	// ---- What it does, weighted by its character ----
	const resume = (ms = rand(600, 1600)) => ((mode = 'idle'), later(ms, act));
	function act() {
		if (!can()) return later(3000, act);
		const b = Math.max(brave, 0);
		const s = Math.max(-brave, 0);
		const p = Math.max(playful, 0);
		const c = Math.max(-playful, 0);
		/** @type {[number, () => void][]} */
		const choices = [
			[0.28, () => walkTo(rand(PAD, maxX()), () => resume())],
			[0.12, lookAround],
			[0.06 + b * 0.08, () => ((mode = 'idle'), myHop++, later(900, act))],
			[0.14 + p * 0.14, play],
			[0.08 + c * 0.04 + s * 0.04, cuddle],
			[0.12 + c * 0.1, gaze],
			[0.1 + c * 0.06, () => ((mode = 'sit'), later(rand(3500, 7000), act))],
			[0.04 + s * 0.08, () => toBed(rand(7000, 12000))]
		];
		let r = Math.random() * choices.reduce((n, [wt]) => n + wt, 0);
		for (const [wt, run] of choices) if ((r -= wt) <= 0) return run();
		choices[0][1]();
	}
	function lookAround() {
		mode = 'idle';
		later(rand(1000, 2000), () => {
			face = -face;
			later(rand(1000, 2200), act);
		});
	}
	/** To its bed, and a nap there (or sleep, through its hours: no timer then). */
	function toBed(ms = 0, fast = false) {
		walkTo(
			bedC - size / 2,
			() => {
				face = 1;
				mode = 'sleep';
				if (ms) later(ms, () => resume(800));
			},
			fast ? speed * 1.6 : speed
		);
	}
	/** Over to the window, a sit, and a long look out. */
	const GAZE = {
		morning: '{name} is watching the morning come in',
		day: '{name} is watching the clouds go by',
		evening: '{name} is watching the sky turn pink',
		night: '{name} is looking at the stars'
	};
	function gaze() {
		walkTo(winC - size / 2 + rand(-size * 0.2, size * 0.2), () => {
			mode = 'gaze';
			if (Math.random() < 0.3) say(t(GAZE[daypart], { name }));
			later(rand(5000, 9000), act);
		});
	}
	/** To its plush, a sit and a cuddle. */
	function cuddle() {
		walkTo(plushC + size * 0.08 - size / 2 + size * 0.3, () => {
			face = -1;
			mode = 'sit';
			later(700, () => {
				hug++;
				squeak++;
				later(rand(3000, 5000), act);
			});
		});
	}
	/** Over to the ball, from whichever side it's on, and a push (harder when playful). */
	function play() {
		const dir = ballX > here() + size / 2 ? 1 : -1;
		walkTo(ballX - dir * (size * 0.32 + R) - size / 2, () => {
			face = dir;
			mode = 'idle';
			later(250, () => {
				kick(dir * rand(110, 260) * (1 + playful * 0.3));
				later(rand(1200, 2000), playful > 0.25 && Math.random() < 0.5 ? play : act);
			});
		});
	}
	/** The ball rolls off: a little further than asked if there's room, never through a wall. */
	function kick(by) {
		const to = Math.max(PAD + R, Math.min(w - PAD - R, ballX + by));
		ballDur = 0.4 + Math.abs(to - ballX) / 220;
		ballSpin += ((to - ballX) / R) * (180 / Math.PI);
		ballX = to;
		sfx.tap();
	}

	// ---- You and it ----
	/** Poked: stops and wiggles (a shy one may shrink off), and says how it is. Asleep: nothing. */
	function poke(e) {
		e.stopPropagation();
		if (asleep) return;
		clearTimeout(timer);
		stopHere();
		if (frozen) return say(line);
		onplay(2);
		if (brave <= -0.25 && Math.random() < 0.5) {
			// shy: a step back, away from your finger
			const away = here() + size / 2 > w / 2 ? -1 : 1;
			say(t('{name} is a little shy', { name }));
			walkTo(here() + away * size * 0.6, () => ((face = -away), resume(2500)), speed * 2);
			return;
		}
		mode = 'idle';
		wiggle++;
		if (brave >= 0.25) myHop++;
		sfx.boop();
		say(line);
		later(3000, act);
	}
	/** A click on the floor: it walks over there (a shy one a little slower). */
	function callTo(e) {
		if (still || !awake() || food || fresh || focus || !el) return;
		const box = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		onplay(1);
		walkTo(e.clientX - box.left - size / 2, () => resume(rand(1500, 3000)), speed * (brave <= -0.25 ? 1.2 : 1.6));
	}
	/** The ball, nudged by you: it rolls away from where you poked it, and it may chase it. */
	function nudge(e) {
		e.stopPropagation();
		if (!awake()) return;
		const box = /** @type {HTMLElement} */ (e.currentTarget).getBoundingClientRect();
		kick((e.clientX < box.left + box.width / 2 ? 1 : -1) * rand(120, 220));
		onplay(4);
		if (can() && Math.random() < 0.4 + playful * 0.4) later(500, play);
	}
	/** The plush, squeezed by you: it squeaks, and it comes over for a cuddle. */
	function squeeze(e) {
		e.stopPropagation();
		if (!awake()) return;
		squeak++;
		sfx.coo();
		onplay(3);
		if (can()) later(300, cuddle);
	}
	function say(text, ms = 2800, isThought = false) {
		bubble = text;
		thought = isThought;
		clearTimeout(bubbleTimer);
		bubbleTimer = setTimeout(() => (bubble = ''), ms);
	}
	// Near a wall, the bubble leans inward to stay inside.
	const lean = $derived(x < 90 ? 'left' : x > w - size - 90 ? 'right' : '');

	// Now and then it thinks out loud about what it wishes for.
	function ponder() {
		clearTimeout(wishTimer);
		wishTimer = setTimeout(() => {
			if (wish && awake() && !focus && !bubble && !food && !fresh) say(wish, 4200, true);
			ponder();
		}, rand(18000, 32000));
	}

	// Its hours: lights off and off to bed (straight there if it's just been opened); awake
	// again, it gets up and potters.
	$effect(() => {
		const a = asleep;
		untrack(() => {
			if (!ready) return;
			clearTimeout(timer);
			bubble = '';
			if (a) {
				food = 0;
				fresh = 0;
				if (frozen) return;
				stopHere();
				toBed(0, true);
			} else {
				wiggle++;
				resume(1200);
			}
		});
	});
	// Trying something on: it stops and stands for you; done, it carries on after a moment.
	$effect(() => {
		const f = focus;
		untrack(() => {
			if (!ready || asleep) return;
			if (f) {
				clearTimeout(timer);
				stopHere();
				if (!frozen) mode = 'idle';
			} else later(1500, act);
		});
	});
	/** Fed or watered: it goes over to that bowl, has it, and hops. */
	function toBowl(c, n, isWater) {
		if (still) return void setTimeout(() => (isWater ? (fresh = 0) : (food = 0)), 1200);
		clearTimeout(timer);
		stopHere();
		mode = 'idle';
		later(500, () =>
			walkTo(
				c - size * 0.55 - size / 2,
				() => {
					if ((isWater ? fresh : food) !== n) return;
					face = 1;
					mode = 'idle';
					later(isWater ? 900 : 400, () => {
						if (isWater) fresh = 0;
						else food = 0;
						myHop++;
						later(1800, act);
					});
				},
				speed * 2
			)
		);
	}
	$effect(() => {
		const n = treat;
		untrack(() => {
			if (!ready || !n) return;
			fresh = 0;
			food = n;
			toBowl(bowlC, n, false);
		});
	});
	$effect(() => {
		const n = drink;
		untrack(() => {
			if (!ready || !n) return;
			food = 0;
			fresh = n;
			toBowl(waterC, n, true);
		});
	});
	// The room got narrower: keep everyone inside.
	$effect(() => {
		w;
		untrack(() => {
			if (!ready) return;
			if (x > maxX()) {
				dur = 0;
				x = maxX();
			}
			if (ballX > w - PAD - R) {
				ballDur = 0;
				ballX = w - PAD - R;
			}
		});
	});

	onMount(() => {
		still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		requestAnimationFrame(() => {
			ballX = w * 0.7;
			if (asleep && !frozen) {
				x = bedC - size / 2;
				mode = 'sleep';
			} else {
				x = (w - size) / 2 - w * 0.1;
				later(2000, act);
			}
			ready = true;
			ponder();
		});
		return () => {
			clearTimeout(timer);
			clearTimeout(bubbleTimer);
			clearTimeout(wishTimer);
		};
	});
</script>

<!-- The floor takes clicks as "come here"; the pet itself is the real, focusable control. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	class="room {daypart}"
	class:dark={asleep}
	class:ready
	bind:clientWidth={w}
	onclick={callTo}
	style:--size="{size}px"
	style:--bed="{BED}px"
	style:--bowl="{BOWL}px"
>
	<!-- The window: the sky outside follows the time of day here. -->
	<svg class="window" style:left="{winC}px" viewBox="0 0 100 80" aria-hidden="true">
		<rect class="sky" x="4" y="4" width="92" height="72" />
		{#if daypart === 'night'}
			<circle class="moon" cx="70" cy="24" r="9" /><circle class="sky" cx="74" cy="21" r="8" />
			<circle class="star" cx="22" cy="18" r="1.2" /><circle class="star" cx="40" cy="34" r="1" /><circle class="star" cx="86" cy="46" r="1" /><circle class="star" cx="14" cy="44" r="0.9" />
		{:else}
			<circle class="sun" cx={daypart === 'morning' ? 24 : daypart === 'evening' ? 76 : 62} cy={daypart === 'day' ? 22 : 44} r="9" />
			<path class="cloud" d="M20 32h22a5 5 0 0 0-6-6 7 7 0 0 0-13 2 4 4 0 0 0-3 4z" />
		{/if}
		<path class="hill" d="M4 76V60c16-8 30-8 46-2s30 4 46-4v22z" />
		<path class="frame" d="M0 0h100v80H0zM4 4v72h92V4z" fill-rule="evenodd" />
		<rect class="frame" x="48" y="4" width="4" height="72" />
		<rect class="frame" x="4" y="38" width="92" height="4" />
		<rect class="sill" x="-4" y="76" width="108" height="6" rx="2" />
	</svg>

	<div class="floor" aria-hidden="true"></div>

	<!-- Its bed. -->
	<svg class="bed" style:left="{bedC}px" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
		<rect class="bed-base" x="0" y="8" width="100" height="26" rx="13" />
		<rect class="bed-pad" x="9" y="4" width="82" height="16" rx="8" />
	</svg>

	<!-- Its plush: a little toadstool it cuddles, and you can squeeze. -->
	<button class="plush" style:left="{plushC}px" aria-label={t('squeeze the plush')} onclick={squeeze}>
		{#key squeak}
			<svg class:squish={squeak > 0} viewBox="0 0 40 40" aria-hidden="true">
				<path class="plush-cap" d="M3 21C3 10 11 4 20 4s17 6 17 17z" />
				<circle class="plush-dot" cx="13" cy="13" r="3" /><circle class="plush-dot" cx="25" cy="10" r="2.4" /><circle class="plush-dot" cx="29" cy="17" r="2" />
				<path class="plush-stem" d="M11 21h18l-2 15q-.4 3-3.4 3h-7.2q-3 0-3.4-3z" />
				<circle class="plush-eye" cx="16.5" cy="27" r="1.4" /><circle class="plush-eye" cx="23.5" cy="27" r="1.4" />
			</svg>
		{/key}
	</button>

	<!-- Its water: the level shows how much it's had. -->
	<div class="bowl water-bowl" style:left="{waterC}px" aria-hidden="true">
		{#if fresh}
			{#key fresh}<span class="splash" out:fade={{ duration: DUR.fast }}></span>{/key}
		{/if}
		<svg viewBox="0 0 60 26">
			<clipPath id="bowl-in"><path d="M2 2 H58 L52 22 Q51 25 48 25 H12 Q9 25 8 22 Z" /></clipPath>
			<path d="M2 2 H58 L52 22 Q51 25 48 25 H12 Q9 25 8 22 Z" />
			<rect class="water" clip-path="url(#bowl-in)" x="0" y={25 - Math.max(fresh ? 20 : 3, (water / 100) * 20)} width="60" height="26" />
			<rect x="0" y="0" width="60" height="5" rx="2.5" />
		</svg>
	</div>

	<!-- Its food bowl, with a leaf in it while there's one to eat. -->
	<div class="bowl" style:left="{bowlC}px" aria-hidden="true">
		{#if food}
			{#key food}
				<span class="leaf" out:fade={{ duration: DUR.fast }}><Icon name="leaf" size={small ? 18 : 26} /></span>
			{/key}
		{/if}
		<svg viewBox="0 0 60 26"><path d="M2 2 H58 L52 22 Q51 25 48 25 H12 Q9 25 8 22 Z" /><rect x="0" y="0" width="60" height="5" rx="2.5" /></svg>
	</div>

	<!-- Its ball: it pushes it about, and so can you. -->
	<button
		class="ball"
		style:left="{ballX}px"
		style:--r="{R}px"
		style:transition-duration="{ballDur}s"
		aria-label={t('roll the ball')}
		onclick={nudge}
	>
		<span class="ball-face" style:rotate="{ballSpin}deg" style:transition-duration="{ballDur}s"></span>
	</button>

	<div
		class="pet"
		class:in-bed={mode === 'sleep' && Math.abs(x + size / 2 - bedC) < 10}
		class:gazing={mode === 'gaze'}
		bind:this={el}
		style:transform="translateX({x}px)"
		style:transition-duration="{dur}s"
	>
		<span class="shadow"></span>
		<button class="me" aria-label={asleep ? t('{name} is asleep', { name }) : t('poke {name}', { name })} aria-disabled={asleep} onclick={poke}>
			<span class="flip" style:--face={face}>
				<Critter feeling={shown} {stage} {size} hop={hop + myHop} {wiggle} hearts={hearts + hug} {wear} {pose} />
			</span>
		</button>
		{#if bubble}
			<p class="bubble {lean}" class:thought transition:fade={{ duration: DUR.fast }}>{bubble}</p>
		{/if}
	</div>

	{#if caption}
		<p class="caption" transition:fade={{ duration: DUR.fast }}>{caption}</p>
	{/if}
</div>

<style>
	/* A plain room in the hub's own colours: a wall (the card) and a floor. */
	.room {
		--floor: 72px;
		position: relative;
		height: clamp(300px, 44vh, 440px);
		overflow: hidden;
		border-radius: var(--radius-lg);
		background: var(--c-surface);
		cursor: pointer;
		isolation: isolate;
		container-type: size;
		transition: background-color var(--dur-slow) var(--ease-out);
	}
	/* Lights off: the whole room goes dark but for the window, and nothing in it answers. */
	.room::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 3;
		background: #0b1020;
		opacity: 0;
		pointer-events: none;
		transition: opacity 1.2s var(--ease-out);
	}
	.room.dark {
		cursor: default;
	}
	.room.dark::after {
		opacity: 0.62;
	}
	.room.dark .plush,
	.room.dark .ball,
	.room.dark .me {
		cursor: default;
	}
	.floor {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: var(--floor);
		background: color-mix(in srgb, var(--c-accent) 7%, var(--c-bg));
		border-top: 1px solid var(--c-line);
	}

	/* ---- The window: flat, the sky by time of day ---- */
	.window {
		position: absolute;
		bottom: calc(var(--floor) + var(--size) * 0.42);
		/* as big as fits above its head, never taller than the room */
		height: min(calc(var(--size) * 0.72), calc(100cqh - var(--floor) - var(--size) * 0.42 - 16px));
		aspect-ratio: 5 / 4;
		translate: -50% 0;
		overflow: visible;
		pointer-events: none;
	}
	.dark .window {
		z-index: 4; /* moonlight: it stays lit when the lights go off */
	}
	.frame,
	.sill {
		fill: color-mix(in srgb, var(--c-text) 14%, var(--c-surface));
	}
	.sky {
		fill: #bfe2f6;
	}
	.morning .sky {
		fill: #fbe1c4;
	}
	.evening .sky {
		fill: #f2b8a2;
	}
	.night .sky {
		fill: #1f2844;
	}
	.sun {
		fill: #f7cf5a;
	}
	.evening .sun {
		fill: #f08a5d;
	}
	.moon,
	.star {
		fill: #f3ecd2;
	}
	.cloud {
		fill: #fff;
		opacity: 0.85;
	}
	.hill {
		fill: color-mix(in srgb, var(--c-accent) 45%, #6fae6a);
	}
	.night .hill {
		fill: #26344a;
	}

	/* ---- Its things: flat, in its colours ---- */
	.bed {
		position: absolute;
		bottom: calc(var(--floor) - 14px);
		width: var(--bed);
		height: calc(var(--bed) * 0.34);
		translate: -50% 0;
		pointer-events: none;
	}
	.bed-base {
		fill: color-mix(in srgb, var(--c-accent) 32%, var(--c-surface));
	}
	.bed-pad {
		fill: color-mix(in srgb, var(--c-accent) 16%, var(--c-surface));
	}
	.plush {
		position: absolute;
		z-index: 1;
		bottom: calc(var(--floor) - 12px);
		width: calc(var(--size) * 0.26);
		translate: -50% 0;
	}
	.plush svg {
		display: block;
		width: 100%;
		transform-origin: 50% 100%;
	}
	.plush svg.squish {
		animation: squish 420ms var(--ease-out);
	}
	@keyframes squish {
		30% {
			transform: scale(1.18, 0.8);
		}
		60% {
			transform: scale(0.94, 1.08);
		}
	}
	.plush-cap {
		fill: #d9604a;
	}
	.plush-dot {
		fill: #fbeee0;
	}
	.plush-stem {
		fill: #f1e2cc;
	}
	.plush-eye {
		fill: #4a3a30;
	}
	.bowl {
		position: absolute;
		bottom: calc(var(--floor) - 12px);
		width: var(--bowl);
		translate: -50% 0;
		pointer-events: none;
	}
	.bowl svg {
		display: block;
		width: 100%;
		fill: color-mix(in srgb, var(--c-text) 22%, var(--c-surface));
	}
	.bowl rect {
		fill: color-mix(in srgb, var(--c-text) 30%, var(--c-surface));
	}
	.bowl rect.water {
		fill: #6fb8ec;
		transition: y var(--dur-slow) var(--ease-out);
	}
	/* The leaf drops in from above and settles in the bowl. */
	.leaf {
		position: absolute;
		left: 50%;
		bottom: 40%;
		translate: -50% 0;
		display: grid;
		color: var(--c-accent);
		animation: drop 520ms cubic-bezier(0.3, 0.9, 0.4, 1.2) both;
	}
	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-160px) rotate(-50deg);
		}
		40% {
			opacity: 1;
		}
	}
	/* Water pours in: a drop falls, and a ring spreads. */
	.splash {
		position: absolute;
		left: 50%;
		bottom: 60%;
		width: 10px;
		height: 14px;
		translate: -50% 0;
		border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
		background: #6fb8ec;
		animation: pour 520ms cubic-bezier(0.4, 0, 0.8, 0.6) both;
	}
	@keyframes pour {
		from {
			opacity: 0;
			transform: translateY(-150px);
		}
		30% {
			opacity: 1;
		}
		to {
			opacity: 0;
			transform: translateY(0) scale(2.4, 0.3);
		}
	}
	.ball {
		position: absolute;
		z-index: 2;
		bottom: calc(var(--floor) - 10px);
		width: calc(var(--r) * 2);
		height: calc(var(--r) * 2);
		translate: -50% 0;
		transition-property: left;
		transition-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
	}
	/* Half accent, half lighter, so you can see it roll. */
	.ball-face {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: 50%;
		background: linear-gradient(90deg, var(--c-accent) 50%, color-mix(in srgb, var(--c-accent) 45%, #fff) 50%);
		transition-property: rotate;
		transition-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
	}

	/* The pet: stands on the floor, slides left and right; the critter animates its walk. */
	.pet {
		position: absolute;
		left: 0;
		bottom: calc(var(--floor) - var(--size) * 0.16);
		z-index: 1;
		width: var(--size);
		transition-property: transform;
		transition-timing-function: linear;
		visibility: hidden;
	}
	/* In bed, it lies on the cushion rather than the floor. */
	.pet.in-bed {
		bottom: calc(var(--floor) - var(--size) * 0.16 + var(--bed) * 0.08);
	}
	.ready .pet {
		visibility: visible;
	}
	.me {
		display: block;
		cursor: pointer;
	}
	.flip {
		display: block;
		transform: scaleX(var(--face, 1));
		transform-origin: 50% 100%;
		transition: transform 180ms var(--ease-out);
	}
	/* Gazing out of the window: it leans back and looks up. */
	.gazing .flip :global(.critter) {
		rotate: -6deg;
		transition: rotate 600ms var(--ease-out);
	}
	.shadow {
		position: absolute;
		left: 20%;
		right: 20%;
		bottom: calc(var(--size) * 0.08);
		height: 8px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--c-text) 10%, transparent);
	}
	.in-bed .shadow {
		display: none;
	}
	.bubble {
		position: absolute;
		bottom: calc(100% + 4px);
		left: 50%;
		translate: -50% 0;
		width: max-content;
		max-width: 240px;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-md);
		background: var(--c-bg);
		font-size: var(--text-sm);
		line-height: var(--leading-snug);
		color: var(--c-text);
		text-align: center;
		cursor: default;
	}
	/* A thought (a wish): rounder, with a trail of little bubbles down to its head. */
	.bubble.thought {
		border-radius: var(--radius-full);
		padding: var(--space-2) var(--space-4);
		font-style: italic;
	}
	.bubble.thought::before,
	.bubble.thought::after {
		content: '';
		position: absolute;
		left: 50%;
		border-radius: 50%;
		background: var(--c-bg);
	}
	.bubble.thought::before {
		bottom: -9px;
		width: 9px;
		height: 9px;
		margin-left: 6px;
	}
	.bubble.thought::after {
		bottom: -16px;
		width: 5px;
		height: 5px;
		margin-left: 2px;
	}
	.bubble.left {
		left: 0;
		translate: 0 0;
	}
	.bubble.right {
		left: auto;
		right: 0;
		translate: 0 0;
	}
	/* What a tap in the wardrobe would do, written on the floor while you point at it: the
	   edge nearest the wardrobe, and clear of the top bar when scrolled. */
	.caption {
		position: absolute;
		bottom: var(--space-3);
		left: 50%;
		translate: -50% 0;
		z-index: 5;
		max-width: calc(100% - 2 * var(--space-5));
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: var(--text-md);
		color: var(--c-text);
		pointer-events: none;
	}
	.dark .caption {
		color: #f3ecd2;
	}
	/* A phone: lower, so it stays a wide room rather than a tall box. */
	@media (max-width: 560px) {
		.room {
			--floor: 56px;
			height: 280px;
		}
		.caption {
			bottom: var(--space-2);
			font-size: var(--text-sm);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.leaf,
		.splash,
		.plush svg.squish {
			animation: none;
		}
		.ball,
		.ball-face {
			transition: none;
		}
	}
</style>
