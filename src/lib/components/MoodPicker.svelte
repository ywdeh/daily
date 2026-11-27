<script module>
	export const MOODS = [
		{ v: 6, l: 'Sick' }, // off the scale: a day that was about getting through
		{ v: 1, l: 'Rough' },
		{ v: 2, l: 'Low' },
		{ v: 3, l: 'Okay' },
		{ v: 4, l: 'Good' },
		{ v: 5, l: 'Perfect' }
	];
	export const moodLabel = (v) => t(MOODS.find((m) => m.v === v)?.l ?? '');
	import { t } from '#lib/i18n.svelte.js';
</script>

<script>
	import { MOOD_ACCENT } from '#lib/hub.svelte.js';
	/** @type {{ value: number|null, onchange: (v: number|null) => void, disabled?: boolean }} */
	let { value, onchange, disabled = false } = $props();
</script>

<!-- Plain words, no boxes. The chosen one turns accent with a small mark beneath. -->
<div class="moods" role="radiogroup" aria-label={t('Mood')}>
	{#each MOODS as m}
		<!-- Each word carries its own colour, red for rough through light blue for perfect. -->
		<button role="radio" data-accent={MOOD_ACCENT[m.v]} aria-checked={value === m.v} {disabled} onclick={() => onchange(value === m.v ? null : m.v)}>
			{t(m.l)}
		</button>
	{/each}
</div>

<style>
	.moods {
		display: flex;
		gap: var(--space-2) var(--space-4);
		flex-wrap: wrap;
	}
	button {
		position: relative;
		padding: var(--space-2) 0;
		font-size: var(--text-lg);
		color: var(--c-text-3);
		transition: color var(--dur-fast) var(--ease-out);
	}
	button:hover:not(:disabled) {
		color: var(--c-accent);
	}
	/* Sick isn't part of the rough → perfect scale, so it stands a little apart. */
	button[data-accent='plum'] {
		margin-right: var(--space-2);
	}
	button::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 0;
		width: 4px;
		height: 4px;
		margin-left: -2px;
		border-radius: 50%;
		background: var(--c-accent);
		transform: scale(0);
		transition: transform var(--dur-base) var(--ease-spring);
	}
	button[aria-checked='true'] {
		color: var(--c-accent);
	}
	button[aria-checked='true']::after {
		transform: scale(1);
	}
	/* A phone's width: one size down, so all six stay on one line. */
	@container page (max-width: 480px) {
		.moods {
			gap: var(--space-2) var(--space-3);
		}
		button {
			font-size: var(--text-md);
		}
		button[data-accent='plum'] {
			margin-right: var(--space-1);
		}
	}
</style>
