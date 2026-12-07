<script>
	// After an answer, right under it: how it went, the right answer when it wasn't, a way
	// to ask the wisp about it (it comes over beside the panel to explain), and on you go.
	import { tutor } from '#lib/tutor/tutor.svelte.js';
	import { t, words } from '#lib/ui/words.svelte.js';

	let { feedback, course, step, item, on_continue } = $props();

	const verdicts = { right: 'right', close: 'almost, mind the letters', wrong: 'not quite' };
	const ask_in = { en: '', ru: ' Answer in Russian.' };
	const focus = (node) => node.focus({ preventScroll: true });
	// On a short screen it can come in below the fold, under the dock: brought up into view.
	const into_view = (node) => {
		requestAnimationFrame(() => node.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
	};

	/** What the step asked, in a few words. */
	function task() {
		switch (step.kind) {
			case 'pick':
				return item.reading ? `choose how "${item.text}" is read` : `choose what "${item.text}" means`;
			case 'pick_text':
				return `choose the ${course.name} for "${item.meaning}"`;
			case 'type':
				return `write "${item.meaning}" in ${course.name}`;
			case 'gap':
				return `fill the gap in "${step.before}___${step.after}"`;
			case 'tiles':
				return `build "${item.meaning}" in ${course.name} from word tiles`;
			default:
				return `work with "${item.text}" (${item.meaning})`;
		}
	}

	/** @param {MouseEvent} event */
	function ask(event) {
		const panel = /** @type {HTMLElement} */ (event.currentTarget).closest('.feedback')?.getBoundingClientRect();
		// Just past the panel's corner, so what it says opens under the panel.
		const spot = panel ? { x: Math.min(innerWidth - 60, panel.right + 40), y: panel.bottom + 30 } : null;
		const given = feedback.given ?? '';
		const what = item.reading ? `how to read "${item.text}"` : `"${item.text}" (${item.meaning})`;
		// Asked in English (it's said for you), answered in the app's language. Right, it
		// explains the thing; not, it explains what was off in what you gave.
		const question =
			feedback.result === 'right'
				? `In my ${course.name} lesson I had to ${task()}, and got it right. Explain ${what} briefly: what it means, how it's used, and one more example.`
				: `In my ${course.name} lesson I had to ${task()}. I answered "${given}", but the right answer is "${feedback.answer}"${feedback.result === 'close' ? ' (it counted as almost right)' : ''}. Tell me briefly what was wrong in mine and why, and how to remember the right one.`;
		const shown = feedback.result === 'right' || !given ? t('what about {text}?', { text: item.text }) : t('why not "{given}"?', { given });
		tutor.ask(question + ask_in[words.language], { spot, shown });
	}
</script>

<div class="feedback {feedback.result}" role="status" {@attach into_view}>
	<div>
		<p class="verdict">{t(verdicts[feedback.result])}</p>
		{#if feedback.result !== 'right'}<p class="answer copy" lang={course.voice}>{feedback.answer}</p>{/if}
	</div>
	<div class="actions">
		<button class="button ask" data-wisp-opener onclick={ask} disabled={tutor.busy}>{t('ask about it')}</button>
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
		/* Scrolled to, it stops clear of the dock. */
		scroll-margin-bottom: calc(var(--control) + var(--space_12) + env(safe-area-inset-bottom));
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
			min-width: 0;
			padding: 0 var(--space_4);
		}
		/* No key to press on a phone. */
		.kbd {
			display: none;
		}
	}
</style>
