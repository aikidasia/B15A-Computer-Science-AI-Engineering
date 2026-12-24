import EventEmitter from 'eventemitter3';
import { CONCEPTS, TUTORIAL_STEPS, UPGRADES } from '../data/content';
import { LabAudio } from '../audio/labAudio';
import { ThermoSim } from '../sim/thermoSim';
import { ThermoState } from '../types';

export class HudController extends EventEmitter {
  private sim: ThermoSim;
  private audio: LabAudio;

  // Cached DOM nodes
  private topHud = document.getElementById('top-hud')!;
  private controlDeck = document.getElementById('control-deck')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleHighScore = document.getElementById('title-highscore')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private hudCop = document.getElementById('hud-cop')!;
  private hudIndoor = document.getElementById('hud-indoor')!;
  private hudWaveName = document.getElementById('hud-wave-name')!;
  private hudOutdoor = document.getElementById('hud-outdoor')!;
  private hudStressBar = document.getElementById('hud-stress-bar')!;
  private hudGp = document.getElementById('hud-gp')!;

  private btnUpgrades = document.getElementById('btn-upgrades') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private sliderComp = document.getElementById('slider-comp') as HTMLInputElement;
  private sliderValve = document.getElementById('slider-valve') as HTMLInputElement;
  private sliderEvapFan = document.getElementById('slider-evap-fan') as HTMLInputElement;
  private sliderCondFan = document.getElementById('slider-cond-fan') as HTMLInputElement;
  private valComp = document.getElementById('val-comp')!;
  private valValve = document.getElementById('val-valve')!;
  private valEvapFan = document.getElementById('val-evap-fan')!;
  private valCondFan = document.getElementById('val-cond-fan')!;
  private btnDefrost = document.getElementById('btn-defrost') as HTMLButtonElement;
  private defrostStatus = document.getElementById('defrost-status')!;

  private tutBanner = document.getElementById('tutorial-banner')!;
  private tutStepTag = document.getElementById('tut-step-tag')!;
  private tutText = document.getElementById('tut-text')!;
  private btnTutSkip = document.getElementById('btn-tut-skip') as HTMLButtonElement;
  private btnTutNext = document.getElementById('btn-tut-next') as HTMLButtonElement;
  private alertStrip = document.getElementById('alert-strip')!;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptRealWorld = document.getElementById('concept-realworld')!;
  private btnConceptClose = document.getElementById('btn-concept-close') as HTMLButtonElement;

  private upgradesModal = document.getElementById('upgrades-modal')!;
  private modalGpCount = document.getElementById('modal-gp-count')!;
  private upgradeGrid = document.getElementById('upgrade-grid')!;
  private btnUpgradesClose = document.getElementById('btn-upgrades-close') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private gameoverModal = document.getElementById('gameover-modal')!;
  private gameoverReason = document.getElementById('gameover-reason')!;
  private goScore = document.getElementById('go-score')!;
  private goWave = document.getElementById('go-wave')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  public tutorialStepIndex = -1;
  public modalOpen = false;
  private defrostModeActive = false;

