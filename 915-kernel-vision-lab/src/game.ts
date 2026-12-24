import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import {
  computeDotProduct,
  computeEdgeGradientMap,
  computeFullFeatureMap,
  computeMaxPoolBlock,
  evaluateTemplateVsCNN,
  KERNELS,
  MISSIONS,
  transformGrid,
  WIZARDS,
} from './data/missions';
import { LabRenderer, RadarWave, SparkParticle } from './renderer';
import {
  DotProductResult,
  GameHandle,
  GamePublicState,
  KernelId,
  LabStage,
  SaveData,
  ScreenState,
  TransformMode,
  WizardConceptId,
} from './types';
import { LabUI } from './ui';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  missionIndex: 0,
  unlockedParts: [],
  seenWizards: [],
  stormsCleared: 0,
};

export class KernelVisionGame {
  private canvas: HTMLCanvasElement;
  private renderer: LabRenderer;
  private ui: LabUI;
  private audio: LabAudio;

  private screen: ScreenState = 'title';
  private paused = false;
  private rafId = 0;
  private lastTimestamp = 0;
  private time = 0;

  // Mission & CNN state
  private missionIndex = 0;
  private stage: LabStage = 'convolve';
  private activeKernel: KernelId = 'corner';
  private cursorRow = 0;
  private cursorCol = 0;
  private poolCursorRow = 0;
  private poolCursorCol = 0;
  private activeGrid: number[][] = [];
  private gradientMap: number[][] = [];
  private corruptedMask: boolean[][] = [];
  private featureMap: (number | null)[][] = [];
  private pooledMap: (number | null)[][] = [];
  private pooledBestCell: ({ r: number; c: number } | null)[][] = [];

  private scannedCount = 0;
  private pooledCount = 0;
  private score = 0;
  private highScore = 0;
  private glassesOn = false;
  private stormActive = false;
  private stormTriggeredThisMission = false;
  private cleanSweepTaps = 0;
  private stormsCleared = 0;

  private autoScanning = false;
  private autoScanTimer = 0;
  private matchFlash = 0;
  private lastDot: DotProductResult | null = null;

  private transformMode: TransformMode = 'original';
  private templateScore = 100;
  private cnnScore = 98;

  private wizardOpen: WizardConceptId | null = null;
  private seenWizards = new Set<WizardConceptId>();
  private unlockedParts: string[] = [];

  private particles: SparkParticle[] = [];
  private waves: RadarWave[] = [];
  private isPointerDown = false;
  private gamepadCooldown = 0;
  private titleDemoTimer = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new LabRenderer(canvas);
    this.audio = new LabAudio();

    this.ui = new LabUI({
      onStart: () => this.startNewRun(),
      onContinue: () => this.continueRun(),
      onSelectKernel: (id) => this.selectKernel(id),
      onToggleGlasses: () => this.toggleGlasses(),
      onToggleAutoScan: () => this.toggleAutoScan(),
      onStageNext: () => this.advanceStage(),
      onSelectTransform: (mode) => this.setTransform(mode),
      onNextMission: () => this.advanceMission(),
      onDismissWizard: () => this.dismissWizard(),
      onOpenGuide: () => this.openCurrentGuide(),
      onToggleMute: () => this.toggleMute(),
      onReplay: () => this.startNewRun(),
    });

    this.loadMission(0, true);
    this.bindEvents();
    this.hydrateSave();
    this.audio.init();
    this.ui.setMuted(this.audio.isMuted());
    this.syncUI();
    this.startLoop();
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<SaveData>('kvl_save_v1', DEFAULT_SAVE);
    const merged: SaveData = {
      ...DEFAULT_SAVE,
      ...(raw && typeof raw === 'object' ? raw : {}),
    };
    this.highScore = Number.isFinite(merged.highScore) ? merged.highScore : 0;
    this.stormsCleared = Number.isFinite(merged.stormsCleared) ? merged.stormsCleared : 0;
    this.unlockedParts = Array.isArray(merged.unlockedParts) ? [...merged.unlockedParts] : [];
    if (Array.isArray(merged.seenWizards)) {
      merged.seenWizards.forEach((w) => this.seenWizards.add(w));
    }
    const savedMission =
      Number.isFinite(merged.missionIndex) &&
      merged.missionIndex > 0 &&
      merged.missionIndex < MISSIONS.length
        ? merged.missionIndex
        : 0;
    this.ui.setContinueVisible(savedMission > 0, savedMission);

