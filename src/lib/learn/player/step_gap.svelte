<script>
	// Fill the gap: its sentence with it cut out, what it means as the hint; type it in.
	import { check_answer } from '../check_answer.js';
	import { t } from '#lib/ui/words.svelte.js';

	let { step, course, feedback, on_answer } = $props();
	let typed = $state('');
	/** @type {HTMLInputElement} */
	let field;

	function submit(event) {
		event.preventDefault();
		event.stopPropagation();
		if (feedback || !typed.trim()) return;
		on_answer(check_answer(typed, step.item));
	}

	$effect(() => {
		requestAnimationFrame(() => field?.focus({ preventScroll: true }));
	});
</script>

<p class="ask">{t('fill the gap')}</p>
<h2 class="sentence copy" lang={course.voice}>
	{step.before}<span class="gap" class:filled={!!feedback} class:wrong={feedback?.result === 'wrong'}>{feedback ? (feedback.result === 'wrong' ? feedback.answer : typed) : ''}</span>{step.after}
</h2>
<p class="hint copy">{step.item.meaning}</p>

<form class="write" onsubmit={submit}>
	<input
		bind:this={field}
		bind:value={typed}
		class="input"
		class:right={feedback && feedback.result !== 'wrong'}
		class:wrong={feedback?.result === 'wrong'}
		readonly={!!feedback}
		autocomplete="off"
		autocapitalize="none"
		spellcheck="false"
		placeholder={t('the missing words')}
		lang={course.voice}
		aria-label={t('your answer')}
		onkeydown={(event) => event.key === 'Enter' && !event.defaultPrevented && submit(event)}
	/>
	{#if !feedback}<button class="button primary" disabled={!typed.trim()}>{t('check')}</button>{/if}
</form>

<style>
	.sentence {
		margin-left: var(--optical_edge);
		font-size: var(--text_big);
		font-weight: 600;
		letter-spacing: var(--tracking_big);
		line-height: 1.3;
		text-wrap: pretty;
	}
	/* The gap: a line to fill; filled, the answer in its place. */
	.gap {
		display: inline-block;
		min-width: 4em;
		padding: 0 var(--space_1);
		border-bottom: 2px solid var(--line);
		color: var(--accent);
		transition: border-color var(--fast) var(--ease);
	}
	.gap.filled {
		min-width: 0;
		border-bottom-color: transparent;
	}
	.gap.wrong {
		color: var(--bad);
	}
	.hint {
		font-size: var(--text_large);
		color: var(--text_2);
	}
	.write {
		width: 100%;
		display: flex;
		gap: var(--space_3);
		margin-top: var(--space_4);
	}
	.input {
		font-size: var(--text_large);
	}
	.input.right,
	.input.right:focus {
		background: var(--accent_soft);
		color: var(--accent);
	}
	.input.wrong,
	.input.wrong:focus {
		background: var(--bad_soft);
		color: var(--bad);
	}
</style>
