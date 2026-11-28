<script>
	import { untrack } from 'svelte';
	import { flip } from 'svelte/animate';
	import { fly, slide } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { getHub, parseGoal, MOOD_ACCENT } from '#lib/hub.svelte.js';
	import { menu } from '#lib/contextmenu.svelte.js';
	import { isSealed, unseal, reseal } from '#lib/seal.svelte.js';
	import { DUR, ease, rowIn, rowOut } from '#lib/motion.js';
	import { toast } from '#lib/toasts.svelte.js';
	import { sfx } from '#lib/sfx.js';
	import { addDays, diffDays, fromKey, greeting, weekOf, weekdaysMin } from '#lib/dates.js';
	import { t, plural, locale } from '#lib/i18n.svelte.js';
	import Icon from '#lib/components/Icon.svelte';
	import { glide } from '#lib/glide.js';
	import Checkbox from '#lib/components/Checkbox.svelte';
	import MoodPicker, { moodLabel } from '#lib/components/MoodPicker.svelte';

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
		})
	);
	// Two weeks: this one and the next, so you can plan ahead. If you browse further
	// away, the strip moves to start at the week you're viewing.
	const start = $derived.by(() => {
		const base = weekOf(hub.today)[0];
		return day >= base && day <= addDays(base, 13) ? base : weekOf(day)[0];
	});
	// When the two weeks change, the old ones slide out and the new ones slide in
	// from the side you're heading to.
	let shown = $state(untrack(() => start));
	let dir = $state(1);
	$effect.pre(() => {
		if (start !== shown) {
			dir = start > shown ? 1 : -1;
			shown = start;
		}
	});
	const span = $derived(Array.from({ length: 14 }, (_, i) => addDays(shown, i)));
	const planned = (k) => hub.data.tasks.some((t) => t.date === k && !t.done);
	const routines = $derived(hub.routinesFor(day));
	const progress = $derived(hub.progress(day));
	const tasks = $derived(
		hub
			.tasksFor(day)
			.map((t) => ({ t, done: hub.isTaskDone(t, day) }))
			.sort((a, b) => Number(a.done) - Number(b.done))
	);

	const openTasks = $derived(tasks.filter((x) => !x.done).length);
	const that = $derived(isToday ? t('today') : t('that day'));

	// The useful number for each section, said as one plain sentence.
	const routineLine = $derived(
		!progress.total
			? t('Nothing repeats on this day yet')
			: progress.done === progress.total
				? t('All {n} done {that}', { n: progress.total, that })
				: progress.done === 0
					? t('{n} to do {that}', { n: progress.total, that })
					: t('{done} of {n} done {that}', { done: progress.done, n: progress.total, that })
	);
	const taskLine = $derived(
		!tasks.length
			? t('Nothing yet. Unfinished tasks move to the next day')
			: openTasks === 0
				? t('All done')
				: t('{n} open. Unfinished ones move to the next day', { n: openTasks })
	);

	const entry = $derived(hub.entry(day));

	let newRoutine = $state('');
	let newTask = $state('');
	let editingId = $state(null);

	let editText = $state('');

	const name = $derived(hub.data.settings.name);
	// The small line above the date: a greeting today, where the day sits otherwise.
	const kicker = $derived.by(() => {
		if (isToday) return `${greeting()}${name ? `, ${name}` : ''}`;
		const n = diffDays(day, hub.today);
		if (n === -1) return t('Yesterday');
		if (n === 1) return t('Tomorrow');
		return n < 0 ? t('{n} {days} ago', { n: -n, days: plural(-n, 'day', 'days') }) : t('In {n} {days}', { n, days: plural(n, 'day', 'days') });
	});

	function go(n) {
		day = addDays(day, n);
	}

	/** Nothing left open on the day: every routine and every task done. */
	function allDone() {
		const p = hub.progress(day);
		const list = hub.tasksFor(day);
		return p.total + list.length > 0 && p.done === p.total && list.every((x) => hub.isTaskDone(x, day));
	}
	/**
	 * Runs a change that can tick something off, with its sound: `sound` picks one from
	 * the result, unless this was the last open thing of the day, which gets its own.
	 * @param {() => any} fn
	 * @param {(result: any) => void} sound
	 */
	function ticking(fn, sound) {
		const before = allDone();
		const result = fn();
		if (!before && allDone()) sfx.allDone();
		else sound(result);
		return result;
	}
	/** Runs a routine change and celebrates when it completes the day. */
	function changeRoutine(fn, sound) {
		if (isFuture || sealed) return;
		const wasComplete = progress.done === progress.total;
		ticking(fn, sound);
		const p = hub.progress(day);
		if (!wasComplete && p.total > 0 && p.done === p.total) toast(isToday ? t('Every routine done for today') : t('Every routine done for that day'));
	}
	const tickSound = (done) => (done ? sfx.tick() : sfx.untick());
	const toggleRoutine = (id) => changeRoutine(() => hub.toggleRoutine(id, day), tickSound);
	// Each glass of water a step up the scale; the one that reaches the goal, a little flourish.
	const addOne = (id) => changeRoutine(() => hub.bump(id, day, 1), (n) => (n === hub.goalOf(id) ? sfx.goal() : sfx.count(n)));
	const removeOne = (id) => changeRoutine(() => hub.bump(id, day, -1), () => sfx.untick());
	const toggleTask = (id) => ticking(() => hub.toggleTask(id, day), tickSound);

	function addRoutine(e) {
		e.preventDefault();
		if (!newRoutine.trim()) return;
		const { title, goal } = parseGoal(newRoutine);
		hub.addRoutine(title, undefined, day, goal);
		newRoutine = '';
		toast(goal > 1 ? t('Added, {n} times a day. Change it in Routines', { n: goal }) : t('Routine added for every day. Change the days in Routines'), { duration: 3200 });
	}

	function addTask(e) {
		e.preventDefault();
		if (!newTask.trim()) return;
		hub.addTask(newTask, day);
		newTask = '';
	}

	function removeTask(task) {
		const undo = hub.removeTask(task.id);
		toast(t('Deleted “{title}”', { title: task.title }), { action: { label: t('Undo'), run: undo } });
	}

	const sealedMenu = () => [{ label: t('Unlock this day'), icon: 'unlock', run: () => unseal(day) }];

	function taskMenu(task, done) {
		if (sealed) return sealedMenu();
		const tomorrow = addDays(day, 1);
		return [
			{ label: done ? t('Mark as not done') : t('Mark as done'), icon: 'check', run: () => toggleTask(task.id) },
			{ label: t('Rename'), icon: 'edit', run: () => startEdit(task) },
			!done && { label: isToday ? t('Move to tomorrow') : t('Move to the next day'), icon: 'right', run: () => {
				hub.updateTask(task.id, { date: tomorrow });
				toast(isToday ? t('Moved to tomorrow') : t('Moved to the next day'));
			} },
			!done && task.date !== day && day <= hub.today && { label: t('Move to this day'), icon: 'calendar', run: () => hub.updateTask(task.id, { date: day }) },
			'sep',
			{ label: t('Delete'), icon: 'trash', danger: true, run: () => removeTask(task) }
		];
	}

	function routineMenu(r, done) {
		if (sealed) return sealedMenu();
		const n = hub.count(r.id, day);
		const counted = (r.goal ?? 1) > 1;
		return [
			...(counted
				? [
						{ label: t('Add one'), icon: 'plus', disabled: isFuture, run: () => addOne(r.id) },
						{ label: t('One less'), icon: 'minus', disabled: isFuture || n === 0, run: () => removeOne(r.id) },
						{ label: t('Reset to zero'), disabled: isFuture || n === 0, run: () => changeRoutine(() => hub.setCount(r.id, day, 0)) }
					]
				: [{ label: done ? t('Mark as not done') : t('Mark as done'), icon: 'check', disabled: isFuture, run: () => toggleRoutine(r.id) }]),
			{ label: t('Edit in Routines'), icon: 'routines', run: () => goto('/routines') },
			// Placeholders can't be removed: they're only there until you add your own.
			...(hub.placeholders
				? []
				: [
						'sep',
						{ label: t('Delete routine'), icon: 'trash', danger: true, run: () => {
							const undo = hub.removeRoutine(r.id);
							toast(t('Deleted “{title}”', { title: r.title }), { action: { label: t('Undo'), run: undo } });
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

<svelte:head><title>{t('Today').toLowerCase()}</title></svelte:head>
<svelte:window onkeydown={onKeydown} />

<header class="hero">
	<!-- A small line that changes, a title that only changes its words: nothing reflows between days. -->
	<p class="kicker">{kicker}</p>
	<h1 class="headline date">{dateTitle}</h1>

	<div class="hero-bar bar">
		<!-- Two weeks. Days with a mood carry its colour; a dot on a future day means tasks are planned. -->
		<div class="strip-wrap">
		{#key shown}
		<div class="cal strip has-glide" use:glide={'[aria-selected="true"]'} role="tablist" aria-label={t('Two weeks')} in:fly={{ x: dir * 160, duration: DUR.slow, easing: ease, opacity: 0 }} out:fly={{ x: dir * -160, duration: DUR.slow, easing: ease, opacity: 0 }}>
			{#each span as k (k)}<span class="wd" aria-hidden="true">{weekdaysMin()[fromKey(k).getDay()]}</span>{/each}
			{#each span as k (k)}
				{@const e = hub.data.journal[k]}
				{@const d = fromKey(k)}
				<button
					class="d tabular"
					role="tab"
					aria-selected={k === day}
					aria-label="{d.toDateString()}{e?.mood ? `, ${moodLabel(e.mood)}` : ''}"
					class:today={k === hub.today}
					data-accent={e?.mood ? MOOD_ACCENT[e.mood] : undefined}
					onclick={() => (day = k)}
				>
					{d.getDate()}
					{#if k > hub.today && planned(k)}<span class="plan"></span>{/if}
				</button>
			{/each}
		</div>
		{/key}
		</div>

		<!-- Fixed slots: controls hide in place instead of appearing, so the row never shifts. -->
		<div class="controls">
			<button class="icon-btn" onclick={() => go(-1)} aria-label={t('Previous day')} data-tip={t('Previous day')} data-key="["><Icon name="left" /></button>
			<button class="icon-btn" onclick={() => go(1)} aria-label={t('Next day')} data-tip={t('Next day')} data-key="]"><Icon name="right" /></button>
			<button class="btn btn-soft btn-sm today-btn" class:gone={isToday} onclick={() => (day = hub.today)} tabindex={isToday ? -1 : 0}>{t('Today')}</button>
			<button
				class="icon-btn lock"
				class:gone={!isPast}
				class:open={!sealed}
				tabindex={isPast ? 0 : -1}
				onclick={() => (sealed ? unseal(day) : reseal())}
				aria-pressed={!sealed}
				aria-label={sealed ? t('Unlock this day') : t('Seal this day again')}
				data-tip={sealed ? t('Sealed, unlock to make changes') : t('Seal this day again')}
			>
				{#key sealed}<span class="lock-icon"><Icon name={sealed ? 'lock' : 'unlock'} /></span>{/key}
			</button>
		</div>
	</div>

	<div class="mood-row">
		<span class="mood-label">{t('How’s the day?')}</span>
		<MoodPicker value={entry?.mood ?? null} disabled={sealed} onchange={(v) => hub.setEntry(day, { mood: v })} />
	</div>
</header>

<div class="columns">
	<!-- Routine -->
	<section class="section">
			<div class="section-head">
				<h2 class="section-title">{t('Routine')}</h2>
				<p class="section-sub tabular">{routineLine}</p>
			</div>

			{#if !sealed}<form class="add" onsubmit={addRoutine}>
				<Icon name="plus" />
				<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" class="inline-input" placeholder={t('Add a routine, like “Stretch” or “Water x8”')} bind:value={newRoutine} aria-label={t('New daily routine')} />
				{#if newRoutine.trim()}<button class="btn btn-primary btn-sm" transition:slide={{ axis: 'x', duration: DUR.fast, easing: ease }}>{t('Add')}</button>{/if}
			</form>{/if}

			<ul>
				{#each routines as r, i (r.id)}
					{@const done = hub.isDone(r.id, day)}
					{@const streak = hub.streak(r)}
					{@const goal = r.goal ?? 1}
					{@const n = hub.count(r.id, day)}
					{@const press = (/** @type {MouseEvent} Counted: click adds one, shift-click takes one off. */ e) => (goal > 1 ? (e?.shiftKey ? removeOne(r.id) : addOne(r.id)) : toggleRoutine(r.id))}
					<li class="row" class:done class:placeholder={hub.placeholders} use:menu={() => routineMenu(r, done)} animate:flip={{ duration: DUR.base, easing: ease }} in:rowIn={{ swap: hub.placeholders || hub.routines.length === 1, first: i === 0 }} out:rowOut={{ swap: hub.placeholders, first: i === 0 }}>
						<!-- Same checkbox and same full-width name for both kinds; counted ones just fill up. -->
						<Checkbox checked={done} {goal} count={n} label={r.title} disabled={isFuture || sealed} onchange={press} />
						<button class="row-title" onclick={press} disabled={isFuture || sealed}>
							{r.title}
							{#if goal > 1}
								<!-- One dot per time; extras past the goal show in petal. -->
								<span class="tally tabular" data-tip={t('{n} of {goal}', { n, goal })}>
									{#if goal <= 12}
										{#each { length: Math.max(goal, Math.min(n, goal + 6)) } as _, i}
											<span class="pip" class:on={i < n} class:extra={i >= goal}></span>
										{/each}
										{#if n > goal + 6}<span class="more">+{n - goal - 6}</span>{/if}
									{:else}
										{t('{n} of {goal}', { n, goal })}
									{/if}
								</span>
							{/if}
						</button>
						{#if goal > 1 && !isFuture && !sealed && n > 0}
							<button class="icon-btn on-hover" onclick={() => removeOne(r.id)} aria-label={t('One less')} data-tip={t('One less')} data-key="shift click"><Icon name="minus" /></button>
						{/if}
						{#if streak >= 2}
							<span class="streak tabular" data-tip={t('{n} {days} in a row', { n: streak, days: plural(streak, 'day', 'days') })}><Icon name="flame" />{streak}</span>
						{/if}
					</li>
				{/each}
			</ul>

	</section>

	<!-- Tasks -->
	<section class="section">
			<div class="section-head">
				<h2 class="section-title">{t('Tasks')}</h2>
				<p class="section-sub tabular">{taskLine}</p>
			</div>

			{#if !sealed}<form class="add" onsubmit={addTask}>
				<Icon name="plus" />
				<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" id="quick-add" class="inline-input" placeholder={t('Add a task')} bind:value={newTask} aria-label={t('New task')} />
				{#if newTask.trim()}<button class="btn btn-primary btn-sm" transition:slide={{ axis: 'x', duration: DUR.fast, easing: ease }}>{t('Add')}</button>{/if}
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
								aria-label={t('Edit task')}
							/>
						{:else}
							<button class="row-title" disabled={sealed} ondblclick={() => startEdit(task)} onclick={() => toggleTask(task.id)}>{task.title}</button>
						{/if}
						{#if carried > 0 && !done}
							<span class="chip">
								{carried === 1 ? t('From yesterday') : t('{n} {days} old', { n: carried, days: plural(carried, 'day old', 'days old') })}
							</span>
						{/if}
					</li>
				{/each}
			</ul>

	</section>
</div>

<style>
	/* One line, always: changing days swaps the words but never the height. */
	.date {
		white-space: nowrap;
	}
	.bar {
		align-items: flex-end;
		gap: var(--space-4) var(--space-10);
	}
	/* Old and new weeks share one cell while they pass each other. */
	.strip-wrap {
		display: grid;
		overflow: hidden;
		padding: 6px;
		margin: -6px;
	}
	.strip-wrap > .strip {
		grid-area: 1 / 1;
	}
	/* The two weeks in one line, a little air between them. */
	.strip {
		grid-template-columns: repeat(7, 44px) 8px repeat(7, 44px);
		gap: 0 6px;
		margin-left: -6px; /* the circles' edge, not their text, lines up with the date */
	}
	.strip > :nth-child(8),
	.strip > :nth-child(22) {
		grid-column-start: 9;
	}
	.controls {
		display: flex;
		align-items: center;
		gap: var(--space-1);
	}
	.today-btn {
		margin-left: var(--space-2);
	}
	.lock {
		color: var(--c-text-2);
	}
	.lock.open {
		background: var(--c-accent-soft);
		color: var(--c-accent);
	}
	.lock-icon {
		display: grid;
		animation: pop var(--dur-slow) var(--ease-spring);
	}

	.mood-row {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-8);
		margin-top: var(--space-10);
	}
	.mood-label {
		font-size: var(--text-lg);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-lg);
	}

	.edit {
		height: var(--control);
	}
	/* The starters before you've used one: worded like a field's placeholder, they still tick. */
	.row.placeholder .row-title,
	.row.placeholder .tally {
		color: var(--c-text-3);
	}
	.row.placeholder :global(.box:not(.checked)) {
		opacity: 0.6;
	}
	/* Counted rows: one dot per time, right after the name. */
	.tally {
		margin-left: var(--space-4);
		vertical-align: middle;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		font-size: var(--text-md);
		color: var(--c-text-2);
	}
	.pip {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--c-line);
		transition: background-color var(--dur-base) var(--ease-out);
	}
	.pip.on {
		background: var(--c-accent);
	}
	.pip.extra {
		background: var(--c-petal);
		animation: pop var(--dur-slow) var(--ease-spring);
	}
	.more {
		margin-left: 2px;
		color: var(--c-petal);
	}
	.streak {
		display: inline-flex;
		align-items: center;
		gap: var(--space-1);
		font-size: var(--text-md);
		font-weight: var(--weight-semibold);
		color: var(--c-petal);
	}

	/* Too narrow for one line of days: one letter row, then a week per row. */
	.hero {
		container-type: inline-size;
	}
	@container (max-width: 760px) {
		.strip {
			grid-template-columns: repeat(7, minmax(0, 44px));
			gap: 4px 6px;
		}
		.strip > .wd:nth-child(n + 8) {
			display: none;
		}
		.strip > :nth-child(8),
		.strip > :nth-child(22) {
			grid-column-start: auto;
		}
	}
	@container page (max-width: 640px) {
		.mood-row {
			margin-top: var(--space-8);
		}
	}
</style>
