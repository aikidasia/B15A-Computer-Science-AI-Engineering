import { KERNELS, MISSIONS } from './data/missions';
import {
  DotProductResult,
  GamePublicState,
  KernelId,
  TransformMode,
  WizardContent,
} from './types';

export interface UIHandlers {
  onStart: () => void;
  onContinue: () => void;
  onSelectKernel: (id: KernelId) => void;
  onToggleGlasses: () => void;
  onToggleAutoScan: () => void;
  onStageNext: () => void;
  onSelectTransform: (mode: TransformMode) => void;
  onNextMission: () => void;
  onDismissWizard: () => void;
  onOpenGuide: () => void;
  onToggleMute: () => void;
  onReplay: () => void;
}

export class LabUI {
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;
  private titleHint = document.getElementById('title-hint')!;

  private hudLayer = document.getElementById('hud-layer')!;
  private hudMissionNum = document.getElementById('hud-mission-num')!;
  private hudMissionName = document.getElementById('hud-mission-name')!;
  private hudScore = document.getElementById('hud-score')!;
  private stepChips = Array.from(document.querySelectorAll<HTMLElement>('.step-chip'));

  private btnGlasses = document.getElementById('btn-glasses') as HTMLButtonElement;
  private glassesStateEl = document.getElementById('glasses-state')!;
  private btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private stormBanner = document.getElementById('storm-banner')!;
  private stormActionText = document.getElementById('storm-action-text')!;
  private stormCounter = document.getElementById('storm-counter')!;

  private testPanel = document.getElementById('test-panel')!;
  private unlockBadge = document.getElementById('unlock-badge')!;
  private testDesc = document.getElementById('test-desc')!;
  private transformBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.btn-transform'));
  private templatePct = document.getElementById('template-pct')!;
  private templateBar = document.getElementById('template-bar')!;
  private cnnPct = document.getElementById('cnn-pct')!;
  private cnnBar = document.getElementById('cnn-bar')!;
  private testInsight = document.getElementById('test-insight')!;
  private btnNextMission = document.getElementById('btn-next-mission') as HTMLButtonElement;

  private hudBottom = document.getElementById('hud-bottom')!;
  private mathFormula = document.getElementById('math-formula')!;
  private mathResult = document.getElementById('math-result')!;
  private kernelGroup = document.getElementById('kernel-group')!;
  private kernelBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.btn-kernel'));
  private progressLabel = document.getElementById('progress-label')!;
  private progressVal = document.getElementById('progress-val')!;
  private btnAutoScan = document.getElementById('btn-autoscan') as HTMLButtonElement;
  private btnStageNext = document.getElementById('btn-stage-next') as HTMLButtonElement;

  private wizardModal = document.getElementById('wizard-modal')!;
  private wizardKicker = document.getElementById('wizard-kicker')!;
  private wizardTitle = document.getElementById('wizard-title')!;
  private wizardBody = document.getElementById('wizard-body')!;
  private wizardRealWorld = document.getElementById('wizard-realworld')!;
  private wizardRwText = document.getElementById('wizard-rw-text')!;
  private btnWizardOk = document.getElementById('btn-wizard-ok') as HTMLButtonElement;

  private victoryOverlay = document.getElementById('victory-overlay')!;
  private victoryParts = document.getElementById('victory-parts')!;
  private victoryScore = document.getElementById('victory-score')!;
  private victoryBest = document.getElementById('victory-best')!;
  private victoryStorms = document.getElementById('victory-storms')!;
  private btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;

