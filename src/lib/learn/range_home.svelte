<script>
	// A range on the home page (no path to follow): one button to freshen up across all of
	// it, and one per level, each saying how much you've met and what's due.
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { clock } from '#lib/state/clock.svelte.js';
	import { open_range } from './session.svelte.js';
	import { current_course } from './current_course.svelte.js';
	import { due_items } from './progress.js';
	import { t } from '#lib/ui/words.svelte.js';

	const app = get_app();
	const here = current_course(app);

	const levels = $derived(
		[...new Set(here.course.units.map((u) => u.level))].map((level) => {
			const units = here.course.units.filter((u) => u.level === level);
			const items = units.flatMap((u) => u.items);
			const ids = new Set(items.map((i) => i.id));
			return {
				level,
				units: units.map((u) => u.id),
				met: items.filter((i) => here.progress.items[i.id]).length,
				total: items.length,
				due: due_items(here.course, here.progress, clock.today).filter((i) => ids.has(i.id)).length
			};
		})
	);
	const met = $derived(levels.reduce((n, l) => n + l.met, 0));
	const total = $derived(levels.reduce((n, l) => n + l.total, 0));

	const all = () => open_range(app.data, here.course, here.course.units.map((u) => u.id), t('freshen up'), clock.today);
	const level = (l) => open_range(app.data, here.course, l.units, l.level.toLowerCase(), clock.today);
</script>

<section class="range">
	<p class="kicker"><span class="span">{t('{from} to {to}', { from: levels[0]?.level.toLowerCase() ?? '', to: levels.at(-1)?.level.toLowerCase() ?? '' })}</span>{t('{met} of {total} met', { met, total })}<span class="percent">{t('{percent}% completed', { percent: here.percent })}</span></p>
	<h1 class="headline">{t('keep it fresh')}</h1>
	<div class="actions">
		<button class="button primary" onclick={all} data-wisp-target={here.progress.days[clock.today] ? undefined : ''}>
			{t('freshen up')}{#if here.due}<span class="count">{here.due}</span>{/if}
		</button>
		{#each levels as l (l.level)}
			<button class="button" onclick={() => level(l)} data-tip={t('{met} of {total} met', l)}>
				{l.level.toLowerCase()}{#if l.due}<span class="count">{l.due}</span>{/if}
			</button>
		{/each}
	</div>
</section>

<style>
	.kicker {
		display: flex;
		align-items: baseline;
		gap: var(--space_2);
		font-size: var(--text_large);
		letter-spacing: var(--tracking_large);
		color: var(--text_2);
	}
	.span {
		font-weight: 550;
	}
	/* How far through the range, last on the line and a step quieter. */
	.percent {
		color: var(--text_3);
		font-variant-numeric: tabular-nums;
	}
	.headline {
		margin-top: var(--space_2);
		margin-left: var(--optical_edge);
		font-size: var(--text_huge);
		font-weight: 600;
		letter-spacing: var(--tracking_huge);
		line-height: 1.1;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space_3);
		margin-top: var(--space_10);
	}
</style>
