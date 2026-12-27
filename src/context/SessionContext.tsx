import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import {
  AppScreen,
  CatalogResponse,
  InterviewSession,
  SessionConfig,
} from '../types';

const DEFAULT_DRAFT_CONFIG: SessionConfig = {
  interviewTypeId: 'technical',
  experienceLevel: 'internship',
  durationMinutes: 20,
  domainId: 'software_eng',
  role: 'Frontend Developer Intern',
  focusSkills: ['React & TypeScript', 'REST APIs', 'Data Structures'],
  orgCategory: 'company',
  orgName: 'Razorpay — Product & Eng Intern (Sample)',
  orgRoleContext: 'Building reliable payment workflows and developer-first experiences.',
  orgValues: ['Bias for Action', 'Customer Obsession', 'Reliability'],
  orgNotes: 'Expect project deep-dives, API trade-offs, and debugging discussions.',
  orgLink: '',
  task: {
    mode: 'generated',
    title: 'AI-generated prompt from your role & company',
    content: '',
    extractedTopics: ['React', 'APIs', 'Debugging', 'Trade-offs'],
  },
  personaId: 'ananya',
  tone: 'balanced',
  language: 'en-IN',
};

interface SessionContextValue {
  screen: AppScreen;
  navigate: (next: AppScreen) => void;
  setupStep: number;
  setSetupStep: (step: number) => void;
  catalog: CatalogResponse | null;
  catalogLoading: boolean;
  backendOnline: boolean;
  draftConfig: SessionConfig;
  updateDraftConfig: (patch: Partial<SessionConfig>) => void;
  session: InterviewSession | null;
  setSession: React.Dispatch<React.SetStateAction<InterviewSession | null>>;
  startNewSetup: (presetTypeId?: string) => void;
  launchSessionFromSetup: () => Promise<void>;
  openDemoReport: () => Promise<void>;
  retryTargetQuestionId: string | null;
  setRetryTargetQuestionId: (id: string | null) => void;
  toast: { message: string; tone: 'info' | 'success' | 'error' } | null;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  resetAll: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

const STORAGE_KEY = 'preproom_ai_session_id';

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<AppScreen>('landing');
  const [setupStep, setSetupStep] = useState<number>(1);
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);
  const [draftConfig, setDraftConfig] = useState<SessionConfig>(DEFAULT_DRAFT_CONFIG);
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [retryTargetQuestionId, setRetryTargetQuestionId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3400);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getCatalog();
        if (!active) return;
        setCatalog(data);
        setBackendOnline(true);
      } catch (err) {
        if (!active) return;
        setBackendOnline(false);
        showToast('Could not reach Node.js backend on port 4000. Start server to sync live data.', 'error');
      } finally {
        if (active) setCatalogLoading(false);
      }
    })();

    // Attempt to restore previous session ID if server still holds it
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (savedId) {
      api
        .getSession(savedId)
        .then(({ session: s }) => {
          if (active) setSession(s);
        })
        .catch(() => {
          window.localStorage.removeItem(STORAGE_KEY);
        });
    }

    return () => {
      active = false;
    };
  }, [showToast]);

  useEffect(() => {
    if (session?.id) {
      window.localStorage.setItem(STORAGE_KEY, session.id);
    }
  }, [session?.id]);

  const navigate = useCallback((next: AppScreen) => {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateDraftConfig = useCallback((patch: Partial<SessionConfig>) => {
    setDraftConfig((prev) => ({
      ...prev,
      ...patch,
      task: patch.task ? { ...prev.task, ...patch.task } : prev.task,
    }));
  }, []);

  const startNewSetup = useCallback(
    (presetTypeId?: string) => {
      if (presetTypeId) {
        const defaultPersona =
          presetTypeId === 'hr_behavioral' || presetTypeId === 'college_club'
            ? 'rohan'
            : presetTypeId === 'case_product'
              ? 'meera'
              : 'ananya';
        setDraftConfig((prev) => ({
          ...prev,
          interviewTypeId: presetTypeId,
          personaId: defaultPersona,
        }));
      }
      setSetupStep(1);
      navigate('setup');
    },
    [navigate]
  );

  const launchSessionFromSetup = useCallback(async () => {
    try {
      const { session: created } = await api.createSession(draftConfig);
      setSession(created);
      navigate('warmup');
      showToast('Warm-up ready! Answer MCQs to earn Hint Credits.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create session', 'error');
    }
  }, [draftConfig, navigate, showToast]);

  const openDemoReport = useCallback(async () => {
    try {
      const { session: demo } = await api.createDemoReport();
      setSession(demo);
      navigate('report');
      showToast('Loaded sample interview report (with Retry Studio ready!).', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load demo report', 'error');
    }
  }, [navigate, showToast]);

  const resetAll = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setRetryTargetQuestionId(null);
    setSetupStep(1);
    navigate('landing');
  }, [navigate]);

  return (
    <SessionContext.Provider
      value={{
        screen,
        navigate,
        setupStep,
        setSetupStep,
        catalog,
        catalogLoading,
        backendOnline,
        draftConfig,
        updateDraftConfig,
        session,
        setSession,
        startNewSetup,
        launchSessionFromSetup,
        openDemoReport,
        retryTargetQuestionId,
        setRetryTargetQuestionId,
        toast,
        showToast,
        resetAll,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}
