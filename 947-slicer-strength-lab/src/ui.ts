import { CHALLENGES, CONCEPT_CARDS, TUTORIAL_STEPS } from './challenges';
import { formatMinutes } from './simulation';
import type {
  ChallengeSpec,
  ConceptCard,
  GameScreen,
  InfillPattern,
  LabMode,
  LiveMetrics,
  PersistedProgress,
  PrintSettings,
  TestOutcome,
} from './types';

export interface UIActions {
  onStartLab: () => void;
  onSelectChallenge: (index: number) => void;
  onUpdateSettings: (partial: Partial<PrintSettings>) => void;
  onToggleSlice: () => void;
  onScrubSlice: (progress: number) => void;
  onToggleSlicePlay: () => void;
  onRunTest: () => void;
  onRetry: () => void;
  onNextChallenge: () => void;
  onSkipTutorial: () => void;
  onRestartTutorial: () => void;
  onToggleMute: () => void;
  onDismissConcept: () => void;
  onOpenGlossary: () => void;
  onCloseGlossary: () => void;
}

export interface UIViewState {
  ready: boolean;
  screen: GameScreen;
  mode: LabMode;
  score: number;
  muted: boolean;
  challenge: ChallengeSpec;
  settings: PrintSettings;
  metrics: LiveMetrics;
  progress: PersistedProgress;
  tutorialActive: boolean;
  tutorialStep: number;
  sliceProgress: number;
  slicePlaying: boolean;
  activeConcept: ConceptCard | null;
  glossaryOpen: boolean;
  outcome: TestOutcome | null;
}

export class SlicerUI {
  private readonly root: HTMLElement;
  private readonly actions: UIActions;
  private mobileDrawerOpen = false;
  private isCoarsePointer = false;

  constructor(root: HTMLElement, actions: UIActions) {
    this.root = root;
    this.actions = actions;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  }

