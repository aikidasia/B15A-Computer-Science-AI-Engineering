import type { StudioSound } from '../sound';
import type { StageContext, StageController } from '../types';

type LossyMode = 'jpeg' | 'mp3';

export class LossyStage implements StageController {
  private ctx: StageContext;
  private sound: StudioSound;
  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private c2d: CanvasRenderingContext2D | null = null;

  private mode: LossyMode = 'jpeg';
  private jpegQuality = 88; // 10..100
  private mp3Bitrate = 256; // 32..320 kbps
  private scanProgress = -1; // 0..1 while testing
  private scanPassed = false;
  private time = 0;

  // Offscreen crisp source scene for JPEG quantization
  private sourceCanvas: HTMLCanvasElement;
  private sourceCtx: CanvasRenderingContext2D | null;

  // DOM refs
  private titleEl: HTMLElement | null = null;
  private badgeEl: HTMLElement | null = null;
  private sliderEl: HTMLInputElement | null = null;
  private sliderLabelEl: HTMLElement | null = null;
  private sliderValEl: HTMLElement | null = null;
  private sizeValEl: HTMLElement | null = null;
  private sizeStatusEl: HTMLElement | null = null;
  private artifactValEl: HTMLElement | null = null;
  private artifactStatusEl: HTMLElement | null = null;
  private previewAudioBtn: HTMLButtonElement | null = null;
  private testPackBtn: HTMLButtonElement | null = null;
  private feedbackEl: HTMLElement | null = null;

  constructor(ctx: StageContext, sound: StudioSound) {
    this.ctx = ctx;
    this.sound = sound;
    this.sourceCanvas = document.createElement('canvas');
    this.sourceCanvas.width = 256;
    this.sourceCanvas.height = 160;
    this.sourceCtx = this.sourceCanvas.getContext('2d');
    this.paintCoastalSource();
  }

  private paintCoastalSource(): void {
    const g = this.sourceCtx;
    if (!g) return;
    const w = this.sourceCanvas.width;
    const h = this.sourceCanvas.height;

    // Warm sunset sky gradient
    const sky = g.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#1E3A8A');
    sky.addColorStop(0.5, '#6366F1');
    sky.addColorStop(0.85, '#FB7185');
    sky.addColorStop(1, '#FBBF24');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h * 0.65);

    // Sun
    g.beginPath();
    g.arc(w * 0.34, h * 0.44, 24, 0, Math.PI * 2);
    g.fillStyle = '#FEF08A';
    g.fill();

    // Soft clouds
    g.fillStyle = 'rgba(255, 255, 255, 0.85)';
    const drawCloud = (cx: number, cy: number, s: number) => {
      g.beginPath();
      g.arc(cx, cy, 10 * s, 0, Math.PI * 2);
      g.arc(cx + 12 * s, cy - 3 * s, 12 * s, 0, Math.PI * 2);
      g.arc(cx + 24 * s, cy, 9 * s, 0, Math.PI * 2);
      g.fill();
    };
    drawCloud(36, 32, 1.0);
    drawCloud(165, 28, 1.15);

    // Ocean
    const sea = g.createLinearGradient(0, h * 0.62, 0, h);
    sea.addColorStop(0, '#0284C7');
    sea.addColorStop(1, '#0F172A');
    g.fillStyle = sea;
    g.fillRect(0, h * 0.62, w, h * 0.38);

    // Sun reflection ripples
    g.fillStyle = 'rgba(254, 240, 138, 0.65)';
    for (let i = 0; i < 6; i++) {
      g.fillRect(w * 0.34 - (18 - i * 2), h * 0.66 + i * 7, 36 - i * 4, 3);
    }

    // Cliff & Lighthouse on right
    g.fillStyle = '#065F46';
    g.beginPath();
    g.moveTo(w * 0.62, h);
    g.lineTo(w * 0.72, h * 0.56);
    g.lineTo(w, h * 0.62);
    g.lineTo(w, h);
    g.closePath();
    g.fill();

