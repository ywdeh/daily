// The pet's pictures: one hand-painted PNG per piece in ./pet-art (see its README), all on
// one canvas so they stack without gaps. A piece named `….tint.png` is painted in greys and
// takes the pet's colour (PetCritter's tint filter).

const files = import.meta.glob(['./pet-art/**/*.png', '!./pet-art/_*'], { query: '?url', import: 'default', eager: true });

/** The canvas, in the pet's units: its 120 with 30 to spare on every side, for wings,
 *  staffs and halos. Painted at 4 pixels a unit: 720 × 720. */
export const CANVAS = { x: -30, y: -30, size: 180, px: 720 };

/** @type {Record<string, { url: string, tint: boolean }>} e.g. ART['items/hood'] */
export const ART = {};
for (const [path, url] of Object.entries(files)) {
	const name = path.slice('./pet-art/'.length, -'.png'.length);
	const tint = name.endsWith('.tint');
	ART[tint ? name.slice(0, -'.tint'.length) : name] = { url: /** @type {string} */ (url), tint };
}
