import { CONCEPTS, TUTORIAL_STEPS } from './data/curriculum';
import type { Bit, ConceptDef, MissionDef, PlayPhase, RamCell } from './types';

export interface UICallbacks {
  onStartVault: () => void;
  onStartFreeLab: () => void;
  onStepRow: (delta: number) => void;
  onStepCol: (delta: number) => void;
  onSetDataIn: (bit: Bit) => void;
  onToggleWriteEnable: () => void;
  onPulse: () => void;
  onSkipTutorial: () => void;
  onDismissModal: () => void;
  onToggleMute: () => void;
}

export class VaultUI {
  private shell = document.getElementById('app')!;
  private topHud = document.getElementById('top-hud')!;
  private consolePanel = document.getElementById('console-panel')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private titleHint = document.getElementById('title-hint')!;
  private hudModeBadge = document.getElementById('hud-mode-badge')!;
  private statNs = document.getElementById('stat-ns')!;
  private statOps = document.getElementById('stat-ops')!;
  private statScore = document.getElementById('stat-score')!;

  private missionCard = document.getElementById('mission-card')!;
  private missionTag = document.getElementById('mission-tag')!;
  private missionProgress = document.getElementById('mission-progress')!;
  private missionTitle = document.getElementById('mission-title')!;
  private missionDesc = document.getElementById('mission-desc')!;
  private missionBytePreview = document.getElementById('mission-byte-preview')!;

  private readoutRow = document.getElementById('readout-row')!;
  private readoutCol = document.getElementById('readout-col')!;
  private btnBit0 = document.getElementById('btn-bit-0') as HTMLButtonElement;
  private btnBit1 = document.getElementById('btn-bit-1') as HTMLButtonElement;
  private btnWeToggle = document.getElementById('btn-we-toggle') as HTMLButtonElement;
  private weLabel = document.getElementById('we-label')!;
  private btnPulse = document.getElementById('btn-pulse') as HTMLButtonElement;
  private pulseSub = document.getElementById('pulse-sub')!;
  private busBit = document.getElementById('bus-bit')!;
  private busStatus = document.getElementById('bus-status')!;

  private ctrlDataIn = document.getElementById('ctrl-data-in')!;
  private ctrlWriteEnable = document.getElementById('ctrl-write-enable')!;
  private ctrlDataBus = document.getElementById('ctrl-data-bus')!;

  private wizardCard = document.getElementById('wizard-card')!;
  private wizardStepBadge = document.getElementById('wizard-step-badge')!;
  private wizardTitle = document.getElementById('wizard-title')!;
  private wizardBody = document.getElementById('wizard-body')!;
  private wizardTip = document.getElementById('wizard-tip')!;

  private conceptModal = document.getElementById('concept-modal')!;
  private modalKicker = document.getElementById('modal-kicker')!;
  private modalTitle = document.getElementById('modal-title')!;
  private modalBody = document.getElementById('modal-body')!;
  private modalRealWorld = document.getElementById('modal-realworld')!;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private muteIcon = document.getElementById('mute-icon')!;

  private busFlashTimeout: number | null = null;

