import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { VaultAudio } from './audio';
import { CONCEPTS, MISSIONS, TUTORIAL_STEPS } from './data/curriculum';
import { RamMatrixRenderer } from './renderer';
import type {
  Bit,
  ConceptDef,
  GameHandle,
  GameStateSnapshot,
  MissionDef,
  PlayPhase,
  RamCell,
  ScreenMode,
  SignalPacket
} from './types';
import { VaultUI } from './ui';

interface SavedProgress {
  bestScore: number;
  missionsCompleted: number;
}

class MatrixMemoryVaultGame {
  private canvas: HTMLCanvasElement;
  private renderer: RamMatrixRenderer;
  private ui: VaultUI;
  private audio: VaultAudio;

  private screen: ScreenMode = 'title';
  private phase: PlayPhase = 'tutorial';
  private paused = false;

  private cells: RamCell[][] = [];
  private selectedRow = 0;
  private selectedCol = 0;
  private dataIn: Bit = 0;
  private writeEnable = false;
  private dataBusOut: Bit | null = null;

  private score = 0;
  private bestScore = 0;
  private nanoseconds = 0;
  private operations = 0;
  private cleanOperations = 0;

  private tutorialStep = 0;
  private missionIndex = 0;
  private missionSeqIndex = 0;
  private missionReadVerified = false;
  private missionsCompleted = 0;
  private seenConcepts = new Set<string>();
  private modalQueue: ConceptDef[] = [];
  private modalOpen = false;

  private packets: SignalPacket[] = [];
  private nextPacketId = 1;
  private time = 0;
  private titleDemoTimer = 0;
  private busBanner = '';
  private busBannerTimer = 0;

  private lastTimestamp = 0;
  private rafId = 0;
  private gamepadCooldown = 0;

  public stateSnapshot: GameStateSnapshot;

