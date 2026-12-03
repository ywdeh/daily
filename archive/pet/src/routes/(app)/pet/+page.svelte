<script>
	// The pet's own page: its name, then its playground (a meadow it potters about in), then
	// the wardrobe and its care side by side. The badge in the top bar opens this. Leaves come
	// from the rest of the hub (see hub.svelte.js, "the pet").
	import { onMount, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { dev } from '$app/environment';
	import { getHub } from '#lib/hub.svelte.js';
	import {
		vitals,
		stageOf,
		feelingOf,
		WARDROBE,
		STAGES,
		LINES,
		emptyPet,
		MAX_TREATS,
		putOn,
		LAYER,
		ITEM,
		STYLES,
		traitsOf,
		EARN
	} from '#lib/pet.js';
	import { t } from '#lib/i18n.svelte.js';
	import { sfx } from '#lib/sfx.js';
	import { toast } from '#lib/toasts.svelte.js';
	import { DUR } from '#lib/motion.js';
	import Icon from '#lib/components/Icon.svelte';
	import Critter from '#lib/components/PetCritter.svelte';
	import Playground from '#lib/components/PetPlayground.svelte';

	const hub = getHub();

	// Its stats are worked out from the clock: a tick keeps them current.
	let now = $state(Date.now());
	// Drawn only in the browser: how it looks depends on the time here.
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
		now = Date.now();
		const id = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(id);
	});

	const pet = $derived(hub.data.pet);
	const v = $derived(vitals(pet, now));
	const stage = $derived(stageOf(pet.care));
	// The test tab (dev only) can show a feeling it isn't really in.
	let preview = $state(/** @type {any} */ (null));
	// Its hours: lights off, asleep, nothing to do with it but dress it.
	const asleep = $derived(now > 0 && hub.petAsleep);
	const feeling = $derived(preview ?? (asleep && !v.frozen ? 'sleepy' : feelingOf(v, hub.hour, hub.entry(hub.today)?.mood ?? null, pet.sleep)));
	const name = $derived(pet.name || t('momo'));
	const treats = $derived(pet.treats);
	const line = $derived(t(LINES[feeling], { name }));
	// The sky in its window.
	const daypart = $derived(asleep || hub.hour < 5 ? 'night' : hub.hour < 10 ? 'morning' : hub.hour < 17 ? 'day' : hub.hour < 21 ? 'evening' : 'night');

	// ---- Little reactions ----
	let hop = $state(0);
	let hearts = $state(0);
	let treat = $state(0); // each feed drops a leaf in its bowl for it to go to
	let drink = $state(0); // each watering fills the other bowl
	$effect(() => {
		if (hub.petGain.at) untrack(() => hop++);
	});

	// ---- Care: one button, one meter ----
	function give() {
		const wasFrozen = v.frozen;
		if (!hub.giveCare()) return;
		now = Date.now();
		treat++;
		hearts++;
		wasFrozen ? sfx.thaw() : sfx.coo();
	}
	function played(n) {
		hub.petPlay(n);
		now = Date.now();
	}
	const full = $derived(v.level >= 98);
	const earnedToday = $derived(pet.day === hub.today ? pet.earned : 0);

	let draft = $state(untrack(() => hub.data.pet.name));
	function rename() {
		if (draft.trim() !== pet.name) hub.renamePet(draft);
	}

	// ---- Wardrobe ----
	const GROUPS = [
		{ slot: 'color', label: 'colours' },
		{ slot: 'head', label: 'hats' },
		{ slot: 'neck', label: 'neck' },
		{ slot: 'face', label: 'face' },
		{ slot: 'back', label: 'back' }
	];
	let slot = $state('color');

	const wearing = (it) => (it.slot === 'color' ? pet.wear.color === it.id : pet.wear.on.includes(it.id));
	/** What it has on in the same spot, which this would take off ("one per spot"). */
	const clashWith = (it) => (it.slot === 'color' || wearing(it) ? null : (pet.wear.on.find((x) => LAYER[x] === LAYER[it.id]) ?? null));
	/** Things on, per wardrobe tab, for the little dot on each tab. */
	const onIn = (slot) => (slot === 'color' ? 0 : pet.wear.on.filter((id) => ITEM[id]?.slot === slot).length);

	/**
	 * How a tile stands: on, can't afford, to buy, would swap something out, or free to put on.
	 * @returns {'on' | 'poor' | 'buy' | 'swap' | 'ready'}
	 */
	function stateOf(it) {
		if (wearing(it)) return 'on';
		if (!hub.owns(it.id)) return treats < it.price ? 'poor' : 'buy';
		return clashWith(it) ? 'swap' : 'ready';
	}
	/** One line on what tapping a tile would do, shown under the pet while you point at it. */
	function sayOf(it) {
		const item = t(it.label);
		const s = stateOf(it);
		if (s === 'on') return it.slot === 'color' ? t('{item}: on now', { item }) : t('{item}: on. tap to take it off', { item });
		if (s === 'poor') return t('{item}: {n} care. you have {have}', { item, n: it.price, have: treats });
		if (s === 'buy') {
			const other = clashWith(it);
			return other
				? t('{item}: {n} care, swaps out the {other}', { item, n: it.price, other: t(ITEM[other].label) })
				: t('{item}: tap to buy for {n} care', { item, n: it.price });
		}
		if (s === 'swap') return t('{item}: swaps out the {other}', { item, other: t(ITEM[clashWith(it)].label) });
		return t('{item}: tap to put on', { item });
	}

	// Pointing at (or focusing) a tile tries it on the pet in the meadow, and says what a tap does.
	let trying = $state.raw(/** @type {any} */ (null)); // raw: compared by identity with the tiles' items

	/** Owned: put on or take off. Not yet: buy it (with an undo) when there are leaves enough. */
	function pick(it) {
		if (stateOf(it) === 'poor') {
			sfx.tap();
			return;
		}
		if (hub.owns(it.id)) {
			hub.wear(it.id);
			sfx.tap();
			return;
		}
		const undo = hub.buy(it.id);
		if (!undo) return;
		hop++;
		sfx.goal();
		toast(t('{name} got the {item}', { name, item: t(it.label) }), { action: { label: t('undo'), run: undo } });
	}
	/** The outfit it has on now, with that one thing put on too. */
	const tryOn = (it) =>
		it.slot === 'color' ? { color: it.id, on: pet.wear.on } : { color: pet.wear.color, on: wearing(it) ? pet.wear.on : putOn(pet.wear.on, it.id) };

	// ---- Test tab: dev server only, never on the live site ----
	const FEELINGS = ['happy', 'okay', 'comfort', 'sleepy', 'hungry', 'thirsty', 'lonely', 'bored', 'frozen'];
	/** Change the real pet: stats as they are this moment, then the patch. */
	function setPet(patch) {
		const p = hub.data.pet;
		Object.assign(p, { food: Math.round(v.food), joy: Math.round(v.joy), at: Date.now() }, patch);
		preview = null;
		now = Date.now();
	}
	const TESTS = [
		{ label: '+100 care', run: () => setPet({ treats: Math.min(MAX_TREATS, pet.treats + 100) }) },
		{ label: 'no care', run: () => setPet({ treats: 0 }) },
		{ label: 'full', run: () => setPet({ food: 100, joy: 100 }) },
		{ label: 'hungry', run: () => setPet({ food: 15 }) },
		{ label: 'lonely', run: () => setPet({ food: 80, joy: 15 }) },
		{ label: 'thirsty', run: () => setPet({ water: 12 }) },
		{ label: 'bored', run: () => setPet({ fun: 8 }) },
		// Moves its real hours so it's asleep now, or awake now ("reset pet" puts them back).
		{ label: 'bedtime now', run: () => hub.setPetSleep(hub.hour, (hub.hour + 1) % 24) },
		{ label: 'awake now', run: () => hub.setPetSleep((hub.hour + 2) % 24, (hub.hour + 3) % 24) },
		{
			label: 'new character',
			run: () => {
				const r = (n) => Math.floor(Math.random() * n);
				const log = { feeds: 10 + r(30), waters: r(30), pats: r(40), plays: r(120), frozen: r(3) };
				const styles = Object.keys(STYLES);
				const seen = Object.fromEntries(styles.map((s) => [s, r(20)]));
				const p = { ...$state.snapshot(hub.data.pet), log, seen, born: Date.now() };
				setPet({ log, seen, born: p.born, traits: traitsOf(p), care: Math.max(pet.care, STAGES[1].at) });
			}
		},
		{ label: 'freeze', run: () => setPet({ food: 0, joy: 30 }) },
		{ label: '3 days away', run: () => setPet({ at: Date.now() - 72 * 3_600_000 }) },
		{ label: 'next stage', run: () => setPet({ care: STAGES[(stage.id + 1) % STAGES.length].at }) },
		{ label: 'earn +1', run: () => (hub.petGain = { n: 1, at: Date.now() }) },
		{ label: 'reset pet', run: () => ((hub.data.pet = emptyPet()), (preview = null), (draft = '')) }
	];
	const pct = (x) => `${Math.round(x)}%`;
