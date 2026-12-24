import { CONTAINERS, CONTAINER_ORDER, SHIFTS, UPGRADES } from './data';
import { GuideModalContent, SaveData, ShiftResult, ToolId } from './types';

export interface UICallbacks {
  onStartShift: (shiftNumber: number, isEndless?: boolean) => void;
  onTriggerTool: (tool: ToolId) => void;
  onToggleMute: () => boolean;
  onPauseToggle: (paused: boolean) => void;
  onGuideDismiss: () => void;
  onBuyUpgrade: (upgradeId: 'belts' | 'capacitor' | 'drone' | 'endless') => void;
  onRestartShift: () => void;
  onReturnTitle: () => void;
  onButtonClickSfx: () => void;
}

export interface HudUpdateData {
  shiftNumber: number;
  isEndless: boolean;
  sortedCount: number;
  targetCount: number;
  ep: number;
  streak: number;
  latency: number;
  spikeActive: boolean;
  toolsUnlocked: ToolId[];
  toolCharges: Record<ToolId, number>;
  toolActiveTimers: Record<ToolId, number>;
  anyFrozen: boolean;
}

export class WarehouseUI {
  private callbacks: UICallbacks;
  private isTouch = false;

  // DOM elements
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private hudShiftLabel = document.getElementById('hud-shift-label')!;
  private hudProgress = document.getElementById('hud-progress')!;
  private hudEp = document.getElementById('hud-ep')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private hudBigoBadge = document.getElementById('hud-bigo-badge')!;
  private latencyFill = document.getElementById('latency-fill')!;
  private spikeBanner = document.getElementById('spike-banner')!;
  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutStepBadge = document.getElementById('tut-step-badge')!;
  private tutStepText = document.getElementById('tut-step-text')!;

  private btnMute = document.getElementById('btn-mute')!;
  private btnPause = document.getElementById('btn-pause')!;
  private btnCheatSheet = document.getElementById('btn-cheatsheet')!;

  private toolButtons: Record<ToolId, HTMLButtonElement> = {
    sweep: document.getElementById('tool-sweep') as HTMLButtonElement,
    overclock: document.getElementById('tool-overclock') as HTMLButtonElement,
    drone: document.getElementById('tool-drone') as HTMLButtonElement,
  };
  private toolStatusEls: Record<ToolId, HTMLElement> = {
    sweep: document.getElementById('tool-sweep-status')!,
    overclock: document.getElementById('tool-overclock-status')!,
    drone: document.getElementById('tool-drone-status')!,
  };

  private overlayTitle = document.getElementById('overlay-title')!;
  private btnStartGame = document.getElementById('btn-start-game') as HTMLButtonElement;
  private btnStartEndless = document.getElementById('btn-start-endless') as HTMLButtonElement;
  private btnTitleGuide = document.getElementById('btn-title-guide') as HTMLButtonElement;

  private overlayGuide = document.getElementById('overlay-guide')!;
  private guideKicker = document.getElementById('guide-kicker')!;
  private guideTitle = document.getElementById('guide-title')!;
  private guideBody = document.getElementById('guide-body')!;
  private guideExample = document.getElementById('guide-example')!;
  private btnGuideOk = document.getElementById('btn-guide-ok') as HTMLButtonElement;

  private overlayCheatSheet = document.getElementById('overlay-cheatsheet')!;
  private cheatGrid = document.getElementById('cheat-grid')!;
  private btnCloseCheatSheet = document.getElementById('btn-close-cheatsheet') as HTMLButtonElement;
  private btnRestartShift = document.getElementById('btn-restart-shift') as HTMLButtonElement;
  private controlsHelpText = document.getElementById('controls-help-text')!;

  private overlayShop = document.getElementById('overlay-shop')!;
  private shopKicker = document.getElementById('shop-kicker')!;
  private shopTitle = document.getElementById('shop-title')!;
  private shopRankMedal = document.getElementById('shop-rank-medal')!;
  private shopStatAcc = document.getElementById('shop-stat-acc')!;
  private shopStatLat = document.getElementById('shop-stat-lat')!;
  private shopStatEp = document.getElementById('shop-stat-ep')!;
  private shopGrid = document.getElementById('shop-grid')!;
  private btnNextShift = document.getElementById('btn-next-shift') as HTMLButtonElement;
  private btnShopEndless = document.getElementById('btn-shop-endless') as HTMLButtonElement;

