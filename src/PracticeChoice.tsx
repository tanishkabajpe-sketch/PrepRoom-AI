import { ArrowLeft, ArrowRight, Clapperboard, ListChecks, MapPin } from 'lucide-react';
import { useState } from 'react';
import events from '../shared/quest-events.json';
import type { PracticeSource, QuestEventId } from './model';

export function PracticeChoice({ startQuiz, startScenario, skip, back, busy, sarvamConfigured }: {
  startQuiz: (source: PracticeSource) => void;
  startScenario: (source: PracticeSource, event: QuestEventId) => void;
  skip: () => void; back: () => void; busy: boolean; sarvamConfigured?: boolean;
}) {
  const [format, setFormat] = useState<'quiz' | 'scenario'>();
  const [event, setEvent] = useState<QuestEventId>();
  const canStart = format === 'quiz' || (format === 'scenario' && event !== undefined);
  const live = sarvamConfigured === true;

  function start(source: PracticeSource) {
    if (format === 'quiz') startQuiz(source);
    else if (format === 'scenario' && event) startScenario(source, event);
  }

  return <section className="flow-card practice-choice">
    <div className="flow-heading">
      <span className="eyebrow">PRE-INTERVIEW PRACTICE</span>
      <h1>Choose your warm-up</h1>
      <p>You start with one hint coin. Earn more as you practice or skip straight to the briefing.</p>
    </div>
    <div className="option-list practice-formats" role="group" aria-label="Practice format">
      <button type="button" className={`choice ${format === 'quiz' ? 'selected' : ''}`}
        aria-pressed={format === 'quiz'} disabled={busy} onClick={() => setFormat('quiz')}>
        <span className="icon-tile purple"><ListChecks size={20} /></span>
        <span className="choice-text"><strong>Quiz</strong><small>Five quick questions. Earn a coin for each correct answer.</small></span>
      </button>
      <button type="button" className={`choice ${format === 'scenario' ? 'selected' : ''}`}
        aria-pressed={format === 'scenario'} disabled={busy} onClick={() => setFormat('scenario')}>
        <span className="icon-tile peach"><Clapperboard size={20} /></span>
        <span className="choice-text"><strong>Scenario challenge</strong><small>Choose an event, step into its venue, and watch your decision play out.</small></span>
      </button>
    </div>
    {format === 'scenario' && <fieldset className="practice-events" disabled={busy}>
      <legend>Choose your event</legend>
      <div className="practice-event-grid">
        {(Object.keys(events) as QuestEventId[]).map(id => {
          const option = events[id];
          return <label key={id} className={`practice-event ${id === event ? 'selected' : ''}`}>
            <input type="radio" name="quest-event" className="visually-hidden" checked={id === event} onChange={() => setEvent(id)} />
            <img src={option.image} alt="" />
            <span className="practice-event-details">
              <strong>{option.name}</strong>
              <small><MapPin size={12} /> {option.venue}</small>
              <small>{option.theme}</small>
            </span>
          </label>;
        })}
      </div>
    </fieldset>}
    {busy && <p className="assignment-note" role="status">Preparing your {format === 'quiz' ? 'quiz' : 'scenario'}…</p>}
    <div className="flow-actions">
      <button type="button" className="button secondary" disabled={busy} onClick={back}><ArrowLeft size={16} /> Back</button>
      <div className="task-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={skip}>Skip warm-up</button>
        {format && <button type="button" className={`button ${live ? 'secondary' : 'primary'}`} disabled={!canStart || busy}
          onClick={() => start('sample')}>Play sample {format === 'quiz' ? 'quiz' : 'scenario'}</button>}
        {format && live && <button type="button" className="button primary" disabled={!canStart || busy}
          onClick={() => start('sarvam')}>Generate {format === 'quiz' ? 'quiz' : 'scenario'} with Sarvam <ArrowRight size={16} /></button>}
      </div>
    </div>
  </section>;
}
