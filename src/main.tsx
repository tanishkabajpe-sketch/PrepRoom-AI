import { useEffect, useState } from 'react';
import { ArrowLeft, Check, FlaskConical } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { Brand, Landing } from './Landing';
import { Briefing, SetupFlow, Warmup } from './SetupFlow';
import { Feedback, InterviewRoom } from './Interview';
import { api, blankSetup, demoSetup, type Attempt, type Question, type QuizQuestion, type QuizResult, type Report, type Session } from './model';
import './styles.css';

type Screen = 'home' | 'setup' | 'warmup' | 'briefing' | 'interview' | 'feedback';
const steps = ['Setup', 'Warm-up', 'Briefing', 'Interview', 'Feedback'];
const screenStep: Record<Exclude<Screen, 'home'>, number> = { setup: 0, warmup: 1, briefing: 2, interview: 3, feedback: 4 };

function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [stage, setStage] = useState(0);
  const [setup, setSetup] = useState(blankSetup);
  const [demo, setDemo] = useState(false);
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [credits, setCredits] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [retryIndex, setRetryIndex] = useState<number | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [source, setSource] = useState<Session['source'] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const index = retryIndex ?? attempts.length;

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [screen, stage, quizIndex, index]);

  function start(type?: string, isDemo = false) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setSetup(isDemo ? demoSetup : { ...blankSetup, type: type ?? '' });
    setDemo(isDemo);
    setStage(0);
    setQuiz([]);
    setQuizIndex(0);
    setChoice(null);
    setQuizResult(null);
    setCredits(isDemo ? 1 : 0);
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

  function nextSetup() {
    if (stage < 3) { setStage(stage + 1); return; }
    void run(async () => {
      setQuiz(await api<QuizQuestion[]>('warmup'));
      setScreen('warmup');
    });
  }

  function checkAnswer() {
    if (choice === null || quizResult) return;
    void run(async () => {
      const result = await api<QuizResult>('warmup/check', { id: quiz[quizIndex].id, choice });
      setQuizResult(result);
      if (result.correct === choice) setCredits(current => current + 1);
    });
  }

  function nextQuiz() {
    if (quizIndex === quiz.length - 1) { setScreen('briefing'); return; }
    setQuizIndex(quizIndex + 1);
    setChoice(null);
    setQuizResult(null);
  }

  function enterInterview(mode: Session['source']) {
    void run(async () => {
      const session = await api<Session>('session', { ...setup, mode });
      setSource(session.source);
      setQuestions([session.opener, session.main]);
      setScreen('interview');
    });
  }

  function submitAnswer(answer: string, hintUsed: boolean) {
    const attempt = { question: questions[index], answer, hintUsed };
    void run(async () => {
      if (retryIndex !== null || index === 2) {
        const updated = retryIndex === null ? [...attempts, attempt] : attempts.map((item, i) => i === retryIndex ? attempt : item);
        const result = await api<Report>('report', { answers: updated });
        setAttempts(updated);
        setReport(result);
        setRetryIndex(null);
        setScreen('feedback');
        return;
      }
      if (index === 1) {
        const followup = await api<Question>('follow-up', { answer, taskBased: Boolean(attempt.question.context), language: source === 'sarvam' ? setup.language : 'English' });
        setQuestions([...questions, followup]);
      }
      setAttempts([...attempts, attempt]);
    });
  }

  function goHome() {
    setError('');
    setScreen('home');
  }

  if (screen === 'home') return <Landing start={start} demo={() => start(undefined, true)} />;
  return <div className="practice-app">
    <header className="site-header"><div className="container practice-nav">
      <button className="brand-link" onClick={goHome} disabled={busy}><Brand /></button>
      <span className="sample-badge"><FlaskConical size={15} /> {source === 'sarvam' ? 'Sarvam questions' : source === 'sample' || demo ? 'Sample mode' : 'Interview practice'}</span>
    </div></header>
    <main className={'practice-main container ' + (screen === 'interview' || screen === 'feedback' ? 'wide' : '')}>
      <div className="practice-top">
        {screen === 'interview' && retryIndex !== null
          ? <button className="text-button back-home" onClick={() => { setRetryIndex(null); setError(''); setScreen('feedback'); }} disabled={busy}><ArrowLeft size={15} /> Back to feedback</button>
          : <button className="text-button back-home" onClick={goHome} disabled={busy}><ArrowLeft size={15} /> Back to home</button>}
        <ol className="stepper" aria-label="Practice progress">{steps.map((label, i) => <li key={label} aria-current={i === screenStep[screen] ? 'step' : undefined} className={i === screenStep[screen] ? 'active' : i < screenStep[screen] ? 'complete' : ''}><span>{i < screenStep[screen] ? <Check size={13} /> : i + 1}</span>{label}</li>)}</ol>
      </div>
      {error && <p className="alert" role="alert">{error}</p>}
      {screen === 'setup' && <SetupFlow stage={stage} setup={setup} change={patch => setSetup(current => ({ ...current, ...patch }))} next={nextSetup} back={() => { setError(''); if (stage > 0) setStage(stage - 1); else goHome(); }} busy={busy} />}
      {screen === 'warmup' && <Warmup questions={quiz} index={quizIndex} choice={choice} result={quizResult} credits={credits} select={setChoice} check={checkAnswer} next={nextQuiz} busy={busy} />}
      {screen === 'briefing' && <Briefing setup={setup} credits={credits} demo={demo} start={enterInterview} busy={busy} />}
      {screen === 'interview' && questions[index] && <InterviewRoom key={questions[index].id} question={questions[index]} index={index} retry={retryIndex !== null} credits={credits} language={source === 'sarvam' && setup.language === 'Hindi' ? 'hi-IN' : 'en-US'} spend={() => setCredits(current => Math.max(0, current - 1))} next={submitAnswer} busy={busy} />}
      {screen === 'feedback' && report && <Feedback report={report} retry={position => { setRetryIndex(position); setScreen('interview'); }} start={() => start()} />}
    </main>
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);
