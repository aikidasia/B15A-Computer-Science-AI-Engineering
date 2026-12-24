export type GameScreen = 'title' | 'playing' | 'gameover';

export type ConceptId =
  | 'branch'
  | 'commit'
  | 'unit_test'
  | 'branch_lock'
  | 'cherry_pick'
  | 'merge_conflict'
  | 'green_release';

export interface ConceptCard {
  id: ConceptId;
  title: string;
  tag: string;
  plainEnglish: string;
  realWorld: string;
}

export interface Developer {
  id: string;
  name: string;
  handle: string;
  initials: string;
  role: string;
  color: string;
}

export type TestStatus = 'untested' | 'running' | 'passed' | 'failed';

export interface DiffLine {
  type: 'add' | 'del' | 'ctx';
  text: string;
}

export interface ConflictHunk {
  id: string;
  title: string;
  leftAuthor: string;
  leftLabel: string;
  leftLines: string[];
  rightAuthor: string;
  rightLabel: string;
  rightLines: string[];
  combinedLines: string[];
  correctChoice: 'left' | 'right' | 'both';
  wrongHintLeft: string;
  wrongHintRight: string;
  wrongHintBoth: string;
}

export interface ConflictSpec {
  filePath: string;
  goalSummary: string;
  hunks: ConflictHunk[];
}

export interface CommitNode {
  id: string;
  hash: string;
  branchId: string;
  parentIds: string[];
  developerId: string;
  message: string;
  filePath: string;
  diff: DiffLine[];
  col: number; // Logical X step on graph
  lane: number; // Logical Y lane (0 = main, positive/negative = feature lanes)
  testStatus: TestStatus;
  testProgress: number; // 0..1 while running
  isBuggy: boolean;
  isHotfix: boolean;
  cherryPickedToMain: boolean;
  isMergeCommit: boolean;
  releaseTag?: string;
  conflict?: ConflictSpec;
  createdAt: number;
}

export interface Branch {
  id: string;
  name: string;
  developerId: string;
  color: string;
  lane: number;
  baseCommitId: string;
  headCommitId: string;
  merged: boolean;
  locked: boolean;
  fixTimer: number; // Seconds until author pushes fix commit
  fixDuration: number;
  isWip: boolean; // Unfinished feature branch (used to highlight cherry-picking hotfix)
  pendingConflict?: ConflictSpec;
}

export interface ScheduledEvent {
  id: string;
  triggerTime: number;
  triggered: boolean;
  type: 'spawn_branch' | 'push_commit';
  branchName: string;
  developerId: string;
  commitMessage: string;
  filePath: string;
  diff: DiffLine[];
  isBuggy?: boolean;
  isHotfix?: boolean;
  isWip?: boolean;
  conflict?: ConflictSpec;
  fixMessage?: string;
  fixDiff?: DiffLine[];
}

export interface SprintConfig {
  sprintNumber: number;
  title: string;
  releaseVersion: string;
  subtitle: string;
  activeDevCount: number;
  targetMerges: number;
  targetHotfixes: number;
  isTutorial: boolean;
  events: ScheduledEvent[];
}

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
  highlightBranchName?: string;
  highlightAction?: 'select' | 'test' | 'merge' | 'cherry_pick' | 'resolve_conflict' | 'ship';
}

export interface EnergyPulse {
  fromCommitId: string;
  toCommitId: string;
  color: string;
  progress: number; // 0..1
}

export interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
}

export interface FloatingToast {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SaveData {
  schemaVersion: number;
  highestSprint: number;
  highScore: number;
  seenConcepts: ConceptId[];
  completedTutorial: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    morale: number;
    sprint: number;
    mergesDone: number;
    targetMerges: number;
    hotfixesDone: number;
    targetHotfixes: number;
    canShip: boolean;
    tutorialStep: number;
    activeModal: string | null;
    player: { selectedCommitId: string | null };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startSprint(sprintNumber: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
