<script>
	import { enhance } from '$app/forms';
	import { shake } from '#lib/ui/motion.js';
	import { t, set_language } from '#lib/ui/words.svelte.js';

	let { data, form } = $props();
	// svelte-ignore state_referenced_locally
	set_language(data.language);
	let busy = $state(false);
	/** @type {HTMLFormElement | undefined} */
	let box = $state();

	$effect(() => {
		if (form?.error) shake(box);
	});

	const submit = () => {
		busy = true;
		return async ({ update }) => {
			await update({ reset: false });
			busy = false;
		};
	};
</script>

<svelte:head><title>{t('sign in')}</title></svelte:head>

<main>
	<form method="POST" use:enhance={submit} bind:this={box}>
		<!-- svelte-ignore a11y_autofocus -->
		<input class="input" name="name" placeholder={t('name')} aria-label={t('name')} value={form?.name ?? ''} autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus />
		<input class="input" name="code" type="password" placeholder={t('access code')} aria-label={t('access code')} autocomplete="current-password" required />
		{#if form?.error}<p class="error" role="alert">{t(form.error, form)}</p>{/if}
		<button class="button primary" disabled={busy}>{t('sign in')}</button>
	</form>
</main>

<style>
	main {
		min-height: 100dvh;
		display: grid;
		place-items: center;
		padding: var(--space_6);
	}
	form {
		width: min(340px, 100%);
		display: grid;
		gap: var(--space_3);
	}
	.error {
		padding: var(--space_3) var(--space_5);
		border-radius: var(--radius_full);
		background: var(--bad_soft);
		color: var(--bad);
		font-size: var(--text_small);
	}
	.primary {
		margin-top: var(--space_2);
	}
</style>
