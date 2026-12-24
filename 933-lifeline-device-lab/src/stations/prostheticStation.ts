import { labAudio } from '../audio';
import { SimCanvasContext, StationController } from '../types';

export interface ProstheticCallbacks {
  onUnlockTerm: (termId: string) => void;
  onCompleteMilestone: (key: 'prostheticEggGrip', points: number) => void;
  onControlsChanged: () => void;
}

export class ProstheticStation implements StationController {
  readonly id = 'prosthetic' as const;
  private cb: ProstheticCallbacks;

  // Tunable myoelectric parameters
  sensorGain = 2.4; // 0.5 .. 3.0 (starts too hot so player sees crack risk!)
  thresholdPct = 28; // 10 .. 60 (%)
  dampingPct = 25; // 0 .. 100 (%)

  // Live simulation state
  emgHistory: number[] = new Array(110).fill(0);
  flexCommand = 0; // 0..1 user flex or automated test pulse
  autoTestTimer = 0;
  manualFlexing = false;

  gripForceN = 0; // 0..12 N (safe egg zone: 3.5 .. 6.2 N)
  eggLiftHeight = 0; // 0..1
  holdSafeSeconds = 0;
  eggState: 'ready' | 'lifting' | 'held' | 'cracked' | 'slipped' = 'ready';
  certified = false;
  feedback =
    'Tune Sensor Gain, Threshold, and Force Feedback Damping, then test the Egg-Grip Challenge!';

  constructor(cb: ProstheticCallbacks) {
    this.cb = cb;
  }

  enter(): void {
    this.cb.onUnlockTerm('myoelectric');
    this.cb.onUnlockTerm('force_feedback');
  }

  startEggTest(): void {
    this.eggState = 'lifting';
    this.autoTestTimer = 3.1;
    this.holdSafeSeconds = 0;
    this.eggLiftHeight = 0;
    this.gripForceN = 0;
    labAudio.playGrip();
    this.feedback = 'Reading forearm EMG signal... closing bionic fingers on egg...';
    this.cb.onControlsChanged();
  }

  setManualFlex(active: boolean): void {
    if (active && this.eggState !== 'lifting' && this.eggState !== 'held') {
      this.eggState = 'lifting';
      this.holdSafeSeconds = 0;
      this.eggLiftHeight = 0;
      labAudio.playGrip();
    }
    this.manualFlexing = active;
  }

  resetEgg(): void {
    this.eggState = 'ready';
    this.autoTestTimer = 0;
    this.manualFlexing = false;
    this.holdSafeSeconds = 0;
    this.eggLiftHeight = 0;
    this.gripForceN = 0;
    labAudio.playClick();
    this.cb.onControlsChanged();
  }

