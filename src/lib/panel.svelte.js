// The notes panel beside the page: open or not, and how wide. Kept in a cookie, so the
// server draws the page with the panel already as you left it: nothing shifts on load.
const MIN = 320;
export const PANEL_W = 440;
const YEAR = 60 * 60 * 24 * 365;

/** Reads the cookies the panel keeps. @param {{ get: (name: string) => string | undefined }} cookies */
export const panelFromCookies = (cookies) => ({
	open: cookies.get('hub-panel') === '1',
	width: Number(cookies.get('hub-panel-w')) || PANEL_W
});

export class Panel {
	open = $state(false);
	width = $state(PANEL_W);
	resizing = $state(false);

	/** @param {{ open: boolean, width: number }} start */
	constructor(start) {
		this.open = start.open;
		this.width = start.width;
	}

	/** @param {string} name @param {string} value */
	#keep(name, value) {
		document.cookie = `${name}=${value}; path=/; max-age=${value ? YEAR : 0}; samesite=lax`;
	}

	toggle(open = !this.open) {
		this.open = open;
		this.#keep('hub-panel', open ? '1' : '');
	}

	/** @param {number} w */
	resize(w) {
		this.width = clampW(w);
		this.#keep('hub-panel-w', String(this.width));
	}

	reset() {
		this.width = PANEL_W;
		this.#keep('hub-panel-w', '');
	}

	/** Drag the panel's left edge. @param {PointerEvent} e */
	startDrag = (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		this.resizing = true;
		const move = (/** @type {PointerEvent} */ ev) => (this.width = clampW(window.innerWidth - ev.clientX));
		const up = () => {
			this.resizing = false;
			this.resize(this.width);
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
	};

	/** Arrow keys on the edge: left widens, right narrows. @param {KeyboardEvent} e */
	key = (e) => {
		const step = e.shiftKey ? 80 : 20;
		if (e.key === 'ArrowLeft') this.resize(this.width + step);
		else if (e.key === 'ArrowRight') this.resize(this.width - step);
		else return;
		e.preventDefault();
	};
}

/** @param {number} w */
const clampW = (w) => Math.round(Math.min(Math.max(w, MIN), Math.max(MIN, window.innerWidth * 0.6)));
