import { loadEnvFile } from 'node:process';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { warmup, makeSession, makeFollowup, makeReport } from './practice.mjs';

import { generateInterviewQuestions, SarvamError } from './sarvam.mjs';

try {
  loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const app = express();
const port = Number(process.env.PORT || 3000);
app.use('/api', express.json({ limit: '100kb' }));

app.get('/api/warmup', (_request, response) => response.json(warmup.map(({ correct, explanation, ...question }) => question)));
app.post('/api/warmup/check', (request, response) => {
  const question = warmup.find(item => item.id === request.body?.id);
  const choice = request.body?.choice;
  if (!question || !Number.isInteger(choice) || choice < 0 || choice >= question.options.length) {
    return response.status(400).json({ error: 'Choose a valid answer.' });
  }
  response.json({ correct: question.correct, explanation: question.explanation });
});
app.post('/api/session', async (request, response) => {
  const { type, role, domain, organization, task = '', mode = 'sarvam',
    experience = 'Student or fresher', language = 'English' } = request.body ?? {};
  const profile = { type, role, domain, organization, task, experience, language };
  const valid = Object.entries(profile).every(([field, value]) =>
    typeof value === 'string' && value.length <= (field === 'task' ? 3500 : 100) &&
    (field === 'task' || value.trim()));
  if (!valid || !['sarvam', 'sample'].includes(mode) || !['English', 'Hindi'].includes(language)) {
    return response.status(400).json({ error: 'Check your interview setup, experience, language, and task length.' });
  }
  for (const field of Object.keys(profile)) profile[field] = profile[field].trim();
  try {
    const questions = mode === 'sample' ? makeSession(profile) : await generateInterviewQuestions(profile);
    response.json({ ...questions, source: mode });
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    response.status(error.status).json({ error: error.message });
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