  update(dt: number, time: number): void {
    // 1. Compute live forearm muscle EMG signal (0..100%)
    const baseNoise =
      11 + Math.sin(time * 23) * 4.5 + Math.cos(time * 37) * 3.5;

    if (this.autoTestTimer > 0) {
      this.autoTestTimer = Math.max(0, this.autoTestTimer - dt);
      // Smooth ramp up and hold during auto test
      this.flexCommand = this.autoTestTimer > 0.25 ? 1 : 0;
    } else if (this.manualFlexing) {
      this.flexCommand = 1;
    } else {
      this.flexCommand = Math.max(0, this.flexCommand - dt * 4);
    }

    const activeMuscle =
      this.flexCommand * (48 + Math.sin(time * 14) * 5.5 + Math.cos(time * 29) * 3.2);
    const rawEmg = Math.min(100, Math.max(0, baseNoise + activeMuscle));

    // Shift oscilloscope history
    this.emgHistory.push(rawEmg);
    if (this.emgHistory.length > 110) {
      this.emgHistory.shift();
    }

    // 2. Apply threshold + gain + force-feedback damping
    const aboveThreshold = Math.max(0, rawEmg - this.thresholdPct);
    const amplified = (aboveThreshold / 45) * this.sensorGain * 4.6;

    // Force feedback loop gently caps overshoot near 5.0 N when damping is high
    const feedbackStrength = this.dampingPct / 100;
    let targetForce = amplified;
    if (targetForce > 4.4 && feedbackStrength > 0.2) {
      const excess = targetForce - 4.4;
      targetForce = 4.4 + excess * (1 - feedbackStrength * 0.78);
    }
    targetForce = Math.min(11.5, Math.max(0, targetForce));

    // Closing rate depends on damping (low damping = snappy overshoot!)
    const responseRate = 10 - feedbackStrength * 6.5;
    this.gripForceN += (targetForce - this.gripForceN) * Math.min(1, dt * responseRate);

    // 3. Evaluate egg physics during active grip test
    if (this.eggState === 'lifting') {
      if (this.gripForceN > 6.5) {
        this.eggState = 'cracked';
        this.autoTestTimer = 0;
        this.manualFlexing = false;
        labAudio.playCrack();
        this.feedback =
          'Egg Cracked! Force spiked to ' +
          this.gripForceN.toFixed(1) +
          ' N (> 6.5 N). Lower Sensor Gain or raise Force Feedback Damping!';
        this.cb.onControlsChanged();
      } else if (this.gripForceN >= 3.5 && this.gripForceN <= 6.3) {
        this.holdSafeSeconds += dt;
        this.eggLiftHeight = Math.min(1, this.holdSafeSeconds / 1.4);
        if (this.holdSafeSeconds >= 1.8) {
          this.eggState = 'held';
          this.certified = true;
          this.autoTestTimer = 0;
          labAudio.playSuccess();
          this.feedback =
            'Egg Lifted Intact! Smooth myoelectric tuning held ' +
            this.gripForceN.toFixed(1) +
            ' N inside the safe zone.';
          this.cb.onCompleteMilestone('prostheticEggGrip', 200);
          this.cb.onControlsChanged();
        }
      } else if (this.autoTestTimer === 0 && !this.manualFlexing && this.holdSafeSeconds < 1.8) {
        this.eggState = 'slipped';
        labAudio.playWarn();
        this.feedback =
          'Egg Slipped! Grip force stayed below 3.5 N. Try raising Sensor Gain or lowering Threshold.';
        this.cb.onControlsChanged();
      }
    }
  }

  render({ ctx, width, height, time }: SimCanvasContext): void {
    // 1. Top Oscilloscope Panel: Live Forearm EMG Waveform
    const oscX = 18;
    const oscY = 16;
    const oscW = width - 36;
    const oscH = Math.max(76, height * 0.24);

    ctx.fillStyle = 'rgba(11, 19, 32, 0.86)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(oscX, oscY, oscW, oscH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22d3ee';
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillText(
      `FOREARM EMG SIGNAL (µV)  •  THRESHOLD: ${this.thresholdPct}%`,
      oscX + 12,
      oscY + 18
    );

    // Threshold horizontal dashed line
    const threshY = oscY + oscH - 12 - (this.thresholdPct / 100) * (oscH - 34);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(oscX + 10, threshY);
    ctx.lineTo(oscX + oscW - 10, threshY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Waveform trace
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const len = this.emgHistory.length;
    for (let i = 0; i < len; i++) {
      const px = oscX + 10 + (i / (len - 1)) * (oscW - 20);
      const py = oscY + oscH - 12 - (this.emgHistory[i] / 100) * (oscH - 34);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // 2. Main Interactive Area: Articulated Bionic Hand + Egg
    const stageTop = oscY + oscH + 14;
    const stageH = height - stageTop - 16;
    const cx = width * 0.44;
    const tableY = stageTop + stageH * 0.84;
    const liftPx = this.eggLiftHeight * Math.min(64, stageH * 0.25);

    // Lab pedestal table
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 110, tableY);
    ctx.lineTo(cx + 110, tableY);
    ctx.stroke();

    // Egg coordinates
    const eggY = tableY - 34 - liftPx;
    const eggRx = 26;
    const eggRy = 34;

    // Prosthetic claw/fingers closing based on gripForceN
    const closeFrac = Math.min(1, this.gripForceN / 6.0);
    const spread = 66 - closeFrac * 36;
    const fingerColor =
      this.eggState === 'cracked'
        ? '#fb7185'
        : this.gripForceN >= 3.5 && this.gripForceN <= 6.3
          ? '#34d399'
          : '#22d3ee';

    ctx.save();
    // Bionic wrist base
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 34, eggY - 102, 68, 34, 8);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan sensor strip on wrist
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(cx - 24, eggY - 88, 48, 5);

    // Left & right articulated fingers
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + dir * 24, eggY - 70);
      ctx.lineTo(cx + dir * (spread + 14), eggY - 30);
      ctx.lineTo(cx + dir * spread, eggY + 4);
      ctx.stroke();

