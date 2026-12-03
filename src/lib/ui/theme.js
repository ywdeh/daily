// The theme on the page root: light, dark, or whatever the device uses. Returns a cleanup.
// A change after the first one fades: data-calm eases the colour tokens for a moment.
let calm_timer = 0;

export function apply_theme(theme) {
	localStorage.setItem('daily_theme', theme);
	const root = document.documentElement;
	const system = matchMedia('(prefers-color-scheme: dark)');
	const set = () => {
		const next = theme === 'system' ? (system.matches ? 'dark' : 'light') : theme;
		if (root.dataset.theme === next) return;
		if (root.dataset.theme) {
			root.dataset.calm = '';
			clearTimeout(calm_timer);
			calm_timer = setTimeout(() => delete root.dataset.calm, 420);
		}
		root.dataset.theme = next;
	};
	set();
	system.addEventListener('change', set);
	return () => system.removeEventListener('change', set);
}
