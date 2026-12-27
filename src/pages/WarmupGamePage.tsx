import React, { useEffect, useState } from 'react';
import {
  Flame,
  Lightbulb,
  Timer,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Trophy,
  Sparkles,
  RotateCcw,
  SkipForward,
  Zap,
  Loader2,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { api } from '../api/client';
import { WarmupSubmissionItem } from '../types';

export const WarmupGamePage: React.FC = () => {
  const { session, setSession, navigate, startNewSetup, showToast } = useSession();

  const [qIndex, setQIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [questionStartMs, setQuestionStartMs] = useState(Date.now());
  const [submissions, setSubmissions] = useState<WarmupSubmissionItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [showReward, setShowReward] = useState(Boolean(session?.warmupResult));

  useEffect(() => {
    if (!session || showReward || revealed || !timerEnabled) return;
    if (secondsLeft <= 0) {
      // Auto-reveal as timed out
      handleLockAnswer(-1);
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, revealed, timerEnabled, showReward, session]);

  if (!session) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="font-display text-2xl font-bold text-slate-900">Start a setup first</h2>
        <p className="mt-2 text-sm text-slate-500">Pick your interview type and role to unlock tailored warm-up MCQs.</p>
        <button
          onClick={() => startNewSetup()}
          className="mt-6 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white"
        >
          Go to Setup
        </button>
      </div>
    );
  }

  const questions = session.warmupQuestions;
  const currentQ = questions[qIndex];

  const handleLockAnswer = (choiceIdx: number) => {
    if (revealed || !currentQ) return;
    const elapsed = Math.max(1, Math.round((Date.now() - questionStartMs) / 1000));
    setSelectedIndex(choiceIdx);
    setRevealed(true);

    const correct = choiceIdx === currentQ.correctIndex;
    if (correct) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
    } else {
      setStreak(0);
    }

    setSubmissions((prev) => [
      ...prev.filter((s) => s.questionId !== currentQ.id),
      { questionId: currentQ.id, selectedIndex: choiceIdx, responseTimeSec: elapsed },
    ]);
  };

  const handleNextQuestion = async () => {
    if (qIndex < questions.length - 1) {
      setQIndex((i) => i + 1);
      setSelectedIndex(null);
      setRevealed(false);
      setSecondsLeft(20);
      setQuestionStartMs(Date.now());
      return;
    }

    // Finish warm-up and earn Hint Credits on backend
    setSubmitting(true);
    try {
      const { session: updated } = await api.submitWarmup(session.id, submissions);
      setSession(updated);
      setShowReward(true);
      showToast('Hint Credits unlocked and added to your wallet!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not score warm-up', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplay = () => {
    setQIndex(0);
    setSelectedIndex(null);
    setRevealed(false);
    setStreak(0);
    setBestStreak(0);
    setSubmissions([]);
    setSecondsLeft(20);
    setQuestionStartMs(Date.now());
    setShowReward(false);
  };

  // REWARD REVEAL SCREEN (Step 7: Earn Hint Credits)
  if (showReward && session.warmupResult) {
    const r = session.warmupResult;
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12 animate-fadeIn">
        <div className="overflow-hidden rounded-3xl border border-amber-200/80 bg-white shadow-xl">
          {/* Header Banner */}
          <div className="relative bg-gradient-to-br from-amber-500 via-orange-500 to-indigo-600 p-8 text-center text-white">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm ring-1 ring-white/30">
              <Trophy className="h-8 w-8 text-white" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" /> Warm-up Complete
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
              You earned +{r.totalCreditsEarned} Hint Credits!
            </h1>
            <p className="mt-2 text-sm text-amber-50">
              Wallet Balance: <strong className="text-white">{session.hintCredits} Credits</strong> ready to spend inside the Virtual Interview Room.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {/* Credit Breakdown Pills */}
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Accuracy</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-slate-900">
                  {r.correctCount}/{r.totalQuestions}
                </div>
                <div className="text-xs font-semibold text-indigo-600">{r.accuracyPercent}%</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Base Credits</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-slate-900">+{r.baseCredits}</div>
                <div className="text-xs text-slate-500">Quiz recall</div>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Streak Bonus</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-amber-700">+{r.streakBonus}</div>
                <div className="text-xs text-amber-600">Best streak: {r.bestStreak}</div>
              </div>
              <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Speed Bonus</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-teal-700">+{r.speedBonus}</div>
                <div className="text-xs text-teal-600">≤12s answers</div>
              </div>
            </div>

            {/* How to Spend Hint Credits */}
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500 fill-amber-400" />
                How Hint Credits work inside the AI Room
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { tier: 'Quick Nudge', cost: '1 Credit', desc: 'A sharp 1-line steering cue tailored to the current question.' },
                  { tier: 'Structure Blueprint', cost: '1 Credit', desc: 'Step-by-step STAR or Problem → Trade-off → Result outline.' },
                  { tier: 'Strong Sample Opening', cost: '2 Credits', desc: 'A confident first sentence to kickstart your answer naturally.' },
                ].map((h) => (
                  <div key={h.tier} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{h.tier}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {h.cost}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{h.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 pt-6">
              <button
                onClick={handleReplay}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Replay Warm-up (+1 Bonus)
              </button>
              <button
                onClick={() => navigate('briefing')}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700"
              >
                Proceed to Pre-Interview Briefing
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // INTERACTIVE MCQ GAME SCREEN (Step 6)
  const correctSoFar = submissions.filter((s) => {
    const q = questions.find((item) => item.id === s.questionId);
    return q && s.selectedIndex === q.correctIndex;
  }).length;
  const progressPct = ((qIndex + (revealed ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10 animate-fadeIn">
      {/* Top Game HUD */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Interactive Warm-up Sprint
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900">
            Earn Hint Credits before entering the room
          </h1>
        </div>
        <button
          onClick={() => navigate('briefing')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <SkipForward className="h-3.5 w-3.5" /> Skip to Briefing
        </button>
      </div>

      {/* Stats Strip */}
      <div className="mb-5 grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">Question</span>
          <span className="font-mono text-sm font-bold text-slate-900">
            {qIndex + 1}/{questions.length}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
            <Flame className="h-3.5 w-3.5 text-orange-500" /> Streak
          </span>
          <span className="font-mono text-sm font-bold text-amber-900">{streak}x</span>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
            <Zap className="h-3.5 w-3.5" /> Correct
          </span>
          <span className="font-mono text-sm font-bold text-indigo-900">{correctSoFar}</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-500 transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-card">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200/80">
              {currentQ.topicTag}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                currentQ.difficulty === 'Easy'
                  ? 'bg-emerald-50 text-emerald-700'
                  : currentQ.difficulty === 'Medium'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
              }`}
            >
              {currentQ.difficulty}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTimerEnabled((v) => !v)}
              className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              {timerEnabled ? 'Timer On' : 'Relaxed Mode'}
            </button>
            {timerEnabled && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold ${
                  secondsLeft <= 6 ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Timer className="h-3.5 w-3.5" /> {secondsLeft}s
              </span>
            )}
          </div>
        </div>

        <h2 className="font-display text-lg font-bold leading-snug text-slate-900 sm:text-xl">
          {currentQ.question}
        </h2>

        {/* Options */}
        <div className="mt-6 space-y-3">
          {currentQ.options.map((opt, idx) => {
            const isCorrect = idx === currentQ.correctIndex;
            const isSelected = idx === selectedIndex;

            let style =
              'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40';
            if (revealed) {
              if (isCorrect) {
                style = 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20';
              } else if (isSelected && !isCorrect) {
                style = 'border-rose-400 bg-rose-50 text-rose-900';
              } else {
                style = 'border-slate-100 bg-slate-50 text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                disabled={revealed}
                onClick={() => handleLockAnswer(idx)}
                className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm font-medium transition-all ${style}`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                    revealed && isCorrect
                      ? 'bg-emerald-600 text-white'
                      : revealed && isSelected && !isCorrect
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="flex-1 leading-relaxed">{opt}</span>
                {revealed && isCorrect && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />}
                {revealed && isSelected && !isCorrect && <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />}
              </button>
            );
          })}
        </div>

        {/* Instant Explanation */}
        {revealed && (
          <div
            className={`mt-6 rounded-2xl border p-4 animate-fadeIn ${
              selectedIndex === currentQ.correctIndex
                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                : 'border-amber-200 bg-amber-50/80 text-amber-950'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider">
                {selectedIndex === currentQ.correctIndex
                  ? streak >= 2
                    ? `Spot on! ${streak}x Streak 🔥`
                    : 'Spot on! +1 Hint Recall'
                  : selectedIndex === -1
                    ? 'Time up! Here is the takeaway'
                    : 'Good try — quick takeaway'}
              </span>
              {bestStreak >= 2 && (
                <span className="text-[11px] font-bold text-amber-700">Streak Bonus Active</span>
              )}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed">{currentQ.explanation}</p>
          </div>
        )}

        {/* Next Action */}
        <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <span className="text-[11px] font-medium text-slate-400">
            Sample MCQ bank tailored to {session.config.role}
          </span>
          {revealed && (
            <button
              onClick={handleNextQuestion}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Calculating Credits…
                </>
              ) : qIndex < questions.length - 1 ? (
                <>
                  Next Question <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  Claim Hint Credits <Trophy className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
