import { GameAudio } from '../audio';
import {
  CONCEPTS,
  getMission,
  LAYER_ORDER,
  LAYERS,
  MISSIONS,
  SAFE_MAX_C,
  SAFE_MIN_C,
  TARGET_MAX_C,
  TARGET_MIN_C,
} from '../data';
import { OrbitScene } from '../scenes/OrbitScene';
import { ThermalSim } from '../simulation';
import { GameStorage } from '../storage';
import { ConceptCard, LayerId } from '../types';

export class HudController {
  private root: HTMLElement;
  private sim: ThermalSim;
  private scene: OrbitScene;
  private audio: GameAudio;
  private storage: GameStorage;

  private activeModal: 'none' | 'concept' | 'missions' | 'glossary' | 'result' = 'none';
  private activeConcept: ConceptCard | null = null;
  private wasPlayingBeforeModal = false;

  // Drag-and-drop state
  private draggingLayer: LayerId | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private dragGhostEl: HTMLElement | null = null;

  // Cached DOM references for fast 15Hz telemetry updates
  private tempValEl: HTMLElement | null = null;
  private fulcrumBeamEl: HTMLElement | null = null;
  private fulcrumPuckEl: HTMLElement | null = null;
  private envPillEl: HTMLElement | null = null;
  private orbitMarkerEl: HTMLElement | null = null;
  private orbitPctEl: HTMLElement | null = null;
  private scoreValEl: HTMLElement | null = null;
  private stabilityBarEl: HTMLElement | null = null;
  private stabilityValEl: HTMLElement | null = null;
  private integrityBarEl: HTMLElement | null = null;
  private integrityValEl: HTMLElement | null = null;
  private fluxSolarEl: HTMLElement | null = null;
  private fluxCoolEl: HTMLElement | null = null;
  private fluxRadEl: HTMLElement | null = null;
  private fluxNetEl: HTMLElement | null = null;
  private coachBannerEl: HTMLElement | null = null;
  private lastStackKey = '';
  private lastTutorialStep = -99;

