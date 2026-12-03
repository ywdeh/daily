// Tasks: one list. A daily task shows on every day from the one it was added on;
// a one-off shows from its day until the day it's done.
const new_id = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

export function is_done(data, task, day) {
	if (task.daily) return data.done_daily[day]?.includes(task.id) ?? false;
	return task.done_on !== null && task.done_on <= day;
}

/** The day's tasks: open ones first, in the order they were added. */
export function tasks_for(data, day) {
	const shown = data.tasks.filter((task) => task.date <= day && (task.daily || task.done_on === null || task.done_on >= day));
	return shown.map((task) => ({ task, done: is_done(data, task, day) })).sort((a, b) => Number(a.done) - Number(b.done));
}

export const open_count = (data, day) => tasks_for(data, day).filter((entry) => !entry.done).length;

/** How a day went: tasks done that day out of the tasks it had. */
export function day_score(data, day) {
	const entries = tasks_for(data, day);
	return { done: entries.filter((entry) => entry.done).length, total: entries.length };
}

/** The first day anything was planned, or null. */
export const first_day = (data) => data.tasks.reduce((first, task) => (first === null || task.date < first ? task.date : first), null);

export function add_task(data, title, day, daily = false) {
	data.tasks.push({ id: new_id(), title: title.trim(), date: day, daily, done_on: null });
}

/** Returns true when the task is now done. */
export function toggle_task(data, id, day) {
	const task = data.tasks.find((t) => t.id === id);
	if (!task) return false;
	if (!task.daily) {
		task.done_on = is_done(data, task, day) ? null : day;
		return task.done_on !== null;
	}
	const list = data.done_daily[day] ?? [];
	const now_done = !list.includes(id);
	const next = now_done ? [...list, id] : list.filter((x) => x !== id);
	if (next.length) data.done_daily[day] = next;
	else delete data.done_daily[day];
	return now_done;
}

/** Daily ↔ one-off. A task made one-off lands on `day`, open. */
export function set_daily(data, id, daily, day) {
	const task = data.tasks.find((t) => t.id === id);
	if (!task || task.daily === daily) return;
	task.daily = daily;
	task.done_on = null;
	if (!daily) task.date = day;
}

export function rename_task(data, id, title) {
	const task = data.tasks.find((t) => t.id === id);
	if (task && title.trim()) task.title = title.trim();
}

/** Removes a task and its ticks. Returns a function that puts them back. */
export function remove_task(data, id) {
	const index = data.tasks.findIndex((t) => t.id === id);
	if (index === -1) return () => {};
	const task = { ...data.tasks[index] };
	const ticked = Object.keys(data.done_daily).filter((day) => data.done_daily[day].includes(id));
	data.tasks.splice(index, 1);
	for (const day of ticked) {
		const kept = data.done_daily[day].filter((x) => x !== id);
		if (kept.length) data.done_daily[day] = kept;
		else delete data.done_daily[day];
	}
	return () => {
		data.tasks.splice(Math.min(index, data.tasks.length), 0, task);
		for (const day of ticked) data.done_daily[day] = [...(data.done_daily[day] ?? []), id];
	};
}
