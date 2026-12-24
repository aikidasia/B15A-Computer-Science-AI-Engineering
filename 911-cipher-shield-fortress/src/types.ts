export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type ThreatType =
  | 'safe'
  | 'sqli'
  | 'mitm'
  | 'bruteforce'
  | 'privilege';

export type DefenseAction =
  | 'approve'
  | 'sanitize'
  | 'verify_tls'
  | 'banhammer'
  | 'least_priv';

export interface CertInfo {
  subject: string;
  issuer: string;
  validUntil: string;
  trusted: boolean;
  issueDetail?: string;
}

export interface TrafficPacket {
  id: string;
  label: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'AUTH' | 'IAM';
  senderName: string;
  senderRole: string;
  originIp: string;
  requestRate: string;
  threatType: ThreatType;
  payload: string;
  sanitizedPreview?: string;
  cert: CertInfo;
  permissions: string[];
  safePermissions?: string[];
  passwordStatus?: string;
  clueHint: string;
  explanationOnSuccess: string;
  explanationOnFail: string;
  /** Remaining seconds before packet reaches the fortress core */
  timeRemaining: number;
  maxTime: number;
  /** Lane index 0..3 for canvas visualization */
  lane: number;
  isTutorial?: boolean;
}

export interface IncidentEntry {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  originIp: string;
  kind: 'blocked' | 'approved' | 'breach' | 'banned';
}

export interface GoldBadge {
  id: string;
  name: string;
  subtitle: string;
  tipTitle: string;
  realWorldTip: string;
}

export interface ConceptWizard {
  id: string;
  threatKey: ThreatType | 'welcome';
  badgeLabel: string;
  title: string;
  plainSummary: string;
  howToSpot: string[];
  howToDefend: string;
  realWorldNote: string;
  actionLabel: string;
}

export interface ShiftConfig {
  shift: number;
  title: string;
  subtitle: string;
  targetDefenses: number;
  spawnIntervalSec: number;
  packetDurationSec: number;
  allowedThreats: ThreatType[];
}

export interface SavedProgress {
  schemaVersion: number;
  highScore: number;
  unlockedBadges: string[];
  highestShift: number;
  tutorialCompleted: boolean;
}

export type TutorialStep =
  | 'none'
  | 'inspect_safe'
  | 'approve_safe'
  | 'inspect_sqli'
  | 'sanitize_sqli'
  | 'complete';

export interface GameSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  integrity: number;
  lives: number;
  shift: number;
  shiftProgress: number;
  shiftTarget: number;
  streak: number;
  defendedCount: number;
  breachedCount: number;
  bannedIps: string[];
  paused: boolean;
  tutorialStep: TutorialStep;
  activePacketId: string | null;
  queueCount: number;
  unlockedBadges: string[];
  activeWizardId: string | null;
  tlsWarningOpen: boolean;
  player: {
    role: string;
    rank: string;
  };
}

export interface GameHandle {
  state: GameSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewGame(skipTutorial?: boolean): void;
  selectPacket(id: string): void;
  applyTool(action: DefenseAction): void;
  confirmTlsBlock(): void;
  dismissWizard(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
