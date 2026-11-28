// What the others share with you: only a glance, never their tasks or notes.
import { getStates, isGuest, othersThan } from './store.js';
import { PATH } from '#lib/learn/course.js';
import { currentIndex } from '#lib/learn/engine.js';
import { upgradeLearn } from '#lib/learn/progress.js';
import { addDays, todayKey } from '#lib/dates.js';

const ACTIVE_MS = 5 * 60_000;

/**
 * @typedef {{ name: string, mood: number | null, active: boolean, learnedToday: boolean,
 *   lessons: number, lesson: string | null, unit: string | null, streak: number }} Person
 * @returns {Promise<Person[]>}
 */
export async function presence(me, today) {
	if (!me || isGuest(me)) return []; // the guest sees no one, and no one sees it
	const day = /^\d{4}-\d{2}-\d{2}$/.test(today ?? '') ? today : todayKey();
	const others = await othersThan(me);
	const states = await getStates(others.map((o) => o.id));
	return others
		.map(({ id, name, lastSeen }) => {
			const s = states.get(id);
			const learn = upgradeLearn(s?.learn ?? { done: {}, tests: {}, days: {} });
			const i = currentIndex(learn);
			const node = PATH[i];
			let streak = 0;
			for (let k = learn.days?.[day] ? day : addDays(day, -1); learn.days?.[k]; k = addDays(k, -1)) streak++;
			return {
				name,
				mood: s?.journal?.[day]?.mood ?? null,
				active: Date.now() - lastSeen < ACTIVE_MS,
				learnedToday: !!learn.days?.[day],
				lessons: Object.keys(learn.done ?? {}).length,
				lesson: node?.kind === 'lesson' ? node.id : null,
				unit: node?.unit ?? null,
				streak
			};
		})
		.sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
}
