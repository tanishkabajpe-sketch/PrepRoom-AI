import {
  AnswerAttempt,
  CatalogResponse,
  FeedbackReport,
  HintTier,
  HintUsageRecord,
  InterviewQuestion,
  InterviewSession,
  MistakeHotspot,
  PrepRoomQuest,
  RetryRecord,
  SessionConfig,
  SimulatorChoice,
  WarmupResult,
  WarmupSubmissionItem,
  WorkflowSlotFeedback,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: options?.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<{ ok: boolean; sarvam: CatalogResponse['sarvam'] }>('/health'),

  getCatalog: () => request<CatalogResponse>('/catalog'),

  analyzeTask: (content: string, skills: string[]) =>
    request<{ extractedTopics: string[]; note: string }>('/tasks/analyze', {
      method: 'POST',
      body: JSON.stringify({ content, skills }),
    }),

  uploadTaskFile: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{
      fileName: string;
      fileSize: number;
      fileType: string;
      content: string;
      extractedTopics: string[];
    }>('/tasks/upload', {
      method: 'POST',
      body: form,
    });
  },

  createSession: (config: Partial<SessionConfig>) =>
    request<{ session: InterviewSession }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ config }),
    }),

  getSession: (id: string) => request<{ session: InterviewSession }>(`/sessions/${id}`),

  updateSessionConfig: (id: string, patch: Partial<SessionConfig>) =>
    request<{ session: InterviewSession }>(`/sessions/${id}/config`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  submitWarmup: (id: string, submissions: WarmupSubmissionItem[]) =>
    request<{ session: InterviewSession; warmupResult: WarmupResult }>(`/sessions/${id}/warmup/submit`, {
      method: 'POST',
      body: JSON.stringify({ submissions }),
    }),

  startInterview: (id: string) =>
    request<{ session: InterviewSession }>(`/sessions/${id}/start`, {
      method: 'POST',
    }),

  useHint: (id: string, questionId: string, tier: HintTier) =>
    request<{ session: InterviewSession; hint: HintUsageRecord; alreadyUnlocked: boolean }>(
      `/sessions/${id}/hints/use`,
      {
        method: 'POST',
        body: JSON.stringify({ questionId, tier }),
      }
    ),

  submitAnswer: (
    id: string,
    payload: {
      questionId: string;
      answerText: string;
      inputMode: 'voice' | 'simulated_voice' | 'text';
      durationSec: number;
    }
  ) =>
    request<{
      session: InterviewSession;
      attempt: AnswerAttempt;
      followUp: InterviewQuestion | null;
      isComplete: boolean;
    }>(`/sessions/${id}/answer`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  completeInterview: (id: string) =>
    request<{ session: InterviewSession; report: FeedbackReport }>(`/sessions/${id}/complete`, {
      method: 'POST',
    }),

  retryQuestion: (
    id: string,
    payload: {
      questionId: string;
      answerText: string;
      inputMode: 'voice' | 'simulated_voice' | 'text';
    }
  ) =>
    request<{ session: InterviewSession; retry: RetryRecord; report: FeedbackReport }>(
      `/sessions/${id}/retry`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  createDemoReport: () =>
    request<{ session: InterviewSession; report: FeedbackReport }>('/demo/report', {
      method: 'POST',
    }),

  createDemoQuest: () =>
    request<{ session: InterviewSession; quest: PrepRoomQuest }>('/demo/quest', {
      method: 'POST',
    }),

  generateQuest: (id: string, force = false) =>
    request<{ session: InterviewSession; quest: PrepRoomQuest }>(`/sessions/${id}/quest/generate`, {
      method: 'POST',
      body: JSON.stringify({ force }),
    }),

  questRoom1Click: (id: string, hotspotId: string) =>
    request<{
      session: InterviewSession;
      quest: PrepRoomQuest;
      hotspot: MistakeHotspot;
      coinsDelta: number;
      alreadyClicked: boolean;
      roomCompleted: boolean;
    }>(`/sessions/${id}/quest/room1/click`, {
      method: 'POST',
      body: JSON.stringify({ hotspotId }),
    }),

  questRoom2Submit: (id: string, orderedIds: string[]) =>
    request<{
      session: InterviewSession;
      quest: PrepRoomQuest;
      exactMatches: number;
      totalSteps: number;
      slotFeedback: WorkflowSlotFeedback[];
      coinsDelta: number;
      bonusAwarded: number;
      roomCompleted: boolean;
    }>(`/sessions/${id}/quest/room2/submit`, {
      method: 'POST',
      body: JSON.stringify({ orderedIds }),
    }),

  questRoom3Choose: (id: string, nodeId: string, choiceId: string) =>
    request<{
      session: InterviewSession;
      quest: PrepRoomQuest;
      choice: SimulatorChoice;
      coinsDelta: number;
      bonusAwarded: number;
      nextNodeId: string | null;
      roomCompleted: boolean;
    }>(`/sessions/${id}/quest/room3/choose`, {
      method: 'POST',
      body: JSON.stringify({ nodeId, choiceId }),
    }),

  questSkip: (id: string, target: 'room1' | 'room2' | 'room3' | 'all') =>
    request<{ session: InterviewSession; quest: PrepRoomQuest | null }>(`/sessions/${id}/quest/skip`, {
      method: 'POST',
      body: JSON.stringify({ target }),
    }),

  exchangeCoins: (id: string, credits = 1) =>
    request<{ session: InterviewSession; exchangedCredits: number; coinsSpent: number }>(
      `/sessions/${id}/coins/exchange`,
      {
        method: 'POST',
        body: JSON.stringify({ credits }),
      }
    ),
};
