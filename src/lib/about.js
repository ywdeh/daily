// The built-in note every account sees at the bottom of its notes. It isn't stored
// with anyone's data: change it here and everyone gets the new text. Put news at the
// top under "what's new" and bump `updated`.

const BODY = {
	en: {
		title: 'welcome to your hub',
		body: [
			'this is your space',
			'',
			'routines',
			'things you repeat, on the days you choose',
			'',
			'tasks',
			'one-offs, unfinished ones carry over to the next day',
			'',
			'mood',
			'pick one for the day if you like, it colours the hub',
			'',
			'learn',
			'serbian or german, from first words to a2, a few minutes at a time',
			'',
			'notes',
			'everything else, open beside any page',
			'',
			'shortcuts',
			'1  today',
			'2  routines',
			'3  learn',
			'4  settings',
			'5  notes',
			'n  new task',
			't  back to today',
			'[ ]  previous or next day'
		]
	},
	ru: {
		title: 'добро пожаловать в хаб',
		body: [
			'это ваше пространство',
			'',
			'привычки',
			'то, что вы повторяете, в выбранные дни',
			'',
			'задачи',
			'разовые дела, незаконченные переходят на следующий день',
			'',
			'настроение',
			'отметьте его для дня, если хотите, оно окрашивает хаб',
			'',
			'учёба',
			'сербский или немецкий, с первых слов до a2, по несколько минут',
			'',
			'заметки',
			'всё остальное, открываются рядом с любой страницей',
			'',
			'клавиши',
			'1  сегодня',
			'2  привычки',
			'3  учёба',
			'4  настройки',
			'5  заметки',
			'n  новая задача',
			't  назад к сегодня',
			'[ ]  предыдущий или следующий день'
		]
	}
};

/** @param {'en' | 'ru'} lang */
export function aboutNote(lang) {
	const b = BODY[lang] ?? BODY.en;
	return { id: 'about', title: b.title, updated: '2026-11-28', body: b.body.join('\n') };
}

export const ABOUT = aboutNote('en');
