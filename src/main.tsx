import { LanguageSelector, type Language } from './Translations';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, FlaskConical } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { Brand, Landing } from './Landing';
import { Briefing, QuestResults, SetupFlow, Warmup } from './SetupFlow';
import { Feedback, InterviewRoom, type InterviewClock } from './Interview';
import { api, blankSetup, demoSetup, setupStepCount, taskDescriptions, type Attempt, type Question, type Quiz, type QuizResult, type Report, type Session } from './model';
import { Account, Dashboard, type AccountMode } from './Account';
import { loadDemoAccounts, saveDemoReport, storeDemoAccounts, type DemoAccounts } from './demoAccounts';
import { useBackgroundParallax } from './useBackgroundParallax';
import './styles.css';

type Screen = 'home' | 'account' | 'dashboard' | 'setup' | 'warmup' | 'quest-results' | 'briefing' | 'interview' | 'feedback';
const sampleQuestionCount = 3;
const steps = ['Setup', 'Quest', 'Briefing', 'Interview', 'Feedback'];
const screenStep: Record<Exclude<Screen, 'home' | 'account' | 'dashboard'>, number> = { setup: 0, warmup: 1, 'quest-results': 1, briefing: 2, interview: 3, feedback: 4 };

function App() {
  const [screen, setScreen] = useState<Screen>('home');
  useBackgroundParallax(screen === 'home' || screen === 'account');
  const [accounts, setAccounts] = useState(loadDemoAccounts);
  const pendingPractice = useRef<{ type?: string } | null>(null);
  const [accountMode, setAccountMode] = useState<AccountMode>('login');
  const [storageWarning, setStorageWarning] = useState(false);
  const profile = accounts.profiles.find(item => item.id === accounts.activeId);
  const sessionId = useRef<string | null>(null);
  const [readingLanguage, setReadingLanguage] = useState<Language>('en-IN');
  const [stage, setStage] = useState(0);
  const [setup, setSetup] = useState(blankSetup);
  const [demo, setDemo] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizResults, setQuizResults] = useState<QuizResult[]>([]);
  const deliveredHints = useRef(new Map<string, string>());
  const [credits, setCredits] = useState(1);
  const autoVoice = useRef(false);
  const [clock, setClock] = useState<InterviewClock>({ startedAt: null, elapsed: 0 });
  const liveTurn = useRef<AbortController | null>(null);
  const [maxTurns, setMaxTurns] = useState(sampleQuestionCount);
  const [generating, setGenerating] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [retryIndex, setRetryIndex] = useState<number | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [source, setSource] = useState<Session['source'] | null>(null);
  const [sarvamConfigured, setSarvamConfigured] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const index = retryIndex ?? attempts.length;

  useEffect(() => {
    if (screen !== 'home' && screen !== 'interview') {
      const heading = document.querySelector<HTMLElement>(screen === 'warmup' ? '.quiz-question' : 'main h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen, stage, quizIndex, index]);

  useEffect(() => {
    void api<{ sarvamConfigured: boolean }>('capabilities').then(result => setSarvamConfigured(result.sarvamConfigured)).catch(() => {});
  }, []);

  function updateAccounts(next: DemoAccounts) {
    setAccounts(next);
    setStorageWarning(!storeDemoAccounts(next));
  }

  function signIn(mode: AccountMode, email: string, name: string) {
    const existing = accounts.profiles.find(item => item.email === email);
    if (mode === 'login') {
      if (!existing) return 'No demo profile uses that email in this browser. Choose Sign Up to create one.';
      updateAccounts({ ...accounts, activeId: existing.id });
    } else {
      if (existing) return 'That demo email already has a profile. Choose Login to open it.';
      if (!name) return 'Enter a display name.';
      const newProfile = { id: crypto.randomUUID(), email, name, sessions: [] };
      updateAccounts({ profiles: [...accounts.profiles, newProfile], activeId: newProfile.id });
    }
    const practice = pendingPractice.current;
    pendingPractice.current = null;
    if (practice) start(practice.type);
    else setScreen('dashboard');
    return '';
  }

  function saveReport(result: Report) {
    if (!profile || !sessionId.current || !result.entries.some(entry => !entry.skipped)) return;
    const updated = saveDemoReport(profile, sessionId.current, setup.role, setup.type, result);
    updateAccounts({ ...accounts, profiles: accounts.profiles.map(item => item.id === updated.id ? updated : item) });
  }

  function start(type?: string, isDemo = false) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setSetup(isDemo ? demoSetup : { ...blankSetup, type: type ?? '' });
    setDemo(isDemo);
    setStage(0);
    setQuiz(null);
    setQuizIndex(0);
    setQuizResults([]);
    deliveredHints.current.clear();
    setCredits(1);
    setQuestions([]);
    setAttempts([]);
    setRetryIndex(null);
    setReport(null);
    setSource(null);
    setError('');
    setScreen(isDemo ? 'briefing' : 'setup');
  }

  async function run(request: () => Promise<void>) {
    setError('');
    setBusy(true);
    try { await request(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Something went wrong. Try again.'); }
    finally { setBusy(false); }
  }

  const translation = { target: readingLanguage, available: sarvamConfigured !== false };
  const interviewLanguage = setup.language === 'Hindi' ? 'hi-IN' : 'en-IN';
  const practiceContext = { domain: setup.domain, tasks: taskDescriptions(setup.tasks) };

  function nextSetup(mode: 'sample' | 'sarvam' = 'sarvam') {
    if (stage < setupStepCount - 1) { setStage(stage + 1); return; }
    void run(async () => {
      const challenges = await api<Quiz>('quest', { ...practiceContext, language: setup.language, mode });
      if (challenges.questions.length !== 5) throw new Error('The quiz did not contain five questions. Try again.');
      setQuiz(challenges);
      setScreen('warmup');
    });
  }

  function checkAnswer(choice: number) {
    if (!quiz || busy || quizResults[quizIndex]) return;
    void run(async () => {
      const result = await api<QuizResult>(`quest/${quiz.id}/answer`, { questionId: quiz.questions[quizIndex].id, choice });
      setQuizResults(results => [...results, result]);
      if (result.correct === result.choice) setCredits(current => current + 1);
    });
  }

  function nextQuiz() {
    if (!quiz) return;
    if (quizIndex === quiz.questions.length - 1) { setScreen('quest-results'); return; }
    setQuizIndex(quizIndex + 1);
  }

  function setClockPaused(paused: boolean) {
    const now = performance.now();
    setClock(current => {
      if (paused && current.startedAt !== null) {
        return { startedAt: null, elapsed: current.elapsed + Math.max(0, now - current.startedAt) };
      }
      if (!paused && current.startedAt === null) return { ...current, startedAt: now };
      return current;
    });
  }

  function enterInterview(mode: Session['source']) {
    void run(async () => {
      const session = await api<Session>('session', { ...setup, ...practiceContext, mode, conversation: true });
      sessionId.current = crypto.randomUUID();
      setSource(session.source);
      autoVoice.current = false;
      setClock({ startedAt: null, elapsed: 0 });
      setMaxTurns(session.source === 'sample' ? sampleQuestionCount : session.maxTurns);
      setQuestions(session.source === 'sample' ? [session.opener, session.main] : [session.opener]);
      setScreen('interview');
    });
  }

  async function finishInterview(answers: Attempt[]) {
    const result = await api<Report>('report', { answers, mode: source ?? 'sample', setup: { ...setup, ...practiceContext } });
    setAttempts(answers);
    setReport(result);
    saveReport(result);
    setRetryIndex(null);
    setScreen('feedback');
  }

  function interruptInterviewTurn() {
    if (!liveTurn.current) return;
    liveTurn.current.abort();
    liveTurn.current = null;
    setGenerating(false);
    setBusy(false);
    setError('');
  }

  async function advanceLiveInterview(updated: Attempt[]) {
    const controller = new AbortController();
    liveTurn.current = controller;
    setBusy(true);
    setGenerating(true);
    setError('');
    const elapsed = clock.elapsed + (clock.startedAt === null ? 0 : performance.now() - clock.startedAt);
    const remainingSeconds = Math.max(0, Math.ceil(setup.duration * 60 - elapsed / 1000));
    try {
      const history = updated.map(({ question, answer, skipped }) => ({ question: question.text, answer, skipped }));
      const { question } = await api<{ question: Question | null }>('interview/next-question', {
        setup: { ...setup, ...practiceContext }, history, remainingSeconds,
      }, controller.signal);
      if (controller.signal.aborted) return;
      if (!question) {
        liveTurn.current = null;
        setGenerating(false);
        await finishInterview(updated);
        return;
      }
      setQuestions(current => [...current, question]);
      setAttempts(updated);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not generate the next question.');
    } finally {
      if (!controller.signal.aborted) {
        liveTurn.current = null;
        setGenerating(false);
        setBusy(false);
      }
    }
  }

  async function requestHint(signal: AbortSignal) {
    const question = questions[index];
    const cached = deliveredHints.current.get(question.id);
    if (cached) return cached;
    if (credits < 1) throw new Error('No hint coins left.');
    const hint = source === 'sarvam'
      ? (await api<{ hint: string }>('interview/hint', { setup: { ...setup, ...practiceContext }, question: question.text }, signal)).hint
      : question.hint;
    signal.throwIfAborted();
    if (!hint?.trim()) throw new Error('A hint could not be delivered. Your credit was kept.');
    if (!deliveredHints.current.has(question.id)) {
      deliveredHints.current.set(question.id, hint);
      setCredits(current => Math.max(0, current - 1));
    }
    return hint;
  }

  function submitAnswer(answer: string, hintUsed: boolean, skipped = false) {
    const attempt = { question: questions[index], answer, hintUsed, skipped };
    if (retryIndex !== null) {
      void run(() => finishInterview(attempts.map((item, i) => i === retryIndex ? attempt : item)));
      return;
    }
    const updated = [...attempts, attempt];
    if (index + 1 === maxTurns) {
      void run(() => finishInterview(updated));
      return;
    }
    if (source === 'sarvam') {
      void advanceLiveInterview(updated);
      return;
    }
    void run(async () => {
      if (index === 1) {
        const followup = await api<Question>('follow-up', { answer, skipped, taskBased: Boolean(attempt.question.context), language: setup.language });
        setQuestions([...questions, followup]);
      }
      setAttempts(updated);
    });
  }

  function endInterview() {
    if (retryIndex !== null) {
      setRetryIndex(null);
      setError('');
      setScreen('feedback');
      return;
    }
    if (!attempts.length) {
      setError('');
      setScreen('feedback');
      return;
    }
    void run(() => finishInterview(attempts));
  }

  function requestPractice(type?: string) {
    if (profile) { start(type); return; }
    pendingPractice.current = { type };
    setAccountMode('login');
    setScreen('account');
  }

  function continueAsGuest() {
    const type = pendingPractice.current?.type;
    pendingPractice.current = null;
    start(type);
  }

  function goHome() {
    pendingPractice.current = null;
    setError('');
    setScreen('home');
  }

  if (screen === 'account') return <Account mode={accountMode} setMode={setAccountMode} submit={signIn} guest={continueAsGuest} home={goHome} />;
  if (screen === 'dashboard' && profile) return <Dashboard profile={profile} storageWarning={storageWarning} practice={() => start()} home={goHome}
    signOut={() => { updateAccounts({ ...accounts, activeId: null }); goHome(); }} />;
  if (screen === 'home' || screen === 'dashboard') return <Landing start={requestPractice} demo={() => start(undefined, true)}
    account={{ label: profile ? 'Dashboard' : 'Login', open: () => { setAccountMode('login'); setScreen(profile ? 'dashboard' : 'account'); } }} />;
  return <div className="practice-app">
    <header className="site-header"><div className="container practice-nav">
      <button className="brand-link" onClick={goHome} disabled={busy}><Brand /></button>
      <div className="landing-actions">
        <span className="sample-badge"><FlaskConical size={15} /> {source === 'sarvam' ? 'Sarvam questions' : source === 'sample' || demo ? 'Sample mode' : 'Interview practice'}</span>
        {profile && <button className="button secondary nav-cta" disabled={busy} onClick={() => setScreen('dashboard')}>Dashboard</button>}
      </div>
    </div></header>
    <main className={'practice-main container ' + (screen === 'interview' || screen === 'feedback' ? 'wide' : '')}>
      <div className="practice-top">
        {screen === 'interview' && retryIndex !== null
          ? <button className="text-button back-home" onClick={() => { setRetryIndex(null); setError(''); setScreen('feedback'); }} disabled={busy}><ArrowLeft size={15} /> Back to feedback</button>
          : <button className="text-button back-home" onClick={goHome} disabled={busy}><ArrowLeft size={15} /> Back to home</button>}
        <ol className="stepper" aria-label="Practice progress">{steps.map((label, i) => <li key={label} aria-current={i === screenStep[screen] ? 'step' : undefined} className={i === screenStep[screen] ? 'active' : i < screenStep[screen] ? 'complete' : ''}><span>{i < screenStep[screen] ? <Check size={13} /> : i + 1}</span>{label}</li>)}</ol>
        {(screen === 'warmup' || screen === 'interview' || screen === 'feedback') &&
          <LanguageSelector value={readingLanguage} change={setReadingLanguage} />}
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
      {screen === 'setup' && <SetupFlow stage={stage} setup={setup} change={patch => setSetup(current => ({ ...current, ...patch }))} changeTasks={update => setSetup(current => ({ ...current, tasks: update(current.tasks) }))} next={nextSetup} sarvamConfigured={sarvamConfigured} skipQuiz={() => { setError(''); setScreen('briefing'); }} back={() => { setError(''); if (stage > 0) setStage(stage - 1); else goHome(); }} busy={busy} />}
      {screen === 'warmup' && quiz && <Warmup translation={translation} originalLanguage={quiz.source === 'sarvam' ? interviewLanguage : 'en-IN'} questions={quiz.questions} index={quizIndex} result={quizResults[quizIndex]} credits={credits} score={quizResults.filter(result => result.choice === result.correct).length} source={quiz.source} check={checkAnswer} next={nextQuiz} busy={busy} />}
      {screen === 'quest-results' && quiz && <QuestResults results={quizResults} total={quiz.questions.length} credits={credits} next={() => setScreen('briefing')} />}
      {screen === 'briefing' && <Briefing setup={setup} credits={credits} demo={demo} sarvamConfigured={sarvamConfigured} start={enterInterview} busy={busy} />}
      {screen === 'interview' && questions[index] && <InterviewRoom translation={translation} originalLanguage={interviewLanguage} key={questions[index].id} question={questions[index]} index={index} total={maxTurns} duration={source === 'sarvam' && retryIndex === null ? setup.duration : undefined} generating={generating} interrupt={interruptInterviewTurn} autoVoice={autoVoice} sarvamConfigured={sarvamConfigured} clock={clock} setClockPaused={setClockPaused} retry={retryIndex !== null} credits={credits} language={setup.language === 'Hindi' ? 'hi-IN' : 'en-US'} requestHint={requestHint} hasCachedHint={deliveredHints.current.has(questions[index].id)} next={submitAnswer} end={endInterview} busy={busy} />}
      {screen === 'feedback' && <Feedback translation={translation} originalLanguage={interviewLanguage} report={report} retry={position => { setRetryIndex(position); setClock({ startedAt: performance.now(), elapsed: 0 }); setScreen('interview'); }} start={() => start()} />}
    </main>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
