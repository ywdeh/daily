// C2: the fine edges: rarer words, expressions with a twist, and the most formal
// sentence shapes.
import { unit, lesson } from '../../build_course.js';

export const c2_units = [
	unit('c2_vocabulary', 'rarer words', 'C2', [
		lesson('c2_words', 'words', [
			['ubiquitous', 'found everywhere', { example: 'Smartphones have become ubiquitous.' }],
			['ephemeral', 'lasting a very short time', { example: 'Fame on social media is often ephemeral.' }],
			['pragmatic', 'dealing with things in a practical way', { example: 'We need a pragmatic solution.' }],
			['obfuscate', 'make deliberately unclear', { example: 'The report seems to obfuscate the real figures.' }],
			['exacerbate', 'make a problem worse', { example: 'Cutting staff would only exacerbate the problem.' }],
			['quintessential', 'the most typical example of', { example: 'It’s the quintessential English village.' }],
			['serendipity', 'finding good things by chance', { example: 'Meeting her there was pure serendipity.' }],
			['equivocal', 'unclear, perhaps on purpose', { example: 'His answer was equivocal at best.' }],
			['cogent', 'clear, logical and convincing', { example: 'She presented a cogent case for reform.' }],
			['recalcitrant', 'stubbornly refusing to obey', { example: 'The recalcitrant child refused to sit down.' }]
		]),
		lesson('c2_words_more', 'more words', [
			['perfunctory', 'done quickly, without real care', { example: 'He gave the report a perfunctory glance.' }],
			['magnanimous', 'generous, especially to a rival', { example: 'She was magnanimous in victory.' }],
			['laconic', 'using very few words', { example: 'His laconic reply ended the conversation.' }],
			['vicarious', 'felt through someone else’s experience', { example: 'Parents often feel a vicarious pride.' }],
			['capricious', 'changing mood or mind suddenly', { example: 'The weather here is capricious.' }],
			['esoteric', 'understood by only a few', { example: 'The talk was too esoteric for most of us.' }],
			['incongruous', 'out of place', { example: 'A modern tower looks incongruous among the old houses.' }],
			['salient', 'most noticeable or important', { example: 'Let me sum up the salient points.' }]
		])
	]),

	unit('c2_expressions', 'expressions', 'C2', [
		lesson('c2_expressions_nuance', 'with a twist', [
			['a moot point', 'something not worth arguing about any more', { example: 'Since the event is cancelled, it’s a moot point.' }],
			['to all intents and purposes', 'in practice, almost completely', { example: 'To all intents and purposes, the deal is done.' }],
			['take it with a pinch of salt', 'not completely believe it', { example: 'He exaggerates, so take it with a pinch of salt.' }],
			['a double-edged sword', 'something with both good and bad effects', { example: 'Fame can be a double-edged sword.' }],
			['in the offing', 'likely to happen soon', { example: 'A merger may be in the offing.' }],
			['bite the bullet', 'do something unpleasant that can’t be avoided', { example: 'I’ll just have to bite the bullet and tell him.' }],
			['par for the course', 'normal, as expected (usually something bad)', { example: 'Delays are par for the course on this line.' }],
			['the lion’s share', 'the largest part', { example: 'She did the lion’s share of the work.' }]
		])
	]),

	unit('c2_sentences', 'sentence patterns', 'C2', [
		lesson('c2_sentences_formal', 'the most formal', [
			['It is essential that he be informed immediately.', 'he must be told at once (subjunctive)'],
			['Were it not for your help, we would have failed.', 'if you hadn’t helped, we would have failed'],
			['Only after the meeting did I realise the mistake.', 'i only realised the mistake after the meeting'],
			['So complex was the problem that nobody could solve it.', 'the problem was so complex that nobody could solve it'],
			['Rarely does one see such dedication.', 'you rarely see such dedication'],
			['Be that as it may, we must continue.', 'even if that is true, we must continue'],
			['Under no circumstances should you open this door.', 'you must never open this door']
		])
	], { sentences: true })
];
