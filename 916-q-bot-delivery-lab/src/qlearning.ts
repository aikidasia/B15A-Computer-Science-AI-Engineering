import {
  Action,
  EpisodeRecord,
  ForkliftRuntime,
  GridPos,
  LevelDef,
  ShapingType,
  StepResult,
  TileType,
  ToolType,
} from './types';

const DR = [-1, 0, 1, 0]; // UP, RIGHT, DOWN, LEFT
const DC = [0, 1, 0, -1];

export class QAgent {
  public level!: LevelDef;
  public rows = 0;
  public cols = 0;
  public tiles: TileType[][] = [];
  public shaping: ShapingType[][] = [];
  public startPos: GridPos = { row: 0, col: 0 };
  public goalPos: GridPos = { row: 0, col: 0 };

  public qTable: Float32Array = new Float32Array(0);
  public visited: Uint8Array = new Uint8Array(0);

  public alpha = 0.28;
  public epsilon = 0.35;
  public gamma = 0.90;

  public botRow = 0;
  public botCol = 0;
  public botFacing: Action = 1; // RIGHT
  public forklift: ForkliftRuntime | null = null;

  public episode = 0;
  public stepInEpisode = 0;
  public episodeReward = 0;
  public totalDeliveries = 0;
  public score = 0;
  public recentEpisodes: EpisodeRecord[] = [];
  public breadcrumbHitsThisEp = 0;
  public levelMastered = false;

  public breadcrumbsLeft = 0;
  public cautionsLeft = 0;
  private maxSteps = 50;

  constructor(level: LevelDef) {
    this.loadLevel(level);
  }

  public loadLevel(level: LevelDef): void {
    this.level = level;
    this.rows = level.rows;
    this.cols = level.cols;
    this.epsilon = level.defaultEpsilon;
    this.gamma = level.defaultGamma;
    this.breadcrumbsLeft = level.breadcrumbBudget;
    this.cautionsLeft = level.cautionBudget;
    this.maxSteps = Math.max(40, this.rows * this.cols * 2);

    this.tiles = [];
    this.shaping = [];
    for (let r = 0; r < this.rows; r++) {
      const rowTiles: TileType[] = [];
      const rowShape: ShapingType[] = [];
      const line = level.layout[r] || '';
      for (let c = 0; c < this.cols; c++) {
        const ch = line[c] || '.';
        if (ch === '#') {
          rowTiles.push('wall');
          rowShape.push('none');
        } else if (ch === 'S') {
          rowTiles.push('start');
          rowShape.push('none');
          this.startPos = { row: r, col: c };
        } else if (ch === 'G') {
          rowTiles.push('goal');
          rowShape.push('none');
          this.goalPos = { row: r, col: c };
        } else if (ch === 'X') {
          rowTiles.push('hazard');
          rowShape.push('none');
        } else if (ch === 'B') {
          rowTiles.push('empty');
          rowShape.push('breadcrumb');
        } else {
          rowTiles.push('empty');
          rowShape.push('none');
        }
      }
      this.tiles.push(rowTiles);
      this.shaping.push(rowShape);
    }

    this.resetQTable();
  }

  public resetQTable(): void {
    this.qTable = new Float32Array(this.rows * this.cols * 4);
    this.visited = new Uint8Array(this.rows * this.cols);
    this.episode = 0;
    this.totalDeliveries = 0;
    this.recentEpisodes = [];
    this.levelMastered = false;
    this.resetEpisode();
  }

  public resetEpisode(): void {
    this.botRow = this.startPos.row;
    this.botCol = this.startPos.col;
    this.botFacing = 1;
    this.stepInEpisode = 0;
    this.episodeReward = 0;
    this.breadcrumbHitsThisEp = 0;

    if (this.level.forklift && this.level.forklift.path.length > 0) {
      const first = this.level.forklift.path[0];
      this.forklift = {
        path: this.level.forklift.path,
        index: 0,
        dir: 1,
        row: first.row,
        col: first.col,
        prevRow: first.row,
        prevCol: first.col,
      };
    } else {
      this.forklift = null;
    }
  }

