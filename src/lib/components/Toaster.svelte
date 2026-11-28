<script>
	import { flip } from 'svelte/animate';
	import { fly, fade } from 'svelte/transition';
	import { DUR, ease } from '#lib/motion.js';
	import { toasts, dismiss } from '#lib/toasts.svelte.js';
	import { sfx } from '#lib/sfx.js';
</script>

<div class="toaster" aria-live="polite">
	{#each toasts as t (t.id)}
		<div
			class="toast"
			animate:flip={{ duration: DUR.base, easing: ease }}
			in:fly={{ y: 12, duration: DUR.base, easing: ease }}
			out:fade={{ duration: DUR.fast, easing: ease }}
		>
			<span>{t.message}</span>
			{#if t.action}
				<button
					class="action"
					onclick={() => {
						t.action.run();
						sfx.undo(); // every toast's action is an undo
						dismiss(t.id);
					}}>{t.action.label}</button
				>
			{/if}
		</div>
	{/each}
</div>

<style>
	.toaster {
		position: fixed;
		left: 50%;
		bottom: calc(var(--space-6) + env(safe-area-inset-bottom));
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
		z-index: 100;
		pointer-events: none;
	}
	.toast {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: var(--space-4);
		min-height: var(--control-lg);
		padding: var(--space-1) var(--space-1) var(--space-1) var(--space-5);
		border-radius: var(--radius-full);
		background: var(--c-surface-hover);
		color: var(--c-text);
		font-size: var(--text-md);
		box-shadow: var(--shadow-pop);
	}
	.toast:not(:has(.action)) {
		padding-right: var(--space-5);
	}
	.action {
		height: var(--control);
		padding: 0 var(--space-4);
		border-radius: var(--radius-full);
		font-weight: var(--weight-medium);
		color: var(--c-accent);
		transition: background-color var(--dur-fast) var(--ease-out);
	}
	.action:hover {
		background: var(--c-accent-soft);
	}
	/* Phones: above the tab pill, which moves to the bottom at this width ((app)/+layout.svelte). */
	@media (max-width: 680px) {
		.toaster {
			bottom: calc(var(--space-4) + var(--control-lg) + var(--space-2) + env(safe-area-inset-bottom));
		}
	}
</style>
