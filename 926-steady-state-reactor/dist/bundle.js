(() => {
  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio.ts
  var ReactorAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "steady_state_reactor_muted",
        defaultSfxMinGapMs: 75
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_control_room.mp3",
        valve: "assets/audio/sfx_valve.wav",
        lever: "assets/audio/sfx_lever.wav",
        steam: "assets/audio/sfx_steam.wav",
        clog: "assets/audio/sfx_clog.wav",
        alarm: "assets/audio/sfx_alarm.wav",
        chime: "assets/audio/sfx_chime.wav",
        surge: "assets/audio/sfx_surge.wav",
        ui: "assets/audio/sfx_ui.wav",
        gameover: "assets/audio/sfx_gameover.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted && !this.mgr.isMuted()) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/renderer.ts
  var PIDRenderer = class {
    canvas;
    ctx;
    bgImg;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    impellerAngle = 0;
    pumpAngle = 0;
    inParticles = [];
    outParticles = [];
    coolParticles = [];
    bubbles = [];
    steamPuffs = [];
    hitboxes = {
      pump: { x: 0, y: 0, r: 0 },
      vent: { x: 0, y: 0, r: 0 }
    };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("2D Canvas context unavailable");
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/bg_blueprint.png";
      for (let i = 0; i < 14; i++) {
        this.inParticles.push({ t: i / 14, speedMult: 0.9 + i % 3 * 0.1, size: 3.5 });
        this.outParticles.push({ t: i / 14, speedMult: 0.9 + i % 3 * 0.1, size: 3.5 });
        this.coolParticles.push({ t: i / 14, speedMult: 1, size: 3.2 });
      }
      for (let i = 0; i < 18; i++) {
        this.bubbles.push({
          x: (Math.random() - 0.5) * 0.72,
          y: Math.random(),
          r: 2 + Math.random() * 3.5,
          speed: 0.18 + Math.random() * 0.35
        });
      }
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(300, rect.width);
      this.height = Math.max(300, rect.height);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    getSchematicRect() {
      const isPortrait = this.width <= 600 && this.height > this.width;
      const topSafe = isPortrait ? 92 : 66;
      if (isPortrait) {
        const bottomDeck = this.height * 0.44;
        return {
          x: 10,
          y: topSafe,
          w: this.width - 20,
          h: Math.max(180, this.height - topSafe - bottomDeck - 10)
        };
      }
      const rightDeck = this.width <= 900 ? 260 : 316;
      return {
        x: 14,
        y: topSafe,
        w: Math.max(240, this.width - rightDeck - 20),
        h: Math.max(220, this.height - topSafe - 16)
      };
    }
    update(dt, state) {
      const speedFactor = state.paused && state.screen === "playing" ? 0.15 : 1;
      const d = dt * speedFactor;
      this.impellerAngle += d * (4.2 + (state.coreTemp - 100) * 0.015);
      const pumpSpeed = state.clogActive ? 0.6 : 2 + state.controls.coolantFlow / 100 * 7.5;
      this.pumpAngle += d * pumpSpeed;
      const inSpd = state.controls.inflow / 260 * 0.52;
      const outSpd = state.controls.outflow / 260 * 0.52;
      const coolSpd = state.controls.coolantFlow / 100 * (1 - state.clogSeverity) * 0.65;
      for (const p of this.inParticles) p.t = (p.t + d * inSpd * p.speedMult) % 1;
      for (const p of this.outParticles) p.t = (p.t + d * outSpd * p.speedMult) % 1;
      for (const p of this.coolParticles) p.t = (p.t + d * Math.max(0.03, coolSpd)) % 1;
      const boilBoost = Math.max(0.5, (state.coreTemp - 95) / 65);
      for (const b of this.bubbles) {
        b.y -= d * b.speed * boilBoost;
        if (b.y < 0.04) {
          b.y = 0.96;
          b.x = (Math.random() - 0.5) * 0.72;
        }
      }
      if (state.controls.ventOpen && this.hitboxes.vent.r > 0) {
        if (Math.random() < 0.75) {
          this.steamPuffs.push({
            x: this.hitboxes.vent.x + (Math.random() - 0.5) * 10,
            y: this.hitboxes.vent.y - 10,
            vx: (Math.random() - 0.5) * 28,
            vy: -45 - Math.random() * 45,
            r: 6 + Math.random() * 8,
            alpha: 0.78
          });
        }
      }
      for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
        const sp = this.steamPuffs[i];
        sp.x += sp.vx * d;
        sp.y += sp.vy * d;
        sp.r += 16 * d;
        sp.alpha -= 0.95 * d;
        if (sp.alpha <= 0) this.steamPuffs.splice(i, 1);
      }
    }
    render(state) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.bgReady) {
        const imgRatio = this.bgImg.width / this.bgImg.height;
        const viewRatio = this.width / this.height;
        let dw = this.width;
        let dh = this.height;
        let dx = 0;
        let dy = 0;
        if (viewRatio > imgRatio) {
          dh = this.width / imgRatio;
          dy = (this.height - dh) / 2;
        } else {
          dw = this.height * imgRatio;
          dx = (this.width - dw) / 2;
        }
        ctx.drawImage(this.bgImg, dx, dy, dw, dh);
        ctx.fillStyle = "rgba(7, 15, 28, 0.38)";
        ctx.fillRect(0, 0, this.width, this.height);
      } else {
        ctx.fillStyle = "#08101c";
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
      ctx.lineWidth = 1;
      const gridStep = 40;
      for (let gx = 0; gx < this.width; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, this.height);
        ctx.stroke();
      }
      for (let gy = 0; gy < this.height; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(this.width, gy);
        ctx.stroke();
      }
      ctx.restore();
      const area = this.getSchematicRect();
      const tutOffset = state.screen === "playing" && state.tutorialActive ? Math.min(92, area.h * 0.22) : 0;
      const usableY = area.y + tutOffset;
      const usableH = Math.max(170, area.h - tutOffset);
      const cx = area.x + area.w * 0.5;
      const cy = usableY + usableH * 0.52;
      const unit = Math.min(area.w / 640, usableH / 420);
      const s = Math.max(0.44, Math.min(1.18, unit));
      const tankW = 176 * s;
      const tankH = 216 * s;
      const tankX = cx - tankW / 2;
      const tankY = cy - tankH / 2 + 8 * s;
      const feedTankX = cx - 238 * s;
      const prodTankX = cx + 238 * s;
      const pipeInY = tankY + 46 * s;
      const pipeOutY = tankY + tankH - 52 * s;
      this.drawPipe(
        [
          { x: feedTankX + 34 * s, y: pipeInY },
          { x: tankX - 8 * s, y: pipeInY }
        ],
        14 * s,
        "#0ea5e9",
        this.inParticles,
        "#7dd3fc"
      );
      const outColor = state.purity >= 98 ? "#34d399" : "#38bdf8";
      this.drawPipe(
        [
          { x: tankX + tankW + 8 * s, y: pipeOutY },
          { x: prodTankX - 34 * s, y: pipeOutY }
        ],
        14 * s,
        outColor,
        this.outParticles,
        state.surgeTimer > 0 ? "#fde047" : "#a7f3d0"
      );
      const pumpX = cx - 156 * s;
      const pumpY = tankY + tankH + 46 * s;
      const coolPipeColor = state.clogActive ? "#ef4444" : "#06b6d4";
      this.drawPipe(
        [
          { x: pumpX, y: pumpY },
          { x: tankX - 24 * s, y: pumpY },
          { x: tankX - 24 * s, y: tankY + tankH - 22 * s },
          { x: tankX - 10 * s, y: tankY + tankH - 22 * s }
        ],
        11 * s,
        coolPipeColor,
        this.coolParticles,
        state.clogActive ? "#fca5a5" : "#67e8f9"
      );
      this.drawPipe(
        [
          { x: tankX + tankW + 10 * s, y: tankY + 28 * s },
          { x: tankX + tankW + 40 * s, y: tankY + 28 * s },
          { x: tankX + tankW + 40 * s, y: tankY - 12 * s }
        ],
        9 * s,
        "#0891b2",
        [],
        "#67e8f9"
      );
      const ventX = cx + 52 * s;
      const ventY = tankY - 36 * s;
      this.drawPipe(
        [
          { x: ventX, y: tankY + 6 * s },
          { x: ventX, y: ventY }
        ],
        10 * s,
        state.controls.ventOpen ? "#fb923c" : "#64748b",
        [],
        "#fed7aa"
      );
      this.drawSideTank(feedTankX, cy + 8 * s, 66 * s, 118 * s, "FEED", "REACTANT A", "#0284c7", 0.78, s);
      this.drawSideTank(
        prodTankX,
        cy + 8 * s,
        66 * s,
        118 * s,
        "PRODUCT",
        `${Math.round(state.yieldKg)} kg`,
        state.purity >= 98 ? "#10b981" : "#38bdf8",
        Math.min(0.92, 0.25 + state.yieldKg % 400 / 450),
        s
      );
      this.drawValveSymbol((feedTankX + 34 * s + tankX) / 2, pipeInY, "FV-101", `${state.controls.inflow} L/m`, "#38bdf8", s);
      this.drawValveSymbol((tankX + tankW + prodTankX - 34 * s) / 2, pipeOutY, "FV-102", `${state.controls.outflow} L/m`, outColor, s);
      this.drawCSTRVessel(tankX, tankY, tankW, tankH, state, s);
      this.hitboxes.pump = { x: pumpX, y: pumpY, r: 28 * s };
      this.drawCoolantPump(pumpX, pumpY, 22 * s, state, s);
      this.hitboxes.vent = { x: ventX, y: ventY, r: 24 * s };
      this.drawVentValve(ventX, ventY, state, s);
      for (const sp of this.steamPuffs) {
        ctx.save();
        ctx.fillStyle = `rgba(226, 238, 248, ${Math.max(0, sp.alpha)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      this.drawLiveSchematicGauges(cx, tankY + tankH + 46 * s, state, s);
    }
    drawPipe(pts, width, color, particles, dotColor) {
      const ctx = this.ctx;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = width + 4;
      ctx.beginPath();
      pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = width - 3;
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (particles.length > 0 && pts.length >= 2) {
        const segs = [];
        let totalLen = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const dx = pts[i + 1].x - pts[i].x;
          const dy = pts[i + 1].y - pts[i].y;
          const len = Math.hypot(dx, dy);
          segs.push({ x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y, len });
          totalLen += len;
        }
        ctx.fillStyle = dotColor;
        for (const p of particles) {
          let dist = p.t * totalLen;
          for (const seg of segs) {
            if (dist <= seg.len) {
              const ratio = seg.len > 0 ? dist / seg.len : 0;
              const px = seg.x1 + (seg.x2 - seg.x1) * ratio;
              const py = seg.y1 + (seg.y2 - seg.y1) * ratio;
              ctx.beginPath();
              ctx.arc(px, py, Math.max(2, width * 0.24), 0, Math.PI * 2);
              ctx.fill();
              break;
            }
            dist -= seg.len;
          }
        }
      }
      ctx.restore();
    }
    drawSideTank(cx, cy, w, h, topLabel, subLabel, fluidColor, fillFrac, s) {
      const ctx = this.ctx;
      const x = cx - w / 2;
      const y = cy - h / 2;
      const r = 10 * s;
      ctx.save();
      ctx.fillStyle = "rgba(13, 25, 44, 0.92)";
      ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
      ctx.lineWidth = 2;
      this.roundRect(x, y, w, h, r);
      ctx.fill();
      ctx.stroke();
      const liqH = (h - 8) * Math.max(0.1, Math.min(0.95, fillFrac));
      ctx.save();
      this.roundRect(x + 3, y + 3, w - 6, h - 6, r - 2);
      ctx.clip();
      ctx.fillStyle = fluidColor;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(x + 3, y + h - 3 - liqH, w - 6, liqH);
      ctx.restore();
      ctx.fillStyle = "#e2eef8";
      ctx.font = `700 ${Math.max(10, Math.round(12 * s))}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(topLabel, cx, y - 8 * s);
      ctx.fillStyle = "#94aec9";
      ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
      ctx.fillText(subLabel, cx, y + h + 15 * s);
      ctx.restore();
    }
    drawValveSymbol(x, y, tag, val, color, s) {
      const ctx = this.ctx;
      const sz = 11 * s;
      ctx.save();
      ctx.fillStyle = "#0b1628";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - sz, y - sz * 0.75);
      ctx.lineTo(x + sz, y + sz * 0.75);
      ctx.lineTo(x + sz, y - sz * 0.75);
      ctx.lineTo(x - sz, y + sz * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e2eef8";
      ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(tag, x, y - sz - 5 * s);
      ctx.fillStyle = color;
      ctx.fillText(val, x, y + sz + 13 * s);
      ctx.restore();
    }
    drawCSTRVessel(x, y, w, h, state, s) {
      const ctx = this.ctx;
      const cx = x + w / 2;
      ctx.save();
      const jPad = 14 * s;
      const jacketColor = state.clogActive ? "rgba(239, 68, 68, 0.32)" : `rgba(6, 182, 212, ${0.14 + state.controls.coolantFlow / 100 * 0.36})`;
      ctx.fillStyle = jacketColor;
      ctx.strokeStyle = state.clogActive ? "#f87171" : "#38bdf8";
      ctx.lineWidth = 2.5;
      this.roundRect(x - jPad, y + 18 * s, w + jPad * 2, h - 18 * s + jPad * 0.7, 22 * s);
      ctx.fill();
      ctx.stroke();
      if (state.surgeTimer > 0) {
        ctx.save();
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 22;
        this.roundRect(x - jPad - 4, y + 14 * s, w + (jPad + 4) * 2, h - 10 * s + jPad * 0.7, 25 * s);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#091424";
      ctx.strokeStyle = state.coreTemp >= 215 ? "#f87171" : "#94aec9";
      ctx.lineWidth = 3;
      this.roundRect(x, y, w, h, 24 * s);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      this.roundRect(x + 3, y + 3, w - 6, h - 6, 21 * s);
      ctx.clip();
      const volFrac = Math.max(0.06, Math.min(0.96, state.volume / 1e4));
      const liqH = (h - 10) * volFrac;
      const liqTop = y + h - 4 - liqH;
      let topCol = "#0ea5e9";
      let botCol = "#0369a1";
      if (state.coreTemp >= 225) {
        topCol = "#ef4444";
        botCol = "#991b1b";
      } else if (state.coreTemp >= 205) {
        topCol = "#f59e0b";
        botCol = "#b45309";
      } else if (state.purity >= 98) {
        topCol = "#34d399";
        botCol = "#047857";
      }
      const grad = ctx.createLinearGradient(0, liqTop, 0, y + h);
      grad.addColorStop(0, topCol);
      grad.addColorStop(1, botCol);
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(x, liqTop, w, liqH + 6);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#e2eef8";
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let px = x; px <= x + w; px += 8) {
        const wy = liqTop + Math.sin(px * 0.06 + this.impellerAngle * 1.4) * 3.2 * s;
        if (px === x) ctx.moveTo(px, wy);
        else ctx.lineTo(px, wy);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      const catGlow = Math.max(0.2, Math.min(1, (state.controls.catalystTemp - 85) / 145));
      const catH = 22 * s;
      ctx.fillStyle = `rgba(251, 146, 60, ${0.25 + catGlow * 0.65})`;
      ctx.fillRect(x + 8, y + h - catH - 4, w - 16, catH);
      ctx.strokeStyle = "#fdba74";
      ctx.lineWidth = 1.5;
      for (let gx = x + 14; gx < x + w - 12; gx += 12 * s) {
        ctx.beginPath();
        ctx.moveTo(gx, y + h - catH - 4);
        ctx.lineTo(gx, y + h - 4);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      for (const b of this.bubbles) {
        const bx = cx + b.x * (w * 0.48);
        const by = liqTop + b.y * Math.max(12, liqH - catH);
        if (by > liqTop + 4) {
          ctx.beginPath();
          ctx.arc(bx, by, b.r * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const impY = y + h * 0.58;
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(cx, y - 10);
      ctx.lineTo(cx, impY + 10 * s);
      ctx.stroke();
      const bladeW = (34 + Math.cos(this.impellerAngle) * 26) * s;
      ctx.fillStyle = "#e2eef8";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.5;
      ctx.fillRect(cx - Math.abs(bladeW), impY - 5 * s, Math.abs(bladeW) * 2, 10 * s);
      ctx.strokeRect(cx - Math.abs(bladeW), impY - 5 * s, Math.abs(bladeW) * 2, 10 * s);
      ctx.restore();
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2;
      this.roundRect(cx - 18 * s, y - 28 * s, 36 * s, 26 * s, 6 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e2eef8";
      ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("M-101", cx, y - 12 * s);
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${Math.max(11, Math.round(13 * s))}px "Chakra Petch", sans-serif`;
      ctx.fillText("CSTR-101 (10,000 L)", cx, y + 20 * s);
      ctx.fillStyle = "rgba(7, 15, 28, 0.78)";
      this.roundRect(cx - 48 * s, y + h - 46 * s, 96 * s, 20 * s, 5 * s);
      ctx.fill();
      ctx.fillStyle = state.volume > 9200 || state.volume < 1800 ? "#f87171" : "#e2eef8";
      ctx.font = `700 ${Math.max(10, Math.round(11 * s))}px "Chakra Petch", sans-serif`;
      ctx.fillText(`LVL: ${Math.round(state.volume).toLocaleString()} L`, cx, y + h - 32 * s);
      ctx.restore();
    }
    drawCoolantPump(x, y, r, state, s) {
      const ctx = this.ctx;
      ctx.save();
      if (state.clogActive) {
        const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);
        ctx.strokeStyle = `rgba(248, 113, 113, ${0.4 + pulse * 0.6})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, r + 8 * s, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = state.clogActive ? "#7f1d1d" : "#0f2942";
      ctx.strokeStyle = state.clogActive ? "#f87171" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.translate(x, y);
      ctx.rotate(this.pumpAngle);
      ctx.strokeStyle = state.clogActive ? "#fca5a5" : "#67e8f9";
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r * 0.68, 0);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = state.clogActive ? "#fca5a5" : "#7dd3fc";
      ctx.fillText(state.clogActive ? "CLOGGED! TAP TO FLUSH" : "COOLANT PUMP", x, y + r + 15 * s);
      ctx.restore();
    }
    drawVentValve(x, y, state, s) {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = state.controls.ventOpen ? "#9a3412" : "#1e293b";
      ctx.strokeStyle = state.controls.ventOpen ? "#fb923c" : "#94aec9";
      ctx.lineWidth = 2;
      this.roundRect(x - 24 * s, y - 13 * s, 48 * s, 26 * s, 6 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${Math.max(9, Math.round(10 * s))}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(state.controls.ventOpen ? "VENTING" : "PRV-1", x, y + 4 * s);
      ctx.restore();
    }
    drawLiveSchematicGauges(cx, y, state, s) {
      const ctx = this.ctx;
      const fontSz = Math.max(9.5, Math.round(10.5 * s));
      ctx.save();
      ctx.font = `700 ${fontSz}px "Chakra Petch", sans-serif`;
      const mb = Math.round(state.massBalanceDelta);
      const mbVal = `${mb >= 0 ? "+" : ""}${mb} L/m (\u03C4 ${state.residenceTime.toFixed(1)}m)`;
      const heat = Math.round(state.heatGenerated);
      const cool = Math.round(state.coolingRemoved);
      const ebVal = `${heat} kW vs ${cool} kW`;
      const labelW = ctx.measureText("HEAT/COOL: ").width;
      const valW = Math.max(ctx.measureText(mbVal).width, ctx.measureText(ebVal).width);
      const padX = 10;
      const panelW = Math.max(195, labelW + valW + padX * 2 + 4);
      const panelH = Math.max(36, 42 * s);
      const x = cx - panelW * 0.32;
      ctx.fillStyle = "rgba(10, 21, 38, 0.9)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.38)";
      ctx.lineWidth = 1.5;
      this.roundRect(x, y - panelH / 2, panelW, panelH, 8 * s);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "left";
      const valX = x + padX + labelW;
      const row1Y = y - panelH * 0.14;
      const row2Y = y + panelH * 0.28;
      const mbColor = Math.abs(mb) <= 15 ? "#34d399" : "#fbbf24";
      ctx.fillStyle = "#94aec9";
      ctx.fillText("MASS BAL:", x + padX, row1Y);
      ctx.fillStyle = mbColor;
      ctx.fillText(mbVal, valX, row1Y);
      const ebColor = heat - cool > 45 ? "#f87171" : "#38bdf8";
      ctx.fillStyle = "#94aec9";
      ctx.fillText("HEAT/COOL:", x + padX, row2Y);
      ctx.fillStyle = ebColor;
      ctx.fillText(ebVal, valX, row2Y);
      ctx.restore();
    }
    roundRect(x, y, w, h, r) {
      const ctx = this.ctx;
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    scale_up: {
      id: "scale_up",
      tag: "Scale-Up Physics",
      title: "Why 10,000 Liters Overheats Faster Than a Beaker",
      body: "In a small glass beaker on a lab desk, heat escapes easily through the walls. When you scale up to a 10,000-liter factory vat, the liquid volume grows much faster than the outside wall area! Because there is less wall surface per liter of chemical, heat gets trapped inside\u2014so engineers wrap the tank in a pressurized Cooling Jacket.",
      realWorld: "This is called the Surface-Area-to-Volume Ratio. Real chemical plants cannot simply build a giant copy of a lab flask\u2014they must design active cooling jackets, baffles, and sensors to prevent meltdowns.",
      shortDef: "Big tanks hold way more heat per unit of wall area than small lab beakers, so they need active cooling jackets."
    },
    mass_balance: {
      id: "mass_balance",
      tag: "Core Principle",
      title: "Mass Balance: What Goes In Must Come Out",
      body: "A Continuous Stirred-Tank Reactor (CSTR) runs non-stop. If Reactant Inflow is higher than Outflow, the tank fills up and risks overflowing. If Outflow is higher than Inflow, the tank drains dry! Keeping Inflow equal to Outflow achieves Steady-State Mass Balance.",
      realWorld: "Chemical engineers write this as: In \u2212 Out = Accumulation. At steady state, accumulation is zero so the factory produces steady, reliable batches 24/7.",
      shortDef: "Matching Reactant Inflow to Product Outflow keeps the 10,000L tank level steady without overflowing or running dry."
    },
    residence_time: {
      id: "residence_time",
      tag: "Reaction Timing",
      title: "Residence Time: Giving Molecules Time to React",
      body: "Residence Time (\u03C4) is the average number of minutes each drop of chemical spends inside the reactor before flowing out. Formula: Volume \xF7 Flow Rate. If chemicals rush through too fast, they leave before turning into 98% pure product!",
      realWorld: "Pharmaceutical and clean-fuel plants carefully tune residence time so every drop reacts completely without wasting energy or factory hours.",
      shortDef: "Average time (Volume \xF7 Outflow) chemicals stay inside the vat to finish reacting into pure product."
    },
    catalyst: {
      id: "catalyst",
      tag: "Reaction Chemistry",
      title: "The Catalyst Bed",
      body: "A catalyst is a special material sitting at the bottom of the reactor that speeds up the chemical reaction without getting used up itself. Warming the Catalyst Bed boosts product purity toward 98%\u2014but faster reactions also release more heat!",
      realWorld: "Catalysts are used in everything from car catalytic converters (cleaning exhaust) to making fertilizer, medicine, and recyclable plastics.",
      shortDef: "A helper surface that speeds up chemical reactions so you can hit 98% purity at safer temperatures."
    },
    exothermic_runaway: {
      id: "exothermic_runaway",
      tag: "Safety Warning",
      title: "Exothermic Thermal Runaway!",
      body: "This reaction is exothermic\u2014it releases heat as chemicals bond. If the core gets too hot (above 210\xB0C), the heat speeds up the reaction, which creates EVEN MORE heat! That runaway feedback loop spikes pressure fast. Crank up Cooling Jacket flow or pull the Vent Lever immediately!",
      realWorld: "Preventing thermal runaway is the #1 safety job of a process engineer. Plants use automated alarms, cooling loops, and pressure relief valves (PRVs) as backup layers of safety.",
      shortDef: "A dangerous chain reaction where heat speeds up the reaction, creating even more heat and pressure."
    },
    coolant_clog: {
      id: "coolant_clog",
      tag: "Emergency Event",
      title: "Coolant Pump Clog & Manual Relief Valves",
      body: "Mineral scale just clogged the Coolant Pump! Cold water can barely reach the cooling jacket, so temperature and pressure are spiking. Pull the VENT LEVER to safely release steam pressure, and hit FLUSH PUMP (or click the flashing red pump on the diagram) to clear the clog!",
      realWorld: "Industrial cooling pipes build up rust and mineral scale over time. Operators monitor pump flow gauges and use manual pressure relief valves (PRVs) and backflush cycles to stay safe.",
      shortDef: "Blocked cooling pipes starve the jacket of cold water. Vent pressure with the PRV lever and flush the pump to recover."
    },
    purity_surge: {
      id: "purity_surge",
      tag: "Mastery Bonus",
      title: "Stabilization Bonus: High-Grade Yield Surge!",
      body: "Awesome engineering! By safely venting pressure, clearing the clog, and bringing the overheating vat back into the green zone, you protected the catalyst bed. The reactor responds with a temporary Purity Bonus and 2\xD7 High-Grade Yield Surge!",
      realWorld: "Smoothly recovering from an upset without triggering an emergency shutdown saves factories hours of downtime and prevents wasted off-spec chemical batches.",
      shortDef: "Recovering safely from an overheating crisis earns a temporary purity boost and double Grade-A yield."
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: "step_mass_balance",
      title: "1. Balance Inflow & Outflow",
      body: "Welcome to the 10,000L CSTR! Right now Inflow is higher than Outflow, so the tank is filling up. Drag Outflow to match Inflow (within \xB115 L/min) for Steady Mass Balance.",
      goalText: "Goal: Match Outflow close to Inflow (\xB115 L/min)",
      highlightControl: "outflow",
      checkComplete: (s) => Math.abs(s.controls.inflow - s.controls.outflow) <= 15
    },
    {
      id: "step_catalyst",
      title: "2. Warm Up the Catalyst Bed",
      body: "Now let\u2019s boost product purity toward our 98% target! Raise Catalyst Temp to at least 175\xB0C so reactants convert quickly inside the stirred vat.",
      goalText: "Goal: Set Catalyst Temp to 175\xB0C or higher",
      highlightControl: "catalyst",
      checkComplete: (s) => s.controls.catalystTemp >= 175
    },
    {
      id: "step_cooling",
      title: "3. Open the Cooling Jacket",
      body: "Because this 10,000L factory vat traps far more heat than a tabletop beaker, the exothermic reaction is heating up! Raise Cooling Jacket flow to at least 65% to hold a safe green temperature.",
      goalText: "Goal: Raise Cooling Jacket to 65% or higher",
      highlightControl: "coolant",
      checkComplete: (s) => s.controls.coolantFlow >= 65
    },
    {
      id: "step_purity",
      title: "4. Hit 98% Product Purity!",
      body: "Watch the Purity gauge at the top! Keep tank volume steady (around 6,000\u20138,000 L), Residence Time near 22\u201332 min, and core temp in the green zone until Purity reaches 98.0%.",
      goalText: "Goal: Reach 98.0% Purity safely (Core Temp < 210\xB0C)",
      highlightControl: "inflow",
      checkComplete: (s) => s.purity >= 98 && s.coreTemp < 210
    },
    {
      id: "step_emergency",
      title: "5. Test the Manual Vent Lever",
      body: "Last safety check before live operations: if a coolant pump ever clogs, pull the VENT LEVER to release steam pressure safely, then press FLUSH PUMP. Pull and release the Vent Lever once to begin your shift!",
      goalText: "Goal: Click/Tap PULL VENT LEVER once to test it",
      highlightControl: "vent",
      checkComplete: (s) => s.controls.ventOpen
    }
  ];

  // src/simulation.ts
  function createInitialControls(tutorial) {
    if (tutorial) {
      return {
        inflow: 250,
        outflow: 180,
        // Intentional mismatch for Step 1 (Mass Balance)
        catalystTemp: 135,
        coolantFlow: 40,
        ventOpen: false,
        flushingPump: false
      };
    }
    return {
      inflow: 240,
      outflow: 240,
      catalystTemp: 165,
      coolantFlow: 58,
      ventOpen: false,
      flushingPump: false
    };
  }
  function createInitialState(highScore = 0, tutorial = true) {
    const controls = createInitialControls(tutorial);
    return {
      screen: "title",
      paused: false,
      tutorialActive: tutorial,
      tutorialStep: 0,
      volume: 6500,
      coreTemp: 132,
      pressure: 2.6,
      purity: 88.5,
      residenceTime: 6500 / controls.outflow,
      massBalanceDelta: controls.inflow - controls.outflow,
      heatGenerated: 190,
      coolingRemoved: 185,
      integrity: 100,
      clogActive: false,
      clogSeverity: 0,
      clogFlushProgress: 0,
      nextClogTimer: 22,
      wasOverheating: false,
      surgeTimer: 0,
      score: 0,
      highScore,
      yieldKg: 0,
      steadyStateSeconds: 0,
      totalSeconds: 0,
      clogsStabilized: 0,
      shiftStage: 1,
      shutdownCause: "",
      shutdownTip: "",
      controls
    };
  }
  var ReactorSimulation = class {
    state;
    cb;
    seenConcepts = /* @__PURE__ */ new Set();
    purityChimeReady = true;
    alarmCooldown = 0;
    stepDoneDelay = 0;
    scaleUpTimer = 0;
    constructor(cb, highScore = 0) {
      this.cb = cb;
      this.state = createInitialState(highScore, true);
    }
    setSeenConcepts(list) {
      this.seenConcepts = new Set(list);
    }
    getSeenConcepts() {
      return Array.from(this.seenConcepts);
    }
    reset(withTutorial, highScore) {
      this.state = createInitialState(highScore, withTutorial);
      this.state.screen = "playing";
      this.purityChimeReady = true;
      this.alarmCooldown = 0;
      this.stepDoneDelay = 0;
      this.scaleUpTimer = 0;
    }
    triggerConceptOnce(id) {
      if (this.seenConcepts.has(id)) return;
      if (this.state.screen !== "playing") return;
      this.seenConcepts.add(id);
      this.cb.onConceptTrigger(id);
    }
    triggerClogNow() {
      const s = this.state;
      if (s.clogActive || s.screen !== "playing") return;
      s.clogActive = true;
      s.clogSeverity = s.shiftStage === 1 ? 0.76 : s.shiftStage === 2 ? 0.84 : 0.9;
      s.clogFlushProgress = 0;
      this.cb.onClogStart();
      this.triggerConceptOnce("coolant_clog");
    }
    pulseFlushPump(amount = 0.42) {
      const s = this.state;
      if (!s.clogActive) return;
      s.clogFlushProgress = Math.min(1, s.clogFlushProgress + amount);
      if (s.clogFlushProgress >= 1) {
        this.finishClogClear();
      }
    }
    finishClogClear() {
      const s = this.state;
      s.clogActive = false;
      s.clogSeverity = 0;
      s.clogFlushProgress = 0;
      s.controls.flushingPump = false;
      s.nextClogTimer = Math.max(24, 38 - s.shiftStage * 4);
      this.cb.onClogCleared();
    }
    skipTutorial() {
      const s = this.state;
      if (!s.tutorialActive) return;
      s.tutorialActive = false;
      s.tutorialStep = TUTORIAL_STEPS.length;
      s.controls.ventOpen = false;
      s.nextClogTimer = 18;
      this.cb.onTutorialAdvance(s.tutorialStep, true);
    }
    advanceTutorialManual() {
      const s = this.state;
      if (!s.tutorialActive) return;
      s.tutorialStep += 1;
      this.stepDoneDelay = 0;
      if (s.tutorialStep >= TUTORIAL_STEPS.length) {
        s.tutorialActive = false;
        s.controls.ventOpen = false;
        s.nextClogTimer = 16;
        this.cb.onTutorialAdvance(s.tutorialStep, true);
      } else {
        this.cb.onTutorialAdvance(s.tutorialStep, false);
      }
    }
    step(dt) {
      const s = this.state;
      if (dt <= 0) return;
      if (s.screen === "title") {
        s.totalSeconds += dt;
        s.coreTemp = 178 + Math.sin(s.totalSeconds * 0.7) * 3.5;
        s.pressure = 4.6 + Math.sin(s.totalSeconds * 0.9) * 0.25;
        s.purity = 98.4 + Math.sin(s.totalSeconds * 0.5) * 0.3;
        s.volume = 6800 + Math.sin(s.totalSeconds * 0.4) * 180;
        s.residenceTime = s.volume / 240;
        s.heatGenerated = 345 + Math.sin(s.totalSeconds * 0.7) * 12;
        s.coolingRemoved = 345 - Math.sin(s.totalSeconds * 0.7) * 10;
        return;
      }
      if (s.screen !== "playing" || s.paused) return;
      const c = s.controls;
      s.totalSeconds += dt;
      if (!s.tutorialActive) {
        if (s.steadyStateSeconds >= 55) s.shiftStage = 3;
        else if (s.steadyStateSeconds >= 25) s.shiftStage = 2;
        else s.shiftStage = 1;
      }
      s.massBalanceDelta = c.inflow - c.outflow;
      const levelRate = s.massBalanceDelta * 2.2;
      s.volume = Math.max(400, Math.min(1e4, s.volume + levelRate * dt));
      const effectiveOutflow = Math.max(40, c.outflow);
      s.residenceTime = s.volume / effectiveOutflow;
      if (!s.tutorialActive) {
        this.scaleUpTimer += dt;
        if (this.scaleUpTimer > 6 && !this.seenConcepts.has("scale_up")) {
          this.triggerConceptOnce("scale_up");
        }
        if ((s.volume > 8800 || s.volume < 3400) && Math.abs(s.massBalanceDelta) > 35) {
          this.triggerConceptOnce("mass_balance");
        }
        if (s.residenceTime < 15 && s.purity < 96.5) {
          this.triggerConceptOnce("residence_time");
        }
      }
      const tEff = 0.55 * s.coreTemp + 0.45 * c.catalystTemp;
      const k = 0.225 * Math.exp((tEff - 120) / 25);
      const kTau = k * s.residenceTime;
      let targetPurity = kTau / (1 + kTau) * 100;
      if (s.coreTemp > 218) {
        targetPurity -= (s.coreTemp - 218) * 0.14;
      }
      if (c.ventOpen) {
        targetPurity -= 1.4;
      }
      if (s.volume < 2200 || s.volume > 9400) {
        targetPurity -= 3.5;
      }
      if (s.surgeTimer > 0) {
        s.surgeTimer = Math.max(0, s.surgeTimer - dt);
        targetPurity += 1.8;
      }
      targetPurity = Math.max(40, Math.min(99.9, targetPurity));
      s.purity += (targetPurity - s.purity) * Math.min(1, dt * 1.6);
      const conversionFrac = Math.min(0.995, Math.max(0.2, s.purity / 100));
      const shiftHeatMult = s.shiftStage === 1 ? 1 : s.shiftStage === 2 ? 1.06 : 1.12;
      const exoFeedback = Math.exp((s.coreTemp - 175) / 50);
      s.heatGenerated = (120 + c.inflow / 240 * 185 * conversionFrac * exoFeedback + Math.max(0, c.catalystTemp - 80) * 1.45) * shiftHeatMult;
      const effectiveCoolant = c.coolantFlow / 100 * (1 - s.clogSeverity);
      const saVolFactor = 1.08 - s.volume / 1e4 * 0.16;
      const jacketCooling = 30 + effectiveCoolant * 3.85 * Math.max(12, s.coreTemp - 25) * saVolFactor;
      const ventCooling = c.ventOpen ? 290 : 0;
      s.coolingRemoved = jacketCooling + ventCooling;
      const netKw = s.heatGenerated - s.coolingRemoved;
      const tempRate = netKw * 0.048;
      s.coreTemp = Math.max(55, s.coreTemp + tempRate * dt);
      if (s.tutorialActive && s.coreTemp > 228) {
        s.coreTemp = 228;
      }
      const targetPressure = 1.4 + Math.max(0, s.coreTemp - 95) * 0.044 + (s.volume > 9e3 ? (s.volume - 9e3) * 2e-3 : 0);
      if (c.ventOpen) {
        s.pressure = Math.max(1.2, s.pressure - 2.1 * dt);
      } else {
        const pRate = targetPressure > s.pressure ? 1.35 : 0.75;
        s.pressure += (targetPressure - s.pressure) * Math.min(1, dt * pRate);
      }
      if (s.tutorialActive && s.pressure > 8.6) {
        s.pressure = 8.6;
      }
      if (!s.tutorialActive) {
        if (!s.clogActive) {
          s.nextClogTimer -= dt;
          if (s.nextClogTimer <= 0) {
            this.triggerClogNow();
          }
        } else if (c.flushingPump) {
          s.clogFlushProgress = Math.min(1, s.clogFlushProgress + dt * 0.65);
          if (s.clogFlushProgress >= 1) {
            this.finishClogClear();
          }
        }
      }
      if (s.coreTemp >= 210 || s.pressure >= 7.6) {
        if (!s.tutorialActive) {
          s.wasOverheating = true;
          this.triggerConceptOnce("exothermic_runaway");
        }
      }
      if (s.wasOverheating && !s.clogActive && s.coreTemp <= 198 && s.pressure <= 6.8) {
        s.wasOverheating = false;
        s.clogsStabilized += 1;
        s.surgeTimer = 14;
        s.score += 250;
        this.cb.onSurgeTriggered();
        this.triggerConceptOnce("purity_surge");
      }
      const dangerTemp = s.coreTemp > 225;
      const dangerPress = s.pressure > 8.8;
      const dangerLevel = s.volume > 9700 || s.volume < 1100;
      if (dangerTemp || dangerPress || dangerLevel || s.clogActive) {
        this.alarmCooldown -= dt;
        if (this.alarmCooldown <= 0) {
          this.alarmCooldown = dangerTemp || dangerPress ? 0.9 : 1.8;
          this.cb.onAlarmTick();
        }
      }
      if (!s.tutorialActive) {
        if (dangerTemp) s.integrity -= (s.coreTemp - 225) * 0.16 * dt;
        if (dangerPress) s.integrity -= (s.pressure - 8.8) * 3.8 * dt;
        if (dangerLevel) s.integrity -= 6.5 * dt;
        if (!dangerTemp && !dangerPress && !dangerLevel && s.integrity < 100) {
          s.integrity = Math.min(100, s.integrity + 2.2 * dt);
        }
        s.integrity = Math.max(0, s.integrity);
      }
      const isSteadyPure = s.purity >= 98 && s.coreTemp < 215 && s.pressure < 8.5 && s.volume >= 1800 && s.volume <= 9500;
      if (isSteadyPure) {
        if (this.purityChimeReady) {
          this.purityChimeReady = false;
          this.cb.onPurityTargetHit();
        }
        if (!s.tutorialActive) {
          s.steadyStateSeconds += dt;
          const surgeMult = s.surgeTimer > 0 ? 2 : 1;
          const kgRate = c.outflow / 60 * 1.25 * surgeMult;
          s.yieldKg += kgRate * dt;
          s.score += Math.round(kgRate * 14 * dt + (s.purity - 97.5) * 8 * dt);
          if (s.score > s.highScore) {
            s.highScore = s.score;
          }
        }
      } else if (s.purity < 97.2) {
        this.purityChimeReady = true;
      }
      if (s.tutorialActive && s.tutorialStep < TUTORIAL_STEPS.length) {
        const stepDef = TUTORIAL_STEPS[s.tutorialStep];
        if (stepDef.checkComplete(s)) {
          this.stepDoneDelay += dt;
          if (this.stepDoneDelay >= 0.9) {
            this.stepDoneDelay = 0;
            s.tutorialStep += 1;
            if (s.tutorialStep >= TUTORIAL_STEPS.length) {
              s.tutorialActive = false;
              s.controls.ventOpen = false;
              s.nextClogTimer = 18;
              this.cb.onTutorialAdvance(s.tutorialStep, true);
            } else {
              this.cb.onTutorialAdvance(s.tutorialStep, false);
            }
          }
        } else {
          this.stepDoneDelay = 0;
        }
      }
      if (!s.tutorialActive) {
        if (s.coreTemp >= 285) {
          this.triggerGameOver(
            "Exothermic Thermal Runaway (>285\xB0C)",
            "Heat generated by the reaction outpaced the cooling jacket. Next time, increase Cooling Jacket flow early, pull the Vent Lever during clogs, or dial back Catalyst Temp."
          );
        } else if (s.pressure >= 12) {
          this.triggerGameOver(
            "Overpressure Vessel Rupture (>12 bar)",
            "Internal vapor pressure exceeded the safety limit. Pull the Manual Vent Lever (PRV) whenever pressure rises past 8 bar to release steam safely!"
          );
        } else if (s.integrity <= 0) {
          this.triggerGameOver(
            "Reactor Vessel Integrity Compromised",
            "Sustained overheating, overpressure, or extreme tank levels damaged the reactor. Keep tank level between 2,000\u20139,000 L and temperature in the green zone."
          );
        }
      }
    }
    triggerGameOver(cause, tip) {
      const s = this.state;
      s.screen = "gameover";
      s.shutdownCause = cause;
      s.shutdownTip = tip;
      if (s.score > s.highScore) s.highScore = s.score;
      this.cb.onGameOver(s);
    }
  };

  // src/ui.ts
  function el(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing DOM element #${id}`);
    return node;
  }
  var ReactorUI = class {
    actions;
    hudPurity = el("hud-purity");
    hudPurityBar = el("hud-purity-bar");
    hudTemp = el("hud-temp");
    hudPressure = el("hud-pressure");
    hudYield = el("hud-yield");
    hudScore = el("hud-score");
    shiftBadge = el("shift-badge");
    sliderInflow = el("slider-inflow");
    sliderOutflow = el("slider-outflow");
    sliderCatalyst = el("slider-catalyst");
    sliderCoolant = el("slider-coolant");
    valInflow = el("val-inflow");
    valOutflow = el("val-outflow");
    valCatalyst = el("val-catalyst");
    valCoolant = el("val-coolant");
    subResidence = el("sub-residence");
    rowInflow = el("ctrl-row-inflow");
    rowOutflow = el("ctrl-row-outflow");
    rowCatalyst = el("ctrl-row-catalyst");
    rowCoolant = el("ctrl-row-coolant");
    btnVent = el("btn-vent");
    ventLabel = el("vent-label");
    btnFlush = el("btn-flush");
    flushLabel = el("flush-label");
    btnMute = el("btn-mute");
    btnPause = el("btn-pause");
    btnGuide = el("btn-guide");
    titleOverlay = el("title-overlay");
    titleHighScore = el("title-highscore");
    tutBanner = el("tutorial-banner");
    tutStepBadge = el("tut-step-badge");
    tutTitle = el("tut-title");
    tutBody = el("tut-body");
    tutGoal = el("tut-goal");
    btnTutNext = el("btn-tut-next");
    statusBanner = el("status-banner");
    conceptModal = el("concept-modal");
    conceptTag = el("concept-tag");
    conceptTitle = el("concept-title");
    conceptBody = el("concept-body");
    conceptRealWorld = el("concept-realworld");
    guideModal = el("guide-modal");
    glossaryList = el("glossary-list");
    gameoverModal = el("gameover-modal");
    gameoverTitle = el("gameover-title");
    gameoverReason = el("gameover-reason");
    gameoverTip = el("gameover-tip");
    debriefScore = el("debrief-score");
    debriefBest = el("debrief-best");
    debriefYield = el("debrief-yield");
    debriefClogs = el("debrief-clogs");
    constructor(actions) {
      this.actions = actions;
      this.bindEvents();
      this.populateGlossary();
    }
    bindEvents() {
      el("btn-start-tutorial").addEventListener("click", () => this.actions.onStartShift(true));
      el("btn-start-free").addEventListener("click", () => this.actions.onStartShift(false));
      this.sliderInflow.addEventListener("input", () => {
        this.actions.onControlChange({ inflow: Number(this.sliderInflow.value) });
      });
      this.sliderOutflow.addEventListener("input", () => {
        this.actions.onControlChange({ outflow: Number(this.sliderOutflow.value) });
      });
      this.sliderCatalyst.addEventListener("input", () => {
        this.actions.onControlChange({ catalystTemp: Number(this.sliderCatalyst.value) });
      });
      this.sliderCoolant.addEventListener("input", () => {
        this.actions.onControlChange({ coolantFlow: Number(this.sliderCoolant.value) });
      });
      this.btnVent.addEventListener("click", () => this.actions.onToggleVent());
      this.btnFlush.addEventListener("click", () => this.actions.onFlushPump());
      this.btnMute.addEventListener("click", () => this.actions.onToggleMute());
      this.btnPause.addEventListener("click", () => this.actions.onTogglePause());
      this.btnGuide.addEventListener("click", () => this.actions.onOpenGuide());
      el("btn-tut-skip").addEventListener("click", () => this.actions.onTutorialSkip());
      this.btnTutNext.addEventListener("click", () => this.actions.onTutorialNext());
      el("btn-concept-ok").addEventListener("click", () => this.actions.onConceptDismiss());
      el("btn-guide-close").addEventListener("click", () => this.actions.onCloseGuide());
      el("btn-gameover-restart").addEventListener("click", () => this.actions.onStartShift(false));
      el("btn-gameover-tutorial").addEventListener("click", () => this.actions.onStartShift(true));
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      Object.keys(CONCEPTS).forEach((id) => {
        const c = CONCEPTS[id];
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `<h4>${c.title}</h4><p>${c.shortDef}</p>`;
        this.glossaryList.appendChild(item);
      });
    }
    syncSlidersFromState(controls) {
      this.sliderInflow.value = String(Math.round(controls.inflow));
      this.sliderOutflow.value = String(Math.round(controls.outflow));
      this.sliderCatalyst.value = String(Math.round(controls.catalystTemp));
      this.sliderCoolant.value = String(Math.round(controls.coolantFlow));
    }
    showConcept(id) {
      const c = CONCEPTS[id];
      this.conceptTag.textContent = c.tag;
      this.conceptTitle.textContent = c.title;
      this.conceptBody.textContent = c.body;
      this.conceptRealWorld.textContent = c.realWorld;
      this.conceptModal.classList.add("visible");
    }
    hideConcept() {
      this.conceptModal.classList.remove("visible");
    }
    setGuideVisible(visible) {
      this.guideModal.classList.toggle("visible", visible);
    }
    updateMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
      this.btnMute.classList.toggle("active", !muted);
    }
    render(state) {
      const hudLayer = document.getElementById("hud-layer");
      if (hudLayer) hudLayer.classList.toggle("hud-hidden", state.screen === "title");
      this.titleOverlay.classList.toggle("visible", state.screen === "title");
      this.titleHighScore.textContent = `Best Score: ${state.highScore.toLocaleString()}`;
      const isGameOver = state.screen === "gameover";
      this.gameoverModal.classList.toggle("visible", isGameOver);
      if (isGameOver) {
        this.gameoverTitle.textContent = state.shutdownCause || "Emergency SCRAM Shutdown";
        this.gameoverReason.textContent = `Reactor shut down at ${Math.round(state.coreTemp)}\xB0C and ${state.pressure.toFixed(1)} bar to protect the facility.`;
        this.gameoverTip.textContent = state.shutdownTip;
        this.debriefScore.textContent = state.score.toLocaleString();
        this.debriefBest.textContent = state.highScore.toLocaleString();
        this.debriefYield.textContent = `${Math.round(state.yieldKg)} kg`;
        this.debriefClogs.textContent = String(state.clogsStabilized);
      }
      this.hudPurity.textContent = `${state.purity.toFixed(1)}%`;
      this.hudPurity.className = `stat-value ${state.purity >= 98 ? "good" : state.purity >= 94 ? "warn" : ""}`;
      this.hudPurityBar.style.width = `${Math.min(100, Math.max(0, state.purity))}%`;
      this.hudTemp.textContent = `${Math.round(state.coreTemp)}\xB0C`;
      this.hudTemp.className = `stat-value ${state.coreTemp >= 225 ? "danger" : state.coreTemp >= 205 ? "warn" : "good"}`;
      this.hudPressure.textContent = `${state.pressure.toFixed(1)} bar`;
      this.hudPressure.className = `stat-value ${state.pressure >= 8.8 ? "danger" : state.pressure >= 7.2 ? "warn" : ""}`;
      this.hudYield.textContent = `${Math.round(state.yieldKg)} kg`;
      this.hudScore.textContent = state.score.toLocaleString();
      this.shiftBadge.textContent = state.tutorialActive ? "TUTORIAL" : `SHIFT ${state.shiftStage}`;
      this.btnPause.textContent = state.paused ? "Resume" : "Pause";
      this.valInflow.textContent = `${Math.round(state.controls.inflow)} L/min`;
      this.valOutflow.textContent = `${Math.round(state.controls.outflow)} L/min`;
      this.valCatalyst.textContent = `${Math.round(state.controls.catalystTemp)} \xB0C`;
      this.valCoolant.textContent = `${Math.round(state.controls.coolantFlow)}%`;
      this.subResidence.textContent = `Residence Time: ${state.residenceTime.toFixed(1)} min`;
      this.btnVent.classList.toggle("vent-active", state.controls.ventOpen);
      this.ventLabel.textContent = state.controls.ventOpen ? "CLOSE VENT" : "PULL VENT LEVER";
      this.btnFlush.classList.toggle("urgent", state.clogActive);
      if (state.clogActive) {
        const pct = Math.round(state.clogFlushProgress * 100);
        this.flushLabel.textContent = pct > 0 ? `FLUSHING ${pct}%` : "FLUSH CLOG NOW!";
      } else {
        this.flushLabel.textContent = "PUMP CLEAR";
      }
      const showTut = state.screen === "playing" && state.tutorialActive && state.tutorialStep < TUTORIAL_STEPS.length;
      this.tutBanner.classList.toggle("visible", showTut);
      this.rowInflow.classList.remove("highlight");
      this.rowOutflow.classList.remove("highlight");
      this.rowCatalyst.classList.remove("highlight");
      this.rowCoolant.classList.remove("highlight");
      if (showTut) {
        const step = TUTORIAL_STEPS[state.tutorialStep];
        this.tutStepBadge.textContent = `STEP ${state.tutorialStep + 1} / ${TUTORIAL_STEPS.length}`;
        this.tutTitle.textContent = step.title;
        this.tutBody.textContent = step.body;
        const done = step.checkComplete(state);
        this.tutGoal.textContent = done ? `\u2713 Completed! Advancing...` : step.goalText;
        this.tutGoal.classList.toggle("done", done);
        if (step.highlightControl === "inflow") this.rowInflow.classList.add("highlight");
        if (step.highlightControl === "outflow") this.rowOutflow.classList.add("highlight");
        if (step.highlightControl === "catalyst") this.rowCatalyst.classList.add("highlight");
        if (step.highlightControl === "coolant") this.rowCoolant.classList.add("highlight");
      }
      if (state.screen === "playing" && state.clogActive) {
        this.statusBanner.textContent = "\u26A0 COOLANT PUMP CLOGGED \u2014 PULL VENT LEVER & FLUSH PUMP!";
        this.statusBanner.className = "visible alert";
      } else if (state.screen === "playing" && state.coreTemp >= 220) {
        this.statusBanner.textContent = "\u26A0 EXOTHERMIC OVERHEAT \u2014 BOOST COOLING OR VENT STEAM!";
        this.statusBanner.className = "visible alert";
      } else if (state.screen === "playing" && state.surgeTimer > 0) {
        this.statusBanner.textContent = `\u2605 STABILIZATION SURGE! +1.8% PURITY & 2\xD7 GRADE-A YIELD (${Math.ceil(state.surgeTimer)}s)`;
        this.statusBanner.className = "visible surge";
      } else {
        this.statusBanner.className = "";
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "steady_state_reactor_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestYieldKg: 0,
    seenConcepts: [],
    completedTutorial: false
  };
  async function boot() {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600))
      ]);
    } catch {
    }
    const canvas = document.getElementById("pid-canvas");
    const renderer = new PIDRenderer(canvas);
    renderer.resize();
    const audio = new ReactorAudio();
    void audio.init();
    let saved = DEFAULT_SAVE;
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      saved = {
        ...DEFAULT_SAVE,
        ...raw,
        highScore: Number.isFinite(raw?.highScore) ? Number(raw.highScore) : 0,
        bestYieldKg: Number.isFinite(raw?.bestYieldKg) ? Number(raw.bestYieldKg) : 0,
        seenConcepts: Array.isArray(raw?.seenConcepts) ? raw.seenConcepts : [],
        completedTutorial: Boolean(raw?.completedTutorial)
      };
    } catch {
      saved = { ...DEFAULT_SAVE };
    }
    let conceptOpen = false;
    let guideOpen = false;
    const sim = new ReactorSimulation(
      {
        onConceptTrigger: (id) => {
          conceptOpen = true;
          sim.state.paused = true;
          ui.showConcept(id);
          audio.play("ui");
        },
        onClogStart: () => {
          audio.play("clog");
          navigator.vibrate?.([40, 30, 40]);
        },
        onClogCleared: () => {
          audio.play("chime");
          navigator.vibrate?.(20);
        },
        onPurityTargetHit: () => {
          audio.play("chime", { volume: 0.5 });
        },
        onSurgeTriggered: () => {
          audio.play("surge");
          navigator.vibrate?.([20, 20, 35]);
        },
        onAlarmTick: () => {
          audio.play("alarm", { volume: 0.42, minGapMs: 750 });
        },
        onGameOver: (st) => {
          audio.play("gameover");
          persistSave(st.highScore, st.yieldKg, sim.getSeenConcepts(), !st.tutorialActive);
        },
        onTutorialAdvance: (_step, completedAll) => {
          audio.play(completedAll ? "surge" : "chime");
          if (completedAll) {
            persistSave(sim.state.highScore, sim.state.yieldKg, sim.getSeenConcepts(), true);
          }
        }
      },
      saved.highScore
    );
    sim.setSeenConcepts(saved.seenConcepts);
    function persistSave(highScore, yieldKg, seenConcepts, completedTutorial) {
      saved = {
        schemaVersion: 1,
        highScore: Math.max(saved.highScore, Math.round(highScore)),
        bestYieldKg: Math.max(saved.bestYieldKg, Math.round(yieldKg)),
        seenConcepts,
        completedTutorial: saved.completedTutorial || completedTutorial
      };
      void saveState(SAVE_KEY, saved);
    }
    registerAutoSave(
      () => ({
        [SAVE_KEY]: {
          ...saved,
          highScore: Math.max(saved.highScore, Math.round(sim.state.highScore)),
          bestYieldKg: Math.max(saved.bestYieldKg, Math.round(sim.state.yieldKg)),
          seenConcepts: sim.getSeenConcepts()
        }
      }),
      { intervalMs: 12e3 }
    );
    const ui = new ReactorUI({
      onStartShift: (withTutorial) => {
        audio.unlockAndStartBgm();
        audio.play("ui");
        conceptOpen = false;
        guideOpen = false;
        ui.hideConcept();
        ui.setGuideVisible(false);
        sim.reset(withTutorial, saved.highScore);
        ui.syncSlidersFromState(sim.state.controls);
        ui.render(sim.state);
      },
      onControlChange: (partial) => {
        audio.unlockAndStartBgm();
        Object.assign(sim.state.controls, partial);
        audio.play("valve", { volume: 0.35, jitter: 0.08, minGapMs: 85 });
      },
      onToggleVent: () => {
        audio.unlockAndStartBgm();
        sim.state.controls.ventOpen = !sim.state.controls.ventOpen;
        audio.play("lever");
        if (sim.state.controls.ventOpen) {
          audio.play("steam", { volume: 0.6 });
        }
        navigator.vibrate?.(18);
      },
      onFlushPump: () => {
        audio.unlockAndStartBgm();
        if (sim.state.clogActive) {
          audio.play("lever");
          sim.pulseFlushPump(0.45);
          navigator.vibrate?.(15);
        } else {
          audio.play("ui", { volume: 0.35 });
        }
      },
      onToggleMute: () => {
        const muted = audio.toggleMute();
        ui.updateMuteLabel(muted);
      },
      onTogglePause: () => {
        if (sim.state.screen !== "playing" || conceptOpen || guideOpen) return;
        sim.state.paused = !sim.state.paused;
        audio.play("ui");
      },
      onTutorialSkip: () => {
        audio.play("ui");
        sim.skipTutorial();
      },
      onTutorialNext: () => {
        audio.play("ui");
        sim.advanceTutorialManual();
      },
      onConceptDismiss: () => {
        audio.play("ui");
        conceptOpen = false;
        ui.hideConcept();
        if (!guideOpen) sim.state.paused = false;
      },
      onOpenGuide: () => {
        audio.unlockAndStartBgm();
        audio.play("ui");
        guideOpen = true;
        if (sim.state.screen === "playing") sim.state.paused = true;
        ui.setGuideVisible(true);
      },
      onCloseGuide: () => {
        audio.play("ui");
        guideOpen = false;
        ui.setGuideVisible(false);
        if (sim.state.screen === "playing" && !conceptOpen) {
          sim.state.paused = false;
        }
      }
    });
    ui.updateMuteLabel(audio.isMuted());
    ui.syncSlidersFromState(sim.state.controls);
    canvas.addEventListener("pointerdown", (e) => {
      if (sim.state.screen !== "playing") return;
      audio.unlockAndStartBgm();
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const pump = renderer.hitboxes.pump;
      if (Math.hypot(px - pump.x, py - pump.y) <= Math.max(36, pump.r + 12)) {
        if (sim.state.clogActive) {
          audio.play("lever");
          sim.pulseFlushPump(0.45);
          navigator.vibrate?.(18);
        }
        return;
      }
      const vent = renderer.hitboxes.vent;
      if (Math.hypot(px - vent.x, py - vent.y) <= Math.max(34, vent.r + 10)) {
        sim.state.controls.ventOpen = !sim.state.controls.ventOpen;
        audio.play("lever");
        if (sim.state.controls.ventOpen) audio.play("steam", { volume: 0.6 });
        navigator.vibrate?.(15);
      }
    });
    window.addEventListener("keydown", (e) => {
      if (sim.state.screen === "title") {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          audio.unlockAndStartBgm();
          audio.play("ui");
          sim.reset(true, saved.highScore);
          ui.syncSlidersFromState(sim.state.controls);
          ui.render(sim.state);
        }
        return;
      }
      if (sim.state.screen !== "playing") return;
      if (e.code === "KeyV") {
        sim.state.controls.ventOpen = !sim.state.controls.ventOpen;
        audio.play("lever");
        if (sim.state.controls.ventOpen) audio.play("steam", { volume: 0.6 });
      } else if (e.code === "KeyF") {
        if (sim.state.clogActive) {
          audio.play("lever");
          sim.pulseFlushPump(0.45);
        }
      } else if (e.code === "KeyM") {
        const muted = audio.toggleMute();
        ui.updateMuteLabel(muted);
      } else if (e.code === "Space" && !conceptOpen && !guideOpen) {
        e.preventDefault();
        sim.state.paused = !sim.state.paused;
      }
    });
    window.addEventListener("resize", () => renderer.resize());
    let prevGpA = false;
    let prevGpB = false;
    function pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const gp = pads[0];
      if (!gp || sim.state.screen !== "playing") return;
      const btnA = Boolean(gp.buttons[0]?.pressed);
      const btnB = Boolean(gp.buttons[1]?.pressed);
      if (btnA && !prevGpA) {
        sim.state.controls.ventOpen = !sim.state.controls.ventOpen;
        audio.play("lever");
      }
      if (btnB && !prevGpB && sim.state.clogActive) {
        sim.pulseFlushPump(0.45);
        audio.play("lever");
      }
      prevGpA = btnA;
      prevGpB = btnB;
    }
    const gameHandle = {
      get state() {
        const s = sim.state;
        return {
          screen: s.screen,
          score: Math.round(s.score),
          lives: Math.ceil(s.integrity / 34),
          player: {
            purity: Number(s.purity.toFixed(2)),
            coreTemp: Number(s.coreTemp.toFixed(1)),
            pressure: Number(s.pressure.toFixed(2)),
            volume: Math.round(s.volume),
            clogActive: s.clogActive,
            surgeTimer: Number(s.surgeTimer.toFixed(1)),
            tutorialActive: s.tutorialActive,
            tutorialStep: s.tutorialStep
          }
        };
      },
      sim(seconds) {
        const stepDt = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / stepDt));
        for (let i = 0; i < steps; i++) {
          sim.step(stepDt);
          renderer.update(stepDt, sim.state);
        }
        renderer.render(sim.state);
        ui.render(sim.state);
      },
      pause() {
        sim.state.paused = true;
      },
      resume() {
        sim.state.paused = false;
      },
      startShift(withTutorial = true) {
        conceptOpen = false;
        guideOpen = false;
        ui.hideConcept();
        ui.setGuideVisible(false);
        sim.reset(withTutorial, saved.highScore);
        ui.syncSlidersFromState(sim.state.controls);
        ui.render(sim.state);
      },
      triggerClog() {
        sim.triggerClogNow();
        ui.render(sim.state);
      },
      setControls(partial) {
        Object.assign(sim.state.controls, partial);
        ui.syncSlidersFromState(sim.state.controls);
      }
    };
    window.game = gameHandle;
    let lastTime = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      pollGamepad();
      sim.step(dt);
      renderer.update(dt, sim.state);
      renderer.render(sim.state);
      ui.render(sim.state);
      requestAnimationFrame(frame);
    }
    renderer.render(sim.state);
    ui.render(sim.state);
    requestAnimationFrame(frame);
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL2NvbmNlcHRzLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICd2YWx2ZSdcbiAgfCAnbGV2ZXInXG4gIHwgJ3N0ZWFtJ1xuICB8ICdjbG9nJ1xuICB8ICdhbGFybSdcbiAgfCAnY2hpbWUnXG4gIHwgJ3N1cmdlJ1xuICB8ICd1aSdcbiAgfCAnZ2FtZW92ZXInO1xuXG5leHBvcnQgY2xhc3MgUmVhY3RvckF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3N0ZWFkeV9zdGF0ZV9yZWFjdG9yX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNzVcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jb250cm9sX3Jvb20ubXAzJyxcbiAgICAgIHZhbHZlOiAnYXNzZXRzL2F1ZGlvL3NmeF92YWx2ZS53YXYnLFxuICAgICAgbGV2ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2xldmVyLndhdicsXG4gICAgICBzdGVhbTogJ2Fzc2V0cy9hdWRpby9zZnhfc3RlYW0ud2F2JyxcbiAgICAgIGNsb2c6ICdhc3NldHMvYXVkaW8vc2Z4X2Nsb2cud2F2JyxcbiAgICAgIGFsYXJtOiAnYXNzZXRzL2F1ZGlvL3NmeF9hbGFybS53YXYnLFxuICAgICAgY2hpbWU6ICdhc3NldHMvYXVkaW8vc2Z4X2NoaW1lLndhdicsXG4gICAgICBzdXJnZTogJ2Fzc2V0cy9hdWRpby9zZnhfc3VyZ2Uud2F2JyxcbiAgICAgIHVpOiAnYXNzZXRzL2F1ZGlvL3NmeF91aS53YXYnLFxuICAgICAgZ2FtZW92ZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2dhbWVvdmVyLndhdidcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmICF0aGlzLm1nci5pc011dGVkKCkpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXI7IG1pbkdhcE1zPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBSZWFjdG9yU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIEZsb3dQYXJ0aWNsZSB7XG4gIHQ6IG51bWJlcjsgLy8gMC4uMSBhbG9uZyBwaXBlXG4gIHNwZWVkTXVsdDogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTdGVhbVB1ZmYge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIENhbnZhc0hpdGJveGVzIHtcbiAgcHVtcDogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgcjogbnVtYmVyIH07XG4gIHZlbnQ6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHI6IG51bWJlciB9O1xufVxuXG5leHBvcnQgY2xhc3MgUElEUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcblxuICBwcml2YXRlIGltcGVsbGVyQW5nbGUgPSAwO1xuICBwcml2YXRlIHB1bXBBbmdsZSA9IDA7XG4gIHByaXZhdGUgaW5QYXJ0aWNsZXM6IEZsb3dQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgb3V0UGFydGljbGVzOiBGbG93UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGNvb2xQYXJ0aWNsZXM6IEZsb3dQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgYnViYmxlczogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgcjogbnVtYmVyOyBzcGVlZDogbnVtYmVyIH1bXSA9IFtdO1xuICBwcml2YXRlIHN0ZWFtUHVmZnM6IFN0ZWFtUHVmZltdID0gW107XG5cbiAgaGl0Ym94ZXM6IENhbnZhc0hpdGJveGVzID0ge1xuICAgIHB1bXA6IHsgeDogMCwgeTogMCwgcjogMCB9LFxuICAgIHZlbnQ6IHsgeDogMCwgeTogMCwgcjogMCB9XG4gIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJzJEIENhbnZhcyBjb250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLmJnSW1nID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnUmVhZHkgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5iZ0ltZy5zcmMgPSAnYXNzZXRzL2JnX2JsdWVwcmludC5wbmcnO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICB0aGlzLmluUGFydGljbGVzLnB1c2goeyB0OiBpIC8gMTQsIHNwZWVkTXVsdDogMC45ICsgKGkgJSAzKSAqIDAuMSwgc2l6ZTogMy41IH0pO1xuICAgICAgdGhpcy5vdXRQYXJ0aWNsZXMucHVzaCh7IHQ6IGkgLyAxNCwgc3BlZWRNdWx0OiAwLjkgKyAoaSAlIDMpICogMC4xLCBzaXplOiAzLjUgfSk7XG4gICAgICB0aGlzLmNvb2xQYXJ0aWNsZXMucHVzaCh7IHQ6IGkgLyAxNCwgc3BlZWRNdWx0OiAxLCBzaXplOiAzLjIgfSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTg7IGkrKykge1xuICAgICAgdGhpcy5idWJibGVzLnB1c2goe1xuICAgICAgICB4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjcyLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICByOiAyICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgc3BlZWQ6IDAuMTggKyBNYXRoLnJhbmRvbSgpICogMC4zNVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcmVzaXplKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMDAsIHJlY3Qud2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzAwLCByZWN0LmhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2NoZW1hdGljUmVjdCgpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9IHtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gdGhpcy53aWR0aCA8PSA2MDAgJiYgdGhpcy5oZWlnaHQgPiB0aGlzLndpZHRoO1xuICAgIGNvbnN0IHRvcFNhZmUgPSBpc1BvcnRyYWl0ID8gOTIgOiA2NjtcbiAgICBpZiAoaXNQb3J0cmFpdCkge1xuICAgICAgY29uc3QgYm90dG9tRGVjayA9IHRoaXMuaGVpZ2h0ICogMC40NDtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHg6IDEwLFxuICAgICAgICB5OiB0b3BTYWZlLFxuICAgICAgICB3OiB0aGlzLndpZHRoIC0gMjAsXG4gICAgICAgIGg6IE1hdGgubWF4KDE4MCwgdGhpcy5oZWlnaHQgLSB0b3BTYWZlIC0gYm90dG9tRGVjayAtIDEwKVxuICAgICAgfTtcbiAgICB9XG4gICAgY29uc3QgcmlnaHREZWNrID0gdGhpcy53aWR0aCA8PSA5MDAgPyAyNjAgOiAzMTY7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IDE0LFxuICAgICAgeTogdG9wU2FmZSxcbiAgICAgIHc6IE1hdGgubWF4KDI0MCwgdGhpcy53aWR0aCAtIHJpZ2h0RGVjayAtIDIwKSxcbiAgICAgIGg6IE1hdGgubWF4KDIyMCwgdGhpcy5oZWlnaHQgLSB0b3BTYWZlIC0gMTYpXG4gICAgfTtcbiAgfVxuXG4gIHVwZGF0ZShkdDogbnVtYmVyLCBzdGF0ZTogUmVhY3RvclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlZWRGYWN0b3IgPSBzdGF0ZS5wYXVzZWQgJiYgc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgPyAwLjE1IDogMTtcbiAgICBjb25zdCBkID0gZHQgKiBzcGVlZEZhY3RvcjtcblxuICAgIHRoaXMuaW1wZWxsZXJBbmdsZSArPSBkICogKDQuMiArIChzdGF0ZS5jb3JlVGVtcCAtIDEwMCkgKiAwLjAxNSk7XG4gICAgY29uc3QgcHVtcFNwZWVkID0gc3RhdGUuY2xvZ0FjdGl2ZSA/IDAuNiA6IDIuMCArIChzdGF0ZS5jb250cm9scy5jb29sYW50RmxvdyAvIDEwMCkgKiA3LjU7XG4gICAgdGhpcy5wdW1wQW5nbGUgKz0gZCAqIHB1bXBTcGVlZDtcblxuICAgIGNvbnN0IGluU3BkID0gKHN0YXRlLmNvbnRyb2xzLmluZmxvdyAvIDI2MCkgKiAwLjUyO1xuICAgIGNvbnN0IG91dFNwZCA9IChzdGF0ZS5jb250cm9scy5vdXRmbG93IC8gMjYwKSAqIDAuNTI7XG4gICAgY29uc3QgY29vbFNwZCA9ICgoc3RhdGUuY29udHJvbHMuY29vbGFudEZsb3cgLyAxMDApICogKDEgLSBzdGF0ZS5jbG9nU2V2ZXJpdHkpKSAqIDAuNjU7XG5cbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5pblBhcnRpY2xlcykgcC50ID0gKHAudCArIGQgKiBpblNwZCAqIHAuc3BlZWRNdWx0KSAlIDE7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMub3V0UGFydGljbGVzKSBwLnQgPSAocC50ICsgZCAqIG91dFNwZCAqIHAuc3BlZWRNdWx0KSAlIDE7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMuY29vbFBhcnRpY2xlcykgcC50ID0gKHAudCArIGQgKiBNYXRoLm1heCgwLjAzLCBjb29sU3BkKSkgJSAxO1xuXG4gICAgY29uc3QgYm9pbEJvb3N0ID0gTWF0aC5tYXgoMC41LCAoc3RhdGUuY29yZVRlbXAgLSA5NSkgLyA2NSk7XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnViYmxlcykge1xuICAgICAgYi55IC09IGQgKiBiLnNwZWVkICogYm9pbEJvb3N0O1xuICAgICAgaWYgKGIueSA8IDAuMDQpIHtcbiAgICAgICAgYi55ID0gMC45NjtcbiAgICAgICAgYi54ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC43MjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdGVhbSBwdWZmcyB3aGVuIHZlbnQgbGV2ZXIgaXMgb3BlblxuICAgIGlmIChzdGF0ZS5jb250cm9scy52ZW50T3BlbiAmJiB0aGlzLmhpdGJveGVzLnZlbnQuciA+IDApIHtcbiAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC43NSkge1xuICAgICAgICB0aGlzLnN0ZWFtUHVmZnMucHVzaCh7XG4gICAgICAgICAgeDogdGhpcy5oaXRib3hlcy52ZW50LnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCxcbiAgICAgICAgICB5OiB0aGlzLmhpdGJveGVzLnZlbnQueSAtIDEwLFxuICAgICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyOCxcbiAgICAgICAgICB2eTogLTQ1IC0gTWF0aC5yYW5kb20oKSAqIDQ1LFxuICAgICAgICAgIHI6IDYgKyBNYXRoLnJhbmRvbSgpICogOCxcbiAgICAgICAgICBhbHBoYTogMC43OFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3RlYW1QdWZmcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLnN0ZWFtUHVmZnNbaV07XG4gICAgICBzcC54ICs9IHNwLnZ4ICogZDtcbiAgICAgIHNwLnkgKz0gc3AudnkgKiBkO1xuICAgICAgc3AuciArPSAxNiAqIGQ7XG4gICAgICBzcC5hbHBoYSAtPSAwLjk1ICogZDtcbiAgICAgIGlmIChzcC5hbHBoYSA8PSAwKSB0aGlzLnN0ZWFtUHVmZnMuc3BsaWNlKGksIDEpO1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogUmVhY3RvclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyAxLiBEYXJrLXNsYXRlIGJsdWVwcmludCBiYWNrZHJvcFxuICAgIGlmICh0aGlzLmJnUmVhZHkpIHtcbiAgICAgIGNvbnN0IGltZ1JhdGlvID0gdGhpcy5iZ0ltZy53aWR0aCAvIHRoaXMuYmdJbWcuaGVpZ2h0O1xuICAgICAgY29uc3Qgdmlld1JhdGlvID0gdGhpcy53aWR0aCAvIHRoaXMuaGVpZ2h0O1xuICAgICAgbGV0IGR3ID0gdGhpcy53aWR0aDtcbiAgICAgIGxldCBkaCA9IHRoaXMuaGVpZ2h0O1xuICAgICAgbGV0IGR4ID0gMDtcbiAgICAgIGxldCBkeSA9IDA7XG4gICAgICBpZiAodmlld1JhdGlvID4gaW1nUmF0aW8pIHtcbiAgICAgICAgZGggPSB0aGlzLndpZHRoIC8gaW1nUmF0aW87XG4gICAgICAgIGR5ID0gKHRoaXMuaGVpZ2h0IC0gZGgpIC8gMjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGR3ID0gdGhpcy5oZWlnaHQgKiBpbWdSYXRpbztcbiAgICAgICAgZHggPSAodGhpcy53aWR0aCAtIGR3KSAvIDI7XG4gICAgICB9XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWcsIGR4LCBkeSwgZHcsIGRoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3LCAxNSwgMjgsIDAuMzgpJztcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzA4MTAxYyc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBjcmlzcCBlbmdpbmVlcmluZyBncmlkIGxpbmVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMDYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBncmlkU3RlcCA9IDQwO1xuICAgIGZvciAobGV0IGd4ID0gMDsgZ3ggPCB0aGlzLndpZHRoOyBneCArPSBncmlkU3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhneCwgMCk7XG4gICAgICBjdHgubGluZVRvKGd4LCB0aGlzLmhlaWdodCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IGd5ID0gMDsgZ3kgPCB0aGlzLmhlaWdodDsgZ3kgKz0gZ3JpZFN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgZ3kpO1xuICAgICAgY3R4LmxpbmVUbyh0aGlzLndpZHRoLCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDb21wdXRlIHNjaGVtYXRpYyB2aWV3cG9ydCBhcmVhIChyZXNlcnZlIGV4dHJhIHRvcCByb29tIHdoZW4gdHV0b3JpYWwgYmFubmVyIGlzIGRvY2tlZClcbiAgICBjb25zdCBhcmVhID0gdGhpcy5nZXRTY2hlbWF0aWNSZWN0KCk7XG4gICAgY29uc3QgdHV0T2Zmc2V0ID0gc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUudHV0b3JpYWxBY3RpdmUgPyBNYXRoLm1pbig5MiwgYXJlYS5oICogMC4yMikgOiAwO1xuICAgIGNvbnN0IHVzYWJsZVkgPSBhcmVhLnkgKyB0dXRPZmZzZXQ7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDE3MCwgYXJlYS5oIC0gdHV0T2Zmc2V0KTtcbiAgICBjb25zdCBjeCA9IGFyZWEueCArIGFyZWEudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHVzYWJsZVkgKyB1c2FibGVIICogMC41MjtcbiAgICBjb25zdCB1bml0ID0gTWF0aC5taW4oYXJlYS53IC8gNjQwLCB1c2FibGVIIC8gNDIwKTtcbiAgICBjb25zdCBzID0gTWF0aC5tYXgoMC40NCwgTWF0aC5taW4oMS4xOCwgdW5pdCkpO1xuXG4gICAgY29uc3QgdGFua1cgPSAxNzYgKiBzO1xuICAgIGNvbnN0IHRhbmtIID0gMjE2ICogcztcbiAgICBjb25zdCB0YW5rWCA9IGN4IC0gdGFua1cgLyAyO1xuICAgIGNvbnN0IHRhbmtZID0gY3kgLSB0YW5rSCAvIDIgKyA4ICogcztcblxuICAgIC8vIDIuIFBpcGVzIChGZWVkIEluZmxvdywgUHJvZHVjdCBPdXRmbG93LCBDb29saW5nIExvb3AsIFN0ZWFtIFZlbnQpXG4gICAgY29uc3QgZmVlZFRhbmtYID0gY3ggLSAyMzggKiBzO1xuICAgIGNvbnN0IHByb2RUYW5rWCA9IGN4ICsgMjM4ICogcztcbiAgICBjb25zdCBwaXBlSW5ZID0gdGFua1kgKyA0NiAqIHM7XG4gICAgY29uc3QgcGlwZU91dFkgPSB0YW5rWSArIHRhbmtIIC0gNTIgKiBzO1xuXG4gICAgLy8gUmVhY3RhbnQgSW5mbG93IFBpcGVcbiAgICB0aGlzLmRyYXdQaXBlKFxuICAgICAgW1xuICAgICAgICB7IHg6IGZlZWRUYW5rWCArIDM0ICogcywgeTogcGlwZUluWSB9LFxuICAgICAgICB7IHg6IHRhbmtYIC0gOCAqIHMsIHk6IHBpcGVJblkgfVxuICAgICAgXSxcbiAgICAgIDE0ICogcyxcbiAgICAgICcjMGVhNWU5JyxcbiAgICAgIHRoaXMuaW5QYXJ0aWNsZXMsXG4gICAgICAnIzdkZDNmYydcbiAgICApO1xuXG4gICAgLy8gUHJvZHVjdCBPdXRmbG93IFBpcGVcbiAgICBjb25zdCBvdXRDb2xvciA9IHN0YXRlLnB1cml0eSA+PSA5OCA/ICcjMzRkMzk5JyA6ICcjMzhiZGY4JztcbiAgICB0aGlzLmRyYXdQaXBlKFxuICAgICAgW1xuICAgICAgICB7IHg6IHRhbmtYICsgdGFua1cgKyA4ICogcywgeTogcGlwZU91dFkgfSxcbiAgICAgICAgeyB4OiBwcm9kVGFua1ggLSAzNCAqIHMsIHk6IHBpcGVPdXRZIH1cbiAgICAgIF0sXG4gICAgICAxNCAqIHMsXG4gICAgICBvdXRDb2xvcixcbiAgICAgIHRoaXMub3V0UGFydGljbGVzLFxuICAgICAgc3RhdGUuc3VyZ2VUaW1lciA+IDAgPyAnI2ZkZTA0NycgOiAnI2E3ZjNkMCdcbiAgICApO1xuXG4gICAgLy8gQ29vbGluZyBKYWNrZXQgTG9vcCBQaXBlIChCb3R0b20gbGVmdCBwdW1wIC0+IGphY2tldCBib3R0b20gLT4gamFja2V0IHRvcCByZXR1cm4pXG4gICAgY29uc3QgcHVtcFggPSBjeCAtIDE1NiAqIHM7XG4gICAgY29uc3QgcHVtcFkgPSB0YW5rWSArIHRhbmtIICsgNDYgKiBzO1xuICAgIGNvbnN0IGNvb2xQaXBlQ29sb3IgPSBzdGF0ZS5jbG9nQWN0aXZlID8gJyNlZjQ0NDQnIDogJyMwNmI2ZDQnO1xuICAgIHRoaXMuZHJhd1BpcGUoXG4gICAgICBbXG4gICAgICAgIHsgeDogcHVtcFgsIHk6IHB1bXBZIH0sXG4gICAgICAgIHsgeDogdGFua1ggLSAyNCAqIHMsIHk6IHB1bXBZIH0sXG4gICAgICAgIHsgeDogdGFua1ggLSAyNCAqIHMsIHk6IHRhbmtZICsgdGFua0ggLSAyMiAqIHMgfSxcbiAgICAgICAgeyB4OiB0YW5rWCAtIDEwICogcywgeTogdGFua1kgKyB0YW5rSCAtIDIyICogcyB9XG4gICAgICBdLFxuICAgICAgMTEgKiBzLFxuICAgICAgY29vbFBpcGVDb2xvcixcbiAgICAgIHRoaXMuY29vbFBhcnRpY2xlcyxcbiAgICAgIHN0YXRlLmNsb2dBY3RpdmUgPyAnI2ZjYTVhNScgOiAnIzY3ZThmOSdcbiAgICApO1xuXG4gICAgLy8gQ29vbGFudCByZXR1cm4gc3R1YiBvbiByaWdodCBzaWRlIG9mIGphY2tldFxuICAgIHRoaXMuZHJhd1BpcGUoXG4gICAgICBbXG4gICAgICAgIHsgeDogdGFua1ggKyB0YW5rVyArIDEwICogcywgeTogdGFua1kgKyAyOCAqIHMgfSxcbiAgICAgICAgeyB4OiB0YW5rWCArIHRhbmtXICsgNDAgKiBzLCB5OiB0YW5rWSArIDI4ICogcyB9LFxuICAgICAgICB7IHg6IHRhbmtYICsgdGFua1cgKyA0MCAqIHMsIHk6IHRhbmtZIC0gMTIgKiBzIH1cbiAgICAgIF0sXG4gICAgICA5ICogcyxcbiAgICAgICcjMDg5MWIyJyxcbiAgICAgIFtdLFxuICAgICAgJyM2N2U4ZjknXG4gICAgKTtcblxuICAgIC8vIFRvcCBTdGVhbSBWZW50IFBpcGUgJiBQUlYgVmFsdmVcbiAgICBjb25zdCB2ZW50WCA9IGN4ICsgNTIgKiBzO1xuICAgIGNvbnN0IHZlbnRZID0gdGFua1kgLSAzNiAqIHM7XG4gICAgdGhpcy5kcmF3UGlwZShcbiAgICAgIFtcbiAgICAgICAgeyB4OiB2ZW50WCwgeTogdGFua1kgKyA2ICogcyB9LFxuICAgICAgICB7IHg6IHZlbnRYLCB5OiB2ZW50WSB9XG4gICAgICBdLFxuICAgICAgMTAgKiBzLFxuICAgICAgc3RhdGUuY29udHJvbHMudmVudE9wZW4gPyAnI2ZiOTIzYycgOiAnIzY0NzQ4YicsXG4gICAgICBbXSxcbiAgICAgICcjZmVkN2FhJ1xuICAgICk7XG5cbiAgICAvLyAzLiBTaWRlIFRhbmtzIChGZWVkIFRhbmsgJiBQcm9kdWN0IFRhbmspXG4gICAgdGhpcy5kcmF3U2lkZVRhbmsoZmVlZFRhbmtYLCBjeSArIDggKiBzLCA2NiAqIHMsIDExOCAqIHMsICdGRUVEJywgJ1JFQUNUQU5UIEEnLCAnIzAyODRjNycsIDAuNzgsIHMpO1xuICAgIHRoaXMuZHJhd1NpZGVUYW5rKFxuICAgICAgcHJvZFRhbmtYLFxuICAgICAgY3kgKyA4ICogcyxcbiAgICAgIDY2ICogcyxcbiAgICAgIDExOCAqIHMsXG4gICAgICAnUFJPRFVDVCcsXG4gICAgICBgJHtNYXRoLnJvdW5kKHN0YXRlLnlpZWxkS2cpfSBrZ2AsXG4gICAgICBzdGF0ZS5wdXJpdHkgPj0gOTggPyAnIzEwYjk4MScgOiAnIzM4YmRmOCcsXG4gICAgICBNYXRoLm1pbigwLjkyLCAwLjI1ICsgKHN0YXRlLnlpZWxkS2cgJSA0MDApIC8gNDUwKSxcbiAgICAgIHNcbiAgICApO1xuXG4gICAgLy8gVmFsdmUgU3ltYm9scyBvbiBQaXBlc1xuICAgIHRoaXMuZHJhd1ZhbHZlU3ltYm9sKChmZWVkVGFua1ggKyAzNCAqIHMgKyB0YW5rWCkgLyAyLCBwaXBlSW5ZLCAnRlYtMTAxJywgYCR7c3RhdGUuY29udHJvbHMuaW5mbG93fSBML21gLCAnIzM4YmRmOCcsIHMpO1xuICAgIHRoaXMuZHJhd1ZhbHZlU3ltYm9sKCh0YW5rWCArIHRhbmtXICsgcHJvZFRhbmtYIC0gMzQgKiBzKSAvIDIsIHBpcGVPdXRZLCAnRlYtMTAyJywgYCR7c3RhdGUuY29udHJvbHMub3V0Zmxvd30gTC9tYCwgb3V0Q29sb3IsIHMpO1xuXG4gICAgLy8gNC4gQ2VudHJhbCAxMCwwMDBMIENTVFIgVmVzc2VsICsgQ29vbGluZyBKYWNrZXRcbiAgICB0aGlzLmRyYXdDU1RSVmVzc2VsKHRhbmtYLCB0YW5rWSwgdGFua1csIHRhbmtILCBzdGF0ZSwgcyk7XG5cbiAgICAvLyA1LiBJbnRlcmFjdGl2ZSBDb29sYW50IFB1bXAgKGNsaWNrYWJsZSB0byBmbHVzaCBjbG9nISlcbiAgICB0aGlzLmhpdGJveGVzLnB1bXAgPSB7IHg6IHB1bXBYLCB5OiBwdW1wWSwgcjogMjggKiBzIH07XG4gICAgdGhpcy5kcmF3Q29vbGFudFB1bXAocHVtcFgsIHB1bXBZLCAyMiAqIHMsIHN0YXRlLCBzKTtcblxuICAgIC8vIDYuIEludGVyYWN0aXZlIFBSViBQcmVzc3VyZSBSZWxpZWYgVmFsdmUgKGNsaWNrYWJsZSB0byB2ZW50ISlcbiAgICB0aGlzLmhpdGJveGVzLnZlbnQgPSB7IHg6IHZlbnRYLCB5OiB2ZW50WSwgcjogMjQgKiBzIH07XG4gICAgdGhpcy5kcmF3VmVudFZhbHZlKHZlbnRYLCB2ZW50WSwgc3RhdGUsIHMpO1xuXG4gICAgLy8gU3RlYW0gUGx1bWUgUGFydGljbGVzXG4gICAgZm9yIChjb25zdCBzcCBvZiB0aGlzLnN0ZWFtUHVmZnMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjI2LCAyMzgsIDI0OCwgJHtNYXRoLm1heCgwLCBzcC5hbHBoYSl9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHNwLngsIHNwLnksIHNwLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDcuIExpdmUgUCZJRCBDYWxsb3V0IFRhZ3MgJiBNYXNzL0VuZXJneSBCYWxhbmNlIE1pbmktR2F1Z2VzXG4gICAgdGhpcy5kcmF3TGl2ZVNjaGVtYXRpY0dhdWdlcyhjeCwgdGFua1kgKyB0YW5rSCArIDQ2ICogcywgc3RhdGUsIHMpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGlwZShcbiAgICBwdHM6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVtdLFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBwYXJ0aWNsZXM6IEZsb3dQYXJ0aWNsZVtdLFxuICAgIGRvdENvbG9yOiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcblxuICAgIC8vIE91dGVyIG1ldGFsbGljIGNhc2luZ1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMWUyOTNiJztcbiAgICBjdHgubGluZVdpZHRoID0gd2lkdGggKyA0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBwdHMuZm9yRWFjaCgocCwgaWR4KSA9PiAoaWR4ID09PSAwID8gY3R4Lm1vdmVUbyhwLngsIHAueSkgOiBjdHgubGluZVRvKHAueCwgcC55KSkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIElubmVyIHBpcGUgY2hhbm5lbFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMGYxNzJhJztcbiAgICBjdHgubGluZVdpZHRoID0gd2lkdGg7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIGNvbG9yZWQgZmx1aWQgZ2xvd1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMzU7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHdpZHRoIC0gMztcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIEFuaW1hdGVkIGRpcmVjdGlvbmFsIGZsb3cgcGFydGljbGVzXG4gICAgaWYgKHBhcnRpY2xlcy5sZW5ndGggPiAwICYmIHB0cy5sZW5ndGggPj0gMikge1xuICAgICAgY29uc3Qgc2VnczogeyB4MTogbnVtYmVyOyB5MTogbnVtYmVyOyB4MjogbnVtYmVyOyB5MjogbnVtYmVyOyBsZW46IG51bWJlciB9W10gPSBbXTtcbiAgICAgIGxldCB0b3RhbExlbiA9IDA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgICAgY29uc3QgZHggPSBwdHNbaSArIDFdLnggLSBwdHNbaV0ueDtcbiAgICAgICAgY29uc3QgZHkgPSBwdHNbaSArIDFdLnkgLSBwdHNbaV0ueTtcbiAgICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgICBzZWdzLnB1c2goeyB4MTogcHRzW2ldLngsIHkxOiBwdHNbaV0ueSwgeDI6IHB0c1tpICsgMV0ueCwgeTI6IHB0c1tpICsgMV0ueSwgbGVuIH0pO1xuICAgICAgICB0b3RhbExlbiArPSBsZW47XG4gICAgICB9XG4gICAgICBjdHguZmlsbFN0eWxlID0gZG90Q29sb3I7XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgcGFydGljbGVzKSB7XG4gICAgICAgIGxldCBkaXN0ID0gcC50ICogdG90YWxMZW47XG4gICAgICAgIGZvciAoY29uc3Qgc2VnIG9mIHNlZ3MpIHtcbiAgICAgICAgICBpZiAoZGlzdCA8PSBzZWcubGVuKSB7XG4gICAgICAgICAgICBjb25zdCByYXRpbyA9IHNlZy5sZW4gPiAwID8gZGlzdCAvIHNlZy5sZW4gOiAwO1xuICAgICAgICAgICAgY29uc3QgcHggPSBzZWcueDEgKyAoc2VnLngyIC0gc2VnLngxKSAqIHJhdGlvO1xuICAgICAgICAgICAgY29uc3QgcHkgPSBzZWcueTEgKyAoc2VnLnkyIC0gc2VnLnkxKSAqIHJhdGlvO1xuICAgICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgICAgY3R4LmFyYyhweCwgcHksIE1hdGgubWF4KDIsIHdpZHRoICogMC4yNCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgICAgZGlzdCAtPSBzZWcubGVuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTaWRlVGFuayhcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICB0b3BMYWJlbDogc3RyaW5nLFxuICAgIHN1YkxhYmVsOiBzdHJpbmcsXG4gICAgZmx1aWRDb2xvcjogc3RyaW5nLFxuICAgIGZpbGxGcmFjOiBudW1iZXIsXG4gICAgczogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHggPSBjeCAtIHcgLyAyO1xuICAgIGNvbnN0IHkgPSBjeSAtIGggLyAyO1xuICAgIGNvbnN0IHIgPSAxMCAqIHM7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxMywgMjUsIDQ0LCAwLjkyKSc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTI1LCAyMTEsIDI1MiwgMC41NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIHRoaXMucm91bmRSZWN0KHgsIHksIHcsIGgsIHIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTGlxdWlkIGluc2lkZSBzaWRlIHRhbmtcbiAgICBjb25zdCBsaXFIID0gKGggLSA4KSAqIE1hdGgubWF4KDAuMSwgTWF0aC5taW4oMC45NSwgZmlsbEZyYWMpKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0KHggKyAzLCB5ICsgMywgdyAtIDYsIGggLSA2LCByIC0gMik7XG4gICAgY3R4LmNsaXAoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZmx1aWRDb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjQ1O1xuICAgIGN0eC5maWxsUmVjdCh4ICsgMywgeSArIGggLSAzIC0gbGlxSCwgdyAtIDYsIGxpcUgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNlMmVlZjgnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDEwLCBNYXRoLnJvdW5kKDEyICogcykpfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQodG9wTGFiZWwsIGN4LCB5IC0gOCAqIHMpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YWVjOSc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoOSwgTWF0aC5yb3VuZCgxMCAqIHMpKX1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFRleHQoc3ViTGFiZWwsIGN4LCB5ICsgaCArIDE1ICogcyk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1ZhbHZlU3ltYm9sKHg6IG51bWJlciwgeTogbnVtYmVyLCB0YWc6IHN0cmluZywgdmFsOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcsIHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHN6ID0gMTEgKiBzO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMGIxNjI4JztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAvLyBCb3d0aWUgUCZJRCBjb250cm9sIHZhbHZlIHN5bWJvbFxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggLSBzeiwgeSAtIHN6ICogMC43NSk7XG4gICAgY3R4LmxpbmVUbyh4ICsgc3osIHkgKyBzeiAqIDAuNzUpO1xuICAgIGN0eC5saW5lVG8oeCArIHN6LCB5IC0gc3ogKiAwLjc1KTtcbiAgICBjdHgubGluZVRvKHggLSBzeiwgeSArIHN6ICogMC43NSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlZWY4JztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLm1heCg5LCBNYXRoLnJvdW5kKDEwICogcykpfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQodGFnLCB4LCB5IC0gc3ogLSA1ICogcyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5maWxsVGV4dCh2YWwsIHgsIHkgKyBzeiArIDEzICogcyk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NTVFJWZXNzZWwoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHN0YXRlOiBSZWFjdG9yU3RhdGUsXG4gICAgczogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IGN4ID0geCArIHcgLyAyO1xuXG4gICAgY3R4LnNhdmUoKTtcblxuICAgIC8vIE91dGVyIENvb2xpbmcgSmFja2V0IFNoZWxsXG4gICAgY29uc3QgalBhZCA9IDE0ICogcztcbiAgICBjb25zdCBqYWNrZXRDb2xvciA9IHN0YXRlLmNsb2dBY3RpdmVcbiAgICAgID8gJ3JnYmEoMjM5LCA2OCwgNjgsIDAuMzIpJ1xuICAgICAgOiBgcmdiYSg2LCAxODIsIDIxMiwgJHswLjE0ICsgKHN0YXRlLmNvbnRyb2xzLmNvb2xhbnRGbG93IC8gMTAwKSAqIDAuMzZ9KWA7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGphY2tldENvbG9yO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmNsb2dBY3RpdmUgPyAnI2Y4NzE3MScgOiAnIzM4YmRmOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICB0aGlzLnJvdW5kUmVjdCh4IC0galBhZCwgeSArIDE4ICogcywgdyArIGpQYWQgKiAyLCBoIC0gMTggKiBzICsgalBhZCAqIDAuNywgMjIgKiBzKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN1cmdlIGhhbG8gZ2xvdyBpZiBzdGFiaWxpemF0aW9uIHB1cml0eSBib251cyBpcyBhY3RpdmVcbiAgICBpZiAoc3RhdGUuc3VyZ2VUaW1lciA+IDApIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM0ZDM5OSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjMzRkMzk5JztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMjI7XG4gICAgICB0aGlzLnJvdW5kUmVjdCh4IC0galBhZCAtIDQsIHkgKyAxNCAqIHMsIHcgKyAoalBhZCArIDQpICogMiwgaCAtIDEwICogcyArIGpQYWQgKiAwLjcsIDI1ICogcyk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIElubmVyIENTVFIgU3RlZWwgVmVzc2VsXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDkxNDI0JztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5jb3JlVGVtcCA+PSAyMTUgPyAnI2Y4NzE3MScgOiAnIzk0YWVjOSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgdGhpcy5yb3VuZFJlY3QoeCwgeSwgdywgaCwgMjQgKiBzKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENsaXAgaW5zaWRlIHZlc3NlbCBmb3IgbGlxdWlkLCBidWJibGVzLCBjYXRhbHlzdCBiZWQsIGFuZCBpbXBlbGxlclxuICAgIGN0eC5zYXZlKCk7XG4gICAgdGhpcy5yb3VuZFJlY3QoeCArIDMsIHkgKyAzLCB3IC0gNiwgaCAtIDYsIDIxICogcyk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIC8vIExpcXVpZCBsZXZlbCAoMC4uMTAwMDBMKVxuICAgIGNvbnN0IHZvbEZyYWMgPSBNYXRoLm1heCgwLjA2LCBNYXRoLm1pbigwLjk2LCBzdGF0ZS52b2x1bWUgLyAxMDAwMCkpO1xuICAgIGNvbnN0IGxpcUggPSAoaCAtIDEwKSAqIHZvbEZyYWM7XG4gICAgY29uc3QgbGlxVG9wID0geSArIGggLSA0IC0gbGlxSDtcblxuICAgIC8vIENvbG9yIGVuY29kZXMgdGhlcm1hbCAmIHB1cml0eSBzdGF0ZVxuICAgIGxldCB0b3BDb2wgPSAnIzBlYTVlOSc7XG4gICAgbGV0IGJvdENvbCA9ICcjMDM2OWExJztcbiAgICBpZiAoc3RhdGUuY29yZVRlbXAgPj0gMjI1KSB7XG4gICAgICB0b3BDb2wgPSAnI2VmNDQ0NCc7XG4gICAgICBib3RDb2wgPSAnIzk5MWIxYic7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5jb3JlVGVtcCA+PSAyMDUpIHtcbiAgICAgIHRvcENvbCA9ICcjZjU5ZTBiJztcbiAgICAgIGJvdENvbCA9ICcjYjQ1MzA5JztcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnB1cml0eSA+PSA5OC4wKSB7XG4gICAgICB0b3BDb2wgPSAnIzM0ZDM5OSc7XG4gICAgICBib3RDb2wgPSAnIzA0Nzg1Nyc7XG4gICAgfVxuXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCBsaXFUb3AsIDAsIHkgKyBoKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCB0b3BDb2wpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIGJvdENvbCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICBjdHguZmlsbFJlY3QoeCwgbGlxVG9wLCB3LCBsaXFIICsgNik7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIEFuaW1hdGVkIHdhdmUgc3VyZmFjZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZTJlZWY4JztcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjY7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHB4ID0geDsgcHggPD0geCArIHc7IHB4ICs9IDgpIHtcbiAgICAgIGNvbnN0IHd5ID0gbGlxVG9wICsgTWF0aC5zaW4ocHggKiAwLjA2ICsgdGhpcy5pbXBlbGxlckFuZ2xlICogMS40KSAqIDMuMiAqIHM7XG4gICAgICBpZiAocHggPT09IHgpIGN0eC5tb3ZlVG8ocHgsIHd5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgd3kpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIC8vIENhdGFseXN0IEJlZCBnbG93aW5nIG1lc2ggYXQgYm90dG9tXG4gICAgY29uc3QgY2F0R2xvdyA9IE1hdGgubWF4KDAuMiwgTWF0aC5taW4oMSwgKHN0YXRlLmNvbnRyb2xzLmNhdGFseXN0VGVtcCAtIDg1KSAvIDE0NSkpO1xuICAgIGNvbnN0IGNhdEggPSAyMiAqIHM7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1MSwgMTQ2LCA2MCwgJHswLjI1ICsgY2F0R2xvdyAqIDAuNjV9KWA7XG4gICAgY3R4LmZpbGxSZWN0KHggKyA4LCB5ICsgaCAtIGNhdEggLSA0LCB3IC0gMTYsIGNhdEgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmRiYTc0JztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGZvciAobGV0IGd4ID0geCArIDE0OyBneCA8IHggKyB3IC0gMTI7IGd4ICs9IDEyICogcykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhneCwgeSArIGggLSBjYXRIIC0gNCk7XG4gICAgICBjdHgubGluZVRvKGd4LCB5ICsgaCAtIDQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIFJlYWN0aW9uIEJ1YmJsZXNcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC40NSknO1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ1YmJsZXMpIHtcbiAgICAgIGNvbnN0IGJ4ID0gY3ggKyBiLnggKiAodyAqIDAuNDgpO1xuICAgICAgY29uc3QgYnkgPSBsaXFUb3AgKyBiLnkgKiBNYXRoLm1heCgxMiwgbGlxSCAtIGNhdEgpO1xuICAgICAgaWYgKGJ5ID4gbGlxVG9wICsgNCkge1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoYngsIGJ5LCBiLnIgKiBzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUm90YXRpbmcgU3RpcnJpbmcgSW1wZWxsZXIgU2hhZnQgJiBCbGFkZXNcbiAgICBjb25zdCBpbXBZID0geSArIGggKiAwLjU4O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjY2JkNWUxJztcbiAgICBjdHgubGluZVdpZHRoID0gNCAqIHM7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIHkgLSAxMCk7XG4gICAgY3R4LmxpbmVUbyhjeCwgaW1wWSArIDEwICogcyk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgYmxhZGVXID0gKDM0ICsgTWF0aC5jb3ModGhpcy5pbXBlbGxlckFuZ2xlKSAqIDI2KSAqIHM7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlZWY4JztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzMzNDE1NSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICBjdHguZmlsbFJlY3QoY3ggLSBNYXRoLmFicyhibGFkZVcpLCBpbXBZIC0gNSAqIHMsIE1hdGguYWJzKGJsYWRlVykgKiAyLCAxMCAqIHMpO1xuICAgIGN0eC5zdHJva2VSZWN0KGN4IC0gTWF0aC5hYnMoYmxhZGVXKSwgaW1wWSAtIDUgKiBzLCBNYXRoLmFicyhibGFkZVcpICogMiwgMTAgKiBzKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7IC8vIGVuZCB2ZXNzZWwgY2xpcFxuXG4gICAgLy8gVG9wIE1vdG9yIEhvdXNpbmcgZm9yIFN0aXJyZXJcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI5M2InO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjN2RkM2ZjJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICB0aGlzLnJvdW5kUmVjdChjeCAtIDE4ICogcywgeSAtIDI4ICogcywgMzYgKiBzLCAyNiAqIHMsIDYgKiBzKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNlMmVlZjgnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDksIE1hdGgucm91bmQoMTAgKiBzKSl9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnTS0xMDEnLCBjeCwgeSAtIDEyICogcyk7XG5cbiAgICAvLyBWZXNzZWwgVGl0bGUgJiBMaXZlIExldmVsIFJlYWRvdXRcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDExLCBNYXRoLnJvdW5kKDEzICogcykpfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC5maWxsVGV4dCgnQ1NUUi0xMDEgKDEwLDAwMCBMKScsIGN4LCB5ICsgMjAgKiBzKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3LCAxNSwgMjgsIDAuNzgpJztcbiAgICB0aGlzLnJvdW5kUmVjdChjeCAtIDQ4ICogcywgeSArIGggLSA0NiAqIHMsIDk2ICogcywgMjAgKiBzLCA1ICogcyk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUudm9sdW1lID4gOTIwMCB8fCBzdGF0ZS52b2x1bWUgPCAxODAwID8gJyNmODcxNzEnIDogJyNlMmVlZjgnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgubWF4KDEwLCBNYXRoLnJvdW5kKDExICogcykpfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC5maWxsVGV4dChgTFZMOiAke01hdGgucm91bmQoc3RhdGUudm9sdW1lKS50b0xvY2FsZVN0cmluZygpfSBMYCwgY3gsIHkgKyBoIC0gMzIgKiBzKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb29sYW50UHVtcCh4OiBudW1iZXIsIHk6IG51bWJlciwgcjogbnVtYmVyLCBzdGF0ZTogUmVhY3RvclN0YXRlLCBzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgaWYgKHN0YXRlLmNsb2dBY3RpdmUpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4ocGVyZm9ybWFuY2Uubm93KCkgKiAwLjAxMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNDgsIDExMywgMTEzLCAkezAuNCArIHB1bHNlICogMC42fSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHgsIHksIHIgKyA4ICogcywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5jbG9nQWN0aXZlID8gJyM3ZjFkMWQnIDogJyMwZjI5NDInO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmNsb2dBY3RpdmUgPyAnI2Y4NzE3MScgOiAnIzM4YmRmOCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyh4LCB5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBSb3RvciBibGFkZXNcbiAgICBjdHgudHJhbnNsYXRlKHgsIHkpO1xuICAgIGN0eC5yb3RhdGUodGhpcy5wdW1wQW5nbGUpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmNsb2dBY3RpdmUgPyAnI2ZjYTVhNScgOiAnIzY3ZThmOSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY3R4LnJvdGF0ZShNYXRoLlBJIC8gMik7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbyhyICogMC42OCwgMCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBQdW1wIGxhYmVsXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5tYXgoOSwgTWF0aC5yb3VuZCgxMCAqIHMpKX1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUuY2xvZ0FjdGl2ZSA/ICcjZmNhNWE1JyA6ICcjN2RkM2ZjJztcbiAgICBjdHguZmlsbFRleHQoc3RhdGUuY2xvZ0FjdGl2ZSA/ICdDTE9HR0VEISBUQVAgVE8gRkxVU0gnIDogJ0NPT0xBTlQgUFVNUCcsIHgsIHkgKyByICsgMTUgKiBzKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VmVudFZhbHZlKHg6IG51bWJlciwgeTogbnVtYmVyLCBzdGF0ZTogUmVhY3RvclN0YXRlLCBzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5jb250cm9scy52ZW50T3BlbiA/ICcjOWEzNDEyJyA6ICcjMWUyOTNiJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5jb250cm9scy52ZW50T3BlbiA/ICcjZmI5MjNjJyA6ICcjOTRhZWM5JztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICB0aGlzLnJvdW5kUmVjdCh4IC0gMjQgKiBzLCB5IC0gMTMgKiBzLCA0OCAqIHMsIDI2ICogcywgNiAqIHMpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtNYXRoLm1heCg5LCBNYXRoLnJvdW5kKDEwICogcykpfXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoc3RhdGUuY29udHJvbHMudmVudE9wZW4gPyAnVkVOVElORycgOiAnUFJWLTEnLCB4LCB5ICsgNCAqIHMpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdMaXZlU2NoZW1hdGljR2F1Z2VzKGN4OiBudW1iZXIsIHk6IG51bWJlciwgc3RhdGU6IFJlYWN0b3JTdGF0ZSwgczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgZm9udFN6ID0gTWF0aC5tYXgoOS41LCBNYXRoLnJvdW5kKDEwLjUgKiBzKSk7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHtmb250U3p9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG5cbiAgICBjb25zdCBtYiA9IE1hdGgucm91bmQoc3RhdGUubWFzc0JhbGFuY2VEZWx0YSk7XG4gICAgY29uc3QgbWJWYWwgPSBgJHttYiA+PSAwID8gJysnIDogJyd9JHttYn0gTC9tIChcdTAzQzQgJHtzdGF0ZS5yZXNpZGVuY2VUaW1lLnRvRml4ZWQoMSl9bSlgO1xuICAgIGNvbnN0IGhlYXQgPSBNYXRoLnJvdW5kKHN0YXRlLmhlYXRHZW5lcmF0ZWQpO1xuICAgIGNvbnN0IGNvb2wgPSBNYXRoLnJvdW5kKHN0YXRlLmNvb2xpbmdSZW1vdmVkKTtcbiAgICBjb25zdCBlYlZhbCA9IGAke2hlYXR9IGtXIHZzICR7Y29vbH0ga1dgO1xuXG4gICAgY29uc3QgbGFiZWxXID0gY3R4Lm1lYXN1cmVUZXh0KCdIRUFUL0NPT0w6ICcpLndpZHRoO1xuICAgIGNvbnN0IHZhbFcgPSBNYXRoLm1heChjdHgubWVhc3VyZVRleHQobWJWYWwpLndpZHRoLCBjdHgubWVhc3VyZVRleHQoZWJWYWwpLndpZHRoKTtcbiAgICBjb25zdCBwYWRYID0gMTA7XG4gICAgY29uc3QgcGFuZWxXID0gTWF0aC5tYXgoMTk1LCBsYWJlbFcgKyB2YWxXICsgcGFkWCAqIDIgKyA0KTtcbiAgICBjb25zdCBwYW5lbEggPSBNYXRoLm1heCgzNiwgNDIgKiBzKTtcbiAgICBjb25zdCB4ID0gY3ggLSBwYW5lbFcgKiAwLjMyO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEwLCAyMSwgMzgsIDAuOSknO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4zOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgdGhpcy5yb3VuZFJlY3QoeCwgeSAtIHBhbmVsSCAvIDIsIHBhbmVsVywgcGFuZWxILCA4ICogcyk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGNvbnN0IHZhbFggPSB4ICsgcGFkWCArIGxhYmVsVztcbiAgICBjb25zdCByb3cxWSA9IHkgLSBwYW5lbEggKiAwLjE0O1xuICAgIGNvbnN0IHJvdzJZID0geSArIHBhbmVsSCAqIDAuMjg7XG5cbiAgICAvLyBNYXNzIEJhbGFuY2UgTGluZVxuICAgIGNvbnN0IG1iQ29sb3IgPSBNYXRoLmFicyhtYikgPD0gMTUgPyAnIzM0ZDM5OScgOiAnI2ZiYmYyNCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhZWM5JztcbiAgICBjdHguZmlsbFRleHQoJ01BU1MgQkFMOicsIHggKyBwYWRYLCByb3cxWSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IG1iQ29sb3I7XG4gICAgY3R4LmZpbGxUZXh0KG1iVmFsLCB2YWxYLCByb3cxWSk7XG5cbiAgICAvLyBFbmVyZ3kgQmFsYW5jZSBMaW5lXG4gICAgY29uc3QgZWJDb2xvciA9IGhlYXQgLSBjb29sID4gNDUgPyAnI2Y4NzE3MScgOiAnIzM4YmRmOCc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhZWM5JztcbiAgICBjdHguZmlsbFRleHQoJ0hFQVQvQ09PTDonLCB4ICsgcGFkWCwgcm93MlkpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBlYkNvbG9yO1xuICAgIGN0eC5maWxsVGV4dChlYlZhbCwgdmFsWCwgcm93MlkpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KHg6IG51bWJlciwgeTogbnVtYmVyLCB3OiBudW1iZXIsIGg6IG51bWJlciwgcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgcnIgPSBNYXRoLm1pbihyLCB3IC8gMiwgaCAvIDIpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByciwgeSk7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5LCB4ICsgdywgeSArIGgsIHJyKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcnIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcnIpO1xuICAgIGN0eC5hcmNUbyh4LCB5LCB4ICsgdywgeSwgcnIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdEVudHJ5LCBDb25jZXB0SWQsIFR1dG9yaWFsU3RlcERlZiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRFbnRyeT4gPSB7XG4gIHNjYWxlX3VwOiB7XG4gICAgaWQ6ICdzY2FsZV91cCcsXG4gICAgdGFnOiAnU2NhbGUtVXAgUGh5c2ljcycsXG4gICAgdGl0bGU6ICdXaHkgMTAsMDAwIExpdGVycyBPdmVyaGVhdHMgRmFzdGVyIFRoYW4gYSBCZWFrZXInLFxuICAgIGJvZHk6XG4gICAgICAnSW4gYSBzbWFsbCBnbGFzcyBiZWFrZXIgb24gYSBsYWIgZGVzaywgaGVhdCBlc2NhcGVzIGVhc2lseSB0aHJvdWdoIHRoZSB3YWxscy4gV2hlbiB5b3Ugc2NhbGUgdXAgdG8gYSAxMCwwMDAtbGl0ZXIgZmFjdG9yeSB2YXQsIHRoZSBsaXF1aWQgdm9sdW1lIGdyb3dzIG11Y2ggZmFzdGVyIHRoYW4gdGhlIG91dHNpZGUgd2FsbCBhcmVhISBCZWNhdXNlIHRoZXJlIGlzIGxlc3Mgd2FsbCBzdXJmYWNlIHBlciBsaXRlciBvZiBjaGVtaWNhbCwgaGVhdCBnZXRzIHRyYXBwZWQgaW5zaWRlXHUyMDE0c28gZW5naW5lZXJzIHdyYXAgdGhlIHRhbmsgaW4gYSBwcmVzc3VyaXplZCBDb29saW5nIEphY2tldC4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdUaGlzIGlzIGNhbGxlZCB0aGUgU3VyZmFjZS1BcmVhLXRvLVZvbHVtZSBSYXRpby4gUmVhbCBjaGVtaWNhbCBwbGFudHMgY2Fubm90IHNpbXBseSBidWlsZCBhIGdpYW50IGNvcHkgb2YgYSBsYWIgZmxhc2tcdTIwMTR0aGV5IG11c3QgZGVzaWduIGFjdGl2ZSBjb29saW5nIGphY2tldHMsIGJhZmZsZXMsIGFuZCBzZW5zb3JzIHRvIHByZXZlbnQgbWVsdGRvd25zLicsXG4gICAgc2hvcnREZWY6ICdCaWcgdGFua3MgaG9sZCB3YXkgbW9yZSBoZWF0IHBlciB1bml0IG9mIHdhbGwgYXJlYSB0aGFuIHNtYWxsIGxhYiBiZWFrZXJzLCBzbyB0aGV5IG5lZWQgYWN0aXZlIGNvb2xpbmcgamFja2V0cy4nXG4gIH0sXG4gIG1hc3NfYmFsYW5jZToge1xuICAgIGlkOiAnbWFzc19iYWxhbmNlJyxcbiAgICB0YWc6ICdDb3JlIFByaW5jaXBsZScsXG4gICAgdGl0bGU6ICdNYXNzIEJhbGFuY2U6IFdoYXQgR29lcyBJbiBNdXN0IENvbWUgT3V0JyxcbiAgICBib2R5OlxuICAgICAgJ0EgQ29udGludW91cyBTdGlycmVkLVRhbmsgUmVhY3RvciAoQ1NUUikgcnVucyBub24tc3RvcC4gSWYgUmVhY3RhbnQgSW5mbG93IGlzIGhpZ2hlciB0aGFuIE91dGZsb3csIHRoZSB0YW5rIGZpbGxzIHVwIGFuZCByaXNrcyBvdmVyZmxvd2luZy4gSWYgT3V0ZmxvdyBpcyBoaWdoZXIgdGhhbiBJbmZsb3csIHRoZSB0YW5rIGRyYWlucyBkcnkhIEtlZXBpbmcgSW5mbG93IGVxdWFsIHRvIE91dGZsb3cgYWNoaWV2ZXMgU3RlYWR5LVN0YXRlIE1hc3MgQmFsYW5jZS4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdDaGVtaWNhbCBlbmdpbmVlcnMgd3JpdGUgdGhpcyBhczogSW4gXHUyMjEyIE91dCA9IEFjY3VtdWxhdGlvbi4gQXQgc3RlYWR5IHN0YXRlLCBhY2N1bXVsYXRpb24gaXMgemVybyBzbyB0aGUgZmFjdG9yeSBwcm9kdWNlcyBzdGVhZHksIHJlbGlhYmxlIGJhdGNoZXMgMjQvNy4nLFxuICAgIHNob3J0RGVmOiAnTWF0Y2hpbmcgUmVhY3RhbnQgSW5mbG93IHRvIFByb2R1Y3QgT3V0ZmxvdyBrZWVwcyB0aGUgMTAsMDAwTCB0YW5rIGxldmVsIHN0ZWFkeSB3aXRob3V0IG92ZXJmbG93aW5nIG9yIHJ1bm5pbmcgZHJ5LidcbiAgfSxcbiAgcmVzaWRlbmNlX3RpbWU6IHtcbiAgICBpZDogJ3Jlc2lkZW5jZV90aW1lJyxcbiAgICB0YWc6ICdSZWFjdGlvbiBUaW1pbmcnLFxuICAgIHRpdGxlOiAnUmVzaWRlbmNlIFRpbWU6IEdpdmluZyBNb2xlY3VsZXMgVGltZSB0byBSZWFjdCcsXG4gICAgYm9keTpcbiAgICAgICdSZXNpZGVuY2UgVGltZSAoXHUwM0M0KSBpcyB0aGUgYXZlcmFnZSBudW1iZXIgb2YgbWludXRlcyBlYWNoIGRyb3Agb2YgY2hlbWljYWwgc3BlbmRzIGluc2lkZSB0aGUgcmVhY3RvciBiZWZvcmUgZmxvd2luZyBvdXQuIEZvcm11bGE6IFZvbHVtZSBcdTAwRjcgRmxvdyBSYXRlLiBJZiBjaGVtaWNhbHMgcnVzaCB0aHJvdWdoIHRvbyBmYXN0LCB0aGV5IGxlYXZlIGJlZm9yZSB0dXJuaW5nIGludG8gOTglIHB1cmUgcHJvZHVjdCEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdQaGFybWFjZXV0aWNhbCBhbmQgY2xlYW4tZnVlbCBwbGFudHMgY2FyZWZ1bGx5IHR1bmUgcmVzaWRlbmNlIHRpbWUgc28gZXZlcnkgZHJvcCByZWFjdHMgY29tcGxldGVseSB3aXRob3V0IHdhc3RpbmcgZW5lcmd5IG9yIGZhY3RvcnkgaG91cnMuJyxcbiAgICBzaG9ydERlZjogJ0F2ZXJhZ2UgdGltZSAoVm9sdW1lIFx1MDBGNyBPdXRmbG93KSBjaGVtaWNhbHMgc3RheSBpbnNpZGUgdGhlIHZhdCB0byBmaW5pc2ggcmVhY3RpbmcgaW50byBwdXJlIHByb2R1Y3QuJ1xuICB9LFxuICBjYXRhbHlzdDoge1xuICAgIGlkOiAnY2F0YWx5c3QnLFxuICAgIHRhZzogJ1JlYWN0aW9uIENoZW1pc3RyeScsXG4gICAgdGl0bGU6ICdUaGUgQ2F0YWx5c3QgQmVkJyxcbiAgICBib2R5OlxuICAgICAgJ0EgY2F0YWx5c3QgaXMgYSBzcGVjaWFsIG1hdGVyaWFsIHNpdHRpbmcgYXQgdGhlIGJvdHRvbSBvZiB0aGUgcmVhY3RvciB0aGF0IHNwZWVkcyB1cCB0aGUgY2hlbWljYWwgcmVhY3Rpb24gd2l0aG91dCBnZXR0aW5nIHVzZWQgdXAgaXRzZWxmLiBXYXJtaW5nIHRoZSBDYXRhbHlzdCBCZWQgYm9vc3RzIHByb2R1Y3QgcHVyaXR5IHRvd2FyZCA5OCVcdTIwMTRidXQgZmFzdGVyIHJlYWN0aW9ucyBhbHNvIHJlbGVhc2UgbW9yZSBoZWF0IScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0NhdGFseXN0cyBhcmUgdXNlZCBpbiBldmVyeXRoaW5nIGZyb20gY2FyIGNhdGFseXRpYyBjb252ZXJ0ZXJzIChjbGVhbmluZyBleGhhdXN0KSB0byBtYWtpbmcgZmVydGlsaXplciwgbWVkaWNpbmUsIGFuZCByZWN5Y2xhYmxlIHBsYXN0aWNzLicsXG4gICAgc2hvcnREZWY6ICdBIGhlbHBlciBzdXJmYWNlIHRoYXQgc3BlZWRzIHVwIGNoZW1pY2FsIHJlYWN0aW9ucyBzbyB5b3UgY2FuIGhpdCA5OCUgcHVyaXR5IGF0IHNhZmVyIHRlbXBlcmF0dXJlcy4nXG4gIH0sXG4gIGV4b3RoZXJtaWNfcnVuYXdheToge1xuICAgIGlkOiAnZXhvdGhlcm1pY19ydW5hd2F5JyxcbiAgICB0YWc6ICdTYWZldHkgV2FybmluZycsXG4gICAgdGl0bGU6ICdFeG90aGVybWljIFRoZXJtYWwgUnVuYXdheSEnLFxuICAgIGJvZHk6XG4gICAgICAnVGhpcyByZWFjdGlvbiBpcyBleG90aGVybWljXHUyMDE0aXQgcmVsZWFzZXMgaGVhdCBhcyBjaGVtaWNhbHMgYm9uZC4gSWYgdGhlIGNvcmUgZ2V0cyB0b28gaG90IChhYm92ZSAyMTBcdTAwQjBDKSwgdGhlIGhlYXQgc3BlZWRzIHVwIHRoZSByZWFjdGlvbiwgd2hpY2ggY3JlYXRlcyBFVkVOIE1PUkUgaGVhdCEgVGhhdCBydW5hd2F5IGZlZWRiYWNrIGxvb3Agc3Bpa2VzIHByZXNzdXJlIGZhc3QuIENyYW5rIHVwIENvb2xpbmcgSmFja2V0IGZsb3cgb3IgcHVsbCB0aGUgVmVudCBMZXZlciBpbW1lZGlhdGVseSEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdQcmV2ZW50aW5nIHRoZXJtYWwgcnVuYXdheSBpcyB0aGUgIzEgc2FmZXR5IGpvYiBvZiBhIHByb2Nlc3MgZW5naW5lZXIuIFBsYW50cyB1c2UgYXV0b21hdGVkIGFsYXJtcywgY29vbGluZyBsb29wcywgYW5kIHByZXNzdXJlIHJlbGllZiB2YWx2ZXMgKFBSVnMpIGFzIGJhY2t1cCBsYXllcnMgb2Ygc2FmZXR5LicsXG4gICAgc2hvcnREZWY6ICdBIGRhbmdlcm91cyBjaGFpbiByZWFjdGlvbiB3aGVyZSBoZWF0IHNwZWVkcyB1cCB0aGUgcmVhY3Rpb24sIGNyZWF0aW5nIGV2ZW4gbW9yZSBoZWF0IGFuZCBwcmVzc3VyZS4nXG4gIH0sXG4gIGNvb2xhbnRfY2xvZzoge1xuICAgIGlkOiAnY29vbGFudF9jbG9nJyxcbiAgICB0YWc6ICdFbWVyZ2VuY3kgRXZlbnQnLFxuICAgIHRpdGxlOiAnQ29vbGFudCBQdW1wIENsb2cgJiBNYW51YWwgUmVsaWVmIFZhbHZlcycsXG4gICAgYm9keTpcbiAgICAgICdNaW5lcmFsIHNjYWxlIGp1c3QgY2xvZ2dlZCB0aGUgQ29vbGFudCBQdW1wISBDb2xkIHdhdGVyIGNhbiBiYXJlbHkgcmVhY2ggdGhlIGNvb2xpbmcgamFja2V0LCBzbyB0ZW1wZXJhdHVyZSBhbmQgcHJlc3N1cmUgYXJlIHNwaWtpbmcuIFB1bGwgdGhlIFZFTlQgTEVWRVIgdG8gc2FmZWx5IHJlbGVhc2Ugc3RlYW0gcHJlc3N1cmUsIGFuZCBoaXQgRkxVU0ggUFVNUCAob3IgY2xpY2sgdGhlIGZsYXNoaW5nIHJlZCBwdW1wIG9uIHRoZSBkaWFncmFtKSB0byBjbGVhciB0aGUgY2xvZyEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdJbmR1c3RyaWFsIGNvb2xpbmcgcGlwZXMgYnVpbGQgdXAgcnVzdCBhbmQgbWluZXJhbCBzY2FsZSBvdmVyIHRpbWUuIE9wZXJhdG9ycyBtb25pdG9yIHB1bXAgZmxvdyBnYXVnZXMgYW5kIHVzZSBtYW51YWwgcHJlc3N1cmUgcmVsaWVmIHZhbHZlcyAoUFJWcykgYW5kIGJhY2tmbHVzaCBjeWNsZXMgdG8gc3RheSBzYWZlLicsXG4gICAgc2hvcnREZWY6ICdCbG9ja2VkIGNvb2xpbmcgcGlwZXMgc3RhcnZlIHRoZSBqYWNrZXQgb2YgY29sZCB3YXRlci4gVmVudCBwcmVzc3VyZSB3aXRoIHRoZSBQUlYgbGV2ZXIgYW5kIGZsdXNoIHRoZSBwdW1wIHRvIHJlY292ZXIuJ1xuICB9LFxuICBwdXJpdHlfc3VyZ2U6IHtcbiAgICBpZDogJ3B1cml0eV9zdXJnZScsXG4gICAgdGFnOiAnTWFzdGVyeSBCb251cycsXG4gICAgdGl0bGU6ICdTdGFiaWxpemF0aW9uIEJvbnVzOiBIaWdoLUdyYWRlIFlpZWxkIFN1cmdlIScsXG4gICAgYm9keTpcbiAgICAgICdBd2Vzb21lIGVuZ2luZWVyaW5nISBCeSBzYWZlbHkgdmVudGluZyBwcmVzc3VyZSwgY2xlYXJpbmcgdGhlIGNsb2csIGFuZCBicmluZ2luZyB0aGUgb3ZlcmhlYXRpbmcgdmF0IGJhY2sgaW50byB0aGUgZ3JlZW4gem9uZSwgeW91IHByb3RlY3RlZCB0aGUgY2F0YWx5c3QgYmVkLiBUaGUgcmVhY3RvciByZXNwb25kcyB3aXRoIGEgdGVtcG9yYXJ5IFB1cml0eSBCb251cyBhbmQgMlx1MDBENyBIaWdoLUdyYWRlIFlpZWxkIFN1cmdlIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ1Ntb290aGx5IHJlY292ZXJpbmcgZnJvbSBhbiB1cHNldCB3aXRob3V0IHRyaWdnZXJpbmcgYW4gZW1lcmdlbmN5IHNodXRkb3duIHNhdmVzIGZhY3RvcmllcyBob3VycyBvZiBkb3dudGltZSBhbmQgcHJldmVudHMgd2FzdGVkIG9mZi1zcGVjIGNoZW1pY2FsIGJhdGNoZXMuJyxcbiAgICBzaG9ydERlZjogJ1JlY292ZXJpbmcgc2FmZWx5IGZyb20gYW4gb3ZlcmhlYXRpbmcgY3Jpc2lzIGVhcm5zIGEgdGVtcG9yYXJ5IHB1cml0eSBib29zdCBhbmQgZG91YmxlIEdyYWRlLUEgeWllbGQuJ1xuICB9XG59O1xuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcERlZltdID0gW1xuICB7XG4gICAgaWQ6ICdzdGVwX21hc3NfYmFsYW5jZScsXG4gICAgdGl0bGU6ICcxLiBCYWxhbmNlIEluZmxvdyAmIE91dGZsb3cnLFxuICAgIGJvZHk6XG4gICAgICAnV2VsY29tZSB0byB0aGUgMTAsMDAwTCBDU1RSISBSaWdodCBub3cgSW5mbG93IGlzIGhpZ2hlciB0aGFuIE91dGZsb3csIHNvIHRoZSB0YW5rIGlzIGZpbGxpbmcgdXAuIERyYWcgT3V0ZmxvdyB0byBtYXRjaCBJbmZsb3cgKHdpdGhpbiBcdTAwQjExNSBML21pbikgZm9yIFN0ZWFkeSBNYXNzIEJhbGFuY2UuJyxcbiAgICBnb2FsVGV4dDogJ0dvYWw6IE1hdGNoIE91dGZsb3cgY2xvc2UgdG8gSW5mbG93IChcdTAwQjExNSBML21pbiknLFxuICAgIGhpZ2hsaWdodENvbnRyb2w6ICdvdXRmbG93JyxcbiAgICBjaGVja0NvbXBsZXRlOiAocykgPT4gTWF0aC5hYnMocy5jb250cm9scy5pbmZsb3cgLSBzLmNvbnRyb2xzLm91dGZsb3cpIDw9IDE1XG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfY2F0YWx5c3QnLFxuICAgIHRpdGxlOiAnMi4gV2FybSBVcCB0aGUgQ2F0YWx5c3QgQmVkJyxcbiAgICBib2R5OlxuICAgICAgJ05vdyBsZXRcdTIwMTlzIGJvb3N0IHByb2R1Y3QgcHVyaXR5IHRvd2FyZCBvdXIgOTglIHRhcmdldCEgUmFpc2UgQ2F0YWx5c3QgVGVtcCB0byBhdCBsZWFzdCAxNzVcdTAwQjBDIHNvIHJlYWN0YW50cyBjb252ZXJ0IHF1aWNrbHkgaW5zaWRlIHRoZSBzdGlycmVkIHZhdC4nLFxuICAgIGdvYWxUZXh0OiAnR29hbDogU2V0IENhdGFseXN0IFRlbXAgdG8gMTc1XHUwMEIwQyBvciBoaWdoZXInLFxuICAgIGhpZ2hsaWdodENvbnRyb2w6ICdjYXRhbHlzdCcsXG4gICAgY2hlY2tDb21wbGV0ZTogKHMpID0+IHMuY29udHJvbHMuY2F0YWx5c3RUZW1wID49IDE3NVxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGVwX2Nvb2xpbmcnLFxuICAgIHRpdGxlOiAnMy4gT3BlbiB0aGUgQ29vbGluZyBKYWNrZXQnLFxuICAgIGJvZHk6XG4gICAgICAnQmVjYXVzZSB0aGlzIDEwLDAwMEwgZmFjdG9yeSB2YXQgdHJhcHMgZmFyIG1vcmUgaGVhdCB0aGFuIGEgdGFibGV0b3AgYmVha2VyLCB0aGUgZXhvdGhlcm1pYyByZWFjdGlvbiBpcyBoZWF0aW5nIHVwISBSYWlzZSBDb29saW5nIEphY2tldCBmbG93IHRvIGF0IGxlYXN0IDY1JSB0byBob2xkIGEgc2FmZSBncmVlbiB0ZW1wZXJhdHVyZS4nLFxuICAgIGdvYWxUZXh0OiAnR29hbDogUmFpc2UgQ29vbGluZyBKYWNrZXQgdG8gNjUlIG9yIGhpZ2hlcicsXG4gICAgaGlnaGxpZ2h0Q29udHJvbDogJ2Nvb2xhbnQnLFxuICAgIGNoZWNrQ29tcGxldGU6IChzKSA9PiBzLmNvbnRyb2xzLmNvb2xhbnRGbG93ID49IDY1XG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfcHVyaXR5JyxcbiAgICB0aXRsZTogJzQuIEhpdCA5OCUgUHJvZHVjdCBQdXJpdHkhJyxcbiAgICBib2R5OlxuICAgICAgJ1dhdGNoIHRoZSBQdXJpdHkgZ2F1Z2UgYXQgdGhlIHRvcCEgS2VlcCB0YW5rIHZvbHVtZSBzdGVhZHkgKGFyb3VuZCA2LDAwMFx1MjAxMzgsMDAwIEwpLCBSZXNpZGVuY2UgVGltZSBuZWFyIDIyXHUyMDEzMzIgbWluLCBhbmQgY29yZSB0ZW1wIGluIHRoZSBncmVlbiB6b25lIHVudGlsIFB1cml0eSByZWFjaGVzIDk4LjAlLicsXG4gICAgZ29hbFRleHQ6ICdHb2FsOiBSZWFjaCA5OC4wJSBQdXJpdHkgc2FmZWx5IChDb3JlIFRlbXAgPCAyMTBcdTAwQjBDKScsXG4gICAgaGlnaGxpZ2h0Q29udHJvbDogJ2luZmxvdycsXG4gICAgY2hlY2tDb21wbGV0ZTogKHMpID0+IHMucHVyaXR5ID49IDk4LjAgJiYgcy5jb3JlVGVtcCA8IDIxMFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGVwX2VtZXJnZW5jeScsXG4gICAgdGl0bGU6ICc1LiBUZXN0IHRoZSBNYW51YWwgVmVudCBMZXZlcicsXG4gICAgYm9keTpcbiAgICAgICdMYXN0IHNhZmV0eSBjaGVjayBiZWZvcmUgbGl2ZSBvcGVyYXRpb25zOiBpZiBhIGNvb2xhbnQgcHVtcCBldmVyIGNsb2dzLCBwdWxsIHRoZSBWRU5UIExFVkVSIHRvIHJlbGVhc2Ugc3RlYW0gcHJlc3N1cmUgc2FmZWx5LCB0aGVuIHByZXNzIEZMVVNIIFBVTVAuIFB1bGwgYW5kIHJlbGVhc2UgdGhlIFZlbnQgTGV2ZXIgb25jZSB0byBiZWdpbiB5b3VyIHNoaWZ0IScsXG4gICAgZ29hbFRleHQ6ICdHb2FsOiBDbGljay9UYXAgUFVMTCBWRU5UIExFVkVSIG9uY2UgdG8gdGVzdCBpdCcsXG4gICAgaGlnaGxpZ2h0Q29udHJvbDogJ3ZlbnQnLFxuICAgIGNoZWNrQ29tcGxldGU6IChzKSA9PiBzLmNvbnRyb2xzLnZlbnRPcGVuXG4gIH1cbl07XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0SWQsIENvbnRyb2xTZXR0aW5ncywgUmVhY3RvclN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vY29uY2VwdHMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUNhbGxiYWNrcyB7XG4gIG9uQ29uY2VwdFRyaWdnZXI6IChpZDogQ29uY2VwdElkKSA9PiB2b2lkO1xuICBvbkNsb2dTdGFydDogKCkgPT4gdm9pZDtcbiAgb25DbG9nQ2xlYXJlZDogKCkgPT4gdm9pZDtcbiAgb25QdXJpdHlUYXJnZXRIaXQ6ICgpID0+IHZvaWQ7XG4gIG9uU3VyZ2VUcmlnZ2VyZWQ6ICgpID0+IHZvaWQ7XG4gIG9uQWxhcm1UaWNrOiAoKSA9PiB2b2lkO1xuICBvbkdhbWVPdmVyOiAoc3RhdGU6IFJlYWN0b3JTdGF0ZSkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbEFkdmFuY2U6IChzdGVwOiBudW1iZXIsIGNvbXBsZXRlZEFsbDogYm9vbGVhbikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxDb250cm9scyh0dXRvcmlhbDogYm9vbGVhbik6IENvbnRyb2xTZXR0aW5ncyB7XG4gIGlmICh0dXRvcmlhbCkge1xuICAgIHJldHVybiB7XG4gICAgICBpbmZsb3c6IDI1MCxcbiAgICAgIG91dGZsb3c6IDE4MCwgLy8gSW50ZW50aW9uYWwgbWlzbWF0Y2ggZm9yIFN0ZXAgMSAoTWFzcyBCYWxhbmNlKVxuICAgICAgY2F0YWx5c3RUZW1wOiAxMzUsXG4gICAgICBjb29sYW50RmxvdzogNDAsXG4gICAgICB2ZW50T3BlbjogZmFsc2UsXG4gICAgICBmbHVzaGluZ1B1bXA6IGZhbHNlXG4gICAgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIGluZmxvdzogMjQwLFxuICAgIG91dGZsb3c6IDI0MCxcbiAgICBjYXRhbHlzdFRlbXA6IDE2NSxcbiAgICBjb29sYW50RmxvdzogNTgsXG4gICAgdmVudE9wZW46IGZhbHNlLFxuICAgIGZsdXNoaW5nUHVtcDogZmFsc2VcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxTdGF0ZShoaWdoU2NvcmUgPSAwLCB0dXRvcmlhbCA9IHRydWUpOiBSZWFjdG9yU3RhdGUge1xuICBjb25zdCBjb250cm9scyA9IGNyZWF0ZUluaXRpYWxDb250cm9scyh0dXRvcmlhbCk7XG4gIHJldHVybiB7XG4gICAgc2NyZWVuOiAndGl0bGUnLFxuICAgIHBhdXNlZDogZmFsc2UsXG4gICAgdHV0b3JpYWxBY3RpdmU6IHR1dG9yaWFsLFxuICAgIHR1dG9yaWFsU3RlcDogMCxcbiAgICB2b2x1bWU6IDY1MDAsXG4gICAgY29yZVRlbXA6IDEzMixcbiAgICBwcmVzc3VyZTogMi42LFxuICAgIHB1cml0eTogODguNSxcbiAgICByZXNpZGVuY2VUaW1lOiA2NTAwIC8gY29udHJvbHMub3V0ZmxvdyxcbiAgICBtYXNzQmFsYW5jZURlbHRhOiBjb250cm9scy5pbmZsb3cgLSBjb250cm9scy5vdXRmbG93LFxuICAgIGhlYXRHZW5lcmF0ZWQ6IDE5MCxcbiAgICBjb29saW5nUmVtb3ZlZDogMTg1LFxuICAgIGludGVncml0eTogMTAwLFxuICAgIGNsb2dBY3RpdmU6IGZhbHNlLFxuICAgIGNsb2dTZXZlcml0eTogMCxcbiAgICBjbG9nRmx1c2hQcm9ncmVzczogMCxcbiAgICBuZXh0Q2xvZ1RpbWVyOiAyMixcbiAgICB3YXNPdmVyaGVhdGluZzogZmFsc2UsXG4gICAgc3VyZ2VUaW1lcjogMCxcbiAgICBzY29yZTogMCxcbiAgICBoaWdoU2NvcmUsXG4gICAgeWllbGRLZzogMCxcbiAgICBzdGVhZHlTdGF0ZVNlY29uZHM6IDAsXG4gICAgdG90YWxTZWNvbmRzOiAwLFxuICAgIGNsb2dzU3RhYmlsaXplZDogMCxcbiAgICBzaGlmdFN0YWdlOiAxLFxuICAgIHNodXRkb3duQ2F1c2U6ICcnLFxuICAgIHNodXRkb3duVGlwOiAnJyxcbiAgICBjb250cm9sc1xuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgUmVhY3RvclNpbXVsYXRpb24ge1xuICBzdGF0ZTogUmVhY3RvclN0YXRlO1xuICBwcml2YXRlIGNiOiBTaW1DYWxsYmFja3M7XG4gIHByaXZhdGUgc2VlbkNvbmNlcHRzID0gbmV3IFNldDxDb25jZXB0SWQ+KCk7XG4gIHByaXZhdGUgcHVyaXR5Q2hpbWVSZWFkeSA9IHRydWU7XG4gIHByaXZhdGUgYWxhcm1Db29sZG93biA9IDA7XG4gIHByaXZhdGUgc3RlcERvbmVEZWxheSA9IDA7XG4gIHByaXZhdGUgc2NhbGVVcFRpbWVyID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYjogU2ltQ2FsbGJhY2tzLCBoaWdoU2NvcmUgPSAwKSB7XG4gICAgdGhpcy5jYiA9IGNiO1xuICAgIHRoaXMuc3RhdGUgPSBjcmVhdGVJbml0aWFsU3RhdGUoaGlnaFNjb3JlLCB0cnVlKTtcbiAgfVxuXG4gIHNldFNlZW5Db25jZXB0cyhsaXN0OiBDb25jZXB0SWRbXSk6IHZvaWQge1xuICAgIHRoaXMuc2VlbkNvbmNlcHRzID0gbmV3IFNldChsaXN0KTtcbiAgfVxuXG4gIGdldFNlZW5Db25jZXB0cygpOiBDb25jZXB0SWRbXSB7XG4gICAgcmV0dXJuIEFycmF5LmZyb20odGhpcy5zZWVuQ29uY2VwdHMpO1xuICB9XG5cbiAgcmVzZXQod2l0aFR1dG9yaWFsOiBib29sZWFuLCBoaWdoU2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUgPSBjcmVhdGVJbml0aWFsU3RhdGUoaGlnaFNjb3JlLCB3aXRoVHV0b3JpYWwpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucHVyaXR5Q2hpbWVSZWFkeSA9IHRydWU7XG4gICAgdGhpcy5hbGFybUNvb2xkb3duID0gMDtcbiAgICB0aGlzLnN0ZXBEb25lRGVsYXkgPSAwO1xuICAgIHRoaXMuc2NhbGVVcFRpbWVyID0gMDtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbmNlcHRPbmNlKGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zZWVuQ29uY2VwdHMuaGFzKGlkKSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKGlkKTtcbiAgICB0aGlzLmNiLm9uQ29uY2VwdFRyaWdnZXIoaWQpO1xuICB9XG5cbiAgdHJpZ2dlckNsb2dOb3coKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKHMuY2xvZ0FjdGl2ZSB8fCBzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgcy5jbG9nQWN0aXZlID0gdHJ1ZTtcbiAgICBzLmNsb2dTZXZlcml0eSA9IHMuc2hpZnRTdGFnZSA9PT0gMSA/IDAuNzYgOiBzLnNoaWZ0U3RhZ2UgPT09IDIgPyAwLjg0IDogMC45O1xuICAgIHMuY2xvZ0ZsdXNoUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuY2Iub25DbG9nU3RhcnQoKTtcbiAgICB0aGlzLnRyaWdnZXJDb25jZXB0T25jZSgnY29vbGFudF9jbG9nJyk7XG4gIH1cblxuICBwdWxzZUZsdXNoUHVtcChhbW91bnQgPSAwLjQyKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKCFzLmNsb2dBY3RpdmUpIHJldHVybjtcbiAgICBzLmNsb2dGbHVzaFByb2dyZXNzID0gTWF0aC5taW4oMSwgcy5jbG9nRmx1c2hQcm9ncmVzcyArIGFtb3VudCk7XG4gICAgaWYgKHMuY2xvZ0ZsdXNoUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgdGhpcy5maW5pc2hDbG9nQ2xlYXIoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaENsb2dDbGVhcigpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBzLmNsb2dBY3RpdmUgPSBmYWxzZTtcbiAgICBzLmNsb2dTZXZlcml0eSA9IDA7XG4gICAgcy5jbG9nRmx1c2hQcm9ncmVzcyA9IDA7XG4gICAgcy5jb250cm9scy5mbHVzaGluZ1B1bXAgPSBmYWxzZTtcbiAgICBzLm5leHRDbG9nVGltZXIgPSBNYXRoLm1heCgyNCwgMzggLSBzLnNoaWZ0U3RhZ2UgKiA0KTtcbiAgICB0aGlzLmNiLm9uQ2xvZ0NsZWFyZWQoKTtcbiAgfVxuXG4gIHNraXBUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICBjb25zdCBzID0gdGhpcy5zdGF0ZTtcbiAgICBpZiAoIXMudHV0b3JpYWxBY3RpdmUpIHJldHVybjtcbiAgICBzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgcy50dXRvcmlhbFN0ZXAgPSBUVVRPUklBTF9TVEVQUy5sZW5ndGg7XG4gICAgcy5jb250cm9scy52ZW50T3BlbiA9IGZhbHNlO1xuICAgIHMubmV4dENsb2dUaW1lciA9IDE4O1xuICAgIHRoaXMuY2Iub25UdXRvcmlhbEFkdmFuY2Uocy50dXRvcmlhbFN0ZXAsIHRydWUpO1xuICB9XG5cbiAgYWR2YW5jZVR1dG9yaWFsTWFudWFsKCk6IHZvaWQge1xuICAgIGNvbnN0IHMgPSB0aGlzLnN0YXRlO1xuICAgIGlmICghcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIHMudHV0b3JpYWxTdGVwICs9IDE7XG4gICAgdGhpcy5zdGVwRG9uZURlbGF5ID0gMDtcbiAgICBpZiAocy50dXRvcmlhbFN0ZXAgPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICBzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICBzLmNvbnRyb2xzLnZlbnRPcGVuID0gZmFsc2U7XG4gICAgICBzLm5leHRDbG9nVGltZXIgPSAxNjtcbiAgICAgIHRoaXMuY2Iub25UdXRvcmlhbEFkdmFuY2Uocy50dXRvcmlhbFN0ZXAsIHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNiLm9uVHV0b3JpYWxBZHZhbmNlKHMudHV0b3JpYWxTdGVwLCBmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgaWYgKGR0IDw9IDApIHJldHVybjtcblxuICAgIC8vIEdlbnRsZSBpZGxlIGRlbW8gYW5pbWF0aW9uIG9uIFRpdGxlIHNjcmVlblxuICAgIGlmIChzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgcy50b3RhbFNlY29uZHMgKz0gZHQ7XG4gICAgICBzLmNvcmVUZW1wID0gMTc4ICsgTWF0aC5zaW4ocy50b3RhbFNlY29uZHMgKiAwLjcpICogMy41O1xuICAgICAgcy5wcmVzc3VyZSA9IDQuNiArIE1hdGguc2luKHMudG90YWxTZWNvbmRzICogMC45KSAqIDAuMjU7XG4gICAgICBzLnB1cml0eSA9IDk4LjQgKyBNYXRoLnNpbihzLnRvdGFsU2Vjb25kcyAqIDAuNSkgKiAwLjM7XG4gICAgICBzLnZvbHVtZSA9IDY4MDAgKyBNYXRoLnNpbihzLnRvdGFsU2Vjb25kcyAqIDAuNCkgKiAxODA7XG4gICAgICBzLnJlc2lkZW5jZVRpbWUgPSBzLnZvbHVtZSAvIDI0MDtcbiAgICAgIHMuaGVhdEdlbmVyYXRlZCA9IDM0NSArIE1hdGguc2luKHMudG90YWxTZWNvbmRzICogMC43KSAqIDEyO1xuICAgICAgcy5jb29saW5nUmVtb3ZlZCA9IDM0NSAtIE1hdGguc2luKHMudG90YWxTZWNvbmRzICogMC43KSAqIDEwO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHMucGF1c2VkKSByZXR1cm47XG5cbiAgICBjb25zdCBjID0gcy5jb250cm9scztcbiAgICBzLnRvdGFsU2Vjb25kcyArPSBkdDtcblxuICAgIC8vIFNoaWZ0IHByb2dyZXNzaW9uIChyZWFsLXdvcmxkIGNvbnRpbnVvdXMgcGxhbnQgc2NhbGluZylcbiAgICBpZiAoIXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIGlmIChzLnN0ZWFkeVN0YXRlU2Vjb25kcyA+PSA1NSkgcy5zaGlmdFN0YWdlID0gMztcbiAgICAgIGVsc2UgaWYgKHMuc3RlYWR5U3RhdGVTZWNvbmRzID49IDI1KSBzLnNoaWZ0U3RhZ2UgPSAyO1xuICAgICAgZWxzZSBzLnNoaWZ0U3RhZ2UgPSAxO1xuICAgIH1cblxuICAgIC8vIDEuIE1hc3MgQmFsYW5jZSAoZFYvZHQgPSBpbmZsb3cgLSBvdXRmbG93KVxuICAgIHMubWFzc0JhbGFuY2VEZWx0YSA9IGMuaW5mbG93IC0gYy5vdXRmbG93O1xuICAgIC8vIFNjYWxlIHRpbWUgc28gbGV2ZWwgdmlzaWJseSBtb3ZlcyB3aXRoaW4gc2Vjb25kc1xuICAgIGNvbnN0IGxldmVsUmF0ZSA9IHMubWFzc0JhbGFuY2VEZWx0YSAqIDIuMjtcbiAgICBzLnZvbHVtZSA9IE1hdGgubWF4KDQwMCwgTWF0aC5taW4oMTAwMDAsIHMudm9sdW1lICsgbGV2ZWxSYXRlICogZHQpKTtcblxuICAgIC8vIFJlc2lkZW5jZSB0aW1lIHRhdSA9IFZvbHVtZSAvIE91dGZsb3cgKG1pbnV0ZXMpXG4gICAgY29uc3QgZWZmZWN0aXZlT3V0ZmxvdyA9IE1hdGgubWF4KDQwLCBjLm91dGZsb3cpO1xuICAgIHMucmVzaWRlbmNlVGltZSA9IHMudm9sdW1lIC8gZWZmZWN0aXZlT3V0ZmxvdztcblxuICAgIC8vIFRyaWdnZXIgZWR1Y2F0aW9uYWwgY29uY2VwdHMgZ2VudGx5IGF0IG1lYW5pbmdmdWwgbW9tZW50cyAob3V0c2lkZSB0dXRvcmlhbClcbiAgICBpZiAoIXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIHRoaXMuc2NhbGVVcFRpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMuc2NhbGVVcFRpbWVyID4gNiAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKCdzY2FsZV91cCcpKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRPbmNlKCdzY2FsZV91cCcpO1xuICAgICAgfVxuICAgICAgaWYgKChzLnZvbHVtZSA+IDg4MDAgfHwgcy52b2x1bWUgPCAzNDAwKSAmJiBNYXRoLmFicyhzLm1hc3NCYWxhbmNlRGVsdGEpID4gMzUpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdE9uY2UoJ21hc3NfYmFsYW5jZScpO1xuICAgICAgfVxuICAgICAgaWYgKHMucmVzaWRlbmNlVGltZSA8IDE1ICYmIHMucHVyaXR5IDwgOTYuNSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0T25jZSgncmVzaWRlbmNlX3RpbWUnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBSZWFjdGlvbiBLaW5ldGljcyAmIENvbnZlcnNpb24gKENsYXNzaWMgQ1NUUjogWCA9IGsqdGF1IC8gKDEgKyBrKnRhdSkpXG4gICAgY29uc3QgdEVmZiA9IDAuNTUgKiBzLmNvcmVUZW1wICsgMC40NSAqIGMuY2F0YWx5c3RUZW1wO1xuICAgIGNvbnN0IGsgPSAwLjIyNSAqIE1hdGguZXhwKCh0RWZmIC0gMTIwKSAvIDI1LjApO1xuICAgIGNvbnN0IGtUYXUgPSBrICogcy5yZXNpZGVuY2VUaW1lO1xuICAgIGxldCB0YXJnZXRQdXJpdHkgPSAoa1RhdSAvICgxICsga1RhdSkpICogMTAwO1xuXG4gICAgLy8gVGhlcm1hbCBkZWdyYWRhdGlvbiBpZiByZWFjdG9yIG92ZXJoZWF0cyAoPjIxOFx1MDBCMEMpXG4gICAgaWYgKHMuY29yZVRlbXAgPiAyMTgpIHtcbiAgICAgIHRhcmdldFB1cml0eSAtPSAocy5jb3JlVGVtcCAtIDIxOCkgKiAwLjE0O1xuICAgIH1cbiAgICAvLyBTbGlnaHQgdGVtcG9yYXJ5IGRpcCB3aGlsZSBzdGVhbSB2ZW50IGlzIHdpZGUgb3BlblxuICAgIGlmIChjLnZlbnRPcGVuKSB7XG4gICAgICB0YXJnZXRQdXJpdHkgLT0gMS40O1xuICAgIH1cbiAgICAvLyBMZXZlbCBleHRyZW1lcyBodXJ0IG1peGluZyBxdWFsaXR5XG4gICAgaWYgKHMudm9sdW1lIDwgMjIwMCB8fCBzLnZvbHVtZSA+IDk0MDApIHtcbiAgICAgIHRhcmdldFB1cml0eSAtPSAzLjU7XG4gICAgfVxuICAgIC8vIFN0YWJpbGl6YXRpb24gUHVyaXR5IEJvbnVzIFN1cmdlIVxuICAgIGlmIChzLnN1cmdlVGltZXIgPiAwKSB7XG4gICAgICBzLnN1cmdlVGltZXIgPSBNYXRoLm1heCgwLCBzLnN1cmdlVGltZXIgLSBkdCk7XG4gICAgICB0YXJnZXRQdXJpdHkgKz0gMS44O1xuICAgIH1cblxuICAgIHRhcmdldFB1cml0eSA9IE1hdGgubWF4KDQwLCBNYXRoLm1pbig5OS45LCB0YXJnZXRQdXJpdHkpKTtcbiAgICAvLyBTbW9vdGggZmlyc3Qtb3JkZXIgbGFnIGZvciByZWFsaXN0aWMgcmVhY3RvciByZXNwb25zZVxuICAgIHMucHVyaXR5ICs9ICh0YXJnZXRQdXJpdHkgLSBzLnB1cml0eSkgKiBNYXRoLm1pbigxLCBkdCAqIDEuNik7XG5cbiAgICAvLyAzLiBFbmVyZ3kgQmFsYW5jZSAoRXhvdGhlcm1pYyBIZWF0IEdlbiB2cy4gQ29vbGluZyBKYWNrZXQgKyBWZW50KVxuICAgIGNvbnN0IGNvbnZlcnNpb25GcmFjID0gTWF0aC5taW4oMC45OTUsIE1hdGgubWF4KDAuMiwgcy5wdXJpdHkgLyAxMDApKTtcbiAgICBjb25zdCBzaGlmdEhlYXRNdWx0ID0gcy5zaGlmdFN0YWdlID09PSAxID8gMS4wIDogcy5zaGlmdFN0YWdlID09PSAyID8gMS4wNiA6IDEuMTI7XG4gICAgLy8gUG9zaXRpdmUgZmVlZGJhY2sgcnVuYXdheSBjdXJ2ZSBhYm92ZSAxNzVcdTAwQjBDXG4gICAgY29uc3QgZXhvRmVlZGJhY2sgPSBNYXRoLmV4cCgocy5jb3JlVGVtcCAtIDE3NSkgLyA1MCk7XG4gICAgcy5oZWF0R2VuZXJhdGVkID1cbiAgICAgICgxMjAgKyAoYy5pbmZsb3cgLyAyNDApICogMTg1ICogY29udmVyc2lvbkZyYWMgKiBleG9GZWVkYmFjayArIE1hdGgubWF4KDAsIGMuY2F0YWx5c3RUZW1wIC0gODApICogMS40NSkgKlxuICAgICAgc2hpZnRIZWF0TXVsdDtcblxuICAgIC8vIEVmZmVjdGl2ZSBjb29sYW50IGZsb3cgcmVkdWNlZCBieSBjbG9nXG4gICAgY29uc3QgZWZmZWN0aXZlQ29vbGFudCA9IChjLmNvb2xhbnRGbG93IC8gMTAwKSAqICgxIC0gcy5jbG9nU2V2ZXJpdHkpO1xuICAgIC8vIFN1cmZhY2UtYXJlYS10by12b2x1bWUgZmFjdG9yOiBsYXJnZXIgdm9sdW1lIHNsaWdodGx5IHJlZHVjZXMgd2FsbCBjb29saW5nIGVmZmljaWVuY3kgcGVyIGxpdGVyXG4gICAgY29uc3Qgc2FWb2xGYWN0b3IgPSAxLjA4IC0gKHMudm9sdW1lIC8gMTAwMDApICogMC4xNjtcbiAgICBjb25zdCBqYWNrZXRDb29saW5nID0gMzAgKyBlZmZlY3RpdmVDb29sYW50ICogMy44NSAqIE1hdGgubWF4KDEyLCBzLmNvcmVUZW1wIC0gMjUpICogc2FWb2xGYWN0b3I7XG4gICAgY29uc3QgdmVudENvb2xpbmcgPSBjLnZlbnRPcGVuID8gMjkwIDogMDtcbiAgICBzLmNvb2xpbmdSZW1vdmVkID0gamFja2V0Q29vbGluZyArIHZlbnRDb29saW5nO1xuXG4gICAgLy8gTmV0IHRoZXJtYWwgaW5lcnRpYSAoMTAsMDAwTCB2YXQpXG4gICAgY29uc3QgbmV0S3cgPSBzLmhlYXRHZW5lcmF0ZWQgLSBzLmNvb2xpbmdSZW1vdmVkO1xuICAgIC8vIER1cmluZyB0dXRvcmlhbCwgY2xhbXAgcnVuYXdheSBzbyBzdHVkZW50cyBjYW4gbGVhcm4gc2FmZWx5IHdpdGhvdXQgZHlpbmcgb24gc3RlcCAyXG4gICAgY29uc3QgdGVtcFJhdGUgPSBuZXRLdyAqIDAuMDQ4O1xuICAgIHMuY29yZVRlbXAgPSBNYXRoLm1heCg1NSwgcy5jb3JlVGVtcCArIHRlbXBSYXRlICogZHQpO1xuICAgIGlmIChzLnR1dG9yaWFsQWN0aXZlICYmIHMuY29yZVRlbXAgPiAyMjgpIHtcbiAgICAgIHMuY29yZVRlbXAgPSAyMjg7XG4gICAgfVxuXG4gICAgLy8gNC4gUHJlc3N1cmUgRHluYW1pY3MgKGRyaXZlbiBieSB2YXBvciBwcmVzc3VyZSBvZiBob3QgY29yZSwgcmVsaWV2ZWQgYnkgUFJWIHZlbnQpXG4gICAgY29uc3QgdGFyZ2V0UHJlc3N1cmUgPSAxLjQgKyBNYXRoLm1heCgwLCBzLmNvcmVUZW1wIC0gOTUpICogMC4wNDQgKyAocy52b2x1bWUgPiA5MDAwID8gKHMudm9sdW1lIC0gOTAwMCkgKiAwLjAwMiA6IDApO1xuICAgIGlmIChjLnZlbnRPcGVuKSB7XG4gICAgICBzLnByZXNzdXJlID0gTWF0aC5tYXgoMS4yLCBzLnByZXNzdXJlIC0gMi4xICogZHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBwUmF0ZSA9IHRhcmdldFByZXNzdXJlID4gcy5wcmVzc3VyZSA/IDEuMzUgOiAwLjc1O1xuICAgICAgcy5wcmVzc3VyZSArPSAodGFyZ2V0UHJlc3N1cmUgLSBzLnByZXNzdXJlKSAqIE1hdGgubWluKDEsIGR0ICogcFJhdGUpO1xuICAgIH1cbiAgICBpZiAocy50dXRvcmlhbEFjdGl2ZSAmJiBzLnByZXNzdXJlID4gOC42KSB7XG4gICAgICBzLnByZXNzdXJlID0gOC42O1xuICAgIH1cblxuICAgIC8vIDUuIENvb2xhbnQgUHVtcCBDbG9nIEV2ZW50cyAmIEZsdXNoaW5nXG4gICAgaWYgKCFzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICBpZiAoIXMuY2xvZ0FjdGl2ZSkge1xuICAgICAgICBzLm5leHRDbG9nVGltZXIgLT0gZHQ7XG4gICAgICAgIGlmIChzLm5leHRDbG9nVGltZXIgPD0gMCkge1xuICAgICAgICAgIHRoaXMudHJpZ2dlckNsb2dOb3coKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjLmZsdXNoaW5nUHVtcCkge1xuICAgICAgICBzLmNsb2dGbHVzaFByb2dyZXNzID0gTWF0aC5taW4oMSwgcy5jbG9nRmx1c2hQcm9ncmVzcyArIGR0ICogMC42NSk7XG4gICAgICAgIGlmIChzLmNsb2dGbHVzaFByb2dyZXNzID49IDEpIHtcbiAgICAgICAgICB0aGlzLmZpbmlzaENsb2dDbGVhcigpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNi4gT3ZlcmhlYXRpbmcgRGV0ZWN0aW9uICYgU3RhYmlsaXphdGlvbiBQdXJpdHkgQm9udXMgUmV3YXJkXG4gICAgaWYgKHMuY29yZVRlbXAgPj0gMjEwIHx8IHMucHJlc3N1cmUgPj0gNy42KSB7XG4gICAgICBpZiAoIXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgICAgcy53YXNPdmVyaGVhdGluZyA9IHRydWU7XG4gICAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRPbmNlKCdleG90aGVybWljX3J1bmF3YXknKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAocy53YXNPdmVyaGVhdGluZyAmJiAhcy5jbG9nQWN0aXZlICYmIHMuY29yZVRlbXAgPD0gMTk4ICYmIHMucHJlc3N1cmUgPD0gNi44KSB7XG4gICAgICBzLndhc092ZXJoZWF0aW5nID0gZmFsc2U7XG4gICAgICBzLmNsb2dzU3RhYmlsaXplZCArPSAxO1xuICAgICAgcy5zdXJnZVRpbWVyID0gMTQ7XG4gICAgICBzLnNjb3JlICs9IDI1MDtcbiAgICAgIHRoaXMuY2Iub25TdXJnZVRyaWdnZXJlZCgpO1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdE9uY2UoJ3B1cml0eV9zdXJnZScpO1xuICAgIH1cblxuICAgIC8vIDcuIEludGVncml0eSAmIEFsYXJtc1xuICAgIGNvbnN0IGRhbmdlclRlbXAgPSBzLmNvcmVUZW1wID4gMjI1O1xuICAgIGNvbnN0IGRhbmdlclByZXNzID0gcy5wcmVzc3VyZSA+IDguODtcbiAgICBjb25zdCBkYW5nZXJMZXZlbCA9IHMudm9sdW1lID4gOTcwMCB8fCBzLnZvbHVtZSA8IDExMDA7XG5cbiAgICBpZiAoZGFuZ2VyVGVtcCB8fCBkYW5nZXJQcmVzcyB8fCBkYW5nZXJMZXZlbCB8fCBzLmNsb2dBY3RpdmUpIHtcbiAgICAgIHRoaXMuYWxhcm1Db29sZG93biAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmFsYXJtQ29vbGRvd24gPD0gMCkge1xuICAgICAgICB0aGlzLmFsYXJtQ29vbGRvd24gPSBkYW5nZXJUZW1wIHx8IGRhbmdlclByZXNzID8gMC45IDogMS44O1xuICAgICAgICB0aGlzLmNiLm9uQWxhcm1UaWNrKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCFzLnR1dG9yaWFsQWN0aXZlKSB7XG4gICAgICBpZiAoZGFuZ2VyVGVtcCkgcy5pbnRlZ3JpdHkgLT0gKHMuY29yZVRlbXAgLSAyMjUpICogMC4xNiAqIGR0O1xuICAgICAgaWYgKGRhbmdlclByZXNzKSBzLmludGVncml0eSAtPSAocy5wcmVzc3VyZSAtIDguOCkgKiAzLjggKiBkdDtcbiAgICAgIGlmIChkYW5nZXJMZXZlbCkgcy5pbnRlZ3JpdHkgLT0gNi41ICogZHQ7XG4gICAgICBpZiAoIWRhbmdlclRlbXAgJiYgIWRhbmdlclByZXNzICYmICFkYW5nZXJMZXZlbCAmJiBzLmludGVncml0eSA8IDEwMCkge1xuICAgICAgICBzLmludGVncml0eSA9IE1hdGgubWluKDEwMCwgcy5pbnRlZ3JpdHkgKyAyLjIgKiBkdCk7XG4gICAgICB9XG4gICAgICBzLmludGVncml0eSA9IE1hdGgubWF4KDAsIHMuaW50ZWdyaXR5KTtcbiAgICB9XG5cbiAgICAvLyA4LiBQcm9kdWN0aW9uIFlpZWxkICYgU2NvcmUgKHdoZW4gaGl0dGluZyA+PSA5OCUgcHVyaXR5IHNhZmVseSEpXG4gICAgY29uc3QgaXNTdGVhZHlQdXJlID0gcy5wdXJpdHkgPj0gOTguMCAmJiBzLmNvcmVUZW1wIDwgMjE1ICYmIHMucHJlc3N1cmUgPCA4LjUgJiYgcy52b2x1bWUgPj0gMTgwMCAmJiBzLnZvbHVtZSA8PSA5NTAwO1xuICAgIGlmIChpc1N0ZWFkeVB1cmUpIHtcbiAgICAgIGlmICh0aGlzLnB1cml0eUNoaW1lUmVhZHkpIHtcbiAgICAgICAgdGhpcy5wdXJpdHlDaGltZVJlYWR5ID0gZmFsc2U7XG4gICAgICAgIHRoaXMuY2Iub25QdXJpdHlUYXJnZXRIaXQoKTtcbiAgICAgIH1cbiAgICAgIGlmICghcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgICBzLnN0ZWFkeVN0YXRlU2Vjb25kcyArPSBkdDtcbiAgICAgICAgY29uc3Qgc3VyZ2VNdWx0ID0gcy5zdXJnZVRpbWVyID4gMCA/IDIuMCA6IDEuMDtcbiAgICAgICAgY29uc3Qga2dSYXRlID0gKGMub3V0ZmxvdyAvIDYwKSAqIDEuMjUgKiBzdXJnZU11bHQ7XG4gICAgICAgIHMueWllbGRLZyArPSBrZ1JhdGUgKiBkdDtcbiAgICAgICAgcy5zY29yZSArPSBNYXRoLnJvdW5kKGtnUmF0ZSAqIDE0ICogZHQgKyAocy5wdXJpdHkgLSA5Ny41KSAqIDggKiBkdCk7XG4gICAgICAgIGlmIChzLnNjb3JlID4gcy5oaWdoU2NvcmUpIHtcbiAgICAgICAgICBzLmhpZ2hTY29yZSA9IHMuc2NvcmU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHMucHVyaXR5IDwgOTcuMikge1xuICAgICAgdGhpcy5wdXJpdHlDaGltZVJlYWR5ID0gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyA5LiBJbnRlcmFjdGl2ZSBUdXRvcmlhbCBTdGVwIENvbXBsZXRpb25cbiAgICBpZiAocy50dXRvcmlhbEFjdGl2ZSAmJiBzLnR1dG9yaWFsU3RlcCA8IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgY29uc3Qgc3RlcERlZiA9IFRVVE9SSUFMX1NURVBTW3MudHV0b3JpYWxTdGVwXTtcbiAgICAgIGlmIChzdGVwRGVmLmNoZWNrQ29tcGxldGUocykpIHtcbiAgICAgICAgdGhpcy5zdGVwRG9uZURlbGF5ICs9IGR0O1xuICAgICAgICBpZiAodGhpcy5zdGVwRG9uZURlbGF5ID49IDAuOSkge1xuICAgICAgICAgIHRoaXMuc3RlcERvbmVEZWxheSA9IDA7XG4gICAgICAgICAgcy50dXRvcmlhbFN0ZXAgKz0gMTtcbiAgICAgICAgICBpZiAocy50dXRvcmlhbFN0ZXAgPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICAgICAgICBzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgICAgICAgICBzLmNvbnRyb2xzLnZlbnRPcGVuID0gZmFsc2U7XG4gICAgICAgICAgICBzLm5leHRDbG9nVGltZXIgPSAxODtcbiAgICAgICAgICAgIHRoaXMuY2Iub25UdXRvcmlhbEFkdmFuY2Uocy50dXRvcmlhbFN0ZXAsIHRydWUpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLmNiLm9uVHV0b3JpYWxBZHZhbmNlKHMudHV0b3JpYWxTdGVwLCBmYWxzZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN0ZXBEb25lRGVsYXkgPSAwO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDEwLiBTYWZldHkgU2h1dGRvd24gLyBHYW1lIE92ZXIgQ2hlY2tcbiAgICBpZiAoIXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIGlmIChzLmNvcmVUZW1wID49IDI4NSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcihcbiAgICAgICAgICAnRXhvdGhlcm1pYyBUaGVybWFsIFJ1bmF3YXkgKD4yODVcdTAwQjBDKScsXG4gICAgICAgICAgJ0hlYXQgZ2VuZXJhdGVkIGJ5IHRoZSByZWFjdGlvbiBvdXRwYWNlZCB0aGUgY29vbGluZyBqYWNrZXQuIE5leHQgdGltZSwgaW5jcmVhc2UgQ29vbGluZyBKYWNrZXQgZmxvdyBlYXJseSwgcHVsbCB0aGUgVmVudCBMZXZlciBkdXJpbmcgY2xvZ3MsIG9yIGRpYWwgYmFjayBDYXRhbHlzdCBUZW1wLidcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAocy5wcmVzc3VyZSA+PSAxMi4wKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKFxuICAgICAgICAgICdPdmVycHJlc3N1cmUgVmVzc2VsIFJ1cHR1cmUgKD4xMiBiYXIpJyxcbiAgICAgICAgICAnSW50ZXJuYWwgdmFwb3IgcHJlc3N1cmUgZXhjZWVkZWQgdGhlIHNhZmV0eSBsaW1pdC4gUHVsbCB0aGUgTWFudWFsIFZlbnQgTGV2ZXIgKFBSVikgd2hlbmV2ZXIgcHJlc3N1cmUgcmlzZXMgcGFzdCA4IGJhciB0byByZWxlYXNlIHN0ZWFtIHNhZmVseSEnXG4gICAgICAgICk7XG4gICAgICB9IGVsc2UgaWYgKHMuaW50ZWdyaXR5IDw9IDApIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoXG4gICAgICAgICAgJ1JlYWN0b3IgVmVzc2VsIEludGVncml0eSBDb21wcm9taXNlZCcsXG4gICAgICAgICAgJ1N1c3RhaW5lZCBvdmVyaGVhdGluZywgb3ZlcnByZXNzdXJlLCBvciBleHRyZW1lIHRhbmsgbGV2ZWxzIGRhbWFnZWQgdGhlIHJlYWN0b3IuIEtlZXAgdGFuayBsZXZlbCBiZXR3ZWVuIDIsMDAwXHUyMDEzOSwwMDAgTCBhbmQgdGVtcGVyYXR1cmUgaW4gdGhlIGdyZWVuIHpvbmUuJ1xuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKGNhdXNlOiBzdHJpbmcsIHRpcDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc3RhdGU7XG4gICAgcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHMuc2h1dGRvd25DYXVzZSA9IGNhdXNlO1xuICAgIHMuc2h1dGRvd25UaXAgPSB0aXA7XG4gICAgaWYgKHMuc2NvcmUgPiBzLmhpZ2hTY29yZSkgcy5oaWdoU2NvcmUgPSBzLnNjb3JlO1xuICAgIHRoaXMuY2Iub25HYW1lT3ZlcihzKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENPTkNFUFRTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vY29uY2VwdHMnO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0SWQsIENvbnRyb2xTZXR0aW5ncywgUmVhY3RvclN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlBY3Rpb25zIHtcbiAgb25TdGFydFNoaWZ0OiAod2l0aFR1dG9yaWFsOiBib29sZWFuKSA9PiB2b2lkO1xuICBvbkNvbnRyb2xDaGFuZ2U6IChwYXJ0aWFsOiBQYXJ0aWFsPENvbnRyb2xTZXR0aW5ncz4pID0+IHZvaWQ7XG4gIG9uVG9nZ2xlVmVudDogKCkgPT4gdm9pZDtcbiAgb25GbHVzaFB1bXA6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVQYXVzZTogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbFNraXA6ICgpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxOZXh0OiAoKSA9PiB2b2lkO1xuICBvbkNvbmNlcHREaXNtaXNzOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5HdWlkZTogKCkgPT4gdm9pZDtcbiAgb25DbG9zZUd1aWRlOiAoKSA9PiB2b2lkO1xufVxuXG5mdW5jdGlvbiBlbDxUIGV4dGVuZHMgSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgY29uc3Qgbm9kZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgaWYgKCFub2RlKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgRE9NIGVsZW1lbnQgIyR7aWR9YCk7XG4gIHJldHVybiBub2RlIGFzIFQ7XG59XG5cbmV4cG9ydCBjbGFzcyBSZWFjdG9yVUkge1xuICBwcml2YXRlIGFjdGlvbnM6IFVJQWN0aW9ucztcblxuICBwcml2YXRlIGh1ZFB1cml0eSA9IGVsPEhUTUxFbGVtZW50PignaHVkLXB1cml0eScpO1xuICBwcml2YXRlIGh1ZFB1cml0eUJhciA9IGVsPEhUTUxFbGVtZW50PignaHVkLXB1cml0eS1iYXInKTtcbiAgcHJpdmF0ZSBodWRUZW1wID0gZWw8SFRNTEVsZW1lbnQ+KCdodWQtdGVtcCcpO1xuICBwcml2YXRlIGh1ZFByZXNzdXJlID0gZWw8SFRNTEVsZW1lbnQ+KCdodWQtcHJlc3N1cmUnKTtcbiAgcHJpdmF0ZSBodWRZaWVsZCA9IGVsPEhUTUxFbGVtZW50PignaHVkLXlpZWxkJyk7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBlbDxIVE1MRWxlbWVudD4oJ2h1ZC1zY29yZScpO1xuICBwcml2YXRlIHNoaWZ0QmFkZ2UgPSBlbDxIVE1MRWxlbWVudD4oJ3NoaWZ0LWJhZGdlJyk7XG5cbiAgcHJpdmF0ZSBzbGlkZXJJbmZsb3cgPSBlbDxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLWluZmxvdycpO1xuICBwcml2YXRlIHNsaWRlck91dGZsb3cgPSBlbDxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLW91dGZsb3cnKTtcbiAgcHJpdmF0ZSBzbGlkZXJDYXRhbHlzdCA9IGVsPEhUTUxJbnB1dEVsZW1lbnQ+KCdzbGlkZXItY2F0YWx5c3QnKTtcbiAgcHJpdmF0ZSBzbGlkZXJDb29sYW50ID0gZWw8SFRNTElucHV0RWxlbWVudD4oJ3NsaWRlci1jb29sYW50Jyk7XG5cbiAgcHJpdmF0ZSB2YWxJbmZsb3cgPSBlbDxIVE1MRWxlbWVudD4oJ3ZhbC1pbmZsb3cnKTtcbiAgcHJpdmF0ZSB2YWxPdXRmbG93ID0gZWw8SFRNTEVsZW1lbnQ+KCd2YWwtb3V0ZmxvdycpO1xuICBwcml2YXRlIHZhbENhdGFseXN0ID0gZWw8SFRNTEVsZW1lbnQ+KCd2YWwtY2F0YWx5c3QnKTtcbiAgcHJpdmF0ZSB2YWxDb29sYW50ID0gZWw8SFRNTEVsZW1lbnQ+KCd2YWwtY29vbGFudCcpO1xuICBwcml2YXRlIHN1YlJlc2lkZW5jZSA9IGVsPEhUTUxFbGVtZW50Pignc3ViLXJlc2lkZW5jZScpO1xuXG4gIHByaXZhdGUgcm93SW5mbG93ID0gZWw8SFRNTEVsZW1lbnQ+KCdjdHJsLXJvdy1pbmZsb3cnKTtcbiAgcHJpdmF0ZSByb3dPdXRmbG93ID0gZWw8SFRNTEVsZW1lbnQ+KCdjdHJsLXJvdy1vdXRmbG93Jyk7XG4gIHByaXZhdGUgcm93Q2F0YWx5c3QgPSBlbDxIVE1MRWxlbWVudD4oJ2N0cmwtcm93LWNhdGFseXN0Jyk7XG4gIHByaXZhdGUgcm93Q29vbGFudCA9IGVsPEhUTUxFbGVtZW50PignY3RybC1yb3ctY29vbGFudCcpO1xuXG4gIHByaXZhdGUgYnRuVmVudCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXZlbnQnKTtcbiAgcHJpdmF0ZSB2ZW50TGFiZWwgPSBlbDxIVE1MRWxlbWVudD4oJ3ZlbnQtbGFiZWwnKTtcbiAgcHJpdmF0ZSBidG5GbHVzaCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWZsdXNoJyk7XG4gIHByaXZhdGUgZmx1c2hMYWJlbCA9IGVsPEhUTUxFbGVtZW50PignZmx1c2gtbGFiZWwnKTtcblxuICBwcml2YXRlIGJ0bk11dGUgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1tdXRlJyk7XG4gIHByaXZhdGUgYnRuUGF1c2UgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1wYXVzZScpO1xuICBwcml2YXRlIGJ0bkd1aWRlID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tZ3VpZGUnKTtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGVsPEhUTUxFbGVtZW50PigndGl0bGUtb3ZlcmxheScpO1xuICBwcml2YXRlIHRpdGxlSGlnaFNjb3JlID0gZWw8SFRNTEVsZW1lbnQ+KCd0aXRsZS1oaWdoc2NvcmUnKTtcblxuICBwcml2YXRlIHR1dEJhbm5lciA9IGVsPEhUTUxFbGVtZW50PigndHV0b3JpYWwtYmFubmVyJyk7XG4gIHByaXZhdGUgdHV0U3RlcEJhZGdlID0gZWw8SFRNTEVsZW1lbnQ+KCd0dXQtc3RlcC1iYWRnZScpO1xuICBwcml2YXRlIHR1dFRpdGxlID0gZWw8SFRNTEVsZW1lbnQ+KCd0dXQtdGl0bGUnKTtcbiAgcHJpdmF0ZSB0dXRCb2R5ID0gZWw8SFRNTEVsZW1lbnQ+KCd0dXQtYm9keScpO1xuICBwcml2YXRlIHR1dEdvYWwgPSBlbDxIVE1MRWxlbWVudD4oJ3R1dC1nb2FsJyk7XG4gIHByaXZhdGUgYnRuVHV0TmV4dCA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXR1dC1uZXh0Jyk7XG5cbiAgcHJpdmF0ZSBzdGF0dXNCYW5uZXIgPSBlbDxIVE1MRWxlbWVudD4oJ3N0YXR1cy1iYW5uZXInKTtcblxuICBwcml2YXRlIGNvbmNlcHRNb2RhbCA9IGVsPEhUTUxFbGVtZW50PignY29uY2VwdC1tb2RhbCcpO1xuICBwcml2YXRlIGNvbmNlcHRUYWcgPSBlbDxIVE1MRWxlbWVudD4oJ2NvbmNlcHQtdGFnJyk7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gZWw8SFRNTEVsZW1lbnQ+KCdjb25jZXB0LXRpdGxlJyk7XG4gIHByaXZhdGUgY29uY2VwdEJvZHkgPSBlbDxIVE1MRWxlbWVudD4oJ2NvbmNlcHQtYm9keScpO1xuICBwcml2YXRlIGNvbmNlcHRSZWFsV29ybGQgPSBlbDxIVE1MRWxlbWVudD4oJ2NvbmNlcHQtcmVhbHdvcmxkJyk7XG5cbiAgcHJpdmF0ZSBndWlkZU1vZGFsID0gZWw8SFRNTEVsZW1lbnQ+KCdndWlkZS1tb2RhbCcpO1xuICBwcml2YXRlIGdsb3NzYXJ5TGlzdCA9IGVsPEhUTUxFbGVtZW50PignZ2xvc3NhcnktbGlzdCcpO1xuXG4gIHByaXZhdGUgZ2FtZW92ZXJNb2RhbCA9IGVsPEhUTUxFbGVtZW50PignZ2FtZW92ZXItbW9kYWwnKTtcbiAgcHJpdmF0ZSBnYW1lb3ZlclRpdGxlID0gZWw8SFRNTEVsZW1lbnQ+KCdnYW1lb3Zlci10aXRsZScpO1xuICBwcml2YXRlIGdhbWVvdmVyUmVhc29uID0gZWw8SFRNTEVsZW1lbnQ+KCdnYW1lb3Zlci1yZWFzb24nKTtcbiAgcHJpdmF0ZSBnYW1lb3ZlclRpcCA9IGVsPEhUTUxFbGVtZW50PignZ2FtZW92ZXItdGlwJyk7XG4gIHByaXZhdGUgZGVicmllZlNjb3JlID0gZWw8SFRNTEVsZW1lbnQ+KCdkZWJyaWVmLXNjb3JlJyk7XG4gIHByaXZhdGUgZGVicmllZkJlc3QgPSBlbDxIVE1MRWxlbWVudD4oJ2RlYnJpZWYtYmVzdCcpO1xuICBwcml2YXRlIGRlYnJpZWZZaWVsZCA9IGVsPEhUTUxFbGVtZW50PignZGVicmllZi15aWVsZCcpO1xuICBwcml2YXRlIGRlYnJpZWZDbG9ncyA9IGVsPEhUTUxFbGVtZW50PignZGVicmllZi1jbG9ncycpO1xuXG4gIGNvbnN0cnVjdG9yKGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5wb3B1bGF0ZUdsb3NzYXJ5KCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZWwoJ2J0bi1zdGFydC10dXRvcmlhbCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3RhcnRTaGlmdCh0cnVlKSk7XG4gICAgZWwoJ2J0bi1zdGFydC1mcmVlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TdGFydFNoaWZ0KGZhbHNlKSk7XG5cbiAgICB0aGlzLnNsaWRlckluZmxvdy5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbkNvbnRyb2xDaGFuZ2UoeyBpbmZsb3c6IE51bWJlcih0aGlzLnNsaWRlckluZmxvdy52YWx1ZSkgfSk7XG4gICAgfSk7XG4gICAgdGhpcy5zbGlkZXJPdXRmbG93LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ29udHJvbENoYW5nZSh7IG91dGZsb3c6IE51bWJlcih0aGlzLnNsaWRlck91dGZsb3cudmFsdWUpIH0pO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyQ2F0YWx5c3QuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25Db250cm9sQ2hhbmdlKHsgY2F0YWx5c3RUZW1wOiBOdW1iZXIodGhpcy5zbGlkZXJDYXRhbHlzdC52YWx1ZSkgfSk7XG4gICAgfSk7XG4gICAgdGhpcy5zbGlkZXJDb29sYW50LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uQ29udHJvbENoYW5nZSh7IGNvb2xhbnRGbG93OiBOdW1iZXIodGhpcy5zbGlkZXJDb29sYW50LnZhbHVlKSB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVmVudC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblRvZ2dsZVZlbnQoKSk7XG4gICAgdGhpcy5idG5GbHVzaC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbkZsdXNoUHVtcCgpKTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblRvZ2dsZU11dGUoKSk7XG4gICAgdGhpcy5idG5QYXVzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblRvZ2dsZVBhdXNlKCkpO1xuICAgIHRoaXMuYnRuR3VpZGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25PcGVuR3VpZGUoKSk7XG5cbiAgICBlbCgnYnRuLXR1dC1za2lwJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25UdXRvcmlhbFNraXAoKSk7XG4gICAgdGhpcy5idG5UdXROZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uVHV0b3JpYWxOZXh0KCkpO1xuXG4gICAgZWwoJ2J0bi1jb25jZXB0LW9rJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25Db25jZXB0RGlzbWlzcygpKTtcbiAgICBlbCgnYnRuLWd1aWRlLWNsb3NlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25DbG9zZUd1aWRlKCkpO1xuXG4gICAgZWwoJ2J0bi1nYW1lb3Zlci1yZXN0YXJ0JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25TdGFydFNoaWZ0KGZhbHNlKSk7XG4gICAgZWwoJ2J0bi1nYW1lb3Zlci10dXRvcmlhbCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uU3RhcnRTaGlmdCh0cnVlKSk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgdGhpcy5nbG9zc2FyeUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgKE9iamVjdC5rZXlzKENPTkNFUFRTKSBhcyBDb25jZXB0SWRbXSkuZm9yRWFjaCgoaWQpID0+IHtcbiAgICAgIGNvbnN0IGMgPSBDT05DRVBUU1tpZF07XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYDxoND4ke2MudGl0bGV9PC9oND48cD4ke2Muc2hvcnREZWZ9PC9wPmA7XG4gICAgICB0aGlzLmdsb3NzYXJ5TGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9KTtcbiAgfVxuXG4gIHN5bmNTbGlkZXJzRnJvbVN0YXRlKGNvbnRyb2xzOiBDb250cm9sU2V0dGluZ3MpOiB2b2lkIHtcbiAgICB0aGlzLnNsaWRlckluZmxvdy52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKGNvbnRyb2xzLmluZmxvdykpO1xuICAgIHRoaXMuc2xpZGVyT3V0Zmxvdy52YWx1ZSA9IFN0cmluZyhNYXRoLnJvdW5kKGNvbnRyb2xzLm91dGZsb3cpKTtcbiAgICB0aGlzLnNsaWRlckNhdGFseXN0LnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoY29udHJvbHMuY2F0YWx5c3RUZW1wKSk7XG4gICAgdGhpcy5zbGlkZXJDb29sYW50LnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoY29udHJvbHMuY29vbGFudEZsb3cpKTtcbiAgfVxuXG4gIHNob3dDb25jZXB0KGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gQ09OQ0VQVFNbaWRdO1xuICAgIHRoaXMuY29uY2VwdFRhZy50ZXh0Q29udGVudCA9IGMudGFnO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gYy50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gYy5ib2R5O1xuICAgIHRoaXMuY29uY2VwdFJlYWxXb3JsZC50ZXh0Q29udGVudCA9IGMucmVhbFdvcmxkO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIGhpZGVDb25jZXB0KCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIHNldEd1aWRlVmlzaWJsZSh2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5ndWlkZU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCB2aXNpYmxlKTtcbiAgfVxuXG4gIHVwZGF0ZU11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTRlggT24nO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhbXV0ZWQpO1xuICB9XG5cbiAgcmVuZGVyKHN0YXRlOiBSZWFjdG9yU3RhdGUpOiB2b2lkIHtcbiAgICAvLyBUaXRsZSAmIEdhbWUgT3ZlciBvdmVybGF5c1xuICAgIGNvbnN0IGh1ZExheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sYXllcicpO1xuICAgIGlmIChodWRMYXllcikgaHVkTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaHVkLWhpZGRlbicsIHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy50aXRsZUhpZ2hTY29yZS50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke3N0YXRlLmhpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpfWA7XG5cbiAgICBjb25zdCBpc0dhbWVPdmVyID0gc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuZ2FtZW92ZXJNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgaXNHYW1lT3Zlcik7XG4gICAgaWYgKGlzR2FtZU92ZXIpIHtcbiAgICAgIHRoaXMuZ2FtZW92ZXJUaXRsZS50ZXh0Q29udGVudCA9IHN0YXRlLnNodXRkb3duQ2F1c2UgfHwgJ0VtZXJnZW5jeSBTQ1JBTSBTaHV0ZG93bic7XG4gICAgICB0aGlzLmdhbWVvdmVyUmVhc29uLnRleHRDb250ZW50ID0gYFJlYWN0b3Igc2h1dCBkb3duIGF0ICR7TWF0aC5yb3VuZChzdGF0ZS5jb3JlVGVtcCl9XHUwMEIwQyBhbmQgJHtzdGF0ZS5wcmVzc3VyZS50b0ZpeGVkKDEpfSBiYXIgdG8gcHJvdGVjdCB0aGUgZmFjaWxpdHkuYDtcbiAgICAgIHRoaXMuZ2FtZW92ZXJUaXAudGV4dENvbnRlbnQgPSBzdGF0ZS5zaHV0ZG93blRpcDtcbiAgICAgIHRoaXMuZGVicmllZlNjb3JlLnRleHRDb250ZW50ID0gc3RhdGUuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICAgIHRoaXMuZGVicmllZkJlc3QudGV4dENvbnRlbnQgPSBzdGF0ZS5oaWdoU2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICAgIHRoaXMuZGVicmllZllpZWxkLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzdGF0ZS55aWVsZEtnKX0ga2dgO1xuICAgICAgdGhpcy5kZWJyaWVmQ2xvZ3MudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuY2xvZ3NTdGFiaWxpemVkKTtcbiAgICB9XG5cbiAgICAvLyBUb3AgVGVsZW1ldHJ5IEhVRFxuICAgIHRoaXMuaHVkUHVyaXR5LnRleHRDb250ZW50ID0gYCR7c3RhdGUucHVyaXR5LnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5odWRQdXJpdHkuY2xhc3NOYW1lID0gYHN0YXQtdmFsdWUgJHtzdGF0ZS5wdXJpdHkgPj0gOTggPyAnZ29vZCcgOiBzdGF0ZS5wdXJpdHkgPj0gOTQgPyAnd2FybicgOiAnJ31gO1xuICAgIHRoaXMuaHVkUHVyaXR5QmFyLnN0eWxlLndpZHRoID0gYCR7TWF0aC5taW4oMTAwLCBNYXRoLm1heCgwLCBzdGF0ZS5wdXJpdHkpKX0lYDtcblxuICAgIHRoaXMuaHVkVGVtcC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUuY29yZVRlbXApfVx1MDBCMENgO1xuICAgIHRoaXMuaHVkVGVtcC5jbGFzc05hbWUgPSBgc3RhdC12YWx1ZSAke3N0YXRlLmNvcmVUZW1wID49IDIyNSA/ICdkYW5nZXInIDogc3RhdGUuY29yZVRlbXAgPj0gMjA1ID8gJ3dhcm4nIDogJ2dvb2QnfWA7XG5cbiAgICB0aGlzLmh1ZFByZXNzdXJlLnRleHRDb250ZW50ID0gYCR7c3RhdGUucHJlc3N1cmUudG9GaXhlZCgxKX0gYmFyYDtcbiAgICB0aGlzLmh1ZFByZXNzdXJlLmNsYXNzTmFtZSA9IGBzdGF0LXZhbHVlICR7c3RhdGUucHJlc3N1cmUgPj0gOC44ID8gJ2RhbmdlcicgOiBzdGF0ZS5wcmVzc3VyZSA+PSA3LjIgPyAnd2FybicgOiAnJ31gO1xuXG4gICAgdGhpcy5odWRZaWVsZC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUueWllbGRLZyl9IGtnYDtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gc3RhdGUuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLnNoaWZ0QmFkZ2UudGV4dENvbnRlbnQgPSBzdGF0ZS50dXRvcmlhbEFjdGl2ZSA/ICdUVVRPUklBTCcgOiBgU0hJRlQgJHtzdGF0ZS5zaGlmdFN0YWdlfWA7XG4gICAgdGhpcy5idG5QYXVzZS50ZXh0Q29udGVudCA9IHN0YXRlLnBhdXNlZCA/ICdSZXN1bWUnIDogJ1BhdXNlJztcblxuICAgIC8vIENvbnRyb2wgUmVhZG91dHNcbiAgICB0aGlzLnZhbEluZmxvdy50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUuY29udHJvbHMuaW5mbG93KX0gTC9taW5gO1xuICAgIHRoaXMudmFsT3V0Zmxvdy50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUuY29udHJvbHMub3V0Zmxvdyl9IEwvbWluYDtcbiAgICB0aGlzLnZhbENhdGFseXN0LnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzdGF0ZS5jb250cm9scy5jYXRhbHlzdFRlbXApfSBcdTAwQjBDYDtcbiAgICB0aGlzLnZhbENvb2xhbnQudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN0YXRlLmNvbnRyb2xzLmNvb2xhbnRGbG93KX0lYDtcbiAgICB0aGlzLnN1YlJlc2lkZW5jZS50ZXh0Q29udGVudCA9IGBSZXNpZGVuY2UgVGltZTogJHtzdGF0ZS5yZXNpZGVuY2VUaW1lLnRvRml4ZWQoMSl9IG1pbmA7XG5cbiAgICAvLyBMZXZlciBTdGF0ZXNcbiAgICB0aGlzLmJ0blZlbnQuY2xhc3NMaXN0LnRvZ2dsZSgndmVudC1hY3RpdmUnLCBzdGF0ZS5jb250cm9scy52ZW50T3Blbik7XG4gICAgdGhpcy52ZW50TGFiZWwudGV4dENvbnRlbnQgPSBzdGF0ZS5jb250cm9scy52ZW50T3BlbiA/ICdDTE9TRSBWRU5UJyA6ICdQVUxMIFZFTlQgTEVWRVInO1xuXG4gICAgdGhpcy5idG5GbHVzaC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBzdGF0ZS5jbG9nQWN0aXZlKTtcbiAgICBpZiAoc3RhdGUuY2xvZ0FjdGl2ZSkge1xuICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChzdGF0ZS5jbG9nRmx1c2hQcm9ncmVzcyAqIDEwMCk7XG4gICAgICB0aGlzLmZsdXNoTGFiZWwudGV4dENvbnRlbnQgPSBwY3QgPiAwID8gYEZMVVNISU5HICR7cGN0fSVgIDogJ0ZMVVNIIENMT0cgTk9XISc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmx1c2hMYWJlbC50ZXh0Q29udGVudCA9ICdQVU1QIENMRUFSJztcbiAgICB9XG5cbiAgICAvLyBUdXRvcmlhbCBCYW5uZXIgJiBDb250cm9sIEhpZ2hsaWdodHNcbiAgICBjb25zdCBzaG93VHV0ID0gc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUudHV0b3JpYWxBY3RpdmUgJiYgc3RhdGUudHV0b3JpYWxTdGVwIDwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoO1xuICAgIHRoaXMudHV0QmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBzaG93VHV0KTtcblxuICAgIHRoaXMucm93SW5mbG93LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZ2hsaWdodCcpO1xuICAgIHRoaXMucm93T3V0Zmxvdy5jbGFzc0xpc3QucmVtb3ZlKCdoaWdobGlnaHQnKTtcbiAgICB0aGlzLnJvd0NhdGFseXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZ2hsaWdodCcpO1xuICAgIHRoaXMucm93Q29vbGFudC5jbGFzc0xpc3QucmVtb3ZlKCdoaWdobGlnaHQnKTtcblxuICAgIGlmIChzaG93VHV0KSB7XG4gICAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbc3RhdGUudHV0b3JpYWxTdGVwXTtcbiAgICAgIHRoaXMudHV0U3RlcEJhZGdlLnRleHRDb250ZW50ID0gYFNURVAgJHtzdGF0ZS50dXRvcmlhbFN0ZXAgKyAxfSAvICR7VFVUT1JJQUxfU1RFUFMubGVuZ3RofWA7XG4gICAgICB0aGlzLnR1dFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICAgIHRoaXMudHV0Qm9keS50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcbiAgICAgIGNvbnN0IGRvbmUgPSBzdGVwLmNoZWNrQ29tcGxldGUoc3RhdGUpO1xuICAgICAgdGhpcy50dXRHb2FsLnRleHRDb250ZW50ID0gZG9uZSA/IGBcdTI3MTMgQ29tcGxldGVkISBBZHZhbmNpbmcuLi5gIDogc3RlcC5nb2FsVGV4dDtcbiAgICAgIHRoaXMudHV0R29hbC5jbGFzc0xpc3QudG9nZ2xlKCdkb25lJywgZG9uZSk7XG5cbiAgICAgIGlmIChzdGVwLmhpZ2hsaWdodENvbnRyb2wgPT09ICdpbmZsb3cnKSB0aGlzLnJvd0luZmxvdy5jbGFzc0xpc3QuYWRkKCdoaWdobGlnaHQnKTtcbiAgICAgIGlmIChzdGVwLmhpZ2hsaWdodENvbnRyb2wgPT09ICdvdXRmbG93JykgdGhpcy5yb3dPdXRmbG93LmNsYXNzTGlzdC5hZGQoJ2hpZ2hsaWdodCcpO1xuICAgICAgaWYgKHN0ZXAuaGlnaGxpZ2h0Q29udHJvbCA9PT0gJ2NhdGFseXN0JykgdGhpcy5yb3dDYXRhbHlzdC5jbGFzc0xpc3QuYWRkKCdoaWdobGlnaHQnKTtcbiAgICAgIGlmIChzdGVwLmhpZ2hsaWdodENvbnRyb2wgPT09ICdjb29sYW50JykgdGhpcy5yb3dDb29sYW50LmNsYXNzTGlzdC5hZGQoJ2hpZ2hsaWdodCcpO1xuICAgIH1cblxuICAgIC8vIFN0YXR1cyBCYW5uZXIgKENsb2cgQWxlcnQgb3IgUHVyaXR5IFN1cmdlKVxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS5jbG9nQWN0aXZlKSB7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lci50ZXh0Q29udGVudCA9ICdcdTI2QTAgQ09PTEFOVCBQVU1QIENMT0dHRUQgXHUyMDE0IFBVTEwgVkVOVCBMRVZFUiAmIEZMVVNIIFBVTVAhJztcbiAgICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTmFtZSA9ICd2aXNpYmxlIGFsZXJ0JztcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHN0YXRlLmNvcmVUZW1wID49IDIyMCkge1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIudGV4dENvbnRlbnQgPSAnXHUyNkEwIEVYT1RIRVJNSUMgT1ZFUkhFQVQgXHUyMDE0IEJPT1NUIENPT0xJTkcgT1IgVkVOVCBTVEVBTSEnO1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NOYW1lID0gJ3Zpc2libGUgYWxlcnQnO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUuc3VyZ2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3RhdHVzQmFubmVyLnRleHRDb250ZW50ID0gYFx1MjYwNSBTVEFCSUxJWkFUSU9OIFNVUkdFISArMS44JSBQVVJJVFkgJiAyXHUwMEQ3IEdSQURFLUEgWUlFTEQgKCR7TWF0aC5jZWlsKHN0YXRlLnN1cmdlVGltZXIpfXMpYDtcbiAgICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTmFtZSA9ICd2aXNpYmxlIHN1cmdlJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0dXNCYW5uZXIuY2xhc3NOYW1lID0gJyc7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFJlYWN0b3JBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgUElEUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB7IFJlYWN0b3JTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB0eXBlIHsgQ29uY2VwdElkLCBDb250cm9sU2V0dGluZ3MsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBSZWFjdG9yVUkgfSBmcm9tICcuL3VpJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc3RlYWR5X3N0YXRlX3JlYWN0b3Jfc2F2ZV92MSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFlpZWxkS2c6IDAsXG4gIHNlZW5Db25jZXB0czogW10sXG4gIGNvbXBsZXRlZFR1dG9yaWFsOiBmYWxzZVxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIE9GTCBmb250cyBiZWZvcmUgZmlyc3QgY2FudmFzIHRleHQgZHJhd1xuICB0cnkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDYwMCkpXG4gICAgXSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIEZhbGxiYWNrIGZvbnQgd29ya3MgY2xlYW5seVxuICB9XG5cbiAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BpZC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgY29uc3QgcmVuZGVyZXIgPSBuZXcgUElEUmVuZGVyZXIoY2FudmFzKTtcbiAgcmVuZGVyZXIucmVzaXplKCk7XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgUmVhY3RvckF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8uaW5pdCgpO1xuXG4gIGxldCBzYXZlZCA9IERFRkFVTFRfU0FWRTtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgIHNhdmVkID0ge1xuICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgLi4ucmF3LFxuICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gTnVtYmVyKHJhdy5oaWdoU2NvcmUpIDogMCxcbiAgICAgIGJlc3RZaWVsZEtnOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0WWllbGRLZykgPyBOdW1iZXIocmF3LmJlc3RZaWVsZEtnKSA6IDAsXG4gICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkocmF3Py5zZWVuQ29uY2VwdHMpID8gKHJhdy5zZWVuQ29uY2VwdHMgYXMgQ29uY2VwdElkW10pIDogW10sXG4gICAgICBjb21wbGV0ZWRUdXRvcmlhbDogQm9vbGVhbihyYXc/LmNvbXBsZXRlZFR1dG9yaWFsKVxuICAgIH07XG4gIH0gY2F0Y2gge1xuICAgIHNhdmVkID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgfVxuXG4gIGxldCBjb25jZXB0T3BlbiA9IGZhbHNlO1xuICBsZXQgZ3VpZGVPcGVuID0gZmFsc2U7XG5cbiAgY29uc3Qgc2ltID0gbmV3IFJlYWN0b3JTaW11bGF0aW9uKFxuICAgIHtcbiAgICAgIG9uQ29uY2VwdFRyaWdnZXI6IChpZCkgPT4ge1xuICAgICAgICBjb25jZXB0T3BlbiA9IHRydWU7XG4gICAgICAgIHNpbS5zdGF0ZS5wYXVzZWQgPSB0cnVlO1xuICAgICAgICB1aS5zaG93Q29uY2VwdChpZCk7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ3VpJyk7XG4gICAgICB9LFxuICAgICAgb25DbG9nU3RhcnQ6ICgpID0+IHtcbiAgICAgICAgYXVkaW8ucGxheSgnY2xvZycpO1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFs0MCwgMzAsIDQwXSk7XG4gICAgICB9LFxuICAgICAgb25DbG9nQ2xlYXJlZDogKCkgPT4ge1xuICAgICAgICBhdWRpby5wbGF5KCdjaGltZScpO1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDIwKTtcbiAgICAgIH0sXG4gICAgICBvblB1cml0eVRhcmdldEhpdDogKCkgPT4ge1xuICAgICAgICBhdWRpby5wbGF5KCdjaGltZScsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICB9LFxuICAgICAgb25TdXJnZVRyaWdnZXJlZDogKCkgPT4ge1xuICAgICAgICBhdWRpby5wbGF5KCdzdXJnZScpO1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgMjAsIDM1XSk7XG4gICAgICB9LFxuICAgICAgb25BbGFybVRpY2s6ICgpID0+IHtcbiAgICAgICAgYXVkaW8ucGxheSgnYWxhcm0nLCB7IHZvbHVtZTogMC40MiwgbWluR2FwTXM6IDc1MCB9KTtcbiAgICAgIH0sXG4gICAgICBvbkdhbWVPdmVyOiAoc3QpID0+IHtcbiAgICAgICAgYXVkaW8ucGxheSgnZ2FtZW92ZXInKTtcbiAgICAgICAgcGVyc2lzdFNhdmUoc3QuaGlnaFNjb3JlLCBzdC55aWVsZEtnLCBzaW0uZ2V0U2VlbkNvbmNlcHRzKCksICFzdC50dXRvcmlhbEFjdGl2ZSk7XG4gICAgICB9LFxuICAgICAgb25UdXRvcmlhbEFkdmFuY2U6IChfc3RlcCwgY29tcGxldGVkQWxsKSA9PiB7XG4gICAgICAgIGF1ZGlvLnBsYXkoY29tcGxldGVkQWxsID8gJ3N1cmdlJyA6ICdjaGltZScpO1xuICAgICAgICBpZiAoY29tcGxldGVkQWxsKSB7XG4gICAgICAgICAgcGVyc2lzdFNhdmUoc2ltLnN0YXRlLmhpZ2hTY29yZSwgc2ltLnN0YXRlLnlpZWxkS2csIHNpbS5nZXRTZWVuQ29uY2VwdHMoKSwgdHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9LFxuICAgIHNhdmVkLmhpZ2hTY29yZVxuICApO1xuXG4gIC8vIExldCBwbGF5ZXJzIHNlZSBjb25jZXB0IHBvcHVwcyBuYXR1cmFsbHkgb24gdGhlaXIgZmlyc3QgbGl2ZSBydW5cbiAgc2ltLnNldFNlZW5Db25jZXB0cyhzYXZlZC5zZWVuQ29uY2VwdHMpO1xuXG4gIGZ1bmN0aW9uIHBlcnNpc3RTYXZlKGhpZ2hTY29yZTogbnVtYmVyLCB5aWVsZEtnOiBudW1iZXIsIHNlZW5Db25jZXB0czogQ29uY2VwdElkW10sIGNvbXBsZXRlZFR1dG9yaWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgc2F2ZWQgPSB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heChzYXZlZC5oaWdoU2NvcmUsIE1hdGgucm91bmQoaGlnaFNjb3JlKSksXG4gICAgICBiZXN0WWllbGRLZzogTWF0aC5tYXgoc2F2ZWQuYmVzdFlpZWxkS2csIE1hdGgucm91bmQoeWllbGRLZykpLFxuICAgICAgc2VlbkNvbmNlcHRzLFxuICAgICAgY29tcGxldGVkVHV0b3JpYWw6IHNhdmVkLmNvbXBsZXRlZFR1dG9yaWFsIHx8IGNvbXBsZXRlZFR1dG9yaWFsXG4gICAgfTtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgc2F2ZWQpO1xuICB9XG5cbiAgcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAoKSA9PiAoe1xuICAgICAgW1NBVkVfS0VZXToge1xuICAgICAgICAuLi5zYXZlZCxcbiAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heChzYXZlZC5oaWdoU2NvcmUsIE1hdGgucm91bmQoc2ltLnN0YXRlLmhpZ2hTY29yZSkpLFxuICAgICAgICBiZXN0WWllbGRLZzogTWF0aC5tYXgoc2F2ZWQuYmVzdFlpZWxkS2csIE1hdGgucm91bmQoc2ltLnN0YXRlLnlpZWxkS2cpKSxcbiAgICAgICAgc2VlbkNvbmNlcHRzOiBzaW0uZ2V0U2VlbkNvbmNlcHRzKClcbiAgICAgIH1cbiAgICB9KSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgKTtcblxuICBjb25zdCB1aSA9IG5ldyBSZWFjdG9yVUkoe1xuICAgIG9uU3RhcnRTaGlmdDogKHdpdGhUdXRvcmlhbCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGF1ZGlvLnBsYXkoJ3VpJyk7XG4gICAgICBjb25jZXB0T3BlbiA9IGZhbHNlO1xuICAgICAgZ3VpZGVPcGVuID0gZmFsc2U7XG4gICAgICB1aS5oaWRlQ29uY2VwdCgpO1xuICAgICAgdWkuc2V0R3VpZGVWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHNpbS5yZXNldCh3aXRoVHV0b3JpYWwsIHNhdmVkLmhpZ2hTY29yZSk7XG4gICAgICB1aS5zeW5jU2xpZGVyc0Zyb21TdGF0ZShzaW0uc3RhdGUuY29udHJvbHMpO1xuICAgICAgdWkucmVuZGVyKHNpbS5zdGF0ZSk7XG4gICAgfSxcbiAgICBvbkNvbnRyb2xDaGFuZ2U6IChwYXJ0aWFsKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgT2JqZWN0LmFzc2lnbihzaW0uc3RhdGUuY29udHJvbHMsIHBhcnRpYWwpO1xuICAgICAgYXVkaW8ucGxheSgndmFsdmUnLCB7IHZvbHVtZTogMC4zNSwgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogODUgfSk7XG4gICAgfSxcbiAgICBvblRvZ2dsZVZlbnQ6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzaW0uc3RhdGUuY29udHJvbHMudmVudE9wZW4gPSAhc2ltLnN0YXRlLmNvbnRyb2xzLnZlbnRPcGVuO1xuICAgICAgYXVkaW8ucGxheSgnbGV2ZXInKTtcbiAgICAgIGlmIChzaW0uc3RhdGUuY29udHJvbHMudmVudE9wZW4pIHtcbiAgICAgICAgYXVkaW8ucGxheSgnc3RlYW0nLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgfVxuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG4gICAgfSxcbiAgICBvbkZsdXNoUHVtcDogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmIChzaW0uc3RhdGUuY2xvZ0FjdGl2ZSkge1xuICAgICAgICBhdWRpby5wbGF5KCdsZXZlcicpO1xuICAgICAgICBzaW0ucHVsc2VGbHVzaFB1bXAoMC40NSk7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYXVkaW8ucGxheSgndWknLCB7IHZvbHVtZTogMC4zNSB9KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB1aS51cGRhdGVNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0sXG4gICAgb25Ub2dnbGVQYXVzZTogKCkgPT4ge1xuICAgICAgaWYgKHNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBjb25jZXB0T3BlbiB8fCBndWlkZU9wZW4pIHJldHVybjtcbiAgICAgIHNpbS5zdGF0ZS5wYXVzZWQgPSAhc2ltLnN0YXRlLnBhdXNlZDtcbiAgICAgIGF1ZGlvLnBsYXkoJ3VpJyk7XG4gICAgfSxcbiAgICBvblR1dG9yaWFsU2tpcDogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgndWknKTtcbiAgICAgIHNpbS5za2lwVHV0b3JpYWwoKTtcbiAgICB9LFxuICAgIG9uVHV0b3JpYWxOZXh0OiAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5KCd1aScpO1xuICAgICAgc2ltLmFkdmFuY2VUdXRvcmlhbE1hbnVhbCgpO1xuICAgIH0sXG4gICAgb25Db25jZXB0RGlzbWlzczogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgndWknKTtcbiAgICAgIGNvbmNlcHRPcGVuID0gZmFsc2U7XG4gICAgICB1aS5oaWRlQ29uY2VwdCgpO1xuICAgICAgaWYgKCFndWlkZU9wZW4pIHNpbS5zdGF0ZS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIG9uT3Blbkd1aWRlOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgYXVkaW8ucGxheSgndWknKTtcbiAgICAgIGd1aWRlT3BlbiA9IHRydWU7XG4gICAgICBpZiAoc2ltLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSBzaW0uc3RhdGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgIHVpLnNldEd1aWRlVmlzaWJsZSh0cnVlKTtcbiAgICB9LFxuICAgIG9uQ2xvc2VHdWlkZTogKCkgPT4ge1xuICAgICAgYXVkaW8ucGxheSgndWknKTtcbiAgICAgIGd1aWRlT3BlbiA9IGZhbHNlO1xuICAgICAgdWkuc2V0R3VpZGVWaXNpYmxlKGZhbHNlKTtcbiAgICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgIWNvbmNlcHRPcGVuKSB7XG4gICAgICAgIHNpbS5zdGF0ZS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG4gIH0pO1xuXG4gIHVpLnVwZGF0ZU11dGVMYWJlbChhdWRpby5pc011dGVkKCkpO1xuICB1aS5zeW5jU2xpZGVyc0Zyb21TdGF0ZShzaW0uc3RhdGUuY29udHJvbHMpO1xuXG4gIC8vIEludGVyYWN0aXZlIFAmSUQgQ2FudmFzIGNsaWNraW5nL3RhcHBpbmcgKFB1bXAgJiBQUlYgdmFsdmUpXG4gIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgaWYgKHNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBweCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCBweSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuXG4gICAgY29uc3QgcHVtcCA9IHJlbmRlcmVyLmhpdGJveGVzLnB1bXA7XG4gICAgaWYgKE1hdGguaHlwb3QocHggLSBwdW1wLngsIHB5IC0gcHVtcC55KSA8PSBNYXRoLm1heCgzNiwgcHVtcC5yICsgMTIpKSB7XG4gICAgICBpZiAoc2ltLnN0YXRlLmNsb2dBY3RpdmUpIHtcbiAgICAgICAgYXVkaW8ucGxheSgnbGV2ZXInKTtcbiAgICAgICAgc2ltLnB1bHNlRmx1c2hQdW1wKDAuNDUpO1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE4KTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB2ZW50ID0gcmVuZGVyZXIuaGl0Ym94ZXMudmVudDtcbiAgICBpZiAoTWF0aC5oeXBvdChweCAtIHZlbnQueCwgcHkgLSB2ZW50LnkpIDw9IE1hdGgubWF4KDM0LCB2ZW50LnIgKyAxMCkpIHtcbiAgICAgIHNpbS5zdGF0ZS5jb250cm9scy52ZW50T3BlbiA9ICFzaW0uc3RhdGUuY29udHJvbHMudmVudE9wZW47XG4gICAgICBhdWRpby5wbGF5KCdsZXZlcicpO1xuICAgICAgaWYgKHNpbS5zdGF0ZS5jb250cm9scy52ZW50T3BlbikgYXVkaW8ucGxheSgnc3RlYW0nLCB7IHZvbHVtZTogMC42IH0pO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmIChzaW0uc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBpZiAoZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ3VpJyk7XG4gICAgICAgIHNpbS5yZXNldCh0cnVlLCBzYXZlZC5oaWdoU2NvcmUpO1xuICAgICAgICB1aS5zeW5jU2xpZGVyc0Zyb21TdGF0ZShzaW0uc3RhdGUuY29udHJvbHMpO1xuICAgICAgICB1aS5yZW5kZXIoc2ltLnN0YXRlKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHNpbS5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChlLmNvZGUgPT09ICdLZXlWJykge1xuICAgICAgc2ltLnN0YXRlLmNvbnRyb2xzLnZlbnRPcGVuID0gIXNpbS5zdGF0ZS5jb250cm9scy52ZW50T3BlbjtcbiAgICAgIGF1ZGlvLnBsYXkoJ2xldmVyJyk7XG4gICAgICBpZiAoc2ltLnN0YXRlLmNvbnRyb2xzLnZlbnRPcGVuKSBhdWRpby5wbGF5KCdzdGVhbScsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlGJykge1xuICAgICAgaWYgKHNpbS5zdGF0ZS5jbG9nQWN0aXZlKSB7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2xldmVyJyk7XG4gICAgICAgIHNpbS5wdWxzZUZsdXNoUHVtcCgwLjQ1KTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICBjb25zdCBtdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHVpLnVwZGF0ZU11dGVMYWJlbChtdXRlZCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScgJiYgIWNvbmNlcHRPcGVuICYmICFndWlkZU9wZW4pIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHNpbS5zdGF0ZS5wYXVzZWQgPSAhc2ltLnN0YXRlLnBhdXNlZDtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIFJlc2l6ZSBoYW5kbGluZ1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gcmVuZGVyZXIucmVzaXplKCkpO1xuXG4gIC8vIEhhcmR3YXJlIGdhbWVwYWQgcG9sbGluZyAob3B0aW9uYWwgZXh0cmEgc3VwcG9ydClcbiAgbGV0IHByZXZHcEEgPSBmYWxzZTtcbiAgbGV0IHByZXZHcEIgPSBmYWxzZTtcbiAgZnVuY3Rpb24gcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgZ3AgPSBwYWRzWzBdO1xuICAgIGlmICghZ3AgfHwgc2ltLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgYnRuQSA9IEJvb2xlYW4oZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgYnRuQiA9IEJvb2xlYW4oZ3AuYnV0dG9uc1sxXT8ucHJlc3NlZCk7XG4gICAgaWYgKGJ0bkEgJiYgIXByZXZHcEEpIHtcbiAgICAgIHNpbS5zdGF0ZS5jb250cm9scy52ZW50T3BlbiA9ICFzaW0uc3RhdGUuY29udHJvbHMudmVudE9wZW47XG4gICAgICBhdWRpby5wbGF5KCdsZXZlcicpO1xuICAgIH1cbiAgICBpZiAoYnRuQiAmJiAhcHJldkdwQiAmJiBzaW0uc3RhdGUuY2xvZ0FjdGl2ZSkge1xuICAgICAgc2ltLnB1bHNlRmx1c2hQdW1wKDAuNDUpO1xuICAgICAgYXVkaW8ucGxheSgnbGV2ZXInKTtcbiAgICB9XG4gICAgcHJldkdwQSA9IGJ0bkE7XG4gICAgcHJldkdwQiA9IGJ0bkI7XG4gIH1cblxuICAvLyBEZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGYtaW5zcGVjdCAmIHBmLXBsYXl0ZXN0XG4gIGNvbnN0IGdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgY29uc3QgcyA9IHNpbS5zdGF0ZTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNjcmVlbjogcy5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiBNYXRoLnJvdW5kKHMuc2NvcmUpLFxuICAgICAgICBsaXZlczogTWF0aC5jZWlsKHMuaW50ZWdyaXR5IC8gMzQpLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBwdXJpdHk6IE51bWJlcihzLnB1cml0eS50b0ZpeGVkKDIpKSxcbiAgICAgICAgICBjb3JlVGVtcDogTnVtYmVyKHMuY29yZVRlbXAudG9GaXhlZCgxKSksXG4gICAgICAgICAgcHJlc3N1cmU6IE51bWJlcihzLnByZXNzdXJlLnRvRml4ZWQoMikpLFxuICAgICAgICAgIHZvbHVtZTogTWF0aC5yb3VuZChzLnZvbHVtZSksXG4gICAgICAgICAgY2xvZ0FjdGl2ZTogcy5jbG9nQWN0aXZlLFxuICAgICAgICAgIHN1cmdlVGltZXI6IE51bWJlcihzLnN1cmdlVGltZXIudG9GaXhlZCgxKSksXG4gICAgICAgICAgdHV0b3JpYWxBY3RpdmU6IHMudHV0b3JpYWxBY3RpdmUsXG4gICAgICAgICAgdHV0b3JpYWxTdGVwOiBzLnR1dG9yaWFsU3RlcFxuICAgICAgICB9XG4gICAgICB9O1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcER0ID0gMSAvIDYwO1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyBzdGVwRHQpKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzaW0uc3RlcChzdGVwRHQpO1xuICAgICAgICByZW5kZXJlci51cGRhdGUoc3RlcER0LCBzaW0uc3RhdGUpO1xuICAgICAgfVxuICAgICAgcmVuZGVyZXIucmVuZGVyKHNpbS5zdGF0ZSk7XG4gICAgICB1aS5yZW5kZXIoc2ltLnN0YXRlKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc2ltLnN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzaW0uc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBzdGFydFNoaWZ0KHdpdGhUdXRvcmlhbCA9IHRydWUpIHtcbiAgICAgIGNvbmNlcHRPcGVuID0gZmFsc2U7XG4gICAgICBndWlkZU9wZW4gPSBmYWxzZTtcbiAgICAgIHVpLmhpZGVDb25jZXB0KCk7XG4gICAgICB1aS5zZXRHdWlkZVZpc2libGUoZmFsc2UpO1xuICAgICAgc2ltLnJlc2V0KHdpdGhUdXRvcmlhbCwgc2F2ZWQuaGlnaFNjb3JlKTtcbiAgICAgIHVpLnN5bmNTbGlkZXJzRnJvbVN0YXRlKHNpbS5zdGF0ZS5jb250cm9scyk7XG4gICAgICB1aS5yZW5kZXIoc2ltLnN0YXRlKTtcbiAgICB9LFxuICAgIHRyaWdnZXJDbG9nKCkge1xuICAgICAgc2ltLnRyaWdnZXJDbG9nTm93KCk7XG4gICAgICB1aS5yZW5kZXIoc2ltLnN0YXRlKTtcbiAgICB9LFxuICAgIHNldENvbnRyb2xzKHBhcnRpYWw6IFBhcnRpYWw8Q29udHJvbFNldHRpbmdzPikge1xuICAgICAgT2JqZWN0LmFzc2lnbihzaW0uc3RhdGUuY29udHJvbHMsIHBhcnRpYWwpO1xuICAgICAgdWkuc3luY1NsaWRlcnNGcm9tU3RhdGUoc2ltLnN0YXRlLmNvbnRyb2xzKTtcbiAgICB9XG4gIH07XG4gIHdpbmRvdy5nYW1lID0gZ2FtZUhhbmRsZTtcblxuICAvLyBNYWluIDYwIEZQUyBsb29wXG4gIGxldCBsYXN0VGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICBmdW5jdGlvbiBmcmFtZShub3c6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vdyAtIGxhc3RUaW1lKSAvIDEwMDApKTtcbiAgICBsYXN0VGltZSA9IG5vdztcblxuICAgIHBvbGxHYW1lcGFkKCk7XG4gICAgc2ltLnN0ZXAoZHQpO1xuICAgIHJlbmRlcmVyLnVwZGF0ZShkdCwgc2ltLnN0YXRlKTtcbiAgICByZW5kZXJlci5yZW5kZXIoc2ltLnN0YXRlKTtcbiAgICB1aS5yZW5kZXIoc2ltLnN0YXRlKTtcblxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG4gIH1cblxuICByZW5kZXJlci5yZW5kZXIoc2ltLnN0YXRlKTtcbiAgdWkucmVuZGVyKHNpbS5zdGF0ZSk7XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFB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
