import type events from '../shared/quest-events.json';

export type QuestEventId = keyof typeof events;
export type PracticeSource = 'sample' | 'sarvam';
export type QuizQuestion = { id: string; text: string; options: string[]; context?: string };
export type QuizResult = { choice: number; correct: number; explanation: string; topic: string };
export type Quiz = { id: string; source: PracticeSource; questions: QuizQuestion[] };

export type InterviewTask = { id: string; text: string; confirmed?: boolean; file?: File };
export type Setup = { type: string; domain: string; role: string; experience: string; language: string; duration: number; organization: string; context: string; tasks: InterviewTask[] };
export const maxTasks = 5;
export const maxTaskLength = 3500;
export const setupStepCount = 5;
export type Question = { id: string; text: string; hint: string; context?: string };
export type Attempt = { question: Question; answer: string; hintUsed: boolean; skipped?: boolean };
export type QuestEffect = 'countdown' | 'visitor-leaves' | 'task-complete' | 'queue-builds';
export type QuestScenario = { eventId: QuestEventId; title: string; situation: string; actions: string[]; context?: string };
export type QuestOutcome = {
  choice: number; bestIndex: number; solved: boolean;
  effect: QuestEffect; consequence: string; explanation: string; dialogue?: string[];
};
export type Quest = { id: string; source: PracticeSource; scenario: QuestScenario };
export type DocumentResult = { status: 'processing' } | { status: 'complete'; text: string; partial: boolean; truncated: boolean };
export type Session =
  | { opener: Question; main: Question; source: 'sample' }
  | { opener: Question; maxTurns: number; source: 'sarvam' };
export type PrismRating = { label: string; score: number; probabilityOnly?: boolean; distribution: { level: string; probability: number }[] };
export type Report = {
  score: number; source: 'sample' | 'sarvam' | 'fallback'; prismCoverage?: 'complete' | 'partial';
  summary?: string; strengths?: string[]; improvements?: string[]; topics?: string[];
  metrics: { label: string; score: number; probabilityOnly?: boolean }[];
  entries: (Attempt & { score: number; strength: string; improvement: string; missing?: string; incorrect?: string; structure?: string; prism?: PrismRating[] })[];
};

export const blankSetup: Setup = { type: '', domain: '', role: '', experience: 'Student or fresher', language: 'English', duration: 15, organization: '', context: '', tasks: [{ id: 'first-task', text: '' }] };
export const demoSetup: Setup = {
  ...blankSetup, type: 'Internship Interview', domain: 'Software Development', role: 'Frontend Developer Intern', organization: 'Brightside Labs',
  context: 'Sample software studio',
  tasks: [{ id: 'demo', confirmed: true, text: 'Design a sign-up flow for a campus events app and explain how you would test it.' }],
};

const workDomains = ['Software Development', 'Marketing', 'Design', 'Finance', 'Human Resources', 'Other'];
const domains: Record<string, string[]> = {
  'College Club Interview': ['Technical', 'Cultural', 'Event Organizing', 'Management', 'Design', 'Other'],
  'Internship Interview': workDomains,
  'Job Interview': workDomains,
  'College Admission Interview': ['Engineering & Technology', 'Arts & Humanities', 'Business & Economics', 'Science & Mathematics', 'Other'],
  'Custom Interview': ['Technical', 'Business', 'Creative', 'Leadership', 'Other'],
};

export function domainsFor(type: string) {
  return domains[type] ?? [];
}

export function taskDescriptions(tasks: InterviewTask[]) {
  return tasks.filter(task => task.confirmed).map(task => task.text.trim()).filter(Boolean);
}

export async function api<T>(route: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/' + route, body === undefined ? { signal } : {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return readApiResponse<T>(response);
}

export async function readApiResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new Error(data?.error ?? 'The server is temporarily unavailable. Try again.');
  return data as T;
}
