import type { StudioSound } from '../sound';
import type { StageContext, StageController } from '../types';

interface LetterFreq {
  char: string;
  freq: number;
  color: string;
}

interface HuffmanFileSpec {
  id: string;
  filename: string;
  subtitle: string;
  timed: boolean;
  scrambleRate: number; // corruption % per second
  letters: LetterFreq[];
}

interface TreeNode {
  id: number;
  label: string;
  freq: number;
  color: string;
  isLeaf: boolean;
  left?: TreeNode;
  right?: TreeNode;
  code: string;
  // Visual layout coordinates (CSS pixels on canvas)
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  radius: number;
  shakeTimer: number;
  popScale: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const HUFFMAN_FILES: HuffmanFileSpec[] = [
  {
    id: 'notes',
    filename: 'NOTES.TXT',
    subtitle: 'Tutorial File • 4 Letters • Calm Mode',
    timed: false,
    scrambleRate: 0,
    letters: [
      { char: 'E', freq: 40, color: '#10B981' },
      { char: 'T', freq: 25, color: '#06B6D4' },
      { char: 'A', freq: 20, color: '#6366F1' },
      { char: 'Z', freq: 15, color: '#F59E0B' },
    ],
  },
  {
    id: 'chat',
    filename: 'CHAT_LOG.TXT',
    subtitle: 'Live Stream • 5 Letters • Panic Scramble!',
    timed: true,
    scrambleRate: 4.2,
    letters: [
      { char: 'E', freq: 34, color: '#10B981' },
      { char: 'A', freq: 24, color: '#06B6D4' },
      { char: 'R', freq: 18, color: '#6366F1' },
      { char: 'S', freq: 14, color: '#F59E0B' },
      { char: 'Q', freq: 10, color: '#EC4899' },
    ],
  },
  {
    id: 'archive',
    filename: 'ARCHIVE.ZIP',
    subtitle: 'Final Pack • 6 Letters • High-Speed Scramble!',
    timed: true,
    scrambleRate: 5.0,
    letters: [
      { char: 'E', freq: 30, color: '#10B981' },
      { char: 'T', freq: 22, color: '#06B6D4' },
      { char: 'N', freq: 16, color: '#6366F1' },
      { char: 'O', freq: 13, color: '#F59E0B' },
      { char: 'L', freq: 11, color: '#EC4899' },
      { char: 'X', freq: 8, color: '#F43F5E' },
    ],
  },
];

export class HuffmanStage implements StageController {
  private ctx: StageContext;
  private sound: StudioSound;
  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private c2d: CanvasRenderingContext2D | null = null;

  private fileIndex = 0;
  private nextNodeId = 1;
  private roots: TreeNode[] = [];
  private leaves: TreeNode[] = [];
  private selectedNodeId: number | null = null;
  private dragNodeId: number | null = null;
  private dragPointer = { x: 0, y: 0, active: false };
  private hoverNodeId: number | null = null;

  private corruption = 0; // 0..100
  private corruptedBlocks: string[] = [];
  private warningCooldown = 0;
  private mergeCount = 0;
  private fileCompleteTimer = 0;
  private crashed = false;
  private pausedForConcept = false;
  private time = 0;

  private particles: Particle[] = [];
  private floatTexts: FloatText[] = [];

  // DOM refs
  private fileLabelEl: HTMLElement | null = null;
  private scrambleBarEl: HTMLElement | null = null;
  private scrambleFillEl: HTMLElement | null = null;
  private scrambleTextEl: HTMLElement | null = null;
  private scrambleBlocksEl: HTMLElement | null = null;
  private tableBodyEl: HTMLElement | null = null;
  private savingsEl: HTMLElement | null = null;
  private mergeHintEl: HTMLElement | null = null;

  private boundPointerDown = (e: PointerEvent) => this.onPointerDown(e);
  private boundPointerMove = (e: PointerEvent) => this.onPointerMove(e);
  private boundPointerUp = (e: PointerEvent) => this.onPointerUp(e);

  constructor(ctx: StageContext, sound: StudioSound) {
    this.ctx = ctx;
    this.sound = sound;
  }

