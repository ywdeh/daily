// The notes panel beside the page: open or not, and how wide. Both are remembered.
const MIN = 320;
const DEFAULT_W = 440;

class Panel {
	open = $state(false);
	width = $state(DEFAULT_W);
	resizing = $state(false);

	/** Reads what was remembered; call once, in the browser. */
	load() {
		this.open = localStorage.getItem('hub-panel') === '1';
		this.width = clampW(Number(localStorage.getItem('hub-panel-w')) || DEFAULT_W);
	}

	toggle(open = !this.open) {
		this.open = open;
		localStorage.setItem('hub-panel', open ? '1' : '');
	}

	/** @param {number} w */
	resize(w) {
		this.width = clampW(w);
		localStorage.setItem('hub-panel-w', String(this.width));
	}

	reset() {
		this.width = DEFAULT_W;
		localStorage.removeItem('hub-panel-w');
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

export const panel = new Panel();
