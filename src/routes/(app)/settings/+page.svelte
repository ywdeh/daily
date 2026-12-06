<script>
	import ChoiceRow from '#lib/ui/choice_row.svelte';
	import HoldButton from '#lib/ui/hold_button.svelte';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { time_ago } from '#lib/state/dates.js';
	import Icon from '#lib/ui/icon.svelte';
	import { t } from '#lib/ui/words.svelte.js';
	import { memory_of, most_facts } from '#lib/tutor/memory.js';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';

	let { data } = $props();
	const app = get_app();
	const settings = app.data.settings;
	// Made in the layout if the account's from before it; followed if the state's replaced.
	const memory = $derived(memory_of(app.data));
	/** @type {HTMLFormElement | undefined} */
	let form = $state();
	// How long since this build, kept current while the page is open.
	let now = $state(Date.now());
	const updated = $derived(time_ago(new Date(__built_at__), now));
	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(timer);
	});

	async function sign_out() {
		await app.save_now();
		form?.submit();
	}
</script>

<svelte:head><title>{t('settings')}</title></svelte:head>

<div class="settings">
	<!-- Each language by its own name, so it can be found whichever is on. -->
	<ChoiceRow
		label={t('language')}
		value={settings.language ?? 'en'}
		options={[
			{ value: 'en', label: 'english' },
			{ value: 'ru', label: 'русский' }
		]}
		on_choose={(value) => (settings.language = value)}
	/>
	<ChoiceRow
		label={t('sound')}
		value={settings.sound}
		options={[
			{ value: true, label: t('on') },
			{ value: false, label: t('off') }
		]}
		on_choose={(value) => (settings.sound = value)}
	/>
	<!-- What the wisp remembers about you: on or off, each fact to forget, or all of it. -->
	<section class="memory">
		<ChoiceRow
			label={t("wisp's memory")}
			value={memory.on}
			options={[
				{ value: true, label: t('on') },
				{ value: false, label: t('off') }
			]}
			on_choose={(value) => (memory.on = value)}
		/>
		{#if memory.facts.length}
			<ul class="facts">
				{#each memory.facts.toReversed() as fact (fact.at + fact.text)}
					<li animate:flip={{ duration: 200 }} out:fade={{ duration: 120 }}>
						<span>{fact.text}</span>
						<button
							class="icon_button"
							type="button"
							aria-label={t('forget this')}
							data-tip={t('forget this')}
							onclick={() => (memory.facts = memory.facts.filter((f) => f !== fact))}
						><Icon name="close" size={14} /></button>
					</li>
				{/each}
			</ul>
			<div class="forget_all">
				<span class="hint">{t('{count} of {most} kept', { count: memory.facts.length, most: most_facts })}</span>
				<HoldButton label={t('forget everything')} tone="danger" on_hold={() => (memory.facts = [])} />
			</div>
		{:else}
			<p class="hint">{memory.on ? t('nothing remembered yet') : t("it won't remember anything")}</p>
		{/if}
	</section>
	<form class="row" method="POST" action="/logout" bind:this={form}>
		<span class="label">{data.name}</span>
		<HoldButton label={t('sign out')} tone="danger" on_hold={sign_out} />
	</form>
	<p class="row updated"><span class="label">{t('updated')}</span><span>{updated}</span></p>
</div>

<style>
	.settings {
		max-width: 520px;
		margin: 0 auto;
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: var(--row);
		margin-top: var(--space_8);
	}
	.label {
		color: var(--text_2);
	}
	.updated {
		color: var(--text_3);
	}
	.memory {
		margin-top: var(--space_8);
	}
	.facts {
		display: grid;
		gap: 2px;
		margin-top: var(--space_3);
	}
	.facts li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space_3);
		padding: var(--space_2) var(--space_2) var(--space_2) var(--space_4);
		border-radius: var(--radius_small, 8px);
		background: var(--surface);
		line-height: 1.4;
	}
	.facts li:first-child {
		border-top-left-radius: var(--radius_large);
		border-top-right-radius: var(--radius_large);
	}
	.facts li:last-child {
		border-bottom-left-radius: var(--radius_large);
		border-bottom-right-radius: var(--radius_large);
	}
	.facts .icon_button {
		flex: none;
		width: 32px;
		height: 32px;
		color: var(--text_3);
	}
	.facts .icon_button:hover {
		color: var(--text);
	}
	.forget_all {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space_4);
		margin-top: var(--space_4);
	}
	.hint {
		margin-top: var(--space_3);
		color: var(--text_3);
		font-size: var(--text_small);
	}
	.forget_all .hint {
		margin-top: 0;
	}
</style>
