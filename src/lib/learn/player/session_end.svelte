<script>
	// The end of a session: how it went, and the next step when there is one.
	import Icon from '#lib/ui/icon.svelte';
	import { t } from '#lib/ui/words.svelte.js';

	let { mode, passed, right, asked, on_next, on_close } = $props();

	const headline = $derived(t(mode === 'checkpoint' ? (passed ? 'checkpoint passed' : 'nearly there') : mode === 'practice' ? 'practice done' : 'lesson done'));
	const score = $derived(
		t(mode === 'checkpoint' && !passed ? '{right} of {asked} right the first time, 8 of 10 passes' : '{right} of {asked} right the first time', { right, asked })
	);
	const focus = (node) => node.focus({ preventScroll: true });
</script>

<div class="end">
	<div class="badge" class:fail={!passed}><Icon name={passed ? 'check' : 'repeat'} size={40} /></div>
	<h2 class="headline">{headline}</h2>
	<p class="score">{score}</p>
	<div class="actions">
		{#if on_next}
			<button class="button primary" use:focus onclick={on_next}>{t('next lesson')}</button>
			<button class="button ghost" onclick={on_close}>{t('later')}</button>
		{:else}
			<button class="button primary" use:focus onclick={on_close}>{t('done')}</button>
		{/if}
	</div>
</div>

<style>
	.end {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space_4);
		padding-top: var(--space_8);
		text-align: center;
	}
	.badge {
		display: grid;
		place-items: center;
		width: 88px;
		height: 88px;
		border-radius: 50%;
		background: var(--accent_soft);
		color: var(--accent);
		--pop_size: 1.12;
		animation: pop var(--pop) var(--ease) both;
	}
	.badge.fail {
		background: var(--surface);
		color: var(--text_2);
	}
	.headline {
		font-size: var(--text_big);
		font-weight: 600;
		letter-spacing: var(--tracking_big);
	}
	.score {
		color: var(--text_2);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space_3);
		margin-top: var(--space_4);
	}
</style>
