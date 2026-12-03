// B1: the everyday workhorses: phrasal verbs, make and do, linking words, and the
// sentence shapes that come up all the time.
import { unit, lesson } from '../../build_course.js';

export const b1_units = [
	unit('b1_phrasal', 'phrasal verbs', 'B1', [
		lesson('b1_phrasal_daily', 'every day', [
			['put off', 'delay something till later', { example: 'We had to put off the meeting until Friday.' }],
			['find out', 'discover a fact', { example: 'I need to find out when the train leaves.' }],
			['give up', 'stop trying, or stop a habit', { example: 'Don’t give up now, you’re nearly there.' }],
			['look after', 'take care of', { example: 'Could you look after the kids on Saturday?' }],
			['run out of', 'have none left', { example: 'We’re about to run out of milk.' }],
			['turn down', 'refuse an offer', { example: 'She decided to turn down the job.' }],
			['get along with', 'have a friendly relationship with', { example: 'I get along with my neighbours really well.' }],
			['set up', 'start or arrange something', { example: 'They want to set up a small business.' }]
		]),
		lesson('b1_phrasal_more', 'a few more', [
			['bring up', 'mention a subject', { example: 'Please don’t bring up politics at dinner.' }],
			['carry on', 'continue', { example: 'Carry on with your work, I’ll wait.' }],
			['come across', 'find by chance', { example: 'I might come across it while I’m tidying.' }],
			['figure out', 'understand or solve', { example: 'I can’t figure out how this works.' }],
			['look forward to', 'be happy about something coming', { example: 'I look forward to hearing from you.' }],
			['take after', 'be like an older relative', { example: 'You really take after your mother.' }],
			['call off', 'cancel', { example: 'They had to call off the match because of the rain.' }],
			['catch up', 'reach the same point as others', { example: 'Walk ahead, I’ll catch up.' }]
		])
	]),

	unit('b1_collocations', 'make, do, take', 'B1', [
		lesson('b1_make_do', 'make or do', [
			['make a decision', 'decide', { example: 'We need to make a decision today.' }],
			['do your best', 'try as hard as you can', { example: 'Just do your best and don’t worry.' }],
			['make a mistake', 'get something wrong', { example: 'Everyone can make a mistake.' }],
			['do the shopping', 'buy the food and things you need', { example: 'I usually do the shopping on Sundays.' }],
			['make progress', 'get better, move forward', { example: 'You make progress every week.' }],
			['do the dishes', 'wash the plates and cups after a meal', { example: 'I’ll cook if you do the dishes.' }],
			['make an effort', 'try hard', { example: 'Please make an effort to be on time.' }],
			['take a break', 'stop for a short rest', { example: 'Let’s take a break for ten minutes.' }]
		])
	]),

	unit('b1_linking', 'linking ideas', 'B1', [
		lesson('b1_linking_words', 'linking words', [
			['although', 'despite the fact that (starts a clause)', { example: 'Although it was late, we kept talking.' }],
			['however', 'but (between sentences)', { example: 'It was cheap. However, it broke quickly.' }],
			['in case', 'because something might happen', { example: 'Take an umbrella in case it rains.' }],
			['unless', 'if not', { example: 'We’ll walk unless it rains.' }],
			['as long as', 'only if', { example: 'You can borrow it as long as you bring it back.' }],
			['instead of', 'in place of', { example: 'Let’s walk instead of taking the bus.' }],
			['in order to', 'with the purpose of', { example: 'He saved money in order to travel.' }],
			['despite', 'without being stopped by (before a noun)', { example: 'They went out despite the rain.' }]
		])
	]),

	unit('b1_sentences', 'sentence patterns', 'B1', [
		lesson('b1_sentences_if', 'ifs and wishes', [
			['If I had more time, I would travel more.', 'second conditional: an unreal now'],
			['If it rains, we will stay at home.', 'first conditional: a real possibility'],
			['I wish I knew the answer.', 'regret about now'],
			['She told me she was tired.', 'reported speech: she said “i’m tired”'],
			['I used to live in a small town.', 'a past habit or state, not true now'],
			['I have been waiting for an hour.', 'something going on since a time till now']
		])
	], { sentences: true })
];
