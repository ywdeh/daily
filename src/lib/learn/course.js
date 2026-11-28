// Serbian, A1 to A2, in Latin script (plus one unit for reading Cyrillic).
// Units hold short lessons of 4–8 items; every unit ends with a small checkpoint.
//
//   U(id, serbian name, english name, level, lessons)     a unit
//   L(id, title, tip, items)                              a lesson
//   [serbian, english, extra?]                            an item
//
// extra can carry:
//   alt:  other accepted Serbian answers (e.g. the women's form: bila sam)
//   note: one short line shown when the item is introduced
//   id:   only to keep progress when you fix the Serbian of an item (see below)
// In the Cyrillic unit, the "english" side is the Latin reading, and `read` marks it.
//
// ---- Editing without losing anyone's progress ----
// Progress is saved by id, never by position, so units, lessons and items can be added,
// removed and reordered freely:
//   - A unit's id and a lesson's id are written here. Never reuse or change one: a new
//     lesson gets a new id. A lesson keeps its progress when it moves to another unit.
//   - An item's id is its Serbian text, lowercase without punctuation ("Kako si?" is
//     "kako si"). Changing the English, the note or the alt keeps its progress. Changing
//     the Serbian makes it a new item, unless you pin the old one: { id: 'old serbian' }.
//   - The same Serbian can't appear twice. The course refuses to load if it does.
//   - A lesson added before where someone has got to is shown to them as new and open:
//     it never blocks their path or undoes their checkpoints.
//   - Every English text also needs its Russian in course-ru.js.

/** @typedef {{ sr: string, en: string, alt?: string[], note?: string }} Extra */

const U = (id, sr, en, level, lessons, opts = {}) => ({ id, sr, en, level, lessons, ...opts });
const L = (id, title, tip, items) => ({ id, title, tip, items });
const f = (masc, fem) => ({ alt: [fem], note: `women say: ${fem}` });

