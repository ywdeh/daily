<script>
	// One tooltip for the whole app, in place of the browser's own. Any element with data-tip
	// gets it; data-key adds its shortcut. It shows after a short pause on hover, at once on
	// keyboard focus, and at once again while moving from one tipped thing to the next.
	import { onMount } from 'svelte';

	/** @type {{ text: string, key?: string, x: number, y: number, below: boolean } | null} */
	let tip = $state(null);
	/** @type {HTMLElement | null} */
	let element = $state(null);
	/** @type {HTMLElement | null} */
	let target = null;
	let timer = 0;
	let last_hidden = 0;

	function place(node) {
		const r = node.getBoundingClientRect();
		const below = r.top < 56;
		tip = { text: node.dataset.tip, key: node.dataset.key, x: r.left + r.width / 2, y: below ? r.bottom + 8 : r.top - 8, below };
		requestAnimationFrame(() => {
			if (!element || !tip) return;
			const w = element.offsetWidth;
			const x = Math.min(Math.max(tip.x, 8 + w / 2), window.innerWidth - 8 - w / 2);
			if (x !== tip.x) tip.x = x;
		});
	}
	function show(node, now) {
		clearTimeout(timer);
		target = node;
		if (now || Date.now() - last_hidden < 300) place(node);
		else timer = setTimeout(() => target === node && node.isConnected && place(node), 450);
	}
	function hide() {
		clearTimeout(timer);
		if (tip) last_hidden = Date.now();
		target = null;
		tip = null;
	}

	onMount(() => {
		const find = (event) => /** @type {HTMLElement | null} */ (event.target?.closest?.('[data-tip]') ?? null);
		const over = (event) => {
			if (event.pointerType === 'touch') return;
			const node = find(event);
			if (node === target) return;
			if (node?.dataset.tip) show(node, false);
			else hide();
		};
		const focus = (event) => {
			const node = find(event);
			if (node?.dataset.tip && node.matches(':focus-visible')) show(node, true);
		};
		const blur = (event) => find(event) === target && queueMicrotask(hide);
		const leave = (event) => event.pointerType !== 'touch' && !event.relatedTarget && hide();

		document.addEventListener('pointerover', over);
		document.addEventListener('pointerdown', hide, true);
		document.addEventListener('focusin', focus);
		document.addEventListener('focusout', blur);
		document.addEventListener('pointerout', leave);
		document.addEventListener('keydown', hide, true);
		window.addEventListener('scroll', hide, true);
		window.addEventListener('blur', hide);
		return () => {
			clearTimeout(timer);
			document.removeEventListener('pointerover', over);
			document.removeEventListener('pointerdown', hide, true);
			document.removeEventListener('focusin', focus);
			document.removeEventListener('focusout', blur);
			document.removeEventListener('pointerout', leave);
			document.removeEventListener('keydown', hide, true);
			window.removeEventListener('scroll', hide, true);
			window.removeEventListener('blur', hide);
		};
	});
</script>

{#if tip}
	<div bind:this={element} class="tip" class:below={tip.below} style:left="{tip.x}px" style:top="{tip.y}px" role="tooltip">
		{tip.text}{#if tip.key}<kbd class="kbd">{tip.key}</kbd>{/if}
	</div>
{/if}

<style>
	.tip {
		position: fixed;
		z-index: 200;
		translate: -50% -100%;
		display: inline-flex;
		align-items: center;
		gap: var(--space_2);
		max-width: calc(100vw - 16px);
		padding: 6px var(--space_3);
		border-radius: var(--radius_full);
		background: var(--surface_hover);
		color: var(--text);
		font-size: var(--text_small);
		line-height: 1.25;
		white-space: nowrap;
		box-shadow: var(--shadow);
		pointer-events: none;
		transform-origin: 50% 100%;
		animation: tip_in var(--fast) var(--ease) both;
	}
	.tip.below {
		translate: -50% 0;
		transform-origin: 50% 0;
		animation-name: tip_in_below;
	}
	@keyframes tip_in {
		from {
			opacity: 0;
			transform: translateY(3px) scale(0.96);
		}
	}
	@keyframes tip_in_below {
		from {
			opacity: 0;
			transform: translateY(-3px) scale(0.96);
		}
	}
</style>
