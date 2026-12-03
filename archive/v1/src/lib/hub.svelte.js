// Client state for the whole hub. Every change is optimistic (instant UI);
// a debounced save pushes the snapshot to the server in the background.
import { getContext, setContext } from 'svelte';
import { addDays, diffDays, todayKey, weekday } from './dates.js';
import { upgradeLearn, emptyLearn, emptyProgress, NO_PROGRESS, lastUsed } from './learn/progress.js';
import { COURSES, COURSE_LIST, FIRST_COURSE, courseOf } from './learn/courses/index.js';
import { t } from './i18n.svelte.js';
import { emptyPet, upgradePet, vitals, GIVE, FEED, PET, WATER, WISH_JOY, MAX_TREATS, PRACTICE_PAID, ITEM, STYLE, putOn, asleepAt, stageOf, traitsOf, wishFor } from './pet.js';

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
/** Mood 1–5 → accent, red to light blue: rough ember, low amber, okay wheat, good sage, perfect sky. */
export const MOOD_ACCENT = { 1: 'ember', 2: 'amber', 3: 'wheat', 4: 'sage', 5: 'sky', 6: 'plum' }; // 6 = sick
/**
 * The "dynamic" accent through the day: amber in the morning, wheat at midday, sage in
 * the afternoon, sky in the evening and plum at night. @param {number} hour 0–23
 */
export const dayAccent = (hour) => (hour < 5 ? 'plum' : hour < 11 ? 'amber' : hour < 14 ? 'wheat' : hour < 18 ? 'sage' : hour < 22 ? 'sky' : 'plum');

/** "Glass of water x8" (or ×8, or "8x glass of water") → { title: 'Glass of water', goal: 8 }. */
export function parseGoal(text) {
	let title = text.trim();
	let goal = 1;
	const end = title.match(/\s*[x×]\s*(\d{1,2})$/i);
	const start = title.match(/^(\d{1,2})\s*[x×]\s+/i);
	if (end) {
		goal = +end[1];
		title = title.slice(0, end.index).trim();
	} else if (start) {
		goal = +start[1];
		title = title.slice(start[0].length).trim();
	}
	return { title: title || text.trim(), goal: Math.max(1, Math.min(99, goal)) };
}
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

// ---------------- built-in defaults ----------------
// These live here, not in anyone's saved hub, so they can be changed at any time:
// what's saved is only what each person made or changed themselves.

/**
 * Shown while your routine list is empty. The first time you tick, edit, move or
 * delete one, they become your own list; adding a routine of your own replaces them.
 */
export const STARTER_ROUTINES = [
	{ id: 'starter-stretch', title: 'stretch' },
	{ id: 'starter-water', title: 'drink a glass of water', goal: 2 }
];
/** Settings anyone gets until they pick otherwise. Only differences from these are saved. */
// Match device, match mood, English, lessons with sound, small sounds across the site.
export const DEFAULT_SETTINGS = { name: '', theme: 'system', accent: 'mood', lang: 'en', sound: true, sfx: true };

/** Only the settings that differ from the defaults; the rest follow the defaults. */
const ownSettings = (s) => Object.fromEntries(Object.entries(s).filter(([k, v]) => DEFAULT_SETTINGS[k] !== v));

export function defaultState() {
	return {
		version: 1,
		settings: { ...DEFAULT_SETTINGS },
		routines: [], // empty shows STARTER_ROUTINES
		completions: {},
		counts: {}, // counted routines: counts[day][routineId] = times done
		tasks: [],
		journal: {},
		notes: [], // the welcome note is built in (see about.js), not stored
		learn: emptyLearn(FIRST_COURSE), // the courses: see learn/progress.js
		pet: emptyPet() // see pet.js
	};
}

/** Drop counts left behind by routines that were deleted. */
function pruneCounts(counts, routines) {
	const ids = new Set(routines.map((r) => r.id));
	const out = {};
	for (const [day, byId] of Object.entries(counts ?? {})) {
		const kept = Object.fromEntries(Object.entries(byId).filter(([id]) => ids.has(id)));
		if (Object.keys(kept).length) out[day] = kept;
	}
	return out;
}

/** The welcome note used to be stored in each account; it's built in now, so old copies go. */
const isOldWelcome = (n) =>
	String(n?.title ?? '').trim().toLowerCase() === 'welcome to your hub' &&
	String(n?.body ?? '').trim().toLowerCase().startsWith('this is your space');

