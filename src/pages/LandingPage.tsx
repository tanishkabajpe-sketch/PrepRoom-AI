import React from 'react';
import {
  ArrowRight,
  Mic,
  Lightbulb,
  Sparkles,
  FileBarChart2,
  RotateCcw,
  Gamepad2,
  ShieldCheck,
  Code2,
  Users,
  Compass,
  Zap,
  CheckCircle2,
  Play,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { VoiceVisualizer } from '../components/VoiceVisualizer';

const JOURNEY_STEPS = [
  { num: '01', title: 'Configure Goal', desc: 'Pick interview type, role, company or college club, and upload your task.' },
  { num: '02', title: 'MCQ Warm-up', desc: 'Play a quick timed quiz to sharpen recall and earn Hint Credits.' },
  { num: '03', title: 'Green Room Brief', desc: 'Choose your AI interviewer, tone, voice language & test mic/camera.' },
  { num: '04', title: 'Voice AI Room', desc: 'Speak naturally with adaptive follow-up questions & live hint cards.' },
  { num: '05', title: 'Report & Retry', desc: 'Get dimension scores and retry tough questions to watch scores climb.' },
];

export const LandingPage: React.FC = () => {
  const { startNewSetup, openDemoReport } = useSession();

  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative light-grid pb-16 pt-12 sm:pb-24 sm:pt-16">
        {/* Soft ambient gradients */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo-200/45 via-violet-200/35 to-teal-200/35 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left copy */}
            <div className="lg:col-span-6 text-center lg:text-left">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200/90 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                Built for campus placements, internships & club auditions
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
                Practice interviews{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-600 bg-clip-text text-transparent">
                  before the real room.
                </span>
              </h1>

              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg max-w-xl mx-auto lg:mx-0">
                PrepRoom AI turns any job role, college club audition, or take-home task into a live voice-based mock interview — complete with MCQ warm-ups, hint credits, adaptive follow-ups, and question-by-question retry coaching.
              </p>

              {/* CTAs */}
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <button
                  onClick={() => startNewSetup()}
                  className="group inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.98]"
                >
                  Start Practice Session
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  onClick={() => openDemoReport()}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  View Sample Report
                </button>
              </div>

              {/* Trust Strip */}
              <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                  Voice Q&A + Text fallback
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                  Desktop & mobile friendly
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                  Sarvam AI API ready
                </span>
              </div>
            </div>

            {/* Right Live Preview Card of Virtual Interview Room */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl animate-float">
                <div className="rounded-3xl border border-slate-800/80 bg-studio-950 p-4 sm:p-5 shadow-2xl shadow-indigo-950/25">
                  {/* Window header */}
                  <div className="mb-4 flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="flex gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                      </span>
                      <span className="ml-2 rounded-full bg-studio-800 px-2.5 py-0.5 font-mono text-[10px] text-indigo-300">
                        LIVE ROOM PREVIEW
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-300 ring-1 ring-amber-400/30">
                      <Lightbulb className="h-3 w-3" /> 4 Credits
                    </span>
                  </div>

                  {/* AI Interviewer tile */}
                  <div className="relative overflow-hidden rounded-2xl border border-studio-600/70 bg-gradient-to-b from-studio-800 to-studio-900 p-5 sm:p-6">
                    <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
                      <div className="relative shrink-0">
                        <div className="absolute -inset-2 rounded-full bg-indigo-500/25 animate-pulseRing" />
                        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 font-display text-2xl font-bold text-white shadow-glow ring-2 ring-indigo-300/40">
                          AS
                        </div>
                      </div>
                      <div className="text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <span className="font-display text-base font-bold text-white">Ananya Sharma</span>
                          <span className="rounded-full bg-teal-500/20 px-2 py-0.5 text-[10px] font-semibold text-teal-300 ring-1 ring-teal-400/30">
                            Adaptive Follow-up
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">Senior Software Engineer • Sample AI Persona</p>
                        <div className="mt-3 flex items-center justify-center sm:justify-start gap-3">
                          <VoiceVisualizer active={true} colorClass="bg-indigo-400" bars={9} heightClass="h-5" />
                          <span className="font-mono text-[10px] uppercase tracking-wider text-indigo-300">Speaking</span>
                        </div>
                      </div>
                    </div>

                    {/* Subtitle bubble */}
                    <div className="mt-4 rounded-xl bg-studio-950/75 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200 ring-1 ring-white/5">
                      “You mentioned adding caching cut load times — what specific metric improved, and what trade-off did you accept for staleness?”
                    </div>
                  </div>

                  {/* Mini bottom controls preview */}
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-500/20 px-3 text-xs font-semibold text-rose-300 ring-1 ring-rose-400/30">
                        <Mic className="h-3.5 w-3.5" /> Voice Answer
                      </span>
                      <span className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
                        <Lightbulb className="h-3.5 w-3.5" /> Use Hint (1)
                      </span>
                    </div>
                    <span className="rounded-xl bg-studio-800 px-3 py-2 font-mono text-[11px] text-slate-300">
                      Q 03 / 05
                    </span>
                  </div>
                </div>

                {/* Floating mini badge */}
                <div className="hidden sm:flex absolute -bottom-4 -left-4 items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xl">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <RotateCcw className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Retry Delta</div>
                    <div className="text-sm font-bold text-slate-900">6.1 → 8.4 <span className="text-emerald-600">(+2.3)</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Track Picker */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Choose Your Arena</span>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Tailored tracks for every student milestone
            </h2>
          </div>
          <p className="text-sm text-slate-500 max-w-md">
            Jump straight into setup with your target round pre-selected. All content uses clearly marked sample data for now.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              id: 'technical',
              title: 'Technical & Coding',
              desc: 'Projects, debugging, APIs, SQL & core CS concepts.',
              icon: <Code2 className="h-5 w-5" />,
              color: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
            },
            {
              id: 'hr_behavioral',
              title: 'HR & Behavioral',
              desc: 'STAR stories, teamwork, failures & company fit.',
              icon: <Users className="h-5 w-5" />,
              color: 'bg-teal-50 text-teal-600 ring-teal-100',
            },
            {
              id: 'case_product',
              title: 'Product & Case',
              desc: 'Root-cause drops, north-star metrics & scoping.',
              icon: <Compass className="h-5 w-5" />,
              color: 'bg-violet-50 text-violet-600 ring-violet-100',
            },
            {
              id: 'college_club',
              title: 'College Club Audition',
              desc: 'GDG, IEEE, E-Cell, fest planning & committee rounds.',
              icon: <Zap className="h-5 w-5" />,
              color: 'bg-amber-50 text-amber-600 ring-amber-100',
            },
          ].map((track) => (
            <button
              key={track.id}
              onClick={() => startNewSetup(track.id)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-soft"
            >
              <div>
                <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${track.color}`}>
                  {track.icon}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">{track.title}</h3>
                <p className="mt-1.5 text-sm text-slate-500">{track.desc}</p>
              </div>
              <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 group-hover:gap-2 transition-all">
                Configure round <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Complete Journey Strip */}
      <section className="bg-white border-y border-slate-200/80 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">End-to-End Flow</span>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              From blank page to interview-ready in 5 stages
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {JOURNEY_STEPS.map((st, idx) => (
              <div
                key={st.num}
                className="relative rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5"
              >
                <span className="font-mono text-xs font-bold text-indigo-600">{st.num}</span>
                <h3 className="mt-2 font-display text-sm font-bold text-slate-900">{st.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{st.desc}</p>
                {idx < JOURNEY_STEPS.length - 1 && (
                  <ArrowRight className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 z-10" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: <Gamepad2 className="h-5 w-5 text-amber-600" />,
              bg: 'bg-amber-50',
              title: 'Gamified Warm-up & Hint Credits',
              desc: 'Play a 5-question domain MCQ sprint before the interview. Build a streak to earn hint credits you can redeem for nudges, STAR outlines, or sample openings when stuck.',
            },
            {
              icon: <Mic className="h-5 w-5 text-indigo-600" />,
              bg: 'bg-indigo-50',
              title: 'Voice Q&A + Adaptive Follow-ups',
              desc: 'Hear questions spoken aloud, answer with your mic (or simulated voice/text), and get realistic follow-up probes tailored to what your answer missed.',
            },
            {
              icon: <FileBarChart2 className="h-5 w-5 text-teal-600" />,
              bg: 'bg-teal-50',
              title: 'Detailed Report & Retry Studio',
              desc: 'Review dimension scores, radar analytics, and ideal answers. Re-attempt difficult questions right away and track your exact score delta.',
            },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
              <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl ${f.bg}`}>
                {f.icon}
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Bottom CTA Banner */}
        <div className="mt-14 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 p-8 sm:p-10 text-center text-white shadow-xl">
          <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
            Ready to crush your next placement or club round?
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm sm:text-base text-indigo-100">
            No sign-up needed in Sample Data Mode. Configure your interview in 60 seconds and enter the room.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={() => startNewSetup()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              Launch My Setup
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => openDemoReport()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white/10 px-6 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/20"
            >
              Explore Sample Report
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
