<script>
	// One task: press anywhere on it to tick it. Right-click (or long press) for the rest:
	// rename, every day or just once, delete.
	import CheckMark from '#lib/ui/check_mark.svelte';
	import Icon from '#lib/ui/icon.svelte';
	import { open_menu } from '#lib/ui/context_menu.svelte.js';
	import { t } from '#lib/ui/words.svelte.js';

	let { task, done, is_today, on_toggle, on_rename, on_daily, on_remove } = $props();
	let editing = $state(false);
	let draft = $state('');

	function start_edit() {
		draft = task.title;
		editing = true;
	}
	function finish_edit() {
		if (editing) on_rename(draft);
		editing = false;
	}
	const focus = (node) => node.select();

	function show_menu(event) {
		open_menu(event, [
			{ label: t('rename'), run: start_edit },
			{ label: task.daily ? t('just once') : t('every day'), run: on_daily },
			{ label: t('delete'), run: on_remove, danger: true }
		]);
	}
</script>

<li data-wisp-target={!done && is_today ? '' : undefined}>
	{#if editing}
		<div class="row editing">
			<CheckMark checked={done} />
			<input
				class="inline_input"
				bind:value={draft}
				use:focus
				onblur={finish_edit}
				onkeydown={(event) => (event.key === 'Enter' ? finish_edit() : event.key === 'Escape' && (editing = false))}
				aria-label={t('rename task')}
			/>
		</div>
	{:else}
		<button class="row" class:done role="checkbox" aria-checked={done} onclick={(event) => on_toggle(event.currentTarget)} oncontextmenu={show_menu}>
			<CheckMark checked={done} />
			<span class="title">{task.title}</span>
			{#if task.daily}<span class="daily" aria-label={t('every day')}><Icon name="repeat" size={16} /></span>{/if}
		</button>
	{/if}
</li>

<style>
	.row {
		display: flex;
		align-items: center;
		gap: var(--space_3);
		width: 100%;
		min-height: var(--row);
		padding: var(--space_2) var(--space_4) var(--space_2) var(--space_3);
		border-radius: var(--radius);
		text-align: left;
		transition: background-color var(--fast) var(--ease), transform var(--fast) var(--ease);
	}
	/* Hovered, it takes on the wisp's colour a little, like its circle does. */
	button.row:hover {
		background: color-mix(in srgb, var(--accent) 7%, var(--surface_hover));
	}
	button.row:active {
		transform: scale(0.985);
	}
	button.row:focus-visible {
		background: color-mix(in srgb, var(--accent) 7%, var(--surface_hover));
		box-shadow: none;
	}
	.row.editing {
		background: var(--accent_field);
	}
	.title {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
		transition: color var(--base) var(--ease);
	}
	.done .title {
		color: var(--accent_done);
	}
	.daily {
		color: var(--text_3);
	}
	.inline_input {
		height: 32px;
	}
</style>
