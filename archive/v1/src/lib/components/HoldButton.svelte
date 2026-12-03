<script>
	// Hold, don't click: for things a stray click shouldn't do. The pill fills while
	// you hold and runs back when you let go; after `ms` it calls onhold with its width,
	// so a field can take its place at the same size.
	import { t } from '#lib/i18n.svelte.js';
	import { sfx } from '#lib/sfx.js';

	/** @type {{ icon: string, label: string, onhold: (width: number) => void, tone?: 'accent' | 'danger', ms?: number }} */
	let { icon, label, onhold, tone = 'accent', ms = 1400 } = $props();

	let holding = $state(false);
	let timer = 0;

	/** @param {HTMLElement} el */
	function start(el) {
		if (holding) return;
		holding = true;
		timer = setTimeout(() => {
			holding = false;
			sfx.hold(); // filled: you can let go
			onhold(el.offsetWidth);
		}, ms);
	}
	function stop() {
		clearTimeout(timer);
		holding = false;
	}
	const isPress = (e) => e.key === ' ' || e.key === 'Enter';
</script>

<button
	type="button"
	class="btn btn-soft hold {tone}"
	class:holding
	style:--hold-ms="{ms}ms"
	onpointerdown={(e) => e.button === 0 && start(e.currentTarget)}
	onpointerup={stop}
	onpointerleave={stop}
	onpointercancel={stop}
	onkeydown={(e) => isPress(e) && (e.preventDefault(), e.repeat || start(e.currentTarget))}
	onkeyup={(e) => isPress(e) && stop()}
	onblur={stop}
	oncontextmenu={(e) => e.preventDefault()}
>
	<!-- Words only, no icon. Both labels share one cell, so the pill keeps the wider one's size. -->
	<span class="labels">
		<span class:off={holding} aria-hidden={holding}>{label}</span>
		<span class:off={!holding} aria-hidden={!holding}>{t('keep holding')}</span>
	</span>
</button>

<style>
	.hold {
		position: relative;
		overflow: hidden;
		isolation: isolate;
		touch-action: none;
	}
	/* The fill: a plain band sweeping across at a steady rate, so how full it is says how
	   long is left. Let go early and it runs back quickly. */
	.hold::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: var(--c-accent-soft);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform var(--dur-base) var(--ease-out);
	}
	.hold.holding::before {
		transform: scaleX(1);
		transition: transform var(--hold-ms) linear;
	}
	/* Filling with a colour, the words and icon take it too. */
	.hold.holding {
		color: var(--c-accent);
	}
	/* Neutral at rest; red only once you point at it or hold it. */
	.danger:hover:not(:disabled),
	.danger.holding {
		color: var(--c-danger);
		background: var(--c-danger-soft);
	}
	.danger::before {
		background: var(--c-danger-soft);
	}
	.labels {
		display: inline-grid;
	}
	.labels > span {
		grid-area: 1 / 1;
		text-align: center;
		transition: opacity var(--dur-fast) var(--ease-out);
	}
	.labels > .off {
		opacity: 0;
	}
</style>
