// The app's own right-click menu (long press on touch): one at a time, opened by whatever
// was clicked, with its actions.
/** @typedef {{ label: string, run: () => void, danger?: boolean }} MenuItem */

export const menu = $state({
	open: false,
	x: 0,
	y: 0,
	/** @type {MenuItem[]} */
	items: [],
	/** @type {HTMLElement | null} */
	return_focus: null
});

/** Opens the menu at the event's place. @param {MouseEvent} event @param {MenuItem[]} items */
export function open_menu(event, items) {
	event.preventDefault();
	event.stopPropagation();
	menu.x = event.clientX;
	menu.y = event.clientY;
	menu.items = items;
	menu.return_focus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
	menu.open = true;
}

export const close_menu = () => (menu.open = false);
