import { CommitGraphSim } from './simulation';
import { GraphRenderer } from './graphRenderer';
import { CONCEPT_CARDS, DEVELOPERS, DEV_MAP } from './data';
import { ConceptId, ConflictSpec, SaveData } from './types';
import { isMuted, toggleMute, unlockAndStartBgm } from './audio';

export class WorkspaceUI {
  private root: HTMLElement;
  private sim: CommitGraphSim;
  private renderer: GraphRenderer;
  private save: SaveData;
  private onSaveNeeded: () => void;

  activeModal: 'concept' | 'conflict' | 'glossary' | 'release' | null = null;
  private conceptQueue: ConceptId[] = [];
  private activeConcept: ConceptId | null = null;

  private activeConflict: { branchId: string; spec: ConflictSpec } | null = null;
  private conflictChoices: Record<string, 'left' | 'right' | 'both'> = {};
  private conflictError = '';

  private releaseInfo: { version: string; sprint: number; scoreDelta: number; morale: number; cleanStreak: number } | null = null;

  constructor(
    root: HTMLElement,
    sim: CommitGraphSim,
    renderer: GraphRenderer,
    save: SaveData,
    onSaveNeeded: () => void,
  ) {
    this.root = root;
    this.sim = sim;
    this.renderer = renderer;
    this.save = save;
    this.onSaveNeeded = onSaveNeeded;

    this.sim.on('change', () => this.render());

    this.sim.on('concept', (id) => {
      if (!this.save.seenConcepts.includes(id)) {
        this.save.seenConcepts.push(id);
        this.onSaveNeeded();
      }
      if (this.activeModal === null) {
        this.activeConcept = id;
        this.activeModal = 'concept';
        this.render();
      } else if (!this.conceptQueue.includes(id) && this.activeConcept !== id) {
        this.conceptQueue.push(id);
      }
    });

    this.sim.on('conflictOpen', (branchId, spec) => {
      this.activeConflict = { branchId, spec };
      this.conflictChoices = {};
      this.conflictError = '';
      this.activeModal = 'conflict';
      this.render();
    });

    this.sim.on('releaseShipped', (payload) => {
      this.releaseInfo = payload;
      this.activeModal = 'release';
      if (payload.sprint >= this.save.highestSprint) {
        this.save.highestSprint = payload.sprint + 1;
      }
      if (payload.sprint === 1) {
        this.save.completedTutorial = true;
      }
      if (this.sim.score > this.save.highScore) {
        this.save.highScore = this.sim.score;
      }
      this.onSaveNeeded();
      this.render();
    });

    this.render();
  }

