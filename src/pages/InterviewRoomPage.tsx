import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Lightbulb,
  Volume2,
  VolumeX,
  MessageSquare,
  FileText,
  Send,
  PhoneOff,
  Sparkles,
  PanelRightClose,
  PanelRightOpen,
  Clock,
  Wand2,
  Loader2,
  CheckCircle2,
  ChevronRight,
  Lock,
  Unlock,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { api } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';
import { VoiceVisualizer } from '../components/VoiceVisualizer';
import {
  buildSimulatedVoiceAnswer,
  createSpeechRecognizer,
  isSttSupported,
  speakText,
  SpeechRecognitionLike,
  stopSpeaking,
} from '../services/voiceService';
import { HintTier } from '../types';

type AiState = 'speaking' | 'listening' | 'thinking' | 'idle';
type PanelTab = 'transcript' | 'hints' | 'notes';

const HINT_TIERS: Array<{ id: HintTier; label: string; cost: number; desc: string }> = [
  { id: 'nudge', label: 'Quick Nudge', cost: 1, desc: 'One-line focus cue for this question.' },
  { id: 'structure', label: 'Structure Blueprint', cost: 1, desc: 'Recommended answer outline.' },
  { id: 'opening', label: 'Sample Opening', cost: 2, desc: 'Confident first sentence to start speaking.' },
];

