import { ArrowLeft, ArrowRight, Building2, Check, ChevronDown, FileText, Lightbulb, ListChecks, Mic, Sparkles, UploadCloud, Zap } from 'lucide-react';
import { useState } from 'react';
import { interviewTypes } from './Landing';
import { roles, type Setup, type QuizQuestion, type QuizResult } from './model';

export function SetupFlow({ stage, setup, change, next, back, busy }: {
  stage: number; setup: Setup; change: (patch: Partial<Setup>) => void; next: () => void; back: () => void; busy: boolean;
}) {
  const [fileError, setFileError] = useState('');
  const [reading, setReading] = useState(false);
  const isClub = setup.type === 'Campus club';
  const headings = [
    ['Choose your interview type', 'Pick the opportunity you want to prepare for.'],
    ['Choose your domain and role', 'We’ll use your selections to shape the practice questions.'],
    [isClub ? 'Tell us about the club' : 'Tell us about the company', 'Give your practice session a little context.'],
    ['Add an interview task', 'Have a prompt you want to practice? Add it here to use it in your session.'],
  ];
  const valid = [Boolean(setup.type), Boolean(setup.domain && setup.role), Boolean(setup.organization.trim()), !reading][stage];
  return <section className="flow-card">
    <div className="flow-heading"><span className="eyebrow">SETUP · {stage + 1} OF 4</span><h1>{headings[stage][0]}</h1><p>{headings[stage][1]}</p></div>
    <form onSubmit={event => { event.preventDefault(); if (valid && !busy) next(); }}>
      {stage === 0 && <div className="option-list">{interviewTypes.map(({ title, description, icon: Icon, color }) =>
        <label className={'choice ' + (setup.type === title ? 'selected' : '')} key={title}>
          <input type="radio" className="visually-hidden" name="interview-type" checked={setup.type === title} onChange={() => change(title === setup.type ? {} : { type: title, domain: '', role: '', organization: '', context: '' })} />
          <span className={'icon-tile ' + color}><Icon size={21} /></span><span className="choice-text"><strong>{title}</strong><small>{description}</small></span><span className="radio-mark">{setup.type === title && <Check size={13} />}</span>
        </label>)}</div>}
      {stage === 1 && <div className="fields">
        <label>Domain<span className="select-wrap"><select value={setup.domain} onChange={event => change({ domain: event.target.value, role: '' })}><option value="" disabled>Select a domain</option>{Object.keys(roles).map(domain => <option key={domain}>{domain}</option>)}</select><ChevronDown size={17} /></span></label>
        <label>Role<span className="select-wrap"><select value={setup.role} disabled={!setup.domain} onChange={event => change({ role: event.target.value })}><option value="" disabled>Select a role</option>{(roles[setup.domain] ?? []).map(role => <option key={role}>{role}</option>)}</select><ChevronDown size={17} /></span></label>
        <label>Experience level<span className="select-wrap"><select value={setup.experience} onChange={event => change({ experience: event.target.value })}>{['Student or fresher', 'Early career (1–3 years)', 'Experienced (4+ years)'].map(level => <option key={level}>{level}</option>)}</select><ChevronDown size={17} /></span></label>
        <label>Question language<span className="select-wrap"><select value={setup.language} onChange={event => change({ language: event.target.value })}><option>English</option><option>Hindi</option></select><ChevronDown size={17} /></span></label>
      </div>}
      {stage === 2 && <div className="fields">
        <label>{isClub ? 'College club name' : 'Company name'}<input required maxLength={100} placeholder={isClub ? 'e.g. Campus Design Society' : 'e.g. Brightside Labs'} value={setup.organization} onChange={event => change({ organization: event.target.value })} /></label>
        <label>{isClub ? 'About the club' : 'About the company'} <small>Optional</small><textarea rows={4} maxLength={1000} placeholder="Add any background you’d like to review in your briefing" value={setup.context} onChange={event => change({ context: event.target.value })} /></label>
        <button type="button" className="text-button" onClick={() => change({ organization: isClub ? 'Campus Design Society' : 'Brightside Labs', context: isClub ? 'Sample student club focused on design and workshops.' : 'Sample software studio building tools for students.' })}><Sparkles size={16} /> Use a sample {isClub ? 'club' : 'company'}</button>
      </div>}
      {stage === 3 && <div className="fields">
        <label className="upload">
          <input type="file" accept=".txt,.md,text/plain,text/markdown" className="visually-hidden" onChange={async event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (!file) return;
            setFileError('');
            if (!/\.(txt|md)$/i.test(file.name) || file.size > 16000) {
              setFileError('Choose a .txt or .md file up to 16 KB.'); return;
            }
            setReading(true);
            try {
              const task = await file.text();
              if (!task.trim() || task.length > 3500) throw new Error('Use a task between 1 and 3,500 characters.');
              change({ task, fileName: file.name });
            } catch (error) {
              setFileError(error instanceof Error ? error.message : 'The file could not be read. You can paste the task below.');
            } finally { setReading(false); }
          }} />
          {setup.fileName ? <FileText size={23} /> : <UploadCloud size={23} />}
          <strong>{reading ? 'Reading file…' : setup.fileName || 'Upload a task'}</strong><span>.txt or .md · up to 3,500 characters</span>
        </label>
        {fileError && <p className="error-text" role="alert">{fileError}</p>}
        <label>{setup.fileName ? 'Task text' : 'Or type your task'} <small>Optional</small><textarea rows={5} maxLength={3500} placeholder="Paste your interview prompt, case study, or assignment here…" value={setup.task} onChange={event => change({ task: event.target.value, fileName: '' })} /></label>
      </div>}
      <div className="flow-actions"><button className="button secondary" type="button" onClick={back} disabled={busy}><ArrowLeft size={17} /> Back</button><button className="button primary" disabled={!valid || busy}>{stage === 3 ? busy ? 'Loading…' : setup.task.trim() ? 'Start warm-up' : 'Skip to warm-up' : 'Continue'} <ArrowRight size={17} /></button></div>
    </form>
  </section>;
}

