import { Check, CirclePlay, Clock3, DoorOpen, UsersRound, Wrench } from 'lucide-react';
import type { CSSProperties } from 'react';
import events from '../shared/quest-events.json';
import type { QuestEffect, QuestEventId } from './model';
import './quest-scene.css';

export const sceneDuration = 3600;

const cast = [
  { part: 'host-man', portrait: 'man host' },
  { part: 'host-woman', portrait: 'woman host' },
  { part: 'guest-one', portrait: 'student visitor' },
  { part: 'guest-two', portrait: 'student visitor' },
  { part: 'guest-three', portrait: 'student visitor' },
  { part: 'guest-four', portrait: 'student visitor' },
];

const scenes = {
  ready: { Icon: CirclePlay, start: 'Demo room', end: 'Demo room' },
  countdown: { Icon: Clock3, start: 'Troubleshooting', end: '00:00 · Time is up' },
  'task-complete': { Icon: Check, start: 'Putting the plan into action', end: 'First task complete' },
  'visitor-leaves': { Icon: DoorOpen, start: 'Discussion underway', end: 'A visitor heads out' },
  'queue-builds': { Icon: UsersRound, start: 'Serving the first group', end: 'Students are still waiting' },
};

const sampleCues: Record<QuestEventId, Record<QuestEffect | 'ready', [string, string]>> = {
  'prototype-demo': {
    ready: ['Prototype screen offline', 'Prototype screen offline'],
    countdown: ['Testing the main screen', '00:00 · Demo delayed'],
    'task-complete': ['Opening the demo recording', 'Recorded demo playing'],
    'queue-builds': ['Laptop demo underway', 'Visitors waiting for the laptop'],
    'visitor-leaves': ['Slides and Q&A', 'A visitor heads out'],
  },
  'coding-workshop': {
    ready: ['Several stations are offline', 'Several stations are offline'],
    countdown: ['Waiting for lab support', 'Practice time lost'],
    'task-complete': ['Pair up and open the starter files', 'Pairs are coding offline'],
    'queue-builds': ['Taking turns at working stations', 'Line at the lab stations'],
    'visitor-leaves': ['Whiteboard lesson underway', 'A student leaves the workshop'],
  },
  'cultural-showcase': {
    ready: ['Opening track unavailable', 'Opening track unavailable'],
    countdown: ['Holding for sound', 'Scheduled opening has passed'],
    'task-complete': ['Stand by for the poetry group', 'Opening act onstage'],
    'queue-builds': ['Sound checks in progress', 'Performers waiting for sound'],
    'visitor-leaves': ['Audience Q&A underway', 'A guest leaves the auditorium'],
  },
};

export function QuestScene({ eventId, effect = 'ready', settled = false, sample }: {
  eventId: QuestEventId; effect?: QuestEffect | 'ready'; settled?: boolean; sample: boolean;
}) {
  const event = events[eventId];
  const { Icon, start, end } = scenes[effect];
  const label = sample ? sampleCues[eventId][effect][settled ? 1 : 0]
    : effect === 'ready' ? event.venue : settled ? end : start;

  return <div className="quest-animation" data-event={eventId} data-effect={effect}
    style={{ '--scene-duration': `${sceneDuration}ms`, '--quest-venue': `url(${event.image})` } as CSSProperties} aria-hidden="true">
    <div className="quest-stage">
      {eventId === 'coding-workshop' && <div className="quest-lab-monitors"><i /><i /><i /><i /><i /><i /></div>}
      {eventId === 'cultural-showcase' && <div className="quest-stage-light" />}
      <div className="quest-display">
        {effect === 'countdown' && !settled ? <Wrench size={16} /> : <Icon size={16} />}
        <span>{label}</span>
        {effect === 'countdown' && <span className="quest-stage-timer"><span /></span>}
      </div>
      {cast.map(({ part, portrait }) => <div className={`quest-cast ${part}`} key={part}>
        <span className="quest-cast-shadow" />
        <span className="quest-cast-sprite" data-character={portrait} />
      </div>)}
      {effect === 'queue-builds' && <span className="quest-stage-sign">{eventId === 'cultural-showcase' ? 'Sound check' : eventId === 'coding-workshop' ? 'Lab queue' : 'Queue'}</span>}
      {effect === 'visitor-leaves' && <span className="quest-stage-sign">Exit</span>}
    </div>
  </div>;
}
