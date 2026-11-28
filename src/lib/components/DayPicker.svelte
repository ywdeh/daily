<script>
	import { WEEK_ORDER, weekdaysMin, weekdaysShort } from '#lib/dates.js';
	import { t } from '#lib/i18n.svelte.js';
	import { pop } from '#lib/motion.js';

	/** @type {{ days: number[], onchange: (days: number[]) => void }} */
	let { days, onchange } = $props();

	/** @param {number} d @param {HTMLElement} el */
	function toggle(d, el) {
		const adding = !days.includes(d);
		const next = adding ? [...days, d].sort() : days.filter((x) => x !== d);
		if (!next.length) return; // keep at least one day
		onchange(next);
		if (adding) pop(el);
	}
</script>

<div class="days" role="group" aria-label={t('Repeat on')}>
	{#each WEEK_ORDER as d}
		<button type="button" aria-pressed={days.includes(d)} aria-label={weekdaysShort()[d]} data-tip={weekdaysShort()[d]} onclick={(e) => toggle(d, e.currentTarget)}>
			{weekdaysMin()[d]}
		</button>
	{/each}
</div>

<style>
	.days {
		display: inline-flex;
		gap: var(--space-1);
	}
	button {
		width: var(--control-sm);
		height: var(--control-sm);
		border-radius: var(--radius-full);
		font-size: var(--text-xs);
		font-weight: var(--weight-semibold);
		color: var(--c-text-3);
		background: var(--c-surface);
		transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}
	button:hover {
		color: var(--c-text);
	}
	button:active {
		transform: var(--press-sm);
	}
	button[aria-pressed='true'] {
		background: var(--c-accent-soft);
		color: var(--c-accent);
	}
</style>
