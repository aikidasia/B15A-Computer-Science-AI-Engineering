import EventEmitter from 'eventemitter3';
import {
  Branch,
  CommitNode,
  ConceptId,
  ConflictSpec,
  DiffLine,
  EnergyPulse,
  GameScreen,
  ScheduledEvent,
  SprintConfig,
} from './types';
import { DEV_MAP, getSprintConfig, TUTORIAL_STEPS } from './data';

const LANE_ORDER = [-1, 1, -2, 2, -3, 3, -4, 4];

export interface SimEvents {
  change: () => void;
  concept: (id: ConceptId) => void;
  sfx: (key: 'select' | 'commit' | 'test_run' | 'test_pass' | 'test_fail' | 'cherry_pick' | 'conflict' | 'merge' | 'release') => void;
  toast: (payload: { commitId: string; text: string; color: string }) => void;
  confetti: () => void;
  conflictOpen: (branchId: string, conflict: ConflictSpec) => void;
  releaseShipped: (payload: { version: string; sprint: number; scoreDelta: number; morale: number; cleanStreak: number }) => void;
}

export class CommitGraphSim extends EventEmitter<SimEvents> {
  screen: GameScreen = 'title';
  paused = false;
  elapsed = 0;

  sprintNumber = 1;
  sprintConfig: SprintConfig = getSprintConfig(1);
  score = 0;
  morale = 75;
  cleanConflictStreak = 0;

  mergesDone = 0;
  hotfixesDone = 0;
  releaseShipped = false;

  branches: Branch[] = [];
  commits: CommitNode[] = [];
  pulses: EnergyPulse[] = [];

  selectedCommitId: string | null = null;
  activeConflictBranchId: string | null = null;

  seenConcepts = new Set<ConceptId>();
  tutorialStep = 0;
  tutorialActive = false;

  private nextCol = 1;
  private commitCounter = 1;
  private fixMetadata = new Map<string, { message: string; diff: DiffLine[] }>();
  private demoTimer = 0;

  constructor() {
    super();
    this.setupDemoGraph();
  }

  private makeHash(): string {
    const seed = (this.commitCounter * 2654435761 + this.sprintNumber * 9973) >>> 0;
    return seed.toString(16).padStart(6, '0').slice(0, 6);
  }

  private allocLane(): number {
    const used = new Set(this.branches.filter((b) => b.id !== 'main' && !b.merged).map((b) => b.lane));
    for (const lane of LANE_ORDER) {
      if (!used.has(lane)) return lane;
    }
    return LANE_ORDER[this.branches.length % LANE_ORDER.length];
  }

  /** Populates an animated background commit graph for the Title screen */
  setupDemoGraph(): void {
    this.screen = 'title';
    this.branches = [];
    this.commits = [];
    this.pulses = [];
    this.nextCol = 1;
    this.commitCounter = 1;
    this.demoTimer = 0;

    const rootId = this.createCommit({
      branchId: 'main',
      parentIds: [],
      developerId: 'maya',
      message: 'Initial StudySpark repository',
      filePath: 'src/app.ts',
      diff: [{ type: 'add', text: 'export const appName = "StudySpark";' }],
      col: 0,
      lane: 0,
      testStatus: 'passed',
      isBuggy: false,
      isHotfix: false,
      isMergeCommit: false,
      releaseTag: 'v0.9',
    });

    this.branches.push({
      id: 'main',
      name: 'main',
      developerId: 'maya',
      color: '#22d3ee',
      lane: 0,
      baseCommitId: rootId,
      headCommitId: rootId,
      merged: false,
      locked: false,
      fixTimer: 0,
      fixDuration: 0,
      isWip: false,
    });

    // Spawn lively demo branches spanning across the title canvas
    const b1 = this.spawnBranchInternal('feat/neon-ui', 'maya', 'Add neon branch graph theme', 'src/theme.ts', [{ type: 'add', text: 'neonGlow: true' }], false, false, false);
    const b2 = this.spawnBranchInternal('feat/ci-runner', 'devon', 'Run automated unit test suite', 'src/ci.ts', [{ type: 'add', text: 'runTests();' }], false, false, false);
    this.spawnBranchInternal('feat/hotfix-lab', 'priya', 'HOTFIX: guard empty note crash', 'src/notes.ts', [{ type: 'add', text: 'if (!note) return;' }], false, true, true);
    this.spawnBranchInternal('feat/touch-pad', 'leo', 'Add tablet swipe controls', 'src/input.ts', [{ type: 'add', text: 'swipe: true' }], false, false, false);
    this.spawnBranchInternal('feat/emoji-bar', 'hana', 'Add study reaction emojis', 'src/chat.ts', [{ type: 'add', text: 'emojis: true' }], false, false, false);
    const b1Head = this.getCommit(b1.headCommitId);
    const b2Head = this.getCommit(b2.headCommitId);
    if (b1Head) b1Head.testStatus = 'passed';
    if (b2Head) b2Head.testStatus = 'passed';
    this.emit('change');
  }

