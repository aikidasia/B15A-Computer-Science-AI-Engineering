import EventEmitter from 'eventemitter3';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import {
  ConceptWizard,
  DefenseAction,
  GameSnapshot,
  GoldBadge,
  IncidentEntry,
  SavedProgress,
  ScreenState,
  ThreatType,
  TrafficPacket,
  TutorialStep,
} from './types';
import {
  CONCEPT_WIZARDS,
  GOLD_BADGES,
  PACKET_TEMPLATES,
  PacketTemplate,
  SHIFTS,
  TUTORIAL_SAFE_TEMPLATE,
  TUTORIAL_SQLI_TEMPLATE,
} from './data/content';

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  highScore: 0,
  unlockedBadges: [],
  highestShift: 1,
  tutorialCompleted: false,
};

export interface FeedbackToast {
  title: string;
  body: string;
  kind: 'success' | 'error' | 'info' | 'badge';
  badge?: GoldBadge;
}

export class CipherShieldEngine extends EventEmitter {
  private screen: ScreenState = 'title';
  private score = 0;
  private highScore = 0;
  private integrity = 100;
  private shiftIndex = 0;
  private shiftProgress = 0;
  private streak = 0;
  private defendedCount = 0;
  private breachedCount = 0;

  private packets: TrafficPacket[] = [];
  private activePacketId: string | null = null;
  private incidents: IncidentEntry[] = [];
  private bannedIps: string[] = [];
  private unlockedBadges: Set<string> = new Set();
  private seenConcepts: Set<string> = new Set();

  private activeWizard: ConceptWizard | null = null;
  private tlsWarningPacket: TrafficPacket | null = null;
  private shiftCompleteBanner: { shift: number; title: string; nextTitle: string } | null = null;

  private tutorialStep: TutorialStep = 'none';
  private tutorialCompleted = false;
  private highestShift = 1;
  private manualPause = false;

  private spawnTimer = 0;
  private elapsedSimSec = 0;
  private nextPacketSeq = 1;
  private unsubAutoSave: (() => void) | null = null;

  async initPersistence(): Promise<void> {
    const raw = await loadState<Partial<SavedProgress>>('cipher_shield_save', DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      this.highScore = Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0;
      this.highestShift = Number.isFinite(raw.highestShift) ? Math.max(1, Number(raw.highestShift)) : 1;
      this.tutorialCompleted = Boolean(raw.tutorialCompleted);
      if (Array.isArray(raw.unlockedBadges)) {
        raw.unlockedBadges.forEach((id) => {
          if (typeof id === 'string') this.unlockedBadges.add(id);
        });
      }
    }
    this.unsubAutoSave = registerAutoSave(
      () => ({
        cipher_shield_save: this.buildSaveData(),
      }),
      { intervalMs: 12000 }
    );
    this.emit('state');
  }

