import { ArrowRight, AudioLines, Check, CircleStop, Coins, Lightbulb, Clock3, Mic, MicOff, Pause, Play, RotateCcw, Send, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { Question, Report } from './model';
import { useInterviewAudio } from './useInterviewAudio';

type RecognitionEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type SpeechRecognizer = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onaudiostart: (() => void) | null;
  onaudioend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => SpeechRecognizer; webkitSpeechRecognition?: new () => SpeechRecognizer };

function microphoneIssue(supported: boolean) {
  if (!window.isSecureContext) return 'Microphone access needs HTTPS or localhost.';
  const doc = document as Document & {
    permissionsPolicy?: { allowsFeature: (name: string) => boolean };
    featurePolicy?: { allowsFeature: (name: string) => boolean };
  };
  if ((doc.permissionsPolicy ?? doc.featurePolicy)?.allowsFeature('microphone') === false) {
    return 'This preview blocks microphone access. Open PrepRoom AI in its own browser tab.';
  }
  if (!supported) return 'Speech recognition is unavailable in this browser. Try Chrome or Edge, or type your answer.';
  return '';
}

const microphoneErrors: Record<string, string> = {
  'not-allowed': 'Microphone permission was denied. Allow it in your browser’s site settings, then try again.',
  'service-not-allowed': 'The browser’s speech service is blocked. Try Chrome or Edge in its own tab, or type your answer.',
  'audio-capture': 'No working microphone was found. Check your input device and Windows microphone settings.',
  'no-speech': 'No speech was detected. Try again and speak after the recording indicator appears.',
  network: 'The browser’s speech service could not connect. Try again or type your answer.',
};

export type InterviewClock = { startedAt: number | null; elapsed: number };

function InterviewTimer({ clock }: { clock: InterviewClock }) {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (clock.startedAt === null) return;
    const update = () => setNow(performance.now());
    update();
    const ticker = window.setInterval(update, 250);
    return () => window.clearInterval(ticker);
  }, [clock.startedAt]);

  const seconds = Math.floor((clock.elapsed + (clock.startedAt === null ? 0 : Math.max(0, now - clock.startedAt))) / 1000);
  const display = [Math.floor(seconds / 60), seconds % 60].map(part => String(part).padStart(2, '0')).join(':');
  return <span className="room-timer"><Clock3 size={16} /><span>Elapsed</span><span role="timer" aria-label="Interview elapsed time">{display}</span></span>;
}