  startSprint(sprintNum: number, initialSeenConcepts?: ConceptId[]): void {
    if (initialSeenConcepts) {
      for (const c of initialSeenConcepts) this.seenConcepts.add(c);
    }
    this.screen = 'playing';
    this.paused = false;
    this.elapsed = 0;
    this.sprintNumber = sprintNum;
    this.sprintConfig = getSprintConfig(sprintNum);
    this.mergesDone = 0;
    this.hotfixesDone = 0;
    this.releaseShipped = false;
    this.branches = [];
    this.commits = [];
    this.pulses = [];
    this.selectedCommitId = null;
    this.activeConflictBranchId = null;
    this.fixMetadata.clear();
    this.nextCol = 1;
    this.commitCounter = 1;
    this.tutorialActive = this.sprintConfig.isTutorial;
    this.tutorialStep = 0;

    const prevVersion = sprintNum === 1 ? 'v0.9' : `v1.${sprintNum - 2}`;
    const rootId = this.createCommit({
      branchId: 'main',
      parentIds: [],
      developerId: 'eli',
      message: `Baseline ${prevVersion} green build`,
      filePath: 'src/app.ts',
      diff: [{ type: 'ctx', text: `export const version = "${prevVersion}";` }],
      col: 0,
      lane: 0,
      testStatus: 'passed',
      isBuggy: false,
      isHotfix: false,
      isMergeCommit: false,
      releaseTag: prevVersion,
    });

    this.branches.push({
      id: 'main',
      name: 'main',
      developerId: 'eli',
      color: '#22d3ee',
      lane: 0,
      baseCommitId: rootId,
      headCommitId: rootId,
      merged: false,
      locked: false,
      fixTimer: 0,
      fixDuration: 0,
      isWip: false,
    });

    // Trigger t=0 events immediately so the graph is populated on frame 1
    this.processScheduledEvents();
    this.emit('change');
  }

  triggerConceptIfNew(id: ConceptId): void {
    if (!this.seenConcepts.has(id)) {
      this.seenConcepts.add(id);
      this.emit('concept', id);
    }
  }

  private createCommit(params: {
    branchId: string;
    parentIds: string[];
    developerId: string;
    message: string;
    filePath: string;
    diff: DiffLine[];
    col: number;
    lane: number;
    testStatus: 'untested' | 'running' | 'passed' | 'failed';
    isBuggy: boolean;
    isHotfix: boolean;
    isMergeCommit: boolean;
    releaseTag?: string;
    conflict?: ConflictSpec;
  }): string {
    const id = `c_${this.commitCounter++}`;
    const node: CommitNode = {
      id,
      hash: this.makeHash(),
      branchId: params.branchId,
      parentIds: params.parentIds,
      developerId: params.developerId,
      message: params.message,
      filePath: params.filePath,
      diff: params.diff,
      col: params.col,
      lane: params.lane,
      testStatus: params.testStatus,
      testProgress: 0,
      isBuggy: params.isBuggy,
      isHotfix: params.isHotfix,
      cherryPickedToMain: false,
      isMergeCommit: params.isMergeCommit,
      releaseTag: params.releaseTag,
      conflict: params.conflict,
      createdAt: this.elapsed,
    };
    this.commits.push(node);

    // Emit energy pulse from parent(s)
    const branch = this.getBranch(params.branchId);
    const color = branch?.color ?? '#22d3ee';
    for (const pid of params.parentIds) {
      this.pulses.push({ fromCommitId: pid, toCommitId: id, color, progress: 0 });
    }
    return id;
  }

