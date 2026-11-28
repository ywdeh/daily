<script>
	import { onMount, tick, untrack } from 'svelte';
	import { DUR, glideSizes } from '#lib/motion.js';
	import { setSfx } from '#lib/sfx.js';
	import { page } from '$app/state';
	import { goto, onNavigate } from '$app/navigation';
	import { Hub, setHub } from '#lib/hub.svelte.js';
	import { todayKey } from '#lib/dates.js';
	import { toast } from '#lib/toasts.svelte.js';
	import Icon from '#lib/components/Icon.svelte';
	import ContextMenu from '#lib/components/ContextMenu.svelte';
	import NotesPanel from '#lib/components/NotesPanel.svelte';
	import Tooltip from '#lib/components/Tooltip.svelte';
	import People from '#lib/components/People.svelte';
	import { glide } from '#lib/glide.js';
	import { favicon } from '#lib/favicon.js';
	import { ctx, openMenu } from '#lib/contextmenu.svelte.js';
	import { i18n, t } from '#lib/i18n.svelte.js';

	let { data, children } = $props();

	// Created once from the server snapshot; from here on the client owns the state.
	// svelte-ignore state_referenced_locally
	const hub = setHub(new Hub(data.state, data.account, data.people));
	// The interface language follows the setting. Set before the first render too,
	// so the server's page is already in the right language.
	i18n.lang = hub.data.settings.lang;
	// A change of language: the new words sweep across over the old ones (left to right
	// into Russian, back the other way; tokens.css, "Changing language"), while every
	// button, pill and card eases to its new size and what's beside or below slides along
	// (glideSizes). No label eases on its own speed. Without view transitions, or with
	// reduced motion, the words just change.
	$effect.pre(() => {
		const lang = hub.data.settings.lang;
		if (lang === untrack(() => i18n.lang)) return;
		const swap = async () => {
			calm(() => (i18n.lang = lang));
			await tick();
		};
		if (!document.startViewTransition || !DUR.base) return void swap();
		const roots = [...document.querySelectorAll('.shell, .side.open')];
		const root = document.documentElement;
		root.dataset.langTo = lang;
		document
			.startViewTransition(() => glideSizes(roots, swap))
			.finished.finally(() => delete root.dataset.langTo);
	});
	// The Sounds setting, for every small sound on the site (lesson ones included).
	$effect(() => setSfx(hub.data.settings.sfx));
	$effect(() => {
		document.documentElement.lang = hub.data.settings.lang;
		localStorage.setItem('hub-lang', hub.data.settings.lang); // for the sign-in page
	});

	// Number keys follow the tabs from left to right; the one after the last opens notes.
	const NAV = [
		{ href: '/', label: 'Today' },
		{ href: '/routines', label: 'Routines' },
		{ href: '/learn', label: 'Learn', key: 'l' },
		{ href: '/settings', label: 'Settings', key: ',' }
	];
	const NOTES_KEY = String(NAV.length + 1);

	// Notes live beside the page, like a second screen, and stay open across pages.
	let panelOpen = $state(false);
	// Drag the panel's left edge to resize it; the width is remembered.
	let panelW = $state(440);
	let resizing = $state(false);
	const clampW = (w) => Math.round(Math.min(Math.max(w, 320), Math.max(320, window.innerWidth * 0.6)));
	function startResize(e) {
		if (e.button !== 0) return;
		e.preventDefault();
		resizing = true;
		const move = (ev) => (panelW = clampW(window.innerWidth - ev.clientX));
		const up = () => {
			resizing = false;
			localStorage.setItem('hub-panel-w', String(panelW));
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
	}
	function resizeKey(e) {
		const step = e.shiftKey ? 80 : 20;
		if (e.key === 'ArrowLeft') panelW = clampW(panelW + step);
		else if (e.key === 'ArrowRight') panelW = clampW(panelW - step);
		else return;
		e.preventDefault();
		localStorage.setItem('hub-panel-w', String(panelW));
	}
	function togglePanel(open = !panelOpen) {
		panelOpen = open;
		localStorage.setItem('hub-panel', open ? '1' : '');
	}

	const active = (href) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
	const tabIndex = (path) => NAV.findIndex((n) => (n.href === '/' ? path === '/' : path.startsWith(n.href)));

	// ---- Page transitions ----
	// The new page fades in from the side of the tab you picked, the way the highlight in
	// the pill slides; the bar, the pill and notes stay put. A plain CSS animation.
	let slideFrom = $state(0); // 1 = from the right, -1 = from the left, 0 = just fade
	onNavigate((nav) => {
		const from = tabIndex(nav.from?.url.pathname ?? '');
		const to = tabIndex(nav.to?.url.pathname ?? '');
		slideFrom = from < 0 || to < 0 || from === to ? 0 : to > from ? 1 : -1;
	});

	// ---- Persist every change (debounced inside hub) ----
	let first = true;
	$effect(() => {
		JSON.stringify(hub.data); // deep-track
		if (first) {
			first = false;
			if (hub.isNew) hub.scheduleSave();
			return;
		}
		hub.scheduleSave();
	});

	// ---- Theme + accent ----
	let themed = false;
	let calmTimer = 0;
	/**
	 * Runs `fn` with every element's own transitions off. With `fade`, the colour tokens
	 * ease instead (tokens.css, "Changing theme"), so the whole screen changes as one
	 * rather than each piece at its own speed. Without it, the change just happens.
	 */
	function calm(fn, fade = false) {
		const root = document.documentElement;
		clearTimeout(calmTimer);
		root.dataset.calm = fade ? 'fade' : 'still';
		fn();
		root.offsetWidth; // start from here, while every element follows the same rule
		calmTimer = setTimeout(() => delete root.dataset.calm, fade ? 400 : 0);
	}
	$effect(() => {
		const { theme } = hub.data.settings;
		const accent = hub.accent;
		localStorage.setItem('hub-theme', theme);
		localStorage.setItem('hub-accent', accent);
		const mq = matchMedia('(prefers-color-scheme: dark)');
		const set = () => {
			document.documentElement.dataset.theme = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
			document.documentElement.dataset.accent = accent;
			// The tab icon wears the accent too.
			const rgb = getComputedStyle(document.documentElement).getPropertyValue('--acc-d').trim().split(/\s+/).join(',');
			const link = /** @type {HTMLLinkElement | null} */ (document.querySelector('link[rel="icon"]'));
			if (link && rgb) link.href = favicon(`rgb(${rgb})`);
		};
		// Every element has its own colour transition, so a theme change would ripple at
		// different speeds. Instead every colour on the screen eases together, the same way.
		// The first paint just applies.
		const apply = () => {
			calm(set, themed);
			themed = true;
		};
		apply();
		mq.addEventListener('change', apply);
		return () => mq.removeEventListener('change', apply);
	});

	onMount(() => {
		// Roll over to the new day if the tab stays open past midnight.
		panelOpen = localStorage.getItem('hub-panel') === '1';
		panelW = clampW(Number(localStorage.getItem('hub-panel-w')) || 440);
		hub.loadLocal();

		const tick = setInterval(() => {
			const t = todayKey();
			if (t !== hub.today) hub.today = t;
		}, 30_000);
		// The others: checked every minute while this tab is in view, and on coming back to it.
		const peek = setInterval(() => document.visibilityState === 'visible' && hub.refreshPeople(), 60_000);

		const flush = () => hub.flush({ keepalive: true });
		const onVis = () => (document.visibilityState === 'hidden' ? flush() : hub.refreshPeople());
		window.addEventListener('pagehide', flush);
		document.addEventListener('visibilitychange', onVis);

		// ---- One tab at a time ----
		// A tab that opens takes over; any older tab saves what it has, hands it over,
		// and pauses so it can't write stale data over the new one.
		const channel = 'BroadcastChannel' in window ? new BroadcastChannel(`hub:${data.account.id}`) : null;
		if (channel) {
			channel.onmessage = async ({ data: msg }) => {
				if (msg.type === 'hello' && !hub.halted) {
					await hub.flush();
					hub.status = 'paused';
					channel.postMessage({ type: 'handover', rev: hub.rev, state: $state.snapshot(hub.data) });
				} else if (msg.type === 'handover') {
					hub.adopt(msg.state, msg.rev);
				}
			};
			channel.postMessage({ type: 'hello' });
		}

		if (page.url.searchParams.has('welcome')) {
			toast(t('Your hub is ready, make it your own'));
			history.replaceState(history.state, '', '/');
		}

		return () => {
			clearInterval(tick);
			clearInterval(peek);
			channel?.close();
			window.removeEventListener('pagehide', flush);
			document.removeEventListener('visibilitychange', onVis);
		};
	});

	// ---- Our own menu everywhere ----
	// Items with actions open theirs first (and stop the event). Anywhere else gets the
	// same menu, empty. Text fields and selected text keep the browser's, for copy/paste.
	function onContextMenu(e) {
		const el = e.target instanceof Element ? e.target : null;
		if (el?.closest('input, textarea, [contenteditable="true"]')) return;
		if (String(getSelection() ?? '').trim()) return;
		e.preventDefault();
		openMenu(e.clientX, e.clientY, []);
	}

	// ---- Global shortcuts ----
	function onKeydown(e) {
		// A page that handles a key itself (a lesson uses 1–4 for answers) prevents it first.
		if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || ctx.open) return;
		// Keys can come from the window itself (nothing focused), which isn't an element.
		const el = e.target instanceof Element ? e.target : null;
		if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
		const nav = NAV.find((n, i) => e.key === String(i + 1) || n.key === e.key.toLowerCase());
		if (nav) {
			e.preventDefault();
			goto(nav.href);
		} else if (e.key === 'n' || e.key === 'N') {
			e.preventDefault();
			const focusAdd = () => document.getElementById('quick-add')?.focus();
			if (page.url.pathname === '/') focusAdd();
			else goto('/').then(() => requestAnimationFrame(focusAdd));
		} else if (e.key === NOTES_KEY || e.key === '\\') {
			e.preventDefault();
			togglePanel();
		}
	}
