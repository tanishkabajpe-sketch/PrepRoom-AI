import { translateBatch } from './translation.mjs';
import { analyzeInterview, generateHint } from './analysis.mjs';
import { maxRecordingBytes, recordingTypes, transcribeInterviewAnswer } from './transcription.mjs';
import { loadEnvFile } from 'node:process';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { makeWarmup, readTaskContext, makeSession, makeFollowup } from './practice.mjs';

import { documentTypes, maxFileBytes, readDocument, submitDocument } from './documents.mjs';
import { generateInterviewerProfile, interviewerStyles } from './interviewers.mjs';
import { synthesizeInterviewSpeech } from './voice.mjs';
import { checkQuizAnswer, startQuiz } from './quiz.mjs';
import { chooseQuestAction, startQuest } from './quest.mjs';
import { generateInterviewQuestions, generateInterviewTurn, SarvamError } from './sarvam.mjs';

try {
  loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const app = express();
const port = Number(process.env.PORT || 3000);
app.use('/api', express.json({ limit: '384kb' }));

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
  const body = request.body ?? {};
  const { mode = 'sarvam' } = body;
  if (!['sarvam', 'sample'].includes(mode)) throw new SarvamError(400, 'Choose a valid scenario mode.');
  response.json(await startQuest(readScenario(body), mode, body.eventId));
});
app.post('/api/quest/:id/answer', (request, response) => {
  response.json(chooseQuestAction(request.params.id, request.body?.choice));
});
app.post('/api/quiz', async (request, response) => {
  const body = request.body ?? {};
  const { mode = 'sarvam' } = body;
  if (!['sarvam', 'sample'].includes(mode)) throw new SarvamError(400, 'Choose a valid quiz mode.');
  response.json(await startQuiz(readScenario(body), mode));
});
app.post('/api/quiz/:id/answer', (request, response) => {
  const { questionId, choice } = request.body ?? {};
  response.json(checkQuizAnswer(request.params.id, questionId, choice));
});
const maxConversationTurns = 10;

function readScenario(body) {
  const { type, role, domain, organization, context = '', task: legacyTask, tasks, duration = 15,
    experience = 'Student or fresher', language = 'English', interviewerStyle } = body;
  const task = readTaskContext(tasks, legacyTask);
  const profile = { type, role, domain, organization, experience, language };
  const valid = Object.values(profile).every(value => typeof value === 'string' && value.length <= 100 && value.trim());
  if (!valid || task === null || typeof context !== 'string' || context.length > 1000 ||
    (interviewerStyle !== undefined && !interviewerStyles.includes(interviewerStyle)) ||
    !Number.isInteger(duration) || duration < 5 || duration > 60 || !['English', 'Hindi'].includes(language)) {
    throw new SarvamError(400, 'Check your interview setup, experience, language, and task length.');
  }
  return {
    ...Object.fromEntries(Object.entries(profile).map(([field, value]) => [field, value.trim()])),
    context: context.trim(), task, durationMinutes: duration,
    ...(interviewerStyle && { interviewerStyle }),
  };
}

app.post('/api/session', async (request, response) => {
  const body = request.body ?? {};
  const { mode = 'sarvam', conversation } = body;
  if (!['sarvam', 'sample'].includes(mode)) throw new SarvamError(400, 'Choose a valid interview mode.');
  const scenario = readScenario(body);
  if (mode === 'sample') return response.json({ ...makeSession(scenario), source: mode });
  if (conversation !== true) return response.json({ ...await generateInterviewQuestions(scenario), source: mode });
  const opener = await generateInterviewTurn(scenario, [], scenario.durationMinutes * 60);
  response.json({ opener, source: mode, maxTurns: maxConversationTurns });
});

