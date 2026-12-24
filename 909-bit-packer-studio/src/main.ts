import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CONCEPTS } from './concepts';
import { StudioSound } from './sound';
import { HuffmanStage } from './stages/huffman';
import { LossyStage } from './stages/lossy';
import { RleStage } from './stages/rle';
import type {
  ConceptId,
  GameScreen,
  GameStateSnapshot,
  StageContext,
  StageController,
  StageId,
  StudioSave,
} from './types';

const DEFAULT_SAVE: StudioSave = {
  schemaVersion: 1,
  highScore: 0,
  unlockedStage: 1,
  completedStages: [],
  seenConcepts: [],
  totalBitsSaved: 0,
};

class BitPackerApp {
  private sound = new StudioSound();
  private save: StudioSave = structuredClone(DEFAULT_SAVE);

  private screen: GameScreen = 'title';
  private currentStageId: StageId = 1;
  private activeStage: StageController | null = null;
  private score = 0;
  private lives = 3;
  private downloadProgress = 0;
  private bitsSaved = 0;
  private paused = false;
  private modalOpen = false;
  private onModalDismiss: (() => void) | null = null;
  private onCrashRetry: (() => void) | null = null;

  private bgCanvas: HTMLCanvasElement | null = null;
  private bgCtx: CanvasRenderingContext2D | null = null;
  private bgTime = 0;
  private lastRafTime = 0;
  private toastTimer: number | null = null;

  // DOM Elements
  private titleOverlay: HTMLElement | null = null;
  private appShell: HTMLElement | null = null;
  private stageHost: HTMLElement | null = null;
  private tutorialBanner: HTMLElement | null = null;
  private downloadFill: HTMLElement | null = null;
  private downloadLabel: HTMLElement | null = null;
  private scoreEl: HTMLElement | null = null;
  private muteBtn: HTMLButtonElement | null = null;
  private guideBtn: HTMLButtonElement | null = null;
  private stageTabs: HTMLButtonElement[] = [];

  private conceptModal: HTMLElement | null = null;
  private crashModal: HTMLElement | null = null;
  private summaryModal: HTMLElement | null = null;
  private toastEl: HTMLElement | null = null;

  public async init(): Promise<void> {
    this.cacheDom();
    this.bindEvents();
    this.resizeBg();
    this.registerWindowHandle();

    // Hydrate saved progress defensively
    try {
      const loaded = await loadState<Partial<StudioSave>>('bit_packer_save', DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          ...loaded,
          highScore: Number.isFinite(loaded.highScore) ? Number(loaded.highScore) : 0,
          unlockedStage:
            loaded.unlockedStage === 1 || loaded.unlockedStage === 2 || loaded.unlockedStage === 3
              ? loaded.unlockedStage
              : 1,
          completedStages: Array.isArray(loaded.completedStages) ? loaded.completedStages : [],
          seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
          totalBitsSaved: Number.isFinite(loaded.totalBitsSaved) ? Number(loaded.totalBitsSaved) : 0,
        };
      }
    } catch {
      // Fallback to default save
    }