</script>

<svelte:window onkeydown={onKeydown} oncontextmenu={onContextMenu} />

<div class="shell" class:with-panel={panelOpen} class:resizing style:--panel-w="{panelW}px">
	<header class="top">
		<div class="start"><People /></div>
		<!-- The one floating thing on the page: a small pill, not a full-width bar. -->
		<nav class="pill has-glide" aria-label={t('Main')} use:glide={'[aria-current="page"]'}>
			{#each NAV as item}
				<a href={item.href} class="nav-item" aria-current={active(item.href) ? 'page' : undefined}>{t(item.label)}</a>
			{/each}
		</nav>

		<div class="end">
			<!-- Silent while saving works; speaks up only when it doesn't. -->
			<span class="save-state" role="status">
				{#if hub.status === 'error'}<span class="dot"></span>{t('Not saved, retrying')}{/if}
			</span>
			<!-- Same pill as the main one: notes open beside the page instead of replacing it. -->
			<div class="pill has-glide" use:glide={'[aria-pressed="true"]'}>
				<button class="nav-item" aria-pressed={panelOpen} onclick={() => togglePanel()}>{t('Notes')}</button>
			</div>
		</div>
	</header>

	<main class="content">
		{#key page.url.pathname}
			<div class="view" style:--from={slideFrom}>{@render children()}</div>
		{/key}
	</main>
</div>

<div class="side" class:open={panelOpen} class:resizing inert={!panelOpen} style:--panel-w="{panelW}px">
	<!-- A focusable separator is a real widget (arrow keys resize), which Svelte's check doesn't know. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class="grip"
		role="separator"
		aria-orientation="vertical"
		aria-label={t('Resize notes')}
		aria-valuenow={panelW}
		tabindex="0"
		onpointerdown={startResize}
		onkeydown={resizeKey}
		ondblclick={() => { panelW = 440; localStorage.removeItem('hub-panel-w'); }}
		data-tip={t('Drag to resize, double-click to reset')}
	></div>
	<NotesPanel onclose={() => togglePanel(false)} />
</div>

<ContextMenu />
<Tooltip />

{#if hub.halted}
	<!-- This tab can't save any more: say why and offer the way back. -->
	<div class="halt" role="alertdialog" aria-modal="true" aria-labelledby="halt-title">
		<div class="halt-card">
			<p id="halt-title">{hub.status === 'paused' ? t('Open in another tab') : t('Changed elsewhere')}</p>
			<button class="btn btn-primary" onclick={() => location.reload()}>{hub.status === 'paused' ? t('Use here') : t('Reload')}</button>
		</div>
	</div>
{/if}

<style>
	/* The page makes room and the panel slides in beside it; both move together. */
	.shell {
		min-height: 100dvh;
		transition: padding-right var(--dur-slow) var(--ease-out);
	}
	.shell.with-panel {
		padding-right: var(--panel-w);
	}
	.side {
		position: fixed;
		top: 0;
		right: 0;
		bottom: 0;
		z-index: 30;
		width: var(--panel-w, 440px);
		padding: var(--space-3) var(--space-3) var(--space-3) 0;
		translate: 100% 0;
		visibility: hidden;
		transition: translate var(--dur-slow) var(--ease-out), visibility 0s linear var(--dur-slow);
	}
	.side.open {
		translate: 0 0;
		visibility: visible;
		transition: translate var(--dur-slow) var(--ease-out), visibility 0s;
	}
	/* While dragging, the page follows the edge directly instead of easing after it. */
	.shell.resizing,
	.side.resizing {
		transition: none;
		user-select: none;
	}
	.grip {
		position: absolute;
		left: -6px;
		top: 0;
		bottom: 0;
		width: 18px;
		cursor: col-resize;
		touch-action: none;
		z-index: 1;
	}
	/* A small pill in the middle of the edge, shown on hover or while dragging. */
	.grip::after {
		content: '';
		position: absolute;
		left: 7px;
		top: 50%;
		width: 4px;
		height: 48px;
		translate: 0 -50%;
		border-radius: var(--radius-full);
		background: var(--c-text-3);
		opacity: 0;
		transition: opacity var(--dur-fast) var(--ease-out), height var(--dur-fast) var(--ease-out);
	}
	.grip:hover::after,
	.grip:focus-visible::after,
	.resizing .grip::after {
		opacity: 1;
		height: 72px;
	}
	.start {
		grid-column: 1;
		justify-self: start;
		min-width: 0;
	}
	.end {
		grid-column: 3;
		justify-self: end;
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.nav-item[aria-pressed='true'] {
		color: var(--c-text);
	}
	.end .pill {
		grid-column: auto;
	}

	/* ---------- Top ---------- */
	.top {
		position: sticky;
		top: 0;
		z-index: 20;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: var(--space-6);
		padding: var(--space-6) var(--space-16);
		pointer-events: none; /* only the pieces are clickable */
		/* Content scrolling up fades out behind the bar instead of colliding with it. */
		background: linear-gradient(to bottom, var(--c-bg) 55%, color-mix(in srgb, var(--c-bg) 0%, transparent));
	}
	.top > * {
		pointer-events: auto;
	}
	.pill {
		grid-column: 2;
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 4px; /* 44px links + 4 = the 52px every big control is */
		border-radius: var(--radius-full);
		background: color-mix(in srgb, var(--c-surface) 82%, transparent);
		backdrop-filter: blur(16px) saturate(1.3);
		-webkit-backdrop-filter: blur(16px) saturate(1.3);
		transition: background-color var(--dur-slow) var(--ease-out);
	}
	.nav-item {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: var(--control);
		padding: 0 var(--space-5);
		border-radius: var(--radius-full);
		color: var(--c-text-2);
		font-size: var(--text-md);
		font-weight: var(--weight-medium);
		white-space: nowrap;
		transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
	}
	.nav-item:hover {
		color: var(--c-text);
	}
	/* The highlight itself is the sliding .glide behind the links. */
	.nav-item[aria-current='page'] {
		color: var(--c-text);
	}
	.save-state {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		color: var(--c-text-3);
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--c-danger);
	}

	/* ---------- Paused / out-of-date tab ---------- */
	.halt {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: grid;
		place-items: center;
		padding: var(--space-6);
		background: color-mix(in srgb, var(--c-bg) 72%, transparent);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		animation: fade-in var(--dur-base) var(--ease-out) both;
	}
	.halt-card {
		display: flex;
		align-items: center;
		gap: var(--space-5);
		padding: var(--space-2) var(--space-2) var(--space-2) var(--space-6);
		border-radius: var(--radius-full);
		background: var(--c-surface);
		box-shadow: var(--shadow-pop);
		font-size: var(--text-md);
	}

	/* ---------- Content ---------- */
	.content {
		/* Pages size themselves to the room they actually have, which shrinks when notes
		   open beside them, not to the window. Only here: a size container pins anything
		   fixed inside it to itself, so the bar and its phone nav must stay outside. */
		container: page / inline-size;
		min-width: 0;
		padding: var(--space-16) var(--space-16) var(--space-24);
	}
	.view {
		max-width: var(--content-max);
		margin: 0 auto;
	}
	/* Each page arrives from the side of the tab you picked (or just fades, on first load). */
	.view {
		animation: page-in var(--dur-slow) var(--ease-out) both;
	}
	@keyframes page-in {
		from {
			opacity: 0;
			translate: calc(var(--from, 0) * 24px) 0;
		}
	}

	/* Not enough room for two screens: the notes cover the page instead. */
	@media (max-width: 900px) {
		.shell.with-panel {
			padding-right: 0;
		}
		.side {
			width: 100%;
			padding: var(--space-3);
		}
		.grip {
			display: none;
		}
	}

	/* Notes open beside the page: it has less room, so tighter edges and clipped names.
	   After the base rules so it wins over them; before the phone rules so they win over it. */
	/* Only the sides tighten: nothing may move up or down when notes open. */
	.with-panel .top {
		padding-inline: var(--space-6);
		gap: var(--space-3);
	}
	.with-panel .content {
		padding-inline: var(--space-6);
	}
	.with-panel .nav-item {
		padding: 0 var(--space-4);
	}
	.with-panel .start {
		overflow: hidden;
	}
	@media (max-width: 900px) {
		.top {
			padding: var(--space-5) var(--space-6);
		}
		.content {
			padding: var(--space-10) var(--space-6) var(--space-24);
		}
	}

	/* Phones: the same pill, moved to the thumb. */
	@media (max-width: 680px) {
		.top {
			position: static;
			grid-template-columns: minmax(0, 1fr) auto;
			padding: var(--space-4) var(--space-5);
		}
		.end {
			grid-column: 2;
		}
		nav.pill {
			position: fixed;
			z-index: 25; /* the bar it lives in is static here, so it needs its own layer: over the page, under notes and menus */
			left: 50%;
			bottom: calc(var(--space-4) + env(safe-area-inset-bottom));
			translate: -50% 0;
			box-shadow: var(--shadow-pop);
		}
		.nav-item {
			padding: 0 var(--space-3);
			font-size: var(--text-sm);
		}
		.content {
			padding: var(--space-4) var(--space-5) calc(120px + env(safe-area-inset-bottom));
		}
	}
</style>