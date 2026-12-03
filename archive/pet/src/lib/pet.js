// The pet: a small creature that lives on how you look after yourself. Ticking routines,
// finishing tasks and lessons and saying how your day is earn Care (stored as
// `treats`); Care is given to the pet, and buys it clothes and colours. It never dies:
// left without care it freezes, and one point of Care thaws it.
//
// Stats aren't ticked down on a timer: they're stored with the moment they were true
// (`at`) and worked out from there whenever they're read, so nothing is saved until
// you actually do something.

/**
 * Points lost per hour: full to empty in two days (food), a day and a half (water, joy)
 * and a day (time together).
 */
// One need, really: every stat falls at the same pace (full to empty in two days) and one
// point of Care tops them all up together, so the pet's page has a single meter.
export const FOOD_PER_HOUR = 100 / 48;
export const WATER_PER_HOUR = FOOD_PER_HOUR;
export const JOY_PER_HOUR = FOOD_PER_HOUR;
export const FUN_PER_HOUR = FOOD_PER_HOUR;
/** What one point of Care gives. */
export const GIVE = 35;
export const FEED = 35;
export const PET = 30;
/** Fresh water is free: a bowl fills it this much. */
export const WATER = 40;
/** A wish come true: this much joy. */
export const WISH_JOY = 25;

/**
 * When it sleeps, by the clock here: lights off, and it can't be fed, petted or played
 * with till it wakes (dressing it is fine). You can move its hours to suit your day.
 */
export const SLEEP = { from: 22, to: 7 };
/** @param {number} hour 0–23 @param {{ from: number, to: number }} s */
export const asleepAt = (hour, s = SLEEP) => (s.from > s.to ? hour >= s.from || hour < s.to : hour >= s.from && hour < s.to);
export const MAX_TREATS = 999;
/** Practice sessions a day that earn a treat. */
export const PRACTICE_PAID = 3;

/** Care given (treats spent) to grow into each stage. */
export const STAGES = [
	{ id: 0, at: 0, label: 'little' },
	{ id: 1, at: 12, label: 'growing' },
	{ id: 2, at: 45, label: 'grown' }
];

/**
 * What it can wear. Free things are everyone's from the start; the rest cost leaves,
 * bought once and kept. Colours use the hub's own accents (`accent`), so they sit right
 * in both themes. It starts out grey (stone), whatever the hub's accent.
 * @type {{ id: string, slot: 'color' | 'head' | 'neck' | 'face' | 'back', label: string, price: number, accent?: string }[]}
 */
