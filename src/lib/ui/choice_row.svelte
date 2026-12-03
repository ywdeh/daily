<script>
	// One setting: its name, and a few choices in a pill with a sliding highlight.
	import { glide } from './glide.js';

	let { label, options, value, on_choose } = $props();
</script>

<div class="row">
	<span class="label">{label}</span>
	<div class="segmented has_glide" role="group" aria-label={label} use:glide={'[aria-pressed="true"]'}>
		{#each options as option}
			<button aria-pressed={value === option.value} onclick={() => on_choose(option.value)}>{option.label}</button>
		{/each}
	</div>
</div>

<style>
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space_4);
		min-height: var(--row);
	}
	.label {
		color: var(--text_2);
	}
</style>
