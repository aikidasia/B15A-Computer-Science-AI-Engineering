import { CipherShieldEngine, FeedbackToast } from './gameEngine';
import { OpsAudio } from './audioManager';
import { GOLD_BADGES } from './data/content';
import { DefenseAction, TrafficPacket } from './types';

type MobileTab = 'traffic' | 'inspector' | 'log';

const DANGEROUS_PERMS = new Set([
  'ADMIN_ROOT',
  'EDIT_ALL_GRADES',
  'EXPORT_ALL_USERS',
  'DELETE_LOGS',
  'DISABLE_FIREWALL',
  'DB_DROP_ALL',
]);

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function highlightPayload(payload: string): string {
  const escaped = escapeHtml(payload);
  return escaped.replace(
    /('?\s*OR\s+'?1'?='?1'?|UNION\s+SELECT|DROP\s+TABLE|--|AND\s+1=1|PLAINTEXT|BROKEN)/gi,
    '<span class="sql-danger">$1</span>'
  );
}

export class UiController {
  private engine: CipherShieldEngine;
  private audio: OpsAudio;
  private isTouchDevice: boolean;
  private mobileTab: MobileTab = 'traffic';
  private showHint = false;
  private showBadgesModal = false;
  private toastTimeout: number | null = null;
  private lastPacketId: string | null = null;

  // Cached DOM refs
  private elTitle: HTMLElement;
  private elOps: HTMLElement;
  private elHudShift: HTMLElement;
  private elHudProgressBar: HTMLElement;
  private elHudProgressText: HTMLElement;
  private elHudIntegrityBar: HTMLElement;
  private elHudIntegrityText: HTMLElement;
  private elHudScore: HTMLElement;
  private elHudStreak: HTMLElement;
  private elHudBadgeCount: HTMLElement;
  private elBtnMute: HTMLButtonElement;
  private elTutorialBar: HTMLElement;
  private elTrafficList: HTMLElement;
  private elTrafficCount: HTMLElement;
  private elInspectorBody: HTMLElement;
  private elActionBar: HTMLElement;
  private elLogList: HTMLElement;
  private elBannedList: HTMLElement;
  private elModalOverlay: HTMLElement;
  private elToastContainer: HTMLElement;
  private elColTraffic: HTMLElement;
  private elColInspector: HTMLElement;
  private elColLog: HTMLElement;
  private elMobileTabs: HTMLElement;

  constructor(engine: CipherShieldEngine, audio: OpsAudio) {
    this.engine = engine;
    this.audio = audio;
    this.isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.elTitle = this.mustGet('screen-title');
    this.elOps = this.mustGet('screen-ops');
    this.elHudShift = this.mustGet('hud-shift');
    this.elHudProgressBar = this.mustGet('hud-progress-bar');
    this.elHudProgressText = this.mustGet('hud-progress-text');
    this.elHudIntegrityBar = this.mustGet('hud-integrity-bar');
    this.elHudIntegrityText = this.mustGet('hud-integrity-text');
    this.elHudScore = this.mustGet('hud-score');
    this.elHudStreak = this.mustGet('hud-streak');
    this.elHudBadgeCount = this.mustGet('hud-badge-count');
    this.elBtnMute = this.mustGet('btn-mute') as HTMLButtonElement;
    this.elTutorialBar = this.mustGet('tutorial-bar');
    this.elTrafficList = this.mustGet('traffic-list');
    this.elTrafficCount = this.mustGet('traffic-count');
    this.elInspectorBody = this.mustGet('inspector-body');
    this.elActionBar = this.mustGet('action-bar');
    this.elLogList = this.mustGet('log-list');
    this.elBannedList = this.mustGet('banned-list');
    this.elModalOverlay = this.mustGet('modal-overlay');
    this.elToastContainer = this.mustGet('toast-container');
    this.elColTraffic = this.mustGet('col-traffic');
    this.elColInspector = this.mustGet('col-inspector');
    this.elColLog = this.mustGet('col-log');
    this.elMobileTabs = this.mustGet('mobile-tabs');

    this.bindStaticEvents();
    this.engine.on('state', () => this.renderAll());
    this.engine.on('tick', () => this.renderTimersOnly());
    this.engine.on('toast', (toast: FeedbackToast) => this.showToast(toast));

    this.renderAll();
  }

  private mustGet(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required UI element #${id}`);
    return el;
  }

  private bindStaticEvents(): void {
    const startWithTutorial = async (skipTutorial: boolean) => {
      await this.audio.initAndUnlock();
      this.audio.playClick();
      this.mobileTab = 'traffic';
      this.engine.startNewGame(skipTutorial);
    };

    this.mustGet('btn-start').addEventListener('click', () => void startWithTutorial(false));
    this.mustGet('btn-quick-start').addEventListener('click', () => void startWithTutorial(true));

    this.elBtnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.elBtnMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
      this.elBtnMute.classList.toggle('muted', muted);
    });

    this.mustGet('btn-badges').addEventListener('click', () => {
      this.audio.playClick();
      this.showBadgesModal = true;
      this.renderModals();
    });

    this.elMobileTabs.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]');
      if (!btn) return;
      const tab = btn.dataset.tab as MobileTab;
      if (tab) {
        this.mobileTab = tab;
        this.audio.playClick();
        this.applyMobileTabs();
      }
    });

    // Traffic queue click delegation
    this.elTrafficList.addEventListener('click', (e) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>('[data-packet-id]');
      if (!card) return;
      const id = card.dataset.packetId;
      if (id) {
        this.showHint = false;
        this.engine.selectPacket(id);
        if (window.innerWidth <= 860) {
          this.mobileTab = 'inspector';
          this.applyMobileTabs();
        }
      }
    });

    // Defense action toolbar delegation
    this.elActionBar.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!btn || (btn as HTMLButtonElement).disabled) return;
      const action = btn.dataset.action as DefenseAction;
      if (action) {
        this.engine.applyTool(action);
      }
    });

    // Inspector dynamic buttons (clue toggle)
    this.elInspectorBody.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-toggle-hint]');
      if (!btn) return;
      this.showHint = !this.showHint;
      this.audio.playClick();
      this.renderInspector();
    });

    // Tutorial skip button
    this.elTutorialBar.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-skip-tutorial]');
      if (!btn) return;
      this.audio.playClick();
      this.engine.skipTutorialNow();
    });

    // Modal action delegation
    this.elModalOverlay.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-modal-dismiss-wizard]')) {
        this.engine.dismissWizard();
      } else if (target.closest('[data-modal-confirm-tls]')) {
        this.engine.confirmTlsBlock();
      } else if (target.closest('[data-modal-cancel-tls]')) {
        this.engine.cancelTlsWarning();
      } else if (target.closest('[data-modal-next-shift]')) {
        this.engine.continueNextShift();
      } else if (target.closest('[data-modal-close-badges]')) {
        this.audio.playClick();
        this.showBadgesModal = false;
        this.renderModals();
      } else if (target.closest('[data-modal-restart]')) {
        this.audio.playClick();
        this.engine.startNewGame(true);
      } else if (target.closest('[data-modal-restart-tutorial]')) {
        this.audio.playClick();
        this.engine.startNewGame(false);
      }
    });

    // Keyboard shortcuts (1-5 for defense tools, Enter/Space for modals)
    window.addEventListener('keydown', (e) => {
      const snap = this.engine.getSnapshot();
      if (snap.screen !== 'playing') return;

      if (e.key === 'Enter' || e.key === ' ') {
        if (this.engine.getActiveWizard()) {
          e.preventDefault();
          this.engine.dismissWizard();
          return;
        }
        if (this.engine.getTlsWarningPacket()) {
          e.preventDefault();
          this.engine.confirmTlsBlock();
          return;
        }
        if (this.engine.getShiftCompleteBanner()) {
          e.preventDefault();
          this.engine.continueNextShift();
          return;
        }
      }

      if (this.engine.isPaused()) return;
      const keyMap: Record<string, DefenseAction> = {
        '1': 'approve',
        '2': 'sanitize',
        '3': 'verify_tls',
        '4': 'banhammer',
        '5': 'least_priv',
      };
      const act = keyMap[e.key];
      if (act) {
        e.preventDefault();
        this.engine.applyTool(act);
      }
    });
  }

  private applyMobileTabs(): void {
    this.elColTraffic.classList.toggle('mob-active', this.mobileTab === 'traffic');
    this.elColInspector.classList.toggle('mob-active', this.mobileTab === 'inspector');
    this.elColLog.classList.toggle('mob-active', this.mobileTab === 'log');

    const tabs = this.elMobileTabs.querySelectorAll<HTMLElement>('[data-tab]');
    tabs.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === this.mobileTab);
    });
  }

  private renderAll(): void {
    const snap = this.engine.getSnapshot();
    const isTitle = snap.screen === 'title';

    this.elTitle.classList.toggle('hidden', !isTitle);
    this.elOps.classList.toggle('hidden', isTitle);

    const highEl = document.getElementById('title-highscore');
    if (highEl) {
      highEl.textContent =
        snap.highScore > 0
          ? `Best Score: ${snap.highScore} • Badges: ${snap.unlockedBadges.length}/${GOLD_BADGES.length}`
          : 'K-12 Interactive Cybersecurity Ops Simulation';
    }

    if (isTitle) {
      this.elModalOverlay.classList.add('hidden');
      this.elModalOverlay.innerHTML = '';
      return;
    }

    // Reset hint when selected packet changes
    if (snap.activePacketId !== this.lastPacketId) {
      this.lastPacketId = snap.activePacketId;
      this.showHint = false;
    }

    this.renderHud();
    this.renderTutorialBar();
    this.renderTrafficQueue();
    this.renderInspector();
    this.renderActionBar();
    this.renderIncidentLog();
    this.renderModals();
    this.applyMobileTabs();
  }

  private renderHud(): void {
    const snap = this.engine.getSnapshot();
    const shift = this.engine.getCurrentShift();

    this.elHudShift.textContent = `SHIFT ${shift.shift}/5`;
    const progPct = Math.min(100, Math.round((snap.shiftProgress / Math.max(1, snap.shiftTarget)) * 100));
    this.elHudProgressBar.style.width = `${progPct}%`;
    this.elHudProgressText.textContent = `${snap.shiftProgress}/${snap.shiftTarget}`;

    this.elHudIntegrityBar.style.width = `${snap.integrity}%`;
    this.elHudIntegrityBar.className =
      'meter-fill ' +
      (snap.integrity > 55 ? 'meter-good' : snap.integrity > 25 ? 'meter-warn' : 'meter-crit');
    this.elHudIntegrityText.textContent = `${snap.integrity}%`;

    this.elHudScore.textContent = String(snap.score);
    this.elHudStreak.textContent = snap.streak > 1 ? `x${snap.streak}` : '0';
    this.elHudBadgeCount.textContent = `${snap.unlockedBadges.length}/${GOLD_BADGES.length}`;

    const muted = this.audio.isMuted();
    this.elBtnMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
    this.elBtnMute.classList.toggle('muted', muted);
  }

  private renderTutorialBar(): void {
    const step = this.engine.getTutorialStep();
    if (step === 'none' || step === 'complete') {
      this.elTutorialBar.classList.add('hidden');
      return;
    }
    this.elTutorialBar.classList.remove('hidden');

    const messages: Record<string, { badge: string; text: string }> = {
      inspect_safe: {
        badge: 'TUTORIAL 1/4',
        text: this.isTouchDevice
          ? 'Tap Maya Chen’s Student Portal Login in the Traffic Queue to inspect it.'
          : 'Click Maya Chen’s Student Portal Login in the Traffic Queue on the left to inspect it.',
      },
      approve_safe: {
        badge: 'TUTORIAL 2/4',
        text: 'Her query is clean and her TLS certificate is trusted! Click APPROVE SAFE below to let her sign in.',
      },
      inspect_sqli: {
        badge: 'TUTORIAL 3/4',
        text: 'A suspicious login query arrived! Click it in the Traffic Queue to inspect its SQL payload.',
      },
      sanitize_sqli: {
        badge: 'TUTORIAL 4/4',
        text: "Look at ' OR '1'='1' -- in the query box! Click INPUT SANITIZER to patch the SQL Injection!",
      },
    };

    const info = messages[step] ?? { badge: 'TUTORIAL', text: 'Inspect traffic and defend the portal!' };
    this.elTutorialBar.innerHTML = `
      <div class="tut-left">
        <span class="tut-pill">${info.badge}</span>
        <span class="tut-text">${info.text}</span>
      </div>
      <button class="btn-ghost btn-xs" data-skip-tutorial="1">Skip Tutorial</button>
    `;
  }

  private renderTrafficQueue(): void {
    const packets = this.engine.getPackets();
    const activeId = this.engine.getSnapshot().activePacketId;
    const tutStep = this.engine.getTutorialStep();

    this.elTrafficCount.textContent = String(packets.length);

    if (packets.length === 0) {
      this.elTrafficList.innerHTML = `
        <div class="empty-state">
          <img src="assets/sprites/shield_fortress.png" alt="Shield" class="empty-icon" />
          <p>Scanning Oakridge Academy network lanes…</p>
        </div>
      `;
      return;
    }

    this.elTrafficList.innerHTML = packets
      .map((pkt) => {
        const isSelected = pkt.id === activeId;
        const pct = pkt.isTutorial
          ? 100
          : Math.max(0, Math.min(100, Math.round((pkt.timeRemaining / pkt.maxTime) * 100)));
        const isUrgent = !pkt.isTutorial && pkt.timeRemaining < 7;
        const isTutPulse =
          (tutStep === 'inspect_safe' && pkt.threatType === 'safe') ||
          (tutStep === 'inspect_sqli' && pkt.threatType === 'sqli');

        let iconHtml = `<img src="assets/sprites/shield_fortress.png" alt="Request" class="pkt-icon" />`;
        let alertClass = '';
        if (pkt.threatType === 'mitm') {
          iconHtml = `<img src="assets/sprites/cracked_padlock.png" alt="Cracked Padlock" class="pkt-icon pulse-amber" />`;
          alertClass = 'pkt-mitm';
        } else if (pkt.threatType === 'bruteforce') {
          iconHtml = `<img src="assets/sprites/warning_beacon.png" alt="Warning Beacon" class="pkt-icon flash-red" />`;
          alertClass = 'pkt-brute';
        }

        return `
          <button class="packet-card ${isSelected ? 'selected' : ''} ${alertClass} ${isTutPulse ? 'tut-highlight' : ''}" data-packet-id="${pkt.id}" type="button">
            <div class="pkt-top">
              ${iconHtml}
              <div class="pkt-meta">
                <div class="pkt-title">${escapeHtml(pkt.label)}</div>
                <div class="pkt-sub">${escapeHtml(pkt.endpoint)} • <span class="mono">${escapeHtml(pkt.originIp)}</span></div>
              </div>
              <span class="pkt-method method-${pkt.method.toLowerCase()}">${pkt.method}</span>
            </div>
            <div class="pkt-tags">
              <span class="mini-tag">${escapeHtml(pkt.senderName)}</span>
              ${!pkt.cert.trusted ? '<span class="mini-tag tag-danger">CRACKED TLS</span>' : ''}
              ${pkt.threatType === 'bruteforce' ? '<span class="mini-tag tag-flash">ABNORMAL RATE</span>' : ''}
            </div>
            <div class="pkt-timer-track">
              <div class="pkt-timer-fill ${isUrgent ? 'urgent' : ''}" data-timer-for="${pkt.id}" style="width:${pct}%"></div>
            </div>
          </button>
        `;
      })
      .join('');
  }

  private renderTimersOnly(): void {
    const packets = this.engine.getPackets();
    for (const pkt of packets) {
      if (pkt.isTutorial) continue;
      const bar = this.elTrafficList.querySelector<HTMLElement>(`[data-timer-for="${pkt.id}"]`);
      if (bar) {
        const pct = Math.max(0, Math.min(100, (pkt.timeRemaining / pkt.maxTime) * 100));
        bar.style.width = `${pct.toFixed(1)}%`;
        bar.classList.toggle('urgent', pkt.timeRemaining < 7);
      }
    }
  }

  private renderInspector(): void {
    const pkt = this.engine.getActivePacket();
    if (!pkt) {
      this.elInspectorBody.innerHTML = `
        <div class="inspector-empty">
          <img src="assets/sprites/shield_fortress.png" alt="Fortress" class="inspector-empty-img" />
          <h3>Evidence Desk Ready</h3>
          <p>${this.isTouchDevice ? 'Tap' : 'Click'} any incoming network request in the Traffic Queue to inspect its SQL query, TLS certificate chain, login rate, and permissions.</p>
        </div>
      `;
      return;
    }

    const isBrute = pkt.threatType === 'bruteforce';
    const isMitm = !pkt.cert.trusted;

    const permsHtml = pkt.permissions
      .map((perm) => {
        const bad = DANGEROUS_PERMS.has(perm);
        return `<span class="perm-chip ${bad ? 'perm-danger' : 'perm-safe'}">${escapeHtml(perm)}</span>`;
      })
      .join('');

    this.elInspectorBody.innerHTML = `
      <div class="insp-header">
        <div>
          <div class="insp-title-row">
            <h3>${escapeHtml(pkt.label)}</h3>
            <span class="pkt-method method-${pkt.method.toLowerCase()}">${pkt.method}</span>
          </div>
          <div class="insp-sub">
            Sender: <strong>${escapeHtml(pkt.senderName)}</strong> (${escapeHtml(pkt.senderRole)})
            • Origin IP: <span class="mono cyan">${escapeHtml(pkt.originIp)}</span>
          </div>
        </div>
        <button class="btn-clue" data-toggle-hint="1" type="button">
          ${this.showHint ? 'Hide Clue' : 'Step-by-Step Clue'}
        </button>
      </div>

      ${
        this.showHint
          ? `<div class="clue-box"><strong>Analyst Tip:</strong> ${escapeHtml(pkt.clueHint)}</div>`
          : ''
      }

      ${
        isBrute
          ? `
        <div class="alert-strip alert-brute">
          <img src="assets/sprites/warning_beacon.png" alt="Flashing Warning Light" class="strip-icon flash-red" />
          <div>
            <strong>ABNORMAL LOGIN SPIKE DETECTED!</strong>
            <div>Rate: <span class="mono">${escapeHtml(pkt.requestRate)}</span> • ${escapeHtml(pkt.passwordStatus ?? '')}</div>
          </div>
        </div>
      `
          : ''
      }

      <div class="evidence-grid">
        <div class="ev-card">
          <div class="ev-label">QUERY / PAYLOAD INSPECTION</div>
          <pre class="code-box">${highlightPayload(pkt.payload)}</pre>
          ${
            pkt.sanitizedPreview
              ? `<div class="ev-foot">Parameterized Patch Preview: <span class="mono good-text">${escapeHtml(pkt.sanitizedPreview)}</span></div>`
              : `<div class="ev-foot">Endpoint: <span class="mono">${escapeHtml(pkt.endpoint)}</span> • Rate: <span class="mono">${escapeHtml(pkt.requestRate)}</span></div>`
          }
        </div>

        <div class="ev-card ${isMitm ? 'ev-card-danger' : ''}">
          <div class="ev-label">TLS / HTTPS CERTIFICATE CHAIN</div>
          <div class="cert-row">
            <img src="assets/sprites/${isMitm ? 'cracked_padlock.png' : 'shield_fortress.png'}" alt="TLS Status" class="cert-icon ${isMitm ? 'pulse-amber' : ''}" />
            <div class="cert-meta">
              <div class="cert-status ${isMitm ? 'bad-text' : 'good-text'}">
                ${isMitm ? 'UNTRUSTED / CRACKED PADLOCK' : 'TRUSTED PUBLIC-KEY CHAIN'}
              </div>
              <div class="cert-line">Domain: <span class="mono">${escapeHtml(pkt.cert.subject)}</span></div>
              <div class="cert-line">Issuer: <span class="mono">${escapeHtml(pkt.cert.issuer)}</span></div>
              <div class="cert-line">Expires: <span class="mono">${escapeHtml(pkt.cert.validUntil)}</span></div>
            </div>
          </div>
        </div>

        <div class="ev-card ev-card-wide">
          <div class="ev-label">PERMISSIONS &amp; PASSWORD HASH STATUS</div>
          <div class="perm-list">${permsHtml}</div>
          <div class="ev-foot">Auth Security: <span class="mono">${escapeHtml(pkt.passwordStatus ?? 'Standard Session')}</span></div>
        </div>
      </div>
    `;
  }

  private renderActionBar(): void {
    const pkt = this.engine.getActivePacket();
    const disabled = !pkt || this.engine.isPaused();
    const tutStep = this.engine.getTutorialStep();

    const actions: Array<{
      id: DefenseAction;
      label: string;
      sub: string;
      key: string;
      cls: string;
      icon?: string;
    }> = [
      { id: 'approve', label: 'APPROVE SAFE', sub: 'Allow clean user', key: '1', cls: 'act-safe' },
      { id: 'sanitize', label: 'INPUT SANITIZER', sub: 'Patch SQLi query', key: '2', cls: 'act-cyan' },
      {
        id: 'verify_tls',
        label: 'TLS VERIFIER',
        sub: 'Block cracked padlock',
        key: '3',
        cls: 'act-amber',
        icon: 'assets/sprites/cracked_padlock.png',
      },
      {
        id: 'banhammer',
        label: 'SALT + BANHAMMER',
        sub: 'Hash & ban IP flood',
        key: '4',
        cls: 'act-red',
        icon: 'assets/sprites/ip_banhammer.png',
      },
      { id: 'least_priv', label: 'LEAST PRIVILEGE', sub: 'Lock excess roles', key: '5', cls: 'act-indigo' },
    ];

    this.elActionBar.innerHTML = actions
      .map((a) => {
        const highlight =
          (tutStep === 'approve_safe' && a.id === 'approve') ||
          (tutStep === 'sanitize_sqli' && a.id === 'sanitize');
        return `
          <button
            class="action-btn ${a.cls} ${highlight ? 'tut-highlight' : ''}"
            data-action="${a.id}"
            type="button"
            ${disabled ? 'disabled' : ''}
          >
            <div class="act-top">
              ${a.icon ? `<img src="${a.icon}" alt="" class="act-icon" />` : ''}
              <span class="act-title">${a.label}</span>
              ${!this.isTouchDevice ? `<span class="kbd">${a.key}</span>` : ''}
            </div>
            <div class="act-sub">${a.sub}</div>
          </button>
        `;
      })
      .join('');
  }

  private renderIncidentLog(): void {
    const incidents = this.engine.getIncidents();
    const banned = this.engine.getSnapshot().bannedIps;

    if (banned.length > 0) {
      this.elBannedList.innerHTML = `
        <div class="banned-title">BANNED IPs (${banned.length})</div>
        <div class="banned-chips">
          ${banned.slice(0, 6).map((ip) => `<span class="banned-chip mono">${escapeHtml(ip)}</span>`).join('')}
        </div>
      `;
    } else {
      this.elBannedList.innerHTML = `<div class="banned-empty">No IPs banned yet — IP Banhammer standing by.</div>`;
    }

    this.elLogList.innerHTML = incidents
      .map(
        (inc) => `
      <div class="log-entry log-${inc.kind}">
        <div class="log-head">
          <span class="log-badge badge-${inc.kind}">${inc.kind.toUpperCase()}</span>
          <span class="log-time mono">${inc.timestamp}</span>
        </div>
        <div class="log-title">${escapeHtml(inc.title)}</div>
        <div class="log-detail">${escapeHtml(inc.detail)}</div>
      </div>
    `
      )
      .join('');
  }

  private renderModals(): void {
    const snap = this.engine.getSnapshot();
    const wizard = this.engine.getActiveWizard();
    const tlsPkt = this.engine.getTlsWarningPacket();
    const shiftBanner = this.engine.getShiftCompleteBanner();

    if (snap.screen === 'gameover' || snap.screen === 'victory') {
      const won = snap.screen === 'victory';
      this.elModalOverlay.classList.remove('hidden');
      this.elModalOverlay.innerHTML = `
        <div class="modal-card ${won ? 'modal-gold' : 'modal-red'}">
          <img src="assets/sprites/${won ? 'gold_badge.png' : 'warning_beacon.png'}" alt="" class="modal-hero-img" />
          <div class="modal-kicker">${won ? 'ALL 5 SHIFTS COMPLETED' : 'PORTAL INTEGRITY DEPLETED'}</div>
          <h2>${won ? 'Cipher Shield Fortress Secured!' : 'Oakridge Portal Breached!'}</h2>
          <p class="modal-lead">
            ${
              won
                ? 'Outstanding work, Blue-Team Architect! You defended Oakridge Academy against SQL Injection, MITM eavesdroppers, brute-force bots, and privilege escalation.'
                : 'Too many cyber threats slipped past the defenses — but every blue-team analyst learns from each incident! Review the clues and try again.'
            }
          </p>
          <div class="summary-stats">
            <div class="stat-box"><span>Final Score</span><strong>${snap.score}</strong></div>
            <div class="stat-box"><span>Threats Handled</span><strong>${snap.defendedCount}</strong></div>
            <div class="stat-box"><span>Gold Badges</span><strong>${snap.unlockedBadges.length}/${GOLD_BADGES.length}</strong></div>
            <div class="stat-box"><span>IPs Banned</span><strong>${snap.bannedIps.length}</strong></div>
          </div>
          <div class="modal-actions">
            <button class="btn-primary" data-modal-restart="1" type="button">PLAY AGAIN</button>
            <button class="btn-ghost" data-modal-restart-tutorial="1" type="button">REPLAY TUTORIAL</button>
          </div>
        </div>
      `;
      return;
    }

    if (this.showBadgesModal) {
      this.elModalOverlay.classList.remove('hidden');
      const cards = GOLD_BADGES.map((b) => {
        const unlocked = snap.unlockedBadges.includes(b.id);
        return `
          <div class="badge-card ${unlocked ? 'unlocked' : 'locked'}">
            <img src="assets/sprites/gold_badge.png" alt="" class="badge-img" />
            <div class="badge-info">
              <div class="badge-name">${escapeHtml(b.name)} ${unlocked ? '★' : '(Locked)'}</div>
              <div class="badge-sub">${escapeHtml(b.subtitle)}</div>
              ${
                unlocked
                  ? `<div class="badge-tip"><strong>${escapeHtml(b.tipTitle)}:</strong> ${escapeHtml(b.realWorldTip)}</div>`
                  : `<div class="badge-tip muted-text">Defend against this threat in-game to unlock its real-world security tip!</div>`
              }
            </div>
          </div>
        `;
      }).join('');

      this.elModalOverlay.innerHTML = `
        <div class="modal-card modal-wide modal-gold">
          <div class="modal-kicker">GOLD SHIELD ACHIEVEMENTS &amp; REAL-WORLD TIPS</div>
          <h2>Cybersecurity Badge Vault (${snap.unlockedBadges.length}/${GOLD_BADGES.length})</h2>
          <div class="badge-grid">${cards}</div>
          <div class="modal-actions">
            <button class="btn-primary" data-modal-close-badges="1" type="button">BACK TO OPS</button>
          </div>
        </div>
      `;
      return;
    }

    if (tlsPkt) {
      this.elModalOverlay.classList.remove('hidden');
      this.elModalOverlay.innerHTML = `
        <div class="modal-card modal-amber">
          <img src="assets/sprites/cracked_padlock.png" alt="Cracked Padlock" class="modal-hero-img pulse-amber" />
          <div class="modal-kicker">SECURE WARNING BLOCK • CONNECTION PAUSED</div>
          <h2>Untrusted TLS Certificate Detected!</h2>
          <p class="modal-lead">
            The TLS Verifier paused this connection before any student password could leak!
          </p>
          <div class="tls-report">
            <div><strong>Claimed Domain:</strong> <span class="mono">${escapeHtml(tlsPkt.cert.subject)}</span></div>
            <div><strong>Certificate Issuer:</strong> <span class="mono bad-text">${escapeHtml(tlsPkt.cert.issuer)}</span></div>
            <div><strong>Expiration:</strong> <span class="mono">${escapeHtml(tlsPkt.cert.validUntil)}</span></div>
            <div class="tls-reason"><strong>Why Trust Failed:</strong> ${escapeHtml(tlsPkt.cert.issueDetail ?? 'Invalid public-key signature.')}</div>
          </div>
          <div class="real-world-box">
            <strong>How Public-Key Trust Works:</strong> Real browsers verify a digital signature chain back to a trusted Certificate Authority (CA). If the chain is broken, an eavesdropper could be in the middle!
          </div>
          <div class="modal-actions">
            <button class="btn-danger" data-modal-confirm-tls="1" type="button">BLOCK UNTRUSTED STREAM</button>
            <button class="btn-ghost" data-modal-cancel-tls="1" type="button">Back to Inspector</button>
          </div>
        </div>
      `;
      return;
    }

    if (wizard) {
      const iconMap: Record<string, string> = {
        welcome: 'shield_fortress.png',
        sqli: 'shield_fortress.png',
        mitm: 'cracked_padlock.png',
        bruteforce: 'warning_beacon.png',
        privilege: 'shield_fortress.png',
      };
      const icon = iconMap[wizard.threatKey] ?? 'shield_fortress.png';
      this.elModalOverlay.classList.remove('hidden');
      this.elModalOverlay.innerHTML = `
        <div class="modal-card modal-cyan">
          <img src="assets/sprites/${icon}" alt="" class="modal-hero-img" />
          <div class="modal-kicker">${escapeHtml(wizard.badgeLabel)}</div>
          <h2>${escapeHtml(wizard.title)}</h2>
          <p class="modal-lead">${escapeHtml(wizard.plainSummary)}</p>
          <div class="wizard-section">
            <div class="wizard-label">HOW TO SPOT IT</div>
            <ul>
              ${wizard.howToSpot.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
            </ul>
          </div>
          <div class="wizard-section">
            <div class="wizard-label">YOUR DEFENSE MOVE</div>
            <p>${escapeHtml(wizard.howToDefend)}</p>
          </div>
          <div class="real-world-box">
            <strong>Real-World Connection:</strong> ${escapeHtml(wizard.realWorldNote)}
          </div>
          <div class="modal-actions">
            <button class="btn-primary" data-modal-dismiss-wizard="1" type="button">${escapeHtml(wizard.actionLabel)}</button>
          </div>
        </div>
      `;
      return;
    }

    if (shiftBanner) {
      this.elModalOverlay.classList.remove('hidden');
      this.elModalOverlay.innerHTML = `
        <div class="modal-card modal-gold">
          <img src="assets/sprites/gold_badge.png" alt="Gold Shield" class="modal-hero-img" />
          <div class="modal-kicker">SHIFT ${shiftBanner.shift} COMPLETE • +15% INTEGRITY RESTORED</div>
          <h2>${escapeHtml(shiftBanner.title)}</h2>
          <p class="modal-lead">Great job keeping Oakridge Academy safe! Next up: <strong>${escapeHtml(shiftBanner.nextTitle)}</strong></p>
          <div class="modal-actions">
            <button class="btn-primary" data-modal-next-shift="1" type="button">START NEXT SHIFT</button>
          </div>
        </div>
      `;
      return;
    }

    this.elModalOverlay.classList.add('hidden');
    this.elModalOverlay.innerHTML = '';
  }

  private showToast(toast: FeedbackToast): void {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }

    const iconHtml =
      toast.kind === 'badge'
        ? `<img src="assets/sprites/gold_badge.png" alt="Gold Shield Badge" class="toast-icon" />`
        : '';

    this.elToastContainer.innerHTML = `
      <div class="toast toast-${toast.kind}">
        ${iconHtml}
        <div class="toast-copy">
          <div class="toast-title">${escapeHtml(toast.title)}</div>
          <div class="toast-body">${escapeHtml(toast.body)}</div>
        </div>
      </div>
    `;
    this.elToastContainer.classList.remove('hidden');

    const duration = toast.kind === 'badge' ? 5200 : 3400;
    this.toastTimeout = window.setTimeout(() => {
      this.elToastContainer.classList.add('hidden');
    }, duration);
  }
}
