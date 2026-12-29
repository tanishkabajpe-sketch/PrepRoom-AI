import { ArrowLeft, ArrowRight, AudioLines, Check, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from './model';
import { builtInInterviewers, interviewerLocale, interviewerPortraits, interviewerRoles, interviewerStyles,
  type InterviewAvatar, type InterviewerDraft, type InterviewerProfile, type InterviewLanguage, type ProfileCopy } from './interviewers';
import { useInterviewAudio } from './useInterviewAudio';

type SelectProps = {
  language: InterviewLanguage;
  selected: InterviewerProfile | null;
  select: (profile: InterviewerProfile | null) => void;
  start: (mode: 'sample' | 'sarvam') => void;
  back: () => void;
  sarvamConfigured?: boolean;
  demo: boolean;
  busy: boolean;
};

function ProfileCard({ profile, selected, select, claimPlayback, useSarvam, disabled }: {
  profile: InterviewerProfile; selected: boolean; select: () => void;
  claimPlayback: (stop: () => void) => void; useSarvam: boolean; disabled: boolean;
}) {
  const autoPlay = useRef(false);
  const audio = useInterviewAudio(profile.introduction, interviewerLocale(profile.language), autoPlay, useSarvam, profile.avatar, true);
  const active = audio.status === 'playing' || audio.status === 'loading';
  return <article className="interviewer-card" data-selected={selected}>
    <div className="interviewer-portrait">
      <img src={interviewerPortraits[profile.avatar]} alt="" />
    </div>
    <div className="interviewer-card-body">
      <div className="interviewer-card-title"><h2>{profile.name}</h2><span className="pill">AI Interviewer</span></div>
      <p className="interviewer-style">{profile.style} · {profile.role}{profile.source === 'built-in' && (profile.avatar === 'maya' ? ' · Female voice' : ' · Male voice')}</p>
      {profile.source === 'sample' && <span className="sample-badge">Sample profile</span>}
      <p lang={profile.source === 'built-in' ? 'en' : interviewerLocale(profile.language)}>{profile.bio}</p>
      <blockquote lang={interviewerLocale(profile.language)}>{profile.introduction}</blockquote>
      <div className="interviewer-actions">
        <button className="button secondary" disabled={disabled} type="button" onClick={() => {
          if (active) audio.stop();
          else { claimPlayback(audio.stop); void audio.play(); }
        }}>
          {active ? <VolumeX size={16} /> : <Volume2 size={16} />}
          {active ? 'Stop preview' : 'Preview Voice'}
        </button>
        <button className="button primary" disabled={disabled} type="button" aria-pressed={selected} onClick={select}>
          {selected && <Check size={16} />}{selected ? 'Selected' : profile.source === 'built-in' ? 'Select Interviewer' : 'Confirm Interviewer'}
        </button>
      </div>
      {audio.status === 'loading' && <p className="interviewer-note" role="status">Preparing voice preview…</p>}
      {audio.message && <p className="interviewer-note" role="status">{audio.message}</p>}
      {audio.useDeviceVoice && !active && <button className="text-button" type="button" onClick={() => {
        claimPlayback(audio.stop);
        audio.useDeviceVoice?.();
      }}>Use device voice</button>}
    </div>
  </article>;
}

export function InterviewerSelection({ language, selected, select, start, back, sarvamConfigured, demo, busy }: SelectProps) {
  const customSelected = selected && selected.source !== 'built-in' ? selected : null;
  const [draft, setDraft] = useState<InterviewerDraft>({
    name: customSelected?.name ?? '',
    avatar: customSelected?.avatar ?? 'maya',
    style: customSelected?.style ?? interviewerStyles[0],
    language: customSelected?.language ?? language,
    role: customSelected?.role ?? interviewerRoles[0],
  });
  const [custom, setCustom] = useState<InterviewerProfile | null>(customSelected);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const request = useRef<AbortController | null>(null);
  const playing = useRef<(() => void) | null>(null);
  const result = useRef<HTMLElement>(null);
  const revealResult = useRef(false);
  const useSarvam = sarvamConfigured === true;
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!custom || !revealResult.current) return;
    revealResult.current = false;
    result.current?.focus({ preventScroll: true });
    result.current?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [custom]);

  function claimPlayback(stop: () => void) {
    playing.current?.();
    playing.current = stop;
  }

  async function generate(mode: ProfileCopy['source']) {
    if (request.current || !draft.name.trim()) return;
    const controller = new AbortController();
    request.current = controller;
    playing.current?.();
    setError('');
    setLoading(true);
    try {
      const copy = await api<ProfileCopy>('interviewers/profile', { ...draft, mode }, controller.signal);
      if (!controller.signal.aborted) {
        if (selected && selected === custom) select(null);
        revealResult.current = true;
        setCustom({ ...draft, name: draft.name.trim(), ...copy });
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'The profile could not be generated.');
    } finally {
      if (request.current === controller && !controller.signal.aborted) {
        request.current = null;
        setLoading(false);
      }
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void generate(useSarvam ? 'sarvam' : 'sample');
  }

  function choose(profile: InterviewerProfile) {
    playing.current?.();
    select(profile);
  }

  function enter(mode: 'sample' | 'sarvam') {
    playing.current?.();
    start(mode);
  }

  return <section className="flow-card interviewer-selection">
    <div className="flow-heading">
      <span className="eyebrow"><AudioLines size={16} /> Interviewer selection</span>
      <h1>Choose Your Interviewer</h1>
      <p>Pick a style that suits your practice, or create your own interviewer.</p>
    </div>
    <div className="interviewer-grid">
      {builtInInterviewers(language).map(profile => <ProfileCard key={profile.avatar} profile={profile}
        selected={selected?.source === 'built-in' && selected.avatar === profile.avatar}
        select={() => choose(profile)} claimPlayback={claimPlayback} useSarvam={useSarvam} disabled={busy || loading} />)}
      <div className="interviewer-custom">
        <article className="interviewer-card">
          <div className="interviewer-card-body">
            <span className="icon-tile purple"><Sparkles size={19} /></span>
            <h2>Create Custom Interviewer</h2>
            <form className="interviewer-form" onSubmit={submit}>
              <fieldset disabled={busy || loading}>
                <label>Interviewer name<input value={draft.name} maxLength={40} required onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
                <label>Avatar appearance<select value={draft.avatar} onChange={event => setDraft({ ...draft, avatar: event.target.value as InterviewAvatar })}>
                  <option value="maya">Maya portrait · female voice</option><option value="aarav">Aarav portrait · male voice</option>
                </select></label>
                <label>Interview style<select value={draft.style} onChange={event => setDraft({ ...draft, style: event.target.value })}>
                  {interviewerStyles.map(style => <option key={style}>{style}</option>)}
                </select></label>
                <label>Preferred language<select value={draft.language} onChange={event => setDraft({ ...draft, language: event.target.value as InterviewLanguage })}>
                  <option>English</option><option>Hindi</option>
                </select></label>
                <label>Professional role<select value={draft.role} onChange={event => setDraft({ ...draft, role: event.target.value })}>
                  {interviewerRoles.map(role => <option key={role}>{role}</option>)}
                </select></label>
                <button className="button secondary" disabled={!draft.name.trim()}><Sparkles size={16} /> {useSarvam ? 'Generate Profile' : 'Generate Sample Profile'}</button>
              </fieldset>
            </form>
            {loading && <p className="interviewer-note" role="status">Generating your profile…</p>}
            {!useSarvam && <p className="interviewer-note">This preview uses sample profiles. Sarvam generation requires a backend API key.</p>}
            {error && <p className="error-text" role="alert">{error}</p>}
            {error && useSarvam && <button className="text-button" disabled={busy || loading || !draft.name.trim()} onClick={() => void generate('sample')}>Generate sample profile</button>}
          </div>
        </article>
        {custom && <section className="interviewer-result" ref={result} tabIndex={-1} aria-label="Generated interviewer profile">
          <p className="interviewer-note" role="status">Profile ready. Preview the voice or confirm your interviewer.</p>
          <ProfileCard profile={custom} selected={selected === custom} select={() => choose(custom)}
            claimPlayback={claimPlayback} useSarvam={useSarvam} disabled={busy || loading} />
        </section>}
      </div>
    </div>
    <div className="interviewer-footer">
      <p className="interviewer-note" role="status">{busy ? 'Preparing your interview questions…' : selected
        ? `${selected.name} selected for your interview · ${selected.language}` : 'Select an interviewer to continue.'}</p>
      <div className="flow-actions">
        <button className="button secondary" onClick={back} disabled={busy}><ArrowLeft size={16} /> Back to briefing</button>
        <div className="interviewer-actions">
          <button className={'button ' + (demo || !useSarvam ? 'primary' : 'secondary')} disabled={!selected || busy || loading} onClick={() => enter('sample')}>
            {demo ? 'Enter interview room' : 'Start sample interview'} <ArrowRight size={17} />
          </button>
          {useSarvam && <button className="button primary" disabled={!selected || busy || loading} onClick={() => enter('sarvam')}>Generate with Sarvam <ArrowRight size={17} /></button>}
        </div>
      </div>
    </div>
  </section>;
}