export const WARDROBE = [
	{ id: 'c-none', slot: 'color', label: 'stone', price: 0, accent: 'none' },
	{ id: 'c-sage', slot: 'color', label: 'sage', price: 0, accent: 'sage' },
	{ id: 'c-sky', slot: 'color', label: 'sky', price: 0, accent: 'sky' },
	{ id: 'c-petal', slot: 'color', label: 'petal', price: 8, accent: 'petal' },
	{ id: 'c-iris', slot: 'color', label: 'iris', price: 8, accent: 'iris' },
	{ id: 'c-amber', slot: 'color', label: 'amber', price: 8, accent: 'amber' },
	{ id: 'c-lichen', slot: 'color', label: 'lichen', price: 10, accent: 'lichen' },
	{ id: 'c-plum', slot: 'color', label: 'plum', price: 10, accent: 'plum' },
	{ id: 'c-ember', slot: 'color', label: 'ember', price: 10, accent: 'ember' },
	{ id: 'c-wheat', slot: 'color', label: 'wheat', price: 12, accent: 'wheat' },
	// A little forest-and-magic wardrobe: vines and leaves, moss and mushrooms, runes,
	// glowing stones and the odd adventurer's kit.
	{ id: 'vinecrown', slot: 'head', label: 'vine circlet', price: 0 },
	{ id: 'mushroom', slot: 'head', label: 'toadstool cap', price: 8 },
	{ id: 'bloom', slot: 'head', label: 'bloom wreath', price: 10 },
	{ id: 'hood', slot: 'head', label: 'ranger hood', price: 12 },
	{ id: 'antlers', slot: 'head', label: 'mossy antlers', price: 14 },
	{ id: 'wizard', slot: 'head', label: 'starry hat', price: 15 },
	{ id: 'circlet', slot: 'head', label: 'moon circlet', price: 18 },
	{ id: 'wisps', slot: 'head', label: 'will-o’-wisps', price: 20 },
	{ id: 'elfcrown', slot: 'head', label: 'golden leaf crown', price: 25 },
	{ id: 'acorn', slot: 'head', label: 'acorn cap', price: 6 },
	{ id: 'leafbrella', slot: 'head', label: 'leaf parasol', price: 12 },
	{ id: 'horns', slot: 'head', label: 'dragon horns', price: 20 },
	{ id: 'frostcrown', slot: 'head', label: 'frost crown', price: 22 },
	{ id: 'phoenix', slot: 'head', label: 'phoenix crest', price: 24 },
	{ id: 'helm', slot: 'head', label: 'knight helm', price: 18 },
	{ id: 'halo', slot: 'head', label: 'halo', price: 22 },
	{ id: 'ivy', slot: 'neck', label: 'ivy garland', price: 0 },
	{ id: 'beads', slot: 'neck', label: 'rune beads', price: 6 },
	{ id: 'amulet', slot: 'neck', label: 'moonstone amulet', price: 10 },
	{ id: 'mantle', slot: 'neck', label: 'leaf mantle', price: 12 },
	// Crystals on a string, one at a time: four colours and a prismatic one that shifts hue.
	{ id: 'pendant', slot: 'neck', label: 'rose crystal', price: 14, gem: 'rose' },
	{ id: 'pendant-sky', slot: 'neck', label: 'sky crystal', price: 14, gem: 'sky' },
	{ id: 'pendant-moss', slot: 'neck', label: 'moss crystal', price: 14, gem: 'moss' },
	{ id: 'pendant-sun', slot: 'neck', label: 'sun crystal', price: 14, gem: 'sun' },
	{ id: 'pendant-prism', slot: 'neck', label: 'prism crystal', price: 30, gem: 'prism' },
	{ id: 'acorns', slot: 'neck', label: 'acorn necklace', price: 6 },
	{ id: 'moss', slot: 'neck', label: 'moss scarf', price: 8 },
	{ id: 'vinebow', slot: 'neck', label: 'vine bow', price: 10 },
	{ id: 'tooth', slot: 'neck', label: 'dragon tooth', price: 16 },
	{ id: 'stole', slot: 'neck', label: 'arcane stole', price: 12 },
	{ id: 'potions', slot: 'neck', label: 'potion bandolier', price: 14 },
	{ id: 'sparkles', slot: 'face', label: 'fairy dust', price: 0 },
	{ id: 'rune', slot: 'face', label: 'glowing rune', price: 8 },
	{ id: 'elfears', slot: 'face', label: 'elf ears', price: 10 },
	{ id: 'lens', slot: 'face', label: 'seeing lens', price: 12 },
	{ id: 'leafmask', slot: 'face', label: 'leaf mask', price: 14 },
	{ id: 'earflower', slot: 'face', label: 'flower behind the ear', price: 6 },
	{ id: 'warpaint', slot: 'face', label: 'leaf war paint', price: 8 },
	{ id: 'crescent', slot: 'face', label: 'crescent mark', price: 10 },
	{ id: 'stareyes', slot: 'face', label: 'starry eyes', price: 16 },
	{ id: 'arcane', slot: 'face', label: 'arcane marks', price: 10 },
	{ id: 'gloweyes', slot: 'face', label: 'glowing eyes', price: 14 },
	{ id: 'beard', slot: 'face', label: 'wizard beard', price: 12 },
	{ id: 'thirdeye', slot: 'face', label: 'third eye', price: 18 },
	{ id: 'satchel', slot: 'back', label: 'satchel', price: 0 },
	{ id: 'vines', slot: 'back', label: 'living vines', price: 10 },
	{ id: 'sword', slot: 'back', label: 'wooden sword', price: 12 },
	{ id: 'cloak', slot: 'back', label: 'ranger cloak', price: 14 },
	{ id: 'staff', slot: 'back', label: 'vine staff', price: 16 },
	{ id: 'crystalstaff', slot: 'back', label: 'crystal staff', price: 20 },
	{ id: 'wings', slot: 'back', label: 'fairy wings', price: 22 },
	{ id: 'shield', slot: 'back', label: 'leaf shield', price: 10 },
	{ id: 'quiver', slot: 'back', label: 'quiver of arrows', price: 12 },
	{ id: 'lantern', slot: 'back', label: 'firefly lantern', price: 16 },
	{ id: 'tail', slot: 'back', label: 'dragon tail', price: 18 },
	{ id: 'dragonwings', slot: 'back', label: 'dragon wings', price: 26 },
	{ id: 'spellbook', slot: 'back', label: 'floating spellbook', price: 16 },
	{ id: 'cape', slot: 'back', label: 'royal cape', price: 18 },
	{ id: 'lute', slot: 'back', label: 'bard’s lute', price: 14 },
	{ id: 'phoenixwings', slot: 'back', label: 'phoenix wings', price: 28 }
];
export const ITEM = Object.fromEntries(WARDROBE.map((w) => [w.id, w]));