  public mount(container: HTMLElement): void {
    this.container = container;
    this.fileIndex = 0;
    this.crashed = false;
    this.particles = [];
    this.floatTexts = [];

    container.innerHTML = `
      <div class="stage-grid huffman-layout">
        <div class="workbench-panel">
          <div class="panel-header">
            <div>
              <div class="panel-kicker">STAGE 1 • LOSSLESS TEXT (ZIP)</div>
              <div class="panel-title" id="huff-file-title">NOTES.TXT</div>
            </div>
            <div class="panel-badge" id="huff-hint-pill">Merge 2 smallest nodes</div>
          </div>

          <div class="scramble-strip" id="huff-scramble-strip" style="display:none;">
            <div class="scramble-top">
              <span class="scramble-label">CORRUPTED BLOCK BUFFER</span>
              <span class="scramble-pct" id="huff-scramble-pct">0%</span>
            </div>
            <div class="scramble-track">
              <div class="scramble-fill" id="huff-scramble-fill"></div>
            </div>
            <div class="scramble-blocks" id="huff-scramble-blocks"></div>
          </div>

          <div class="canvas-wrap">
            <canvas id="huff-canvas" class="workbench-canvas"></canvas>
          </div>
        </div>

        <aside class="inspector-panel">
          <div class="inspector-title">LIVE BIT-CODE TABLE</div>
          <div class="inspector-sub">Shorter codes for frequent letters = smaller files!</div>
          <div class="code-table" id="huff-code-table"></div>
          <div class="savings-box" id="huff-savings-box"></div>
        </aside>
      </div>
    `;

    this.canvas = container.querySelector('#huff-canvas');
    this.c2d = this.canvas ? this.canvas.getContext('2d') : null;
    this.fileLabelEl = container.querySelector('#huff-file-title');
    this.scrambleBarEl = container.querySelector('#huff-scramble-strip');
    this.scrambleFillEl = container.querySelector('#huff-scramble-fill');
    this.scrambleTextEl = container.querySelector('#huff-scramble-pct');
    this.scrambleBlocksEl = container.querySelector('#huff-scramble-blocks');
    this.tableBodyEl = container.querySelector('#huff-code-table');
    this.savingsEl = container.querySelector('#huff-savings-box');
    this.mergeHintEl = container.querySelector('#huff-hint-pill');

    if (this.canvas) {
      this.canvas.addEventListener('pointerdown', this.boundPointerDown);
      window.addEventListener('pointermove', this.boundPointerMove);
      window.addEventListener('pointerup', this.boundPointerUp);
    }

    this.resize();
    this.loadFile(0);

    this.pausedForConcept = true;
    this.ctx.showConcept('huffman', () => {
      this.pausedForConcept = false;
      this.updateTutorialText();
    });
  }

  public unmount(): void {
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    }
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    this.ctx.setTutorialBanner(null);
    this.container = null;
    this.canvas = null;
    this.c2d = null;
  }

  private loadFile(index: number): void {
    this.fileIndex = index;
    const spec = HUFFMAN_FILES[index];
    this.nextNodeId = 1;
    this.roots = [];
    this.leaves = [];
    this.selectedNodeId = null;
    this.dragNodeId = null;
    this.dragPointer.active = false;
    this.corruption = 0;
    this.corruptedBlocks = [];
    this.mergeCount = 0;
    this.fileCompleteTimer = 0;
    this.crashed = false;

    for (const item of spec.letters) {
      const node: TreeNode = {
        id: this.nextNodeId++,
        label: item.char,
        freq: item.freq,
        color: item.color,
        isLeaf: true,
        code: '',
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        radius: 30,
        shakeTimer: 0,
        popScale: 1.25,
      };
      this.roots.push(node);
      this.leaves.push(node);
    }

    if (this.fileLabelEl) {
      this.fileLabelEl.textContent = `${spec.filename} — ${spec.subtitle}`;
    }
    if (this.scrambleBarEl) {
      this.scrambleBarEl.style.display = spec.timed ? 'block' : 'none';
    }

    this.computeLayout(true);
    this.updateCodeTable();
    this.updateScrambleUi();
    this.updateTutorialText();

    const basePct = Math.round((index / HUFFMAN_FILES.length) * 100);
    this.ctx.setDownloadProgress(basePct, `Stage 1: File ${index + 1}/${HUFFMAN_FILES.length}`);

    if (index === 1) {
      this.pausedForConcept = true;
      this.ctx.showConcept('scramble', () => {
        this.pausedForConcept = false;
      });
    }
  }