  constructor(sim: ThermoSim, audio: LabAudio) {
    super();
    this.sim = sim;
    this.audio = audio;
    this.bindEvents();
    this.populateGlossary();
    this.syncSlidersFromSim();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('chime');
      this.emit('startGame');
    });

    this.btnRestart.addEventListener('click', () => {
      this.audio.playSfx('chime');
      this.gameoverModal.classList.add('hidden');
      this.modalOpen = false;
      this.emit('restartGame');
    });

    const onSlider = (
      input: HTMLInputElement,
      labelEl: HTMLElement,
      key: 'compressorPressure' | 'valveOpening' | 'evapFan' | 'condFan',
      sfx: 'click' | 'valve'
    ) => {
      input.addEventListener('input', () => {
        const val = Number(input.value);
        labelEl.textContent = `${val}%`;
        this.sim.setControls({ [key]: val });
        this.audio.playSfx(sfx, { volume: 0.35, minGapMs: 120 });
      });
    };

    onSlider(this.sliderComp, this.valComp, 'compressorPressure', 'click');
    onSlider(this.sliderValve, this.valValve, 'valveOpening', 'valve');
    onSlider(this.sliderEvapFan, this.valEvapFan, 'evapFan', 'click');
    onSlider(this.sliderCondFan, this.valCondFan, 'condFan', 'click');

    this.btnDefrost.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.setDefrostMode(!this.defrostModeActive);
      this.emit('defrostToggle', this.defrostModeActive);
    });

    this.btnTutNext.addEventListener('click', () => {
      this.audio.playSfx('chime', { volume: 0.5 });
      if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
        this.setTutorialStep(this.tutorialStepIndex + 1);
      } else {
        this.finishTutorial();
      }
    });

    this.btnTutSkip.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.finishTutorial();
    });

    this.btnConceptClose.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.conceptModal.classList.add('hidden');
      this.modalOpen = false;
      this.emit('modalChanged', false);
    });

    this.btnUpgrades.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.openUpgrades();
    });

    this.btnUpgradesClose.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.upgradesModal.classList.add('hidden');
      this.modalOpen = false;
      this.emit('modalChanged', false);
    });

    this.btnGlossary.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.glossaryModal.classList.remove('hidden');
      this.modalOpen = true;
      this.emit('modalChanged', true);
    });

    this.btnGlossaryClose.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.glossaryModal.classList.add('hidden');
      this.modalOpen = false;
      this.emit('modalChanged', false);
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
    });

    // Click top COP pill to review COP concept
    document.getElementById('pill-cop')?.addEventListener('click', () => {
      this.showConcept('cop');
    });
  }

  public setHighScoreDisplay(hs: number): void {
    this.titleHighScore.textContent = `Best Efficiency Score: ${Math.floor(hs)}`;
  }

  public showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.topHud.classList.add('hidden');
    this.controlDeck.classList.add('hidden');
    this.tutBanner.classList.add('hidden');
    this.alertStrip.classList.add('hidden');
    this.gameoverModal.classList.add('hidden');
  }

  public showPlaying(runTutorial: boolean): void {
    this.titleOverlay.classList.add('hidden');
    this.gameoverModal.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.controlDeck.classList.remove('hidden');
    this.syncSlidersFromSim();
    if (runTutorial) {
      this.setTutorialStep(0);
    } else {
      this.finishTutorial();
    }
  }

  public showGameOver(reason: string, score: number, wavesCleared: number): void {
    this.gameoverReason.textContent = reason;
    this.goScore.textContent = `Score: ${Math.floor(score)}`;
    this.goWave.textContent = `Waves Cleared: ${Math.max(0, wavesCleared)}`;
    this.gameoverModal.classList.remove('hidden');
    this.modalOpen = true;
  }

  public setTutorialStep(idx: number): void {
    this.tutorialStepIndex = idx;
    const step = TUTORIAL_STEPS[idx];
    if (!step) {
      this.finishTutorial();
      return;
    }
    this.tutStepTag.textContent = step.title;
    this.tutText.textContent = step.text;
    this.btnTutNext.textContent = idx === TUTORIAL_STEPS.length - 1 ? 'Start Shift!' : 'Next';
    this.tutBanner.classList.remove('hidden');
    this.emit('tutorialHighlight', step.highlight ?? null);
  }

  public finishTutorial(): void {
    this.tutorialStepIndex = -1;
    this.tutBanner.classList.add('hidden');
    this.emit('tutorialHighlight', null);
    this.emit('tutorialDone');
  }

  public isTutorialActive(): boolean {
    return this.tutorialStepIndex >= 0;
  }

  public showConcept(conceptId: string): void {
    const def = CONCEPTS[conceptId];
    if (!def) return;
    if (this.modalOpen) return;
    this.conceptTitle.textContent = def.title;
    this.conceptBody.textContent = def.body;
    this.conceptRealWorld.innerHTML = `<strong>Real-World Connection</strong>${def.realWorld.replace(/^Real-World HVAC:\s*/, '')}`;
    this.conceptModal.classList.remove('hidden');
    this.modalOpen = true;
    this.audio.playSfx('chime', { volume: 0.45 });
    this.emit('modalChanged', true);
  }

  public setDefrostMode(active: boolean): void {
    this.defrostModeActive = active;
    this.btnDefrost.classList.toggle('active', active);
    this.defrostStatus.textContent = active ? 'Sweep Ice Now!' : 'Drag on Ice';
  }

  public syncSlidersFromSim(): void {
    const c = this.sim.state.controls;
    this.sliderComp.value = String(Math.round(c.compressorPressure));
    this.valComp.textContent = `${Math.round(c.compressorPressure)}%`;
    this.sliderValve.value = String(Math.round(c.valveOpening));
    this.valValve.textContent = `${Math.round(c.valveOpening)}%`;
    this.sliderEvapFan.value = String(Math.round(c.evapFan));
    this.valEvapFan.textContent = `${Math.round(c.evapFan)}%`;
    this.sliderCondFan.value = String(Math.round(c.condFan));
    this.valCondFan.textContent = `${Math.round(c.condFan)}%`;
  }

  private openUpgrades(): void {
    this.renderUpgrades();
    this.upgradesModal.classList.remove('hidden');
    this.modalOpen = true;
    this.emit('modalChanged', true);
  }

  private renderUpgrades(): void {
    const s = this.sim.state;
    this.modalGpCount.textContent = `${s.greenPoints} GP`;
    this.upgradeGrid.innerHTML = '';

    for (const upg of UPGRADES) {
      const owned = this.sim.hasUpgrade(upg.id);
      const canAfford = s.greenPoints >= upg.cost;
      const card = document.createElement('div');
      card.className = `upgrade-item${owned ? ' owned' : ''}`;
      card.innerHTML = `
        <div>
          <div class="upg-title">${upg.name}</div>
          <div class="upg-desc" style="margin-top:4px;">${upg.shortEffect}</div>
          <div class="upg-desc" style="margin-top:4px; color:#86e5b8; font-size:12px;">${upg.realWorldNote}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upg-buy-btn';
      if (owned) {
        btn.textContent = 'Installed';
        btn.disabled = true;
      } else {
        btn.textContent = `Install (${upg.cost} GP)`;
        btn.disabled = !canAfford;
        btn.addEventListener('click', () => {
          if (this.sim.buyUpgrade(upg.id)) {
            this.audio.playSfx('upgrade');
            this.renderUpgrades();
          }
        });
      }
      card.appendChild(btn);
      this.upgradeGrid.appendChild(card);
    }
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const def of Object.values(CONCEPTS)) {
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `<h4>${def.title}</h4><p>${def.body}</p>`;
      this.glossaryList.appendChild(item);
    }
  }

  public update(s: ThermoState): void {
    const effPct = Math.round(s.cop * 100);
    this.hudCop.textContent = `${s.cop.toFixed(1)} (${effPct}%)`;
    this.hudCop.classList.remove('cop-good', 'cop-ok', 'cop-bad');
    if (s.cop >= 3.0) {
      this.hudCop.classList.add('cop-good');
    } else if (s.cop >= 2.1) {
      this.hudCop.classList.add('cop-ok');
    } else {
      this.hudCop.classList.add('cop-bad');
    }

    this.hudIndoor.textContent = `${s.indoorTempC.toFixed(1)}°C / ${s.targetIndoorC}°C`;
    this.hudWaveName.textContent = `Wave ${s.waveNumber}: ${s.waveName}`;
    this.hudOutdoor.textContent = `Out: ${Math.round(s.outdoorTempC)}°C • ${Math.ceil(s.waveTimeLeft)}s`;
    this.hudGp.textContent = `${s.greenPoints} GP`;

    this.hudStressBar.style.width = `${Math.round(s.systemStress)}%`;
    if (s.systemStress > 70) {
      this.hudStressBar.style.backgroundColor = '#ff4f64';
    } else if (s.systemStress > 35) {
      this.hudStressBar.style.backgroundColor = '#ffbe3d';
    } else {
      this.hudStressBar.style.backgroundColor = '#3be895';
    }

    // Highlight Defrost button & alert strip when coil is freezing or overheating
    const isFreezing = s.frostLevel >= 18;
    const isOverheating = s.overheatLevel >= 35;
    this.btnDefrost.classList.toggle('urgent', isFreezing);

    if (!this.isTutorialActive()) {
      if (isFreezing) {
        this.alertStrip.textContent = `Evaporator Freezing (${Math.round(s.frostLevel)}%)! Sweep the Defrost Heater over the blue coil!`;
        this.alertStrip.classList.remove('hidden');
      } else if (isOverheating) {
        this.alertStrip.textContent = `Compressor Overheating (${Math.round(s.condTempC)}°C)! Boost Outdoor Fan or lower Pressure!`;
        this.alertStrip.classList.remove('hidden');
      } else {
        this.alertStrip.classList.add('hidden');
      }
    } else {
      this.alertStrip.classList.add('hidden');
    }
  }
}
