// A1: first words, then the situations of the first weeks: shops, cafés, buses, the flat.
import { unit, lesson } from '../../build_course.js';
import { women_say } from '../women_say.js';

export const a1_units = [
	unit('first_words', 'first words', 'A1', [
		lesson('greetings', 'hello and goodbye', [
			['zdravo', 'hello'],
			['dobar dan', 'good day', { note: 'the polite hello, any time of day' }],
			['dobro jutro', 'good morning'],
			['dobro veče', 'good evening'],
			['doviđenja', 'goodbye'],
			['ćao', 'hi / bye', { note: 'with friends' }]
		]),
		lesson('polite', 'please and thank you', [
			['hvala', 'thank you'],
			['molim', 'please / you’re welcome'],
			['izvinite', 'excuse me / sorry'],
			['da', 'yes'],
			['ne', 'no'],
			['u redu', 'okay']
		]),
		lesson('getting_by', 'getting by', [
			['ne razumem', 'i don’t understand'],
			['ne znam', 'i don’t know'],
			['govorite li engleski?', 'do you speak english?'],
			['polako, molim vas', 'slowly, please'],
			['možete li da ponovite?', 'can you say that again?'],
			['učim srpski', 'i’m learning serbian']
		])
	]),

	unit('about_me', 'about me', 'A1', [
		lesson('names', 'names', [
			['kako se zovete?', 'what’s your name?'],
			['zovem se Ana', 'my name is Ana'],
			['drago mi je', 'nice to meet you'],
			['odakle ste?', 'where are you from?'],
			['ja sam stranac', 'i’m a foreigner', women_say('ja sam strankinja')]
		]),
		lesson('living_here', 'living here', [
			['gde živite?', 'where do you live?'],
			['živim u Beogradu', 'i live in Belgrade'],
			['ovde sam dva meseca', 'i’ve been here two months'],
			['radim ovde', 'i work here'],
			['ovo je moja porodica', 'this is my family']
		]),
		lesson('details', 'name and address', [
			['ime i prezime', 'first name and surname'],
			['koja je vaša adresa?', 'what’s your address?'],
			['broj telefona', 'phone number'],
			['kako se to piše?', 'how do you spell that?'],
			['datum rođenja', 'date of birth']
		])
	]),

	unit('numbers', 'numbers and money', 'A1', [
		lesson('zero_to_five', 'zero to five', [
			['nula', '0'],
			['jedan', '1'],
			['dva', '2'],
			['tri', '3'],
			['četiri', '4'],
			['pet', '5']
		]),
		lesson('six_to_thousand', 'six to a thousand', [
			['šest', '6'],
			['sedam', '7'],
			['osam', '8'],
			['devet', '9'],
			['deset', '10'],
			['dvadeset', '20'],
			['sto', '100'],
			['hiljada', '1000']
		]),
		lesson('paying', 'paying', [
			['koliko košta?', 'how much is it?'],
			['sto dinara', 'a hundred dinars'],
			['to je skupo', 'that’s expensive'],
			['mogu li da platim karticom?', 'can i pay by card?'],
			['gotovinom', 'in cash'],
			['imate li sitno?', 'do you have small change?']
		])
	]),

	unit('shop', 'at the shop', 'A1', [
		lesson('groceries', 'groceries', [
			['hleb', 'bread'],
			['mleko', 'milk'],
			['jaja', 'eggs'],
			['sir', 'cheese'],
			['voće', 'fruit'],
			['povrće', 'vegetables']
		]),
		lesson('asking_for', 'asking for things', [
			['imate li hleba?', 'do you have bread?'],
			['treba mi kesa', 'i need a bag'],
			['dajte mi ovo', 'give me this'],
			['to je sve', 'that’s all'],
			['gde je kasa?', 'where is the till?']
		]),
		lesson('market', 'at the market', [
			['pijaca', 'market'],
			['kilo jabuka', 'a kilo of apples'],
			['pola kila', 'half a kilo'],
			['koliko je kilo?', 'how much for a kilo?'],
			['sveže', 'fresh']
		])
	]),

	unit('cafe', 'café and food', 'A1', [
		lesson('ordering', 'ordering', [
			['jednu kafu, molim', 'one coffee, please'],
			['čašu vode', 'a glass of water'],
			['šta preporučujete?', 'what do you recommend?'],
			['bez mesa', 'without meat'],
			['za poneti', 'to take away']
		]),
		lesson('at_the_table', 'at the table', [
			['račun, molim', 'the bill, please'],
			['prijatno!', 'enjoy your meal!'],
			['gde je toalet?', 'where is the toilet?'],
			['ukusno je', 'it’s tasty'],
			['gladan sam', 'i’m hungry', women_say('gladna sam')]
		])
	]),

	unit('getting_around', 'getting around', 'A1', [
		lesson('transport', 'transport', [
			['autobus', 'bus'],
			['stanica', 'stop / station'],
			['karta', 'ticket'],
			['voz', 'train'],
			['taksi', 'taxi'],
			['aerodrom', 'airport']
		]),
		lesson('directions', 'directions', [
			['levo', 'left'],
			['desno', 'right'],
			['pravo', 'straight on'],
			['blizu', 'near'],
			['daleko', 'far'],
			['gde je stanica?', 'where is the stop?']
		]),
		lesson('on_the_way', 'on the way', [
			['koji autobus ide do centra?', 'which bus goes to the centre?'],
			['jednu kartu do Novog Sada', 'one ticket to Novi Sad'],
			['kada polazi?', 'when does it leave?'],
			['stanite ovde, molim vas', 'stop here, please']
		])
	]),

	unit('time', 'days and time', 'A1', [
		lesson('weekdays', 'the week', [
			['ponedeljak', 'monday'],
			['utorak', 'tuesday'],
			['sreda', 'wednesday'],
			['četvrtak', 'thursday'],
			['petak', 'friday'],
			['subota', 'saturday'],
			['nedelja', 'sunday']
		]),
		lesson('when', 'when', [
			['danas', 'today'],
			['sutra', 'tomorrow'],
			['juče', 'yesterday'],
			['ujutru', 'in the morning'],
			['uveče', 'in the evening'],
			['koliko je sati?', 'what time is it?'],
			['u tri sata', 'at three o’clock']
		]),
		lesson('open_hours', 'opening hours', [
			['radno vreme', 'opening hours'],
			['otvoreno', 'open'],
			['zatvoreno', 'closed'],
			['kada radite?', 'when are you open?']
		])
	]),

	unit('home', 'at home', 'A1', [
		lesson('the_flat', 'the flat', [
			['stan', 'flat'],
			['kirija', 'rent'],
			['stanodavac', 'landlord'],
			['ključ', 'key'],
			['komšija', 'neighbour'],
			['struja', 'electricity']
		]),
		lesson('fixing', 'something’s broken', [
			['ne radi', 'it doesn’t work'],
			['grejanje ne radi', 'the heating doesn’t work'],
			['nema tople vode', 'there’s no hot water'],
			['slavina curi', 'the tap is leaking'],
			['možete li da dođete?', 'can you come?'],
			['kada plaćam kiriju?', 'when do i pay the rent?']
		])
	])
];
