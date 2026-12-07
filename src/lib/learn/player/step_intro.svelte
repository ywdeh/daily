<script>
	// Meeting something new: the phrase, what it means, how it sounds, and on you go.
	import SpeakButton from './speak_button.svelte';
	import { t } from '#lib/ui/words.svelte.js';

	let { item, course, on_continue } = $props();
	const focus = (node) => node.focus({ preventScroll: true });
</script>

<p class="cue">{t(item.reading ? 'new letter' : 'new')}</p>
<div class="say">
	<h2 class="phrase copy" lang={course.voice}>{item.text}</h2>
	{#if !item.reading}<SpeakButton text={item.text} {course} />{/if}
</div>
<p class="meaning copy">{item.meaning}</p>
{#if item.example}<p class="example copy" lang={course.voice}>{item.example}</p>{/if}
{#if item.note}<p class="note copy">{item.note}</p>{/if}
<button class="button primary go" use:focus onclick={on_continue}>{t('got it')} <span class="kbd">enter</span></button>

<style>
	.phrase {
		margin-left: var(--optical_edge);
		font-size: var(--text_huge);
		font-weight: 600;
		letter-spacing: var(--tracking_huge);
		line-height: 1.1;
	}
	.meaning {
		font-size: var(--text_large);
		color: var(--text_2);
	}
	.example {
		max-width: 46ch;
		font-style: italic;
		color: var(--text_2);
	}
	.note {
		max-width: 46ch;
		padding: var(--space_3) var(--space_4);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text_2);
	}
	.go {
		margin-top: var(--space_4);
	}
</style>
