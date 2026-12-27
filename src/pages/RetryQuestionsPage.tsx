import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Mic,
  MicOff,
  Wand2,
  Send,
  RotateCcw,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Volume2,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { api } from '../api/client';
import {
  buildSimulatedVoiceAnswer,
  createSpeechRecognizer,
  isSttSupported,
  speakText,
  SpeechRecognitionLike,
  stopSpeaking,
} from '../services/voiceService';
import { RetryRecord } from '../types';

export const RetryQuestionsPage: React.FC = () => {
  const {
    session,
    setSession,
    navigate,
    retryTargetQuestionId,
    setRetryTargetQuestionId,
    openDemoReport,
    showToast,
  } = useSession();

  const [answerDraft, setAnswerDraft] = useState('');
  const [inputMode, setInputMode] = useState<'voice' | 'simulated_voice' | 'text'>('text');
  const [isRecording, setIsRecording] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [latestResult, setLatestResult] = useState<RetryRecord | null>(null);
  const [showPrevAnswer, setShowPrevAnswer] = useState(true);
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null);
  const simTimerRef = useRef<number | null>(null);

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
    };
  }, []);

  if (!session?.report) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="font-display text-2xl font-bold text-slate-900">Retry Studio unlocks after a report</h2>
        <p className="mt-2 text-sm text-slate-500">Finish a mock interview or load our sample report to retry difficult questions.</p>
        <button
          onClick={() => openDemoReport()}
          className="mt-6 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white"
        >
          Load Sample Report
        </button>
      </div>
    );
  }

  const reviews = session.report.questionReviews;
  const activeReview =
    reviews.find((r) => r.question.id === retryTargetQuestionId) ??
    reviews.find((r) => r.flaggedDifficult) ??
    reviews[0];

  const selectQuestion = (id: string) => {
    stopSpeaking();
    if (simTimerRef.current) window.clearInterval(simTimerRef.current);
    setIsRecording(false);
    setRetryTargetQuestionId(id);
    setAnswerDraft('');
    const existingRetries = session.retries[id];
    setLatestResult(existingRetries?.length ? existingRetries[existingRetries.length - 1] : null);
  };

  const handleVoiceToggle = () => {
    if (isRecording) {
      if (recognizerRef.current) {
        try {
          recognizerRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (simTimerRef.current) window.clearInterval(simTimerRef.current);
      setIsRecording(false);
      return;
    }

    if (isSttSupported()) {
      const rec = createSpeechRecognizer(session.config.language, {
        onTranscript: (finalText, interim) => setAnswerDraft(`${finalText} ${interim}`.trim()),
        onError: () => {
          setIsRecording(false);
          showToast('Mic blocked — try "Simulate Improved Voice" or type below.', 'info');
        },
        onEnd: () => setIsRecording(false),
      });
      if (rec) {
        try {
          recognizerRef.current = rec;
          rec.start();
          setIsRecording(true);
          setInputMode('voice');
          return;
        } catch {
          // fallback below
        }
      }
    }

    handleSimulateVoice();
  };

  const handleSimulateVoice = () => {
    if (simTimerRef.current) window.clearInterval(simTimerRef.current);
    setIsRecording(true);
    setInputMode('simulated_voice');
    const sample = `${buildSimulatedVoiceAnswer(
      activeReview.question.topic,
      session.config.role,
      session.config.orgName
    )} Specifically, I prioritized the highest-impact bottleneck first, validated the trade-off with metrics, and documented the outcome so the team could ship cleanly.`;

    const words = sample.split(' ');
    let i = 0;
    simTimerRef.current = window.setInterval(() => {
      i += 4;
      setAnswerDraft(words.slice(0, i).join(' '));
      if (i >= words.length) {
        if (simTimerRef.current) window.clearInterval(simTimerRef.current);
        setIsRecording(false);
      }
    }, 150);
  };

  const handleSubmitRetry = async () => {
    if (!answerDraft.trim()) {
      showToast('Record or type your new attempt first.', 'info');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.retryQuestion(session.id, {
        questionId: activeReview.question.id,
        answerText: answerDraft.trim(),
        inputMode,
      });
      setSession(res.session);
      setLatestResult(res.retry);
      showToast(
        res.retry.delta >= 0
          ? `Score improved by +${res.retry.delta} pts!`
          : 'Retry recorded and report updated.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Retry failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const displayedRetry = latestResult ?? activeReview.latestRetry;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 animate-fadeIn">
      {/* Header */}
      <div className="mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-rose-600">
            Retry Studio • Turn Weak Spots Into Strengths
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Retry Difficult Questions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Re-answer flagged prompts using voice or text and compare your score delta immediately.
          </p>
        </div>

        <button
          onClick={() => navigate('report')}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Updated Report
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Queue */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1 mb-2">
            Session Question Queue ({reviews.filter((r) => r.flaggedDifficult).length} Flagged)
          </div>
          {reviews.map((rev, idx) => {
            const active = rev.question.id === activeReview.question.id;
            const retryInfo = rev.latestRetry;
            return (
              <button
                key={rev.question.id}
                onClick={() => selectQuestion(rev.question.id)}
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/15 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-slate-500">
                    Q{idx + 1} • {rev.question.topic.split('—')[0].trim()}
                  </span>
                  {retryInfo ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                      {retryInfo.newScore}/10 ({retryInfo.delta >= 0 ? `+${retryInfo.delta}` : retryInfo.delta})
                    </span>
                  ) : (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                        rev.flaggedDifficult ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {rev.attempt ? `${rev.attempt.score}/10` : 'Skipped'}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-slate-800">{rev.question.text}</p>
                {rev.flaggedDifficult && !retryInfo && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {rev.flagReasons.map((reason) => (
                      <span key={reason} className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                        <AlertTriangle className="h-2.5 w-2.5" /> {reason}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Retry Workspace */}
        <div className="lg:col-span-8 space-y-5">
          {/* Prompt Card */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                  {activeReview.question.topic}
                </span>
                {activeReview.question.kind === 'follow_up' && (
                  <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-700">
                    Adaptive Follow-up
                  </span>
                )}
              </div>
              <button
                onClick={() => speakText(activeReview.question.text, { lang: session.config.language })}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Volume2 className="h-3.5 w-3.5" /> Read Aloud
              </button>
            </div>

            <h2 className="font-display text-lg font-bold leading-snug text-slate-900 sm:text-xl">
              “{activeReview.question.text}”
            </h2>

            {/* Previous Attempt Toggle */}
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Previous Attempt ({activeReview.attempt ? `${activeReview.attempt.score}/10` : 'Unanswered'})
                </span>
                <button
                  onClick={() => setShowPrevAnswer((v) => !v)}
                  className="text-[11px] font-semibold text-indigo-600 hover:underline"
                >
                  {showPrevAnswer ? 'Hide' : 'Show'}
                </button>
              </div>
              {showPrevAnswer && (
                <>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {activeReview.attempt?.answerText || 'No previous answer recorded.'}
                  </p>
                  {activeReview.attempt?.improvements?.length ? (
                    <div className="mt-2.5 border-t border-slate-200 pt-2.5 text-[11px] text-amber-800">
                      <strong>Target for retry:</strong> {activeReview.attempt.improvements[0]}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>

          {/* New Attempt Input */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-indigo-600" /> Record Your Improved Answer
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleVoiceToggle}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    isRecording
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  {isRecording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  {isRecording ? 'Stop Mic' : 'Voice Reply'}
                </button>
                <button
                  onClick={handleSimulateVoice}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Wand2 className="h-3.5 w-3.5" /> Simulate Improved Voice
                </button>
              </div>
            </div>

            <textarea
              rows={5}
              value={answerDraft}
              onChange={(e) => {
                setAnswerDraft(e.target.value);
                setInputMode('text');
              }}
              placeholder="Try adding: 1) clear structure (Situation → Action → Result), 2) concrete numbers/metrics, and 3) one trade-off or lesson learned…"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-sm leading-relaxed text-slate-900 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] font-medium text-slate-400">
                Sample rule-based evaluation • Report score updates automatically
              </span>
              <button
                onClick={handleSubmitRetry}
                disabled={submitting || !answerDraft.trim()}
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-45"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Evaluating Retry…
                  </>
                ) : (
                  <>
                    Score My Retry <Send className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Side-by-Side Score Delta Card */}
          {displayedRetry && (
            <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-card animate-fadeIn">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-800">
                    <Sparkles className="h-3.5 w-3.5" /> Retry Comparison
                  </span>
                  <h3 className="mt-2 font-display text-lg font-extrabold text-slate-900">
                    {displayedRetry.improvementSummary}
                  </h3>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-4 py-3 shadow-sm">
                  <div className="text-center">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Before</div>
                    <div className="font-mono text-lg font-bold text-slate-500">{displayedRetry.previousScore}</div>
                  </div>
                  <TrendingUp className="h-5 w-5 text-emerald-500" />
                  <div className="text-center">
                    <div className="text-[10px] font-bold uppercase text-emerald-600">After</div>
                    <div className="font-mono text-xl font-extrabold text-emerald-700">{displayedRetry.newScore}</div>
                  </div>
                  <span
                    className={`rounded-lg px-2 py-1 font-mono text-xs font-extrabold ${
                      displayedRetry.delta >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {displayedRetry.delta >= 0 ? `+${displayedRetry.delta}` : displayedRetry.delta}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-white p-3.5 border border-emerald-100 text-xs">
                  <div className="font-bold text-emerald-800 mb-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Strengths Noticed
                  </div>
                  <ul className="space-y-1 text-slate-700 list-disc list-inside">
                    {displayedRetry.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-white p-3.5 border border-indigo-100 text-xs">
                  <div className="font-bold text-indigo-800 mb-1">Ideal Answer Benchmark</div>
                  <p className="text-slate-600 leading-relaxed">{activeReview.question.idealAnswer}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
