<script module>
	import { t, plural, ago } from '#lib/i18n.svelte.js';
	import { LESSON } from '#lib/learn/course.js';
	import { moodLabel } from './MoodPicker.svelte';
	import { MOOD_ACCENT } from '#lib/hub.svelte.js';

	/** The colour someone wears: today's mood, or plain grey before they've said. */
	export const tone = (p) => (p.mood ? MOOD_ACCENT[p.mood] : 'none');

	/** One line about someone: when they were here, how their day is, and their Serbian. */
	export function about(p) {
		const parts = [];
		if (p.active) parts.push(t('Here now'));
		else if (p.seen) parts.push(t('Seen {ago}', { ago: ago(p.seen) }));
		parts.push(p.mood ? t('Feeling {mood} today', { mood: moodLabel(p.mood).toLowerCase() }) : t('No mood yet today'));
		if (p.streak >= 2) parts.push(t('{n} {days} of Serbian in a row', { n: p.streak, days: plural(p.streak, 'day', 'days') }));
		else if (p.learnedToday) parts.push(t('Learned Serbian today'));
		else if (p.lesson && p.lessons) parts.push(t('Learning: {lesson}', { lesson: t(LESSON[p.lesson]?.title ?? '') }));
		// One sentence: only its first part starts with a capital.
		return parts.map((s, i) => (i ? s[0].toLowerCase() + s.slice(1) : s)).join(', ');
	}
</script>

<script>
	// The others, quietly: a dot each in the colour of their day, a soft glow while
	// they're here right now. Hover for a line about them.
	import { getHub } from '#lib/hub.svelte.js';

	const hub = getHub();
</script>

{#if hub.people.length}
	<ul class="people" aria-label={t('Also here')}>
		{#each hub.people as p (p.name)}
			<li class="person" class:active={p.active} data-accent={tone(p)} data-tip={about(p)}>
				<span class="dot"></span><span class="name keep">{p.name}</span>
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
		color: color-mix(in srgb, var(--c-accent) 75%, var(--c-text-3));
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