  constructor() {
    this.canvas = document.getElementById('ram-canvas') as HTMLCanvasElement;
    this.renderer = new RamMatrixRenderer(this.canvas);
    this.audio = new VaultAudio();

    this.initCells();
    this.seedTitleDemoPattern();

    this.ui = new VaultUI({
      onStartVault: () => this.startGame(false),
      onStartFreeLab: () => this.startGame(true),
      onStepRow: (d) => this.stepAddress(d, 0),
      onStepCol: (d) => this.stepAddress(0, d),
      onSetDataIn: (b) => this.setDataIn(b),
      onToggleWriteEnable: () => this.setWriteEnable(!this.writeEnable),
      onPulse: () => this.pulse(),
      onSkipTutorial: () => this.skipTutorial(),
      onDismissModal: () => this.dismissModal(),
      onToggleMute: () => this.toggleMute()
    });

    this.stateSnapshot = this.buildSnapshot();
    this.bindEvents();
    this.registerWindowHandle();
    this.hydrateSave();

    this.renderer.resize();
    this.ui.updateMuteButton(this.audio.isMuted());

    // Wait for OFL fonts to be ready before first crisp canvas text pass
    document.fonts?.ready.then(() => {
      this.renderer.resize();
    });

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private initCells(): void {
    this.cells = [];
    for (let r = 0; r < 8; r++) {
      const row: RamCell[] = [];
      for (let c = 0; c < 8; c++) {
        row.push({
          row: r,
          col: c,
          bit: 0,
          flashTimer: 0,
          lastOp: 'none',
          orbitPhase: (r * 0.7 + c * 1.1) % (Math.PI * 2)
        });
      }
      this.cells.push(row);
    }
  }

  private seedTitleDemoPattern(): void {
    // Attractive glowing binary pattern ("RAM!" in ASCII) visible behind the Title Screen
    const rows: number[] = [0x52, 0x41, 0x4d, 0x21, 0x18, 0x3c, 0x24, 0x81];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        this.cells[r][c].bit = ((rows[r] >> (7 - c)) & 1) as Bit;
      }
    }
    this.selectedRow = 2;
    this.selectedCol = 3;
  }

  private clearAllCells(): void {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        this.cells[r][c].bit = 0;
        this.cells[r][c].flashTimer = 0;
        this.cells[r][c].lastOp = 'none';
      }
    }
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<SavedProgress>('mmv_progress_v1', {
        bestScore: 0,
        missionsCompleted: 0
      });
      this.bestScore = saved.bestScore || 0;
      this.missionsCompleted = saved.missionsCompleted || 0;
      this.syncSnapshot();
    } catch {
      // Fallback handled by platform kit
    }
  }

  private persistSave(): void {
    this.bestScore = Math.max(this.bestScore, this.score);
    saveState<SavedProgress>('mmv_progress_v1', {
      bestScore: this.bestScore,
      missionsCompleted: this.missionsCompleted
    }).catch(() => {});
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    // Canvas direct tap/click to aim Row & Column decoders
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.modalOpen || this.ui.isGlossaryOpen()) return;
      this.audio.initAndUnlock();
      const hit = this.renderer.hitTest(e.clientX, e.clientY);
      if (!hit) return;
      if (hit.type === 'cell') {
        this.setAddress(hit.row, hit.col);
      } else if (hit.type === 'row') {
        this.setAddress(hit.row, this.selectedCol);
      } else if (hit.type === 'col') {
        this.setAddress(this.selectedRow, hit.col);
      }
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.startGame(false);
        }
        return;
      }

      if (this.ui.isGlossaryOpen()) {
        if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') {
          this.ui.closeGlossary();
        }
        return;
      }

      if (this.modalOpen) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          this.dismissModal();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          this.stepAddress(-1, 0);
          break;
        case 'ArrowDown':
          e.preventDefault();
          this.stepAddress(1, 0);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          this.stepAddress(0, -1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          this.stepAddress(0, 1);
          break;
        case '0':
          this.setDataIn(0);
          break;
        case '1':
          this.setDataIn(1);
          break;
        case 'w':
        case 'W':
        case 'e':
        case 'E':
          this.setWriteEnable(!this.writeEnable);
          break;
        case ' ':
        case 'Enter':
          e.preventDefault();
          this.pulse();
          break;
        case 'm':
        case 'M':
          this.toggleMute();
          break;
        case 'g':
        case 'G':
          this.ui.openGlossary();
          break;
      }
    });
  }

  public startGame(freeLab = false): void {
    this.audio.initAndUnlock();
    this.screen = 'playing';
    this.clearAllCells();
    this.packets = [];
    this.score = 0;
    this.nanoseconds = 0;
    this.operations = 0;
    this.cleanOperations = 0;
    this.selectedRow = 0;
    this.selectedCol = 0;
    this.dataIn = 0;
    this.writeEnable = false;
    this.dataBusOut = null;
    this.modalQueue = [];
    this.modalOpen = false;
    this.ui.hideConceptModal();

    if (freeLab) {
      this.phase = 'freelab';
      this.tutorialStep = TUTORIAL_STEPS.length;
    } else {
      this.phase = 'tutorial';
      this.tutorialStep = 0;
    }

    this.ui.setScreen(false);
    // Resize after CSS grid switches from title-mode to playing layout
    this.renderer.resize();
    this.ui.updateDataBus(null, 'READY');
    this.refreshUI();
    this.audio.playStepComplete();
  }

  private skipTutorial(): void {
    this.audio.initAndUnlock();
    this.startMission(0);
    this.audio.playSelect();
  }

  private startMission(index: number): void {
    if (index >= MISSIONS.length) {
      this.phase = 'freelab';
      this.refreshUI();
      return;
    }
    this.phase = 'mission';
    this.missionIndex = index;
    this.missionSeqIndex = 0;
    this.missionReadVerified = false;
    const m = MISSIONS[index];

    if (m.seedCells) {
      for (const s of m.seedCells) {
        this.cells[s.row][s.col].bit = s.bit;
      }
    }

    if (m.conceptId && !this.seenConcepts.has(m.conceptId)) {
      this.seenConcepts.add(m.conceptId);
      const concept = CONCEPTS[m.conceptId];
      if (concept) this.enqueueModal(concept);
    }

    this.refreshUI();
  }

  private enqueueModal(def: ConceptDef): void {
    if (!this.modalOpen) {
      this.modalOpen = true;
      this.ui.showConceptModal(def);
      this.syncSnapshot();
    } else {
      this.modalQueue.push(def);
    }
  }

  public dismissModal(): void {
    if (!this.modalOpen) return;
    this.audio.playSelect();
    if (this.modalQueue.length > 0) {
      const next = this.modalQueue.shift()!;
      this.ui.showConceptModal(next);
    } else {
      this.modalOpen = false;
      this.ui.hideConceptModal();
    }
    this.syncSnapshot();
  }

  private toggleMute(): void {
    const muted = this.audio.toggleMute();
    this.ui.updateMuteButton(muted);
    this.syncSnapshot();
  }

  private stepAddress(dRow: number, dCol: number): void {
    const nr = (this.selectedRow + dRow + 8) % 8;
    const nc = (this.selectedCol + dCol + 8) % 8;
    this.setAddress(nr, nc);
  }

  public setAddress(row: number, col: number): void {
    const r = Math.max(0, Math.min(7, Math.floor(row)));
    const c = Math.max(0, Math.min(7, Math.floor(col)));
    if (r === this.selectedRow && c === this.selectedCol) return;
    this.audio.initAndUnlock();
    this.selectedRow = r;
    this.selectedCol = c;
    this.audio.playSelect();

    // Advance Tutorial Step 1 when player aims at R2, C3
    if (this.phase === 'tutorial' && this.tutorialStep === 0 && r === 2 && c === 3) {
      this.tutorialStep = 1;
      this.audio.playStepComplete();
    }

    this.refreshUI();
  }

  public setDataIn(bit: Bit): void {
    this.audio.initAndUnlock();
    this.dataIn = bit;
    this.audio.playBitToggle(bit);

    // Advance Tutorial Step 2 when player loads Data In = 1
    if (this.phase === 'tutorial' && this.tutorialStep === 1 && bit === 1) {
      this.tutorialStep = 2;
      this.audio.playStepComplete();
    }

    this.refreshUI();
  }

  public setWriteEnable(on: boolean): void {
    this.audio.initAndUnlock();
    this.writeEnable = on;
    this.audio.playWriteEnable(on);

    // Advance Tutorial Step 3 when player flips Write-Enable ON
    if (this.phase === 'tutorial' && this.tutorialStep === 2 && on) {
      this.tutorialStep = 3;
      this.audio.playStepComplete();
    }

    this.refreshUI();
  }

  public pulse(): { ok: boolean; op: 'read' | 'write' | 'overwrite'; bit: Bit } {
    this.audio.initAndUnlock();
    const cell = this.cells[this.selectedRow][this.selectedCol];
    const prevBit = cell.bit;
    let op: 'read' | 'write' | 'overwrite' = 'read';
    let resultBit: Bit = cell.bit;

    this.operations += 1;
    // Realistic static RAM access latency (12–16 ns)
    this.nanoseconds += this.writeEnable ? 15 : 12;

    // Spawn glowing decoder wire pulses converging on (row, col)
    const wireColor = this.writeEnable ? '#ff3b9a' : '#22f2ff';
    this.packets.push(
      { id: this.nextPacketId++, kind: 'row', row: this.selectedRow, col: this.selectedCol, progress: 0, color: wireColor, bit: this.dataIn },
      { id: this.nextPacketId++, kind: 'col', row: this.selectedRow, col: this.selectedCol, progress: 0, color: wireColor, bit: this.dataIn }
    );

    if (this.writeEnable) {
      // Clean write or clean overwrite (adjacent cells remain completely untouched)
      const isOverwrite = prevBit === 1 || (prevBit === 0 && this.dataIn === 0 && cell.lastOp !== 'none');
      op = isOverwrite ? 'overwrite' : 'write';
      cell.bit = this.dataIn;
      cell.lastOp = op;
      cell.flashTimer = 1.0; // Bright cyan neon pulse on success!
      resultBit = cell.bit;

      this.cleanOperations += 1;
      this.score += 10;
      const status = isOverwrite
        ? `OVERWROTE ${prevBit}→${cell.bit}`
        : `STORED ${cell.bit} AT R${cell.row}C${cell.col}`;
      this.busBanner = `LATCH R${cell.row},C${cell.col} ← ${cell.bit} (${isOverwrite ? 'CLEAN OVERWRITE' : 'BIT STORED'})`;
      this.busBannerTimer = 2.4;
      this.ui.updateDataBus(this.dataBusOut, status, false);
      this.audio.playWritePulse(isOverwrite);
      navigator.vibrate?.(12);
    } else {
      // Safe read retrieval: outputs stored bit onto the Data Bus without changing latch
      op = 'read';
      resultBit = cell.bit;
      cell.lastOp = 'read';
      cell.flashTimer = 1.0; // Bright cyan neon pulse on success!
      this.dataBusOut = resultBit;

      this.packets.push({
        id: this.nextPacketId++,
        kind: 'bus',
        row: this.selectedRow,
        col: this.selectedCol,
        progress: 0,
        color: '#22f2ff',
        bit: resultBit
      });

      this.cleanOperations += 1;
      this.score += 10;
      this.busBanner = `SAFE READ R${cell.row},C${cell.col} → DATA BUS = ${resultBit}`;
      this.busBannerTimer = 2.4;
      this.ui.updateDataBus(resultBit, `SAFE READ: ${resultBit}`, true);
      this.audio.playReadPulse(resultBit);
      navigator.vibrate?.(8);
    }

    this.evaluateProgress(op, this.selectedRow, this.selectedCol, resultBit);
    this.refreshUI();
    return { ok: true, op, bit: resultBit };
  }

  private evaluateProgress(op: 'read' | 'write' | 'overwrite', row: number, col: number, bit: Bit): void {
    // 1. Tutorial Progression
    if (this.phase === 'tutorial') {
      if (this.tutorialStep === 3 && this.writeEnable && row === 2 && col === 3 && bit === 1) {
        this.tutorialStep = 4;
        this.score += 40;
        this.audio.playStepComplete();
      } else if (this.tutorialStep === 4 && op === 'read' && row === 2 && col === 3 && bit === 1) {
        this.tutorialStep = 5;
        this.score += 100;
        this.audio.playMissionComplete();
        this.seenConcepts.add('latch');
        this.enqueueModal(CONCEPTS.latch);
        this.startMission(0);
      }
      return;
    }

    // 2. Mission Progression
    if (this.phase === 'mission') {
      const m = MISSIONS[this.missionIndex];
      if (!m) return;

      // Sequence-based mission (Mission 1: write -> overwrite -> read)
      if (m.sequence) {
        const expected = m.sequence[this.missionSeqIndex];
        if (expected && row === expected.row && col === expected.col && bit === expected.bit) {
          const opMatches =
            expected.op === 'read' ? op === 'read' : op === 'write' || op === 'overwrite';
          if (opMatches) {
            this.missionSeqIndex += 1;
            this.score += 50;
            if (this.missionSeqIndex >= m.sequence.length) {
              this.completeCurrentMission(m);
            } else {
              this.audio.playStepComplete();
            }
          }
        }
        return;
      }

      // 8-Bit Byte Row missions (Missions 2–5)
      if (m.targetRow !== undefined && m.targetBits) {
        const allMatch = m.targetBits.every((tb, c) => this.cells[m.targetRow!][c].bit === tb);
        if (allMatch && m.verifyRead) {
          if (
            op === 'read' &&
            row === m.verifyRead.row &&
            col === m.verifyRead.col &&
            bit === m.verifyRead.expectedBit
          ) {
            this.missionReadVerified = true;
            this.completeCurrentMission(m);
          }
        } else if (allMatch && !m.verifyRead) {
          this.completeCurrentMission(m);
        }
      }
    }
  }

  private completeCurrentMission(m: MissionDef): void {
    this.score += 150;
    this.missionsCompleted = Math.max(this.missionsCompleted, m.index + 1);
    this.persistSave();
    this.audio.playMissionComplete();

    this.enqueueModal({
      id: `complete_${m.id}`,
      kicker: `MISSION ${m.index + 1} COMPLETE`,
      title: m.completionTitle,
      body: m.completionBody,
      realWorld: m.completionRealWorld
    });

    this.startMission(m.index + 1);
  }

  private getCurrentTargetCells(): Array<{ row: number; col: number; expectedBit?: Bit }> {
    if (this.phase === 'tutorial') {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      return step?.targetCell ? [step.targetCell] : [];
    }
    if (this.phase === 'mission') {
      const m = MISSIONS[this.missionIndex];
      if (!m) return [];
      if (m.sequence) {
        const cur = m.sequence[this.missionSeqIndex];
        return cur ? [{ row: cur.row, col: cur.col, expectedBit: cur.bit }] : [];
      }
      if (m.targetRow !== undefined && m.targetBits) {
        const needed: Array<{ row: number; col: number; expectedBit?: Bit }> = [];
        for (let c = 0; c < 8; c++) {
          if (this.cells[m.targetRow][c].bit !== m.targetBits[c]) {
            needed.push({ row: m.targetRow, col: c, expectedBit: m.targetBits[c] });
          }
        }
        if (needed.length === 0 && m.verifyRead && !this.missionReadVerified) {
          return [{ row: m.verifyRead.row, col: m.verifyRead.col, expectedBit: m.verifyRead.expectedBit }];
        }
        return needed;
      }
    }
    return [];
  }

  private refreshUI(): void {
    const mission = this.phase === 'mission' ? MISSIONS[this.missionIndex] ?? null : null;
    this.ui.updateTelemetry(this.nanoseconds, this.operations, this.score, this.phase, this.missionIndex);
    this.ui.updateControls(this.selectedRow, this.selectedCol, this.dataIn, this.writeEnable);
    this.ui.updateTutorial(this.phase === 'tutorial', this.tutorialStep, this.writeEnable);
    this.ui.updateMissionPanel(this.phase, mission, this.missionSeqIndex, this.cells, this.missionReadVerified);
    this.syncSnapshot();
  }

  private buildSnapshot(): GameStateSnapshot {
    const accuracy = this.operations > 0 ? Math.round((this.cleanOperations / this.operations) * 100) : 100;
    return {
      screen: this.screen,
      phase: this.phase,
      score: this.score,
      lives: 3,
      player: { row: this.selectedRow, col: this.selectedCol },
      row: this.selectedRow,
      col: this.selectedCol,
      dataIn: this.dataIn,
      writeEnable: this.writeEnable,
      dataBusOut: this.dataBusOut,
      nanoseconds: this.nanoseconds,
      operations: this.operations,
      accuracy,
      tutorialStep: this.tutorialStep,
      missionIndex: this.missionIndex,
      missionsCompleted: this.missionsCompleted,
      modalOpen: this.modalOpen,
      muted: this.audio.isMuted()
    };
  }

  private syncSnapshot(): void {
    Object.assign(this.stateSnapshot, this.buildSnapshot());
  }

  private pollGamepad(dt: number): void {
    if (this.screen !== 'playing' || this.modalOpen) return;
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const axX = pad.axes[0] || 0;
    const axY = pad.axes[1] || 0;
    if (axY < -0.5 || pad.buttons[12]?.pressed) {
      this.stepAddress(-1, 0);
      this.gamepadCooldown = 0.18;
    } else if (axY > 0.5 || pad.buttons[13]?.pressed) {
      this.stepAddress(1, 0);
      this.gamepadCooldown = 0.18;
    } else if (axX < -0.5 || pad.buttons[14]?.pressed) {
      this.stepAddress(0, -1);
      this.gamepadCooldown = 0.18;
    } else if (axX > 0.5 || pad.buttons[15]?.pressed) {
      this.stepAddress(0, 1);
      this.gamepadCooldown = 0.18;
    } else if (pad.buttons[0]?.pressed) {
      this.pulse();
      this.gamepadCooldown = 0.24;
    } else if (pad.buttons[1]?.pressed) {
      this.setWriteEnable(!this.writeEnable);
      this.gamepadCooldown = 0.24;
    } else if (pad.buttons[2]?.pressed) {
      this.setDataIn(this.dataIn === 1 ? 0 : 1);
      this.gamepadCooldown = 0.24;
    }
  }

  public update(dt: number): void {
    if (this.paused) return;
    this.time += dt;

    // Gentle live demo sweep on Title Screen
    if (this.screen === 'title') {
      this.titleDemoTimer += dt;
      if (this.titleDemoTimer >= 1.15) {
        this.titleDemoTimer = 0;
        this.selectedCol = (this.selectedCol + 1) % 8;
        if (this.selectedCol === 0) {
          this.selectedRow = (this.selectedRow + 1) % 8;
        }
        this.cells[this.selectedRow][this.selectedCol].flashTimer = 0.75;
      }
    }

    // Decay cyan neon flash timers on cells
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = this.cells[r][c];
        if (cell.flashTimer > 0) {
          cell.flashTimer = Math.max(0, cell.flashTimer - dt * 2.1);
        }
      }
    }

    // Advance signal packets
    for (let i = this.packets.length - 1; i >= 0; i--) {
      this.packets[i].progress += dt * 4.4;
      if (this.packets[i].progress >= 1) {
        this.packets.splice(i, 1);
      }
    }

    if (this.busBannerTimer > 0) {
      this.busBannerTimer = Math.max(0, this.busBannerTimer - dt);
    }

    this.pollGamepad(dt);
  }

  private render(): void {
    const activeMission = this.phase === 'mission' ? MISSIONS[this.missionIndex] : null;
    this.renderer.render({
      cells: this.cells,
      selectedRow: this.selectedRow,
      selectedCol: this.selectedCol,
      writeEnable: this.writeEnable,
      dataIn: this.dataIn,
      dataBusOut: this.dataBusOut,
      packets: this.packets,
      time: this.time,
      isTitle: this.screen === 'title',
      targetCells: this.getCurrentTargetCells(),
      targetRow: activeMission?.targetRow ?? null,
      busBanner: this.busBanner,
      busBannerTimer: this.busBannerTimer
    });
  }

  private loop(ts: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTimestamp) / 1000));
    this.lastTimestamp = ts;
    this.update(dt);
    this.render();
    this.rafId = requestAnimationFrame((next) => this.loop(next));
  }

  public sim(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds * 60));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.update(dt);
    }
    this.render();
    this.syncSnapshot();
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.stateSnapshot,
      sim: (seconds: number) => this.sim(seconds),
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: (skipTutorial?: boolean) => this.startGame(Boolean(skipTutorial)),
      setAddress: (r: number, c: number) => this.setAddress(r, c),
      setDataIn: (bit: Bit) => this.setDataIn(bit),
      setWriteEnable: (on: boolean) => this.setWriteEnable(on),
      pulse: () => this.pulse(),
      dismissModal: () => this.dismissModal(),
      getCellBit: (r: number, c: number) => this.cells[r]?.[c]?.bit ?? 0
    };
    window.game = handle;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new MatrixMemoryVaultGame();
});
