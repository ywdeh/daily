// Tiny toast queue. Toasts can carry one action (e.g. Undo).
let nextId = 1;

/** @type {{ id: number, message: string, action?: { label: string, run: () => void }, tone?: string }[]} */
export const toasts = $state([]);

export function toast(message, { action, tone, duration = 4200 } = {}) {
	const id = nextId++;
	toasts.push({ id, message, action, tone });
	if (toasts.length > 3) toasts.shift();
	setTimeout(() => dismiss(id), duration);
	return id;
}

export function dismiss(id) {
	const i = toasts.findIndex((t) => t.id === id);
	if (i !== -1) toasts.splice(i, 1);
}
