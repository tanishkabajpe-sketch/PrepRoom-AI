import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Lightbulb,
  CheckCircle2,
  Sparkles,
  Volume2,
  Globe2,
  Clock,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { api } from '../api/client';
import { InterviewerTone, VoiceLanguage } from '../types';
import { isSttSupported, isTtsSupported, speakText, stopSpeaking } from '../services/voiceService';

export const BriefingPage: React.FC = () => {
  const { session, setSession, catalog, navigate, startNewSetup, showToast } = useSession();

  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<'idle' | 'ready' | 'fallback'>('idle');
  const [audioLevel, setAudioLevel] = useState(14);
  const [entering, setEntering] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    // Gentle simulated mic level pulse when mic preview is enabled
    if (!micOn) {
      setAudioLevel(8);
      return;
    }
    const id = window.setInterval(() => {
      setAudioLevel(20 + Math.round(Math.random() * 68));
    }, 220);
    return () => window.clearInterval(id);
  }, [micOn]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  if (!session || !catalog) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="font-display text-2xl font-bold text-slate-900">No active session found</h2>
        <button onClick={() => startNewSetup()} className="mt-5 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white">
          Start Setup
        </button>
      </div>
    );
  }

  const activePersona =
    catalog.personas.find((p) => p.id === session.config.personaId) ?? catalog.personas[0];
  const interviewType = catalog.interviewTypes.find((t) => t.id === session.config.interviewTypeId);

  const patchConfig = async (patch: { personaId?: string; tone?: InterviewerTone; language?: VoiceLanguage }) => {
    try {
      const { session: updated } = await api.updateSessionConfig(session.id, patch);
      setSession(updated);
    } catch {
      showToast('Could not update briefing preference.', 'error');
    }
  };

  const handleTestDevices = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicOn(true);
      setMediaStatus('fallback');
      showToast('Browser mic API unavailable — simulated voice mode ready!', 'info');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      streamRef.current = stream;
      setMicOn(true);
      setCamOn(true);
      setMediaStatus('ready');
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      showToast('Mic & camera look great! Ready to enter the room.', 'success');
    } catch {
      setMicOn(true);
      setCamOn(false);
      setMediaStatus('fallback');
      showToast('Mic/camera permission skipped — you can still use Voice Simulation or Text reply.', 'info');
    }
  };

  const handleToggleCam = () => {
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track) {
        track.enabled = !camOn;
      }
    }
    setCamOn((v) => !v);
  };

  const handleEnterRoom = async () => {
    stopSpeaking();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    setEntering(true);
    try {
      const { session: started } = await api.startInterview(session.id);
      setSession(started);
      navigate('room');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to start interview', 'error');
    } finally {
      setEntering(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 animate-fadeIn">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Pre-Interview Green Room
          </span>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Take a breath — check your setup before joining
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pick your AI interviewer persona, tone, and verify voice readiness.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800">
          <Lightbulb className="h-4 w-4 text-amber-500 fill-amber-400" />
          {session.hintCredits} Hint Credits Loaded
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Camera/Mic Preview + Session Summary */}
        <div className="lg:col-span-5 space-y-5">
          {/* Device Preview Card */}
          <div className="overflow-hidden rounded-3xl border border-slate-800 bg-studio-950 p-4 text-white shadow-xl">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-studio-900 flex items-center justify-center">
              {camOn && streamRef.current ? (
                <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover scale-x-[-1]" />
              ) : (
                <div className="text-center px-4">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300 font-display text-xl font-bold ring-1 ring-indigo-400/30">
                    YOU
                  </div>
                  <p className="mt-3 text-xs text-slate-400">
                    {mediaStatus === 'fallback'
                      ? 'Camera off • Voice simulation / text mode ready'
                      : 'Click "Test Mic & Camera" for a quick green-room check'}
                  </p>
                </div>
              )}

              <span className="absolute left-3 top-3 rounded-full bg-studio-950/75 px-2.5 py-1 text-[10px] font-semibold text-slate-200 backdrop-blur-sm">
                {mediaStatus === 'ready'
                  ? '● Live Devices Ready'
                  : mediaStatus === 'fallback'
                    ? '● Sample Voice Mode Ready'
                    : 'Green Room Preview'}
              </span>
            </div>

            {/* Mic Level Bar */}
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-studio-900 px-3 py-2">
              {micOn ? <Mic className="h-4 w-4 text-teal-400 shrink-0" /> : <MicOff className="h-4 w-4 text-slate-500 shrink-0" />}
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-studio-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-400 to-indigo-400 transition-all duration-200"
                  style={{ width: `${audioLevel}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-slate-400">{micOn ? 'Active' : 'Muted'}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                onClick={handleTestDevices}
                className="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
              >
                Test Mic & Camera
              </button>
              <button
                onClick={() => setMicOn((v) => !v)}
                className="rounded-xl bg-studio-800 p-2 text-slate-200 hover:bg-studio-700"
                title="Toggle Mic"
              >
                {micOn ? <Mic className="h-4 w-4 text-teal-400" /> : <MicOff className="h-4 w-4 text-rose-400" />}
              </button>
              <button
                onClick={handleToggleCam}
                className="rounded-xl bg-studio-800 p-2 text-slate-200 hover:bg-studio-700"
                title="Toggle Camera"
              >
                {camOn ? <Video className="h-4 w-4 text-teal-400" /> : <VideoOff className="h-4 w-4 text-slate-400" />}
              </button>
            </div>
          </div>

          {/* Session Brief Summary */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-card">
            <h2 className="font-display text-sm font-bold text-slate-900">Session Brief</h2>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Round Type</dt>
                <dd className="font-bold text-slate-900 text-right">{interviewType?.title ?? session.config.interviewTypeId}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Role</dt>
                <dd className="font-bold text-slate-900 text-right">{session.config.role}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Organization</dt>
                <dd className="font-bold text-slate-900 text-right truncate max-w-[210px]">{session.config.orgName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Task Prompt</dt>
                <dd className="font-semibold text-indigo-700 text-right">
                  {session.config.task.mode === 'generated' ? 'AI-Generated' : session.config.task.title}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Core Questions</dt>
                <dd className="inline-flex items-center gap-1 font-mono font-bold text-slate-900">
                  <Clock className="h-3 w-3 text-slate-400" /> {session.questions.length} (+ up to 2 adaptive)
                </dd>
              </div>
            </dl>
            <div className="mt-4 border-t border-slate-100 pt-3 flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              Browser STT: {isSttSupported() ? 'Supported' : 'Simulated fallback'} • TTS: {isTtsSupported() ? 'Supported' : 'Visual fallback'}
            </div>
          </div>
        </div>

        {/* Right: Persona, Tone, Language & Tips */}
        <div className="lg:col-span-7 space-y-5">
          {/* AI Persona Picker */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-base font-bold text-slate-900">Choose Your Virtual AI Interviewer</h2>
              <button
                onClick={() => speakText(activePersona.greetingTemplate, { lang: session.config.language })}
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
              >
                <Volume2 className="h-3.5 w-3.5" /> Preview Voice
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {catalog.personas.map((persona) => {
                const active = session.config.personaId === persona.id;
                return (
                  <button
                    key={persona.id}
                    onClick={() => patchConfig({ personaId: persona.id })}
                    className={`rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/15'
                        : 'border-slate-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <div
                      className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${persona.avatarGradient} font-display text-base font-bold text-white shadow-sm`}
                    >
                      {persona.avatarInitials}
                    </div>
                    <div className="font-display text-sm font-bold text-slate-900">{persona.name}</div>
                    <div className="text-[11px] font-medium text-indigo-600">{persona.title}</div>
                    <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{persona.styleTag}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-xs italic text-slate-600 border border-slate-100">
              “{activePersona.greetingTemplate}”
            </div>
          </div>

          {/* Tone & Language */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-card">
              <h3 className="font-display text-sm font-bold text-slate-900">Interviewer Style</h3>
              <div className="mt-3 space-y-2">
                {([
                  { id: 'friendly', label: 'Friendly Mentor', desc: 'Warm phrasing, encouraging transitions' },
                  { id: 'balanced', label: 'Balanced Panelist', desc: 'Realistic campus & startup tone' },
                  { id: 'challenging', label: 'Challenging Bar-Raiser', desc: 'Crisp probing on trade-offs & metrics' },
                ] as const).map((t) => {
                  const active = session.config.tone === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => patchConfig({ tone: t.id })}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition ${
                        active ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{t.label}</div>
                      <div className="text-[11px] text-slate-500">{t.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-card">
              <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Globe2 className="h-4 w-4 text-indigo-600" /> Voice Language
              </h3>
              <div className="mt-3 space-y-2">
                {([
                  { id: 'en-IN', label: 'English (India)', tag: 'Active • Web Speech' },
                  { id: 'hinglish', label: 'Hinglish Mix', tag: 'Planned • Sarvam AI' },
                  { id: 'hi-IN', label: 'Hindi (हिन्दी)', tag: 'Planned • Sarvam AI' },
                ] as const).map((lang) => {
                  const active = session.config.language === lang.id;
                  return (
                    <button
                      key={lang.id}
                      onClick={() => patchConfig({ language: lang.id })}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition ${
                        active ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{lang.label}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            lang.id === 'en-IN' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {lang.tag}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Tips */}
          <div className="rounded-3xl border border-teal-200/80 bg-teal-50/50 p-5">
            <h3 className="font-display text-sm font-bold text-teal-950 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-teal-600" /> Quick Tips for This Round
            </h3>
            <ul className="mt-2.5 grid gap-2 sm:grid-cols-2 text-xs text-teal-900">
              {[
                'Use numbers or timelines — it helps avoid generic answers.',
                'Spend 1–2 seconds structuring before you start speaking.',
                'Stuck? Use a Hint Credit instead of rushing an answer.',
                'Expect 1–2 adaptive follow-ups probing deeper specifics.',
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom CTA Bar */}
      <div className="mt-8 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
        <button
          onClick={() => navigate('warmup')}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Warm-up
        </button>

        <button
          onClick={handleEnterRoom}
          disabled={entering}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-3.5 text-sm font-bold text-white shadow-xl shadow-indigo-600/25 transition hover:brightness-110 active:scale-[0.98]"
        >
          {entering ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Joining Room…
            </>
          ) : (
            <>
              Enter Virtual Interview Room <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
