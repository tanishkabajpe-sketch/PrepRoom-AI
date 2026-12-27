import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { readApiResponse } from './model';

type AudioState = 'idle' | 'loading' | 'playing' | 'ready';

export function useInterviewAudio(text: string, language: string, autoVoice: RefObject<boolean>) {
  const [status, setStatus] = useState<AudioState>('idle');
  const [message, setMessage] = useState('');
  const [played, setPlayed] = useState(false);
  const [offerDeviceVoice, setOfferDeviceVoice] = useState(false);
  const clip = useRef<{ url: string; player: HTMLAudioElement } | null>(null);
  const attempt = useRef<AbortController | null>(null);
  const deviceSpeech = useRef<SpeechSynthesisUtterance | null>(null);
  const canUseDevice = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  const stopPlayback = useCallback(() => {
    attempt.current?.abort();
    attempt.current = null;
    const player = clip.current?.player;
    if (player) {
      player.onplaying = player.onended = player.onerror = null;
      player.pause();
    }
    if (deviceSpeech.current) {
      deviceSpeech.current.onend = deviceSpeech.current.onerror = null;
      window.speechSynthesis.cancel();
      deviceSpeech.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    stopPlayback();
    setStatus(clip.current ? 'ready' : 'idle');
  }, [stopPlayback]);

  const play = useCallback(async () => {
    stopPlayback();
    const controller = new AbortController();
    attempt.current = controller;
    const { signal } = controller;
    setStatus('loading');
    setMessage('');
    setOfferDeviceVoice(false);

    try {
      if (!clip.current) {
        const response = await fetch('/api/interview/speech', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: language === 'hi-IN' ? 'hi-IN' : 'en-IN' }),
          signal,
        });
        if (!response.ok) await readApiResponse(response);
        if (!response.headers.get('Content-Type')?.startsWith('audio/')) throw new Error('The server did not return playable audio.');
        const blob = await response.blob();
        signal.throwIfAborted();
        const url = URL.createObjectURL(blob);
        clip.current = { url, player: new Audio(url) };
      }

      const player = clip.current.player;
      player.onplaying = () => {
        if (signal.aborted || player.paused) return;
        setStatus('playing');
        setPlayed(true);
      };
      player.onended = () => { if (!signal.aborted) setStatus('ready'); };
      player.onerror = () => {
        if (signal.aborted) return;
        if (clip.current?.player === player) {
          URL.revokeObjectURL(clip.current.url);
          clip.current = null;
        }
        setStatus('idle');
        setOfferDeviceVoice(true);
        setMessage('The audio could not be played. Try again or read the text on screen.');
      };
      player.currentTime = 0;
      await player.play();
    } catch (error) {
      if (signal.aborted) return;
      setStatus(clip.current ? 'ready' : 'idle');
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        setMessage('Audio is ready. Use the play button to hear it.');
      } else {
        setOfferDeviceVoice(true);
        setMessage((error instanceof Error ? error.message : 'Interviewer audio is unavailable.') + ' You can read the text on screen.');
      }
    }
  }, [language, stopPlayback, text]);

  function playDeviceVoice() {
    if (!canUseDevice) return;
    stopPlayback();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.onstart = () => setStatus('playing');
    utterance.onend = () => { deviceSpeech.current = null; setStatus(clip.current ? 'ready' : 'idle'); };
    const unavailable = () => {
      deviceSpeech.current = null;
      setStatus('idle');
      setMessage('Device audio is unavailable. You can read the text on screen.');
    };
    utterance.onerror = unavailable;
    deviceSpeech.current = utterance;
    setMessage('');
    setStatus('loading');
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      unavailable();
    }
  }

  useEffect(() => {
    setStatus('idle');
    setMessage('');
    setPlayed(false);
    setOfferDeviceVoice(false);
    if (autoVoice.current) void play();
    return () => {
      stopPlayback();
      if (clip.current) URL.revokeObjectURL(clip.current.url);
      clip.current = null;
    };
  }, [autoVoice, play, stopPlayback]);

  return { status, message, played, play, stop, useDeviceVoice: offerDeviceVoice && canUseDevice ? playDeviceVoice : null };
}
