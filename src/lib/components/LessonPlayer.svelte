<script>
	import { untrack, onDestroy } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { getHub } from '#lib/hub.svelte.js';
	import { check, clean, speak, INTERVALS, PASS } from '#lib/learn/engine.js';
	import { toast } from '#lib/toasts.svelte.js';
	import { t, i18n } from '#lib/i18n.svelte.js';
	import { glossed } from '#lib/learn/gloss.js';
	import { sfx } from '#lib/sfx.js';
	import { pauseShortcuts } from '#lib/shortcuts.js';

	// The lesson has the keyboard: the app's shortcuts (n, number keys, notes) wait until it closes.
	$effect(pauseShortcuts);

	/**
	 * Runs one session of a course. In a lesson or practice, a miss comes back at the end
	 * until it's right. A checkpoint asks everything once and counts first answers.
	 * @type {{
	 *   course: import('#lib/learn/build.js').Course,
	 *   steps: import('#lib/learn/engine.js').Step[],
	 *   mode: 'lesson' | 'test' | 'practice',
	 *   title: string,
	 *   tip?: string,
	 *   oncomplete: (r: { right: number, total: number, passed: boolean }) => void,
	 *   onexit: () => void,
	 *   onnext?: () => void,
	 *   resume?: any,
	 *   onsuspend?: (progress: any) => void
	 * }}
	 */
	let { course, steps, mode, title, tip = '', oncomplete, onexit, onnext, resume, onsuspend } = $props();

	/** A meaning in the interface language. The Cyrillic unit's Latin readings stay as they are. */
	const mean = (item, text = item.en) => (item.read ? text : course.t(text));
	/** Notes like “women say: bila sam” keep their part in the language. */
	const noteText = (note) =>
		note?.startsWith('women say: ') ? t('women say: {form}', { form: note.slice(11) }) : course.t(note ?? '');

	const hub = getHub();
	const testing = $derived(mode === 'test');

	// Where you were, if you left this session for another tab and came back (see onsuspend).
	// svelte-ignore state_referenced_locally
	const was = resume ?? {};
	// svelte-ignore state_referenced_locally
	let queue = $state(was.queue ?? steps.map((s, i) => ({ ...s, key: i, again: false })));
	let pos = $state(was.pos ?? 0);
	/** Questions answered right the first time, out of all questions asked (intros aside). */
	let right = $state(was.right ?? 0);
	let asked = $state(was.asked ?? 0);
	let finished = $state(was.finished ?? false);
	let passed = $state(was.passed ?? false);
	// Shown once, for the tip the lesson opened with.
	// svelte-ignore state_referenced_locally
	let showTip = $state(was.showTip ?? !!tip);

	/** @type {null | { result: 'right' | 'close' | 'wrong', answer: string }} */
	let feedback = $state(was.feedback ?? null);
	let typed = $state(was.typed ?? '');
	/** @type {string[]} */
	let built = $state(was.built ?? []); // tiles placed, by index into the step's tiles
	/** @type {number[]} */
	let usedTiles = $state(was.usedTiles ?? []);
	let chosen = $state(/** @type {string | null} */ (was.chosen ?? null));
	/** The word just introduced when you left: not said aloud again on the way back. */
	let heard = was.pos;

	// Leaving the page mid-session (another tab) hands everything back, to pick up later.
	onDestroy(() =>
		onsuspend?.($state.snapshot({ queue, pos, right, asked, finished, passed, showTip, feedback, typed, built, usedTiles, chosen, paired }))
	);

	const step = $derived(queue[pos]);
	const progress = $derived(finished ? 1 : pos / queue.length);

	// ---- Hearing it: a speaker beside the phrase, new words said on their own, and small
	// sounds for right, wrong and done. The one speaker switch in the bar mutes all of it. ----
	const sound = $derived(hub.data.settings.sound);
	/** @param {keyof typeof sfx} name */
	const play = (name) => sound && sfx[name]();
	let saying = $state('');
	async function say(text, quiet = false) {
		saying = text;
		const ok = await speak(text, course);
		if (saying === text) saying = '';
		if (!ok && !quiet) toast(t('can’t play the sound right now'));
	}

	// Meeting a word is what puts it in your review boxes, and you hear it straight away.
	$effect(() => {
		const item = step?.kind === 'intro' ? step.item : null;
		const aloud = sound && !showTip && untrack(() => pos) !== heard;
		if (!item) return;
		untrack(() => {
			heard = undefined;
			hub.meetItem(course.id, item.id);
			if (aloud) say(item.text, true);
		});
	});

	// Match round: tap a word, then its meaning.
	let left = $state(/** @type {string | null} */ (null));
	let paired = $state(/** @type {string[]} */ (was.paired ?? []));
	let miss = $state(/** @type {string | null} */ (null));
	const matchRight = $derived(step?.kind === 'match' ? shuffled(step.items ?? [], step.key) : []);
	function shuffled(items, seed) {
		// Stable per step, so the column doesn't reshuffle on every tap.
		return [...items].sort((a, b) => ((a.id.length * 31 + seed) % 7) - ((b.id.length * 17 + seed) % 7) || a.en.localeCompare(b.en));
	}
	function tapLeft(id) {
		if (paired.includes(id)) return;
		left = id;
		play('tap');
	}
	function tapRight(id) {
		if (!left || paired.includes(id)) return;
		if (left === id) {
			paired = [...paired, id];
			left = null;
			play('pair');
			if (paired.length === (step.items?.length ?? 0)) setTimeout(next, 300);
		} else {
			miss = id;
			play('wrong');
			setTimeout(() => (miss = null), 420);
		}
	}

	function grade(result, answer) {
		feedback = { result, answer };
		const ok = result !== 'wrong';
		play(ok ? 'right' : 'wrong');
		const first = !step.again;
		if (first) {
			asked++;
			if (ok) right++;
			if (step.item) hub.gradeItem(course.id, step.item.id, ok, INTERVALS);
		}
		// Outside a checkpoint, a miss comes round again at the end.
		if (!ok && !testing) queue.push({ ...step, key: queue.length + 1000, again: true });
		if (ok && sound && step.item && step.kind !== 'pick') say(step.item.text, true);
	}

	function choose(option) {
		if (feedback || !step.item) return;
		chosen = option;
		const target = step.kind === 'pick' ? step.item.en : step.item.text;
		grade(option === target ? 'right' : 'wrong', target);
	}

	function submitTyped() {
		if (feedback || !typed.trim()) return;
		const r = check(typed, step.item);
		grade(r.result, r.answer);
	}

	function submitTiles() {
		if (feedback || !built.length) return;
		const r = check(built.join(' '), step.item);
		// Built from tiles, only an exact sentence counts.
		grade(r.result === 'close' ? 'wrong' : r.result, r.answer);
	}
	function placeTile(i) {
		if (feedback || usedTiles.includes(i)) return;
		if (i >= step.tiles.length) return;
		usedTiles = [...usedTiles, i];
		built = [...built, step.tiles[i]];
		play('tap');
	}
	function removeTile(k) {
		if (feedback) return;
		usedTiles = usedTiles.filter((_, j) => j !== k);
		built = built.filter((_, j) => j !== k);
		play('tap');
	}

	function next() {
		feedback = null;
		typed = '';
		built = [];
		usedTiles = [];
		chosen = null;
		left = null;
		paired = [];
		if (pos + 1 < queue.length) {
			pos++;
			return;
		}
		finished = true;
		passed = !testing || right / Math.max(1, asked) >= PASS;
		play(passed ? 'done' : 'nearly');
		oncomplete({ right, total: asked, passed });
	}

	const grabFocus = (node) => requestAnimationFrame(() => node.focus());
	/** @type {HTMLInputElement | undefined} */
	let field = $state();

	// The course's letters most keyboards don't have: put one where the cursor is.
	function insert(ch) {
		if (!field || feedback) return;
		field.focus();
		write(ch);
	}
	/**
	 * Put text over the selection the way typing does, so Ctrl+Z takes it back one step at
	 * a time (setting the value from code would wipe the field's undo history).
	 * @param {string} text
	 */
	function write(text) {
		if (!field) return;
		if (document.execCommand('insertText', false, text)) return; // fires input: typed follows
		field.setRangeText(text, field.selectionStart ?? typed.length, field.selectionEnd ?? typed.length, 'end');
		typed = field.value;
	}

	/**
	 * Pressing a letter again right after it turns it into the next one, in the order of
	 * the buttons, where the course allows it (Serbian: c, č, ć, then c again; s, š; z, ž;
	 * d, đ). A course whose answers double these letters has no cycle.
	 * @param {KeyboardEvent} e
	 */
	function cycleLetter(e) {
		if (!field || feedback || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
		const ring = course.cycle[e.key.toLowerCase()];
		const at = field.selectionStart ?? typed.length;
		if (!ring || at !== field.selectionEnd || at === 0) return;
		const before = typed[at - 1];
		const i = ring.indexOf(before.toLowerCase());
		if (i < 0) return;
		e.preventDefault();
		let next = ring[(i + 1) % ring.length];
		if (before !== before.toLowerCase()) next = next.toUpperCase();
		field.setSelectionRange(at - 1, at); // the letter just typed, replaced by the next
		write(next);
	}

	// Number keys: 1 to 9, then 0 for the tenth.
	const keyFor = (n) => (n === 10 ? '0' : String(n));
	const numberOf = (k) => (k === '0' ? 10 : +k);
	const toggleSound = () => (hub.data.settings.sound = !sound);

	// The whole lesson works from the keyboard. Space or Enter always moves forward:
	// start, got it, check, continue. Numbers pick answers, place tiles and pair words;
	// R says the word again; V turns the sound on or off; typing goes straight into
	// the answer field. Caught first, so the page's shortcuts don't fire mid-lesson.
	function onKey(e) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const inField = e.target instanceof Element && e.target.closest('input, textarea');
		const typing = step?.kind === 'type' && !feedback && !finished && !showTip; // letters are letters here
		// While you write, a space is a space; anywhere else it means "go on".
		const forward = e.key === 'Enter' || (e.key === ' ' && !typing);
		const letter = e.key.toLowerCase();
		if ((letter === 'v' || letter === 'r') && !inField && !typing) {
			e.preventDefault();
			if (letter === 'v') toggleSound();
			else if (step?.item && !finished && !showTip) say(step.item.text);
			return;
		}
		if (e.key === 'Escape') {
			e.preventDefault();
			onexit();
			return;
		}
		if (finished) {
			if (forward) {
				e.preventDefault();
				(passed && onnext ? onnext : onexit)();
			}
			return;
		}
		if (showTip && forward) {
			e.preventDefault();
			showTip = false;
			return;
		}
		if (feedback && forward) {
			e.preventDefault();
			next();
			return;
		}
		if (inField) return;
		if (step?.kind === 'intro' && forward) {
			e.preventDefault();
			next();
		} else if ((step?.kind === 'pick' || step?.kind === 'pickText') && /^[1-4]$/.test(e.key)) {
			e.preventDefault();
			const o = step.options?.[+e.key - 1];
			if (o) choose(o);
		} else if (step?.kind === 'tiles' && forward) {
			e.preventDefault();
			submitTiles();
		} else if (step?.kind === 'tiles' && e.key === 'Backspace' && built.length) {
			e.preventDefault();
			removeTile(built.length - 1);
		} else if (step?.kind === 'tiles' && /^[0-9]$/.test(e.key)) {
			e.preventDefault();
			placeTile(numberOf(e.key) - 1);
		} else if (step?.kind === 'match' && /^[0-9]$/.test(e.key)) {
			// Words on the left are 1, 2, 3…; their meanings carry on from there.
			e.preventDefault();
			const n = numberOf(e.key) - 1;
			const items = step.items ?? [];
			if (n < items.length) tapLeft(items[n].id);
			else if (matchRight[n - items.length]) tapRight(matchRight[n - items.length].id);
		} else if (step?.kind === 'type' && !feedback && e.key.length === 1 && field) {
			field.focus(); // a stray click took focus away: typing still lands in the answer
		}
	}

	const big = (item) => (item?.read && item.text.length === 1 ? `${item.text.toUpperCase()} ${item.text}` : item?.text);
	const verdict = { right: 'right', close: 'almost, mind the letters', wrong: 'not quite' };
	/** The answer to show: the language as is, a meaning translated. */
	const shown = (answer) => (step.kind === 'pick' ? mean(step.item, answer) : answer);
