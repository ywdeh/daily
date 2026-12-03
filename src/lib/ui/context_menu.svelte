<script>
	// The right-click menu: placed at the pointer, flipped to stay on screen.
	// Arrows move between actions, escape closes.
	import { tick } from 'svelte';
	import { menu, close_menu } from './context_menu.svelte.js';

	/** @type {HTMLElement | null} */
	let element = $state(null);
	let place = $state({ x: 0, y: 0 });

	$effect(() => {
		if (!menu.open) return;
		const { x, y } = menu;
		place = { x, y };
		tick().then(() => {
			if (!element) return;
			const r = element.getBoundingClientRect();
			place = {
				x: x + r.width + 8 > innerWidth ? Math.max(8, x - r.width) : x,
				y: y + r.height + 8 > innerHeight ? Math.max(8, y - r.height) : y
			};
			element.querySelector('button')?.focus({ preventScroll: true });
		});
	});

	function close(restore = true) {
		close_menu();
		if (restore) menu.return_focus?.focus?.({ preventScroll: true });
	}

	function run(item) {
		close(false);
		item.run();
	}

	function on_key(event) {
		if (!element) return;
		const buttons = [...element.querySelectorAll('button')];
		const i = buttons.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement));
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			buttons[(i + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
		} else if (event.key === 'Escape' || event.key === 'Tab') {
			event.preventDefault();
			close();
		}
	}

	const outside = (event) => menu.open && element && !element.contains(event.target) && close(false);
	const dismiss = () => menu.open && close(false);
</script>

<svelte:window onpointerdown={outside} onresize={dismiss} onblur={dismiss} onscroll={dismiss} />

{#if menu.open}
	<div class="menu" role="menu" tabindex="-1" bind:this={element} style:left="{place.x}px" style:top="{place.y}px" onkeydown={on_key} oncontextmenu={(event) => event.preventDefault()}>
		{#each menu.items as item}
			<button role="menuitem" class:danger={item.danger} onclick={() => run(item)}>{item.label}</button>
		{/each}
	</div>
{/if}

<style>
	.menu {
		position: fixed;
		z-index: 60;
		min-width: 200px;
		padding: 6px;
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: var(--shadow);
		transform-origin: top left;
		animation: menu_in var(--fast) var(--ease) both;
	}
	@keyframes menu_in {
		from {
			opacity: 0;
			transform: scale(0.95);
		}
	}
	button {
		display: flex;
		align-items: center;
		width: 100%;
		height: var(--control);
		padding: 0 var(--space_4);
		border-radius: var(--radius_small);
		text-align: left;
		transition: background-color var(--fast) var(--ease);
	}
	button:hover,
	button:focus-visible {
		background: var(--surface_hover);
		box-shadow: none;
	}
	.danger {
		color: var(--bad);
	}
	.danger:hover,
	.danger:focus-visible {
		background: var(--bad_soft);
	}
</style>
