<script>
	import { flip } from 'svelte/animate';
	import { fade, slide } from 'svelte/transition';
	import { getHub, ALL_DAYS, parseGoal } from '#lib/hub.svelte.js';
	import { DUR, ease, rowIn, rowOut } from '#lib/motion.js';
	import { toast } from '#lib/toasts.svelte.js';
	import { formatShort, WEEK_ORDER, weekdaysShort } from '#lib/dates.js';
	import { t, plural } from '#lib/i18n.svelte.js';
	import Icon from '#lib/components/Icon.svelte';
	import DayPicker from '#lib/components/DayPicker.svelte';
	import { menu } from '#lib/contextmenu.svelte.js';

	const hub = getHub();

	let title = $state('');
	let days = $state([...ALL_DAYS]);
	let goal = $state(1); // the new routine: 1 = done or not, more = counted
	let dragIndex = $state(-1);
	let overIndex = $state(-1);
	let rows = {};
	let openId = $state(null); // the routine whose days are being edited

	function describe(d) {
		if (d.length === 7) return t('every day');
		const key = [...d].sort().join();
		if (key === '1,2,3,4,5') return t('weekdays');
		if (key === '0,6') return t('weekends');
		return WEEK_ORDER.filter((x) => d.includes(x)).map((x) => weekdaysShort()[x]).join(', ');
	}

	function add(e) {
		e.preventDefault();
		if (!title.trim()) return;
		// "water x8" still works as a shortcut; otherwise the choice below the field counts.
		const parsed = parseGoal(title);
		hub.addRoutine(parsed.title, days, undefined, parsed.goal > 1 ? parsed.goal : goal);
		title = '';
		days = [...ALL_DAYS];
		goal = 1;
	}

	const clampGoal = (g) => Math.max(1, Math.min(99, g));
	/** The last count a routine had, so switching to "done" and back keeps it. */
	const lastGoal = {};
	function setGoal(r, g) {
		g = clampGoal(g);
		if ((r.goal ?? 1) > 1) lastGoal[r.id] = r.goal;
		hub.updateRoutine(r.id, { goal: g > 1 ? g : undefined }); // 1 = a plain checkbox, saved as no goal
	}
	const timesADay = (g) => t('{n}× a day', { n: g });

	function remove(r) {
		const undo = hub.removeRoutine(r.id);
		toast(t('deleted “{title}”', { title: r.title }), { action: { label: t('undo'), run: undo } });
	}

	function itemMenu(r, i, node) {
		const last = hub.routines.length - 1;
		const edit = [
			{ label: t('rename'), icon: 'edit', run: () => node.querySelector('.name')?.focus() },
			{ label: openId === r.id ? t('hide days') : t('change days'), icon: 'calendar', run: () => (openId = openId === r.id ? null : r.id) }
		];
		if (hub.placeholders) return edit;
		return [
			...edit,
			{ label: t('move up'), disabled: i === 0, run: () => move(i, -1) },
			{ label: t('move down'), disabled: i === last, run: () => move(i, 1) },
			'sep',
			{ label: t('delete'), icon: 'trash', danger: true, run: () => remove(r) }
		];
	}

	function drop(i) {
		if (dragIndex !== -1) hub.moveRoutine(dragIndex, i);
		dragIndex = overIndex = -1;
	}
	function move(i, dir) {
		const j = i + dir;
		if (j >= 0 && j < hub.routines.length) hub.moveRoutine(i, j);
	}
	const cellTip = (h) =>
		`${formatShort(h.key)}: ${h.s === 'done' ? t('done') : h.s === 'missed' ? t('missed') : h.s === 'pending' ? t('today') : t('not scheduled')}`;
</script>

<svelte:head><title>{t('routines')}</title></svelte:head>

<header class="hero">
	<h1 class="headline">{t('routines')}</h1>
</header>

