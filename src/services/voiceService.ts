/**
 * Voice Adapter Service (Sarvam AI Ready)
 *
 * Uses Browser Web Speech API (`speechSynthesis` for TTS and `SpeechRecognition` for STT)
 * when available, with a smooth simulated fallback so every device/browser can test the
 * voice-based interview experience immediately.
 *
 * Future swap-in: route `speakText()` -> Sarvam Bulbul TTS and live audio -> Sarvam Saarika STT.
 */

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSttSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as SpeechWindow;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function stopSpeaking(): void {
  if (isTtsSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  opts?: {
    lang?: string;
    rate?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): () => void {
  let cancelled = false;
  let fallbackTimer: number | null = null;

  if (!isTtsSupported()) {
    opts?.onStart?.();
    const estMs = Math.min(7000, Math.max(2200, text.length * 42));
    fallbackTimer = window.setTimeout(() => {
      if (!cancelled) opts?.onEnd?.();
    }, estMs);
    return () => {
      cancelled = true;
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
    };
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = opts?.lang === 'hi-IN' ? 'hi-IN' : 'en-IN';
    utterance.rate = opts?.rate ?? 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase().includes('en-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => {
      if (!cancelled) opts?.onStart?.();
    };
    utterance.onend = () => {
      if (!cancelled) opts?.onEnd?.();
    };
    utterance.onerror = () => {
      if (!cancelled) opts?.onEnd?.();
    };

    opts?.onStart?.();
    window.speechSynthesis.speak(utterance);

    return () => {
      cancelled = true;
      window.speechSynthesis.cancel();
    };
  } catch {
    opts?.onEnd?.();
    return () => {
      cancelled = true;
    };
  }
}

export function createSpeechRecognizer(
  lang: string,
  callbacks: {
    onTranscript: (finalText: string, interimText: string) => void;
    onError: (msg: string) => void;
    onEnd: () => void;
  }
): SpeechRecognitionLike | null {
  if (!isSttSupported()) return null;
  const w = window as SpeechWindow;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.lang = lang === 'hi-IN' ? 'hi-IN' : 'en-IN';
  rec.continuous = true;
  rec.interimResults = true;

  let accumulatedFinal = '';
  rec.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const chunk = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        accumulatedFinal += `${chunk} `;
      } else {
        interim += chunk;
      }
    }
    callbacks.onTranscript(accumulatedFinal.trim(), interim.trim());
  };

  rec.onerror = (event) => {
    callbacks.onError(event.error || 'Voice recognition error');
  };

  rec.onend = () => {
    callbacks.onEnd();
  };

  return rec;
}

export function buildSimulatedVoiceAnswer(topic: string, role: string, orgName: string): string {
  const cleanOrg = orgName.split('(')[0].trim() || 'the team';
  const t = topic.toLowerCase();

  if (t.includes('follow-up') || t.includes('metric') || t.includes('trade-off')) {
    return `Concretely, we tracked response latency before and after optimizing our query and adding caching — p95 dropped from 1.9 seconds to 420 ms across 350 test users, which cut timeout errors by over 80%. The trade-off was slight cache staleness for 30 seconds, which we handled by invalidating keys on writes.`;
  }

  if (t.includes('conflict') || t.includes('team') || t.includes('commitment')) {
    return `During our college hackathon sprint, a teammate fell behind on the API integration two days before judging. First I checked in 1-on-1 without blaming them and learned they had an unexpected exam clash. We re-scoped the endpoint together, paired for two hours, and shipped on time — winning Best UI among 40 teams.`;
  }

  if (t.includes('club') || t.includes('crisis') || t.includes('motivation')) {
    return `I've attended ${cleanOrg}'s past sessions and saw how helpful hands-on mentorship is for first-years. If selected as ${role}, I would run a bite-sized 3-week build sprint with clear milestones, keep a backup speaker list from alumni early, and measure success by project completion rate rather than just sign-ups.`;
  }

  return `For my recent project related to ${role} at ${cleanOrg}, I started by clarifying the core user flow and constraints. First, I designed a clean modular architecture with TypeScript and REST APIs; then I hit a performance bottleneck under concurrent requests. I profiled the slow endpoint, added indexing and caching, and reduced load time from 1.8s to 460ms while improving test coverage.`;
}
