import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio';
import { renderLineChart, renderValveDial } from './renderer';
import { CONCEPTS, SHIFTS, TUTORIAL_STEPS } from './shifts';
import { SimulationEngine } from './simulation';
import type { ConceptEntry, RootCauseId, SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestEfficiency: 0,
  shiftsCleared: 0,
  tutorialCompleted: false,
  seenConcepts: [],
};

const SAVE_KEY = 'clw_progress_v1';

class ControlLimitWatchApp {
  private sim = new SimulationEngine();
  private sound = new SoundController();
  private save: SaveData = { ...DEFAULT_SAVE };

  private lastFrameMs = 0;
  private elapsedSec = 0;
  private rafId = 0;
  private conceptReturnScreen: 'playing' | 'title' = 'playing';
  private isTouchDevice = false;
  private prevGamepadConfirm = false;

  // Cached DOM references
  private hudBar = document.getElementById('hud-bar')!;
  private hudShiftBadge = document.getElementById('hud-shift-badge')!;
  private hudShiftName = document.getElementById('hud-shift-name')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private hudProgressFill = document.getElementById('hud-progress-fill')!;
  private hudEfficiency = document.getElementById('hud-efficiency')!;
  private hudSaved = document.getElementById('hud-saved')!;
  private hudScrap = document.getElementById('hud-scrap')!;
  private btnGlossary = document.getElementById('btn-glossary')!;
  private btnMute = document.getElementById('btn-mute')!;
  private muteIcon = document.getElementById('mute-icon')!;

  private linesGrid = document.getElementById('lines-grid')!;
  private lineCards = [
    document.getElementById('line-card-0')!,
    document.getElementById('line-card-1')!,
  ];
  private lineCanvases = [
    document.getElementById('chart-canvas-0') as HTMLCanvasElement,
    document.getElementById('chart-canvas-1') as HTMLCanvasElement,
  ];
  private lineLeds = [
    document.getElementById('line-led-0')!,
    document.getElementById('line-led-1')!,
  ];
  private lineStatuses = [
    document.getElementById('line-status-0')!,
    document.getElementById('line-status-1')!,
  ];
  private lineLastVals = [
    document.getElementById('line-last-val-0')!,
    document.getElementById('line-last-val-1')!,
  ];
  private lineHints = [
    document.getElementById('line-hint-0')!,
    document.getElementById('line-hint-1')!,
  ];
  private btnCalibrates = [
    document.getElementById('btn-calibrate-0') as HTMLButtonElement,
    document.getElementById('btn-calibrate-1') as HTMLButtonElement,
  ];

  // Overlays
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleBestEff = document.getElementById('title-best-eff')!;
  private titleShiftsCleared = document.getElementById('title-shifts-cleared')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private shiftSelectRow = document.getElementById('shift-select-row')!;

  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutorialStepPill = document.getElementById('tutorial-step-pill')!;
  private tutorialTitle = document.getElementById('tutorial-title')!;
  private tutorialBody = document.getElementById('tutorial-body')!;
  private tutorialActionHint = document.getElementById('tutorial-action-hint')!;
  private btnTutorialNext = document.getElementById('btn-tutorial-next') as HTMLButtonElement;
  private btnSkipTutorial = document.getElementById('btn-skip-tutorial') as HTMLButtonElement;

  private calibrationModal = document.getElementById('calibration-modal')!;
  private calModeBadge = document.getElementById('cal-mode-badge')!;
  private calLineTitle = document.getElementById('cal-line-title')!;
  private calTimerVal = document.getElementById('cal-timer-val')!;
  private calRootCausePanel = document.getElementById('cal-root-cause-panel')!;
  private calDialStage = document.getElementById('cal-dial-stage')!;
  private valveCanvas = document.getElementById('valve-canvas') as HTMLCanvasElement;
  private calValvesIndicator = document.getElementById('cal-valves-indicator')!;
  private calFeedback = document.getElementById('cal-feedback')!;
  private btnValveLock = document.getElementById('btn-valve-lock') as HTMLButtonElement;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptBadge = document.getElementById('concept-badge')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptTip = document.getElementById('concept-tip')!;
  private btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;

