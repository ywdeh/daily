<script>
	// What the wisp says, in a little bubble beside it that follows it about, with a field
	// under it to say something back. Only there while you're talking with it.
	import { tick } from 'svelte';
	import Icon from '#lib/ui/icon.svelte';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { course_by_id } from '#lib/learn/courses/index.js';
	import { session } from '#lib/learn/session.svelte.js';
	import { tutor } from '#lib/tutor/tutor.svelte.js';
	import { sounds } from '#lib/ui/sounds.js';
	import { t } from '#lib/ui/words.svelte.js';

	const app = get_app();
	// In a lesson, that lesson's course; otherwise the one picked.
	const course = $derived(session.current?.course ?? course_by_id[app.data.learning.course]);
	const thread = $derived(tutor.threads[course.id] ?? []);
	// Only the last exchange shows: what you said, and what it says back.
	const said = $derived.by(() => {
		const asked = thread.findLast((m) => m.role === 'user');
		return asked ? (asked.shown ?? asked.content) : '';
	});
	// In the app's marks whatever the model writes: plain " for quotes in every language, a
	// comma for a dash.
	const plain_marks = (text) => text.replace(/[«»“”„]/g, '"').replace(/\s*[—–]\s*/g, ', ');
	const reply = $derived(plain_marks(thread.at(-1)?.role === 'assistant' ? thread.at(-1)?.content ?? '' : ''));
	const problems = {
		resting: "can't think right now, try me in a bit",
		talked_out: "all talked out for today, see you tomorrow"
	};

	let draft = $state('');
	/** @type {HTMLElement | undefined} */
	let bubble = $state();
	/** @type {HTMLTextAreaElement | undefined} */
	let field = $state();
	/** @type {HTMLElement | undefined} */
	let words = $state();

	// Beside it, on whichever side has more room; hanging down from it when there's room
	// below, else rising from it; kept on screen and clear of the dock.
	$effect(() => {
		if (!bubble) return;
		// It stays put while the wisp only bobs about; once the wisp has really gone somewhere
		// (more than `slack` away), it glides after it till it's caught up.
		const slack = 48;
		const anchor = { x: tutor.where.x, y: tutor.where.y };
		let catching_up = false;
		let frame = requestAnimationFrame(function follow() {
			frame = requestAnimationFrame(follow);
			const away = Math.hypot(tutor.where.x - anchor.x, tutor.where.y - anchor.y);
			if (away > slack) catching_up = true;
			if (catching_up) {
				anchor.x += (tutor.where.x - anchor.x) * 0.18;
				anchor.y += (tutor.where.y - anchor.y) * 0.18;
				if (away < 3) catching_up = false;
			}
			const { x, y } = anchor;
			const { width, height } = bubble.getBoundingClientRect();
			const on_screen = (value) => Math.min(innerWidth - width - 12, Math.max(12, value));
			// Never over the wisp itself: however it bobs, its glow keeps `clear` to itself.
			const wisp = tutor.where;
			const clear = 40;
			let left_side = x > innerWidth / 2;
			let left = on_screen(left_side ? Math.min(x - 34, wisp.x - clear) - width : Math.max(x + 34, wisp.x + clear));
			if (wisp.x + clear > left && wisp.x - clear < left + width) {
				// Squeezed against the edge: the other side then.
				left_side = !left_side;
				left = on_screen(left_side ? wisp.x - clear - width : wisp.x + clear);
			}
			const room_below = y - 30 + height < innerHeight - 96;
			const top = Math.min(innerHeight - height - 96, Math.max(12, room_below ? y - 30 : y - height + 40));
			bubble.style.translate = `${left.toFixed(1)}px ${top.toFixed(1)}px`;
			bubble.dataset.side = left_side ? 'left' : 'right';
			// Its tail points at the wisp: level with it, its whole base (14px either way) kept
			// on the straight side, clear of the rounded corners (22px).
			const clear_of_corners = 22 + 14;
			bubble.style.setProperty('--tail', `${Math.min(height - clear_of_corners, Math.max(clear_of_corners, wisp.y - top)).toFixed(1)}px`);
		});
		return () => cancelAnimationFrame(frame);
	});
	$effect(() => {
		if (tutor.open) tick().then(() => field?.focus({ preventScroll: true }));
	});
	// Keep the newest words in view as they come, babbling them as they do (a blip now and
	// then, not one per word).
	let babbled_at = 0;
	$effect(() => {
		if (!reply) return;
		tick().then(() => words?.scrollTo({ top: words.scrollHeight }));
		const now = performance.now();
		if (now - babbled_at > 90) {
			babbled_at = now;
			sounds.chatter();
		}
	});

	async function send() {
		const text = draft;
		if (!text.trim() || tutor.busy) return;
		draft = '';
		if (!(await tutor.ask(course.id, text))) draft ||= text;
	}

	function on_key(event) {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			send();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			tutor.end();
		}
	}
</script>

