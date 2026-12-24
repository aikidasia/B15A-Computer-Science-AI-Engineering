import { labAudio } from '../audio';
import { BIOMATERIALS, STRESS_SCENARIOS } from '../content';
import {
  BiomaterialOption,
  BiomaterialsSubTab,
  SimCanvasContext,
  StationController,
} from '../types';

export interface BiomaterialsCallbacks {
  onUnlockTerm: (termId: string) => void;
  onCompleteMilestone: (
    key: 'biomaterialsMatch' | 'tibiaThickness' | 'cellAdhesionAndShock',
    points: number
  ) => void;
  onControlsChanged: () => void;
}

interface PoreNode {
  nx: number; // normalized 0..1 inside pore chamber
  ny: number;
  r: number;
  bound: number; // 0..1
  targetBound: number;
  pulsePhase: number;
}

export class BiomaterialsStation implements StationController {
  readonly id = 'biomaterials' as const;
  private cb: BiomaterialsCallbacks;

  subTab: BiomaterialsSubTab = 'match';

  // 1A: Biomaterial Matchup
  scenarioIdx = 0;
  selectedMaterialId: BiomaterialOption['id'] = 'titanium';
  solvedScenarios = new Set<string>();
  scanActive = false;
  scanProgress = 0;
  scanResult: { ok: boolean; message: string } | null = null;

  // 1B: Tibia Thickness Tester
  plateThicknessMm = 2.2; // starts in fatigue zone so player discovers sweet spot
  walkTestTimer = 0;
  walkCyclePhase = 0;
  thicknessCertified = false;
  thicknessFeedback = 'Adjust thickness and run a Walk Load Test to inspect bone & plate stress.';

  // 1C: Cell Adhesion & Shock Absorption Assays
  coatingType: 'smooth' | 'sandblasted' | 'porous' = 'smooth';
  pores: PoreNode[] = [];
  seedingActive = false;
  bindingStrength = 18;
  adhesionPassed = false;

  cushionType: 'none' | 'thin' | 'trabecular' = 'none';
  shockWaveTimer = 0;
  lastPeakImpactG = 0;
  shockPassed = false;
  assayFeedback = 'Select a coating and seed bone cells, then run the shock impact test.';

  constructor(cb: BiomaterialsCallbacks) {
    this.cb = cb;
    this.initPores();
  }

