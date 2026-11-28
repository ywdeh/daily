// What the others share with you: only a glance, never their tasks or notes.
import { getStates, othersThan } from './store.js';
import { FIRST_COURSE, courseOf } from '#lib/learn/courses/index.js';
import { currentIndex } from '#lib/learn/engine.js';
import { upgradeLearn, NO_PROGRESS } from '#lib/learn/progress.js';
import { addDays, todayKey } from '#lib/dates.js';

const ACTIVE_MS = 5 * 60_000;

/**
 * @typedef {{ name: string, mood: number | null, active: boolean, seen: number | null, learnedToday: boolean,
 *   course: string, lessons: number, lesson: string | null, unit: string | null, streak: number }} Person
 * Everything about learning is about the course they have open.
 * @returns {Promise<Person[]>}
 */
export async function presence(me, today) {
	// The guest sees everyone, but no one sees it: it has no account row, so it's never
	// among the others.
	if (!me) return [];
	const day = /^\d{4}-\d{2}-\d{2}$/.test(today ?? '') ? today : todayKey();
	const others = await othersThan(me);
	const states = await getStates(others.map((o) => o.id));
	return others
		.map(({ id, name, lastSeen }) => {
			const s = states.get(id);
			const all = upgradeLearn(s?.learn, FIRST_COURSE);
			const course = courseOf(all.course);
			const learn = all.courses[course.id] ?? NO_PROGRESS;
			const node = course.path[currentIndex(course, learn)];
			let streak = 0;
			for (let k = learn.days?.[day] ? day : addDays(day, -1); learn.days?.[k]; k = addDays(k, -1)) streak++;
			return {
				name,
				mood: s?.journal?.[day]?.mood ?? null,
				active: Date.now() - lastSeen < ACTIVE_MS,
				seen: lastSeen || null, // when they were last here (ms), or never

				learnedToday: !!learn.days?.[day],
				course: course.id,
				lessons: Object.keys(learn.done ?? {}).length,
				lesson: node?.kind === 'lesson' ? node.id : null,
				unit: node?.unit ?? null,
				streak
			};
		})
		.sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
}