{#if tutor.open}
	<!-- data-side is set as it follows the wisp; written here too so its styles are kept. -->
	<div class="bubble" bind:this={bubble} role="dialog" aria-label={t('talking with the wisp')} data-wisp-talk data-side="left">
		<div class="words" bind:this={words} aria-live="polite">
			<button class="icon_button done" type="button" onclick={() => tutor.end()} aria-label={t('done talking')} data-tip={t('done')}><Icon name="close" size={14} /></button>
			{#if said}<p class="said copy">{said}</p>{/if}
			{#if tutor.problem}
				<p class="says">{t(problems[tutor.problem])}</p>
			{:else if reply}
				<p class="says copy">{reply}</p>
			{:else if tutor.busy}
				<p class="thinking" aria-label={t('thinking')}><span></span><span></span><span></span></p>
			{:else}
				<p class="says">{t(`ask me about ${course.name}, or write to me in it`)}</p>
			{/if}
		</div>
		<form class="say" onsubmit={(e) => (e.preventDefault(), send())}>
			<textarea
				bind:this={field}
				bind:value={draft}
				class="field"
				rows="1"
				placeholder={t('say something')}
				disabled={tutor.left === 0}
				onkeydown={on_key}
			></textarea>
			{#if tutor.left !== null}<span class="left" data-tip={t('questions left today')}>{t('{left} left', { left: tutor.left })}</span>{/if}
		</form>
	</div>
{/if}

<style>
	.bubble {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 41;
		width: min(300px, calc(100vw - 24px));
		display: flex;
		flex-direction: column;
		gap: var(--space_3);
		padding: var(--space_4) var(--space_2) var(--space_2);
		border-radius: var(--radius_large);
		background: var(--surface);
		/* A hairline edge, which the tail carries on around itself. Solid, not see-through,
		   so where the tail's edge meets this one nothing shows twice as dark. */
		--edge: color-mix(in srgb, var(--text) 7%, var(--background));
		box-shadow: 0 0 0 2px var(--edge), var(--shadow);
		animation: appear var(--base) var(--ease) both;
	}
	/* The tail, on the side the wisp is, level with it: one curve that leaves the side
	   smoothly and narrows to a rounded tip; ::before is its edge, ::after its fill, which
	   covers the bubble's edge where they join. Drawn pointing right; flipped for the left. */
	.bubble::before,
	.bubble::after {
		content: '';
		position: absolute;
		top: calc(var(--tail, 40px) - 14px);
		width: 18px;
		height: 28px;
		mask-size: 100% 100%;
	}
	.bubble::before {
		background: var(--edge);
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 28'%3E%3Cpath d='M0 0C0 7 8 11 13 13Q15 14 13 15C8 17 0 21 0 28' fill='none' stroke='black' stroke-width='4' stroke-linejoin='round'/%3E%3C/svg%3E");
	}
	.bubble::after {
		background: var(--surface);
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 28'%3E%3Cpath d='M0 0C0 7 8 11 13 13Q15 14 13 15C8 17 0 21 0 28Z'/%3E%3C/svg%3E");
	}
	/* data-side changes as it follows the wisp: kept global, or the one not in the markup goes. */
	.bubble:global([data-side='left'])::before,
	.bubble:global([data-side='left'])::after {
		left: 100%;
	}
	.bubble:global([data-side='right'])::before,
	.bubble:global([data-side='right'])::after {
		right: 100%;
		scale: -1 1;
	}
	/* The ✕ sits in the top corner and the words flow around it, a little way off. */
	.done {
		float: right;
		/* As tall as the first line, so it sits level with it. */
		width: 22px;
		height: 22px;
		margin: 0 -4px var(--space_1) var(--space_3);
		color: var(--text_3);
	}
	.done:hover {
		color: var(--text);
	}
	.words {
		max-height: min(240px, 40dvh);
		overflow-y: auto;
		padding: 0 var(--space_3);
	}
	.words > p + p {
		margin-top: var(--space_1);
	}
	.said {
		color: var(--text_3);
		font-size: var(--text_small);
	}
	.says {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		font-size: 0.9375rem;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.thinking {
		display: flex;
		gap: 5px;
		padding: var(--space_2) 0;
	}
	.thinking span {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--accent);
		animation: pulse 1.2s var(--ease_in_out) infinite;
	}
	.thinking span:nth-child(2) {
		animation-delay: 0.15s;
	}
	.thinking span:nth-child(3) {
		animation-delay: 0.3s;
	}
	/* What you say, in a field of its own set into the bubble. */
	.say {
		display: flex;
		align-items: flex-end;
		gap: var(--space_2);
		padding: 0 var(--space_4) 0 var(--space_3);
		border-radius: calc(var(--radius_large) - var(--space_2));
		background: var(--surface_hover);
	}
	.field {
		flex: 1;
		min-height: var(--control_small);
		max-height: 120px;
		padding: 8px 0;
		border: 0;
		background: transparent;
		color: var(--text);
		resize: none;
		field-sizing: content;
	}
	.field:focus-visible {
		box-shadow: none;
	}
	.field::placeholder {
		color: var(--text_3);
	}
	.left {
		align-self: center;
		color: var(--text_3);
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	@keyframes appear {
		from {
			opacity: 0;
			scale: 0.94;
		}
	}
	@keyframes pulse {
		50% {
			opacity: 0.25;
		}
	}
</style>