/**
 * Its taste: every thing to wear belongs to one style. A pet grows a favourite (see
 * traitsOf), likes being dressed in it, and now and then wishes for something in it.
 */
export const STYLES = {
	forest: { label: 'forest things', ids: ['vinecrown', 'mushroom', 'antlers', 'acorn', 'leafbrella', 'ivy', 'mantle', 'acorns', 'moss', 'vinebow', 'pendant-moss', 'leafmask', 'warpaint', 'vines', 'staff', 'shield'] },
	fae: { label: 'fae things', ids: ['bloom', 'elfcrown', 'halo', 'wisps', 'frostcrown', 'pendant', 'pendant-prism', 'earflower', 'sparkles', 'elfears', 'stareyes', 'wings'] },
	arcane: { label: 'arcane things', ids: ['wizard', 'circlet', 'beads', 'amulet', 'pendant-sky', 'stole', 'rune', 'lens', 'crescent', 'arcane', 'thirdeye', 'beard', 'spellbook', 'potions', 'crystalstaff'] },
	adventure: { label: 'adventuring gear', ids: ['hood', 'helm', 'satchel', 'sword', 'cloak', 'quiver', 'lantern', 'lute', 'cape'] },
	dragon: { label: 'dragon things', ids: ['horns', 'phoenix', 'tooth', 'pendant-sun', 'gloweyes', 'tail', 'dragonwings', 'phoenixwings'] }
};
/** @type {Record<string, string>} */
export const STYLE = Object.fromEntries(Object.entries(STYLES).flatMap(([s, v]) => v.ids.map((id) => [id, s])));
export const SLOTS = /** @type {const} */ (['color', 'head', 'neck', 'face', 'back']);

/**
 * Where each thing sits. Things in different places combine freely (a hood and horns, a
 * scarf and an amulet, wings and a sword); two in the same place don't, so putting one
 * on takes the other off.
 */
const LAYERS = {
	hat: ['vinecrown', 'mushroom', 'bloom', 'hood', 'wizard', 'circlet', 'elfcrown', 'acorn', 'leafbrella', 'helm', 'frostcrown', 'phoenix'],
	horns: ['antlers', 'horns'],
	float: ['wisps', 'halo'],
	// Round the neck; a charm on a string hangs from one of these when it's on.
	wrap: ['ivy', 'mantle', 'moss', 'stole'],
	// What hangs in the middle of the chest: only one fits there.
	chain: ['beads', 'amulet', 'pendant', 'pendant-sky', 'pendant-moss', 'pendant-sun', 'pendant-prism', 'acorns', 'tooth', 'vinebow'],
	eyes: ['lens', 'leafmask', 'stareyes', 'gloweyes'],
	brow: ['rune', 'crescent', 'thirdeye'],
	cheeks: ['sparkles', 'warpaint', 'arcane'],
	mouth: ['beard'],
	ears: ['elfears'],
	flower: ['earflower'],
	wings: ['wings', 'dragonwings', 'phoenixwings'],
	cloak: ['cloak', 'cape'],
	// These three share one strap across the chest (drawn once), so all can go on together.
	bag: ['satchel'],
	quiver: ['quiver'],
	bandolier: ['potions'],
	hand: ['sword', 'staff', 'crystalstaff', 'lantern', 'lute'],
	offhand: ['shield', 'spellbook'],
	vines: ['vines'],
	tail: ['tail']
};
/** @type {Record<string, string>} */
export const LAYER = Object.fromEntries(Object.entries(LAYERS).flatMap(([l, ids]) => ids.map((id) => [id, l])));

