import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { GLOSSARY, GLOSSARY_LIST } from './glossary';
import {
  DEFAULT_AERO,
  DEFAULT_AI,
  DEFAULT_HARDWARE,
  evaluateAero,
  evaluateAiVision,
  evaluateHardware,
  evaluateMesh,
  hasLink,
  INITIAL_MESH_LINKS,
  linkKey,
  MESH_NODES,
} from './simulation';
import { StationUI } from './stationUI';
import { TacticalMapView } from './tacticalMap';
import {
  AeroParams,
  AiVisionParams,
  DroneEntity,
  GameScreen,
  GameStateSnapshot,
  HardwareParams,
  MeshLink,
  MissionSaveRecord,
  PacketPulse,
  StationId,
} from './types';

const DEFAULT_RECORD: MissionSaveRecord = {
  schemaVersion: 1,
  bestScore: 0,
  bestBatteryRemaining: 0,
  missionsCompleted: 0,
};

const TUTORIAL_STEPS = [
  {
    tag: 'STEP 1 OF 3 · WELCOME',
    text: 'Welcome, Chief Systems Engineer! Typhoon Kestrel cut off Harbor Clinic, Beacon Ridge, and Coral Cove. Our goal: calibrate all 4 linked stations so our drone fleet delivers medical aid on a single charge.',
    cta: 'Next: 4 Stations ➜',
  },
  {
    tag: 'STEP 2 OF 3 · LINKED PIPELINE',
    text: 'Watch the top bar: verified outputs flow left to right—Hardware power feeds Aerodynamics, which supports AI Vision and the Mesh Network. Passing each station check earns a +5% Battery Boost!',
    cta: 'Next: Plain-Language Help ➜',
  },
  {
    tag: 'STEP 3 OF 3 · TOOLTIPS & CHECKS',
    text: 'Tap any underlined blue term (like PCB, Lift-to-Drag, or Low-Light Bias) for a plain-language explanation. If a check fails, I’ll highlight the exact bottleneck so you can tune and retry immediately.',
    cta: 'Start Station 01 ✓',
  },
];

const STATION_BRIEFINGS: Record<StationId, { tag: string; text: string }> = {
  1: {
    tag: 'STATION 01 · HARDWARE',
    text: 'Start with Hardware! Size the LiPo battery and PCB power mode so we carry at least 1.2 kg of medicine, keep total takeoff weight under 4.4 kg, and have ≥140 Wh of usable energy for the coastal loop.',
  },
  2: {
    tag: 'STATION 02 · AERODYNAMICS',
    text: 'Great power budget! Now shape the wings for 35-knot typhoon gusts. Keep Airfoil Angle below 10° to avoid stalling, and balance Wingspan + Cruise Speed for both Gust Stability (≥78%) and Range Efficiency (≥75%).',
  },
  3: {
    tag: 'STATION 03 · AI VISION AUDIT',
    text: 'Notice the dark storm clouds over Beacon Ridge and Coral Cove! Right now our CNN was trained on only 15% low-light photos—causing Low-Light Bias. Rebalance the training data, enable Thermal Fusion, and tune the confidence threshold.',
  },
  4: {
    tag: 'STATION 04 · MESH NETWORK',
    text: 'Final step! Tap two nodes on the map (or use Quick Links) so all 3 communities have redundant paths to Base Command. Try "Drop North Buoy" to verify your mesh survives a storm outage without losing signal!',
  },
};

class StormWingApp {
  private screen: GameScreen = 'title';
  private activeStation: StationId = 1;
  private verified: Record<StationId, boolean> = { 1: false, 2: false, 3: false, 4: false };
  private stationIntroduced: Record<StationId, boolean> = { 1: false, 2: false, 3: false, 4: false };
  private batteryBoostCount = 0;

  private hw: HardwareParams = { ...DEFAULT_HARDWARE };
  private aero: AeroParams = { ...DEFAULT_AERO };
  private ai: AiVisionParams = { ...DEFAULT_AI };
  private meshLinks: MeshLink[] = INITIAL_MESH_LINKS.map((l) => ({ ...l }));

  private selectedNodeId: string | null = null;
  private dropoutNodeId: string | null = null;

  private tutorialStep = 0; // 0 = inactive, 1..3 = active onboarding
  private mentorMinimized = false;
  private mentorTone: 'info' | 'warn' | 'success' = 'info';

