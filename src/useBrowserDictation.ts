import { useEffect, useRef, useState } from 'react';

type Dictation = {
  lang: string;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

export function useBrowserDictation(language: string, receive: (text: string) => void) {
  const browser = window as Window & { SpeechRecognition?: new () => Dictation; webkitSpeechRecognition?: new () => Dictation };
  const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const active = useRef<Dictation | null>(null);
  const [status, setStatus] = useState<'idle' | 'permission' | 'recording' | 'transcribing'>('idle');
  const [message, setMessage] = useState('');
  useEffect(() => () => {
    const recording = active.current;
    active.current = null;
    recording?.abort();
  }, []);

  function cancel() {
    const recording = active.current;
    active.current = null;
    recording?.abort();
    setStatus('idle');
    setMessage('');
  }

  function start() {
    if (!Recognition || active.current) return;
    const recording = new Recognition();
    active.current = recording;
    let text = '';
    recording.lang = language;
    recording.continuous = true;
    recording.onstart = () => { if (active.current === recording) setStatus('recording'); };
    recording.onresult = event => {
      text = Array.from(event.results, result => result[0].transcript).join(' ').trim();
    };
    recording.onend = () => {
      if (active.current !== recording) return;
      active.current = null;
      setStatus('idle');
      if (text) receive(text);
      setMessage(text ? 'Transcript added. Review or edit it before submitting.' : 'No speech was recognized. Try again or type your answer.');
    };
    recording.onerror = event => {
      if (active.current !== recording) return;
      cancel();
      setMessage(event.error === 'not-allowed' ? 'Microphone permission was denied. Allow it in the browser site settings.'
        : 'Browser dictation failed. Try Chrome or Edge, or type your answer.');
    };
    setStatus('permission');
    setMessage('');
    try { recording.start(); }
    catch { cancel(); setMessage('Browser dictation could not start. You can type your answer.'); }
  }

  function stop() {
    active.current?.stop();
    setStatus('transcribing');
  }

  return { supported: Boolean(Recognition), status, message, start, stop, cancel };
}
