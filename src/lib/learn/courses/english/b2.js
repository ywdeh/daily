// B2: saying it more exactly: trickier phrasal verbs, words that go together, common
// idioms, and the passive, wishes and mixed tenses.
import { unit, lesson } from '../../build_course.js';

export const b2_units = [
	unit('b2_phrasal', 'phrasal verbs', 'B2', [
		lesson('b2_phrasal_work', 'at work', [
			['come up with', 'think of an idea or plan', { example: 'We need to come up with a better plan.' }],
			['put up with', 'accept something annoying', { example: 'I can’t put up with this noise any longer.' }],
			['look into', 'investigate', { example: 'The manager promised to look into the problem.' }],
			['cut back on', 'reduce the amount of', { example: 'We should cut back on spending this month.' }],
			['follow up', 'act further on something already started', { example: 'I’ll follow up with an email tomorrow.' }],
			['point out', 'draw attention to', { example: 'She was right to point out the mistake.' }],
			['take on', 'accept work or responsibility', { example: 'I can’t take on another project right now.' }],
			['back up', 'support, or make a copy of data', { example: 'Remember to back up your files.' }]
		]),
		lesson('b2_phrasal_life', 'in life', [
			['get over', 'recover from', { example: 'It took him months to get over the flu.' }],
			['fall out with', 'stop being friends after an argument', { example: 'I don’t want to fall out with my sister.' }],
			['make up for', 'compensate for', { example: 'Nothing can make up for the lost time.' }],
			['come down with', 'start to have an illness', { example: 'I think I’m going to come down with a cold.' }],
			['live up to', 'be as good as expected', { example: 'The film didn’t live up to the hype.' }],
			['brush up on', 'refresh a skill you used to have', { example: 'I need to brush up on my French.' }],
			['get away with', 'not be punished for', { example: 'He thinks he can get away with anything.' }],
			['wear off', 'slowly stop having an effect', { example: 'The painkillers will wear off in a few hours.' }]
		])
	]),

	unit('b2_collocations', 'words that go together', 'B2', [
		lesson('b2_collocations_strong', 'strong pairs', [
			['heavy traffic', 'lots of cars on the road', { example: 'We were stuck in heavy traffic for an hour.' }],
			['a narrow escape', 'only just avoiding danger', { example: 'It was a narrow escape, the car missed us by inches.' }],
			['raise awareness', 'make people know about a problem', { example: 'The campaign aims to raise awareness of the issue.' }],
			['meet a deadline', 'finish on time', { example: 'We worked all night to meet a deadline.' }],
			['take into account', 'consider when deciding', { example: 'You have to take into account the cost.' }],
			['pay attention', 'listen or watch carefully', { example: 'Please pay attention to the instructions.' }],
			['a vicious circle', 'a bad situation that keeps making itself worse', { example: 'Stress and poor sleep form a vicious circle.' }],
			['bear in mind', 'remember and consider', { example: 'Bear in mind that the shop closes early.' }]
		])
	]),

	unit('b2_idioms', 'idioms', 'B2', [
		lesson('b2_idioms_common', 'common ones', [
			['the last straw', 'the final problem that makes you lose patience', { example: 'Being late again was the last straw.' }],
			['once in a blue moon', 'very rarely', { example: 'I only see him once in a blue moon.' }],
			['a piece of cake', 'very easy', { example: 'The exam was a piece of cake.' }],
			['on the fence', 'unable to decide', { example: 'I’m still on the fence about moving.' }],
			['hit the nail on the head', 'say exactly the right thing', { example: 'You hit the nail on the head with that comment.' }],
			['under the weather', 'a bit ill', { example: 'I’m feeling a bit under the weather today.' }],
			['cost an arm and a leg', 'be very expensive', { example: 'That watch must cost an arm and a leg.' }],
			['break the ice', 'make people feel relaxed at the start', { example: 'A joke can help break the ice.' }]
		])
	]),

	unit('b2_sentences', 'sentence patterns', 'B2', [
		lesson('b2_sentences_shapes', 'passives, wishes, regrets', [
			['The bridge was built in 1890.', 'passive: someone built the bridge in 1890'],
			['I wish I had studied harder.', 'regret about the past'],
			['If I had left earlier, I would have caught the train.', 'third conditional: an unreal past'],
			['She is said to be the best in her field.', 'people say she is the best'],
			['By next year, I will have finished my degree.', 'done before a point in the future'],
			['I’d rather you didn’t smoke here.', 'a polite way to ask someone not to'],
			['It’s time we went home.', 'we should go home now']
		])
	], { sentences: true })
];
