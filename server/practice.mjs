export const warmup = [
  {
    id: 'structure',
    text: 'Which framework is best for answering “Tell me about a time you faced a challenge”?',
    options: ['SWOT — Strengths, Weaknesses, Opportunities, Threats', 'STAR — Situation, Task, Action, Result', 'SMART — Specific, Measurable, Achievable, Relevant, Time-bound', 'The 5 Whys — asking why repeatedly'],
    correct: 1,
    explanation: 'STAR gives your example a clear beginning, explains what you did, and ends with the outcome.',
  },
  {
    id: 'question',
    text: 'What should you do first when an interview question is unclear?',
    options: ['Answer the question you prepared for', 'List everything you know about the topic', 'Ask a short clarifying question', 'Wait silently for the interviewer to move on'],
    correct: 2,
    explanation: 'A focused clarifying question helps you confirm what the interviewer is asking before you answer.',
  },
  {
    id: 'impact',
    text: 'What makes “I improved our onboarding process” a stronger interview answer?',
    options: ['A specific change you made and the outcome you observed', 'A longer description of the team', 'More industry jargon', 'A list of every meeting you attended'],
    correct: 0,
    explanation: 'Describe the action you personally took and a measurable or observable result.',
  },
];

const domainPrompt = {
  Technology: ['How did you decide which part of a technical problem to investigate first?', 'Explain how you checked your assumptions and verified the outcome.'],
  Design: ['How have you used feedback to improve a design decision?', 'Describe the original choice, the feedback you heard, and what changed.'],
  Business: ['How did you decide what to prioritize when you had competing deadlines?', 'Name the criteria you used and how you communicated the trade-off.'],
  'Campus & Community': ['How have you kept a group organized when people had different priorities?', 'Describe how you made responsibilities clear and how the group responded.'],
};

export function makeSession({ type, role, domain, organization, task }) {
  const roleName = role.trim().slice(0, 100);
  const target = organization.trim().slice(0, 100);
  const activity = task.trim().slice(0, 3500);
  const [text, hint] = Object.hasOwn(domainPrompt, domain) ? domainPrompt[domain] : domainPrompt.Business;
  const intro = type === 'Campus club'
    ? `Why would you like to join ${target} as ${roleName}, and what would you bring to the team?`
    : `Tell me a little about yourself and why the ${roleName} opportunity at ${target} interests you.`;
  return {
    opener: { id: 'intro', text: intro, hint: 'Connect one relevant experience or skill to your reason for applying.' },
    main: activity
      ? { id: 'practice-task', text: 'Walk me through how you would approach the interview task you provided.', hint: 'State the goal, outline your first two steps, then explain how you would check your result.', context: activity }
      : { id: 'practice', text, hint },
  };
}

function signals(answer) {
  const words = answer.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu)?.length ?? 0;
  return {
    words,
    specific: /\d|\b(example|measured|using|tested|compared|implemented|surveyed|built)\b/i.test(answer),
    action: /\b(I|my)\b/i.test(answer),
    outcome: /\b(result|outcome|learned|improved|reduced|increased|finished|delivered|achieved|because|so that)\b/i.test(answer),
  };
}

export function makeFollowup(answer, taskBased, language) {
  const { words, action, outcome } = signals(answer);
  if (language === 'Hindi') {
    if (answer.trim().split(/\s+/).length < 18) return {
      id: 'followup', text: 'क्या आप एक उदाहरण देकर बता सकते हैं कि आप सबसे पहले क्या करेंगे और क्यों?',
      hint: 'एक ऐसा कदम बताइए जो आप खुद उठाएँगे और उसे लक्ष्य से जोड़िए।',
    };
    return {
      id: 'followup',
      text: taskBased ? 'आप कैसे पता करेंगे कि आपका तरीका सफल रहा?' : 'नतीजा क्या रहा और आपको कैसे पता चला कि आपका तरीका सफल था?',
      hint: 'अगर संभव हो तो कोई आँकड़ा या प्रगति का स्पष्ट संकेत दीजिए।',
    };
  }
  let text = 'What would you do differently next time, and why?';
  let hint = 'Name one change and the trade-off it would address.';
  if (words < 18 || !action) {
    text = 'Can you give a specific example of what you would do first and explain why?';
    hint = 'Name one action you would personally take and connect it to the goal.';
  } else if (!outcome) {
    text = taskBased ? 'How would you tell whether your approach succeeded?' : 'What was the outcome, and how did you know your approach worked?';
    hint = 'Use a metric if you have one, or give an observable sign of progress.';
  }
  return { id: 'followup', text, hint };
}

export function makeReport(answers) {
  const entries = answers.map(({ question, answer, hintUsed }) => {
    const { words, specific, action, outcome } = signals(answer);
    const clarity = Math.min(100, 42 + Math.min(words, 35));
    const specificity = 40 + (specific ? 40 : 0) + (action ? 12 : 0);
    const structure = 43 + (words >= 18 ? 15 : 0) + (outcome ? 30 : 0) + (action ? 10 : 0);
    return {
      question, answer, hintUsed, clarity, specificity, structure,
      score: Math.round((clarity + specificity + structure) / 3),
      strength: action ? 'You described the example from your own perspective.' : 'You made an initial attempt at explaining your approach.',
      improvement: words < 18
        ? 'Add one concrete example and explain what you did in two or three sentences.'
        : !outcome ? 'Close with the outcome or a way to measure the result.'
        : !specific ? 'Make the answer easier to picture by adding a detail or a measurable result.'
        : 'Make your opening more direct, then give the most relevant detail.',
    };
  });
  const average = key => Math.round(entries.reduce((total, item) => total + item[key], 0) / entries.length);
  return { entries, score: average('score'), metrics: [
    { label: 'Clarity', score: average('clarity') },
    { label: 'Specificity', score: average('specificity') },
    { label: 'Structure', score: average('structure') },
  ] };
}