/** `on` with `id` put on: whatever sat in the same place comes off. */
export const putOn = (on, id) => [...on.filter((x) => LAYER[x] !== LAYER[id]), id];

const emptyWear = () => ({ color: 'c-none', on: /** @type {string[]} */ ([]) });

export function emptyPet() {
	return {
		name: '',
		food: 80,
		water: 80,
		joy: 80,
		fun: 60, // time together: playing, poking, calling it over
		at: Date.now(),
		born: Date.now(), // seeds the little things that make each pet its own
		sleep: { ...SLEEP },
		// What it's lived through, which shapes its character as it grows (traitsOf).
		log: { feeds: 0, waters: 0, pats: 0, plays: 0, frozen: 0 },
		seen: /** @type {Record<string, number>} */ ({}), // styles it was dressed in, when cared for
		traits: /** @type {Traits | null} */ (null), // settled when it grows, refined when grown
		wish: /** @type {Wish | null} */ (null),
		treats: 3, // something to start with
		care: 0, // treats ever spent: how it grows
		day: '', // the day `got` and `earned` are for
		got: [], // what already paid today, so doing it again pays nothing
		earned: 0, // treats earned today
		paid: [], // tasks that ever paid, so un-ticking and re-ticking one pays once
		owned: [], // bought clothes and colours (free ones aren't listed)
		wear: emptyWear(), // its colour, and the things it has on (one per place, see LAYERS)
		roam: true // wanders along the bottom of the page
	};
}

/**
 * Only things it owns, one per place; the colour always set. Also reads the older shape
 * (one id per slot: `{ head, neck, face, back }`).
 */
function cleanWear(wear, owned) {
	const out = emptyWear();
	const mine = (id) => ITEM[id] && (ITEM[id].price === 0 || owned.includes(id));
	if (ITEM[wear?.color]?.slot === 'color' && mine(wear.color)) out.color = wear.color;
	const ids = Array.isArray(wear?.on) ? wear.on : SLOTS.slice(1).map((s) => wear?.[s]);
	for (const id of ids) if (LAYER[id] && mine(id)) out.on = putOn(out.on, id);
	return out;
}

/** Anything missing filled in; anything odd made sane. */
export function upgradePet(p) {
	const d = emptyPet();
	if (!p || typeof p !== 'object') return d;
	const num = (v, lo, hi, def) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def);
	const owned = Array.isArray(p.owned) ? p.owned.filter((id) => ITEM[id]?.price > 0) : [];
	const hour = (v, def) => (Number.isInteger(v) && v >= 0 && v < 24 ? v : def);
	const sleep = { from: hour(p.sleep?.from, SLEEP.from), to: hour(p.sleep?.to, SLEEP.to) };
	const log = Object.fromEntries(Object.keys(d.log).map((k) => [k, num(p.log?.[k], 0, Infinity, 0)]));
	const seen = Object.fromEntries(Object.keys(STYLES).map((s) => [s, num(p.seen?.[s], 0, Infinity, 0)]));
	const tr = p.traits;
	const traits = tr && STYLES[tr.taste] ? { brave: num(tr.brave, -1, 1, 0), playful: num(tr.playful, -1, 1, 0), taste: tr.taste } : null;
	const wi = p.wish;
	const wish = wi && typeof wi.day === 'string' ? { day: wi.day, until: String(wi.until ?? wi.day), id: ITEM[wi.id] ? wi.id : null, kind: wi.kind === 'get' ? 'get' : 'wear', done: !!wi.done } : null;
	return {
		...d,
		...p,
		name: String(p.name ?? '').slice(0, 24),
		food: num(p.food, 0, 100, d.food),
		water: num(p.water, 0, 100, d.water),
		joy: num(p.joy, 0, 100, d.joy),
		fun: num(p.fun, 0, 100, d.fun),
		at: num(p.at, 0, Infinity, d.at),
		born: num(p.born, 0, Infinity, num(p.at, 0, Infinity, d.born)),
		sleep: sleep.from === sleep.to ? { ...SLEEP } : sleep,
		log,
		seen,
		traits,
		wish: /** @type {Wish | null} */ (wish),
		treats: num(p.treats, 0, MAX_TREATS, d.treats),
		care: num(p.care, 0, Infinity, 0),
		got: Array.isArray(p.got) ? p.got : [],
		earned: num(p.earned, 0, Infinity, 0),
		paid: Array.isArray(p.paid) ? p.paid : [],
		owned: owned,
		wear: cleanWear(p.wear, owned),
		roam: p.roam !== false
	};
}