export function Warmup({ questions, index, choice, result, credits, select, check, next, busy }: {
  questions: QuizQuestion[]; index: number; choice: number | null; result: QuizResult | null; credits: number;
  select: (choice: number) => void; check: () => void; next: () => void; busy: boolean;
}) {
  const question = questions[index];
  return <section className="flow-card">
    <div className="flow-heading"><span className="eyebrow"><Zap size={15} /> MCQ WARM-UP</span><h1>Get into interview mode</h1><p>Earn one hint credit for each correct answer.</p></div>
    <div className="quiz-status"><span>Question {index + 1} of {questions.length}</span><span className="credit"><Lightbulb size={16} /> {credits} {credits === 1 ? 'credit' : 'credits'}</span></div>
    <div className="quiz-progress" aria-hidden="true">{questions.map((item, i) => <span key={item.id} className={i <= index ? 'filled' : ''} />)}</div>
    <h2 className="quiz-question">{question.text}</h2>
    <div className="option-list">{question.options.map((option, i) =>
      <label key={option} className={`choice quiz-option ${choice === i ? 'selected' : ''} ${result?.correct === i ? 'correct' : result && choice === i ? 'incorrect' : ''}`}>
        <input type="radio" name="quiz-answer" className="visually-hidden" checked={choice === i} disabled={Boolean(result) || busy} onChange={() => select(i)} />
        <span className="option-letter">{String.fromCharCode(65 + i)}</span><span>{option}</span>
      </label>,
    )}</div>
    {result && <div className="quiz-explanation" role="status"><strong>{result.correct === choice ? 'Correct! You earned a hint credit.' : 'Good practice. Here’s the correct approach.'}</strong><span>{result.explanation}</span></div>}
    <div className="flow-actions end"><button className="button primary" disabled={choice === null || busy} onClick={result ? next : check}>{result ? index === questions.length - 1 ? 'View briefing' : 'Next question' : busy ? 'Checking…' : 'Check answer'} <ArrowRight size={17} /></button></div>
  </section>;
}

export function Briefing({ setup, credits, demo, start, busy }: { setup: Setup; credits: number; demo: boolean; start: (mode: 'sample' | 'sarvam') => void; busy: boolean }) {
  return <section className="flow-card">
    <div className="flow-heading"><span className="eyebrow"><ListChecks size={16} /> INTERVIEW BRIEFING</span><h1>Before you go in</h1><p>Review your setup and meet your virtual interviewer.</p></div>
    <div className="brief-profile"><span className="icon-tile purple"><Building2 size={23} /></span><div><strong>{setup.role}</strong><p>{setup.organization} · {setup.type} · {setup.domain}</p><p>{setup.experience} · {setup.language}</p>{setup.context && <p>{setup.context}</p>}</div></div>
    {setup.task && <details className="task-context"><summary>Review your interview task</summary><p>{setup.task}</p></details>}
    <div className="brief-list">
      <div><Mic size={21} /><span><strong>Three practice questions</strong><small>Answer out loud or type. Maya’s follow-up will adapt to your answer.</small></span></div>
      <div><Lightbulb size={21} /><span><strong>{credits} hint {credits === 1 ? 'credit' : 'credits'} available</strong><small>{demo ? 'This sample session includes one credit to try.' : 'You can spend one credit per question for a suggestion.'}</small></span></div>
      <div><Sparkles size={21} /><span><strong>Question generation</strong><small>Sarvam receives your interview setup and task text to generate the first two questions. The adaptive follow-up and feedback use built-in rules.</small></span></div>
    </div>
    {busy && <p className="quiz-explanation" role="status">Preparing your interview questions…</p>}
    <div className="flow-actions end">
      <button className={'button ' + (demo ? 'primary' : 'secondary')} onClick={() => start('sample')} disabled={busy}>{demo ? 'Enter interview room' : 'Start sample interview'}{demo && <ArrowRight size={17} />}</button>
      <button className={'button ' + (demo ? 'secondary' : 'primary')} onClick={() => start('sarvam')} disabled={busy}>Generate with Sarvam <ArrowRight size={17} /></button>
    </div>
  </section>;
}
