<script module>
	/**
	 * The session open when you left Learn for another tab, with how far you'd got in it.
	 * Kept out here, outside the page, so coming back picks it up where you left it.
	 * @type {any}
	 */
	let kept = null;
	let sessionKey = 0;
</script>

<script>
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { getHub } from '#lib/hub.svelte.js';
	import Icon from '#lib/components/Icon.svelte';
	import LessonPlayer from '#lib/components/LessonPlayer.svelte';
	import { tone, about } from '#lib/components/People.svelte';
	import { lessonSteps, testSteps, practiceSteps, dueItems, currentIndex, stepState } from '#lib/learn/engine.js';
	import { t, plural } from '#lib/i18n.svelte.js';

	const hub = getHub();
	/** The course open here, and your progress in it. */
	const course = $derived(hub.course);
	const learn = $derived(hub.progressOf(course.id));
	/** Its own texts, in the interface language. */
	const ct = (s, vars) => course.t(s, vars);

	const cur = $derived(currentIndex(course, learn));
	const lessonsDone = $derived(Object.keys(learn.done).filter((id) => course.lesson[id]).length);
	const lessonsAll = $derived(course.lessons.length);
	const wordsMet = $derived(Object.keys(learn.items).filter((id) => course.item[id]).length);
	const due = $derived(dueItems(course, learn, hub.today).length);
	const streak = $derived(hub.streakIn(course.id));

	/**
	 * @type {null | { key: number, course: import('#lib/learn/build.js').Course, mode: 'lesson' | 'test' | 'practice', title: string,
	 *   tip?: string, steps: any[], finish: (r: any) => void, next?: number, progress?: any }}
	 */
	let session = $state.raw(kept);
	/** Open a session (or close it, with null), and remember it for when you come back. */
	const setSession = (s) => (session = kept = s);

	const pathIndex = (kind, id) => course.path.findIndex((n) => n.kind === kind && n.id === id);
	const nodeState = (i) => stepState(course, learn, i, cur);

	function startLesson(id) {
		const c = course;
		const lesson = c.lesson[id];
		setSession({
			key: ++sessionKey,
			course: c,
			mode: 'lesson',
			title: c.t(lesson.title),
			tip: learn.done[id] ? '' : lesson.tip,
			steps: lessonSteps(c, id, learn, hub.today),
			finish: () => hub.finishLesson(c.id, id),
			next: pathIndex('lesson', id) + 1
		});
	}

	function startTest(unitId) {
		const c = course;
		setSession({
			key: ++sessionKey,
			course: c,
			mode: 'test',
			title: t('checkpoint: {unit}', { unit: c.t(c.unit[unitId].en) }),
			tip: learn.tests[unitId] ? '' : 'ten questions from this unit, no new words. get 8 right to move on',
			steps: testSteps(c, unitId),
			finish: (r) => r.passed && hub.passCheckpoint(c.id, unitId),
			next: pathIndex('test', unitId) + 1
		});
	}

	function startPractice() {
		const c = course;
		setSession({ key: ++sessionKey, course: c, mode: 'practice', title: t('practice'), steps: practiceSteps(c, learn, hub.today), finish: () => hub.finishPractice(c.id) });
	}

	/** Switch to another course: its path, its progress. Saves nothing new until you start it. */
	const switchTo = (id) => hub.setCourse(id);

	function open(i) {
		const node = course.path[i];
		if (!node) return setSession(null);
		if (node.kind === 'lesson') startLesson(node.id);
		else startTest(node.id);
	}

	async function leave() {
		setSession(null);
		await tick();
		scrollToCurrent();
	}

	/** @param {ScrollBehavior} [behavior] */
	function scrollToCurrent(behavior = 'smooth') {
		document.querySelector('.node.current')?.scrollIntoView({ block: 'center', behavior });
	}
	// Arriving here: start already at where you are, in one jump before the page shows,
	// so the page's own slide-in is the only movement (no scrolling down while it slides).
	afterNavigate(() => {
		if (session) window.scrollTo(0, 0);
		else if (cur > 0) scrollToCurrent('instant');
	});

	/**
	 * The thread the path hangs on: a round-ended piece between each mark and the next,
	 * with a little air around every mark. The pieces down to where you are now (or to
	 * the last thing done, once the course is finished) are the walked stretch, in the
	 * accent. Measured from the marks, and kept up as the path reflows.
	 */
	let pathEl = $state();
	/** @type {{ y1: number, y2: number, walked: boolean }[]} */
	let thread = $state([]);
	const AIR = 6; // between a mark's circle and the thread
	$effect(() => {
		if (!pathEl) return;
		cur; // re-measure when you move along
		learn.done;
		learn.tests;
		const measure = () => {
			const top = pathEl.getBoundingClientRect().top;
			const marks = [...pathEl.querySelectorAll('.mark')].map((m) => {
				const r = m.getBoundingClientRect();
				return { el: m, y: r.top + r.height / 2 - top, r: r.height / 2 };
			});
			const here = pathEl.querySelector('.node.current .mark') ?? [...pathEl.querySelectorAll('.node.done .mark')].at(-1);
			const reached = marks.find((m) => m.el === here)?.y ?? -1;
			const pieces = [];
			let from = 0; // the thread comes in from above the first mark, out of the mask's clear top
			for (const m of marks) {
				const to = m.y - m.r - AIR;
				if (to - from > 4) pieces.push({ y1: from, y2: to, walked: to <= reached });
				from = m.y + m.r + AIR;
			}
			thread = pieces;
		};
		measure();
		const ro = new ResizeObserver(measure);
		ro.observe(pathEl);
		return () => ro.disconnect();
	});
	const preview = (lesson) => lesson.items.slice(0, 3).map((i) => i.text).join(', ');
	/** The others on this course's path: who is working on which lesson right now. */
	const here = (id) => hub.people.filter((p) => p.course === course.id && p.lesson === id && p.lessons > 0);

	/** Every step of a unit in order, its lessons then its checkpoint, with where you stand on it. */
	const stepsOf = (u) =>
		[...u.lessons.map((l) => ({ kind: 'lesson', id: l.id, title: ct(l.title) })), { kind: 'test', id: u.id, title: t('checkpoint') }].map((n) => ({
			...n,
			state: nodeState(pathIndex(n.kind, n.id))
		}));
	const unitState = (u) => {
		const states = stepsOf(u).map((n) => n.state);
		return states.every((x) => x === 'done' || x === 'new') ? 'done' : states.includes('current') ? 'current' : 'locked';
	};
	const run = (n) => (n.kind === 'lesson' ? startLesson(n.id) : startTest(n.id));
	/** How far into a unit you are: only said for the one you're in. */
	const unitCount = (u) => {
		const steps = stepsOf(u);
		return t('{n} of {total} done', { n: steps.filter((n) => n.state === 'done').length, total: steps.length });
	};

	// Above the title only when there's something to say: a finished course or a streak.
	const kicker = $derived(
		cur >= course.path.length
			? t('you’ve finished the course')
			: streak >= 2
				? t('{n} {days} in a row', { n: streak, days: plural(streak, 'day', 'days') })
				: ''
	);
	const studiedToday = $derived(hub.people.filter((p) => p.learnedToday).map((p) => p.name));
