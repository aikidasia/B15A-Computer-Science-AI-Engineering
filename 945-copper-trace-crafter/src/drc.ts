import type {
  BoardState,
  DrcIssue,
  DrcResult,
  GridPos,
  Layer,
  LevelDef,
  PadDef,
  Segment,
} from './types';

export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function layerCellKey(x: number, y: number, layer: Layer): string {
  return `${x},${y}:${layer}`;
}

export function getAllPads(level: LevelDef): Map<string, PadDef> {
  const map = new Map<string, PadDef>();
  for (const comp of level.components) {
    for (const pad of comp.pads) {
      map.set(pad.id, pad);
    }
  }
  return map;
}

export function getPadAt(level: LevelDef, x: number, y: number): PadDef | null {
  for (const comp of level.components) {
    for (const pad of comp.pads) {
      if (pad.x === x && pad.y === y) return pad;
    }
  }
  return null;
}

export function isKeepout(level: LevelDef, x: number, y: number): boolean {
  return level.keepouts.some((k) => k.x === x && k.y === y);
}

export function isBlockedCell(level: LevelDef, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) return true;
  if (isKeepout(level, x, y)) return true;
  // Pads are valid endpoints even inside a component bounding box
  if (getPadAt(level, x, y)) return false;
  for (const comp of level.components) {
    if (x >= comp.x && x < comp.x + comp.w && y >= comp.y && y < comp.y + comp.h) {
      return true;
    }
  }
  return false;
}

/**
 * Returns the netId occupying (x, y) on `layer` via segments, vias, or pads.
 */
export function getCellNetOnLayer(
  level: LevelDef,
  board: BoardState,
  x: number,
  y: number,
  layer: Layer,
): string | null {
  const pad = getPadAt(level, x, y);
  if (pad) return pad.netId;
  for (const v of board.vias) {
    if (v.x === x && v.y === y) return v.netId;
  }
  for (const s of board.segments) {
    if (s.layer !== layer) continue;
    if ((s.ax === x && s.ay === y) || (s.bx === x && s.by === y)) {
      return s.netId;
    }
  }
  return null;
}

export function getAnyNetAtCell(
  level: LevelDef,
  board: BoardState,
  x: number,
  y: number,
): string | null {
  return (
    getCellNetOnLayer(level, board, x, y, 'top') ??
    getCellNetOnLayer(level, board, x, y, 'bottom')
  );
}

/**
 * Runs full automated Design Rule Check (DRC) on the current board.
 */
