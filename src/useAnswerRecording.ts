import { useEffect, useRef, useState } from 'react';
import { readApiResponse } from './model';

// The REST API accepts up to 30 seconds. Leave a margin for recorder finalization.
export const maxRecordingSeconds = 29;
const formats = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];
type Recording = {
  controller: AbortController;
  stream?: MediaStream;
  recorder?: MediaRecorder;
  timeout?: number;
  sendOnStop?: boolean;
};

function release(recording: Recording) {
  window.clearTimeout(recording.timeout);
  recording.stream?.getTracks().forEach(track => track.stop());
}

export function useAnswerRecording(language: string, receiveTranscript: (text: string) => void) {
  const current = useRef<Recording | null>(null);
  const [status, setStatus] = useState<'idle' | 'permission' | 'recording' | 'transcribing'>('idle');
  const [message, setMessage] = useState('');
  const format = typeof MediaRecorder !== 'undefined' && formats.find(type => MediaRecorder.isTypeSupported(type));

  useEffect(() => () => {
    const item = current.current;
    item?.controller.abort();
    if (item) release(item);
  }, []);

  function cancel() {
    const item = current.current;
    current.current = null;
    if (item) {
      item.controller.abort();
      release(item);
    }
    setStatus('idle');
    setMessage('');
  }

  function stop() {
    const item = current.current;
    if (item?.recorder?.state === 'recording') {
      item.sendOnStop = true;
      item.recorder.stop();
      setStatus('transcribing');
    }
  }

  async function start() {
    if (!format || current.current) return;
    const item: Recording = { controller: new AbortController() };
    current.current = item;
    const { signal } = item.controller;
    setStatus('permission');
    setMessage('');
    const finish = (notice: string) => {
      release(item);
      if (current.current !== item || signal.aborted) return;
      current.current = null;
      setStatus('idle');
      setMessage(notice);
    };

    try {
      item.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (signal.aborted) { release(item); return; }
      const recorder = new MediaRecorder(item.stream, { mimeType: format });
      item.recorder = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = event => { if (!signal.aborted && event.data.size) chunks.push(event.data); };
      recorder.onerror = () => {
        finish('Recording failed. Try again or type your answer.');
        item.controller.abort();
      };
      recorder.onstop = async () => {
        release(item);
        if (signal.aborted || current.current !== item) return;
        if (!item.sendOnStop) { finish('Recording stopped unexpectedly. Try again or type your answer.'); return; }
        setStatus('transcribing');
        const type = recorder.mimeType.split(';')[0] || format.split(';')[0];
        const blob = new Blob(chunks, { type });
        chunks.length = 0;
        if (!blob.size) { finish('No audio was captured. Try again or type your answer.'); return; }
        try {
          const response = await fetch('/api/interview/transcribe?language=' + (language === 'hi-IN' ? 'hi-IN' : 'en-IN'), {
            method: 'POST', headers: { 'Content-Type': type }, body: blob, signal,
          });
          const data = await readApiResponse<{ transcript: string }>(response);
          if (signal.aborted || current.current !== item) return;
          receiveTranscript(data.transcript);
          finish('Transcript added. Review or edit it before submitting.');
        } catch (error) {
          if (!signal.aborted) finish((error instanceof Error ? error.message : 'Transcription failed.') + ' You can type your answer.');
        }
      };
      recorder.start();
      setStatus('recording');
      item.timeout = window.setTimeout(stop, maxRecordingSeconds * 1000);
    } catch (error) {
      if (signal.aborted) return;
      const forbidden = error instanceof DOMException && ['NotAllowedError', 'SecurityError'].includes(error.name);
      finish(forbidden
        ? 'Microphone access was denied. Check the site’s microphone permission or type your answer.'
        : 'The microphone could not start. Check your input device or type your answer.');
    }
  }

  return { supported: Boolean(format && navigator.mediaDevices?.getUserMedia), status, message, start, stop, cancel };
}
