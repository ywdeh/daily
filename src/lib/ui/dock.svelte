<script>
	// The dock, floating at the bottom in the middle: the two places, talking with the wisp,
	// and settings in one pill, and a red dot in it only when saving fails. When the saved
	// state changed in another tab, this one stops and offers a reload.
	// Buttons, not links: nothing to drag off by a quick click, no address shown on hover.
	import { page, navigating } from '$app/state';
	import { goto, preloadData } from '$app/navigation';
	import Icon from './icon.svelte';
	import { glide } from './glide.js';
	import { places, settings_place } from './places.js';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { session, close_session } from '#lib/learn/session.svelte.js';
	import { tutor } from '#lib/tutor/tutor.svelte.js';
	import { t } from './words.svelte.js';

	const app = get_app();
	// The highlight moves at once, before the next page is in.
	const here = $derived(navigating.to?.url.pathname ?? page.url.pathname);
	const current = (href) => (here === href && !session.current ? 'page' : undefined);

	function go(href) {
		if (session.current) close_session();
		goto(href);
	}
</script>

<nav class="dock has_glide" aria-label={t('main')} use:glide={'[aria-current="page"]'}>
	{#each places as place}
		<button
			class="place"
			aria-current={current(place.href)}
			data-tip={t(place.label)}
			data-key="shift {place.key}"
			onpointerenter={() => preloadData(place.href)}
			onclick={() => go(place.href)}>{t(place.label)}</button
		>
	{/each}
	<button class="place gear talk" data-wisp-opener aria-pressed={tutor.open} aria-label={t('talk with the wisp')} data-tip={t('talk')} data-key="shift 3" onclick={() => tutor.toggle()}><Icon name="talk" size={22} /></button>
	<button
		class="place gear"
		aria-current={current(settings_place.href)}
		aria-label={t('settings')}
		data-tip={t('settings')}
		data-key="shift {settings_place.key}"
		onpointerenter={() => preloadData(settings_place.href)}
		onclick={() => go(settings_place.href)}
		><Icon name="settings" size={22} />{#if app.status === 'error'}<span class="problem" role="status" aria-label={t('not saved, retrying')}></span>{/if}</button
	>
</nav>

{#if app.halted}
	<div class="halt" role="alertdialog" aria-modal="true" aria-labelledby="halt_title">
		<div class="halt_card">
			<p id="halt_title">{app.status === 'paused' ? t('open in another tab') : t('changed elsewhere')}</p>
			<button class="button primary" onclick={() => location.reload()}>{app.status === 'paused' ? t('use here') : t('reload')}</button>
		</div>
	</div>
{/if}

<style>
	.dock {
		position: fixed;
		left: 50%;
		bottom: var(--space_6);
		z-index: 20;
		translate: -50% 0;
		display: flex;
		gap: 2px;
		padding: 4px;
		border-radius: var(--radius_full);
		background: color-mix(in srgb, var(--surface) 82%, transparent);
		box-shadow: var(--shadow);
		backdrop-filter: blur(16px) saturate(1.3);
		-webkit-backdrop-filter: blur(16px) saturate(1.3);
	}
	.place {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: var(--control);
		padding: 0 var(--space_5);
		border-radius: var(--radius_full);
		color: var(--text_2);
		font-weight: 500;
		transition: color var(--fast) var(--ease);
	}
	.place:hover,
	.place[aria-current='page'],
	.place[aria-pressed='true'] {
		color: var(--text);
	}
	/* Talking: a highlight of its own grows in behind it, beside the page's. */
	.talk::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		border-radius: inherit;
		background: var(--surface_hover);
		opacity: 0;
		scale: 0.5;
		transition:
			opacity var(--fast) var(--ease),
			scale var(--base) var(--ease);
	}
	.talk[aria-pressed='true']::before {
		opacity: 1;
		scale: 1;
	}
	.gear {
		width: var(--control);
		padding: 0;
	}
	.problem {
		position: absolute;
		top: 8px;
		right: 8px;
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--bad);
	}
	.halt {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: grid;
		place-items: center;
		padding: var(--space_6);
		background: color-mix(in srgb, var(--background) 72%, transparent);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		animation: fade_in var(--base) var(--ease) both;
	}
	.halt_card {
		display: flex;
		align-items: center;
		gap: var(--space_5);
		padding: var(--space_2) var(--space_2) var(--space_2) var(--space_6);
		border-radius: var(--radius_full);
		background: var(--surface);
		box-shadow: var(--shadow);
	}
	@keyframes fade_in {
		from {
			opacity: 0;
		}
	}
	@media (max-width: 640px) {
		.dock {
			bottom: calc(var(--space_4) + env(safe-area-inset-bottom));
		}
	}
</style>