  private updateTutorialText(): void {
    const spec = HUFFMAN_FILES[this.fileIndex];
    if (!spec) return;
    if (this.roots.length <= 1) {
      this.ctx.setTutorialBanner(null);
      return;
    }
    if (this.fileIndex === 0) {
      const pair = this.getLowestTwoRoots();
      if (pair) {
        const [a, b] = pair;
        const isCoarse = window.matchMedia('(pointer: coarse)').matches;
        const verb = isCoarse ? 'Tap or drag' : 'Click or drag';
        this.ctx.setTutorialBanner(
          `Tutorial Step ${this.mergeCount + 1}/3: ${verb} the two lowest-frequency nodes (${a.label} ${a.freq}% + ${b.label} ${b.freq}%) to merge them!`,
        );
      }
    } else {
      this.ctx.setTutorialBanner(null);
    }
  }

  private getLowestTwoRoots(): [TreeNode, TreeNode] | null {
    if (this.roots.length < 2) return null;
    const sorted = [...this.roots].sort((a, b) => a.freq - b.freq || a.id - b.id);
    return [sorted[0], sorted[1]];
  }

  private isValidLowestPair(a: TreeNode, b: TreeNode): boolean {
    if (this.roots.length < 2) return false;
    const sorted = [...this.roots].sort((x, y) => x.freq - y.freq);
    const secondMinFreq = sorted[1].freq;
    // Allow tie-breaking when frequencies are equal
    const sumMin = sorted[0].freq + sorted[1].freq;
    return a.freq <= secondMinFreq && b.freq <= secondMinFreq && a.freq + b.freq === sumMin;
  }

  private assignCodes(node: TreeNode, prefix: string): void {
    node.code = prefix;
    if (node.left) this.assignCodes(node.left, prefix + '0');
    if (node.right) this.assignCodes(node.right, prefix + '1');
  }

  private getSubtreeLeavesCount(node: TreeNode): number {
    if (node.isLeaf) return 1;
    return (
      (node.left ? this.getSubtreeLeavesCount(node.left) : 0) +
      (node.right ? this.getSubtreeLeavesCount(node.right) : 0)
    );
  }

  private getSubtreeHeight(node: TreeNode): number {
    if (node.isLeaf) return 1;
    return (
      1 +
      Math.max(
        node.left ? this.getSubtreeHeight(node.left) : 0,
        node.right ? this.getSubtreeHeight(node.right) : 0,
      )
    );
  }

  private computeLayout(snap = false): void {
    if (!this.canvas) return;
    const w = this.canvas.clientWidth || 600;
    const h = this.canvas.clientHeight || 360;

    // Sort roots so merged subtrees sit cleanly side-by-side
    const totalLeaves = this.roots.reduce((acc, r) => acc + this.getSubtreeLeavesCount(r), 0);
    const maxDepth = Math.max(1, ...this.roots.map((r) => this.getSubtreeHeight(r)));

    const padX = Math.max(36, Math.min(64, w * 0.08));
    const usableW = Math.max(180, w - padX * 2);
    const topY = Math.max(46, Math.min(64, h * 0.14));
    const bottomY = h - Math.max(44, Math.min(58, h * 0.14));
    const levelGap = maxDepth > 1 ? Math.min(82, (bottomY - topY) / (maxDepth - 1)) : 0;

    const nodeRadius = Math.max(22, Math.min(31, usableW / (totalLeaves * 2.7)));

    let leafCursor = 0;
    const placeSubtree = (node: TreeNode, depth: number, rootMaxDepth: number): number => {
      node.radius = nodeRadius;
      // Place unmerged single leaves along the bottom row; merged trees grow upward from bottom
      const yOffsetFromBottom = (rootMaxDepth - 1 - depth) * levelGap;
      const y = bottomY - yOffsetFromBottom;

      if (node.isLeaf) {
        const x = padX + ((leafCursor + 0.5) / Math.max(1, totalLeaves)) * usableW;
        leafCursor++;
        node.targetX = x;
        node.targetY = y;
        if (snap) {
          node.x = x;
          node.y = y;
        }
        return x;
      }

      const lx = node.left ? placeSubtree(node.left, depth + 1, rootMaxDepth) : padX;
      const rx = node.right ? placeSubtree(node.right, depth + 1, rootMaxDepth) : w - padX;
      const x = (lx + rx) * 0.5;
      node.targetX = x;
      node.targetY = y;
      if (snap) {
        node.x = x;
        node.y = y;
      }
      return x;
    };

    for (const root of this.roots) {
      const hSub = this.getSubtreeHeight(root);
      placeSubtree(root, 0, hSub);
    }
  }

