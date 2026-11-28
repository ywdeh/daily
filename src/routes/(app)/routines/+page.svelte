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
	let dragIndex = $state(-1);
	let overIndex = $state(-1);
	let rows = {};
	let openId = $state(null); // the routine whose days are being edited

	// The header's one line: the numbers worth knowing, said plainly.
	const kicker = $derived.by(() => {
		const list = hub.routines;
		if (!list.length) return t('The things you do on repeat');
		const best = Math.max(0, ...list.map((r) => hub.streak(r)));
		const rates = list.map((r) => hub.completionRate(r)).filter((x) => x !== null);
		const avg = rates.length ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 100) : null;
		const parts = [];
		if (best >= 2) parts.push(t('Best streak {n} {days}', { n: best, days: plural(best, 'day', 'days') }));
		if (avg !== null) parts.push(t('{n}% kept over 30 days', { n: avg }));
		return parts.length ? parts.join(', ') : t('They reset every morning');
	});

	function describe(d) {
		if (d.length === 7) return t('Every day');
		const key = [...d].sort().join();
		if (key === '1,2,3,4,5') return t('Weekdays');
		if (key === '0,6') return t('Weekends');
		return WEEK_ORDER.filter((x) => d.includes(x)).map((x) => weekdaysShort()[x]).join(', ');
	}

	function add(e) {
		e.preventDefault();
		if (!title.trim()) return;
		const parsed = parseGoal(title);
		hub.addRoutine(parsed.title, days, undefined, parsed.goal);
		title = '';
		days = [...ALL_DAYS];
	}

	const timesLabel = (g) => (g > 1 ? `, ${t('{n} {times} a day', { n: g, times: plural(g, 'time', 'times') })}` : '');
	function setGoal(r, g) {
		g = Math.max(1, Math.min(99, g));
		hub.updateRoutine(r.id, { goal: g > 1 ? g : undefined }); // 1 = a plain checkbox, saved as no goal
	}

	function remove(r) {
		const undo = hub.removeRoutine(r.id);
		toast(t('Removed “{title}”', { title: r.title }), { action: { label: t('Undo'), run: undo } });
	}

	function itemMenu(r, i, node) {
		const last = hub.routines.length - 1;
		const edit = [
			{ label: t('Rename'), icon: 'edit', run: () => node.querySelector('.name')?.focus() },
			{ label: openId === r.id ? t('Hide days') : t('Change days'), icon: 'calendar', run: () => (openId = openId === r.id ? null : r.id) }
		];
		if (hub.placeholders) return edit;
		return [
			...edit,
			{ label: t('Move up'), disabled: i === 0, run: () => move(i, -1) },
			{ label: t('Move down'), disabled: i === last, run: () => move(i, 1) },
			'sep',
			{ label: t('Delete'), icon: 'trash', danger: true, run: () => remove(r) }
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

<svelte:head><title>{t('Routines').toLowerCase()}</title></svelte:head>

<header class="hero">
	<p class="kicker tabular">{kicker}</p>
	<h1 class="headline">{t('Routines')}</h1>
</header>

<form class="add" onsubmit={add}>
	<Icon name="plus" />
	<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" class="inline-input" placeholder={t('Add a routine, like “Stretch” or “Water x8”')} bind:value={title} aria-label={t('New daily routine')} />
	{#if title.trim()}
		<div class="new-days" transition:slide={{ axis: 'x', duration: DUR.base, easing: ease }}><DayPicker {days} onchange={(d) => (days = d)} /></div>
		<button class="btn btn-primary btn-sm" transition:slide={{ axis: 'x', duration: DUR.fast }}>{t('Add')}</button>
	{/if}
</form>

<ul class="list">
	{#each hub.routines as r, i (r.id)}
		{@const streak = hub.streak(r)}
		<li
			class="item"
			class:placeholder={hub.placeholders}
			bind:this={rows[r.id]}
			use:menu={() => itemMenu(r, i, rows[r.id])}
			class:dragging={dragIndex === i}
			class:over={overIndex === i && dragIndex !== i}
			animate:flip={{ duration: DUR.base, easing: ease }}
			in:rowIn={{ swap: hub.placeholders || hub.routines.length === 1, first: i === 0 }}
			out:rowOut={{ swap: hub.placeholders, first: i === 0 }}
			ondragover={(e) => {
				e.preventDefault();
				overIndex = i;
			}}
			ondrop={() => drop(i)}
		>
			{#if !hub.placeholders}<button
				transition:fade={{ duration: DUR.base, easing: ease }}
				class="grip"
				draggable="true"
				ondragstart={(e) => {
					dragIndex = i;
					e.dataTransfer.effectAllowed = 'move';
				}}
				ondragend={() => (dragIndex = overIndex = -1)}
				onkeydown={(e) => {
					if (e.key === 'ArrowUp') (e.preventDefault(), move(i, -1));
					if (e.key === 'ArrowDown') (e.preventDefault(), move(i, 1));
				}}
				aria-label={t('Reorder (drag, or use arrow keys)')}
			>
				<Icon name="grip" />
			</button>{/if}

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
					aria-label={t('Routine name')}
				/>
				<div class="meta">
					<button class="days-link" aria-expanded={openId === r.id} onclick={() => (openId = openId === r.id ? null : r.id)}>{describe(r.days)}{timesLabel(r.goal ?? 1)}</button>
					{#if openId === r.id}
						<div transition:slide={{ axis: 'x', duration: DUR.base, easing: ease }}>
							<DayPicker days={r.days} onchange={(d) => hub.updateRoutine(r.id, { days: d })} />
						</div>
						<!-- How many times a day: 1 is a plain checkbox, more makes it a counter. -->
						<div class="stepper" transition:slide={{ axis: 'x', duration: DUR.base, easing: ease }}>
							<button class="icon-btn" onclick={() => setGoal(r, (r.goal ?? 1) - 1)} disabled={(r.goal ?? 1) <= 1} aria-label={t('Fewer times a day')}><Icon name="minus" /></button>
							<span class="tabular">{(r.goal ?? 1) === 1 ? t('Once a day') : t('{n} {times} a day', { n: r.goal, times: plural(r.goal, 'time', 'times') })}</span>
							<button class="icon-btn" onclick={() => setGoal(r, (r.goal ?? 1) + 1)} aria-label={t('More times a day')}><Icon name="plus" /></button>
						</div>
					{/if}
				</div>
			</div>

			<!-- Placeholders have no history yet, and can't be deleted: they go once you add your own. -->
			{#if !hub.placeholders}
				<div class="heat" aria-label={t('Last 4 weeks')} transition:fade={{ duration: DUR.base, easing: ease }}>
					{#each hub.history(r, 28) as h (h.key)}
						<span class="cell {h.s}" data-tip={cellTip(h)}></span>
					{/each}
				</div>

				<span class="streak tabular" class:hot={streak >= 2} transition:fade={{ duration: DUR.base, easing: ease }} data-tip={t('{n} {days} in a row', { n: streak, days: plural(streak, 'day', 'days') })}>
					<Icon name="flame" />{streak}
				</span>

				<button class="icon-btn danger on-hover" transition:fade={{ duration: DUR.base, easing: ease }} onclick={() => remove(r)} aria-label={t('Delete routine')}><Icon name="trash" /></button>
			{/if}
		</li>
	{:else}
		<li class="empty-line">{t('No routines yet. Add the first thing you want to do every day')}</li>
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
	.item.dragging {
		opacity: 0.4;
	}
	/* Where a dragged routine will land: the whole row lights up. */
	.item.over {
		background: var(--c-accent-soft);
	}
	.item.over .name,
	.item.over .days-link,
	.item.over .streak {
		color: var(--c-accent);
	}
	/* Hangs in the margin, so names line up with the title. */
	.grip {
		position: absolute;
		left: -36px;
		top: 0;
		bottom: 0;
		display: grid;
		place-items: center;
		width: 28px;
		color: var(--c-text-3);
		cursor: grab;
		opacity: 0;
		transition: opacity var(--dur-fast) var(--ease-out);
	}
	.item:hover .grip,
	.grip:focus-visible {
		opacity: 1;
	}
	.item .on-hover {
		opacity: 0;
	}
	.item:hover .on-hover,
	.item:focus-within .on-hover {
		opacity: 1;
	}
	@media (hover: none) {
		.grip {
			opacity: 0.6;
		}
		.item .on-hover {
			opacity: 1;
		}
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
	/* Reads lowercase like everything else; keeps its case while you edit it. */
	.name:not(:focus) {
		text-transform: lowercase;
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
	.stepper {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
	}
	.stepper span {
		min-width: 112px;
		text-align: center;
	}

	/* Four weeks, a square a day. */
	.heat {
		display: grid;
		grid-template-columns: repeat(14, 12px);
		grid-template-rows: repeat(2, 12px);
		gap: 4px;
	}
	.cell {
		border-radius: 4px;
		background: var(--heat-0);
		transition: background-color var(--dur-base) var(--ease-out);
	}
	.cell.done {
		background: var(--c-accent);
	}
	.cell.missed {
		background: var(--heat-1);
		opacity: 0.6;
	}
	.cell.pending {
		background: var(--heat-2);
		opacity: 0.55;
	}
	.cell.off {
		background: transparent;
	}
	.cell.before {
		opacity: 0.45;
	}
	.streak {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		min-width: 56px;
		font-size: var(--text-lg);
		font-weight: var(--weight-semibold);
		color: var(--c-text-3);
	}
	.streak.hot {
		color: var(--c-petal);
	}
	/* No checkboxes here to line the plus up with: the pill shares the rows' hover edge. */
	.add {
		/* Same edges as the rows below it. */
		margin: 0 calc(var(--space-4) * -1) var(--space-6);
	}

	@container page (max-width: 820px) {
		.heat,
		.new-days {
			display: none;
		}
		.item {
			gap: var(--space-3);
			padding-left: var(--space-2);
		}
		.grip {
			position: static;
			width: 24px;
		}
	}
	/* A phone: the name gets the room. Dragging doesn't work by touch, and
	   long-press opens the menu with Move up/down and Delete. */
	@container page (max-width: 480px) {
		.grip,
		.item .on-hover {
			display: none;
		}
		.item {
			padding-left: var(--space-4);
		}
		.name {
			font-size: var(--text-lg);
		}
		.days-link {
			font-size: var(--text-md);
			text-align: left;
		}
		.streak {
			min-width: 0;
		}
	}
</style>
