import { GLOSSARY_CARDS, SHIFTS } from '../config/shifts';
import { SaveProgress, ShiftConfig } from '../types';

export interface OverlayCallbacks {
  onStartShift: (shiftId: number) => void;
  onResume: () => void;
  onRetry: () => void;
  onNextShift: () => void;
  onShowTitle: () => void;
  onClickSfx: () => void;
}

export class OverlayUI {
  private root: HTMLElement;
  private callbacks: OverlayCallbacks;
  private selectedShiftId = 1;
  private progress: SaveProgress = { unlockedShift: 1, bestScore: 0, completedShifts: [] };

  constructor(root: HTMLElement, callbacks: OverlayCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
  }

  public setProgress(progress: SaveProgress): void {
    this.progress = progress;
  }

  public hideAll(): void {
    this.root.innerHTML = '';
  }

  public showTitle(selectedShiftId?: number): void {
    if (selectedShiftId) this.selectedShiftId = selectedShiftId;
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const controlHint = isCoarse
      ? 'Tap process lanes to switch CPU slices • Tap glowing IDLE RAM to swap • Tap grinding red gears to break deadlocks'
      : 'Click lanes (or keys 1–4 / ↑↓) to switch CPU • Click IDLE RAM (or S) to swap • Click red gears (or B) to break deadlocks';

    const shiftCardsHtml = SHIFTS.map((s) => {
      const done = this.progress.completedShifts.includes(s.id);
      const selected = s.id === this.selectedShiftId;
      const badge = done ? '✓ Cleared' : s.tag;
      return `
        <button type="button" class="shift-btn ${selected ? 'selected' : ''}" data-shift-id="${s.id}">
          <div class="shift-btn-head">
            <span>${s.code}: ${s.title}</span>
            <span class="shift-tag">${badge}</span>
          </div>
          <div class="shift-desc">${s.description}</div>
        </button>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="modal-backdrop" id="title-modal">
        <div class="desk-card" role="dialog" aria-label="Kernel Clockwork Title Screen">
          <div class="badge-pill">OS Kernel Simulation • K–12 Computer Science</div>
          <h1 class="title-heading">KERNEL CLOCKWORK</h1>
          <p class="title-sub">
            Step into the Operating System scheduler’s seat! Slice milliseconds across apps with one CPU core, pack idle memory pages to disk in tiny suitcases, and untangle circular deadlocks.
          </p>
          <div class="shift-grid" id="shift-grid">
            ${shiftCardsHtml}
          </div>
          <div class="fact-box">${controlHint}</div>
          <div class="cta-row">
            <button type="button" class="btn-primary" id="btn-start-shift">Start ${this.getSelectedShift().code}</button>
            <button type="button" class="btn-secondary" id="btn-glossary-title">OS Field Guide</button>
          </div>
        </div>
      </div>
    `;

    const grid = this.root.querySelector('#shift-grid');
    grid?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-shift-id]');
      if (!btn) return;
      const id = Number(btn.dataset.shiftId);
      if (!Number.isFinite(id)) return;
      this.callbacks.onClickSfx();
      this.selectedShiftId = id;
      this.showTitle(id);
    });