</script>

<svelte:window onkeydowncapture={onKey} />

{#snippet speaker(/** @type {string} */ text)}
	<button class="icon-btn speaker" class:playing={saying === text} onclick={() => say(text)} aria-label={t('hear it')} data-tip={t('hear it')} data-key="r">
		<Icon name="sound" />
	</button>
{/snippet}

<!-- A phrase whose words each show what they mean on their own when hovered (or tapped). -->
{#snippet phrase(/** @type {string} */ text, /** @type {string} */ id)}
	{#each glossed(course, text, id, i18n.lang) as p}{#if p.tip}<span class="w" data-tip={p.tip} data-tip-tap>{p.text}</span>{:else}{p.text}{/if}{/each}
{/snippet}

<div class="player">
	<div class="bar">
		<button class="icon-btn" onclick={onexit} aria-label={t('leave')} data-tip={t('leave')} data-key="esc"><Icon name="x" /></button>
		<div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress * 100)}>
			<span class="fill" style:width="{progress * 100}%"></span>
		</div>
		<span class="what">{title}</span>
		<button
			class="icon-btn"
			class:on={sound}
			onclick={toggleSound}
			aria-pressed={sound}
			aria-label={t('sound')}
			data-key="v"
			data-tip={sound ? t('sound on: words and effects') : t('sound off')}
		><Icon name={sound ? 'sound' : 'mute'} /></button>
	</div>

	{#if finished}
		<div class="stage done enter">
			<div class="badge" class:fail={!passed}><Icon name={passed ? 'check' : 'reset'} size={40} /></div>
			{#if mode === 'test'}
				<h2 class="headline">{passed ? t('checkpoint passed') : t('nearly there')}</h2>
				<p class="muted">{t('{n} of {total} right', { n: right, total: asked })}, {passed ? t('on to the next part') : t('you need {n}. have another go whenever you like', { n: Math.ceil(asked * PASS) })}</p>
			{:else if mode === 'practice'}
				<h2 class="headline">{t('practice done')}</h2>
				<p class="muted">{t('{n} of {total} right first time. those words are refreshed', { n: right, total: asked })}</p>
			{:else}
				<h2 class="headline">{t('lesson done')}</h2>
				<p class="muted">{t('{n} of {total} right first time', { n: right, total: asked })}</p>
			{/if}
			<div class="end-actions">
				{#if passed && onnext}
					<button class="btn btn-primary" use:grabFocus onclick={onnext}>{t('next lesson')}</button>
					<button class="btn btn-ghost" onclick={onexit}>{t('back to the path')}</button>
				{:else}
					<button class="btn btn-primary" use:grabFocus onclick={onexit}>{t('back to the path')}</button>
				{/if}
			</div>
		</div>
	{:else if showTip}
		<div class="stage enter">
			<p class="cue">{t('before you start')}</p>
			<p class="tip copy">{course.t(tip)}</p>
			<button class="btn btn-primary go" use:grabFocus onclick={() => (showTip = false)}>{t('start')}</button>
		</div>
	{:else if step}
		{#key step.key}
			<div class="stage enter">
				{#if step.review}<p class="cue">{t('from earlier')}</p>{:else if step.again}<p class="cue">{t('one more time')}</p>{/if}

				{#if step.kind === 'intro' && step.item}
					<p class="cue">{step.item.read ? t('new letter') : t('new')}</p>
					<div class="say">
						<p class="word copy">{#if step.item.read}{big(step.item)}{:else}{@render phrase(step.item.text, step.item.id)}{/if}</p>
						{@render speaker(step.item.text)}
					</div>
					<p class="meaning copy">{mean(step.item)}</p>
					{#if step.item.note}<p class="note copy">{noteText(step.item.note)}</p>{/if}
					<button class="btn btn-primary go" use:grabFocus onclick={next}>{t('got it')}</button>

				{:else if (step.kind === 'pick' || step.kind === 'pickText') && step.item}
					<p class="ask">{step.kind === 'pick' ? (step.item.read ? t('how do you read this?') : t('what does this mean?')) : t('how do you say this?')}</p>
					{#if step.kind === 'pick'}
						<div class="say">
							<!-- A checkpoint gives no hints: its words show their meanings only once it's answered. -->
							<p class="prompt copy">{#if step.item.read}{big(step.item)}{:else if testing}{step.item.text}{:else}{@render phrase(step.item.text, step.item.id)}{/if}</p>
							{@render speaker(step.item.text)}
						</div>
					{:else}
						<p class="prompt copy">{mean(step.item)}</p>
					{/if}
					<div class="options">
						{#each step.options ?? [] as o, i}
							{@const target = step.kind === 'pick' ? step.item.en : step.item.text}
							<button
								class="opt"
								class:right={feedback && o === target}
								class:wrong={feedback && o === chosen && o !== target}
								disabled={!!feedback}
								onclick={() => choose(o)}
							>
								<kbd class="kbd">{i + 1}</kbd>{step.kind === 'pick' ? mean(step.item, o) : o}
							</button>
						{/each}
					</div>

				{:else if step.kind === 'type' && step.item}
					<p class="ask">{step.item.read ? t('write it in latin letters') : course.t(course.ui.write)}</p>
					{#if step.item.read}
						<div class="say">
							<p class="prompt copy">{big(step.item)}</p>
							{@render speaker(step.item.text)}
						</div>
					{:else}
						<p class="prompt copy">{mean(step.item)}</p>
					{/if}
					<form class="write" onsubmit={(e) => (e.preventDefault(), feedback ? next() : submitTyped())}>
						<input
							autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other"
							class="input"
							placeholder={step.item.read ? t('latin letters') : course.t(course.ui.type)}
							spellcheck="false"
							autocapitalize="none"
							bind:value={typed}
							readonly={!!feedback}
							bind:this={field}
							onkeydown={cycleLetter}
							use:grabFocus
							aria-label={t('your answer')}
						/>
						<button class="btn btn-primary" disabled={!feedback && !typed.trim()}>{feedback ? t('continue') : t('check')}</button>
					</form>
					{#if !step.item.read && course.letters.length}
						<!-- The letters a usual keyboard lacks, one click away. Clicking keeps the cursor in the field. -->
						<div class="letters">
							{#each course.letters as ch}
								<button class="letter" type="button" disabled={!!feedback} onmousedown={(e) => e.preventDefault()} onclick={() => insert(ch)} aria-label={t('insert {letter}', { letter: ch })}>{ch}</button>
							{/each}
							{#if course.hint}<span class="hint subtle">{course.t(course.hint)}</span>{/if}
						</div>
					{/if}

				{:else if step.kind === 'tiles' && step.item}
					<p class="ask">{course.t(course.ui.build)}</p>
					<p class="prompt copy">{mean(step.item)}</p>
					<div class="built" class:right={feedback?.result === 'right'} class:wrong={feedback?.result === 'wrong'}>
						{#each built as w, k (k + w)}
							<button class="tile" onclick={() => removeTile(k)} disabled={!!feedback}>{w}</button>
						{:else}
							<span class="subtle">{t('tap the words in order')}</span>
						{/each}
					</div>
					<div class="bank">
						{#each step.tiles ?? [] as w, i}
							<button class="tile" class:used={usedTiles.includes(i)} disabled={!!feedback || usedTiles.includes(i)} onclick={() => placeTile(i)}>{#if i < 10}<kbd class="kbd">{keyFor(i + 1)}</kbd>{/if}{w}</button>
						{/each}
					</div>
					{#if !feedback}<button class="btn btn-primary go" disabled={!built.length} onclick={submitTiles}>{t('check')}</button>{/if}

				{:else if step.kind === 'match'}
					<p class="ask">{t('match them up')}</p>
					<div class="match">
						<div class="col">
							{#each step.items ?? [] as it, i (it.id)}
								<button class="opt" class:sel={left === it.id} class:paired={paired.includes(it.id)} disabled={paired.includes(it.id)} onclick={() => tapLeft(it.id)}><kbd class="kbd">{keyFor(i + 1)}</kbd><span>{big(it)}</span></button>
							{/each}
						</div>
						<div class="col">
							{#each matchRight as it, i (it.id)}
								<button class="opt" class:paired={paired.includes(it.id)} class:miss={miss === it.id} disabled={paired.includes(it.id)} onclick={() => tapRight(it.id)}><kbd class="kbd">{keyFor((step.items?.length ?? 0) + i + 1)}</kbd>{mean(it)}</button>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		{/key}
	{/if}

	{#if feedback && !finished}
		<div class="feedback {feedback.result} enter" role="status">
			<div>
				<p class="verdict">{t(verdict[feedback.result])}</p>
				{#if feedback.result !== 'right' || clean(typed) !== clean(feedback.answer)}
					{#if step.kind !== 'pick' && step.kind !== 'pickText' || feedback.result === 'wrong'}
						<p class="answer copy"><span>{#if step.item && step.kind !== 'pick' && !step.item.read}{@render phrase(feedback.answer, step.item.id)}{:else}{shown(feedback.answer)}{/if}</span>{#if step.item && step.kind !== 'pick' && !step.item.read}<span class="gloss">{mean(step.item)}</span>{/if}</p>
					{/if}
				{/if}
			</div>
			<div class="feedback-actions">
				{#if step.item && step.kind !== 'pick'}{@render speaker(step.item.text)}{/if}
				{#if step.kind !== 'type'}<button class="btn btn-primary" use:grabFocus onclick={next}>{t('continue')}</button>{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.player {
		max-width: 680px;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--space-10);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.track {
		flex: 1;
		height: 10px;
		border-radius: var(--radius-full);
		background: var(--c-surface);
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--c-accent);
		/* Pours forward a touch past each step, then settles back: it's clipped by the track. */
		transition: width var(--dur-slow) var(--ease-out);
	}
	.what {
		font-size: var(--text-sm);
		color: var(--c-text-3);
		max-width: 30%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.stage {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-4);
		min-height: 340px;
	}
	.cue {
		font-size: var(--text-sm);
		font-weight: var(--weight-medium);
		color: var(--c-text-3);
	}
	.ask {
		font-size: var(--text-lg);
		color: var(--c-text-2);
	}
	.prompt,
	.word {
		font-size: var(--text-2xl);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-2xl);
		line-height: var(--leading-snug);
	}
	.word {
		font-size: var(--text-3xl);
		line-height: var(--leading-tight);
	}
	/*
	 * A word with its own meaning: a faint dotted line under it says there's more to see,
	 * and it lights up while its meaning shows.
	 */
	.w {
		cursor: help;
		text-decoration: underline dotted color-mix(in srgb, currentColor 30%, transparent);
		text-decoration-thickness: max(2px, 0.06em);
		text-underline-offset: 0.18em;
		transition: color var(--dur-fast) var(--ease-out), text-decoration-color var(--dur-fast) var(--ease-out);
	}
	.w:hover {
		color: var(--c-accent);
		text-decoration-color: currentColor;
	}
	.say {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}
	/* While it speaks, the speaker glows in the accent. */
	.speaker.playing {
		background: var(--c-accent-soft);
		color: var(--c-accent);
	}
	.feedback-actions {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}
	/* Inside the verdict panel the speaker wears the panel's colour, hovered or not. */
	.feedback .speaker,
	.feedback .speaker:hover,
	.feedback .speaker.playing {
		color: inherit;
	}
	.feedback .speaker.playing {
		background: var(--tint-strong);
	}
	.meaning {
		font-size: var(--text-xl);
		color: var(--c-text-2);
	}
	.note {
		max-width: 46ch;
		padding: var(--space-3) var(--space-4);
		border-radius: var(--radius-md);
		background: var(--c-surface);
		color: var(--c-text-2);
	}
	.tip {
		max-width: 40ch;
		font-size: var(--text-xl);
		line-height: var(--leading-snug);
	}
	.go {
		margin-top: var(--space-6);
	}
	.options {
		width: 100%;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-3);
		margin-top: var(--space-4);
	}
	.opt {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-height: var(--row);
		padding: var(--space-3) var(--space-5);
		border-radius: var(--radius-md);
		background: var(--c-surface);
		font-size: var(--text-lg);
		text-align: left;
		transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out), opacity var(--dur-base) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}
	.opt:hover:not(:disabled) {
		background: var(--c-surface-hover);
	}
	.opt:active:not(:disabled) {
		transform: var(--press);
	}
	.opt.right,
	.opt.sel {
		background: var(--c-accent-soft);
		color: var(--c-accent);
		animation: pop var(--dur-pop) var(--ease-out);
		--pop: 1.03; /* a card: a gentle swell */
	}
	.opt.wrong,
	.opt.miss {
		background: var(--c-danger-soft);
		color: var(--c-danger);
	}
	.opt.miss {
		animation: shake var(--dur-shake) var(--ease-in-out);
	}
	.opt.paired {
		opacity: var(--dim-spent);
		animation: pop var(--dur-pop) var(--ease-out);
		--pop: 1.03;
	}
	.opt .kbd {
		flex: none;
	}
	.write {
		width: 100%;
		display: flex;
		gap: var(--space-3);
		margin-top: var(--space-4);
	}
	.hint {
		font-size: var(--text-sm);
	}
	.letters {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}
	.letter {
		width: var(--control-sm);
		height: var(--control-sm);
		border-radius: var(--radius-full);
		background: var(--c-surface);
		font-size: var(--text-lg);
		color: var(--c-text-2);
		transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out);
	}
	.letter:hover:not(:disabled) {
		background: var(--c-surface-hover);
		color: var(--c-text);
	}
	.letter:active:not(:disabled) {
		transform: var(--press-sm);
	}
	.letter:disabled {
		opacity: var(--dim-disabled);
	}
	.letters .hint {
		margin-left: var(--space-2);
	}
	.built {
		width: 100%;
		min-height: var(--row);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-2) var(--space-3);
		margin-top: var(--space-4);
		border-radius: var(--radius-md);
		background: var(--c-surface);
		transition: background-color var(--dur-fast) var(--ease-out);
	}
	.built > .subtle {
		padding-left: var(--space-2);
	}
	.built.right {
		background: var(--c-accent-soft);
		color: var(--c-accent);
	}
	.built.wrong {
		background: var(--c-danger-soft);
		color: var(--c-danger);
	}
	/* The checked sentence's words wear its colour, on a tile tinted from it. */
	.built.right .tile,
	.built.wrong .tile {
		background: var(--tint-strong);
		color: inherit;
		opacity: 1;
	}
	.bank {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}
	.tile {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		height: var(--control);
		padding: 0 var(--space-4);
		border-radius: var(--radius-full);
		background: var(--c-surface-hover);
		font-size: var(--text-lg);
		transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out);
	}
	.tile:active:not(:disabled) {
		transform: var(--press);
	}
	/* A word set into the sentence lands with a small pop. */
	.built .tile {
		animation: pop var(--dur-pop) var(--ease-out);
		--pop: 1.06;
	}
	.tile.used {
		opacity: var(--dim-spent);
	}
	.match {
		width: 100%;
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-3);
		margin-top: var(--space-4);
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}
	.feedback {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-5);
		padding: var(--space-5) var(--space-6);
		border-radius: var(--radius-lg);
		--panel: var(--c-accent);
		background: var(--c-accent-soft);
		color: var(--panel);
	}
	.feedback.wrong {
		--panel: var(--c-danger);
		background: var(--c-danger-soft);
	}
	.feedback.wrong .btn-primary {
		background: var(--c-danger);
		color: var(--c-bg);
	}
	.verdict {
		font-size: var(--text-lg);
		font-weight: var(--weight-semibold);
	}
	/* The verdict wears the panel's colour; the answer, the thing to remember, stays
	   the brightest text in it, and its meaning sits quietly in the panel's colour. */
	.answer {
		margin-top: var(--space-1);
		color: var(--c-text);
	}
	.gloss {
		margin-left: var(--space-3);
		color: color-mix(in srgb, var(--panel) 60%, transparent);
	}
	/* A word's hover stays in the panel's colour, not the accent: red stays red. */
	.feedback .w:hover {
		color: var(--panel);
	}
	.done {
		align-items: center;
		text-align: center;
		justify-content: center;
	}
	.badge {
		display: grid;
		place-items: center;
		width: 88px;
		height: 88px;
		border-radius: 50%;
		background: var(--c-accent-soft);
		color: var(--c-accent);
		animation: pop var(--dur-pop) var(--ease-out) both;
		--pop: 1.12;
	}
	.badge.fail {
		background: var(--c-surface);
		color: var(--c-text-2);
	}
	.headline {
		font-size: var(--text-2xl);
		font-weight: var(--weight-semibold);
		letter-spacing: var(--track-2xl);
	}
	.end-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--space-3);
		margin-top: var(--space-6);
	}

	@container page (max-width: 560px) {
		.options,
		.match {
			grid-template-columns: 1fr;
		}
		.match {
			grid-template-columns: 1fr 1fr;
		}
		.write {
			flex-direction: column;
		}
		.feedback {
			flex-direction: column;
			align-items: stretch;
		}
	}
	/* On a phone the progress bar needs the room more than the lesson's name does. */
	@container page (max-width: 480px) {
		.what {
			display: none;
		}
	}
</style>
