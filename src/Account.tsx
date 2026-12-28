import { ArrowLeft, ArrowRight, AudioLines, BookOpen, ChartNoAxesColumnIncreasing, ClipboardList, LogOut } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Brand } from './Landing';
import type { DemoProfile } from './demoAccounts';

export type AccountMode = 'login' | 'signup';

export function Account({ mode, setMode, submit, guest, home }: {
  mode: AccountMode; setMode: (mode: AccountMode) => void;
  submit: (mode: AccountMode, email: string, name: string) => string;
  guest: () => void; home: () => void;
}) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const creating = mode === 'signup';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(submit(mode, email.trim().toLowerCase(), name.trim()));
  }

  return <div className="account-page">
    <header className="site-header"><div className="container practice-nav">
      <button className="brand-link" onClick={home} aria-label="PrepRoom AI home"><Brand /></button>
      <button className="button secondary" onClick={home}><ArrowLeft size={16} /> Home</button>
    </div></header>
    <main className="account-scene">
      <div className="container account-layout">
        <div className="account-intro flow-heading">
          <span className="icon-tile purple"><AudioLines size={23} /></span>
          <h1>{creating ? 'Create your demo profile' : 'Log in to PrepRoom AI'}</h1>
          <p>Keep your interview scores, feedback, and practice history together in one place.</p>
        </div>
        <section className="flow-card account-card" aria-label={creating ? 'Sign up' : 'Login'}>
          <span className="eyebrow">Demo account</span>
          <div className="account-switch" role="group" aria-label="Account mode">
            {(['login', 'signup'] as const).map(option =>
              <button className="button secondary" key={option} type="button" aria-pressed={option === mode}
                onClick={() => { setError(''); setMode(option); }}>{option === 'login' ? 'Login' : 'Sign Up'}</button>
            )}
          </div>
          <p className="assignment-note">Profiles and history stay in this browser. Use a demo email. There’s no password or server sign-in.</p>
          <form className="fields" onSubmit={handleSubmit}>
            {creating && <label>Display name<input autoComplete="nickname" required maxLength={60} value={name} onChange={event => setName(event.target.value)} /></label>}
            <label>Demo email<input autoComplete="off" inputMode="email" type="email" required maxLength={160} placeholder="student@example.com" value={email} onChange={event => setEmail(event.target.value)} /></label>
            {error && <p className="error-text" role="alert">{error}</p>}
            <button className="button primary" type="submit">{creating ? 'Create demo profile' : 'Log in to demo'} <ArrowRight size={17} /></button>
          </form>
          <button className="button secondary guest-button" onClick={guest}>Continue as Guest <ArrowRight size={16} /></button>
        </section>
      </div>
    </main>
  </div>;
}

export function Dashboard({ profile, storageWarning, practice, home, signOut }: {
  profile: DemoProfile; storageWarning: boolean; practice: () => void; home: () => void; signOut: () => void;
}) {
  const { sessions } = profile;
  const latest = sessions[0];
  const best = latest && Math.max(...sessions.map(session => session.score));
  const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

  return <div className="practice-app">
    <header className="site-header"><div className="container practice-nav">
      <button className="brand-link" onClick={home} aria-label="PrepRoom AI home"><Brand /></button>
      <button className="button secondary" onClick={signOut}><LogOut size={16} /> Sign out</button>
    </div></header>
    <main className="practice-main container wide dashboard">
      <div className="room-heading">
        <div><span className="eyebrow">Demo dashboard</span><h1>Welcome, {profile.name}</h1><p>Your practice history and feedback are stored in this browser.</p></div>
        <button className="button primary" onClick={practice}>Start Practice <ArrowRight size={16} /></button>
      </div>
      {storageWarning && <p className="alert" role="alert">Browser storage is unavailable. Your demo progress may be lost when you close or reload this page.</p>}
      <dl className="dashboard-stats quest-results">
        <div><dt><ClipboardList size={16} /> Saved interviews</dt><dd>{sessions.length}</dd></div>
        <div><dt><AudioLines size={16} /> Latest score</dt><dd>{latest ? latest.score + '/100' : '—'}</dd></div>
        <div><dt><ChartNoAxesColumnIncreasing size={16} /> Best score</dt><dd>{best === undefined ? '—' : best + '/100'}</dd></div>
      </dl>
      <div className="dashboard-grid">
        <section className="flow-card dashboard-panel">
          <h2 className="review-title">Interview history</h2>
          {!latest && <p className="assignment-note">Finish a practice interview to see your score and feedback here.</p>}
          <div className="review-list">
            {sessions.map(session => <details className="task-context dashboard-session" key={session.id}>
              <summary><span>{session.role}</span><span className="credit">{session.score}/100</span></summary>
              <p>{session.type} · {date.format(new Date(session.date))}</p>
              <ol className="dashboard-feedback">
                {session.entries.map((entry, index) => <li key={index}>
                  <strong>{entry.text}</strong>
                  <p>Strength · {entry.strength}</p>
                  <p>Try next time · {entry.improvement}</p>
                </li>)}
              </ol>
            </details>)}
          </div>
        </section>
        <section className="flow-card dashboard-panel">
          <h2 className="review-title">Recent progress</h2>
          {latest
            ? <div className="metrics dashboard-metrics">
              {sessions.slice(0, 6).reverse().map((session, index) => <div key={session.id}>
                <div><strong>{session.role}</strong><span>{session.score}/100</span></div>
                <progress value={session.score} max={100} aria-label={`Recent interview ${index + 1}, ${session.role}`} />
              </div>)}
            </div>
            : <p className="assignment-note"><BookOpen size={15} /> Practice scores will appear here as you complete interviews.</p>}
        </section>
      </div>
    </main>
  </div>;
}
