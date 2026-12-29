import { generateQuizQuestions, SarvamError } from './sarvam.mjs';
import { makeWarmup, warmup } from './practice.mjs';

const quizzes = new Map();
const lifetime = 2 * 60 * 60 * 1000;

function sampleQuestions(domain, task) {
  const sample = makeWarmup(domain, task);
  const middle = task ? [...sample, warmup[2]] : [...sample, warmup[1]];
  return [...middle, {
    id: 'tradeoffs', text: 'How can you explain a trade-off you made?',
    options: ['Describe only the option you chose', 'Compare two options using the same criterion', 'Say that all options were equally good', 'Focus on details that did not affect the decision'],
    correct: 1, explanation: 'Using the same criterion makes the reason behind your choice easy to follow.',
  }].map((question, index) => ({
    ...question,
    topic: ['Answer structure', domain, task ? 'Assignment requirements' : 'Measuring impact',
      task ? 'Measuring impact' : 'Clarifying questions', 'Explaining trade-offs'][index],
  }));
}

export async function startQuiz(profile, mode) {
  const now = Date.now();
  for (const [id, quiz] of quizzes) if (quiz.expires <= now) quizzes.delete(id);
  if (quizzes.size >= 300) throw new SarvamError(503, 'Quiz capacity is temporarily full. Try again shortly.');
  const id = crypto.randomUUID();
  const quiz = { expires: now + lifetime, answers: new Map() };
  quizzes.set(id, quiz);
  try {
    quiz.questions = mode === 'sample'
      ? sampleQuestions(profile.domain, profile.task)
      : await generateQuizQuestions(profile);
    return { id, source: mode, questions: quiz.questions.map(({ correct, explanation, topic, ...question }) => question) };
  } catch (error) {
    quizzes.delete(id);
    throw error;
  }
}

export function checkQuizAnswer(id, questionId, choice) {
  const quiz = quizzes.get(id);
  if (!quiz?.questions || quiz.expires <= Date.now()) {
    quizzes.delete(id);
    throw new SarvamError(404, 'This quiz has expired. You can skip to the interview and keep your hint coins.');
  }
  const prior = quiz.answers.get(questionId);
  if (prior) return prior;
  const question = quiz.questions[quiz.answers.size];
  if (!question || question.id !== questionId || !Number.isInteger(choice) || choice < 0 || choice > 3) {
    throw new SarvamError(400, 'Choose a valid answer for the current question.');
  }
  const result = { choice, correct: question.correct, explanation: question.explanation, topic: question.topic };
  quiz.answers.set(questionId, result);
  return result;
}
