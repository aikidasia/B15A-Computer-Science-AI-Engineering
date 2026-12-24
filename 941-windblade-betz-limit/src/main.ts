import Phaser from 'phaser';
import { WindAudio } from './audio';
import { DEFAULT_SAVE, SITES } from './config';
import { createInitialSimState, evaluateAerodynamics, stepSimulation } from './physics';
import { WindScene } from './scenes/WindScene';
import { attachAutoSave, hydrateSave, persistSave } from './storage';
import type { ConceptId, SaveData, SimState, TurbineControls } from './types';
import { GameUI } from './ui';

class WindbladeApp {
  private simState: SimState;
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private audio = new WindAudio();
  private ui: GameUI;
  private scene: WindScene;
  private game?: Phaser.Game;
  private stormOverrideTimer = 0;
  private lastFrameMs = 0;
  private wasPausedBeforeModal = false;
  private rafId = 0;
  private unsubAutoSave?: () => void;

  constructor() {
    this.simState = createInitialSimState(0, false);
    this.scene = new WindScene();

    this.ui = new GameUI({
      onStart: () => this.startGame(),
      onControlChange: (partial) => this.applyControlChange(partial),
      onToggleSpeed: () => {
        this.simState.simSpeed = this.simState.simSpeed === 1 ? 2 : 1;
      },
      onTogglePause: () => {
        this.simState.paused = !this.simState.paused;
      },
      onToggleMute: () => {
        this.audio.toggleMute();
      },
      onSelectSite: (idx) => this.switchSite(idx),
      onSkipTutorial: () => this.completeTutorial(),
      onModalClosed: () => {
        this.simState.paused = this.wasPausedBeforeModal;
      },
      onClickSfx: () => this.audio.playSfx('click', 0.65),
    });

    this.ui.bindModalButtons(
      () => this.simState,
      () => this.saveData,
    );

    this.bindKeyboard();
    this.registerWindowHandle();
    void this.boot();
  }

  private async boot(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading fallback
    }

    this.saveData = await hydrateSave();
    this.simState = createInitialSimState(0, this.saveData.tutorialCompleted);
    void this.audio.preload();

