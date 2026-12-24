import EventEmitter from 'eventemitter3';
import { CONCEPTS, LEVELS, TOOL_COSTS, TUTORIAL_STEPS } from '../data/levels';
import {
  ConceptId,
  IsolatorStiffness,
  LevelConfig,
  SaveProgress,
  TestResult,
  ToolType,
} from '../types';
import { SoundController } from '../audio';

export interface HudSyncPayload {
  levelIndex: number;
  level: LevelConfig;
  budget: number;
  activeTool: ToolType;
  running: boolean;
  elapsedSec: number;
  storyDriftPct: number[];
  storyPeakDriftPct: number[];
  peakDriftPct: number;
  integrityPct: number;
  effectiveNaturalFreqHz: number;
  isResonantPulseActive: boolean;
  seismoHistory: number[];
  rebarCount: number;
  isolatorCount: number;
  isolatorStiffness: IsolatorStiffness;
  tmdInstalled: boolean;
  tmdFreqHz: number;
  isTitleMode: boolean;
}

export class HudController {
  private bus: EventEmitter;
  private soundCtrl: SoundController;
  private progress: SaveProgress;
  private lastPayload: HudSyncPayload | null = null;
  private tutorialStep = 0;
  private tutorialActive = false;
  private conceptQueue: ConceptId[] = [];
  private isGlossaryMode = false;

  // DOM refs
  private titleOverlay = document.getElementById('title-overlay')!;
  private topHud = document.getElementById('top-hud')!;
  private midHud = document.getElementById('mid-hud')!;
  private bottomDock = document.getElementById('bottom-dock')!;

  private hudLevelLabel = document.getElementById('hud-level-label')!;
  private hudLevelName = document.getElementById('hud-level-name')!;
  private hudBudget = document.getElementById('hud-budget')!;
  private hudCodeLimit = document.getElementById('hud-code-limit')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private hudBldgFreq = document.getElementById('hud-bldg-freq')!;
  private hudPulseFreq = document.getElementById('hud-pulse-freq')!;
  private driftRows = document.getElementById('drift-rows')!;
  private seismoCanvas = document.getElementById('seismo-canvas') as HTMLCanvasElement;
  private seismoCtx = this.seismoCanvas.getContext('2d');

  private tuningStrip = document.getElementById('tuning-strip')!;
  private btnQuake = document.getElementById('btn-quake') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private tutBanner = document.getElementById('tutorial-banner')!;
  private tutStepLabel = document.getElementById('tut-step-label')!;
  private tutText = document.getElementById('tut-text')!;
  private tutNext = document.getElementById('tut-next') as HTMLButtonElement;
  private tutSkip = document.getElementById('tut-skip') as HTMLButtonElement;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptTag = document.getElementById('concept-tag')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptDiagram = document.getElementById('concept-diagram')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptTip = document.getElementById('concept-tip')!;
  private conceptClose = document.getElementById('concept-close') as HTMLButtonElement;
  private glossaryTabs = document.getElementById('glossary-tabs')!;

  private resultModal = document.getElementById('result-modal')!;
  private resultTag = document.getElementById('result-tag')!;
  private resultTitle = document.getElementById('result-title')!;
  private resultStars = document.getElementById('result-stars')!;
  private resultBody = document.getElementById('result-body')!;
  private resDrift = document.getElementById('res-drift')!;
  private resIntegrity = document.getElementById('res-integrity')!;
  private resBudget = document.getElementById('res-budget')!;
  private resultLesson = document.getElementById('result-lesson')!;
  private resultRetry = document.getElementById('result-retry') as HTMLButtonElement;
  private resultNext = document.getElementById('result-next') as HTMLButtonElement;

  private toolButtons: Record<ToolType, HTMLButtonElement> = {
    rebar: document.getElementById('tool-rebar') as HTMLButtonElement,
    isolator: document.getElementById('tool-isolator') as HTMLButtonElement,
    tmd: document.getElementById('tool-tmd') as HTMLButtonElement,
    remove: document.getElementById('tool-remove') as HTMLButtonElement,
  };

  private renderedStoryCount = -1;
  private lastTuningKey = '';

