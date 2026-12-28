import { Languages } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import languages from '../shared/translation-languages.json';
import { api } from './model';

export type Language = keyof typeof languages;
export type TranslationOptions = { target: Language; available: boolean };
type TranslationItem = { text: string; source: Language };

function itemKey({ text, source }: TranslationItem) {
  return JSON.stringify([source, text]);
}

export function LanguageSelector({ value, change }: { value: Language; change: (value: Language) => void }) {
  return <label className="translation-language"><Languages size={16} /><span>Reading language</span>
    <select value={value} onChange={event => change(event.target.value as Language)}>
      {Object.entries(languages).map(([code, label]) => <option value={code} key={code}>{label}</option>)}
    </select>
  </label>;
}

export function useTranslation(items: TranslationItem[], { target, available }: TranslationOptions) {
  const pending = useRef<AbortController | null>(null);
  const cache = useRef(new Map<string, string>());
  const [viewKey, setViewKey] = useState('');
  const [progress, setProgress] = useState<{ key: string; message: string; busy: boolean }>();
  const unique = [...new Map(items.filter(item => item.text.trim() && item.source !== target)
    .map(item => [itemKey(item), item])).values()];
  const key = JSON.stringify([target, unique.map(itemKey)]);
  const cacheKey = (item: TranslationItem) => JSON.stringify([target, item.source, item.text]);
  const translated = key === viewKey;
  const loading = progress?.key === key && progress.busy;
  const message = progress?.key === key ? progress.message : '';

  useEffect(() => () => {
    pending.current?.abort();
    pending.current = null;
  }, [key]);

  async function toggle() {
    if (translated) { setViewKey(''); return; }
    if (pending.current || !available || !unique.length) return;
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    setProgress({ key, message: '', busy: true });
    try {
      const grouped = new Map<Language, TranslationItem[]>();
      for (const item of unique) {
        if (cache.current.has(cacheKey(item))) continue;
        const list = grouped.get(item.source) ?? [];
        list.push(item);
        grouped.set(item.source, list);
      }
      for (const [source, list] of grouped) {
        for (let offset = 0; offset < list.length; offset += 6) {
          const batch = list.slice(offset, offset + 6);
          const { translations } = await api<{ translations: string[] }>('translate', {
            source, target, texts: batch.map(item => item.text),
          }, signal);
          signal.throwIfAborted();
          if (!Array.isArray(translations) || translations.length !== batch.length || !translations.every(item => typeof item === 'string' && item.trim())) {
            throw new Error('Some translations were missing. Try again.');
          }
          batch.forEach((item, index) => cache.current.set(cacheKey(item), translations[index]));
        }
      }
      if (!signal.aborted) {
        setViewKey(key);
        setProgress({ key, message: '', busy: false });
      }
    } catch (error) {
      if (!signal.aborted) setProgress({ key, busy: false, message: error instanceof Error ? error.message : 'Translation is unavailable.' });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  function read(text: string, source: Language): ReactNode {
    return translated && source !== target
      ? <span lang={target}>{cache.current.get(cacheKey({ text, source })) ?? text}</span>
      : text;
  }

  const controls = unique.length ? <div className="translation-controls">
    {available
      ? <button className="button secondary" type="button" onClick={() => void toggle()} disabled={loading}><Languages size={16} />
        {loading ? 'Translating…' : translated ? 'Show original' : 'Translate to ' + languages[target]}
      </button>
      : <p className="assignment-note">Translation needs a Sarvam API key on this server.</p>}
    {loading && <p className="assignment-note" role="status">Translating the selected text. The original remains visible.</p>}
    {message && <p className="error-text" role="alert">{message}</p>}
  </div> : null;

  return { controls, read, translated };
}
