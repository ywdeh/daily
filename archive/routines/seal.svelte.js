// Past days are sealed: read-only until you deliberately open one.
// Only one day can be open at a time, and it seals again as soon as you move on.

export const seal = $state({ open: null });

/** True when `key` is before today and hasn't been opened for edits. */
export const isSealed = (key, today) => key < today && seal.open !== key;

export function unseal(key) {
	seal.open = key;
}

export function reseal() {
	seal.open = null;
}
