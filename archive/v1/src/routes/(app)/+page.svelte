<script>
	import { flip } from 'svelte/animate';
	import { slide } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { getHub } from '#lib/hub.svelte.js';
	import { menu } from '#lib/contextmenu.svelte.js';
	import { isSealed, unseal, reseal } from '#lib/seal.svelte.js';
	import { DUR, ease, rowIn, rowOut } from '#lib/motion.js';
	import { toast } from '#lib/toasts.svelte.js';
	import { sfx } from '#lib/sfx.js';
	import { addDays, fromKey } from '#lib/dates.js';
	import { t, plural, locale } from '#lib/i18n.svelte.js';
	import Icon from '#lib/components/Icon.svelte';
	import Checkbox from '#lib/components/Checkbox.svelte';
	import MoodPicker from '#lib/components/MoodPicker.svelte';
	import { currentIndex } from '#lib/learn/engine.js';

	const hub = getHub();

	let day = $state(hub.today);
	let lastToday = hub.today;
	// If the clock rolls past midnight while "today" is selected, follow it.
	$effect(() => {
		if (day === lastToday) day = hub.today;
		lastToday = hub.today;
	});

	const isToday = $derived(day === hub.today);
	const isFuture = $derived(day > hub.today);
	const isPast = $derived(day < hub.today);
	// Past days are read-only until opened with the lock; moving to another day seals them again.
	const sealed = $derived(isSealed(day, hub.today));
	$effect(() => {
		day;
		reseal();
	});
	const date = $derived(fromKey(day));
	// The title: the date itself, one line, so moving between days only swaps the words.
	const dateTitle = $derived(
		date.toLocaleDateString(locale(), { // from the setting, so the server and browser agree
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
		}).toLowerCase()
	);
	// The same date, short, for narrow screens where the long one won't fit beside the arrows.
	const dateShort = $derived(
		date.toLocaleDateString(locale(), {
			weekday: 'short',
			day: 'numeric',
			month: 'short',
			year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
		}).toLowerCase()
	);
	const routines = $derived(hub.routinesFor(day));
	const progress = $derived(hub.progress(day));
	const tasks = $derived(
		hub
			.tasksFor(day)
			.map((t) => ({ t, done: hub.isTaskDone(t, day) }))
			.sort((a, b) => Number(a.done) - Number(b.done))
	);

	const openTasks = $derived(tasks.filter((x) => !x.done).length);

	const entry = $derived(hub.entry(day));

	// Where you are in your course: the next step on its path, for the panel beside the day.
	const course = $derived(hub.course);
	const learn = $derived(hub.progressOf(course.id));
	const next = $derived(course.path[currentIndex(course, learn)] ?? null);
	const nextTitle = $derived(
		!next ? '' : next.kind === 'lesson' ? course.t(course.lesson[next.id].title) : t('checkpoint: {unit}', { unit: course.t(course.unit[next.id].en) })
	);
	const lessonsDone = $derived(Object.keys(learn.done).filter((id) => course.lesson[id]).length);

	let newTask = $state('');
	let editingId = $state(null);

	let editText = $state('');

	function go(n) {
		day = addDays(day, n);
	}

	// ---- Ticking things off ----
	/** Nothing left open on the day: every routine and every task done. */
	function dayDone() {
		const p = hub.progress(day);
		const list = hub.tasksFor(day);
		return p.total + list.length > 0 && p.done === p.total && list.every((x) => hub.isTaskDone(x, day));
	}
	/**
	 * Makes a change that can tick something off, and plays `sound(result)`, or a bigger
	 * one when it was the last open thing of the day.
	 * @template T @param {() => T} fn @param {(result: T) => void} [sound]
	 */
	function tickOff(fn, sound) {
		const before = dayDone();
		const result = fn();
		if (!before && dayDone()) sfx.allDone();
		else sound?.(result);
	}
	/** The same for a routine: not on future or sealed days; says so when it's the last one. */
	function changeRoutine(fn, sound) {
		if (isFuture || sealed) return;
		const before = progress.done === progress.total;
		tickOff(fn, sound);
		const p = hub.progress(day);
		if (!before && p.total > 0 && p.done === p.total) toast(isToday ? t('every routine done for today') : t('every routine done for that day'));
	}
	const tickSound = (done) => (done ? sfx.tick() : sfx.untick());
	const toggleRoutine = (id) => changeRoutine(() => hub.toggleRoutine(id, day), tickSound);
	// Each one added a step up the scale; the one that reaches the goal, a little flourish.
	const addOne = (id) => changeRoutine(() => hub.bump(id, day, 1), (n) => (n === hub.goalOf(id) ? sfx.goal() : sfx.count(n)));
	const removeOne = (id) => changeRoutine(() => hub.bump(id, day, -1), sfx.untick);
	const resetCount = (id) => changeRoutine(() => hub.setCount(id, day, 0), sfx.untick);
	const toggleTask = (id) => tickOff(() => hub.toggleTask(id, day), tickSound);

	function addTask(e) {
		e.preventDefault();
		if (!newTask.trim()) return;
		hub.addTask(newTask, day);
		newTask = '';
	}

	function removeTask(task) {
		const undo = hub.removeTask(task.id);
		toast(t('deleted “{title}”', { title: task.title }), { action: { label: t('undo'), run: undo } });
	}

	const sealedMenu = () => [{ label: t('unlock this day'), icon: 'unlock', run: () => unseal(day) }];

	function taskMenu(task, done) {
		if (sealed) return sealedMenu();
		const tomorrow = addDays(day, 1);
		return [
			{ label: done ? t('mark as not done') : t('mark as done'), icon: 'check', run: () => toggleTask(task.id) },
			{ label: t('rename'), icon: 'edit', run: () => startEdit(task) },
			!done && { label: isToday ? t('move to tomorrow') : t('move to the next day'), icon: 'right', run: () => {
				hub.updateTask(task.id, { date: tomorrow });
				toast(isToday ? t('moved to tomorrow') : t('moved to the next day'));
			} },
			!done && task.date !== day && day <= hub.today && { label: t('move to this day'), icon: 'calendar', run: () => hub.updateTask(task.id, { date: day }) },
			'sep',
			{ label: t('delete'), icon: 'trash', danger: true, run: () => removeTask(task) }
		];
	}

	function routineMenu(r, done) {
		if (sealed) return sealedMenu();
		const n = hub.count(r.id, day);
		const counted = (r.goal ?? 1) > 1;
		return [
			...(counted
				? [
						{ label: t('add one'), icon: 'plus', disabled: isFuture, run: () => addOne(r.id) },
						{ label: t('one less'), icon: 'minus', disabled: isFuture || n === 0, run: () => removeOne(r.id) },
						{ label: t('reset to zero'), disabled: isFuture || n === 0, run: () => resetCount(r.id) }
					]
				: [{ label: done ? t('mark as not done') : t('mark as done'), icon: 'check', disabled: isFuture, run: () => toggleRoutine(r.id) }]),
			{ label: t('edit in routines'), icon: 'routines', run: () => goto('/routines') },
			// Placeholders can't be removed: they're only there until you add your own.
			...(hub.placeholders
				? []
				: [
						'sep',
						{ label: t('delete routine'), icon: 'trash', danger: true, run: () => {
							const undo = hub.removeRoutine(r.id);
							toast(t('deleted “{title}”', { title: r.title }), { action: { label: t('undo'), run: undo } });
						} }
					])
		];
	}

	function startEdit(task) {
		editingId = task.id;
		editText = task.title;
	}
	function commitEdit() {
		if (editingId && editText.trim()) hub.updateTask(editingId, { title: editText.trim() });
		editingId = null;
	}

	function onKeydown(e) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		if (e.target instanceof Element && e.target.closest('input, textarea, select, [role="dialog"], [role="menu"]')) return;
		if (e.key === '[') go(-1);
		else if (e.key === ']') go(1);
		else if (e.key === 't' || e.key === 'T') day = hub.today;
	}

	function autofocus(node) {
		node.focus();
		node.select();
	}
