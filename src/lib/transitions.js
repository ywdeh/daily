// Whole-screen changes, as view transitions. Their looks are in styles/transitions.css.
// Without view transitions, or with reduced motion, the change just happens.
import { DUR } from './motion.js';

const supported = () => !!document.startViewTransition && !!DUR.base;

/**
 * A new language: the old words fade out and the new ones fade in.
 * @param {string} lang  the language switched to
 * @param {() => Promise<void>} swap  changes the words; resolves once the page shows them
 */
export function switchLanguage(lang, swap) {
	if (!supported()) return void swap();
	const root = document.documentElement;
	root.dataset.langTo = lang;
	document.startViewTransition(swap).finished.finally(() => delete root.dataset.langTo);
}

/**
 * A new page: the old one slips away, the new one slides in from `dir` (1 from the right,
 * -1 from the left, 0 just fades). The bar and notes hold still. For onNavigate: returns
 * the promise it waits on, or nothing when there's no transition.
 * @param {import('@sveltejs/kit').OnNavigate} nav
 * @param {number} dir
 */
export function slidePage(nav, dir) {
	if (!supported() || nav.from?.url.pathname === nav.to?.url.pathname) return;
	const root = document.documentElement;
	root.style.setProperty('--nav-dir', String(dir));
	root.dataset.pageTo = '';
	root.dataset.paged = ''; // from now on pages arrive this way, not by the CSS fade-in
	passClicks();
	return new Promise((ready) => {
		const vt = document.startViewTransition(async () => {
			ready();
			await nav.complete;
		});
		sliding = vt;
		vt.finished.finally(() => {
			delete root.dataset.pageTo;
			if (sliding === vt) sliding = null;
		});
	});
}

/** @type {ViewTransition | null} the page change under way */
let sliding = null;
let passing = false;
/**
 * While a view transition plays, the browser shows pictures of the page, and a click lands
 * on the page as a whole rather than on what's under it. So a click mid-change (a second
 * tab, picked quickly) ends the change at once and goes on to what's under the pointer.
 */
function passClicks() {
	if (passing) return;
	passing = true;
	let skipped = false;
	addEventListener('pointerdown', () => {
		if (!sliding) return;
		sliding.skipTransition();
		skipped = true;
	}, true);
	addEventListener('click', (e) => {
		if (!skipped) return;
		skipped = false;
		if (e.target !== document.documentElement) return;
		const under = document.elementFromPoint(e.clientX, e.clientY);
		if (under && under !== document.documentElement) {
			e.stopPropagation();
			/** @type {HTMLElement} */ (under).click();
		}
	}, true);
}
