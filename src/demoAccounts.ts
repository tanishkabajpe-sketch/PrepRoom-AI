import type { Report } from './model';

export type DemoSession = {
  id: string;
  date: string;
  role: string;
  type: string;
  score: number;
  entries: { text: string; score: number; strength: string; improvement: string }[];
};
export type DemoProfile = { id: string; name: string; email: string; sessions: DemoSession[] };
export type DemoAccounts = { profiles: DemoProfile[]; activeId: string | null };

const storageKey = 'preproom.demo-accounts.v1';

export function loadDemoAccounts(): DemoAccounts {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (Array.isArray(parsed?.profiles) && parsed.profiles.every((item: DemoProfile) =>
      typeof item?.id === 'string' && typeof item.name === 'string' && typeof item.email === 'string' && Array.isArray(item.sessions)
    )) return { profiles: parsed.profiles, activeId: typeof parsed.activeId === 'string' ? parsed.activeId : null };
  } catch {
    // Practice remains available when local storage is disabled or unreadable.
  }
  return { profiles: [], activeId: null };
}

export function storeDemoAccounts(accounts: DemoAccounts) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
}

export function saveDemoReport(profile: DemoProfile, id: string, role: string, type: string, report: Report): DemoProfile {
  const existing = profile.sessions.find(session => session.id === id);
  const session = {
    id, role, type, date: existing?.date ?? new Date().toISOString(), score: report.score,
    entries: report.entries.map(({ question, score, strength, improvement }) => ({ text: question.text, score, strength, improvement })),
  };
  const sessions = existing
    ? profile.sessions.map(item => item.id === id ? session : item)
    : [session, ...profile.sessions].slice(0, 30);
  return { ...profile, sessions };
}
