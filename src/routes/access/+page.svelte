<script>
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { i18n, t } from '#lib/i18n.svelte.js';

	let { data, form } = $props();

	let busy = $state(false);
	let shakeKey = $state(0);

	$effect(() => {
		if (form?.error) shakeKey++;
	});

	onMount(() => {
		const lang = localStorage.getItem('hub-lang');
		if (lang) i18n.lang = lang;
	});

	const submit = () => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	};
</script>

<svelte:head><title>{t('Sign in').toLowerCase()}</title></svelte:head>

<main>
	{#key shakeKey}
		<form method="POST" action="?/login" use:enhance={submit} class="box" class:shake={shakeKey > 0}>
			<h1 class="headline">{t('Welcome back')}</h1>

			<div class="field">
				<label class="label" for="name">{t('Name')}</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" id="name" class="input" name="who" autocapitalize="none" spellcheck="false" value={form?.name ?? ''} required autofocus />
			</div>

			<div class="field">
				<label class="label" for="pw">{t('Access code')}</label>
				<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" id="pw" class="input" name="code" autocapitalize="none" spellcheck="false" />
			</div>

			{#if form?.error}
				<p class="error" role="alert"><Icon name="alert" /> {t(form.error)}</p>
			{/if}

			<button class="btn btn-primary btn-block" disabled={busy}>
				{#if busy}<span class="spinner" aria-hidden="true"></span>{/if}
				{t('Sign in')}
			</button>
			<button class="btn btn-ghost btn-block" formaction="?/guest" formnovalidate disabled={busy}>{t('Continue as guest')}</button>
		</form>
	{/key}
</main>
<style>
	main {
		position: relative;
		min-height: 100dvh;
		display: grid;
		place-items: center;
		padding: var(--space-6);
	}
	/* No card: the form sits directly on the soil, left-aligned in a narrow column. */
	.box {
		width: min(360px, 100%);
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}
	.headline {
		margin: 0 0 var(--space-6);
		font-size: var(--text-2xl);
		letter-spacing: var(--track-2xl);
	}
	.field {
		display: grid;
	}
	.error {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		color: var(--c-danger);
		background: var(--c-danger-soft);
		padding: var(--space-3) var(--space-4);
		border-radius: var(--radius-full);
		animation: fade-in var(--dur-base) var(--ease-out);
	}
	.btn-primary {
		margin-top: var(--space-2);
	}
	.btn-ghost {
		margin-top: calc(var(--space-2) * -1);
	}
	.spinner {
		width: 14px;
		height: 14px;
		border-radius: 50%;
		border: 2px solid currentColor;
		border-right-color: transparent;
		animation: spin 700ms linear infinite;
	}
</style>
