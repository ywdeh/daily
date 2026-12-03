// Motion read from the tokens, for animations started from code.
export const ease = (t) => 1 - Math.pow(1 - t, 4);

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const durations = {
	get fast() { return reduced() ? 0 : 140; },
	get base() { return reduced() ? 0 : 220; },
	get slow() { return reduced() ? 0 : 360; }
};

/** Something you just did swells a touch and settles. @param {Element | null | undefined} el */
export function pop(el, size = 1.08) {
	if (!el || reduced()) return;
	el.animate([{ transform: 'scale(1)' }, { transform: `scale(${size})`, offset: 0.4 }, { transform: 'scale(1)' }], { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
}

/** Something wrong shakes its head. @param {Element | null | undefined} el */
export function shake(el) {
	if (!el || reduced()) return;
	el.classList.remove('shake');
	void (/** @type {HTMLElement} */ (el).offsetWidth);
	el.classList.add('shake');
	el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
}