function normalize(s) {
	const d = defaultState();
	if (!s || typeof s !== 'object') return d;
	const { rev: _rev, focus: _focus, ...rest } = s; // the revision lives on the Hub; focus minutes are gone
	return {
		...d,
		...rest,
		settings: { ...d.settings, ...(s.settings ?? {}) },
		routines: s.routines ?? [],
		completions: s.completions ?? {},
		counts: pruneCounts(s.counts, s.routines ?? []),
		tasks: s.tasks ?? [],
		journal: s.journal ?? {},
		notes: (s.notes ?? []).filter((n) => !isOldWelcome(n)),
		learn: upgradeLearn(s.learn, FIRST_COURSE),
		pet: upgradePet(s.pet)
	};
}

export class Hub {
	data = $state(defaultState());
	/**
	 * paused: another tab took over. stale: someone else saved first; reload to continue.
	 * @type {'saved' | 'saving' | 'error' | 'paused' | 'stale'}
	 */
	status = $state('saved');
	today = $state(todayKey());
	/** The hour here, 0–23, kept current while the tab is open (sync.svelte.js). */
	hour = $state(new Date().getHours());
	/** @type {{ id: string, name: string, guest: boolean }} */
	account = $state(/** @type {any} */ (null));
	/** The server revision our data is based on. */
	rev = 0;
	/** @type {import('./server/presence.js').Person[]} Everyone else, in brief. */
	people = $state([]);

	#timer = 0;
	#dirty = false;
	/** @type {Promise<void> | null} */
	#inflight = null;
	/** What was last stored, so a save that would change nothing is skipped. */
	#last = '';

	constructor(initial, account, people = []) {
		this.account = account;
		this.people = people;
		this.data = normalize(initial);
		// The guest's name is fixed; a brand-new account starts out greeted by its name.
		if (account?.guest || (!initial && account)) this.data.settings.name = account.name;
		this.rev = initial?.rev ?? 0;
		// Save straight away when there's nothing stored yet, or when loading cleaned
		// something up (an old stored welcome note), so the server copy matches too.
		this.isNew = !initial || !!initial.notes?.some(isOldWelcome);
		if (!this.isNew && !account?.guest) this.#last = JSON.stringify(this.#saved());
	}

	/** The accent in use: the one chosen, or with "dynamic" the one for this time of day. */
	get accent() {
		const chosen = this.data.settings.accent;
		return chosen === 'mood' ? this.dayAccent : chosen; // stored as 'mood', shown as dynamic
	}
	/** The accent for this time of day (see dayAccent). */
	get dayAccent() {
		return dayAccent(this.hour);
	}

	/** True once this tab may no longer save. */
	get halted() {
		return this.status === 'paused' || this.status === 'stale';
	}

