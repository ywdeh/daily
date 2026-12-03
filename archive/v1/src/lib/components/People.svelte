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
	// The others, quietly: each one's pet as their picture, their name in the colour of
	// their day, a soft glow behind the pet while they're here right now. Hover for a line
	// about them.
	import { getHub, dayAccent } from '#lib/hub.svelte.js';
	import Critter from './PetCritter.svelte';

	/** compact: just their pets, side by side; names and the rest on hover. */
	let { compact = false } = $props();
	const hub = getHub();
</script>

{#if hub.people.length}
	<ul class="people" class:compact aria-label={t('also here')}>
		{#each hub.people as p (p.name)}
			<li class="person" class:active={p.active} data-accent={tone(p)} data-tip={compact ? `${p.name}: ${about(p)}` : about(p)} aria-label={compact ? p.name : undefined}>
				<span class="pfp" data-accent={p.pet?.accent ?? dayAccent(hub.hour)}>
					{#if p.pet}
						<Critter feeling={p.pet.frozen ? 'frozen' : 'happy'} stage={p.pet.stage} size={30} wear={p.pet.wear} still />
					{/if}
				</span>{#if !compact}<span class="name">{p.name}</span>{/if}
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
	.people.compact {
		gap: 0;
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
	/* Their pet, wearing its own colour (not their mood's: that's the name's). */
	.pfp {
		position: relative;
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		margin-right: -2px;
	}
	.pfp :global(.critter) {
		position: relative;
		margin-top: -4px;
	}
	/* Here right now: a slow, soft breath behind the pet. */
	.active .pfp::before {
		content: '';
		position: absolute;
		inset: 3px;
		border-radius: 50%;
		background: var(--c-text);
		opacity: 0.18;
		animation: breathe 2.8s var(--ease-in-out) infinite;
	}
	@keyframes breathe {
		50% {
			transform: scale(0.5);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.active .pfp::before {
			animation: none;
		}
	}
</style>