  private buildSaveData(): SavedProgress {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.score),
      unlockedBadges: Array.from(this.unlockedBadges),
      highestShift: Math.max(this.highestShift, this.shiftIndex + 1),
      tutorialCompleted: this.tutorialCompleted,
    };
  }

  private persistNow(): void {
    this.highScore = Math.max(this.highScore, this.score);
    this.highestShift = Math.max(this.highestShift, this.shiftIndex + 1);
    void saveState('cipher_shield_save', this.buildSaveData());
  }

  dispose(): void {
    if (this.unsubAutoSave) {
      this.unsubAutoSave();
      this.unsubAutoSave = null;
    }
  }

  startNewGame(skipTutorial = false): void {
    this.screen = 'playing';
    this.score = 0;
    this.integrity = 100;
    this.shiftIndex = 0;
    this.shiftProgress = 0;
    this.streak = 0;
    this.defendedCount = 0;
    this.breachedCount = 0;
    this.packets = [];
    this.activePacketId = null;
    this.incidents = [];
    this.bannedIps = [];
    this.seenConcepts.clear();
    this.activeWizard = null;
    this.tlsWarningPacket = null;
    this.shiftCompleteBanner = null;
    this.manualPause = false;
    this.spawnTimer = 1.2;
    this.elapsedSimSec = 0;

    this.addIncident(
      'Ops Shift Initialized',
      'Oakridge Academy Portal shields online. Monitoring live network traffic.',
      '10.24.0.1',
      'approved'
    );

    if (!skipTutorial) {
      this.tutorialStep = 'inspect_safe';
      this.seenConcepts.add('welcome');
      this.activeWizard = CONCEPT_WIZARDS.welcome;
      const safePkt = this.createPacketFromTemplate(TUTORIAL_SAFE_TEMPLATE, 999, 0, true);
      this.packets.push(safePkt);
    } else {
      this.tutorialStep = 'complete';
      this.spawnNextShiftPacket();
    }

    this.emit('state');
  }

  skipTutorialNow(): void {
    if (this.tutorialStep === 'complete' || this.tutorialStep === 'none') return;
    this.tutorialStep = 'complete';
    this.tutorialCompleted = true;
    this.activeWizard = null;
    this.packets = this.packets.filter((p) => !p.isTutorial);
    if (this.packets.length === 0) {
      this.spawnNextShiftPacket();
    }
    this.activePacketId = this.packets[0]?.id ?? null;
    this.persistNow();
    this.emit('state');
  }

  pause(): void {
    this.manualPause = true;
    this.emit('state');
  }

  resume(): void {
    this.manualPause = false;
    this.emit('state');
  }

  isPaused(): boolean {
    return (
      this.screen !== 'playing' ||
      this.manualPause ||
      this.activeWizard !== null ||
      this.tlsWarningPacket !== null ||
      this.shiftCompleteBanner !== null
    );
  }

  dismissWizard(): void {
    if (!this.activeWizard) return;
    this.activeWizard = null;
    this.emit('sfx', 'click');
    this.emit('state');
  }

  continueNextShift(): void {
    if (!this.shiftCompleteBanner) return;
    this.shiftCompleteBanner = null;
    this.shiftIndex++;
    this.shiftProgress = 0;
    this.integrity = Math.min(100, this.integrity + 15);
    this.packets = [];
    this.activePacketId = null;
    this.spawnTimer = 0.6;
    this.spawnNextShiftPacket();
    this.persistNow();
    this.emit('sfx', 'shield');
    this.emit('state');
  }

  selectPacket(id: string): void {
    const pkt = this.packets.find((p) => p.id === id);
    if (!pkt) return;
    this.activePacketId = id;
    this.emit('sfx', 'click');

    if (this.tutorialStep === 'inspect_safe' && pkt.threatType === 'safe') {
      this.tutorialStep = 'approve_safe';
    } else if (this.tutorialStep === 'inspect_sqli' && pkt.threatType === 'sqli') {
      this.tutorialStep = 'sanitize_sqli';
    }

    this.emit('state');
  }

  applyTool(action: DefenseAction): void {
    if (this.screen !== 'playing' || this.activeWizard || this.tlsWarningPacket || this.shiftCompleteBanner) {
      return;
    }
    const pkt = this.getActivePacket();
    if (!pkt) return;

    // TLS Verifier opens the interactive Secure Warning Block when inspecting a MITM threat!
    if (action === 'verify_tls') {
      if (pkt.threatType === 'mitm') {
        this.tlsWarningPacket = pkt;
        this.emit('sfx', 'tls_warning');
        this.emit('state');
        return;
      }
      // Used TLS Verifier on a non-MITM packet
      this.handleWrongTool(
        pkt,
        pkt.cert.trusted
          ? 'This packet already has a valid EduTrust Root CA certificate! Check the query, login rate, or permissions instead.'
          : 'Check another defense tool for this threat!'
      );
      return;
    }

    const expected = this.expectedActionFor(pkt.threatType);
    if (action === expected) {
      this.resolveSuccess(pkt, action);
    } else {
      const hint = this.buildWrongToolHint(pkt, action);
      this.handleWrongTool(pkt, hint);
    }
  }

  confirmTlsBlock(): void {
    if (!this.tlsWarningPacket) return;
    const pkt = this.tlsWarningPacket;
    this.tlsWarningPacket = null;
    this.resolveSuccess(pkt, 'verify_tls');
  }

  cancelTlsWarning(): void {
    if (!this.tlsWarningPacket) return;
    this.tlsWarningPacket = null;
    this.emit('sfx', 'click');
    this.emit('state');
  }

  private expectedActionFor(type: ThreatType): DefenseAction {
    switch (type) {
      case 'safe':
        return 'approve';
      case 'sqli':
        return 'sanitize';
      case 'mitm':
        return 'verify_tls';
      case 'bruteforce':
        return 'banhammer';
      case 'privilege':
        return 'least_priv';
    }
  }

  private buildWrongToolHint(pkt: TrafficPacket, chosen: DefenseAction): string {
    if (pkt.threatType === 'safe') {
      return `Hold on! ${pkt.senderName} is a legitimate user with valid TLS and clean inputs. Use APPROVE SAFE!`;
    }
    if (chosen === 'approve') {
      return `Alert! ${pkt.explanationOnFail}`;
    }
    return `Not quite the right tool for ${pkt.label}. Clue: ${pkt.clueHint}`;
  }

  private handleWrongTool(pkt: TrafficPacket, message: string): void {
    this.streak = 0;

    // During tutorial, guide gently without punishing integrity or removing packet
    if (pkt.isTutorial) {
      this.emit('sfx', 'tls_warning');
      this.emit('toast', {
        title: 'Try Again — Check the Clue!',
        body: message,
        kind: 'info',
      } as FeedbackToast);
      this.emit('state');
      return;
    }

    // If they mistakenly approved a threat, it breaches immediately!
    if (pkt.threatType !== 'safe' && message.startsWith('Alert!')) {
      this.triggerBreach(pkt, message);
      return;
    }

    // Mild penalty for using wrong tool on a safe request or mismatched defense tool
    this.integrity = Math.max(0, this.integrity - 8);
    this.emit('sfx', 'breach');
    this.emit('vfx', 'breach');
    this.emit('toast', {
      title: 'Wrong Defense Tool (-8% Integrity)',
      body: message,
      kind: 'error',
    } as FeedbackToast);

    if (this.integrity <= 0) {
      this.triggerGameOver();
    }
    this.emit('state');
  }

  private resolveSuccess(pkt: TrafficPacket, action: DefenseAction): void {
    // Remove resolved packet
    this.packets = this.packets.filter((p) => p.id !== pkt.id);
    this.activePacketId = this.packets[0]?.id ?? null;

    this.defendedCount++;
    this.streak++;
    const bonus = Math.min(100, (this.streak - 1) * 15);
    const points = (pkt.threatType === 'safe' ? 100 : 175) + bonus;
    this.score += points;
    if (this.score > this.highScore) this.highScore = this.score;

    // VFX & SFX
    if (action === 'banhammer') {
      if (!this.bannedIps.includes(pkt.originIp)) {
        this.bannedIps.unshift(pkt.originIp);
      }
      this.emit('sfx', 'banhammer');
      this.emit('vfx', 'banhammer');
      this.addIncident(
        `IP BANNED • ${pkt.originIp}`,
        `Salted SHA-256 enforced & brute-force bot blocked (${pkt.requestRate}).`,
        pkt.originIp,
        'banned'
      );
    } else if (action === 'approve') {
      this.emit('sfx', 'shield');
      this.emit('vfx', 'shield');
      this.addIncident(
        `Approved Safe Traffic`,
        `${pkt.senderName} (${pkt.senderRole}) verified cleanly.`,
        pkt.originIp,
        'approved'
      );
    } else {
      this.emit('sfx', 'shield');
      this.emit('vfx', 'shield');
      const titleMap: Record<DefenseAction, string> = {
        approve: 'Approved',
        sanitize: 'SQL Injection Sanitized',
        verify_tls: 'Untrusted TLS Stream Blocked',
        banhammer: 'IP Banned',
        least_priv: 'Least-Privilege Locked Down',
      };
      this.addIncident(titleMap[action], pkt.explanationOnSuccess, pkt.originIp, 'blocked');
    }

    this.emit('toast', {
      title: `+${points} pts • ${pkt.threatType === 'safe' ? 'Safe Traffic Verified!' : 'Threat Neutralized!'}`,
      body: pkt.explanationOnSuccess,
      kind: 'success',
    } as FeedbackToast);

    // Check Gold Shield Badge Unlocks
    if (pkt.threatType === 'sqli') this.unlockBadge('query_guardian');
    if (pkt.threatType === 'mitm') this.unlockBadge('trust_chain_keeper');
    if (pkt.threatType === 'bruteforce') this.unlockBadge('hash_and_hammer');
    if (pkt.threatType === 'privilege') this.unlockBadge('minimal_access');
    if (this.streak >= 5) this.unlockBadge('streak_sentinel');

    // Handle Tutorial Progression
    if (this.tutorialStep === 'approve_safe' && pkt.isTutorial) {
      this.tutorialStep = 'sanitize_sqli';
      const sqliPkt = this.createPacketFromTemplate(TUTORIAL_SQLI_TEMPLATE, 999, 1, true);
      this.packets.push(sqliPkt);
      this.activePacketId = sqliPkt.id;
      this.triggerConceptWizard('sqli');
      this.emit('state');
      return;
    }

    if (this.tutorialStep === 'sanitize_sqli' && pkt.isTutorial) {
      this.tutorialStep = 'complete';
      this.tutorialCompleted = true;
      this.shiftProgress = 2; // Credit the two tutorial actions toward Shift 1
      this.spawnTimer = 1.0;
      this.persistNow();
      this.emit('state');
      return;
    }

    // Normal Shift Progress
    this.shiftProgress++;
    const currentShift = this.getCurrentShift();
    if (this.shiftProgress >= currentShift.targetDefenses) {
      if (this.shiftIndex + 1 >= SHIFTS.length) {
        this.unlockBadge('fortress_architect');
        this.screen = 'victory';
        this.persistNow();
        this.emit('sfx', 'badge');
        this.emit('vfx', 'badge');
      } else {
        const nextShift = SHIFTS[this.shiftIndex + 1];
        this.shiftCompleteBanner = {
          shift: currentShift.shift,
          title: `${currentShift.title} Cleared!`,
          nextTitle: `${nextShift.title} — ${nextShift.subtitle}`,
        };
        this.persistNow();
        this.emit('sfx', 'badge');
      }
    } else if (this.packets.length === 0) {
      this.spawnTimer = Math.min(this.spawnTimer, 0.9);
    }

    this.emit('state');
  }

  private triggerBreach(pkt: TrafficPacket, customDetail?: string): void {
    this.packets = this.packets.filter((p) => p.id !== pkt.id);
    this.activePacketId = this.packets[0]?.id ?? null;

    if (pkt.threatType === 'safe') {
      // Safe traffic timed out — minor delay penalty
      this.integrity = Math.max(0, this.integrity - 6);
      this.streak = 0;
      this.addIncident(
        'Student Request Timed Out',
        `${pkt.senderName} had to wait too long for portal login (-6% Integrity).`,
        pkt.originIp,
        'breach'
      );
      this.emit('sfx', 'breach');
      this.emit('toast', {
        title: 'Request Timed Out (-6% Integrity)',
        body: `${pkt.senderName}’s safe request waited too long!`,
        kind: 'error',
      } as FeedbackToast);
    } else {
      this.breachedCount++;
      this.streak = 0;
      this.integrity = Math.max(0, this.integrity - 20);
      this.addIncident(
        `BREACH: ${pkt.label}`,
        customDetail ?? pkt.explanationOnFail,
        pkt.originIp,
        'breach'
      );
      this.emit('sfx', 'breach');
      this.emit('vfx', 'breach');
      this.emit('toast', {
        title: 'Portal Breached! (-20% Integrity)',
        body: customDetail ?? pkt.explanationOnFail,
        kind: 'error',
      } as FeedbackToast);
    }

    if (this.integrity <= 0) {
      this.triggerGameOver();
    }
    this.emit('state');
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.activeWizard = null;
    this.tlsWarningPacket = null;
    this.persistNow();
    this.emit('state');
  }

  private unlockBadge(id: string): void {
    if (this.unlockedBadges.has(id)) return;
    const badge = GOLD_BADGES.find((b) => b.id === id);
    if (!badge) return;
    this.unlockedBadges.add(id);
    this.persistNow();
    this.emit('sfx', 'badge');
    this.emit('vfx', 'badge');
    this.emit('toast', {
      title: `Gold Shield Badge: ${badge.name}`,
      body: badge.realWorldTip,
      kind: 'badge',
      badge,
    } as FeedbackToast);
  }

  private triggerConceptWizard(key: string): void {
    if (this.seenConcepts.has(key)) return;
    const wizard = CONCEPT_WIZARDS[key];
    if (!wizard) return;
    this.seenConcepts.add(key);
    this.activeWizard = wizard;
    this.emit('sfx', 'alert');
  }

  private addIncident(
    title: string,
    detail: string,
    originIp: string,
    kind: IncidentEntry['kind']
  ): void {
    const mins = Math.floor(this.elapsedSimSec / 60);
    const secs = Math.floor(this.elapsedSimSec % 60);
    const ts = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    this.incidents.unshift({
      id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: ts,
      title,
      detail,
      originIp,
      kind,
    });
    if (this.incidents.length > 40) this.incidents.pop();
  }

  private createPacketFromTemplate(
    tpl: PacketTemplate,
    durationSec: number,
    lane: number,
    isTutorial = false
  ): TrafficPacket {
    const id = `pkt_${this.nextPacketSeq++}`;
    return {
      id,
      label: tpl.label,
      endpoint: tpl.endpoint,
      method: tpl.method,
      senderName: tpl.senderName,
      senderRole: tpl.senderRole,
      originIp: tpl.originIp,
      requestRate: tpl.requestRate,
      threatType: tpl.threatType,
      payload: tpl.payload,
      sanitizedPreview: tpl.sanitizedPreview,
      cert: { ...tpl.cert },
      permissions: [...tpl.permissions],
      safePermissions: tpl.safePermissions ? [...tpl.safePermissions] : undefined,
      passwordStatus: tpl.passwordStatus,
      clueHint: tpl.clueHint,
      explanationOnSuccess: tpl.explanationOnSuccess,
      explanationOnFail: tpl.explanationOnFail,
      timeRemaining: durationSec,
      maxTime: durationSec,
      lane,
      isTutorial,
    };
  }

  private spawnNextShiftPacket(): void {
    if (this.packets.length >= 4) return;
    const shift = this.getCurrentShift();

    // Ensure players encounter the shift's newly introduced threat early!
    let chosenType: ThreatType;
    if (shift.shift === 1 && !this.seenConcepts.has('mitm') && this.shiftProgress >= 3) {
      chosenType = 'mitm';
    } else if (shift.shift === 2 && !this.seenConcepts.has('bruteforce')) {
      chosenType = 'bruteforce';
    } else if (shift.shift === 3 && !this.seenConcepts.has('privilege')) {
      chosenType = 'privilege';
    } else {
      const pool = shift.allowedThreats;
      // ~32% safe, ~68% threats for lively educational pacing
      if (Math.random() < 0.32) {
        chosenType = 'safe';
      } else {
        const threatsOnly = pool.filter((t) => t !== 'safe');
        chosenType = threatsOnly[Math.floor(Math.random() * threatsOnly.length)] ?? 'sqli';
      }
    }

    const templates = PACKET_TEMPLATES[chosenType];
    const tpl = templates[Math.floor(Math.random() * templates.length)];
    const usedLanes = new Set(this.packets.map((p) => p.lane));
    let lane = 0;
    for (let i = 0; i < 4; i++) {
      if (!usedLanes.has(i)) {
        lane = i;
        break;
      }
    }

    const pkt = this.createPacketFromTemplate(tpl, shift.packetDurationSec, lane, false);
    this.packets.push(pkt);

    if (!this.activePacketId) {
      this.activePacketId = pkt.id;
    }

    if (chosenType !== 'safe' && !this.seenConcepts.has(chosenType)) {
      this.activePacketId = pkt.id;
      this.triggerConceptWizard(chosenType);
    } else if (chosenType === 'bruteforce' || chosenType === 'mitm') {
      this.emit('sfx', 'alert');
    }

    this.emit('state');
  }

  step(dt: number): void {
    if (this.isPaused()) return;
    if (this.tutorialStep !== 'complete' && this.tutorialStep !== 'none') {
      // Tutorial packets don't expire while player reads instructions
      return;
    }

    this.elapsedSimSec += dt;

    // Tick active packets
    const expired: TrafficPacket[] = [];
    for (const pkt of this.packets) {
      pkt.timeRemaining -= dt;
      if (pkt.timeRemaining <= 0) {
        expired.push(pkt);
      }
    }
    for (const pkt of expired) {
      this.triggerBreach(pkt);
      if (this.screen !== 'playing') return;
    }

    // Spawn timer
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const shift = this.getCurrentShift();
      this.spawnNextShiftPacket();
      this.spawnTimer = shift.spawnIntervalSec;
    }

    this.emit('tick');
  }

  sim(seconds: number): void {
    const fixed = 1 / 30;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(fixed, remaining);
      this.step(dt);
      remaining -= dt;
    }
    this.emit('state');
  }

  // Getters for UI & Visualizer
  getCurrentShift() {
    return SHIFTS[Math.min(this.shiftIndex, SHIFTS.length - 1)];
  }

  getPackets(): TrafficPacket[] {
    return this.packets;
  }

  getActivePacket(): TrafficPacket | null {
    return this.packets.find((p) => p.id === this.activePacketId) ?? null;
  }

  getIncidents(): IncidentEntry[] {
    return this.incidents;
  }

  getActiveWizard(): ConceptWizard | null {
    return this.activeWizard;
  }

  getTlsWarningPacket(): TrafficPacket | null {
    return this.tlsWarningPacket;
  }

  getShiftCompleteBanner() {
    return this.shiftCompleteBanner;
  }

  getTutorialStep(): TutorialStep {
    return this.tutorialStep;
  }

  getSnapshot(): GameSnapshot {
    const shift = this.getCurrentShift();
    const badgeCount = this.unlockedBadges.size;
    const rank =
      badgeCount >= 6
        ? 'Fortress Grandmaster'
        : badgeCount >= 4
        ? 'Senior Cyber Architect'
        : badgeCount >= 2
        ? 'Blue-Team Analyst'
        : 'Junior Defender';

    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      integrity: this.integrity,
      lives: Math.ceil(this.integrity / 20),
      shift: shift.shift,
      shiftProgress: this.shiftProgress,
      shiftTarget: shift.targetDefenses,
      streak: this.streak,
      defendedCount: this.defendedCount,
      breachedCount: this.breachedCount,
      bannedIps: [...this.bannedIps],
      paused: this.isPaused(),
      tutorialStep: this.tutorialStep,
      activePacketId: this.activePacketId,
      queueCount: this.packets.length,
      unlockedBadges: Array.from(this.unlockedBadges),
      activeWizardId: this.activeWizard?.id ?? null,
      tlsWarningOpen: this.tlsWarningPacket !== null,
      player: {
        role: 'Blue-Team Architect',
        rank,
      },
    };
  }
}
