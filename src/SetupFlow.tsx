import { useTranslation, type Language, type TranslationOptions } from './Translations';
import { ArrowLeft, ArrowRight, Banknote, BookOpen, Building2, CalendarDays, Check, ChevronDown, Code2, Coins, Flag, FlaskConical, Layers3, ListChecks, Megaphone, Mic, Palette, Sparkles, UsersRound, Zap } from 'lucide-react';
import { interviewTypes } from './Landing';
import { domainsFor, setupStepCount, type InterviewTask, type Setup, type QuizQuestion, type QuizResult } from './model';
import { TaskEntry } from './TaskEntry';

const setupSteps = ['Scenario', 'Domain', 'Details', 'Tasks', 'Review'];
const domainIcons: Record<string, typeof Code2> = {
  Technical: Code2, 'Software Development': Code2, 'Engineering & Technology': Code2,
  Cultural: Palette, Design: Palette, Creative: Palette,
  'Event Organizing': CalendarDays, Management: UsersRound, 'Human Resources': UsersRound,
  Leadership: UsersRound, Marketing: Megaphone, Finance: Banknote,
  'Business & Economics': Banknote, Business: Banknote,
  'Science & Mathematics': FlaskConical, 'Arts & Humanities': BookOpen,
};

const headings = [
  ['Choose your interview type', 'Pick the opportunity you want to prepare for.'],
  ['Choose your domain', 'Your domain shapes the warm-up and interview questions.'],
  ['Set up your interview', 'Tell us who you’re interviewing with and how you’d like to practice.'],
  ['Add interview tasks', 'Upload an assignment for reference, type or paste its description, or skip this step.'],
  ['Review your scenario', 'Check your details before starting the warm-up.'],
];

function ScenarioSummary({ setup }: { setup: Setup }) {
  const tasks = setup.tasks.filter(task => task.text.trim() || task.file);
  return <>
    <div className="brief-profile"><span className="icon-tile purple"><Building2 size={23} /></span><div>
      <strong>{setup.role}</strong>
      <p>{setup.organization} · {setup.type} · {setup.domain}</p>
      <p>{setup.experience} · {setup.language} · About {setup.duration} minutes</p>
      {setup.context && <p>{setup.context}</p>}
    </div></div>
    {tasks.map((task, index) => <details className="task-context" key={task.id}>
      <summary>Task {index + 1}{task.file ? ` · ${task.file.name}` : ''}</summary>
      <p>{task.text.trim() || 'Attachment preview only. Add a description to use this task in practice.'}</p>
    </details>)}
    {!tasks.length && <p className="assignment-note">No assignment added.</p>}
  </>;
}