  private isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  constructor(handlers: UIHandlers) {
    if (this.isTouch) {
      this.titleHint.textContent = 'Drag or tap pixels to slide the 3×3 filter • Tap 3× to clear Pixel Storms';
      this.stormActionText.textContent = 'tap the grid 3 times for Clean Sweep';
    } else {
      this.stormActionText.textContent = 'click the grid (or press Space) 3 times for Clean Sweep';
    }

    this.btnStart.addEventListener('click', () => handlers.onStart());
    this.btnContinue.addEventListener('click', () => handlers.onContinue());
    this.btnGlasses.addEventListener('click', () => handlers.onToggleGlasses());
    this.btnAutoScan.addEventListener('click', () => handlers.onToggleAutoScan());
    this.btnStageNext.addEventListener('click', () => handlers.onStageNext());
    this.btnNextMission.addEventListener('click', () => handlers.onNextMission());
    this.btnWizardOk.addEventListener('click', () => handlers.onDismissWizard());
    this.btnHelp.addEventListener('click', () => handlers.onOpenGuide());
    this.btnMute.addEventListener('click', () => handlers.onToggleMute());
    this.btnReplay.addEventListener('click', () => handlers.onReplay());

    for (const btn of this.kernelBtns) {
      btn.addEventListener('click', () => {
        const id = btn.dataset.kernel as KernelId;
        handlers.onSelectKernel(id);
      });
    }

    for (const btn of this.transformBtns) {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.transform as TransformMode;
        handlers.onSelectTransform(mode);
      });
    }
  }

  setContinueVisible(visible: boolean, missionIndex: number): void {
    this.btnContinue.classList.toggle('hidden', !visible);
    if (visible) {
      const m = MISSIONS[Math.min(missionIndex, MISSIONS.length - 1)];
      this.btnContinue.textContent = `CONTINUE LAB ${m.index + 1}`;
    }
  }

  setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  showWizard(content: WizardContent): void {
    this.wizardKicker.textContent = content.kicker;
    this.wizardTitle.textContent = content.title;
    this.wizardBody.innerHTML = content.paragraphs.map((p) => `<p>${p}</p>`).join('');
    if (content.realWorld) {
      this.wizardRealWorld.classList.remove('hidden');
      this.wizardRwText.textContent = content.realWorld;
    } else {
      this.wizardRealWorld.classList.add('hidden');
    }
    this.btnWizardOk.textContent = content.buttonLabel;
    this.wizardModal.classList.remove('hidden');
  }

  hideWizard(): void {
    this.wizardModal.classList.add('hidden');
  }

  updateMathReadout(dot: DotProductResult | null, state: GamePublicState): void {
    if (state.stage === 'pool') {
      this.mathFormula.textContent = '2×2 Max-Pooling: Picks the highest activation in each 2×2 square';
      this.mathResult.textContent = `${state.pooledCount}/${state.totalPoolCells} POOLED`;
      return;
    }
    if (!dot) {
      this.mathFormula.textContent = 'Slide the 3×3 window across the Input Grid to scan edges';
      this.mathResult.textContent = '—';
      return;
    }
    const k = KERNELS[state.activeKernel];
    this.mathFormula.textContent = `${k.shortName} (${state.cursorRow},${state.cursorCol}): ${dot.formulaText}`;
    this.mathResult.textContent = dot.isMatch ? 'CYAN MATCH!' : `Strength ${Math.round(dot.normalized * 100)}%`;
  }

  sync(state: GamePublicState, unlockedParts: string[], stormsCleared: number): void {
    const mission = MISSIONS[state.missionIndex];

    // Screens
    this.titleOverlay.classList.toggle('hidden', state.screen !== 'title');
    this.hudLayer.classList.toggle('hidden', state.screen !== 'playing');
    this.victoryOverlay.classList.toggle('hidden', state.screen !== 'gameover');

    if (state.screen === 'gameover') {
      this.victoryScore.textContent = String(state.score);
      this.victoryBest.textContent = String(state.highScore);
      this.victoryStorms.textContent = String(stormsCleared);
      this.victoryParts.innerHTML = unlockedParts
        .map((p) => `<span class="part-badge">✓ ${p}</span>`)
        .join('');
      return;
    }

    if (state.screen !== 'playing') return;

    // Top bar
    this.hudMissionNum.textContent = `LAB ${mission.index + 1}/${MISSIONS.length}`;
    this.hudMissionName.textContent = mission.title;
    this.hudScore.textContent = String(state.score);

    // Stage stepper
    const stageIdx = state.stage === 'convolve' ? 0 : state.stage === 'pool' ? 1 : 2;
    this.stepChips.forEach((chip, idx) => {
      chip.classList.toggle('active', idx === stageIdx);
      chip.classList.toggle('done', idx < stageIdx);
    });

    // Glasses gear button
    this.btnGlasses.classList.toggle('equipped', state.glassesOn);
    this.glassesStateEl.textContent = state.glassesOn ? 'ON' : 'OFF';

    // Pixel Storm banner
    this.stormBanner.classList.toggle('hidden', !state.stormActive);
    if (state.stormActive) {
      this.stormCounter.textContent = `${state.cleanSweepTaps} / 3`;
    }

    // Bottom dock vs Test panel
    const inTest = state.stage === 'test';
    this.hudBottom.classList.toggle('hidden', inTest);
    this.testPanel.classList.toggle('hidden', !inTest);

    if (!inTest) {
      // Kernels only selectable in convolve stage
      this.kernelGroup.classList.toggle('hidden', state.stage !== 'convolve');
      for (const btn of this.kernelBtns) {
        const id = btn.dataset.kernel as KernelId;
        btn.classList.toggle('active', id === state.activeKernel);
        btn.classList.toggle('recommended', id === mission.targetKernel);
      }

      if (state.stage === 'convolve') {
        this.progressLabel.textContent = 'Scanned';
        this.progressVal.textContent = `${state.scannedCount} / ${state.totalCells}`;
        this.btnAutoScan.textContent = state.autoScanning ? 'PAUSE SCAN' : 'AUTO-SCAN';
        this.btnAutoScan.classList.toggle('active', state.autoScanning);
        const ready = state.scannedCount >= state.totalCells && !state.stormActive;
        this.btnStageNext.classList.toggle('hidden', !ready);
        this.btnStageNext.textContent = 'GO TO MAX-POOL ›';
      } else {
        this.progressLabel.textContent = 'Pooled';
        this.progressVal.textContent = `${state.pooledCount} / ${state.totalPoolCells}`;
        this.btnAutoScan.textContent = state.autoScanning ? 'PAUSE POOL' : 'AUTO-POOL';
        this.btnAutoScan.classList.toggle('active', state.autoScanning);
        const ready = state.pooledCount >= state.totalPoolCells;
        this.btnStageNext.classList.toggle('hidden', !ready);
        this.btnStageNext.textContent = 'TEST SHIFT & ROTATE ›';
      }
    } else {
      // Stage 3 Test Panel
      this.unlockBadge.textContent = `UNLOCKED: ${mission.unlockedPart.toUpperCase()}`;
      this.testDesc.textContent = mission.realWorldContext;
      for (const btn of this.transformBtns) {
        btn.classList.toggle('active', btn.dataset.transform === state.transformMode);
      }

      const broken = state.templateScore < 60;
      this.templatePct.textContent = broken
        ? `${state.templateScore}% BROKEN!`
        : `${state.templateScore}% MATCH`;
      this.templatePct.className = broken ? 'pct-fail' : 'pct-good';
      this.templateBar.style.width = `${state.templateScore}%`;
      this.templateBar.classList.toggle('broken', broken);

      this.cnnPct.textContent = `${state.cnnScore}% MATCH!`;
      this.cnnBar.style.width = `${state.cnnScore}%`;

      if (state.transformMode === 'original') {
        this.testInsight.textContent = 'Tap "Shift →", "Shift ↓", or "Rotate 90°" to see how CNNs beat pixel templates!';
      } else {
        this.testInsight.textContent =
          'Pixel template broke when pixels moved—but your CNN pooled features still recognize the object!';
      }
      this.btnNextMission.textContent =
        state.missionIndex < MISSIONS.length - 1 ? 'NEXT MISSION ›' : 'FINISH LAB ›';
    }
  }
}
