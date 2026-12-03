<script>
	// The unit you're in as a row of dots: done, here, ahead. Point at one for its name.
	import { step_state } from './progress.js';
	import { t } from '#lib/ui/words.svelte.js';

	let { course, progress, unit, index } = $props();
	const steps = $derived(course.path.map((step, i) => ({ step, i })).filter(({ step }) => step.unit === unit.id));
</script>

<ol class="dots" aria-label={t('this unit')}>
	{#each steps as { step, i } (i)}
		<li
			class="dot {step_state(course, progress, i)}"
			class:checkpoint={step.kind === 'checkpoint'}
			data-tip={step.kind === 'lesson' ? course.lesson_by_id[step.id].title : t('checkpoint')}
			aria-current={i === index ? 'step' : undefined}
		></li>
	{/each}
</ol>

<style>
	.dots {
		display: flex;
		align-items: center;
		gap: var(--space_3);
		margin-top: var(--space_6);
	}
	.dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--line);
		transition: background-color var(--base) var(--ease), box-shadow var(--base) var(--ease);
	}
	.dot.checkpoint {
		border-radius: 3px;
		transform: rotate(45deg);
	}
	.dot.done {
		background: color-mix(in srgb, var(--accent) 60%, var(--background));
	}
	.dot.current {
		background: var(--accent);
		box-shadow: 0 0 0 5px var(--accent_soft);
	}
</style>
