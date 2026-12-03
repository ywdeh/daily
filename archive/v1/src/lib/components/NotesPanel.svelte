<script>
	// Notes as a second screen: docked on the right, beside whatever page is open.
	// One column that slides between the list and the note you're writing.
	import { flip } from 'svelte/animate';
	import { fly } from 'svelte/transition';
	import { getHub } from '#lib/hub.svelte.js';
	import { DUR, ease } from '#lib/motion.js';
	import { toast } from '#lib/toasts.svelte.js';
	import Icon from '#lib/components/Icon.svelte';
	import { menu } from '#lib/contextmenu.svelte.js';
	import { aboutNote } from '#lib/about.js';
	import { i18n, locale, t } from '#lib/i18n.svelte.js';

	let { onclose } = $props();
	const hub = getHub();
	const ABOUT = $derived(aboutNote(i18n.lang));

	let query = $state('');
	let openId = $state(typeof localStorage !== 'undefined' ? localStorage.getItem('hub-panel-note') : null);
	let dir = $state(1); // 1 = into a note, -1 = back to the list
	let focusNew = false;

	const note = $derived(hub.data.notes.find((n) => n.id === openId) ?? null);
	// The built-in note: same for everyone, read-only, always last and quiet.
	const reading = $derived(openId === ABOUT.id);
	const aboutShown = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return !q || ABOUT.title.includes(q) || ABOUT.body.includes(q);
	});
	const updated = $derived(new Date(ABOUT.updated + 'T12:00').toLocaleDateString(locale(), { month: 'long', day: 'numeric' }).toLowerCase());
	const list = $derived(
		[...hub.data.notes]
			.filter((n) => {
				const q = query.trim().toLowerCase();
				return !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
			})
			.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt)
	);

	$effect(() => {
		if (note || reading) localStorage.setItem('hub-panel-note', openId);
		else localStorage.removeItem('hub-panel-note');
	});

	function dropIfEmpty() {
		if (note && !note.title.trim() && !note.body.trim()) hub.removeNote(note.id);
	}
	function open(id) {
		dir = 1;
		openId = id;
	}
	function back() {
		dropIfEmpty();
		dir = -1;
		openId = null;
	}
	function create() {
		dropIfEmpty();
		focusNew = true;
		dir = 1;
		openId = hub.addNote().id;
		query = '';
	}
	function remove(n = note) {
		if (!n) return;
		const label = n.title || t('untitled');
		const undo = hub.removeNote(n.id);
		if (openId === n.id) {
			dir = -1;
			openId = null;
		}
		toast(t('deleted “{title}”', { title: label }), { action: { label: t('undo'), run: undo } });
	}
	// Right-click on a note in the list: the same things the open note offers.
	const noteMenu = (n) => [
		{ label: t('open'), icon: 'right', run: () => open(n.id) },
		{ label: n.pinned ? t('unpin') : t('pin'), icon: 'pin', run: () => hub.updateNote(n.id, { pinned: !n.pinned }) },
		'sep',
		{ label: t('delete'), icon: 'trash', danger: true, run: () => remove(n) }
	];
	function grab(node) {
		if (focusNew) {
			focusNew = false;
			node.focus();
		}
	}
	function autosize(node) {
		const fit = () => {
			node.style.height = 'auto';
			node.style.height = node.scrollHeight + 'px';
		};
		fit();
		node.addEventListener('input', fit);
		return { update: fit, destroy: () => node.removeEventListener('input', fit) };
	}
	const preview = (n) => n.body.replace(/\s+/g, ' ').trim().slice(0, 60) || t('no content');
	const slideIn = () => ({ x: dir * 48, duration: DUR.base, easing: ease, opacity: 0 });
</script>