	// ---------------- routines ----------------
	/** The built-in starters, as they'd look today, in the current language. */
	starters = $derived(
		STARTER_ROUTINES.map((s) => ({ ...s, title: t(s.title), days: [...ALL_DAYS], createdAt: this.today }))
	);
	/** Your routines, or the starters while you have none. Read this, never data.routines. */
	get routines() {
		return this.data.routines.length ? this.data.routines : this.starters;
	}
	/** True while the list shows the starters: they look like placeholders until one is used. */
	get placeholders() {
		return !this.data.routines.length;
	}
	/** About to change a starter: from here on they're your own list, saved as they are now. */
	#own() {
		if (this.data.routines.length) return;
		this.data.routines = this.starters.map((r) => ({ ...r, days: [...r.days] }));
		// A starter used once, removed, then used again starts clean: drop its old ticks.
		const ids = new Set(this.starters.map((r) => r.id));
		for (const [key, list] of Object.entries(this.data.completions)) {
			const kept = list.filter((id) => !ids.has(id));
			if (kept.length) this.data.completions[key] = kept;
			else delete this.data.completions[key];
		}
		for (const [key, day] of Object.entries(this.data.counts)) {
			for (const id of ids) delete day[id];
			if (!Object.keys(day).length) delete this.data.counts[key];
		}
	}
	routinesFor(key) {
		const wd = weekday(key);
		return this.routines.filter((r) => r.days.includes(wd) && r.createdAt <= key);
	}
	/** How many times a day a routine should happen. 1 = a plain checkbox. */
	goalOf(id) {
		return this.routines.find((r) => r.id === id)?.goal ?? 1;
	}
	/** Times a counted routine was done that day. */
	count(id, key) {
		if (this.placeholders) return 0; // fresh every time, even if one was used before
		return this.data.counts[key]?.[id] ?? 0;
	}
	setCount(id, key, n) {
		this.#own();
		n = Math.max(0, Math.min(99, Math.round(n)));
		const day = (this.data.counts[key] ??= {});
		if (n) day[id] = n;
		else {
			delete day[id];
			if (!Object.keys(day).length) delete this.data.counts[key];
		}
		this.#routinePays(id, key);
	}
	/** Add (or remove, with -1) one; returns the new count. */
	bump(id, key, delta = 1) {
		this.setCount(id, key, this.count(id, key) + delta);
		return this.count(id, key);
	}
	isDone(id, key) {
		if (this.placeholders) return false;
		const ticked = this.data.completions[key]?.includes(id) ?? false;
		const goal = this.goalOf(id);
		if (goal <= 1) return ticked || this.count(id, key) > 0;
		// Days ticked before the routine had a goal still count as done.
		const n = this.data.counts[key]?.[id];
		return n === undefined ? ticked : n >= goal;
	}
	toggleRoutine(id, key) {
		this.#own();
		const list = this.data.completions[key] ?? [];
		const i = list.indexOf(id);
		if (i === -1) this.data.completions[key] = [...list, id];
		else {
			const next = list.filter((x) => x !== id);
			if (next.length) this.data.completions[key] = next;
			else delete this.data.completions[key];
		}
		this.#routinePays(id, key);
		return i === -1;
	}
	addRoutine(title, days = ALL_DAYS, key = this.today, goal = 1) {
		const createdAt = key < this.today ? key : this.today;
		const routine = { id: uid(), title: title.trim(), days: [...days].sort(), createdAt, ...(goal > 1 ? { goal } : {}) };
		this.data.routines.push(routine);
		return routine;
	}
	updateRoutine(id, patch) {
		this.#own();
		const r = this.data.routines.find((x) => x.id === id);
		if (r) Object.assign(r, patch);
	}
	/** Returns an undo function. */
	removeRoutine(id) {
		this.#own();
		const idx = this.data.routines.findIndex((x) => x.id === id);
		if (idx === -1) return () => {};
		const [removed] = this.data.routines.splice(idx, 1);
		return () => this.data.routines.splice(idx, 0, removed);
	}
	moveRoutine(from, to) {
		if (from === to) return;
		this.#own();
		const [r] = this.data.routines.splice(from, 1);
		this.data.routines.splice(to, 0, r);
	}
	progress(key) {
		const list = this.routinesFor(key);
		const done = list.filter((r) => this.isDone(r.id, key)).length;
		return { done, total: list.length, ratio: list.length ? done / list.length : 0 };
	}
	/** Consecutive scheduled days completed. Today only counts once it's ticked. */
	streak(routine) {
		let n = 0;
		let key = this.today;
		if (!this.isDone(routine.id, key)) key = addDays(key, -1);
		for (let i = 0; i < 730 && key >= routine.createdAt; i++, key = addDays(key, -1)) {
			if (!routine.days.includes(weekday(key))) continue;
			if (this.isDone(routine.id, key)) n++;
			else break;
		}
		return n;
	}
	/** Per-day status for the last `days` days, oldest first. */
	history(routine, days = 35) {
		return Array.from({ length: days }, (_, i) => {
			const key = addDays(this.today, i - days + 1);
			let s = 'off';
			if (key < routine.createdAt) s = 'before';
			else if (routine.days.includes(weekday(key))) s = this.isDone(routine.id, key) ? 'done' : key === this.today ? 'pending' : 'missed';
			return { key, s };
		});
	}
	completionRate(routine, days = 30) {
		// Today counts once it's done; returns null while there's no history yet.
		const h = this.history(routine, days).filter((d) => d.s === 'done' || d.s === 'missed');
		return h.length ? h.filter((d) => d.s === 'done').length / h.length : null;
	}

	// ---------------- tasks (one-offs that carry over) ----------------
	tasksFor(key) {
		// Visible from the day it was added until (and including) the day it was finished.
		return this.data.tasks.filter((t) => t.date <= key && (!t.done || t.doneOn >= key));
	}
	isTaskDone(t, key) {
		return t.done && t.doneOn <= key;
	}
	addTask(title, key = this.today) {
		const task = { id: uid(), title: title.trim(), date: key, done: false, doneOn: null };
		this.data.tasks.push(task);
		return task;
	}
	toggleTask(id, key) {
		const t = this.data.tasks.find((x) => x.id === id);
		if (!t) return false;
		if (this.isTaskDone(t, key)) {
			t.done = false;
			t.doneOn = null;
		} else {
			t.done = true;
			t.doneOn = key;
			// Each task pays once, ever: un-ticking and ticking it again pays nothing.
			const p = this.data.pet;
			if (key === this.today && !p.paid.includes(id)) {
				const ids = new Set(this.data.tasks.map((x) => x.id));
				p.paid = [...p.paid.filter((x) => ids.has(x)), id];
				this.#earn(`t:${id}`);
			}
			this.#dayPays();
		}
		return t.done;
	}
	updateTask(id, patch) {
		const t = this.data.tasks.find((x) => x.id === id);
		if (t) Object.assign(t, patch);
	}
	removeTask(id) {
		const idx = this.data.tasks.findIndex((x) => x.id === id);
		if (idx === -1) return () => {};
		const [removed] = this.data.tasks.splice(idx, 1);
		return () => this.data.tasks.splice(idx, 0, removed);
	}
	carriedDays(t, key) {
		return Math.max(0, diffDays(key, t.date));
	}

	// ---------------- journal ----------------
	entry(key) {
		return this.data.journal[key] ?? null;
	}
	setEntry(key, patch) {
		const next = { mood: null, text: '', ...(this.data.journal[key] ?? {}), ...patch };
		if (!next.text.trim() && next.mood == null) delete this.data.journal[key];
		else this.data.journal[key] = next;
		if (key === this.today && next.mood != null) this.#earn('mood');
	}
	// ---------------- notes ----------------
	addNote() {
		const note = { id: uid(), title: '', body: '', pinned: false, updatedAt: Date.now() };
		this.data.notes.unshift(note);
		return note;
	}
	updateNote(id, patch) {
		const n = this.data.notes.find((x) => x.id === id);
		if (n) Object.assign(n, patch, { updatedAt: Date.now() });
	}
	removeNote(id) {
		const idx = this.data.notes.findIndex((x) => x.id === id);
		if (idx === -1) return () => {};
		const [removed] = this.data.notes.splice(idx, 1);
		return () => this.data.notes.splice(idx, 0, removed);
	}

	// ---------------- learning ----------------
	// Each course keeps its own progress (learn/progress.js). Every change names the
	// course it's in, so a session always lands in the course it was started from.

	/** The course open on the learn page. */
	get course() {
		return courseOf(this.data.learn.course);
	}
	/** Open another course. Nothing is saved for it until you start doing something in it. */
	setCourse(id) {
		if (COURSES[id]) this.data.learn.course = id;
	}
	/** A course's progress, to read (empty, and unsaved, until you start it). */
	progressOf(courseId) {
		return this.data.learn.courses[courseId] ?? NO_PROGRESS;
	}
	/**
	 * Every course, the one used last first; courses not started yet after them,
	 * in the order they're offered.
	 */
	get courses() {
		const saved = this.data.learn.courses;
		const started = COURSE_LIST.filter((c) => saved[c.id]).sort((a, b) => lastUsed(saved[b.id]) - lastUsed(saved[a.id]));
		return [...started, ...COURSE_LIST.filter((c) => !saved[c.id])];
	}
	/** A course's progress, to change: made the first time it's needed, and marked as used now. */
	#progress(courseId) {
		const p = (this.data.learn.courses[courseId] ??= emptyProgress());
		p.last = Date.now();
		return p;
	}
	/** First time an item is shown: it joins the review boxes, due tomorrow. */
	meetItem(courseId, id) {
		this.#progress(courseId).items[id] ??= { b: 0, due: addDays(this.today, 1) };
	}
	/** A first-try answer moves an item up a box (and further out); a miss sends it back. */
	gradeItem(courseId, id, ok, intervals) {
		const r = (this.#progress(courseId).items[id] ??= { b: 0, due: this.today });
		r.b = ok ? Math.min(r.b + 1, intervals.length - 1) : 0;
		r.due = addDays(this.today, ok ? intervals[r.b] : 0);
	}
	finishLesson(courseId, id) {
		const p = this.#progress(courseId);
		// A new lesson pays more than one taken again; each once a day.
		this.#earn(p.done[id] ? `lr:${courseId}:${id}` : `l:${courseId}:${id}`, p.done[id] ? 1 : 2);
		p.done[id] ??= this.today;
		this.#learnedToday(courseId);
	}
	passCheckpoint(courseId, unitId) {
		const p = this.#progress(courseId);
		if (!p.tests[unitId]) this.#earn(`c:${courseId}:${unitId}`, 3);
		p.tests[unitId] ??= this.today;
		this.#learnedToday(courseId);
	}
	finishPractice(courseId) {
		const got = this.#petToday().got;
		const n = Array.from({ length: PRACTICE_PAID }, (_, i) => `p${i + 1}`).find((k) => !got.includes(k));
		if (n) this.#earn(n);
		this.#learnedToday(courseId);
	}
	#learnedToday(courseId) {
		const d = this.#progress(courseId).days;
		d[this.today] = (d[this.today] ?? 0) + 1;
	}
	/** Days in a row with at least one session in a course. Today counts once you've done one. */
	streakIn(courseId) {
		const d = this.progressOf(courseId).days;
		let key = d[this.today] ? this.today : addDays(this.today, -1);
		let n = 0;
		while (d[key]) {
			n++;
			key = addDays(key, -1);
		}
		return n;
	}

	// ---------------- the pet (see pet.js) ----------------
	// Treats come from doing things. Every reward has a key, and a key pays once a day,
	// so ticking, un-ticking and ticking again never pays twice.

	/** Bumped on every treat earned, with how many, so the pet can hop (not saved). */
	petGain = $state({ n: 0, at: 0 });

	/** Today's record of what paid, started fresh on a new day. */
	#petToday() {
		const p = this.data.pet;
		if (p.day !== this.today) {
			p.day = this.today;
			p.got = [];
			p.earned = 0;
		}
		return p;
	}
	#earn(key, n = 1) {
		const p = this.#petToday();
		if (p.got.includes(key)) return;
		p.got.push(key);
		const before = p.treats;
		p.treats = Math.min(MAX_TREATS, p.treats + n);
		p.earned += p.treats - before;
		if (p.treats > before) this.petGain = { n: p.treats - before, at: Date.now() };
	}
	/** A routine done today pays, once; finishing the whole day pays a little extra. */
	#routinePays(id, key) {
		if (key !== this.today) return;
		if (this.isDone(id, key)) this.#earn(`r:${id}`);
		this.#dayPays();
	}
	#dayPays() {
		const p = this.progress(this.today);
		const tasks = this.tasksFor(this.today);
		if (p.total + tasks.length > 0 && p.done === p.total && tasks.every((x) => this.isTaskDone(x, this.today))) this.#earn('day', 2);
	}
	/** Asleep by its own hours (frozen isn't asleep: it can always be thawed). */
	get petAsleep() {
		const p = this.data.pet;
		return asleepAt(this.hour, p.sleep) && !vitals(p).frozen;
	}
	/** Bumped when a wish comes true, so the page can make a fuss (not saved). */
	petWished = $state(0);

	/** Its stats as they are this moment, then the change: stats are stored with their time. */
	#petSet(fn) {
		const p = this.data.pet;
		const now = Date.now();
		const v = vitals(p, now);
		const round = (x) => Math.round(Math.max(0, Math.min(100, x)) * 10) / 10;
		const n = fn(v);
		p.food = round(n.food ?? v.food);
		p.water = round(n.water ?? v.water);
		p.joy = round(n.joy ?? v.joy);
		p.fun = round(n.fun ?? v.fun);
		p.at = now;
	}
	/**
	 * Give it one point of Care: every need goes up together, a frozen pet thaws, and Care
	 * given grows it. Works at any hour (asleep, it's tucked in). Returns false with none left.
	 */
	giveCare() {
		const p = this.data.pet;
		if (p.treats < 1) return false;
		const was = vitals(p);
		this.#petSet((v) => ({ food: v.food + GIVE, water: v.water + GIVE, joy: v.joy + GIVE, fun: v.fun + GIVE }));
		p.log.feeds++;
		if (was.frozen) p.log.frozen++;
		for (const id of p.wear.on) if (STYLE[id]) p.seen[STYLE[id]] = (p.seen[STYLE[id]] ?? 0) + 1;
		const before = stageOf(p.care).id;
		p.treats -= 1;
		p.care += 1;
		if (stageOf(p.care).id !== before) p.traits = traitsOf(p);
		return true;
	}
	/** The older way in: 'feed', 'pet' or 'water'. Kept for anything still calling it. */
	care(kind) {
		const p = this.data.pet;
		const v = vitals(p);
		const paid = kind !== 'water';
		if ((paid && p.treats < 1) || this.petAsleep) return false;
		if (v.frozen && kind !== 'feed') return false;
		this.#petSet((v) =>
			kind === 'feed'
				? { food: v.food + FEED, joy: v.frozen ? Math.max(v.joy, 20) : v.joy, water: v.frozen ? Math.max(v.water, 30) : v.water }
				: kind === 'water'
					? { water: v.water + WATER }
					: { joy: v.joy + PET, fun: v.fun + 10 }
		);
		p.log[kind === 'feed' ? 'feeds' : kind === 'water' ? 'waters' : 'pats']++;
		if (v.frozen) p.log.frozen++;
		// What it had on while you looked after it is what it comes to like.
		for (const id of p.wear.on) if (STYLE[id]) p.seen[STYLE[id]] = (p.seen[STYLE[id]] ?? 0) + 1;
		if (paid) {
			const before = stageOf(p.care).id;
			p.treats -= 1;
			p.care += 1;
			if (stageOf(p.care).id !== before) {
				p.traits = traitsOf(p);
				this.petWish();
			}
		}
		return true;
	}
	/** Time together, free: a game with the ball, a poke, calling it over. */
	petPlay(n = 4) {
		const p = this.data.pet;
		if (this.petAsleep || vitals(p).frozen) return;
		this.#petSet((v) => ({ fun: v.fun + n }));
		p.log.plays++;
	}
	/** Today's wish, worked out once a day (the same each time; see wishFor). */
	petWish() {
		const p = this.data.pet;
		const w = p.wish;
		if (w && w.day === this.today) return w;
		if (w && w.id && !w.done && w.until >= this.today) return w; // still saving up for it
		p.wish = wishFor(p, this.today, (id) => this.owns(id));
		return p.wish;
	}
	/** Has it got what it wished for on? Then a burst of joy. */
	#wishCheck() {
		const p = this.data.pet;
		const w = p.wish;
		if (!w?.id || w.done || w.until < this.today || !p.wear.on.includes(w.id)) return;
		w.done = true;
		w.until = this.today; // so it counts for style today
		w.day = this.today;
		this.#petSet((v) => ({ joy: v.joy + WISH_JOY, fun: v.fun + 10 }));
		this.petWished++;
	}
	setPetSleep(from, to) {
		if (from === to) return;
		this.data.pet.sleep = { from, to };
	}
	/** Free things, and the ones bought. */
	owns(id) {
		return ITEM[id]?.price === 0 || this.data.pet.owned.includes(id);
	}
	/** Buy something and put it on. Returns an undo (gives the leaves back), or null. */
	buy(id) {
		const it = ITEM[id];
		const p = this.data.pet;
		if (!it || this.owns(id) || p.treats < it.price) return null;
		const before = $state.snapshot(p.wear);
		p.treats -= it.price;
		p.owned = [...p.owned, id];
		this.wear(id);
		return () => {
			if (!p.owned.includes(id)) return;
			p.owned = p.owned.filter((x) => x !== id);
			p.treats = Math.min(MAX_TREATS, p.treats + it.price);
			p.wear = before;
			if (p.wish?.id === id) p.wish.done = false;
		};
	}
	/**
	 * Put something on, or take it off if it's on. Things combine; only what sits in the
	 * same place (two hats, two necklaces) comes off. Colours just switch.
	 */
	wear(id) {
		const it = ITEM[id];
		if (!it || !this.owns(id)) return;
		const w = this.data.pet.wear;
		if (it.slot === 'color') w.color = id;
		else w.on = w.on.includes(id) ? w.on.filter((x) => x !== id) : putOn(w.on, id);
		this.#wishCheck();
	}
	/** Everything off; the colour stays. */
	undress() {
		this.data.pet.wear.on = [];
	}
	renamePet(name) {
		this.data.pet.name = name.trim().slice(0, 24);
	}

	// ---------------- the others ----------------
	async refreshPeople() {
		const res = await fetch(`/api/presence?today=${this.today}`).catch(() => null);
		if (res?.ok) this.people = await res.json();
	}

	// ---------------- persistence ----------------
	scheduleSave() {
		if (this.halted) return;
		this.#dirty = true;
		this.status = 'saving';
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.flush(), 500);
	}
	/**
	 * The guest account is shared, so nothing of it goes to the server: each visitor's
	 * guest hub lives in their own browser and is still there after a reload.
	 */
	/** Guest only: forget everything in this browser and start fresh. */
	clearLocal() {
		if (!this.account?.guest) return;
		localStorage.removeItem(GUEST_KEY);
		this.#last = '';
		this.data = normalize(null);
		this.data.settings.name = this.account.name;
	}

	/**
	 * Wipes this account's hub on the server (after checking the access code) and
	 * starts fresh here. Returns an error message, or null when it's done.
	 */
	async clearAll(code) {
		await this.flush(); // nothing half-saved may land after the wipe
		if (this.halted) return 'this tab is out of date, reload first';
		const res = await fetch('/api/clear', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ code })
		}).catch(() => null);
		if (!res) return 'couldn’t reach the hub, try again';
		if (!res.ok) return (await res.json().catch(() => ({}))).error ?? 'something went wrong';
		clearTimeout(this.#timer);
		this.#dirty = false;
		this.rev = 0; // the server has nothing now
		this.#last = '';
		this.data = normalize(null);
		this.data.settings.name = this.account.name;
		return null;
	}

	loadLocal() {
		if (!this.account?.guest) return;
		try {
			const saved = JSON.parse(localStorage.getItem(GUEST_KEY) ?? 'null');
			if (saved) this.data = normalize(saved);
		} catch {}
		this.data.settings.name = this.account.name;
		this.#last = JSON.stringify(this.#saved());
	}

	/** Saves pending changes. One request at a time, so each builds on the last revision. */
	async flush({ keepalive = false } = {}) {
		if (this.account?.guest) {
			if (!this.#dirty || this.halted) return;
			clearTimeout(this.#timer);
			this.#dirty = false;
			const state = JSON.stringify(this.#saved());
			if (state !== this.#last) localStorage.setItem(GUEST_KEY, (this.#last = state));
			this.status = 'saved';
			return;
		}
		while (this.#inflight) await this.#inflight;
		if (!this.#dirty || this.halted) return;
		clearTimeout(this.#timer);
		this.#dirty = false;
		this.#inflight = this.#put(keepalive);
		try {
			await this.#inflight;
		} finally {
			this.#inflight = null;
		}
	}
	/** What gets stored: your own data, with settings left at their defaults left out. */
	#saved() {
		const s = $state.snapshot(this.data);
		return { ...s, settings: ownSettings(s.settings) };
	}
	/** Another tab handed over newer data: take it, as long as we haven't changed anything. */
	adopt(state, rev) {
		if ((rev <= this.rev && !this.account?.guest) || this.#dirty) return;
		this.data = normalize(state);
		this.rev = rev;
		this.#last = JSON.stringify(this.#saved()); // the other tab already stored this
	}
	async #put(keepalive) {
		const state = JSON.stringify(this.#saved());
		if (state === this.#last) {
			// Nothing actually changed: no request, no new revision.
			if (!this.#dirty) this.status = 'saved';
			return;
		}
		try {
			const body = `{"state":${state},"rev":${JSON.stringify(this.rev)},"account":${JSON.stringify(this.account.id)}}`;
			const res = await fetch('/api/state', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body,
				// keepalive lets the save outlive a closing tab, but browsers refuse it past
				// 64 KB; a bigger hub goes as a normal request (sent as the tab hides).
				keepalive: keepalive && new Blob([body]).size < 60_000
			});
			if (res.status === 401) {
				location.href = '/access';
				return;
			}
			if (res.status === 409) {
				this.status = 'stale';
				return;
			}
			if (!res.ok) throw new Error(String(res.status));
			this.rev = (await res.json()).rev;
			this.#last = state;
			if (!this.#dirty) this.status = 'saved';
		} catch {
			this.#dirty = true;
			this.status = 'error';
			this.#timer = setTimeout(() => this.flush(), 4000);
		}
	}
}

const KEY = Symbol('hub');
const GUEST_KEY = 'hub-guest-data';
/** @param {Hub} hub */
export const setHub = (hub) => setContext(KEY, hub);
/** @returns {Hub} */
export const getHub = () => getContext(KEY);