export function InterviewRoom({ question, index, total, retry, credits, language, autoVoice, clock, setClockPaused, spend, next, end, busy }: {
  question: Question; index: number; total: number; retry: boolean; credits: number; language: string; autoVoice: RefObject<boolean>; clock: InterviewClock;
  setClockPaused: (paused: boolean) => void;
  spend: () => void; next: (answer: string, hintUsed: boolean) => void; end: () => void; busy: boolean;
}) {
  const [introducing, setIntroducing] = useState(!retry && index === 0);
  const introduction = language === 'hi-IN'
    ? 'नमस्ते, मैं माया हूँ, आपकी वर्चुअल इंटरव्यूअर। मैं आपसे कुछ सवाल पूछूँगी। सोचने के लिए समय लें। आप बोलकर या लिखकर जवाब दे सकते हैं।'
    : 'Hi, I’m Maya, your virtual interviewer. I’ll ask a few questions to help you practice. Take a moment to think before you answer. You can speak or type your responses.';
  const [answer, setAnswer] = useState('');
  const [hintUsed, setHintUsed] = useState(false);
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [autoPlay, setAutoPlay] = useState(autoVoice.current);
  const audio = useInterviewAudio(introducing ? introduction : question.text, language, autoVoice);
  const speaking = audio.status === 'playing';
  const loadingAudio = audio.status === 'loading';
  const [voiceMessage, setVoiceMessage] = useState('');
  const [roomAction, setRoomAction] = useState<'pause' | 'end'>('pause');
  const roomDialog = useRef<HTMLDialogElement>(null);
  const recognition = useRef<SpeechRecognizer | null>(null);
  const questionTitle = useRef<HTMLHeadingElement>(null);
  const browser = window as SpeechWindow;
  const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const micIssue = microphoneIssue(Boolean(Recognizer));

  useEffect(() => {
    return () => {
      const active = recognition.current;
      if (active) {
        active.onresult = active.onerror = active.onend = active.onaudiostart = active.onaudioend = null;
        active.abort();
      }

    };
  }, []);

  useEffect(() => {
    questionTitle.current?.focus({ preventScroll: true });
  }, [introducing]);

  function beginInterview() {
    audio.stop();
    setVoiceMessage('');
    setIntroducing(false);
    setClockPaused(false);
  }

  function showRoomAction(action: 'pause' | 'end') {
    const active = recognition.current;
    if (active) {
      active.onresult = active.onerror = active.onend = active.onaudiostart = active.onaudioend = null;
      active.abort();
      recognition.current = null;
      setListening(false);
      setRecording(false);
    }
    audio.stop();
    setRoomAction(action);
    setClockPaused(true);
    roomDialog.current?.showModal();
  }

  function toggleAutoPlay() {
    autoVoice.current = !autoVoice.current;
    setAutoPlay(autoVoice.current);
    if (!autoVoice.current) audio.stop();
    else if (!speaking && !loadingAudio) void audio.play();
  }

  function toggleMic() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    if (!Recognizer || micIssue || introducing || busy) return;
    audio.stop();
    setVoiceMessage('');
    try {
      const instance = new Recognizer();
      instance.lang = language;
      instance.continuous = true;
      instance.interimResults = false;
      const existing = answer.trim();
      instance.onresult = event => {
        const transcript = Array.from(event.results, result => result[0].transcript.trim()).join(' ');
        setAnswer([existing, transcript].filter(Boolean).join(' ').slice(0, 6000));
      };
      instance.onaudiostart = () => setRecording(true);
      instance.onaudioend = () => setRecording(false);
      instance.onend = () => { recognition.current = null; setListening(false); setRecording(false); };
      instance.onerror = event => {
        instance.onresult = instance.onerror = instance.onend = instance.onaudiostart = instance.onaudioend = null;
        recognition.current = null;
        setListening(false);
        setRecording(false);
        instance.abort();
        setVoiceMessage(microphoneErrors[event.error] ?? 'Speech recognition could not finish. Try again or type your answer.');
      };
      recognition.current = instance;
      setListening(true);
      instance.start();
    } catch {
      recognition.current = null;
      setListening(false);
      setRecording(false);
      setVoiceMessage('The microphone could not start. You can type your answer below.');
    }
  }

  return <section className="room">
    <header className="room-heading">
      <div><span className="eyebrow">{retry ? 'QUESTION RETRY' : 'MOCK INTERVIEW'}</span><h1>Interview room</h1></div>
      <div className="room-actions">
        <InterviewTimer clock={clock} />
        <span className="credit" role="status"><Coins size={17} /> {credits} {credits === 1 ? 'hint coin' : 'hint coins'}</span>
        <button className="button secondary" onClick={() => showRoomAction('pause')} disabled={busy}><Pause size={16} /> Pause</button>
        <button className="button danger" onClick={() => showRoomAction('end')} disabled={busy}><CircleStop size={16} /> {retry ? 'End retry' : 'End interview'}</button>
      </div>
    </header>
    <dialog ref={roomDialog} className="room-dialog" onClose={() => { if (!introducing) setClockPaused(false); }} aria-labelledby="room-dialog-title">
      <span className="icon-tile purple">{roomAction === 'pause' ? <Pause size={22} /> : <CircleStop size={22} />}</span>
      <h2 id="room-dialog-title">{roomAction === 'pause' ? 'Interview paused' : retry ? 'End this retry?' : 'End this interview?'}</h2>
      <p>{roomAction === 'pause' ? 'Your draft and progress are saved for when you resume.' : retry ? 'You’ll return to your most recent feedback.' : 'Your report will include the answers you’ve already submitted.'}</p>
      <div className="dialog-actions">
        <button className={`button ${roomAction === 'pause' ? 'primary' : 'secondary'}`} autoFocus onClick={() => roomDialog.current?.close()}><Play size={16} /> {roomAction === 'pause' ? 'Resume interview' : 'Keep practicing'}</button>
        {roomAction === 'end' && <button className="button danger" onClick={() => { roomDialog.current?.close(); end(); }}>Confirm end <ArrowRight size={16} /></button>}
      </div>
    </dialog>
    <div className="room-grid">
      <div className="video-panel">
        <div className="video-label"><span><AudioLines size={17} /> Virtual interviewer</span><span className="live"><i /> PRACTICE MODE</span></div>
        <div className={`video-image ${speaking ? 'speaking' : ''}`}>
          <img src="/maya-illustrated.webp" alt="Maya, the virtual interviewer, seated at a desk" />
          <span className="mock-person"><i /> Maya <b>·</b> AI Interviewer</span>
          {recording && <span className="recording-status" role="status"><i /> Recording</span>}
          {speaking && <span className="speaking-status" role="status"><span className="speech-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span> Speaking</span>}
        </div>
        <div className="video-controls">
          <button className="button" onClick={() => speaking || loadingAudio ? audio.stop() : void audio.play()} disabled={listening || busy}>
            {speaking || loadingAudio ? <VolumeX size={17} /> : <Volume2 size={17} />}
            {speaking ? 'Stop audio' : loadingAudio ? 'Cancel audio' : audio.played ? introducing ? 'Replay introduction' : 'Replay question' : introducing ? 'Hear introduction' : 'Hear question'}
          </button>
          <button className="button audio-toggle" onClick={toggleAutoPlay} aria-pressed={autoPlay} disabled={listening || busy}>Auto-play</button>
          <button className={'button mic-button ' + (listening ? 'recording' : '')} onClick={toggleMic} disabled={introducing || Boolean(micIssue) || busy} aria-pressed={listening}>{listening ? <MicOff size={17} /> : <Mic size={17} />} {listening ? 'Stop microphone' : 'Use microphone'}</button>
        </div>
        {listening && <p className="video-status" role="status">{recording ? 'Stop the microphone before submitting your answer.' : 'Waiting for microphone audio…'}</p>}
        {loadingAudio && <p className="video-status" role="status">Preparing audio…</p>}
        {audio.message && <p className="video-status" role="status">{audio.message}</p>}
        {audio.useDeviceVoice && !speaking && !loadingAudio && <button className="text-button device-voice" type="button" onClick={audio.useDeviceVoice} disabled={listening || busy}>Use device voice</button>}
        {voiceMessage && <p className="video-status" role="status">{voiceMessage}</p>}
        {!introducing && micIssue && <p className="video-status">{micIssue} {window.self !== window.top && <a href={window.location.href} target="_blank" rel="noreferrer">Open in a new tab</a>}</p>}
        {!introducing && !micIssue && window.self !== window.top && <p className="video-status">If microphone access is blocked here, <a href={window.location.href} target="_blank" rel="noreferrer">open in a new tab</a>.</p>}
      </div>
      <div className="room-answer">
        {introducing ? <>
          <span className="eyebrow">INTRODUCTION</span>
          <h2 ref={questionTitle} tabIndex={-1}>Meet Maya</h2>
          <p className="room-introduction" lang={language}>{introduction}</p>
          <button className="button primary" onClick={beginInterview}>Start interview <ArrowRight size={17} /></button>
        </> : <>
        <div className="room-question-progress">
          <span className="eyebrow">{`Question ${index + 1} of ${total}`}</span>
          <progress value={index + 1} max={total} aria-label="Question progress" />
        </div>
        <h2 ref={questionTitle} tabIndex={-1}>{question.text}</h2>
        {question.context && <details className="task-context"><summary>View interview task</summary><p>{question.context}</p></details>}
        {hintUsed
          ? <div className="hint-tip" role="status"><Lightbulb size={19} /><span>{question.hint}</span></div>
          : <div className="hint-row"><button className="text-button" disabled={credits < 1 || busy} onClick={() => { spend(); setHintUsed(true); }}><Lightbulb size={17} /> Use Hint</button>{credits < 1 && <span>No hint coins left</span>}</div>}
        <form onSubmit={event => { event.preventDefault(); if (answer.trim() && !listening && !busy) { audio.stop(); next(answer.trim(), hintUsed); } }}>
          <label className="answer-label">Your answer<textarea rows={5} maxLength={6000} placeholder="Speak with the microphone or type your answer here…" value={answer} readOnly={listening || busy} onChange={event => setAnswer(event.target.value)} /></label>
          <button className="button primary" disabled={!answer.trim() || listening || busy}>{busy ? 'Submitting…' : retry || index === total - 1 ? 'View feedback' : 'Submit answer'} <Send size={16} /></button>
        </form>
        </>}
      </div>
    </div>
  </section>;
}

