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
const f = (masc, fem) => ({ alt: [fem], note: `Women say: ${fem}` });

const RAW = [
	// ---------------------------------------------------------------- A1
	U('hello', 'Zdravo', 'Hello', 'A1', [
		L('hello-and-goodbye', 'Hello and goodbye', 'Serbian is read exactly as written: each letter is always the same sound.', [
			['zdravo', 'hello'],
			['ćao', 'hi / bye', { note: 'Casual, with friends. ć sounds like a soft "ch".' }],
			['dobro jutro', 'good morning'],
			['dobar dan', 'good day', { note: 'The everyday polite hello.' }],
			['dobro veče', 'good evening'],
			['laku noć', 'good night'],
			['doviđenja', 'goodbye', { note: 'đ sounds like the j in "jeans".' }]
		]),
		L('please-and-thank-you', 'Please and thank you', 'Molim does double duty: "please" and "you’re welcome".', [
			['hvala', 'thank you'],
			['molim', 'please / you’re welcome'],
			['izvini', 'sorry', { note: 'To a friend. To anyone else: izvinite.' }],
			['izvinite', 'excuse me (polite)'],
			['da', 'yes'],
			['ne', 'no'],
			['nema na čemu', 'don’t mention it']
		]),
		L('how-are-you', 'How are you?', 'Si is "you are" to a friend. To be polite, use ste: Kako ste?', [
			['Kako si?', 'How are you?'],
			['Kako ste?', 'How are you? (polite)'],
			['Dobro sam.', 'I’m fine.'],
			['Dobro sam, hvala.', 'I’m fine, thanks.'],
			['A ti?', 'And you?'],
			['Nisam dobro.', 'I’m not well.'],
			['odlično', 'great']
		])
	]),

	U('who', 'Ko si ti?', 'Who are you?', 'A1', [
		L('my-name-is', 'My name is', 'Zovem se means "I call myself".', [
			['ja', 'I'],
			['ti', 'you', { note: 'One person you know well.' }],
			['Kako se zoveš?', 'What’s your name?'],
			['Zovem se Ana.', 'My name is Ana.'],
			['Drago mi je.', 'Nice to meet you.']
		]),
		L('to-be', 'To be', 'Biti, to be: ja sam, ti si, on je, mi smo, vi ste, oni su.', [
			['ja sam', 'I am'],
			['ti si', 'you are'],
			['on je', 'he is'],
			['ona je', 'she is'],
			['mi smo', 'we are'],
			['vi ste', 'you are (plural or polite)'],
			['oni su', 'they are']
		]),
		L('where-are-you-from', 'Where are you from?', 'Answer with iz and the place: iz Srbije, iz Beograda.', [
			['Odakle si?', 'Where are you from?'],
			['Ja sam iz Srbije.', 'I’m from Serbia.'],
			['Ja sam iz Beograda.', 'I’m from Belgrade.'],
			['Gde živiš?', 'Where do you live?'],
			['Živim u Beogradu.', 'I live in Belgrade.'],
			['Ja sam student.', 'I’m a student.', { alt: ['Ja sam studentkinja.'], note: 'Women say: studentkinja' }]
		]),
		L('question-words', 'Question words', 'Put one first and the question is made: Gde živiš? Kada dolaziš?', [
			['ko', 'who'],
			['šta', 'what'],
			['gde', 'where'],
			['kada', 'when'],
			['zašto', 'why'],
			['kako', 'how'],
			['Ko je to?', 'Who is that?']
		])
	]),

	U('numbers', 'Brojevi', 'Numbers', 'A1', [
		L('zero-to-five', 'Zero to five', 'Numbers come up everywhere, from prices to phone numbers.', [
			['nula', '0'],
			['jedan', '1'],
			['dva', '2'],
			['tri', '3'],
			['četiri', '4', { note: 'č is a hard "ch", like in "church".' }],
			['pet', '5']
		]),
		L('six-to-ten', 'Six to ten', 'Say them out loud as you go: šest, sedam, osam, devet, deset.', [
			['šest', '6'],
			['sedam', '7'],
			['osam', '8'],
			['devet', '9'],
			['deset', '10']
		]),
		L('teens-and-tens', 'Teens and tens', 'Teens add -naest: jedanaest, dvanaest. Tens add -deset: dvadeset, trideset.', [
			['jedanaest', '11'],
			['dvanaest', '12'],
			['petnaest', '15'],
			['dvadeset', '20'],
			['trideset', '30'],
			['sto', '100']
		]),
		L('how-many', 'How many?', 'Koliko asks "how much" and "how many".', [
			['koliko', 'how much / how many'],
			['Koliko imaš godina?', 'How old are you?'],
			['Imam trideset godina.', 'I’m thirty years old.'],
			['broj', 'number'],
			['Koji je tvoj broj telefona?', 'What’s your phone number?']
		])
	]),

	U('family', 'Porodica', 'Family', 'A1', [
		L('parents', 'Parents', 'Mama and tata are what people say day to day. Majka and otac are a little more formal.', [
			['porodica', 'family'],
			['mama', 'mom'],
			['tata', 'dad'],
			['majka', 'mother'],
			['otac', 'father'],
			['roditelji', 'parents']
		]),
		L('brothers-sisters-children', 'Brothers, sisters, children', 'Dete is one child, deca is children.', [
			['brat', 'brother'],
			['sestra', 'sister'],
			['sin', 'son'],
			['ćerka', 'daughter'],
			['dete', 'child'],
			['deca', 'children']
		]),
		L('mine', 'Mine', 'Moj goes with masculine words, moja with feminine ones, which mostly end in -a.', [
			['moj tata', 'my dad'],
			['moja mama', 'my mom'],
			['Ovo je moj brat.', 'This is my brother.'],
			['Ovo je moja sestra.', 'This is my sister.'],
			['muž', 'husband'],
			['žena', 'wife / woman', { note: 'ž sounds like the s in "pleasure".' }]
		]),
		L('i-have', 'I have', 'After imam, words shift a little: sestra becomes sestru, brat becomes brata.', [
			['imam', 'I have'],
			['nemam', 'I don’t have'],
			['Imam brata.', 'I have a brother.'],
			['Imam sestru.', 'I have a sister.'],
			['Imaš li decu?', 'Do you have children?']
		])
	]),

	U('food', 'Hrana i piće', 'Food and drink', 'A1', [
		L('drinks', 'Drinks', 'Kafa in Serbia often means strong domaća kafa, home-style coffee.', [
			['voda', 'water'],
			['kafa', 'coffee'],
			['čaj', 'tea'],
			['mleko', 'milk'],
			['sok', 'juice'],
			['pivo', 'beer'],
			['vino', 'wine']
		]),
		L('food', 'Food', 'Hleb (bread) is on the table at almost every meal.', [
			['hleb', 'bread'],
			['sir', 'cheese'],
			['meso', 'meat'],
			['riba', 'fish'],
			['jabuka', 'apple'],
			['salata', 'salad']
		]),
		L('ordering', 'Ordering', 'When you ask for something, -a turns into -u: kafa → kafu, voda → vodu.', [
			['Jednu kafu, molim.', 'One coffee, please.'],
			['Hoću vodu.', 'I want water.'],
			['Može jedan čaj?', 'Could I get a tea?'],
			['Račun, molim.', 'The bill, please.'],
			['Prijatno!', 'Enjoy your meal!'],
			['Živeli!', 'Cheers!']
		]),
		L('what-i-like', 'What I like', 'Volim is "I love" and "I like". Ne volim: I don’t like.', [
			['Volim kafu.', 'I like coffee.'],
			['Ne volim mleko.', 'I don’t like milk.'],
			['Gladan sam.', 'I’m hungry.', f('Gladan sam.', 'Gladna sam.')],
			['Žedan sam.', 'I’m thirsty.', f('Žedan sam.', 'Žedna sam.')],
			['ukusno', 'tasty'],
			['Ovo je ukusno.', 'This is tasty.']
		])
	]),

	U('days', 'Dani i vreme', 'Days and time', 'A1', [
		L('monday-to-thursday', 'Monday to Thursday', 'Days take no capital letter in Serbian, and the week starts on Monday.', [
			['ponedeljak', 'Monday'],
			['utorak', 'Tuesday'],
			['sreda', 'Wednesday'],
			['četvrtak', 'Thursday']
		]),
		L('friday-to-sunday', 'Friday to Sunday', 'Nedelja means both "Sunday" and "week".', [
			['petak', 'Friday'],
			['subota', 'Saturday'],
			['nedelja', 'Sunday / week'],
			['vikend', 'weekend']
		]),
		L('today-and-tomorrow', 'Today and tomorrow', 'Danas, sutra, juče: today, tomorrow, yesterday.', [
			['danas', 'today'],
			['sutra', 'tomorrow'],
			['juče', 'yesterday'],
			['sada', 'now'],
			['Danas je petak.', 'Today is Friday.'],
			['Sutra je subota.', 'Tomorrow is Saturday.']
		]),
		L('what-time-is-it', 'What time is it?', 'One sat, two to four sata, five and up sati.', [
			['Koliko je sati?', 'What time is it?'],
			['Sada je pet sati.', 'It’s five o’clock.'],
			['Sada je dva sata.', 'It’s two o’clock.'],
			['ujutru', 'in the morning'],
			['popodne', 'in the afternoon'],
			['uveče', 'in the evening']
		]),
		L('months-and-seasons', 'Months and seasons', 'Months are small letters too, and sound like the English ones: januar, maj, decembar.', [
			['mesec', 'month'],
			['januar', 'January'],
			['jun', 'June'],
			['decembar', 'December'],
			['proleće', 'spring'],
			['leto', 'summer'],
			['jesen', 'autumn'],
			['zima', 'winter']
		])
	]),

	U('town', 'Grad', 'In town', 'A1', [
		L('places', 'Places', 'Pijaca, the open market, is the place for fresh fruit and vegetables.', [
			['kuća', 'house'],
			['stan', 'flat'],
			['prodavnica', 'shop'],
			['pijaca', 'market'],
			['banka', 'bank'],
			['škola', 'school'],
			['bolnica', 'hospital']
		]),
		L('where-is-it', 'Where is it?', 'Gde je…? is "where is…?". The answer is often levo, desno or pravo.', [
			['Gde je banka?', 'Where is the bank?'],
			['levo', 'left'],
			['desno', 'right'],
			['pravo', 'straight ahead'],
			['blizu', 'near'],
			['daleko', 'far'],
			['Da li je daleko?', 'Is it far?']
		]),
		L('going-places', 'Going places', 'Idem u + a place: idem u školu. A few places take na: na posao, na pijacu.', [
			['Gde ideš?', 'Where are you going?'],
			['Idem kući.', 'I’m going home.'],
			['Idem u prodavnicu.', 'I’m going to the shop.'],
			['Idem na posao.', 'I’m going to work.'],
			['Idem na pijacu.', 'I’m going to the market.']
		])
	]),

	U('verbs', 'Šta radiš?', 'Everyday verbs', 'A1', [
		L('i-do', 'I do', 'Most verbs end in -m when you talk about yourself: radim, govorim, razumem.', [
			['radim', 'I work / I do'],
			['govorim', 'I speak'],
			['razumem', 'I understand'],
			['znam', 'I know'],
			['učim', 'I learn'],
			['živim', 'I live']
		]),
		L('getting-by', 'Getting by', 'These six get you through most conversations while you’re learning.', [
			['Govorim malo srpski.', 'I speak a little Serbian.'],
			['Učim srpski.', 'I’m learning Serbian.'],
			['Ne razumem.', 'I don’t understand.'],
			['Ne znam.', 'I don’t know.'],
			['Polako, molim vas.', 'Slowly, please.'],
			['Možete li ponoviti?', 'Could you say that again?']
		]),
		L('you-we-they', 'You, we, they', 'Radim, radiš, radi, radimo, radite, rade. The ending already says who, so ja and ti are often left out.', [
			['radiš', 'you work'],
			['radi', 'he / she works'],
			['radimo', 'we work'],
			['radite', 'you all work'],
			['rade', 'they work'],
			['Šta radiš?', 'What are you doing?']
		]),
		L('eat-drink-want-can', 'Eat, drink, want, can', 'Hoću (I want) and mogu (I can) are irregular, but you’ll hear them constantly.', [
			['jedem', 'I eat'],
			['pijem', 'I drink'],
			['hoću', 'I want'],
			['mogu', 'I can'],
			['Šta piješ?', 'What are you drinking?'],
			['Mogu li da platim?', 'Can I pay?']
		]),
		L('work', 'Work', 'Radim kao + a job: radim kao programer. Or just: ja sam lekar.', [
			['posao', 'job / work'],
			['Gde radiš?', 'Where do you work?'],
			['Radim u banci.', 'I work at a bank.'],
			['Radim kao programer.', 'I work as a programmer.', { alt: ['Radim kao programerka.'], note: 'Women say: programerka' }],
			['Čime se baviš?', 'What do you do for a living?'],
			['nezaposlen', 'unemployed', { alt: ['nezaposlena'], note: 'Women say: nezaposlena' }]
		])
	]),

	U('cyrillic', 'Ćirilica', 'Reading Cyrillic', 'A1', [
		L('familiar-letters', 'Familiar letters', 'Serbian has two alphabets. Signs and menus often use Cyrillic, and these letters look and sound just like Latin ones.', [
			['а', 'a'],
			['е', 'e'],
			['к', 'k'],
			['м', 'm'],
			['о', 'o'],
			['т', 't'],
			['ј', 'j']
		]),
		L('false-friends', 'False friends', 'These look like Latin letters but are other sounds. Р is r, Н is n, С is s.', [
			['в', 'v'],
			['н', 'n'],
			['р', 'r'],
			['с', 's'],
			['у', 'u'],
			['х', 'h'],
			['ц', 'c']
		]),
		L('new-shapes', 'New shapes', 'New letters, but sounds you already know.', [
			['б', 'b'],
			['г', 'g'],
			['д', 'd'],
			['з', 'z'],
			['и', 'i'],
			['л', 'l'],
			['п', 'p'],
			['ф', 'f']
		]),
		L('serbian-letters', 'Serbian letters', 'Each of these is one letter in Cyrillic, even where Latin needs two: љ is lj, њ is nj.', [
			['ж', 'ž'],
			['ч', 'č'],
			['ћ', 'ć'],
			['ш', 'š'],
			['ђ', 'đ'],
			['џ', 'dž'],
			['љ', 'lj'],
			['њ', 'nj']
		]),
		L('reading-words', 'Reading words', 'Read letter by letter. Every word here is one you already know.', [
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
	U('day', 'Moj dan', 'My day', 'A2', [
		L('morning', 'Morning', 'Some verbs come with se: budim se, I wake up. Se stays put while the verb changes: budiš se, budi se.', [
			['Budim se u sedam.', 'I wake up at seven.'],
			['Ustajem rano.', 'I get up early.'],
			['Tuširam se.', 'I take a shower.'],
			['Oblačim se.', 'I get dressed.'],
			['Doručkujem.', 'I have breakfast.'],
			['rano', 'early'],
			['kasno', 'late']
		]),
		L('evening', 'Evening', 'Uvek, ponekad, nikad: always, sometimes, never. Nikad comes with ne: nikad ne gledam.', [
			['Vraćam se kući.', 'I come back home.'],
			['Spremam večeru.', 'I make dinner.'],
			['Gledam televiziju.', 'I watch TV.'],
			['Idem na spavanje.', 'I go to bed.'],
			['uvek', 'always'],
			['ponekad', 'sometimes'],
			['nikad', 'never']
		]),
		L('have-to', 'Have to', 'Moram da + a verb: moram da radim, I have to work. Treba mi + a thing: treba mi taksi, I need a taxi.', [
			['Moram da idem.', 'I have to go.'],
			['Moram da radim.', 'I have to work.'],
			['Ne moram.', 'I don’t have to.'],
			['Moraš li da ideš?', 'Do you have to go?'],
			['Treba mi pomoć.', 'I need help.'],
			['Treba mi taksi.', 'I need a taxi.']
		])
	]),

	U('past', 'Juče', 'The past', 'A2', [
		L('i-was', 'I was', 'Past = sam + a word ending in -o for men or -la for women: bio sam, bila sam.', [
			['Bio sam kod kuće.', 'I was at home.', f('Bio sam kod kuće.', 'Bila sam kod kuće.')],
			['Bila je u gradu.', 'She was in town.'],
			['Gde si bio?', 'Where were you?', f('Gde si bio?', 'Gde si bila?')],
			['prošle nedelje', 'last week'],
			['pre dva dana', 'two days ago']
		]),
		L('i-did', 'I did', 'Swap -ti for -o (or -la): raditi → radio, gledati → gledao.', [
			['Radio sam.', 'I worked.', f('Radio sam.', 'Radila sam.')],
			['Gledao sam film.', 'I watched a film.', f('Gledao sam film.', 'Gledala sam film.')],
			['Jeo sam.', 'I ate.', f('Jeo sam.', 'Jela sam.')],
			['Pio sam kafu.', 'I drank coffee.', f('Pio sam kafu.', 'Pila sam kafu.')],
			['Šta si radio juče?', 'What did you do yesterday?', f('Šta si radio juče?', 'Šta si radila juče?')]
		]),
		L('i-went', 'I went', 'Ići (to go) has its own past: išao sam, išla sam.', [
			['Išao sam u grad.', 'I went to town.', f('Išao sam u grad.', 'Išla sam u grad.')],
			['Bio sam u Beogradu.', 'I was in Belgrade.', f('Bio sam u Beogradu.', 'Bila sam u Beogradu.')],
			['Video sam.', 'I saw.', f('Video sam.', 'Videla sam.')],
			['Nisam bio tamo.', 'I wasn’t there.', f('Nisam bio tamo.', 'Nisam bila tamo.')],
			['tamo', 'there']
		])
	]),

	U('future', 'Sutra', 'The future', 'A2', [
		L('i-will', 'I will', 'Future = ću, ćeš, će + the verb: ja ću raditi. Shorter: radiću.', [
			['Sutra ću raditi.', 'Tomorrow I’ll work.', { alt: ['Radiću sutra.'] }],
			['Ići ću u grad.', 'I’ll go to town.'],
			['Šta ćeš raditi?', 'What will you do?'],
			['Doći ću.', 'I’ll come.'],
			['Videćemo.', 'We’ll see.']
		]),
		L('plans', 'Plans', 'Vidimo se: see you, literally "we see each other".', [
			['Vidimo se!', 'See you!'],
			['Vidimo se sutra!', 'See you tomorrow!'],
			['za vikend', 'at the weekend'],
			['Šta radiš za vikend?', 'What are you doing at the weekend?'],
			['Biće lepo vreme.', 'The weather will be nice.']
		])
	]),

	U('shopping', 'Kupovina', 'Shopping', 'A2', [
		L('how-much', 'How much?', 'Prices are in dinari, Serbian dinars.', [
			['Koliko košta?', 'How much does it cost?'],
			['To je skupo.', 'That’s expensive.'],
			['jeftino', 'cheap'],
			['Imate li hleb?', 'Do you have bread?'],
			['Uzeću ovo.', 'I’ll take this.'],
			['Može karticom?', 'Can I pay by card?', { id: 'može kartica' }]
		]),
		L('colours', 'Colours', 'Colours change with the word: crven auto, crvena kuća.', [
			['crven', 'red'],
			['plav', 'blue'],
			['zelen', 'green'],
			['žut', 'yellow'],
			['beo', 'white'],
			['crn', 'black']
		]),
		L('big-and-small', 'Big and small', 'Imate li veće? asks for a bigger one; manje is a smaller one.', [
			['veliki', 'big'],
			['mali', 'small'],
			['nov', 'new'],
			['star', 'old'],
			['Imate li veće?', 'Do you have a bigger one?'],
			['Imate li manje?', 'Do you have a smaller one?']
		]),
		L('better-and-best', 'Better and best', 'Comparing adds -iji: jeftin → jeftiniji, cheaper. Naj- in front makes the most: najjeftiniji.', [
			['jeftiniji', 'cheaper'],
			['skuplji', 'more expensive'],
			['bolji', 'better'],
			['najbolji', 'the best'],
			['Ovo je bolje.', 'This is better.'],
			['Imate li nešto jeftinije?', 'Do you have something cheaper?']
		])
	]),

	U('travel', 'Putovanje', 'Travel', 'A2', [
		L('getting-around', 'Getting around', 'Stanica is a station or a stop: autobuska stanica is the bus station.', [
			['voz', 'train'],
			['autobus', 'bus'],
			['stanica', 'station / stop'],
			['aerodrom', 'airport'],
			['karta', 'ticket'],
			['taksi', 'taxi']
		]),
		L('tickets', 'Tickets', 'Karta becomes kartu when you ask for one, like kafa → kafu.', [
			['Jednu kartu za Novi Sad, molim.', 'One ticket to Novi Sad, please.'],
			['povratna karta', 'return ticket'],
			['Kada polazi voz?', 'When does the train leave?'],
			['Odakle polazi autobus?', 'Where does the bus leave from?'],
			['Koliko traje?', 'How long does it take?']
		]),
		L('at-the-hotel', 'At the hotel', 'Za dve noći: for two nights. Noć is night.', [
			['soba', 'room'],
			['ključ', 'key'],
			['doručak', 'breakfast'],
			['Imam rezervaciju.', 'I have a reservation.'],
			['Za dve noći.', 'For two nights.']
		])
	]),

	U('health', 'Zdravlje', 'Health', 'A2', [
		L('the-body', 'The body', 'Ruka is both hand and arm; noga is both foot and leg.', [
			['glava', 'head'],
			['ruka', 'hand / arm'],
			['noga', 'leg / foot'],
			['stomak', 'stomach'],
			['zub', 'tooth'],
			['oko', 'eye']
		]),
		L('at-the-doctor', 'At the doctor', 'Boli me + a body part: boli me glava, my head hurts.', [
			['Boli me glava.', 'I have a headache.'],
			['Boli me stomak.', 'My stomach hurts.'],
			['Bolestan sam.', 'I’m ill.', f('Bolestan sam.', 'Bolesna sam.')],
			['lekar', 'doctor'],
			['apoteka', 'pharmacy'],
			['Treba mi lekar.', 'I need a doctor.']
		]),
		L('how-do-you-feel', 'How do you feel?', 'Osećam se: I feel. Bolje is better, gore is worse.', [
			['Kako se osećaš?', 'How do you feel?'],
			['Osećam se bolje.', 'I feel better.'],
			['Umoran sam.', 'I’m tired.', f('Umoran sam.', 'Umorna sam.')],
			['Prehlađen sam.', 'I have a cold.', f('Prehlađen sam.', 'Prehlađena sam.')]
		])
	]),

	U('free', 'Slobodno vreme', 'Free time', 'A2', [
		L('weather', 'Weather', 'Vreme means both "weather" and "time".', [
			['Kakvo je vreme?', 'What’s the weather like?'],
			['Lepo je vreme.', 'The weather is nice.'],
			['Pada kiša.', 'It’s raining.'],
			['Pada sneg.', 'It’s snowing.'],
			['Hladno je.', 'It’s cold.'],
			['Toplo je.', 'It’s warm.']
		]),
		L('hobbies', 'Hobbies', 'Volim da + a verb: volim da čitam, I like to read.', [
			['Volim da čitam.', 'I like to read.'],
			['Slušam muziku.', 'I listen to music.'],
			['Igram fudbal.', 'I play football.'],
			['šetnja', 'a walk'],
			['bioskop', 'cinema']
		]),
		L('making-plans', 'Making plans', 'Hajde is the Serbian "come on, let’s go".', [
			['Imaš li vremena?', 'Do you have time?'],
			['Idemo u bioskop?', 'Shall we go to the cinema?'],
			['Hajde!', 'Come on!'],
			['Važi.', 'Deal.'],
			['Nažalost, ne mogu.', 'Unfortunately, I can’t.']
		])
	])
];

/** What each unit is about, in a few words: shown under its name on the path. */
const ABOUT = {
	hello: 'Greetings, thanks and how are you',
	who: 'Your name, where you’re from, and to be',
	numbers: 'Counting, and asking how many',
	family: 'Parents, siblings, and what’s yours',
	food: 'Ordering, and saying what you like',
	days: 'The week, and telling the time',
	town: 'Places, and finding your way',
	verbs: 'What you do every day',
	cyrillic: 'The second alphabet, letter by letter',
	day: 'Your morning, your evening, what you have to do',
	past: 'What you did and where you went',
	future: 'What you will do, and plans',
	shopping: 'Prices, colours and sizes',
	travel: 'Getting around, tickets, hotels',
	health: 'The body, the doctor, how you feel',
	free: 'Weather, hobbies, meeting up'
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