  private dismissModal(): void {
    if (this.activeModal === 'conflict') {
      this.sim.cancelConflict();
      this.activeConflict = null;
    }
    this.activeModal = null;
    this.activeConcept = null;

    // Pop next queued concept if any
    if (this.conceptQueue.length > 0 && this.sim.screen === 'playing') {
      this.activeConcept = this.conceptQueue.shift()!;
      this.activeModal = 'concept';
    }
    this.render();
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  render(): void {
    if (this.sim.screen === 'title') {
      this.renderTitle();
      return;
    }

    const canShip = this.sim.canShipRelease();
    const tut = this.sim.getActiveTutorialStep();
    const selected = this.sim.getCommit(this.sim.selectedCommitId);
    const activeDevs = DEVELOPERS.slice(0, this.sim.sprintConfig.activeDevCount);

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-group">
          <div class="hud-plate interactive">
            <span class="sprint-badge">SPRINT ${this.sim.sprintNumber} • ${this.sim.sprintConfig.releaseVersion}</span>
            <div class="goal-pills">
              <span class="goal-pill ${this.sim.mergesDone >= this.sim.sprintConfig.targetMerges ? 'done' : ''}">
                Merges ${this.sim.mergesDone}/${this.sim.sprintConfig.targetMerges}
              </span>
              <span class="goal-pill ${this.sim.hotfixesDone >= this.sim.sprintConfig.targetHotfixes ? 'done' : ''}">
                Hotfixes ${this.sim.hotfixesDone}/${this.sim.sprintConfig.targetHotfixes}
              </span>
            </div>
          </div>
          <div class="hud-plate interactive">
            <div class="morale-wrap" title="Team Morale rises on clean merges and green releases">
              <span>Morale</span>
              <div class="morale-bar"><div class="morale-fill" style="width:${this.sim.morale}%"></div></div>
              <span>${this.sim.morale}%</span>
            </div>
            <span class="score-readout">${this.sim.score} pts</span>
          </div>
        </div>

        <div class="hud-group">
          <button id="btn-ship" class="btn interactive ${canShip ? 'btn-emerald pulse' : ''}" ${canShip ? '' : 'disabled'}>
            ${canShip ? `🚀 Ship Release ${this.sim.sprintConfig.releaseVersion}` : `Ship ${this.sim.sprintConfig.releaseVersion}`}
          </button>
          <button id="btn-glossary" class="btn btn-icon interactive" title="Git Concepts Glossary">? Guide</button>
          <button id="btn-mute" class="btn btn-icon interactive" title="Toggle Sound">${isMuted() ? 'Audio Off' : 'Audio On'}</button>
        </div>
      </div>

      ${
        tut
          ? `
        <div class="tutorial-banner interactive">
          <div>
            <div class="tutorial-step-tag">${tut.title}</div>
            <div class="tutorial-text">${tut.instruction}</div>
          </div>
        </div>
      `
          : ''
      }

      <div class="workspace-bottom">
        <div class="left-stack">
          <div class="camera-controls interactive">
            <button id="btn-center" class="btn btn-icon" title="Center Graph">⌖ Center</button>
            <button id="btn-zoom-in" class="btn btn-icon" title="Zoom In">+</button>
            <button id="btn-zoom-out" class="btn btn-icon" title="Zoom Out">−</button>
          </div>
          <div class="roster-panel interactive">
            <div class="roster-header">
              <span>Active Developers (${activeDevs.length}/10)</span>
              <span>Click to locate</span>
            </div>
            <div class="roster-grid">
              ${activeDevs
                .map((dev) => {
                  const devBranch = this.sim.branches.find((b) => b.developerId === dev.id && b.id !== 'main' && !b.merged);
                  const isLocked = devBranch?.locked ?? false;
                  return `
                    <button class="dev-chip ${isLocked ? 'locked' : ''}" data-dev-id="${dev.id}" title="${dev.name} — ${dev.role}">
                      <span class="dev-dot" style="background:${dev.color}"></span>
                      <span>${dev.handle}</span>
                      ${isLocked ? '<span>🔒</span>' : ''}
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>

        ${this.renderInspectorHtml(selected)}
      </div>

      ${this.renderModalHtml()}
    `;

    this.bindGameplayEvents();
  }

  private renderTitle(): void {
    const canContinue = this.save.highestSprint > 1;
    this.root.innerHTML = `
      <div class="title-backdrop">
        <div class="title-card">
          <span class="sprint-badge">OPEN-SOURCE RELEASE SIMULATOR</span>
          <h1 class="title-logo">COMMIT GRAPH ARCHITECT</h1>
          <p class="title-sub">
            Guide 10 teammates editing the same app at once. Run automated unit tests, lock broken builds, cherry-pick urgent bugfixes, resolve side-by-side merge conflicts, and ship green releases!
          </p>
          <div class="title-pill-row">
            <span class="feature-pill">10-Dev Commit Graph</span>
            <span class="feature-pill">CI Unit Tests & Locks</span>
            <span class="feature-pill">Cherry-Pick Hotfixes</span>
            <span class="feature-pill">Side-by-Side Diffs</span>
          </div>
          <div class="title-actions">
            <button id="btn-start-tutorial" class="btn btn-primary">
              ${canContinue ? 'Start Sprint 1' : 'Start Game'}
            </button>
            ${
              canContinue
                ? `<button id="btn-continue" class="btn btn-emerald">Continue Sprint ${this.save.highestSprint}</button>`
                : ''
            }
          </div>
          ${
            this.save.highScore > 0
              ? `<div style="font-family:var(--font-mono);font-size:12px;color:var(--amber);">Best Score: ${this.save.highScore} pts</div>`
              : ''
          }
        </div>
      </div>
    `;

    const startBtn = this.root.querySelector('#btn-start-tutorial');
    startBtn?.addEventListener('click', () => {
      unlockAndStartBgm();
      this.sim.startSprint(1, this.save.seenConcepts);
      this.renderer.centerOnLatest();
    });

    const contBtn = this.root.querySelector('#btn-continue');
    contBtn?.addEventListener('click', () => {
      unlockAndStartBgm();
      this.sim.startSprint(this.save.highestSprint, this.save.seenConcepts);
      this.renderer.centerOnLatest();
    });
  }

  private renderInspectorHtml(selected: ReturnType<CommitGraphSim['getCommit']>): string {
    if (!selected) {
      return `
        <div class="inspector-panel interactive">
          <div class="inspector-msg">Tap any commit node on the graph</div>
          <div class="inspector-meta">
            <span>Inspect diffs, run automated unit tests, cherry-pick ★ hotfixes, or merge green branches to <strong>main</strong>.</span>
          </div>
        </div>
      `;
    }

    const branch = this.sim.getBranch(selected.branchId);
    const dev = DEV_MAP[selected.developerId];
    const isMain = selected.branchId === 'main';
    const isHead = branch?.headCommitId === selected.id;

    let statusBadge = `<span class="status-badge status-untested">Untested</span>`;
    if (isMain) statusBadge = `<span class="status-badge status-merged">On Main</span>`;
    else if (selected.testStatus === 'running') statusBadge = `<span class="status-badge status-running">Testing...</span>`;
    else if (selected.testStatus === 'passed') statusBadge = `<span class="status-badge status-passed">CI Passed ✓</span>`;
    else if (selected.testStatus === 'failed') statusBadge = `<span class="status-badge status-failed">Locked • Failed</span>`;

    const actions: string[] = [];
    if (!isMain && branch && !branch.merged) {
      if (selected.isHotfix && !selected.cherryPickedToMain) {
        actions.push(`<button id="act-cherry" class="btn btn-amber">★ Cherry-Pick to Main</button>`);
      }
      if (branch.locked) {
        const secs = Math.ceil(branch.fixTimer);
        actions.push(
          `<button id="act-nudge" class="btn btn-amber">🔒 Locked — Nudge ${dev?.handle ?? 'Author'} (${secs}s)</button>`,
        );
      } else if (isHead && !branch.isWip) {
        if (selected.testStatus === 'untested') {
          actions.push(`<button id="act-test" class="btn btn-primary">▶ Run Unit Tests</button>`);
        } else if (selected.testStatus === 'running') {
          actions.push(`<button class="btn" disabled>Running CI Suite...</button>`);
        } else if (selected.testStatus === 'passed') {
          const hasConflict = Boolean(branch.pendingConflict);
          actions.push(
            `<button id="act-merge" class="btn ${hasConflict ? 'btn-magenta' : 'btn-emerald'}">${
              hasConflict ? '⚡ Resolve Conflict & Merge' : '✓ Merge to Main'
            }</button>`,
          );
        }
      } else if (branch.isWip && !selected.isHotfix) {
        actions.push(`<button class="btn" disabled>WIP Branch (Don't Merge Yet)</button>`);
      }
    }

    const diffLinesHtml = selected.diff
      .map((line) => {
        const prefix = line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' ';
        const cls = line.type === 'add' ? 'diff-add' : line.type === 'del' ? 'diff-del' : 'diff-ctx';
        return `<div class="diff-line ${cls}">${prefix} ${this.escapeHtml(line.text)}</div>`;
      })
      .join('');

    return `
      <div class="inspector-panel interactive">
        <div class="inspector-head">
          <div class="inspector-branch" style="color:${branch?.color ?? '#22d3ee'}">
            <span>${this.escapeHtml(branch?.name ?? 'main')}</span>
            <span class="hash-tag">#${selected.hash}</span>
          </div>
          ${statusBadge}
        </div>
        <div class="inspector-msg">${this.escapeHtml(selected.message)}</div>
        <div class="inspector-meta">
          <span>Author: <strong>${this.escapeHtml(dev?.name ?? 'Team')}</strong> (${dev?.handle ?? '@dev'})</span>
          ${selected.isHotfix ? `<span class="status-badge status-hotfix">★ Urgent Hotfix</span>` : ''}
        </div>
        <div class="diff-box">
          <div class="diff-file">${this.escapeHtml(selected.filePath)}</div>
          ${diffLinesHtml}
        </div>
        ${actions.length > 0 ? `<div class="inspector-actions">${actions.join('')}</div>` : ''}
      </div>
    `;
  }

  private renderModalHtml(): string {
    if (this.activeModal === 'concept' && this.activeConcept) {
      const card = CONCEPT_CARDS[this.activeConcept];
      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-eyebrow">NEW CONCEPT • ${card.tag}</div>
            <h2 class="modal-title">${card.title}</h2>
            <p class="modal-body">${card.plainEnglish}</p>
            <div class="real-world-box">${card.realWorld}</div>
            <div style="display:flex;justify-content:flex-end;">
              <button id="btn-modal-close" class="btn btn-primary">Got It!</button>
            </div>
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'conflict' && this.activeConflict) {
      const { spec } = this.activeConflict;
      return `
        <div class="modal-backdrop">
          <div class="modal-card wide">
            <div class="modal-eyebrow">SIDE-BY-SIDE MERGE CONFLICT RESOLVER</div>
            <h2 class="modal-title">Resolve Conflict in ${this.escapeHtml(spec.filePath)}</h2>
            <div class="conflict-goal">${this.escapeHtml(spec.goalSummary)}</div>

            ${spec.hunks
              .map((h) => {
                const picked = this.conflictChoices[h.id];
                const previewLines =
                  picked === 'left'
                    ? h.leftLines
                    : picked === 'right'
                      ? h.rightLines
                      : picked === 'both'
                        ? h.combinedLines
                        : ['// Choose an option above to preview merged code...'];
                return `
                  <div class="hunk-card">
                    <div style="font-weight:700;font-size:14px;color:var(--amber);">${this.escapeHtml(h.title)}</div>
                    <div class="hunk-sides">
                      <div class="code-pane left">
                        <div class="code-pane-head" style="color:var(--cyan);">
                          <span>${this.escapeHtml(h.leftLabel)}</span>
                          <span>${this.escapeHtml(h.leftAuthor)}</span>
                        </div>
                        ${h.leftLines.map((l) => `<div>${this.escapeHtml(l)}</div>`).join('')}
                      </div>
                      <div class="code-pane right">
                        <div class="code-pane-head" style="color:var(--magenta);">
                          <span>${this.escapeHtml(h.rightLabel)}</span>
                          <span>${this.escapeHtml(h.rightAuthor)}</span>
                        </div>
                        ${h.rightLines.map((l) => `<div>${this.escapeHtml(l)}</div>`).join('')}
                      </div>
                    </div>
                    <div class="choice-row">
                      <button class="choice-btn ${picked === 'left' ? 'selected' : ''}" data-hunk="${h.id}" data-choice="left">Keep Current (main)</button>
                      <button class="choice-btn ${picked === 'right' ? 'selected' : ''}" data-hunk="${h.id}" data-choice="right">Keep Incoming</button>
                      <button class="choice-btn ${picked === 'both' ? 'selected' : ''}" data-hunk="${h.id}" data-choice="both">Combine Both</button>
                    </div>
                    <div class="merged-preview">${previewLines.map((l) => this.escapeHtml(l)).join('\n')}</div>
                  </div>
                `;
              })
              .join('')}

            ${this.conflictError ? `<div class="conflict-feedback">⚠️ ${this.escapeHtml(this.conflictError)}</div>` : ''}

            <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
              <button id="btn-conflict-cancel" class="btn">Cancel</button>
              <button id="btn-conflict-apply" class="btn btn-emerald">Apply Resolution & Merge</button>
            </div>
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'glossary') {
      const cards = Object.values(CONCEPT_CARDS);
      return `
        <div class="modal-backdrop">
          <div class="modal-card wide">
            <div class="modal-eyebrow">DEVELOPER FIELD GUIDE</div>
            <h2 class="modal-title">Git & Release Engineering Glossary</h2>
            <div class="glossary-list">
              ${cards
                .map(
                  (c) => `
                  <div class="glossary-item">
                    <h4>${c.title}</h4>
                    <p>${c.plainEnglish}</p>
                  </div>
                `,
                )
                .join('')}
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button id="btn-modal-close" class="btn btn-primary">Back to Graph</button>
            </div>
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'release' && this.releaseInfo) {
      const nextSprint = this.releaseInfo.sprint + 1;
      return `
        <div class="modal-backdrop">
          <div class="modal-card" style="text-align:center;align-items:center;">
            <div class="modal-eyebrow" style="color:var(--emerald);">GREEN-BUILD RELEASE SHIPPED!</div>
            <h2 class="modal-title">🎉 Release ${this.releaseInfo.version} Live!</h2>
            <p class="modal-body">
              All automated unit tests passed, every merge conflict was resolved cleanly, and your team is cheering!
            </p>
            <div class="title-pill-row">
              <span class="feature-pill" style="color:var(--emerald);">Team Morale: ${this.releaseInfo.morale}%</span>
              <span class="feature-pill" style="color:var(--amber);">Release Bonus: +${this.releaseInfo.scoreDelta} pts</span>
              <span class="feature-pill" style="color:var(--cyan);">Total Score: ${this.sim.score} pts</span>
            </div>
            <div class="title-actions">
              <button id="btn-next-sprint" class="btn btn-emerald">Start Sprint ${nextSprint} →</button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  private bindGameplayEvents(): void {
    this.root.querySelector('#btn-ship')?.addEventListener('click', () => {
      unlockAndStartBgm();
      this.sim.shipRelease();
    });

    this.root.querySelector('#btn-glossary')?.addEventListener('click', () => {
      unlockAndStartBgm();
      this.activeModal = 'glossary';
      this.render();
    });

    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      unlockAndStartBgm();
      toggleMute();
      this.render();
    });

    this.root.querySelector('#btn-center')?.addEventListener('click', () => {
      this.renderer.centerOnLatest();
    });
    this.root.querySelector('#btn-zoom-in')?.addEventListener('click', () => {
      this.renderer.adjustZoom(0.16);
    });
    this.root.querySelector('#btn-zoom-out')?.addEventListener('click', () => {
      this.renderer.adjustZoom(-0.16);
    });

    this.root.querySelectorAll<HTMLElement>('[data-dev-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const devId = el.dataset.devId;
        if (!devId) return;
        const b = this.sim.branches.find((br) => br.developerId === devId && br.id !== 'main' && !br.merged);
        if (b) {
          this.sim.selectCommit(b.headCommitId);
          this.renderer.focusCommit(b.headCommitId);
        }
      });
    });

    const selected = this.sim.getCommit(this.sim.selectedCommitId);
    if (selected) {
      this.root.querySelector('#act-test')?.addEventListener('click', () => {
        unlockAndStartBgm();
        this.sim.runUnitTests(selected.id);
      });
      this.root.querySelector('#act-cherry')?.addEventListener('click', () => {
        unlockAndStartBgm();
        this.sim.cherryPickCommit(selected.id);
      });
      this.root.querySelector('#act-merge')?.addEventListener('click', () => {
        unlockAndStartBgm();
        this.sim.attemptMergeBranch(selected.branchId);
      });
      this.root.querySelector('#act-nudge')?.addEventListener('click', () => {
        unlockAndStartBgm();
        this.sim.nudgeAuthor(selected.branchId);
      });
    }

    this.root.querySelector('#btn-modal-close')?.addEventListener('click', () => {
      this.dismissModal();
    });

    this.root.querySelector('#btn-conflict-cancel')?.addEventListener('click', () => {
      this.dismissModal();
    });

    this.root.querySelectorAll<HTMLElement>('[data-hunk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hunkId = btn.dataset.hunk;
        const choice = btn.dataset.choice as 'left' | 'right' | 'both' | undefined;
        if (hunkId && choice) {
          this.conflictChoices[hunkId] = choice;
          this.conflictError = '';
          this.render();
        }
      });
    });

    this.root.querySelector('#btn-conflict-apply')?.addEventListener('click', () => {
      if (!this.activeConflict) return;
      const res = this.sim.resolveConflict(this.activeConflict.branchId, this.conflictChoices);
      if (res.ok) {
        this.activeConflict = null;
        this.activeModal = null;
        this.render();
      } else {
        this.conflictError = res.error ?? 'Try another combination.';
        this.render();
      }
    });

    this.root.querySelector('#btn-next-sprint')?.addEventListener('click', () => {
      const next = (this.releaseInfo?.sprint ?? this.sim.sprintNumber) + 1;
      this.releaseInfo = null;
      this.activeModal = null;
      this.sim.startSprint(next, this.save.seenConcepts);
      this.renderer.centerOnLatest();
    });
  }
}
