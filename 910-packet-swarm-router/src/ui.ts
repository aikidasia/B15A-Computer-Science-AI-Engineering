import { CONCEPT_CARDS, LEVELS } from './levels';
import {
  ConceptId,
  GameRuntimeState,
  LevelConfig,
  PacketTileState,
  SavedProgress,
} from './types';
import { gameAudio } from './audio';

export interface UIActions {
  onStartMission: (levelIndex: number) => void;
  onReturnToTitle: () => void;
  onOpenDns: () => void;
  onDnsSolved: () => void;
  onTcpWindowChange: (size: number) => void;
  onResendDropped: () => void;
  onTutorialComplete: (skipped: boolean) => void;
  onConceptClosed: () => void;
}

export class UIController {
  private actions: UIActions;
  private selectedLevelIndex = 0;
  private currentLevel: LevelConfig = LEVELS[0];
  private tutorialQueue: ConceptId[] = [];
  private inTutorial = false;

  // DOM refs
  private titleScreen = document.getElementById('title-screen')!;
  private btnStartPlay = document.getElementById('btn-start-play') as HTMLButtonElement;
  private btnTitleMute = document.getElementById('btn-title-mute') as HTMLButtonElement;
  private levelPillsEl = document.getElementById('title-level-pills')!;

  private uiLayer = document.getElementById('ui-layer')!;
  private hudLevel = document.getElementById('hud-level')!;
  private hudDns = document.getElementById('hud-dns')!;
  private hudAcked = document.getElementById('hud-acked')!;
  private hudScore = document.getElementById('hud-score')!;
  private statusBanner = document.getElementById('status-banner')!;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnHudMute = document.getElementById('btn-hud-mute') as HTMLButtonElement;
  private btnMenu = document.getElementById('btn-menu') as HTMLButtonElement;

  private photoGrid = document.getElementById('photo-grid')!;
  private photoTitle = document.getElementById('photo-title')!;
  private photoSub = document.getElementById('photo-sub')!;
  private btnResend = document.getElementById('btn-resend') as HTMLButtonElement;

  private tcpVal = document.getElementById('tcp-window-val')!;
  private tcpSlider = document.getElementById('tcp-window-slider') as HTMLInputElement;
  private btnWinDec = document.getElementById('btn-win-dec') as HTMLButtonElement;
  private btnWinInc = document.getElementById('btn-win-inc') as HTMLButtonElement;
  private congestionBadge = document.getElementById('congestion-badge')!;
  private btnLaunchSwarm = document.getElementById('btn-launch-swarm') as HTMLButtonElement;

  private dnsModal = document.getElementById('dns-modal')!;
  private dnsTargetDomain = document.getElementById('dns-target-domain')!;
  private dnsHintText = document.getElementById('dns-hint-text')!;
  private dnsOptionsGrid = document.getElementById('dns-options-grid')!;
  private dnsFeedback = document.getElementById('dns-feedback')!;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptTag = document.getElementById('concept-tag')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptTakeaway = document.getElementById('concept-takeaway')!;
  private btnConceptSkip = document.getElementById('btn-concept-skip') as HTMLButtonElement;
  private btnConceptNext = document.getElementById('btn-concept-next') as HTMLButtonElement;

  private winModal = document.getElementById('win-modal')!;
  private winTitle = document.getElementById('win-title')!;
  private winPhotoImg = document.getElementById('win-photo-img') as HTMLImageElement;
  private winPackets = document.getElementById('win-packets')!;
  private winDrops = document.getElementById('win-drops')!;
  private winScore = document.getElementById('win-score')!;
  private winStars = document.getElementById('win-stars')!;
  private winTakeaway = document.getElementById('win-takeaway')!;
  private btnWinReplay = document.getElementById('btn-win-replay') as HTMLButtonElement;
  private btnWinNext = document.getElementById('btn-win-next') as HTMLButtonElement;

  constructor(actions: UIActions) {
    this.actions = actions;
    this.bindEvents();
    this.syncMuteLabels();
  }