  private tryMerge(nodeA: TreeNode, nodeB: TreeNode): void {
    if (nodeA.id === nodeB.id) return;
    if (!this.isValidLowestPair(nodeA, nodeB)) {
      nodeA.shakeTimer = 0.4;
      nodeB.shakeTimer = 0.4;
      this.sound.playError();
      const pair = this.getLowestTwoRoots();
      const hint = pair
        ? `Pick the two smallest percentages first (${pair[0].label} ${pair[0].freq}% & ${pair[1].label} ${pair[1].freq}%)!`
        : 'Pick the two lowest-frequency nodes first!';
      this.ctx.showToast(hint, 'warn');
      if (HUFFMAN_FILES[this.fileIndex].timed) {
        this.corruption = Math.min(100, this.corruption + 6);
      }
      this.selectedNodeId = null;
      return;
    }

    // Put smaller frequency on left (0), larger on right (1)
    const [left, right] = nodeA.freq <= nodeB.freq ? [nodeA, nodeB] : [nodeB, nodeA];
    const parent: TreeNode = {
      id: this.nextNodeId++,
      label: `${left.label}+${right.label}`,
      freq: left.freq + right.freq,
      color: '#38BDF8',
      isLeaf: false,
      left,
      right,
      code: '',
      x: (left.x + right.x) * 0.5,
      y: Math.min(left.y, right.y) - 42,
      targetX: (left.x + right.x) * 0.5,
      targetY: Math.min(left.y, right.y) - 42,
      radius: left.radius,
      shakeTimer: 0,
      popScale: 1.35,
    };

    this.roots = this.roots.filter((r) => r.id !== left.id && r.id !== right.id);
    this.roots.push(parent);
    this.selectedNodeId = null;
    this.mergeCount++;

    // Clear corrupted blocks on successful merge!
    if (this.corruption > 0) {
      this.corruption = Math.max(0, this.corruption - 26);
      this.corruptedBlocks.splice(0, 2);
    }

    // Recompute bit codes on all current roots
    for (const r of this.roots) {
      this.assignCodes(r, '');
    }

    this.computeLayout(false);
    this.updateCodeTable();
    this.updateScrambleUi();
    this.updateTutorialText();

    this.sound.playMerge(this.mergeCount);
    this.spawnBurst(parent.targetX, parent.targetY, '#10B981');
    this.floatTexts.push({
      x: parent.targetX,
      y: parent.targetY - 20,
      text: `Merged ${parent.freq}%!`,
      color: '#34D399',
      life: 1.0,
    });
    this.ctx.addScore(120, parent.freq * 2);

    // Check if tree is complete (1 root left)
    if (this.roots.length === 1) {
      this.onFileComplete();
    }
  }

  private onFileComplete(): void {
    const spec = HUFFMAN_FILES[this.fileIndex];
    const stats = this.computeCompressionStats();
    this.ctx.addScore(350, Math.round(stats.savedPct * 12));
    this.sound.playProgressFill();

    const pct = Math.round(((this.fileIndex + 1) / HUFFMAN_FILES.length) * 100);
    this.ctx.setDownloadProgress(pct, `Packed ${spec.filename} (${stats.savedPct}% smaller!)`);
    this.ctx.showToast(
      `${spec.filename} packed! Saved ${stats.savedPct}% bits (${stats.avgBits.toFixed(2)} bits/char).`,
      'success',
    );
    this.fileCompleteTimer = 1.45;
  }

  private computeCompressionStats(): { fixedBits: number; avgBits: number; savedPct: number } {
    const n = this.leaves.length;
    const fixedBits = Math.max(2, Math.ceil(Math.log2(n)));
    let totalFreq = 0;
    let weightedBits = 0;
    for (const leaf of this.leaves) {
      totalFreq += leaf.freq;
      const len = leaf.code.length > 0 ? leaf.code.length : fixedBits;
      weightedBits += leaf.freq * len;
    }
    const avgBits = totalFreq > 0 ? weightedBits / totalFreq : fixedBits;
    const savedPct = Math.max(0, Math.round(((fixedBits - avgBits) / fixedBits) * 100));
    return { fixedBits, avgBits, savedPct };
  }

