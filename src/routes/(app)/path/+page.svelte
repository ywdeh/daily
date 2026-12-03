<script>
	import CourseSwitch from '#lib/learn/course_switch.svelte';
	import CoursePath from '#lib/learn/course_path.svelte';
	import RangeMap from '#lib/learn/range_map.svelte';
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { course_by_id } from '#lib/learn/courses/index.js';
	import { t } from '#lib/ui/words.svelte.js';

	const app = get_app();
	const range = $derived(course_by_id[app.data.learning.course].range);
</script>

<svelte:head><title>{t('path')}</title></svelte:head>

<CourseSwitch />
<div class="spacer"></div>
{#if range}<RangeMap />{:else}<CoursePath />{/if}

<style>
	.spacer {
		height: var(--space_12);
	}
</style>