export function SetupFlow({ stage, setup, change, changeTasks, next, skipQuiz, back, busy, sarvamConfigured }: {
  stage: number; setup: Setup; change: (patch: Partial<Setup>) => void; changeTasks: (update: (tasks: InterviewTask[]) => InterviewTask[]) => void;
  next: (mode?: 'sarvam' | 'sample') => void; skipQuiz: () => void; back: () => void; busy: boolean; sarvamConfigured?: boolean;
}) {
  const domains = domainsFor(setup.type);
  const organizationLabel = {
    'College Club Interview': 'Club name',
    'College Admission Interview': 'College or university name',
    'Custom Interview': 'Organization name',
  }[setup.type] ?? 'Company name';
  const hasSarvam = sarvamConfigured !== false;
  const hasTasks = setup.tasks.some(task => task.file || task.text.trim());
  const tasksReady = setup.tasks.every(task => (!task.file && !task.text.trim()) || task.confirmed);
  const valid = [Boolean(setup.type), domains.includes(setup.domain), Boolean(setup.organization.trim() && setup.role.trim()), tasksReady, tasksReady][stage];
  return <section className="flow-card">
    <ol className="setup-track" aria-label="Setup progress">
      {setupSteps.map((label, i) => <li key={label} aria-current={i === stage ? 'step' : undefined} className={i < stage ? 'done' : ''}>
        <span aria-hidden="true">{i < stage ? <Check size={13} /> : i + 1}</span>{label}
      </li>)}
    </ol>
    <div className="flow-heading"><span className="eyebrow">SETUP · {stage + 1} OF {setupStepCount}</span><h1>{headings[stage][0]}</h1><p>{headings[stage][1]}</p></div>
    <form onSubmit={event => { event.preventDefault(); if (valid && !busy) next(); }}>
      {stage === 0 && <div className="option-list scenario-options" role="group" aria-label="Interview scenarios">{interviewTypes.map(({ title, description, icon: Icon, color }) =>
        <label className={'choice ' + (setup.type === title ? 'selected' : '')} key={title}>
          <input type="radio" className="visually-hidden" name="interview-type" checked={setup.type === title} onChange={() => change({ type: title, domain: domainsFor(title).includes(setup.domain) ? setup.domain : '' })} />
          <span className={'icon-tile ' + color}><Icon size={21} /></span><span className="choice-text"><strong>{title}</strong><small>{description}</small></span><span className="radio-mark">{setup.type === title && <Check size={13} />}</span>
        </label>)}</div>}
      {stage === 1 && <div className="option-list domain-options" role="group" aria-label="Domain">
        {domains.map(domain => {
          const Icon = domainIcons[domain] ?? Layers3;
          const selected = setup.domain === domain;
          return <label key={domain} className={'choice ' + (selected ? 'selected' : '')}>
            <input type="radio" className="visually-hidden" name="domain" checked={selected} onChange={() => change({ domain })} />
            <span className="icon-tile purple"><Icon size={20} /></span><span className="choice-text"><strong>{domain}</strong></span><span className="radio-mark">{selected && <Check size={13} />}</span>
          </label>;
        })}
      </div>}
      {stage === 2 && <div className="fields profile-fields">
        <label>{organizationLabel}<input required maxLength={100} value={setup.organization} onChange={event => change({ organization: event.target.value })} /></label>
        <label>Position or role<input required maxLength={100} value={setup.role} placeholder={setup.type === 'College Admission Interview' ? 'e.g. Engineering applicant' : 'e.g. Events coordinator'} onChange={event => change({ role: event.target.value })} /></label>
        <label>Preferred interview language<span className="select-wrap"><select value={setup.language} onChange={event => change({ language: event.target.value })}><option>English</option><option>Hindi</option></select><ChevronDown size={17} /></span></label>
        <label>Approximate interview duration<span className="select-wrap"><select value={setup.duration} onChange={event => change({ duration: Number(event.target.value) })}>{[5, 10, 15, 20, 30, 45, 60].map(minutes => <option key={minutes} value={minutes}>{minutes} minutes</option>)}</select><ChevronDown size={17} /></span></label>
        <label>Experience level<span className="select-wrap"><select value={setup.experience} onChange={event => change({ experience: event.target.value })}>{['Student or fresher', 'Early career (1–3 years)', 'Experienced (4+ years)'].map(level => <option key={level}>{level}</option>)}</select><ChevronDown size={17} /></span></label>
        <label>Organization background <small>Optional</small><textarea rows={3} maxLength={1000} value={setup.context} onChange={event => change({ context: event.target.value })} /></label>
      </div>}
      {stage === 3 && <TaskEntry tasks={setup.tasks} language={setup.language} change={changeTasks} />}
      {stage === 4 && <ScenarioSummary setup={setup} />}
      {stage === 3 && !tasksReady && <p className="assignment-note">Confirm each task’s text, keep the attachment as a preview, or remove the task to continue.</p>}
      {stage === 4 && <p className="assignment-note" role={busy ? 'status' : undefined}>{busy ? 'Preparing your five warm-up questions…' : hasSarvam ? 'You start with one free hint coin. The Sarvam quiz uses your domain and confirmed task text.' : 'This server needs a Sarvam API key to generate a quiz. Play the sample quiz or skip with your free hint coin.'}</p>}
      <div className="flow-actions">
        <button className="button secondary" type="button" onClick={back} disabled={busy}><ArrowLeft size={17} /> Back</button>
        <div className="task-actions">
          {stage === 4 && <>
            <button className="button secondary" type="button" onClick={skipQuiz} disabled={busy}>Skip quiz</button>
            <button className={'button ' + (hasSarvam ? 'secondary' : 'primary')} type="button" onClick={() => next('sample')} disabled={!valid || busy}>Play sample quiz</button>
          </>}
          {(stage !== 4 || hasSarvam) && <button className="button primary" disabled={!valid || busy}>{stage === 4 ? busy ? 'Loading…' : 'Generate quiz with Sarvam' : stage === 3 && !hasTasks ? 'Skip for now' : 'Next'} <ArrowRight size={17} /></button>}
        </div>
      </div>
    </form>
  </section>;
}