  render(state: UIViewState): void {
    if (state.screen === 'title') {
      this.renderTitle(state);
      return;
    }

    const { challenge, settings, metrics, mode } = state;
    const overhangStatus =
      metrics.maxOverhangDeg <= 45
        ? 'good'
        : settings.autoSupports
          ? 'warn'
          : 'bad';
    const massStatus =
      metrics.filamentMassG <= challenge.maxMassBudgetG ? 'good' : 'bad';
    const strengthStatus =
      metrics.estimatedStrength >= challenge.minStrengthRequired
        ? 'good'
        : metrics.estimatedStrength >= challenge.minStrengthRequired - 12
          ? 'warn'
          : 'bad';
    const thermalStatus =
      metrics.thermalResistance >= challenge.minThermalRequired
        ? 'good'
        : metrics.thermalResistance >= challenge.minThermalRequired - 12
          ? 'warn'
          : 'bad';

    const totalLayers = 60;
    const currentLayer = Math.max(1, Math.round(state.sliceProgress * totalLayers));

    this.root.innerHTML = `
      <div class="hud-shell">
        <div class="hud-topbar">
          <div class="challenge-tabs interactive" role="tablist" aria-label="Engineering Challenges">
            ${CHALLENGES.map((c) => {
              const done = state.progress.completedIds.includes(c.id);
              const active = c.index === challenge.index;
              return `
                <button class="tab-btn ${active ? 'active' : ''}" data-action="select-challenge" data-index="${c.index}">
                  <span>${c.shortTitle}</span>
                  ${done ? '<span class="tab-check">✓</span>' : ''}
                </button>
              `;
            }).join('')}
          </div>

          <div class="topbar-right interactive">
            <div class="score-pill">SCORE <strong>${state.score}</strong></div>
            <button class="btn btn-sm mobile-drawer-btn ${this.mobileDrawerOpen ? 'btn-active' : ''}" data-action="toggle-drawer">
              ${this.mobileDrawerOpen ? 'Hide Slicer' : 'Slicer Panel'}
            </button>
            <button class="btn btn-sm" data-action="open-glossary" title="Open Engineering Field Guide">Field Guide</button>
            <button class="btn btn-sm" data-action="toggle-mute" aria-label="Toggle Sound">
              ${state.muted ? 'Audio Off' : 'Audio On'}
            </button>
          </div>
        </div>

        ${this.renderTutorialBanner(state)}

        <div class="hud-middle">
          <aside class="slicer-panel interactive ${this.mobileDrawerOpen ? 'mobile-open' : ''}" aria-label="Slicer Settings">
            <div class="panel-section">
              <div class="section-label">
                <span>Part Orientation</span>
                <button class="btn btn-sm" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="reset-orient">Reset</button>
              </div>
              <div class="preset-row">
                <button class="btn btn-sm ${settings.orientation.pitch === 0 && settings.orientation.roll === 0 ? 'btn-active' : ''}" data-action="preset-orient" data-pitch="0" data-roll="0">0°</button>
                <button class="btn btn-sm ${settings.orientation.pitch === 45 ? 'btn-active' : ''}" data-action="preset-orient" data-pitch="45" data-roll="0">45° Tilt</button>
                <button class="btn btn-sm ${settings.orientation.pitch === 90 ? 'btn-active' : ''}" data-action="preset-orient" data-pitch="90" data-roll="0">90°</button>
                <button class="btn btn-sm ${settings.orientation.pitch === 180 ? 'btn-active' : ''}" data-action="preset-orient" data-pitch="180" data-roll="0">180°</button>
              </div>
              <div class="slider-row">
                <div class="slider-head"><span>Pitch (X)</span><span class="slider-val">${settings.orientation.pitch}°</span></div>
                <input type="range" min="-180" max="180" step="5" value="${settings.orientation.pitch}" data-slider="pitch" />
              </div>
              <div class="slider-row">
                <div class="slider-head"><span>Roll (Z)</span><span class="slider-val">${settings.orientation.roll}°</span></div>
                <input type="range" min="-180" max="180" step="5" value="${settings.orientation.roll}" data-slider="roll" />
              </div>
              <div class="slider-row">
                <div class="slider-head"><span>Yaw (Y)</span><span class="slider-val">${settings.orientation.yaw}°</span></div>
                <input type="range" min="-180" max="180" step="5" value="${settings.orientation.yaw}" data-slider="yaw" />
              </div>
            </div>

            <div class="panel-section">
              <div class="section-label">
                <span>Infill Pattern &amp; Density</span>
                <span class="slider-val">${settings.infillDensity}%</span>
              </div>
              <div class="pattern-grid">
                ${(['honeycomb', 'gyroid', 'grid'] as InfillPattern[]).map((pat) => {
                  const sub = pat === 'honeycomb' ? 'Balanced' : pat === 'gyroid' ? '3D Wave' : 'Fast';
                  return `
                    <button class="pattern-btn ${settings.infillPattern === pat ? 'active' : ''}" data-action="set-pattern" data-pattern="${pat}">
                      <span>${pat.charAt(0).toUpperCase() + pat.slice(1)}</span>
                      <span class="pattern-sub">${sub}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              <div class="slider-row">
                <input type="range" min="10" max="100" step="5" value="${settings.infillDensity}" data-slider="density" />
                <div class="slider-head" style="font-size:11px;color:var(--text-dim)">
                  <span>10% Light</span>
                  <span>20% Balanced</span>
                  <span>100% Solid</span>
                </div>
              </div>
            </div>

            <div class="panel-section">
              <div class="section-label"><span>Scaffolds &amp; Adhesion</span></div>
              <div class="toggle-row">
                <div class="toggle-label">
                  <span>Auto-Supports</span>
                  <span class="toggle-sub">Holds &gt;45° overhangs (+mass/time)</span>
                </div>
                <button class="btn btn-sm ${settings.autoSupports ? 'btn-amber' : ''}" data-action="toggle-supports">
                  ${settings.autoSupports ? 'ON' : 'OFF'}
                </button>
              </div>
              <div class="toggle-row ${challenge.showBrimControl ? 'highlight' : ''}">
                <div class="toggle-label">
                  <span>Adhesion Brim</span>
                  <span class="toggle-sub">Anchors corners vs thermal warp</span>
                </div>
                <button class="btn btn-sm ${settings.brimEnabled ? 'btn-emerald' : ''}" data-action="toggle-brim">
                  ${settings.brimEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </aside>

          <aside class="telemetry-panel interactive" aria-label="Live Slicer Metrics">
            <div class="section-label"><span>${challenge.partName}</span></div>
            <div class="mission-brief">
              ${challenge.briefing}
              <div class="mission-goal">Goal: ${challenge.objectiveSummary}</div>
            </div>
            <div class="metric-grid">
              <div class="metric-card ${massStatus}">
                <span class="metric-name">Filament</span>
                <span class="metric-value">${metrics.filamentMassG}g</span>
                <span class="metric-cap">Max ${challenge.maxMassBudgetG}g</span>
              </div>
              <div class="metric-card ${metrics.printTimeMin <= challenge.maxTimeBudgetMin ? 'good' : 'bad'}">
                <span class="metric-name">Print Time</span>
                <span class="metric-value">${formatMinutes(metrics.printTimeMin)}</span>
                <span class="metric-cap">Max ${formatMinutes(challenge.maxTimeBudgetMin)}</span>
              </div>
              <div class="metric-card ${overhangStatus}">
                <span class="metric-name">Max Overhang</span>
                <span class="metric-value">${metrics.maxOverhangDeg}°</span>
                <span class="metric-cap">${settings.autoSupports ? 'Supported' : 'Safe ≤45°'}</span>
              </div>
              <div class="metric-card ${challenge.testType === 'thermal' ? thermalStatus : strengthStatus}">
                <span class="metric-name">${challenge.testType === 'thermal' ? 'Thermal Resist' : 'Layer Strength'}</span>
                <span class="metric-value">${challenge.testType === 'thermal' ? metrics.thermalResistance : metrics.estimatedStrength}%</span>
                <span class="metric-cap">Need ≥${challenge.testType === 'thermal' ? challenge.minThermalRequired : challenge.minStrengthRequired}%</span>
              </div>
            </div>
          </aside>
        </div>

        <div class="hud-bottom">
          ${mode === 'testing'
            ? `<div class="testing-pill interactive">
                <span>${challenge.testType === 'thermal' ? 'Running Thermal Stress Chamber (-20°C ↔ +85°C)...' : 'Applying Structural Load Test...'}</span>
               </div>`
            : `<div class="action-dock interactive">
                ${mode === 'slice'
                  ? `<div class="slice-scrubber">
                      <button class="btn btn-sm" data-action="toggle-slice-play">${state.slicePlaying ? 'Pause' : 'Play'}</button>
                      <input type="range" min="5" max="100" step="1" value="${Math.round(state.sliceProgress * 100)}" data-slider="slice" />
                      <span class="slice-label">L ${currentLayer}/${totalLayers}</span>
                    </div>`
                  : ''}
                <button class="btn ${mode === 'slice' ? 'btn-active' : ''}" data-action="toggle-slice">
                  ${mode === 'slice' ? 'Exit Slice Preview' : 'Slice & Preview'}
                </button>
                <button class="btn btn-primary" data-action="run-test">
                  ${challenge.testButtonLabel}
                </button>
              </div>`
          }
        </div>
      </div>

      ${state.activeConcept ? this.renderConceptModal(state.activeConcept) : ''}
      ${state.glossaryOpen ? this.renderGlossaryModal() : ''}
      ${mode === 'result' && state.outcome ? this.renderResultModal(state.outcome, challenge) : ''}
    `;

    this.bindEvents();
  }

  private renderTitle(state: UIViewState): void {
    this.root.innerHTML = `
      <div class="title-overlay">
        <div class="title-header">
          <div class="title-badge">Additive Manufacturing Simulator</div>
          <h1 class="title-heading">SLICER STRENGTH LAB</h1>
          <p class="title-sub">
            Rotate 3D-printed brackets, inspect glowing layer toolpaths, optimize Honeycomb &amp; Gyroid infill, and survive structural &amp; thermal load tests.
          </p>
        </div>
        <div class="title-footer">
          <div class="title-highlights">
            <span>Layer Anisotropy</span>
            <span>45° Overhangs</span>
            <span>20% Honeycomb Infill</span>
            <span>Thermal Chamber</span>
          </div>
          <button
            class="btn btn-primary"
            style="width:100%"
            data-action="start-lab"
            data-gate="${state.ready ? 'ready' : 'loading'}"
            ${state.ready ? '' : 'disabled'}
          >
            ${state.ready ? 'Start Engineering Lab' : 'Warming Up 3D Slicer...'}
          </button>
        </div>
      </div>
    `;
    this.bindEvents();
  }

  private renderTutorialBanner(state: UIViewState): string {
    if (
      !state.tutorialActive ||
      state.activeConcept ||
      state.glossaryOpen ||
      state.mode === 'result' ||
      state.mode === 'testing'
    ) {
      return '';
    }
    const step = TUTORIAL_STEPS[state.tutorialStep];
    if (!step) return '';
    const text = this.isCoarsePointer ? step.mobileInstruction : step.instruction;
    return `
      <div class="tutorial-banner interactive" role="status">
        <div class="tutorial-head">
          <span class="tutorial-title">${step.title}</span>
          <button class="btn btn-sm" style="min-height:26px;padding:2px 8px;font-size:11px" data-action="skip-tutorial">Skip Guide</button>
        </div>
        <div class="tutorial-body">${text}</div>
      </div>
    `;
  }

  private renderConceptModal(card: ConceptCard): string {
    return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">ENGINEERING CONCEPT • ${card.tag}</div>
          <h2 class="modal-title">${card.title}</h2>
          <p class="modal-text">${card.kidSummary}</p>
          <div class="modal-tip"><strong>Real-World Connection:</strong> ${card.realWorldTip}</div>
          <div class="modal-actions">
            <button class="btn btn-primary" data-action="dismiss-concept">Got It!</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGlossaryModal(): string {
    const cards = Object.values(CONCEPT_CARDS);
    return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">K–12 ENGINEERING FIELD GUIDE</div>
          <h2 class="modal-title">3D Printing &amp; Slicer Glossary</h2>
          <div class="glossary-grid">
            ${cards
              .map(
                (c) => `
              <div class="glossary-entry">
                <h4>${c.title}</h4>
                <p>${c.kidSummary}</p>
              </div>
            `,
              )
              .join('')}
          </div>
          <div class="modal-actions">
            <button class="btn btn-sm" data-action="restart-tutorial">Replay Tutorial</button>
            <button class="btn btn-primary" data-action="close-glossary">Back to Slicer</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderResultModal(outcome: TestOutcome, challenge: ChallengeSpec): string {
    const starsStr = '★'.repeat(outcome.stars) + '☆'.repeat(3 - outcome.stars);
    const hasNext = challenge.index < CHALLENGES.length - 1;
    return `
      <div class="modal-backdrop">
        <div class="modal-card ${outcome.passed ? 'pass' : 'fail'}" role="dialog" aria-modal="true">
          <div class="modal-tag">${outcome.passed ? 'TEST PASSED' : 'TEST FAILED — ANALYZE & RETRY'}</div>
          <h2 class="modal-title">${outcome.headline}</h2>
          ${
            outcome.passed
              ? `<div class="stars-row"><span>${starsStr}</span><span style="font-size:15px;color:#34d399;font-family:'SpaceMono',monospace">+${outcome.scoreGained} PTS</span></div>`
              : ''
          }
          <p class="modal-text">${outcome.summary}</p>
          <div class="reason-list">
            ${outcome.reasons
              .map(
                (r) => `
              <div class="reason-item ${r.ok ? 'ok' : 'bad'}">
                <div class="reason-head">${r.ok ? '✓' : '✕'} ${r.label}</div>
                <div>${r.detail}</div>
              </div>
            `,
              )
              .join('')}
          </div>
          <div class="modal-actions">
            <button class="btn" data-action="retry-test">Adjust &amp; Retry</button>
            ${
              outcome.passed && hasNext
                ? `<button class="btn btn-primary" data-action="next-challenge">Next Challenge →</button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  private bindEvents(): void {
    this.root.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = el.dataset.action;
        if (act === 'start-lab') this.actions.onStartLab();
        else if (act === 'select-challenge') {
          this.mobileDrawerOpen = false;
          this.actions.onSelectChallenge(Number(el.dataset.index || 0));
        } else if (act === 'toggle-drawer') {
          this.mobileDrawerOpen = !this.mobileDrawerOpen;
          el.classList.toggle('btn-active', this.mobileDrawerOpen);
          const panel = this.root.querySelector('.slicer-panel');
          if (panel) panel.classList.toggle('mobile-open', this.mobileDrawerOpen);
          el.textContent = this.mobileDrawerOpen ? 'Hide Slicer' : 'Slicer Panel';
        } else if (act === 'preset-orient') {
          const pitch = Number(el.dataset.pitch || 0);
          const roll = Number(el.dataset.roll || 0);
          this.actions.onUpdateSettings({ orientation: { pitch, roll, yaw: 0 } });
        } else if (act === 'reset-orient') {
          this.actions.onUpdateSettings({ orientation: { pitch: 0, roll: 0, yaw: 0 } });
        } else if (act === 'set-pattern') {
          const pattern = el.dataset.pattern as InfillPattern;
          this.actions.onUpdateSettings({ infillPattern: pattern });
        } else if (act === 'toggle-supports') {
          const isOn = el.textContent?.trim() === 'ON';
          this.actions.onUpdateSettings({ autoSupports: !isOn });
        } else if (act === 'toggle-brim') {
          const isOn = el.textContent?.trim() === 'ON';
          this.actions.onUpdateSettings({ brimEnabled: !isOn });
        } else if (act === 'toggle-slice') {
          this.mobileDrawerOpen = false;
          this.actions.onToggleSlice();
        } else if (act === 'toggle-slice-play') {
          this.actions.onToggleSlicePlay();
        } else if (act === 'run-test') {
          this.mobileDrawerOpen = false;
          this.actions.onRunTest();
        } else if (act === 'retry-test') {
          this.actions.onRetry();
        } else if (act === 'next-challenge') {
          this.actions.onNextChallenge();
        } else if (act === 'skip-tutorial') {
          this.actions.onSkipTutorial();
        } else if (act === 'restart-tutorial') {
          this.actions.onRestartTutorial();
        } else if (act === 'toggle-mute') {
          this.actions.onToggleMute();
        } else if (act === 'dismiss-concept') {
          this.actions.onDismissConcept();
        } else if (act === 'open-glossary') {
          this.actions.onOpenGlossary();
        } else if (act === 'close-glossary') {
          this.actions.onCloseGlossary();
        }
      });
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-slider]').forEach((input) => {
      input.addEventListener('input', () => {
        const key = input.dataset.slider;
        const val = Number(input.value);
        if (key === 'pitch' || key === 'roll' || key === 'yaw') {
          const pitchEl = this.root.querySelector<HTMLInputElement>('[data-slider="pitch"]');
          const rollEl = this.root.querySelector<HTMLInputElement>('[data-slider="roll"]');
          const yawEl = this.root.querySelector<HTMLInputElement>('[data-slider="yaw"]');
          this.actions.onUpdateSettings({
            orientation: {
              pitch: Number(pitchEl?.value ?? 0),
              roll: Number(rollEl?.value ?? 0),
              yaw: Number(yawEl?.value ?? 0),
            },
          });
        } else if (key === 'density') {
          this.actions.onUpdateSettings({ infillDensity: val });
        } else if (key === 'slice') {
          this.actions.onScrubSlice(val / 100);
        }
      });
    });
  }
}
