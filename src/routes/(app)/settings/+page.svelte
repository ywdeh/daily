<script>
	import ChoiceRow from '#lib/ui/choice_row.svelte';
	import HoldButton from '#lib/ui/hold_button.svelte';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { time_ago } from '#lib/state/dates.js';
	import { t } from '#lib/ui/words.svelte.js';

	let { data } = $props();
	const app = get_app();
	const settings = app.data.settings;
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
		label={t('theme')}
		value={settings.theme}
		options={[
			{ value: 'system', label: t('device') },
			{ value: 'dark', label: t('night') },
			{ value: 'light', label: t('day') }
		]}
		on_choose={(value) => (settings.theme = value)}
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
</style>
