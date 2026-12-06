<script>
	// Choose one of four: the meaning of a phrase (pick), or the phrase for a meaning (pick_text).
	import SpeakButton from './speak_button.svelte';
	import { t } from '#lib/ui/words.svelte.js';

	let { step, course, feedback, on_answer } = $props();
	let chosen = $state(/** @type {string | null} */ (null));

	const asks_meaning = $derived(step.kind === 'pick');
	const target = $derived(asks_meaning ? step.item.meaning : step.item.text);

	function choose(option) {
		if (feedback) return;
		chosen = option;
		on_answer({ result: option === target ? 'right' : 'wrong', answer: target, given: option });
	}

	function on_key(event) {
		if (event.defaultPrevented || feedback || !/^[1-4]$/.test(event.key)) return;
		const option = step.options[+event.key - 1];
		if (option) {
			event.preventDefault();
			choose(option);
		}
	}
</script>

<svelte:window onkeydown={on_key} />

<p class="ask">{t(asks_meaning ? (step.item.reading ? 'how do you read this?' : 'what does this mean?') : course.range ? 'which one is it?' : 'how do you say this?')}</p>
{#if asks_meaning}
	<div class="say">
		<h2 class="prompt copy" lang={course.voice}>{step.item.text}</h2>
		{#if !step.item.reading}<SpeakButton text={step.item.text} {course} />{/if}
	</div>
{:else}
	<h2 class="prompt copy">{step.item.meaning}</h2>
{/if}

<div class="options">
	{#each step.options as option, i}
		<button
			class="card"
			class:right={feedback && option === target}
			class:wrong={feedback && option === chosen && option !== target}
			disabled={!!feedback}
			onclick={() => choose(option)}
		>
			<span class="kbd">{i + 1}</span>
			<span lang={asks_meaning ? undefined : course.voice}>{option}</span>
		</button>
	{/each}
</div>