</script>

<svelte:head><title>{name}</title></svelte:head>

<!-- Its name, big, like every page's title (and you rename it right there). -->
<header class="hero">
	<input
		class="headline name-input"
		bind:value={draft}
		placeholder={t('momo')}
		maxlength="24"
		aria-label={t('name your pet')}
		autocomplete="off"
		data-1p-ignore
		data-lpignore="true"
		data-form-type="other"
		onblur={rename}
		onkeydown={(e) => e.key === 'Enter' && /** @type {HTMLInputElement} */ (e.currentTarget).blur()}
	/>
	<div class="hero-bar">
		<span class="chip balance tabular" data-tip={EARN.map((e) => `+${e.n} ${t(e.what)}`).join(' · ')}>{t('{n} care', { n: treats })}</span>
		<button
			class="chip roam"
			aria-pressed={pet.roam}
			data-tip={pet.roam ? t('call {name} back to the badge', { name }) : t('let {name} wander the page', { name })}
			onclick={() => (hub.data.pet.roam = !pet.roam)}
		>
			{t('roams the hub')}
		</button>
	</div>
</header>

<!-- Its own little world. -->
{#if mounted}
	<Playground
		{feeling}
		stage={stage.id}
		wear={trying ? tryOn(trying) : pet.wear}
		{name}
		{line}
		{hop}
		{hearts}
		{treat}
		{drink}
		water={v.level}
		{asleep}
		{daypart}
		traits={pet.traits}
		wish=""
		onplay={played}
		focus={!!trying}
		caption={trying ? sayOf(trying) : ''}
	/>
{:else}
	<div class="playground-space"></div>
{/if}

<!-- Care: how it's doing, one meter, and one button to give it Care. -->
<div class="care-bar">
	<button class="btn btn-primary give" disabled={treats < 1 || full} onclick={give}>
		{v.frozen ? t('warm them up') : t('give care')}
	</button>
	<div class="meter" aria-label={t('how cared for, {n}', { n: pct(v.level) })}>
		<span class="meter-line">{line}</span>
		<span class="lvl" aria-hidden="true"><span class:low={v.level < 25} style:width={pct(v.level)}></span></span>
	</div>
</div>

<section class="wardrobe" aria-label={t('wardrobe')}>
	<h2 class="section-title">{t('wardrobe')}</h2>
	<div class="slots" role="tablist" aria-label={t('wardrobe')}>
		{#each GROUPS as g}
			<button role="tab" aria-selected={slot === g.slot} onclick={() => (slot = g.slot)}>
				{t(g.label)}{#if onIn(g.slot)}<i class="worn" aria-hidden="true"></i>{/if}
			</button>
		{/each}
	</div>
	{#key slot}
		<div class="tiles" in:fade={{ duration: DUR.fast }}>
			{#each WARDROBE.filter((w) => w.slot === slot) as it (it.id)}
				{@const s = stateOf(it)}
				<button
					class="tile {s}"
					aria-disabled={s === 'poor'}
					aria-pressed={s === 'on'}
					aria-label={sayOf(it)}
					onclick={() => pick(it)}
					onpointerenter={() => (trying = it)}
					onpointerleave={() => trying === it && (trying = null)}
					onfocus={() => (trying = it)}
					onblur={() => trying === it && (trying = null)}
				>
					<Critter feeling="happy" stage={2} size={96} still={trying !== it} wear={it.slot === 'color' ? { color: it.id } : { color: pet.wear.color, on: [it.id] }} />
					{#if s === 'on'}
						<span class="tag on" aria-hidden="true"><Icon name="check" size={12} /></span>
					{:else if s === 'buy' || s === 'poor'}
						<span class="tag tabular">{it.price}</span>
					{/if}
				</button>
			{/each}
		</div>
	{/key}
	{#if slot !== 'color'}
		<button class="undress" disabled={!pet.wear.on.length} onclick={() => (hub.undress(), sfx.tap())}>{t('take all off')}</button>
	{/if}
</section>

{#if dev}
	<!-- Dev server only, never on the live site. -->
	<details class="test">
		<summary>test</summary>
		<p class="group">states · {Math.round(v.food)} fed · {Math.round(v.joy)} happy · care {pet.care} · click one to show it in the meadow</p>
		<div class="states">
			{#each STAGES as s}
				{#each FEELINGS as f}
					<button class="state" class:on={preview === f && stage.id === s.id} data-tip="{f}, {s.label}" onclick={() => (preview = preview === f ? null : f)}>
						<Critter feeling={/** @type {any} */ (f)} stage={s.id} size={44} wear={pet.wear} still />
					</button>
				{/each}
			{/each}
		</div>
		<p class="group">poses</p>
		<div class="states">
			{#each ['stand', 'walk', 'sit', 'sleep', 'air'] as p}
				<span class="state" data-tip={p}><Critter feeling="happy" stage={2} size={56} wear={pet.wear} pose={/** @type {any} */ (p)} /></span>
			{/each}
		</div>
		<p class="group">set the real pet</p>
		<div class="test-btns">
			{#each TESTS as b}<button onclick={b.run}>{b.label}</button>{/each}
		</div>
	</details>
{/if}

<style>
	/* ---- Hero: like every page, with the name as its title ---- */
	.hero {
		margin-bottom: var(--space-10);
	}
	.name-input {
		display: block;
		width: 100%;
		margin-left: calc(-1 * var(--space-2));
		padding: 0 var(--space-2);
		border: 0;
		border-radius: var(--radius-md);
		background: transparent;
		color: var(--c-text);
	}
	.name-input::placeholder {
		color: var(--c-text);
	}
	.name-input:hover {
		background: var(--tint);
	}
	.name-input:focus {
		outline: none;
		background: var(--c-accent-field);
	}
	.hero-bar {
		margin-top: var(--space-6);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		height: 40px;
		padding: 0 var(--space-4) 0 var(--space-3);
		border-radius: var(--radius-full);
		background: var(--c-surface);
		font-size: var(--text-md);
		font-weight: var(--weight-semibold);
		color: var(--c-text);
	}
	.chip :global(svg) {
		color: var(--c-accent);
	}
	.roam {
		font-weight: var(--weight-medium);
		color: var(--c-text-3);
		transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
	}
	.roam :global(svg) {
		color: inherit;
	}
	.roam:hover {
		color: var(--c-text);
		background: var(--c-surface-hover);
	}
	.roam[aria-pressed='true'] {
		color: var(--c-text);
	}
	.roam[aria-pressed='true'] :global(svg) {
		color: var(--c-accent);
	}
	.playground-space {
		height: clamp(340px, 54vh, 540px);
	}
	@media (max-width: 560px) {
		.playground-space {
			height: 280px;
		}
	}

	/* ---- Care: one button and one meter, under the room ---- */
	.care-bar {
		display: flex;
		align-items: center;
		gap: var(--space-6);
		flex-wrap: wrap;
		margin-top: var(--space-5);
	}
	.meter {
		flex: 1;
		min-width: 220px;
		max-width: 420px;
		display: grid;
		gap: var(--space-2);
	}
	.meter-line {
		color: var(--c-text-2);
	}
	.lvl {
		display: block;
		height: 6px;
		border-radius: 3px;
		background: var(--c-surface-hover);
	}
	.lvl span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--c-accent);
		transition: width var(--dur-slow) var(--ease-out);
	}
	.lvl span.low {
		background: var(--c-danger);
	}
	.wardrobe {
		margin-top: var(--space-12);
	}
	.group {
		margin: var(--space-8) 0 var(--space-3);
		font-size: var(--text-sm);
		font-weight: var(--weight-semibold);
		color: var(--c-text-3);
	}

	/* ---- Wardrobe ---- */
	.slots {
		display: flex;
		gap: var(--space-2);
		margin: var(--space-4) 0 var(--space-5);
		border-bottom: 1px solid var(--c-line);
	}
	.slots button {
		position: relative;
		height: 42px;
		padding: 0 var(--space-4);
		margin-bottom: -1px;
		border-bottom: 2px solid transparent;
		font-size: var(--text-md);
		font-weight: var(--weight-medium);
		color: var(--c-text-3);
		transition: color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
	}
	.slots button:hover {
		color: var(--c-text);
	}
	.slots [aria-selected='true'] {
		color: var(--c-text);
		border-bottom-color: var(--c-accent);
	}
	/* Something from this tab is on. */
	.worn {
		position: absolute;
		top: 10px;
		margin-left: 3px;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--c-accent);
	}
	.undress {
		display: block;
		margin: var(--space-5) auto 0;
		height: 34px;
		padding: 0 var(--space-4);
		border-radius: var(--radius-full);
		font-size: var(--text-sm);
		color: var(--c-text-3);
		transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
	}
	.undress:hover:not(:disabled) {
		color: var(--c-text);
		background: var(--c-surface-hover);
	}
	.undress:disabled {
		opacity: 0.4;
	}

	/* The page scrolls, so the grid just fills the width: as many as fit. */
	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: var(--space-3);
	}
	/* A tile shows what a tap would do: on (ringed, a tick), to buy (its price), would swap
	   out something already on (faded), or out of reach (grey). The meadow says it in words
	   while you point at one, and the pet there tries it on. */
	.tile {
		position: relative;
		display: grid;
		justify-items: center;
		gap: var(--space-1);
		min-width: 0;
		padding: var(--space-4) var(--space-2) var(--space-3);
		border-radius: var(--radius-md);
		background: var(--c-surface);
		box-shadow: inset 0 0 0 2px transparent;
		transition:
			background-color var(--dur-fast) var(--ease-out),
			box-shadow var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}
	.tile :global(.critter) {
		transition: opacity var(--dur-fast) var(--ease-out), filter var(--dur-fast) var(--ease-out);
	}
	.tile:hover:not(.poor),
	.tile:focus-visible {
		background: var(--c-surface-hover);
	}
	.tile:active:not(.poor) {
		transform: var(--press);
	}
	.tile.on {
		background: var(--c-accent-soft);
		box-shadow: inset 0 0 0 2px var(--c-accent);
	}
	.tile.swap :global(.critter) {
		opacity: 0.45;
	}
	.tile.swap:hover :global(.critter),
	.tile.swap:focus-visible :global(.critter) {
		opacity: 1;
	}
	.tile.poor {
		cursor: not-allowed;
	}
	/* Not yours yet: greyed, whether or not you have the leaves. One you can afford comes into
	   colour while you point at it; its price tag says it's within reach. */
	.tile.buy :global(.critter),
	.tile.poor :global(.critter) {
		opacity: 0.35;
		filter: grayscale(1);
	}
	.tile.buy:hover :global(.critter),
	.tile.buy:focus-visible :global(.critter) {
		opacity: 1;
		filter: none;
	}
	.tag {
		position: absolute;
		top: 8px;
		right: 8px;
		display: inline-flex;
		align-items: center;
		gap: 2px;
		height: 20px;
		padding: 0 6px;
		border-radius: var(--radius-full);
		background: var(--c-bg);
		font-size: 12px;
		font-weight: var(--weight-semibold);
		color: var(--c-text-2);
	}
	.tag :global(svg) {
		color: var(--c-accent);
	}
	.tag.on {
		width: 20px;
		padding: 0;
		justify-content: center;
		background: var(--c-accent);
	}
	.tag.on :global(svg) {
		color: var(--c-on-accent);
	}
	.tag.on :global(svg) {
		color: var(--c-on-accent);
	}
	.tile.buy .tag {
		background: var(--c-accent-soft);
		color: var(--c-accent);
	}
	.tile.poor .tag {
		color: var(--c-text-3);
	}
	.tile.poor .tag :global(svg) {
		color: var(--c-text-3);
	}

	/* ---- Test (dev only) ---- */
	.test {
		margin-top: var(--space-16);
		padding-top: var(--space-6);
		border-top: 1px solid var(--c-line);
	}
	.test summary {
		cursor: pointer;
		font-size: var(--text-sm);
		font-weight: var(--weight-semibold);
		color: var(--c-text-3);
	}
	.states {
		display: grid;
		grid-template-columns: repeat(9, minmax(0, 1fr));
		max-width: 780px;
		gap: var(--space-1);
	}
	.state {
		display: grid;
		place-items: center;
		padding: var(--space-1) 0;
		border-radius: var(--radius-sm);
	}
	.state:hover {
		background: var(--c-surface-hover);
	}
	.state.on {
		box-shadow: inset 0 0 0 2px var(--c-accent);
	}
	.test-btns {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.test-btns button {
		height: 30px;
		padding: 0 var(--space-3);
		border-radius: var(--radius-full);
		background: var(--c-surface);
		font-size: var(--text-sm);
		color: var(--c-text-2);
	}
	.test-btns button:hover {
		background: var(--c-surface-hover);
		color: var(--c-text);
	}

	@container page (max-width: 640px) {
		.hero {
			margin-bottom: var(--space-6);
		}
		.hero-bar {
			margin-top: var(--space-4);
		}
		.slots {
			overflow-x: auto;
			scrollbar-width: none;
		}
		.slots button {
			flex: 1;
			padding: 0 var(--space-2);
		}
		.give {
			width: 100%;
		}
	}
	@container page (max-width: 480px) {
		.tiles {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: var(--space-2);
		}
		.tile {
			padding: var(--space-2) var(--space-1);
		}
		/* Three to a row must fit a phone: the little pets shrink with their tiles. */
		.tile :global(.critter) {
			width: 100%;
			max-width: 96px;
			height: auto;
		}
	}
</style>