  private updateCodeTable(): void {
    if (!this.tableBodyEl || !this.savingsEl) return;
    const sorted = [...this.leaves].sort((a, b) => b.freq - a.freq);
    this.tableBodyEl.innerHTML = sorted
      .map((leaf) => {
        const codeText = leaf.code || '—';
        return `
          <div class="code-row">
            <span class="code-char" style="border-color:${leaf.color};color:${leaf.color}">${leaf.label}</span>
            <div class="code-bar-wrap">
              <div class="code-bar-meta">
                <span>${leaf.freq}%</span>
                <span class="code-bits">${codeText}</span>
              </div>
              <div class="code-bar-track">
                <div class="code-bar-fill" style="width:${Math.min(100, leaf.freq * 2.2)}%;background:${leaf.color}"></div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const stats = this.computeCompressionStats();
    this.savingsEl.innerHTML = `
      <div class="stat-pair">
        <span>Fixed-Width</span>
        <strong>${stats.fixedBits.toFixed(2)} bits/char</strong>
      </div>
      <div class="stat-pair">
        <span>Huffman Tree</span>
        <strong class="accent-green">${stats.avgBits.toFixed(2)} bits/char</strong>
      </div>
      <div class="stat-pair highlight">
        <span>Space Saved</span>
        <strong class="accent-green">${stats.savedPct}%</strong>
      </div>
    `;

    if (this.mergeHintEl) {
      if (this.roots.length === 1) {
        this.mergeHintEl.textContent = 'Tree Complete!';
      } else {
        this.mergeHintEl.textContent = `${this.roots.length} nodes left — merge 2 smallest`;
      }
    }
  }

  private updateScrambleUi(): void {
    const spec = HUFFMAN_FILES[this.fileIndex];
    if (!spec?.timed || !this.scrambleFillEl || !this.scrambleTextEl || !this.scrambleBlocksEl) return;
    const pct = Math.min(100, Math.round(this.corruption));
    this.scrambleFillEl.style.width = `${pct}%`;
    this.scrambleFillEl.style.background =
      pct > 75 ? '#F43F5E' : pct > 45 ? '#F59E0B' : '#06B6D4';
    this.scrambleTextEl.textContent = `${pct}%`;

    const targetBlocks = Math.floor(pct / 12);
    while (this.corruptedBlocks.length < targetBlocks) {
      const hex = ['0xBAD', '0xERR', '0xFF?', '0x9A!', '0xCOR'][this.corruptedBlocks.length % 5];
      this.corruptedBlocks.push(hex);
    }
    while (this.corruptedBlocks.length > targetBlocks) {
      this.corruptedBlocks.pop();
    }
    this.scrambleBlocksEl.innerHTML =
      this.corruptedBlocks.length > 0
        ? this.corruptedBlocks.map((b) => `<span class="corrupt-chip">${b}</span>`).join('')
        : '<span class="corrupt-clean">Buffer clean — stream nominal</span>';
  }

  private spawnBurst(x: number, y: number, color: string): void {
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.25;
      const speed = 55 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        life: 0.55,
        maxLife: 0.55,
        size: 3 + Math.random() * 3,
      });
    }
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    if (!this.canvas) return { x: 0, y: 0 };
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private hitTestRoot(x: number, y: number): TreeNode | null {
    for (let i = this.roots.length - 1; i >= 0; i--) {
      const r = this.roots[i];
      const dx = x - r.x;
      const dy = y - r.y;
      const hitR = r.radius + 10; // generous touch target
      if (dx * dx + dy * dy <= hitR * hitR) return r;
    }
    return null;
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.crashed || this.fileCompleteTimer > 0 || this.pausedForConcept) return;
    const pt = this.getCanvasPoint(e);
    const hit = this.hitTestRoot(pt.x, pt.y);
    if (!hit) {
      this.selectedNodeId = null;
      return;
    }

    this.sound.playSelect();
    if (this.selectedNodeId !== null && this.selectedNodeId !== hit.id) {
      const prev = this.roots.find((r) => r.id === this.selectedNodeId);
      if (prev) {
        this.tryMerge(prev, hit);
        return;
      }
    }

    this.selectedNodeId = hit.id;
    this.dragNodeId = hit.id;
    this.dragPointer = { x: pt.x, y: pt.y, active: true };
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.canvas) return;
    const pt = this.getCanvasPoint(e);
    const hit = this.hitTestRoot(pt.x, pt.y);
    this.hoverNodeId = hit ? hit.id : null;
    this.canvas.style.cursor = hit ? 'pointer' : 'default';

    if (this.dragPointer.active) {
      this.dragPointer.x = pt.x;
      this.dragPointer.y = pt.y;
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (!this.dragPointer.active || this.dragNodeId === null) return;
    const pt = this.getCanvasPoint(e);
    const source = this.roots.find((r) => r.id === this.dragNodeId);
    const target = this.hitTestRoot(pt.x, pt.y);

    this.dragPointer.active = false;
    this.dragNodeId = null;

    if (source && target && source.id !== target.id) {
      this.tryMerge(source, target);
    }
  }

  public resize(): void {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, parent.clientWidth);
    const h = Math.max(120, parent.clientHeight);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    if (this.c2d) {
      this.c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.computeLayout(false);
  }

  public update(dt: number): void {
    this.time += dt;

    if (this.fileCompleteTimer > 0) {
      this.fileCompleteTimer -= dt;
      if (this.fileCompleteTimer <= 0) {
        if (this.fileIndex + 1 < HUFFMAN_FILES.length) {
          this.loadFile(this.fileIndex + 1);
        } else {
          this.ctx.onStageComplete(1);
        }
      }
    }

    // Panic scramble progression on timed files
    const spec = HUFFMAN_FILES[this.fileIndex];
    if (spec?.timed && !this.crashed && !this.pausedForConcept && this.fileCompleteTimer <= 0 && this.roots.length > 1) {
      this.corruption += spec.scrambleRate * dt;
      this.warningCooldown = Math.max(0, this.warningCooldown - dt);
      if (this.corruption > 72 && this.warningCooldown <= 0) {
        this.sound.playWarning();
        this.warningCooldown = 1.6;
      }
      if (this.corruption >= 100) {
        this.corruption = 100;
        this.crashed = true;
        this.sound.playCrash();
        this.updateScrambleUi();
        this.ctx.onSystemCrash(
          `Too many unassigned letters piled up in ${spec.filename}'s buffer! Merge the two lowest-frequency nodes quickly to keep corrupted blocks cleared.`,
          () => this.loadFile(this.fileIndex),
        );
      } else {
        this.updateScrambleUi();
      }
    }