{#snippet kindPicker(/** @type {number} */ g, /** @type {(g: number) => void} */ set, /** @type {number} */ back = 8)}
	<!-- Two kinds only: ticked once, or counted up to a number. -->
	<div class="kind">
		<div class="segmented sm" role="group" aria-label={t('kind of routine')}>
			<button type="button" aria-pressed={g === 1} onclick={() => set(1)}>{t('done / not done')}</button>
			<button type="button" aria-pressed={g > 1} onclick={() => g === 1 && set(back)}>{t('count')}</button>
		</div>
		{#if g > 1}
			<div class="stepper" transition:slide={{ axis: 'x', duration: DUR.fast, easing: ease }}>
				<button type="button" class="icon-btn" onclick={() => set(Math.max(2, g - 1))} disabled={g <= 2} aria-label={t('fewer times a day')}><Icon name="minus" /></button>
				<span class="tabular">{timesADay(g)}</span>
				<button type="button" class="icon-btn" onclick={() => set(clampGoal(g + 1))} aria-label={t('more times a day')}><Icon name="plus" /></button>
			</div>
		{/if}
	</div>
{/snippet}

<form class="new" onsubmit={add}>
	<div class="add">
		<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" class="inline-input" placeholder={t('add a routine')} bind:value={title} aria-label={t('new daily routine')} />
		{#if title.trim()}<button class="btn btn-primary btn-sm" transition:slide={{ axis: 'x', duration: DUR.fast, easing: ease }}>{t('add')}</button>{/if}
	</div>
	{#if title.trim()}
		<div class="new-options" transition:slide={{ duration: DUR.base, easing: ease }}>
			{@render kindPicker(goal, (g) => (goal = g))}
			<DayPicker {days} onchange={(d) => (days = d)} />
		</div>
	{/if}
</form>

<ul class="list">
	{#each hub.routines as r, i (r.id)}
		<!-- Reorder with right-click: move up / move down. -->
		<li
			class="item"
			class:placeholder={hub.placeholders}
			bind:this={rows[r.id]}
			use:menu={() => itemMenu(r, i, rows[r.id])}
			animate:flip={{ duration: DUR.base, easing: ease }}
			in:rowIn={{ swap: hub.placeholders || hub.routines.length === 1, first: i === 0 }}
			out:rowOut={{ swap: hub.placeholders, first: i === 0 }}
		>

			<div class="main">
				<!-- A starter's name is the field's placeholder: type a name and it's yours. -->
				<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other"
					class="name"
					value={hub.placeholders ? '' : r.title}
					placeholder={r.title}
					onchange={(e) => {
						const v = e.currentTarget.value.trim();
						if (v) hub.updateRoutine(r.id, { title: v });
						else e.currentTarget.value = hub.placeholders ? '' : r.title;
					}}
					onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
					aria-label={t('routine name')}
				/>
				<div class="meta">
					{@render kindPicker(r.goal ?? 1, (g) => setGoal(r, g), lastGoal[r.id] ?? 8)}
					<button class="days-link" aria-expanded={openId === r.id} onclick={() => (openId = openId === r.id ? null : r.id)}>{describe(r.days)}</button>
				</div>
				{#if openId === r.id}
					<div class="days-edit" transition:slide={{ duration: DUR.base, easing: ease }}>
						<DayPicker days={r.days} onchange={(d) => hub.updateRoutine(r.id, { days: d })} />
					</div>
				{/if}
			</div>

			<!-- Placeholders can't be deleted: they go once you add your own. -->
			{#if !hub.placeholders}
				<button class="icon-btn danger on-hover" transition:fade={{ duration: DUR.base, easing: ease }} onclick={() => remove(r)} aria-label={t('delete routine')} data-tip={t('delete routine')}><Icon name="trash" /></button>
			{/if}
		</li>
	{:else}
		<li class="empty-line">{t('no routines yet. add the first thing you want to do every day')}</li>
	{/each}
</ul>

<style>
	.list {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.item {
		position: relative;
		display: flex;
		align-items: center;
		gap: var(--space-6);
		padding: var(--space-4);
		margin: 0 calc(var(--space-4) * -1);
		border-radius: var(--radius-md);
		transition: background-color var(--dur-fast) var(--ease-out), opacity var(--dur-fast) var(--ease-out);
	}
	.item:hover {
		background: var(--c-surface-hover);
	}
	.main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.name {
		width: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		font-size: var(--text-xl);
		font-weight: var(--weight-medium);
		letter-spacing: var(--track-xl);
		caret-color: var(--c-accent);
	}
	.name:focus-visible {
		box-shadow: none;
	}
	.meta {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-4);
		min-height: var(--control-sm);
	}
	.days-link {
		font-size: var(--text-lg);
		color: var(--c-text-2);
		transition: color var(--dur-fast) var(--ease-out);
	}
	.days-link:hover,
	.days-link[aria-expanded='true'] {
		color: var(--c-accent);
	}
	/* The starters before you've used one: worded like a field's placeholder. */
	.item.placeholder .days-link:not(:hover, [aria-expanded='true']) {
		color: var(--c-text-3);
	}
	.kind {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.stepper {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		white-space: nowrap;
	}
	.stepper .icon-btn {
		width: var(--control-sm);
		height: var(--control-sm);
	}
	.stepper span {
		min-width: 88px;
		text-align: center;
		font-size: var(--text-sm);
		font-weight: var(--weight-medium);
	}
	.days-edit {
		padding-top: var(--space-2);
	}
	.new {
		margin-bottom: var(--space-8);
	}
	.new-options {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-3) var(--space-6);
		padding-top: var(--space-2);
	}

	/* No checkboxes here to line the plus up with: the pill shares the rows' hover edge. */
	.add {
		/* Same edges as the rows below it. */
		margin: 0 -20px;
	}
	.list {
		max-width: 960px;
	}

	/* A phone: the name gets the room; long-press opens the menu with Move up/down and Delete. */
	@container page (max-width: 480px) {
		.item {
			gap: var(--space-3);
		}
		.item .on-hover {
			display: none;
		}
		.name {
			font-size: var(--text-lg);
		}
		.days-link {
			font-size: var(--text-md);
			text-align: left;
		}
	}
</style>
