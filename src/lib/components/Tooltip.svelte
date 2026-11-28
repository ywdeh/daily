<script>
	// One tooltip for the whole app, in place of the browser's own.
	// Any element with data-tip gets it; data-key adds the keyboard shortcut.
	//   <button data-tip="Previous day" data-key="[">
	// It shows after a short pause on hover, right away on keyboard focus, and right
	// away again while you move from one tipped thing to the next.
	// Touch has no hover: an element with data-tip-tap shows its tip when tapped instead
	// (a lesson's words), until the next tap or scroll.
	import { onMount } from 'svelte';

	let tip = $state(null); // { text, key, x, y, below }
	let el = $state(/** @type {HTMLElement | null} */ (null));
	let target = null;
	let timer = 0;
	let lastHidden = 0;

	const GAP = 8;
	const EDGE = 8;

	function place(t) {
		const r = t.getBoundingClientRect();
		const below = r.top < 56; // no room above: show it underneath
		tip = { text: t.dataset.tip, key: t.dataset.key, x: r.left + r.width / 2, y: below ? r.bottom + GAP : r.top - GAP, below };
		// Keep it on screen once its width is known.
		requestAnimationFrame(() => {
			if (!el || !tip) return;
			const w = el.offsetWidth;
			const x = Math.min(Math.max(tip.x, EDGE + w / 2), window.innerWidth - EDGE - w / 2);
			if (x !== tip.x) tip.x = x;
		});
	}

	function show(t, now) {
		clearTimeout(timer);
		target = t;
		if (now || Date.now() - lastHidden < 300) place(t);
		else timer = setTimeout(() => target === t && t.isConnected && place(t), 450);
	}
	function hide() {
		clearTimeout(timer);
		if (tip) lastHidden = Date.now();
		target = null;
		tip = null;
	}

	onMount(() => {
		const find = (e) => /** @type {HTMLElement} */ (e.target)?.closest?.('[data-tip]');
		const over = (e) => {
			if (e.pointerType === 'touch') return;
			const t = find(e);
			if (t === target) return;
			if (t && t.dataset.tip) show(t, false);
			else hide();
		};
		const focus = (e) => {
			const t = find(e);
			if (t && t.dataset.tip && t.matches(':focus-visible')) show(t, true);
		};
		// focusout also fires while Svelte removes a focused node mid-render, where
		// state can't change, so hide just after.
		const blur = (e) => find(e) === target && queueMicrotask(hide);
		// A finger lifting counts as leaving: a tapped tip stays until the next tap instead.
		const leave = (e) => e.pointerType !== 'touch' && !e.relatedTarget && hide();
		const tap = (e) => {
			if (e.pointerType !== 'touch') return;
			const t = find(e);
			if (t && t.dataset.tip && 'tipTap' in t.dataset) show(t, true);
		};

		document.addEventListener('pointerover', over);
		document.addEventListener('pointerup', tap);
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
			document.removeEventListener('pointerup', tap);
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
	<div bind:this={el} class="tip" class:below={tip.below} style:left="{tip.x}px" style:top="{tip.y}px" role="tooltip">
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
		gap: var(--space-2);
		/* One line, as wide as its words (a cap narrower than the text let it spill out). */
		max-width: calc(100vw - 16px);
		padding: 6px var(--space-3);
		border-radius: var(--radius-full);
		background: var(--c-surface-hover);
		color: var(--c-text);
		font-size: var(--text-sm);
		line-height: var(--leading-snug);
		white-space: nowrap;
		box-shadow: var(--shadow-pop);
		pointer-events: none;
		text-transform: lowercase;
		animation: tip-in var(--dur-fast) var(--ease-out) both;
		transform-origin: 50% 100%;
	}
	.tip.below {
		translate: -50% 0;
		transform-origin: 50% 0;
		animation-name: tip-in-below;
	}
	/* Plain and quick: something you only glance at. */
	@keyframes tip-in {
		from {
			opacity: 0;
			transform: translateY(3px) scale(0.96);
		}
	}
	@keyframes tip-in-below {
		from {
			opacity: 0;
			transform: translateY(-3px) scale(0.96);
		}
	}
</style>