  constructor(
    root: HTMLElement,
    sim: ThermalSim,
    scene: OrbitScene,
    audio: GameAudio,
    storage: GameStorage
  ) {
    this.root = root;
    this.sim = sim;
    this.scene = scene;
    this.audio = audio;
    this.storage = storage;

    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  renderAll(): void {
    const s = this.sim.state;
    this.root.innerHTML = '';

    if (s.screen === 'title') {
      if (this.activeModal === 'missions') {
        this.renderActiveModal();
      } else {
        this.renderTitleScreen();
      }
      return;
    }

    if (this.activeModal !== 'none') {
      this.renderActiveModal();
      return;
    }

    this.renderPlayingHud();
    this.syncLiveTelemetry();
  }

  private renderTitleScreen(): void {
    const patchesEarned = this.storage.data.earnedPatchIds.length;
    const totalMissions = MISSIONS.length;
    const nextMissionId = Math.min(
      totalMissions,
      Math.max(...this.storage.data.unlockedMissionIds, 1)
    );

    const overlay = document.createElement('div');
    overlay.className = 'title-overlay';
    overlay.innerHTML = `
      <div class="title-header">
        <div class="title-kicker">Aerospace Thermal Engineering Lab</div>
        <h1 class="title-main">ORBIT SUIT <span>ARCHITECT</span></h1>
        <p class="title-sub">
          Stack reflective gold Mylar, micrometeoroid Kevlar, and water-sublimator loops to hold an EVA space suit near 21°C across sun-to-eclipse swings.
        </p>
      </div>
      <div class="title-footer">
        <div class="title-cta-row">
          <button class="btn-primary" id="btn-launch">Launch Mission ${nextMissionId}</button>
          <button class="btn-secondary" id="btn-select-mission">Missions (${patchesEarned}/${totalMissions})</button>
        </div>
        <div class="patch-strip">
          <span>Engineering Patches Earned: <strong>${patchesEarned} / ${totalMissions}</strong></span>
          <span>•</span>
          <span>Target Core Temp: <strong>21.0°C</strong></span>
        </div>
      </div>
    `;
    this.root.appendChild(overlay);

    overlay.querySelector('#btn-launch')?.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.startMission(nextMissionId);
    });
    overlay.querySelector('#btn-select-mission')?.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.openModal('missions');
    });
  }

  startMission(missionId: number): void {
    this.activeModal = 'none';
    this.activeConcept = null;
    this.lastStackKey = '';
    this.lastTutorialStep = -99;
    this.sim.loadMission(missionId, true);
    this.renderAll();

    // For Missions 2-4, automatically open the new hazard/system briefing; Mission 1 uses the live interactive tutorial coach first
    const mission = getMission(missionId);
    if (!mission.isTutorial && this.storage.markConceptSeen(mission.introConceptId)) {
      this.triggerConcept(mission.introConceptId, true);
    }
  }

  triggerConcept(conceptId: string, force = false): void {
    const card = CONCEPTS[conceptId];
    if (!card) return;
    if (!force && !this.storage.markConceptSeen(conceptId)) return;
    if (this.activeModal !== 'none') return;

    this.activeConcept = card;
    this.audio.playPopup();
    this.openModal('concept');
  }

  showMissionResult(victory: boolean): void {
    if (victory) {
      this.audio.playSuccess();
      this.storage.recordMissionWin(this.sim.state.missionId, this.sim.state.score);
    } else {
      this.audio.playFail();
    }
    this.activeModal = 'result';
    this.renderAll();
  }

  dismissModal(): void {
    if (this.activeModal === 'none') return;
    this.activeModal = 'none';
    this.activeConcept = null;
    if (this.wasPlayingBeforeModal && this.sim.state.screen === 'paused') {
      this.sim.resume();
    }
    this.wasPlayingBeforeModal = false;
    this.renderAll();
  }

  private openModal(kind: HudController['activeModal']): void {
    if (this.sim.state.screen === 'playing') {
      this.wasPlayingBeforeModal = true;
      this.sim.pause();
    } else {
      this.wasPlayingBeforeModal = false;
    }
    this.activeModal = kind;
    this.renderAll();
  }

  private renderPlayingHud(): void {
    const s = this.sim.state;
    const mission = this.sim.mission;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;

    // 1. Top Bar: Mission Orbit + Thermal Balance Fulcrum + Utility Buttons
    const topBar = document.createElement('div');
    topBar.className = 'hud-top';

    const segHtml = mission.timeline
      .map((seg) => {
        const pct = (seg.durationSec / s.totalDurationSec) * 100;
        return `<div class="orbit-seg orbit-seg-${seg.kind}" style="width:${pct.toFixed(1)}%"></div>`;
      })
      .join('');

    topBar.innerHTML = `
      <div class="panel mission-panel interactive">
        <div class="mission-row">
          <div class="mission-title">${mission.code}: ${mission.name}</div>
          <div class="env-pill env-${s.phaseKind}" id="hud-env-pill">${s.phaseLabel}</div>
        </div>
        <div class="orbit-track" aria-label="Orbital phase progress">
          ${segHtml}
          <div class="orbit-marker" id="hud-orbit-marker" style="left:0%"></div>
        </div>
        <div class="orbit-meta">
          <span id="hud-orbit-pct">Orbit 0%</span>
          <span>Score: <strong id="hud-score">0</strong></span>
        </div>
      </div>

      <div class="panel fulcrum-panel interactive">
        <div class="temp-readout-row">
          <span class="temp-label">Suit Core</span>
          <span class="temp-value" id="hud-temp-val">21.0°C</span>
          <span class="temp-target">Goal: 21°C</span>
        </div>
        <div class="fulcrum-stage" aria-label="Thermal balance fulcrum">
          <div class="fulcrum-beam-wrap" id="hud-fulcrum-beam">
            <div class="fulcrum-beam"></div>
            <div class="fulcrum-puck" id="hud-fulcrum-puck"></div>
          </div>
          <div class="fulcrum-pivot"></div>
        </div>
        <div class="fulcrum-ends">
          <span class="cold-lbl">FREEZE (&lt;10°C)</span>
          <span class="ok-lbl">18–24°C IDEAL</span>
          <span class="hot-lbl">OVERHEAT (&gt;34°C)</span>
        </div>
      </div>

      <div class="hud-controls interactive">
        <button class="icon-btn ${s.screen === 'paused' ? 'active' : ''}" id="btn-pause" title="Pause or Resume">${s.screen === 'paused' ? 'PLAY' : 'PAUSE'}</button>
        <button class="icon-btn ${s.timeScale === 2 ? 'active' : ''}" id="btn-speed" title="Toggle simulation speed">${s.timeScale}×</button>
        <button class="icon-btn" id="btn-glossary" title="Engineering Field Guide">GUIDE</button>
        <button class="icon-btn" id="btn-missions" title="Mission Select">MISSIONS</button>
        <button class="icon-btn ${this.audio.isMuted() ? 'active' : ''}" id="btn-mute" title="Toggle Audio">${this.audio.isMuted() ? 'MUTED' : 'AUDIO'}</button>
      </div>
    `;
    this.root.appendChild(topBar);

    // Tutorial Coach Banner (Mission 1)
    if (mission.isTutorial && s.tutorialStep >= 0) {
      const coach = document.createElement('div');
      coach.className = 'coach-banner interactive';
      coach.id = 'hud-coach-banner';
      this.root.appendChild(coach);
      this.coachBannerEl = coach;
      this.lastTutorialStep = -99;
    } else {
      this.coachBannerEl = null;
    }

    // 2. Middle Right: Installed Suit Cutaway Stack + Telemetry Bars
    const mid = document.createElement('div');
    mid.className = 'hud-mid';
    mid.innerHTML = `
      <div class="panel stack-panel interactive">
        <div class="stack-header">
          <span>Suit Cutaway Stack</span>
          <span id="hud-slot-count">${s.layers.length}/${s.maxLayers}</span>
        </div>
        <div class="stack-slots" id="hud-stack-slots"></div>
        <div class="telemetry-bars">
          <div class="bar-row">
            <div class="bar-labels"><span>Thermal Comfort</span><strong id="hud-stab-val">100%</strong></div>
            <div class="bar-track"><div class="bar-fill bar-stability" id="hud-stab-bar" style="width:100%"></div></div>
          </div>
          <div class="bar-row">
            <div class="bar-labels"><span>Suit Integrity</span><strong id="hud-int-val">100%</strong></div>
            <div class="bar-track"><div class="bar-fill bar-integrity" id="hud-int-bar" style="width:100%"></div></div>
          </div>
        </div>
        <div class="flux-grid">
          <div class="flux-item"><span>Body</span><strong class="flux-pos">+120W</strong></div>
          <div class="flux-item"><span>Solar</span><strong class="flux-pos" id="hud-flux-solar">+0W</strong></div>
          <div class="flux-item"><span>Cooling</span><strong class="flux-neg" id="hud-flux-cool">-0W</strong></div>
          <div class="flux-item"><span>Space Rad</span><strong class="flux-neg" id="hud-flux-rad">-0W</strong></div>
          <div class="flux-item" style="grid-column:1/-1;border-top:1px solid rgba(255,255,255,0.08);padding-top:3px;">
            <span>Net Heat Flow</span><strong id="hud-flux-net">0 W</strong>
          </div>
        </div>
      </div>
    `;
    this.root.appendChild(mid);

    // 3. Bottom Component Dock
    const bottom = document.createElement('div');
    bottom.className = 'hud-bottom';
    const dock = document.createElement('div');
    dock.className = 'panel layer-dock interactive';

    for (const layerId of LAYER_ORDER) {
      const spec = LAYERS[layerId];
      const unlocked = mission.unlockedLayers.includes(layerId);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `layer-card${unlocked ? '' : ' locked'}`;
      card.dataset.layerId = layerId;
      card.innerHTML = `
        <img src="${spec.icon}" alt="${spec.name}" draggable="false" />
        <div class="layer-card-text">
          <div class="layer-card-name">${spec.shortName}</div>
          <div class="layer-card-effect">${unlocked ? spec.effectLabel : 'Unlocks in later EVA'}</div>
          <div class="layer-card-action">${unlocked ? (isTouch ? 'Tap or Drag to Suit' : 'Drag or Click +Add') : 'Locked'}</div>
        </div>
      `;

      if (unlocked) {
        card.addEventListener('pointerdown', (ev) => this.onLayerCardPointerDown(ev, layerId));
      }
      dock.appendChild(card);
    }

    bottom.appendChild(dock);
    this.root.appendChild(bottom);

    // Cache fast-update refs
    this.tempValEl = topBar.querySelector('#hud-temp-val');
    this.fulcrumBeamEl = topBar.querySelector('#hud-fulcrum-beam');
    this.fulcrumPuckEl = topBar.querySelector('#hud-fulcrum-puck');
    this.envPillEl = topBar.querySelector('#hud-env-pill');
    this.orbitMarkerEl = topBar.querySelector('#hud-orbit-marker');
    this.orbitPctEl = topBar.querySelector('#hud-orbit-pct');
    this.scoreValEl = topBar.querySelector('#hud-score');
    this.stabilityBarEl = mid.querySelector('#hud-stab-bar');
    this.stabilityValEl = mid.querySelector('#hud-stab-val');
    this.integrityBarEl = mid.querySelector('#hud-int-bar');
    this.integrityValEl = mid.querySelector('#hud-int-val');
    this.fluxSolarEl = mid.querySelector('#hud-flux-solar');
    this.fluxCoolEl = mid.querySelector('#hud-flux-cool');
    this.fluxRadEl = mid.querySelector('#hud-flux-rad');
    this.fluxNetEl = mid.querySelector('#hud-flux-net');

    // Wire utility buttons
    topBar.querySelector('#btn-pause')?.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      if (this.sim.state.screen === 'playing') this.sim.pause();
      else if (this.sim.state.screen === 'paused') this.sim.resume();
      this.renderAll();
    });
    topBar.querySelector('#btn-speed')?.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.sim.setTimeScale(this.sim.state.timeScale === 1 ? 2 : 1);
      this.renderAll();
    });
    topBar.querySelector('#btn-glossary')?.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.openModal('glossary');
    });
    topBar.querySelector('#btn-missions')?.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.openModal('missions');
    });
    topBar.querySelector('#btn-mute')?.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.toggleMute();
      this.renderAll();
    });

    this.lastStackKey = '';
    this.syncStackSlots();
  }

  private onLayerCardPointerDown(ev: PointerEvent, layerId: LayerId): void {
    if (this.activeModal !== 'none') return;
    void this.audio.initAndUnlock();
    this.draggingLayer = layerId;
    this.dragStartX = ev.clientX;
    this.dragStartY = ev.clientY;
    this.dragMoved = false;
  }

  private onPointerMove = (ev: PointerEvent): void => {
    if (!this.draggingLayer) return;
    const dx = ev.clientX - this.dragStartX;
    const dy = ev.clientY - this.dragStartY;
    if (!this.dragMoved && Math.hypot(dx, dy) > 10) {
      this.dragMoved = true;
      this.createDragGhost(this.draggingLayer, ev.clientX, ev.clientY);
      this.scene.setDragHover(true);
    }
    if (this.dragMoved && this.dragGhostEl) {
      this.dragGhostEl.style.left = `${ev.clientX}px`;
      this.dragGhostEl.style.top = `${ev.clientY}px`;
    }
  };

  private onPointerUp = (ev: PointerEvent): void => {
    if (!this.draggingLayer) return;
    const layerId = this.draggingLayer;
    const wasDrag = this.dragMoved;
    this.draggingLayer = null;
    this.dragMoved = false;
    this.scene.setDragHover(false);
    this.removeDragGhost();

    if (!wasDrag) {
      // Quick click / tap adds the layer immediately
      this.tryAddLayer(layerId);
      return;
    }

    // Check if dropped near the EVA suit cutaway or stack panel
    const dz = this.scene.getSuitDropZone();
    const dist = Math.hypot(ev.clientX - dz.cx, ev.clientY - dz.cy);
    if (dist <= dz.radius * 1.45 || ev.clientY < window.innerHeight - 110) {
      this.tryAddLayer(layerId);
    }
  };

  private createDragGhost(layerId: LayerId, x: number, y: number): void {
    this.removeDragGhost();
    const spec = LAYERS[layerId];
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;
    ghost.innerHTML = `<img src="${spec.icon}" alt="" /><span>${spec.shortName}</span>`;
    document.body.appendChild(ghost);
    this.dragGhostEl = ghost;
  }

  private removeDragGhost(): void {
    if (this.dragGhostEl) {
      this.dragGhostEl.remove();
      this.dragGhostEl = null;
    }
  }

  tryAddLayer(layerId: LayerId): boolean {
    const added = this.sim.addLayer(layerId);
    if (added) {
      this.audio.playSnap();
      this.scene.triggerLayerPulse(LAYERS[layerId].colorNum);
      this.syncStackSlots();
      this.syncLiveTelemetry();
      this.triggerConcept(LAYERS[layerId].conceptId, false);
    } else {
      this.audio.playWarn();
    }
    return added;
  }

  tryRemoveLayer(index: number): boolean {
    const removed = this.sim.removeLayer(index);
    if (removed) {
      this.audio.playRemove();
      this.syncStackSlots();
      this.syncLiveTelemetry();
    }
    return removed;
  }

  private syncStackSlots(): void {
    const slotsEl = this.root.querySelector('#hud-stack-slots');
    const countEl = this.root.querySelector('#hud-slot-count');
    if (!slotsEl) return;

    const s = this.sim.state;
    const key = s.layers.join(',');
    if (key === this.lastStackKey && slotsEl.children.length === s.maxLayers) return;
    this.lastStackKey = key;

    if (countEl) countEl.textContent = `${s.layers.length}/${s.maxLayers}`;
    slotsEl.innerHTML = '';

    for (let i = 0; i < s.maxLayers; i++) {
      const layerId = s.layers[i];
      const slot = document.createElement('div');
      if (layerId) {
        const spec = LAYERS[layerId];
        slot.className = 'stack-slot filled';
        slot.setAttribute('role', 'button');
        slot.setAttribute('aria-label', `Remove ${spec.name}`);
        slot.innerHTML = `
          <img src="${spec.icon}" alt="" />
          <div class="stack-slot-info">
            <span class="stack-slot-name">${spec.shortName}</span>
            <span class="stack-slot-tag">Layer ${i + 1}</span>
          </div>
          <span class="stack-remove-x">×</span>
        `;
        slot.addEventListener('click', () => {
          void this.audio.initAndUnlock();
          this.tryRemoveLayer(i);
        });
      } else {
        slot.className = 'stack-slot';
        slot.innerHTML = `<span>Empty Slot ${i + 1}</span>`;
      }
      slotsEl.appendChild(slot);
    }
  }

  syncLiveTelemetry(): void {
    const s = this.sim.state;
    if (s.screen === 'title') return;

    this.syncStackSlots();

    if (this.tempValEl) {
      this.tempValEl.textContent = `${s.internalTempC.toFixed(1)}°C`;
      this.tempValEl.className = 'temp-value';
      if (s.internalTempC > SAFE_MAX_C) this.tempValEl.classList.add('temp-hot');
      else if (s.internalTempC < SAFE_MIN_C) this.tempValEl.classList.add('temp-cold');
      else if (s.internalTempC < TARGET_MIN_C || s.internalTempC > TARGET_MAX_C)
        this.tempValEl.classList.add('temp-warn');
    }

    if (this.fulcrumBeamEl && this.fulcrumPuckEl) {
      // Map internal temp 0..42°C onto -1..+1 fulcrum tilt (21°C = 0)
      const norm = Math.max(-1, Math.min(1, (s.internalTempC - 21) / 18));
      const angleDeg = norm * 14;
      this.fulcrumBeamEl.style.transform = `rotate(${angleDeg.toFixed(1)}deg)`;
      const puckPct = 50 + norm * 44;
      this.fulcrumPuckEl.style.left = `${puckPct.toFixed(1)}%`;
    }

    if (this.envPillEl) {
      const sign = s.externalTempC >= 0 ? '+' : '';
      this.envPillEl.textContent = `${s.phaseLabel} ${sign}${Math.round(s.externalTempC)}°C`;
      this.envPillEl.className = `env-pill env-${s.phaseKind}`;
    }

    if (this.orbitMarkerEl) {
      this.orbitMarkerEl.style.left = `${(s.progress * 100).toFixed(1)}%`;
    }
    if (this.orbitPctEl) {
      this.orbitPctEl.textContent = `Orbit ${Math.round(s.progress * 100)}%`;
    }
    if (this.scoreValEl) {
      this.scoreValEl.textContent = `${Math.round(s.score)}`;
    }
    if (this.stabilityBarEl && this.stabilityValEl) {
      const v = Math.round(s.thermalStability);
      this.stabilityBarEl.style.width = `${v}%`;
      this.stabilityValEl.textContent = `${v}%`;
    }
    if (this.integrityBarEl && this.integrityValEl) {
      const v = Math.round(s.suitIntegrity);
      this.integrityBarEl.style.width = `${v}%`;
      this.integrityValEl.textContent = `${v}%`;
    }
    if (this.fluxSolarEl) this.fluxSolarEl.textContent = `+${s.solarHeatW}W`;
    if (this.fluxCoolEl) this.fluxCoolEl.textContent = `-${s.coolingW}W`;
    if (this.fluxRadEl) this.fluxRadEl.textContent = `-${s.radiativeLossW}W`;
    if (this.fluxNetEl) {
      const sign = s.netHeatW > 0 ? '+' : '';
      this.fluxNetEl.textContent = `${sign}${s.netHeatW} W`;
      this.fluxNetEl.style.color =
        Math.abs(s.netHeatW) <= 30 ? '#4de39c' : s.netHeatW > 0 ? '#ffbe6b' : '#75e5ff';
    }

    // Update interactive tutorial coach banner
    if (this.coachBannerEl && s.tutorialStep !== this.lastTutorialStep) {
      this.lastTutorialStep = s.tutorialStep;
      const cards = this.root.querySelectorAll<HTMLElement>('.layer-card');
      cards.forEach((c) => c.classList.remove('pulse-guide'));

      if (s.tutorialStep === 0) {
        this.coachBannerEl.innerHTML = `<span class="coach-step">Step 1/3</span><span>Direct Sunlight is heating the suit! Tap or drag <strong>Mylar Foil</strong> onto the suit to reflect solar rays.</span>`;
        this.root.querySelector('[data-layer-id="mylar"]')?.classList.add('pulse-guide');
      } else if (s.tutorialStep === 1) {
        this.coachBannerEl.innerHTML = `<span class="coach-step">Step 2/3</span><span>Astronaut body heat (+120W) still warms the suit! Add a <strong>Cooling Loop</strong> to hold 21°C.</span>`;
        this.root.querySelector('[data-layer-id="sublimator"]')?.classList.add('pulse-guide');
      } else if (s.tutorialStep === 2) {
        this.coachBannerEl.innerHTML = `<span class="coach-step">Step 3/3</span><span>Great balance! Watch the <strong>Thermal Fulcrum</strong>—add another Mylar if warming, and prepare for Eclipse shadow!</span>`;
      } else {
        this.coachBannerEl.innerHTML = `<span class="coach-step">Eclipse!</span><span>Sunlight vanished (-120°C)! Tap <strong>×</strong> on the Cooling Loop in the Stack to keep body warmth inside!</span>`;
      }
    }
  }

  private renderActiveModal(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    if (this.activeModal === 'concept' && this.activeConcept) {
      const c = this.activeConcept;
      backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">${c.tag}</div>
          <h2 class="modal-title">${c.title}</h2>
          <p class="modal-body">${c.body}</p>
          <div class="fact-box">
            <strong>Real-World Aerospace Fact</strong>
            ${c.realWorldFact}
          </div>
          <div class="modal-actions">
            <button class="btn-primary" id="btn-modal-ok">Got It — Continue</button>
          </div>
        </div>
      `;
      backdrop.querySelector('#btn-modal-ok')?.addEventListener('click', () => {
        this.audio.playClick();
        this.dismissModal();
      });
    } else if (this.activeModal === 'missions') {
      const listHtml = MISSIONS.map((m) => {
        const unlocked = this.storage.data.unlockedMissionIds.includes(m.id);
        const earned = this.storage.data.earnedPatchIds.includes(m.id);
        const best = this.storage.data.bestScores[m.id] ?? 0;
        return `
          <button class="mission-item ${unlocked ? '' : 'locked'}" data-mission-id="${m.id}" ${unlocked ? '' : 'disabled'}>
            <img src="assets/sprites/patch_badge.png" alt="" style="${earned ? '' : 'filter:grayscale(1) opacity(0.45);'}" />
            <div class="mission-item-info">
              <div class="mission-item-name">${m.code}: ${m.name} ${earned ? '★' : ''}</div>
              <div class="mission-item-desc">${m.subtitle}</div>
              <div class="mission-item-desc" style="color:#ffe299;">
                ${earned ? `Patch Earned: ${m.patchName} • Best: ${best}` : unlocked ? `Reward: ${m.patchName}` : 'Complete previous mission to unlock'}
              </div>
            </div>
          </button>
        `;
      }).join('');

      backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">Orbital Operations</div>
          <h2 class="modal-title">Select EVA Mission</h2>
          <div class="mission-list">${listHtml}</div>
          <div class="modal-actions">
            <button class="btn-secondary" id="btn-modal-close">Close</button>
          </div>
        </div>
      `;
      backdrop.querySelectorAll<HTMLButtonElement>('.mission-item:not(.locked)').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.startMission(Number(btn.dataset.missionId));
        });
      });
      backdrop.querySelector('#btn-modal-close')?.addEventListener('click', () => {
        this.audio.playClick();
        this.dismissModal();
      });
    } else if (this.activeModal === 'glossary') {
      const cardsHtml = Object.values(CONCEPTS)
        .map(
          (c) => `
          <div class="fact-box" style="border-left-color:#f0c45c;background:rgba(240,196,92,0.08);">
            <strong style="color:#ffe299;">${c.title}</strong>
            ${c.body}
          </div>
        `
        )
        .join('');

      backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">K–12 Engineering Glossary</div>
          <h2 class="modal-title">Space-Suit Science Field Guide</h2>
          ${cardsHtml}
          <div class="modal-actions">
            <button class="btn-primary" id="btn-modal-close">Back to Orbit</button>
          </div>
        </div>
      `;
      backdrop.querySelector('#btn-modal-close')?.addEventListener('click', () => {
        this.audio.playClick();
        this.dismissModal();
      });
    } else if (this.activeModal === 'result') {
      const s = this.sim.state;
      const m = this.sim.mission;
      const victory = s.screen === 'victory';
      const hasNext = MISSIONS.some((x) => x.id === m.id + 1);
      const holdPct = Math.round((s.targetHoldSec / Math.max(1, s.totalDurationSec)) * 100);

      backdrop.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-tag">${victory ? 'Orbit Complete' : 'Thermal Alert'}</div>
          <h2 class="modal-title">${victory ? `${m.code} Qualified!` : 'EVA Aborted'}</h2>
          ${
            victory
              ? `<div class="patch-award-box">
                  <img src="assets/sprites/patch_badge.png" alt="Engineering Patch" />
                  <div>
                    <div style="font-size:12px;color:#ffe299;text-transform:uppercase;font-weight:700;">Engineering Patch Awarded</div>
                    <div style="font-size:18px;font-weight:700;">${m.patchName}</div>
                    <div style="font-size:13px;color:#dce4fa;">Suit held safe thermal balance across ${m.name}.</div>
                  </div>
                </div>`
              : `<p class="modal-body">${s.failReason}</p>`
          }
          <div class="stats-row">
            <div class="stat-chip"><span>Score</span><strong>${Math.round(s.score)}</strong></div>
            <div class="stat-chip"><span>21°C Zone</span><strong>${holdPct}%</strong></div>
            <div class="stat-chip"><span>Integrity</span><strong>${Math.round(s.suitIntegrity)}%</strong></div>
          </div>
          <div class="modal-actions">
            <button class="btn-secondary" id="btn-retry">Retry Mission</button>
            ${
              victory && hasNext
                ? `<button class="btn-primary" id="btn-next">Next Mission →</button>`
                : `<button class="btn-primary" id="btn-missions-res">All Missions</button>`
            }
          </div>
        </div>
      `;
      backdrop.querySelector('#btn-retry')?.addEventListener('click', () => {
        this.audio.playClick();
        this.startMission(m.id);
      });
      backdrop.querySelector('#btn-next')?.addEventListener('click', () => {
        this.audio.playClick();
        this.startMission(m.id + 1);
      });
      backdrop.querySelector('#btn-missions-res')?.addEventListener('click', () => {
        this.audio.playClick();
        this.openModal('missions');
      });
    }

    this.root.appendChild(backdrop);
  }
}
