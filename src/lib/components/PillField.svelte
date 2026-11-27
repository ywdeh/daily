<script>
	// The field a hold button turns into: same size and place, the button on its right
	// confirms. Leaving it empty closes it; a mistake turns it red, shakes it, and shows
	// the error where the text was.
	import Icon from './Icon.svelte';

	/**
	 * @type {{
	 *   value: string, placeholder: string, label: string, icon: string, tip: string,
	 *   onsubmit: () => void, oncancel: () => void,
	 *   error?: string, tone?: 'accent' | 'danger', busy?: boolean, width?: number,
	 *   filter?: (s: string) => string, maxlength?: number
	 * }}
	 */
	let {
		value = $bindable(),
		placeholder,
		label,
		icon,
		tip,
		onsubmit,
		oncancel,
		error = $bindable(''),
		tone = 'accent',
		busy = false,
		width = 0,
		filter = (s) => s,
		maxlength = 80
	} = $props();

	/** @type {HTMLFormElement | undefined} */
	let form = $state();

	// Each new error shakes the pill once.
	$effect(() => {
		if (!error || !form) return;
		form.animate(
			[{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }],
			{ duration: 380, easing: 'ease-in-out' }
		);
	});
</script>

<form
	bind:this={form}
	class="pill-field {tone}"
	class:wrong={!!error}
	style:width={width ? `${width}px` : undefined}
	onsubmit={(e) => (e.preventDefault(), value.trim() && !busy && onsubmit())}
	onfocusout={(e) => !value && !e.currentTarget.contains(/** @type {Node} */ (e.relatedTarget)) && oncancel()}
>
	<!-- svelte-ignore a11y_autofocus -->
	<input
		autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other"
		autofocus
		class="inline-input"
		placeholder={error || placeholder}
		spellcheck="false"
		{maxlength}
		bind:value
		oninput={() => ((value = filter(value)), (error = ''))}
		onkeydown={(e) => e.key === 'Escape' && oncancel()}
		aria-label={label}
		aria-invalid={!!error}
	/>
	<button class="icon-btn" disabled={busy || !value.trim()} aria-label={tip} data-tip={tip}><Icon name={icon} /></button>
</form>

<style>
	.pill-field {
		--tone: var(--c-accent);
		--tone-soft: var(--c-accent-soft);
		display: flex;
		align-items: center;
		gap: var(--space-2);
		min-width: 240px;
		height: var(--control-lg);
		padding: 0 4px 0 var(--space-5);
		border-radius: var(--radius-full);
		background: var(--tone-soft);
		animation: fade-in var(--dur-base) var(--ease-out) both;
		transition: background-color var(--dur-fast) var(--ease-out);
	}
	.danger,
	.wrong {
		--tone: var(--c-danger);
		--tone-soft: var(--c-danger-soft);
	}
	.inline-input {
		height: 100%;
		font-size: var(--text-md);
		color: var(--c-text);
		caret-color: var(--tone);
	}
	.inline-input::placeholder,
	.pill-field:focus-within > .inline-input::placeholder {
		color: color-mix(in srgb, var(--tone) 65%, var(--c-text-3));
	}
	.wrong .inline-input::placeholder,
	.wrong:focus-within > .inline-input::placeholder {
		color: var(--c-danger);
	}
	.icon-btn {
		width: var(--control-sm);
		height: var(--control-sm);
		color: var(--tone);
	}
	.icon-btn:hover {
		background: var(--tone-soft);
		color: var(--tone);
	}
</style>
