import { PHASE_INFO } from './content';
import { CarnotEngineSim } from './physics';
import type { CarnotPhaseIndex, LayoutRects, PVPoint } from './types';

const PALETTE = {
  bgPaper: '#FBF5E8',
  bgGrid: 'rgba(130, 102, 68, 0.09)',
  cardBg: '#FFFDF8',
  cardBorder: '#D4BEA0',
  ink: '#2A231C',
  inkMuted: '#6B5B4A',
  brass: '#C9893C',
  brassLight: '#E8B86D',
  brassDark: '#87541E',
  steel: '#687078',
  steelLight: '#9FA8B0',
  steelDark: '#3F464D',
  hot: '#E65B28',
  hotGlow: '#FF9248',
  cold: '#2A7DA8',
  coldGlow: '#6BC2E8',
  cogen: '#2E8B57',
  cogenGlow: '#58C487',
  adiabatic: '#9B8265',
  leakWarn: '#E03E2D',
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColor(tHotNorm: number): string {
  // 0 = cool blue (#3588B5), 0.5 = warm amber (#E0A143), 1 = hot orange-red (#E85826)
  const t = Math.max(0, Math.min(1, tHotNorm));
  if (t < 0.5) {
    const k = t * 2;
    const r = Math.round(lerp(53, 224, k));
    const g = Math.round(lerp(136, 161, k));
    const b = Math.round(lerp(181, 67, k));
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    const k = (t - 0.5) * 2;
    const r = Math.round(lerp(224, 232, k));
    const g = Math.round(lerp(161, 88, k));
    const b = Math.round(lerp(67, 38, k));
    return `rgb(${r}, ${g}, ${b})`;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export class LabRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  layout: LayoutRects;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.layout = this.computeLayout(1280, 720, 64, 120);
  }

  resize(width: number, height: number, topInset: number, bottomInset: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(width));
    const h = Math.max(240, Math.floor(height));
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.layout = this.computeLayout(w, h, topInset, bottomInset);
  }

  private computeLayout(
    width: number,
    height: number,
    topInset: number,
    bottomInset: number
  ): LayoutRects {
    const isPortrait = width < height * 0.92;
    const padX = Math.max(10, Math.min(20, width * 0.02));
    const padY = Math.max(8, Math.min(14, height * 0.015));
    const usableX = padX;
    const usableY = topInset + padY;
    const usableW = Math.max(260, width - padX * 2);
    const usableH = Math.max(180, height - topInset - bottomInset - padY * 2);
    const gap = Math.max(10, Math.min(16, width * 0.015));

    let pistonPane: { x: number; y: number; w: number; h: number };
    let pvPane: { x: number; y: number; w: number; h: number };

    if (isPortrait) {
      const topH = Math.floor((usableH - gap) * 0.51);
      const botH = usableH - gap - topH;
      pistonPane = { x: usableX, y: usableY, w: usableW, h: topH };
      pvPane = { x: usableX, y: usableY + topH + gap, w: usableW, h: botH };
    } else {
      const leftW = Math.floor((usableW - gap) * 0.48);
      const rightW = usableW - gap - leftW;
      pistonPane = { x: usableX, y: usableY, w: leftW, h: usableH };
      pvPane = { x: usableX + leftW + gap, y: usableY, w: rightW, h: usableH };
    }

    return {
      isPortrait,
      width,
      height,
      pistonPane,
      pvPane,
      pistonHandle: { x: 0, y: 0, w: 0, h: 0, minY: 0, maxY: 0 },
      pvDot: { x: 0, y: 0, r: 16 },
      pvPlot: { x: 0, y: 0, w: 0, h: 0 },
      intakeValve: { x: 0, y: 0, r: 22 },
      exhaustValve: { x: 0, y: 0, r: 22 },
    };
  }

  render(sim: CarnotEngineSim, isDraggingPiston: boolean, isCoarsePointer: boolean): void {
    const ctx = this.ctx;
    const { width, height, pistonPane, pvPane } = this.layout;

    // 1. Warm Drafting Paper Background
    ctx.fillStyle = PALETTE.bgPaper;
    ctx.fillRect(0, 0, width, height);

    // Subtle blueprint drafting grid
    ctx.strokeStyle = PALETTE.bgGrid;
    ctx.lineWidth = 1;
    const gridStep = 28;
    ctx.beginPath();
    for (let x = gridStep; x < width; x += gridStep) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = gridStep; y < height; y += gridStep) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // 2. Render Cutaway Piston Engine Card
    this.drawPaneCard(pistonPane, 'CUTAWAY HEAT ENGINE');
    this.drawPistonAssembly(sim, pistonPane, isDraggingPiston, isCoarsePointer);

    // 3. Render Live PV Diagram Card
    this.drawPaneCard(pvPane, 'PRESSURE–VOLUME (PV) DIAGRAM');
    this.drawPVDiagram(sim, pvPane);
  }

  private drawPaneCard(
    rect: { x: number; y: number; w: number; h: number },
    title: string
  ): void {
    const ctx = this.ctx;
    ctx.save();
    // Soft shadow
    ctx.fillStyle = 'rgba(72, 49, 24, 0.08)';
    drawRoundedRect(ctx, rect.x + 2, rect.y + 4, rect.w, rect.h, 14);
    ctx.fill();

    // Warm cream card
    ctx.fillStyle = PALETTE.cardBg;
    ctx.strokeStyle = PALETTE.cardBorder;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    ctx.fill();
    ctx.stroke();

    // Corner brass rivets
    const rivetOffset = 9;
    ctx.fillStyle = PALETTE.brassLight;
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 1;
    for (const [rx, ry] of [
      [rect.x + rivetOffset, rect.y + rivetOffset],
      [rect.x + rect.w - rivetOffset, rect.y + rivetOffset],
      [rect.x + rivetOffset, rect.y + rect.h - rivetOffset],
      [rect.x + rect.w - rivetOffset, rect.y + rect.h - rivetOffset],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Card header text
    const compact = rect.h < 250 || rect.w < 340;
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `700 ${compact ? 10 : 11}px "SpaceMono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, rect.x + 18, rect.y + 8);
    ctx.restore();
  }

  private drawPistonAssembly(
    sim: CarnotEngineSim,
    pane: { x: number; y: number; w: number; h: number },
    isDraggingPiston: boolean,
    isCoarsePointer: boolean
  ): void {
    const ctx = this.ctx;
    const compact = pane.h < 250 || pane.w < 340;
    const innerTop = pane.y + (compact ? 24 : 30);
    const innerBottom = pane.y + pane.h - 12;
    const innerH = innerBottom - innerTop;

    // Cylinder geometry centered slightly left so Flywheel & Cogen fit nicely on the right
    const cylW = Math.max(96, Math.min(pane.w * 0.38, innerH * 0.62, 180));
    const cylH = Math.max(90, Math.min(innerH * 0.56, 210));
    const cylX = pane.x + pane.w * 0.36 - cylW * 0.5;
    const cylBottomY = innerBottom - Math.max(38, innerH * 0.19);
    const cylTopY = cylBottomY - cylH;

    // Normalized volume: 0 = compressed (low piston), 1 = expanded (high piston)
    const normV = sim.getNormalizedVolume();
    const minGasH = cylH * 0.24;
    const maxGasH = cylH * 0.86;
    const gasH = lerp(minGasH, maxGasH, normV);
    const pistonBottomY = cylBottomY - gasH;
    const pistonThickness = Math.max(16, Math.min(24, cylH * 0.13));
    const pistonTopY = pistonBottomY - pistonThickness;

    // Update interactive hitbox for piston handle
    const handleW = Math.max(48, cylW * 0.44);
    const handleH = Math.max(22, pistonThickness * 1.15);
    const rodLen = Math.max(28, innerH * 0.17);
    const handleY = pistonTopY - rodLen - handleH * 0.5;
    this.layout.pistonHandle = {
      x: cylX + cylW * 0.5 - handleW * 0.5,
      y: handleY,
      w: handleW,
      h: handleH,
      minY: cylBottomY - maxGasH - pistonThickness - rodLen,
      maxY: cylBottomY - minGasH - pistonThickness - rodLen,
    };

    const tempNorm = (sim.temperature - 250) / (900 - 250);
    const gasColor = lerpColor(tempNorm);
    const isAdiabatic = sim.phase === 1 || sim.phase === 3;
    const isHotPhase = sim.phase === 0;
    const isColdPhase = sim.phase === 2;

    // --- A. Cogeneration Heat Exchanger Loop (Right Side, bottom-to-mid) ---
    const rightColX = cylX + cylW + Math.max(20, pane.w * 0.06);
    const rightColW = Math.max(76, pane.x + pane.w - rightColX - 14);
    this.drawFlywheelAndCogen(
      sim,
      cylX + cylW * 0.5,
      pistonTopY - rodLen,
      cylX + cylW,
      cylBottomY,
      rightColX,
      innerTop,
      rightColW,
      innerBottom - innerTop,
      compact
    );

    // --- B. Thermal Baseplate (Hot Reservoir / Insulator / Cold Sink) ---
    const plateH = Math.max(24, Math.min(34, innerH * 0.13));
    const plateW = cylW + 28;
    const plateX = cylX - 14;
    const plateY = cylBottomY + 4;

    ctx.save();
    if (isHotPhase) {
      // Glowing hot reservoir plate
      const grad = ctx.createLinearGradient(plateX, plateY, plateX, plateY + plateH);
      grad.addColorStop(0, PALETTE.hotGlow);
      grad.addColorStop(1, '#B83914');
      ctx.fillStyle = grad;
      ctx.shadowColor = 'rgba(230, 91, 40, 0.45)';
      ctx.shadowBlur = 14;
      drawRoundedRect(ctx, plateX, plateY, plateW, plateH, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#7E240B';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Subtle heating coils at left and right ends (keeps center label crisp)
      ctx.strokeStyle = 'rgba(255, 211, 154, 0.85)';
      ctx.lineWidth = 2;
      for (const cx of [plateX + 12, plateX + plateW - 12]) {
        ctx.beginPath();
        ctx.arc(cx, plateY + plateH * 0.5, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (isColdPhase) {
      // Cool blue cold-sink plate with fins
      const grad = ctx.createLinearGradient(plateX, plateY, plateX, plateY + plateH);
      grad.addColorStop(0, PALETTE.coldGlow);
      grad.addColorStop(1, '#1A5778');
      ctx.fillStyle = grad;
      ctx.shadowColor = 'rgba(42, 125, 168, 0.35)';
      ctx.shadowBlur = 10;
      drawRoundedRect(ctx, plateX, plateY, plateW, plateH, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#123D54';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Cooling fins at left and right ends
      ctx.strokeStyle = 'rgba(199, 238, 255, 0.7)';
      ctx.lineWidth = 2;
      for (const fx of [plateX + 10, plateX + 16, plateX + plateW - 16, plateX + plateW - 10]) {
        ctx.beginPath();
        ctx.moveTo(fx, plateY + 5);
        ctx.lineTo(fx, plateY + plateH - 5);
        ctx.stroke();
      }
    } else {
      // Adiabatic insulated ceramic shield
      ctx.fillStyle = '#D9C7AE';
      drawRoundedRect(ctx, plateX, plateY, plateW, plateH, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.adiabatic;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Diagonal insulation hatch
      ctx.strokeStyle = 'rgba(110, 86, 58, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let hx = plateX + 10; hx < plateX + plateW - 6; hx += 12) {
        ctx.moveTo(hx, plateY + plateH - 3);
        ctx.lineTo(hx + 8, plateY + 3);
      }
      ctx.stroke();
    }

    // Baseplate label
    ctx.fillStyle = isAdiabatic ? PALETTE.ink : '#FFFDF8';
    ctx.font = `700 ${compact ? 9 : 11}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const plateLabel = isHotPhase
      ? `HOT RESERVOIR  ${sim.tHot} K`
      : isColdPhase
        ? `COLD SINK  ${sim.tCold} K`
        : 'INSULATED (Q = 0)';
    ctx.fillText(plateLabel, plateX + plateW * 0.5, plateY + plateH * 0.5 + 0.5);
    ctx.restore();

    // --- C. Cylinder Chamber & Gas Particles ---
    ctx.save();
    // Gas background fill
    const gasGrad = ctx.createLinearGradient(cylX, pistonBottomY, cylX, cylBottomY);
    gasGrad.addColorStop(0, gasColor);
    gasGrad.addColorStop(1, isHotPhase ? '#F57A36' : isColdPhase ? '#256F96' : gasColor);
    ctx.globalAlpha = 0.28 + tempNorm * 0.2;
    ctx.fillStyle = gasGrad;
    ctx.fillRect(cylX + 4, pistonBottomY, cylW - 8, gasH);
    ctx.globalAlpha = 1;

    // Animated gas molecules clipped inside chamber
    ctx.save();
    ctx.beginPath();
    ctx.rect(cylX + 5, pistonBottomY + 2, cylW - 10, Math.max(4, gasH - 4));
    ctx.clip();
    for (const pt of sim.particles) {
      const px = cylX + 6 + pt.x * (cylW - 12);
      const py = pistonBottomY + 4 + pt.y * Math.max(4, gasH - 8);
      ctx.beginPath();
      ctx.arc(px, py, pt.radius, 0, Math.PI * 2);
      ctx.fillStyle = gasColor;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // Animated Heat Flow Arrows (Q_in rising or Q_out falling)
    if (isHotPhase || isColdPhase) {
      const arrowCount = 3;
      const arrowColor = isHotPhase ? '#FF6B2B' : '#2382B5';
      for (let i = 0; i < arrowCount; i++) {
        const ax = cylX + cylW * (0.26 + i * 0.24);
        const phaseOffset = (sim.heatFlowPhase + i * 0.25) % 1;
        const ay = isHotPhase
          ? cylBottomY + 10 - phaseOffset * 32
          : cylBottomY - 22 + phaseOffset * 32;
        const alpha = Math.sin(phaseOffset * Math.PI);
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = arrowColor;
        ctx.fillStyle = arrowColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay + (isHotPhase ? 9 : -9));
        ctx.lineTo(ax, ay - (isHotPhase ? 7 : -7));
        ctx.stroke();
        // Arrowhead
        ctx.beginPath();
        const dir = isHotPhase ? -1 : 1;
        ctx.moveTo(ax, ay + dir * 9);
        ctx.lineTo(ax - 5, ay + dir * 2);
        ctx.lineTo(ax + 5, ay + dir * 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Cutaway Cylinder Steel Walls (left & right thick walls with bolts)
    const wallW = 10;
    ctx.fillStyle = PALETTE.steel;
    ctx.strokeStyle = PALETTE.steelDark;
    ctx.lineWidth = 2;
    // Left wall
    drawRoundedRect(ctx, cylX - wallW + 4, cylTopY - 4, wallW, cylH + 8, 3);
    ctx.fill();
    ctx.stroke();
    // Right wall
    drawRoundedRect(ctx, cylX + cylW - 4, cylTopY - 4, wallW, cylH + 8, 3);
    ctx.fill();
    ctx.stroke();
    // Bottom cylinder floor
    ctx.fillStyle = isHotPhase ? '#D96B38' : isColdPhase ? '#4B9AC4' : PALETTE.steelLight;
    ctx.fillRect(cylX + 3, cylBottomY - 3, cylW - 6, 6);

    // Adiabatic Insulation Jacket overlay on outer walls
    if (isAdiabatic) {
      ctx.strokeStyle = '#C9974C';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(cylX - wallW - 1, cylTopY - 6, cylW + wallW * 2 + 2, cylH + 12);
      ctx.setLineDash([]);
    }

    // --- D. Piston Head, Connecting Rod & Draggable Handle ---
    // Rod
    ctx.fillStyle = PALETTE.steelLight;
    ctx.strokeStyle = PALETTE.steelDark;
    ctx.lineWidth = 1.8;
    const rodW = Math.max(8, cylW * 0.085);
    ctx.fillRect(cylX + cylW * 0.5 - rodW * 0.5, handleY + handleH * 0.5, rodW, pistonTopY - (handleY + handleH * 0.5));
    ctx.strokeRect(cylX + cylW * 0.5 - rodW * 0.5, handleY + handleH * 0.5, rodW, pistonTopY - (handleY + handleH * 0.5));

    // Brass Piston Head
    const pGrad = ctx.createLinearGradient(cylX + 4, pistonTopY, cylX + cylW - 4, pistonTopY);
    pGrad.addColorStop(0, PALETTE.brassDark);
    pGrad.addColorStop(0.25, PALETTE.brassLight);
    pGrad.addColorStop(0.7, PALETTE.brass);
    pGrad.addColorStop(1, PALETTE.brassDark);
    ctx.fillStyle = pGrad;
    drawRoundedRect(ctx, cylX + 4, pistonTopY, cylW - 8, pistonThickness, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Piston compression rings
    ctx.strokeStyle = '#573612';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cylX + 6, pistonTopY + pistonThickness * 0.35);
    ctx.lineTo(cylX + cylW - 6, pistonTopY + pistonThickness * 0.35);
    ctx.moveTo(cylX + 6, pistonTopY + pistonThickness * 0.68);
    ctx.lineTo(cylX + cylW - 6, pistonTopY + pistonThickness * 0.68);
    ctx.stroke();

    // Draggable Brass Handle
    const hRect = this.layout.pistonHandle;
    ctx.save();
    if (isDraggingPiston) {
      ctx.shadowColor = 'rgba(201, 137, 60, 0.55)';
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = isDraggingPiston ? '#F5C469' : PALETTE.brass;
    drawRoundedRect(ctx, hRect.x, hRect.y, hRect.w, hRect.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Handle grip arrows showing direction of current phase
    const expanding = sim.phase === 0 || sim.phase === 1;
    ctx.fillStyle = '#FFFDF8';
    ctx.font = `700 ${compact ? 9 : 10}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(expanding ? '▲ DRAG' : '▼ DRAG', hRect.x + hRect.w * 0.5, hRect.y + hRect.h * 0.5 + 0.5);
    ctx.restore();

    // --- E. Intake & Exhaust Valves + Valve Leak Bleed-off Visuals ---
    const valveY = cylBottomY - cylH * 0.24;
    const intakeX = cylX - wallW - 14;
    const exhaustX = cylX + cylW + wallW + 14;
    this.layout.intakeValve = { x: intakeX, y: valveY, r: isCoarsePointer ? 26 : 20 };
    this.layout.exhaustValve = { x: exhaustX, y: valveY, r: isCoarsePointer ? 26 : 20 };

    this.drawValve(sim, intakeX, valveY, 'intake', cylX - wallW + 4, compact);
    this.drawValve(sim, exhaustX, valveY, 'exhaust', cylX + cylW + wallW - 4, compact);

    // Live temperature & pressure badge inside/beside cylinder
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${compact ? 10 : 12}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (gasH > 32) {
      // High-contrast backing pill inside chamber
      const pillW = compact ? 76 : 92;
      const pillH = compact ? 18 : 22;
      const pillX = cylX + cylW * 0.5 - pillW * 0.5;
      const pillY = pistonBottomY + gasH * 0.5 - pillH * 0.5;
      ctx.fillStyle = 'rgba(255, 253, 248, 0.88)';
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(42, 35, 28, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(`${Math.round(sim.temperature)} K`, cylX + cylW * 0.5, pillY + pillH * 0.5 + 0.5);
    }
    ctx.restore();
  }

  private drawValve(
    sim: CarnotEngineSim,
    vx: number,
    vy: number,
    side: 'intake' | 'exhaust',
    wallEdgeX: number,
    compact: boolean
  ): void {
    const ctx = this.ctx;
    const isLeaking = sim.leak.active && sim.leak.valve === side;
    const wobble = isLeaking ? Math.sin(performance.now() * 0.025) * 2.5 : 0;

    ctx.save();
    // Pipe stub connecting valve to cylinder wall
    ctx.strokeStyle = PALETTE.steelDark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wallEdgeX, vy);
    ctx.lineTo(vx, vy);
    ctx.stroke();

    // Pulsing warning ring if leaking
    if (isLeaking) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
      ctx.beginPath();
      ctx.arc(vx, vy, 16 + pulse * 7, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(224, 62, 45, ${0.18 + pulse * 0.18})`;
      ctx.fill();
      ctx.strokeStyle = PALETTE.leakWarn;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw escaping steam puffs
      for (const puff of sim.steamPuffs) {
        const t = puff.life / puff.maxLife;
        ctx.beginPath();
        ctx.arc(vx + puff.x, vy + puff.y, puff.size * (0.7 + t * 0.9), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 240, 232, ${(1 - t) * 0.78})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(180, 165, 148, ${(1 - t) * 0.5})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    } else if (sim.leak.tightenFlash > 0) {
      ctx.beginPath();
      ctx.arc(vx, vy, 16 + (1 - sim.leak.tightenFlash) * 8, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(46, 139, 87, ${sim.leak.tightenFlash})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Brass valve handwheel
    ctx.translate(vx + wobble, vy);
    ctx.fillStyle = isLeaking ? '#F05D43' : PALETTE.brass;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, compact ? 9 : 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spokes
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();

    // Warning tag below leaking valve
    if (isLeaking) {
      ctx.fillStyle = PALETTE.leakWarn;
      drawRoundedRect(ctx, -30, 14, 60, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#FFFDF8';
      ctx.font = '700 9px "SpaceMono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LEAK! TAP', 0, 22.5);
    }
    ctx.restore();
  }

  private drawFlywheelAndCogen(
    sim: CarnotEngineSim,
    pistonCenterX: number,
    pistonHandleY: number,
    cylRightX: number,
    cylBottomY: number,
    colX: number,
    colTopY: number,
    colW: number,
    colH: number,
    compact: boolean
  ): void {
    const ctx = this.ctx;
    const wheelR = Math.max(20, Math.min(colW * 0.34, colH * 0.17, 42));
    const wheelX = colX + colW * 0.52;
    const wheelY = colTopY + wheelR + (compact ? 4 : 16);

    ctx.save();
    // Crankshaft linkage from piston top to flywheel
    const crankPinX = wheelX + Math.cos(sim.flywheelAngle) * (wheelR * 0.58);
    const crankPinY = wheelY + Math.sin(sim.flywheelAngle) * (wheelR * 0.58);
    ctx.strokeStyle = PALETTE.steelDark;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(pistonCenterX, pistonHandleY + 6);
    ctx.lineTo(crankPinX, crankPinY);
    ctx.stroke();

    // Flywheel rim
    ctx.translate(wheelX, wheelY);
    ctx.rotate(sim.flywheelAngle);
    ctx.beginPath();
    ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
    ctx.fillStyle = '#EFE3CE';
    ctx.fill();
    ctx.lineWidth = compact ? 5 : 7;
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.brassLight;
    ctx.stroke();

    // Flywheel spokes
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (wheelR - 4), Math.sin(a) * (wheelR - 4));
      ctx.stroke();
    }
    // Center hub
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.steelDark;
    ctx.fill();
    ctx.restore();

    // Flywheel Work Output Label
    ctx.save();
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `700 ${compact ? 8 : 10}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('FLYWHEEL WORK', wheelX, wheelY + wheelR + 4);
    const displayW = sim.lastCycle ? Math.round(sim.lastCycle.netWork) : Math.max(0, Math.round(sim.currentCycleWork));
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${compact ? 10 : 13}px "SpaceMono", monospace`;
    ctx.fillText(`${displayW} J`, wheelX, wheelY + wheelR + (compact ? 14 : 18));

    // --- Cogeneration Heat Exchanger Box (Lower Right) ---
    const cogenW = Math.max(70, Math.min(colW - 4, 128));
    const minCogenTop = wheelY + wheelR + (compact ? 29 : 38);
    const availCogenH = Math.max(42, cylBottomY + 22 - minCogenTop);
    const cogenH = Math.min(availCogenH, Math.max(46, Math.min(colH * 0.3, 74)));
    const cogenX = wheelX - cogenW * 0.5;
    const cogenY = Math.max(minCogenTop, cylBottomY - cogenH + 14);

    // Pipe from Cold Sink / Cylinder Base into Cogeneration Exchanger
    ctx.beginPath();
    ctx.moveTo(cylRightX + 12, cylBottomY + 14);
    ctx.lineTo(cogenX, cylBottomY + 14);
    ctx.strokeStyle = sim.cogeneration ? PALETTE.cogen : '#C7B8A1';
    ctx.lineWidth = sim.cogeneration ? 5 : 3;
    ctx.stroke();

    // Animated green thermal pulses along pipe when Cogeneration is active
    if (sim.cogeneration) {
      const pulseX = lerp(cylRightX + 14, cogenX - 2, sim.cogenFlowPhase);
      ctx.beginPath();
      ctx.arc(pulseX, cylBottomY + 14, 4, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.cogenGlow;
      ctx.fill();
    }

    // Heat Exchanger Card
    ctx.fillStyle = sim.cogeneration ? '#EAF7EF' : '#F4EEE2';
    ctx.strokeStyle = sim.cogeneration ? PALETTE.cogen : '#C7B8A1';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cogenX, cogenY, cogenW, cogenH, 8);
    ctx.fill();
    ctx.stroke();

    // Serpentine heat-exchanger coil graphic
    ctx.strokeStyle = sim.cogeneration ? PALETTE.cogen : '#A69884';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const coilX0 = cogenX + 12;
    const coilX1 = cogenX + cogenW - 12;
    const coilY0 = cogenY + 18;
    const stepY = (cogenH - 34) / 3;
    ctx.moveTo(coilX0, coilY0);
    ctx.lineTo(coilX1, coilY0);
    ctx.lineTo(coilX1, coilY0 + stepY);
    ctx.lineTo(coilX0, coilY0 + stepY);
    ctx.lineTo(coilX0, coilY0 + stepY * 2);
    ctx.lineTo(coilX1, coilY0 + stepY * 2);
    ctx.stroke();

    // Label
    ctx.fillStyle = sim.cogeneration ? '#1F633E' : PALETTE.inkMuted;
    ctx.font = `700 ${compact ? 8 : 9}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(sim.cogeneration ? 'COGEN: ACTIVE' : 'COGEN: OFF', cogenX + cogenW * 0.5, cogenY + 5);
    ctx.textBaseline = 'bottom';
    const recQ = sim.lastCycle ? Math.round(sim.lastCycle.qRecovered) : 0;
    ctx.fillText(
      sim.cogeneration ? `+${recQ} J HEAT` : 'WASTE HEAT',
      cogenX + cogenW * 0.5,
      cogenY + cogenH - 4
    );
    ctx.restore();
  }

  private drawPVDiagram(
    sim: CarnotEngineSim,
    pane: { x: number; y: number; w: number; h: number }
  ): void {
    const ctx = this.ctx;
    const compact = pane.h < 250 || pane.w < 340;
    const padLeft = compact ? 44 : 54;
    const padRight = compact ? 16 : 22;
    const padTop = compact ? 30 : 36;
    const padBottom = compact ? 34 : 42;

    const plotX = pane.x + padLeft;
    const plotY = pane.y + padTop;
    const plotW = Math.max(120, pane.w - padLeft - padRight);
    const plotH = Math.max(80, pane.h - padTop - padBottom);
    this.layout.pvPlot = { x: plotX, y: plotY, w: plotW, h: plotH };

    const corners = sim.getCorners();
    const toX = (v: number) => plotX + (v / corners.vAxisMax) * plotW;
    const toY = (p: number) => plotY + plotH - (p / corners.pAxisMax) * plotH;

    ctx.save();
    // Graph paper background
    ctx.fillStyle = '#FCF9F0';
    ctx.fillRect(plotX, plotY, plotW, plotH);

    // Grid lines & axis ticks
    ctx.strokeStyle = 'rgba(130, 102, 68, 0.14)';
    ctx.lineWidth = 1;
    const vSteps = 4;
    const pSteps = 4;
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `700 ${compact ? 9 : 10}px "SpaceMono", monospace`;

    for (let i = 0; i <= vSteps; i++) {
      const vVal = (corners.vAxisMax * i) / vSteps;
      const gx = toX(vVal);
      ctx.beginPath();
      ctx.moveTo(gx, plotY);
      ctx.lineTo(gx, plotY + plotH);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(vVal.toFixed(1), gx, plotY + plotH + 5);
    }

    for (let i = 0; i <= pSteps; i++) {
      const pVal = (corners.pAxisMax * i) / pSteps;
      const gy = toY(pVal);
      ctx.beginPath();
      ctx.moveTo(plotX, gy);
      ctx.lineTo(plotX + plotW, gy);
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(pVal)}`, plotX - 6, gy);
    }

    // Axes
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plotX, plotY);
    ctx.lineTo(plotX, plotY + plotH);
    ctx.lineTo(plotX + plotW, plotY + plotH);
    ctx.stroke();

    // Axis titles
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${compact ? 9 : 11}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('VOLUME V (L)', plotX + plotW * 0.5, pane.y + pane.h - 6);

    ctx.save();
    ctx.translate(pane.x + 14, plotY + plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('PRESSURE P (kPa)', 0, 0);
    ctx.restore();

    // --- Ideal Carnot Reference Cycle (4 dashed curves) ---
    const idealPoly: { x: number; y: number }[] = [];
    for (let ph = 0 as CarnotPhaseIndex; ph < 4; ph = (ph + 1) as CarnotPhaseIndex) {
      ctx.save();
      ctx.strokeStyle = PHASE_INFO[ph].color;
      ctx.globalAlpha = ph === sim.phase ? 0.85 : 0.35;
      ctx.lineWidth = ph === sim.phase ? 2.5 : 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      const samples = 24;
      for (let i = 0; i <= samples; i++) {
        const pt = sim.sampleIdealState(ph, i / samples);
        const px = toX(pt.v);
        const py = toY(pt.p);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        if (i < samples) idealPoly.push({ x: px, y: py });
      }
      ctx.stroke();
      ctx.restore();
    }

    // Subtle ideal work area backdrop
    if (idealPoly.length > 3) {
      ctx.save();
      ctx.beginPath();
      idealPoly.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(230, 148, 56, 0.08)';
      ctx.fill();
      ctx.restore();
    }

    // --- Last Completed Loop (Shaded Work Area W) ---
    if (sim.lastCompletedLoop.length > 4) {
      this.drawWorkLoopFill(sim.lastCompletedLoop, toX, toY, sim.cycleCelebrateTimer > 0 ? 0.36 : 0.22);
    }

    // --- Live Traced Path ---
    if (sim.tracedLoop.length > 1) {
      ctx.save();
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let i = 1; i < sim.tracedLoop.length; i++) {
        const a = sim.tracedLoop[i - 1];
        const b = sim.tracedLoop[i];
        ctx.strokeStyle = PHASE_INFO[b.phase].color;
        ctx.beginPath();
        ctx.moveTo(toX(a.v), toY(a.p));
        ctx.lineTo(toX(b.v), toY(b.p));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Corner markers (1, 2, 3, 4)
    const cornerPts = [
      { label: '1', v: corners.v1, p: corners.p1 },
      { label: '2', v: corners.v2, p: corners.p2 },
      { label: '3', v: corners.v3, p: corners.p3 },
      { label: '4', v: corners.v4, p: corners.p4 },
    ];
    for (const cp of cornerPts) {
      const cx = toX(cp.v);
      const cy = toY(cp.p);
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFDF8';
      ctx.fill();
      ctx.strokeStyle = PALETTE.inkMuted;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.font = '700 9px "SpaceMono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cp.label, cx, cy + 0.5);
    }

    // Work Area Center Label
    const centerV = (corners.v1 + corners.v2 + corners.v3 + corners.v4) / 4;
    const centerP = (corners.p1 + corners.p2 + corners.p3 + corners.p4) / 4;
    const cxLabel = toX(centerV);
    const cyLabel = toY(centerP);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 248, 0.85)';
    const wTagW = compact ? 74 : 92;
    const wTagH = compact ? 22 : 26;
    drawRoundedRect(ctx, cxLabel - wTagW / 2, cyLabel - wTagH / 2, wTagW, wTagH, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 137, 60, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#8C4D14';
    ctx.font = `700 ${compact ? 9 : 11}px "SpaceMono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const workVal = sim.lastCycle ? Math.round(sim.lastCycle.netWork) : Math.max(0, Math.round(sim.currentCycleWork));
    ctx.fillText(`W = ${workVal} J`, cxLabel, cyLabel + 0.5);
    ctx.restore();

    // --- Live Glowing State Point (P, V) ---
    const dotX = toX(sim.volume);
    const dotY = toY(sim.pressure);
    this.layout.pvDot = { x: dotX, y: dotY, r: 18 };

    // If leaking, draw dashed drop line from ideal pressure to actual bled pressure
    if (sim.pressureBleed > 0.015) {
      const idealY = toY(sim.idealPressure);
      ctx.save();
      ctx.strokeStyle = PALETTE.leakWarn;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(dotX, idealY);
      ctx.lineTo(dotX, dotY);
      ctx.stroke();
      ctx.restore();
    }

    // Outer halo
    ctx.beginPath();
    ctx.arc(dotX, dotY, 12, 0, Math.PI * 2);
    ctx.fillStyle = `${PHASE_INFO[sim.phase].color}33`;
    ctx.fill();

    // Crisp dot
    ctx.beginPath();
    ctx.arc(dotX, dotY, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = sim.leak.active ? PALETTE.leakWarn : PHASE_INFO[sim.phase].color;
    ctx.fill();
    ctx.strokeStyle = '#FFFDF8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Live P, V telemetry badge in top-right of PV plot
    const badgeW = compact ? 112 : 138;
    const badgeH = compact ? 32 : 36;
    const bx = plotX + plotW - badgeW - 6;
    const by = plotY + 6;
    ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
    drawRoundedRect(ctx, bx, by, badgeW, badgeH, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cardBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 ${compact ? 9 : 10}px "SpaceMono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`P: ${Math.round(sim.pressure)} kPa`, bx + 8, by + 5);
    ctx.fillText(`V: ${sim.volume.toFixed(2)} L`, bx + 8, by + (compact ? 17 : 19));

    ctx.restore();
  }

  private drawWorkLoopFill(
    points: PVPoint[],
    toX: (v: number) => number,
    toY: (p: number) => number,
    alpha: number
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    points.forEach((pt, idx) => {
      const px = toX(pt.v);
      const py = toY(pt.p);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = `rgba(232, 134, 42, ${alpha})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(201, 110, 32, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}
