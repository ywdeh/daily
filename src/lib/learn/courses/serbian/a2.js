// A2: the harder situations: offices, the doctor, work, calls, and talking about
// yesterday and tomorrow.
import { unit, lesson } from '../../build_course.js';
import { women_say } from '../women_say.js';

export const a2_units = [
	unit('papers', 'papers and offices', 'A2', [
		lesson('documents', 'documents', [
			['pasoš', 'passport'],
			['lična karta', 'id card'],
			['zahtev', 'application'],
			['obrazac', 'form'],
			['potpis', 'signature'],
			['šalter', 'counter']
		]),
		lesson('at_the_office', 'at the office', [
			['treba mi privremeni boravak', 'i need temporary residence'],
			['gde se predaje zahtev?', 'where do i hand in the application?'],
			['koja dokumenta su potrebna?', 'which documents are needed?', { alt: ['koji dokumenti su potrebni?'] }],
			['gde da potpišem?', 'where do i sign?'],
			['ko je poslednji u redu?', 'who’s last in the queue?'],
			['imam zakazan termin', 'i have an appointment']
		]),
		lesson('bank_and_post', 'bank and post', [
			['želim da otvorim račun u banci', 'i want to open a bank account'],
			['uplatnica', 'payment slip'],
			['gde je pošta?', 'where is the post office?'],
			['šaljem paket', 'i’m sending a parcel'],
			['preporučeno pismo', 'registered letter']
		])
	]),

	unit('health', 'doctor and pharmacy', 'A2', [
		lesson('body', 'what hurts', [
			['glava', 'head'],
			['stomak', 'stomach'],
			['grlo', 'throat'],
			['zub', 'tooth'],
			['leđa', 'back'],
			['boli me glava', 'my head hurts'],
			['boli me stomak', 'my stomach hurts']
		]),
		lesson('at_the_doctor', 'at the doctor', [
			['treba mi lekar', 'i need a doctor'],
			['imam temperaturu', 'i have a fever'],
			['kašljem', 'i’m coughing'],
			['želim da zakažem pregled', 'i want to book a check-up'],
			['imam zdravstveno osiguranje', 'i have health insurance'],
			['alergičan sam', 'i’m allergic', women_say('alergična sam')]
		]),
		lesson('pharmacy', 'pharmacy and emergencies', [
			['gde je apoteka?', 'where is the pharmacy?'],
			['recept', 'prescription'],
			['nešto protiv bolova', 'something for the pain'],
			['dva puta dnevno', 'twice a day'],
			['pozovite hitnu pomoć!', 'call an ambulance!'],
			['u pomoć!', 'help!']
		])
	]),

	unit('work', 'work', 'A2', [
		lesson('job_words', 'the job', [
			['posao', 'job / work'],
			['plata', 'salary'],
			['ugovor', 'contract'],
			['kolega', 'colleague'],
			['šef', 'boss'],
			['smena', 'shift']
		]),
		lesson('finding_work', 'finding work', [
			['tražim posao', 'i’m looking for work'],
			['imam iskustva', 'i have experience', { alt: ['imam iskustvo'] }],
			['kolika je plata?', 'what’s the salary?'],
			['radim od devet do pet', 'i work from nine to five'],
			['slobodan dan', 'day off']
		]),
		lesson('on_the_job', 'on the job', [
			['kasnim deset minuta', 'i’m ten minutes late'],
			['danas sam bolestan', 'i’m ill today', women_say('danas sam bolesna')],
			['možete li da mi pokažete?', 'can you show me?'],
			['šta treba da radim?', 'what should i do?'],
			['imam pitanje', 'i have a question'],
			['završio sam', 'i’ve finished', women_say('završila sam')]
		])
	]),

	unit('phone', 'calls and messages', 'A2', [
		lesson('calling', 'on the phone', [
			['halo', 'hello (on the phone)'],
			['ovde Ana', 'it’s Ana here'],
			['ne čujem vas dobro', 'i can’t hear you well'],
			['možete li da govorite sporije?', 'could you speak more slowly?'],
			['pogrešan broj', 'wrong number']
		]),
		lesson('later', 'later', [
			['pozvaću vas kasnije', 'i’ll call you later'],
			['poslaću vam poruku', 'i’ll send you a message'],
			['javiću se', 'i’ll get in touch'],
			['čekam vaš poziv', 'i’m waiting for your call']
		])
	]),

	unit('talk', 'yesterday and tomorrow', 'A2', [
		lesson('yesterday', 'yesterday', [
			['bio sam kod lekara', 'i was at the doctor’s', women_say('bila sam kod lekara')],
			['išao sam u prodavnicu', 'i went to the shop', women_say('išla sam u prodavnicu')],
			['juče sam radio ceo dan', 'yesterday i worked all day', women_say('juče sam radila ceo dan')],
			['kako je bilo?', 'how was it?'],
			['bilo je lepo', 'it was nice']
		]),
		lesson('tomorrow', 'tomorrow', [
			['sutra ću raditi', 'tomorrow i’ll work'],
			['idem na posao', 'i’m going to work'],
			['vidimo se sutra', 'see you tomorrow'],
			['šta ćeš raditi za vikend?', 'what will you do at the weekend?'],
			['biće hladno', 'it will be cold']
		]),
		lesson('small_talk', 'small talk', [
			['kakvo je vreme?', 'what’s the weather like?'],
			['hladno je', 'it’s cold'],
			['toplo je', 'it’s warm'],
			['pada kiša', 'it’s raining'],
			['imate li dece?', 'do you have children?'],
			['imam ćerku', 'i have a daughter'],
			['imam sina', 'i have a son']
		])
	])
];
