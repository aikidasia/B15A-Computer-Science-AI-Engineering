import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { ConceptId, GameScreen, MachineState, SaveData } from './types';
import { CONCEPTS, STAGES } from './data/stages';
import { WorkshopAudio } from './audio';
import { WorkshopScene } from './scenes/WorkshopScene';
import { WorkshopUI } from './ui/WorkshopUI';

const SAVE_KEY = 'clockwork_loom_save_v1';

class ClockworkLoomApp {
  private bus = new EventEmitter();
  private audio = new WorkshopAudio();
  private ui = new WorkshopUI(this.bus);
  private scene!: WorkshopScene;
  private phaserGame!: Phaser.Game;

  private screen: GameScreen = 'title';
  private score = 0;
  private lives = 3;
  private paused = false;
  private seenConcepts = new Set<ConceptId>();
  private highestStage = 0;
  private bestScore = 0;

  private machine: MachineState = this.createInitialMachineState(0);

  public async boot(): Promise<void> {
    await document.fonts?.ready?.catch(() => undefined);
    void this.audio.preload();

    const saved = await loadState<SaveData>(SAVE_KEY, {
      highestStage: 0,
      bestScore: 0,
      seenConcepts: []
    });
    this.highestStage = saved.highestStage ?? 0;
    this.bestScore = saved.bestScore ?? 0;
    for (const id of saved.seenConcepts ?? []) {
      this.seenConcepts.add(id);
    }

    this.scene = new WorkshopScene();
    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#e6d6b8',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER
      },
      render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        antialias: true
      },
      scene: [this.scene]
    });

    this.phaserGame.scene.start('WorkshopScene', {
      bus: this.bus,
      audio: this.audio
    });

    this.bindEvents();
    this.registerWindowHandle();
  }

  private createInitialMachineState(stageIndex: number): MachineState {
    const stage = STAGES[stageIndex];
    return {
      stageIndex,
      valueY: stage.initialY,
      valueD1: stage.initialD1,
      cycle: 0,
      outputs: [],
      carriesTriggered: 0,
      tearsMended: 0,
      missteps: 0,
      isCranking: false,
      stageComplete: false,
      card: {
        bits: [false, false, false, false],
        addOp: false,
        loopOp: false,
        loaded: false
      },
      rip: {
        active: false,
        progress: 0,
        timeRemaining: 0,
        maxTime: 10,
        mendedCount: 0
      }
    };
  }

  private bindEvents(): void {
    this.bus.on('scene:ready', () => {
      this.syncAll();
    });

    this.bus.on('ui:start', () => {
      if (this.screen !== 'title') return;
      this.audio.unlockAndStartBgm();
      this.screen = 'playing';
      this.ui.showGameplay();
      this.ui.updateMuteButton(this.audio.isMuted());
      this.scene.setPlayingActive(true);
      this.startStage(0, true);
    });

    this.bus.on('ui:toggle-bit', (bit: number) => {
      if (this.screen !== 'playing' || this.machine.stageComplete) return;
      this.audio.unlockAndStartBgm();
      this.machine.card.bits[bit] = !this.machine.card.bits[bit];
      this.machine.card.loaded = false;
      this.audio.playPunch();
      this.syncAll();
    });

    this.bus.on('ui:toggle-op', (op: 'add' | 'loop') => {
      if (this.screen !== 'playing' || this.machine.stageComplete) return;
      this.audio.unlockAndStartBgm();
      if (op === 'add') this.machine.card.addOp = !this.machine.card.addOp;
      if (op === 'loop') this.machine.card.loopOp = !this.machine.card.loopOp;
      this.machine.card.loaded = false;
      this.audio.playPunch();
      this.syncAll();
    });

    this.bus.on('ui:load-card', () => this.handleLoadCard());
    this.bus.on('ui:crank', () => this.handleCrank());
    this.bus.on('machine:request-crank', () => this.handleCrank());
    this.bus.on('ui:reset', () => this.startStage(this.machine.stageIndex, false));
    this.bus.on('ui:next-stage', () => {
      const next = (this.machine.stageIndex + 1) % STAGES.length;
      this.startStage(next, true);
    });

    this.bus.on('ui:toggle-mute', () => {
      const muted = this.audio.toggleMute();
      this.ui.updateMuteButton(muted);
    });

    this.bus.on('rip:stitch', (amount: number) => {
      if (!this.machine.rip.active) return;
      this.machine.rip.progress = Math.min(1, this.machine.rip.progress + amount);
      this.audio.playStitch();
      if (this.machine.rip.progress >= 1) {
        this.machine.rip.active = false;
        this.machine.rip.mendedCount++;
        this.machine.tearsMended++;
        this.score += 50;
        this.audio.playCarryPin();
      }
      this.syncAll();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (this.ui.isConceptOpen()) {
          e.preventDefault();
          this.ui.closeConcept();
          return;
        }
        if (this.screen === 'playing' && e.code === 'Space') {
          e.preventDefault();
          this.handleCrank();
        }
      }
    });

    // Rip countdown tick driven by Phaser update loop
    this.phaserGame.events.on('step', (_time: number, delta: number) => {
      this.tickRipTimer(delta / 1000);
    });
  }

  private startStage(stageIndex: number, showIntroLesson: boolean): void {
    this.machine = this.createInitialMachineState(stageIndex);
    this.scene.hideSeal();
    this.ui.hideCertificate();
    this.syncAll();

    const stage = STAGES[stageIndex];
    if (showIntroLesson) {
      this.maybeShowConcept(stage.introConcept);
    }
  }

  private getCardOperand(): number {
    const b = this.machine.card.bits;
    return (b[0] ? 1 : 0) + (b[1] ? 2 : 0) + (b[2] ? 4 : 0) + (b[3] ? 8 : 0);
  }

  private handleLoadCard(): void {
    if (this.screen !== 'playing' || this.machine.stageComplete) return;
    this.audio.unlockAndStartBgm();

    const opVal = this.getCardOperand();
    if (!this.machine.card.addOp || opVal === 0) {
      this.audio.playError();
      return;
    }

    this.machine.card.loaded = true;
    this.audio.playCardLoad();
    this.syncAll();

    if (this.machine.stageIndex === 0) {
      this.maybeShowConcept('stepped_gears');
    }
  }

  private handleCrank(): void {
    if (this.screen !== 'playing' || this.paused) return;
    if (!this.machine.card.loaded || this.machine.isCranking || this.machine.rip.active || this.machine.stageComplete) {
      this.audio.playError();
      return;
    }
    this.audio.unlockAndStartBgm();

    const stage = STAGES[this.machine.stageIndex];
    const operand = this.getCardOperand();

    const prevY = this.machine.valueY;
    let deltaY = operand;
    if (stage.useDiffRegister) {
      deltaY = this.machine.valueD1;
      this.machine.valueD1 += operand;
    }

    const nextY = (prevY + deltaY) % 1000;
    const prevUnits = prevY % 10;
    const prevTens = Math.floor(prevY / 10) % 10;
    const unitsCarried = prevUnits + (deltaY % 10) >= 10 || Math.floor(nextY / 10) !== Math.floor(prevY / 10);
    const tensCarried = Math.floor(nextY / 100) !== Math.floor(prevY / 100) || (prevTens + Math.floor(deltaY / 10) >= 10);

    if (unitsCarried) this.machine.carriesTriggered++;
    if (tensCarried) this.machine.carriesTriggered++;

    this.machine.valueY = nextY;
    this.machine.cycle++;
    this.machine.outputs.push(nextY);
    this.machine.isCranking = true;

    const targetIndex = this.machine.outputs.length - 1;
    const expected = stage.targets[targetIndex];
    if (nextY === expected) {
      this.score += 25 + (unitsCarried ? 15 : 0);
    } else {
      this.machine.missteps++;
      this.audio.playError();
    }

    // If LOOP pin is not punched, unload card after single cycle
    if (!this.machine.card.loopOp) {
      this.machine.card.loaded = false;
    }

    this.scene.playCrankAnimation(unitsCarried, tensCarried);
    this.syncAll();

    // Release crank lock after animation
    window.setTimeout(() => {
      this.finishCrankCycle(unitsCarried, stage);
    }, 540);
  }

  private finishCrankCycle(unitsCarried: boolean, stage: (typeof STAGES)[number]): void {
    this.machine.isCranking = false;

    // Trigger carry-pin educational popup on very first carry
    if (unitsCarried) {
      this.maybeShowConcept('carry_pin');
    }

    // Check if stage table is complete
    if (this.machine.outputs.length >= stage.targets.length) {
      const allMatch = stage.targets.every((val, idx) => this.machine.outputs[idx] === val);
      if (allMatch) {
        this.machine.stageComplete = true;
        this.score += 100;
        this.highestStage = Math.max(this.highestStage, this.machine.stageIndex + 1);
        this.bestScore = Math.max(this.bestScore, this.score);
        this.persistSave();

        this.audio.playSealStamp();
        this.scene.playSealAnimation();
        this.syncAll();

        window.setTimeout(() => {
          this.ui.showCertificate(stage, this.machine, this.machine.stageIndex + 1 < STAGES.length);
        }, 680);
        return;
      } else {
        // Mismatch: allow apprentice to reset and re-punch
        this.audio.playError();
        this.syncAll();
        return;
      }
    }

    // Trigger mid-run paper rip on scheduled cycle
    if (stage.ripOnCycle !== null && this.machine.cycle === stage.ripOnCycle && this.machine.rip.mendedCount === 0) {
      this.machine.rip.active = true;
      this.machine.rip.progress = 0;
      this.machine.rip.timeRemaining = this.machine.rip.maxTime;
      this.audio.playRip();
      this.maybeShowConcept('paper_mending');
    }

    this.syncAll();
  }

  private tickRipTimer(dt: number): void {
    if (this.screen !== 'playing' || this.paused || !this.machine.rip.active || this.ui.isConceptOpen()) {
      return;
    }
    this.machine.rip.timeRemaining = Math.max(0, this.machine.rip.timeRemaining - dt);
    if (this.machine.rip.timeRemaining <= 0) {
      // Auto-patch with small score penalty so students never soft-lock
      this.machine.rip.active = false;
      this.machine.rip.mendedCount++;
      this.machine.missteps++;
      this.score = Math.max(0, this.score - 15);
      this.audio.playError();
      this.syncAll();
    }
  }

  private maybeShowConcept(id: ConceptId): void {
    if (this.seenConcepts.has(id)) return;
    this.seenConcepts.add(id);
    this.persistSave();
    this.ui.showConcept(CONCEPTS[id]);
  }

  private persistSave(): void {
    void saveState<SaveData>(SAVE_KEY, {
      highestStage: this.highestStage,
      bestScore: this.bestScore,
      seenConcepts: Array.from(this.seenConcepts)
    });
  }

  private syncAll(): void {
    const stage = STAGES[this.machine.stageIndex];
    this.ui.render(this.machine, stage, this.score);
    this.scene?.syncState(this.machine, stage);
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return {
          screen: self.screen,
          score: self.score,
          lives: self.lives,
          stageIndex: self.machine.stageIndex,
          valueY: self.machine.valueY,
          valueD1: self.machine.valueD1,
          cycle: self.machine.cycle,
          cardLoaded: self.machine.card.loaded,
          ripActive: self.machine.rip.active,
          stageComplete: self.machine.stageComplete,
          player: { x: 0, y: 0 }
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.tickRipTimer(dt);
          self.scene?.stepSimulation(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      loadRecommendedCard() {
        const stage = STAGES[self.machine.stageIndex];
        const v = stage.expectedOperand;
        self.machine.card.bits = [
          Boolean(v & 1),
          Boolean(v & 2),
          Boolean(v & 4),
          Boolean(v & 8)
        ];
        self.machine.card.addOp = true;
        self.machine.card.loopOp = true;
        self.handleLoadCard();
      },
      crankOnce() {
        self.handleCrank();
      },
      mendRip() {
        if (self.machine.rip.active) {
          self.bus.emit('rip:stitch', 1);
        }
      }
    };
  }
}

const app = new ClockworkLoomApp();
void app.boot();