  getBranch(id: string): Branch | undefined {
    return this.branches.find((b) => b.id === id);
  }

  getBranchByName(name: string): Branch | undefined {
    return this.branches.find((b) => b.name === name);
  }

  getCommit(id: string | null): CommitNode | undefined {
    if (!id) return undefined;
    return this.commits.find((c) => c.id === id);
  }

  private spawnBranchInternal(
    branchName: string,
    developerId: string,
    commitMessage: string,
    filePath: string,
    diff: DiffLine[],
    isBuggy: boolean,
    isHotfix: boolean,
    isWip: boolean,
    conflict?: ConflictSpec,
    fixMessage?: string,
    fixDiff?: DiffLine[],
  ): Branch {
    const mainBranch = this.getBranch('main')!;
    const dev = DEV_MAP[developerId] ?? DEV_MAP.maya;
    const lane = this.allocLane();
    const branchId = `b_${branchName}_${this.commitCounter}`;

    const col = this.nextCol++;
    const branch: Branch = {
      id: branchId,
      name: branchName,
      developerId,
      color: dev.color,
      lane,
      baseCommitId: mainBranch.headCommitId,
      headCommitId: '',
      merged: false,
      locked: false,
      fixTimer: 0,
      fixDuration: 5.5,
      isWip,
      pendingConflict: conflict,
    };
    this.branches.push(branch);

    const headId = this.createCommit({
      branchId,
      parentIds: [mainBranch.headCommitId],
      developerId,
      message: commitMessage,
      filePath,
      diff,
      col,
      lane,
      testStatus: 'untested',
      isBuggy,
      isHotfix,
      isMergeCommit: false,
      conflict,
    });
    branch.headCommitId = headId;

    if (fixMessage && fixDiff) {
      this.fixMetadata.set(branchId, { message: fixMessage, diff: fixDiff });
    }
    return branch;
  }

  private processScheduledEvents(): void {
    let changed = false;
    for (const ev of this.sprintConfig.events) {
      if (ev.triggered || ev.triggerTime > this.elapsed) continue;
      ev.triggered = true;
      changed = true;
      this.executeEvent(ev);
    }
    if (changed) {
      this.emit('change');
    }
  }

  private executeEvent(ev: ScheduledEvent): void {
    if (ev.type === 'spawn_branch') {
      const branch = this.spawnBranchInternal(
        ev.branchName,
        ev.developerId,
        ev.commitMessage,
        ev.filePath,
        ev.diff,
        Boolean(ev.isBuggy),
        Boolean(ev.isHotfix),
        Boolean(ev.isWip),
        ev.conflict,
        ev.fixMessage,
        ev.fixDiff,
      );
      if (this.elapsed > 0.1) {
        this.emit('sfx', 'commit');
        this.emit('toast', {
          commitId: branch.headCommitId,
          text: `${DEV_MAP[ev.developerId]?.handle ?? 'dev'} branched ${ev.branchName}`,
          color: branch.color,
        });
      }
    } else if (ev.type === 'push_commit') {
      const branch = this.getBranchByName(ev.branchName);
      if (!branch || branch.merged) return;
      const col = this.nextCol++;
      const newId = this.createCommit({
        branchId: branch.id,
        parentIds: [branch.headCommitId],
        developerId: ev.developerId,
        message: ev.commitMessage,
        filePath: ev.filePath,
        diff: ev.diff,
        col,
        lane: branch.lane,
        testStatus: ev.isHotfix ? 'passed' : 'untested',
        isBuggy: Boolean(ev.isBuggy),
        isHotfix: Boolean(ev.isHotfix),
        isMergeCommit: false,
        conflict: ev.conflict,
      });
      branch.headCommitId = newId;
      this.emit('sfx', 'commit');
      this.emit('toast', {
        commitId: newId,
        text: ev.isHotfix ? 'URGENT HOTFIX PUSHED!' : `New commit on ${branch.name}`,
        color: ev.isHotfix ? '#fbbf24' : branch.color,
      });
      if (ev.isHotfix) {
        this.triggerConceptIfNew('cherry_pick');
      }
    }
  }

