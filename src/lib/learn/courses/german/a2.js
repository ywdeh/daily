// A2: the harder situations: offices, the doctor, work, calls, and talking about
// yesterday and tomorrow.
import { unit, lesson } from '../../build_course.js';

export const a2_units = [
	unit('papers', 'papers and offices', 'A2', [
		lesson('documents', 'documents', [
			['der Reisepass', 'passport'],
			['der Ausweis', 'id card'],
			['der Antrag', 'application'],
			['das Formular', 'form'],
			['die Unterschrift', 'signature'],
			['der Termin', 'appointment']
		]),
		lesson('at_the_office', 'at the office', [
			['wo ist das Bürgeramt?', 'where is the citizens’ office?'],
			['ich möchte mich anmelden', 'i’d like to register my address'],
			['ich brauche eine Aufenthaltserlaubnis', 'i need a residence permit'],
			['welche Unterlagen brauche ich?', 'which documents do i need?'],
			['wo muss ich unterschreiben?', 'where do i sign?'],
			['ich habe einen Termin', 'i have an appointment']
		]),
		lesson('bank_and_post', 'bank and post', [
			['ich möchte ein Konto eröffnen', 'i want to open a bank account'],
			['die Überweisung', 'bank transfer'],
			['wo ist die Post?', 'where is the post office?'],
			['ich schicke ein Paket', 'i’m sending a parcel'],
			['das Einschreiben', 'registered letter']
		])
	]),

	unit('health', 'doctor and pharmacy', 'A2', [
		lesson('body', 'what hurts', [
			['der Kopf', 'head'],
			['der Bauch', 'stomach'],
			['der Hals', 'throat'],
			['der Zahn', 'tooth'],
			['der Rücken', 'back'],
			['ich habe Kopfschmerzen', 'my head hurts'],
			['ich habe Bauchschmerzen', 'my stomach hurts']
		]),
		lesson('at_the_doctor', 'at the doctor', [
			['ich brauche einen Arzt', 'i need a doctor'],
			['ich habe Fieber', 'i have a fever'],
			['ich huste', 'i’m coughing'],
			['ich möchte einen Termin machen', 'i want to book an appointment'],
			['ich bin krankenversichert', 'i have health insurance'],
			['ich bin allergisch', 'i’m allergic']
		]),
		lesson('pharmacy', 'pharmacy and emergencies', [
			['wo ist die Apotheke?', 'where is the pharmacy?'],
			['das Rezept', 'prescription'],
			['etwas gegen Schmerzen', 'something for the pain'],
			['zweimal am Tag', 'twice a day'],
			['rufen Sie einen Krankenwagen!', 'call an ambulance!'],
			['Hilfe!', 'help!']
		])
	]),

	unit('work', 'work', 'A2', [
		lesson('job_words', 'the job', [
			['die Arbeit', 'job / work'],
			['das Gehalt', 'salary'],
			['der Vertrag', 'contract'],
			['der Kollege', 'colleague'],
			['der Chef', 'boss'],
			['die Schicht', 'shift']
		]),
		lesson('finding_work', 'finding work', [
			['ich suche Arbeit', 'i’m looking for work'],
			['ich habe Erfahrung', 'i have experience'],
			['wie hoch ist das Gehalt?', 'what’s the salary?'],
			['ich arbeite von neun bis fünf', 'i work from nine to five'],
			['der freie Tag', 'day off']
		]),
		lesson('on_the_job', 'on the job', [
			['ich komme zehn Minuten später', 'i’ll be ten minutes late'],
			['ich bin heute krank', 'i’m ill today'],
			['die Krankmeldung', 'sick note'],
			['können Sie mir das zeigen?', 'can you show me?'],
			['was soll ich machen?', 'what should i do?'],
			['ich habe eine Frage', 'i have a question'],
			['ich bin fertig', 'i’ve finished']
		])
	]),

	unit('phone', 'calls and messages', 'A2', [
		lesson('calling', 'on the phone', [
			['hier ist Anna', 'it’s Anna here'],
			['ich höre Sie schlecht', 'i can’t hear you well'],
			['können Sie langsamer sprechen?', 'could you speak more slowly?'],
			['falsch verbunden', 'wrong number']
		]),
		lesson('later', 'later', [
			['ich rufe Sie später an', 'i’ll call you later'],
			['ich schreibe Ihnen eine Nachricht', 'i’ll send you a message'],
			['ich melde mich', 'i’ll get in touch'],
			['ich warte auf Ihren Anruf', 'i’m waiting for your call']
		])
	]),

	unit('talk', 'yesterday and tomorrow', 'A2', [
		lesson('yesterday', 'yesterday', [
			['ich war beim Arzt', 'i was at the doctor’s'],
			['ich bin einkaufen gegangen', 'i went shopping'],
			['gestern habe ich den ganzen Tag gearbeitet', 'yesterday i worked all day'],
			['wie war es?', 'how was it?'],
			['es war schön', 'it was nice']
		]),
		lesson('tomorrow', 'tomorrow', [
			['morgen arbeite ich', 'tomorrow i’ll work'],
			['ich gehe zur Arbeit', 'i’m going to work'],
			['bis morgen', 'see you tomorrow'],
			['was machst du am Wochenende?', 'what are you doing at the weekend?'],
			['es wird kalt', 'it will be cold']
		]),
		lesson('small_talk', 'small talk', [
			['wie ist das Wetter?', 'what’s the weather like?'],
			['es ist kalt', 'it’s cold'],
			['es ist warm', 'it’s warm'],
			['es regnet', 'it’s raining'],
			['haben Sie Kinder?', 'do you have children?'],
			['ich habe eine Tochter', 'i have a daughter'],
			['ich habe einen Sohn', 'i have a son']
		])
	])
];
