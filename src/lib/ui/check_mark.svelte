<script>
	// The round mark of something ticked off. It only shows; whatever holds it takes the
	// press. An empty one is a see-through tint, a step lighter than what's behind it; a
	// ticked one fills and pops.
	import { pop } from './motion.js';

	let { checked } = $props();
	/** @type {HTMLElement} */
	let mark;
	/** @type {boolean | null} null until the first run, so a mark already ticked doesn't pop */
	let was = null;

	$effect(() => {
		if (checked && was === false) pop(mark, 1.18);
		was = checked;
	});
</script>

<span class="mark" class:checked bind:this={mark} aria-hidden="true">
	<svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
</span>

<style>
	.mark {
		flex: none;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: var(--radius_full);
		background: color-mix(in srgb, var(--text) 13%, transparent);
		transition: background-color var(--base) var(--ease), box-shadow var(--base) var(--ease);
	}
	:global(:hover) > .mark:not(.checked) {
		box-shadow: inset 0 0 0 99px var(--accent_soft);
	}
	.checked {
		background: var(--accent);
	}
	path {
		fill: none;
		stroke: var(--on_accent);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 22;
		stroke-dashoffset: 22;
		transition: stroke-dashoffset var(--base) var(--ease);
	}
	.checked path {
		stroke-dashoffset: 0;
		transition-delay: 60ms;
	}
</style>
