// Whole-screen changes, as view transitions. Their looks are in styles/transitions.css.
// Without view transitions, or with reduced motion, the change just happens.
// (Pages don't use one: a view transition freezes the old screen until the new page's
// code is in, which felt like a delay. The layout shows a spinner instead.)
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
