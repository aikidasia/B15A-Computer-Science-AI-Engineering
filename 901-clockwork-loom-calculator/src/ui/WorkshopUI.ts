import EventEmitter from 'eventemitter3';
import { ConceptEntry, MachineState, StageConfig } from '../types';
import { CONCEPTS } from '../data/stages';

export class WorkshopUI {
  private bus: EventEmitter;
  private isTouchDevice: boolean;

  private titleScreen = document.getElementById('title-screen')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private topHud = document.getElementById('top-hud')!;
  private hudStageTitle = document.getElementById('hud-stage-title')!;
  private hudFormula = document.getElementById('hud-formula')!;
  private hudScore = document.getElementById('hud-score')!;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private stepBanner = document.getElementById('step-banner')!;
  private stepTag = document.getElementById('step-tag')!;
  private stepText = document.getElementById('step-text')!;

  private workDock = document.getElementById('work-dock')!;
  private operandRowTitle = document.getElementById('operand-row-title')!;
  private operandValuePill = document.getElementById('operand-value-pill')!;
  private opsStatusPill = document.getElementById('ops-status-pill')!;
  private opAddLbl = document.getElementById('op-add-lbl')!;
  private btnLoadCard = document.getElementById('btn-load-card') as HTMLButtonElement;
  private btnCrank = document.getElementById('btn-crank') as HTMLButtonElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;

  private tableProgressLbl = document.getElementById('table-progress-lbl')!;
  private targetTableBody = document.getElementById('target-table-body')!;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptKicker = document.getElementById('concept-kicker')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptTakeaway = document.getElementById('concept-takeaway')!;
  private btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private certModal = document.getElementById('cert-modal')!;
  private certTitle = document.getElementById('cert-title')!;
  private certBody = document.getElementById('cert-body')!;
  private certStatRows = document.getElementById('cert-stat-rows')!;
  private certStatCarries = document.getElementById('cert-stat-carries')!;
  private certStatMends = document.getElementById('cert-stat-mends')!;
  private btnCertReplay = document.getElementById('btn-cert-replay') as HTMLButtonElement;
  private btnCertNext = document.getElementById('btn-cert-next') as HTMLButtonElement;

  private bitButtons: HTMLButtonElement[] = [];
  private opButtons: Record<'add' | 'loop', HTMLButtonElement>;

  constructor(bus: EventEmitter) {
    this.bus = bus;
    this.isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.bitButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('#operand-bits .punch-cell'));
    this.opButtons = {
      add: document.querySelector<HTMLButtonElement>('#op-bits [data-op="add"]')!,
      loop: document.querySelector<HTMLButtonElement>('#op-bits [data-op="loop"]')!
    };