</script>

<svelte:head><title>{t('learn')}</title></svelte:head>

{#if session}
	{#key session.key}
		{@const s = session}
		<LessonPlayer
			course={s.course}
			resume={s.progress}
			onsuspend={(p) => {
				// Still the open session (not one you just closed or replaced): keep your place.
				if (kept === s) s.progress = p;
			}}
			steps={session.steps}
			mode={session.mode}
			title={session.title}
			tip={session.tip}
			oncomplete={(r) => session?.finish(r)}
			onexit={leave}
			onnext={session.next !== undefined && session.next < s.course.path.length && s.course === course ? () => open(/** @type {number} */ (session?.next)) : undefined}
		/>
	{/key}
{:else}
	<header class="hero">
		{#if kicker}<p class="kicker">{kicker}</p>{/if}
		<!-- The courses, side by side: the one open is bright, the others wait in grey. -->
		<h1 class="headline courses">
			{#each hub.courses as c (c.id)}
				<button class="course" class:on={c.id === course.id} aria-pressed={c.id === course.id} onclick={() => switchTo(c.id)}>{c.t(c.name)}</button>
			{/each}
		</h1>
		<div class="hero-bar">
			<!-- The numbers worth knowing, big enough to read at a glance. -->
			<dl class="stats tabular">
				<div class="stat">
					<dd>{lessonsDone}<span class="of">/{lessonsAll}</span></dd>
					<dt>{plural(lessonsAll, 'lesson', 'lessons')}</dt>
				</div>
				<div class="stat">
					<dd>{wordsMet}</dd>
					<dt>{plural(wordsMet, 'word', 'words')}</dt>
				</div>
			</dl>
			{#if wordsMet >= 4}
				<button class="btn btn-soft" onclick={startPractice}>
					<Icon name="reset" />{t('practice')}{#if due}<span class="count">{due}</span>{/if}
				</button>
			{/if}
		</div>
		{#if studiedToday.length}<p class="together">{t('{names} studied today', { names: studiedToday.join(', ') })}</p>{/if}
	</header>

	<!-- One path, top to bottom: what you've done fades above, what's next waits below. -->
	<div class="path" bind:this={pathEl}>
		<svg class="thread" aria-hidden="true">
			{#each thread as s}
				<line x1="2" x2="2" y1={s.y1} y2={s.y2} class:walked={s.walked} />
			{/each}
		</svg>
		<ol>
			{#each course.units as u, ui (course.id + u.id)}
				{#if ui === 0 || course.units[ui - 1].level !== u.level}
					{@const lv = course.levels[u.level]}
					<li class="level">
						<h2 class="level-name"><span class="level-code">{u.level.toLowerCase()}</span>{ct(lv?.name ?? '')}</h2>
						{#if lv}<p class="level-about">{ct(lv.about)}</p>{/if}
					</li>
				{/if}
				{@const state = unitState(u)}
				<li class="unit" class:past={state === 'done'} class:ahead={state === 'locked'}>
					<h2 class="unit-title">{u.native} <span class="en">{ct(u.en)}</span></h2>
					{#if state === 'current'}<p class="unit-count tabular">{unitCount(u)}</p>{/if}
				</li>
				{#each stepsOf(u) as n (n.kind + n.id)}
					{#if n.state === 'current'}
						<li class="node current">
							<span class="mark" aria-hidden="true"></span>
							<div class="focus">
								<h3 class="focus-title">{n.title}</h3>
								{#if n.kind === 'lesson'}<p class="preview">{preview(course.lesson[n.id])}</p>{/if}
								<div class="focus-bar">
									<button class="btn btn-primary" onclick={() => run(n)}>
										{lessonsDone || learn.tests[course.units[0].id] ? t('continue') : t('start')}
									</button>
									{#each here(n.id) as p (p.name)}
										<span class="mate" data-accent={tone(p)} data-tip={about(p)}><span class="mate-dot"></span>{p.name}</span>
									{/each}
								</div>
							</div>
						</li>
					{:else}
						<li>
							<button class="row node {n.state}" disabled={n.state === 'locked'} onclick={() => run(n)}>
								<span class="mark">
									{#if n.state === 'done'}<Icon name="check" />
									{:else if n.state === 'new'}<Icon name="plus" />
									{:else if n.kind === 'test'}<Icon name="flag" />
									{:else}<span class="pip"></span>{/if}
								</span>
								<span class="row-title">{n.title}</span>
								{#each n.kind === 'lesson' ? here(n.id) : [] as p (p.name)}
									<span class="mate" data-accent={tone(p)} data-tip={about(p)}><span class="mate-dot"></span>{p.name}</span>
								{/each}
								{#if n.state === 'done'}<span class="again on-hover">{n.kind === 'test' ? t('retake') : t('redo')}</span>{/if}
								<!-- Added to the course after you'd passed this point: open whenever you like. -->
								{#if n.state === 'new'}<span class="chip new">{t('new')}</span>{/if}
							</button>
						</li>
					{/if}
				{/each}
			{/each}
			<!-- Where the path stops for now: it trails off instead of ending. -->
			<li class="to-come">
				<span class="mark" aria-hidden="true"><span></span><span></span><span></span></span>
				<div>
					<p class="level-name"><span class="level-code">b1</span>{t('to be continued')}</p>
					<p class="level-about">{t('new lessons will show up here as they’re written')}</p>
				</div>
			</li>
		</ol>
	</div>{/if}

<style>
	/* The courses as the title: the open one in full colour, the others grey until picked. */
	.courses {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--space-6);
	}
	.course {
		font: inherit;
		letter-spacing: inherit;
		color: var(--c-text-3);
		transition: color var(--dur-fast) var(--ease-out);
	}
	.course:hover,
	.course:focus-visible {
		color: var(--c-text-2);
	}
	.course.on {
		color: var(--c-text);
		cursor: default;
	}
	.path {
		position: relative;
		max-width: 720px;
	}
	/*
	 * The thread the path hangs on, through the middle of every mark, in round-ended
	 * pieces: a solid line in the accent where you've walked, a trail of dots ahead.
	 */
	.thread {
		position: absolute;
		left: 16px;
		top: 0;
		width: 4px;
		height: 100%;
		overflow: visible;
		pointer-events: none;
		/* Comes out of nothing and trails off, rather than starting and stopping on a hard edge. */
		mask-image: linear-gradient(to bottom, transparent, #000 120px, #000 calc(100% - 160px), transparent);
	}
	.thread line {
		stroke: var(--c-surface-hover);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-dasharray: 0 10;
		transition: stroke var(--dur-base) var(--ease-out);
	}
	.thread line.walked {
		stroke: var(--c-accent-dim);
		stroke-width: 3;
		stroke-dasharray: none;
	}
	/* The numbers under the title: big figures, a small word beside each. */
	.stats {
		display: flex;
		align-items: baseline;
		gap: var(--space-10);
		margin-right: var(--space-6);
	}
	.stat {
		display: flex;
		align-items: baseline;
		gap: var(--space-2);
	}
	.stat dd {
		font-size: var(--text-xl);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-xl);
	}
	.stat .of {
		color: var(--c-text-3);
		font-weight: var(--weight-regular);
	}
	.stat dt {
		color: var(--c-text-2);
	}
	.together {
		margin-top: var(--space-5);
		color: var(--c-text-3);
	}
	.unit {
		position: relative;
		padding: var(--space-24) 0 var(--space-5) 52px;
		transition: opacity var(--dur-base) var(--ease-out);
	}
	.unit-title {
		font-size: var(--text-xl);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-xl);
		line-height: var(--leading-snug);
	}
	.unit-count {
		margin-top: var(--space-1);
		font-size: var(--text-sm);
		color: var(--c-text-3);
	}
	li:first-child.unit {
		padding-top: 0;
	}
	/* Where a level begins: its code, its name, and one line of what it gets you. */
	.level {
		position: relative;
		padding: var(--space-24) 0 0 52px;
	}
	li:first-child.level {
		padding-top: 0;
	}
	.level + .unit {
		padding-top: var(--space-8);
	}
	/* A level, and the end of the path: a small code pill, its name, one line under it. */
	.level-name {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		font-size: var(--text-sm);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-lg);
		color: var(--c-text-2);
	}
	.level-code {
		display: inline-grid;
		place-items: center;
		height: 28px;
		padding: 0 var(--space-3);
		border-radius: var(--radius-full);
		background: var(--c-accent-soft);
		color: var(--c-accent);
	}
	.level-about {
		max-width: 52ch;
		margin-top: var(--space-2);
		color: var(--c-text-3);
		line-height: var(--leading-snug);
	}
	/* The end of the path for now: three dots on the thread, and a quiet line. */
	.to-come {
		display: flex;
		align-items: flex-start;
		gap: var(--space-4);
		padding-top: var(--space-24);
	}
	.to-come .mark {
		height: 28px; /* centred on the pill's line */
		display: flex;
		align-items: center;
		justify-content: center; /* on the thread, like every other mark */
		gap: var(--space-1);
	}
	.to-come .mark span {
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--c-text-3);
	}
	/* A lesson added after you'd passed this point: bright, so it's not missed. */
	.node.new .mark {
		color: var(--c-accent);
	}
	.chip.new {
		background: var(--c-accent-soft);
		color: var(--c-accent);
	}
	.en {
		color: var(--c-text-2);
		font-weight: var(--weight-regular);
	}
	/* Behind you and ahead of you: quiet. Hover brings the past back to read. */
	.unit.past .unit-title,
	.unit.past .en {
		color: var(--c-text-3);
	}
	.unit.ahead .unit-title,
	.unit.ahead .en {
		color: var(--c-text-2);
	}
	.node.done:hover .row-title,
	.node.done:focus-visible .row-title {
		color: var(--c-text);
	}
	.node {
		position: relative;
		font-size: var(--text-lg);
		transition: background-color var(--dur-fast) var(--ease-out);
	}
	/* Not open yet: quiet, but still easy to read, so you can see what's coming. */
	.node.locked .row-title {
		color: var(--c-text-3);
	}
	.node.locked .mark {
		color: color-mix(in srgb, var(--c-text-3) 70%, var(--c-bg));
	}
	/* A lesson not open yet: just a small dot on the thread, no lock on every row. */
	.pip {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentColor;
	}
	.mark {
		flex: none;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 50%;
		background: transparent; /* the thread stops short of it, so nothing to cover */
		transition: color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
		color: var(--c-text-3);
	}
	/* Done: a filled-in circle in the accent, its tick on it, so the walked stretch reads
	   as filled in, not just greyed out. */
	.node.done .mark {
		background: color-mix(in srgb, var(--c-accent) 30%, var(--c-bg));
		color: var(--c-accent);
	}
	/*
	 * Hovered, a row lights up from its title on: the thread and the mark on it stay
	 * clear, and the mark gets its own lit circle on the thread instead.
	 */
	.row.node {
		isolation: isolate;
	}
	.row.node:hover,
	.row.node:focus-visible {
		background: none;
	}
	.row.node::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 0 0 0 56px; /* just right of the mark */
		border-radius: var(--radius-md);
		transition: background-color var(--dur-fast) var(--ease-out);
	}
	.row.node:not(:disabled):hover::before,
	.row.node:focus-visible::before {
		background: var(--c-surface-hover);
	}
	.row.node:not(:disabled):hover .mark,
	.row.node:focus-visible .mark {
		background: var(--c-surface-hover);
	}
	.row.node.done:not(:disabled):hover .mark,
	.row.node.done:focus-visible .mark {
		background: color-mix(in srgb, var(--c-accent) 40%, var(--c-bg));
	}
	/* …and its row lights up in a tint of the accent too, not plain grey. */
	.row.node.done:not(:disabled):hover::before,
	.row.node.done:focus-visible::before {
		background: color-mix(in srgb, var(--c-accent) 12%, var(--c-surface));
	}
	.again {
		font-size: var(--text-md);
		color: var(--c-text-2);
	}

	/* Where you are: the one big thing on the path. */
	.node.current {
		display: flex;
		gap: var(--space-4);
		padding: var(--space-8) 0 var(--space-10);
	}
	/* You are here: a lit dot on the thread, breathing slowly. */
	.node.current .mark {
		margin-top: 4px; /* centred on the title's first line */
	}
	.node.current .mark::before {
		content: '';
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--c-accent);
		box-shadow: 0 0 0 6px var(--c-accent-soft);
		animation: here 2.8s var(--ease-in-out) infinite; /* the same breath as people here now */
	}
	@keyframes here {
		0%, 100% { box-shadow: 0 0 0 5px var(--c-accent-soft); }
		50% { box-shadow: 0 0 0 9px color-mix(in srgb, var(--c-accent-soft) 40%, transparent); }
	}
	@media (prefers-reduced-motion: reduce) {
		.node.current .mark::before {
			animation: none;
		}
	}
	.focus {
		min-width: 0;
	}
	.focus-title {
		font-size: var(--text-2xl);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-2xl);
		line-height: var(--leading-snug);
	}
	.preview {
		margin-top: var(--space-1);
		font-size: var(--text-lg);
		color: var(--c-text-3);
	}
	.focus-bar {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-4);
		margin-top: var(--space-8);
	}

	/* Someone else on this lesson: their name and the colour of their day. */
	.mate {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		/* Same as the people in the top bar: the name takes their colour, a little softer than the dot. */
		color: var(--c-accent-name);
	}
	@container page (max-width: 480px) {
		.focus-title {
			font-size: var(--text-xl);
		}
	}
	.mate-dot {
		flex: none;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--c-accent);
	}
</style>
