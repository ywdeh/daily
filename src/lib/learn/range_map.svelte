<script>
	// A range laid out: every topic by level, how much of it you've met, and a way into
	// practising just that one.
	import { get_app } from '#lib/state/app_state.svelte.js';
	import { clock } from '#lib/state/clock.svelte.js';
	import { open_range } from './session.svelte.js';
	import { current_course } from './current_course.svelte.js';
	import Icon from '#lib/ui/icon.svelte';

	const app = get_app();
	const here = current_course(app);

	const topics = $derived(
		here.course.units.map((unit) => {
			const met = unit.items.filter((i) => here.progress.items[i.id]).length;
			return { unit, met, total: unit.items.length };
		})
	);
</script>

<div class="map">
	{#each topics as { unit, met, total }, u (unit.id)}
		{#if u === 0 || here.course.units[u - 1].level !== unit.level}
			<h2 class="level">{unit.level.toLowerCase()}</h2>
		{/if}
		<button class="topic" class:all={met === total} onclick={() => open_range(app.data, here.course, [unit.id], unit.title, clock.today)}>
			<span class="mark">{#if met === total}<Icon name="check" size={16} />{/if}</span>
			<span class="name">{unit.title}</span>
			<span class="met">{met}/{total}</span>
		</button>
	{/each}
</div>

<style>
	.map {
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
	.topic {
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
		transition: background-color var(--fast) var(--ease);
	}
	.topic:hover {
		background: var(--surface_hover);
	}
	.topic:active .mark {
		transform: var(--press_small);
	}
	.name {
		flex: 1;
	}
	.met {
		color: var(--text_3);
		font-variant-numeric: tabular-nums;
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
	.all .mark {
		background: var(--accent);
	}
	.all .name {
		color: var(--accent_done);
	}
</style>
