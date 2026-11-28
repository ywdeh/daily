// Theme and accent on the page root, and changes that repaint the whole screen at once.
import { favicon } from './favicon.js';

let calmTimer = 0;

/**
 * Runs `fn` with every element's own transitions off, so a change that touches the whole
 * screen doesn't ripple at each element's own speed. With `fade`, the colour tokens ease
 * together instead (tokens.css, "Changing theme"); without it, the change just happens.
 * @param {() => void} fn
 */
export function calm(fn, fade = false) {
	const root = document.documentElement;
	clearTimeout(calmTimer);
	root.dataset.calm = fade ? 'fade' : 'still';
	fn();
	root.offsetWidth; // start from here, while every element follows the same rule
	calmTimer = setTimeout(() => delete root.dataset.calm, fade ? 400 : 0);
}

/**
 * Keeps the root's theme and accent in step with the settings, following the system's
 * light or dark when the theme is 'system'. The first paint applies at once; changes after
 * it fade. Returns a cleanup.
 * @param {string} theme  'system' | 'light' | 'dark'
 * @param {string} accent
 * @param {{ fade: boolean }} state  whether the screen has been themed before (set here)
 */
export function applyTheme(theme, accent, state) {
	localStorage.setItem('hub-theme', theme);
	localStorage.setItem('hub-accent', accent);
	const root = document.documentElement;
	const mq = matchMedia('(prefers-color-scheme: dark)');
	const set = () => {
		root.dataset.theme = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
		root.dataset.accent = accent;
		// The tab icon wears the accent too.
		const rgb = getComputedStyle(root).getPropertyValue('--acc-d').trim().split(/\s+/).join(',');
		const link = /** @type {HTMLLinkElement | null} */ (document.querySelector('link[rel="icon"]'));
		if (link && rgb) link.href = favicon(`rgb(${rgb})`);
	};
	const apply = () => {
		calm(set, state.fade);
		state.fade = true;
	};
	apply();
	mq.addEventListener('change', apply);
	return () => mq.removeEventListener('change', apply);
}
