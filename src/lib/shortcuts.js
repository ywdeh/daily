// The app's own keyboard shortcuts (tabs, new task, notes) can be paused by something
// that takes over the keyboard, like a lesson: a stray key mid-lesson must never leave it.
// Plain, not $state: it's only read when a key is pressed, so nothing needs to react to it
// (and an effect that counted reactive state up would re-run itself forever).
export const shortcuts = { paused: 0 };

/** Pause the shortcuts while the calling component is mounted. Call from an $effect. */
export function pauseShortcuts() {
	shortcuts.paused++;
	return () => {
		shortcuts.paused--;
	};
}
