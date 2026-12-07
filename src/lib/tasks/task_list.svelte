<script>
	// The day's tasks, quietly at the side: the day, the list, a field to add one.
	// The day opens the map of days.
	import TaskRow from './task_row.svelte';
	import TaskAdd from './task_add.svelte';
	import TaskMap from './task_map.svelte';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { clock } from '#lib/state/clock.svelte.js';
	import { add_days, days_between, long_date } from '#lib/state/dates.js';
	import { tasks_for, open_count, add_task, toggle_task, rename_task, set_daily, remove_task } from './tasks.js';
	import { feed_wisp } from '#lib/wisp/feed.js';
	import { sounds } from '#lib/ui/sounds.js';
	import { toast } from '#lib/ui/toasts.svelte.js';
	import { glide_height } from '#lib/ui/reflow.js';
	import { t } from '#lib/ui/words.svelte.js';

	const app = get_app();
	let offset = $state(0);
	let map_open = $state(false);
	const day = $derived(add_days(clock.today, offset));
	const entries = $derived(tasks_for(app.data, day));

	function toggle(task, element) {
		const now_done = toggle_task(app.data, task.id, day);
		const all_done = now_done && open_count(app.data, day) === 0;
		(all_done ? sounds.all_done : now_done ? sounds.tick : sounds.untick)();
		if (now_done && day === clock.today) feed_wisp(app, 'task', `task:${task.id}`, element);
	}

	function remove(task) {
		const restore = remove_task(app.data, task.id);
		toast(t('task deleted'), { action: { label: t('undo'), run: restore } });
	}
</script>

<section class="tasks" aria-label={t('tasks')} use:glide_height>
	<button class="button day" class:away={offset !== 0} onclick={() => (map_open = true)} data-tip={t('map of days')}>
		{offset === 0 ? t('today') : long_date(day)}
	</button>

	<ul class="list">
		{#each entries as { task, done } (task.id)}
			<TaskRow
				{task}
				{done}
				is_today={day === clock.today}
				on_toggle={(element) => toggle(task, element)}
				on_rename={(title) => rename_task(app.data, task.id, title)}
				on_daily={() => set_daily(app.data, task.id, !task.daily, day)}
				on_remove={() => remove(task)}
			/>
		{/each}
	</ul>
	<TaskAdd on_add={(title) => add_task(app.data, title, day)} />
</section>

{#if map_open}
	<TaskMap
		selected={day}
		on_pick={(picked) => {
			offset = days_between(clock.today, picked);
			map_open = false;
		}}
		on_close={() => (map_open = false)}
	/>
{/if}

<style>
	/* Its word starts on the same line as the marks under it. */
	.day {
		margin-bottom: var(--space_3);
		padding: 0 var(--space_4);
	}
	.day.away {
		color: var(--accent);
	}
	/* Rows, the day and the field all share one outer edge; inside, the marks and the + share
	   one line, and the titles and what you type another. */
	.list {
		margin-bottom: var(--space_3);
	}
</style>
