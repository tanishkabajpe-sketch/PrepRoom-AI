import { useBrowserDictation } from './useBrowserDictation';
import { ArrowRight, AudioLines, Check, CircleStop, Coins, Lightbulb, Clock3, Mic, MicOff, Pause, Play, RotateCcw, Send, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { Question, Report } from './model';
import { maxRecordingSeconds, useAnswerRecording } from './useAnswerRecording';
import { useInterviewAudio } from './useInterviewAudio';

function microphoneIssue(supported: boolean) {
  if (!window.isSecureContext) return 'Microphone access needs HTTPS or localhost.';
  const doc = document as Document & {
    permissionsPolicy?: { allowsFeature: (name: string) => boolean };
    featurePolicy?: { allowsFeature: (name: string) => boolean };
  };
  if ((doc.permissionsPolicy ?? doc.featurePolicy)?.allowsFeature('microphone') === false) {
    return 'This preview blocks microphone access. Open PrepRoom AI in its own browser tab.';
  }
  if (!supported) return 'Audio recording is unavailable in this browser. You can type your answer.';
  return '';
}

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

export function InterviewRoom({ question, index, total, retry, credits, language, sarvamConfigured, autoVoice, clock, setClockPaused, spend, next, end, busy }: {
  question: Question; index: number; total: number; retry: boolean; credits: number; language: string; sarvamConfigured?: boolean; autoVoice: RefObject<boolean>; clock: InterviewClock;
  setClockPaused: (paused: boolean) => void;
  spend: () => void; next: (answer: string, hintUsed: boolean) => void; end: () => void; busy: boolean;
}) {
  const [introducing, setIntroducing] = useState(!retry && index === 0);
  const introduction = language === 'hi-IN'
    ? 'नमस्ते, मैं माया हूँ, आपकी वर्चुअल इंटरव्यूअर। मैं आपसे कुछ सवाल पूछूँगी। सोचने के लिए समय लें। आप बोलकर या लिखकर जवाब दे सकते हैं।'
    : 'Hi, I’m Maya, your virtual interviewer. I’ll ask a few questions to help you practice. Take a moment to think before you answer. You can speak or type your responses.';
  const [answer, setAnswer] = useState('');
  const [hintUsed, setHintUsed] = useState(false);
  const receiveTranscript = (text: string) =>
    setAnswer(current => [current.trim(), text].filter(Boolean).join(' ').slice(0, 6000));
  const saaras = useAnswerRecording(language, receiveTranscript);
  const browserDictation = useBrowserDictation(language, receiveTranscript);
  const useBrowserMic = sarvamConfigured === false;
  const mic = useBrowserMic ? browserDictation : saaras;
  const recording = mic.status === 'recording';
  const micBusy = mic.status !== 'idle';
  const [autoPlay, setAutoPlay] = useState(autoVoice.current);
  const audio = useInterviewAudio(introducing ? introduction : question.text, language, autoVoice);
  const speaking = audio.status === 'playing';
  const loadingAudio = audio.status === 'loading';
  const [roomAction, setRoomAction] = useState<'pause' | 'end'>('pause');
  const roomDialog = useRef<HTMLDialogElement>(null);
  const questionTitle = useRef<HTMLHeadingElement>(null);
  const micIssue = microphoneIssue(mic.supported);

  useEffect(() => {
    questionTitle.current?.focus({ preventScroll: true });
  }, [introducing]);

  function beginInterview() {
    audio.stop();
    setIntroducing(false);
    setClockPaused(false);
  }

  function showRoomAction(action: 'pause' | 'end') {
    mic.cancel();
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
    if (recording) { mic.stop(); return; }
    if (micIssue || introducing || busy || micBusy) return;
    audio.stop();
    void mic.start();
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
      <p>{roomAction === 'pause' ? 'Your text draft and progress stay here. Any recording in progress is discarded.' : retry ? 'You’ll return to your most recent feedback.' : 'Your report will include the answers you’ve already submitted.'}</p>
      <div className="dialog-actions">
        <button className={`button ${roomAction === 'pause' ? 'primary' : 'secondary'}`} autoFocus onClick={() => roomDialog.current?.close()}><Play size={16} /> {roomAction === 'pause' ? 'Resume interview' : 'Keep practicing'}</button>
        {roomAction === 'end' && <button className="button danger" onClick={() => { roomDialog.current?.close(); end(); }}>Confirm end <ArrowRight size={16} /></button>}
      </div>
    </dialog>
    <div className="room-grid">
      <div className="video-panel">
        <div className="video-label"><span><AudioLines size={17} /> Virtual interviewer</span><span className="live"><i /> PRACTICE MODE</span></div>
        <div className={`video-image ${speaking ? 'speaking' : ''}`}>
          <img src="/maya-editorial.webp" alt="Maya, the virtual interviewer, seated at a desk" />
          <span className="mock-person"><i /> Maya <b>·</b> AI Interviewer</span>
          {recording && <span className="recording-status" role="status"><i /> Recording</span>}
          {speaking && <span className="speaking-status" role="status"><span className="speech-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span> Speaking</span>}
        </div>
        <div className="video-controls">
          <button className="button" onClick={() => speaking || loadingAudio ? audio.stop() : void audio.play()} disabled={micBusy || busy}>
            {speaking || loadingAudio ? <VolumeX size={17} /> : <Volume2 size={17} />}
            {speaking ? 'Stop audio' : loadingAudio ? 'Cancel audio' : audio.played ? introducing ? 'Replay introduction' : 'Replay question' : introducing ? 'Hear introduction' : 'Hear question'}
          </button>
          <button className="button audio-toggle" onClick={toggleAutoPlay} aria-pressed={autoPlay} disabled={micBusy || busy}>Auto-play</button>
          <button className={'button mic-button ' + (recording ? 'recording' : '')} onClick={toggleMic} disabled={introducing || Boolean(micIssue) || busy || (micBusy && !recording)} aria-pressed={recording}>
            {recording ? <MicOff size={17} /> : <Mic size={17} />} {recording ? 'Stop microphone' : 'Use microphone'}
          </button>
          {micBusy && <button className="button secondary" onClick={mic.cancel}>Cancel voice answer</button>}
        </div>
        {!introducing && !micIssue && <p className="video-status">{useBrowserMic ? 'Sample mode uses browser dictation. Your browser may send audio to its speech service.' : `Audio is sent to Sarvam for transcription when you stop or reach ${maxRecordingSeconds} seconds. PrepRoom AI does not save recordings.`}</p>}
        {mic.status === 'permission' && <p className="video-status" role="status">Waiting for microphone permission…</p>}
        {mic.status === 'transcribing' && <p className="video-status" role="status">Transcribing your answer…</p>}
        {mic.message && <p className="video-status" role="status">{mic.message}</p>}
        {loadingAudio && <p className="video-status" role="status">Preparing audio…</p>}
        {audio.message && <p className="video-status" role="status">{audio.message}</p>}
        {audio.useDeviceVoice && !speaking && !loadingAudio && <button className="text-button device-voice" type="button" onClick={audio.useDeviceVoice} disabled={micBusy || busy}>Use device voice</button>}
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
        <form onSubmit={event => { event.preventDefault(); if (answer.trim() && !micBusy && !busy) { audio.stop(); next(answer.trim(), hintUsed); } }}>
          <label className="answer-label">Your answer<textarea rows={5} maxLength={6000} placeholder="Speak with the microphone or type your answer here…" value={answer} readOnly={micBusy || busy} onChange={event => setAnswer(event.target.value)} /></label>
          <button className="button primary" disabled={!answer.trim() || micBusy || busy}>{busy ? 'Submitting…' : retry || index === total - 1 ? 'View feedback' : 'Submit answer'} <Send size={16} /></button>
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
