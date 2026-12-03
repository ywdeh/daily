<script>
	import { onMount, tick, untrack } from 'svelte';
	import { page, navigating } from '$app/state';
	import { goto, preloadCode, preloadData } from '$app/navigation';
	import { Hub, setHub } from '#lib/hub.svelte.js';
	import { connect } from '#lib/sync.svelte.js';
	import { Panel } from '#lib/panel.svelte.js';
	import { calm, applyTheme } from '#lib/theme.js';
	import { switchLanguage } from '#lib/transitions.js';
	import { setSfx } from '#lib/sfx.js';
	import { toast } from '#lib/toasts.svelte.js';
	import { glide } from '#lib/glide.js';
	import { ctx, openMenu } from '#lib/contextmenu.svelte.js';
	import { shortcuts } from '#lib/shortcuts.js';
	import { i18n, t } from '#lib/i18n.svelte.js';
	import ContextMenu from '#lib/components/ContextMenu.svelte';
	import NotesPanel from '#lib/components/NotesPanel.svelte';
	import Tooltip from '#lib/components/Tooltip.svelte';
	import People from '#lib/components/People.svelte';
	import Pet from '#lib/components/Pet.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { data, children } = $props();

	// Created once from the server snapshot; from here on the client owns the state.
	// svelte-ignore state_referenced_locally
	const hub = setHub(new Hub(data.state, data.account, data.people));
	// svelte-ignore state_referenced_locally
	const panel = new Panel(data.panel);

	// ---- Settings that reach past the page ----
	// The language: set before the first render too, so the server's page is already in it.
	i18n.lang = hub.data.settings.lang;
	$effect.pre(() => {
		const lang = hub.data.settings.lang;
		if (lang === untrack(() => i18n.lang)) return;
		// A guest's own language, arriving with their data on load: just use it.
		if (!untrack(() => shown)) return void (i18n.lang = lang);
		switchLanguage(lang, async () => {
			calm(() => (i18n.lang = lang));
			await tick();
		});
	});
	$effect(() => {
		document.documentElement.lang = hub.data.settings.lang;
		localStorage.setItem('hub-lang', hub.data.settings.lang); // for the sign-in page
	});
	const themed = { fade: false };
	$effect(() => applyTheme(hub.data.settings.theme, hub.accent, themed));
	$effect(() => setSfx(hub.data.settings.sfx));

	// Save every change (debounced inside hub). The first run only tracks, unless the
	// account is new and has never been saved.
	let first = true;
	$effect(() => {
		JSON.stringify(hub.data); // deep-track
		if (!first || hub.isNew) hub.scheduleSave();
		first = false;
	});

	// A guest's hub is read from this browser here, before the page fades in (routes/+layout).
	let shown = false;
	// Read once, as each page is made: false only for the one the site opens on.
	const arriving = () => shown;
	onMount(() => {
		hub.loadLocal();
		tick().then(() => (shown = true));
		if (page.url.searchParams.has('welcome')) {
			toast(t('your hub is ready, make it your own'));
			history.replaceState(history.state, '', '/');
		}
		// Fetch every tab's code once the page is idle, so later switches don't wait for it.
		const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 300));
		idle(() => KEYED.forEach((n) => preloadCode(n.href)));
		return connect(hub, data.account.id);
	});

	// ---- Tabs ----
	// Number keys follow the tabs from left to right; the one after the last opens notes.
	const NAV = [
		{ href: '/', label: 'today' },
		{ href: '/learn', label: 'learn', key: 'l' },
		{ href: '/routines', label: 'routines' }
	];
	// Settings isn't a place you go every day: a gear at the end of the bar, still on ",".
	const SETTINGS = { href: '/settings', label: 'settings', key: ',' };
	const KEYED = [...NAV, SETTINGS];
	const NOTES_KEY = String(NAV.length + 1);
	const tabIndex = (path) => KEYED.findIndex((n) => (n.href === '/' ? path === '/' : path.startsWith(n.href)));
	// A page on its way in: the tab moves at once and the page area shows a spinner until
	// the new page is ready, instead of the old page sitting there frozen.
	const pending = $derived(navigating.to && navigating.to.url.pathname !== page.url.pathname ? navigating.to.url.pathname : null);
	const active = (href) => tabIndex(pending ?? page.url.pathname) === KEYED.findIndex((n) => n.href === href);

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

	// ---- Shortcuts ----
	function onKeydown(e) {
		// A page that handles a key itself (a lesson uses 1–4 for answers) prevents it first.
		if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || ctx.open || shortcuts.paused) return;
		// Keys can come from the window itself (nothing focused), which isn't an element.
		const el = e.target instanceof Element ? e.target : null;
		if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
		const nav = NAV.find((n, i) => e.key === String(i + 1)) ?? KEYED.find((n) => n.key === e.key.toLowerCase());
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
			panel.toggle();
		}
	}
</script>

<svelte:window onkeydown={onKeydown} oncontextmenu={onContextMenu} />