<aside class="panel" aria-label={t('notes')}>
	<div class="head">
		{#if note || reading}
			<button class="icon-btn" onclick={back} aria-label={t('all notes')} data-tip={t('all notes')}><Icon name="left" /></button>
		{/if}
		<h2>{t('notes')}</h2>
		<button class="icon-btn" onclick={create} aria-label={t('new note')} data-tip={t('new note')}><Icon name="plus" /></button>
		<button class="icon-btn" onclick={onclose} aria-label={t('close notes')} data-tip={t('close notes')} data-key="4"><Icon name="x" /></button>
	</div>

	<div class="views">
		{#key note?.id ?? (reading ? ABOUT.id : 'list')}
			<div class="view" in:fly={slideIn()} out:fly={{ ...slideIn(), x: -dir * 48 }}>
				{#if reading}
					<article class="note about">
						<h3 class="title copy">{ABOUT.title}</h3>
						<p class="stamp">{t('updated {date}', { date: updated })}</p>
						<p class="about-body copy">{ABOUT.body}</p>
					</article>
				{:else if note}
					<div class="note">
						<div class="note-tools">
							<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other"
								use:grab
								class="title"
								placeholder={t('untitled')}
								value={note.title}
								oninput={(e) => hub.updateNote(note.id, { title: e.currentTarget.value })}
								onkeydown={(e) => {
									if (e.key === 'Enter') {
										e.preventDefault();
										e.currentTarget.closest('.note')?.querySelector('textarea')?.focus();
									}
								}}
								aria-label={t('note title')}
							/>
							<button class="icon-btn" class:on={note.pinned} onclick={() => hub.updateNote(note.id, { pinned: !note.pinned })} aria-pressed={note.pinned} aria-label={note.pinned ? t('unpin') : t('pin')} data-tip={note.pinned ? t('unpin') : t('pin')}><Icon name="pin" /></button>
							<button class="icon-btn danger" onclick={() => remove()} aria-label={t('delete note')} data-tip={t('delete note')}><Icon name="trash" /></button>
						</div>
						<textarea autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other"
							class="body"
							placeholder={t('start writing')}
							value={note.body}
							use:autosize
							oninput={(e) => hub.updateNote(note.id, { body: e.currentTarget.value })}
							aria-label={t('note body')}
						></textarea>
					</div>
				{:else}
					<label class="search">
						<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" class="inline-input" placeholder={t('search')} bind:value={query} aria-label={t('search notes')} />
					</label>
					<ul>
						{#each list as n (n.id)}
							<li use:menu={() => noteMenu(n)} animate:flip={{ duration: DUR.base, easing: ease }}>
								<button class="item" onclick={() => open(n.id)}>
									<span class="i-title">{#if n.pinned}<Icon name="pin" />{/if}{n.title || t('untitled')}</span>
									<span class="i-prev">{preview(n)}</span>
								</button>
							</li>
						{:else}
							{#if !aboutShown}<li class="empty-line">{query ? t('no notes match') : t('no notes yet')}</li>{/if}
						{/each}
						{#if aboutShown}
							<li>
								<button class="item muted-item" onclick={() => open(ABOUT.id)}>
									<span class="i-title">{ABOUT.title}</span>
									<span class="i-prev">{preview(ABOUT)}</span>
								</button>
							</li>
						{/if}
					</ul>
				{/if}
			</div>
		{/key}
	</div>
</aside>

<style>
	.panel {
		height: 100%;
		display: flex;
		flex-direction: column;
		border-radius: var(--radius-lg);
		background: var(--c-surface);
		overflow: hidden;
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-4) var(--space-4) var(--space-2) var(--space-6);
	}
	.head .icon-btn:first-child {
		margin-left: calc(var(--space-3) * -1);
	}
	h2 {
		flex: 1;
		font-size: var(--text-xl);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-xl);
	}
	/* The list and a note share one cell while they slide past each other. */
	.views {
		flex: 1;
		min-height: 0;
		display: grid;
		overflow: hidden;
	}
	.view {
		grid-area: 1 / 1;
		min-height: 0;
		overflow: auto;
		padding: var(--space-2) var(--space-6) var(--space-8);
	}
	.search {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding: 0 var(--space-4);
		border-radius: var(--radius-full);
		background: var(--c-bg);
		color: var(--c-text-3);
		margin-bottom: var(--space-4);
		transition: background-color var(--dur-fast) var(--ease-out);
	}
	.search:focus-within {
		background: color-mix(in srgb, var(--c-accent) 10%, var(--c-bg));
	}
	.search .inline-input {
		height: var(--control);
		font-size: var(--text-md);
		color: var(--c-text);
	}
	ul {
		margin: 0 calc(var(--space-3) * -1);
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.item {
		width: 100%;
		display: grid;
		gap: 2px;
		text-align: left;
		padding: var(--space-3);
		border-radius: var(--radius-md);
		transition: background-color var(--dur-fast) var(--ease-out);
	}
	.item:hover {
		background: var(--c-surface-hover);
	}
	.i-title {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-weight: var(--weight-medium);
		font-size: var(--text-md);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.i-title :global(svg) {
		color: var(--c-accent);
		flex: none;
	}
	.i-prev {
		font-size: var(--text-sm);
		color: var(--c-text-2);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	/* The built-in note: quieter than your own, and only to read. */
	.muted-item .i-title,
	.muted-item .i-prev {
		color: var(--c-text-3);
	}
	.muted-item:hover .i-title {
		color: var(--c-text-2);
	}
	.about .title {
		font-size: var(--text-xl);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-xl);
		color: var(--c-text-2);
	}
	.stamp {
		margin-top: var(--space-1);
		font-size: var(--text-sm);
		color: var(--c-text-3);
	}
	.about-body {
		margin-top: var(--space-6);
		white-space: pre-wrap;
		font-size: var(--text-md);
		line-height: var(--leading-loose);
		color: var(--c-text-2);
	}
	.note-tools {
		display: flex;
		align-items: center;
		gap: var(--space-1);
	}
	.title {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		font-size: var(--text-xl);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-xl);
		padding: 0;
	}
	.body {
		width: 100%;
		min-height: 300px;
		margin-top: var(--space-4);
		border: 0;
		background: transparent;
		resize: none;
		font-size: var(--text-md);
		line-height: var(--leading-loose);
		padding: 0;
	}
	.title::placeholder,
	.body::placeholder {
		color: var(--c-text-3);
	}
	.title:focus-visible,
	.body:focus-visible {
		box-shadow: none;
	}
</style>
