import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { InterviewAvatar } from './interviewers';
import { readApiResponse } from './model';

type AudioState = 'idle' | 'loading' | 'playing' | 'ready';

// The browser voice API exposes names and languages, but no gender metadata.
const femaleVoiceNames = /\b(female|zira|heera|swara|kalpana|samantha|lekha|moira|karen|tessa|victoria|ava|serena|aria|jenny|susan|hazel|libby)\b|^google (us english|hindi)$/i;

const maleVoiceNames = /\b(male|david|mark|ravi|hemant|madhur|prabhat|daniel|alex|fred|tom|aaron|ryan|guy)\b/i;
const previewAudio = new Map<string, Blob>();

export function useInterviewAudio(text: string, language: string, autoVoice: RefObject<boolean>, sarvamConfigured?: boolean, voice: InterviewAvatar = 'maya', cachePreview = false) {
  const cacheKey = JSON.stringify([voice, language, text]);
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

  const playDeviceVoice = useCallback(() => {
    stopPlayback();
    setOfferDeviceVoice(false);
    const locale = language.toLowerCase();
    const languagePrefix = locale.split('-')[0];
    const names = voice === 'aarav' ? maleVoiceNames : femaleVoiceNames;
    const voices = canUseDevice ? window.speechSynthesis.getVoices().filter(candidate => names.test(candidate.name)) : [];
    const deviceVoice = voices.find(candidate => candidate.lang.toLowerCase() === locale)
      ?? voices.find(candidate => candidate.lang.toLowerCase().split('-')[0] === languagePrefix);
    if (!deviceVoice) {
      setStatus('idle');
      setMessage(`A ${voice === 'aarav' ? 'male' : 'female'} voice for this language is unavailable on this device. You can read the text on screen.`);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = deviceVoice;
    utterance.lang = deviceVoice.lang;
    utterance.onstart = () => {
      if (deviceSpeech.current !== utterance) return;
      setStatus('playing');
      setPlayed(true);
    };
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
  }, [canUseDevice, language, stopPlayback, text, voice]);

  const play = useCallback(async () => {
    if (sarvamConfigured === false) {
      playDeviceVoice();
      return;
    }
    stopPlayback();
    const controller = new AbortController();
    attempt.current = controller;
    const { signal } = controller;
    setStatus('loading');
    setMessage('');
    setOfferDeviceVoice(false);

    try {
      if (!clip.current) {
        let blob = previewAudio.get(cacheKey);
        if (!blob) {
          const response = await fetch('/api/interview/speech', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, language: language === 'hi-IN' ? 'hi-IN' : 'en-IN', voice }),
            signal,
          });
          if (!response.ok) await readApiResponse(response);
          if (!response.headers.get('Content-Type')?.startsWith('audio/')) throw new Error('The server did not return playable audio.');
          blob = await response.blob();
          signal.throwIfAborted();
          if (cachePreview) {
            if (previewAudio.size >= 8) {
              const oldest = previewAudio.keys().next();
              if (!oldest.done) previewAudio.delete(oldest.value);
            }
            previewAudio.set(cacheKey, blob);
          }
        }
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
          previewAudio.delete(cacheKey);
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
  }, [cacheKey, cachePreview, language, playDeviceVoice, sarvamConfigured, stopPlayback, text, voice]);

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
