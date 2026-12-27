import { AudioLines, Check, Lightbulb, Mic, MicOff, RotateCcw, Send, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Question, Report } from './model';

type RecognitionEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type SpeechRecognizer = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechWindow = Window & { SpeechRecognition?: new () => SpeechRecognizer; webkitSpeechRecognition?: new () => SpeechRecognizer };

export function InterviewRoom({ question, index, retry, credits, language, spend, next, busy }: {
  question: Question; index: number; retry: boolean; credits: number; language: string;
  spend: () => void; next: (answer: string, hintUsed: boolean) => void; busy: boolean;
}) {
  const [answer, setAnswer] = useState('');
  const [hintUsed, setHintUsed] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');
  const recognition = useRef<SpeechRecognizer | null>(null);
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const questionTitle = useRef<HTMLHeadingElement>(null);
  const browser = window as SpeechWindow;
  const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  useEffect(() => {
    questionTitle.current?.focus();
    return () => {
      const active = recognition.current;
      if (active) {
        active.onresult = active.onerror = active.onend = null;
        active.abort();
      }
      if (speech.current) {
        speech.current.onend = speech.current.onerror = null;
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function readQuestion() {
    if (!canSpeak || listening) return;
    setVoiceMessage('');
    if (speaking) {
      window.speechSynthesis.cancel();
      speech.current = null;
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(question.text + (question.context ? (language === 'hi-IN' ? ' आपका कार्य है: ' : ' Your task is: ') + question.context : ''));
    utterance.lang = language;
    utterance.rate = 0.94;
    utterance.onend = () => { speech.current = null; setSpeaking(false); };
    utterance.onerror = event => {
      speech.current = null;
      setSpeaking(false);
      if (event.error !== 'canceled' && event.error !== 'interrupted') setVoiceMessage('Audio playback is unavailable. You can read the question below.');
    };
    speech.current = utterance;
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function toggleMic() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    if (!Recognizer || speaking || busy) return;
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
      instance.onend = () => { recognition.current = null; setListening(false); };
      instance.onerror = event => {
        setVoiceMessage(event.error === 'not-allowed'
          ? 'Microphone access was denied. Allow access in your browser or type your answer below.'
          : 'Speech recognition could not finish. Try again or type your answer below.');
      };
      instance.start();
      recognition.current = instance;
      setListening(true);
    } catch {
      setVoiceMessage('The microphone could not start. You can type your answer below.');
    }
  }

  return <section className="room">
    <header className="room-heading"><div><span className="eyebrow">{retry ? 'QUESTION RETRY' : 'MOCK INTERVIEW'}</span><h1>Interview room</h1></div><span className="credit"><Lightbulb size={16} /> {credits} {credits === 1 ? 'credit' : 'credits'}</span></header>
    <div className="room-grid">
      <div className="video-panel">
        <div className="video-label"><span><AudioLines size={17} /> Virtual interviewer</span><span className="live"><i /> PRACTICE MODE</span></div>
        <div className="video-image"><img src="/coach.webp" alt="Maya, the sample virtual interviewer" /><span className="mock-person"><i /> Maya <b>·</b> AI Interviewer</span></div>
        <div className="video-controls">
          <button className="button" onClick={readQuestion} disabled={!canSpeak || listening}><Volume2 size={17} /> {speaking ? 'Stop audio' : 'Hear question'}</button>
          <button className={'button mic-button ' + (listening ? 'recording' : '')} onClick={toggleMic} disabled={!Recognizer || speaking || busy} aria-pressed={listening}>{listening ? <MicOff size={17} /> : <Mic size={17} />} {listening ? 'Stop listening' : 'Use microphone'}</button>
        </div>
        {listening && <p className="video-status" role="status">Listening… stop the microphone before submitting.</p>}
        {voiceMessage && <p className="video-status" role="status">{voiceMessage}</p>}
        {!Recognizer && <p className="video-status">Speech recognition is unavailable in this browser. You can type your answer.</p>}
      </div>
      <div className="room-answer">
        <span className="eyebrow">{retry ? 'TRY A NEW ANSWER' : `QUESTION ${index + 1} OF 3`}</span>
        <h2 ref={questionTitle} tabIndex={-1}>{question.text}</h2>
        {question.context && <details className="task-context"><summary>View interview task</summary><p>{question.context}</p></details>}
        {hintUsed
          ? <div className="hint-tip" role="status"><Lightbulb size={19} /><span>{question.hint}</span></div>
          : <div className="hint-row"><button className="text-button" disabled={credits < 1 || busy} onClick={() => { spend(); setHintUsed(true); }}><Lightbulb size={17} /> Use a hint</button>{credits < 1 && <span>No credits left</span>}</div>}
        <form onSubmit={event => { event.preventDefault(); if (answer.trim() && !listening && !busy) next(answer.trim(), hintUsed); }}>
          <label className="answer-label">Your answer<textarea rows={5} maxLength={6000} placeholder="Speak with the microphone or type your answer here…" value={answer} readOnly={listening || busy} onChange={event => setAnswer(event.target.value)} /></label>
          <button className="button primary" disabled={!answer.trim() || listening || busy}>{busy ? 'Submitting…' : retry || index === 2 ? 'View feedback' : 'Submit answer'} <Send size={16} /></button>
        </form>
      </div>
    </div>
  </section>;
}

export function Feedback({ report, retry, start }: { report: Report; retry: (index: number) => void; start: () => void }) {
  const lowest = Math.min(...report.entries.map(entry => entry.score));
  return <section className="report">
    <header className="room-heading"><div><span className="eyebrow">SESSION COMPLETE</span><h1>Your feedback report</h1><p>See what worked and give your toughest question another try.</p></div><button className="button secondary" onClick={start}><RotateCcw size={16} /> New practice</button></header>
    <div className="score-card">
      <div className="score-overview"><div className="score-ring"><strong>{report.score}</strong><span>/ 100</span></div><div><h2>Overall practice score</h2><p>Sample scoring based on answer structure, specificity, and length.</p></div></div>
      <div className="metrics">{report.metrics.map(metric => <div key={metric.label}><div><strong>{metric.label}</strong><span>{metric.score}/100</span></div><progress max={100} value={metric.score} aria-label={metric.label} /></div>)}</div>
    </div>
    <h2 className="review-title">Question-by-question review</h2>
    <div className="review-list">{report.entries.map((entry, index) =>
      <article className="review-item" key={entry.question.id}>
        <div className="review-top"><span className="eyebrow">QUESTION {index + 1} · {entry.score}/100</span>{entry.score === lowest && <span className="priority">Suggested retry</span>}</div>
        <h3>{entry.question.text}</h3>
        <div className="review-notes"><p><Check size={17} /><span>{entry.strength}</span></p><p><Lightbulb size={17} /><span>{entry.improvement}</span></p></div>
        <details className="task-context"><summary>Your answer{entry.hintUsed ? ' · hint used' : ''}</summary><p>{entry.answer}</p></details>
        <button className="button secondary" onClick={() => retry(index)}><RotateCcw size={15} /> Retry question</button>
      </article>,
    )}</div>
  </section>;
}
