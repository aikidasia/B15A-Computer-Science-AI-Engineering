import { hasLink } from './simulation';
import {
  AeroMetrics,
  AeroParams,
  AiVisionMetrics,
  AiVisionParams,
  HardwareMetrics,
  HardwareParams,
  MeshLink,
  MeshMetrics,
  PcbPowerMode,
  StationId,
} from './types';

export interface StationUIState {
  activeStation: StationId;
  verified: Record<StationId, boolean>;
  hw: HardwareParams;
  hwMetrics: HardwareMetrics;
  aero: AeroParams;
  aeroMetrics: AeroMetrics;
  ai: AiVisionParams;
  aiMetrics: AiVisionMetrics;
  meshLinks: MeshLink[];
  meshMetrics: MeshMetrics;
  dropoutNodeId: string | null;
  allVerified: boolean;
  isFlying: boolean;
}

export interface StationUICallbacks {
  onHardwareChange: (patch: Partial<HardwareParams>) => void;
  onAeroChange: (patch: Partial<AeroParams>) => void;
  onAiChange: (patch: Partial<AiVisionParams>) => void;
  onToggleLink: (a: string, b: string) => void;
  onToggleDropout: (nodeId: string) => void;
  onVerifyStation: (station: StationId) => void;
  onLaunchFleet: () => void;
  onShowTerm: (termId: string, anchor: HTMLElement) => void;
  onHideTerm: () => void;
  onAskMentor: () => void;
}

function term(id: string, label: string): string {
  return `<button type="button" class="term-link" data-term="${id}">${label}</button>`;
}

const QUICK_MESH_LINKS: Array<{ a: string; b: string; label: string }> = [
  { a: 'base', b: 'relay_n', label: 'Base ↔ North Buoy' },
  { a: 'base', b: 'relay_s', label: 'Base ↔ South Buoy' },
  { a: 'relay_n', b: 'c_harbor', label: 'North ↔ Harbor' },
  { a: 'relay_s', b: 'c_cove', label: 'South ↔ Coral Cove' },
  { a: 'relay_s', b: 'c_ridge', label: 'South ↔ Beacon Ridge' },
  { a: 'c_harbor', b: 'c_ridge', label: 'Harbor ↔ Beacon' },
  { a: 'c_ridge', b: 'c_cove', label: 'Beacon ↔ Coral Cove' },
  { a: 'relay_n', b: 'c_ridge', label: 'North ↔ Beacon' },
];

export class StationUI {
  private container: HTMLElement;
  private cb: StationUICallbacks;

  constructor(container: HTMLElement, cb: StationUICallbacks) {
    this.container = container;
    this.cb = cb;

    this.container.addEventListener('input', this.handleInput);
    this.container.addEventListener('click', this.handleClick);
    this.container.addEventListener('pointerover', this.handlePointerOver);
    this.container.addEventListener('pointerout', this.handlePointerOut);
  }

  private handleInput = (ev: Event): void => {
    const el = ev.target as HTMLInputElement;
    if (!el || el.tagName !== 'INPUT') return;
    const val = Number(el.value);
    switch (el.id) {
      case 'ctrl-battery':
        this.cb.onHardwareChange({ batteryMah: val });
        break;
      case 'ctrl-payload':
        this.cb.onHardwareChange({ payloadKg: val });
        break;
      case 'ctrl-wingspan':
        this.cb.onAeroChange({ wingspanM: val });
        break;
      case 'ctrl-airfoil':
        this.cb.onAeroChange({ airfoilAngleDeg: val });
        break;
      case 'ctrl-speed':
        this.cb.onAeroChange({ cruiseSpeedKts: val });
        break;
      case 'ctrl-conf':
        this.cb.onAiChange({ confidenceThreshold: val });
        break;
      case 'ctrl-lowlight':
        this.cb.onAiChange({ lowLightSamplePct: val });
        break;
    }
  };

  private handleClick = (ev: MouseEvent): void => {
    const target = (ev.target as HTMLElement)?.closest('button') as HTMLElement | null;
    if (!target) return;

    if (target.dataset.term) {
      this.cb.onShowTerm(target.dataset.term, target);
      return;
    }
    if (target.dataset.pcb) {
      this.cb.onHardwareChange({ pcbPowerMode: target.dataset.pcb as PcbPowerMode });
      return;
    }
    if (target.id === 'btn-toggle-thermal') {
      this.cb.onAiChange({ thermalFusion: target.dataset.on !== 'true' });
      return;
    }
    if (target.dataset.linkA && target.dataset.linkB) {
      this.cb.onToggleLink(target.dataset.linkA, target.dataset.linkB);
      return;
    }
    if (target.dataset.dropout) {
      this.cb.onToggleDropout(target.dataset.dropout);
      return;
    }
    if (target.dataset.verify) {
      this.cb.onVerifyStation(Number(target.dataset.verify) as StationId);
      return;
    }
    if (target.id === 'btn-panel-launch') {
      this.cb.onLaunchFleet();
      return;
    }
    if (target.id === 'btn-station-help') {
      this.cb.onAskMentor();
    }
  };

