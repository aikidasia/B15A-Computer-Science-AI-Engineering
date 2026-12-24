import { CONCEPTS } from '../data/concepts';
import type { ConceptCard, MissionConfig, SignalMetrics } from '../types';

function renderConceptDiagramSvg(type: ConceptCard['diagramType']): string {
  switch (type) {
    case 'time_vs_freq':
      return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="148" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <text x="12" y="18" fill="#38bdf8" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">TIME WAVE</text>
          <path d="M12 48 Q24 22 36 48 T60 48 T84 48 T108 48 T136 48" fill="none" stroke="#38bdf8" stroke-width="2.2"/>
          <text x="155" y="45" fill="#94a3b8" font-size="14" font-weight="700">→</text>
          <rect x="170" y="2" width="148" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <text x="180" y="18" fill="#c084fc" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">FFT FREQUENCY</text>
          <rect x="188" y="24" width="8" height="46" rx="2" fill="#ef4444"/>
          <text x="182" y="76" fill="#fca5a5" font-size="8" font-family="Space Mono, monospace">60Hz</text>
          <rect x="218" y="38" width="10" height="32" rx="2" fill="#06b6d4"/>
          <rect x="242" y="44" width="10" height="26" rx="2" fill="#10b981"/>
          <rect x="266" y="50" width="10" height="20" rx="2" fill="#a855f7"/>
        </svg>`;
    case 'notch_60hz':
      return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="316" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <rect x="78" y="20" width="10" height="50" rx="2" fill="rgba(239,68,68,0.35)" stroke="#ef4444" stroke-dasharray="3 2"/>
          <path d="M18 28 L64 28 Q83 72 102 28 L302 28" fill="none" stroke="#facc15" stroke-width="2.5"/>
          <rect x="150" y="36" width="14" height="34" rx="2" fill="#22d3ee"/>
          <rect x="195" y="42" width="14" height="28" rx="2" fill="#10b981"/>
          <text x="83" y="15" text-anchor="middle" fill="#facc15" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">NOTCH DIP @ 60 Hz</text>
          <text x="235" y="20" fill="#34d399" font-size="9" font-family="Chakra Petch, sans-serif">MELODY UNTOUCHED ✓</text>
        </svg>`;
    case 'low_high_pass':
      return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="316" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <rect x="46" y="34" width="14" height="36" rx="2" fill="#38bdf8"/>
          <rect x="86" y="40" width="14" height="30" rx="2" fill="#10b981"/>
          <rect x="220" y="46" width="8" height="24" rx="2" fill="rgba(239,68,68,0.4)"/>
          <rect x="242" y="42" width="8" height="28" rx="2" fill="rgba(239,68,68,0.4)"/>
          <rect x="264" y="48" width="8" height="22" rx="2" fill="rgba(239,68,68,0.4)"/>
          <path d="M18 24 L175 24 Q205 24 225 68 L302 68" fill="none" stroke="#a855f7" stroke-width="2.5"/>
          <text x="95" y="16" text-anchor="middle" fill="#34d399" font-size="9" font-family="Chakra Petch, sans-serif" font-weight="700">LOWS PASS ✓</text>
          <text x="256" y="16" text-anchor="middle" fill="#fca5a5" font-size="9" font-family="Chakra Petch, sans-serif" font-weight="700">HISS BLOCKED ✕</text>
        </svg>`;
    case 'anc_phase':
      return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="316" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <path d="M18 42 Q48 12 78 42 T138 42" fill="none" stroke="#f97316" stroke-width="2.2"/>
          <path d="M18 42 Q48 72 78 42 T138 42" fill="none" stroke="#22d3ee" stroke-width="2.2" stroke-dasharray="4 3"/>
          <text x="158" y="46" fill="#e2e8f0" font-size="14" font-weight="700">=</text>
          <line x1="184" y1="42" x2="298" y2="42" stroke="#34d399" stroke-width="3"/>
          <text x="78" y="16" text-anchor="middle" fill="#fb923c" font-size="9" font-family="Chakra Petch, sans-serif">NOISE + 180° ANTI-NOISE</text>
          <text x="242" y="28" text-anchor="middle" fill="#34d399" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">INSTANT SILENCE!</text>
        </svg>`;
    case 'overcut':
    default:
      return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="316" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <rect x="90" y="26" width="18" height="44" rx="2" fill="#34d399"/>
          <rect x="135" y="34" width="18" height="36" rx="2" fill="#22d3ee"/>
          <path d="M18 65 L82 65 L120 22 L170 22 L210 65 L302 65" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="5 3"/>
          <text x="160" y="15" text-anchor="middle" fill="#fbbf24" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">KEEP SIGNAL BAND SAFE (≥ 75% INTEGRITY)</text>
        </svg>`;
  }
}

export class ModalManager {
  private root: HTMLDivElement;
  private conceptQueue: ConceptCard[] = [];
  private activeConcept: ConceptCard | null = null;
  private isOpen = false;
  private certificateOpen = false;
  private onModalChange: () => void;

  constructor(container: HTMLElement, onModalChange: () => void) {
    this.root = document.createElement('div');
    this.root.id = 'modal-layer';
    this.root.className = 'modal-layer hidden';
    container.appendChild(this.root);
    this.onModalChange = onModalChange;
  }

  public isConceptOpen(): boolean {
    return this.isOpen && !this.certificateOpen;
  }

  public isCertificateOpen(): boolean {
    return this.certificateOpen;
  }

  public queueConcepts(conceptIds: string[]): void {
    for (const id of conceptIds) {
      const card = CONCEPTS[id];
      if (card && !this.conceptQueue.some((c) => c.id === id) && this.activeConcept?.id !== id) {
        this.conceptQueue.push(card);
      }
    }
    if (!this.isOpen && this.conceptQueue.length > 0) {
      this.showNextConcept();
    }
  }

  private showNextConcept(): void {
    const next = this.conceptQueue.shift();
    if (!next) {
      this.closeAll();
      return;
    }
    this.activeConcept = next;
    this.isOpen = true;
    this.certificateOpen = false;
    this.root.classList.remove('hidden');

    const remainingCount = this.conceptQueue.length;
    const btnLabel = remainingCount > 0 ? 'Next Concept →' : 'Got It — Back to Lab';

    this.root.innerHTML = `
      <div class="modal-card concept-modal" role="dialog" aria-modal="true" aria-labelledby="concept-title">
        <div class="modal-eyebrow">NEW ENGINEERING CONCEPT • ${next.keyTerm}</div>
        <h2 id="concept-title" class="modal-title">${next.title}</h2>
        <div class="modal-subtitle">${next.subtitle}</div>
        <div class="concept-diagram-wrap">
          ${renderConceptDiagramSvg(next.diagramType)}
        </div>
        <div class="concept-blocks">
          <div class="concept-block">
            <div class="concept-block-label">Plain-English Idea</div>
            <p>${next.plainDefinition}</p>
          </div>
          <div class="concept-block">
            <div class="concept-block-label">In the Lab</div>
            <p>${next.howItWorks}</p>
          </div>
          <div class="concept-block real-world">
            <div class="concept-block-label">Real-World Connection</div>
            <p>${next.realWorldExample}</p>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="concept-continue-btn">${btnLabel}</button>
        </div>
      </div>
    `;

    this.root.querySelector('#concept-continue-btn')?.addEventListener('click', () => {
      this.showNextConcept();
    });
    this.onModalChange();
  }

  public showGlossary(): void {
    this.isOpen = true;
    this.certificateOpen = false;
    this.activeConcept = null;
    this.root.classList.remove('hidden');

    const cardsHtml = Object.values(CONCEPTS)
      .map(
        (c) => `
        <div class="glossary-item">
          <div class="glossary-term">${c.keyTerm} — <span>${c.title}</span></div>
          <p class="glossary-def">${c.plainDefinition}</p>
          <p class="glossary-rw"><strong>Real World:</strong> ${c.realWorldExample}</p>
        </div>`
      )
      .join('');

    this.root.innerHTML = `
      <div class="modal-card glossary-modal" role="dialog" aria-modal="true">
        <div class="modal-eyebrow">K–12 SIGNAL PROCESSING REFERENCE</div>
        <h2 class="modal-title">Lab Engineering Glossary</h2>
        <div class="glossary-list">${cardsHtml}</div>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="glossary-close-btn">Close Glossary</button>
        </div>
      </div>
    `;
    this.root.querySelector('#glossary-close-btn')?.addEventListener('click', () => this.closeAll());
    this.onModalChange();
  }

  public showCertificate(
    mission: MissionConfig,
    metrics: SignalMetrics,
    hasNextMission: boolean,
    onNextMission: () => void
  ): void {
    this.isOpen = true;
    this.certificateOpen = true;
    this.activeConcept = null;
    this.conceptQueue = [];
    this.root.classList.remove('hidden');

    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    this.root.innerHTML = `
      <div class="modal-card certificate-modal" role="dialog" aria-modal="true" aria-labelledby="cert-title">
        <div class="cert-frame" style="--crest-accent: ${mission.crestBadgeColor}">
          <div class="cert-header-tag">FOURIER NOISE LAB • OFFICIAL DIGITAL CREST</div>
          <div class="cert-badge-row">
            <img src="assets/crest_badge.png" alt="Digital Engineering Crest Badge" class="cert-badge-img" />
            <div class="cert-title-col">
              <div class="cert-award-label">CERTIFIED SIGNAL ENGINEER</div>
              <h2 id="cert-title" class="cert-crest-title">${mission.crestTitle}</h2>
              <div class="cert-mission-name">Mission ${mission.number}: ${mission.title}</div>
            </div>
          </div>

          <div class="cert-skill-box">
            <div class="cert-skill-label">REAL-WORLD SKILL MASTERED</div>
            <div class="cert-skill-val">${mission.crestSkill}</div>
            <div class="cert-context">${mission.realWorldContext}</div>
          </div>

          <div class="cert-stats-grid">
            <div class="cert-stat">
              <span class="cert-stat-label">Signal Clarity</span>
              <span class="cert-stat-value">${metrics.clarity}%</span>
            </div>
            <div class="cert-stat">
              <span class="cert-stat-label">Noise Cut</span>
              <span class="cert-stat-value">-${metrics.noiseReductionDb.toFixed(1)} dB</span>
            </div>
            <div class="cert-stat">
              <span class="cert-stat-label">Signal Integrity</span>
              <span class="cert-stat-value">${metrics.signalIntegrity}%</span>
            </div>
            <div class="cert-stat">
              <span class="cert-stat-label">Certified On</span>
              <span class="cert-stat-value cert-date">${dateStr}</span>
            </div>
          </div>
        </div>

        <div class="modal-actions cert-actions">
          <button type="button" class="btn-secondary" id="cert-print-btn">Print / Save Crest</button>
          <button type="button" class="btn-secondary" id="cert-stay-btn">Keep Experimenting</button>
          ${
            hasNextMission
              ? '<button type="button" class="btn-primary" id="cert-next-btn">Next Lab Mission →</button>'
              : '<button type="button" class="btn-primary" id="cert-next-btn">Lab Complete! Replay</button>'
          }
        </div>
      </div>
    `;

    this.root.querySelector('#cert-print-btn')?.addEventListener('click', () => {
      window.print();
    });
    this.root.querySelector('#cert-stay-btn')?.addEventListener('click', () => {
      this.closeAll();
    });
    this.root.querySelector('#cert-next-btn')?.addEventListener('click', () => {
      this.closeAll();
      onNextMission();
    });
    this.onModalChange();
  }

  public closeAll(): void {
    this.isOpen = false;
    this.certificateOpen = false;
    this.activeConcept = null;
    this.conceptQueue = [];
    this.root.classList.add('hidden');
    this.root.innerHTML = '';
    this.onModalChange();
  }
}
