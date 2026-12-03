<script>
	// Home: learning in front, the day's tasks quietly beside it.
	import CourseSwitch from '#lib/learn/course_switch.svelte';
	import NextStep from '#lib/learn/next_step.svelte';
	import RangeHome from '#lib/learn/range_home.svelte';
	import TaskList from '#lib/tasks/task_list.svelte';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { course_by_id } from '#lib/learn/courses/index.js';

	const app = get_app();
	const range = $derived(course_by_id[app.data.learning.course].range);
</script>

<svelte:head><title>daily</title></svelte:head>

<div class="home">
	<div class="learning">
		<CourseSwitch />
		<div class="spacer"></div>
		{#if range}<RangeHome />{:else}<NextStep />{/if}
	</div>
	<aside class="side">
		<TaskList />
	</aside>
</div>

<style>
	.home {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 280px;
		gap: var(--space_16);
		align-items: start;
	}
	.spacer {
		height: var(--space_16);
	}
	.side {
		padding-top: var(--space_1);
	}
	@media (max-width: 820px) {
		.home {
			grid-template-columns: 1fr;
			gap: var(--space_12);
		}
		.spacer {
			height: var(--space_8);
		}
	}
</style>
