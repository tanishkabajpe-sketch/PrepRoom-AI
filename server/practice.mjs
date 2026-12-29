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

const domainFocus = new Map(Object.entries({
  Technical: 'test one hypothesis against a reproducible example',
  'Software Development': 'reproduce the issue and test the smallest affected component',
  Cultural: 'ask the audience what would make the activity welcoming',
  'Event Organizing': 'confirm the audience, venue constraints, and event timeline',
  Management: 'confirm who owns each deliverable and when it is due',
  Design: 'validate user needs before selecting a design direction',
  Marketing: 'define the target audience and choose a success metric',
  Finance: 'check the figures and identify the assumptions behind them',
  'Human Resources': 'clarify the people involved and the applicable policy',
  'Engineering & Technology': 'define the problem and test your assumptions',
  'Arts & Humanities': 'support your interpretation with an example from the material',
  'Business & Economics': 'compare the costs, benefits, and assumptions of each option',
  'Science & Mathematics': 'check your assumptions against evidence or a worked example',
  Business: 'compare the constraints and expected outcome of each option',
  Creative: 'clarify the audience and test a draft against the brief',
  Leadership: 'agree on responsibilities and how the team will measure progress',
}));

export function readTaskContext(tasks, legacyTask = '') {
  if (tasks === undefined) return typeof legacyTask === 'string' && legacyTask.length <= 3500 ? legacyTask.trim() : null;
  if (!Array.isArray(tasks) || tasks.length > 5 || !tasks.every(task => typeof task === 'string' && task.length <= 3500)) return null;
  const descriptions = tasks.map(task => task.trim()).filter(Boolean);
  return descriptions.length > 1
    ? descriptions.map((task, index) => `Task ${index + 1}: ${task}`).join('\n\n')
    : descriptions[0] ?? '';
}

export function makeWarmup(domain, task) {
  if (!domain) return warmup;
  const focus = domainFocus.get(domain) ?? 'clarify what success looks like before choosing an approach';
  const domainQuestion = {
    id: 'domain',
    text: `What is a useful first step when explaining your approach to a ${domain} problem?`,
    options: ['Commit to the first solution that comes to mind', `Explain how you would ${focus}`, 'Describe the tools you know and move on', 'Wait until the end to mention the goal'],
    correct: 1,
    explanation: `For ${domain}, a practical starting point is to ${focus}.`,
  };
  const taskQuestion = {
    id: 'assignment',
    text: `How should you connect your assignment to your ${domain} interview answer?`,
    context: task,
    options: ['Read the assignment aloud without explaining your approach', 'Describe a past project without referring to the brief', `Identify the assignment’s requirements, then show how you would ${focus}`, 'Start with the final result and omit your decisions'],
    correct: 2,
    explanation: 'Pick a concrete requirement from the assignment. Explain how it informs your approach and how you would check the result.',
  };
  return [warmup[0], domainQuestion, task ? taskQuestion : warmup[2]];
}

export function makeSession({ type, role, domain, organization, task, language }) {
  const roleName = role.trim().slice(0, 100);
  const target = organization.trim().slice(0, 100);
  const focus = domainFocus.get(domain);
  const [text, hint] = focus
    ? [`Describe how you would approach a problem in ${domain} as ${roleName}. What would you do first?`, `One way to start is to ${focus}.`]
    : Object.hasOwn(domainPrompt, domain) ? domainPrompt[domain] : domainPrompt.Business;
  if (language === 'Hindi') {
    return {
      opener: { id: 'intro', text: `${target} में ${roleName} की भूमिका या अवसर में आपकी रुचि क्यों है?`, hint: 'इस अवसर से जुड़ा अपना कोई अनुभव या कौशल बताइए।' },
      main: {
        id: task ? 'practice-task' : 'practice',
        text: task ? `${domain} के संदर्भ में आप दिए गए असाइनमेंट पर कैसे काम करेंगे?` : `${domain} में किसी समस्या को हल करने के लिए आप सबसे पहले क्या करेंगे?`,
        hint: 'लक्ष्य बताइए, पहले दो कदम समझाइए और बताइए कि आप नतीजे की जाँच कैसे करेंगे।',
        ...(task && { context: task }),
      },
    };
  }
  const intro = ['Campus club', 'College Club Interview'].includes(type)
    ? `Why would you like to join ${target} as ${roleName}, and what would you bring to the team?`
    : type === 'College Admission Interview'
      ? `Why are you applying to ${target} as a ${roleName}, and what would you like to explore there?`
      : `Tell me a little about yourself and why the ${roleName} opportunity at ${target} interests you.`;
  return {
    opener: { id: 'intro', text: intro, hint: 'Connect one relevant experience or skill to your reason for applying.' },
    main: task
      ? { id: 'practice-task', text: `How would you approach the assignment below in the context of ${domain}?`, hint: focus ? `Start with the assignment’s goal, then explain how you would ${focus}.` : 'State the goal, outline your first two steps, then explain how you would check your result.', context: task }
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
      question, answer, hintUsed, clarity, specificity, structureScore: structure,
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
    { label: 'Structure', score: average('structureScore') },
  ] };
}