  // Flight simulation state
  private drones: DroneEntity[] = [];
  private packets: PacketPulse[] = [];
  private deliveredIds = new Set<string>();
  private flightSpeed = 1;
  private batteryRemainingPct = 100;
  private score = 0;
  private paused = false;
  private simTime = 0;
  private packetSpawnAccum = 0;
  private lastRafMs = 0;
  private record: MissionSaveRecord = { ...DEFAULT_RECORD };

  // Subsystems
  private audio = createAudio({ bgmVolume: 0.32, sfxVolume: 0.65, defaultSfxMinGapMs: 35 });
  private audioReady = false;
  private mapView: TacticalMapView;
  private stationUI: StationUI;

  // DOM refs
  private titleOverlay = document.getElementById('title-overlay')!;
  private debriefOverlay = document.getElementById('debrief-overlay')!;
  private glossaryModal = document.getElementById('glossary-modal')!;
  private mentorDock = document.getElementById('mentor-dock')!;
  private mentorTag = document.getElementById('mentor-tag')!;
  private mentorText = document.getElementById('mentor-text')!;
  private mentorActions = document.getElementById('mentor-actions')!;
  private mentorReopen = document.getElementById('btn-mentor-reopen')!;
  private mapBanner = document.getElementById('map-banner')!;
  private batteryFill = document.getElementById('battery-fill')!;
  private batteryPct = document.getElementById('battery-pct')!;
  private hudAided = document.getElementById('hud-aided')!;
  private btnFlightSpeed = document.getElementById('btn-flight-speed')!;
  private btnTopLaunch = document.getElementById('btn-top-launch') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute')!;
  private tooltipEl = document.getElementById('tooltip-popover')!;
  private tooltipTitle = document.getElementById('tooltip-title')!;
  private tooltipBody = document.getElementById('tooltip-body')!;

  constructor() {
    const canvas = document.getElementById('tactical-canvas') as HTMLCanvasElement;
    this.mapView = new TacticalMapView(canvas, (nodeId) => this.handleMapNodeClick(nodeId));

    const stationPanel = document.getElementById('station-panel')!;
    this.stationUI = new StationUI(stationPanel, {
      onHardwareChange: (patch) => {
        this.unlockAudio();
        this.audio.playSfx('tick', { volume: 0.35 });
        this.hw = { ...this.hw, ...patch };
        this.invalidateFrom(1);
        this.refreshUI();
      },
      onAeroChange: (patch) => {
        this.unlockAudio();
        this.audio.playSfx('tick', { volume: 0.35 });
        this.aero = { ...this.aero, ...patch };
        this.invalidateFrom(2);
        this.refreshUI();
      },
      onAiChange: (patch) => {
        this.unlockAudio();
        this.audio.playSfx('click', { volume: 0.5 });
        this.ai = { ...this.ai, ...patch };
        this.invalidateFrom(3);
        this.refreshUI();
      },
      onToggleLink: (a, b) => {
        this.unlockAudio();
        this.toggleMeshLink(a, b);
      },
      onToggleDropout: (nodeId) => {
        this.unlockAudio();
        this.audio.playSfx('click', { volume: 0.55 });
        this.dropoutNodeId = this.dropoutNodeId === nodeId ? null : nodeId;
        this.refreshUI();
      },
      onVerifyStation: (station) => {
        this.unlockAudio();
        this.verifyStation(station);
      },
      onLaunchFleet: () => {
        this.unlockAudio();
        this.launchFleet();
      },
      onShowTerm: (termId, anchor) => this.showTooltip(termId, anchor),
      onHideTerm: () => this.hideTooltip(),
      onAskMentor: () => {
        this.unlockAudio();
        this.audio.playSfx('click');
        const brief = STATION_BRIEFINGS[this.activeStation];
        this.showMentor(brief.tag, brief.text, 'info');
      },
    });

    this.bindChromeEvents();
    this.populateGlossary();
    this.loadAudioAssets();
    this.hydrateRecord();
    this.registerWindowHandle();

    window.addEventListener('resize', () => this.mapView.resize());
    this.refreshUI();

    document.fonts?.ready.then(() => {
      this.mapView.resize();
    });

    this.lastRafMs = performance.now();
    requestAnimationFrame(this.loop);
  }

  private async loadAudioAssets(): Promise<void> {
    await this.audio.load({
      bgm: 'assets/audio/bgm_command.mp3',
      click: 'assets/audio/sfx_click.wav',
      tick: 'assets/audio/sfx_tick.wav',
      lockIn: 'assets/audio/sfx_lock_in.wav',
      warn: 'assets/audio/sfx_warn.wav',
      launch: 'assets/audio/sfx_launch.wav',
      scan: 'assets/audio/sfx_scan.wav',
      deliver: 'assets/audio/sfx_deliver.wav',
      victory: 'assets/audio/sfx_victory.wav',
    });
    this.audioReady = true;
    this.updateMuteIcon();
  }