    this.root.querySelector('#btn-start-shift')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onStartShift(this.selectedShiftId);
    });

    this.root.querySelector('#btn-glossary-title')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.showGlossary(true);
    });
  }

  public showPause(): void {
    const cards = GLOSSARY_CARDS.map(
      (c) => `
        <div class="glossary-item">
          <h4>${c.term}</h4>
          <p>${c.plain}</p>
        </div>
      `
    ).join('');

    this.root.innerHTML = `
      <div class="modal-backdrop" id="pause-modal">
        <div class="desk-card" role="dialog" aria-label="Paused and OS Glossary">
          <div class="badge-pill">System Paused • OS Field Guide</div>
          <h2 class="title-heading" style="font-size: clamp(24px, 4vw, 34px);">Kernel Reference Desk</h2>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${cards}
          </div>
          <div class="cta-row">
            <button type="button" class="btn-primary" id="btn-resume">Resume Shift</button>
            <button type="button" class="btn-secondary" id="btn-retry-pause">Restart Shift</button>
            <button type="button" class="btn-secondary" id="btn-menu-pause">All Shifts</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-resume')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onResume();
    });
    this.root.querySelector('#btn-retry-pause')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onRetry();
    });
    this.root.querySelector('#btn-menu-pause')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onShowTitle();
    });
  }

  public showGlossary(returnToTitle: boolean): void {
    const cards = GLOSSARY_CARDS.map(
      (c) => `
        <div class="glossary-item">
          <h4>${c.term}</h4>
          <p>${c.plain}</p>
        </div>
      `
    ).join('');

    this.root.innerHTML = `
      <div class="modal-backdrop" id="glossary-modal">
        <div class="desk-card" role="dialog" aria-label="OS Field Guide">
          <div class="badge-pill">Plain-English OS Field Guide</div>
          <h2 class="title-heading" style="font-size: clamp(24px, 4vw, 32px);">How Your Computer Multitasks</h2>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${cards}
          </div>
          <div class="cta-row">
            <button type="button" class="btn-primary" id="btn-glossary-back">Back</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-glossary-back')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      if (returnToTitle) {
        this.showTitle(this.selectedShiftId);
      } else {
        this.callbacks.onResume();
      }
    });
  }

  public showVictory(stats: {
    shift: ShiftConfig;
    score: number;
    bestScore: number;
    switches: number;
    swaps: number;
    deadlocksBroken: number;
    stability: number;
    hasNextShift: boolean;
  }): void {
    this.root.innerHTML = `
      <div class="modal-backdrop" id="victory-modal">
        <div class="desk-card win-accent" role="dialog" aria-label="Shift Complete">
          <div class="badge-pill win-pill">Shift Complete • Smooth Multitasking!</div>
          <h2 class="title-heading" style="font-size: clamp(26px, 4.2vw, 38px);">${stats.shift.code}: ${stats.shift.title}</h2>
          <div class="stats-grid">
            <div class="stat-box"><span class="stat-label">Score</span><span class="stat-val">${Math.round(stats.score)}</span></div>
            <div class="stat-box"><span class="stat-label">Stability</span><span class="stat-val">${Math.round(stats.stability)}%</span></div>
            <div class="stat-box"><span class="stat-label">CPU Switches</span><span class="stat-val">${stats.switches}</span></div>
            <div class="stat-box"><span class="stat-label">Pages Swapped</span><span class="stat-val">${stats.swaps}</span></div>
            ${stats.shift.enableDeadlocks ? `<div class="stat-box"><span class="stat-label">Deadlocks Broken</span><span class="stat-val">${stats.deadlocksBroken}</span></div>` : ''}
          </div>
          <div class="fact-box">
            <strong>Real-World OS Connection:</strong> ${stats.shift.realWorldFact}
          </div>
          <div class="cta-row">
            ${stats.hasNextShift ? `<button type="button" class="btn-primary" id="btn-next-shift">Next Shift →</button>` : `<button type="button" class="btn-primary" id="btn-retry-win">Play Again</button>`}
            <button type="button" class="btn-secondary" id="btn-menu-win">All Shifts</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-next-shift')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onNextShift();
    });
    this.root.querySelector('#btn-retry-win')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onRetry();
    });
    this.root.querySelector('#btn-menu-win')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onShowTitle();
    });
  }

  public showPanic(stats: {
    shift: ShiftConfig;
    reason: string;
    score: number;
    switches: number;
    swaps: number;
    deadlocksBroken: number;
  }): void {
    this.root.innerHTML = `
      <div class="modal-backdrop" id="panic-modal">
        <div class="desk-card panic-accent" role="dialog" aria-label="Kernel Panic System Freeze">
          <div class="badge-pill panic-pill">Kernel Panic • System Freeze</div>
          <h2 class="title-heading" style="font-size: clamp(26px, 4.2vw, 38px);">The Desktop Froze!</h2>
          <p class="title-sub" style="color:#ffd2d2;">${stats.reason}</p>
          <div class="stats-grid">
            <div class="stat-box"><span class="stat-label">Score</span><span class="stat-val">${Math.round(stats.score)}</span></div>
            <div class="stat-box"><span class="stat-label">CPU Switches</span><span class="stat-val">${stats.switches}</span></div>
            <div class="stat-box"><span class="stat-label">Pages Swapped</span><span class="stat-val">${stats.swaps}</span></div>
            ${stats.shift.enableDeadlocks ? `<div class="stat-box"><span class="stat-label">Deadlocks Broken</span><span class="stat-val">${stats.deadlocksBroken}</span></div>` : ''}
          </div>
          <div class="fact-box">
            <strong>Quick Tip:</strong> Keep Music &amp; Video Call slices rotating quickly, swap glowing IDLE RAM blocks into suitcases early, and tap grinding red gears right away!
          </div>
          <div class="cta-row">
            <button type="button" class="btn-primary" id="btn-retry-panic">Instant Retry</button>
            <button type="button" class="btn-secondary" id="btn-menu-panic">All Shifts</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-retry-panic')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onRetry();
    });
    this.root.querySelector('#btn-menu-panic')?.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onShowTitle();
    });
  }

  private getSelectedShift(): ShiftConfig {
    return SHIFTS.find((s) => s.id === this.selectedShiftId) ?? SHIFTS[0];
  }
}