    this.scene.setBindings(this.simState, () => {
      this.ui.setReady();
    });

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0d2238',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    // WebGL context loss resilience
    const canvas = this.game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }

    this.lastFrameMs = performance.now();
    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
      this.lastFrameMs = nowMs;
      this.advance(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private startGame(): void {
    if (this.simState.screen === 'playing') return;
    this.audio.unlockAndStart();
    this.audio.playSfx('click', 0.8);
    this.simState.screen = 'playing';
    this.simState.paused = false;
    this.ui.showGameplay();

    if (!this.unsubAutoSave) {
      this.unsubAutoSave = attachAutoSave(() => this.saveData);
    }

    // Trigger opening Betz's Law educational welcome wizard on first run
    if (!this.saveData.seenConcepts.includes('welcome_betz')) {
      this.triggerConceptPopup('welcome_betz');
    }

    this.syncWindowHandle();
  }

  private applyControlChange(partial: Partial<TurbineControls>): void {
    const site = SITES[this.simState.siteIndex] ?? SITES[0];
    if (partial.pitchDeg !== undefined) {
      this.simState.controls.pitchDeg = Math.max(0, Math.min(90, partial.pitchDeg));
    }
    if (partial.diameterM !== undefined) {
      this.simState.controls.diameterM = Math.max(
        site.minDiameter,
        Math.min(site.maxDiameter, partial.diameterM),
      );
    }
    if (partial.cutOutSpeed !== undefined) {
      this.simState.controls.cutOutSpeed = Math.max(14, Math.min(30, partial.cutOutSpeed));
    }
    if (partial.manualFeather !== undefined) {
      this.simState.controls.manualFeather = partial.manualFeather;
      if (partial.manualFeather) {
        this.audio.playSfx('feather', 0.75);
      }
    }

    evaluateAerodynamics(this.simState, site, 0);
    this.checkTutorialProgress(partial);
    this.syncWindowHandle();
  }

  private checkTutorialProgress(partial: Partial<TurbineControls>): void {
    if (this.simState.tutorialStep < 0) return;

    if (this.simState.tutorialStep === 0) {
      // Step 0: Tune Blade Pitch into optimal zone (Cp >= 50%)
      if (this.simState.cp >= 0.5 && !this.simState.isFeathered) {
        this.audio.playSfx('optimal', 0.8);
        this.simState.tutorialStep = 1;
        this.triggerConceptPopup('r2_v3_scaling');
      }
    } else if (this.simState.tutorialStep === 1) {
      // Step 1: Increase rotor diameter to >= 72m
      if (this.simState.controls.diameterM >= 72) {
        this.audio.playSfx('optimal', 0.8);
        this.simState.tutorialStep = 2;
      }
    } else if (this.simState.tutorialStep === 2) {
      // Step 2: Adjust cut-out speed or toggle manual feather
      if (partial.cutOutSpeed !== undefined || partial.manualFeather !== undefined) {
        this.audio.playSfx('optimal', 0.8);
        this.simState.tutorialStep = 3;
        this.saveData.tutorialCompleted = true;
        void persistSave(this.saveData);
      }
    }
  }

  private completeTutorial(): void {
    this.simState.tutorialStep = -1;
    this.saveData.tutorialCompleted = true;
    void persistSave(this.saveData);
  }

  private triggerConceptPopup(id: ConceptId): void {
    if (this.saveData.seenConcepts.includes(id)) return;
    if (this.ui.isModalOpen()) return;
    this.saveData.seenConcepts.push(id);
    void persistSave(this.saveData);
    this.wasPausedBeforeModal = this.simState.paused;
    this.simState.paused = true;
    this.ui.showConceptModal(id);
  }

  private switchSite(siteIndex: number): void {
    if (siteIndex < 0 || siteIndex >= SITES.length) return;
    if (!this.saveData.unlockedSites.includes(siteIndex)) return;
    const prevScreen = this.simState.screen;
    const prevTotal = this.simState.totalMWh;
    this.simState = createInitialSimState(siteIndex, this.saveData.tutorialCompleted);
    this.simState.screen = prevScreen;
    this.simState.totalMWh = prevTotal;
    this.scene.setBindings(this.simState, () => {});
    this.scene.syncSiteVisual(siteIndex);
    this.syncWindowHandle();
  }

  private advance(dt: number): void {
    if (this.stormOverrideTimer > 0) {
      this.stormOverrideTimer = Math.max(0, this.stormOverrideTimer - dt);
    }

    const events = stepSimulation(this.simState, dt, this.stormOverrideTimer);

    if (this.simState.screen === 'playing') {
      if (events.hitOptimalLock) {
        this.audio.playSfx('optimal', 0.6);
        this.checkTutorialProgress({});
      }
      if (events.hitAirBlockage) {
        this.triggerConceptPopup('air_blockage');
      }
      if (events.stormStarted) {
        this.audio.playSfx('storm', 0.75);
      }
      if (events.featherToggledOn) {
        this.audio.playSfx('feather', 0.85);
        this.triggerConceptPopup('storm_feathering');
      }
      if (events.gearboxTripped) {
        this.audio.playSfx('alarm', 0.9);
        if (!this.ui.isModalOpen()) {
          this.wasPausedBeforeModal = this.simState.paused;
          this.simState.paused = true;
          this.ui.showGearboxTripModal();
        }
      }
      if (events.yearCompleted) {
        this.handleYearCompleted(events.completedYearMWh, events.siteTargetHit);
      }
    }

    this.audio.updateAmbience(
      this.simState.windSpeed,
      this.simState.rpm,
      this.simState.rotorAngleRad,
      this.simState.screen === 'playing' && !this.simState.paused,
    );

    this.ui.sync(this.simState, this.audio.isMuted());
    this.syncWindowHandle();
  }

  private handleYearCompleted(achievedMWh: number, targetHit: boolean): void {
    const idx = this.simState.siteIndex;
    const prevBest = this.saveData.bestMWhBySite[idx] ?? 0;
    if (achievedMWh > prevBest) {
      this.saveData.bestMWhBySite[idx] = achievedMWh;
    }

    let newlyUnlocked: number | null = null;
    if (targetHit && idx + 1 < SITES.length && !this.saveData.unlockedSites.includes(idx + 1)) {
      this.saveData.unlockedSites.push(idx + 1);
      newlyUnlocked = idx + 1;
      this.audio.playSfx('unlock', 0.9);
    } else if (targetHit) {
      this.audio.playSfx('optimal', 0.9);
    }

    void persistSave(this.saveData);

    if (!this.ui.isModalOpen()) {
      this.wasPausedBeforeModal = this.simState.paused;
      this.simState.paused = true;
      this.ui.showYearSummaryModal(idx, achievedMWh, targetHit, newlyUnlocked);
    }
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.simState.screen !== 'playing') {
        if (e.code === 'Enter' || e.code === 'Space') {
          this.startGame();
        }
        return;
      }
      if (this.ui.isModalOpen()) {
        if (e.code === 'Escape' || e.code === 'Enter') {
          this.ui.closeModal();
        }
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.applyControlChange({ pitchDeg: this.simState.controls.pitchDeg - 2 });
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.applyControlChange({ pitchDeg: this.simState.controls.pitchDeg + 2 });
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.applyControlChange({ diameterM: this.simState.controls.diameterM + 2 });
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.applyControlChange({ diameterM: this.simState.controls.diameterM - 2 });
      } else if (e.code === 'KeyF') {
        this.applyControlChange({ manualFeather: !this.simState.controls.manualFeather });
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.simState.paused = !this.simState.paused;
      }
    });
  }

  private syncWindowHandle(): void {
    if (!window.game) return;
    window.game.state = {
      screen: this.simState.screen,
      score: Math.round(this.simState.totalMWh),
      lives: Math.round(this.simState.gearboxHealth),
      player: {
        pitchDeg: Math.round(this.simState.controls.pitchDeg),
        diameterM: Math.round(this.simState.controls.diameterM),
        cutOutSpeed: Math.round(this.simState.controls.cutOutSpeed),
        powerMW: Number(this.simState.powerMW.toFixed(2)),
        cpPercent: Number((this.simState.cp * 100).toFixed(1)),
        annualMWh: Math.round(this.simState.annualMWh),
        gearboxHealth: Math.round(this.simState.gearboxHealth),
        siteIndex: this.simState.siteIndex,
        isFeathered: this.simState.isFeathered,
      },
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.simState.screen,
        score: 0,
        lives: 100,
        player: {
          pitchDeg: this.simState.controls.pitchDeg,
          diameterM: this.simState.controls.diameterM,
          cutOutSpeed: this.simState.controls.cutOutSpeed,
          powerMW: 0,
          cpPercent: 0,
          annualMWh: 0,
          gearboxHealth: 100,
          siteIndex: 0,
          isFeathered: false,
        },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.advance(dt);
        }
      },
      pause: () => {
        this.simState.paused = true;
      },
      resume: () => {
        this.simState.paused = false;
      },
      setControls: (partial: Partial<TurbineControls>) => {
        this.applyControlChange(partial);
      },
      setSite: (siteIndex: number) => {
        if (!this.saveData.unlockedSites.includes(siteIndex) && siteIndex >= 0 && siteIndex < SITES.length) {
          this.saveData.unlockedSites.push(siteIndex);
        }
        this.switchSite(siteIndex);
      },
      triggerStormTest: () => {
        this.stormOverrideTimer = 6;
      },
    };
    this.syncWindowHandle();
  }
}

new WindbladeApp();