  constructor(callbacks: UICallbacks) {
    this.shell.classList.add('title-mode');

    // Device-aware hint copy
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.titleHint.textContent = isCoarse
      ? 'Tap any memory cell to aim decoders · Tap PULSE WIRE to read or write'
      : 'Click cells or use Arrow Keys + Space to pulse memory wires';

    document.getElementById('btn-start')!.addEventListener('click', callbacks.onStartVault);
    document.getElementById('btn-start-lab')!.addEventListener('click', callbacks.onStartFreeLab);
    document.getElementById('btn-row-dec')!.addEventListener('click', () => callbacks.onStepRow(-1));
    document.getElementById('btn-row-inc')!.addEventListener('click', () => callbacks.onStepRow(1));
    document.getElementById('btn-col-dec')!.addEventListener('click', () => callbacks.onStepCol(-1));
    document.getElementById('btn-col-inc')!.addEventListener('click', () => callbacks.onStepCol(1));
    this.btnBit0.addEventListener('click', () => callbacks.onSetDataIn(0));
    this.btnBit1.addEventListener('click', () => callbacks.onSetDataIn(1));
    this.btnWeToggle.addEventListener('click', callbacks.onToggleWriteEnable);
    this.btnPulse.addEventListener('click', callbacks.onPulse);
    document.getElementById('btn-skip-tutorial')!.addEventListener('click', callbacks.onSkipTutorial);
    document.getElementById('btn-modal-ok')!.addEventListener('click', callbacks.onDismissModal);
    this.btnMute.addEventListener('click', callbacks.onToggleMute);

    document.getElementById('btn-glossary')!.addEventListener('click', () => this.openGlossary());
    document.getElementById('btn-glossary-close')!.addEventListener('click', () => this.closeGlossary());
    this.glossaryModal.addEventListener('click', (e) => {
      if (e.target === this.glossaryModal) this.closeGlossary();
    });

    this.populateGlossary();
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const key of Object.keys(CONCEPTS)) {
      const c = CONCEPTS[key];
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `<h3>${c.title}</h3><p>${c.body}</p>`;
      this.glossaryList.appendChild(item);
    }
  }

  setScreen(isTitle: boolean): void {
    if (isTitle) {
      this.shell.classList.add('title-mode');
      this.titleOverlay.classList.remove('hidden');
      this.topHud.classList.add('hidden');
      this.consolePanel.classList.add('hidden');
      this.wizardCard.classList.add('hidden');
    } else {
      this.shell.classList.remove('title-mode');
      this.titleOverlay.classList.add('hidden');
      this.topHud.classList.remove('hidden');
      this.consolePanel.classList.remove('hidden');
    }
  }

  updateTelemetry(ns: number, ops: number, score: number, phase: PlayPhase, missionIndex: number): void {
    this.statNs.textContent = `${ns} ns`;
    this.statOps.textContent = String(ops);
    this.statScore.textContent = String(score);
    if (phase === 'tutorial') {
      this.hudModeBadge.textContent = 'TUTORIAL';
    } else if (phase === 'mission') {
      this.hudModeBadge.textContent = `MISSION ${missionIndex + 1}/5`;
    } else {
      this.hudModeBadge.textContent = 'FREE LAB';
    }
  }

  updateControls(row: number, col: number, dataIn: Bit, writeEnable: boolean): void {
    this.readoutRow.innerHTML = `R${row} <small>${row.toString(2).padStart(3, '0')}</small>`;
    this.readoutCol.innerHTML = `C${col} <small>${col.toString(2).padStart(3, '0')}</small>`;

    this.btnBit0.classList.toggle('active', dataIn === 0);
    this.btnBit1.classList.toggle('active', dataIn === 1);

    this.btnWeToggle.classList.toggle('on', writeEnable);
    this.btnWeToggle.classList.toggle('off', !writeEnable);
    this.btnWeToggle.setAttribute('aria-pressed', String(writeEnable));
    this.weLabel.textContent = writeEnable ? 'ON · WRITE' : 'OFF · READ';

    this.btnPulse.classList.toggle('write-mode', writeEnable);
    this.btnPulse.classList.toggle('read-mode', !writeEnable);
    this.pulseSub.textContent = writeEnable
      ? `WRITE ${dataIn} TO R${row}, C${col}`
      : `SAFE READ FROM R${row}, C${col}`;
  }

  updateDataBus(bit: Bit | null, statusText: string, flash = false): void {
    this.busBit.textContent = bit === null ? '—' : String(bit);
    this.busStatus.textContent = statusText;
    if (flash) {
      this.busBit.classList.add('flash');
      if (this.busFlashTimeout !== null) window.clearTimeout(this.busFlashTimeout);
      this.busFlashTimeout = window.setTimeout(() => {
        this.busBit.classList.remove('flash');
      }, 360);
    }
  }

  updateTutorial(active: boolean, stepIndex: number, writeEnable: boolean): void {
    this.clearHighlights();
    if (!active || stepIndex >= TUTORIAL_STEPS.length) {
      this.wizardCard.classList.add('hidden');
      return;
    }

    const step = TUTORIAL_STEPS[stepIndex];
    this.wizardCard.classList.remove('hidden');
    this.wizardStepBadge.textContent = `STEP ${stepIndex + 1} OF ${TUTORIAL_STEPS.length}`;
    this.wizardTitle.textContent = step.title;
    this.wizardBody.textContent = step.body;
    this.wizardTip.textContent = step.tip;

    if (step.highlightTarget === 'dataIn') {
      this.ctrlDataIn.classList.add('wizard-highlight');
    } else if (step.highlightTarget === 'writeEnable') {
      if (step.id === 'safe_read' && !writeEnable) {
        this.btnPulse.classList.add('wizard-highlight');
      } else {
        this.ctrlWriteEnable.classList.add('wizard-highlight');
      }
    } else if (step.highlightTarget === 'pulse') {
      this.btnPulse.classList.add('wizard-highlight');
    } else if (step.highlightTarget === 'dataBus') {
      this.ctrlDataBus.classList.add('wizard-highlight');
    }
  }

  private clearHighlights(): void {
    this.ctrlDataIn.classList.remove('wizard-highlight');
    this.ctrlWriteEnable.classList.remove('wizard-highlight');
    this.btnPulse.classList.remove('wizard-highlight');
    this.ctrlDataBus.classList.remove('wizard-highlight');
  }

  updateMissionPanel(
    phase: PlayPhase,
    mission: MissionDef | null,
    seqIndex: number,
    cells: RamCell[][],
    readVerified: boolean
  ): void {
    if (phase === 'tutorial') {
      this.missionCard.classList.add('hidden');
      return;
    }
    this.missionCard.classList.remove('hidden');

    if (phase === 'freelab' || !mission) {
      this.missionTag.textContent = 'FREE LAB · 64-BIT RAM';
      this.missionProgress.textContent = 'OPEN';
      this.missionTitle.textContent = 'Memory Vault Sandbox';
      this.missionDesc.textContent =
        'Write any 8-bit ASCII letters or binary numbers into Rows R0–R7 and read them back across the Data Bus!';
      this.missionBytePreview.classList.add('hidden');
      return;
    }

    this.missionTag.textContent = `MISSION ${mission.index + 1} / 5`;
    this.missionTitle.textContent = mission.title;

    if (mission.sequence) {
      const total = mission.sequence.length;
      const pct = Math.round((seqIndex / total) * 100);
      this.missionProgress.textContent = `${seqIndex}/${total}`;
      const cur = mission.sequence[Math.min(seqIndex, total - 1)];
      this.missionDesc.textContent = cur ? cur.hint : mission.shortDesc;
      this.missionBytePreview.classList.add('hidden');
      void pct;
      return;
    }

    if (mission.targetRow !== undefined && mission.targetBits) {
      const row = mission.targetRow;
      let matched = 0;
      for (let c = 0; c < 8; c++) {
        if (cells[row][c].bit === mission.targetBits[c]) matched++;
      }
      const allWritten = matched === 8;
      const doneCount = matched + (readVerified ? 1 : 0);
      this.missionProgress.textContent = `${Math.round((doneCount / 9) * 100)}%`;

      if (!allWritten) {
        this.missionDesc.textContent = mission.shortDesc;
      } else if (mission.verifyRead && !readVerified) {
        this.missionDesc.innerHTML = `Byte complete! Now turn <strong>WRITE-ENABLE OFF</strong> and safely read <strong>R${mission.verifyRead.row}, C${mission.verifyRead.col}</strong>.`;
      } else {
        this.missionDesc.textContent = 'Verification complete!';
      }

      this.missionBytePreview.classList.remove('hidden');
      const chips = mission.targetBits
        .map((targetBit, col) => {
          const isMatch = cells[row][col].bit === targetBit;
          return `<div class="byte-bit-chip ${isMatch ? 'matched' : 'needed'}"><span>${targetBit}</span><small>C${col}</small></div>`;
        })
        .join('');

      const swatchHtml = mission.swatchColor
        ? `<div class="pixel-swatch-row"><span class="pixel-swatch" style="background:${
            allWritten ? mission.swatchColor : '#102438'
          }"></span><span>${allWritten ? 'Pixel Output: ACTIVE CYAN (214)' : 'Pixel Output: Waiting for byte...'}</span></div>`
        : '';

      this.missionBytePreview.innerHTML = `
        <div class="byte-preview-header">
          <span>ROW R${row} TARGET</span>
          <span>${mission.targetLabel ?? ''}</span>
        </div>
        <div class="byte-bits-row">${chips}</div>
        ${swatchHtml}
      `;
    }
  }

  showConceptModal(concept: ConceptDef): void {
    this.modalKicker.textContent = concept.kicker;
    this.modalTitle.textContent = concept.title;
    this.modalBody.textContent = concept.body;
    this.modalRealWorld.textContent = concept.realWorld;
    this.conceptModal.classList.remove('hidden');
  }

  hideConceptModal(): void {
    this.conceptModal.classList.add('hidden');
  }

  isConceptModalOpen(): boolean {
    return !this.conceptModal.classList.contains('hidden');
  }

  openGlossary(): void {
    this.glossaryModal.classList.remove('hidden');
  }

  closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
  }

  isGlossaryOpen(): boolean {
    return !this.glossaryModal.classList.contains('hidden');
  }

  updateMuteButton(muted: boolean): void {
    this.btnMute.classList.toggle('muted', muted);
    this.muteIcon.textContent = muted ? 'MUTE' : 'SFX';
  }
}
