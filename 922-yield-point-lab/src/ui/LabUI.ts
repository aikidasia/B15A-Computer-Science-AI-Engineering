import { CHALLENGES, TUTORIAL_STEPS, VOCAB_ENTRIES, VOCAB_ORDER } from '../data/education';
import { MATERIAL_ORDER, MATERIALS, getEffectiveFractureStrain } from '../data/materials';
import type { TensileSim } from '../simulation/TensileSim';
import type { LabAudio } from '../audio/LabAudio';
import type { ChallengeEvalResult, MaterialId, SimSnapshot } from '../types';

export class LabUI {
  private sim: TensileSim;
  private audio: LabAudio;
  private onUnlockAudio: () => void;

  // Cached DOM references
  private titleOverlay!: HTMLElement;
  private hudRoot!: HTMLElement;
  private modeFreeBtn!: HTMLButtonElement;
  private modeChallengeBtn!: HTMLButtonElement;
  private scoreBadge!: HTMLElement;
  private muteBtn!: HTMLButtonElement;
  private vocabBtn!: HTMLButtonElement;
  private tutorialBtn!: HTMLButtonElement;

  private matButtons: Map<MaterialId, HTMLButtonElement> = new Map();
  private matSummaryEl!: HTMLElement;
  private metricStressEl!: HTMLElement;
  private metricStrainEl!: HTMLElement;
  private metricPlasticEl!: HTMLElement;
  private metricPhaseEl!: HTMLElement;

  private loadSlider!: HTMLInputElement;
  private pullBtn!: HTMLButtonElement;
  private minusBtn!: HTMLButtonElement;
  private plusBtn!: HTMLButtonElement;
  private releaseBtn!: HTMLButtonElement;
  private resetBtn!: HTMLButtonElement;
  private overloadBtn!: HTMLButtonElement;
  private fatigueBtn!: HTMLButtonElement;

  private freeControlsRow!: HTMLElement;
  private challengePanel!: HTMLElement;
  private challengeTabsEl!: HTMLElement;
  private challengeBriefEl!: HTMLElement;
  private challengeSpecsEl!: HTMLElement;
  private certifyBtn!: HTMLButtonElement;
  private challengeResultBox!: HTMLElement;

  private tutorialBanner!: HTMLElement;
  private tutorialTitleEl!: HTMLElement;
  private tutorialTextEl!: HTMLElement;

  private vocabModal!: HTMLElement;
  private vocabTitleEl!: HTMLElement;
  private vocabTaglineEl!: HTMLElement;
  private vocabBodyEl!: HTMLElement;
  private vocabExampleEl!: HTMLElement;

  private glossaryModal!: HTMLElement;
  private glossaryListEl!: HTMLElement;

  private vocabQueue: string[] = [];
  private activeVocabId: string | null = null;
  private isDraggingSlider = false;

  constructor(sim: TensileSim, audio: LabAudio, onUnlockAudio: () => void) {
    this.sim = sim;
    this.audio = audio;
    this.onUnlockAudio = onUnlockAudio;
    this.bindDOM();
    this.bindEvents();
    this.renderSnapshot(this.sim.getSnapshot());
  }

  private $(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing DOM element #${id}`);
    return el;
  }

