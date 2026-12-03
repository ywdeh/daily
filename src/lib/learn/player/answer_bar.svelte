<script>
	// After an answer, right under it: how it went, the right answer when it wasn't, a way
	// to ask the wisp about it (it comes over beside the panel to explain), and on you go.
	import { tutor } from '#lib/tutor/tutor.svelte.js';
	import { t, words } from '#lib/ui/words.svelte.js';

	let { feedback, course, item, on_continue } = $props();

	const verdicts = { right: 'right', close: 'almost, mind the letters', wrong: 'not quite' };
	const ask_in = { en: '', ru: ' Answer in Russian.' };
	const focus = (node) => node.focus({ preventScroll: true });

	/** @param {MouseEvent} event */
	function ask(event) {
		const panel = /** @type {HTMLElement} */ (event.currentTarget).closest('.feedback')?.getBoundingClientRect();
		const what = item.reading ? `how to read "${item.text}"` : `"${item.text}" (${item.meaning})`;
		const missed = feedback.result === 'right' ? '' : ' I got it wrong.';
		// Just past the panel's corner, so what it says opens under the panel.
		const spot = panel ? { x: Math.min(innerWidth - 60, panel.right + 40), y: panel.bottom + 30 } : null;
		// Asked in English (it's said for you), answered in the app's language.
		tutor.ask(course.id, `Explain ${what} briefly: what it means, how it's used, and one more example.${missed}${ask_in[words.language]}`, { spot, shown: t('what about {text}?', { text: item.text }) });
	}
</script>

<div class="feedback {feedback.result}" role="status">
	<div>
		<p class="verdict">{t(verdicts[feedback.result])}</p>
		{#if feedback.result !== 'right'}<p class="answer copy" lang={course.voice}>{feedback.answer}</p>{/if}
	</div>
	<div class="actions">
		<button class="button ask" onclick={ask} disabled={tutor.busy}>{t('ask about it')}</button>
		<button class="button primary" use:focus onclick={on_continue}>{t('continue')} <span class="kbd">enter</span></button>
	</div>
</div>

<style>
	.feedback {
		--panel: var(--accent);
		width: 100%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space_5);
		padding: var(--space_3) var(--space_3) var(--space_3) var(--space_6);
		border-radius: var(--radius_large);
		background: var(--accent_soft);
		color: var(--panel);
		animation: rise var(--base) var(--ease) both;
	}
	.wrong {
		--panel: var(--bad);
		background: var(--bad_soft);
	}
	.actions {
		display: flex;
		gap: var(--space_2);
	}
	.ask {
		background: transparent;
		color: var(--panel);
	}
	.primary {
		background: var(--panel);
		color: var(--background);
	}
	.primary:hover:not(:disabled) {
		background: color-mix(in srgb, var(--panel) 85%, var(--text));
		color: var(--background);
	}
	.verdict {
		font-size: var(--text_large);
		font-weight: 600;
	}
	/* The answer, the thing to remember, stays the brightest text in the panel. */
	.answer {
		margin-top: var(--space_1);
		color: var(--text);
		font-size: var(--text_large);
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	@media (max-width: 560px) {
		.feedback {
			flex-direction: column;
			align-items: stretch;
			padding: var(--space_4);
		}
		.actions > * {
			flex: 1;
		}
	}
</style>
