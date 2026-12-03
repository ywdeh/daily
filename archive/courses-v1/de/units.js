// German, A1 to A2. Written the same way as Serbian (see ../sr/units.js for the format
// and for how to edit without losing anyone's progress).
// Nouns come with their article (der, die, das), because the article is part of the word.
import { U, L } from '../../build.js';

/** The form women use, accepted too and shown when the item is introduced. */
const f = (fem) => ({ alt: [fem], note: `women say: ${fem}` });

export const UNITS = [
	// ---------------------------------------------------------------- A1
	U('hello', 'kennenlernen', 'meeting people', 'A1', [
		L('hello-and-goodbye', 'hello and goodbye', 'german nouns always start with a capital letter: Morgen, Tag, Abend', [
			['hallo', 'hello'],
			['guten Morgen', 'good morning'],
			['guten Tag', 'good day', { note: 'the everyday polite hello' }],
			['guten Abend', 'good evening'],
			['gute Nacht', 'good night'],
			['tschüss', 'bye', { note: 'casual, with friends. ü: say “ee” with your lips rounded' }],
			['auf Wiedersehen', 'goodbye (polite)']
		]),
		L('please-and-thank-you', 'please and thank you', 'bitte does double duty: “please” and “you’re welcome”', [
			['danke', 'thank you'],
			['danke schön', 'thank you very much'],
			['bitte', 'please / you’re welcome'],
			['Entschuldigung', 'excuse me / sorry'],
			['ja', 'yes'],
			['nein', 'no'],
			['kein Problem', 'no problem']
		]),
		L('how-are-you', 'how are you?', 'dir is “to you” for a friend. to be polite, use Ihnen: wie geht es Ihnen?', [
			['wie geht es dir?', 'how are you?'],
			['wie geht es Ihnen?', 'how are you? (polite)'],
			['gut, danke', 'fine, thanks'],
			['sehr gut', 'very good'],
			['und dir?', 'and you?'],
			['nicht so gut', 'not so good'],
			['super', 'great']
		]),
		L('my-name-is', 'my name is', 'ich heiße means “i am called”. ß is simply a sharp s', [
			['ich', 'i'],
			['du', 'you', { note: 'one person you know well' }],
			['wie heißt du?', 'what’s your name?'],
			['ich heiße Anna', 'my name is Anna'],
			['freut mich', 'nice to meet you']
		]),
		L('where-are-you-from', 'where are you from?', 'answer with aus and the place: aus Deutschland, aus Berlin', [
			['woher kommst du?', 'where are you from?'],
			['ich komme aus Deutschland', 'i’m from Germany'],
			['ich komme aus Berlin', 'i’m from Berlin'],
			['wo wohnst du?', 'where do you live?'],
			['ich wohne in Berlin', 'i live in Berlin'],
			['ich bin Student', 'i’m a student', f('ich bin Studentin')]
		]),
		L('getting-by', 'getting by', 'these six get you through most conversations while you’re learning', [
			['ich spreche ein bisschen Deutsch', 'i speak a little german'],
			['ich lerne Deutsch', 'i’m learning german'],
			['ich verstehe nicht', 'i don’t understand'],
			['ich weiß nicht', 'i don’t know'],
			['langsam, bitte', 'slowly, please'],
			['können Sie das wiederholen?', 'could you say that again?']
		])
	]),

	U('cafe', 'im Café', 'at the café', 'A1', [
		L('drinks', 'drinks', 'das Wasser, der Kaffee, die Milch: drinks come in all three genders', [
			['das Wasser', 'water'],
			['der Kaffee', 'coffee'],
			['der Tee', 'tea'],
			['die Milch', 'milk'],
			['der Saft', 'juice'],
			['das Bier', 'beer'],
			['der Wein', 'wine', { note: 'ei is said like the english “eye”, ie like “ee”' }]
		]),
		L('ordering', 'ordering', 'ich hätte gern is the polite way to order: “i would like”', [
			['einen Kaffee, bitte', 'a coffee, please'],
			['ich hätte gern ein Wasser', 'i’d like a water'],
			['ich nehme den Fisch', 'i’ll have the fish'],
			['die Rechnung, bitte', 'the bill, please'],
			['guten Appetit!', 'enjoy your meal!'],
			['prost!', 'cheers!']
		]),
		L('what-i-like', 'what i like', 'ich mag is “i like”. kein, keine is “no”: ich mag keine Milch, i don’t like milk', [
			['ich mag Kaffee', 'i like coffee'],
			['ich mag keine Milch', 'i don’t like milk'],
			['ich habe Hunger', 'i’m hungry', { note: 'word for word: i have hunger' }],
			['ich habe Durst', 'i’m thirsty'],
			['lecker', 'tasty'],
			['das ist lecker', 'this is tasty']
		]),
		L('zero-to-five', 'zero to five', 'numbers come up everywhere, from prices to phone numbers', [
			['null', '0'],
			['eins', '1'],
			['zwei', '2'],
			['drei', '3'],
			['vier', '4', { note: 'v is said like an english f' }],
			['fünf', '5']
		]),
		L('six-to-ten', 'six to ten', 'say them out loud as you go: sechs, sieben, acht, neun, zehn', [
			['sechs', '6'],
			['sieben', '7'],
			['acht', '8', { note: 'ch after a is the throaty sound in “loch”' }],
			['neun', '9'],
			['zehn', '10', { note: 'z is said “ts”' }]
		])
	]),

	U('articles', 'der, die, das', 'the and a', 'A1', [
		L('the', 'the', 'every noun has a gender: der for masculine, die for feminine, das for neuter. learn each noun with its article', [
			['der Mann', 'the man'],
			['die Frau', 'the woman'],
			['das Kind', 'the child'],
			['der Tisch', 'the table'],
			['die Tür', 'the door'],
			['das Buch', 'the book']
		]),
		L('a-and-an', 'a and an', 'ein for der and das words, eine for die words: ein Mann, eine Frau, ein Kind', [
			['ein Mann', 'a man'],
			['eine Frau', 'a woman'],
			['ein Kind', 'a child'],
			['ein Apfel', 'an apple'],
			['eine Tasse', 'a cup']
		]),
		L('more-than-one', 'more than one', 'in the plural every noun takes die: die Männer, die Frauen, die Kinder', [
			['die Männer', 'the men'],
			['die Frauen', 'the women'],
			['die Kinder', 'the children'],
			['die Bücher', 'the books'],
			['das ist ein Buch', 'this is a book'],
			['das sind Bücher', 'these are books']
		])
	]),

	U('market', 'Lebensmittel', 'buying food', 'A1', [
		L('food', 'food', 'Brot is a big deal: german bakers make hundreds of kinds', [
			['das Brot', 'bread'],
			['das Brötchen', 'bread roll'],
			['der Käse', 'cheese'],
			['das Fleisch', 'meat'],
			['der Fisch', 'fish'],
			['der Apfel', 'apple'],
			['der Salat', 'salad']
		]),
		L('how-much', 'how much?', 'prices are in euros: zwei Euro fünfzig is 2.50', [
			['was kostet das?', 'how much does it cost?'],
			['das ist teuer', 'that’s expensive'],
			['billig', 'cheap'],
			['haben Sie Brot?', 'do you have bread?'],
			['ich nehme das', 'i’ll take this'],
			['kann ich mit Karte zahlen?', 'can i pay by card?']
		]),
		L('teens-and-tens', 'teens and tens', 'teens add -zehn: dreizehn, vierzehn. tens add -zig: zwanzig, vierzig. only thirty is different: dreißig', [
			['elf', '11'],
			['zwölf', '12'],
			['fünfzehn', '15'],
			['zwanzig', '20'],
			['dreißig', '30'],
			['hundert', '100']
		]),
		L('at-the-supermarket', 'at the supermarket', 'bags cost extra at most tills, so people bring their own', [
			['wo ist die Milch?', 'where is the milk?'],
			['die Kasse', 'till'],
			['die Tüte', 'bag'],
			['brauchen Sie eine Tüte?', 'do you need a bag?'],
			['nein, danke', 'no, thanks'],
			['ein Kilo Äpfel', 'a kilo of apples']
		])
	]),

	U('town', 'in der Stadt', 'getting around', 'A1', [
		L('places', 'places', 'die Bäckerei, the bakery, is where the day starts: fresh Brötchen every morning', [
			['das Haus', 'house'],
			['die Wohnung', 'flat'],
			['der Supermarkt', 'supermarket'],
			['die Bäckerei', 'bakery'],
			['die Bank', 'bank'],
			['die Schule', 'school'],
			['das Krankenhaus', 'hospital']
		]),
		L('where-is-it', 'where is it?', 'wo ist…? is “where is…?”. the answer is often links, rechts or geradeaus', [
			['wo ist die Bank?', 'where is the bank?'],
			['links', 'left'],
			['rechts', 'right'],
			['geradeaus', 'straight ahead'],
			['in der Nähe', 'nearby'],
			['weit', 'far'],
			['ist es weit?', 'is it far?']
		]),
		L('going-places', 'going places', 'nach Hause is (going) home, zur Arbeit is to work. most other places take in: in den Supermarkt', [
			['wohin gehst du?', 'where are you going?'],
			['ich gehe nach Hause', 'i’m going home'],
			['ich gehe in den Supermarkt', 'i’m going to the supermarket'],
			['ich gehe zur Arbeit', 'i’m going to work'],
			['ich gehe zur Bäckerei', 'i’m going to the bakery']
		]),
		L('getting-around', 'getting around', 'der Bahnhof is the train station; die Haltestelle is a bus or tram stop', [
			['der Zug', 'train'],
			['der Bus', 'bus'],
			['der Bahnhof', 'station'],
			['die Haltestelle', 'stop'],
			['der Flughafen', 'airport'],
			['die Fahrkarte', 'ticket'],
			['das Taxi', 'taxi']
		]),
		L('tickets', 'tickets', 'nach + a town or country: nach München, to Munich', [
			['eine Fahrkarte nach München, bitte', 'one ticket to Munich, please'],
			['hin und zurück', 'return (there and back)'],
			['wann fährt der Zug?', 'when does the train leave?'],
			['wo fährt der Bus ab?', 'where does the bus leave from?'],
			['wie lange dauert es?', 'how long does it take?']
		])
	]),

	U('days', 'Verabredung', 'making plans', 'A1', [
		L('monday-to-thursday', 'monday to thursday', 'every day is a der word, and the week starts on monday', [
			['Montag', 'monday'],
			['Dienstag', 'tuesday'],
			['Mittwoch', 'wednesday'],
			['Donnerstag', 'thursday']
		]),
		L('friday-to-sunday', 'friday to sunday', 'am + a day says when: am Montag, on monday', [
			['Freitag', 'friday'],
			['Samstag', 'saturday'],
			['Sonntag', 'sunday'],
			['das Wochenende', 'weekend'],
			['die Woche', 'week']
		]),
		L('today-and-tomorrow', 'today and tomorrow', 'heute, morgen, gestern: today, tomorrow, yesterday', [
			['heute', 'today'],
			['morgen', 'tomorrow', { note: 'with a small m it’s tomorrow. der Morgen is the morning' }],
			['gestern', 'yesterday'],
			['jetzt', 'now'],
			['heute ist Freitag', 'today is friday'],
			['morgen ist Samstag', 'tomorrow is saturday']
		]),
		L('what-time-is-it', 'what time is it?', 'es ist + the hour + Uhr: es ist drei Uhr. halb drei is half past two: half way to three', [
			['wie spät ist es?', 'what time is it?'],
			['es ist fünf Uhr', 'it’s five o’clock'],
			['es ist halb drei', 'it’s half past two'],
			['am Morgen', 'in the morning'],
			['am Nachmittag', 'in the afternoon'],
			['am Abend', 'in the evening']
		]),
		L('plans', 'plans', 'bis is “until”: bis morgen, see you tomorrow', [
			['bis bald!', 'see you soon!'],
			['bis morgen!', 'see you tomorrow!'],
			['am Wochenende', 'at the weekend'],
			['was machst du am Wochenende?', 'what are you doing at the weekend?'],
			['das Wetter wird schön', 'the weather will be nice']
		])
	]),

	U('me', 'über mich', 'small talk', 'A1', [
		L('to-be', 'to be', 'sein, to be: ich bin, du bist, er ist, wir sind, ihr seid, sie sind', [
			['ich bin', 'i am'],
			['du bist', 'you are'],
			['er ist', 'he is'],
			['sie ist', 'she is'],
			['wir sind', 'we are'],
			['ihr seid', 'you are (plural)'],
			['sie sind', 'they are', { note: 'with a capital, Sie sind, it’s the polite “you are”' }]
		]),
		L('question-words', 'question words', 'most question words start with w, said like an english v: wer, was, wo', [
			['wer', 'who'],
			['was', 'what'],
			['wo', 'where'],
			['wann', 'when'],
			['warum', 'why'],
			['wie', 'how'],
			['wer ist das?', 'who is that?']
		]),
		L('i-do', 'i do', 'with ich, most verbs end in -e: ich mache, ich wohne, ich lerne', [
			['ich mache', 'i do / i make'],
			['ich arbeite', 'i work'],
			['ich spreche', 'i speak'],
			['ich verstehe', 'i understand'],
			['ich weiß', 'i know'],
			['ich lerne', 'i learn']
		]),
		L('you-we-they', 'you, we, they', 'ich mache, du machst, er macht, wir machen, ihr macht, sie machen', [
			['du machst', 'you do'],
			['er macht', 'he does'],
			['wir machen', 'we do'],
			['ihr macht', 'you all do'],
			['sie machen', 'they do'],
			['was machst du?', 'what are you doing?']
		]),
		L('work', 'work', 'ich arbeite als + a job: ich arbeite als Lehrer. or just: ich bin Lehrer, with no “a”', [
			['die Arbeit', 'job / work'],
			['wo arbeitest du?', 'where do you work?'],
			['ich arbeite bei einer Bank', 'i work at a bank'],
			['ich arbeite als Programmierer', 'i work as a programmer', f('ich arbeite als Programmiererin')],
			['was bist du von Beruf?', 'what do you do for a living?'],
			['arbeitslos', 'unemployed']
		]),
		L('how-many', 'how many?', 'wie viel asks “how much”, wie viele “how many”', [
			['wie viel?', 'how much?'],
			['wie viele?', 'how many?'],
			['wie alt bist du?', 'how old are you?'],
			['ich bin dreißig Jahre alt', 'i’m thirty years old'],
			['die Nummer', 'number'],
			['was ist deine Telefonnummer?', 'what’s your phone number?']
		])
	]),

	U('family', 'die Familie', 'family', 'A1', [
		L('parents', 'parents', 'Mama and Papa are what people say day to day. Mutter and Vater are a little more formal', [
			['die Familie', 'family'],
			['die Mama', 'mom'],
			['der Papa', 'dad'],
			['die Mutter', 'mother'],
			['der Vater', 'father'],
			['die Eltern', 'parents']
		]),
		L('brothers-sisters-children', 'brothers, sisters, children', 'Geschwister means brothers and sisters together', [
			['der Bruder', 'brother'],
			['die Schwester', 'sister'],
			['der Sohn', 'son'],
			['die Tochter', 'daughter'],
			['die Geschwister', 'brothers and sisters'],
			['das Baby', 'baby']
		]),
		L('mine', 'mine', 'mein goes with der and das words, meine with die words', [
			['mein Vater', 'my father'],
			['meine Mutter', 'my mother'],
			['das ist mein Bruder', 'this is my brother'],
			['das ist meine Schwester', 'this is my sister'],
			['mein Mann', 'my husband'],
			['meine Frau', 'my wife']
		]),
		L('i-have', 'i have', 'after haben, a der word changes: ein becomes einen. ich habe einen Bruder', [
			['ich habe', 'i have'],
			['ich habe einen Bruder', 'i have a brother'],
			['ich habe eine Schwester', 'i have a sister'],
			['ich habe keine Kinder', 'i don’t have children'],
			['hast du Kinder?', 'do you have children?']
		])
	]),

	// ---------------------------------------------------------------- A2
	U('health', 'beim Arzt', 'doctor and pharmacy', 'A2', [
		L('the-body', 'the body', 'die Hand is the hand and der Arm the arm. das Bein is the leg and der Fuß the foot', [
			['der Kopf', 'head'],
			['die Hand', 'hand'],
			['das Bein', 'leg'],
			['der Bauch', 'stomach'],
			['der Zahn', 'tooth'],
			['das Auge', 'eye']
		]),
		L('at-the-doctor', 'at the doctor', '… tut weh is “… hurts”. or add -schmerzen: Kopfschmerzen, a headache', [
			['ich habe Kopfschmerzen', 'i have a headache'],
			['mein Bauch tut weh', 'my stomach hurts'],
			['ich bin krank', 'i’m ill'],
			['der Arzt', 'doctor', { alt: ['die Ärztin'], note: 'a woman doctor: die Ärztin' }],
			['die Apotheke', 'pharmacy'],
			['ich brauche einen Arzt', 'i need a doctor']
		]),
		L('how-do-you-feel', 'how do you feel?', 'mir geht es…: i’m feeling… besser is better, schlechter is worse', [
			['wie fühlst du dich?', 'how do you feel?'],
			['mir geht es besser', 'i feel better'],
			['ich bin müde', 'i’m tired'],
			['ich bin erkältet', 'i have a cold']
		]),
		L('at-the-pharmacy', 'at the pharmacy', 'die Apotheke has a big red A outside. for small things, ask there first', [
			['haben Sie etwas gegen Kopfschmerzen?', 'do you have something for a headache?'],
			['die Tabletten', 'tablets'],
			['das Rezept', 'prescription'],
			['ohne Rezept', 'without a prescription'],
			['wie oft am Tag?', 'how many times a day?'],
			['zweimal am Tag', 'twice a day']
		])
	]),

	U('home', 'die Wohnung', 'renting a flat', 'A2', [
		L('finding-a-flat', 'finding a flat', 'zu vermieten on a sign or an ad means “for rent”', [
			['zu vermieten', 'for rent'],
			['ich suche eine Wohnung', 'i’m looking for a flat'],
			['die Miete', 'rent'],
			['wie hoch ist die Miete?', 'how much is the rent?'],
			['die Kaution', 'deposit'],
			['kann ich die Wohnung sehen?', 'can i see the flat?']
		]),
		L('the-flat', 'the flat', 'funktioniert nicht, it doesn’t work, is the phrase every landlord hears', [
			['die Küche', 'kitchen'],
			['das Bad', 'bathroom'],
			['das Schlafzimmer', 'bedroom'],
			['die Heizung', 'heating'],
			['das funktioniert nicht', 'it doesn’t work'],
			['die Heizung funktioniert nicht', 'the heating doesn’t work']
		]),
		L('on-the-phone', 'on the phone', 'germans often answer the phone with just their name', [
			['hier ist Anna', 'this is Anna (on the phone)'],
			['wer ist am Apparat?', 'who’s calling?'],
			['ich rufe wegen der Wohnung an', 'i’m calling about the flat'],
			['können Sie mich zurückrufen?', 'could you call me back?'],
			['ich rufe später an', 'i’ll call you later'],
			['die Nachricht', 'message']
		]),
		L('neighbours', 'neighbours', 'der Nachbar is a neighbour, die Nachbarin if she’s a woman. you’ll meet them on the stairs', [
			['der Nachbar', 'neighbour', { alt: ['die Nachbarin'], note: 'women say: die Nachbarin' }],
			['ich bin der neue Nachbar', 'i’m the new neighbour', f('ich bin die neue Nachbarin')],
			['der Stock', 'floor'],
			['ich wohne im zweiten Stock', 'i live on the second floor'],
			['entschuldigen Sie den Lärm', 'sorry about the noise'],
			['schönen Tag noch!', 'have a nice day!']
		])
	]),

	U('day', 'mein Tag', 'your day', 'A2', [
		L('morning', 'morning', 'some verbs split in two: aufstehen becomes ich stehe … auf, with auf at the very end', [
			['ich wache um sieben auf', 'i wake up at seven'],
			['ich stehe früh auf', 'i get up early'],
			['ich dusche', 'i take a shower'],
			['ich ziehe mich an', 'i get dressed'],
			['ich frühstücke', 'i have breakfast'],
			['früh', 'early'],
			['spät', 'late']
		]),
		L('evening', 'evening', 'immer, manchmal, nie: always, sometimes, never', [
			['ich komme nach Hause', 'i come home'],
			['ich koche das Abendessen', 'i make dinner'],
			['ich sehe fern', 'i watch TV'],
			['ich gehe ins Bett', 'i go to bed'],
			['immer', 'always'],
			['manchmal', 'sometimes'],
			['nie', 'never']
		]),
		L('have-to', 'have to', 'ich muss + a verb at the end: ich muss arbeiten, i have to work. ich brauche + a thing: ich brauche ein Taxi', [
			['ich muss gehen', 'i have to go'],
			['ich muss arbeiten', 'i have to work'],
			['ich muss nicht', 'i don’t have to'],
			['musst du gehen?', 'do you have to go?'],
			['ich brauche Hilfe', 'i need help'],
			['ich brauche ein Taxi', 'i need a taxi']
		]),
		L('eat-drink-want-can', 'eat, drink, want, can', 'after ich will and ich kann, the other verb goes to the very end: ich kann gut kochen', [
			['ich esse', 'i eat'],
			['ich trinke', 'i drink'],
			['ich will', 'i want'],
			['ich kann', 'i can'],
			['was trinkst du?', 'what are you drinking?'],
			['kann ich bezahlen?', 'can i pay?']
		])
	]),

	U('shopping', 'Einkaufen', 'in the shops', 'A2', [
		L('colours', 'colours', 'after der, die or das, a colour ends in -e: der rote Apfel, das blaue Auto', [
			['rot', 'red'],
			['blau', 'blue'],
			['grün', 'green'],
			['gelb', 'yellow'],
			['weiß', 'white'],
			['schwarz', 'black']
		]),
		L('big-and-small', 'big and small', 'haben Sie das größer? asks for a bigger one; kleiner is a smaller one', [
			['groß', 'big'],
			['klein', 'small'],
			['neu', 'new'],
			['alt', 'old'],
			['haben Sie das größer?', 'do you have a bigger one?'],
			['haben Sie das kleiner?', 'do you have a smaller one?']
		]),
		L('better-and-best', 'better and best', 'comparing adds -er: billig → billiger, cheaper. am …sten is the most: am billigsten', [
			['billiger', 'cheaper'],
			['teurer', 'more expensive'],
			['besser', 'better'],
			['am besten', 'the best'],
			['das ist besser', 'this is better'],
			['haben Sie etwas Billigeres?', 'do you have something cheaper?']
		])
	]),

	U('travel', 'Reisen', 'a trip away', 'A2', [
		L('at-the-hotel', 'at the hotel', 'für zwei Nächte: for two nights. die Nacht is night', [
			['das Zimmer', 'room'],
			['der Schlüssel', 'key'],
			['das Frühstück', 'breakfast'],
			['ich habe eine Reservierung', 'i have a reservation'],
			['für zwei Nächte', 'for two nights']
		]),
		L('months-and-seasons', 'months and seasons', 'months sound a lot like the english ones: Januar, Mai, Dezember', [
			['der Monat', 'month'],
			['Januar', 'january'],
			['Juni', 'june'],
			['Dezember', 'december'],
			['der Frühling', 'spring'],
			['der Sommer', 'summer'],
			['der Herbst', 'autumn'],
			['der Winter', 'winter']
		]),
		L('weather', 'weather', 'es is the “it” of the weather: es regnet, es ist kalt', [
			['wie ist das Wetter?', 'what’s the weather like?'],
			['das Wetter ist schön', 'the weather is nice'],
			['es regnet', 'it’s raining'],
			['es schneit', 'it’s snowing'],
			['es ist kalt', 'it’s cold'],
			['es ist warm', 'it’s warm']
		])
	]),

	U('past', 'gestern', 'catching up', 'A2', [
		L('i-was', 'i was', 'to be and to have have a short past of their own: ich war, ich hatte', [
			['ich war zu Hause', 'i was at home'],
			['sie war in der Stadt', 'she was in town'],
			['wo warst du?', 'where were you?'],
			['letzte Woche', 'last week'],
			['vor zwei Tagen', 'two days ago'],
			['ich hatte keine Zeit', 'i had no time']
		]),
		L('i-did', 'i did', 'past = haben + a ge- word at the very end: ich habe gearbeitet, i worked', [
			['ich habe gearbeitet', 'i worked'],
			['ich habe einen Film gesehen', 'i watched a film'],
			['ich habe gegessen', 'i ate'],
			['ich habe Kaffee getrunken', 'i drank coffee'],
			['was hast du gestern gemacht?', 'what did you do yesterday?']
		]),
		L('i-went', 'i went', 'verbs of going take sein, not haben: ich bin gegangen, ich bin gefahren', [
			['ich bin in die Stadt gegangen', 'i went to town'],
			['ich bin nach Berlin gefahren', 'i went to Berlin', { note: 'fahren is going by car, train or bus' }],
			['ich habe dich gesehen', 'i saw you'],
			['ich war nicht da', 'i wasn’t there'],
			['dort', 'there']
		])
	]),

	U('future', 'bald', 'what’s next', 'A2', [
		L('i-will', 'i will', 'german often uses the present for the future: morgen arbeite ich. werden says it outright: ich werde arbeiten', [
			['morgen arbeite ich', 'tomorrow i’ll work'],
			['ich werde nach Berlin fahren', 'i’ll go to Berlin'],
			['was machst du morgen?', 'what are you doing tomorrow?'],
			['ich komme später', 'i’ll come later'],
			['wir werden sehen', 'we’ll see']
		]),
		L('hobbies', 'hobbies', 'gern after a verb says you like doing it: ich lese gern, i like reading', [
			['ich lese gern', 'i like to read'],
			['ich höre Musik', 'i listen to music'],
			['ich spiele Fußball', 'i play football'],
			['der Spaziergang', 'a walk'],
			['das Kino', 'cinema']
		]),
		L('making-plans', 'making plans', 'gehen wir…? with the verb first is “shall we…?”', [
			['hast du Zeit?', 'do you have time?'],
			['gehen wir ins Kino?', 'shall we go to the cinema?'],
			['komm schon!', 'come on!'],
			['abgemacht', 'deal'],
			['leider kann ich nicht', 'unfortunately, i can’t']
		])
	])
];

/** What each unit is about, in a few words: shown under its name on the path. */
export const ABOUT = {
	hello: 'greetings, your name, and getting by',
	cafe: 'ordering a coffee and paying for it',
	articles: 'der, die, das, and ein',
	market: 'food, prices, and the till',
	town: 'finding your way, buses and trains',
	days: 'days, times, and meeting up',
	me: 'talking about yourself and your work',
	family: 'parents, siblings, and what’s yours',
	health: 'saying what hurts, and getting medicine',
	home: 'finding a flat, calling, and the neighbours',
	day: 'your morning, your evening, what you have to do',
	shopping: 'colours, sizes, and something cheaper',
	travel: 'hotels, seasons, and the weather',
	past: 'what you did and where you went',
	future: 'what you will do, and hobbies'
};