  constructor(bus: EventEmitter, soundCtrl: SoundController, progress: SaveProgress) {
    this.bus = bus;
    this.soundCtrl = soundCtrl;
    this.progress = progress;

    this.bindDomEvents();
    this.bindBusEvents();
    this.updateMuteIcon();
  }

  private bindDomEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.soundCtrl.unlockAndPlayBgm();
      this.soundCtrl.playSfx('ui_click', { volume: 0.55 });
      this.startFromTitle();
    });

    this.btnMute.addEventListener('click', () => {
      this.soundCtrl.toggleMute();
      this.updateMuteIcon();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.soundCtrl.playSfx('ui_click', { volume: 0.45 });
      this.openGlossary('compression_tension');
    });

    (Object.keys(this.toolButtons) as ToolType[]).forEach((tool) => {
      this.toolButtons[tool].addEventListener('click', () => {
        this.bus.emit('ui:selectTool', tool);
      });
    });

    this.btnQuake.addEventListener('click', () => {
      if (this.tutorialActive && this.tutorialStep === 3) {
        this.finishTutorial();
      }
      this.bus.emit('ui:toggleQuake');
    });

    this.tutNext.addEventListener('click', () => {
      this.soundCtrl.playSfx('ui_click', { volume: 0.45 });
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.tutorialStep++;
        this.renderTutorial();
      } else {
        this.finishTutorial();
      }
    });

    this.tutSkip.addEventListener('click', () => {
      this.soundCtrl.playSfx('ui_click', { volume: 0.4 });
      this.finishTutorial();
    });

    this.conceptClose.addEventListener('click', () => {
      this.soundCtrl.playSfx('ui_click', { volume: 0.45 });
      this.closeConceptModal();
    });

    this.resultRetry.addEventListener('click', () => {
      this.soundCtrl.playSfx('ui_click', { volume: 0.5 });
      this.resultModal.classList.add('hidden');
      this.setModalOpen(false);
      this.bus.emit('ui:retryLevel');
    });

    this.resultNext.addEventListener('click', () => {
      this.soundCtrl.playSfx('ui_click', { volume: 0.55 });
      this.resultModal.classList.add('hidden');
      this.setModalOpen(false);
      this.bus.emit('ui:nextLevel');
    });
  }

  private bindBusEvents(): void {
    this.bus.on('hud:sync', (payload: HudSyncPayload) => {
      this.lastPayload = payload;
      this.renderHud(payload);
    });

    this.bus.on('level:entered', (levelIndex: number) => {
      const lvl = LEVELS[levelIndex];
      if (!lvl) return;
      if (levelIndex === 0) {
        // Start Level 1 immediately into live cutaway gameplay with the non-blocking interactive tutorial!
        if (!this.progress.tutorialDone) {
          this.startTutorial();
        }
        return;
      }
      const unseen = lvl.introConcepts.filter((id) => !this.progress.seenConcepts.includes(id));
      if (unseen.length > 0) {
        this.conceptQueue.push(...unseen);
        this.showNextConcept();
      }
    });

    this.bus.on('action:placed', (info: { tool: ToolType }) => {
      if (this.tutorialActive && this.tutorialStep === 1 && info.tool === 'rebar') {
        this.tutorialStep = 2;
        this.renderTutorial();
      }
    });

    this.bus.on('test:finished', (result: TestResult) => {
      this.showResultModal(result);
    });
  }

  private setModalOpen(open: boolean): void {
    const uiRoot = document.getElementById('ui-root');
    if (uiRoot) {
      uiRoot.style.visibility = open ? 'hidden' : 'visible';
    }
  }

  startFromTitle(): void {
    this.titleOverlay.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.midHud.classList.remove('hidden');
    this.bottomDock.classList.remove('hidden');
    this.setModalOpen(false);
    this.bus.emit('ui:startGame');
  }

  private updateMuteIcon(): void {
    this.btnMute.textContent = this.soundCtrl.isMuted() ? 'SFX OFF' : 'SFX ON';
  }

  private startTutorial(): void {
    this.tutorialActive = true;
    this.tutorialStep = 0;
    this.tutBanner.classList.remove('hidden');
    this.renderTutorial();
  }

  private renderTutorial(): void {
    const item = TUTORIAL_STEPS[this.tutorialStep];
    if (!item) {
      this.finishTutorial();
      return;
    }
    this.tutStepLabel.textContent = item.step;
    this.tutText.textContent = item.text;
    this.tutNext.textContent = item.action;
  }

  private finishTutorial(): void {
    this.tutorialActive = false;
    this.progress.tutorialDone = true;
    this.tutBanner.classList.add('hidden');
    this.bus.emit('progress:save');
  }

  private showNextConcept(): void {
    if (this.conceptQueue.length === 0) {
      this.setModalOpen(false);
      if (this.lastPayload?.levelIndex === 0 && !this.progress.tutorialDone) {
        this.startTutorial();
      }
      return;
    }
    const id = this.conceptQueue.shift()!;
    if (!this.progress.seenConcepts.includes(id)) {
      this.progress.seenConcepts.push(id);
      this.bus.emit('progress:save');
    }
    this.isGlossaryMode = false;
    this.glossaryTabs.classList.add('hidden');
    this.renderConcept(id);
    this.setModalOpen(true);
    this.conceptModal.classList.remove('hidden');
  }

  private openGlossary(initialId: ConceptId): void {
    this.isGlossaryMode = true;
    this.glossaryTabs.classList.remove('hidden');
    this.glossaryTabs.innerHTML = '';

    const allIds = Object.keys(CONCEPTS) as ConceptId[];
    for (const id of allIds) {
      const btn = document.createElement('button');
      btn.className = 'tune-chip' + (id === initialId ? ' active' : '');
      btn.textContent = CONCEPTS[id].shortName;
      btn.addEventListener('click', () => {
        this.soundCtrl.playSfx('ui_click', { volume: 0.4 });
        this.glossaryTabs.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderConcept(id);
      });
      this.glossaryTabs.appendChild(btn);
    }

    this.renderConcept(initialId);
    this.setModalOpen(true);
    this.conceptModal.classList.remove('hidden');
  }

  private renderConcept(id: ConceptId): void {
    const c = CONCEPTS[id];
    this.conceptTag.textContent = c.tag;
    this.conceptTitle.textContent = c.title;
    this.conceptDiagram.innerHTML = c.svg;
    this.conceptBody.textContent = c.body;
    this.conceptTip.textContent = c.tip;
  }

  private closeConceptModal(): void {
    this.conceptModal.classList.add('hidden');
    if (!this.isGlossaryMode) {
      this.showNextConcept();
    } else {
      this.setModalOpen(false);
    }
  }

  private showResultModal(result: TestResult): void {
    this.resultTag.textContent = result.passed
      ? 'SHAKE-TABLE CODE PASSED'
      : 'STRUCTURAL CODE FAILURE';
    this.resultTitle.textContent = result.passed
      ? 'SCHOOL SURVIVED SAFELY!'
      : 'REINFORCEMENT NEEDED';
    this.resultTitle.style.color = result.passed ? '#22c55e' : '#f97316';

    const filled = '★'.repeat(result.stars);
    const empty = '☆'.repeat(3 - result.stars);
    this.resultStars.textContent = filled + empty;
    this.resultStars.style.color = result.passed ? '#f59e0b' : '#475569';

    this.resultBody.textContent = result.reason;
    this.resDrift.textContent = `${result.peakDriftPct.toFixed(2)}%`;
    this.resDrift.style.color =
      result.peakDriftPct <= result.codeLimitPct ? '#22c55e' : '#ef4444';

    this.resIntegrity.textContent = `${result.integrityPct}%`;
    this.resIntegrity.style.color = result.integrityPct >= 80 ? '#22c55e' : '#ef4444';

    this.resBudget.textContent = `$${result.budgetLeft}`;
    this.resultLesson.textContent = result.lesson;

    const isLastLevel = (this.lastPayload?.levelIndex ?? 0) >= LEVELS.length - 1;
    if (result.passed) {
      this.resultNext.classList.remove('hidden');
      this.resultNext.textContent = isLastLevel ? 'PLAY AGAIN FROM LVL 1' : 'NEXT CHALLENGE';
    } else {
      this.resultNext.classList.add('hidden');
    }

    this.setModalOpen(true);
    this.resultModal.classList.remove('hidden');
  }

  private renderHud(p: HudSyncPayload): void {
    if (p.isTitleMode) return;

    this.hudLevelLabel.textContent = `LEVEL ${p.level.id}/${LEVELS.length}`;
    this.hudLevelName.textContent = `${p.level.name} · M ${p.level.magnitude.toFixed(1)}`;
    this.hudBudget.textContent = `$${p.budget}`;
    this.hudCodeLimit.textContent = `≤ ${p.level.codeDriftLimitPct.toFixed(1)}%`;

    if (p.running) {
      const rem = Math.max(0, p.level.quakeDurationSec - p.elapsedSec);
      this.hudTimer.textContent = p.isResonantPulseActive
        ? `RESONANCE! ${rem.toFixed(1)}s`
        : `QUAKE ${rem.toFixed(1)}s`;
      this.hudTimer.style.color = p.isResonantPulseActive ? '#ef4444' : '#f59e0b';
      this.btnQuake.textContent = 'STOP / EDIT';
      this.btnQuake.classList.remove('btn-amber');
    } else {
      this.hudTimer.textContent = 'READY';
      this.hudTimer.style.color = '#38bdf8';
      this.btnQuake.textContent = 'RUN QUAKE TEST';
      this.btnQuake.classList.add('btn-amber');
    }

    this.hudBldgFreq.textContent = `Bldg: ${p.effectiveNaturalFreqHz.toFixed(1)} Hz`;
    this.hudPulseFreq.textContent = `Pulse: ${p.level.resonantPulseFreqHz.toFixed(1)} Hz`;

    // Tool buttons
    (Object.keys(this.toolButtons) as ToolType[]).forEach((tool) => {
      const btn = this.toolButtons[tool];
      const unlocked = p.level.unlockedTools.includes(tool);
      btn.disabled = !unlocked || p.running;
      btn.classList.toggle('active', p.activeTool === tool && unlocked);
      btn.classList.toggle('locked', !unlocked);

      const costEl = btn.querySelector('.tool-cost');
      if (costEl) {
        if (!unlocked) {
          costEl.textContent = tool === 'isolator' ? 'Lvl 2' : 'Lvl 3';
        } else if (tool === 'remove') {
          costEl.textContent = 'Refund';
        } else {
          costEl.textContent = `$${TOOL_COSTS[tool]}`;
        }
      }
    });

    // Tuning Strip (for Base Isolator stiffness or Roof TMD frequency)
    const showIsoTune =
      !p.running &&
      p.level.unlockedTools.includes('isolator') &&
      (p.activeTool === 'isolator' || p.isolatorCount > 0);
    const showTmdTune =
      !p.running &&
      p.level.unlockedTools.includes('tmd') &&
      (p.activeTool === 'tmd' || p.tmdInstalled);

    const tuningKey = `${showIsoTune}:${p.isolatorStiffness}:${showTmdTune}:${p.tmdFreqHz.toFixed(1)}:${p.effectiveNaturalFreqHz.toFixed(1)}`;
    if (tuningKey !== this.lastTuningKey) {
      this.lastTuningKey = tuningKey;
      if (!showIsoTune && !showTmdTune) {
        this.tuningStrip.classList.add('hidden');
      } else {
        this.tuningStrip.classList.remove('hidden');
        this.renderTuningStrip(showIsoTune, showTmdTune, p);
      }
    }

    // Story Drift Bars (top story on top)
    if (this.renderedStoryCount !== p.level.stories) {
      this.renderedStoryCount = p.level.stories;
      this.driftRows.innerHTML = '';
      for (let s = p.level.stories - 1; s >= 0; s--) {
        const row = document.createElement('div');
        row.className = 'drift-row';
        row.innerHTML = `
          <div class="drift-row-top">
            <span>Floor ${s + 1}</span>
            <span id="drift-val-${s}" style="font-family: var(--font-mono);">0.00%</span>
          </div>
          <div class="drift-bar-bg">
            <div class="drift-bar-fill" id="drift-fill-${s}"></div>
            <div class="drift-limit-line"></div>
          </div>
        `;
        this.driftRows.appendChild(row);
      }
    }

    const maxScalePct = p.level.codeDriftLimitPct / 0.72; // puts red limit line at 72%
    for (let s = 0; s < p.level.stories; s++) {
      const val = p.running ? p.storyDriftPct[s] : p.storyPeakDriftPct[s];
      const valEl = document.getElementById(`drift-val-${s}`);
      const fillEl = document.getElementById(`drift-fill-${s}`);
      if (valEl && fillEl) {
        valEl.textContent = `${val.toFixed(2)}%`;
        const wPct = Math.min(100, (val / maxScalePct) * 100);
        fillEl.style.width = `${wPct}%`;
        if (val > p.level.codeDriftLimitPct) {
          fillEl.style.backgroundColor = '#ef4444';
          valEl.style.color = '#ef4444';
        } else if (val > p.level.codeDriftLimitPct * 0.78) {
          fillEl.style.backgroundColor = '#f59e0b';
          valEl.style.color = '#f59e0b';
        } else {
          fillEl.style.backgroundColor = '#22c55e';
          valEl.style.color = '#cbd5e1';
        }
      }
    }

    // Seismograph wave canvas
    this.drawSeismograph(p.seismoHistory, p.isResonantPulseActive);
  }

  private renderTuningStrip(
    showIso: boolean,
    showTmd: boolean,
    p: HudSyncPayload
  ): void {
    this.tuningStrip.innerHTML = '';

    if (showIso) {
      const grp = document.createElement('div');
      grp.className = 'tune-group';
      const lbl = document.createElement('span');
      lbl.textContent = 'Isolator Flex:';
      lbl.style.color = '#94a3b8';
      grp.appendChild(lbl);

      (['stiff', 'balanced', 'soft'] as IsolatorStiffness[]).forEach((mode) => {
        const btn = document.createElement('button');
        btn.className = 'tune-chip' + (p.isolatorStiffness === mode ? ' active' : '');
        btn.textContent = mode[0].toUpperCase() + mode.slice(1);
        btn.addEventListener('click', () => {
          this.bus.emit('ui:setIsolatorStiffness', mode);
        });
        grp.appendChild(btn);
      });
      this.tuningStrip.appendChild(grp);
    }

    if (showTmd) {
      const grp = document.createElement('div');
      grp.className = 'tune-group';
      const matched = Math.abs(p.tmdFreqHz - p.effectiveNaturalFreqHz) <= 0.25;
      const lbl = document.createElement('span');
      lbl.innerHTML = `Damper Tune: <b style="font-family: var(--font-mono); color:${matched ? '#22c55e' : '#f59e0b'}">${p.tmdFreqHz.toFixed(1)} Hz</b>`;
      grp.appendChild(lbl);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '1.0';
      slider.max = '2.8';
      slider.step = '0.1';
      slider.value = p.tmdFreqHz.toFixed(1);
      slider.className = 'tune-slider';
      slider.addEventListener('input', () => {
        this.bus.emit('ui:setTmdFreq', parseFloat(slider.value));
      });
      grp.appendChild(slider);

      const matchBadge = document.createElement('span');
      matchBadge.style.fontSize = '11px';
      matchBadge.style.color = matched ? '#22c55e' : '#94a3b8';
      matchBadge.textContent = matched ? 'TUNED!' : `Match ${p.effectiveNaturalFreqHz.toFixed(1)} Hz`;
      grp.appendChild(matchBadge);

      this.tuningStrip.appendChild(grp);
    }
  }

  private drawSeismograph(history: number[], resonant: boolean): void {
    const ctx = this.seismoCtx;
    if (!ctx) return;
    const w = this.seismoCanvas.width;
    const h = this.seismoCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Centerline
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    // Waveform
    ctx.strokeStyle = resonant ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const len = history.length;
    for (let i = 0; i < len; i++) {
      const x = (i / Math.max(1, len - 1)) * w;
      const y = h / 2 - Math.max(-1, Math.min(1, history[i])) * (h * 0.42);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