/**
 * How it is right now. Once food runs out it freezes, and joy stops falling with it.
 * Water, joy and time together stop falling with it.
 * @returns {Vitals}
 */
export function vitals(p, now = Date.now()) {
	const hours = Math.max(0, (now - p.at) / 3_600_000);
	const live = Math.min(hours, p.food / FOOD_PER_HOUR);
	const food = Math.max(0, p.food - hours * FOOD_PER_HOUR);
	const water = Math.max(0, (p.water ?? 80) - live * WATER_PER_HOUR);
	const joy = Math.max(0, p.joy - live * JOY_PER_HOUR);
	const fun = Math.max(0, (p.fun ?? 60) - live * FUN_PER_HOUR);
	return { food, water, joy, fun, frozen: food <= 0, level: Math.min(food, water, joy, fun) };
}
/** @typedef {{ food: number, water: number, joy: number, fun: number, frozen: boolean, level: number }} Vitals */

/**
 * Where Care comes from: looking after yourself in the hub. Each pays once a day
 * (see hub.svelte.js, #earn). Shown on the pet's page.
 */
export const EARN = [
	{ what: 'a routine done', n: 1 },
	{ what: 'a task finished', n: 1 },
	{ what: 'saying how your day is', n: 1 },
	{ what: 'a new lesson', n: 2 },
	{ what: 'a practice session', n: 1 },
	{ what: 'everything done for the day', n: 2 }
];

/** One line about how it's doing, per feeling (English; translated where it's shown). */
export const LINES = {
	frozen: '{name} froze while you were away. some care will warm them up',
	sleepy: '{name} is asleep. see you in the morning',
	hungry: '{name} could use some care',
	thirsty: '{name} could use some care',
	lonely: '{name} could use some care',
	bored: '{name} could use some care',
	comfort: '{name} is staying close today',
	happy: '{name} is happy',
	okay: '{name} is doing fine'
};

// ---------------- character ----------------
// A little pet is still finding out who it is. When it grows (and again when it's grown)
// its character settles from how it's been looked after: lots of pats and play make it
// brave, being left to freeze makes it shy; playing often makes it playful, quiet care
// makes it calm. Its taste is the style it was most often dressed in when cared for.
// A pinch of its own (from when it was born) means two pets never turn out quite alike.

/** @typedef {{ brave: number, playful: number, taste: string }} Traits */
/** @typedef {{ day: string, until: string, id: string | null, kind: 'get' | 'wear', done: boolean }} Wish */