export const InterviewRoomPage: React.FC = () => {
  const { session, setSession, catalog, navigate, startNewSetup, showToast } = useSession();

  const [aiState, setAiState] = useState<AiState>('idle');
  const [audioMuted, setAudioMuted] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSimulatingVoice, setIsSimulatingVoice] = useState(false);
  const [answerDraft, setAnswerDraft] = useState('');
  const [interimText, setInterimText] = useState('');
  const [inputMode, setInputMode] = useState<'voice' | 'simulated_voice' | 'text'>('voice');
  const [showTextEditor, setShowTextEditor] = useState(true);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState<PanelTab>('transcript');
  const [notes, setNotes] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [questionStartMs, setQuestionStartMs] = useState(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [unlockingHint, setUnlockingHint] = useState<HintTier | null>(null);
  const [ending, setEnding] = useState(false);

  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);
  const simTimerRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastSpokenQIdRef = useRef<string | null>(null);

  // Elapsed call timer
  useEffect(() => {
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Collapse side panel nicely on small mobile viewports at start
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setPanelOpen(false);
    }
  }, []);

  // Cleanup media + speech on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      if (recognizerRef.current) {
        try {
          recognizerRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (simTimerRef.current) window.clearInterval(simTimerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const currentQuestion = session?.questions[session.currentQuestionIndex] ?? null;

  // Speak each new question automatically unless muted
  useEffect(() => {
    if (!currentQuestion || !session) return;
    if (lastSpokenQIdRef.current === currentQuestion.id) return;
    lastSpokenQIdRef.current = currentQuestion.id;
    setQuestionStartMs(Date.now());
    setAnswerDraft('');
    setInterimText('');

    if (!audioMuted) {
      setAiState('speaking');
      const cancel = speakText(currentQuestion.text, {
        lang: session.config.language,
        onStart: () => setAiState('speaking'),
        onEnd: () => setAiState('idle'),
      });
      return cancel;
    }
    setAiState('idle');
  }, [currentQuestion, audioMuted, session]);

  if (!session || !catalog || !currentQuestion) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-studio-950 px-4 text-center text-white">
        <h2 className="font-display text-2xl font-bold">No active interview room</h2>
        <p className="mt-2 text-sm text-slate-400">Set up a session first to enter the Virtual AI Interview Room.</p>
        <button
          onClick={() => startNewSetup()}
          className="mt-6 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-500"
        >
          Go to Setup
        </button>
      </div>
    );
  }

  const persona = catalog.personas.find((p) => p.id === session.config.personaId) ?? catalog.personas[0];
  const answeredCount = Object.keys(session.answers).length;
  const totalQuestions = session.questions.length;
  const currentHints = session.hintUsages.filter((h) => h.questionId === currentQuestion.id);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleReplayQuestion = () => {
    stopSpeaking();
    setAiState('speaking');
    speakText(currentQuestion.text, {
      lang: session.config.language,
      onStart: () => setAiState('speaking'),
      onEnd: () => setAiState('idle'),
    });
  };

  const handleToggleCamera = async () => {
    if (camOn) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCamOn(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Camera API unavailable in this browser — continuing with avatar self-view.', 'info');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setCamOn(true);
      window.setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      showToast('Camera access unavailable — continuing with avatar self-view.', 'info');
    }
  };

  const stopAllRecording = () => {
    if (recognizerRef.current) {
      try {
        recognizerRef.current.stop();
      } catch {
        // ignore
      }
      recognizerRef.current = null;
    }
    if (simTimerRef.current) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    setIsRecording(false);
    setIsSimulatingVoice(false);
    setInterimText('');
    setAiState((prev) => (prev === 'listening' ? 'idle' : prev));
  };

  const handleToggleMicRecord = () => {
    if (isRecording || isSimulatingVoice) {
      stopAllRecording();
      return;
    }

    stopSpeaking();
    if (isSttSupported()) {
      const rec = createSpeechRecognizer(session.config.language, {
        onTranscript: (finalText, interim) => {
          setAnswerDraft((prev) => {
            if (!finalText) return prev;
            return prev && !finalText.startsWith(prev) ? `${finalText}` : finalText;
          });
          setInterimText(interim);
        },
        onError: () => {
          stopAllRecording();
          showToast('Mic permission blocked — try "Simulate Voice Answer" or type your reply.', 'info');
        },
        onEnd: () => {
          setIsRecording(false);
          setInterimText('');
          setAiState('idle');
        },
      });
      if (rec) {
        try {
          recognizerRef.current = rec;
          rec.start();
          setIsRecording(true);
          setInputMode('voice');
          setAiState('listening');
          return;
        } catch {
          // fallback below
        }
      }
    }

    // Graceful fallback when SpeechRecognition is unsupported or blocked
    handleSimulateVoiceAnswer();
  };

  const handleSimulateVoiceAnswer = () => {
    if (isSimulatingVoice) {
      stopAllRecording();
      return;
    }
    stopSpeaking();
    setShowTextEditor(true);
    setIsSimulatingVoice(true);
    setIsRecording(true);
    setInputMode('simulated_voice');
    setAiState('listening');
    setAnswerDraft('');

    const fullText = buildSimulatedVoiceAnswer(
      currentQuestion.topic,
      session.config.role,
      session.config.orgName
    );
    const words = fullText.split(' ');
    let idx = 0;

    simTimerRef.current = window.setInterval(() => {
      idx += 3;
      const chunk = words.slice(0, idx).join(' ');
      setAnswerDraft(chunk);
      if (idx >= words.length) {
        if (simTimerRef.current) window.clearInterval(simTimerRef.current);
        simTimerRef.current = null;
        setIsSimulatingVoice(false);
        setIsRecording(false);
        setAiState('idle');
        showToast('Simulated voice transcript ready — edit or submit!', 'info');
      }
    }, 180);
  };

  const handleUnlockHint = async (tier: HintTier) => {
    setUnlockingHint(tier);
    try {
      const { session: updated, alreadyUnlocked } = await api.useHint(session.id, currentQuestion.id, tier);
      setSession(updated);
      setPanelOpen(true);
      setPanelTab('hints');
      showToast(alreadyUnlocked ? 'Hint already unlocked for this question.' : 'Hint unlocked!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not use hint credit', 'error');
    } finally {
      setUnlockingHint(null);
    }
  };

  const handleSubmitAnswer = async () => {
    const finalAnswer = `${answerDraft} ${interimText}`.trim();
    if (!finalAnswer) {
      showToast('Record a voice answer, simulate voice, or type your reply first.', 'info');
      return;
    }

    stopAllRecording();
    stopSpeaking();
    setSubmitting(true);
    setAiState('thinking');

    const durationSec = Math.max(8, Math.round((Date.now() - questionStartMs) / 1000));
    try {
      const res = await api.submitAnswer(session.id, {
        questionId: currentQuestion.id,
        answerText: finalAnswer,
        inputMode,
        durationSec,
      });
      setSession(res.session);

      if (res.followUp) {
        showToast('Adaptive follow-up triggered based on your answer!', 'info');
        setAiState('idle');
      } else if (res.isComplete) {
        const done = await api.completeInterview(session.id);
        setSession(done.session);
        showToast('Interview complete! Generating your Feedback Report…', 'success');
        navigate('report');
      } else {
        setAiState('idle');
      }
    } catch (err) {
      setAiState('idle');
      showToast(err instanceof Error ? err.message : 'Failed to submit answer', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEndInterview = async () => {
    stopAllRecording();
    stopSpeaking();
    setEnding(true);
    try {
      const { session: completed } = await api.completeInterview(session.id);
      setSession(completed);
      navigate('report');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not generate report', 'error');
    } finally {
      setEnding(false);
    }
  };

  const statusPill =
    aiState === 'speaking'
      ? { label: 'AI Speaking', cls: 'bg-indigo-500/20 text-indigo-300 ring-indigo-400/40' }
      : aiState === 'listening'
        ? { label: isSimulatingVoice ? 'Simulated Voice Capture' : 'Listening…', cls: 'bg-rose-500/20 text-rose-300 ring-rose-400/40' }
        : aiState === 'thinking'
          ? { label: 'Evaluating Answer…', cls: 'bg-amber-500/20 text-amber-300 ring-amber-400/40' }
          : { label: 'Your Turn', cls: 'bg-teal-500/20 text-teal-300 ring-teal-400/40' };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-studio-950 text-slate-100">
      {/* Top Studio Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-studio-700/80 bg-studio-900/90 px-3 sm:px-5 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => navigate('briefing')} className="shrink-0">
            <BrandLogo dark compact />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-xs sm:text-sm font-bold text-white">
                {session.config.role}
              </span>
              <span className="hidden md:inline-flex rounded-full bg-studio-800 px-2 py-0.5 text-[10px] font-semibold text-indigo-300 ring-1 ring-indigo-500/25">
                Sample AI · Sarvam Ready
              </span>
            </div>
            <div className="truncate text-[10px] sm:text-[11px] text-slate-400">
              {session.config.orgName}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-studio-800 px-3 py-1 font-mono text-[11px] text-slate-300">
            <Clock className="h-3 w-3 text-teal-400" /> {formatTimer(elapsedSec)}
          </span>
          <span className="rounded-full bg-studio-800 px-2.5 py-1 font-mono text-[11px] font-bold text-white ring-1 ring-white/10">
            Q {session.currentQuestionIndex + 1}/{totalQuestions}
          </span>
          <button
            onClick={() => {
              setPanelOpen(true);
              setPanelTab('hints');
            }}
            className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/35 hover:bg-amber-500/25 transition"
          >
            <Lightbulb className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {session.hintCredits}
          </button>
          <button
            onClick={() => setPanelOpen((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-studio-800 text-slate-300 hover:bg-studio-700"
            title={panelOpen ? 'Hide side panel' : 'Open Transcript, Hints & Notes'}
          >
            {panelOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Room Stage + Side Panel */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Stage */}
        <div className="flex flex-1 flex-col overflow-y-auto studio-grid p-3 sm:p-5">
          {/* Question Progress Stepper */}
          <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1">
            {session.questions.map((q, idx) => {
              const isCurrent = idx === session.currentQuestionIndex;
              const isDone = Boolean(session.answers[q.id]);
              return (
                <div
                  key={q.id}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                    isCurrent
                      ? 'bg-indigo-600 text-white ring-2 ring-indigo-400/40'
                      : isDone
                        ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30'
                        : 'bg-studio-800/80 text-slate-400'
                  }`}
                >
                  {q.kind === 'follow_up' && <Sparkles className="h-2.5 w-2.5" />}
                  {isDone ? <CheckCircle2 className="h-3 w-3" /> : <span>Q{idx + 1}</span>}
                  <span className="hidden sm:inline">{q.kind === 'follow_up' ? 'Follow-up' : q.topic.split(' ')[0]}</span>
                </div>
              );
            })}
          </div>

          {/* Center AI Video Stage */}
          <div className="relative flex flex-1 min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl border border-studio-600/70 bg-gradient-to-b from-studio-800/95 via-studio-900 to-studio-950 p-4 sm:p-6 shadow-2xl">
            {/* Status Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ring-1 ${statusPill.cls}`}>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      aiState === 'listening'
                        ? 'bg-rose-400 animate-pulse'
                        : aiState === 'speaking'
                          ? 'bg-indigo-400 animate-pulse'
                          : aiState === 'thinking'
                            ? 'bg-amber-400 animate-pulse'
                            : 'bg-teal-400'
                    }`}
                  />
                  {statusPill.label}
                </span>

                {currentQuestion.kind === 'follow_up' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2.5 py-1 text-[10px] font-bold text-teal-200 ring-1 ring-teal-400/40 animate-fadeIn">
                    <Sparkles className="h-3 w-3" /> Adaptive Follow-up
                  </span>
                )}
              </div>

              <span className="rounded-full bg-studio-950/70 px-2.5 py-1 font-mono text-[10px] text-slate-400">
                {currentQuestion.topic} • {currentQuestion.difficulty}
              </span>
            </div>

            {/* AI Interviewer Avatar + Equalizer */}
            <div className="my-5 flex flex-col items-center justify-center text-center">
              <div className="relative">
                {aiState === 'speaking' && (
                  <div className="absolute -inset-3 rounded-full bg-indigo-500/25 animate-pulseRing" />
                )}
                {aiState === 'listening' && (
                  <div className="absolute -inset-3 rounded-full bg-rose-500/20 animate-pulseRing" />
                )}
                <div
                  className={`relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full bg-gradient-to-br ${persona.avatarGradient} font-display text-3xl sm:text-4xl font-extrabold text-white shadow-glow ring-4 ring-white/10 transition-transform duration-300 ${
                    aiState === 'speaking' ? 'scale-[1.03]' : ''
                  }`}
                >
                  {persona.avatarInitials}
                </div>
              </div>

              <h2 className="mt-4 font-display text-lg font-bold text-white">{persona.name}</h2>
              <p className="text-xs text-slate-400">
                {persona.title} • {persona.orgTag}
              </p>

              <div className="mt-3">
                <VoiceVisualizer
                  active={aiState === 'speaking' || aiState === 'listening'}
                  colorClass={aiState === 'listening' ? 'bg-rose-400' : 'bg-indigo-400'}
                  bars={11}
                  heightClass="h-6"
                />
              </div>
            </div>

            {/* Candidate Self-View PIP (desktop bottom-right corner inside stage) */}
            <div className="hidden sm:flex absolute right-5 top-16 h-24 w-36 flex-col items-center justify-center overflow-hidden rounded-2xl border border-studio-600/80 bg-studio-950/90 shadow-xl">
              {camOn ? (
                <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover scale-x-[-1]" />
              ) : (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-200 ring-1 ring-white/10">
                    YOU
                  </div>
                  <div className="mt-1.5">
                    <VoiceVisualizer active={isRecording} colorClass="bg-teal-400" bars={5} heightClass="h-3" />
                  </div>
                </>
              )}
              <span className="absolute bottom-1.5 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold text-slate-200">
                You {isRecording ? '• Mic On' : ''}
              </span>
            </div>

            {/* Live Question Caption Box */}
            <div className="rounded-2xl border border-white/10 bg-studio-950/85 p-4 backdrop-blur-md">
              {currentQuestion.adaptiveReason && (
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-teal-500/15 px-2.5 py-1 text-[11px] font-semibold text-teal-300">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  {currentQuestion.adaptiveReason}
                </div>
              )}
              <p className="text-sm sm:text-base font-medium leading-relaxed text-slate-100">
                “{currentQuestion.text}”
              </p>

              {/* Inline unlocked hint strip for quick glance */}
              {currentHints.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-2.5">
                  {currentHints.map((h) => (
                    <div
                      key={h.tier}
                      className="rounded-xl bg-amber-500/15 px-3 py-1.5 text-[11px] text-amber-200 ring-1 ring-amber-400/30"
                    >
                      <strong className="capitalize text-amber-300">{h.tier}:</strong> {h.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Candidate Answer Composer (Voice Transcript + Editable Text) */}
          {showTextEditor && (
            <div className="mt-3 rounded-2xl border border-studio-700 bg-studio-900/95 p-3 sm:p-4 shadow-xl">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isRecording ? 'bg-rose-400 animate-pulse' : 'bg-slate-500'
                    }`}
                  />
                  {isRecording
                    ? isSimulatingVoice
                      ? 'Simulating live voice transcription…'
                      : 'Recording voice via Web Speech API…'
                    : 'Your Answer Transcript (Voice or Text)'}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSimulateVoiceAnswer}
                    className="inline-flex items-center gap-1 rounded-lg bg-studio-800 px-2.5 py-1 text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-500/30 hover:bg-studio-700"
                  >
                    <Wand2 className="h-3 w-3" />
                    {isSimulatingVoice ? 'Stop Sim' : 'Simulate Voice Answer'}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <textarea
                  rows={2}
                  value={`${answerDraft}${interimText ? ` ${interimText}` : ''}`}
                  onChange={(e) => {
                    setAnswerDraft(e.target.value);
                    setInterimText('');
                    setInputMode('text');
                  }}
                  placeholder="Press the Mic button to speak, try 'Simulate Voice Answer', or type your response here…"
                  className="flex-1 resize-none rounded-xl border border-studio-600 bg-studio-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  onClick={handleSubmitAnswer}
                  disabled={submitting || (!answerDraft.trim() && !interimText.trim())}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:opacity-45"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Scoring…
                    </>
                  ) : (
                    <>
                      Submit <Send className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side Panel (Desktop docked / Mobile overlay) */}
        {panelOpen && (
          <aside className="absolute inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l border-studio-700 bg-studio-900 shadow-2xl lg:relative lg:z-auto lg:w-[360px] lg:shadow-none">
            <div className="flex items-center justify-between border-b border-studio-700 px-3 py-2.5">
              <div className="flex flex-1 gap-1 rounded-xl bg-studio-950 p-1">
                {([
                  { id: 'transcript', label: 'Transcript', icon: <MessageSquare className="h-3.5 w-3.5" /> },
                  { id: 'hints', label: `Hints (${session.hintCredits})`, icon: <Lightbulb className="h-3.5 w-3.5" /> },
                  { id: 'notes', label: 'Task/Notes', icon: <FileText className="h-3.5 w-3.5" /> },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setPanelTab(tab.id)}
                    className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition ${
                      panelTab === tab.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setPanelOpen(false)}
                className="ml-2 rounded-lg p-1.5 text-slate-400 hover:bg-studio-800 hover:text-white lg:hidden"
                aria-label="Close panel"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* TAB: TRANSCRIPT */}
              {panelTab === 'transcript' && (
                <>
                  {session.questions.map((q, idx) => {
                    const ans = session.answers[q.id];
                    const isCurrent = idx === session.currentQuestionIndex;
                    if (idx > session.currentQuestionIndex && !ans) return null;
                    return (
                      <div key={q.id} className="space-y-2">
                        <div
                          className={`rounded-2xl border p-3 text-xs leading-relaxed ${
                            isCurrent
                              ? 'border-indigo-500/50 bg-indigo-950/40 text-indigo-100'
                              : 'border-studio-700 bg-studio-800/70 text-slate-200'
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                            <span>
                              {persona.name.split(' ')[0]} • Q{idx + 1}
                              {q.kind === 'follow_up' ? ' (Adaptive Follow-up)' : ''}
                            </span>
                            {ans && <span className="text-teal-300">{ans.score}/10</span>}
                          </div>
                          {q.text}
                        </div>

                        {ans && (
                          <div className="ml-4 rounded-2xl border border-teal-500/25 bg-teal-950/30 p-3 text-xs leading-relaxed text-slate-200">
                            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-teal-300">
                              <span>
                                You ({ans.inputMode === 'voice' ? 'Voice' : ans.inputMode === 'simulated_voice' ? 'Sim Voice' : 'Text'})
                              </span>
                              <span>{ans.durationSec}s</span>
                            </div>
                            {ans.answerText}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}

              {/* TAB: HINT CREDITS */}
              {panelTab === 'hints' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-200">Hint Credit Wallet</span>
                      <span className="inline-flex items-center gap-1 font-display text-lg font-extrabold text-amber-300">
                        <Lightbulb className="h-4 w-4 fill-amber-400 text-amber-400" />
                        {session.hintCredits}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-amber-100/80">
                      Unlocked hints apply to <strong>Q{session.currentQuestionIndex + 1} ({currentQuestion.topic})</strong>.
                    </p>
                  </div>

                  {HINT_TIERS.map((tier) => {
                    const unlocked = currentHints.find((h) => h.tier === tier.id);
                    const canAfford = session.hintCredits >= tier.cost;
                    return (
                      <div
                        key={tier.id}
                        className={`rounded-2xl border p-3.5 transition ${
                          unlocked
                            ? 'border-emerald-500/40 bg-emerald-950/25'
                            : 'border-studio-700 bg-studio-800/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                            {unlocked ? (
                              <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Lock className="h-3.5 w-3.5 text-amber-400" />
                            )}
                            {tier.label}
                          </div>
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            {unlocked ? 'Unlocked' : `${tier.cost} Credit${tier.cost > 1 ? 's' : ''}`}
                          </span>
                        </div>

                        {unlocked ? (
                          <p className="mt-2 rounded-xl bg-studio-950/70 p-2.5 text-xs leading-relaxed text-emerald-100">
                            {unlocked.text}
                          </p>
                        ) : (
                          <>
                            <p className="mt-1.5 text-[11px] text-slate-400">{tier.desc}</p>
                            <button
                              disabled={!canAfford || unlockingHint === tier.id}
                              onClick={() => handleUnlockHint(tier.id)}
                              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
                            >
                              {unlockingHint === tier.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <>Unlock for {tier.cost} Credit{tier.cost > 1 ? 's' : ''}</>
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB: TASK & NOTES */}
              {panelTab === 'notes' && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-studio-700 bg-studio-800/70 p-3.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                      Interview Task Reference
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-white">{session.config.task.title}</div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                      {session.config.task.content ||
                        `Role-generated interview covering ${session.config.focusSkills.join(', ')} at ${session.config.orgName}.`}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {session.config.task.extractedTopics.map((t) => (
                        <span key={t} className="rounded-full bg-studio-950 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-300">Personal Scratchpad</label>
                    <textarea
                      rows={8}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Jot down keywords, numbers, STAR bullets, or edge cases while thinking…"
                      className="mt-1.5 w-full rounded-xl border border-studio-700 bg-studio-950 p-3 text-xs leading-relaxed text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Video-Call Control Bar */}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-studio-700/80 bg-studio-900 px-3 py-2.5 sm:px-6">
        <div className="hidden md:flex items-center gap-2 text-[11px] text-slate-400">
          <span>{answeredCount} answered</span>
          <span>•</span>
          <span>{isSttSupported() ? 'Web Speech Mic' : 'Simulated Voice Ready'}</span>
        </div>

        <div className="mx-auto flex items-center gap-2 sm:gap-3">
          <button
            onClick={handleToggleMicRecord}
            className={`inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-xs font-bold transition ${
              isRecording
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30 animate-pulse'
                : 'bg-studio-800 text-white hover:bg-studio-700 ring-1 ring-white/10'
            }`}
          >
            {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-teal-400" />}
            <span className="hidden sm:inline">{isRecording ? 'Stop Mic' : 'Speak Answer'}</span>
          </button>

          <button
            onClick={handleToggleCamera}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl transition ring-1 ring-white/10 ${
              camOn ? 'bg-teal-600 text-white' : 'bg-studio-800 text-slate-300 hover:bg-studio-700'
            }`}
            title="Toggle Camera"
          >
            {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          </button>

          <button
            onClick={handleReplayQuestion}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-studio-800 text-indigo-300 ring-1 ring-white/10 hover:bg-studio-700"
            title="Replay Question Audio"
          >
            <Volume2 className="h-4 w-4" />
          </button>

          <button
            onClick={() => {
              setAudioMuted((m) => {
                if (!m) stopSpeaking();
                return !m;
              });
            }}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ring-white/10 ${
              audioMuted ? 'bg-rose-500/20 text-rose-300' : 'bg-studio-800 text-slate-300 hover:bg-studio-700'
            }`}
            title={audioMuted ? 'Unmute AI Voice' : 'Mute AI Voice'}
          >
            {audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 opacity-70" />}
          </button>

          <button
            onClick={() => {
              setPanelOpen(true);
              setPanelTab('hints');
            }}
            className="inline-flex h-11 items-center gap-1.5 rounded-2xl bg-amber-500/15 px-3.5 text-xs font-bold text-amber-300 ring-1 ring-amber-400/35 hover:bg-amber-500/25"
          >
            <Lightbulb className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="hidden sm:inline">Hint</span> ({session.hintCredits})
          </button>

          <button
            onClick={() => setShowTextEditor((v) => !v)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ring-white/10 ${
              showTextEditor ? 'bg-indigo-600/30 text-indigo-200' : 'bg-studio-800 text-slate-300 hover:bg-studio-700'
            }`}
            title="Toggle Text Reply Bar"
          >
            <MessageSquare className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={handleEndInterview}
          disabled={ending}
          className="inline-flex h-11 items-center gap-2 rounded-2xl bg-rose-600/90 px-4 text-xs font-bold text-white transition hover:bg-rose-600 disabled:opacity-60"
        >
          {ending ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhoneOff className="h-4 w-4" />}
          <span className="hidden sm:inline">End & Report</span>
        </button>
      </footer>
    </div>
  );
};
