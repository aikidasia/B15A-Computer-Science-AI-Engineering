import { COMPONENT_CATALOG, CONCEPT_POPUPS, ERAS, VOCABULARY } from '../data/catalog';
import { LEVELS } from '../data/levels';
import type { SwitchyardScene } from '../scenes/SwitchyardScene';
import type { SwitchyardAudio } from '../systems/audio';
import { persistSave } from '../systems/storage';
import type { RowEvalResult } from '../systems/simulator';
import type { ComponentKind, LevelSpec, SaveData, SimulationMetrics, ToolMode } from '../types';

export class HudController {
  private scene: SwitchyardScene;
  private audio: SwitchyardAudio;
  private save: SaveData;

  private titleOverlay: HTMLElement;
  private hudRoot: HTMLElement;
  private levelBadgeEl: HTMLElement;
  private eraBadgeEl: HTMLElement;
  private speedValEl: HTMLElement;
  private areaMeterEl: HTMLElement;
  private powerMeterEl: HTMLElement;
  private heatMeterEl: HTMLElement;
  private objectiveTextEl: HTMLElement;
  private truthTableBodyEl: HTMLElement;
  private paletteBarEl: HTMLElement;
  private statusToastEl: HTMLElement;
  private tutorialBannerEl: HTMLElement;
  private tutorialTitleEl: HTMLElement;
  private tutorialDescEl: HTMLElement;
  private runBtn: HTMLButtonElement;
  private stepBtn: HTMLButtonElement;
  private resetBtn: HTMLButtonElement;
  private overclockBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;
  private truthToggleBtn: HTMLButtonElement;
  private rightPanelEl: HTMLElement;

  // Modals
  private modalBackdrop: HTMLElement;
  private modalTitle: HTMLElement;
  private modalBadge: HTMLElement;
  private modalBody: HTMLElement;
  private modalActions: HTMLElement;

  private statusTimeout: number | null = null;
  public screen: 'title' | 'playing' | 'gameover' = 'title';
  private conceptQueue: string[] = [];

  constructor(scene: SwitchyardScene, audio: SwitchyardAudio, save: SaveData) {
    this.scene = scene;
    this.audio = audio;
    this.save = save;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.hudRoot = document.getElementById('hud-root')!;
    this.levelBadgeEl = document.getElementById('hud-level-badge')!;
    this.eraBadgeEl = document.getElementById('hud-era-badge')!;
    this.speedValEl = document.getElementById('hud-speed-val')!;
    this.areaMeterEl = document.getElementById('meter-area')!;
    this.powerMeterEl = document.getElementById('meter-power')!;
    this.heatMeterEl = document.getElementById('meter-heat')!;
    this.objectiveTextEl = document.getElementById('objective-text')!;
    this.truthTableBodyEl = document.getElementById('truth-table-body')!;
    this.paletteBarEl = document.getElementById('palette-bar')!;
    this.statusToastEl = document.getElementById('status-toast')!;
    this.tutorialBannerEl = document.getElementById('tutorial-banner')!;
    this.tutorialTitleEl = document.getElementById('tutorial-title')!;
    this.tutorialDescEl = document.getElementById('tutorial-desc')!;
    this.runBtn = document.getElementById('btn-run') as HTMLButtonElement;
    this.stepBtn = document.getElementById('btn-step') as HTMLButtonElement;
    this.resetBtn = document.getElementById('btn-reset') as HTMLButtonElement;
    this.overclockBtn = document.getElementById('btn-overclock') as HTMLButtonElement;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.truthToggleBtn = document.getElementById('btn-truth-toggle') as HTMLButtonElement;
    this.rightPanelEl = document.getElementById('right-panel')!;

    this.modalBackdrop = document.getElementById('modal-backdrop')!;
    this.modalTitle = document.getElementById('modal-title')!;
    this.modalBadge = document.getElementById('modal-badge')!;
    this.modalBody = document.getElementById('modal-body')!;
    this.modalActions = document.getElementById('modal-actions')!;

    this.bindControls();
    this.bindSceneEvents();
    this.updateMuteLabel();
  }

