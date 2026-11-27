// One shared context menu. Elements opt in with `use:menu={() => items}`.
// Item: { label, icon?, danger?, disabled?, run } — or the string 'sep'.

export const ctx = $state({ open: false, x: 0, y: 0, items: [], returnFocus: null });

export function openMenu(x, y, items, returnFocus = null) {
	ctx.items = items.filter(Boolean);
	ctx.x = x;
	ctx.y = y;
	ctx.returnFocus = returnFocus;
	ctx.open = true;
}

export function closeMenu() {
	ctx.open = false;
}

/** @param {HTMLElement} node @param {() => any[]} getItems */
export function menu(node, getItems) {
	let get = getItems;
	let timer = 0;
	let sx = 0;
	let sy = 0;

	function show(x, y) {
		openMenu(x, y, get(), document.activeElement instanceof HTMLElement ? document.activeElement : node);
	}
	function oncontextmenu(e) {
		e.preventDefault();
		e.stopPropagation();
		// Keyboard (Shift+F10 / menu key) reports 0,0: anchor to the element instead.
		if (e.clientX === 0 && e.clientY === 0) {
			const r = node.getBoundingClientRect();
			show(r.left + 16, r.bottom - 4);
		} else show(e.clientX, e.clientY);
	}
	// Long-press on touch screens.
	function onpointerdown(e) {
		if (e.pointerType !== 'touch') return;
		sx = e.clientX;
		sy = e.clientY;
		timer = window.setTimeout(() => {
			navigator.vibrate?.(8);
			show(sx, sy);
		}, 480);
	}
	function onpointermove(e) {
		if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) cancel();
	}
	function cancel() {
		clearTimeout(timer);
		timer = 0;
	}

	node.addEventListener('contextmenu', oncontextmenu);
	node.addEventListener('pointerdown', onpointerdown);
	node.addEventListener('pointermove', onpointermove);
	node.addEventListener('pointerup', cancel);
	node.addEventListener('pointercancel', cancel);
	return {
		update(g) {
			get = g;
		},
		destroy() {
			cancel();
			node.removeEventListener('contextmenu', oncontextmenu);
			node.removeEventListener('pointerdown', onpointerdown);
			node.removeEventListener('pointermove', onpointermove);
			node.removeEventListener('pointerup', cancel);
			node.removeEventListener('pointercancel', cancel);
		}
	};
}