<div class="shell" class:with-panel={panel.open} class:resizing={panel.resizing} style:--panel-w="{panel.width}px">
	<header class="top">
		<!-- Your pet lives at the start of the bar and walks out along it. -->
		<div class="start"><Pet /></div>
		<!-- The one floating thing on the page: a small pill in the middle of the bar. -->
		<nav class="pill has-glide" aria-label={t('main')} use:glide={'[aria-current="page"]'}>
			{#each NAV as item}
				<!-- Buttons, not links: nothing to drag off by a quick click, no address shown on
				     hover. The next page is still fetched as you point at it. -->
				<button
					class="nav-item"
					aria-current={active(item.href) ? 'page' : undefined}
					onpointerenter={() => preloadData(item.href)}
					onfocus={() => preloadData(item.href)}
					onclick={() => goto(item.href)}
				>
					{t(item.label)}
				</button>
			{/each}
		</nav>

		<div class="end">
			<!-- Silent while saving works; speaks up only when it doesn't. -->
			<span class="save-state" role="status">
				{#if hub.status === 'error'}<span class="dot"></span>{t('not saved, retrying')}{/if}
			</span>
			<div class="people"><People compact /></div>
			<!-- Same pill as the main one: notes open beside the page instead of replacing it. -->
			<div class="pill has-glide" use:glide={'[aria-pressed="true"]'}>
				<button class="nav-item" aria-pressed={panel.open} onclick={() => panel.toggle()}>{t('notes')}</button>
			</div>
			<button
				class="icon-btn gear"
				class:here={active(SETTINGS.href)}
				aria-current={active(SETTINGS.href) ? 'page' : undefined}
				aria-label={t('settings')}
				data-tip={t('settings')}
				data-key=","
				onpointerenter={() => preloadData(SETTINGS.href)}
				onclick={() => goto(SETTINGS.href)}
			><Icon name="settings" /></button>
		</div>
	</header>

	<main class="content">
		{#if pending}
			<div class="loading" role="status" aria-label={t('loading')}><span class="spinner"></span></div>
		{/if}
		<div class="view-wrap" class:hidden={!!pending}>
			{#key page.url.pathname}
				<div class="view" class:arrive={arriving()}>{@render children()}</div>
			{/key}
		</div>
	</main>
</div>

<div class="side" class:open={panel.open} class:resizing={panel.resizing} inert={!panel.open} style:--panel-w="{panel.width}px">
	<!-- A focusable separator is a real widget (arrow keys resize), which Svelte's check doesn't know. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class="grip"
		role="separator"
		aria-orientation="vertical"
		aria-label={t('resize notes')}
		aria-valuenow={panel.width}
		tabindex="0"
		onpointerdown={panel.startDrag}
		onkeydown={panel.key}
		ondblclick={() => panel.reset()}
		data-tip={t('drag to resize, double-click to reset')}
	></div>
	<NotesPanel onclose={() => panel.toggle(false)} />
</div>

<ContextMenu />
<Tooltip />

{#if hub.halted}
	<!-- This tab can't save any more: say why and offer the way back. -->
	<div class="halt" role="alertdialog" aria-modal="true" aria-labelledby="halt-title">
		<div class="halt-card">
			<p id="halt-title">{hub.status === 'paused' ? t('open in another tab') : t('changed elsewhere')}</p>
			<button class="btn btn-primary" onclick={() => location.reload()}>{hub.status === 'paused' ? t('use here') : t('reload')}</button>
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
	.people {
		min-width: 0;
		overflow: hidden;
	}
	.gear {
		color: var(--c-text-2);
	}
	.gear.here {
		color: var(--c-text);
		background: var(--c-surface-hover);
	}
	.end {
		grid-column: 3;
		justify-self: end;
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	nav.pill {
		grid-column: 2;
	}
	.nav-item[aria-pressed='true'] {
		color: var(--c-text);
	}

	/* ---------- Top ---------- */
	.top {
		position: sticky;
		top: 0;
		z-index: 20;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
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
		flex: none;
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
	/* The highlight itself is the sliding .glide behind the tabs. */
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
	/* Every page is one column in the middle of the screen, and everything in it starts
	   from the column's left edge: titles, rows and controls all line up there. */
	.view {
		max-width: var(--page-max, 960px);
		margin: 0 auto;
	}
	.view-wrap.hidden {
		display: none;
	}
	/* A page fades in where it stands: nothing slides sideways. */
	.view.arrive {
		animation: page-in var(--dur-base) var(--ease-out) both;
	}
	@keyframes page-in {
		from {
			opacity: 0;
		}
	}
	/* Waiting for a page: a spinner in the middle of the screen, shown only if it takes a moment. */
	.loading {
		position: fixed;
		inset: 0;
		display: grid;
		place-items: center;
		pointer-events: none;
		animation: fade-in var(--dur-base) var(--ease-out) 120ms both;
	}
	.with-panel .loading {
		right: var(--panel-w);
	}
	.spinner {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		border: 3px solid var(--c-surface-hover);
		border-top-color: var(--c-accent);
		animation: spin 0.7s linear infinite;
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
			gap: var(--space-2);
		}
		.people {
			display: none;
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