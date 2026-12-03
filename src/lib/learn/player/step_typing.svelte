<script>
	// Write it: the meaning is shown, you type the phrase (or, for reading, how it's read).
	import { check_answer } from '../check_answer.js';
	import { t } from '#lib/ui/words.svelte.js';

	let { step, course, feedback, on_answer } = $props();
	let typed = $state('');
	/** @type {HTMLInputElement} */
	let field;

	const prompt = $derived(step.item.reading ? step.item.text : step.item.meaning);

	function submit(event) {
		event.preventDefault();
		event.stopPropagation();
		if (feedback || !typed.trim()) return;
		on_answer(check_answer(typed, step.item));
	}

	/** Put a letter where the cursor is, as typing would (so undo still works). */
	function insert(letter) {
		field.focus();
		if (!document.execCommand('insertText', false, letter)) {
			field.setRangeText(letter, field.selectionStart ?? typed.length, field.selectionEnd ?? typed.length, 'end');
			typed = field.value;
		}
	}

	$effect(() => {
		requestAnimationFrame(() => field?.focus({ preventScroll: true }));
	});
</script>

<p class="ask">{t(step.item.reading ? 'write it in latin letters' : `write it in ${course.name}`)}</p>
<h2 class="prompt copy" lang={step.item.reading ? course.voice : undefined}>{prompt}</h2>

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
		placeholder={t(step.item.reading ? 'latin letters' : 'type it')}
		lang={course.voice}
		aria-label={t('your answer')}
		onkeydown={(event) => event.key === 'Enter' && !event.defaultPrevented && submit(event)}
	/>
	{#if !feedback}<button class="button primary" disabled={!typed.trim()}>{t('check')}</button>{/if}
</form>

{#if !step.item.reading && course.letters.length}
	<div class="letters">
		{#each course.letters as letter}
			<button class="letter" type="button" tabindex="-1" disabled={!!feedback} onmousedown={(event) => event.preventDefault()} onclick={() => insert(letter)} aria-label={t('insert {letter}', { letter })}>{letter}</button>
		{/each}
	</div>
{/if}

<style>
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
	.letters {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space_2);
	}
	.letter {
		width: var(--control_small);
		height: var(--control_small);
		border-radius: var(--radius_full);
		background: var(--surface);
		font-size: var(--text_large);
		color: var(--text_2);
		transition: background-color var(--fast) var(--ease), color var(--fast) var(--ease), transform var(--fast) var(--ease);
	}
	.letter:hover:not(:disabled) {
		background: var(--surface_hover);
		color: var(--text);
	}
	.letter:active:not(:disabled) {
		transform: var(--press_small);
	}
	.letter:disabled {
		opacity: var(--dim);
	}
</style>
