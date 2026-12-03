// Saying a phrase: the app's stored voice first (/api/say), else a voice on the device.

/** @type {HTMLAudioElement | null} */
let playing = null;

function device_voice(lang) {
	if (typeof speechSynthesis === 'undefined') return null;
	return speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith(lang)) ?? null;
}

/** Resolves false when there's no way to say it. @param {import('./build_course.js').Course} course */
export async function speak(text, course) {
	playing?.pause();
	if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
	const audio = new Audio(`/api/say?course=${encodeURIComponent(course.id)}&text=${encodeURIComponent(text)}`);
	playing = audio;
	try {
		await audio.play();
		return true;
	} catch {
		if (playing !== audio) return true;
		const voice = device_voice(course.voice);
		if (!voice) return false;
		const utterance = new SpeechSynthesisUtterance(text);
		utterance.voice = voice;
		utterance.lang = voice.lang;
		utterance.rate = 0.9;
		speechSynthesis.speak(utterance);
		return true;
	}
}
