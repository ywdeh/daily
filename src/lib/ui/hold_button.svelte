<script>
	// Hold, don't click: for things a stray click shouldn't do. The pill fills while you
	// hold and runs back when you let go; once full it calls on_hold.
	import { sounds } from './sounds.js';

	/** @type {{ label: string, on_hold: () => void, tone?: 'accent' | 'danger', ms?: number }} */
	let { label, on_hold, tone = 'accent', ms = 1200 } = $props();

	let holding = $state(false);
	let timer = 0;

	function start() {
		if (holding) return;
		holding = true;
		timer = setTimeout(() => {
			holding = false;
			sounds.hold();
			on_hold();
		}, ms);
	}
	function stop() {
		clearTimeout(timer);
		holding = false;
	}
	const is_press = (event) => event.key === ' ' || event.key === 'Enter';
</script>

<button
	type="button"
	class="button hold {tone}"
	class:holding
	style:--hold_ms="{ms}ms"
	onpointerdown={(event) => event.button === 0 && start()}
	onpointerup={stop}
	onpointerleave={stop}
	onpointercancel={stop}
	onkeydown={(event) => is_press(event) && (event.preventDefault(), event.repeat || start())}
	onkeyup={(event) => is_press(event) && stop()}
	onblur={stop}
	oncontextmenu={(event) => event.preventDefault()}
>
	<span class="labels">
		<span class:off={holding} aria-hidden={holding}>{label}</span>
		<span class:off={!holding} aria-hidden={!holding}>keep holding</span>
	</span>
</button>

<style>
	.hold {
		--tone: var(--accent);
		--tone_soft: var(--accent_soft);
		position: relative;
		overflow: hidden;
		isolation: isolate;
		touch-action: none;
	}
	.danger {
		--tone: var(--bad);
		--tone_soft: var(--bad_soft);
	}
	/* A band sweeping across at a steady rate; let go early and it runs back. */
	.hold::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: var(--tone_soft);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform var(--base) var(--ease);
	}
	.hold.holding::before {
		transform: scaleX(1);
		transition: transform var(--hold_ms) linear;
	}
	.hold.holding,
	.danger:hover:not(:disabled) {
		color: var(--tone);
	}
	.danger:hover:not(:disabled),
	.danger.holding {
		background: var(--bad_soft);
	}
	.labels {
		display: inline-grid;
	}
	.labels > span {
		grid-area: 1 / 1;
		text-align: center;
		transition: opacity var(--fast) var(--ease);
	}
	.labels > .off {
		opacity: 0;
	}
</style>