  private handlePointerOver = (ev: PointerEvent): void => {
    if (ev.pointerType === 'touch') return;
    const t = (ev.target as HTMLElement)?.closest('[data-term]') as HTMLElement | null;
    if (t?.dataset.term) {
      this.cb.onShowTerm(t.dataset.term, t);
    }
  };

  private handlePointerOut = (ev: PointerEvent): void => {
    if (ev.pointerType === 'touch') return;
    const t = (ev.target as HTMLElement)?.closest('[data-term]') as HTMLElement | null;
    if (t) {
      this.cb.onHideTerm();
    }
  };

  public render(state: StationUIState): void {
    const s = state.activeStation;
    const isVerified = state.verified[s];

    let bodyHtml = '';
    if (s === 1) bodyHtml = this.renderHardware(state);
    else if (s === 2) bodyHtml = this.renderAero(state);
    else if (s === 3) bodyHtml = this.renderAi(state);
    else bodyHtml = this.renderMesh(state);

    const launchBtn = state.allVerified
      ? `<button id="btn-panel-launch" class="btn-primary btn-emerald" type="button" ${
          state.isFlying ? 'disabled' : ''
        }>${state.isFlying ? 'FLEET IN FLIGHT...' : '▶ LAUNCH AUTONOMOUS FLEET'}</button>`
      : '';

    const verifyLabel = isVerified
      ? `✓ STATION 0${s} VERIFIED (RE-CHECK)`
      : `VERIFY & LOCK STATION 0${s}`;

    this.container.innerHTML = `
      ${bodyHtml}
      <div class="station-footer">
        <button class="btn-primary" data-verify="${s}" type="button" ${
          state.isFlying ? 'disabled' : ''
        }>${verifyLabel}</button>
        ${launchBtn}
      </div>
    `;
  }

  private renderHardware(st: StationUIState): string {
    const { hw, hwMetrics: m } = st;
    const weightStatus = m.totalWeightKg > m.maxTakeoffKg ? 'bad' : 'ok';
    const powerStatus = m.powerBudgetWh < 140 ? 'warn' : 'ok';
    const payloadStatus = hw.payloadKg < 1.2 ? 'warn' : 'ok';
    const pcbStatus = m.aiComputeReady ? 'ok' : 'warn';

    return `
      <div class="station-head">
        <div>
          <div class="station-kicker">STATION 01 · HARDWARE</div>
          <h2 class="station-title">PCB &amp; Battery Sizing</h2>
        </div>
        <button id="btn-station-help" class="icon-btn" type="button" title="Station Guide">i</button>
      </div>
      <p class="station-goal">
        Balance ${term('lipo', 'LiPo battery')} energy, ${term('pcb', 'PCB')} power draw, and medical ${term('payload', 'payload')} without exceeding takeoff weight.
      </p>

      <div class="ctrl-group">
        <div class="ctrl-card ${m.bottleneck === 'battery' || m.bottleneck === 'weight' ? 'is-bottleneck' : ''}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-battery">LiPo Battery Capacity</label>
            <span class="ctrl-val">${hw.batteryMah.toLocaleString()} mAh (${m.batteryWh} Wh)</span>
          </div>
          <input id="ctrl-battery" type="range" min="4000" max="12000" step="250" value="${hw.batteryMah}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === 'pcb' ? 'is-bottleneck' : ''}">
          <div class="ctrl-row">
            <span class="ctrl-label">${term('pcb', 'PCB')} Avionics Power Profile</span>
            <span class="ctrl-val">${m.pcbWatts} W</span>
          </div>
          <div class="seg-group">
            <button type="button" class="seg-btn ${hw.pcbPowerMode === 'eco' ? 'is-selected' : ''}" data-pcb="eco">
              Eco<small>38W · No AI</small>
            </button>
            <button type="button" class="seg-btn ${hw.pcbPowerMode === 'balanced' ? 'is-selected' : ''}" data-pcb="balanced">
              Balanced<small>56W · AI Ready</small>
            </button>
            <button type="button" class="seg-btn ${hw.pcbPowerMode === 'overclock' ? 'is-selected' : ''}" data-pcb="overclock">
              Overclock<small>82W · Max</small>
            </button>
          </div>
        </div>

        <div class="ctrl-card ${m.bottleneck === 'payload' || m.bottleneck === 'weight' ? 'is-bottleneck' : ''}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-payload">Medical Aid Payload</label>
            <span class="ctrl-val">${hw.payloadKg.toFixed(1)} kg</span>
          </div>
          <input id="ctrl-payload" type="range" min="0.8" max="2.2" step="0.1" value="${hw.payloadKg}" />
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box ${weightStatus}">
          <div class="metric-name"><span>Takeoff Weight</span><span>Max ${m.maxTakeoffKg.toFixed(1)} kg</span></div>
          <div class="metric-val">${m.totalWeightKg.toFixed(2)} kg</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${Math.min(100, (m.totalWeightKg / 5) * 100)}%"></div></div>
        </div>
        <div class="metric-box ${powerStatus}">
          <div class="metric-name"><span>Power Budget</span><span>Min 140 Wh</span></div>
          <div class="metric-val">${m.powerBudgetWh} Wh</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${Math.min(100, (m.powerBudgetWh / 220) * 100)}%"></div></div>
        </div>
        <div class="metric-box ${payloadStatus}">
          <div class="metric-name"><span>Aid Kit Capacity</span><span>Min 1.2 kg</span></div>
          <div class="metric-val">${hw.payloadKg >= 1.2 ? '3 / 3 Kits' : 'Understocked'}</div>
        </div>
        <div class="metric-box ${pcbStatus}">
          <div class="metric-name"><span>AI Compute Bus</span><span>Station 03</span></div>
          <div class="metric-val">${m.aiComputeReady ? 'ONLINE' : 'LOW PWR'}</div>
        </div>
      </div>
    `;
  }

