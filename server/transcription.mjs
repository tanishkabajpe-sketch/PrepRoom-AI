import { SarvamError } from './sarvam.mjs';

const formats = new Map([
  ['audio/webm', 'webm'], ['audio/mp4', 'm4a'], ['audio/ogg', 'ogg'],
]);
export const recordingTypes = [...formats.keys()];
export const maxRecordingBytes = 5 * 1024 * 1024;

export async function transcribeInterviewAnswer(bytes, type, language, clientSignal) {
  const extension = formats.get(type);
  if (!extension || !Buffer.isBuffer(bytes) || !bytes.length || !['en-IN', 'hi-IN'].includes(language)) {
    throw new SarvamError(400, 'Provide a supported recording and interview language.');
  }
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError(503, 'Voice transcription requires a Sarvam API key on the server.');

  const form = new FormData();
  form.set('file', new Blob([bytes], { type }), 'answer.' + extension);
  form.set('model', 'saaras:v4');
  form.set('mode', 'transcribe');
  form.set('language_code', language);
  const timeout = AbortSignal.timeout(22000);
  const signal = AbortSignal.any([timeout, clientSignal]);
  let result;
  try {
    const response = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST', body: form, signal, redirect: 'error', headers: { 'api-subscription-key': key },
    });
    if (response.status === 429) throw new SarvamError(429, 'Transcription is busy. Try again in a moment.');
    if (!response.ok) throw new SarvamError(502, 'Sarvam could not transcribe this recording.');
    result = await response.json();
  } catch (error) {
    if (error instanceof SarvamError) throw error;
    throw new SarvamError(timeout.aborted ? 504 : 502, timeout.aborted
      ? 'Transcription took too long.' : 'Transcription is temporarily unavailable.');
  }

  if (typeof result?.transcript !== 'string' || !result.transcript.trim()) {
    throw new SarvamError(422, 'No speech was detected. Try recording again.');
  }
  return result.transcript.trim();
}