      // Tactile force sensor pad on fingertip
      ctx.fillStyle = fingerColor;
      ctx.shadowColor = fingerColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(cx + dir * (spread - 3), eggY + 2, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Draw the Egg
    ctx.fillStyle = this.eggState === 'cracked' ? '#fecdd3' : '#f8fafc';
    ctx.strokeStyle = this.eggState === 'cracked' ? '#fb7185' : '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, eggY, eggRx, eggRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle specular highlight on egg
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(cx - 8, eggY - 11, 5, 11, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Crack lines if cracked
    if (this.eggState === 'cracked') {
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 18, eggY - 6);
      ctx.lineTo(cx - 4, eggY + 3);
      ctx.lineTo(cx + 6, eggY - 8);
      ctx.lineTo(cx + 19, eggY + 5);
      ctx.stroke();
    }

    // Hold progress ring when lifting safely
    if (this.eggState === 'lifting' && this.holdSafeSeconds > 0) {
      const prog = Math.min(1, this.holdSafeSeconds / 1.8);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, eggY, 44, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
      ctx.stroke();
    } else if (this.eggState === 'held') {
      ctx.fillStyle = '#34d399';
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓ EGG SAFE & INTACT', cx, eggY + 52);
      ctx.textAlign = 'left';
    }
    ctx.restore();

    // 3. Vertical Grip-Force Meter on Right Side of Canvas
    const meterW = 34;
    const meterH = Math.max(120, stageH * 0.78);
    const meterX = width - 78;
    const meterY = stageTop + (stageH - meterH) * 0.5;

    ctx.fillStyle = 'rgba(11, 19, 32, 0.88)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(meterX, meterY, meterW, meterH, 8);
    ctx.fill();
    ctx.stroke();

    // Safe green zone band (3.5 N to 6.3 N out of 10 N scale)
    const safeTopY = meterY + meterH * (1 - 6.3 / 10);
    const safeBotY = meterY + meterH * (1 - 3.5 / 10);
    ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
    ctx.fillRect(meterX + 2, safeTopY, meterW - 4, safeBotY - safeTopY);

    // Crack danger band (> 6.5 N)
    const crackBotY = meterY + meterH * (1 - 6.5 / 10);
    ctx.fillStyle = 'rgba(251, 113, 133, 0.26)';
    ctx.fillRect(meterX + 2, meterY + 2, meterW - 4, crackBotY - meterY - 2);

    // Current force level bar
    const fillFrac = Math.min(1, this.gripForceN / 10);
    const fillH = fillFrac * (meterH - 4);
    ctx.fillStyle =
      this.gripForceN > 6.5
        ? '#fb7185'
        : this.gripForceN >= 3.5
          ? '#34d399'
          : '#22d3ee';
    ctx.beginPath();
    ctx.roundRect(meterX + 5, meterY + meterH - 2 - fillH, meterW - 10, fillH, 4);
    ctx.fill();

    // Meter labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 12px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${this.gripForceN.toFixed(1)}N`, meterX + meterW / 2, meterY - 8);
    ctx.fillStyle = '#34d399';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.fillText('SAFE', meterX - 22, (safeTopY + safeBotY) / 2 + 4);
    ctx.fillStyle = '#fb7185';
    ctx.fillText('CRACK', meterX - 24, meterY + 14);
    ctx.textAlign = 'left';

    // Subtle idle pulse hint
    if (this.eggState === 'ready' && Math.sin(time * 3) > 0) {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.8)';
      ctx.font = '600 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Target Grip: 3.5 – 6.2 N', cx, tableY + 22);
      ctx.textAlign = 'left';
    }
  }

  renderControls(container: HTMLElement): void {
    container.innerHTML = `
      <div class="panel-card">
        <h3 class="card-title">Myoelectric Forearm Sensor Tuner</h3>
        <p class="card-desc">Adjust signal gain, noise filter, and fingertip feedback so the bionic hand lifts the egg cleanly (3.5 – 6.2 N).</p>

        <div class="slider-block">
          <div class="slider-label">
            <span>Sensor Gain (Amplification)</span>
            <strong class="mono">${this.sensorGain.toFixed(1)}×</strong>
          </div>
          <input id="sl-gain" type="range" min="0.5" max="3.0" step="0.1" value="${this.sensorGain.toFixed(1)}" />
        </div>

        <div class="slider-block">
          <div class="slider-label">
            <span>Noise Threshold</span>
            <strong class="mono">${this.thresholdPct}%</strong>
          </div>
          <input id="sl-thresh" type="range" min="10" max="60" step="1" value="${this.thresholdPct}" />
        </div>

        <div class="slider-block">
          <div class="slider-label">
            <span>Grip-Force Feedback Damping</span>
            <strong class="mono">${this.dampingPct}%</strong>
          </div>
          <input id="sl-damp" type="range" min="0" max="100" step="5" value="${this.dampingPct}" />
        </div>
      </div>

      <div class="btn-row">
        <button class="primary-btn" id="btn-egg-test">Test Egg Grip</button>
        <button class="secondary-btn" id="btn-egg-flex">Hold to Flex</button>
      </div>
      ${
        this.eggState === 'cracked' || this.eggState === 'slipped'
          ? '<button class="ghost-btn" id="btn-egg-reset">Load Fresh Egg</button>'
          : ''
      }

      <div class="feedback-banner ${
        this.eggState === 'held'
          ? 'ok'
          : this.eggState === 'cracked' || this.eggState === 'slipped'
            ? 'warn'
            : 'info'
      }">${this.feedback}</div>
    `;

    const slGain = container.querySelector<HTMLInputElement>('#sl-gain');
    slGain?.addEventListener('input', () => {
      this.sensorGain = Number(slGain.value);
      this.cb.onControlsChanged();
    });

    const slThresh = container.querySelector<HTMLInputElement>('#sl-thresh');
    slThresh?.addEventListener('input', () => {
      this.thresholdPct = Number(slThresh.value);
      this.cb.onControlsChanged();
    });

    const slDamp = container.querySelector<HTMLInputElement>('#sl-damp');
    slDamp?.addEventListener('input', () => {
      this.dampingPct = Number(slDamp.value);
      this.cb.onControlsChanged();
    });

    container.querySelector('#btn-egg-test')?.addEventListener('click', () => {
      this.startEggTest();
    });

    const flexBtn = container.querySelector<HTMLButtonElement>('#btn-egg-flex');
    if (flexBtn) {
      flexBtn.addEventListener('pointerdown', () => this.setManualFlex(true));
      flexBtn.addEventListener('pointerup', () => this.setManualFlex(false));
      flexBtn.addEventListener('pointerleave', () => this.setManualFlex(false));
    }

    container.querySelector('#btn-egg-reset')?.addEventListener('click', () => {
      this.resetEgg();
    });
  }

  getStatusSummary(): { label: string; ready: boolean } {
    return {
      label: this.certified
        ? 'Station 2: Egg-Grip Certified ✓'
        : 'Station 2: Tune Grip to Lift Egg Safely',
      ready: this.certified,
    };
  }
}