  private bindDOM(): void {
    this.titleOverlay = this.$('title-overlay');
    this.hudRoot = this.$('hud-root');
    this.modeFreeBtn = this.$('btn-mode-free') as HTMLButtonElement;
    this.modeChallengeBtn = this.$('btn-mode-challenge') as HTMLButtonElement;
    this.scoreBadge = this.$('score-badge');
    this.muteBtn = this.$('btn-mute') as HTMLButtonElement;
    this.vocabBtn = this.$('btn-glossary') as HTMLButtonElement;
    this.tutorialBtn = this.$('btn-tutorial') as HTMLButtonElement;

    const matGrid = this.$('material-grid');
    matGrid.innerHTML = '';
    for (const id of MATERIAL_ORDER) {
      const m = MATERIALS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mat-btn';
      btn.dataset.material = id;
      btn.innerHTML = `
        <span class="mat-dot" style="background:${m.accentCss}"></span>
        <span class="mat-info">
          <span class="mat-name">${m.shortName}</span>
          <span class="mat-sub">${m.ductilityClass}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        this.onUnlockAudio();
        this.sim.selectMaterial(id);
      });
      matGrid.appendChild(btn);
      this.matButtons.set(id, btn);
    }

    this.matSummaryEl = this.$('material-summary');
    this.metricStressEl = this.$('metric-stress');
    this.metricStrainEl = this.$('metric-strain');
    this.metricPlasticEl = this.$('metric-plastic');
    this.metricPhaseEl = this.$('metric-phase');

    this.loadSlider = this.$('load-slider') as HTMLInputElement;
    this.pullBtn = this.$('btn-pull') as HTMLButtonElement;
    this.minusBtn = this.$('btn-minus') as HTMLButtonElement;
    this.plusBtn = this.$('btn-plus') as HTMLButtonElement;
    this.releaseBtn = this.$('btn-release') as HTMLButtonElement;
    this.resetBtn = this.$('btn-reset') as HTMLButtonElement;
    this.overloadBtn = this.$('btn-overload') as HTMLButtonElement;
    this.fatigueBtn = this.$('btn-fatigue') as HTMLButtonElement;

    this.freeControlsRow = this.$('free-controls');
    this.challengePanel = this.$('challenge-panel');
    this.challengeTabsEl = this.$('challenge-tabs');
    this.challengeBriefEl = this.$('challenge-brief');
    this.challengeSpecsEl = this.$('challenge-specs');
    this.certifyBtn = this.$('btn-certify') as HTMLButtonElement;
    this.challengeResultBox = this.$('challenge-result');

    this.tutorialBanner = this.$('tutorial-banner');
    this.tutorialTitleEl = this.$('tutorial-title');
    this.tutorialTextEl = this.$('tutorial-text');

    this.vocabModal = this.$('vocab-modal');
    this.vocabTitleEl = this.$('vocab-title');
    this.vocabTaglineEl = this.$('vocab-tagline');
    this.vocabBodyEl = this.$('vocab-body');
    this.vocabExampleEl = this.$('vocab-example');

    this.glossaryModal = this.$('glossary-modal');
    this.glossaryListEl = this.$('glossary-list');

    // Build challenge selector tabs
    this.challengeTabsEl.innerHTML = '';
    for (const ch of CHALLENGES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ch-tab';
      btn.dataset.challenge = ch.id;
      btn.textContent = ch.shortTitle;
      btn.addEventListener('click', () => {
        this.onUnlockAudio();
        this.sim.selectChallenge(ch.id);
      });
      this.challengeTabsEl.appendChild(btn);
    }
  }

  private bindEvents(): void {
    // Start Lab buttons on title overlay
    this.$('btn-start-lab').addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.startLab(false);
    });
    this.$('btn-start-skip').addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.startLab(true);
    });

    // Mode tabs
    this.modeFreeBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.setMode('free');
    });
    this.modeChallengeBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.setMode('challenge');
    });

    // Top bar utilities
    this.muteBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      const muted = this.audio.toggleMute();
      this.sim.muted = muted;
      this.muteBtn.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
    });
    this.vocabBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.openGlossary();
    });
    this.tutorialBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.replayTutorial();
    });

    // Pull hold button (pointer events for mouse + touch)
    const startPull = (e: Event) => {
      e.preventDefault();
      this.onUnlockAudio();
      this.sim.setPulling(true);
    };
    const stopPull = () => {
      this.sim.setPulling(false);
    };
    this.pullBtn.addEventListener('pointerdown', startPull);
    window.addEventListener('pointerup', stopPull);
    window.addEventListener('pointercancel', stopPull);

    // Fine +/- nudge buttons
    this.plusBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.nudgeStrain(0.06);
    });
    this.minusBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.nudgeStrain(-0.06);
    });

    // Tactile load slider
    this.loadSlider.addEventListener('pointerdown', () => {
      this.onUnlockAudio();
      this.isDraggingSlider = true;
    });
    this.loadSlider.addEventListener('input', () => {
      this.onUnlockAudio();
      const v = parseFloat(this.loadSlider.value) / 100;
      this.sim.setTargetSlider(v);
    });
    window.addEventListener('pointerup', () => {
      this.isDraggingSlider = false;
    });

    // Release & Reset
    this.releaseBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.releaseLoad();
    });
    this.resetBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.resetSample();
    });

    // Free Lab Hazards
    this.overloadBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.triggerOverloadSpike();
    });
    this.fatigueBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.triggerFatigueCycling();
    });

    // Challenge Certification Run
    this.certifyBtn.addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.runChallengeCertification();
    });

    // Tutorial skip
    this.$('btn-skip-tutorial').addEventListener('click', () => {
      this.onUnlockAudio();
      this.sim.skipTutorial();
    });

    // Vocab modal close
    this.$('btn-vocab-close').addEventListener('click', () => {
      this.onUnlockAudio();
      this.audio.play('click');
      this.closeVocabModal();
    });

    // Glossary modal close
    this.$('btn-glossary-close').addEventListener('click', () => {
      this.onUnlockAudio();
      this.audio.play('click');
      this.glossaryModal.classList.add('hidden');
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.sim.screen !== 'playing') return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (!this.activeVocabId && this.glossaryModal.classList.contains('hidden')) {
          e.preventDefault();
          this.onUnlockAudio();
          this.sim.setPulling(true);
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this.onUnlockAudio();
        this.sim.releaseLoad();
      } else if (e.code === 'KeyR') {
        this.onUnlockAudio();
        this.sim.resetSample();
      } else if (e.code === 'Escape') {
        if (this.activeVocabId) this.closeVocabModal();
        this.glossaryModal.classList.add('hidden');
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.sim.setPulling(false);
      }
    });

    // Sim listeners
    this.sim.on('state', (snap) => this.renderSnapshot(snap));
    this.sim.on('vocab', (vocabId) => this.enqueueVocab(vocabId));
    this.sim.on('challenge_result', (res) => this.renderChallengeResult(res));
  }

  private renderSnapshot(snap: SimSnapshot): void {
    // Title vs Playing
    if (snap.screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.hudRoot.classList.add('hidden');
      return;
    }
    this.titleOverlay.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');

    // Mode tabs
    this.modeFreeBtn.classList.toggle('active', snap.mode === 'free');
    this.modeChallengeBtn.classList.toggle('active', snap.mode === 'challenge');
    this.freeControlsRow.classList.toggle('hidden', snap.mode !== 'free');
    this.challengePanel.classList.toggle('hidden', snap.mode !== 'challenge');

    // Score & Missions badge
    this.scoreBadge.textContent = `SCORE ${snap.score} • ${snap.completedChallenges.length}/${CHALLENGES.length} CERTIFIED`;

    // Material buttons
    for (const [id, btn] of this.matButtons) {
      btn.classList.toggle('active', id === snap.materialId);
    }

    const mat = MATERIALS[snap.materialId];
    this.matSummaryEl.textContent = `${mat.name} — ${mat.summary}`;

    // Live Digital Telemetry
    this.metricStressEl.textContent = `${snap.stressMPa.toFixed(0)} MPa`;
    this.metricStrainEl.textContent = `${snap.strainPct.toFixed(snap.strainPct < 10 ? 2 : 1)}%`;
    this.metricPlasticEl.textContent = `${snap.plasticStrainPct.toFixed(2)}%`;

    const phaseText =
      snap.phase === 'fractured'
        ? 'FRACTURED'
        : snap.phase === 'critical'
          ? 'CRITICAL!'
          : snap.phase === 'necking'
            ? 'NECKING'
            : snap.phase === 'yielding'
              ? 'YIELDING'
              : 'ELASTIC';
    this.metricPhaseEl.textContent = phaseText;
    this.metricPhaseEl.dataset.phase = snap.phase;

    // Slider sync
    if (!this.isDraggingSlider) {
      const effFrac = getEffectiveFractureStrain(mat, snap.fatigueDamage);
      const pct = Math.min(100, Math.max(0, (snap.strainPct / Math.max(0.01, effFrac)) * 100));
      this.loadSlider.value = pct.toFixed(1);
    }

    // Button disabled states
    const controlsLocked = snap.fractured || snap.isAutoTesting;
    this.pullBtn.disabled = controlsLocked;
    this.plusBtn.disabled = controlsLocked;
    this.minusBtn.disabled = controlsLocked;
    this.loadSlider.disabled = controlsLocked;
    this.releaseBtn.disabled = controlsLocked || snap.strainPct <= snap.plasticStrainPct + 0.01;
    this.overloadBtn.disabled = controlsLocked;
    this.fatigueBtn.disabled = controlsLocked;
    this.pullBtn.classList.toggle('pulling', snap.isPulling);
    this.resetBtn.classList.toggle('highlight-reset', snap.fractured);

    // Tutorial banner
    if (snap.tutorialActive && snap.mode === 'free' && snap.tutorialStepIndex < TUTORIAL_STEPS.length) {
      const step = TUTORIAL_STEPS[snap.tutorialStepIndex];
      this.tutorialBanner.classList.remove('hidden');
      this.tutorialTitleEl.textContent = step.title;
      this.tutorialTextEl.textContent = step.instruction;
    } else {
      this.tutorialBanner.classList.add('hidden');
    }

    // Challenge panel update
    if (snap.mode === 'challenge') {
      const ch = this.sim.getActiveChallenge();
      const tabs = this.challengeTabsEl.querySelectorAll<HTMLButtonElement>('.ch-tab');
      tabs.forEach((t) => {
        const cid = t.dataset.challenge ?? '';
        t.classList.toggle('active', cid === ch.id);
        t.classList.toggle('done', snap.completedChallenges.includes(cid));
      });
      this.challengeBriefEl.textContent = ch.brief;
      const specPills = [
        `Load: ${ch.operatingLoadMPa} MPa`,
        `Safety Factor: ≥ ${ch.requiredSafetyFactor}×`,
        `Hazard: ${ch.hazardLabel}`,
      ];
      if (ch.maxDensityGCm3) specPills.push(`Weight: ≤ ${ch.maxDensityGCm3} g/cm³`);
      if (ch.minTempC) specPills.push(`Heat: ≥ ${ch.minTempC}°C`);
      if (ch.requiresDuctileWarning) specPills.push('Must Bend (Ductile)');
      this.challengeSpecsEl.innerHTML = specPills.map((s) => `<span class="spec-pill">${s}</span>`).join('');
      this.certifyBtn.disabled = snap.isAutoTesting;
      this.certifyBtn.textContent = snap.isAutoTesting
        ? 'RUNNING TEST...'
        : `TEST ${mat.shortName.toUpperCase()} FOR MISSION`;

      if (!snap.lastChallengeResult) {
        this.challengeResultBox.classList.add('hidden');
      }
    }
  }

  private renderChallengeResult(res: ChallengeEvalResult): void {
    this.challengeResultBox.classList.remove('hidden');
    this.challengeResultBox.classList.toggle('pass', res.passed);
    this.challengeResultBox.classList.toggle('fail', !res.passed);
    const listHtml = res.reasons.map((r) => `<li>${r}</li>`).join('');
    this.challengeResultBox.innerHTML = `
      <div class="res-head">${res.headline} (Safety Factor: ${res.safetyFactorAchieved.toFixed(2)}×)</div>
      <ul class="res-list">${listHtml}</ul>
    `;
  }

  private enqueueVocab(vocabId: string): void {
    if (!VOCAB_ENTRIES[vocabId]) return;
    if (this.activeVocabId === vocabId || this.vocabQueue.includes(vocabId)) return;
    this.vocabQueue.push(vocabId);
    if (!this.activeVocabId) {
      this.showNextVocab();
    }
  }

  private showNextVocab(): void {
    const nextId = this.vocabQueue.shift();
    if (!nextId) {
      this.activeVocabId = null;
      this.vocabModal.classList.add('hidden');
      this.sim.paused = false;
      return;
    }
    const entry = VOCAB_ENTRIES[nextId];
    this.activeVocabId = nextId;
    this.sim.isPulling = false;
    this.sim.paused = true;
    this.vocabTitleEl.textContent = entry.term;
    this.vocabTitleEl.style.color = entry.color;
    this.vocabTaglineEl.textContent = entry.tagline;
    this.vocabBodyEl.textContent = entry.plainDefinition;
    this.vocabExampleEl.textContent = entry.realWorldExample;
    this.vocabModal.classList.remove('hidden');
  }

  private closeVocabModal(): void {
    this.activeVocabId = null;
    this.showNextVocab();
  }

  private openGlossary(): void {
    const unlocked = this.sim.unlockedVocab;
    this.glossaryListEl.innerHTML = VOCAB_ORDER.map((id) => {
      const e = VOCAB_ENTRIES[id];
      const badge = unlocked.has(id) ? '<span class="g-badge">DISCOVERED</span>' : '';
      return `
        <div class="glossary-item">
          <div class="g-head">
            <span class="g-term" style="color:${e.color}">${e.term}</span>
            ${badge}
          </div>
          <div class="g-def">${e.plainDefinition}</div>
          <div class="g-ex"><strong>Real-World Example:</strong> ${e.realWorldExample}</div>
        </div>
      `;
    }).join('');
    this.glossaryModal.classList.remove('hidden');
  }
}
