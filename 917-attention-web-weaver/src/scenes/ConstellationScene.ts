import Phaser from 'phaser';
import { AudioController } from '../audio';
import { STAGES } from '../data/levels';
import {
  AttentionTokenDef,
  GameScreen,
  MeterUpdatePayload,
  StageConfig,
  VectorAnchorNode,
  VectorDraggableNode,
} from '../types';

interface PlayBounds {
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  scale: number;
  isCompact: boolean;
}

interface AmbientWord {
  x: number;
  y: number;
  vx: number;
  vy: number;
  orb: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  phase: number;
}

interface VectorAnchorVisual {
  def: VectorAnchorNode;
  container: Phaser.GameObjects.Container;
  orb: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  tagText?: Phaser.GameObjects.Text;
  worldX: number;
  worldY: number;
}

interface VectorDraggableVisual {
  def: VectorDraggableNode;
  container: Phaser.GameObjects.Container;
  orb: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  nx: number;
  ny: number;
  locked: boolean;
  dragging: boolean;
}

interface AttentionTokenVisual {
  def: AttentionTokenDef;
  container: Phaser.GameObjects.Container;
  orb: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  meaningBadge?: Phaser.GameObjects.Text;
  worldX: number;
  worldY: number;
}

interface AttentionArcLink {
  fromId: string;
  toId: string;
  weight: number;
  kind: 'clue' | 'neutral' | 'trap';
  pulsePhase: number;
  weightBadge: Phaser.GameObjects.Text;
  expiresAt?: number;
}

export interface SceneCallbacks {
  onHudUpdate: (score: number, completed: number, total: number) => void;
  onMeterUpdate: (payload: MeterUpdatePayload) => void;
  onToast: (message: string) => void;
  onStageComplete: (stage: StageConfig, score: number) => void;
}

export class ConstellationScene extends Phaser.Scene {
  private audio!: AudioController;
  private callbacks!: SceneCallbacks;

  private bgImage!: Phaser.GameObjects.Image;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private arcGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private bounds: PlayBounds = { cx: 640, cy: 360, halfW: 400, halfH: 200, scale: 1, isCompact: false };
  private screen: GameScreen = 'title';
  private stageIndex = 0;
  private stage: StageConfig = STAGES[0];
  private score = 0;
  private elapsed = 0;
  private paused = false;
  private modalBlockingInput = false;
  private stageSolved = false;
  private alertActive = false;
  private keysDown = new Set<string>();
  private keyboardSelectedIdx = 0;

  // Title ambient nodes
  private ambientWords: AmbientWord[] = [];

  // Vector Map state
  private vectorAnchors: VectorAnchorVisual[] = [];
  private vectorDraggables: VectorDraggableVisual[] = [];
  private axisTexts: Phaser.GameObjects.Text[] = [];
  private stageBannerText?: Phaser.GameObjects.Text;
  private driftX = 0;
  private driftY = 0;
  private activeDragNode: VectorDraggableVisual | null = null;
  private lastAlertOppositeId: string | null = null;

  // Attention Web state
  private attentionTokens: AttentionTokenVisual[] = [];
  private attentionLinks: AttentionArcLink[] = [];
  private linkDragSource: AttentionTokenVisual | null = null;
  private selectedTokenForTap: AttentionTokenVisual | null = null;
  private pointerWorld = { x: 0, y: 0 };

