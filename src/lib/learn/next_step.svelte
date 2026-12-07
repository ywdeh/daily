<script>
	// What's next in the course, big: its unit, its title, and the way in.
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { clock } from '#lib/state/clock.svelte.js';
	import { open_path_step, open_practice } from './session.svelte.js';
	import { current_course } from './current_course.svelte.js';
	import UnitSteps from './unit_steps.svelte';
	import { t } from '#lib/ui/words.svelte.js';

	const app = get_app();
	const here = current_course(app);

	const unit = $derived(here.step ? here.course.unit_by_id[here.step.unit] : null);
	const title = $derived(!here.step ? '' : here.step.kind === 'lesson' ? here.course.lesson_by_id[here.step.id].title : t('checkpoint'));
	const can_practise = $derived(Object.keys(here.progress.items).length >= 4);

	const start = () => open_path_step(app.data, here.course, here.index, clock.today);
	const practise = () => open_practice(app.data, here.course, clock.today);
</script>

<section class="next">
	{#if here.step && unit}
		<p class="kicker"><span class="level">{unit.level.toLowerCase()}</span>{unit.title}<span class="percent">{t('{percent}% completed', { percent: here.percent })}</span></p>
		<h1 class="headline">{title}</h1>
		<UnitSteps course={here.course} progress={here.progress} {unit} index={here.index} />
		<div class="actions">
			<button class="button primary" onclick={start} data-wisp-target={here.progress.days[clock.today] ? undefined : ''}>{here.lessons_done ? t('continue') : t('start')}</button>
			{#if can_practise}
				<button class="button" onclick={practise} data-tip={t('review')}>
					{t('practice')}{#if here.due}<span class="count">{here.due}</span>{/if}
				</button>
			{/if}
		</div>
	{:else}
		<h1 class="headline">{t('all done, for now')}</h1>
		<div class="actions">
			<button class="button primary" onclick={practise}>{t('practice')}</button>
		</div>
	{/if}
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
	/* The level, just part of the line: the same grey, a touch heavier, nothing around it. */
	.level {
		font-weight: 550;
	}
	/* How far through the course, last on the line and a step quieter. */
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
		text-wrap: balance;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space_3);
		margin-top: var(--space_10);
	}
</style>
