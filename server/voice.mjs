import { SarvamError } from './sarvam.mjs';

const speakers = new Map([['maya', 'simran_enhi_companion'], ['aarav', 'shubh_enhi_companion']]);
const languages = new Set(['en-IN', 'hi-IN']);

export async function synthesizeInterviewSpeech(text, language, voice = 'maya') {
  const speaker = speakers.get(voice);
  if (typeof text !== 'string' || !text.trim() || text.length > 2500 || !languages.has(language) || !speaker) {
    throw new SarvamError(400, 'Choose a supported voice and language and provide up to 2,500 characters of text.');
  }
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError(503, 'Interviewer audio requires a Sarvam API key on the server.');

  const signal = AbortSignal.timeout(18000);
  let data;
  try {
    const response = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-subscription-key': key },
      redirect: 'error',
      signal,
      body: JSON.stringify({
        text: text.trim(),
        model: 'bulbul:v4-flash',
        speaker,
        language_code: language,
        output_audio_codec: 'wav',
      }),
    });
    if (response.status === 429) throw new SarvamError(429, 'Interviewer audio is busy. Try again in a moment.');
    if (!response.ok) throw new SarvamError(502, 'Sarvam could not generate interviewer audio.');
    data = await response.json();
  } catch (error) {
    if (error instanceof SarvamError) throw error;
    throw new SarvamError(signal.aborted ? 504 : 502, signal.aborted
      ? 'Interviewer audio took too long to generate.' : 'Interviewer audio is temporarily unavailable.');
  }

  const encoded = data?.audios?.[0];
  if (typeof encoded === 'string') {
    const audio = Buffer.from(encoded, 'base64');
    if (audio.length > 44 && audio.toString('ascii', 0, 4) === 'RIFF' && audio.toString('ascii', 8, 12) === 'WAVE') {
      return audio;
    }
  }
  throw new SarvamError(502, 'Sarvam did not return playable audio.');
}
