<script>
	// Build the sentence: tap words in order (or press their numbers). Only exact counts.
	import { check_answer } from '../check_answer.js';
	import { sounds } from '#lib/ui/sounds.js';
	import { t } from '#lib/ui/words.svelte.js';

	let { step, course, feedback, on_answer } = $props();
	/** indexes into step.tiles, in the order placed */
	let placed = $state(/** @type {number[]} */ ([]));

	function place(index) {
		if (feedback || placed.includes(index) || index >= step.tiles.length) return;
		placed = [...placed, index];
		sounds.tap();
	}
	function take_back(position) {
		if (feedback) return;
		placed = placed.filter((_, i) => i !== position);
	}
	function submit() {
		if (feedback || !placed.length) return;
		const checked = check_answer(placed.map((i) => step.tiles[i]).join(' '), step.item);
		on_answer({ result: checked.result === 'right' ? 'right' : 'wrong', answer: checked.answer });
	}

	function on_key(event) {
		if (event.defaultPrevented || feedback) return;
		if (event.key === 'Enter') submit();
		else if (event.key === 'Backspace' && placed.length) take_back(placed.length - 1);
		else if (/^[0-9]$/.test(event.key)) place(event.key === '0' ? 9 : +event.key - 1);
		else return;
		event.preventDefault();
	}
</script>

<svelte:window onkeydown={on_key} />

<p class="ask">{t('put it together')}</p>
<h2 class="prompt copy">{step.item.meaning}</h2>

<div class="built" class:right={feedback?.result === 'right'} class:wrong={feedback?.result === 'wrong'} lang={course.voice}>
	{#each placed as index, position (index)}
		<button class="tile placed" disabled={!!feedback} onclick={() => take_back(position)}>{step.tiles[index]}</button>
	{/each}
</div>

<div class="bank" lang={course.voice}>
	{#each step.tiles as word, index}
		<button class="tile" class:used={placed.includes(index)} disabled={!!feedback || placed.includes(index)} onclick={() => place(index)}>
			{#if index < 10}<span class="kbd">{(index + 1) % 10}</span>{/if}{word}
		</button>
	{/each}
</div>

{#if !feedback}<button class="button primary" disabled={!placed.length} onclick={submit}>{t('check')}</button>{/if}

<style>
	.built {
		width: 100%;
		min-height: var(--row);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space_2);
		padding: var(--space_2) var(--space_3);
		margin-top: var(--space_4);
		border-radius: var(--radius);
		background: var(--surface);
		transition: background-color var(--fast) var(--ease);
	}
	.built.right {
		background: var(--accent_soft);
		color: var(--accent);
	}
	.built.wrong {
		background: var(--bad_soft);
		color: var(--bad);
	}
	/* Checked, the sentence's words wear its colour on a tile tinted from it. */
	.built.right .tile,
	.built.wrong .tile {
		background: var(--tint_strong);
		color: inherit;
	}
	.placed {
		--pop_size: 1.06;
		animation: pop var(--pop) var(--ease);
	}
	.bank {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space_2);
	}
	.tile.used {
		opacity: var(--spent);
	}
</style>
