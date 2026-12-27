export type ExperienceLevel = 'fresher' | 'internship' | 'placement' | 'early_career';
export type InterviewDuration = 10 | 20 | 30;
export type OrgCategory = 'company' | 'college_club';
export type InterviewerTone = 'friendly' | 'balanced' | 'challenging';
export type VoiceLanguage = 'en-IN' | 'hinglish' | 'hi-IN';
export type HintTier = 'nudge' | 'structure' | 'opening';
export type QuestionKind = 'core' | 'follow_up';

export interface InterviewTypeOption {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  durationRange: string;
  difficulty: 'Beginner Friendly' | 'Intermediate' | 'Advanced';
  evaluates: string[];
  accent: string;
  icon: string;
}

export interface DomainOption {
  id: string;
  name: string;
  description: string;
  icon: string;
  roles: string[];
  skills: string[];
}

export interface OrgProfilePreset {
  id: string;
  category: OrgCategory;
  name: string;
  tagline: string;
  roleContext: string;
  values: string[];
  typicalFocus: string;
  sampleLabel: string;
}

export interface InterviewerPersona {
  id: string;
  name: string;
  title: string;
  orgTag: string;
  bio: string;
  styleTag: string;
  avatarInitials: string;
  avatarGradient: string;
  greetingTemplate: string;
  recommendedFor: string[];
}

export interface InterviewTaskInput {
  mode: 'generated' | 'typed' | 'uploaded';
  title: string;
  content: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  extractedTopics: string[];
}

export interface WarmupQuestion {
  id: string;
  domainId: string;
  interviewTypeId: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicTag: string;
}

export interface WarmupSubmissionItem {
  questionId: string;
  selectedIndex: number;
  responseTimeSec: number;
}

export interface WarmupResult {
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  bestStreak: number;
  baseCredits: number;
  streakBonus: number;
  speedBonus: number;
  totalCreditsEarned: number;
  breakdown: Array<{
    questionId: string;
    correct: boolean;
    correctIndex: number;
    selectedIndex: number;
    explanation: string;
  }>;
  completedAt: string;
}

export interface QuestionHintPack {
  nudge: string;
  structure: string;
  opening: string;
}

export interface InterviewQuestion {
  id: string;
  index: number;
  kind: QuestionKind;
  parentQuestionId?: string;
  text: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  adaptiveReason?: string;
  expectedKeywords: string[];
  idealAnswer: string;
  hints: QuestionHintPack;
}

export interface HintUsageRecord {
  questionId: string;
  tier: HintTier;
  cost: number;
  text: string;
  usedAt: string;
}

export interface AnswerAttempt {
  questionId: string;
  answerText: string;
  inputMode: 'voice' | 'simulated_voice' | 'text';
  durationSec: number;
  score: number; // 0 to 10
  dimensions: {
    clarity: number;
    depth: number;
    structure: number;
    relevance: number;
  };
  strengths: string[];
  improvements: string[];
  followUpTriggered: boolean;
  submittedAt: string;
}

export interface RetryRecord {
  questionId: string;
  previousScore: number;
  newScore: number;
  delta: number;
  previousAnswer: string;
  newAnswer: string;
  inputMode: 'voice' | 'simulated_voice' | 'text';
  improvementSummary: string;
  strengths: string[];
  improvements: string[];
  retriedAt: string;
}

export interface SessionConfig {
  interviewTypeId: string;
  experienceLevel: ExperienceLevel;
  durationMinutes: InterviewDuration;
  domainId: string;
  role: string;
  focusSkills: string[];
  orgCategory: OrgCategory;
  orgName: string;
  orgRoleContext: string;
  orgValues: string[];
  orgNotes: string;
  orgLink?: string;
  task: InterviewTaskInput;
  personaId: string;
  tone: InterviewerTone;
  language: VoiceLanguage;
}

export interface FeedbackReport {
  sessionId: string;
  generatedAt: string;
  dataSource: 'sample-engine';
  overallScore: number; // 0 to 100
  readinessTier: 'Interview Ready' | 'Strong Foundation' | 'Building Momentum';
  summary: string;
  dimensions: {
    communication: number;
    technicalDepth: number;
    structuredThinking: number;
    confidencePacing: number;
    orgTaskRelevance: number;
  };
  telemetry: {
    questionsAnswered: number;
    totalQuestions: number;
    followUpsHandled: number;
    hintsUsed: number;
    hintsRemaining: number;
    warmupScore: string;
    estimatedWpm: number;
    avgScorePerQuestion: number;
  };
  strengths: string[];
  growthAreas: string[];
  difficultQuestionIds: string[];
  questionReviews: Array<{
    question: InterviewQuestion;
    attempt: AnswerAttempt | null;
    latestRetry: RetryRecord | null;
    effectiveScore: number;
    hintsUsed: HintUsageRecord[];
    flaggedDifficult: boolean;
    flagReasons: string[];
  }>;
}