  private unlockAudio(): void {
    this.audio.unlock();
    if (this.audioReady && !this.audio.isMuted()) {
      this.audio.playBgm('bgm', { loop: true, volume: 0.3, fadeMs: 600 });
    }
  }

  private updateMuteIcon(): void {
    this.btnMute.innerHTML = this.audio.isMuted()
      ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`
      : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
  }

  private async hydrateRecord(): Promise<void> {
    const saved = await loadState<MissionSaveRecord>('stormwing_record_v1', DEFAULT_RECORD);
    if (saved && typeof saved === 'object') {
      this.record = {
        schemaVersion: 1,
        bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
        bestBatteryRemaining: Number.isFinite(saved.bestBatteryRemaining)
          ? saved.bestBatteryRemaining
          : 0,
        missionsCompleted: Number.isFinite(saved.missionsCompleted) ? saved.missionsCompleted : 0,
      };
    }
    const recEl = document.getElementById('title-best-record')!;
    if (this.record.missionsCompleted > 0) {
      recEl.textContent = `MISSIONS COMPLETED: ${this.record.missionsCompleted}  ·  BEST SCORE: ${this.record.bestScore}  ·  MAX RESERVE: ${this.record.bestBatteryRemaining}%`;
      recEl.classList.remove('hidden');
    }
  }

  private bindChromeEvents(): void {
    document.getElementById('btn-start-mission')!.addEventListener('click', () => {
      this.unlockAudio();
      this.audio.playSfx('click');
      this.startMission(true);
    });

    document.getElementById('btn-start-quick')!.addEventListener('click', () => {
      this.unlockAudio();
      this.audio.playSfx('click');
      this.startMission(false);
    });

    // Pipeline navigation buttons
    document.querySelectorAll<HTMLButtonElement>('#pipeline-nav .pipe-node').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.unlockAudio();
        const st = btn.dataset.station;
        if (st === 'launch') {
          this.launchFleet();
          return;
        }
        const id = Number(st) as StationId;
        if (this.canAccessStation(id)) {
          this.audio.playSfx('click');
          this.selectStation(id);
        } else {
          this.audio.playSfx('warn');
          this.showMentor(
            'STATION LOCKED',
            `Verify Station 0${id - 1} first so its engineering parameters flow cleanly into Station 0${id}!`,
            'warn'
          );
        }
      });
    });

    document.getElementById('btn-mentor-close')!.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.mentorMinimized = true;
      this.tutorialStep = 0;
      this.updateMentorVisibility();
    });

    this.mentorReopen.addEventListener('click', () => {
      this.unlockAudio();
      this.audio.playSfx('click');
      this.mentorMinimized = false;
      const brief = STATION_BRIEFINGS[this.activeStation];
      this.showMentor(brief.tag, brief.text, 'info');
    });

    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.unlockAudio();
      this.audio.playSfx('click');
      this.glossaryModal.classList.remove('hidden');
    });

    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.glossaryModal.classList.add('hidden');
    });

    this.glossaryModal.addEventListener('click', (ev) => {
      if (ev.target === this.glossaryModal) {
        this.glossaryModal.classList.add('hidden');
      }
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.audioReady) {
        this.audio.playBgm('bgm', { loop: true, volume: 0.3, fadeMs: 300 });
      }
      this.updateMuteIcon();
    });

    this.btnFlightSpeed.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.flightSpeed = this.flightSpeed === 1 ? 2 : 1;
      this.btnFlightSpeed.textContent = `SPEED ${this.flightSpeed}×`;
    });

    document.getElementById('btn-debrief-tune')!.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.debriefOverlay.classList.add('hidden');
      this.screen = 'playing';
      this.drones = [];
      this.packets = [];
      this.deliveredIds.clear();
      this.batteryRemainingPct = this.getBatteryReservePct();
      this.btnFlightSpeed.classList.add('hidden');
      this.selectStation(1);
      this.showMentor(
        'OPTIMIZATION MODE',
        'Adjust any station to squeeze even more battery efficiency or accuracy, then re-verify and launch again!',
        'info'
      );
      this.refreshUI();
    });

    document.getElementById('btn-debrief-replay')!.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.resetMission(false);
    });

    // Dismiss tooltip when tapping outside
    document.addEventListener('pointerdown', (ev) => {
      const t = (ev.target as HTMLElement)?.closest('[data-term]');
      if (!t) this.hideTooltip();
    });
  }

  private populateGlossary(): void {
    const list = document.getElementById('glossary-list')!;
    list.innerHTML = GLOSSARY_LIST.map(
      (g) => `
      <div class="glossary-item">
        <div class="glossary-item-head">
          <span class="glossary-term">${g.term}</span>
          <span class="glossary-station">${g.station}</span>
        </div>
        <div class="glossary-def">${g.shortDef}</div>
        <div class="glossary-rw"><strong>Real-World Connection:</strong> ${g.realWorld}</div>
      </div>
    `
    ).join('');
  }

  private showTooltip(termId: string, anchor: HTMLElement): void {
    const entry = GLOSSARY[termId];
    if (!entry) return;
    this.tooltipTitle.textContent = entry.term;
    this.tooltipBody.textContent = `${entry.shortDef} ${entry.realWorld}`;
    this.tooltipEl.classList.remove('hidden');

    const rect = anchor.getBoundingClientRect();
    const tipRect = this.tooltipEl.getBoundingClientRect();
    let left = rect.left + rect.width * 0.5 - tipRect.width * 0.5;
    left = Math.max(10, Math.min(window.innerWidth - tipRect.width - 10, left));
    let top = rect.top - tipRect.height - 10;
    if (top < 10) top = rect.bottom + 10;
    this.tooltipEl.style.left = `${Math.round(left)}px`;
    this.tooltipEl.style.top = `${Math.round(top)}px`;
  }

  private hideTooltip(): void {
    this.tooltipEl.classList.add('hidden');
  }

  private startMission(withTutorial: boolean): void {
    document.getElementById('app')!.classList.remove('is-title-screen');
    this.titleOverlay.classList.add('hidden');
    this.debriefOverlay.classList.add('hidden');
    this.screen = 'playing';
    this.activeStation = 1;
    this.mapView.resize();

    if (withTutorial) {
      this.tutorialStep = 1;
      this.renderTutorialStep();
    } else {
      this.tutorialStep = 0;
      this.stationIntroduced[1] = true;
      const b = STATION_BRIEFINGS[1];
      this.showMentor(b.tag, b.text, 'info');
    }
    this.refreshUI();
  }

  private resetMission(withTutorial: boolean): void {
    this.hw = { ...DEFAULT_HARDWARE };
    this.aero = { ...DEFAULT_AERO };
    this.ai = { ...DEFAULT_AI };
    this.meshLinks = INITIAL_MESH_LINKS.map((l) => ({ ...l }));
    this.verified = { 1: false, 2: false, 3: false, 4: false };
    this.stationIntroduced = { 1: false, 2: false, 3: false, 4: false };
    this.batteryBoostCount = 0;
    this.selectedNodeId = null;
    this.dropoutNodeId = null;
    this.drones = [];
    this.packets = [];
    this.deliveredIds.clear();
    this.batteryRemainingPct = 100;
    this.score = 0;
    this.btnFlightSpeed.classList.add('hidden');
    this.startMission(withTutorial);
  }

  private renderTutorialStep(): void {
    const step = TUTORIAL_STEPS[this.tutorialStep - 1];
    if (!step) return;
    this.mentorMinimized = false;
    this.mentorTone = 'info';
    this.mentorTag.textContent = step.tag;
    this.mentorText.textContent = step.text;
    this.mentorActions.innerHTML = `
      <button id="btn-tut-next" class="btn-primary btn-sm" type="button">${step.cta}</button>
      <button id="btn-tut-skip" class="btn-secondary btn-sm" type="button">Skip Guide</button>
    `;
    document.getElementById('btn-tut-next')!.addEventListener('click', () => {
      this.audio.playSfx('click');
      if (this.tutorialStep < TUTORIAL_STEPS.length) {
        this.tutorialStep++;
        this.renderTutorialStep();
      } else {
        this.tutorialStep = 0;
        this.stationIntroduced[1] = true;
        const b = STATION_BRIEFINGS[1];
        this.showMentor(b.tag, b.text, 'info');
      }
    });
    document.getElementById('btn-tut-skip')!.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.tutorialStep = 0;
      this.stationIntroduced[1] = true;
      const b = STATION_BRIEFINGS[1];
      this.showMentor(b.tag, b.text, 'info');
    });
    this.updateMentorVisibility();
  }

  private showMentor(tag: string, text: string, tone: 'info' | 'warn' | 'success'): void {
    this.tutorialStep = 0;
    this.mentorMinimized = false;
    this.mentorTone = tone;
    this.mentorTag.textContent = tag;
    this.mentorText.textContent = text;
    this.mentorActions.innerHTML = '';
    this.updateMentorVisibility();
  }

  private updateMentorVisibility(): void {
    if (this.screen === 'title') {
      this.mentorDock.classList.add('hidden');
      this.mentorReopen.classList.add('hidden');
      return;
    }
    this.mentorDock.classList.toggle('is-warning', this.mentorTone === 'warn');
    this.mentorDock.classList.toggle('is-success', this.mentorTone === 'success');
    if (this.mentorMinimized) {
      this.mentorDock.classList.add('hidden');
      this.mentorReopen.classList.remove('hidden');
    } else {
      this.mentorDock.classList.remove('hidden');
      this.mentorReopen.classList.add('hidden');
    }
  }

  private canAccessStation(id: StationId): boolean {
    if (id === 1) return true;
    return this.verified[(id - 1) as StationId];
  }

  private selectStation(id: StationId): void {
    this.activeStation = id;
    this.selectedNodeId = null;
    if (id !== 4) {
      this.dropoutNodeId = null;
    }
    if (!this.stationIntroduced[id] && this.tutorialStep === 0) {
      this.stationIntroduced[id] = true;
      const b = STATION_BRIEFINGS[id];
      this.showMentor(b.tag, b.text, 'info');
    }
    this.refreshUI();
  }

  private invalidateFrom(station: StationId): void {
    for (let s = station; s <= 4; s++) {
      this.verified[s as StationId] = false;
    }
  }

  private getBatteryReservePct(): number {
    return 100 + this.batteryBoostCount * 5;
  }

  private handleMapNodeClick(nodeId: string): void {
    if (this.screen !== 'playing' || this.activeStation !== 4) return;
    this.unlockAudio();
    this.audio.playSfx('click', { volume: 0.55 });

    if (!this.selectedNodeId) {
      this.selectedNodeId = nodeId;
      this.refreshUI();
      return;
    }
    if (this.selectedNodeId === nodeId) {
      this.selectedNodeId = null;
      this.refreshUI();
      return;
    }
    const a = this.selectedNodeId;
    this.selectedNodeId = null;
    this.toggleMeshLink(a, nodeId);
  }

  private toggleMeshLink(a: string, b: string): void {
    if (a === b) return;
    const key = linkKey(a, b);
    if (hasLink(this.meshLinks, a, b)) {
      this.meshLinks = this.meshLinks.filter((l) => linkKey(l.a, l.b) !== key);
    } else {
      this.meshLinks = [...this.meshLinks, { a, b }];
    }
    this.audio.playSfx('click', { volume: 0.55 });
    this.verified[4] = false;
    this.refreshUI();
  }

  public verifyStation(station: StationId): boolean {
    const hwMetrics = evaluateHardware(this.hw);
    const aeroMetrics = evaluateAero(this.aero, hwMetrics);
    const aiMetrics = evaluateAiVision(this.ai);
    const meshMetrics = evaluateMesh(this.meshLinks);

    let passed = false;
    let hint: string | null = null;
    if (station === 1) {
      passed = hwMetrics.passed;
      hint = hwMetrics.hint;
    } else if (station === 2) {
      passed = aeroMetrics.passed;
      hint = aeroMetrics.hint;
    } else if (station === 3) {
      passed = aiMetrics.passed;
      hint = aiMetrics.hint;
    } else {
      passed = meshMetrics.passed;
      hint = meshMetrics.hint;
    }

    if (!passed) {
      this.audio.playSfx('warn');
      this.showMentor(
        `CHECK FAILED · STATION 0${station}`,
        hint || 'Adjust the highlighted control and try verifying again.',
        'warn'
      );
      this.refreshUI();
      return false;
    }

    const wasNew = !this.verified[station];
    this.verified[station] = true;
    if (wasNew && this.batteryBoostCount < 4) {
      this.batteryBoostCount++;
    }
    this.batteryRemainingPct = this.getBatteryReservePct();
    this.audio.playSfx('lockIn');

    if (station < 4) {
      const next = (station + 1) as StationId;
      this.activeStation = next;
      this.stationIntroduced[next] = true;
      const b = STATION_BRIEFINGS[next];
      this.showMentor(
        `STATION 0${station} LOCKED · +5% BATTERY BOOST!`,
        `Verified parameters passed forward! ${b.text}`,
        'success'
      );
    } else {
      this.dropoutNodeId = null;
      this.showMentor(
        'ALL 4 STATIONS VERIFIED · READY FOR LAUNCH!',
        'Hardware, Aerodynamics, AI Vision, and Mesh Routing are all green! Hit "LAUNCH AUTONOMOUS FLEET" to dispatch our rescue drones.',
        'success'
      );
    }

    this.refreshUI();
    return true;
  }

  public launchFleet(): boolean {
    if (!(this.verified[1] && this.verified[2] && this.verified[3] && this.verified[4])) {
      this.audio.playSfx('warn');
      return false;
    }
    if (this.screen === 'flying') return false;

    this.screen = 'flying';
    this.dropoutNodeId = null;
    this.selectedNodeId = null;
    this.deliveredIds.clear();
    this.packets = [];
    this.batteryRemainingPct = this.getBatteryReservePct();
    this.btnFlightSpeed.classList.remove('hidden');
    this.audio.playSfx('launch');

    const base = MESH_NODES[0];
    const communities = MESH_NODES.filter((n) => n.kind === 'community');
    this.drones = communities.map((c, idx) => ({
      id: `drone_${idx + 1}`,
      name: `StormWing-${idx + 1}`,
      targetCommunityId: c.id,
      x: base.x,
      y: base.y,
      angle: Math.atan2(c.y - base.y, c.x - base.x),
      phase: 'outbound',
      progress: 0,
      scanTimer: 0,
      detected: false,
      delivered: false,
      gustOffset: idx * 2.1,
    }));

    this.showMentor(
      'AUTONOMOUS FLIGHT ACTIVE',
      'Fleet airborne! Watch the drones slice through 35-knot gusts, scan storm zones with your audited CNN, relay mesh packets, and drop medical aid.',
      'info'
    );
    this.refreshUI();
    return true;
  }

  private stepFlight(dt: number): void {
    const scaledDt = dt * this.flightSpeed;
    const hwMetrics = evaluateHardware(this.hw);
    const aeroMetrics = evaluateAero(this.aero, hwMetrics);
    const aiMetrics = evaluateAiVision(this.ai);
    const meshMetrics = evaluateMesh(this.meshLinks);

    const base = MESH_NODES[0];
    const nodeMap = new Map(MESH_NODES.map((n) => [n.id, n]));

    // Drain battery proportionally to efficiency & hardware budget
    const drainPerSec = Math.max(2.6, 5.4 - (aeroMetrics.rangeEfficiency - 70) * 0.055 - (hwMetrics.powerBudgetWh - 140) * 0.015);
    this.batteryRemainingPct = Math.max(8, this.batteryRemainingPct - drainPerSec * scaledDt);

    // Spawn periodic telemetry packets along active mesh links
    this.packetSpawnAccum += scaledDt;
    if (this.packetSpawnAccum >= 0.35 && this.meshLinks.length > 0) {
      this.packetSpawnAccum = 0;
      const link = this.meshLinks[Math.floor(Math.random() * this.meshLinks.length)];
      const rev = Math.random() > 0.5;
      this.packets.push({
        fromId: rev ? link.b : link.a,
        toId: rev ? link.a : link.b,
        t: 0,
        color: '#34d399',
      });
    }

    for (let i = this.packets.length - 1; i >= 0; i--) {
      this.packets[i].t += scaledDt * 1.45;
      if (this.packets[i].t >= 1) {
        this.packets.splice(i, 1);
      }
    }

    let allComplete = true;
    const travelSpeed = 0.24 + (this.aero.cruiseSpeedKts - 24) * 0.004;
    const gustAmp = Math.max(0.003, (100 - aeroMetrics.flightStability) * 0.00045);

    for (const d of this.drones) {
      const target = nodeMap.get(d.targetCommunityId)!;
      if (d.phase === 'outbound') {
        allComplete = false;
        d.progress = Math.min(1, d.progress + travelSpeed * scaledDt);
        const sway = Math.sin(this.simTime * 5 + d.gustOffset) * gustAmp;
        d.x = base.x + (target.x - base.x) * d.progress + sway;
        d.y = base.y + (target.y - base.y) * d.progress - sway * 0.6;
        d.angle = Math.atan2(target.y - base.y, target.x - base.x);
        if (d.progress >= 1) {
          d.phase = 'scanning';
          d.scanTimer = 0;
          this.audio.playSfx('scan', { volume: 0.45 });
        }
      } else if (d.phase === 'scanning') {
        allComplete = false;
        d.scanTimer += scaledDt;
        d.x = target.x + Math.cos(this.simTime * 3 + d.gustOffset) * 0.012;
        d.y = target.y + Math.sin(this.simTime * 3 + d.gustOffset) * 0.012;
        if (d.scanTimer >= 1.4) {
          d.detected = true;
          d.phase = 'delivering';
          d.scanTimer = 0;
          this.deliveredIds.add(target.id);
          this.audio.playSfx('deliver', { volume: 0.65 });
          // Burst emerald packets along mesh
          for (const l of this.meshLinks.slice(0, 4)) {
            this.packets.push({ fromId: l.b, toId: l.a, t: 0, color: '#38bdf8' });
          }
          this.refreshHeaderAndHud();
        }
      } else if (d.phase === 'delivering') {
        allComplete = false;
        d.scanTimer += scaledDt;
        if (d.scanTimer >= 0.9) {
          d.delivered = true;
          d.phase = 'returning';
          d.progress = 0;
        }
      } else if (d.phase === 'returning') {
        allComplete = false;
        d.progress = Math.min(1, d.progress + travelSpeed * 1.15 * scaledDt);
        d.x = target.x + (base.x - target.x) * d.progress;
        d.y = target.y + (base.y - target.y) * d.progress;
        d.angle = Math.atan2(base.y - target.y, base.x - target.x);
        if (d.progress >= 1) {
          d.phase = 'complete';
          d.x = base.x;
          d.y = base.y;
        }
      }
    }

    this.refreshHeaderAndHud();

    if (allComplete) {
      this.finishMission(hwMetrics.powerBudgetWh, aeroMetrics.rangeEfficiency, aiMetrics.detectionAccuracy, meshMetrics.networkResilience);
    }
  }

  private async finishMission(
    powerBudgetWh: number,
    rangeEff: number,
    aiAcc: number,
    meshRes: number
  ): Promise<void> {
    this.screen = 'gameover';
    this.btnFlightSpeed.classList.add('hidden');
    const remBat = Math.round(this.batteryRemainingPct);
    this.score = Math.round(remBat * 12 + rangeEff * 8 + aiAcc * 9 + meshRes * 8 + powerBudgetWh * 2);

    this.audio.playSfx('victory');

    // Persist lifetime record
    this.record = {
      schemaVersion: 1,
      bestScore: Math.max(this.record.bestScore, this.score),
      bestBatteryRemaining: Math.max(this.record.bestBatteryRemaining, remBat),
      missionsCompleted: this.record.missionsCompleted + 1,
    };
    saveState('stormwing_record_v1', this.record);

    const summaryEl = document.getElementById('debrief-summary')!;
    summaryEl.textContent = `All 3 coastal communities (520 residents across Harbor Clinic, Beacon Ridge, and Coral Cove) received emergency medical supplies on a single charge with ${remBat}% battery remaining!`;

    const statsEl = document.getElementById('debrief-stats')!;
    statsEl.innerHTML = `
      <div class="metric-box ok">
        <div class="metric-name"><span>Efficiency Score</span><span>Mission Rating</span></div>
        <div class="metric-val">${this.score.toLocaleString()}</div>
      </div>
      <div class="metric-box ok">
        <div class="metric-name"><span>Battery Left</span><span>Single Charge</span></div>
        <div class="metric-val">${remBat}%</div>
      </div>
      <div class="metric-box ok">
        <div class="metric-name"><span>AI Storm Detection</span><span>Bias Audited</span></div>
        <div class="metric-val">${aiAcc}%</div>
      </div>
      <div class="metric-box ok">
        <div class="metric-name"><span>Mesh Resilience</span><span>Fault Tolerant</span></div>
        <div class="metric-val">${meshRes}%</div>
      </div>
    `;

    const takeawayEl = document.getElementById('debrief-takeaway')!;
    takeawayEl.innerHTML = `<strong>Real-World Systems Engineering Takeaway:</strong> Great engineering connects every layer—sized hardware power enabled stable wings, fair low-light AI found survivors in dark storm zones, and redundant mesh routing kept life-saving data flowing.`;

    this.debriefOverlay.classList.remove('hidden');
    this.refreshUI();
  }

  private refreshHeaderAndHud(): void {
    const pct = Math.round(this.screen === 'flying' || this.screen === 'gameover' ? this.batteryRemainingPct : this.getBatteryReservePct());
    this.batteryPct.textContent = `${pct}%`;
    this.batteryFill.style.width = `${Math.min(100, pct)}%`;
    this.hudAided.textContent = `${this.deliveredIds.size} / 3`;

    // Update pipeline status badges & flow arrows
    for (let s = 1 as StationId; s <= 4; s = (s + 1) as StationId) {
      const btn = document.querySelector<HTMLButtonElement>(`#pipeline-nav .pipe-node[data-station="${s}"]`)!;
      const statusEl = document.getElementById(`status-${s}`)!;
      const isV = this.verified[s];
      const isA = this.activeStation === s && this.screen === 'playing';
      const unlocked = this.canAccessStation(s);

      btn.classList.toggle('is-active', isA);
      btn.classList.toggle('is-verified', isV);
      btn.disabled = !unlocked || this.screen === 'flying';
      statusEl.textContent = isV ? 'VERIFIED ✓' : unlocked ? (isA ? 'ACTIVE' : 'READY') : 'LOCKED';

      const arrow = document.getElementById(`arrow-${s}-${s + 1}`);
      if (arrow) {
        arrow.classList.toggle('is-flowing', isV);
      }
    }

