import { ArrowRight, Check, Clock3, Coins, Flag, MapPin, RotateCcw, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import events from '../shared/quest-events.json';
import type { Quest, QuestEffect, QuestEventId, QuestOutcome } from './model';
import { useTranslation, type Language, type TranslationOptions } from './Translations';
import { QuestScene, sceneDuration } from './QuestScene';

const reducedMotion = '(prefers-reduced-motion: reduce)';
const outcomeLabels: Record<QuestEffect, string> = {
  countdown: 'Time runs out',
  'visitor-leaves': 'A visitor leaves',
  'task-complete': 'A task gets completed',
  'queue-builds': 'A queue builds',
};

const speakers = ['Anika', 'Rohan', 'Visiting student'];

function ThinkingClock({ deadline }: { deadline: number }) {
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
  useEffect(() => {
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [deadline]);
  const time = [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
  return <div className="quest-thinking">
    <span className="credit" role="timer" aria-label="Thinking time remaining"><Clock3 size={15} /> {time}</span>
    <p className="assignment-note">{seconds ? 'Choose an action whenever you’re ready.' : 'Thinking time is up. You can still choose an action.'}</p>
  </div>;
}

function Consequence({ outcome, action, bestAction, translation, language, eventId, sample, children }: {
  outcome: QuestOutcome; action: string; bestAction: string; translation: TranslationOptions; language: Language; eventId: QuestEventId; sample: boolean; children: ReactNode;
}) {
  const [replayCount, setReplayCount] = useState(0);
  const [ready, setReady] = useState(() => window.matchMedia(reducedMotion).matches);
  const stage = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const copy = useTranslation([
    { text: outcome.consequence, source: language },
    { text: outcome.explanation, source: language },
    { text: bestAction, source: language },
    ...(outcome.dialogue ?? []).map(text => ({ text, source: language })),
  ], translation);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    stage.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    const preference = window.matchMedia(reducedMotion);
    const onMotionChange = () => { if (preference.matches) setReady(true); };
    if (preference.matches) setReady(true);
    const timer = window.setTimeout(() => setReady(true), sceneDuration);
    preference.addEventListener('change', onMotionChange);
    return () => {
      window.clearTimeout(timer);
      preference.removeEventListener('change', onMotionChange);
    };
  }, [replayCount]);

  return <section className="quest-consequence" aria-labelledby="quest-consequence-heading">
    <div className="quest-scene-outcome" ref={stage}>
      <p className="quest-your-action"><strong>Your choice</strong> <span lang={language}>{action}</span></p>
      <QuestScene eventId={eventId} key={replayCount} effect={outcome.effect} settled={ready} sample={sample} />
    </div>
    <h3 id="quest-consequence-heading" ref={heading} tabIndex={-1}>{outcomeLabels[outcome.effect]}</h3>
    <p lang={copy.translated ? translation.target : language}>{copy.read(outcome.consequence, language)}</p>
    {ready && <>
      <div className={'quiz-explanation ' + (outcome.choice === outcome.bestIndex ? 'earned' : '')}>
        <strong>{outcome.choice === outcome.bestIndex ? 'You found the best action' : 'The trade-off'}</strong>
        <p lang={copy.translated ? translation.target : language}>{copy.read(outcome.explanation, language)}</p>
        <p><strong>Best action</strong> <span lang={copy.translated ? translation.target : language}>{copy.read(bestAction, language)}</span></p>
        {copy.controls}
      </div>
      {outcome.dialogue && <section className="quest-dialogue" aria-labelledby="quest-dialogue-heading">
        <h3 id="quest-dialogue-heading">What the students say</h3>
        <ul>{outcome.dialogue.map((line, index) => <li key={index}>
          <span className="quest-speaker-photo" aria-hidden="true" />
          <div><strong>{speakers[index]}</strong>
            <p lang={copy.translated ? translation.target : language}>{copy.read(line, language)}</p>
          </div>
        </li>)}</ul>
      </section>}
      {children}
      <button type="button" className="text-button quest-replay-animation" onClick={() => {
        setReady(false);
        setReplayCount(count => count + 1);
      }}><RotateCcw size={15} /> Replay animation</button>
    </>}
  </section>;
}

export function QuestGame({ quest, outcome, credits, solved, translation, language, choose, replay, next, skip, busy }: {
  quest: Quest; outcome: QuestOutcome | null; credits: number; solved: boolean;
  translation: TranslationOptions; language: Language; choose: (choice: number) => void;
  replay: () => void; next: () => void; skip: () => void; busy: boolean;
}) {
  const { scenario } = quest;
  const event = events[scenario.eventId];
  const [deadline, setDeadline] = useState<number>();
  const [decisionMade, setDecisionMade] = useState(false);
  const firstAction = useRef<HTMLButtonElement>(null);
  const replaying = useRef(false);

  useEffect(() => {
    if (outcome) setDecisionMade(true);
    if (!outcome && replaying.current) {
      replaying.current = false;
      firstAction.current?.focus();
    }
  }, [outcome, deadline]);

  return <section className="flow-card quest">
    <div className="flow-heading quest-heading">
      <div><span className="eyebrow"><Zap size={15} /> {quest.source === 'sample' ? 'SAMPLE SCENARIO' : 'PRACTICE SCENARIO'}</span>
        <h1>PrepRoom Quest</h1><p>Choose an action and see how it plays out.</p>
      </div>
      <div className="task-actions" role="status">
        {solved && <span className="sample-badge"><Check size={14} /> Scenario coin earned</span>}
        <span className="credit"><Coins size={18} /> {credits} {credits === 1 ? 'hint coin' : 'hint coins'}</span>
      </div>
    </div>
    <div className="quest-card">
      <div className="eyebrow">{event.name}</div>
      <h2 className="quiz-question" tabIndex={-1} lang={language}>{scenario.title}</h2>
      <p className="quest-venue-label"><MapPin size={15} /> {event.venue} · {event.theme}</p>
      <p className="quest-situation" lang={language}>{scenario.situation}</p>
      {scenario.context && <details className="task-context"><summary>Review confirmed assignment</summary><p>{scenario.context}</p></details>}
      {!outcome && <>
        <QuestScene eventId={scenario.eventId} sample={quest.source === 'sample'} />
        {deadline === undefined ? <fieldset className="quest-thinking">
          <legend>How much thinking time would you like?</legend>
          <div className="task-actions">{[5, 10].map(minutes =>
            <button key={minutes} type="button" className="button secondary" onClick={() => {
              setDeadline(Date.now() + minutes * 60_000);
              replaying.current = true;
            }}><Clock3 size={16} /> {minutes} minutes</button>)}</div>
        </fieldset> : <>
          {!decisionMade && <ThinkingClock deadline={deadline} />}
          <div className="option-list quest-actions" role="group" aria-label="Scenario action cards">
            {scenario.actions.map((action, index) =>
              <button key={index} type="button" ref={index === 0 ? firstAction : undefined}
                disabled={busy} onClick={() => choose(index)} className="choice quiz-option">
                <span className="option-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
                <span lang={language}>{action}</span>
              </button>)}
          </div>
        </>}
      </>}
      {busy && <p className="assignment-note" role="status">Checking what happens next…</p>}
      {outcome ? <Consequence eventId={scenario.eventId} outcome={outcome} action={scenario.actions[outcome.choice]} sample={quest.source === 'sample'} bestAction={scenario.actions[outcome.bestIndex]} language={language} translation={translation}>
        <div className="flow-actions">
          <button type="button" className="button secondary" onClick={() => { replaying.current = true; replay(); }}><RotateCcw size={16} /> Try another choice</button>
          <button type="button" className="button primary" onClick={next}>Next scenario <ArrowRight size={17} /></button>
        </div>
      </Consequence> : <div className="flow-actions">
        <button type="button" className="button secondary" onClick={skip} disabled={busy}>Skip Quest</button>
      </div>}
    </div>
  </section>;
}

export function QuestResults({ solved, credits, next }: { solved: boolean; credits: number; next: () => void }) {
  return <section className="flow-card">
    <div className="flow-heading"><span className="eyebrow"><Flag size={15} /> PREPROOM QUEST</span>
      <h1>Scenario complete</h1>
      <p>{solved ? 'You found the action that best fit the scenario.' : 'You can use your free hint coin in the interview.'}</p>
    </div>
    <dl className="quest-results">
      <div><dt>Coins earned</dt><dd>{solved ? '+1' : '0'}</dd></div>
      <div><dt>Hint coin balance</dt><dd>{credits}</dd></div>
    </dl>
    <div className="flow-actions end"><button className="button primary" onClick={next}>Continue to Interview <ArrowRight size={17} /></button></div>
  </section>;
}
