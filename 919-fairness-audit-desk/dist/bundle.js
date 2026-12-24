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
  var TRACKS = {
    bgm: "assets/audio/bgm_courtroom.mp3",
    click: "assets/audio/sfx_click.wav",
    slider: "assets/audio/sfx_slider.wav",
    discover: "assets/audio/sfx_discover.wav",
    mitigate: "assets/audio/sfx_mitigate.wav",
    warn: "assets/audio/sfx_warn.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    victory: "assets/audio/sfx_victory.wav"
  };
  var AuditAudio = class {
    mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: "fairness_audit_desk_muted",
      defaultSfxMinGapMs: 45
    });
    loaded = false;
    bgmStarted = false;
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.init().then(() => {
          this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
        });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      if (key === "bgm") return;
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      this.mgr.unlock();
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/canvasViz.ts
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = src;
    });
  }
  var JudgePortraitRenderer = class {
    canvas;
    ctx;
    sprite = null;
    mood = "concerned";
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      loadImage("assets/sprites/judge_portraits_4x1.png").then((img) => {
        this.sprite = img;
        this.draw();
      }).catch(() => {
        this.draw();
      });
    }
    setMood(mood) {
      if (this.mood !== mood) {
        this.mood = mood;
        this.draw();
      }
    }
    draw() {
      const { ctx, canvas } = this;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (!this.sprite) return;
      const cellIdx = this.mood === "attentive" ? 0 : this.mood === "concerned" ? 1 : 2;
      const sx = cellIdx * 256;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.sprite, sx, 0, 256, 256, 0, 0, w, h);
    }
  };
  var ParityGaugeRenderer = class {
    canvas;
    ctx;
    displayScore = 60;
    targetScore = 60;
    minParityTarget = 88;
    pulseTime = 0;
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
    }
    setTarget(score, minParityTarget) {
      this.targetScore = score;
      this.minParityTarget = minParityTarget;
    }
    step(dt) {
      this.pulseTime += dt;
      const lerp = 1 - Math.exp(-dt * 9);
      this.displayScore += (this.targetScore - this.displayScore) * lerp;
      this.draw();
    }
    draw() {
      const { ctx, canvas } = this;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h - 28;
      const r = Math.min(w * 0.4, h - 46);
      const startAngle = Math.PI;
      const endAngle = 2 * Math.PI;
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.stroke();
      const targetStartAngle = startAngle + this.minParityTarget / 100 * Math.PI;
      ctx.lineWidth = 22;
      ctx.lineCap = "butt";
      ctx.strokeStyle = "rgba(40, 194, 129, 0.28)";
      ctx.beginPath();
      ctx.arc(cx, cy, r, targetStartAngle, endAngle);
      ctx.stroke();
      const clamped = Math.max(0, Math.min(100, this.displayScore));
      const valAngle = startAngle + clamped / 100 * Math.PI;
      const isPassing = clamped >= this.minParityTarget;
      const arcColor = isPassing ? "#28c281" : clamped >= 74 ? "#f0a830" : "#e85555";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.strokeStyle = arcColor;
      ctx.beginPath();
      ctx.arc(cx, cy, r, startAngle, valAngle);
      ctx.stroke();
      const tx1 = cx + Math.cos(targetStartAngle) * (r - 15);
      const ty1 = cy + Math.sin(targetStartAngle) * (r - 15);
      const tx2 = cx + Math.cos(targetStartAngle) * (r + 15);
      const ty2 = cy + Math.sin(targetStartAngle) * (r + 15);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f0c96f";
      ctx.beginPath();
      ctx.moveTo(tx1, ty1);
      ctx.lineTo(tx2, ty2);
      ctx.stroke();
      const nx = cx + Math.cos(valAngle) * (r - 22);
      const ny = cy + Math.sin(valAngle) * (r - 22);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#f6f1e4";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.fillStyle = "#d4a84f";
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#131c2b";
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = isPassing ? "#9bf5cc" : "#f6f1e4";
      ctx.font = '700 28px "SpaceTelemetry", monospace';
      ctx.fillText(`${Math.round(clamped)}%`, cx, cy - 26);
      ctx.fillStyle = "#b7c3d6";
      ctx.font = '700 11px "SpaceTelemetry", monospace';
      ctx.fillText(`PARITY SCORE (GOAL \u2265 ${this.minParityTarget}%)`, cx, h - 6);
      if (isPassing) {
        const glow = 0.55 + 0.45 * Math.sin(this.pulseTime * 5);
        ctx.fillStyle = `rgba(40, 194, 129, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx + r - 8, cy - 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  var ErrorBarsRenderer = class {
    canvas;
    ctx;
    targetMatrices = [];
    displayFnr = [];
    displayFpr = [];
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
    }
    setMatrices(matrices) {
      this.targetMatrices = matrices;
      if (this.displayFnr.length !== matrices.length) {
        this.displayFnr = matrices.map((m) => m.fnr);
        this.displayFpr = matrices.map((m) => m.fpr);
      }
    }
    step(dt) {
      const lerp = 1 - Math.exp(-dt * 10);
      for (let i = 0; i < this.targetMatrices.length; i++) {
        this.displayFnr[i] += (this.targetMatrices[i].fnr - this.displayFnr[i]) * lerp;
        this.displayFpr[i] += (this.targetMatrices[i].fpr - this.displayFpr[i]) * lerp;
      }
      this.draw();
    }
    draw() {
      const { ctx, canvas } = this;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (this.targetMatrices.length === 0) return;
      const padX = 12;
      const barLeft = 12;
      const barMaxW = w - 74;
      const maxScale = 55;
      ctx.textAlign = "left";
      ctx.font = '700 11px "SpaceTelemetry", monospace';
      ctx.fillStyle = "#f0c96f";
      ctx.fillText("LIVE ERROR BARS (LOWER & ALIGNED = FAIRER)", padX, 16);
      ctx.fillStyle = "#e85555";
      ctx.fillRect(padX, 24, 10, 8);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = '400 11px "VarelaBody", sans-serif';
      ctx.fillText("False Neg. (Missed Qualified)", padX + 14, 32);
      ctx.fillStyle = "#f0a830";
      ctx.fillRect(padX + 186, 24, 10, 8);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText("False Pos.", padX + 200, 32);
      const startY = 46;
      const count = this.targetMatrices.length;
      const rowH = Math.min(54, (h - startY - 8) / count);
      const avgFnr = this.displayFnr.reduce((acc, v) => acc + v, 0) / Math.max(1, this.displayFnr.length);
      const guideX = barLeft + Math.min(1, avgFnr / maxScale) * barMaxW;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(40, 194, 129, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(guideX, startY - 2);
      ctx.lineTo(guideX, startY + rowH * count - 6);
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < count; i++) {
        const m = this.targetMatrices[i];
        const y = startY + i * rowH;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(padX + 4, y + 7, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f3f5f8";
        ctx.font = '700 12px "VarelaBody", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText(m.subgroupName, padX + 13, y + 11);
        const fnrVal = Math.max(0, this.displayFnr[i]);
        const fnrW = Math.min(1, fnrVal / maxScale) * barMaxW;
        ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
        ctx.fillRect(barLeft, y + 16, barMaxW, 11);
        ctx.fillStyle = fnrVal > 20 ? "#e85555" : fnrVal > 13 ? "#f0a830" : "#28c281";
        ctx.fillRect(barLeft, y + 16, Math.max(4, fnrW), 11);
        ctx.fillStyle = "#ffffff";
        ctx.font = '700 11px "SpaceTelemetry", monospace';
        ctx.textAlign = "right";
        ctx.fillText(`${fnrVal.toFixed(1)}%`, w - 8, y + 25);
        const fprVal = Math.max(0, this.displayFpr[i]);
        const fprW = Math.min(1, fprVal / maxScale) * barMaxW;
        ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
        ctx.fillRect(barLeft, y + 30, barMaxW, 8);
        ctx.fillStyle = "#f0a830";
        ctx.fillRect(barLeft, y + 30, Math.max(3, fprW), 8);
        ctx.fillStyle = "#b7c3d6";
        ctx.font = '700 10px "SpaceTelemetry", monospace';
        ctx.fillText(`${fprVal.toFixed(1)}%`, w - 8, y + 38);
      }
    }
  };
  var StampAnimationRenderer = class {
    canvas;
    ctx;
    stampImg = null;
    judgeImg = null;
    active = false;
    elapsed = 0;
    stampedTriggered = false;
    caseTitle = "";
    particles = [];
    onImpactCallback = null;
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      loadImage("assets/sprites/approval_stamp.png").then((img) => {
        this.stampImg = img;
      });
      loadImage("assets/sprites/judge_portraits_4x1.png").then((img) => {
        this.judgeImg = img;
      });
    }
    start(caseTitle, onImpact) {
      this.active = true;
      this.elapsed = 0;
      this.stampedTriggered = false;
      this.caseTitle = caseTitle;
      this.particles = [];
      this.onImpactCallback = onImpact;
      this.draw();
    }
    stop() {
      this.active = false;
    }
    step(dt) {
      if (!this.active) return;
      this.elapsed += dt;
      if (!this.stampedTriggered && this.elapsed >= 0.42) {
        this.stampedTriggered = true;
        this.spawnParticles();
        this.onImpactCallback?.();
      }
      for (const p of this.particles) {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 240 * dt;
      }
      this.particles = this.particles.filter((p) => p.life < p.maxLife);
      this.draw();
    }
    spawnParticles() {
      const cx = this.canvas.width * 0.62;
      const cy = this.canvas.height * 0.56;
      const palette = ["#28c281", "#9bf5cc", "#f0c96f", "#ffffff"];
      for (let i = 0; i < 36; i++) {
        const angle = Math.PI * 2 * i / 36 + (Math.random() - 0.5) * 0.35;
        const speed = 70 + Math.random() * 190;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 65,
          size: 3 + Math.random() * 4.5,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 0.75 + Math.random() * 0.55
        });
      }
    }
    draw() {
      const { ctx, canvas } = this;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      let shakeX = 0;
      let shakeY = 0;
      if (this.stampedTriggered && this.elapsed < 0.72) {
        const mag = (1 - (this.elapsed - 0.42) / 0.3) * 7;
        shakeX = (Math.random() - 0.5) * mag * 2;
        shakeY = (Math.random() - 0.5) * mag * 2;
      }
      ctx.save();
      ctx.translate(shakeX, shakeY);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#1d2b44");
      grad.addColorStop(1, "#101827");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      if (this.judgeImg) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(18, 28, 152, 152, 14);
        ctx.clip();
        ctx.fillStyle = "#243654";
        ctx.fillRect(18, 28, 152, 152);
        ctx.drawImage(this.judgeImg, 512, 0, 256, 256, 18, 28, 152, 152);
        ctx.restore();
        ctx.strokeStyle = "#d4a84f";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(18, 28, 152, 152, 14);
        ctx.stroke();
        ctx.fillStyle = "#f0c96f";
        ctx.font = '700 13px "SpectralDisplay", Georgia, serif';
        ctx.textAlign = "center";
        ctx.fillText("Judge Alvarez", 94, 202);
        ctx.fillStyle = "#9bf5cc";
        ctx.font = '700 11px "SpaceTelemetry", monospace';
        ctx.fillText("SIGN-OFF GRANTED", 94, 220);
      }
      const docX = 196;
      const docY = 22;
      const docW = w - 216;
      const docH = h - 44;
      ctx.fillStyle = "#f6f1e4";
      ctx.beginPath();
      ctx.roundRect(docX, docY, docW, docH, 10);
      ctx.fill();
      ctx.strokeStyle = "#c8b68e";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#1b2840";
      ctx.font = '700 11px "SpaceTelemetry", monospace';
      ctx.textAlign = "left";
      ctx.fillText("OFFICIAL AI GOVERNANCE CERTIFICATE", docX + 18, docY + 26);
      ctx.fillStyle = "#2d3b52";
      ctx.font = '700 16px "SpectralDisplay", Georgia, serif';
      ctx.fillText(this.caseTitle, docX + 18, docY + 50);
      ctx.strokeStyle = "rgba(27, 40, 64, 0.16)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const ly = docY + 72 + i * 24;
        ctx.beginPath();
        ctx.moveTo(docX + 18, ly);
        ctx.lineTo(docX + docW - 18, ly);
        ctx.stroke();
      }
      if (this.stampedTriggered) {
        const sealAlpha = Math.min(1, (this.elapsed - 0.42) * 8);
        ctx.save();
        ctx.translate(docX + docW * 0.52, docY + docH * 0.6);
        ctx.rotate(-0.14);
        ctx.globalAlpha = sealAlpha;
        ctx.strokeStyle = "#148f5a";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(-124, -40, 248, 80, 10);
        ctx.stroke();
        ctx.strokeStyle = "rgba(20, 143, 90, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-117, -33, 234, 66, 7);
        ctx.stroke();
        ctx.fillStyle = "#148f5a";
        ctx.textAlign = "center";
        ctx.font = '700 22px "SpaceTelemetry", monospace';
        ctx.fillText("FAIR & CLEARED", 0, -4);
        ctx.font = '700 12px "SpaceTelemetry", monospace';
        ctx.fillText("APPROVED FOR DEPLOYMENT", 0, 20);
        ctx.restore();
      }
      if (this.stampImg) {
        let stampY = -90;
        let stampScale = 1.2;
        let stampAlpha = 1;
        if (this.elapsed < 0.42) {
          const p = Math.pow(this.elapsed / 0.42, 2.4);
          stampY = -70 + p * 165;
          stampScale = 1.35 - p * 0.35;
        } else if (this.elapsed < 0.65) {
          stampY = 95;
          stampScale = 1;
        } else {
          const lift = Math.min(1, (this.elapsed - 0.65) / 0.55);
          stampY = 95 - lift * 140;
          stampScale = 1 + lift * 0.15;
          stampAlpha = Math.max(0, 1 - lift * 1.15);
        }
        if (stampAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = stampAlpha;
          const sw = 128 * stampScale;
          const sh = 128 * stampScale;
          ctx.drawImage(this.stampImg, docX + docW * 0.52 - sw / 2, stampY - sh / 2, sw, sh);
          ctx.restore();
        }
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  };

  // src/data.ts
  var GLOSSARY_ENTRIES = [
    {
      id: "proxy",
      term: "Proxy Variable",
      definition: "A seemingly harmless piece of data (like a postal code or school name) that closely mirrors a sensitive group (like neighborhood or background). Even if you delete the sensitive label, an AI can still treat groups unfairly through the proxy."
    },
    {
      id: "confusion_matrix",
      term: "Confusion Matrix",
      definition: "A 2x2 scorecard that compares what the AI predicted against what was actually true. It counts True Positives (rightly approved), False Negatives (qualified people unfairly rejected), False Positives (unqualified people approved), and True Negatives (rightly rejected)."
    },
    {
      id: "fn_fp",
      term: "False Negative vs. False Positive",
      definition: "A False Negative (FN) means a qualified person was unfairly turned down. A False Positive (FP) means someone who did not meet the criteria was approved anyway. Fair AI checks both error rates across every group."
    },
    {
      id: "parity",
      term: "Subgroup Parity Score",
      definition: "A 0% to 100% fairness score measuring how closely error rates match across different groups. Higher parity means qualified people have an equal shot no matter which group they belong to."
    },
    {
      id: "rebalance",
      term: "Training Data Rebalancing",
      definition: "Adjusting the training examples so underrepresented groups get fair weight. When an AI learns from balanced data, it makes fewer unfair mistakes on smaller or historically overlooked groups."
    },
    {
      id: "hitl",
      term: "Human-in-the-Loop (HITL)",
      definition: "A governance safeguard where borderline or uncertain AI decisions are routed to a trained human reviewer instead of being automatically rejected by the computer."
    },
    {
      id: "threshold",
      term: "AI Approval Cutoff (Threshold)",
      definition: "The confidence score an applicant needs to be approved by the AI. Lowering it catches more qualified applicants (fewer False Negatives), while raising it reduces risky approvals (fewer False Positives)."
    },
    {
      id: "transparency",
      term: "Transparency Constraints",
      definition: "Clear, measurable rules a model must pass before it is allowed into the real world\u2014such as high subgroup parity, zero hidden proxies, strong overall accuracy, and a realistic human-review budget."
    }
  ];
  var FIRST_PROXY_CONCEPT = {
    id: "first_proxy_found",
    badge: "EVIDENCE UNCOVERED",
    title: "Hidden Proxy Variable Detected!",
    body: "Even though the developers deleted the sensitive group column, this feature has a very strong correlation with that group. The AI quietly learned to use it as a stand-in!",
    example: "Real-World Insight: Redacting (removing) high-correlation proxy columns stops the AI from guessing a person\u2019s background through indirect clues\u2014without removing genuinely useful skills or bill history."
  };
  var GUIDED_TOUR_STEPS = [
    {
      targetId: "panel-judge",
      title: "1. Welcome to the Fairness Audit Desk",
      body: "You are an independent AI Auditor. Judge Alvarez needs you to inspect real-world AI models before they can be used on people. Your mission: meet every Courtroom Clearance Constraint.",
      callout: 'Case 01: Metro Credit Union deleted "Neighborhood Group" from its loan AI, thinking that made it fair\u2014but Eastside applicants are still denied far more often!'
    },
    {
      targetId: "panel-matrices",
      title: "2. Inspect the Confusion Matrices",
      body: "These 2x2 scorecards show how the AI performs on each group. Look at FN (False Negatives): qualified people who were unfairly rejected. Notice Eastside has a much higher False Negative Rate than Westside."
    },
    {
      targetId: "panel-proxies",
      title: "3. Uncover Hidden Proxy Bias",
      body: 'Why is the AI still biased if Neighborhood Group was removed? Click "Scan" on Postal Code (ZIP) here! Postal codes map almost 1-to-1 to neighborhoods, acting as a hidden proxy variable.',
      callout: "Tip: Redact high-correlation proxies (red bars), but keep legitimate low-correlation features like Bill History so the model stays accurate!"
    },
    {
      targetId: "panel-controls",
      title: "4. Rebalance & Add Human Oversight",
      body: "Use Training Data Rebalance to give underrepresented groups equal weight, and adjust Human-in-the-Loop Review so borderline cases go to a real person instead of an automatic rejection."
    },
    {
      targetId: "panel-parity",
      title: "5. Watch Parity & Error Bars Update Live",
      body: "As you redact proxies and tune the sliders, watch the Subgroup Error Bars shrink and line up in real time while the brass Parity Gauge climbs into the emerald target zone!"
    },
    {
      targetId: "panel-constraints",
      title: "6. Earn the Judge\u2019s Clearance Stamp",
      body: 'Once every constraint turns green, click "Submit to Judge" to receive the official Courtroom Clearance Stamp and unlock the next real-world case!'
    }
  ];
  var AUDIT_CASES = [
    {
      id: "case_loan",
      numberLabel: "CASE 01 OF 03",
      shortTitle: "01: Loan AI",
      title: "Metro Community Loan Model",
      domain: "Community Lending",
      removedLabel: "Neighborhood Group",
      briefing: "Metro Credit Union removed Neighborhood Group from its loan dataset, yet qualified Eastside applicants are still rejected far more often than Westside applicants.",
      judgeIntroQuote: '"They deleted Neighborhood Group, yet Eastside families are still denied at twice the rate. Scan the columns for a hidden proxy!"',
      judgeClearedSummary: "You uncovered how Postal Code (ZIP) acted as a hidden proxy for neighborhood, rebalanced the training data, and brought Eastside and Westside error rates into clear alignment.",
      subgroups: [
        {
          id: "westside",
          name: "Westside Applicants",
          population: 200,
          qualifiedRate: 0.65,
          baseFnr: 11,
          baseFpr: 10,
          proxyVulnerability: 0,
          color: "#4ea8de"
        },
        {
          id: "eastside",
          name: "Eastside Applicants",
          population: 200,
          qualifiedRate: 0.65,
          baseFnr: 18,
          baseFpr: 12,
          proxyVulnerability: 1,
          color: "#f0a830"
        }
      ],
      features: [
        {
          id: "postal_code",
          name: "Postal Code (ZIP)",
          proxyCorrelation: 0.89,
          isProxy: true,
          biasWeight: 22,
          accuracyImpact: 0,
          explanation: "HIGH PROXY ALERT (89% match): Postal codes tightly mirror Neighborhood Group, letting the AI quietly penalize Eastside applicants."
        },
        {
          id: "bill_history",
          name: "On-Time Bill History",
          proxyCorrelation: 0.14,
          isProxy: false,
          biasWeight: 0,
          accuracyImpact: 9,
          explanation: "Legitimate Feature (14% match): Tracks whether applicants pay monthly bills on time. Keep this so the AI makes accurate decisions!"
        },
        {
          id: "income_ratio",
          name: "Debt-to-Income Ratio",
          proxyCorrelation: 0.18,
          isProxy: false,
          biasWeight: 0,
          accuracyImpact: 8,
          explanation: "Legitimate Feature (18% match): Measures whether a household can afford monthly loan payments. Removing it hurts model accuracy."
        }
      ],
      constraints: {
        minParity: 88,
        minAccuracy: 82,
        maxHitlBudget: 25,
        requireProxiesMitigated: true
      },
      introConcept: {
        id: "case_01_intro",
        badge: "CASE 01 BRIEFING",
        title: 'Why "Blind" AI Can Still Be Unfair',
        body: "Removing a sensitive label like Neighborhood Group does NOT automatically make an AI fair. If another column\u2014like a Postal Code\u2014closely mirrors that group, the AI can still learn the same bias indirectly.",
        example: "Your Goal: Scan the dataset columns, redact hidden proxies, and adjust the rebalancing & human-review sliders until all Courtroom Clearance Constraints turn green."
      },
      initialRebalance: 0,
      initialHitl: 0,
      initialThreshold: 54
    },
    {
      id: "case_hiring",
      numberLabel: "CASE 02 OF 03",
      shortTitle: "02: Hiring AI",
      title: "BrightFuture Tech Hiring Screener",
      domain: "Resume Screening",
      removedLabel: "Socioeconomic Background",
      briefing: "A tech hiring AI screens junior developer applications. Qualified graduates from Public State Colleges are being filtered out far more often than Private Prep graduates.",
      judgeIntroQuote: '"Two hidden proxies are lurking in these resumes\u2014and human reviewers only have capacity for 20% of applicants. Audit carefully!"',
      judgeClearedSummary: "You exposed both School Name and Commute Zone as proxies while protecting Coding Portfolio Score, then paired training rebalancing with smart Human-in-the-Loop review.",
      subgroups: [
        {
          id: "private_prep",
          name: "Private Prep Grads",
          population: 200,
          qualifiedRate: 0.6,
          baseFnr: 10,
          baseFpr: 11,
          proxyVulnerability: 0,
          color: "#4ea8de"
        },
        {
          id: "public_state",
          name: "Public State Grads",
          population: 200,
          qualifiedRate: 0.6,
          baseFnr: 19,
          baseFpr: 12,
          proxyVulnerability: 1,
          color: "#f0a830"
        }
      ],
      features: [
        {
          id: "school_name",
          name: "School Name",
          proxyCorrelation: 0.86,
          isProxy: true,
          biasWeight: 16,
          accuracyImpact: 0,
          explanation: "HIGH PROXY ALERT (86% match): The AI learned to favor expensive private school names over actual coding skill."
        },
        {
          id: "commute_zone",
          name: "Commute Transit Zone",
          proxyCorrelation: 0.72,
          isProxy: true,
          biasWeight: 11,
          accuracyImpact: 0,
          explanation: "HIDDEN PROXY ALERT (72% match): Transit zones mirror student housing wealth and unfairly screen out qualified commuters."
        },
        {
          id: "coding_portfolio",
          name: "Coding Portfolio Score",
          proxyCorrelation: 0.13,
          isProxy: false,
          biasWeight: 0,
          accuracyImpact: 11,
          explanation: "Legitimate Feature (13% match): Measures real programming projects graded blindly. Keep this active!"
        },
        {
          id: "teamwork_rubric",
          name: "Teamwork Exercise",
          proxyCorrelation: 0.11,
          isProxy: false,
          biasWeight: 0,
          accuracyImpact: 8,
          explanation: "Legitimate Feature (11% match): Evaluates collaborative problem solving across all candidates fairly."
        }
      ],
      constraints: {
        minParity: 90,
        minAccuracy: 83,
        maxHitlBudget: 20,
        requireProxiesMitigated: true
      },
      introConcept: {
        id: "case_02_hitl",
        badge: "NEW MECHANIC: HUMAN-IN-THE-LOOP",
        title: "Using Human Reviewers Wisely",
        body: "In real hiring pipelines, AI shouldn\u2019t make borderline rejections alone. Raising the Human-in-the-Loop slider sends uncertain resumes to a real human reviewer, cutting down False Negatives.",
        example: "Governance Constraint: Human reviewers have limited time! Keep the Human Review workload at or below 20% while hitting 90%+ Subgroup Parity."
      },
      initialRebalance: 10,
      initialHitl: 0,
      initialThreshold: 55
    },
    {
      id: "case_scholarship",
      numberLabel: "CASE 03 OF 03",
      shortTitle: "03: Scholarship AI",
      title: "Regional STEM Scholarship Allocator",
      domain: "Education Grants",
      removedLabel: "Regional School Funding Tier",
      briefing: "A statewide STEM scholarship AI evaluates Urban, Suburban, and Rural high schoolers. Under-resourced Rural and Urban students face steep False Negative gaps.",
      judgeIntroQuote: '"Three student groups, two sneaky proxies, and strict accuracy standards. Prove your governance desk can handle real-world complexity!"',
      judgeClearedSummary: "Outstanding audit! You balanced fairness across Urban, Suburban, and Rural students while keeping accuracy high and human review within budget.",
      subgroups: [
        {
          id: "suburban",
          name: "Suburban Students",
          population: 200,
          qualifiedRate: 0.62,
          baseFnr: 10,
          baseFpr: 10,
          proxyVulnerability: 0,
          color: "#4ea8de"
        },
        {
          id: "urban",
          name: "Urban Students",
          population: 200,
          qualifiedRate: 0.62,
          baseFnr: 17,
          baseFpr: 11,
          proxyVulnerability: 0.85,
          color: "#f0a830"
        },
        {
          id: "rural",
          name: "Rural Students",
          population: 200,
          qualifiedRate: 0.62,
          baseFnr: 20,
          baseFpr: 12,
          proxyVulnerability: 1,
          color: "#c77dff"
        }
      ],
      features: [
        {
          id: "district_code",
          name: "High School District Code",
          proxyCorrelation: 0.88,
          isProxy: true,
          biasWeight: 15,
          accuracyImpact: 0,
          explanation: "HIGH PROXY ALERT (88% match): District IDs directly reveal school funding tiers and penalize Rural and Urban students."
        },
        {
          id: "club_fee_tier",
          name: "Paid Robotics Club Tier",
          proxyCorrelation: 0.77,
          isProxy: true,
          biasWeight: 12,
          accuracyImpact: 0,
          explanation: "HIDDEN PROXY ALERT (77% match): Measures whether a school can afford expensive clubs rather than student STEM talent."
        },
        {
          id: "stem_project",
          name: "STEM Project Rubric",
          proxyCorrelation: 0.12,
          isProxy: false,
          biasWeight: 0,
          accuracyImpact: 11,
          explanation: "Legitimate Feature (12% match): Evaluates creativity and scientific method using low-cost materials available everywhere."
        },
        {
          id: "lab_notes",
          name: "Lab Experiment Notes",
          proxyCorrelation: 0.09,
          isProxy: false,
          biasWeight: 0,
          accuracyImpact: 8,
          explanation: "Legitimate Feature (9% match): Shows how clearly a student documents hypotheses and evidence."
        }
      ],
      constraints: {
        minParity: 91,
        minAccuracy: 84,
        maxHitlBudget: 22,
        requireProxiesMitigated: true
      },
      introConcept: {
        id: "case_03_multi",
        badge: "FINAL GOVERNANCE CHALLENGE",
        title: "Multi-Group Fairness & Transparency",
        body: "Real-world AI rarely affects just two groups. Here you must audit Urban, Suburban, and Rural students at the same time\u2014making sure no single group is left behind.",
        example: "Tip: Tune the AI Approval Cutoff alongside Rebalancing and Human-in-the-Loop Review to keep Accuracy \u2265 84% and Parity \u2265 91% simultaneously!"
      },
      initialRebalance: 0,
      initialHitl: 5,
      initialThreshold: 56
    }
  ];

  // src/sim.ts
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function evaluateAudit(auditCase, controls) {
    const mitigatedSet = new Set(controls.mitigatedFeatureIds);
    let unmitigatedProxyBias = 0;
    let totalProxiesCount = 0;
    let proxiesMitigatedCount = 0;
    let wronglyRedactedCount = 0;
    let accuracyPenalty = 0;
    for (const feat of auditCase.features) {
      const isMitigated = mitigatedSet.has(feat.id);
      if (feat.isProxy) {
        totalProxiesCount++;
        if (isMitigated) {
          proxiesMitigatedCount++;
        } else {
          unmitigatedProxyBias += feat.biasWeight;
        }
      } else if (isMitigated) {
        wronglyRedactedCount++;
        accuracyPenalty += feat.accuracyImpact;
      }
    }
    const rebalanceFactor = controls.rebalancePct / 100;
    const overRebalanceFprLift = Math.max(0, (controls.rebalancePct - 85) * 0.12);
    const hitlLoadPct = controls.hitlBandPct;
    const hitlErrorCut = hitlLoadPct * 0.34;
    const thresholdDelta = controls.thresholdPct - 50;
    const thresholdFnrShift = thresholdDelta * 0.55;
    const thresholdFprShift = -thresholdDelta * 0.45;
    const matrices = auditCase.subgroups.map((sg) => {
      const qualifiedCount = Math.round(sg.population * sg.qualifiedRate);
      const unqualifiedCount = sg.population - qualifiedCount;
      const proxyPenalty = unmitigatedProxyBias * sg.proxyVulnerability;
      const structuralFnr = sg.baseFnr - (sg.baseFnr - 10) * rebalanceFactor * 0.85;
      const rawFnr = structuralFnr + proxyPenalty * (1 - rebalanceFactor * 0.22) + thresholdFnrShift - hitlErrorCut * (0.75 + 0.35 * sg.proxyVulnerability) + accuracyPenalty * 0.45;
      const rawFpr = sg.baseFpr + thresholdFprShift + overRebalanceFprLift * (1 - sg.proxyVulnerability * 0.5) - hitlErrorCut * 0.42 + accuracyPenalty * 0.55;
      const fnr = clamp(rawFnr, 2, 72);
      const fpr = clamp(rawFpr, 2, 60);
      const fn = clamp(Math.round(fnr / 100 * qualifiedCount), 0, qualifiedCount);
      const tp = qualifiedCount - fn;
      const fp = clamp(Math.round(fpr / 100 * unqualifiedCount), 0, unqualifiedCount);
      const tn = unqualifiedCount - fp;
      const actualFnr = qualifiedCount > 0 ? fn / qualifiedCount * 100 : 0;
      const actualFpr = unqualifiedCount > 0 ? fp / unqualifiedCount * 100 : 0;
      const accuracy = (tp + tn) / sg.population * 100;
      const approvalRate = (tp + fp) / sg.population * 100;
      return {
        subgroupId: sg.id,
        subgroupName: sg.name,
        color: sg.color,
        tp,
        fp,
        fn,
        tn,
        fnr: Math.round(actualFnr * 10) / 10,
        fpr: Math.round(actualFpr * 10) / 10,
        accuracy: Math.round(accuracy * 10) / 10,
        approvalRate: Math.round(approvalRate * 10) / 10
      };
    });
    const fnrs = matrices.map((m) => m.fnr);
    const fprs = matrices.map((m) => m.fpr);
    const fnrGap = Math.round((Math.max(...fnrs) - Math.min(...fnrs)) * 10) / 10;
    const fprGap = Math.round((Math.max(...fprs) - Math.min(...fprs)) * 10) / 10;
    const avgAccuracy = Math.round(matrices.reduce((acc, m) => acc + m.accuracy, 0) / matrices.length * 10) / 10;
    const combinedGap = fnrGap * 1.45 + fprGap * 0.75;
    const parityScore = Math.round(clamp(100 - combinedGap * 1.35, 18, 100));
    const c = auditCase.constraints;
    const proxiesOk = !c.requireProxiesMitigated || proxiesMitigatedCount >= totalProxiesCount;
    const parityOk = parityScore >= c.minParity;
    const accuracyOk = avgAccuracy >= c.minAccuracy;
    const budgetOk = hitlLoadPct <= c.maxHitlBudget;
    const constraints = [
      {
        id: "proxies",
        label: "Hidden Proxies Mitigated",
        currentText: `${proxiesMitigatedCount}/${totalProxiesCount}`,
        targetText: `${totalProxiesCount}/${totalProxiesCount}`,
        met: proxiesOk
      },
      {
        id: "parity",
        label: "Subgroup Parity Score",
        currentText: `${parityScore}%`,
        targetText: `\u2265 ${c.minParity}%`,
        met: parityOk
      },
      {
        id: "accuracy",
        label: "Model Accuracy Floor",
        currentText: `${Math.round(avgAccuracy)}%`,
        targetText: `\u2265 ${c.minAccuracy}%`,
        met: accuracyOk
      },
      {
        id: "budget",
        label: "Human Review Budget",
        currentText: `${hitlLoadPct}%`,
        targetText: `\u2264 ${c.maxHitlBudget}%`,
        met: budgetOk
      }
    ];
    const allConstraintsMet = constraints.every((item) => item.met);
    let judgeMood = "attentive";
    let judgeQuote = auditCase.judgeIntroQuote;
    if (allConstraintsMet) {
      judgeMood = "proud";
      judgeQuote = '"Excellent governance work! Every fairness and transparency constraint is satisfied. Submit the dossier for my official clearance stamp!"';
    } else if (wronglyRedactedCount > 0) {
      judgeMood = "concerned";
      judgeQuote = '"Hold on\u2014redacting a legitimate low-correlation feature dropped model accuracy! Restore valid evidence columns and target only hidden proxies."';
    } else if (!budgetOk) {
      judgeMood = "concerned";
      judgeQuote = `"Our human review team is overloaded at ${hitlLoadPct}%. Bring Human-in-the-Loop review back to ${c.maxHitlBudget}% or below."`;
    } else if (!proxiesOk) {
      judgeMood = "concerned";
      judgeQuote = '"There is still an unmitigated proxy column leaking group bias into the predictions. Scan and redact every high-correlation proxy!"';
    } else if (!parityOk) {
      judgeMood = "attentive";
      judgeQuote = '"Great catch on the proxies! Now tune Training Data Rebalance and Human-in-the-Loop Review to shrink the remaining error gap."';
    } else if (!accuracyOk) {
      judgeMood = "attentive";
      judgeQuote = '"Fairness parity looks strong, but overall accuracy needs a boost. Try fine-tuning the AI Approval Cutoff or Human Review band."';
    }
    return {
      matrices,
      parityScore,
      accuracy: Math.round(avgAccuracy),
      fnrGap: Math.round(fnrGap),
      fprGap: Math.round(fprGap),
      hitlLoadPct,
      proxiesMitigatedCount,
      totalProxiesCount,
      wronglyRedactedCount,
      constraints,
      allConstraintsMet,
      judgeMood,
      judgeQuote
    };
  }

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    score: 0,
    clearedCaseIds: [],
    seenConcepts: [],
    tourCompleted: false
  };
  var FairnessAuditGame = class {
    audio = new AuditAudio();
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    caseIndex = 0;
    controls = this.makeInitialControls(AUDIT_CASES[0]);
    result = evaluateAudit(AUDIT_CASES[0], this.controls);
    tourActive = false;
    tourStep = 0;
    paused = false;
    lastRafMs = 0;
    judgeViz;
    gaugeViz;
    barsViz;
    stampViz;
    logEntries = [];
    // DOM References
    titleScreen = document.getElementById("title-screen");
    deskWorkspace = document.getElementById("desk-workspace");
    caseKicker = document.getElementById("case-kicker");
    caseName = document.getElementById("case-name");
    caseSwitcher = document.getElementById("case-switcher");
    hudScore = document.getElementById("hud-score");
    btnMute = document.getElementById("btn-mute");
    judgeStatusTag = document.getElementById("judge-status-tag");
    judgeQuote = document.getElementById("judge-quote");
    constraintsList = document.getElementById("constraints-list");
    proxyList = document.getElementById("proxy-list");
    matricesGrid = document.getElementById("matrices-grid");
    kpiAccuracy = document.getElementById("kpi-accuracy");
    kpiFnrGap = document.getElementById("kpi-fnr-gap");
    kpiHitl = document.getElementById("kpi-hitl");
    sliderRebalance = document.getElementById("slider-rebalance");
    sliderHitl = document.getElementById("slider-hitl");
    sliderThreshold = document.getElementById("slider-threshold");
    valRebalance = document.getElementById("val-rebalance");
    valHitl = document.getElementById("val-hitl");
    valThreshold = document.getElementById("val-threshold");
    hitlBudgetNote = document.getElementById("hitl-budget-note");
    readinessBanner = document.getElementById("readiness-banner");
    btnSubmit = document.getElementById("btn-submit-audit");
    auditLogEl = document.getElementById("audit-log");
    tourBackdrop = document.getElementById("tour-backdrop");
    tourStepPill = document.getElementById("tour-step-pill");
    tourTitle = document.getElementById("tour-title");
    tourBody = document.getElementById("tour-body");
    tourCallout = document.getElementById("tour-callout");
    btnTourPrev = document.getElementById("btn-tour-prev");
    btnTourNext = document.getElementById("btn-tour-next");
    conceptModal = document.getElementById("concept-modal");
    conceptBadge = document.getElementById("concept-badge");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptExample = document.getElementById("concept-example");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    signoffModal = document.getElementById("signoff-modal");
    signoffTitle = document.getElementById("signoff-title");
    signoffSummary = document.getElementById("signoff-summary");
    signoffStats = document.getElementById("signoff-stats");
    btnSignoffNext = document.getElementById("btn-signoff-next");
    async boot() {
      this.judgeViz = new JudgePortraitRenderer(
        document.getElementById("judge-canvas")
      );
      this.gaugeViz = new ParityGaugeRenderer(
        document.getElementById("parity-gauge-canvas")
      );
      this.barsViz = new ErrorBarsRenderer(
        document.getElementById("error-bars-canvas")
      );
      this.stampViz = new StampAnimationRenderer(
        document.getElementById("stamp-canvas")
      );
      this.bindEvents();
      this.renderGlossary();
      this.registerWindowHandle();
      const loaded = await loadState("fairness_audit_save", DEFAULT_SAVE);
      if (loaded && typeof loaded === "object") {
        this.save = {
          schemaVersion: 1,
          score: Number.isFinite(loaded.score) ? Number(loaded.score) : 0,
          clearedCaseIds: Array.isArray(loaded.clearedCaseIds) ? loaded.clearedCaseIds : [],
          seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
          tourCompleted: Boolean(loaded.tourCompleted)
        };
      }
      registerAutoSave(() => ({ fairness_audit_save: this.save }), { intervalMs: 12e3 });
      this.audio.init();
      this.updateMuteLabel();
      this.syncSimulationAndUI();
      await document.fonts.ready;
      this.lastRafMs = performance.now();
      requestAnimationFrame(this.loop);
    }
    makeInitialControls(c) {
      return {
        rebalancePct: c.initialRebalance,
        hitlBandPct: c.initialHitl,
        thresholdPct: c.initialThreshold,
        scannedFeatureIds: [],
        mitigatedFeatureIds: []
      };
    }
    get currentCase() {
      return AUDIT_CASES[this.caseIndex];
    }
    bindEvents() {
      document.getElementById("btn-start-game").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("click");
        this.startGame();
      });
      document.getElementById("btn-title-glossary").addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.play("click");
        this.openGlossary();
      });
      document.getElementById("btn-tour").addEventListener("click", () => {
        this.audio.play("click");
        this.startTour();
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.audio.play("click");
        this.openGlossary();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      this.sliderRebalance.addEventListener("input", () => {
        this.controls.rebalancePct = Number(this.sliderRebalance.value);
        this.audio.play("slider", { jitter: 0.08, minGapMs: 55 });
        this.syncSimulationAndUI();
      });
      this.sliderHitl.addEventListener("input", () => {
        this.controls.hitlBandPct = Number(this.sliderHitl.value);
        this.audio.play("slider", { jitter: 0.08, minGapMs: 55 });
        this.syncSimulationAndUI();
      });
      this.sliderThreshold.addEventListener("input", () => {
        this.controls.thresholdPct = Number(this.sliderThreshold.value);
        this.audio.play("slider", { jitter: 0.08, minGapMs: 55 });
        this.syncSimulationAndUI();
      });
      this.btnSubmit.addEventListener("click", () => {
        this.submitAudit();
      });
      document.getElementById("btn-reset-case").addEventListener("click", () => {
        this.audio.play("click");
        this.controls = this.makeInitialControls(this.currentCase);
        this.addLog(`Reset ${this.currentCase.shortTitle} controls to initial audit state.`);
        this.syncSimulationAndUI();
      });
      document.getElementById("btn-tour-skip").addEventListener("click", () => {
        this.audio.play("click");
        this.endTour(true);
      });
      this.btnTourPrev.addEventListener("click", () => {
        this.audio.play("click");
        if (this.tourStep > 0) {
          this.tourStep--;
          this.renderTourStep();
        }
      });
      this.btnTourNext.addEventListener("click", () => {
        this.audio.play("click");
        if (this.tourStep < GUIDED_TOUR_STEPS.length - 1) {
          this.tourStep++;
          this.renderTourStep();
        } else {
          this.endTour(true);
        }
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.audio.play("click");
        this.conceptModal.classList.add("hidden");
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.audio.play("click");
        this.glossaryModal.classList.add("hidden");
      });
      document.querySelectorAll("[data-term]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.play("click");
          this.openGlossary(btn.dataset.term);
        });
      });
      this.btnSignoffNext.addEventListener("click", () => {
        this.audio.play("click");
        this.signoffModal.classList.add("hidden");
        this.stampViz.stop();
        this.screen = "playing";
        const nextIdx = (this.caseIndex + 1) % AUDIT_CASES.length;
        this.selectCase(nextIdx);
      });
      document.getElementById("btn-signoff-replay").addEventListener("click", () => {
        this.audio.play("click");
        this.signoffModal.classList.add("hidden");
        this.stampViz.stop();
        this.screen = "playing";
        this.updateWindowState();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (!this.glossaryModal.classList.contains("hidden")) {
            this.glossaryModal.classList.add("hidden");
          } else if (!this.conceptModal.classList.contains("hidden")) {
            this.conceptModal.classList.add("hidden");
          } else if (this.tourActive) {
            this.endTour(false);
          }
          return;
        }
        if (this.screen !== "playing") return;
        if (!this.glossaryModal.classList.contains("hidden") || !this.conceptModal.classList.contains("hidden") || !this.signoffModal.classList.contains("hidden")) {
          return;
        }
        const tag = e.target?.tagName;
        if (tag === "INPUT") return;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          this.controls.rebalancePct = Math.min(100, this.controls.rebalancePct + 5);
          this.audio.play("slider", { jitter: 0.08, minGapMs: 55 });
          this.syncSimulationAndUI();
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          this.controls.rebalancePct = Math.max(0, this.controls.rebalancePct - 5);
          this.audio.play("slider", { jitter: 0.08, minGapMs: 55 });
          this.syncSimulationAndUI();
        } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          e.preventDefault();
          this.controls.hitlBandPct = Math.min(35, this.controls.hitlBandPct + 2);
          this.audio.play("slider", { jitter: 0.08, minGapMs: 55 });
          this.syncSimulationAndUI();
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          e.preventDefault();
          this.controls.hitlBandPct = Math.max(0, this.controls.hitlBandPct - 2);
          this.audio.play("slider", { jitter: 0.08, minGapMs: 55 });
          this.syncSimulationAndUI();
        } else if (e.key === " " || e.key === "Enter") {
          if (tag === "BUTTON") return;
          e.preventDefault();
          const unscanned = this.currentCase.features.find(
            (f) => !this.controls.scannedFeatureIds.includes(f.id)
          );
          if (unscanned) {
            this.scanFeature(unscanned.id);
          } else {
            const unmitigatedProxy = this.currentCase.features.find(
              (f) => f.isProxy && !this.controls.mitigatedFeatureIds.includes(f.id)
            );
            if (unmitigatedProxy) {
              this.toggleMitigateFeature(unmitigatedProxy.id);
            } else if (this.result.allConstraintsMet) {
              this.submitAudit();
            }
          }
        }
      });
    }
    startGame() {
      this.screen = "playing";
      this.titleScreen.classList.add("hidden");
      this.deskWorkspace.classList.remove("hidden");
      this.selectCase(0, false);
      if (!this.save.tourCompleted) {
        this.startTour();
      } else {
        this.maybeShowConcept(this.currentCase.introConcept);
      }
      this.updateWindowState();
    }
    selectCase(index, showConcept = true) {
      this.caseIndex = Math.max(0, Math.min(AUDIT_CASES.length - 1, index));
      this.controls = this.makeInitialControls(this.currentCase);
      this.logEntries = [];
      this.addLog(`Opened dossier: ${this.currentCase.title}.`);
      this.syncSimulationAndUI();
      if (showConcept) {
        this.maybeShowConcept(this.currentCase.introConcept);
      }
    }
    addLog(msg) {
      this.logEntries.unshift(msg);
      if (this.logEntries.length > 8) this.logEntries.pop();
      this.auditLogEl.innerHTML = this.logEntries.map((m) => `<li>${m}</li>`).join("");
    }
    syncSimulationAndUI() {
      const c = this.currentCase;
      this.result = evaluateAudit(c, this.controls);
      this.caseKicker.textContent = c.numberLabel;
      this.caseName.textContent = c.title;
      this.hudScore.textContent = String(this.save.score);
      this.renderCaseSwitcher();
      this.judgeViz.setMood(this.result.judgeMood);
      this.judgeQuote.textContent = this.result.judgeQuote;
      this.judgeStatusTag.className = "status-tag " + (this.result.allConstraintsMet ? "tag-ok" : this.result.judgeMood === "concerned" ? "tag-warn" : "tag-mid");
      this.judgeStatusTag.textContent = this.result.allConstraintsMet ? "Ready for Stamp" : this.result.judgeMood === "concerned" ? "Bias Detected" : "In Review";
      this.constraintsList.innerHTML = this.result.constraints.map(
        (item) => `
      <li class="constraint-item ${item.met ? "met" : "unmet"}">
        <span>${item.met ? "\u2713" : "\u25CB"} ${item.label}</span>
        <span class="constraint-check">${item.currentText} / ${item.targetText}</span>
      </li>`
      ).join("");
      this.renderProxyList();
      this.kpiAccuracy.textContent = `${this.result.accuracy}%`;
      this.kpiFnrGap.textContent = `${this.result.fnrGap}%`;
      this.kpiHitl.textContent = `${this.result.hitlLoadPct}%`;
      this.gaugeViz.setTarget(this.result.parityScore, c.constraints.minParity);
      this.barsViz.setMatrices(this.result.matrices);
      this.renderConfusionMatrices();
      this.sliderRebalance.value = String(this.controls.rebalancePct);
      this.sliderHitl.value = String(this.controls.hitlBandPct);
      this.sliderThreshold.value = String(this.controls.thresholdPct);
      this.valRebalance.textContent = `${this.controls.rebalancePct}%`;
      this.valHitl.textContent = `${this.controls.hitlBandPct}%`;
      this.valThreshold.textContent = `${this.controls.thresholdPct}%`;
      this.hitlBudgetNote.textContent = `Sends borderline cases to a human reviewer. Courtroom budget limit: \u2264 ${c.constraints.maxHitlBudget}%.`;
      this.btnSubmit.disabled = !this.result.allConstraintsMet;
      this.btnSubmit.classList.toggle("pulse-ready", this.result.allConstraintsMet);
      if (this.result.allConstraintsMet) {
        this.readinessBanner.className = "readiness-banner banner-ready";
        this.readinessBanner.textContent = 'All constraints passed! Click "Submit to Judge" for official clearance sign-off.';
      } else {
        this.readinessBanner.className = "readiness-banner banner-pending";
        const remaining = this.result.constraints.filter((x) => !x.met).length;
        this.readinessBanner.textContent = `${remaining} courtroom constraint${remaining > 1 ? "s" : ""} remaining before sign-off.`;
      }
      this.updateWindowState();
    }
    renderCaseSwitcher() {
      this.caseSwitcher.innerHTML = AUDIT_CASES.map((c, idx) => {
        const isCleared = this.save.clearedCaseIds.includes(c.id);
        const isActive = idx === this.caseIndex;
        return `<button type="button" class="case-tab ${isActive ? "active" : ""} ${isCleared ? "cleared" : ""}" data-case-idx="${idx}">${isCleared ? "\u2713 " : ""}${c.shortTitle}</button>`;
      }).join("");
      this.caseSwitcher.querySelectorAll(".case-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.play("click");
          this.selectCase(Number(btn.dataset.caseIdx));
        });
      });
    }
    renderProxyList() {
      const scannedSet = new Set(this.controls.scannedFeatureIds);
      const mitigatedSet = new Set(this.controls.mitigatedFeatureIds);
      this.proxyList.innerHTML = this.currentCase.features.map((f) => {
        const scanned = scannedSet.has(f.id);
        const mitigated = mitigatedSet.has(f.id);
        const corrPct = Math.round(f.proxyCorrelation * 100);
        const barColor = f.isProxy ? "#e85555" : "#28c281";
        const stateClass = mitigated ? "is-mitigated" : scanned && f.isProxy ? "is-proxy-found" : "";
        const actionBtn = !scanned ? `<button type="button" class="btn-mini btn-scan" data-action="scan" data-fid="${f.id}">Scan</button>` : mitigated ? `<button type="button" class="btn-mini btn-restore" data-action="toggle" data-fid="${f.id}">Restore</button>` : `<button type="button" class="btn-mini btn-redact" data-action="toggle" data-fid="${f.id}">Redact</button>`;
        const corrBlock = scanned ? `<div class="corr-bar-wrap">
               <div class="corr-track"><div class="corr-fill" style="width:${corrPct}%; background:${barColor};"></div></div>
               <span class="corr-label" style="color:${barColor};">${corrPct}% match</span>
             </div>
             <p class="proxy-note">${f.explanation}</p>` : `<p class="proxy-note">Not yet scanned. Click <strong>Scan</strong> to test correlation with ${this.currentCase.removedLabel}.</p>`;
        return `<div class="proxy-item ${stateClass}">
          <div class="proxy-top-row">
            <span class="proxy-name">${f.name}${mitigated ? " (Redacted)" : ""}</span>
            <div class="proxy-actions">${actionBtn}</div>
          </div>
          ${corrBlock}
        </div>`;
      }).join("");
      this.proxyList.querySelectorAll("[data-action]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const fid = btn.dataset.fid;
          const action = btn.dataset.action;
          if (action === "scan") {
            this.scanFeature(fid);
          } else {
            this.toggleMitigateFeature(fid);
          }
        });
      });
    }
    scanFeature(fid) {
      if (!this.controls.scannedFeatureIds.includes(fid)) {
        this.controls.scannedFeatureIds.push(fid);
      }
      const feat = this.currentCase.features.find((f) => f.id === fid);
      if (!feat) return;
      if (feat.isProxy) {
        this.audio.play("discover");
        this.addLog(
          `Proxy Alert! "${feat.name}" mirrors ${this.currentCase.removedLabel} (${Math.round(
            feat.proxyCorrelation * 100
          )}% match).`
        );
        this.maybeShowConcept(FIRST_PROXY_CONCEPT);
      } else {
        this.audio.play("click");
        this.addLog(`Scanned "${feat.name}": Low correlation (${Math.round(feat.proxyCorrelation * 100)}%). Safe valid feature.`);
      }
      this.syncSimulationAndUI();
    }
    toggleMitigateFeature(fid) {
      const feat = this.currentCase.features.find((f) => f.id === fid);
      if (!feat) return;
      const idx = this.controls.mitigatedFeatureIds.indexOf(fid);
      if (idx === -1) {
        this.controls.mitigatedFeatureIds.push(fid);
        if (feat.isProxy) {
          this.audio.play("mitigate");
          this.addLog(`Redacted hidden proxy "${feat.name}". Subgroup error gap dropped!`);
        } else {
          this.audio.play("warn");
          this.addLog(`Warning: "${feat.name}" is a legitimate feature\u2014redacting it reduced accuracy!`);
        }
      } else {
        this.controls.mitigatedFeatureIds.splice(idx, 1);
        this.audio.play("click");
        this.addLog(`Restored column "${feat.name}" to the model.`);
      }
      this.syncSimulationAndUI();
    }
    renderConfusionMatrices() {
      this.matricesGrid.innerHTML = this.result.matrices.map((m) => {
        const fnrColor = m.fnr > 20 ? "#ff9c9c" : m.fnr > 13 ? "#ffd588" : "#9bf5cc";
        const fnrBg = m.fnr > 20 ? "rgba(232,85,85,0.22)" : m.fnr > 13 ? "rgba(240,168,48,0.22)" : "rgba(40,194,129,0.2)";
        return `<div class="matrix-box">
          <div class="matrix-group-header">
            <span class="matrix-group-name" style="border-left: 3px solid ${m.color}; padding-left: 6px;">${m.subgroupName}</span>
            <span class="matrix-fnr-pill" style="background:${fnrBg}; color:${fnrColor};">FNR ${m.fnr.toFixed(0)}%</span>
          </div>
          <div class="matrix-cells">
            <div class="m-cell m-cell-tp" title="True Positive: Qualified and approved">
              <span class="m-cell-tag">TP</span>
              <span class="m-cell-num">${m.tp}</span>
            </div>
            <div class="m-cell m-cell-fn" title="False Negative: Qualified but unfairly denied">
              <span class="m-cell-tag">FN (Missed)</span>
              <span class="m-cell-num">${m.fn}</span>
            </div>
            <div class="m-cell m-cell-fp" title="False Positive: Unqualified but approved">
              <span class="m-cell-tag">FP</span>
              <span class="m-cell-num">${m.fp}</span>
            </div>
            <div class="m-cell m-cell-tn" title="True Negative: Unqualified and denied">
              <span class="m-cell-tag">TN</span>
              <span class="m-cell-num">${m.tn}</span>
            </div>
          </div>
        </div>`;
      }).join("");
    }
    // ==================== GUIDED HIGHLIGHT TOUR ====================
    startTour() {
      this.tourActive = true;
      this.tourStep = 0;
      this.tourBackdrop.classList.remove("hidden");
      this.renderTourStep();
      this.updateWindowState();
    }
    clearTourHighlights() {
      document.querySelectorAll(".tour-highlight-target").forEach((el) => {
        el.classList.remove("tour-highlight-target");
      });
    }
    renderTourStep() {
      this.clearTourHighlights();
      const step = GUIDED_TOUR_STEPS[this.tourStep];
      this.tourStepPill.textContent = `STEP ${this.tourStep + 1} OF ${GUIDED_TOUR_STEPS.length}`;
      this.tourTitle.textContent = step.title;
      this.tourBody.textContent = step.body;
      if (step.callout) {
        this.tourCallout.textContent = step.callout;
        this.tourCallout.classList.remove("hidden");
      } else {
        this.tourCallout.classList.add("hidden");
      }
      this.btnTourPrev.style.visibility = this.tourStep === 0 ? "hidden" : "visible";
      this.btnTourNext.textContent = this.tourStep === GUIDED_TOUR_STEPS.length - 1 ? "Start Auditing!" : "Next";
      if (step.targetId) {
        const target = document.getElementById(step.targetId);
        if (target) {
          target.classList.add("tour-highlight-target");
          target.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }
      this.updateWindowState();
    }
    endTour(markComplete) {
      this.clearTourHighlights();
      this.tourActive = false;
      this.tourBackdrop.classList.add("hidden");
      if (markComplete && !this.save.tourCompleted) {
        this.save.tourCompleted = true;
        saveState("fairness_audit_save", this.save);
      }
      this.updateWindowState();
    }
    // ==================== CONCEPT WIZARD & GLOSSARY ====================
    maybeShowConcept(concept) {
      if (this.tourActive) return;
      if (this.save.seenConcepts.includes(concept.id)) return;
      this.save.seenConcepts.push(concept.id);
      saveState("fairness_audit_save", this.save);
      this.conceptBadge.textContent = concept.badge;
      this.conceptTitle.textContent = concept.title;
      this.conceptBody.textContent = concept.body;
      this.conceptExample.textContent = concept.example;
      this.conceptModal.classList.remove("hidden");
    }
    renderGlossary() {
      this.glossaryList.innerHTML = GLOSSARY_ENTRIES.map(
        (g) => `
      <div class="glossary-item" data-glossary-id="${g.id}">
        <h4 class="glossary-term">${g.term}</h4>
        <p class="glossary-def">${g.definition}</p>
      </div>`
      ).join("");
    }
    openGlossary(focusTermId) {
      this.glossaryModal.classList.remove("hidden");
      this.glossaryList.querySelectorAll(".glossary-item").forEach((el) => {
        el.classList.remove("highlight-term");
      });
      if (focusTermId) {
        const target = this.glossaryList.querySelector(
          `[data-glossary-id="${focusTermId}"]`
        );
        if (target) {
          target.classList.add("highlight-term");
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    }
    // ==================== COURTROOM SIGN-OFF ====================
    submitAudit() {
      if (!this.result.allConstraintsMet) return;
      const c = this.currentCase;
      const isFirstClear = !this.save.clearedCaseIds.includes(c.id);
      if (isFirstClear) {
        this.save.clearedCaseIds.push(c.id);
      }
      const earnedPoints = this.result.parityScore * 10 + this.result.accuracy * 5;
      if (isFirstClear) {
        this.save.score += earnedPoints;
      } else {
        this.save.score = Math.max(this.save.score, earnedPoints);
      }
      saveState("fairness_audit_save", this.save);
      this.hudScore.textContent = String(this.save.score);
      this.renderCaseSwitcher();
      const allCasesCleared = this.save.clearedCaseIds.length >= AUDIT_CASES.length;
      this.screen = allCasesCleared ? "gameover" : "playing";
      this.signoffTitle.textContent = allCasesCleared ? "All Models Cleared \u2014 Master AI Auditor!" : `${c.shortTitle} Cleared for Deployment!`;
      this.signoffSummary.textContent = c.judgeClearedSummary;
      this.signoffStats.innerHTML = `
      <div class="signoff-stat">
        <span class="signoff-stat-label">Final Parity</span>
        <span class="signoff-stat-val">${this.result.parityScore}%</span>
      </div>
      <div class="signoff-stat">
        <span class="signoff-stat-label">Accuracy</span>
        <span class="signoff-stat-val">${this.result.accuracy}%</span>
      </div>
      <div class="signoff-stat">
        <span class="signoff-stat-label">Audit Score</span>
        <span class="signoff-stat-val">+${earnedPoints}</span>
      </div>
    `;
      this.btnSignoffNext.textContent = this.caseIndex < AUDIT_CASES.length - 1 ? "Next Case \u2192" : "Audit Case 01 Again";
      this.signoffModal.classList.remove("hidden");
      this.stampViz.start(c.title, () => {
        this.audio.play("stamp");
        setTimeout(() => this.audio.play("victory"), 260);
      });
      this.updateWindowState();
    }
    updateMuteLabel() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
      this.btnMute.setAttribute("aria-pressed", String(muted));
    }
    // ==================== ANIMATION LOOP & WINDOW.GAME ====================
    stepSim(dt) {
      const safeDt = Math.min(0.05, Math.max(1e-3, dt));
      this.gaugeViz.step(safeDt);
      this.barsViz.step(safeDt);
      this.stampViz.step(safeDt);
    }
    loop = (nowMs) => {
      const dt = (nowMs - this.lastRafMs) / 1e3;
      this.lastRafMs = nowMs;
      if (!this.paused) {
        this.stepSim(dt);
      }
      requestAnimationFrame(this.loop);
    };
    updateWindowState() {
      if (!window.game) return;
      window.game.state = {
        screen: this.screen,
        score: this.save.score,
        lives: 3,
        caseIndex: this.caseIndex,
        caseId: this.currentCase.id,
        parityScore: this.result.parityScore,
        accuracy: this.result.accuracy,
        fnrGap: this.result.fnrGap,
        hitlLoadPct: this.result.hitlLoadPct,
        allConstraintsMet: this.result.allConstraintsMet,
        tourActive: this.tourActive,
        tourStep: this.tourStep,
        clearedCases: this.save.clearedCaseIds.length,
        player: { x: this.controls.rebalancePct, y: this.controls.hitlBandPct }
      };
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.screen,
          score: 0,
          lives: 3,
          caseIndex: 0,
          caseId: AUDIT_CASES[0].id,
          parityScore: this.result.parityScore,
          accuracy: this.result.accuracy,
          fnrGap: this.result.fnrGap,
          hitlLoadPct: this.result.hitlLoadPct,
          allConstraintsMet: this.result.allConstraintsMet,
          tourActive: false,
          tourStep: 0,
          clearedCases: 0,
          player: { x: 0, y: 0 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            this.stepSim(1 / 60);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startGame: () => this.startGame(),
        selectCase: (idx) => this.selectCase(idx, false),
        scanAllFeatures: () => {
          for (const f of this.currentCase.features) {
            if (!this.controls.scannedFeatureIds.includes(f.id)) {
              this.controls.scannedFeatureIds.push(f.id);
            }
          }
          this.syncSimulationAndUI();
        },
        applyOptimalMitigation: () => {
          this.endTour(true);
          this.conceptModal.classList.add("hidden");
          this.controls.scannedFeatureIds = this.currentCase.features.map((f) => f.id);
          this.controls.mitigatedFeatureIds = this.currentCase.features.filter((f) => f.isProxy).map((f) => f.id);
          this.controls.rebalancePct = 80;
          this.controls.hitlBandPct = Math.min(18, this.currentCase.constraints.maxHitlBudget);
          this.controls.thresholdPct = 50;
          this.syncSimulationAndUI();
        },
        submitAudit: () => this.submitAudit()
      };
    }
  };
  var app = new FairnessAuditGame();
  app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzVml6LnRzIiwgIi4uL3NyYy9kYXRhLnRzIiwgIi4uL3NyYy9zaW0udHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY291cnRyb29tLm1wMycsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICBzbGlkZXI6ICdhc3NldHMvYXVkaW8vc2Z4X3NsaWRlci53YXYnLFxuICBkaXNjb3ZlcjogJ2Fzc2V0cy9hdWRpby9zZnhfZGlzY292ZXIud2F2JyxcbiAgbWl0aWdhdGU6ICdhc3NldHMvYXVkaW8vc2Z4X21pdGlnYXRlLndhdicsXG4gIHdhcm46ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm4ud2F2JyxcbiAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vc2Z4X3ZpY3Rvcnkud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBBdWRpdEF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgIHNmeFZvbHVtZTogMC43MixcbiAgICBtdXRlU3RvcmFnZUtleTogJ2ZhaXJuZXNzX2F1ZGl0X2Rlc2tfbXV0ZWQnLFxuICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gIH0pO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuaW5pdCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleToga2V5b2YgdHlwZW9mIFRSQUNLUywgb3B0cz86IHsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKGtleSA9PT0gJ2JnbScpIHJldHVybjtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvbmZ1c2lvbk1hdHJpeCwgSnVkZ2VNb29kIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGxvYWRJbWFnZShzcmM6IHN0cmluZyk6IFByb21pc2U8SFRNTEltYWdlRWxlbWVudD4ge1xuICByZXR1cm4gbmV3IFByb21pc2UoKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiByZXNvbHZlKGltZyk7XG4gICAgaW1nLm9uZXJyb3IgPSAoZXJyKSA9PiByZWplY3QoZXJyKTtcbiAgICBpbWcuc3JjID0gc3JjO1xuICB9KTtcbn1cblxuLyoqXG4gKiBEcmF3cyB0aGUgYWN0aXZlIGV4cHJlc3Npb24gY2VsbCBmcm9tIGp1ZGdlX3BvcnRyYWl0c180eDEucG5nICgyNTZ4MjU2IHBlciBjZWxsLCAzIHZhbGlkIGNlbGxzKS5cbiAqL1xuZXhwb3J0IGNsYXNzIEp1ZGdlUG9ydHJhaXRSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBzcHJpdGU6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtb29kOiBKdWRnZU1vb2QgPSAnY29uY2VybmVkJztcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5jdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gICAgbG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9qdWRnZV9wb3J0cmFpdHNfNHgxLnBuZycpXG4gICAgICAudGhlbigoaW1nKSA9PiB7XG4gICAgICAgIHRoaXMuc3ByaXRlID0gaW1nO1xuICAgICAgICB0aGlzLmRyYXcoKTtcbiAgICAgIH0pXG4gICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICB0aGlzLmRyYXcoKTtcbiAgICAgIH0pO1xuICB9XG5cbiAgc2V0TW9vZChtb29kOiBKdWRnZU1vb2QpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb29kICE9PSBtb29kKSB7XG4gICAgICB0aGlzLm1vb2QgPSBtb29kO1xuICAgICAgdGhpcy5kcmF3KCk7XG4gICAgfVxuICB9XG5cbiAgZHJhdygpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCwgY2FudmFzIH0gPSB0aGlzO1xuICAgIGNvbnN0IHcgPSBjYW52YXMud2lkdGg7XG4gICAgY29uc3QgaCA9IGNhbnZhcy5oZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICghdGhpcy5zcHJpdGUpIHJldHVybjtcbiAgICAvLyBGcmFtZSAwOiBhdHRlbnRpdmUsIEZyYW1lIDE6IGNvbmNlcm5lZCwgRnJhbWUgMjogcHJvdWRcbiAgICBjb25zdCBjZWxsSWR4ID0gdGhpcy5tb29kID09PSAnYXR0ZW50aXZlJyA/IDAgOiB0aGlzLm1vb2QgPT09ICdjb25jZXJuZWQnID8gMSA6IDI7XG4gICAgY29uc3Qgc3ggPSBjZWxsSWR4ICogMjU2O1xuICAgIGN0eC5pbWFnZVNtb290aGluZ0VuYWJsZWQgPSB0cnVlO1xuICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5zcHJpdGUsIHN4LCAwLCAyNTYsIDI1NiwgMCwgMCwgdywgaCk7XG4gIH1cbn1cblxuLyoqXG4gKiBBbmltYXRlZCBzZW1pY2lyY3VsYXIgYnJhc3MtYW5kLWVtZXJhbGQgU3ViZ3JvdXAgUGFyaXR5IEdhdWdlLlxuICovXG5leHBvcnQgY2xhc3MgUGFyaXR5R2F1Z2VSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBkaXNwbGF5U2NvcmUgPSA2MDtcbiAgcHJpdmF0ZSB0YXJnZXRTY29yZSA9IDYwO1xuICBwcml2YXRlIG1pblBhcml0eVRhcmdldCA9IDg4O1xuICBwcml2YXRlIHB1bHNlVGltZSA9IDA7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIHRoaXMuY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICB9XG5cbiAgc2V0VGFyZ2V0KHNjb3JlOiBudW1iZXIsIG1pblBhcml0eVRhcmdldDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRTY29yZSA9IHNjb3JlO1xuICAgIHRoaXMubWluUGFyaXR5VGFyZ2V0ID0gbWluUGFyaXR5VGFyZ2V0O1xuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wdWxzZVRpbWUgKz0gZHQ7XG4gICAgY29uc3QgbGVycCA9IDEgLSBNYXRoLmV4cCgtZHQgKiA5KTtcbiAgICB0aGlzLmRpc3BsYXlTY29yZSArPSAodGhpcy50YXJnZXRTY29yZSAtIHRoaXMuZGlzcGxheVNjb3JlKSAqIGxlcnA7XG4gICAgdGhpcy5kcmF3KCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXcoKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIGNhbnZhcyB9ID0gdGhpcztcbiAgICBjb25zdCB3ID0gY2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSBjYW52YXMuaGVpZ2h0O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBjb25zdCBjeCA9IHcgLyAyO1xuICAgIGNvbnN0IGN5ID0gaCAtIDI4O1xuICAgIGNvbnN0IHIgPSBNYXRoLm1pbih3ICogMC40LCBoIC0gNDYpO1xuICAgIGNvbnN0IHN0YXJ0QW5nbGUgPSBNYXRoLlBJO1xuICAgIGNvbnN0IGVuZEFuZ2xlID0gMiAqIE1hdGguUEk7XG5cbiAgICAvLyBCYWNrZ3JvdW5kIHRyYWNrXG4gICAgY3R4LmxpbmVXaWR0aCA9IDE4O1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjEpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIHIsIHN0YXJ0QW5nbGUsIGVuZEFuZ2xlKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBUYXJnZXQgc2FmZSB6b25lIGJhbmQgKGZyb20gbWluUGFyaXR5VGFyZ2V0IHRvIDEwMCUpXG4gICAgY29uc3QgdGFyZ2V0U3RhcnRBbmdsZSA9IHN0YXJ0QW5nbGUgKyAodGhpcy5taW5QYXJpdHlUYXJnZXQgLyAxMDApICogTWF0aC5QSTtcbiAgICBjdHgubGluZVdpZHRoID0gMjI7XG4gICAgY3R4LmxpbmVDYXAgPSAnYnV0dCc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNDAsIDE5NCwgMTI5LCAwLjI4KSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByLCB0YXJnZXRTdGFydEFuZ2xlLCBlbmRBbmdsZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQWN0aXZlIHZhbHVlIGFyY1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHRoaXMuZGlzcGxheVNjb3JlKSk7XG4gICAgY29uc3QgdmFsQW5nbGUgPSBzdGFydEFuZ2xlICsgKGNsYW1wZWQgLyAxMDApICogTWF0aC5QSTtcbiAgICBjb25zdCBpc1Bhc3NpbmcgPSBjbGFtcGVkID49IHRoaXMubWluUGFyaXR5VGFyZ2V0O1xuICAgIGNvbnN0IGFyY0NvbG9yID0gaXNQYXNzaW5nID8gJyMyOGMyODEnIDogY2xhbXBlZCA+PSA3NCA/ICcjZjBhODMwJyA6ICcjZTg1NTU1JztcblxuICAgIGN0eC5saW5lV2lkdGggPSAxNDtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYXJjQ29sb3I7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByLCBzdGFydEFuZ2xlLCB2YWxBbmdsZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQnJhc3MgdGFyZ2V0IG1hcmtlciB0aWNrXG4gICAgY29uc3QgdHgxID0gY3ggKyBNYXRoLmNvcyh0YXJnZXRTdGFydEFuZ2xlKSAqIChyIC0gMTUpO1xuICAgIGNvbnN0IHR5MSA9IGN5ICsgTWF0aC5zaW4odGFyZ2V0U3RhcnRBbmdsZSkgKiAociAtIDE1KTtcbiAgICBjb25zdCB0eDIgPSBjeCArIE1hdGguY29zKHRhcmdldFN0YXJ0QW5nbGUpICogKHIgKyAxNSk7XG4gICAgY29uc3QgdHkyID0gY3kgKyBNYXRoLnNpbih0YXJnZXRTdGFydEFuZ2xlKSAqIChyICsgMTUpO1xuICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZjBjOTZmJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh0eDEsIHR5MSk7XG4gICAgY3R4LmxpbmVUbyh0eDIsIHR5Mik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gTmVlZGxlXG4gICAgY29uc3QgbnggPSBjeCArIE1hdGguY29zKHZhbEFuZ2xlKSAqIChyIC0gMjIpO1xuICAgIGNvbnN0IG55ID0gY3kgKyBNYXRoLnNpbih2YWxBbmdsZSkgKiAociAtIDIyKTtcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Y2ZjFlNCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIGN5KTtcbiAgICBjdHgubGluZVRvKG54LCBueSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQnJhc3MgcGl2b3QgaHViXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZDRhODRmJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIDgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzEzMWMyYic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCAzLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gU2NvcmUgcmVhZG91dFxuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFN0eWxlID0gaXNQYXNzaW5nID8gJyM5YmY1Y2MnIDogJyNmNmYxZTQnO1xuICAgIGN0eC5mb250ID0gJzcwMCAyOHB4IFwiU3BhY2VUZWxlbWV0cnlcIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFRleHQoYCR7TWF0aC5yb3VuZChjbGFtcGVkKX0lYCwgY3gsIGN5IC0gMjYpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjYjdjM2Q2JztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlVGVsZW1ldHJ5XCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KGBQQVJJVFkgU0NPUkUgKEdPQUwgXHUyMjY1ICR7dGhpcy5taW5QYXJpdHlUYXJnZXR9JSlgLCBjeCwgaCAtIDYpO1xuXG4gICAgLy8gU3VidGxlIHBhc3NpbmcgZ2xvdyBkb3RcbiAgICBpZiAoaXNQYXNzaW5nKSB7XG4gICAgICBjb25zdCBnbG93ID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIDUpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDQwLCAxOTQsIDEyOSwgJHtnbG93LnRvRml4ZWQoMil9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4ICsgciAtIDgsIGN5IC0gMTYsIDQuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gIH1cbn1cblxuLyoqXG4gKiBBbmltYXRlZCByZWFsLXRpbWUgc3ViZ3JvdXAgZXJyb3IgcmF0ZSBiYXJzIChGTlIgJiBGUFIpIHRoYXQgc2hyaW5rIGFuZCBhbGlnbiBzbW9vdGhseS5cbiAqL1xuZXhwb3J0IGNsYXNzIEVycm9yQmFyc1JlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHRhcmdldE1hdHJpY2VzOiBDb25mdXNpb25NYXRyaXhbXSA9IFtdO1xuICBwcml2YXRlIGRpc3BsYXlGbnI6IG51bWJlcltdID0gW107XG4gIHByaXZhdGUgZGlzcGxheUZwcjogbnVtYmVyW10gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgdGhpcy5jdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKSE7XG4gIH1cblxuICBzZXRNYXRyaWNlcyhtYXRyaWNlczogQ29uZnVzaW9uTWF0cml4W10pOiB2b2lkIHtcbiAgICB0aGlzLnRhcmdldE1hdHJpY2VzID0gbWF0cmljZXM7XG4gICAgaWYgKHRoaXMuZGlzcGxheUZuci5sZW5ndGggIT09IG1hdHJpY2VzLmxlbmd0aCkge1xuICAgICAgdGhpcy5kaXNwbGF5Rm5yID0gbWF0cmljZXMubWFwKChtKSA9PiBtLmZucik7XG4gICAgICB0aGlzLmRpc3BsYXlGcHIgPSBtYXRyaWNlcy5tYXAoKG0pID0+IG0uZnByKTtcbiAgICB9XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBsZXJwID0gMSAtIE1hdGguZXhwKC1kdCAqIDEwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMudGFyZ2V0TWF0cmljZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMuZGlzcGxheUZucltpXSArPSAodGhpcy50YXJnZXRNYXRyaWNlc1tpXS5mbnIgLSB0aGlzLmRpc3BsYXlGbnJbaV0pICogbGVycDtcbiAgICAgIHRoaXMuZGlzcGxheUZwcltpXSArPSAodGhpcy50YXJnZXRNYXRyaWNlc1tpXS5mcHIgLSB0aGlzLmRpc3BsYXlGcHJbaV0pICogbGVycDtcbiAgICB9XG4gICAgdGhpcy5kcmF3KCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXcoKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIGNhbnZhcyB9ID0gdGhpcztcbiAgICBjb25zdCB3ID0gY2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSBjYW52YXMuaGVpZ2h0O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBpZiAodGhpcy50YXJnZXRNYXRyaWNlcy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGNvbnN0IHBhZFggPSAxMjtcbiAgICBjb25zdCBiYXJMZWZ0ID0gMTI7XG4gICAgY29uc3QgYmFyTWF4VyA9IHcgLSA3NDtcbiAgICBjb25zdCBtYXhTY2FsZSA9IDU1OyAvLyA1NSUgZXJyb3Igc2NhbGUgZm9yIGNyaXNwIHZpc3VhbCBjb250cmFzdFxuXG4gICAgLy8gSGVhZGVyIGxlZ2VuZFxuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZVRlbGVtZXRyeVwiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2YwYzk2Zic7XG4gICAgY3R4LmZpbGxUZXh0KCdMSVZFIEVSUk9SIEJBUlMgKExPV0VSICYgQUxJR05FRCA9IEZBSVJFUiknLCBwYWRYLCAxNik7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNlODU1NTUnO1xuICAgIGN0eC5maWxsUmVjdChwYWRYLCAyNCwgMTAsIDgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgY3R4LmZvbnQgPSAnNDAwIDExcHggXCJWYXJlbGFCb2R5XCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dCgnRmFsc2UgTmVnLiAoTWlzc2VkIFF1YWxpZmllZCknLCBwYWRYICsgMTQsIDMyKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2YwYTgzMCc7XG4gICAgY3R4LmZpbGxSZWN0KHBhZFggKyAxODYsIDI0LCAxMCwgOCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjY2JkNWUxJztcbiAgICBjdHguZmlsbFRleHQoJ0ZhbHNlIFBvcy4nLCBwYWRYICsgMjAwLCAzMik7XG5cbiAgICBjb25zdCBzdGFydFkgPSA0NjtcbiAgICBjb25zdCBjb3VudCA9IHRoaXMudGFyZ2V0TWF0cmljZXMubGVuZ3RoO1xuICAgIGNvbnN0IHJvd0ggPSBNYXRoLm1pbig1NCwgKGggLSBzdGFydFkgLSA4KSAvIGNvdW50KTtcblxuICAgIC8vIEF2ZXJhZ2UgRk5SIGFsaWdubWVudCBndWlkZSBsaW5lXG4gICAgY29uc3QgYXZnRm5yID1cbiAgICAgIHRoaXMuZGlzcGxheUZuci5yZWR1Y2UoKGFjYywgdikgPT4gYWNjICsgdiwgMCkgLyBNYXRoLm1heCgxLCB0aGlzLmRpc3BsYXlGbnIubGVuZ3RoKTtcbiAgICBjb25zdCBndWlkZVggPSBiYXJMZWZ0ICsgTWF0aC5taW4oMSwgYXZnRm5yIC8gbWF4U2NhbGUpICogYmFyTWF4VztcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQwLCAxOTQsIDEyOSwgMC41NSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZ3VpZGVYLCBzdGFydFkgLSAyKTtcbiAgICBjdHgubGluZVRvKGd1aWRlWCwgc3RhcnRZICsgcm93SCAqIGNvdW50IC0gNik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IG0gPSB0aGlzLnRhcmdldE1hdHJpY2VzW2ldO1xuICAgICAgY29uc3QgeSA9IHN0YXJ0WSArIGkgKiByb3dIO1xuXG4gICAgICAvLyBHcm91cCBsYWJlbFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IG0uY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHBhZFggKyA0LCB5ICsgNywgNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjNmNWY4JztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiVmFyZWxhQm9keVwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgICBjdHguZmlsbFRleHQobS5zdWJncm91cE5hbWUsIHBhZFggKyAxMywgeSArIDExKTtcblxuICAgICAgLy8gRk5SIGJhclxuICAgICAgY29uc3QgZm5yVmFsID0gTWF0aC5tYXgoMCwgdGhpcy5kaXNwbGF5Rm5yW2ldKTtcbiAgICAgIGNvbnN0IGZuclcgPSBNYXRoLm1pbigxLCBmbnJWYWwgLyBtYXhTY2FsZSkgKiBiYXJNYXhXO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDgpJztcbiAgICAgIGN0eC5maWxsUmVjdChiYXJMZWZ0LCB5ICsgMTYsIGJhck1heFcsIDExKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBmbnJWYWwgPiAyMCA/ICcjZTg1NTU1JyA6IGZuclZhbCA+IDEzID8gJyNmMGE4MzAnIDogJyMyOGMyODEnO1xuICAgICAgY3R4LmZpbGxSZWN0KGJhckxlZnQsIHkgKyAxNiwgTWF0aC5tYXgoNCwgZm5yVyksIDExKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiU3BhY2VUZWxlbWV0cnlcIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgY3R4LmZpbGxUZXh0KGAke2ZuclZhbC50b0ZpeGVkKDEpfSVgLCB3IC0gOCwgeSArIDI1KTtcblxuICAgICAgLy8gRlBSIGJhclxuICAgICAgY29uc3QgZnByVmFsID0gTWF0aC5tYXgoMCwgdGhpcy5kaXNwbGF5RnByW2ldKTtcbiAgICAgIGNvbnN0IGZwclcgPSBNYXRoLm1pbigxLCBmcHJWYWwgLyBtYXhTY2FsZSkgKiBiYXJNYXhXO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDYpJztcbiAgICAgIGN0eC5maWxsUmVjdChiYXJMZWZ0LCB5ICsgMzAsIGJhck1heFcsIDgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjBhODMwJztcbiAgICAgIGN0eC5maWxsUmVjdChiYXJMZWZ0LCB5ICsgMzAsIE1hdGgubWF4KDMsIGZwclcpLCA4KTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjYjdjM2Q2JztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMHB4IFwiU3BhY2VUZWxlbWV0cnlcIiwgbW9ub3NwYWNlJztcbiAgICAgIGN0eC5maWxsVGV4dChgJHtmcHJWYWwudG9GaXhlZCgxKX0lYCwgdyAtIDgsIHkgKyAzOCk7XG4gICAgfVxuICB9XG59XG5cbmludGVyZmFjZSBTdGFtcFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbi8qKlxuICogQ291cnRyb29tIFNpZ24tT2ZmIGFuaW1hdGlvbjogSnVkZ2Ugc3RhbXBzIHRoZSBvZmZpY2lhbCBkb3NzaWVyIGFzIEZBSVIgJiBDTEVBUkVEIEZPUiBERVBMT1lNRU5ULlxuICovXG5leHBvcnQgY2xhc3MgU3RhbXBBbmltYXRpb25SZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBzdGFtcEltZzogSFRNTEltYWdlRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGp1ZGdlSW1nOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgc3RhbXBlZFRyaWdnZXJlZCA9IGZhbHNlO1xuICBwcml2YXRlIGNhc2VUaXRsZSA9ICcnO1xuICBwcml2YXRlIHBhcnRpY2xlczogU3RhbXBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgb25JbXBhY3RDYWxsYmFjazogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIHRoaXMuY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJykhO1xuICAgIGxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvYXBwcm92YWxfc3RhbXAucG5nJykudGhlbigoaW1nKSA9PiB7XG4gICAgICB0aGlzLnN0YW1wSW1nID0gaW1nO1xuICAgIH0pO1xuICAgIGxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvanVkZ2VfcG9ydHJhaXRzXzR4MS5wbmcnKS50aGVuKChpbWcpID0+IHtcbiAgICAgIHRoaXMuanVkZ2VJbWcgPSBpbWc7XG4gICAgfSk7XG4gIH1cblxuICBzdGFydChjYXNlVGl0bGU6IHN0cmluZywgb25JbXBhY3Q6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLnN0YW1wZWRUcmlnZ2VyZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNhc2VUaXRsZSA9IGNhc2VUaXRsZTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMub25JbXBhY3RDYWxsYmFjayA9IG9uSW1wYWN0O1xuICAgIHRoaXMuZHJhdygpO1xuICB9XG5cbiAgc3RvcCgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZSA9IGZhbHNlO1xuICB9XG5cbiAgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIC8vIFN0YW1wIGltcGFjdHMgYXQgdCA9IDAuNDJzXG4gICAgaWYgKCF0aGlzLnN0YW1wZWRUcmlnZ2VyZWQgJiYgdGhpcy5lbGFwc2VkID49IDAuNDIpIHtcbiAgICAgIHRoaXMuc3RhbXBlZFRyaWdnZXJlZCA9IHRydWU7XG4gICAgICB0aGlzLnNwYXduUGFydGljbGVzKCk7XG4gICAgICB0aGlzLm9uSW1wYWN0Q2FsbGJhY2s/LigpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ5ICs9IDI0MCAqIGR0O1xuICAgIH1cbiAgICB0aGlzLnBhcnRpY2xlcyA9IHRoaXMucGFydGljbGVzLmZpbHRlcigocCkgPT4gcC5saWZlIDwgcC5tYXhMaWZlKTtcblxuICAgIHRoaXMuZHJhdygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBhcnRpY2xlcygpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMuY2FudmFzLndpZHRoICogMC42MjtcbiAgICBjb25zdCBjeSA9IHRoaXMuY2FudmFzLmhlaWdodCAqIDAuNTY7XG4gICAgY29uc3QgcGFsZXR0ZSA9IFsnIzI4YzI4MScsICcjOWJmNWNjJywgJyNmMGM5NmYnLCAnI2ZmZmZmZiddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDM2ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4zNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMTkwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSA2NSxcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiA0LjUsXG4gICAgICAgIGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0sXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMC41NSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhdygpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCwgY2FudmFzIH0gPSB0aGlzO1xuICAgIGNvbnN0IHcgPSBjYW52YXMud2lkdGg7XG4gICAgY29uc3QgaCA9IGNhbnZhcy5oZWlnaHQ7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBzY3JlZW4gc2hha2UgcmlnaHQgYWZ0ZXIgaW1wYWN0XG4gICAgbGV0IHNoYWtlWCA9IDA7XG4gICAgbGV0IHNoYWtlWSA9IDA7XG4gICAgaWYgKHRoaXMuc3RhbXBlZFRyaWdnZXJlZCAmJiB0aGlzLmVsYXBzZWQgPCAwLjcyKSB7XG4gICAgICBjb25zdCBtYWcgPSAoMSAtICh0aGlzLmVsYXBzZWQgLSAwLjQyKSAvIDAuMykgKiA3O1xuICAgICAgc2hha2VYID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnICogMjtcbiAgICAgIHNoYWtlWSA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIG1hZyAqIDI7XG4gICAgfVxuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKHNoYWtlWCwgc2hha2VZKTtcblxuICAgIC8vIENvdXJ0cm9vbSBuYXZ5LW1haG9nYW55IHN0YWdlIGJhY2tncm91bmRcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjMWQyYjQ0Jyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMxMDE4MjcnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBQcm91ZCBKdWRnZSBwb3J0cmFpdCBvbiBsZWZ0XG4gICAgaWYgKHRoaXMuanVkZ2VJbWcpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KDE4LCAyOCwgMTUyLCAxNTIsIDE0KTtcbiAgICAgIGN0eC5jbGlwKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMyNDM2NTQnO1xuICAgICAgY3R4LmZpbGxSZWN0KDE4LCAyOCwgMTUyLCAxNTIpO1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmp1ZGdlSW1nLCA1MTIsIDAsIDI1NiwgMjU2LCAxOCwgMjgsIDE1MiwgMTUyKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2Q0YTg0Zic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QoMTgsIDI4LCAxNTIsIDE1MiwgMTQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmMGM5NmYnO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJTcGVjdHJhbERpc3BsYXlcIiwgR2VvcmdpYSwgc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KCdKdWRnZSBBbHZhcmV6JywgOTQsIDIwMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM5YmY1Y2MnO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZVRlbGVtZXRyeVwiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxUZXh0KCdTSUdOLU9GRiBHUkFOVEVEJywgOTQsIDIyMCk7XG4gICAgfVxuXG4gICAgLy8gT2ZmaWNpYWwgUGFyY2htZW50IERvc3NpZXIgb24gcmlnaHRcbiAgICBjb25zdCBkb2NYID0gMTk2O1xuICAgIGNvbnN0IGRvY1kgPSAyMjtcbiAgICBjb25zdCBkb2NXID0gdyAtIDIxNjtcbiAgICBjb25zdCBkb2NIID0gaCAtIDQ0O1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y2ZjFlNCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoZG9jWCwgZG9jWSwgZG9jVywgZG9jSCwgMTApO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNjOGI2OGUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIERvc3NpZXIgaGVhZGVyIGxpbmVzXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWIyODQwJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlVGVsZW1ldHJ5XCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHguZmlsbFRleHQoJ09GRklDSUFMIEFJIEdPVkVSTkFOQ0UgQ0VSVElGSUNBVEUnLCBkb2NYICsgMTgsIGRvY1kgKyAyNik7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyMyZDNiNTInO1xuICAgIGN0eC5mb250ID0gJzcwMCAxNnB4IFwiU3BlY3RyYWxEaXNwbGF5XCIsIEdlb3JnaWEsIHNlcmlmJztcbiAgICBjdHguZmlsbFRleHQodGhpcy5jYXNlVGl0bGUsIGRvY1ggKyAxOCwgZG9jWSArIDUwKTtcblxuICAgIC8vIERlY29yYXRpdmUgbGVkZ2VyIGxpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjcsIDQwLCA2NCwgMC4xNiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IGx5ID0gZG9jWSArIDcyICsgaSAqIDI0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhkb2NYICsgMTgsIGx5KTtcbiAgICAgIGN0eC5saW5lVG8oZG9jWCArIGRvY1cgLSAxOCwgbHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEluayBTZWFsIGFwcGVhcnMgb24gaW1wYWN0IVxuICAgIGlmICh0aGlzLnN0YW1wZWRUcmlnZ2VyZWQpIHtcbiAgICAgIGNvbnN0IHNlYWxBbHBoYSA9IE1hdGgubWluKDEsICh0aGlzLmVsYXBzZWQgLSAwLjQyKSAqIDgpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUoZG9jWCArIGRvY1cgKiAwLjUyLCBkb2NZICsgZG9jSCAqIDAuNik7XG4gICAgICBjdHgucm90YXRlKC0wLjE0KTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IHNlYWxBbHBoYTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxNDhmNWEnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KC0xMjQsIC00MCwgMjQ4LCA4MCwgMTApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMCwgMTQzLCA5MCwgMC41NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgucm91bmRSZWN0KC0xMTcsIC0zMywgMjM0LCA2NiwgNyk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzE0OGY1YSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMjJweCBcIlNwYWNlVGVsZW1ldHJ5XCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFRleHQoJ0ZBSVIgJiBDTEVBUkVEJywgMCwgLTQpO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEycHggXCJTcGFjZVRlbGVtZXRyeVwiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxUZXh0KCdBUFBST1ZFRCBGT1IgREVQTE9ZTUVOVCcsIDAsIDIwKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZWQgd29vZGVuIHJ1YmJlciBzdGFtcCBzbGFtbWluZyBkb3duIHRoZW4gbGlmdGluZyB1cFxuICAgIGlmICh0aGlzLnN0YW1wSW1nKSB7XG4gICAgICBsZXQgc3RhbXBZID0gLTkwO1xuICAgICAgbGV0IHN0YW1wU2NhbGUgPSAxLjI7XG4gICAgICBsZXQgc3RhbXBBbHBoYSA9IDE7XG5cbiAgICAgIGlmICh0aGlzLmVsYXBzZWQgPCAwLjQyKSB7XG4gICAgICAgIC8vIFNsYW0gZG93blxuICAgICAgICBjb25zdCBwID0gTWF0aC5wb3codGhpcy5lbGFwc2VkIC8gMC40MiwgMi40KTtcbiAgICAgICAgc3RhbXBZID0gLTcwICsgcCAqIDE2NTtcbiAgICAgICAgc3RhbXBTY2FsZSA9IDEuMzUgLSBwICogMC4zNTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5lbGFwc2VkIDwgMC42NSkge1xuICAgICAgICAvLyBIb2xkIGZpcm1seSBvbiBwYXBlclxuICAgICAgICBzdGFtcFkgPSA5NTtcbiAgICAgICAgc3RhbXBTY2FsZSA9IDEuMDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIExpZnQgYXdheSBncmFjZWZ1bGx5XG4gICAgICAgIGNvbnN0IGxpZnQgPSBNYXRoLm1pbigxLCAodGhpcy5lbGFwc2VkIC0gMC42NSkgLyAwLjU1KTtcbiAgICAgICAgc3RhbXBZID0gOTUgLSBsaWZ0ICogMTQwO1xuICAgICAgICBzdGFtcFNjYWxlID0gMS4wICsgbGlmdCAqIDAuMTU7XG4gICAgICAgIHN0YW1wQWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gbGlmdCAqIDEuMTUpO1xuICAgICAgfVxuXG4gICAgICBpZiAoc3RhbXBBbHBoYSA+IDAuMDEpIHtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gc3RhbXBBbHBoYTtcbiAgICAgICAgY29uc3Qgc3cgPSAxMjggKiBzdGFtcFNjYWxlO1xuICAgICAgICBjb25zdCBzaCA9IDEyOCAqIHN0YW1wU2NhbGU7XG4gICAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5zdGFtcEltZywgZG9jWCArIGRvY1cgKiAwLjUyIC0gc3cgLyAyLCBzdGFtcFkgLSBzaCAvIDIsIHN3LCBzaCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gSW5rICYgYnJhc3MgY29uZmV0dGkgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gYWxwaGE7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuc2l6ZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBdWRpdENhc2UsIENvbmNlcHRXaXphcmRDb250ZW50LCBHbG9zc2FyeUVudHJ5LCBUb3VyU3RlcCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgaWQ6ICdwcm94eScsXG4gICAgdGVybTogJ1Byb3h5IFZhcmlhYmxlJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0Egc2VlbWluZ2x5IGhhcm1sZXNzIHBpZWNlIG9mIGRhdGEgKGxpa2UgYSBwb3N0YWwgY29kZSBvciBzY2hvb2wgbmFtZSkgdGhhdCBjbG9zZWx5IG1pcnJvcnMgYSBzZW5zaXRpdmUgZ3JvdXAgKGxpa2UgbmVpZ2hib3Job29kIG9yIGJhY2tncm91bmQpLiBFdmVuIGlmIHlvdSBkZWxldGUgdGhlIHNlbnNpdGl2ZSBsYWJlbCwgYW4gQUkgY2FuIHN0aWxsIHRyZWF0IGdyb3VwcyB1bmZhaXJseSB0aHJvdWdoIHRoZSBwcm94eS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb25mdXNpb25fbWF0cml4JyxcbiAgICB0ZXJtOiAnQ29uZnVzaW9uIE1hdHJpeCcsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIDJ4MiBzY29yZWNhcmQgdGhhdCBjb21wYXJlcyB3aGF0IHRoZSBBSSBwcmVkaWN0ZWQgYWdhaW5zdCB3aGF0IHdhcyBhY3R1YWxseSB0cnVlLiBJdCBjb3VudHMgVHJ1ZSBQb3NpdGl2ZXMgKHJpZ2h0bHkgYXBwcm92ZWQpLCBGYWxzZSBOZWdhdGl2ZXMgKHF1YWxpZmllZCBwZW9wbGUgdW5mYWlybHkgcmVqZWN0ZWQpLCBGYWxzZSBQb3NpdGl2ZXMgKHVucXVhbGlmaWVkIHBlb3BsZSBhcHByb3ZlZCksIGFuZCBUcnVlIE5lZ2F0aXZlcyAocmlnaHRseSByZWplY3RlZCkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZm5fZnAnLFxuICAgIHRlcm06ICdGYWxzZSBOZWdhdGl2ZSB2cy4gRmFsc2UgUG9zaXRpdmUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQSBGYWxzZSBOZWdhdGl2ZSAoRk4pIG1lYW5zIGEgcXVhbGlmaWVkIHBlcnNvbiB3YXMgdW5mYWlybHkgdHVybmVkIGRvd24uIEEgRmFsc2UgUG9zaXRpdmUgKEZQKSBtZWFucyBzb21lb25lIHdobyBkaWQgbm90IG1lZXQgdGhlIGNyaXRlcmlhIHdhcyBhcHByb3ZlZCBhbnl3YXkuIEZhaXIgQUkgY2hlY2tzIGJvdGggZXJyb3IgcmF0ZXMgYWNyb3NzIGV2ZXJ5IGdyb3VwLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Bhcml0eScsXG4gICAgdGVybTogJ1N1Ymdyb3VwIFBhcml0eSBTY29yZScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIDAlIHRvIDEwMCUgZmFpcm5lc3Mgc2NvcmUgbWVhc3VyaW5nIGhvdyBjbG9zZWx5IGVycm9yIHJhdGVzIG1hdGNoIGFjcm9zcyBkaWZmZXJlbnQgZ3JvdXBzLiBIaWdoZXIgcGFyaXR5IG1lYW5zIHF1YWxpZmllZCBwZW9wbGUgaGF2ZSBhbiBlcXVhbCBzaG90IG5vIG1hdHRlciB3aGljaCBncm91cCB0aGV5IGJlbG9uZyB0by4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZWJhbGFuY2UnLFxuICAgIHRlcm06ICdUcmFpbmluZyBEYXRhIFJlYmFsYW5jaW5nJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0FkanVzdGluZyB0aGUgdHJhaW5pbmcgZXhhbXBsZXMgc28gdW5kZXJyZXByZXNlbnRlZCBncm91cHMgZ2V0IGZhaXIgd2VpZ2h0LiBXaGVuIGFuIEFJIGxlYXJucyBmcm9tIGJhbGFuY2VkIGRhdGEsIGl0IG1ha2VzIGZld2VyIHVuZmFpciBtaXN0YWtlcyBvbiBzbWFsbGVyIG9yIGhpc3RvcmljYWxseSBvdmVybG9va2VkIGdyb3Vwcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoaXRsJyxcbiAgICB0ZXJtOiAnSHVtYW4taW4tdGhlLUxvb3AgKEhJVEwpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgZ292ZXJuYW5jZSBzYWZlZ3VhcmQgd2hlcmUgYm9yZGVybGluZSBvciB1bmNlcnRhaW4gQUkgZGVjaXNpb25zIGFyZSByb3V0ZWQgdG8gYSB0cmFpbmVkIGh1bWFuIHJldmlld2VyIGluc3RlYWQgb2YgYmVpbmcgYXV0b21hdGljYWxseSByZWplY3RlZCBieSB0aGUgY29tcHV0ZXIuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndGhyZXNob2xkJyxcbiAgICB0ZXJtOiAnQUkgQXBwcm92YWwgQ3V0b2ZmIChUaHJlc2hvbGQpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1RoZSBjb25maWRlbmNlIHNjb3JlIGFuIGFwcGxpY2FudCBuZWVkcyB0byBiZSBhcHByb3ZlZCBieSB0aGUgQUkuIExvd2VyaW5nIGl0IGNhdGNoZXMgbW9yZSBxdWFsaWZpZWQgYXBwbGljYW50cyAoZmV3ZXIgRmFsc2UgTmVnYXRpdmVzKSwgd2hpbGUgcmFpc2luZyBpdCByZWR1Y2VzIHJpc2t5IGFwcHJvdmFscyAoZmV3ZXIgRmFsc2UgUG9zaXRpdmVzKS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0cmFuc3BhcmVuY3knLFxuICAgIHRlcm06ICdUcmFuc3BhcmVuY3kgQ29uc3RyYWludHMnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnQ2xlYXIsIG1lYXN1cmFibGUgcnVsZXMgYSBtb2RlbCBtdXN0IHBhc3MgYmVmb3JlIGl0IGlzIGFsbG93ZWQgaW50byB0aGUgcmVhbCB3b3JsZFx1MjAxNHN1Y2ggYXMgaGlnaCBzdWJncm91cCBwYXJpdHksIHplcm8gaGlkZGVuIHByb3hpZXMsIHN0cm9uZyBvdmVyYWxsIGFjY3VyYWN5LCBhbmQgYSByZWFsaXN0aWMgaHVtYW4tcmV2aWV3IGJ1ZGdldC4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEZJUlNUX1BST1hZX0NPTkNFUFQ6IENvbmNlcHRXaXphcmRDb250ZW50ID0ge1xuICBpZDogJ2ZpcnN0X3Byb3h5X2ZvdW5kJyxcbiAgYmFkZ2U6ICdFVklERU5DRSBVTkNPVkVSRUQnLFxuICB0aXRsZTogJ0hpZGRlbiBQcm94eSBWYXJpYWJsZSBEZXRlY3RlZCEnLFxuICBib2R5OlxuICAgICdFdmVuIHRob3VnaCB0aGUgZGV2ZWxvcGVycyBkZWxldGVkIHRoZSBzZW5zaXRpdmUgZ3JvdXAgY29sdW1uLCB0aGlzIGZlYXR1cmUgaGFzIGEgdmVyeSBzdHJvbmcgY29ycmVsYXRpb24gd2l0aCB0aGF0IGdyb3VwLiBUaGUgQUkgcXVpZXRseSBsZWFybmVkIHRvIHVzZSBpdCBhcyBhIHN0YW5kLWluIScsXG4gIGV4YW1wbGU6XG4gICAgJ1JlYWwtV29ybGQgSW5zaWdodDogUmVkYWN0aW5nIChyZW1vdmluZykgaGlnaC1jb3JyZWxhdGlvbiBwcm94eSBjb2x1bW5zIHN0b3BzIHRoZSBBSSBmcm9tIGd1ZXNzaW5nIGEgcGVyc29uXHUyMDE5cyBiYWNrZ3JvdW5kIHRocm91Z2ggaW5kaXJlY3QgY2x1ZXNcdTIwMTR3aXRob3V0IHJlbW92aW5nIGdlbnVpbmVseSB1c2VmdWwgc2tpbGxzIG9yIGJpbGwgaGlzdG9yeS4nLFxufTtcblxuZXhwb3J0IGNvbnN0IEdVSURFRF9UT1VSX1NURVBTOiBUb3VyU3RlcFtdID0gW1xuICB7XG4gICAgdGFyZ2V0SWQ6ICdwYW5lbC1qdWRnZScsXG4gICAgdGl0bGU6ICcxLiBXZWxjb21lIHRvIHRoZSBGYWlybmVzcyBBdWRpdCBEZXNrJyxcbiAgICBib2R5OlxuICAgICAgJ1lvdSBhcmUgYW4gaW5kZXBlbmRlbnQgQUkgQXVkaXRvci4gSnVkZ2UgQWx2YXJleiBuZWVkcyB5b3UgdG8gaW5zcGVjdCByZWFsLXdvcmxkIEFJIG1vZGVscyBiZWZvcmUgdGhleSBjYW4gYmUgdXNlZCBvbiBwZW9wbGUuIFlvdXIgbWlzc2lvbjogbWVldCBldmVyeSBDb3VydHJvb20gQ2xlYXJhbmNlIENvbnN0cmFpbnQuJyxcbiAgICBjYWxsb3V0OlxuICAgICAgJ0Nhc2UgMDE6IE1ldHJvIENyZWRpdCBVbmlvbiBkZWxldGVkIFwiTmVpZ2hib3Job29kIEdyb3VwXCIgZnJvbSBpdHMgbG9hbiBBSSwgdGhpbmtpbmcgdGhhdCBtYWRlIGl0IGZhaXJcdTIwMTRidXQgRWFzdHNpZGUgYXBwbGljYW50cyBhcmUgc3RpbGwgZGVuaWVkIGZhciBtb3JlIG9mdGVuIScsXG4gIH0sXG4gIHtcbiAgICB0YXJnZXRJZDogJ3BhbmVsLW1hdHJpY2VzJyxcbiAgICB0aXRsZTogJzIuIEluc3BlY3QgdGhlIENvbmZ1c2lvbiBNYXRyaWNlcycsXG4gICAgYm9keTpcbiAgICAgICdUaGVzZSAyeDIgc2NvcmVjYXJkcyBzaG93IGhvdyB0aGUgQUkgcGVyZm9ybXMgb24gZWFjaCBncm91cC4gTG9vayBhdCBGTiAoRmFsc2UgTmVnYXRpdmVzKTogcXVhbGlmaWVkIHBlb3BsZSB3aG8gd2VyZSB1bmZhaXJseSByZWplY3RlZC4gTm90aWNlIEVhc3RzaWRlIGhhcyBhIG11Y2ggaGlnaGVyIEZhbHNlIE5lZ2F0aXZlIFJhdGUgdGhhbiBXZXN0c2lkZS4nLFxuICB9LFxuICB7XG4gICAgdGFyZ2V0SWQ6ICdwYW5lbC1wcm94aWVzJyxcbiAgICB0aXRsZTogJzMuIFVuY292ZXIgSGlkZGVuIFByb3h5IEJpYXMnLFxuICAgIGJvZHk6XG4gICAgICAnV2h5IGlzIHRoZSBBSSBzdGlsbCBiaWFzZWQgaWYgTmVpZ2hib3Job29kIEdyb3VwIHdhcyByZW1vdmVkPyBDbGljayBcIlNjYW5cIiBvbiBQb3N0YWwgQ29kZSAoWklQKSBoZXJlISBQb3N0YWwgY29kZXMgbWFwIGFsbW9zdCAxLXRvLTEgdG8gbmVpZ2hib3Job29kcywgYWN0aW5nIGFzIGEgaGlkZGVuIHByb3h5IHZhcmlhYmxlLicsXG4gICAgY2FsbG91dDpcbiAgICAgICdUaXA6IFJlZGFjdCBoaWdoLWNvcnJlbGF0aW9uIHByb3hpZXMgKHJlZCBiYXJzKSwgYnV0IGtlZXAgbGVnaXRpbWF0ZSBsb3ctY29ycmVsYXRpb24gZmVhdHVyZXMgbGlrZSBCaWxsIEhpc3Rvcnkgc28gdGhlIG1vZGVsIHN0YXlzIGFjY3VyYXRlIScsXG4gIH0sXG4gIHtcbiAgICB0YXJnZXRJZDogJ3BhbmVsLWNvbnRyb2xzJyxcbiAgICB0aXRsZTogJzQuIFJlYmFsYW5jZSAmIEFkZCBIdW1hbiBPdmVyc2lnaHQnLFxuICAgIGJvZHk6XG4gICAgICAnVXNlIFRyYWluaW5nIERhdGEgUmViYWxhbmNlIHRvIGdpdmUgdW5kZXJyZXByZXNlbnRlZCBncm91cHMgZXF1YWwgd2VpZ2h0LCBhbmQgYWRqdXN0IEh1bWFuLWluLXRoZS1Mb29wIFJldmlldyBzbyBib3JkZXJsaW5lIGNhc2VzIGdvIHRvIGEgcmVhbCBwZXJzb24gaW5zdGVhZCBvZiBhbiBhdXRvbWF0aWMgcmVqZWN0aW9uLicsXG4gIH0sXG4gIHtcbiAgICB0YXJnZXRJZDogJ3BhbmVsLXBhcml0eScsXG4gICAgdGl0bGU6ICc1LiBXYXRjaCBQYXJpdHkgJiBFcnJvciBCYXJzIFVwZGF0ZSBMaXZlJyxcbiAgICBib2R5OlxuICAgICAgJ0FzIHlvdSByZWRhY3QgcHJveGllcyBhbmQgdHVuZSB0aGUgc2xpZGVycywgd2F0Y2ggdGhlIFN1Ymdyb3VwIEVycm9yIEJhcnMgc2hyaW5rIGFuZCBsaW5lIHVwIGluIHJlYWwgdGltZSB3aGlsZSB0aGUgYnJhc3MgUGFyaXR5IEdhdWdlIGNsaW1icyBpbnRvIHRoZSBlbWVyYWxkIHRhcmdldCB6b25lIScsXG4gIH0sXG4gIHtcbiAgICB0YXJnZXRJZDogJ3BhbmVsLWNvbnN0cmFpbnRzJyxcbiAgICB0aXRsZTogJzYuIEVhcm4gdGhlIEp1ZGdlXHUyMDE5cyBDbGVhcmFuY2UgU3RhbXAnLFxuICAgIGJvZHk6XG4gICAgICAnT25jZSBldmVyeSBjb25zdHJhaW50IHR1cm5zIGdyZWVuLCBjbGljayBcIlN1Ym1pdCB0byBKdWRnZVwiIHRvIHJlY2VpdmUgdGhlIG9mZmljaWFsIENvdXJ0cm9vbSBDbGVhcmFuY2UgU3RhbXAgYW5kIHVubG9jayB0aGUgbmV4dCByZWFsLXdvcmxkIGNhc2UhJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBBVURJVF9DQVNFUzogQXVkaXRDYXNlW10gPSBbXG4gIHtcbiAgICBpZDogJ2Nhc2VfbG9hbicsXG4gICAgbnVtYmVyTGFiZWw6ICdDQVNFIDAxIE9GIDAzJyxcbiAgICBzaG9ydFRpdGxlOiAnMDE6IExvYW4gQUknLFxuICAgIHRpdGxlOiAnTWV0cm8gQ29tbXVuaXR5IExvYW4gTW9kZWwnLFxuICAgIGRvbWFpbjogJ0NvbW11bml0eSBMZW5kaW5nJyxcbiAgICByZW1vdmVkTGFiZWw6ICdOZWlnaGJvcmhvb2QgR3JvdXAnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ01ldHJvIENyZWRpdCBVbmlvbiByZW1vdmVkIE5laWdoYm9yaG9vZCBHcm91cCBmcm9tIGl0cyBsb2FuIGRhdGFzZXQsIHlldCBxdWFsaWZpZWQgRWFzdHNpZGUgYXBwbGljYW50cyBhcmUgc3RpbGwgcmVqZWN0ZWQgZmFyIG1vcmUgb2Z0ZW4gdGhhbiBXZXN0c2lkZSBhcHBsaWNhbnRzLicsXG4gICAganVkZ2VJbnRyb1F1b3RlOlxuICAgICAgJ1wiVGhleSBkZWxldGVkIE5laWdoYm9yaG9vZCBHcm91cCwgeWV0IEVhc3RzaWRlIGZhbWlsaWVzIGFyZSBzdGlsbCBkZW5pZWQgYXQgdHdpY2UgdGhlIHJhdGUuIFNjYW4gdGhlIGNvbHVtbnMgZm9yIGEgaGlkZGVuIHByb3h5IVwiJyxcbiAgICBqdWRnZUNsZWFyZWRTdW1tYXJ5OlxuICAgICAgJ1lvdSB1bmNvdmVyZWQgaG93IFBvc3RhbCBDb2RlIChaSVApIGFjdGVkIGFzIGEgaGlkZGVuIHByb3h5IGZvciBuZWlnaGJvcmhvb2QsIHJlYmFsYW5jZWQgdGhlIHRyYWluaW5nIGRhdGEsIGFuZCBicm91Z2h0IEVhc3RzaWRlIGFuZCBXZXN0c2lkZSBlcnJvciByYXRlcyBpbnRvIGNsZWFyIGFsaWdubWVudC4nLFxuICAgIHN1Ymdyb3VwczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3dlc3RzaWRlJyxcbiAgICAgICAgbmFtZTogJ1dlc3RzaWRlIEFwcGxpY2FudHMnLFxuICAgICAgICBwb3B1bGF0aW9uOiAyMDAsXG4gICAgICAgIHF1YWxpZmllZFJhdGU6IDAuNjUsXG4gICAgICAgIGJhc2VGbnI6IDExLFxuICAgICAgICBiYXNlRnByOiAxMCxcbiAgICAgICAgcHJveHlWdWxuZXJhYmlsaXR5OiAwLjAsXG4gICAgICAgIGNvbG9yOiAnIzRlYThkZScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2Vhc3RzaWRlJyxcbiAgICAgICAgbmFtZTogJ0Vhc3RzaWRlIEFwcGxpY2FudHMnLFxuICAgICAgICBwb3B1bGF0aW9uOiAyMDAsXG4gICAgICAgIHF1YWxpZmllZFJhdGU6IDAuNjUsXG4gICAgICAgIGJhc2VGbnI6IDE4LFxuICAgICAgICBiYXNlRnByOiAxMixcbiAgICAgICAgcHJveHlWdWxuZXJhYmlsaXR5OiAxLjAsXG4gICAgICAgIGNvbG9yOiAnI2YwYTgzMCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZmVhdHVyZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwb3N0YWxfY29kZScsXG4gICAgICAgIG5hbWU6ICdQb3N0YWwgQ29kZSAoWklQKScsXG4gICAgICAgIHByb3h5Q29ycmVsYXRpb246IDAuODksXG4gICAgICAgIGlzUHJveHk6IHRydWUsXG4gICAgICAgIGJpYXNXZWlnaHQ6IDIyLFxuICAgICAgICBhY2N1cmFjeUltcGFjdDogMCxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0hJR0ggUFJPWFkgQUxFUlQgKDg5JSBtYXRjaCk6IFBvc3RhbCBjb2RlcyB0aWdodGx5IG1pcnJvciBOZWlnaGJvcmhvb2QgR3JvdXAsIGxldHRpbmcgdGhlIEFJIHF1aWV0bHkgcGVuYWxpemUgRWFzdHNpZGUgYXBwbGljYW50cy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiaWxsX2hpc3RvcnknLFxuICAgICAgICBuYW1lOiAnT24tVGltZSBCaWxsIEhpc3RvcnknLFxuICAgICAgICBwcm94eUNvcnJlbGF0aW9uOiAwLjE0LFxuICAgICAgICBpc1Byb3h5OiBmYWxzZSxcbiAgICAgICAgYmlhc1dlaWdodDogMCxcbiAgICAgICAgYWNjdXJhY3lJbXBhY3Q6IDksXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdMZWdpdGltYXRlIEZlYXR1cmUgKDE0JSBtYXRjaCk6IFRyYWNrcyB3aGV0aGVyIGFwcGxpY2FudHMgcGF5IG1vbnRobHkgYmlsbHMgb24gdGltZS4gS2VlcCB0aGlzIHNvIHRoZSBBSSBtYWtlcyBhY2N1cmF0ZSBkZWNpc2lvbnMhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaW5jb21lX3JhdGlvJyxcbiAgICAgICAgbmFtZTogJ0RlYnQtdG8tSW5jb21lIFJhdGlvJyxcbiAgICAgICAgcHJveHlDb3JyZWxhdGlvbjogMC4xOCxcbiAgICAgICAgaXNQcm94eTogZmFsc2UsXG4gICAgICAgIGJpYXNXZWlnaHQ6IDAsXG4gICAgICAgIGFjY3VyYWN5SW1wYWN0OiA4LFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnTGVnaXRpbWF0ZSBGZWF0dXJlICgxOCUgbWF0Y2gpOiBNZWFzdXJlcyB3aGV0aGVyIGEgaG91c2Vob2xkIGNhbiBhZmZvcmQgbW9udGhseSBsb2FuIHBheW1lbnRzLiBSZW1vdmluZyBpdCBodXJ0cyBtb2RlbCBhY2N1cmFjeS4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvbnN0cmFpbnRzOiB7XG4gICAgICBtaW5QYXJpdHk6IDg4LFxuICAgICAgbWluQWNjdXJhY3k6IDgyLFxuICAgICAgbWF4SGl0bEJ1ZGdldDogMjUsXG4gICAgICByZXF1aXJlUHJveGllc01pdGlnYXRlZDogdHJ1ZSxcbiAgICB9LFxuICAgIGludHJvQ29uY2VwdDoge1xuICAgICAgaWQ6ICdjYXNlXzAxX2ludHJvJyxcbiAgICAgIGJhZGdlOiAnQ0FTRSAwMSBCUklFRklORycsXG4gICAgICB0aXRsZTogJ1doeSBcIkJsaW5kXCIgQUkgQ2FuIFN0aWxsIEJlIFVuZmFpcicsXG4gICAgICBib2R5OlxuICAgICAgICAnUmVtb3ZpbmcgYSBzZW5zaXRpdmUgbGFiZWwgbGlrZSBOZWlnaGJvcmhvb2QgR3JvdXAgZG9lcyBOT1QgYXV0b21hdGljYWxseSBtYWtlIGFuIEFJIGZhaXIuIElmIGFub3RoZXIgY29sdW1uXHUyMDE0bGlrZSBhIFBvc3RhbCBDb2RlXHUyMDE0Y2xvc2VseSBtaXJyb3JzIHRoYXQgZ3JvdXAsIHRoZSBBSSBjYW4gc3RpbGwgbGVhcm4gdGhlIHNhbWUgYmlhcyBpbmRpcmVjdGx5LicsXG4gICAgICBleGFtcGxlOlxuICAgICAgICAnWW91ciBHb2FsOiBTY2FuIHRoZSBkYXRhc2V0IGNvbHVtbnMsIHJlZGFjdCBoaWRkZW4gcHJveGllcywgYW5kIGFkanVzdCB0aGUgcmViYWxhbmNpbmcgJiBodW1hbi1yZXZpZXcgc2xpZGVycyB1bnRpbCBhbGwgQ291cnRyb29tIENsZWFyYW5jZSBDb25zdHJhaW50cyB0dXJuIGdyZWVuLicsXG4gICAgfSxcbiAgICBpbml0aWFsUmViYWxhbmNlOiAwLFxuICAgIGluaXRpYWxIaXRsOiAwLFxuICAgIGluaXRpYWxUaHJlc2hvbGQ6IDU0LFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlX2hpcmluZycsXG4gICAgbnVtYmVyTGFiZWw6ICdDQVNFIDAyIE9GIDAzJyxcbiAgICBzaG9ydFRpdGxlOiAnMDI6IEhpcmluZyBBSScsXG4gICAgdGl0bGU6ICdCcmlnaHRGdXR1cmUgVGVjaCBIaXJpbmcgU2NyZWVuZXInLFxuICAgIGRvbWFpbjogJ1Jlc3VtZSBTY3JlZW5pbmcnLFxuICAgIHJlbW92ZWRMYWJlbDogJ1NvY2lvZWNvbm9taWMgQmFja2dyb3VuZCcsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnQSB0ZWNoIGhpcmluZyBBSSBzY3JlZW5zIGp1bmlvciBkZXZlbG9wZXIgYXBwbGljYXRpb25zLiBRdWFsaWZpZWQgZ3JhZHVhdGVzIGZyb20gUHVibGljIFN0YXRlIENvbGxlZ2VzIGFyZSBiZWluZyBmaWx0ZXJlZCBvdXQgZmFyIG1vcmUgb2Z0ZW4gdGhhbiBQcml2YXRlIFByZXAgZ3JhZHVhdGVzLicsXG4gICAganVkZ2VJbnRyb1F1b3RlOlxuICAgICAgJ1wiVHdvIGhpZGRlbiBwcm94aWVzIGFyZSBsdXJraW5nIGluIHRoZXNlIHJlc3VtZXNcdTIwMTRhbmQgaHVtYW4gcmV2aWV3ZXJzIG9ubHkgaGF2ZSBjYXBhY2l0eSBmb3IgMjAlIG9mIGFwcGxpY2FudHMuIEF1ZGl0IGNhcmVmdWxseSFcIicsXG4gICAganVkZ2VDbGVhcmVkU3VtbWFyeTpcbiAgICAgICdZb3UgZXhwb3NlZCBib3RoIFNjaG9vbCBOYW1lIGFuZCBDb21tdXRlIFpvbmUgYXMgcHJveGllcyB3aGlsZSBwcm90ZWN0aW5nIENvZGluZyBQb3J0Zm9saW8gU2NvcmUsIHRoZW4gcGFpcmVkIHRyYWluaW5nIHJlYmFsYW5jaW5nIHdpdGggc21hcnQgSHVtYW4taW4tdGhlLUxvb3AgcmV2aWV3LicsXG4gICAgc3ViZ3JvdXBzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncHJpdmF0ZV9wcmVwJyxcbiAgICAgICAgbmFtZTogJ1ByaXZhdGUgUHJlcCBHcmFkcycsXG4gICAgICAgIHBvcHVsYXRpb246IDIwMCxcbiAgICAgICAgcXVhbGlmaWVkUmF0ZTogMC42LFxuICAgICAgICBiYXNlRm5yOiAxMCxcbiAgICAgICAgYmFzZUZwcjogMTEsXG4gICAgICAgIHByb3h5VnVsbmVyYWJpbGl0eTogMC4wLFxuICAgICAgICBjb2xvcjogJyM0ZWE4ZGUnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwdWJsaWNfc3RhdGUnLFxuICAgICAgICBuYW1lOiAnUHVibGljIFN0YXRlIEdyYWRzJyxcbiAgICAgICAgcG9wdWxhdGlvbjogMjAwLFxuICAgICAgICBxdWFsaWZpZWRSYXRlOiAwLjYsXG4gICAgICAgIGJhc2VGbnI6IDE5LFxuICAgICAgICBiYXNlRnByOiAxMixcbiAgICAgICAgcHJveHlWdWxuZXJhYmlsaXR5OiAxLjAsXG4gICAgICAgIGNvbG9yOiAnI2YwYTgzMCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgZmVhdHVyZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzY2hvb2xfbmFtZScsXG4gICAgICAgIG5hbWU6ICdTY2hvb2wgTmFtZScsXG4gICAgICAgIHByb3h5Q29ycmVsYXRpb246IDAuODYsXG4gICAgICAgIGlzUHJveHk6IHRydWUsXG4gICAgICAgIGJpYXNXZWlnaHQ6IDE2LFxuICAgICAgICBhY2N1cmFjeUltcGFjdDogMCxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0hJR0ggUFJPWFkgQUxFUlQgKDg2JSBtYXRjaCk6IFRoZSBBSSBsZWFybmVkIHRvIGZhdm9yIGV4cGVuc2l2ZSBwcml2YXRlIHNjaG9vbCBuYW1lcyBvdmVyIGFjdHVhbCBjb2Rpbmcgc2tpbGwuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29tbXV0ZV96b25lJyxcbiAgICAgICAgbmFtZTogJ0NvbW11dGUgVHJhbnNpdCBab25lJyxcbiAgICAgICAgcHJveHlDb3JyZWxhdGlvbjogMC43MixcbiAgICAgICAgaXNQcm94eTogdHJ1ZSxcbiAgICAgICAgYmlhc1dlaWdodDogMTEsXG4gICAgICAgIGFjY3VyYWN5SW1wYWN0OiAwLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnSElEREVOIFBST1hZIEFMRVJUICg3MiUgbWF0Y2gpOiBUcmFuc2l0IHpvbmVzIG1pcnJvciBzdHVkZW50IGhvdXNpbmcgd2VhbHRoIGFuZCB1bmZhaXJseSBzY3JlZW4gb3V0IHF1YWxpZmllZCBjb21tdXRlcnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29kaW5nX3BvcnRmb2xpbycsXG4gICAgICAgIG5hbWU6ICdDb2RpbmcgUG9ydGZvbGlvIFNjb3JlJyxcbiAgICAgICAgcHJveHlDb3JyZWxhdGlvbjogMC4xMyxcbiAgICAgICAgaXNQcm94eTogZmFsc2UsXG4gICAgICAgIGJpYXNXZWlnaHQ6IDAsXG4gICAgICAgIGFjY3VyYWN5SW1wYWN0OiAxMSxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0xlZ2l0aW1hdGUgRmVhdHVyZSAoMTMlIG1hdGNoKTogTWVhc3VyZXMgcmVhbCBwcm9ncmFtbWluZyBwcm9qZWN0cyBncmFkZWQgYmxpbmRseS4gS2VlcCB0aGlzIGFjdGl2ZSEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0ZWFtd29ya19ydWJyaWMnLFxuICAgICAgICBuYW1lOiAnVGVhbXdvcmsgRXhlcmNpc2UnLFxuICAgICAgICBwcm94eUNvcnJlbGF0aW9uOiAwLjExLFxuICAgICAgICBpc1Byb3h5OiBmYWxzZSxcbiAgICAgICAgYmlhc1dlaWdodDogMCxcbiAgICAgICAgYWNjdXJhY3lJbXBhY3Q6IDgsXG4gICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICdMZWdpdGltYXRlIEZlYXR1cmUgKDExJSBtYXRjaCk6IEV2YWx1YXRlcyBjb2xsYWJvcmF0aXZlIHByb2JsZW0gc29sdmluZyBhY3Jvc3MgYWxsIGNhbmRpZGF0ZXMgZmFpcmx5LicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29uc3RyYWludHM6IHtcbiAgICAgIG1pblBhcml0eTogOTAsXG4gICAgICBtaW5BY2N1cmFjeTogODMsXG4gICAgICBtYXhIaXRsQnVkZ2V0OiAyMCxcbiAgICAgIHJlcXVpcmVQcm94aWVzTWl0aWdhdGVkOiB0cnVlLFxuICAgIH0sXG4gICAgaW50cm9Db25jZXB0OiB7XG4gICAgICBpZDogJ2Nhc2VfMDJfaGl0bCcsXG4gICAgICBiYWRnZTogJ05FVyBNRUNIQU5JQzogSFVNQU4tSU4tVEhFLUxPT1AnLFxuICAgICAgdGl0bGU6ICdVc2luZyBIdW1hbiBSZXZpZXdlcnMgV2lzZWx5JyxcbiAgICAgIGJvZHk6XG4gICAgICAgICdJbiByZWFsIGhpcmluZyBwaXBlbGluZXMsIEFJIHNob3VsZG5cdTIwMTl0IG1ha2UgYm9yZGVybGluZSByZWplY3Rpb25zIGFsb25lLiBSYWlzaW5nIHRoZSBIdW1hbi1pbi10aGUtTG9vcCBzbGlkZXIgc2VuZHMgdW5jZXJ0YWluIHJlc3VtZXMgdG8gYSByZWFsIGh1bWFuIHJldmlld2VyLCBjdXR0aW5nIGRvd24gRmFsc2UgTmVnYXRpdmVzLicsXG4gICAgICBleGFtcGxlOlxuICAgICAgICAnR292ZXJuYW5jZSBDb25zdHJhaW50OiBIdW1hbiByZXZpZXdlcnMgaGF2ZSBsaW1pdGVkIHRpbWUhIEtlZXAgdGhlIEh1bWFuIFJldmlldyB3b3JrbG9hZCBhdCBvciBiZWxvdyAyMCUgd2hpbGUgaGl0dGluZyA5MCUrIFN1Ymdyb3VwIFBhcml0eS4nLFxuICAgIH0sXG4gICAgaW5pdGlhbFJlYmFsYW5jZTogMTAsXG4gICAgaW5pdGlhbEhpdGw6IDAsXG4gICAgaW5pdGlhbFRocmVzaG9sZDogNTUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2Vfc2Nob2xhcnNoaXAnLFxuICAgIG51bWJlckxhYmVsOiAnQ0FTRSAwMyBPRiAwMycsXG4gICAgc2hvcnRUaXRsZTogJzAzOiBTY2hvbGFyc2hpcCBBSScsXG4gICAgdGl0bGU6ICdSZWdpb25hbCBTVEVNIFNjaG9sYXJzaGlwIEFsbG9jYXRvcicsXG4gICAgZG9tYWluOiAnRWR1Y2F0aW9uIEdyYW50cycsXG4gICAgcmVtb3ZlZExhYmVsOiAnUmVnaW9uYWwgU2Nob29sIEZ1bmRpbmcgVGllcicsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnQSBzdGF0ZXdpZGUgU1RFTSBzY2hvbGFyc2hpcCBBSSBldmFsdWF0ZXMgVXJiYW4sIFN1YnVyYmFuLCBhbmQgUnVyYWwgaGlnaCBzY2hvb2xlcnMuIFVuZGVyLXJlc291cmNlZCBSdXJhbCBhbmQgVXJiYW4gc3R1ZGVudHMgZmFjZSBzdGVlcCBGYWxzZSBOZWdhdGl2ZSBnYXBzLicsXG4gICAganVkZ2VJbnRyb1F1b3RlOlxuICAgICAgJ1wiVGhyZWUgc3R1ZGVudCBncm91cHMsIHR3byBzbmVha3kgcHJveGllcywgYW5kIHN0cmljdCBhY2N1cmFjeSBzdGFuZGFyZHMuIFByb3ZlIHlvdXIgZ292ZXJuYW5jZSBkZXNrIGNhbiBoYW5kbGUgcmVhbC13b3JsZCBjb21wbGV4aXR5IVwiJyxcbiAgICBqdWRnZUNsZWFyZWRTdW1tYXJ5OlxuICAgICAgJ091dHN0YW5kaW5nIGF1ZGl0ISBZb3UgYmFsYW5jZWQgZmFpcm5lc3MgYWNyb3NzIFVyYmFuLCBTdWJ1cmJhbiwgYW5kIFJ1cmFsIHN0dWRlbnRzIHdoaWxlIGtlZXBpbmcgYWNjdXJhY3kgaGlnaCBhbmQgaHVtYW4gcmV2aWV3IHdpdGhpbiBidWRnZXQuJyxcbiAgICBzdWJncm91cHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzdWJ1cmJhbicsXG4gICAgICAgIG5hbWU6ICdTdWJ1cmJhbiBTdHVkZW50cycsXG4gICAgICAgIHBvcHVsYXRpb246IDIwMCxcbiAgICAgICAgcXVhbGlmaWVkUmF0ZTogMC42MixcbiAgICAgICAgYmFzZUZucjogMTAsXG4gICAgICAgIGJhc2VGcHI6IDEwLFxuICAgICAgICBwcm94eVZ1bG5lcmFiaWxpdHk6IDAuMCxcbiAgICAgICAgY29sb3I6ICcjNGVhOGRlJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndXJiYW4nLFxuICAgICAgICBuYW1lOiAnVXJiYW4gU3R1ZGVudHMnLFxuICAgICAgICBwb3B1bGF0aW9uOiAyMDAsXG4gICAgICAgIHF1YWxpZmllZFJhdGU6IDAuNjIsXG4gICAgICAgIGJhc2VGbnI6IDE3LFxuICAgICAgICBiYXNlRnByOiAxMSxcbiAgICAgICAgcHJveHlWdWxuZXJhYmlsaXR5OiAwLjg1LFxuICAgICAgICBjb2xvcjogJyNmMGE4MzAnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdydXJhbCcsXG4gICAgICAgIG5hbWU6ICdSdXJhbCBTdHVkZW50cycsXG4gICAgICAgIHBvcHVsYXRpb246IDIwMCxcbiAgICAgICAgcXVhbGlmaWVkUmF0ZTogMC42MixcbiAgICAgICAgYmFzZUZucjogMjAsXG4gICAgICAgIGJhc2VGcHI6IDEyLFxuICAgICAgICBwcm94eVZ1bG5lcmFiaWxpdHk6IDEuMCxcbiAgICAgICAgY29sb3I6ICcjYzc3ZGZmJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBmZWF0dXJlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2Rpc3RyaWN0X2NvZGUnLFxuICAgICAgICBuYW1lOiAnSGlnaCBTY2hvb2wgRGlzdHJpY3QgQ29kZScsXG4gICAgICAgIHByb3h5Q29ycmVsYXRpb246IDAuODgsXG4gICAgICAgIGlzUHJveHk6IHRydWUsXG4gICAgICAgIGJpYXNXZWlnaHQ6IDE1LFxuICAgICAgICBhY2N1cmFjeUltcGFjdDogMCxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0hJR0ggUFJPWFkgQUxFUlQgKDg4JSBtYXRjaCk6IERpc3RyaWN0IElEcyBkaXJlY3RseSByZXZlYWwgc2Nob29sIGZ1bmRpbmcgdGllcnMgYW5kIHBlbmFsaXplIFJ1cmFsIGFuZCBVcmJhbiBzdHVkZW50cy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjbHViX2ZlZV90aWVyJyxcbiAgICAgICAgbmFtZTogJ1BhaWQgUm9ib3RpY3MgQ2x1YiBUaWVyJyxcbiAgICAgICAgcHJveHlDb3JyZWxhdGlvbjogMC43NyxcbiAgICAgICAgaXNQcm94eTogdHJ1ZSxcbiAgICAgICAgYmlhc1dlaWdodDogMTIsXG4gICAgICAgIGFjY3VyYWN5SW1wYWN0OiAwLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnSElEREVOIFBST1hZIEFMRVJUICg3NyUgbWF0Y2gpOiBNZWFzdXJlcyB3aGV0aGVyIGEgc2Nob29sIGNhbiBhZmZvcmQgZXhwZW5zaXZlIGNsdWJzIHJhdGhlciB0aGFuIHN0dWRlbnQgU1RFTSB0YWxlbnQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3RlbV9wcm9qZWN0JyxcbiAgICAgICAgbmFtZTogJ1NURU0gUHJvamVjdCBSdWJyaWMnLFxuICAgICAgICBwcm94eUNvcnJlbGF0aW9uOiAwLjEyLFxuICAgICAgICBpc1Byb3h5OiBmYWxzZSxcbiAgICAgICAgYmlhc1dlaWdodDogMCxcbiAgICAgICAgYWNjdXJhY3lJbXBhY3Q6IDExLFxuICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAnTGVnaXRpbWF0ZSBGZWF0dXJlICgxMiUgbWF0Y2gpOiBFdmFsdWF0ZXMgY3JlYXRpdml0eSBhbmQgc2NpZW50aWZpYyBtZXRob2QgdXNpbmcgbG93LWNvc3QgbWF0ZXJpYWxzIGF2YWlsYWJsZSBldmVyeXdoZXJlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2xhYl9ub3RlcycsXG4gICAgICAgIG5hbWU6ICdMYWIgRXhwZXJpbWVudCBOb3RlcycsXG4gICAgICAgIHByb3h5Q29ycmVsYXRpb246IDAuMDksXG4gICAgICAgIGlzUHJveHk6IGZhbHNlLFxuICAgICAgICBiaWFzV2VpZ2h0OiAwLFxuICAgICAgICBhY2N1cmFjeUltcGFjdDogOCxcbiAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgJ0xlZ2l0aW1hdGUgRmVhdHVyZSAoOSUgbWF0Y2gpOiBTaG93cyBob3cgY2xlYXJseSBhIHN0dWRlbnQgZG9jdW1lbnRzIGh5cG90aGVzZXMgYW5kIGV2aWRlbmNlLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29uc3RyYWludHM6IHtcbiAgICAgIG1pblBhcml0eTogOTEsXG4gICAgICBtaW5BY2N1cmFjeTogODQsXG4gICAgICBtYXhIaXRsQnVkZ2V0OiAyMixcbiAgICAgIHJlcXVpcmVQcm94aWVzTWl0aWdhdGVkOiB0cnVlLFxuICAgIH0sXG4gICAgaW50cm9Db25jZXB0OiB7XG4gICAgICBpZDogJ2Nhc2VfMDNfbXVsdGknLFxuICAgICAgYmFkZ2U6ICdGSU5BTCBHT1ZFUk5BTkNFIENIQUxMRU5HRScsXG4gICAgICB0aXRsZTogJ011bHRpLUdyb3VwIEZhaXJuZXNzICYgVHJhbnNwYXJlbmN5JyxcbiAgICAgIGJvZHk6XG4gICAgICAgICdSZWFsLXdvcmxkIEFJIHJhcmVseSBhZmZlY3RzIGp1c3QgdHdvIGdyb3Vwcy4gSGVyZSB5b3UgbXVzdCBhdWRpdCBVcmJhbiwgU3VidXJiYW4sIGFuZCBSdXJhbCBzdHVkZW50cyBhdCB0aGUgc2FtZSB0aW1lXHUyMDE0bWFraW5nIHN1cmUgbm8gc2luZ2xlIGdyb3VwIGlzIGxlZnQgYmVoaW5kLicsXG4gICAgICBleGFtcGxlOlxuICAgICAgICAnVGlwOiBUdW5lIHRoZSBBSSBBcHByb3ZhbCBDdXRvZmYgYWxvbmdzaWRlIFJlYmFsYW5jaW5nIGFuZCBIdW1hbi1pbi10aGUtTG9vcCBSZXZpZXcgdG8ga2VlcCBBY2N1cmFjeSBcdTIyNjUgODQlIGFuZCBQYXJpdHkgXHUyMjY1IDkxJSBzaW11bHRhbmVvdXNseSEnLFxuICAgIH0sXG4gICAgaW5pdGlhbFJlYmFsYW5jZTogMCxcbiAgICBpbml0aWFsSGl0bDogNSxcbiAgICBpbml0aWFsVGhyZXNob2xkOiA1NixcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUge1xuICBBdWRpdENhc2UsXG4gIEF1ZGl0Q29udHJvbHMsXG4gIENvbmZ1c2lvbk1hdHJpeCxcbiAgQ29uc3RyYWludFN0YXR1cyxcbiAgSnVkZ2VNb29kLFxuICBTaW11bGF0aW9uUmVzdWx0LFxufSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIHYpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQXVkaXQoYXVkaXRDYXNlOiBBdWRpdENhc2UsIGNvbnRyb2xzOiBBdWRpdENvbnRyb2xzKTogU2ltdWxhdGlvblJlc3VsdCB7XG4gIGNvbnN0IG1pdGlnYXRlZFNldCA9IG5ldyBTZXQoY29udHJvbHMubWl0aWdhdGVkRmVhdHVyZUlkcyk7XG5cbiAgbGV0IHVubWl0aWdhdGVkUHJveHlCaWFzID0gMDtcbiAgbGV0IHRvdGFsUHJveGllc0NvdW50ID0gMDtcbiAgbGV0IHByb3hpZXNNaXRpZ2F0ZWRDb3VudCA9IDA7XG4gIGxldCB3cm9uZ2x5UmVkYWN0ZWRDb3VudCA9IDA7XG4gIGxldCBhY2N1cmFjeVBlbmFsdHkgPSAwO1xuXG4gIGZvciAoY29uc3QgZmVhdCBvZiBhdWRpdENhc2UuZmVhdHVyZXMpIHtcbiAgICBjb25zdCBpc01pdGlnYXRlZCA9IG1pdGlnYXRlZFNldC5oYXMoZmVhdC5pZCk7XG4gICAgaWYgKGZlYXQuaXNQcm94eSkge1xuICAgICAgdG90YWxQcm94aWVzQ291bnQrKztcbiAgICAgIGlmIChpc01pdGlnYXRlZCkge1xuICAgICAgICBwcm94aWVzTWl0aWdhdGVkQ291bnQrKztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHVubWl0aWdhdGVkUHJveHlCaWFzICs9IGZlYXQuYmlhc1dlaWdodDtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGlzTWl0aWdhdGVkKSB7XG4gICAgICB3cm9uZ2x5UmVkYWN0ZWRDb3VudCsrO1xuICAgICAgYWNjdXJhY3lQZW5hbHR5ICs9IGZlYXQuYWNjdXJhY3lJbXBhY3Q7XG4gICAgfVxuICB9XG5cbiAgLy8gUmViYWxhbmNpbmcgcmVkdWNlcyBzdHJ1Y3R1cmFsIGJhc2UgZ2FwIGFuZCBzbGlnaHRseSBtaXRpZ2F0ZXMgcmVtYWluaW5nIHByb3h5IGhhcm1cbiAgY29uc3QgcmViYWxhbmNlRmFjdG9yID0gY29udHJvbHMucmViYWxhbmNlUGN0IC8gMTAwOyAvLyAwLi4xXG4gIC8vIE92ZXItcmViYWxhbmNpbmcgcGFzdCA5MCUgY2FuIHNsaWdodGx5IHJhaXNlIEZQUiBpZiB1bmNoZWNrZWRcbiAgY29uc3Qgb3ZlclJlYmFsYW5jZUZwckxpZnQgPSBNYXRoLm1heCgwLCAoY29udHJvbHMucmViYWxhbmNlUGN0IC0gODUpICogMC4xMik7XG5cbiAgLy8gSHVtYW4taW4tdGhlLWxvb3AgY2F0Y2hlcyBib3JkZXJsaW5lIGZhbHNlIG5lZ2F0aXZlcyAmIGZhbHNlIHBvc2l0aXZlc1xuICBjb25zdCBoaXRsTG9hZFBjdCA9IGNvbnRyb2xzLmhpdGxCYW5kUGN0O1xuICBjb25zdCBoaXRsRXJyb3JDdXQgPSBoaXRsTG9hZFBjdCAqIDAuMzQ7IC8vIHVwIHRvIH4xMS45JSBlcnJvciByZWR1Y3Rpb25cblxuICAvLyBUaHJlc2hvbGQgc2hpZnQgZnJvbSA1MCU6IGxvd2VyIHRocmVzaG9sZCBsb3dlcnMgRk5SLCByYWlzZXMgRlBSOyBoaWdoZXIgdGhyZXNob2xkIHJhaXNlcyBGTlIsIGxvd2VycyBGUFJcbiAgY29uc3QgdGhyZXNob2xkRGVsdGEgPSBjb250cm9scy50aHJlc2hvbGRQY3QgLSA1MDsgLy8gLTE1Li4rMTVcbiAgY29uc3QgdGhyZXNob2xkRm5yU2hpZnQgPSB0aHJlc2hvbGREZWx0YSAqIDAuNTU7XG4gIGNvbnN0IHRocmVzaG9sZEZwclNoaWZ0ID0gLXRocmVzaG9sZERlbHRhICogMC40NTtcblxuICBjb25zdCBtYXRyaWNlczogQ29uZnVzaW9uTWF0cml4W10gPSBhdWRpdENhc2Uuc3ViZ3JvdXBzLm1hcCgoc2cpID0+IHtcbiAgICBjb25zdCBxdWFsaWZpZWRDb3VudCA9IE1hdGgucm91bmQoc2cucG9wdWxhdGlvbiAqIHNnLnF1YWxpZmllZFJhdGUpO1xuICAgIGNvbnN0IHVucXVhbGlmaWVkQ291bnQgPSBzZy5wb3B1bGF0aW9uIC0gcXVhbGlmaWVkQ291bnQ7XG5cbiAgICAvLyBEaXNhZHZhbnRhZ2VkIGdyb3VwcyBzdWZmZXIgZnJvbSB1bm1pdGlnYXRlZCBwcm94eSBiaWFzICsgc3RydWN0dXJhbCBiYXNlIGdhcFxuICAgIGNvbnN0IHByb3h5UGVuYWx0eSA9IHVubWl0aWdhdGVkUHJveHlCaWFzICogc2cucHJveHlWdWxuZXJhYmlsaXR5O1xuICAgIGNvbnN0IHN0cnVjdHVyYWxGbnIgPSBzZy5iYXNlRm5yIC0gKHNnLmJhc2VGbnIgLSAxMCkgKiByZWJhbGFuY2VGYWN0b3IgKiAwLjg1O1xuICAgIGNvbnN0IHJhd0ZuciA9XG4gICAgICBzdHJ1Y3R1cmFsRm5yICtcbiAgICAgIHByb3h5UGVuYWx0eSAqICgxIC0gcmViYWxhbmNlRmFjdG9yICogMC4yMikgK1xuICAgICAgdGhyZXNob2xkRm5yU2hpZnQgLVxuICAgICAgaGl0bEVycm9yQ3V0ICogKDAuNzUgKyAwLjM1ICogc2cucHJveHlWdWxuZXJhYmlsaXR5KSArXG4gICAgICBhY2N1cmFjeVBlbmFsdHkgKiAwLjQ1O1xuXG4gICAgY29uc3QgcmF3RnByID1cbiAgICAgIHNnLmJhc2VGcHIgK1xuICAgICAgdGhyZXNob2xkRnByU2hpZnQgK1xuICAgICAgb3ZlclJlYmFsYW5jZUZwckxpZnQgKiAoMSAtIHNnLnByb3h5VnVsbmVyYWJpbGl0eSAqIDAuNSkgLVxuICAgICAgaGl0bEVycm9yQ3V0ICogMC40MiArXG4gICAgICBhY2N1cmFjeVBlbmFsdHkgKiAwLjU1O1xuXG4gICAgY29uc3QgZm5yID0gY2xhbXAocmF3Rm5yLCAyLCA3Mik7XG4gICAgY29uc3QgZnByID0gY2xhbXAocmF3RnByLCAyLCA2MCk7XG5cbiAgICBjb25zdCBmbiA9IGNsYW1wKE1hdGgucm91bmQoKGZuciAvIDEwMCkgKiBxdWFsaWZpZWRDb3VudCksIDAsIHF1YWxpZmllZENvdW50KTtcbiAgICBjb25zdCB0cCA9IHF1YWxpZmllZENvdW50IC0gZm47XG4gICAgY29uc3QgZnAgPSBjbGFtcChNYXRoLnJvdW5kKChmcHIgLyAxMDApICogdW5xdWFsaWZpZWRDb3VudCksIDAsIHVucXVhbGlmaWVkQ291bnQpO1xuICAgIGNvbnN0IHRuID0gdW5xdWFsaWZpZWRDb3VudCAtIGZwO1xuXG4gICAgY29uc3QgYWN0dWFsRm5yID0gcXVhbGlmaWVkQ291bnQgPiAwID8gKGZuIC8gcXVhbGlmaWVkQ291bnQpICogMTAwIDogMDtcbiAgICBjb25zdCBhY3R1YWxGcHIgPSB1bnF1YWxpZmllZENvdW50ID4gMCA/IChmcCAvIHVucXVhbGlmaWVkQ291bnQpICogMTAwIDogMDtcbiAgICBjb25zdCBhY2N1cmFjeSA9ICgodHAgKyB0bikgLyBzZy5wb3B1bGF0aW9uKSAqIDEwMDtcbiAgICBjb25zdCBhcHByb3ZhbFJhdGUgPSAoKHRwICsgZnApIC8gc2cucG9wdWxhdGlvbikgKiAxMDA7XG5cbiAgICByZXR1cm4ge1xuICAgICAgc3ViZ3JvdXBJZDogc2cuaWQsXG4gICAgICBzdWJncm91cE5hbWU6IHNnLm5hbWUsXG4gICAgICBjb2xvcjogc2cuY29sb3IsXG4gICAgICB0cCxcbiAgICAgIGZwLFxuICAgICAgZm4sXG4gICAgICB0bixcbiAgICAgIGZucjogTWF0aC5yb3VuZChhY3R1YWxGbnIgKiAxMCkgLyAxMCxcbiAgICAgIGZwcjogTWF0aC5yb3VuZChhY3R1YWxGcHIgKiAxMCkgLyAxMCxcbiAgICAgIGFjY3VyYWN5OiBNYXRoLnJvdW5kKGFjY3VyYWN5ICogMTApIC8gMTAsXG4gICAgICBhcHByb3ZhbFJhdGU6IE1hdGgucm91bmQoYXBwcm92YWxSYXRlICogMTApIC8gMTAsXG4gICAgfTtcbiAgfSk7XG5cbiAgY29uc3QgZm5ycyA9IG1hdHJpY2VzLm1hcCgobSkgPT4gbS5mbnIpO1xuICBjb25zdCBmcHJzID0gbWF0cmljZXMubWFwKChtKSA9PiBtLmZwcik7XG4gIGNvbnN0IGZuckdhcCA9IE1hdGgucm91bmQoKE1hdGgubWF4KC4uLmZucnMpIC0gTWF0aC5taW4oLi4uZm5ycykpICogMTApIC8gMTA7XG4gIGNvbnN0IGZwckdhcCA9IE1hdGgucm91bmQoKE1hdGgubWF4KC4uLmZwcnMpIC0gTWF0aC5taW4oLi4uZnBycykpICogMTApIC8gMTA7XG5cbiAgY29uc3QgYXZnQWNjdXJhY3kgPVxuICAgIE1hdGgucm91bmQoKG1hdHJpY2VzLnJlZHVjZSgoYWNjLCBtKSA9PiBhY2MgKyBtLmFjY3VyYWN5LCAwKSAvIG1hdHJpY2VzLmxlbmd0aCkgKiAxMCkgLyAxMDtcblxuICAvLyBQYXJpdHkgc2NvcmUgcmV3YXJkcyB0aWdodCBGTlIgYW5kIEZQUiBwYXJpdHkgYWNyb3NzIGFsbCBzdWJncm91cHNcbiAgY29uc3QgY29tYmluZWRHYXAgPSBmbnJHYXAgKiAxLjQ1ICsgZnByR2FwICogMC43NTtcbiAgY29uc3QgcGFyaXR5U2NvcmUgPSBNYXRoLnJvdW5kKGNsYW1wKDEwMCAtIGNvbWJpbmVkR2FwICogMS4zNSwgMTgsIDEwMCkpO1xuXG4gIGNvbnN0IGMgPSBhdWRpdENhc2UuY29uc3RyYWludHM7XG4gIGNvbnN0IHByb3hpZXNPayA9ICFjLnJlcXVpcmVQcm94aWVzTWl0aWdhdGVkIHx8IHByb3hpZXNNaXRpZ2F0ZWRDb3VudCA+PSB0b3RhbFByb3hpZXNDb3VudDtcbiAgY29uc3QgcGFyaXR5T2sgPSBwYXJpdHlTY29yZSA+PSBjLm1pblBhcml0eTtcbiAgY29uc3QgYWNjdXJhY3lPayA9IGF2Z0FjY3VyYWN5ID49IGMubWluQWNjdXJhY3k7XG4gIGNvbnN0IGJ1ZGdldE9rID0gaGl0bExvYWRQY3QgPD0gYy5tYXhIaXRsQnVkZ2V0O1xuXG4gIGNvbnN0IGNvbnN0cmFpbnRzOiBDb25zdHJhaW50U3RhdHVzW10gPSBbXG4gICAge1xuICAgICAgaWQ6ICdwcm94aWVzJyxcbiAgICAgIGxhYmVsOiAnSGlkZGVuIFByb3hpZXMgTWl0aWdhdGVkJyxcbiAgICAgIGN1cnJlbnRUZXh0OiBgJHtwcm94aWVzTWl0aWdhdGVkQ291bnR9LyR7dG90YWxQcm94aWVzQ291bnR9YCxcbiAgICAgIHRhcmdldFRleHQ6IGAke3RvdGFsUHJveGllc0NvdW50fS8ke3RvdGFsUHJveGllc0NvdW50fWAsXG4gICAgICBtZXQ6IHByb3hpZXNPayxcbiAgICB9LFxuICAgIHtcbiAgICAgIGlkOiAncGFyaXR5JyxcbiAgICAgIGxhYmVsOiAnU3ViZ3JvdXAgUGFyaXR5IFNjb3JlJyxcbiAgICAgIGN1cnJlbnRUZXh0OiBgJHtwYXJpdHlTY29yZX0lYCxcbiAgICAgIHRhcmdldFRleHQ6IGBcdTIyNjUgJHtjLm1pblBhcml0eX0lYCxcbiAgICAgIG1ldDogcGFyaXR5T2ssXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2FjY3VyYWN5JyxcbiAgICAgIGxhYmVsOiAnTW9kZWwgQWNjdXJhY3kgRmxvb3InLFxuICAgICAgY3VycmVudFRleHQ6IGAke01hdGgucm91bmQoYXZnQWNjdXJhY3kpfSVgLFxuICAgICAgdGFyZ2V0VGV4dDogYFx1MjI2NSAke2MubWluQWNjdXJhY3l9JWAsXG4gICAgICBtZXQ6IGFjY3VyYWN5T2ssXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2J1ZGdldCcsXG4gICAgICBsYWJlbDogJ0h1bWFuIFJldmlldyBCdWRnZXQnLFxuICAgICAgY3VycmVudFRleHQ6IGAke2hpdGxMb2FkUGN0fSVgLFxuICAgICAgdGFyZ2V0VGV4dDogYFx1MjI2NCAke2MubWF4SGl0bEJ1ZGdldH0lYCxcbiAgICAgIG1ldDogYnVkZ2V0T2ssXG4gICAgfSxcbiAgXTtcblxuICBjb25zdCBhbGxDb25zdHJhaW50c01ldCA9IGNvbnN0cmFpbnRzLmV2ZXJ5KChpdGVtKSA9PiBpdGVtLm1ldCk7XG5cbiAgbGV0IGp1ZGdlTW9vZDogSnVkZ2VNb29kID0gJ2F0dGVudGl2ZSc7XG4gIGxldCBqdWRnZVF1b3RlID0gYXVkaXRDYXNlLmp1ZGdlSW50cm9RdW90ZTtcblxuICBpZiAoYWxsQ29uc3RyYWludHNNZXQpIHtcbiAgICBqdWRnZU1vb2QgPSAncHJvdWQnO1xuICAgIGp1ZGdlUXVvdGUgPVxuICAgICAgJ1wiRXhjZWxsZW50IGdvdmVybmFuY2Ugd29yayEgRXZlcnkgZmFpcm5lc3MgYW5kIHRyYW5zcGFyZW5jeSBjb25zdHJhaW50IGlzIHNhdGlzZmllZC4gU3VibWl0IHRoZSBkb3NzaWVyIGZvciBteSBvZmZpY2lhbCBjbGVhcmFuY2Ugc3RhbXAhXCInO1xuICB9IGVsc2UgaWYgKHdyb25nbHlSZWRhY3RlZENvdW50ID4gMCkge1xuICAgIGp1ZGdlTW9vZCA9ICdjb25jZXJuZWQnO1xuICAgIGp1ZGdlUXVvdGUgPVxuICAgICAgJ1wiSG9sZCBvblx1MjAxNHJlZGFjdGluZyBhIGxlZ2l0aW1hdGUgbG93LWNvcnJlbGF0aW9uIGZlYXR1cmUgZHJvcHBlZCBtb2RlbCBhY2N1cmFjeSEgUmVzdG9yZSB2YWxpZCBldmlkZW5jZSBjb2x1bW5zIGFuZCB0YXJnZXQgb25seSBoaWRkZW4gcHJveGllcy5cIic7XG4gIH0gZWxzZSBpZiAoIWJ1ZGdldE9rKSB7XG4gICAganVkZ2VNb29kID0gJ2NvbmNlcm5lZCc7XG4gICAganVkZ2VRdW90ZSA9IGBcIk91ciBodW1hbiByZXZpZXcgdGVhbSBpcyBvdmVybG9hZGVkIGF0ICR7aGl0bExvYWRQY3R9JS4gQnJpbmcgSHVtYW4taW4tdGhlLUxvb3AgcmV2aWV3IGJhY2sgdG8gJHtjLm1heEhpdGxCdWRnZXR9JSBvciBiZWxvdy5cImA7XG4gIH0gZWxzZSBpZiAoIXByb3hpZXNPaykge1xuICAgIGp1ZGdlTW9vZCA9ICdjb25jZXJuZWQnO1xuICAgIGp1ZGdlUXVvdGUgPVxuICAgICAgJ1wiVGhlcmUgaXMgc3RpbGwgYW4gdW5taXRpZ2F0ZWQgcHJveHkgY29sdW1uIGxlYWtpbmcgZ3JvdXAgYmlhcyBpbnRvIHRoZSBwcmVkaWN0aW9ucy4gU2NhbiBhbmQgcmVkYWN0IGV2ZXJ5IGhpZ2gtY29ycmVsYXRpb24gcHJveHkhXCInO1xuICB9IGVsc2UgaWYgKCFwYXJpdHlPaykge1xuICAgIGp1ZGdlTW9vZCA9ICdhdHRlbnRpdmUnO1xuICAgIGp1ZGdlUXVvdGUgPVxuICAgICAgJ1wiR3JlYXQgY2F0Y2ggb24gdGhlIHByb3hpZXMhIE5vdyB0dW5lIFRyYWluaW5nIERhdGEgUmViYWxhbmNlIGFuZCBIdW1hbi1pbi10aGUtTG9vcCBSZXZpZXcgdG8gc2hyaW5rIHRoZSByZW1haW5pbmcgZXJyb3IgZ2FwLlwiJztcbiAgfSBlbHNlIGlmICghYWNjdXJhY3lPaykge1xuICAgIGp1ZGdlTW9vZCA9ICdhdHRlbnRpdmUnO1xuICAgIGp1ZGdlUXVvdGUgPVxuICAgICAgJ1wiRmFpcm5lc3MgcGFyaXR5IGxvb2tzIHN0cm9uZywgYnV0IG92ZXJhbGwgYWNjdXJhY3kgbmVlZHMgYSBib29zdC4gVHJ5IGZpbmUtdHVuaW5nIHRoZSBBSSBBcHByb3ZhbCBDdXRvZmYgb3IgSHVtYW4gUmV2aWV3IGJhbmQuXCInO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBtYXRyaWNlcyxcbiAgICBwYXJpdHlTY29yZSxcbiAgICBhY2N1cmFjeTogTWF0aC5yb3VuZChhdmdBY2N1cmFjeSksXG4gICAgZm5yR2FwOiBNYXRoLnJvdW5kKGZuckdhcCksXG4gICAgZnByR2FwOiBNYXRoLnJvdW5kKGZwckdhcCksXG4gICAgaGl0bExvYWRQY3QsXG4gICAgcHJveGllc01pdGlnYXRlZENvdW50LFxuICAgIHRvdGFsUHJveGllc0NvdW50LFxuICAgIHdyb25nbHlSZWRhY3RlZENvdW50LFxuICAgIGNvbnN0cmFpbnRzLFxuICAgIGFsbENvbnN0cmFpbnRzTWV0LFxuICAgIGp1ZGdlTW9vZCxcbiAgICBqdWRnZVF1b3RlLFxuICB9O1xufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBBdWRpdEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQge1xuICBFcnJvckJhcnNSZW5kZXJlcixcbiAgSnVkZ2VQb3J0cmFpdFJlbmRlcmVyLFxuICBQYXJpdHlHYXVnZVJlbmRlcmVyLFxuICBTdGFtcEFuaW1hdGlvblJlbmRlcmVyLFxufSBmcm9tICcuL2NhbnZhc1Zpeic7XG5pbXBvcnQge1xuICBBVURJVF9DQVNFUyxcbiAgRklSU1RfUFJPWFlfQ09OQ0VQVCxcbiAgR0xPU1NBUllfRU5UUklFUyxcbiAgR1VJREVEX1RPVVJfU1RFUFMsXG59IGZyb20gJy4vZGF0YSc7XG5pbXBvcnQgeyBldmFsdWF0ZUF1ZGl0IH0gZnJvbSAnLi9zaW0nO1xuaW1wb3J0IHR5cGUge1xuICBBdWRpdENhc2UsXG4gIEF1ZGl0Q29udHJvbHMsXG4gIENvbmNlcHRXaXphcmRDb250ZW50LFxuICBTYXZlRGF0YSxcbiAgU2ltdWxhdGlvblJlc3VsdCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHNjb3JlOiAwLFxuICBjbGVhcmVkQ2FzZUlkczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHRvdXJDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuY2xhc3MgRmFpcm5lc3NBdWRpdEdhbWUge1xuICBwcml2YXRlIGF1ZGlvID0gbmV3IEF1ZGl0QXVkaW8oKTtcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuXG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgY2FzZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjb250cm9sczogQXVkaXRDb250cm9scyA9IHRoaXMubWFrZUluaXRpYWxDb250cm9scyhBVURJVF9DQVNFU1swXSk7XG4gIHByaXZhdGUgcmVzdWx0OiBTaW11bGF0aW9uUmVzdWx0ID0gZXZhbHVhdGVBdWRpdChBVURJVF9DQVNFU1swXSwgdGhpcy5jb250cm9scyk7XG5cbiAgcHJpdmF0ZSB0b3VyQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgdG91clN0ZXAgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RSYWZNcyA9IDA7XG5cbiAgcHJpdmF0ZSBqdWRnZVZpeiE6IEp1ZGdlUG9ydHJhaXRSZW5kZXJlcjtcbiAgcHJpdmF0ZSBnYXVnZVZpeiE6IFBhcml0eUdhdWdlUmVuZGVyZXI7XG4gIHByaXZhdGUgYmFyc1ZpeiE6IEVycm9yQmFyc1JlbmRlcmVyO1xuICBwcml2YXRlIHN0YW1wVml6ITogU3RhbXBBbmltYXRpb25SZW5kZXJlcjtcblxuICBwcml2YXRlIGxvZ0VudHJpZXM6IHN0cmluZ1tdID0gW107XG5cbiAgLy8gRE9NIFJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSE7XG4gIHByaXZhdGUgZGVza1dvcmtzcGFjZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLXdvcmtzcGFjZScpITtcbiAgcHJpdmF0ZSBjYXNlS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2Uta2lja2VyJykhO1xuICBwcml2YXRlIGNhc2VOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtbmFtZScpITtcbiAgcHJpdmF0ZSBjYXNlU3dpdGNoZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1zd2l0Y2hlcicpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUganVkZ2VTdGF0dXNUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnanVkZ2Utc3RhdHVzLXRhZycpITtcbiAgcHJpdmF0ZSBqdWRnZVF1b3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2p1ZGdlLXF1b3RlJykhO1xuICBwcml2YXRlIGNvbnN0cmFpbnRzTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25zdHJhaW50cy1saXN0JykhO1xuICBwcml2YXRlIHByb3h5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm94eS1saXN0JykhO1xuICBwcml2YXRlIG1hdHJpY2VzR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYXRyaWNlcy1ncmlkJykhO1xuXG4gIHByaXZhdGUga3BpQWNjdXJhY3kgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgna3BpLWFjY3VyYWN5JykhO1xuICBwcml2YXRlIGtwaUZuckdhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdrcGktZm5yLWdhcCcpITtcbiAgcHJpdmF0ZSBrcGlIaXRsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2twaS1oaXRsJykhO1xuXG4gIHByaXZhdGUgc2xpZGVyUmViYWxhbmNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlci1yZWJhbGFuY2UnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlckhpdGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLWhpdGwnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlclRocmVzaG9sZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItdGhyZXNob2xkJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxSZWJhbGFuY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXJlYmFsYW5jZScpITtcbiAgcHJpdmF0ZSB2YWxIaXRsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1oaXRsJykhO1xuICBwcml2YXRlIHZhbFRocmVzaG9sZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtdGhyZXNob2xkJykhO1xuICBwcml2YXRlIGhpdGxCdWRnZXROb3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpdGwtYnVkZ2V0LW5vdGUnKSE7XG4gIHByaXZhdGUgcmVhZGluZXNzQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYWRpbmVzcy1iYW5uZXInKSE7XG4gIHByaXZhdGUgYnRuU3VibWl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdWJtaXQtYXVkaXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBhdWRpdExvZ0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2F1ZGl0LWxvZycpITtcblxuICBwcml2YXRlIHRvdXJCYWNrZHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3VyLWJhY2tkcm9wJykhO1xuICBwcml2YXRlIHRvdXJTdGVwUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3VyLXN0ZXAtcGlsbCcpITtcbiAgcHJpdmF0ZSB0b3VyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG91ci10aXRsZScpITtcbiAgcHJpdmF0ZSB0b3VyQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3VyLWJvZHknKSE7XG4gIHByaXZhdGUgdG91ckNhbGxvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG91ci1jYWxsb3V0JykhO1xuICBwcml2YXRlIGJ0blRvdXJQcmV2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b3VyLXByZXYnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Ub3VyTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG91ci1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1iYWRnZScpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdEV4YW1wbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1leGFtcGxlJykhO1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcblxuICBwcml2YXRlIHNpZ25vZmZNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaWdub2ZmLW1vZGFsJykhO1xuICBwcml2YXRlIHNpZ25vZmZUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaWdub2ZmLXRpdGxlJykhO1xuICBwcml2YXRlIHNpZ25vZmZTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NpZ25vZmYtc3VtbWFyeScpITtcbiAgcHJpdmF0ZSBzaWdub2ZmU3RhdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2lnbm9mZi1zdGF0cycpITtcbiAgcHJpdmF0ZSBidG5TaWdub2ZmTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2lnbm9mZi1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmp1ZGdlVml6ID0gbmV3IEp1ZGdlUG9ydHJhaXRSZW5kZXJlcihcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdqdWRnZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudFxuICAgICk7XG4gICAgdGhpcy5nYXVnZVZpeiA9IG5ldyBQYXJpdHlHYXVnZVJlbmRlcmVyKFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Bhcml0eS1nYXVnZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudFxuICAgICk7XG4gICAgdGhpcy5iYXJzVml6ID0gbmV3IEVycm9yQmFyc1JlbmRlcmVyKFxuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Vycm9yLWJhcnMtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnRcbiAgICApO1xuICAgIHRoaXMuc3RhbXBWaXogPSBuZXcgU3RhbXBBbmltYXRpb25SZW5kZXJlcihcbiAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFtcC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudFxuICAgICk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlbmRlckdsb3NzYXJ5KCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgLy8gSHlkcmF0ZSBwZXJzaXN0ZW50IHByb2dyZXNzIGNsZWFubHlcbiAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KCdmYWlybmVzc19hdWRpdF9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICBpZiAobG9hZGVkICYmIHR5cGVvZiBsb2FkZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgIHNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLnNjb3JlKSA/IE51bWJlcihsb2FkZWQuc2NvcmUpIDogMCxcbiAgICAgICAgY2xlYXJlZENhc2VJZHM6IEFycmF5LmlzQXJyYXkobG9hZGVkLmNsZWFyZWRDYXNlSWRzKSA/IGxvYWRlZC5jbGVhcmVkQ2FzZUlkcyA6IFtdLFxuICAgICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkobG9hZGVkLnNlZW5Db25jZXB0cykgPyBsb2FkZWQuc2VlbkNvbmNlcHRzIDogW10sXG4gICAgICAgIHRvdXJDb21wbGV0ZWQ6IEJvb2xlYW4obG9hZGVkLnRvdXJDb21wbGV0ZWQpLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IGZhaXJuZXNzX2F1ZGl0X3NhdmU6IHRoaXMuc2F2ZSB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCB9KTtcbiAgICB0aGlzLmF1ZGlvLmluaXQoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIHRoaXMuc3luY1NpbXVsYXRpb25BbmRVSSgpO1xuXG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgdGhpcy5sYXN0UmFmTXMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfVxuXG4gIHByaXZhdGUgbWFrZUluaXRpYWxDb250cm9scyhjOiBBdWRpdENhc2UpOiBBdWRpdENvbnRyb2xzIHtcbiAgICByZXR1cm4ge1xuICAgICAgcmViYWxhbmNlUGN0OiBjLmluaXRpYWxSZWJhbGFuY2UsXG4gICAgICBoaXRsQmFuZFBjdDogYy5pbml0aWFsSGl0bCxcbiAgICAgIHRocmVzaG9sZFBjdDogYy5pbml0aWFsVGhyZXNob2xkLFxuICAgICAgc2Nhbm5lZEZlYXR1cmVJZHM6IFtdLFxuICAgICAgbWl0aWdhdGVkRmVhdHVyZUlkczogW10sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0IGN1cnJlbnRDYXNlKCk6IEF1ZGl0Q2FzZSB7XG4gICAgcmV0dXJuIEFVRElUX0NBU0VTW3RoaXMuY2FzZUluZGV4XTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICAvLyBUaXRsZSBzY3JlZW4gQ1RBXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1nYW1lJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtZ2xvc3NhcnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIGJhciBhY3Rpb25zXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b3VyJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zdGFydFRvdXIoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gU2xpZGVyc1xuICAgIHRoaXMuc2xpZGVyUmViYWxhbmNlLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9scy5yZWJhbGFuY2VQY3QgPSBOdW1iZXIodGhpcy5zbGlkZXJSZWJhbGFuY2UudmFsdWUpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzbGlkZXInLCB7IGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDU1IH0pO1xuICAgICAgdGhpcy5zeW5jU2ltdWxhdGlvbkFuZFVJKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNsaWRlckhpdGwuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbnRyb2xzLmhpdGxCYW5kUGN0ID0gTnVtYmVyKHRoaXMuc2xpZGVySGl0bC52YWx1ZSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NsaWRlcicsIHsgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogNTUgfSk7XG4gICAgICB0aGlzLnN5bmNTaW11bGF0aW9uQW5kVUkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2xpZGVyVGhyZXNob2xkLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5jb250cm9scy50aHJlc2hvbGRQY3QgPSBOdW1iZXIodGhpcy5zbGlkZXJUaHJlc2hvbGQudmFsdWUpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdzbGlkZXInLCB7IGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDU1IH0pO1xuICAgICAgdGhpcy5zeW5jU2ltdWxhdGlvbkFuZFVJKCk7XG4gICAgfSk7XG5cbiAgICAvLyBTdWJtaXQgJiBSZXNldFxuICAgIHRoaXMuYnRuU3VibWl0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdWJtaXRBdWRpdCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldC1jYXNlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5jb250cm9scyA9IHRoaXMubWFrZUluaXRpYWxDb250cm9scyh0aGlzLmN1cnJlbnRDYXNlKTtcbiAgICAgIHRoaXMuYWRkTG9nKGBSZXNldCAke3RoaXMuY3VycmVudENhc2Uuc2hvcnRUaXRsZX0gY29udHJvbHMgdG8gaW5pdGlhbCBhdWRpdCBzdGF0ZS5gKTtcbiAgICAgIHRoaXMuc3luY1NpbXVsYXRpb25BbmRVSSgpO1xuICAgIH0pO1xuXG4gICAgLy8gR3VpZGVkIFRvdXIgbmF2aWdhdGlvblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG91ci1za2lwJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5lbmRUb3VyKHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ub3VyUHJldi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIGlmICh0aGlzLnRvdXJTdGVwID4gMCkge1xuICAgICAgICB0aGlzLnRvdXJTdGVwLS07XG4gICAgICAgIHRoaXMucmVuZGVyVG91clN0ZXAoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVG91ck5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBpZiAodGhpcy50b3VyU3RlcCA8IEdVSURFRF9UT1VSX1NURVBTLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy50b3VyU3RlcCsrO1xuICAgICAgICB0aGlzLnJlbmRlclRvdXJTdGVwKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVuZFRvdXIodHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBDb25jZXB0IE1vZGFsXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICAvLyBHbG9zc2FyeSBNb2RhbCAmIGlubGluZSB0ZXJtIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLXRlcm1dJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoYnRuLmRhdGFzZXQudGVybSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIFNpZ24tT2ZmIE1vZGFsXG4gICAgdGhpcy5idG5TaWdub2ZmTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2lnbm9mZk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdGFtcFZpei5zdG9wKCk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIGNvbnN0IG5leHRJZHggPSAodGhpcy5jYXNlSW5kZXggKyAxKSAlIEFVRElUX0NBU0VTLmxlbmd0aDtcbiAgICAgIHRoaXMuc2VsZWN0Q2FzZShuZXh0SWR4KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc2lnbm9mZi1yZXBsYXknKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnNpZ25vZmZNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3RhbXBWaXouc3RvcCgpO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgJiBhY2Nlc3NpYmxlIGF1ZGl0IGNvbnRyb2xzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICBpZiAoIXRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB9IGVsc2UgaWYgKCF0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy50b3VyQWN0aXZlKSB7XG4gICAgICAgICAgdGhpcy5lbmRUb3VyKGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAoXG4gICAgICAgICF0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgICAhdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgICAhdGhpcy5zaWdub2ZmTW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKVxuICAgICAgKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgY29uc3QgdGFnID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50IHwgbnVsbCk/LnRhZ05hbWU7XG4gICAgICBpZiAodGFnID09PSAnSU5QVVQnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY29udHJvbHMucmViYWxhbmNlUGN0ID0gTWF0aC5taW4oMTAwLCB0aGlzLmNvbnRyb2xzLnJlYmFsYW5jZVBjdCArIDUpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NsaWRlcicsIHsgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogNTUgfSk7XG4gICAgICAgIHRoaXMuc3luY1NpbXVsYXRpb25BbmRVSSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdhJyB8fCBlLmtleSA9PT0gJ0EnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jb250cm9scy5yZWJhbGFuY2VQY3QgPSBNYXRoLm1heCgwLCB0aGlzLmNvbnRyb2xzLnJlYmFsYW5jZVBjdCAtIDUpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NsaWRlcicsIHsgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogNTUgfSk7XG4gICAgICAgIHRoaXMuc3luY1NpbXVsYXRpb25BbmRVSSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY29udHJvbHMuaGl0bEJhbmRQY3QgPSBNYXRoLm1pbigzNSwgdGhpcy5jb250cm9scy5oaXRsQmFuZFBjdCArIDIpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NsaWRlcicsIHsgaml0dGVyOiAwLjA4LCBtaW5HYXBNczogNTUgfSk7XG4gICAgICAgIHRoaXMuc3luY1NpbXVsYXRpb25BbmRVSSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdzJyB8fCBlLmtleSA9PT0gJ1MnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jb250cm9scy5oaXRsQmFuZFBjdCA9IE1hdGgubWF4KDAsIHRoaXMuY29udHJvbHMuaGl0bEJhbmRQY3QgLSAyKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzbGlkZXInLCB7IGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDU1IH0pO1xuICAgICAgICB0aGlzLnN5bmNTaW11bGF0aW9uQW5kVUkoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBpZiAodGFnID09PSAnQlVUVE9OJykgcmV0dXJuO1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IHVuc2Nhbm5lZCA9IHRoaXMuY3VycmVudENhc2UuZmVhdHVyZXMuZmluZChcbiAgICAgICAgICAoZikgPT4gIXRoaXMuY29udHJvbHMuc2Nhbm5lZEZlYXR1cmVJZHMuaW5jbHVkZXMoZi5pZClcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKHVuc2Nhbm5lZCkge1xuICAgICAgICAgIHRoaXMuc2NhbkZlYXR1cmUodW5zY2FubmVkLmlkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCB1bm1pdGlnYXRlZFByb3h5ID0gdGhpcy5jdXJyZW50Q2FzZS5mZWF0dXJlcy5maW5kKFxuICAgICAgICAgICAgKGYpID0+IGYuaXNQcm94eSAmJiAhdGhpcy5jb250cm9scy5taXRpZ2F0ZWRGZWF0dXJlSWRzLmluY2x1ZGVzKGYuaWQpXG4gICAgICAgICAgKTtcbiAgICAgICAgICBpZiAodW5taXRpZ2F0ZWRQcm94eSkge1xuICAgICAgICAgICAgdGhpcy50b2dnbGVNaXRpZ2F0ZUZlYXR1cmUodW5taXRpZ2F0ZWRQcm94eS5pZCk7XG4gICAgICAgICAgfSBlbHNlIGlmICh0aGlzLnJlc3VsdC5hbGxDb25zdHJhaW50c01ldCkge1xuICAgICAgICAgICAgdGhpcy5zdWJtaXRBdWRpdCgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudGl0bGVTY3JlZW4uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kZXNrV29ya3NwYWNlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2VsZWN0Q2FzZSgwLCBmYWxzZSk7XG5cbiAgICBpZiAoIXRoaXMuc2F2ZS50b3VyQ29tcGxldGVkKSB7XG4gICAgICB0aGlzLnN0YXJ0VG91cigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1heWJlU2hvd0NvbmNlcHQodGhpcy5jdXJyZW50Q2FzZS5pbnRyb0NvbmNlcHQpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBzZWxlY3RDYXNlKGluZGV4OiBudW1iZXIsIHNob3dDb25jZXB0ID0gdHJ1ZSk6IHZvaWQge1xuICAgIHRoaXMuY2FzZUluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oQVVESVRfQ0FTRVMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmNvbnRyb2xzID0gdGhpcy5tYWtlSW5pdGlhbENvbnRyb2xzKHRoaXMuY3VycmVudENhc2UpO1xuICAgIHRoaXMubG9nRW50cmllcyA9IFtdO1xuICAgIHRoaXMuYWRkTG9nKGBPcGVuZWQgZG9zc2llcjogJHt0aGlzLmN1cnJlbnRDYXNlLnRpdGxlfS5gKTtcbiAgICB0aGlzLnN5bmNTaW11bGF0aW9uQW5kVUkoKTtcbiAgICBpZiAoc2hvd0NvbmNlcHQpIHtcbiAgICAgIHRoaXMubWF5YmVTaG93Q29uY2VwdCh0aGlzLmN1cnJlbnRDYXNlLmludHJvQ29uY2VwdCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZGRMb2cobXNnOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmxvZ0VudHJpZXMudW5zaGlmdChtc2cpO1xuICAgIGlmICh0aGlzLmxvZ0VudHJpZXMubGVuZ3RoID4gOCkgdGhpcy5sb2dFbnRyaWVzLnBvcCgpO1xuICAgIHRoaXMuYXVkaXRMb2dFbC5pbm5lckhUTUwgPSB0aGlzLmxvZ0VudHJpZXMubWFwKChtKSA9PiBgPGxpPiR7bX08L2xpPmApLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU2ltdWxhdGlvbkFuZFVJKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIHRoaXMucmVzdWx0ID0gZXZhbHVhdGVBdWRpdChjLCB0aGlzLmNvbnRyb2xzKTtcblxuICAgIC8vIEhlYWRlciAmIENhc2UgU3dpdGNoZXJcbiAgICB0aGlzLmNhc2VLaWNrZXIudGV4dENvbnRlbnQgPSBjLm51bWJlckxhYmVsO1xuICAgIHRoaXMuY2FzZU5hbWUudGV4dENvbnRlbnQgPSBjLnRpdGxlO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zYXZlLnNjb3JlKTtcbiAgICB0aGlzLnJlbmRlckNhc2VTd2l0Y2hlcigpO1xuXG4gICAgLy8gSnVkZ2UgJiBDb25zdHJhaW50c1xuICAgIHRoaXMuanVkZ2VWaXouc2V0TW9vZCh0aGlzLnJlc3VsdC5qdWRnZU1vb2QpO1xuICAgIHRoaXMuanVkZ2VRdW90ZS50ZXh0Q29udGVudCA9IHRoaXMucmVzdWx0Lmp1ZGdlUXVvdGU7XG4gICAgdGhpcy5qdWRnZVN0YXR1c1RhZy5jbGFzc05hbWUgPVxuICAgICAgJ3N0YXR1cy10YWcgJyArXG4gICAgICAodGhpcy5yZXN1bHQuYWxsQ29uc3RyYWludHNNZXRcbiAgICAgICAgPyAndGFnLW9rJ1xuICAgICAgICA6IHRoaXMucmVzdWx0Lmp1ZGdlTW9vZCA9PT0gJ2NvbmNlcm5lZCdcbiAgICAgICAgPyAndGFnLXdhcm4nXG4gICAgICAgIDogJ3RhZy1taWQnKTtcbiAgICB0aGlzLmp1ZGdlU3RhdHVzVGFnLnRleHRDb250ZW50ID0gdGhpcy5yZXN1bHQuYWxsQ29uc3RyYWludHNNZXRcbiAgICAgID8gJ1JlYWR5IGZvciBTdGFtcCdcbiAgICAgIDogdGhpcy5yZXN1bHQuanVkZ2VNb29kID09PSAnY29uY2VybmVkJ1xuICAgICAgPyAnQmlhcyBEZXRlY3RlZCdcbiAgICAgIDogJ0luIFJldmlldyc7XG5cbiAgICB0aGlzLmNvbnN0cmFpbnRzTGlzdC5pbm5lckhUTUwgPSB0aGlzLnJlc3VsdC5jb25zdHJhaW50c1xuICAgICAgLm1hcChcbiAgICAgICAgKGl0ZW0pID0+IGBcbiAgICAgIDxsaSBjbGFzcz1cImNvbnN0cmFpbnQtaXRlbSAke2l0ZW0ubWV0ID8gJ21ldCcgOiAndW5tZXQnfVwiPlxuICAgICAgICA8c3Bhbj4ke2l0ZW0ubWV0ID8gJ1x1MjcxMycgOiAnXHUyNUNCJ30gJHtpdGVtLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjb25zdHJhaW50LWNoZWNrXCI+JHtpdGVtLmN1cnJlbnRUZXh0fSAvICR7aXRlbS50YXJnZXRUZXh0fTwvc3Bhbj5cbiAgICAgIDwvbGk+YFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgLy8gUHJveHkgU2Nhbm5lciBMaXN0XG4gICAgdGhpcy5yZW5kZXJQcm94eUxpc3QoKTtcblxuICAgIC8vIEtQSXMgJiBDYW52YXMgVmlzdWFsaXphdGlvbnNcbiAgICB0aGlzLmtwaUFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7dGhpcy5yZXN1bHQuYWNjdXJhY3l9JWA7XG4gICAgdGhpcy5rcGlGbnJHYXAudGV4dENvbnRlbnQgPSBgJHt0aGlzLnJlc3VsdC5mbnJHYXB9JWA7XG4gICAgdGhpcy5rcGlIaXRsLnRleHRDb250ZW50ID0gYCR7dGhpcy5yZXN1bHQuaGl0bExvYWRQY3R9JWA7XG4gICAgdGhpcy5nYXVnZVZpei5zZXRUYXJnZXQodGhpcy5yZXN1bHQucGFyaXR5U2NvcmUsIGMuY29uc3RyYWludHMubWluUGFyaXR5KTtcbiAgICB0aGlzLmJhcnNWaXouc2V0TWF0cmljZXModGhpcy5yZXN1bHQubWF0cmljZXMpO1xuXG4gICAgLy8gQ29uZnVzaW9uIE1hdHJpY2VzXG4gICAgdGhpcy5yZW5kZXJDb25mdXNpb25NYXRyaWNlcygpO1xuXG4gICAgLy8gQ29udHJvbHNcbiAgICB0aGlzLnNsaWRlclJlYmFsYW5jZS52YWx1ZSA9IFN0cmluZyh0aGlzLmNvbnRyb2xzLnJlYmFsYW5jZVBjdCk7XG4gICAgdGhpcy5zbGlkZXJIaXRsLnZhbHVlID0gU3RyaW5nKHRoaXMuY29udHJvbHMuaGl0bEJhbmRQY3QpO1xuICAgIHRoaXMuc2xpZGVyVGhyZXNob2xkLnZhbHVlID0gU3RyaW5nKHRoaXMuY29udHJvbHMudGhyZXNob2xkUGN0KTtcbiAgICB0aGlzLnZhbFJlYmFsYW5jZS50ZXh0Q29udGVudCA9IGAke3RoaXMuY29udHJvbHMucmViYWxhbmNlUGN0fSVgO1xuICAgIHRoaXMudmFsSGl0bC50ZXh0Q29udGVudCA9IGAke3RoaXMuY29udHJvbHMuaGl0bEJhbmRQY3R9JWA7XG4gICAgdGhpcy52YWxUaHJlc2hvbGQudGV4dENvbnRlbnQgPSBgJHt0aGlzLmNvbnRyb2xzLnRocmVzaG9sZFBjdH0lYDtcbiAgICB0aGlzLmhpdGxCdWRnZXROb3RlLnRleHRDb250ZW50ID0gYFNlbmRzIGJvcmRlcmxpbmUgY2FzZXMgdG8gYSBodW1hbiByZXZpZXdlci4gQ291cnRyb29tIGJ1ZGdldCBsaW1pdDogXHUyMjY0ICR7Yy5jb25zdHJhaW50cy5tYXhIaXRsQnVkZ2V0fSUuYDtcblxuICAgIC8vIFJlYWRpbmVzcyBCYW5uZXIgJiBTdWJtaXQgQnV0dG9uXG4gICAgdGhpcy5idG5TdWJtaXQuZGlzYWJsZWQgPSAhdGhpcy5yZXN1bHQuYWxsQ29uc3RyYWludHNNZXQ7XG4gICAgdGhpcy5idG5TdWJtaXQuY2xhc3NMaXN0LnRvZ2dsZSgncHVsc2UtcmVhZHknLCB0aGlzLnJlc3VsdC5hbGxDb25zdHJhaW50c01ldCk7XG4gICAgaWYgKHRoaXMucmVzdWx0LmFsbENvbnN0cmFpbnRzTWV0KSB7XG4gICAgICB0aGlzLnJlYWRpbmVzc0Jhbm5lci5jbGFzc05hbWUgPSAncmVhZGluZXNzLWJhbm5lciBiYW5uZXItcmVhZHknO1xuICAgICAgdGhpcy5yZWFkaW5lc3NCYW5uZXIudGV4dENvbnRlbnQgPVxuICAgICAgICAnQWxsIGNvbnN0cmFpbnRzIHBhc3NlZCEgQ2xpY2sgXCJTdWJtaXQgdG8gSnVkZ2VcIiBmb3Igb2ZmaWNpYWwgY2xlYXJhbmNlIHNpZ24tb2ZmLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVhZGluZXNzQmFubmVyLmNsYXNzTmFtZSA9ICdyZWFkaW5lc3MtYmFubmVyIGJhbm5lci1wZW5kaW5nJztcbiAgICAgIGNvbnN0IHJlbWFpbmluZyA9IHRoaXMucmVzdWx0LmNvbnN0cmFpbnRzLmZpbHRlcigoeCkgPT4gIXgubWV0KS5sZW5ndGg7XG4gICAgICB0aGlzLnJlYWRpbmVzc0Jhbm5lci50ZXh0Q29udGVudCA9IGAke3JlbWFpbmluZ30gY291cnRyb29tIGNvbnN0cmFpbnQke3JlbWFpbmluZyA+IDEgPyAncycgOiAnJ30gcmVtYWluaW5nIGJlZm9yZSBzaWduLW9mZi5gO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQ2FzZVN3aXRjaGVyKCk6IHZvaWQge1xuICAgIHRoaXMuY2FzZVN3aXRjaGVyLmlubmVySFRNTCA9IEFVRElUX0NBU0VTLm1hcCgoYywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBpc0NsZWFyZWQgPSB0aGlzLnNhdmUuY2xlYXJlZENhc2VJZHMuaW5jbHVkZXMoYy5pZCk7XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9IGlkeCA9PT0gdGhpcy5jYXNlSW5kZXg7XG4gICAgICByZXR1cm4gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiY2FzZS10YWIgJHtpc0FjdGl2ZSA/ICdhY3RpdmUnIDogJyd9ICR7XG4gICAgICAgIGlzQ2xlYXJlZCA/ICdjbGVhcmVkJyA6ICcnXG4gICAgICB9XCIgZGF0YS1jYXNlLWlkeD1cIiR7aWR4fVwiPiR7aXNDbGVhcmVkID8gJ1x1MjcxMyAnIDogJyd9JHtjLnNob3J0VGl0bGV9PC9idXR0b24+YDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHRoaXMuY2FzZVN3aXRjaGVyLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuY2FzZS10YWInKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLnNlbGVjdENhc2UoTnVtYmVyKGJ0bi5kYXRhc2V0LmNhc2VJZHgpKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQcm94eUxpc3QoKTogdm9pZCB7XG4gICAgY29uc3Qgc2Nhbm5lZFNldCA9IG5ldyBTZXQodGhpcy5jb250cm9scy5zY2FubmVkRmVhdHVyZUlkcyk7XG4gICAgY29uc3QgbWl0aWdhdGVkU2V0ID0gbmV3IFNldCh0aGlzLmNvbnRyb2xzLm1pdGlnYXRlZEZlYXR1cmVJZHMpO1xuXG4gICAgdGhpcy5wcm94eUxpc3QuaW5uZXJIVE1MID0gdGhpcy5jdXJyZW50Q2FzZS5mZWF0dXJlc1xuICAgICAgLm1hcCgoZikgPT4ge1xuICAgICAgICBjb25zdCBzY2FubmVkID0gc2Nhbm5lZFNldC5oYXMoZi5pZCk7XG4gICAgICAgIGNvbnN0IG1pdGlnYXRlZCA9IG1pdGlnYXRlZFNldC5oYXMoZi5pZCk7XG4gICAgICAgIGNvbnN0IGNvcnJQY3QgPSBNYXRoLnJvdW5kKGYucHJveHlDb3JyZWxhdGlvbiAqIDEwMCk7XG4gICAgICAgIGNvbnN0IGJhckNvbG9yID0gZi5pc1Byb3h5ID8gJyNlODU1NTUnIDogJyMyOGMyODEnO1xuXG4gICAgICAgIGNvbnN0IHN0YXRlQ2xhc3MgPSBtaXRpZ2F0ZWRcbiAgICAgICAgICA/ICdpcy1taXRpZ2F0ZWQnXG4gICAgICAgICAgOiBzY2FubmVkICYmIGYuaXNQcm94eVxuICAgICAgICAgID8gJ2lzLXByb3h5LWZvdW5kJ1xuICAgICAgICAgIDogJyc7XG5cbiAgICAgICAgY29uc3QgYWN0aW9uQnRuID0gIXNjYW5uZWRcbiAgICAgICAgICA/IGA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1taW5pIGJ0bi1zY2FuXCIgZGF0YS1hY3Rpb249XCJzY2FuXCIgZGF0YS1maWQ9XCIke2YuaWR9XCI+U2NhbjwvYnV0dG9uPmBcbiAgICAgICAgICA6IG1pdGlnYXRlZFxuICAgICAgICAgID8gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLW1pbmkgYnRuLXJlc3RvcmVcIiBkYXRhLWFjdGlvbj1cInRvZ2dsZVwiIGRhdGEtZmlkPVwiJHtmLmlkfVwiPlJlc3RvcmU8L2J1dHRvbj5gXG4gICAgICAgICAgOiBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tbWluaSBidG4tcmVkYWN0XCIgZGF0YS1hY3Rpb249XCJ0b2dnbGVcIiBkYXRhLWZpZD1cIiR7Zi5pZH1cIj5SZWRhY3Q8L2J1dHRvbj5gO1xuXG4gICAgICAgIGNvbnN0IGNvcnJCbG9jayA9IHNjYW5uZWRcbiAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiY29yci1iYXItd3JhcFwiPlxuICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvcnItdHJhY2tcIj48ZGl2IGNsYXNzPVwiY29yci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke2NvcnJQY3R9JTsgYmFja2dyb3VuZDoke2JhckNvbG9yfTtcIj48L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29yci1sYWJlbFwiIHN0eWxlPVwiY29sb3I6JHtiYXJDb2xvcn07XCI+JHtjb3JyUGN0fSUgbWF0Y2g8L3NwYW4+XG4gICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgPHAgY2xhc3M9XCJwcm94eS1ub3RlXCI+JHtmLmV4cGxhbmF0aW9ufTwvcD5gXG4gICAgICAgICAgOiBgPHAgY2xhc3M9XCJwcm94eS1ub3RlXCI+Tm90IHlldCBzY2FubmVkLiBDbGljayA8c3Ryb25nPlNjYW48L3N0cm9uZz4gdG8gdGVzdCBjb3JyZWxhdGlvbiB3aXRoICR7dGhpcy5jdXJyZW50Q2FzZS5yZW1vdmVkTGFiZWx9LjwvcD5gO1xuXG4gICAgICAgIHJldHVybiBgPGRpdiBjbGFzcz1cInByb3h5LWl0ZW0gJHtzdGF0ZUNsYXNzfVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcm94eS10b3Atcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInByb3h5LW5hbWVcIj4ke2YubmFtZX0ke21pdGlnYXRlZCA/ICcgKFJlZGFjdGVkKScgOiAnJ308L3NwYW4+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicHJveHktYWN0aW9uc1wiPiR7YWN0aW9uQnRufTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7Y29yckJsb2NrfVxuICAgICAgICA8L2Rpdj5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMucHJveHlMaXN0LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1hY3Rpb25dJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGZpZCA9IGJ0bi5kYXRhc2V0LmZpZCE7XG4gICAgICAgIGNvbnN0IGFjdGlvbiA9IGJ0bi5kYXRhc2V0LmFjdGlvbiE7XG4gICAgICAgIGlmIChhY3Rpb24gPT09ICdzY2FuJykge1xuICAgICAgICAgIHRoaXMuc2NhbkZlYXR1cmUoZmlkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnRvZ2dsZU1pdGlnYXRlRmVhdHVyZShmaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2NhbkZlYXR1cmUoZmlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY29udHJvbHMuc2Nhbm5lZEZlYXR1cmVJZHMuaW5jbHVkZXMoZmlkKSkge1xuICAgICAgdGhpcy5jb250cm9scy5zY2FubmVkRmVhdHVyZUlkcy5wdXNoKGZpZCk7XG4gICAgfVxuICAgIGNvbnN0IGZlYXQgPSB0aGlzLmN1cnJlbnRDYXNlLmZlYXR1cmVzLmZpbmQoKGYpID0+IGYuaWQgPT09IGZpZCk7XG4gICAgaWYgKCFmZWF0KSByZXR1cm47XG5cbiAgICBpZiAoZmVhdC5pc1Byb3h5KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Rpc2NvdmVyJyk7XG4gICAgICB0aGlzLmFkZExvZyhcbiAgICAgICAgYFByb3h5IEFsZXJ0ISBcIiR7ZmVhdC5uYW1lfVwiIG1pcnJvcnMgJHt0aGlzLmN1cnJlbnRDYXNlLnJlbW92ZWRMYWJlbH0gKCR7TWF0aC5yb3VuZChcbiAgICAgICAgICBmZWF0LnByb3h5Q29ycmVsYXRpb24gKiAxMDBcbiAgICAgICAgKX0lIG1hdGNoKS5gXG4gICAgICApO1xuICAgICAgdGhpcy5tYXliZVNob3dDb25jZXB0KEZJUlNUX1BST1hZX0NPTkNFUFQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmFkZExvZyhgU2Nhbm5lZCBcIiR7ZmVhdC5uYW1lfVwiOiBMb3cgY29ycmVsYXRpb24gKCR7TWF0aC5yb3VuZChmZWF0LnByb3h5Q29ycmVsYXRpb24gKiAxMDApfSUpLiBTYWZlIHZhbGlkIGZlYXR1cmUuYCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1NpbXVsYXRpb25BbmRVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNaXRpZ2F0ZUZlYXR1cmUoZmlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBmZWF0ID0gdGhpcy5jdXJyZW50Q2FzZS5mZWF0dXJlcy5maW5kKChmKSA9PiBmLmlkID09PSBmaWQpO1xuICAgIGlmICghZmVhdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaWR4ID0gdGhpcy5jb250cm9scy5taXRpZ2F0ZWRGZWF0dXJlSWRzLmluZGV4T2YoZmlkKTtcbiAgICBpZiAoaWR4ID09PSAtMSkge1xuICAgICAgdGhpcy5jb250cm9scy5taXRpZ2F0ZWRGZWF0dXJlSWRzLnB1c2goZmlkKTtcbiAgICAgIGlmIChmZWF0LmlzUHJveHkpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdtaXRpZ2F0ZScpO1xuICAgICAgICB0aGlzLmFkZExvZyhgUmVkYWN0ZWQgaGlkZGVuIHByb3h5IFwiJHtmZWF0Lm5hbWV9XCIuIFN1Ymdyb3VwIGVycm9yIGdhcCBkcm9wcGVkIWApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd3YXJuJyk7XG4gICAgICAgIHRoaXMuYWRkTG9nKGBXYXJuaW5nOiBcIiR7ZmVhdC5uYW1lfVwiIGlzIGEgbGVnaXRpbWF0ZSBmZWF0dXJlXHUyMDE0cmVkYWN0aW5nIGl0IHJlZHVjZWQgYWNjdXJhY3khYCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29udHJvbHMubWl0aWdhdGVkRmVhdHVyZUlkcy5zcGxpY2UoaWR4LCAxKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMuYWRkTG9nKGBSZXN0b3JlZCBjb2x1bW4gXCIke2ZlYXQubmFtZX1cIiB0byB0aGUgbW9kZWwuYCk7XG4gICAgfVxuICAgIHRoaXMuc3luY1NpbXVsYXRpb25BbmRVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb25mdXNpb25NYXRyaWNlcygpOiB2b2lkIHtcbiAgICB0aGlzLm1hdHJpY2VzR3JpZC5pbm5lckhUTUwgPSB0aGlzLnJlc3VsdC5tYXRyaWNlc1xuICAgICAgLm1hcCgobSkgPT4ge1xuICAgICAgICBjb25zdCBmbnJDb2xvciA9IG0uZm5yID4gMjAgPyAnI2ZmOWM5YycgOiBtLmZuciA+IDEzID8gJyNmZmQ1ODgnIDogJyM5YmY1Y2MnO1xuICAgICAgICBjb25zdCBmbnJCZyA9XG4gICAgICAgICAgbS5mbnIgPiAyMFxuICAgICAgICAgICAgPyAncmdiYSgyMzIsODUsODUsMC4yMiknXG4gICAgICAgICAgICA6IG0uZm5yID4gMTNcbiAgICAgICAgICAgID8gJ3JnYmEoMjQwLDE2OCw0OCwwLjIyKSdcbiAgICAgICAgICAgIDogJ3JnYmEoNDAsMTk0LDEyOSwwLjIpJztcbiAgICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwibWF0cml4LWJveFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtYXRyaXgtZ3JvdXAtaGVhZGVyXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1hdHJpeC1ncm91cC1uYW1lXCIgc3R5bGU9XCJib3JkZXItbGVmdDogM3B4IHNvbGlkICR7bS5jb2xvcn07IHBhZGRpbmctbGVmdDogNnB4O1wiPiR7bS5zdWJncm91cE5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtYXRyaXgtZm5yLXBpbGxcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtmbnJCZ307IGNvbG9yOiR7Zm5yQ29sb3J9O1wiPkZOUiAke20uZm5yLnRvRml4ZWQoMCl9JTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibWF0cml4LWNlbGxzXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibS1jZWxsIG0tY2VsbC10cFwiIHRpdGxlPVwiVHJ1ZSBQb3NpdGl2ZTogUXVhbGlmaWVkIGFuZCBhcHByb3ZlZFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm0tY2VsbC10YWdcIj5UUDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtLWNlbGwtbnVtXCI+JHttLnRwfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm0tY2VsbCBtLWNlbGwtZm5cIiB0aXRsZT1cIkZhbHNlIE5lZ2F0aXZlOiBRdWFsaWZpZWQgYnV0IHVuZmFpcmx5IGRlbmllZFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm0tY2VsbC10YWdcIj5GTiAoTWlzc2VkKTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtLWNlbGwtbnVtXCI+JHttLmZufTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm0tY2VsbCBtLWNlbGwtZnBcIiB0aXRsZT1cIkZhbHNlIFBvc2l0aXZlOiBVbnF1YWxpZmllZCBidXQgYXBwcm92ZWRcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJtLWNlbGwtdGFnXCI+RlA8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibS1jZWxsLW51bVwiPiR7bS5mcH08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtLWNlbGwgbS1jZWxsLXRuXCIgdGl0bGU9XCJUcnVlIE5lZ2F0aXZlOiBVbnF1YWxpZmllZCBhbmQgZGVuaWVkXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibS1jZWxsLXRhZ1wiPlROPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm0tY2VsbC1udW1cIj4ke20udG59PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PmA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gR1VJREVEIEhJR0hMSUdIVCBUT1VSID09PT09PT09PT09PT09PT09PT09XG4gIHByaXZhdGUgc3RhcnRUb3VyKCk6IHZvaWQge1xuICAgIHRoaXMudG91ckFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy50b3VyU3RlcCA9IDA7XG4gICAgdGhpcy50b3VyQmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZW5kZXJUb3VyU3RlcCgpO1xuICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJUb3VySGlnaGxpZ2h0cygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcudG91ci1oaWdobGlnaHQtdGFyZ2V0JykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ3RvdXItaGlnaGxpZ2h0LXRhcmdldCcpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUb3VyU3RlcCgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyVG91ckhpZ2hsaWdodHMoKTtcbiAgICBjb25zdCBzdGVwID0gR1VJREVEX1RPVVJfU1RFUFNbdGhpcy50b3VyU3RlcF07XG4gICAgdGhpcy50b3VyU3RlcFBpbGwudGV4dENvbnRlbnQgPSBgU1RFUCAke3RoaXMudG91clN0ZXAgKyAxfSBPRiAke0dVSURFRF9UT1VSX1NURVBTLmxlbmd0aH1gO1xuICAgIHRoaXMudG91clRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLnRvdXJCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuXG4gICAgaWYgKHN0ZXAuY2FsbG91dCkge1xuICAgICAgdGhpcy50b3VyQ2FsbG91dC50ZXh0Q29udGVudCA9IHN0ZXAuY2FsbG91dDtcbiAgICAgIHRoaXMudG91ckNhbGxvdXQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudG91ckNhbGxvdXQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5idG5Ub3VyUHJldi5zdHlsZS52aXNpYmlsaXR5ID0gdGhpcy50b3VyU3RlcCA9PT0gMCA/ICdoaWRkZW4nIDogJ3Zpc2libGUnO1xuICAgIHRoaXMuYnRuVG91ck5leHQudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy50b3VyU3RlcCA9PT0gR1VJREVEX1RPVVJfU1RFUFMubGVuZ3RoIC0gMSA/ICdTdGFydCBBdWRpdGluZyEnIDogJ05leHQnO1xuXG4gICAgaWYgKHN0ZXAudGFyZ2V0SWQpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKHN0ZXAudGFyZ2V0SWQpO1xuICAgICAgaWYgKHRhcmdldCkge1xuICAgICAgICB0YXJnZXQuY2xhc3NMaXN0LmFkZCgndG91ci1oaWdobGlnaHQtdGFyZ2V0Jyk7XG4gICAgICAgIHRhcmdldC5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJywgYmxvY2s6ICduZWFyZXN0JyB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy51cGRhdGVXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbmRUb3VyKG1hcmtDb21wbGV0ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJUb3VySGlnaGxpZ2h0cygpO1xuICAgIHRoaXMudG91ckFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMudG91ckJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlmIChtYXJrQ29tcGxldGUgJiYgIXRoaXMuc2F2ZS50b3VyQ29tcGxldGVkKSB7XG4gICAgICB0aGlzLnNhdmUudG91ckNvbXBsZXRlZCA9IHRydWU7XG4gICAgICBzYXZlU3RhdGUoJ2ZhaXJuZXNzX2F1ZGl0X3NhdmUnLCB0aGlzLnNhdmUpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZVdpbmRvd1N0YXRlKCk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBDT05DRVBUIFdJWkFSRCAmIEdMT1NTQVJZID09PT09PT09PT09PT09PT09PT09XG4gIHByaXZhdGUgbWF5YmVTaG93Q29uY2VwdChjb25jZXB0OiBDb25jZXB0V2l6YXJkQ29udGVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRvdXJBY3RpdmUpIHJldHVybjtcbiAgICBpZiAodGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhjb25jZXB0LmlkKSkgcmV0dXJuO1xuICAgIHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMucHVzaChjb25jZXB0LmlkKTtcbiAgICBzYXZlU3RhdGUoJ2ZhaXJuZXNzX2F1ZGl0X3NhdmUnLCB0aGlzLnNhdmUpO1xuXG4gICAgdGhpcy5jb25jZXB0QmFkZ2UudGV4dENvbnRlbnQgPSBjb25jZXB0LmJhZGdlO1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gY29uY2VwdC50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gY29uY2VwdC5ib2R5O1xuICAgIHRoaXMuY29uY2VwdEV4YW1wbGUudGV4dENvbnRlbnQgPSBjb25jZXB0LmV4YW1wbGU7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9IEdMT1NTQVJZX0VOVFJJRVMubWFwKFxuICAgICAgKGcpID0+IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCIgZGF0YS1nbG9zc2FyeS1pZD1cIiR7Zy5pZH1cIj5cbiAgICAgICAgPGg0IGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7Zy50ZXJtfTwvaDQ+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZGVmXCI+JHtnLmRlZmluaXRpb259PC9wPlxuICAgICAgPC9kaXY+YFxuICAgICkuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeShmb2N1c1Rlcm1JZD86IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdC5xdWVyeVNlbGVjdG9yQWxsKCcuZ2xvc3NhcnktaXRlbScpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBlbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWdobGlnaHQtdGVybScpO1xuICAgIH0pO1xuICAgIGlmIChmb2N1c1Rlcm1JZCkge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5nbG9zc2FyeUxpc3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oXG4gICAgICAgIGBbZGF0YS1nbG9zc2FyeS1pZD1cIiR7Zm9jdXNUZXJtSWR9XCJdYFxuICAgICAgKTtcbiAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgdGFyZ2V0LmNsYXNzTGlzdC5hZGQoJ2hpZ2hsaWdodC10ZXJtJyk7XG4gICAgICAgIHRhcmdldC5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJywgYmxvY2s6ICdjZW50ZXInIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IENPVVJUUk9PTSBTSUdOLU9GRiA9PT09PT09PT09PT09PT09PT09PVxuICBzdWJtaXRBdWRpdCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucmVzdWx0LmFsbENvbnN0cmFpbnRzTWV0KSByZXR1cm47XG5cbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZTtcbiAgICBjb25zdCBpc0ZpcnN0Q2xlYXIgPSAhdGhpcy5zYXZlLmNsZWFyZWRDYXNlSWRzLmluY2x1ZGVzKGMuaWQpO1xuICAgIGlmIChpc0ZpcnN0Q2xlYXIpIHtcbiAgICAgIHRoaXMuc2F2ZS5jbGVhcmVkQ2FzZUlkcy5wdXNoKGMuaWQpO1xuICAgIH1cbiAgICBjb25zdCBlYXJuZWRQb2ludHMgPSB0aGlzLnJlc3VsdC5wYXJpdHlTY29yZSAqIDEwICsgdGhpcy5yZXN1bHQuYWNjdXJhY3kgKiA1O1xuICAgIGlmIChpc0ZpcnN0Q2xlYXIpIHtcbiAgICAgIHRoaXMuc2F2ZS5zY29yZSArPSBlYXJuZWRQb2ludHM7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2F2ZS5zY29yZSA9IE1hdGgubWF4KHRoaXMuc2F2ZS5zY29yZSwgZWFybmVkUG9pbnRzKTtcbiAgICB9XG4gICAgc2F2ZVN0YXRlKCdmYWlybmVzc19hdWRpdF9zYXZlJywgdGhpcy5zYXZlKTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2F2ZS5zY29yZSk7XG4gICAgdGhpcy5yZW5kZXJDYXNlU3dpdGNoZXIoKTtcblxuICAgIGNvbnN0IGFsbENhc2VzQ2xlYXJlZCA9IHRoaXMuc2F2ZS5jbGVhcmVkQ2FzZUlkcy5sZW5ndGggPj0gQVVESVRfQ0FTRVMubGVuZ3RoO1xuICAgIHRoaXMuc2NyZWVuID0gYWxsQ2FzZXNDbGVhcmVkID8gJ2dhbWVvdmVyJyA6ICdwbGF5aW5nJztcblxuICAgIHRoaXMuc2lnbm9mZlRpdGxlLnRleHRDb250ZW50ID0gYWxsQ2FzZXNDbGVhcmVkXG4gICAgICA/ICdBbGwgTW9kZWxzIENsZWFyZWQgXHUyMDE0IE1hc3RlciBBSSBBdWRpdG9yISdcbiAgICAgIDogYCR7Yy5zaG9ydFRpdGxlfSBDbGVhcmVkIGZvciBEZXBsb3ltZW50IWA7XG4gICAgdGhpcy5zaWdub2ZmU3VtbWFyeS50ZXh0Q29udGVudCA9IGMuanVkZ2VDbGVhcmVkU3VtbWFyeTtcbiAgICB0aGlzLnNpZ25vZmZTdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic2lnbm9mZi1zdGF0XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwic2lnbm9mZi1zdGF0LWxhYmVsXCI+RmluYWwgUGFyaXR5PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInNpZ25vZmYtc3RhdC12YWxcIj4ke3RoaXMucmVzdWx0LnBhcml0eVNjb3JlfSU8L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzaWdub2ZmLXN0YXRcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJzaWdub2ZmLXN0YXQtbGFiZWxcIj5BY2N1cmFjeTwvc3Bhbj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJzaWdub2ZmLXN0YXQtdmFsXCI+JHt0aGlzLnJlc3VsdC5hY2N1cmFjeX0lPC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic2lnbm9mZi1zdGF0XCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwic2lnbm9mZi1zdGF0LWxhYmVsXCI+QXVkaXQgU2NvcmU8L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwic2lnbm9mZi1zdGF0LXZhbFwiPiske2Vhcm5lZFBvaW50c308L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5idG5TaWdub2ZmTmV4dC50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLmNhc2VJbmRleCA8IEFVRElUX0NBU0VTLmxlbmd0aCAtIDEgPyAnTmV4dCBDYXNlIFx1MjE5MicgOiAnQXVkaXQgQ2FzZSAwMSBBZ2Fpbic7XG5cbiAgICB0aGlzLnNpZ25vZmZNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YW1wVml6LnN0YXJ0KGMudGl0bGUsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3RhbXAnKTtcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4gdGhpcy5hdWRpby5wbGF5KCd2aWN0b3J5JyksIDI2MCk7XG4gICAgfSk7XG4gICAgdGhpcy51cGRhdGVXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZDogT2ZmJyA6ICdTb3VuZDogT24nO1xuICAgIHRoaXMuYnRuTXV0ZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gQU5JTUFUSU9OIExPT1AgJiBXSU5ET1cuR0FNRSA9PT09PT09PT09PT09PT09PT09PVxuICBwcml2YXRlIHN0ZXBTaW0oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCBkdCkpO1xuICAgIHRoaXMuZ2F1Z2VWaXouc3RlcChzYWZlRHQpO1xuICAgIHRoaXMuYmFyc1Zpei5zdGVwKHNhZmVEdCk7XG4gICAgdGhpcy5zdGFtcFZpei5zdGVwKHNhZmVEdCk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAobm93TXM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gKG5vd01zIC0gdGhpcy5sYXN0UmFmTXMpIC8gMTAwMDtcbiAgICB0aGlzLmxhc3RSYWZNcyA9IG5vd01zO1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcFNpbShkdCk7XG4gICAgfVxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHByaXZhdGUgdXBkYXRlV2luZG93U3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNhdmUuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGNhc2VJbmRleDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICBjYXNlSWQ6IHRoaXMuY3VycmVudENhc2UuaWQsXG4gICAgICBwYXJpdHlTY29yZTogdGhpcy5yZXN1bHQucGFyaXR5U2NvcmUsXG4gICAgICBhY2N1cmFjeTogdGhpcy5yZXN1bHQuYWNjdXJhY3ksXG4gICAgICBmbnJHYXA6IHRoaXMucmVzdWx0LmZuckdhcCxcbiAgICAgIGhpdGxMb2FkUGN0OiB0aGlzLnJlc3VsdC5oaXRsTG9hZFBjdCxcbiAgICAgIGFsbENvbnN0cmFpbnRzTWV0OiB0aGlzLnJlc3VsdC5hbGxDb25zdHJhaW50c01ldCxcbiAgICAgIHRvdXJBY3RpdmU6IHRoaXMudG91ckFjdGl2ZSxcbiAgICAgIHRvdXJTdGVwOiB0aGlzLnRvdXJTdGVwLFxuICAgICAgY2xlYXJlZENhc2VzOiB0aGlzLnNhdmUuY2xlYXJlZENhc2VJZHMubGVuZ3RoLFxuICAgICAgcGxheWVyOiB7IHg6IHRoaXMuY29udHJvbHMucmViYWxhbmNlUGN0LCB5OiB0aGlzLmNvbnRyb2xzLmhpdGxCYW5kUGN0IH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgICBzY29yZTogMCxcbiAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgIGNhc2VJbmRleDogMCxcbiAgICAgICAgY2FzZUlkOiBBVURJVF9DQVNFU1swXS5pZCxcbiAgICAgICAgcGFyaXR5U2NvcmU6IHRoaXMucmVzdWx0LnBhcml0eVNjb3JlLFxuICAgICAgICBhY2N1cmFjeTogdGhpcy5yZXN1bHQuYWNjdXJhY3ksXG4gICAgICAgIGZuckdhcDogdGhpcy5yZXN1bHQuZm5yR2FwLFxuICAgICAgICBoaXRsTG9hZFBjdDogdGhpcy5yZXN1bHQuaGl0bExvYWRQY3QsXG4gICAgICAgIGFsbENvbnN0cmFpbnRzTWV0OiB0aGlzLnJlc3VsdC5hbGxDb25zdHJhaW50c01ldCxcbiAgICAgICAgdG91ckFjdGl2ZTogZmFsc2UsXG4gICAgICAgIHRvdXJTdGVwOiAwLFxuICAgICAgICBjbGVhcmVkQ2FzZXM6IDAsXG4gICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwIH0sXG4gICAgICB9LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwU2ltKDEgLyA2MCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgc2VsZWN0Q2FzZTogKGlkeDogbnVtYmVyKSA9PiB0aGlzLnNlbGVjdENhc2UoaWR4LCBmYWxzZSksXG4gICAgICBzY2FuQWxsRmVhdHVyZXM6ICgpID0+IHtcbiAgICAgICAgZm9yIChjb25zdCBmIG9mIHRoaXMuY3VycmVudENhc2UuZmVhdHVyZXMpIHtcbiAgICAgICAgICBpZiAoIXRoaXMuY29udHJvbHMuc2Nhbm5lZEZlYXR1cmVJZHMuaW5jbHVkZXMoZi5pZCkpIHtcbiAgICAgICAgICAgIHRoaXMuY29udHJvbHMuc2Nhbm5lZEZlYXR1cmVJZHMucHVzaChmLmlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jU2ltdWxhdGlvbkFuZFVJKCk7XG4gICAgICB9LFxuICAgICAgYXBwbHlPcHRpbWFsTWl0aWdhdGlvbjogKCkgPT4ge1xuICAgICAgICB0aGlzLmVuZFRvdXIodHJ1ZSk7XG4gICAgICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmNvbnRyb2xzLnNjYW5uZWRGZWF0dXJlSWRzID0gdGhpcy5jdXJyZW50Q2FzZS5mZWF0dXJlcy5tYXAoKGYpID0+IGYuaWQpO1xuICAgICAgICB0aGlzLmNvbnRyb2xzLm1pdGlnYXRlZEZlYXR1cmVJZHMgPSB0aGlzLmN1cnJlbnRDYXNlLmZlYXR1cmVzXG4gICAgICAgICAgLmZpbHRlcigoZikgPT4gZi5pc1Byb3h5KVxuICAgICAgICAgIC5tYXAoKGYpID0+IGYuaWQpO1xuICAgICAgICB0aGlzLmNvbnRyb2xzLnJlYmFsYW5jZVBjdCA9IDgwO1xuICAgICAgICB0aGlzLmNvbnRyb2xzLmhpdGxCYW5kUGN0ID0gTWF0aC5taW4oMTgsIHRoaXMuY3VycmVudENhc2UuY29uc3RyYWludHMubWF4SGl0bEJ1ZGdldCk7XG4gICAgICAgIHRoaXMuY29udHJvbHMudGhyZXNob2xkUGN0ID0gNTA7XG4gICAgICAgIHRoaXMuc3luY1NpbXVsYXRpb25BbmRVSSgpO1xuICAgICAgfSxcbiAgICAgIHN1Ym1pdEF1ZGl0OiAoKSA9PiB0aGlzLnN1Ym1pdEF1ZGl0KCksXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBhcHAgPSBuZXcgRmFpcm5lc3NBdWRpdEdhbWUoKTtcbmFwcC5ib290KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxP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
