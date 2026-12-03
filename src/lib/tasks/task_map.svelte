<script>
	// Half a year of tasks at a glance, over the page: one cell per day, filled by how much
	// of it got done. Point at a day to read it, press it to open it; arrows go further back.
	import Icon from '#lib/ui/icon.svelte';
	import { portal } from '#lib/ui/portal.js';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { clock } from '#lib/state/clock.svelte.js';
	import { add_days, weekday, short_date, short_month, from_key } from '#lib/state/dates.js';
	import { t, count } from '#lib/ui/words.svelte.js';
	import { day_score, first_day } from './tasks.js';

	let { selected, on_pick, on_close } = $props();
	const app = get_app();
	const weeks = 26;

	let page = $state(0);
	/** @type {string | null} */
	let pointed = $state(null);

	// The last column holds this week; each page goes `weeks` further back.
	const start = $derived(add_days(clock.today, -weekday(clock.today) - (weeks - 1 + page * weeks) * 7));
	const end = $derived(add_days(start, weeks * 7 - 1));
	const first = $derived(first_day(app.data));
	const has_older = $derived(first !== null && first < start);

	function level_of({ done, total }) {
		if (!total) return -1;
		if (done === total) return 3;
		if (done === 0) return 0;
		return done / total >= 0.5 ? 2 : 1;
	}

	const columns = $derived(
		Array.from({ length: weeks }, (_, w) => {
			const monday = add_days(start, w * 7);
			const days = Array.from({ length: 7 }, (_, d) => {
				const day = add_days(monday, d);
				const future = day > clock.today;
				const score = future ? { done: 0, total: 0 } : day_score(app.data, day);
				return { day, future, ...score, level: level_of(score) };
			});
			// A month is named over the week it starts in.
			const named = days.some((entry) => from_key(entry.day).getDate() === 1) || (w === 0 && from_key(days[6].day).getDate() < 18);
			const month = short_month(days[6].day);
			return { days, month: named ? month : '' };
		})
	);

	const totals = $derived(
		columns.flatMap((column) => column.days).reduce((sum, entry) => ({ done: sum.done + entry.done, total: sum.total + entry.total }), { done: 0, total: 0 })
	);
	const days_kept = $derived(columns.flatMap((column) => column.days).filter((entry) => entry.total && entry.done === entry.total).length);
	const pointed_score = $derived(pointed ? day_score(app.data, pointed) : null);

	function on_key(event) {
		if (event.key === 'Escape') on_close();
		else return;
		event.preventDefault();
		event.stopPropagation();
	}
	const focus = (node) => node.focus({ preventScroll: true });
</script>

<svelte:window onkeydowncapture={on_key} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" use:portal onclick={(event) => event.target === event.currentTarget && on_close()}>
	<div class="sheet" role="dialog" aria-modal="true" aria-label={t('tasks by day')} tabindex="-1" use:focus>
		<header class="head">
			<p class="read" aria-live="polite">
				{#if pointed && pointed_score}
					<strong>{short_date(pointed)}</strong>
					{pointed_score.total ? t('{done} of {total} done', pointed_score) : t('nothing planned')}
				{:else}
					<strong>{short_date(start)} – {short_date(end > clock.today ? clock.today : end)}</strong>
					{t('{done} of {total} done', totals)}, {count(days_kept, ['full day', 'full days'], ['полный день', 'полных дня', 'полных дней'])}
				{/if}
			</p>
			<div class="pages">
				<button class="icon_button" disabled={!has_older} onclick={() => page++} aria-label={t('earlier')} data-tip={t('earlier')}><Icon name="left" /></button>
				<button class="icon_button" disabled={page === 0} onclick={() => page--} aria-label={t('later')} data-tip={t('later')}><Icon name="right" /></button>
			</div>
		</header>

		<div class="grid" style:--weeks={weeks} role="group" aria-label={t('days')} onpointerleave={() => (pointed = null)}>
			{#each columns as column, w}
				<span class="month" class:end={w >= weeks - 2} style:grid-column={w + 1} aria-hidden="true">{column.month}</span>
			{/each}
			{#each columns as column, w}
				{#each column.days as entry, d (entry.day)}
					<button
						class="cell level_{entry.level}"
						style:grid-area="{d + 2} / {w + 1}"
						class:future={entry.future}
						class:today={entry.day === clock.today}
						aria-pressed={entry.day === selected}
						disabled={entry.future}
						aria-label="{short_date(entry.day)}: {t('{done} of {total}', entry)}"
						onpointerenter={() => (pointed = entry.future ? null : entry.day)}
						onfocus={() => (pointed = entry.day)}
						onclick={() => on_pick(entry.day)}
					></button>
				{/each}
			{/each}
		</div>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: grid;
		place-items: center;
		padding: var(--space_6);
		background: color-mix(in srgb, var(--background) 60%, transparent);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
		animation: fade var(--base) var(--ease) both;
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	.sheet {
		width: min(860px, 100%);
		padding: var(--space_6) var(--space_8) var(--space_8);
		border-radius: var(--radius_large);
		background: var(--surface);
		box-shadow: var(--shadow);
		animation: rise var(--base) var(--ease) both;
	}
	.sheet:focus-visible {
		box-shadow: var(--shadow);
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(10px) scale(0.98);
		}
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space_4);
		margin-bottom: var(--space_5);
	}
	.read {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--space_3);
		font-size: var(--text_large);
		color: var(--text_2);
		font-variant-numeric: tabular-nums;
	}
	.read strong {
		color: var(--text);
		font-weight: 600;
	}
	.pages {
		display: flex;
		gap: var(--space_1);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
		grid-template-rows: auto repeat(7, auto);
		gap: 4px;
	}
	.month {
		grid-row: 1;
		height: 22px;
		font-size: var(--text_small);
		color: var(--text_3);
		white-space: nowrap;
	}
	.month.end {
		justify-self: end;
	}
	.cell {
		aspect-ratio: 1;
		border-radius: 6px;
		background: color-mix(in srgb, var(--text) 6%, transparent);
		transition: transform var(--fast) var(--ease), box-shadow var(--fast) var(--ease);
	}
	.cell:hover:not(:disabled) {
		transform: scale(1.2);
	}
	.level_0 {
		background: color-mix(in srgb, var(--text) 13%, transparent);
	}
	.level_1 {
		background: color-mix(in srgb, var(--accent) 30%, transparent);
	}
	.level_2 {
		background: color-mix(in srgb, var(--accent) 58%, transparent);
	}
	.level_3 {
		background: var(--accent);
	}
	.future {
		background: none;
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 7%, transparent);
	}
	.today {
		box-shadow: 0 0 0 2px var(--text_2);
	}
	.cell[aria-pressed='true'] {
		box-shadow: 0 0 0 2px var(--text);
	}
	@media (max-width: 640px) {
		.sheet {
			padding: var(--space_5);
		}
		.grid {
			gap: 2px;
		}
		.month {
			font-size: var(--text_tiny);
		}
	}
</style>
