<script>
	// What the wisp says, in a little bubble beside it that follows it about, with a field
	// under it to say something back. Only there while you're talking with it.
	import { tick } from 'svelte';
	import Icon from '#lib/ui/icon.svelte';
	import { tutor } from '#lib/tutor/tutor.svelte.js';
	import { sounds } from '#lib/ui/sounds.js';
	import { t } from '#lib/ui/words.svelte.js';
	import { fade, slide } from 'svelte/transition';
	import { lay_out } from './layout.js';

	const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

	// It shows once the wisp is there (it pops over first, from far off); if the wisp
	// can't come (not shown, or held up), soon anyway.
	let ready = $state(false);
	// No scrollbar: where there's more above or below, the words fade out at that edge instead.
	let more_above = $state(false);
	let more_below = $state(false);
	function see_edges() {
		if (!words) return;
		more_above = words.scrollTop > 2;
		more_below = words.scrollHeight - words.scrollTop - words.clientHeight > 2;
	}
	// Words come in, answers unfold: the edges are seen again as the flow changes size.
	function watch_size(node) {
		const watch = new ResizeObserver(see_edges);
		watch.observe(node);
		return () => watch.disconnect();
	}
	$effect(() => {
		if (!tutor.open) return void (ready = false);
		if (tutor.arrived) return void (ready = true);
		const timer = setTimeout(() => (ready = true), 1500);
		return () => clearTimeout(timer);
	});
	const messages = $derived(tutor.messages);
	// The whole talk, in one scroll, by exchange (what you said, what it said back): the
	// latest in full, each one before it folded to just what you said, a press opening it.
	const exchanges = $derived.by(() => {
		/** @type {{ key: number, ask: import('#lib/tutor/tutor.svelte.js').Message | null, answers: import('#lib/tutor/tutor.svelte.js').Message[] }[]} */
		const list = [];
		messages.forEach((message, i) => {
			if (message.role === 'user' || !list.length) list.push({ key: i, ask: message.role === 'user' ? message : null, answers: [] });
			if (message.role === 'assistant' && message.content) list[list.length - 1].answers.push(message);
		});
		return list;
	});
	const latest = $derived(exchanges.at(-1));
	const history = $derived(exchanges.slice(0, -1).filter((exchange) => exchange.ask));
	/** @type {Record<number, boolean>} which earlier exchanges are open */
	let unfolded = $state({});
	$effect(() => {
		if (!tutor.open) unfolded = {};
	});
	const reply = $derived(messages.at(-1)?.role === 'assistant' ? messages.at(-1)?.content ?? '' : '');
	$effect(() => {
		if (ready) tick().then(() => words?.scrollTo({ top: words.scrollHeight }));
	});
	const problems = {
		resting: 'my light went fuzzy, try me again in a bit',
		talked_out: 'all glowed out for today, see you tomorrow'
	};
	// While it thinks: a few twinkles, and now and then a word of what it's up to.
	const musings = ['hmm, let me think', 'gathering sparkles', 'asking the stars', 'humming a little', 'turning it over'];
	let musing = $state(0);
	$effect(() => {
		if (!tutor.busy) return;
		musing = Math.floor(Math.random() * musings.length);
		const timer = setInterval(() => (musing = (musing + 1) % musings.length), 1800);
		return () => clearInterval(timer);
	});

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
		/** @type {number | null} */
		let placed_top = null;
		let left_side = false;
		let frame = 0;
		// Placed at once (not a frame late, in the corner), then every frame after.
		(function follow() {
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
			// What's really in view: on a phone the keyboard takes the bottom of the screen.
			const view = visualViewport;
			const view_top = view ? view.offsetTop : 0;
			const view_bottom = view ? view.offsetTop + view.height : innerHeight;
			const wisp = tutor.where;
			// Narrow (a phone): no room beside it, so the bubble spans the screen, over or
			// under the wisp, its tail pointing up or down at it.
			if (innerWidth < 600) {
				const dock = document.querySelector('nav.dock')?.getBoundingClientRect();
				const floor = Math.min(view_bottom - 12, dock && dock.top < view_bottom ? dock.top - 16 : Infinity);
				const room_above = y - 36 - view_top;
				const room_below = floor - (y + 36);
				if (placed_top === null || catching_up) left_side = room_above >= Math.min(height, room_below);
				const above = left_side;
				const top = Math.min(floor - height, Math.max(view_top + 12, above ? y - 36 - height : y + 36));
				bubble.style.translate = `12px ${top.toFixed(1)}px`;
				// Covering the wisp (no room either way): no tail.
				bubble.dataset.side = wisp.y > top - 4 && wisp.y < top + height + 4 ? 'none' : wisp.y < top ? 'below' : 'above';
				bubble.style.setProperty('--tail', `${Math.min(width - 36, Math.max(36, wisp.x - 12)).toFixed(1)}px`);
				placed_top = top;
				return;
			}
			const on_screen = (value) => Math.min(innerWidth - width - 12, Math.max(12, value));
			// Where it sits comes from where the wisp settled (`anchor`), never from where it
			// is this moment, so it holds still while the wisp bobs and breathes beside it; only
			// the tail follows that. Side and top are chosen when it opens and when it follows
			// the wisp somewhere; growing (a reply coming in), its top stays put, and it moves
			// up only as far as it must to stay on screen.
			const clear = 44;
			if (placed_top === null || catching_up) {
				left_side = x > innerWidth / 2;
				// Level with the wisp: it sits beside the middle, not up in a corner. Reckoned
				// for a fair-sized talk, so a reply coming in doesn't push it about much.
				placed_top = y - Math.max(height, 360) / 2;
			}
			let side = left_side;
			let left = on_screen(side ? x - clear - width : x + clear);
			if (x + clear > left && x - clear < left + width) {
				// Squeezed against the edge: the other side then.
				side = !side;
				left = on_screen(side ? x - clear - width : x + clear);
			}
			// Never down onto the dock (a good gap over it), nor off the bottom.
			const dock = document.querySelector('nav.dock')?.getBoundingClientRect();
			const over_dock = dock && left < dock.right && left + width > dock.left;
			const floor = over_dock ? Math.min(view_bottom - 16, dock.top - 24) : view_bottom - 16;
			const lowest = floor - height;
			const top = Math.min(lowest, Math.max(view_top + 16, placed_top));
			bubble.style.translate = `${left.toFixed(1)}px ${top.toFixed(1)}px`;
			bubble.dataset.side = side ? 'left' : 'right';
			// Its tail points at the wisp: level with it, its whole base (14px either way) kept
			// on the straight side, clear of the rounded corners (22px).
			const clear_of_corners = 22 + 14;
			bubble.style.setProperty('--tail', `${Math.min(height - clear_of_corners, Math.max(clear_of_corners, wisp.y - top)).toFixed(1)}px`);
		})();
		return () => cancelAnimationFrame(frame);
	});
	// Open: you're put in the field, if you came to talk (not when it came to answer
	// something you asked elsewhere, nor on a touch screen, where that pops up the keyboard).
	// Closed: you're back where you were, if you were in it.
	$effect(() => {
		if (!ready) return;
		const back_to = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
		if (tutor.typing && !matchMedia('(pointer: coarse)').matches) tick().then(() => field?.focus({ preventScroll: true }));
		return () => {
			const here = document.activeElement;
			if (back_to?.isConnected && (!here || here === document.body || bubble?.contains(here))) back_to.focus({ preventScroll: true });
		};
	});

	// A press anywhere else sends it off, like any popover (what you typed stays for next
	// time). Not the things that open it (they toggle it themselves), nor the wisp itself.
	$effect(() => {
		if (!tutor.open) return;
		/** @param {PointerEvent} event */
		const outside = (event) => {
			const target = event.target instanceof Element ? event.target : null;
			if (!target || bubble?.contains(target) || target.closest('[data-wisp-opener]')) return;
			if (Math.hypot(event.clientX - tutor.where.x, event.clientY - tutor.where.y) < 30) return;
			tutor.end();
		};
		// Not the very press that opened it.
		const timer = setTimeout(() => addEventListener('pointerdown', outside, true));
		return () => {
			clearTimeout(timer);
			removeEventListener('pointerdown', outside, true);
		};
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
		if (!(await tutor.ask(text))) draft ||= text;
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

{#snippet say(/** @type {{ text: string, bold: boolean }[]} */ runs)}
	{#each runs as run, r (r)}{#if run.bold}<strong>{run.text}</strong>{:else}{run.text}{/if}{/each}
{/snippet}

<!-- What it thought to itself, keeping something about you: quieter, off to one side of what it said. -->
{#snippet thought(/** @type {string | undefined} */ text)}
	{#if text}<p class="thought" in:fade={{ duration: calm ? 0 : 400, delay: calm ? 0 : 250 }}><span class="glint" aria-hidden="true"></span>{text}</p>{/if}
{/snippet}

{#snippet says(/** @type {string} */ content)}
	<div class="says copy">
		{#each lay_out(content) as block, b (b)}
			{#if block.kind === 'p'}
				<p>
					{#each block.lines as line, l (l)}{#if l}<br />{/if}{@render say(line)}{/each}
				</p>
			{:else if block.kind === 'ul'}
				<ul>{#each block.items as item, l (l)}<li>{@render say(item)}</li>{/each}</ul>
			{:else}
				<ol>{#each block.items as item, l (l)}<li>{@render say(item)}</li>{/each}</ol>
			{/if}
		{/each}
	</div>
{/snippet}

{#if ready}
	<!-- data-side is set as it follows the wisp; written here too so its styles are kept. -->
	<div class="bubble" bind:this={bubble} role="dialog" aria-label={t('talking with the wisp')} data-wisp-talk data-side="left" out:fade={{ duration: calm ? 0 : 140 }}>
		<!-- In the corner, always in reach however far down you've read; the words flow round it. -->
		<button class="icon_button done" type="button" onclick={() => tutor.end()} aria-label={t('done talking')} data-tip={t('done')} data-key="esc"><Icon name="close" size={14} /></button>
		<div class="words" class:more_above class:more_below bind:this={words} onscroll={see_edges} aria-live="polite">
			<div class="flow" {@attach watch_size}>
			{#if !history.length}<span class="room_for_done" aria-hidden="true"></span>{/if}
			{#if history.length}
				<!-- Earlier exchanges, folded to what you said; a press opens what it said back. -->
				<div class="history">
					{#each history as exchange (exchange.key)}
						{@const open = !!unfolded[exchange.key]}
						<div class="past" class:open>
							<button class="past_ask" type="button" aria-expanded={open} onclick={() => (unfolded[exchange.key] = !open)}>
								<span class="chevron"><Icon name="down" size={14} /></span>
								<span class="past_text">{exchange.ask?.shown ?? exchange.ask?.content}</span>
							</button>
							{#if open}
								<div class="past_answers" transition:slide={{ duration: calm ? 0 : 180 }}>
									{#each exchange.answers as answer, a (a)}{@render says(answer.content)}{@render thought(answer.thought)}{/each}
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
			{#if latest}
				{#if latest.ask}<p class="said copy">{latest.ask.shown ?? latest.ask.content}</p>{/if}
				{#each latest.answers as answer, a (a)}{@render says(answer.content)}{@render thought(answer.thought)}{/each}
			{/if}
			{#if tutor.problem}
				<p class="says">{t(problems[tutor.problem])}</p>
			{:else if tutor.busy && !reply}
				<p class="thinking" aria-label={t('thinking')}>
					<span class="twinkles" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
					{#key musing}<span class="musing">{t(musings[musing])}</span>{/key}
				</p>
			{:else if !messages.length}
				<p class="says">{t('um, hi. ask me anything?')}</p>
			{/if}
			</div>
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
			<!-- Only once it's worth knowing. -->
			{#if tutor.left !== null && tutor.left <= 20}<span class="left" data-tip={t('questions left today')}>{t('{left} left', { left: tutor.left })}</span>{/if}
		</form>
	</div>
{/if}

<style>
	.bubble {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 41;
		width: min(340px, calc(100vw - 24px));
		display: flex;
		flex-direction: column;
		gap: var(--space_2);
		padding: var(--space_2);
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
	/* On a phone, over or under the wisp: the same tail turned to point down or up, its
	   base on the bubble's edge, level with the wisp across. */
	.bubble:global([data-side='above'])::before,
	.bubble:global([data-side='above'])::after,
	.bubble:global([data-side='below'])::before,
	.bubble:global([data-side='below'])::after {
		left: calc(var(--tail, 40px) - 9px);
	}
	.bubble:global([data-side='above'])::before,
	.bubble:global([data-side='above'])::after {
		top: calc(100% - 5px);
		rotate: 90deg;
	}
	.bubble:global([data-side='below'])::before,
	.bubble:global([data-side='below'])::after {
		top: -23px;
		rotate: -90deg;
	}
	.bubble:global([data-side='none'])::before,
	.bubble:global([data-side='none'])::after {
		display: none;
	}
	@media (max-width: 599px) {
		.bubble {
			width: calc(100vw - 24px);
		}
		/* Room left for the wisp beside it, over or under. */
		.bubble .words {
			max-height: min(420px, 100dvh - 320px);
		}
	}
	.done {
		position: absolute;
		top: 8px;
		right: 8px;
		z-index: 1;
		width: 28px;
		height: 28px;
		color: var(--text_3);
	}
	.done:hover {
		color: var(--text);
	}
	.words {
		/* Room for the latest exchange; earlier ones are a scroll up. */
		max-height: min(420px, 100dvh - 240px);
		overscroll-behavior: contain;
		overflow: hidden auto;
		/* The first line sits level with the ✕, the bubble's edge the same all round. */
		padding: 3px var(--space_3) var(--space_1);
		/* No scrollbar: the edges fade where there's more to read instead. */
		scrollbar-width: none;
		--above: 0px;
		--below: 0px;
		mask-image: linear-gradient(to bottom, transparent, #000 var(--above), #000 calc(100% - var(--below)), transparent);
	}
	.words::-webkit-scrollbar {
		display: none;
	}
	.words.more_above {
		--above: 28px;
	}
	.words.more_below {
		--below: 28px;
	}
	/* The ✕'s corner, kept clear on the first line. */
	.room_for_done {
		float: right;
		width: 22px;
		height: 18px;
	}
	/* The latest exchange: what you said, small and quiet, just over what it says. */
	.said {
		margin-bottom: var(--space_1);
		color: var(--text_3);
		font-size: var(--text_small);
		line-height: 1.4;
	}
	.says {
		overflow-wrap: anywhere;
		font-size: 0.9375rem;
		line-height: 1.5;
		text-wrap: pretty;
	}
	/* Its paragraphs and little lists, a breath apart. */
	.says > * + * {
		margin-top: 0.6em;
	}
	.says ul,
	.says ol {
		display: grid;
		gap: 0.25em;
		padding-left: 1.2em;
	}
	.says ul {
		list-style: none;
	}
	.says ul > li {
		position: relative;
	}
	.says ul > li::before {
		content: '';
		position: absolute;
		left: -0.85em;
		top: 0.62em;
		width: 0.3em;
		height: 0.3em;
		border-radius: 50%;
		background: var(--accent, currentColor);
		opacity: 0.8;
	}
	.says ol {
		list-style: decimal;
	}
	.says ol > li::marker {
		color: var(--text_3);
	}
	.says strong {
		font-weight: 650;
		color: var(--text);
	}
	/* Older turns, unfolded: quieter, so the latest still reads first. */
	/* Earlier exchanges, folded: one quiet line each, set off from the latest by a hairline. */
	.history {
		display: grid;
		/* Long questions are cut short with … rather than widening the column. */
		grid-template-columns: minmax(0, 1fr);
		/* Pulled up so the first row sits level with the ✕. */
		margin: -5px calc(-1 * var(--space_2)) var(--space_3);
		padding-bottom: var(--space_2);
		border-bottom: 1px solid color-mix(in srgb, var(--text) 7%, transparent);
	}
	.past_ask {
		width: 100%;
		display: flex;
		align-items: center;
		gap: var(--space_2);
		padding: 5px var(--space_2);
		border-radius: var(--radius_small, 8px);
		color: var(--text_3);
		font-size: var(--text_small);
		text-align: left;
	}
	/* The first one stops short of the ✕ in the corner. */
	.past:first-child .past_ask {
		width: calc(100% - 28px);
	}
	.past_text {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.past.open .past_text {
		white-space: normal;
	}
	.past_ask:hover {
		background: var(--surface_hover);
		color: var(--text_2);
	}
	.past.open .past_ask {
		color: var(--text);
	}
	.chevron {
		display: grid;
		flex: none;
		opacity: 0.7;
		/* ▸ folded, ▾ open. */
		rotate: -90deg;
		transition: rotate var(--base) var(--ease);
	}
	.past.open .chevron {
		rotate: 0deg;
	}
	.past_answers {
		padding: var(--space_1) var(--space_2) var(--space_3);
	}
	/* Thinking: little lights in its colour, twinkling and drifting up, and what it's up to. */
	.thought {
		display: flex;
		align-items: baseline;
		gap: var(--space_2);
		margin-top: var(--space_2);
		color: var(--text_3);
		font-size: var(--text_small);
		font-style: italic;
		line-height: 1.45;
	}
	/* One of its sparks, the same as when it's thinking: this is it, not something it said. */
	.glint {
		flex: none;
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 6px var(--accent);
		transform: translateY(-2px);
	}
	.thinking {
		display: flex;
		align-items: center;
		gap: var(--space_3);
		padding: var(--space_1) 0;
		color: var(--text_3);
		font-size: var(--text_small);
	}
	.twinkles {
		position: relative;
		width: 26px;
		height: 18px;
		flex: none;
	}
	.twinkles span {
		position: absolute;
		bottom: 2px;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 6px var(--accent);
		animation: twinkle 1.6s var(--ease_in_out) infinite;
	}
	.twinkles span:nth-child(1) {
		left: 0;
	}
	.twinkles span:nth-child(2) {
		left: 7px;
		animation-delay: 0.4s;
	}
	.twinkles span:nth-child(3) {
		left: 14px;
		animation-delay: 0.8s;
	}
	.twinkles span:nth-child(4) {
		left: 21px;
		width: 3px;
		height: 3px;
		animation-delay: 1.2s;
	}
	.musing {
		animation: appear var(--base) var(--ease) both;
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
	@keyframes twinkle {
		0% {
			opacity: 0;
			translate: 0 0;
			scale: 0.4;
		}
		40% {
			opacity: 1;
			scale: 1;
		}
		100% {
			opacity: 0;
			translate: 0 -12px;
			scale: 0.5;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.twinkles span {
			animation-name: none;
			opacity: 0.6;
		}
	}
</style>