  private renderAero(st: StationUIState): string {
    const { aero, aeroMetrics: m, hwMetrics } = st;
    const stabStatus = m.flightStability >= 78 ? 'ok' : 'warn';
    const rangeStatus = m.rangeEfficiency >= 75 ? 'ok' : 'warn';
    const ldStatus = m.stallRisk ? 'bad' : m.liftToDrag >= 11 ? 'ok' : 'warn';

    // Mini SVG airfoil angle diagram
    const angleRad = (-aero.airfoilAngleDeg * Math.PI) / 180;
    const cx = 115;
    const cy = 32;
    const x1 = cx - Math.cos(angleRad) * 42;
    const y1 = cy - Math.sin(angleRad) * 42;
    const x2 = cx + Math.cos(angleRad) * 42;
    const y2 = cy + Math.sin(angleRad) * 42;

    return `
      <div class="station-head">
        <div>
          <div class="station-kicker">STATION 02 · AERODYNAMICS</div>
          <h2 class="station-title">Wing Efficiency</h2>
        </div>
        <button id="btn-station-help" class="icon-btn" type="button" title="Station Guide">i</button>
      </div>
      <div class="flow-in-bar">
        <span class="flow-chip">FROM 01 ➜ ${hwMetrics.powerBudgetWh} Wh</span>
        <span class="flow-chip">WEIGHT ${hwMetrics.totalWeightKg.toFixed(2)} kg</span>
      </div>
      <p class="station-goal">
        Tune ${term('airfoil', 'airfoil angle')} and wingspan for high ${term('liftToDrag', 'Lift-to-Drag')} without stalling in 35-knot typhoon gusts.
      </p>

      <div class="diagram-box">
        <svg viewBox="0 0 230 62" width="100%" height="56" aria-label="Airfoil angle preview">
          <line x1="12" y1="32" x2="218" y2="32" stroke="rgba(148,163,184,0.25)" stroke-dasharray="4 4" />
          <line x1="18" y1="18" x2="54" y2="18" stroke="#38bdf8" stroke-width="1.5" />
          <line x1="18" y1="44" x2="54" y2="44" stroke="#38bdf8" stroke-width="1.5" />
          <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
                stroke="${m.stallRisk ? '#fb7185' : '#34d399'}" stroke-width="7" stroke-linecap="round" />
          <text x="172" y="20" fill="${m.stallRisk ? '#fb7185' : '#7dd3fc'}" font-size="10" font-family="Space Mono, monospace">
            ${m.stallRisk ? 'STALL!' : `AoA ${aero.airfoilAngleDeg}°`}
          </text>
          <text x="172" y="48" fill="#94a3b8" font-size="10" font-family="Space Mono, monospace">L/D ${m.liftToDrag}</text>
        </svg>
        <div class="diagram-caption">
          <span>Wind Tunnel Preview (35 kt Gusts)</span>
          <span>Est. Range: ${m.estimatedRangeKm} km</span>
        </div>
      </div>

      <div class="ctrl-group">
        <div class="ctrl-card ${m.bottleneck === 'stability' || m.bottleneck === 'range' ? 'is-bottleneck' : ''}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-wingspan">Wingspan</label>
            <span class="ctrl-val">${aero.wingspanM.toFixed(1)} m</span>
          </div>
          <input id="ctrl-wingspan" type="range" min="1.2" max="2.6" step="0.1" value="${aero.wingspanM}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === 'airfoil' ? 'is-bottleneck' : ''}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-airfoil">${term('airfoil', 'Airfoil Angle')}</label>
            <span class="ctrl-val">${aero.airfoilAngleDeg}°</span>
          </div>
          <input id="ctrl-airfoil" type="range" min="2" max="14" step="1" value="${aero.airfoilAngleDeg}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === 'stability' || m.bottleneck === 'range' ? 'is-bottleneck' : ''}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-speed">Cruise Airspeed</label>
            <span class="ctrl-val">${aero.cruiseSpeedKts} kts</span>
          </div>
          <input id="ctrl-speed" type="range" min="24" max="52" step="2" value="${aero.cruiseSpeedKts}" />
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box ${stabStatus}">
          <div class="metric-name"><span>Gust Stability</span><span>Min 78%</span></div>
          <div class="metric-val">${m.flightStability}%</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${m.flightStability}%"></div></div>
        </div>
        <div class="metric-box ${rangeStatus}">
          <div class="metric-name"><span>Range Efficiency</span><span>Min 75%</span></div>
          <div class="metric-val">${m.rangeEfficiency}%</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${m.rangeEfficiency}%"></div></div>
        </div>
        <div class="metric-box ${ldStatus}" style="grid-column: span 2;">
          <div class="metric-name"><span>${term('liftToDrag', 'Lift-to-Drag Ratio')}</span><span>${m.stallRisk ? 'STALL WARNING' : 'LAMINAR FLOW'}</span></div>
          <div class="metric-val">${m.liftToDrag} : 1</div>
        </div>
      </div>
    `;
  }

