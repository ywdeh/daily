<script>
	// Pair them up: a phrase on the left, then its meaning on the right.
	import { sounds } from '#lib/ui/sounds.js';
	import { t } from '#lib/ui/words.svelte.js';

	let { step, course, on_done } = $props();
	let selected = $state(/** @type {string | null} */ (null));
	let paired = $state(/** @type {string[]} */ ([]));
	let missed = $state(/** @type {string | null} */ (null));

	const meanings = $derived([...step.items].sort(() => Math.random() - 0.5));

	function pick_left(id) {
		if (paired.includes(id)) return;
		selected = id;
		sounds.tap();
	}
	function pick_right(id) {
		if (!selected || paired.includes(id)) return;
		if (selected !== id) {
			missed = id;
			sounds.wrong();
			setTimeout(() => (missed = null), 420);
			return;
		}
		paired = [...paired, id];
		selected = null;
		sounds.pair();
		if (paired.length === step.items.length) setTimeout(on_done, 300);
	}
</script>

<p class="ask">{t('match them up')}</p>

<div class="match">
	<div class="column" lang={course.voice}>
		{#each step.items as item (item.id)}
			<button class="card" class:chosen={selected === item.id} class:spent={paired.includes(item.id)} disabled={paired.includes(item.id)} onclick={() => pick_left(item.id)}>{item.text}</button>
		{/each}
	</div>
	<div class="column">
		{#each meanings as item (item.id)}
			<button class="card" class:missed={missed === item.id} class:spent={paired.includes(item.id)} disabled={paired.includes(item.id)} onclick={() => pick_right(item.id)}>{item.meaning}</button>
		{/each}
	</div>
</div>

<style>
	.match {
		width: 100%;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space_3);
		margin-top: var(--space_4);
	}
	.column {
		display: grid;
		gap: var(--space_3);
		align-content: start;
	}
</style>
