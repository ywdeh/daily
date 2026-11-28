<script>
	import '#lib/styles/app.css';
	import { onMount } from 'svelte';
	import Toaster from '#lib/components/Toaster.svelte';
	import { glideWraps } from '#lib/reflow.js';

	let { children } = $props();

	// Anywhere on the site, a row that wraps onto another line (or back) slides to its new height.
	onMount(() => glideWraps(document.body));
</script>

{@render children()}
<Toaster />
