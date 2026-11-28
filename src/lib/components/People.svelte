<script module>
	import { t, plural, ago } from '#lib/i18n.svelte.js';
	import { courseOf } from '#lib/learn/courses/index.js';
	import { moodLabel } from './MoodPicker.svelte';
	import { MOOD_ACCENT } from '#lib/hub.svelte.js';

	/** The colour someone wears: today's mood, or plain grey before they've said. */
	export const tone = (p) => (p.mood ? MOOD_ACCENT[p.mood] : 'none');

	/** One line about someone: when they were here, how their day is, and the language they're learning. */
	export function about(p) {
		const parts = [];
		const course = courseOf(p.course);
		const name = course.t(course.name);
		if (p.active) parts.push(t('here now'));
		else if (p.seen) parts.push(t('seen {ago}', { ago: ago(p.seen) }));
		parts.push(p.mood ? t('feeling {mood} today', { mood: moodLabel(p.mood) }) : t('no mood yet today'));
		if (p.streak >= 2) parts.push(t('{n} {days} of {course} in a row', { n: p.streak, days: plural(p.streak, 'day', 'days'), course: name }));
		else if (p.learnedToday) parts.push(t('learned {course} today', { course: name }));
		else if (p.lesson && p.lessons) parts.push(t('learning: {lesson}', { lesson: course.t(course.lesson[p.lesson]?.title ?? '') }));
		return parts.join(', ');
	}
</script>

<script>
	// The others, quietly: a dot each in the colour of their day, a soft glow while
	// they're here right now. Hover for a line about them.
	import { getHub } from '#lib/hub.svelte.js';

	const hub = getHub();
</script>

{#if hub.people.length}
	<ul class="people" aria-label={t('also here')}>
		{#each hub.people as p (p.name)}
			<li class="person" class:active={p.active} data-accent={tone(p)} data-tip={about(p)}>
				<span class="dot"></span><span class="name">{p.name}</span>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.people {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.person {
		display: inline-flex;
		align-items: center;
		gap: var(--space-2);
		height: var(--control);
		font-size: var(--text-sm);
		/* The name takes their colour too, a little softer than the dot. */
		color: var(--c-accent-name);
		cursor: default;
		transition: color var(--dur-fast) var(--ease-out);
	}
	.person:hover {
		color: var(--c-accent);
	}
	.dot {
		position: relative;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--c-accent);
	}
	/* Here right now: a slow, soft breath around the dot. */
	.active .dot::after {
		content: '';
		position: absolute;
		inset: -4px;
		border-radius: 50%;
		background: var(--c-accent);
		opacity: 0.25;
		animation: breathe 2.8s var(--ease-in-out) infinite;
	}
	@keyframes breathe {
		50% {
			transform: scale(0.5);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.active .dot::after {
			animation: none;
		}
	}
</style>
