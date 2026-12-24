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
    bgm: "assets/audio/bgm_control_room.mp3",
    tick: "assets/audio/sfx_tick.wav",
    warn: "assets/audio/sfx_warn.wav",
    valve_lock: "assets/audio/sfx_valve_lock.wav",
    valve_miss: "assets/audio/sfx_valve_miss.wav",
    calibrate_ok: "assets/audio/sfx_calibrate_ok.wav",
    false_alarm: "assets/audio/sfx_false_alarm.wav",
    scrap: "assets/audio/sfx_scrap.wav",
    shift_clear: "assets/audio/sfx_shift_clear.wav",
    ui_click: "assets/audio/sfx_ui_click.wav"
  };
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "clw_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/renderer.ts
  function prepareCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }
  function renderLineChart(canvas, line, timeSec) {
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, w, h } = prepared;
    ctx.clearRect(0, 0, w, h);
    const conveyorH = Math.max(38, Math.min(62, Math.round(h * 0.24)));
    const chartTop = conveyorH + 6;
    const chartBottom = h - 12;
    const chartLeft = Math.max(58, Math.min(76, w * 0.12));
    const chartRight = w - 16;
    const chartW = Math.max(40, chartRight - chartLeft);
    const chartH = Math.max(60, chartBottom - chartTop);
    drawConveyorStrip(ctx, w, conveyorH, line, timeSec);
    const maxSigmaDisplay = 3.8;
    const sigmaToY = (s) => {
      const norm = (maxSigmaDisplay - s) / (maxSigmaDisplay * 2);
      return chartTop + norm * chartH;
    };
    const yTop = chartTop;
    const yUcl = sigmaToY(3);
    const yPlus2 = sigmaToY(2);
    const yPlus1 = sigmaToY(1);
    const yZero = sigmaToY(0);
    const yMinus1 = sigmaToY(-1);
    const yMinus2 = sigmaToY(-2);
    const yLcl = sigmaToY(-3);
    const yBot = chartBottom;
    ctx.fillStyle = "rgba(239, 68, 68, 0.13)";
    ctx.fillRect(chartLeft, yTop, chartW, yUcl - yTop);
    ctx.fillRect(chartLeft, yLcl, chartW, yBot - yLcl);
    ctx.fillStyle = "rgba(245, 158, 11, 0.08)";
    ctx.fillRect(chartLeft, yUcl, chartW, yPlus2 - yUcl);
    ctx.fillRect(chartLeft, yMinus2, chartW, yLcl - yMinus2);
    ctx.fillStyle = "rgba(45, 212, 191, 0.07)";
    ctx.fillRect(chartLeft, yPlus1, chartW, yMinus1 - yPlus1);
    ctx.strokeStyle = "rgba(51, 78, 112, 0.28)";
    ctx.lineWidth = 1;
    const cols = 7;
    for (let c = 0; c <= cols; c++) {
      const gx = chartLeft + c / cols * chartW;
      ctx.beginPath();
      ctx.moveTo(gx, yTop);
      ctx.lineTo(gx, yBot);
      ctx.stroke();
    }
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.42)";
    ctx.lineWidth = 1;
    for (const y of [yPlus2, yMinus2]) {
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = "rgba(45, 212, 191, 0.72)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(chartLeft, yZero);
    ctx.lineTo(chartRight, yZero);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    for (const y of [yUcl, yLcl]) {
      ctx.beginPath();
      ctx.moveTo(chartLeft, y);
      ctx.lineTo(chartRight, y);
      ctx.stroke();
    }
    ctx.font = '700 11px "SpaceMono", monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f87171";
    ctx.fillText("UCL +3\u03C3", chartLeft - 7, yUcl);
    ctx.fillText("LCL -3\u03C3", chartLeft - 7, yLcl);
    ctx.fillStyle = "#fbbf24";
    ctx.font = '700 10px "SpaceMono", monospace';
    ctx.fillText("+2\u03C3", chartLeft - 7, yPlus2);
    ctx.fillText("-2\u03C3", chartLeft - 7, yMinus2);
    ctx.fillStyle = "#2dd4bf";
    ctx.font = '700 11px "SpaceMono", monospace';
    ctx.fillText("TARGET", chartLeft - 7, yZero);
    const pts = line.points;
    if (pts.length > 0) {
      const slotCount = 28;
      const stepX = chartW / (slotCount - 1);
      const startSlot = slotCount - pts.length;
      ctx.save();
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = line.status === "breach" ? "#f87171" : line.status === "warning" ? "#fbbf24" : "#38bdf8";
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const px = chartLeft + (startSlot + idx) * stepX;
        const py = sigmaToY(Math.max(-maxSigmaDisplay + 0.15, Math.min(maxSigmaDisplay - 0.15, p.sigma)));
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
      pts.forEach((p, idx) => {
        const px = chartLeft + (startSlot + idx) * stepX;
        const py = sigmaToY(Math.max(-maxSigmaDisplay + 0.15, Math.min(maxSigmaDisplay - 0.15, p.sigma)));
        const isLast = idx === pts.length - 1;
        if (p.breach) {
          const pulseR = isLast ? 9 + Math.sin(timeSec * 12) * 2.5 : 7.5;
          ctx.beginPath();
          ctx.arc(px, py, pulseR, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(239, 68, 68, 0.32)";
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(px, py, isLast ? 5.2 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = p.breach ? "#ef4444" : p.warning ? "#f59e0b" : "#2dd4bf";
        ctx.fill();
        ctx.lineWidth = isLast ? 2 : 1.2;
        ctx.strokeStyle = "#0b131f";
        ctx.stroke();
      });
    }
    if (line.justCalibratedFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(52, 211, 153, ${line.justCalibratedFlash * 0.22})`;
      ctx.fillRect(chartLeft, yTop, chartW, chartH);
      ctx.font = '700 15px "ChakraPetch", sans-serif';
      ctx.fillStyle = `rgba(167, 243, 208, ${Math.min(1, line.justCalibratedFlash * 1.4)})`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SENSOR CALIBRATED \xB7 PROCESS CENTERED", chartLeft + chartW / 2, yZero - 18);
      ctx.restore();
    }
  }
  function drawConveyorStrip(ctx, w, h, line, timeSec) {
    ctx.fillStyle = "#0e1726";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#23354d";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h - 0.5);
    ctx.lineTo(w, h - 0.5);
    ctx.stroke();
    const beltY = Math.round(h * 0.22);
    const beltH = Math.round(h * 0.56);
    ctx.fillStyle = "#182436";
    ctx.fillRect(0, beltY, w, beltH);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    ctx.lineWidth = 2;
    const slatSpacing = 26;
    const offsetPx = line.beltOffset * slatSpacing;
    for (let x = -slatSpacing + offsetPx; x < w + slatSpacing; x += slatSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, beltY + 2);
      ctx.lineTo(x, beltY + beltH - 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#2c415e";
    ctx.fillRect(0, beltY - 2, w, 2);
    ctx.fillRect(0, beltY + beltH, w, 2);
    const vib = line.status === "breach" ? Math.sin(timeSec * 45) * 2 : line.status === "warning" ? Math.sin(timeSec * 24) * 1 : 0;
    ctx.fillStyle = "#1f3047";
    ctx.fillRect(0, 3 + vib, 44, h - 6);
    ctx.strokeStyle = line.status === "breach" ? "#ef4444" : line.status === "warning" ? "#f59e0b" : "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 4 + vib, 42, h - 8);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = '700 9px "SpaceMono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(line.config.partShape === "gear" ? "MILL" : "LATHE", 22, h / 2 + vib);
    const chuteX = w * 0.68;
    ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
    ctx.fillRect(chuteX - 18, beltY + beltH, 36, h - (beltY + beltH));
    ctx.fillStyle = "#f87171";
    ctx.font = '700 8px "SpaceMono", monospace';
    ctx.fillText("SCRAP", chuteX, h - 5);
    const midY = beltY + beltH / 2;
    for (const part of line.parts) {
      const px = 48 + part.x * (w - 64);
      const py = midY + part.scrapDrop * (h * 0.45);
      const color = part.status === "scrap" ? "#ef4444" : part.status === "warn" ? "#f59e0b" : part.status === "good" ? "#34d399" : "#94a3b8";
      ctx.save();
      ctx.translate(px, py);
      if (line.config.partShape === "gear") {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(9, beltH * 0.34), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0e1726";
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(3.5, beltH * 0.14), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = color;
        ctx.fillRect(-10, -4, 20, 8);
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        ctx.fillRect(-8, -2, 16, 2);
      }
      ctx.restore();
    }
    const gateX = Math.round(48 + 0.48 * (w - 64));
    const laserColor = line.status === "breach" ? "rgba(239, 68, 68, 0.85)" : line.status === "warning" ? "rgba(245, 158, 11, 0.85)" : "rgba(45, 212, 191, 0.85)";
    ctx.strokeStyle = laserColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gateX, 3);
    ctx.lineTo(gateX, h - 4);
    ctx.stroke();
    ctx.fillStyle = "#253954";
    ctx.fillRect(gateX - 7, 2, 14, 7);
    ctx.fillRect(gateX - 7, h - 9, 14, 7);
  }
  function renderValveDial(canvas, cal) {
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, w, h } = prepared;
    ctx.clearRect(0, 0, w, h);
    const shakeX = cal.shakeTimer > 0 ? Math.sin(cal.shakeTimer * 75) * 6 : 0;
    const cx = w / 2 + shakeX;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.44;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fillStyle = "#142030";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = cal.lockFlashTimer > 0 ? "#34d399" : "#334e70";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
    ctx.fillStyle = "#09101a";
    ctx.fill();
    for (let i = 0; i < 36; i++) {
      const ang = i / 36 * Math.PI * 2;
      const major = i % 3 === 0;
      const inner = r - (major ? 16 : 11);
      const outer = r - 5;
      ctx.strokeStyle = major ? "rgba(155, 177, 201, 0.55)" : "rgba(108, 132, 158, 0.3)";
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
      ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
      ctx.stroke();
    }
    const arcR = r - 24;
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, cal.targetCenter - cal.targetHalfWidth, cal.targetCenter + cal.targetHalfWidth);
    ctx.strokeStyle = "rgba(52, 211, 153, 0.36)";
    ctx.lineWidth = 22;
    ctx.lineCap = "butt";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, arcR + 10, cal.targetCenter - cal.targetHalfWidth, cal.targetCenter + cal.targetHalfWidth);
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 3;
    ctx.stroke();
    const bullHalf = cal.targetHalfWidth * 0.36;
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, cal.targetCenter - bullHalf, cal.targetCenter + bullHalf);
    ctx.strokeStyle = "rgba(45, 212, 191, 0.85)";
    ctx.lineWidth = 14;
    ctx.stroke();
    const nx = cx + Math.cos(cal.needleAngle) * (r - 10);
    const ny = cy + Math.sin(cal.needleAngle) * (r - 10);
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    ctx.strokeStyle = "#fff7ed";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fillStyle = "#1e2f45";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#38bdf8";
    ctx.stroke();
    ctx.fillStyle = "#e2e8f0";
    ctx.font = '700 11px "SpaceMono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${cal.lockedValves}/${cal.totalValves}`, cx, cy);
    ctx.restore();
  }

  // src/shifts.ts
  var LINE_CONFIGS = [
    {
      id: 0,
      code: "LINE A",
      name: "GEAR MILL",
      metricLabel: "Diameter Tolerance \xB7 Target 50.00 mm",
      targetMm: 50,
      sigmaMm: 0.05,
      partShape: "gear"
    },
    {
      id: 1,
      code: "LINE B",
      name: "SHAFT LATHE",
      metricLabel: "Shaft Length \xB7 Target 120.00 mm",
      targetMm: 120,
      sigmaMm: 0.08,
      partShape: "shaft"
    }
  ];
  var SHIFTS = [
    {
      index: 0,
      badge: "SHIFT 1",
      name: "Bearing Watch",
      durationSec: 60,
      sampleIntervalSec: 0.95,
      lineCount: 1,
      allowedAnomalies: ["drift_up", "drift_down"],
      enableRootCause: false,
      valvesPerCalibration: 3,
      valveSpeedBase: 2.35,
      takeaway: "Spotting a steady trend early lets engineers fix worn bearings before a single defective part is made."
    },
    {
      index: 1,
      badge: "SHIFT 2",
      name: "Dual-Line & Variance",
      durationSec: 75,
      sampleIntervalSec: 0.92,
      lineCount: 2,
      allowedAnomalies: ["drift_up", "drift_down", "variance"],
      enableRootCause: false,
      valvesPerCalibration: 3,
      valveSpeedBase: 2.65,
      introConceptId: "widening_variance",
      takeaway: "Even when the average looks fine, widening variance means a loose fixture is pushing parts toward the limits!"
    },
    {
      index: 2,
      badge: "SHIFT 3",
      name: "Six-Sigma Master",
      durationSec: 90,
      sampleIntervalSec: 0.82,
      lineCount: 2,
      allowedAnomalies: ["drift_up", "drift_down", "variance", "step_shift"],
      enableRootCause: true,
      valvesPerCalibration: 3,
      valveSpeedBase: 2.95,
      introConceptId: "root_cause",
      takeaway: "Matching chart patterns to real root causes\u2014worn bearings, loose fixtures, or thermal shifts\u2014is how Six-Sigma teams keep factories reliable."
    }
  ];
  var CONCEPTS = {
    spc_basics: {
      id: "spc_basics",
      badge: "FIELD GUIDE \xB7 SPC BASICS",
      title: "Control Limits & Random Noise",
      paragraphs: [
        "Every factory machine has tiny, harmless random noise\u2014parts naturally wobble a little above and below the Target line.",
        "The red Upper Control Limit (UCL) and Lower Control Limit (LCL) mark the \xB13\u03C3 safety boundary. As long as dots bounce randomly inside the green and amber zones, the machine is healthy.",
        "When dots climb steadily, drop steadily, or swing wildly wider, that is Special-Cause Drift. Calibrate early to save the batch!"
      ],
      tip: "Rule of Thumb: Don't calibrate for one random bump\u2014wait for a clear trend or widening swings, then act before it crosses the red line."
    },
    false_alarm: {
      id: "false_alarm",
      badge: "CONCEPT \xB7 OVER-ADJUSTMENT",
      title: "Random Noise vs. Real Drift",
      paragraphs: [
        "That line was actually healthy! Those small ups and downs were just normal random noise (called Common-Cause Variation).",
        'In real factories, stopping a healthy machine to adjust it is called "tampering"\u2014it wastes production time and lowers Factory Efficiency.'
      ],
      tip: "Wait until you see 3\u20134 points steadily climbing, dropping, or bouncing much wider than normal before pressing Calibrate."
    },
    widening_variance: {
      id: "widening_variance",
      badge: "NEW CONCEPT \xB7 SHIFT 2",
      title: "Dual Lines & Widening Variance",
      paragraphs: [
        "Welcome to Shift 2! You are now watching two production lines at once: Line A (Gear Mill) and Line B (Shaft Lathe).",
        "Watch out for a new problem called Widening Variance: the average stays near the Target line, but points start swinging wildly up and down into the amber zones\u2014often caused by a loose clamp or vibrating sensor."
      ],
      tip: "Use keys 1 and 2 (or tap each line's Calibrate button) to service whichever line shows drift or wild swings first."
    },
    root_cause: {
      id: "root_cause",
      badge: "NEW CONCEPT \xB7 SHIFT 3",
      title: "Root-Cause Drift Diagnosis",
      paragraphs: [
        "Welcome to Shift 3! Real reliability engineers don't just reset a machine\u2014they identify WHY it drifted so the right technician fixes it.",
        "Before locking the valves, pick the root cause matching the chart pattern: Steady Up/Down Drift = Worn Bearing, Wild Swings = Loose Fixture, Sudden Step Jump = Thermal Offset."
      ],
      tip: "Correctly diagnosing the root cause widens the green valve target zone, making calibration faster and easier!"
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: "intro_chart",
      pill: "TUTORIAL 1 / 4",
      title: "Welcome to Control Limit Watch!",
      body: "This live Statistical Process Control (SPC) chart tracks gear sizes coming off Line A. The teal center line is the Target, and the red UCL / LCL lines are the strict safety limits.",
      actionHint: "Click NEXT to observe normal noise",
      waitForAction: "next"
    },
    {
      id: "random_noise",
      pill: "TUTORIAL 2 / 4",
      title: "Normal Random Noise",
      body: "See how the teal dots bounce gently up and down near the center? Every real machine has small random wobble. Leave healthy machines running\u2014stopping them causes unnecessary downtime.",
      actionHint: "Click NEXT to watch for machine drift",
      waitForAction: "next"
    },
    {
      id: "spot_drift",
      pill: "TUTORIAL 3 / 4",
      title: "Spot the Upward Drift!",
      body: "Uh-oh! A worn bearing is pushing Line A steadily upward toward the red UCL line. Trigger preventive calibration NOW before a defective part is scrapped!",
      actionHint: "Press CALIBRATE LINE A (or SPACE)",
      waitForAction: "calibrate"
    },
    {
      id: "ready",
      pill: "TUTORIAL 4 / 4",
      title: "Great Preventive Catch!",
      body: "You recalibrated the sensor before any gear crossed the red limit! Keep Factory Efficiency above 60% until the shift timer finishes. Good luck, Engineer!",
      actionHint: "Click START WATCH to begin Shift 1",
      waitForAction: "next"
    }
  ];
  function anomalyToRootCause(anomaly) {
    switch (anomaly) {
      case "variance":
        return "fixture";
      case "step_shift":
        return "thermal";
      case "drift_up":
      case "drift_down":
      default:
        return "bearing";
    }
  }

  // src/simulation.ts
  var MAX_POINTS = 28;
  var BREACH_SIGMA = 3;
  function normalRand() {
    let u = 0;
    let v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }
  function normalizeAngle(a) {
    const twoPi = Math.PI * 2;
    return (a % twoPi + twoPi) % twoPi;
  }
  function angleDiff(a, b) {
    const twoPi = Math.PI * 2;
    let d = ((a - b + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
    return Math.abs(d);
  }
  var SimulationEngine = class {
    screen = "title";
    shiftIndex = 0;
    shiftTimeElapsed = 0;
    efficiency = 100;
    score = 0;
    batchesSaved = 0;
    scrapRejected = 0;
    falseAlarms = 0;
    preventiveCatches = 0;
    paused = false;
    tutorialActive = false;
    tutorialStepIndex = 0;
    lines = [];
    calibration;
    events = [];
    constructor() {
      this.calibration = this.createEmptyCalibration();
      this.initTitleDemo();
    }
    get currentShift() {
      return SHIFTS[this.shiftIndex] ?? SHIFTS[0];
    }
    drainEvents() {
      if (this.events.length === 0) return [];
      const out = this.events;
      this.events = [];
      return out;
    }
    emit(ev) {
      this.events.push(ev);
    }
    createEmptyCalibration() {
      return {
        active: false,
        lineIndex: 0,
        isEmergency: false,
        anomalyType: "drift_up",
        expectedRootCause: "bearing",
        rootCausePending: false,
        rootCauseBonus: false,
        totalValves: 3,
        lockedValves: 0,
        needleAngle: 0,
        needleSpeed: 2.5,
        targetCenter: Math.PI * 0.5,
        targetHalfWidth: 0.42,
        timeRemaining: 12,
        maxTime: 12,
        misses: 0,
        maxMisses: 3,
        shakeTimer: 0,
        lockFlashTimer: 0,
        feedbackText: "Lock the rotating needle inside the glowing green zone!",
        feedbackTone: "neutral"
      };
    }
    createLine(lineId) {
      const config = LINE_CONFIGS[lineId] ?? LINE_CONFIGS[0];
      const line = {
        config,
        points: [],
        parts: [
          { x: 0.14, status: "pending", scrapDrop: 0 },
          { x: 0.42, status: "pending", scrapDrop: 0 },
          { x: 0.72, status: "good", scrapDrop: 0 }
        ],
        sampleTimer: 0,
        sampleCounter: 0,
        beltOffset: 0,
        anomaly: "none",
        anomalyAge: 0,
        anomalyMeanOffset: 0,
        anomalyStdMult: 1,
        cooldownSamples: 5 + lineId * 4,
        consecutiveBreaches: 0,
        totalBreaches: 0,
        status: "nominal",
        justCalibratedFlash: 0
      };
      for (let i = 0; i < 14; i++) {
        const sigma = clamp(normalRand() * 0.65, -1.6, 1.6);
        line.points.push({
          index: ++line.sampleCounter,
          sigma,
          actualValue: config.targetMm + sigma * config.sigmaMm,
          breach: false,
          warning: false,
          anomaly: "none"
        });
      }
      return line;
    }
    initTitleDemo() {
      this.screen = "title";
      this.shiftIndex = 0;
      this.lines = [this.createLine(0)];
      this.lines[0].cooldownSamples = 3;
      this.calibration = this.createEmptyCalibration();
    }
    startShift(shiftIndex, runTutorial) {
      this.shiftIndex = clamp(shiftIndex, 0, SHIFTS.length - 1);
      this.shiftTimeElapsed = 0;
      this.efficiency = 100;
      this.score = 0;
      this.batchesSaved = 0;
      this.scrapRejected = 0;
      this.falseAlarms = 0;
      this.preventiveCatches = 0;
      this.paused = false;
      this.calibration = this.createEmptyCalibration();
      const shift = this.currentShift;
      this.lines = [];
      for (let i = 0; i < shift.lineCount; i++) {
        this.lines.push(this.createLine(i));
      }
      this.tutorialActive = runTutorial && this.shiftIndex === 0;
      this.tutorialStepIndex = 0;
      this.screen = "playing";
      if (this.tutorialActive) {
        this.lines[0].cooldownSamples = 999;
        this.emit({ type: "tutorial_step" });
      }
    }
    advanceTutorial() {
      if (!this.tutorialActive) return;
      if (this.tutorialStepIndex === 0) {
        this.tutorialStepIndex = 1;
        this.emit({ type: "tutorial_step" });
      } else if (this.tutorialStepIndex === 1) {
        this.tutorialStepIndex = 2;
        const line = this.lines[0];
        line.anomaly = "drift_up";
        line.anomalyAge = 1;
        line.anomalyMeanOffset = 1.05;
        line.anomalyStdMult = 0.45;
        line.status = "warning";
        this.emit({ type: "warn", lineIndex: 0 });
        this.emit({ type: "tutorial_step" });
      } else if (this.tutorialStepIndex === 3) {
        this.tutorialActive = false;
        this.shiftTimeElapsed = 0;
        this.lines[0].cooldownSamples = 5;
        this.emit({ type: "tutorial_step" });
      }
    }
    skipTutorial() {
      if (!this.tutorialActive) return;
      this.tutorialActive = false;
      this.shiftTimeElapsed = 0;
      const line = this.lines[0];
      line.anomaly = "none";
      line.anomalyAge = 0;
      line.anomalyMeanOffset = 0;
      line.anomalyStdMult = 1;
      line.status = "nominal";
      line.cooldownSamples = 4;
      this.emit({ type: "tutorial_step" });
    }
    triggerCalibrate(lineIndex, isEmergency = false) {
      if (this.screen !== "playing") return;
      const line = this.lines[lineIndex];
      if (!line) return;
      if (this.tutorialActive && this.tutorialStepIndex < 2) {
        this.emit({
          type: "false_alarm",
          lineIndex,
          message: "Line A is healthy right now! Click NEXT to continue the tutorial.",
          tone: "warn"
        });
        return;
      }
      if (!isEmergency && line.anomaly === "none") {
        this.falseAlarms++;
        this.efficiency = Math.max(0, this.efficiency - 4);
        this.emit({
          type: "false_alarm",
          lineIndex,
          message: `${line.config.code} was healthy! Normal random noise (-4% Efficiency).`,
          tone: "warn"
        });
        this.checkFailureCondition();
        return;
      }
      const shift = this.currentShift;
      const isTutorialCal = this.tutorialActive && this.tutorialStepIndex === 2;
      const totalValves = isTutorialCal ? 2 : shift.valvesPerCalibration;
      const enableRootCause = shift.enableRootCause && !isTutorialCal;
      this.calibration = {
        active: true,
        lineIndex,
        isEmergency,
        anomalyType: line.anomaly,
        expectedRootCause: anomalyToRootCause(line.anomaly),
        rootCausePending: enableRootCause,
        rootCauseBonus: false,
        totalValves,
        lockedValves: 0,
        needleAngle: Math.random() * Math.PI * 2,
        needleSpeed: isTutorialCal ? 1.85 : shift.valveSpeedBase,
        targetCenter: normalizeAngle(Math.PI * 1.5 + (Math.random() - 0.5) * 1.4),
        targetHalfWidth: isTutorialCal ? 0.52 : 0.4,
        timeRemaining: isTutorialCal ? 18 : 11.5,
        maxTime: isTutorialCal ? 18 : 11.5,
        misses: 0,
        maxMisses: 3,
        shakeTimer: 0,
        lockFlashTimer: 0,
        feedbackText: "Lock the rotating needle inside the glowing green zone!",
        feedbackTone: "neutral"
      };
      this.screen = "calibrating";
      this.emit({ type: "cal_open", lineIndex });
    }
    selectRootCause(cause) {
      if (this.screen !== "calibrating" || !this.calibration.rootCausePending) return false;
      const correct = cause === this.calibration.expectedRootCause;
      this.calibration.rootCausePending = false;
      this.calibration.rootCauseBonus = correct;
      if (correct) {
        this.calibration.targetHalfWidth = Math.min(0.62, this.calibration.targetHalfWidth * 1.38);
        this.calibration.feedbackText = "Root cause confirmed! Target zone widened (+2% bonus).";
        this.calibration.feedbackTone = "good";
        this.efficiency = Math.min(100, this.efficiency + 2);
        this.score += 60;
        this.emit({ type: "cal_valve_lock", lineIndex: this.calibration.lineIndex });
      } else {
        this.calibration.feedbackText = "Not quite\u2014check the chart pattern! Proceed with valve lock.";
        this.calibration.feedbackTone = "bad";
        this.emit({ type: "cal_valve_miss", lineIndex: this.calibration.lineIndex });
      }
      return correct;
    }
    attemptValveLock() {
      if (this.screen !== "calibrating" || !this.calibration.active || this.calibration.rootCausePending) {
        return;
      }
      const cal = this.calibration;
      const diff = angleDiff(cal.needleAngle, cal.targetCenter);
      const hit = diff <= cal.targetHalfWidth;
      const bullseye = diff <= cal.targetHalfWidth * 0.36;
      if (hit) {
        cal.lockedValves++;
        cal.lockFlashTimer = 0.32;
        if (bullseye) {
          this.score += 50;
          cal.feedbackText = "PRECISION BULLSEYE LOCK! (+50 pts)";
        } else {
          cal.feedbackText = `Valve ${cal.lockedValves}/${cal.totalValves} locked!`;
        }
        cal.feedbackTone = "good";
        this.emit({ type: "cal_valve_lock", lineIndex: cal.lineIndex, bullseye });
        if (cal.lockedValves >= cal.totalValves) {
          this.completeCalibration(true);
        } else {
          const dir = cal.needleSpeed >= 0 ? -1 : 1;
          cal.needleSpeed = dir * (Math.abs(cal.needleSpeed) + 0.32);
          cal.targetCenter = normalizeAngle(cal.needleAngle + Math.PI * (0.75 + Math.random() * 0.5));
        }
      } else {
        cal.misses++;
        cal.shakeTimer = 0.28;
        cal.timeRemaining = Math.max(0.5, cal.timeRemaining - 1.2);
        cal.feedbackText = `Missed zone! (${cal.maxMisses - cal.misses} tries left)`;
        cal.feedbackTone = "bad";
        this.emit({ type: "cal_valve_miss", lineIndex: cal.lineIndex });
        if (cal.misses >= cal.maxMisses) {
          this.completeCalibration(false);
        }
      }
    }
    completeCalibration(success) {
      const cal = this.calibration;
      const line = this.lines[cal.lineIndex];
      cal.active = false;
      this.screen = "playing";
      if (!line) return;
      const wasPreventive = !cal.isEmergency && line.totalBreaches === 0;
      line.anomaly = "none";
      line.anomalyAge = 0;
      line.anomalyMeanOffset = 0;
      line.anomalyStdMult = 1;
      line.consecutiveBreaches = 0;
      line.totalBreaches = 0;
      line.status = "nominal";
      line.cooldownSamples = 6 + Math.floor(Math.random() * 4);
      line.justCalibratedFlash = 1;
      const centeredSigma = clamp(normalRand() * 0.35, -0.7, 0.7);
      line.points.push({
        index: ++line.sampleCounter,
        sigma: centeredSigma,
        actualValue: line.config.targetMm + centeredSigma * line.config.sigmaMm,
        breach: false,
        warning: false,
        anomaly: "none"
      });
      if (line.points.length > MAX_POINTS) line.points.shift();
      if (success) {
        this.batchesSaved++;
        if (wasPreventive) {
          this.preventiveCatches++;
          this.efficiency = Math.min(100, this.efficiency + 3);
          this.score += 150;
        } else {
          this.efficiency = Math.min(100, this.efficiency + 1);
          this.score += 80;
        }
        this.emit({
          type: "cal_success",
          lineIndex: cal.lineIndex,
          message: wasPreventive ? `${line.config.code} calibrated preventively! (+3% Efficiency)` : `${line.config.code} emergency sensor reset complete.`,
          tone: "good"
        });
        if (this.tutorialActive && this.tutorialStepIndex === 2) {
          this.tutorialStepIndex = 3;
          line.cooldownSamples = 999;
          this.emit({ type: "tutorial_step" });
        }
      } else {
        this.scrapRejected++;
        this.efficiency = Math.max(0, this.efficiency - 8);
        this.emit({
          type: "cal_fail",
          lineIndex: cal.lineIndex,
          message: `Calibration failed on ${line.config.code}! Batch scrapped (-8% Efficiency).`,
          tone: "bad"
        });
        this.checkFailureCondition();
      }
    }
    checkFailureCondition() {
      if (this.tutorialActive) {
        this.efficiency = Math.max(70, this.efficiency);
        return;
      }
      if (this.efficiency <= 35 && this.screen === "playing") {
        this.screen = "summary";
        this.emit({ type: "game_over" });
      }
    }
    step(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(dt, 0.1);
      if (this.screen === "title") {
        this.stepTitleDemo(clampedDt);
        return;
      }
      if (this.screen === "calibrating") {
        this.stepCalibration(clampedDt);
        return;
      }
      if (this.screen !== "playing") return;
      const shift = this.currentShift;
      if (!this.tutorialActive) {
        this.shiftTimeElapsed += clampedDt;
        if (this.shiftTimeElapsed >= shift.durationSec) {
          this.shiftTimeElapsed = shift.durationSec;
          this.screen = "summary";
          this.emit({ type: "shift_complete" });
          return;
        }
      }
      for (let i = 0; i < this.lines.length; i++) {
        const line = this.lines[i];
        line.beltOffset = (line.beltOffset + clampedDt * 0.34) % 1;
        if (line.justCalibratedFlash > 0) {
          line.justCalibratedFlash = Math.max(0, line.justCalibratedFlash - clampedDt * 1.4);
        }
        for (const part of line.parts) {
          part.x += clampedDt * 0.24;
          if (part.status === "scrap" && part.x > 0.56) {
            part.scrapDrop = Math.min(1, part.scrapDrop + clampedDt * 2.8);
          }
          if (part.x >= 1.08) {
            part.x -= 1.12;
            part.status = "pending";
            part.scrapDrop = 0;
          }
          if (part.status === "pending" && part.x >= 0.48) {
            part.status = line.status === "breach" ? "scrap" : line.status === "warning" ? "warn" : "good";
          }
        }
        line.sampleTimer += clampedDt;
        if (line.sampleTimer >= shift.sampleIntervalSec) {
          line.sampleTimer -= shift.sampleIntervalSec;
          this.sampleLine(i);
        }
      }
    }
    stepTitleDemo(dt) {
      const line = this.lines[0];
      if (!line) return;
      line.beltOffset = (line.beltOffset + dt * 0.28) % 1;
      for (const part of line.parts) {
        part.x += dt * 0.2;
        if (part.x >= 1.08) {
          part.x -= 1.12;
          part.status = "pending";
          part.scrapDrop = 0;
        }
        if (part.status === "pending" && part.x >= 0.48) {
          part.status = line.status === "warning" ? "warn" : "good";
        }
      }
      line.sampleTimer += dt;
      if (line.sampleTimer >= 0.85) {
        line.sampleTimer -= 0.85;
        const wave = Math.sin(line.sampleCounter * 0.22) * 0.85 + normalRand() * 0.55;
        const sigma = clamp(wave, -2.4, 2.4);
        line.points.push({
          index: ++line.sampleCounter,
          sigma,
          actualValue: line.config.targetMm + sigma * line.config.sigmaMm,
          breach: false,
          warning: Math.abs(sigma) >= 1.75,
          anomaly: "none"
        });
        if (line.points.length > MAX_POINTS) line.points.shift();
        line.status = Math.abs(sigma) >= 1.75 ? "warning" : "nominal";
      }
    }
    stepCalibration(dt) {
      const cal = this.calibration;
      if (!cal.active) return;
      if (cal.shakeTimer > 0) cal.shakeTimer = Math.max(0, cal.shakeTimer - dt);
      if (cal.lockFlashTimer > 0) cal.lockFlashTimer = Math.max(0, cal.lockFlashTimer - dt);
      if (cal.rootCausePending) {
        cal.needleAngle = normalizeAngle(cal.needleAngle + cal.needleSpeed * 0.25 * dt);
        return;
      }
      cal.needleAngle = normalizeAngle(cal.needleAngle + cal.needleSpeed * dt);
      cal.timeRemaining -= dt;
      if (cal.timeRemaining <= 0) {
        cal.timeRemaining = 0;
        if (this.tutorialActive) {
          cal.timeRemaining = 12;
          cal.feedbackText = "Take your time\u2014lock the needle inside the green arc!";
        } else {
          this.completeCalibration(false);
        }
      }
    }
    sampleLine(lineIndex) {
      const line = this.lines[lineIndex];
      if (!line) return;
      const shift = this.currentShift;
      if (line.anomaly === "none") {
        line.cooldownSamples--;
        if (line.cooldownSamples <= 0 && !this.tutorialActive) {
          const otherDrifting = this.lines.some((l, idx) => idx !== lineIndex && l.anomaly !== "none");
          if (otherDrifting && Math.random() < 0.55) {
            line.cooldownSamples = 3;
          } else {
            const choices = shift.allowedAnomalies;
            const picked = choices[Math.floor(Math.random() * choices.length)] ?? "drift_up";
            line.anomaly = picked;
            line.anomalyAge = 0;
            line.anomalyMeanOffset = picked === "step_shift" ? Math.random() < 0.5 ? 1.55 : -1.55 : 0;
            line.anomalyStdMult = 1;
          }
        }
      }
      let sigma = 0;
      if (line.anomaly === "none") {
        sigma = clamp(normalRand() * 0.72, -2.05, 2.05);
      } else {
        line.anomalyAge++;
        if (line.anomaly === "drift_up") {
          line.anomalyMeanOffset += 0.26;
          sigma = line.anomalyMeanOffset + normalRand() * 0.42;
        } else if (line.anomaly === "drift_down") {
          line.anomalyMeanOffset -= 0.26;
          sigma = line.anomalyMeanOffset + normalRand() * 0.42;
        } else if (line.anomaly === "variance") {
          line.anomalyStdMult = Math.min(2.55, 1 + line.anomalyAge * 0.22);
          const sign = line.anomalyAge % 2 === 0 ? 1 : -1;
          const mag = Math.abs(normalRand()) * 0.75 * line.anomalyStdMult + 0.55 * line.anomalyStdMult;
          sigma = sign * mag;
        } else if (line.anomaly === "step_shift") {
          const dir = line.anomalyMeanOffset >= 0 ? 1 : -1;
          line.anomalyMeanOffset += dir * 0.16;
          sigma = line.anomalyMeanOffset + normalRand() * 0.4;
        }
        if (this.tutorialActive && this.tutorialStepIndex === 2) {
          sigma = clamp(sigma, 1.2, 2.75);
          line.anomalyMeanOffset = Math.min(line.anomalyMeanOffset, 2.45);
        }
      }
      sigma = clamp(sigma, -4.1, 4.1);
      const breach = Math.abs(sigma) >= BREACH_SIGMA;
      const warning = !breach && (Math.abs(sigma) >= 1.65 || line.anomaly !== "none" && line.anomalyAge >= 3);
      const pt = {
        index: ++line.sampleCounter,
        sigma,
        actualValue: line.config.targetMm + sigma * line.config.sigmaMm,
        breach,
        warning,
        anomaly: line.anomaly
      };
      line.points.push(pt);
      if (line.points.length > MAX_POINTS) line.points.shift();
      const prevStatus = line.status;
      if (breach) {
        line.status = "breach";
        line.consecutiveBreaches++;
        line.totalBreaches++;
        this.scrapRejected++;
        this.efficiency = Math.max(0, this.efficiency - 5);
        this.emit({
          type: "breach",
          lineIndex,
          message: `${line.config.code} breached Control Limit! Part scrapped (-5% Efficiency).`,
          tone: "bad"
        });
        this.checkFailureCondition();
        if (this.screen === "playing" && line.consecutiveBreaches >= 3) {
          this.triggerCalibrate(lineIndex, true);
        }
      } else if (warning) {
        line.status = "warning";
        if (prevStatus === "nominal") {
          this.emit({ type: "warn", lineIndex });
        } else {
          this.emit({ type: "tick", lineIndex });
        }
      } else {
        line.status = "nominal";
        this.emit({ type: "tick", lineIndex });
      }
    }
    getSnapshot() {
      const shift = this.currentShift;
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.ceil((this.efficiency - 35) / 20)),
        shiftIndex: this.shiftIndex,
        shiftTimeRemaining: Math.max(0, shift.durationSec - this.shiftTimeElapsed),
        efficiency: Math.round(this.efficiency),
        batchesSaved: this.batchesSaved,
        scrapRejected: this.scrapRejected,
        falseAlarms: this.falseAlarms,
        preventiveCatches: this.preventiveCatches,
        tutorialActive: this.tutorialActive,
        tutorialStepIndex: this.tutorialStepIndex,
        player: {
          activeLines: this.lines.length,
          calibrating: this.screen === "calibrating",
          lineStatuses: this.lines.map((l) => l.status)
        }
      };
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestEfficiency: 0,
    shiftsCleared: 0,
    tutorialCompleted: false,
    seenConcepts: []
  };
  var SAVE_KEY = "clw_progress_v1";
  var ControlLimitWatchApp = class {
    sim = new SimulationEngine();
    sound = new SoundController();
    save = { ...DEFAULT_SAVE };
    lastFrameMs = 0;
    elapsedSec = 0;
    rafId = 0;
    conceptReturnScreen = "playing";
    isTouchDevice = false;
    prevGamepadConfirm = false;
    // Cached DOM references
    hudBar = document.getElementById("hud-bar");
    hudShiftBadge = document.getElementById("hud-shift-badge");
    hudShiftName = document.getElementById("hud-shift-name");
    hudTimer = document.getElementById("hud-timer");
    hudProgressFill = document.getElementById("hud-progress-fill");
    hudEfficiency = document.getElementById("hud-efficiency");
    hudSaved = document.getElementById("hud-saved");
    hudScrap = document.getElementById("hud-scrap");
    btnGlossary = document.getElementById("btn-glossary");
    btnMute = document.getElementById("btn-mute");
    muteIcon = document.getElementById("mute-icon");
    linesGrid = document.getElementById("lines-grid");
    lineCards = [
      document.getElementById("line-card-0"),
      document.getElementById("line-card-1")
    ];
    lineCanvases = [
      document.getElementById("chart-canvas-0"),
      document.getElementById("chart-canvas-1")
    ];
    lineLeds = [
      document.getElementById("line-led-0"),
      document.getElementById("line-led-1")
    ];
    lineStatuses = [
      document.getElementById("line-status-0"),
      document.getElementById("line-status-1")
    ];
    lineLastVals = [
      document.getElementById("line-last-val-0"),
      document.getElementById("line-last-val-1")
    ];
    lineHints = [
      document.getElementById("line-hint-0"),
      document.getElementById("line-hint-1")
    ];
    btnCalibrates = [
      document.getElementById("btn-calibrate-0"),
      document.getElementById("btn-calibrate-1")
    ];
    // Overlays
    titleOverlay = document.getElementById("title-overlay");
    titleBestEff = document.getElementById("title-best-eff");
    titleShiftsCleared = document.getElementById("title-shifts-cleared");
    btnStart = document.getElementById("btn-start");
    shiftSelectRow = document.getElementById("shift-select-row");
    tutorialBanner = document.getElementById("tutorial-banner");
    tutorialStepPill = document.getElementById("tutorial-step-pill");
    tutorialTitle = document.getElementById("tutorial-title");
    tutorialBody = document.getElementById("tutorial-body");
    tutorialActionHint = document.getElementById("tutorial-action-hint");
    btnTutorialNext = document.getElementById("btn-tutorial-next");
    btnSkipTutorial = document.getElementById("btn-skip-tutorial");
    calibrationModal = document.getElementById("calibration-modal");
    calModeBadge = document.getElementById("cal-mode-badge");
    calLineTitle = document.getElementById("cal-line-title");
    calTimerVal = document.getElementById("cal-timer-val");
    calRootCausePanel = document.getElementById("cal-root-cause-panel");
    calDialStage = document.getElementById("cal-dial-stage");
    valveCanvas = document.getElementById("valve-canvas");
    calValvesIndicator = document.getElementById("cal-valves-indicator");
    calFeedback = document.getElementById("cal-feedback");
    btnValveLock = document.getElementById("btn-valve-lock");
    conceptModal = document.getElementById("concept-modal");
    conceptBadge = document.getElementById("concept-badge");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptTip = document.getElementById("concept-tip");
    btnConceptOk = document.getElementById("btn-concept-ok");
    summaryModal = document.getElementById("summary-modal");
    summaryBadge = document.getElementById("summary-badge");
    summaryTitle = document.getElementById("summary-title");
    summaryGrade = document.getElementById("summary-grade");
    summaryTakeaway = document.getElementById("summary-takeaway");
    sumEff = document.getElementById("sum-eff");
    sumSaved = document.getElementById("sum-saved");
    sumScrap = document.getElementById("sum-scrap");
    sumFalse = document.getElementById("sum-false");
    btnSummaryReplay = document.getElementById("btn-summary-replay");
    btnSummaryNext = document.getElementById("btn-summary-next");
    toastContainer = document.getElementById("toast-container");
    selectedTitleShift = 0;
    async boot() {
      this.isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
      this.updateDeviceLabels();
      await Promise.all([
        document.fonts?.ready?.catch(() => void 0),
        this.sound.init(),
        this.hydrateSave()
      ]);
      this.bindEvents();
      this.updateTitleMetrics();
      this.updateMuteUI();
      this.registerWindowHandle();
      registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12e3 });
      this.lastFrameMs = performance.now();
      this.loop(this.lastFrameMs);
    }
    async hydrateSave() {
      try {
        const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.save = {
            ...DEFAULT_SAVE,
            ...loaded,
            bestEfficiency: Number.isFinite(loaded.bestEfficiency) ? loaded.bestEfficiency : 0,
            shiftsCleared: Number.isFinite(loaded.shiftsCleared) ? loaded.shiftsCleared : 0,
            tutorialCompleted: Boolean(loaded.tutorialCompleted),
            seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : []
          };
        }
      } catch {
        this.save = { ...DEFAULT_SAVE };
      }
    }
    persistSave() {
      saveState(SAVE_KEY, this.save).catch(() => void 0);
    }
    updateDeviceLabels() {
      const attr = this.isTouchDevice ? "data-touch" : "data-desktop";
      document.querySelectorAll("[data-desktop]").forEach((el) => {
        const txt = el.getAttribute(attr);
        if (txt !== null) el.textContent = txt;
      });
    }
    updateTitleMetrics() {
      this.titleBestEff.textContent = this.save.bestEfficiency > 0 ? `${this.save.bestEfficiency}%` : "--%";
      this.titleShiftsCleared.textContent = `${this.save.shiftsCleared} / ${SHIFTS.length}`;
      if (this.save.shiftsCleared > 0) {
        this.shiftSelectRow.classList.remove("hidden");
        const chips = this.shiftSelectRow.querySelectorAll(".shift-chip");
        chips.forEach((chip) => {
          const idx = Number(chip.dataset.shift);
          const unlocked = idx <= this.save.shiftsCleared;
          chip.disabled = !unlocked;
          chip.style.opacity = unlocked ? "1" : "0.45";
          chip.classList.toggle("active", idx === this.selectedTitleShift);
        });
        this.btnStart.textContent = `START SHIFT ${this.selectedTitleShift + 1}`;
      } else {
        this.btnStart.textContent = "START SHIFT 1";
      }
    }
    bindEvents() {
      const unlockAudio = () => this.sound.unlockAndStartBgm();
      window.addEventListener("pointerdown", unlockAudio, { once: true });
      window.addEventListener("keydown", unlockAudio, { once: true });
      this.btnStart.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.play("ui_click");
        const runTutorial = this.selectedTitleShift === 0 && !this.save.tutorialCompleted;
        this.startShift(this.selectedTitleShift, runTutorial);
      });
      this.shiftSelectRow.addEventListener("click", (e) => {
        const target = e.target.closest(".shift-chip");
        if (!target || target.disabled) return;
        this.sound.play("ui_click");
        this.selectedTitleShift = Number(target.dataset.shift) || 0;
        this.updateTitleMetrics();
      });
      this.btnCalibrates.forEach((btn, idx) => {
        btn.addEventListener("click", () => {
          this.sound.unlockAndStartBgm();
          this.sim.triggerCalibrate(idx);
          this.processSimEvents();
        });
      });
      this.btnTutorialNext.addEventListener("click", () => {
        this.sound.play("ui_click");
        if (this.sim.tutorialStepIndex === 3) {
          this.save.tutorialCompleted = true;
          this.persistSave();
        }
        this.sim.advanceTutorial();
        this.syncTutorialBanner();
        this.processSimEvents();
      });
      this.btnSkipTutorial.addEventListener("click", () => {
        this.sound.play("ui_click");
        this.save.tutorialCompleted = true;
        this.persistSave();
        this.sim.skipTutorial();
        this.syncTutorialBanner();
      });
      this.btnValveLock.addEventListener("click", () => {
        this.sim.attemptValveLock();
        this.processSimEvents();
      });
      this.valveCanvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.sim.attemptValveLock();
        this.processSimEvents();
      });
      document.getElementById("rc-options").addEventListener("click", (e) => {
        const btn = e.target.closest(".rc-btn");
        if (!btn) return;
        const cause = btn.dataset.cause;
        this.sim.selectRootCause(cause);
        this.syncCalibrationModal();
        this.processSimEvents();
      });
      this.btnConceptOk.addEventListener("click", () => {
        this.sound.play("ui_click");
        this.closeConceptModal();
      });
      this.btnGlossary.addEventListener("click", () => {
        this.sound.play("ui_click");
        this.openConceptModal(CONCEPTS.spc_basics);
      });
      this.btnMute.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.toggleMute();
        this.updateMuteUI();
      });
      this.btnSummaryReplay.addEventListener("click", () => {
        this.sound.play("ui_click");
        this.startShift(this.sim.shiftIndex, false);
      });
      this.btnSummaryNext.addEventListener("click", () => {
        this.sound.play("ui_click");
        const nextIdx = this.sim.shiftIndex + 1;
        if (nextIdx < SHIFTS.length && this.sim.efficiency >= 60) {
          this.startShift(nextIdx, false);
        } else {
          this.returnToTitle();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (e.code === "KeyM") {
          this.sound.toggleMute();
          this.updateMuteUI();
          return;
        }
        if (e.code === "KeyH" && this.sim.screen === "playing") {
          this.openConceptModal(CONCEPTS.spc_basics);
          return;
        }
        if (this.sim.screen === "concept") {
          if (e.code === "Space" || e.code === "Enter" || e.code === "Escape") {
            e.preventDefault();
            this.closeConceptModal();
          }
          return;
        }
        if (this.sim.screen === "calibrating") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.sim.attemptValveLock();
            this.processSimEvents();
          }
          return;
        }
        if (this.sim.screen === "playing") {
          if (e.code === "Digit1") {
            e.preventDefault();
            this.sim.triggerCalibrate(0);
            this.processSimEvents();
          } else if (e.code === "Digit2" && this.sim.lines.length > 1) {
            e.preventDefault();
            this.sim.triggerCalibrate(1);
            this.processSimEvents();
          } else if (e.code === "Space") {
            e.preventDefault();
            const targetIdx = this.findMostUrgentLine();
            this.sim.triggerCalibrate(targetIdx);
            this.processSimEvents();
          }
        }
      });
    }
    findMostUrgentLine() {
      const breachIdx = this.sim.lines.findIndex((l) => l.status === "breach");
      if (breachIdx >= 0) return breachIdx;
      const warnIdx = this.sim.lines.findIndex((l) => l.status === "warning");
      if (warnIdx >= 0) return warnIdx;
      return 0;
    }
    startShift(shiftIndex, runTutorial) {
      this.titleOverlay.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.calibrationModal.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.sim.startShift(shiftIndex, runTutorial);
      const isDual = this.sim.lines.length > 1;
      this.linesGrid.classList.toggle("single-line", !isDual);
      this.linesGrid.classList.toggle("dual-line", isDual);
      this.lineCards[1].classList.toggle("hidden", !isDual);
      this.syncTutorialBanner();
      this.syncHud();
      const conceptId = this.sim.currentShift.introConceptId;
      if (conceptId && CONCEPTS[conceptId] && !this.save.seenConcepts.includes(conceptId)) {
        this.save.seenConcepts.push(conceptId);
        this.persistSave();
        this.openConceptModal(CONCEPTS[conceptId]);
      }
    }
    returnToTitle() {
      this.summaryModal.classList.add("hidden");
      this.tutorialBanner.classList.add("hidden");
      this.hudBar.classList.add("hidden");
      this.linesGrid.classList.add("single-line");
      this.linesGrid.classList.remove("dual-line");
      this.lineCards[1].classList.add("hidden");
      this.sim.initTitleDemo();
      this.updateTitleMetrics();
      this.titleOverlay.classList.remove("hidden");
    }
    openConceptModal(concept) {
      if (this.sim.screen === "playing" || this.sim.screen === "title") {
        this.conceptReturnScreen = this.sim.screen;
      }
      this.sim.screen = "concept";
      this.conceptBadge.textContent = concept.badge;
      this.conceptTitle.textContent = concept.title;
      this.conceptBody.innerHTML = concept.paragraphs.map((p) => `<p>${p}</p>`).join("");
      this.conceptTip.textContent = concept.tip;
      this.conceptModal.classList.remove("hidden");
    }
    closeConceptModal() {
      this.conceptModal.classList.add("hidden");
      this.sim.screen = this.conceptReturnScreen;
    }
    syncTutorialBanner() {
      if (!this.sim.tutorialActive || this.sim.screen === "title" || this.sim.screen === "summary") {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      const step = TUTORIAL_STEPS[this.sim.tutorialStepIndex];
      if (!step) {
        this.tutorialBanner.classList.add("hidden");
        return;
      }
      this.tutorialBanner.classList.remove("hidden");
      this.tutorialStepPill.textContent = step.pill;
      this.tutorialTitle.textContent = step.title;
      this.tutorialBody.textContent = step.body;
      this.tutorialActionHint.textContent = step.actionHint;
      if (step.waitForAction === "calibrate") {
        this.btnTutorialNext.classList.add("hidden");
      } else {
        this.btnTutorialNext.classList.remove("hidden");
        this.btnTutorialNext.textContent = this.sim.tutorialStepIndex === 3 ? "START WATCH" : "NEXT";
      }
    }
    syncCalibrationModal() {
      const cal = this.sim.calibration;
      if (this.sim.screen !== "calibrating" || !cal.active) {
        this.calibrationModal.classList.add("hidden");
        return;
      }
      this.calibrationModal.classList.remove("hidden");
      const line = this.sim.lines[cal.lineIndex];
      this.calModeBadge.textContent = cal.isEmergency ? "EMERGENCY INTERLOCK" : "PREVENTIVE CALIBRATION";
      this.calModeBadge.className = `badge ${cal.isEmergency ? "badge-red" : "badge-sky"}`;
      this.calLineTitle.textContent = `${line?.config.code ?? "LINE A"} \xB7 SENSOR VALVE LOCK`;
      this.calTimerVal.textContent = `${cal.timeRemaining.toFixed(1)}s`;
      this.calTimerVal.style.color = cal.timeRemaining <= 3.5 ? "#ef4444" : "#f59e0b";
      this.calRootCausePanel.classList.toggle("hidden", !cal.rootCausePending);
      this.calDialStage.style.opacity = cal.rootCausePending ? "0.35" : "1";
      this.btnValveLock.disabled = cal.rootCausePending;
      this.calFeedback.textContent = cal.feedbackText;
      this.calFeedback.style.color = cal.feedbackTone === "good" ? "#34d399" : cal.feedbackTone === "bad" ? "#f87171" : "#9bb1c9";
      const pips = this.calValvesIndicator.querySelectorAll(".valve-pip");
      pips.forEach((pip, idx) => {
        pip.classList.toggle("hidden", idx >= cal.totalValves);
        pip.classList.toggle("locked", idx < cal.lockedValves);
        pip.classList.toggle("active", idx === cal.lockedValves);
      });
    }
    openSummaryModal(passed) {
      const shift = this.sim.currentShift;
      const eff = Math.round(this.sim.efficiency);
      if (passed) {
        this.save.bestEfficiency = Math.max(this.save.bestEfficiency, eff);
        this.save.shiftsCleared = Math.max(this.save.shiftsCleared, this.sim.shiftIndex + 1);
        this.persistSave();
      }
      const grade = !passed ? "F" : eff >= 95 ? "S" : eff >= 85 ? "A" : eff >= 72 ? "B" : "C";
      this.summaryBadge.textContent = passed ? "SHIFT COMPLETE" : "EFFICIENCY CRITICAL";
      this.summaryBadge.className = `badge ${passed ? "badge-emerald" : "badge-red"}`;
      this.summaryTitle.textContent = passed ? `${shift.badge}: ${shift.name} Cleared!` : `${shift.badge} Halted \u2014 Too Much Scrap`;
      this.summaryGrade.textContent = grade;
      this.summaryGrade.style.borderColor = passed ? "#2dd4bf" : "#ef4444";
      this.summaryGrade.style.color = passed ? "#2dd4bf" : "#ef4444";
      this.summaryTakeaway.textContent = passed ? shift.takeaway : "Control limit breaches scrapped too many batches. Watch for trends early and lock the calibration valves before parts cross the red lines!";
      this.sumEff.textContent = `${eff}%`;
      this.sumSaved.textContent = `${this.sim.batchesSaved}`;
      this.sumScrap.textContent = `${this.sim.scrapRejected}`;
      this.sumFalse.textContent = `${this.sim.falseAlarms}`;
      const hasNext = passed && this.sim.shiftIndex + 1 < SHIFTS.length;
      this.btnSummaryNext.textContent = hasNext ? `NEXT: SHIFT ${this.sim.shiftIndex + 2}` : "MAIN CONSOLE";
      this.summaryModal.classList.remove("hidden");
    }
    showToast(text, tone = "warn") {
      const el = document.createElement("div");
      el.className = `toast toast-${tone}`;
      el.textContent = text;
      this.toastContainer.appendChild(el);
      window.setTimeout(() => {
        el.remove();
      }, 3e3);
    }
    processSimEvents() {
      const events = this.sim.drainEvents();
      for (const ev of events) {
        switch (ev.type) {
          case "tick":
            this.sound.play("tick", { volume: 0.25 });
            break;
          case "warn":
            this.sound.play("warn", { volume: 0.55 });
            break;
          case "breach":
            this.sound.play("scrap", { volume: 0.7 });
            if (ev.message) this.showToast(ev.message, "bad");
            break;
          case "false_alarm":
            this.sound.play("false_alarm", { volume: 0.6 });
            if (ev.message) this.showToast(ev.message, "warn");
            if (!this.sim.tutorialActive && !this.save.seenConcepts.includes("false_alarm")) {
              this.save.seenConcepts.push("false_alarm");
              this.persistSave();
              this.openConceptModal(CONCEPTS.false_alarm);
            }
            break;
          case "cal_open":
            this.sound.play("ui_click");
            this.syncCalibrationModal();
            break;
          case "cal_valve_lock":
            this.sound.play("valve_lock", { rate: ev.bullseye ? 1.18 : 1 });
            this.syncCalibrationModal();
            break;
          case "cal_valve_miss":
            this.sound.play("valve_miss");
            this.syncCalibrationModal();
            break;
          case "cal_success":
            this.sound.play("calibrate_ok");
            this.syncCalibrationModal();
            if (ev.message) this.showToast(ev.message, "good");
            break;
          case "cal_fail":
            this.sound.play("scrap");
            this.syncCalibrationModal();
            if (ev.message) this.showToast(ev.message, "bad");
            break;
          case "tutorial_step":
            this.syncTutorialBanner();
            break;
          case "shift_complete": {
            const passed = this.sim.efficiency >= 60;
            this.sound.play(passed ? "shift_clear" : "scrap");
            this.openSummaryModal(passed);
            break;
          }
          case "game_over":
            this.sound.play("scrap");
            this.openSummaryModal(false);
            break;
        }
      }
    }
    syncHud() {
      const shift = this.sim.currentShift;
      const rem = Math.max(0, shift.durationSec - this.sim.shiftTimeElapsed);
      const mins = Math.floor(rem / 60);
      const secs = Math.floor(rem % 60);
      this.hudShiftBadge.textContent = shift.badge;
      this.hudShiftName.textContent = shift.name;
      this.hudTimer.textContent = this.sim.tutorialActive ? "GUIDED" : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      const pct = this.sim.tutorialActive ? 0 : this.sim.shiftTimeElapsed / shift.durationSec * 100;
      this.hudProgressFill.style.width = `${Math.min(100, pct)}%`;
      const eff = Math.round(this.sim.efficiency);
      this.hudEfficiency.textContent = `${eff}%`;
      this.hudEfficiency.className = `stat-value mono ${eff >= 80 ? "text-teal" : eff >= 60 ? "text-amber" : "text-red"}`;
      this.hudSaved.textContent = `${this.sim.batchesSaved}`;
      this.hudScrap.textContent = `${this.sim.scrapRejected}`;
      this.sim.lines.forEach((line, idx) => {
        const card = this.lineCards[idx];
        const led = this.lineLeds[idx];
        const tag = this.lineStatuses[idx];
        const valEl = this.lineLastVals[idx];
        const hintEl = this.lineHints[idx];
        const btn = this.btnCalibrates[idx];
        if (!card) return;
        card.classList.toggle("state-warning", line.status === "warning");
        card.classList.toggle("state-breach", line.status === "breach");
        led.className = `status-led led-${line.status}`;
        tag.className = `status-tag tag-${line.status}`;
        tag.textContent = line.status === "breach" ? "LIMIT BREACH" : line.status === "warning" ? "DRIFT WATCH" : "NOMINAL";
        const last = line.points[line.points.length - 1];
        if (last) {
          valEl.textContent = `${last.actualValue.toFixed(2)} mm`;
        }
        if (line.status === "breach") {
          hintEl.textContent = "Control limit breached! Calibrate immediately to stop scrap!";
          hintEl.style.color = "#fca5a5";
        } else if (line.status === "warning") {
          hintEl.textContent = "Process trending outside normal noise \u2014 preventive calibration advised!";
          hintEl.style.color = "#fcd34d";
        } else {
          hintEl.textContent = "Normal random variation within \xB11\u03C3\u20132\u03C3 tolerance bands";
          hintEl.style.color = "#9bb1c9";
        }
        btn.classList.toggle("urgent", line.status === "warning");
        btn.classList.toggle("critical", line.status === "breach");
      });
    }
    updateMuteUI() {
      const muted = this.sound.isMuted();
      this.muteIcon.textContent = muted ? "\u2715" : "\u266A";
      this.btnMute.setAttribute("aria-pressed", String(muted));
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const confirmPressed = Boolean(pad.buttons[0]?.pressed);
      if (confirmPressed && !this.prevGamepadConfirm) {
        if (this.sim.screen === "calibrating") {
          this.sim.attemptValveLock();
          this.processSimEvents();
        } else if (this.sim.screen === "playing") {
          this.sim.triggerCalibrate(this.findMostUrgentLine());
          this.processSimEvents();
        } else if (this.sim.screen === "concept") {
          this.closeConceptModal();
        }
      }
      this.prevGamepadConfirm = confirmPressed;
    }
    renderFrame() {
      for (let i = 0; i < this.sim.lines.length; i++) {
        renderLineChart(this.lineCanvases[i], this.sim.lines[i], this.elapsedSec);
      }
      if (this.sim.screen === "calibrating" && this.sim.calibration.active) {
        this.syncCalibrationModal();
        renderValveDial(this.valveCanvas, this.sim.calibration);
      }
    }
    loop = (nowMs) => {
      const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      this.elapsedSec += dt;
      this.pollGamepad();
      this.sim.step(dt);
      this.processSimEvents();
      this.syncHud();
      this.renderFrame();
      this.rafId = requestAnimationFrame(this.loop);
    };
    registerWindowHandle() {
      const app2 = this;
      window.game = {
        get state() {
          return app2.sim.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app2.elapsedSec += dt;
            app2.sim.step(dt);
            app2.processSimEvents();
          }
          app2.syncHud();
          app2.renderFrame();
        },
        pause() {
          app2.sim.paused = true;
        },
        resume() {
          app2.sim.paused = false;
        },
        startShift(shiftIndex = 0, skipTutorial = false) {
          app2.startShift(shiftIndex, !skipTutorial);
        },
        triggerCalibrate(lineIndex = 0) {
          app2.sim.triggerCalibrate(lineIndex);
          app2.processSimEvents();
          app2.syncCalibrationModal();
          app2.renderFrame();
        },
        attemptValveLock() {
          app2.sim.attemptValveLock();
          app2.processSimEvents();
          app2.syncCalibrationModal();
          app2.renderFrame();
        }
      };
    }
  };
  var app = new ControlLimitWatchApp();
  app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvcmVuZGVyZXIudHMiLCAiLi4vc3JjL3NoaWZ0cy50cyIsICIuLi9zcmMvc2ltdWxhdGlvbi50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICd0aWNrJ1xuICB8ICd3YXJuJ1xuICB8ICd2YWx2ZV9sb2NrJ1xuICB8ICd2YWx2ZV9taXNzJ1xuICB8ICdjYWxpYnJhdGVfb2snXG4gIHwgJ2ZhbHNlX2FsYXJtJ1xuICB8ICdzY3JhcCdcbiAgfCAnc2hpZnRfY2xlYXInXG4gIHwgJ3VpX2NsaWNrJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2NvbnRyb2xfcm9vbS5tcDMnLFxuICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gIHdhcm46ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm4ud2F2JyxcbiAgdmFsdmVfbG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfdmFsdmVfbG9jay53YXYnLFxuICB2YWx2ZV9taXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF92YWx2ZV9taXNzLndhdicsXG4gIGNhbGlicmF0ZV9vazogJ2Fzc2V0cy9hdWRpby9zZnhfY2FsaWJyYXRlX29rLndhdicsXG4gIGZhbHNlX2FsYXJtOiAnYXNzZXRzL2F1ZGlvL3NmeF9mYWxzZV9hbGFybS53YXYnLFxuICBzY3JhcDogJ2Fzc2V0cy9hdWRpby9zZnhfc2NyYXAud2F2JyxcbiAgc2hpZnRfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3NoaWZ0X2NsZWFyLndhdicsXG4gIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF91aV9jbGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFNvdW5kQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY2x3X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBkZWNvZGUgY2FuIGdyYWNlZnVsbHkgZGVncmFkZSBpbiBoZWFkbGVzcy9tdXRlZCBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ2FsaWJyYXRpb25TdGF0ZSwgUHJvZHVjdGlvbkxpbmVTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBwcmVwYXJlQ2FudmFzKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpOiB7IGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEOyB3OiBudW1iZXI7IGg6IG51bWJlciB9IHwgbnVsbCB7XG4gIGNvbnN0IHJlY3QgPSBjYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gIGlmIChyZWN0LndpZHRoIDwgMTAgfHwgcmVjdC5oZWlnaHQgPCAxMCkgcmV0dXJuIG51bGw7XG4gIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICBjb25zdCB0YXJnZXRXID0gTWF0aC5yb3VuZChyZWN0LndpZHRoICogZHByKTtcbiAgY29uc3QgdGFyZ2V0SCA9IE1hdGgucm91bmQocmVjdC5oZWlnaHQgKiBkcHIpO1xuICBpZiAoY2FudmFzLndpZHRoICE9PSB0YXJnZXRXIHx8IGNhbnZhcy5oZWlnaHQgIT09IHRhcmdldEgpIHtcbiAgICBjYW52YXMud2lkdGggPSB0YXJnZXRXO1xuICAgIGNhbnZhcy5oZWlnaHQgPSB0YXJnZXRIO1xuICB9XG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICBpZiAoIWN0eCkgcmV0dXJuIG51bGw7XG4gIGN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICByZXR1cm4geyBjdHgsIHc6IHJlY3Qud2lkdGgsIGg6IHJlY3QuaGVpZ2h0IH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJMaW5lQ2hhcnQoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgbGluZTogUHJvZHVjdGlvbkxpbmVTdGF0ZSwgdGltZVNlYzogbnVtYmVyKTogdm9pZCB7XG4gIGNvbnN0IHByZXBhcmVkID0gcHJlcGFyZUNhbnZhcyhjYW52YXMpO1xuICBpZiAoIXByZXBhcmVkKSByZXR1cm47XG4gIGNvbnN0IHsgY3R4LCB3LCBoIH0gPSBwcmVwYXJlZDtcblxuICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gIC8vIFNwbGl0IGNhbnZhczogVG9wIDI0JSBpcyAyRCBUb3AtRG93biBGYWN0b3J5IENvbnZleW9yIFRlbGVtZXRyeSwgQm90dG9tIDc2JSBpcyBMaXZlIFNQQyBDaGFydFxuICBjb25zdCBjb252ZXlvckggPSBNYXRoLm1heCgzOCwgTWF0aC5taW4oNjIsIE1hdGgucm91bmQoaCAqIDAuMjQpKSk7XG4gIGNvbnN0IGNoYXJ0VG9wID0gY29udmV5b3JIICsgNjtcbiAgY29uc3QgY2hhcnRCb3R0b20gPSBoIC0gMTI7XG4gIGNvbnN0IGNoYXJ0TGVmdCA9IE1hdGgubWF4KDU4LCBNYXRoLm1pbig3NiwgdyAqIDAuMTIpKTtcbiAgY29uc3QgY2hhcnRSaWdodCA9IHcgLSAxNjtcbiAgY29uc3QgY2hhcnRXID0gTWF0aC5tYXgoNDAsIGNoYXJ0UmlnaHQgLSBjaGFydExlZnQpO1xuICBjb25zdCBjaGFydEggPSBNYXRoLm1heCg2MCwgY2hhcnRCb3R0b20gLSBjaGFydFRvcCk7XG5cbiAgLy8gMS4gRHJhdyBUb3AtRG93biBDb252ZXlvciBCZWx0IFRlbGVtZXRyeSBTdHJpcFxuICBkcmF3Q29udmV5b3JTdHJpcChjdHgsIHcsIGNvbnZleW9ySCwgbGluZSwgdGltZVNlYyk7XG5cbiAgLy8gMi4gRHJhdyBMaXZlIFNQQyBDaGFydFxuICBjb25zdCBtYXhTaWdtYURpc3BsYXkgPSAzLjg7XG4gIGNvbnN0IHNpZ21hVG9ZID0gKHM6IG51bWJlcik6IG51bWJlciA9PiB7XG4gICAgY29uc3Qgbm9ybSA9IChtYXhTaWdtYURpc3BsYXkgLSBzKSAvIChtYXhTaWdtYURpc3BsYXkgKiAyKTtcbiAgICByZXR1cm4gY2hhcnRUb3AgKyBub3JtICogY2hhcnRIO1xuICB9O1xuXG4gIC8vIFNoYWRlZCBUb2xlcmFuY2UgQmFuZHNcbiAgY29uc3QgeVRvcCA9IGNoYXJ0VG9wO1xuICBjb25zdCB5VWNsID0gc2lnbWFUb1koMy4wKTtcbiAgY29uc3QgeVBsdXMyID0gc2lnbWFUb1koMi4wKTtcbiAgY29uc3QgeVBsdXMxID0gc2lnbWFUb1koMS4wKTtcbiAgY29uc3QgeVplcm8gPSBzaWdtYVRvWSgwLjApO1xuICBjb25zdCB5TWludXMxID0gc2lnbWFUb1koLTEuMCk7XG4gIGNvbnN0IHlNaW51czIgPSBzaWdtYVRvWSgtMi4wKTtcbiAgY29uc3QgeUxjbCA9IHNpZ21hVG9ZKC0zLjApO1xuICBjb25zdCB5Qm90ID0gY2hhcnRCb3R0b207XG5cbiAgLy8gQnJlYWNoIHpvbmVzIChyZWQgdGludCBvdXRzaWRlICstMyBzaWdtYSlcbiAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIzOSwgNjgsIDY4LCAwLjEzKSc7XG4gIGN0eC5maWxsUmVjdChjaGFydExlZnQsIHlUb3AsIGNoYXJ0VywgeVVjbCAtIHlUb3ApO1xuICBjdHguZmlsbFJlY3QoY2hhcnRMZWZ0LCB5TGNsLCBjaGFydFcsIHlCb3QgLSB5TGNsKTtcblxuICAvLyBXYXRjaCB6b25lcyAoYW1iZXIgdGludCBiZXR3ZWVuICstMiBhbmQgKy0zIHNpZ21hKVxuICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjA4KSc7XG4gIGN0eC5maWxsUmVjdChjaGFydExlZnQsIHlVY2wsIGNoYXJ0VywgeVBsdXMyIC0geVVjbCk7XG4gIGN0eC5maWxsUmVjdChjaGFydExlZnQsIHlNaW51czIsIGNoYXJ0VywgeUxjbCAtIHlNaW51czIpO1xuXG4gIC8vIFNhZmUgaW5uZXIgYmFuZCAoZW1lcmFsZCB0aW50IGluc2lkZSArLTEgc2lnbWEpXG4gIGN0eC5maWxsU3R5bGUgPSAncmdiYSg0NSwgMjEyLCAxOTEsIDAuMDcpJztcbiAgY3R4LmZpbGxSZWN0KGNoYXJ0TGVmdCwgeVBsdXMxLCBjaGFydFcsIHlNaW51czEgLSB5UGx1czEpO1xuXG4gIC8vIFN1YnRsZSB2ZXJ0aWNhbCBncmlkIGxpbmVzXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDUxLCA3OCwgMTEyLCAwLjI4KSc7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBjb25zdCBjb2xzID0gNztcbiAgZm9yIChsZXQgYyA9IDA7IGMgPD0gY29sczsgYysrKSB7XG4gICAgY29uc3QgZ3ggPSBjaGFydExlZnQgKyAoYyAvIGNvbHMpICogY2hhcnRXO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGd4LCB5VG9wKTtcbiAgICBjdHgubGluZVRvKGd4LCB5Qm90KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICAvLyBIb3Jpem9udGFsIFJlZmVyZW5jZSBMaW5lc1xuICAvLyArLTIgc2lnbWEgZG90dGVkIGFtYmVyIGd1aWRlc1xuICBjdHguc2F2ZSgpO1xuICBjdHguc2V0TGluZURhc2goWzQsIDVdKTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjQ1LCAxNTgsIDExLCAwLjQyKSc7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBmb3IgKGNvbnN0IHkgb2YgW3lQbHVzMiwgeU1pbnVzMl0pIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjaGFydExlZnQsIHkpO1xuICAgIGN0eC5saW5lVG8oY2hhcnRSaWdodCwgeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG4gIGN0eC5yZXN0b3JlKCk7XG5cbiAgLy8gVGFyZ2V0IGNlbnRlciBsaW5lIChkYXNoZWQgdGVhbClcbiAgY3R4LnNhdmUoKTtcbiAgY3R4LnNldExpbmVEYXNoKFs2LCA0XSk7XG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQ1LCAyMTIsIDE5MSwgMC43MiknO1xuICBjdHgubGluZVdpZHRoID0gMS41O1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8oY2hhcnRMZWZ0LCB5WmVybyk7XG4gIGN0eC5saW5lVG8oY2hhcnRSaWdodCwgeVplcm8pO1xuICBjdHguc3Ryb2tlKCk7XG4gIGN0eC5yZXN0b3JlKCk7XG5cbiAgLy8gVUNMICYgTENMIHNvbGlkIHJlZCBjb250cm9sIGxpbWl0IGxpbmVzXG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjZWY0NDQ0JztcbiAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gIGZvciAoY29uc3QgeSBvZiBbeVVjbCwgeUxjbF0pIHtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjaGFydExlZnQsIHkpO1xuICAgIGN0eC5saW5lVG8oY2hhcnRSaWdodCwgeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gTGVmdCBBeGlzIExhYmVsc1xuICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuXG4gIGN0eC5maWxsU3R5bGUgPSAnI2Y4NzE3MSc7XG4gIGN0eC5maWxsVGV4dCgnVUNMICszXHUwM0MzJywgY2hhcnRMZWZ0IC0gNywgeVVjbCk7XG4gIGN0eC5maWxsVGV4dCgnTENMIC0zXHUwM0MzJywgY2hhcnRMZWZ0IC0gNywgeUxjbCk7XG5cbiAgY3R4LmZpbGxTdHlsZSA9ICcjZmJiZjI0JztcbiAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgY3R4LmZpbGxUZXh0KCcrMlx1MDNDMycsIGNoYXJ0TGVmdCAtIDcsIHlQbHVzMik7XG4gIGN0eC5maWxsVGV4dCgnLTJcdTAzQzMnLCBjaGFydExlZnQgLSA3LCB5TWludXMyKTtcblxuICBjdHguZmlsbFN0eWxlID0gJyMyZGQ0YmYnO1xuICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICBjdHguZmlsbFRleHQoJ1RBUkdFVCcsIGNoYXJ0TGVmdCAtIDcsIHlaZXJvKTtcblxuICAvLyBQbG90IERhdGEgUG9pbnRzICYgUG9seWxpbmVcbiAgY29uc3QgcHRzID0gbGluZS5wb2ludHM7XG4gIGlmIChwdHMubGVuZ3RoID4gMCkge1xuICAgIGNvbnN0IHNsb3RDb3VudCA9IDI4O1xuICAgIGNvbnN0IHN0ZXBYID0gY2hhcnRXIC8gKHNsb3RDb3VudCAtIDEpO1xuICAgIGNvbnN0IHN0YXJ0U2xvdCA9IHNsb3RDb3VudCAtIHB0cy5sZW5ndGg7XG5cbiAgICAvLyBQb2x5bGluZSBnbG93XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9XG4gICAgICBsaW5lLnN0YXR1cyA9PT0gJ2JyZWFjaCdcbiAgICAgICAgPyAnI2Y4NzE3MSdcbiAgICAgICAgOiBsaW5lLnN0YXR1cyA9PT0gJ3dhcm5pbmcnXG4gICAgICAgICAgPyAnI2ZiYmYyNCdcbiAgICAgICAgICA6ICcjMzhiZGY4JztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgcHRzLmZvckVhY2goKHAsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgcHggPSBjaGFydExlZnQgKyAoc3RhcnRTbG90ICsgaWR4KSAqIHN0ZXBYO1xuICAgICAgY29uc3QgcHkgPSBzaWdtYVRvWShNYXRoLm1heCgtbWF4U2lnbWFEaXNwbGF5ICsgMC4xNSwgTWF0aC5taW4obWF4U2lnbWFEaXNwbGF5IC0gMC4xNSwgcC5zaWdtYSkpKTtcbiAgICAgIGlmIChpZHggPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgIH0pO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gSW5kaXZpZHVhbCBub2Rlc1xuICAgIHB0cy5mb3JFYWNoKChwLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHB4ID0gY2hhcnRMZWZ0ICsgKHN0YXJ0U2xvdCArIGlkeCkgKiBzdGVwWDtcbiAgICAgIGNvbnN0IHB5ID0gc2lnbWFUb1koTWF0aC5tYXgoLW1heFNpZ21hRGlzcGxheSArIDAuMTUsIE1hdGgubWluKG1heFNpZ21hRGlzcGxheSAtIDAuMTUsIHAuc2lnbWEpKSk7XG4gICAgICBjb25zdCBpc0xhc3QgPSBpZHggPT09IHB0cy5sZW5ndGggLSAxO1xuXG4gICAgICBpZiAocC5icmVhY2gpIHtcbiAgICAgICAgLy8gUHVsc2luZyByZWQgYnJlYWNoIHJpbmdcbiAgICAgICAgY29uc3QgcHVsc2VSID0gaXNMYXN0ID8gOSArIE1hdGguc2luKHRpbWVTZWMgKiAxMikgKiAyLjUgOiA3LjU7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhweCwgcHksIHB1bHNlUiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjM5LCA2OCwgNjgsIDAuMzIpJztcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhweCwgcHksIGlzTGFzdCA/IDUuMiA6IDMuOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHAuYnJlYWNoID8gJyNlZjQ0NDQnIDogcC53YXJuaW5nID8gJyNmNTllMGInIDogJyMyZGQ0YmYnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc0xhc3QgPyAyIDogMS4yO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMwYjEzMWYnO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgLy8gQ2FsaWJyYXRlZCBTd2VlcCBGbGFzaFxuICBpZiAobGluZS5qdXN0Q2FsaWJyYXRlZEZsYXNoID4gMCkge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDUyLCAyMTEsIDE1MywgJHtsaW5lLmp1c3RDYWxpYnJhdGVkRmxhc2ggKiAwLjIyfSlgO1xuICAgIGN0eC5maWxsUmVjdChjaGFydExlZnQsIHlUb3AsIGNoYXJ0VywgY2hhcnRIKTtcbiAgICBjdHguZm9udCA9ICc3MDAgMTVweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxNjcsIDI0MywgMjA4LCAke01hdGgubWluKDEsIGxpbmUuanVzdENhbGlicmF0ZWRGbGFzaCAqIDEuNCl9KWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoJ1NFTlNPUiBDQUxJQlJBVEVEIFx1MDBCNyBQUk9DRVNTIENFTlRFUkVEJywgY2hhcnRMZWZ0ICsgY2hhcnRXIC8gMiwgeVplcm8gLSAxOCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuXG5mdW5jdGlvbiBkcmF3Q29udmV5b3JTdHJpcChcbiAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gIHc6IG51bWJlcixcbiAgaDogbnVtYmVyLFxuICBsaW5lOiBQcm9kdWN0aW9uTGluZVN0YXRlLFxuICB0aW1lU2VjOiBudW1iZXIsXG4pOiB2b2lkIHtcbiAgLy8gRmxvb3IgcGxhdGUgYmFja2dyb3VuZFxuICBjdHguZmlsbFN0eWxlID0gJyMwZTE3MjYnO1xuICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgLy8gQm90dG9tIHNlcGFyYXRvciBib3JkZXJcbiAgY3R4LnN0cm9rZVN0eWxlID0gJyMyMzM1NGQnO1xuICBjdHgubGluZVdpZHRoID0gMTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKDAsIGggLSAwLjUpO1xuICBjdHgubGluZVRvKHcsIGggLSAwLjUpO1xuICBjdHguc3Ryb2tlKCk7XG5cbiAgY29uc3QgYmVsdFkgPSBNYXRoLnJvdW5kKGggKiAwLjIyKTtcbiAgY29uc3QgYmVsdEggPSBNYXRoLnJvdW5kKGggKiAwLjU2KTtcblxuICAvLyBDb252ZXlvciBiZWx0IHRyYWNrXG4gIGN0eC5maWxsU3R5bGUgPSAnIzE4MjQzNic7XG4gIGN0eC5maWxsUmVjdCgwLCBiZWx0WSwgdywgYmVsdEgpO1xuXG4gIC8vIE1vdmluZyBiZWx0IHNsYXRzXG4gIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMTYpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gIGNvbnN0IHNsYXRTcGFjaW5nID0gMjY7XG4gIGNvbnN0IG9mZnNldFB4ID0gbGluZS5iZWx0T2Zmc2V0ICogc2xhdFNwYWNpbmc7XG4gIGZvciAobGV0IHggPSAtc2xhdFNwYWNpbmcgKyBvZmZzZXRQeDsgeCA8IHcgKyBzbGF0U3BhY2luZzsgeCArPSBzbGF0U3BhY2luZykge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHgsIGJlbHRZICsgMik7XG4gICAgY3R4LmxpbmVUbyh4LCBiZWx0WSArIGJlbHRIIC0gMik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gUmFpbHNcbiAgY3R4LmZpbGxTdHlsZSA9ICcjMmM0MTVlJztcbiAgY3R4LmZpbGxSZWN0KDAsIGJlbHRZIC0gMiwgdywgMik7XG4gIGN0eC5maWxsUmVjdCgwLCBiZWx0WSArIGJlbHRILCB3LCAyKTtcblxuICAvLyBMZWZ0IE1hY2hpbmUgSGVhZCAodmlicmF0ZXMgc3VidGx5IGlmIGRyaWZ0aW5nL2JyZWFjaGluZylcbiAgY29uc3QgdmliID1cbiAgICBsaW5lLnN0YXR1cyA9PT0gJ2JyZWFjaCdcbiAgICAgID8gTWF0aC5zaW4odGltZVNlYyAqIDQ1KSAqIDJcbiAgICAgIDogbGluZS5zdGF0dXMgPT09ICd3YXJuaW5nJ1xuICAgICAgICA/IE1hdGguc2luKHRpbWVTZWMgKiAyNCkgKiAxXG4gICAgICAgIDogMDtcbiAgY3R4LmZpbGxTdHlsZSA9ICcjMWYzMDQ3JztcbiAgY3R4LmZpbGxSZWN0KDAsIDMgKyB2aWIsIDQ0LCBoIC0gNik7XG4gIGN0eC5zdHJva2VTdHlsZSA9IGxpbmUuc3RhdHVzID09PSAnYnJlYWNoJyA/ICcjZWY0NDQ0JyA6IGxpbmUuc3RhdHVzID09PSAnd2FybmluZycgPyAnI2Y1OWUwYicgOiAnIzM4YmRmOCc7XG4gIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gIGN0eC5zdHJva2VSZWN0KDEsIDQgKyB2aWIsIDQyLCBoIC0gOCk7XG5cbiAgY3R4LmZpbGxTdHlsZSA9ICcjY2JkNWUxJztcbiAgY3R4LmZvbnQgPSAnNzAwIDlweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgY3R4LmZpbGxUZXh0KGxpbmUuY29uZmlnLnBhcnRTaGFwZSA9PT0gJ2dlYXInID8gJ01JTEwnIDogJ0xBVEhFJywgMjIsIGggLyAyICsgdmliKTtcblxuICAvLyBTY3JhcCBDaHV0ZSBJbmRpY2F0b3Igb24gcmlnaHQtbWlkXG4gIGNvbnN0IGNodXRlWCA9IHcgKiAwLjY4O1xuICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjM5LCA2OCwgNjgsIDAuMTQpJztcbiAgY3R4LmZpbGxSZWN0KGNodXRlWCAtIDE4LCBiZWx0WSArIGJlbHRILCAzNiwgaCAtIChiZWx0WSArIGJlbHRIKSk7XG4gIGN0eC5maWxsU3R5bGUgPSAnI2Y4NzE3MSc7XG4gIGN0eC5mb250ID0gJzcwMCA4cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgY3R4LmZpbGxUZXh0KCdTQ1JBUCcsIGNodXRlWCwgaCAtIDUpO1xuXG4gIC8vIE1hY2hpbmVkIFBhcnRzIG9uIENvbnZleW9yXG4gIGNvbnN0IG1pZFkgPSBiZWx0WSArIGJlbHRIIC8gMjtcbiAgZm9yIChjb25zdCBwYXJ0IG9mIGxpbmUucGFydHMpIHtcbiAgICBjb25zdCBweCA9IDQ4ICsgcGFydC54ICogKHcgLSA2NCk7XG4gICAgY29uc3QgcHkgPSBtaWRZICsgcGFydC5zY3JhcERyb3AgKiAoaCAqIDAuNDUpO1xuICAgIGNvbnN0IGNvbG9yID1cbiAgICAgIHBhcnQuc3RhdHVzID09PSAnc2NyYXAnXG4gICAgICAgID8gJyNlZjQ0NDQnXG4gICAgICAgIDogcGFydC5zdGF0dXMgPT09ICd3YXJuJ1xuICAgICAgICAgID8gJyNmNTllMGInXG4gICAgICAgICAgOiBwYXJ0LnN0YXR1cyA9PT0gJ2dvb2QnXG4gICAgICAgICAgICA/ICcjMzRkMzk5J1xuICAgICAgICAgICAgOiAnIzk0YTNiOCc7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUocHgsIHB5KTtcbiAgICBpZiAobGluZS5jb25maWcucGFydFNoYXBlID09PSAnZ2VhcicpIHtcbiAgICAgIC8vIFRvcC1kb3duIHByZWNpc2lvbiBnZWFyXG4gICAgICBjdHguZmlsbFN0eWxlID0gY29sb3I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKDAsIDAsIE1hdGgubWluKDksIGJlbHRIICogMC4zNCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwZTE3MjYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBNYXRoLm1pbigzLjUsIGJlbHRIICogMC4xNCksIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFRvcC1kb3duIHByZWNpc2lvbiBtYWNoaW5lZCBzaGFmdFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmZpbGxSZWN0KC0xMCwgLTQsIDIwLCA4KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsMjU1LDI1NSwwLjMpJztcbiAgICAgIGN0eC5maWxsUmVjdCgtOCwgLTIsIDE2LCAyKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIC8vIENlbnRlciBMYXNlciBJbnNwZWN0aW9uIFNlbnNvciBHYXRlXG4gIGNvbnN0IGdhdGVYID0gTWF0aC5yb3VuZCg0OCArIDAuNDggKiAodyAtIDY0KSk7XG4gIGNvbnN0IGxhc2VyQ29sb3IgPVxuICAgIGxpbmUuc3RhdHVzID09PSAnYnJlYWNoJ1xuICAgICAgPyAncmdiYSgyMzksIDY4LCA2OCwgMC44NSknXG4gICAgICA6IGxpbmUuc3RhdHVzID09PSAnd2FybmluZydcbiAgICAgICAgPyAncmdiYSgyNDUsIDE1OCwgMTEsIDAuODUpJ1xuICAgICAgICA6ICdyZ2JhKDQ1LCAyMTIsIDE5MSwgMC44NSknO1xuXG4gIGN0eC5zdHJva2VTdHlsZSA9IGxhc2VyQ29sb3I7XG4gIGN0eC5saW5lV2lkdGggPSAyO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8oZ2F0ZVgsIDMpO1xuICBjdHgubGluZVRvKGdhdGVYLCBoIC0gNCk7XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBTZW5zb3IgRW1pdHRlciBIb3VzaW5nc1xuICBjdHguZmlsbFN0eWxlID0gJyMyNTM5NTQnO1xuICBjdHguZmlsbFJlY3QoZ2F0ZVggLSA3LCAyLCAxNCwgNyk7XG4gIGN0eC5maWxsUmVjdChnYXRlWCAtIDcsIGggLSA5LCAxNCwgNyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZW5kZXJWYWx2ZURpYWwoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgY2FsOiBDYWxpYnJhdGlvblN0YXRlKTogdm9pZCB7XG4gIGNvbnN0IHByZXBhcmVkID0gcHJlcGFyZUNhbnZhcyhjYW52YXMpO1xuICBpZiAoIXByZXBhcmVkKSByZXR1cm47XG4gIGNvbnN0IHsgY3R4LCB3LCBoIH0gPSBwcmVwYXJlZDtcblxuICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gIGNvbnN0IHNoYWtlWCA9IGNhbC5zaGFrZVRpbWVyID4gMCA/IE1hdGguc2luKGNhbC5zaGFrZVRpbWVyICogNzUpICogNiA6IDA7XG4gIGNvbnN0IGN4ID0gdyAvIDIgKyBzaGFrZVg7XG4gIGNvbnN0IGN5ID0gaCAvIDI7XG4gIGNvbnN0IHIgPSBNYXRoLm1pbih3LCBoKSAqIDAuNDQ7XG5cbiAgLy8gT3V0ZXIgbWFjaGluZWQgc3RlZWwgaG91c2luZ1xuICBjdHguc2F2ZSgpO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMoY3gsIGN5LCByICsgOCwgMCwgTWF0aC5QSSAqIDIpO1xuICBjdHguZmlsbFN0eWxlID0gJyMxNDIwMzAnO1xuICBjdHguZmlsbCgpO1xuICBjdHgubGluZVdpZHRoID0gMztcbiAgY3R4LnN0cm9rZVN0eWxlID0gY2FsLmxvY2tGbGFzaFRpbWVyID4gMCA/ICcjMzRkMzk5JyA6ICcjMzM0ZTcwJztcbiAgY3R4LnN0cm9rZSgpO1xuXG4gIC8vIElubmVyIGRhcmsgZ2F1Z2UgZmFjZVxuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMoY3gsIGN5LCByIC0gNCwgMCwgTWF0aC5QSSAqIDIpO1xuICBjdHguZmlsbFN0eWxlID0gJyMwOTEwMWEnO1xuICBjdHguZmlsbCgpO1xuXG4gIC8vIERlZ3JlZSB0aWNrIG1hcmtzXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgMzY7IGkrKykge1xuICAgIGNvbnN0IGFuZyA9IChpIC8gMzYpICogTWF0aC5QSSAqIDI7XG4gICAgY29uc3QgbWFqb3IgPSBpICUgMyA9PT0gMDtcbiAgICBjb25zdCBpbm5lciA9IHIgLSAobWFqb3IgPyAxNiA6IDExKTtcbiAgICBjb25zdCBvdXRlciA9IHIgLSA1O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IG1ham9yID8gJ3JnYmEoMTU1LCAxNzcsIDIwMSwgMC41NSknIDogJ3JnYmEoMTA4LCAxMzIsIDE1OCwgMC4zKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IG1ham9yID8gMiA6IDE7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3ggKyBNYXRoLmNvcyhhbmcpICogaW5uZXIsIGN5ICsgTWF0aC5zaW4oYW5nKSAqIGlubmVyKTtcbiAgICBjdHgubGluZVRvKGN4ICsgTWF0aC5jb3MoYW5nKSAqIG91dGVyLCBjeSArIE1hdGguc2luKGFuZykgKiBvdXRlcik7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgLy8gR2xvd2luZyBHcmVlbiBUYXJnZXQgWm9uZSBBcmNcbiAgY29uc3QgYXJjUiA9IHIgLSAyNDtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKGN4LCBjeSwgYXJjUiwgY2FsLnRhcmdldENlbnRlciAtIGNhbC50YXJnZXRIYWxmV2lkdGgsIGNhbC50YXJnZXRDZW50ZXIgKyBjYWwudGFyZ2V0SGFsZldpZHRoKTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNTIsIDIxMSwgMTUzLCAwLjM2KSc7XG4gIGN0eC5saW5lV2lkdGggPSAyMjtcbiAgY3R4LmxpbmVDYXAgPSAnYnV0dCc7XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBPdXRlciBicmlnaHQgZWRnZSBvZiB0YXJnZXQgem9uZVxuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5hcmMoY3gsIGN5LCBhcmNSICsgMTAsIGNhbC50YXJnZXRDZW50ZXIgLSBjYWwudGFyZ2V0SGFsZldpZHRoLCBjYWwudGFyZ2V0Q2VudGVyICsgY2FsLnRhcmdldEhhbGZXaWR0aCk7XG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjMzRkMzk5JztcbiAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBQcmVjaXNpb24gQnVsbHNleWUgQ29yZSBBcmNcbiAgY29uc3QgYnVsbEhhbGYgPSBjYWwudGFyZ2V0SGFsZldpZHRoICogMC4zNjtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKGN4LCBjeSwgYXJjUiwgY2FsLnRhcmdldENlbnRlciAtIGJ1bGxIYWxmLCBjYWwudGFyZ2V0Q2VudGVyICsgYnVsbEhhbGYpO1xuICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg0NSwgMjEyLCAxOTEsIDAuODUpJztcbiAgY3R4LmxpbmVXaWR0aCA9IDE0O1xuICBjdHguc3Ryb2tlKCk7XG5cbiAgLy8gUm90YXRpbmcgTmVlZGxlXG4gIGNvbnN0IG54ID0gY3ggKyBNYXRoLmNvcyhjYWwubmVlZGxlQW5nbGUpICogKHIgLSAxMCk7XG4gIGNvbnN0IG55ID0gY3kgKyBNYXRoLnNpbihjYWwubmVlZGxlQW5nbGUpICogKHIgLSAxMCk7XG5cbiAgY3R4LnN0cm9rZVN0eWxlID0gJyNmOTczMTYnO1xuICBjdHgubGluZVdpZHRoID0gNTtcbiAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8oY3gsIGN5KTtcbiAgY3R4LmxpbmVUbyhueCwgbnkpO1xuICBjdHguc3Ryb2tlKCk7XG5cbiAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmY3ZWQnO1xuICBjdHgubGluZVdpZHRoID0gMjtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKGN4LCBjeSk7XG4gIGN0eC5saW5lVG8obngsIG55KTtcbiAgY3R4LnN0cm9rZSgpO1xuXG4gIC8vIENlbnRlciBWYWx2ZSBIdWJcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHguYXJjKGN4LCBjeSwgMTYsIDAsIE1hdGguUEkgKiAyKTtcbiAgY3R4LmZpbGxTdHlsZSA9ICcjMWUyZjQ1JztcbiAgY3R4LmZpbGwoKTtcbiAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJyMzOGJkZjgnO1xuICBjdHguc3Ryb2tlKCk7XG5cbiAgY3R4LmZpbGxTdHlsZSA9ICcjZTJlOGYwJztcbiAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gIGN0eC5maWxsVGV4dChgJHtjYWwubG9ja2VkVmFsdmVzfS8ke2NhbC50b3RhbFZhbHZlc31gLCBjeCwgY3kpO1xuXG4gIGN0eC5yZXN0b3JlKCk7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0RW50cnksIFByb2R1Y3Rpb25MaW5lQ29uZmlnLCBSb290Q2F1c2VJZCwgU2hpZnRDb25maWcsIFR1dG9yaWFsU3RlcCwgQW5vbWFseVR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExJTkVfQ09ORklHUzogUHJvZHVjdGlvbkxpbmVDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAwLFxuICAgIGNvZGU6ICdMSU5FIEEnLFxuICAgIG5hbWU6ICdHRUFSIE1JTEwnLFxuICAgIG1ldHJpY0xhYmVsOiAnRGlhbWV0ZXIgVG9sZXJhbmNlIFx1MDBCNyBUYXJnZXQgNTAuMDAgbW0nLFxuICAgIHRhcmdldE1tOiA1MC4wLFxuICAgIHNpZ21hTW06IDAuMDUsXG4gICAgcGFydFNoYXBlOiAnZ2VhcicsXG4gIH0sXG4gIHtcbiAgICBpZDogMSxcbiAgICBjb2RlOiAnTElORSBCJyxcbiAgICBuYW1lOiAnU0hBRlQgTEFUSEUnLFxuICAgIG1ldHJpY0xhYmVsOiAnU2hhZnQgTGVuZ3RoIFx1MDBCNyBUYXJnZXQgMTIwLjAwIG1tJyxcbiAgICB0YXJnZXRNbTogMTIwLjAsXG4gICAgc2lnbWFNbTogMC4wOCxcbiAgICBwYXJ0U2hhcGU6ICdzaGFmdCcsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU0hJRlRTOiBTaGlmdENvbmZpZ1tdID0gW1xuICB7XG4gICAgaW5kZXg6IDAsXG4gICAgYmFkZ2U6ICdTSElGVCAxJyxcbiAgICBuYW1lOiAnQmVhcmluZyBXYXRjaCcsXG4gICAgZHVyYXRpb25TZWM6IDYwLFxuICAgIHNhbXBsZUludGVydmFsU2VjOiAwLjk1LFxuICAgIGxpbmVDb3VudDogMSxcbiAgICBhbGxvd2VkQW5vbWFsaWVzOiBbJ2RyaWZ0X3VwJywgJ2RyaWZ0X2Rvd24nXSxcbiAgICBlbmFibGVSb290Q2F1c2U6IGZhbHNlLFxuICAgIHZhbHZlc1BlckNhbGlicmF0aW9uOiAzLFxuICAgIHZhbHZlU3BlZWRCYXNlOiAyLjM1LFxuICAgIHRha2Vhd2F5OiAnU3BvdHRpbmcgYSBzdGVhZHkgdHJlbmQgZWFybHkgbGV0cyBlbmdpbmVlcnMgZml4IHdvcm4gYmVhcmluZ3MgYmVmb3JlIGEgc2luZ2xlIGRlZmVjdGl2ZSBwYXJ0IGlzIG1hZGUuJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAxLFxuICAgIGJhZGdlOiAnU0hJRlQgMicsXG4gICAgbmFtZTogJ0R1YWwtTGluZSAmIFZhcmlhbmNlJyxcbiAgICBkdXJhdGlvblNlYzogNzUsXG4gICAgc2FtcGxlSW50ZXJ2YWxTZWM6IDAuOTIsXG4gICAgbGluZUNvdW50OiAyLFxuICAgIGFsbG93ZWRBbm9tYWxpZXM6IFsnZHJpZnRfdXAnLCAnZHJpZnRfZG93bicsICd2YXJpYW5jZSddLFxuICAgIGVuYWJsZVJvb3RDYXVzZTogZmFsc2UsXG4gICAgdmFsdmVzUGVyQ2FsaWJyYXRpb246IDMsXG4gICAgdmFsdmVTcGVlZEJhc2U6IDIuNjUsXG4gICAgaW50cm9Db25jZXB0SWQ6ICd3aWRlbmluZ192YXJpYW5jZScsXG4gICAgdGFrZWF3YXk6ICdFdmVuIHdoZW4gdGhlIGF2ZXJhZ2UgbG9va3MgZmluZSwgd2lkZW5pbmcgdmFyaWFuY2UgbWVhbnMgYSBsb29zZSBmaXh0dXJlIGlzIHB1c2hpbmcgcGFydHMgdG93YXJkIHRoZSBsaW1pdHMhJyxcbiAgfSxcbiAge1xuICAgIGluZGV4OiAyLFxuICAgIGJhZGdlOiAnU0hJRlQgMycsXG4gICAgbmFtZTogJ1NpeC1TaWdtYSBNYXN0ZXInLFxuICAgIGR1cmF0aW9uU2VjOiA5MCxcbiAgICBzYW1wbGVJbnRlcnZhbFNlYzogMC44MixcbiAgICBsaW5lQ291bnQ6IDIsXG4gICAgYWxsb3dlZEFub21hbGllczogWydkcmlmdF91cCcsICdkcmlmdF9kb3duJywgJ3ZhcmlhbmNlJywgJ3N0ZXBfc2hpZnQnXSxcbiAgICBlbmFibGVSb290Q2F1c2U6IHRydWUsXG4gICAgdmFsdmVzUGVyQ2FsaWJyYXRpb246IDMsXG4gICAgdmFsdmVTcGVlZEJhc2U6IDIuOTUsXG4gICAgaW50cm9Db25jZXB0SWQ6ICdyb290X2NhdXNlJyxcbiAgICB0YWtlYXdheTogJ01hdGNoaW5nIGNoYXJ0IHBhdHRlcm5zIHRvIHJlYWwgcm9vdCBjYXVzZXNcdTIwMTR3b3JuIGJlYXJpbmdzLCBsb29zZSBmaXh0dXJlcywgb3IgdGhlcm1hbCBzaGlmdHNcdTIwMTRpcyBob3cgU2l4LVNpZ21hIHRlYW1zIGtlZXAgZmFjdG9yaWVzIHJlbGlhYmxlLicsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRFbnRyeT4gPSB7XG4gIHNwY19iYXNpY3M6IHtcbiAgICBpZDogJ3NwY19iYXNpY3MnLFxuICAgIGJhZGdlOiAnRklFTEQgR1VJREUgXHUwMEI3IFNQQyBCQVNJQ1MnLFxuICAgIHRpdGxlOiAnQ29udHJvbCBMaW1pdHMgJiBSYW5kb20gTm9pc2UnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdFdmVyeSBmYWN0b3J5IG1hY2hpbmUgaGFzIHRpbnksIGhhcm1sZXNzIHJhbmRvbSBub2lzZVx1MjAxNHBhcnRzIG5hdHVyYWxseSB3b2JibGUgYSBsaXR0bGUgYWJvdmUgYW5kIGJlbG93IHRoZSBUYXJnZXQgbGluZS4nLFxuICAgICAgJ1RoZSByZWQgVXBwZXIgQ29udHJvbCBMaW1pdCAoVUNMKSBhbmQgTG93ZXIgQ29udHJvbCBMaW1pdCAoTENMKSBtYXJrIHRoZSBcdTAwQjEzXHUwM0MzIHNhZmV0eSBib3VuZGFyeS4gQXMgbG9uZyBhcyBkb3RzIGJvdW5jZSByYW5kb21seSBpbnNpZGUgdGhlIGdyZWVuIGFuZCBhbWJlciB6b25lcywgdGhlIG1hY2hpbmUgaXMgaGVhbHRoeS4nLFxuICAgICAgJ1doZW4gZG90cyBjbGltYiBzdGVhZGlseSwgZHJvcCBzdGVhZGlseSwgb3Igc3dpbmcgd2lsZGx5IHdpZGVyLCB0aGF0IGlzIFNwZWNpYWwtQ2F1c2UgRHJpZnQuIENhbGlicmF0ZSBlYXJseSB0byBzYXZlIHRoZSBiYXRjaCEnLFxuICAgIF0sXG4gICAgdGlwOiAnUnVsZSBvZiBUaHVtYjogRG9uXFwndCBjYWxpYnJhdGUgZm9yIG9uZSByYW5kb20gYnVtcFx1MjAxNHdhaXQgZm9yIGEgY2xlYXIgdHJlbmQgb3Igd2lkZW5pbmcgc3dpbmdzLCB0aGVuIGFjdCBiZWZvcmUgaXQgY3Jvc3NlcyB0aGUgcmVkIGxpbmUuJyxcbiAgfSxcbiAgZmFsc2VfYWxhcm06IHtcbiAgICBpZDogJ2ZhbHNlX2FsYXJtJyxcbiAgICBiYWRnZTogJ0NPTkNFUFQgXHUwMEI3IE9WRVItQURKVVNUTUVOVCcsXG4gICAgdGl0bGU6ICdSYW5kb20gTm9pc2UgdnMuIFJlYWwgRHJpZnQnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdUaGF0IGxpbmUgd2FzIGFjdHVhbGx5IGhlYWx0aHkhIFRob3NlIHNtYWxsIHVwcyBhbmQgZG93bnMgd2VyZSBqdXN0IG5vcm1hbCByYW5kb20gbm9pc2UgKGNhbGxlZCBDb21tb24tQ2F1c2UgVmFyaWF0aW9uKS4nLFxuICAgICAgJ0luIHJlYWwgZmFjdG9yaWVzLCBzdG9wcGluZyBhIGhlYWx0aHkgbWFjaGluZSB0byBhZGp1c3QgaXQgaXMgY2FsbGVkIFwidGFtcGVyaW5nXCJcdTIwMTRpdCB3YXN0ZXMgcHJvZHVjdGlvbiB0aW1lIGFuZCBsb3dlcnMgRmFjdG9yeSBFZmZpY2llbmN5LicsXG4gICAgXSxcbiAgICB0aXA6ICdXYWl0IHVudGlsIHlvdSBzZWUgM1x1MjAxMzQgcG9pbnRzIHN0ZWFkaWx5IGNsaW1iaW5nLCBkcm9wcGluZywgb3IgYm91bmNpbmcgbXVjaCB3aWRlciB0aGFuIG5vcm1hbCBiZWZvcmUgcHJlc3NpbmcgQ2FsaWJyYXRlLicsXG4gIH0sXG4gIHdpZGVuaW5nX3ZhcmlhbmNlOiB7XG4gICAgaWQ6ICd3aWRlbmluZ192YXJpYW5jZScsXG4gICAgYmFkZ2U6ICdORVcgQ09OQ0VQVCBcdTAwQjcgU0hJRlQgMicsXG4gICAgdGl0bGU6ICdEdWFsIExpbmVzICYgV2lkZW5pbmcgVmFyaWFuY2UnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdXZWxjb21lIHRvIFNoaWZ0IDIhIFlvdSBhcmUgbm93IHdhdGNoaW5nIHR3byBwcm9kdWN0aW9uIGxpbmVzIGF0IG9uY2U6IExpbmUgQSAoR2VhciBNaWxsKSBhbmQgTGluZSBCIChTaGFmdCBMYXRoZSkuJyxcbiAgICAgICdXYXRjaCBvdXQgZm9yIGEgbmV3IHByb2JsZW0gY2FsbGVkIFdpZGVuaW5nIFZhcmlhbmNlOiB0aGUgYXZlcmFnZSBzdGF5cyBuZWFyIHRoZSBUYXJnZXQgbGluZSwgYnV0IHBvaW50cyBzdGFydCBzd2luZ2luZyB3aWxkbHkgdXAgYW5kIGRvd24gaW50byB0aGUgYW1iZXIgem9uZXNcdTIwMTRvZnRlbiBjYXVzZWQgYnkgYSBsb29zZSBjbGFtcCBvciB2aWJyYXRpbmcgc2Vuc29yLicsXG4gICAgXSxcbiAgICB0aXA6ICdVc2Uga2V5cyAxIGFuZCAyIChvciB0YXAgZWFjaCBsaW5lXFwncyBDYWxpYnJhdGUgYnV0dG9uKSB0byBzZXJ2aWNlIHdoaWNoZXZlciBsaW5lIHNob3dzIGRyaWZ0IG9yIHdpbGQgc3dpbmdzIGZpcnN0LicsXG4gIH0sXG4gIHJvb3RfY2F1c2U6IHtcbiAgICBpZDogJ3Jvb3RfY2F1c2UnLFxuICAgIGJhZGdlOiAnTkVXIENPTkNFUFQgXHUwMEI3IFNISUZUIDMnLFxuICAgIHRpdGxlOiAnUm9vdC1DYXVzZSBEcmlmdCBEaWFnbm9zaXMnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICdXZWxjb21lIHRvIFNoaWZ0IDMhIFJlYWwgcmVsaWFiaWxpdHkgZW5naW5lZXJzIGRvblxcJ3QganVzdCByZXNldCBhIG1hY2hpbmVcdTIwMTR0aGV5IGlkZW50aWZ5IFdIWSBpdCBkcmlmdGVkIHNvIHRoZSByaWdodCB0ZWNobmljaWFuIGZpeGVzIGl0LicsXG4gICAgICAnQmVmb3JlIGxvY2tpbmcgdGhlIHZhbHZlcywgcGljayB0aGUgcm9vdCBjYXVzZSBtYXRjaGluZyB0aGUgY2hhcnQgcGF0dGVybjogU3RlYWR5IFVwL0Rvd24gRHJpZnQgPSBXb3JuIEJlYXJpbmcsIFdpbGQgU3dpbmdzID0gTG9vc2UgRml4dHVyZSwgU3VkZGVuIFN0ZXAgSnVtcCA9IFRoZXJtYWwgT2Zmc2V0LicsXG4gICAgXSxcbiAgICB0aXA6ICdDb3JyZWN0bHkgZGlhZ25vc2luZyB0aGUgcm9vdCBjYXVzZSB3aWRlbnMgdGhlIGdyZWVuIHZhbHZlIHRhcmdldCB6b25lLCBtYWtpbmcgY2FsaWJyYXRpb24gZmFzdGVyIGFuZCBlYXNpZXIhJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBUVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogJ2ludHJvX2NoYXJ0JyxcbiAgICBwaWxsOiAnVFVUT1JJQUwgMSAvIDQnLFxuICAgIHRpdGxlOiAnV2VsY29tZSB0byBDb250cm9sIExpbWl0IFdhdGNoIScsXG4gICAgYm9keTogJ1RoaXMgbGl2ZSBTdGF0aXN0aWNhbCBQcm9jZXNzIENvbnRyb2wgKFNQQykgY2hhcnQgdHJhY2tzIGdlYXIgc2l6ZXMgY29taW5nIG9mZiBMaW5lIEEuIFRoZSB0ZWFsIGNlbnRlciBsaW5lIGlzIHRoZSBUYXJnZXQsIGFuZCB0aGUgcmVkIFVDTCAvIExDTCBsaW5lcyBhcmUgdGhlIHN0cmljdCBzYWZldHkgbGltaXRzLicsXG4gICAgYWN0aW9uSGludDogJ0NsaWNrIE5FWFQgdG8gb2JzZXJ2ZSBub3JtYWwgbm9pc2UnLFxuICAgIHdhaXRGb3JBY3Rpb246ICduZXh0JyxcbiAgfSxcbiAge1xuICAgIGlkOiAncmFuZG9tX25vaXNlJyxcbiAgICBwaWxsOiAnVFVUT1JJQUwgMiAvIDQnLFxuICAgIHRpdGxlOiAnTm9ybWFsIFJhbmRvbSBOb2lzZScsXG4gICAgYm9keTogJ1NlZSBob3cgdGhlIHRlYWwgZG90cyBib3VuY2UgZ2VudGx5IHVwIGFuZCBkb3duIG5lYXIgdGhlIGNlbnRlcj8gRXZlcnkgcmVhbCBtYWNoaW5lIGhhcyBzbWFsbCByYW5kb20gd29iYmxlLiBMZWF2ZSBoZWFsdGh5IG1hY2hpbmVzIHJ1bm5pbmdcdTIwMTRzdG9wcGluZyB0aGVtIGNhdXNlcyB1bm5lY2Vzc2FyeSBkb3dudGltZS4nLFxuICAgIGFjdGlvbkhpbnQ6ICdDbGljayBORVhUIHRvIHdhdGNoIGZvciBtYWNoaW5lIGRyaWZ0JyxcbiAgICB3YWl0Rm9yQWN0aW9uOiAnbmV4dCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Nwb3RfZHJpZnQnLFxuICAgIHBpbGw6ICdUVVRPUklBTCAzIC8gNCcsXG4gICAgdGl0bGU6ICdTcG90IHRoZSBVcHdhcmQgRHJpZnQhJyxcbiAgICBib2R5OiAnVWgtb2ghIEEgd29ybiBiZWFyaW5nIGlzIHB1c2hpbmcgTGluZSBBIHN0ZWFkaWx5IHVwd2FyZCB0b3dhcmQgdGhlIHJlZCBVQ0wgbGluZS4gVHJpZ2dlciBwcmV2ZW50aXZlIGNhbGlicmF0aW9uIE5PVyBiZWZvcmUgYSBkZWZlY3RpdmUgcGFydCBpcyBzY3JhcHBlZCEnLFxuICAgIGFjdGlvbkhpbnQ6ICdQcmVzcyBDQUxJQlJBVEUgTElORSBBIChvciBTUEFDRSknLFxuICAgIHdhaXRGb3JBY3Rpb246ICdjYWxpYnJhdGUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyZWFkeScsXG4gICAgcGlsbDogJ1RVVE9SSUFMIDQgLyA0JyxcbiAgICB0aXRsZTogJ0dyZWF0IFByZXZlbnRpdmUgQ2F0Y2ghJyxcbiAgICBib2R5OiAnWW91IHJlY2FsaWJyYXRlZCB0aGUgc2Vuc29yIGJlZm9yZSBhbnkgZ2VhciBjcm9zc2VkIHRoZSByZWQgbGltaXQhIEtlZXAgRmFjdG9yeSBFZmZpY2llbmN5IGFib3ZlIDYwJSB1bnRpbCB0aGUgc2hpZnQgdGltZXIgZmluaXNoZXMuIEdvb2QgbHVjaywgRW5naW5lZXIhJyxcbiAgICBhY3Rpb25IaW50OiAnQ2xpY2sgU1RBUlQgV0FUQ0ggdG8gYmVnaW4gU2hpZnQgMScsXG4gICAgd2FpdEZvckFjdGlvbjogJ25leHQnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGFub21hbHlUb1Jvb3RDYXVzZShhbm9tYWx5OiBBbm9tYWx5VHlwZSk6IFJvb3RDYXVzZUlkIHtcbiAgc3dpdGNoIChhbm9tYWx5KSB7XG4gICAgY2FzZSAndmFyaWFuY2UnOlxuICAgICAgcmV0dXJuICdmaXh0dXJlJztcbiAgICBjYXNlICdzdGVwX3NoaWZ0JzpcbiAgICAgIHJldHVybiAndGhlcm1hbCc7XG4gICAgY2FzZSAnZHJpZnRfdXAnOlxuICAgIGNhc2UgJ2RyaWZ0X2Rvd24nOlxuICAgIGRlZmF1bHQ6XG4gICAgICByZXR1cm4gJ2JlYXJpbmcnO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhbm9tYWx5TGFiZWwoYW5vbWFseTogQW5vbWFseVR5cGUpOiBzdHJpbmcge1xuICBzd2l0Y2ggKGFub21hbHkpIHtcbiAgICBjYXNlICdkcmlmdF91cCc6XG4gICAgICByZXR1cm4gJ1Vwd2FyZCBEcmlmdCc7XG4gICAgY2FzZSAnZHJpZnRfZG93bic6XG4gICAgICByZXR1cm4gJ0Rvd253YXJkIERyaWZ0JztcbiAgICBjYXNlICd2YXJpYW5jZSc6XG4gICAgICByZXR1cm4gJ1dpZGVuaW5nIFZhcmlhbmNlJztcbiAgICBjYXNlICdzdGVwX3NoaWZ0JzpcbiAgICAgIHJldHVybiAnU3RlcCBTaGlmdCc7XG4gICAgZGVmYXVsdDpcbiAgICAgIHJldHVybiAnTm9ybWFsIE5vaXNlJztcbiAgfVxufVxuIiwgImltcG9ydCB7IExJTkVfQ09ORklHUywgU0hJRlRTLCBhbm9tYWx5VG9Sb290Q2F1c2UgfSBmcm9tICcuL3NoaWZ0cyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFub21hbHlUeXBlLFxuICBDYWxpYnJhdGlvblN0YXRlLFxuICBEYXRhUG9pbnQsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQcm9kdWN0aW9uTGluZVN0YXRlLFxuICBSb290Q2F1c2VJZCxcbiAgU2hpZnRDb25maWcsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFNpbUV2ZW50IHtcbiAgdHlwZTpcbiAgICB8ICd0aWNrJ1xuICAgIHwgJ3dhcm4nXG4gICAgfCAnYnJlYWNoJ1xuICAgIHwgJ2ZhbHNlX2FsYXJtJ1xuICAgIHwgJ2NhbF9vcGVuJ1xuICAgIHwgJ2NhbF92YWx2ZV9sb2NrJ1xuICAgIHwgJ2NhbF92YWx2ZV9taXNzJ1xuICAgIHwgJ2NhbF9zdWNjZXNzJ1xuICAgIHwgJ2NhbF9mYWlsJ1xuICAgIHwgJ3NoaWZ0X2NvbXBsZXRlJ1xuICAgIHwgJ2dhbWVfb3ZlcidcbiAgICB8ICd0dXRvcmlhbF9zdGVwJztcbiAgbGluZUluZGV4PzogbnVtYmVyO1xuICBtZXNzYWdlPzogc3RyaW5nO1xuICB0b25lPzogJ2dvb2QnIHwgJ3dhcm4nIHwgJ2JhZCc7XG4gIGJ1bGxzZXllPzogYm9vbGVhbjtcbn1cblxuY29uc3QgTUFYX1BPSU5UUyA9IDI4O1xuY29uc3QgQlJFQUNIX1NJR01BID0gMy4wO1xuXG5mdW5jdGlvbiBub3JtYWxSYW5kKCk6IG51bWJlciB7XG4gIGxldCB1ID0gMDtcbiAgbGV0IHYgPSAwO1xuICB3aGlsZSAodSA9PT0gMCkgdSA9IE1hdGgucmFuZG9tKCk7XG4gIHdoaWxlICh2ID09PSAwKSB2ID0gTWF0aC5yYW5kb20oKTtcbiAgcmV0dXJuIE1hdGguc3FydCgtMi4wICogTWF0aC5sb2codSkpICogTWF0aC5jb3MoMi4wICogTWF0aC5QSSAqIHYpO1xufVxuXG5mdW5jdGlvbiBjbGFtcCh2YWw6IG51bWJlciwgbWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2YWwpKTtcbn1cblxuZnVuY3Rpb24gbm9ybWFsaXplQW5nbGUoYTogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgdHdvUGkgPSBNYXRoLlBJICogMjtcbiAgcmV0dXJuICgoYSAlIHR3b1BpKSArIHR3b1BpKSAlIHR3b1BpO1xufVxuXG5mdW5jdGlvbiBhbmdsZURpZmYoYTogbnVtYmVyLCBiOiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCB0d29QaSA9IE1hdGguUEkgKiAyO1xuICBsZXQgZCA9ICgoYSAtIGIgKyBNYXRoLlBJKSAlIHR3b1BpICsgdHdvUGkpICUgdHdvUGkgLSBNYXRoLlBJO1xuICByZXR1cm4gTWF0aC5hYnMoZCk7XG59XG5cbmV4cG9ydCBjbGFzcyBTaW11bGF0aW9uRW5naW5lIHtcbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBzaGlmdEluZGV4ID0gMDtcbiAgcHVibGljIHNoaWZ0VGltZUVsYXBzZWQgPSAwO1xuICBwdWJsaWMgZWZmaWNpZW5jeSA9IDEwMDtcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGJhdGNoZXNTYXZlZCA9IDA7XG4gIHB1YmxpYyBzY3JhcFJlamVjdGVkID0gMDtcbiAgcHVibGljIGZhbHNlQWxhcm1zID0gMDtcbiAgcHVibGljIHByZXZlbnRpdmVDYXRjaGVzID0gMDtcbiAgcHVibGljIHBhdXNlZCA9IGZhbHNlO1xuXG4gIHB1YmxpYyB0dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICBwdWJsaWMgdHV0b3JpYWxTdGVwSW5kZXggPSAwO1xuXG4gIHB1YmxpYyBsaW5lczogUHJvZHVjdGlvbkxpbmVTdGF0ZVtdID0gW107XG4gIHB1YmxpYyBjYWxpYnJhdGlvbjogQ2FsaWJyYXRpb25TdGF0ZTtcblxuICBwcml2YXRlIGV2ZW50czogU2ltRXZlbnRbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FsaWJyYXRpb24gPSB0aGlzLmNyZWF0ZUVtcHR5Q2FsaWJyYXRpb24oKTtcbiAgICB0aGlzLmluaXRUaXRsZURlbW8oKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXQgY3VycmVudFNoaWZ0KCk6IFNoaWZ0Q29uZmlnIHtcbiAgICByZXR1cm4gU0hJRlRTW3RoaXMuc2hpZnRJbmRleF0gPz8gU0hJRlRTWzBdO1xuICB9XG5cbiAgcHVibGljIGRyYWluRXZlbnRzKCk6IFNpbUV2ZW50W10ge1xuICAgIGlmICh0aGlzLmV2ZW50cy5sZW5ndGggPT09IDApIHJldHVybiBbXTtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmV2ZW50cztcbiAgICB0aGlzLmV2ZW50cyA9IFtdO1xuICAgIHJldHVybiBvdXQ7XG4gIH1cblxuICBwcml2YXRlIGVtaXQoZXY6IFNpbUV2ZW50KTogdm9pZCB7XG4gICAgdGhpcy5ldmVudHMucHVzaChldik7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUVtcHR5Q2FsaWJyYXRpb24oKTogQ2FsaWJyYXRpb25TdGF0ZSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgICBsaW5lSW5kZXg6IDAsXG4gICAgICBpc0VtZXJnZW5jeTogZmFsc2UsXG4gICAgICBhbm9tYWx5VHlwZTogJ2RyaWZ0X3VwJyxcbiAgICAgIGV4cGVjdGVkUm9vdENhdXNlOiAnYmVhcmluZycsXG4gICAgICByb290Q2F1c2VQZW5kaW5nOiBmYWxzZSxcbiAgICAgIHJvb3RDYXVzZUJvbnVzOiBmYWxzZSxcbiAgICAgIHRvdGFsVmFsdmVzOiAzLFxuICAgICAgbG9ja2VkVmFsdmVzOiAwLFxuICAgICAgbmVlZGxlQW5nbGU6IDAsXG4gICAgICBuZWVkbGVTcGVlZDogMi41LFxuICAgICAgdGFyZ2V0Q2VudGVyOiBNYXRoLlBJICogMC41LFxuICAgICAgdGFyZ2V0SGFsZldpZHRoOiAwLjQyLFxuICAgICAgdGltZVJlbWFpbmluZzogMTIsXG4gICAgICBtYXhUaW1lOiAxMixcbiAgICAgIG1pc3NlczogMCxcbiAgICAgIG1heE1pc3NlczogMyxcbiAgICAgIHNoYWtlVGltZXI6IDAsXG4gICAgICBsb2NrRmxhc2hUaW1lcjogMCxcbiAgICAgIGZlZWRiYWNrVGV4dDogJ0xvY2sgdGhlIHJvdGF0aW5nIG5lZWRsZSBpbnNpZGUgdGhlIGdsb3dpbmcgZ3JlZW4gem9uZSEnLFxuICAgICAgZmVlZGJhY2tUb25lOiAnbmV1dHJhbCcsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlTGluZShsaW5lSWQ6IG51bWJlcik6IFByb2R1Y3Rpb25MaW5lU3RhdGUge1xuICAgIGNvbnN0IGNvbmZpZyA9IExJTkVfQ09ORklHU1tsaW5lSWRdID8/IExJTkVfQ09ORklHU1swXTtcbiAgICBjb25zdCBsaW5lOiBQcm9kdWN0aW9uTGluZVN0YXRlID0ge1xuICAgICAgY29uZmlnLFxuICAgICAgcG9pbnRzOiBbXSxcbiAgICAgIHBhcnRzOiBbXG4gICAgICAgIHsgeDogMC4xNCwgc3RhdHVzOiAncGVuZGluZycsIHNjcmFwRHJvcDogMCB9LFxuICAgICAgICB7IHg6IDAuNDIsIHN0YXR1czogJ3BlbmRpbmcnLCBzY3JhcERyb3A6IDAgfSxcbiAgICAgICAgeyB4OiAwLjcyLCBzdGF0dXM6ICdnb29kJywgc2NyYXBEcm9wOiAwIH0sXG4gICAgICBdLFxuICAgICAgc2FtcGxlVGltZXI6IDAsXG4gICAgICBzYW1wbGVDb3VudGVyOiAwLFxuICAgICAgYmVsdE9mZnNldDogMCxcbiAgICAgIGFub21hbHk6ICdub25lJyxcbiAgICAgIGFub21hbHlBZ2U6IDAsXG4gICAgICBhbm9tYWx5TWVhbk9mZnNldDogMCxcbiAgICAgIGFub21hbHlTdGRNdWx0OiAxLjAsXG4gICAgICBjb29sZG93blNhbXBsZXM6IDUgKyBsaW5lSWQgKiA0LFxuICAgICAgY29uc2VjdXRpdmVCcmVhY2hlczogMCxcbiAgICAgIHRvdGFsQnJlYWNoZXM6IDAsXG4gICAgICBzdGF0dXM6ICdub21pbmFsJyxcbiAgICAgIGp1c3RDYWxpYnJhdGVkRmxhc2g6IDAsXG4gICAgfTtcblxuICAgIC8vIFByZS1wb3B1bGF0ZSAxNCBjYWxtIGJhc2VsaW5lIHBvaW50cyBzbyBjaGFydCBpcyBpbW1lZGlhdGVseSByaWNoIGFuZCBsZWdpYmxlXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBzaWdtYSA9IGNsYW1wKG5vcm1hbFJhbmQoKSAqIDAuNjUsIC0xLjYsIDEuNik7XG4gICAgICBsaW5lLnBvaW50cy5wdXNoKHtcbiAgICAgICAgaW5kZXg6ICsrbGluZS5zYW1wbGVDb3VudGVyLFxuICAgICAgICBzaWdtYSxcbiAgICAgICAgYWN0dWFsVmFsdWU6IGNvbmZpZy50YXJnZXRNbSArIHNpZ21hICogY29uZmlnLnNpZ21hTW0sXG4gICAgICAgIGJyZWFjaDogZmFsc2UsXG4gICAgICAgIHdhcm5pbmc6IGZhbHNlLFxuICAgICAgICBhbm9tYWx5OiAnbm9uZScsXG4gICAgICB9KTtcbiAgICB9XG4gICAgcmV0dXJuIGxpbmU7XG4gIH1cblxuICBwdWJsaWMgaW5pdFRpdGxlRGVtbygpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5zaGlmdEluZGV4ID0gMDtcbiAgICB0aGlzLmxpbmVzID0gW3RoaXMuY3JlYXRlTGluZSgwKV07XG4gICAgdGhpcy5saW5lc1swXS5jb29sZG93blNhbXBsZXMgPSAzO1xuICAgIHRoaXMuY2FsaWJyYXRpb24gPSB0aGlzLmNyZWF0ZUVtcHR5Q2FsaWJyYXRpb24oKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNoaWZ0KHNoaWZ0SW5kZXg6IG51bWJlciwgcnVuVHV0b3JpYWw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNoaWZ0SW5kZXggPSBjbGFtcChzaGlmdEluZGV4LCAwLCBTSElGVFMubGVuZ3RoIC0gMSk7XG4gICAgdGhpcy5zaGlmdFRpbWVFbGFwc2VkID0gMDtcbiAgICB0aGlzLmVmZmljaWVuY3kgPSAxMDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5iYXRjaGVzU2F2ZWQgPSAwO1xuICAgIHRoaXMuc2NyYXBSZWplY3RlZCA9IDA7XG4gICAgdGhpcy5mYWxzZUFsYXJtcyA9IDA7XG4gICAgdGhpcy5wcmV2ZW50aXZlQ2F0Y2hlcyA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNhbGlicmF0aW9uID0gdGhpcy5jcmVhdGVFbXB0eUNhbGlicmF0aW9uKCk7XG5cbiAgICBjb25zdCBzaGlmdCA9IHRoaXMuY3VycmVudFNoaWZ0O1xuICAgIHRoaXMubGluZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNoaWZ0LmxpbmVDb3VudDsgaSsrKSB7XG4gICAgICB0aGlzLmxpbmVzLnB1c2godGhpcy5jcmVhdGVMaW5lKGkpKTtcbiAgICB9XG5cbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gcnVuVHV0b3JpYWwgJiYgdGhpcy5zaGlmdEluZGV4ID09PSAwO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAwO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIC8vIEtlZXAgTGluZSBBIGNhbG0gdW50aWwgU3RlcCAyIChcInNwb3RfZHJpZnRcIilcbiAgICAgIHRoaXMubGluZXNbMF0uY29vbGRvd25TYW1wbGVzID0gOTk5O1xuICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3R1dG9yaWFsX3N0ZXAnIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnR1dG9yaWFsQWN0aXZlKSByZXR1cm47XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPSAxO1xuICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3R1dG9yaWFsX3N0ZXAnIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9PT0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDI7XG4gICAgICAvLyBTdGFydCBhIGNsZWFuIGd1aWRlZCB1cHdhcmQgZHJpZnQgb24gTGluZSBBXG4gICAgICBjb25zdCBsaW5lID0gdGhpcy5saW5lc1swXTtcbiAgICAgIGxpbmUuYW5vbWFseSA9ICdkcmlmdF91cCc7XG4gICAgICBsaW5lLmFub21hbHlBZ2UgPSAxO1xuICAgICAgbGluZS5hbm9tYWx5TWVhbk9mZnNldCA9IDEuMDU7XG4gICAgICBsaW5lLmFub21hbHlTdGRNdWx0ID0gMC40NTtcbiAgICAgIGxpbmUuc3RhdHVzID0gJ3dhcm5pbmcnO1xuICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3dhcm4nLCBsaW5lSW5kZXg6IDAgfSk7XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiAndHV0b3JpYWxfc3RlcCcgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID09PSAzKSB7XG4gICAgICAvLyBGaW5pc2ggdHV0b3JpYWwgYW5kIGJlZ2luIHJlYWwgU2hpZnQgMSB0aW1lclxuICAgICAgdGhpcy50dXRvcmlhbEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zaGlmdFRpbWVFbGFwc2VkID0gMDtcbiAgICAgIHRoaXMubGluZXNbMF0uY29vbGRvd25TYW1wbGVzID0gNTtcbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICd0dXRvcmlhbF9zdGVwJyB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2tpcFR1dG9yaWFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnNoaWZ0VGltZUVsYXBzZWQgPSAwO1xuICAgIGNvbnN0IGxpbmUgPSB0aGlzLmxpbmVzWzBdO1xuICAgIGxpbmUuYW5vbWFseSA9ICdub25lJztcbiAgICBsaW5lLmFub21hbHlBZ2UgPSAwO1xuICAgIGxpbmUuYW5vbWFseU1lYW5PZmZzZXQgPSAwO1xuICAgIGxpbmUuYW5vbWFseVN0ZE11bHQgPSAxLjA7XG4gICAgbGluZS5zdGF0dXMgPSAnbm9taW5hbCc7XG4gICAgbGluZS5jb29sZG93blNhbXBsZXMgPSA0O1xuICAgIHRoaXMuZW1pdCh7IHR5cGU6ICd0dXRvcmlhbF9zdGVwJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQ2FsaWJyYXRlKGxpbmVJbmRleDogbnVtYmVyLCBpc0VtZXJnZW5jeSA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBsaW5lID0gdGhpcy5saW5lc1tsaW5lSW5kZXhdO1xuICAgIGlmICghbGluZSkgcmV0dXJuO1xuXG4gICAgLy8gRHVyaW5nIHR1dG9yaWFsIHN0ZXBzIDAgJiAxLCBpZ25vcmUgZWFybHkgY2xpY2tzIHdpdGggYSBnZW50bGUgaGludFxuICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPCAyKSB7XG4gICAgICB0aGlzLmVtaXQoe1xuICAgICAgICB0eXBlOiAnZmFsc2VfYWxhcm0nLFxuICAgICAgICBsaW5lSW5kZXgsXG4gICAgICAgIG1lc3NhZ2U6ICdMaW5lIEEgaXMgaGVhbHRoeSByaWdodCBub3chIENsaWNrIE5FWFQgdG8gY29udGludWUgdGhlIHR1dG9yaWFsLicsXG4gICAgICAgIHRvbmU6ICd3YXJuJyxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIHRoaXMgaXMgYSBGYWxzZSBBbGFybSAobm8gYW5vbWFseSBhY3RpdmUhKVxuICAgIGlmICghaXNFbWVyZ2VuY3kgJiYgbGluZS5hbm9tYWx5ID09PSAnbm9uZScpIHtcbiAgICAgIHRoaXMuZmFsc2VBbGFybXMrKztcbiAgICAgIHRoaXMuZWZmaWNpZW5jeSA9IE1hdGgubWF4KDAsIHRoaXMuZWZmaWNpZW5jeSAtIDQpO1xuICAgICAgdGhpcy5lbWl0KHtcbiAgICAgICAgdHlwZTogJ2ZhbHNlX2FsYXJtJyxcbiAgICAgICAgbGluZUluZGV4LFxuICAgICAgICBtZXNzYWdlOiBgJHtsaW5lLmNvbmZpZy5jb2RlfSB3YXMgaGVhbHRoeSEgTm9ybWFsIHJhbmRvbSBub2lzZSAoLTQlIEVmZmljaWVuY3kpLmAsXG4gICAgICAgIHRvbmU6ICd3YXJuJyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jaGVja0ZhaWx1cmVDb25kaXRpb24oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBPcGVuIHRpbWVkIFZhbHZlIENhbGlicmF0aW9uIG1pbmlnYW1lXG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmN1cnJlbnRTaGlmdDtcbiAgICBjb25zdCBpc1R1dG9yaWFsQ2FsID0gdGhpcy50dXRvcmlhbEFjdGl2ZSAmJiB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID09PSAyO1xuICAgIGNvbnN0IHRvdGFsVmFsdmVzID0gaXNUdXRvcmlhbENhbCA/IDIgOiBzaGlmdC52YWx2ZXNQZXJDYWxpYnJhdGlvbjtcbiAgICBjb25zdCBlbmFibGVSb290Q2F1c2UgPSBzaGlmdC5lbmFibGVSb290Q2F1c2UgJiYgIWlzVHV0b3JpYWxDYWw7XG5cbiAgICB0aGlzLmNhbGlicmF0aW9uID0ge1xuICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgbGluZUluZGV4LFxuICAgICAgaXNFbWVyZ2VuY3ksXG4gICAgICBhbm9tYWx5VHlwZTogbGluZS5hbm9tYWx5LFxuICAgICAgZXhwZWN0ZWRSb290Q2F1c2U6IGFub21hbHlUb1Jvb3RDYXVzZShsaW5lLmFub21hbHkpLFxuICAgICAgcm9vdENhdXNlUGVuZGluZzogZW5hYmxlUm9vdENhdXNlLFxuICAgICAgcm9vdENhdXNlQm9udXM6IGZhbHNlLFxuICAgICAgdG90YWxWYWx2ZXMsXG4gICAgICBsb2NrZWRWYWx2ZXM6IDAsXG4gICAgICBuZWVkbGVBbmdsZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgbmVlZGxlU3BlZWQ6IGlzVHV0b3JpYWxDYWwgPyAxLjg1IDogc2hpZnQudmFsdmVTcGVlZEJhc2UsXG4gICAgICB0YXJnZXRDZW50ZXI6IG5vcm1hbGl6ZUFuZ2xlKE1hdGguUEkgKiAxLjUgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxLjQpLFxuICAgICAgdGFyZ2V0SGFsZldpZHRoOiBpc1R1dG9yaWFsQ2FsID8gMC41MiA6IDAuNDAsXG4gICAgICB0aW1lUmVtYWluaW5nOiBpc1R1dG9yaWFsQ2FsID8gMTggOiAxMS41LFxuICAgICAgbWF4VGltZTogaXNUdXRvcmlhbENhbCA/IDE4IDogMTEuNSxcbiAgICAgIG1pc3NlczogMCxcbiAgICAgIG1heE1pc3NlczogMyxcbiAgICAgIHNoYWtlVGltZXI6IDAsXG4gICAgICBsb2NrRmxhc2hUaW1lcjogMCxcbiAgICAgIGZlZWRiYWNrVGV4dDogJ0xvY2sgdGhlIHJvdGF0aW5nIG5lZWRsZSBpbnNpZGUgdGhlIGdsb3dpbmcgZ3JlZW4gem9uZSEnLFxuICAgICAgZmVlZGJhY2tUb25lOiAnbmV1dHJhbCcsXG4gICAgfTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ2NhbGlicmF0aW5nJztcbiAgICB0aGlzLmVtaXQoeyB0eXBlOiAnY2FsX29wZW4nLCBsaW5lSW5kZXggfSk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0Um9vdENhdXNlKGNhdXNlOiBSb290Q2F1c2VJZCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ2NhbGlicmF0aW5nJyB8fCAhdGhpcy5jYWxpYnJhdGlvbi5yb290Q2F1c2VQZW5kaW5nKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY29ycmVjdCA9IGNhdXNlID09PSB0aGlzLmNhbGlicmF0aW9uLmV4cGVjdGVkUm9vdENhdXNlO1xuICAgIHRoaXMuY2FsaWJyYXRpb24ucm9vdENhdXNlUGVuZGluZyA9IGZhbHNlO1xuICAgIHRoaXMuY2FsaWJyYXRpb24ucm9vdENhdXNlQm9udXMgPSBjb3JyZWN0O1xuICAgIGlmIChjb3JyZWN0KSB7XG4gICAgICB0aGlzLmNhbGlicmF0aW9uLnRhcmdldEhhbGZXaWR0aCA9IE1hdGgubWluKDAuNjIsIHRoaXMuY2FsaWJyYXRpb24udGFyZ2V0SGFsZldpZHRoICogMS4zOCk7XG4gICAgICB0aGlzLmNhbGlicmF0aW9uLmZlZWRiYWNrVGV4dCA9ICdSb290IGNhdXNlIGNvbmZpcm1lZCEgVGFyZ2V0IHpvbmUgd2lkZW5lZCAoKzIlIGJvbnVzKS4nO1xuICAgICAgdGhpcy5jYWxpYnJhdGlvbi5mZWVkYmFja1RvbmUgPSAnZ29vZCc7XG4gICAgICB0aGlzLmVmZmljaWVuY3kgPSBNYXRoLm1pbigxMDAsIHRoaXMuZWZmaWNpZW5jeSArIDIpO1xuICAgICAgdGhpcy5zY29yZSArPSA2MDtcbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdjYWxfdmFsdmVfbG9jaycsIGxpbmVJbmRleDogdGhpcy5jYWxpYnJhdGlvbi5saW5lSW5kZXggfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2FsaWJyYXRpb24uZmVlZGJhY2tUZXh0ID0gJ05vdCBxdWl0ZVx1MjAxNGNoZWNrIHRoZSBjaGFydCBwYXR0ZXJuISBQcm9jZWVkIHdpdGggdmFsdmUgbG9jay4nO1xuICAgICAgdGhpcy5jYWxpYnJhdGlvbi5mZWVkYmFja1RvbmUgPSAnYmFkJztcbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdjYWxfdmFsdmVfbWlzcycsIGxpbmVJbmRleDogdGhpcy5jYWxpYnJhdGlvbi5saW5lSW5kZXggfSk7XG4gICAgfVxuICAgIHJldHVybiBjb3JyZWN0O1xuICB9XG5cbiAgcHVibGljIGF0dGVtcHRWYWx2ZUxvY2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAnY2FsaWJyYXRpbmcnIHx8ICF0aGlzLmNhbGlicmF0aW9uLmFjdGl2ZSB8fCB0aGlzLmNhbGlicmF0aW9uLnJvb3RDYXVzZVBlbmRpbmcpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBjYWwgPSB0aGlzLmNhbGlicmF0aW9uO1xuICAgIGNvbnN0IGRpZmYgPSBhbmdsZURpZmYoY2FsLm5lZWRsZUFuZ2xlLCBjYWwudGFyZ2V0Q2VudGVyKTtcbiAgICBjb25zdCBoaXQgPSBkaWZmIDw9IGNhbC50YXJnZXRIYWxmV2lkdGg7XG4gICAgY29uc3QgYnVsbHNleWUgPSBkaWZmIDw9IGNhbC50YXJnZXRIYWxmV2lkdGggKiAwLjM2O1xuXG4gICAgaWYgKGhpdCkge1xuICAgICAgY2FsLmxvY2tlZFZhbHZlcysrO1xuICAgICAgY2FsLmxvY2tGbGFzaFRpbWVyID0gMC4zMjtcbiAgICAgIGlmIChidWxsc2V5ZSkge1xuICAgICAgICB0aGlzLnNjb3JlICs9IDUwO1xuICAgICAgICBjYWwuZmVlZGJhY2tUZXh0ID0gJ1BSRUNJU0lPTiBCVUxMU0VZRSBMT0NLISAoKzUwIHB0cyknO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY2FsLmZlZWRiYWNrVGV4dCA9IGBWYWx2ZSAke2NhbC5sb2NrZWRWYWx2ZXN9LyR7Y2FsLnRvdGFsVmFsdmVzfSBsb2NrZWQhYDtcbiAgICAgIH1cbiAgICAgIGNhbC5mZWVkYmFja1RvbmUgPSAnZ29vZCc7XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiAnY2FsX3ZhbHZlX2xvY2snLCBsaW5lSW5kZXg6IGNhbC5saW5lSW5kZXgsIGJ1bGxzZXllIH0pO1xuXG4gICAgICBpZiAoY2FsLmxvY2tlZFZhbHZlcyA+PSBjYWwudG90YWxWYWx2ZXMpIHtcbiAgICAgICAgdGhpcy5jb21wbGV0ZUNhbGlicmF0aW9uKHRydWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gU2V0IHVwIG5leHQgdmFsdmU6IHJldmVyc2UgZGlyZWN0aW9uLCBzbGlnaHRseSBmYXN0ZXIsIG5ldyB0YXJnZXQgYXJjXG4gICAgICAgIGNvbnN0IGRpciA9IGNhbC5uZWVkbGVTcGVlZCA+PSAwID8gLTEgOiAxO1xuICAgICAgICBjYWwubmVlZGxlU3BlZWQgPSBkaXIgKiAoTWF0aC5hYnMoY2FsLm5lZWRsZVNwZWVkKSArIDAuMzIpO1xuICAgICAgICBjYWwudGFyZ2V0Q2VudGVyID0gbm9ybWFsaXplQW5nbGUoY2FsLm5lZWRsZUFuZ2xlICsgTWF0aC5QSSAqICgwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuNSkpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjYWwubWlzc2VzKys7XG4gICAgICBjYWwuc2hha2VUaW1lciA9IDAuMjg7XG4gICAgICBjYWwudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAuNSwgY2FsLnRpbWVSZW1haW5pbmcgLSAxLjIpO1xuICAgICAgY2FsLmZlZWRiYWNrVGV4dCA9IGBNaXNzZWQgem9uZSEgKCR7Y2FsLm1heE1pc3NlcyAtIGNhbC5taXNzZXN9IHRyaWVzIGxlZnQpYDtcbiAgICAgIGNhbC5mZWVkYmFja1RvbmUgPSAnYmFkJztcbiAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICdjYWxfdmFsdmVfbWlzcycsIGxpbmVJbmRleDogY2FsLmxpbmVJbmRleCB9KTtcblxuICAgICAgaWYgKGNhbC5taXNzZXMgPj0gY2FsLm1heE1pc3Nlcykge1xuICAgICAgICB0aGlzLmNvbXBsZXRlQ2FsaWJyYXRpb24oZmFsc2UpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVDYWxpYnJhdGlvbihzdWNjZXNzOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgY2FsID0gdGhpcy5jYWxpYnJhdGlvbjtcbiAgICBjb25zdCBsaW5lID0gdGhpcy5saW5lc1tjYWwubGluZUluZGV4XTtcbiAgICBjYWwuYWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICBpZiAoIWxpbmUpIHJldHVybjtcblxuICAgIGNvbnN0IHdhc1ByZXZlbnRpdmUgPSAhY2FsLmlzRW1lcmdlbmN5ICYmIGxpbmUudG90YWxCcmVhY2hlcyA9PT0gMDtcblxuICAgIC8vIFJlc2V0IGxpbmUgdG8gbm9taW5hbCBzdGF0ZVxuICAgIGxpbmUuYW5vbWFseSA9ICdub25lJztcbiAgICBsaW5lLmFub21hbHlBZ2UgPSAwO1xuICAgIGxpbmUuYW5vbWFseU1lYW5PZmZzZXQgPSAwO1xuICAgIGxpbmUuYW5vbWFseVN0ZE11bHQgPSAxLjA7XG4gICAgbGluZS5jb25zZWN1dGl2ZUJyZWFjaGVzID0gMDtcbiAgICBsaW5lLnRvdGFsQnJlYWNoZXMgPSAwO1xuICAgIGxpbmUuc3RhdHVzID0gJ25vbWluYWwnO1xuICAgIGxpbmUuY29vbGRvd25TYW1wbGVzID0gNiArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDQpO1xuICAgIGxpbmUuanVzdENhbGlicmF0ZWRGbGFzaCA9IDEuMDtcblxuICAgIC8vIEFkZCBhIGNyaXNwIHJlLWNlbnRlcmVkIGRhdGEgcG9pbnQgaW1tZWRpYXRlbHkgc28gdGhlIHBsYXllciBzZWVzIHRoZSBmaXhcbiAgICBjb25zdCBjZW50ZXJlZFNpZ21hID0gY2xhbXAobm9ybWFsUmFuZCgpICogMC4zNSwgLTAuNywgMC43KTtcbiAgICBsaW5lLnBvaW50cy5wdXNoKHtcbiAgICAgIGluZGV4OiArK2xpbmUuc2FtcGxlQ291bnRlcixcbiAgICAgIHNpZ21hOiBjZW50ZXJlZFNpZ21hLFxuICAgICAgYWN0dWFsVmFsdWU6IGxpbmUuY29uZmlnLnRhcmdldE1tICsgY2VudGVyZWRTaWdtYSAqIGxpbmUuY29uZmlnLnNpZ21hTW0sXG4gICAgICBicmVhY2g6IGZhbHNlLFxuICAgICAgd2FybmluZzogZmFsc2UsXG4gICAgICBhbm9tYWx5OiAnbm9uZScsXG4gICAgfSk7XG4gICAgaWYgKGxpbmUucG9pbnRzLmxlbmd0aCA+IE1BWF9QT0lOVFMpIGxpbmUucG9pbnRzLnNoaWZ0KCk7XG5cbiAgICBpZiAoc3VjY2Vzcykge1xuICAgICAgdGhpcy5iYXRjaGVzU2F2ZWQrKztcbiAgICAgIGlmICh3YXNQcmV2ZW50aXZlKSB7XG4gICAgICAgIHRoaXMucHJldmVudGl2ZUNhdGNoZXMrKztcbiAgICAgICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5taW4oMTAwLCB0aGlzLmVmZmljaWVuY3kgKyAzKTtcbiAgICAgICAgdGhpcy5zY29yZSArPSAxNTA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVmZmljaWVuY3kgPSBNYXRoLm1pbigxMDAsIHRoaXMuZWZmaWNpZW5jeSArIDEpO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDgwO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0KHtcbiAgICAgICAgdHlwZTogJ2NhbF9zdWNjZXNzJyxcbiAgICAgICAgbGluZUluZGV4OiBjYWwubGluZUluZGV4LFxuICAgICAgICBtZXNzYWdlOiB3YXNQcmV2ZW50aXZlXG4gICAgICAgICAgPyBgJHtsaW5lLmNvbmZpZy5jb2RlfSBjYWxpYnJhdGVkIHByZXZlbnRpdmVseSEgKCszJSBFZmZpY2llbmN5KWBcbiAgICAgICAgICA6IGAke2xpbmUuY29uZmlnLmNvZGV9IGVtZXJnZW5jeSBzZW5zb3IgcmVzZXQgY29tcGxldGUuYCxcbiAgICAgICAgdG9uZTogJ2dvb2QnLFxuICAgICAgfSk7XG5cbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDIpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDM7XG4gICAgICAgIGxpbmUuY29vbGRvd25TYW1wbGVzID0gOTk5O1xuICAgICAgICB0aGlzLmVtaXQoeyB0eXBlOiAndHV0b3JpYWxfc3RlcCcgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NyYXBSZWplY3RlZCsrO1xuICAgICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5tYXgoMCwgdGhpcy5lZmZpY2llbmN5IC0gOCk7XG4gICAgICB0aGlzLmVtaXQoe1xuICAgICAgICB0eXBlOiAnY2FsX2ZhaWwnLFxuICAgICAgICBsaW5lSW5kZXg6IGNhbC5saW5lSW5kZXgsXG4gICAgICAgIG1lc3NhZ2U6IGBDYWxpYnJhdGlvbiBmYWlsZWQgb24gJHtsaW5lLmNvbmZpZy5jb2RlfSEgQmF0Y2ggc2NyYXBwZWQgKC04JSBFZmZpY2llbmN5KS5gLFxuICAgICAgICB0b25lOiAnYmFkJyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jaGVja0ZhaWx1cmVDb25kaXRpb24oKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrRmFpbHVyZUNvbmRpdGlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5tYXgoNzAsIHRoaXMuZWZmaWNpZW5jeSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmVmZmljaWVuY3kgPD0gMzUgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnc3VtbWFyeSc7XG4gICAgICB0aGlzLmVtaXQoeyB0eXBlOiAnZ2FtZV9vdmVyJyB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc3RlcFRpdGxlRGVtbyhjbGFtcGVkRHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2NhbGlicmF0aW5nJykge1xuICAgICAgdGhpcy5zdGVwQ2FsaWJyYXRpb24oY2xhbXBlZER0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmN1cnJlbnRTaGlmdDtcblxuICAgIC8vIEFkdmFuY2Ugc2hpZnQgY2xvY2sgb25seSB3aGVuIHR1dG9yaWFsIGlzIG5vdCBhY3RpdmVcbiAgICBpZiAoIXRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIHRoaXMuc2hpZnRUaW1lRWxhcHNlZCArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5zaGlmdFRpbWVFbGFwc2VkID49IHNoaWZ0LmR1cmF0aW9uU2VjKSB7XG4gICAgICAgIHRoaXMuc2hpZnRUaW1lRWxhcHNlZCA9IHNoaWZ0LmR1cmF0aW9uU2VjO1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdzdW1tYXJ5JztcbiAgICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3NoaWZ0X2NvbXBsZXRlJyB9KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBlYWNoIGFjdGl2ZSBwcm9kdWN0aW9uIGxpbmVcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubGluZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGxpbmUgPSB0aGlzLmxpbmVzW2ldO1xuICAgICAgbGluZS5iZWx0T2Zmc2V0ID0gKGxpbmUuYmVsdE9mZnNldCArIGNsYW1wZWREdCAqIDAuMzQpICUgMTtcbiAgICAgIGlmIChsaW5lLmp1c3RDYWxpYnJhdGVkRmxhc2ggPiAwKSB7XG4gICAgICAgIGxpbmUuanVzdENhbGlicmF0ZWRGbGFzaCA9IE1hdGgubWF4KDAsIGxpbmUuanVzdENhbGlicmF0ZWRGbGFzaCAtIGNsYW1wZWREdCAqIDEuNCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEFkdmFuY2UgY29udmV5b3IgcGFydHNcbiAgICAgIGZvciAoY29uc3QgcGFydCBvZiBsaW5lLnBhcnRzKSB7XG4gICAgICAgIHBhcnQueCArPSBjbGFtcGVkRHQgKiAwLjI0O1xuICAgICAgICBpZiAocGFydC5zdGF0dXMgPT09ICdzY3JhcCcgJiYgcGFydC54ID4gMC41Nikge1xuICAgICAgICAgIHBhcnQuc2NyYXBEcm9wID0gTWF0aC5taW4oMSwgcGFydC5zY3JhcERyb3AgKyBjbGFtcGVkRHQgKiAyLjgpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChwYXJ0LnggPj0gMS4wOCkge1xuICAgICAgICAgIHBhcnQueCAtPSAxLjEyO1xuICAgICAgICAgIHBhcnQuc3RhdHVzID0gJ3BlbmRpbmcnO1xuICAgICAgICAgIHBhcnQuc2NyYXBEcm9wID0gMDtcbiAgICAgICAgfVxuICAgICAgICAvLyBJbnNwZWN0IHBhcnQgYXMgaXQgcGFzc2VzIHRoZSBsYXNlciBnYXRlIGF0IHggPSAwLjUwXG4gICAgICAgIGlmIChwYXJ0LnN0YXR1cyA9PT0gJ3BlbmRpbmcnICYmIHBhcnQueCA+PSAwLjQ4KSB7XG4gICAgICAgICAgcGFydC5zdGF0dXMgPVxuICAgICAgICAgICAgbGluZS5zdGF0dXMgPT09ICdicmVhY2gnXG4gICAgICAgICAgICAgID8gJ3NjcmFwJ1xuICAgICAgICAgICAgICA6IGxpbmUuc3RhdHVzID09PSAnd2FybmluZydcbiAgICAgICAgICAgICAgICA/ICd3YXJuJ1xuICAgICAgICAgICAgICAgIDogJ2dvb2QnO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGxpbmUuc2FtcGxlVGltZXIgKz0gY2xhbXBlZER0O1xuICAgICAgaWYgKGxpbmUuc2FtcGxlVGltZXIgPj0gc2hpZnQuc2FtcGxlSW50ZXJ2YWxTZWMpIHtcbiAgICAgICAgbGluZS5zYW1wbGVUaW1lciAtPSBzaGlmdC5zYW1wbGVJbnRlcnZhbFNlYztcbiAgICAgICAgdGhpcy5zYW1wbGVMaW5lKGkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RlcFRpdGxlRGVtbyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgbGluZSA9IHRoaXMubGluZXNbMF07XG4gICAgaWYgKCFsaW5lKSByZXR1cm47XG4gICAgbGluZS5iZWx0T2Zmc2V0ID0gKGxpbmUuYmVsdE9mZnNldCArIGR0ICogMC4yOCkgJSAxO1xuICAgIGZvciAoY29uc3QgcGFydCBvZiBsaW5lLnBhcnRzKSB7XG4gICAgICBwYXJ0LnggKz0gZHQgKiAwLjI7XG4gICAgICBpZiAocGFydC54ID49IDEuMDgpIHtcbiAgICAgICAgcGFydC54IC09IDEuMTI7XG4gICAgICAgIHBhcnQuc3RhdHVzID0gJ3BlbmRpbmcnO1xuICAgICAgICBwYXJ0LnNjcmFwRHJvcCA9IDA7XG4gICAgICB9XG4gICAgICBpZiAocGFydC5zdGF0dXMgPT09ICdwZW5kaW5nJyAmJiBwYXJ0LnggPj0gMC40OCkge1xuICAgICAgICBwYXJ0LnN0YXR1cyA9IGxpbmUuc3RhdHVzID09PSAnd2FybmluZycgPyAnd2FybicgOiAnZ29vZCc7XG4gICAgICB9XG4gICAgfVxuICAgIGxpbmUuc2FtcGxlVGltZXIgKz0gZHQ7XG4gICAgaWYgKGxpbmUuc2FtcGxlVGltZXIgPj0gMC44NSkge1xuICAgICAgbGluZS5zYW1wbGVUaW1lciAtPSAwLjg1O1xuICAgICAgLy8gR2VudGxlIGxpdmluZyB3YXZlIGZvciB0aXRsZSBiYWNrZHJvcFxuICAgICAgY29uc3Qgd2F2ZSA9IE1hdGguc2luKGxpbmUuc2FtcGxlQ291bnRlciAqIDAuMjIpICogMC44NSArIG5vcm1hbFJhbmQoKSAqIDAuNTU7XG4gICAgICBjb25zdCBzaWdtYSA9IGNsYW1wKHdhdmUsIC0yLjQsIDIuNCk7XG4gICAgICBsaW5lLnBvaW50cy5wdXNoKHtcbiAgICAgICAgaW5kZXg6ICsrbGluZS5zYW1wbGVDb3VudGVyLFxuICAgICAgICBzaWdtYSxcbiAgICAgICAgYWN0dWFsVmFsdWU6IGxpbmUuY29uZmlnLnRhcmdldE1tICsgc2lnbWEgKiBsaW5lLmNvbmZpZy5zaWdtYU1tLFxuICAgICAgICBicmVhY2g6IGZhbHNlLFxuICAgICAgICB3YXJuaW5nOiBNYXRoLmFicyhzaWdtYSkgPj0gMS43NSxcbiAgICAgICAgYW5vbWFseTogJ25vbmUnLFxuICAgICAgfSk7XG4gICAgICBpZiAobGluZS5wb2ludHMubGVuZ3RoID4gTUFYX1BPSU5UUykgbGluZS5wb2ludHMuc2hpZnQoKTtcbiAgICAgIGxpbmUuc3RhdHVzID0gTWF0aC5hYnMoc2lnbWEpID49IDEuNzUgPyAnd2FybmluZycgOiAnbm9taW5hbCc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwQ2FsaWJyYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNhbCA9IHRoaXMuY2FsaWJyYXRpb247XG4gICAgaWYgKCFjYWwuYWN0aXZlKSByZXR1cm47XG5cbiAgICBpZiAoY2FsLnNoYWtlVGltZXIgPiAwKSBjYWwuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIGNhbC5zaGFrZVRpbWVyIC0gZHQpO1xuICAgIGlmIChjYWwubG9ja0ZsYXNoVGltZXIgPiAwKSBjYWwubG9ja0ZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCBjYWwubG9ja0ZsYXNoVGltZXIgLSBkdCk7XG5cbiAgICBpZiAoY2FsLnJvb3RDYXVzZVBlbmRpbmcpIHtcbiAgICAgIC8vIFNsb3cgZ2VudGxlIGlkbGUgc3BpbiB3aGlsZSBjaG9vc2luZyByb290IGNhdXNlXG4gICAgICBjYWwubmVlZGxlQW5nbGUgPSBub3JtYWxpemVBbmdsZShjYWwubmVlZGxlQW5nbGUgKyBjYWwubmVlZGxlU3BlZWQgKiAwLjI1ICogZHQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNhbC5uZWVkbGVBbmdsZSA9IG5vcm1hbGl6ZUFuZ2xlKGNhbC5uZWVkbGVBbmdsZSArIGNhbC5uZWVkbGVTcGVlZCAqIGR0KTtcbiAgICBjYWwudGltZVJlbWFpbmluZyAtPSBkdDtcbiAgICBpZiAoY2FsLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgY2FsLnRpbWVSZW1haW5pbmcgPSAwO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgICAgLy8gR2l2ZSBleHRyYSB0aW1lIGluIHR1dG9yaWFsIHNvIHBsYXllcnMgY2FuIG5ldmVyIGdldCBzdHVja1xuICAgICAgICBjYWwudGltZVJlbWFpbmluZyA9IDEyO1xuICAgICAgICBjYWwuZmVlZGJhY2tUZXh0ID0gJ1Rha2UgeW91ciB0aW1lXHUyMDE0bG9jayB0aGUgbmVlZGxlIGluc2lkZSB0aGUgZ3JlZW4gYXJjISc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNvbXBsZXRlQ2FsaWJyYXRpb24oZmFsc2UpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2FtcGxlTGluZShsaW5lSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGxpbmUgPSB0aGlzLmxpbmVzW2xpbmVJbmRleF07XG4gICAgaWYgKCFsaW5lKSByZXR1cm47XG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmN1cnJlbnRTaGlmdDtcblxuICAgIC8vIFRyaWdnZXIgYSBuZXcgYW5vbWFseSB3aGVuIGNvb2xkb3duIGV4cGlyZXNcbiAgICBpZiAobGluZS5hbm9tYWx5ID09PSAnbm9uZScpIHtcbiAgICAgIGxpbmUuY29vbGRvd25TYW1wbGVzLS07XG4gICAgICBpZiAobGluZS5jb29sZG93blNhbXBsZXMgPD0gMCAmJiAhdGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgICAvLyBBdm9pZCBzdGFydGluZyB0d28gc2ltdWx0YW5lb3VzIGFub21hbGllcyBvbiB0aGUgZXhhY3Qgc2FtZSB0aWNrXG4gICAgICAgIGNvbnN0IG90aGVyRHJpZnRpbmcgPSB0aGlzLmxpbmVzLnNvbWUoKGwsIGlkeCkgPT4gaWR4ICE9PSBsaW5lSW5kZXggJiYgbC5hbm9tYWx5ICE9PSAnbm9uZScpO1xuICAgICAgICBpZiAob3RoZXJEcmlmdGluZyAmJiBNYXRoLnJhbmRvbSgpIDwgMC41NSkge1xuICAgICAgICAgIGxpbmUuY29vbGRvd25TYW1wbGVzID0gMztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjb25zdCBjaG9pY2VzID0gc2hpZnQuYWxsb3dlZEFub21hbGllcztcbiAgICAgICAgICBjb25zdCBwaWNrZWQgPSBjaG9pY2VzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNob2ljZXMubGVuZ3RoKV0gPz8gJ2RyaWZ0X3VwJztcbiAgICAgICAgICBsaW5lLmFub21hbHkgPSBwaWNrZWQ7XG4gICAgICAgICAgbGluZS5hbm9tYWx5QWdlID0gMDtcbiAgICAgICAgICBsaW5lLmFub21hbHlNZWFuT2Zmc2V0ID0gcGlja2VkID09PSAnc3RlcF9zaGlmdCcgPyAoTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEuNTUgOiAtMS41NSkgOiAwO1xuICAgICAgICAgIGxpbmUuYW5vbWFseVN0ZE11bHQgPSAxLjA7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFdm9sdmUgYWN0aXZlIGFub21hbHlcbiAgICBsZXQgc2lnbWEgPSAwO1xuICAgIGlmIChsaW5lLmFub21hbHkgPT09ICdub25lJykge1xuICAgICAgc2lnbWEgPSBjbGFtcChub3JtYWxSYW5kKCkgKiAwLjcyLCAtMi4wNSwgMi4wNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGxpbmUuYW5vbWFseUFnZSsrO1xuICAgICAgaWYgKGxpbmUuYW5vbWFseSA9PT0gJ2RyaWZ0X3VwJykge1xuICAgICAgICBsaW5lLmFub21hbHlNZWFuT2Zmc2V0ICs9IDAuMjY7XG4gICAgICAgIHNpZ21hID0gbGluZS5hbm9tYWx5TWVhbk9mZnNldCArIG5vcm1hbFJhbmQoKSAqIDAuNDI7XG4gICAgICB9IGVsc2UgaWYgKGxpbmUuYW5vbWFseSA9PT0gJ2RyaWZ0X2Rvd24nKSB7XG4gICAgICAgIGxpbmUuYW5vbWFseU1lYW5PZmZzZXQgLT0gMC4yNjtcbiAgICAgICAgc2lnbWEgPSBsaW5lLmFub21hbHlNZWFuT2Zmc2V0ICsgbm9ybWFsUmFuZCgpICogMC40MjtcbiAgICAgIH0gZWxzZSBpZiAobGluZS5hbm9tYWx5ID09PSAndmFyaWFuY2UnKSB7XG4gICAgICAgIGxpbmUuYW5vbWFseVN0ZE11bHQgPSBNYXRoLm1pbigyLjU1LCAxLjAgKyBsaW5lLmFub21hbHlBZ2UgKiAwLjIyKTtcbiAgICAgICAgLy8gQWx0ZXJuYXRlIHNpZ25zIHNsaWdodGx5IHNvIHdpZGVuaW5nIHNwcmVhZCBpcyB2aXN1YWxseSB1bm1pc3Rha2FibGVcbiAgICAgICAgY29uc3Qgc2lnbiA9IGxpbmUuYW5vbWFseUFnZSAlIDIgPT09IDAgPyAxIDogLTE7XG4gICAgICAgIGNvbnN0IG1hZyA9IE1hdGguYWJzKG5vcm1hbFJhbmQoKSkgKiAwLjc1ICogbGluZS5hbm9tYWx5U3RkTXVsdCArIDAuNTUgKiBsaW5lLmFub21hbHlTdGRNdWx0O1xuICAgICAgICBzaWdtYSA9IHNpZ24gKiBtYWc7XG4gICAgICB9IGVsc2UgaWYgKGxpbmUuYW5vbWFseSA9PT0gJ3N0ZXBfc2hpZnQnKSB7XG4gICAgICAgIGNvbnN0IGRpciA9IGxpbmUuYW5vbWFseU1lYW5PZmZzZXQgPj0gMCA/IDEgOiAtMTtcbiAgICAgICAgbGluZS5hbm9tYWx5TWVhbk9mZnNldCArPSBkaXIgKiAwLjE2O1xuICAgICAgICBzaWdtYSA9IGxpbmUuYW5vbWFseU1lYW5PZmZzZXQgKyBub3JtYWxSYW5kKCkgKiAwLjQ7XG4gICAgICB9XG5cbiAgICAgIC8vIER1cmluZyB0dXRvcmlhbCBzdGVwIDIsIGNhcCBkcmlmdCBzYWZlbHkgYmVsb3cgYnJlYWNoIHNvIHBsYXllciBsZWFybnMgc3RyZXNzLWZyZWVcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsQWN0aXZlICYmIHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPT09IDIpIHtcbiAgICAgICAgc2lnbWEgPSBjbGFtcChzaWdtYSwgMS4yLCAyLjc1KTtcbiAgICAgICAgbGluZS5hbm9tYWx5TWVhbk9mZnNldCA9IE1hdGgubWluKGxpbmUuYW5vbWFseU1lYW5PZmZzZXQsIDIuNDUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHNpZ21hID0gY2xhbXAoc2lnbWEsIC00LjEsIDQuMSk7XG4gICAgY29uc3QgYnJlYWNoID0gTWF0aC5hYnMoc2lnbWEpID49IEJSRUFDSF9TSUdNQTtcbiAgICBjb25zdCB3YXJuaW5nID0gIWJyZWFjaCAmJiAoTWF0aC5hYnMoc2lnbWEpID49IDEuNjUgfHwgKGxpbmUuYW5vbWFseSAhPT0gJ25vbmUnICYmIGxpbmUuYW5vbWFseUFnZSA+PSAzKSk7XG5cbiAgICBjb25zdCBwdDogRGF0YVBvaW50ID0ge1xuICAgICAgaW5kZXg6ICsrbGluZS5zYW1wbGVDb3VudGVyLFxuICAgICAgc2lnbWEsXG4gICAgICBhY3R1YWxWYWx1ZTogbGluZS5jb25maWcudGFyZ2V0TW0gKyBzaWdtYSAqIGxpbmUuY29uZmlnLnNpZ21hTW0sXG4gICAgICBicmVhY2gsXG4gICAgICB3YXJuaW5nLFxuICAgICAgYW5vbWFseTogbGluZS5hbm9tYWx5LFxuICAgIH07XG5cbiAgICBsaW5lLnBvaW50cy5wdXNoKHB0KTtcbiAgICBpZiAobGluZS5wb2ludHMubGVuZ3RoID4gTUFYX1BPSU5UUykgbGluZS5wb2ludHMuc2hpZnQoKTtcblxuICAgIGNvbnN0IHByZXZTdGF0dXMgPSBsaW5lLnN0YXR1cztcbiAgICBpZiAoYnJlYWNoKSB7XG4gICAgICBsaW5lLnN0YXR1cyA9ICdicmVhY2gnO1xuICAgICAgbGluZS5jb25zZWN1dGl2ZUJyZWFjaGVzKys7XG4gICAgICBsaW5lLnRvdGFsQnJlYWNoZXMrKztcbiAgICAgIHRoaXMuc2NyYXBSZWplY3RlZCsrO1xuICAgICAgdGhpcy5lZmZpY2llbmN5ID0gTWF0aC5tYXgoMCwgdGhpcy5lZmZpY2llbmN5IC0gNSk7XG4gICAgICB0aGlzLmVtaXQoe1xuICAgICAgICB0eXBlOiAnYnJlYWNoJyxcbiAgICAgICAgbGluZUluZGV4LFxuICAgICAgICBtZXNzYWdlOiBgJHtsaW5lLmNvbmZpZy5jb2RlfSBicmVhY2hlZCBDb250cm9sIExpbWl0ISBQYXJ0IHNjcmFwcGVkICgtNSUgRWZmaWNpZW5jeSkuYCxcbiAgICAgICAgdG9uZTogJ2JhZCcsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuY2hlY2tGYWlsdXJlQ29uZGl0aW9uKCk7XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIGxpbmUuY29uc2VjdXRpdmVCcmVhY2hlcyA+PSAzKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckNhbGlicmF0ZShsaW5lSW5kZXgsIHRydWUpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAod2FybmluZykge1xuICAgICAgbGluZS5zdGF0dXMgPSAnd2FybmluZyc7XG4gICAgICBpZiAocHJldlN0YXR1cyA9PT0gJ25vbWluYWwnKSB7XG4gICAgICAgIHRoaXMuZW1pdCh7IHR5cGU6ICd3YXJuJywgbGluZUluZGV4IH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3RpY2snLCBsaW5lSW5kZXggfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGxpbmUuc3RhdHVzID0gJ25vbWluYWwnO1xuICAgICAgdGhpcy5lbWl0KHsgdHlwZTogJ3RpY2snLCBsaW5lSW5kZXggfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzaGlmdCA9IHRoaXMuY3VycmVudFNoaWZ0O1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5jZWlsKCh0aGlzLmVmZmljaWVuY3kgLSAzNSkgLyAyMCkpLFxuICAgICAgc2hpZnRJbmRleDogdGhpcy5zaGlmdEluZGV4LFxuICAgICAgc2hpZnRUaW1lUmVtYWluaW5nOiBNYXRoLm1heCgwLCBzaGlmdC5kdXJhdGlvblNlYyAtIHRoaXMuc2hpZnRUaW1lRWxhcHNlZCksXG4gICAgICBlZmZpY2llbmN5OiBNYXRoLnJvdW5kKHRoaXMuZWZmaWNpZW5jeSksXG4gICAgICBiYXRjaGVzU2F2ZWQ6IHRoaXMuYmF0Y2hlc1NhdmVkLFxuICAgICAgc2NyYXBSZWplY3RlZDogdGhpcy5zY3JhcFJlamVjdGVkLFxuICAgICAgZmFsc2VBbGFybXM6IHRoaXMuZmFsc2VBbGFybXMsXG4gICAgICBwcmV2ZW50aXZlQ2F0Y2hlczogdGhpcy5wcmV2ZW50aXZlQ2F0Y2hlcyxcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgdHV0b3JpYWxTdGVwSW5kZXg6IHRoaXMudHV0b3JpYWxTdGVwSW5kZXgsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgYWN0aXZlTGluZXM6IHRoaXMubGluZXMubGVuZ3RoLFxuICAgICAgICBjYWxpYnJhdGluZzogdGhpcy5zY3JlZW4gPT09ICdjYWxpYnJhdGluZycsXG4gICAgICAgIGxpbmVTdGF0dXNlczogdGhpcy5saW5lcy5tYXAoKGwpID0+IGwuc3RhdHVzKSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IHJlbmRlckxpbmVDaGFydCwgcmVuZGVyVmFsdmVEaWFsIH0gZnJvbSAnLi9yZW5kZXJlcic7XG5pbXBvcnQgeyBDT05DRVBUUywgU0hJRlRTLCBUVVRPUklBTF9TVEVQUyB9IGZyb20gJy4vc2hpZnRzJztcbmltcG9ydCB7IFNpbXVsYXRpb25FbmdpbmUgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0RW50cnksIFJvb3RDYXVzZUlkLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0RWZmaWNpZW5jeTogMCxcbiAgc2hpZnRzQ2xlYXJlZDogMCxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxufTtcblxuY29uc3QgU0FWRV9LRVkgPSAnY2x3X3Byb2dyZXNzX3YxJztcblxuY2xhc3MgQ29udHJvbExpbWl0V2F0Y2hBcHAge1xuICBwcml2YXRlIHNpbSA9IG5ldyBTaW11bGF0aW9uRW5naW5lKCk7XG4gIHByaXZhdGUgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuXG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuICBwcml2YXRlIGVsYXBzZWRTZWMgPSAwO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBjb25jZXB0UmV0dXJuU2NyZWVuOiAncGxheWluZycgfCAndGl0bGUnID0gJ3BsYXlpbmcnO1xuICBwcml2YXRlIGlzVG91Y2hEZXZpY2UgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZENvbmZpcm0gPSBmYWxzZTtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBodWRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpITtcbiAgcHJpdmF0ZSBodWRTaGlmdEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zaGlmdC1iYWRnZScpITtcbiAgcHJpdmF0ZSBodWRTaGlmdE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNoaWZ0LW5hbWUnKSE7XG4gIHByaXZhdGUgaHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuICBwcml2YXRlIGh1ZFByb2dyZXNzRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZ3Jlc3MtZmlsbCcpITtcbiAgcHJpdmF0ZSBodWRFZmZpY2llbmN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lZmZpY2llbmN5JykhO1xuICBwcml2YXRlIGh1ZFNhdmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zYXZlZCcpITtcbiAgcHJpdmF0ZSBodWRTY3JhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NyYXAnKSE7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSE7XG4gIHByaXZhdGUgbXV0ZUljb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1pY29uJykhO1xuXG4gIHByaXZhdGUgbGluZXNHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xpbmVzLWdyaWQnKSE7XG4gIHByaXZhdGUgbGluZUNhcmRzID0gW1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaW5lLWNhcmQtMCcpISxcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGluZS1jYXJkLTEnKSEsXG4gIF07XG4gIHByaXZhdGUgbGluZUNhbnZhc2VzID0gW1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFydC1jYW52YXMtMCcpIGFzIEhUTUxDYW52YXNFbGVtZW50LFxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFydC1jYW52YXMtMScpIGFzIEhUTUxDYW52YXNFbGVtZW50LFxuICBdO1xuICBwcml2YXRlIGxpbmVMZWRzID0gW1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaW5lLWxlZC0wJykhLFxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsaW5lLWxlZC0xJykhLFxuICBdO1xuICBwcml2YXRlIGxpbmVTdGF0dXNlcyA9IFtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGluZS1zdGF0dXMtMCcpISxcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGluZS1zdGF0dXMtMScpISxcbiAgXTtcbiAgcHJpdmF0ZSBsaW5lTGFzdFZhbHMgPSBbXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xpbmUtbGFzdC12YWwtMCcpISxcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGluZS1sYXN0LXZhbC0xJykhLFxuICBdO1xuICBwcml2YXRlIGxpbmVIaW50cyA9IFtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGluZS1oaW50LTAnKSEsXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xpbmUtaGludC0xJykhLFxuICBdO1xuICBwcml2YXRlIGJ0bkNhbGlicmF0ZXMgPSBbXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jYWxpYnJhdGUtMCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2FsaWJyYXRlLTEnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgXTtcblxuICAvLyBPdmVybGF5c1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHRpdGxlQmVzdEVmZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LWVmZicpITtcbiAgcHJpdmF0ZSB0aXRsZVNoaWZ0c0NsZWFyZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2hpZnRzLWNsZWFyZWQnKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc2hpZnRTZWxlY3RSb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hpZnQtc2VsZWN0LXJvdycpITtcblxuICBwcml2YXRlIHR1dG9yaWFsQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhbm5lcicpITtcbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXBQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLXN0ZXAtcGlsbCcpITtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLXRpdGxlJykhO1xuICBwcml2YXRlIHR1dG9yaWFsQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1ib2R5JykhO1xuICBwcml2YXRlIHR1dG9yaWFsQWN0aW9uSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0dXRvcmlhbC1hY3Rpb24taGludCcpITtcbiAgcHJpdmF0ZSBidG5UdXRvcmlhbE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXR1dG9yaWFsLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Ta2lwVHV0b3JpYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNraXAtdHV0b3JpYWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNhbGlicmF0aW9uTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FsaWJyYXRpb24tbW9kYWwnKSE7XG4gIHByaXZhdGUgY2FsTW9kZUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbC1tb2RlLWJhZGdlJykhO1xuICBwcml2YXRlIGNhbExpbmVUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYWwtbGluZS10aXRsZScpITtcbiAgcHJpdmF0ZSBjYWxUaW1lclZhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYWwtdGltZXItdmFsJykhO1xuICBwcml2YXRlIGNhbFJvb3RDYXVzZVBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhbC1yb290LWNhdXNlLXBhbmVsJykhO1xuICBwcml2YXRlIGNhbERpYWxTdGFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYWwtZGlhbC1zdGFnZScpITtcbiAgcHJpdmF0ZSB2YWx2ZUNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWx2ZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjYWxWYWx2ZXNJbmRpY2F0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FsLXZhbHZlcy1pbmRpY2F0b3InKSE7XG4gIHByaXZhdGUgY2FsRmVlZGJhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FsLWZlZWRiYWNrJykhO1xuICBwcml2YXRlIGJ0blZhbHZlTG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdmFsdmUtbG9jaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgY29uY2VwdEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYmFkZ2UnKSE7XG4gIHByaXZhdGUgY29uY2VwdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29uY2VwdEJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1ib2R5JykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXAnKSE7XG4gIHByaXZhdGUgYnRuQ29uY2VwdE9rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW9rJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5QmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1iYWRnZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5R3JhZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1ncmFkZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGFrZWF3YXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10YWtlYXdheScpITtcbiAgcHJpdmF0ZSBzdW1FZmYgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWVmZicpITtcbiAgcHJpdmF0ZSBzdW1TYXZlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2F2ZWQnKSE7XG4gIHByaXZhdGUgc3VtU2NyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXNjcmFwJykhO1xuICBwcml2YXRlIHN1bUZhbHNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1mYWxzZScpITtcbiAgcHJpdmF0ZSBidG5TdW1tYXJ5UmVwbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blN1bW1hcnlOZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdW1tYXJ5LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0Q29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWNvbnRhaW5lcicpITtcbiAgcHJpdmF0ZSBzZWxlY3RlZFRpdGxlU2hpZnQgPSAwO1xuXG4gIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5pc1RvdWNoRGV2aWNlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICB0aGlzLnVwZGF0ZURldmljZUxhYmVscygpO1xuXG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgZG9jdW1lbnQuZm9udHM/LnJlYWR5Py5jYXRjaCgoKSA9PiB1bmRlZmluZWQpLFxuICAgICAgdGhpcy5zb3VuZC5pbml0KCksXG4gICAgICB0aGlzLmh5ZHJhdGVTYXZlKCksXG4gICAgXSk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZVRpdGxlTWV0cmljcygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZVVJKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiB0aGlzLnNhdmUgfSksIHsgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG5cbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5sb29wKHRoaXMubGFzdEZyYW1lTXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAgICAgICAuLi5sb2FkZWQsXG4gICAgICAgICAgYmVzdEVmZmljaWVuY3k6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdEVmZmljaWVuY3kpID8gbG9hZGVkLmJlc3RFZmZpY2llbmN5ISA6IDAsXG4gICAgICAgICAgc2hpZnRzQ2xlYXJlZDogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5zaGlmdHNDbGVhcmVkKSA/IGxvYWRlZC5zaGlmdHNDbGVhcmVkISA6IDAsXG4gICAgICAgICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4obG9hZGVkLnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgICAgICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkobG9hZGVkLnNlZW5Db25jZXB0cykgPyBsb2FkZWQuc2VlbkNvbmNlcHRzIDogW10sXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmUgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmUpLmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZURldmljZUxhYmVscygpOiB2b2lkIHtcbiAgICBjb25zdCBhdHRyID0gdGhpcy5pc1RvdWNoRGV2aWNlID8gJ2RhdGEtdG91Y2gnIDogJ2RhdGEtZGVza3RvcCc7XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLWRlc2t0b3BdJykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGNvbnN0IHR4dCA9IGVsLmdldEF0dHJpYnV0ZShhdHRyKTtcbiAgICAgIGlmICh0eHQgIT09IG51bGwpIGVsLnRleHRDb250ZW50ID0gdHh0O1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUaXRsZU1ldHJpY3MoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZUJlc3RFZmYudGV4dENvbnRlbnQgPSB0aGlzLnNhdmUuYmVzdEVmZmljaWVuY3kgPiAwID8gYCR7dGhpcy5zYXZlLmJlc3RFZmZpY2llbmN5fSVgIDogJy0tJSc7XG4gICAgdGhpcy50aXRsZVNoaWZ0c0NsZWFyZWQudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNhdmUuc2hpZnRzQ2xlYXJlZH0gLyAke1NISUZUUy5sZW5ndGh9YDtcblxuICAgIGlmICh0aGlzLnNhdmUuc2hpZnRzQ2xlYXJlZCA+IDApIHtcbiAgICAgIHRoaXMuc2hpZnRTZWxlY3RSb3cuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBjb25zdCBjaGlwcyA9IHRoaXMuc2hpZnRTZWxlY3RSb3cucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zaGlmdC1jaGlwJyk7XG4gICAgICBjaGlwcy5mb3JFYWNoKChjaGlwKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihjaGlwLmRhdGFzZXQuc2hpZnQpO1xuICAgICAgICBjb25zdCB1bmxvY2tlZCA9IGlkeCA8PSB0aGlzLnNhdmUuc2hpZnRzQ2xlYXJlZDtcbiAgICAgICAgY2hpcC5kaXNhYmxlZCA9ICF1bmxvY2tlZDtcbiAgICAgICAgY2hpcC5zdHlsZS5vcGFjaXR5ID0gdW5sb2NrZWQgPyAnMScgOiAnMC40NSc7XG4gICAgICAgIGNoaXAuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaWR4ID09PSB0aGlzLnNlbGVjdGVkVGl0bGVTaGlmdCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuYnRuU3RhcnQudGV4dENvbnRlbnQgPSBgU1RBUlQgU0hJRlQgJHt0aGlzLnNlbGVjdGVkVGl0bGVTaGlmdCArIDF9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTVEFSVCBTSElGVCAxJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgdW5sb2NrQXVkaW8gPSAoKSA9PiB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdW5sb2NrQXVkaW8sIHsgb25jZTogdHJ1ZSB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9ja0F1ZGlvLCB7IG9uY2U6IHRydWUgfSk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgY29uc3QgcnVuVHV0b3JpYWwgPSB0aGlzLnNlbGVjdGVkVGl0bGVTaGlmdCA9PT0gMCAmJiAhdGhpcy5zYXZlLnR1dG9yaWFsQ29tcGxldGVkO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMuc2VsZWN0ZWRUaXRsZVNoaWZ0LCBydW5UdXRvcmlhbCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNoaWZ0U2VsZWN0Um93LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCkuY2xvc2VzdDxIVE1MQnV0dG9uRWxlbWVudD4oJy5zaGlmdC1jaGlwJyk7XG4gICAgICBpZiAoIXRhcmdldCB8fCB0YXJnZXQuZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuc291bmQucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUaXRsZVNoaWZ0ID0gTnVtYmVyKHRhcmdldC5kYXRhc2V0LnNoaWZ0KSB8fCAwO1xuICAgICAgdGhpcy51cGRhdGVUaXRsZU1ldHJpY3MoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ2FsaWJyYXRlcy5mb3JFYWNoKChidG4sIGlkeCkgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2ltLnRyaWdnZXJDYWxpYnJhdGUoaWR4KTtcbiAgICAgICAgdGhpcy5wcm9jZXNzU2ltRXZlbnRzKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVHV0b3JpYWxOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgaWYgKHRoaXMuc2ltLnR1dG9yaWFsU3RlcEluZGV4ID09PSAzKSB7XG4gICAgICAgIHRoaXMuc2F2ZS50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2ltLmFkdmFuY2VUdXRvcmlhbCgpO1xuICAgICAgdGhpcy5zeW5jVHV0b3JpYWxCYW5uZXIoKTtcbiAgICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ta2lwVHV0b3JpYWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnNhdmUudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgdGhpcy5zaW0uc2tpcFR1dG9yaWFsKCk7XG4gICAgICB0aGlzLnN5bmNUdXRvcmlhbEJhbm5lcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5WYWx2ZUxvY2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNpbS5hdHRlbXB0VmFsdmVMb2NrKCk7XG4gICAgICB0aGlzLnByb2Nlc3NTaW1FdmVudHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMudmFsdmVDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zaW0uYXR0ZW1wdFZhbHZlTG9jaygpO1xuICAgICAgdGhpcy5wcm9jZXNzU2ltRXZlbnRzKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmMtb3B0aW9ucycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSAoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQpLmNsb3Nlc3Q8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcucmMtYnRuJyk7XG4gICAgICBpZiAoIWJ0bikgcmV0dXJuO1xuICAgICAgY29uc3QgY2F1c2UgPSBidG4uZGF0YXNldC5jYXVzZSBhcyBSb290Q2F1c2VJZDtcbiAgICAgIHRoaXMuc2ltLnNlbGVjdFJvb3RDYXVzZShjYXVzZSk7XG4gICAgICB0aGlzLnN5bmNDYWxpYnJhdGlvbk1vZGFsKCk7XG4gICAgICB0aGlzLnByb2Nlc3NTaW1FdmVudHMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdE9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5jbG9zZUNvbmNlcHRNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMub3BlbkNvbmNlcHRNb2RhbChDT05DRVBUUy5zcGNfYmFzaWNzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlVUkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuU3VtbWFyeVJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCh0aGlzLnNpbS5zaGlmdEluZGV4LCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN1bW1hcnlOZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgY29uc3QgbmV4dElkeCA9IHRoaXMuc2ltLnNoaWZ0SW5kZXggKyAxO1xuICAgICAgaWYgKG5leHRJZHggPCBTSElGVFMubGVuZ3RoICYmIHRoaXMuc2ltLmVmZmljaWVuY3kgPj0gNjApIHtcbiAgICAgICAgdGhpcy5zdGFydFNoaWZ0KG5leHRJZHgsIGZhbHNlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucmV0dXJuVG9UaXRsZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUucmVwZWF0KSByZXR1cm47XG4gICAgICBpZiAoZS5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZVVJKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChlLmNvZGUgPT09ICdLZXlIJyAmJiB0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLm9wZW5Db25jZXB0TW9kYWwoQ09OQ0VQVFMuc3BjX2Jhc2ljcyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ2NvbmNlcHQnKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInIHx8IGUuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jbG9zZUNvbmNlcHRNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ2NhbGlicmF0aW5nJykge1xuICAgICAgICBpZiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNpbS5hdHRlbXB0VmFsdmVMb2NrKCk7XG4gICAgICAgICAgdGhpcy5wcm9jZXNzU2ltRXZlbnRzKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0RpZ2l0MScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zaW0udHJpZ2dlckNhbGlicmF0ZSgwKTtcbiAgICAgICAgICB0aGlzLnByb2Nlc3NTaW1FdmVudHMoKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDInICYmIHRoaXMuc2ltLmxpbmVzLmxlbmd0aCA+IDEpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zaW0udHJpZ2dlckNhbGlicmF0ZSgxKTtcbiAgICAgICAgICB0aGlzLnByb2Nlc3NTaW1FdmVudHMoKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgLy8gU21hcnQgY2FsaWJyYXRlOiBwaWNrIHRoZSBtb3N0IHVyZ2VudCBsaW5lIChicmVhY2ggPiB3YXJuaW5nID4gbGluZSAwKVxuICAgICAgICAgIGNvbnN0IHRhcmdldElkeCA9IHRoaXMuZmluZE1vc3RVcmdlbnRMaW5lKCk7XG4gICAgICAgICAgdGhpcy5zaW0udHJpZ2dlckNhbGlicmF0ZSh0YXJnZXRJZHgpO1xuICAgICAgICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGZpbmRNb3N0VXJnZW50TGluZSgpOiBudW1iZXIge1xuICAgIGNvbnN0IGJyZWFjaElkeCA9IHRoaXMuc2ltLmxpbmVzLmZpbmRJbmRleCgobCkgPT4gbC5zdGF0dXMgPT09ICdicmVhY2gnKTtcbiAgICBpZiAoYnJlYWNoSWR4ID49IDApIHJldHVybiBicmVhY2hJZHg7XG4gICAgY29uc3Qgd2FybklkeCA9IHRoaXMuc2ltLmxpbmVzLmZpbmRJbmRleCgobCkgPT4gbC5zdGF0dXMgPT09ICd3YXJuaW5nJyk7XG4gICAgaWYgKHdhcm5JZHggPj0gMCkgcmV0dXJuIHdhcm5JZHg7XG4gICAgcmV0dXJuIDA7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0U2hpZnQoc2hpZnRJbmRleDogbnVtYmVyLCBydW5UdXRvcmlhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2FsaWJyYXRpb25Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuc2ltLnN0YXJ0U2hpZnQoc2hpZnRJbmRleCwgcnVuVHV0b3JpYWwpO1xuXG4gICAgY29uc3QgaXNEdWFsID0gdGhpcy5zaW0ubGluZXMubGVuZ3RoID4gMTtcbiAgICB0aGlzLmxpbmVzR3JpZC5jbGFzc0xpc3QudG9nZ2xlKCdzaW5nbGUtbGluZScsICFpc0R1YWwpO1xuICAgIHRoaXMubGluZXNHcmlkLmNsYXNzTGlzdC50b2dnbGUoJ2R1YWwtbGluZScsIGlzRHVhbCk7XG4gICAgdGhpcy5saW5lQ2FyZHNbMV0uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzRHVhbCk7XG5cbiAgICB0aGlzLnN5bmNUdXRvcmlhbEJhbm5lcigpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuXG4gICAgLy8gQXV0by10cmlnZ2VyIFNoaWZ0IGludHJvIGNvbmNlcHQgd2l6YXJkIGlmIHVuc2VlblxuICAgIGNvbnN0IGNvbmNlcHRJZCA9IHRoaXMuc2ltLmN1cnJlbnRTaGlmdC5pbnRyb0NvbmNlcHRJZDtcbiAgICBpZiAoY29uY2VwdElkICYmIENPTkNFUFRTW2NvbmNlcHRJZF0gJiYgIXRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoY29uY2VwdElkKSkge1xuICAgICAgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5wdXNoKGNvbmNlcHRJZCk7XG4gICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICB0aGlzLm9wZW5Db25jZXB0TW9kYWwoQ09OQ0VQVFNbY29uY2VwdElkXSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZXR1cm5Ub1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5saW5lc0dyaWQuY2xhc3NMaXN0LmFkZCgnc2luZ2xlLWxpbmUnKTtcbiAgICB0aGlzLmxpbmVzR3JpZC5jbGFzc0xpc3QucmVtb3ZlKCdkdWFsLWxpbmUnKTtcbiAgICB0aGlzLmxpbmVDYXJkc1sxXS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNpbS5pbml0VGl0bGVEZW1vKCk7XG4gICAgdGhpcy51cGRhdGVUaXRsZU1ldHJpY3MoKTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkNvbmNlcHRNb2RhbChjb25jZXB0OiBDb25jZXB0RW50cnkpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAncGxheWluZycgfHwgdGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmNvbmNlcHRSZXR1cm5TY3JlZW4gPSB0aGlzLnNpbS5zY3JlZW47XG4gICAgfVxuICAgIHRoaXMuc2ltLnNjcmVlbiA9ICdjb25jZXB0JztcbiAgICB0aGlzLmNvbmNlcHRCYWRnZS50ZXh0Q29udGVudCA9IGNvbmNlcHQuYmFkZ2U7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBjb25jZXB0LnRpdGxlO1xuICAgIHRoaXMuY29uY2VwdEJvZHkuaW5uZXJIVE1MID0gY29uY2VwdC5wYXJhZ3JhcGhzLm1hcCgocCkgPT4gYDxwPiR7cH08L3A+YCkuam9pbignJyk7XG4gICAgdGhpcy5jb25jZXB0VGlwLnRleHRDb250ZW50ID0gY29uY2VwdC50aXA7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlQ29uY2VwdE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2ltLnNjcmVlbiA9IHRoaXMuY29uY2VwdFJldHVyblNjcmVlbjtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1R1dG9yaWFsQmFubmVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zaW0udHV0b3JpYWxBY3RpdmUgfHwgdGhpcy5zaW0uc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2ltLnNjcmVlbiA9PT0gJ3N1bW1hcnknKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzdGVwID0gVFVUT1JJQUxfU1RFUFNbdGhpcy5zaW0udHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgIGlmICghc3RlcCkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50dXRvcmlhbEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcFBpbGwudGV4dENvbnRlbnQgPSBzdGVwLnBpbGw7XG4gICAgdGhpcy50dXRvcmlhbFRpdGxlLnRleHRDb250ZW50ID0gc3RlcC50aXRsZTtcbiAgICB0aGlzLnR1dG9yaWFsQm9keS50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aW9uSGludC50ZXh0Q29udGVudCA9IHN0ZXAuYWN0aW9uSGludDtcblxuICAgIGlmIChzdGVwLndhaXRGb3JBY3Rpb24gPT09ICdjYWxpYnJhdGUnKSB7XG4gICAgICB0aGlzLmJ0blR1dG9yaWFsTmV4dC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5UdXRvcmlhbE5leHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0blR1dG9yaWFsTmV4dC50ZXh0Q29udGVudCA9IHRoaXMuc2ltLnR1dG9yaWFsU3RlcEluZGV4ID09PSAzID8gJ1NUQVJUIFdBVENIJyA6ICdORVhUJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNDYWxpYnJhdGlvbk1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IGNhbCA9IHRoaXMuc2ltLmNhbGlicmF0aW9uO1xuICAgIGlmICh0aGlzLnNpbS5zY3JlZW4gIT09ICdjYWxpYnJhdGluZycgfHwgIWNhbC5hY3RpdmUpIHtcbiAgICAgIHRoaXMuY2FsaWJyYXRpb25Nb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5jYWxpYnJhdGlvbk1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGNvbnN0IGxpbmUgPSB0aGlzLnNpbS5saW5lc1tjYWwubGluZUluZGV4XTtcbiAgICB0aGlzLmNhbE1vZGVCYWRnZS50ZXh0Q29udGVudCA9IGNhbC5pc0VtZXJnZW5jeSA/ICdFTUVSR0VOQ1kgSU5URVJMT0NLJyA6ICdQUkVWRU5USVZFIENBTElCUkFUSU9OJztcbiAgICB0aGlzLmNhbE1vZGVCYWRnZS5jbGFzc05hbWUgPSBgYmFkZ2UgJHtjYWwuaXNFbWVyZ2VuY3kgPyAnYmFkZ2UtcmVkJyA6ICdiYWRnZS1za3knfWA7XG4gICAgdGhpcy5jYWxMaW5lVGl0bGUudGV4dENvbnRlbnQgPSBgJHtsaW5lPy5jb25maWcuY29kZSA/PyAnTElORSBBJ30gXHUwMEI3IFNFTlNPUiBWQUxWRSBMT0NLYDtcbiAgICB0aGlzLmNhbFRpbWVyVmFsLnRleHRDb250ZW50ID0gYCR7Y2FsLnRpbWVSZW1haW5pbmcudG9GaXhlZCgxKX1zYDtcbiAgICB0aGlzLmNhbFRpbWVyVmFsLnN0eWxlLmNvbG9yID0gY2FsLnRpbWVSZW1haW5pbmcgPD0gMy41ID8gJyNlZjQ0NDQnIDogJyNmNTllMGInO1xuXG4gICAgdGhpcy5jYWxSb290Q2F1c2VQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhY2FsLnJvb3RDYXVzZVBlbmRpbmcpO1xuICAgIHRoaXMuY2FsRGlhbFN0YWdlLnN0eWxlLm9wYWNpdHkgPSBjYWwucm9vdENhdXNlUGVuZGluZyA/ICcwLjM1JyA6ICcxJztcbiAgICB0aGlzLmJ0blZhbHZlTG9jay5kaXNhYmxlZCA9IGNhbC5yb290Q2F1c2VQZW5kaW5nO1xuXG4gICAgdGhpcy5jYWxGZWVkYmFjay50ZXh0Q29udGVudCA9IGNhbC5mZWVkYmFja1RleHQ7XG4gICAgdGhpcy5jYWxGZWVkYmFjay5zdHlsZS5jb2xvciA9XG4gICAgICBjYWwuZmVlZGJhY2tUb25lID09PSAnZ29vZCcgPyAnIzM0ZDM5OScgOiBjYWwuZmVlZGJhY2tUb25lID09PSAnYmFkJyA/ICcjZjg3MTcxJyA6ICcjOWJiMWM5JztcblxuICAgIC8vIFVwZGF0ZSB2YWx2ZSBwaXBzXG4gICAgY29uc3QgcGlwcyA9IHRoaXMuY2FsVmFsdmVzSW5kaWNhdG9yLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcudmFsdmUtcGlwJyk7XG4gICAgcGlwcy5mb3JFYWNoKChwaXAsIGlkeCkgPT4ge1xuICAgICAgcGlwLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlkeCA+PSBjYWwudG90YWxWYWx2ZXMpO1xuICAgICAgcGlwLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIGlkeCA8IGNhbC5sb2NrZWRWYWx2ZXMpO1xuICAgICAgcGlwLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlkeCA9PT0gY2FsLmxvY2tlZFZhbHZlcyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5TdW1tYXJ5TW9kYWwocGFzc2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLnNpbS5jdXJyZW50U2hpZnQ7XG4gICAgY29uc3QgZWZmID0gTWF0aC5yb3VuZCh0aGlzLnNpbS5lZmZpY2llbmN5KTtcblxuICAgIGlmIChwYXNzZWQpIHtcbiAgICAgIHRoaXMuc2F2ZS5iZXN0RWZmaWNpZW5jeSA9IE1hdGgubWF4KHRoaXMuc2F2ZS5iZXN0RWZmaWNpZW5jeSwgZWZmKTtcbiAgICAgIHRoaXMuc2F2ZS5zaGlmdHNDbGVhcmVkID0gTWF0aC5tYXgodGhpcy5zYXZlLnNoaWZ0c0NsZWFyZWQsIHRoaXMuc2ltLnNoaWZ0SW5kZXggKyAxKTtcbiAgICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB9XG5cbiAgICBjb25zdCBncmFkZSA9ICFwYXNzZWQgPyAnRicgOiBlZmYgPj0gOTUgPyAnUycgOiBlZmYgPj0gODUgPyAnQScgOiBlZmYgPj0gNzIgPyAnQicgOiAnQyc7XG4gICAgdGhpcy5zdW1tYXJ5QmFkZ2UudGV4dENvbnRlbnQgPSBwYXNzZWQgPyAnU0hJRlQgQ09NUExFVEUnIDogJ0VGRklDSUVOQ1kgQ1JJVElDQUwnO1xuICAgIHRoaXMuc3VtbWFyeUJhZGdlLmNsYXNzTmFtZSA9IGBiYWRnZSAke3Bhc3NlZCA/ICdiYWRnZS1lbWVyYWxkJyA6ICdiYWRnZS1yZWQnfWA7XG4gICAgdGhpcy5zdW1tYXJ5VGl0bGUudGV4dENvbnRlbnQgPSBwYXNzZWRcbiAgICAgID8gYCR7c2hpZnQuYmFkZ2V9OiAke3NoaWZ0Lm5hbWV9IENsZWFyZWQhYFxuICAgICAgOiBgJHtzaGlmdC5iYWRnZX0gSGFsdGVkIFx1MjAxNCBUb28gTXVjaCBTY3JhcGA7XG5cbiAgICB0aGlzLnN1bW1hcnlHcmFkZS50ZXh0Q29udGVudCA9IGdyYWRlO1xuICAgIHRoaXMuc3VtbWFyeUdyYWRlLnN0eWxlLmJvcmRlckNvbG9yID0gcGFzc2VkID8gJyMyZGQ0YmYnIDogJyNlZjQ0NDQnO1xuICAgIHRoaXMuc3VtbWFyeUdyYWRlLnN0eWxlLmNvbG9yID0gcGFzc2VkID8gJyMyZGQ0YmYnIDogJyNlZjQ0NDQnO1xuICAgIHRoaXMuc3VtbWFyeVRha2Vhd2F5LnRleHRDb250ZW50ID0gcGFzc2VkXG4gICAgICA/IHNoaWZ0LnRha2Vhd2F5XG4gICAgICA6ICdDb250cm9sIGxpbWl0IGJyZWFjaGVzIHNjcmFwcGVkIHRvbyBtYW55IGJhdGNoZXMuIFdhdGNoIGZvciB0cmVuZHMgZWFybHkgYW5kIGxvY2sgdGhlIGNhbGlicmF0aW9uIHZhbHZlcyBiZWZvcmUgcGFydHMgY3Jvc3MgdGhlIHJlZCBsaW5lcyEnO1xuXG4gICAgdGhpcy5zdW1FZmYudGV4dENvbnRlbnQgPSBgJHtlZmZ9JWA7XG4gICAgdGhpcy5zdW1TYXZlZC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLmJhdGNoZXNTYXZlZH1gO1xuICAgIHRoaXMuc3VtU2NyYXAudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNpbS5zY3JhcFJlamVjdGVkfWA7XG4gICAgdGhpcy5zdW1GYWxzZS50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLmZhbHNlQWxhcm1zfWA7XG5cbiAgICBjb25zdCBoYXNOZXh0ID0gcGFzc2VkICYmIHRoaXMuc2ltLnNoaWZ0SW5kZXggKyAxIDwgU0hJRlRTLmxlbmd0aDtcbiAgICB0aGlzLmJ0blN1bW1hcnlOZXh0LnRleHRDb250ZW50ID0gaGFzTmV4dCA/IGBORVhUOiBTSElGVCAke3RoaXMuc2ltLnNoaWZ0SW5kZXggKyAyfWAgOiAnTUFJTiBDT05TT0xFJztcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1RvYXN0KHRleHQ6IHN0cmluZywgdG9uZTogJ2dvb2QnIHwgJ3dhcm4nIHwgJ2JhZCcgPSAnd2FybicpOiB2b2lkIHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGVsLmNsYXNzTmFtZSA9IGB0b2FzdCB0b2FzdC0ke3RvbmV9YDtcbiAgICBlbC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy50b2FzdENvbnRhaW5lci5hcHBlbmRDaGlsZChlbCk7XG4gICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgZWwucmVtb3ZlKCk7XG4gICAgfSwgMzAwMCk7XG4gIH1cblxuICBwcml2YXRlIHByb2Nlc3NTaW1FdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgZXZlbnRzID0gdGhpcy5zaW0uZHJhaW5FdmVudHMoKTtcbiAgICBmb3IgKGNvbnN0IGV2IG9mIGV2ZW50cykge1xuICAgICAgc3dpdGNoIChldi50eXBlKSB7XG4gICAgICAgIGNhc2UgJ3RpY2snOlxuICAgICAgICAgIHRoaXMuc291bmQucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjI1IH0pO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICd3YXJuJzpcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3dhcm4nLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnYnJlYWNoJzpcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3NjcmFwJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgICAgICBpZiAoZXYubWVzc2FnZSkgdGhpcy5zaG93VG9hc3QoZXYubWVzc2FnZSwgJ2JhZCcpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdmYWxzZV9hbGFybSc6XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdmYWxzZV9hbGFybScsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgICAgICAgaWYgKGV2Lm1lc3NhZ2UpIHRoaXMuc2hvd1RvYXN0KGV2Lm1lc3NhZ2UsICd3YXJuJyk7XG4gICAgICAgICAgaWYgKCF0aGlzLnNpbS50dXRvcmlhbEFjdGl2ZSAmJiAhdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcygnZmFsc2VfYWxhcm0nKSkge1xuICAgICAgICAgICAgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5wdXNoKCdmYWxzZV9hbGFybScpO1xuICAgICAgICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICAgICAgICAgICAgdGhpcy5vcGVuQ29uY2VwdE1vZGFsKENPTkNFUFRTLmZhbHNlX2FsYXJtKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2NhbF9vcGVuJzpcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICAgICAgdGhpcy5zeW5jQ2FsaWJyYXRpb25Nb2RhbCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdjYWxfdmFsdmVfbG9jayc6XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCd2YWx2ZV9sb2NrJywgeyByYXRlOiBldi5idWxsc2V5ZSA/IDEuMTggOiAxLjAgfSk7XG4gICAgICAgICAgdGhpcy5zeW5jQ2FsaWJyYXRpb25Nb2RhbCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdjYWxfdmFsdmVfbWlzcyc6XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCd2YWx2ZV9taXNzJyk7XG4gICAgICAgICAgdGhpcy5zeW5jQ2FsaWJyYXRpb25Nb2RhbCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdjYWxfc3VjY2Vzcyc6XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCdjYWxpYnJhdGVfb2snKTtcbiAgICAgICAgICB0aGlzLnN5bmNDYWxpYnJhdGlvbk1vZGFsKCk7XG4gICAgICAgICAgaWYgKGV2Lm1lc3NhZ2UpIHRoaXMuc2hvd1RvYXN0KGV2Lm1lc3NhZ2UsICdnb29kJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2NhbF9mYWlsJzpcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXkoJ3NjcmFwJyk7XG4gICAgICAgICAgdGhpcy5zeW5jQ2FsaWJyYXRpb25Nb2RhbCgpO1xuICAgICAgICAgIGlmIChldi5tZXNzYWdlKSB0aGlzLnNob3dUb2FzdChldi5tZXNzYWdlLCAnYmFkJyk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3R1dG9yaWFsX3N0ZXAnOlxuICAgICAgICAgIHRoaXMuc3luY1R1dG9yaWFsQmFubmVyKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3NoaWZ0X2NvbXBsZXRlJzoge1xuICAgICAgICAgIGNvbnN0IHBhc3NlZCA9IHRoaXMuc2ltLmVmZmljaWVuY3kgPj0gNjA7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5KHBhc3NlZCA/ICdzaGlmdF9jbGVhcicgOiAnc2NyYXAnKTtcbiAgICAgICAgICB0aGlzLm9wZW5TdW1tYXJ5TW9kYWwocGFzc2VkKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdnYW1lX292ZXInOlxuICAgICAgICAgIHRoaXMuc291bmQucGxheSgnc2NyYXAnKTtcbiAgICAgICAgICB0aGlzLm9wZW5TdW1tYXJ5TW9kYWwoZmFsc2UpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBzaGlmdCA9IHRoaXMuc2ltLmN1cnJlbnRTaGlmdDtcbiAgICBjb25zdCByZW0gPSBNYXRoLm1heCgwLCBzaGlmdC5kdXJhdGlvblNlYyAtIHRoaXMuc2ltLnNoaWZ0VGltZUVsYXBzZWQpO1xuICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHJlbSAvIDYwKTtcbiAgICBjb25zdCBzZWNzID0gTWF0aC5mbG9vcihyZW0gJSA2MCk7XG5cbiAgICB0aGlzLmh1ZFNoaWZ0QmFkZ2UudGV4dENvbnRlbnQgPSBzaGlmdC5iYWRnZTtcbiAgICB0aGlzLmh1ZFNoaWZ0TmFtZS50ZXh0Q29udGVudCA9IHNoaWZ0Lm5hbWU7XG4gICAgdGhpcy5odWRUaW1lci50ZXh0Q29udGVudCA9IHRoaXMuc2ltLnR1dG9yaWFsQWN0aXZlXG4gICAgICA/ICdHVUlERUQnXG4gICAgICA6IGAke1N0cmluZyhtaW5zKS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhzZWNzKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgY29uc3QgcGN0ID0gdGhpcy5zaW0udHV0b3JpYWxBY3RpdmUgPyAwIDogKHRoaXMuc2ltLnNoaWZ0VGltZUVsYXBzZWQgLyBzaGlmdC5kdXJhdGlvblNlYykgKiAxMDA7XG4gICAgdGhpcy5odWRQcm9ncmVzc0ZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1pbigxMDAsIHBjdCl9JWA7XG5cbiAgICBjb25zdCBlZmYgPSBNYXRoLnJvdW5kKHRoaXMuc2ltLmVmZmljaWVuY3kpO1xuICAgIHRoaXMuaHVkRWZmaWNpZW5jeS50ZXh0Q29udGVudCA9IGAke2VmZn0lYDtcbiAgICB0aGlzLmh1ZEVmZmljaWVuY3kuY2xhc3NOYW1lID0gYHN0YXQtdmFsdWUgbW9ubyAke1xuICAgICAgZWZmID49IDgwID8gJ3RleHQtdGVhbCcgOiBlZmYgPj0gNjAgPyAndGV4dC1hbWJlcicgOiAndGV4dC1yZWQnXG4gICAgfWA7XG4gICAgdGhpcy5odWRTYXZlZC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2ltLmJhdGNoZXNTYXZlZH1gO1xuICAgIHRoaXMuaHVkU2NyYXAudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNpbS5zY3JhcFJlamVjdGVkfWA7XG5cbiAgICAvLyBVcGRhdGUgZWFjaCB2aXNpYmxlIHByb2R1Y3Rpb24gbGluZSBjYXJkXG4gICAgdGhpcy5zaW0ubGluZXMuZm9yRWFjaCgobGluZSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjYXJkID0gdGhpcy5saW5lQ2FyZHNbaWR4XTtcbiAgICAgIGNvbnN0IGxlZCA9IHRoaXMubGluZUxlZHNbaWR4XTtcbiAgICAgIGNvbnN0IHRhZyA9IHRoaXMubGluZVN0YXR1c2VzW2lkeF07XG4gICAgICBjb25zdCB2YWxFbCA9IHRoaXMubGluZUxhc3RWYWxzW2lkeF07XG4gICAgICBjb25zdCBoaW50RWwgPSB0aGlzLmxpbmVIaW50c1tpZHhdO1xuICAgICAgY29uc3QgYnRuID0gdGhpcy5idG5DYWxpYnJhdGVzW2lkeF07XG4gICAgICBpZiAoIWNhcmQpIHJldHVybjtcblxuICAgICAgY2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdzdGF0ZS13YXJuaW5nJywgbGluZS5zdGF0dXMgPT09ICd3YXJuaW5nJyk7XG4gICAgICBjYXJkLmNsYXNzTGlzdC50b2dnbGUoJ3N0YXRlLWJyZWFjaCcsIGxpbmUuc3RhdHVzID09PSAnYnJlYWNoJyk7XG5cbiAgICAgIGxlZC5jbGFzc05hbWUgPSBgc3RhdHVzLWxlZCBsZWQtJHtsaW5lLnN0YXR1c31gO1xuICAgICAgdGFnLmNsYXNzTmFtZSA9IGBzdGF0dXMtdGFnIHRhZy0ke2xpbmUuc3RhdHVzfWA7XG4gICAgICB0YWcudGV4dENvbnRlbnQgPVxuICAgICAgICBsaW5lLnN0YXR1cyA9PT0gJ2JyZWFjaCdcbiAgICAgICAgICA/ICdMSU1JVCBCUkVBQ0gnXG4gICAgICAgICAgOiBsaW5lLnN0YXR1cyA9PT0gJ3dhcm5pbmcnXG4gICAgICAgICAgICA/ICdEUklGVCBXQVRDSCdcbiAgICAgICAgICAgIDogJ05PTUlOQUwnO1xuXG4gICAgICBjb25zdCBsYXN0ID0gbGluZS5wb2ludHNbbGluZS5wb2ludHMubGVuZ3RoIC0gMV07XG4gICAgICBpZiAobGFzdCkge1xuICAgICAgICB2YWxFbC50ZXh0Q29udGVudCA9IGAke2xhc3QuYWN0dWFsVmFsdWUudG9GaXhlZCgyKX0gbW1gO1xuICAgICAgfVxuXG4gICAgICBpZiAobGluZS5zdGF0dXMgPT09ICdicmVhY2gnKSB7XG4gICAgICAgIGhpbnRFbC50ZXh0Q29udGVudCA9ICdDb250cm9sIGxpbWl0IGJyZWFjaGVkISBDYWxpYnJhdGUgaW1tZWRpYXRlbHkgdG8gc3RvcCBzY3JhcCEnO1xuICAgICAgICBoaW50RWwuc3R5bGUuY29sb3IgPSAnI2ZjYTVhNSc7XG4gICAgICB9IGVsc2UgaWYgKGxpbmUuc3RhdHVzID09PSAnd2FybmluZycpIHtcbiAgICAgICAgaGludEVsLnRleHRDb250ZW50ID0gJ1Byb2Nlc3MgdHJlbmRpbmcgb3V0c2lkZSBub3JtYWwgbm9pc2UgXHUyMDE0IHByZXZlbnRpdmUgY2FsaWJyYXRpb24gYWR2aXNlZCEnO1xuICAgICAgICBoaW50RWwuc3R5bGUuY29sb3IgPSAnI2ZjZDM0ZCc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBoaW50RWwudGV4dENvbnRlbnQgPSAnTm9ybWFsIHJhbmRvbSB2YXJpYXRpb24gd2l0aGluIFx1MDBCMTFcdTAzQzNcdTIwMTMyXHUwM0MzIHRvbGVyYW5jZSBiYW5kcyc7XG4gICAgICAgIGhpbnRFbC5zdHlsZS5jb2xvciA9ICcjOWJiMWM5JztcbiAgICAgIH1cblxuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIGxpbmUuc3RhdHVzID09PSAnd2FybmluZycpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2NyaXRpY2FsJywgbGluZS5zdGF0dXMgPT09ICdicmVhY2gnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZVVJKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5zb3VuZC5pc011dGVkKCk7XG4gICAgdGhpcy5tdXRlSWNvbi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1MjcxNScgOiAnXHUyNjZBJztcbiAgICB0aGlzLmJ0bk11dGUuc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoKTogdm9pZCB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKCFwYWRzKSByZXR1cm47XG4gICAgY29uc3QgcGFkID0gcGFkcy5maW5kKChwKSA9PiBwICYmIHAuY29ubmVjdGVkKTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNvbmZpcm1QcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgaWYgKGNvbmZpcm1QcmVzc2VkICYmICF0aGlzLnByZXZHYW1lcGFkQ29uZmlybSkge1xuICAgICAgaWYgKHRoaXMuc2ltLnNjcmVlbiA9PT0gJ2NhbGlicmF0aW5nJykge1xuICAgICAgICB0aGlzLnNpbS5hdHRlbXB0VmFsdmVMb2NrKCk7XG4gICAgICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNpbS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLnNpbS50cmlnZ2VyQ2FsaWJyYXRlKHRoaXMuZmluZE1vc3RVcmdlbnRMaW5lKCkpO1xuICAgICAgICB0aGlzLnByb2Nlc3NTaW1FdmVudHMoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAnY29uY2VwdCcpIHtcbiAgICAgICAgdGhpcy5jbG9zZUNvbmNlcHRNb2RhbCgpO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnByZXZHYW1lcGFkQ29uZmlybSA9IGNvbmZpcm1QcmVzc2VkO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc2ltLmxpbmVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICByZW5kZXJMaW5lQ2hhcnQodGhpcy5saW5lQ2FudmFzZXNbaV0sIHRoaXMuc2ltLmxpbmVzW2ldLCB0aGlzLmVsYXBzZWRTZWMpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zaW0uc2NyZWVuID09PSAnY2FsaWJyYXRpbmcnICYmIHRoaXMuc2ltLmNhbGlicmF0aW9uLmFjdGl2ZSkge1xuICAgICAgdGhpcy5zeW5jQ2FsaWJyYXRpb25Nb2RhbCgpO1xuICAgICAgcmVuZGVyVmFsdmVEaWFsKHRoaXMudmFsdmVDYW52YXMsIHRoaXMuc2ltLmNhbGlicmF0aW9uKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAobm93TXM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAobm93TXMgLSB0aGlzLmxhc3RGcmFtZU1zKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gbm93TXM7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGR0O1xuXG4gICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuICAgIHRoaXMuc2ltLnN0ZXAoZHQpO1xuICAgIHRoaXMucHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcblxuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFwcCA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBhcHAuc2ltLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBhcHAuZWxhcHNlZFNlYyArPSBkdDtcbiAgICAgICAgICBhcHAuc2ltLnN0ZXAoZHQpO1xuICAgICAgICAgIGFwcC5wcm9jZXNzU2ltRXZlbnRzKCk7XG4gICAgICAgIH1cbiAgICAgICAgYXBwLnN5bmNIdWQoKTtcbiAgICAgICAgYXBwLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIGFwcC5zaW0ucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIGFwcC5zaW0ucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRTaGlmdChzaGlmdEluZGV4ID0gMCwgc2tpcFR1dG9yaWFsID0gZmFsc2UpIHtcbiAgICAgICAgYXBwLnN0YXJ0U2hpZnQoc2hpZnRJbmRleCwgIXNraXBUdXRvcmlhbCk7XG4gICAgICB9LFxuICAgICAgdHJpZ2dlckNhbGlicmF0ZShsaW5lSW5kZXggPSAwKSB7XG4gICAgICAgIGFwcC5zaW0udHJpZ2dlckNhbGlicmF0ZShsaW5lSW5kZXgpO1xuICAgICAgICBhcHAucHJvY2Vzc1NpbUV2ZW50cygpO1xuICAgICAgICBhcHAuc3luY0NhbGlicmF0aW9uTW9kYWwoKTtcbiAgICAgICAgYXBwLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgYXR0ZW1wdFZhbHZlTG9jaygpIHtcbiAgICAgICAgYXBwLnNpbS5hdHRlbXB0VmFsdmVMb2NrKCk7XG4gICAgICAgIGFwcC5wcm9jZXNzU2ltRXZlbnRzKCk7XG4gICAgICAgIGFwcC5zeW5jQ2FsaWJyYXRpb25Nb2RhbCgpO1xuICAgICAgICBhcHAucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBhcHAgPSBuZXcgQ29udHJvbExpbWl0V2F0Y2hBcHAoKTtcbmFwcC5ib290KCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElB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
