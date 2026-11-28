<script>
	import { tick } from 'svelte';
	import { t } from '#lib/i18n.svelte.js';
	import { pop } from '#lib/motion.js';
	/**
	 * One checkbox for everything that gets ticked off. With a `goal` above 1 it
	 * counts instead: each press adds one and the box fills like a glass; at the
	 * goal it ticks, and past the goal it gets a petal ring.
	 * @type {{ checked?: boolean, label: string, onchange: (e: MouseEvent) => void, round?: boolean, disabled?: boolean, count?: number, goal?: number }}
	 */
	let { checked = false, label, onchange, round = false, disabled = false, count = 0, goal = 1 } = $props();

	const counted = $derived(goal > 1);
	const on = $derived(counted ? count >= goal : checked);
	const over = $derived(counted && count > goal);
	// How full the box is: all or nothing for a plain checkbox.
	const ratio = $derived(counted ? Math.min(1, count / goal) : on ? 1 : 0);

	// A small pop when you tick it or add one, only then: not for boxes already done.
	/** @param {MouseEvent & { currentTarget: HTMLButtonElement }} e */
	async function press(e) {
		const el = e.currentTarget;
		const was = { on, count };
		onchange(e);
		await tick();
		if ((on && !was.on) || (counted && count > was.count)) pop(el);
	}
</script>

<button
	type="button"
	role={counted ? undefined : 'checkbox'}
	aria-checked={counted ? undefined : on}
	aria-label={counted ? t('{label}: {n} of {goal}. add one', { label, n: count, goal }) : label}
	class="box"
	class:round={round || counted}
	class:checked={on}
	class:over
	style:--p="{ratio * 360}deg"
	{disabled}
	onclick={press}
>
	<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
		<path d="M5 12.5l4.5 4.5L19 7.5" />
	</svg>
</button>

<style>
	/* Registered so the browser can tween the fill instead of jumping. */
	@property --p {
		syntax: '<angle>';
		inherits: false;
		initial-value: 0deg;
	}
	@property --fill {
		syntax: '<color>';
		inherits: false;
		initial-value: transparent;
	}
	.box {
		flex: none;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 8px;
		/* No outline: an empty box is a see-through tint, so it stays a step lighter
		   than whatever is behind it, a hovered row included. A done one is filled. */
		--fill: var(--c-accent-line);
		background: conic-gradient(var(--fill) var(--p), color-mix(in srgb, var(--c-text) 13%, transparent) 0);
		transition:
			--p var(--dur-slow) var(--ease-out),
			--fill var(--dur-base) var(--ease-out),
			box-shadow var(--dur-base) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}
	.box.round {
		border-radius: var(--radius-full);
	}
	.box:hover:not(:disabled) {
		box-shadow: inset 0 0 0 99px var(--c-accent-soft);
	}
	.box:disabled {
		cursor: default;
	}
	.box:active:not(:disabled) {
		transform: var(--press-sm);
	}
	.box.checked {
		--fill: var(--c-accent);
	}
	/* Plain checkboxes fill at once; only counted ones sweep round. */
	.box[aria-checked] {
		transition-property: --fill, box-shadow, transform;
	}
	/* Overdone: still done, filled in petal instead of the accent. */
	.box.over {
		--fill: var(--c-petal);
	}
	path {
		fill: none;
		stroke: var(--c-on-accent);
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 22;
		stroke-dashoffset: 22;
		transition: stroke-dashoffset var(--dur-base) var(--ease-out);
	}
	.checked path {
		stroke-dashoffset: 0;
		transition-delay: 60ms;
	}
</style>
