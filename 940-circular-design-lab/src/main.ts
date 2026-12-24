import { LabSoundBank } from './audio/soundBank';
import { AUDIT_ORDER, BADGES, CONCEPT_POPUPS, TUTORIAL_STEPS } from './data/products';
import { LabCanvasRenderer } from './render/labCanvas';
import { computeAudit } from './sim/lcaEngine';
import { bindLabAutoSave, createDefaultProgress, loadLabProgress, persistLabProgress } from './state/persistence';
import type { AuditControlsState, AuditId, AuditResult, SavedLabProgress, ScreenMode, StageId } from './types';
import { LabUI } from './ui/labUi';

class CircularDesignLabApp {
  private screen: ScreenMode = 'title';
  private activeAudit: AuditId = 'bags';
  private activeStage: StageId = 'extraction';
  private tutorialStep = -1;
  private paused = false;

  private progress: SavedLabProgress = createDefaultProgress();
  private result: AuditResult;
  private prevBeatsBoth = false;
  private prevWaterWarning = false;

  private sound = new LabSoundBank();
  private canvasRenderer: LabCanvasRenderer;
  private ui: LabUI;
  private rafId = 0;
  private lastFrameTs = 0;
  private unbindAutoSave: (() => void) | null = null;

  constructor() {
    this.result = computeAudit(this.activeAudit, this.progress.controlsByAudit[this.activeAudit]);

    const canvas = document.querySelector<HTMLCanvasElement>('#lab-canvas');
    if (!canvas) throw new Error('Missing #lab-canvas element');

    this.canvasRenderer = new LabCanvasRenderer(
      canvas,
      (stage) => this.selectStage(stage),
      () => this.toggleCompare(),
    );

    this.ui = new LabUI({
      onStartLab: () => this.startLab(),
      onSelectAudit: (id) => this.selectAudit(id),
      onSelectStage: (stage) => this.selectStage(stage),
      onUpdateControls: (patch, source) => this.updateControls(patch, source),
      onToggleCompare: () => this.toggleCompare(),
      onToggleMute: () => this.toggleMute(),
      onTutorialNext: () => this.advanceTutorial(1),
      onTutorialPrev: () => this.advanceTutorial(-1),
      onTutorialSkip: () => this.skipTutorial(),
      onRestartTutorial: () => this.restartTutorial(),
      onDismissPopup: () => {
        this.sound.playClick();
        this.ui.showConceptPopup(null);
      },
    });

    window.addEventListener('resize', () => this.canvasRenderer.resize());
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));

    this.registerWindowHandle();
    void this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => undefined);
    }

    const [saved] = await Promise.all([loadLabProgress(), this.sound.init()]);
    this.progress = saved;
    this.recompute(false);
    this.ui.setMuted(this.sound.isMuted());
    this.ui.setTitleVisible(true);
    this.canvasRenderer.resize();
    this.syncAllViews();

    this.unbindAutoSave = bindLabAutoSave(() => this.progress);

    this.lastFrameTs = performance.now();
    const tick = (now: number) => {
      const dt = (now - this.lastFrameTs) / 1000;
      this.lastFrameTs = now;
      if (!this.paused) {
        this.canvasRenderer.step(dt);
      }
      this.canvasRenderer.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        const totalScore =
          self.progress.bestScores.bags + self.progress.bestScores.bottles + self.progress.bestScores.cups;
        return {
          screen: self.screen,
          score: totalScore,
          lives: 3,
          activeAudit: self.activeAudit,
          activeStage: self.activeStage,
          tutorialStep: self.tutorialStep,
          badgesCount: self.progress.unlockedBadges.length,
          beatsBoth: self.result.beatsBoth,
          waterWarning: self.result.waterDepletionWarning,
          player: { x: 0, y: 0 },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          self.canvasRenderer.step(1 / 60);
        }
        self.canvasRenderer.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      selectAudit(id: AuditId) {
        self.selectAudit(id);
      },
      selectStage(stage: StageId) {
        self.selectStage(stage);
      },
      startLab() {
        self.startLab();
      },
      skipTutorial() {
        self.skipTutorial();
      },
    };
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.startLab();
      return;
    }
    if (this.screen !== 'playing') return;

    const stageKeys: Record<string, StageId> = {
      '1': 'extraction',
      '2': 'manufacturing',
      '3': 'shipping',
      '4': 'use',
      '5': 'eol',
    };
    if (stageKeys[e.key]) {
      this.selectStage(stageKeys[e.key]);
    } else if (e.key === 'm' || e.key === 'M') {
      this.toggleMute();
    }
  }

  startLab(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playClick();
    this.screen = 'playing';
    this.ui.setTitleVisible(false);

    if (!this.progress.tutorialCompleted) {
      this.tutorialStep = 0;
      this.ui.renderTutorial(this.tutorialStep);
    }
    this.syncAllViews();
    window.requestAnimationFrame(() => this.canvasRenderer.resize());
  }

  selectAudit(id: AuditId): void {
    if (!AUDIT_ORDER.includes(id)) return;
    this.sound.unlockAndStartBgm();
    this.sound.playClick();
    this.activeAudit = id;
    this.recompute(false);
    this.syncAllViews();
  }

  selectStage(stage: StageId): void {
    this.sound.unlockAndStartBgm();
    const order: StageId[] = ['extraction', 'manufacturing', 'shipping', 'use', 'eol'];
    this.sound.playStageSelect(order.indexOf(stage));
    this.activeStage = stage;
    this.syncAllViews();
  }

  toggleCompare(): void {
    const cur = this.progress.controlsByAudit[this.activeAudit];
    this.updateControls({ compareIndex: cur.compareIndex === 0 ? 1 : 0 }, 'choice');
  }

  toggleMute(): void {
    const muted = this.sound.toggleMute();
    this.ui.setMuted(muted);
  }

  private advanceTutorial(delta: number): void {
    this.sound.playClick();
    const next = this.tutorialStep + delta;
    if (next >= TUTORIAL_STEPS.length) {
      this.skipTutorial();
      return;
    }
    this.tutorialStep = Math.max(0, next);
    // Guide player to the matching stage on step 3/4
    if (this.tutorialStep === 2) this.activeStage = 'extraction';
    if (this.tutorialStep === 3) this.activeStage = 'use';
    this.ui.renderTutorial(this.tutorialStep);
    this.syncAllViews();
    window.requestAnimationFrame(() => this.canvasRenderer.resize());
  }

  skipTutorial(): void {
    this.sound.playClick();
    this.tutorialStep = -1;
    this.progress.tutorialCompleted = true;
    this.ui.renderTutorial(-1);
    void persistLabProgress(this.progress);
    window.requestAnimationFrame(() => this.canvasRenderer.resize());
  }

  private restartTutorial(): void {
    this.sound.playClick();
    this.tutorialStep = 0;
    this.ui.renderTutorial(0);
    window.requestAnimationFrame(() => this.canvasRenderer.resize());
  }

  private updateControls(patch: Partial<AuditControlsState>, source?: 'slider' | 'dial' | 'choice'): void {
    this.sound.unlockAndStartBgm();
    const controls = this.progress.controlsByAudit[this.activeAudit];
    const prevEnergy = controls.energySource;
    const prevEol = controls.eolMode;

    Object.assign(controls, patch);

    if (source === 'slider') {
      const norm =
        patch.recycledPct !== undefined
          ? patch.recycledPct / 100
          : patch.waterEfficiency !== undefined
            ? patch.waterEfficiency / 100
            : (controls.reuses - 1) / 150;
      this.sound.playSliderTick(norm);
    } else if (source === 'dial') {
      const idx = controls.energySource === 'coal' ? 0 : controls.energySource === 'gas' ? 1 : 2;
      this.sound.playDialClick(idx);
    } else {
      this.sound.playClick();
    }

    this.recompute(true);

    // Contextual K-12 concept popups (once each, only when tutorial is closed)
    if (this.tutorialStep < 0) {
      if (this.result.waterDepletionWarning && !this.prevWaterWarning) {
        this.sound.playWarning();
        this.maybeTriggerConcept('water_depletion');
      } else if (patch.energySource && patch.energySource !== prevEnergy && patch.energySource !== 'coal') {
        this.maybeTriggerConcept('energy_dial');
      } else if (this.result.beatsBoth && !this.prevBeatsBoth) {
        this.sound.playBreakEven();
        this.canvasRenderer.burstConfetti('scale');
        this.maybeTriggerConcept('break_even');
      } else if (patch.eolMode === 'modular' && prevEol !== 'modular') {
        this.sound.playBreakEven();
        this.canvasRenderer.burstConfetti('wheel');
        this.maybeTriggerConcept('cradle_to_cradle');
      }
    } else if (this.result.beatsBoth && !this.prevBeatsBoth) {
      this.sound.playBreakEven();
      this.canvasRenderer.burstConfetti('scale');
    }

    this.syncAllViews();
  }

  private maybeTriggerConcept(id: string): void {
    if (this.progress.seenPopups.includes(id)) return;
    const popup = CONCEPT_POPUPS[id];
    if (!popup) return;
    this.progress.seenPopups.push(id);
    this.ui.showConceptPopup(popup);
    void persistLabProgress(this.progress);
  }

  private recompute(checkMilestones: boolean): void {
    this.prevBeatsBoth = this.result?.beatsBoth ?? false;
    this.prevWaterWarning = this.result?.waterDepletionWarning ?? false;

    const controls = this.progress.controlsByAudit[this.activeAudit];
    this.result = computeAudit(this.activeAudit, controls);

    let dirty = false;
    if (this.result.score > this.progress.bestScores[this.activeAudit]) {
      this.progress.bestScores[this.activeAudit] = this.result.score;
      dirty = true;
    }

    if (
      (this.result.grade === 'A' || this.result.grade === 'A+') &&
      !this.progress.completedAudits.includes(this.activeAudit)
    ) {
      this.progress.completedAudits.push(this.activeAudit);
      dirty = true;
    }

    if (checkMilestones) {
      const newlyUnlocked: string[] = [];
      const grant = (badgeId: string, cond: boolean) => {
        if (cond && !this.progress.unlockedBadges.includes(badgeId)) {
          this.progress.unlockedBadges.push(badgeId);
          newlyUnlocked.push(badgeId);
          dirty = true;
        }
      };

      grant('water_guardian', !this.result.waterDepletionWarning && this.result.waterStressPct <= 25);
      grant('clean_grid', controls.energySource === 'renewable');
      grant('break_even', this.result.beatsBoth);
      grant('circular_master', controls.eolMode === 'modular' && this.result.circularityPct >= 80);
      grant('carbon_zero', this.result.carbonZeroCertified);
      grant('full_lab', this.progress.completedAudits.length >= 3);

      if (newlyUnlocked.length > 0) {
        const first = BADGES.find((b) => b.id === newlyUnlocked[0]);
        if (first) {
          this.sound.playBadgeFanfare();
          this.canvasRenderer.burstConfetti('wheel');
          this.ui.showToast(`${first.icon} Badge Unlocked: ${first.title}!`);
        }
      }
    }

    if (dirty) {
      void persistLabProgress(this.progress);
    }
  }

  private syncAllViews(): void {
    const controls = this.progress.controlsByAudit[this.activeAudit];
    this.canvasRenderer.setData(this.activeAudit, this.activeStage, controls, this.result);
    this.ui.renderAll(this.activeAudit, this.activeStage, controls, this.result, this.progress);
  }

  dispose(): void {
    window.cancelAnimationFrame(this.rafId);
    this.unbindAutoSave?.();
    this.canvasRenderer.dispose();
    this.sound.dispose();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CircularDesignLabApp();
});