  // Floating particles / celebration rings
  private rings: Array<{ x: number; y: number; r: number; maxR: number; color: number; alpha: number }> = [];
  private stars: Array<{ x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: number; size: number }> = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'ConstellationScene' });
  }

  configure(audio: AudioController, callbacks: SceneCallbacks): void {
    this.audio = audio;
    this.callbacks = callbacks;
  }

  preload(): void {
    this.load.image('bg_constellation', 'assets/backgrounds/constellation_bg.png');
    this.load.image('orb_cyan', 'assets/sprites/node_orb_cyan.png');
    this.load.image('orb_gold', 'assets/sprites/node_orb_gold.png');
    this.load.image('orb_magenta', 'assets/sprites/node_orb_magenta.png');
  }

  create(): void {
    // Singleton scene resets
    this.ambientWords = [];
    this.vectorAnchors = [];
    this.vectorDraggables = [];
    this.axisTexts = [];
    this.attentionTokens = [];
    this.attentionLinks = [];
    this.rings = [];
    this.stars = [];
    this.activeDragNode = null;
    this.linkDragSource = null;
    this.selectedTokenForTap = null;
    this.stageSolved = false;
    this.alertActive = false;

    this.bgImage = this.add.image(0, 0, 'bg_constellation').setOrigin(0.5).setDepth(0);
    this.gridGfx = this.add.graphics().setDepth(2);
    this.arcGfx = this.add.graphics().setDepth(5);
    this.fxGfx = this.add.graphics().setDepth(25);

    this.computeBounds(this.scale.width, this.scale.height);
    this.fitBackground();
    this.buildTitleAmbient();
    this.setupPointerListeners();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.computeBounds(gameSize.width, gameSize.height);
      this.fitBackground();
      this.repositionActiveStage();
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });
  }

  private computeBounds(w: number, h: number): void {
    const isPortrait = h > w && w < 600;
    const isCompact = w < 700 || h < 480;
    const topSafe = isPortrait ? 168 : isCompact ? 62 : 76;
    const bottomSafe = isPortrait ? 250 : isCompact ? 112 : 126;
    const sideSafe = isPortrait ? 26 : isCompact ? 42 : 74;

    const availW = Math.max(220, w - sideSafe * 2);
    const availH = Math.max(160, h - topSafe - bottomSafe);

    this.bounds = {
      cx: w * 0.5,
      cy: topSafe + availH * 0.5,
      halfW: availW * 0.48,
      halfH: availH * 0.44,
      scale: isPortrait
        ? Math.max(0.56, Math.min(0.78, w / 520))
        : Math.max(0.62, Math.min(1.08, Math.min(w / 1180, h / 680))),
      isCompact,
    };
  }

  private fitBackground(): void {
    if (!this.bgImage) return;
    const w = this.scale.width;
    const h = this.scale.height;
    this.bgImage.setPosition(w * 0.5, h * 0.5);
    const scaleX = w / this.bgImage.width;
    const scaleY = h / this.bgImage.height;
    this.bgImage.setScale(Math.max(scaleX, scaleY));
  }

  private normToWorld(nx: number, ny: number, applyDrift = false): { x: number; y: number } {
    const dx = applyDrift ? this.driftX : 0;
    const dy = applyDrift ? this.driftY : 0;
    return {
      x: this.bounds.cx + (nx + dx) * this.bounds.halfW,
      y: this.bounds.cy - (ny + dy) * this.bounds.halfH,
    };
  }

  private worldToNorm(x: number, y: number, subtractDrift = false): { nx: number; ny: number } {
    const dx = subtractDrift ? this.driftX : 0;
    const dy = subtractDrift ? this.driftY : 0;
    return {
      nx: (x - this.bounds.cx) / this.bounds.halfW - dx,
      ny: -(y - this.bounds.cy) / this.bounds.halfH - dy,
    };
  }

  // =========================================================================
  // PUBLIC API (called by main.ts / UI / window.game)
  // =========================================================================

  showTitleScreen(): void {
    this.screen = 'title';
    this.clearStageObjects();
    this.setAmbientVisible(true);
  }

  startStage(index: number, resetScore = false): void {
    this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, index));
    this.stage = STAGES[this.stageIndex];
    if (resetScore) {
      this.score = 0;
    }
    this.screen = 'playing';
    this.stageSolved = false;
    this.alertActive = false;
    this.lastAlertOppositeId = null;
    this.driftX = 0;
    this.driftY = 0;

    this.setAmbientVisible(false);
    this.clearStageObjects();

    if (this.stage.mode === 'vector') {
      this.buildVectorStage(this.stage);
      this.callbacks?.onMeterUpdate({
        label: 'DISTANCE METER',
        valueText: 'READY',
        percent: 0,
        statusText: 'Drag a glowing word node near its semantic partner.',
        state: 'neutral',
      });
    } else {
      this.buildAttentionStage(this.stage);
      this.callbacks?.onMeterUpdate({
        label: 'ATTENTION WEIGHT',
        valueText: '0.00',
        percent: 0,
        statusText: 'Drag an arc from the purple target word to its context clues.',
        state: 'neutral',
      });
    }

    this.callbacks?.onHudUpdate(this.score, 0, this.getTotalTargets());
  }

  setPaused(p: boolean): void {
    this.paused = p;
  }

  setModalOpen(open: boolean): void {
    this.modalBlockingInput = open;
    if (open) {
      this.activeDragNode = null;
      this.linkDragSource = null;
      this.keysDown.clear();
    }
  }

  stepDeterministic(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds * 60));
    const dt = (seconds / steps) * 1000;
    for (let i = 0; i < steps; i++) {
      this.update(this.time.now + i * dt, dt);
    }
  }

  solveCurrentStage(): void {
    if (this.screen !== 'playing' || this.stageSolved) return;
    if (this.stage.mode === 'vector') {
      for (const d of this.vectorDraggables) {
        if (!d.locked) {
          d.nx = d.def.targetNx;
          d.ny = d.def.targetNy;
          d.locked = true;
          d.orb.setTexture('orb_gold');
          this.score += 150;
          const pos = this.normToWorld(d.nx, d.ny, true);
          this.spawnBurst(pos.x, pos.y, 0xffd369);
        }
      }
      this.checkVectorCompletion();
    } else {
      const targetId = this.stage.targetWordId!;
      for (const clueId of this.stage.requiredClueIds ?? []) {
        this.createOrBoostAttentionLink(targetId, clueId, true);
      }
    }
  }

  getGameStateSnapshot() {
    const completedCount =
      this.stage.mode === 'vector'
        ? this.vectorDraggables.filter((d) => d.locked).length
        : this.attentionLinks.filter((l) => l.kind === 'clue').length;

    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      stageIndex: this.stageIndex,
      stageId: this.stage.id,
      mode: this.stage.mode,
      completedCount,
      totalTargets: this.getTotalTargets(),
      alertActive: this.alertActive,
      player: { x: Math.round(this.pointerWorld.x), y: Math.round(this.pointerWorld.y) },
    };
  }

  getCurrentStageIndex(): number {
    return this.stageIndex;
  }

  getScore(): number {
    return this.score;
  }

  private getTotalTargets(): number {
    if (this.stage.mode === 'vector') {
      return this.stage.draggables?.length ?? 0;
    }
    return this.stage.minRequiredLinks ?? 2;
  }

  // =========================================================================
  // TITLE SCREEN AMBIENT CONSTELLATION
  // =========================================================================

  private buildTitleAmbient(): void {
    const words = ['TOKEN', 'VECTOR', 'QUEEN', 'BANK', 'RIVER', 'VAULT', 'CONTEXT', 'ATTEND'];
    const tints = ['orb_cyan', 'orb_gold', 'orb_magenta'];
    const w = this.scale.width;
    const h = this.scale.height;

    words.forEach((word, i) => {
      const angle = (i / words.length) * Math.PI * 2;
      const rx = w * 0.36;
      const ry = h * 0.34;
      const x = w * 0.5 + Math.cos(angle) * rx;
      const y = h * 0.5 + Math.sin(angle) * ry;
      const orb = this.add
        .image(x, y, tints[i % tints.length])
        .setScale(0.24)
        .setAlpha(0.75)
        .setDepth(6);
      const label = this.add
        .text(x, y + 36, word, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#d9d4ff',
          backgroundColor: 'rgba(18,10,44,0.68)',
          padding: { x: 7, y: 3 },
        })
        .setOrigin(0.5)
        .setAlpha(0.82)
        .setDepth(7);

      this.ambientWords.push({
        x,
        y,
        vx: Math.cos(angle + 1.3) * 14,
        vy: Math.sin(angle + 1.3) * 10,
        orb,
        label,
        phase: i * 0.9,
      });
    });
  }

  private setAmbientVisible(visible: boolean): void {
    for (const aw of this.ambientWords) {
      aw.orb.setVisible(visible);
      aw.label.setVisible(visible);
    }
  }

  // =========================================================================
  // VECTOR MAP STAGE BUILDER
  // =========================================================================

  private clearStageObjects(): void {
    this.gridGfx.clear();
    this.arcGfx.clear();
    this.fxGfx.clear();

    for (const a of this.vectorAnchors) a.container.destroy();
    for (const d of this.vectorDraggables) d.container.destroy();
    for (const t of this.axisTexts) t.destroy();
    for (const tok of this.attentionTokens) tok.container.destroy();
    for (const link of this.attentionLinks) link.weightBadge.destroy();
    if (this.stageBannerText) {
      this.stageBannerText.destroy();
      this.stageBannerText = undefined;
    }

    this.vectorAnchors = [];
    this.vectorDraggables = [];
    this.axisTexts = [];
    this.attentionTokens = [];
    this.attentionLinks = [];
    this.activeDragNode = null;
    this.linkDragSource = null;
    this.selectedTokenForTap = null;
  }

  private buildVectorStage(stage: StageConfig): void {
    const orbScale = 0.25 * this.bounds.scale;
    const fontSize = `${Math.max(12, Math.round(14 * this.bounds.scale))}px`;

    // Axis labels
    const axisStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: `${Math.max(11, Math.round(13 * this.bounds.scale))}px`,
      fontStyle: 'bold',
      color: '#9eefff',
      backgroundColor: 'rgba(16, 9, 42, 0.80)',
      padding: { x: 8, y: 3 },
    };

    const labels = [
      { text: `◄ ${stage.xAxisNegative ?? 'LOW'}`, key: 'xNeg' },
      { text: `${stage.xAxisPositive ?? 'HIGH'} ►`, key: 'xPos' },
      { text: `▲ ${stage.yAxisPositive ?? 'HIGH'}`, key: 'yPos' },
      { text: `▼ ${stage.yAxisNegative ?? 'LOW'}`, key: 'yNeg' },
    ];
    for (const item of labels) {
      const txt = this.add.text(0, 0, item.text, axisStyle).setOrigin(0.5).setDepth(8);
      txt.setData('axisKey', item.key);
      this.axisTexts.push(txt);
    }

    // Optional equation banner (Level 1B: KING - MAN + WOMAN = ?)
    if (stage.equationBanner) {
      this.stageBannerText = this.add
        .text(this.bounds.cx, this.bounds.cy - this.bounds.halfH - 18, stage.equationBanner, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: `${Math.max(14, Math.round(17 * this.bounds.scale))}px`,
          fontStyle: 'bold',
          color: '#ffd369',
          backgroundColor: 'rgba(20, 11, 52, 0.90)',
          padding: { x: 14, y: 5 },
        })
        .setOrigin(0.5)
        .setDepth(16);
    }

    // Anchor nodes
    for (const anc of stage.anchors ?? []) {
      const pos = this.normToWorld(anc.nx, anc.ny, false);
      const container = this.add.container(pos.x, pos.y).setDepth(10);
      const orbKey = anc.orbTint === 'gold' ? 'orb_gold' : anc.orbTint === 'magenta' ? 'orb_magenta' : 'orb_cyan';
      const orb = this.add.image(0, 0, orbKey).setScale(orbScale);
      const label = this.add
        .text(0, 34 * this.bounds.scale, anc.word, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize,
          fontStyle: 'bold',
          color: '#ffe69a',
          backgroundColor: 'rgba(18, 10, 44, 0.88)',
          padding: { x: 8, y: 3 },
        })
        .setOrigin(0.5);
      container.add([orb, label]);

      let tagText: Phaser.GameObjects.Text | undefined;
      if (anc.tag && !this.bounds.isCompact) {
        tagText = this.add
          .text(0, 54 * this.bounds.scale, anc.tag, {
            fontFamily: '"Varela Round", sans-serif',
            fontSize: '11px',
            color: '#b8aee0',
          })
          .setOrigin(0.5);
        container.add(tagText);
      }

      this.vectorAnchors.push({
        def: anc,
        container,
        orb,
        label,
        tagText,
        worldX: pos.x,
        worldY: pos.y,
      });
    }

    // Draggable nodes
    for (const d of stage.draggables ?? []) {
      const pos = this.normToWorld(d.startNx, d.startNy, false);
      const container = this.add.container(pos.x, pos.y).setDepth(14);
      const orb = this.add.image(0, 0, 'orb_cyan').setScale(orbScale * 1.06);
      const label = this.add
        .text(0, 35 * this.bounds.scale, d.word, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize,
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: 'rgba(22, 40, 74, 0.92)',
          padding: { x: 9, y: 3 },
        })
        .setOrigin(0.5);
      container.add([orb, label]);

      const hitRadius = Math.max(40, 46 * this.bounds.scale);
      container.setInteractive(
        new Phaser.Geom.Circle(0, 0, hitRadius),
        Phaser.Geom.Circle.Contains
      );
      if (container.input) {
        container.input.cursor = 'grab';
      }

      const visual: VectorDraggableVisual = {
        def: d,
        container,
        orb,
        label,
        nx: d.startNx,
        ny: d.startNy,
        locked: false,
        dragging: false,
      };

      container.on('pointerdown', () => {
        if (this.paused || this.stageSolved || visual.locked) return;
        this.audio?.unlockAndStartBgm();
        this.audio?.playDragStart();
        this.activeDragNode = visual;
        visual.dragging = true;
        this.lastAlertOppositeId = null;
        container.setDepth(20);
        this.tweens.add({
          targets: orb,
          scale: orbScale * 1.2,
          duration: 110,
          ease: 'Back.easeOut',
        });
      });

      this.vectorDraggables.push(visual);
    }

    this.positionAxisLabels();
  }

  private positionAxisLabels(): void {
    for (const txt of this.axisTexts) {
      const key = txt.getData('axisKey') as string;
      if (key === 'xNeg') txt.setPosition(this.bounds.cx - this.bounds.halfW + 12, this.bounds.cy);
      else if (key === 'xPos') txt.setPosition(this.bounds.cx + this.bounds.halfW - 12, this.bounds.cy);
      else if (key === 'yPos') txt.setPosition(this.bounds.cx, this.bounds.cy - this.bounds.halfH + 10);
      else if (key === 'yNeg') txt.setPosition(this.bounds.cx, this.bounds.cy + this.bounds.halfH - 10);
    }
    if (this.stageBannerText) {
      this.stageBannerText.setPosition(this.bounds.cx, this.bounds.cy - this.bounds.halfH - 24);
    }
  }

  // =========================================================================
  // ATTENTION WEB STAGE BUILDER
  // =========================================================================

  private buildAttentionStage(stage: StageConfig): void {
    const orbScale = 0.26 * this.bounds.scale;
    const fontSize = `${Math.max(12, Math.round(14 * this.bounds.scale))}px`;

    // Sentence banner at top of playfield
    if (stage.sentenceDisplay) {
      this.stageBannerText = this.add
        .text(this.bounds.cx, this.bounds.cy - this.bounds.halfH - 10, stage.sentenceDisplay, {
          fontFamily: '"Varela Round", sans-serif',
          fontSize: `${Math.max(13, Math.round(16 * this.bounds.scale))}px`,
          color: '#f4f1ff',
          backgroundColor: 'rgba(24, 14, 58, 0.92)',
          padding: { x: 14, y: 7 },
          align: 'center',
          wordWrap: { width: Math.min(760, this.scale.width - 36) },
        })
        .setOrigin(0.5)
        .setDepth(16);
    }

    for (const tok of stage.tokens ?? []) {
      const pos = this.normToWorld(tok.nx, tok.ny, false);
      const container = this.add.container(pos.x, pos.y).setDepth(tok.role === 'target' ? 15 : 12);
      const isTarget = tok.role === 'target';
      const orbKey = isTarget ? 'orb_magenta' : 'orb_cyan';
      const orb = this.add.image(0, 0, orbKey).setScale(isTarget ? orbScale * 1.24 : orbScale);

      const label = this.add
        .text(0, (isTarget ? 44 : 36) * this.bounds.scale, tok.word, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: isTarget ? `${Math.max(14, Math.round(16 * this.bounds.scale))}px` : fontSize,
          fontStyle: 'bold',
          color: isTarget ? '#ffbffc' : '#e6f9ff',
          backgroundColor: isTarget ? 'rgba(62, 16, 78, 0.94)' : 'rgba(18, 12, 48, 0.90)',
          padding: { x: 10, y: 4 },
        })
        .setOrigin(0.5);

      container.add([orb, label]);

      let meaningBadge: Phaser.GameObjects.Text | undefined;
      if (isTarget) {
        meaningBadge = this.add
          .text(0, -48 * this.bounds.scale, stage.unresolvedLabel ?? `${tok.word} (?)`, {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: `${Math.max(12, Math.round(14 * this.bounds.scale))}px`,
            fontStyle: 'bold',
            color: '#f472ff',
            backgroundColor: 'rgba(20, 8, 44, 0.94)',
            padding: { x: 10, y: 4 },
          })
          .setOrigin(0.5);
        container.add(meaningBadge);
      }

      const hitRadius = Math.max(42, 48 * this.bounds.scale);
      container.setInteractive(
        new Phaser.Geom.Circle(0, 0, hitRadius),
        Phaser.Geom.Circle.Contains
      );
      if (container.input) {
        container.input.cursor = 'pointer';
      }

      const visual: AttentionTokenVisual = {
        def: tok,
        container,
        orb,
        label,
        meaningBadge,
        worldX: pos.x,
        worldY: pos.y,
      };

      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.paused || this.modalBlockingInput || this.stageSolved) return;
        this.audio?.unlockAndStartBgm();
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;

        // Tap-to-link fallback if user already selected another token
        if (this.selectedTokenForTap && this.selectedTokenForTap !== visual) {
          this.tryConnectAttentionTokens(this.selectedTokenForTap, visual);
          this.selectedTokenForTap = null;
          this.linkDragSource = null;
          return;
        }

        this.audio?.playDragStart();
        this.linkDragSource = visual;
        this.selectedTokenForTap = visual;
      });

      this.attentionTokens.push(visual);
    }
  }

  // =========================================================================
  // POINTER INPUT HANDLING (DRAG & DROP + ATTENTION ARC WEAVING)
  // =========================================================================

  private setupPointerListeners(): void {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (this.paused || this.modalBlockingInput || this.screen !== 'playing') return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
        this.keysDown.add(e.key.toLowerCase());
      } else if (e.key === 'Tab' && this.stage.mode === 'vector') {
        e.preventDefault();
        const unlocked = this.vectorDraggables.filter((d) => !d.locked);
        if (unlocked.length > 0) {
          this.keyboardSelectedIdx = (this.keyboardSelectedIdx + 1) % unlocked.length;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent): void => {
      this.keysDown.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;

      if (this.modalBlockingInput) return;

      if (this.activeDragNode && this.stage.mode === 'vector') {
        const clampedX = Phaser.Math.Clamp(pointer.x, this.bounds.cx - this.bounds.halfW, this.bounds.cx + this.bounds.halfW);
        const clampedY = Phaser.Math.Clamp(pointer.y, this.bounds.cy - this.bounds.halfH, this.bounds.cy + this.bounds.halfH);
        const norm = this.worldToNorm(clampedX, clampedY, true);
        this.activeDragNode.nx = Phaser.Math.Clamp(norm.nx, -0.94, 0.94);
        this.activeDragNode.ny = Phaser.Math.Clamp(norm.ny, -0.92, 0.92);
        this.evaluateDraggedVectorNode(this.activeDragNode);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;

      // Vector Map drop
      if (this.activeDragNode && this.stage.mode === 'vector') {
        const node = this.activeDragNode;
        node.dragging = false;
        this.activeDragNode = null;
        node.container.setDepth(14);
        this.tweens.add({
          targets: node.orb,
          scale: 0.25 * this.bounds.scale * 1.06,
          duration: 120,
        });

        const dist = Phaser.Math.Distance.Between(node.nx, node.ny, node.def.targetNx, node.def.targetNy);
        if (dist <= node.def.targetRadius) {
          node.nx = node.def.targetNx;
          node.ny = node.def.targetNy;
          node.locked = true;
          node.orb.setTexture('orb_gold');
          node.label.setColor('#ffe69a');
          this.score += 150;
          this.alertActive = false;
          this.audio?.playChime(1.0 + this.vectorDraggables.filter((d) => d.locked).length * 0.08);
          const pos = this.normToWorld(node.nx, node.ny, true);
          this.spawnBurst(pos.x, pos.y, 0x5eeaff);
          this.callbacks?.onToast(`✦ ${node.def.successNote}`);
          this.callbacks?.onMeterUpdate({
            label: 'DISTANCE METER',
            valueText: 'LOCKED ✓',
            percent: 100,
            statusText: node.def.successNote,
            state: 'aligned',
          });
          this.checkVectorCompletion();
        } else {
          this.evaluateDraggedVectorNode(node);
        }
        return;
      }

      // Attention Web arc release
      if (this.linkDragSource && this.stage.mode === 'attention') {
        const src = this.linkDragSource;
        const dropTarget = this.findAttentionTokenAt(pointer.x, pointer.y, src);
        if (dropTarget) {
          this.tryConnectAttentionTokens(src, dropTarget);
          this.selectedTokenForTap = null;
        }
        this.linkDragSource = null;
      }
    });
  }

  private evaluateDraggedVectorNode(node: VectorDraggableVisual): void {
    const distTarget = Phaser.Math.Distance.Between(node.nx, node.ny, node.def.targetNx, node.def.targetNy);
    const oppAnchor = this.vectorAnchors.find((a) => a.def.id === node.def.oppositeId);
    const distOpposite = oppAnchor
      ? Phaser.Math.Distance.Between(node.nx, node.ny, oppAnchor.def.nx, oppAnchor.def.ny)
      : 99;

    if (distOpposite < 0.48 && distOpposite < distTarget) {
      this.alertActive = true;
      if (this.lastAlertOppositeId !== node.def.oppositeId) {
        this.lastAlertOppositeId = node.def.oppositeId;
        this.audio?.playAlertRed();
      }
      this.callbacks?.onMeterUpdate({
        label: 'DISTANCE METER',
        valueText: 'OPPOSITE!',
        percent: 95,
        statusText: node.def.oppositeReason,
        state: 'alert',
      });
    } else if (distTarget <= node.def.targetRadius) {
      this.alertActive = false;
      this.lastAlertOppositeId = null;
      const pct = Math.round(Phaser.Math.Clamp((1 - distTarget / 1.4) * 100, 75, 99));
      this.callbacks?.onMeterUpdate({
        label: 'DISTANCE METER',
        valueText: `${pct}% MATCH`,
        percent: pct,
        statusText: `Release to lock ${node.def.word} near ${node.def.partnerWord}!`,
        state: 'aligned',
      });
    } else {
      this.alertActive = false;
      this.lastAlertOppositeId = null;
      const pct = Math.round(Phaser.Math.Clamp((1 - distTarget / 1.65) * 100, 10, 74));
      this.callbacks?.onMeterUpdate({
        label: 'DISTANCE METER',
        valueText: `${pct}% CLOSE`,
        percent: pct,
        statusText: `Move ${node.def.word} closer to its synonym partner.`,
        state: 'neutral',
      });
    }
  }

  private checkVectorCompletion(): void {
    const completed = this.vectorDraggables.filter((d) => d.locked).length;
    const total = this.vectorDraggables.length;
    this.callbacks?.onHudUpdate(this.score, completed, total);

    if (completed >= total && !this.stageSolved) {
      this.stageSolved = true;
      if (this.stageBannerText && this.stage.id === 'lvl1_vector_math') {
        this.stageBannerText.setText('KING  −  MAN  +  WOMAN  =  QUEEN ✦');
      }
      this.audio?.playChord();
      this.time.delayedCall(950, () => {
        if (this.screen === 'playing') {
          this.audio?.playLevelComplete();
          this.callbacks?.onStageComplete(this.stage, this.score);
        }
      });
    }
  }

  private findAttentionTokenAt(x: number, y: number, exclude: AttentionTokenVisual): AttentionTokenVisual | null {
    const snapRadius = Math.max(54, 60 * this.bounds.scale);
    let best: AttentionTokenVisual | null = null;
    let bestDist = snapRadius;
    for (const tok of this.attentionTokens) {
      if (tok === exclude) continue;
      const d = Phaser.Math.Distance.Between(x, y, tok.worldX, tok.worldY);
      if (d < bestDist) {
        bestDist = d;
        best = tok;
      }
    }
    return best;
  }

  private tryConnectAttentionTokens(a: AttentionTokenVisual, b: AttentionTokenVisual): void {
    const targetId = this.stage.targetWordId;
    if (!targetId) return;

    if (a.def.id !== targetId && b.def.id !== targetId) {
      this.audio?.playLinkWhoosh();
      this.callbacks?.onToast(`Connect arcs to the purple target word (${this.stage.tokens?.find((t) => t.id === targetId)?.word})!`);
      return;
    }

    const other = a.def.id === targetId ? b : a;
    this.createOrBoostAttentionLink(targetId, other.def.id, false);
  }

  private createOrBoostAttentionLink(targetId: string, otherId: string, silentBoost: boolean): void {
    const otherTok = this.attentionTokens.find((t) => t.def.id === otherId);
    const targetTok = this.attentionTokens.find((t) => t.def.id === targetId);
    if (!otherTok || !targetTok) return;

    const existing = this.attentionLinks.find(
      (l) => (l.fromId === targetId && l.toId === otherId) || (l.fromId === otherId && l.toId === targetId)
    );

    if (otherTok.def.role === 'trap') {
      this.alertActive = true;
      this.audio?.playAlertRed();
      if (!existing) {
        const badge = this.add
          .text(0, 0, '0.12', {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffb4c5',
            backgroundColor: 'rgba(84, 14, 38, 0.92)',
            padding: { x: 6, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(18);
        this.attentionLinks.push({
          fromId: targetId,
          toId: otherId,
          weight: otherTok.def.initialWeight ?? 0.14,
          kind: 'trap',
          pulsePhase: 0,
          weightBadge: badge,
          expiresAt: this.elapsed + 1.8,
        });
      } else {
        existing.expiresAt = this.elapsed + 1.8;
      }
      this.callbacks?.onMeterUpdate({
        label: 'ATTENTION WEIGHT',
        valueText: 'LOW (0.14)',
        percent: 16,
        statusText: otherTok.def.linkFeedback,
        state: 'alert',
      });
      this.callbacks?.onToast(otherTok.def.linkFeedback);
      return;
    }

    if (otherTok.def.role === 'neutral') {
      this.alertActive = false;
      this.audio?.playLinkWhoosh();
      if (!existing) {
        const badge = this.add
          .text(0, 0, (otherTok.def.initialWeight ?? 0.30).toFixed(2), {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#c9c0e8',
            backgroundColor: 'rgba(30, 20, 68, 0.90)',
            padding: { x: 6, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(18);
        this.attentionLinks.push({
          fromId: targetId,
          toId: otherId,
          weight: otherTok.def.initialWeight ?? 0.30,
          kind: 'neutral',
          pulsePhase: 0,
          weightBadge: badge,
        });
      }
      this.callbacks?.onMeterUpdate({
        label: 'ATTENTION WEIGHT',
        valueText: `${(otherTok.def.initialWeight ?? 0.30).toFixed(2)} WEAK`,
        percent: 32,
        statusText: otherTok.def.linkFeedback,
        state: 'neutral',
      });
      return;
    }

    // Valid strong clue!
    this.alertActive = false;
    if (existing) {
      existing.weight = Math.min(0.99, Number((existing.weight + 0.06).toFixed(2)));
      existing.weightBadge.setText(existing.weight.toFixed(2));
      if (!silentBoost) {
        this.audio?.playChime(1.18);
        this.spawnBurst(otherTok.worldX, otherTok.worldY, 0xffd369);
        this.callbacks?.onToast(`Boosted Attention Weight on ${otherTok.def.word} → ${existing.weight.toFixed(2)}!`);
      }
    } else {
      const w = otherTok.def.initialWeight ?? 0.86;
      const badge = this.add
        .text(0, 0, w.toFixed(2), {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#160c2e',
          backgroundColor: '#ffd369',
          padding: { x: 7, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(18);

      this.attentionLinks.push({
        fromId: targetId,
        toId: otherId,
        weight: w,
        kind: 'clue',
        pulsePhase: 0,
        weightBadge: badge,
      });

      otherTok.orb.setTexture('orb_gold');
      otherTok.label.setColor('#ffe69a');
      this.score += 175;
      if (!silentBoost) {
        this.audio?.playChime(1.0 + this.attentionLinks.filter((l) => l.kind === 'clue').length * 0.1);
      }
      this.spawnBurst(otherTok.worldX, otherTok.worldY, 0x5eeaff);
      this.spawnBurst(targetTok.worldX, targetTok.worldY, 0xffd369);
    }

    const clueLinks = this.attentionLinks.filter((l) => l.kind === 'clue');
    const avgWeight =
      clueLinks.reduce((acc, l) => acc + l.weight, 0) / Math.max(1, clueLinks.length);
    const required = this.stage.minRequiredLinks ?? 2;

    this.callbacks?.onHudUpdate(this.score, Math.min(clueLinks.length, required), required);
    this.callbacks?.onMeterUpdate({
      label: 'ATTENTION WEIGHT',
      valueText: `${avgWeight.toFixed(2)} HIGH`,
      percent: Math.round(avgWeight * 100),
      statusText: otherTok.def.linkFeedback,
      state: 'aligned',
    });

    if (clueLinks.length >= required && !this.stageSolved) {
      this.stageSolved = true;
      targetTok.orb.setTexture('orb_gold');
      targetTok.label.setColor('#ffe69a');
      if (targetTok.meaningBadge) {
        targetTok.meaningBadge.setText(`✦ ${this.stage.resolvedLabel ?? 'RESOLVED'}`);
        targetTok.meaningBadge.setColor('#160c2e');
        targetTok.meaningBadge.setBackgroundColor('#ffd369');
      }
      this.spawnBurst(targetTok.worldX, targetTok.worldY, 0xffd369);
      this.audio?.playChord();
      this.callbacks?.onToast(`✦ Context Decoded: ${this.stage.resolvedLabel}`);

      this.time.delayedCall(1100, () => {
        if (this.screen === 'playing') {
          this.audio?.playLevelComplete();
          this.callbacks?.onStageComplete(this.stage, this.score);
        }
      });
    }
  }

  private spawnBurst(x: number, y: number, color: number): void {
    this.rings.push({ x, y, r: 14, maxR: 86 * this.bounds.scale, color, alpha: 0.95 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.25;
      const speed = 55 + Math.random() * 95;
      this.stars.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.3,
        color: i % 2 === 0 ? color : 0xffffff,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  }

  private repositionActiveStage(): void {
    if (this.screen !== 'playing') return;
    if (this.stage.mode === 'vector') {
      this.positionAxisLabels();
    } else if (this.stageBannerText) {
      this.stageBannerText.setPosition(this.bounds.cx, this.bounds.cy - this.bounds.halfH - 10);
      this.stageBannerText.setWordWrapWidth(Math.min(760, this.scale.width - 36));
    }
  }

  // =========================================================================
  // MAIN 60 FPS UPDATE LOOP
  // =========================================================================

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    if (!this.paused) {
      this.elapsed += dt;
    }

    this.gridGfx.clear();
    this.arcGfx.clear();
    this.fxGfx.clear();

    if (this.screen === 'title') {
      this.updateTitleAmbient(dt);
    } else if (this.screen === 'playing') {
      if (this.stage.mode === 'vector') {
        this.applyKeyboardVectorMove(dt);
        this.updateVectorMap();
      } else {
        this.updateAttentionWeb(dt);
      }
    }

    this.updateParticles(dt);
  }

  private updateTitleAmbient(dt: number): void {
    const w = this.scale.width;
    const h = this.scale.height;

    for (const aw of this.ambientWords) {
      aw.x += aw.vx * dt;
      aw.y += aw.vy * dt;
      if (aw.x < 60 || aw.x > w - 60) aw.vx *= -1;
      if (aw.y < 60 || aw.y > h - 60) aw.vy *= -1;
      const bob = Math.sin(this.elapsed * 1.4 + aw.phase) * 4;
      aw.orb.setPosition(aw.x, aw.y + bob);
      aw.label.setPosition(aw.x, aw.y + bob + 36);
    }

    // Draw soft glowing constellation arcs between nearby ambient words
    for (let i = 0; i < this.ambientWords.length; i++) {
      for (let j = i + 1; j < this.ambientWords.length; j++) {
        const a = this.ambientWords[i];
        const b = this.ambientWords[j];
        const d = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
        if (d < Math.min(w, h) * 0.45) {
          const alpha = (1 - d / (Math.min(w, h) * 0.45)) * 0.35;
          const color = (i + j) % 3 === 0 ? 0x5eeaff : (i + j) % 3 === 1 ? 0xffd369 : 0xf472ff;
          this.arcGfx.lineStyle(2, color, alpha);
          this.arcGfx.lineBetween(a.orb.x, a.orb.y, b.orb.x, b.orb.y);
        }
      }
    }
  }

  private applyKeyboardVectorMove(dt: number): void {
    if (this.modalBlockingInput || this.stageSolved || this.keysDown.size === 0) return;
    const unlocked = this.vectorDraggables.filter((d) => !d.locked);
    if (unlocked.length === 0) return;
    const node = unlocked[this.keyboardSelectedIdx % unlocked.length];
    let dx = 0;
    let dy = 0;
    if (this.keysDown.has('arrowleft') || this.keysDown.has('a')) dx -= 1;
    if (this.keysDown.has('arrowright') || this.keysDown.has('d')) dx += 1;
    if (this.keysDown.has('arrowup') || this.keysDown.has('w')) dy += 1;
    if (this.keysDown.has('arrowdown') || this.keysDown.has('s')) dy -= 1;
    if (dx === 0 && dy === 0) return;

    const speed = 0.72;
    node.nx = Phaser.Math.Clamp(node.nx + dx * speed * dt, -0.92, 0.92);
    node.ny = Phaser.Math.Clamp(node.ny + dy * speed * dt, -0.90, 0.90);
    const pos = this.normToWorld(node.nx, node.ny, true);
    this.pointerWorld.x = pos.x;
    this.pointerWorld.y = pos.y;
    this.evaluateDraggedVectorNode(node);

    const dist = Phaser.Math.Distance.Between(node.nx, node.ny, node.def.targetNx, node.def.targetNy);
    if (dist <= node.def.targetRadius * 0.8) {
      node.nx = node.def.targetNx;
      node.ny = node.def.targetNy;
      node.locked = true;
      node.orb.setTexture('orb_gold');
      node.label.setColor('#ffe69a');
      this.score += 150;
      this.audio?.playChime(1.05);
      this.spawnBurst(pos.x, pos.y, 0x5eeaff);
      this.callbacks?.onToast(`✦ ${node.def.successNote}`);
      this.checkVectorCompletion();
    }
  }

  private updateVectorMap(): void {
    // Gentle shifting coordinate grid
    const amp = this.stage.driftAmplitude ?? 0.05;
    const spd = this.stage.driftSpeed ?? 0.5;
    this.driftX = Math.sin(this.elapsed * spd) * amp;
    this.driftY = Math.cos(this.elapsed * spd * 0.78) * amp * 0.85;

    const { cx, cy, halfW, halfH } = this.bounds;
    const left = cx - halfW;
    const right = cx + halfW;
    const top = cy - halfH;
    const bottom = cy + halfH;

    // Subtle glowing backdrop frame
    this.gridGfx.fillStyle(0x130b2e, 0.45);
    this.gridGfx.fillRoundedRect(left, top, halfW * 2, halfH * 2, 18);
    this.gridGfx.lineStyle(1.5, 0x5eeaff, 0.28);
    this.gridGfx.strokeRoundedRect(left, top, halfW * 2, halfH * 2, 18);

    // Shifting grid lines
    const steps = 6;
    for (let i = -steps; i <= steps; i++) {
      const nx = i / steps + this.driftX;
      if (nx > -0.98 && nx < 0.98) {
        const gx = cx + nx * halfW;
        const isMain = i === 0;
        this.gridGfx.lineStyle(isMain ? 2 : 1, isMain ? 0x5eeaff : 0x8668ff, isMain ? 0.42 : 0.16);
        this.gridGfx.lineBetween(gx, top + 6, gx, bottom - 6);
      }
      const ny = i / steps + this.driftY;
      if (ny > -0.98 && ny < 0.98) {
        const gy = cy - ny * halfH;
        const isMain = i === 0;
        this.gridGfx.lineStyle(isMain ? 2 : 1, isMain ? 0x5eeaff : 0x8668ff, isMain ? 0.42 : 0.16);
        this.gridGfx.lineBetween(left + 6, gy, right - 6, gy);
      }
    }

    // Update anchor world positions with grid drift
    for (const a of this.vectorAnchors) {
      const p = this.normToWorld(a.def.nx, a.def.ny, true);
      a.worldX = p.x;
      a.worldY = p.y;
      a.container.setPosition(p.x, p.y);
    }

    // Draw Vector Math arrows if present (Stage 1B)
    for (const arrow of this.stage.vectorArrows ?? []) {
      const fromAnc = this.vectorAnchors.find((a) => a.def.id === arrow.fromAnchorId);
      if (!fromAnc) continue;
      let toPos: { x: number; y: number } | null = null;
      if (arrow.toAnchorId) {
        const toAnc = this.vectorAnchors.find((a) => a.def.id === arrow.toAnchorId);
        if (toAnc) toPos = { x: toAnc.worldX, y: toAnc.worldY };
      } else if (arrow.toTargetNodeId) {
        const drag = this.vectorDraggables.find((d) => d.def.id === arrow.toTargetNodeId);
        if (drag) toPos = this.normToWorld(drag.def.targetNx, drag.def.targetNy, true);
      }
      if (!toPos) continue;
      this.drawGlowArrow(fromAnc.worldX, fromAnc.worldY, toPos.x, toPos.y, arrow.color, 0.55);
    }

    // Draw target halo zones & draggable nodes
    for (const d of this.vectorDraggables) {
      const targetPos = this.normToWorld(d.def.targetNx, d.def.targetNy, true);
      const pos = this.normToWorld(d.nx, d.ny, true);
      d.container.setPosition(pos.x, pos.y);

      if (!d.locked) {
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.2);
        const haloRadius = (d.dragging ? 34 : 26) * this.bounds.scale;
        this.arcGfx.lineStyle(2, d.dragging ? 0x5cf2a8 : 0xffd369, d.dragging ? 0.65 : 0.25 + pulse * 0.15);
        this.arcGfx.strokeCircle(targetPos.x, targetPos.y, haloRadius);

        // If actively dragging, check distance to partner & opposite for live visual beam!
        if (d.dragging) {
          const opp = this.vectorAnchors.find((a) => a.def.id === d.def.oppositeId);
          const distTarget = Phaser.Math.Distance.Between(d.nx, d.ny, d.def.targetNx, d.def.targetNy);
          const distOpp = opp ? Phaser.Math.Distance.Between(d.nx, d.ny, opp.def.nx, opp.def.ny) : 99;

          if (opp && distOpp < 0.48 && distOpp < distTarget) {
            // Red semantic opposite warning ring + repulsion line!
            const redPulse = 0.6 + 0.4 * Math.sin(this.elapsed * 10);
            this.arcGfx.lineStyle(4, 0xff476f, redPulse);
            this.arcGfx.strokeCircle(opp.worldX, opp.worldY, 44 * this.bounds.scale);
            this.arcGfx.lineStyle(3, 0xff476f, 0.85);
            this.arcGfx.lineBetween(pos.x, pos.y, opp.worldX, opp.worldY);
          } else {
            const partner = this.vectorAnchors.find((a) => a.def.id === d.def.partnerId);
            if (partner) {
              const color = distTarget <= d.def.targetRadius ? 0x5cf2a8 : 0x5eeaff;
              this.arcGfx.lineStyle(2.5, color, 0.55);
              this.arcGfx.lineBetween(pos.x, pos.y, partner.worldX, partner.worldY);
            }
          }
        }
      } else {
        // Locked node: draw glowing pulsing link to partner
        const partner = this.vectorAnchors.find((a) => a.def.id === d.def.partnerId);
        if (partner) {
          this.drawPulsingCurve(pos.x, pos.y, partner.worldX, partner.worldY, 0xffd369, 0.9, 1);
        }
      }
    }
  }

  private updateAttentionWeb(dt: number): void {
    const { cx, cy, halfW, halfH } = this.bounds;
    // Subtle luminous arena ring
    this.gridGfx.lineStyle(1.5, 0x8668ff, 0.22);
    this.gridGfx.strokeEllipse(cx, cy, halfW * 1.78, halfH * 1.65);
    this.gridGfx.lineStyle(1, 0x5eeaff, 0.14);
    this.gridGfx.strokeEllipse(cx, cy, halfW * 1.15, halfH * 1.05);

    // Position tokens with subtle organic float
    for (let i = 0; i < this.attentionTokens.length; i++) {
      const tok = this.attentionTokens[i];
      const base = this.normToWorld(tok.def.nx, tok.def.ny, false);
      const bob = Math.sin(this.elapsed * 1.9 + i * 1.1) * 3.5;
      tok.worldX = base.x;
      tok.worldY = base.y + bob;
      tok.container.setPosition(tok.worldX, tok.worldY);

      if (this.selectedTokenForTap === tok || this.linkDragSource === tok) {
        this.arcGfx.lineStyle(3, 0x5eeaff, 0.85);
        this.arcGfx.strokeCircle(tok.worldX, tok.worldY, 42 * this.bounds.scale);
      }
    }

    // Live drag arc following pointer
    if (this.linkDragSource) {
      this.drawPulsingCurve(
        this.linkDragSource.worldX,
        this.linkDragSource.worldY,
        this.pointerWorld.x,
        this.pointerWorld.y,
        0x5eeaff,
        0.85,
        0.75
      );
    }

    // Existing attention arcs
    for (let i = this.attentionLinks.length - 1; i >= 0; i--) {
      const link = this.attentionLinks[i];
      if (link.expiresAt !== undefined && this.elapsed >= link.expiresAt) {
        link.weightBadge.destroy();
        this.attentionLinks.splice(i, 1);
        continue;
      }

      const fromTok = this.attentionTokens.find((t) => t.def.id === link.fromId);
      const toTok = this.attentionTokens.find((t) => t.def.id === link.toId);
      if (!fromTok || !toTok) continue;

      link.pulsePhase += dt * (1.2 + link.weight * 1.4);
      const color =
        link.kind === 'trap' ? 0xff476f : link.kind === 'neutral' ? 0x9b8be0 : this.stageSolved ? 0xffd369 : 0x5eeaff;
      const mid = this.drawPulsingCurve(
        fromTok.worldX,
        fromTok.worldY,
        toTok.worldX,
        toTok.worldY,
        color,
        link.kind === 'trap' ? 0.85 : 0.45 + link.weight * 0.55,
        link.weight
      );
      link.weightBadge.setPosition(mid.x, mid.y);
    }
  }

  private drawGlowArrow(x1: number, y1: number, x2: number, y2: number, color: number, alpha: number): void {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const pad = 34 * this.bounds.scale;
    const sx = x1 + Math.cos(angle) * pad;
    const sy = y1 + Math.sin(angle) * pad;
    const ex = x2 - Math.cos(angle) * pad;
    const ey = y2 - Math.sin(angle) * pad;

    this.arcGfx.lineStyle(5, color, alpha * 0.25);
    this.arcGfx.lineBetween(sx, sy, ex, ey);
    this.arcGfx.lineStyle(2.2, color, alpha);
    this.arcGfx.lineBetween(sx, sy, ex, ey);

    // Arrowhead
    const headLen = 11 * this.bounds.scale;
    this.arcGfx.fillStyle(color, alpha);
    this.arcGfx.fillTriangle(
      ex,
      ey,
      ex - headLen * Math.cos(angle - 0.45),
      ey - headLen * Math.sin(angle - 0.45),
      ex - headLen * Math.cos(angle + 0.45),
      ey - headLen * Math.sin(angle + 0.45)
    );
  }

  private drawPulsingCurve(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    alpha: number,
    weight: number
  ): { x: number; y: number } {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const curveOffset = Math.min(48, len * 0.18);
    const cpx = mx - (dy / len) * curveOffset;
    const cpy = my + (dx / len) * curveOffset;

    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(x1, y1),
      new Phaser.Math.Vector2(cpx, cpy),
      new Phaser.Math.Vector2(x2, y2)
    );

    const thickness = 2 + weight * 3.5;
    this.arcGfx.lineStyle(thickness + 5, color, alpha * 0.22);
    curve.draw(this.arcGfx, 24);
    this.arcGfx.lineStyle(thickness, color, alpha);
    curve.draw(this.arcGfx, 24);

    // Animated starlight energy pulse traveling along arc
    const t = (this.elapsed * (0.45 + weight * 0.5)) % 1;
    const pt = curve.getPoint(t);
    this.arcGfx.fillStyle(0xffffff, 0.92);
    this.arcGfx.fillCircle(pt.x, pt.y, 3 + weight * 2.5);

    const midPt = curve.getPoint(0.5);
    return { x: midPt.x, y: midPt.y };
  }

  private updateParticles(dt: number): void {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.r += (ring.maxR - ring.r) * Math.min(1, dt * 6.5) + dt * 32;
      ring.alpha -= dt * 1.45;
      if (ring.alpha <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      this.fxGfx.lineStyle(3, ring.color, ring.alpha);
      this.fxGfx.strokeCircle(ring.x, ring.y, ring.r);
    }

    for (let i = this.stars.length - 1; i >= 0; i--) {
      const s = this.stars[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.stars.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.95;
      s.vy *= 0.95;
      const alpha = 1 - s.life / s.maxLife;
      this.fxGfx.fillStyle(s.color, alpha);
      this.fxGfx.fillCircle(s.x, s.y, s.size * alpha);
    }
  }
}