    this.unsubscribeAutoSave = registerAutoSave(() => this.buildSaveSnapshot(), {
      intervalMs: 12000,
      key: 'kvl_save_v1',
    });
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.score),
      missionIndex: this.missionIndex,
      unlockedParts: [...this.unlockedParts],
      seenWizards: Array.from(this.seenWizards),
      stormsCleared: this.stormsCleared,
    };
  }

  private persistProgress(): void {
    this.highScore = Math.max(this.highScore, this.score);
    void saveState('kvl_save_v1', this.buildSaveSnapshot());
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio.unlockAndStartBgm();
      if (this.screen !== 'playing' || this.wizardOpen) return;
      this.isPointerDown = true;
      this.handlePointerAt(e.clientX, e.clientY, true);
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isPointerDown || this.screen !== 'playing' || this.wizardOpen) return;
      this.handlePointerAt(e.clientX, e.clientY, false);
    });

    window.addEventListener('pointerup', () => {
      this.isPointerDown = false;
    });

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startNewRun();
        return;
      }
      if (this.wizardOpen && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
        e.preventDefault();
        this.dismissWizard();
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.key === 'g' || e.key === 'G') {
        this.toggleGlasses();
        return;
      }
      if (e.key === ' ' && this.stormActive) {
        e.preventDefault();
        this.cleanSweepTap();
        return;
      }
      if (e.key === '1') this.selectKernel('corner');
      if (e.key === '2') this.selectKernel('horizontal');
      if (e.key === '3') this.selectKernel('vertical');

      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dr = -1;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dr = 1;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dc = -1;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dc = 1;
      if (dr !== 0 || dc !== 0) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.moveCursorBy(dr, dc);
      }
    });
  }

  private handlePointerAt(clientX: number, clientY: number, isDown: boolean): void {
    if (this.stage === 'convolve') {
      const hit = this.renderer.hitTestInputGrid(clientX, clientY);
      if (!hit) return;

      if (this.stormActive) {
        if (isDown) {
          this.cleanSweepTap(clientX, clientY);
        }
        return;
      }

      // Map tapped pixel to the centered 3x3 window top-left (clamped 0..5)
      const outR = Math.max(0, Math.min(5, hit.row - 1));
      const outC = Math.max(0, Math.min(5, hit.col - 1));
      if (isDown || outR !== this.cursorRow || outC !== this.cursorCol) {
        this.autoScanning = false;
        this.scanAt(outR, outC);
      }
    } else if (this.stage === 'pool') {
      const hit = this.renderer.hitTestFeatureMap(clientX, clientY);
      if (!hit) return;
      if (isDown || hit.pr !== this.poolCursorRow || hit.pc !== this.poolCursorCol) {
        this.autoScanning = false;
        this.poolAt(hit.pr, hit.pc);
      }
    }
  }

  private moveCursorBy(dr: number, dc: number): void {
    if (this.stormActive) return;
    this.autoScanning = false;
    if (this.stage === 'convolve') {
      const nr = Math.max(0, Math.min(5, this.cursorRow + dr));
      const nc = Math.max(0, Math.min(5, this.cursorCol + dc));
      this.scanAt(nr, nc);
    } else if (this.stage === 'pool') {
      const nr = Math.max(0, Math.min(2, this.poolCursorRow + dr));
      const nc = Math.max(0, Math.min(2, this.poolCursorCol + dc));
      this.poolAt(nr, nc);
    }
  }

  public startNewRun(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    this.score = 0;
    this.screen = 'playing';
    this.loadMission(0, false);
    this.maybeShowWizard('welcome', true);
    this.syncUI();
  }

  public async continueRun(): Promise<void> {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    const saved = await loadState<SaveData>('kvl_save_v1', DEFAULT_SAVE);
    const idx = Math.max(0, Math.min(MISSIONS.length - 1, saved.missionIndex || 0));
    this.screen = 'playing';
    this.loadMission(idx, false);
    this.syncUI();
  }

  private loadMission(index: number, isDemo: boolean): void {
    this.missionIndex = index;
    const mission = MISSIONS[index];
    this.stage = 'convolve';
    this.activeKernel = mission.targetKernel;
    this.cursorRow = 0;
    this.cursorCol = 0;
    this.poolCursorRow = 0;
    this.poolCursorCol = 0;
    this.activeGrid = mission.grid.map((r) => [...r]);
    this.gradientMap = computeEdgeGradientMap(this.activeGrid);
    this.corruptedMask = Array.from({ length: 8 }, () => Array(8).fill(false));
    this.featureMap = Array.from({ length: 6 }, () => Array(6).fill(null));
    this.pooledMap = Array.from({ length: 3 }, () => Array(3).fill(null));
    this.pooledBestCell = Array.from({ length: 3 }, () => Array(3).fill(null));
    this.scannedCount = 0;
    this.pooledCount = 0;
    this.stormActive = false;
    this.stormTriggeredThisMission = false;
    this.cleanSweepTaps = 0;
    this.autoScanning = false;
    this.transformMode = 'original';
    this.templateScore = 100;
    this.cnnScore = 98;
    this.lastDot = null;

    if (!isDemo) {
      // Pre-compute initial cell readout without marking scanned
      this.lastDot = computeDotProduct(this.activeGrid, KERNELS[this.activeKernel], 0, 0);
      this.ui.updateMathReadout(this.lastDot, this.getPublicState());
    }
  }

  public selectKernel(id: KernelId): void {
    if (this.stage !== 'convolve' || this.activeKernel === id) return;
    this.audio.play('click');
    this.activeKernel = id;
    this.featureMap = Array.from({ length: 6 }, () => Array(6).fill(null));
    this.scannedCount = 0;
    this.autoScanning = false;
    this.lastDot = computeDotProduct(this.activeGrid, KERNELS[this.activeKernel], this.cursorRow, this.cursorCol);
    this.ui.updateMathReadout(this.lastDot, this.getPublicState());
    this.syncUI();
  }

  public toggleGlasses(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');
    this.glassesOn = !this.glassesOn;
    if (this.glassesOn) {
      this.maybeShowWizard('glasses');
    }
    this.syncUI();
  }

  public toggleAutoScan(): void {
    this.audio.unlockAndStartBgm();
    if (this.stormActive) return;
    this.audio.play('click');
    this.autoScanning = !this.autoScanning;
    this.autoScanTimer = 0;
    this.syncUI();
  }

  public toggleMute(): void {
    const muted = this.audio.toggleMute();
    this.ui.setMuted(muted);
  }

  private openCurrentGuide(): void {
    this.audio.play('click');
    const concept: WizardConceptId = this.stormActive
      ? 'storm'
      : this.stage === 'convolve'
        ? 'welcome'
        : this.stage === 'pool'
          ? 'pooling'
          : 'generalize';
    this.showWizardDirect(concept);
  }

  private maybeShowWizard(id: WizardConceptId, force = false): void {
    if (!force && this.seenWizards.has(id)) return;
    this.seenWizards.add(id);
    this.showWizardDirect(id);
  }

  private showWizardDirect(id: WizardConceptId): void {
    this.wizardOpen = id;
    this.autoScanning = false;
    this.ui.showWizard(WIZARDS[id]);
    this.syncUI();
  }

  public dismissWizard(): void {
    if (!this.wizardOpen) return;
    this.audio.play('click');
    this.wizardOpen = null;
    this.ui.hideWizard();
    this.syncUI();
  }

  private scanAt(r: number, c: number): void {
    this.cursorRow = r;
    this.cursorCol = c;
    const kernel = KERNELS[this.activeKernel];
    const dot = computeDotProduct(this.activeGrid, kernel, r, c);
    this.lastDot = dot;

    const wasNull = this.featureMap[r][c] === null;
    this.featureMap[r][c] = dot.normalized;
    if (wasNull) {
      this.scannedCount++;
      this.score += dot.isMatch ? 25 : 10;
    }

    if (dot.isMatch) {
      this.matchFlash = 1.0;
      this.audio.play('match');
      const center = this.renderer.getInputCellCenter(r + 1, c + 1);
      this.spawnSparks(center.x, center.y, '#22d3ee', 10);
      const fmCenter = this.renderer.getFeatureCellCenter(r, c);
      this.spawnSparks(fmCenter.x, fmCenter.y, '#67e8f9', 6);
      if (this.scannedCount >= 4 && !this.seenWizards.has('feature_map')) {
        this.maybeShowWizard('feature_map');
      }
    } else {
      this.audio.play('slide');
    }

    // Check Pixel Storm trigger
    const mission = MISSIONS[this.missionIndex];
    if (
      mission.hasStorm &&
      !this.stormTriggeredThisMission &&
      this.scannedCount >= mission.stormTriggerCount
    ) {
      this.triggerStorm();
    }

    // Complete scan check
    if (this.scannedCount >= 36 && !this.stormActive) {
      this.autoScanning = false;
      this.score += 100;
      this.audio.play('unlock');
    }

    this.ui.updateMathReadout(dot, this.getPublicState());
    this.syncUI();
  }

  public triggerStorm(): void {
    if (this.stormActive) return;
    this.stormActive = true;
    this.stormTriggeredThisMission = true;
    this.autoScanning = false;
    this.cleanSweepTaps = 0;

    // Scramble 10 deterministic-looking cells across the input grid
    this.corruptedMask = Array.from({ length: 8 }, () => Array(8).fill(false));
    const coords = [
      [1, 2], [1, 5], [2, 3], [2, 6], [3, 1],
      [3, 4], [4, 2], [4, 6], [5, 3], [5, 5],
    ];
    for (const [r, c] of coords) {
      this.corruptedMask[r][c] = true;
    }
    this.audio.play('storm');
    this.maybeShowWizard('storm');
    this.syncUI();
  }

  public cleanSweepTap(x?: number, y?: number): void {
    if (!this.stormActive) return;
    this.cleanSweepTaps++;
    const cx = x ?? this.renderer.layout.inputRect.x + this.renderer.layout.inputRect.w / 2;
    const cy = y ?? this.renderer.layout.inputRect.y + this.renderer.layout.inputRect.h / 2;

    this.waves.push({
      x: cx,
      y: cy,
      radius: 12,
      maxRadius: Math.max(this.renderer.layout.inputRect.w * 0.85, 160),
      life: 0,
      maxLife: 0.45,
    });
    this.spawnSparks(cx, cy, '#22d3ee', 12);
    this.audio.play('sweep', 0.9 + this.cleanSweepTaps * 0.16);
    navigator.vibrate?.(15);

    if (this.cleanSweepTaps >= 3) {
      this.stormActive = false;
      this.corruptedMask = Array.from({ length: 8 }, () => Array(8).fill(false));
      this.stormsCleared++;
      this.score += 120;
      this.audio.play('unlock');
      this.persistProgress();
    }
    this.syncUI();
  }

  private poolAt(pr: number, pc: number): void {
    this.poolCursorRow = pr;
    this.poolCursorCol = pc;
    const { maxVal, bestR, bestC } = computeMaxPoolBlock(this.featureMap, pr, pc);
    const wasNull = this.pooledMap[pr][pc] === null;
    this.pooledMap[pr][pc] = maxVal;
    this.pooledBestCell[pr][pc] = { r: bestR, c: bestC };
    if (wasNull) {
      this.pooledCount++;
      this.score += 30;
    }
    this.audio.play('pool');
    const pCenter = this.renderer.getPooledCellCenter(pr, pc);
    if (pCenter) {
      this.spawnSparks(pCenter.x, pCenter.y, '#fbbf24', 8);
    }

    if (this.pooledCount >= 9) {
      this.autoScanning = false;
      this.score += 150;
      this.audio.play('unlock');
    }

    this.ui.updateMathReadout(null, this.getPublicState());
    this.syncUI();
  }

  public advanceStage(): void {
    this.audio.play('click');
    if (this.stage === 'convolve' && this.scannedCount >= 36 && !this.stormActive) {
      this.stage = 'pool';
      this.autoScanning = false;
      this.poolCursorRow = 0;
      this.poolCursorCol = 0;
      this.maybeShowWizard('pooling');
      this.ui.updateMathReadout(null, this.getPublicState());
      this.syncUI();
    } else if (this.stage === 'pool' && this.pooledCount >= 9) {
      this.stage = 'test';
      this.autoScanning = false;
      const mission = MISSIONS[this.missionIndex];
      if (!this.unlockedParts.includes(mission.unlockedPart)) {
        this.unlockedParts.push(mission.unlockedPart);
      }
      this.setTransform('original');
      this.maybeShowWizard('generalize');
      this.persistProgress();
      this.syncUI();
    }
  }

  public setTransform(mode: TransformMode): void {
    this.audio.play('click');
    this.transformMode = mode;
    const mission = MISSIONS[this.missionIndex];
    this.activeGrid = transformGrid(mission.grid, mode);
    this.gradientMap = computeEdgeGradientMap(this.activeGrid);

    // Recompute live feature map & pooled map for the transformed image!
    const fm = computeFullFeatureMap(this.activeGrid, KERNELS[this.activeKernel]);
    this.featureMap = fm;
    for (let pr = 0; pr < 3; pr++) {
      for (let pc = 0; pc < 3; pc++) {
        const { maxVal, bestR, bestC } = computeMaxPoolBlock(fm, pr, pc);
        this.pooledMap[pr][pc] = maxVal;
        this.pooledBestCell[pr][pc] = { r: bestR, c: bestC };
      }
    }

    const res = evaluateTemplateVsCNN(mission.grid, this.activeGrid, mode);
    this.templateScore = res.templateScore;
    this.cnnScore = res.cnnScore;
    this.syncUI();
  }

  public advanceMission(): void {
    this.audio.play('unlock');
    if (this.missionIndex < MISSIONS.length - 1) {
      this.loadMission(this.missionIndex + 1, false);
      this.persistProgress();
      this.syncUI();
    } else {
      this.screen = 'gameover';
      this.highScore = Math.max(this.highScore, this.score);
      this.persistProgress();
      this.syncUI();
    }
  }

  private spawnSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 85;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        color,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      if (!this.paused) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0) {
      const dt = Math.min(step, remaining);
      this.update(dt);
      remaining -= dt;
    }
    this.render();
  }

  private update(dt: number): void {
    this.time += dt;
    this.matchFlash = Math.max(0, this.matchFlash - dt * 2.6);

    // Update particles & radar waves
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life += dt;
      w.radius = (w.life / w.maxLife) * w.maxRadius;
      if (w.life >= w.maxLife) this.waves.splice(i, 1);
    }

    // Live animated scanning demo behind the title screen
    if (this.screen === 'title') {
      this.titleDemoTimer += dt;
      if (this.titleDemoTimer >= 0.16) {
        this.titleDemoTimer = 0;
        let idx = this.cursorRow * 6 + this.cursorCol;
        idx = (idx + 1) % 36;
        this.cursorRow = Math.floor(idx / 6);
        this.cursorCol = idx % 6;
        if (idx === 0) {
          this.featureMap = Array.from({ length: 6 }, () => Array(6).fill(null));
        }
        const dot = computeDotProduct(this.activeGrid, KERNELS[this.activeKernel], this.cursorRow, this.cursorCol);
        this.featureMap[this.cursorRow][this.cursorCol] = dot.normalized;
        if (dot.isMatch) this.matchFlash = 0.95;
      }
      return;
    }

    if (this.screen !== 'playing' || this.wizardOpen) return;

    this.pollGamepad(dt);

    // Auto-Scan / Auto-Pool stepper
    if (this.autoScanning && !this.stormActive) {
      this.autoScanTimer += dt;
      const interval = this.stage === 'convolve' ? 0.085 : 0.18;
      if (this.autoScanTimer >= interval) {
        this.autoScanTimer = 0;
        if (this.stage === 'convolve') {
          const next = this.findNextUnscanned();
          if (next) {
            this.scanAt(next.r, next.c);
          } else {
            this.autoScanning = false;
            this.syncUI();
          }
        } else if (this.stage === 'pool') {
          const next = this.findNextUnpooled();
          if (next) {
            this.poolAt(next.pr, next.pc);
          } else {
            this.autoScanning = false;
            this.syncUI();
          }
        }
      }
    }
  }

  private pollGamepad(dt: number): void {
    this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad || this.gamepadCooldown > 0) return;

    const axX = pad.axes[0] ?? 0;
    const axY = pad.axes[1] ?? 0;
    let dr = 0;
    let dc = 0;
    if (axY < -0.5 || pad.buttons[12]?.pressed) dr = -1;
    else if (axY > 0.5 || pad.buttons[13]?.pressed) dr = 1;
    if (axX < -0.5 || pad.buttons[14]?.pressed) dc = -1;
    else if (axX > 0.5 || pad.buttons[15]?.pressed) dc = 1;

    if (dr !== 0 || dc !== 0) {
      this.moveCursorBy(dr, dc);
      this.gamepadCooldown = 0.16;
    } else if (pad.buttons[0]?.pressed && this.stormActive) {
      this.cleanSweepTap();
      this.gamepadCooldown = 0.22;
    }
  }

  private findNextUnscanned(): { r: number; c: number } | null {
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (this.featureMap[r][c] === null) return { r, c };
      }
    }
    return null;
  }

  private findNextUnpooled(): { pr: number; pc: number } | null {
    for (let pr = 0; pr < 3; pr++) {
      for (let pc = 0; pc < 3; pc++) {
        if (this.pooledMap[pr][pc] === null) return { pr, pc };
      }
    }
    return null;
  }

  private render(): void {
    const mission = MISSIONS[this.missionIndex];
    this.renderer.render({
      stage: this.stage,
      grid: this.activeGrid,
      gradientMap: this.gradientMap,
      corruptedMask: this.corruptedMask,
      featureMap: this.featureMap,
      pooledMap: this.pooledMap,
      pooledBestCell: this.pooledBestCell,
      kernel: KERNELS[this.activeKernel],
      cursorRow: this.cursorRow,
      cursorCol: this.cursorCol,
      poolCursorRow: this.poolCursorRow,
      poolCursorCol: this.poolCursorCol,
      matchFlash: this.matchFlash,
      glassesOn: this.glassesOn,
      stormActive: this.stormActive,
      cleanSweepTaps: this.cleanSweepTaps,
      time: this.time,
      particles: this.particles,
      waves: this.waves,
      isTitleDemo: this.screen === 'title',
      missionTitle: mission.title,
    });
  }

  private syncUI(): void {
    this.ui.sync(this.getPublicState(), this.unlockedParts, this.stormsCleared);
  }

  public getPublicState(): GamePublicState {
    const mission = MISSIONS[this.missionIndex];
    return {
      screen: this.screen,
      score: this.score,
      highScore: Math.max(this.highScore, this.score),
      lives: 3,
      missionIndex: this.missionIndex,
      missionId: mission.id,
      stage: this.stage,
      activeKernel: this.activeKernel,
      cursorRow: this.cursorRow,
      cursorCol: this.cursorCol,
      scannedCount: this.scannedCount,
      totalCells: 36,
      pooledCount: this.pooledCount,
      totalPoolCells: 9,
      glassesOn: this.glassesOn,
      stormActive: this.stormActive,
      cleanSweepTaps: this.cleanSweepTaps,
      autoScanning: this.autoScanning,
      transformMode: this.transformMode,
      templateScore: this.templateScore,
      cnnScore: this.cnnScore,
      wizardOpen: this.wizardOpen,
      player: { row: this.cursorRow, col: this.cursorCol },
    };
  }

  public createHandle(): GameHandle {
    return {
      get state() {
        return gameRef.getPublicState();
      },
      sim: (seconds: number) => this.sim(seconds),
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startLab: () => this.startNewRun(),
      dismissWizard: () => this.dismissWizard(),
      triggerStorm: () => this.triggerStorm(),
      cleanSweepTap: () => this.cleanSweepTap(),
      selectKernel: (id: KernelId) => this.selectKernel(id),
      toggleGlasses: () => this.toggleGlasses(),
      toggleAutoScan: () => this.toggleAutoScan(),
      setTransform: (mode: TransformMode) => this.setTransform(mode),
    };
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.unsubscribeAutoSave?.();
  }
}

let gameRef: KernelVisionGame;
export function bootKernelVisionLab(canvas: HTMLCanvasElement): GameHandle {
  gameRef = new KernelVisionGame(canvas);
  return gameRef.createHandle();
}