export interface InterviewSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  dataMode: 'sample';
  config: SessionConfig;
  warmupQuestions: WarmupQuestion[];
  warmupResult: WarmupResult | null;
  quest: PrepRoomQuest | null;
  prepCoins: number;
  hintCredits: number;
  initialBonusClaimed: boolean;
  questions: InterviewQuestion[];
  currentQuestionIndex: number;
  answers: Record<string, AnswerAttempt>;
  hintUsages: HintUsageRecord[];
  retries: Record<string, RetryRecord[]>;
  status: 'setup' | 'warmup' | 'briefing' | 'in_progress' | 'completed';
  startedAt?: string;
  completedAt?: string;
  report: FeedbackReport | null;
}

export const HINT_COSTS: Record<HintTier, number> = {
  nudge: 1,
  structure: 1,
  opening: 2,
};

export const COINS_PER_HINT_CREDIT = 25;

// ============================================================
// PrepRoom Quest (Personalized 3-Challenge Mini-Game)
// ============================================================

export interface MistakeHotspot {
  id: string;
  zone: 'navbar' | 'event_card' | 'cta_button' | 'code_secret' | 'submit_handler' | 'mobile_meta';
  label: string;
  snippet: string;
  isMistake: boolean;
  severity?: 'High' | 'Medium';
  mistakeTitle?: string;
  explanation: string;
  interviewerTip: string;
}

export interface FindMistakeChallenge {
  id: string;
  title: string;
  subtitle: string;
  scenario: string;
  maxCoins: number;
  totalMistakes: number;
  hotspots: MistakeHotspot[];
}

export interface WorkflowStep {
  id: string;
  title: string;
  detail: string;
  phaseTag: string;
  correctOrder: number; // 1-based target position
  rationale: string;
}

export interface BuildWorkflowChallenge {
  id: string;
  title: string;
  subtitle: string;
  scenario: string;
  maxCoins: number;
  steps: WorkflowStep[];
  shuffledIds: string[];
}

export interface SimulatorChoice {
  id: string;
  label: string;
  summary: string;
  quality: 'optimal' | 'partial' | 'risky';
  coinsDelta: number;
  meterDelta: {
    stability: number;
    trust: number;
    morale: number;
  };
  outcome: string;
  interviewerInsight: string;
  nextNodeId?: string | null;
}

export interface SimulatorNode {
  id: string;
  stageNumber: number;
  speaker: string;
  speakerRole: string;
  situation: string;
  urgencyTag: string;
  choices: SimulatorChoice[];
}

export interface SituationSimulatorChallenge {
  id: string;
  title: string;
  subtitle: string;
  scenario: string;
  maxCoins: number;
  startNodeId: string;
  nodes: SimulatorNode[];
}

export interface QuestProgressState {
  currentRoom: 1 | 2 | 3 | 4; // 4 = Vault / Reward Summary
  room1: {
    status: 'pending' | 'completed' | 'skipped';
    foundMistakeIds: string[];
    wrongClicks: string[];
    coinsEarned: number;
  };
  room2: {
    status: 'pending' | 'completed' | 'skipped';
    submittedOrder: string[];
    exactMatches: number;
    attempts: number;
    coinsEarned: number;
  };
  room3: {
    status: 'pending' | 'completed' | 'skipped';
    history: Array<{ nodeId: string; choiceId: string; quality: SimulatorChoice['quality']; coinsDelta: number }>;
    meters: { stability: number; trust: number; morale: number };
    coinsEarned: number;
  };
  perfectBonusAwarded: boolean;
  totalCoinsEarned: number;
  skippedAll: boolean;
  completedAt?: string;
}

export interface PrepRoomQuest {
  id: string;
  generatedBy: 'sarvam-105b' | 'sample-fallback';
  modelId: string;
  personalization: {
    interviewType: string;
    domain: string;
    role: string;
    orgName: string;
    taskTitle: string;
    taskSummary: string;
    isDefaultWebClubExample: boolean;
  };
  findMistake: FindMistakeChallenge;
  buildWorkflow: BuildWorkflowChallenge;
  situationSimulator: SituationSimulatorChallenge;
  progress: QuestProgressState;
  createdAt: string;
}
