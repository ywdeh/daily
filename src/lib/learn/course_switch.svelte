<script>
	// The courses in a pill, the open one highlighted; 1, 2, 3 pick them (see the layout).
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { glide } from '#lib/ui/glide.js';
	import { course_list } from './courses/index.js';
	import { progress_of, percent_done } from './progress.js';
	import { t } from '#lib/ui/words.svelte.js';

	const app = get_app();
	// Each one's name and how far through it you are.
	const tip = (course) => `${t(course.name)}, ${t('{percent}% completed', { percent: percent_done(course, progress_of(app.data, course.id)) })}`;
</script>

<div class="segmented has_glide" role="group" aria-label={t('courses')} use:glide={'[aria-pressed="true"]'}>
	{#each course_list as course, i (course.id)}
		<button data-tip={tip(course)} data-key={i + 1} aria-pressed={app.data.learning.course === course.id} onclick={() => (app.data.learning.course = course.id)}>{t(course.name)}</button>
	{/each}
</div>