/** A steady random number in [0, 1) for this seed and key. */
export function seeded(seed, key = '') {
	let h = 2166136261 ^ Math.floor(seed);
	for (const c of String(key)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
	h = Math.imul(h ^ (h >>> 15), 2246822507);
	h = Math.imul(h ^ (h >>> 13), 3266489909);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** @returns {Traits} */
export function traitsOf(p) {
	const l = p.log;
	const cared = Math.max(8, l.feeds + l.waters / 2 + l.pats);
	const lean = (k) => (seeded(p.born, k) - 0.5) * 0.5;
	const clamp = (x) => Math.max(-1, Math.min(1, Math.round(x * 100) / 100));
	const brave = clamp(((l.pats + l.plays / 6 - l.frozen * 5) / cared - 0.4) * 2.5 + lean('brave'));
	const playful = clamp((l.plays / (cared * 2) - 0.35) * 2.5 + lean('playful'));
	const styles = Object.keys(STYLES);
	const most = Math.max(0, ...styles.map((s) => p.seen?.[s] ?? 0));
	const top = styles.filter((s) => most > 0 && p.seen[s] === most);
	const pool = top.length ? top : styles;
	return { brave, playful, taste: pool[Math.floor(seeded(p.born, 'taste') * pool.length)] };
}
/** Words for a trait: brave, shy or in between; playful, calm or in between. */
export const braveryOf = (t) => (!t ? null : t.brave >= 0.25 ? 'brave' : t.brave <= -0.25 ? 'shy' : 'curious');
export const playOf = (t) => (!t ? null : t.playful >= 0.25 ? 'playful' : t.playful <= -0.25 ? 'calm' : 'easygoing');

/**
 * How much it likes its outfit, 0–100: things in its style count most, anything worn a
 * little, and a wish come true today a lot. Before it has a taste, anything worn counts.
 */
export function styleOf(wear, traits, wish, today) {
	let n = 0;
	for (const id of wear.on ?? []) n += !traits ? 20 : STYLE[id] === traits.taste ? 30 : 8;
	if (wish?.done && wish.day <= today && wish.until >= today) n += 30;
	return Math.min(100, n);
}

/**
 * Today's wish, if it has one: something in its style it doesn't own yet (kept a few days,
 * to save up for), or something it owns and would like to wear. Not every day, and only
 * once it has a taste. The same day always gives the same wish.
 * @returns {Wish}
 */
export function wishFor(p, today, owns) {
	const none = { day: today, until: today, id: null, kind: /** @type {const} */ ('wear'), done: false };
	if (!p.traits || seeded(p.born, today) > 0.7) return none;
	const r = (k) => seeded(p.born, today + k);
	const wearable = WARDROBE.filter((w) => w.slot !== 'color');
	const pickFrom = (list) => {
		const mine = list.filter((w) => STYLE[w.id] === p.traits.taste);
		const from = mine.length && r('style') < 0.75 ? mine : list;
		return from.length ? from[Math.floor(r('pick') * from.length)].id : null;
	};
	const notYet = wearable.filter((w) => !owns(w.id));
	const idle = wearable.filter((w) => owns(w.id) && !p.wear.on.includes(w.id));
	const get = notYet.length && (r('kind') < 0.55 || !idle.length);
	const id = pickFrom(get ? notYet : idle);
	if (!id) return none;
	const until = get ? addDaysKey(today, 4) : today;
	return { day: today, until, id, kind: get ? 'get' : 'wear', done: false };
}
/** 'YYYY-MM-DD' plus n days. */
function addDaysKey(key, n) {
	const d = new Date(`${key}T12:00:00`);
	d.setDate(d.getDate() + n);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** What it wishes for, in words (English; translated where shown). */
export const WISH_LINES = {
	get: '{name} keeps thinking about the {item}',
	wear: '{name} would love to wear the {item} today',
	done: '{name} loves the {item}'
};

export const stageOf =(care) => [...STAGES].reverse().find((s) => care >= s.at) ?? STAGES[0];

/**
 * One word for how it's doing, in order of what matters most.
 * @param {Vitals} v
 * @param {number} hour 0–23, here
 * @param {number | null} mood your mood today, 1–6
 * @param {{ from: number, to: number }} [sleep] its hours asleep
 * @returns {Feeling}
 */
export function feelingOf(v, hour, mood, sleep = SLEEP) {
	if (v.frozen) return 'frozen';
	if (asleepAt(hour, sleep)) return 'sleepy';
	if (v.food < 25) return 'hungry';
	if (v.water < 25) return 'thirsty';
	if (v.joy < 25) return 'lonely';
	if (v.fun < 20) return 'bored';
	if (mood != null && (mood <= 2 || mood === 6)) return 'comfort'; // a rough or sick day: it stays close
	if (v.food >= 55 && v.water >= 55 && v.joy >= 55) return 'happy';
	return 'okay';
}
/** @typedef {'frozen' | 'sleepy' | 'hungry' | 'thirsty' | 'lonely' | 'bored' | 'comfort' | 'happy' | 'okay'} Feeling */