export function Feedback({ report, retry, start }: { report: Report | null; retry: (index: number) => void; start: () => void }) {
  const lowest = report ? Math.min(...report.entries.map(entry => entry.score)) : 0;

  return <section className="report">
    <header className="room-heading"><div><span className="eyebrow">SESSION COMPLETE</span><h1>Your feedback report</h1><p>See what worked and give your toughest question another try.</p></div><button className="button secondary" onClick={start}><RotateCcw size={16} /> New practice</button></header>
    {report ? <>
      <div className="score-card">
        <div className="score-overview">
          <div className="score-ring" style={{ '--score': report.score + '%' } as CSSProperties}><div><strong>{report.score}</strong><span>/ 100</span></div></div>
          <div><h2>Overall practice score</h2><p>Sample scoring based on answer structure, specificity, and length.</p></div>
        </div>
        <div className="metrics">{report.metrics.map(metric => <div key={metric.label}><div><strong>{metric.label}</strong><span>{metric.score}/100</span></div><progress max={100} value={metric.score} aria-label={metric.label} /></div>)}</div>
      </div>
      <h2 className="review-title">Question-by-question review</h2>
      <div className="review-list">{report.entries.map((entry, index) =>
        <article className="review-item" key={entry.question.id}>
          <div className="review-top"><span className="eyebrow">Question {index + 1} · {entry.score}/100</span>{entry.score === lowest && <span className="priority">Suggested retry</span>}</div>
          <h3>{entry.question.text}</h3>
          <div className="review-notes">
            <div><strong><Check size={17} /> Strength</strong><p>{entry.strength}</p></div>
            <div><strong><Lightbulb size={17} /> Try next time</strong><p>{entry.improvement}</p></div>
          </div>
          <details className="task-context"><summary>Your answer{entry.hintUsed ? ' · hint used' : ''}</summary><p>{entry.answer}</p></details>
          <button className="button secondary" onClick={() => retry(index)}><RotateCcw size={15} /> Retry question</button>
        </article>,
      )}</div>
    </> : <div className="flow-card">
      <h2>No submitted answers</h2><p className="assignment-note">Submit at least one answer in your next practice to get feedback.</p>
    </div>}
  </section>;
}
