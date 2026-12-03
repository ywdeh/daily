<script>
	// The one and only pet on screen. It lives in its badge in the top bar; now and then it
	// leaps out, potters about just under the bar (walks, looks around, sits, hops, naps),
	// then walks back and leaps home again. At night it sleeps in the badge; frozen, it
	// stops where it is. Opening the card calls it home.
	import { onMount, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { t } from '#lib/i18n.svelte.js';
	import { sfx } from '#lib/sfx.js';
	import { DUR } from '#lib/motion.js';
	import Critter from './PetCritter.svelte';

	/**
	 * @type {{
	 *   feeling: any, stage: number, wear: any, name: string, line: string,
	 *   hop?: number, roam?: boolean, open?: boolean, frozen?: boolean,
	 *   anchor?: HTMLElement
	 * }}
	 */
	let { feeling, stage, wear, name, line, hop = 0, roam = true, open = false, frozen = false, anchor } = $props();

	const SIZE = 84;
	const HOME = 58 / SIZE; // its size in the badge
	const SPEED = 32; // px a second: matched to its steps, so its feet don't skate
	const LEAP = 0.6; // seconds in the air

	/** @type {HTMLElement | undefined} */ let el = $state();
	/** @type {HTMLElement | undefined} */ let arc = $state();
	/** @type {HTMLElement | undefined} */ let body = $state();
	let ready = $state(false);
	let still = false;

	let x = $state(0);
	let y = $state(0);
	let s = $state(HOME);
	let dur = $state(0);
	let easing = $state('linear');
	let face = $state(-1); // 1 = right, -1 = left
	/** @type {'home' | 'leap' | 'walk' | 'idle' | 'sit' | 'sleep' | 'frozen'} */
	let mode = $state('home');
	let myHop = $state(0);
	let wiggle = $state(0);
	let puffs = $state(0);
	let bubble = $state('');

	const out = $derived(mode !== 'home');
	const shown = $derived(mode === 'sleep' && feeling !== 'frozen' ? 'sleepy' : feeling);
	/** How its body is held: the critter animates walking, sitting, sleeping and jumping. */
	const pose = $derived(
		mode === 'walk' ? 'walk' : mode === 'sit' ? 'sit' : mode === 'leap' ? 'air' : mode === 'sleep' || (mode === 'home' && feeling === 'sleepy') ? 'sleep' : 'stand'
	);

	// ---- Timing ----
	let timer = 0;
	let bubbleTimer = 0;
	const later = (ms, fn) => {
		clearTimeout(timer);
		timer = setTimeout(fn, ms);
	};
	const rand = (a, b) => a + Math.random() * (b - a);
	/** Free to go out right now? */
	const can = () => roam && !open && !frozen && !still && !document.hidden && feeling !== 'sleepy';

	/** Where home is and where it may walk, relative to the badge. */
	function geom() {
		const box = /** @type {HTMLElement} */ (el?.offsetParent).getBoundingClientRect();
		const a = /** @type {HTMLElement} */ (anchor).getBoundingClientRect();
		const small = SIZE * HOME;
		return {
			hx: a.left - box.left + (a.width - small) / 2,
			hy: a.bottom - box.top - small + 3, // sitting on the badge's floor, filling it
			gy: box.height + 6, // the ground: just under the bar
			minX: Math.max(-box.left + 12, -420),
			maxX: Math.min(innerWidth - box.left - SIZE - 12, box.width - SIZE + 30)
		};
	}

	function move(nx, ny, ns, d, ease = 'linear') {
		dur = d;
		easing = ease;
		x = nx;
		y = ny;
		s = ns;
	}
	/** Stop exactly where it is, even halfway through a move. */
	function stopHere() {
		if (!el) return;
		const m = new DOMMatrix(getComputedStyle(el).transform);
		dur = 0;
		x = m.m41;
		y = m.m42;
		s = m.a;
	}

	/** A jump, with an arc on top of the straight move and a squash on landing. */
	function leapTo(nx, ny, ns, then) {
		if (Math.abs(nx - x) > 2) face = nx > x ? 1 : -1;
		mode = 'leap';
		body?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12, 0.86)' }, { transform: 'scale(1)' }], { duration: 160, easing: 'ease-out' });
		setTimeout(() => {
			arc?.animate(
				[{ transform: 'translateY(0)' }, { transform: 'translateY(-30px)', offset: 0.45 }, { transform: 'translateY(0)' }],
				{ duration: LEAP * 1000, easing: 'cubic-bezier(.33,0,.67,1)' }
			);
			move(nx, ny, ns, LEAP, 'cubic-bezier(.45,0,.55,1)');
			later(LEAP * 1000, () => {
				land();
				then();
			});
		}, 140);
		clearTimeout(timer);
	}
	function land() {
		puffs++;
		body?.animate(
			[{ transform: 'scale(1.18, 0.8)' }, { transform: 'scale(0.94, 1.07)', offset: 0.55 }, { transform: 'scale(1)' }],
			{ duration: 360, easing: 'ease-out' }
		);
	}
	function walkTo(nx, then, speed = SPEED) {
		const g = geom();
		nx = Math.max(g.minX, Math.min(g.maxX, nx));
		const d = Math.abs(nx - x);
		if (d < 8) return then();
		face = nx > x ? 1 : -1;
		mode = 'walk';
		move(nx, g.gy, 1, d / speed);
		later((d / speed) * 1000, then);
	}

	// ---- What it does ----
	let left = 0; // things to do before heading home

	function rest() {
		mode = 'home';
		face = -1;
		later(rand(8000, 20000), goOut);
	}
	function goOut() {
		if (!can()) return later(5000, goOut);
		const g = geom();
		left = 2 + Math.floor(Math.random() * 4);
		face = -1;
		leapTo(g.hx - 34, g.gy, 1, () => {
			mode = 'idle';
			later(700, act);
		});
	}
	function act() {
		if (!can() || left-- <= 0) return goHome();
		const g = geom();
		const r = Math.random();
		if (r < 0.5) walkTo(rand(g.minX, g.maxX), () => ((mode = 'idle'), later(rand(400, 1200), act)));
		else if (r < 0.7) {
			// look around: turn one way, then the other
			mode = 'idle';
			later(rand(1200, 2200), () => {
				face = -face;
				later(rand(1200, 2400), act);
			});
		} else if (r < 0.82) {
			mode = 'idle';
			myHop++;
			later(900, act);
		} else if (r < 0.93) {
			mode = 'sit';
			later(rand(3500, 7000), act);
		} else {
			mode = 'sleep';
			later(rand(9000, 16000), () => ((mode = 'idle'), later(1000, act)));
		}
	}
	function goHome(fast = false) {
		if (frozen) return void (mode = 'frozen');
		const g = geom();
		walkTo(g.hx - 34, () => leapTo(g.hx, g.hy, HOME, rest), fast ? SPEED * 3 : SPEED);
	}

	/** Clicked while out: stops, wiggles (or wakes) and says how it is. */
	function poke() {
		if (!out) return;
		clearTimeout(timer);
		stopHere();
		if (mode === 'frozen') return say(line);
		const woke = mode === 'sleep';
		mode = 'idle';
		wiggle++;
		sfx.boop();
		say(woke ? t('{name} woke up', { name }) : line);
		later(3000, act);
	}
	let lean = $state(''); // near an edge, the bubble leans inward to stay on screen
	function say(text, ms = 2800) {
		const r = el?.getBoundingClientRect();
		lean = !r ? '' : r.left < 130 ? 'left' : innerWidth - r.right < 130 ? 'right' : '';
		bubble = text;
		clearTimeout(bubbleTimer);
		bubbleTimer = setTimeout(() => (bubble = ''), ms);
	}

	// Called home: the card opened, or wandering was switched off.
	$effect(() => {
		const stay = open || !roam;
		untrack(() => {
			if (!ready || !stay || !out || mode === 'frozen') return;
			stopHere();
			goHome(true);
		});
	});
	// Frozen out there: stays put in its ice. Thawed: hops and heads home.
	$effect(() => {
		const f = frozen;
		untrack(() => {
			if (!ready || !out) return;
			if (f && mode !== 'frozen') {
				clearTimeout(timer);
				stopHere();
				mode = 'frozen';
			} else if (!f && mode === 'frozen') {
				mode = 'idle';
				myHop++;
				later(1200, () => goHome());
			}
		});
	});

	onMount(() => {
		still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		requestAnimationFrame(() => {
			const g = geom();
			move(g.hx, g.hy, HOME, 0);
			ready = true;
			later(rand(3000, 7000), goOut);
		});
		// The bar moved (notes opened, window resized): settle home at once.
		const onResize = () => {
			if (!ready) return;
			clearTimeout(timer);
			const g = geom();
			move(g.hx, g.hy, HOME, 0);
			mode = 'home';
			later(4000, goOut);
		};
		addEventListener('resize', onResize);
		// The badge shifting (fonts arriving, the count growing a digit): keep it centred at home.
		const ro = new ResizeObserver(() => {
			if (ready && mode === 'home') {
				const g = geom();
				move(g.hx, g.hy, HOME, 0);
			}
		});
		ro.observe(/** @type {HTMLElement} */ (anchor).closest('header') ?? document.body);
		ro.observe(/** @type {HTMLElement} */ (el?.offsetParent));
		document.fonts?.ready.then(() => ready && mode === 'home' && move(geom().hx, geom().hy, HOME, 0));
		return () => {
			ro.disconnect();
			removeEventListener('resize', onResize);
			clearTimeout(timer);
			clearTimeout(bubbleTimer);
		};
	});
