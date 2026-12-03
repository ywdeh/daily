// A small toast queue. A toast can carry one action, an undo.
let next_id = 1;

/** @type {{ id: number, message: string, action?: { label: string, run: () => void } }[]} */
export const toasts = $state([]);

export function toast(message, { action = undefined, duration = 4200 } = {}) {
	const id = next_id++;
	toasts.push({ id, message, action });
	if (toasts.length > 3) toasts.shift();
	setTimeout(() => dismiss(id), duration);
	return id;
}

export function dismiss(id) {
	const i = toasts.findIndex((t) => t.id === id);
	if (i !== -1) toasts.splice(i, 1);
}
