import { CONCEPTS, CONCEPT_ORDER } from '../data/concepts';
import { SCENARIOS } from '../data/scenarios';
import { BridgePhysics } from '../sim/BridgePhysics';
import {
  BridgeControlState,
  ConceptId,
  ScenarioConfig,
  SimulationTelemetry,
  TutorialStep,
} from '../types';

export interface HudCallbacks {
  onStartGame: () => void;
  onControlChange: (key: keyof BridgeControlState, value: number) => void;
  onConceptDismiss: () => void;
  onSelectScenario: (index: number) => void;
  onRetryScenario: () => void;
  onNextScenario: () => void;
  onToggleMute: () => boolean;
  onModalPauseChange: (paused: boolean) => void;
  onUiClick: () => void;
}

export class HudController {
  private uiLayer = document.getElementById('ui-layer')!;
  private topHud = document.getElementById('top-hud')!;
  private mentorStrip = document.getElementById('mentor-strip')!;
  private mentorTitle = document.getElementById('mentor-strip-title')!;
  private mentorText = document.getElementById('mentor-strip-text')!;
  private controlDeck = document.getElementById('control-deck')!;

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private scenarioKicker = document.getElementById('hud-scenario-kicker')!;
  private scenarioName = document.getElementById('hud-scenario-name')!;
  private stressVal = document.getElementById('hud-stress-val')!;
  private stressFill = document.getElementById('stress-fill')!;
  private stabilityLabel = document.getElementById('hud-stability-label')!;
  private stabilityVal = document.getElementById('hud-stability-val')!;
  private stabilityFill = document.getElementById('stability-fill')!;

  private btnScenarios = document.getElementById('btn-scenarios') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private cardStiffness = document.getElementById('card-stiffness')!;
  private cardVents = document.getElementById('card-vents')!;
  private cardDampers = document.getElementById('card-dampers')!;
  private cardWind = document.getElementById('card-wind')!;

  private sliderStiffness = document.getElementById('slider-stiffness') as HTMLInputElement;
  private sliderVents = document.getElementById('slider-vents') as HTMLInputElement;
  private sliderDampers = document.getElementById('slider-dampers') as HTMLInputElement;
  private sliderWind = document.getElementById('slider-wind') as HTMLInputElement;

  private valStiffness = document.getElementById('val-stiffness')!;
  private valVents = document.getElementById('val-vents')!;
  private valDampers = document.getElementById('val-dampers')!;
  private valWind = document.getElementById('val-wind')!;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptKicker = document.getElementById('concept-kicker')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptRealworld = document.getElementById('concept-realworld')!;
  private btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;

  private resultModal = document.getElementById('result-modal')!;
  private resultKicker = document.getElementById('result-kicker')!;
  private resultTitle = document.getElementById('result-title')!;
  private resultBody = document.getElementById('result-body')!;
  private resultSummary = document.getElementById('result-summary')!;
  private btnResultRetry = document.getElementById('btn-result-retry') as HTMLButtonElement;
  private btnResultNext = document.getElementById('btn-result-next') as HTMLButtonElement;

  private glossaryModal = document.getElementById('glossary-modal')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private btnGlossaryClose = document.getElementById('btn-glossary-close') as HTMLButtonElement;

  private scenarioModal = document.getElementById('scenario-modal')!;
  private scenarioGrid = document.getElementById('scenario-grid')!;
  private btnScenarioClose = document.getElementById('btn-scenario-close') as HTMLButtonElement;

