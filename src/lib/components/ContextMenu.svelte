<script>
	import { tick } from 'svelte';
	import { ctx, closeMenu } from '#lib/contextmenu.svelte.js';
	import Icon from './Icon.svelte';
	import { t } from '#lib/i18n.svelte.js';

	let el = $state(null);
	let pos = $state({ x: 0, y: 0 });

	// Place at the pointer, flipped to stay on screen; then focus the first item.
	$effect(() => {
		if (!ctx.open) return;
		const { x, y } = ctx;
		pos = { x, y };
		tick().then(() => {
			if (!el) return;
			const r = el.getBoundingClientRect();
			const pad = 8;
			pos = {
				x: x + r.width + pad > innerWidth ? Math.max(pad, x - r.width) : x,
				y: y + r.height + pad > innerHeight ? Math.max(pad, y - r.height) : y
			};
			// Focus the first action, or the menu itself so Esc still closes an empty one.
			(el.querySelector('button:not(:disabled)') ?? el).focus();
		});
	});

	function close(restore = true) {
		closeMenu();
		if (restore) ctx.returnFocus?.focus?.({ preventScroll: true });
	}

	function run(item) {
		close();
		item.run();
	}

	function onkeydown(e) {
		const buttons = [...el.querySelectorAll('button:not(:disabled)')];
		const i = buttons.indexOf(document.activeElement);
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			const d = e.key === 'ArrowDown' ? 1 : -1;
			buttons[(i + d + buttons.length) % buttons.length]?.focus();
		} else if (e.key === 'Home' || e.key === 'End') {
			e.preventDefault();
			buttons[e.key === 'Home' ? 0 : buttons.length - 1]?.focus();
		} else if (e.key === 'Escape' || e.key === 'Tab') {
			e.preventDefault();
			close();
		}
	}

	function onWindowPointer(e) {
		if (ctx.open && el && !el.contains(e.target)) close(false);
	}
</script>

<svelte:window
	onpointerdown={onWindowPointer}
	onresize={() => ctx.open && close(false)}
	onblur={() => ctx.open && close(false)}
	onscroll={() => ctx.open && close(false)}
/>

{#if ctx.open}
	<div
		class="menu"
		role="menu"
		tabindex="-1"
		bind:this={el}
		style:left="{pos.x}px"
		style:top="{pos.y}px"
		{onkeydown}
		oncontextmenu={(e) => e.preventDefault()}
	>
		{#each ctx.items as item}
			{#if item === 'sep'}
				<div class="sep" role="separator"></div>
			{:else}
				<button role="menuitem" class:danger={item.danger} disabled={item.disabled} onclick={() => run(item)}>
					{#if item.icon}<Icon name={item.icon} />{:else}<span class="no-icon"></span>{/if}
					<span>{item.label}</span>
				</button>
			{/if}
		{:else}
			<p class="none">{t('Nothing to do here')}</p>
		{/each}
	</div>
{/if}

<style>
	.menu {
		position: fixed;
		z-index: 60;
		min-width: 220px;
		padding: 6px;
		text-transform: lowercase;
		border-radius: var(--radius-md);
		background: var(--c-surface);
		box-shadow: var(--shadow-pop);
		transform-origin: top left;
		animation: menu-in var(--dur-fast) var(--ease-out) both;
	}
	@keyframes menu-in {
		/* Opens from where you clicked, quick and still: a menu is a tool, not a moment. */
		from {
			opacity: 0;
			transform: scale(0.95);
		}
	}
	.menu:focus-visible {
		box-shadow: var(--shadow-pop);
	}
	button {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		width: 100%;
		height: var(--control);
		padding: 0 var(--space-3);
		border-radius: var(--radius-sm);
		font-size: var(--text-md);
		text-align: left;
		color: var(--c-text);
		transition: background-color var(--dur-fast) var(--ease-out);
	}
	button :global(svg) {
		color: var(--c-text-3);
	}
	button:hover:not(:disabled),
	button:focus-visible {
		background: var(--c-surface-hover);
		box-shadow: none;
	}
	button:disabled {
		opacity: var(--dim-disabled);
		cursor: default;
	}
	.danger,
	.danger :global(svg) {
		color: var(--c-danger);
	}
	.danger:hover,
	.danger:focus-visible {
		background: var(--c-danger-soft);
	}
	.no-icon {
		flex: none;
		width: 24px; /* an icon's width, so every label starts on one line */
	}
	.none {
		padding: var(--space-2) var(--space-3);
		font-size: var(--text-md);
		color: var(--c-text-2);
	}
	.sep {
		height: 2px;
		margin: 6px var(--space-2);
		background: var(--c-surface-hover);
		border-radius: 1px;
	}
</style>