</script>

<div
	class="actor"
	class:out
	class:ready
	bind:this={el}
	style:transform="translate({x}px, {y}px) scale({s})"
	style:transition-duration="{dur}s"
	style:transition-timing-function={easing}
>
	{#if out}<span class="shadow" transition:fade={{ duration: DUR.fast }}></span>{/if}
	{#key puffs}
		{#if puffs}
			<span class="dust" aria-hidden="true"><i></i><i></i><i></i></span>
		{/if}
	{/key}
	<button class="me {mode}" tabindex={out ? 0 : -1} aria-hidden={!out} aria-label={t('poke {name}', { name })} onclick={poke}>
		<span class="arc" bind:this={arc}>
			<span class="flip" style:--face={face}>
				<span class="body" bind:this={body}>
					<span class="step"><Critter feeling={shown} {stage} size={SIZE} hop={hop + myHop} {wiggle} {wear} {pose} /></span>
				</span>
			</span>
		</span>
	</button>
	{#if bubble && out}
		<p class="bubble {lean}" transition:fade={{ duration: DUR.fast }}>{bubble}</p>
	{/if}
</div>

<style>
	/* Positioned against the badge: its home is the empty spot in it. */
	.actor {
		position: absolute;
		left: 0;
		top: 0;
		z-index: 35; /* over the bar, under the card */
		width: 64px;
		transform-origin: 0 0;
		pointer-events: none;
		visibility: hidden;
		transition-property: transform;
	}
	.actor.ready {
		visibility: visible;
	}
	.me {
		display: block;
		cursor: pointer;
	}
	.out .me {
		pointer-events: auto;
	}
	.arc,
	.flip,
	.body,
	.step {
		display: block;
		transform-origin: 50% 100%;
	}
	.flip {
		transform: scaleX(var(--face, 1));
		transition: transform 180ms var(--ease-out);
	}
	.body {
		transition: transform var(--dur-base) var(--ease-out);
	}
	/* Walking, sitting and sleeping are drawn by the critter itself (its `pose`). */

	/* A soft shadow on the ground while it's out. */
	.shadow {
		position: absolute;
		left: 12%;
		right: 12%;
		bottom: -3px;
		height: 8px;
		border-radius: 50%;
		background: rgb(0 0 0 / 0.28);
		filter: blur(2px);
	}
	/* Little puffs where it lands. */
	.dust {
		position: absolute;
		left: 50%;
		bottom: 0;
	}
	.dust i {
		position: absolute;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--c-text-3);
		opacity: 0;
		animation: puff 480ms var(--ease-out) both;
	}
	.dust i:nth-child(1) {
		--dx: -22px;
	}
	.dust i:nth-child(2) {
		--dx: 22px;
		animation-delay: 30ms;
	}
	.dust i:nth-child(3) {
		--dx: 0px;
		--dy: -8px;
		width: 5px;
		height: 5px;
	}
	@keyframes puff {
		from {
			opacity: 0.5;
			transform: translate(-50%, 0) scale(0.6);
		}
		to {
			opacity: 0;
			transform: translate(calc(-50% + var(--dx)), var(--dy, -4px)) scale(1.3);
		}
	}

	.bubble {
		position: absolute;
		top: calc(100% + 8px);
		left: 50%;
		translate: -50% 0;
		width: max-content;
		max-width: 220px;
		padding: var(--space-2) var(--space-3);
		border-radius: var(--radius-md);
		background: var(--c-surface);
		box-shadow: var(--shadow-pop);
		font-size: var(--text-sm);
		line-height: var(--leading-snug);
		color: var(--c-text);
		text-align: center;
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
</style>
