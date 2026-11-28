<script>
	import Icon from '#lib/components/Icon.svelte';
	import HoldButton from '#lib/components/HoldButton.svelte';
	import PillField from '#lib/components/PillField.svelte';
	import { getHub } from '#lib/hub.svelte.js';
	import { glide } from '#lib/glide.js';
	import { toast } from '#lib/toasts.svelte.js';
	import { todayKey } from '#lib/dates.js';
	import { t, plural, LANGS, locale } from '#lib/i18n.svelte.js';

	/**
	 * When this version went live (the build), in the interface language, and how long
	 * ago that was. How long ago depends on the clock here, so it joins once the page is
	 * running in your browser, and keeps counting while you look.
	 */
	let now = $state(0);
	$effect(() => {
		now = Date.now();
		const timer = setInterval(() => (now = Date.now()), 30_000);
		return () => clearInterval(timer);
	});
	/** 28 november, 2026 (30m ago) */
	const updated = $derived.by(() => {
		const at = new Date(__BUILT_AT__);
		const part = Object.fromEntries(
			new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(at).map((p) => [p.type, p.value])
		);
		const date = `${part.day} ${part.month}, ${part.year}`.toLowerCase();
		if (!now) return date;
		const m = Math.max(0, Math.floor((now - at.getTime()) / 60_000));
		// Short in English (30m ago), in full in Russian (30 минут назад).
		const h = Math.floor(m / 60);
		const d = Math.floor(m / (24 * 60));
		const ago =
			m < 1 ? t('just now')
			: m < 60 ? t('{n}m ago', { n: m, unit: plural(m, 'minute', 'minutes') })
			: h < 24 ? t('{n}h ago', { n: h, unit: plural(h, 'hour', 'hours') })
			: t('{n}d ago', { n: d, unit: plural(d, 'day', 'days') });
		return `${date} (${ago})`;
	});

	const hub = getHub();
	const guest = $derived(hub.account.guest);

	const THEMES = [
		{ v: 'system', l: 'Match device' },
		{ v: 'dark', l: 'Night' },
		{ v: 'light', l: 'Day' }
	];
	const ACCENTS = [
		{ v: 'mood', l: 'Match mood' }, // follows your latest mood
		{ v: 'sage', l: 'Sage' },
		{ v: 'lichen', l: 'Lichen' },
		{ v: 'petal', l: 'Petal' },
		{ v: 'wheat', l: 'Wheat' },
		{ v: 'iris', l: 'Iris' }
	];

	// ---- Name: it's also what you sign in with, so it takes a hold to change ----
	let rename = $state({ open: false, value: '', error: '', busy: false, width: 0 });
	const closeRename = () => (rename = { open: false, value: '', error: '', busy: false, width: 0 });
	async function saveName() {
		const typed = rename.value.trim();
		if (typed.toLowerCase() === hub.account.name) {
			hub.data.settings.name = typed; // only the casing changed
			return closeRename();
		}
		rename.busy = true;
		const res = await fetch('/api/name', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ name: typed })
		}).catch(() => null);
		const body = await res?.json().catch(() => ({}));
		rename.busy = false;
		if (res?.ok) {
			hub.account.name = body.name;
			hub.data.settings.name = typed;
			closeRename();
			toast(t('You now sign in as {name}', { name: body.name }));
		} else {
			rename.value = '';
			rename.error = t(body?.error ?? 'Couldn’t reach the hub, try again');
		}
	}

	// ---- Access code ----
	let pw = $state({ current: '', next: '', error: '', busy: false });
	async function changePassword(e) {
		e.preventDefault();
		pw.busy = true;
		pw.error = '';
		const res = await fetch('/api/password', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ current: pw.current, next: pw.next })
		}).catch(() => null);
		pw.busy = false;
		if (res?.ok) {
			toast(t('Access code changed to {code}', { code: pw.next }));
			pw.current = pw.next = '';
		} else {
			pw.error = t((await res?.json().catch(() => ({})))?.error ?? 'Something went wrong');
		}
	}

	// ---- Sign out: a hold too, then the form goes ----
	/** @type {HTMLFormElement | undefined} */
	let signOutForm = $state();
	const signOut = () => hub.flush().finally(() => signOutForm?.submit());

	// ---- Clear everything: the hold is "are you sure", the access code is "is it you" ----
	let clear = $state({ open: false, value: '', error: '', busy: false, width: 0 });
	const closeClear = () => (clear = { open: false, value: '', error: '', busy: false, width: 0 });
	function startClear(width) {
		if (guest) {
			hub.clearLocal();
			toast(t('All guest data cleared'));
		} else clear = { ...clear, open: true, width };
	}
	async function confirmClear() {
		clear.busy = true;
		const err = await hub.clearAll(clear.value);
		clear.busy = false;
		if (err) {
			clear.value = '';
			clear.error = t(err);
		} else {
			closeClear();
			toast(t('All data cleared'));
		}
	}

	function exportData() {
		const blob = new Blob([JSON.stringify($state.snapshot(hub.data), null, 2)], { type: 'application/json' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `hub-backup-${todayKey()}.json`;
		a.click();
		URL.revokeObjectURL(a.href);
	}
</script>

<svelte:head><title>{t('Settings').toLowerCase()}</title></svelte:head>

<header class="hero">
	<p class="kicker">{guest ? t('Everything stays in this browser only') : t('Changes save on their own')}</p>
	<h1 class="headline">{t('Settings')}</h1>
</header>

<div class="groups">
	<section class="section">
		<h2 class="section-title">{t('Profile')}</h2>

		<div class="field">
			<span class="field-name">{t('Name')}</span>
			<div class="field-value">
				<span class="value keep">{hub.data.settings.name}</span>
				{#if rename.open}
					<PillField
						bind:value={rename.value}
						bind:error={rename.error}
						width={rename.width}
						placeholder={t('New name')}
						label={t('New name, also used to sign in')}
						icon="check"
						tip={t('Change name')}
						busy={rename.busy}
						maxlength={40}
						filter={(s) => s.replace(/[^a-zA-Z0-9]/g, '')}
						onsubmit={saveName}
						oncancel={closeRename}
					/>
				{:else if !guest}
					<HoldButton icon="edit" label={t('Hold to change name')} onhold={(w) => (rename = { ...rename, open: true, width: w })} />
				{/if}
			</div>
		</div>

		<div class="field">
			<span class="field-name">{t('Account')}</span>
			<div class="field-value">
				<span class="value">{t('Signed in as')} <strong class="keep">{hub.account.name}</strong></span>
				<form method="POST" action="/logout" bind:this={signOutForm} onsubmit={(e) => e.preventDefault()}>
					<HoldButton icon="logout" label={t('Hold to sign out')} onhold={signOut} />
				</form>
			</div>
		</div>

		{#if !guest}
			<div class="field">
				<span class="field-name">{t('Access code')}</span>
				<div>
					<form class="field-value" onsubmit={changePassword}>
						<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" class="input code" placeholder={t('Current code')} spellcheck="false" bind:value={pw.current} aria-label={t('Current access code')} />
						<input autocomplete="off" data-1p-ignore data-lpignore="true" data-form-type="other" class="input code" placeholder={t('New, 4+ characters')} spellcheck="false" bind:value={pw.next} aria-label={t('New access code')} />
						<button class="btn btn-soft" disabled={pw.busy || !pw.current || pw.next.length < 4}>{t('Change')}</button>
					</form>
					{#if pw.error}<p class="error" role="alert">{pw.error}</p>{/if}
				</div>
			</div>
		{/if}
	</section>

	<section class="section">
		<h2 class="section-title">{t('Look')}</h2>

		<div class="field">
			<span class="field-name">{t('Theme')}</span>
			<div class="segmented has-glide" role="group" aria-label={t('Theme')} use:glide={'[aria-pressed="true"]'}>
				{#each THEMES as th}
					<button aria-pressed={hub.data.settings.theme === th.v} onclick={() => (hub.data.settings.theme = th.v)}>{t(th.l)}</button>
				{/each}
			</div>
		</div>

		<div class="field">
			<span class="field-name">{t('Accent')}</span>
			<div class="field-value" role="radiogroup" aria-label={t('Accent color')}>
				{#each ACCENTS as a}
					<button
						class="swatch"
						data-accent={a.v === 'mood' ? hub.moodAccent : a.v}
						role="radio"
						aria-checked={hub.data.settings.accent === a.v}
						onclick={() => (hub.data.settings.accent = a.v)}
					>
						<span class="dot" class:cycle={a.v === 'mood'}></span>{t(a.l)}
					</button>
				{/each}
			</div>
		</div>

		<div class="field">
			<span class="field-name">{t('Language')}</span>
			<div class="segmented has-glide" role="group" aria-label={t('Language')} use:glide={'[aria-pressed="true"]'}>
				{#each LANGS as l}
					<button aria-pressed={hub.data.settings.lang === l.v} onclick={() => (hub.data.settings.lang = l.v)}>{l.l}</button>
				{/each}
			</div>
		</div>
	</section>

	<section class="section">
		<h2 class="section-title">{t('Data')}</h2>

		<div class="field">
			<span class="field-name">{t('Backup')}</span>
			<div class="field-value">
				<button class="btn btn-soft" onclick={exportData}><Icon name="download" />{t('Download a copy')}</button>
			</div>
		</div>

		<div class="field">
			<span class="field-name">{t('Start over')}</span>
			<div class="field-value">
				{#if clear.open}
					<PillField
						bind:value={clear.value}
						bind:error={clear.error}
						width={clear.width}
						tone="danger"
						placeholder={t('Access code')}
						label={t('Access code to delete all data')}
						icon="trash"
						tip={t('Delete everything')}
						busy={clear.busy}
						onsubmit={confirmClear}
						oncancel={closeClear}
					/>
				{:else}
					<HoldButton icon="trash" tone="danger" label={t('Hold to clear all data')} onhold={startClear} />
				{/if}
			</div>
		</div>
	</section>

	<section class="section">
		<h2 class="section-title">{t('About')}</h2>

		<div class="field">
			<span class="field-name">{t('Version')}</span>
			<span class="value tabular">{updated}</span>
		</div>
	</section>
</div>

<style>
	.groups {
		max-width: 920px;
	}
	/* Label on the left, the control on the right, every row the same height. */
	.field {
		display: grid;
		grid-template-columns: 200px minmax(0, 1fr);
		gap: var(--space-8);
		align-items: center;
		min-height: var(--control-lg);
	}
	.section-title + .field {
		margin-top: var(--space-6);
	}
	.field + .field {
		margin-top: var(--space-5);
	}
	.field-name {
		font-size: var(--text-lg);
		color: var(--c-text-2);
	}
	.field-value {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--space-3);
	}
	.segmented {
		justify-self: start;
	}
	.value {
		margin-right: var(--space-3);
		font-size: var(--text-lg);
	}
	.value strong {
		font-weight: var(--weight-semibold);
	}
	.code {
		width: 220px;
	}
	.error {
		margin-top: var(--space-3);
		color: var(--c-danger);
	}

	/* Accent swatches: a dot in its own colour; the chosen one takes a tint of it. */
	.swatch {
		display: inline-flex;
		align-items: center;
		gap: var(--space-3);
		height: var(--control-lg);
		padding: 0 var(--space-6) 0 var(--space-5);
		border-radius: var(--radius-full);
		background: var(--c-surface);
		color: var(--c-text-2);
		transition: color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
	}
	.swatch:hover {
		color: var(--c-text);
		background: var(--c-surface-hover);
	}
	.swatch[aria-checked='true'] {
		color: var(--c-accent);
		background: color-mix(in srgb, var(--c-accent) 18%, var(--c-surface));
	}
	.dot {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--c-accent);
		transition: transform var(--dur-base) var(--ease-spring);
	}
	.swatch[aria-checked='true'] .dot {
		transform: scale(1.15);
	}
	/* Match mood: the mood colours in turn, each resting a moment before fading on. */
	.dot.cycle {
		animation: mood-cycle 12s ease-in-out infinite;
	}
	@keyframes mood-cycle {
		0%, 11.7% { background-color: rgb(192 146 226); }
		16.7%, 28.3% { background-color: rgb(226 132 120); }
		33.3%, 45% { background-color: rgb(228 166 110); }
		50%, 61.7% { background-color: rgb(214 192 142); }
		66.7%, 78.3% { background-color: rgb(169 196 154); }
		83.3%, 95% { background-color: rgb(150 200 232); }
		100% { background-color: rgb(192 146 226); }
	}
	@media (prefers-reduced-motion: reduce) {
		.dot.cycle {
			animation: none;
		}
	}

	@container page (max-width: 760px) {
		.field {
			grid-template-columns: 1fr;
			gap: var(--space-3);
		}
		.field + .field {
			margin-top: var(--space-8);
		}
		.code {
			width: 100%;
		}
	}
</style>
