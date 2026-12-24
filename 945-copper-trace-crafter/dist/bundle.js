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
    stepCounter = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.7,
        muteStorageKey: "copper_trace_crafter_muted",
        defaultSfxMinGapMs: 25
      });
    }
    async init() {
      try {
        const res = await this.audio.load({
          bgm: "assets/audio/lab_bgm.mp3"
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
        this.audio.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    getCtx() {
      if (this.audio.isMuted()) return null;
      this.audio.unlock();
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out) return null;
      return { ctx, out };
    }
    playPadClick() {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.08);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.085);
    }
    playTraceStep() {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      this.stepCounter = (this.stepCounter + 1) % 6;
      const freq = 420 + this.stepCounter * 32;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + 0.03);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.045);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.05);
    }
    playNetConnect() {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      const notes = [523.25, 783.99];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + idx * 0.07;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.16);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    }
    playViaDrill() {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = "square";
      osc1.frequency.setValueAtTime(1400, now);
      osc1.frequency.exponentialRampToValueAtTime(2200, now + 0.04);
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(2650, now);
      osc2.frequency.exponentialRampToValueAtTime(1950, now + 0.11);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.12);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(out);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.05);
      osc2.stop(now + 0.125);
    }
    playLayerFlip(layer) {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const startF = layer === "top" ? 440 : 620;
      const endF = layer === "top" ? 620 : 440;
      osc.frequency.setValueAtTime(startF, now);
      osc.frequency.exponentialRampToValueAtTime(endF, now + 0.07);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.085);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.09);
    }
    playErase() {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(170, now + 0.055);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.06);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.065);
    }
    playShortCircuit() {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(920, now + 0.04);
      osc.frequency.linearRampToValueAtTime(110, now + 0.14);
      oscGain.gain.setValueAtTime(0.24, now);
      oscGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
      osc.connect(oscGain);
      oscGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.17);
      const bufLen = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2600;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.28, now);
      nGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.12);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(out);
      noise.start(now);
    }
    playDrcPass() {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.08;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.42);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }
    playDrcFail() {
      const g = this.getCtx();
      if (!g) return;
      const { ctx, out } = g;
      const now = ctx.currentTime;
      const notes = [230, 175];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.13;
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, t);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 800;
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    }
  };

  // src/concepts.ts
  var CONCEPTS = {
    traces: {
      id: "traces",
      badge: "FUNDAMENTAL",
      title: "Copper Traces & Gold Pads",
      summary: "A Printed Circuit Board (PCB) replaces tangled loose wires with flat copper pathways called traces printed right onto a fiberglass board. Gold pads are the metal connection points where electronic parts are soldered.",
      analogy: "Think of traces like painted roads on a map, and gold pads like the driveways of houses. Two different signals cannot share the same road on the same side\u2014that causes a Short Circuit!",
      tip: "Drag from any gold pad to its matching highlighted pad to lay down copper.",
      accent: "#E5484D"
    },
    vias: {
      id: "vias",
      badge: "2-LAYER ROUTING",
      title: "Two Layers & Via Holes",
      summary: "Real circuit boards have copper on both the Top (Red) and Bottom (Blue) sides! A Via is a tiny gold-plated drill hole that carries electricity straight through the board from one side to the other.",
      analogy: "A Via works like a highway overpass or tunnel\u2014it lets a Red trace cross safely over a Blue trace without touching or shorting out!",
      tip: "Press Tab / Space to flip layers, or tap Via (V) to drill a hole and hop to the other side.",
      accent: "#3B82F6"
    },
    power: {
      id: "power",
      badge: "THERMAL SAFETY",
      title: "Wide Power Rails",
      summary: "Power lines (like 5V_PWR or 3V3_PWR) carry much more electrical current than tiny data signals. Pushing heavy current through a skinny trace creates electrical resistance and heat!",
      analogy: "Just like a fire hose needs a wider pipe than a garden sprinkler, high-current power rails need Wide (2x) copper traces so they stay cool and safe.",
      tip: "Switch to Wide Power mode (W) before routing yellow lightning-bolt power nets\u2014or trace right over a narrow line to widen it!",
      accent: "#F59E0B"
    },
    crosstalk: {
      id: "crosstalk",
      badge: "SIGNAL INTEGRITY",
      title: "Crosstalk & Interference (EMI)",
      summary: "Fast-pulsing Clock (CLK) traces act like tiny radio antennas. If a noisy Clock trace runs right alongside a delicate Analog Sensor trace, its invisible electromagnetic waves leak across and scramble the sensor reading!",
      analogy: "Imagine trying to listen to a quiet whisper (Analog Sensor) while standing right next to a booming drum (High-Speed Clock). Putting space between them keeps the signal crystal clear.",
      tip: "Leave at least 1 empty grid square between Clock (CLK) and Analog (ANALOG_IN) traces.",
      accent: "#A855F7"
    },
    drc: {
      id: "drc",
      badge: "FABRICATION GATE",
      title: "Design Rule Check (DRC)",
      summary: "Before a real factory etches copper onto fiberglass, engineers run an automated Design Rule Check (DRC). It inspects every single trace for missing links, short circuits, overheating wires, and noisy crosstalk.",
      analogy: "DRC is like spellcheck and a safety inspector combined\u2014catching mistakes on screen before building the real hardware!",
      tip: 'Click "Run DRC & Fabricate" anytime to inspect your board and highlight any fixes needed.',
      accent: "#10B981"
    }
  };
  var CONCEPT_ORDER = [
    "traces",
    "vias",
    "power",
    "crosstalk",
    "drc"
  ];

  // src/drc.ts
  function cellKey(x, y) {
    return `${x},${y}`;
  }
  function layerCellKey(x, y, layer) {
    return `${x},${y}:${layer}`;
  }
  function getAllPads(level) {
    const map = /* @__PURE__ */ new Map();
    for (const comp of level.components) {
      for (const pad of comp.pads) {
        map.set(pad.id, pad);
      }
    }
    return map;
  }
  function getPadAt(level, x, y) {
    for (const comp of level.components) {
      for (const pad of comp.pads) {
        if (pad.x === x && pad.y === y) return pad;
      }
    }
    return null;
  }
  function isKeepout(level, x, y) {
    return level.keepouts.some((k) => k.x === x && k.y === y);
  }
  function isBlockedCell(level, x, y) {
    if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) return true;
    if (isKeepout(level, x, y)) return true;
    if (getPadAt(level, x, y)) return false;
    for (const comp of level.components) {
      if (x >= comp.x && x < comp.x + comp.w && y >= comp.y && y < comp.y + comp.h) {
        return true;
      }
    }
    return false;
  }
  function getCellNetOnLayer(level, board, x, y, layer) {
    const pad = getPadAt(level, x, y);
    if (pad) return pad.netId;
    for (const v of board.vias) {
      if (v.x === x && v.y === y) return v.netId;
    }
    for (const s of board.segments) {
      if (s.layer !== layer) continue;
      if (s.ax === x && s.ay === y || s.bx === x && s.by === y) {
        return s.netId;
      }
    }
    return null;
  }
  function evaluateDrc(level, board) {
    const issues = [];
    const padsById = getAllPads(level);
    const netById = new Map(level.nets.map((n) => [n.id, n]));
    let connectedNets = 0;
    const unconnectedPads = [];
    for (const net of level.nets) {
      const netPads = net.padIds.map((id) => padsById.get(id)).filter((p) => Boolean(p));
      if (netPads.length < 2) {
        connectedNets++;
        continue;
      }
      const adj = /* @__PURE__ */ new Map();
      const addEdge = (u, v) => {
        let listU = adj.get(u);
        if (!listU) {
          listU = [];
          adj.set(u, listU);
        }
        listU.push(v);
        let listV = adj.get(v);
        if (!listV) {
          listV = [];
          adj.set(v, listV);
        }
        listV.push(u);
      };
      for (const seg of board.segments) {
        if (seg.netId !== net.id) continue;
        const u = layerCellKey(seg.ax, seg.ay, seg.layer);
        const v = layerCellKey(seg.bx, seg.by, seg.layer);
        addEdge(u, v);
      }
      for (const via of board.vias) {
        if (via.netId !== net.id) continue;
        addEdge(
          layerCellKey(via.x, via.y, "top"),
          layerCellKey(via.x, via.y, "bottom")
        );
      }
      for (const pad of netPads) {
        addEdge(
          layerCellKey(pad.x, pad.y, "top"),
          layerCellKey(pad.x, pad.y, "bottom")
        );
      }
      const startKey = layerCellKey(netPads[0].x, netPads[0].y, "top");
      const visited = /* @__PURE__ */ new Set([startKey]);
      const queue = [startKey];
      while (queue.length > 0) {
        const cur = queue.shift();
        const neighbors = adj.get(cur);
        if (!neighbors) continue;
        for (const nxt of neighbors) {
          if (!visited.has(nxt)) {
            visited.add(nxt);
            queue.push(nxt);
          }
        }
      }
      const missingPads = netPads.filter(
        (p) => !visited.has(layerCellKey(p.x, p.y, "top")) && !visited.has(layerCellKey(p.x, p.y, "bottom"))
      );
      if (missingPads.length === 0) {
        connectedNets++;
      } else {
        const cells = netPads.map((p) => ({ x: p.x, y: p.y }));
        unconnectedPads.push(...missingPads.map((p) => ({ x: p.x, y: p.y })));
        issues.push({
          category: "connectivity",
          title: `Unconnected Net: ${net.id}`,
          message: `Connect all ${netPads.length} gold pads of ${net.label} (${net.id}) with a continuous copper path.`,
          netId: net.id,
          cells
        });
      }
    }
    const occupied = /* @__PURE__ */ new Map();
    const shortCells = [];
    const checkOcc = (x, y, layer, netId) => {
      const k = layerCellKey(x, y, layer);
      const prev = occupied.get(k);
      if (prev && prev !== netId) {
        shortCells.push({ x, y });
      } else {
        occupied.set(k, netId);
      }
    };
    for (const pad of padsById.values()) {
      checkOcc(pad.x, pad.y, "top", pad.netId);
      checkOcc(pad.x, pad.y, "bottom", pad.netId);
    }
    for (const v of board.vias) {
      checkOcc(v.x, v.y, "top", v.netId);
      checkOcc(v.x, v.y, "bottom", v.netId);
    }
    for (const s of board.segments) {
      checkOcc(s.ax, s.ay, s.layer, s.netId);
      checkOcc(s.bx, s.by, s.layer, s.netId);
    }
    if (shortCells.length > 0) {
      issues.push({
        category: "short",
        title: "Short Circuit Detected!",
        message: "Two different signals are touching on the same copper layer. Erase one or use a Via to cross on the opposite layer.",
        cells: shortCells
      });
    }
    const overheatedSegments = [];
    const overheatedByNet = /* @__PURE__ */ new Map();
    for (const seg of board.segments) {
      const net = netById.get(seg.netId);
      if (net && net.kind === "power" && seg.width !== "power") {
        overheatedSegments.push(seg);
        let list = overheatedByNet.get(net.id);
        if (!list) {
          list = [];
          overheatedByNet.set(net.id, list);
        }
        list.push({ x: seg.ax, y: seg.ay }, { x: seg.bx, y: seg.by });
      }
    }
    for (const [netId, cells] of overheatedByNet.entries()) {
      const net = netById.get(netId);
      issues.push({
        category: "thermal",
        title: `Overheating Power Rail: ${netId}`,
        message: `${net?.label ?? netId} carries heavy current and glows hot on narrow traces! Switch to Wide Power (W) and widen the highlighted segments.`,
        netId,
        cells
      });
    }
    const clockCells = [];
    const analogCells = [];
    const clockSeen = /* @__PURE__ */ new Set();
    const analogSeen = /* @__PURE__ */ new Set();
    for (const seg of board.segments) {
      const net = netById.get(seg.netId);
      if (!net) continue;
      if (net.kind === "clock") {
        for (const pt of [
          { x: seg.ax, y: seg.ay },
          { x: seg.bx, y: seg.by }
        ]) {
          const k = layerCellKey(pt.x, pt.y, seg.layer);
          if (!clockSeen.has(k)) {
            clockSeen.add(k);
            clockCells.push({ x: pt.x, y: pt.y, layer: seg.layer });
          }
        }
      } else if (net.kind === "analog") {
        for (const pt of [
          { x: seg.ax, y: seg.ay },
          { x: seg.bx, y: seg.by }
        ]) {
          const k = layerCellKey(pt.x, pt.y, seg.layer);
          if (!analogSeen.has(k)) {
            analogSeen.add(k);
            analogCells.push({ x: pt.x, y: pt.y, layer: seg.layer });
          }
        }
      }
    }
    const crosstalkPairs = [];
    const affectedAnalogKeys = /* @__PURE__ */ new Set();
    const pairSeen = /* @__PURE__ */ new Set();
    for (const c of clockCells) {
      for (const a of analogCells) {
        const dist = Math.abs(c.x - a.x) + Math.abs(c.y - a.y);
        const isSameLayerAdjacent = c.layer === a.layer && dist === 1;
        const isStackedOverlap = c.layer !== a.layer && dist === 0;
        if (isSameLayerAdjacent || isStackedOverlap) {
          affectedAnalogKeys.add(cellKey(a.x, a.y));
          const pk = `${c.x},${c.y}|${a.x},${a.y}`;
          if (!pairSeen.has(pk)) {
            pairSeen.add(pk);
            crosstalkPairs.push({
              a: { x: c.x, y: c.y },
              b: { x: a.x, y: a.y }
            });
          }
        }
      }
    }
    const activeCrosstalkPairs = affectedAnalogKeys.size >= 2 ? crosstalkPairs : [];
    if (activeCrosstalkPairs.length > 0) {
      const cells = [];
      for (const pair of activeCrosstalkPairs) {
        cells.push(pair.a, pair.b);
      }
      issues.push({
        category: "crosstalk",
        title: "Clock-to-Analog Crosstalk (EMI)",
        message: "A fast Clock (CLK) trace is running right alongside a delicate Analog Sensor (ANALOG_IN) trace! Leave at least 1 empty grid square between them.",
        cells
      });
    }
    return {
      passed: issues.length === 0 && connectedNets === level.nets.length,
      connectedNets,
      totalNets: level.nets.length,
      issues,
      overheatedSegments,
      crosstalkPairs: activeCrosstalkPairs,
      unconnectedPads
    };
  }

  // src/levels.ts
  var LEVELS = [
    // LEVEL 1: Interactive Onboarding Tutorial — Pads, Traces & DRC
    {
      id: 1,
      title: "First Blink",
      subtitle: "Tutorial: Pads, Traces & DRC",
      briefing: "Connect the Microcontroller and Battery to the Status LED using Top-Red copper traces, then run DRC to fabricate!",
      cols: 10,
      rows: 7,
      unlockConcept: "traces",
      allowLayers: false,
      allowPowerWidth: false,
      keepouts: [],
      components: [
        {
          id: "mcu",
          label: "MCU",
          sublabel: "Brain Chip",
          type: "mcu",
          x: 1,
          y: 1,
          w: 2,
          h: 3,
          pads: [
            { id: "mcu_led", x: 2, y: 2, netId: "LED_SIG", pinLabel: "D1" }
          ]
        },
        {
          id: "bat",
          label: "3V",
          sublabel: "Battery",
          type: "battery",
          x: 1,
          y: 5,
          w: 2,
          h: 1,
          pads: [
            { id: "bat_vcc", x: 2, y: 5, netId: "LED_VCC", pinLabel: "+" }
          ]
        },
        {
          id: "led",
          label: "LED",
          sublabel: "Status Light",
          type: "led",
          x: 7,
          y: 2,
          w: 2,
          h: 3,
          pads: [
            { id: "led_sig", x: 7, y: 2, netId: "LED_SIG", pinLabel: "IN" },
            { id: "led_vcc", x: 7, y: 4, netId: "LED_VCC", pinLabel: "V+" }
          ]
        }
      ],
      nets: [
        {
          id: "LED_SIG",
          label: "LED Signal",
          kind: "signal",
          padIds: ["mcu_led", "led_sig"],
          badgeColor: "#F472B6"
        },
        {
          id: "LED_VCC",
          label: "LED Supply",
          kind: "signal",
          padIds: ["bat_vcc", "led_vcc"],
          badgeColor: "#38BDF8"
        }
      ]
    },
    // LEVEL 2: Crossing Paths — Bottom-Blue Layer & Via Holes
    {
      id: 2,
      title: "Crossing Paths",
      subtitle: "2-Layer Vias & Overpasses",
      briefing: "DATA_A and DATA_B must cross each other to reach the Display. Drill a Via (V) to hop to the Bottom-Blue layer!",
      cols: 10,
      rows: 7,
      unlockConcept: "vias",
      allowLayers: true,
      allowPowerWidth: false,
      keepouts: [
        { x: 4, y: 0 },
        { x: 5, y: 0 },
        { x: 4, y: 6 },
        { x: 5, y: 6 }
      ],
      components: [
        {
          id: "mcu",
          label: "MCU",
          sublabel: "Controller",
          type: "mcu",
          x: 1,
          y: 1,
          w: 2,
          h: 5,
          pads: [
            { id: "mcu_a", x: 2, y: 2, netId: "DATA_A", pinLabel: "TXA" },
            { id: "mcu_b", x: 2, y: 4, netId: "DATA_B", pinLabel: "TXB" }
          ]
        },
        {
          id: "disp",
          label: "OLED",
          sublabel: "Display",
          type: "sensor",
          x: 7,
          y: 1,
          w: 2,
          h: 5,
          pads: [
            { id: "disp_b", x: 7, y: 2, netId: "DATA_B", pinLabel: "RXB" },
            { id: "disp_a", x: 7, y: 4, netId: "DATA_A", pinLabel: "RXA" }
          ]
        }
      ],
      nets: [
        {
          id: "DATA_A",
          label: "Data Line A",
          kind: "signal",
          padIds: ["mcu_a", "disp_a"],
          badgeColor: "#34D399"
        },
        {
          id: "DATA_B",
          label: "Data Line B",
          kind: "signal",
          padIds: ["mcu_b", "disp_b"],
          badgeColor: "#60A5FA"
        }
      ]
    },
    // LEVEL 3: Heavy Current — Wide Power Rails
    {
      id: 3,
      title: "Heavy Current",
      subtitle: "Wide Power Rails & Thermal Safety",
      briefing: "Power the MCU and DC Motor from the 5V Regulator using Wide (2x) Power Traces so they never overheat!",
      cols: 11,
      rows: 7,
      unlockConcept: "power",
      allowLayers: true,
      allowPowerWidth: true,
      keepouts: [{ x: 5, y: 3 }],
      components: [
        {
          id: "vreg",
          label: "VREG",
          sublabel: "5V Regulator",
          type: "vreg",
          x: 1,
          y: 1,
          w: 2,
          h: 2,
          pads: [
            { id: "vreg_5v", x: 2, y: 2, netId: "5V_PWR", pinLabel: "5V" }
          ]
        },
        {
          id: "mcu",
          label: "MCU",
          sublabel: "Driver Logic",
          type: "mcu",
          x: 1,
          y: 4,
          w: 2,
          h: 2,
          pads: [
            { id: "mcu_5v", x: 2, y: 4, netId: "5V_PWR", pinLabel: "5V" },
            { id: "mcu_pwm", x: 2, y: 5, netId: "MOTOR_PWM", pinLabel: "PWM" }
          ]
        },
        {
          id: "motor",
          label: "MOTOR",
          sublabel: "DC Actuator",
          type: "motor",
          x: 8,
          y: 2,
          w: 2,
          h: 4,
          pads: [
            { id: "mot_5v", x: 8, y: 2, netId: "5V_PWR", pinLabel: "5V" },
            { id: "mot_pwm", x: 8, y: 5, netId: "MOTOR_PWM", pinLabel: "PWM" }
          ]
        }
      ],
      nets: [
        {
          id: "5V_PWR",
          label: "5V Power Rail",
          kind: "power",
          padIds: ["vreg_5v", "mcu_5v", "mot_5v"],
          badgeColor: "#F59E0B"
        },
        {
          id: "MOTOR_PWM",
          label: "Motor Speed",
          kind: "signal",
          padIds: ["mcu_pwm", "mot_pwm"],
          badgeColor: "#38BDF8"
        }
      ]
    },
    // LEVEL 4: Quiet Signals — Clock vs Analog Crosstalk
    {
      id: 4,
      title: "Quiet Signals",
      subtitle: "Preventing Clock Crosstalk (EMI)",
      briefing: "Keep the fast Clock (CLK) trace at least 1 grid square away from the delicate Analog Temp Sensor (ANALOG_IN), and use Wide copper for 3V3_PWR!",
      cols: 11,
      rows: 7,
      unlockConcept: "crosstalk",
      allowLayers: true,
      allowPowerWidth: true,
      keepouts: [{ x: 5, y: 1 }],
      components: [
        {
          id: "mcu",
          label: "MCU",
          sublabel: "Signal Hub",
          type: "mcu",
          x: 1,
          y: 1,
          w: 2,
          h: 5,
          pads: [
            { id: "mcu_clk", x: 2, y: 1, netId: "CLK", pinLabel: "CLK" },
            { id: "mcu_adc", x: 2, y: 3, netId: "ANALOG_IN", pinLabel: "ADC" },
            { id: "mcu_3v3", x: 2, y: 5, netId: "3V3_PWR", pinLabel: "3V3" }
          ]
        },
        {
          id: "osc",
          label: "OSC",
          sublabel: "16MHz Clock",
          type: "clock",
          x: 8,
          y: 1,
          w: 2,
          h: 2,
          pads: [
            { id: "osc_clk", x: 8, y: 1, netId: "CLK", pinLabel: "CLK" }
          ]
        },
        {
          id: "temp",
          label: "TEMP",
          sublabel: "Analog Sensor",
          type: "sensor",
          x: 8,
          y: 3,
          w: 2,
          h: 3,
          pads: [
            { id: "temp_out", x: 8, y: 3, netId: "ANALOG_IN", pinLabel: "OUT" },
            { id: "temp_3v3", x: 8, y: 5, netId: "3V3_PWR", pinLabel: "3V3" }
          ]
        }
      ],
      nets: [
        {
          id: "CLK",
          label: "16MHz Clock",
          kind: "clock",
          padIds: ["mcu_clk", "osc_clk"],
          badgeColor: "#C084FC"
        },
        {
          id: "ANALOG_IN",
          label: "Analog Temp",
          kind: "analog",
          padIds: ["mcu_adc", "temp_out"],
          badgeColor: "#2DD4BF"
        },
        {
          id: "3V3_PWR",
          label: "3.3V Power",
          kind: "power",
          padIds: ["mcu_3v3", "temp_3v3"],
          badgeColor: "#F59E0B"
        }
      ]
    },
    // LEVEL 5: Full Sensor Hub — Capstone Challenge
    {
      id: 5,
      title: "Full Sensor Hub",
      subtitle: "Capstone: Vias + Power + EMI",
      briefing: "Route a complete telemetry board! Combine Vias for crossing buses, Wide Power Rails for 5V_PWR, and clean spacing between CLK and ANALOG_IN.",
      cols: 12,
      rows: 8,
      allowLayers: true,
      allowPowerWidth: true,
      keepouts: [{ x: 5, y: 4 }],
      components: [
        {
          id: "mcu",
          label: "MCU",
          sublabel: "Main Core",
          type: "mcu",
          x: 1,
          y: 1,
          w: 2,
          h: 4,
          pads: [
            { id: "mcu_clk", x: 2, y: 1, netId: "CLK", pinLabel: "CLK" },
            { id: "mcu_spi", x: 2, y: 2, netId: "SPI_DATA", pinLabel: "SPI" },
            { id: "mcu_adc", x: 2, y: 3, netId: "ANALOG_IN", pinLabel: "ADC" },
            { id: "mcu_5v", x: 2, y: 4, netId: "5V_PWR", pinLabel: "5V" }
          ]
        },
        {
          id: "vreg",
          label: "VREG",
          sublabel: "5V Supply",
          type: "vreg",
          x: 1,
          y: 6,
          w: 2,
          h: 1,
          pads: [
            { id: "vreg_5v", x: 2, y: 6, netId: "5V_PWR", pinLabel: "5V" }
          ]
        },
        {
          id: "mem",
          label: "FLASH",
          sublabel: "Memory",
          type: "memory",
          x: 5,
          y: 1,
          w: 2,
          h: 2,
          pads: [
            { id: "mem_clk", x: 5, y: 1, netId: "CLK", pinLabel: "CLK" },
            { id: "mem_spi", x: 6, y: 2, netId: "SPI_DATA", pinLabel: "DAT" }
          ]
        },
        {
          id: "radio",
          label: "RADIO",
          sublabel: "Telemetry",
          type: "radio",
          x: 9,
          y: 1,
          w: 2,
          h: 2,
          pads: [
            { id: "rad_clk", x: 9, y: 1, netId: "CLK", pinLabel: "CLK" },
            { id: "rad_spi", x: 9, y: 2, netId: "SPI_DATA", pinLabel: "DAT" }
          ]
        },
        {
          id: "sens",
          label: "SENS",
          sublabel: "Analog Hub",
          type: "sensor",
          x: 9,
          y: 5,
          w: 2,
          h: 2,
          pads: [
            { id: "sens_in", x: 9, y: 5, netId: "ANALOG_IN", pinLabel: "IN" },
            { id: "sens_5v", x: 9, y: 6, netId: "5V_PWR", pinLabel: "5V" }
          ]
        }
      ],
      nets: [
        {
          id: "CLK",
          label: "System Clock",
          kind: "clock",
          padIds: ["mcu_clk", "mem_clk", "rad_clk"],
          badgeColor: "#C084FC"
        },
        {
          id: "SPI_DATA",
          label: "SPI Data Bus",
          kind: "signal",
          padIds: ["mcu_spi", "mem_spi", "rad_spi"],
          badgeColor: "#38BDF8"
        },
        {
          id: "ANALOG_IN",
          label: "Analog Sensor",
          kind: "analog",
          padIds: ["mcu_adc", "sens_in"],
          badgeColor: "#2DD4BF"
        },
        {
          id: "5V_PWR",
          label: "5V Power Rail",
          kind: "power",
          padIds: ["vreg_5v", "mcu_5v", "sens_5v"],
          badgeColor: "#F59E0B"
        }
      ]
    }
  ];
  function getTutorialHint(level, board, liveDrc, drcPassed, isTouch) {
    if (drcPassed) {
      return "Fabrication Passed! Your board is clean and ready for the next design.";
    }
    if (level.id === 1) {
      if (board.segments.length === 0) {
        return isTouch ? "Step 1: Touch and drag from the gold LED_SIG pad (D1) on the MCU over to the matching IN pad on the LED." : "Step 1: Click and drag from the gold D1 pad on the MCU across the grid to the matching IN pad on the LED.";
      }
      if (liveDrc.connectedNets === 0) {
        return "Keep dragging your red copper trace until it touches the matching gold pad on the LED!";
      }
      if (liveDrc.connectedNets === 1) {
        return "Step 2: Awesome! Now connect the remaining net (Battery + to LED V+) without crossing your first trace.";
      }
      return 'Step 3: Both nets connected! Tap "Run DRC & Fabricate" to verify and build your first PCB!';
    }
    if (level.id === 2) {
      if (board.vias.length === 0 && liveDrc.connectedNets < liveDrc.totalNets) {
        return "Tip: Route one signal on Top (Red). For the second, tap Via (V) to drill through to Bottom (Blue) and cross safely underneath!";
      }
    }
    if (level.id === 3) {
      if (liveDrc.overheatedSegments.length > 0) {
        return "Warning: Glowing orange traces are too narrow for 5V_PWR! Switch to Wide Power (W) and trace over them to thicken them.";
      }
    }
    if (level.id === 4) {
      if (liveDrc.crosstalkPairs.length > 0) {
        return "Warning: Purple waves show Clock-to-Analog Crosstalk! Reroute CLK or ANALOG_IN so there is at least 1 empty square between them.";
      }
    }
    return null;
  }

  // src/renderer.ts
  var COLORS = {
    solderMaskLight: "#0E5E3F",
    solderMaskDark: "#0B4730",
    solderMaskEdge: "#072E1F",
    gold: "#E6B84C",
    goldHighlight: "#FFF1B8",
    goldShadow: "#9A721C",
    topRed: "#E5484D",
    topRedHighlight: "#FFA3A6",
    bottomBlue: "#3B82F6",
    bottomBlueHighlight: "#93C5FD",
    silkscreen: "#EDF5F0",
    silkscreenDim: "rgba(237, 245, 240, 0.45)",
    icBody: "#1A2026",
    icBorder: "#323E4A",
    heatGlow: "#F97316",
    heatCore: "#FEF08A",
    emiPurple: "#C084FC",
    emiAmber: "#FBBF24"
  };
  var PcbRenderer = class {
    canvas;
    ctx;
    weavePattern = null;
    metrics = {
      originX: 0,
      originY: 0,
      cellSize: 48,
      boardW: 480,
      boardH: 336,
      padPx: 14
    };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.buildWeavePattern();
    }
    buildWeavePattern() {
      const off = document.createElement("canvas");
      off.width = 16;
      off.height = 16;
      const octx = off.getContext("2d");
      if (!octx) return;
      octx.fillStyle = COLORS.solderMaskLight;
      octx.fillRect(0, 0, 16, 16);
      octx.fillStyle = "rgba(0, 0, 0, 0.08)";
      octx.fillRect(0, 0, 8, 8);
      octx.fillRect(8, 8, 8, 8);
      octx.strokeStyle = "rgba(255, 255, 255, 0.025)";
      octx.lineWidth = 1;
      octx.beginPath();
      octx.moveTo(0, 4);
      octx.lineTo(16, 4);
      octx.moveTo(4, 0);
      octx.lineTo(4, 16);
      octx.stroke();
      this.weavePattern = this.ctx.createPattern(off, "repeat");
    }
    resize(width, height, level) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(width * dpr));
      this.canvas.height = Math.max(1, Math.floor(height * dpr));
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const marginX = width < 520 ? 14 : 28;
      const marginY = height < 420 ? 12 : 24;
      const availW = Math.max(120, width - marginX * 2);
      const availH = Math.max(120, height - marginY * 2);
      const cellSize = Math.floor(
        Math.min(availW / level.cols, availH / level.rows, 84)
      );
      const boardW = cellSize * level.cols;
      const boardH = cellSize * level.rows;
      const originX = Math.floor((width - boardW) / 2);
      const originY = Math.floor((height - boardH) / 2);
      this.metrics = {
        originX,
        originY,
        cellSize,
        boardW,
        boardH,
        padPx: Math.max(10, Math.floor(cellSize * 0.28))
      };
    }
    screenToGrid(clientX, clientY, level) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left - this.metrics.originX;
      const y = clientY - rect.top - this.metrics.originY;
      const gx = Math.floor(x / this.metrics.cellSize);
      const gy = Math.floor(y / this.metrics.cellSize);
      if (gx < 0 || gy < 0 || gx >= level.cols || gy >= level.rows) {
        return null;
      }
      return { x: gx, y: gy };
    }
    gridToCenter(gx, gy) {
      return {
        x: this.metrics.originX + (gx + 0.5) * this.metrics.cellSize,
        y: this.metrics.originY + (gy + 0.5) * this.metrics.cellSize
      };
    }
    render(state) {
      const { ctx } = this;
      const rect = this.canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);
      this.drawWorkbenchBackdrop(w, h);
      this.drawBoardSubstrate(state.level);
      this.drawGrid(state.level);
      this.drawKeepouts(state.level);
      this.drawTraces(state, "bottom");
      this.drawTraces(state, "top");
      this.drawOverheatedEffects(state);
      this.drawVias(state);
      this.drawComponents(state);
      this.drawCrosstalkWaves(state);
      this.drawHoverPreview(state);
      this.drawDrcHighlights(state);
      this.drawSparks(state);
      if (state.fabPassAge >= 0) {
        this.drawFabricationPass(state);
      }
    }
    drawWorkbenchBackdrop(w, h) {
      const { ctx } = this;
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        40,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.75
      );
      grad.addColorStop(0, "#10241D");
      grad.addColorStop(1, "#07120E");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
    drawBoardSubstrate(level) {
      const { ctx, metrics } = this;
      const pad = 10;
      const bx = metrics.originX - pad;
      const by = metrics.originY - pad;
      const bw = metrics.boardW + pad * 2;
      const bh = metrics.boardH + pad * 2;
      const r = 12;
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = COLORS.solderMaskDark;
      this.roundRect(bx, by, bw, bh, r);
      ctx.fill();
      ctx.restore();
      ctx.save();
      this.roundRect(bx, by, bw, bh, r);
      ctx.clip();
      const grad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      grad.addColorStop(0, COLORS.solderMaskLight);
      grad.addColorStop(1, COLORS.solderMaskDark);
      ctx.fillStyle = grad;
      ctx.fillRect(bx, by, bw, bh);
      if (this.weavePattern) {
        ctx.fillStyle = this.weavePattern;
        ctx.fillRect(bx, by, bw, bh);
      }
      const fingerCount = Math.min(8, Math.max(4, Math.floor(level.cols / 2)));
      const fingerW = 10;
      const fingerGap = 6;
      const totalFingerW = fingerCount * (fingerW + fingerGap);
      const startFX = bx + (bw - totalFingerW) / 2;
      ctx.fillStyle = "rgba(230, 184, 76, 0.35)";
      for (let i = 0; i < fingerCount; i++) {
        ctx.fillRect(startFX + i * (fingerW + fingerGap), by + bh - 5, fingerW, 6);
      }
      ctx.restore();
      ctx.strokeStyle = "#1D8058";
      ctx.lineWidth = 2;
      this.roundRect(bx, by, bw, bh, r);
      ctx.stroke();
      ctx.strokeStyle = "rgba(237, 245, 240, 0.25)";
      ctx.lineWidth = 1;
      this.roundRect(bx + 5, by + 5, bw - 10, bh - 10, r - 4);
      ctx.stroke();
      ctx.fillStyle = "rgba(237, 245, 240, 0.55)";
      ctx.font = '600 9px "Chakra Petch", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        `PCB-0${level.id} // ${level.title.toUpperCase()}`,
        bx + 12,
        by + 2
      );
      ctx.textAlign = "right";
      ctx.fillText("2-LAYER FR-4", bx + bw - 12, by + 2);
    }
    drawGrid(level) {
      const { ctx, metrics } = this;
      const { originX, originY, cellSize } = metrics;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 0; c <= level.cols; c++) {
        const x = originX + c * cellSize;
        ctx.moveTo(x, originY);
        ctx.lineTo(x, originY + metrics.boardH);
      }
      for (let r = 0; r <= level.rows; r++) {
        const y = originY + r * cellSize;
        ctx.moveTo(originX, y);
        ctx.lineTo(originX + metrics.boardW, y);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(230, 184, 76, 0.22)";
      for (let y = 0; y < level.rows; y++) {
        for (let x = 0; x < level.cols; x++) {
          const cx = originX + (x + 0.5) * cellSize;
          const cy = originY + (y + 0.5) * cellSize;
          ctx.beginPath();
          ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    drawKeepouts(level) {
      const { ctx, metrics } = this;
      const rOuter = metrics.cellSize * 0.34;
      const rInner = metrics.cellSize * 0.19;
      for (const k of level.keepouts) {
        const c = this.gridToCenter(k.x, k.y);
        ctx.save();
        ctx.strokeStyle = "rgba(230, 184, 76, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(
          c.x - metrics.cellSize * 0.44,
          c.y - metrics.cellSize * 0.44,
          metrics.cellSize * 0.88,
          metrics.cellSize * 0.88
        );
        ctx.restore();
        ctx.beginPath();
        ctx.arc(c.x, c.y, rOuter, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.goldShadow;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = COLORS.gold;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c.x, c.y, rInner, 0, Math.PI * 2);
        ctx.fillStyle = "#07120E";
        ctx.fill();
      }
    }
    drawTraces(state, layer) {
      const { ctx, metrics } = this;
      const isTop = layer === "top";
      const isDimmed = state.activeLayer !== layer;
      const baseColor = isTop ? COLORS.topRed : COLORS.bottomBlue;
      const hiColor = isTop ? COLORS.topRedHighlight : COLORS.bottomBlueHighlight;
      const segs = state.board.segments.filter((s) => s.layer === layer);
      if (segs.length === 0) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = isDimmed ? 0.58 : 0.96;
      if (isTop) {
        ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 2;
      }
      for (const seg of segs) {
        const a = this.gridToCenter(seg.ax, seg.ay);
        const b = this.gridToCenter(seg.bx, seg.by);
        const thickness = seg.width === "power" ? Math.max(10, metrics.cellSize * 0.34) : Math.max(5, metrics.cellSize * 0.16);
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.save();
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = hiColor;
        ctx.globalAlpha = isDimmed ? 0.25 : 0.45;
        ctx.lineWidth = Math.max(1.5, thickness * 0.28);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    drawOverheatedEffects(state) {
      const { ctx, metrics } = this;
      const segs = state.liveDrc.overheatedSegments;
      if (segs.length === 0) return;
      const pulse = 0.55 + 0.45 * Math.sin(state.time * 7.5);
      ctx.save();
      ctx.lineCap = "round";
      for (const seg of segs) {
        const a = this.gridToCenter(seg.ax, seg.ay);
        const b = this.gridToCenter(seg.bx, seg.by);
        ctx.shadowColor = COLORS.heatGlow;
        ctx.shadowBlur = 14 + pulse * 10;
        ctx.strokeStyle = `rgba(249, 115, 22, ${0.55 + pulse * 0.4})`;
        ctx.lineWidth = Math.max(11, metrics.cellSize * 0.32);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = COLORS.heatCore;
        ctx.lineWidth = Math.max(3, metrics.cellSize * 0.09);
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -state.time * 24;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawVias(state) {
      const { ctx, metrics } = this;
      for (const via of state.board.vias) {
        const c = this.gridToCenter(via.x, via.y);
        const outerR = via.width === "power" ? metrics.cellSize * 0.28 : metrics.cellSize * 0.23;
        const holeR = outerR * 0.46;
        ctx.beginPath();
        ctx.arc(c.x, c.y, outerR + 2.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(230, 184, 76, 0.25)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(c.x, c.y, outerR, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.gold;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = COLORS.goldHighlight;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c.x, c.y, holeR, 0, Math.PI * 2);
        ctx.fillStyle = "#07130E";
        ctx.fill();
      }
    }
    drawComponents(state) {
      const { level, liveDrc } = state;
      const netMap = new Map(level.nets.map((n) => [n.id, n]));
      for (const comp of level.components) {
        this.drawSingleComponent(comp, state, netMap);
      }
      for (const comp of level.components) {
        for (const pad of comp.pads) {
          const net = netMap.get(pad.netId);
          const isUnconnected = liveDrc.unconnectedPads.some(
            (p) => p.x === pad.x && p.y === pad.y
          );
          this.drawPad(pad, net, state, isUnconnected);
        }
      }
    }
    drawSingleComponent(comp, state, _netMap) {
      const { ctx, metrics } = this;
      const { originX, originY, cellSize } = metrics;
      const inset = Math.max(4, cellSize * 0.1);
      const rx = originX + comp.x * cellSize + inset;
      const ry = originY + comp.y * cellSize + inset;
      const rw = comp.w * cellSize - inset * 2;
      const rh = comp.h * cellSize - inset * 2;
      ctx.save();
      ctx.strokeStyle = COLORS.silkscreenDim;
      ctx.lineWidth = 1.5;
      this.roundRect(rx - 3, ry - 3, rw + 6, rh + 6, 7);
      ctx.stroke();
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const grad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
      if (comp.type === "battery") {
        grad.addColorStop(0, "#4B5563");
        grad.addColorStop(1, "#1F2937");
      } else if (comp.type === "clock") {
        grad.addColorStop(0, "#64748B");
        grad.addColorStop(1, "#334155");
      } else if (comp.type === "motor") {
        grad.addColorStop(0, "#374151");
        grad.addColorStop(1, "#18202B");
      } else {
        grad.addColorStop(0, "#252E37");
        grad.addColorStop(1, COLORS.icBody);
      }
      ctx.fillStyle = grad;
      this.roundRect(rx, ry, rw, rh, 6);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = COLORS.icBorder;
      ctx.lineWidth = 1.5;
      this.roundRect(rx, ry, rw, rh, 6);
      ctx.stroke();
      if (comp.type === "led") {
        const ledOn = state.fabPassAge >= 0 || state.liveDrc.connectedNets === state.level.nets.length;
        const cx = rx + rw * 0.66;
        const cy = ry + rh * 0.32;
        const lr = Math.min(rw, rh) * 0.16;
        ctx.save();
        if (ledOn) {
          ctx.shadowColor = "#34D399";
          ctx.shadowBlur = 18;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, lr, 0, Math.PI * 2);
        ctx.fillStyle = ledOn ? "#34D399" : "#064E3B";
        ctx.fill();
        ctx.strokeStyle = ledOn ? "#A7F3D0" : "#10B981";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      } else if (comp.type === "mcu") {
        ctx.beginPath();
        ctx.arc(rx + 10, ry + 10, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(237, 245, 240, 0.45)";
        ctx.fill();
      } else if (comp.type === "vreg") {
        ctx.fillStyle = "#94A3B8";
        ctx.fillRect(rx + 2, ry + 4, 7, rh - 8);
      }
      const padSideRight = comp.pads.some((p) => p.x === comp.x + comp.w - 1);
      const padSideLeft = comp.pads.some((p) => p.x === comp.x);
      let labelX = rx + rw * 0.5;
      if (padSideRight && !padSideLeft && comp.w >= 2) {
        labelX = rx + rw * 0.34;
      } else if (padSideLeft && !padSideRight && comp.w >= 2) {
        labelX = rx + rw * 0.66;
      }
      const labelY = comp.type === "led" ? ry + rh * 0.64 : ry + rh * 0.5;
      ctx.save();
      ctx.fillStyle = COLORS.silkscreen;
      const titlePx = Math.max(10, Math.min(15, Math.floor(cellSize * 0.25)));
      ctx.font = `700 ${titlePx}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(comp.label, labelX, comp.sublabel && rh > 48 ? labelY - 7 : labelY);
      if (comp.sublabel && rh > 48) {
        ctx.fillStyle = "rgba(237, 245, 240, 0.62)";
        const subPx = Math.max(8, Math.min(11, Math.floor(cellSize * 0.17)));
        ctx.font = `500 ${subPx}px "Chakra Petch", sans-serif`;
        ctx.fillText(comp.sublabel, labelX, labelY + 9);
      }
      ctx.restore();
    }
    drawPad(pad, net, state, isUnconnected) {
      const { ctx, metrics } = this;
      const c = this.gridToCenter(pad.x, pad.y);
      const r = metrics.padPx;
      const isTarget = state.activeNetId !== null && state.activeNetId === pad.netId;
      const badgeColor = net?.badgeColor ?? COLORS.gold;
      if (isTarget) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 8);
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + 4 + pulse * 5, 0, Math.PI * 2);
        ctx.strokeStyle = badgeColor;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.55 + pulse * 0.45;
        ctx.stroke();
        ctx.restore();
      } else if (isUnconnected && state.level.id === 1 && state.board.segments.length === 0 && pad.netId === "LED_SIG") {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 5);
        ctx.save();
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + 4 + pulse * 6, 0, Math.PI * 2);
        ctx.strokeStyle = "#FFF1B8";
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.45 + pulse * 0.45;
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(c.x, c.y, r + 2.5, 0, Math.PI * 2);
      ctx.fillStyle = badgeColor;
      ctx.globalAlpha = 0.32;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.fillStyle = COLORS.gold;
      ctx.strokeStyle = COLORS.goldHighlight;
      ctx.lineWidth = 1.6;
      if (net?.kind === "power") {
        this.roundRect(c.x - r, c.y - r, r * 2, r * 2, 4);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(c.x, c.y, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = "#091E16";
      ctx.fill();
      ctx.save();
      const fontPx = Math.max(8, Math.min(11, Math.floor(metrics.cellSize * 0.19)));
      ctx.font = `700 ${fontPx}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const tagText = net?.kind === "power" ? `\u26A1${pad.pinLabel}` : pad.pinLabel;
      const tw = ctx.measureText(tagText).width + 6;
      const th = fontPx + 4;
      const ty = c.y - r - th * 0.55;
      ctx.fillStyle = "rgba(7, 18, 14, 0.88)";
      this.roundRect(c.x - tw / 2, ty - th / 2, tw, th, 3);
      ctx.fill();
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 1;
      this.roundRect(c.x - tw / 2, ty - th / 2, tw, th, 3);
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(tagText, c.x, ty + 0.5);
      ctx.restore();
    }
    drawCrosstalkWaves(state) {
      const pairs = state.liveDrc.crosstalkPairs;
      if (pairs.length === 0) return;
      const { ctx } = this;
      ctx.save();
      for (let i = 0; i < pairs.length; i++) {
        const p = pairs[i];
        const ca = this.gridToCenter(p.a.x, p.a.y);
        const cb = this.gridToCenter(p.b.x, p.b.y);
        const mx = (ca.x + cb.x) * 0.5;
        const my = (ca.y + cb.y) * 0.5;
        const phase = state.time * 10 + i * 1.3;
        ctx.strokeStyle = i % 2 === 0 ? COLORS.emiPurple : COLORS.emiAmber;
        ctx.shadowColor = COLORS.emiPurple;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const steps = 8;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const bx = ca.x + (cb.x - ca.x) * t;
          const by = ca.y + (cb.y - ca.y) * t;
          const amp = Math.sin(t * Math.PI) * 7 * Math.sin(phase + t * 9);
          const dx = cb.x - ca.x;
          const dy = cb.y - ca.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const px = bx + nx * amp;
          const py = by + ny * amp;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        const r = 4 + 3 * (0.5 + 0.5 * Math.sin(phase));
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(251, 191, 36, 0.8)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }
    drawHoverPreview(state) {
      const { hoverCell, activeLayer, activeTool, activeWidth } = state;
      if (!hoverCell) return;
      const { ctx, metrics } = this;
      const c = this.gridToCenter(hoverCell.x, hoverCell.y);
      const half = metrics.cellSize * 0.44;
      ctx.save();
      if (activeTool === "erase") {
        ctx.strokeStyle = "#FB7185";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(c.x - half, c.y - half, half * 2, half * 2);
      } else if (activeTool === "via") {
        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, metrics.cellSize * 0.27, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const col = activeLayer === "top" ? COLORS.topRed : COLORS.bottomBlue;
        ctx.strokeStyle = col;
        ctx.lineWidth = activeWidth === "power" ? 3 : 1.8;
        ctx.globalAlpha = 0.75;
        this.roundRect(c.x - half, c.y - half, half * 2, half * 2, 5);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawDrcHighlights(state) {
      if (state.drcHighlightCells.length === 0 || state.drcHighlightAge > 6) return;
      const { ctx, metrics } = this;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 9);
      const fade = Math.max(0, 1 - Math.max(0, state.drcHighlightAge - 4) / 2);
      ctx.save();
      ctx.globalAlpha = (0.55 + pulse * 0.45) * fade;
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 2.6;
      const r = metrics.cellSize * 0.45;
      for (const cell of state.drcHighlightCells) {
        const c = this.gridToCenter(cell.x, cell.y);
        ctx.beginPath();
        ctx.arc(c.x, c.y, r + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawSparks(state) {
      const { ctx } = this;
      for (const sp of state.sparks) {
        const t = Math.min(1, sp.age / sp.duration);
        const alpha = 1 - t * t;
        const c = this.gridToCenter(sp.x, sp.y);
        ctx.save();
        ctx.globalAlpha = alpha;
        const boltCount = 7;
        for (let i = 0; i < boltCount; i++) {
          const ang = i / boltCount * Math.PI * 2 + sp.seed;
          const len = (14 + 26 * t) * (0.7 + 0.3 * Math.sin(i * 3.1 + sp.seed));
          const mx = c.x + Math.cos(ang + 0.25) * (len * 0.55);
          const my = c.y + Math.sin(ang + 0.25) * (len * 0.55);
          const ex = c.x + Math.cos(ang) * len;
          const ey = c.y + Math.sin(ang) * len;
          ctx.strokeStyle = i % 2 === 0 ? "#FEF08A" : "#38BDF8";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(c.x, c.y, 8 * (1 - t * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        const floatY = c.y - 24 - t * 22;
        ctx.font = '700 12px "Chakra Petch", sans-serif';
        const tw = ctx.measureText(sp.text).width + 16;
        const th = 22;
        ctx.fillStyle = "rgba(127, 29, 29, 0.94)";
        this.roundRect(c.x - tw / 2, floatY - th / 2, tw, th, 6);
        ctx.fill();
        ctx.strokeStyle = "#FACC15";
        ctx.lineWidth = 1.6;
        this.roundRect(c.x - tw / 2, floatY - th / 2, tw, th, 6);
        ctx.stroke();
        ctx.fillStyle = "#FEF08A";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sp.text, c.x, floatY + 0.5);
        ctx.restore();
      }
    }
    drawFabricationPass(state) {
      const { ctx, metrics } = this;
      const age = state.fabPassAge;
      const pad = 10;
      const bx = metrics.originX - pad;
      const by = metrics.originY - pad;
      const bw = metrics.boardW + pad * 2;
      const bh = metrics.boardH + pad * 2;
      if (age < 1.2) {
        const sweepT = age / 1.2;
        ctx.save();
        this.roundRect(bx, by, bw, bh, 12);
        ctx.clip();
        const sx = bx - bw * 0.3 + sweepT * (bw * 1.6);
        const grad = ctx.createLinearGradient(sx - 60, by, sx + 60, by + bh);
        grad.addColorStop(0, "rgba(255, 255, 255, 0)");
        grad.addColorStop(0.5, "rgba(167, 243, 208, 0.34)");
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, bw, bh);
        ctx.restore();
      }
      const stampT = Math.min(1, age / 0.32);
      const scale = 1.5 - 0.5 * this.easeOutBack(stampT);
      const cx = bx + bw * 0.5;
      const cy = by + bh * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.1);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.min(1, age / 0.18);
      const w = Math.min(bw * 0.82, 310);
      const h = 62;
      ctx.fillStyle = "rgba(6, 78, 59, 0.92)";
      this.roundRect(-w / 2, -h / 2, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = "#34D399";
      ctx.lineWidth = 3.5;
      this.roundRect(-w / 2, -h / 2, w, h, 10);
      ctx.stroke();
      ctx.strokeStyle = "rgba(167, 243, 208, 0.55)";
      ctx.lineWidth = 1.2;
      this.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 6);
      ctx.stroke();
      ctx.fillStyle = "#ECFDF5";
      ctx.font = '700 20px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("FABRICATION PASSED", 0, -6);
      ctx.fillStyle = "#6EE7B7";
      ctx.font = '600 11px "Chakra Petch", sans-serif';
      ctx.fillText("0 DRC ERRORS \u2022 READY FOR PRODUCTION", 0, 14);
      ctx.restore();
    }
    easeOutBack(x) {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    roundRect(x, y, w, h, r) {
      const { ctx } = this;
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

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 0,
    completedLevels: [],
    seenConcepts: [],
    score: 0
  };
  function cloneBoard(b) {
    return {
      segments: b.segments.map((s) => ({ ...s })),
      vias: b.vias.map((v) => ({ ...v }))
    };
  }
  function sameSegment(a, b) {
    if (a.layer !== b.layer) return false;
    return a.ax === b.ax && a.ay === b.ay && a.bx === b.bx && a.by === b.by || a.ax === b.bx && a.ay === b.by && a.bx === b.ax && a.by === b.ay;
  }
  var CopperTraceCrafter = class {
    canvas;
    boardWrap;
    renderer;
    sound;
    // Game state
    screen = "title";
    save = structuredClone(DEFAULT_SAVE);
    levelIndex = 0;
    board = { segments: [], vias: [] };
    undoStack = [];
    liveDrc;
    // Tool state
    activeLayer = "top";
    activeWidth = "signal";
    activeTool = "route";
    activeNetId = null;
    selectedNetFilter = null;
    // Pointer & routing state
    isPointerDown = false;
    isRightErasing = false;
    routingTip = null;
    hoverCell = null;
    lastRouteHistoryPushed = false;
    isCoarsePointer = false;
    // Visual effects
    sparks = [];
    drcHighlightCells = [];
    drcHighlightAge = 99;
    drcBannerOverride = null;
    fabPassAge = -1;
    paused = false;
    time = 0;
    lastRafMs = 0;
    // DOM refs
    elTitleOverlay = document.getElementById("title-overlay");
    elConceptOverlay = document.getElementById("concept-overlay");
    elGlossaryOverlay = document.getElementById("glossary-overlay");
    elVictoryOverlay = document.getElementById("victory-overlay");
    elLevelKicker = document.getElementById("hud-level-kicker");
    elLevelName = document.getElementById("hud-level-name");
    elNetChips = document.getElementById("net-chips");
    elHintBar = document.getElementById("hint-bar");
    elHintBadge = document.getElementById("hint-badge");
    elHintText = document.getElementById("hint-text");
    elBtnPrev = document.getElementById("btn-prev-level");
    elBtnNext = document.getElementById("btn-next-level");
    elBtnLayer = document.getElementById("btn-layer");
    elLayerSwatch = document.getElementById("layer-swatch");
    elLayerLabel = document.getElementById("layer-label");
    elBtnWidth = document.getElementById("btn-width");
    elWidthLabel = document.getElementById("width-label");
    elBtnVia = document.getElementById("btn-via");
    elBtnErase = document.getElementById("btn-erase");
    elBtnUndo = document.getElementById("btn-undo");
    elBtnClear = document.getElementById("btn-clear");
    elBtnDrc = document.getElementById("btn-drc");
    elDrcBtnLabel = document.getElementById("drc-btn-label");
    elBtnMute = document.getElementById("btn-mute");
    constructor() {
      this.canvas = document.getElementById("pcb-canvas");
      this.boardWrap = document.getElementById("board-wrap");
      this.renderer = new PcbRenderer(this.canvas);
      this.sound = new SoundEngine();
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.liveDrc = evaluateDrc(this.currentLevel, this.board);
      this.populateGlossary();
      this.bindUi();
      this.bindCanvasEvents();
      this.bindKeyboard();
      this.registerWindowHandle();
    }
    get currentLevel() {
      return LEVELS[this.levelIndex];
    }
    async boot() {
      await Promise.all([
        document.fonts?.ready?.catch(() => void 0),
        this.sound.init(),
        this.hydrateSave()
      ]);
      this.loadLevel(0, false);
      this.handleResize();
      window.addEventListener("resize", () => this.handleResize());
      registerAutoSave(() => ({ save_slot_1: this.save }), {
        intervalMs: 12e3
      });
      this.lastRafMs = performance.now();
      requestAnimationFrame((now) => this.loop(now));
    }
    async hydrateSave() {
      try {
        const raw = await loadState("save_slot_1", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          const unlocked = Number.isFinite(raw.unlockedLevel) ? Math.max(0, Math.min(LEVELS.length - 1, Number(raw.unlockedLevel))) : 0;
          const score = Number.isFinite(raw.score) ? Number(raw.score) : 0;
          this.save = {
            schemaVersion: 1,
            unlockedLevel: unlocked,
            completedLevels: Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((n) => Number.isFinite(n)) : [],
            seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
            score
          };
        }
      } catch {
        this.save = structuredClone(DEFAULT_SAVE);
      }
    }
    persistSave() {
      saveState("save_slot_1", this.save).catch(() => void 0);
    }
    populateGlossary() {
      const list = document.getElementById("glossary-list");
      list.innerHTML = "";
      for (const id of CONCEPT_ORDER) {
        const c = CONCEPTS[id];
        const div = document.createElement("div");
        div.className = "glossary-item";
        div.innerHTML = `
        <h4>${c.title}</h4>
        <p>${c.summary}</p>
        <p style="margin-top:6px;color:#A7F3D0;"><strong>Tip:</strong> ${c.tip}</p>
      `;
        list.appendChild(div);
      }
    }
    bindUi() {
      const startGame = () => {
        if (this.screen !== "title") return;
        this.sound.unlockAndStartBgm();
        this.sound.playPadClick();
        this.screen = "playing";
        document.body.classList.remove("is-title");
        this.elTitleOverlay.classList.add("hidden");
        this.handleResize();
        this.maybeShowLevelConcept(this.currentLevel);
        this.syncHandleState();
      };
      document.getElementById("btn-start").addEventListener("click", startGame);
      this.elTitleOverlay.addEventListener("click", (e) => {
        if (e.target === this.elTitleOverlay) startGame();
      });
      document.getElementById("btn-concept-ok").addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playPadClick();
        this.elConceptOverlay.classList.add("hidden");
      });
      document.getElementById("btn-glossary").addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.playPadClick();
        this.elGlossaryOverlay.classList.remove("hidden");
      });
      document.getElementById("btn-glossary-close").addEventListener("click", () => {
        this.sound.playPadClick();
        this.elGlossaryOverlay.classList.add("hidden");
      });
      document.getElementById("btn-replay-all").addEventListener("click", () => {
        this.sound.playPadClick();
        this.elVictoryOverlay.classList.add("hidden");
        this.screen = "playing";
        this.loadLevel(0, false);
      });
      this.elBtnPrev.addEventListener("click", () => {
        if (this.levelIndex > 0) {
          this.sound.playPadClick();
          this.loadLevel(this.levelIndex - 1, true);
        }
      });
      this.elBtnNext.addEventListener("click", () => {
        if (this.levelIndex < LEVELS.length - 1) {
          this.sound.playPadClick();
          this.loadLevel(this.levelIndex + 1, true);
        }
      });
      this.elBtnLayer.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.toggleLayer();
      });
      this.elBtnWidth.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.toggleWidth();
      });
      this.elBtnVia.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        if (!this.currentLevel.allowLayers) return;
        if (this.activeTool === "via") {
          this.activeTool = "route";
        } else {
          this.activeTool = "via";
        }
        this.sound.playPadClick();
        this.updateHud();
      });
      this.elBtnErase.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.activeTool = this.activeTool === "erase" ? "route" : "erase";
        this.sound.playPadClick();
        this.updateHud();
      });
      this.elBtnUndo.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.undo();
      });
      this.elBtnClear.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        if (this.board.segments.length === 0 && this.board.vias.length === 0) return;
        this.pushUndo();
        this.board = { segments: [], vias: [] };
        this.fabPassAge = -1;
        this.drcBannerOverride = null;
        this.drcHighlightCells = [];
        this.sound.playErase();
        this.recomputeLiveDrc();
      });
      this.elBtnDrc.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        if (this.fabPassAge >= 0) {
          this.advanceAfterPass();
        } else {
          this.runFullDrc();
        }
      });
      this.elBtnMute.addEventListener("click", () => {
        const muted = this.sound.toggleMute();
        this.elBtnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            document.getElementById("btn-start").click();
          }
          return;
        }
        if (!this.elConceptOverlay.classList.contains("hidden")) {
          if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
            e.preventDefault();
            this.elConceptOverlay.classList.add("hidden");
          }
          return;
        }
        if (!this.elGlossaryOverlay.classList.contains("hidden")) {
          if (e.key === "Escape") {
            e.preventDefault();
            this.elGlossaryOverlay.classList.add("hidden");
          }
          return;
        }
        const key = e.key.toLowerCase();
        if (key === "tab" || key === " ") {
          e.preventDefault();
          this.toggleLayer();
        } else if (key === "1") {
          this.setLayer("top");
        } else if (key === "2") {
          this.setLayer("bottom");
        } else if (key === "w") {
          this.toggleWidth();
        } else if (key === "v") {
          if (!this.currentLevel.allowLayers) return;
          const target = this.routingTip ?? this.hoverCell;
          if (target && this.tryPlaceViaAt(target.x, target.y)) {
            return;
          }
          this.activeTool = this.activeTool === "via" ? "route" : "via";
          this.sound.playPadClick();
          this.updateHud();
        } else if (key === "x" || key === "backspace") {
          e.preventDefault();
          if (this.hoverCell) {
            this.eraseAt(this.hoverCell.x, this.hoverCell.y, true);
          } else {
            this.undo();
          }
        } else if (key === "z") {
          e.preventDefault();
          this.undo();
        } else if (key === "enter") {
          e.preventDefault();
          if (this.fabPassAge >= 0) {
            this.advanceAfterPass();
          } else {
            this.runFullDrc();
          }
        }
      });
    }
    bindCanvasEvents() {
      this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        this.sound.unlockAndStartBgm();
        this.canvas.setPointerCapture(e.pointerId);
        const cell = this.renderer.screenToGrid(e.clientX, e.clientY, this.currentLevel);
        this.hoverCell = cell;
        if (!cell) return;
        this.drcBannerOverride = null;
        this.fabPassAge = -1;
        if (e.button === 2 || this.activeTool === "erase") {
          this.isPointerDown = true;
          this.isRightErasing = true;
          this.lastRouteHistoryPushed = false;
          this.eraseAt(cell.x, cell.y, true);
          return;
        }
        if (this.activeTool === "via") {
          this.tryPlaceViaAt(cell.x, cell.y);
          return;
        }
        const pad = getPadAt(this.currentLevel, cell.x, cell.y);
        const netOnLayer = pad?.netId ?? getCellNetOnLayer(
          this.currentLevel,
          this.board,
          cell.x,
          cell.y,
          this.activeLayer
        );
        if (!netOnLayer) {
          const otherLayer = this.activeLayer === "top" ? "bottom" : "top";
          const netOther = getCellNetOnLayer(
            this.currentLevel,
            this.board,
            cell.x,
            cell.y,
            otherLayer
          );
          if (netOther && this.currentLevel.allowLayers) {
            this.activeLayer = otherLayer;
            this.activeNetId = netOther;
            this.routingTip = { ...cell };
            this.isPointerDown = true;
            this.isRightErasing = false;
            this.lastRouteHistoryPushed = false;
            this.sound.playLayerFlip(otherLayer);
            this.updateHud();
          }
          return;
        }
        this.activeNetId = netOnLayer;
        this.routingTip = { ...cell };
        this.isPointerDown = true;
        this.isRightErasing = false;
        this.lastRouteHistoryPushed = false;
        this.sound.playPadClick();
        this.updateHud();
      });
      this.canvas.addEventListener("pointermove", (e) => {
        const cell = this.renderer.screenToGrid(e.clientX, e.clientY, this.currentLevel);
        this.hoverCell = cell;
        if (!this.isPointerDown || !cell || this.screen !== "playing") return;
        if (this.isRightErasing) {
          this.eraseAt(cell.x, cell.y, !this.lastRouteHistoryPushed);
          this.lastRouteHistoryPushed = true;
          return;
        }
        if (!this.routingTip || !this.activeNetId) return;
        if (cell.x === this.routingTip.x && cell.y === this.routingTip.y) return;
        this.routeStepPath(this.routingTip, cell);
      });
      const endDrag = () => {
        this.isPointerDown = false;
        this.isRightErasing = false;
        this.routingTip = null;
        this.activeNetId = null;
        this.lastRouteHistoryPushed = false;
        this.updateHud();
      };
      this.canvas.addEventListener("pointerup", endDrag);
      this.canvas.addEventListener("pointercancel", endDrag);
    }
    /**
     * Walks orthogonally from `from` toward `to` one grid cell at a time so fast mouse/touch drags stay crisp.
     */
    routeStepPath(from, to) {
      let cur = { ...from };
      let safety = 24;
      while ((cur.x !== to.x || cur.y !== to.y) && safety-- > 0) {
        const dx = to.x - cur.x;
        const dy = to.y - cur.y;
        const next = Math.abs(dx) >= Math.abs(dy) ? { x: cur.x + Math.sign(dx), y: cur.y } : { x: cur.x, y: cur.y + Math.sign(dy) };
        const ok = this.tryRouteStep(cur, next);
        if (!ok) {
          if (dx !== 0 && dy !== 0) {
            const alt = Math.abs(dx) >= Math.abs(dy) ? { x: cur.x, y: cur.y + Math.sign(dy) } : { x: cur.x + Math.sign(dx), y: cur.y };
            if (this.tryRouteStep(cur, alt)) {
              cur = alt;
              this.routingTip = { ...cur };
              continue;
            }
          }
          break;
        }
        cur = next;
        this.routingTip = { ...cur };
      }
    }
    tryRouteStep(a, b) {
      if (!this.activeNetId) return false;
      const netId = this.activeNetId;
      if (isBlockedCell(this.currentLevel, b.x, b.y)) {
        return false;
      }
      const targetPad = getPadAt(this.currentLevel, b.x, b.y);
      if (targetPad && targetPad.netId !== netId) {
        this.triggerShortCircuit(b.x, b.y, "\u26A1 SHORT CIRCUIT!");
        return false;
      }
      const viaAtB = this.board.vias.find((v) => v.x === b.x && v.y === b.y);
      if (viaAtB && viaAtB.netId !== netId) {
        this.triggerShortCircuit(b.x, b.y, "\u26A1 VIA SHORT!");
        return false;
      }
      const occNet = getCellNetOnLayer(
        this.currentLevel,
        this.board,
        b.x,
        b.y,
        this.activeLayer
      );
      if (occNet && occNet !== netId) {
        this.triggerShortCircuit(b.x, b.y, "\u26A1 SHORT CIRCUIT!");
        return false;
      }
      const candidate = {
        ax: a.x,
        ay: a.y,
        bx: b.x,
        by: b.y,
        layer: this.activeLayer,
        netId,
        width: this.activeWidth
      };
      const existingIdx = this.board.segments.findIndex(
        (s) => sameSegment(s, candidate)
      );
      if (existingIdx >= 0) {
        const existing = this.board.segments[existingIdx];
        if (existing.width !== this.activeWidth && this.activeWidth === "power") {
          if (!this.lastRouteHistoryPushed) {
            this.pushUndo();
            this.lastRouteHistoryPushed = true;
          }
          existing.width = "power";
          this.sound.playTraceStep();
          this.recomputeLiveDrc();
          return true;
        }
        if (existingIdx === this.board.segments.length - 1) {
          this.board.segments.pop();
          this.sound.playErase();
          this.recomputeLiveDrc();
          return true;
        }
        return true;
      }
      if (!this.lastRouteHistoryPushed) {
        this.pushUndo();
        this.lastRouteHistoryPushed = true;
      }
      const prevConnected = this.liveDrc.connectedNets;
      this.board.segments.push(candidate);
      this.recomputeLiveDrc();
      if (this.liveDrc.connectedNets > prevConnected) {
        this.sound.playNetConnect();
        navigator.vibrate?.(18);
      } else {
        this.sound.playTraceStep();
      }
      return true;
    }
    tryPlaceViaAt(x, y) {
      if (!this.currentLevel.allowLayers) return false;
      if (isBlockedCell(this.currentLevel, x, y)) return false;
      if (getPadAt(this.currentLevel, x, y)) {
        this.toggleLayer();
        return true;
      }
      const netTop = getCellNetOnLayer(this.currentLevel, this.board, x, y, "top");
      const netBot = getCellNetOnLayer(this.currentLevel, this.board, x, y, "bottom");
      if (netTop && netBot && netTop !== netBot) {
        this.triggerShortCircuit(x, y, "\u26A1 LAYER CONFLICT!");
        return false;
      }
      const netId = this.activeNetId ?? netTop ?? netBot;
      if (!netId) {
        this.drcBannerOverride = {
          kind: "warn",
          badge: "VIA TIP",
          text: "Place a Via directly on top of an existing copper trace to hop to the other layer!"
        };
        this.updateHud();
        return false;
      }
      if (netTop && netTop !== netId || netBot && netBot !== netId) {
        this.triggerShortCircuit(x, y, "\u26A1 VIA SHORT!");
        return false;
      }
      const existingVia = this.board.vias.find((v) => v.x === x && v.y === y);
      if (!existingVia) {
        this.pushUndo();
        this.board.vias.push({
          x,
          y,
          netId,
          width: this.activeWidth
        });
      } else if (this.activeWidth === "power") {
        existingVia.width = "power";
      }
      this.activeLayer = this.activeLayer === "top" ? "bottom" : "top";
      this.activeTool = "route";
      this.sound.playViaDrill();
      navigator.vibrate?.(14);
      this.recomputeLiveDrc();
      return true;
    }
    eraseAt(x, y, recordUndo) {
      const beforeSegs = this.board.segments.length;
      const beforeVias = this.board.vias.length;
      const hasActiveLayerSeg = this.board.segments.some(
        (s) => s.layer === this.activeLayer && (s.ax === x && s.ay === y || s.bx === x && s.by === y)
      );
      const nextSegs = this.board.segments.filter((s) => {
        const touches = s.ax === x && s.ay === y || s.bx === x && s.by === y;
        if (!touches) return true;
        if (hasActiveLayerSeg) return s.layer !== this.activeLayer;
        return false;
      });
      const nextVias = this.board.vias.filter((v) => !(v.x === x && v.y === y));
      if (nextSegs.length !== beforeSegs || nextVias.length !== beforeVias) {
        if (recordUndo) this.pushUndo();
        this.board.segments = nextSegs;
        this.board.vias = nextVias;
        this.fabPassAge = -1;
        this.drcBannerOverride = null;
        this.sound.playErase();
        this.recomputeLiveDrc();
      }
    }
    triggerShortCircuit(x, y, text) {
      this.sound.playShortCircuit();
      navigator.vibrate?.([20, 30, 20]);
      this.sparks.push({
        x,
        y,
        text,
        age: 0,
        duration: 1.05,
        seed: Math.random() * 10
      });
      this.drcBannerOverride = {
        kind: "error",
        badge: "SHORT CIRCUIT",
        text: this.currentLevel.allowLayers ? "Two different signals cannot touch on the same layer! Use a Via (V) to cross on the Bottom-Blue layer." : "Two different signals cannot cross on the same copper layer! Route around the other trace."
      };
      this.updateHud();
    }
    toggleLayer() {
      if (!this.currentLevel.allowLayers) return;
      this.setLayer(this.activeLayer === "top" ? "bottom" : "top");
    }
    setLayer(layer) {
      if (!this.currentLevel.allowLayers && layer === "bottom") return;
      this.activeLayer = layer;
      if (this.activeTool === "erase") this.activeTool = "route";
      this.sound.playLayerFlip(layer);
      this.updateHud();
    }
    toggleWidth() {
      if (!this.currentLevel.allowPowerWidth) return;
      this.activeWidth = this.activeWidth === "signal" ? "power" : "signal";
      if (this.activeTool === "erase") this.activeTool = "route";
      this.sound.playPadClick();
      this.updateHud();
    }
    pushUndo() {
      this.undoStack.push(cloneBoard(this.board));
      if (this.undoStack.length > 40) {
        this.undoStack.shift();
      }
    }
    undo() {
      const prev = this.undoStack.pop();
      if (!prev) return;
      this.board = prev;
      this.fabPassAge = -1;
      this.drcBannerOverride = null;
      this.drcHighlightCells = [];
      this.sound.playErase();
      this.recomputeLiveDrc();
    }
    recomputeLiveDrc() {
      this.liveDrc = evaluateDrc(this.currentLevel, this.board);
      this.updateHud();
      this.syncHandleState();
    }
    runFullDrc() {
      const result = evaluateDrc(this.currentLevel, this.board);
      this.liveDrc = result;
      if (result.passed) {
        this.fabPassAge = 0;
        this.drcHighlightCells = [];
        this.sound.playDrcPass();
        navigator.vibrate?.([20, 40, 30]);
        if (!this.save.completedLevels.includes(this.currentLevel.id)) {
          this.save.completedLevels.push(this.currentLevel.id);
          this.save.score += 100;
        }
        if (this.levelIndex + 1 > this.save.unlockedLevel && this.levelIndex + 1 < LEVELS.length) {
          this.save.unlockedLevel = this.levelIndex + 1;
        }
        this.persistSave();
        this.drcBannerOverride = {
          kind: "pass",
          badge: "DRC PASSED",
          text: this.levelIndex < LEVELS.length - 1 ? `Board ${this.currentLevel.id} fabricated with 0 errors! Click "Next Board \u2192" to continue.` : 'All 5 PCBs fabricated cleanly! Click "Finish Lab" to claim your certificate.'
        };
      } else {
        this.fabPassAge = -1;
        this.sound.playDrcFail();
        const firstIssue = result.issues[0];
        this.drcHighlightCells = firstIssue ? firstIssue.cells : [];
        this.drcHighlightAge = 0;
        this.drcBannerOverride = {
          kind: "error",
          badge: "DRC FAILED",
          text: firstIssue ? `${firstIssue.title} \u2014 ${firstIssue.message}` : "Check your traces and try again."
        };
      }
      this.updateHud();
      this.syncHandleState();
      return result;
    }
    advanceAfterPass() {
      if (this.levelIndex < LEVELS.length - 1) {
        this.loadLevel(this.levelIndex + 1, true);
      } else {
        this.screen = "gameover";
        document.getElementById("victory-score-text").textContent = `Engineering Score: ${this.save.score} \u2022 ${this.save.completedLevels.length}/${LEVELS.length} Boards Fabricated`;
        this.elVictoryOverlay.classList.remove("hidden");
        this.syncHandleState();
      }
    }
    loadLevel(index, showConceptIfNew) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.board = { segments: [], vias: [] };
      this.undoStack = [];
      this.activeLayer = "top";
      this.activeWidth = "signal";
      this.activeTool = "route";
      this.activeNetId = null;
      this.selectedNetFilter = null;
      this.sparks = [];
      this.drcHighlightCells = [];
      this.drcHighlightAge = 99;
      this.drcBannerOverride = null;
      this.fabPassAge = -1;
      this.handleResize();
      this.recomputeLiveDrc();
      if (showConceptIfNew && this.screen === "playing") {
        this.maybeShowLevelConcept(this.currentLevel);
      }
    }
    maybeShowLevelConcept(level) {
      if (!level.unlockConcept) return;
      if (this.save.seenConcepts.includes(level.unlockConcept)) return;
      this.save.seenConcepts.push(level.unlockConcept);
      this.persistSave();
      this.showConceptModal(level.unlockConcept);
    }
    showConceptModal(id) {
      const info = CONCEPTS[id];
      document.getElementById("concept-badge").textContent = info.badge;
      document.getElementById("concept-title").textContent = info.title;
      document.getElementById("concept-summary").textContent = info.summary;
      document.getElementById("concept-analogy").textContent = info.analogy;
      document.getElementById("concept-tip").textContent = `Tip: ${info.tip}`;
      this.elConceptOverlay.classList.remove("hidden");
    }
    updateHud() {
      const level = this.currentLevel;
      this.elLevelKicker.textContent = `BOARD ${level.id} / ${LEVELS.length}`;
      this.elLevelName.textContent = level.title;
      this.elBtnPrev.disabled = this.levelIndex <= 0;
      this.elBtnNext.disabled = this.levelIndex >= LEVELS.length - 1;
      this.elNetChips.innerHTML = "";
      for (const net of level.nets) {
        const hasIssue = this.liveDrc.issues.some(
          (iss) => iss.category === "connectivity" && iss.netId === net.id
        );
        const isConnected = !hasIssue;
        const chip = document.createElement("button");
        chip.className = `net-chip${isConnected ? " connected" : ""}${this.selectedNetFilter === net.id || this.activeNetId === net.id ? " active" : ""}`;
        const icon = net.kind === "power" ? "\u26A1" : net.kind === "clock" ? "\u3030" : net.kind === "analog" ? "\u25CE" : "";
        chip.innerHTML = `<span class="net-dot" style="background:${net.badgeColor}"></span><span>${icon}${net.id}${isConnected ? " \u2713" : ""}</span>`;
        chip.title = `${net.label} (${net.kind})`;
        chip.addEventListener("click", () => {
          this.sound.playPadClick();
          this.selectedNetFilter = this.selectedNetFilter === net.id ? null : net.id;
          this.updateHud();
        });
        this.elNetChips.appendChild(chip);
      }
      this.elBtnLayer.disabled = false;
      this.elBtnLayer.classList.toggle("layer-top", this.activeLayer === "top");
      this.elBtnLayer.classList.toggle("layer-bottom", this.activeLayer === "bottom");
      this.elBtnLayer.classList.toggle("active", this.activeTool === "route");
      this.elLayerSwatch.style.background = this.activeLayer === "top" ? "#E5484D" : "#3B82F6";
      this.elLayerLabel.textContent = this.activeLayer === "top" ? "Top (Red)" : "Bottom (Blue)";
      this.elBtnWidth.disabled = !level.allowPowerWidth;
      this.elBtnWidth.classList.toggle(
        "width-power",
        this.activeWidth === "power"
      );
      this.elBtnWidth.classList.toggle("active", this.activeWidth === "power");
      this.elWidthLabel.textContent = this.activeWidth === "power" ? "\u26A1 2x Power" : "1x Signal";
      this.elBtnVia.disabled = !level.allowLayers;
      this.elBtnVia.classList.toggle("active", this.activeTool === "via");
      this.elBtnErase.classList.toggle("erase-active", this.activeTool === "erase");
      this.elBtnUndo.disabled = this.undoStack.length === 0;
      if (this.fabPassAge >= 0) {
        this.elDrcBtnLabel.textContent = this.levelIndex < LEVELS.length - 1 ? "Next Board \u2192" : "\u2605 Finish Lab";
      } else {
        this.elDrcBtnLabel.textContent = "\u2713 Run DRC & Fabricate";
      }
      this.elHintBar.classList.remove("warn", "error", "pass");
      if (this.drcBannerOverride) {
        this.elHintBar.classList.add(this.drcBannerOverride.kind);
        this.elHintBadge.textContent = this.drcBannerOverride.badge;
        this.elHintText.textContent = this.drcBannerOverride.text;
      } else if (this.liveDrc.overheatedSegments.length > 0) {
        this.elHintBar.classList.add("warn");
        this.elHintBadge.textContent = "THERMAL";
        this.elHintText.textContent = "Narrow power trace overheating! Switch to \u26A1 2x Power (W) and trace over it to widen.";
      } else if (this.liveDrc.crosstalkPairs.length > 0) {
        this.elHintBar.classList.add("warn");
        this.elHintBadge.textContent = "CROSSTALK";
        this.elHintText.textContent = "Clock (CLK) is leaking noise into Analog Sensor (ANALOG_IN)! Leave 1 empty square between them.";
      } else {
        const tut = getTutorialHint(
          level,
          this.board,
          this.liveDrc,
          this.fabPassAge >= 0,
          this.isCoarsePointer
        );
        this.elHintBadge.textContent = level.id === 1 ? "TUTORIAL" : "MISSION";
        this.elHintText.textContent = tut ?? level.briefing;
      }
    }
    handleResize() {
      const rect = this.boardWrap.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.renderer.resize(rect.width, rect.height, this.currentLevel);
      }
    }
    stepSimulation(dt) {
      if (this.paused) return;
      this.time += dt;
      this.drcHighlightAge += dt;
      if (this.fabPassAge >= 0) {
        this.fabPassAge += dt;
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        this.sparks[i].age += dt;
        if (this.sparks[i].age >= this.sparks[i].duration) {
          this.sparks.splice(i, 1);
        }
      }
    }
    renderFrame() {
      this.renderer.render({
        level: this.currentLevel,
        board: this.board,
        liveDrc: this.liveDrc,
        activeLayer: this.activeLayer,
        activeWidth: this.activeWidth,
        activeTool: this.activeTool,
        activeNetId: this.activeNetId ?? this.selectedNetFilter,
        hoverCell: this.hoverCell,
        routingTip: this.routingTip,
        sparks: this.sparks,
        drcHighlightCells: this.drcHighlightCells,
        drcHighlightAge: this.drcHighlightAge,
        fabPassAge: this.fabPassAge,
        time: this.time
      });
    }
    loop(nowMs) {
      const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastRafMs) / 1e3));
      this.lastRafMs = nowMs;
      this.stepSimulation(dt);
      this.renderFrame();
      requestAnimationFrame((t) => this.loop(t));
    }
    registerWindowHandle() {
      window.game = {
        state: {
          screen: this.screen,
          score: this.save.score,
          lives: 3,
          levelIndex: this.levelIndex,
          levelTitle: this.currentLevel.title,
          activeLayer: this.activeLayer,
          activeWidth: this.activeWidth,
          activeTool: this.activeTool,
          connectedNets: this.liveDrc.connectedNets,
          totalNets: this.liveDrc.totalNets,
          drcPassed: this.fabPassAge >= 0,
          player: { x: 0, y: 0 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
          this.renderFrame();
          this.syncHandleState();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        selectLevel: (index) => {
          this.loadLevel(index, false);
        },
        runDrc: () => this.runFullDrc()
      };
    }
    syncHandleState() {
      if (!window.game) return;
      window.game.state.screen = this.screen;
      window.game.state.score = this.save.score;
      window.game.state.levelIndex = this.levelIndex;
      window.game.state.levelTitle = this.currentLevel.title;
      window.game.state.activeLayer = this.activeLayer;
      window.game.state.activeWidth = this.activeWidth;
      window.game.state.activeTool = this.activeTool;
      window.game.state.connectedNets = this.liveDrc.connectedNets;
      window.game.state.totalNets = this.liveDrc.totalNets;
      window.game.state.drcPassed = this.fabPassAge >= 0;
      window.game.state.player = this.hoverCell ? { x: this.hoverCell.x, y: this.hoverCell.y } : { x: 0, y: 0 };
    }
  };
  var app = new CopperTraceCrafter();
  app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vc3JjL2RyYy50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBMYXllciB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgU291bmRFbmdpbmUge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHN0ZXBDb3VudGVyID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2NvcHBlcl90cmFjZV9jcmFmdGVyX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMjUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2JnbS5tcDMnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmJnbUxvYWRlZCA9IHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSBmYWxzZTtcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICh0aGlzLmJnbUxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiB0aGlzLmJnbUxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yNCwgZmFkZU1zOiA0MDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdHgoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm4gbnVsbDtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBvdXQgfTtcbiAgfVxuXG4gIHBsYXlQYWRDbGljaygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBnO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDY2MCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoOTgwLCBub3cgKyAwLjA1NSk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjIsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDgpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDg1KTtcbiAgfVxuXG4gIHBsYXlUcmFjZVN0ZXAoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gZztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgdGhpcy5zdGVwQ291bnRlciA9ICh0aGlzLnN0ZXBDb3VudGVyICsgMSkgJSA2O1xuICAgIGNvbnN0IGZyZXEgPSA0MjAgKyB0aGlzLnN0ZXBDb3VudGVyICogMzI7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGZyZXEgKiAxLjE4LCBub3cgKyAwLjAzKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMiwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNDUpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDUpO1xuICB9XG5cbiAgcGxheU5ldENvbm5lY3QoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gZztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA3ODMuOTldO1xuICAgIG5vdGVzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdCA9IG5vdyArIGlkeCAqIDAuMDc7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGYsIHQpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMiwgdCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMTYpO1xuICAgICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjE3KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlWaWFEcmlsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBnO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAvLyBNZXRhbGxpYyBjbGluayArIHNob3J0IGRyaWxsIGNoaXJwXG4gICAgY29uc3Qgb3NjMSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3Qgb3NjMiA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjMS50eXBlID0gJ3NxdWFyZSc7XG4gICAgb3NjMS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTQwMCwgbm93KTtcbiAgICBvc2MxLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDIyMDAsIG5vdyArIDAuMDQpO1xuICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjMi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjY1MCwgbm93KTtcbiAgICBvc2MyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE5NTAsIG5vdyArIDAuMTEpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjEyKTtcbiAgICBvc2MxLmNvbm5lY3QoZ2Fpbik7XG4gICAgb3NjMi5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYzEuc3RhcnQobm93KTtcbiAgICBvc2MyLnN0YXJ0KG5vdyk7XG4gICAgb3NjMS5zdG9wKG5vdyArIDAuMDUpO1xuICAgIG9zYzIuc3RvcChub3cgKyAwLjEyNSk7XG4gIH1cblxuICBwbGF5TGF5ZXJGbGlwKGxheWVyOiBMYXllcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghZykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGc7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgY29uc3Qgc3RhcnRGID0gbGF5ZXIgPT09ICd0b3AnID8gNDQwIDogNjIwO1xuICAgIGNvbnN0IGVuZEYgPSBsYXllciA9PT0gJ3RvcCcgPyA2MjAgOiA0NDA7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShzdGFydEYsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGVuZEYsIG5vdyArIDAuMDcpO1xuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE1LCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA4NSk7XG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wOSk7XG4gIH1cblxuICBwbGF5RXJhc2UoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gZztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDMyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTcwLCBub3cgKyAwLjA1NSk7XG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTQsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDYpO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDY1KTtcbiAgfVxuXG4gIHBsYXlTaG9ydENpcmN1aXQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gZztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBFbGVjdHJpYyB6YXAgc2F3dG9vdGggKyBub2lzZSBidXJzdFxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3Qgb3NjR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTgwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoOTIwLCBub3cgKyAwLjA0KTtcbiAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDExMCwgbm93ICsgMC4xNCk7XG4gICAgb3NjR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjQsIG5vdyk7XG4gICAgb3NjR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTYpO1xuICAgIG9zYy5jb25uZWN0KG9zY0dhaW4pO1xuICAgIG9zY0dhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMTcpO1xuXG4gICAgLy8gQ3JhY2tsZSBub2lzZVxuICAgIGNvbnN0IGJ1ZkxlbiA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjEyKTtcbiAgICBjb25zdCBidWYgPSBjdHguY3JlYXRlQnVmZmVyKDEsIGJ1ZkxlbiwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBidWYuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBidWZMZW47IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogKDEgLSBpIC8gYnVmTGVuKTtcbiAgICB9XG4gICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgbm9pc2UuYnVmZmVyID0gYnVmO1xuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdiYW5kcGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDI2MDA7XG4gICAgY29uc3QgbkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG5HYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yOCwgbm93KTtcbiAgICBuR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTIpO1xuICAgIG5vaXNlLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChuR2Fpbik7XG4gICAgbkdhaW4uY29ubmVjdChvdXQpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG4gIH1cblxuICBwbGF5RHJjUGFzcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWcpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBnO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBjaG9yZCA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjVdO1xuICAgIGNob3JkLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wODtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdCk7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC40Mik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDAuNDUpO1xuICAgIH0pO1xuICB9XG5cbiAgcGxheURyY0ZhaWwoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gZztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgbm90ZXMgPSBbMjMwLCAxNzVdO1xuICAgIG5vdGVzLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4xMztcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgdCk7XG4gICAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICAgIGZpbHRlci5mcmVxdWVuY3kudmFsdWUgPSA4MDA7XG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xOCwgdCk7XG4gICAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMTQpO1xuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4xNSk7XG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIENvbmNlcHRJbmZvIHtcbiAgaWQ6IENvbmNlcHRJZDtcbiAgYmFkZ2U6IHN0cmluZztcbiAgdGl0bGU6IHN0cmluZztcbiAgc3VtbWFyeTogc3RyaW5nO1xuICBhbmFsb2d5OiBzdHJpbmc7XG4gIHRpcDogc3RyaW5nO1xuICBhY2NlbnQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IENPTkNFUFRTOiBSZWNvcmQ8Q29uY2VwdElkLCBDb25jZXB0SW5mbz4gPSB7XG4gIHRyYWNlczoge1xuICAgIGlkOiAndHJhY2VzJyxcbiAgICBiYWRnZTogJ0ZVTkRBTUVOVEFMJyxcbiAgICB0aXRsZTogJ0NvcHBlciBUcmFjZXMgJiBHb2xkIFBhZHMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnQSBQcmludGVkIENpcmN1aXQgQm9hcmQgKFBDQikgcmVwbGFjZXMgdGFuZ2xlZCBsb29zZSB3aXJlcyB3aXRoIGZsYXQgY29wcGVyIHBhdGh3YXlzIGNhbGxlZCB0cmFjZXMgcHJpbnRlZCByaWdodCBvbnRvIGEgZmliZXJnbGFzcyBib2FyZC4gR29sZCBwYWRzIGFyZSB0aGUgbWV0YWwgY29ubmVjdGlvbiBwb2ludHMgd2hlcmUgZWxlY3Ryb25pYyBwYXJ0cyBhcmUgc29sZGVyZWQuJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ1RoaW5rIG9mIHRyYWNlcyBsaWtlIHBhaW50ZWQgcm9hZHMgb24gYSBtYXAsIGFuZCBnb2xkIHBhZHMgbGlrZSB0aGUgZHJpdmV3YXlzIG9mIGhvdXNlcy4gVHdvIGRpZmZlcmVudCBzaWduYWxzIGNhbm5vdCBzaGFyZSB0aGUgc2FtZSByb2FkIG9uIHRoZSBzYW1lIHNpZGVcdTIwMTR0aGF0IGNhdXNlcyBhIFNob3J0IENpcmN1aXQhJyxcbiAgICB0aXA6ICdEcmFnIGZyb20gYW55IGdvbGQgcGFkIHRvIGl0cyBtYXRjaGluZyBoaWdobGlnaHRlZCBwYWQgdG8gbGF5IGRvd24gY29wcGVyLicsXG4gICAgYWNjZW50OiAnI0U1NDg0RCcsXG4gIH0sXG4gIHZpYXM6IHtcbiAgICBpZDogJ3ZpYXMnLFxuICAgIGJhZGdlOiAnMi1MQVlFUiBST1VUSU5HJyxcbiAgICB0aXRsZTogJ1R3byBMYXllcnMgJiBWaWEgSG9sZXMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnUmVhbCBjaXJjdWl0IGJvYXJkcyBoYXZlIGNvcHBlciBvbiBib3RoIHRoZSBUb3AgKFJlZCkgYW5kIEJvdHRvbSAoQmx1ZSkgc2lkZXMhIEEgVmlhIGlzIGEgdGlueSBnb2xkLXBsYXRlZCBkcmlsbCBob2xlIHRoYXQgY2FycmllcyBlbGVjdHJpY2l0eSBzdHJhaWdodCB0aHJvdWdoIHRoZSBib2FyZCBmcm9tIG9uZSBzaWRlIHRvIHRoZSBvdGhlci4nLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnQSBWaWEgd29ya3MgbGlrZSBhIGhpZ2h3YXkgb3ZlcnBhc3Mgb3IgdHVubmVsXHUyMDE0aXQgbGV0cyBhIFJlZCB0cmFjZSBjcm9zcyBzYWZlbHkgb3ZlciBhIEJsdWUgdHJhY2Ugd2l0aG91dCB0b3VjaGluZyBvciBzaG9ydGluZyBvdXQhJyxcbiAgICB0aXA6ICdQcmVzcyBUYWIgLyBTcGFjZSB0byBmbGlwIGxheWVycywgb3IgdGFwIFZpYSAoVikgdG8gZHJpbGwgYSBob2xlIGFuZCBob3AgdG8gdGhlIG90aGVyIHNpZGUuJyxcbiAgICBhY2NlbnQ6ICcjM0I4MkY2JyxcbiAgfSxcbiAgcG93ZXI6IHtcbiAgICBpZDogJ3Bvd2VyJyxcbiAgICBiYWRnZTogJ1RIRVJNQUwgU0FGRVRZJyxcbiAgICB0aXRsZTogJ1dpZGUgUG93ZXIgUmFpbHMnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnUG93ZXIgbGluZXMgKGxpa2UgNVZfUFdSIG9yIDNWM19QV1IpIGNhcnJ5IG11Y2ggbW9yZSBlbGVjdHJpY2FsIGN1cnJlbnQgdGhhbiB0aW55IGRhdGEgc2lnbmFscy4gUHVzaGluZyBoZWF2eSBjdXJyZW50IHRocm91Z2ggYSBza2lubnkgdHJhY2UgY3JlYXRlcyBlbGVjdHJpY2FsIHJlc2lzdGFuY2UgYW5kIGhlYXQhJyxcbiAgICBhbmFsb2d5OlxuICAgICAgJ0p1c3QgbGlrZSBhIGZpcmUgaG9zZSBuZWVkcyBhIHdpZGVyIHBpcGUgdGhhbiBhIGdhcmRlbiBzcHJpbmtsZXIsIGhpZ2gtY3VycmVudCBwb3dlciByYWlscyBuZWVkIFdpZGUgKDJ4KSBjb3BwZXIgdHJhY2VzIHNvIHRoZXkgc3RheSBjb29sIGFuZCBzYWZlLicsXG4gICAgdGlwOiAnU3dpdGNoIHRvIFdpZGUgUG93ZXIgbW9kZSAoVykgYmVmb3JlIHJvdXRpbmcgeWVsbG93IGxpZ2h0bmluZy1ib2x0IHBvd2VyIG5ldHNcdTIwMTRvciB0cmFjZSByaWdodCBvdmVyIGEgbmFycm93IGxpbmUgdG8gd2lkZW4gaXQhJyxcbiAgICBhY2NlbnQ6ICcjRjU5RTBCJyxcbiAgfSxcbiAgY3Jvc3N0YWxrOiB7XG4gICAgaWQ6ICdjcm9zc3RhbGsnLFxuICAgIGJhZGdlOiAnU0lHTkFMIElOVEVHUklUWScsXG4gICAgdGl0bGU6ICdDcm9zc3RhbGsgJiBJbnRlcmZlcmVuY2UgKEVNSSknLFxuICAgIHN1bW1hcnk6XG4gICAgICAnRmFzdC1wdWxzaW5nIENsb2NrIChDTEspIHRyYWNlcyBhY3QgbGlrZSB0aW55IHJhZGlvIGFudGVubmFzLiBJZiBhIG5vaXN5IENsb2NrIHRyYWNlIHJ1bnMgcmlnaHQgYWxvbmdzaWRlIGEgZGVsaWNhdGUgQW5hbG9nIFNlbnNvciB0cmFjZSwgaXRzIGludmlzaWJsZSBlbGVjdHJvbWFnbmV0aWMgd2F2ZXMgbGVhayBhY3Jvc3MgYW5kIHNjcmFtYmxlIHRoZSBzZW5zb3IgcmVhZGluZyEnLFxuICAgIGFuYWxvZ3k6XG4gICAgICAnSW1hZ2luZSB0cnlpbmcgdG8gbGlzdGVuIHRvIGEgcXVpZXQgd2hpc3BlciAoQW5hbG9nIFNlbnNvcikgd2hpbGUgc3RhbmRpbmcgcmlnaHQgbmV4dCB0byBhIGJvb21pbmcgZHJ1bSAoSGlnaC1TcGVlZCBDbG9jaykuIFB1dHRpbmcgc3BhY2UgYmV0d2VlbiB0aGVtIGtlZXBzIHRoZSBzaWduYWwgY3J5c3RhbCBjbGVhci4nLFxuICAgIHRpcDogJ0xlYXZlIGF0IGxlYXN0IDEgZW1wdHkgZ3JpZCBzcXVhcmUgYmV0d2VlbiBDbG9jayAoQ0xLKSBhbmQgQW5hbG9nIChBTkFMT0dfSU4pIHRyYWNlcy4nLFxuICAgIGFjY2VudDogJyNBODU1RjcnLFxuICB9LFxuICBkcmM6IHtcbiAgICBpZDogJ2RyYycsXG4gICAgYmFkZ2U6ICdGQUJSSUNBVElPTiBHQVRFJyxcbiAgICB0aXRsZTogJ0Rlc2lnbiBSdWxlIENoZWNrIChEUkMpJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0JlZm9yZSBhIHJlYWwgZmFjdG9yeSBldGNoZXMgY29wcGVyIG9udG8gZmliZXJnbGFzcywgZW5naW5lZXJzIHJ1biBhbiBhdXRvbWF0ZWQgRGVzaWduIFJ1bGUgQ2hlY2sgKERSQykuIEl0IGluc3BlY3RzIGV2ZXJ5IHNpbmdsZSB0cmFjZSBmb3IgbWlzc2luZyBsaW5rcywgc2hvcnQgY2lyY3VpdHMsIG92ZXJoZWF0aW5nIHdpcmVzLCBhbmQgbm9pc3kgY3Jvc3N0YWxrLicsXG4gICAgYW5hbG9neTpcbiAgICAgICdEUkMgaXMgbGlrZSBzcGVsbGNoZWNrIGFuZCBhIHNhZmV0eSBpbnNwZWN0b3IgY29tYmluZWRcdTIwMTRjYXRjaGluZyBtaXN0YWtlcyBvbiBzY3JlZW4gYmVmb3JlIGJ1aWxkaW5nIHRoZSByZWFsIGhhcmR3YXJlIScsXG4gICAgdGlwOiAnQ2xpY2sgXCJSdW4gRFJDICYgRmFicmljYXRlXCIgYW55dGltZSB0byBpbnNwZWN0IHlvdXIgYm9hcmQgYW5kIGhpZ2hsaWdodCBhbnkgZml4ZXMgbmVlZGVkLicsXG4gICAgYWNjZW50OiAnIzEwQjk4MScsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVF9PUkRFUjogQ29uY2VwdElkW10gPSBbXG4gICd0cmFjZXMnLFxuICAndmlhcycsXG4gICdwb3dlcicsXG4gICdjcm9zc3RhbGsnLFxuICAnZHJjJyxcbl07XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCb2FyZFN0YXRlLFxuICBEcmNJc3N1ZSxcbiAgRHJjUmVzdWx0LFxuICBHcmlkUG9zLFxuICBMYXllcixcbiAgTGV2ZWxEZWYsXG4gIFBhZERlZixcbiAgU2VnbWVudCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBjZWxsS2V5KHg6IG51bWJlciwgeTogbnVtYmVyKTogc3RyaW5nIHtcbiAgcmV0dXJuIGAke3h9LCR7eX1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gbGF5ZXJDZWxsS2V5KHg6IG51bWJlciwgeTogbnVtYmVyLCBsYXllcjogTGF5ZXIpOiBzdHJpbmcge1xuICByZXR1cm4gYCR7eH0sJHt5fToke2xheWVyfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRBbGxQYWRzKGxldmVsOiBMZXZlbERlZik6IE1hcDxzdHJpbmcsIFBhZERlZj4ge1xuICBjb25zdCBtYXAgPSBuZXcgTWFwPHN0cmluZywgUGFkRGVmPigpO1xuICBmb3IgKGNvbnN0IGNvbXAgb2YgbGV2ZWwuY29tcG9uZW50cykge1xuICAgIGZvciAoY29uc3QgcGFkIG9mIGNvbXAucGFkcykge1xuICAgICAgbWFwLnNldChwYWQuaWQsIHBhZCk7XG4gICAgfVxuICB9XG4gIHJldHVybiBtYXA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQYWRBdChsZXZlbDogTGV2ZWxEZWYsIHg6IG51bWJlciwgeTogbnVtYmVyKTogUGFkRGVmIHwgbnVsbCB7XG4gIGZvciAoY29uc3QgY29tcCBvZiBsZXZlbC5jb21wb25lbnRzKSB7XG4gICAgZm9yIChjb25zdCBwYWQgb2YgY29tcC5wYWRzKSB7XG4gICAgICBpZiAocGFkLnggPT09IHggJiYgcGFkLnkgPT09IHkpIHJldHVybiBwYWQ7XG4gICAgfVxuICB9XG4gIHJldHVybiBudWxsO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNLZWVwb3V0KGxldmVsOiBMZXZlbERlZiwgeDogbnVtYmVyLCB5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgcmV0dXJuIGxldmVsLmtlZXBvdXRzLnNvbWUoKGspID0+IGsueCA9PT0geCAmJiBrLnkgPT09IHkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNCbG9ja2VkQ2VsbChsZXZlbDogTGV2ZWxEZWYsIHg6IG51bWJlciwgeTogbnVtYmVyKTogYm9vbGVhbiB7XG4gIGlmICh4IDwgMCB8fCB5IDwgMCB8fCB4ID49IGxldmVsLmNvbHMgfHwgeSA+PSBsZXZlbC5yb3dzKSByZXR1cm4gdHJ1ZTtcbiAgaWYgKGlzS2VlcG91dChsZXZlbCwgeCwgeSkpIHJldHVybiB0cnVlO1xuICAvLyBQYWRzIGFyZSB2YWxpZCBlbmRwb2ludHMgZXZlbiBpbnNpZGUgYSBjb21wb25lbnQgYm91bmRpbmcgYm94XG4gIGlmIChnZXRQYWRBdChsZXZlbCwgeCwgeSkpIHJldHVybiBmYWxzZTtcbiAgZm9yIChjb25zdCBjb21wIG9mIGxldmVsLmNvbXBvbmVudHMpIHtcbiAgICBpZiAoeCA+PSBjb21wLnggJiYgeCA8IGNvbXAueCArIGNvbXAudyAmJiB5ID49IGNvbXAueSAmJiB5IDwgY29tcC55ICsgY29tcC5oKSB7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGZhbHNlO1xufVxuXG4vKipcbiAqIFJldHVybnMgdGhlIG5ldElkIG9jY3VweWluZyAoeCwgeSkgb24gYGxheWVyYCB2aWEgc2VnbWVudHMsIHZpYXMsIG9yIHBhZHMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRDZWxsTmV0T25MYXllcihcbiAgbGV2ZWw6IExldmVsRGVmLFxuICBib2FyZDogQm9hcmRTdGF0ZSxcbiAgeDogbnVtYmVyLFxuICB5OiBudW1iZXIsXG4gIGxheWVyOiBMYXllcixcbik6IHN0cmluZyB8IG51bGwge1xuICBjb25zdCBwYWQgPSBnZXRQYWRBdChsZXZlbCwgeCwgeSk7XG4gIGlmIChwYWQpIHJldHVybiBwYWQubmV0SWQ7XG4gIGZvciAoY29uc3QgdiBvZiBib2FyZC52aWFzKSB7XG4gICAgaWYgKHYueCA9PT0geCAmJiB2LnkgPT09IHkpIHJldHVybiB2Lm5ldElkO1xuICB9XG4gIGZvciAoY29uc3QgcyBvZiBib2FyZC5zZWdtZW50cykge1xuICAgIGlmIChzLmxheWVyICE9PSBsYXllcikgY29udGludWU7XG4gICAgaWYgKChzLmF4ID09PSB4ICYmIHMuYXkgPT09IHkpIHx8IChzLmJ4ID09PSB4ICYmIHMuYnkgPT09IHkpKSB7XG4gICAgICByZXR1cm4gcy5uZXRJZDtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIG51bGw7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRBbnlOZXRBdENlbGwoXG4gIGxldmVsOiBMZXZlbERlZixcbiAgYm9hcmQ6IEJvYXJkU3RhdGUsXG4gIHg6IG51bWJlcixcbiAgeTogbnVtYmVyLFxuKTogc3RyaW5nIHwgbnVsbCB7XG4gIHJldHVybiAoXG4gICAgZ2V0Q2VsbE5ldE9uTGF5ZXIobGV2ZWwsIGJvYXJkLCB4LCB5LCAndG9wJykgPz9cbiAgICBnZXRDZWxsTmV0T25MYXllcihsZXZlbCwgYm9hcmQsIHgsIHksICdib3R0b20nKVxuICApO1xufVxuXG4vKipcbiAqIFJ1bnMgZnVsbCBhdXRvbWF0ZWQgRGVzaWduIFJ1bGUgQ2hlY2sgKERSQykgb24gdGhlIGN1cnJlbnQgYm9hcmQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZURyYyhsZXZlbDogTGV2ZWxEZWYsIGJvYXJkOiBCb2FyZFN0YXRlKTogRHJjUmVzdWx0IHtcbiAgY29uc3QgaXNzdWVzOiBEcmNJc3N1ZVtdID0gW107XG4gIGNvbnN0IHBhZHNCeUlkID0gZ2V0QWxsUGFkcyhsZXZlbCk7XG4gIGNvbnN0IG5ldEJ5SWQgPSBuZXcgTWFwKGxldmVsLm5ldHMubWFwKChuKSA9PiBbbi5pZCwgbl0pKTtcblxuICAvLyAxLiBDb25uZWN0aXZpdHkgQ2hlY2sgKEJGUyBwZXIgbmV0IGFjcm9zcyBzZWdtZW50cywgdmlhcywgYW5kIHRocm91Z2gtaG9sZSBwYWRzKVxuICBsZXQgY29ubmVjdGVkTmV0cyA9IDA7XG4gIGNvbnN0IHVuY29ubmVjdGVkUGFkczogR3JpZFBvc1tdID0gW107XG5cbiAgZm9yIChjb25zdCBuZXQgb2YgbGV2ZWwubmV0cykge1xuICAgIGNvbnN0IG5ldFBhZHMgPSBuZXQucGFkSWRzXG4gICAgICAubWFwKChpZCkgPT4gcGFkc0J5SWQuZ2V0KGlkKSlcbiAgICAgIC5maWx0ZXIoKHApOiBwIGlzIFBhZERlZiA9PiBCb29sZWFuKHApKTtcbiAgICBpZiAobmV0UGFkcy5sZW5ndGggPCAyKSB7XG4gICAgICBjb25uZWN0ZWROZXRzKys7XG4gICAgICBjb250aW51ZTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBhZGphY2VuY3kgbGlzdCBvZiAoeCwgeSwgbGF5ZXIpIG5vZGVzIGZvciB0aGlzIG5ldFxuICAgIGNvbnN0IGFkaiA9IG5ldyBNYXA8c3RyaW5nLCBzdHJpbmdbXT4oKTtcbiAgICBjb25zdCBhZGRFZGdlID0gKHU6IHN0cmluZywgdjogc3RyaW5nKSA9PiB7XG4gICAgICBsZXQgbGlzdFUgPSBhZGouZ2V0KHUpO1xuICAgICAgaWYgKCFsaXN0VSkge1xuICAgICAgICBsaXN0VSA9IFtdO1xuICAgICAgICBhZGouc2V0KHUsIGxpc3RVKTtcbiAgICAgIH1cbiAgICAgIGxpc3RVLnB1c2godik7XG4gICAgICBsZXQgbGlzdFYgPSBhZGouZ2V0KHYpO1xuICAgICAgaWYgKCFsaXN0Vikge1xuICAgICAgICBsaXN0ViA9IFtdO1xuICAgICAgICBhZGouc2V0KHYsIGxpc3RWKTtcbiAgICAgIH1cbiAgICAgIGxpc3RWLnB1c2godSk7XG4gICAgfTtcblxuICAgIGZvciAoY29uc3Qgc2VnIG9mIGJvYXJkLnNlZ21lbnRzKSB7XG4gICAgICBpZiAoc2VnLm5ldElkICE9PSBuZXQuaWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgdSA9IGxheWVyQ2VsbEtleShzZWcuYXgsIHNlZy5heSwgc2VnLmxheWVyKTtcbiAgICAgIGNvbnN0IHYgPSBsYXllckNlbGxLZXkoc2VnLmJ4LCBzZWcuYnksIHNlZy5sYXllcik7XG4gICAgICBhZGRFZGdlKHUsIHYpO1xuICAgIH1cblxuICAgIC8vIFZpYXMgYnJpZGdlIHRvcCA8LT4gYm90dG9tXG4gICAgZm9yIChjb25zdCB2aWEgb2YgYm9hcmQudmlhcykge1xuICAgICAgaWYgKHZpYS5uZXRJZCAhPT0gbmV0LmlkKSBjb250aW51ZTtcbiAgICAgIGFkZEVkZ2UoXG4gICAgICAgIGxheWVyQ2VsbEtleSh2aWEueCwgdmlhLnksICd0b3AnKSxcbiAgICAgICAgbGF5ZXJDZWxsS2V5KHZpYS54LCB2aWEueSwgJ2JvdHRvbScpLFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBUaHJvdWdoLWhvbGUgcGFkcyBicmlkZ2UgdG9wIDwtPiBib3R0b21cbiAgICBmb3IgKGNvbnN0IHBhZCBvZiBuZXRQYWRzKSB7XG4gICAgICBhZGRFZGdlKFxuICAgICAgICBsYXllckNlbGxLZXkocGFkLngsIHBhZC55LCAndG9wJyksXG4gICAgICAgIGxheWVyQ2VsbEtleShwYWQueCwgcGFkLnksICdib3R0b20nKSxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RhcnRLZXkgPSBsYXllckNlbGxLZXkobmV0UGFkc1swXS54LCBuZXRQYWRzWzBdLnksICd0b3AnKTtcbiAgICBjb25zdCB2aXNpdGVkID0gbmV3IFNldDxzdHJpbmc+KFtzdGFydEtleV0pO1xuICAgIGNvbnN0IHF1ZXVlOiBzdHJpbmdbXSA9IFtzdGFydEtleV07XG5cbiAgICB3aGlsZSAocXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgY3VyID0gcXVldWUuc2hpZnQoKSE7XG4gICAgICBjb25zdCBuZWlnaGJvcnMgPSBhZGouZ2V0KGN1cik7XG4gICAgICBpZiAoIW5laWdoYm9ycykgY29udGludWU7XG4gICAgICBmb3IgKGNvbnN0IG54dCBvZiBuZWlnaGJvcnMpIHtcbiAgICAgICAgaWYgKCF2aXNpdGVkLmhhcyhueHQpKSB7XG4gICAgICAgICAgdmlzaXRlZC5hZGQobnh0KTtcbiAgICAgICAgICBxdWV1ZS5wdXNoKG54dCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBtaXNzaW5nUGFkcyA9IG5ldFBhZHMuZmlsdGVyKFxuICAgICAgKHApID0+XG4gICAgICAgICF2aXNpdGVkLmhhcyhsYXllckNlbGxLZXkocC54LCBwLnksICd0b3AnKSkgJiZcbiAgICAgICAgIXZpc2l0ZWQuaGFzKGxheWVyQ2VsbEtleShwLngsIHAueSwgJ2JvdHRvbScpKSxcbiAgICApO1xuXG4gICAgaWYgKG1pc3NpbmdQYWRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29ubmVjdGVkTmV0cysrO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjZWxscyA9IG5ldFBhZHMubWFwKChwKSA9PiAoeyB4OiBwLngsIHk6IHAueSB9KSk7XG4gICAgICB1bmNvbm5lY3RlZFBhZHMucHVzaCguLi5taXNzaW5nUGFkcy5tYXAoKHApID0+ICh7IHg6IHAueCwgeTogcC55IH0pKSk7XG4gICAgICBpc3N1ZXMucHVzaCh7XG4gICAgICAgIGNhdGVnb3J5OiAnY29ubmVjdGl2aXR5JyxcbiAgICAgICAgdGl0bGU6IGBVbmNvbm5lY3RlZCBOZXQ6ICR7bmV0LmlkfWAsXG4gICAgICAgIG1lc3NhZ2U6IGBDb25uZWN0IGFsbCAke25ldFBhZHMubGVuZ3RofSBnb2xkIHBhZHMgb2YgJHtuZXQubGFiZWx9ICgke25ldC5pZH0pIHdpdGggYSBjb250aW51b3VzIGNvcHBlciBwYXRoLmAsXG4gICAgICAgIG5ldElkOiBuZXQuaWQsXG4gICAgICAgIGNlbGxzLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLy8gMi4gU2hvcnQgQ2lyY3VpdCBDaGVjayAoc2FuaXR5IGNoZWNrIGFjcm9zcyBsYXllcnMgJiB2aWFzKVxuICBjb25zdCBvY2N1cGllZCA9IG5ldyBNYXA8c3RyaW5nLCBzdHJpbmc+KCk7XG4gIGNvbnN0IHNob3J0Q2VsbHM6IEdyaWRQb3NbXSA9IFtdO1xuICBjb25zdCBjaGVja09jYyA9ICh4OiBudW1iZXIsIHk6IG51bWJlciwgbGF5ZXI6IExheWVyLCBuZXRJZDogc3RyaW5nKSA9PiB7XG4gICAgY29uc3QgayA9IGxheWVyQ2VsbEtleSh4LCB5LCBsYXllcik7XG4gICAgY29uc3QgcHJldiA9IG9jY3VwaWVkLmdldChrKTtcbiAgICBpZiAocHJldiAmJiBwcmV2ICE9PSBuZXRJZCkge1xuICAgICAgc2hvcnRDZWxscy5wdXNoKHsgeCwgeSB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgb2NjdXBpZWQuc2V0KGssIG5ldElkKTtcbiAgICB9XG4gIH07XG4gIGZvciAoY29uc3QgcGFkIG9mIHBhZHNCeUlkLnZhbHVlcygpKSB7XG4gICAgY2hlY2tPY2MocGFkLngsIHBhZC55LCAndG9wJywgcGFkLm5ldElkKTtcbiAgICBjaGVja09jYyhwYWQueCwgcGFkLnksICdib3R0b20nLCBwYWQubmV0SWQpO1xuICB9XG4gIGZvciAoY29uc3QgdiBvZiBib2FyZC52aWFzKSB7XG4gICAgY2hlY2tPY2Modi54LCB2LnksICd0b3AnLCB2Lm5ldElkKTtcbiAgICBjaGVja09jYyh2LngsIHYueSwgJ2JvdHRvbScsIHYubmV0SWQpO1xuICB9XG4gIGZvciAoY29uc3QgcyBvZiBib2FyZC5zZWdtZW50cykge1xuICAgIGNoZWNrT2NjKHMuYXgsIHMuYXksIHMubGF5ZXIsIHMubmV0SWQpO1xuICAgIGNoZWNrT2NjKHMuYngsIHMuYnksIHMubGF5ZXIsIHMubmV0SWQpO1xuICB9XG4gIGlmIChzaG9ydENlbGxzLmxlbmd0aCA+IDApIHtcbiAgICBpc3N1ZXMucHVzaCh7XG4gICAgICBjYXRlZ29yeTogJ3Nob3J0JyxcbiAgICAgIHRpdGxlOiAnU2hvcnQgQ2lyY3VpdCBEZXRlY3RlZCEnLFxuICAgICAgbWVzc2FnZTpcbiAgICAgICAgJ1R3byBkaWZmZXJlbnQgc2lnbmFscyBhcmUgdG91Y2hpbmcgb24gdGhlIHNhbWUgY29wcGVyIGxheWVyLiBFcmFzZSBvbmUgb3IgdXNlIGEgVmlhIHRvIGNyb3NzIG9uIHRoZSBvcHBvc2l0ZSBsYXllci4nLFxuICAgICAgY2VsbHM6IHNob3J0Q2VsbHMsXG4gICAgfSk7XG4gIH1cblxuICAvLyAzLiBUaGVybWFsIC8gUG93ZXIgVHJhY2UgV2lkdGggQ2hlY2tcbiAgY29uc3Qgb3ZlcmhlYXRlZFNlZ21lbnRzOiBTZWdtZW50W10gPSBbXTtcbiAgY29uc3Qgb3ZlcmhlYXRlZEJ5TmV0ID0gbmV3IE1hcDxzdHJpbmcsIEdyaWRQb3NbXT4oKTtcbiAgZm9yIChjb25zdCBzZWcgb2YgYm9hcmQuc2VnbWVudHMpIHtcbiAgICBjb25zdCBuZXQgPSBuZXRCeUlkLmdldChzZWcubmV0SWQpO1xuICAgIGlmIChuZXQgJiYgbmV0LmtpbmQgPT09ICdwb3dlcicgJiYgc2VnLndpZHRoICE9PSAncG93ZXInKSB7XG4gICAgICBvdmVyaGVhdGVkU2VnbWVudHMucHVzaChzZWcpO1xuICAgICAgbGV0IGxpc3QgPSBvdmVyaGVhdGVkQnlOZXQuZ2V0KG5ldC5pZCk7XG4gICAgICBpZiAoIWxpc3QpIHtcbiAgICAgICAgbGlzdCA9IFtdO1xuICAgICAgICBvdmVyaGVhdGVkQnlOZXQuc2V0KG5ldC5pZCwgbGlzdCk7XG4gICAgICB9XG4gICAgICBsaXN0LnB1c2goeyB4OiBzZWcuYXgsIHk6IHNlZy5heSB9LCB7IHg6IHNlZy5ieCwgeTogc2VnLmJ5IH0pO1xuICAgIH1cbiAgfVxuICBmb3IgKGNvbnN0IFtuZXRJZCwgY2VsbHNdIG9mIG92ZXJoZWF0ZWRCeU5ldC5lbnRyaWVzKCkpIHtcbiAgICBjb25zdCBuZXQgPSBuZXRCeUlkLmdldChuZXRJZCk7XG4gICAgaXNzdWVzLnB1c2goe1xuICAgICAgY2F0ZWdvcnk6ICd0aGVybWFsJyxcbiAgICAgIHRpdGxlOiBgT3ZlcmhlYXRpbmcgUG93ZXIgUmFpbDogJHtuZXRJZH1gLFxuICAgICAgbWVzc2FnZTogYCR7bmV0Py5sYWJlbCA/PyBuZXRJZH0gY2FycmllcyBoZWF2eSBjdXJyZW50IGFuZCBnbG93cyBob3Qgb24gbmFycm93IHRyYWNlcyEgU3dpdGNoIHRvIFdpZGUgUG93ZXIgKFcpIGFuZCB3aWRlbiB0aGUgaGlnaGxpZ2h0ZWQgc2VnbWVudHMuYCxcbiAgICAgIG5ldElkLFxuICAgICAgY2VsbHMsXG4gICAgfSk7XG4gIH1cblxuICAvLyA0LiBTaWduYWwgSW50ZWdyaXR5IC8gQ2xvY2stdG8tQW5hbG9nIENyb3NzdGFsayBDaGVja1xuICAvLyBDb2xsZWN0IGFsbCBjZWxscyB0b3VjaGVkIGJ5IGNsb2NrIHRyYWNlcyBhbmQgYW5hbG9nIHRyYWNlcyBwZXIgbGF5ZXJcbiAgY29uc3QgY2xvY2tDZWxsczogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlcjsgbGF5ZXI6IExheWVyIH0+ID0gW107XG4gIGNvbnN0IGFuYWxvZ0NlbGxzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBsYXllcjogTGF5ZXIgfT4gPSBbXTtcbiAgY29uc3QgY2xvY2tTZWVuID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IGFuYWxvZ1NlZW4gPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICBmb3IgKGNvbnN0IHNlZyBvZiBib2FyZC5zZWdtZW50cykge1xuICAgIGNvbnN0IG5ldCA9IG5ldEJ5SWQuZ2V0KHNlZy5uZXRJZCk7XG4gICAgaWYgKCFuZXQpIGNvbnRpbnVlO1xuICAgIGlmIChuZXQua2luZCA9PT0gJ2Nsb2NrJykge1xuICAgICAgZm9yIChjb25zdCBwdCBvZiBbXG4gICAgICAgIHsgeDogc2VnLmF4LCB5OiBzZWcuYXkgfSxcbiAgICAgICAgeyB4OiBzZWcuYngsIHk6IHNlZy5ieSB9LFxuICAgICAgXSkge1xuICAgICAgICBjb25zdCBrID0gbGF5ZXJDZWxsS2V5KHB0LngsIHB0LnksIHNlZy5sYXllcik7XG4gICAgICAgIGlmICghY2xvY2tTZWVuLmhhcyhrKSkge1xuICAgICAgICAgIGNsb2NrU2Vlbi5hZGQoayk7XG4gICAgICAgICAgY2xvY2tDZWxscy5wdXNoKHsgeDogcHQueCwgeTogcHQueSwgbGF5ZXI6IHNlZy5sYXllciB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAobmV0LmtpbmQgPT09ICdhbmFsb2cnKSB7XG4gICAgICBmb3IgKGNvbnN0IHB0IG9mIFtcbiAgICAgICAgeyB4OiBzZWcuYXgsIHk6IHNlZy5heSB9LFxuICAgICAgICB7IHg6IHNlZy5ieCwgeTogc2VnLmJ5IH0sXG4gICAgICBdKSB7XG4gICAgICAgIGNvbnN0IGsgPSBsYXllckNlbGxLZXkocHQueCwgcHQueSwgc2VnLmxheWVyKTtcbiAgICAgICAgaWYgKCFhbmFsb2dTZWVuLmhhcyhrKSkge1xuICAgICAgICAgIGFuYWxvZ1NlZW4uYWRkKGspO1xuICAgICAgICAgIGFuYWxvZ0NlbGxzLnB1c2goeyB4OiBwdC54LCB5OiBwdC55LCBsYXllcjogc2VnLmxheWVyIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgY3Jvc3N0YWxrUGFpcnM6IEFycmF5PHsgYTogR3JpZFBvczsgYjogR3JpZFBvcyB9PiA9IFtdO1xuICBjb25zdCBhZmZlY3RlZEFuYWxvZ0tleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGFpclNlZW4gPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICBmb3IgKGNvbnN0IGMgb2YgY2xvY2tDZWxscykge1xuICAgIGZvciAoY29uc3QgYSBvZiBhbmFsb2dDZWxscykge1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKGMueCAtIGEueCkgKyBNYXRoLmFicyhjLnkgLSBhLnkpO1xuICAgICAgY29uc3QgaXNTYW1lTGF5ZXJBZGphY2VudCA9IGMubGF5ZXIgPT09IGEubGF5ZXIgJiYgZGlzdCA9PT0gMTtcbiAgICAgIGNvbnN0IGlzU3RhY2tlZE92ZXJsYXAgPSBjLmxheWVyICE9PSBhLmxheWVyICYmIGRpc3QgPT09IDA7XG4gICAgICBpZiAoaXNTYW1lTGF5ZXJBZGphY2VudCB8fCBpc1N0YWNrZWRPdmVybGFwKSB7XG4gICAgICAgIGFmZmVjdGVkQW5hbG9nS2V5cy5hZGQoY2VsbEtleShhLngsIGEueSkpO1xuICAgICAgICBjb25zdCBwayA9IGAke2MueH0sJHtjLnl9fCR7YS54fSwke2EueX1gO1xuICAgICAgICBpZiAoIXBhaXJTZWVuLmhhcyhwaykpIHtcbiAgICAgICAgICBwYWlyU2Vlbi5hZGQocGspO1xuICAgICAgICAgIGNyb3NzdGFsa1BhaXJzLnB1c2goe1xuICAgICAgICAgICAgYTogeyB4OiBjLngsIHk6IGMueSB9LFxuICAgICAgICAgICAgYjogeyB4OiBhLngsIHk6IGEueSB9LFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLy8gVHJpZ2dlciBjcm9zc3RhbGsgZmFpbHVyZSBpZiAyKyBhbmFsb2cgdHJhY2UgY2VsbHMgZXhwZXJpZW5jZSBpbnRlcmZlcmVuY2VcbiAgY29uc3QgYWN0aXZlQ3Jvc3N0YWxrUGFpcnMgPVxuICAgIGFmZmVjdGVkQW5hbG9nS2V5cy5zaXplID49IDIgPyBjcm9zc3RhbGtQYWlycyA6IFtdO1xuXG4gIGlmIChhY3RpdmVDcm9zc3RhbGtQYWlycy5sZW5ndGggPiAwKSB7XG4gICAgY29uc3QgY2VsbHM6IEdyaWRQb3NbXSA9IFtdO1xuICAgIGZvciAoY29uc3QgcGFpciBvZiBhY3RpdmVDcm9zc3RhbGtQYWlycykge1xuICAgICAgY2VsbHMucHVzaChwYWlyLmEsIHBhaXIuYik7XG4gICAgfVxuICAgIGlzc3Vlcy5wdXNoKHtcbiAgICAgIGNhdGVnb3J5OiAnY3Jvc3N0YWxrJyxcbiAgICAgIHRpdGxlOiAnQ2xvY2stdG8tQW5hbG9nIENyb3NzdGFsayAoRU1JKScsXG4gICAgICBtZXNzYWdlOlxuICAgICAgICAnQSBmYXN0IENsb2NrIChDTEspIHRyYWNlIGlzIHJ1bm5pbmcgcmlnaHQgYWxvbmdzaWRlIGEgZGVsaWNhdGUgQW5hbG9nIFNlbnNvciAoQU5BTE9HX0lOKSB0cmFjZSEgTGVhdmUgYXQgbGVhc3QgMSBlbXB0eSBncmlkIHNxdWFyZSBiZXR3ZWVuIHRoZW0uJyxcbiAgICAgIGNlbGxzLFxuICAgIH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBwYXNzZWQ6IGlzc3Vlcy5sZW5ndGggPT09IDAgJiYgY29ubmVjdGVkTmV0cyA9PT0gbGV2ZWwubmV0cy5sZW5ndGgsXG4gICAgY29ubmVjdGVkTmV0cyxcbiAgICB0b3RhbE5ldHM6IGxldmVsLm5ldHMubGVuZ3RoLFxuICAgIGlzc3VlcyxcbiAgICBvdmVyaGVhdGVkU2VnbWVudHMsXG4gICAgY3Jvc3N0YWxrUGFpcnM6IGFjdGl2ZUNyb3NzdGFsa1BhaXJzLFxuICAgIHVuY29ubmVjdGVkUGFkcyxcbiAgfTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IExldmVsRGVmLCBCb2FyZFN0YXRlLCBEcmNSZXN1bHQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxEZWZbXSA9IFtcbiAgLy8gTEVWRUwgMTogSW50ZXJhY3RpdmUgT25ib2FyZGluZyBUdXRvcmlhbCBcdTIwMTQgUGFkcywgVHJhY2VzICYgRFJDXG4gIHtcbiAgICBpZDogMSxcbiAgICB0aXRsZTogJ0ZpcnN0IEJsaW5rJyxcbiAgICBzdWJ0aXRsZTogJ1R1dG9yaWFsOiBQYWRzLCBUcmFjZXMgJiBEUkMnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0Nvbm5lY3QgdGhlIE1pY3JvY29udHJvbGxlciBhbmQgQmF0dGVyeSB0byB0aGUgU3RhdHVzIExFRCB1c2luZyBUb3AtUmVkIGNvcHBlciB0cmFjZXMsIHRoZW4gcnVuIERSQyB0byBmYWJyaWNhdGUhJyxcbiAgICBjb2xzOiAxMCxcbiAgICByb3dzOiA3LFxuICAgIHVubG9ja0NvbmNlcHQ6ICd0cmFjZXMnLFxuICAgIGFsbG93TGF5ZXJzOiBmYWxzZSxcbiAgICBhbGxvd1Bvd2VyV2lkdGg6IGZhbHNlLFxuICAgIGtlZXBvdXRzOiBbXSxcbiAgICBjb21wb25lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWN1JyxcbiAgICAgICAgbGFiZWw6ICdNQ1UnLFxuICAgICAgICBzdWJsYWJlbDogJ0JyYWluIENoaXAnLFxuICAgICAgICB0eXBlOiAnbWN1JyxcbiAgICAgICAgeDogMSxcbiAgICAgICAgeTogMSxcbiAgICAgICAgdzogMixcbiAgICAgICAgaDogMyxcbiAgICAgICAgcGFkczogW1xuICAgICAgICAgIHsgaWQ6ICdtY3VfbGVkJywgeDogMiwgeTogMiwgbmV0SWQ6ICdMRURfU0lHJywgcGluTGFiZWw6ICdEMScgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYmF0JyxcbiAgICAgICAgbGFiZWw6ICczVicsXG4gICAgICAgIHN1YmxhYmVsOiAnQmF0dGVyeScsXG4gICAgICAgIHR5cGU6ICdiYXR0ZXJ5JyxcbiAgICAgICAgeDogMSxcbiAgICAgICAgeTogNSxcbiAgICAgICAgdzogMixcbiAgICAgICAgaDogMSxcbiAgICAgICAgcGFkczogW1xuICAgICAgICAgIHsgaWQ6ICdiYXRfdmNjJywgeDogMiwgeTogNSwgbmV0SWQ6ICdMRURfVkNDJywgcGluTGFiZWw6ICcrJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsZWQnLFxuICAgICAgICBsYWJlbDogJ0xFRCcsXG4gICAgICAgIHN1YmxhYmVsOiAnU3RhdHVzIExpZ2h0JyxcbiAgICAgICAgdHlwZTogJ2xlZCcsXG4gICAgICAgIHg6IDcsXG4gICAgICAgIHk6IDIsXG4gICAgICAgIHc6IDIsXG4gICAgICAgIGg6IDMsXG4gICAgICAgIHBhZHM6IFtcbiAgICAgICAgICB7IGlkOiAnbGVkX3NpZycsIHg6IDcsIHk6IDIsIG5ldElkOiAnTEVEX1NJRycsIHBpbkxhYmVsOiAnSU4nIH0sXG4gICAgICAgICAgeyBpZDogJ2xlZF92Y2MnLCB4OiA3LCB5OiA0LCBuZXRJZDogJ0xFRF9WQ0MnLCBwaW5MYWJlbDogJ1YrJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIG5ldHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdMRURfU0lHJyxcbiAgICAgICAgbGFiZWw6ICdMRUQgU2lnbmFsJyxcbiAgICAgICAga2luZDogJ3NpZ25hbCcsXG4gICAgICAgIHBhZElkczogWydtY3VfbGVkJywgJ2xlZF9zaWcnXSxcbiAgICAgICAgYmFkZ2VDb2xvcjogJyNGNDcyQjYnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdMRURfVkNDJyxcbiAgICAgICAgbGFiZWw6ICdMRUQgU3VwcGx5JyxcbiAgICAgICAga2luZDogJ3NpZ25hbCcsXG4gICAgICAgIHBhZElkczogWydiYXRfdmNjJywgJ2xlZF92Y2MnXSxcbiAgICAgICAgYmFkZ2VDb2xvcjogJyMzOEJERjgnLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIExFVkVMIDI6IENyb3NzaW5nIFBhdGhzIFx1MjAxNCBCb3R0b20tQmx1ZSBMYXllciAmIFZpYSBIb2xlc1xuICB7XG4gICAgaWQ6IDIsXG4gICAgdGl0bGU6ICdDcm9zc2luZyBQYXRocycsXG4gICAgc3VidGl0bGU6ICcyLUxheWVyIFZpYXMgJiBPdmVycGFzc2VzJyxcbiAgICBicmllZmluZzpcbiAgICAgICdEQVRBX0EgYW5kIERBVEFfQiBtdXN0IGNyb3NzIGVhY2ggb3RoZXIgdG8gcmVhY2ggdGhlIERpc3BsYXkuIERyaWxsIGEgVmlhIChWKSB0byBob3AgdG8gdGhlIEJvdHRvbS1CbHVlIGxheWVyIScsXG4gICAgY29sczogMTAsXG4gICAgcm93czogNyxcbiAgICB1bmxvY2tDb25jZXB0OiAndmlhcycsXG4gICAgYWxsb3dMYXllcnM6IHRydWUsXG4gICAgYWxsb3dQb3dlcldpZHRoOiBmYWxzZSxcbiAgICBrZWVwb3V0czogW1xuICAgICAgeyB4OiA0LCB5OiAwIH0sXG4gICAgICB7IHg6IDUsIHk6IDAgfSxcbiAgICAgIHsgeDogNCwgeTogNiB9LFxuICAgICAgeyB4OiA1LCB5OiA2IH0sXG4gICAgXSxcbiAgICBjb21wb25lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWN1JyxcbiAgICAgICAgbGFiZWw6ICdNQ1UnLFxuICAgICAgICBzdWJsYWJlbDogJ0NvbnRyb2xsZXInLFxuICAgICAgICB0eXBlOiAnbWN1JyxcbiAgICAgICAgeDogMSxcbiAgICAgICAgeTogMSxcbiAgICAgICAgdzogMixcbiAgICAgICAgaDogNSxcbiAgICAgICAgcGFkczogW1xuICAgICAgICAgIHsgaWQ6ICdtY3VfYScsIHg6IDIsIHk6IDIsIG5ldElkOiAnREFUQV9BJywgcGluTGFiZWw6ICdUWEEnIH0sXG4gICAgICAgICAgeyBpZDogJ21jdV9iJywgeDogMiwgeTogNCwgbmV0SWQ6ICdEQVRBX0InLCBwaW5MYWJlbDogJ1RYQicgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZGlzcCcsXG4gICAgICAgIGxhYmVsOiAnT0xFRCcsXG4gICAgICAgIHN1YmxhYmVsOiAnRGlzcGxheScsXG4gICAgICAgIHR5cGU6ICdzZW5zb3InLFxuICAgICAgICB4OiA3LFxuICAgICAgICB5OiAxLFxuICAgICAgICB3OiAyLFxuICAgICAgICBoOiA1LFxuICAgICAgICBwYWRzOiBbXG4gICAgICAgICAgeyBpZDogJ2Rpc3BfYicsIHg6IDcsIHk6IDIsIG5ldElkOiAnREFUQV9CJywgcGluTGFiZWw6ICdSWEInIH0sXG4gICAgICAgICAgeyBpZDogJ2Rpc3BfYScsIHg6IDcsIHk6IDQsIG5ldElkOiAnREFUQV9BJywgcGluTGFiZWw6ICdSWEEnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgbmV0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ0RBVEFfQScsXG4gICAgICAgIGxhYmVsOiAnRGF0YSBMaW5lIEEnLFxuICAgICAgICBraW5kOiAnc2lnbmFsJyxcbiAgICAgICAgcGFkSWRzOiBbJ21jdV9hJywgJ2Rpc3BfYSddLFxuICAgICAgICBiYWRnZUNvbG9yOiAnIzM0RDM5OScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ0RBVEFfQicsXG4gICAgICAgIGxhYmVsOiAnRGF0YSBMaW5lIEInLFxuICAgICAgICBraW5kOiAnc2lnbmFsJyxcbiAgICAgICAgcGFkSWRzOiBbJ21jdV9iJywgJ2Rpc3BfYiddLFxuICAgICAgICBiYWRnZUNvbG9yOiAnIzYwQTVGQScsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gTEVWRUwgMzogSGVhdnkgQ3VycmVudCBcdTIwMTQgV2lkZSBQb3dlciBSYWlsc1xuICB7XG4gICAgaWQ6IDMsXG4gICAgdGl0bGU6ICdIZWF2eSBDdXJyZW50JyxcbiAgICBzdWJ0aXRsZTogJ1dpZGUgUG93ZXIgUmFpbHMgJiBUaGVybWFsIFNhZmV0eScsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnUG93ZXIgdGhlIE1DVSBhbmQgREMgTW90b3IgZnJvbSB0aGUgNVYgUmVndWxhdG9yIHVzaW5nIFdpZGUgKDJ4KSBQb3dlciBUcmFjZXMgc28gdGhleSBuZXZlciBvdmVyaGVhdCEnLFxuICAgIGNvbHM6IDExLFxuICAgIHJvd3M6IDcsXG4gICAgdW5sb2NrQ29uY2VwdDogJ3Bvd2VyJyxcbiAgICBhbGxvd0xheWVyczogdHJ1ZSxcbiAgICBhbGxvd1Bvd2VyV2lkdGg6IHRydWUsXG4gICAga2VlcG91dHM6IFt7IHg6IDUsIHk6IDMgfV0sXG4gICAgY29tcG9uZW50czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3ZyZWcnLFxuICAgICAgICBsYWJlbDogJ1ZSRUcnLFxuICAgICAgICBzdWJsYWJlbDogJzVWIFJlZ3VsYXRvcicsXG4gICAgICAgIHR5cGU6ICd2cmVnJyxcbiAgICAgICAgeDogMSxcbiAgICAgICAgeTogMSxcbiAgICAgICAgdzogMixcbiAgICAgICAgaDogMixcbiAgICAgICAgcGFkczogW1xuICAgICAgICAgIHsgaWQ6ICd2cmVnXzV2JywgeDogMiwgeTogMiwgbmV0SWQ6ICc1Vl9QV1InLCBwaW5MYWJlbDogJzVWJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtY3UnLFxuICAgICAgICBsYWJlbDogJ01DVScsXG4gICAgICAgIHN1YmxhYmVsOiAnRHJpdmVyIExvZ2ljJyxcbiAgICAgICAgdHlwZTogJ21jdScsXG4gICAgICAgIHg6IDEsXG4gICAgICAgIHk6IDQsXG4gICAgICAgIHc6IDIsXG4gICAgICAgIGg6IDIsXG4gICAgICAgIHBhZHM6IFtcbiAgICAgICAgICB7IGlkOiAnbWN1XzV2JywgeDogMiwgeTogNCwgbmV0SWQ6ICc1Vl9QV1InLCBwaW5MYWJlbDogJzVWJyB9LFxuICAgICAgICAgIHsgaWQ6ICdtY3VfcHdtJywgeDogMiwgeTogNSwgbmV0SWQ6ICdNT1RPUl9QV00nLCBwaW5MYWJlbDogJ1BXTScgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW90b3InLFxuICAgICAgICBsYWJlbDogJ01PVE9SJyxcbiAgICAgICAgc3VibGFiZWw6ICdEQyBBY3R1YXRvcicsXG4gICAgICAgIHR5cGU6ICdtb3RvcicsXG4gICAgICAgIHg6IDgsXG4gICAgICAgIHk6IDIsXG4gICAgICAgIHc6IDIsXG4gICAgICAgIGg6IDQsXG4gICAgICAgIHBhZHM6IFtcbiAgICAgICAgICB7IGlkOiAnbW90XzV2JywgeDogOCwgeTogMiwgbmV0SWQ6ICc1Vl9QV1InLCBwaW5MYWJlbDogJzVWJyB9LFxuICAgICAgICAgIHsgaWQ6ICdtb3RfcHdtJywgeDogOCwgeTogNSwgbmV0SWQ6ICdNT1RPUl9QV00nLCBwaW5MYWJlbDogJ1BXTScgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBuZXRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnNVZfUFdSJyxcbiAgICAgICAgbGFiZWw6ICc1ViBQb3dlciBSYWlsJyxcbiAgICAgICAga2luZDogJ3Bvd2VyJyxcbiAgICAgICAgcGFkSWRzOiBbJ3ZyZWdfNXYnLCAnbWN1XzV2JywgJ21vdF81diddLFxuICAgICAgICBiYWRnZUNvbG9yOiAnI0Y1OUUwQicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ01PVE9SX1BXTScsXG4gICAgICAgIGxhYmVsOiAnTW90b3IgU3BlZWQnLFxuICAgICAgICBraW5kOiAnc2lnbmFsJyxcbiAgICAgICAgcGFkSWRzOiBbJ21jdV9wd20nLCAnbW90X3B3bSddLFxuICAgICAgICBiYWRnZUNvbG9yOiAnIzM4QkRGOCcsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gTEVWRUwgNDogUXVpZXQgU2lnbmFscyBcdTIwMTQgQ2xvY2sgdnMgQW5hbG9nIENyb3NzdGFsa1xuICB7XG4gICAgaWQ6IDQsXG4gICAgdGl0bGU6ICdRdWlldCBTaWduYWxzJyxcbiAgICBzdWJ0aXRsZTogJ1ByZXZlbnRpbmcgQ2xvY2sgQ3Jvc3N0YWxrIChFTUkpJyxcbiAgICBicmllZmluZzpcbiAgICAgICdLZWVwIHRoZSBmYXN0IENsb2NrIChDTEspIHRyYWNlIGF0IGxlYXN0IDEgZ3JpZCBzcXVhcmUgYXdheSBmcm9tIHRoZSBkZWxpY2F0ZSBBbmFsb2cgVGVtcCBTZW5zb3IgKEFOQUxPR19JTiksIGFuZCB1c2UgV2lkZSBjb3BwZXIgZm9yIDNWM19QV1IhJyxcbiAgICBjb2xzOiAxMSxcbiAgICByb3dzOiA3LFxuICAgIHVubG9ja0NvbmNlcHQ6ICdjcm9zc3RhbGsnLFxuICAgIGFsbG93TGF5ZXJzOiB0cnVlLFxuICAgIGFsbG93UG93ZXJXaWR0aDogdHJ1ZSxcbiAgICBrZWVwb3V0czogW3sgeDogNSwgeTogMSB9XSxcbiAgICBjb21wb25lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWN1JyxcbiAgICAgICAgbGFiZWw6ICdNQ1UnLFxuICAgICAgICBzdWJsYWJlbDogJ1NpZ25hbCBIdWInLFxuICAgICAgICB0eXBlOiAnbWN1JyxcbiAgICAgICAgeDogMSxcbiAgICAgICAgeTogMSxcbiAgICAgICAgdzogMixcbiAgICAgICAgaDogNSxcbiAgICAgICAgcGFkczogW1xuICAgICAgICAgIHsgaWQ6ICdtY3VfY2xrJywgeDogMiwgeTogMSwgbmV0SWQ6ICdDTEsnLCBwaW5MYWJlbDogJ0NMSycgfSxcbiAgICAgICAgICB7IGlkOiAnbWN1X2FkYycsIHg6IDIsIHk6IDMsIG5ldElkOiAnQU5BTE9HX0lOJywgcGluTGFiZWw6ICdBREMnIH0sXG4gICAgICAgICAgeyBpZDogJ21jdV8zdjMnLCB4OiAyLCB5OiA1LCBuZXRJZDogJzNWM19QV1InLCBwaW5MYWJlbDogJzNWMycgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3NjJyxcbiAgICAgICAgbGFiZWw6ICdPU0MnLFxuICAgICAgICBzdWJsYWJlbDogJzE2TUh6IENsb2NrJyxcbiAgICAgICAgdHlwZTogJ2Nsb2NrJyxcbiAgICAgICAgeDogOCxcbiAgICAgICAgeTogMSxcbiAgICAgICAgdzogMixcbiAgICAgICAgaDogMixcbiAgICAgICAgcGFkczogW1xuICAgICAgICAgIHsgaWQ6ICdvc2NfY2xrJywgeDogOCwgeTogMSwgbmV0SWQ6ICdDTEsnLCBwaW5MYWJlbDogJ0NMSycgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndGVtcCcsXG4gICAgICAgIGxhYmVsOiAnVEVNUCcsXG4gICAgICAgIHN1YmxhYmVsOiAnQW5hbG9nIFNlbnNvcicsXG4gICAgICAgIHR5cGU6ICdzZW5zb3InLFxuICAgICAgICB4OiA4LFxuICAgICAgICB5OiAzLFxuICAgICAgICB3OiAyLFxuICAgICAgICBoOiAzLFxuICAgICAgICBwYWRzOiBbXG4gICAgICAgICAgeyBpZDogJ3RlbXBfb3V0JywgeDogOCwgeTogMywgbmV0SWQ6ICdBTkFMT0dfSU4nLCBwaW5MYWJlbDogJ09VVCcgfSxcbiAgICAgICAgICB7IGlkOiAndGVtcF8zdjMnLCB4OiA4LCB5OiA1LCBuZXRJZDogJzNWM19QV1InLCBwaW5MYWJlbDogJzNWMycgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBuZXRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnQ0xLJyxcbiAgICAgICAgbGFiZWw6ICcxNk1IeiBDbG9jaycsXG4gICAgICAgIGtpbmQ6ICdjbG9jaycsXG4gICAgICAgIHBhZElkczogWydtY3VfY2xrJywgJ29zY19jbGsnXSxcbiAgICAgICAgYmFkZ2VDb2xvcjogJyNDMDg0RkMnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdBTkFMT0dfSU4nLFxuICAgICAgICBsYWJlbDogJ0FuYWxvZyBUZW1wJyxcbiAgICAgICAga2luZDogJ2FuYWxvZycsXG4gICAgICAgIHBhZElkczogWydtY3VfYWRjJywgJ3RlbXBfb3V0J10sXG4gICAgICAgIGJhZGdlQ29sb3I6ICcjMkRENEJGJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnM1YzX1BXUicsXG4gICAgICAgIGxhYmVsOiAnMy4zViBQb3dlcicsXG4gICAgICAgIGtpbmQ6ICdwb3dlcicsXG4gICAgICAgIHBhZElkczogWydtY3VfM3YzJywgJ3RlbXBfM3YzJ10sXG4gICAgICAgIGJhZGdlQ29sb3I6ICcjRjU5RTBCJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyBMRVZFTCA1OiBGdWxsIFNlbnNvciBIdWIgXHUyMDE0IENhcHN0b25lIENoYWxsZW5nZVxuICB7XG4gICAgaWQ6IDUsXG4gICAgdGl0bGU6ICdGdWxsIFNlbnNvciBIdWInLFxuICAgIHN1YnRpdGxlOiAnQ2Fwc3RvbmU6IFZpYXMgKyBQb3dlciArIEVNSScsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnUm91dGUgYSBjb21wbGV0ZSB0ZWxlbWV0cnkgYm9hcmQhIENvbWJpbmUgVmlhcyBmb3IgY3Jvc3NpbmcgYnVzZXMsIFdpZGUgUG93ZXIgUmFpbHMgZm9yIDVWX1BXUiwgYW5kIGNsZWFuIHNwYWNpbmcgYmV0d2VlbiBDTEsgYW5kIEFOQUxPR19JTi4nLFxuICAgIGNvbHM6IDEyLFxuICAgIHJvd3M6IDgsXG4gICAgYWxsb3dMYXllcnM6IHRydWUsXG4gICAgYWxsb3dQb3dlcldpZHRoOiB0cnVlLFxuICAgIGtlZXBvdXRzOiBbeyB4OiA1LCB5OiA0IH1dLFxuICAgIGNvbXBvbmVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtY3UnLFxuICAgICAgICBsYWJlbDogJ01DVScsXG4gICAgICAgIHN1YmxhYmVsOiAnTWFpbiBDb3JlJyxcbiAgICAgICAgdHlwZTogJ21jdScsXG4gICAgICAgIHg6IDEsXG4gICAgICAgIHk6IDEsXG4gICAgICAgIHc6IDIsXG4gICAgICAgIGg6IDQsXG4gICAgICAgIHBhZHM6IFtcbiAgICAgICAgICB7IGlkOiAnbWN1X2NsaycsIHg6IDIsIHk6IDEsIG5ldElkOiAnQ0xLJywgcGluTGFiZWw6ICdDTEsnIH0sXG4gICAgICAgICAgeyBpZDogJ21jdV9zcGknLCB4OiAyLCB5OiAyLCBuZXRJZDogJ1NQSV9EQVRBJywgcGluTGFiZWw6ICdTUEknIH0sXG4gICAgICAgICAgeyBpZDogJ21jdV9hZGMnLCB4OiAyLCB5OiAzLCBuZXRJZDogJ0FOQUxPR19JTicsIHBpbkxhYmVsOiAnQURDJyB9LFxuICAgICAgICAgIHsgaWQ6ICdtY3VfNXYnLCB4OiAyLCB5OiA0LCBuZXRJZDogJzVWX1BXUicsIHBpbkxhYmVsOiAnNVYnIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3ZyZWcnLFxuICAgICAgICBsYWJlbDogJ1ZSRUcnLFxuICAgICAgICBzdWJsYWJlbDogJzVWIFN1cHBseScsXG4gICAgICAgIHR5cGU6ICd2cmVnJyxcbiAgICAgICAgeDogMSxcbiAgICAgICAgeTogNixcbiAgICAgICAgdzogMixcbiAgICAgICAgaDogMSxcbiAgICAgICAgcGFkczogW1xuICAgICAgICAgIHsgaWQ6ICd2cmVnXzV2JywgeDogMiwgeTogNiwgbmV0SWQ6ICc1Vl9QV1InLCBwaW5MYWJlbDogJzVWJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtZW0nLFxuICAgICAgICBsYWJlbDogJ0ZMQVNIJyxcbiAgICAgICAgc3VibGFiZWw6ICdNZW1vcnknLFxuICAgICAgICB0eXBlOiAnbWVtb3J5JyxcbiAgICAgICAgeDogNSxcbiAgICAgICAgeTogMSxcbiAgICAgICAgdzogMixcbiAgICAgICAgaDogMixcbiAgICAgICAgcGFkczogW1xuICAgICAgICAgIHsgaWQ6ICdtZW1fY2xrJywgeDogNSwgeTogMSwgbmV0SWQ6ICdDTEsnLCBwaW5MYWJlbDogJ0NMSycgfSxcbiAgICAgICAgICB7IGlkOiAnbWVtX3NwaScsIHg6IDYsIHk6IDIsIG5ldElkOiAnU1BJX0RBVEEnLCBwaW5MYWJlbDogJ0RBVCcgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmFkaW8nLFxuICAgICAgICBsYWJlbDogJ1JBRElPJyxcbiAgICAgICAgc3VibGFiZWw6ICdUZWxlbWV0cnknLFxuICAgICAgICB0eXBlOiAncmFkaW8nLFxuICAgICAgICB4OiA5LFxuICAgICAgICB5OiAxLFxuICAgICAgICB3OiAyLFxuICAgICAgICBoOiAyLFxuICAgICAgICBwYWRzOiBbXG4gICAgICAgICAgeyBpZDogJ3JhZF9jbGsnLCB4OiA5LCB5OiAxLCBuZXRJZDogJ0NMSycsIHBpbkxhYmVsOiAnQ0xLJyB9LFxuICAgICAgICAgIHsgaWQ6ICdyYWRfc3BpJywgeDogOSwgeTogMiwgbmV0SWQ6ICdTUElfREFUQScsIHBpbkxhYmVsOiAnREFUJyB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZW5zJyxcbiAgICAgICAgbGFiZWw6ICdTRU5TJyxcbiAgICAgICAgc3VibGFiZWw6ICdBbmFsb2cgSHViJyxcbiAgICAgICAgdHlwZTogJ3NlbnNvcicsXG4gICAgICAgIHg6IDksXG4gICAgICAgIHk6IDUsXG4gICAgICAgIHc6IDIsXG4gICAgICAgIGg6IDIsXG4gICAgICAgIHBhZHM6IFtcbiAgICAgICAgICB7IGlkOiAnc2Vuc19pbicsIHg6IDksIHk6IDUsIG5ldElkOiAnQU5BTE9HX0lOJywgcGluTGFiZWw6ICdJTicgfSxcbiAgICAgICAgICB7IGlkOiAnc2Vuc181dicsIHg6IDksIHk6IDYsIG5ldElkOiAnNVZfUFdSJywgcGluTGFiZWw6ICc1VicgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBuZXRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnQ0xLJyxcbiAgICAgICAgbGFiZWw6ICdTeXN0ZW0gQ2xvY2snLFxuICAgICAgICBraW5kOiAnY2xvY2snLFxuICAgICAgICBwYWRJZHM6IFsnbWN1X2NsaycsICdtZW1fY2xrJywgJ3JhZF9jbGsnXSxcbiAgICAgICAgYmFkZ2VDb2xvcjogJyNDMDg0RkMnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdTUElfREFUQScsXG4gICAgICAgIGxhYmVsOiAnU1BJIERhdGEgQnVzJyxcbiAgICAgICAga2luZDogJ3NpZ25hbCcsXG4gICAgICAgIHBhZElkczogWydtY3Vfc3BpJywgJ21lbV9zcGknLCAncmFkX3NwaSddLFxuICAgICAgICBiYWRnZUNvbG9yOiAnIzM4QkRGOCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ0FOQUxPR19JTicsXG4gICAgICAgIGxhYmVsOiAnQW5hbG9nIFNlbnNvcicsXG4gICAgICAgIGtpbmQ6ICdhbmFsb2cnLFxuICAgICAgICBwYWRJZHM6IFsnbWN1X2FkYycsICdzZW5zX2luJ10sXG4gICAgICAgIGJhZGdlQ29sb3I6ICcjMkRENEJGJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnNVZfUFdSJyxcbiAgICAgICAgbGFiZWw6ICc1ViBQb3dlciBSYWlsJyxcbiAgICAgICAga2luZDogJ3Bvd2VyJyxcbiAgICAgICAgcGFkSWRzOiBbJ3ZyZWdfNXYnLCAnbWN1XzV2JywgJ3NlbnNfNXYnXSxcbiAgICAgICAgYmFkZ2VDb2xvcjogJyNGNTlFMEInLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFR1dG9yaWFsSGludChcbiAgbGV2ZWw6IExldmVsRGVmLFxuICBib2FyZDogQm9hcmRTdGF0ZSxcbiAgbGl2ZURyYzogRHJjUmVzdWx0LFxuICBkcmNQYXNzZWQ6IGJvb2xlYW4sXG4gIGlzVG91Y2g6IGJvb2xlYW4sXG4pOiBzdHJpbmcgfCBudWxsIHtcbiAgaWYgKGRyY1Bhc3NlZCkge1xuICAgIHJldHVybiAnRmFicmljYXRpb24gUGFzc2VkISBZb3VyIGJvYXJkIGlzIGNsZWFuIGFuZCByZWFkeSBmb3IgdGhlIG5leHQgZGVzaWduLic7XG4gIH1cbiAgaWYgKGxldmVsLmlkID09PSAxKSB7XG4gICAgaWYgKGJvYXJkLnNlZ21lbnRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgcmV0dXJuIGlzVG91Y2hcbiAgICAgICAgPyAnU3RlcCAxOiBUb3VjaCBhbmQgZHJhZyBmcm9tIHRoZSBnb2xkIExFRF9TSUcgcGFkIChEMSkgb24gdGhlIE1DVSBvdmVyIHRvIHRoZSBtYXRjaGluZyBJTiBwYWQgb24gdGhlIExFRC4nXG4gICAgICAgIDogJ1N0ZXAgMTogQ2xpY2sgYW5kIGRyYWcgZnJvbSB0aGUgZ29sZCBEMSBwYWQgb24gdGhlIE1DVSBhY3Jvc3MgdGhlIGdyaWQgdG8gdGhlIG1hdGNoaW5nIElOIHBhZCBvbiB0aGUgTEVELic7XG4gICAgfVxuICAgIGlmIChsaXZlRHJjLmNvbm5lY3RlZE5ldHMgPT09IDApIHtcbiAgICAgIHJldHVybiAnS2VlcCBkcmFnZ2luZyB5b3VyIHJlZCBjb3BwZXIgdHJhY2UgdW50aWwgaXQgdG91Y2hlcyB0aGUgbWF0Y2hpbmcgZ29sZCBwYWQgb24gdGhlIExFRCEnO1xuICAgIH1cbiAgICBpZiAobGl2ZURyYy5jb25uZWN0ZWROZXRzID09PSAxKSB7XG4gICAgICByZXR1cm4gJ1N0ZXAgMjogQXdlc29tZSEgTm93IGNvbm5lY3QgdGhlIHJlbWFpbmluZyBuZXQgKEJhdHRlcnkgKyB0byBMRUQgVispIHdpdGhvdXQgY3Jvc3NpbmcgeW91ciBmaXJzdCB0cmFjZS4nO1xuICAgIH1cbiAgICByZXR1cm4gJ1N0ZXAgMzogQm90aCBuZXRzIGNvbm5lY3RlZCEgVGFwIFwiUnVuIERSQyAmIEZhYnJpY2F0ZVwiIHRvIHZlcmlmeSBhbmQgYnVpbGQgeW91ciBmaXJzdCBQQ0IhJztcbiAgfVxuICBpZiAobGV2ZWwuaWQgPT09IDIpIHtcbiAgICBpZiAoYm9hcmQudmlhcy5sZW5ndGggPT09IDAgJiYgbGl2ZURyYy5jb25uZWN0ZWROZXRzIDwgbGl2ZURyYy50b3RhbE5ldHMpIHtcbiAgICAgIHJldHVybiAnVGlwOiBSb3V0ZSBvbmUgc2lnbmFsIG9uIFRvcCAoUmVkKS4gRm9yIHRoZSBzZWNvbmQsIHRhcCBWaWEgKFYpIHRvIGRyaWxsIHRocm91Z2ggdG8gQm90dG9tIChCbHVlKSBhbmQgY3Jvc3Mgc2FmZWx5IHVuZGVybmVhdGghJztcbiAgICB9XG4gIH1cbiAgaWYgKGxldmVsLmlkID09PSAzKSB7XG4gICAgaWYgKGxpdmVEcmMub3ZlcmhlYXRlZFNlZ21lbnRzLmxlbmd0aCA+IDApIHtcbiAgICAgIHJldHVybiAnV2FybmluZzogR2xvd2luZyBvcmFuZ2UgdHJhY2VzIGFyZSB0b28gbmFycm93IGZvciA1Vl9QV1IhIFN3aXRjaCB0byBXaWRlIFBvd2VyIChXKSBhbmQgdHJhY2Ugb3ZlciB0aGVtIHRvIHRoaWNrZW4gdGhlbS4nO1xuICAgIH1cbiAgfVxuICBpZiAobGV2ZWwuaWQgPT09IDQpIHtcbiAgICBpZiAobGl2ZURyYy5jcm9zc3RhbGtQYWlycy5sZW5ndGggPiAwKSB7XG4gICAgICByZXR1cm4gJ1dhcm5pbmc6IFB1cnBsZSB3YXZlcyBzaG93IENsb2NrLXRvLUFuYWxvZyBDcm9zc3RhbGshIFJlcm91dGUgQ0xLIG9yIEFOQUxPR19JTiBzbyB0aGVyZSBpcyBhdCBsZWFzdCAxIGVtcHR5IHNxdWFyZSBiZXR3ZWVuIHRoZW0uJztcbiAgICB9XG4gIH1cbiAgcmV0dXJuIG51bGw7XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCb2FyZFN0YXRlLFxuICBDb21wb25lbnREZWYsXG4gIERyY1Jlc3VsdCxcbiAgR3JpZFBvcyxcbiAgTGF5ZXIsXG4gIExldmVsRGVmLFxuICBOZXREZWYsXG4gIFBhZERlZixcbiAgU2VnbWVudCxcbiAgU3BhcmtFZmZlY3QsXG4gIFRvb2xNb2RlLFxuICBUcmFjZVdpZHRoLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJDb250ZXh0U3RhdGUge1xuICBsZXZlbDogTGV2ZWxEZWY7XG4gIGJvYXJkOiBCb2FyZFN0YXRlO1xuICBsaXZlRHJjOiBEcmNSZXN1bHQ7XG4gIGFjdGl2ZUxheWVyOiBMYXllcjtcbiAgYWN0aXZlV2lkdGg6IFRyYWNlV2lkdGg7XG4gIGFjdGl2ZVRvb2w6IFRvb2xNb2RlO1xuICBhY3RpdmVOZXRJZDogc3RyaW5nIHwgbnVsbDtcbiAgaG92ZXJDZWxsOiBHcmlkUG9zIHwgbnVsbDtcbiAgcm91dGluZ1RpcDogR3JpZFBvcyB8IG51bGw7XG4gIHNwYXJrczogU3BhcmtFZmZlY3RbXTtcbiAgZHJjSGlnaGxpZ2h0Q2VsbHM6IEdyaWRQb3NbXTtcbiAgZHJjSGlnaGxpZ2h0QWdlOiBudW1iZXI7XG4gIGZhYlBhc3NBZ2U6IG51bWJlcjsgLy8gPj0gMCB3aGVuIGNlbGVicmF0aW5nIGZhYnJpY2F0aW9uIHBhc3NcbiAgdGltZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEJvYXJkTWV0cmljcyB7XG4gIG9yaWdpblg6IG51bWJlcjtcbiAgb3JpZ2luWTogbnVtYmVyO1xuICBjZWxsU2l6ZTogbnVtYmVyO1xuICBib2FyZFc6IG51bWJlcjtcbiAgYm9hcmRIOiBudW1iZXI7XG4gIHBhZFB4OiBudW1iZXI7XG59XG5cbmNvbnN0IENPTE9SUyA9IHtcbiAgc29sZGVyTWFza0xpZ2h0OiAnIzBFNUUzRicsXG4gIHNvbGRlck1hc2tEYXJrOiAnIzBCNDczMCcsXG4gIHNvbGRlck1hc2tFZGdlOiAnIzA3MkUxRicsXG4gIGdvbGQ6ICcjRTZCODRDJyxcbiAgZ29sZEhpZ2hsaWdodDogJyNGRkYxQjgnLFxuICBnb2xkU2hhZG93OiAnIzlBNzIxQycsXG4gIHRvcFJlZDogJyNFNTQ4NEQnLFxuICB0b3BSZWRIaWdobGlnaHQ6ICcjRkZBM0E2JyxcbiAgYm90dG9tQmx1ZTogJyMzQjgyRjYnLFxuICBib3R0b21CbHVlSGlnaGxpZ2h0OiAnIzkzQzVGRCcsXG4gIHNpbGtzY3JlZW46ICcjRURGNUYwJyxcbiAgc2lsa3NjcmVlbkRpbTogJ3JnYmEoMjM3LCAyNDUsIDI0MCwgMC40NSknLFxuICBpY0JvZHk6ICcjMUEyMDI2JyxcbiAgaWNCb3JkZXI6ICcjMzIzRTRBJyxcbiAgaGVhdEdsb3c6ICcjRjk3MzE2JyxcbiAgaGVhdENvcmU6ICcjRkVGMDhBJyxcbiAgZW1pUHVycGxlOiAnI0MwODRGQycsXG4gIGVtaUFtYmVyOiAnI0ZCQkYyNCcsXG59O1xuXG5leHBvcnQgY2xhc3MgUGNiUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2VhdmVQYXR0ZXJuOiBDYW52YXNQYXR0ZXJuIHwgbnVsbCA9IG51bGw7XG4gIHB1YmxpYyBtZXRyaWNzOiBCb2FyZE1ldHJpY3MgPSB7XG4gICAgb3JpZ2luWDogMCxcbiAgICBvcmlnaW5ZOiAwLFxuICAgIGNlbGxTaXplOiA0OCxcbiAgICBib2FyZFc6IDQ4MCxcbiAgICBib2FyZEg6IDMzNixcbiAgICBwYWRQeDogMTQsXG4gIH07XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuYnVpbGRXZWF2ZVBhdHRlcm4oKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRXZWF2ZVBhdHRlcm4oKTogdm9pZCB7XG4gICAgY29uc3Qgb2ZmID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgb2ZmLndpZHRoID0gMTY7XG4gICAgb2ZmLmhlaWdodCA9IDE2O1xuICAgIGNvbnN0IG9jdHggPSBvZmYuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIW9jdHgpIHJldHVybjtcbiAgICBvY3R4LmZpbGxTdHlsZSA9IENPTE9SUy5zb2xkZXJNYXNrTGlnaHQ7XG4gICAgb2N0eC5maWxsUmVjdCgwLCAwLCAxNiwgMTYpO1xuICAgIG9jdHguZmlsbFN0eWxlID0gJ3JnYmEoMCwgMCwgMCwgMC4wOCknO1xuICAgIG9jdHguZmlsbFJlY3QoMCwgMCwgOCwgOCk7XG4gICAgb2N0eC5maWxsUmVjdCg4LCA4LCA4LCA4KTtcbiAgICBvY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC4wMjUpJztcbiAgICBvY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgb2N0eC5iZWdpblBhdGgoKTtcbiAgICBvY3R4Lm1vdmVUbygwLCA0KTtcbiAgICBvY3R4LmxpbmVUbygxNiwgNCk7XG4gICAgb2N0eC5tb3ZlVG8oNCwgMCk7XG4gICAgb2N0eC5saW5lVG8oNCwgMTYpO1xuICAgIG9jdHguc3Ryb2tlKCk7XG4gICAgdGhpcy53ZWF2ZVBhdHRlcm4gPSB0aGlzLmN0eC5jcmVhdGVQYXR0ZXJuKG9mZiwgJ3JlcGVhdCcpO1xuICB9XG5cbiAgcmVzaXplKHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyLCBsZXZlbDogTGV2ZWxEZWYpOiB2b2lkIHtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3Iod2lkdGggKiBkcHIpKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKGhlaWdodCAqIGRwcikpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7d2lkdGh9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke2hlaWdodH1weGA7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcblxuICAgIGNvbnN0IG1hcmdpblggPSB3aWR0aCA8IDUyMCA/IDE0IDogMjg7XG4gICAgY29uc3QgbWFyZ2luWSA9IGhlaWdodCA8IDQyMCA/IDEyIDogMjQ7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMTIwLCB3aWR0aCAtIG1hcmdpblggKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxMjAsIGhlaWdodCAtIG1hcmdpblkgKiAyKTtcblxuICAgIGNvbnN0IGNlbGxTaXplID0gTWF0aC5mbG9vcihcbiAgICAgIE1hdGgubWluKGF2YWlsVyAvIGxldmVsLmNvbHMsIGF2YWlsSCAvIGxldmVsLnJvd3MsIDg0KSxcbiAgICApO1xuICAgIGNvbnN0IGJvYXJkVyA9IGNlbGxTaXplICogbGV2ZWwuY29scztcbiAgICBjb25zdCBib2FyZEggPSBjZWxsU2l6ZSAqIGxldmVsLnJvd3M7XG4gICAgY29uc3Qgb3JpZ2luWCA9IE1hdGguZmxvb3IoKHdpZHRoIC0gYm9hcmRXKSAvIDIpO1xuICAgIGNvbnN0IG9yaWdpblkgPSBNYXRoLmZsb29yKChoZWlnaHQgLSBib2FyZEgpIC8gMik7XG5cbiAgICB0aGlzLm1ldHJpY3MgPSB7XG4gICAgICBvcmlnaW5YLFxuICAgICAgb3JpZ2luWSxcbiAgICAgIGNlbGxTaXplLFxuICAgICAgYm9hcmRXLFxuICAgICAgYm9hcmRILFxuICAgICAgcGFkUHg6IE1hdGgubWF4KDEwLCBNYXRoLmZsb29yKGNlbGxTaXplICogMC4yOCkpLFxuICAgIH07XG4gIH1cblxuICBzY3JlZW5Ub0dyaWQoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIsIGxldmVsOiBMZXZlbERlZik6IEdyaWRQb3MgfCBudWxsIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgeCA9IGNsaWVudFggLSByZWN0LmxlZnQgLSB0aGlzLm1ldHJpY3Mub3JpZ2luWDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wIC0gdGhpcy5tZXRyaWNzLm9yaWdpblk7XG4gICAgY29uc3QgZ3ggPSBNYXRoLmZsb29yKHggLyB0aGlzLm1ldHJpY3MuY2VsbFNpemUpO1xuICAgIGNvbnN0IGd5ID0gTWF0aC5mbG9vcih5IC8gdGhpcy5tZXRyaWNzLmNlbGxTaXplKTtcbiAgICBpZiAoZ3ggPCAwIHx8IGd5IDwgMCB8fCBneCA+PSBsZXZlbC5jb2xzIHx8IGd5ID49IGxldmVsLnJvd3MpIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICByZXR1cm4geyB4OiBneCwgeTogZ3kgfTtcbiAgfVxuXG4gIGdyaWRUb0NlbnRlcihneDogbnVtYmVyLCBneTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5tZXRyaWNzLm9yaWdpblggKyAoZ3ggKyAwLjUpICogdGhpcy5tZXRyaWNzLmNlbGxTaXplLFxuICAgICAgeTogdGhpcy5tZXRyaWNzLm9yaWdpblkgKyAoZ3kgKyAwLjUpICogdGhpcy5tZXRyaWNzLmNlbGxTaXplLFxuICAgIH07XG4gIH1cblxuICByZW5kZXIoc3RhdGU6IFJlbmRlckNvbnRleHRTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3R4IH0gPSB0aGlzO1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB3ID0gcmVjdC53aWR0aDtcbiAgICBjb25zdCBoID0gcmVjdC5oZWlnaHQ7XG5cbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gRHJhdyBkYXJrIGVsZWN0cm9uaWNzIHdvcmtiZW5jaCBtYXQgYmVoaW5kIFBDQlxuICAgIHRoaXMuZHJhd1dvcmtiZW5jaEJhY2tkcm9wKHcsIGgpO1xuXG4gICAgLy8gRHJhdyBQQ0Igc3Vic3RyYXRlXG4gICAgdGhpcy5kcmF3Qm9hcmRTdWJzdHJhdGUoc3RhdGUubGV2ZWwpO1xuXG4gICAgLy8gRHJhdyBncmlkIGRvdHMgJiBzdWJ0bGUgY29vcmRpbmF0ZXNcbiAgICB0aGlzLmRyYXdHcmlkKHN0YXRlLmxldmVsKTtcblxuICAgIC8vIERyYXcgbW91bnRpbmcgaG9sZXMgLyBrZWVwb3V0c1xuICAgIHRoaXMuZHJhd0tlZXBvdXRzKHN0YXRlLmxldmVsKTtcblxuICAgIC8vIERyYXcgQm90dG9tLUJsdWUgdHJhY2VzIGZpcnN0ICh1bmRlcm5lYXRoKVxuICAgIHRoaXMuZHJhd1RyYWNlcyhzdGF0ZSwgJ2JvdHRvbScpO1xuXG4gICAgLy8gRHJhdyBUb3AtUmVkIHRyYWNlcyBzZWNvbmQgKG9uIHRvcClcbiAgICB0aGlzLmRyYXdUcmFjZXMoc3RhdGUsICd0b3AnKTtcblxuICAgIC8vIERyYXcgT3ZlcmhlYXRpbmcgdGhlcm1hbCBnbG93IG9uIG5hcnJvdyBwb3dlciB0cmFjZXNcbiAgICB0aGlzLmRyYXdPdmVyaGVhdGVkRWZmZWN0cyhzdGF0ZSk7XG5cbiAgICAvLyBEcmF3IFZpYXNcbiAgICB0aGlzLmRyYXdWaWFzKHN0YXRlKTtcblxuICAgIC8vIERyYXcgQ29tcG9uZW50cyAmIEdvbGQgUGFkc1xuICAgIHRoaXMuZHJhd0NvbXBvbmVudHMoc3RhdGUpO1xuXG4gICAgLy8gRHJhdyBDcm9zc3RhbGsgRU1JIGludGVyZmVyZW5jZSBhcmNzXG4gICAgdGhpcy5kcmF3Q3Jvc3N0YWxrV2F2ZXMoc3RhdGUpO1xuXG4gICAgLy8gRHJhdyBIb3ZlciAvIFJvdXRpbmcgY3Vyc29yIHByZXZpZXdcbiAgICB0aGlzLmRyYXdIb3ZlclByZXZpZXcoc3RhdGUpO1xuXG4gICAgLy8gRHJhdyBEUkMgRmFpbHVyZSBIaWdobGlnaHRzXG4gICAgdGhpcy5kcmF3RHJjSGlnaGxpZ2h0cyhzdGF0ZSk7XG5cbiAgICAvLyBEcmF3IFNob3J0LUNpcmN1aXQgU3BhcmsgUG9wdXBzXG4gICAgdGhpcy5kcmF3U3BhcmtzKHN0YXRlKTtcblxuICAgIC8vIERyYXcgRmFicmljYXRpb24gUGFzc2VkIFNoZWVuICYgU3RhbXBcbiAgICBpZiAoc3RhdGUuZmFiUGFzc0FnZSA+PSAwKSB7XG4gICAgICB0aGlzLmRyYXdGYWJyaWNhdGlvblBhc3Moc3RhdGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dvcmtiZW5jaEJhY2tkcm9wKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHggfSA9IHRoaXM7XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHcgKiAwLjUsXG4gICAgICBoICogMC40NSxcbiAgICAgIDQwLFxuICAgICAgdyAqIDAuNSxcbiAgICAgIGggKiAwLjUsXG4gICAgICBNYXRoLm1heCh3LCBoKSAqIDAuNzUsXG4gICAgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnIzEwMjQxRCcpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDcxMjBFJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qm9hcmRTdWJzdHJhdGUobGV2ZWw6IExldmVsRGVmKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIG1ldHJpY3MgfSA9IHRoaXM7XG4gICAgY29uc3QgcGFkID0gMTA7XG4gICAgY29uc3QgYnggPSBtZXRyaWNzLm9yaWdpblggLSBwYWQ7XG4gICAgY29uc3QgYnkgPSBtZXRyaWNzLm9yaWdpblkgLSBwYWQ7XG4gICAgY29uc3QgYncgPSBtZXRyaWNzLmJvYXJkVyArIHBhZCAqIDI7XG4gICAgY29uc3QgYmggPSBtZXRyaWNzLmJvYXJkSCArIHBhZCAqIDI7XG4gICAgY29uc3QgciA9IDEyO1xuXG4gICAgLy8gRHJvcCBzaGFkb3cgYmVuZWF0aCBmaWJlcmdsYXNzIFBDQlxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwgMCwgMCwgMC42NSknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMjQ7XG4gICAgY3R4LnNoYWRvd09mZnNldFkgPSA4O1xuICAgIGN0eC5maWxsU3R5bGUgPSBDT0xPUlMuc29sZGVyTWFza0Rhcms7XG4gICAgdGhpcy5yb3VuZFJlY3QoYngsIGJ5LCBidywgYmgsIHIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIE1haW4gZW1lcmFsZCBzb2xkZXIgbWFzayB3aXRoIGZpYmVyZ2xhc3Mgd2VhdmVcbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0KGJ4LCBieSwgYncsIGJoLCByKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChieCwgYnksIGJ4ICsgYncsIGJ5ICsgYmgpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIENPTE9SUy5zb2xkZXJNYXNrTGlnaHQpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIENPTE9SUy5zb2xkZXJNYXNrRGFyayk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KGJ4LCBieSwgYncsIGJoKTtcblxuICAgIGlmICh0aGlzLndlYXZlUGF0dGVybikge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMud2VhdmVQYXR0ZXJuO1xuICAgICAgY3R4LmZpbGxSZWN0KGJ4LCBieSwgYncsIGJoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZ29sZCBlZGdlIGNvbm5lY3RvciBmaW5nZXJzIGFsb25nIGJvdHRvbSBlZGdlXG4gICAgY29uc3QgZmluZ2VyQ291bnQgPSBNYXRoLm1pbig4LCBNYXRoLm1heCg0LCBNYXRoLmZsb29yKGxldmVsLmNvbHMgLyAyKSkpO1xuICAgIGNvbnN0IGZpbmdlclcgPSAxMDtcbiAgICBjb25zdCBmaW5nZXJHYXAgPSA2O1xuICAgIGNvbnN0IHRvdGFsRmluZ2VyVyA9IGZpbmdlckNvdW50ICogKGZpbmdlclcgKyBmaW5nZXJHYXApO1xuICAgIGNvbnN0IHN0YXJ0RlggPSBieCArIChidyAtIHRvdGFsRmluZ2VyVykgLyAyO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMzAsIDE4NCwgNzYsIDAuMzUpJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZpbmdlckNvdW50OyBpKyspIHtcbiAgICAgIGN0eC5maWxsUmVjdChzdGFydEZYICsgaSAqIChmaW5nZXJXICsgZmluZ2VyR2FwKSwgYnkgKyBiaCAtIDUsIGZpbmdlclcsIDYpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDaGFtZmVyZWQgZmliZXJnbGFzcyBib2FyZCByaW0gKyB3aGl0ZSBzaWxrc2NyZWVuIGJvcmRlclxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMUQ4MDU4JztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICB0aGlzLnJvdW5kUmVjdChieCwgYnksIGJ3LCBiaCwgcik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjM3LCAyNDUsIDI0MCwgMC4yNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIHRoaXMucm91bmRSZWN0KGJ4ICsgNSwgYnkgKyA1LCBidyAtIDEwLCBiaCAtIDEwLCByIC0gNCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ29ybmVyIGZpZHVjaWFsIG1hcmtzICYgc2lsa3NjcmVlbiBib2FyZCBzdGFtcFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMzcsIDI0NSwgMjQwLCAwLjU1KSc7XG4gICAgY3R4LmZvbnQgPSAnNjAwIDlweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICBgUENCLTAke2xldmVsLmlkfSAvLyAke2xldmVsLnRpdGxlLnRvVXBwZXJDYXNlKCl9YCxcbiAgICAgIGJ4ICsgMTIsXG4gICAgICBieSArIDIsXG4gICAgKTtcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHguZmlsbFRleHQoJzItTEFZRVIgRlItNCcsIGJ4ICsgYncgLSAxMiwgYnkgKyAyKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dyaWQobGV2ZWw6IExldmVsRGVmKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIG1ldHJpY3MgfSA9IHRoaXM7XG4gICAgY29uc3QgeyBvcmlnaW5YLCBvcmlnaW5ZLCBjZWxsU2l6ZSB9ID0gbWV0cmljcztcblxuICAgIC8vIEZhaW50IGdyaWQgaGFpcmxpbmVzXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC4wNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8PSBsZXZlbC5jb2xzOyBjKyspIHtcbiAgICAgIGNvbnN0IHggPSBvcmlnaW5YICsgYyAqIGNlbGxTaXplO1xuICAgICAgY3R4Lm1vdmVUbyh4LCBvcmlnaW5ZKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgb3JpZ2luWSArIG1ldHJpY3MuYm9hcmRIKTtcbiAgICB9XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPD0gbGV2ZWwucm93czsgcisrKSB7XG4gICAgICBjb25zdCB5ID0gb3JpZ2luWSArIHIgKiBjZWxsU2l6ZTtcbiAgICAgIGN0eC5tb3ZlVG8ob3JpZ2luWCwgeSk7XG4gICAgICBjdHgubGluZVRvKG9yaWdpblggKyBtZXRyaWNzLmJvYXJkVywgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIGNlbnRlciBhbGlnbm1lbnQgZG90cyBpbiBlYWNoIHJvdXRhYmxlIGNlbGxcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjMwLCAxODQsIDc2LCAwLjIyKSc7XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCBsZXZlbC5yb3dzOyB5KyspIHtcbiAgICAgIGZvciAobGV0IHggPSAwOyB4IDwgbGV2ZWwuY29sczsgeCsrKSB7XG4gICAgICAgIGNvbnN0IGN4ID0gb3JpZ2luWCArICh4ICsgMC41KSAqIGNlbGxTaXplO1xuICAgICAgICBjb25zdCBjeSA9IG9yaWdpblkgKyAoeSArIDAuNSkgKiBjZWxsU2l6ZTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKGN4LCBjeSwgMS44LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3S2VlcG91dHMobGV2ZWw6IExldmVsRGVmKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIG1ldHJpY3MgfSA9IHRoaXM7XG4gICAgY29uc3Qgck91dGVyID0gbWV0cmljcy5jZWxsU2l6ZSAqIDAuMzQ7XG4gICAgY29uc3QgcklubmVyID0gbWV0cmljcy5jZWxsU2l6ZSAqIDAuMTk7XG5cbiAgICBmb3IgKGNvbnN0IGsgb2YgbGV2ZWwua2VlcG91dHMpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmdyaWRUb0NlbnRlcihrLngsIGsueSk7XG4gICAgICAvLyBTdHJpcGVkIGtlZXBvdXQgYm94XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjMwLCAxODQsIDc2LCAwLjQ1KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICBjdHguc3Ryb2tlUmVjdChcbiAgICAgICAgYy54IC0gbWV0cmljcy5jZWxsU2l6ZSAqIDAuNDQsXG4gICAgICAgIGMueSAtIG1ldHJpY3MuY2VsbFNpemUgKiAwLjQ0LFxuICAgICAgICBtZXRyaWNzLmNlbGxTaXplICogMC44OCxcbiAgICAgICAgbWV0cmljcy5jZWxsU2l6ZSAqIDAuODgsXG4gICAgICApO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcblxuICAgICAgLy8gQnJhc3MgbW91bnRpbmcgcmluZ1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjLngsIGMueSwgck91dGVyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gQ09MT1JTLmdvbGRTaGFkb3c7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuZ29sZDtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gRHJpbGwgaG9sZSBjZW50ZXJcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYy54LCBjLnksIHJJbm5lciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMDcxMjBFJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHJhY2VzKHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUsIGxheWVyOiBMYXllcik6IHZvaWQge1xuICAgIGNvbnN0IHsgY3R4LCBtZXRyaWNzIH0gPSB0aGlzO1xuICAgIGNvbnN0IGlzVG9wID0gbGF5ZXIgPT09ICd0b3AnO1xuICAgIGNvbnN0IGlzRGltbWVkID0gc3RhdGUuYWN0aXZlTGF5ZXIgIT09IGxheWVyO1xuICAgIGNvbnN0IGJhc2VDb2xvciA9IGlzVG9wID8gQ09MT1JTLnRvcFJlZCA6IENPTE9SUy5ib3R0b21CbHVlO1xuICAgIGNvbnN0IGhpQ29sb3IgPSBpc1RvcCA/IENPTE9SUy50b3BSZWRIaWdobGlnaHQgOiBDT0xPUlMuYm90dG9tQmx1ZUhpZ2hsaWdodDtcblxuICAgIGNvbnN0IHNlZ3MgPSBzdGF0ZS5ib2FyZC5zZWdtZW50cy5maWx0ZXIoKHMpID0+IHMubGF5ZXIgPT09IGxheWVyKTtcbiAgICBpZiAoc2Vncy5sZW5ndGggPT09IDApIHJldHVybjtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGN0eC5saW5lSm9pbiA9ICdyb3VuZCc7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gaXNEaW1tZWQgPyAwLjU4IDogMC45NjtcblxuICAgIC8vIFNsaWdodCBkcm9wIHNoYWRvdyBvbiBUb3AgbGF5ZXIgc28gY3Jvc3NpbmdzIHBvcCBpbiAzRCBkZXB0aFxuICAgIGlmIChpc1RvcCkge1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwgMCwgMCwgMC40NSknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSA1O1xuICAgICAgY3R4LnNoYWRvd09mZnNldFkgPSAyO1xuICAgIH1cblxuICAgIGZvciAoY29uc3Qgc2VnIG9mIHNlZ3MpIHtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLmdyaWRUb0NlbnRlcihzZWcuYXgsIHNlZy5heSk7XG4gICAgICBjb25zdCBiID0gdGhpcy5ncmlkVG9DZW50ZXIoc2VnLmJ4LCBzZWcuYnkpO1xuICAgICAgY29uc3QgdGhpY2tuZXNzID1cbiAgICAgICAgc2VnLndpZHRoID09PSAncG93ZXInXG4gICAgICAgICAgPyBNYXRoLm1heCgxMCwgbWV0cmljcy5jZWxsU2l6ZSAqIDAuMzQpXG4gICAgICAgICAgOiBNYXRoLm1heCg1LCBtZXRyaWNzLmNlbGxTaXplICogMC4xNik7XG5cbiAgICAgIC8vIE91dGVyIG1ldGFsbGljIHRyYWNlIHN0cm9rZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYmFzZUNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHRoaWNrbmVzcztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIElubmVyIHNwZWN1bGFyIGNvcHBlciBnbGludFxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICd0cmFuc3BhcmVudCc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBoaUNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gaXNEaW1tZWQgPyAwLjI1IDogMC40NTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLm1heCgxLjUsIHRoaWNrbmVzcyAqIDAuMjgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhhLngsIGEueSk7XG4gICAgICBjdHgubGluZVRvKGIueCwgYi55KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdPdmVyaGVhdGVkRWZmZWN0cyhzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIG1ldHJpY3MgfSA9IHRoaXM7XG4gICAgY29uc3Qgc2VncyA9IHN0YXRlLmxpdmVEcmMub3ZlcmhlYXRlZFNlZ21lbnRzO1xuICAgIGlmIChzZWdzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiA3LjUpO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmxpbmVDYXAgPSAncm91bmQnO1xuICAgIGZvciAoY29uc3Qgc2VnIG9mIHNlZ3MpIHtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLmdyaWRUb0NlbnRlcihzZWcuYXgsIHNlZy5heSk7XG4gICAgICBjb25zdCBiID0gdGhpcy5ncmlkVG9DZW50ZXIoc2VnLmJ4LCBzZWcuYnkpO1xuXG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBDT0xPUlMuaGVhdEdsb3c7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE0ICsgcHVsc2UgKiAxMDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI0OSwgMTE1LCAyMiwgJHswLjU1ICsgcHVsc2UgKiAwLjR9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gTWF0aC5tYXgoMTEsIG1ldHJpY3MuY2VsbFNpemUgKiAwLjMyKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgY3R4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IENPTE9SUy5oZWF0Q29yZTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLm1heCgzLCBtZXRyaWNzLmNlbGxTaXplICogMC4wOSk7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC1zdGF0ZS50aW1lICogMjQ7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGEueCwgYS55KTtcbiAgICAgIGN0eC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VmlhcyhzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIG1ldHJpY3MgfSA9IHRoaXM7XG4gICAgZm9yIChjb25zdCB2aWEgb2Ygc3RhdGUuYm9hcmQudmlhcykge1xuICAgICAgY29uc3QgYyA9IHRoaXMuZ3JpZFRvQ2VudGVyKHZpYS54LCB2aWEueSk7XG4gICAgICBjb25zdCBvdXRlclIgPVxuICAgICAgICB2aWEud2lkdGggPT09ICdwb3dlcidcbiAgICAgICAgICA/IG1ldHJpY3MuY2VsbFNpemUgKiAwLjI4XG4gICAgICAgICAgOiBtZXRyaWNzLmNlbGxTaXplICogMC4yMztcbiAgICAgIGNvbnN0IGhvbGVSID0gb3V0ZXJSICogMC40NjtcblxuICAgICAgLy8gU3VidGxlIGNvcHBlciBoYWxvIHNob3dpbmcgZHVhbC1sYXllciBjb25uZWN0aW9uXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGMueCwgYy55LCBvdXRlclIgKyAyLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMzAsIDE4NCwgNzYsIDAuMjUpJztcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIEdvbGQgYW5udWxhciByaW5nXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGMueCwgYy55LCBvdXRlclIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBDT0xPUlMuZ29sZDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gQ09MT1JTLmdvbGRIaWdobGlnaHQ7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIERyaWxsZWQgY2VudGVyIGhvbGVcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYy54LCBjLnksIGhvbGVSLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwNzEzMEUnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb21wb25lbnRzKHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCB7IGxldmVsLCBsaXZlRHJjIH0gPSBzdGF0ZTtcbiAgICBjb25zdCBuZXRNYXAgPSBuZXcgTWFwKGxldmVsLm5ldHMubWFwKChuKSA9PiBbbi5pZCwgbl0pKTtcblxuICAgIGZvciAoY29uc3QgY29tcCBvZiBsZXZlbC5jb21wb25lbnRzKSB7XG4gICAgICB0aGlzLmRyYXdTaW5nbGVDb21wb25lbnQoY29tcCwgc3RhdGUsIG5ldE1hcCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBhbGwgZ29sZCBwYWRzIG9uIHRvcCBzbyB0aGV5IGFyZSBjcmlzcCBhbmQgaW1tZWRpYXRlbHkgY2xpY2thYmxlXG4gICAgZm9yIChjb25zdCBjb21wIG9mIGxldmVsLmNvbXBvbmVudHMpIHtcbiAgICAgIGZvciAoY29uc3QgcGFkIG9mIGNvbXAucGFkcykge1xuICAgICAgICBjb25zdCBuZXQgPSBuZXRNYXAuZ2V0KHBhZC5uZXRJZCk7XG4gICAgICAgIGNvbnN0IGlzVW5jb25uZWN0ZWQgPSBsaXZlRHJjLnVuY29ubmVjdGVkUGFkcy5zb21lKFxuICAgICAgICAgIChwKSA9PiBwLnggPT09IHBhZC54ICYmIHAueSA9PT0gcGFkLnksXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuZHJhd1BhZChwYWQsIG5ldCwgc3RhdGUsIGlzVW5jb25uZWN0ZWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NpbmdsZUNvbXBvbmVudChcbiAgICBjb21wOiBDb21wb25lbnREZWYsXG4gICAgc3RhdGU6IFJlbmRlckNvbnRleHRTdGF0ZSxcbiAgICBfbmV0TWFwOiBNYXA8c3RyaW5nLCBOZXREZWY+LFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCwgbWV0cmljcyB9ID0gdGhpcztcbiAgICBjb25zdCB7IG9yaWdpblgsIG9yaWdpblksIGNlbGxTaXplIH0gPSBtZXRyaWNzO1xuICAgIGNvbnN0IGluc2V0ID0gTWF0aC5tYXgoNCwgY2VsbFNpemUgKiAwLjEpO1xuICAgIGNvbnN0IHJ4ID0gb3JpZ2luWCArIGNvbXAueCAqIGNlbGxTaXplICsgaW5zZXQ7XG4gICAgY29uc3QgcnkgPSBvcmlnaW5ZICsgY29tcC55ICogY2VsbFNpemUgKyBpbnNldDtcbiAgICBjb25zdCBydyA9IGNvbXAudyAqIGNlbGxTaXplIC0gaW5zZXQgKiAyO1xuICAgIGNvbnN0IHJoID0gY29tcC5oICogY2VsbFNpemUgLSBpbnNldCAqIDI7XG5cbiAgICAvLyBXaGl0ZSBzaWxrc2NyZWVuIG91dGxpbmUgYXJvdW5kIGZvb3RwcmludFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gQ09MT1JTLnNpbGtzY3JlZW5EaW07XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChyeCAtIDMsIHJ5IC0gMywgcncgKyA2LCByaCArIDYsIDcpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIElDIGNoaXAgcGFja2FnZSBzaGFkb3cgJiBtYXR0ZSBlcG94eSBib2R5XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwgMCwgMCwgMC41NSknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LnNoYWRvd09mZnNldFkgPSA0O1xuXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChyeCwgcnksIHJ4ICsgcncsIHJ5ICsgcmgpO1xuICAgIGlmIChjb21wLnR5cGUgPT09ICdiYXR0ZXJ5Jykge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyM0QjU1NjMnKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMUYyOTM3Jyk7XG4gICAgfSBlbHNlIGlmIChjb21wLnR5cGUgPT09ICdjbG9jaycpIHtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjNjQ3NDhCJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzMzNDE1NScpO1xuICAgIH0gZWxzZSBpZiAoY29tcC50eXBlID09PSAnbW90b3InKSB7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAnIzM3NDE1MScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMxODIwMkInKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMyNTJFMzcnKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsIENPTE9SUy5pY0JvZHkpO1xuICAgIH1cbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICB0aGlzLnJvdW5kUmVjdChyeCwgcnksIHJ3LCByaCwgNik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gUGFja2FnZSBiZXZlbCBoaWdobGlnaHRcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuaWNCb3JkZXI7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChyeCwgcnksIHJ3LCByaCwgNik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQ29tcG9uZW50LXNwZWNpZmljIHRhY3RpbGUgZGV0YWlsc1xuICAgIGlmIChjb21wLnR5cGUgPT09ICdsZWQnKSB7XG4gICAgICBjb25zdCBsZWRPbiA9XG4gICAgICAgIHN0YXRlLmZhYlBhc3NBZ2UgPj0gMCB8fCBzdGF0ZS5saXZlRHJjLmNvbm5lY3RlZE5ldHMgPT09IHN0YXRlLmxldmVsLm5ldHMubGVuZ3RoO1xuICAgICAgY29uc3QgY3ggPSByeCArIHJ3ICogMC42NjtcbiAgICAgIGNvbnN0IGN5ID0gcnkgKyByaCAqIDAuMzI7XG4gICAgICBjb25zdCBsciA9IE1hdGgubWluKHJ3LCByaCkgKiAwLjE2O1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGlmIChsZWRPbikge1xuICAgICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzM0RDM5OSc7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTg7XG4gICAgICB9XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgbHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBsZWRPbiA/ICcjMzREMzk5JyA6ICcjMDY0RTNCJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBsZWRPbiA/ICcjQTdGM0QwJyA6ICcjMTBCOTgxJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9IGVsc2UgaWYgKGNvbXAudHlwZSA9PT0gJ21jdScpIHtcbiAgICAgIC8vIFBpbi0xIG9yaWVudGF0aW9uIG5vdGNoXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHJ4ICsgMTAsIHJ5ICsgMTAsIDMuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIzNywgMjQ1LCAyNDAsIDAuNDUpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfSBlbHNlIGlmIChjb21wLnR5cGUgPT09ICd2cmVnJykge1xuICAgICAgLy8gTWV0YWwgaGVhdHNpbmsgdGFiIG9uIGxlZnQgZWRnZVxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRBM0I4JztcbiAgICAgIGN0eC5maWxsUmVjdChyeCArIDIsIHJ5ICsgNCwgNywgcmggLSA4KTtcbiAgICB9XG5cbiAgICAvLyBTaWxrc2NyZWVuIGxhYmVsIHBvc2l0aW9uZWQgYXdheSBmcm9tIHBhZHNcbiAgICBjb25zdCBwYWRTaWRlUmlnaHQgPSBjb21wLnBhZHMuc29tZSgocCkgPT4gcC54ID09PSBjb21wLnggKyBjb21wLncgLSAxKTtcbiAgICBjb25zdCBwYWRTaWRlTGVmdCA9IGNvbXAucGFkcy5zb21lKChwKSA9PiBwLnggPT09IGNvbXAueCk7XG4gICAgbGV0IGxhYmVsWCA9IHJ4ICsgcncgKiAwLjU7XG4gICAgaWYgKHBhZFNpZGVSaWdodCAmJiAhcGFkU2lkZUxlZnQgJiYgY29tcC53ID49IDIpIHtcbiAgICAgIGxhYmVsWCA9IHJ4ICsgcncgKiAwLjM0O1xuICAgIH0gZWxzZSBpZiAocGFkU2lkZUxlZnQgJiYgIXBhZFNpZGVSaWdodCAmJiBjb21wLncgPj0gMikge1xuICAgICAgbGFiZWxYID0gcnggKyBydyAqIDAuNjY7XG4gICAgfVxuICAgIGNvbnN0IGxhYmVsWSA9IGNvbXAudHlwZSA9PT0gJ2xlZCcgPyByeSArIHJoICogMC42NCA6IHJ5ICsgcmggKiAwLjU7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBDT0xPUlMuc2lsa3NjcmVlbjtcbiAgICBjb25zdCB0aXRsZVB4ID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKDE1LCBNYXRoLmZsb29yKGNlbGxTaXplICogMC4yNSkpKTtcbiAgICBjdHguZm9udCA9IGA3MDAgJHt0aXRsZVB4fXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWZgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGNvbXAubGFiZWwsIGxhYmVsWCwgY29tcC5zdWJsYWJlbCAmJiByaCA+IDQ4ID8gbGFiZWxZIC0gNyA6IGxhYmVsWSk7XG5cbiAgICBpZiAoY29tcC5zdWJsYWJlbCAmJiByaCA+IDQ4KSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjM3LCAyNDUsIDI0MCwgMC42MiknO1xuICAgICAgY29uc3Qgc3ViUHggPSBNYXRoLm1heCg4LCBNYXRoLm1pbigxMSwgTWF0aC5mbG9vcihjZWxsU2l6ZSAqIDAuMTcpKSk7XG4gICAgICBjdHguZm9udCA9IGA1MDAgJHtzdWJQeH1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICAgIGN0eC5maWxsVGV4dChjb21wLnN1YmxhYmVsLCBsYWJlbFgsIGxhYmVsWSArIDkpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFkKFxuICAgIHBhZDogUGFkRGVmLFxuICAgIG5ldDogTmV0RGVmIHwgdW5kZWZpbmVkLFxuICAgIHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUsXG4gICAgaXNVbmNvbm5lY3RlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHgsIG1ldHJpY3MgfSA9IHRoaXM7XG4gICAgY29uc3QgYyA9IHRoaXMuZ3JpZFRvQ2VudGVyKHBhZC54LCBwYWQueSk7XG4gICAgY29uc3QgciA9IG1ldHJpY3MucGFkUHg7XG4gICAgY29uc3QgaXNUYXJnZXQgPSBzdGF0ZS5hY3RpdmVOZXRJZCAhPT0gbnVsbCAmJiBzdGF0ZS5hY3RpdmVOZXRJZCA9PT0gcGFkLm5ldElkO1xuICAgIGNvbnN0IGJhZGdlQ29sb3IgPSBuZXQ/LmJhZGdlQ29sb3IgPz8gQ09MT1JTLmdvbGQ7XG5cbiAgICAvLyBQdWxzaW5nIGd1aWRlIHJpbmcgd2hlbiBwbGF5ZXIgaXMgYWN0aXZlbHkgcm91dGluZyB0aGlzIG5ldFxuICAgIGlmIChpc1RhcmdldCkge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbihzdGF0ZS50aW1lICogOCk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjLngsIGMueSwgciArIDQgKyBwdWxzZSAqIDUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGJhZGdlQ29sb3I7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC41NSArIHB1bHNlICogMC40NTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfSBlbHNlIGlmIChpc1VuY29ubmVjdGVkICYmIHN0YXRlLmxldmVsLmlkID09PSAxICYmIHN0YXRlLmJvYXJkLnNlZ21lbnRzLmxlbmd0aCA9PT0gMCAmJiBwYWQubmV0SWQgPT09ICdMRURfU0lHJykge1xuICAgICAgLy8gR2VudGxlIG9uYm9hcmRpbmcgYmVhY29uIG9uIExldmVsIDEgZmlyc3QgcGFkXG4gICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiA1KTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGMueCwgYy55LCByICsgNCArIHB1bHNlICogNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNGRkYxQjgnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNDUgKyBwdWxzZSAqIDAuNDU7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIE5ldC1jb2xvcmVkIGlkZW50aWZpY2F0aW9uIGhhbG9cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjLngsIGMueSwgciArIDIuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiYWRnZUNvbG9yO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMzI7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuXG4gICAgLy8gR29sZCBwbGF0ZWQgcGFkIGJvZHkgKHNxdWFyZS1yb3VuZGVkIGZvciBwb3dlciBuZXRzLCBvY3RhZ29uYWwvcm91bmQgZm9yIHNpZ25hbClcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBDT0xPUlMuZ29sZDtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuZ29sZEhpZ2hsaWdodDtcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGlmIChuZXQ/LmtpbmQgPT09ICdwb3dlcicpIHtcbiAgICAgIHRoaXMucm91bmRSZWN0KGMueCAtIHIsIGMueSAtIHIsIHIgKiAyLCByICogMiwgNCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGMueCwgYy55LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gSW5uZXIgZGFyayBzb2xkZXIgaG9sZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGMueCwgYy55LCByICogMC40MiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzA5MUUxNic7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENyaXNwIG5ldC9waW4gYmFkZ2UgcmlnaHQgb24gb3IgYmVzaWRlIHRoZSBwYWRcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGZvbnRQeCA9IE1hdGgubWF4KDgsIE1hdGgubWluKDExLCBNYXRoLmZsb29yKG1ldHJpY3MuY2VsbFNpemUgKiAwLjE5KSkpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2ZvbnRQeH1weCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGNvbnN0IHRhZ1RleHQgPSBuZXQ/LmtpbmQgPT09ICdwb3dlcicgPyBgXHUyNkExJHtwYWQucGluTGFiZWx9YCA6IHBhZC5waW5MYWJlbDtcbiAgICBjb25zdCB0dyA9IGN0eC5tZWFzdXJlVGV4dCh0YWdUZXh0KS53aWR0aCArIDY7XG4gICAgY29uc3QgdGggPSBmb250UHggKyA0O1xuICAgIGNvbnN0IHR5ID0gYy55IC0gciAtIHRoICogMC41NTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNywgMTgsIDE0LCAwLjg4KSc7XG4gICAgdGhpcy5yb3VuZFJlY3QoYy54IC0gdHcgLyAyLCB0eSAtIHRoIC8gMiwgdHcsIHRoLCAzKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGJhZGdlQ29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgdGhpcy5yb3VuZFJlY3QoYy54IC0gdHcgLyAyLCB0eSAtIHRoIC8gMiwgdHcsIHRoLCAzKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgIGN0eC5maWxsVGV4dCh0YWdUZXh0LCBjLngsIHR5ICsgMC41KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q3Jvc3N0YWxrV2F2ZXMoc3RhdGU6IFJlbmRlckNvbnRleHRTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHBhaXJzID0gc3RhdGUubGl2ZURyYy5jcm9zc3RhbGtQYWlycztcbiAgICBpZiAocGFpcnMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCB7IGN0eCB9ID0gdGhpcztcbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcGFpcnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSBwYWlyc1tpXTtcbiAgICAgIGNvbnN0IGNhID0gdGhpcy5ncmlkVG9DZW50ZXIocC5hLngsIHAuYS55KTtcbiAgICAgIGNvbnN0IGNiID0gdGhpcy5ncmlkVG9DZW50ZXIocC5iLngsIHAuYi55KTtcbiAgICAgIGNvbnN0IG14ID0gKGNhLnggKyBjYi54KSAqIDAuNTtcbiAgICAgIGNvbnN0IG15ID0gKGNhLnkgKyBjYi55KSAqIDAuNTtcbiAgICAgIGNvbnN0IHBoYXNlID0gc3RhdGUudGltZSAqIDEwICsgaSAqIDEuMztcblxuICAgICAgLy8gR2xvd2luZyBFTUkgaW50ZXJmZXJlbmNlIGFyY1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaSAlIDIgPT09IDAgPyBDT0xPUlMuZW1pUHVycGxlIDogQ09MT1JTLmVtaUFtYmVyO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gQ09MT1JTLmVtaVB1cnBsZTtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY29uc3Qgc3RlcHMgPSA4O1xuICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPD0gc3RlcHM7IHMrKykge1xuICAgICAgICBjb25zdCB0ID0gcyAvIHN0ZXBzO1xuICAgICAgICBjb25zdCBieCA9IGNhLnggKyAoY2IueCAtIGNhLngpICogdDtcbiAgICAgICAgY29uc3QgYnkgPSBjYS55ICsgKGNiLnkgLSBjYS55KSAqIHQ7XG4gICAgICAgIGNvbnN0IGFtcCA9IE1hdGguc2luKHQgKiBNYXRoLlBJKSAqIDcgKiBNYXRoLnNpbihwaGFzZSArIHQgKiA5KTtcbiAgICAgICAgY29uc3QgZHggPSBjYi54IC0gY2EueDtcbiAgICAgICAgY29uc3QgZHkgPSBjYi55IC0gY2EueTtcbiAgICAgICAgY29uc3QgbGVuID0gTWF0aC5oeXBvdChkeCwgZHkpIHx8IDE7XG4gICAgICAgIGNvbnN0IG54ID0gLWR5IC8gbGVuO1xuICAgICAgICBjb25zdCBueSA9IGR4IC8gbGVuO1xuICAgICAgICBjb25zdCBweCA9IGJ4ICsgbnggKiBhbXA7XG4gICAgICAgIGNvbnN0IHB5ID0gYnkgKyBueSAqIGFtcDtcbiAgICAgICAgaWYgKHMgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIFNtYWxsIEVNSSBwdWxzZSByaW5nIGF0IG1pZHBvaW50XG4gICAgICBjb25zdCByID0gNCArIDMgKiAoMC41ICsgMC41ICogTWF0aC5zaW4ocGhhc2UpKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobXgsIG15LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTEsIDE5MSwgMzYsIDAuOCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hvdmVyUHJldmlldyhzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBob3ZlckNlbGwsIGFjdGl2ZUxheWVyLCBhY3RpdmVUb29sLCBhY3RpdmVXaWR0aCB9ID0gc3RhdGU7XG4gICAgaWYgKCFob3ZlckNlbGwpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgbWV0cmljcyB9ID0gdGhpcztcbiAgICBjb25zdCBjID0gdGhpcy5ncmlkVG9DZW50ZXIoaG92ZXJDZWxsLngsIGhvdmVyQ2VsbC55KTtcbiAgICBjb25zdCBoYWxmID0gbWV0cmljcy5jZWxsU2l6ZSAqIDAuNDQ7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmIChhY3RpdmVUb29sID09PSAnZXJhc2UnKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZCNzE4NSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgM10pO1xuICAgICAgY3R4LnN0cm9rZVJlY3QoYy54IC0gaGFsZiwgYy55IC0gaGFsZiwgaGFsZiAqIDIsIGhhbGYgKiAyKTtcbiAgICB9IGVsc2UgaWYgKGFjdGl2ZVRvb2wgPT09ICd2aWEnKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBDT0xPUlMuZ29sZDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGMueCwgYy55LCBtZXRyaWNzLmNlbGxTaXplICogMC4yNywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjb2wgPSBhY3RpdmVMYXllciA9PT0gJ3RvcCcgPyBDT0xPUlMudG9wUmVkIDogQ09MT1JTLmJvdHRvbUJsdWU7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2w7XG4gICAgICBjdHgubGluZVdpZHRoID0gYWN0aXZlV2lkdGggPT09ICdwb3dlcicgPyAzIDogMS44O1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43NTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGMueCAtIGhhbGYsIGMueSAtIGhhbGYsIGhhbGYgKiAyLCBoYWxmICogMiwgNSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEcmNIaWdobGlnaHRzKHN0YXRlOiBSZW5kZXJDb250ZXh0U3RhdGUpOiB2b2lkIHtcbiAgICBpZiAoc3RhdGUuZHJjSGlnaGxpZ2h0Q2VsbHMubGVuZ3RoID09PSAwIHx8IHN0YXRlLmRyY0hpZ2hsaWdodEFnZSA+IDYpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgbWV0cmljcyB9ID0gdGhpcztcbiAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiA5KTtcbiAgICBjb25zdCBmYWRlID0gTWF0aC5tYXgoMCwgMSAtIE1hdGgubWF4KDAsIHN0YXRlLmRyY0hpZ2hsaWdodEFnZSAtIDQpIC8gMik7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9ICgwLjU1ICsgcHVsc2UgKiAwLjQ1KSAqIGZhZGU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNGQUNDMTUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgY29uc3QgciA9IG1ldHJpY3MuY2VsbFNpemUgKiAwLjQ1O1xuICAgIGZvciAoY29uc3QgY2VsbCBvZiBzdGF0ZS5kcmNIaWdobGlnaHRDZWxscykge1xuICAgICAgY29uc3QgYyA9IHRoaXMuZ3JpZFRvQ2VudGVyKGNlbGwueCwgY2VsbC55KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoYy54LCBjLnksIHIgKyBwdWxzZSAqIDMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NwYXJrcyhzdGF0ZTogUmVuZGVyQ29udGV4dFN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgeyBjdHggfSA9IHRoaXM7XG4gICAgZm9yIChjb25zdCBzcCBvZiBzdGF0ZS5zcGFya3MpIHtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCBzcC5hZ2UgLyBzcC5kdXJhdGlvbik7XG4gICAgICBjb25zdCBhbHBoYSA9IDEgLSB0ICogdDtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmdyaWRUb0NlbnRlcihzcC54LCBzcC55KTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuXG4gICAgICAvLyBFbGVjdHJpYyBsaWdodG5pbmcgYm9sdHMgcmFkaWF0aW5nIGZyb20gY29sbGlzaW9uXG4gICAgICBjb25zdCBib2x0Q291bnQgPSA3O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBib2x0Q291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoaSAvIGJvbHRDb3VudCkgKiBNYXRoLlBJICogMiArIHNwLnNlZWQ7XG4gICAgICAgIGNvbnN0IGxlbiA9ICgxNCArIDI2ICogdCkgKiAoMC43ICsgMC4zICogTWF0aC5zaW4oaSAqIDMuMSArIHNwLnNlZWQpKTtcbiAgICAgICAgY29uc3QgbXggPSBjLnggKyBNYXRoLmNvcyhhbmcgKyAwLjI1KSAqIChsZW4gKiAwLjU1KTtcbiAgICAgICAgY29uc3QgbXkgPSBjLnkgKyBNYXRoLnNpbihhbmcgKyAwLjI1KSAqIChsZW4gKiAwLjU1KTtcbiAgICAgICAgY29uc3QgZXggPSBjLnggKyBNYXRoLmNvcyhhbmcpICogbGVuO1xuICAgICAgICBjb25zdCBleSA9IGMueSArIE1hdGguc2luKGFuZykgKiBsZW47XG5cbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaSAlIDIgPT09IDAgPyAnI0ZFRjA4QScgOiAnIzM4QkRGOCc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhjLngsIGMueSk7XG4gICAgICAgIGN0eC5saW5lVG8obXgsIG15KTtcbiAgICAgICAgY3R4LmxpbmVUbyhleCwgZXkpO1xuICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIEJyaWdodCBmbGFzaCBjb3JlXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGMueCwgYy55LCA4ICogKDEgLSB0ICogMC41KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGRkZGJztcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIEZsb2F0aW5nIFwiU0hPUlQgQ0lSQ1VJVCFcIiBiYWRnZVxuICAgICAgY29uc3QgZmxvYXRZID0gYy55IC0gMjQgLSB0ICogMjI7XG4gICAgICBjdHguZm9udCA9ICc3MDAgMTJweCBcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGNvbnN0IHR3ID0gY3R4Lm1lYXN1cmVUZXh0KHNwLnRleHQpLndpZHRoICsgMTY7XG4gICAgICBjb25zdCB0aCA9IDIyO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEyNywgMjksIDI5LCAwLjk0KSc7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjLnggLSB0dyAvIDIsIGZsb2F0WSAtIHRoIC8gMiwgdHcsIHRoLCA2KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZBQ0MxNSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoYy54IC0gdHcgLyAyLCBmbG9hdFkgLSB0aCAvIDIsIHR3LCB0aCwgNik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0ZFRjA4QSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoc3AudGV4dCwgYy54LCBmbG9hdFkgKyAwLjUpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdGYWJyaWNhdGlvblBhc3Moc3RhdGU6IFJlbmRlckNvbnRleHRTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3R4LCBtZXRyaWNzIH0gPSB0aGlzO1xuICAgIGNvbnN0IGFnZSA9IHN0YXRlLmZhYlBhc3NBZ2U7XG4gICAgY29uc3QgcGFkID0gMTA7XG4gICAgY29uc3QgYnggPSBtZXRyaWNzLm9yaWdpblggLSBwYWQ7XG4gICAgY29uc3QgYnkgPSBtZXRyaWNzLm9yaWdpblkgLSBwYWQ7XG4gICAgY29uc3QgYncgPSBtZXRyaWNzLmJvYXJkVyArIHBhZCAqIDI7XG4gICAgY29uc3QgYmggPSBtZXRyaWNzLmJvYXJkSCArIHBhZCAqIDI7XG5cbiAgICAvLyAxLiBEaWFnb25hbCBnbG9zc3kgc29sZGVyLW1hc2sgc2hlZW4gc3dlZXBcbiAgICBpZiAoYWdlIDwgMS4yKSB7XG4gICAgICBjb25zdCBzd2VlcFQgPSBhZ2UgLyAxLjI7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoYngsIGJ5LCBidywgYmgsIDEyKTtcbiAgICAgIGN0eC5jbGlwKCk7XG4gICAgICBjb25zdCBzeCA9IGJ4IC0gYncgKiAwLjMgKyBzd2VlcFQgKiAoYncgKiAxLjYpO1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChzeCAtIDYwLCBieSwgc3ggKyA2MCwgYnkgKyBiaCk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI1NSwgMjU1LCAwKScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgxNjcsIDI0MywgMjA4LCAwLjM0KScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KGJ4LCBieSwgYncsIGJoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gMi4gQ3Jpc3AgYW5nbGVkIGdyZWVuIFwiRkFCUklDQVRJT04gUEFTU0VEXCIgc3RhbXBcbiAgICBjb25zdCBzdGFtcFQgPSBNYXRoLm1pbigxLCBhZ2UgLyAwLjMyKTtcbiAgICBjb25zdCBzY2FsZSA9IDEuNSAtIDAuNSAqIHRoaXMuZWFzZU91dEJhY2soc3RhbXBUKTtcbiAgICBjb25zdCBjeCA9IGJ4ICsgYncgKiAwLjU7XG4gICAgY29uc3QgY3kgPSBieSArIGJoICogMC41O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgY3R4LnJvdGF0ZSgtMC4xKTtcbiAgICBjdHguc2NhbGUoc2NhbGUsIHNjYWxlKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1pbigxLCBhZ2UgLyAwLjE4KTtcblxuICAgIGNvbnN0IHcgPSBNYXRoLm1pbihidyAqIDAuODIsIDMxMCk7XG4gICAgY29uc3QgaCA9IDYyO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg2LCA3OCwgNTksIDAuOTIpJztcbiAgICB0aGlzLnJvdW5kUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgMTApO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzM0RDM5OSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICB0aGlzLnJvdW5kUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgMTApO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE2NywgMjQzLCAyMDgsIDAuNTUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIHRoaXMucm91bmRSZWN0KC13IC8gMiArIDUsIC1oIC8gMiArIDUsIHcgLSAxMCwgaCAtIDEwLCA2KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNFQ0ZERjUnO1xuICAgIGN0eC5mb250ID0gJzcwMCAyMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdGQUJSSUNBVElPTiBQQVNTRUQnLCAwLCAtNik7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyM2RUU3QjcnO1xuICAgIGN0eC5mb250ID0gJzYwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dCgnMCBEUkMgRVJST1JTIFx1MjAyMiBSRUFEWSBGT1IgUFJPRFVDVElPTicsIDAsIDE0KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBlYXNlT3V0QmFjayh4OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IGMxID0gMS43MDE1ODtcbiAgICBjb25zdCBjMyA9IGMxICsgMTtcbiAgICByZXR1cm4gMSArIGMzICogTWF0aC5wb3coeCAtIDEsIDMpICsgYzEgKiBNYXRoLnBvdyh4IC0gMSwgMik7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB7IGN0eCB9ID0gdGhpcztcbiAgICBjb25zdCByciA9IE1hdGgubWluKHIsIHcgLyAyLCBoIC8gMik7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHJyLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcnIpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCBycik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCBycik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCBycik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgbG9hZFN0YXRlLFxuICBzYXZlU3RhdGUsXG4gIHJlZ2lzdGVyQXV0b1NhdmUsXG59IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU291bmRFbmdpbmUgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENPTkNFUFRTLCBDT05DRVBUX09SREVSIH0gZnJvbSAnLi9jb25jZXB0cyc7XG5pbXBvcnQge1xuICBldmFsdWF0ZURyYyxcbiAgZ2V0QW55TmV0QXRDZWxsLFxuICBnZXRDZWxsTmV0T25MYXllcixcbiAgZ2V0UGFkQXQsXG4gIGlzQmxvY2tlZENlbGwsXG59IGZyb20gJy4vZHJjJztcbmltcG9ydCB7IExFVkVMUywgZ2V0VHV0b3JpYWxIaW50IH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHsgUGNiUmVuZGVyZXIgfSBmcm9tICcuL3JlbmRlcmVyJztcbmltcG9ydCB0eXBlIHtcbiAgQm9hcmRTdGF0ZSxcbiAgQ29uY2VwdElkLFxuICBEcmNSZXN1bHQsXG4gIEdyaWRQb3MsXG4gIExheWVyLFxuICBMZXZlbERlZixcbiAgU2F2ZURhdGEsXG4gIFNjcmVlblN0YXRlLFxuICBTZWdtZW50LFxuICBTcGFya0VmZmVjdCxcbiAgVG9vbE1vZGUsXG4gIFRyYWNlV2lkdGgsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB1bmxvY2tlZExldmVsOiAwLFxuICBjb21wbGV0ZWRMZXZlbHM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICBzY29yZTogMCxcbn07XG5cbmZ1bmN0aW9uIGNsb25lQm9hcmQoYjogQm9hcmRTdGF0ZSk6IEJvYXJkU3RhdGUge1xuICByZXR1cm4ge1xuICAgIHNlZ21lbnRzOiBiLnNlZ21lbnRzLm1hcCgocykgPT4gKHsgLi4ucyB9KSksXG4gICAgdmlhczogYi52aWFzLm1hcCgodikgPT4gKHsgLi4udiB9KSksXG4gIH07XG59XG5cbmZ1bmN0aW9uIHNhbWVTZWdtZW50KGE6IFNlZ21lbnQsIGI6IFNlZ21lbnQpOiBib29sZWFuIHtcbiAgaWYgKGEubGF5ZXIgIT09IGIubGF5ZXIpIHJldHVybiBmYWxzZTtcbiAgcmV0dXJuIChcbiAgICAoYS5heCA9PT0gYi5heCAmJiBhLmF5ID09PSBiLmF5ICYmIGEuYnggPT09IGIuYnggJiYgYS5ieSA9PT0gYi5ieSkgfHxcbiAgICAoYS5heCA9PT0gYi5ieCAmJiBhLmF5ID09PSBiLmJ5ICYmIGEuYnggPT09IGIuYXggJiYgYS5ieSA9PT0gYi5heSlcbiAgKTtcbn1cblxuY2xhc3MgQ29wcGVyVHJhY2VDcmFmdGVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGJvYXJkV3JhcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVuZGVyZXI6IFBjYlJlbmRlcmVyO1xuICBwcml2YXRlIHNvdW5kOiBTb3VuZEVuZ2luZTtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBib2FyZDogQm9hcmRTdGF0ZSA9IHsgc2VnbWVudHM6IFtdLCB2aWFzOiBbXSB9O1xuICBwcml2YXRlIHVuZG9TdGFjazogQm9hcmRTdGF0ZVtdID0gW107XG4gIHByaXZhdGUgbGl2ZURyYzogRHJjUmVzdWx0O1xuXG4gIC8vIFRvb2wgc3RhdGVcbiAgcHJpdmF0ZSBhY3RpdmVMYXllcjogTGF5ZXIgPSAndG9wJztcbiAgcHJpdmF0ZSBhY3RpdmVXaWR0aDogVHJhY2VXaWR0aCA9ICdzaWduYWwnO1xuICBwcml2YXRlIGFjdGl2ZVRvb2w6IFRvb2xNb2RlID0gJ3JvdXRlJztcbiAgcHJpdmF0ZSBhY3RpdmVOZXRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VsZWN0ZWROZXRGaWx0ZXI6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFBvaW50ZXIgJiByb3V0aW5nIHN0YXRlXG4gIHByaXZhdGUgaXNQb2ludGVyRG93biA9IGZhbHNlO1xuICBwcml2YXRlIGlzUmlnaHRFcmFzaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgcm91dGluZ1RpcDogR3JpZFBvcyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhvdmVyQ2VsbDogR3JpZFBvcyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RSb3V0ZUhpc3RvcnlQdXNoZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcblxuICAvLyBWaXN1YWwgZWZmZWN0c1xuICBwcml2YXRlIHNwYXJrczogU3BhcmtFZmZlY3RbXSA9IFtdO1xuICBwcml2YXRlIGRyY0hpZ2hsaWdodENlbGxzOiBHcmlkUG9zW10gPSBbXTtcbiAgcHJpdmF0ZSBkcmNIaWdobGlnaHRBZ2UgPSA5OTtcbiAgcHJpdmF0ZSBkcmNCYW5uZXJPdmVycmlkZToge1xuICAgIGtpbmQ6ICd3YXJuJyB8ICdlcnJvcicgfCAncGFzcyc7XG4gICAgYmFkZ2U6IHN0cmluZztcbiAgICB0ZXh0OiBzdHJpbmc7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmYWJQYXNzQWdlID0gLTE7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZk1zID0gMDtcblxuICAvLyBET00gcmVmc1xuICBwcml2YXRlIGVsVGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZWxDb25jZXB0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZWxHbG9zc2FyeU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3Nhcnktb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBlbFZpY3RvcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBlbExldmVsS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1sZXZlbC1raWNrZXInKSE7XG4gIHByaXZhdGUgZWxMZXZlbE5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxldmVsLW5hbWUnKSE7XG4gIHByaXZhdGUgZWxOZXRDaGlwcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCduZXQtY2hpcHMnKSE7XG4gIHByaXZhdGUgZWxIaW50QmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtYmFyJykhO1xuICBwcml2YXRlIGVsSGludEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hpbnQtYmFkZ2UnKSE7XG4gIHByaXZhdGUgZWxIaW50VGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LXRleHQnKSE7XG4gIHByaXZhdGUgZWxCdG5QcmV2ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wcmV2LWxldmVsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5OZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWxldmVsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5MYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGF5ZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbExheWVyU3dhdGNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xheWVyLXN3YXRjaCcpITtcbiAgcHJpdmF0ZSBlbExheWVyTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGF5ZXItbGFiZWwnKSE7XG4gIHByaXZhdGUgZWxCdG5XaWR0aCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2lkdGgnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFdpZHRoTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2lkdGgtbGFiZWwnKSE7XG4gIHByaXZhdGUgZWxCdG5WaWEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZpYScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuRXJhc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWVyYXNlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5VbmRvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi11bmRvJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5DbGVhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkRyYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZHJjJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEcmNCdG5MYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmMtYnRuLWxhYmVsJykhO1xuICBwcml2YXRlIGVsQnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BjYi1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmJvYXJkV3JhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib2FyZC13cmFwJykhO1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgUGNiUmVuZGVyZXIodGhpcy5jYW52YXMpO1xuICAgIHRoaXMuc291bmQgPSBuZXcgU291bmRFbmdpbmUoKTtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLmxpdmVEcmMgPSBldmFsdWF0ZURyYyh0aGlzLmN1cnJlbnRMZXZlbCwgdGhpcy5ib2FyZCk7XG5cbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLmJpbmRVaSgpO1xuICAgIHRoaXMuYmluZENhbnZhc0V2ZW50cygpO1xuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgZ2V0IGN1cnJlbnRMZXZlbCgpOiBMZXZlbERlZiB7XG4gICAgcmV0dXJuIExFVkVMU1t0aGlzLmxldmVsSW5kZXhdO1xuICB9XG5cbiAgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgICBkb2N1bWVudC5mb250cz8ucmVhZHk/LmNhdGNoKCgpID0+IHVuZGVmaW5lZCksXG4gICAgICB0aGlzLnNvdW5kLmluaXQoKSxcbiAgICAgIHRoaXMuaHlkcmF0ZVNhdmUoKSxcbiAgICBdKTtcblxuICAgIHRoaXMubG9hZExldmVsKDAsIGZhbHNlKTtcbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgc2F2ZV9zbG90XzE6IHRoaXMuc2F2ZSB9KSwge1xuICAgICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAgfSk7XG5cbiAgICB0aGlzLmxhc3RSYWZNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgobm93KSA9PiB0aGlzLmxvb3Aobm93KSk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KCdzYXZlX3Nsb3RfMScsIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIGNvbnN0IHVubG9ja2VkID0gTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZExldmVsKVxuICAgICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIE51bWJlcihyYXcudW5sb2NrZWRMZXZlbCkpKVxuICAgICAgICAgIDogMDtcbiAgICAgICAgY29uc3Qgc2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUocmF3LnNjb3JlKSA/IE51bWJlcihyYXcuc2NvcmUpIDogMDtcbiAgICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgICAgdW5sb2NrZWRMZXZlbDogdW5sb2NrZWQsXG4gICAgICAgICAgY29tcGxldGVkTGV2ZWxzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRMZXZlbHMpXG4gICAgICAgICAgICA/IHJhdy5jb21wbGV0ZWRMZXZlbHMuZmlsdGVyKChuKSA9PiBOdW1iZXIuaXNGaW5pdGUobikpXG4gICAgICAgICAgICA6IFtdLFxuICAgICAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShyYXcuc2VlbkNvbmNlcHRzKVxuICAgICAgICAgICAgPyAocmF3LnNlZW5Db25jZXB0cyBhcyBDb25jZXB0SWRbXSlcbiAgICAgICAgICAgIDogW10sXG4gICAgICAgICAgc2NvcmUsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLnNhdmUgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RTYXZlKCk6IHZvaWQge1xuICAgIHNhdmVTdGF0ZSgnc2F2ZV9zbG90XzEnLCB0aGlzLnNhdmUpLmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1saXN0JykhO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpZCBvZiBDT05DRVBUX09SREVSKSB7XG4gICAgICBjb25zdCBjID0gQ09OQ0VQVFNbaWRdO1xuICAgICAgY29uc3QgZGl2ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBkaXYuY2xhc3NOYW1lID0gJ2dsb3NzYXJ5LWl0ZW0nO1xuICAgICAgZGl2LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGg0PiR7Yy50aXRsZX08L2g0PlxuICAgICAgICA8cD4ke2Muc3VtbWFyeX08L3A+XG4gICAgICAgIDxwIHN0eWxlPVwibWFyZ2luLXRvcDo2cHg7Y29sb3I6I0E3RjNEMDtcIj48c3Ryb25nPlRpcDo8L3N0cm9uZz4gJHtjLnRpcH08L3A+XG4gICAgICBgO1xuICAgICAgbGlzdC5hcHBlbmRDaGlsZChkaXYpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZFVpKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0R2FtZSA9ICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJykgcmV0dXJuO1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5UGFkQ2xpY2soKTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgZG9jdW1lbnQuYm9keS5jbGFzc0xpc3QucmVtb3ZlKCdpcy10aXRsZScpO1xuICAgICAgdGhpcy5lbFRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgICB0aGlzLm1heWJlU2hvd0xldmVsQ29uY2VwdCh0aGlzLmN1cnJlbnRMZXZlbCk7XG4gICAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIH07XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3RhcnRHYW1lKTtcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5lbFRpdGxlT3ZlcmxheSkgc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlQYWRDbGljaygpO1xuICAgICAgdGhpcy5lbENvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc291bmQucGxheVBhZENsaWNrKCk7XG4gICAgICB0aGlzLmVsR2xvc3NhcnlPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeS1jbG9zZScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheVBhZENsaWNrKCk7XG4gICAgICB0aGlzLmVsR2xvc3NhcnlPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBsYXktYWxsJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5UGFkQ2xpY2soKTtcbiAgICAgIHRoaXMuZWxWaWN0b3J5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwoMCwgZmFsc2UpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blByZXYuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5sZXZlbEluZGV4ID4gMCkge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlQYWRDbGljaygpO1xuICAgICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggLSAxLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5OZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMubGV2ZWxJbmRleCA8IExFVkVMUy5sZW5ndGggLSAxKSB7XG4gICAgICAgIHRoaXMuc291bmQucGxheVBhZENsaWNrKCk7XG4gICAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCArIDEsIHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkxheWVyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy50b2dnbGVMYXllcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bldpZHRoLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy50b2dnbGVXaWR0aCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blZpYS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwuYWxsb3dMYXllcnMpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZVRvb2wgPT09ICd2aWEnKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlVG9vbCA9ICdyb3V0ZSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmFjdGl2ZVRvb2wgPSAndmlhJztcbiAgICAgIH1cbiAgICAgIHRoaXMuc291bmQucGxheVBhZENsaWNrKCk7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bkVyYXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hY3RpdmVUb29sID0gdGhpcy5hY3RpdmVUb29sID09PSAnZXJhc2UnID8gJ3JvdXRlJyA6ICdlcmFzZSc7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlQYWRDbGljaygpO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5VbmRvLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy51bmRvKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuQ2xlYXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAodGhpcy5ib2FyZC5zZWdtZW50cy5sZW5ndGggPT09IDAgJiYgdGhpcy5ib2FyZC52aWFzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgICAgdGhpcy5wdXNoVW5kbygpO1xuICAgICAgdGhpcy5ib2FyZCA9IHsgc2VnbWVudHM6IFtdLCB2aWFzOiBbXSB9O1xuICAgICAgdGhpcy5mYWJQYXNzQWdlID0gLTE7XG4gICAgICB0aGlzLmRyY0Jhbm5lck92ZXJyaWRlID0gbnVsbDtcbiAgICAgIHRoaXMuZHJjSGlnaGxpZ2h0Q2VsbHMgPSBbXTtcbiAgICAgIHRoaXMuc291bmQucGxheUVyYXNlKCk7XG4gICAgICB0aGlzLnJlY29tcHV0ZUxpdmVEcmMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5EcmMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBpZiAodGhpcy5mYWJQYXNzQWdlID49IDApIHtcbiAgICAgICAgdGhpcy5hZHZhbmNlQWZ0ZXJQYXNzKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnJ1bkZ1bGxEcmMoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuZWxCdG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmQoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSEuY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5lbENvbmNlcHRPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcgfHwgZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuZWxDb25jZXB0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5lbEdsb3NzYXJ5T3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5lbEdsb3NzYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG4gICAgICBpZiAoa2V5ID09PSAndGFiJyB8fCBrZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudG9nZ2xlTGF5ZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnMScpIHtcbiAgICAgICAgdGhpcy5zZXRMYXllcigndG9wJyk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJzInKSB7XG4gICAgICAgIHRoaXMuc2V0TGF5ZXIoJ2JvdHRvbScpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICd3Jykge1xuICAgICAgICB0aGlzLnRvZ2dsZVdpZHRoKCk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ3YnKSB7XG4gICAgICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwuYWxsb3dMYXllcnMpIHJldHVybjtcbiAgICAgICAgLy8gSWYgYWN0aXZlbHkgcm91dGluZyBvciBob3ZlcmluZyBhIHZhbGlkIHRyYWNlIGNlbGwsIGRyaWxsIHZpYSByaWdodCBhd2F5IVxuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLnJvdXRpbmdUaXAgPz8gdGhpcy5ob3ZlckNlbGw7XG4gICAgICAgIGlmICh0YXJnZXQgJiYgdGhpcy50cnlQbGFjZVZpYUF0KHRhcmdldC54LCB0YXJnZXQueSkpIHtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5hY3RpdmVUb29sID0gdGhpcy5hY3RpdmVUb29sID09PSAndmlhJyA/ICdyb3V0ZScgOiAndmlhJztcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5UGFkQ2xpY2soKTtcbiAgICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAneCcgfHwga2V5ID09PSAnYmFja3NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmICh0aGlzLmhvdmVyQ2VsbCkge1xuICAgICAgICAgIHRoaXMuZXJhc2VBdCh0aGlzLmhvdmVyQ2VsbC54LCB0aGlzLmhvdmVyQ2VsbC55LCB0cnVlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnVuZG8oKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICd6Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudW5kbygpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdlbnRlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5mYWJQYXNzQWdlID49IDApIHtcbiAgICAgICAgICB0aGlzLmFkdmFuY2VBZnRlclBhc3MoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnJ1bkZ1bGxEcmMoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ2FudmFzRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ2NvbnRleHRtZW51JywgKGUpID0+IGUucHJldmVudERlZmF1bHQoKSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuXG4gICAgICBjb25zdCBjZWxsID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub0dyaWQoZS5jbGllbnRYLCBlLmNsaWVudFksIHRoaXMuY3VycmVudExldmVsKTtcbiAgICAgIHRoaXMuaG92ZXJDZWxsID0gY2VsbDtcbiAgICAgIGlmICghY2VsbCkgcmV0dXJuO1xuXG4gICAgICB0aGlzLmRyY0Jhbm5lck92ZXJyaWRlID0gbnVsbDtcbiAgICAgIHRoaXMuZmFiUGFzc0FnZSA9IC0xO1xuXG4gICAgICBpZiAoZS5idXR0b24gPT09IDIgfHwgdGhpcy5hY3RpdmVUb29sID09PSAnZXJhc2UnKSB7XG4gICAgICAgIHRoaXMuaXNQb2ludGVyRG93biA9IHRydWU7XG4gICAgICAgIHRoaXMuaXNSaWdodEVyYXNpbmcgPSB0cnVlO1xuICAgICAgICB0aGlzLmxhc3RSb3V0ZUhpc3RvcnlQdXNoZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5lcmFzZUF0KGNlbGwueCwgY2VsbC55LCB0cnVlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5hY3RpdmVUb29sID09PSAndmlhJykge1xuICAgICAgICB0aGlzLnRyeVBsYWNlVmlhQXQoY2VsbC54LCBjZWxsLnkpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIFJvdXRpbmcgbW9kZTogZmluZCBuZXQgc3RhcnRpbmcgYXQgdGhpcyBjZWxsIChwYWQsIHZpYSwgb3IgZXhpc3RpbmcgdHJhY2Ugb24gYWN0aXZlIGxheWVyKVxuICAgICAgY29uc3QgcGFkID0gZ2V0UGFkQXQodGhpcy5jdXJyZW50TGV2ZWwsIGNlbGwueCwgY2VsbC55KTtcbiAgICAgIGNvbnN0IG5ldE9uTGF5ZXIgPVxuICAgICAgICBwYWQ/Lm5ldElkID8/XG4gICAgICAgIGdldENlbGxOZXRPbkxheWVyKFxuICAgICAgICAgIHRoaXMuY3VycmVudExldmVsLFxuICAgICAgICAgIHRoaXMuYm9hcmQsXG4gICAgICAgICAgY2VsbC54LFxuICAgICAgICAgIGNlbGwueSxcbiAgICAgICAgICB0aGlzLmFjdGl2ZUxheWVyLFxuICAgICAgICApO1xuXG4gICAgICBpZiAoIW5ldE9uTGF5ZXIpIHtcbiAgICAgICAgLy8gQ2hlY2sgaWYgdGhlcmUgaXMgYSB0cmFjZSBvbiB0aGUgb3Bwb3NpdGUgbGF5ZXIgc28gd2UgY2FuIGhlbHBmdWxseSBzd2l0Y2ggb3IgaW5mb3JtXG4gICAgICAgIGNvbnN0IG90aGVyTGF5ZXI6IExheWVyID0gdGhpcy5hY3RpdmVMYXllciA9PT0gJ3RvcCcgPyAnYm90dG9tJyA6ICd0b3AnO1xuICAgICAgICBjb25zdCBuZXRPdGhlciA9IGdldENlbGxOZXRPbkxheWVyKFxuICAgICAgICAgIHRoaXMuY3VycmVudExldmVsLFxuICAgICAgICAgIHRoaXMuYm9hcmQsXG4gICAgICAgICAgY2VsbC54LFxuICAgICAgICAgIGNlbGwueSxcbiAgICAgICAgICBvdGhlckxheWVyLFxuICAgICAgICApO1xuICAgICAgICBpZiAobmV0T3RoZXIgJiYgdGhpcy5jdXJyZW50TGV2ZWwuYWxsb3dMYXllcnMpIHtcbiAgICAgICAgICB0aGlzLmFjdGl2ZUxheWVyID0gb3RoZXJMYXllcjtcbiAgICAgICAgICB0aGlzLmFjdGl2ZU5ldElkID0gbmV0T3RoZXI7XG4gICAgICAgICAgdGhpcy5yb3V0aW5nVGlwID0geyAuLi5jZWxsIH07XG4gICAgICAgICAgdGhpcy5pc1BvaW50ZXJEb3duID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmlzUmlnaHRFcmFzaW5nID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5sYXN0Um91dGVIaXN0b3J5UHVzaGVkID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5TGF5ZXJGbGlwKG90aGVyTGF5ZXIpO1xuICAgICAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmFjdGl2ZU5ldElkID0gbmV0T25MYXllcjtcbiAgICAgIHRoaXMucm91dGluZ1RpcCA9IHsgLi4uY2VsbCB9O1xuICAgICAgdGhpcy5pc1BvaW50ZXJEb3duID0gdHJ1ZTtcbiAgICAgIHRoaXMuaXNSaWdodEVyYXNpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMubGFzdFJvdXRlSGlzdG9yeVB1c2hlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5UGFkQ2xpY2soKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICBjb25zdCBjZWxsID0gdGhpcy5yZW5kZXJlci5zY3JlZW5Ub0dyaWQoZS5jbGllbnRYLCBlLmNsaWVudFksIHRoaXMuY3VycmVudExldmVsKTtcbiAgICAgIHRoaXMuaG92ZXJDZWxsID0gY2VsbDtcbiAgICAgIGlmICghdGhpcy5pc1BvaW50ZXJEb3duIHx8ICFjZWxsIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgaWYgKHRoaXMuaXNSaWdodEVyYXNpbmcpIHtcbiAgICAgICAgdGhpcy5lcmFzZUF0KGNlbGwueCwgY2VsbC55LCAhdGhpcy5sYXN0Um91dGVIaXN0b3J5UHVzaGVkKTtcbiAgICAgICAgdGhpcy5sYXN0Um91dGVIaXN0b3J5UHVzaGVkID0gdHJ1ZTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXRoaXMucm91dGluZ1RpcCB8fCAhdGhpcy5hY3RpdmVOZXRJZCkgcmV0dXJuO1xuICAgICAgaWYgKGNlbGwueCA9PT0gdGhpcy5yb3V0aW5nVGlwLnggJiYgY2VsbC55ID09PSB0aGlzLnJvdXRpbmdUaXAueSkgcmV0dXJuO1xuXG4gICAgICB0aGlzLnJvdXRlU3RlcFBhdGgodGhpcy5yb3V0aW5nVGlwLCBjZWxsKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZERyYWcgPSAoKSA9PiB7XG4gICAgICB0aGlzLmlzUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICAgIHRoaXMuaXNSaWdodEVyYXNpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMucm91dGluZ1RpcCA9IG51bGw7XG4gICAgICB0aGlzLmFjdGl2ZU5ldElkID0gbnVsbDtcbiAgICAgIHRoaXMubGFzdFJvdXRlSGlzdG9yeVB1c2hlZCA9IGZhbHNlO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuICB9XG5cbiAgLyoqXG4gICAqIFdhbGtzIG9ydGhvZ29uYWxseSBmcm9tIGBmcm9tYCB0b3dhcmQgYHRvYCBvbmUgZ3JpZCBjZWxsIGF0IGEgdGltZSBzbyBmYXN0IG1vdXNlL3RvdWNoIGRyYWdzIHN0YXkgY3Jpc3AuXG4gICAqL1xuICBwcml2YXRlIHJvdXRlU3RlcFBhdGgoZnJvbTogR3JpZFBvcywgdG86IEdyaWRQb3MpOiB2b2lkIHtcbiAgICBsZXQgY3VyID0geyAuLi5mcm9tIH07XG4gICAgbGV0IHNhZmV0eSA9IDI0O1xuICAgIHdoaWxlICgoY3VyLnggIT09IHRvLnggfHwgY3VyLnkgIT09IHRvLnkpICYmIHNhZmV0eS0tID4gMCkge1xuICAgICAgY29uc3QgZHggPSB0by54IC0gY3VyLng7XG4gICAgICBjb25zdCBkeSA9IHRvLnkgLSBjdXIueTtcbiAgICAgIGNvbnN0IG5leHQ6IEdyaWRQb3MgPVxuICAgICAgICBNYXRoLmFicyhkeCkgPj0gTWF0aC5hYnMoZHkpXG4gICAgICAgICAgPyB7IHg6IGN1ci54ICsgTWF0aC5zaWduKGR4KSwgeTogY3VyLnkgfVxuICAgICAgICAgIDogeyB4OiBjdXIueCwgeTogY3VyLnkgKyBNYXRoLnNpZ24oZHkpIH07XG5cbiAgICAgIGNvbnN0IG9rID0gdGhpcy50cnlSb3V0ZVN0ZXAoY3VyLCBuZXh0KTtcbiAgICAgIGlmICghb2spIHtcbiAgICAgICAgLy8gVHJ5IGFsdGVybmF0ZSBvcnRob2dvbmFsIGF4aXMgaWYgbW92aW5nIGRpYWdvbmFsbHkgYXJvdW5kIGEgY29tcG9uZW50IGNvcm5lclxuICAgICAgICBpZiAoZHggIT09IDAgJiYgZHkgIT09IDApIHtcbiAgICAgICAgICBjb25zdCBhbHQ6IEdyaWRQb3MgPVxuICAgICAgICAgICAgTWF0aC5hYnMoZHgpID49IE1hdGguYWJzKGR5KVxuICAgICAgICAgICAgICA/IHsgeDogY3VyLngsIHk6IGN1ci55ICsgTWF0aC5zaWduKGR5KSB9XG4gICAgICAgICAgICAgIDogeyB4OiBjdXIueCArIE1hdGguc2lnbihkeCksIHk6IGN1ci55IH07XG4gICAgICAgICAgaWYgKHRoaXMudHJ5Um91dGVTdGVwKGN1ciwgYWx0KSkge1xuICAgICAgICAgICAgY3VyID0gYWx0O1xuICAgICAgICAgICAgdGhpcy5yb3V0aW5nVGlwID0geyAuLi5jdXIgfTtcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGN1ciA9IG5leHQ7XG4gICAgICB0aGlzLnJvdXRpbmdUaXAgPSB7IC4uLmN1ciB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJ5Um91dGVTdGVwKGE6IEdyaWRQb3MsIGI6IEdyaWRQb3MpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlTmV0SWQpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBuZXRJZCA9IHRoaXMuYWN0aXZlTmV0SWQ7XG5cbiAgICAvLyAxLiBDaGVjayBib2FyZCBib3VuZHMgJiBjb21wb25lbnQgYm9keSBrZWVwb3V0c1xuICAgIGlmIChpc0Jsb2NrZWRDZWxsKHRoaXMuY3VycmVudExldmVsLCBiLngsIGIueSkpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyAyLiBDaGVjayBwYWQgY29sbGlzaW9uIHdpdGggYSBESUZGRVJFTlQgbmV0XG4gICAgY29uc3QgdGFyZ2V0UGFkID0gZ2V0UGFkQXQodGhpcy5jdXJyZW50TGV2ZWwsIGIueCwgYi55KTtcbiAgICBpZiAodGFyZ2V0UGFkICYmIHRhcmdldFBhZC5uZXRJZCAhPT0gbmV0SWQpIHtcbiAgICAgIHRoaXMudHJpZ2dlclNob3J0Q2lyY3VpdChiLngsIGIueSwgJ1x1MjZBMSBTSE9SVCBDSVJDVUlUIScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8vIDMuIENoZWNrIHZpYSBjb2xsaXNpb24gd2l0aCBhIERJRkZFUkVOVCBuZXQgKHZpYXMgZHJpbGwgYm90aCBsYXllcnMpXG4gICAgY29uc3QgdmlhQXRCID0gdGhpcy5ib2FyZC52aWFzLmZpbmQoKHYpID0+IHYueCA9PT0gYi54ICYmIHYueSA9PT0gYi55KTtcbiAgICBpZiAodmlhQXRCICYmIHZpYUF0Qi5uZXRJZCAhPT0gbmV0SWQpIHtcbiAgICAgIHRoaXMudHJpZ2dlclNob3J0Q2lyY3VpdChiLngsIGIueSwgJ1x1MjZBMSBWSUEgU0hPUlQhJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gNC4gQ2hlY2sgc2FtZS1sYXllciB0cmFjZSBjb2xsaXNpb24gd2l0aCBhIERJRkZFUkVOVCBuZXRcbiAgICBjb25zdCBvY2NOZXQgPSBnZXRDZWxsTmV0T25MYXllcihcbiAgICAgIHRoaXMuY3VycmVudExldmVsLFxuICAgICAgdGhpcy5ib2FyZCxcbiAgICAgIGIueCxcbiAgICAgIGIueSxcbiAgICAgIHRoaXMuYWN0aXZlTGF5ZXIsXG4gICAgKTtcbiAgICBpZiAob2NjTmV0ICYmIG9jY05ldCAhPT0gbmV0SWQpIHtcbiAgICAgIHRoaXMudHJpZ2dlclNob3J0Q2lyY3VpdChiLngsIGIueSwgJ1x1MjZBMSBTSE9SVCBDSVJDVUlUIScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8vIDUuIENoZWNrIGlmIHNlZ21lbnQgYWxyZWFkeSBleGlzdHMgb24gdGhpcyBsYXllciBmb3IgdGhpcyBuZXRcbiAgICBjb25zdCBjYW5kaWRhdGU6IFNlZ21lbnQgPSB7XG4gICAgICBheDogYS54LFxuICAgICAgYXk6IGEueSxcbiAgICAgIGJ4OiBiLngsXG4gICAgICBieTogYi55LFxuICAgICAgbGF5ZXI6IHRoaXMuYWN0aXZlTGF5ZXIsXG4gICAgICBuZXRJZCxcbiAgICAgIHdpZHRoOiB0aGlzLmFjdGl2ZVdpZHRoLFxuICAgIH07XG5cbiAgICBjb25zdCBleGlzdGluZ0lkeCA9IHRoaXMuYm9hcmQuc2VnbWVudHMuZmluZEluZGV4KChzKSA9PlxuICAgICAgc2FtZVNlZ21lbnQocywgY2FuZGlkYXRlKSxcbiAgICApO1xuXG4gICAgaWYgKGV4aXN0aW5nSWR4ID49IDApIHtcbiAgICAgIGNvbnN0IGV4aXN0aW5nID0gdGhpcy5ib2FyZC5zZWdtZW50c1tleGlzdGluZ0lkeF07XG4gICAgICAvLyBJZiB1c2VyIGlzIHdpZGVuaW5nIGEgbmFycm93IHRyYWNlIHdpdGggcG93ZXIgd2lkdGgsIHVwZ3JhZGUgaXQgaW4gcGxhY2UhXG4gICAgICBpZiAoZXhpc3Rpbmcud2lkdGggIT09IHRoaXMuYWN0aXZlV2lkdGggJiYgdGhpcy5hY3RpdmVXaWR0aCA9PT0gJ3Bvd2VyJykge1xuICAgICAgICBpZiAoIXRoaXMubGFzdFJvdXRlSGlzdG9yeVB1c2hlZCkge1xuICAgICAgICAgIHRoaXMucHVzaFVuZG8oKTtcbiAgICAgICAgICB0aGlzLmxhc3RSb3V0ZUhpc3RvcnlQdXNoZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICAgIGV4aXN0aW5nLndpZHRoID0gJ3Bvd2VyJztcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5VHJhY2VTdGVwKCk7XG4gICAgICAgIHRoaXMucmVjb21wdXRlTGl2ZURyYygpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIC8vIE90aGVyd2lzZSBiYWNrdHJhY2tpbmcgYWxvbmcgdGhlIGV4YWN0IGxhc3QgZHJhd24gc2VnbWVudCByZW1vdmVzIGl0IHNtb290aGx5XG4gICAgICBpZiAoZXhpc3RpbmdJZHggPT09IHRoaXMuYm9hcmQuc2VnbWVudHMubGVuZ3RoIC0gMSkge1xuICAgICAgICB0aGlzLmJvYXJkLnNlZ21lbnRzLnBvcCgpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlFcmFzZSgpO1xuICAgICAgICB0aGlzLnJlY29tcHV0ZUxpdmVEcmMoKTtcbiAgICAgICAgcmV0dXJuIHRydWU7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyBBZGQgbmV3IHNlZ21lbnRcbiAgICBpZiAoIXRoaXMubGFzdFJvdXRlSGlzdG9yeVB1c2hlZCkge1xuICAgICAgdGhpcy5wdXNoVW5kbygpO1xuICAgICAgdGhpcy5sYXN0Um91dGVIaXN0b3J5UHVzaGVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBjb25zdCBwcmV2Q29ubmVjdGVkID0gdGhpcy5saXZlRHJjLmNvbm5lY3RlZE5ldHM7XG4gICAgdGhpcy5ib2FyZC5zZWdtZW50cy5wdXNoKGNhbmRpZGF0ZSk7XG4gICAgdGhpcy5yZWNvbXB1dGVMaXZlRHJjKCk7XG5cbiAgICBpZiAodGhpcy5saXZlRHJjLmNvbm5lY3RlZE5ldHMgPiBwcmV2Q29ubmVjdGVkKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlOZXRDb25uZWN0KCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VHJhY2VTdGVwKCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIHRyeVBsYWNlVmlhQXQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudExldmVsLmFsbG93TGF5ZXJzKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKGlzQmxvY2tlZENlbGwodGhpcy5jdXJyZW50TGV2ZWwsIHgsIHkpKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKGdldFBhZEF0KHRoaXMuY3VycmVudExldmVsLCB4LCB5KSkge1xuICAgICAgLy8gUGFkcyBhcmUgYWxyZWFkeSB0aHJvdWdoLWhvbGUgXHUyMDE0IGp1c3QgZmxpcCBsYXllciFcbiAgICAgIHRoaXMudG9nZ2xlTGF5ZXIoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIGNvbnN0IG5ldFRvcCA9IGdldENlbGxOZXRPbkxheWVyKHRoaXMuY3VycmVudExldmVsLCB0aGlzLmJvYXJkLCB4LCB5LCAndG9wJyk7XG4gICAgY29uc3QgbmV0Qm90ID0gZ2V0Q2VsbE5ldE9uTGF5ZXIodGhpcy5jdXJyZW50TGV2ZWwsIHRoaXMuYm9hcmQsIHgsIHksICdib3R0b20nKTtcblxuICAgIC8vIElmIHR3byBkaWZmZXJlbnQgbmV0cyBvY2N1cHkgdG9wIGFuZCBib3R0b20gaGVyZSwgY2Fubm90IGRyaWxsIGEgdmlhIVxuICAgIGlmIChuZXRUb3AgJiYgbmV0Qm90ICYmIG5ldFRvcCAhPT0gbmV0Qm90KSB7XG4gICAgICB0aGlzLnRyaWdnZXJTaG9ydENpcmN1aXQoeCwgeSwgJ1x1MjZBMSBMQVlFUiBDT05GTElDVCEnKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBjb25zdCBuZXRJZCA9IHRoaXMuYWN0aXZlTmV0SWQgPz8gbmV0VG9wID8/IG5ldEJvdDtcbiAgICBpZiAoIW5ldElkKSB7XG4gICAgICB0aGlzLmRyY0Jhbm5lck92ZXJyaWRlID0ge1xuICAgICAgICBraW5kOiAnd2FybicsXG4gICAgICAgIGJhZGdlOiAnVklBIFRJUCcsXG4gICAgICAgIHRleHQ6ICdQbGFjZSBhIFZpYSBkaXJlY3RseSBvbiB0b3Agb2YgYW4gZXhpc3RpbmcgY29wcGVyIHRyYWNlIHRvIGhvcCB0byB0aGUgb3RoZXIgbGF5ZXIhJyxcbiAgICAgIH07XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGlmICgobmV0VG9wICYmIG5ldFRvcCAhPT0gbmV0SWQpIHx8IChuZXRCb3QgJiYgbmV0Qm90ICE9PSBuZXRJZCkpIHtcbiAgICAgIHRoaXMudHJpZ2dlclNob3J0Q2lyY3VpdCh4LCB5LCAnXHUyNkExIFZJQSBTSE9SVCEnKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBjb25zdCBleGlzdGluZ1ZpYSA9IHRoaXMuYm9hcmQudmlhcy5maW5kKCh2KSA9PiB2LnggPT09IHggJiYgdi55ID09PSB5KTtcbiAgICBpZiAoIWV4aXN0aW5nVmlhKSB7XG4gICAgICB0aGlzLnB1c2hVbmRvKCk7XG4gICAgICB0aGlzLmJvYXJkLnZpYXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIG5ldElkLFxuICAgICAgICB3aWR0aDogdGhpcy5hY3RpdmVXaWR0aCxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5hY3RpdmVXaWR0aCA9PT0gJ3Bvd2VyJykge1xuICAgICAgZXhpc3RpbmdWaWEud2lkdGggPSAncG93ZXInO1xuICAgIH1cblxuICAgIC8vIEF1dG9tYXRpY2FsbHkgZmxpcCB0byB0aGUgb3Bwb3NpdGUgbGF5ZXIgc28gcm91dGluZyBjb250aW51ZXMgc21vb3RobHkhXG4gICAgdGhpcy5hY3RpdmVMYXllciA9IHRoaXMuYWN0aXZlTGF5ZXIgPT09ICd0b3AnID8gJ2JvdHRvbScgOiAndG9wJztcbiAgICB0aGlzLmFjdGl2ZVRvb2wgPSAncm91dGUnO1xuICAgIHRoaXMuc291bmQucGxheVZpYURyaWxsKCk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNCk7XG4gICAgdGhpcy5yZWNvbXB1dGVMaXZlRHJjKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGVyYXNlQXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHJlY29yZFVuZG86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBiZWZvcmVTZWdzID0gdGhpcy5ib2FyZC5zZWdtZW50cy5sZW5ndGg7XG4gICAgY29uc3QgYmVmb3JlVmlhcyA9IHRoaXMuYm9hcmQudmlhcy5sZW5ndGg7XG5cbiAgICAvLyBSZW1vdmUgc2VnbWVudHMgdG91Y2hpbmcgKHgsIHkpIG9uIGFjdGl2ZSBsYXllciwgb3Igb24gZWl0aGVyIGxheWVyIGlmIG5vbmUgb24gYWN0aXZlIGxheWVyXG4gICAgY29uc3QgaGFzQWN0aXZlTGF5ZXJTZWcgPSB0aGlzLmJvYXJkLnNlZ21lbnRzLnNvbWUoXG4gICAgICAocykgPT5cbiAgICAgICAgcy5sYXllciA9PT0gdGhpcy5hY3RpdmVMYXllciAmJlxuICAgICAgICAoKHMuYXggPT09IHggJiYgcy5heSA9PT0geSkgfHwgKHMuYnggPT09IHggJiYgcy5ieSA9PT0geSkpLFxuICAgICk7XG5cbiAgICBjb25zdCBuZXh0U2VncyA9IHRoaXMuYm9hcmQuc2VnbWVudHMuZmlsdGVyKChzKSA9PiB7XG4gICAgICBjb25zdCB0b3VjaGVzID0gKHMuYXggPT09IHggJiYgcy5heSA9PT0geSkgfHwgKHMuYnggPT09IHggJiYgcy5ieSA9PT0geSk7XG4gICAgICBpZiAoIXRvdWNoZXMpIHJldHVybiB0cnVlO1xuICAgICAgaWYgKGhhc0FjdGl2ZUxheWVyU2VnKSByZXR1cm4gcy5sYXllciAhPT0gdGhpcy5hY3RpdmVMYXllcjtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9KTtcblxuICAgIGNvbnN0IG5leHRWaWFzID0gdGhpcy5ib2FyZC52aWFzLmZpbHRlcigodikgPT4gISh2LnggPT09IHggJiYgdi55ID09PSB5KSk7XG5cbiAgICBpZiAobmV4dFNlZ3MubGVuZ3RoICE9PSBiZWZvcmVTZWdzIHx8IG5leHRWaWFzLmxlbmd0aCAhPT0gYmVmb3JlVmlhcykge1xuICAgICAgaWYgKHJlY29yZFVuZG8pIHRoaXMucHVzaFVuZG8oKTtcbiAgICAgIHRoaXMuYm9hcmQuc2VnbWVudHMgPSBuZXh0U2VncztcbiAgICAgIHRoaXMuYm9hcmQudmlhcyA9IG5leHRWaWFzO1xuICAgICAgdGhpcy5mYWJQYXNzQWdlID0gLTE7XG4gICAgICB0aGlzLmRyY0Jhbm5lck92ZXJyaWRlID0gbnVsbDtcbiAgICAgIHRoaXMuc291bmQucGxheUVyYXNlKCk7XG4gICAgICB0aGlzLnJlY29tcHV0ZUxpdmVEcmMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJTaG9ydENpcmN1aXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRleHQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc291bmQucGxheVNob3J0Q2lyY3VpdCgpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzIwLCAzMCwgMjBdKTtcbiAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdGV4dCxcbiAgICAgIGFnZTogMCxcbiAgICAgIGR1cmF0aW9uOiAxLjA1LFxuICAgICAgc2VlZDogTWF0aC5yYW5kb20oKSAqIDEwLFxuICAgIH0pO1xuICAgIHRoaXMuZHJjQmFubmVyT3ZlcnJpZGUgPSB7XG4gICAgICBraW5kOiAnZXJyb3InLFxuICAgICAgYmFkZ2U6ICdTSE9SVCBDSVJDVUlUJyxcbiAgICAgIHRleHQ6IHRoaXMuY3VycmVudExldmVsLmFsbG93TGF5ZXJzXG4gICAgICAgID8gJ1R3byBkaWZmZXJlbnQgc2lnbmFscyBjYW5ub3QgdG91Y2ggb24gdGhlIHNhbWUgbGF5ZXIhIFVzZSBhIFZpYSAoVikgdG8gY3Jvc3Mgb24gdGhlIEJvdHRvbS1CbHVlIGxheWVyLidcbiAgICAgICAgOiAnVHdvIGRpZmZlcmVudCBzaWduYWxzIGNhbm5vdCBjcm9zcyBvbiB0aGUgc2FtZSBjb3BwZXIgbGF5ZXIhIFJvdXRlIGFyb3VuZCB0aGUgb3RoZXIgdHJhY2UuJyxcbiAgICB9O1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZUxheWVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwuYWxsb3dMYXllcnMpIHJldHVybjtcbiAgICB0aGlzLnNldExheWVyKHRoaXMuYWN0aXZlTGF5ZXIgPT09ICd0b3AnID8gJ2JvdHRvbScgOiAndG9wJyk7XG4gIH1cblxuICBwcml2YXRlIHNldExheWVyKGxheWVyOiBMYXllcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5jdXJyZW50TGV2ZWwuYWxsb3dMYXllcnMgJiYgbGF5ZXIgPT09ICdib3R0b20nKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVMYXllciA9IGxheWVyO1xuICAgIGlmICh0aGlzLmFjdGl2ZVRvb2wgPT09ICdlcmFzZScpIHRoaXMuYWN0aXZlVG9vbCA9ICdyb3V0ZSc7XG4gICAgdGhpcy5zb3VuZC5wbGF5TGF5ZXJGbGlwKGxheWVyKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVXaWR0aCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudExldmVsLmFsbG93UG93ZXJXaWR0aCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlV2lkdGggPSB0aGlzLmFjdGl2ZVdpZHRoID09PSAnc2lnbmFsJyA/ICdwb3dlcicgOiAnc2lnbmFsJztcbiAgICBpZiAodGhpcy5hY3RpdmVUb29sID09PSAnZXJhc2UnKSB0aGlzLmFjdGl2ZVRvb2wgPSAncm91dGUnO1xuICAgIHRoaXMuc291bmQucGxheVBhZENsaWNrKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcHVzaFVuZG8oKTogdm9pZCB7XG4gICAgdGhpcy51bmRvU3RhY2sucHVzaChjbG9uZUJvYXJkKHRoaXMuYm9hcmQpKTtcbiAgICBpZiAodGhpcy51bmRvU3RhY2subGVuZ3RoID4gNDApIHtcbiAgICAgIHRoaXMudW5kb1N0YWNrLnNoaWZ0KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1bmRvKCk6IHZvaWQge1xuICAgIGNvbnN0IHByZXYgPSB0aGlzLnVuZG9TdGFjay5wb3AoKTtcbiAgICBpZiAoIXByZXYpIHJldHVybjtcbiAgICB0aGlzLmJvYXJkID0gcHJldjtcbiAgICB0aGlzLmZhYlBhc3NBZ2UgPSAtMTtcbiAgICB0aGlzLmRyY0Jhbm5lck92ZXJyaWRlID0gbnVsbDtcbiAgICB0aGlzLmRyY0hpZ2hsaWdodENlbGxzID0gW107XG4gICAgdGhpcy5zb3VuZC5wbGF5RXJhc2UoKTtcbiAgICB0aGlzLnJlY29tcHV0ZUxpdmVEcmMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlTGl2ZURyYygpOiB2b2lkIHtcbiAgICB0aGlzLmxpdmVEcmMgPSBldmFsdWF0ZURyYyh0aGlzLmN1cnJlbnRMZXZlbCwgdGhpcy5ib2FyZCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHJ1bkZ1bGxEcmMoKTogRHJjUmVzdWx0IHtcbiAgICBjb25zdCByZXN1bHQgPSBldmFsdWF0ZURyYyh0aGlzLmN1cnJlbnRMZXZlbCwgdGhpcy5ib2FyZCk7XG4gICAgdGhpcy5saXZlRHJjID0gcmVzdWx0O1xuXG4gICAgaWYgKHJlc3VsdC5wYXNzZWQpIHtcbiAgICAgIHRoaXMuZmFiUGFzc0FnZSA9IDA7XG4gICAgICB0aGlzLmRyY0hpZ2hsaWdodENlbGxzID0gW107XG4gICAgICB0aGlzLnNvdW5kLnBsYXlEcmNQYXNzKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgNDAsIDMwXSk7XG5cbiAgICAgIGlmICghdGhpcy5zYXZlLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyh0aGlzLmN1cnJlbnRMZXZlbC5pZCkpIHtcbiAgICAgICAgdGhpcy5zYXZlLmNvbXBsZXRlZExldmVscy5wdXNoKHRoaXMuY3VycmVudExldmVsLmlkKTtcbiAgICAgICAgdGhpcy5zYXZlLnNjb3JlICs9IDEwMDtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmxldmVsSW5kZXggKyAxID4gdGhpcy5zYXZlLnVubG9ja2VkTGV2ZWwgJiYgdGhpcy5sZXZlbEluZGV4ICsgMSA8IExFVkVMUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5zYXZlLnVubG9ja2VkTGV2ZWwgPSB0aGlzLmxldmVsSW5kZXggKyAxO1xuICAgICAgfVxuICAgICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuXG4gICAgICB0aGlzLmRyY0Jhbm5lck92ZXJyaWRlID0ge1xuICAgICAgICBraW5kOiAncGFzcycsXG4gICAgICAgIGJhZGdlOiAnRFJDIFBBU1NFRCcsXG4gICAgICAgIHRleHQ6XG4gICAgICAgICAgdGhpcy5sZXZlbEluZGV4IDwgTEVWRUxTLmxlbmd0aCAtIDFcbiAgICAgICAgICAgID8gYEJvYXJkICR7dGhpcy5jdXJyZW50TGV2ZWwuaWR9IGZhYnJpY2F0ZWQgd2l0aCAwIGVycm9ycyEgQ2xpY2sgXCJOZXh0IEJvYXJkIFx1MjE5MlwiIHRvIGNvbnRpbnVlLmBcbiAgICAgICAgICAgIDogJ0FsbCA1IFBDQnMgZmFicmljYXRlZCBjbGVhbmx5ISBDbGljayBcIkZpbmlzaCBMYWJcIiB0byBjbGFpbSB5b3VyIGNlcnRpZmljYXRlLicsXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZhYlBhc3NBZ2UgPSAtMTtcbiAgICAgIHRoaXMuc291bmQucGxheURyY0ZhaWwoKTtcbiAgICAgIGNvbnN0IGZpcnN0SXNzdWUgPSByZXN1bHQuaXNzdWVzWzBdO1xuICAgICAgdGhpcy5kcmNIaWdobGlnaHRDZWxscyA9IGZpcnN0SXNzdWUgPyBmaXJzdElzc3VlLmNlbGxzIDogW107XG4gICAgICB0aGlzLmRyY0hpZ2hsaWdodEFnZSA9IDA7XG4gICAgICB0aGlzLmRyY0Jhbm5lck92ZXJyaWRlID0ge1xuICAgICAgICBraW5kOiAnZXJyb3InLFxuICAgICAgICBiYWRnZTogJ0RSQyBGQUlMRUQnLFxuICAgICAgICB0ZXh0OiBmaXJzdElzc3VlXG4gICAgICAgICAgPyBgJHtmaXJzdElzc3VlLnRpdGxlfSBcdTIwMTQgJHtmaXJzdElzc3VlLm1lc3NhZ2V9YFxuICAgICAgICAgIDogJ0NoZWNrIHlvdXIgdHJhY2VzIGFuZCB0cnkgYWdhaW4uJyxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIHJldHVybiByZXN1bHQ7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VBZnRlclBhc3MoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGV2ZWxJbmRleCA8IExFVkVMUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxLCB0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc2NvcmUtdGV4dCcpIS50ZXh0Q29udGVudCA9XG4gICAgICAgIGBFbmdpbmVlcmluZyBTY29yZTogJHt0aGlzLnNhdmUuc2NvcmV9IFx1MjAyMiAke3RoaXMuc2F2ZS5jb21wbGV0ZWRMZXZlbHMubGVuZ3RofS8ke0xFVkVMUy5sZW5ndGh9IEJvYXJkcyBGYWJyaWNhdGVkYDtcbiAgICAgIHRoaXMuZWxWaWN0b3J5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChpbmRleDogbnVtYmVyLCBzaG93Q29uY2VwdElmTmV3OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oTEVWRUxTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgdGhpcy5ib2FyZCA9IHsgc2VnbWVudHM6IFtdLCB2aWFzOiBbXSB9O1xuICAgIHRoaXMudW5kb1N0YWNrID0gW107XG4gICAgdGhpcy5hY3RpdmVMYXllciA9ICd0b3AnO1xuICAgIHRoaXMuYWN0aXZlV2lkdGggPSAnc2lnbmFsJztcbiAgICB0aGlzLmFjdGl2ZVRvb2wgPSAncm91dGUnO1xuICAgIHRoaXMuYWN0aXZlTmV0SWQgPSBudWxsO1xuICAgIHRoaXMuc2VsZWN0ZWROZXRGaWx0ZXIgPSBudWxsO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5kcmNIaWdobGlnaHRDZWxscyA9IFtdO1xuICAgIHRoaXMuZHJjSGlnaGxpZ2h0QWdlID0gOTk7XG4gICAgdGhpcy5kcmNCYW5uZXJPdmVycmlkZSA9IG51bGw7XG4gICAgdGhpcy5mYWJQYXNzQWdlID0gLTE7XG5cbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHRoaXMucmVjb21wdXRlTGl2ZURyYygpO1xuXG4gICAgaWYgKHNob3dDb25jZXB0SWZOZXcgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5tYXliZVNob3dMZXZlbENvbmNlcHQodGhpcy5jdXJyZW50TGV2ZWwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVTaG93TGV2ZWxDb25jZXB0KGxldmVsOiBMZXZlbERlZik6IHZvaWQge1xuICAgIGlmICghbGV2ZWwudW5sb2NrQ29uY2VwdCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNhdmUuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKGxldmVsLnVubG9ja0NvbmNlcHQpKSByZXR1cm47XG4gICAgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5wdXNoKGxldmVsLnVubG9ja0NvbmNlcHQpO1xuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB0aGlzLnNob3dDb25jZXB0TW9kYWwobGV2ZWwudW5sb2NrQ29uY2VwdCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dDb25jZXB0TW9kYWwoaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGNvbnN0IGluZm8gPSBDT05DRVBUU1tpZF07XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYmFkZ2UnKSEudGV4dENvbnRlbnQgPSBpbmZvLmJhZGdlO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhLnRleHRDb250ZW50ID0gaW5mby50aXRsZTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1zdW1tYXJ5JykhLnRleHRDb250ZW50ID0gaW5mby5zdW1tYXJ5O1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWFuYWxvZ3knKSEudGV4dENvbnRlbnQgPSBpbmZvLmFuYWxvZ3k7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGlwJykhLnRleHRDb250ZW50ID0gYFRpcDogJHtpbmZvLnRpcH1gO1xuICAgIHRoaXMuZWxDb25jZXB0T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGxldmVsID0gdGhpcy5jdXJyZW50TGV2ZWw7XG4gICAgdGhpcy5lbExldmVsS2lja2VyLnRleHRDb250ZW50ID0gYEJPQVJEICR7bGV2ZWwuaWR9IC8gJHtMRVZFTFMubGVuZ3RofWA7XG4gICAgdGhpcy5lbExldmVsTmFtZS50ZXh0Q29udGVudCA9IGxldmVsLnRpdGxlO1xuICAgIHRoaXMuZWxCdG5QcmV2LmRpc2FibGVkID0gdGhpcy5sZXZlbEluZGV4IDw9IDA7XG4gICAgdGhpcy5lbEJ0bk5leHQuZGlzYWJsZWQgPSB0aGlzLmxldmVsSW5kZXggPj0gTEVWRUxTLmxlbmd0aCAtIDE7XG5cbiAgICAvLyBOZXQgY2hpcHNcbiAgICB0aGlzLmVsTmV0Q2hpcHMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBuZXQgb2YgbGV2ZWwubmV0cykge1xuICAgICAgY29uc3QgaGFzSXNzdWUgPSB0aGlzLmxpdmVEcmMuaXNzdWVzLnNvbWUoXG4gICAgICAgIChpc3MpID0+IGlzcy5jYXRlZ29yeSA9PT0gJ2Nvbm5lY3Rpdml0eScgJiYgaXNzLm5ldElkID09PSBuZXQuaWQsXG4gICAgICApO1xuICAgICAgY29uc3QgaXNDb25uZWN0ZWQgPSAhaGFzSXNzdWU7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjaGlwLmNsYXNzTmFtZSA9IGBuZXQtY2hpcCR7aXNDb25uZWN0ZWQgPyAnIGNvbm5lY3RlZCcgOiAnJ30ke1xuICAgICAgICB0aGlzLnNlbGVjdGVkTmV0RmlsdGVyID09PSBuZXQuaWQgfHwgdGhpcy5hY3RpdmVOZXRJZCA9PT0gbmV0LmlkXG4gICAgICAgICAgPyAnIGFjdGl2ZSdcbiAgICAgICAgICA6ICcnXG4gICAgICB9YDtcbiAgICAgIGNvbnN0IGljb24gPVxuICAgICAgICBuZXQua2luZCA9PT0gJ3Bvd2VyJ1xuICAgICAgICAgID8gJ1x1MjZBMSdcbiAgICAgICAgICA6IG5ldC5raW5kID09PSAnY2xvY2snXG4gICAgICAgICAgICA/ICdcdTMwMzAnXG4gICAgICAgICAgICA6IG5ldC5raW5kID09PSAnYW5hbG9nJ1xuICAgICAgICAgICAgICA/ICdcdTI1Q0UnXG4gICAgICAgICAgICAgIDogJyc7XG4gICAgICBjaGlwLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cIm5ldC1kb3RcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtuZXQuYmFkZ2VDb2xvcn1cIj48L3NwYW4+PHNwYW4+JHtpY29ufSR7bmV0LmlkfSR7aXNDb25uZWN0ZWQgPyAnIFx1MjcxMycgOiAnJ308L3NwYW4+YDtcbiAgICAgIGNoaXAudGl0bGUgPSBgJHtuZXQubGFiZWx9ICgke25ldC5raW5kfSlgO1xuICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5UGFkQ2xpY2soKTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZE5ldEZpbHRlciA9XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZE5ldEZpbHRlciA9PT0gbmV0LmlkID8gbnVsbCA6IG5ldC5pZDtcbiAgICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5lbE5ldENoaXBzLmFwcGVuZENoaWxkKGNoaXApO1xuICAgIH1cblxuICAgIC8vIExheWVyIGJ1dHRvbiAoa2VlcCBicmlnaHQgb24gTGV2ZWwgMSBzbyBhY3RpdmUgUmVkIGxheWVyIGlzIGNsZWFybHkgbGVnaWJsZSlcbiAgICB0aGlzLmVsQnRuTGF5ZXIuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLmVsQnRuTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnbGF5ZXItdG9wJywgdGhpcy5hY3RpdmVMYXllciA9PT0gJ3RvcCcpO1xuICAgIHRoaXMuZWxCdG5MYXllci5jbGFzc0xpc3QudG9nZ2xlKCdsYXllci1ib3R0b20nLCB0aGlzLmFjdGl2ZUxheWVyID09PSAnYm90dG9tJyk7XG4gICAgdGhpcy5lbEJ0bkxheWVyLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuYWN0aXZlVG9vbCA9PT0gJ3JvdXRlJyk7XG4gICAgdGhpcy5lbExheWVyU3dhdGNoLnN0eWxlLmJhY2tncm91bmQgPVxuICAgICAgdGhpcy5hY3RpdmVMYXllciA9PT0gJ3RvcCcgPyAnI0U1NDg0RCcgOiAnIzNCODJGNic7XG4gICAgdGhpcy5lbExheWVyTGFiZWwudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5hY3RpdmVMYXllciA9PT0gJ3RvcCcgPyAnVG9wIChSZWQpJyA6ICdCb3R0b20gKEJsdWUpJztcblxuICAgIC8vIFdpZHRoIGJ1dHRvblxuICAgIHRoaXMuZWxCdG5XaWR0aC5kaXNhYmxlZCA9ICFsZXZlbC5hbGxvd1Bvd2VyV2lkdGg7XG4gICAgdGhpcy5lbEJ0bldpZHRoLmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAnd2lkdGgtcG93ZXInLFxuICAgICAgdGhpcy5hY3RpdmVXaWR0aCA9PT0gJ3Bvd2VyJyxcbiAgICApO1xuICAgIHRoaXMuZWxCdG5XaWR0aC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLmFjdGl2ZVdpZHRoID09PSAncG93ZXInKTtcbiAgICB0aGlzLmVsV2lkdGhMYWJlbC50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLmFjdGl2ZVdpZHRoID09PSAncG93ZXInID8gJ1x1MjZBMSAyeCBQb3dlcicgOiAnMXggU2lnbmFsJztcblxuICAgIC8vIFZpYSAmIEVyYXNlICYgVW5kbyBidXR0b25zXG4gICAgdGhpcy5lbEJ0blZpYS5kaXNhYmxlZCA9ICFsZXZlbC5hbGxvd0xheWVycztcbiAgICB0aGlzLmVsQnRuVmlhLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMuYWN0aXZlVG9vbCA9PT0gJ3ZpYScpO1xuICAgIHRoaXMuZWxCdG5FcmFzZS5jbGFzc0xpc3QudG9nZ2xlKCdlcmFzZS1hY3RpdmUnLCB0aGlzLmFjdGl2ZVRvb2wgPT09ICdlcmFzZScpO1xuICAgIHRoaXMuZWxCdG5VbmRvLmRpc2FibGVkID0gdGhpcy51bmRvU3RhY2subGVuZ3RoID09PSAwO1xuXG4gICAgLy8gRFJDIC8gTmV4dCBDVEFcbiAgICBpZiAodGhpcy5mYWJQYXNzQWdlID49IDApIHtcbiAgICAgIHRoaXMuZWxEcmNCdG5MYWJlbC50ZXh0Q29udGVudCA9XG4gICAgICAgIHRoaXMubGV2ZWxJbmRleCA8IExFVkVMUy5sZW5ndGggLSAxID8gJ05leHQgQm9hcmQgXHUyMTkyJyA6ICdcdTI2MDUgRmluaXNoIExhYic7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxEcmNCdG5MYWJlbC50ZXh0Q29udGVudCA9ICdcdTI3MTMgUnVuIERSQyAmIEZhYnJpY2F0ZSc7XG4gICAgfVxuXG4gICAgLy8gSGludCAvIFN0YXR1cyBCYXJcbiAgICB0aGlzLmVsSGludEJhci5jbGFzc0xpc3QucmVtb3ZlKCd3YXJuJywgJ2Vycm9yJywgJ3Bhc3MnKTtcbiAgICBpZiAodGhpcy5kcmNCYW5uZXJPdmVycmlkZSkge1xuICAgICAgdGhpcy5lbEhpbnRCYXIuY2xhc3NMaXN0LmFkZCh0aGlzLmRyY0Jhbm5lck92ZXJyaWRlLmtpbmQpO1xuICAgICAgdGhpcy5lbEhpbnRCYWRnZS50ZXh0Q29udGVudCA9IHRoaXMuZHJjQmFubmVyT3ZlcnJpZGUuYmFkZ2U7XG4gICAgICB0aGlzLmVsSGludFRleHQudGV4dENvbnRlbnQgPSB0aGlzLmRyY0Jhbm5lck92ZXJyaWRlLnRleHQ7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxpdmVEcmMub3ZlcmhlYXRlZFNlZ21lbnRzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZWxIaW50QmFyLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICAgIHRoaXMuZWxIaW50QmFkZ2UudGV4dENvbnRlbnQgPSAnVEhFUk1BTCc7XG4gICAgICB0aGlzLmVsSGludFRleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnTmFycm93IHBvd2VyIHRyYWNlIG92ZXJoZWF0aW5nISBTd2l0Y2ggdG8gXHUyNkExIDJ4IFBvd2VyIChXKSBhbmQgdHJhY2Ugb3ZlciBpdCB0byB3aWRlbi4nO1xuICAgIH0gZWxzZSBpZiAodGhpcy5saXZlRHJjLmNyb3NzdGFsa1BhaXJzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZWxIaW50QmFyLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICAgIHRoaXMuZWxIaW50QmFkZ2UudGV4dENvbnRlbnQgPSAnQ1JPU1NUQUxLJztcbiAgICAgIHRoaXMuZWxIaW50VGV4dC50ZXh0Q29udGVudCA9XG4gICAgICAgICdDbG9jayAoQ0xLKSBpcyBsZWFraW5nIG5vaXNlIGludG8gQW5hbG9nIFNlbnNvciAoQU5BTE9HX0lOKSEgTGVhdmUgMSBlbXB0eSBzcXVhcmUgYmV0d2VlbiB0aGVtLic7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHR1dCA9IGdldFR1dG9yaWFsSGludChcbiAgICAgICAgbGV2ZWwsXG4gICAgICAgIHRoaXMuYm9hcmQsXG4gICAgICAgIHRoaXMubGl2ZURyYyxcbiAgICAgICAgdGhpcy5mYWJQYXNzQWdlID49IDAsXG4gICAgICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyLFxuICAgICAgKTtcbiAgICAgIHRoaXMuZWxIaW50QmFkZ2UudGV4dENvbnRlbnQgPSBsZXZlbC5pZCA9PT0gMSA/ICdUVVRPUklBTCcgOiAnTUlTU0lPTic7XG4gICAgICB0aGlzLmVsSGludFRleHQudGV4dENvbnRlbnQgPSB0dXQgPz8gbGV2ZWwuYnJpZWZpbmc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuYm9hcmRXcmFwLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmIChyZWN0LndpZHRoID4gMCAmJiByZWN0LmhlaWdodCA+IDApIHtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVzaXplKHJlY3Qud2lkdGgsIHJlY3QuaGVpZ2h0LCB0aGlzLmN1cnJlbnRMZXZlbCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIHRoaXMuZHJjSGlnaGxpZ2h0QWdlICs9IGR0O1xuICAgIGlmICh0aGlzLmZhYlBhc3NBZ2UgPj0gMCkge1xuICAgICAgdGhpcy5mYWJQYXNzQWdlICs9IGR0O1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgdGhpcy5zcGFya3NbaV0uYWdlICs9IGR0O1xuICAgICAgaWYgKHRoaXMuc3BhcmtzW2ldLmFnZSA+PSB0aGlzLnNwYXJrc1tpXS5kdXJhdGlvbikge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlbmRlcmVyLnJlbmRlcih7XG4gICAgICBsZXZlbDogdGhpcy5jdXJyZW50TGV2ZWwsXG4gICAgICBib2FyZDogdGhpcy5ib2FyZCxcbiAgICAgIGxpdmVEcmM6IHRoaXMubGl2ZURyYyxcbiAgICAgIGFjdGl2ZUxheWVyOiB0aGlzLmFjdGl2ZUxheWVyLFxuICAgICAgYWN0aXZlV2lkdGg6IHRoaXMuYWN0aXZlV2lkdGgsXG4gICAgICBhY3RpdmVUb29sOiB0aGlzLmFjdGl2ZVRvb2wsXG4gICAgICBhY3RpdmVOZXRJZDogdGhpcy5hY3RpdmVOZXRJZCA/PyB0aGlzLnNlbGVjdGVkTmV0RmlsdGVyLFxuICAgICAgaG92ZXJDZWxsOiB0aGlzLmhvdmVyQ2VsbCxcbiAgICAgIHJvdXRpbmdUaXA6IHRoaXMucm91dGluZ1RpcCxcbiAgICAgIHNwYXJrczogdGhpcy5zcGFya3MsXG4gICAgICBkcmNIaWdobGlnaHRDZWxsczogdGhpcy5kcmNIaWdobGlnaHRDZWxscyxcbiAgICAgIGRyY0hpZ2hsaWdodEFnZTogdGhpcy5kcmNIaWdobGlnaHRBZ2UsXG4gICAgICBmYWJQYXNzQWdlOiB0aGlzLmZhYlBhc3NBZ2UsXG4gICAgICB0aW1lOiB0aGlzLnRpbWUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93TXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAobm93TXMgLSB0aGlzLmxhc3RSYWZNcykgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0UmFmTXMgPSBub3dNcztcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICAgIHNjb3JlOiB0aGlzLnNhdmUuc2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBsZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICAgIGxldmVsVGl0bGU6IHRoaXMuY3VycmVudExldmVsLnRpdGxlLFxuICAgICAgICBhY3RpdmVMYXllcjogdGhpcy5hY3RpdmVMYXllcixcbiAgICAgICAgYWN0aXZlV2lkdGg6IHRoaXMuYWN0aXZlV2lkdGgsXG4gICAgICAgIGFjdGl2ZVRvb2w6IHRoaXMuYWN0aXZlVG9vbCxcbiAgICAgICAgY29ubmVjdGVkTmV0czogdGhpcy5saXZlRHJjLmNvbm5lY3RlZE5ldHMsXG4gICAgICAgIHRvdGFsTmV0czogdGhpcy5saXZlRHJjLnRvdGFsTmV0cyxcbiAgICAgICAgZHJjUGFzc2VkOiB0aGlzLmZhYlBhc3NBZ2UgPj0gMCxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gICAgICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdExldmVsOiAoaW5kZXg6IG51bWJlcikgPT4ge1xuICAgICAgICB0aGlzLmxvYWRMZXZlbChpbmRleCwgZmFsc2UpO1xuICAgICAgfSxcbiAgICAgIHJ1bkRyYzogKCkgPT4gdGhpcy5ydW5GdWxsRHJjKCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0hhbmRsZVN0YXRlKCk6IHZvaWQge1xuICAgIGlmICghd2luZG93LmdhbWUpIHJldHVybjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY3JlZW4gPSB0aGlzLnNjcmVlbjtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5zY29yZSA9IHRoaXMuc2F2ZS5zY29yZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5sZXZlbEluZGV4ID0gdGhpcy5sZXZlbEluZGV4O1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmxldmVsVGl0bGUgPSB0aGlzLmN1cnJlbnRMZXZlbC50aXRsZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5hY3RpdmVMYXllciA9IHRoaXMuYWN0aXZlTGF5ZXI7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuYWN0aXZlV2lkdGggPSB0aGlzLmFjdGl2ZVdpZHRoO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmFjdGl2ZVRvb2wgPSB0aGlzLmFjdGl2ZVRvb2w7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuY29ubmVjdGVkTmV0cyA9IHRoaXMubGl2ZURyYy5jb25uZWN0ZWROZXRzO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnRvdGFsTmV0cyA9IHRoaXMubGl2ZURyYy50b3RhbE5ldHM7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuZHJjUGFzc2VkID0gdGhpcy5mYWJQYXNzQWdlID49IDA7XG4gICAgd2luZG93LmdhbWUuc3RhdGUucGxheWVyID0gdGhpcy5ob3ZlckNlbGxcbiAgICAgID8geyB4OiB0aGlzLmhvdmVyQ2VsbC54LCB5OiB0aGlzLmhvdmVyQ2VsbC55IH1cbiAgICAgIDogeyB4OiAwLCB5OiAwIH07XG4gIH1cbn1cblxuLy8gS2VlcCB1bnVzZWQgaGVscGVyIHJlZmVyZW5jZSBjbGVhbiBpZiBuZWVkZWQgaW4gZnV0dXJlXG52b2lkIGdldEFueU5ldEF0Q2VsbDtcblxuY29uc3QgYXBwID0gbmV3IENvcHBlclRyYWNlQ3JhZnRlcigpO1xuYXBwLmJvb3QoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JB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QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxZQUNKLEVBQUUsSUFBSSxXQUFXLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxPQUFPLFVBQVUsTUFBTTtBQUFBLFlBQzNELEVBQUUsSUFBSSxXQUFXLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxZQUFZLFVBQVUsTUFBTTtBQUFBLFlBQ2hFLEVBQUUsSUFBSSxXQUFXLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxhQUFhLFVBQVUsTUFBTTtBQUFBLFlBQ2pFLEVBQUUsSUFBSSxVQUFVLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxVQUFVLFVBQVUsS0FBSztBQUFBLFVBQzlEO0FBQUEsUUFDRjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxZQUNKLEVBQUUsSUFBSSxXQUFXLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxVQUFVLFVBQVUsS0FBSztBQUFBLFVBQy9EO0FBQUEsUUFDRjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxVQUNOLEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILEdBQUc7QUFBQSxVQUNILE1BQU07QUFBQSxZQUNKLEVBQUUsSUFBSSxXQUFXLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxPQUFPLFVBQVUsTUFBTTtBQUFBLFlBQzNELEVBQUUsSUFBSSxXQUFXLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxZQUFZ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
