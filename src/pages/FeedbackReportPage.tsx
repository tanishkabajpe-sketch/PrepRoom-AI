import React, { useState } from 'react';
import {
  RotateCcw,
  Printer,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  PlusCircle,
  TrendingUp,
  Clock,
  MessageSquare,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { ScoreGauge } from '../components/ScoreGauge';
import { RadarChart } from '../components/RadarChart';

export const FeedbackReportPage: React.FC = () => {
  const { session, navigate, startNewSetup, openDemoReport, setRetryTargetQuestionId, showToast } = useSession();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showIdealFor, setShowIdealFor] = useState<Record<string, boolean>>({});

  if (!session?.report) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="font-display text-2xl font-bold text-slate-900">No feedback report yet</h2>
        <p className="mt-2 text-sm text-slate-500">Complete a mock interview or load the instant sample report to explore analytics.</p>
        <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
          <button
            onClick={() => openDemoReport()}
            className="rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white"
          >
            Load Sample Report
          </button>
          <button
            onClick={() => startNewSetup()}
            className="rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700"
          >
            Start Practice
          </button>
        </div>
      </div>
    );
  }

  const report = session.report;
  const radarData = [
    { label: 'Clarity', value: report.dimensions.communication },
    { label: 'Depth', value: report.dimensions.technicalDepth },
    { label: 'Structure', value: report.dimensions.structuredThinking },
    { label: 'Pacing', value: report.dimensions.confidencePacing },
    { label: 'Org Fit', value: report.dimensions.orgTaskRelevance },
  ];

  const dimensionBars = [
    { label: 'Communication Clarity', value: report.dimensions.communication, color: 'bg-indigo-600' },
    { label: 'Technical / Role Depth', value: report.dimensions.technicalDepth, color: 'bg-violet-600' },
    { label: 'Structured Thinking (STAR)', value: report.dimensions.structuredThinking, color: 'bg-teal-600' },
    { label: 'Confidence & Pacing', value: report.dimensions.confidencePacing, color: 'bg-amber-500' },
    { label: 'Org & Task Relevance', value: report.dimensions.orgTaskRelevance, color: 'bg-emerald-600' },
  ];

  const tierStyle =
    report.readinessTier === 'Interview Ready'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : report.readinessTier === 'Strong Foundation'
        ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
        : 'bg-amber-100 text-amber-800 border-amber-200';

  const handleCopySummary = async () => {
    const text = `PrepRoom AI Report (${session.config.role} @ ${session.config.orgName})\nReadiness Score: ${report.overallScore}/100 (${report.readinessTier})\nAvg Q Score: ${report.telemetry.avgScorePerQuestion}/10\nStrengths: ${report.strengths.join(' | ')}\nFocus Areas: ${report.growthAreas.join(' | ')}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Report summary copied to clipboard!', 'success');
    } catch {
      showToast('Could not access clipboard.', 'error');
    }
  };

  const openRetryFor = (qId?: string) => {
    setRetryTargetQuestionId(qId ?? report.difficultQuestionIds[0] ?? session.questions[0]?.id ?? null);
    navigate('retry');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 animate-fadeIn">
      {/* Header */}
      <div className="mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Detailed Feedback Report
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
              Sample Rule-Based Engine · Sarvam LLM Ready
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {session.config.role}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">{session.config.orgName}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
          <button
            onClick={() => openRetryFor()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry Difficult ({report.difficultQuestionIds.length})
          </button>
        </div>
      </div>

      {/* Top Hero Analytics Card */}
      <div className="grid gap-6 lg:grid-cols-12 mb-6">
        <div className="lg:col-span-5 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-card flex flex-col items-center text-center justify-center">
          <ScoreGauge score={report.overallScore} />
          <span className={`mt-4 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-extrabold ${tierStyle}`}>
            <Sparkles className="h-3.5 w-3.5" />
            {report.readinessTier}
          </span>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 max-w-sm">
            {report.summary}
          </p>
        </div>

        <div className="lg:col-span-7 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-card grid items-center gap-6 sm:grid-cols-2">
          <div className="flex justify-center">
            <RadarChart data={radarData} size={235} />
          </div>
          <div className="space-y-3.5">
            <h2 className="font-display text-sm font-bold text-slate-900">Competency Breakdown</h2>
            {dimensionBars.map((dim) => (
              <div key={dim.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700">{dim.label}</span>
                  <span className="font-mono font-bold text-slate-900">{dim.value}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${dim.color} transition-all duration-700`} style={{ width: `${dim.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Telemetry Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Answered', value: `${report.telemetry.questionsAnswered}/${report.telemetry.totalQuestions}`, icon: <MessageSquare className="h-3.5 w-3.5 text-indigo-500" /> },
          { label: 'Avg Score', value: `${report.telemetry.avgScorePerQuestion}/10`, icon: <TrendingUp className="h-3.5 w-3.5 text-emerald-500" /> },
          { label: 'Follow-ups', value: `${report.telemetry.followUpsHandled}`, icon: <Sparkles className="h-3.5 w-3.5 text-teal-500" /> },
          { label: 'Hints Used', value: `${report.telemetry.hintsUsed}`, icon: <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> },
          { label: 'Warm-up', value: report.telemetry.warmupScore.split(' ')[0], icon: <CheckCircle2 className="h-3.5 w-3.5 text-violet-500" /> },
          { label: 'Est. Pace', value: `${report.telemetry.estimatedWpm} wpm`, icon: <Clock className="h-3.5 w-3.5 text-slate-500" /> },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              {stat.icon} {stat.label}
            </div>
            <div className="mt-1 font-display text-lg font-extrabold text-slate-900">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Strengths & Growth Areas */}
      <div className="grid gap-5 md:grid-cols-2 mb-8">
        <div className="rounded-3xl border border-emerald-200/80 bg-emerald-50/50 p-6">
          <h2 className="font-display text-base font-bold text-emerald-950 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" /> What You Did Well
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-emerald-900">
            {report.strengths.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-3xl border border-amber-200/80 bg-amber-50/50 p-6">
          <h2 className="font-display text-base font-bold text-amber-950 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" /> Priority Growth Areas
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-amber-900">
            {report.growthAreas.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Question-by-Question Review */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Question-by-Question Review</h2>
            <p className="text-xs text-slate-500">Expand any question to compare your transcript, hints used, and a sample ideal answer.</p>
          </div>
          {report.difficultQuestionIds.length > 0 && (
            <button
              onClick={() => openRetryFor()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 no-print"
            >
              Open Retry Studio <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="space-y-3">
          {report.questionReviews.map((item, idx) => {
            const isOpen = expandedId === null ? idx === 0 : expandedId === item.question.id;
            const scoreColor =
              item.effectiveScore >= 8
                ? 'bg-emerald-100 text-emerald-800'
                : item.effectiveScore >= 6.8
                  ? 'bg-indigo-100 text-indigo-800'
                  : 'bg-rose-100 text-rose-800';

            return (
              <div
                key={item.question.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/40"
              >
                <button
                  onClick={() => setExpandedId(isOpen ? '__none__' : item.question.id)}
                  className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-slate-500">Q{idx + 1}</span>
                      <span className="text-xs font-bold text-indigo-700">{item.question.topic}</span>
                      {item.question.kind === 'follow_up' && (
                        <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                          Adaptive Follow-up
                        </span>
                      )}
                      {item.latestRetry && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Retried {item.latestRetry.delta >= 0 ? `+${item.latestRetry.delta}` : item.latestRetry.delta}
                        </span>
                      )}
                      {item.flaggedDifficult && !item.latestRetry && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Needs Retry
                        </span>
                      )}
                    </div>
                    <p className="truncate sm:whitespace-normal text-sm font-semibold text-slate-900">
                      {item.question.text}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className={`rounded-xl px-2.5 py-1 font-mono text-xs font-extrabold ${scoreColor}`}>
                      {item.attempt || item.latestRetry ? `${item.effectiveScore}/10` : 'Skipped'}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-slate-200/70 bg-white p-4 sm:p-5 space-y-4">
                    {/* Answer */}
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        {item.latestRetry ? 'Your Latest Retried Answer' : 'Your Answer Transcript'}
                      </div>
                      <p className="rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 border border-slate-100">
                        {item.latestRetry?.newAnswer || item.attempt?.answerText || 'No answer recorded for this question.'}
                      </p>
                    </div>

                    {/* Hints Used */}
                    {item.hintsUsed.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {item.hintsUsed.map((h) => (
                          <span
                            key={h.tier}
                            className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200"
                          >
                            <Lightbulb className="h-3 w-3 text-amber-500" />
                            Used {h.tier} hint (-{h.cost} credit)
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Feedback Bullets */}
                    {(item.latestRetry || item.attempt) && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-emerald-50/60 p-3 text-xs text-emerald-900">
                          <div className="font-bold mb-1">Strengths</div>
                          <ul className="space-y-1 list-disc list-inside">
                            {(item.latestRetry?.strengths ?? item.attempt?.strengths ?? []).map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-xl bg-amber-50/60 p-3 text-xs text-amber-900">
                          <div className="font-bold mb-1">How to Level Up</div>
                          <ul className="space-y-1 list-disc list-inside">
                            {(item.latestRetry?.improvements ?? item.attempt?.improvements ?? []).map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 no-print">
                      <button
                        onClick={() =>
                          setShowIdealFor((prev) => ({ ...prev, [item.question.id]: !prev[item.question.id] }))
                        }
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700"
                      >
                        {showIdealFor[item.question.id] ? 'Hide Sample Ideal Answer' : 'View Sample Ideal Answer'}
                      </button>

                      <button
                        onClick={() => openRetryFor(item.question.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 transition"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Retry This Question
                      </button>
                    </div>

                    {showIdealFor[item.question.id] && (
                      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs leading-relaxed text-indigo-950 animate-fadeIn">
                        <strong className="block mb-1 text-indigo-700">Sample Ideal Answer Structure:</strong>
                        {item.question.idealAnswer}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom CTAs */}
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 no-print">
        <button
          onClick={() => startNewSetup()}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <PlusCircle className="h-4 w-4" /> Start New Practice Session
        </button>

        <button
          onClick={() => openRetryFor()}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700"
        >
          Practice Difficult Questions in Retry Studio
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
