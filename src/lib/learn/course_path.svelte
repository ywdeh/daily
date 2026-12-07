<script>
	// The whole course: every unit, its lessons and checkpoint. Done ones can be redone;
	// the next one opens; the rest wait.
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { clock } from '#lib/state/clock.svelte.js';
	import { step_state } from './progress.js';
	import { open_path_step } from './session.svelte.js';
	import { current_course } from './current_course.svelte.js';
	import { onMount } from 'svelte';
	import { people } from '#lib/people/people.svelte.js';
	import Icon from '#lib/ui/icon.svelte';
	import PathWisp from './path_wisp.svelte';
	import { t } from '#lib/ui/words.svelte.js';

	const app = get_app();
	const here = current_course(app);

	onMount(() => people.watch());

	// The others on this course, by the step they're on (the last one once they've finished).
	const others_at = $derived.by(() => {
		/** @type {Map<number, import('#lib/server/people.js').Person[]>} */
		const at = new Map();
		for (const person of people.list) {
			const index = person.at[here.course.id];
			if (index === undefined) continue;
			const step = Math.min(index, here.course.path.length - 1);
			at.set(step, [...(at.get(step) ?? []), person]);
		}
		return at;
	});

	const units = $derived(
		here.course.units.map((unit) => ({
			unit,
			steps: here.course.path.map((step, i) => ({ step, i })).filter(({ step }) => step.unit === unit.id)
		}))
	);
	const name_of = (step) => (step.kind === 'lesson' ? here.course.lesson_by_id[step.id].title : t('checkpoint'));
</script>

<div class="path">
	{#each units as { unit, steps }, u (unit.id)}
		{#if u === 0 || here.course.units[u - 1].level !== unit.level}
			<h2 class="level">{unit.level}</h2>
		{/if}
		<section class="unit">
			<h3 class="unit_title">{unit.title}</h3>
			<ol>
				{#each steps as { step, i } (i)}
					{@const state = step_state(here.course, here.progress, i)}
					<li>
						<button class="step {state}" class:checkpoint={step.kind === 'checkpoint'} disabled={state === 'locked'} onclick={() => open_path_step(app.data, here.course, i, clock.today)}>
							<span class="mark">{#if state === 'done'}<Icon name="check" size={16} />{/if}</span>
							<span class="name">{name_of(step)}</span>
								{#each others_at.get(i) ?? [] as person (person.name)}<PathWisp {person} />{/each}
							{#if state === 'current'}<span class="chip accent">{t('next')}</span>{/if}
						</button>
					</li>
				{/each}
			</ol>
		</section>
	{/each}
</div>

<style>
	.path {
		max-width: 620px;
	}
	.level {
		margin: var(--space_16) 0 var(--space_2) var(--optical_edge);
		font-size: var(--text_big);
		font-weight: 600;
		letter-spacing: var(--tracking_big);
	}
	.level:first-child {
		margin-top: 0;
	}
	.unit {
		margin-top: var(--space_8);
	}
	.unit_title {
		margin-bottom: var(--space_2);
		font-size: var(--text_large);
		font-weight: 600;
		letter-spacing: var(--tracking_large);
		color: var(--text_2);
	}
	.step {
		display: flex;
		align-items: center;
		gap: var(--space_4);
		width: calc(100% + var(--space_8));
		min-height: var(--row);
		margin: 0 calc(var(--space_4) * -1);
		padding: var(--space_2) var(--space_4);
		border-radius: var(--radius);
		font-size: var(--text_large);
		text-align: left;
		transition: background-color var(--fast) var(--ease), color var(--fast) var(--ease);
	}
	.step:hover:not(:disabled) {
		background: var(--surface_hover);
	}
	.step:active:not(:disabled) .mark {
		transform: var(--press_small);
	}
	.step.done .name {
		color: var(--accent_done);
	}
	.step.locked {
		color: var(--text_3);
	}
	/* Just as wide as it is: "next" and the others' wisps sit right after it, by what they're
	   about, not off at the far edge of the column. */
	.name {
		flex: 0 1 auto;
		min-width: 0;
	}
	.mark {
		flex: none;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--text) 13%, transparent);
		color: var(--on_accent);
		transition: transform var(--fast) var(--ease);
	}
	.checkpoint .mark {
		border-radius: 8px;
	}
	.done .mark {
		background: var(--accent);
	}
	.current .mark {
		background: var(--accent_soft);
		box-shadow: inset 0 0 0 2px var(--accent);
	}
	.locked .mark {
		background: color-mix(in srgb, var(--text) 6%, transparent);
	}
</style>