  public qIndex(r: number, c: number, a: Action): number {
    return (r * this.cols + c) * 4 + a;
  }

  public getQ(r: number, c: number, a: Action): number {
    return this.qTable[this.qIndex(r, c, a)];
  }

  public getMaxQ(r: number, c: number): number {
    const base = (r * this.cols + c) * 4;
    let m = this.qTable[base];
    for (let a = 1; a < 4; a++) {
      if (this.qTable[base + a] > m) m = this.qTable[base + a];
    }
    return m;
  }

  public getBestAction(r: number, c: number): Action {
    const base = (r * this.cols + c) * 4;
    let bestVal = -Infinity;
    const ties: Action[] = [];
    for (let a = 0; a < 4; a++) {
      const val = this.qTable[base + a];
      if (val > bestVal + 1e-6) {
        bestVal = val;
        ties.length = 0;
        ties.push(a as Action);
      } else if (Math.abs(val - bestVal) <= 1e-6) {
        ties.push(a as Action);
      }
    }
    return ties[Math.floor(Math.random() * ties.length)];
  }

  public hasVisited(r: number, c: number): boolean {
    return this.visited[r * this.cols + c] === 1;
  }

  public canEditTile(r: number, c: number): boolean {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return false;
    return this.tiles[r][c] === 'empty';
  }

  public applyTool(r: number, c: number, tool: ToolType): { changed: boolean; placed: ShapingType } {
    if (!this.canEditTile(r, c)) return { changed: false, placed: 'none' };
    const current = this.shaping[r][c];

    if (tool === 'erase') {
      if (current === 'none') return { changed: false, placed: 'none' };
      if (current === 'breadcrumb') this.breadcrumbsLeft++;
      if (current === 'caution') this.cautionsLeft++;
      this.shaping[r][c] = 'none';
      return { changed: true, placed: 'none' };
    }

    // Clicking an existing tile of the same type toggles it off
    if (current === tool) {
      if (current === 'breadcrumb') this.breadcrumbsLeft++;
      if (current === 'caution') this.cautionsLeft++;
      this.shaping[r][c] = 'none';
      return { changed: true, placed: 'none' };
    }

    if (tool === 'breadcrumb') {
      if (this.breadcrumbsLeft <= 0) return { changed: false, placed: current };
      if (current === 'caution') this.cautionsLeft++;
      this.shaping[r][c] = 'breadcrumb';
      this.breadcrumbsLeft--;
      return { changed: true, placed: 'breadcrumb' };
    }

    if (tool === 'caution') {
      if (this.cautionsLeft <= 0) return { changed: false, placed: current };
      if (current === 'breadcrumb') this.breadcrumbsLeft++;
      this.shaping[r][c] = 'caution';
      this.cautionsLeft--;
      return { changed: true, placed: 'caution' };
    }

    return { changed: false, placed: current };
  }

  private advanceForklift(): void {
    if (!this.forklift || this.forklift.path.length <= 1) return;
    const fl = this.forklift;
    fl.prevRow = fl.row;
    fl.prevCol = fl.col;
    let nextIdx = fl.index + fl.dir;
    if (nextIdx >= fl.path.length) {
      fl.dir = -1;
      nextIdx = fl.path.length - 2;
    } else if (nextIdx < 0) {
      fl.dir = 1;
      nextIdx = 1;
    }
    fl.index = nextIdx;
    fl.row = fl.path[nextIdx].row;
    fl.col = fl.path[nextIdx].col;
  }

