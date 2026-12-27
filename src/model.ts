export type Setup = { type: string; domain: string; role: string; experience: string; language: string; organization: string; context: string; task: string; fileName: string };
export type Question = { id: string; text: string; hint: string; context?: string };
export type Attempt = { question: Question; answer: string; hintUsed: boolean };
export type QuizQuestion = { id: string; text: string; options: string[] };
export type QuizResult = { correct: number; explanation: string };
export type Session = { opener: Question; main: Question; source: 'sample' | 'sarvam' };
export type Report = { score: number; metrics: { label: string; score: number }[]; entries: (Attempt & { score: number; strength: string; improvement: string })[] };

export const blankSetup: Setup = { type: '', domain: '', role: '', experience: 'Student or fresher', language: 'English', organization: '', context: '', task: '', fileName: '' };
export const demoSetup: Setup = {
  ...blankSetup, type: 'Internship', domain: 'Technology', role: 'Frontend Developer Intern', organization: 'Brightside Labs',
  context: 'Sample software studio', task: 'Design a sign-up flow for a campus events app and explain how you would test it.',
};
export const roles: Record<string, string[]> = {
  Technology: ['Frontend Developer Intern', 'Software Engineer', 'Data Analyst', 'IT Support'],
  Design: ['Product Designer', 'UX Researcher', 'Graphic Designer'],
  Business: ['Business Analyst', 'Marketing Associate', 'Product Management Intern'],
  'Campus & Community': ['Events Coordinator', 'Community Lead', 'Club Member', 'Outreach Coordinator'],
};

export async function api<T>(route: string, body?: unknown): Promise<T> {
  const response = await fetch('/api/' + route, body === undefined ? undefined : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'The sample server is temporarily unavailable.');
  return data as T;
}
