import { ArrowRight, Check, Coins, Flag, Zap } from 'lucide-react';
import { useTranslation, type Language, type TranslationOptions } from './Translations';
import type { QuizQuestion, QuizResult } from './model';

export function QuizGame({ translation, originalLanguage, questions, index, result, credits, score, source, check, next, skip, busy }: {
  translation: TranslationOptions; originalLanguage: Language; questions: QuizQuestion[]; index: number; result: QuizResult | undefined; credits: number; score: number;
  source: 'sample' | 'sarvam'; check: (answer: number) => void; next: () => void; skip: () => void; busy: boolean;
}) {
  const question = questions[index];
  const copy = useTranslation(result ? [{ text: result.explanation, source: originalLanguage }] : [], translation);
  return <section className="flow-card quest">
    <div className="flow-heading quest-heading">
      <div><span className="eyebrow"><Zap size={15} /> {source === 'sample' ? 'SAMPLE WARM-UP' : 'WARM-UP GAME'}</span><h1>Practice quiz</h1><p>Every correct answer earns a hint coin for your interview.</p></div>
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
      <button className="text-button" type="button" onClick={skip} disabled={busy}>Skip quiz</button>
      {result && <>
        <div className={'quiz-explanation ' + (result.correct === result.choice ? 'earned' : '')} role="status"><strong>{result.correct === result.choice ? 'Correct! You earned a hint coin.' : 'Incorrect. Here’s the correct approach.'}</strong><span>{copy.read(result.explanation, originalLanguage)}</span></div>
        {copy.controls}
        <div className="flow-actions end"><button className="button primary" autoFocus onClick={next}>{index === questions.length - 1 ? 'View quiz results' : 'Next challenge'} <ArrowRight size={17} /></button></div>
      </>}
    </div>
  </section>;
}

export function QuizResults({ results, total, credits, next }: {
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
