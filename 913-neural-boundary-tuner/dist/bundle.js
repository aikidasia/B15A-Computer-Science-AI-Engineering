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
  var SoundEngine = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    lastTickTime = 0;
    constructor(initialMuted = false) {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muted: initialMuted,
        muteStorageKey: "nbt_muted"
      });
    }
    async init() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/ambient_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
      return muted;
    }
    getCtxAndOut() {
      if (this.audio.isMuted()) return null;
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out) return null;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
      return { ctx, out };
    }
    playClick() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx, out } = pair;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.045);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.055);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.06);
    }
    playSliderTick(normalizedValue) {
      const nowMs = performance.now();
      if (nowMs - this.lastTickTime < 42) return;
      this.lastTickTime = nowMs;
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx, out } = pair;
      const now = ctx.currentTime;
      const freq = 260 + Math.max(0, Math.min(1, normalizedValue)) * 420;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, now + 0.035);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.045);
    }
    playSuccessChime() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx, out } = pair;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((freq, i) => {
        const t = now + i * 0.075;
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc2.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 2, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.55);
        const g2 = ctx.createGain();
        g2.gain.value = 0.25;
        osc.connect(gain);
        osc2.connect(g2);
        g2.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc2.start(t);
        osc.stop(t + 0.58);
        osc2.stop(t + 0.58);
      });
    }
    playErrorPulse() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx, out } = pair;
      const now = ctx.currentTime;
      [0, 0.12].forEach((offset, idx) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(480, t);
        osc.frequency.setValueAtTime(idx === 0 ? 195 : 155, t);
        osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 150 : 120, t + 0.14);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.13, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.16);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    }
    playUnlockSpark() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx, out } = pair;
      const now = ctx.currentTime;
      const freqs = [392, 523.25, 659.25, 783.99, 1046.5, 1318.5];
      freqs.forEach((f, idx) => {
        const t = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.42);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
    playVictoryFanfare() {
      const pair = this.getCtxAndOut();
      if (!pair) return;
      const { ctx, out } = pair;
      const now = ctx.currentTime;
      const melody = [
        { f: 523.25, t: 0, d: 0.25 },
        { f: 659.25, t: 0.12, d: 0.25 },
        { f: 783.99, t: 0.24, d: 0.25 },
        { f: 1046.5, t: 0.36, d: 0.65 },
        { f: 1318.5, t: 0.48, d: 0.65 },
        { f: 1567.98, t: 0.6, d: 0.8 }
      ];
      for (const note of melody) {
        const t = now + note.t;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(note.f, t);
        gain.gain.setValueAtTime(1e-3, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + note.d);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + note.d + 0.03);
      }
    }
  };

  // src/levels.ts
  var LEVELS = [
    {
      id: 1,
      shortTitle: "1. Perceptron",
      title: "Level 1: Garden Sensor",
      subtitle: "Tune one artificial neuron (Perceptron) to separate thriving plants from dry ones.",
      realWorldContext: "Smart greenhouses use simple sensors to decide when to water plants automatically.",
      x1Label: "Sunlight (x\u2081)",
      x2Label: "Water (x\u2082)",
      class1Label: "Thriving",
      class0Label: "Needs Care",
      mode: "single",
      parSeconds: 35,
      initialSingle: { w1: -0.6, w2: 0.4, b: 0.1 },
      points: [
        // Class 1 (Cyan Circles - high sunlight & water)
        { x1: 0.55, x2: 0.65, label: 1, name: "Fern A" },
        { x1: 0.78, x2: 0.35, label: 1, name: "Basil B" },
        { x1: 0.35, x2: 0.78, label: 1, name: "Mint C" },
        { x1: 0.82, x2: 0.75, label: 1, name: "Tomato D" },
        // Class 0 (Coral Diamonds - low sunlight or low water)
        { x1: -0.65, x2: -0.55, label: 0, name: "Cactus E" },
        { x1: -0.35, x2: -0.72, label: 0, name: "Sprout F" },
        { x1: -0.75, x2: -0.15, label: 0, name: "Clover G" },
        { x1: -0.15, x2: -0.45, label: 0, name: "Moss H" }
      ]
    },
    {
      id: 2,
      shortTitle: "2. Tight Margin",
      title: "Level 2: Study & Sleep Balance",
      subtitle: "Separate the two clusters cleanly across a tighter diagonal boundary.",
      realWorldContext: "Real classifiers aim for a wide safety margin so new data points get predicted accurately.",
      x1Label: "Study Focus (x\u2081)",
      x2Label: "Sleep Hours (x\u2082)",
      class1Label: "Test Ready",
      class0Label: "Need Rest",
      mode: "single",
      parSeconds: 40,
      initialSingle: { w1: 1.5, w2: -1.2, b: -0.4 },
      conceptPopup: {
        term: "Decision Boundary & Margin",
        headline: "Center the Line for a Clean Margin!",
        body: "In Level 2, the two groups sit closer together along a slanted angle. Remember: Weights (w\u2081, w\u2082) act like a balance fulcrum that tilts the line, and Bias (b) slides it across the grid.",
        tip: "Aim to place the glowing boundary evenly between the two groups for a higher Margin Bonus!"
      },
      points: [
        // Class 1: above line x2 > -0.65*x1 + 0.12
        { x1: -0.55, x2: 0.75, label: 1 },
        { x1: -0.15, x2: 0.55, label: 1 },
        { x1: 0.25, x2: 0.32, label: 1 },
        { x1: 0.65, x2: 0.05, label: 1 },
        { x1: 0.82, x2: 0.55, label: 1 },
        { x1: 0.15, x2: 0.82, label: 1 },
        // Class 0: below line
        { x1: -0.82, x2: 0.35, label: 0 },
        { x1: -0.45, x2: 0.12, label: 0 },
        { x1: -0.05, x2: -0.18, label: 0 },
        { x1: 0.38, x2: -0.45, label: 0 },
        { x1: 0.72, x2: -0.68, label: 0 },
        { x1: -0.55, x2: -0.65, label: 0 }
      ]
    },
    {
      id: 3,
      shortTitle: "3. XOR Paradox",
      title: "Level 3: The XOR Challenge",
      subtitle: "Try to separate opposite-corner clusters using a single straight-line neuron.",
      realWorldContext: "In 1969, AI researchers famously proved a single Perceptron cannot solve XOR\u2014sparking multi-layer neural networks!",
      x1Label: "Sensor A (x\u2081)",
      x2Label: "Sensor B (x\u2082)",
      class1Label: "Alert ON",
      class0Label: "Standby",
      mode: "single",
      parSeconds: 45,
      initialSingle: { w1: 1.4, w2: 1.4, b: 0 },
      conceptPopup: {
        term: "The XOR Problem",
        headline: "Can One Straight Line Split a Checkerboard?",
        body: "Here, a robot triggers Alert ON when Sensor A OR Sensor B is high\u2014but NOT both! Notice how the Cyan Circles sit in opposite corners (top-left & bottom-right).",
        tip: "Give it a real try with the sliders! Watch what happens to your accuracy and error ripples."
      },
      points: [
        // Top-left (Class 1)
        { x1: -0.65, x2: 0.65, label: 1 },
        { x1: -0.42, x2: 0.58, label: 1 },
        { x1: -0.72, x2: 0.38, label: 1 },
        // Bottom-right (Class 1)
        { x1: 0.65, x2: -0.65, label: 1 },
        { x1: 0.42, x2: -0.58, label: 1 },
        { x1: 0.72, x2: -0.38, label: 1 },
        // Top-right (Class 0)
        { x1: 0.65, x2: 0.65, label: 0 },
        { x1: 0.44, x2: 0.55, label: 0 },
        { x1: 0.74, x2: 0.38, label: 0 },
        // Bottom-left (Class 0)
        { x1: -0.65, x2: -0.65, label: 0 },
        { x1: -0.44, x2: -0.55, label: 0 },
        { x1: -0.74, x2: -0.38, label: 0 }
      ]
    },
    {
      id: 4,
      shortTitle: "4. Hidden Layer",
      title: "Level 4: Stack a Hidden Layer!",
      subtitle: "Combine two hidden neurons with a nonlinear activation function to carve a curved XOR boundary.",
      realWorldContext: "Deep Learning stacks hidden layers just like this to recognize speech, images, and medical scans!",
      x1Label: "Sensor A (x\u2081)",
      x2Label: "Sensor B (x\u2082)",
      class1Label: "Alert ON",
      class0Label: "Standby",
      mode: "hidden",
      parSeconds: 60,
      initialSingle: { w1: 1, w2: 1, b: 0 },
      // Start with h1 partially aligned (one diagonal cut) and h2/output needing tuning to carve the band!
      initialHidden: {
        h1w1: 2.6,
        h1w2: 2.6,
        h1b: 1.5,
        h2w1: -2.2,
        h2w2: -1,
        h2b: 0.4,
        ow1: 2.8,
        ow2: 2.2,
        ob: -1.8,
        activation: "sigmoid"
      },
      conceptPopup: {
        term: "Hidden Layer + Activation Function",
        headline: "Two Straight Lines Bend Into a Curved Region!",
        body: "Each Hidden Neuron (h\u2081 and h\u2082) draws its own straight cut. A nonlinear Activation Function (Sigmoid, Tanh, or ReLU) squashes their outputs so the Output Neuron (\u0177) can combine both cuts into a curved ribbon!",
        tip: 'Tune h\u2081 and h\u2082 so each cuts off one Coral corner\u2014or tap "AI Step" to watch real gradient descent nudge the weights!'
      },
      points: [
        // Top-left (Class 1)
        { x1: -0.65, x2: 0.65, label: 1 },
        { x1: -0.42, x2: 0.58, label: 1 },
        { x1: -0.72, x2: 0.38, label: 1 },
        // Bottom-right (Class 1)
        { x1: 0.65, x2: -0.65, label: 1 },
        { x1: 0.42, x2: -0.58, label: 1 },
        { x1: 0.72, x2: -0.38, label: 1 },
        // Top-right (Class 0)
        { x1: 0.65, x2: 0.65, label: 0 },
        { x1: 0.44, x2: 0.55, label: 0 },
        { x1: 0.74, x2: 0.38, label: 0 },
        // Bottom-left (Class 0)
        { x1: -0.65, x2: -0.65, label: 0 },
        { x1: -0.44, x2: -0.55, label: 0 },
        { x1: -0.74, x2: -0.38, label: 0 }
      ]
    }
  ];
  var TUTORIAL_STEPS = [
    {
      step: 0,
      title: "Step 1 of 4: Tilt with Weight 1 (w\u2081)",
      body: "This glowing line is your Perceptron's Decision Boundary. Drag the Weight 1 (w\u2081) slider to change how much Sunlight matters and tilt the line!",
      highlightControl: "w1"
    },
    {
      step: 1,
      title: "Step 2 of 4: Angle with Weight 2 (w\u2082)",
      body: "Nice! Now adjust Weight 2 (w\u2082) to balance Water vs. Sunlight until the Cyan Circles sit on the cyan side and Coral Diamonds on the coral side.",
      highlightControl: "w2"
    },
    {
      step: 2,
      title: "Step 3 of 4: Shift with Bias (b)",
      body: "Weights tilt the line\u2014Bias (b) slides it! Nudge the Bias slider to center the boundary cleanly between both groups.",
      highlightControl: "b"
    },
    {
      step: 3,
      title: "Step 4 of 4: Fire a Data Wave!",
      body: 'Reach 100% accuracy and tap "Test Network" to verify your boundary and trigger a celebratory Data Wave!',
      highlightControl: "test"
    }
  ];
  var GLOSSARY = [
    {
      term: "Perceptron",
      symbol: "\u0177 = \u03C3(w\u2081x\u2081 + w\u2082x\u2082 + b)",
      simpleDef: "A single artificial neuron. It multiplies each input by a weight, adds a bias, and draws one straight dividing line.",
      realWorld: "Used for simple yes/no decisions like spam keyword triggers or greenhouse watering thresholds."
    },
    {
      term: "Weight (w)",
      symbol: "w\u2081, w\u2082",
      simpleDef: "A number that controls how important an input is. Positive weights glow Cyan; negative weights glow Coral. Changing weights tilts the boundary like a balance scale.",
      realWorld: 'In AI training, adjusting weights is literally how a neural network "learns" from examples.'
    },
    {
      term: "Bias (b)",
      symbol: "b",
      simpleDef: "An extra offset added to the neuron's sum. Changing the bias slides the boundary line across the grid without changing its tilt.",
      realWorld: "Acts like a sensitivity threshold\u2014making a sensor easier or harder to trigger."
    },
    {
      term: "Decision Boundary",
      symbol: "p = 0.5",
      simpleDef: "The glowing border where the network switches its answer from Class 0 (Coral) to Class 1 (Cyan).",
      realWorld: "Helps engineers visualize where an AI model is confident vs. uncertain."
    },
    {
      term: "XOR Problem",
      symbol: "A \u2295 B",
      simpleDef: "A checkerboard pattern where opposite corners belong to the same group. No single straight line can ever separate all four corners.",
      realWorld: "Shows why real-world AI needs multiple layers to understand complex patterns."
    },
    {
      term: "Hidden Layer",
      symbol: "h\u2081, h\u2082",
      simpleDef: "Extra neurons placed between the inputs and the final output. Each hidden neuron learns a simpler pattern, and the output combines them into curves.",
      realWorld: "Modern image and language models stack dozens of hidden layers to build deep understanding."
    },
    {
      term: "Activation Function",
      symbol: "Sigmoid / Tanh / ReLU",
      simpleDef: "A curved math rule applied inside each neuron. Without this nonlinear bend, stacking layers would still only make a straight line!",
      realWorld: "ReLU and Sigmoid are the core building blocks inside almost every real neural network."
    }
  ];

  // src/math.ts
  function sigmoid(z) {
    if (z > 20) return 1;
    if (z < -20) return 0;
    return 1 / (1 + Math.exp(-z));
  }
  function applyActivation(z, type) {
    switch (type) {
      case "sigmoid":
        return sigmoid(z);
      case "tanh":
        return Math.tanh(z);
      case "relu":
        return z > 0 ? Math.min(z, 6) : 0;
    }
  }
  function activationDerivative(z, type) {
    switch (type) {
      case "sigmoid": {
        const s = sigmoid(z);
        return s * (1 - s);
      }
      case "tanh": {
        const t = Math.tanh(z);
        return 1 - t * t;
      }
      case "relu":
        return z > 0 ? 1 : 0.02;
    }
  }
  function predictSingle(x1, x2, p) {
    const z = p.w1 * x1 + p.w2 * x2 + p.b;
    return sigmoid(z * 2.2);
  }
  function forwardHidden(x1, x2, p) {
    const h1z = p.h1w1 * x1 + p.h1w2 * x2 + p.h1b;
    const h2z = p.h2w1 * x1 + p.h2w2 * x2 + p.h2b;
    const h1 = applyActivation(h1z, p.activation);
    const h2 = applyActivation(h2z, p.activation);
    const oz = p.ow1 * h1 + p.ow2 * h2 + p.ob;
    const out = sigmoid(oz * 1.8);
    return { h1z, h2z, h1, h2, oz, out };
  }
  function predictHidden(x1, x2, p) {
    return forwardHidden(x1, x2, p).out;
  }
  function evaluateNetwork(points, mode, single, hidden) {
    let correct = 0;
    let minMargin = 1;
    let loss = 0;
    const predictions = [];
    const isCorrect = [];
    for (const pt of points) {
      const prob = mode === "single" ? predictSingle(pt.x1, pt.x2, single) : predictHidden(pt.x1, pt.x2, hidden);
      predictions.push(prob);
      const predClass = prob >= 0.5 ? 1 : 0;
      const ok = predClass === pt.label;
      isCorrect.push(ok);
      if (ok) correct++;
      const confidence = pt.label === 1 ? prob : 1 - prob;
      const margin = Math.max(0, confidence - 0.5) * 2;
      if (margin < minMargin) minMargin = margin;
      const clamped = Math.min(1 - 1e-6, Math.max(1e-6, prob));
      loss += -(pt.label * Math.log(clamped) + (1 - pt.label) * Math.log(1 - clamped));
    }
    return {
      correct,
      total: points.length,
      accuracy: points.length > 0 ? correct / points.length : 0,
      predictions,
      isCorrect,
      minMargin: correct === points.length ? minMargin : 0,
      loss: points.length > 0 ? loss / points.length : 0
    };
  }
  function clampParam(v, min = -4, max = 4) {
    return Math.round(Math.max(min, Math.min(max, v)) * 100) / 100;
  }
  function backpropNudgeHidden(points, params, steps = 25, lr = 0.25) {
    const next = { ...params };
    const n = points.length;
    if (n === 0) return next;
    for (let s = 0; s < steps; s++) {
      let gOw1 = 0;
      let gOw2 = 0;
      let gOb = 0;
      let gH1w1 = 0;
      let gH1w2 = 0;
      let gH1b = 0;
      let gH2w1 = 0;
      let gH2w2 = 0;
      let gH2b = 0;
      for (const pt of points) {
        const f = forwardHidden(pt.x1, pt.x2, next);
        const dOz = (f.out - pt.label) * 1.8;
        gOw1 += dOz * f.h1;
        gOw2 += dOz * f.h2;
        gOb += dOz;
        const dH1z = dOz * next.ow1 * activationDerivative(f.h1z, next.activation);
        gH1w1 += dH1z * pt.x1;
        gH1w2 += dH1z * pt.x2;
        gH1b += dH1z;
        const dH2z = dOz * next.ow2 * activationDerivative(f.h2z, next.activation);
        gH2w1 += dH2z * pt.x1;
        gH2w2 += dH2z * pt.x2;
        gH2b += dH2z;
      }
      next.ow1 = clampParam(next.ow1 - lr * gOw1 / n, -4.5, 4.5);
      next.ow2 = clampParam(next.ow2 - lr * gOw2 / n, -4.5, 4.5);
      next.ob = clampParam(next.ob - lr * gOb / n, -5.5, 5.5);
      next.h1w1 = clampParam(next.h1w1 - lr * gH1w1 / n, -4.5, 4.5);
      next.h1w2 = clampParam(next.h1w2 - lr * gH1w2 / n, -4.5, 4.5);
      next.h1b = clampParam(next.h1b - lr * gH1b / n, -4, 4);
      next.h2w1 = clampParam(next.h2w1 - lr * gH2w1 / n, -4.5, 4.5);
      next.h2w2 = clampParam(next.h2w2 - lr * gH2w2 / n, -4.5, 4.5);
      next.h2b = clampParam(next.h2b - lr * gH2b / n, -4, 4);
    }
    return next;
  }

  // src/renderNetwork.ts
  var NetworkRenderer = class {
    render(ctx, width, height, state) {
      ctx.clearRect(0, 0, width, height);
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#0c1324");
      bg.addColorStop(1, "#090e1c");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
      const compact = height < 110;
      const padX = Math.max(30, width * 0.13);
      const padY = compact ? Math.max(12, height * 0.14) : Math.max(24, height * 0.18);
      const waveBoost = state.dataWaves.length > 0 ? 1 : 0;
      const hp = state.hoveredPoint;
      let outVal = null;
      let h1Val = null;
      let h2Val = null;
      if (hp) {
        if (state.mode === "single") {
          outVal = predictSingle(hp.x1, hp.x2, state.single);
        } else {
          const f = forwardHidden(hp.x1, hp.x2, state.hidden);
          h1Val = f.h1;
          h2Val = f.h2;
          outVal = f.out;
        }
      }
      const rBase = compact ? Math.max(9.5, Math.min(13, height * 0.125)) : Math.max(15, Math.min(22, Math.min(width, height) * 0.11));
      if (state.mode === "single") {
        const xIn = padX;
        const xOut = width - padX;
        const topY = compact ? rBase + 5 : padY + (height - padY * 2) * 0.1;
        const botY = compact ? height - rBase - 5 : padY + (height - padY * 2) * 0.92;
        const y1 = topY;
        const y2 = (topY + botY) * 0.5;
        const yBias = botY;
        const yOut = height * 0.5;
        const nX1 = {
          x: xIn,
          y: y1,
          label: "x\u2081",
          value: hp ? hp.x1.toFixed(1) : void 0,
          color: "#38bdf8",
          radius: rBase
        };
        const nX2 = {
          x: xIn,
          y: y2,
          label: "x\u2082",
          value: hp ? hp.x2.toFixed(1) : void 0,
          color: "#38bdf8",
          radius: rBase
        };
        const nBias = {
          x: xIn,
          y: yBias,
          label: "+1",
          subLabel: "Bias",
          color: "#a78bfa",
          radius: rBase * 0.82
        };
        const nOut = {
          x: xOut,
          y: yOut,
          label: "\u0177",
          subLabel: "\u03C3",
          value: outVal !== null ? `${Math.round(outVal * 100)}%` : void 0,
          color: state.accuracy >= 1 ? "#22d3ee" : "#f472b6",
          radius: rBase * 1.18,
          highlight: waveBoost > 0
        };
        this.drawSynapse(ctx, nX1, nOut, state.single.w1, "w\u2081", state.time, waveBoost, 0.38);
        this.drawSynapse(ctx, nX2, nOut, state.single.w2, "w\u2082", state.time + 0.35, waveBoost, 0.42);
        this.drawSynapse(ctx, nBias, nOut, state.single.b, "b", state.time + 0.7, waveBoost, 0.48);
        if (state.xorHintVisible) {
          const mx = (xIn + xOut) * 0.5;
          const my = height * 0.48;
          const pulse = 0.5 + 0.5 * Math.sin(state.time * 6);
          const rHint = rBase * (1.28 + pulse * 0.12);
          ctx.save();
          ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
          ctx.beginPath();
          ctx.arc(mx, my, rHint, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(250, 204, 21, ${(0.6 + pulse * 0.4).toFixed(2)})`;
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 2.2;
          ctx.shadowColor = "#facc15";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(mx, my, rHint, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "#fde047";
          ctx.font = '700 11.5px "Chakra Petch", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("\u26A1 +Layer", mx, my);
          ctx.restore();
        }
        this.drawNode(ctx, nX1, state.time);
        this.drawNode(ctx, nX2, state.time);
        this.drawNode(ctx, nBias, state.time);
        this.drawNode(ctx, nOut, state.time);
        if (!compact) {
          this.drawLayerCaption(ctx, xIn, 10, "INPUTS");
          this.drawLayerCaption(ctx, xOut, 10, "PERCEPTRON");
        }
      } else {
        const h = state.hidden;
        const xIn = padX * 0.85;
        const xHid = width * 0.5;
        const xOut = width - padX * 0.85;
        const yTop = padY + (height - padY * 2) * 0.16;
        const yBot = padY + (height - padY * 2) * 0.82;
        const yMid = height * 0.5;
        const actSymbol = h.activation === "sigmoid" ? "\u03C3" : h.activation === "tanh" ? "tanh" : "ReLU";
        const nX1 = {
          x: xIn,
          y: yTop,
          label: "x\u2081",
          value: hp ? hp.x1.toFixed(1) : void 0,
          color: "#38bdf8",
          radius: rBase * 0.92
        };
        const nX2 = {
          x: xIn,
          y: yBot,
          label: "x\u2082",
          value: hp ? hp.x2.toFixed(1) : void 0,
          color: "#38bdf8",
          radius: rBase * 0.92
        };
        const nH1 = {
          x: xHid,
          y: yTop,
          label: "h\u2081",
          subLabel: actSymbol,
          value: h1Val !== null ? h1Val.toFixed(2) : void 0,
          color: "#38bdf8",
          radius: rBase * 1.02,
          highlight: state.activeHiddenFocus === "h1" || waveBoost > 0
        };
        const nH2 = {
          x: xHid,
          y: yBot,
          label: "h\u2082",
          subLabel: actSymbol,
          value: h2Val !== null ? h2Val.toFixed(2) : void 0,
          color: "#c084fc",
          radius: rBase * 1.02,
          highlight: state.activeHiddenFocus === "h2" || waveBoost > 0
        };
        const nOut = {
          x: xOut,
          y: yMid,
          label: "\u0177",
          subLabel: "\u03C3",
          value: outVal !== null ? `${Math.round(outVal * 100)}%` : void 0,
          color: state.accuracy >= 1 ? "#22d3ee" : "#f472b6",
          radius: rBase * 1.12,
          highlight: state.activeHiddenFocus === "out" || waveBoost > 0
        };
        this.drawSynapse(ctx, nX1, nH1, h.h1w1, "", state.time, waveBoost, 0.35);
        this.drawSynapse(ctx, nX2, nH1, h.h1w2, "", state.time + 0.25, waveBoost, 0.32);
        this.drawSynapse(ctx, nX1, nH2, h.h2w1, "", state.time + 0.5, waveBoost, 0.68);
        this.drawSynapse(ctx, nX2, nH2, h.h2w2, "", state.time + 0.75, waveBoost, 0.65);
        this.drawSynapse(ctx, nH1, nOut, h.ow1, "ow\u2081", state.time + 0.2, waveBoost, 0.45);
        this.drawSynapse(ctx, nH2, nOut, h.ow2, "ow\u2082", state.time + 0.6, waveBoost, 0.45);
        this.drawNode(ctx, nX1, state.time);
        this.drawNode(ctx, nX2, state.time);
        this.drawNode(ctx, nH1, state.time);
        this.drawNode(ctx, nH2, state.time);
        this.drawNode(ctx, nOut, state.time);
        this.drawLayerCaption(ctx, xIn, 12, "INPUTS");
        this.drawLayerCaption(ctx, xHid, 12, `HIDDEN (${actSymbol})`);
        this.drawLayerCaption(ctx, xOut, 12, "OUTPUT");
      }
    }
    drawLayerCaption(ctx, x, y, text) {
      ctx.save();
      ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(text, x, y);
      ctx.restore();
    }
    drawSynapse(ctx, a, b, weight, tag, time, waveBoost, labelT) {
      const absW = Math.min(4, Math.abs(weight));
      const isPos = weight >= 0;
      const strokeColor = isPos ? "#22d3ee" : "#fb7185";
      const thickness = Math.max(1.2, 1.2 + absW * 1.45);
      const alpha = Math.min(1, 0.28 + absW / 4 * 0.72);
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = thickness + waveBoost * 1.4;
      ctx.shadowColor = strokeColor;
      ctx.shadowBlur = 6 + absW * 2.5 + waveBoost * 8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      if (absW > 0.15) {
        const speed = 0.45 + absW * 0.14;
        const t = time * speed % 1;
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + (b.y - a.y) * t;
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2.2, thickness * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
      if (tag) {
        const lx = a.x + (b.x - a.x) * labelT;
        const ly = a.y + (b.y - a.y) * labelT - 10;
        ctx.globalAlpha = 0.95;
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.fillRect(lx - 24, ly - 8, 48, 16);
        ctx.fillStyle = isPos ? "#67e8f9" : "#fda4af";
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${tag}:${weight >= 0 ? "+" : ""}${weight.toFixed(1)}`, lx, ly);
      }
      ctx.restore();
    }
    drawNode(ctx, node, time) {
      ctx.save();
      const pulse = node.highlight ? 1 + Math.sin(time * 6) * 0.08 : 1;
      const r = node.radius * pulse;
      ctx.shadowColor = node.color;
      ctx.shadowBlur = node.highlight ? 20 : 12;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = node.color;
      ctx.lineWidth = node.highlight ? 3 : 2.2;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#f8fafc";
      ctx.font = `700 ${Math.round(r * 0.72)}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (node.value) {
        ctx.fillText(node.label, node.x, node.y - r * 0.28);
        ctx.fillStyle = "#bae6fd";
        ctx.font = `700 ${Math.round(r * 0.5)}px "Space Mono", monospace`;
        ctx.fillText(node.value, node.x, node.y + r * 0.34);
      } else if (node.subLabel) {
        ctx.fillText(node.label, node.x, node.y - r * 0.2);
        ctx.fillStyle = node.color;
        ctx.font = `700 ${Math.round(r * 0.44)}px "Space Mono", monospace`;
        ctx.fillText(node.subLabel, node.x, node.y + r * 0.38);
      } else {
        ctx.fillText(node.label, node.x, node.y + 1);
      }
      ctx.restore();
    }
  };

  // src/renderScatter.ts
  var GRID_RES = 76;
  var DOMAIN = 1.15;
  var ScatterRenderer = class {
    heatmapCanvas;
    heatmapCtx;
    imgData;
    field;
    lastParamKey = "";
    constructor() {
      this.heatmapCanvas = document.createElement("canvas");
      this.heatmapCanvas.width = GRID_RES;
      this.heatmapCanvas.height = GRID_RES;
      const ctx = this.heatmapCanvas.getContext("2d");
      if (!ctx) throw new Error("Failed to create heatmap context");
      this.heatmapCtx = ctx;
      this.imgData = ctx.createImageData(GRID_RES, GRID_RES);
      this.field = new Float32Array(GRID_RES * GRID_RES);
    }
    getParamKey(state) {
      if (state.mode === "single") {
        const s = state.single;
        return `s:${s.w1.toFixed(3)},${s.w2.toFixed(3)},${s.b.toFixed(3)}`;
      }
      const h = state.hidden;
      return `h:${h.h1w1.toFixed(3)},${h.h1w2.toFixed(3)},${h.h1b.toFixed(3)},${h.h2w1.toFixed(3)},${h.h2w2.toFixed(3)},${h.h2b.toFixed(3)},${h.ow1.toFixed(3)},${h.ow2.toFixed(3)},${h.ob.toFixed(3)},${h.activation}`;
    }
    updateField(state) {
      const key = this.getParamKey(state);
      if (key === this.lastParamKey) return;
      this.lastParamKey = key;
      const data = this.imgData.data;
      for (let gy = 0; gy < GRID_RES; gy++) {
        const x2 = DOMAIN - gy / (GRID_RES - 1) * (DOMAIN * 2);
        for (let gx = 0; gx < GRID_RES; gx++) {
          const x1 = -DOMAIN + gx / (GRID_RES - 1) * (DOMAIN * 2);
          const p = state.mode === "single" ? predictSingle(x1, x2, state.single) : predictHidden(x1, x2, state.hidden);
          this.field[gy * GRID_RES + gx] = p;
          const idx = (gy * GRID_RES + gx) * 4;
          const distFromHalf = Math.abs(p - 0.5) * 2;
          const intensity = 0.25 + 0.55 * Math.pow(distFromHalf, 0.72);
          if (p >= 0.5) {
            data[idx] = Math.round(6 + 14 * intensity);
            data[idx + 1] = Math.round(52 + 125 * intensity);
            data[idx + 2] = Math.round(86 + 135 * intensity);
            data[idx + 3] = Math.round(135 + 70 * intensity);
          } else {
            data[idx] = Math.round(92 + 130 * intensity);
            data[idx + 1] = Math.round(24 + 34 * intensity);
            data[idx + 2] = Math.round(54 + 56 * intensity);
            data[idx + 3] = Math.round(135 + 70 * intensity);
          }
        }
      }
      this.heatmapCtx.putImageData(this.imgData, 0, 0);
    }
    worldToScreen(x1, x2, plotX, plotY, plotSize) {
      const sx = plotX + (x1 + DOMAIN) / (DOMAIN * 2) * plotSize;
      const sy = plotY + (DOMAIN - x2) / (DOMAIN * 2) * plotSize;
      return { sx, sy };
    }
    hitTestPoint(canvasX, canvasY, width, height, points) {
      const { plotX, plotY, plotSize } = this.getPlotRect(width, height);
      let bestIdx = null;
      let bestDist = 24;
      for (let i = 0; i < points.length; i++) {
        const { sx, sy } = this.worldToScreen(points[i].x1, points[i].x2, plotX, plotY, plotSize);
        const d = Math.hypot(canvasX - sx, canvasY - sy);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    }
    getPlotRect(width, height) {
      const padLeft = Math.max(36, Math.min(48, width * 0.09));
      const padRight = 18;
      const padTop = 20;
      const padBottom = Math.max(34, Math.min(44, height * 0.09));
      const availW = Math.max(80, width - padLeft - padRight);
      const availH = Math.max(80, height - padTop - padBottom);
      const plotSize = Math.min(availW, availH);
      const plotX = padLeft + (availW - plotSize) * 0.5;
      const plotY = padTop + (availH - plotSize) * 0.5;
      return { plotX, plotY, plotSize };
    }
    render(ctx, width, height, state) {
      this.updateField(state);
      ctx.clearRect(0, 0, width, height);
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      bgGrad.addColorStop(0, "#0f172a");
      bgGrad.addColorStop(1, "#070b14");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
      const { plotX, plotY, plotSize } = this.getPlotRect(width, height);
      ctx.save();
      this.roundRect(ctx, plotX, plotY, plotSize, plotSize, 12);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.heatmapCanvas, plotX, plotY, plotSize, plotSize);
      ctx.strokeStyle = "rgba(226, 232, 240, 0.11)";
      ctx.lineWidth = 1;
      const ticks = [-1, -0.5, 0, 0.5, 1];
      for (const t of ticks) {
        const p1 = this.worldToScreen(t, -DOMAIN, plotX, plotY, plotSize);
        const p2 = this.worldToScreen(t, DOMAIN, plotX, plotY, plotSize);
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
        const q1 = this.worldToScreen(-DOMAIN, t, plotX, plotY, plotSize);
        const q2 = this.worldToScreen(DOMAIN, t, plotX, plotY, plotSize);
        ctx.beginPath();
        ctx.moveTo(q1.sx, q1.sy);
        ctx.lineTo(q2.sx, q2.sy);
        ctx.stroke();
      }
      const origin = this.worldToScreen(0, 0, plotX, plotY, plotSize);
      ctx.strokeStyle = "rgba(226, 232, 240, 0.25)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(plotX, origin.sy);
      ctx.lineTo(plotX + plotSize, origin.sy);
      ctx.moveTo(origin.sx, plotY);
      ctx.lineTo(origin.sx, plotY + plotSize);
      ctx.stroke();
      if (state.mode === "hidden") {
        const h = state.hidden;
        this.drawLinearGuide(
          ctx,
          h.h1w1,
          h.h1w2,
          h.h1b,
          plotX,
          plotY,
          plotSize,
          state.activeHiddenFocus === "h1" ? "rgba(56, 189, 248, 0.85)" : "rgba(56, 189, 248, 0.28)",
          state.activeHiddenFocus === "h1" ? 2.2 : 1.2,
          "h\u2081"
        );
        this.drawLinearGuide(
          ctx,
          h.h2w1,
          h.h2w2,
          h.h2b,
          plotX,
          plotY,
          plotSize,
          state.activeHiddenFocus === "h2" ? "rgba(192, 132, 252, 0.88)" : "rgba(192, 132, 252, 0.28)",
          state.activeHiddenFocus === "h2" ? 2.2 : 1.2,
          "h\u2082"
        );
      }
      this.drawContour(ctx, plotX, plotY, plotSize, state.time, state.dataWaves);
      if (state.mode === "single") {
        this.drawFulcrumIndicator(ctx, state.single, plotX, plotY, plotSize);
      }
      for (const wave of state.dataWaves) {
        const prog = wave.age / wave.maxAge;
        const radius = prog * plotSize * 1.15;
        const alpha = (1 - prog) * 0.72;
        ctx.save();
        ctx.strokeStyle = `rgba(103, 232, 249, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 6 * (1 - prog * 0.5);
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(plotX + plotSize * 0.5, plotY + plotSize * 0.5, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const r of state.errorRipples) {
        const prog = r.age / r.maxAge;
        const { sx, sy } = this.worldToScreen(r.x1, r.x2, plotX, plotY, plotSize);
        const radius = 10 + prog * 46;
        const alpha = (1 - prog) * 0.9;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 190, 59, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 3 * (1 - prog * 0.5);
        ctx.shadowColor = "#ff5252";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const pts = state.level.points;
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const ok = state.evalResult.isCorrect[i];
        const hovered = state.hoveredIndex === i;
        const { sx, sy } = this.worldToScreen(pt.x1, pt.x2, plotX, plotY, plotSize);
        this.drawDataPoint(ctx, sx, sy, pt.label, ok, hovered, state.time);
      }
      ctx.restore();
      ctx.save();
      this.roundRect(ctx, plotX, plotY, plotSize, plotSize, 12);
      ctx.strokeStyle = state.evalResult.accuracy >= 1 ? "rgba(34, 211, 238, 0.85)" : "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = state.evalResult.accuracy >= 1 ? 2 : 1.4;
      if (state.evalResult.accuracy >= 1) {
        ctx.shadowColor = "#22d3ee";
        ctx.shadowBlur = 14;
      }
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#cbd5e1";
      ctx.font = '600 12px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(state.level.x1Label, plotX + plotSize * 0.5, plotY + plotSize + 10);
      ctx.translate(plotX - 24, plotY + plotSize * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.level.x2Label, 0, 0);
      ctx.restore();
      if (state.hoveredIndex !== null && pts[state.hoveredIndex]) {
        const pt = pts[state.hoveredIndex];
        const prob = state.evalResult.predictions[state.hoveredIndex];
        const ok = state.evalResult.isCorrect[state.hoveredIndex];
        const { sx, sy } = this.worldToScreen(pt.x1, pt.x2, plotX, plotY, plotSize);
        this.drawPointTooltip(ctx, sx, sy, pt, prob, ok, width, height, state.level);
      }
    }
    drawLinearGuide(ctx, w1, w2, b, plotX, plotY, plotSize, color, lineWidth, label) {
      const mag = Math.hypot(w1, w2);
      if (mag < 0.05) return;
      const pts = [];
      if (Math.abs(w2) > 1e-4) {
        for (const x1 of [-DOMAIN, DOMAIN]) {
          const x2 = -(w1 * x1 + b) / w2;
          if (x2 >= -DOMAIN - 1e-3 && x2 <= DOMAIN + 1e-3) pts.push({ x1, x2 });
        }
      }
      if (Math.abs(w1) > 1e-4) {
        for (const x2 of [-DOMAIN, DOMAIN]) {
          const x1 = -(w2 * x2 + b) / w1;
          if (x1 > -DOMAIN + 1e-3 && x1 < DOMAIN - 1e-3) pts.push({ x1, x2 });
        }
      }
      if (pts.length < 2) return;
      const a = this.worldToScreen(pts[0].x1, pts[0].x2, plotX, plotY, plotSize);
      const c = this.worldToScreen(pts[1].x1, pts[1].x2, plotX, plotY, plotSize);
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(c.sx, c.sy);
      ctx.stroke();
      const mx = (a.sx + c.sx) * 0.5;
      const my = (a.sy + c.sy) * 0.5;
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillText(label, mx + 6, my - 6);
      ctx.restore();
    }
    drawFulcrumIndicator(ctx, s, plotX, plotY, plotSize) {
      const magSq = s.w1 * s.w1 + s.w2 * s.w2;
      if (magSq < 0.02) return;
      const cx = -s.b * s.w1 / magSq;
      const cy = -s.b * s.w2 / magSq;
      if (Math.abs(cx) > DOMAIN || Math.abs(cy) > DOMAIN) return;
      const mag = Math.sqrt(magSq);
      const nx = s.w1 / mag;
      const ny = s.w2 / mag;
      const p0 = this.worldToScreen(cx, cy, plotX, plotY, plotSize);
      const p1 = this.worldToScreen(cx + nx * 0.24, cy + ny * 0.24, plotX, plotY, plotSize);
      ctx.save();
      ctx.fillStyle = "#f8fafc";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p0.sx, p0.sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(103, 232, 249, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.stroke();
      const ang = Math.atan2(p1.sy - p0.sy, p1.sx - p0.sx);
      ctx.fillStyle = "#67e8f9";
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p1.sx - Math.cos(ang - 0.5) * 7, p1.sy - Math.sin(ang - 0.5) * 7);
      ctx.lineTo(p1.sx - Math.cos(ang + 0.5) * 7, p1.sy - Math.sin(ang + 0.5) * 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawContour(ctx, plotX, plotY, plotSize, time, dataWaves) {
      const cellW = plotSize / (GRID_RES - 1);
      const cellH = plotSize / (GRID_RES - 1);
      const pulseBoost = dataWaves.length > 0 ? 1 : 0;
      ctx.save();
      ctx.beginPath();
      for (let gy = 0; gy < GRID_RES - 1; gy++) {
        for (let gx = 0; gx < GRID_RES - 1; gx++) {
          const v0 = this.field[gy * GRID_RES + gx] - 0.5;
          const v1 = this.field[gy * GRID_RES + (gx + 1)] - 0.5;
          const v2 = this.field[(gy + 1) * GRID_RES + (gx + 1)] - 0.5;
          const v3 = this.field[(gy + 1) * GRID_RES + gx] - 0.5;
          const pts = [];
          const x0 = plotX + gx * cellW;
          const y0 = plotY + gy * cellH;
          if (v0 < 0 !== v1 < 0) {
            const t = v0 / (v0 - v1);
            pts.push([x0 + t * cellW, y0]);
          }
          if (v1 < 0 !== v2 < 0) {
            const t = v1 / (v1 - v2);
            pts.push([x0 + cellW, y0 + t * cellH]);
          }
          if (v2 < 0 !== v3 < 0) {
            const t = v3 / (v3 - v2);
            pts.push([x0 + t * cellW, y0 + cellH]);
          }
          if (v3 < 0 !== v0 < 0) {
            const t = v0 / (v0 - v3);
            pts.push([x0, y0 + t * cellH]);
          }
          if (pts.length >= 2) {
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[1][0], pts[1][1]);
            if (pts.length === 4) {
              ctx.moveTo(pts[2][0], pts[2][1]);
              ctx.lineTo(pts[3][0], pts[3][1]);
            }
          }
        }
      }
      const glowPulse = 10 + Math.sin(time * 3.5) * 3 + pulseBoost * 12;
      ctx.strokeStyle = pulseBoost ? "rgba(165, 243, 252, 0.95)" : "rgba(224, 242, 254, 0.55)";
      ctx.lineWidth = pulseBoost ? 7 : 5;
      ctx.lineCap = "round";
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = glowPulse;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = pulseBoost ? 3.2 : 2.3;
      ctx.stroke();
      ctx.restore();
    }
    drawDataPoint(ctx, sx, sy, label, isCorrect, hovered, time) {
      ctx.save();
      const baseR = hovered ? 11 : 8.5;
      if (!isCorrect) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 7.5);
        ctx.strokeStyle = `rgba(255, 193, 7, ${(0.45 + pulse * 0.5).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(sx, sy, baseR + 5 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (label === 1) {
        ctx.shadowColor = "#00e5ff";
        ctx.shadowBlur = hovered ? 18 : 12;
        ctx.fillStyle = "#06b6d4";
        ctx.beginPath();
        ctx.arc(sx, sy, baseR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#cffafe";
        ctx.beginPath();
        ctx.arc(sx - 2, sy - 2, baseR * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isCorrect ? "#ecfeff" : "#fbbf24";
        ctx.lineWidth = isCorrect ? 2 : 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, baseR, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const r = baseR * 1.15;
        ctx.shadowColor = "#ff477e";
        ctx.shadowBlur = hovered ? 18 : 12;
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx + r, sy);
        ctx.lineTo(sx, sy + r);
        ctx.lineTo(sx - r, sy);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffe4e6";
        ctx.beginPath();
        ctx.arc(sx - 1.5, sy - 1.5, baseR * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isCorrect ? "#fff1f2" : "#fbbf24";
        ctx.lineWidth = isCorrect ? 2 : 2.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx + r, sy);
        ctx.lineTo(sx, sy + r);
        ctx.lineTo(sx - r, sy);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }
    drawPointTooltip(ctx, sx, sy, pt, prob, ok, width, height, level) {
      const boxW = 148;
      const boxH = 50;
      let tx = sx + 14;
      let ty = sy - boxH - 8;
      if (tx + boxW > width - 8) tx = sx - boxW - 14;
      if (ty < 8) ty = sy + 14;
      if (ty + boxH > height - 8) ty = height - boxH - 8;
      ctx.save();
      this.roundRect(ctx, tx, ty, boxW, boxH, 8);
      ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
      ctx.fill();
      ctx.strokeStyle = ok ? "#22d3ee" : "#fbbf24";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const clsName = pt.label === 1 ? level.class1Label : level.class0Label;
      ctx.fillText(`${clsName} (${ok ? "OK" : "Miss"})`, tx + 9, ty + 7);
      ctx.fillStyle = "#94a3b8";
      ctx.font = '400 10.5px "Space Mono", monospace';
      ctx.fillText(
        `x\u2081:${pt.x1.toFixed(2)} x\u2082:${pt.x2.toFixed(2)}`,
        tx + 9,
        ty + 22
      );
      ctx.fillStyle = prob >= 0.5 ? "#67e8f9" : "#fda4af";
      ctx.fillText(`Out: ${(prob * 100).toFixed(0)}%`, tx + 9, ty + 35);
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    completedLevels: [],
    masterBadgeEarned: false,
    muted: false
  };
  var STORAGE_KEY = "nbt_progress_v1";
  var NeuralBoundaryTunerApp = class {
    scatterCanvas;
    scatterCtx;
    networkCanvas;
    networkCtx;
    scatterRenderer = new ScatterRenderer();
    networkRenderer = new NetworkRenderer();
    sound = new SoundEngine(false);
    screen = "title";
    paused = false;
    time = 0;
    lastRafMs = 0;
    currentLevelIdx = 0;
    mode = "single";
    singleParams = { ...LEVELS[0].initialSingle };
    hiddenParams = {
      h1w1: 2.6,
      h1w2: 2.6,
      h1b: 1.5,
      h2w1: -2.2,
      h2w2: -1,
      h2b: 0.4,
      ow1: 2.8,
      ow2: 2.2,
      ob: -1.8,
      activation: "sigmoid"
    };
    activeHiddenTab = "h1";
    hoveredPointIdx = null;
    evalResult;
    score = 0;
    highScore = 0;
    completedLevels = /* @__PURE__ */ new Set();
    levelScored = /* @__PURE__ */ new Set();
    masterBadgeEarned = false;
    levelElapsed = 0;
    tutorialStep = 0;
    xorAdjustCount = 0;
    xorHintVisible = false;
    shownConceptLevels = /* @__PURE__ */ new Set();
    errorRipples = [];
    dataWaves = [];
    // DOM refs
    levelPillsEl;
    accChipEl;
    accValueEl;
    scoreValueEl;
    levelTitleEl;
    levelSubEl;
    legendC1El;
    legendC0El;
    coachTextEl;
    netTitleEl;
    xorHintBannerEl;
    hiddenTabsRowEl;
    activationSelectEl;
    slidersContainerEl;
    btnTestEl;
    btnAiStepEl;
    btnNextLevelEl;
    btnMuteEl;
    titleOverlayEl;
    titleBadgePreviewEl;
    conceptOverlayEl;
    glossaryOverlayEl;
    victoryOverlayEl;
    constructor() {
      this.scatterCanvas = document.getElementById("scatter-canvas");
      this.networkCanvas = document.getElementById("network-canvas");
      const sCtx = this.scatterCanvas.getContext("2d");
      const nCtx = this.networkCanvas.getContext("2d");
      if (!sCtx || !nCtx) throw new Error("Canvas 2D context unavailable");
      this.scatterCtx = sCtx;
      this.networkCtx = nCtx;
      this.levelPillsEl = document.getElementById("level-pills");
      this.accChipEl = document.getElementById("acc-chip");
      this.accValueEl = document.getElementById("acc-value");
      this.scoreValueEl = document.getElementById("score-value");
      this.levelTitleEl = document.getElementById("level-title");
      this.levelSubEl = document.getElementById("level-sub");
      this.legendC1El = document.getElementById("legend-c1");
      this.legendC0El = document.getElementById("legend-c0");
      this.coachTextEl = document.getElementById("coach-text");
      this.netTitleEl = document.getElementById("net-title");
      this.xorHintBannerEl = document.getElementById("xor-hint-banner");
      this.hiddenTabsRowEl = document.getElementById("hidden-tabs-row");
      this.activationSelectEl = document.getElementById("activation-select");
      this.slidersContainerEl = document.getElementById("sliders-container");
      this.btnTestEl = document.getElementById("btn-test");
      this.btnAiStepEl = document.getElementById("btn-ai-step");
      this.btnNextLevelEl = document.getElementById("btn-next-level");
      this.btnMuteEl = document.getElementById("btn-mute");
      this.titleOverlayEl = document.getElementById("title-overlay");
      this.titleBadgePreviewEl = document.getElementById("title-badge-preview");
      this.conceptOverlayEl = document.getElementById("concept-overlay");
      this.glossaryOverlayEl = document.getElementById("glossary-overlay");
      this.victoryOverlayEl = document.getElementById("victory-overlay");
      this.evalResult = evaluateNetwork(
        LEVELS[0].points,
        this.mode,
        this.singleParams,
        this.hiddenParams
      );
      this.buildGlossary();
      this.bindEvents();
      this.registerWindowGame();
      this.loadLevel(1, false);
      this.handleResize();
      this.bootstrapAsync();
      this.lastRafMs = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }
    async bootstrapAsync() {
      await Promise.all([this.sound.init(), this.hydrateProgress()]);
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      this.updateMuteButton();
      if (this.masterBadgeEarned) {
        this.titleBadgePreviewEl.style.display = "block";
      }
      this.renderLevelPills();
      registerAutoSave(() => this.buildSaveData(), {
        intervalMs: 12e3,
        key: STORAGE_KEY
      });
    }
    async hydrateProgress() {
      try {
        const raw = await loadState(STORAGE_KEY, DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.highScore = Number.isFinite(raw.highScore) ? raw.highScore : 0;
          if (Array.isArray(raw.completedLevels)) {
            for (const id of raw.completedLevels) {
              if (LEVELS.some((l) => l.id === id)) this.completedLevels.add(id);
            }
          }
          this.masterBadgeEarned = Boolean(raw.masterBadgeEarned);
        }
      } catch {
      }
    }
    buildSaveData() {
      return {
        schemaVersion: 1,
        highScore: Math.max(this.highScore, this.score),
        completedLevels: Array.from(this.completedLevels),
        masterBadgeEarned: this.masterBadgeEarned,
        muted: this.sound.isMuted()
      };
    }
    persistProgress() {
      this.highScore = Math.max(this.highScore, this.score);
      saveState(STORAGE_KEY, this.buildSaveData()).catch(() => {
      });
    }
    getCurrentLevel() {
      return LEVELS[this.currentLevelIdx];
    }
    buildGlossary() {
      const list = document.getElementById("glossary-list");
      list.innerHTML = "";
      for (const item of GLOSSARY) {
        const card = document.createElement("div");
        card.className = "glossary-item";
        card.innerHTML = `
        <div class="glossary-head">
          <span class="glossary-term">${item.term}</span>
          <span class="glossary-sym">${item.symbol}</span>
        </div>
        <p class="glossary-def">${item.simpleDef}</p>
        <p class="glossary-rw"><strong>Real-world link:</strong> ${item.realWorld}</p>
      `;
        list.appendChild(card);
      }
    }
    bindEvents() {
      window.addEventListener("resize", () => this.handleResize());
      const unlockOnce = () => {
        this.sound.unlockAndStartBgm();
      };
      window.addEventListener("pointerdown", unlockOnce, { once: true });
      window.addEventListener("keydown", unlockOnce, { once: true });
      document.getElementById("btn-start").addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playClick();
        this.startPlaying();
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.sound.playClick();
        this.glossaryOverlayEl.classList.remove("hidden");
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.sound.playClick();
        this.glossaryOverlayEl.classList.add("hidden");
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.sound.playClick();
        this.conceptOverlayEl.classList.add("hidden");
      });
      document.getElementById("btn-reset").addEventListener("click", () => {
        this.sound.playClick();
        this.resetCurrentLevelParams();
      });
      this.btnMuteEl.addEventListener("click", () => {
        this.sound.toggleMute();
        this.updateMuteButton();
        this.persistProgress();
      });
      this.btnTestEl.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.runTestNetwork();
      });
      this.btnAiStepEl.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playUnlockSpark();
        this.hiddenParams = backpropNudgeHidden(
          this.getCurrentLevel().points,
          this.hiddenParams,
          28,
          0.32
        );
        this.rebuildSliders();
        this.reEvaluate(true);
        this.coachTextEl.innerHTML = "<strong>AI Backprop Step!</strong> Gradient descent nudged your weights to reduce error. Try tuning or tap again!";
      });
      this.btnNextLevelEl.addEventListener("click", () => {
        this.sound.playClick();
        const nextId = Math.min(LEVELS.length, this.getCurrentLevel().id + 1);
        this.loadLevel(nextId, true);
      });
      document.getElementById("btn-add-hidden").addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.unlockHiddenLayer();
      });
      this.hiddenTabsRowEl.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.sound.playClick();
          const tab = btn.dataset.tab;
          this.activeHiddenTab = tab;
          this.updateHiddenTabsUI();
          this.rebuildSliders();
        });
      });
      this.activationSelectEl.addEventListener("change", () => {
        this.sound.playClick();
        this.hiddenParams.activation = this.activationSelectEl.value;
        this.reEvaluate(false);
      });
      document.getElementById("btn-vic-explore").addEventListener("click", () => {
        this.sound.playClick();
        this.victoryOverlayEl.classList.add("hidden");
        this.screen = "playing";
      });
      document.getElementById("btn-vic-replay").addEventListener("click", () => {
        this.sound.playClick();
        this.victoryOverlayEl.classList.add("hidden");
        this.score = 0;
        this.levelScored.clear();
        this.tutorialStep = 0;
        this.screen = "playing";
        this.loadLevel(1, false);
      });
      const updateHover = (ev) => {
        const rect = this.scatterCanvas.getBoundingClientRect();
        const x = ev.clientX - rect.left;
        const y = ev.clientY - rect.top;
        this.hoveredPointIdx = this.scatterRenderer.hitTestPoint(
          x,
          y,
          rect.width,
          rect.height,
          this.getCurrentLevel().points
        );
      };
      this.scatterCanvas.addEventListener("pointermove", updateHover);
      this.scatterCanvas.addEventListener("pointerdown", updateHover);
      this.scatterCanvas.addEventListener("pointerleave", () => {
        this.hoveredPointIdx = null;
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          if (this.screen === "title") {
            e.preventDefault();
            this.startPlaying();
          } else if (!this.conceptOverlayEl.classList.contains("hidden")) {
            e.preventDefault();
            this.conceptOverlayEl.classList.add("hidden");
          } else if (!this.glossaryOverlayEl.classList.contains("hidden")) {
            e.preventDefault();
            this.glossaryOverlayEl.classList.add("hidden");
          }
        } else if (e.key === "m" || e.key === "M") {
          this.sound.toggleMute();
          this.updateMuteButton();
        } else if (e.key === "r" || e.key === "R") {
          if (this.screen === "playing") this.resetCurrentLevelParams();
        } else if (e.key === "g" || e.key === "G") {
          if (this.screen === "playing") {
            this.glossaryOverlayEl.classList.toggle("hidden");
          }
        }
      });
    }
    startPlaying() {
      this.screen = "playing";
      document.body.classList.remove("on-title");
      this.titleOverlayEl.classList.add("hidden");
      this.loadLevel(1, false);
    }
    updateMuteButton() {
      this.btnMuteEl.textContent = this.sound.isMuted() ? "\u{1F507} Off" : "\u{1F50A} On";
    }
    renderLevelPills() {
      this.levelPillsEl.innerHTML = "";
      for (const lvl of LEVELS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "level-pill";
        if (lvl.id === this.getCurrentLevel().id) btn.classList.add("active");
        if (this.completedLevels.has(lvl.id)) btn.classList.add("done");
        btn.textContent = lvl.shortTitle;
        btn.addEventListener("click", () => {
          this.sound.unlockAndStartBgm();
          this.sound.playClick();
          if (this.screen === "title") this.startPlaying();
          this.loadLevel(lvl.id, true);
        });
        this.levelPillsEl.appendChild(btn);
      }
    }
    loadLevel(levelId, showConceptPopup) {
      const idx = LEVELS.findIndex((l) => l.id === levelId);
      if (idx === -1) return;
      this.currentLevelIdx = idx;
      const lvl = LEVELS[idx];
      this.mode = lvl.mode;
      this.singleParams = { ...lvl.initialSingle };
      if (lvl.initialHidden) {
        this.hiddenParams = { ...lvl.initialHidden };
      }
      this.activeHiddenTab = "h1";
      this.levelElapsed = 0;
      this.xorAdjustCount = 0;
      this.xorHintVisible = false;
      this.errorRipples = [];
      this.dataWaves = [];
      this.hoveredPointIdx = null;
      this.levelTitleEl.textContent = lvl.title;
      this.levelSubEl.textContent = lvl.subtitle;
      this.legendC1El.textContent = lvl.class1Label;
      this.legendC0El.textContent = lvl.class0Label;
      this.netTitleEl.textContent = this.mode === "single" ? "Live Perceptron Graph" : "2-Layer Neural Network";
      this.xorHintBannerEl.classList.remove("visible");
      this.hiddenTabsRowEl.classList.toggle("visible", this.mode === "hidden");
      this.btnAiStepEl.style.display = this.mode === "hidden" ? "inline-flex" : "none";
      this.btnNextLevelEl.style.display = "none";
      this.activationSelectEl.value = this.hiddenParams.activation;
      if (lvl.id === 1 && !this.completedLevels.has(1)) {
        this.tutorialStep = 0;
      }
      this.updateHiddenTabsUI();
      this.renderLevelPills();
      this.rebuildSliders();
      this.reEvaluate(false);
      this.updateCoachBar();
      if (showConceptPopup && lvl.conceptPopup && !this.shownConceptLevels.has(lvl.id) && this.screen === "playing") {
        this.shownConceptLevels.add(lvl.id);
        this.showConceptPopup(lvl.conceptPopup);
      }
    }
    resetCurrentLevelParams() {
      const lvl = this.getCurrentLevel();
      this.singleParams = { ...lvl.initialSingle };
      if (lvl.initialHidden) {
        this.hiddenParams = { ...lvl.initialHidden };
        this.activationSelectEl.value = this.hiddenParams.activation;
      }
      this.errorRipples = [];
      this.rebuildSliders();
      this.reEvaluate(false);
    }
    showConceptPopup(popup) {
      document.getElementById("concept-tag").textContent = popup.term;
      document.getElementById("concept-headline").textContent = popup.headline;
      document.getElementById("concept-body").textContent = popup.body;
      document.getElementById("concept-tip").textContent = `\u{1F4A1} ${popup.tip}`;
      this.conceptOverlayEl.classList.remove("hidden");
    }
    updateHiddenTabsUI() {
      this.hiddenTabsRowEl.querySelectorAll(".tab-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tab === this.activeHiddenTab);
      });
    }
    getActiveSliderDefs() {
      if (this.mode === "single") {
        return [
          {
            key: "w1",
            label: "Weight 1 (w\u2081)",
            hint: "Tilts horizontally",
            min: -3.5,
            max: 3.5,
            step: 0.05,
            value: this.singleParams.w1,
            highlightKey: "w1",
            onChange: (v) => {
              this.singleParams.w1 = v;
              this.onSliderAdjusted("w1", (v + 3.5) / 7);
            }
          },
          {
            key: "w2",
            label: "Weight 2 (w\u2082)",
            hint: "Tilts vertically",
            min: -3.5,
            max: 3.5,
            step: 0.05,
            value: this.singleParams.w2,
            highlightKey: "w2",
            onChange: (v) => {
              this.singleParams.w2 = v;
              this.onSliderAdjusted("w2", (v + 3.5) / 7);
            }
          },
          {
            key: "b",
            label: "Bias (b)",
            hint: "Slides boundary",
            min: -2.5,
            max: 2.5,
            step: 0.05,
            value: this.singleParams.b,
            highlightKey: "b",
            onChange: (v) => {
              this.singleParams.b = v;
              this.onSliderAdjusted("b", (v + 2.5) / 5);
            }
          }
        ];
      }
      const h = this.hiddenParams;
      if (this.activeHiddenTab === "h1") {
        return [
          {
            key: "h1w1",
            label: "h\u2081 Weight x\u2081",
            hint: "Tilts dashed cut h\u2081",
            min: -4.5,
            max: 4.5,
            step: 0.05,
            value: h.h1w1,
            onChange: (v) => {
              this.hiddenParams.h1w1 = v;
              this.onSliderAdjusted("h1", (v + 4.5) / 9);
            }
          },
          {
            key: "h1w2",
            label: "h\u2081 Weight x\u2082",
            hint: "Angles dashed cut h\u2081",
            min: -4.5,
            max: 4.5,
            step: 0.05,
            value: h.h1w2,
            onChange: (v) => {
              this.hiddenParams.h1w2 = v;
              this.onSliderAdjusted("h1", (v + 4.5) / 9);
            }
          },
          {
            key: "h1b",
            label: "h\u2081 Bias",
            hint: "Shifts cut h\u2081",
            min: -4,
            max: 4,
            step: 0.05,
            value: h.h1b,
            onChange: (v) => {
              this.hiddenParams.h1b = v;
              this.onSliderAdjusted("h1", (v + 4) / 8);
            }
          }
        ];
      }
      if (this.activeHiddenTab === "h2") {
        return [
          {
            key: "h2w1",
            label: "h\u2082 Weight x\u2081",
            hint: "Tilts dashed cut h\u2082",
            min: -4.5,
            max: 4.5,
            step: 0.05,
            value: h.h2w1,
            onChange: (v) => {
              this.hiddenParams.h2w1 = v;
              this.onSliderAdjusted("h2", (v + 4.5) / 9);
            }
          },
          {
            key: "h2w2",
            label: "h\u2082 Weight x\u2082",
            hint: "Angles dashed cut h\u2082",
            min: -4.5,
            max: 4.5,
            step: 0.05,
            value: h.h2w2,
            onChange: (v) => {
              this.hiddenParams.h2w2 = v;
              this.onSliderAdjusted("h2", (v + 4.5) / 9);
            }
          },
          {
            key: "h2b",
            label: "h\u2082 Bias",
            hint: "Shifts cut h\u2082",
            min: -4,
            max: 4,
            step: 0.05,
            value: h.h2b,
            onChange: (v) => {
              this.hiddenParams.h2b = v;
              this.onSliderAdjusted("h2", (v + 4) / 8);
            }
          }
        ];
      }
      return [
        {
          key: "ow1",
          label: "Output Weight (h\u2081 \u2192 \u0177)",
          hint: "Mixes cut h\u2081",
          min: -4.5,
          max: 4.5,
          step: 0.05,
          value: h.ow1,
          onChange: (v) => {
            this.hiddenParams.ow1 = v;
            this.onSliderAdjusted("out", (v + 4.5) / 9);
          }
        },
        {
          key: "ow2",
          label: "Output Weight (h\u2082 \u2192 \u0177)",
          hint: "Mixes cut h\u2082",
          min: -4.5,
          max: 4.5,
          step: 0.05,
          value: h.ow2,
          onChange: (v) => {
            this.hiddenParams.ow2 = v;
            this.onSliderAdjusted("out", (v + 4.5) / 9);
          }
        },
        {
          key: "ob",
          label: "Output Bias (b_out)",
          hint: "Final threshold",
          min: -5.5,
          max: 5.5,
          step: 0.05,
          value: h.ob,
          onChange: (v) => {
            this.hiddenParams.ob = v;
            this.onSliderAdjusted("out", (v + 5.5) / 11);
          }
        }
      ];
    }
    rebuildSliders() {
      const defs = this.getActiveSliderDefs();
      this.slidersContainerEl.innerHTML = "";
      const activeTutHighlight = this.getCurrentLevel().id === 1 && !this.completedLevels.has(1) ? TUTORIAL_STEPS[this.tutorialStep]?.highlightControl : void 0;
      for (const def of defs) {
        const card = document.createElement("div");
        card.className = "slider-card";
        card.dataset.sliderKey = def.key;
        if (activeTutHighlight && def.highlightKey === activeTutHighlight) {
          card.classList.add("highlight");
        }
        const top = document.createElement("div");
        top.className = "slider-top";
        const left = document.createElement("div");
        left.innerHTML = `<span class="slider-label">${def.label}</span><span class="slider-hint">${def.hint}</span>`;
        const valSpan = document.createElement("span");
        valSpan.className = `slider-val ${def.value >= 0 ? "pos" : "neg"}`;
        valSpan.textContent = `${def.value >= 0 ? "+" : ""}${def.value.toFixed(2)}`;
        top.appendChild(left);
        top.appendChild(valSpan);
        const input = document.createElement("input");
        input.type = "range";
        input.min = String(def.min);
        input.max = String(def.max);
        input.step = String(def.step);
        input.value = String(def.value);
        input.setAttribute("aria-label", def.label);
        input.addEventListener("input", () => {
          const num = parseFloat(input.value);
          valSpan.textContent = `${num >= 0 ? "+" : ""}${num.toFixed(2)}`;
          valSpan.className = `slider-val ${num >= 0 ? "pos" : "neg"}`;
          def.onChange(num);
        });
        card.appendChild(top);
        card.appendChild(input);
        this.slidersContainerEl.appendChild(card);
      }
      this.btnTestEl.classList.toggle("pulse-highlight", activeTutHighlight === "test");
    }
    onSliderAdjusted(which, norm) {
      this.sound.unlockAndStartBgm();
      this.sound.playSliderTick(norm);
      this.reEvaluate(false);
      const lvl = this.getCurrentLevel();
      if (lvl.id === 1 && !this.completedLevels.has(1)) {
        if (this.tutorialStep === 0 && which === "w1") {
          this.tutorialStep = 1;
          this.updateTutorialHighlights();
        } else if (this.tutorialStep === 1 && which === "w2") {
          this.tutorialStep = 2;
          this.updateTutorialHighlights();
        } else if (this.tutorialStep === 2 && which === "b") {
          this.tutorialStep = 3;
          this.updateTutorialHighlights();
        }
        this.updateCoachBar();
      }
      if (lvl.id === 3 && this.mode === "single") {
        this.xorAdjustCount++;
        if (this.xorAdjustCount >= 18 && !this.xorHintVisible) {
          this.revealXorHint();
        }
      }
    }
    updateTutorialHighlights() {
      const highlight = TUTORIAL_STEPS[this.tutorialStep]?.highlightControl;
      this.slidersContainerEl.querySelectorAll(".slider-card").forEach((c) => {
        c.classList.toggle("highlight", Boolean(highlight && c.dataset.sliderKey === highlight));
      });
      this.btnTestEl.classList.toggle("pulse-highlight", highlight === "test");
    }
    revealXorHint() {
      if (this.xorHintVisible) return;
      this.xorHintVisible = true;
      this.xorHintBannerEl.classList.add("visible");
      this.sound.playUnlockSpark();
      this.updateCoachBar();
    }
    unlockHiddenLayer() {
      this.sound.playUnlockSpark();
      this.completedLevels.add(3);
      if (!this.levelScored.has(3)) {
        this.levelScored.add(3);
        this.score += 150;
        this.scoreValueEl.textContent = String(this.score);
        this.persistProgress();
      }
      this.loadLevel(4, true);
    }
    reEvaluate(spawnFeedback) {
      const lvl = this.getCurrentLevel();
      this.evalResult = evaluateNetwork(
        lvl.points,
        this.mode,
        this.singleParams,
        this.hiddenParams
      );
      const pct = Math.round(this.evalResult.accuracy * 100);
      this.accValueEl.textContent = `${this.evalResult.correct}/${this.evalResult.total} (${pct}%)`;
      this.accChipEl.classList.toggle("perfect", this.evalResult.accuracy >= 1);
      this.scoreValueEl.textContent = String(this.score);
      if (spawnFeedback && this.evalResult.accuracy < 1) {
        this.spawnErrorRipples();
      }
    }
    spawnErrorRipples() {
      const pts = this.getCurrentLevel().points;
      for (let i = 0; i < pts.length; i++) {
        if (!this.evalResult.isCorrect[i]) {
          this.errorRipples.push({
            x1: pts[i].x1,
            x2: pts[i].x2,
            age: 0,
            maxAge: 0.95
          });
        }
      }
    }
    spawnDataWave() {
      this.dataWaves.push({ age: 0, maxAge: 1.15, color: "#22d3ee" });
      this.dataWaves.push({ age: -0.22, maxAge: 1.15, color: "#a855f7" });
    }
    runTestNetwork() {
      this.reEvaluate(false);
      const lvl = this.getCurrentLevel();
      if (this.evalResult.accuracy >= 1) {
        this.spawnDataWave();
        this.completedLevels.add(lvl.id);
        let earned = 0;
        if (!this.levelScored.has(lvl.id)) {
          this.levelScored.add(lvl.id);
          const speedBonus = Math.max(0, Math.round((lvl.parSeconds - this.levelElapsed) * 5));
          const marginBonus = Math.round(this.evalResult.minMargin * 150);
          earned = 250 + speedBonus + marginBonus;
          this.score += earned;
          this.scoreValueEl.textContent = String(this.score);
        }
        if (lvl.id === 4) {
          this.masterBadgeEarned = true;
          this.titleBadgePreviewEl.style.display = "block";
          this.sound.playVictoryFanfare();
          this.persistProgress();
          this.renderLevelPills();
          this.showVictoryModal();
        } else {
          this.sound.playSuccessChime();
          this.persistProgress();
          this.renderLevelPills();
          this.btnNextLevelEl.style.display = "inline-flex";
          this.coachTextEl.innerHTML = earned > 0 ? `<strong>Clean Separation! +${earned} pts</strong> (Speed &amp; Margin Bonus!) Tap <strong>Next Level</strong> to continue.` : `<strong>100% Clean Separation!</strong> Data wave synced. Tap <strong>Next Level</strong> whenever you're ready!`;
        }
      } else {
        this.spawnErrorRipples();
        this.sound.playErrorPulse();
        if (lvl.id === 3 && this.mode === "single") {
          this.revealXorHint();
          this.coachTextEl.innerHTML = "<strong>Aha! Only 75% max!</strong> One straight line can never separate XOR. Tap <strong>Add Hidden Layer</strong> to unlock curved boundaries!";
        } else {
          const misses = this.evalResult.total - this.evalResult.correct;
          this.coachTextEl.innerHTML = `<strong>${misses} point${misses > 1 ? "s" : ""} misclassified!</strong> Watch the flashing warning ripples and adjust your weights or bias.`;
        }
      }
      return this.evalResult;
    }
    showVictoryModal() {
      this.screen = "gameover";
      document.getElementById("vic-score").textContent = String(this.score);
      document.getElementById("vic-high").textContent = String(
        Math.max(this.highScore, this.score)
      );
      this.victoryOverlayEl.classList.remove("hidden");
    }
    updateCoachBar() {
      const lvl = this.getCurrentLevel();
      if (lvl.id === 1 && !this.completedLevels.has(1)) {
        const step = TUTORIAL_STEPS[Math.min(this.tutorialStep, TUTORIAL_STEPS.length - 1)];
        this.coachTextEl.innerHTML = `<strong>${step.title}:</strong> ${step.body}`;
        return;
      }
      if (lvl.id === 3 && this.xorHintVisible) {
        this.coachTextEl.innerHTML = "<strong>Discovery:</strong> A single Perceptron draws only one straight line. Tap <strong>Add Hidden Layer</strong> to bend space!";
        return;
      }
      this.coachTextEl.innerHTML = `<strong>Real-World Context:</strong> ${lvl.realWorldContext}`;
    }
    handleResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const resizeOne = (canvas, ctx) => {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(100, Math.floor(rect.width));
        const h = Math.max(100, Math.floor(rect.height));
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resizeOne(this.scatterCanvas, this.scatterCtx);
      resizeOne(this.networkCanvas, this.networkCtx);
    }
    stepSimulation(dt) {
      this.time += dt;
      if (this.screen === "title") {
        this.singleParams.w1 = Math.cos(this.time * 0.65) * 1.4;
        this.singleParams.w2 = Math.sin(this.time * 0.65) * 1.4;
        this.singleParams.b = Math.sin(this.time * 0.4) * 0.25;
        this.evalResult = evaluateNetwork(
          LEVELS[0].points,
          "single",
          this.singleParams,
          this.hiddenParams
        );
      } else if (this.screen === "playing") {
        this.levelElapsed += dt;
        if (this.getCurrentLevel().id === 3 && this.mode === "single" && this.levelElapsed >= 11 && !this.xorHintVisible) {
          this.revealXorHint();
        }
      }
      for (let i = this.errorRipples.length - 1; i >= 0; i--) {
        this.errorRipples[i].age += dt;
        if (this.errorRipples[i].age >= this.errorRipples[i].maxAge) {
          this.errorRipples.splice(i, 1);
        }
      }
      for (let i = this.dataWaves.length - 1; i >= 0; i--) {
        this.dataWaves[i].age += dt;
        if (this.dataWaves[i].age >= this.dataWaves[i].maxAge) {
          this.dataWaves.splice(i, 1);
        }
      }
    }
    renderFrame() {
      this.handleResize();
      const sRect = this.scatterCanvas.getBoundingClientRect();
      const nRect = this.networkCanvas.getBoundingClientRect();
      const activeWaves = this.dataWaves.filter((w) => w.age >= 0);
      this.scatterRenderer.render(this.scatterCtx, sRect.width, sRect.height, {
        level: this.getCurrentLevel(),
        mode: this.mode,
        single: this.singleParams,
        hidden: this.hiddenParams,
        evalResult: this.evalResult,
        hoveredIndex: this.hoveredPointIdx,
        activeHiddenFocus: this.mode === "hidden" ? this.activeHiddenTab : null,
        errorRipples: this.errorRipples,
        dataWaves: activeWaves,
        time: this.time
      });
      const hoveredPoint = this.hoveredPointIdx !== null ? this.getCurrentLevel().points[this.hoveredPointIdx] ?? null : null;
      this.networkRenderer.render(this.networkCtx, nRect.width, nRect.height, {
        mode: this.mode,
        single: this.singleParams,
        hidden: this.hiddenParams,
        hoveredPoint,
        activeHiddenFocus: this.mode === "hidden" ? this.activeHiddenTab : null,
        accuracy: this.evalResult.accuracy,
        xorHintVisible: this.xorHintVisible,
        dataWaves: activeWaves,
        time: this.time
      });
    }
    loop(nowMs) {
      const dt = Math.min(0.05, Math.max(1e-3, (nowMs - this.lastRafMs) / 1e3));
      this.lastRafMs = nowMs;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
      requestAnimationFrame((ts) => this.loop(ts));
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        level: this.getCurrentLevel().id,
        mode: this.mode,
        accuracy: this.evalResult.accuracy,
        correct: this.evalResult.correct,
        total: this.evalResult.total,
        tutorialStep: this.tutorialStep,
        xorHintVisible: this.xorHintVisible,
        masterBadgeEarned: this.masterBadgeEarned,
        lives: 3,
        player: {
          x: Math.round(this.singleParams.w1 * 100) / 100,
          y: Math.round(this.singleParams.w2 * 100) / 100
        }
      };
    }
    registerWindowGame() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.renderFrame();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        setLevel(levelId) {
          if (self.screen === "title") self.startPlaying();
          self.loadLevel(levelId, false);
        },
        setSingleParams(p) {
          self.singleParams = { ...self.singleParams, ...p };
          self.rebuildSliders();
          self.reEvaluate(false);
        },
        setHiddenParams(p) {
          self.hiddenParams = { ...self.hiddenParams, ...p };
          self.activationSelectEl.value = self.hiddenParams.activation;
          self.rebuildSliders();
          self.reEvaluate(false);
        },
        testNetwork() {
          return self.runTestNetwork();
        },
        unlockHiddenLayer() {
          self.unlockHiddenLayer();
        }
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new NeuralBoundaryTunerApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uL3NyYy9tYXRoLnRzIiwgIi4uL3NyYy9yZW5kZXJOZXR3b3JrLnRzIiwgIi4uL3NyYy9yZW5kZXJTY2F0dGVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZEVuZ2luZSB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRpY2tUaW1lID0gMDtcblxuICBjb25zdHJ1Y3Rvcihpbml0aWFsTXV0ZWQgPSBmYWxzZSkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlZDogaW5pdGlhbE11dGVkLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICduYnRfbXV0ZWQnLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2FtYmllbnRfYmdtLm1wMycsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gcmVzLmxvYWRlZC5pbmNsdWRlcygnYmdtJyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwcml2YXRlIGdldEN0eEFuZE91dCgpOiB7IGN0eDogQXVkaW9Db250ZXh0OyBvdXQ6IEdhaW5Ob2RlIH0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIGN0eC5yZXN1bWUoKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfVxuICAgIHJldHVybiB7IGN0eCwgb3V0IH07XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gcGFpcjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg2NDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDkyMCwgbm93ICsgMC4wNDUpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjEyLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1NSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wNik7XG4gIH1cblxuICBwbGF5U2xpZGVyVGljayhub3JtYWxpemVkVmFsdWU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vd01zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgaWYgKG5vd01zIC0gdGhpcy5sYXN0VGlja1RpbWUgPCA0MikgcmV0dXJuO1xuICAgIHRoaXMubGFzdFRpY2tUaW1lID0gbm93TXM7XG5cbiAgICBjb25zdCBwYWlyID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIXBhaXIpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBwYWlyO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IGZyZXEgPSAyNjAgKyBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBub3JtYWxpemVkVmFsdWUpKSAqIDQyMDtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoZnJlcSAqIDEuMDYsIG5vdyArIDAuMDM1KTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wNjUsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDQpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDQ1KTtcbiAgfVxuXG4gIHBsYXlTdWNjZXNzQ2hpbWUoKTogdm9pZCB7XG4gICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gcGFpcjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgLy8gU21vb3RoIGZ1dHVyaXN0aWMgc3ludGggY2hpbWUgKEM1IC0gRTUgLSBHNSAtIEI1IC0gRDYpXG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgOTg3Ljc3LCAxMTc0LjY2XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDc1O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IG9zYzIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuICAgICAgb3NjMi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSAqIDIsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE0LCB0ICsgMC4wMjUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjU1KTtcblxuICAgICAgY29uc3QgZzIgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZzIuZ2Fpbi52YWx1ZSA9IDAuMjU7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIG9zYzIuY29ubmVjdChnMik7XG4gICAgICBnMi5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG5cbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYzIuc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC41OCk7XG4gICAgICBvc2MyLnN0b3AodCArIDAuNTgpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheUVycm9yUHVsc2UoKTogdm9pZCB7XG4gICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gcGFpcjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgLy8gU3VidGxlIHdhcm0gZG91YmxlIGxvdyB3YXJuaW5nIHB1bHNlXG4gICAgWzAsIDAuMTJdLmZvckVhY2goKG9mZnNldCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgb2Zmc2V0O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDQ4MCwgdCk7XG5cbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoaWR4ID09PSAwID8gMTk1IDogMTU1LCB0KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShpZHggPT09IDAgPyAxNTAgOiAxMjAsIHQgKyAwLjE0KTtcblxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjEzLCB0ICsgMC4wMTUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjE2KTtcblxuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4xOCk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5VW5sb2NrU3BhcmsoKTogdm9pZCB7XG4gICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFwYWlyKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gcGFpcjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgZnJlcXMgPSBbMzkyLCA1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjUsIDEzMTguNV07XG4gICAgZnJlcXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNTU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIHQgKyAwLjAyKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC40Mik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNDUpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheVZpY3RvcnlGYW5mYXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhaXIgPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghcGFpcikgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IHBhaXI7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG1lbG9keSA9IFtcbiAgICAgIHsgZjogNTIzLjI1LCB0OiAwLjAsIGQ6IDAuMjUgfSxcbiAgICAgIHsgZjogNjU5LjI1LCB0OiAwLjEyLCBkOiAwLjI1IH0sXG4gICAgICB7IGY6IDc4My45OSwgdDogMC4yNCwgZDogMC4yNSB9LFxuICAgICAgeyBmOiAxMDQ2LjUsIHQ6IDAuMzYsIGQ6IDAuNjUgfSxcbiAgICAgIHsgZjogMTMxOC41LCB0OiAwLjQ4LCBkOiAwLjY1IH0sXG4gICAgICB7IGY6IDE1NjcuOTgsIHQ6IDAuNiwgZDogMC44IH0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IG5vdGUgb2YgbWVsb2R5KSB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgbm90ZS50O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShub3RlLmYsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE1LCB0ICsgMC4wMjUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyBub3RlLmQpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyBub3RlLmQgKyAwLjAzKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEdsb3NzYXJ5RW50cnksIExldmVsRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsRGVmW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBzaG9ydFRpdGxlOiAnMS4gUGVyY2VwdHJvbicsXG4gICAgdGl0bGU6ICdMZXZlbCAxOiBHYXJkZW4gU2Vuc29yJyxcbiAgICBzdWJ0aXRsZTogJ1R1bmUgb25lIGFydGlmaWNpYWwgbmV1cm9uIChQZXJjZXB0cm9uKSB0byBzZXBhcmF0ZSB0aHJpdmluZyBwbGFudHMgZnJvbSBkcnkgb25lcy4nLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6ICdTbWFydCBncmVlbmhvdXNlcyB1c2Ugc2ltcGxlIHNlbnNvcnMgdG8gZGVjaWRlIHdoZW4gdG8gd2F0ZXIgcGxhbnRzIGF1dG9tYXRpY2FsbHkuJyxcbiAgICB4MUxhYmVsOiAnU3VubGlnaHQgKHhcdTIwODEpJyxcbiAgICB4MkxhYmVsOiAnV2F0ZXIgKHhcdTIwODIpJyxcbiAgICBjbGFzczFMYWJlbDogJ1Rocml2aW5nJyxcbiAgICBjbGFzczBMYWJlbDogJ05lZWRzIENhcmUnLFxuICAgIG1vZGU6ICdzaW5nbGUnLFxuICAgIHBhclNlY29uZHM6IDM1LFxuICAgIGluaXRpYWxTaW5nbGU6IHsgdzE6IC0wLjYsIHcyOiAwLjQsIGI6IDAuMSB9LFxuICAgIHBvaW50czogW1xuICAgICAgLy8gQ2xhc3MgMSAoQ3lhbiBDaXJjbGVzIC0gaGlnaCBzdW5saWdodCAmIHdhdGVyKVxuICAgICAgeyB4MTogMC41NSwgeDI6IDAuNjUsIGxhYmVsOiAxLCBuYW1lOiAnRmVybiBBJyB9LFxuICAgICAgeyB4MTogMC43OCwgeDI6IDAuMzUsIGxhYmVsOiAxLCBuYW1lOiAnQmFzaWwgQicgfSxcbiAgICAgIHsgeDE6IDAuMzUsIHgyOiAwLjc4LCBsYWJlbDogMSwgbmFtZTogJ01pbnQgQycgfSxcbiAgICAgIHsgeDE6IDAuODIsIHgyOiAwLjc1LCBsYWJlbDogMSwgbmFtZTogJ1RvbWF0byBEJyB9LFxuICAgICAgLy8gQ2xhc3MgMCAoQ29yYWwgRGlhbW9uZHMgLSBsb3cgc3VubGlnaHQgb3IgbG93IHdhdGVyKVxuICAgICAgeyB4MTogLTAuNjUsIHgyOiAtMC41NSwgbGFiZWw6IDAsIG5hbWU6ICdDYWN0dXMgRScgfSxcbiAgICAgIHsgeDE6IC0wLjM1LCB4MjogLTAuNzIsIGxhYmVsOiAwLCBuYW1lOiAnU3Byb3V0IEYnIH0sXG4gICAgICB7IHgxOiAtMC43NSwgeDI6IC0wLjE1LCBsYWJlbDogMCwgbmFtZTogJ0Nsb3ZlciBHJyB9LFxuICAgICAgeyB4MTogLTAuMTUsIHgyOiAtMC40NSwgbGFiZWw6IDAsIG5hbWU6ICdNb3NzIEgnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIHNob3J0VGl0bGU6ICcyLiBUaWdodCBNYXJnaW4nLFxuICAgIHRpdGxlOiAnTGV2ZWwgMjogU3R1ZHkgJiBTbGVlcCBCYWxhbmNlJyxcbiAgICBzdWJ0aXRsZTogJ1NlcGFyYXRlIHRoZSB0d28gY2x1c3RlcnMgY2xlYW5seSBhY3Jvc3MgYSB0aWdodGVyIGRpYWdvbmFsIGJvdW5kYXJ5LicsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ1JlYWwgY2xhc3NpZmllcnMgYWltIGZvciBhIHdpZGUgc2FmZXR5IG1hcmdpbiBzbyBuZXcgZGF0YSBwb2ludHMgZ2V0IHByZWRpY3RlZCBhY2N1cmF0ZWx5LicsXG4gICAgeDFMYWJlbDogJ1N0dWR5IEZvY3VzICh4XHUyMDgxKScsXG4gICAgeDJMYWJlbDogJ1NsZWVwIEhvdXJzICh4XHUyMDgyKScsXG4gICAgY2xhc3MxTGFiZWw6ICdUZXN0IFJlYWR5JyxcbiAgICBjbGFzczBMYWJlbDogJ05lZWQgUmVzdCcsXG4gICAgbW9kZTogJ3NpbmdsZScsXG4gICAgcGFyU2Vjb25kczogNDAsXG4gICAgaW5pdGlhbFNpbmdsZTogeyB3MTogMS41LCB3MjogLTEuMiwgYjogLTAuNCB9LFxuICAgIGNvbmNlcHRQb3B1cDoge1xuICAgICAgdGVybTogJ0RlY2lzaW9uIEJvdW5kYXJ5ICYgTWFyZ2luJyxcbiAgICAgIGhlYWRsaW5lOiAnQ2VudGVyIHRoZSBMaW5lIGZvciBhIENsZWFuIE1hcmdpbiEnLFxuICAgICAgYm9keTogJ0luIExldmVsIDIsIHRoZSB0d28gZ3JvdXBzIHNpdCBjbG9zZXIgdG9nZXRoZXIgYWxvbmcgYSBzbGFudGVkIGFuZ2xlLiBSZW1lbWJlcjogV2VpZ2h0cyAod1x1MjA4MSwgd1x1MjA4MikgYWN0IGxpa2UgYSBiYWxhbmNlIGZ1bGNydW0gdGhhdCB0aWx0cyB0aGUgbGluZSwgYW5kIEJpYXMgKGIpIHNsaWRlcyBpdCBhY3Jvc3MgdGhlIGdyaWQuJyxcbiAgICAgIHRpcDogJ0FpbSB0byBwbGFjZSB0aGUgZ2xvd2luZyBib3VuZGFyeSBldmVubHkgYmV0d2VlbiB0aGUgdHdvIGdyb3VwcyBmb3IgYSBoaWdoZXIgTWFyZ2luIEJvbnVzIScsXG4gICAgfSxcbiAgICBwb2ludHM6IFtcbiAgICAgIC8vIENsYXNzIDE6IGFib3ZlIGxpbmUgeDIgPiAtMC42NSp4MSArIDAuMTJcbiAgICAgIHsgeDE6IC0wLjU1LCB4MjogMC43NSwgbGFiZWw6IDEgfSxcbiAgICAgIHsgeDE6IC0wLjE1LCB4MjogMC41NSwgbGFiZWw6IDEgfSxcbiAgICAgIHsgeDE6IDAuMjUsIHgyOiAwLjMyLCBsYWJlbDogMSB9LFxuICAgICAgeyB4MTogMC42NSwgeDI6IDAuMDUsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAwLjgyLCB4MjogMC41NSwgbGFiZWw6IDEgfSxcbiAgICAgIHsgeDE6IDAuMTUsIHgyOiAwLjgyLCBsYWJlbDogMSB9LFxuICAgICAgLy8gQ2xhc3MgMDogYmVsb3cgbGluZVxuICAgICAgeyB4MTogLTAuODIsIHgyOiAwLjM1LCBsYWJlbDogMCB9LFxuICAgICAgeyB4MTogLTAuNDUsIHgyOiAwLjEyLCBsYWJlbDogMCB9LFxuICAgICAgeyB4MTogLTAuMDUsIHgyOiAtMC4xOCwgbGFiZWw6IDAgfSxcbiAgICAgIHsgeDE6IDAuMzgsIHgyOiAtMC40NSwgbGFiZWw6IDAgfSxcbiAgICAgIHsgeDE6IDAuNzIsIHgyOiAtMC42OCwgbGFiZWw6IDAgfSxcbiAgICAgIHsgeDE6IC0wLjU1LCB4MjogLTAuNjUsIGxhYmVsOiAwIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIHNob3J0VGl0bGU6ICczLiBYT1IgUGFyYWRveCcsXG4gICAgdGl0bGU6ICdMZXZlbCAzOiBUaGUgWE9SIENoYWxsZW5nZScsXG4gICAgc3VidGl0bGU6ICdUcnkgdG8gc2VwYXJhdGUgb3Bwb3NpdGUtY29ybmVyIGNsdXN0ZXJzIHVzaW5nIGEgc2luZ2xlIHN0cmFpZ2h0LWxpbmUgbmV1cm9uLicsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ0luIDE5NjksIEFJIHJlc2VhcmNoZXJzIGZhbW91c2x5IHByb3ZlZCBhIHNpbmdsZSBQZXJjZXB0cm9uIGNhbm5vdCBzb2x2ZSBYT1JcdTIwMTRzcGFya2luZyBtdWx0aS1sYXllciBuZXVyYWwgbmV0d29ya3MhJyxcbiAgICB4MUxhYmVsOiAnU2Vuc29yIEEgKHhcdTIwODEpJyxcbiAgICB4MkxhYmVsOiAnU2Vuc29yIEIgKHhcdTIwODIpJyxcbiAgICBjbGFzczFMYWJlbDogJ0FsZXJ0IE9OJyxcbiAgICBjbGFzczBMYWJlbDogJ1N0YW5kYnknLFxuICAgIG1vZGU6ICdzaW5nbGUnLFxuICAgIHBhclNlY29uZHM6IDQ1LFxuICAgIGluaXRpYWxTaW5nbGU6IHsgdzE6IDEuNCwgdzI6IDEuNCwgYjogMC4wIH0sXG4gICAgY29uY2VwdFBvcHVwOiB7XG4gICAgICB0ZXJtOiAnVGhlIFhPUiBQcm9ibGVtJyxcbiAgICAgIGhlYWRsaW5lOiAnQ2FuIE9uZSBTdHJhaWdodCBMaW5lIFNwbGl0IGEgQ2hlY2tlcmJvYXJkPycsXG4gICAgICBib2R5OiAnSGVyZSwgYSByb2JvdCB0cmlnZ2VycyBBbGVydCBPTiB3aGVuIFNlbnNvciBBIE9SIFNlbnNvciBCIGlzIGhpZ2hcdTIwMTRidXQgTk9UIGJvdGghIE5vdGljZSBob3cgdGhlIEN5YW4gQ2lyY2xlcyBzaXQgaW4gb3Bwb3NpdGUgY29ybmVycyAodG9wLWxlZnQgJiBib3R0b20tcmlnaHQpLicsXG4gICAgICB0aXA6ICdHaXZlIGl0IGEgcmVhbCB0cnkgd2l0aCB0aGUgc2xpZGVycyEgV2F0Y2ggd2hhdCBoYXBwZW5zIHRvIHlvdXIgYWNjdXJhY3kgYW5kIGVycm9yIHJpcHBsZXMuJyxcbiAgICB9LFxuICAgIHBvaW50czogW1xuICAgICAgLy8gVG9wLWxlZnQgKENsYXNzIDEpXG4gICAgICB7IHgxOiAtMC42NSwgeDI6IDAuNjUsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAtMC40MiwgeDI6IDAuNTgsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAtMC43MiwgeDI6IDAuMzgsIGxhYmVsOiAxIH0sXG4gICAgICAvLyBCb3R0b20tcmlnaHQgKENsYXNzIDEpXG4gICAgICB7IHgxOiAwLjY1LCB4MjogLTAuNjUsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAwLjQyLCB4MjogLTAuNTgsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAwLjcyLCB4MjogLTAuMzgsIGxhYmVsOiAxIH0sXG4gICAgICAvLyBUb3AtcmlnaHQgKENsYXNzIDApXG4gICAgICB7IHgxOiAwLjY1LCB4MjogMC42NSwgbGFiZWw6IDAgfSxcbiAgICAgIHsgeDE6IDAuNDQsIHgyOiAwLjU1LCBsYWJlbDogMCB9LFxuICAgICAgeyB4MTogMC43NCwgeDI6IDAuMzgsIGxhYmVsOiAwIH0sXG4gICAgICAvLyBCb3R0b20tbGVmdCAoQ2xhc3MgMClcbiAgICAgIHsgeDE6IC0wLjY1LCB4MjogLTAuNjUsIGxhYmVsOiAwIH0sXG4gICAgICB7IHgxOiAtMC40NCwgeDI6IC0wLjU1LCBsYWJlbDogMCB9LFxuICAgICAgeyB4MTogLTAuNzQsIHgyOiAtMC4zOCwgbGFiZWw6IDAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgc2hvcnRUaXRsZTogJzQuIEhpZGRlbiBMYXllcicsXG4gICAgdGl0bGU6ICdMZXZlbCA0OiBTdGFjayBhIEhpZGRlbiBMYXllciEnLFxuICAgIHN1YnRpdGxlOiAnQ29tYmluZSB0d28gaGlkZGVuIG5ldXJvbnMgd2l0aCBhIG5vbmxpbmVhciBhY3RpdmF0aW9uIGZ1bmN0aW9uIHRvIGNhcnZlIGEgY3VydmVkIFhPUiBib3VuZGFyeS4nLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6ICdEZWVwIExlYXJuaW5nIHN0YWNrcyBoaWRkZW4gbGF5ZXJzIGp1c3QgbGlrZSB0aGlzIHRvIHJlY29nbml6ZSBzcGVlY2gsIGltYWdlcywgYW5kIG1lZGljYWwgc2NhbnMhJyxcbiAgICB4MUxhYmVsOiAnU2Vuc29yIEEgKHhcdTIwODEpJyxcbiAgICB4MkxhYmVsOiAnU2Vuc29yIEIgKHhcdTIwODIpJyxcbiAgICBjbGFzczFMYWJlbDogJ0FsZXJ0IE9OJyxcbiAgICBjbGFzczBMYWJlbDogJ1N0YW5kYnknLFxuICAgIG1vZGU6ICdoaWRkZW4nLFxuICAgIHBhclNlY29uZHM6IDYwLFxuICAgIGluaXRpYWxTaW5nbGU6IHsgdzE6IDEuMCwgdzI6IDEuMCwgYjogMC4wIH0sXG4gICAgLy8gU3RhcnQgd2l0aCBoMSBwYXJ0aWFsbHkgYWxpZ25lZCAob25lIGRpYWdvbmFsIGN1dCkgYW5kIGgyL291dHB1dCBuZWVkaW5nIHR1bmluZyB0byBjYXJ2ZSB0aGUgYmFuZCFcbiAgICBpbml0aWFsSGlkZGVuOiB7XG4gICAgICBoMXcxOiAyLjYsXG4gICAgICBoMXcyOiAyLjYsXG4gICAgICBoMWI6IDEuNSxcbiAgICAgIGgydzE6IC0yLjIsXG4gICAgICBoMncyOiAtMS4wLFxuICAgICAgaDJiOiAwLjQsXG4gICAgICBvdzE6IDIuOCxcbiAgICAgIG93MjogMi4yLFxuICAgICAgb2I6IC0xLjgsXG4gICAgICBhY3RpdmF0aW9uOiAnc2lnbW9pZCcsXG4gICAgfSxcbiAgICBjb25jZXB0UG9wdXA6IHtcbiAgICAgIHRlcm06ICdIaWRkZW4gTGF5ZXIgKyBBY3RpdmF0aW9uIEZ1bmN0aW9uJyxcbiAgICAgIGhlYWRsaW5lOiAnVHdvIFN0cmFpZ2h0IExpbmVzIEJlbmQgSW50byBhIEN1cnZlZCBSZWdpb24hJyxcbiAgICAgIGJvZHk6ICdFYWNoIEhpZGRlbiBOZXVyb24gKGhcdTIwODEgYW5kIGhcdTIwODIpIGRyYXdzIGl0cyBvd24gc3RyYWlnaHQgY3V0LiBBIG5vbmxpbmVhciBBY3RpdmF0aW9uIEZ1bmN0aW9uIChTaWdtb2lkLCBUYW5oLCBvciBSZUxVKSBzcXVhc2hlcyB0aGVpciBvdXRwdXRzIHNvIHRoZSBPdXRwdXQgTmV1cm9uIChcdTAxNzcpIGNhbiBjb21iaW5lIGJvdGggY3V0cyBpbnRvIGEgY3VydmVkIHJpYmJvbiEnLFxuICAgICAgdGlwOiAnVHVuZSBoXHUyMDgxIGFuZCBoXHUyMDgyIHNvIGVhY2ggY3V0cyBvZmYgb25lIENvcmFsIGNvcm5lclx1MjAxNG9yIHRhcCBcIkFJIFN0ZXBcIiB0byB3YXRjaCByZWFsIGdyYWRpZW50IGRlc2NlbnQgbnVkZ2UgdGhlIHdlaWdodHMhJyxcbiAgICB9LFxuICAgIHBvaW50czogW1xuICAgICAgLy8gVG9wLWxlZnQgKENsYXNzIDEpXG4gICAgICB7IHgxOiAtMC42NSwgeDI6IDAuNjUsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAtMC40MiwgeDI6IDAuNTgsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAtMC43MiwgeDI6IDAuMzgsIGxhYmVsOiAxIH0sXG4gICAgICAvLyBCb3R0b20tcmlnaHQgKENsYXNzIDEpXG4gICAgICB7IHgxOiAwLjY1LCB4MjogLTAuNjUsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAwLjQyLCB4MjogLTAuNTgsIGxhYmVsOiAxIH0sXG4gICAgICB7IHgxOiAwLjcyLCB4MjogLTAuMzgsIGxhYmVsOiAxIH0sXG4gICAgICAvLyBUb3AtcmlnaHQgKENsYXNzIDApXG4gICAgICB7IHgxOiAwLjY1LCB4MjogMC42NSwgbGFiZWw6IDAgfSxcbiAgICAgIHsgeDE6IDAuNDQsIHgyOiAwLjU1LCBsYWJlbDogMCB9LFxuICAgICAgeyB4MTogMC43NCwgeDI6IDAuMzgsIGxhYmVsOiAwIH0sXG4gICAgICAvLyBCb3R0b20tbGVmdCAoQ2xhc3MgMClcbiAgICAgIHsgeDE6IC0wLjY1LCB4MjogLTAuNjUsIGxhYmVsOiAwIH0sXG4gICAgICB7IHgxOiAtMC40NCwgeDI6IC0wLjU1LCBsYWJlbDogMCB9LFxuICAgICAgeyB4MTogLTAuNzQsIHgyOiAtMC4zOCwgbGFiZWw6IDAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBUdXRvcmlhbFN0ZXAge1xuICBzdGVwOiBudW1iZXI7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGJvZHk6IHN0cmluZztcbiAgaGlnaGxpZ2h0Q29udHJvbD86ICd3MScgfCAndzInIHwgJ2InIHwgJ3Rlc3QnO1xufVxuXG5leHBvcnQgY29uc3QgVFVUT1JJQUxfU1RFUFM6IFR1dG9yaWFsU3RlcFtdID0gW1xuICB7XG4gICAgc3RlcDogMCxcbiAgICB0aXRsZTogJ1N0ZXAgMSBvZiA0OiBUaWx0IHdpdGggV2VpZ2h0IDEgKHdcdTIwODEpJyxcbiAgICBib2R5OiAnVGhpcyBnbG93aW5nIGxpbmUgaXMgeW91ciBQZXJjZXB0cm9uXFwncyBEZWNpc2lvbiBCb3VuZGFyeS4gRHJhZyB0aGUgV2VpZ2h0IDEgKHdcdTIwODEpIHNsaWRlciB0byBjaGFuZ2UgaG93IG11Y2ggU3VubGlnaHQgbWF0dGVycyBhbmQgdGlsdCB0aGUgbGluZSEnLFxuICAgIGhpZ2hsaWdodENvbnRyb2w6ICd3MScsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAxLFxuICAgIHRpdGxlOiAnU3RlcCAyIG9mIDQ6IEFuZ2xlIHdpdGggV2VpZ2h0IDIgKHdcdTIwODIpJyxcbiAgICBib2R5OiAnTmljZSEgTm93IGFkanVzdCBXZWlnaHQgMiAod1x1MjA4MikgdG8gYmFsYW5jZSBXYXRlciB2cy4gU3VubGlnaHQgdW50aWwgdGhlIEN5YW4gQ2lyY2xlcyBzaXQgb24gdGhlIGN5YW4gc2lkZSBhbmQgQ29yYWwgRGlhbW9uZHMgb24gdGhlIGNvcmFsIHNpZGUuJyxcbiAgICBoaWdobGlnaHRDb250cm9sOiAndzInLFxuICB9LFxuICB7XG4gICAgc3RlcDogMixcbiAgICB0aXRsZTogJ1N0ZXAgMyBvZiA0OiBTaGlmdCB3aXRoIEJpYXMgKGIpJyxcbiAgICBib2R5OiAnV2VpZ2h0cyB0aWx0IHRoZSBsaW5lXHUyMDE0QmlhcyAoYikgc2xpZGVzIGl0ISBOdWRnZSB0aGUgQmlhcyBzbGlkZXIgdG8gY2VudGVyIHRoZSBib3VuZGFyeSBjbGVhbmx5IGJldHdlZW4gYm90aCBncm91cHMuJyxcbiAgICBoaWdobGlnaHRDb250cm9sOiAnYicsXG4gIH0sXG4gIHtcbiAgICBzdGVwOiAzLFxuICAgIHRpdGxlOiAnU3RlcCA0IG9mIDQ6IEZpcmUgYSBEYXRhIFdhdmUhJyxcbiAgICBib2R5OiAnUmVhY2ggMTAwJSBhY2N1cmFjeSBhbmQgdGFwIFwiVGVzdCBOZXR3b3JrXCIgdG8gdmVyaWZ5IHlvdXIgYm91bmRhcnkgYW5kIHRyaWdnZXIgYSBjZWxlYnJhdG9yeSBEYXRhIFdhdmUhJyxcbiAgICBoaWdobGlnaHRDb250cm9sOiAndGVzdCcsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUlk6IEdsb3NzYXJ5RW50cnlbXSA9IFtcbiAge1xuICAgIHRlcm06ICdQZXJjZXB0cm9uJyxcbiAgICBzeW1ib2w6ICdcdTAxNzcgPSBcdTAzQzMod1x1MjA4MXhcdTIwODEgKyB3XHUyMDgyeFx1MjA4MiArIGIpJyxcbiAgICBzaW1wbGVEZWY6ICdBIHNpbmdsZSBhcnRpZmljaWFsIG5ldXJvbi4gSXQgbXVsdGlwbGllcyBlYWNoIGlucHV0IGJ5IGEgd2VpZ2h0LCBhZGRzIGEgYmlhcywgYW5kIGRyYXdzIG9uZSBzdHJhaWdodCBkaXZpZGluZyBsaW5lLicsXG4gICAgcmVhbFdvcmxkOiAnVXNlZCBmb3Igc2ltcGxlIHllcy9ubyBkZWNpc2lvbnMgbGlrZSBzcGFtIGtleXdvcmQgdHJpZ2dlcnMgb3IgZ3JlZW5ob3VzZSB3YXRlcmluZyB0aHJlc2hvbGRzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnV2VpZ2h0ICh3KScsXG4gICAgc3ltYm9sOiAnd1x1MjA4MSwgd1x1MjA4MicsXG4gICAgc2ltcGxlRGVmOiAnQSBudW1iZXIgdGhhdCBjb250cm9scyBob3cgaW1wb3J0YW50IGFuIGlucHV0IGlzLiBQb3NpdGl2ZSB3ZWlnaHRzIGdsb3cgQ3lhbjsgbmVnYXRpdmUgd2VpZ2h0cyBnbG93IENvcmFsLiBDaGFuZ2luZyB3ZWlnaHRzIHRpbHRzIHRoZSBib3VuZGFyeSBsaWtlIGEgYmFsYW5jZSBzY2FsZS4nLFxuICAgIHJlYWxXb3JsZDogJ0luIEFJIHRyYWluaW5nLCBhZGp1c3Rpbmcgd2VpZ2h0cyBpcyBsaXRlcmFsbHkgaG93IGEgbmV1cmFsIG5ldHdvcmsgXCJsZWFybnNcIiBmcm9tIGV4YW1wbGVzLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQmlhcyAoYiknLFxuICAgIHN5bWJvbDogJ2InLFxuICAgIHNpbXBsZURlZjogJ0FuIGV4dHJhIG9mZnNldCBhZGRlZCB0byB0aGUgbmV1cm9uXFwncyBzdW0uIENoYW5naW5nIHRoZSBiaWFzIHNsaWRlcyB0aGUgYm91bmRhcnkgbGluZSBhY3Jvc3MgdGhlIGdyaWQgd2l0aG91dCBjaGFuZ2luZyBpdHMgdGlsdC4nLFxuICAgIHJlYWxXb3JsZDogJ0FjdHMgbGlrZSBhIHNlbnNpdGl2aXR5IHRocmVzaG9sZFx1MjAxNG1ha2luZyBhIHNlbnNvciBlYXNpZXIgb3IgaGFyZGVyIHRvIHRyaWdnZXIuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdEZWNpc2lvbiBCb3VuZGFyeScsXG4gICAgc3ltYm9sOiAncCA9IDAuNScsXG4gICAgc2ltcGxlRGVmOiAnVGhlIGdsb3dpbmcgYm9yZGVyIHdoZXJlIHRoZSBuZXR3b3JrIHN3aXRjaGVzIGl0cyBhbnN3ZXIgZnJvbSBDbGFzcyAwIChDb3JhbCkgdG8gQ2xhc3MgMSAoQ3lhbikuJyxcbiAgICByZWFsV29ybGQ6ICdIZWxwcyBlbmdpbmVlcnMgdmlzdWFsaXplIHdoZXJlIGFuIEFJIG1vZGVsIGlzIGNvbmZpZGVudCB2cy4gdW5jZXJ0YWluLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnWE9SIFByb2JsZW0nLFxuICAgIHN5bWJvbDogJ0EgXHUyMjk1IEInLFxuICAgIHNpbXBsZURlZjogJ0EgY2hlY2tlcmJvYXJkIHBhdHRlcm4gd2hlcmUgb3Bwb3NpdGUgY29ybmVycyBiZWxvbmcgdG8gdGhlIHNhbWUgZ3JvdXAuIE5vIHNpbmdsZSBzdHJhaWdodCBsaW5lIGNhbiBldmVyIHNlcGFyYXRlIGFsbCBmb3VyIGNvcm5lcnMuJyxcbiAgICByZWFsV29ybGQ6ICdTaG93cyB3aHkgcmVhbC13b3JsZCBBSSBuZWVkcyBtdWx0aXBsZSBsYXllcnMgdG8gdW5kZXJzdGFuZCBjb21wbGV4IHBhdHRlcm5zLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnSGlkZGVuIExheWVyJyxcbiAgICBzeW1ib2w6ICdoXHUyMDgxLCBoXHUyMDgyJyxcbiAgICBzaW1wbGVEZWY6ICdFeHRyYSBuZXVyb25zIHBsYWNlZCBiZXR3ZWVuIHRoZSBpbnB1dHMgYW5kIHRoZSBmaW5hbCBvdXRwdXQuIEVhY2ggaGlkZGVuIG5ldXJvbiBsZWFybnMgYSBzaW1wbGVyIHBhdHRlcm4sIGFuZCB0aGUgb3V0cHV0IGNvbWJpbmVzIHRoZW0gaW50byBjdXJ2ZXMuJyxcbiAgICByZWFsV29ybGQ6ICdNb2Rlcm4gaW1hZ2UgYW5kIGxhbmd1YWdlIG1vZGVscyBzdGFjayBkb3plbnMgb2YgaGlkZGVuIGxheWVycyB0byBidWlsZCBkZWVwIHVuZGVyc3RhbmRpbmcuJyxcbiAgfSxcbiAge1xuICAgIHRlcm06ICdBY3RpdmF0aW9uIEZ1bmN0aW9uJyxcbiAgICBzeW1ib2w6ICdTaWdtb2lkIC8gVGFuaCAvIFJlTFUnLFxuICAgIHNpbXBsZURlZjogJ0EgY3VydmVkIG1hdGggcnVsZSBhcHBsaWVkIGluc2lkZSBlYWNoIG5ldXJvbi4gV2l0aG91dCB0aGlzIG5vbmxpbmVhciBiZW5kLCBzdGFja2luZyBsYXllcnMgd291bGQgc3RpbGwgb25seSBtYWtlIGEgc3RyYWlnaHQgbGluZSEnLFxuICAgIHJlYWxXb3JsZDogJ1JlTFUgYW5kIFNpZ21vaWQgYXJlIHRoZSBjb3JlIGJ1aWxkaW5nIGJsb2NrcyBpbnNpZGUgYWxtb3N0IGV2ZXJ5IHJlYWwgbmV1cmFsIG5ldHdvcmsuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUge1xuICBBY3RpdmF0aW9uVHlwZSxcbiAgRGF0YVBvaW50LFxuICBFdmFsdWF0aW9uUmVzdWx0LFxuICBIaWRkZW5MYXllclBhcmFtcyxcbiAgU2luZ2xlTmV1cm9uUGFyYW1zLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIHNpZ21vaWQoejogbnVtYmVyKTogbnVtYmVyIHtcbiAgaWYgKHogPiAyMCkgcmV0dXJuIDE7XG4gIGlmICh6IDwgLTIwKSByZXR1cm4gMDtcbiAgcmV0dXJuIDEgLyAoMSArIE1hdGguZXhwKC16KSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhcHBseUFjdGl2YXRpb24oejogbnVtYmVyLCB0eXBlOiBBY3RpdmF0aW9uVHlwZSk6IG51bWJlciB7XG4gIHN3aXRjaCAodHlwZSkge1xuICAgIGNhc2UgJ3NpZ21vaWQnOlxuICAgICAgcmV0dXJuIHNpZ21vaWQoeik7XG4gICAgY2FzZSAndGFuaCc6XG4gICAgICByZXR1cm4gTWF0aC50YW5oKHopO1xuICAgIGNhc2UgJ3JlbHUnOlxuICAgICAgcmV0dXJuIHogPiAwID8gTWF0aC5taW4oeiwgNikgOiAwO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhY3RpdmF0aW9uRGVyaXZhdGl2ZSh6OiBudW1iZXIsIHR5cGU6IEFjdGl2YXRpb25UeXBlKTogbnVtYmVyIHtcbiAgc3dpdGNoICh0eXBlKSB7XG4gICAgY2FzZSAnc2lnbW9pZCc6IHtcbiAgICAgIGNvbnN0IHMgPSBzaWdtb2lkKHopO1xuICAgICAgcmV0dXJuIHMgKiAoMSAtIHMpO1xuICAgIH1cbiAgICBjYXNlICd0YW5oJzoge1xuICAgICAgY29uc3QgdCA9IE1hdGgudGFuaCh6KTtcbiAgICAgIHJldHVybiAxIC0gdCAqIHQ7XG4gICAgfVxuICAgIGNhc2UgJ3JlbHUnOlxuICAgICAgcmV0dXJuIHogPiAwID8gMSA6IDAuMDI7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHByZWRpY3RTaW5nbGUoeDE6IG51bWJlciwgeDI6IG51bWJlciwgcDogU2luZ2xlTmV1cm9uUGFyYW1zKTogbnVtYmVyIHtcbiAgY29uc3QgeiA9IHAudzEgKiB4MSArIHAudzIgKiB4MiArIHAuYjtcbiAgcmV0dXJuIHNpZ21vaWQoeiAqIDIuMik7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgSGlkZGVuRm9yd2FyZERldGFpbCB7XG4gIGgxejogbnVtYmVyO1xuICBoMno6IG51bWJlcjtcbiAgaDE6IG51bWJlcjtcbiAgaDI6IG51bWJlcjtcbiAgb3o6IG51bWJlcjtcbiAgb3V0OiBudW1iZXI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3J3YXJkSGlkZGVuKFxuICB4MTogbnVtYmVyLFxuICB4MjogbnVtYmVyLFxuICBwOiBIaWRkZW5MYXllclBhcmFtc1xuKTogSGlkZGVuRm9yd2FyZERldGFpbCB7XG4gIGNvbnN0IGgxeiA9IHAuaDF3MSAqIHgxICsgcC5oMXcyICogeDIgKyBwLmgxYjtcbiAgY29uc3QgaDJ6ID0gcC5oMncxICogeDEgKyBwLmgydzIgKiB4MiArIHAuaDJiO1xuICBjb25zdCBoMSA9IGFwcGx5QWN0aXZhdGlvbihoMXosIHAuYWN0aXZhdGlvbik7XG4gIGNvbnN0IGgyID0gYXBwbHlBY3RpdmF0aW9uKGgyeiwgcC5hY3RpdmF0aW9uKTtcbiAgY29uc3Qgb3ogPSBwLm93MSAqIGgxICsgcC5vdzIgKiBoMiArIHAub2I7XG4gIGNvbnN0IG91dCA9IHNpZ21vaWQob3ogKiAxLjgpO1xuICByZXR1cm4geyBoMXosIGgyeiwgaDEsIGgyLCBveiwgb3V0IH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwcmVkaWN0SGlkZGVuKHgxOiBudW1iZXIsIHgyOiBudW1iZXIsIHA6IEhpZGRlbkxheWVyUGFyYW1zKTogbnVtYmVyIHtcbiAgcmV0dXJuIGZvcndhcmRIaWRkZW4oeDEsIHgyLCBwKS5vdXQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZU5ldHdvcmsoXG4gIHBvaW50czogRGF0YVBvaW50W10sXG4gIG1vZGU6ICdzaW5nbGUnIHwgJ2hpZGRlbicsXG4gIHNpbmdsZTogU2luZ2xlTmV1cm9uUGFyYW1zLFxuICBoaWRkZW46IEhpZGRlbkxheWVyUGFyYW1zXG4pOiBFdmFsdWF0aW9uUmVzdWx0IHtcbiAgbGV0IGNvcnJlY3QgPSAwO1xuICBsZXQgbWluTWFyZ2luID0gMTtcbiAgbGV0IGxvc3MgPSAwO1xuICBjb25zdCBwcmVkaWN0aW9uczogbnVtYmVyW10gPSBbXTtcbiAgY29uc3QgaXNDb3JyZWN0OiBib29sZWFuW10gPSBbXTtcblxuICBmb3IgKGNvbnN0IHB0IG9mIHBvaW50cykge1xuICAgIGNvbnN0IHByb2IgPVxuICAgICAgbW9kZSA9PT0gJ3NpbmdsZSdcbiAgICAgICAgPyBwcmVkaWN0U2luZ2xlKHB0LngxLCBwdC54Miwgc2luZ2xlKVxuICAgICAgICA6IHByZWRpY3RIaWRkZW4ocHQueDEsIHB0LngyLCBoaWRkZW4pO1xuICAgIHByZWRpY3Rpb25zLnB1c2gocHJvYik7XG4gICAgY29uc3QgcHJlZENsYXNzID0gcHJvYiA+PSAwLjUgPyAxIDogMDtcbiAgICBjb25zdCBvayA9IHByZWRDbGFzcyA9PT0gcHQubGFiZWw7XG4gICAgaXNDb3JyZWN0LnB1c2gob2spO1xuICAgIGlmIChvaykgY29ycmVjdCsrO1xuXG4gICAgY29uc3QgY29uZmlkZW5jZSA9IHB0LmxhYmVsID09PSAxID8gcHJvYiA6IDEgLSBwcm9iO1xuICAgIGNvbnN0IG1hcmdpbiA9IE1hdGgubWF4KDAsIGNvbmZpZGVuY2UgLSAwLjUpICogMjtcbiAgICBpZiAobWFyZ2luIDwgbWluTWFyZ2luKSBtaW5NYXJnaW4gPSBtYXJnaW47XG5cbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5taW4oMSAtIDFlLTYsIE1hdGgubWF4KDFlLTYsIHByb2IpKTtcbiAgICBsb3NzICs9IC0ocHQubGFiZWwgKiBNYXRoLmxvZyhjbGFtcGVkKSArICgxIC0gcHQubGFiZWwpICogTWF0aC5sb2coMSAtIGNsYW1wZWQpKTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgY29ycmVjdCxcbiAgICB0b3RhbDogcG9pbnRzLmxlbmd0aCxcbiAgICBhY2N1cmFjeTogcG9pbnRzLmxlbmd0aCA+IDAgPyBjb3JyZWN0IC8gcG9pbnRzLmxlbmd0aCA6IDAsXG4gICAgcHJlZGljdGlvbnMsXG4gICAgaXNDb3JyZWN0LFxuICAgIG1pbk1hcmdpbjogY29ycmVjdCA9PT0gcG9pbnRzLmxlbmd0aCA/IG1pbk1hcmdpbiA6IDAsXG4gICAgbG9zczogcG9pbnRzLmxlbmd0aCA+IDAgPyBsb3NzIC8gcG9pbnRzLmxlbmd0aCA6IDAsXG4gIH07XG59XG5cbmZ1bmN0aW9uIGNsYW1wUGFyYW0odjogbnVtYmVyLCBtaW4gPSAtNCwgbWF4ID0gNCk6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLnJvdW5kKE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSkgKiAxMDApIC8gMTAwO1xufVxuXG4vKipcbiAqIFBlcmZvcm1zIHNldmVyYWwgc3RlcHMgb2YgcmVhbCBiYWNrcHJvcGFnYXRpb24gb24gdGhlIGhpZGRlbi1sYXllciBNTFBcbiAqIHNvIHN0dWRlbnRzIGNhbiBzZWUgc3VwZXJ2aXNlZCBsZWFybmluZyBudWRnZSB3ZWlnaHRzIHRvd2FyZCBzZXBhcmF0aW5nIFhPUi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGJhY2twcm9wTnVkZ2VIaWRkZW4oXG4gIHBvaW50czogRGF0YVBvaW50W10sXG4gIHBhcmFtczogSGlkZGVuTGF5ZXJQYXJhbXMsXG4gIHN0ZXBzID0gMjUsXG4gIGxyID0gMC4yNVxuKTogSGlkZGVuTGF5ZXJQYXJhbXMge1xuICBjb25zdCBuZXh0OiBIaWRkZW5MYXllclBhcmFtcyA9IHsgLi4ucGFyYW1zIH07XG4gIGNvbnN0IG4gPSBwb2ludHMubGVuZ3RoO1xuICBpZiAobiA9PT0gMCkgcmV0dXJuIG5leHQ7XG5cbiAgZm9yIChsZXQgcyA9IDA7IHMgPCBzdGVwczsgcysrKSB7XG4gICAgbGV0IGdPdzEgPSAwO1xuICAgIGxldCBnT3cyID0gMDtcbiAgICBsZXQgZ09iID0gMDtcbiAgICBsZXQgZ0gxdzEgPSAwO1xuICAgIGxldCBnSDF3MiA9IDA7XG4gICAgbGV0IGdIMWIgPSAwO1xuICAgIGxldCBnSDJ3MSA9IDA7XG4gICAgbGV0IGdIMncyID0gMDtcbiAgICBsZXQgZ0gyYiA9IDA7XG5cbiAgICBmb3IgKGNvbnN0IHB0IG9mIHBvaW50cykge1xuICAgICAgY29uc3QgZiA9IGZvcndhcmRIaWRkZW4ocHQueDEsIHB0LngyLCBuZXh0KTtcbiAgICAgIGNvbnN0IGRPeiA9IChmLm91dCAtIHB0LmxhYmVsKSAqIDEuODtcbiAgICAgIGdPdzEgKz0gZE96ICogZi5oMTtcbiAgICAgIGdPdzIgKz0gZE96ICogZi5oMjtcbiAgICAgIGdPYiArPSBkT3o7XG5cbiAgICAgIGNvbnN0IGRIMXogPSBkT3ogKiBuZXh0Lm93MSAqIGFjdGl2YXRpb25EZXJpdmF0aXZlKGYuaDF6LCBuZXh0LmFjdGl2YXRpb24pO1xuICAgICAgZ0gxdzEgKz0gZEgxeiAqIHB0LngxO1xuICAgICAgZ0gxdzIgKz0gZEgxeiAqIHB0LngyO1xuICAgICAgZ0gxYiArPSBkSDF6O1xuXG4gICAgICBjb25zdCBkSDJ6ID0gZE96ICogbmV4dC5vdzIgKiBhY3RpdmF0aW9uRGVyaXZhdGl2ZShmLmgyeiwgbmV4dC5hY3RpdmF0aW9uKTtcbiAgICAgIGdIMncxICs9IGRIMnogKiBwdC54MTtcbiAgICAgIGdIMncyICs9IGRIMnogKiBwdC54MjtcbiAgICAgIGdIMmIgKz0gZEgyejtcbiAgICB9XG5cbiAgICBuZXh0Lm93MSA9IGNsYW1wUGFyYW0obmV4dC5vdzEgLSAobHIgKiBnT3cxKSAvIG4sIC00LjUsIDQuNSk7XG4gICAgbmV4dC5vdzIgPSBjbGFtcFBhcmFtKG5leHQub3cyIC0gKGxyICogZ093MikgLyBuLCAtNC41LCA0LjUpO1xuICAgIG5leHQub2IgPSBjbGFtcFBhcmFtKG5leHQub2IgLSAobHIgKiBnT2IpIC8gbiwgLTUuNSwgNS41KTtcblxuICAgIG5leHQuaDF3MSA9IGNsYW1wUGFyYW0obmV4dC5oMXcxIC0gKGxyICogZ0gxdzEpIC8gbiwgLTQuNSwgNC41KTtcbiAgICBuZXh0LmgxdzIgPSBjbGFtcFBhcmFtKG5leHQuaDF3MiAtIChsciAqIGdIMXcyKSAvIG4sIC00LjUsIDQuNSk7XG4gICAgbmV4dC5oMWIgPSBjbGFtcFBhcmFtKG5leHQuaDFiIC0gKGxyICogZ0gxYikgLyBuLCAtNCwgNCk7XG5cbiAgICBuZXh0LmgydzEgPSBjbGFtcFBhcmFtKG5leHQuaDJ3MSAtIChsciAqIGdIMncxKSAvIG4sIC00LjUsIDQuNSk7XG4gICAgbmV4dC5oMncyID0gY2xhbXBQYXJhbShuZXh0LmgydzIgLSAobHIgKiBnSDJ3MikgLyBuLCAtNC41LCA0LjUpO1xuICAgIG5leHQuaDJiID0gY2xhbXBQYXJhbShuZXh0LmgyYiAtIChsciAqIGdIMmIpIC8gbiwgLTQsIDQpO1xuICB9XG5cbiAgcmV0dXJuIG5leHQ7XG59XG4iLCAiaW1wb3J0IHsgZm9yd2FyZEhpZGRlbiwgcHJlZGljdFNpbmdsZSB9IGZyb20gJy4vbWF0aCc7XG5pbXBvcnQgdHlwZSB7XG4gIERhdGFQb2ludCxcbiAgRGF0YVdhdmUsXG4gIEhpZGRlbkxheWVyUGFyYW1zLFxuICBTaW5nbGVOZXVyb25QYXJhbXMsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIE5ldHdvcmtSZW5kZXJTdGF0ZSB7XG4gIG1vZGU6ICdzaW5nbGUnIHwgJ2hpZGRlbic7XG4gIHNpbmdsZTogU2luZ2xlTmV1cm9uUGFyYW1zO1xuICBoaWRkZW46IEhpZGRlbkxheWVyUGFyYW1zO1xuICBob3ZlcmVkUG9pbnQ6IERhdGFQb2ludCB8IG51bGw7XG4gIGFjdGl2ZUhpZGRlbkZvY3VzOiAnaDEnIHwgJ2gyJyB8ICdvdXQnIHwgbnVsbDtcbiAgYWNjdXJhY3k6IG51bWJlcjtcbiAgeG9ySGludFZpc2libGU6IGJvb2xlYW47XG4gIGRhdGFXYXZlczogRGF0YVdhdmVbXTtcbiAgdGltZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgTm9kZVBvcyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBsYWJlbDogc3RyaW5nO1xuICBzdWJMYWJlbD86IHN0cmluZztcbiAgdmFsdWU/OiBzdHJpbmc7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHJhZGl1czogbnVtYmVyO1xuICBoaWdobGlnaHQ/OiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgTmV0d29ya1JlbmRlcmVyIHtcbiAgcmVuZGVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICAgaGVpZ2h0OiBudW1iZXIsXG4gICAgc3RhdGU6IE5ldHdvcmtSZW5kZXJTdGF0ZVxuICApOiB2b2lkIHtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gRGFyayB0cmFuc2x1Y2VudCBuZXVyYWwgcGFuZWwgYmFja2Ryb3BcbiAgICBjb25zdCBiZyA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCAwLCB3aWR0aCwgaGVpZ2h0KTtcbiAgICBiZy5hZGRDb2xvclN0b3AoMCwgJyMwYzEzMjQnKTtcbiAgICBiZy5hZGRDb2xvclN0b3AoMSwgJyMwOTBlMWMnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmc7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IGhlaWdodCA8IDExMDtcbiAgICBjb25zdCBwYWRYID0gTWF0aC5tYXgoMzAsIHdpZHRoICogMC4xMyk7XG4gICAgY29uc3QgcGFkWSA9IGNvbXBhY3QgPyBNYXRoLm1heCgxMiwgaGVpZ2h0ICogMC4xNCkgOiBNYXRoLm1heCgyNCwgaGVpZ2h0ICogMC4xOCk7XG4gICAgY29uc3Qgd2F2ZUJvb3N0ID0gc3RhdGUuZGF0YVdhdmVzLmxlbmd0aCA+IDAgPyAxIDogMDtcblxuICAgIC8vIExpdmUgaG92ZXJlZCBzaWduYWwgdmFsdWVzIGlmIGluc3BlY3RpbmcgYSBwb2ludFxuICAgIGNvbnN0IGhwID0gc3RhdGUuaG92ZXJlZFBvaW50O1xuICAgIGxldCBvdXRWYWw6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICAgIGxldCBoMVZhbDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGgyVmFsOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgICBpZiAoaHApIHtcbiAgICAgIGlmIChzdGF0ZS5tb2RlID09PSAnc2luZ2xlJykge1xuICAgICAgICBvdXRWYWwgPSBwcmVkaWN0U2luZ2xlKGhwLngxLCBocC54Miwgc3RhdGUuc2luZ2xlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGYgPSBmb3J3YXJkSGlkZGVuKGhwLngxLCBocC54Miwgc3RhdGUuaGlkZGVuKTtcbiAgICAgICAgaDFWYWwgPSBmLmgxO1xuICAgICAgICBoMlZhbCA9IGYuaDI7XG4gICAgICAgIG91dFZhbCA9IGYub3V0O1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHJCYXNlID0gY29tcGFjdFxuICAgICAgPyBNYXRoLm1heCg5LjUsIE1hdGgubWluKDEzLCBoZWlnaHQgKiAwLjEyNSkpXG4gICAgICA6IE1hdGgubWF4KDE1LCBNYXRoLm1pbigyMiwgTWF0aC5taW4od2lkdGgsIGhlaWdodCkgKiAwLjExKSk7XG5cbiAgICBpZiAoc3RhdGUubW9kZSA9PT0gJ3NpbmdsZScpIHtcbiAgICAgIGNvbnN0IHhJbiA9IHBhZFg7XG4gICAgICBjb25zdCB4T3V0ID0gd2lkdGggLSBwYWRYO1xuICAgICAgY29uc3QgdG9wWSA9IGNvbXBhY3QgPyByQmFzZSArIDUgOiBwYWRZICsgKGhlaWdodCAtIHBhZFkgKiAyKSAqIDAuMTtcbiAgICAgIGNvbnN0IGJvdFkgPSBjb21wYWN0ID8gaGVpZ2h0IC0gckJhc2UgLSA1IDogcGFkWSArIChoZWlnaHQgLSBwYWRZICogMikgKiAwLjkyO1xuICAgICAgY29uc3QgeTEgPSB0b3BZO1xuICAgICAgY29uc3QgeTIgPSAodG9wWSArIGJvdFkpICogMC41O1xuICAgICAgY29uc3QgeUJpYXMgPSBib3RZO1xuICAgICAgY29uc3QgeU91dCA9IGhlaWdodCAqIDAuNTtcblxuICAgICAgY29uc3QgblgxOiBOb2RlUG9zID0ge1xuICAgICAgICB4OiB4SW4sXG4gICAgICAgIHk6IHkxLFxuICAgICAgICBsYWJlbDogJ3hcdTIwODEnLFxuICAgICAgICB2YWx1ZTogaHAgPyBocC54MS50b0ZpeGVkKDEpIDogdW5kZWZpbmVkLFxuICAgICAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgICAgICByYWRpdXM6IHJCYXNlLFxuICAgICAgfTtcbiAgICAgIGNvbnN0IG5YMjogTm9kZVBvcyA9IHtcbiAgICAgICAgeDogeEluLFxuICAgICAgICB5OiB5MixcbiAgICAgICAgbGFiZWw6ICd4XHUyMDgyJyxcbiAgICAgICAgdmFsdWU6IGhwID8gaHAueDIudG9GaXhlZCgxKSA6IHVuZGVmaW5lZCxcbiAgICAgICAgY29sb3I6ICcjMzhiZGY4JyxcbiAgICAgICAgcmFkaXVzOiByQmFzZSxcbiAgICAgIH07XG4gICAgICBjb25zdCBuQmlhczogTm9kZVBvcyA9IHtcbiAgICAgICAgeDogeEluLFxuICAgICAgICB5OiB5QmlhcyxcbiAgICAgICAgbGFiZWw6ICcrMScsXG4gICAgICAgIHN1YkxhYmVsOiAnQmlhcycsXG4gICAgICAgIGNvbG9yOiAnI2E3OGJmYScsXG4gICAgICAgIHJhZGl1czogckJhc2UgKiAwLjgyLFxuICAgICAgfTtcbiAgICAgIGNvbnN0IG5PdXQ6IE5vZGVQb3MgPSB7XG4gICAgICAgIHg6IHhPdXQsXG4gICAgICAgIHk6IHlPdXQsXG4gICAgICAgIGxhYmVsOiAnXHUwMTc3JyxcbiAgICAgICAgc3ViTGFiZWw6ICdcdTAzQzMnLFxuICAgICAgICB2YWx1ZTogb3V0VmFsICE9PSBudWxsID8gYCR7TWF0aC5yb3VuZChvdXRWYWwgKiAxMDApfSVgIDogdW5kZWZpbmVkLFxuICAgICAgICBjb2xvcjogc3RhdGUuYWNjdXJhY3kgPj0gMSA/ICcjMjJkM2VlJyA6ICcjZjQ3MmI2JyxcbiAgICAgICAgcmFkaXVzOiByQmFzZSAqIDEuMTgsXG4gICAgICAgIGhpZ2hsaWdodDogd2F2ZUJvb3N0ID4gMCxcbiAgICAgIH07XG5cbiAgICAgIC8vIERyYXcgc3luYXBzZXNcbiAgICAgIHRoaXMuZHJhd1N5bmFwc2UoY3R4LCBuWDEsIG5PdXQsIHN0YXRlLnNpbmdsZS53MSwgJ3dcdTIwODEnLCBzdGF0ZS50aW1lLCB3YXZlQm9vc3QsIDAuMzgpO1xuICAgICAgdGhpcy5kcmF3U3luYXBzZShjdHgsIG5YMiwgbk91dCwgc3RhdGUuc2luZ2xlLncyLCAnd1x1MjA4MicsIHN0YXRlLnRpbWUgKyAwLjM1LCB3YXZlQm9vc3QsIDAuNDIpO1xuICAgICAgdGhpcy5kcmF3U3luYXBzZShjdHgsIG5CaWFzLCBuT3V0LCBzdGF0ZS5zaW5nbGUuYiwgJ2InLCBzdGF0ZS50aW1lICsgMC43LCB3YXZlQm9vc3QsIDAuNDgpO1xuXG4gICAgICAvLyBJZiBYT1IgaGludCBpcyBhY3RpdmUsIGRyYXcgYSBnbG93aW5nIGdvbGRlbiBzcGFyayBnaG9zdCBub2RlIGluIHRoZSBjZW50ZXIhXG4gICAgICBpZiAoc3RhdGUueG9ySGludFZpc2libGUpIHtcbiAgICAgICAgY29uc3QgbXggPSAoeEluICsgeE91dCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IG15ID0gaGVpZ2h0ICogMC40ODtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbihzdGF0ZS50aW1lICogNik7XG4gICAgICAgIGNvbnN0IHJIaW50ID0gckJhc2UgKiAoMS4yOCArIHB1bHNlICogMC4xMik7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjk0KSc7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhteCwgbXksIHJIaW50LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1MCwgMjA0LCAyMSwgJHsoMC42ICsgcHVsc2UgKiAwLjQpLnRvRml4ZWQoMil9KWA7XG4gICAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZhY2MxNSc7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyhteCwgbXksIHJIaW50LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmRlMDQ3JztcbiAgICAgICAgY3R4LmZvbnQgPSAnNzAwIDExLjVweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnXHUyNkExICtMYXllcicsIG14LCBteSk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZHJhd05vZGUoY3R4LCBuWDEsIHN0YXRlLnRpbWUpO1xuICAgICAgdGhpcy5kcmF3Tm9kZShjdHgsIG5YMiwgc3RhdGUudGltZSk7XG4gICAgICB0aGlzLmRyYXdOb2RlKGN0eCwgbkJpYXMsIHN0YXRlLnRpbWUpO1xuICAgICAgdGhpcy5kcmF3Tm9kZShjdHgsIG5PdXQsIHN0YXRlLnRpbWUpO1xuXG4gICAgICAvLyBMYXllciBjYXB0aW9uc1xuICAgICAgaWYgKCFjb21wYWN0KSB7XG4gICAgICAgIHRoaXMuZHJhd0xheWVyQ2FwdGlvbihjdHgsIHhJbiwgMTAsICdJTlBVVFMnKTtcbiAgICAgICAgdGhpcy5kcmF3TGF5ZXJDYXB0aW9uKGN0eCwgeE91dCwgMTAsICdQRVJDRVBUUk9OJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGggPSBzdGF0ZS5oaWRkZW47XG4gICAgICBjb25zdCB4SW4gPSBwYWRYICogMC44NTtcbiAgICAgIGNvbnN0IHhIaWQgPSB3aWR0aCAqIDAuNTtcbiAgICAgIGNvbnN0IHhPdXQgPSB3aWR0aCAtIHBhZFggKiAwLjg1O1xuXG4gICAgICBjb25zdCB5VG9wID0gcGFkWSArIChoZWlnaHQgLSBwYWRZICogMikgKiAwLjE2O1xuICAgICAgY29uc3QgeUJvdCA9IHBhZFkgKyAoaGVpZ2h0IC0gcGFkWSAqIDIpICogMC44MjtcbiAgICAgIGNvbnN0IHlNaWQgPSBoZWlnaHQgKiAwLjU7XG5cbiAgICAgIGNvbnN0IGFjdFN5bWJvbCA9XG4gICAgICAgIGguYWN0aXZhdGlvbiA9PT0gJ3NpZ21vaWQnID8gJ1x1MDNDMycgOiBoLmFjdGl2YXRpb24gPT09ICd0YW5oJyA/ICd0YW5oJyA6ICdSZUxVJztcblxuICAgICAgY29uc3QgblgxOiBOb2RlUG9zID0ge1xuICAgICAgICB4OiB4SW4sXG4gICAgICAgIHk6IHlUb3AsXG4gICAgICAgIGxhYmVsOiAneFx1MjA4MScsXG4gICAgICAgIHZhbHVlOiBocCA/IGhwLngxLnRvRml4ZWQoMSkgOiB1bmRlZmluZWQsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICAgIHJhZGl1czogckJhc2UgKiAwLjkyLFxuICAgICAgfTtcbiAgICAgIGNvbnN0IG5YMjogTm9kZVBvcyA9IHtcbiAgICAgICAgeDogeEluLFxuICAgICAgICB5OiB5Qm90LFxuICAgICAgICBsYWJlbDogJ3hcdTIwODInLFxuICAgICAgICB2YWx1ZTogaHAgPyBocC54Mi50b0ZpeGVkKDEpIDogdW5kZWZpbmVkLFxuICAgICAgICBjb2xvcjogJyMzOGJkZjgnLFxuICAgICAgICByYWRpdXM6IHJCYXNlICogMC45MixcbiAgICAgIH07XG4gICAgICBjb25zdCBuSDE6IE5vZGVQb3MgPSB7XG4gICAgICAgIHg6IHhIaWQsXG4gICAgICAgIHk6IHlUb3AsXG4gICAgICAgIGxhYmVsOiAnaFx1MjA4MScsXG4gICAgICAgIHN1YkxhYmVsOiBhY3RTeW1ib2wsXG4gICAgICAgIHZhbHVlOiBoMVZhbCAhPT0gbnVsbCA/IGgxVmFsLnRvRml4ZWQoMikgOiB1bmRlZmluZWQsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICAgIHJhZGl1czogckJhc2UgKiAxLjAyLFxuICAgICAgICBoaWdobGlnaHQ6IHN0YXRlLmFjdGl2ZUhpZGRlbkZvY3VzID09PSAnaDEnIHx8IHdhdmVCb29zdCA+IDAsXG4gICAgICB9O1xuICAgICAgY29uc3QgbkgyOiBOb2RlUG9zID0ge1xuICAgICAgICB4OiB4SGlkLFxuICAgICAgICB5OiB5Qm90LFxuICAgICAgICBsYWJlbDogJ2hcdTIwODInLFxuICAgICAgICBzdWJMYWJlbDogYWN0U3ltYm9sLFxuICAgICAgICB2YWx1ZTogaDJWYWwgIT09IG51bGwgPyBoMlZhbC50b0ZpeGVkKDIpIDogdW5kZWZpbmVkLFxuICAgICAgICBjb2xvcjogJyNjMDg0ZmMnLFxuICAgICAgICByYWRpdXM6IHJCYXNlICogMS4wMixcbiAgICAgICAgaGlnaGxpZ2h0OiBzdGF0ZS5hY3RpdmVIaWRkZW5Gb2N1cyA9PT0gJ2gyJyB8fCB3YXZlQm9vc3QgPiAwLFxuICAgICAgfTtcbiAgICAgIGNvbnN0IG5PdXQ6IE5vZGVQb3MgPSB7XG4gICAgICAgIHg6IHhPdXQsXG4gICAgICAgIHk6IHlNaWQsXG4gICAgICAgIGxhYmVsOiAnXHUwMTc3JyxcbiAgICAgICAgc3ViTGFiZWw6ICdcdTAzQzMnLFxuICAgICAgICB2YWx1ZTogb3V0VmFsICE9PSBudWxsID8gYCR7TWF0aC5yb3VuZChvdXRWYWwgKiAxMDApfSVgIDogdW5kZWZpbmVkLFxuICAgICAgICBjb2xvcjogc3RhdGUuYWNjdXJhY3kgPj0gMSA/ICcjMjJkM2VlJyA6ICcjZjQ3MmI2JyxcbiAgICAgICAgcmFkaXVzOiByQmFzZSAqIDEuMTIsXG4gICAgICAgIGhpZ2hsaWdodDogc3RhdGUuYWN0aXZlSGlkZGVuRm9jdXMgPT09ICdvdXQnIHx8IHdhdmVCb29zdCA+IDAsXG4gICAgICB9O1xuXG4gICAgICAvLyBJbnB1dCAtPiBIaWRkZW4gc3luYXBzZXNcbiAgICAgIHRoaXMuZHJhd1N5bmFwc2UoY3R4LCBuWDEsIG5IMSwgaC5oMXcxLCAnJywgc3RhdGUudGltZSwgd2F2ZUJvb3N0LCAwLjM1KTtcbiAgICAgIHRoaXMuZHJhd1N5bmFwc2UoY3R4LCBuWDIsIG5IMSwgaC5oMXcyLCAnJywgc3RhdGUudGltZSArIDAuMjUsIHdhdmVCb29zdCwgMC4zMik7XG4gICAgICB0aGlzLmRyYXdTeW5hcHNlKGN0eCwgblgxLCBuSDIsIGguaDJ3MSwgJycsIHN0YXRlLnRpbWUgKyAwLjUsIHdhdmVCb29zdCwgMC42OCk7XG4gICAgICB0aGlzLmRyYXdTeW5hcHNlKGN0eCwgblgyLCBuSDIsIGguaDJ3MiwgJycsIHN0YXRlLnRpbWUgKyAwLjc1LCB3YXZlQm9vc3QsIDAuNjUpO1xuXG4gICAgICAvLyBIaWRkZW4gLT4gT3V0cHV0IHN5bmFwc2VzXG4gICAgICB0aGlzLmRyYXdTeW5hcHNlKGN0eCwgbkgxLCBuT3V0LCBoLm93MSwgJ293XHUyMDgxJywgc3RhdGUudGltZSArIDAuMiwgd2F2ZUJvb3N0LCAwLjQ1KTtcbiAgICAgIHRoaXMuZHJhd1N5bmFwc2UoY3R4LCBuSDIsIG5PdXQsIGgub3cyLCAnb3dcdTIwODInLCBzdGF0ZS50aW1lICsgMC42LCB3YXZlQm9vc3QsIDAuNDUpO1xuXG4gICAgICB0aGlzLmRyYXdOb2RlKGN0eCwgblgxLCBzdGF0ZS50aW1lKTtcbiAgICAgIHRoaXMuZHJhd05vZGUoY3R4LCBuWDIsIHN0YXRlLnRpbWUpO1xuICAgICAgdGhpcy5kcmF3Tm9kZShjdHgsIG5IMSwgc3RhdGUudGltZSk7XG4gICAgICB0aGlzLmRyYXdOb2RlKGN0eCwgbkgyLCBzdGF0ZS50aW1lKTtcbiAgICAgIHRoaXMuZHJhd05vZGUoY3R4LCBuT3V0LCBzdGF0ZS50aW1lKTtcblxuICAgICAgdGhpcy5kcmF3TGF5ZXJDYXB0aW9uKGN0eCwgeEluLCAxMiwgJ0lOUFVUUycpO1xuICAgICAgdGhpcy5kcmF3TGF5ZXJDYXB0aW9uKGN0eCwgeEhpZCwgMTIsIGBISURERU4gKCR7YWN0U3ltYm9sfSlgKTtcbiAgICAgIHRoaXMuZHJhd0xheWVyQ2FwdGlvbihjdHgsIHhPdXQsIDEyLCAnT1VUUFVUJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGF5ZXJDYXB0aW9uKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdGV4dDogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuODUpJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dCh0ZXh0LCB4LCB5KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3luYXBzZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBhOiBOb2RlUG9zLFxuICAgIGI6IE5vZGVQb3MsXG4gICAgd2VpZ2h0OiBudW1iZXIsXG4gICAgdGFnOiBzdHJpbmcsXG4gICAgdGltZTogbnVtYmVyLFxuICAgIHdhdmVCb29zdDogbnVtYmVyLFxuICAgIGxhYmVsVDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGFic1cgPSBNYXRoLm1pbig0LCBNYXRoLmFicyh3ZWlnaHQpKTtcbiAgICBjb25zdCBpc1BvcyA9IHdlaWdodCA+PSAwO1xuICAgIGNvbnN0IHN0cm9rZUNvbG9yID0gaXNQb3MgPyAnIzIyZDNlZScgOiAnI2ZiNzE4NSc7XG4gICAgY29uc3QgdGhpY2tuZXNzID0gTWF0aC5tYXgoMS4yLCAxLjIgKyBhYnNXICogMS40NSk7XG4gICAgY29uc3QgYWxwaGEgPSBNYXRoLm1pbigxLCAwLjI4ICsgKGFic1cgLyA0KSAqIDAuNzIpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2VDb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICBjdHgubGluZVdpZHRoID0gdGhpY2tuZXNzICsgd2F2ZUJvb3N0ICogMS40O1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IHN0cm9rZUNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gNiArIGFic1cgKiAyLjUgKyB3YXZlQm9vc3QgKiA4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICBjdHgubGluZVRvKGIueCwgYi55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBbmltYXRlZCBzaWduYWwgcHVsc2UgdHJhdmVsaW5nIGFsb25nIGFjdGl2ZSBzeW5hcHNlXG4gICAgaWYgKGFic1cgPiAwLjE1KSB7XG4gICAgICBjb25zdCBzcGVlZCA9IDAuNDUgKyBhYnNXICogMC4xNDtcbiAgICAgIGNvbnN0IHQgPSAodGltZSAqIHNwZWVkKSAlIDE7XG4gICAgICBjb25zdCBweCA9IGEueCArIChiLnggLSBhLngpICogdDtcbiAgICAgIGNvbnN0IHB5ID0gYS55ICsgKGIueSAtIGEueSkgKiB0O1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC45NTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHB4LCBweSwgTWF0aC5tYXgoMi4yLCB0aGlja25lc3MgKiAwLjU1KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBXZWlnaHQgdGFnIHBpbGxcbiAgICBpZiAodGFnKSB7XG4gICAgICBjb25zdCBseCA9IGEueCArIChiLnggLSBhLngpICogbGFiZWxUO1xuICAgICAgY29uc3QgbHkgPSBhLnkgKyAoYi55IC0gYS55KSAqIGxhYmVsVCAtIDEwO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC45NTtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNSwgMjMsIDQyLCAwLjg4KSc7XG4gICAgICBjdHguZmlsbFJlY3QobHggLSAyNCwgbHkgLSA4LCA0OCwgMTYpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzUG9zID8gJyM2N2U4ZjknIDogJyNmZGE0YWYnO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoYCR7dGFnfToke3dlaWdodCA+PSAwID8gJysnIDogJyd9JHt3ZWlnaHQudG9GaXhlZCgxKX1gLCBseCwgbHkpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdOb2RlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBub2RlOiBOb2RlUG9zLCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IHB1bHNlID0gbm9kZS5oaWdobGlnaHQgPyAxICsgTWF0aC5zaW4odGltZSAqIDYpICogMC4wOCA6IDE7XG4gICAgY29uc3QgciA9IG5vZGUucmFkaXVzICogcHVsc2U7XG5cbiAgICAvLyBPdXRlciBnbG93XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gbm9kZS5jb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IG5vZGUuaGlnaGxpZ2h0ID8gMjAgOiAxMjtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwZjE3MmEnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKG5vZGUueCwgbm9kZS55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFJpbVxuICAgIGN0eC5zdHJva2VTdHlsZSA9IG5vZGUuY29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IG5vZGUuaGlnaGxpZ2h0ID8gMyA6IDIuMjtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBJbm5lciB0ZXh0XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZChyICogMC43Mil9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBpZiAobm9kZS52YWx1ZSkge1xuICAgICAgY3R4LmZpbGxUZXh0KG5vZGUubGFiZWwsIG5vZGUueCwgbm9kZS55IC0gciAqIDAuMjgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjYmFlNmZkJztcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke01hdGgucm91bmQociAqIDAuNSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHguZmlsbFRleHQobm9kZS52YWx1ZSwgbm9kZS54LCBub2RlLnkgKyByICogMC4zNCk7XG4gICAgfSBlbHNlIGlmIChub2RlLnN1YkxhYmVsKSB7XG4gICAgICBjdHguZmlsbFRleHQobm9kZS5sYWJlbCwgbm9kZS54LCBub2RlLnkgLSByICogMC4yKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBub2RlLmNvbG9yO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZChyICogMC40NCl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHguZmlsbFRleHQobm9kZS5zdWJMYWJlbCwgbm9kZS54LCBub2RlLnkgKyByICogMC4zOCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsVGV4dChub2RlLmxhYmVsLCBub2RlLngsIG5vZGUueSArIDEpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgcHJlZGljdEhpZGRlbiwgcHJlZGljdFNpbmdsZSB9IGZyb20gJy4vbWF0aCc7XG5pbXBvcnQgdHlwZSB7XG4gIERhdGFQb2ludCxcbiAgRGF0YVdhdmUsXG4gIEVycm9yUmlwcGxlLFxuICBFdmFsdWF0aW9uUmVzdWx0LFxuICBIaWRkZW5MYXllclBhcmFtcyxcbiAgTGV2ZWxEZWYsXG4gIFNpbmdsZU5ldXJvblBhcmFtcyxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IEdSSURfUkVTID0gNzY7XG5jb25zdCBET01BSU4gPSAxLjE1O1xuXG5leHBvcnQgaW50ZXJmYWNlIFNjYXR0ZXJSZW5kZXJTdGF0ZSB7XG4gIGxldmVsOiBMZXZlbERlZjtcbiAgbW9kZTogJ3NpbmdsZScgfCAnaGlkZGVuJztcbiAgc2luZ2xlOiBTaW5nbGVOZXVyb25QYXJhbXM7XG4gIGhpZGRlbjogSGlkZGVuTGF5ZXJQYXJhbXM7XG4gIGV2YWxSZXN1bHQ6IEV2YWx1YXRpb25SZXN1bHQ7XG4gIGhvdmVyZWRJbmRleDogbnVtYmVyIHwgbnVsbDtcbiAgYWN0aXZlSGlkZGVuRm9jdXM6ICdoMScgfCAnaDInIHwgJ291dCcgfCBudWxsO1xuICBlcnJvclJpcHBsZXM6IEVycm9yUmlwcGxlW107XG4gIGRhdGFXYXZlczogRGF0YVdhdmVbXTtcbiAgdGltZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgU2NhdHRlclJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBoZWF0bWFwQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBoZWF0bWFwQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgaW1nRGF0YTogSW1hZ2VEYXRhO1xuICBwcml2YXRlIGZpZWxkOiBGbG9hdDMyQXJyYXk7XG4gIHByaXZhdGUgbGFzdFBhcmFtS2V5ID0gJyc7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5oZWF0bWFwQ2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgdGhpcy5oZWF0bWFwQ2FudmFzLndpZHRoID0gR1JJRF9SRVM7XG4gICAgdGhpcy5oZWF0bWFwQ2FudmFzLmhlaWdodCA9IEdSSURfUkVTO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuaGVhdG1hcENhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0ZhaWxlZCB0byBjcmVhdGUgaGVhdG1hcCBjb250ZXh0Jyk7XG4gICAgdGhpcy5oZWF0bWFwQ3R4ID0gY3R4O1xuICAgIHRoaXMuaW1nRGF0YSA9IGN0eC5jcmVhdGVJbWFnZURhdGEoR1JJRF9SRVMsIEdSSURfUkVTKTtcbiAgICB0aGlzLmZpZWxkID0gbmV3IEZsb2F0MzJBcnJheShHUklEX1JFUyAqIEdSSURfUkVTKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0UGFyYW1LZXkoc3RhdGU6IFNjYXR0ZXJSZW5kZXJTdGF0ZSk6IHN0cmluZyB7XG4gICAgaWYgKHN0YXRlLm1vZGUgPT09ICdzaW5nbGUnKSB7XG4gICAgICBjb25zdCBzID0gc3RhdGUuc2luZ2xlO1xuICAgICAgcmV0dXJuIGBzOiR7cy53MS50b0ZpeGVkKDMpfSwke3MudzIudG9GaXhlZCgzKX0sJHtzLmIudG9GaXhlZCgzKX1gO1xuICAgIH1cbiAgICBjb25zdCBoID0gc3RhdGUuaGlkZGVuO1xuICAgIHJldHVybiBgaDoke2guaDF3MS50b0ZpeGVkKDMpfSwke2guaDF3Mi50b0ZpeGVkKDMpfSwke2guaDFiLnRvRml4ZWQoMyl9LCR7aC5oMncxLnRvRml4ZWQoMyl9LCR7aC5oMncyLnRvRml4ZWQoMyl9LCR7aC5oMmIudG9GaXhlZCgzKX0sJHtoLm93MS50b0ZpeGVkKDMpfSwke2gub3cyLnRvRml4ZWQoMyl9LCR7aC5vYi50b0ZpeGVkKDMpfSwke2guYWN0aXZhdGlvbn1gO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVGaWVsZChzdGF0ZTogU2NhdHRlclJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgY29uc3Qga2V5ID0gdGhpcy5nZXRQYXJhbUtleShzdGF0ZSk7XG4gICAgaWYgKGtleSA9PT0gdGhpcy5sYXN0UGFyYW1LZXkpIHJldHVybjtcbiAgICB0aGlzLmxhc3RQYXJhbUtleSA9IGtleTtcblxuICAgIGNvbnN0IGRhdGEgPSB0aGlzLmltZ0RhdGEuZGF0YTtcbiAgICBmb3IgKGxldCBneSA9IDA7IGd5IDwgR1JJRF9SRVM7IGd5KyspIHtcbiAgICAgIGNvbnN0IHgyID0gRE9NQUlOIC0gKGd5IC8gKEdSSURfUkVTIC0gMSkpICogKERPTUFJTiAqIDIpO1xuICAgICAgZm9yIChsZXQgZ3ggPSAwOyBneCA8IEdSSURfUkVTOyBneCsrKSB7XG4gICAgICAgIGNvbnN0IHgxID0gLURPTUFJTiArIChneCAvIChHUklEX1JFUyAtIDEpKSAqIChET01BSU4gKiAyKTtcbiAgICAgICAgY29uc3QgcCA9XG4gICAgICAgICAgc3RhdGUubW9kZSA9PT0gJ3NpbmdsZSdcbiAgICAgICAgICAgID8gcHJlZGljdFNpbmdsZSh4MSwgeDIsIHN0YXRlLnNpbmdsZSlcbiAgICAgICAgICAgIDogcHJlZGljdEhpZGRlbih4MSwgeDIsIHN0YXRlLmhpZGRlbik7XG4gICAgICAgIHRoaXMuZmllbGRbZ3kgKiBHUklEX1JFUyArIGd4XSA9IHA7XG5cbiAgICAgICAgLy8gU21vb3RoIHZpYnJhbnQgY3lhbiAoIzAwZTVmZikgdnMgd2FybSBjb3JhbC9tYWdlbnRhICgjZmY0NzdlKSBmaWVsZFxuICAgICAgICBjb25zdCBpZHggPSAoZ3kgKiBHUklEX1JFUyArIGd4KSAqIDQ7XG4gICAgICAgIGNvbnN0IGRpc3RGcm9tSGFsZiA9IE1hdGguYWJzKHAgLSAwLjUpICogMjsgLy8gMCBhdCBib3VuZGFyeSwgMSBkZWVwIGluIGNsYXNzXG4gICAgICAgIGNvbnN0IGludGVuc2l0eSA9IDAuMjUgKyAwLjU1ICogTWF0aC5wb3coZGlzdEZyb21IYWxmLCAwLjcyKTtcbiAgICAgICAgaWYgKHAgPj0gMC41KSB7XG4gICAgICAgICAgLy8gRGVlcCBjeWFuLXRlYWxcbiAgICAgICAgICBkYXRhW2lkeF0gPSBNYXRoLnJvdW5kKDYgKyAxNCAqIGludGVuc2l0eSk7XG4gICAgICAgICAgZGF0YVtpZHggKyAxXSA9IE1hdGgucm91bmQoNTIgKyAxMjUgKiBpbnRlbnNpdHkpO1xuICAgICAgICAgIGRhdGFbaWR4ICsgMl0gPSBNYXRoLnJvdW5kKDg2ICsgMTM1ICogaW50ZW5zaXR5KTtcbiAgICAgICAgICBkYXRhW2lkeCArIDNdID0gTWF0aC5yb3VuZCgxMzUgKyA3MCAqIGludGVuc2l0eSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gV2FybSBjb3JhbC1tYWdlbnRhXG4gICAgICAgICAgZGF0YVtpZHhdID0gTWF0aC5yb3VuZCg5MiArIDEzMCAqIGludGVuc2l0eSk7XG4gICAgICAgICAgZGF0YVtpZHggKyAxXSA9IE1hdGgucm91bmQoMjQgKyAzNCAqIGludGVuc2l0eSk7XG4gICAgICAgICAgZGF0YVtpZHggKyAyXSA9IE1hdGgucm91bmQoNTQgKyA1NiAqIGludGVuc2l0eSk7XG4gICAgICAgICAgZGF0YVtpZHggKyAzXSA9IE1hdGgucm91bmQoMTM1ICsgNzAgKiBpbnRlbnNpdHkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuaGVhdG1hcEN0eC5wdXRJbWFnZURhdGEodGhpcy5pbWdEYXRhLCAwLCAwKTtcbiAgfVxuXG4gIHdvcmxkVG9TY3JlZW4oXG4gICAgeDE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHBsb3RYOiBudW1iZXIsXG4gICAgcGxvdFk6IG51bWJlcixcbiAgICBwbG90U2l6ZTogbnVtYmVyXG4gICk6IHsgc3g6IG51bWJlcjsgc3k6IG51bWJlciB9IHtcbiAgICBjb25zdCBzeCA9IHBsb3RYICsgKCh4MSArIERPTUFJTikgLyAoRE9NQUlOICogMikpICogcGxvdFNpemU7XG4gICAgY29uc3Qgc3kgPSBwbG90WSArICgoRE9NQUlOIC0geDIpIC8gKERPTUFJTiAqIDIpKSAqIHBsb3RTaXplO1xuICAgIHJldHVybiB7IHN4LCBzeSB9O1xuICB9XG5cbiAgaGl0VGVzdFBvaW50KFxuICAgIGNhbnZhc1g6IG51bWJlcixcbiAgICBjYW52YXNZOiBudW1iZXIsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICBwb2ludHM6IERhdGFQb2ludFtdXG4gICk6IG51bWJlciB8IG51bGwge1xuICAgIGNvbnN0IHsgcGxvdFgsIHBsb3RZLCBwbG90U2l6ZSB9ID0gdGhpcy5nZXRQbG90UmVjdCh3aWR0aCwgaGVpZ2h0KTtcbiAgICBsZXQgYmVzdElkeDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gMjQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwb2ludHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHsgc3gsIHN5IH0gPSB0aGlzLndvcmxkVG9TY3JlZW4ocG9pbnRzW2ldLngxLCBwb2ludHNbaV0ueDIsIHBsb3RYLCBwbG90WSwgcGxvdFNpemUpO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QoY2FudmFzWCAtIHN4LCBjYW52YXNZIC0gc3kpO1xuICAgICAgaWYgKGQgPCBiZXN0RGlzdCkge1xuICAgICAgICBiZXN0RGlzdCA9IGQ7XG4gICAgICAgIGJlc3RJZHggPSBpO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdElkeDtcbiAgfVxuXG4gIGdldFBsb3RSZWN0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogeyBwbG90WDogbnVtYmVyOyBwbG90WTogbnVtYmVyOyBwbG90U2l6ZTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHBhZExlZnQgPSBNYXRoLm1heCgzNiwgTWF0aC5taW4oNDgsIHdpZHRoICogMC4wOSkpO1xuICAgIGNvbnN0IHBhZFJpZ2h0ID0gMTg7XG4gICAgY29uc3QgcGFkVG9wID0gMjA7XG4gICAgY29uc3QgcGFkQm90dG9tID0gTWF0aC5tYXgoMzQsIE1hdGgubWluKDQ0LCBoZWlnaHQgKiAwLjA5KSk7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoODAsIHdpZHRoIC0gcGFkTGVmdCAtIHBhZFJpZ2h0KTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCg4MCwgaGVpZ2h0IC0gcGFkVG9wIC0gcGFkQm90dG9tKTtcbiAgICBjb25zdCBwbG90U2l6ZSA9IE1hdGgubWluKGF2YWlsVywgYXZhaWxIKTtcbiAgICBjb25zdCBwbG90WCA9IHBhZExlZnQgKyAoYXZhaWxXIC0gcGxvdFNpemUpICogMC41O1xuICAgIGNvbnN0IHBsb3RZID0gcGFkVG9wICsgKGF2YWlsSCAtIHBsb3RTaXplKSAqIDAuNTtcbiAgICByZXR1cm4geyBwbG90WCwgcGxvdFksIHBsb3RTaXplIH07XG4gIH1cblxuICByZW5kZXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICBzdGF0ZTogU2NhdHRlclJlbmRlclN0YXRlXG4gICk6IHZvaWQge1xuICAgIHRoaXMudXBkYXRlRmllbGQoc3RhdGUpO1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIFN1YnRsZSBkYXJrIG5lYnVsYSBiYWNrZHJvcFxuICAgIGNvbnN0IGJnR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHdpZHRoICogMC41LFxuICAgICAgaGVpZ2h0ICogMC41LFxuICAgICAgMjAsXG4gICAgICB3aWR0aCAqIDAuNSxcbiAgICAgIGhlaWdodCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHdpZHRoLCBoZWlnaHQpICogMC43MlxuICAgICk7XG4gICAgYmdHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzBmMTcyYScpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwNzBiMTQnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3aWR0aCwgaGVpZ2h0KTtcblxuICAgIGNvbnN0IHsgcGxvdFgsIHBsb3RZLCBwbG90U2l6ZSB9ID0gdGhpcy5nZXRQbG90UmVjdCh3aWR0aCwgaGVpZ2h0KTtcblxuICAgIC8vIFJvdW5kZWQgY2xpcHBlZCBwbG90IHJlZ2lvblxuICAgIGN0eC5zYXZlKCk7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBwbG90WCwgcGxvdFksIHBsb3RTaXplLCBwbG90U2l6ZSwgMTIpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICAvLyBEcmF3IHNtb290aCBkZWNpc2lvbiBwcm9iYWJpbGl0eSBoZWF0bWFwXG4gICAgY3R4LmltYWdlU21vb3RoaW5nRW5hYmxlZCA9IHRydWU7XG4gICAgY3R4LmRyYXdJbWFnZSh0aGlzLmhlYXRtYXBDYW52YXMsIHBsb3RYLCBwbG90WSwgcGxvdFNpemUsIHBsb3RTaXplKTtcblxuICAgIC8vIERyYXcgc3VidGxlIGNvb3JkaW5hdGUgZ3JpZCBsaW5lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuMTEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCB0aWNrcyA9IFstMSwgLTAuNSwgMCwgMC41LCAxXTtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGlja3MpIHtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy53b3JsZFRvU2NyZWVuKHQsIC1ET01BSU4sIHBsb3RYLCBwbG90WSwgcGxvdFNpemUpO1xuICAgICAgY29uc3QgcDIgPSB0aGlzLndvcmxkVG9TY3JlZW4odCwgRE9NQUlOLCBwbG90WCwgcGxvdFksIHBsb3RTaXplKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8ocDEuc3gsIHAxLnN5KTtcbiAgICAgIGN0eC5saW5lVG8ocDIuc3gsIHAyLnN5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY29uc3QgcTEgPSB0aGlzLndvcmxkVG9TY3JlZW4oLURPTUFJTiwgdCwgcGxvdFgsIHBsb3RZLCBwbG90U2l6ZSk7XG4gICAgICBjb25zdCBxMiA9IHRoaXMud29ybGRUb1NjcmVlbihET01BSU4sIHQsIHBsb3RYLCBwbG90WSwgcGxvdFNpemUpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhxMS5zeCwgcTEuc3kpO1xuICAgICAgY3R4LmxpbmVUbyhxMi5zeCwgcTIuc3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIENlbnRlciBheGVzIHNsaWdodGx5IGJyaWdodGVyXG4gICAgY29uc3Qgb3JpZ2luID0gdGhpcy53b3JsZFRvU2NyZWVuKDAsIDAsIHBsb3RYLCBwbG90WSwgcGxvdFNpemUpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuMjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwbG90WCwgb3JpZ2luLnN5KTtcbiAgICBjdHgubGluZVRvKHBsb3RYICsgcGxvdFNpemUsIG9yaWdpbi5zeSk7XG4gICAgY3R4Lm1vdmVUbyhvcmlnaW4uc3gsIHBsb3RZKTtcbiAgICBjdHgubGluZVRvKG9yaWdpbi5zeCwgcGxvdFkgKyBwbG90U2l6ZSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gT3B0aW9uYWwgaGlkZGVuLW5ldXJvbiBzdWItYm91bmRhcnkgZGFzaGVkIGd1aWRlcyBpbiBMZXZlbCA0XG4gICAgaWYgKHN0YXRlLm1vZGUgPT09ICdoaWRkZW4nKSB7XG4gICAgICBjb25zdCBoID0gc3RhdGUuaGlkZGVuO1xuICAgICAgdGhpcy5kcmF3TGluZWFyR3VpZGUoXG4gICAgICAgIGN0eCxcbiAgICAgICAgaC5oMXcxLFxuICAgICAgICBoLmgxdzIsXG4gICAgICAgIGguaDFiLFxuICAgICAgICBwbG90WCxcbiAgICAgICAgcGxvdFksXG4gICAgICAgIHBsb3RTaXplLFxuICAgICAgICBzdGF0ZS5hY3RpdmVIaWRkZW5Gb2N1cyA9PT0gJ2gxJ1xuICAgICAgICAgID8gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjg1KSdcbiAgICAgICAgICA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4yOCknLFxuICAgICAgICBzdGF0ZS5hY3RpdmVIaWRkZW5Gb2N1cyA9PT0gJ2gxJyA/IDIuMiA6IDEuMixcbiAgICAgICAgJ2hcdTIwODEnXG4gICAgICApO1xuICAgICAgdGhpcy5kcmF3TGluZWFyR3VpZGUoXG4gICAgICAgIGN0eCxcbiAgICAgICAgaC5oMncxLFxuICAgICAgICBoLmgydzIsXG4gICAgICAgIGguaDJiLFxuICAgICAgICBwbG90WCxcbiAgICAgICAgcGxvdFksXG4gICAgICAgIHBsb3RTaXplLFxuICAgICAgICBzdGF0ZS5hY3RpdmVIaWRkZW5Gb2N1cyA9PT0gJ2gyJ1xuICAgICAgICAgID8gJ3JnYmEoMTkyLCAxMzIsIDI1MiwgMC44OCknXG4gICAgICAgICAgOiAncmdiYSgxOTIsIDEzMiwgMjUyLCAwLjI4KScsXG4gICAgICAgIHN0YXRlLmFjdGl2ZUhpZGRlbkZvY3VzID09PSAnaDInID8gMi4yIDogMS4yLFxuICAgICAgICAnaFx1MjA4MidcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gR2xvd2luZyBEZWNpc2lvbiBCb3VuZGFyeSBDb250b3VyIChwID0gMC41KSB2aWEgbWFyY2hpbmcgc3F1YXJlc1xuICAgIHRoaXMuZHJhd0NvbnRvdXIoY3R4LCBwbG90WCwgcGxvdFksIHBsb3RTaXplLCBzdGF0ZS50aW1lLCBzdGF0ZS5kYXRhV2F2ZXMpO1xuXG4gICAgLy8gU2luZ2xlLW5ldXJvbiBCYWxhbmNlIEZ1bGNydW0gaW5kaWNhdG9yIChzaG93cyBob3cgd2VpZ2h0cyB0aWx0ICYgYmlhcyBzaGlmdHMpXG4gICAgaWYgKHN0YXRlLm1vZGUgPT09ICdzaW5nbGUnKSB7XG4gICAgICB0aGlzLmRyYXdGdWxjcnVtSW5kaWNhdG9yKGN0eCwgc3RhdGUuc2luZ2xlLCBwbG90WCwgcGxvdFksIHBsb3RTaXplKTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgRGF0YSBXYXZlcyBzd2VlcGluZyBhY3Jvc3MgdGhlIHBsb3RcbiAgICBmb3IgKGNvbnN0IHdhdmUgb2Ygc3RhdGUuZGF0YVdhdmVzKSB7XG4gICAgICBjb25zdCBwcm9nID0gd2F2ZS5hZ2UgLyB3YXZlLm1heEFnZTtcbiAgICAgIGNvbnN0IHJhZGl1cyA9IHByb2cgKiBwbG90U2l6ZSAqIDEuMTU7XG4gICAgICBjb25zdCBhbHBoYSA9ICgxIC0gcHJvZykgKiAwLjcyO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDEwMywgMjMyLCAyNDksICR7YWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSA2ICogKDEgLSBwcm9nICogMC41KTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjMjJkM2VlJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHBsb3RYICsgcGxvdFNpemUgKiAwLjUsIHBsb3RZICsgcGxvdFNpemUgKiAwLjUsIHJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBFcnJvciBSaXBwbGVzIGZsYXNoaW5nIG91dHdhcmQgZnJvbSBtaXNjbGFzc2lmaWVkIHBvaW50c1xuICAgIGZvciAoY29uc3QgciBvZiBzdGF0ZS5lcnJvclJpcHBsZXMpIHtcbiAgICAgIGNvbnN0IHByb2cgPSByLmFnZSAvIHIubWF4QWdlO1xuICAgICAgY29uc3QgeyBzeCwgc3kgfSA9IHRoaXMud29ybGRUb1NjcmVlbihyLngxLCByLngyLCBwbG90WCwgcGxvdFksIHBsb3RTaXplKTtcbiAgICAgIGNvbnN0IHJhZGl1cyA9IDEwICsgcHJvZyAqIDQ2O1xuICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIHByb2cpICogMC45O1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMTkwLCA1OSwgJHthbHBoYS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMgKiAoMSAtIHByb2cgKiAwLjUpO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNmZjUyNTInO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3gsIHN5LCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBMYWJlbGVkIERhdGEgUG9pbnRzXG4gICAgY29uc3QgcHRzID0gc3RhdGUubGV2ZWwucG9pbnRzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwdCA9IHB0c1tpXTtcbiAgICAgIGNvbnN0IG9rID0gc3RhdGUuZXZhbFJlc3VsdC5pc0NvcnJlY3RbaV07XG4gICAgICBjb25zdCBob3ZlcmVkID0gc3RhdGUuaG92ZXJlZEluZGV4ID09PSBpO1xuICAgICAgY29uc3QgeyBzeCwgc3kgfSA9IHRoaXMud29ybGRUb1NjcmVlbihwdC54MSwgcHQueDIsIHBsb3RYLCBwbG90WSwgcGxvdFNpemUpO1xuICAgICAgdGhpcy5kcmF3RGF0YVBvaW50KGN0eCwgc3gsIHN5LCBwdC5sYWJlbCwgb2ssIGhvdmVyZWQsIHN0YXRlLnRpbWUpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDcmlzcCBnbG93aW5nIHBsb3QgYm9yZGVyXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHBsb3RYLCBwbG90WSwgcGxvdFNpemUsIHBsb3RTaXplLCAxMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID1cbiAgICAgIHN0YXRlLmV2YWxSZXN1bHQuYWNjdXJhY3kgPj0gMVxuICAgICAgICA/ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC44NSknXG4gICAgICAgIDogJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSBzdGF0ZS5ldmFsUmVzdWx0LmFjY3VyYWN5ID49IDEgPyAyIDogMS40O1xuICAgIGlmIChzdGF0ZS5ldmFsUmVzdWx0LmFjY3VyYWN5ID49IDEpIHtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjMjJkM2VlJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTQ7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQXhpcyBMYWJlbHNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgY3R4LmZvbnQgPSAnNjAwIDEycHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQoc3RhdGUubGV2ZWwueDFMYWJlbCwgcGxvdFggKyBwbG90U2l6ZSAqIDAuNSwgcGxvdFkgKyBwbG90U2l6ZSArIDEwKTtcblxuICAgIGN0eC50cmFuc2xhdGUocGxvdFggLSAyNCwgcGxvdFkgKyBwbG90U2l6ZSAqIDAuNSk7XG4gICAgY3R4LnJvdGF0ZSgtTWF0aC5QSSAvIDIpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHN0YXRlLmxldmVsLngyTGFiZWwsIDAsIDApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBIb3ZlciBUb29sdGlwIGluc2lkZSBjYW52YXMgaWYgaG92ZXJpbmcgYSBkYXRhIHBvaW50XG4gICAgaWYgKHN0YXRlLmhvdmVyZWRJbmRleCAhPT0gbnVsbCAmJiBwdHNbc3RhdGUuaG92ZXJlZEluZGV4XSkge1xuICAgICAgY29uc3QgcHQgPSBwdHNbc3RhdGUuaG92ZXJlZEluZGV4XTtcbiAgICAgIGNvbnN0IHByb2IgPSBzdGF0ZS5ldmFsUmVzdWx0LnByZWRpY3Rpb25zW3N0YXRlLmhvdmVyZWRJbmRleF07XG4gICAgICBjb25zdCBvayA9IHN0YXRlLmV2YWxSZXN1bHQuaXNDb3JyZWN0W3N0YXRlLmhvdmVyZWRJbmRleF07XG4gICAgICBjb25zdCB7IHN4LCBzeSB9ID0gdGhpcy53b3JsZFRvU2NyZWVuKHB0LngxLCBwdC54MiwgcGxvdFgsIHBsb3RZLCBwbG90U2l6ZSk7XG4gICAgICB0aGlzLmRyYXdQb2ludFRvb2x0aXAoY3R4LCBzeCwgc3ksIHB0LCBwcm9iLCBvaywgd2lkdGgsIGhlaWdodCwgc3RhdGUubGV2ZWwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xpbmVhckd1aWRlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHcxOiBudW1iZXIsXG4gICAgdzI6IG51bWJlcixcbiAgICBiOiBudW1iZXIsXG4gICAgcGxvdFg6IG51bWJlcixcbiAgICBwbG90WTogbnVtYmVyLFxuICAgIHBsb3RTaXplOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICBsaW5lV2lkdGg6IG51bWJlcixcbiAgICBsYWJlbDogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG1hZyA9IE1hdGguaHlwb3QodzEsIHcyKTtcbiAgICBpZiAobWFnIDwgMC4wNSkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHRzOiBBcnJheTx7IHgxOiBudW1iZXI7IHgyOiBudW1iZXIgfT4gPSBbXTtcbiAgICAvLyBJbnRlcnNlY3QgdzEqeDEgKyB3Mip4MiArIGIgPSAwIHdpdGggYm94IFstRE9NQUlOLCBET01BSU5dXG4gICAgaWYgKE1hdGguYWJzKHcyKSA+IDFlLTQpIHtcbiAgICAgIGZvciAoY29uc3QgeDEgb2YgWy1ET01BSU4sIERPTUFJTl0pIHtcbiAgICAgICAgY29uc3QgeDIgPSAtKHcxICogeDEgKyBiKSAvIHcyO1xuICAgICAgICBpZiAoeDIgPj0gLURPTUFJTiAtIDFlLTMgJiYgeDIgPD0gRE9NQUlOICsgMWUtMykgcHRzLnB1c2goeyB4MSwgeDIgfSk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChNYXRoLmFicyh3MSkgPiAxZS00KSB7XG4gICAgICBmb3IgKGNvbnN0IHgyIG9mIFstRE9NQUlOLCBET01BSU5dKSB7XG4gICAgICAgIGNvbnN0IHgxID0gLSh3MiAqIHgyICsgYikgLyB3MTtcbiAgICAgICAgaWYgKHgxID4gLURPTUFJTiArIDFlLTMgJiYgeDEgPCBET01BSU4gLSAxZS0zKSBwdHMucHVzaCh7IHgxLCB4MiB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHB0cy5sZW5ndGggPCAyKSByZXR1cm47XG5cbiAgICBjb25zdCBhID0gdGhpcy53b3JsZFRvU2NyZWVuKHB0c1swXS54MSwgcHRzWzBdLngyLCBwbG90WCwgcGxvdFksIHBsb3RTaXplKTtcbiAgICBjb25zdCBjID0gdGhpcy53b3JsZFRvU2NyZWVuKHB0c1sxXS54MSwgcHRzWzFdLngyLCBwbG90WCwgcGxvdFksIHBsb3RTaXplKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFs2LCA2XSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGxpbmVXaWR0aDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhhLnN4LCBhLnN5KTtcbiAgICBjdHgubGluZVRvKGMuc3gsIGMuc3kpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGNvbnN0IG14ID0gKGEuc3ggKyBjLnN4KSAqIDAuNTtcbiAgICBjb25zdCBteSA9IChhLnN5ICsgYy5zeSkgKiAwLjU7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICBjdHguZmlsbFN0eWxlID0gY29sb3I7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBteCArIDYsIG15IC0gNik7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Z1bGNydW1JbmRpY2F0b3IoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgczogU2luZ2xlTmV1cm9uUGFyYW1zLFxuICAgIHBsb3RYOiBudW1iZXIsXG4gICAgcGxvdFk6IG51bWJlcixcbiAgICBwbG90U2l6ZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG1hZ1NxID0gcy53MSAqIHMudzEgKyBzLncyICogcy53MjtcbiAgICBpZiAobWFnU3EgPCAwLjAyKSByZXR1cm47XG4gICAgLy8gQ2xvc2VzdCBwb2ludCBvbiB3MSp4MSArIHcyKngyICsgYiA9IDAgdG8gb3JpZ2luIGlzICgtYip3MS9tYWdTcSwgLWIqdzIvbWFnU3EpXG4gICAgY29uc3QgY3ggPSAoLXMuYiAqIHMudzEpIC8gbWFnU3E7XG4gICAgY29uc3QgY3kgPSAoLXMuYiAqIHMudzIpIC8gbWFnU3E7XG4gICAgaWYgKE1hdGguYWJzKGN4KSA+IERPTUFJTiB8fCBNYXRoLmFicyhjeSkgPiBET01BSU4pIHJldHVybjtcblxuICAgIGNvbnN0IG1hZyA9IE1hdGguc3FydChtYWdTcSk7XG4gICAgY29uc3QgbnggPSBzLncxIC8gbWFnO1xuICAgIGNvbnN0IG55ID0gcy53MiAvIG1hZztcblxuICAgIGNvbnN0IHAwID0gdGhpcy53b3JsZFRvU2NyZWVuKGN4LCBjeSwgcGxvdFgsIHBsb3RZLCBwbG90U2l6ZSk7XG4gICAgY29uc3QgcDEgPSB0aGlzLndvcmxkVG9TY3JlZW4oY3ggKyBueCAqIDAuMjQsIGN5ICsgbnkgKiAwLjI0LCBwbG90WCwgcGxvdFksIHBsb3RTaXplKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gRnVsY3J1bSBnbG93aW5nIHBpdm90IGRvdFxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZmFmYyc7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyMzOGJkZjgnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMocDAuc3gsIHAwLnN5LCA0LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gTm9ybWFsIGRpcmVjdGlvbiBhcnJvdyBwb2ludGluZyB0b3dhcmQgQ2xhc3MgMSAoQ3lhbilcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgxMDMsIDIzMiwgMjQ5LCAwLjg1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocDAuc3gsIHAwLnN5KTtcbiAgICBjdHgubGluZVRvKHAxLnN4LCBwMS5zeSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY29uc3QgYW5nID0gTWF0aC5hdGFuMihwMS5zeSAtIHAwLnN5LCBwMS5zeCAtIHAwLnN4KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM2N2U4ZjknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHAxLnN4LCBwMS5zeSk7XG4gICAgY3R4LmxpbmVUbyhwMS5zeCAtIE1hdGguY29zKGFuZyAtIDAuNSkgKiA3LCBwMS5zeSAtIE1hdGguc2luKGFuZyAtIDAuNSkgKiA3KTtcbiAgICBjdHgubGluZVRvKHAxLnN4IC0gTWF0aC5jb3MoYW5nICsgMC41KSAqIDcsIHAxLnN5IC0gTWF0aC5zaW4oYW5nICsgMC41KSAqIDcpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb250b3VyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHBsb3RYOiBudW1iZXIsXG4gICAgcGxvdFk6IG51bWJlcixcbiAgICBwbG90U2l6ZTogbnVtYmVyLFxuICAgIHRpbWU6IG51bWJlcixcbiAgICBkYXRhV2F2ZXM6IERhdGFXYXZlW11cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY2VsbFcgPSBwbG90U2l6ZSAvIChHUklEX1JFUyAtIDEpO1xuICAgIGNvbnN0IGNlbGxIID0gcGxvdFNpemUgLyAoR1JJRF9SRVMgLSAxKTtcbiAgICBjb25zdCBwdWxzZUJvb3N0ID0gZGF0YVdhdmVzLmxlbmd0aCA+IDAgPyAxIDogMDtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuXG4gICAgZm9yIChsZXQgZ3kgPSAwOyBneSA8IEdSSURfUkVTIC0gMTsgZ3krKykge1xuICAgICAgZm9yIChsZXQgZ3ggPSAwOyBneCA8IEdSSURfUkVTIC0gMTsgZ3grKykge1xuICAgICAgICBjb25zdCB2MCA9IHRoaXMuZmllbGRbZ3kgKiBHUklEX1JFUyArIGd4XSAtIDAuNTtcbiAgICAgICAgY29uc3QgdjEgPSB0aGlzLmZpZWxkW2d5ICogR1JJRF9SRVMgKyAoZ3ggKyAxKV0gLSAwLjU7XG4gICAgICAgIGNvbnN0IHYyID0gdGhpcy5maWVsZFsoZ3kgKyAxKSAqIEdSSURfUkVTICsgKGd4ICsgMSldIC0gMC41O1xuICAgICAgICBjb25zdCB2MyA9IHRoaXMuZmllbGRbKGd5ICsgMSkgKiBHUklEX1JFUyArIGd4XSAtIDAuNTtcblxuICAgICAgICBjb25zdCBwdHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW107XG4gICAgICAgIGNvbnN0IHgwID0gcGxvdFggKyBneCAqIGNlbGxXO1xuICAgICAgICBjb25zdCB5MCA9IHBsb3RZICsgZ3kgKiBjZWxsSDtcblxuICAgICAgICBpZiAoKHYwIDwgMCkgIT09ICh2MSA8IDApKSB7XG4gICAgICAgICAgY29uc3QgdCA9IHYwIC8gKHYwIC0gdjEpO1xuICAgICAgICAgIHB0cy5wdXNoKFt4MCArIHQgKiBjZWxsVywgeTBdKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoKHYxIDwgMCkgIT09ICh2MiA8IDApKSB7XG4gICAgICAgICAgY29uc3QgdCA9IHYxIC8gKHYxIC0gdjIpO1xuICAgICAgICAgIHB0cy5wdXNoKFt4MCArIGNlbGxXLCB5MCArIHQgKiBjZWxsSF0pO1xuICAgICAgICB9XG4gICAgICAgIGlmICgodjIgPCAwKSAhPT0gKHYzIDwgMCkpIHtcbiAgICAgICAgICBjb25zdCB0ID0gdjMgLyAodjMgLSB2Mik7XG4gICAgICAgICAgcHRzLnB1c2goW3gwICsgdCAqIGNlbGxXLCB5MCArIGNlbGxIXSk7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKCh2MyA8IDApICE9PSAodjAgPCAwKSkge1xuICAgICAgICAgIGNvbnN0IHQgPSB2MCAvICh2MCAtIHYzKTtcbiAgICAgICAgICBwdHMucHVzaChbeDAsIHkwICsgdCAqIGNlbGxIXSk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAocHRzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgICAgY3R4Lm1vdmVUbyhwdHNbMF1bMF0sIHB0c1swXVsxXSk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhwdHNbMV1bMF0sIHB0c1sxXVsxXSk7XG4gICAgICAgICAgaWYgKHB0cy5sZW5ndGggPT09IDQpIHtcbiAgICAgICAgICAgIGN0eC5tb3ZlVG8ocHRzWzJdWzBdLCBwdHNbMl1bMV0pO1xuICAgICAgICAgICAgY3R4LmxpbmVUbyhwdHNbM11bMF0sIHB0c1szXVsxXSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgbHVtaW5vdXMgaGFsb1xuICAgIGNvbnN0IGdsb3dQdWxzZSA9IDEwICsgTWF0aC5zaW4odGltZSAqIDMuNSkgKiAzICsgcHVsc2VCb29zdCAqIDEyO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHB1bHNlQm9vc3QgPyAncmdiYSgxNjUsIDI0MywgMjUyLCAwLjk1KScgOiAncmdiYSgyMjQsIDI0MiwgMjU0LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHB1bHNlQm9vc3QgPyA3IDogNTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyMzOGJkZjgnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gZ2xvd1B1bHNlO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIGJyaWdodCBjb3JlIGxpbmVcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZmZmZmYnO1xuICAgIGN0eC5saW5lV2lkdGggPSBwdWxzZUJvb3N0ID8gMy4yIDogMi4zO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGF0YVBvaW50KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHN4OiBudW1iZXIsXG4gICAgc3k6IG51bWJlcixcbiAgICBsYWJlbDogMCB8IDEsXG4gICAgaXNDb3JyZWN0OiBib29sZWFuLFxuICAgIGhvdmVyZWQ6IGJvb2xlYW4sXG4gICAgdGltZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY29uc3QgYmFzZVIgPSBob3ZlcmVkID8gMTEgOiA4LjU7XG5cbiAgICAvLyBNaXNjbGFzc2lmaWVkIHB1bHNpbmcgd2FybmluZyBoYWxvXG4gICAgaWYgKCFpc0NvcnJlY3QpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGltZSAqIDcuNSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNTUsIDE5MywgNywgJHsoMC40NSArIHB1bHNlICogMC41KS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3gsIHN5LCBiYXNlUiArIDUgKyBwdWxzZSAqIDMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICBpZiAobGFiZWwgPT09IDEpIHtcbiAgICAgIC8vIEdsb3dpbmcgQ3lhbiBDaXJjbGVcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjMDBlNWZmJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gaG92ZXJlZCA/IDE4IDogMTI7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwNmI2ZDQnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCwgc3ksIGJhc2VSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBJbm5lciBicmlnaHQgY29yZVxuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjY2ZmYWZlJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3ggLSAyLCBzeSAtIDIsIGJhc2VSICogMC4zOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaXNDb3JyZWN0ID8gJyNlY2ZlZmYnIDogJyNmYmJmMjQnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzQ29ycmVjdCA/IDIgOiAyLjU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHN4LCBzeSwgYmFzZVIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gV2FybSBDb3JhbC9NYWdlbnRhIERpYW1vbmRcbiAgICAgIGNvbnN0IHIgPSBiYXNlUiAqIDEuMTU7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZmNDc3ZSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IGhvdmVyZWQgPyAxOCA6IDEyO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjQzZjVlJztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oc3gsIHN5IC0gcik7XG4gICAgICBjdHgubGluZVRvKHN4ICsgciwgc3kpO1xuICAgICAgY3R4LmxpbmVUbyhzeCwgc3kgKyByKTtcbiAgICAgIGN0eC5saW5lVG8oc3ggLSByLCBzeSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmU0ZTYnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzeCAtIDEuNSwgc3kgLSAxLjUsIGJhc2VSICogMC4zLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc0NvcnJlY3QgPyAnI2ZmZjFmMicgOiAnI2ZiYmYyNCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNDb3JyZWN0ID8gMiA6IDIuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oc3gsIHN5IC0gcik7XG4gICAgICBjdHgubGluZVRvKHN4ICsgciwgc3kpO1xuICAgICAgY3R4LmxpbmVUbyhzeCwgc3kgKyByKTtcbiAgICAgIGN0eC5saW5lVG8oc3ggLSByLCBzeSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BvaW50VG9vbHRpcChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzeDogbnVtYmVyLFxuICAgIHN5OiBudW1iZXIsXG4gICAgcHQ6IERhdGFQb2ludCxcbiAgICBwcm9iOiBudW1iZXIsXG4gICAgb2s6IGJvb2xlYW4sXG4gICAgd2lkdGg6IG51bWJlcixcbiAgICBoZWlnaHQ6IG51bWJlcixcbiAgICBsZXZlbDogTGV2ZWxEZWZcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgYm94VyA9IDE0ODtcbiAgICBjb25zdCBib3hIID0gNTA7XG4gICAgbGV0IHR4ID0gc3ggKyAxNDtcbiAgICBsZXQgdHkgPSBzeSAtIGJveEggLSA4O1xuICAgIGlmICh0eCArIGJveFcgPiB3aWR0aCAtIDgpIHR4ID0gc3ggLSBib3hXIC0gMTQ7XG4gICAgaWYgKHR5IDwgOCkgdHkgPSBzeSArIDE0O1xuICAgIGlmICh0eSArIGJveEggPiBoZWlnaHQgLSA4KSB0eSA9IGhlaWdodCAtIGJveEggLSA4O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHR4LCB0eSwgYm94VywgYm94SCwgOCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuOTQpJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IG9rID8gJyMyMmQzZWUnIDogJyNmYmJmMjQnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhmYWZjJztcbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjb25zdCBjbHNOYW1lID0gcHQubGFiZWwgPT09IDEgPyBsZXZlbC5jbGFzczFMYWJlbCA6IGxldmVsLmNsYXNzMExhYmVsO1xuICAgIGN0eC5maWxsVGV4dChgJHtjbHNOYW1lfSAoJHtvayA/ICdPSycgOiAnTWlzcyd9KWAsIHR4ICsgOSwgdHkgKyA3KTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzk0YTNiOCc7XG4gICAgY3R4LmZvbnQgPSAnNDAwIDEwLjVweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICBgeFx1MjA4MToke3B0LngxLnRvRml4ZWQoMil9IHhcdTIwODI6JHtwdC54Mi50b0ZpeGVkKDIpfWAsXG4gICAgICB0eCArIDksXG4gICAgICB0eSArIDIyXG4gICAgKTtcbiAgICBjdHguZmlsbFN0eWxlID0gcHJvYiA+PSAwLjUgPyAnIzY3ZThmOScgOiAnI2ZkYTRhZic7XG4gICAgY3R4LmZpbGxUZXh0KGBPdXQ6ICR7KHByb2IgKiAxMDApLnRvRml4ZWQoMCl9JWAsIHR4ICsgOSwgdHkgKyAzNSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcgLSByLCB5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSwgeCArIHcsIHkgKyByKTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgciwgeSArIGgpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHkgKyBoLCB4LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHksIHggKyByLCB5KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU291bmRFbmdpbmUgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEdMT1NTQVJZLCBMRVZFTFMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgYmFja3Byb3BOdWRnZUhpZGRlbiwgZXZhbHVhdGVOZXR3b3JrIH0gZnJvbSAnLi9tYXRoJztcbmltcG9ydCB7IE5ldHdvcmtSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyTmV0d29yayc7XG5pbXBvcnQgeyBTY2F0dGVyUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlclNjYXR0ZXInO1xuaW1wb3J0IHR5cGUge1xuICBBY3RpdmF0aW9uVHlwZSxcbiAgRGF0YVdhdmUsXG4gIEVycm9yUmlwcGxlLFxuICBFdmFsdWF0aW9uUmVzdWx0LFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgSGlkZGVuTGF5ZXJQYXJhbXMsXG4gIExldmVsRGVmLFxuICBTYXZlZFByb2dyZXNzLFxuICBTaW5nbGVOZXVyb25QYXJhbXMsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVkUHJvZ3Jlc3MgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgY29tcGxldGVkTGV2ZWxzOiBbXSxcbiAgbWFzdGVyQmFkZ2VFYXJuZWQ6IGZhbHNlLFxuICBtdXRlZDogZmFsc2UsXG59O1xuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICduYnRfcHJvZ3Jlc3NfdjEnO1xuXG5pbnRlcmZhY2UgU2xpZGVyRGVmIHtcbiAga2V5OiBzdHJpbmc7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGhpbnQ6IHN0cmluZztcbiAgbWluOiBudW1iZXI7XG4gIG1heDogbnVtYmVyO1xuICBzdGVwOiBudW1iZXI7XG4gIHZhbHVlOiBudW1iZXI7XG4gIGhpZ2hsaWdodEtleT86ICd3MScgfCAndzInIHwgJ2InO1xuICBvbkNoYW5nZTogKHZhbDogbnVtYmVyKSA9PiB2b2lkO1xufVxuXG5jbGFzcyBOZXVyYWxCb3VuZGFyeVR1bmVyQXBwIHtcbiAgcHJpdmF0ZSBzY2F0dGVyQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBzY2F0dGVyQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgbmV0d29ya0NhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgbmV0d29ya0N0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHNjYXR0ZXJSZW5kZXJlciA9IG5ldyBTY2F0dGVyUmVuZGVyZXIoKTtcbiAgcHJpdmF0ZSBuZXR3b3JrUmVuZGVyZXIgPSBuZXcgTmV0d29ya1JlbmRlcmVyKCk7XG4gIHByaXZhdGUgc291bmQgPSBuZXcgU291bmRFbmdpbmUoZmFsc2UpO1xuXG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZk1zID0gMDtcblxuICBwcml2YXRlIGN1cnJlbnRMZXZlbElkeCA9IDA7XG4gIHByaXZhdGUgbW9kZTogJ3NpbmdsZScgfCAnaGlkZGVuJyA9ICdzaW5nbGUnO1xuICBwcml2YXRlIHNpbmdsZVBhcmFtczogU2luZ2xlTmV1cm9uUGFyYW1zID0geyAuLi5MRVZFTFNbMF0uaW5pdGlhbFNpbmdsZSB9O1xuICBwcml2YXRlIGhpZGRlblBhcmFtczogSGlkZGVuTGF5ZXJQYXJhbXMgPSB7XG4gICAgaDF3MTogMi42LFxuICAgIGgxdzI6IDIuNixcbiAgICBoMWI6IDEuNSxcbiAgICBoMncxOiAtMi4yLFxuICAgIGgydzI6IC0xLjAsXG4gICAgaDJiOiAwLjQsXG4gICAgb3cxOiAyLjgsXG4gICAgb3cyOiAyLjIsXG4gICAgb2I6IC0xLjgsXG4gICAgYWN0aXZhdGlvbjogJ3NpZ21vaWQnLFxuICB9O1xuXG4gIHByaXZhdGUgYWN0aXZlSGlkZGVuVGFiOiAnaDEnIHwgJ2gyJyB8ICdvdXQnID0gJ2gxJztcbiAgcHJpdmF0ZSBob3ZlcmVkUG9pbnRJZHg6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGV2YWxSZXN1bHQ6IEV2YWx1YXRpb25SZXN1bHQ7XG5cbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBjb21wbGV0ZWRMZXZlbHMgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgcHJpdmF0ZSBsZXZlbFNjb3JlZCA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICBwcml2YXRlIG1hc3RlckJhZGdlRWFybmVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBsZXZlbEVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcCA9IDA7XG4gIHByaXZhdGUgeG9yQWRqdXN0Q291bnQgPSAwO1xuICBwcml2YXRlIHhvckhpbnRWaXNpYmxlID0gZmFsc2U7XG4gIHByaXZhdGUgc2hvd25Db25jZXB0TGV2ZWxzID0gbmV3IFNldDxudW1iZXI+KCk7XG5cbiAgcHJpdmF0ZSBlcnJvclJpcHBsZXM6IEVycm9yUmlwcGxlW10gPSBbXTtcbiAgcHJpdmF0ZSBkYXRhV2F2ZXM6IERhdGFXYXZlW10gPSBbXTtcblxuICAvLyBET00gcmVmc1xuICBwcml2YXRlIGxldmVsUGlsbHNFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYWNjQ2hpcEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhY2NWYWx1ZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZVZhbHVlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxldmVsVGl0bGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGV2ZWxTdWJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVnZW5kQzFFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVnZW5kQzBFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29hY2hUZXh0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG5ldFRpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHhvckhpbnRCYW5uZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGlkZGVuVGFic1Jvd0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhY3RpdmF0aW9uU2VsZWN0RWw6IEhUTUxTZWxlY3RFbGVtZW50O1xuICBwcml2YXRlIHNsaWRlcnNDb250YWluZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVGVzdEVsOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5BaVN0ZXBFbDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV4dExldmVsRWw6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGVFbDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQmFkZ2VQcmV2aWV3RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRPdmVybGF5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5T3ZlcmxheUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2aWN0b3J5T3ZlcmxheUVsOiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnNjYXR0ZXJDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NhdHRlci1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLm5ldHdvcmtDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmV0d29yay1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCBzQ3R4ID0gdGhpcy5zY2F0dGVyQ2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgY29uc3QgbkN0eCA9IHRoaXMubmV0d29ya0NhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghc0N0eCB8fCAhbkN0eCkgdGhyb3cgbmV3IEVycm9yKCdDYW52YXMgMkQgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIHRoaXMuc2NhdHRlckN0eCA9IHNDdHg7XG4gICAgdGhpcy5uZXR3b3JrQ3R4ID0gbkN0eDtcblxuICAgIHRoaXMubGV2ZWxQaWxsc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xldmVsLXBpbGxzJykhO1xuICAgIHRoaXMuYWNjQ2hpcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FjYy1jaGlwJykhO1xuICAgIHRoaXMuYWNjVmFsdWVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhY2MtdmFsdWUnKSE7XG4gICAgdGhpcy5zY29yZVZhbHVlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NvcmUtdmFsdWUnKSE7XG4gICAgdGhpcy5sZXZlbFRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGV2ZWwtdGl0bGUnKSE7XG4gICAgdGhpcy5sZXZlbFN1YkVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xldmVsLXN1YicpITtcbiAgICB0aGlzLmxlZ2VuZEMxRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVnZW5kLWMxJykhO1xuICAgIHRoaXMubGVnZW5kQzBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWdlbmQtYzAnKSE7XG4gICAgdGhpcy5jb2FjaFRleHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb2FjaC10ZXh0JykhO1xuICAgIHRoaXMubmV0VGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCduZXQtdGl0bGUnKSE7XG4gICAgdGhpcy54b3JIaW50QmFubmVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgneG9yLWhpbnQtYmFubmVyJykhO1xuICAgIHRoaXMuaGlkZGVuVGFic1Jvd0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpZGRlbi10YWJzLXJvdycpITtcbiAgICB0aGlzLmFjdGl2YXRpb25TZWxlY3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhY3RpdmF0aW9uLXNlbGVjdCcpIGFzIEhUTUxTZWxlY3RFbGVtZW50O1xuICAgIHRoaXMuc2xpZGVyc0NvbnRhaW5lckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NsaWRlcnMtY29udGFpbmVyJykhO1xuICAgIHRoaXMuYnRuVGVzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10ZXN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5BaVN0ZXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYWktc3RlcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTmV4dExldmVsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtbGV2ZWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudGl0bGVPdmVybGF5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLnRpdGxlQmFkZ2VQcmV2aWV3RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmFkZ2UtcHJldmlldycpITtcbiAgICB0aGlzLmNvbmNlcHRPdmVybGF5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1vdmVybGF5JykhO1xuICAgIHRoaXMuZ2xvc3NhcnlPdmVybGF5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3Nhcnktb3ZlcmxheScpITtcbiAgICB0aGlzLnZpY3RvcnlPdmVybGF5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1vdmVybGF5JykhO1xuXG4gICAgdGhpcy5ldmFsUmVzdWx0ID0gZXZhbHVhdGVOZXR3b3JrKFxuICAgICAgTEVWRUxTWzBdLnBvaW50cyxcbiAgICAgIHRoaXMubW9kZSxcbiAgICAgIHRoaXMuc2luZ2xlUGFyYW1zLFxuICAgICAgdGhpcy5oaWRkZW5QYXJhbXNcbiAgICApO1xuXG4gICAgdGhpcy5idWlsZEdsb3NzYXJ5KCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0dhbWUoKTtcbiAgICB0aGlzLmxvYWRMZXZlbCgxLCBmYWxzZSk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLmJvb3RzdHJhcEFzeW5jKCk7XG5cbiAgICB0aGlzLmxhc3RSYWZNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgodHMpID0+IHRoaXMubG9vcCh0cykpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBib290c3RyYXBBc3luYygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChbdGhpcy5zb3VuZC5pbml0KCksIHRoaXMuaHlkcmF0ZVByb2dyZXNzKCldKTtcbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICBpZiAodGhpcy5tYXN0ZXJCYWRnZUVhcm5lZCkge1xuICAgICAgdGhpcy50aXRsZUJhZGdlUHJldmlld0VsLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgIH1cbiAgICB0aGlzLnJlbmRlckxldmVsUGlsbHMoKTtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gdGhpcy5idWlsZFNhdmVEYXRhKCksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgICAga2V5OiBTVE9SQUdFX0tFWSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVByb2dyZXNzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRQcm9ncmVzcz4oU1RPUkFHRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gcmF3LmhpZ2hTY29yZSA6IDA7XG4gICAgICAgIGlmIChBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRMZXZlbHMpKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBpZCBvZiByYXcuY29tcGxldGVkTGV2ZWxzKSB7XG4gICAgICAgICAgICBpZiAoTEVWRUxTLnNvbWUoKGwpID0+IGwuaWQgPT09IGlkKSkgdGhpcy5jb21wbGV0ZWRMZXZlbHMuYWRkKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5tYXN0ZXJCYWRnZUVhcm5lZCA9IEJvb2xlYW4ocmF3Lm1hc3RlckJhZGdlRWFybmVkKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGlnbm9yZSBzdG9yYWdlIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTYXZlRGF0YSgpOiBTYXZlZFByb2dyZXNzIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkTGV2ZWxzKSxcbiAgICAgIG1hc3RlckJhZGdlRWFybmVkOiB0aGlzLm1hc3RlckJhZGdlRWFybmVkLFxuICAgICAgbXV0ZWQ6IHRoaXMuc291bmQuaXNNdXRlZCgpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RQcm9ncmVzcygpOiB2b2lkIHtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHRoaXMuYnVpbGRTYXZlRGF0YSgpKS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRMZXZlbCgpOiBMZXZlbERlZiB7XG4gICAgcmV0dXJuIExFVkVMU1t0aGlzLmN1cnJlbnRMZXZlbElkeF07XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpdGVtIG9mIEdMT1NTQVJZKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaGVhZFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7aXRlbS50ZXJtfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LXN5bVwiPiR7aXRlbS5zeW1ib2x9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2l0ZW0uc2ltcGxlRGVmfTwvcD5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1yd1wiPjxzdHJvbmc+UmVhbC13b3JsZCBsaW5rOjwvc3Ryb25nPiAke2l0ZW0ucmVhbFdvcmxkfTwvcD5cbiAgICAgIGA7XG4gICAgICBsaXN0LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5oYW5kbGVSZXNpemUoKSk7XG5cbiAgICAvLyBGaXJzdCBnZXN0dXJlIHVubG9ja3MgYXVkaW8gY2xlYW5seVxuICAgIGNvbnN0IHVubG9ja09uY2UgPSAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB1bmxvY2tPbmNlLCB7IG9uY2U6IHRydWUgfSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2tPbmNlLCB7IG9uY2U6IHRydWUgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnRQbGF5aW5nKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlPdmVybGF5RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5LWNsb3NlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jb25jZXB0T3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnJlc2V0Q3VycmVudExldmVsUGFyYW1zKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGVFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5UZXN0RWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnJ1blRlc3ROZXR3b3JrKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkFpU3RlcEVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VW5sb2NrU3BhcmsoKTtcbiAgICAgIHRoaXMuaGlkZGVuUGFyYW1zID0gYmFja3Byb3BOdWRnZUhpZGRlbihcbiAgICAgICAgdGhpcy5nZXRDdXJyZW50TGV2ZWwoKS5wb2ludHMsXG4gICAgICAgIHRoaXMuaGlkZGVuUGFyYW1zLFxuICAgICAgICAyOCxcbiAgICAgICAgMC4zMlxuICAgICAgKTtcbiAgICAgIHRoaXMucmVidWlsZFNsaWRlcnMoKTtcbiAgICAgIHRoaXMucmVFdmFsdWF0ZSh0cnVlKTtcbiAgICAgIHRoaXMuY29hY2hUZXh0RWwuaW5uZXJIVE1MID1cbiAgICAgICAgJzxzdHJvbmc+QUkgQmFja3Byb3AgU3RlcCE8L3N0cm9uZz4gR3JhZGllbnQgZGVzY2VudCBudWRnZWQgeW91ciB3ZWlnaHRzIHRvIHJlZHVjZSBlcnJvci4gVHJ5IHR1bmluZyBvciB0YXAgYWdhaW4hJztcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTmV4dExldmVsRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgY29uc3QgbmV4dElkID0gTWF0aC5taW4oTEVWRUxTLmxlbmd0aCwgdGhpcy5nZXRDdXJyZW50TGV2ZWwoKS5pZCArIDEpO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwobmV4dElkLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYWRkLWhpZGRlbicpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudW5sb2NrSGlkZGVuTGF5ZXIoKTtcbiAgICB9KTtcblxuICAgIC8vIEhpZGRlbiBuZXVyb24gdGFic1xuICAgIHRoaXMuaGlkZGVuVGFic1Jvd0VsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudGFiLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICBjb25zdCB0YWIgPSBidG4uZGF0YXNldC50YWIgYXMgJ2gxJyB8ICdoMicgfCAnb3V0JztcbiAgICAgICAgdGhpcy5hY3RpdmVIaWRkZW5UYWIgPSB0YWI7XG4gICAgICAgIHRoaXMudXBkYXRlSGlkZGVuVGFic1VJKCk7XG4gICAgICAgIHRoaXMucmVidWlsZFNsaWRlcnMoKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hY3RpdmF0aW9uU2VsZWN0RWwuYWRkRXZlbnRMaXN0ZW5lcignY2hhbmdlJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuaGlkZGVuUGFyYW1zLmFjdGl2YXRpb24gPSB0aGlzLmFjdGl2YXRpb25TZWxlY3RFbC52YWx1ZSBhcyBBY3RpdmF0aW9uVHlwZTtcbiAgICAgIHRoaXMucmVFdmFsdWF0ZShmYWxzZSk7XG4gICAgfSk7XG5cbiAgICAvLyBWaWN0b3J5IG1vZGFsIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZpYy1leHBsb3JlJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudmljdG9yeU92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12aWMtcmVwbGF5JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMudmljdG9yeU92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgICAgdGhpcy5sZXZlbFNjb3JlZC5jbGVhcigpO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmxvYWRMZXZlbCgxLCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICAvLyBTY2F0dGVyIGNhbnZhcyBob3ZlciAvIHRhcCBpbnNwZWN0aW9uXG4gICAgY29uc3QgdXBkYXRlSG92ZXIgPSAoZXY6IFBvaW50ZXJFdmVudCkgPT4ge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuc2NhdHRlckNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHggPSBldi5jbGllbnRYIC0gcmVjdC5sZWZ0O1xuICAgICAgY29uc3QgeSA9IGV2LmNsaWVudFkgLSByZWN0LnRvcDtcbiAgICAgIHRoaXMuaG92ZXJlZFBvaW50SWR4ID0gdGhpcy5zY2F0dGVyUmVuZGVyZXIuaGl0VGVzdFBvaW50KFxuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICByZWN0LndpZHRoLFxuICAgICAgICByZWN0LmhlaWdodCxcbiAgICAgICAgdGhpcy5nZXRDdXJyZW50TGV2ZWwoKS5wb2ludHNcbiAgICAgICk7XG4gICAgfTtcbiAgICB0aGlzLnNjYXR0ZXJDYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB1cGRhdGVIb3Zlcik7XG4gICAgdGhpcy5zY2F0dGVyQ2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdXBkYXRlSG92ZXIpO1xuICAgIHRoaXMuc2NhdHRlckNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gICAgICB0aGlzLmhvdmVyZWRQb2ludElkeCA9IG51bGw7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydFBsYXlpbmcoKTtcbiAgICAgICAgfSBlbHNlIGlmICghdGhpcy5jb25jZXB0T3ZlcmxheUVsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jb25jZXB0T3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB9IGVsc2UgaWYgKCF0aGlzLmdsb3NzYXJ5T3ZlcmxheUVsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5nbG9zc2FyeU92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3InIHx8IGUua2V5ID09PSAnUicpIHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMucmVzZXRDdXJyZW50TGV2ZWxQYXJhbXMoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdnJyB8fCBlLmtleSA9PT0gJ0cnKSB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5nbG9zc2FyeU92ZXJsYXlFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFBsYXlpbmcoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgZG9jdW1lbnQuYm9keS5jbGFzc0xpc3QucmVtb3ZlKCdvbi10aXRsZScpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5sb2FkTGV2ZWwoMSwgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZUVsLnRleHRDb250ZW50ID0gdGhpcy5zb3VuZC5pc011dGVkKCkgPyAnXHVEODNEXHVERDA3IE9mZicgOiAnXHVEODNEXHVERDBBIE9uJztcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGV2ZWxQaWxscygpOiB2b2lkIHtcbiAgICB0aGlzLmxldmVsUGlsbHNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGx2bCBvZiBMRVZFTFMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnbGV2ZWwtcGlsbCc7XG4gICAgICBpZiAobHZsLmlkID09PSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpLmlkKSBidG4uY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICBpZiAodGhpcy5jb21wbGV0ZWRMZXZlbHMuaGFzKGx2bC5pZCkpIGJ0bi5jbGFzc0xpc3QuYWRkKCdkb25lJyk7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBsdmwuc2hvcnRUaXRsZTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHRoaXMuc3RhcnRQbGF5aW5nKCk7XG4gICAgICAgIHRoaXMubG9hZExldmVsKGx2bC5pZCwgdHJ1ZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubGV2ZWxQaWxsc0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChsZXZlbElkOiBudW1iZXIsIHNob3dDb25jZXB0UG9wdXA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSBMRVZFTFMuZmluZEluZGV4KChsKSA9PiBsLmlkID09PSBsZXZlbElkKTtcbiAgICBpZiAoaWR4ID09PSAtMSkgcmV0dXJuO1xuICAgIHRoaXMuY3VycmVudExldmVsSWR4ID0gaWR4O1xuICAgIGNvbnN0IGx2bCA9IExFVkVMU1tpZHhdO1xuICAgIHRoaXMubW9kZSA9IGx2bC5tb2RlO1xuICAgIHRoaXMuc2luZ2xlUGFyYW1zID0geyAuLi5sdmwuaW5pdGlhbFNpbmdsZSB9O1xuICAgIGlmIChsdmwuaW5pdGlhbEhpZGRlbikge1xuICAgICAgdGhpcy5oaWRkZW5QYXJhbXMgPSB7IC4uLmx2bC5pbml0aWFsSGlkZGVuIH07XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlSGlkZGVuVGFiID0gJ2gxJztcbiAgICB0aGlzLmxldmVsRWxhcHNlZCA9IDA7XG4gICAgdGhpcy54b3JBZGp1c3RDb3VudCA9IDA7XG4gICAgdGhpcy54b3JIaW50VmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuZXJyb3JSaXBwbGVzID0gW107XG4gICAgdGhpcy5kYXRhV2F2ZXMgPSBbXTtcbiAgICB0aGlzLmhvdmVyZWRQb2ludElkeCA9IG51bGw7XG5cbiAgICB0aGlzLmxldmVsVGl0bGVFbC50ZXh0Q29udGVudCA9IGx2bC50aXRsZTtcbiAgICB0aGlzLmxldmVsU3ViRWwudGV4dENvbnRlbnQgPSBsdmwuc3VidGl0bGU7XG4gICAgdGhpcy5sZWdlbmRDMUVsLnRleHRDb250ZW50ID0gbHZsLmNsYXNzMUxhYmVsO1xuICAgIHRoaXMubGVnZW5kQzBFbC50ZXh0Q29udGVudCA9IGx2bC5jbGFzczBMYWJlbDtcbiAgICB0aGlzLm5ldFRpdGxlRWwudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5tb2RlID09PSAnc2luZ2xlJyA/ICdMaXZlIFBlcmNlcHRyb24gR3JhcGgnIDogJzItTGF5ZXIgTmV1cmFsIE5ldHdvcmsnO1xuXG4gICAgdGhpcy54b3JIaW50QmFubmVyRWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuaGlkZGVuVGFic1Jvd0VsLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCB0aGlzLm1vZGUgPT09ICdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0bkFpU3RlcEVsLnN0eWxlLmRpc3BsYXkgPSB0aGlzLm1vZGUgPT09ICdoaWRkZW4nID8gJ2lubGluZS1mbGV4JyA6ICdub25lJztcbiAgICB0aGlzLmJ0bk5leHRMZXZlbEVsLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy5hY3RpdmF0aW9uU2VsZWN0RWwudmFsdWUgPSB0aGlzLmhpZGRlblBhcmFtcy5hY3RpdmF0aW9uO1xuXG4gICAgaWYgKGx2bC5pZCA9PT0gMSAmJiAhdGhpcy5jb21wbGV0ZWRMZXZlbHMuaGFzKDEpKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVIaWRkZW5UYWJzVUkoKTtcbiAgICB0aGlzLnJlbmRlckxldmVsUGlsbHMoKTtcbiAgICB0aGlzLnJlYnVpbGRTbGlkZXJzKCk7XG4gICAgdGhpcy5yZUV2YWx1YXRlKGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZUNvYWNoQmFyKCk7XG5cbiAgICBpZiAoXG4gICAgICBzaG93Q29uY2VwdFBvcHVwICYmXG4gICAgICBsdmwuY29uY2VwdFBvcHVwICYmXG4gICAgICAhdGhpcy5zaG93bkNvbmNlcHRMZXZlbHMuaGFzKGx2bC5pZCkgJiZcbiAgICAgIHRoaXMuc2NyZWVuID09PSAncGxheWluZydcbiAgICApIHtcbiAgICAgIHRoaXMuc2hvd25Db25jZXB0TGV2ZWxzLmFkZChsdmwuaWQpO1xuICAgICAgdGhpcy5zaG93Q29uY2VwdFBvcHVwKGx2bC5jb25jZXB0UG9wdXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRDdXJyZW50TGV2ZWxQYXJhbXMoKTogdm9pZCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICB0aGlzLnNpbmdsZVBhcmFtcyA9IHsgLi4ubHZsLmluaXRpYWxTaW5nbGUgfTtcbiAgICBpZiAobHZsLmluaXRpYWxIaWRkZW4pIHtcbiAgICAgIHRoaXMuaGlkZGVuUGFyYW1zID0geyAuLi5sdmwuaW5pdGlhbEhpZGRlbiB9O1xuICAgICAgdGhpcy5hY3RpdmF0aW9uU2VsZWN0RWwudmFsdWUgPSB0aGlzLmhpZGRlblBhcmFtcy5hY3RpdmF0aW9uO1xuICAgIH1cbiAgICB0aGlzLmVycm9yUmlwcGxlcyA9IFtdO1xuICAgIHRoaXMucmVidWlsZFNsaWRlcnMoKTtcbiAgICB0aGlzLnJlRXZhbHVhdGUoZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93Q29uY2VwdFBvcHVwKHBvcHVwOiBOb25OdWxsYWJsZTxMZXZlbERlZlsnY29uY2VwdFBvcHVwJ10+KTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGFnJykhLnRleHRDb250ZW50ID0gcG9wdXAudGVybTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1oZWFkbGluZScpIS50ZXh0Q29udGVudCA9IHBvcHVwLmhlYWRsaW5lO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSEudGV4dENvbnRlbnQgPSBwb3B1cC5ib2R5O1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpcCcpIS50ZXh0Q29udGVudCA9IGBcdUQ4M0RcdURDQTEgJHtwb3B1cC50aXB9YDtcbiAgICB0aGlzLmNvbmNlcHRPdmVybGF5RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUhpZGRlblRhYnNVSSgpOiB2b2lkIHtcbiAgICB0aGlzLmhpZGRlblRhYnNSb3dFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRhYi1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC50YWIgPT09IHRoaXMuYWN0aXZlSGlkZGVuVGFiKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QWN0aXZlU2xpZGVyRGVmcygpOiBTbGlkZXJEZWZbXSB7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ3NpbmdsZScpIHtcbiAgICAgIHJldHVybiBbXG4gICAgICAgIHtcbiAgICAgICAgICBrZXk6ICd3MScsXG4gICAgICAgICAgbGFiZWw6ICdXZWlnaHQgMSAod1x1MjA4MSknLFxuICAgICAgICAgIGhpbnQ6ICdUaWx0cyBob3Jpem9udGFsbHknLFxuICAgICAgICAgIG1pbjogLTMuNSxcbiAgICAgICAgICBtYXg6IDMuNSxcbiAgICAgICAgICBzdGVwOiAwLjA1LFxuICAgICAgICAgIHZhbHVlOiB0aGlzLnNpbmdsZVBhcmFtcy53MSxcbiAgICAgICAgICBoaWdobGlnaHRLZXk6ICd3MScsXG4gICAgICAgICAgb25DaGFuZ2U6ICh2KSA9PiB7XG4gICAgICAgICAgICB0aGlzLnNpbmdsZVBhcmFtcy53MSA9IHY7XG4gICAgICAgICAgICB0aGlzLm9uU2xpZGVyQWRqdXN0ZWQoJ3cxJywgKHYgKyAzLjUpIC8gNyk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGtleTogJ3cyJyxcbiAgICAgICAgICBsYWJlbDogJ1dlaWdodCAyICh3XHUyMDgyKScsXG4gICAgICAgICAgaGludDogJ1RpbHRzIHZlcnRpY2FsbHknLFxuICAgICAgICAgIG1pbjogLTMuNSxcbiAgICAgICAgICBtYXg6IDMuNSxcbiAgICAgICAgICBzdGVwOiAwLjA1LFxuICAgICAgICAgIHZhbHVlOiB0aGlzLnNpbmdsZVBhcmFtcy53MixcbiAgICAgICAgICBoaWdobGlnaHRLZXk6ICd3MicsXG4gICAgICAgICAgb25DaGFuZ2U6ICh2KSA9PiB7XG4gICAgICAgICAgICB0aGlzLnNpbmdsZVBhcmFtcy53MiA9IHY7XG4gICAgICAgICAgICB0aGlzLm9uU2xpZGVyQWRqdXN0ZWQoJ3cyJywgKHYgKyAzLjUpIC8gNyk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGtleTogJ2InLFxuICAgICAgICAgIGxhYmVsOiAnQmlhcyAoYiknLFxuICAgICAgICAgIGhpbnQ6ICdTbGlkZXMgYm91bmRhcnknLFxuICAgICAgICAgIG1pbjogLTIuNSxcbiAgICAgICAgICBtYXg6IDIuNSxcbiAgICAgICAgICBzdGVwOiAwLjA1LFxuICAgICAgICAgIHZhbHVlOiB0aGlzLnNpbmdsZVBhcmFtcy5iLFxuICAgICAgICAgIGhpZ2hsaWdodEtleTogJ2InLFxuICAgICAgICAgIG9uQ2hhbmdlOiAodikgPT4ge1xuICAgICAgICAgICAgdGhpcy5zaW5nbGVQYXJhbXMuYiA9IHY7XG4gICAgICAgICAgICB0aGlzLm9uU2xpZGVyQWRqdXN0ZWQoJ2InLCAodiArIDIuNSkgLyA1KTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXTtcbiAgICB9XG5cbiAgICBjb25zdCBoID0gdGhpcy5oaWRkZW5QYXJhbXM7XG4gICAgaWYgKHRoaXMuYWN0aXZlSGlkZGVuVGFiID09PSAnaDEnKSB7XG4gICAgICByZXR1cm4gW1xuICAgICAgICB7XG4gICAgICAgICAga2V5OiAnaDF3MScsXG4gICAgICAgICAgbGFiZWw6ICdoXHUyMDgxIFdlaWdodCB4XHUyMDgxJyxcbiAgICAgICAgICBoaW50OiAnVGlsdHMgZGFzaGVkIGN1dCBoXHUyMDgxJyxcbiAgICAgICAgICBtaW46IC00LjUsXG4gICAgICAgICAgbWF4OiA0LjUsXG4gICAgICAgICAgc3RlcDogMC4wNSxcbiAgICAgICAgICB2YWx1ZTogaC5oMXcxLFxuICAgICAgICAgIG9uQ2hhbmdlOiAodikgPT4ge1xuICAgICAgICAgICAgdGhpcy5oaWRkZW5QYXJhbXMuaDF3MSA9IHY7XG4gICAgICAgICAgICB0aGlzLm9uU2xpZGVyQWRqdXN0ZWQoJ2gxJywgKHYgKyA0LjUpIC8gOSk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGtleTogJ2gxdzInLFxuICAgICAgICAgIGxhYmVsOiAnaFx1MjA4MSBXZWlnaHQgeFx1MjA4MicsXG4gICAgICAgICAgaGludDogJ0FuZ2xlcyBkYXNoZWQgY3V0IGhcdTIwODEnLFxuICAgICAgICAgIG1pbjogLTQuNSxcbiAgICAgICAgICBtYXg6IDQuNSxcbiAgICAgICAgICBzdGVwOiAwLjA1LFxuICAgICAgICAgIHZhbHVlOiBoLmgxdzIsXG4gICAgICAgICAgb25DaGFuZ2U6ICh2KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhpZGRlblBhcmFtcy5oMXcyID0gdjtcbiAgICAgICAgICAgIHRoaXMub25TbGlkZXJBZGp1c3RlZCgnaDEnLCAodiArIDQuNSkgLyA5KTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAga2V5OiAnaDFiJyxcbiAgICAgICAgICBsYWJlbDogJ2hcdTIwODEgQmlhcycsXG4gICAgICAgICAgaGludDogJ1NoaWZ0cyBjdXQgaFx1MjA4MScsXG4gICAgICAgICAgbWluOiAtNCxcbiAgICAgICAgICBtYXg6IDQsXG4gICAgICAgICAgc3RlcDogMC4wNSxcbiAgICAgICAgICB2YWx1ZTogaC5oMWIsXG4gICAgICAgICAgb25DaGFuZ2U6ICh2KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhpZGRlblBhcmFtcy5oMWIgPSB2O1xuICAgICAgICAgICAgdGhpcy5vblNsaWRlckFkanVzdGVkKCdoMScsICh2ICsgNCkgLyA4KTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXTtcbiAgICB9XG4gICAgaWYgKHRoaXMuYWN0aXZlSGlkZGVuVGFiID09PSAnaDInKSB7XG4gICAgICByZXR1cm4gW1xuICAgICAgICB7XG4gICAgICAgICAga2V5OiAnaDJ3MScsXG4gICAgICAgICAgbGFiZWw6ICdoXHUyMDgyIFdlaWdodCB4XHUyMDgxJyxcbiAgICAgICAgICBoaW50OiAnVGlsdHMgZGFzaGVkIGN1dCBoXHUyMDgyJyxcbiAgICAgICAgICBtaW46IC00LjUsXG4gICAgICAgICAgbWF4OiA0LjUsXG4gICAgICAgICAgc3RlcDogMC4wNSxcbiAgICAgICAgICB2YWx1ZTogaC5oMncxLFxuICAgICAgICAgIG9uQ2hhbmdlOiAodikgPT4ge1xuICAgICAgICAgICAgdGhpcy5oaWRkZW5QYXJhbXMuaDJ3MSA9IHY7XG4gICAgICAgICAgICB0aGlzLm9uU2xpZGVyQWRqdXN0ZWQoJ2gyJywgKHYgKyA0LjUpIC8gOSk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGtleTogJ2gydzInLFxuICAgICAgICAgIGxhYmVsOiAnaFx1MjA4MiBXZWlnaHQgeFx1MjA4MicsXG4gICAgICAgICAgaGludDogJ0FuZ2xlcyBkYXNoZWQgY3V0IGhcdTIwODInLFxuICAgICAgICAgIG1pbjogLTQuNSxcbiAgICAgICAgICBtYXg6IDQuNSxcbiAgICAgICAgICBzdGVwOiAwLjA1LFxuICAgICAgICAgIHZhbHVlOiBoLmgydzIsXG4gICAgICAgICAgb25DaGFuZ2U6ICh2KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhpZGRlblBhcmFtcy5oMncyID0gdjtcbiAgICAgICAgICAgIHRoaXMub25TbGlkZXJBZGp1c3RlZCgnaDInLCAodiArIDQuNSkgLyA5KTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAga2V5OiAnaDJiJyxcbiAgICAgICAgICBsYWJlbDogJ2hcdTIwODIgQmlhcycsXG4gICAgICAgICAgaGludDogJ1NoaWZ0cyBjdXQgaFx1MjA4MicsXG4gICAgICAgICAgbWluOiAtNCxcbiAgICAgICAgICBtYXg6IDQsXG4gICAgICAgICAgc3RlcDogMC4wNSxcbiAgICAgICAgICB2YWx1ZTogaC5oMmIsXG4gICAgICAgICAgb25DaGFuZ2U6ICh2KSA9PiB7XG4gICAgICAgICAgICB0aGlzLmhpZGRlblBhcmFtcy5oMmIgPSB2O1xuICAgICAgICAgICAgdGhpcy5vblNsaWRlckFkanVzdGVkKCdoMicsICh2ICsgNCkgLyA4KTtcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXTtcbiAgICB9XG4gICAgcmV0dXJuIFtcbiAgICAgIHtcbiAgICAgICAga2V5OiAnb3cxJyxcbiAgICAgICAgbGFiZWw6ICdPdXRwdXQgV2VpZ2h0IChoXHUyMDgxIFx1MjE5MiBcdTAxNzcpJyxcbiAgICAgICAgaGludDogJ01peGVzIGN1dCBoXHUyMDgxJyxcbiAgICAgICAgbWluOiAtNC41LFxuICAgICAgICBtYXg6IDQuNSxcbiAgICAgICAgc3RlcDogMC4wNSxcbiAgICAgICAgdmFsdWU6IGgub3cxLFxuICAgICAgICBvbkNoYW5nZTogKHYpID0+IHtcbiAgICAgICAgICB0aGlzLmhpZGRlblBhcmFtcy5vdzEgPSB2O1xuICAgICAgICAgIHRoaXMub25TbGlkZXJBZGp1c3RlZCgnb3V0JywgKHYgKyA0LjUpIC8gOSk7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBrZXk6ICdvdzInLFxuICAgICAgICBsYWJlbDogJ091dHB1dCBXZWlnaHQgKGhcdTIwODIgXHUyMTkyIFx1MDE3NyknLFxuICAgICAgICBoaW50OiAnTWl4ZXMgY3V0IGhcdTIwODInLFxuICAgICAgICBtaW46IC00LjUsXG4gICAgICAgIG1heDogNC41LFxuICAgICAgICBzdGVwOiAwLjA1LFxuICAgICAgICB2YWx1ZTogaC5vdzIsXG4gICAgICAgIG9uQ2hhbmdlOiAodikgPT4ge1xuICAgICAgICAgIHRoaXMuaGlkZGVuUGFyYW1zLm93MiA9IHY7XG4gICAgICAgICAgdGhpcy5vblNsaWRlckFkanVzdGVkKCdvdXQnLCAodiArIDQuNSkgLyA5KTtcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGtleTogJ29iJyxcbiAgICAgICAgbGFiZWw6ICdPdXRwdXQgQmlhcyAoYl9vdXQpJyxcbiAgICAgICAgaGludDogJ0ZpbmFsIHRocmVzaG9sZCcsXG4gICAgICAgIG1pbjogLTUuNSxcbiAgICAgICAgbWF4OiA1LjUsXG4gICAgICAgIHN0ZXA6IDAuMDUsXG4gICAgICAgIHZhbHVlOiBoLm9iLFxuICAgICAgICBvbkNoYW5nZTogKHYpID0+IHtcbiAgICAgICAgICB0aGlzLmhpZGRlblBhcmFtcy5vYiA9IHY7XG4gICAgICAgICAgdGhpcy5vblNsaWRlckFkanVzdGVkKCdvdXQnLCAodiArIDUuNSkgLyAxMSk7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF07XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRTbGlkZXJzKCk6IHZvaWQge1xuICAgIGNvbnN0IGRlZnMgPSB0aGlzLmdldEFjdGl2ZVNsaWRlckRlZnMoKTtcbiAgICB0aGlzLnNsaWRlcnNDb250YWluZXJFbC5pbm5lckhUTUwgPSAnJztcblxuICAgIGNvbnN0IGFjdGl2ZVR1dEhpZ2hsaWdodCA9XG4gICAgICB0aGlzLmdldEN1cnJlbnRMZXZlbCgpLmlkID09PSAxICYmICF0aGlzLmNvbXBsZXRlZExldmVscy5oYXMoMSlcbiAgICAgICAgPyBUVVRPUklBTF9TVEVQU1t0aGlzLnR1dG9yaWFsU3RlcF0/LmhpZ2hsaWdodENvbnRyb2xcbiAgICAgICAgOiB1bmRlZmluZWQ7XG5cbiAgICBmb3IgKGNvbnN0IGRlZiBvZiBkZWZzKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdzbGlkZXItY2FyZCc7XG4gICAgICBjYXJkLmRhdGFzZXQuc2xpZGVyS2V5ID0gZGVmLmtleTtcbiAgICAgIGlmIChhY3RpdmVUdXRIaWdobGlnaHQgJiYgZGVmLmhpZ2hsaWdodEtleSA9PT0gYWN0aXZlVHV0SGlnaGxpZ2h0KSB7XG4gICAgICAgIGNhcmQuY2xhc3NMaXN0LmFkZCgnaGlnaGxpZ2h0Jyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHRvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdG9wLmNsYXNzTmFtZSA9ICdzbGlkZXItdG9wJztcblxuICAgICAgY29uc3QgbGVmdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgbGVmdC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJzbGlkZXItbGFiZWxcIj4ke2RlZi5sYWJlbH08L3NwYW4+PHNwYW4gY2xhc3M9XCJzbGlkZXItaGludFwiPiR7ZGVmLmhpbnR9PC9zcGFuPmA7XG5cbiAgICAgIGNvbnN0IHZhbFNwYW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB2YWxTcGFuLmNsYXNzTmFtZSA9IGBzbGlkZXItdmFsICR7ZGVmLnZhbHVlID49IDAgPyAncG9zJyA6ICduZWcnfWA7XG4gICAgICB2YWxTcGFuLnRleHRDb250ZW50ID0gYCR7ZGVmLnZhbHVlID49IDAgPyAnKycgOiAnJ30ke2RlZi52YWx1ZS50b0ZpeGVkKDIpfWA7XG5cbiAgICAgIHRvcC5hcHBlbmRDaGlsZChsZWZ0KTtcbiAgICAgIHRvcC5hcHBlbmRDaGlsZCh2YWxTcGFuKTtcblxuICAgICAgY29uc3QgaW5wdXQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdpbnB1dCcpO1xuICAgICAgaW5wdXQudHlwZSA9ICdyYW5nZSc7XG4gICAgICBpbnB1dC5taW4gPSBTdHJpbmcoZGVmLm1pbik7XG4gICAgICBpbnB1dC5tYXggPSBTdHJpbmcoZGVmLm1heCk7XG4gICAgICBpbnB1dC5zdGVwID0gU3RyaW5nKGRlZi5zdGVwKTtcbiAgICAgIGlucHV0LnZhbHVlID0gU3RyaW5nKGRlZi52YWx1ZSk7XG4gICAgICBpbnB1dC5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBkZWYubGFiZWwpO1xuXG4gICAgICBpbnB1dC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgICAgY29uc3QgbnVtID0gcGFyc2VGbG9hdChpbnB1dC52YWx1ZSk7XG4gICAgICAgIHZhbFNwYW4udGV4dENvbnRlbnQgPSBgJHtudW0gPj0gMCA/ICcrJyA6ICcnfSR7bnVtLnRvRml4ZWQoMil9YDtcbiAgICAgICAgdmFsU3Bhbi5jbGFzc05hbWUgPSBgc2xpZGVyLXZhbCAke251bSA+PSAwID8gJ3BvcycgOiAnbmVnJ31gO1xuICAgICAgICBkZWYub25DaGFuZ2UobnVtKTtcbiAgICAgIH0pO1xuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKHRvcCk7XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGlucHV0KTtcbiAgICAgIHRoaXMuc2xpZGVyc0NvbnRhaW5lckVsLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cblxuICAgIHRoaXMuYnRuVGVzdEVsLmNsYXNzTGlzdC50b2dnbGUoJ3B1bHNlLWhpZ2hsaWdodCcsIGFjdGl2ZVR1dEhpZ2hsaWdodCA9PT0gJ3Rlc3QnKTtcbiAgfVxuXG4gIHByaXZhdGUgb25TbGlkZXJBZGp1c3RlZCh3aGljaDogc3RyaW5nLCBub3JtOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5U2xpZGVyVGljayhub3JtKTtcbiAgICB0aGlzLnJlRXZhbHVhdGUoZmFsc2UpO1xuXG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICAvLyBBZHZhbmNlIExldmVsIDEgaW50ZXJhY3RpdmUgdHV0b3JpYWwgc21vb3RobHlcbiAgICBpZiAobHZsLmlkID09PSAxICYmICF0aGlzLmNvbXBsZXRlZExldmVscy5oYXMoMSkpIHtcbiAgICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiB3aGljaCA9PT0gJ3cxJykge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxIaWdobGlnaHRzKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIHdoaWNoID09PSAndzInKSB7XG4gICAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbEhpZ2hsaWdodHMoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDIgJiYgd2hpY2ggPT09ICdiJykge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICAgIHRoaXMudXBkYXRlVHV0b3JpYWxIaWdobGlnaHRzKCk7XG4gICAgICB9XG4gICAgICB0aGlzLnVwZGF0ZUNvYWNoQmFyKCk7XG4gICAgfVxuXG4gICAgLy8gVHJhY2sgWE9SIHN0cnVnZ2xlIG9uIExldmVsIDMgdG8gc3VyZmFjZSB0aGUgTm9kZSBTcGFyayBIaW50IVxuICAgIGlmIChsdmwuaWQgPT09IDMgJiYgdGhpcy5tb2RlID09PSAnc2luZ2xlJykge1xuICAgICAgdGhpcy54b3JBZGp1c3RDb3VudCsrO1xuICAgICAgaWYgKHRoaXMueG9yQWRqdXN0Q291bnQgPj0gMTggJiYgIXRoaXMueG9ySGludFZpc2libGUpIHtcbiAgICAgICAgdGhpcy5yZXZlYWxYb3JIaW50KCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUdXRvcmlhbEhpZ2hsaWdodHMoKTogdm9pZCB7XG4gICAgY29uc3QgaGlnaGxpZ2h0ID0gVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBdPy5oaWdobGlnaHRDb250cm9sO1xuICAgIHRoaXMuc2xpZGVyc0NvbnRhaW5lckVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuc2xpZGVyLWNhcmQnKS5mb3JFYWNoKChjKSA9PiB7XG4gICAgICBjLmNsYXNzTGlzdC50b2dnbGUoJ2hpZ2hsaWdodCcsIEJvb2xlYW4oaGlnaGxpZ2h0ICYmIGMuZGF0YXNldC5zbGlkZXJLZXkgPT09IGhpZ2hsaWdodCkpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuVGVzdEVsLmNsYXNzTGlzdC50b2dnbGUoJ3B1bHNlLWhpZ2hsaWdodCcsIGhpZ2hsaWdodCA9PT0gJ3Rlc3QnKTtcbiAgfVxuXG4gIHByaXZhdGUgcmV2ZWFsWG9ySGludCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy54b3JIaW50VmlzaWJsZSkgcmV0dXJuO1xuICAgIHRoaXMueG9ySGludFZpc2libGUgPSB0cnVlO1xuICAgIHRoaXMueG9ySGludEJhbm5lckVsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICB0aGlzLnNvdW5kLnBsYXlVbmxvY2tTcGFyaygpO1xuICAgIHRoaXMudXBkYXRlQ29hY2hCYXIoKTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tIaWRkZW5MYXllcigpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnBsYXlVbmxvY2tTcGFyaygpO1xuICAgIHRoaXMuY29tcGxldGVkTGV2ZWxzLmFkZCgzKTtcbiAgICBpZiAoIXRoaXMubGV2ZWxTY29yZWQuaGFzKDMpKSB7XG4gICAgICB0aGlzLmxldmVsU2NvcmVkLmFkZCgzKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTUwO1xuICAgICAgdGhpcy5zY29yZVZhbHVlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH1cbiAgICB0aGlzLmxvYWRMZXZlbCg0LCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVFdmFsdWF0ZShzcGF3bkZlZWRiYWNrOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICB0aGlzLmV2YWxSZXN1bHQgPSBldmFsdWF0ZU5ldHdvcmsoXG4gICAgICBsdmwucG9pbnRzLFxuICAgICAgdGhpcy5tb2RlLFxuICAgICAgdGhpcy5zaW5nbGVQYXJhbXMsXG4gICAgICB0aGlzLmhpZGRlblBhcmFtc1xuICAgICk7XG5cbiAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHRoaXMuZXZhbFJlc3VsdC5hY2N1cmFjeSAqIDEwMCk7XG4gICAgdGhpcy5hY2NWYWx1ZUVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5ldmFsUmVzdWx0LmNvcnJlY3R9LyR7dGhpcy5ldmFsUmVzdWx0LnRvdGFsfSAoJHtwY3R9JSlgO1xuICAgIHRoaXMuYWNjQ2hpcEVsLmNsYXNzTGlzdC50b2dnbGUoJ3BlcmZlY3QnLCB0aGlzLmV2YWxSZXN1bHQuYWNjdXJhY3kgPj0gMSk7XG4gICAgdGhpcy5zY29yZVZhbHVlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG5cbiAgICBpZiAoc3Bhd25GZWVkYmFjayAmJiB0aGlzLmV2YWxSZXN1bHQuYWNjdXJhY3kgPCAxKSB7XG4gICAgICB0aGlzLnNwYXduRXJyb3JSaXBwbGVzKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkVycm9yUmlwcGxlcygpOiB2b2lkIHtcbiAgICBjb25zdCBwdHMgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpLnBvaW50cztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKCF0aGlzLmV2YWxSZXN1bHQuaXNDb3JyZWN0W2ldKSB7XG4gICAgICAgIHRoaXMuZXJyb3JSaXBwbGVzLnB1c2goe1xuICAgICAgICAgIHgxOiBwdHNbaV0ueDEsXG4gICAgICAgICAgeDI6IHB0c1tpXS54MixcbiAgICAgICAgICBhZ2U6IDAsXG4gICAgICAgICAgbWF4QWdlOiAwLjk1LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRGF0YVdhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5kYXRhV2F2ZXMucHVzaCh7IGFnZTogMCwgbWF4QWdlOiAxLjE1LCBjb2xvcjogJyMyMmQzZWUnIH0pO1xuICAgIHRoaXMuZGF0YVdhdmVzLnB1c2goeyBhZ2U6IC0wLjIyLCBtYXhBZ2U6IDEuMTUsIGNvbG9yOiAnI2E4NTVmNycgfSk7XG4gIH1cblxuICBwdWJsaWMgcnVuVGVzdE5ldHdvcmsoKTogRXZhbHVhdGlvblJlc3VsdCB7XG4gICAgdGhpcy5yZUV2YWx1YXRlKGZhbHNlKTtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuXG4gICAgaWYgKHRoaXMuZXZhbFJlc3VsdC5hY2N1cmFjeSA+PSAxKSB7XG4gICAgICAvLyBDbGVhbiBzZXBhcmF0aW9uIVxuICAgICAgdGhpcy5zcGF3bkRhdGFXYXZlKCk7XG4gICAgICB0aGlzLmNvbXBsZXRlZExldmVscy5hZGQobHZsLmlkKTtcblxuICAgICAgbGV0IGVhcm5lZCA9IDA7XG4gICAgICBpZiAoIXRoaXMubGV2ZWxTY29yZWQuaGFzKGx2bC5pZCkpIHtcbiAgICAgICAgdGhpcy5sZXZlbFNjb3JlZC5hZGQobHZsLmlkKTtcbiAgICAgICAgY29uc3Qgc3BlZWRCb251cyA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQoKGx2bC5wYXJTZWNvbmRzIC0gdGhpcy5sZXZlbEVsYXBzZWQpICogNSkpO1xuICAgICAgICBjb25zdCBtYXJnaW5Cb251cyA9IE1hdGgucm91bmQodGhpcy5ldmFsUmVzdWx0Lm1pbk1hcmdpbiAqIDE1MCk7XG4gICAgICAgIGVhcm5lZCA9IDI1MCArIHNwZWVkQm9udXMgKyBtYXJnaW5Cb251cztcbiAgICAgICAgdGhpcy5zY29yZSArPSBlYXJuZWQ7XG4gICAgICAgIHRoaXMuc2NvcmVWYWx1ZUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgICAgfVxuXG4gICAgICBpZiAobHZsLmlkID09PSA0KSB7XG4gICAgICAgIHRoaXMubWFzdGVyQmFkZ2VFYXJuZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnRpdGxlQmFkZ2VQcmV2aWV3RWwuc3R5bGUuZGlzcGxheSA9ICdibG9jayc7XG4gICAgICAgIHRoaXMuc291bmQucGxheVZpY3RvcnlGYW5mYXJlKCk7XG4gICAgICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICAgIHRoaXMucmVuZGVyTGV2ZWxQaWxscygpO1xuICAgICAgICB0aGlzLnNob3dWaWN0b3J5TW9kYWwoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc291bmQucGxheVN1Y2Nlc3NDaGltZSgpO1xuICAgICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgICB0aGlzLnJlbmRlckxldmVsUGlsbHMoKTtcbiAgICAgICAgdGhpcy5idG5OZXh0TGV2ZWxFbC5zdHlsZS5kaXNwbGF5ID0gJ2lubGluZS1mbGV4JztcbiAgICAgICAgdGhpcy5jb2FjaFRleHRFbC5pbm5lckhUTUwgPVxuICAgICAgICAgIGVhcm5lZCA+IDBcbiAgICAgICAgICAgID8gYDxzdHJvbmc+Q2xlYW4gU2VwYXJhdGlvbiEgKyR7ZWFybmVkfSBwdHM8L3N0cm9uZz4gKFNwZWVkICZhbXA7IE1hcmdpbiBCb251cyEpIFRhcCA8c3Ryb25nPk5leHQgTGV2ZWw8L3N0cm9uZz4gdG8gY29udGludWUuYFxuICAgICAgICAgICAgOiBgPHN0cm9uZz4xMDAlIENsZWFuIFNlcGFyYXRpb24hPC9zdHJvbmc+IERhdGEgd2F2ZSBzeW5jZWQuIFRhcCA8c3Ryb25nPk5leHQgTGV2ZWw8L3N0cm9uZz4gd2hlbmV2ZXIgeW91J3JlIHJlYWR5IWA7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIE1pc2NsYXNzaWZpZWQgcG9pbnRzIC0+IGVycm9yIHJpcHBsZSB3YXJuaW5nIHB1bHNlcyFcbiAgICAgIHRoaXMuc3Bhd25FcnJvclJpcHBsZXMoKTtcbiAgICAgIHRoaXMuc291bmQucGxheUVycm9yUHVsc2UoKTtcblxuICAgICAgaWYgKGx2bC5pZCA9PT0gMyAmJiB0aGlzLm1vZGUgPT09ICdzaW5nbGUnKSB7XG4gICAgICAgIHRoaXMucmV2ZWFsWG9ySGludCgpO1xuICAgICAgICB0aGlzLmNvYWNoVGV4dEVsLmlubmVySFRNTCA9XG4gICAgICAgICAgJzxzdHJvbmc+QWhhISBPbmx5IDc1JSBtYXghPC9zdHJvbmc+IE9uZSBzdHJhaWdodCBsaW5lIGNhbiBuZXZlciBzZXBhcmF0ZSBYT1IuIFRhcCA8c3Ryb25nPkFkZCBIaWRkZW4gTGF5ZXI8L3N0cm9uZz4gdG8gdW5sb2NrIGN1cnZlZCBib3VuZGFyaWVzISc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBtaXNzZXMgPSB0aGlzLmV2YWxSZXN1bHQudG90YWwgLSB0aGlzLmV2YWxSZXN1bHQuY29ycmVjdDtcbiAgICAgICAgdGhpcy5jb2FjaFRleHRFbC5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke21pc3Nlc30gcG9pbnQke21pc3NlcyA+IDEgPyAncycgOiAnJ30gbWlzY2xhc3NpZmllZCE8L3N0cm9uZz4gV2F0Y2ggdGhlIGZsYXNoaW5nIHdhcm5pbmcgcmlwcGxlcyBhbmQgYWRqdXN0IHlvdXIgd2VpZ2h0cyBvciBiaWFzLmA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHRoaXMuZXZhbFJlc3VsdDtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1ZpY3RvcnlNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpYy1zY29yZScpIS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljLWhpZ2gnKSEudGV4dENvbnRlbnQgPSBTdHJpbmcoXG4gICAgICBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSlcbiAgICApO1xuICAgIHRoaXMudmljdG9yeU92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ29hY2hCYXIoKTogdm9pZCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICBpZiAobHZsLmlkID09PSAxICYmICF0aGlzLmNvbXBsZXRlZExldmVscy5oYXMoMSkpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tNYXRoLm1pbih0aGlzLnR1dG9yaWFsU3RlcCwgVFVUT1JJQUxfU1RFUFMubGVuZ3RoIC0gMSldO1xuICAgICAgdGhpcy5jb2FjaFRleHRFbC5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke3N0ZXAudGl0bGV9Ojwvc3Ryb25nPiAke3N0ZXAuYm9keX1gO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAobHZsLmlkID09PSAzICYmIHRoaXMueG9ySGludFZpc2libGUpIHtcbiAgICAgIHRoaXMuY29hY2hUZXh0RWwuaW5uZXJIVE1MID1cbiAgICAgICAgJzxzdHJvbmc+RGlzY292ZXJ5Ojwvc3Ryb25nPiBBIHNpbmdsZSBQZXJjZXB0cm9uIGRyYXdzIG9ubHkgb25lIHN0cmFpZ2h0IGxpbmUuIFRhcCA8c3Ryb25nPkFkZCBIaWRkZW4gTGF5ZXI8L3N0cm9uZz4gdG8gYmVuZCBzcGFjZSEnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmNvYWNoVGV4dEVsLmlubmVySFRNTCA9IGA8c3Ryb25nPlJlYWwtV29ybGQgQ29udGV4dDo8L3N0cm9uZz4gJHtsdmwucmVhbFdvcmxkQ29udGV4dH1gO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICBjb25zdCByZXNpemVPbmUgPSAoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSBjYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCB3ID0gTWF0aC5tYXgoMTAwLCBNYXRoLmZsb29yKHJlY3Qud2lkdGgpKTtcbiAgICAgIGNvbnN0IGggPSBNYXRoLm1heCgxMDAsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQpKTtcbiAgICAgIGlmIChjYW52YXMud2lkdGggIT09IE1hdGguZmxvb3IodyAqIGRwcikgfHwgY2FudmFzLmhlaWdodCAhPT0gTWF0aC5mbG9vcihoICogZHByKSkge1xuICAgICAgICBjYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHcgKiBkcHIpO1xuICAgICAgICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcihoICogZHByKTtcbiAgICAgIH1cbiAgICAgIGN0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIH07XG5cbiAgICByZXNpemVPbmUodGhpcy5zY2F0dGVyQ2FudmFzLCB0aGlzLnNjYXR0ZXJDdHgpO1xuICAgIHJlc2l6ZU9uZSh0aGlzLm5ldHdvcmtDYW52YXMsIHRoaXMubmV0d29ya0N0eCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIC8vIEdlbnRsZSBsaXZpbmcgYW5pbWF0aW9uIG9uIHRoZSB0aXRsZSBiYWNrZHJvcFxuICAgICAgdGhpcy5zaW5nbGVQYXJhbXMudzEgPSBNYXRoLmNvcyh0aGlzLnRpbWUgKiAwLjY1KSAqIDEuNDtcbiAgICAgIHRoaXMuc2luZ2xlUGFyYW1zLncyID0gTWF0aC5zaW4odGhpcy50aW1lICogMC42NSkgKiAxLjQ7XG4gICAgICB0aGlzLnNpbmdsZVBhcmFtcy5iID0gTWF0aC5zaW4odGhpcy50aW1lICogMC40KSAqIDAuMjU7XG4gICAgICB0aGlzLmV2YWxSZXN1bHQgPSBldmFsdWF0ZU5ldHdvcmsoXG4gICAgICAgIExFVkVMU1swXS5wb2ludHMsXG4gICAgICAgICdzaW5nbGUnLFxuICAgICAgICB0aGlzLnNpbmdsZVBhcmFtcyxcbiAgICAgICAgdGhpcy5oaWRkZW5QYXJhbXNcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmxldmVsRWxhcHNlZCArPSBkdDtcbiAgICAgIGlmIChcbiAgICAgICAgdGhpcy5nZXRDdXJyZW50TGV2ZWwoKS5pZCA9PT0gMyAmJlxuICAgICAgICB0aGlzLm1vZGUgPT09ICdzaW5nbGUnICYmXG4gICAgICAgIHRoaXMubGV2ZWxFbGFwc2VkID49IDExICYmXG4gICAgICAgICF0aGlzLnhvckhpbnRWaXNpYmxlXG4gICAgICApIHtcbiAgICAgICAgdGhpcy5yZXZlYWxYb3JIaW50KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSBlcnJvciByaXBwbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZXJyb3JSaXBwbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLmVycm9yUmlwcGxlc1tpXS5hZ2UgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5lcnJvclJpcHBsZXNbaV0uYWdlID49IHRoaXMuZXJyb3JSaXBwbGVzW2ldLm1heEFnZSkge1xuICAgICAgICB0aGlzLmVycm9yUmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSBkYXRhIHdhdmVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZGF0YVdhdmVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLmRhdGFXYXZlc1tpXS5hZ2UgKz0gZHQ7XG4gICAgICBpZiAodGhpcy5kYXRhV2F2ZXNbaV0uYWdlID49IHRoaXMuZGF0YVdhdmVzW2ldLm1heEFnZSkge1xuICAgICAgICB0aGlzLmRhdGFXYXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuXG4gICAgY29uc3Qgc1JlY3QgPSB0aGlzLnNjYXR0ZXJDYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgblJlY3QgPSB0aGlzLm5ldHdvcmtDYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgYWN0aXZlV2F2ZXMgPSB0aGlzLmRhdGFXYXZlcy5maWx0ZXIoKHcpID0+IHcuYWdlID49IDApO1xuXG4gICAgdGhpcy5zY2F0dGVyUmVuZGVyZXIucmVuZGVyKHRoaXMuc2NhdHRlckN0eCwgc1JlY3Qud2lkdGgsIHNSZWN0LmhlaWdodCwge1xuICAgICAgbGV2ZWw6IHRoaXMuZ2V0Q3VycmVudExldmVsKCksXG4gICAgICBtb2RlOiB0aGlzLm1vZGUsXG4gICAgICBzaW5nbGU6IHRoaXMuc2luZ2xlUGFyYW1zLFxuICAgICAgaGlkZGVuOiB0aGlzLmhpZGRlblBhcmFtcyxcbiAgICAgIGV2YWxSZXN1bHQ6IHRoaXMuZXZhbFJlc3VsdCxcbiAgICAgIGhvdmVyZWRJbmRleDogdGhpcy5ob3ZlcmVkUG9pbnRJZHgsXG4gICAgICBhY3RpdmVIaWRkZW5Gb2N1czogdGhpcy5tb2RlID09PSAnaGlkZGVuJyA/IHRoaXMuYWN0aXZlSGlkZGVuVGFiIDogbnVsbCxcbiAgICAgIGVycm9yUmlwcGxlczogdGhpcy5lcnJvclJpcHBsZXMsXG4gICAgICBkYXRhV2F2ZXM6IGFjdGl2ZVdhdmVzLFxuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgIH0pO1xuXG4gICAgY29uc3QgaG92ZXJlZFBvaW50ID1cbiAgICAgIHRoaXMuaG92ZXJlZFBvaW50SWR4ICE9PSBudWxsXG4gICAgICAgID8gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKS5wb2ludHNbdGhpcy5ob3ZlcmVkUG9pbnRJZHhdID8/IG51bGxcbiAgICAgICAgOiBudWxsO1xuXG4gICAgdGhpcy5uZXR3b3JrUmVuZGVyZXIucmVuZGVyKHRoaXMubmV0d29ya0N0eCwgblJlY3Qud2lkdGgsIG5SZWN0LmhlaWdodCwge1xuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgc2luZ2xlOiB0aGlzLnNpbmdsZVBhcmFtcyxcbiAgICAgIGhpZGRlbjogdGhpcy5oaWRkZW5QYXJhbXMsXG4gICAgICBob3ZlcmVkUG9pbnQsXG4gICAgICBhY3RpdmVIaWRkZW5Gb2N1czogdGhpcy5tb2RlID09PSAnaGlkZGVuJyA/IHRoaXMuYWN0aXZlSGlkZGVuVGFiIDogbnVsbCxcbiAgICAgIGFjY3VyYWN5OiB0aGlzLmV2YWxSZXN1bHQuYWNjdXJhY3ksXG4gICAgICB4b3JIaW50VmlzaWJsZTogdGhpcy54b3JIaW50VmlzaWJsZSxcbiAgICAgIGRhdGFXYXZlczogYWN0aXZlV2F2ZXMsXG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3dNcyAtIHRoaXMubGFzdFJhZk1zKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RSYWZNcyA9IG5vd01zO1xuXG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBsZXZlbDogdGhpcy5nZXRDdXJyZW50TGV2ZWwoKS5pZCxcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIGFjY3VyYWN5OiB0aGlzLmV2YWxSZXN1bHQuYWNjdXJhY3ksXG4gICAgICBjb3JyZWN0OiB0aGlzLmV2YWxSZXN1bHQuY29ycmVjdCxcbiAgICAgIHRvdGFsOiB0aGlzLmV2YWxSZXN1bHQudG90YWwsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgeG9ySGludFZpc2libGU6IHRoaXMueG9ySGludFZpc2libGUsXG4gICAgICBtYXN0ZXJCYWRnZUVhcm5lZDogdGhpcy5tYXN0ZXJCYWRnZUVhcm5lZCxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5zaW5nbGVQYXJhbXMudzEgKiAxMDApIC8gMTAwLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMuc2luZ2xlUGFyYW1zLncyICogMTAwKSAvIDEwMCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dHYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLnJlbmRlckZyYW1lKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc2V0TGV2ZWwobGV2ZWxJZDogbnVtYmVyKSB7XG4gICAgICAgIGlmIChzZWxmLnNjcmVlbiA9PT0gJ3RpdGxlJykgc2VsZi5zdGFydFBsYXlpbmcoKTtcbiAgICAgICAgc2VsZi5sb2FkTGV2ZWwobGV2ZWxJZCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIHNldFNpbmdsZVBhcmFtcyhwOiBQYXJ0aWFsPFNpbmdsZU5ldXJvblBhcmFtcz4pIHtcbiAgICAgICAgc2VsZi5zaW5nbGVQYXJhbXMgPSB7IC4uLnNlbGYuc2luZ2xlUGFyYW1zLCAuLi5wIH07XG4gICAgICAgIHNlbGYucmVidWlsZFNsaWRlcnMoKTtcbiAgICAgICAgc2VsZi5yZUV2YWx1YXRlKGZhbHNlKTtcbiAgICAgIH0sXG4gICAgICBzZXRIaWRkZW5QYXJhbXMocDogUGFydGlhbDxIaWRkZW5MYXllclBhcmFtcz4pIHtcbiAgICAgICAgc2VsZi5oaWRkZW5QYXJhbXMgPSB7IC4uLnNlbGYuaGlkZGVuUGFyYW1zLCAuLi5wIH07XG4gICAgICAgIHNlbGYuYWN0aXZhdGlvblNlbGVjdEVsLnZhbHVlID0gc2VsZi5oaWRkZW5QYXJhbXMuYWN0aXZhdGlvbjtcbiAgICAgICAgc2VsZi5yZWJ1aWxkU2xpZGVycygpO1xuICAgICAgICBzZWxmLnJlRXZhbHVhdGUoZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIHRlc3ROZXR3b3JrKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5ydW5UZXN0TmV0d29yaygpO1xuICAgICAgfSxcbiAgICAgIHVubG9ja0hpZGRlbkxheWVyKCkge1xuICAgICAgICBzZWxmLnVubG9ja0hpZGRlbkxheWVyKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBOZXVyYWxCb3VuZGFyeVR1bmVyQXBwKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hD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