</script>

<svelte:head><title>{t('today')}</title></svelte:head>
<svelte:window onkeydown={onKeydown} />

<!-- Just the date, with the day controls beside it. Fixed slots: controls hide in place, so nothing shifts. -->
<header class="hero day-head">
	<h1 class="headline date"><span class="long">{dateTitle}</span><span class="short" aria-hidden="true">{dateShort}</span></h1>
	<div class="day-nav">
		<!-- Right end of the row, in fixed slots: the arrows never move, whatever the date's length. -->
		<button class="btn btn-ghost btn-sm" class:gone={isToday} onclick={() => (day = hub.today)} tabindex={isToday ? -1 : 0}>{t('today')}</button>
		<button
			class="icon-btn lock"
			class:gone={!isPast}
			class:open={!sealed}
			tabindex={isPast ? 0 : -1}
			onclick={() => (sealed ? unseal(day) : reseal())}
			aria-pressed={!sealed}
			aria-label={sealed ? t('unlock this day') : t('seal this day again')}
			data-tip={sealed ? t('sealed, unlock to make changes') : t('seal this day again')}
		><Icon name={sealed ? 'lock' : 'unlock'} /></button>
		<button class="icon-btn" onclick={() => go(-1)} aria-label={t('previous day')} data-tip={t('previous day')} data-key="["><Icon name="left" /></button>
		<button class="icon-btn" onclick={() => go(1)} aria-label={t('next day')} data-tip={t('next day')} data-key="]"><Icon name="right" /></button>
	</div>
