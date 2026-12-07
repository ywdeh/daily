<script>
	// Runs the open session. In a lesson or practice a miss comes back at the end until
	// it's right; a checkpoint asks everything once and counts first answers.
	// Keys: enter or space goes on, 1–4 answer, r says it again, escape closes.
	import { untrack } from 'svelte';
	import Icon from '#lib/ui/icon.svelte';
	import StepIntro from './step_intro.svelte';
	import StepChoice from './step_choice.svelte';
	import StepTyping from './step_typing.svelte';
	import StepGap from './step_gap.svelte';
	import StepTiles from './step_tiles.svelte';
	import StepMatch from './step_match.svelte';
	import AnswerBar from './answer_bar.svelte';
	import SessionEnd from './session_end.svelte';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { clock } from '#lib/state/clock.svelte.js';
	import { meet_item, grade_item } from '../progress.js';
	import { session, complete_session, close_session, open_path_step } from '../session.svelte.js';
	import { speak } from '../speak.js';
	import { sounds } from '#lib/ui/sounds.js';
	import { tell_wisp } from '#lib/wisp/wisp_events.js';
	import { tutor } from '#lib/tutor/tutor.svelte.js';
	import { t } from '#lib/ui/words.svelte.js';
	import './lesson.css';

	/** @type {{ current: import('../session.svelte.js').Session }} */
	let { current } = $props();
	const app = get_app();
	// svelte-ignore state_referenced_locally
	const { course, mode, title } = current;

	// svelte-ignore state_referenced_locally
	let queue = $state(current.steps.map((step, i) => ({ ...step, key: i, again: false })));
	let position = $state(0);
	let right = $state(0);
	let asked = $state(0);
	/** @type {{ result: string, answer: string, given?: string } | null} */
	let feedback = $state(null);
	let finished = $state(false);
	let passed = $state(false);

	const step = $derived(queue[position]);
	const progress = $derived(finished ? 1 : position / queue.length);
	const sound_on = $derived(app.data.settings.sound);
	const next_step = $derived(current.path_index >= 0 && passed && current.path_index + 1 < course.path.length ? current.path_index + 1 : -1);

	// What's on screen, for the wisp to know when you talk with it.
	$effect(() => {
		session.showing = { step, feedback, position, total: queue.length, finished };
	});

	// Meeting an item puts it in review; it's said aloud as you meet it.
	$effect(() => {
		const item = step?.kind === 'intro' ? step.item : null;
		if (!item) return;
		untrack(() => {
			meet_item(app.data, course.id, item.id, clock.today);
			if (sound_on && !item.reading) speak(item.text, course);
		});
	});

	function on_answer(answer) {
		feedback = answer;
		const ok = answer.result !== 'wrong';
		if (sound_on) (ok ? sounds.right : sounds.wrong)();
		tell_wisp(ok ? 'right' : 'wrong');
		if (!step.again) {
			asked++;
			if (ok) right++;
			grade_item(app.data, course.id, step.item.id, ok, clock.today);
		}
		if (!ok && mode !== 'checkpoint') queue.push({ ...step, key: queue.length + 1000, again: true });
		// Right: you hear it (its whole sentence, after filling the gap).
		if (ok && sound_on && step.kind !== 'pick' && !step.item.reading) speak(step.kind === 'gap' ? step.item.example : step.item.text, course);
	}

	function go_on() {
		feedback = null;
		if (position + 1 < queue.length) return void position++;
		finished = true;
		passed = complete_session(app, clock.today, right, asked);
		if (sound_on) (passed ? sounds.done : sounds.nearly)();
	}

	function on_key(event) {
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		// Keys typed to the wisp are the wisp's.
		if (event.target instanceof Element && event.target.closest('[data-wisp-talk]')) return;
		const in_field = event.target instanceof HTMLInputElement;
		const forward = event.key === 'Enter' || (event.key === ' ' && !in_field);
		if (event.key === 'Escape') {
			event.preventDefault();
			// Talking with the wisp: escape ends that first, and the lesson stays.
			if (tutor.open) tutor.end();
			else close_session();
		} else if (forward && (finished || feedback || step?.kind === 'intro')) {
			event.preventDefault();
			if (finished) (next_step >= 0 ? () => open_path_step(app.data, course, next_step, clock.today) : close_session)();
			else go_on();
		} else if (event.key.toLowerCase() === 'r' && !in_field && step?.item && !step.item.reading) {
			speak(step.item.text, course);
		}
	}
</script>

<svelte:window onkeydowncapture={on_key} />

<!-- Everything you act on sits together: the question, its answers, and right under
     them how it went and the way on. -->
<div class="player" data-wisp-quiet>
	<header class="top">
		<button class="icon_button close" onclick={close_session} aria-label={t('close')} data-tip={t('close')} data-key="esc"><Icon name="close" /></button>
		<div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress * 100)}>
			<span class="fill" style:width="{progress * 100}%"></span>
		</div>
		<span class="title">{title}</span>
	</header>

	{#if finished}
		<SessionEnd {mode} {passed} {right} {asked} on_next={next_step >= 0 ? () => open_path_step(app.data, course, next_step, clock.today) : null} on_close={close_session} />
	{:else}
		{#key step.key}
			<div class="stage">
				{#if step.again}<p class="cue">{t('one more time')}</p>{/if}
				{#if step.kind === 'intro'}
					<StepIntro item={step.item} {course} on_continue={go_on} />
				{:else if step.kind === 'pick' || step.kind === 'pick_text'}
					<StepChoice {step} {course} {feedback} {on_answer} />
				{:else if step.kind === 'type'}
					<StepTyping {step} {course} {feedback} {on_answer} />
				{:else if step.kind === 'gap'}
					<StepGap {step} {course} {feedback} {on_answer} />
				{:else if step.kind === 'tiles'}
					<StepTiles {step} {course} {feedback} {on_answer} />
				{:else if step.kind === 'match'}
					<StepMatch {step} {course} on_done={go_on} />
				{/if}
				{#if feedback}<AnswerBar {feedback} {course} {step} item={step.item} on_continue={go_on} />{/if}
			</div>
		{/key}
	{/if}
</div>

<style>
	.player {
		max-width: 680px;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--space_10);
		padding-bottom: var(--space_12);
	}
	.top {
		display: flex;
		align-items: center;
		gap: var(--space_4);
	}
	/* Its round press area hangs out past the edge, so the ✕ itself lines up with the text
	   under it (the ✕ is drawn inset in its box). */
	.close {
		margin-left: -15px;
	}
	.track {
		flex: 1;
		height: 10px;
		border-radius: var(--radius_full);
		background: var(--surface);
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--accent);
		transition: width var(--slow) var(--ease);
	}
	.title {
		max-width: 30%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text_3);
		font-size: var(--text_small);
	}
	@media (max-width: 480px) {
		.title {
			display: none;
		}
	}
</style>