    const allV = this.verified[1] && this.verified[2] && this.verified[3] && this.verified[4];
    this.btnTopLaunch.disabled = !allV || this.screen === 'flying';

    // Contextual map banner
    if (this.screen === 'playing' && this.activeStation === 4) {
      this.mapBanner.classList.remove('hidden');
      this.mapBanner.textContent = this.selectedNodeId
        ? 'Tap a second node to toggle a radio link'
        : 'Tap any two nodes on the map to link/unlink your resilient mesh';
    } else if (this.screen === 'flying') {
      this.mapBanner.classList.remove('hidden');
      this.mapBanner.textContent = `AUTONOMOUS RESCUE IN PROGRESS · ${this.deliveredIds.size}/3 COMMUNITIES AIDED`;
    } else {
      this.mapBanner.classList.add('hidden');
    }
  }

  private refreshUI(): void {
    const hwMetrics = evaluateHardware(this.hw);
    const aeroMetrics = evaluateAero(this.aero, hwMetrics);
    const aiMetrics = evaluateAiVision(this.ai);
    const meshMetrics = evaluateMesh(this.meshLinks);
    const allVerified = this.verified[1] && this.verified[2] && this.verified[3] && this.verified[4];

    this.stationUI.render({
      activeStation: this.activeStation,
      verified: this.verified,
      hw: this.hw,
      hwMetrics,
      aero: this.aero,
      aeroMetrics,
      ai: this.ai,
      aiMetrics,
      meshLinks: this.meshLinks,
      meshMetrics,
      dropoutNodeId: this.dropoutNodeId,
      allVerified,
      isFlying: this.screen === 'flying',
    });

    this.refreshHeaderAndHud();
    this.updateMentorVisibility();
  }

  public step(dt: number): void {
    if (this.paused) return;
    this.simTime += dt;
    this.mapView.updateWind(dt);
    if (this.screen === 'flying') {
      this.stepFlight(dt);
    }

    const hwMetrics = evaluateHardware(this.hw);
    const aeroMetrics = evaluateAero(this.aero, hwMetrics);
    const aiMetrics = evaluateAiVision(this.ai);
    const meshMetrics = evaluateMesh(this.meshLinks);

    this.mapView.render({
      screen: this.screen,
      activeStation: this.activeStation,
      hwMetrics,
      aeroMetrics,
      aiMetrics,
      meshMetrics,
      meshLinks: this.meshLinks,
      selectedNodeId: this.selectedNodeId,
      dropoutNodeId: this.dropoutNodeId,
      drones: this.drones,
      packets: this.packets,
      deliveredIds: this.deliveredIds,
      time: this.simTime,
    });
  }

  private loop = (nowMs: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastRafMs) / 1000));
    this.lastRafMs = nowMs;
    this.step(dt);
    requestAnimationFrame(this.loop);
  };

  private getSnapshot(): GameStateSnapshot {
    const verifiedCount = (
      [1, 2, 3, 4].filter((s) => this.verified[s as StationId]).length
    );
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      activeStation: this.activeStation,
      verifiedStations: { ...this.verified },
      batteryReservePct: this.getBatteryReservePct(),
      batteryRemainingPct: Math.round(this.batteryRemainingPct),
      communitiesAided: this.deliveredIds.size,
      tutorialStep: this.tutorialStep,
      player: {
        role: 'Chief Systems Engineer',
        station: this.activeStation,
        verifiedCount,
      },
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      get state() {
        return app.getSnapshot();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      verifyCurrentStation: () => this.verifyStation(this.activeStation),
      launchFleet: () => this.launchFleet(),
    };
    const app = this;
  }
}

new StormWingApp();
