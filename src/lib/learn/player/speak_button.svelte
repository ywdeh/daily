<script>
	import Icon from '#lib/ui/icon.svelte';
	import { speak } from '../speak.js';
	import { t } from '#lib/ui/words.svelte.js';

	let { text, course } = $props();
	let playing = $state(false);

	async function say() {
		playing = true;
		await speak(text, course);
		setTimeout(() => (playing = false), 600);
	}
</script>

<button class="icon_button" class:on={playing} onclick={say} aria-label={t('hear it')} data-tip={t('hear it')} data-key="r"><Icon name="sound" /></button>
