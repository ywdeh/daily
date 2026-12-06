<script>
	/** A few icons on a 24px grid: line ones, and a couple of solid ones for the dock. */
	let { name, size = 22 } = $props();

	const paths = {
		close: '<path d="M6 6l12 12M18 6 6 18"/>',
		left: '<path d="m15 6-6 6 6 6"/>',
		right: '<path d="m9 6 6 6-6 6"/>',
		down: '<path d="m6 9 6 6 6-6"/>',
		check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
		sound: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
		repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
		plus: '<path d="M12 5v14M5 12h14"/>'
	};
	// Solid: filled shapes with their holes cut out (the gear's middle, the wisp's eyes); a
	// thin stroke of the same colour rounds the gear's corners off.
	const solid = {
		settings:
			'<path stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" d="M19.23 10.44L22.11 10.64L22.11 13.36L19.23 13.56L18.22 16.01L20.11 18.19L18.19 20.11L16.01 18.22L13.56 19.23L13.36 22.11L10.64 22.11L10.44 19.23L7.99 18.22L5.81 20.11L3.89 18.19L5.78 16.01L4.77 13.56L1.89 13.36L1.89 10.64L4.77 10.44L5.78 7.99L3.89 5.81L5.81 3.89L7.99 5.78L10.44 4.77L10.64 1.89L13.36 1.89L13.56 4.77L16.01 5.78L18.19 3.89L20.11 5.81L18.22 7.99ZM12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8Z"/>',
		// The wisp: a round glow with two eyes.
		talk: '<path d="M12 2.6a9.4 9.4 0 1 0 0 18.8a9.4 9.4 0 1 0 0-18.8ZM9 8.9a1.7 2.5 0 1 0 0 5a1.7 2.5 0 1 0 0-5ZM15 8.9a1.7 2.5 0 1 0 0 5a1.7 2.5 0 1 0 0-5Z"/>'
	};
</script>

{#if solid[name]}
	<svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" fill-rule="evenodd" aria-hidden="true">
		{@html solid[name]}
	</svg>
{:else}
	<svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		{@html paths[name]}
	</svg>
{/if}