export function Warmup({ translation, originalLanguage, questions, index, result, credits, score, source, check, next, busy }: {
  translation: TranslationOptions; originalLanguage: Language; questions: QuizQuestion[]; index: number; result: QuizResult | undefined; credits: number; score: number;
  source: 'sample' | 'sarvam'; check: (answer: number) => void; next: () => void; busy: boolean;
}) {
  const question = questions[index];
  const copy = useTranslation(result ? [{ text: result.explanation, source: originalLanguage }] : [], translation);
  return <section className="flow-card quest">
    <div className="flow-heading quest-heading">
      <div><span className="eyebrow"><Zap size={15} /> {source === 'sample' ? 'SAMPLE WARM-UP' : 'WARM-UP GAME'}</span><h1>PrepRoom Quest</h1><p>Every correct answer earns a hint coin for your interview.</p></div>
      <div className="task-actions" role="status"><span className="sample-badge">Score {score}/{questions.length}</span><span className="credit"><Coins size={18} /> {credits} {credits === 1 ? 'hint coin' : 'hint coins'}</span></div>
    </div>
    <ol className="quest-map" aria-label="Quest progress">
      {questions.map((item, i) => <li key={item.id} aria-current={i === index ? 'step' : undefined} className={i < index || (i === index && result) ? 'done' : ''}>
        <span aria-hidden="true">{i < index || (i === index && result) ? <Check size={16} /> : i === questions.length - 1 ? <Flag size={16} /> : i + 1}</span>
        <small>Challenge {i + 1}</small>
      </li>)}
    </ol>
    <div className="quest-card" key={question.id} aria-busy={busy}>
      <div className="eyebrow">Challenge {index + 1} of {questions.length}</div>
      <h2 className="quiz-question" tabIndex={-1}>{question.text}</h2>
      {question.context && <details className="task-context"><summary>Review assignment context</summary><p>{question.context}</p></details>}
      <div className="option-list" role="group" aria-label="Challenge answers">{question.options.map((option, i) =>
        <button type="button" key={i} disabled={Boolean(result) || busy} onClick={() => check(i)}
          className={`choice quiz-option ${result?.correct === i ? 'correct' : result?.choice === i ? 'incorrect' : ''}`}>
          <span className="option-letter">{String.fromCharCode(65 + i)}</span><span>{option}</span>
          {result?.correct === i && <Check size={17} className="correct-mark" aria-label="Correct answer" />}
        </button>,
      )}</div>
      {busy && <p className="assignment-note" role="status">Checking your answer…</p>}
      {result && <>
        <div className={'quiz-explanation ' + (result.correct === result.choice ? 'earned' : '')} role="status"><strong>{result.correct === result.choice ? 'Correct! You earned a hint coin.' : 'Incorrect. Here’s the correct approach.'}</strong><span>{copy.read(result.explanation, originalLanguage)}</span></div>
        {copy.controls}
        <div className="flow-actions end"><button className="button primary" autoFocus onClick={next}>{index === questions.length - 1 ? 'View quiz results' : 'Next challenge'} <ArrowRight size={17} /></button></div>
      </>}
    </div>
  </section>;
}

export function QuestResults({ results, total, credits, next }: {
  results: QuizResult[]; total: number; credits: number; next: () => void;
}) {
  const score = results.filter(result => result.choice === result.correct).length;
  const topics = [...new Set(results.filter(result => result.choice !== result.correct).map(result => result.topic))];
  return <section className="flow-card">
    <div className="flow-heading"><span className="eyebrow"><Flag size={15} /> PREPROOM QUEST</span><h1>Your quiz results</h1></div>
    <dl className="quest-results">
      <div><dt>Quiz score</dt><dd>{score}/{total}</dd></div>
      <div><dt>Credits earned</dt><dd>+{score}</dd></div>
      <div><dt>Hint coin balance</dt><dd>{credits}</dd></div>
    </dl>
    <div className="quest-revision"><h2>Topics to revise</h2>
      {topics.length ? <ul>{topics.map(topic => <li key={topic}>{topic}</li>)}</ul> : <p>No missed topics. You answered every question correctly.</p>}
    </div>
    <div className="flow-actions end"><button className="button primary" onClick={next}>Continue to Interview <ArrowRight size={17} /></button></div>
  </section>;
}

export function Briefing({ setup, credits, demo, start, busy, sarvamConfigured }: { setup: Setup; credits: number; demo: boolean; sarvamConfigured?: boolean; start: (mode: 'sample' | 'sarvam') => void; busy: boolean }) {
  const hasSarvam = sarvamConfigured !== false;
  return <section className="flow-card">
    <div className="flow-heading"><span className="eyebrow"><ListChecks size={16} /> INTERVIEW BRIEFING</span><h1>Before you go in</h1><p>Review your setup and meet your virtual interviewer.</p></div>
    <ScenarioSummary setup={setup} />
    <div className="brief-list">
      <div><Mic size={21} /><span><strong>Practice at your own pace</strong><small>Answer out loud or type. You can pause or end the interview to review your answers.</small></span></div>
      <div><Coins size={21} /><span><strong>{credits} hint {credits === 1 ? 'coin' : 'coins'} available</strong><small>{demo ? 'This sample session includes one coin to try.' : 'You can spend one coin per question for a suggestion.'}</small></span></div>
      <div><Sparkles size={21} /><span><strong>Question generation</strong><small>{hasSarvam ? 'Sarvam receives your setup, confirmed assignment, and submitted answers to generate the next question. Sample interviews and feedback use built-in rules.' : 'Live question generation needs a Sarvam API key on the server. You can start a sample interview with your current setup.'}</small></span></div>
    </div>
    {busy && <p className="quiz-explanation" role="status">Preparing your interview questions…</p>}
    <div className="flow-actions end">
      <button className={'button ' + (demo || !hasSarvam ? 'primary' : 'secondary')} onClick={() => start('sample')} disabled={busy}>{demo ? 'Enter interview room' : 'Start sample interview'}{(demo || !hasSarvam) && <ArrowRight size={17} />}</button>
      {hasSarvam && <button className={'button ' + (demo ? 'secondary' : 'primary')} onClick={() => start('sarvam')} disabled={busy}>Generate with Sarvam <ArrowRight size={17} /></button>}
    </div>
  </section>;
}