    // Lighthouse tower
    const lx = w * 0.77;
    const ly = h * 0.24;
    g.fillStyle = '#F8FAFC';
    g.fillRect(lx, ly, 16, 54);
    g.fillStyle = '#E11D48';
    g.fillRect(lx, ly + 10, 16, 10);
    g.fillRect(lx, ly + 30, 16, 10);
    g.fillStyle = '#0F172A';
    g.fillRect(lx - 2, ly - 5, 20, 6);
    g.fillStyle = '#FDE047';
    g.fillRect(lx + 3, ly - 13, 10, 8);
    g.beginPath();
    g.moveTo(lx - 2, ly - 13);
    g.lineTo(lx + 8, ly - 22);
    g.lineTo(lx + 18, ly - 13);
    g.closePath();
    g.fillStyle = '#E11D48';
    g.fill();
  }

  public mount(container: HTMLElement): void {
    this.container = container;
    this.mode = 'jpeg';
    this.jpegQuality = 88;
    this.mp3Bitrate = 256;
    this.scanProgress = -1;

    container.innerHTML = `
      <div class="stage-grid lossy-layout">
        <div class="workbench-panel">
          <div class="panel-header">
            <div>
              <div class="panel-kicker" id="lossy-kicker">STAGE 3A • LOSSY IMAGE (JPEG)</div>
              <div class="panel-title" id="lossy-title">COASTAL_SUNSET.JPG</div>
            </div>
            <div class="panel-badge" id="lossy-badge">Hit Bandwidth + Keep Crisp</div>
          </div>

          <div class="canvas-wrap">
            <canvas id="lossy-canvas" class="workbench-canvas"></canvas>
          </div>
        </div>

        <aside class="inspector-panel">
          <div class="inspector-title">QUALITY &amp; BANDWIDTH DIAL</div>
          <div class="slider-group">
            <div class="slider-top">
              <span id="lossy-slider-label">JPEG Quality</span>
              <strong id="lossy-slider-val" class="accent-cyan">88%</strong>
            </div>
            <input type="range" id="lossy-slider" class="studio-slider" min="10" max="100" step="2" value="88" />
          </div>

          <div class="meter-card">
            <div class="meter-row">
              <span>File Size</span>
              <strong id="lossy-size-val">182 KB</strong>
            </div>
            <div class="meter-status" id="lossy-size-status">Target: ≤ 120 KB</div>
          </div>

          <div class="meter-card">
            <div class="meter-row">
              <span id="lossy-art-label">Visual Artifacts</span>
              <strong id="lossy-art-val">6%</strong>
            </div>
            <div class="meter-status" id="lossy-art-status">Keep ≤ 32% (Invisible)</div>
          </div>

          <div class="lossy-feedback" id="lossy-feedback">
            Lower quality to shrink file size without creating blocky squares!
          </div>

          <div class="lossy-actions">
            <button type="button" class="btn-secondary" id="lossy-preview-audio" style="display:none;">
              Play Audio Preview
            </button>
            <button type="button" class="btn-primary" id="lossy-test-pack">
              Test &amp; Pack
            </button>
          </div>
        </aside>
      </div>
    `;

    this.canvas = container.querySelector('#lossy-canvas');
    this.c2d = this.canvas ? this.canvas.getContext('2d') : null;
    this.titleEl = container.querySelector('#lossy-title');
    this.badgeEl = container.querySelector('#lossy-badge');
    this.sliderEl = container.querySelector('#lossy-slider');
    this.sliderLabelEl = container.querySelector('#lossy-slider-label');
    this.sliderValEl = container.querySelector('#lossy-slider-val');
    this.sizeValEl = container.querySelector('#lossy-size-val');
    this.sizeStatusEl = container.querySelector('#lossy-size-status');
    this.artifactValEl = container.querySelector('#lossy-art-val');
    this.artifactStatusEl = container.querySelector('#lossy-art-status');
    this.previewAudioBtn = container.querySelector('#lossy-preview-audio');
    this.testPackBtn = container.querySelector('#lossy-test-pack');
    this.feedbackEl = container.querySelector('#lossy-feedback');

    this.sliderEl?.addEventListener('input', () => {
      const val = Number(this.sliderEl?.value || 50);
      if (this.mode === 'jpeg') {
        this.jpegQuality = val;
      } else {
        this.mp3Bitrate = val;
      }
      this.updateMetricsUi();
    });

    this.previewAudioBtn?.addEventListener('click', () => {
      this.sound.playMp3Preview(this.mp3Bitrate);
    });

    this.testPackBtn?.addEventListener('click', () => this.onTestAndPack());

    this.resize();
    this.setupMode('jpeg');
  }

  public unmount(): void {
    this.ctx.setTutorialBanner(null);
    this.container = null;
    this.canvas = null;
    this.c2d = null;
  }

  private setupMode(mode: LossyMode): void {
    this.mode = mode;
    this.scanProgress = -1;
    const kicker = this.container?.querySelector('#lossy-kicker');
    const artLabel = this.container?.querySelector('#lossy-art-label');

    if (mode === 'jpeg') {
      if (kicker) kicker.textContent = 'STAGE 3A • LOSSY IMAGE (JPEG)';
      if (this.titleEl) this.titleEl.textContent = 'COASTAL_SUNSET.JPG — Hit ≤ 120 KB';
      if (this.sliderLabelEl) this.sliderLabelEl.textContent = 'JPEG Quality';
      if (artLabel) artLabel.textContent = 'Visual Blockiness';
      if (this.sliderEl) {
        this.sliderEl.min = '10';
        this.sliderEl.max = '100';
        this.sliderEl.step = '2';
        this.sliderEl.value = String(this.jpegQuality);
      }
      if (this.previewAudioBtn) this.previewAudioBtn.style.display = 'none';
      this.ctx.setDownloadProgress(0, 'Stage 3A: Dial JPEG Quality');
      this.ctx.showConcept('jpeg');
    } else {
      if (kicker) kicker.textContent = 'STAGE 3B • PSYCHOACOUSTIC AUDIO (MP3)';
      if (this.titleEl) this.titleEl.textContent = 'STUDIO_BEAT.MP3 — Hit ≤ 160 KB';
      if (this.sliderLabelEl) this.sliderLabelEl.textContent = 'MP3 Bitrate';
      if (artLabel) artLabel.textContent = 'Audible Distortion';
      if (this.sliderEl) {
        this.sliderEl.min = '32';
        this.sliderEl.max = '320';
        this.sliderEl.step = '16';
        this.sliderEl.value = String(this.mp3Bitrate);
      }
      if (this.previewAudioBtn) this.previewAudioBtn.style.display = 'inline-flex';
      this.ctx.setDownloadProgress(50, 'Stage 3B: Dial MP3 Bitrate');
      this.ctx.showConcept('mp3');
    }

    this.updateMetricsUi();
  }

  private computeMetrics(): {
    sizeKb: number;
    targetKb: number;
    artifactPct: number;
    maxArtifactPct: number;
    sizeOk: boolean;
    artOk: boolean;
  } {
    if (this.mode === 'jpeg') {
      // Quality 10..100 -> Size ~24..240 KB, Artifacts ~86%..2%
      // Sweet spot: Quality 54..72 -> Size 92..118 KB (<=120), Artifacts 16..31% (<=32%)
      const q = this.jpegQuality;
      const sizeKb = Math.round(18 + Math.pow(q / 100, 1.45) * 205);
      const artifactPct = Math.round(Math.max(2, Math.min(95, Math.pow((100 - q) / 90, 1.45) * 88)));
      const targetKb = 120;
      const maxArtifactPct = 32;
      return {
        sizeKb,
        targetKb,
        artifactPct,
        maxArtifactPct,
        sizeOk: sizeKb <= targetKb,
        artOk: artifactPct <= maxArtifactPct,
      };
    } else {
      // Bitrate 32..320 kbps -> Size ~32..320 KB, Distortion ~84%..2%
      // Sweet spot: Bitrate 112..160 kbps -> Size 112..160 KB (<=160), Distortion 14..29% (<=30%)
      const br = this.mp3Bitrate;
      const sizeKb = br;
      const artifactPct = Math.round(Math.max(2, Math.min(92, Math.pow((320 - br) / 288, 1.85) * 86)));
      const targetKb = 160;
      const maxArtifactPct = 30;
      return {
        sizeKb,
        targetKb,
        artifactPct,
        maxArtifactPct,
        sizeOk: sizeKb <= targetKb,
        artOk: artifactPct <= maxArtifactPct,
      };
    }
  }

  private updateMetricsUi(): void {
    const m = this.computeMetrics();
    if (this.sliderValEl) {
      this.sliderValEl.textContent =
        this.mode === 'jpeg' ? `${this.jpegQuality}%` : `${this.mp3Bitrate} kbps`;
    }
    if (this.sizeValEl) {
      this.sizeValEl.textContent = `${m.sizeKb} KB`;
      this.sizeValEl.className = m.sizeOk ? 'accent-green' : 'accent-red';
    }
    if (this.sizeStatusEl) {
      this.sizeStatusEl.textContent = m.sizeOk
        ? `PASS — Fits ≤ ${m.targetKb} KB bandwidth`
        : `TOO LARGE — Must be ≤ ${m.targetKb} KB`;
      this.sizeStatusEl.className = `meter-status ${m.sizeOk ? 'ok' : 'bad'}`;
    }
    if (this.artifactValEl) {
      this.artifactValEl.textContent = `${m.artifactPct}%`;
      this.artifactValEl.className = m.artOk ? 'accent-green' : 'accent-red';
    }
    if (this.artifactStatusEl) {
      this.artifactStatusEl.textContent = m.artOk
        ? `PASS — Artifacts invisible (≤ ${m.maxArtifactPct}%)`
        : `TOO MUCH LOSS — Keep ≤ ${m.maxArtifactPct}%`;
      this.artifactStatusEl.className = `meter-status ${m.artOk ? 'ok' : 'bad'}`;
    }
    if (this.feedbackEl) {
      if (m.sizeOk && m.artOk) {
        this.feedbackEl.textContent = 'Sweet spot found! Click "Test & Pack" to verify and save.';
      } else if (!m.sizeOk) {
        this.feedbackEl.textContent =
          this.mode === 'jpeg'
            ? 'File is still too big for bandwidth. Dial quality lower!'
            : 'Audio stream exceeds bandwidth. Lower bitrate to trim masked frequencies!';
      } else {
        this.feedbackEl.textContent =
          this.mode === 'jpeg'
            ? 'Too blocky! Raise quality slightly so details stay smooth.'
            : 'Audio sounds muddy! Raise bitrate slightly to protect vocals & treble.';
      }
    }
    if (this.badgeEl) {
      this.badgeEl.textContent = m.sizeOk && m.artOk ? 'Targets Green!' : 'Adjust Slider';
    }
  }

  private onTestAndPack(): void {
    if (this.scanProgress >= 0) return;
    const m = this.computeMetrics();
    this.scanPassed = m.sizeOk && m.artOk;
    this.scanProgress = 0;

    if (this.mode === 'mp3') {
      this.sound.playMp3Preview(this.mp3Bitrate);
    } else {
      this.sound.playClick();
    }
  }

  public resize(): void {
    if (!this.canvas) return;
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(220, parent.clientWidth);
    const h = Math.max(120, parent.clientHeight);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    if (this.c2d) {
      this.c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.scanProgress >= 0) {
      this.scanProgress += dt * 1.65;
      if (this.scanProgress >= 1) {
        this.scanProgress = -1;
        if (this.scanPassed) {
          this.sound.playProgressFill();
          this.ctx.addScore(450, 320);
          if (this.mode === 'jpeg') {
            this.ctx.showToast('COASTAL_SUNSET.JPG packed cleanly! Opening MP3 workbench...', 'success');
            this.setupMode('mp3');
          } else {
            this.ctx.setDownloadProgress(100, 'All Studio Files Packed!');
            this.ctx.showToast('STUDIO_BEAT.MP3 packed with psychoacoustic masking!', 'success');
            this.ctx.onStageComplete(3);
          }
        } else {
          this.sound.playError();
          this.ctx.showToast('Both File Size and Artifact meters must be green!', 'warn');
        }
      }
    }

    this.render();
  }

  private render(): void {
    const g = this.c2d;
    const canvas = this.canvas;
    if (!g || !canvas) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    g.fillStyle = '#0F172A';
    g.fillRect(0, 0, w, h);

    if (this.mode === 'jpeg') {
      this.renderJpegPreview(g, w, h);
    } else {
      this.renderMp3Preview(g, w, h);
    }

    // Scanline sweep during Test & Pack
    if (this.scanProgress >= 0) {
      const sx = this.scanProgress * w;
      g.fillStyle = this.scanPassed ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)';
      g.fillRect(0, 0, sx, h);
      g.fillStyle = this.scanPassed ? '#10B981' : '#F43F5E';
      g.fillRect(sx - 2, 0, 4, h);
    }
  }

  private renderJpegPreview(g: CanvasRenderingContext2D, w: number, h: number): void {
    const pad = 16;
    const aspect = this.sourceCanvas.width / this.sourceCanvas.height;
    let drawW = w - pad * 2;
    let drawH = drawW / aspect;
    if (drawH > h - pad * 2 - 22) {
      drawH = h - pad * 2 - 22;
      drawW = drawH * aspect;
    }
    const dx = Math.floor((w - drawW) * 0.5);
    const dy = Math.floor((h - drawH) * 0.5) - 6;

    // Simulate 8x8 JPEG macroblock quantization proportional to (100 - quality)
    const blockFactor = Math.max(1, Math.round(1 + Math.pow((100 - this.jpegQuality) / 90, 1.65) * 14));
    const tinyW = Math.max(16, Math.floor(this.sourceCanvas.width / blockFactor));
    const tinyH = Math.max(10, Math.floor(this.sourceCanvas.height / blockFactor));

    const temp = document.createElement('canvas');
    temp.width = tinyW;
    temp.height = tinyH;
    const tCtx = temp.getContext('2d');
    if (tCtx) {
      tCtx.drawImage(this.sourceCanvas, 0, 0, tinyW, tinyH);
      // Add color banding/posterization at low quality
      if (this.jpegQuality < 52) {
        const img = tCtx.getImageData(0, 0, tinyW, tinyH);
        const levels = Math.max(3, Math.round(3 + (this.jpegQuality / 52) * 12));
        const step = 255 / levels;
        for (let i = 0; i < img.data.length; i += 4) {
          img.data[i] = Math.round(img.data[i] / step) * step;
          img.data[i + 1] = Math.round(img.data[i + 1] / step) * step;
          img.data[i + 2] = Math.round(img.data[i + 2] / step) * step;
        }
        tCtx.putImageData(img, 0, 0);
      }

      g.save();
      g.imageSmoothingEnabled = this.jpegQuality >= 70;
      g.drawImage(temp, dx, dy, drawW, drawH);

      // Subtle 8x8 block grid overlay when over-compressed
      if (this.jpegQuality < 54) {
        const alpha = Math.min(0.45, ((54 - this.jpegQuality) / 44) * 0.45);
        g.strokeStyle = `rgba(244, 63, 94, ${alpha})`;
        g.lineWidth = 1;
        const stepX = drawW / 16;
        const stepY = drawH / 10;
        for (let x = dx; x <= dx + drawW; x += stepX) {
          g.beginPath();
          g.moveTo(x, dy);
          g.lineTo(x, dy + drawH);
          g.stroke();
        }
        for (let y = dy; y <= dy + drawH; y += stepY) {
          g.beginPath();
          g.moveTo(dx, y);
          g.lineTo(dx + drawW, y);
          g.stroke();
        }
      }

      g.strokeStyle = '#334155';
      g.lineWidth = 2;
      g.strokeRect(dx, dy, drawW, drawH);
      g.restore();
    }

    g.fillStyle = '#94A3B8';
    g.font = '700 12px "Space Mono", monospace';
    g.textAlign = 'center';
    g.fillText(`LIVE JPEG PREVIEW • QUALITY ${this.jpegQuality}%`, w * 0.5, dy + drawH + 18);
  }

  private renderMp3Preview(g: CanvasRenderingContext2D, w: number, h: number): void {
    const padX = 24;
    const padTop = 32;
    const padBottom = 42;
    const chartW = w - padX * 2;
    const chartH = h - padTop - padBottom;

    // Background chart frame
    g.fillStyle = '#1E293B';
    g.fillRect(padX, padTop, chartW, chartH);
    g.strokeStyle = '#334155';
    g.lineWidth = 1.5;
    g.strokeRect(padX, padTop, chartW, chartH);

    // Cutoff X position based on bitrate (32..320 kbps)
    const norm = (this.mp3Bitrate - 32) / (320 - 32);
    const cutoffRatio = 0.25 + norm * 0.72;
    const cutoffX = padX + chartW * cutoffRatio;

    // Shaded trimmed / masked zone to the right of cutoff
    g.fillStyle = 'rgba(244, 63, 94, 0.14)';
    g.fillRect(cutoffX, padTop, padX + chartW - cutoffX, chartH);

    // Human hearing sweet-spot zone (0..72% of spectrum)
    const bars = 28;
    const barGap = 4;
    const barW = Math.max(4, (chartW - barGap * (bars + 1)) / bars);

    for (let i = 0; i < bars; i++) {
      const ratio = (i + 0.5) / bars;
      const bx = padX + barGap + i * (barW + barGap);
      // Musical energy curve: strong bass & vocals, gentler high harmonics
      const baseEnv =
        ratio < 0.25
          ? 0.75
          : ratio < 0.62
            ? 0.65
            : ratio < 0.8
              ? 0.36
              : 0.18;
      const wave = 0.55 + 0.45 * Math.sin(this.time * 4.5 + i * 0.7);
      const barH = Math.max(8, chartH * baseEnv * wave * 0.85);
      const isTrimmed = ratio > cutoffRatio;
      const isInaudibleRegion = ratio > 0.72;

      if (isTrimmed) {
        g.fillStyle = isInaudibleRegion
          ? 'rgba(148, 163, 184, 0.28)' // safely masked!
          : 'rgba(244, 63, 94, 0.55)'; // audible loss!
      } else {
        g.fillStyle = ratio < 0.25 ? '#06B6D4' : ratio < 0.62 ? '#10B981' : '#F59E0B';
      }

      g.fillRect(bx, padTop + chartH - barH, barW, barH);
    }

    // Psychoacoustic Masking Curve (dashed yellow line)
    g.save();
    g.beginPath();
    g.setLineDash([6, 4]);
    g.strokeStyle = '#FACC15';
    g.lineWidth = 2;
    g.moveTo(cutoffX, padTop);
    g.lineTo(cutoffX, padTop + chartH);
    g.stroke();
    g.restore();

    // Cutoff label
    g.fillStyle = '#FACC15';
    g.font = '700 11px "Space Mono", monospace';
    g.textAlign = cutoffX > padX + chartW * 0.72 ? 'right' : 'left';
    const lx = cutoffX > padX + chartW * 0.72 ? cutoffX - 6 : cutoffX + 6;
    g.fillText(`CUTOFF (${this.mp3Bitrate} kbps)`, lx, padTop + 16);

    // Axis labels
    g.fillStyle = '#94A3B8';
    g.font = '700 11px "Space Mono", monospace';
    g.textAlign = 'left';
    g.fillText('BASS', padX, padTop + chartH + 18);
    g.textAlign = 'center';
    g.fillText('VOCALS & MELODY', padX + chartW * 0.44, padTop + chartH + 18);
    g.textAlign = 'right';
    g.fillText('MASKED ULTRA-HIGH', padX + chartW, padTop + chartH + 18);
  }

  public getStatusSummary(): Record<string, unknown> {
    const m = this.computeMetrics();
    return {
      mode: this.mode,
      quality: this.mode === 'jpeg' ? this.jpegQuality : this.mp3Bitrate,
      sizeKb: m.sizeKb,
      artifactPct: m.artifactPct,
      readyToPack: m.sizeOk && m.artOk,
    };
  }
}
