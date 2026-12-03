// Reading Cyrillic: signs and words seen every day. You read the Cyrillic and answer
// with how it's written in Latin; its meaning is shown when you meet it.
import { unit, lesson } from '../../build_course.js';

export const reading_unit = unit('reading', 'reading cyrillic', 'A1', [
	lesson('same_letters', 'letters that look familiar', [
		['мама', 'mama', { note: 'mom. а, м, о, е, т, к, ј read just like Latin' }],
		['кафа', 'kafa', { note: 'coffee. ф is f' }],
		['метро', 'metro', { note: 'р is r, not p' }],
		['вода', 'voda', { note: 'water. в is v, д is d' }],
		['сок', 'sok', { note: 'juice. с is s' }],
		['хлеб', 'hleb', { note: 'bread. х is h, б is b' }]
	]),
	lesson('new_letters', 'new letters', [
		['улаз', 'ulaz', { note: 'entrance. у is u, з is z' }],
		['излаз', 'izlaz', { note: 'exit. и is i, л is l' }],
		['пошта', 'pošta', { note: 'post office. п is p, ш is š' }],
		['апотека', 'apoteka', { note: 'pharmacy' }],
		['цена', 'cena', { note: 'price. ц is c' }],
		['улица', 'ulica', { note: 'street' }]
	]),
	lesson('signs', 'signs', [
		['отворено', 'otvoreno', { note: 'open' }],
		['затворено', 'zatvoreno', { note: 'closed' }],
		['гурај', 'guraj', { note: 'push. г is g' }],
		['вуци', 'vuci', { note: 'pull' }],
		['болница', 'bolnica', { note: 'hospital. н is n' }],
		['продавница', 'prodavnica', { note: 'shop' }]
	]),
	lesson('special_letters', 'the special ones', [
		['чај', 'čaj', { note: 'tea. ч is č' }],
		['ћерка', 'ćerka', { note: 'daughter. ћ is ć' }],
		['љубав', 'ljubav', { note: 'love. љ is lj' }],
		['коњ', 'konj', { note: 'horse. њ is nj' }],
		['жена', 'žena', { note: 'woman, wife. ж is ž' }],
		['ђак', 'đak', { note: 'pupil. ђ is đ' }]
	])
], { reading: true });