export function evaluateDrc(level: LevelDef, board: BoardState): DrcResult {
  const issues: DrcIssue[] = [];
  const padsById = getAllPads(level);
  const netById = new Map(level.nets.map((n) => [n.id, n]));

  // 1. Connectivity Check (BFS per net across segments, vias, and through-hole pads)
  let connectedNets = 0;
  const unconnectedPads: GridPos[] = [];

  for (const net of level.nets) {
    const netPads = net.padIds
      .map((id) => padsById.get(id))
      .filter((p): p is PadDef => Boolean(p));
    if (netPads.length < 2) {
      connectedNets++;
      continue;
    }

    // Build adjacency list of (x, y, layer) nodes for this net
    const adj = new Map<string, string[]>();
    const addEdge = (u: string, v: string) => {
      let listU = adj.get(u);
      if (!listU) {
        listU = [];
        adj.set(u, listU);
      }
      listU.push(v);
      let listV = adj.get(v);
      if (!listV) {
        listV = [];
        adj.set(v, listV);
      }
      listV.push(u);
    };

    for (const seg of board.segments) {
      if (seg.netId !== net.id) continue;
      const u = layerCellKey(seg.ax, seg.ay, seg.layer);
      const v = layerCellKey(seg.bx, seg.by, seg.layer);
      addEdge(u, v);
    }

    // Vias bridge top <-> bottom
    for (const via of board.vias) {
      if (via.netId !== net.id) continue;
      addEdge(
        layerCellKey(via.x, via.y, 'top'),
        layerCellKey(via.x, via.y, 'bottom'),
      );
    }

    // Through-hole pads bridge top <-> bottom
    for (const pad of netPads) {
      addEdge(
        layerCellKey(pad.x, pad.y, 'top'),
        layerCellKey(pad.x, pad.y, 'bottom'),
      );
    }

    const startKey = layerCellKey(netPads[0].x, netPads[0].y, 'top');
    const visited = new Set<string>([startKey]);
    const queue: string[] = [startKey];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const neighbors = adj.get(cur);
      if (!neighbors) continue;
      for (const nxt of neighbors) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }

    const missingPads = netPads.filter(
      (p) =>
        !visited.has(layerCellKey(p.x, p.y, 'top')) &&
        !visited.has(layerCellKey(p.x, p.y, 'bottom')),
    );

    if (missingPads.length === 0) {
      connectedNets++;
    } else {
      const cells = netPads.map((p) => ({ x: p.x, y: p.y }));
      unconnectedPads.push(...missingPads.map((p) => ({ x: p.x, y: p.y })));
      issues.push({
        category: 'connectivity',
        title: `Unconnected Net: ${net.id}`,
        message: `Connect all ${netPads.length} gold pads of ${net.label} (${net.id}) with a continuous copper path.`,
        netId: net.id,
        cells,
      });
    }
  }

  // 2. Short Circuit Check (sanity check across layers & vias)
  const occupied = new Map<string, string>();
  const shortCells: GridPos[] = [];
  const checkOcc = (x: number, y: number, layer: Layer, netId: string) => {
    const k = layerCellKey(x, y, layer);
    const prev = occupied.get(k);
    if (prev && prev !== netId) {
      shortCells.push({ x, y });
    } else {
      occupied.set(k, netId);
    }
  };
  for (const pad of padsById.values()) {
    checkOcc(pad.x, pad.y, 'top', pad.netId);
    checkOcc(pad.x, pad.y, 'bottom', pad.netId);
  }
  for (const v of board.vias) {
    checkOcc(v.x, v.y, 'top', v.netId);
    checkOcc(v.x, v.y, 'bottom', v.netId);
  }
  for (const s of board.segments) {
    checkOcc(s.ax, s.ay, s.layer, s.netId);
    checkOcc(s.bx, s.by, s.layer, s.netId);
  }
  if (shortCells.length > 0) {
    issues.push({
      category: 'short',
      title: 'Short Circuit Detected!',
      message:
        'Two different signals are touching on the same copper layer. Erase one or use a Via to cross on the opposite layer.',
      cells: shortCells,
    });
  }

  // 3. Thermal / Power Trace Width Check
  const overheatedSegments: Segment[] = [];
  const overheatedByNet = new Map<string, GridPos[]>();
  for (const seg of board.segments) {
    const net = netById.get(seg.netId);
    if (net && net.kind === 'power' && seg.width !== 'power') {
      overheatedSegments.push(seg);
      let list = overheatedByNet.get(net.id);
      if (!list) {
        list = [];
        overheatedByNet.set(net.id, list);
      }
      list.push({ x: seg.ax, y: seg.ay }, { x: seg.bx, y: seg.by });
    }
  }
  for (const [netId, cells] of overheatedByNet.entries()) {
    const net = netById.get(netId);
    issues.push({
      category: 'thermal',
      title: `Overheating Power Rail: ${netId}`,
      message: `${net?.label ?? netId} carries heavy current and glows hot on narrow traces! Switch to Wide Power (W) and widen the highlighted segments.`,
      netId,
      cells,
    });
  }

  // 4. Signal Integrity / Clock-to-Analog Crosstalk Check
  // Collect all cells touched by clock traces and analog traces per layer
  const clockCells: Array<{ x: number; y: number; layer: Layer }> = [];
  const analogCells: Array<{ x: number; y: number; layer: Layer }> = [];
  const clockSeen = new Set<string>();
  const analogSeen = new Set<string>();

  for (const seg of board.segments) {
    const net = netById.get(seg.netId);
    if (!net) continue;
    if (net.kind === 'clock') {
      for (const pt of [
        { x: seg.ax, y: seg.ay },
        { x: seg.bx, y: seg.by },
      ]) {
        const k = layerCellKey(pt.x, pt.y, seg.layer);
        if (!clockSeen.has(k)) {
          clockSeen.add(k);
          clockCells.push({ x: pt.x, y: pt.y, layer: seg.layer });
        }
      }
    } else if (net.kind === 'analog') {
      for (const pt of [
        { x: seg.ax, y: seg.ay },
        { x: seg.bx, y: seg.by },
      ]) {
        const k = layerCellKey(pt.x, pt.y, seg.layer);
        if (!analogSeen.has(k)) {
          analogSeen.add(k);
          analogCells.push({ x: pt.x, y: pt.y, layer: seg.layer });
        }
      }
    }
  }

  const crosstalkPairs: Array<{ a: GridPos; b: GridPos }> = [];
  const affectedAnalogKeys = new Set<string>();
  const pairSeen = new Set<string>();

  for (const c of clockCells) {
    for (const a of analogCells) {
      const dist = Math.abs(c.x - a.x) + Math.abs(c.y - a.y);
      const isSameLayerAdjacent = c.layer === a.layer && dist === 1;
      const isStackedOverlap = c.layer !== a.layer && dist === 0;
      if (isSameLayerAdjacent || isStackedOverlap) {
        affectedAnalogKeys.add(cellKey(a.x, a.y));
        const pk = `${c.x},${c.y}|${a.x},${a.y}`;
        if (!pairSeen.has(pk)) {
          pairSeen.add(pk);
          crosstalkPairs.push({
            a: { x: c.x, y: c.y },
            b: { x: a.x, y: a.y },
          });
        }
      }
    }
  }

  // Trigger crosstalk failure if 2+ analog trace cells experience interference
  const activeCrosstalkPairs =
    affectedAnalogKeys.size >= 2 ? crosstalkPairs : [];

  if (activeCrosstalkPairs.length > 0) {
    const cells: GridPos[] = [];
    for (const pair of activeCrosstalkPairs) {
      cells.push(pair.a, pair.b);
    }
    issues.push({
      category: 'crosstalk',
      title: 'Clock-to-Analog Crosstalk (EMI)',
      message:
        'A fast Clock (CLK) trace is running right alongside a delicate Analog Sensor (ANALOG_IN) trace! Leave at least 1 empty grid square between them.',
      cells,
    });
  }

  return {
    passed: issues.length === 0 && connectedNets === level.nets.length,
    connectedNets,
    totalNets: level.nets.length,
    issues,
    overheatedSegments,
    crosstalkPairs: activeCrosstalkPairs,
    unconnectedPads,
  };
}
