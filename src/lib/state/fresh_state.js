// Everything that's saved, as it starts for a new account.
//
//   settings     theme ('system' | 'light' | 'dark'), sound (lessons speak, small sounds),
//                language ('en' | 'ru': the app's own words, and meanings in courses)
//   tasks        { id, title, date, daily, done_on }: a daily task shows on every day from
//                its date; a one-off shows from its date until the day it's done
//   done_daily   { [day]: task ids }: which daily tasks were done on which day
//   learning     the open course, and progress per course (see learn/progress.js)
//   wisp         how used to you it has grown (see wisp/glow.js)
import { first_course } from '#lib/learn/courses/index.js';

export const fresh_state = () => ({
	settings: { theme: 'system', sound: true, language: 'en' },
	tasks: [],
	done_daily: {},
	learning: { course: first_course, progress: {} },
	wisp: { bond: 0 }
});
