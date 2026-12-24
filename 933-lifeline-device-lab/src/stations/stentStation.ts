import { labAudio } from '../audio';
import { SimCanvasContext, StationController } from '../types';

export interface StentCallbacks {
  onUnlockTerm: (termId: string) => void;
  onCompleteMilestone: (key: 'vascularStent', points: number) => void;
  onControlsChanged: () => void;
}

interface BloodCell {
  x: number; // 0..1 normalized along artery
  lane: number; // -1..1 normalized across lumen
  speed: number;
  size: number;
}

export class StentStation implements StationController {
  readonly id = 'stent' as const;
  private cb: StentCallbacks;

  // Catheter & stent state
  catheterPos = 0.16; // 0.1 .. 0.85 (target plaque center = 0.54)
  readonly plaqueCenter = 0.54;
  balloonPressureAtm = 0; // 0 .. 14 atm (ideal: 8.0 .. 10.6 atm)
  deployed = false;
  vesselDamaged = false;
  certified = false;
  feedback =
    'Step 1: Guide the catheter into the narrowed amber plaque zone. Step 2: Inflate the balloon to 8.0–10.5 atm and deploy!';

  private cells: BloodCell[] = [];
  private draggingCatheter = false;
  private lastWhooshAtm = 0;

  constructor(cb: StentCallbacks) {
    this.cb = cb;
    for (let i = 0; i < 34; i++) {
      this.cells.push({
        x: (i / 34) + (i % 3) * 0.01,
        lane: ((i * 37) % 100) / 50 - 1,
        speed: 0.14 + (i % 5) * 0.018,
        size: 5 + (i % 3) * 1.4,
      });
    }
  }

  enter(): void {
    this.cb.onUnlockTerm('vascular_stent');
  }

  isAligned(): boolean {
    return Math.abs(this.catheterPos - this.plaqueCenter) <= 0.065;
  }

  getBloodFlowPct(): number {
    // At 0 atm, stenosis restricts flow to ~32%. Expands up to 98% near 9.5 atm when aligned.
    if (!this.isAligned() && !this.deployed) {
      return 32;
    }
    const exp = Math.min(1, this.balloonPressureAtm / 9.2);
    return Math.round(32 + exp * 66);
  }

  setPressure(atm: number): void {
    if (this.deployed) return;
    if (!this.isAligned() && atm > 1) {
      this.feedback =
        'Align the catheter inside the plaque zone first before inflating the balloon!';
      labAudio.playWarn();
      this.cb.onControlsChanged();
      return;
    }
    this.balloonPressureAtm = Math.max(0, Math.min(14, atm));
    if (Math.abs(this.balloonPressureAtm - this.lastWhooshAtm) >= 2.2) {
      this.lastWhooshAtm = this.balloonPressureAtm;
      labAudio.playWhoosh();
    }
    if (this.balloonPressureAtm > 11.4) {
      this.vesselDamaged = true;
      labAudio.playWarn();
      this.feedback =
        'Over-Expansion Warning! Pressure above 11.4 atm stretches the arterial wall dangerously. Ease back to 8.0–10.5 atm!';
    } else if (this.balloonPressureAtm >= 8.0) {
      this.vesselDamaged = false;
      this.feedback =
        'Ideal Expansion Zone (' +
        this.balloonPressureAtm.toFixed(1) +
        ' atm)! Blood flow restored to ' +
        this.getBloodFlowPct() +
        '%. Press "Deploy & Lock Stent"!';
    } else {
      this.vesselDamaged = false;
      this.feedback =
        'Expanding stent... keep inflating gently until blood flow reaches >85% (8.0–10.5 atm).';
    }
    this.cb.onControlsChanged();
  }

  deployStent(): void {
    if (!this.isAligned()) {
      labAudio.playWarn();
      this.feedback = 'Center the stent over the plaque zone before deploying!';
      this.cb.onControlsChanged();
      return;
    }
    if (this.balloonPressureAtm < 8.0) {
      labAudio.playWarn();
      this.feedback =
        'Stent is under-expanded! Inflate to at least 8.0 atm to restore healthy blood flow.';
      this.cb.onControlsChanged();
      return;
    }
    if (this.balloonPressureAtm > 11.4) {
      labAudio.playCrack();
      this.feedback =
        'Too much pressure! Ease pressure below 11.0 atm so you do not injure the vessel wall.';
      this.cb.onControlsChanged();
      return;
    }

    this.deployed = true;
    this.certified = true;
    labAudio.playSuccess();
    this.feedback =
      'Stent Deployed Cleanly! Balloon deflated and catheter withdrawn—healthy blood flow is permanently restored.';
    this.cb.onCompleteMilestone('vascularStent', 200);
    this.cb.onControlsChanged();
  }