  public step(): StepResult {
    const prevRow = this.botRow;
    const prevCol = this.botCol;
    this.visited[prevRow * this.cols + prevCol] = 1;

    // Epsilon-greedy action selection
    let action: Action;
    let wasExploring = false;
    if (Math.random() < this.epsilon) {
      action = Math.floor(Math.random() * 4) as Action;
      wasExploring = true;
    } else {
      action = this.getBestAction(prevRow, prevCol);
    }

    this.botFacing = action;
    this.stepInEpisode++;

    // Advance moving forklift
    this.advanceForklift();

    let nextRow = prevRow + DR[action];
    let nextCol = prevCol + DC[action];

    let reward = -0.25;
    let event: StepResult['event'] = 'move';
    let terminal = false;
    let rewardHackDetected = false;

    // Check bounds or wall
    if (
      nextRow < 0 ||
      nextRow >= this.rows ||
      nextCol < 0 ||
      nextCol >= this.cols ||
      this.tiles[nextRow][nextCol] === 'wall'
    ) {
      nextRow = prevRow;
      nextCol = prevCol;
      reward = -1.0;
      event = 'wall';
    } else {
      // Check forklift collision (same tile or head-on swap)
      const hitForklift =
        this.forklift !== null &&
        ((nextRow === this.forklift.row && nextCol === this.forklift.col) ||
          (nextRow === this.forklift.prevRow &&
            nextCol === this.forklift.prevCol &&
            prevRow === this.forklift.row &&
            prevCol === this.forklift.col));

      if (hitForklift) {
        reward = -15.0;
        event = 'forklift';
        terminal = true;
      } else {
        const tile = this.tiles[nextRow][nextCol];
        if (tile === 'goal') {
          reward = 30.0;
          event = 'goal';
          terminal = true;
        } else if (tile === 'hazard') {
          reward = -15.0;
          event = 'hazard';
          terminal = true;
        } else {
          const shape = this.shaping[nextRow][nextCol];
          if (shape === 'breadcrumb') {
            reward = 2.5;
            event = 'breadcrumb';
            this.breadcrumbHitsThisEp++;
            if (this.breadcrumbHitsThisEp === 4) {
              rewardHackDetected = true;
            }
          } else if (shape === 'caution') {
            reward = -6.0;
            event = 'caution';
          }
        }
      }
    }

    // Standard Tabular Q-Learning Update:
    // Q(s,a) <- Q(s,a) + alpha * (r + gamma * max(Q(s',a')) - Q(s,a))
    const idx = this.qIndex(prevRow, prevCol, action);
    const oldQ = this.qTable[idx];
    const nextMaxQ = terminal ? 0 : this.getMaxQ(nextRow, nextCol);
    const target = reward + this.gamma * nextMaxQ;
    this.qTable[idx] = oldQ + this.alpha * (target - oldQ);
    this.visited[nextRow * this.cols + nextCol] = 1;

    this.botRow = nextRow;
    this.botCol = nextCol;
    this.episodeReward += reward;

    let episodeEnded = terminal;
    if (!terminal && this.stepInEpisode >= this.maxSteps) {
      episodeEnded = true;
      event = 'timeout';
      if (this.breadcrumbHitsThisEp >= 3) {
        rewardHackDetected = true;
      }
    }

    if (episodeEnded) {
      this.episode++;
      const delivered = event === 'goal';
      const efficient = delivered && this.stepInEpisode <= this.level.targetSteps;
      if (delivered) {
        this.totalDeliveries++;
        this.score += efficient ? 150 : 100;
      }
      this.recentEpisodes.push({
        delivered,
        steps: this.stepInEpisode,
        totalReward: this.episodeReward,
        efficient,
      });
      if (this.recentEpisodes.length > 6) {
        this.recentEpisodes.shift();
      }
      if (this.getMasteryCount() >= this.level.requiredStreak) {
        this.levelMastered = true;
      }
      this.resetEpisode();
    }

    return {
      prevRow,
      prevCol,
      row: nextRow,
      col: nextCol,
      action,
      reward,
      event,
      episodeEnded,
      rewardHackDetected,
      wasExploring,
    };
  }

  public getMasteryCount(): number {
    let count = 0;
    for (const ep of this.recentEpisodes) {
      if (ep.efficient) count++;
    }
    return count;
  }

  public getAverageDeliverySteps(): number | null {
    const delivered = this.recentEpisodes.filter((e) => e.delivered);
    if (delivered.length === 0) return null;
    const sum = delivered.reduce((acc, e) => acc + e.steps, 0);
    return Math.round((sum / delivered.length) * 10) / 10;
  }
}
