<script>
	// The pet in the top bar: a small spot for it and your leaves. Tap it for the pet's own
	// page (routes/(app)/pet). Leaves come from the rest of the hub (see hub.svelte.js, "the pet").
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { goto, preloadData } from '$app/navigation';
	import { getHub } from '#lib/hub.svelte.js';
	import { vitals, stageOf, feelingOf, LINES } from '#lib/pet.js';
	import { t } from '#lib/i18n.svelte.js';
	import Icon from './Icon.svelte';
	import PetActor from './PetActor.svelte';
	import { setFavicon } from '#lib/favicon.js';

	const hub = getHub();

	// Its stats are worked out from the clock: a tick keeps them current.
	let now = $state(Date.now());
	// Drawn only in the browser: how it looks depends on the time here.
	let mounted = $state(false);
	/** @type {HTMLElement | undefined} The pet's spot in the badge. */
	let anchor = $state();
	onMount(() => {
		mounted = true;
		now = Date.now();
		const id = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(id);
	});

	const pet = $derived(hub.data.pet);
	const v = $derived(vitals(pet, now));
	const stage = $derived(stageOf(pet.care));
	const feeling = $derived(feelingOf(v, hub.hour, hub.entry(hub.today)?.mood ?? null, pet.sleep));
	const name = $derived(pet.name || t('momo'));
	const treats = $derived(pet.treats);
	const line = $derived(t(LINES[feeling], { name }));
	// Its own page: the badge shows as current.
	const here = $derived(page.url.pathname === '/pet');

	// ---- Little reactions: a hop and "+n" when leaves come in ----
	let hop = $state(0);
	let gain = $state(0);
	$effect(() => {
		const g = hub.petGain;
		if (!g.at) return;
		untrack(() => {
			hop++;
			gain = g.n;
		});
	});
	// The tab icon: this same pet, as it is here (see favicon.js). Redrawn a moment after a
	// change, once a theme or accent fade has settled, so it takes the colour it ends on.
	$effect(() => {
		const look = { feeling, stage: stage.id, wear: $state.snapshot(pet.wear) };
		hub.accent;
		hub.data.settings.theme;
		const id = setTimeout(() => setFavicon(look), 500);
		return () => clearTimeout(id);
	});
	// Fed or petted on its page: the stats change, so look again now.
	$effect(() => {
		pet.at;
		untrack(() => (now = Date.now()));
	});
</script>

{#if mounted}
	<div class="pet">
		<button
			class="face"
			aria-current={here ? 'page' : undefined}
			aria-label={t('your pet, {name}', { name })}
			data-tip={here ? undefined : line}
			onpointerenter={() => preloadData('/pet')}
			onclick={() => goto('/pet')}
		>
			<!-- Its home: empty here, the pet itself (PetActor) sits in it or wanders off from it. -->
			<span class="mini" bind:this={anchor}></span>
			<span class="treats tabular">{t('{n} care', { n: treats })}</span>
			{#key hop}
				{#if gain > 0}<span class="gain tabular" aria-hidden="true">+{gain}</span>{/if}
			{/key}
		</button>

		<!-- On its own page it's out playing in its meadow, so the badge just keeps its spot. -->
		{#if anchor && !here}
			<PetActor {feeling} stage={stage.id} wear={pet.wear} {name} {line} {hop} roam={pet.roam} frozen={v.frozen} {anchor} />
		{/if}
	</div>
{/if}

<style>
	.pet {
		position: relative;
	}
	/* Same pill as the others in the bar. */
	.face {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		height: calc(var(--control) + 8px);
		padding: 0 var(--space-4) 0 var(--space-2);
		border-radius: var(--radius-full);
		background: color-mix(in srgb, var(--c-surface) 82%, transparent);
		backdrop-filter: blur(16px) saturate(1.3);
		-webkit-backdrop-filter: blur(16px) saturate(1.3);
		color: var(--c-text-2);
		transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out);
	}
	.face:hover,
	.face[aria-current='page'] {
		color: var(--c-text);
		background: var(--c-surface-hover);
	}
	.face:active {
		transform: var(--press);
	}
	/* Its spot: a little cushion, so the badge looks waiting rather than empty while it's out. */
	.mini {
		display: block;
		width: 56px;
		height: 44px;
		margin-left: -4px;
		background: radial-gradient(ellipse 22px 5px at 50% 40px, var(--c-accent-soft) 0 92%, transparent 100%);
	}
	.treats {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		font-size: var(--text-base);
		font-weight: var(--weight-semibold);
	}
	/* Leaves wear the hub's accent, like everything else that counts. */
	.gain {
		position: absolute;
		left: 50%;
		top: -6px;
		font-size: var(--text-sm);
		font-weight: var(--weight-bold);
		color: var(--c-accent);
		pointer-events: none;
		animation: rise 1.2s var(--ease-out) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			translate: -50% 6px;
		}
		25% {
			opacity: 1;
		}
		to {
			opacity: 0;
			translate: -50% -18px;
		}
	}
	@media (max-width: 680px) {
		.face {
			padding-right: var(--space-3);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.gain {
			animation: none;
			opacity: 0;
		}
	}
</style>
