// A1: first words, then the situations of the first weeks: shops, cafés, buses, the flat.
import { unit, lesson } from '../../build_course.js';

export const a1_units = [
	unit('first_words', 'first words', 'A1', [
		lesson('greetings', 'hello and goodbye', [
			['hallo', 'hello'],
			['guten Tag', 'good day', { note: 'the polite hello, any time of day' }],
			['guten Morgen', 'good morning'],
			['guten Abend', 'good evening'],
			['auf Wiedersehen', 'goodbye'],
			['tschüss', 'bye', { note: 'with friends' }]
		]),
		lesson('polite', 'please and thank you', [
			['danke', 'thank you'],
			['bitte', 'please / you’re welcome'],
			['Entschuldigung', 'excuse me / sorry'],
			['ja', 'yes'],
			['nein', 'no'],
			['alles klar', 'all right']
		]),
		lesson('getting_by', 'getting by', [
			['ich verstehe nicht', 'i don’t understand'],
			['ich weiß nicht', 'i don’t know'],
			['sprechen Sie Englisch?', 'do you speak english?'],
			['langsam, bitte', 'slowly, please'],
			['können Sie das wiederholen?', 'can you say that again?'],
			['ich lerne Deutsch', 'i’m learning german']
		])
	]),

	unit('about_me', 'about me', 'A1', [
		lesson('names', 'names', [
			['wie heißen Sie?', 'what’s your name?'],
			['ich heiße Anna', 'my name is Anna'],
			['freut mich', 'nice to meet you'],
			['woher kommen Sie?', 'where are you from?'],
			['ich bin neu hier', 'i’m new here']
		]),
		lesson('living_here', 'living here', [
			['wo wohnen Sie?', 'where do you live?'],
			['ich wohne in Berlin', 'i live in Berlin'],
			['ich bin seit zwei Monaten hier', 'i’ve been here two months'],
			['ich arbeite hier', 'i work here'],
			['das ist meine Familie', 'this is my family']
		]),
		lesson('details', 'name and address', [
			['Vorname und Nachname', 'first name and surname'],
			['wie ist Ihre Adresse?', 'what’s your address?'],
			['die Telefonnummer', 'phone number'],
			['wie schreibt man das?', 'how do you spell that?'],
			['das Geburtsdatum', 'date of birth']
		])
	]),

	unit('numbers', 'numbers and money', 'A1', [
		lesson('zero_to_five', 'zero to five', [
			['null', '0'],
			['eins', '1'],
			['zwei', '2'],
			['drei', '3'],
			['vier', '4'],
			['fünf', '5']
		]),
		lesson('six_to_thousand', 'six to a thousand', [
			['sechs', '6'],
			['sieben', '7'],
			['acht', '8'],
			['neun', '9'],
			['zehn', '10'],
			['zwanzig', '20'],
			['hundert', '100'],
			['tausend', '1000']
		]),
		lesson('paying', 'paying', [
			['wie viel kostet das?', 'how much is it?'],
			['zehn Euro', 'ten euros'],
			['das ist teuer', 'that’s expensive'],
			['kann ich mit Karte zahlen?', 'can i pay by card?'],
			['bar', 'in cash'],
			['haben Sie Kleingeld?', 'do you have small change?']
		])
	]),

	unit('shop', 'at the shop', 'A1', [
		lesson('groceries', 'groceries', [
			['das Brot', 'bread'],
			['die Milch', 'milk'],
			['die Eier', 'eggs'],
			['der Käse', 'cheese'],
			['das Obst', 'fruit'],
			['das Gemüse', 'vegetables']
		]),
		lesson('asking_for', 'asking for things', [
			['haben Sie Brot?', 'do you have bread?'],
			['ich brauche eine Tüte', 'i need a bag'],
			['ich nehme das', 'i’ll take this'],
			['das ist alles', 'that’s all'],
			['wo ist die Kasse?', 'where is the till?']
		]),
		lesson('market', 'at the market', [
			['der Markt', 'market'],
			['ein Kilo Äpfel', 'a kilo of apples'],
			['ein halbes Kilo', 'half a kilo'],
			['was kostet ein Kilo?', 'how much for a kilo?'],
			['frisch', 'fresh']
		])
	]),

	unit('cafe', 'café and food', 'A1', [
		lesson('ordering', 'ordering', [
			['einen Kaffee, bitte', 'one coffee, please'],
			['ein Glas Wasser', 'a glass of water'],
			['was empfehlen Sie?', 'what do you recommend?'],
			['ohne Fleisch', 'without meat'],
			['zum Mitnehmen', 'to take away']
		]),
		lesson('at_the_table', 'at the table', [
			['die Rechnung, bitte', 'the bill, please'],
			['guten Appetit!', 'enjoy your meal!'],
			['wo ist die Toilette?', 'where is the toilet?'],
			['es schmeckt gut', 'it’s tasty'],
			['ich habe Hunger', 'i’m hungry']
		])
	]),

	unit('getting_around', 'getting around', 'A1', [
		lesson('transport', 'transport', [
			['der Bus', 'bus'],
			['die Haltestelle', 'stop'],
			['der Bahnhof', 'station'],
			['die Fahrkarte', 'ticket'],
			['der Zug', 'train'],
			['der Flughafen', 'airport']
		]),
		lesson('directions', 'directions', [
			['links', 'left'],
			['rechts', 'right'],
			['geradeaus', 'straight on'],
			['in der Nähe', 'near'],
			['weit', 'far'],
			['wo ist die Haltestelle?', 'where is the stop?']
		]),
		lesson('on_the_way', 'on the way', [
			['welcher Bus fährt ins Zentrum?', 'which bus goes to the centre?'],
			['eine Fahrkarte nach Hamburg', 'one ticket to Hamburg'],
			['wann fährt der Zug ab?', 'when does the train leave?'],
			['halten Sie hier, bitte', 'stop here, please']
		])
	]),

	unit('time', 'days and time', 'A1', [
		lesson('weekdays', 'the week', [
			['Montag', 'monday'],
			['Dienstag', 'tuesday'],
			['Mittwoch', 'wednesday'],
			['Donnerstag', 'thursday'],
			['Freitag', 'friday'],
			['Samstag', 'saturday'],
			['Sonntag', 'sunday']
		]),
		lesson('when', 'when', [
			['heute', 'today'],
			['morgen', 'tomorrow'],
			['gestern', 'yesterday'],
			['morgens', 'in the morning'],
			['abends', 'in the evening'],
			['wie spät ist es?', 'what time is it?'],
			['um drei Uhr', 'at three o’clock']
		]),
		lesson('open_hours', 'opening hours', [
			['die Öffnungszeiten', 'opening hours'],
			['geöffnet', 'open'],
			['geschlossen', 'closed'],
			['wann haben Sie geöffnet?', 'when are you open?']
		])
	]),

	unit('home', 'at home', 'A1', [
		lesson('the_flat', 'the flat', [
			['die Wohnung', 'flat'],
			['die Miete', 'rent'],
			['der Vermieter', 'landlord'],
			['der Schlüssel', 'key'],
			['der Nachbar', 'neighbour'],
			['der Strom', 'electricity']
		]),
		lesson('fixing', 'something’s broken', [
			['das funktioniert nicht', 'it doesn’t work'],
			['die Heizung funktioniert nicht', 'the heating doesn’t work'],
			['es gibt kein warmes Wasser', 'there’s no hot water'],
			['der Wasserhahn tropft', 'the tap is leaking'],
			['können Sie vorbeikommen?', 'can you come round?'],
			['wann zahle ich die Miete?', 'when do i pay the rent?']
		])
	])
];
