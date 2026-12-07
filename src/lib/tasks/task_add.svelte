<script>
	// Add a task: type and press enter. Every day or just once is set from its menu after.
	import Icon from '#lib/ui/icon.svelte';
	import { t } from '#lib/ui/words.svelte.js';

	let { on_add } = $props();
	let title = $state('');

	function submit(event) {
		event.preventDefault();
		if (!title.trim()) return;
		on_add(title);
		title = '';
	}
</script>

<form class="add" onsubmit={submit}>
	<span class="plus"><Icon name="plus" /></span>
	<input id="new_task" class="inline_input" bind:value={title} placeholder={t('add a task')} autocomplete="off" aria-label={t('new task')} />
</form>

<style>
	/* Laid out like a task row: the + in a mark's room, what you type where titles start. */
	.add {
		gap: var(--space_3);
		padding: 0 var(--space_4);
	}
	.plus {
		flex: none;
		display: grid;
		place-items: center;
		width: 26px;
	}
</style>
