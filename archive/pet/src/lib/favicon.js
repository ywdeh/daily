// The tab icon: your pet, drawn by the same PetCritter as everywhere else (the badge, its
// room, the wardrobe, the people row), so it never looks different. PetCritter is drawn
// once off screen, where its pose and colour come from CSS; those are written onto the
// picture, its pieces are folded in as data, and it's cropped to the pet as a small PNG.
import { mount, unmount, flushSync } from 'svelte';
import Critter from './components/PetCritter.svelte';
import { CANVAS } from './petArt.js';

/** What of the CSS the picture needs once it stands on its own (and what it is anyway). */
const KEEP = { transform: 'none', 'transform-origin': '0px 0px', 'transform-box': 'view-box', 'flood-color': 'rgb(0, 0, 0)' };

/** Pieces as data, once each: a picture made into an image can't fetch them. */
const inlined = new Map();
/** @param {string} url */
function dataUrl(url) {
	if (!inlined.has(url))
		inlined.set(
			url,
			fetch(url)
				.then((r) => r.blob())
				.then(
					(b) =>
						new Promise((ok) => {
							const fr = new FileReader();
							fr.onload = () => ok(fr.result);
							fr.readAsDataURL(b);
						})
				)
		);
	return inlined.get(url);
}

/**
 * The pet as a standalone SVG on its whole painting canvas: same props as PetCritter
 * (feeling, stage, wear, pose…). Browser only.
 * @param {Record<string, any>} props
 */
async function petSvg(props) {
	const host = document.createElement('div');
	host.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none';
	document.body.append(host);
	const c = mount(Critter, { target: host, props: { ...props, size: CANVAS.px, still: true } });
	flushSync();
	const svg = /** @type {SVGSVGElement} */ (host.querySelector('svg'));
	const out = /** @type {SVGSVGElement} */ (svg.cloneNode(true));
	const from = [...svg.querySelectorAll('*')];
	const to = [...out.querySelectorAll('*')];
	from.forEach((el, i) => {
		const cs = getComputedStyle(el);
		const style = Object.entries(KEEP)
			.map(([k, none]) => [k, cs.getPropertyValue(k), none])
			.filter(([, v, none]) => v && v !== none)
			.map(([k, v]) => `${k}:${v}`)
			.join(';');
		to[i].removeAttribute('class');
		if (style) to[i].setAttribute('style', style);
	});
	unmount(c);
	host.remove();
	await Promise.all([...out.querySelectorAll('image')].map(async (im) => im.setAttribute('href', await dataUrl(/** @type {string} */ (im.getAttribute('href'))))));
	out.removeAttribute('class');
	out.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
	out.setAttribute('viewBox', `${CANVAS.x} ${CANVAS.y} ${CANVAS.size} ${CANVAS.size}`);
	return new XMLSerializer().serializeToString(out);
}

/**
 * The pet as a small square PNG: everything it has on, but no wider than a little past its
 * body (so the face stays big enough to tell at tab size).
 * @param {Record<string, any>} props
 */
async function favicon(props, px = 64) {
	const img = new Image();
	img.src = `data:image/svg+xml,${encodeURIComponent(await petSvg(props))}`;
	await img.decode();
	// Where the pet is: the painted pixels, at 2 a unit.
	const k = 2;
	const side = CANVAS.size * k;
	const work = /** @type {CanvasRenderingContext2D} */ (Object.assign(document.createElement('canvas'), { width: side, height: side }).getContext('2d', { willReadFrequently: true }));
	work.drawImage(img, 0, 0, side, side);
	const a = work.getImageData(0, 0, side, side).data;
	let [x0, y0, x1, y1] = [side, side, 0, 0];
	for (let y = 0; y < side; y++)
		for (let x = 0; x < side; x++)
			if (a[(y * side + x) * 4 + 3] > 24) {
				x0 = Math.min(x0, x);
				x1 = Math.max(x1, x);
				y0 = Math.min(y0, y);
				y1 = Math.max(y1, y);
			}
	// In units, wings and staffs held to a little past the body; then square, with room.
	const bx0 = Math.max(x0 / k + CANVAS.x, 2);
	const bx1 = Math.min(x1 / k + CANVAS.x, 118);
	const by0 = y0 / k + CANVAS.y;
	const by1 = y1 / k + CANVAS.y;
	const s = Math.max(bx1 - bx0, by1 - by0) + 10;
	const at = (u, o) => ((u - o) / CANVAS.size) * CANVAS.px;
	const icon = Object.assign(document.createElement('canvas'), { width: px, height: px });
	const g = /** @type {CanvasRenderingContext2D} */ (icon.getContext('2d'));
	g.imageSmoothingQuality = 'high';
	g.drawImage(img, at((bx0 + bx1 - s) / 2, CANVAS.x), at((by0 + by1 - s) / 2, CANVAS.y), at(s, 0), at(s, 0), 0, 0, px, px);
	return icon.toDataURL('image/png');
}

/** Puts the pet on the tab. */
export async function setFavicon(props) {
	const link = /** @type {HTMLLinkElement} */ (document.querySelector('link[rel="icon"]'));
	link.href = await favicon(props);
}
