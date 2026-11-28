<script>
	import '#lib/styles/app.css';
	import { onMount, tick } from 'svelte';
	import Toaster from '#lib/components/Toaster.svelte';
	import { glideWraps } from '#lib/reflow.js';
	import { d, EASE_OUT } from '#lib/motion.js';
	// The fonts nearly every page needs, fetched with the page instead of after its styles.
	import latin from '@fontsource-variable/commissioner/files/commissioner-latin-wght-normal.woff2?url';
	import cyrillic from '@fontsource-variable/commissioner/files/commissioner-cyrillic-wght-normal.woff2?url';

	let { children } = $props();

	// The page comes in hidden (app.html) and fades in once both alphabets of the font are
	// in and the pages have drawn what they had to fetch: a guest's hub is read in the
	// pages' own onMount, which runs before this one. Never waits more than two seconds.
	const FONT = '1em "Commissioner Variable"';
	// Played as an animation of its own, not a CSS transition: on load the theme switches
	// every transition off for a moment (theme.js, calm), which would make it just appear.
	const reveal = () => {
		document.documentElement.classList.remove('loading');
		document.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d(480), easing: EASE_OUT });
	};
	onMount(() => {
		const fonts = Promise.all([document.fonts.load(FONT, 'a'), document.fonts.load(FONT, 'я')]);
		const late = new Promise((r) => setTimeout(r, 2000));
		Promise.race([fonts, late])
			.catch(() => {})
			.then(() => tick())
			.then(() => requestAnimationFrame(reveal));

		// Anywhere on the site, a row that wraps onto another line (or back) slides to its new height.
		return glideWraps(document.body);
	});
</script>

<svelte:head>
	<link rel="preload" href={latin} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={cyrillic} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

{@render children()}
<Toaster />
