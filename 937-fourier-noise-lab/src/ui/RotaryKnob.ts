export interface RotaryKnobOptions {
  id: string;
  label: string;
  min: number;
  max: number;
  value: number;
  step?: number;
  logarithmic?: boolean;
  accentColor: string;
  formatValue: (v: number) => string;
  onChange: (value: number) => void;
  onTick?: (norm: number) => void;
}

/**
 * Tactile virtual rotary knob supporting vertical/horizontal pointer drag,
 * touch drag, wheel scroll, keyboard arrows, and fine-tune +/- buttons.
 */
export class RotaryKnob {
  public el: HTMLDivElement;
  private opts: RotaryKnobOptions;
  private value: number;
  private dialGroup: SVGGElement;
  private arcPath: SVGPathElement;
  private valueEl: HTMLSpanElement;
  private dragging = false;
  private startY = 0;
  private startX = 0;
  private startNorm = 0;
  private lastTickBucket = -1;

  constructor(opts: RotaryKnobOptions) {
    this.opts = opts;
    this.value = opts.value;

    this.el = document.createElement('div');
    this.el.className = 'rotary-knob';
    this.el.id = opts.id;

    const labelEl = document.createElement('div');
    labelEl.className = 'knob-label';
    labelEl.textContent = opts.label;

    const dialWrap = document.createElement('div');
    dialWrap.className = 'knob-dial-wrap';
    dialWrap.tabIndex = 0;
    dialWrap.setAttribute('role', 'slider');
    dialWrap.setAttribute('aria-label', opts.label);
    dialWrap.setAttribute('aria-valuemin', String(opts.min));
    dialWrap.setAttribute('aria-valuemax', String(opts.max));

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 80 80');
    svg.classList.add('knob-svg');

    // Track background arc (-135 deg to +135 deg)
    const trackPath = document.createElementNS(svgNS, 'path');
    trackPath.setAttribute('d', this.describeArc(40, 40, 32, -135, 135));
    trackPath.setAttribute('fill', 'none');
    trackPath.setAttribute('stroke', 'rgba(148, 163, 184, 0.22)');
    trackPath.setAttribute('stroke-width', '5');
    trackPath.setAttribute('stroke-linecap', 'round');
    svg.appendChild(trackPath);

    // Active illuminated value arc
    this.arcPath = document.createElementNS(svgNS, 'path');
    this.arcPath.setAttribute('fill', 'none');
    this.arcPath.setAttribute('stroke', opts.accentColor);
    this.arcPath.setAttribute('stroke-width', '5');
    this.arcPath.setAttribute('stroke-linecap', 'round');
    svg.appendChild(this.arcPath);

    // Metallic brushed knob cap
    const capOuter = document.createElementNS(svgNS, 'circle');
    capOuter.setAttribute('cx', '40');
    capOuter.setAttribute('cy', '40');
    capOuter.setAttribute('r', '23');
    capOuter.setAttribute('fill', '#11182f');
    capOuter.setAttribute('stroke', 'rgba(148, 163, 184, 0.45)');
    capOuter.setAttribute('stroke-width', '1.5');
    svg.appendChild(capOuter);

    const capInner = document.createElementNS(svgNS, 'circle');
    capInner.setAttribute('cx', '40');
    capInner.setAttribute('cy', '40');
    capInner.setAttribute('r', '18');
    capInner.setAttribute('fill', '#1b2646');
    svg.appendChild(capInner);

    // Rotating pointer needle group
    this.dialGroup = document.createElementNS(svgNS, 'g');
    const needle = document.createElementNS(svgNS, 'line');
    needle.setAttribute('x1', '40');
    needle.setAttribute('y1', '40');
    needle.setAttribute('x2', '40');
    needle.setAttribute('y2', '21');
    needle.setAttribute('stroke', opts.accentColor);
    needle.setAttribute('stroke-width', '3');
    needle.setAttribute('stroke-linecap', 'round');
    this.dialGroup.appendChild(needle);

    const centerDot = document.createElementNS(svgNS, 'circle');
    centerDot.setAttribute('cx', '40');
    centerDot.setAttribute('cy', '40');
    centerDot.setAttribute('r', '3');
    centerDot.setAttribute('fill', '#e2e8f0');
    this.dialGroup.appendChild(centerDot);
    svg.appendChild(this.dialGroup);

    dialWrap.appendChild(svg);

    // Readout + fine-step +/- row for crisp precision on desktop & mobile
    const footer = document.createElement('div');
    footer.className = 'knob-footer';

    const btnMinus = document.createElement('button');
    btnMinus.type = 'button';
    btnMinus.className = 'knob-step-btn';
    btnMinus.textContent = '−';
    btnMinus.setAttribute('aria-label', `Decrease ${opts.label}`);
    btnMinus.addEventListener('click', (e) => {
      e.stopPropagation();
      this.nudge(-0.04);
    });

    this.valueEl = document.createElement('span');
    this.valueEl.className = 'knob-value';

    const btnPlus = document.createElement('button');
    btnPlus.type = 'button';
    btnPlus.className = 'knob-step-btn';
    btnPlus.textContent = '+';
    btnPlus.setAttribute('aria-label', `Increase ${opts.label}`);
    btnPlus.addEventListener('click', (e) => {
      e.stopPropagation();
      this.nudge(0.04);
    });

    footer.append(btnMinus, this.valueEl, btnPlus);
    this.el.append(labelEl, dialWrap, footer);

    this.bindInteraction(dialWrap);
    this.renderVisual();
  }

