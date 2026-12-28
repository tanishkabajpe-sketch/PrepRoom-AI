import { maxRecordingBytes, recordingTypes, transcribeInterviewAnswer } from './transcription.mjs';
import { loadEnvFile } from 'node:process';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { makeWarmup, readTaskContext, makeSession, makeFollowup, makeReport } from './practice.mjs';

import { documentTypes, maxFileBytes, readDocument, submitDocument } from './documents.mjs';
import { synthesizeInterviewSpeech } from './voice.mjs';
import { checkQuestAnswer, startQuest } from './quest.mjs';
import { generateInterviewQuestions, SarvamError } from './sarvam.mjs';

try {
  loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const app = express();
const port = Number(process.env.PORT || 3000);
app.use('/api', express.json({ limit: '200kb' }));

function warmupQuestions({ domain = '', tasks } = {}) {
  const task = readTaskContext(tasks);
  return typeof domain === 'string' && domain.length <= 100 && task !== null ? makeWarmup(domain.trim(), task) : null;
}

app.get('/api/capabilities', (_request, response) => {
  response.set('Cache-Control', 'no-store').json({ sarvamConfigured: Boolean(process.env.SARVAM_API_KEY?.trim()) });
});

app.get('/api/warmup', (_request, response) => response.json(warmupQuestions().map(({ correct, explanation, ...question }) => question)));
app.post('/api/warmup', (request, response) => {
  const questions = warmupQuestions(request.body ?? {});
  if (!questions) return response.status(400).json({ error: 'Check the domain and task descriptions.' });
  response.json(questions.map(({ correct, explanation, ...question }) => question));
});
app.post('/api/warmup/check', (request, response) => {
  const question = warmupQuestions(request.body ?? {})?.find(item => item.id === request.body?.id);
  const choice = request.body?.choice;
  if (!question || !Number.isInteger(choice) || choice < 0 || choice >= question.options.length) {
    return response.status(400).json({ error: 'Choose a valid answer.' });
  }
  response.json({ correct: question.correct, explanation: question.explanation });
});
app.post('/api/documents', express.raw({ type: documentTypes, limit: maxFileBytes, inflate: false }), async (request, response) => {
  const type = documentTypes.find(candidate => request.is(candidate));
  const language = request.query.language;
  if (!type || !['en-IN', 'hi-IN', 'indic'].includes(language)) {
    throw new SarvamError(400, 'Choose a JPG, PNG, or PDF and a supported document language.');
  }
  response.status(202).json(await submitDocument(request.body, type, language));
});
app.get('/api/documents/:id', async (request, response) => {
  response.set('Cache-Control', 'no-store').json(await readDocument(request.params.id));
});
app.post('/api/quest', async (request, response) => {
  const { domain, tasks, language, mode = 'sarvam' } = request.body ?? {};
  const task = readTaskContext(tasks);
  if (typeof domain !== 'string' || !domain.trim() || domain.length > 100 || task === null ||
    !['English', 'Hindi'].includes(language) || !['sarvam', 'sample'].includes(mode)) {
    throw new SarvamError(400, 'Check the domain, document text, and quiz language.');
  }
  response.json(await startQuest({ domain: domain.trim(), task, language }, mode));
});
app.post('/api/quest/:id/answer', (request, response) => {
  const { questionId, choice } = request.body ?? {};
  response.json(checkQuestAnswer(request.params.id, questionId, choice));
});
app.post('/api/session', async (request, response) => {
  const { type, role, domain, organization, task: legacyTask, tasks, duration = 15, mode = 'sarvam',
    experience = 'Student or fresher', language = 'English' } = request.body ?? {};
  const task = readTaskContext(tasks, legacyTask);
  const profile = { type, role, domain, organization, experience, language };
  const valid = Object.values(profile).every(value =>
    typeof value === 'string' && value.length <= 100 && value.trim());
  if (!valid || task === null || !Number.isInteger(duration) || duration < 5 || duration > 60 || !['sarvam', 'sample'].includes(mode) || !['English', 'Hindi'].includes(language)) {
    return response.status(400).json({ error: 'Check your interview setup, experience, language, and task length.' });
  }
  for (const field of Object.keys(profile)) profile[field] = profile[field].trim();
  try {
    const scenario = { ...profile, task, durationMinutes: duration };
    const questions = mode === 'sample' ? makeSession(scenario) : await generateInterviewQuestions(scenario);
    response.json({ ...questions, source: mode });
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    response.status(error.status).json({ error: error.message });
  }
});
app.post('/api/interview/speech', async (request, response) => {
  const { text, language } = request.body ?? {};
  const audio = await synthesizeInterviewSpeech(text, language);
  response.set('Cache-Control', 'no-store').type('audio/wav').send(audio);
});
app.post('/api/interview/transcribe', express.raw({ type: recordingTypes, limit: maxRecordingBytes, inflate: false }), async (request, response) => {
  const type = recordingTypes.find(candidate => request.is(candidate));
  const controller = new AbortController();
  const disconnect = () => controller.abort();
  response.once('close', disconnect);
  try {
    const transcript = await transcribeInterviewAnswer(request.body, type, request.query.language, controller.signal);
    if (!controller.signal.aborted) response.set('Cache-Control', 'no-store').json({ transcript });
  } catch (error) {
    if (!controller.signal.aborted) throw error;
  } finally {
    response.off('close', disconnect);
  }
});
app.post('/api/follow-up', (request, response) => {
  const { answer, taskBased, language } = request.body ?? {};
  if (typeof answer !== 'string' || !answer.trim()) return response.status(400).json({ error: 'Add an answer to generate a follow-up.' });
  response.json(makeFollowup(answer, taskBased === true, language));
});
app.post('/api/report', (request, response) => {
  const { answers } = request.body ?? {};
  if (!Array.isArray(answers) || answers.length === 0 || answers.length > 5 || !answers.every(item =>
    item && typeof item.question?.id === 'string' && typeof item.question?.text === 'string' &&
    typeof item.answer === 'string' && item.answer.trim() && typeof item.hintUsed === 'boolean'
  )) return response.status(400).json({ error: 'Complete at least one interview answer to generate feedback.' });
  response.json(makeReport(answers));
});
app.use('/api', (_request, response) => response.status(404).json({ error: 'This sample endpoint does not exist.' }));
app.use('/api', (error, _request, response, _next) => {
  if (error instanceof SarvamError) return response.status(error.status).json({ error: error.message });
  if (error.status === 413 && _request.path === '/interview/transcribe') return response.status(413).json({ error: 'This recording is too large. Try a shorter recording or type your answer.' });
  if (error.status === 413) return response.status(413).json({ error: 'This upload is too large. Choose a file up to 10 MB.' });
  response.status(error.status || 500).json({ error: 'The sample server could not process this request.' });
});

if (process.argv.includes('--dev')) {
  const { createServer } = await import('vite');
  const allowedHost = process.env.CODEX_PREVIEW_HOST;
  const vite = await createServer({
    server: { middlewareMode: true, ...(allowedHost && { allowedHosts: [allowedHost] }) },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const output = fileURLToPath(new URL('../dist/', import.meta.url));
  app.use(express.static(output));
  app.get('/{*path}', (_request, response) => response.sendFile('index.html', { root: output }));
}
app.listen(port, '0.0.0.0', () => console.log(`PrepRoom AI listening on http://localhost:${port}`));
