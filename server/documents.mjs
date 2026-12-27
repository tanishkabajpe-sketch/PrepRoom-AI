import { SarvamError } from './sarvam.mjs';

const base = 'https://api.sarvam.ai/doc-ai/v1/job';
const jobs = new Map();
const lifetime = 10 * 60 * 1000;

export const maxFileBytes = 10 * 1024 * 1024;
export const documentTypes = ['application/pdf', 'image/png', 'image/jpeg'];

function matchesDocument(bytes, type) {
  if (!Buffer.isBuffer(bytes)) return false;
  if (type === 'application/pdf') return bytes.subarray(0, 5).toString() === '%PDF-';
  if (type === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
  return type === 'image/jpeg' && bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'));
}

async function documentRequest(path, init) {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError(503, 'Document extraction needs a Sarvam API key on the server.');
  let response;
  try {
    response = await fetch(base + path, {
      ...init, headers: { 'api-subscription-key': key }, signal: AbortSignal.timeout(18000), redirect: 'error',
    });
  } catch {
    throw new SarvamError(502, 'Could not reach Document AI.');
  }
  if (response.status === 429) throw new SarvamError(429, 'Document AI is busy. Try again in a moment.');
  if (!response.ok) throw new SarvamError(502, 'Document AI could not process the file.');
  try {
    return await response.json();
  } catch {
    throw new SarvamError(502, 'Document AI returned an unreadable response.');
  }
}

export async function submitDocument(bytes, type, language) {
  if (!matchesDocument(bytes, type)) throw new SarvamError(400, 'Choose a valid JPG, PNG, or PDF file.');
  const now = Date.now();
  for (const [id, job] of jobs) if (job.expires <= now) jobs.delete(id);
  if (jobs.size >= 100) throw new SarvamError(503, 'Too many documents are being processed. Try again later.');
  const id = crypto.randomUUID();
  const job = { expires: now + lifetime };
  jobs.set(id, job);
  try {
    const form = new FormData();
    const extension = type === 'application/pdf' ? 'pdf' : type === 'image/png' ? 'png' : 'jpg';
    form.set('file', new Blob([bytes], { type }), 'assignment.' + extension);
    form.set('language', language);
    form.set('output_format', 'json');
    const result = await documentRequest('/parse', { method: 'POST', body: form });
    if (typeof result.job_id !== 'string' || !result.job_id) {
      throw new SarvamError(502, 'Document AI did not return a job for this file.');
    }
    job.providerId = encodeURIComponent(result.job_id);
    return { id };
  } catch (error) {
    jobs.delete(id);
    throw error;
  }
}

export async function readDocument(id) {
  const job = jobs.get(id);
  if (!job?.providerId || job.expires <= Date.now()) {
    jobs.delete(id);
    throw new SarvamError(404, 'The document job expired. Try uploading it again.');
  }
  if (job.result) return job.result;
  const path = '/' + job.providerId;
  const state = await documentRequest(path + '/status');
  if (['failed', 'rejected'].includes(state.status)) {
    jobs.delete(id);
    throw new SarvamError(422, 'Document AI could not extract text from this file.');
  }
  if (!['completed', 'partially_completed'].includes(state.status)) return { status: 'processing' };
  const result = await documentRequest(path + '/results');
  const documents = Array.isArray(result.documents) ? result.documents : [];
  const text = documents.flatMap(document => (document.pages ?? []).slice().sort((a, b) => a.page_num - b.page_num)
    .flatMap(page => (page.blocks ?? []).slice().sort((a, b) => a.reading_order - b.reading_order)
      .map(block => typeof block.text === 'string' ? block.text.trim() : '').filter(Boolean))).join('\n\n');
  if (!text) throw new SarvamError(422, 'Document AI did not find any readable text.');
  job.result = {
    status: 'complete', text: text.slice(0, 30000), truncated: text.length > 30000,
    partial: state.status === 'partially_completed' || documents.some(document => document.partial),
  };
  return job.result;
}
