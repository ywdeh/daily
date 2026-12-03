// What happens around the wisp, for it to react to: something done, at a place on screen.
//   joy      a task done, a lesson finished       { x, y, strength }
//   undone   a task ticked off again              { x, y }
//   right    a right answer in a lesson
//   wrong    a wrong one

/** @type {Set<(event: { kind: string, x?: number, y?: number, strength?: number }) => void>} */
const listeners = new Set();

export function on_wisp_event(listener) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function tell_wisp(kind, detail = {}) {
	for (const listener of listeners) listener({ kind, ...detail });
}

/** The middle of an element on screen, for events that happen at it. */
export function center_of(element) {
	const box = element.getBoundingClientRect();
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}