</header>

<!-- Two columns: the day's list on the left; beside it, where you are in learning and how the day feels. -->
<div class="cols">
<div class="stack">
	<section class="section">
		<div class="head">
			<h2 class="section-title">{t('routine')}</h2>
			{#if progress.total}<span class="count tabular">{progress.done}/{progress.total}</span>{/if}
			<button class="icon-btn edit-btn" onclick={() => goto('/routines')} aria-label={t('edit routines')} data-tip={t('edit routines')}><Icon name="edit" /></button>
		</div>

		<ul>
			{#each routines as r, i (r.id)}
				{@const done = hub.isDone(r.id, day)}
				{@const goal = r.goal ?? 1}
				{@const n = hub.count(r.id, day)}
				{@const locked = isFuture || sealed}
				<li class="row routine" class:done class:placeholder={hub.placeholders} use:menu={() => routineMenu(r, done)} animate:flip={{ duration: DUR.base, easing: ease }} in:rowIn={{ swap: hub.placeholders || hub.routines.length === 1, first: i === 0 }} out:rowOut={{ swap: hub.placeholders, first: i === 0 }}>
					{#if goal > 1}
						<!-- Counted: the circle fills as you go; the counter on the right says how far. -->
						<Checkbox checked={done} {goal} count={n} label={r.title} disabled={locked} onchange={() => addOne(r.id)} />
						<button class="row-title" onclick={() => addOne(r.id)} disabled={locked}>{r.title}</button>
						<div class="counter" class:met={n >= goal}>
							<button class="icon-btn" onclick={() => removeOne(r.id)} disabled={locked || n === 0} aria-label={t('one less')}><Icon name="minus" /></button>
							<span class="tally tabular">{n}<span class="of">/{goal}</span></span>
							<button class="icon-btn" onclick={() => addOne(r.id)} disabled={locked} aria-label={t('add one')}><Icon name="plus" /></button>
						</div>
					{:else}
						<Checkbox checked={done} label={r.title} disabled={locked} onchange={() => toggleRoutine(r.id)} />
						<button class="row-title" onclick={() => toggleRoutine(r.id)} disabled={locked}>{r.title}</button>
					{/if}
				</li>
			{/each}
		</ul>
	</section>

	<section class="section">
		<div class="head">
			<h2 class="section-title">{t('tasks')}</h2>
			{#if openTasks}<span class="count tabular">{openTasks}</span>{/if}
		</div>

		{#if !sealed}<form class="add" onsubmit={addTask}>
			<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" id="quick-add" class="inline-input" placeholder={t('add a task')} bind:value={newTask} aria-label={t('new task')} />
			{#if newTask.trim()}<button class="btn btn-primary btn-sm" transition:slide={{ axis: 'x', duration: DUR.fast, easing: ease }}>{t('add')}</button>{/if}
		</form>{/if}

		<ul>
			{#each tasks as { t: task, done } (task.id)}
				{@const carried = hub.carriedDays(task, day)}
				<li class="row" class:done use:menu={() => taskMenu(task, done)} animate:flip={{ duration: DUR.base, easing: ease }} transition:slide={{ duration: DUR.base, easing: ease }}>
					<Checkbox round checked={done} label={task.title} disabled={sealed} onchange={() => toggleTask(task.id)} />
					{#if editingId === task.id}
						<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other"
							class="inline-input edit"
							bind:value={editText}
							use:autofocus
							onblur={commitEdit}
							onkeydown={(e) => {
								if (e.key === 'Enter') commitEdit();
								if (e.key === 'Escape') editingId = null;
							}}
							aria-label={t('edit task')}
						/>
					{:else}
						<button class="row-title" disabled={sealed} ondblclick={() => startEdit(task)} onclick={() => toggleTask(task.id)}>{task.title}</button>
					{/if}
					{#if carried > 0 && !done}
						<span class="carried tabular" data-tip={carried === 1 ? t('from yesterday') : t('{n} {days} old', { n: carried, days: plural(carried, 'day old', 'days old') })}>{carried}d</span>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
</div>

<aside class="stack aside">
	{#if next}
		<section class="card">
			<p class="card-kicker">{course.t(course.name)}<span class="tabular">{lessonsDone}/{course.lessons.length}</span></p>
			<h2 class="card-title">{nextTitle}</h2>
			<button class="btn btn-primary" onclick={() => goto('/learn')}>{lessonsDone ? t('continue') : t('start')}</button>
		</section>
	{/if}

	<section class="section">
		<div class="head">
			<h2 class="section-title">{t('mood')}</h2>
		</div>
		<MoodPicker value={entry?.mood ?? null} disabled={sealed} onchange={(v) => hub.setEntry(day, { mood: v })} />
	</section>
</aside>
</div>

<style>
	/* One line, always: changing days swaps the words but never the height. */
	.date {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.date .short {
		display: none;
	}
	@container page (max-width: 560px) {
		.date .long {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		.date .short {
			display: inline;
		}
		/* The arrows stay pinned to the right end, so unused slots to their left can fold away. */
		.day-nav :global(.gone) {
			display: none;
		}
	}
	/* The date and its controls on one line. */
	.day-head {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.day-head .headline {
		margin: 0;
		min-width: 0;
		font-size: min(var(--text-2xl), 7vw);
	}
	.day-nav {
		flex: none;
		margin-left: auto;
		margin-right: calc(var(--space-3) * -1); /* the last arrow's circle, not its glyph, meets the edge */
		display: flex;
		align-items: center;
		gap: var(--space-1);
	}
	/* A section's title, a quiet number, and its one action, on one line. */
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-height: var(--control);
		margin-bottom: var(--space-3);
	}
	.count {
		color: var(--c-text-3);
		font-size: var(--text-md);
	}
	.edit-btn {
		margin-left: auto;
		margin-right: calc(var(--space-3) * -1);
	}
	.carried {
		font-size: var(--text-sm);
		color: var(--c-text-3);
	}
	.day-nav .btn {
		margin-left: var(--space-2);
	}
	.lock {
		color: var(--c-text-2);
	}
	.lock.open {
		background: var(--c-accent-soft);
		color: var(--c-accent);
	}

	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 300px;
		column-gap: var(--space-16);
		row-gap: var(--space-12);
		align-items: start;
	}
	@container page (max-width: 820px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.stack > * + * {
		margin-top: var(--space-12);
	}
	/* Your course, waiting: the one block on the page with a surface of its own. */
	.card {
		display: grid;
		justify-items: start;
		gap: var(--space-2);
		padding: var(--space-6);
		border-radius: var(--radius-lg);
		background: var(--c-surface);
	}
	.card-kicker {
		width: 100%;
		display: flex;
		justify-content: space-between;
		font-size: var(--text-sm);
		color: var(--c-text-2);
	}
	.card-kicker .tabular {
		color: var(--c-text-3);
	}
	.card-title {
		font-size: var(--text-lg);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-lg, normal);
		margin-bottom: var(--space-4);
	}

	.edit {
		height: var(--control);
	}
	/* The starters before you've used one: worded like a field's placeholder, they still tick. */
	.row.placeholder .row-title {
		color: var(--c-text-3);
	}
	.row.placeholder :global(.box:not(.checked)) {
		opacity: 0.6;
	}
	/* Counted rows: minus, how many of how many, plus. Always there, no hidden gestures. */
	.routine {
		padding-right: var(--space-2);
	}
	.counter {
		flex: none;
		display: flex;
		align-items: center;
		gap: var(--space-1);
		padding: 2px;
		border-radius: var(--radius-full);
		background: var(--c-surface);
	}
	.counter .icon-btn {
		width: var(--control-sm);
		height: var(--control-sm);
	}
	.tally {
		min-width: 48px;
		text-align: center;
		font-size: var(--text-md);
		font-weight: var(--weight-semibold);
	}
	.tally .of {
		color: var(--c-text-3);
		font-weight: var(--weight-regular);
	}
	.counter.met .tally {
		color: var(--c-accent);
	}
</style>