  resetProcedure(): void {
    this.deployed = false;
    this.vesselDamaged = false;
    this.catheterPos = 0.16;
    this.balloonPressureAtm = 0;
    this.lastWhooshAtm = 0;
    labAudio.playClick();
    this.feedback = 'Ready for a fresh catheter run. Guide to plaque and inflate safely!';
    this.cb.onControlsChanged();
  }

  handleCanvasPointerDown(x: number, y: number, width: number, height: number): void {
    if (this.deployed) return;
    if (y > height * 0.25 && y < height * 0.78) {
      this.draggingCatheter = true;
      this.updateCatheterFromX(x, width);
    }
  }

  handleCanvasPointerMove(
    x: number,
    _y: number,
    width: number,
    _height: number,
    isDown: boolean
  ): void {
    if (this.draggingCatheter && isDown && !this.deployed) {
      this.updateCatheterFromX(x, width);
    }
  }

  handleCanvasPointerUp(): void {
    this.draggingCatheter = false;
  }

  private updateCatheterFromX(x: number, width: number): void {
    const pad = 28;
    const norm = Math.max(0.1, Math.min(0.84, (x - pad) / (width - pad * 2)));
    this.catheterPos = norm;
    if (this.isAligned()) {
      this.feedback =
        'Target Aligned! Now inflate the balloon to 8.0–10.5 atm to expand the stent.';
    }
    this.cb.onControlsChanged();
  }

  update(dt: number, _time: number): void {
    const flowFactor = this.getBloodFlowPct() / 100;
    for (const c of this.cells) {
      // Cells squeeze and speed up slightly in bottleneck or flow briskly once opened
      const nearPlaque = Math.abs(c.x - this.plaqueCenter) < 0.15;
      const spd = c.speed * (0.45 + flowFactor * 1.15) * (nearPlaque ? 1.25 : 1.0);
      c.x += spd * dt;
      if (c.x > 1.04) c.x = -0.04;
    }
  }

  render({ ctx, width, height, time }: SimCanvasContext): void {
    const cy = height * 0.52;
    const baseHalfH = Math.min(82, height * 0.23);
    const pulse = Math.sin(time * 5.2) * 2.5;
    const aligned = this.isAligned();
    const expansion = aligned || this.deployed ? Math.min(1.28, this.balloonPressureAtm / 9.4) : 0;
    const overExpanded = this.balloonPressureAtm > 11.4;

    // Header badge
    ctx.save();
    const badge = `CORONARY ARTERY FLUOROSCOPY  •  BLOOD FLOW: ${this.getBloodFlowPct()}%`;
    ctx.font = '700 11px "Space Mono", monospace';
    const bw = ctx.measureText(badge).width + 20;
    ctx.fillStyle = 'rgba(11, 19, 32, 0.86)';
    ctx.strokeStyle = overExpanded ? '#fb7185' : '#22d3ee';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(18, 16, bw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = overExpanded ? '#fb7185' : '#22d3ee';
    ctx.fillText(badge, 28, 32);
    ctx.restore();

    const plaqueX = width * this.plaqueCenter;
    const plaqueW = width * 0.24;
    // Plaque bulge shrinks as stent compresses it
    const plaqueBulge = Math.max(8, baseHalfH * 0.62 * (1 - Math.min(1, expansion) * 0.84));
    const wallStretch = overExpanded ? (this.balloonPressureAtm - 11.4) * 5.5 : 0;

    // Helper for top/bottom inner lumen Y at normalized X
    const getHalfLumen = (nx: number): number => {
      const dist = Math.abs(nx - this.plaqueCenter) / 0.13;
      const bump = dist < 1 ? Math.cos(dist * Math.PI * 0.5) ** 2 : 0;
      return baseHalfH + pulse + bump * wallStretch - bump * plaqueBulge;
    };

    // Draw outer arterial vessel walls
    ctx.fillStyle = 'rgba(159, 18, 57, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, cy - baseHalfH - 14 - pulse);
    for (let i = 0; i <= 40; i++) {
      const nx = i / 40;
      const dist = Math.abs(nx - this.plaqueCenter) / 0.14;
      const bump = dist < 1 ? Math.cos(dist * Math.PI * 0.5) ** 2 : 0;
      ctx.lineTo(nx * width, cy - baseHalfH - 14 - pulse - bump * wallStretch);
    }
    for (let i = 40; i >= 0; i--) {
      const nx = i / 40;
      const dist = Math.abs(nx - this.plaqueCenter) / 0.14;
      const bump = dist < 1 ? Math.cos(dist * Math.PI * 0.5) ** 2 : 0;
      ctx.lineTo(nx * width, cy + baseHalfH + 14 + pulse + bump * wallStretch);
    }
    ctx.closePath();
    ctx.fill();

    // Glowing vessel wall outline
    ctx.strokeStyle = overExpanded ? '#fb7185' : '#f43f5e';
    ctx.lineWidth = overExpanded ? 3.5 : 2.5;
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const nx = i / 40;
        const dist = Math.abs(nx - this.plaqueCenter) / 0.14;
        const bump = dist < 1 ? Math.cos(dist * Math.PI * 0.5) ** 2 : 0;
        const wy = cy + sign * (baseHalfH + pulse + bump * wallStretch);
        if (i === 0) ctx.moveTo(nx * width, wy);
        else ctx.lineTo(nx * width, wy);
      }
      ctx.stroke();
    }

