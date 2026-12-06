// The few ways the wisp reaches into the page: it wears its colour as the page's accent,
// nudges what it bumps into, and pours its colour into things (and takes it back).

/** @type {HTMLElement | null} what holds its colour now */
let infused = null;
/** @type {{ flood: Element, blend: Element, mix: Element } | null} the filter that tints it, made once */
let tint = null;

/**
 * An SVG filter giving whatever it's on the wisp's colour, only where the element itself is
 * drawn (so nothing see-through fills in), mixed in by `amount`. On a dark page it's
 * multiplied in, so the light things (words, marks) become exactly the wisp's colour and
 * the dark stays dark; on a light page, where that would fill whole buttons, each pixel
 * keeps how light it is and takes the colour's hue and saturation instead.
 */
function make_tint() {
	const ns = 'http://www.w3.org/2000/svg';
	const svg = document.createElementNS(ns, 'svg');
	svg.setAttribute('aria-hidden', 'true');
	svg.style.cssText = 'position: absolute; width: 0; height: 0; overflow: hidden';
	svg.innerHTML = `<filter id="wisp_tint" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1">
		<feFlood flood-color="rgb(0 0 0)" result="colour" />
		<feBlend in="colour" in2="SourceGraphic" mode="color" result="tinted" />
		<feComposite in="tinted" in2="SourceGraphic" operator="in" result="kept" />
		<feComposite in="kept" in2="SourceGraphic" operator="arithmetic" k1="0" k2="0" k3="1" k4="0" />
	</filter>`;
	document.body.append(svg);
	return { flood: svg.querySelector('feFlood'), blend: svg.querySelector('feBlend'), mix: svg.querySelector('feComposite[operator="arithmetic"]') };
}

/**
 * Its colour flows into something: at `amount` 1 it fills it, tinting it and everything in
 * it (words, icons, marks); going back down, it fades out of it. 0 gives it back as it was.
 * @param {HTMLElement | null} element
 * @param {number} amount 0…1
 * @param {number[]} rgb
 */
export function infuse(element, amount, rgb) {
	if (infused && (infused !== element || amount < 0.005)) {
		infused.style.removeProperty('filter');
		infused = null;
	}
	if (!element || amount < 0.005) return;
	tint ??= make_tint();
	if (!infused) {
		infused = element;
		element.style.filter = 'url(#wisp_tint)';
	}
	tint.blend.setAttribute('mode', document.documentElement.dataset.theme === 'light' ? 'color' : 'multiply');
	tint.flood.setAttribute('flood-color', `rgb(${rgb[0] | 0} ${rgb[1] | 0} ${rgb[2] | 0})`);
	const k = Math.min(1, amount);
	tint.mix.setAttribute('k2', k.toFixed(3));
	tint.mix.setAttribute('k3', (1 - k).toFixed(3));
}

/** The page's accent becomes the wisp's colour; null gives it back to the theme. @param {number[] | null} rgb */
export function wear_colour(rgb) {
	const root = document.documentElement;
	if (!rgb) return root.style.removeProperty('--accent');
	root.style.setProperty('--accent', `rgb(${rgb[0] | 0} ${rgb[1] | 0} ${rgb[2] | 0})`);
}

/**
 * Nudges `element`, or whatever sits under the point, the way the wisp was going.
 * @param {{ x: number, y: number, dx: number, dy: number, element?: Element }} knock
 */
export function bump_element({ x, y, dx, dy, element }) {
	const under = element ?? document.elementFromPoint(x, y)?.closest('button, li, h1, .add, .chip, p');
	if (!under || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	under.animate(
		[{ translate: '0 0' }, { translate: `${dx * 6}px ${dy * 6}px` }, { translate: `${-dx * 2}px ${-dy * 2}px` }, { translate: '0 0' }],
		{ duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
	);
}
