<script>
	// Someone else's wisp, resting on the step they're on: gray and still while they're
	// away, breathing while they're here.
	/** @type {{ person: import('#lib/server/people.js').Person }} */
	let { person } = $props();
	import { t } from '#lib/ui/words.svelte.js';
</script>

<span class="wisp" class:online={person.online} data-tip={person.name} role="img" aria-label="{person.name}, {person.online ? t('here now') : t('away')}">
	<span class="eye"></span><span class="eye"></span>
</span>

<style>
	.wisp {
		position: relative;
		flex: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		width: 26px;
		height: 26px;
		border-radius: 50%;
		background: radial-gradient(circle, color-mix(in srgb, var(--text_3) 75%, transparent) 0 30%, color-mix(in srgb, var(--text_3) 25%, transparent) 52%, transparent 72%);
	}
	.online {
		background: radial-gradient(circle, color-mix(in srgb, var(--accent) 90%, white) 0 26%, color-mix(in srgb, var(--accent) 40%, transparent) 50%, transparent 72%);
		animation: breathe 3.6s ease-in-out infinite;
	}
	.eye {
		width: 2px;
		height: 3px;
		margin-top: -1px;
		border-radius: 1px;
		background: var(--background);
		opacity: 0.85;
	}
	/* Away: eyes shut, just a resting glow. */
	.wisp:not(.online) .eye {
		height: 1.5px;
		width: 3px;
		opacity: 0.6;
	}
	@keyframes breathe {
		0%,
		100% {
			transform: scale(0.9);
			opacity: 0.85;
		}
		50% {
			transform: scale(1.08);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.online {
			animation: none;
		}
	}
</style>