    // Amber cholesterol plaque buildup (top & bottom of stenosis)
    ctx.fillStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      const startX = plaqueX - plaqueW * 0.55;
      const endX = plaqueX + plaqueW * 0.55;
      const outerY = cy + sign * (baseHalfH + pulse);
      ctx.moveTo(startX, outerY);
      ctx.quadraticCurveTo(plaqueX, outerY - sign * plaqueBulge * 1.65, endX, outerY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Flowing red blood cells
    for (const cell of this.cells) {
      const px = cell.x * width;
      const halfL = Math.max(12, getHalfLumen(cell.x) - 8);
      const py = cy + cell.lane * halfL * 0.78;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.85)';
      ctx.beginPath();
      ctx.ellipse(px, py, cell.size * 1.25, cell.size * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Target alignment reticle over stenosis
    if (!this.deployed) {
      ctx.strokeStyle = aligned ? '#34d399' : 'rgba(34, 211, 238, 0.55)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(plaqueX - plaqueW * 0.36, cy - baseHalfH - 22, plaqueW * 0.72, (baseHalfH + 22) * 2);
      ctx.setLineDash([]);
      ctx.fillStyle = aligned ? '#34d399' : '#94a3b8';
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(aligned ? 'TARGET ALIGNED ✓' : 'STENOSIS TARGET ZONE', plaqueX, cy - baseHalfH - 28);
      ctx.textAlign = 'left';
    }

    // Catheter guidewire (withdrawn after deployment)
    const stentCenterX = this.deployed ? plaqueX : this.catheterPos * width;
    const stentHalfW = plaqueW * 0.34;
    const stentHalfH = 11 + expansion * (baseHalfH - 18);

    if (!this.deployed) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(stentCenterX + stentHalfW + 24, cy);
      ctx.stroke();

      // Translucent expanding balloon inside stent
      if (this.balloonPressureAtm > 0.2) {
        ctx.fillStyle = overExpanded
          ? 'rgba(251, 113, 133, 0.38)'
          : 'rgba(34, 211, 238, 0.30)';
        ctx.strokeStyle = overExpanded ? '#fb7185' : '#22d3ee';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(
          stentCenterX - stentHalfW - 6,
          cy - stentHalfH + 3,
          (stentHalfW + 6) * 2,
          (stentHalfH - 3) * 2,
          12
        );
        ctx.fill();
        ctx.stroke();
      }
    }

    // Diamond-lattice metallic stent mesh
    ctx.save();
    ctx.strokeStyle = this.deployed
      ? '#34d399'
      : overExpanded
        ? '#fb7185'
        : '#e2e8f0';
    ctx.lineWidth = 2.2;
    const cols = 6;
    const x0 = stentCenterX - stentHalfW;
    const stepX = (stentHalfW * 2) / cols;
    ctx.beginPath();
    for (let i = 0; i < cols; i++) {
      const lx = x0 + i * stepX;
      const rx = lx + stepX;
      ctx.moveTo(lx, cy - stentHalfH);
      ctx.lineTo(rx, cy + stentHalfH);
      ctx.moveTo(lx, cy + stentHalfH);
      ctx.lineTo(rx, cy - stentHalfH);
    }
    ctx.moveTo(x0, cy - stentHalfH);
    ctx.lineTo(x0 + stentHalfW * 2, cy - stentHalfH);
    ctx.moveTo(x0, cy + stentHalfH);
    ctx.lineTo(x0 + stentHalfW * 2, cy + stentHalfH);
    ctx.stroke();
    ctx.restore();

    // Bottom hint
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      this.deployed
        ? '✓ Minimally Invasive Stent Deployed — Healthy Arterial Flow Restored'
        : 'Tip: Drag directly on the artery or use the Catheter Slider to position the stent',
      width * 0.5,
      height - 16
    );
    ctx.textAlign = 'left';
  }

  renderControls(container: HTMLElement): void {
    const aligned = this.isAligned();
    const flow = this.getBloodFlowPct();
    container.innerHTML = `
      <div class="panel-card">
        <h3 class="card-title">Minimally Invasive Stent Deployment</h3>
        <p class="card-desc">Thread the catheter to the plaque bottleneck, inflate the balloon safely (8.0–10.5 atm), and lock the mesh stent open.</p>

        <div class="slider-block">
          <div class="slider-label">
            <span>1. Catheter Position</span>
            <strong class="mono">${aligned ? 'ALIGNED ✓' : Math.round(this.catheterPos * 100) + '%'}</strong>
          </div>
          <input id="sl-cath" type="range" min="0.12" max="0.82" step="0.01" value="${this.catheterPos.toFixed(2)}" ${
            this.deployed ? 'disabled' : ''
          } />
        </div>

        <div class="slider-block">
          <div class="slider-label">
            <span>2. Balloon Pressure</span>
            <strong class="mono">${this.balloonPressureAtm.toFixed(1)} atm</strong>
          </div>
          <input id="sl-atm" type="range" min="0" max="14" step="0.2" value="${this.balloonPressureAtm.toFixed(1)}" ${
            this.deployed ? 'disabled' : ''
          } />
          <div class="range-hints">
            <span>0 atm</span>
            <span>Safe: 8.0–10.5</span>
            <span>14 atm (Tear!)</span>
          </div>
        </div>

        <div class="meter-row">
          <div class="mini-meter">
            <span>Blood Flow Restored (${flow}%)</span>
            <div class="bar-track"><div class="bar-fill ${flow >= 85 ? 'emerald' : 'cyan'}" style="width:${flow}%"></div></div>
          </div>
          <div class="mini-meter">
            <span>Vessel Wall Stress</span>
            <div class="bar-track"><div class="bar-fill ${this.balloonPressureAtm > 11.4 ? 'coral' : 'emerald'}" style="width:${Math.min(100, Math.round((this.balloonPressureAtm / 13) * 100))}%"></div></div>
          </div>
        </div>
      </div>

      <div class="btn-row">
        <button class="primary-btn" id="btn-deploy-stent" ${this.deployed ? 'disabled' : ''}>
          ${this.deployed ? 'Stent Deployed ✓' : 'Deploy & Lock Stent'}
        </button>
        ${this.deployed ? '<button class="secondary-btn" id="btn-reset-stent">Run Again</button>' : ''}
      </div>

      <div class="feedback-banner ${
        this.deployed ? 'ok' : this.vesselDamaged ? 'warn' : 'info'
      }">${this.feedback}</div>
    `;

    const slCath = container.querySelector<HTMLInputElement>('#sl-cath');
    slCath?.addEventListener('input', () => {
      this.catheterPos = Number(slCath.value);
      if (this.isAligned()) {
        this.feedback =
          'Target Aligned! Now inflate the balloon to 8.0–10.5 atm to expand the stent.';
      }
      this.cb.onControlsChanged();
    });

    const slAtm = container.querySelector<HTMLInputElement>('#sl-atm');
    slAtm?.addEventListener('input', () => {
      this.setPressure(Number(slAtm.value));
    });

    container.querySelector('#btn-deploy-stent')?.addEventListener('click', () => {
      this.deployStent();
    });

    container.querySelector('#btn-reset-stent')?.addEventListener('click', () => {
      this.resetProcedure();
    });
  }

  getStatusSummary(): { label: string; ready: boolean } {
    return {
      label: this.certified
        ? 'Station 3: Vascular Stent Deployed ✓'
        : 'Station 3: Deploy Stent Safely',
      ready: this.certified,
    };
  }
}