    registerAutoSave(() => ({ bit_packer_save: this.save }), { intervalMs: 12000 });
    this.updateStageTabs();
    this.updateMuteButton();

    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts if needed
    }

    this.lastRafTime = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private cacheDom(): void {
    this.bgCanvas = document.getElementById('bg-canvas') as HTMLCanvasElement | null;
    this.bgCtx = this.bgCanvas ? this.bgCanvas.getContext('2d') : null;
    this.titleOverlay = document.getElementById('title-overlay');
    this.appShell = document.getElementById('app-shell');
    this.stageHost = document.getElementById('stage-host');
    this.tutorialBanner = document.getElementById('tutorial-banner');
    this.downloadFill = document.getElementById('download-fill');
    this.downloadLabel = document.getElementById('download-label');
    this.scoreEl = document.getElementById('hud-score');
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement | null;
    this.guideBtn = document.getElementById('btn-guide') as HTMLButtonElement | null;
    this.stageTabs = Array.from(document.querySelectorAll('.stage-tab')) as HTMLButtonElement[];

    this.conceptModal = document.getElementById('concept-modal');
    this.crashModal = document.getElementById('crash-modal');
    this.summaryModal = document.getElementById('summary-modal');
    this.toastEl = document.getElementById('studio-toast');
  }

  private bindEvents(): void {
    const startBtn = document.getElementById('btn-start');
    startBtn?.addEventListener('click', () => this.startNewGame());

    this.muteBtn?.addEventListener('click', () => {
      this.sound.toggleMute();
      this.updateMuteButton();
    });

    this.guideBtn?.addEventListener('click', () => {
      this.sound.playClick();
      const map: Record<StageId, ConceptId> = { 1: 'huffman', 2: 'rle', 3: 'jpeg' };
      this.openConceptModal(map[this.currentStageId], true);
    });

    this.stageTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.stage) as StageId;
        if (id <= this.save.unlockedStage) {
          this.sound.playClick();
          this.loadStage(id);
        } else {
          this.sound.playError();
          this.showToast(`Complete Stage ${id - 1} to unlock this tool!`, 'info');
        }
      });
    });

    document.getElementById('btn-concept-close')?.addEventListener('click', () => {
      this.sound.playClick();
      this.closeConceptModal();
    });

    document.getElementById('btn-crash-retry')?.addEventListener('click', () => {
      this.sound.playClick();
      if (this.crashModal) this.crashModal.style.display = 'none';
      this.modalOpen = false;
      const cb = this.onCrashRetry;
      this.onCrashRetry = null;
      cb?.();
    });

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.sound.playClick();
      if (this.summaryModal) this.summaryModal.style.display = 'none';
      this.modalOpen = false;
      this.score = 0;
      this.bitsSaved = 0;
      this.lives = 3;
      this.screen = 'playing';
      this.updateHudScore();
      this.loadStage(1);
    });

    window.addEventListener('resize', () => {
      this.resizeBg();
      this.activeStage?.resize();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.sound.toggleMute();
        this.updateMuteButton();
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (this.screen === 'title') {
          e.preventDefault();
          this.startNewGame();
        } else if (this.modalOpen && this.conceptModal?.style.display === 'flex') {
          e.preventDefault();
          this.closeConceptModal();
        }
      }
    });
  }

  public startNewGame(): void {
    this.sound.unlock();
    this.sound.playProgressFill();
    this.sound.startBgm();

    this.screen = 'playing';
    this.score = 0;
    this.bitsSaved = 0;
    this.lives = 3;
    if (this.titleOverlay) this.titleOverlay.style.display = 'none';
    if (this.appShell) this.appShell.style.display = 'flex';
    if (this.summaryModal) this.summaryModal.style.display = 'none';
    this.updateHudScore();
    this.loadStage(1);
  }

  public loadStage(stageId: StageId): void {
    this.activeStage?.unmount();
    this.activeStage = null;
    this.currentStageId = stageId;
    this.updateStageTabs();

    if (!this.stageHost) return;
    const stageCtx = this.createStageContext();
    if (stageId === 1) {
      this.activeStage = new HuffmanStage(stageCtx, this.sound);
    } else if (stageId === 2) {
      this.activeStage = new RleStage(stageCtx, this.sound);
    } else {
      this.activeStage = new LossyStage(stageCtx, this.sound);
    }
    this.activeStage.mount(this.stageHost);
    this.activeStage.resize();
  }

  private createStageContext(): StageContext {
    return {
      addScore: (points: number, bits = 0) => {
        this.score += points;
        this.bitsSaved += bits;
        if (this.score > this.save.highScore) {
          this.save.highScore = this.score;
        }
        this.save.totalBitsSaved += bits;
        this.updateHudScore();
      },
      setDownloadProgress: (percent: number, label?: string) => {
        this.downloadProgress = Math.max(0, Math.min(100, percent));
        if (this.downloadFill) {
          this.downloadFill.style.width = `${this.downloadProgress}%`;
        }
        if (this.downloadLabel && label) {
          this.downloadLabel.textContent = label;
        }
      },
      showConcept: (id: ConceptId, onDismiss?: () => void) => {
        this.openConceptModal(id, false, onDismiss);
      },
      showToast: (message: string, tone = 'info') => {
        this.showToast(message, tone);
      },
      onStageComplete: (stage: StageId) => {
        if (!this.save.completedStages.includes(stage)) {
          this.save.completedStages.push(stage);
        }
        if (stage === 1 && this.save.unlockedStage < 2) {
          this.save.unlockedStage = 2;
        } else if (stage === 2 && this.save.unlockedStage < 3) {
          this.save.unlockedStage = 3;
        }
        void saveState('bit_packer_save', this.save);
        this.updateStageTabs();

        if (stage === 1) {
          this.showToast('Stage 1 Complete! Run-Length Encoding Tool Unlocked!', 'success');
          this.loadStage(2);
        } else if (stage === 2) {
          this.showToast('Stage 2 Complete! Lossy & Psychoacoustic Workbench Unlocked!', 'success');
          this.loadStage(3);
        } else {
          this.showGraduationSummary();
        }
      },
      onSystemCrash: (reason: string, onRetry: () => void) => {
        this.lives = Math.max(0, this.lives - 1);
        this.onCrashRetry = onRetry;
        this.modalOpen = true;
        const msgEl = document.getElementById('crash-reason');
        if (msgEl) msgEl.textContent = reason;
        if (this.crashModal) this.crashModal.style.display = 'flex';
      },
      isTutorialActive: () => this.currentStageId === 1,
      setTutorialBanner: (text: string | null) => {
        if (!this.tutorialBanner) return;
        if (text) {
          this.tutorialBanner.textContent = text;
          this.tutorialBanner.style.display = 'block';
        } else {
          this.tutorialBanner.style.display = 'none';
        }
      },
    };
  }

  private openConceptModal(id: ConceptId, force: boolean, onDismiss?: () => void): void {
    const card = CONCEPTS[id];
    if (!card || !this.conceptModal) {
      onDismiss?.();
      return;
    }

    if (!force && this.save.seenConcepts.includes(id)) {
      onDismiss?.();
      return;
    }
    if (!this.save.seenConcepts.includes(id)) {
      this.save.seenConcepts.push(id);
    }

    const badge = document.getElementById('concept-badge');
    const title = document.getElementById('concept-title');
    const sub = document.getElementById('concept-subtitle');
    const body = document.getElementById('concept-body');
    const real = document.getElementById('concept-realworld');
    const vocab = document.getElementById('concept-vocab');
    const cta = document.getElementById('btn-concept-close');

    if (badge) badge.textContent = card.badge;
    if (title) title.textContent = card.title;
    if (sub) sub.textContent = card.subtitle;
    if (body) body.textContent = card.summary;
    if (real) real.textContent = card.realWorld;
    if (vocab) {
      vocab.innerHTML = card.vocab
        .map(
          (v) =>
            `<div class="vocab-chip"><strong>${v.term}:</strong> <span>${v.meaning}</span></div>`,
        )
        .join('');
    }
    if (cta) cta.textContent = card.ctaLabel;

    this.onModalDismiss = onDismiss || null;
    this.modalOpen = true;
    this.conceptModal.style.display = 'flex';
  }

  public closeConceptModal(): void {
    if (this.conceptModal) this.conceptModal.style.display = 'none';
    this.modalOpen = false;
    const cb = this.onModalDismiss;
    this.onModalDismiss = null;
    cb?.();
  }

  private showGraduationSummary(): void {
    this.screen = 'gameover';
    this.modalOpen = true;
    this.sound.playProgressFill();
    const scoreEl = document.getElementById('summary-score');
    const bitsEl = document.getElementById('summary-bits');
    const rankEl = document.getElementById('summary-rank');
    if (scoreEl) scoreEl.textContent = String(this.score);
    if (bitsEl) bitsEl.textContent = `${this.bitsSaved.toLocaleString()} bits`;
    if (rankEl) rankEl.textContent = this.getEngineerRank();
    if (this.summaryModal) this.summaryModal.style.display = 'flex';
  }

  private getEngineerRank(): string {
    if (this.score >= 2200) return 'Lead Compression Architect';
    if (this.score >= 1400) return 'Senior Bit Packer';
    return 'Junior Compression Engineer';
  }

  private showToast(message: string, tone: 'info' | 'success' | 'warn' | 'error'): void {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.className = `studio-toast show tone-${tone}`;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      if (this.toastEl) this.toastEl.className = 'studio-toast';
    }, 3200);
  }

  private updateHudScore(): void {
    if (this.scoreEl) {
      this.scoreEl.textContent = `${this.score.toLocaleString()} PTS`;
    }
  }

  private updateStageTabs(): void {
    this.stageTabs.forEach((btn) => {
      const id = Number(btn.dataset.stage) as StageId;
      const unlocked = id <= this.save.unlockedStage;
      const active = id === this.currentStageId;
      btn.classList.toggle('active', active);
      btn.classList.toggle('locked', !unlocked);
      btn.setAttribute('aria-disabled', String(!unlocked));
    });
  }

  private updateMuteButton(): void {
    if (!this.muteBtn) return;
    const muted = this.sound.isMuted();
    this.muteBtn.textContent = muted ? 'Muted' : 'Audio On';
    this.muteBtn.setAttribute('aria-pressed', String(muted));
  }

  private resizeBg(): void {
    if (!this.bgCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.bgCanvas.width = Math.round(w * dpr);
    this.bgCanvas.height = Math.round(h * dpr);
    this.bgCanvas.style.width = `${w}px`;
    this.bgCanvas.style.height = `${h}px`;
    if (this.bgCtx) {
      this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  private renderAnimatedBackdrop(): void {
    const g = this.bgCtx;
    const c = this.bgCanvas;
    if (!g || !c) return;
    const w = window.innerWidth;
    const h = window.innerHeight;

    g.fillStyle = '#0B1120';
    g.fillRect(0, 0, w, h);

    // Subtle engineering grid
    g.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    g.lineWidth = 1;
    const step = 36;
    for (let x = 0; x < w; x += step) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y < h; y += step) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // Floating decorative binary-tree nodes & pixel blocks on title screen
    if (this.screen === 'title') {
      const cx = w * 0.5;
      const topY = h * 0.14;
      const nodes = [
        { x: cx, y: topY, r: 22, col: '#10B981', txt: '100%' },
        { x: cx - 140, y: topY + 95, r: 18, col: '#06B6D4', txt: '0' },
        { x: cx + 140, y: topY + 95, r: 18, col: '#6366F1', txt: '1' },
        { x: cx - 220, y: topY + 185, r: 16, col: '#F59E0B', txt: 'E' },
        { x: cx - 60, y: topY + 185, r: 16, col: '#38BDF8', txt: 'T' },
        { x: cx + 60, y: topY + 185, r: 16, col: '#EC4899', txt: 'A' },
        { x: cx + 220, y: topY + 185, r: 16, col: '#10B981', txt: 'Z' },
      ];
      const edges: Array<[number, number]> = [
        [0, 1],
        [0, 2],
        [1, 3],
        [1, 4],
        [2, 5],
        [2, 6],
      ];

      g.save();
      g.globalAlpha = 0.28;
      g.strokeStyle = '#38BDF8';
      g.lineWidth = 2;
      for (const [a, b] of edges) {
        const na = nodes[a];
        const nb = nodes[b];
        const bobA = Math.sin(this.bgTime * 1.5 + a) * 5;
        const bobB = Math.sin(this.bgTime * 1.5 + b) * 5;
        g.beginPath();
        g.moveTo(na.x, na.y + bobA);
        g.lineTo(nb.x, nb.y + bobB);
        g.stroke();
      }
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const bob = Math.sin(this.bgTime * 1.5 + i) * 5;
        g.beginPath();
        g.arc(n.x, n.y + bob, n.r, 0, Math.PI * 2);
        g.fillStyle = '#1E293B';
        g.fill();
        g.strokeStyle = n.col;
        g.lineWidth = 2.5;
        g.stroke();
        g.fillStyle = '#F8FAFC';
        g.font = '700 12px "Space Mono", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(n.txt, n.x, n.y + bob);
      }
      g.restore();
    }
  }

  public step(dt: number): void {
    if (this.paused) return;
    this.bgTime += dt;
    this.renderAnimatedBackdrop();
    if (this.screen === 'playing' && this.activeStage) {
      this.activeStage.update(dt);
    }
  }

  private loop(now: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;
    this.step(dt);
    requestAnimationFrame((t) => this.loop(t));
  }

  private getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      stage: this.currentStageId,
      score: this.score,
      lives: this.lives,
      progress: this.downloadProgress,
      bitsSaved: this.bitsSaved,
      modalOpen: this.modalOpen,
      player: {
        rank: this.getEngineerRank(),
        unlockedStage: this.save.unlockedStage,
        tutorialDone: this.save.seenConcepts.includes('huffman'),
      },
      stageDetail: this.activeStage ? this.activeStage.getStatusSummary() : {},
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startStage(stage: StageId) {
        if (self.screen !== 'playing') {
          self.startNewGame();
        }
        self.save.unlockedStage = Math.max(self.save.unlockedStage, stage) as StageId;
        self.loadStage(stage);
      },
      dismissModal() {
        self.closeConceptModal();
      },
    };
  }
}

const app = new BitPackerApp();
void app.init();