app.post('/api/interview/next-question', async (request, response) => {
  const { setup, history, remainingSeconds } = request.body ?? {};
  const scenario = readScenario(setup ?? {});
  const validTurn = turn => turn && typeof turn.question === 'string' && turn.question.trim() && turn.question.length <= 1000 &&
    typeof turn.answer === 'string' && turn.answer.length <= 6000 && (turn.answer.trim() || turn.skipped === true);
  if (!Array.isArray(history) || history.length < 1 || history.length > maxConversationTurns || !history.every(validTurn) ||
    !Number.isInteger(remainingSeconds) || remainingSeconds < 0 || remainingSeconds > scenario.durationMinutes * 60) {
    throw new SarvamError(400, 'The interview history or remaining time is invalid.');
  }

  if (remainingSeconds === 0 || history.length === maxConversationTurns) return response.json({ question: null });
  const controller = new AbortController();
  const disconnect = () => controller.abort();
  response.once('close', disconnect);
  try {
    const question = await generateInterviewTurn(scenario, history.map(({ question, answer, skipped }) => ({ question, answer, skipped: skipped === true })), remainingSeconds, { signal: controller.signal });
    if (!controller.signal.aborted) response.json({
      question: { ...question, ...(history.length === 1 && scenario.task && { context: scenario.task }) },
    });
  } catch (error) {
    if (!controller.signal.aborted) throw error;
  } finally {
    response.off('close', disconnect);
  }
});

app.post('/api/interviewers/profile', async (request, response) => {
  const controller = new AbortController();
  const disconnect = () => controller.abort();
  response.once('close', disconnect);
  try {
    const profile = await generateInterviewerProfile(request.body ?? {}, controller.signal);
    if (!controller.signal.aborted) response.set('Cache-Control', 'no-store').json(profile);
  } catch (error) {
    if (!controller.signal.aborted) throw error;
  } finally {
    response.off('close', disconnect);
  }
});

app.post('/api/interview/speech', async (request, response) => {
  const { text, language, voice } = request.body ?? {};
  const audio = await synthesizeInterviewSpeech(text, language, voice);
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
  const { answer, taskBased, language, skipped } = request.body ?? {};
  if (skipped === true) return response.json(language === 'Hindi'
    ? { id: 'followup', text: 'किसी हाल की परियोजना में आपने कौन-सी चुनौती हल की?', hint: 'चुनौती, अपना कदम और नतीजा बताइए।' }
    : { id: 'followup', text: 'What challenge did you solve in a recent project?', hint: 'Describe the challenge, your action, and the result.' });
  if (typeof answer !== 'string' || !answer.trim()) return response.status(400).json({ error: 'Add an answer to generate a follow-up.' });
  response.json(makeFollowup(answer, taskBased === true, language));
});
app.post('/api/interview/hint', async (request, response) => {
  const { setup, question } = request.body ?? {};
  const scenario = readScenario(setup ?? {});
  if (typeof question !== 'string' || !question.trim() || question.length > 1000) {
    throw new SarvamError(400, 'Provide the current interview question.');
  }
  const controller = new AbortController();
  const disconnect = () => controller.abort();
  response.once('close', disconnect);
  try {
    const hint = await generateHint({ ...scenario, question: question.trim() }, controller.signal);
    if (!controller.signal.aborted) response.json({ hint });
  } catch (error) {
    if (!controller.signal.aborted) throw error;
  } finally {
    response.off('close', disconnect);
  }
});
app.post('/api/report', async (request, response) => {
  const { answers, mode = 'sample', setup } = request.body ?? {};
  if (!['sample', 'sarvam'].includes(mode) || !Array.isArray(answers) || !answers.length || answers.length > maxConversationTurns ||
    !answers.every(item => item && typeof item.question?.id === 'string' && typeof item.question?.text === 'string' &&
      item.question.text.trim() && item.question.text.length <= 1000 &&
      (item.question.context === undefined || (typeof item.question.context === 'string' && item.question.context.length <= 18000)) &&
      typeof item.answer === 'string' && item.answer.length <= 6000 && typeof item.hintUsed === 'boolean' &&
      (item.skipped === true ? !item.answer.trim() : item.answer.trim()))) {
    throw new SarvamError(400, 'Complete or skip at least one interview question to generate feedback.');
  }
  const profile = mode === 'sarvam' ? readScenario(setup ?? {}) : {};
  response.set('Cache-Control', 'no-store').json(await analyzeInterview(answers, profile, mode));
});
app.post('/api/translate', async (request, response) => {
  const controller = new AbortController();
  const disconnect = () => controller.abort();
  response.once('close', disconnect);
  try {
    const translations = await translateBatch(request.body ?? {}, controller.signal);
    if (!controller.signal.aborted) response.set('Cache-Control', 'no-store').json({ translations });
  } catch (error) {
    if (!controller.signal.aborted) throw error;
  } finally {
    response.off('close', disconnect);
  }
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