  private renderAi(st: StationUIState): string {
    const { ai, aiMetrics: m, aeroMetrics } = st;
    const lowStatus = m.lowLightAccuracy >= 85 ? 'ok' : 'bad';
    const dayStatus = m.daylightAccuracy >= 85 ? 'ok' : 'warn';
    const faStatus = m.falseAlarmRate <= 12 ? 'ok' : 'warn';
    const dayPct = 100 - ai.lowLightSamplePct;

    return `
      <div class="station-head">
        <div>
          <div class="station-kicker">STATION 03 · AI VISION</div>
          <h2 class="station-title">CNN Survivor Audit</h2>
        </div>
        <button id="btn-station-help" class="icon-btn" type="button" title="Station Guide">i</button>
      </div>
      <div class="flow-in-bar">
        <span class="flow-chip">FROM 02 ➜ STAB ${aeroMetrics.flightStability}%</span>
        <span class="flow-chip">EFF ${aeroMetrics.rangeEfficiency}%</span>
      </div>
      <p class="station-goal">
        Audit the ${term('cnn', 'CNN')} training dataset to eliminate ${term('lowLightBias', 'low-light bias')} so survivors under dark storm clouds are detected accurately.
      </p>

      <div class="ctrl-group">
        <div class="ctrl-card ${m.bottleneck === 'bias' || m.bottleneck === 'daylight' ? 'is-bottleneck' : ''}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-lowlight">Training Data: Low-Light Share</label>
            <span class="ctrl-val">${ai.lowLightSamplePct}% Storm / ${dayPct}% Day</span>
          </div>
          <input id="ctrl-lowlight" type="range" min="10" max="70" step="5" value="${ai.lowLightSamplePct}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === 'falseAlarm' || m.bottleneck === 'daylight' ? 'is-bottleneck' : ''}">
          <div class="ctrl-row">
            <label class="ctrl-label" for="ctrl-conf">CNN Confidence Threshold</label>
            <span class="ctrl-val">${ai.confidenceThreshold.toFixed(2)}</span>
          </div>
          <input id="ctrl-conf" type="range" min="0.35" max="0.95" step="0.05" value="${ai.confidenceThreshold}" />
        </div>

        <div class="ctrl-card ${m.bottleneck === 'bias' && !ai.thermalFusion ? 'is-bottleneck' : ''}">
          <button id="btn-toggle-thermal" class="toggle-btn ${ai.thermalFusion ? 'is-on' : ''}" data-on="${ai.thermalFusion}" type="button">
            <span>IR Thermal + Visual Fusion</span>
            <span class="mono">${ai.thermalFusion ? 'ENABLED ✓' : 'OFF'}</span>
          </button>
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box ${lowStatus}">
          <div class="metric-name"><span>Low-Light Acc.</span><span>Min 85%</span></div>
          <div class="metric-val">${m.lowLightAccuracy}%</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${m.lowLightAccuracy}%"></div></div>
        </div>
        <div class="metric-box ${dayStatus}">
          <div class="metric-name"><span>Daylight Acc.</span><span>Min 85%</span></div>
          <div class="metric-val">${m.daylightAccuracy}%</div>
          <div class="metric-bar"><div class="metric-bar-fill" style="width:${m.daylightAccuracy}%"></div></div>
        </div>
        <div class="metric-box ${faStatus}">
          <div class="metric-name"><span>False Alarms</span><span>Max 12%</span></div>
          <div class="metric-val">${m.falseAlarmRate}%</div>
        </div>
        <div class="metric-box ${m.passed ? 'ok' : 'warn'}">
          <div class="metric-name"><span>Bias Gap</span><span>Target ≤10%</span></div>
          <div class="metric-val">${m.biasGap}%</div>
        </div>
      </div>
    `;
  }