  step(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);

    // Update energy pulses even on title screen
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      this.pulses[i].progress += clampedDt * 1.4;
      if (this.pulses[i].progress >= 1) {
        this.pulses.splice(i, 1);
      }
    }

    if (this.screen === 'title') {
      this.demoTimer += clampedDt;
      if (this.demoTimer > 2.2) {
        this.demoTimer = 0;
        // Send ambient neon pulses along demo edges
        for (const c of this.commits) {
          if (c.parentIds.length > 0 && Math.random() < 0.45) {
            const b = this.getBranch(c.branchId);
            this.pulses.push({
              fromCommitId: c.parentIds[0],
              toCommitId: c.id,
              color: b?.color ?? '#22d3ee',
              progress: 0,
            });
          }
        }
      }
      return;
    }

    if (this.paused || this.screen !== 'playing') return;

    this.elapsed += clampedDt;
    this.processScheduledEvents();

    let stateChanged = false;

    // Update running unit tests
    for (const c of this.commits) {
      if (c.testStatus === 'running') {
        c.testProgress += clampedDt * 1.25; // ~0.8s test run
        if (c.testProgress >= 1) {
          c.testProgress = 1;
          stateChanged = true;
          const branch = this.getBranch(c.branchId);
          if (c.isBuggy) {
            c.testStatus = 'failed';
            if (branch) {
              branch.locked = true;
              branch.fixTimer = branch.fixDuration;
            }
            this.emit('sfx', 'test_fail');
            this.emit('toast', {
              commitId: c.id,
              text: 'TESTS FAILED — BRANCH LOCKED!',
              color: '#fb7185',
            });
            this.triggerConceptIfNew('branch_lock');
          } else {
            c.testStatus = 'passed';
            this.score += 50;
            this.emit('sfx', 'test_pass');
            this.emit('toast', {
              commitId: c.id,
              text: 'UNIT TESTS PASSED ✓',
              color: '#34d399',
            });
          }
        }
      }
    }

    // Update locked branches waiting for developer auto-fix
    for (const b of this.branches) {
      if (b.locked && !b.merged && b.fixTimer > 0) {
        b.fixTimer -= clampedDt;
        if (b.fixTimer <= 0) {
          b.fixTimer = 0;
          this.pushAuthorFix(b);
          stateChanged = true;
        }
      }
    }

    if (stateChanged) {
      this.advanceTutorialCheck();
      this.emit('change');
    }
  }

  private pushAuthorFix(branch: Branch): void {
    const fixMeta = this.fixMetadata.get(branch.id) ?? {
      message: `Fix failing unit test on ${branch.name}`,
      diff: [{ type: 'add', text: '// Patched failing assertion' }],
    };
    const col = this.nextCol++;
    const fixId = this.createCommit({
      branchId: branch.id,
      parentIds: [branch.headCommitId],
      developerId: branch.developerId,
      message: fixMeta.message,
      filePath: this.getCommit(branch.headCommitId)?.filePath ?? 'src/fix.ts',
      diff: fixMeta.diff,
      col,
      lane: branch.lane,
      testStatus: 'untested',
      isBuggy: false,
      isHotfix: false,
      isMergeCommit: false,
    });
    branch.headCommitId = fixId;
    branch.locked = false;

    if (this.selectedCommitId && this.getCommit(this.selectedCommitId)?.branchId === branch.id) {
      this.selectedCommitId = fixId;
    }

    this.emit('sfx', 'commit');
    this.emit('toast', {
      commitId: fixId,
      text: `${DEV_MAP[branch.developerId]?.name ?? 'Author'} pushed fix! Re-test now`,
      color: '#34d399',
    });
  }

  nudgeAuthor(branchId: string): void {
    const b = this.getBranch(branchId);
    if (!b || !b.locked || b.merged) return;
    b.fixTimer = Math.max(0.1, b.fixTimer - 2.5);
    this.emit('sfx', 'select');
    this.emit('toast', {
      commitId: b.headCommitId,
      text: 'Pinged author — fix coming faster!',
      color: '#fbbf24',
    });
    this.emit('change');
  }

  selectCommit(commitId: string | null): void {
    this.selectedCommitId = commitId;
    if (commitId) {
      this.emit('sfx', 'select');
      const commit = this.getCommit(commitId);
      if (commit && commit.branchId !== 'main') {
        if (!this.seenConcepts.has('branch')) {
          this.triggerConceptIfNew('branch');
        } else {
          this.triggerConceptIfNew('commit');
        }
      }
    }
    this.advanceTutorialCheck();
    this.emit('change');
  }

  runUnitTests(commitId: string): void {
    const commit = this.getCommit(commitId);
    if (!commit || commit.branchId === 'main') return;
    const branch = this.getBranch(commit.branchId);
    if (!branch || branch.merged || branch.locked) return;
    if (commit.testStatus === 'running' || commit.testStatus === 'passed') return;

    commit.testStatus = 'running';
    commit.testProgress = 0;
    this.emit('sfx', 'test_run');
    this.triggerConceptIfNew('unit_test');
    this.emit('change');
  }

  cherryPickCommit(commitId: string): void {
    const commit = this.getCommit(commitId);
    if (!commit || !commit.isHotfix || commit.cherryPickedToMain) return;
    const mainBranch = this.getBranch('main')!;

    commit.cherryPickedToMain = true;
    const col = this.nextCol++;
    const newMainId = this.createCommit({
      branchId: 'main',
      parentIds: [mainBranch.headCommitId, commit.id],
      developerId: commit.developerId,
      message: `Cherry-pick: ${commit.message}`,
      filePath: commit.filePath,
      diff: commit.diff,
      col,
      lane: 0,
      testStatus: 'passed',
      isBuggy: false,
      isHotfix: true,
      isMergeCommit: false,
    });
    mainBranch.headCommitId = newMainId;

    this.hotfixesDone += 1;
    this.score += 180;
    this.morale = Math.min(100, this.morale + 5);
    this.selectedCommitId = newMainId;

    this.emit('sfx', 'cherry_pick');
    this.emit('toast', {
      commitId: newMainId,
      text: 'HOTFIX CHERRY-PICKED TO MAIN! +180',
      color: '#fbbf24',
    });

    this.advanceTutorialCheck();
    this.checkReadyForReleaseConcept();
    this.emit('change');
  }

  attemptMergeBranch(branchId: string): void {
    const branch = this.getBranch(branchId);
    if (!branch || branch.id === 'main' || branch.merged || branch.locked || branch.isWip) return;
    const head = this.getCommit(branch.headCommitId);
    if (!head || head.testStatus !== 'passed') return;

    if (branch.pendingConflict) {
      this.activeConflictBranchId = branch.id;
      this.emit('sfx', 'conflict');
      this.triggerConceptIfNew('merge_conflict');
      this.emit('conflictOpen', branch.id, branch.pendingConflict);
      this.emit('change');
      return;
    }

    this.completeMergeBranch(branch.id, false);
  }

  resolveConflict(branchId: string, choices: Record<string, 'left' | 'right' | 'both'>): { ok: boolean; error?: string } {
    const branch = this.getBranch(branchId);
    if (!branch || !branch.pendingConflict) return { ok: false, error: 'No active conflict.' };

    for (const hunk of branch.pendingConflict.hunks) {
      const picked = choices[hunk.id];
      if (!picked) {
        return { ok: false, error: `Choose a resolution for ${hunk.title}.` };
      }
      if (picked !== hunk.correctChoice) {
        this.cleanConflictStreak = 0;
        const hint =
          picked === 'left'
            ? hunk.wrongHintLeft
            : picked === 'right'
              ? hunk.wrongHintRight
              : hunk.wrongHintBoth;
        this.emit('sfx', 'test_fail');
        return { ok: false, error: hint || 'That drops a teammate\'s required code—try another choice!' };
      }
    }

    branch.pendingConflict = undefined;
    this.activeConflictBranchId = null;
    this.cleanConflictStreak += 1;
    this.completeMergeBranch(branch.id, true);
    return { ok: true };
  }

  cancelConflict(): void {
    this.activeConflictBranchId = null;
    this.emit('change');
  }

  private completeMergeBranch(branchId: string, wasConflict: boolean): void {
    const branch = this.getBranch(branchId);
    const mainBranch = this.getBranch('main')!;
    if (!branch || branch.merged) return;

    const head = this.getCommit(branch.headCommitId)!;
    const col = this.nextCol++;
    const mergeId = this.createCommit({
      branchId: 'main',
      parentIds: [mainBranch.headCommitId, head.id],
      developerId: branch.developerId,
      message: `Merge ${branch.name} into main`,
      filePath: head.filePath,
      diff: head.diff,
      col,
      lane: 0,
      testStatus: 'passed',
      isBuggy: false,
      isHotfix: false,
      isMergeCommit: true,
    });

    mainBranch.headCommitId = mergeId;
    branch.merged = true;
    this.mergesDone += 1;

    const pts = wasConflict ? 250 : 150;
    this.score += pts;
    this.morale = Math.min(100, this.morale + (wasConflict ? 8 : 5));
    this.selectedCommitId = mergeId;

    this.emit('sfx', 'merge');
    this.emit('toast', {
      commitId: mergeId,
      text: wasConflict ? `CONFLICT RESOLVED & MERGED! +${pts}` : `MERGED TO MAIN! +${pts}`,
      color: '#34d399',
    });

    this.advanceTutorialCheck();
    this.checkReadyForReleaseConcept();
    this.emit('change');
  }

  canShipRelease(): boolean {
    if (this.screen !== 'playing' || this.releaseShipped) return false;
    return (
      this.mergesDone >= this.sprintConfig.targetMerges &&
      this.hotfixesDone >= this.sprintConfig.targetHotfixes
    );
  }

  private checkReadyForReleaseConcept(): void {
    if (this.canShipRelease()) {
      this.triggerConceptIfNew('green_release');
    }
  }

  shipRelease(): void {
    if (!this.canShipRelease()) return;
    const mainBranch = this.getBranch('main')!;
    const mainHead = this.getCommit(mainBranch.headCommitId);
    if (mainHead) {
      mainHead.releaseTag = this.sprintConfig.releaseVersion;
    }

    this.releaseShipped = true;
    const bonus = 400 + this.sprintNumber * 100 + this.cleanConflictStreak * 50;
    this.score += bonus;
    this.morale = Math.min(100, this.morale + 15);

    this.emit('sfx', 'release');
    this.emit('confetti');
    if (mainHead) {
      this.emit('toast', {
        commitId: mainHead.id,
        text: `SHIPPED ${this.sprintConfig.releaseVersion} GREEN BUILD! +${bonus}`,
        color: '#34d399',
      });
    }

    this.emit('releaseShipped', {
      version: this.sprintConfig.releaseVersion,
      sprint: this.sprintNumber,
      scoreDelta: bonus,
      morale: this.morale,
      cleanStreak: this.cleanConflictStreak,
    });
    this.emit('change');
  }

  private advanceTutorialCheck(): void {
    if (!this.tutorialActive) return;

    const maya = this.getBranchByName('feat/dark-mode');
    const devon = this.getBranchByName('feat/sound-fx');
    const leo = this.getBranchByName('feat/touch-gestures');
    const selected = this.getCommit(this.selectedCommitId);

    if (this.tutorialStep === 0 && selected && maya && selected.branchId === maya.id) {
      this.tutorialStep = 1;
    }
    if (this.tutorialStep <= 1 && maya?.merged) {
      this.tutorialStep = 2;
    }
    if (this.tutorialStep <= 2 && devon?.merged) {
      this.tutorialStep = 3;
    }
    if (this.tutorialStep <= 3 && this.hotfixesDone >= 1) {
      this.tutorialStep = 4;
    }
    if (this.tutorialStep <= 4 && leo?.merged) {
      this.tutorialStep = 5;
    }
    if (this.tutorialStep < TUTORIAL_STEPS.length && this.canShipRelease()) {
      this.tutorialStep = 5;
    }
  }

  getActiveTutorialStep() {
    if (!this.tutorialActive || this.releaseShipped) return null;
    return TUTORIAL_STEPS[this.tutorialStep] ?? null;
  }
}