  private bindControls(): void {
    const startBtn = document.getElementById('btn-start-game');
    startBtn?.addEventListener('click', () => this.startGame());

    this.runBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      if (this.scene.simRunning) {
        this.scene.stopSimulation();
      } else {
        this.scene.startTruthTableRun();
      }
    });

    this.stepBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.scene.stepTruthTable();
    });

    this.resetBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.scene.resetBoard();
    });

    this.overclockBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.scene.setOverclock(!this.scene.overclocked);
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    document.getElementById('btn-levels')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.openLevelSelector();
    });

    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.openGlossary();
    });

    document.getElementById('btn-tutorial-skip')?.addEventListener('click', () => {
      this.scene.tutorialActive = false;
      this.save.tutorialCompleted = true;
      void persistSave(this.save);
      this.renderTutorial();
    });

    this.truthToggleBtn.addEventListener('click', () => {
      this.rightPanelEl.classList.toggle('drawer-open');
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      if (e.key === 'Escape') {
        if (!this.modalBackdrop.classList.contains('hidden')) {
          this.closeModal();
        } else {
          this.scene.setTool('wire');
        }
      } else if (e.key === 'w' || e.key === 'W') {
        this.scene.setTool('wire');
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'Backspace') {
        this.scene.setTool('erase');
      } else if (e.key === ' ' && this.modalBackdrop.classList.contains('hidden')) {
        e.preventDefault();
        if (this.scene.simRunning) this.scene.stopSimulation();
        else this.scene.startTruthTableRun();
      }
    });
  }

  private bindSceneEvents(): void {
    this.scene.bus.on('levelLoaded', (level: LevelSpec) => {
      this.renderPalette(level);
      this.renderHud();
      this.renderTutorial();
      if (this.screen === 'playing') {
        this.queueUnseenConcepts(level);
      }
    });

    this.scene.bus.on('stateChanged', () => {
      this.renderHud();
      this.renderTutorial();
    });

    this.scene.bus.on('tutorialProgress', () => {
      this.renderTutorial();
    });

    this.scene.bus.on('statusMessage', (msg: string, tone: 'info' | 'warn' | 'ok') => {
      this.showToast(msg, tone);
    });

    this.scene.bus.on('testFinished', (metrics: SimulationMetrics, _rows: RowEvalResult[]) => {
      this.renderHud();
      if (metrics.allPassed) {
        this.recordLevelVictory(metrics);
        this.openVictoryModal(metrics);
      }
    });
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');
    this.scene.setTitleDemoMode(false);
    const startLvl = Math.min(this.save.unlockedLevel, 1);
    this.scene.loadLevel(startLvl, !this.save.tutorialCompleted && startLvl === 1);
  }

  public dismissModal(): void {
    this.closeModal();
  }

  private updateMuteLabel(): void {
    const muted = this.audio.isMuted();
    this.muteBtn.textContent = muted ? '🔇 OFF' : '🔊 SFX';
    this.muteBtn.setAttribute('aria-pressed', String(muted));
  }

  private showToast(msg: string, tone: 'info' | 'warn' | 'ok'): void {
    this.statusToastEl.textContent = msg;
    this.statusToastEl.className = `status-toast visible tone-${tone}`;
    if (this.statusTimeout !== null) {
      window.clearTimeout(this.statusTimeout);
    }
    this.statusTimeout = window.setTimeout(() => {
      this.statusToastEl.classList.remove('visible');
    }, 3200);
  }

  private renderPalette(level: LevelSpec): void {
    this.paletteBarEl.innerHTML = '';

    const makeToolBtn = (mode: ToolMode, label: string, sub: string, iconHtml: string, vocabKey?: string) => {
      const wrap = document.createElement('div');
      wrap.className = 'palette-item';
      wrap.dataset.tool = mode;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-btn';
      btn.innerHTML = `
        <span class="pal-icon">${iconHtml}</span>
        <span class="pal-text">
          <span class="pal-name">${label}</span>
          <span class="pal-sub">${sub}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.scene.setTool(mode);
      });
      wrap.appendChild(btn);

      if (vocabKey) {
        const infoBtn = document.createElement('button');
        infoBtn.type = 'button';
        infoBtn.className = 'pal-info-btn';
        infoBtn.title = `Learn about ${label}`;
        infoBtn.textContent = '?';
        infoBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.openVocabCard(vocabKey);
        });
        wrap.appendChild(infoBtn);
      }

      this.paletteBarEl.appendChild(wrap);
    };

    makeToolBtn('wire', 'Wire', 'Click pins', '<span class="glyph-wire">⚡</span>');
    makeToolBtn('erase', 'Remove', 'Right-click', '<span class="glyph-erase">✕</span>');

    for (const kind of level.allowedComponents) {
      const spec = COMPONENT_CATALOG[kind];
      const sizeStr = `${spec.width}×${spec.height}`;
      const statStr =
        spec.coolingC
          ? `-${spec.coolingC}°C`
          : `${sizeStr} • ${spec.powerW}W • ${spec.heatC}°C`;
      const imgHtml = `<img src="assets/sprites/${spec.spriteKey}.png" alt="${spec.shortName}" />`;
      makeToolBtn(kind, spec.shortName, statStr, imgHtml, spec.vocabKey);
    }
  }

  private renderHud(): void {
    const level = this.scene.currentLevel;
    const era = ERAS[level.era];
    const m = this.scene.lastMetrics;
    if (!m) return;

    this.levelBadgeEl.textContent = `L${level.id}: ${level.title}`;
    this.eraBadgeEl.textContent = era.shortName;
    this.eraBadgeEl.style.borderColor = era.accentHex;
    this.eraBadgeEl.style.color = era.accentHex;

    this.speedValEl.textContent = m.speedFormatted;

    this.areaMeterEl.innerHTML = `<span class="m-lbl">AREA</span><span class="m-val">${m.areaUsed}/${level.maxArea}</span>`;
    this.areaMeterEl.classList.toggle('over', !m.areaOk);

    this.powerMeterEl.innerHTML = `<span class="m-lbl">POWER</span><span class="m-val">${m.powerW}/${level.maxPowerW}W</span>`;
    this.powerMeterEl.classList.toggle('over', !m.powerOk);

    this.heatMeterEl.innerHTML = `<span class="m-lbl">HEAT</span><span class="m-val">${m.totalHeatC}/${level.maxHeatC}°C</span>`;
    this.heatMeterEl.classList.toggle('over', !m.heatOk);

    this.objectiveTextEl.textContent = level.objective;

    // Overclock button visibility
    if (level.allowOverclock) {
      this.overclockBtn.classList.remove('hidden');
      this.overclockBtn.classList.toggle('active', this.scene.overclocked);
      this.overclockBtn.textContent = this.scene.overclocked ? '⚡ OC 2× ON' : '⚡ OC 1×';
    } else {
      this.overclockBtn.classList.add('hidden');
    }

    // Run button state
    this.runBtn.textContent = this.scene.simRunning ? '■ STOP' : '▶ RUN TEST';
    this.runBtn.classList.toggle('running', this.scene.simRunning);

    // Highlight active tool in palette
    const items = this.paletteBarEl.querySelectorAll<HTMLElement>('.palette-item');
    items.forEach((el) => {
      const tool = el.dataset.tool as ToolMode;
      el.classList.toggle('selected', tool === this.scene.toolMode);
    });

    // Render Truth Table rows
    this.renderTruthTable(level);
  }

  private renderTruthTable(level: LevelSpec): void {
    const inputTerms = level.fixedTerminals.filter((t) => t.kind === 'input');
    const outputTerms = level.fixedTerminals.filter((t) => t.kind === 'output');

    let html = '<thead><tr>';
    for (const inp of inputTerms) {
      html += `<th>${inp.label.replace(' ⚡', '')}</th>`;
    }
    for (const out of outputTerms) {
      html += `<th>${out.label}</th>`;
    }
    html += '<th>OK</th></tr></thead><tbody>';

    level.truthTable.forEach((row, idx) => {
      const res = this.scene.lastRowResults[idx];
      const activeClass = this.scene.simRowIndex === idx ? 'row-active' : '';
      const passClass = res ? (res.passed ? 'row-pass' : 'row-fail') : '';
      html += `<tr class="${activeClass} ${passClass}">`;
      for (const inp of inputTerms) {
        const v = row.inputs[inp.id] ? '1' : '0';
        html += `<td class="bit-${v}">${v}</td>`;
      }
      for (const out of outputTerms) {
        const exp = row.expected[out.id] ? '1' : '0';
        html += `<td class="bit-${exp}">${exp}</td>`;
      }
      const statusGlyph = res ? (res.noiseGlitch ? '⚡' : res.passed ? '✓' : '✗') : '•';
      html += `<td class="status-cell">${statusGlyph}</td></tr>`;
    });

    html += '</tbody>';
    this.truthTableBodyEl.innerHTML = html;
  }

  private renderTutorial(): void {
    const steps = this.scene.currentLevel.tutorialSteps;
    if (!this.scene.tutorialActive || !steps || this.screen !== 'playing') {
      this.tutorialBannerEl.classList.add('hidden');
      this.clearToolHighlights();
      return;
    }

    const step = steps[this.scene.tutorialStepIndex];
    if (!step) {
      this.tutorialBannerEl.classList.add('hidden');
      this.clearToolHighlights();
      return;
    }

    this.tutorialBannerEl.classList.remove('hidden');
    this.tutorialTitleEl.textContent = step.title;
    this.tutorialDescEl.textContent = step.instruction;

    this.clearToolHighlights();
    if (step.highlightTool === 'run') {
      this.runBtn.classList.add('tutorial-pulse');
    } else if (step.highlightTool) {
      const el = this.paletteBarEl.querySelector(`.palette-item[data-tool="${step.highlightTool}"]`);
      el?.classList.add('tutorial-pulse');
    }
  }

  private clearToolHighlights(): void {
    this.runBtn.classList.remove('tutorial-pulse');
    this.paletteBarEl.querySelectorAll('.tutorial-pulse').forEach((el) => el.classList.remove('tutorial-pulse'));
  }

  private queueUnseenConcepts(level: LevelSpec): void {
    const unseen = level.conceptIds.filter((id) => !this.save.seenConcepts.includes(id));
    if (unseen.length === 0) return;
    this.conceptQueue.push(...unseen);
    if (this.modalBackdrop.classList.contains('hidden')) {
      this.showNextQueuedConcept();
    }
  }

  private showNextQueuedConcept(): void {
    const nextId = this.conceptQueue.shift();
    if (!nextId) return;
    const popup = CONCEPT_POPUPS[nextId];
    if (!popup) return;

    if (!this.save.seenConcepts.includes(nextId)) {
      this.save.seenConcepts.push(nextId);
      void persistSave(this.save);
    }

    this.modalBadge.textContent = popup.badge;
    this.modalTitle.textContent = popup.title;

    const termsHtml = popup.keyTerms
      .map((k) => {
        const v = VOCABULARY.find((e) => e.key === k);
        return v
          ? `<div class="concept-term"><strong>${v.term}:</strong> ${v.simpleDef}</div>`
          : '';
      })
      .join('');

    this.modalBody.innerHTML = `
      <p class="modal-lead">${popup.body}</p>
      <div class="real-world-box">${popup.realWorld}</div>
      ${termsHtml ? `<div class="concept-terms-wrap">${termsHtml}</div>` : ''}
    `;

    this.modalActions.innerHTML = '';
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'btn-primary';
    okBtn.textContent = 'Got It — Let\'s Build!';
    okBtn.addEventListener('click', () => {
      this.closeModal();
      this.showNextQueuedConcept();
    });
    this.modalActions.appendChild(okBtn);
    this.modalBackdrop.classList.remove('hidden');
  }

  private openVocabCard(vocabKey: string): void {
    const entry = VOCABULARY.find((v) => v.key === vocabKey);
    if (!entry) return;

    this.modalBadge.textContent = `GLOSSARY • ${entry.era}`;
    this.modalTitle.textContent = entry.term;
    this.modalBody.innerHTML = `
      <p class="modal-lead">${entry.simpleDef}</p>
      <div class="real-world-box"><strong>Everyday Example:</strong> ${entry.example}</div>
    `;
    this.modalActions.innerHTML = '';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-primary';
    closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', () => this.closeModal());
    this.modalActions.appendChild(closeBtn);
    this.modalBackdrop.classList.remove('hidden');
  }

  private openGlossary(): void {
    this.modalBadge.textContent = 'K–12 HARDWARE GLOSSARY';
    this.modalTitle.textContent = 'Circuit & Computer Vocabulary';

    const cards = VOCABULARY.map(
      (v) => `
      <div class="glossary-card">
        <div class="glossary-head">
          <span class="glossary-term">${v.term}</span>
          <span class="glossary-era">${v.era}</span>
        </div>
        <p class="glossary-def">${v.simpleDef}</p>
        <p class="glossary-ex"><em>Example:</em> ${v.example}</p>
      </div>
    `,
    ).join('');

    this.modalBody.innerHTML = `<div class="glossary-grid">${cards}</div>`;
    this.modalActions.innerHTML = '';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-primary';
    closeBtn.textContent = 'Back to Board';
    closeBtn.addEventListener('click', () => this.closeModal());
    this.modalActions.appendChild(closeBtn);
    this.modalBackdrop.classList.remove('hidden');
  }

  private openLevelSelector(): void {
    this.modalBadge.textContent = 'HARDWARE EVOLUTION CAMPAIGN';
    this.modalTitle.textContent = 'Select Switchyard Level';

    const list = document.createElement('div');
    list.className = 'level-grid';

    for (const lvl of LEVELS) {
      const unlocked = lvl.id <= this.save.unlockedLevel;
      const stars = this.save.levelStars[lvl.id] ?? 0;
      const era = ERAS[lvl.era];

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `level-card ${lvl.id === this.scene.currentLevel.id ? 'current' : ''} ${unlocked ? '' : 'locked'}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <div class="lc-top">
          <span class="lc-num">L${lvl.id}</span>
          <span class="lc-era" style="color:${era.accentHex}">${era.shortName}</span>
        </div>
        <div class="lc-title">${lvl.title}</div>
        <div class="lc-stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒 Locked'}</div>
      `;
      card.addEventListener('click', () => {
        this.closeModal();
        this.scene.loadLevel(lvl.id, lvl.id === 1 && !this.save.tutorialCompleted);
      });
      list.appendChild(card);
    }

    this.modalBody.innerHTML = '';
    this.modalBody.appendChild(list);

    this.modalActions.innerHTML = '';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-secondary';
    closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', () => this.closeModal());
    this.modalActions.appendChild(closeBtn);
    this.modalBackdrop.classList.remove('hidden');
  }

  private recordLevelVictory(metrics: SimulationMetrics): void {
    const lvlId = this.scene.currentLevel.id;
    const prevStars = this.save.levelStars[lvlId] ?? 0;
    this.save.levelStars[lvlId] = Math.max(prevStars, metrics.stars);

    const score = metrics.stars * 500 + (metrics.overclocked ? 300 : 0) + Math.max(0, (this.scene.currentLevel.maxArea - metrics.areaUsed) * 50);
    const prevBest = this.save.levelBestScore[lvlId] ?? 0;
    if (score > prevBest) {
      this.save.levelBestScore[lvlId] = score;
    }
    this.save.totalScore = Object.values(this.save.levelBestScore).reduce((a, b) => a + b, 0);

    if (lvlId === 1) this.save.tutorialCompleted = true;
    if (lvlId >= this.save.unlockedLevel && lvlId < LEVELS.length) {
      this.save.unlockedLevel = lvlId + 1;
    }
    void persistSave(this.save);
  }

  private openVictoryModal(metrics: SimulationMetrics): void {
    const level = this.scene.currentLevel;
    const nextLevel = LEVELS.find((l) => l.id === level.id + 1);
    const speedRatio = Math.max(1, Math.round(metrics.speedHz / 15));

    this.modalBadge.textContent = `LEVEL ${level.id} VERIFIED!`;
    this.modalTitle.textContent = `${level.title} — ${'★'.repeat(metrics.stars)}${'☆'.repeat(3 - metrics.stars)}`;
    this.modalBody.innerHTML = `
      <div class="victory-stats">
        <div class="v-stat"><span class="v-lbl">Switching Speed</span><span class="v-val">${metrics.speedFormatted}</span></div>
        <div class="v-stat"><span class="v-lbl">Board Area</span><span class="v-val">${metrics.areaUsed} / ${level.maxArea}</span></div>
        <div class="v-stat"><span class="v-lbl">Power Draw</span><span class="v-val">${metrics.powerW}W</span></div>
        <div class="v-stat"><span class="v-lbl">Thermal Load</span><span class="v-val">${metrics.totalHeatC}°C</span></div>
      </div>
      <div class="real-world-box">
        ${speedRatio > 1 ? `<strong>Speed Leap:</strong> Your circuit switches <strong>${speedRatio.toLocaleString()}× faster</strong> than a 1940s electromagnetic relay!<br/>` : ''}
        ${level.realWorldNote}
      </div>
    `;

    this.modalActions.innerHTML = '';
    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'btn-secondary';
    replayBtn.textContent = 'Optimize Layout';
    replayBtn.addEventListener('click', () => this.closeModal());
    this.modalActions.appendChild(replayBtn);

    if (nextLevel) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn-primary';
      nextBtn.textContent = `Next: L${nextLevel.id} ${nextLevel.title} →`;
      nextBtn.addEventListener('click', () => {
        this.closeModal();
        this.scene.loadLevel(nextLevel.id, false);
      });
      this.modalActions.appendChild(nextBtn);
    } else {
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'btn-primary';
      doneBtn.textContent = 'Campaign Complete! Levels';
      doneBtn.addEventListener('click', () => {
        this.closeModal();
        this.openLevelSelector();
      });
      this.modalActions.appendChild(doneBtn);
    }

    this.modalBackdrop.classList.remove('hidden');
  }

  private closeModal(): void {
    this.modalBackdrop.classList.add('hidden');
  }
}