const RAW = [
	// ---------------------------------------------------------------- A1
	U('hello', 'zdravo', 'hello', 'A1', [
		L('hello-and-goodbye', 'hello and goodbye', 'serbian is read exactly as written: each letter is always the same sound', [
			['zdravo', 'hello'],
			['ćao', 'hi / bye', { note: 'casual, with friends. ć sounds like a soft “ch”' }],
			['dobro jutro', 'good morning'],
			['dobar dan', 'good day', { note: 'the everyday polite hello' }],
			['dobro veče', 'good evening'],
			['laku noć', 'good night'],
			['doviđenja', 'goodbye', { note: 'đ sounds like the j in “jeans”' }]
		]),
		L('please-and-thank-you', 'please and thank you', 'molim does double duty: “please” and “you’re welcome”', [
			['hvala', 'thank you'],
			['molim', 'please / you’re welcome'],
			['izvini', 'sorry', { note: 'to a friend. to anyone else: izvinite' }],
			['izvinite', 'excuse me (polite)'],
			['da', 'yes'],
			['ne', 'no'],
			['nema na čemu', 'don’t mention it']
		]),
		L('how-are-you', 'how are you?', 'si is “you are” to a friend. to be polite, use ste: kako ste?', [
			['kako si?', 'how are you?'],
			['kako ste?', 'how are you? (polite)'],
			['dobro sam', 'i’m fine'],
			['dobro sam, hvala', 'i’m fine, thanks'],
			['a ti?', 'and you?'],
			['nisam dobro', 'i’m not well'],
			['odlično', 'great']
		])
	]),

	U('who', 'ko si ti?', 'who are you?', 'A1', [
		L('my-name-is', 'my name is', 'zovem se means “i call myself”', [
			['ja', 'i'],
			['ti', 'you', { note: 'one person you know well' }],
			['kako se zoveš?', 'what’s your name?'],
			['zovem se Ana', 'my name is Ana'],
			['drago mi je', 'nice to meet you']
		]),
		L('to-be', 'to be', 'biti, to be: ja sam, ti si, on je, mi smo, vi ste, oni su', [
			['ja sam', 'i am'],
			['ti si', 'you are'],
			['on je', 'he is'],
			['ona je', 'she is'],
			['mi smo', 'we are'],
			['vi ste', 'you are (plural or polite)'],
			['oni su', 'they are']
		]),
		L('where-are-you-from', 'where are you from?', 'answer with iz and the place: iz Srbije, iz Beograda', [
			['odakle si?', 'where are you from?'],
			['ja sam iz Srbije', 'i’m from Serbia'],
			['ja sam iz Beograda', 'i’m from Belgrade'],
			['gde živiš?', 'where do you live?'],
			['živim u Beogradu', 'i live in Belgrade'],
			['ja sam student', 'i’m a student', { alt: ['ja sam studentkinja'], note: 'women say: studentkinja' }]
		]),
		L('question-words', 'question words', 'put one first and the question is made: gde živiš? kada dolaziš?', [
			['ko', 'who'],
			['šta', 'what'],
			['gde', 'where'],
			['kada', 'when'],
			['zašto', 'why'],
			['kako', 'how'],
			['ko je to?', 'who is that?']
		])
	]),

	U('numbers', 'brojevi', 'numbers', 'A1', [
		L('zero-to-five', 'zero to five', 'numbers come up everywhere, from prices to phone numbers', [
			['nula', '0'],
			['jedan', '1'],
			['dva', '2'],
			['tri', '3'],
			['četiri', '4', { note: 'č is a hard “ch”, like in “church”' }],
			['pet', '5']
		]),
		L('six-to-ten', 'six to ten', 'say them out loud as you go: šest, sedam, osam, devet, deset', [
			['šest', '6'],
			['sedam', '7'],
			['osam', '8'],
			['devet', '9'],
			['deset', '10']
		]),
		L('teens-and-tens', 'teens and tens', 'teens add -naest: jedanaest, dvanaest. tens add -deset: dvadeset, trideset', [
			['jedanaest', '11'],
			['dvanaest', '12'],
			['petnaest', '15'],
			['dvadeset', '20'],
			['trideset', '30'],
			['sto', '100']
		]),
		L('how-many', 'how many?', 'koliko asks “how much” and “how many”', [
			['koliko', 'how much / how many'],
			['koliko imaš godina?', 'how old are you?'],
			['imam trideset godina', 'i’m thirty years old'],
			['broj', 'number'],
			['koji je tvoj broj telefona?', 'what’s your phone number?']
		])
	]),

	U('family', 'porodica', 'family', 'A1', [
		L('parents', 'parents', 'mama and tata are what people say day to day. majka and otac are a little more formal', [
			['porodica', 'family'],
			['mama', 'mom'],
			['tata', 'dad'],
			['majka', 'mother'],
			['otac', 'father'],
			['roditelji', 'parents']
		]),
		L('brothers-sisters-children', 'brothers, sisters, children', 'dete is one child, deca is children', [
			['brat', 'brother'],
			['sestra', 'sister'],
			['sin', 'son'],
			['ćerka', 'daughter'],
			['dete', 'child'],
			['deca', 'children']
		]),
		L('mine', 'mine', 'moj goes with masculine words, moja with feminine ones, which mostly end in -a', [
			['moj tata', 'my dad'],
			['moja mama', 'my mom'],
			['ovo je moj brat', 'this is my brother'],
			['ovo je moja sestra', 'this is my sister'],
			['muž', 'husband'],
			['žena', 'wife / woman', { note: 'ž sounds like the s in “pleasure”' }]
		]),
		L('i-have', 'i have', 'after imam, words shift a little: sestra becomes sestru, brat becomes brata', [
			['imam', 'i have'],
			['nemam', 'i don’t have'],
			['imam brata', 'i have a brother'],
			['imam sestru', 'i have a sister'],
			['imaš li decu?', 'do you have children?']
		])
	]),

	U('food', 'hrana i piće', 'food and drink', 'A1', [
		L('drinks', 'drinks', 'kafa in Serbia often means strong domaća kafa, home-style coffee', [
			['voda', 'water'],
			['kafa', 'coffee'],
			['čaj', 'tea'],
			['mleko', 'milk'],
			['sok', 'juice'],
			['pivo', 'beer'],
			['vino', 'wine']
		]),
		L('food', 'food', 'hleb (bread) is on the table at almost every meal', [
			['hleb', 'bread'],
			['sir', 'cheese'],
			['meso', 'meat'],
			['riba', 'fish'],
			['jabuka', 'apple'],
			['salata', 'salad']
		]),
		L('ordering', 'ordering', 'when you ask for something, -a turns into -u: kafa → kafu, voda → vodu', [
			['jednu kafu, molim', 'one coffee, please'],
			['hoću vodu', 'i want water'],
			['može jedan čaj?', 'could i get a tea?'],
			['račun, molim', 'the bill, please'],
			['prijatno!', 'enjoy your meal!'],
			['živeli!', 'cheers!']
		]),
		L('what-i-like', 'what i like', 'volim is “i love” and “i like”. ne volim: i don’t like', [
			['volim kafu', 'i like coffee'],
			['ne volim mleko', 'i don’t like milk'],
			['gladan sam', 'i’m hungry', f('gladan sam', 'gladna sam')],
			['žedan sam', 'i’m thirsty', f('žedan sam', 'žedna sam')],
			['ukusno', 'tasty'],
			['ovo je ukusno', 'this is tasty']
		])
	]),

	U('days', 'dani i vreme', 'days and time', 'A1', [
		L('monday-to-thursday', 'monday to thursday', 'days take no capital letter in serbian, and the week starts on monday', [
			['ponedeljak', 'monday'],
			['utorak', 'tuesday'],
			['sreda', 'wednesday'],
			['četvrtak', 'thursday']
		]),
		L('friday-to-sunday', 'friday to sunday', 'nedelja means both “sunday” and “week”', [
			['petak', 'friday'],
			['subota', 'saturday'],
			['nedelja', 'sunday / week'],
			['vikend', 'weekend']
		]),
		L('today-and-tomorrow', 'today and tomorrow', 'danas, sutra, juče: today, tomorrow, yesterday', [
			['danas', 'today'],
			['sutra', 'tomorrow'],
			['juče', 'yesterday'],
			['sada', 'now'],
			['danas je petak', 'today is friday'],
			['sutra je subota', 'tomorrow is saturday']
		]),
		L('what-time-is-it', 'what time is it?', 'one sat, two to four sata, five and up sati', [
			['koliko je sati?', 'what time is it?'],
			['sada je pet sati', 'it’s five o’clock'],
			['sada je dva sata', 'it’s two o’clock'],
			['ujutru', 'in the morning'],
			['popodne', 'in the afternoon'],
			['uveče', 'in the evening']
		]),
		L('months-and-seasons', 'months and seasons', 'months are small letters too, and sound like the english ones: januar, maj, decembar', [
			['mesec', 'month'],
			['januar', 'january'],
			['jun', 'june'],
			['decembar', 'december'],
			['proleće', 'spring'],
			['leto', 'summer'],
			['jesen', 'autumn'],
			['zima', 'winter']
		])
	]),

	U('town', 'grad', 'in town', 'A1', [
		L('places', 'places', 'pijaca, the open market, is the place for fresh fruit and vegetables', [
			['kuća', 'house'],
			['stan', 'flat'],
			['prodavnica', 'shop'],
			['pijaca', 'market'],
			['banka', 'bank'],
			['škola', 'school'],
			['bolnica', 'hospital']
		]),
		L('where-is-it', 'where is it?', 'gde je…? is “where is…?”. the answer is often levo, desno or pravo', [
			['gde je banka?', 'where is the bank?'],
			['levo', 'left'],
			['desno', 'right'],
			['pravo', 'straight ahead'],
			['blizu', 'near'],
			['daleko', 'far'],
			['da li je daleko?', 'is it far?']
		]),
		L('going-places', 'going places', 'idem u + a place: idem u školu. a few places take na: na posao, na pijacu', [
			['gde ideš?', 'where are you going?'],
			['idem kući', 'i’m going home'],
			['idem u prodavnicu', 'i’m going to the shop'],
			['idem na posao', 'i’m going to work'],
			['idem na pijacu', 'i’m going to the market']
		])
	]),

	U('verbs', 'šta radiš?', 'everyday verbs', 'A1', [
		L('i-do', 'i do', 'most verbs end in -m when you talk about yourself: radim, govorim, razumem', [
			['radim', 'i work / i do'],
			['govorim', 'i speak'],
			['razumem', 'i understand'],
			['znam', 'i know'],
			['učim', 'i learn'],
			['živim', 'i live']
		]),
		L('getting-by', 'getting by', 'these six get you through most conversations while you’re learning', [
			['govorim malo srpski', 'i speak a little serbian'],
			['učim srpski', 'i’m learning serbian'],
			['ne razumem', 'i don’t understand'],
			['ne znam', 'i don’t know'],
			['polako, molim vas', 'slowly, please'],
			['možete li ponoviti?', 'could you say that again?']
		]),
		L('you-we-they', 'you, we, they', 'radim, radiš, radi, radimo, radite, rade. the ending already says who, so ja and ti are often left out', [
			['radiš', 'you work'],
			['radi', 'he / she works'],
			['radimo', 'we work'],
			['radite', 'you all work'],
			['rade', 'they work'],
			['šta radiš?', 'what are you doing?']
		]),
		L('eat-drink-want-can', 'eat, drink, want, can', 'hoću (i want) and mogu (i can) are irregular, but you’ll hear them constantly', [
			['jedem', 'i eat'],
			['pijem', 'i drink'],
			['hoću', 'i want'],
			['mogu', 'i can'],
			['šta piješ?', 'what are you drinking?'],
			['mogu li da platim?', 'can i pay?']
		]),
		L('work', 'work', 'radim kao + a job: radim kao programer. or just: ja sam lekar', [
			['posao', 'job / work'],
			['gde radiš?', 'where do you work?'],
			['radim u banci', 'i work at a bank'],
			['radim kao programer', 'i work as a programmer', { alt: ['radim kao programerka'], note: 'women say: programerka' }],
			['čime se baviš?', 'what do you do for a living?'],
			['nezaposlen', 'unemployed', { alt: ['nezaposlena'], note: 'women say: nezaposlena' }]
		])
	]),

	U('cyrillic', 'ćirilica', 'reading cyrillic', 'A1', [
		L('familiar-letters', 'familiar letters', 'serbian has two alphabets. signs and menus often use cyrillic, and these letters look and sound just like latin ones', [
			['а', 'a'],
			['е', 'e'],
			['к', 'k'],
			['м', 'm'],
			['о', 'o'],
			['т', 't'],
			['ј', 'j']
		]),
		L('false-friends', 'false friends', 'these look like latin letters but are other sounds. р is r, н is n, с is s', [
			['в', 'v'],
			['н', 'n'],
			['р', 'r'],
			['с', 's'],
			['у', 'u'],
			['х', 'h'],
			['ц', 'c']
		]),
		L('new-shapes', 'new shapes', 'new letters, but sounds you already know', [
			['б', 'b'],
			['г', 'g'],
			['д', 'd'],
			['з', 'z'],
			['и', 'i'],
			['л', 'l'],
			['п', 'p'],
			['ф', 'f']
		]),
		L('serbian-letters', 'serbian letters', 'each of these is one letter in cyrillic, even where latin needs two: љ is lj, њ is nj', [
			['ж', 'ž'],
			['ч', 'č'],
			['ћ', 'ć'],
			['ш', 'š'],
			['ђ', 'đ'],
			['џ', 'dž'],
			['љ', 'lj'],
			['њ', 'nj']
		]),
		L('reading-words', 'reading words', 'read letter by letter. every word here is one you already know', [
			['вода', 'voda', { note: 'water' }],
			['хлеб', 'hleb', { note: 'bread' }],
			['кафа', 'kafa', { note: 'coffee' }],
			['улица', 'ulica', { note: 'street' }],
			['апотека', 'apoteka', { note: 'pharmacy' }],
			['Београд', 'Beograd', { note: 'Belgrade' }],
			['улаз', 'ulaz', { note: 'entrance' }],
			['излаз', 'izlaz', { note: 'exit' }]
		])
	], { read: true }),

	// ---------------------------------------------------------------- A2
	U('day', 'moj dan', 'my day', 'A2', [
		L('morning', 'morning', 'some verbs come with se: budim se, i wake up. se stays put while the verb changes: budiš se, budi se', [
			['budim se u sedam', 'i wake up at seven'],
			['ustajem rano', 'i get up early'],
			['tuširam se', 'i take a shower'],
			['oblačim se', 'i get dressed'],
			['doručkujem', 'i have breakfast'],
			['rano', 'early'],
			['kasno', 'late']
		]),
		L('evening', 'evening', 'uvek, ponekad, nikad: always, sometimes, never. nikad comes with ne: nikad ne gledam', [
			['vraćam se kući', 'i come back home'],
			['spremam večeru', 'i make dinner'],
			['gledam televiziju', 'i watch TV'],
			['idem na spavanje', 'i go to bed'],
			['uvek', 'always'],
			['ponekad', 'sometimes'],
			['nikad', 'never']
		]),
		L('have-to', 'have to', 'moram da + a verb: moram da radim, i have to work. treba mi + a thing: treba mi taksi, i need a taxi', [
			['moram da idem', 'i have to go'],
			['moram da radim', 'i have to work'],
			['ne moram', 'i don’t have to'],
			['moraš li da ideš?', 'do you have to go?'],
			['treba mi pomoć', 'i need help'],
			['treba mi taksi', 'i need a taxi']
		])
	]),

	U('past', 'juče', 'the past', 'A2', [
		L('i-was', 'i was', 'past = sam + a word ending in -o for men or -la for women: bio sam, bila sam', [
			['bio sam kod kuće', 'i was at home', f('bio sam kod kuće', 'bila sam kod kuće')],
			['bila je u gradu', 'she was in town'],
			['gde si bio?', 'where were you?', f('gde si bio?', 'gde si bila?')],
			['prošle nedelje', 'last week'],
			['pre dva dana', 'two days ago']
		]),
		L('i-did', 'i did', 'swap -ti for -o (or -la): raditi → radio, gledati → gledao', [
			['radio sam', 'i worked', f('radio sam', 'radila sam')],
			['gledao sam film', 'i watched a film', f('gledao sam film', 'gledala sam film')],
			['jeo sam', 'i ate', f('jeo sam', 'jela sam')],
			['pio sam kafu', 'i drank coffee', f('pio sam kafu', 'pila sam kafu')],
			['šta si radio juče?', 'what did you do yesterday?', f('šta si radio juče?', 'šta si radila juče?')]
		]),
		L('i-went', 'i went', 'ići (to go) has its own past: išao sam, išla sam', [
			['išao sam u grad', 'i went to town', f('išao sam u grad', 'išla sam u grad')],
			['bio sam u Beogradu', 'i was in Belgrade', f('bio sam u Beogradu', 'bila sam u Beogradu')],
			['video sam', 'i saw', f('video sam', 'videla sam')],
			['nisam bio tamo', 'i wasn’t there', f('nisam bio tamo', 'nisam bila tamo')],
			['tamo', 'there']
		])
	]),

	U('future', 'sutra', 'the future', 'A2', [
		L('i-will', 'i will', 'future = ću, ćeš, će + the verb: ja ću raditi. shorter: radiću', [
			['sutra ću raditi', 'tomorrow i’ll work', { alt: ['radiću sutra'] }],
			['ići ću u grad', 'i’ll go to town'],
			['šta ćeš raditi?', 'what will you do?'],
			['doći ću', 'i’ll come'],
			['videćemo', 'we’ll see']
		]),
		L('plans', 'plans', 'vidimo se: see you, literally “we see each other”', [
			['vidimo se!', 'see you!'],
			['vidimo se sutra!', 'see you tomorrow!'],
			['za vikend', 'at the weekend'],
			['šta radiš za vikend?', 'what are you doing at the weekend?'],
			['biće lepo vreme', 'the weather will be nice']
		])
	]),

	U('shopping', 'kupovina', 'shopping', 'A2', [
		L('how-much', 'how much?', 'prices are in dinari, serbian dinars', [
			['koliko košta?', 'how much does it cost?'],
			['to je skupo', 'that’s expensive'],
			['jeftino', 'cheap'],
			['imate li hleb?', 'do you have bread?'],
			['uzeću ovo', 'i’ll take this'],
			['može karticom?', 'can i pay by card?', { id: 'može kartica' }]
		]),
		L('colours', 'colours', 'colours change with the word: crven auto, crvena kuća', [
			['crven', 'red'],
			['plav', 'blue'],
			['zelen', 'green'],
			['žut', 'yellow'],
			['beo', 'white'],
			['crn', 'black']
		]),
		L('big-and-small', 'big and small', 'imate li veće? asks for a bigger one; manje is a smaller one', [
			['veliki', 'big'],
			['mali', 'small'],
			['nov', 'new'],
			['star', 'old'],
			['imate li veće?', 'do you have a bigger one?'],
			['imate li manje?', 'do you have a smaller one?']
		]),
		L('better-and-best', 'better and best', 'comparing adds -iji: jeftin → jeftiniji, cheaper. naj- in front makes the most: najjeftiniji', [
			['jeftiniji', 'cheaper'],
			['skuplji', 'more expensive'],
			['bolji', 'better'],
			['najbolji', 'the best'],
			['ovo je bolje', 'this is better'],
			['imate li nešto jeftinije?', 'do you have something cheaper?']
		])
	]),

	U('travel', 'putovanje', 'travel', 'A2', [
		L('getting-around', 'getting around', 'stanica is a station or a stop: autobuska stanica is the bus station', [
			['voz', 'train'],
			['autobus', 'bus'],
			['stanica', 'station / stop'],
			['aerodrom', 'airport'],
			['karta', 'ticket'],
			['taksi', 'taxi']
		]),
		L('tickets', 'tickets', 'karta becomes kartu when you ask for one, like kafa → kafu', [
			['jednu kartu za Novi Sad, molim', 'one ticket to Novi Sad, please'],
			['povratna karta', 'return ticket'],
			['kada polazi voz?', 'when does the train leave?'],
			['odakle polazi autobus?', 'where does the bus leave from?'],
			['koliko traje?', 'how long does it take?']
		]),
		L('at-the-hotel', 'at the hotel', 'za dve noći: for two nights. noć is night', [
			['soba', 'room'],
			['ključ', 'key'],
			['doručak', 'breakfast'],
			['imam rezervaciju', 'i have a reservation'],
			['za dve noći', 'for two nights']
		])
	]),

	U('health', 'zdravlje', 'health', 'A2', [
		L('the-body', 'the body', 'ruka is both hand and arm; noga is both foot and leg', [
			['glava', 'head'],
			['ruka', 'hand / arm'],
			['noga', 'leg / foot'],
			['stomak', 'stomach'],
			['zub', 'tooth'],
			['oko', 'eye']
		]),
		L('at-the-doctor', 'at the doctor', 'boli me + a body part: boli me glava, my head hurts', [
			['boli me glava', 'i have a headache'],
			['boli me stomak', 'my stomach hurts'],
			['bolestan sam', 'i’m ill', f('bolestan sam', 'bolesna sam')],
			['lekar', 'doctor'],
			['apoteka', 'pharmacy'],
			['treba mi lekar', 'i need a doctor']
		]),
		L('how-do-you-feel', 'how do you feel?', 'osećam se: i feel. bolje is better, gore is worse', [
			['kako se osećaš?', 'how do you feel?'],
			['osećam se bolje', 'i feel better'],
			['umoran sam', 'i’m tired', f('umoran sam', 'umorna sam')],
			['prehlađen sam', 'i have a cold', f('prehlađen sam', 'prehlađena sam')]
		])
	]),

	U('free', 'slobodno vreme', 'free time', 'A2', [
		L('weather', 'weather', 'vreme means both “weather” and “time”', [
			['kakvo je vreme?', 'what’s the weather like?'],
			['lepo je vreme', 'the weather is nice'],
			['pada kiša', 'it’s raining'],
			['pada sneg', 'it’s snowing'],
			['hladno je', 'it’s cold'],
			['toplo je', 'it’s warm']
		]),
		L('hobbies', 'hobbies', 'volim da + a verb: volim da čitam, i like to read', [
			['volim da čitam', 'i like to read'],
			['slušam muziku', 'i listen to music'],
			['igram fudbal', 'i play football'],
			['šetnja', 'a walk'],
			['bioskop', 'cinema']
		]),
		L('making-plans', 'making plans', 'hajde is the serbian “come on, let’s go”', [
			['imaš li vremena?', 'do you have time?'],
			['idemo u bioskop?', 'shall we go to the cinema?'],
			['hajde!', 'come on!'],
			['važi', 'deal'],
			['nažalost, ne mogu', 'unfortunately, i can’t']
		])
	])
];

