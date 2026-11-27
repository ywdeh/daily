// JS mirror of the motion tokens in tokens.css, for Svelte transitions.
import { cubicOut } from 'svelte/easing';

const reduced = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const d = (ms) => (reduced() ? 0 : ms);

export const DUR = {
	get fast() { return d(140); },
	get base() { return d(220); },
	get slow() { return d(360); }
};
export const ease = cubicOut;
