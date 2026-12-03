// What the wisp can sense: your pointer (where, how fast, how long it's been still), how
// long since you did anything, and the things on the page it can go to.
// A finger counts while it's on the screen.

export function track_pointer() {
	const pointer = { x: -999, y: -999, vx: 0, vy: 0, speed: 0, present: false };
	let last_move = performance.now();
	let last_input = performance.now();
	// How busy you are right now, 0…1: every key, click, scroll and stretch of moving adds
	// a little, and it drains away over a few seconds.
	let busy = 0;
	// How fast your pointer is turning, rad/s, smoothed (+ clockwise on screen). Steady and
	// high means you're going round in circles.
	let swirl = 0;
	/** @type {number | null} */
	let heading = null;
	const add_busy = (amount) => (busy = Math.min(1.4, busy + amount));

	const on_move = (event) => {
		const now = performance.now();
		const dt = Math.max(0.008, (now - last_move) / 1000);
		if (event.type === 'pointerdown') add_busy(0.35);
		else if (pointer.present) add_busy(Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) / 2500);
		if (pointer.present) {
			// Smoothed, so one jumpy event doesn't look like a dash.
			pointer.vx += ((event.clientX - pointer.x) / dt - pointer.vx) * 0.5;
			pointer.vy += ((event.clientY - pointer.y) / dt - pointer.vy) * 0.5;
		}
		pointer.x = event.clientX;
		pointer.y = event.clientY;
		pointer.present = event.pointerType !== 'touch' || event.buttons > 0 || event.type === 'pointerdown';
		last_move = last_input = now;
	};
	const on_leave = () => (pointer.present = false);
	const on_up = (event) => event.pointerType === 'touch' && (pointer.present = false);
	const on_key = () => {
		last_input = performance.now();
		add_busy(0.3);
	};
	const on_wheel = () => {
		last_input = performance.now();
		add_busy(0.12);
	};

	window.addEventListener('wheel', on_wheel, { passive: true });
	window.addEventListener('pointermove', on_move, { passive: true });
	window.addEventListener('pointerdown', on_move, { passive: true });
	window.addEventListener('pointerup', on_up, { passive: true });
	document.documentElement.addEventListener('pointerleave', on_leave);
	window.addEventListener('keydown', on_key);

	return {
		pointer,
		/** Call once a frame: speed fades when the pointer stops sending moves. */
		settle(dt) {
			if (performance.now() - last_move > 60) {
				pointer.vx *= Math.max(0, 1 - dt * 10);
				pointer.vy *= Math.max(0, 1 - dt * 10);
			}
			pointer.speed = Math.hypot(pointer.vx, pointer.vy);
			busy = Math.max(0, busy - dt * 0.3);
			if (pointer.present && pointer.speed > 150) {
				const now_heading = Math.atan2(pointer.vy, pointer.vx);
				if (heading !== null && dt > 0) {
					// The turn since last frame, the short way round.
					const turn = Math.atan2(Math.sin(now_heading - heading), Math.cos(now_heading - heading));
					swirl += (turn / dt - swirl) * Math.min(1, dt * 2.5);
				}
				heading = now_heading;
			} else {
				heading = null;
				swirl *= Math.max(0, 1 - dt * 4);
			}
		},
		swirl: () => swirl,
		busy: () => Math.min(1, busy),
		idle_for: () => (performance.now() - last_input) / 1000,
		still_for: () => (performance.now() - last_move) / 1000,
		stop() {
			window.removeEventListener('wheel', on_wheel);
			window.removeEventListener('pointermove', on_move);
			window.removeEventListener('pointerdown', on_move);
			window.removeEventListener('pointerup', on_up);
			document.documentElement.removeEventListener('pointerleave', on_leave);
			window.removeEventListener('keydown', on_key);
		}
	};
}

/**
 * A thing on the page: its centre and size, read again each time it's asked, so it stays
 * right while the page scrolls.
 * @typedef {{ element: Element, undone: boolean }} Spot
 */

const on_screen = (box) => box.bottom > 0 && box.top < innerHeight && box.width > 0 && box.height > 0;

/** Where a spot is now, or null once it's gone. @param {Spot} spot */
export function locate(spot) {
	if (!spot.element.isConnected) return null;
	const box = spot.element.getBoundingClientRect();
	if (!on_screen(box)) return null;
	return { x: box.left + box.width / 2, y: box.top + box.height / 2, width: box.width, height: box.height, left: box.left };
}

/** The first undone thing on screen (a task, today's lesson), or null. @returns {Spot | null} */
export function find_lead_target() {
	for (const element of document.querySelectorAll('[data-wisp-target]')) {
		if (on_screen(element.getBoundingClientRect())) return { element, undone: true };
	}
	return null;
}

/**
 * A few things on the page worth a look, in random order (none inside a quiet place).
 * @param {number} count
 * @returns {Spot[]}
 */
export function find_spots(count) {
	const all = [...document.querySelectorAll('main button, main .add, header nav button')].filter(
		(element) => !element.closest('[data-wisp-quiet]') && on_screen(element.getBoundingClientRect())
	);
	for (let i = all.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[all[i], all[j]] = [all[j], all[i]];
	}
	return all.slice(0, count).map((element) => ({ element, undone: element.closest('[data-wisp-target]') !== null }));
}

/**
 * Something big enough to hide behind (a button, a task), outside any quiet place: the
 * nearest to `near` within reach, or any if `near` is null.
 * @param {{ x: number, y: number } | null} near
 * @returns {Spot | null}
 */
export function find_cover(near) {
	let best = null;
	let best_distance = near ? 420 : Infinity;
	const all = [...document.querySelectorAll('main button, main .add')].filter((element) => {
		if (element.closest('[data-wisp-quiet]')) return false;
		const box = element.getBoundingClientRect();
		return on_screen(box) && box.width >= 44 && box.height >= 36;
	});
	if (!near) return all.length ? { element: all[Math.floor(Math.random() * all.length)], undone: false } : null;
	for (const element of all) {
		const box = element.getBoundingClientRect();
		const distance = Math.hypot(box.left + box.width / 2 - near.x, box.top + box.height / 2 - near.y);
		if (distance < best_distance) {
			best = element;
			best_distance = distance;
		}
	}
	return best ? { element: best, undone: false } : null;
}

/**
 * The things that sit in front of it as it drifts across: buttons, fields, switches, the
 * dock. Read now and then, not every frame.
 * @returns {{ element: HTMLElement, left: number, top: number, right: number, bottom: number }[]}
 */
export function find_obstacles() {
	const found = [];
	for (const element of document.querySelectorAll('main button, main .add, main .segmented, nav.dock')) {
		if (element.closest('.segmented') && element.matches('.segmented button')) continue;
		const box = element.getBoundingClientRect();
		if (on_screen(box)) found.push({ element: /** @type {HTMLElement} */ (element), left: box.left, top: box.top, right: box.right, bottom: box.bottom });
	}
	return found;
}

/**
 * Where it shouldn't wander into right now (a lesson you're working on), or null.
 * @returns {{ left: number, top: number, right: number, bottom: number } | null}
 */
export function find_quiet() {
	const element = document.querySelector('[data-wisp-quiet]');
	if (!element) return null;
	const box = element.getBoundingClientRect();
	return on_screen(box) ? { left: box.left, top: box.top, right: box.right, bottom: box.bottom } : null;
}
