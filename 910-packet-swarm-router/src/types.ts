export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';
export type MissionPhase = 'tutorial' | 'dns' | 'routing' | 'complete';

export type NodeRole = 'source' | 'router' | 'dest';

export interface RouterNodeDef {
  id: string;
  label: string;
  role: NodeRole;
  /** Normalized map coordinates (0..1) inside the safe playfield */
  nx: number;
  ny: number;
}

export interface LinkDef {
  id: string;
  from: string;
  to: string;
  /** Max concurrent packets before congestion builds */
  capacity: number;
  /** Seconds for a packet to traverse this link */
  latency: number;
  /** Whether this link is preferred by default at mission start */
  defaultPreferred?: boolean;
  /** Marks undersea cable that can be cut mid-mission */
  isUndersea?: boolean;
}

export interface DnsOption {
  ip: string;
  domain: string;
  org: string;
  isCorrect: boolean;
}

export interface CableCutEvent {
  linkId: string;
  /** Trigger after this many seconds of active routing OR this many packets delivered */
  triggerAfterSec: number;
  triggerAfterAcked: number;
  headline: string;
  description: string;
}

export interface LevelConfig {
  id: number;
  code: string;
  title: string;
  shortName: string;
  domain: string;
  ip: string;
  dnsHint: string;
  dnsOptions: DnsOption[];
  photoKey: string;
  photoPath: string;
  photoTitle: string;
  gridCols: number;
  gridRows: number;
  packetCount: number;
  defaultTcpWindow: number;
  backgroundTrafficRate: number;
  nodes: RouterNodeDef[];
  links: LinkDef[];
  cableCuts: CableCutEvent[];
  introConcept?: ConceptId;
  winTakeaway: string;
}

export type ConceptId =
  | 'welcome'
  | 'dns'
  | 'routing'
  | 'cable_cut'
  | 'tcp_window';

export interface ConceptCard {
  id: ConceptId;
  tag: string;
  title: string;
  body: string;
  takeaway: string;
  nextLabel?: string;
}

export type PacketTileState = 'queued' | 'in_flight' | 'dropped' | 'buffered' | 'acked';

export interface ActivePacket {
  id: number;
  seqNum: number; // 1-based packet number (#1..#N)
  isAck: boolean;
  currentNodeId: string;
  nextNodeId: string;
  linkId: string;
  progress: number; // 0..1 along current link
  visited: string[];
  color: number;
}

export interface LinkRuntime {
  def: LinkDef;
  preferred: boolean;
  cut: boolean;
  load: number; // active packets + background traffic
  bgPulse: number; // synthetic background traffic load
}

export interface SavedProgress {
  schemaVersion: number;
  unlockedLevel: number; // 1..3
  highScore: number;
  bestScores: Record<number, number>;
  tutorialCompleted: boolean;
}

export interface GameRuntimeState {
  screen: ScreenState;
  phase: MissionPhase;
  levelIndex: number;
  levelId: number;
  score: number;
  lives: number;
  dnsResolved: boolean;
  tcpWindow: number;
  ackedCount: number;
  totalPackets: number;
  droppedCount: number;
  inFlightCount: number;
  cutLinks: string[];
  player: {
    x: number;
    y: number;
    tcpWindow: number;
  };
}

export interface GameHandle {
  state: GameRuntimeState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(levelIndex: number): void;
  solveDns(): void;
  setTcpWindow(size: number): void;
  skipTutorial(): void;
  triggerCableCutNow(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