/** What each unit is about, in a few words: shown under its name on the path. */
const ABOUT = {
	hello: 'greetings, thanks and how are you',
	who: 'your name, where you’re from, and to be',
	numbers: 'counting, and asking how many',
	family: 'parents, siblings, and what’s yours',
	food: 'ordering, and saying what you like',
	days: 'the week, and telling the time',
	town: 'places, and finding your way',
	verbs: 'what you do every day',
	cyrillic: 'the second alphabet, letter by letter',
	day: 'your morning, your evening, what you have to do',
	past: 'what you did and where you went',
	future: 'what you will do, and plans',
	shopping: 'prices, colours and sizes',
	travel: 'getting around, tickets, hotels',
	health: 'the body, the doctor, how you feel',
	free: 'weather, hobbies, meeting up'
};

/** @typedef {{ id: string, sr: string, en: string, alt: string[], note?: string, read: boolean, sentence: boolean, unit: string, lesson: string }} Item */
/** @typedef {{ id: string, title: string, tip: string, unit: string, index: number, items: Item[] }} Lesson */
/** @typedef {{ id: string, sr: string, en: string, about: string, level: 'A1' | 'A2', read: boolean, lessons: Lesson[], items: Item[] }} Unit */

/** An item's id: its Serbian, lowercase, without punctuation. */
export const itemKey = (sr) =>
	sr.normalize('NFC').toLowerCase().replace(/[.,!?¿¡;:"“”„'’()…]/g, '').replace(/\s+/g, ' ').trim();

/** @type {Unit[]} */
export const UNITS = RAW.map((u) => {
	const lessons = u.lessons.map((l, li) => {
		const lessonId = l.id;
		return {
			id: lessonId,
			title: l.title,
			tip: l.tip,
			unit: u.id,
			index: li,
			items: l.items.map(([sr, en, extra = {}]) => ({
				id: extra.id ?? itemKey(sr),
				sr,
				en,
				alt: extra.alt ?? [],
				note: extra.note,
				read: !!u.read,
				sentence: !u.read && sr.trim().split(/\s+/).length >= 3,
				unit: u.id,
				lesson: lessonId
			}))
		};
	});
	return { id: u.id, sr: u.sr, en: u.en, about: ABOUT[u.id] ?? '', level: u.level, read: !!u.read, lessons, items: lessons.flatMap((l) => l.items) };
});

export const LESSONS = UNITS.flatMap((u) => u.lessons);
export const ITEMS = UNITS.flatMap((u) => u.items);

// Two things with one id would share (and scramble) progress: refuse to start instead.
for (const [what, list] of /** @type {const} */ ([['unit', UNITS], ['lesson', LESSONS], ['item', ITEMS]])) {
	const seen = new Set();
	for (const x of list) {
		if (!x.id) throw new Error(`course.js: a ${what} has no id`);
		if (seen.has(x.id)) throw new Error(`course.js: two ${what}s share the id "${x.id}"`);
		seen.add(x.id);
	}
}
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const LESSON = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const UNIT = Object.fromEntries(UNITS.map((u) => [u.id, u]));

/**
 * The whole path in order: each unit's lessons, then its checkpoint.
 * A step is open once everything before it is done.
 */
export const PATH = UNITS.flatMap((u) => [
	...u.lessons.map((l) => ({ kind: /** @type {const} */ ('lesson'), id: l.id, unit: u.id })),
	{ kind: /** @type {const} */ ('test'), id: u.id, unit: u.id }
]);

// ---------------------------------------------------------------- saying it out loud

/** Every bit of Serbian the course can say: words, sentences, their other forms, unit names. */
export const SPEAKABLE = new Set([...ITEMS.flatMap((i) => [i.sr, ...i.alt]), ...UNITS.map((u) => u.sr)]);

const LATIN = { a: 'а', b: 'б', c: 'ц', č: 'ч', ć: 'ћ', d: 'д', đ: 'ђ', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ј', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', š: 'ш', t: 'т', u: 'у', v: 'в', z: 'з', ž: 'ж' };
const PAIRS = { dž: 'џ', lj: 'љ', nj: 'њ' };
/** Serbian Latin to Cyrillic, letter for letter (lj, nj and dž are one letter each). */
export function toCyrillic(text) {
	return text.replace(/d[žŽ]|[lLnN][jJ]|\p{L}/gu, (m) => {
		const low = m.toLowerCase();
		const out = PAIRS[low] ?? LATIN[low] ?? m;
		return m[0] !== m[0].toLowerCase() ? out.toUpperCase() : out;
	});
}