  private renderMesh(st: StationUIState): string {
    const { meshLinks, meshMetrics: m, aiMetrics, dropoutNodeId } = st;
    const connStatus = m.connectedCommunities === m.totalCommunities ? 'ok' : 'bad';
    const redStatus = m.redundantPaths ? 'ok' : 'warn';

    const quickBtns = QUICK_MESH_LINKS.map((item) => {
      const linked = hasLink(meshLinks, item.a, item.b);
      return `<button type="button" class="mesh-btn ${linked ? 'is-linked' : ''}" data-link-a="${item.a}" data-link-b="${item.b}">
        <span>${item.label}</span>
        <span>${linked ? 'ON' : '+'}</span>
      </button>`;
    }).join('');

    return `
      <div class="station-head">
        <div>
          <div class="station-kicker">STATION 04 · MESH NETWORK</div>
          <h2 class="station-title">Resilient Packet Routing</h2>
        </div>
        <button id="btn-station-help" class="icon-btn" type="button" title="Station Guide">i</button>
      </div>
      <div class="flow-in-bar">
        <span class="flow-chip">FROM 03 ➜ AI ACC ${aiMetrics.detectionAccuracy}%</span>
        <span class="flow-chip">LINKS ${m.linkCount}/${m.maxLinks}</span>
      </div>
      <p class="station-goal">
        Tap two nodes on the map (or buttons below) to build a ${term('meshRouting', 'mesh network')} with ${term('redundancy', 'redundant paths')} that survives any buoy dropout.
      </p>

      <div class="ctrl-card ${!m.redundantPaths ? 'is-bottleneck' : ''}">
        <div class="ctrl-row">
          <span class="ctrl-label">Radio Links (Tap to Toggle)</span>
          <span class="ctrl-val">${m.linkCount} / ${m.maxLinks}</span>
        </div>
        <div class="quick-links">${quickBtns}</div>
      </div>

      <div class="ctrl-card">
        <div class="ctrl-row">
          <span class="ctrl-label">Storm Fault Test (Simulate Dropout)</span>
          <span class="ctrl-val">${dropoutNodeId ? 'TESTING' : 'NORMAL'}</span>
        </div>
        <div class="quick-links">
          <button type="button" class="btn-amber btn-sm ${dropoutNodeId === 'relay_n' ? 'is-active' : ''}" data-dropout="relay_n">
            ${dropoutNodeId === 'relay_n' ? 'Restore North Buoy' : 'Drop North Buoy'}
          </button>
          <button type="button" class="btn-amber btn-sm ${dropoutNodeId === 'relay_s' ? 'is-active' : ''}" data-dropout="relay_s">
            ${dropoutNodeId === 'relay_s' ? 'Restore South Buoy' : 'Drop South Buoy'}
          </button>
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box ${connStatus}">
          <div class="metric-name"><span>Communities</span><span>Target 3/3</span></div>
          <div class="metric-val">${m.connectedCommunities} / ${m.totalCommunities}</div>
        </div>
        <div class="metric-box ${redStatus}">
          <div class="metric-name"><span>Backup Paths</span><span>Fault Tolerant</span></div>
          <div class="metric-val">${m.redundantPaths ? 'RESILIENT ✓' : 'FRAGILE'}</div>
        </div>
      </div>
    `;
  }
}