  private summaryModal = document.getElementById('summary-modal')!;
  private summaryBadge = document.getElementById('summary-badge')!;
  private summaryTitle = document.getElementById('summary-title')!;
  private summaryGrade = document.getElementById('summary-grade')!;
  private summaryTakeaway = document.getElementById('summary-takeaway')!;
  private sumEff = document.getElementById('sum-eff')!;
  private sumSaved = document.getElementById('sum-saved')!;
  private sumScrap = document.getElementById('sum-scrap')!;
  private sumFalse = document.getElementById('sum-false')!;
  private btnSummaryReplay = document.getElementById('btn-summary-replay') as HTMLButtonElement;
  private btnSummaryNext = document.getElementById('btn-summary-next') as HTMLButtonElement;

  private toastContainer = document.getElementById('toast-container')!;
  private selectedTitleShift = 0;

  async boot(): Promise<void> {
    this.isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    this.updateDeviceLabels();

    await Promise.all([
      document.fonts?.ready?.catch(() => undefined),
      this.sound.init(),
      this.hydrateSave(),
    ]);

    this.bindEvents();
    this.updateTitleMetrics();
    this.updateMuteUI();
    this.registerWindowHandle();

    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12000 });

    this.lastFrameMs = performance.now();
    this.loop(this.lastFrameMs);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.save = {
          ...DEFAULT_SAVE,
          ...loaded,
          bestEfficiency: Number.isFinite(loaded.bestEfficiency) ? loaded.bestEfficiency! : 0,
          shiftsCleared: Number.isFinite(loaded.shiftsCleared) ? loaded.shiftsCleared! : 0,
          tutorialCompleted: Boolean(loaded.tutorialCompleted),
          seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
        };
      }
    } catch {
      this.save = { ...DEFAULT_SAVE };
    }
  }

  private persistSave(): void {
    saveState(SAVE_KEY, this.save).catch(() => undefined);
  }

  private updateDeviceLabels(): void {
    const attr = this.isTouchDevice ? 'data-touch' : 'data-desktop';
    document.querySelectorAll<HTMLElement>('[data-desktop]').forEach((el) => {
      const txt = el.getAttribute(attr);
      if (txt !== null) el.textContent = txt;
    });
  }

  private updateTitleMetrics(): void {
    this.titleBestEff.textContent = this.save.bestEfficiency > 0 ? `${this.save.bestEfficiency}%` : '--%';
    this.titleShiftsCleared.textContent = `${this.save.shiftsCleared} / ${SHIFTS.length}`;

    if (this.save.shiftsCleared > 0) {
      this.shiftSelectRow.classList.remove('hidden');
      const chips = this.shiftSelectRow.querySelectorAll<HTMLButtonElement>('.shift-chip');
      chips.forEach((chip) => {
        const idx = Number(chip.dataset.shift);
        const unlocked = idx <= this.save.shiftsCleared;
        chip.disabled = !unlocked;
        chip.style.opacity = unlocked ? '1' : '0.45';
        chip.classList.toggle('active', idx === this.selectedTitleShift);
      });
      this.btnStart.textContent = `START SHIFT ${this.selectedTitleShift + 1}`;
    } else {
      this.btnStart.textContent = 'START SHIFT 1';
    }
  }

  private bindEvents(): void {
    const unlockAudio = () => this.sound.unlockAndStartBgm();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    this.btnStart.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.play('ui_click');
      const runTutorial = this.selectedTitleShift === 0 && !this.save.tutorialCompleted;
      this.startShift(this.selectedTitleShift, runTutorial);
    });

    this.shiftSelectRow.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLButtonElement>('.shift-chip');
      if (!target || target.disabled) return;
      this.sound.play('ui_click');
      this.selectedTitleShift = Number(target.dataset.shift) || 0;
      this.updateTitleMetrics();
    });

    this.btnCalibrates.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        this.sound.unlockAndStartBgm();
        this.sim.triggerCalibrate(idx);
        this.processSimEvents();
      });
    });

    this.btnTutorialNext.addEventListener('click', () => {
      this.sound.play('ui_click');
      if (this.sim.tutorialStepIndex === 3) {
        this.save.tutorialCompleted = true;
        this.persistSave();
      }
      this.sim.advanceTutorial();
      this.syncTutorialBanner();
      this.processSimEvents();
    });

    this.btnSkipTutorial.addEventListener('click', () => {
      this.sound.play('ui_click');
      this.save.tutorialCompleted = true;
      this.persistSave();
      this.sim.skipTutorial();
      this.syncTutorialBanner();
    });

    this.btnValveLock.addEventListener('click', () => {
      this.sim.attemptValveLock();
      this.processSimEvents();
    });

    this.valveCanvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.sim.attemptValveLock();
      this.processSimEvents();
    });

    document.getElementById('rc-options')!.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.rc-btn');
      if (!btn) return;
      const cause = btn.dataset.cause as RootCauseId;
      this.sim.selectRootCause(cause);
      this.syncCalibrationModal();
      this.processSimEvents();
    });

    this.btnConceptOk.addEventListener('click', () => {
      this.sound.play('ui_click');
      this.closeConceptModal();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.sound.play('ui_click');
      this.openConceptModal(CONCEPTS.spc_basics);
    });

    this.btnMute.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.toggleMute();
      this.updateMuteUI();
    });

    this.btnSummaryReplay.addEventListener('click', () => {
      this.sound.play('ui_click');
      this.startShift(this.sim.shiftIndex, false);
    });

    this.btnSummaryNext.addEventListener('click', () => {
      this.sound.play('ui_click');
      const nextIdx = this.sim.shiftIndex + 1;
      if (nextIdx < SHIFTS.length && this.sim.efficiency >= 60) {
        this.startShift(nextIdx, false);
      } else {
        this.returnToTitle();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.code === 'KeyM') {
        this.sound.toggleMute();
        this.updateMuteUI();
        return;
      }
      if (e.code === 'KeyH' && this.sim.screen === 'playing') {
        this.openConceptModal(CONCEPTS.spc_basics);
        return;
      }

      if (this.sim.screen === 'concept') {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
          e.preventDefault();
          this.closeConceptModal();
        }
        return;
      }

      if (this.sim.screen === 'calibrating') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.sim.attemptValveLock();
          this.processSimEvents();
        }
        return;
      }

      if (this.sim.screen === 'playing') {
        if (e.code === 'Digit1') {
          e.preventDefault();
          this.sim.triggerCalibrate(0);
          this.processSimEvents();
        } else if (e.code === 'Digit2' && this.sim.lines.length > 1) {
          e.preventDefault();
          this.sim.triggerCalibrate(1);
          this.processSimEvents();
        } else if (e.code === 'Space') {
          e.preventDefault();
          // Smart calibrate: pick the most urgent line (breach > warning > line 0)
          const targetIdx = this.findMostUrgentLine();
          this.sim.triggerCalibrate(targetIdx);
          this.processSimEvents();
        }
      }
    });
  }

  private findMostUrgentLine(): number {
    const breachIdx = this.sim.lines.findIndex((l) => l.status === 'breach');
    if (breachIdx >= 0) return breachIdx;
    const warnIdx = this.sim.lines.findIndex((l) => l.status === 'warning');
    if (warnIdx >= 0) return warnIdx;
    return 0;
  }

  private startShift(shiftIndex: number, runTutorial: boolean): void {
    this.titleOverlay.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.calibrationModal.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.hudBar.classList.remove('hidden');

    this.sim.startShift(shiftIndex, runTutorial);

    const isDual = this.sim.lines.length > 1;
    this.linesGrid.classList.toggle('single-line', !isDual);
    this.linesGrid.classList.toggle('dual-line', isDual);
    this.lineCards[1].classList.toggle('hidden', !isDual);

    this.syncTutorialBanner();
    this.syncHud();

    // Auto-trigger Shift intro concept wizard if unseen
    const conceptId = this.sim.currentShift.introConceptId;
    if (conceptId && CONCEPTS[conceptId] && !this.save.seenConcepts.includes(conceptId)) {
      this.save.seenConcepts.push(conceptId);
      this.persistSave();
      this.openConceptModal(CONCEPTS[conceptId]);
    }
  }

  private returnToTitle(): void {
    this.summaryModal.classList.add('hidden');
    this.tutorialBanner.classList.add('hidden');
    this.hudBar.classList.add('hidden');
    this.linesGrid.classList.add('single-line');
    this.linesGrid.classList.remove('dual-line');
    this.lineCards[1].classList.add('hidden');
    this.sim.initTitleDemo();
    this.updateTitleMetrics();
    this.titleOverlay.classList.remove('hidden');
  }

  private openConceptModal(concept: ConceptEntry): void {
    if (this.sim.screen === 'playing' || this.sim.screen === 'title') {
      this.conceptReturnScreen = this.sim.screen;
    }
    this.sim.screen = 'concept';
    this.conceptBadge.textContent = concept.badge;
    this.conceptTitle.textContent = concept.title;
    this.conceptBody.innerHTML = concept.paragraphs.map((p) => `<p>${p}</p>`).join('');
    this.conceptTip.textContent = concept.tip;
    this.conceptModal.classList.remove('hidden');
  }

  private closeConceptModal(): void {
    this.conceptModal.classList.add('hidden');
    this.sim.screen = this.conceptReturnScreen;
  }

  private syncTutorialBanner(): void {
    if (!this.sim.tutorialActive || this.sim.screen === 'title' || this.sim.screen === 'summary') {
      this.tutorialBanner.classList.add('hidden');
      return;
    }
    const step = TUTORIAL_STEPS[this.sim.tutorialStepIndex];
    if (!step) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }
    this.tutorialBanner.classList.remove('hidden');
    this.tutorialStepPill.textContent = step.pill;
    this.tutorialTitle.textContent = step.title;
    this.tutorialBody.textContent = step.body;
    this.tutorialActionHint.textContent = step.actionHint;

    if (step.waitForAction === 'calibrate') {
      this.btnTutorialNext.classList.add('hidden');
    } else {
      this.btnTutorialNext.classList.remove('hidden');
      this.btnTutorialNext.textContent = this.sim.tutorialStepIndex === 3 ? 'START WATCH' : 'NEXT';
    }
  }

  private syncCalibrationModal(): void {
    const cal = this.sim.calibration;
    if (this.sim.screen !== 'calibrating' || !cal.active) {
      this.calibrationModal.classList.add('hidden');
      return;
    }
    this.calibrationModal.classList.remove('hidden');
    const line = this.sim.lines[cal.lineIndex];
    this.calModeBadge.textContent = cal.isEmergency ? 'EMERGENCY INTERLOCK' : 'PREVENTIVE CALIBRATION';
    this.calModeBadge.className = `badge ${cal.isEmergency ? 'badge-red' : 'badge-sky'}`;
    this.calLineTitle.textContent = `${line?.config.code ?? 'LINE A'} · SENSOR VALVE LOCK`;
    this.calTimerVal.textContent = `${cal.timeRemaining.toFixed(1)}s`;
    this.calTimerVal.style.color = cal.timeRemaining <= 3.5 ? '#ef4444' : '#f59e0b';

    this.calRootCausePanel.classList.toggle('hidden', !cal.rootCausePending);
    this.calDialStage.style.opacity = cal.rootCausePending ? '0.35' : '1';
    this.btnValveLock.disabled = cal.rootCausePending;

    this.calFeedback.textContent = cal.feedbackText;
    this.calFeedback.style.color =
      cal.feedbackTone === 'good' ? '#34d399' : cal.feedbackTone === 'bad' ? '#f87171' : '#9bb1c9';

    // Update valve pips
    const pips = this.calValvesIndicator.querySelectorAll<HTMLElement>('.valve-pip');
    pips.forEach((pip, idx) => {
      pip.classList.toggle('hidden', idx >= cal.totalValves);
      pip.classList.toggle('locked', idx < cal.lockedValves);
      pip.classList.toggle('active', idx === cal.lockedValves);
    });
  }

  private openSummaryModal(passed: boolean): void {
    const shift = this.sim.currentShift;
    const eff = Math.round(this.sim.efficiency);

    if (passed) {
      this.save.bestEfficiency = Math.max(this.save.bestEfficiency, eff);
      this.save.shiftsCleared = Math.max(this.save.shiftsCleared, this.sim.shiftIndex + 1);
      this.persistSave();
    }

    const grade = !passed ? 'F' : eff >= 95 ? 'S' : eff >= 85 ? 'A' : eff >= 72 ? 'B' : 'C';
    this.summaryBadge.textContent = passed ? 'SHIFT COMPLETE' : 'EFFICIENCY CRITICAL';
    this.summaryBadge.className = `badge ${passed ? 'badge-emerald' : 'badge-red'}`;
    this.summaryTitle.textContent = passed
      ? `${shift.badge}: ${shift.name} Cleared!`
      : `${shift.badge} Halted — Too Much Scrap`;

    this.summaryGrade.textContent = grade;
    this.summaryGrade.style.borderColor = passed ? '#2dd4bf' : '#ef4444';
    this.summaryGrade.style.color = passed ? '#2dd4bf' : '#ef4444';
    this.summaryTakeaway.textContent = passed
      ? shift.takeaway
      : 'Control limit breaches scrapped too many batches. Watch for trends early and lock the calibration valves before parts cross the red lines!';

    this.sumEff.textContent = `${eff}%`;
    this.sumSaved.textContent = `${this.sim.batchesSaved}`;
    this.sumScrap.textContent = `${this.sim.scrapRejected}`;
    this.sumFalse.textContent = `${this.sim.falseAlarms}`;

    const hasNext = passed && this.sim.shiftIndex + 1 < SHIFTS.length;
    this.btnSummaryNext.textContent = hasNext ? `NEXT: SHIFT ${this.sim.shiftIndex + 2}` : 'MAIN CONSOLE';
    this.summaryModal.classList.remove('hidden');
  }

  private showToast(text: string, tone: 'good' | 'warn' | 'bad' = 'warn'): void {
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    el.textContent = text;
    this.toastContainer.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 3000);
  }

  private processSimEvents(): void {
    const events = this.sim.drainEvents();
    for (const ev of events) {
      switch (ev.type) {
        case 'tick':
          this.sound.play('tick', { volume: 0.25 });
          break;
        case 'warn':
          this.sound.play('warn', { volume: 0.55 });
          break;
        case 'breach':
          this.sound.play('scrap', { volume: 0.7 });
          if (ev.message) this.showToast(ev.message, 'bad');
          break;
        case 'false_alarm':
          this.sound.play('false_alarm', { volume: 0.6 });
          if (ev.message) this.showToast(ev.message, 'warn');
          if (!this.sim.tutorialActive && !this.save.seenConcepts.includes('false_alarm')) {
            this.save.seenConcepts.push('false_alarm');
            this.persistSave();
            this.openConceptModal(CONCEPTS.false_alarm);
          }
          break;
        case 'cal_open':
          this.sound.play('ui_click');
          this.syncCalibrationModal();
          break;
        case 'cal_valve_lock':
          this.sound.play('valve_lock', { rate: ev.bullseye ? 1.18 : 1.0 });
          this.syncCalibrationModal();
          break;
        case 'cal_valve_miss':
          this.sound.play('valve_miss');
          this.syncCalibrationModal();
          break;
        case 'cal_success':
          this.sound.play('calibrate_ok');
          this.syncCalibrationModal();
          if (ev.message) this.showToast(ev.message, 'good');
          break;
        case 'cal_fail':
          this.sound.play('scrap');
          this.syncCalibrationModal();
          if (ev.message) this.showToast(ev.message, 'bad');
          break;
        case 'tutorial_step':
          this.syncTutorialBanner();
          break;
        case 'shift_complete': {
          const passed = this.sim.efficiency >= 60;
          this.sound.play(passed ? 'shift_clear' : 'scrap');
          this.openSummaryModal(passed);
          break;
        }
        case 'game_over':
          this.sound.play('scrap');
          this.openSummaryModal(false);
          break;
      }
    }
  }

  private syncHud(): void {
    const shift = this.sim.currentShift;
    const rem = Math.max(0, shift.durationSec - this.sim.shiftTimeElapsed);
    const mins = Math.floor(rem / 60);
    const secs = Math.floor(rem % 60);

    this.hudShiftBadge.textContent = shift.badge;
    this.hudShiftName.textContent = shift.name;
    this.hudTimer.textContent = this.sim.tutorialActive
      ? 'GUIDED'
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const pct = this.sim.tutorialActive ? 0 : (this.sim.shiftTimeElapsed / shift.durationSec) * 100;
    this.hudProgressFill.style.width = `${Math.min(100, pct)}%`;

    const eff = Math.round(this.sim.efficiency);
    this.hudEfficiency.textContent = `${eff}%`;
    this.hudEfficiency.className = `stat-value mono ${
      eff >= 80 ? 'text-teal' : eff >= 60 ? 'text-amber' : 'text-red'
    }`;
    this.hudSaved.textContent = `${this.sim.batchesSaved}`;
    this.hudScrap.textContent = `${this.sim.scrapRejected}`;

    // Update each visible production line card
    this.sim.lines.forEach((line, idx) => {
      const card = this.lineCards[idx];
      const led = this.lineLeds[idx];
      const tag = this.lineStatuses[idx];
      const valEl = this.lineLastVals[idx];
      const hintEl = this.lineHints[idx];
      const btn = this.btnCalibrates[idx];
      if (!card) return;

      card.classList.toggle('state-warning', line.status === 'warning');
      card.classList.toggle('state-breach', line.status === 'breach');

      led.className = `status-led led-${line.status}`;
      tag.className = `status-tag tag-${line.status}`;
      tag.textContent =
        line.status === 'breach'
          ? 'LIMIT BREACH'
          : line.status === 'warning'
            ? 'DRIFT WATCH'
            : 'NOMINAL';

      const last = line.points[line.points.length - 1];
      if (last) {
        valEl.textContent = `${last.actualValue.toFixed(2)} mm`;
      }

      if (line.status === 'breach') {
        hintEl.textContent = 'Control limit breached! Calibrate immediately to stop scrap!';
        hintEl.style.color = '#fca5a5';
      } else if (line.status === 'warning') {
        hintEl.textContent = 'Process trending outside normal noise — preventive calibration advised!';
        hintEl.style.color = '#fcd34d';
      } else {
        hintEl.textContent = 'Normal random variation within ±1σ–2σ tolerance bands';
        hintEl.style.color = '#9bb1c9';
      }

      btn.classList.toggle('urgent', line.status === 'warning');
      btn.classList.toggle('critical', line.status === 'breach');
    });
  }

  private updateMuteUI(): void {
    const muted = this.sound.isMuted();
    this.muteIcon.textContent = muted ? '✕' : '♪';
    this.btnMute.setAttribute('aria-pressed', String(muted));
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;
    const confirmPressed = Boolean(pad.buttons[0]?.pressed);
    if (confirmPressed && !this.prevGamepadConfirm) {
      if (this.sim.screen === 'calibrating') {
        this.sim.attemptValveLock();
        this.processSimEvents();
      } else if (this.sim.screen === 'playing') {
        this.sim.triggerCalibrate(this.findMostUrgentLine());
        this.processSimEvents();
      } else if (this.sim.screen === 'concept') {
        this.closeConceptModal();
      }
    }
    this.prevGamepadConfirm = confirmPressed;
  }

  private renderFrame(): void {
    for (let i = 0; i < this.sim.lines.length; i++) {
      renderLineChart(this.lineCanvases[i], this.sim.lines[i], this.elapsedSec);
    }
    if (this.sim.screen === 'calibrating' && this.sim.calibration.active) {
      this.syncCalibrationModal();
      renderValveDial(this.valveCanvas, this.sim.calibration);
    }
  }

  private loop = (nowMs: number): void => {
    const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    this.elapsedSec += dt;

    this.pollGamepad();
    this.sim.step(dt);
    this.processSimEvents();
    this.syncHud();
    this.renderFrame();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private registerWindowHandle(): void {
    const app = this;
    window.game = {
      get state() {
        return app.sim.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.elapsedSec += dt;
          app.sim.step(dt);
          app.processSimEvents();
        }
        app.syncHud();
        app.renderFrame();
      },
      pause() {
        app.sim.paused = true;
      },
      resume() {
        app.sim.paused = false;
      },
      startShift(shiftIndex = 0, skipTutorial = false) {
        app.startShift(shiftIndex, !skipTutorial);
      },
      triggerCalibrate(lineIndex = 0) {
        app.sim.triggerCalibrate(lineIndex);
        app.processSimEvents();
        app.syncCalibrationModal();
        app.renderFrame();
      },
      attemptValveLock() {
        app.sim.attemptValveLock();
        app.processSimEvents();
        app.syncCalibrationModal();
        app.renderFrame();
      },
    };
  }
}

const app = new ControlLimitWatchApp();
app.boot();
