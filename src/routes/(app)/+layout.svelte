<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { AppState, set_app } from '#lib/state/app_state.svelte.js';
	import { start_clock } from '#lib/state/clock.svelte.js';
	import { set_sounds } from '#lib/ui/sounds.js';
	import { set_language, words } from '#lib/ui/words.svelte.js';
	import { session } from '#lib/learn/session.svelte.js';
	import { places, settings_place } from '#lib/ui/places.js';
	import Dock from '#lib/ui/dock.svelte';
	import Tooltip from '#lib/ui/tooltip.svelte';
	import Toaster from '#lib/ui/toaster.svelte';
	import ContextMenu from '#lib/ui/context_menu.svelte';
	import Wisp from '#lib/wisp/wisp.svelte';
	import LessonPlayer from '#lib/learn/player/lesson_player.svelte';
	import WispBubble from '#lib/wisp/wisp_bubble.svelte';
	import { tutor } from '#lib/tutor/tutor.svelte.js';
	import { page_context } from '#lib/tutor/page_context.js';
	import { memory_of, remember } from '#lib/tutor/memory.js';
	import { course_list } from '#lib/learn/courses/index.js';

	let { data, children } = $props();

	// svelte-ignore state_referenced_locally
	const app = set_app(new AppState(data.saved));
	// What the wisp is told about the page whenever you talk with it.
	tutor.describe = () => page_context(app);
	// What it keeps about you goes with your account (and is saved like any change).
	tutor.remember = (fact) => remember(memory_of(app.data), fact);
	// Accounts from before it have no memory yet: made here, so it's always there to change.
	// svelte-ignore state_referenced_locally
	memory_of(app.data);
	$effect.pre(() => void memory_of(app.data));

	// Every change is saved shortly after (the first run only starts tracking).
	let tracking = false;
	$effect(() => {
		JSON.stringify(app.data);
		if (tracking) app.save_soon();
		tracking = true;
	});
	$effect(() => set_sounds(app.data.settings.sound));
	// The language at once, so the page arrives in it; then as it's changed.
	// svelte-ignore state_referenced_locally
	set_language(app.data.settings.language);
	$effect(() => {
		set_language(app.data.settings.language);
		document.documentElement.lang = words.language;
	});

	// The first page comes with the whole page's fade in (app.html); every one after fades in
	// where it stands. Not reactive on purpose: each page's view reads it once, as it's made,
	// so the first view never gets `arrive` added later (which would fade it in a second time).
	// svelte-ignore non_reactive_update
	let shown = false;

	onMount(() => {
		shown = true;
		const stop_clock = start_clock();
		const save_on_leave = () => document.visibilityState === 'hidden' && app.save_now(true);
		document.addEventListener('visibilitychange', save_on_leave);
		const stop_sharing = app.share();
		return () => {
			stop_clock();
			stop_sharing();
			document.removeEventListener('visibilitychange', save_on_leave);
		};
	});

	// 1, 2, 3 pick the course; with shift they're the dock's buttons in order (3 talks, 4 is settings); t calls the
	// wisp to talk. No other keys, except inside a lesson.
	function on_key(event) {
		if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
		// Escape sends the wisp off, wherever you are.
		if (event.key === 'Escape' && tutor.open) {
			event.preventDefault();
			return tutor.end();
		}
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
		// t calls the wisp over to talk, anywhere, in a lesson too (or, already talking, puts
		// you back in the field); it never sends it off, so in the field it's just a letter.
		// Escape does that. By the key itself, so it's the same whatever the keyboard's language.
		if (event.code === 'KeyT' && !event.shiftKey) {
			event.preventDefault();
			if (tutor.open) return document.querySelector('[data-wisp-talk] textarea')?.focus();
			return tutor.start();
		}
		// By the key itself, so shift doesn't turn 1 into !.
		const digit = /^Digit([1-9])$/.exec(event.code)?.[1];
		if (!digit) return;
		// Shift 3, the talk button's place in the dock, opens and closes the chat, in a lesson too.
		if (event.shiftKey && digit === '3') {
			event.preventDefault();
			return tutor.toggle();
		}
		if (session.current) return;
		if (event.shiftKey) {
			const place = places.find((p) => p.key === digit) ?? (settings_place.key === digit ? settings_place : null);
			if (!place) return;
			event.preventDefault();
			goto(place.href);
		} else {
			const course = course_list[+digit - 1];
			if (!course) return;
			event.preventDefault();
			app.data.learning.course = course.id;
		}
	}

	// Like a desktop app: no browser menu, except in fields and on selected text.
	function on_context_menu(event) {
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('input, textarea, [contenteditable="true"], .copy')) return;
		if (String(getSelection() ?? '').trim()) return;
		event.preventDefault();
	}
</script>

<svelte:window onkeydown={on_key} oncontextmenu={on_context_menu} />

<main class="content">
	{#if session.current}
		{#key session.current.key}
			<div class="view arrive"><LessonPlayer current={session.current} /></div>
		{/key}
	{:else}
		{#key page.url.pathname}
			<div class="view" class:arrive={shown}>{@render children()}</div>
		{/key}
	{/if}
</main>

<Dock />
<Wisp />
<WispBubble />
<Tooltip />
<Toaster />
<ContextMenu />

<style>
	/* Every page is one column in the middle of the screen, starting a good way down (the
	   same height on every page, so what's on top of each stays put as you switch); the
	   bottom keeps clear of the dock. */
	.content {
		padding: clamp(var(--space_12), 28dvh, 300px) var(--space_16) calc(var(--space_16) + var(--control) + var(--space_6));
	}
	.view {
		width: 100%;
		max-width: 1040px;
		margin: 0 auto;
	}
	.view.arrive {
		animation: page_in var(--base) var(--ease) both;
	}
	@keyframes page_in {
		from {
			opacity: 0;
		}
	}
	@media (max-width: 900px) {
		.content {
			padding: clamp(var(--space_8), 20dvh, 200px) var(--space_6) calc(var(--space_16) + var(--control) + var(--space_6));
		}
	}
	@media (max-width: 640px) {
		.content {
			/* Clear of the notch above and the home bar below (the page runs edge to edge). */
			padding: calc(var(--space_8) + env(safe-area-inset-top)) calc(var(--space_4) + env(safe-area-inset-right)) calc(var(--space_12) + var(--control) + var(--space_4) + env(safe-area-inset-bottom)) calc(var(--space_4) + env(safe-area-inset-left));
		}
	}
</style>
