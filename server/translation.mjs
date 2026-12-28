import languages from '../shared/translation-languages.json' with { type: 'json' };
import { SarvamError } from './sarvam.mjs';

const english = 'en-IN';
const limit = 1000;

function splitText(text) {
  const chunks = [];
  let remaining = text.trim();
  while (remaining.length > limit) {
    const withinLimit = remaining.slice(0, limit);
    const whitespace = withinLimit.search(/\s+\S*$/u);
    let cut = whitespace > limit / 2 ? whitespace : limit;
    if (/[\uD800-\uDBFF]/u.test(remaining[cut - 1])) cut--;
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trimStart();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

async function translateChunk(input, source, target, key, signal) {
  const response = await fetch('https://api.sarvam.ai/translate', {
    method: 'POST', redirect: 'error', signal,
    headers: { 'Content-Type': 'application/json', 'api-subscription-key': key },
    body: JSON.stringify({ input, source_language_code: source, target_language_code: target, model: 'mayura:v1', mode: 'formal' }),
  });
  if (response.status === 429) throw new SarvamError(429, 'Translation is busy. Try again shortly.');
  if (!response.ok) throw new SarvamError(502, 'Mayura could not translate this text.');
  const { translated_text: translated } = await response.json();
  if (typeof translated !== 'string' || !translated.trim()) throw new SarvamError(502, 'Mayura returned no translation.');
  return translated.trim();
}

async function translateText(text, source, target, key, signal) {
  const chunks = splitText(text);
  const results = [];
  for (const chunk of chunks) {
    if (source !== english && target !== english) {
      const pivot = await translateChunk(chunk, source, english, key, signal);
      for (const segment of splitText(pivot)) results.push(await translateChunk(segment, english, target, key, signal));
    } else results.push(await translateChunk(chunk, source, target, key, signal));
  }
  return results.join(' ');
}

export async function translateBatch({ texts, source, target }, clientSignal) {
  if (typeof source !== 'string' || typeof target !== 'string' || !Object.hasOwn(languages, source) ||
    !Object.hasOwn(languages, target) || !Array.isArray(texts) || texts.length < 1 || texts.length > 6 ||
    !texts.every(value => typeof value === 'string' && value.trim() && value.length <= 3000)) {
    throw new SarvamError(400, 'Choose a supported language and valid text to translate.');
  }
  if (source === target) return texts;
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError(503, 'Translation needs a Sarvam API key on the server.');
  const timeout = AbortSignal.timeout(24000);
  const batch = new AbortController();
  const signal = AbortSignal.any([clientSignal, timeout, batch.signal]);
  try {
    return await Promise.all(texts.map(value => translateText(value, source, target, key, signal)));
  } catch (error) {
    batch.abort();
    if (error instanceof SarvamError) throw error;
    throw new SarvamError(timeout.aborted ? 504 : 502, timeout.aborted
      ? 'Translation took too long. The original text is still available.' : 'Translation failed. Try again or read the original.');
  }
}