  private bindEvents(): void {
    this.btnStartPlay.addEventListener('click', () => {
      gameAudio.unlockAndStart();
      gameAudio.playSfx('click');
      this.actions.onStartMission(this.selectedLevelIndex);
    });

    const onToggleMute = () => {
      gameAudio.toggleMute();
      this.syncMuteLabels();
    };
    this.btnTitleMute.addEventListener('click', onToggleMute);
    this.btnHudMute.addEventListener('click', onToggleMute);

    this.btnMenu.addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.actions.onReturnToTitle();
    });

    this.btnGlossary.addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.showConcept('routing', false);
    });

    this.btnLaunchSwarm.addEventListener('click', () => {
      gameAudio.unlockAndStart();
      gameAudio.playSfx('click');
      this.actions.onOpenDns();
    });

    this.btnResend.addEventListener('click', () => {
      gameAudio.unlockAndStart();
      this.actions.onResendDropped();
    });

    this.tcpSlider.addEventListener('input', () => {
      const val = Number(this.tcpSlider.value);
      this.actions.onTcpWindowChange(val);
    });
    this.btnWinDec.addEventListener('click', () => {
      const next = Math.max(1, Number(this.tcpSlider.value) - 1);
      this.tcpSlider.value = String(next);
      gameAudio.playSfx('click');
      this.actions.onTcpWindowChange(next);
    });
    this.btnWinInc.addEventListener('click', () => {
      const next = Math.min(8, Number(this.tcpSlider.value) + 1);
      this.tcpSlider.value = String(next);
      gameAudio.playSfx('click');
      this.actions.onTcpWindowChange(next);
    });

    this.btnConceptSkip.addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.tutorialQueue = [];
      this.inTutorial = false;
      this.conceptModal.classList.add('hidden');
      this.actions.onTutorialComplete(true);
    });

    this.btnConceptNext.addEventListener('click', () => {
      gameAudio.playSfx('click');
      if (this.inTutorial && this.tutorialQueue.length > 0) {
        const nextId = this.tutorialQueue.shift()!;
        this.renderConceptCard(nextId, true);
      } else {
        const wasTutorial = this.inTutorial;
        this.inTutorial = false;
        this.conceptModal.classList.add('hidden');
        if (wasTutorial) {
          this.actions.onTutorialComplete(false);
        } else {
          this.actions.onConceptClosed();
        }
      }
    });

    this.btnWinReplay.addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.winModal.classList.add('hidden');
      this.actions.onStartMission(this.selectedLevelIndex);
    });

    this.btnWinNext.addEventListener('click', () => {
      gameAudio.playSfx('click');
      this.winModal.classList.add('hidden');
      const nextIdx = (this.selectedLevelIndex + 1) % LEVELS.length;
      this.selectedLevelIndex = nextIdx;
      this.actions.onStartMission(nextIdx);
    });
  }

  public syncMuteLabels(): void {
    const muted = gameAudio.isMuted();
    this.btnTitleMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
    this.btnHudMute.textContent = muted ? 'UNMUTE' : 'MUTE';
  }

  public showTitle(progress: SavedProgress): void {
    this.titleScreen.classList.remove('hidden');
    this.uiLayer.classList.add('hidden');
    this.dnsModal.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.winModal.classList.add('hidden');

    this.levelPillsEl.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const unlocked = lvl.id <= progress.unlockedLevel || idx === 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `level-pill${idx === this.selectedLevelIndex ? ' selected' : ''}${unlocked ? '' : ' locked'}`;
      btn.textContent = unlocked ? lvl.shortName : `🔒 ${lvl.shortName}`;
      btn.disabled = !unlocked;
      btn.addEventListener('click', () => {
        if (!unlocked) return;
        gameAudio.unlockAndStart();
        gameAudio.playSfx('click');
        this.selectedLevelIndex = idx;
        this.showTitle(progress);
      });
      this.levelPillsEl.appendChild(btn);
    });
  }

  public prepareMissionUI(level: LevelConfig): void {
    this.currentLevel = level;
    this.selectedLevelIndex = LEVELS.findIndex((l) => l.id === level.id);

    this.titleScreen.classList.add('hidden');
    this.winModal.classList.add('hidden');
    this.dnsModal.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.uiLayer.classList.remove('hidden');

    this.hudLevel.textContent = `${level.id}/${LEVELS.length}`;
    this.hudDns.textContent = 'UNRESOLVED';
    this.hudDns.className = 'hud-val amber';
    this.photoTitle.textContent = level.photoTitle;
    this.photoSub.textContent = 'Step 1: Resolve DNS to begin';
    this.btnLaunchSwarm.textContent = 'RESOLVE DNS';
    this.btnLaunchSwarm.classList.remove('hidden');
    this.btnResend.classList.add('hidden');

    this.tcpSlider.value = String(level.defaultTcpWindow);
    this.tcpVal.textContent = String(level.defaultTcpWindow);

    // Build photo reassembly grid
    this.photoGrid.style.gridTemplateColumns = `repeat(${level.gridCols}, 1fr)`;
    this.photoGrid.style.gridTemplateRows = `repeat(${level.gridRows}, 1fr)`;
    this.photoGrid.innerHTML = '';

    for (let i = 0; i < level.packetCount; i++) {
      const col = i % level.gridCols;
      const row = Math.floor(i / level.gridCols);
      const tile = document.createElement('div');
      tile.className = 'photo-tile';
      tile.dataset.seq = String(i + 1);
      tile.textContent = `#${i + 1}`;
      const posX = level.gridCols > 1 ? (col / (level.gridCols - 1)) * 100 : 0;
      const posY = level.gridRows > 1 ? (row / (level.gridRows - 1)) * 100 : 0;
      tile.dataset.bgPos = `${posX}% ${posY}%`;
      tile.dataset.bgSize = `${level.gridCols * 100}% ${level.gridRows * 100}%`;
      this.photoGrid.appendChild(tile);
    }

    this.setBanner(`Tap RESOLVE DNS to look up ${level.domain}`, false);
  }

  private setModalVisibility(modalEl: HTMLElement, visible: boolean): void {
    modalEl.classList.toggle('hidden', !visible);
    const anyModalOpen =
      !this.dnsModal.classList.contains('hidden') ||
      !this.conceptModal.classList.contains('hidden') ||
      !this.winModal.classList.contains('hidden');
    const titleOpen = !this.titleScreen.classList.contains('hidden');
    this.uiLayer.classList.toggle('hidden', anyModalOpen || titleOpen);
  }

  public startOnboardingTutorial(): void {
    this.inTutorial = true;
    this.tutorialQueue = ['dns', 'routing'];
    this.renderConceptCard('welcome', true);
  }

  public showConcept(id: ConceptId, allowSkip: boolean): void {
    this.inTutorial = false;
    this.tutorialQueue = [];
    this.renderConceptCard(id, allowSkip);
  }

  private renderConceptCard(id: ConceptId, showSkip: boolean): void {
    const card = CONCEPT_CARDS[id];
    this.conceptTag.textContent = card.tag;
    this.conceptTitle.textContent = card.title;
    this.conceptBody.textContent = card.body;
    this.conceptTakeaway.textContent = card.takeaway;
    this.btnConceptNext.textContent = card.nextLabel || 'GOT IT!';
    this.btnConceptSkip.classList.toggle('hidden', !showSkip);
    this.setModalVisibility(this.conceptModal, true);
  }

  public openDnsPuzzle(level: LevelConfig): void {
    this.dnsTargetDomain.textContent = level.domain;
    this.dnsHintText.textContent = level.dnsHint;
    this.dnsFeedback.textContent = '';
    this.dnsOptionsGrid.innerHTML = '';

    for (const opt of level.dnsOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dns-option';
      btn.innerHTML = `<span class="dns-opt-ip">${opt.ip}</span><span class="dns-opt-record">${opt.domain} — ${opt.org}</span>`;
      btn.addEventListener('click', () => {
        gameAudio.unlockAndStart();
        if (opt.isCorrect) {
          btn.classList.add('correct');
          this.dnsFeedback.style.color = '#34d399';
          this.dnsFeedback.textContent = `DNS Resolved! ${level.domain} → ${opt.ip}. Launching packet swarm!`;
          gameAudio.playSfx('dns_ok');
          setTimeout(() => {
            this.setModalVisibility(this.dnsModal, false);
            this.actions.onDnsSolved();
          }, 420);
        } else {
          btn.classList.add('wrong');
          this.dnsFeedback.style.color = '#fda4af';
          this.dnsFeedback.textContent = `Not quite! That record belongs to ${opt.domain}. Check the domain name & clue.`;
          gameAudio.playSfx('dns_err');
        }
      });
      this.dnsOptionsGrid.appendChild(btn);
    }

    this.setModalVisibility(this.dnsModal, true);
  }

  public closeAllModals(): void {
    this.dnsModal.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.winModal.classList.add('hidden');
    if (this.titleScreen.classList.contains('hidden')) {
      this.uiLayer.classList.remove('hidden');
    }
  }

  public setBanner(text: string, isAlert: boolean): void {
    this.statusBanner.textContent = text;
    this.statusBanner.classList.remove('hidden');
    this.statusBanner.classList.toggle('alert', isAlert);
  }

  public updateHud(
    state: GameRuntimeState,
    tiles: PacketTileState[],
    congestion: 'clear' | 'busy' | 'high',
  ): void {
    this.hudAcked.textContent = `${state.ackedCount}/${state.totalPackets}`;
    this.hudScore.textContent = String(state.score);
    this.tcpVal.textContent = String(state.tcpWindow);
    this.tcpSlider.value = String(state.tcpWindow);

    if (state.dnsResolved) {
      this.hudDns.textContent = this.currentLevel.ip;
      this.hudDns.className = 'hud-val cyan';
      this.btnLaunchSwarm.classList.add('hidden');
      this.photoSub.textContent =
        state.ackedCount >= state.totalPackets
          ? 'All TCP ACKs received!'
          : `In Flight: ${state.inFlightCount} • Reassembling...`;
    } else {
      this.hudDns.textContent = 'UNRESOLVED';
      this.hudDns.className = 'hud-val amber';
      this.btnLaunchSwarm.classList.remove('hidden');
    }

    // Congestion badge
    this.congestionBadge.className = `congestion-badge${congestion === 'clear' ? '' : ' ' + congestion}`;
    this.congestionBadge.textContent =
      congestion === 'high' ? 'CONGESTED!' : congestion === 'busy' ? 'BUSY' : 'CLEAR';

    // Show quick Resend button whenever any packet is in dropped timeout state
    const hasDropped = tiles.includes('dropped');
    this.btnResend.classList.toggle('hidden', !hasDropped);

    // Update photo tiles
    const tileEls = this.photoGrid.querySelectorAll<HTMLElement>('.photo-tile');
    tileEls.forEach((el, idx) => {
      const st = tiles[idx] || 'queued';
      el.className = 'photo-tile';
      if (st === 'in_flight') {
        el.classList.add('in-flight');
        el.style.backgroundImage = 'none';
        el.textContent = `#${idx + 1}`;
      } else if (st === 'dropped') {
        el.classList.add('dropped');
        el.style.backgroundImage = 'none';
        el.textContent = '!';
      } else if (st === 'buffered') {
        el.classList.add('buffered');
        el.style.backgroundImage = 'none';
        el.textContent = `✓${idx + 1}`;
      } else if (st === 'acked') {
        el.classList.add('acked');
        el.style.backgroundImage = `url('${this.currentLevel.photoPath}')`;
        el.style.backgroundPosition = el.dataset.bgPos || '0% 0%';
        el.style.backgroundSize = el.dataset.bgSize || '300% 300%';
        el.textContent = '';
      } else {
        el.style.backgroundImage = 'none';
        el.textContent = `#${idx + 1}`;
      }
    });
  }

  public showMissionComplete(level: LevelConfig, score: number, droppedCount: number): void {
    this.winTitle.textContent = `${level.title} Complete!`;
    this.winPhotoImg.src = level.photoPath;
    this.winPackets.textContent = `${level.packetCount}/${level.packetCount}`;
    this.winDrops.textContent = String(droppedCount);
    this.winScore.textContent = String(score);
    const stars = droppedCount === 0 ? '★★★' : droppedCount <= 2 ? '★★☆' : '★☆☆';
    this.winStars.textContent = stars;
    this.winTakeaway.textContent = level.winTakeaway;
    const isLast = level.id >= LEVELS.length;
    this.btnWinNext.textContent = isLast ? 'PLAY AGAIN (MISSION 1)' : `NEXT: MISSION ${level.id + 1}`;
    this.setModalVisibility(this.winModal, true);
  }
}
