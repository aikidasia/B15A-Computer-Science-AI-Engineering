import { forwardHidden, predictSingle } from './math';
import type {
  DataPoint,
  DataWave,
  HiddenLayerParams,
  SingleNeuronParams,
} from './types';

export interface NetworkRenderState {
  mode: 'single' | 'hidden';
  single: SingleNeuronParams;
  hidden: HiddenLayerParams;
  hoveredPoint: DataPoint | null;
  activeHiddenFocus: 'h1' | 'h2' | 'out' | null;
  accuracy: number;
  xorHintVisible: boolean;
  dataWaves: DataWave[];
  time: number;
}

interface NodePos {
  x: number;
  y: number;
  label: string;
  subLabel?: string;
  value?: string;
  color: string;
  radius: number;
  highlight?: boolean;
}

export class NetworkRenderer {
  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: NetworkRenderState
  ): void {
    ctx.clearRect(0, 0, width, height);

    // Dark translucent neural panel backdrop
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#0c1324');
    bg.addColorStop(1, '#090e1c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const compact = height < 110;
    const padX = Math.max(30, width * 0.13);
    const padY = compact ? Math.max(12, height * 0.14) : Math.max(24, height * 0.18);
    const waveBoost = state.dataWaves.length > 0 ? 1 : 0;

    // Live hovered signal values if inspecting a point
    const hp = state.hoveredPoint;
    let outVal: number | null = null;
    let h1Val: number | null = null;
    let h2Val: number | null = null;
    if (hp) {
      if (state.mode === 'single') {
        outVal = predictSingle(hp.x1, hp.x2, state.single);
      } else {
        const f = forwardHidden(hp.x1, hp.x2, state.hidden);
        h1Val = f.h1;
        h2Val = f.h2;
        outVal = f.out;
      }
    }

    const rBase = compact
      ? Math.max(9.5, Math.min(13, height * 0.125))
      : Math.max(15, Math.min(22, Math.min(width, height) * 0.11));

    if (state.mode === 'single') {
      const xIn = padX;
      const xOut = width - padX;
      const topY = compact ? rBase + 5 : padY + (height - padY * 2) * 0.1;
      const botY = compact ? height - rBase - 5 : padY + (height - padY * 2) * 0.92;
      const y1 = topY;
      const y2 = (topY + botY) * 0.5;
      const yBias = botY;
      const yOut = height * 0.5;

      const nX1: NodePos = {
        x: xIn,
        y: y1,
        label: 'x₁',
        value: hp ? hp.x1.toFixed(1) : undefined,
        color: '#38bdf8',
        radius: rBase,
      };
      const nX2: NodePos = {
        x: xIn,
        y: y2,
        label: 'x₂',
        value: hp ? hp.x2.toFixed(1) : undefined,
        color: '#38bdf8',
        radius: rBase,
      };
      const nBias: NodePos = {
        x: xIn,
        y: yBias,
        label: '+1',
        subLabel: 'Bias',
        color: '#a78bfa',
        radius: rBase * 0.82,
      };
      const nOut: NodePos = {
        x: xOut,
        y: yOut,
        label: 'ŷ',
        subLabel: 'σ',
        value: outVal !== null ? `${Math.round(outVal * 100)}%` : undefined,
        color: state.accuracy >= 1 ? '#22d3ee' : '#f472b6',
        radius: rBase * 1.18,
        highlight: waveBoost > 0,
      };

      // Draw synapses
      this.drawSynapse(ctx, nX1, nOut, state.single.w1, 'w₁', state.time, waveBoost, 0.38);
      this.drawSynapse(ctx, nX2, nOut, state.single.w2, 'w₂', state.time + 0.35, waveBoost, 0.42);
      this.drawSynapse(ctx, nBias, nOut, state.single.b, 'b', state.time + 0.7, waveBoost, 0.48);

      // If XOR hint is active, draw a glowing golden spark ghost node in the center!
      if (state.xorHintVisible) {
        const mx = (xIn + xOut) * 0.5;
        const my = height * 0.48;
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 6);
        const rHint = rBase * (1.28 + pulse * 0.12);
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.beginPath();
        ctx.arc(mx, my, rHint, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(250, 204, 21, ${(0.6 + pulse * 0.4).toFixed(2)})`;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(mx, my, rHint, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fde047';
        ctx.font = '700 11.5px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡ +Layer', mx, my);
        ctx.restore();
      }

      this.drawNode(ctx, nX1, state.time);
      this.drawNode(ctx, nX2, state.time);
      this.drawNode(ctx, nBias, state.time);
      this.drawNode(ctx, nOut, state.time);

      // Layer captions
      if (!compact) {
        this.drawLayerCaption(ctx, xIn, 10, 'INPUTS');
        this.drawLayerCaption(ctx, xOut, 10, 'PERCEPTRON');
      }
    } else {
      const h = state.hidden;
      const xIn = padX * 0.85;
      const xHid = width * 0.5;
      const xOut = width - padX * 0.85;

      const yTop = padY + (height - padY * 2) * 0.16;
      const yBot = padY + (height - padY * 2) * 0.82;
      const yMid = height * 0.5;

      const actSymbol =
        h.activation === 'sigmoid' ? 'σ' : h.activation === 'tanh' ? 'tanh' : 'ReLU';

      const nX1: NodePos = {
        x: xIn,
        y: yTop,
        label: 'x₁',
        value: hp ? hp.x1.toFixed(1) : undefined,
        color: '#38bdf8',
        radius: rBase * 0.92,
      };
      const nX2: NodePos = {
        x: xIn,
        y: yBot,
        label: 'x₂',
        value: hp ? hp.x2.toFixed(1) : undefined,
        color: '#38bdf8',
        radius: rBase * 0.92,
      };
      const nH1: NodePos = {
        x: xHid,
        y: yTop,
        label: 'h₁',
        subLabel: actSymbol,
        value: h1Val !== null ? h1Val.toFixed(2) : undefined,
        color: '#38bdf8',
        radius: rBase * 1.02,
        highlight: state.activeHiddenFocus === 'h1' || waveBoost > 0,
      };
      const nH2: NodePos = {
        x: xHid,
        y: yBot,
        label: 'h₂',
        subLabel: actSymbol,
        value: h2Val !== null ? h2Val.toFixed(2) : undefined,
        color: '#c084fc',
        radius: rBase * 1.02,
        highlight: state.activeHiddenFocus === 'h2' || waveBoost > 0,
      };
      const nOut: NodePos = {
        x: xOut,
        y: yMid,
        label: 'ŷ',
        subLabel: 'σ',
        value: outVal !== null ? `${Math.round(outVal * 100)}%` : undefined,
        color: state.accuracy >= 1 ? '#22d3ee' : '#f472b6',
        radius: rBase * 1.12,
        highlight: state.activeHiddenFocus === 'out' || waveBoost > 0,
      };

      // Input -> Hidden synapses
      this.drawSynapse(ctx, nX1, nH1, h.h1w1, '', state.time, waveBoost, 0.35);
      this.drawSynapse(ctx, nX2, nH1, h.h1w2, '', state.time + 0.25, waveBoost, 0.32);
      this.drawSynapse(ctx, nX1, nH2, h.h2w1, '', state.time + 0.5, waveBoost, 0.68);
      this.drawSynapse(ctx, nX2, nH2, h.h2w2, '', state.time + 0.75, waveBoost, 0.65);

      // Hidden -> Output synapses
      this.drawSynapse(ctx, nH1, nOut, h.ow1, 'ow₁', state.time + 0.2, waveBoost, 0.45);
      this.drawSynapse(ctx, nH2, nOut, h.ow2, 'ow₂', state.time + 0.6, waveBoost, 0.45);

      this.drawNode(ctx, nX1, state.time);
      this.drawNode(ctx, nX2, state.time);
      this.drawNode(ctx, nH1, state.time);
      this.drawNode(ctx, nH2, state.time);
      this.drawNode(ctx, nOut, state.time);

      this.drawLayerCaption(ctx, xIn, 12, 'INPUTS');
      this.drawLayerCaption(ctx, xHid, 12, `HIDDEN (${actSymbol})`);
      this.drawLayerCaption(ctx, xOut, 12, 'OUTPUT');
    }
  }

  private drawLayerCaption(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  private drawSynapse(
    ctx: CanvasRenderingContext2D,
    a: NodePos,
    b: NodePos,
    weight: number,
    tag: string,
    time: number,
    waveBoost: number,
    labelT: number
  ): void {
    const absW = Math.min(4, Math.abs(weight));
    const isPos = weight >= 0;
    const strokeColor = isPos ? '#22d3ee' : '#fb7185';
    const thickness = Math.max(1.2, 1.2 + absW * 1.45);
    const alpha = Math.min(1, 0.28 + (absW / 4) * 0.72);

    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = thickness + waveBoost * 1.4;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = 6 + absW * 2.5 + waveBoost * 8;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Animated signal pulse traveling along active synapse
    if (absW > 0.15) {
      const speed = 0.45 + absW * 0.14;
      const t = (time * speed) % 1;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2.2, thickness * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }

    // Weight tag pill
    if (tag) {
      const lx = a.x + (b.x - a.x) * labelT;
      const ly = a.y + (b.y - a.y) * labelT - 10;
      ctx.globalAlpha = 0.95;
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(lx - 24, ly - 8, 48, 16);
      ctx.fillStyle = isPos ? '#67e8f9' : '#fda4af';
      ctx.font = '700 10px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${tag}:${weight >= 0 ? '+' : ''}${weight.toFixed(1)}`, lx, ly);
    }

    ctx.restore();
  }

  private drawNode(ctx: CanvasRenderingContext2D, node: NodePos, time: number): void {
    ctx.save();
    const pulse = node.highlight ? 1 + Math.sin(time * 6) * 0.08 : 1;
    const r = node.radius * pulse;

    // Outer glow
    ctx.shadowColor = node.color;
    ctx.shadowBlur = node.highlight ? 20 : 12;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Rim
    ctx.strokeStyle = node.color;
    ctx.lineWidth = node.highlight ? 3 : 2.2;
    ctx.stroke();

    // Inner text
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.round(r * 0.72)}px "Chakra Petch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (node.value) {
      ctx.fillText(node.label, node.x, node.y - r * 0.28);
      ctx.fillStyle = '#bae6fd';
      ctx.font = `700 ${Math.round(r * 0.5)}px "Space Mono", monospace`;
      ctx.fillText(node.value, node.x, node.y + r * 0.34);
    } else if (node.subLabel) {
      ctx.fillText(node.label, node.x, node.y - r * 0.2);
      ctx.fillStyle = node.color;
      ctx.font = `700 ${Math.round(r * 0.44)}px "Space Mono", monospace`;
      ctx.fillText(node.subLabel, node.x, node.y + r * 0.38);
    } else {
      ctx.fillText(node.label, node.x, node.y + 1);
    }
    ctx.restore();
  }
}
