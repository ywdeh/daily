// C1: precise and a little formal: words that say exactly what you mean, linking for
// writing, idioms you hear at work, and inversion and cleft sentences.
import { unit, lesson } from '../../build_course.js';

export const c1_units = [
	unit('c1_vocabulary', 'precise words', 'C1', [
		lesson('c1_verbs', 'verbs', [
			['mitigate', 'make something bad less severe', { example: 'New rules should mitigate the risk.' }],
			['undermine', 'gradually weaken', { example: 'Constant criticism can undermine confidence.' }],
			['alleviate', 'make pain or a problem less', { example: 'The medicine helped alleviate the pain.' }],
			['scrutinise', 'examine very carefully', { example: 'Journalists will scrutinise every detail.', alt: ['scrutinize'] }],
			['compel', 'force someone to do something', { example: 'The law will compel companies to disclose their data.' }],
			['refrain', 'stop yourself from doing something', { example: 'Please refrain from talking during the film.' }],
			['jeopardise', 'put at risk', { example: 'One mistake could jeopardise the whole deal.', alt: ['jeopardize'] }],
			['endorse', 'publicly support', { example: 'Several experts endorse the new approach.' }]
		]),
		lesson('c1_adjectives', 'adjectives', [
			['meticulous', 'very careful about every detail', { example: 'She is meticulous about her research.' }],
			['ambiguous', 'having more than one possible meaning', { example: 'The wording of the contract is ambiguous.' }],
			['inevitable', 'certain to happen', { example: 'Some delays are inevitable.' }],
			['tentative', 'not certain or final', { example: 'We made a tentative plan to meet in May.' }],
			['compelling', 'very convincing or interesting', { example: 'She made a compelling argument.' }],
			['feasible', 'possible to do', { example: 'Is it feasible to finish by Monday?' }],
			['detrimental', 'causing harm', { example: 'Lack of sleep is detrimental to your health.' }],
			['versatile', 'able to do many different things', { example: 'He is a versatile player.' }]
		])
	]),

	unit('c1_linking', 'linking for writing', 'C1', [
		lesson('c1_linking_formal', 'formal links', [
			['nevertheless', 'in spite of that', { example: 'The plan was risky. Nevertheless, we went ahead.' }],
			['whereas', 'while on the other hand', { example: 'He loves the city, whereas she prefers the country.' }],
			['provided that', 'only if', { example: 'You can go provided that you finish your work.' }],
			['notwithstanding', 'despite (formal)', { example: 'Notwithstanding the cost, the project went ahead.' }],
			['albeit', 'although (before a short phrase)', { example: 'It was a success, albeit a small one.' }],
			['hence', 'for this reason', { example: 'The roads were icy, hence the delay.' }],
			['in light of', 'considering', { example: 'In light of the new evidence, the case was reopened.' }],
			['by the same token', 'for the same reason', { example: 'By the same token, we should check the other reports.' }]
		])
	]),

	unit('c1_idioms', 'idioms at work', 'C1', [
		lesson('c1_idioms_work', 'at work', [
			['cut corners', 'do something badly to save time or money', { example: 'We can’t afford to cut corners on safety.' }],
			['get the ball rolling', 'start something', { example: 'Let’s get the ball rolling with a quick update.' }],
			['the elephant in the room', 'an obvious problem nobody mentions', { example: 'The budget cut was the elephant in the room.' }],
			['a steep learning curve', 'a lot to learn quickly', { example: 'The new job has a steep learning curve.' }],
			['call it a day', 'stop working for now', { example: 'It’s late, let’s call it a day.' }],
			['think outside the box', 'think in a new, creative way', { example: 'We need to think outside the box here.' }],
			['back to the drawing board', 'start planning again after a failure', { example: 'The test failed, so it’s back to the drawing board.' }],
			['on the same page', 'agreeing and understanding each other', { example: 'Let’s make sure we’re all on the same page.' }]
		])
	]),

	unit('c1_sentences', 'sentence patterns', 'C1', [
		lesson('c1_sentences_emphasis', 'inversion and emphasis', [
			['Never have I seen such a mess.', 'i have never seen such a mess (with emphasis)'],
			['Had I known, I would have helped.', 'if i had known, i would have helped'],
			['Not only did she win, but she also broke the record.', 'she won and she also broke the record'],
			['What I need is a long holiday.', 'i need a long holiday (with emphasis on it)'],
			['It was John who told me.', 'john told me (it was him, not someone else)'],
			['Should you need help, call me.', 'if you need help, call me'],
			['Little did they know what was coming.', 'they had no idea what was coming']
		])
	], { sentences: true })
];
