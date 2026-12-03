<script>
	import { flip } from 'svelte/animate';
	import { fade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { toasts, dismiss } from './toasts.svelte.js';
	import { sounds } from './sounds.js';
</script>

<div class="toaster" aria-live="polite">
	{#each toasts as item (item.id)}
		<div class="toast" animate:flip={{ duration: 220, easing: cubicOut }} in:fly={{ y: 12, duration: 220, easing: cubicOut }} out:fade={{ duration: 140 }}>
			<span>{item.message}</span>
			{#if item.action}
				<button
					class="action"
					onclick={() => {
						item.action.run();
						sounds.undo();
						dismiss(item.id);
					}}>{item.action.label}</button
				>
			{/if}
		</div>
	{/each}
</div>

<style>
	.toaster {
		position: fixed;
		left: 50%;
		bottom: calc(var(--space_6) + env(safe-area-inset-bottom));
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space_2);
		z-index: 100;
		pointer-events: none;
	}
	.toast {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: var(--space_4);
		min-height: var(--control_large);
		padding: var(--space_1) var(--space_1) var(--space_1) var(--space_5);
		border-radius: var(--radius_full);
		background: var(--surface_hover);
		box-shadow: var(--shadow);
	}
	.toast:not(:has(.action)) {
		padding-right: var(--space_5);
	}
	.action {
		height: var(--control);
		padding: 0 var(--space_4);
		border-radius: var(--radius_full);
		font-weight: 500;
		color: var(--accent);
		transition: background-color var(--fast) var(--ease);
	}
	.action:hover {
		background: var(--accent_soft);
	}
</style>