  private callbacks: HudCallbacks;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.populateGlossary();
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.callbacks.onStartGame();
    });

    this.sliderStiffness.addEventListener('input', () => {
      this.callbacks.onControlChange('stiffness', Number(this.sliderStiffness.value));
    });
    this.sliderVents.addEventListener('input', () => {
      this.callbacks.onControlChange('vents', Number(this.sliderVents.value));
    });
    this.sliderDampers.addEventListener('input', () => {
      this.callbacks.onControlChange('dampers', Number(this.sliderDampers.value));
    });
    this.sliderWind.addEventListener('input', () => {
      this.callbacks.onControlChange('sandboxWindMph', Number(this.sliderWind.value));
    });

    this.btnConceptOk.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.hideConceptModal();
      this.callbacks.onConceptDismiss();
    });

    this.btnResultRetry.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.hideResultModal();
      this.callbacks.onRetryScenario();
    });

    this.btnResultNext.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.hideResultModal();
      this.callbacks.onNextScenario();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.glossaryModal.classList.remove('hidden');
      this.syncModalLayer();
      this.callbacks.onModalPauseChange(true);
    });

    this.btnGlossaryClose.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.glossaryModal.classList.add('hidden');
      this.syncModalLayer();
      this.callbacks.onModalPauseChange(this.hasAnyModalOpen());
    });

    this.btnScenarios.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.scenarioModal.classList.remove('hidden');
      this.syncModalLayer();
      this.callbacks.onModalPauseChange(true);
    });

    this.btnScenarioClose.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.scenarioModal.classList.add('hidden');
      this.syncModalLayer();
      this.callbacks.onModalPauseChange(this.hasAnyModalOpen());
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMuteLabel(muted);
    });
  }

  public setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
  }

  public hasAnyModalOpen(): boolean {
    return (
      !this.conceptModal.classList.contains('hidden') ||
      !this.resultModal.classList.contains('hidden') ||
      !this.glossaryModal.classList.contains('hidden') ||
      !this.scenarioModal.classList.contains('hidden')
    );
  }

  private syncModalLayer(): void {
    this.uiLayer.classList.toggle('modal-open', this.hasAnyModalOpen());
  }

  public showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.topHud.classList.add('hidden');
    this.mentorStrip.classList.add('hidden');
    this.controlDeck.classList.add('hidden');
    this.hideAllModals();
  }

  public showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.mentorStrip.classList.remove('hidden');
    this.controlDeck.classList.remove('hidden');
    this.syncModalLayer();
  }

  public hideAllModals(): void {
    this.conceptModal.classList.add('hidden');
    this.resultModal.classList.add('hidden');
    this.glossaryModal.classList.add('hidden');
    this.scenarioModal.classList.add('hidden');
    this.syncModalLayer();
  }

  public syncScenario(
    scenario: ScenarioConfig,
    controls: BridgeControlState,
    completedIds: Set<string>
  ): void {
    this.scenarioKicker.textContent = scenario.kicker;
    this.scenarioName.textContent = scenario.name;

    if (scenario.isSandbox) {
      this.cardWind.classList.remove('hidden');
      this.controlDeck.classList.add('has-wind-control');
      this.stabilityLabel.textContent = 'Lab Mode';
    } else {
      this.cardWind.classList.add('hidden');
      this.controlDeck.classList.remove('has-wind-control');
      this.stabilityLabel.textContent = 'Stability Test';
    }

    this.syncControls(controls);
    this.renderScenarioPicker(scenario.index, completedIds);
  }

  public syncControls(controls: BridgeControlState): void {
    this.sliderStiffness.value = String(Math.round(controls.stiffness));
    this.sliderVents.value = String(Math.round(controls.vents));
    this.sliderDampers.value = String(Math.round(controls.dampers));
    this.sliderWind.value = String(Math.round(controls.sandboxWindMph));

    const hz = BridgePhysics.stiffnessToHz(controls.stiffness);
    this.valStiffness.textContent = `${hz.toFixed(2)} Hz`;
    this.valVents.textContent = `${Math.round(controls.vents)}% Open`;
    this.valDampers.textContent = `${Math.round(controls.dampers)}%`;
    this.valWind.textContent = `${Math.round(controls.sandboxWindMph)} mph`;
  }

  public syncTelemetry(telemetry: SimulationTelemetry, scenario: ScenarioConfig): void {
    const stressPct = Math.round(telemetry.stress);
    this.stressVal.textContent = `${stressPct}%`;
    this.stressFill.style.width = `${stressPct}%`;

    if (scenario.isSandbox) {
      this.stabilityVal.textContent = telemetry.isDanger ? 'RESONANCE!' : 'FREE LAB';
      this.stabilityFill.style.width = telemetry.isDanger ? '100%' : '100%';
      this.stabilityFill.style.background = telemetry.isDanger
        ? 'var(--danger)'
        : 'linear-gradient(90deg, #1bb8ff, var(--safe))';
    } else {
      const pct = Math.min(100, (telemetry.stableSeconds / Math.max(1, telemetry.targetSeconds)) * 100);
      this.stabilityVal.textContent = `${telemetry.stableSeconds.toFixed(1)} / ${telemetry.targetSeconds}s`;
      this.stabilityFill.style.width = `${pct.toFixed(1)}%`;
      this.stabilityFill.style.background = 'linear-gradient(90deg, #1bb8ff, var(--safe))';
    }
  }

  public setMentorGuidance(
    title: string,
    text: string,
    highlightControl: TutorialStep['highlightControl']
  ): void {
    this.mentorTitle.textContent = title;
    this.mentorText.textContent = text;

    this.cardStiffness.classList.toggle('highlight', highlightControl === 'stiffness');
    this.cardVents.classList.toggle('highlight', highlightControl === 'vents');
    this.cardDampers.classList.toggle('highlight', highlightControl === 'dampers');
  }

  public showConceptModal(conceptId: ConceptId): void {
    const entry = CONCEPTS[conceptId];
    if (!entry) return;
    this.conceptKicker.textContent = entry.kicker;
    this.conceptTitle.textContent = entry.title;
    this.conceptBody.textContent = entry.explanation;
    this.conceptRealworld.innerHTML = `<strong>Real-World Engineering:</strong> ${entry.realWorld.replace(/^Real-World Connection:\s*/i, '')}`;
    this.conceptModal.classList.remove('hidden');
    this.syncModalLayer();
    this.callbacks.onModalPauseChange(true);
  }

  public hideConceptModal(): void {
    this.conceptModal.classList.add('hidden');
    this.syncModalLayer();
    this.callbacks.onModalPauseChange(this.hasAnyModalOpen());
  }

  public showResultModal(opts: {
    passed: boolean;
    scenario: ScenarioConfig;
    hasNext: boolean;
    score: number;
  }): void {
    if (opts.passed) {
      this.resultKicker.textContent = `${opts.scenario.kicker} • PASSED`;
      this.resultTitle.textContent = 'Bridge Stabilized!';
      this.resultBody.textContent = opts.scenario.successSummary;
      this.resultSummary.innerHTML = `<strong>Lab Score:</strong> ${opts.score} pts — Structural integrity preserved with zero aeroelastic failure.`;
      this.btnResultNext.classList.toggle('hidden', !opts.hasNext);
      this.btnResultNext.textContent =
        opts.scenario.index === 3 ? 'Enter Free Sandbox' : 'Next Storm Test';
    } else {
      this.resultKicker.textContent = `${opts.scenario.kicker} • STRUCTURAL FAILURE`;
      this.resultTitle.textContent = 'Aeroelastic Flutter Collapse!';
      this.resultBody.textContent =
        'The storm’s vortex shedding locked onto the bridge’s natural frequency, building destructive twisting waves until the deck girders snapped.';
      this.resultSummary.innerHTML =
        '<strong>Dr. Vance’s Tip:</strong> Immediately separate the cyan Bridge wave from the amber Vortex wave using Deck Stiffness, then open Truss Wind-Vents and raise Hydraulic Dampers!';
      this.btnResultNext.classList.add('hidden');
    }

    this.resultModal.classList.remove('hidden');
    this.syncModalLayer();
    this.callbacks.onModalPauseChange(true);
  }

  public hideResultModal(): void {
    this.resultModal.classList.add('hidden');
    this.syncModalLayer();
    this.callbacks.onModalPauseChange(this.hasAnyModalOpen());
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const id of CONCEPT_ORDER) {
      const c = CONCEPTS[id];
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `
        <h4>${c.title}</h4>
        <p>${c.explanation}</p>
        <div class="rw-tag">${c.realWorld}</div>
      `;
      this.glossaryList.appendChild(item);
    }
  }

  private renderScenarioPicker(activeIndex: number, completedIds: Set<string>): void {
    this.scenarioGrid.innerHTML = '';
    for (const sc of SCENARIOS) {
      const btn = document.createElement('button');
      btn.className = `scenario-option${sc.index === activeIndex ? ' active' : ''}`;
      const badge = completedIds.has(sc.id) ? ' ✓' : '';
      btn.innerHTML = `
        <div class="sc-title">${sc.index + 1}. ${sc.name}${badge}</div>
        <div class="sc-desc">${sc.shortDesc}</div>
      `;
      btn.addEventListener('click', () => {
        this.callbacks.onUiClick();
        this.scenarioModal.classList.add('hidden');
        this.callbacks.onModalPauseChange(false);
        this.callbacks.onSelectScenario(sc.index);
      });
      this.scenarioGrid.appendChild(btn);
    }
  }
}