  private overlayGameOver = document.getElementById('overlay-gameover')!;
  private gameOverTitle = document.getElementById('gameover-title')!;
  private gameOverBody = document.getElementById('gameover-body')!;
  private btnGameOverRetry = document.getElementById('btn-gameover-retry') as HTMLButtonElement;
  private btnGameOverTitle = document.getElementById('btn-gameover-title') as HTMLButtonElement;

  private cheatOpenedFromTitle = false;
  private pendingNextShift = 2;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.controlsHelpText.textContent = this.isTouch
      ? 'Drag crates into containers (or tap a crate, then tap a container). Tap tools at the bottom.'
      : 'Drag crates into containers (or click a crate, then click a container). Keys 1 / 2 / 3 activate tools.';
    this.populateCheatSheet();
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStartGame.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      const shift = Number(this.btnStartGame.dataset.shift || '1');
      this.callbacks.onStartShift(shift, false);
    });

    this.btnStartEndless.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.callbacks.onStartShift(0, true);
    });

    this.btnTitleGuide.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.cheatOpenedFromTitle = true;
      this.btnRestartShift.classList.add('hidden');
      this.btnCloseCheatSheet.textContent = 'Close';
      this.overlayCheatSheet.classList.remove('hidden');
    });

    this.btnCheatSheet.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.openCheatSheetInGame();
    });

    this.btnPause.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.openCheatSheetInGame();
    });

    this.btnCloseCheatSheet.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.overlayCheatSheet.classList.add('hidden');
      if (!this.cheatOpenedFromTitle) {
        this.callbacks.onPauseToggle(false);
      }
      this.cheatOpenedFromTitle = false;
    });

    this.btnRestartShift.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.overlayCheatSheet.classList.add('hidden');
      this.callbacks.onRestartShift();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.updateMuteLabel(muted);
    });

    this.btnGuideOk.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.overlayGuide.classList.add('hidden');
      this.callbacks.onGuideDismiss();
    });

    (['sweep', 'overclock', 'drone'] as ToolId[]).forEach((tool) => {
      this.toolButtons[tool].addEventListener('click', () => {
        this.callbacks.onTriggerTool(tool);
      });
    });

    this.btnNextShift.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.overlayShop.classList.add('hidden');
      this.callbacks.onStartShift(this.pendingNextShift, false);
    });

    this.btnShopEndless.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.overlayShop.classList.add('hidden');
      this.callbacks.onStartShift(0, true);
    });

    this.btnGameOverRetry.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.overlayGameOver.classList.add('hidden');
      this.callbacks.onRestartShift();
    });

    this.btnGameOverTitle.addEventListener('click', () => {
      this.callbacks.onButtonClickSfx();
      this.overlayGameOver.classList.add('hidden');
      this.callbacks.onReturnTitle();
    });
  }

  public openCheatSheetInGame(): void {
    this.cheatOpenedFromTitle = false;
    this.btnRestartShift.classList.remove('hidden');
    this.btnCloseCheatSheet.textContent = 'Resume';
    this.overlayCheatSheet.classList.remove('hidden');
    this.callbacks.onPauseToggle(true);
  }

  public closeAllModals(): void {
    this.overlayGuide.classList.add('hidden');
    this.overlayCheatSheet.classList.add('hidden');
    this.overlayShop.classList.add('hidden');
    this.overlayGameOver.classList.add('hidden');
  }

  public updateMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX';
  }

  public showTitle(save: SaveData): void {
    this.closeAllModals();
    this.hudTop.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.tutorialBanner.classList.add('hidden');
    this.spikeBanner.classList.add('hidden');

    const nextShift = Math.min(5, Math.max(1, save.currentShift));
    this.btnStartGame.dataset.shift = String(nextShift);
    this.btnStartGame.textContent =
      save.highestShiftCompleted > 0 ? `Play Shift ${nextShift}` : 'Start Shift 1';

    if (save.upgrades.endlessUnlocked || save.highestShiftCompleted >= 5) {
      this.btnStartEndless.classList.remove('hidden');
    } else {
      this.btnStartEndless.classList.add('hidden');
    }

    this.overlayTitle.classList.remove('hidden');
  }

  public showPlaying(): void {
    this.overlayTitle.classList.add('hidden');
    this.overlayShop.classList.add('hidden');
    this.overlayGameOver.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.hudBottom.classList.remove('hidden');
  }

  public showTutorialBanner(badge: string | null, text: string | null): void {
    if (!badge || !text) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }
    this.tutStepBadge.textContent = badge;
    this.tutStepText.textContent = text;
    this.tutorialBanner.classList.remove('hidden');
  }

  public showGuideModal(guide: GuideModalContent): void {
    this.guideKicker.textContent = guide.kicker;
    this.guideTitle.textContent = guide.title;
    this.guideBody.textContent = guide.body;
    this.guideExample.textContent = guide.example;
    this.overlayGuide.classList.remove('hidden');
  }

  public updateHud(data: HudUpdateData): void {
    this.hudShiftLabel.textContent = data.isEndless ? 'ENDLESS' : `SHIFT ${data.shiftNumber}`;
    this.hudProgress.textContent = data.isEndless
      ? `${data.sortedCount} Sorted`
      : `${data.sortedCount} / ${data.targetCount}`;
    this.hudEp.textContent = String(data.ep);
    this.hudStreak.textContent = `${data.streak}x`;

    const lat = Math.max(0, Math.min(100, Math.round(data.latency)));
    this.latencyFill.style.width = `${Math.max(4, lat)}%`;

    if (lat < 40) {
      this.latencyFill.style.background = 'linear-gradient(90deg, #16a34a, #4ade80)';
      this.hudBigoBadge.style.background = '#16a34a';
      this.hudBigoBadge.textContent = `O(1) GREEN · ${lat}%`;
    } else if (lat < 70) {
      this.latencyFill.style.background = 'linear-gradient(90deg, #eab308, #facc15)';
      this.hudBigoBadge.style.background = '#ca8a04';
      this.hudBigoBadge.textContent = `O(log n) WARN · ${lat}%`;
    } else {
      this.latencyFill.style.background = 'linear-gradient(90deg, #f97316, #f43f5e)';
      this.hudBigoBadge.style.background = '#e11d48';
      this.hudBigoBadge.textContent = `O(n²) HIGH · ${lat}%`;
    }

    if (data.spikeActive) {
      this.spikeBanner.classList.remove('hidden');
    } else {
      this.spikeBanner.classList.add('hidden');
    }

    // Update tool belt
    let anyToolVisible = false;
    (['sweep', 'overclock', 'drone'] as ToolId[]).forEach((tool) => {
      const btn = this.toolButtons[tool];
      const status = this.toolStatusEls[tool];
      const unlocked = data.toolsUnlocked.includes(tool);
      if (!unlocked) {
        btn.classList.add('hidden');
        return;
      }
      anyToolVisible = true;
      btn.classList.remove('hidden');
      const charges = data.toolCharges[tool];
      const timer = data.toolActiveTimers[tool];

      btn.classList.toggle('active-boost', timer > 0);
      btn.classList.toggle('urgent-glow', tool === 'sweep' && data.anyFrozen && charges > 0);

      if (timer > 0) {
        status.textContent = `Active ${Math.ceil(timer)}s`;
        btn.disabled = true;
      } else {
        status.textContent = charges > 0 ? `Charges: ${charges}` : 'Empty';
        btn.disabled = charges <= 0;
      }
    });

    this.hudBottom.classList.toggle('hidden', !anyToolVisible);
  }

  public showShiftComplete(result: ShiftResult, save: SaveData): void {
    this.tutorialBanner.classList.add('hidden');
    this.spikeBanner.classList.add('hidden');

    this.shopKicker.textContent = `Shift ${result.shiftNumber} Complete! +${result.epEarned} EP`;
    this.shopTitle.textContent =
      result.shiftNumber >= SHIFTS.length
        ? 'Master Architect Review & Upgrades'
        : `Shift ${result.shiftNumber} Rank Review & Shop`;

    this.shopRankMedal.textContent = result.rank;
    this.shopRankMedal.className = `rank-medal rank-${result.rank}`;
    this.shopStatAcc.textContent = `${Math.round(result.accuracy)}%`;
    this.shopStatLat.textContent = `${Math.round(result.avgLatency)}%`;
    this.shopStatEp.textContent = `${save.ep} EP`;

    this.pendingNextShift = result.shiftNumber < SHIFTS.length ? result.shiftNumber + 1 : 5;
    this.btnNextShift.textContent =
      result.shiftNumber < SHIFTS.length
        ? `Start Shift ${this.pendingNextShift}`
        : 'Replay Shift 5';

    if (save.upgrades.endlessUnlocked || save.highestShiftCompleted >= 5) {
      this.btnShopEndless.classList.remove('hidden');
    } else {
      this.btnShopEndless.classList.add('hidden');
    }

    this.renderShopCards(save);
    this.overlayShop.classList.remove('hidden');
  }

  public renderShopCards(save: SaveData): void {
    this.shopStatEp.textContent = `${save.ep} EP`;
    if (save.upgrades.endlessUnlocked || save.highestShiftCompleted >= 5) {
      this.btnShopEndless.classList.remove('hidden');
    }

    this.shopGrid.innerHTML = '';
    UPGRADES.forEach((u) => {
      const level =
        u.id === 'endless'
          ? save.upgrades.endlessUnlocked
            ? 1
            : 0
          : save.upgrades[u.id];
      const maxed = level >= u.maxLevel;
      const cost = maxed ? 0 : u.costs[level];
      const canAfford = !maxed && save.ep >= cost;

      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div>
          <div class="shop-card-head">
            <span class="shop-card-title">${u.title}</span>
            <span class="shop-card-lvl">${maxed ? 'MAXED' : `Lv ${level}/${u.maxLevel}`}</span>
          </div>
          <div class="shop-card-desc">${u.description}</div>
        </div>
      `;

      const buyBtn = document.createElement('button');
      buyBtn.className = maxed ? 'btn btn-light-secondary' : 'btn btn-primary';
      buyBtn.style.minHeight = '40px';
      buyBtn.style.fontSize = '14px';
      buyBtn.style.padding = '6px 12px';
      buyBtn.textContent = maxed ? 'Unlocked' : `Upgrade (${cost} EP)`;
      buyBtn.disabled = !canAfford;
      buyBtn.addEventListener('click', () => {
        this.callbacks.onBuyUpgrade(u.id);
      });

      card.appendChild(buyBtn);
      this.shopGrid.appendChild(card);
    });
  }

  public showGameOver(isEndless: boolean, sortedCount: number, bestEndless: number): void {
    this.tutorialBanner.classList.add('hidden');
    this.spikeBanner.classList.add('hidden');
    if (isEndless) {
      this.gameOverTitle.textContent = `Stress Test Complete: ${sortedCount} Sorted!`;
      this.gameOverBody.textContent = `System latency hit 100% under peak load. Best Endless record: ${bestEndless} workloads sorted.`;
    } else {
      this.gameOverTitle.textContent = 'System Latency Overload!';
      this.gameOverBody.textContent =
        'Latency reached 100%! Too many crates waited on the conveyor or landed in slow O(n) containers.';
    }
    this.overlayGameOver.classList.remove('hidden');
  }

  private populateCheatSheet(): void {
    this.cheatGrid.innerHTML = '';
    CONTAINER_ORDER.forEach((id) => {
      const c = CONTAINERS[id];
      const item = document.createElement('div');
      item.className = 'cheat-item';
      item.style.borderColor = c.colorHex;
      item.innerHTML = `
        <div class="cheat-head">
          <span class="cheat-name">${c.name}</span>
          <span class="cheat-bigo" style="background:${c.colorHex};">${c.bigO}</span>
        </div>
        <div class="cheat-desc">${c.plainExplanation}</div>
        <div class="cheat-ex">${c.realWorldExample}</div>
      `;
      this.cheatGrid.appendChild(item);
    });
  }
}