  private initPores(): void {
    this.pores = [];
    const cols = 7;
    const rows = 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        this.pores.push({
          nx: (c + 0.5) / cols,
          ny: r === 0 ? 0.32 : 0.68,
          r: 0.042 + ((c + r) % 3) * 0.006,
          bound: 0.1,
          targetBound: 0.15,
          pulsePhase: (c * 0.7 + r * 1.4) % (Math.PI * 2),
        });
      }
    }
  }

  enter(): void {
    this.cb.onUnlockTerm('biocompatibility');
  }

  setSubTab(tab: BiomaterialsSubTab): void {
    if (this.subTab === tab) return;
    this.subTab = tab;
    labAudio.playClick();
    if (tab === 'thickness') {
      this.cb.onUnlockTerm('fatigue_cracking');
      this.cb.onUnlockTerm('stress_shielding');
    } else if (tab === 'assay') {
      this.cb.onUnlockTerm('osseointegration');
      this.cb.onUnlockTerm('shock_absorption');
    }
    this.cb.onControlsChanged();
  }

  // --- 1A Logic ---
  runTissueScan(): void {
    const scenario = STRESS_SCENARIOS[this.scenarioIdx];
    this.scanActive = true;
    this.scanProgress = 0;
    this.scanResult = null;
    labAudio.playScan();

    const ok = this.selectedMaterialId === scenario.idealMaterialId;
    // Result resolves at end of scan animation (~0.7s)
    setTimeout(() => {
      if (!this.scanActive) return;
      this.scanActive = false;
      this.scanProgress = 1;
      if (ok) {
        this.solvedScenarios.add(scenario.id);
        this.scanResult = { ok: true, message: scenario.successNote };
        labAudio.playSuccess();
        if (this.solvedScenarios.size === STRESS_SCENARIOS.length) {
          this.cb.onCompleteMilestone('biomaterialsMatch', 200);
        }
      } else {
        this.scanResult = {
          ok: false,
          message: scenario.failureHints[this.selectedMaterialId],
        };
        labAudio.playWarn();
      }
      this.cb.onControlsChanged();
    }, 680);
    this.cb.onControlsChanged();
  }

  // --- 1B Logic ---
  getThicknessMetrics(): {
    fatigueRisk: number;
    shieldingRisk: number;
    boneLoadPct: number;
    plateLoadPct: number;
    status: 'fatigue' | 'safe' | 'shielding';
  } {
    const t = this.plateThicknessMm;
    // Plate load share increases smoothly with thickness^2
    const plateLoadPct = Math.round(Math.min(94, Math.max(18, 12 + t * t * 2.15)));
    const boneLoadPct = 100 - plateLoadPct;

    let fatigueRisk = 0;
    let shieldingRisk = 0;
    if (t < 3.4) {
      fatigueRisk = Math.min(100, Math.round(((3.4 - t) / 1.9) * 100));
    } else {
      fatigueRisk = Math.max(5, Math.round(14 - (t - 3.4) * 2.5));
    }

    if (t > 5.0) {
      shieldingRisk = Math.min(100, Math.round(((t - 5.0) / 3.0) * 100));
    } else {
      shieldingRisk = Math.max(8, Math.round(18 - (5.0 - t) * 3));
    }

    const status: 'fatigue' | 'safe' | 'shielding' =
      t < 3.4 ? 'fatigue' : t > 5.0 ? 'shielding' : 'safe';

    return { fatigueRisk, shieldingRisk, boneLoadPct, plateLoadPct, status };
  }

  runWalkLoadTest(): void {
    this.walkTestTimer = 2.0;
    const m = this.getThicknessMetrics();
    if (m.status === 'safe') {
      this.thicknessCertified = true;
      this.thicknessFeedback =
        'Certified Safe! Balanced load sharing keeps the titanium plate crack-free while letting the tibia stay strong.';
      labAudio.playSuccess();
      this.cb.onCompleteMilestone('tibiaThickness', 200);
    } else if (m.status === 'fatigue') {
      this.thicknessFeedback =
        'Fatigue Cracking Alert! At ' +
        this.plateThicknessMm.toFixed(1) +
        ' mm, cyclic walking steps over-stress the thin plate. Try increasing thickness to 3.4–5.0 mm.';
      labAudio.playCrack();
    } else {
      this.thicknessFeedback =
        'Stress Shielding Alert! At ' +
        this.plateThicknessMm.toFixed(1) +
        ' mm, the overly stiff plate steals ' +
        m.plateLoadPct +
        '% of the load, weakening living bone underneath.';
      labAudio.playWarn();
    }
    this.cb.onControlsChanged();
  }

  // --- 1C Logic ---
  runCellSeeding(): void {
    this.seedingActive = true;
    const target =
      this.coatingType === 'porous'
        ? 0.94
        : this.coatingType === 'sandblasted'
          ? 0.56
          : 0.2;
    this.pores.forEach((p, i) => {
      p.targetBound = Math.min(1, target + ((i % 3) - 1) * 0.04);
    });
    if (this.coatingType === 'porous') {
      labAudio.playChime(1.0);
      setTimeout(() => labAudio.playChime(1.18), 220);
      setTimeout(() => labAudio.playChime(1.36), 440);
      this.adhesionPassed = true;
      this.assayFeedback =
        'Strong Osseointegration! Living bone cells locked into the micro-pores and lit up emerald green.';
      this.checkAssayMilestone();
    } else {
      labAudio.playScan();
      this.assayFeedback =
        this.coatingType === 'smooth'
          ? 'Smooth metal gives bone cells nothing to grip (Binding < 25%). Try the Micro-Porous Hydroxyapatite coating!'
          : 'Sandblasted texture helps a bit (~55%), but deep Micro-Porous coatings anchor bone cells much stronger!';
    }
    this.cb.onControlsChanged();
  }

  runShockDropTest(): void {
    this.shockWaveTimer = 1.4;
    labAudio.playThump();
    if (this.cushionType === 'trabecular') {
      this.lastPeakImpactG = 2.4;
      this.shockPassed = true;
      this.assayFeedback =
        'Impact Cushioned! The porous trabecular layer absorbed 68% of heel-strike shock, protecting surrounding bone.';
      setTimeout(() => labAudio.playSuccess(), 240);
      this.checkAssayMilestone();
    } else if (this.cushionType === 'thin') {
      this.lastPeakImpactG = 5.1;
      this.assayFeedback =
        'Moderate shock (5.1 G). Better than rigid contact, but a Porous Trabecular Cushion protects bone much better.';
      setTimeout(() => labAudio.playWarn(), 220);
    } else {
      this.lastPeakImpactG = 8.4;
      this.assayFeedback =
        'High Impact Spike (8.4 G)! Without a porous cushion layer, sudden walking jolts hammer the bone edge.';
      setTimeout(() => labAudio.playWarn(), 220);
    }
    this.cb.onControlsChanged();
  }

  private checkAssayMilestone(): void {
    if (this.adhesionPassed && this.shockPassed) {
      this.cb.onCompleteMilestone('cellAdhesionAndShock', 200);
    }
  }

  handleCanvasPointerDown(x: number, y: number, width: number, height: number): void {
    if (this.subTab !== 'assay') return;
    // Check if player tapped a pore in the upper cell adhesion chamber
    const boxX = width * 0.08;
    const boxY = height * 0.14;
    const boxW = width * 0.84;
    const boxH = height * 0.36;
    if (x >= boxX && x <= boxX + boxW && y >= boxY && y <= boxY + boxH) {
      for (const pore of this.pores) {
        const px = boxX + pore.nx * boxW;
        const py = boxY + pore.ny * boxH;
        const dist = Math.hypot(x - px, y - py);
        if (dist < Math.max(24, pore.r * boxW * 1.4)) {
          const boost = this.coatingType === 'porous' ? 0.35 : 0.12;
          pore.targetBound = Math.min(1, pore.targetBound + boost);
          pore.bound = Math.min(1, pore.bound + boost * 0.8);
          labAudio.playChime(0.95 + pore.bound * 0.45);
          if (this.coatingType === 'porous' && this.bindingStrength >= 82) {
            this.adhesionPassed = true;
            this.checkAssayMilestone();
            this.cb.onControlsChanged();
          }
          break;
        }
      }
    }
  }

  update(dt: number, _time: number): void {
    if (this.scanActive) {
      this.scanProgress = Math.min(1, this.scanProgress + dt * 1.5);
    }
    if (this.walkTestTimer > 0) {
      this.walkTestTimer = Math.max(0, this.walkTestTimer - dt);
      this.walkCyclePhase += dt * 7.5;
    } else {
      this.walkCyclePhase += dt * 2.2;
    }

    if (this.shockWaveTimer > 0) {
      this.shockWaveTimer = Math.max(0, this.shockWaveTimer - dt);
    }

    // Smoothly animate pore binding
    let sum = 0;
    for (const p of this.pores) {
      p.bound += (p.targetBound - p.bound) * Math.min(1, dt * 3.8);
      sum += p.bound;
    }
    if (this.pores.length > 0) {
      this.bindingStrength = Math.round((sum / this.pores.length) * 100);
    }
  }

  render(rc: SimCanvasContext): void {
    if (this.subTab === 'match') {
      this.renderMatchScene(rc);
    } else if (this.subTab === 'thickness') {
      this.renderThicknessScene(rc);
    } else {
      this.renderAssayScene(rc);
    }
  }

  private renderMatchScene({ ctx, width, height, time, sprites }: SimCanvasContext): void {
    const scenario = STRESS_SCENARIOS[this.scenarioIdx];
    const mat = BIOMATERIALS.find((m) => m.id === this.selectedMaterialId)!;

    // Header tag inside canvas
    this.drawCanvasBadge(ctx, 18, 18, 'TISSUE IMMERSION CHAMBER • 37°C SALINE');

    const cx = width * 0.5;
    const cy = height * 0.52;
    const chamberR = Math.min(width, height) * 0.33;

    // Outer glowing saline bath ring
    const grad = ctx.createRadialGradient(cx, cy, chamberR * 0.15, cx, cy, chamberR * 1.15);
    const isRejected =
      (this.scanResult && !this.scanResult.ok) || !mat.biocompatible;
    grad.addColorStop(
      0,
      isRejected ? 'rgba(251, 113, 133, 0.22)' : 'rgba(34, 211, 238, 0.20)'
    );
    grad.addColorStop(1, 'rgba(11, 19, 32, 0.05)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, chamberR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Chamber ring border
    ctx.strokeStyle = isRejected ? '#fb7185' : '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, chamberR, 0, Math.PI * 2);
    ctx.stroke();

    // Floating warm saline particles & living cells around implant
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + time * (isRejected ? 1.1 : 0.35);
      const dist = chamberR * (0.62 + 0.26 * Math.sin(time * 1.4 + i * 1.9));
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      ctx.fillStyle = isRejected
        ? i % 2 === 0
          ? 'rgba(251, 113, 133, 0.85)'
          : 'rgba(251, 191, 36, 0.75)'
        : 'rgba(52, 211, 153, 0.78)';
      ctx.beginPath();
      ctx.arc(px, py, isRejected ? 5.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center implant sample visualization
    if (sprites.tibia && scenario.id === 'tibia_plate') {
      const h = chamberR * 1.15;
      const w = h * (sprites.tibia.width / sprites.tibia.height);
      ctx.save();
      ctx.shadowColor = mat.color;
      ctx.shadowBlur = 18;
      ctx.drawImage(sprites.tibia, cx - w / 2, cy - h / 2, w, h);
      ctx.restore();
    } else {
      // Clean schematic sample capsule/lead
      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = mat.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = mat.color;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      if (scenario.id === 'pacemaker_lead') {
        // Flexible pulsing wave lead
        ctx.beginPath();
        for (let i = -50; i <= 50; i += 4) {
          const lx = i * (chamberR / 72);
          const ly = Math.sin(i * 0.08 + time * 4) * 16;
          if (i === -50) ctx.moveTo(lx, ly);
          else ctx.lineTo(lx, ly);
        }
        ctx.lineWidth = 10;
        ctx.strokeStyle = mat.color;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        // Surgical pin/plate sample
        ctx.beginPath();
        ctx.roundRect(-24, -chamberR * 0.45, 48, chamberR * 0.9, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0b1320';
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.arc(0, k * chamberR * 0.22, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Active scanner beam
    if (this.scanActive) {
      const sy = cy - chamberR + this.scanProgress * chamberR * 2;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - chamberR, sy);
      ctx.lineTo(cx + chamberR, sy);
      ctx.stroke();
    }

    // Bottom readout pill
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 1.5;
    const pillW = Math.min(width - 36, 360);
    const pillX = cx - pillW / 2;
    const pillY = height - 48;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, 32, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${scenario.bodySite}  •  Sample: ${mat.shortName}`,
      cx,
      pillY + 21
    );
    ctx.textAlign = 'left';
  }

  private renderThicknessScene({ ctx, width, height, time }: SimCanvasContext): void {
    const m = this.getThicknessMetrics();
    this.drawCanvasBadge(ctx, 18, 18, 'TIBIA IMPLANT LOAD SIMULATOR • CYCLIC GAIT');

    const cx = width * 0.5;
    const topY = height * 0.16;
    const botY = height * 0.84;
    const boneH = botY - topY;
    const pulse = Math.sin(this.walkCyclePhase) * 0.5 + 0.5;
    const loadBoost = this.walkTestTimer > 0 ? 1.0 : 0.45;

    // Draw anatomical shin bone (tibia) silhouette
    ctx.save();
    const boneAlpha = m.status === 'shielding' ? 0.42 + 0.15 * Math.sin(time * 5) : 0.88;
    const boneStroke =
      m.status === 'shielding' ? '#fbbf24' : '#38bdf8';

    ctx.fillStyle =
      m.status === 'shielding'
        ? `rgba(251, 191, 36, ${boneAlpha * 0.22})`
        : `rgba(56, 189, 248, ${boneAlpha * 0.22})`;
    ctx.strokeStyle = boneStroke;
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.moveTo(cx - 56, topY + 12);
    ctx.quadraticCurveTo(cx - 32, topY + boneH * 0.22, cx - 26, topY + boneH * 0.5);
    ctx.quadraticCurveTo(cx - 28, topY + boneH * 0.82, cx - 44, botY - 8);
    ctx.lineTo(cx + 44, botY - 8);
    ctx.quadraticCurveTo(cx + 28, topY + boneH * 0.82, cx + 26, topY + boneH * 0.5);
    ctx.quadraticCurveTo(cx + 32, topY + boneH * 0.22, cx + 56, topY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fracture line in middle of tibia
    const midY = (topY + botY) * 0.5;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(cx - 25, midY - 6);
    ctx.lineTo(cx + 25, midY + 8);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw titanium fixation plate mounted on right side of bone
    const platePx = 8 + this.plateThicknessMm * 4.2;
    const plateX = cx + 24;
    const plateTop = topY + boneH * 0.17;
    const plateH = boneH * 0.66;

    ctx.fillStyle =
      m.status === 'fatigue'
        ? '#fb7185'
        : m.status === 'safe'
          ? '#34d399'
          : '#fbbf24';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 12 + pulse * 10 * loadBoost;
    ctx.beginPath();
    ctx.roundRect(plateX, plateTop, platePx, plateH, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Fixation screws crossing plate into bone
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    for (const frac of [0.16, 0.34, 0.66, 0.84]) {
      const sy = plateTop + plateH * frac;
      ctx.beginPath();
      ctx.moveTo(plateX + platePx + 3, sy);
      ctx.lineTo(cx - 18, sy);
      ctx.stroke();
    }

    // If fatigue risk is high, draw flashing coral micro-cracks on plate
    if (m.status === 'fatigue') {
      ctx.strokeStyle = '#fff1f2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plateX + platePx, midY);
      ctx.lineTo(plateX + platePx * 0.35, midY - 7);
      ctx.lineTo(plateX + platePx * 0.7, midY + 6);
      ctx.stroke();
    }

    // Animated walking load arrows at top
    const arrowOffset = pulse * 10 * loadBoost;
    ctx.strokeStyle = '#22d3ee';
    ctx.fillStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    for (const ax of [cx - 14, cx + 14]) {
      const ay1 = topY - 24 + arrowOffset;
      const ay2 = topY - 4 + arrowOffset;
      ctx.beginPath();
      ctx.moveTo(ax, ay1);
      ctx.lineTo(ax, ay2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax - 5, ay2 - 6);
      ctx.lineTo(ax + 5, ay2 - 6);
      ctx.lineTo(ax, ay2 + 2);
      ctx.closePath();
      ctx.fill();
    }

    // Left & Right load-share telemetry callouts
    this.drawCalloutBox(
      ctx,
      18,
      height * 0.42,
      `BONE LOAD`,
      `${m.boneLoadPct}%`,
      m.status === 'shielding' ? '#fbbf24' : '#34d399'
    );
    this.drawCalloutBox(
      ctx,
      width - 134,
      height * 0.42,
      `PLATE (${this.plateThicknessMm.toFixed(1)} mm)`,
      `${m.plateLoadPct}%`,
      m.status === 'fatigue' ? '#fb7185' : m.status === 'safe' ? '#34d399' : '#fbbf24'
    );
    ctx.restore();
  }

  private renderAssayScene({ ctx, width, height, time }: SimCanvasContext): void {
    this.drawCanvasBadge(
      ctx,
      18,
      14,
      'POROUS COATING CELL ADHESION & SHOCK CUSHION ASSAY'
    );

    // Upper Chamber: Cell Adhesion Pores
    const boxX = width * 0.08;
    const boxY = height * 0.14;
    const boxW = width * 0.84;
    const boxH = height * 0.36;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px "Chakra Petch", sans-serif';
    ctx.fillText(
      `OSSEOINTEGRATION PORES (Tap pores or click Seed)  •  Binding: ${this.bindingStrength}%`,
      boxX + 12,
      boxY + 18
    );

    for (const pore of this.pores) {
      const px = boxX + pore.nx * boxW;
      const py = boxY + 12 + pore.ny * (boxH - 18);
      const rad = Math.max(10, pore.r * boxW);

      // Pore cavity
      ctx.fillStyle = '#09111d';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();

      // Glowing emerald binding ring
      const glow = pore.bound;
      const pulse = 0.88 + 0.12 * Math.sin(time * 4 + pore.pulsePhase);
      ctx.strokeStyle =
        glow > 0.72
          ? `rgba(52, 211, 153, ${0.95 * pulse})`
          : glow > 0.4
            ? 'rgba(34, 211, 238, 0.75)'
            : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 2 + glow * 2.5;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.stroke();

      if (glow > 0.25) {
        ctx.fillStyle = `rgba(52, 211, 153, ${glow * 0.65 * pulse})`;
        ctx.beginPath();
        ctx.arc(px, py, rad * (0.35 + glow * 0.48), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Lower Chamber: Shock Absorption Drop Test
    const sY = height * 0.56;
    const sH = height * 0.36;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX, sY, boxW, sH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(
      `SHOCK ABSORPTION TEST  •  Layer: ${this.cushionType.toUpperCase()}  •  Peak Bone Force: ${
        this.lastPeakImpactG > 0 ? this.lastPeakImpactG.toFixed(1) + ' G' : '--'
      }`,
      boxX + 12,
      sY + 18
    );

    const layerX = boxX + 24;
    const layerW = boxW - 48;
    const impactY = sY + 34;
    const cushionH = this.cushionType === 'trabecular' ? 28 : this.cushionType === 'thin' ? 14 : 4;
    const boneY = impactY + 26 + cushionH;

    // Top striker bar (heel strike)
    const dropOffset =
      this.shockWaveTimer > 0
        ? Math.sin(Math.min(1, (1.4 - this.shockWaveTimer) * 4) * Math.PI) * 14
        : 0;
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(layerX + layerW * 0.2, impactY + dropOffset, layerW * 0.6, 14, 4);
    ctx.fill();

    // Cushion layer
    if (this.cushionType !== 'none') {
      ctx.fillStyle =
        this.cushionType === 'trabecular'
          ? 'rgba(52, 211, 153, 0.55)'
          : 'rgba(34, 211, 238, 0.4)';
      ctx.strokeStyle = this.cushionType === 'trabecular' ? '#34d399' : '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(layerX, impactY + 22, layerW, cushionH, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Living bone substrate
    const shockColor =
      this.shockWaveTimer > 0 && this.cushionType === 'none'
        ? '#fb7185'
        : this.shockPassed
          ? '#34d399'
          : '#38bdf8';
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.strokeStyle = shockColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(layerX, boneY, layerW, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText('LIVING TIBIA BONE', layerX + layerW / 2, boneY + 16);
    ctx.textAlign = 'left';

    // Expanding shock ring during impact
    if (this.shockWaveTimer > 0) {
      const prog = 1 - this.shockWaveTimer / 1.4;
      ctx.strokeStyle =
        this.cushionType === 'trabecular'
          ? `rgba(52, 211, 153, ${1 - prog})`
          : `rgba(251, 113, 133, ${1 - prog})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(
        layerX + layerW / 2,
        impactY + 28,
        24 + prog * layerW * 0.45,
        8 + prog * 24,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
  }

  private drawCanvasBadge(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): void {
    ctx.save();
    ctx.font = '700 11px "Space Mono", monospace';
    const w = ctx.measureText(text).width + 20;
    ctx.fillStyle = 'rgba(11, 19, 32, 0.84)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(text, x + 10, y + 16);
    ctx.restore();
  }

  private drawCalloutBox(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    label: string,
    val: string,
    color: string
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(11, 19, 32, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, 116, 52, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.fillText(label, x + 10, y + 18);
    ctx.fillStyle = color;
    ctx.font = '700 20px "Space Mono", monospace';
    ctx.fillText(val, x + 10, y + 42);
    ctx.restore();
  }

  renderControls(container: HTMLElement): void {
    const subTabsHtml = `
      <div class="subtab-row">
        <button class="subtab-btn ${this.subTab === 'match' ? 'active' : ''}" data-subtab="match">
          1A. Materials ${this.solvedScenarios.size === STRESS_SCENARIOS.length ? '✓' : `(${this.solvedScenarios.size}/3)`}
        </button>
        <button class="subtab-btn ${this.subTab === 'thickness' ? 'active' : ''}" data-subtab="thickness">
          1B. Plate Test ${this.thicknessCertified ? '✓' : ''}
        </button>
        <button class="subtab-btn ${this.subTab === 'assay' ? 'active' : ''}" data-subtab="assay">
          1C. Pores & Shock ${this.adhesionPassed && this.shockPassed ? '✓' : ''}
        </button>
      </div>
    `;

    let bodyHtml = '';
    if (this.subTab === 'match') {
      const scenario = STRESS_SCENARIOS[this.scenarioIdx];
      bodyHtml = `
        <div class="panel-card">
          <div class="case-nav">
            ${STRESS_SCENARIOS.map(
              (s, i) => `
              <button class="pill-btn ${i === this.scenarioIdx ? 'active' : ''} ${
                this.solvedScenarios.has(s.id) ? 'done' : ''
              }" data-case="${i}">
                Case ${i + 1}${this.solvedScenarios.has(s.id) ? ' ✓' : ''}
              </button>
            `
            ).join('')}
          </div>
          <h3 class="card-title">${scenario.title}</h3>
          <p class="card-desc">${scenario.stressDescription}</p>
        </div>

        <div class="material-grid">
          ${BIOMATERIALS.map(
            (m) => `
            <button class="mat-card ${this.selectedMaterialId === m.id ? 'selected' : ''}" data-mat="${m.id}">
              <div class="mat-head">
                <span class="mat-dot" style="background:${m.color}"></span>
                <strong>${m.shortName}</strong>
              </div>
              <div class="mat-summary">${m.summary}</div>
            </button>
          `
          ).join('')}
        </div>

        <button class="primary-btn" id="btn-run-scan" ${this.scanActive ? 'disabled' : ''}>
          ${this.scanActive ? 'Scanning Tissue Response...' : 'Run Tissue Immersion Scan'}
        </button>

        ${
          this.scanResult
            ? `<div class="feedback-banner ${this.scanResult.ok ? 'ok' : 'warn'}">${this.scanResult.message}</div>`
            : ''
        }
      `;
    } else if (this.subTab === 'thickness') {
      const m = this.getThicknessMetrics();
      bodyHtml = `
        <div class="panel-card">
          <h3 class="card-title">Titanium Shin Plate Thickness</h3>
          <p class="card-desc">Balance strength against cyclic walking loads without stealing too much weight from the living tibia.</p>
          <div class="slider-block">
            <div class="slider-label">
              <span>Plate Thickness</span>
              <strong class="mono">${this.plateThicknessMm.toFixed(1)} mm</strong>
            </div>
            <input id="slider-thickness" type="range" min="1.5" max="8.0" step="0.1" value="${this.plateThicknessMm.toFixed(1)}" />
            <div class="range-hints">
              <span>1.5 mm (Thin)</span>
              <span>Sweet Spot</span>
              <span>8.0 mm (Thick)</span>
            </div>
          </div>

          <div class="meter-row">
            <div class="mini-meter">
              <span>Fatigue Crack Risk</span>
              <div class="bar-track"><div class="bar-fill ${m.fatigueRisk > 45 ? 'coral' : 'emerald'}" style="width:${m.fatigueRisk}%"></div></div>
            </div>
            <div class="mini-meter">
              <span>Stress Shielding Risk</span>
              <div class="bar-track"><div class="bar-fill ${m.shieldingRisk > 45 ? 'amber' : 'emerald'}" style="width:${m.shieldingRisk}%"></div></div>
            </div>
          </div>
        </div>

        <button class="primary-btn" id="btn-walk-test">Run 1-Million-Step Walk Test</button>
        <div class="feedback-banner ${
          this.thicknessCertified && m.status === 'safe'
            ? 'ok'
            : m.status === 'safe'
              ? 'info'
              : 'warn'
        }">${this.thicknessFeedback}</div>
      `;
    } else {
      bodyHtml = `
        <div class="panel-card">
          <h3 class="card-title">1. Cell Adhesion Surface Coating ${this.adhesionPassed ? '✓' : ''}</h3>
          <div class="choice-row">
            <button class="choice-btn ${this.coatingType === 'smooth' ? 'active' : ''}" data-coat="smooth">Smooth</button>
            <button class="choice-btn ${this.coatingType === 'sandblasted' ? 'active' : ''}" data-coat="sandblasted">Sandblasted</button>
            <button class="choice-btn ${this.coatingType === 'porous' ? 'active' : ''}" data-coat="porous">Micro-Porous</button>
          </div>
          <button class="secondary-btn" id="btn-seed-cells">Seed Bone Cells (Binding: ${this.bindingStrength}%)</button>
        </div>

        <div class="panel-card">
          <h3 class="card-title">2. Shock Absorption Cushion ${this.shockPassed ? '✓' : ''}</h3>
          <div class="choice-row">
            <button class="choice-btn ${this.cushionType === 'none' ? 'active' : ''}" data-cush="none">None</button>
            <button class="choice-btn ${this.cushionType === 'thin' ? 'active' : ''}" data-cush="thin">Thin Layer</button>
            <button class="choice-btn ${this.cushionType === 'trabecular' ? 'active' : ''}" data-cush="trabecular">Porous Cushion</button>
          </div>
          <button class="primary-btn" id="btn-shock-test">Run Heel-Strike Impact Test</button>
        </div>

        <div class="feedback-banner ${
          this.adhesionPassed && this.shockPassed ? 'ok' : 'info'
        }">${this.assayFeedback}</div>
      `;
    }

    container.innerHTML = subTabsHtml + bodyHtml;

    // Wire events
    container.querySelectorAll<HTMLButtonElement>('[data-subtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setSubTab(btn.dataset.subtab as BiomaterialsSubTab);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.scenarioIdx = Number(btn.dataset.case);
        this.scanResult = null;
        labAudio.playClick();
        this.cb.onControlsChanged();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedMaterialId = btn.dataset.mat as BiomaterialOption['id'];
        this.scanResult = null;
        labAudio.playClick();
        this.cb.onControlsChanged();
      });
    });

    container.querySelector('#btn-run-scan')?.addEventListener('click', () => {
      this.runTissueScan();
    });

    const slider = container.querySelector<HTMLInputElement>('#slider-thickness');
    slider?.addEventListener('input', () => {
      this.plateThicknessMm = Number(slider.value);
      this.cb.onControlsChanged();
    });

    container.querySelector('#btn-walk-test')?.addEventListener('click', () => {
      this.runWalkLoadTest();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-coat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.coatingType = btn.dataset.coat as 'smooth' | 'sandblasted' | 'porous';
        labAudio.playClick();
        this.cb.onControlsChanged();
      });
    });

    container.querySelector('#btn-seed-cells')?.addEventListener('click', () => {
      this.runCellSeeding();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-cush]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cushionType = btn.dataset.cush as 'none' | 'thin' | 'trabecular';
        labAudio.playClick();
        this.cb.onControlsChanged();
      });
    });

    container.querySelector('#btn-shock-test')?.addEventListener('click', () => {
      this.runShockDropTest();
    });
  }

  getStatusSummary(): { label: string; ready: boolean } {
    const done =
      (this.solvedScenarios.size === STRESS_SCENARIOS.length ? 1 : 0) +
      (this.thicknessCertified ? 1 : 0) +
      (this.adhesionPassed && this.shockPassed ? 1 : 0);
    return {
      label: `Station 1: ${done}/3 Lab Tests Certified`,
      ready: done === 3,
    };
  }
}
