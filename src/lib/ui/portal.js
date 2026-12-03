// Moves an element to the end of <body>, so an overlay covers the window no matter what
// its parents do (a transformed or filtered parent would otherwise trap `position: fixed`).

/** @param {HTMLElement} node */
export function portal(node) {
	document.body.appendChild(node);
	return {
		destroy() {
			node.remove();
		}
	};
}