    // Animate node positions & springs
    const lerpNode = (n: TreeNode) => {
      n.x += (n.targetX - n.x) * Math.min(1, dt * 10);
      n.y += (n.targetY - n.y) * Math.min(1, dt * 10);
      if (n.shakeTimer > 0) n.shakeTimer = Math.max(0, n.shakeTimer - dt);
      if (n.popScale > 1) n.popScale = Math.max(1, n.popScale - dt * 2.2);
      if (n.left) lerpNode(n.left);
      if (n.right) lerpNode(n.right);
    };
    for (const r of this.roots) lerpNode(r);

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const f = this.floatTexts[i];
      f.y -= 32 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floatTexts.splice(i, 1);
    }

    this.render();
  }

  private render(): void {
    const g = this.c2d;
    const canvas = this.canvas;
    if (!g || !canvas) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    // Clean dark-slate blueprint grid background
    g.fillStyle = '#0F172A';
    g.fillRect(0, 0, w, h);

    g.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    g.lineWidth = 1;
    const gridStep = 28;
    for (let x = 0; x < w; x += gridStep) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y < h; y += gridStep) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // Highlight lowest two nodes during tutorial
    const tutorialPair = this.fileIndex === 0 ? this.getLowestTwoRoots() : null;
    const tutorialIds = new Set(tutorialPair ? [tutorialPair[0].id, tutorialPair[1].id] : []);

    // Draw edges first
    const drawEdges = (node: TreeNode) => {
      if (node.left) {
        this.drawEdge(g, node, node.left, '0', '#06B6D4');
        drawEdges(node.left);
      }
      if (node.right) {
        this.drawEdge(g, node, node.right, '1', '#10B981');
        drawEdges(node.right);
      }
    };
    for (const r of this.roots) drawEdges(r);

    // Draw drag connector line
    if (this.dragPointer.active && this.dragNodeId !== null) {
      const src = this.roots.find((r) => r.id === this.dragNodeId);
      if (src) {
        g.save();
        g.strokeStyle = '#38BDF8';
        g.lineWidth = 3;
        g.setLineDash([6, 6]);
        g.beginPath();
        g.moveTo(src.x, src.y);
        g.lineTo(this.dragPointer.x, this.dragPointer.y);
        g.stroke();
        g.restore();
      }
    }

    // Draw nodes
    const rootSet = new Set(this.roots.map((r) => r.id));
    const drawNodes = (node: TreeNode) => {
      if (node.left) drawNodes(node.left);
      if (node.right) drawNodes(node.right);

      const isRoot = rootSet.has(node.id);
      const isSelected = this.selectedNodeId === node.id;
      const isHover = this.hoverNodeId === node.id && isRoot;
      const isTutorialTarget = tutorialIds.has(node.id) && isRoot && this.roots.length > 1;

      const shakeX = node.shakeTimer > 0 ? Math.sin(node.shakeTimer * 45) * 6 : 0;
      const nx = node.x + shakeX;
      const ny = node.y;
      const r = node.radius * node.popScale;

      // Pulsing ring for tutorial targets or selected node
      if (isTutorialTarget || isSelected) {
        const pulse = 1 + Math.sin(this.time * 5.5) * 0.1;
        g.beginPath();
        g.arc(nx, ny, (r + 7) * pulse, 0, Math.PI * 2);
        g.strokeStyle = isSelected ? '#38BDF8' : '#10B981';
        g.lineWidth = 3;
        g.stroke();
      }

      // Node fill
      g.beginPath();
      g.arc(nx, ny, r, 0, Math.PI * 2);
      g.fillStyle = node.isLeaf ? '#1E293B' : '#0E2439';
      g.fill();
      g.lineWidth = isSelected || isHover ? 3.5 : 2.5;
      g.strokeStyle = isSelected ? '#38BDF8' : node.color;
      g.stroke();

      // Primary label
      g.fillStyle = '#F8FAFC';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (node.isLeaf) {
        g.font = `700 ${Math.round(r * 0.62)}px "Chakra Petch", sans-serif`;
        g.fillText(node.label, nx, ny - r * 0.22);
        g.font = `700 ${Math.round(r * 0.42)}px "Space Mono", monospace`;
        g.fillStyle = node.color;
        g.fillText(`${node.freq}%`, nx, ny + r * 0.34);
      } else {
        g.font = `700 ${Math.round(r * 0.54)}px "Space Mono", monospace`;
        g.fillStyle = '#38BDF8';
        g.fillText(`${node.freq}%`, nx, ny);
      }
    };

    for (const r of this.roots) drawNodes(r);

    // Particles
    for (const p of this.particles) {
      g.globalAlpha = Math.max(0, p.life / p.maxLife);
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // Floating feedback text
    for (const f of this.floatTexts) {
      g.globalAlpha = Math.max(0, f.life);
      g.font = '700 15px "Chakra Petch", sans-serif';
      g.fillStyle = f.color;
      g.textAlign = 'center';
      g.fillText(f.text, f.x, f.y);
    }
    g.globalAlpha = 1;
  }

  private drawEdge(
    g: CanvasRenderingContext2D,
    parent: TreeNode,
    child: TreeNode,
    bit: '0' | '1',
    color: string,
  ): void {
    g.beginPath();
    g.moveTo(parent.x, parent.y);
    g.lineTo(child.x, child.y);
    g.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    g.lineWidth = 2.5;
    g.stroke();

    const mx = (parent.x + child.x) * 0.5;
    const my = (parent.y + child.y) * 0.5;
    g.beginPath();
    g.arc(mx, my, 11, 0, Math.PI * 2);
    g.fillStyle = '#0F172A';
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.stroke();

    g.fillStyle = color;
    g.font = '700 12px "Space Mono", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(bit, mx, my + 0.5);
  }

  public getStatusSummary(): Record<string, unknown> {
    return {
      file: HUFFMAN_FILES[this.fileIndex]?.filename,
      fileIndex: this.fileIndex,
      activeRoots: this.roots.length,
      corruption: Math.round(this.corruption),
      crashed: this.crashed,
    };
  }
}
