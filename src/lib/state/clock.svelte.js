// Today, kept current while the tab stays open past midnight.
import { today_key } from './dates.js';

export const clock = $state({ today: today_key() });

export function start_clock() {
	const timer = setInterval(() => {
		const today = today_key();
		if (today !== clock.today) clock.today = today;
	}, 30_000);
	return () => clearInterval(timer);
}