  private valueToNorm(v: number): number {
    const { min, max, logarithmic } = this.opts;
    const clamped = Math.max(min, Math.min(max, v));
    if (logarithmic && min > 0) {
      return (Math.log(clamped) - Math.log(min)) / (Math.log(max) - Math.log(min));
    }
    return (clamped - min) / (max - min);
  }

  private normToValue(n: number): number {
    const { min, max, logarithmic, step } = this.opts;
    const clamped = Math.max(0, Math.min(1, n));
    let raw: number;
    if (logarithmic && min > 0) {
      raw = min * Math.pow(max / min, clamped);
    } else {
      raw = min + clamped * (max - min);
    }
    if (step && step > 0) {
      raw = Math.round(raw / step) * step;
    }
    return Math.max(min, Math.min(max, raw));
  }

  private nudge(deltaNorm: number): void {
    const nextNorm = Math.max(0, Math.min(1, this.valueToNorm(this.value) + deltaNorm));
    const nextVal = this.normToValue(nextNorm);
    if (nextVal !== this.value) {
      this.value = nextVal;
      this.renderVisual();
      this.opts.onChange(this.value);
      this.opts.onTick?.(nextNorm);
    }
  }

  private bindInteraction(dialWrap: HTMLElement): void {
    dialWrap.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dialWrap.setPointerCapture(e.pointerId);
      this.dragging = true;
      this.startY = e.clientY;
      this.startX = e.clientX;
      this.startNorm = this.valueToNorm(this.value);
      this.el.classList.add('is-dragging');
    });

    dialWrap.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dy = this.startY - e.clientY;
      const dx = e.clientX - this.startX;
      const delta = (dy + dx * 0.5) / 150;
      const nextNorm = Math.max(0, Math.min(1, this.startNorm + delta));
      const nextVal = this.normToValue(nextNorm);
      if (nextVal !== this.value) {
        this.value = nextVal;
        this.renderVisual();
        this.opts.onChange(this.value);
        const bucket = Math.floor(nextNorm * 24);
        if (bucket !== this.lastTickBucket) {
          this.lastTickBucket = bucket;
          this.opts.onTick?.(nextNorm);
        }
      }
    });

    const stopDrag = () => {
      this.dragging = false;
      this.el.classList.remove('is-dragging');
    };
    dialWrap.addEventListener('pointerup', stopDrag);
    dialWrap.addEventListener('pointercancel', stopDrag);

    dialWrap.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.nudge(e.deltaY < 0 ? 0.025 : -0.025);
      },
      { passive: false }
    );

    dialWrap.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        this.nudge(0.03);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        this.nudge(-0.03);
      }
    });
  }

  public setValue(v: number): void {
    this.value = Math.max(this.opts.min, Math.min(this.opts.max, v));
    this.renderVisual();
  }

  public setDisabled(disabled: boolean): void {
    this.el.classList.toggle('is-disabled', disabled);
  }

  private renderVisual(): void {
    const norm = this.valueToNorm(this.value);
    const angle = -135 + norm * 270;
    this.dialGroup.setAttribute('transform', `rotate(${angle} 40 40)`);
    if (norm > 0.005) {
      this.arcPath.setAttribute('d', this.describeArc(40, 40, 32, -135, angle));
    } else {
      this.arcPath.setAttribute('d', '');
    }
    this.valueEl.textContent = this.opts.formatValue(this.value);
  }

  private polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  private describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
    const start = this.polarToCartesian(cx, cy, r, endAngle);
    const end = this.polarToCartesian(cx, cy, r, startAngle);
    const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  }
}