    this.bindEvents();
    this.populateGlossary();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.bus.emit('ui:start');
    });

    for (const btn of this.bitButtons) {
      btn.addEventListener('click', () => {
        const bit = Number(btn.dataset.bit);
        this.bus.emit('ui:toggle-bit', bit);
      });
    }

    this.opButtons.add.addEventListener('click', () => this.bus.emit('ui:toggle-op', 'add'));
    this.opButtons.loop.addEventListener('click', () => this.bus.emit('ui:toggle-op', 'loop'));

    this.btnLoadCard.addEventListener('click', () => this.bus.emit('ui:load-card'));
    this.btnCrank.addEventListener('click', () => this.bus.emit('ui:crank'));
    this.btnReset.addEventListener('click', () => this.bus.emit('ui:reset'));

    this.btnMute.addEventListener('click', () => this.bus.emit('ui:toggle-mute'));
    this.btnGlossary.addEventListener('click', () => this.openGlossary());
    this.btnGlossaryClose.addEventListener('click', () => this.closeGlossary());
    this.btnConceptOk.addEventListener('click', () => this.closeConcept());

    this.btnCertReplay.addEventListener('click', () => {
      this.hideCertificate();
      this.bus.emit('ui:reset');
    });
    this.btnCertNext.addEventListener('click', () => {
      this.hideCertificate();
      this.bus.emit('ui:next-stage');
    });
  }

  public showGameplay(): void {
    this.titleScreen.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.stepBanner.classList.remove('hidden');
    this.workDock.classList.remove('hidden');
  }

  public updateMuteButton(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTE' : 'SFX';
  }

  public render(machine: MachineState, stage: StageConfig, score: number): void {
    this.hudStageTitle.textContent = stage.shortName;
    this.hudFormula.textContent = stage.formula;
    this.hudScore.textContent = `Score: ${score}`;

    this.operandRowTitle.textContent = stage.operandLabel;
    this.opAddLbl.textContent = stage.addPinLabel;

    // Render binary bits
    let opSum = 0;
    let binStr = '';
    for (let bit = 3; bit >= 0; bit--) {
      const punched = machine.card.bits[bit];
      if (punched) opSum += 1 << bit;
      binStr += punched ? '1' : '0';
    }
    this.operandValuePill.textContent = `${binStr} = ${opSum}`;

    for (const btn of this.bitButtons) {
      const bit = Number(btn.dataset.bit);
      const punched = machine.card.bits[bit];
      btn.classList.toggle('punched', punched);
      const bitEl = btn.querySelector('.cell-bit');
      if (bitEl) bitEl.textContent = punched ? '1 (HOLE)' : '0';
    }

    // Instruction pins
    this.opButtons.add.classList.toggle('punched', machine.card.addOp);
    this.opButtons.add.querySelector('.cell-bit')!.textContent = machine.card.addOp ? '1 (ON)' : '0 (OFF)';

    this.opButtons.loop.classList.toggle('punched', machine.card.loopOp);
    this.opButtons.loop.querySelector('.cell-bit')!.textContent = machine.card.loopOp ? '1 (ON)' : '0 (OFF)';

    const opsText =
      machine.card.addOp && machine.card.loopOp
        ? `${stage.addPinLabel} + LOOP`
        : machine.card.addOp
          ? `${stage.addPinLabel} ONCE`
          : 'IDLE';
    this.opsStatusPill.textContent = opsText;

    // Buttons state
    this.btnLoadCard.textContent = machine.card.loaded ? 'Loaded ✓' : 'Load Card';
    this.btnCrank.textContent = this.isTouchDevice ? 'Tap to Crank' : 'Crank [Space]';
    this.btnCrank.disabled = !machine.card.loaded || machine.isCranking || machine.rip.active || machine.stageComplete;

    // Guided Step Banner
    this.stepBanner.classList.remove('urgent');
    if (machine.rip.active) {
      this.stepBanner.classList.add('urgent');
      this.stepTag.textContent = 'RIP ALERT!';
      this.stepText.textContent = this.isTouchDevice
        ? 'Paper loop tore! Swipe across the red tear line on the paper strip to stitch it.'
        : 'Paper loop tore! Drag across the red tear line on the paper strip to stitch it.';
    } else if (machine.stageComplete) {
      this.stepTag.textContent = 'CERTIFIED';
      this.stepText.textContent = 'Flawless calculation! Gold wax seal applied.';
    } else if (!machine.card.loaded) {
      this.stepTag.textContent = 'STEP 1';
      this.stepText.textContent = stage.punchHint;
    } else {
      const remaining = stage.targets.length - machine.cycle;
      this.stepTag.textContent = 'STEP 2';
      this.stepText.textContent = this.isTouchDevice
        ? `Drag the brass crank or tap "Tap to Crank" (${remaining} cycle${remaining === 1 ? '' : 's'} left).`
        : `Drag the brass crank or press Space / Crank (${remaining} cycle${remaining === 1 ? '' : 's'} left).`;
    }

    // Target Table
    this.tableProgressLbl.textContent = `${machine.outputs.length} / ${stage.targets.length}`;
    this.targetTableBody.innerHTML = '';
    for (let i = 0; i < stage.targets.length; i++) {
      const tr = document.createElement('tr');
      const targetVal = stage.targets[i];
      const hasOut = i < machine.outputs.length;
      const outVal = hasOut ? machine.outputs[i] : null;
      const matched = hasOut && outVal === targetVal;

      if (hasOut) {
        tr.className = matched ? 'row-done' : 'row-error';
      } else if (i === machine.outputs.length) {
        tr.className = 'row-active';
      }

      tr.innerHTML = `
        <td>n=${i + 1}</td>
        <td>${targetVal}</td>
        <td>${hasOut ? outVal : '—'}</td>
        <td>${hasOut ? (matched ? '✓' : '✗') : '•'}</td>
      `;
      this.targetTableBody.appendChild(tr);
    }
  }

  public showConcept(entry: ConceptEntry): void {
    this.conceptKicker.textContent = entry.kicker;
    this.conceptTitle.textContent = entry.title;
    this.conceptBody.textContent = entry.body;
    this.conceptTakeaway.textContent = entry.takeaway;
    this.conceptModal.classList.remove('hidden');
  }

  public closeConcept(): void {
    this.conceptModal.classList.add('hidden');
    this.bus.emit('ui:concept-closed');
  }

  public isConceptOpen(): boolean {
    return !this.conceptModal.classList.contains('hidden');
  }

  public openGlossary(): void {
    this.glossaryModal.classList.remove('hidden');
  }

  public closeGlossary(): void {
    this.glossaryModal.classList.add('hidden');
  }

  public showCertificate(stage: StageConfig, machine: MachineState, hasNextStage: boolean): void {
    this.certTitle.textContent = `${stage.shortName} Certified!`;
    this.certBody.textContent = stage.certSummary;
    this.certStatRows.textContent = `${stage.targets.length}/${stage.targets.length}`;
    this.certStatCarries.textContent = String(machine.carriesTriggered);
    this.certStatMends.textContent = String(machine.tearsMended);
    this.btnCertNext.textContent = hasNextStage ? 'Next Stage' : 'Play Again (Stage 1)';
    this.certModal.classList.remove('hidden');
  }

  public hideCertificate(): void {
    this.certModal.classList.add('hidden');
  }

  public isCertificateOpen(): boolean {
    return !this.certModal.classList.contains('hidden');
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const entry of Object.values(CONCEPTS)) {
      const div = document.createElement('div');
      div.className = 'glossary-item';
      div.innerHTML = `<h4>${entry.title}</h4><p>${entry.body}</p>`;
      this.glossaryList.appendChild(div);
    }
  }
}
