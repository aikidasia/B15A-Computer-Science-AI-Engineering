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

  // src/audio/soundBank.ts
  var LabSoundBank = class {
    audio;
    loadedKeys = /* @__PURE__ */ new Set();
    bgmStarted = false;
    lastTickTime = 0;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.58,
        muteStorageKey: "circular_lab_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      const res = await this.audio.load({
        bgm: "assets/audio/lab_bgm.mp3",
        click: "assets/audio/sfx_click.wav",
        dial: "assets/audio/sfx_dial.wav",
        warning: "assets/audio/sfx_warning.wav",
        fanfare: "assets/audio/sfx_fanfare.wav"
      });
      res.loaded.forEach((k) => this.loadedKeys.add(k));
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (this.loadedKeys.has("bgm") && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.loadedKeys.has("bgm") && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playTone(freqStart, freqEnd, durationSec, type = "sine", gainPeak = 0.16, delaySec = 0) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, durationSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(1e-4, now + durationSec);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    }
    playClick() {
      this.audio.unlock();
      if (this.loadedKeys.has("click")) {
        this.audio.playSfx("click", { volume: 0.55, jitter: 0.05 });
      } else {
        this.playTone(540, 680, 0.065, "triangle", 0.14);
      }
    }
    playSliderTick(normalized01) {
      const now = performance.now();
      if (now - this.lastTickTime < 45) return;
      this.lastTickTime = now;
      this.audio.unlock();
      const base = 360 + normalized01 * 320;
      this.playTone(base, base * 1.04, 0.035, "sine", 0.08);
    }
    playDialClick(stepIndex) {
      this.audio.unlock();
      if (this.loadedKeys.has("dial")) {
        this.audio.playSfx("dial", { volume: 0.65, rate: 0.9 + stepIndex * 0.15 });
      } else {
        const freqs = [290, 410, 560];
        const f = freqs[stepIndex] ?? 420;
        this.playTone(f * 0.85, f, 0.09, "triangle", 0.16);
      }
    }
    playStageSelect(stageIndex) {
      this.audio.unlock();
      if (this.loadedKeys.has("click")) {
        this.audio.playSfx("click", { volume: 0.5, rate: 0.88 + stageIndex * 0.07 });
      } else {
        const notes = [392, 440, 493.88, 523.25, 587.33];
        const f = notes[stageIndex % notes.length];
        this.playTone(f, f * 1.02, 0.12, "sine", 0.13);
      }
    }
    playWarning() {
      this.audio.unlock();
      if (this.loadedKeys.has("warning")) {
        this.audio.playSfx("warning", { volume: 0.6 });
      } else {
        this.playTone(340, 240, 0.16, "sawtooth", 0.11, 0);
      }
    }
    playBreakEven() {
      this.audio.unlock();
      if (this.loadedKeys.has("fanfare")) {
        this.audio.playSfx("fanfare", { volume: 0.65, rate: 0.95 });
      } else {
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((f, idx) => this.playTone(f, f * 1.01, 0.26, "triangle", 0.14, idx * 0.065));
      }
    }
    playBadgeFanfare() {
      this.audio.unlock();
      if (this.loadedKeys.has("fanfare")) {
        this.audio.playSfx("fanfare", { volume: 0.78, rate: 1.05 });
      } else {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((f, idx) => this.playTone(f, f, 0.28, "sine", 0.15, idx * 0.075));
      }
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/products.ts
  var PRODUCT_AUDITS = {
    bags: {
      id: "bags",
      title: "Grocery Bags Audit",
      shortTitle: "Grocery Bags",
      question: "How many reuses does a Cotton Tote need to beat Paper and Plastic?",
      hero: {
        id: "cotton_tote",
        name: "Reusable Cotton Tote",
        shortName: "Cotton Tote",
        spritePath: "assets/sprites/cotton_tote.png",
        extractionLabel: "Recycled Cotton Fiber %",
        waterLabel: "Rain-Fed & Drip Irrigation %",
        manufacturingLabel: "Textile Mill Power Grid",
        usePhaseLabel: "Grocery Trips Reused",
        eolLabel: "End-of-Life Bag Pathway",
        baseExtraction: { co2Kg: 0.92, waterL: 2450, energyKwh: 2.3 },
        baseManufacturing: { co2Kg: 1.05, waterL: 320, energyKwh: 3.9 },
        baseShipping: { co2Kg: 0.36, waterL: 5, energyKwh: 0.95 },
        usePhasePerUse: { co2Kg: 3e-3, waterL: 0.5, energyKwh: 0.012 },
        maxReuses: 150,
        defaultReuses: 12
      },
      alternatives: [
        {
          id: "paper_bag",
          name: "Recycled Paper Bag",
          shortName: "Paper Bag",
          spritePath: "assets/sprites/paper_bag.png",
          typicalUses: "3 uses",
          co2PerUseKg: 0.042,
          waterPerUseL: 2.4,
          energyPerUseKwh: 0.16,
          circularityPct: 48,
          tagline: "Medium upfront energy, tears after ~3 trips."
        },
        {
          id: "plastic_bag",
          name: "Thin Plastic Bag",
          shortName: "Plastic Bag",
          spritePath: "assets/sprites/plastic_bag.png",
          typicalUses: "1\u20132 uses",
          co2PerUseKg: 0.034,
          waterPerUseL: 0.6,
          energyPerUseKwh: 0.14,
          circularityPct: 12,
          tagline: "Tiny upfront footprint, but single-use waste."
        }
      ]
    },
    bottles: {
      id: "bottles",
      title: "Water Bottles Audit",
      shortTitle: "Water Bottles",
      question: "Can a Reusable Steel Bottle pay back its heavy smelting footprint?",
      hero: {
        id: "steel_bottle",
        name: "Reusable Steel Bottle",
        shortName: "Steel Bottle",
        spritePath: "assets/sprites/steel_bottle.png",
        extractionLabel: "Recycled Stainless Scrap %",
        waterLabel: "Closed-Loop Cooling Water %",
        manufacturingLabel: "Smelter & Forming Grid",
        usePhaseLabel: "Refills Reused",
        eolLabel: "End-of-Life Bottle Pathway",
        baseExtraction: { co2Kg: 2.45, waterL: 680, energyKwh: 7.2 },
        baseManufacturing: { co2Kg: 2.85, waterL: 290, energyKwh: 9.4 },
        baseShipping: { co2Kg: 0.58, waterL: 8, energyKwh: 1.5 },
        usePhasePerUse: { co2Kg: 2e-3, waterL: 0.4, energyKwh: 8e-3 },
        maxReuses: 150,
        defaultReuses: 15
      },
      alternatives: [
        {
          id: "glass_bottle",
          name: "Reusable Glass Bottle",
          shortName: "Glass Bottle",
          spritePath: "assets/sprites/glass_bottle.png",
          typicalUses: "40 uses",
          co2PerUseKg: 0.068,
          waterPerUseL: 5.5,
          energyPerUseKwh: 0.21,
          circularityPct: 62,
          tagline: "Recyclable, but heavier to ship and fragile."
        },
        {
          id: "plastic_bottle",
          name: "Single-Use Plastic Bottle",
          shortName: "Plastic Bottle",
          spritePath: "assets/sprites/plastic_bottle.png",
          typicalUses: "1 use",
          co2PerUseKg: 0.085,
          waterPerUseL: 3.8,
          energyPerUseKwh: 0.34,
          circularityPct: 18,
          tagline: "Cheap to mold, huge daily plastic waste stream."
        }
      ]
    },
    cups: {
      id: "cups",
      title: "Coffee Cups Audit",
      shortTitle: "Coffee Cups",
      question: "Does a Ceramic Mug beat Compostable and Foam cups once dishwashing counts?",
      hero: {
        id: "ceramic_mug",
        name: "Reusable Ceramic Mug",
        shortName: "Ceramic Mug",
        spritePath: "assets/sprites/ceramic_mug.png",
        extractionLabel: "Reclaimed Clay & Grog %",
        waterLabel: "Low-Water Slip Casting %",
        manufacturingLabel: "Ceramic Kiln Power Grid",
        usePhaseLabel: "Drinks Reused",
        eolLabel: "End-of-Life Mug Pathway",
        baseExtraction: { co2Kg: 0.52, waterL: 210, energyKwh: 1.5 },
        baseManufacturing: { co2Kg: 1.48, waterL: 140, energyKwh: 4.8 },
        baseShipping: { co2Kg: 0.44, waterL: 6, energyKwh: 1.1 },
        usePhasePerUse: { co2Kg: 9e-3, waterL: 0.9, energyKwh: 0.025 },
        maxReuses: 150,
        defaultReuses: 14
      },
      alternatives: [
        {
          id: "compostable_cup",
          name: "Compostable Plant Cup",
          shortName: "Compostable",
          spritePath: "assets/sprites/compostable_cup.png",
          typicalUses: "1 use",
          co2PerUseKg: 0.052,
          waterPerUseL: 2.8,
          energyPerUseKwh: 0.18,
          circularityPct: 44,
          tagline: "Plant-based, but needs industrial composting."
        },
        {
          id: "foam_cup",
          name: "Polystyrene Foam Cup",
          shortName: "Foam Cup",
          spritePath: "assets/sprites/foam_cup.png",
          typicalUses: "1 use",
          co2PerUseKg: 0.046,
          waterPerUseL: 1.5,
          energyPerUseKwh: 0.19,
          circularityPct: 6,
          tagline: "Feather-light, yet lasts centuries in landfills."
        }
      ]
    }
  };
  var AUDIT_ORDER = ["bags", "bottles", "cups"];
  function createDefaultControls(auditId) {
    const spec = PRODUCT_AUDITS[auditId];
    return {
      recycledPct: 15,
      waterEfficiency: 20,
      energySource: "coal",
      shippingMode: "global",
      reuses: spec.hero.defaultReuses,
      eolMode: "landfill",
      compareIndex: 1
      // Compare against thin plastic / single-use first for the classic aha! moment
    };
  }
  var BADGES = [
    {
      id: "water_guardian",
      title: "Water Guardian",
      shortTitle: "Water Saver",
      description: "Eliminate water depletion warnings and cut extraction water below 25% stress.",
      icon: "\u{1F4A7}"
    },
    {
      id: "clean_grid",
      title: "Clean Grid Pioneer",
      shortTitle: "Clean Grid",
      description: "Switch the factory floor energy dial to Solar & Wind Renewables.",
      icon: "\u2600\uFE0F"
    },
    {
      id: "break_even",
      title: "Break-Even Champion",
      shortTitle: "Break-Even",
      description: "Tip the Balance Scale to beat both single-use alternatives per use!",
      icon: "\u2696\uFE0F"
    },
    {
      id: "circular_master",
      title: "Cradle-to-Cradle Master",
      shortTitle: "Circular",
      description: "Activate Modular Recycling & Repair to achieve 80%+ circularity.",
      icon: "\u267B\uFE0F"
    },
    {
      id: "carbon_zero",
      title: "Carbon-Zero Innovator",
      shortTitle: "Carbon-Zero",
      description: "Earn an A+ Carbon-Zero Certification on any product audit.",
      icon: "\u{1F33F}"
    },
    {
      id: "full_lab",
      title: "Chief LCA Engineer",
      shortTitle: "Full Lab",
      description: "Earn A or A+ scores across all three everyday product audits.",
      icon: "\u{1F3C6}"
    }
  ];
  var CONCEPT_POPUPS = {
    water_depletion: {
      id: "water_depletion",
      title: "Water Depletion Warning!",
      badgeText: "Extraction Alert",
      body: "Using mostly virgin raw materials with heavy water extraction drains local rivers and aquifers\u2014giving your audit a -15 score penalty.",
      takeaway: "Slide Recycled Material % and Water-Saving Efficiency higher to protect ecosystems and restore your score!"
    },
    energy_dial: {
      id: "energy_dial",
      title: "Embodied Carbon & Clean Grids",
      badgeText: "Factory Floor",
      body: 'Every product carries "embodied carbon"\u2014the greenhouse gases released while mining, spinning, smelting, or firing it in a factory.',
      takeaway: "Turning the Factory Energy Dial from Coal to Solar & Wind slashes embodied carbon before the product even leaves the door!"
    },
    break_even: {
      id: "break_even",
      title: "Break-Even Point Reached!",
      badgeText: "Aha! Moment",
      body: "Reusable items cost more water and energy upfront, so they start heavier on the Balance Scale. Each reuse divides that upfront footprint into a smaller slice.",
      takeaway: "You just crossed the Break-Even Point! From here on, every extra reuse makes your circular product greener than disposables."
    },
    cradle_to_cradle: {
      id: "cradle_to_cradle",
      title: "Cradle-to-Cradle Unlocked!",
      badgeText: "Circular Design",
      body: 'Traditional "Cradle-to-Grave" products end up in landfills. "Cradle-to-Cradle" products are built with modular, repairable parts that feed right back into new products.',
      takeaway: "Reclaiming embodied materials cuts waste and dramatically lowers the Break-Even Reuse number!"
    }
  };
  var TUTORIAL_STEPS = [
    {
      title: "Welcome to Circular Design Lab!",
      body: "You are a sustainability engineer auditing everyday products. First challenge: Is a Reusable Cotton Tote always greener than a Paper or Thin Plastic bag?",
      hint: "Surprise: Right now, the Cotton Tote is HEAVIER on the Balance Scale because growing and weaving virgin cotton uses huge water and energy!",
      highlightZone: "scale"
    },
    {
      title: "Explore the 5-Stage Lifecycle Wheel",
      body: "Click any wedge on the Lifecycle Wheel (1. Extraction, 2. Manufacturing, 3. Shipping, 4. Use & Reuse, 5. End-of-Life) to inspect and redesign how the product is made.",
      hint: "Bigger wedges mean bigger carbon footprints\u2014shrink them to design a circular winner!",
      highlightZone: "wheel"
    },
    {
      title: "Redesign Materials & Clean Energy",
      body: "Use the Resource Sliders to add recycled fibers and save water (avoiding Water Depletion penalties!), then turn the Factory Energy Dial to Solar & Wind.",
      hint: "Watch the live Carbon, Water, Energy, and Circularity bars respond instantly.",
      highlightZone: "controls"
    },
    {
      title: "Beat the Break-Even Point!",
      body: "In Stage 4 (Use & Reuse), slide the Reuse Counter past the Break-Even marker so the Cotton Tote tips the Balance Scale and beats both Paper and Plastic!",
      hint: "Activate Cradle-to-Cradle Modular Recycling in Stage 5 to earn Carbon-Zero Badges.",
      highlightZone: "reuse"
    }
  ];

  // src/render/labCanvas.ts
  var STAGE_ORDER = ["extraction", "manufacturing", "shipping", "use", "eol"];
  var STAGE_META = {
    extraction: {
      num: "1",
      label: "Extract",
      color: "#CBE4D5",
      activeColor: "#6BB88F",
      darkColor: "#2D6B4B"
    },
    manufacturing: {
      num: "2",
      label: "Factory",
      color: "#FBE5C8",
      activeColor: "#E59F4E",
      darkColor: "#8B5416"
    },
    shipping: {
      num: "3",
      label: "Ship",
      color: "#CFE6F7",
      activeColor: "#5B9FD4",
      darkColor: "#245B87"
    },
    use: {
      num: "4",
      label: "Reuse",
      color: "#E3D8F5",
      activeColor: "#8E73CC",
      darkColor: "#4E3785"
    },
    eol: {
      num: "5",
      label: "Cycle",
      color: "#CBECE6",
      activeColor: "#3FA89A",
      darkColor: "#1E635A"
    }
  };
  var LabCanvasRenderer = class {
    canvas;
    ctx;
    sprites = /* @__PURE__ */ new Map();
    backdrop = null;
    width = 640;
    height = 420;
    dpr = 1;
    auditId = "bags";
    activeStage = "extraction";
    hoveredStage = null;
    controls;
    result;
    // Animated state
    elapsed = 0;
    beamAngle = 0;
    beamVel = 0;
    animatedShares = {
      extraction: 0.25,
      manufacturing: 0.3,
      shipping: 0.15,
      use: 0.15,
      eol: 0.15
    };
    particles = [];
    wheelGeom = { cx: 180, cy: 200, innerR: 48, baseOuterR: 100, maxExtraR: 26 };
    scaleGeom = {
      cx: 480,
      baseY: 320,
      beamY: 185,
      halfBeam: 105,
      rightPanX: 585,
      rightPanY: 230,
      panR: 48
    };
    onStageClick;
    onCompareToggle;
    boundPointerDown;
    boundPointerMove;
    boundPointerLeave;
    constructor(canvas, onStageClick, onCompareToggle) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      this.onStageClick = onStageClick;
      this.onCompareToggle = onCompareToggle;
      this.boundPointerDown = (e) => this.handlePointerDown(e);
      this.boundPointerMove = (e) => this.handlePointerMove(e);
      this.boundPointerLeave = () => {
        this.hoveredStage = null;
        this.canvas.style.cursor = "default";
      };
      this.canvas.addEventListener("pointerdown", this.boundPointerDown);
      this.canvas.addEventListener("pointermove", this.boundPointerMove);
      this.canvas.addEventListener("pointerleave", this.boundPointerLeave);
      this.preloadImages();
    }
    preloadImages() {
      const bg = new Image();
      bg.src = "assets/backgrounds/lab_backdrop.png";
      bg.onload = () => {
        this.backdrop = bg;
      };
      const paths = /* @__PURE__ */ new Set();
      for (const audit of Object.values(PRODUCT_AUDITS)) {
        paths.add(audit.hero.spritePath);
        audit.alternatives.forEach((a) => paths.add(a.spritePath));
      }
      paths.forEach((path) => {
        const img = new Image();
        img.src = path;
        this.sprites.set(path, img);
      });
    }
    setData(auditId, activeStage, controls, result) {
      this.auditId = auditId;
      this.activeStage = activeStage;
      this.controls = controls;
      this.result = result;
    }
    burstConfetti(origin = "scale") {
      const ox = origin === "scale" ? this.scaleGeom.cx : this.wheelGeom.cx;
      const oy = origin === "scale" ? this.scaleGeom.beamY - 10 : this.wheelGeom.cy;
      const colors = ["#59A97E", "#5B9FD4", "#F0B651", "#9577D1", "#48B5A3", "#E87A6F"];
      for (let i = 0; i < 34; i++) {
        const angle = Math.PI * 2 * i / 34 + (Math.random() - 0.5) * 0.35;
        const speed = 75 + Math.random() * 140;
        this.particles.push({
          x: ox + (Math.random() - 0.5) * 30,
          y: oy + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 65,
          size: 5 + Math.random() * 5,
          color: colors[i % colors.length],
          life: 0,
          maxLife: 1.1 + Math.random() * 0.6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9
        });
      }
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.computeLayout();
    }
    computeLayout() {
      const w = this.width;
      const h = this.height;
      const stacked = w < 520 && h > w * 0.95;
      if (stacked) {
        const wheelAreaH = h * 0.48;
        const rScale = Math.min(w * 0.36, wheelAreaH * 0.41);
        this.wheelGeom = {
          cx: w * 0.5,
          cy: wheelAreaH * 0.52,
          innerR: Math.max(30, rScale * 0.46),
          baseOuterR: Math.max(58, rScale * 0.86),
          maxExtraR: Math.max(12, rScale * 0.22)
        };
        const scaleTop = wheelAreaH + 8;
        const scaleH = h - scaleTop;
        const halfBeam = Math.min(w * 0.31, 110);
        this.scaleGeom = {
          cx: w * 0.5,
          baseY: scaleTop + scaleH * 0.86,
          beamY: scaleTop + scaleH * 0.34,
          halfBeam,
          rightPanX: w * 0.5 + halfBeam,
          rightPanY: scaleTop + scaleH * 0.56,
          panR: Math.max(30, halfBeam * 0.42)
        };
      } else {
        const leftW = w * 0.45;
        const rScale = Math.min(leftW * 0.39, h * 0.33);
        this.wheelGeom = {
          cx: leftW * 0.52,
          cy: h * 0.49,
          innerR: Math.max(28, rScale * 0.46),
          baseOuterR: Math.max(54, rScale * 0.86),
          maxExtraR: Math.max(10, rScale * 0.22)
        };
        const rightCenterX = leftW + (w - leftW) * 0.52;
        const halfBeam = Math.min((w - leftW) * 0.33, h * 0.31, 122);
        this.scaleGeom = {
          cx: rightCenterX,
          baseY: h * 0.77,
          beamY: h * 0.39,
          halfBeam,
          rightPanX: rightCenterX + halfBeam,
          rightPanY: h * 0.54,
          panR: Math.max(26, halfBeam * 0.4)
        };
      }
    }
    getStageAtPoint(x, y) {
      const dx = x - this.wheelGeom.cx;
      const dy = y - this.wheelGeom.cy;
      const dist = Math.hypot(dx, dy);
      if (dist < this.wheelGeom.innerR * 0.85 || dist > this.wheelGeom.baseOuterR + this.wheelGeom.maxExtraR + 28) {
        return null;
      }
      let angle = Math.atan2(dy, dx) + Math.PI / 2;
      if (angle < 0) angle += Math.PI * 2;
      const idx = Math.floor(angle / (Math.PI * 2) * 5) % 5;
      return STAGE_ORDER[idx] ?? null;
    }
    isOverRightPan(x, y) {
      const dx = x - this.scaleGeom.rightPanX;
      const dy = y - this.scaleGeom.rightPanY;
      return Math.hypot(dx, dy) <= this.scaleGeom.panR * 1.35;
    }
    toLocal(e) {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    handlePointerMove(e) {
      const { x, y } = this.toLocal(e);
      const stage = this.getStageAtPoint(x, y);
      this.hoveredStage = stage;
      const overPan = this.isOverRightPan(x, y);
      this.canvas.style.cursor = stage || overPan ? "pointer" : "default";
    }
    handlePointerDown(e) {
      const { x, y } = this.toLocal(e);
      const stage = this.getStageAtPoint(x, y);
      if (stage) {
        this.onStageClick(stage);
        return;
      }
      if (this.isOverRightPan(x, y)) {
        this.onCompareToggle();
      }
    }
    step(dt) {
      const clampedDt = Math.min(0.05, Math.max(1e-3, dt));
      this.elapsed += clampedDt;
      if (this.result) {
        for (const stage of STAGE_ORDER) {
          const target = this.result.stageShares[stage];
          this.animatedShares[stage] += (target - this.animatedShares[stage]) * Math.min(1, clampedDt * 8);
        }
        const altIdx = this.controls.compareIndex;
        const diff = this.result.altImpactIndices[altIdx] - this.result.heroImpactIndex;
        const targetAngle = Math.max(-0.29, Math.min(0.29, diff * 0.28));
        const stiffness = 42;
        const damping = 7.5;
        const force = (targetAngle - this.beamAngle) * stiffness - this.beamVel * damping;
        this.beamVel += force * clampedDt;
        this.beamAngle += this.beamVel * clampedDt;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += 260 * clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.rot += p.vrot * clampedDt;
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.backdrop && this.backdrop.complete) {
        const imgAspect = this.backdrop.width / this.backdrop.height;
        const viewAspect = this.width / this.height;
        let drawW = this.width;
        let drawH = this.height;
        let dx = 0;
        let dy = 0;
        if (viewAspect > imgAspect) {
          drawH = this.width / imgAspect;
          dy = (this.height - drawH) * 0.5;
        } else {
          drawW = this.height * imgAspect;
          dx = (this.width - drawW) * 0.5;
        }
        ctx.globalAlpha = 0.72;
        ctx.drawImage(this.backdrop, dx, dy, drawW, drawH);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = "#FAF7F0";
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (this.result && this.controls) {
        this.drawLifecycleWheel(ctx);
        this.drawBalanceScale(ctx);
        this.drawParticles(ctx);
      }
      ctx.restore();
    }
    drawLifecycleWheel(ctx) {
      const { cx, cy, innerR, baseOuterR, maxExtraR } = this.wheelGeom;
      const spec = PRODUCT_AUDITS[this.auditId];
      const isCircular = this.controls.eolMode === "modular";
      ctx.save();
      ctx.font = '700 13px "Varela Round", sans-serif';
      ctx.fillStyle = "#3B5246";
      ctx.textAlign = "center";
      ctx.fillText("5-STAGE LIFECYCLE WHEEL", cx, Math.max(18, cy - baseOuterR - maxExtraR - 14));
      ctx.restore();
      const flowR = baseOuterR + maxExtraR + 10;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, flowR, 0, Math.PI * 2);
      ctx.strokeStyle = isCircular ? "rgba(63, 168, 154, 0.45)" : "rgba(130, 155, 142, 0.25)";
      ctx.lineWidth = isCircular ? 4 : 2;
      ctx.setLineDash(isCircular ? [] : [5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      const beadCount = isCircular ? 8 : 5;
      for (let i = 0; i < beadCount; i++) {
        const a = this.elapsed * (isCircular ? 0.75 : 0.4) + i * Math.PI * 2 / beadCount;
        const bx = cx + Math.cos(a) * flowR;
        const by = cy + Math.sin(a) * flowR;
        ctx.beginPath();
        ctx.arc(bx, by, isCircular ? 4.2 : 3, 0, Math.PI * 2);
        ctx.fillStyle = isCircular ? "#3FA89A" : "#8BA99A";
        ctx.fill();
      }
      ctx.restore();
      const sliceAngle = Math.PI * 2 / 5;
      const gap = 0.045;
      STAGE_ORDER.forEach((stage, i) => {
        const meta = STAGE_META[stage];
        const isSelected = stage === this.activeStage;
        const isHovered = stage === this.hoveredStage;
        const startA = -Math.PI / 2 + i * sliceAngle + gap;
        const endA = -Math.PI / 2 + (i + 1) * sliceAngle - gap;
        const midA = (startA + endA) * 0.5;
        const share = this.animatedShares[stage];
        const pulse = isSelected ? Math.sin(this.elapsed * 4.2) * 2.5 : 0;
        const outerR = baseOuterR + Math.min(1, share * 2.1) * maxExtraR + (isSelected ? 5 : isHovered ? 3 : 0) + pulse;
        const isWarningWedge = stage === "extraction" && this.result.waterDepletionWarning;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, startA, endA);
        ctx.arc(cx, cy, innerR + 4, endA, startA, true);
        ctx.closePath();
        if (isWarningWedge) {
          ctx.fillStyle = isSelected ? "#E0685E" : "#F4C5BF";
        } else {
          ctx.fillStyle = isSelected ? meta.activeColor : meta.color;
        }
        ctx.fill();
        ctx.lineWidth = isSelected ? 2.8 : 1.5;
        ctx.strokeStyle = isWarningWedge ? "#A9362E" : isSelected ? "#24322B" : "#587063";
        ctx.stroke();
        const labelR = (innerR + 4 + outerR) * 0.52;
        const lx = cx + Math.cos(midA) * labelR;
        const ly = cy + Math.sin(midA) * labelR;
        ctx.fillStyle = isSelected || isWarningWedge ? "#FFFFFF" : "#24322B";
        ctx.font = '700 12px "Varela Round", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${meta.num}. ${meta.label}`, lx, ly - 5);
        ctx.font = '700 10px "Varela Round", sans-serif';
        ctx.globalAlpha = 0.9;
        ctx.fillText(`${Math.round(share * 100)}%`, lx, ly + 8);
        ctx.restore();
      });
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = this.result.carbonZeroCertified ? "#3FA89A" : "#5C7769";
      ctx.stroke();
      const heroImg = this.sprites.get(spec.hero.spritePath);
      if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
        const spriteSize = innerR * 1.25;
        const aspect = heroImg.naturalWidth / heroImg.naturalHeight;
        const drawH = spriteSize;
        const drawW = spriteSize * aspect;
        ctx.drawImage(heroImg, cx - drawW * 0.5, cy - drawH * 0.56, drawW, drawH);
      }
      const gradeBg = this.result.grade === "A+" ? "#3FA89A" : this.result.grade === "A" ? "#59A97E" : this.result.grade === "B" ? "#E2A83B" : "#D95B52";
      this.drawPill(ctx, cx, cy + innerR - 4, 48, 20, gradeBg, "#FFFFFF", `${this.result.grade} \xB7 ${this.result.score}`);
      ctx.restore();
    }
    drawBalanceScale(ctx) {
      const { cx, baseY, beamY, halfBeam, panR } = this.scaleGeom;
      const spec = PRODUCT_AUDITS[this.auditId];
      const alt = spec.alternatives[this.controls.compareIndex];
      const heroWins = this.result.beatsAlt[this.controls.compareIndex];
      ctx.save();
      ctx.font = '700 13px "Varela Round", sans-serif';
      ctx.fillStyle = "#3B5246";
      ctx.textAlign = "center";
      ctx.fillText("FOOTPRINT BALANCE FULCRUM", cx, Math.max(18, beamY - 94));
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#E4D8C4";
      ctx.strokeStyle = "#4B5B53";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 56, baseY - 12, 112, 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(cx - 8, beamY, 16, baseY - beamY - 10, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, beamY - 16);
      ctx.lineTo(cx - 18, beamY + 12);
      ctx.lineTo(cx + 18, beamY + 12);
      ctx.closePath();
      ctx.fillStyle = heroWins ? "#6BB88F" : "#E2A83B";
      ctx.fill();
      ctx.stroke();
      const cos = Math.cos(this.beamAngle);
      const sin = Math.sin(this.beamAngle);
      const leftX = cx - cos * halfBeam;
      const leftY = beamY - sin * halfBeam;
      const rightX = cx + cos * halfBeam;
      const rightY = beamY + sin * halfBeam;
      this.scaleGeom.rightPanX = rightX;
      this.scaleGeom.rightPanY = rightY + 46;
      ctx.save();
      ctx.translate(cx, beamY);
      ctx.rotate(this.beamAngle);
      ctx.beginPath();
      ctx.roundRect(-halfBeam - 8, -5, (halfBeam + 8) * 2, 10, 5);
      ctx.fillStyle = heroWins ? "#4B9B73" : "#586E62";
      ctx.fill();
      ctx.strokeStyle = "#24322B";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, beamY, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#FAF7F0";
      ctx.fill();
      ctx.stroke();
      const leftPanY = leftY + 52;
      const rightPanY = rightY + 52;
      this.drawScalePan(
        ctx,
        leftX,
        leftY,
        leftPanY,
        panR,
        spec.hero.spritePath,
        spec.hero.shortName,
        `${Math.round(this.result.co2PerUseKg * 1e3)}g CO\u2082/use`,
        heroWins ? "#D7F1E2" : "#FCE5DC",
        heroWins ? "#2E7D55" : "#B84B3E",
        heroWins ? "GREENER!" : "HEAVIER"
      );
      this.drawScalePan(
        ctx,
        rightX,
        rightY,
        rightPanY,
        panR,
        alt.spritePath,
        alt.shortName,
        `${Math.round(alt.co2PerUseKg * 1e3)}g CO\u2082/use`,
        "#E2EFF9",
        "#356D99",
        "TAP TO SWAP"
      );
      const verdictText = this.result.beatsBoth ? "\u2713 Beats BOTH alternatives per use!" : heroWins ? `\u2713 Beats ${alt.shortName}! Check the other bag/cup too.` : `Need ${this.result.breakEvenReuses[this.controls.compareIndex]} reuses to break even vs ${alt.shortName}`;
      this.drawPill(
        ctx,
        cx,
        Math.min(this.height - 16, baseY + 24),
        Math.min(this.width * 0.48, 285),
        24,
        this.result.beatsBoth ? "#3FA89A" : heroWins ? "#59A97E" : "#F4E5C8",
        this.result.beatsBoth || heroWins ? "#FFFFFF" : "#5B4318",
        verdictText
      );
      ctx.restore();
    }
    drawScalePan(ctx, anchorX, anchorY, panY, panR, spritePath, title, metric, bgTint, accentColor, tag) {
      const bob = Math.sin(this.elapsed * 2.6 + anchorX * 0.02) * 2;
      const py = panY + bob;
      ctx.save();
      ctx.strokeStyle = "#6B7E74";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY + 3);
      ctx.lineTo(anchorX - panR * 0.78, py);
      ctx.moveTo(anchorX, anchorY + 3);
      ctx.lineTo(anchorX + panR * 0.78, py);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(anchorX, py - panR * 0.48, panR * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = bgTint;
      ctx.fill();
      const img = this.sprites.get(spritePath);
      if (img && img.complete && img.naturalWidth > 0) {
        const targetH = panR * 1.38;
        const aspect = img.naturalWidth / img.naturalHeight;
        const drawH = targetH;
        const drawW = targetH * aspect;
        ctx.drawImage(img, anchorX - drawW * 0.5, py - drawH + 4, drawW, drawH);
      }
      ctx.beginPath();
      ctx.moveTo(anchorX - panR * 0.88, py);
      ctx.quadraticCurveTo(anchorX, py + 15, anchorX + panR * 0.88, py);
      ctx.closePath();
      ctx.fillStyle = "#E6DAC6";
      ctx.fill();
      ctx.strokeStyle = "#3E5047";
      ctx.lineWidth = 2;
      ctx.stroke();
      this.drawPill(ctx, anchorX, py - panR * 1.48, 78, 17, accentColor, "#FFFFFF", tag);
      ctx.fillStyle = "#24322B";
      ctx.font = '700 12px "Varela Round", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(title, anchorX, py + 24);
      ctx.fillStyle = accentColor;
      ctx.font = '700 11px "Varela Round", sans-serif';
      ctx.fillText(metric, anchorX, py + 38);
      ctx.restore();
    }
    drawPill(ctx, cx, cy, w, h, bg, fg, text) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, h * 0.5);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = '700 11px "Varela Round", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, cx, cy + 0.5, w - 12);
      ctx.restore();
    }
    drawParticles(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
        ctx.restore();
      }
    }
    dispose() {
      this.canvas.removeEventListener("pointerdown", this.boundPointerDown);
      this.canvas.removeEventListener("pointermove", this.boundPointerMove);
      this.canvas.removeEventListener("pointerleave", this.boundPointerLeave);
    }
  };

  // src/sim/lcaEngine.ts
  function computeAudit(auditId, controls) {
    const spec = PRODUCT_AUDITS[auditId];
    const hero = spec.hero;
    const recycled = Math.max(0, Math.min(100, controls.recycledPct)) / 100;
    const waterEff = Math.max(0, Math.min(100, controls.waterEfficiency)) / 100;
    const reuses = Math.max(1, Math.min(hero.maxReuses, Math.round(controls.reuses)));
    const extCo2 = hero.baseExtraction.co2Kg * (1 - 0.68 * recycled) * (1 - 0.1 * waterEff);
    const extWater = hero.baseExtraction.waterL * (1 - 0.76 * recycled) * (1 - 0.68 * waterEff);
    const extEnergy = hero.baseExtraction.energyKwh * (1 - 0.62 * recycled) * (1 - 0.14 * waterEff);
    const waterStressPct = Math.round(
      Math.max(0, Math.min(100, extWater / Math.max(1, hero.baseExtraction.waterL) * 100))
    );
    const waterDepletionWarning = waterStressPct >= 66 || controls.recycledPct < 20 && controls.waterEfficiency < 25;
    const depletionPenalty = waterDepletionWarning ? 15 : 0;
    const energyMult = controls.energySource === "renewable" ? { co2: 0.14, energy: 0.55, water: 0.65 } : controls.energySource === "gas" ? { co2: 0.56, energy: 0.82, water: 0.85 } : { co2: 1, energy: 1, water: 1 };
    const mfgCo2 = hero.baseManufacturing.co2Kg * energyMult.co2 * (1 - 0.22 * recycled);
    const mfgWater = hero.baseManufacturing.waterL * energyMult.water * (1 - 0.25 * waterEff);
    const mfgEnergy = hero.baseManufacturing.energyKwh * energyMult.energy;
    const shipMult = controls.shippingMode === "local_ev" ? 0.12 : controls.shippingMode === "rail" ? 0.36 : 1;
    const shipCo2 = hero.baseShipping.co2Kg * shipMult;
    const shipWater = hero.baseShipping.waterL * shipMult;
    const shipEnergy = hero.baseShipping.energyKwh * shipMult;
    const totalUpfrontCo2Kg = extCo2 + mfgCo2 + shipCo2;
    const totalUpfrontWaterL = extWater + mfgWater + shipWater;
    const totalUpfrontEnergyKwh = extEnergy + mfgEnergy + shipEnergy;
    let eolRecovery = 0;
    let eolPenaltyCo2 = 0;
    let baseCircularity = 15;
    switch (controls.eolMode) {
      case "landfill":
        eolRecovery = 0;
        eolPenaltyCo2 = 0.08;
        baseCircularity = 14;
        break;
      case "incineration":
        eolRecovery = 0.1;
        eolPenaltyCo2 = 0.18;
        baseCircularity = 22;
        break;
      case "downcycling":
        eolRecovery = 0.36;
        eolPenaltyCo2 = 0.02;
        baseCircularity = 54;
        break;
      case "modular":
        eolRecovery = 0.72;
        eolPenaltyCo2 = 0;
        baseCircularity = 84;
        break;
    }
    const eolCo2Delta = eolPenaltyCo2 - totalUpfrontCo2Kg * eolRecovery * 0.65;
    const netUpfrontCo2Kg = Math.max(0.08, totalUpfrontCo2Kg + eolCo2Delta);
    const netUpfrontWaterL = Math.max(4, totalUpfrontWaterL * (1 - eolRecovery * 0.45));
    const netUpfrontEnergyKwh = Math.max(0.25, totalUpfrontEnergyKwh * (1 - eolRecovery * 0.55));
    const useCo2PerUse = hero.usePhasePerUse.co2Kg * (controls.energySource === "renewable" ? 0.65 : 1);
    const useWaterPerUse = hero.usePhasePerUse.waterL * (1 - 0.35 * waterEff);
    const useEnergyPerUse = hero.usePhasePerUse.energyKwh * (controls.energySource === "renewable" ? 0.7 : 1);
    const co2PerUseKg = netUpfrontCo2Kg / reuses + useCo2PerUse;
    const waterPerUseL = netUpfrontWaterL / reuses + useWaterPerUse;
    const energyPerUseKwh = netUpfrontEnergyKwh / reuses + useEnergyPerUse;
    const circularityPct = Math.round(
      Math.max(
        5,
        Math.min(
          100,
          baseCircularity + recycled * 11 + (controls.energySource === "renewable" ? 5 : 0) + (reuses >= 40 ? 4 : 0) - (waterDepletionWarning ? 8 : 0)
        )
      )
    );
    const breakEvenReuses = [0, 1].map((idx) => {
      const alt = spec.alternatives[idx];
      const margin = alt.co2PerUseKg - useCo2PerUse;
      if (margin <= 1e-3) return 999;
      return Math.max(1, Math.ceil(netUpfrontCo2Kg / margin));
    });
    const computeImpactIndex = (co2, water, energy, circularity) => {
      const co2Norm = co2 / 0.04;
      const waterNorm = water / 4;
      const energyNorm = energy / 0.16;
      const wastePenalty = (100 - circularity) / 100;
      return co2Norm * 0.45 + waterNorm * 0.22 + energyNorm * 0.18 + wastePenalty * 0.35;
    };
    const heroImpactIndex = computeImpactIndex(co2PerUseKg, waterPerUseL, energyPerUseKwh, circularityPct);
    const altImpactIndices = [
      computeImpactIndex(
        spec.alternatives[0].co2PerUseKg,
        spec.alternatives[0].waterPerUseL,
        spec.alternatives[0].energyPerUseKwh,
        spec.alternatives[0].circularityPct
      ),
      computeImpactIndex(
        spec.alternatives[1].co2PerUseKg,
        spec.alternatives[1].waterPerUseL,
        spec.alternatives[1].energyPerUseKwh,
        spec.alternatives[1].circularityPct
      )
    ];
    const beatsAlt = [
      heroImpactIndex < altImpactIndices[0] && co2PerUseKg <= spec.alternatives[0].co2PerUseKg * 1.05,
      heroImpactIndex < altImpactIndices[1] && co2PerUseKg <= spec.alternatives[1].co2PerUseKg * 1.05
    ];
    const beatsBoth = beatsAlt[0] && beatsAlt[1];
    const rawStages = {
      extraction: Math.max(0.05, extCo2),
      manufacturing: Math.max(0.05, mfgCo2),
      shipping: Math.max(0.03, shipCo2),
      use: Math.max(0.04, useCo2PerUse * reuses),
      eol: Math.max(0.05, controls.eolMode === "modular" ? 0.08 : 0.22 + eolPenaltyCo2)
    };
    const stageSum = rawStages.extraction + rawStages.manufacturing + rawStages.shipping + rawStages.use + rawStages.eol;
    const stageShares = {
      extraction: rawStages.extraction / stageSum,
      manufacturing: rawStages.manufacturing / stageSum,
      shipping: rawStages.shipping / stageSum,
      use: rawStages.use / stageSum,
      eol: rawStages.eol / stageSum
    };
    let rawScore = 18;
    rawScore += Math.round(recycled * 14);
    rawScore += Math.round(waterEff * 12);
    rawScore += controls.energySource === "renewable" ? 18 : controls.energySource === "gas" ? 8 : 0;
    rawScore += controls.shippingMode === "local_ev" ? 10 : controls.shippingMode === "rail" ? 5 : 0;
    rawScore += controls.eolMode === "modular" ? 16 : controls.eolMode === "downcycling" ? 8 : controls.eolMode === "incineration" ? 2 : 0;
    if (beatsAlt[0]) rawScore += 6;
    if (beatsAlt[1]) rawScore += 6;
    rawScore -= depletionPenalty;
    const score = Math.max(0, Math.min(100, rawScore));
    const grade = score >= 92 && beatsBoth && !waterDepletionWarning ? "A+" : score >= 80 ? "A" : score >= 64 ? "B" : score >= 45 ? "C" : "D";
    const carbonZeroCertified = grade === "A+" && controls.energySource === "renewable" && controls.eolMode === "modular" && beatsBoth && !waterDepletionWarning;
    return {
      totalUpfrontCo2Kg,
      netUpfrontCo2Kg,
      co2PerUseKg,
      waterPerUseL,
      energyPerUseKwh,
      circularityPct,
      waterDepletionWarning,
      waterStressPct,
      depletionPenalty,
      stageShares,
      breakdown: {
        extractionCo2: extCo2,
        manufacturingCo2: mfgCo2,
        shippingCo2: shipCo2,
        useCo2: useCo2PerUse * reuses,
        eolCo2Delta
      },
      breakEvenReuses,
      heroImpactIndex,
      altImpactIndices,
      beatsAlt,
      beatsBoth,
      score,
      grade,
      carbonZeroCertified
    };
  }
  function getEngineerRank(totalScore, badgesCount) {
    if (badgesCount >= 6 || totalScore >= 270) return "Chief Sustainability Engineer";
    if (badgesCount >= 4 || totalScore >= 190) return "Circular Design Lead";
    if (badgesCount >= 2 || totalScore >= 110) return "LCA Eco-Auditor";
    return "Junior Lab Analyst";
  }

  // src/state/persistence.ts
  var STORAGE_KEY = "circular_design_lab_v1";
  function createDefaultProgress() {
    return {
      schemaVersion: 1,
      completedAudits: [],
      bestScores: { bags: 0, bottles: 0, cups: 0 },
      unlockedBadges: [],
      seenPopups: [],
      tutorialCompleted: false,
      controlsByAudit: {
        bags: createDefaultControls("bags"),
        bottles: createDefaultControls("bottles"),
        cups: createDefaultControls("cups")
      }
    };
  }
  function sanitizeControls(auditId, raw) {
    const def = createDefaultControls(auditId);
    if (!raw || typeof raw !== "object") return def;
    const obj = raw;
    const energySource = obj.energySource === "coal" || obj.energySource === "gas" || obj.energySource === "renewable" ? obj.energySource : def.energySource;
    const shippingMode = obj.shippingMode === "global" || obj.shippingMode === "rail" || obj.shippingMode === "local_ev" ? obj.shippingMode : def.shippingMode;
    const eolMode = obj.eolMode === "landfill" || obj.eolMode === "incineration" || obj.eolMode === "downcycling" || obj.eolMode === "modular" ? obj.eolMode : def.eolMode;
    return {
      recycledPct: Number.isFinite(obj.recycledPct) ? Math.max(0, Math.min(100, Number(obj.recycledPct))) : def.recycledPct,
      waterEfficiency: Number.isFinite(obj.waterEfficiency) ? Math.max(0, Math.min(100, Number(obj.waterEfficiency))) : def.waterEfficiency,
      energySource,
      shippingMode,
      reuses: Number.isFinite(obj.reuses) ? Math.max(1, Math.min(150, Math.round(Number(obj.reuses)))) : def.reuses,
      eolMode,
      compareIndex: obj.compareIndex === 0 ? 0 : 1
    };
  }
  async function loadLabProgress() {
    const defaults = createDefaultProgress();
    const raw = await loadState(STORAGE_KEY, null);
    if (!raw || typeof raw !== "object") return defaults;
    const bestScores = { ...defaults.bestScores };
    if (raw.bestScores && typeof raw.bestScores === "object") {
      for (const id of AUDIT_ORDER) {
        const val = raw.bestScores[id];
        if (Number.isFinite(val)) bestScores[id] = Math.max(0, Math.min(100, Number(val)));
      }
    }
    const controlsByAudit = { ...defaults.controlsByAudit };
    if (raw.controlsByAudit && typeof raw.controlsByAudit === "object") {
      for (const id of AUDIT_ORDER) {
        controlsByAudit[id] = sanitizeControls(id, raw.controlsByAudit[id]);
      }
    }
    return {
      schemaVersion: 1,
      completedAudits: Array.isArray(raw.completedAudits) ? raw.completedAudits.filter((x) => AUDIT_ORDER.includes(x)) : [],
      bestScores,
      unlockedBadges: Array.isArray(raw.unlockedBadges) ? raw.unlockedBadges.filter((x) => typeof x === "string") : [],
      seenPopups: Array.isArray(raw.seenPopups) ? raw.seenPopups.filter((x) => typeof x === "string") : [],
      tutorialCompleted: Boolean(raw.tutorialCompleted),
      controlsByAudit
    };
  }
  async function persistLabProgress(progress) {
    await saveState(STORAGE_KEY, progress);
  }
  function bindLabAutoSave(getSnapshot) {
    return registerAutoSave(() => getSnapshot(), { key: STORAGE_KEY, intervalMs: 12e3 });
  }

  // src/data/glossary.ts
  var GLOSSARY_ENTRIES = [
    {
      term: "Life-Cycle Assessment (LCA)",
      category: "Core Method",
      plainDefinition: "A full environmental report card that measures a product\u2019s impact from raw materials all the way to disposal or recycling.",
      realWorldExample: "Engineers use LCA to compare whether a cotton tote, paper bag, or plastic bag creates less total pollution over its lifetime."
    },
    {
      term: "Embodied Carbon",
      category: "Manufacturing",
      plainDefinition: "All the greenhouse gases (measured in CO\u2082e) emitted while extracting materials, making parts in factories, and shipping a product before you even use it.",
      realWorldExample: "A stainless steel bottle has high embodied carbon from smelting metal\u2014switching the factory to solar power slashes that upfront carbon."
    },
    {
      term: "Break-Even Reuse Point",
      category: "Use Phase",
      plainDefinition: "The exact number of times you must reuse a durable product so its footprint per use becomes smaller than a single-use disposable.",
      realWorldExample: "If a cotton tote takes 30\xD7 more carbon to make than a plastic bag, reusing it 31+ times makes the tote the greener choice!"
    },
    {
      term: "Cradle-to-Grave vs. Cradle-to-Cradle",
      category: "Circular Design",
      plainDefinition: 'Cradle-to-Grave means "make, use, and throw away in a landfill." Cradle-to-Cradle designs products so old materials become nutrients or parts for brand-new products.',
      realWorldExample: "A modular steel bottle with replaceable seals and 100% recyclable metal keeps materials looping forever."
    },
    {
      term: "Water Footprint & Depletion",
      category: "Extraction",
      plainDefinition: "The total fresh water used to grow crops, cool machinery, or process raw materials. Pulling water faster than nature refills it causes water depletion.",
      realWorldExample: "Virgin irrigated cotton is very thirsty; using recycled cotton and drip irrigation can save over 70% of that water."
    },
    {
      term: "Downcycling vs. Modular Recycling",
      category: "End-of-Life",
      plainDefinition: "Downcycling turns waste into a lower-quality material that eventually becomes trash. Modular recycling cleanly separates parts to rebuild high-quality products.",
      realWorldExample: "Turning plastic bottles into one-way stuffing is downcycling; melting clean aluminum cans back into new cans is closed-loop recycling."
    }
  ];

  // src/ui/labUi.ts
  var STAGE_LIST = [
    { id: "extraction", num: "1", label: "Extract" },
    { id: "manufacturing", num: "2", label: "Factory" },
    { id: "shipping", num: "3", label: "Ship" },
    { id: "use", num: "4", label: "Reuse" },
    { id: "eol", num: "5", label: "Cycle" }
  ];
  var LabUI = class {
    cb;
    toastTimer = null;
    lastRenderedStage = null;
    lastRenderedAudit = null;
    // Cached DOM references
    titleOverlay;
    rankText;
    auditTabsEl;
    badgesBtnCount;
    muteBtn;
    questionRibbon;
    depletionBanner;
    footprintStrip;
    stageTabsEl;
    inspectorBody;
    compareBtn;
    nextStageBtn;
    tutorialDock;
    tutorialStepLabel;
    tutorialTitle;
    tutorialBody;
    tutorialHint;
    tutorialPrevBtn;
    tutorialNextBtn;
    conceptModal;
    conceptBadge;
    conceptTitle;
    conceptBody;
    conceptTakeaway;
    glossaryModal;
    badgesModal;
    badgesGrid;
    badgeToast;
    constructor(callbacks) {
      this.cb = callbacks;
      this.titleOverlay = this.must("#title-overlay");
      this.rankText = this.must("#rank-text");
      this.auditTabsEl = this.must("#audit-tabs");
      this.badgesBtnCount = this.must("#badges-count");
      this.muteBtn = this.must("#mute-btn");
      this.questionRibbon = this.must("#question-ribbon");
      this.depletionBanner = this.must("#depletion-banner");
      this.footprintStrip = this.must("#footprint-strip");
      this.stageTabsEl = this.must("#stage-tabs");
      this.inspectorBody = this.must("#inspector-body");
      this.compareBtn = this.must("#compare-btn");
      this.nextStageBtn = this.must("#next-stage-btn");
      this.tutorialDock = this.must("#tutorial-dock");
      this.tutorialStepLabel = this.must("#tutorial-step-label");
      this.tutorialTitle = this.must("#tutorial-title");
      this.tutorialBody = this.must("#tutorial-body");
      this.tutorialHint = this.must("#tutorial-hint");
      this.tutorialPrevBtn = this.must("#tutorial-prev-btn");
      this.tutorialNextBtn = this.must("#tutorial-next-btn");
      this.conceptModal = this.must("#concept-modal");
      this.conceptBadge = this.must("#concept-badge");
      this.conceptTitle = this.must("#concept-title");
      this.conceptBody = this.must("#concept-body");
      this.conceptTakeaway = this.must("#concept-takeaway");
      this.glossaryModal = this.must("#glossary-modal");
      this.badgesModal = this.must("#badges-modal");
      this.badgesGrid = this.must("#badges-grid");
      this.badgeToast = this.must("#badge-toast");
      this.bindStaticEvents();
      this.renderGlossaryOnce();
    }
    must(selector) {
      const el = document.querySelector(selector);
      if (!el) throw new Error(`Missing required DOM element: ${selector}`);
      return el;
    }
    bindStaticEvents() {
      this.must("#start-lab-btn").addEventListener("click", () => this.cb.onStartLab());
      this.muteBtn.addEventListener("click", () => this.cb.onToggleMute());
      this.compareBtn.addEventListener("click", () => this.cb.onToggleCompare());
      this.nextStageBtn.addEventListener("click", () => {
        const current = this.lastRenderedStage ?? "extraction";
        const idx = STAGE_LIST.findIndex((s) => s.id === current);
        const next = STAGE_LIST[(idx + 1) % STAGE_LIST.length].id;
        this.cb.onSelectStage(next);
      });
      this.must("#help-tutorial-btn").addEventListener("click", () => this.cb.onRestartTutorial());
      this.must("#glossary-btn").addEventListener("click", () => this.glossaryModal.classList.remove("hidden"));
      this.must("#close-glossary-btn").addEventListener("click", () => this.glossaryModal.classList.add("hidden"));
      this.must("#badges-btn").addEventListener("click", () => this.badgesModal.classList.remove("hidden"));
      this.must("#close-badges-btn").addEventListener("click", () => this.badgesModal.classList.add("hidden"));
      this.tutorialPrevBtn.addEventListener("click", () => this.cb.onTutorialPrev());
      this.tutorialNextBtn.addEventListener("click", () => this.cb.onTutorialNext());
      this.must("#tutorial-skip-btn").addEventListener("click", () => this.cb.onTutorialSkip());
      this.must("#concept-ok-btn").addEventListener("click", () => this.cb.onDismissPopup());
      this.glossaryModal.addEventListener("click", (e) => {
        if (e.target === this.glossaryModal) this.glossaryModal.classList.add("hidden");
      });
      this.badgesModal.addEventListener("click", (e) => {
        if (e.target === this.badgesModal) this.badgesModal.classList.add("hidden");
      });
    }
    renderGlossaryOnce() {
      const list = this.must("#glossary-list");
      list.innerHTML = GLOSSARY_ENTRIES.map(
        (entry) => `
      <div class="glossary-item">
        <div class="glossary-term">
          <span>${entry.term}</span>
          <span class="glossary-cat">${entry.category}</span>
        </div>
        <p class="glossary-def">${entry.plainDefinition}</p>
        <p class="glossary-ex">Example: ${entry.realWorldExample}</p>
      </div>`
      ).join("");
    }
    setTitleVisible(visible) {
      this.titleOverlay.classList.toggle("hidden", !visible);
      document.querySelector(".app-shell")?.classList.toggle("title-mode", visible);
    }
    setMuted(muted) {
      this.muteBtn.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Audio";
      this.muteBtn.setAttribute("aria-pressed", String(muted));
    }
    showConceptPopup(popup) {
      if (!popup) {
        this.conceptModal.classList.add("hidden");
        return;
      }
      this.conceptBadge.textContent = popup.badgeText;
      this.conceptTitle.textContent = popup.title;
      this.conceptBody.textContent = popup.body;
      this.conceptTakeaway.textContent = popup.takeaway;
      this.conceptModal.classList.remove("hidden");
    }
    showToast(message) {
      this.badgeToast.textContent = message;
      this.badgeToast.classList.add("visible");
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.badgeToast.classList.remove("visible");
      }, 3400);
    }
    renderTutorial(stepIndex) {
      if (stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
        this.tutorialDock.classList.add("hidden");
        return;
      }
      const step = TUTORIAL_STEPS[stepIndex];
      this.tutorialStepLabel.textContent = `Lab Guide \xB7 Step ${stepIndex + 1} of ${TUTORIAL_STEPS.length}`;
      this.tutorialTitle.textContent = step.title;
      this.tutorialBody.textContent = step.body;
      this.tutorialHint.textContent = step.hint;
      this.tutorialPrevBtn.style.display = stepIndex === 0 ? "none" : "inline-flex";
      this.tutorialNextBtn.textContent = stepIndex === TUTORIAL_STEPS.length - 1 ? "Start Auditing!" : "Next \u2192";
      this.tutorialDock.classList.remove("hidden");
    }
    renderAll(auditId, activeStage, controls, result, progress) {
      const spec = PRODUCT_AUDITS[auditId];
      const totalScore = progress.bestScores.bags + progress.bestScores.bottles + progress.bestScores.cups;
      const rank = getEngineerRank(totalScore, progress.unlockedBadges.length);
      this.rankText.textContent = `${rank} \xB7 ${totalScore} pts`;
      this.badgesBtnCount.textContent = `${progress.unlockedBadges.length}/${BADGES.length}`;
      this.auditTabsEl.innerHTML = AUDIT_ORDER.map((id) => {
        const a = PRODUCT_AUDITS[id];
        const done = progress.completedAudits.includes(id);
        const isActive = id === auditId;
        return `<button class="audit-tab ${isActive ? "active" : ""}" data-audit="${id}">
        <span>${a.shortTitle}</span>
        ${done ? '<span class="check-dot">\u2605</span>' : ""}
      </button>`;
      }).join("");
      this.auditTabsEl.querySelectorAll("[data-audit]").forEach((btn) => {
        btn.addEventListener("click", () => this.cb.onSelectAudit(btn.dataset.audit));
      });
      this.questionRibbon.textContent = spec.question;
      this.depletionBanner.classList.toggle("visible", result.waterDepletionWarning);
      this.renderFootprintBars(auditId, controls, result);
      this.stageTabsEl.innerHTML = STAGE_LIST.map(
        (s) => `<button class="stage-tab ${s.id === activeStage ? "active" : ""}" data-stage="${s.id}">
        <span>${s.num}</span>
        <span>${s.label}</span>
      </button>`
      ).join("");
      this.stageTabsEl.querySelectorAll("[data-stage]").forEach((btn) => {
        btn.addEventListener("click", () => this.cb.onSelectStage(btn.dataset.stage));
      });
      const alt = spec.alternatives[controls.compareIndex];
      const otherAlt = spec.alternatives[controls.compareIndex === 0 ? 1 : 0];
      this.compareBtn.textContent = `Compare: vs ${alt.shortName} (Swap to ${otherAlt.shortName})`;
      const needsRebuild = this.lastRenderedStage !== activeStage || this.lastRenderedAudit !== auditId;
      this.lastRenderedStage = activeStage;
      this.lastRenderedAudit = auditId;
      if (needsRebuild) {
        this.buildStageInspector(auditId, activeStage, controls, result);
      } else {
        this.patchStageInspector(auditId, activeStage, controls, result);
      }
      this.badgesGrid.innerHTML = BADGES.map((b) => {
        const unlocked = progress.unlockedBadges.includes(b.id);
        return `<div class="badge-card ${unlocked ? "unlocked" : ""}">
        <div class="badge-head"><span>${b.icon}</span><span>${b.title}</span></div>
        <div class="badge-desc">${b.description}</div>
      </div>`;
      }).join("");
    }
    renderFootprintBars(auditId, controls, result) {
      const alt = PRODUCT_AUDITS[auditId].alternatives[controls.compareIndex];
      const co2G = Math.round(result.co2PerUseKg * 1e3);
      const altCo2G = Math.round(alt.co2PerUseKg * 1e3);
      const co2Max = Math.max(120, altCo2G * 2.2, co2G * 1.1);
      const co2Pct = Math.min(100, co2G / co2Max * 100);
      const altCo2Pct = Math.min(98, altCo2G / co2Max * 100);
      const waterVal = result.waterPerUseL;
      const waterMax = Math.max(12, alt.waterPerUseL * 2.4, waterVal * 1.1);
      const waterPct = Math.min(100, waterVal / waterMax * 100);
      const altWaterPct = Math.min(98, alt.waterPerUseL / waterMax * 100);
      const energyWh = Math.round(result.energyPerUseKwh * 1e3);
      const altEnergyWh = Math.round(alt.energyPerUseKwh * 1e3);
      const energyMax = Math.max(400, altEnergyWh * 2.2, energyWh * 1.1);
      const energyPct = Math.min(100, energyWh / energyMax * 100);
      const altEnergyPct = Math.min(98, altEnergyWh / energyMax * 100);
      const circPct = result.circularityPct;
      this.footprintStrip.innerHTML = `
      <div class="metric-box">
        <div class="metric-head"><span>Carbon / use</span><span class="metric-val">${co2G}g CO\u2082e</span></div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${co2Pct.toFixed(1)}%;background:${co2G <= altCo2G ? "#4EA178" : "#E0795E"}"></div>
          <div class="bar-marker" style="left:${altCo2Pct.toFixed(1)}%" title="${alt.shortName}: ${altCo2G}g"></div>
        </div>
        <div class="metric-sub">${alt.shortName}: ${altCo2G}g</div>
      </div>
      <div class="metric-box">
        <div class="metric-head"><span>Water / use</span><span class="metric-val">${waterVal.toFixed(1)} L</span></div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${waterPct.toFixed(1)}%;background:${result.waterDepletionWarning ? "#D95B52" : "#5B9FD4"}"></div>
          <div class="bar-marker" style="left:${altWaterPct.toFixed(1)}%" title="${alt.shortName}: ${alt.waterPerUseL}L"></div>
        </div>
        <div class="metric-sub">${alt.shortName}: ${alt.waterPerUseL.toFixed(1)} L</div>
      </div>
      <div class="metric-box">
        <div class="metric-head"><span>Energy / use</span><span class="metric-val">${energyWh} Wh</span></div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${energyPct.toFixed(1)}%;background:${energyWh <= altEnergyWh ? "#4EA178" : "#E2A83B"}"></div>
          <div class="bar-marker" style="left:${altEnergyPct.toFixed(1)}%" title="${alt.shortName}: ${altEnergyWh}Wh"></div>
        </div>
        <div class="metric-sub">${alt.shortName}: ${altEnergyWh} Wh</div>
      </div>
      <div class="metric-box">
        <div class="metric-head"><span>Circularity</span><span class="metric-val">${circPct}%</span></div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${circPct}%;background:${circPct >= 75 ? "#3FA89A" : "#8E73CC"}"></div>
          <div class="bar-marker" style="left:${alt.circularityPct}%" title="${alt.shortName}: ${alt.circularityPct}%"></div>
        </div>
        <div class="metric-sub">${alt.shortName}: ${alt.circularityPct}%</div>
      </div>
    `;
    }
    buildStageInspector(auditId, stage, controls, result) {
      const spec = PRODUCT_AUDITS[auditId];
      const hero = spec.hero;
      if (stage === "extraction") {
        this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">1. Raw Material Extraction</h2>
          <span class="stage-tag">Resource Sliders</span>
        </div>
        <p class="stage-desc">Adjust farming & mining inputs for your <strong>${hero.shortName}</strong>. Heavy virgin extraction drains fresh water!</p>

        <div class="control-group">
          <div class="control-label-row">
            <span>${hero.extractionLabel}</span>
            <span class="control-value-pill" id="val-recycled">${controls.recycledPct}%</span>
          </div>
          <input id="slider-recycled" class="lab-slider" type="range" min="0" max="100" step="5" value="${controls.recycledPct}">
          <div class="slider-scale-hints"><span>0% Virgin Raw</span><span>100% Recycled</span></div>
        </div>

        <div class="control-group">
          <div class="control-label-row">
            <span>${hero.waterLabel}</span>
            <span class="control-value-pill" id="val-water-eff">${controls.waterEfficiency}%</span>
          </div>
          <input id="slider-water-eff" class="lab-slider" type="range" min="0" max="100" step="5" value="${controls.waterEfficiency}">
          <div class="slider-scale-hints"><span>Flood / High-Water</span><span>Drip / Closed-Loop</span></div>
        </div>

        <div class="breakeven-box" id="extraction-status"></div>
      `;
        const recycledInput = this.must("#slider-recycled");
        const waterInput = this.must("#slider-water-eff");
        recycledInput.addEventListener("input", () => {
          this.cb.onUpdateControls({ recycledPct: Number(recycledInput.value) }, "slider");
        });
        waterInput.addEventListener("input", () => {
          this.cb.onUpdateControls({ waterEfficiency: Number(waterInput.value) }, "slider");
        });
      } else if (stage === "manufacturing") {
        this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">2. Factory Floor Energy</h2>
          <span class="stage-tag">Energy Dial</span>
        </div>
        <p class="stage-desc">Turn the <strong>${hero.manufacturingLabel}</strong> dial to switch power sources and cut embodied carbon in real time.</p>

        <div class="dial-container">
          <div class="dial-visual" id="energy-dial-svg" title="Tap dial to cycle power source"></div>
          <div class="dial-options">
            <button class="choice-btn" data-energy="coal">
              <span>\u{1F3ED} Coal / Fossil Grid<span class="choice-sub">Highest factory CO\u2082</span></span>
              <span class="choice-badge" style="background:#FCE0DC;color:#A83A31">100% CO\u2082</span>
            </button>
            <button class="choice-btn" data-energy="gas">
              <span>\u{1F525} Natural Gas Grid<span class="choice-sub">Medium embodied carbon</span></span>
              <span class="choice-badge" style="background:#FDF0D5;color:#8F5C14">56% CO\u2082</span>
            </button>
            <button class="choice-btn" data-energy="renewable">
              <span>\u2600\uFE0F Solar & Wind Grid<span class="choice-sub">Clean renewable factory</span></span>
              <span class="choice-badge" style="background:#D9F2E4;color:#256B49">14% CO\u2082</span>
            </button>
          </div>
        </div>

        <div class="breakeven-box" id="mfg-status"></div>
      `;
        const cycleEnergy = () => {
          const order = ["coal", "gas", "renewable"];
          const cur = this.inspectorBody.querySelector("[data-energy].active")?.dataset.energy;
          const next = order[(order.indexOf(cur ?? "coal") + 1) % order.length];
          this.cb.onUpdateControls({ energySource: next }, "dial");
        };
        this.must("#energy-dial-svg").addEventListener("click", cycleEnergy);
        this.inspectorBody.querySelectorAll("[data-energy]").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.cb.onUpdateControls({ energySource: btn.dataset.energy }, "dial");
          });
        });
      } else if (stage === "shipping") {
        this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">3. Shipping & Freight</h2>
          <span class="stage-tag">Logistics</span>
        </div>
        <p class="stage-desc">Compare global supply chains vs. regional rail and local electric delivery trucks.</p>

        <div class="dial-options">
          <button class="choice-btn" data-ship="global">
            <span>\u{1F6A2} Global Air & Sea Freight<span class="choice-sub">Long-distance overseas transport</span></span>
            <span class="choice-badge" style="background:#FCE0DC;color:#A83A31">High</span>
          </button>
          <button class="choice-btn" data-ship="rail">
            <span>\u{1F686} Regional Electric Rail<span class="choice-sub">Efficient bulk regional freight</span></span>
            <span class="choice-badge" style="background:#FDF0D5;color:#8F5C14">-64% CO\u2082</span>
          </button>
          <button class="choice-btn" data-ship="local_ev">
            <span>\u26A1 Local Electric Truck<span class="choice-sub">Short-haul renewable delivery</span></span>
            <span class="choice-badge" style="background:#D9F2E4;color:#256B49">-88% CO\u2082</span>
          </button>
        </div>

        <div class="breakeven-box" id="ship-status"></div>
      `;
        this.inspectorBody.querySelectorAll("[data-ship]").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.cb.onUpdateControls({ shippingMode: btn.dataset.ship }, "choice");
          });
        });
      } else if (stage === "use") {
        this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">4. Use & Reuse Counter</h2>
          <span class="stage-tag">Break-Even Lab</span>
        </div>
        <p class="stage-desc">Divide the upfront footprint across real-life reuses to find the exact <strong>Break-Even Point</strong>!</p>

        <div class="control-group">
          <div class="control-label-row">
            <span>${hero.usePhaseLabel}</span>
            <span class="control-value-pill" id="val-reuses">${controls.reuses} uses</span>
          </div>
          <input id="slider-reuses" class="lab-slider" type="range" min="1" max="${hero.maxReuses}" step="1" value="${controls.reuses}">
          <div class="slider-scale-hints"><span>1 use</span><span>75 uses</span><span>${hero.maxReuses} uses</span></div>
          <div class="stepper-row">
            <button class="step-btn" data-delta="-10">\u221210</button>
            <button class="step-btn" data-delta="-1">\u22121</button>
            <button class="step-btn" data-delta="1">+1</button>
            <button class="step-btn" data-delta="10">+10</button>
          </div>
        </div>

        <div class="breakeven-box" id="reuse-status"></div>
      `;
        const reuseInput = this.must("#slider-reuses");
        reuseInput.addEventListener("input", () => {
          this.cb.onUpdateControls({ reuses: Number(reuseInput.value) }, "slider");
        });
        this.inspectorBody.querySelectorAll("[data-delta]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const delta = Number(btn.dataset.delta);
            const cur = Number(reuseInput.value);
            const next = Math.max(1, Math.min(hero.maxReuses, cur + delta));
            reuseInput.value = String(next);
            this.cb.onUpdateControls({ reuses: next }, "choice");
          });
        });
      } else {
        this.inspectorBody.innerHTML = `
        <div class="stage-title-row">
          <h2 class="stage-heading">5. End-of-Life Pathway</h2>
          <span class="stage-tag">Cradle-to-Cradle</span>
        </div>
        <p class="stage-desc">Decide what happens when your <strong>${hero.shortName}</strong> wears out\u2014landfill waste or modular circularity?</p>

        <div class="dial-options">
          <button class="choice-btn" data-eol="landfill">
            <span>\u{1F5D1}\uFE0F Landfill (Cradle-to-Grave)<span class="choice-sub">0% reclaimed \xB7 methane waste</span></span>
            <span class="choice-badge" style="background:#FCE0DC;color:#A83A31">Linear</span>
          </button>
          <button class="choice-btn" data-eol="incineration">
            <span>\u{1F525} Incineration<span class="choice-sub">Small heat recovery \xB7 high smoke CO\u2082</span></span>
            <span class="choice-badge" style="background:#FDF0D5;color:#8F5C14">10% Recov</span>
          </button>
          <button class="choice-btn" data-eol="downcycling">
            <span>\u{1F504} Downcycling<span class="choice-sub">Shredded into lower-grade filler</span></span>
            <span class="choice-badge" style="background:#DFF0FB;color:#2C6D99">36% Recov</span>
          </button>
          <button class="choice-btn" data-eol="modular">
            <span>\u267B\uFE0F Cradle-to-Cradle Modular Repair<span class="choice-sub">Reclaims 72% embodied value!</span></span>
            <span class="choice-badge" style="background:#D9F2E4;color:#256B49">Circular!</span>
          </button>
        </div>

        <div class="breakeven-box" id="eol-status"></div>
      `;
        this.inspectorBody.querySelectorAll("[data-eol]").forEach((btn) => {
          btn.addEventListener("click", () => {
            this.cb.onUpdateControls({ eolMode: btn.dataset.eol }, "choice");
          });
        });
      }
      this.patchStageInspector(auditId, stage, controls, result);
    }
    patchStageInspector(auditId, stage, controls, result) {
      const spec = PRODUCT_AUDITS[auditId];
      if (stage === "extraction") {
        const rEl = document.querySelector("#slider-recycled");
        const wEl = document.querySelector("#slider-water-eff");
        if (rEl && Number(rEl.value) !== controls.recycledPct) rEl.value = String(controls.recycledPct);
        if (wEl && Number(wEl.value) !== controls.waterEfficiency) wEl.value = String(controls.waterEfficiency);
        const valR = document.querySelector("#val-recycled");
        const valW = document.querySelector("#val-water-eff");
        if (valR) valR.textContent = `${controls.recycledPct}%`;
        if (valW) valW.textContent = `${controls.waterEfficiency}%`;
        const status = document.querySelector("#extraction-status");
        if (status) {
          status.classList.toggle("won", !result.waterDepletionWarning && result.waterStressPct <= 30);
          status.innerHTML = result.waterDepletionWarning ? `<strong>\u26A0\uFE0F Water Depletion Risk (${result.waterStressPct}% stress):</strong> \u221215 pts penalty active! Increase recycled fiber or water efficiency.` : `<strong>Extraction Water Stress: ${result.waterStressPct}%</strong> \xB7 Extraction CO\u2082: ${(result.breakdown.extractionCo2 * 1e3).toFixed(0)}g upfront.`;
        }
      } else if (stage === "manufacturing") {
        this.inspectorBody.querySelectorAll("[data-energy]").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.energy === controls.energySource);
        });
        const dialEl = document.querySelector("#energy-dial-svg");
        if (dialEl) {
          const angle = controls.energySource === "coal" ? -55 : controls.energySource === "gas" ? 0 : 55;
          const color = controls.energySource === "coal" ? "#D95B52" : controls.energySource === "gas" ? "#E2A83B" : "#3FA89A";
          dialEl.innerHTML = `
          <svg viewBox="0 0 110 110" width="108" height="108">
            <circle cx="55" cy="55" r="46" fill="#FFFFFF" stroke="#D5E2DA" stroke-width="4"/>
            <path d="M 22 72 A 38 38 0 0 1 88 72" fill="none" stroke="#E8EFEA" stroke-width="9" stroke-linecap="round"/>
            <path d="M 22 72 A 38 38 0 0 1 55 17" fill="none" stroke="#F0A39A" stroke-width="9" stroke-linecap="round"/>
            <path d="M 55 17 A 38 38 0 0 1 88 72" fill="none" stroke="#78C9A2" stroke-width="9" stroke-linecap="round"/>
            <g transform="translate(55,55) rotate(${angle})">
              <line x1="0" y1="6" x2="0" y2="-30" stroke="${color}" stroke-width="5" stroke-linecap="round"/>
              <circle cx="0" cy="0" r="9" fill="${color}" stroke="#FFFFFF" stroke-width="3"/>
            </g>
            <text x="55" y="92" text-anchor="middle" font-size="10" font-weight="700" fill="#4A5D54">TAP DIAL</text>
          </svg>
        `;
        }
        const status = document.querySelector("#mfg-status");
        if (status) {
          status.classList.toggle("won", controls.energySource === "renewable");
          status.innerHTML = `<strong>Factory Embodied Carbon:</strong> ${(result.breakdown.manufacturingCo2 * 1e3).toFixed(0)}g CO\u2082e upfront (${controls.energySource === "renewable" ? "Clean Solar/Wind!" : "Try Solar & Wind to slash CO\u2082!"}).`;
        }
      } else if (stage === "shipping") {
        this.inspectorBody.querySelectorAll("[data-ship]").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.ship === controls.shippingMode);
        });
        const status = document.querySelector("#ship-status");
        if (status) {
          status.classList.toggle("won", controls.shippingMode === "local_ev");
          status.innerHTML = `<strong>Shipping Footprint:</strong> ${(result.breakdown.shippingCo2 * 1e3).toFixed(0)}g CO\u2082e upfront.`;
        }
      } else if (stage === "use") {
        const rEl = document.querySelector("#slider-reuses");
        if (rEl && Number(rEl.value) !== controls.reuses) rEl.value = String(controls.reuses);
        const valR = document.querySelector("#val-reuses");
        if (valR) valR.textContent = `${controls.reuses} uses`;
        const status = document.querySelector("#reuse-status");
        if (status) {
          const [alt0, alt1] = spec.alternatives;
          const [be0, be1] = result.breakEvenReuses;
          status.classList.toggle("won", result.beatsBoth);
          status.innerHTML = `
          <div><strong>Break-Even vs ${alt0.shortName}:</strong> ${be0} uses ${result.beatsAlt[0] ? "\u2713 Beaten!" : `(need +${Math.max(0, be0 - controls.reuses)})`}</div>
          <div><strong>Break-Even vs ${alt1.shortName}:</strong> ${be1} uses ${result.beatsAlt[1] ? "\u2713 Beaten!" : `(need +${Math.max(0, be1 - controls.reuses)})`}</div>
        `;
        }
      } else {
        this.inspectorBody.querySelectorAll("[data-eol]").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.eol === controls.eolMode);
        });
        const status = document.querySelector("#eol-status");
        if (status) {
          status.classList.toggle("won", controls.eolMode === "modular");
          const savedG = Math.round(Math.max(0, -result.breakdown.eolCo2Delta * 1e3));
          status.innerHTML = controls.eolMode === "modular" ? `<strong>Cradle-to-Cradle Active!</strong> Reclaimed ${savedG}g embodied CO\u2082e \xB7 Circularity: ${result.circularityPct}%` : `<strong>Linear / Partial Loop:</strong> Circularity is ${result.circularityPct}%. Switch to Modular Repair to close the loop!`;
        }
      }
    }
  };

  // src/main.ts
  var CircularDesignLabApp = class {
    screen = "title";
    activeAudit = "bags";
    activeStage = "extraction";
    tutorialStep = -1;
    paused = false;
    progress = createDefaultProgress();
    result;
    prevBeatsBoth = false;
    prevWaterWarning = false;
    sound = new LabSoundBank();
    canvasRenderer;
    ui;
    rafId = 0;
    lastFrameTs = 0;
    unbindAutoSave = null;
    constructor() {
      this.result = computeAudit(this.activeAudit, this.progress.controlsByAudit[this.activeAudit]);
      const canvas = document.querySelector("#lab-canvas");
      if (!canvas) throw new Error("Missing #lab-canvas element");
      this.canvasRenderer = new LabCanvasRenderer(
        canvas,
        (stage) => this.selectStage(stage),
        () => this.toggleCompare()
      );
      this.ui = new LabUI({
        onStartLab: () => this.startLab(),
        onSelectAudit: (id) => this.selectAudit(id),
        onSelectStage: (stage) => this.selectStage(stage),
        onUpdateControls: (patch, source) => this.updateControls(patch, source),
        onToggleCompare: () => this.toggleCompare(),
        onToggleMute: () => this.toggleMute(),
        onTutorialNext: () => this.advanceTutorial(1),
        onTutorialPrev: () => this.advanceTutorial(-1),
        onTutorialSkip: () => this.skipTutorial(),
        onRestartTutorial: () => this.restartTutorial(),
        onDismissPopup: () => {
          this.sound.playClick();
          this.ui.showConceptPopup(null);
        }
      });
      window.addEventListener("resize", () => this.canvasRenderer.resize());
      window.addEventListener("keydown", (e) => this.handleKeyDown(e));
      this.registerWindowHandle();
      void this.bootstrap();
    }
    async bootstrap() {
      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => void 0);
      }
      const [saved] = await Promise.all([loadLabProgress(), this.sound.init()]);
      this.progress = saved;
      this.recompute(false);
      this.ui.setMuted(this.sound.isMuted());
      this.ui.setTitleVisible(true);
      this.canvasRenderer.resize();
      this.syncAllViews();
      this.unbindAutoSave = bindLabAutoSave(() => this.progress);
      this.lastFrameTs = performance.now();
      const tick = (now) => {
        const dt = (now - this.lastFrameTs) / 1e3;
        this.lastFrameTs = now;
        if (!this.paused) {
          this.canvasRenderer.step(dt);
        }
        this.canvasRenderer.render();
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          const totalScore = self.progress.bestScores.bags + self.progress.bestScores.bottles + self.progress.bestScores.cups;
          return {
            screen: self.screen,
            score: totalScore,
            lives: 3,
            activeAudit: self.activeAudit,
            activeStage: self.activeStage,
            tutorialStep: self.tutorialStep,
            badgesCount: self.progress.unlockedBadges.length,
            beatsBoth: self.result.beatsBoth,
            waterWarning: self.result.waterDepletionWarning,
            player: { x: 0, y: 0 }
          };
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            self.canvasRenderer.step(1 / 60);
          }
          self.canvasRenderer.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        selectAudit(id) {
          self.selectAudit(id);
        },
        selectStage(stage) {
          self.selectStage(stage);
        },
        startLab() {
          self.startLab();
        },
        skipTutorial() {
          self.skipTutorial();
        }
      };
    }
    handleKeyDown(e) {
      if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.startLab();
        return;
      }
      if (this.screen !== "playing") return;
      const stageKeys = {
        "1": "extraction",
        "2": "manufacturing",
        "3": "shipping",
        "4": "use",
        "5": "eol"
      };
      if (stageKeys[e.key]) {
        this.selectStage(stageKeys[e.key]);
      } else if (e.key === "m" || e.key === "M") {
        this.toggleMute();
      }
    }
    startLab() {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.screen = "playing";
      this.ui.setTitleVisible(false);
      if (!this.progress.tutorialCompleted) {
        this.tutorialStep = 0;
        this.ui.renderTutorial(this.tutorialStep);
      }
      this.syncAllViews();
      window.requestAnimationFrame(() => this.canvasRenderer.resize());
    }
    selectAudit(id) {
      if (!AUDIT_ORDER.includes(id)) return;
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.activeAudit = id;
      this.recompute(false);
      this.syncAllViews();
    }
    selectStage(stage) {
      this.sound.unlockAndStartBgm();
      const order = ["extraction", "manufacturing", "shipping", "use", "eol"];
      this.sound.playStageSelect(order.indexOf(stage));
      this.activeStage = stage;
      this.syncAllViews();
    }
    toggleCompare() {
      const cur = this.progress.controlsByAudit[this.activeAudit];
      this.updateControls({ compareIndex: cur.compareIndex === 0 ? 1 : 0 }, "choice");
    }
    toggleMute() {
      const muted = this.sound.toggleMute();
      this.ui.setMuted(muted);
    }
    advanceTutorial(delta) {
      this.sound.playClick();
      const next = this.tutorialStep + delta;
      if (next >= TUTORIAL_STEPS.length) {
        this.skipTutorial();
        return;
      }
      this.tutorialStep = Math.max(0, next);
      if (this.tutorialStep === 2) this.activeStage = "extraction";
      if (this.tutorialStep === 3) this.activeStage = "use";
      this.ui.renderTutorial(this.tutorialStep);
      this.syncAllViews();
      window.requestAnimationFrame(() => this.canvasRenderer.resize());
    }
    skipTutorial() {
      this.sound.playClick();
      this.tutorialStep = -1;
      this.progress.tutorialCompleted = true;
      this.ui.renderTutorial(-1);
      void persistLabProgress(this.progress);
      window.requestAnimationFrame(() => this.canvasRenderer.resize());
    }
    restartTutorial() {
      this.sound.playClick();
      this.tutorialStep = 0;
      this.ui.renderTutorial(0);
      window.requestAnimationFrame(() => this.canvasRenderer.resize());
    }
    updateControls(patch, source) {
      this.sound.unlockAndStartBgm();
      const controls = this.progress.controlsByAudit[this.activeAudit];
      const prevEnergy = controls.energySource;
      const prevEol = controls.eolMode;
      Object.assign(controls, patch);
      if (source === "slider") {
        const norm = patch.recycledPct !== void 0 ? patch.recycledPct / 100 : patch.waterEfficiency !== void 0 ? patch.waterEfficiency / 100 : (controls.reuses - 1) / 150;
        this.sound.playSliderTick(norm);
      } else if (source === "dial") {
        const idx = controls.energySource === "coal" ? 0 : controls.energySource === "gas" ? 1 : 2;
        this.sound.playDialClick(idx);
      } else {
        this.sound.playClick();
      }
      this.recompute(true);
      if (this.tutorialStep < 0) {
        if (this.result.waterDepletionWarning && !this.prevWaterWarning) {
          this.sound.playWarning();
          this.maybeTriggerConcept("water_depletion");
        } else if (patch.energySource && patch.energySource !== prevEnergy && patch.energySource !== "coal") {
          this.maybeTriggerConcept("energy_dial");
        } else if (this.result.beatsBoth && !this.prevBeatsBoth) {
          this.sound.playBreakEven();
          this.canvasRenderer.burstConfetti("scale");
          this.maybeTriggerConcept("break_even");
        } else if (patch.eolMode === "modular" && prevEol !== "modular") {
          this.sound.playBreakEven();
          this.canvasRenderer.burstConfetti("wheel");
          this.maybeTriggerConcept("cradle_to_cradle");
        }
      } else if (this.result.beatsBoth && !this.prevBeatsBoth) {
        this.sound.playBreakEven();
        this.canvasRenderer.burstConfetti("scale");
      }
      this.syncAllViews();
    }
    maybeTriggerConcept(id) {
      if (this.progress.seenPopups.includes(id)) return;
      const popup = CONCEPT_POPUPS[id];
      if (!popup) return;
      this.progress.seenPopups.push(id);
      this.ui.showConceptPopup(popup);
      void persistLabProgress(this.progress);
    }
    recompute(checkMilestones) {
      this.prevBeatsBoth = this.result?.beatsBoth ?? false;
      this.prevWaterWarning = this.result?.waterDepletionWarning ?? false;
      const controls = this.progress.controlsByAudit[this.activeAudit];
      this.result = computeAudit(this.activeAudit, controls);
      let dirty = false;
      if (this.result.score > this.progress.bestScores[this.activeAudit]) {
        this.progress.bestScores[this.activeAudit] = this.result.score;
        dirty = true;
      }
      if ((this.result.grade === "A" || this.result.grade === "A+") && !this.progress.completedAudits.includes(this.activeAudit)) {
        this.progress.completedAudits.push(this.activeAudit);
        dirty = true;
      }
      if (checkMilestones) {
        const newlyUnlocked = [];
        const grant = (badgeId, cond) => {
          if (cond && !this.progress.unlockedBadges.includes(badgeId)) {
            this.progress.unlockedBadges.push(badgeId);
            newlyUnlocked.push(badgeId);
            dirty = true;
          }
        };
        grant("water_guardian", !this.result.waterDepletionWarning && this.result.waterStressPct <= 25);
        grant("clean_grid", controls.energySource === "renewable");
        grant("break_even", this.result.beatsBoth);
        grant("circular_master", controls.eolMode === "modular" && this.result.circularityPct >= 80);
        grant("carbon_zero", this.result.carbonZeroCertified);
        grant("full_lab", this.progress.completedAudits.length >= 3);
        if (newlyUnlocked.length > 0) {
          const first = BADGES.find((b) => b.id === newlyUnlocked[0]);
          if (first) {
            this.sound.playBadgeFanfare();
            this.canvasRenderer.burstConfetti("wheel");
            this.ui.showToast(`${first.icon} Badge Unlocked: ${first.title}!`);
          }
        }
      }
      if (dirty) {
        void persistLabProgress(this.progress);
      }
    }
    syncAllViews() {
      const controls = this.progress.controlsByAudit[this.activeAudit];
      this.canvasRenderer.setData(this.activeAudit, this.activeStage, controls, this.result);
      this.ui.renderAll(this.activeAudit, this.activeStage, controls, this.result, this.progress);
    }
    dispose() {
      window.cancelAnimationFrame(this.rafId);
      this.unbindAutoSave?.();
      this.canvasRenderer.dispose();
      this.sound.dispose();
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new CircularDesignLabApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9zb3VuZEJhbmsudHMiLCAiLi4vc3JjL2RhdGEvcHJvZHVjdHMudHMiLCAiLi4vc3JjL3JlbmRlci9sYWJDYW52YXMudHMiLCAiLi4vc3JjL3NpbS9sY2FFbmdpbmUudHMiLCAiLi4vc3JjL3N0YXRlL3BlcnNpc3RlbmNlLnRzIiwgIi4uL3NyYy9kYXRhL2dsb3NzYXJ5LnRzIiwgIi4uL3NyYy91aS9sYWJVaS50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgTGFiU291bmRCYW5rIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdFRpY2tUaW1lID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjU4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjaXJjdWxhcl9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9sYWJfYmdtLm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIGRpYWw6ICdhc3NldHMvYXVkaW8vc2Z4X2RpYWwud2F2JyxcbiAgICAgIHdhcm5pbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm5pbmcud2F2JyxcbiAgICAgIGZhbmZhcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZhbmZhcmUud2F2JyxcbiAgICB9KTtcbiAgICByZXMubG9hZGVkLmZvckVhY2goKGspID0+IHRoaXMubG9hZGVkS2V5cy5hZGQoaykpO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAodGhpcy5sb2FkZWRLZXlzLmhhcygnYmdtJykgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5sb2FkZWRLZXlzLmhhcygnYmdtJykgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNDAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcGxheVRvbmUoXG4gICAgZnJlcVN0YXJ0OiBudW1iZXIsXG4gICAgZnJlcUVuZDogbnVtYmVyLFxuICAgIGR1cmF0aW9uU2VjOiBudW1iZXIsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUgPSAnc2luZScsXG4gICAgZ2FpblBlYWsgPSAwLjE2LFxuICAgIGRlbGF5U2VjID0gMCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWUgKyBkZWxheVNlYztcbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gdHlwZTtcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXFTdGFydCwgbm93KTtcbiAgICBpZiAoZnJlcUVuZCAhPT0gZnJlcVN0YXJ0KSB7XG4gICAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoTWF0aC5tYXgoNDAsIGZyZXFFbmQpLCBub3cgKyBkdXJhdGlvblNlYyk7XG4gICAgfVxuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoZ2FpblBlYWssIG5vdyArIE1hdGgubWluKDAuMDE1LCBkdXJhdGlvblNlYyAqIDAuMjUpKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGR1cmF0aW9uU2VjKTtcblxuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIGR1cmF0aW9uU2VjICsgMC4wMik7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAodGhpcy5sb2FkZWRLZXlzLmhhcygnY2xpY2snKSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheVRvbmUoNTQwLCA2ODAsIDAuMDY1LCAndHJpYW5nbGUnLCAwLjE0KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2xpZGVyVGljayhub3JtYWxpemVkMDE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGlmIChub3cgLSB0aGlzLmxhc3RUaWNrVGltZSA8IDQ1KSByZXR1cm47XG4gICAgdGhpcy5sYXN0VGlja1RpbWUgPSBub3c7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBiYXNlID0gMzYwICsgbm9ybWFsaXplZDAxICogMzIwO1xuICAgIHRoaXMucGxheVRvbmUoYmFzZSwgYmFzZSAqIDEuMDQsIDAuMDM1LCAnc2luZScsIDAuMDgpO1xuICB9XG5cbiAgcGxheURpYWxDbGljayhzdGVwSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMubG9hZGVkS2V5cy5oYXMoJ2RpYWwnKSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaWFsJywgeyB2b2x1bWU6IDAuNjUsIHJhdGU6IDAuOSArIHN0ZXBJbmRleCAqIDAuMTUgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGZyZXFzID0gWzI5MCwgNDEwLCA1NjBdO1xuICAgICAgY29uc3QgZiA9IGZyZXFzW3N0ZXBJbmRleF0gPz8gNDIwO1xuICAgICAgdGhpcy5wbGF5VG9uZShmICogMC44NSwgZiwgMC4wOSwgJ3RyaWFuZ2xlJywgMC4xNik7XG4gICAgfVxuICB9XG5cbiAgcGxheVN0YWdlU2VsZWN0KHN0YWdlSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMubG9hZGVkS2V5cy5oYXMoJ2NsaWNrJykpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41LCByYXRlOiAwLjg4ICsgc3RhZ2VJbmRleCAqIDAuMDcgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IG5vdGVzID0gWzM5MiwgNDQwLCA0OTMuODgsIDUyMy4yNSwgNTg3LjMzXTtcbiAgICAgIGNvbnN0IGYgPSBub3Rlc1tzdGFnZUluZGV4ICUgbm90ZXMubGVuZ3RoXTtcbiAgICAgIHRoaXMucGxheVRvbmUoZiwgZiAqIDEuMDIsIDAuMTIsICdzaW5lJywgMC4xMyk7XG4gICAgfVxuICB9XG5cbiAgcGxheVdhcm5pbmcoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAodGhpcy5sb2FkZWRLZXlzLmhhcygnd2FybmluZycpKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dhcm5pbmcnLCB7IHZvbHVtZTogMC42IH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBsYXlUb25lKDM0MCwgMjQwLCAwLjE2LCAnc2F3dG9vdGgnLCAwLjExLCAwKTtcbiAgICB9XG4gIH1cblxuICBwbGF5QnJlYWtFdmVuKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKHRoaXMubG9hZGVkS2V5cy5oYXMoJ2ZhbmZhcmUnKSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdmYW5mYXJlJywgeyB2b2x1bWU6IDAuNjUsIHJhdGU6IDAuOTUgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGNob3JkID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgICBjaG9yZC5mb3JFYWNoKChmLCBpZHgpID0+IHRoaXMucGxheVRvbmUoZiwgZiAqIDEuMDEsIDAuMjYsICd0cmlhbmdsZScsIDAuMTQsIGlkeCAqIDAuMDY1KSk7XG4gICAgfVxuICB9XG5cbiAgcGxheUJhZGdlRmFuZmFyZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICh0aGlzLmxvYWRlZEtleXMuaGFzKCdmYW5mYXJlJykpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmFuZmFyZScsIHsgdm9sdW1lOiAwLjc4LCByYXRlOiAxLjA1IH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCAxMDQ2LjUsIDEzMTguNV07XG4gICAgICBub3Rlcy5mb3JFYWNoKChmLCBpZHgpID0+IHRoaXMucGxheVRvbmUoZiwgZiwgMC4yOCwgJ3NpbmUnLCAwLjE1LCBpZHggKiAwLjA3NSkpO1xuICAgIH1cbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEF1ZGl0Q29udHJvbHNTdGF0ZSwgQXVkaXRJZCwgQmFkZ2VEZWYsIENvbmNlcHRQb3B1cCwgUHJvZHVjdEF1ZGl0U3BlYyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBST0RVQ1RfQVVESVRTOiBSZWNvcmQ8QXVkaXRJZCwgUHJvZHVjdEF1ZGl0U3BlYz4gPSB7XG4gIGJhZ3M6IHtcbiAgICBpZDogJ2JhZ3MnLFxuICAgIHRpdGxlOiAnR3JvY2VyeSBCYWdzIEF1ZGl0JyxcbiAgICBzaG9ydFRpdGxlOiAnR3JvY2VyeSBCYWdzJyxcbiAgICBxdWVzdGlvbjogJ0hvdyBtYW55IHJldXNlcyBkb2VzIGEgQ290dG9uIFRvdGUgbmVlZCB0byBiZWF0IFBhcGVyIGFuZCBQbGFzdGljPycsXG4gICAgaGVybzoge1xuICAgICAgaWQ6ICdjb3R0b25fdG90ZScsXG4gICAgICBuYW1lOiAnUmV1c2FibGUgQ290dG9uIFRvdGUnLFxuICAgICAgc2hvcnROYW1lOiAnQ290dG9uIFRvdGUnLFxuICAgICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NvdHRvbl90b3RlLnBuZycsXG4gICAgICBleHRyYWN0aW9uTGFiZWw6ICdSZWN5Y2xlZCBDb3R0b24gRmliZXIgJScsXG4gICAgICB3YXRlckxhYmVsOiAnUmFpbi1GZWQgJiBEcmlwIElycmlnYXRpb24gJScsXG4gICAgICBtYW51ZmFjdHVyaW5nTGFiZWw6ICdUZXh0aWxlIE1pbGwgUG93ZXIgR3JpZCcsXG4gICAgICB1c2VQaGFzZUxhYmVsOiAnR3JvY2VyeSBUcmlwcyBSZXVzZWQnLFxuICAgICAgZW9sTGFiZWw6ICdFbmQtb2YtTGlmZSBCYWcgUGF0aHdheScsXG4gICAgICBiYXNlRXh0cmFjdGlvbjogeyBjbzJLZzogMC45Miwgd2F0ZXJMOiAyNDUwLCBlbmVyZ3lLd2g6IDIuMyB9LFxuICAgICAgYmFzZU1hbnVmYWN0dXJpbmc6IHsgY28yS2c6IDEuMDUsIHdhdGVyTDogMzIwLCBlbmVyZ3lLd2g6IDMuOSB9LFxuICAgICAgYmFzZVNoaXBwaW5nOiB7IGNvMktnOiAwLjM2LCB3YXRlckw6IDUsIGVuZXJneUt3aDogMC45NSB9LFxuICAgICAgdXNlUGhhc2VQZXJVc2U6IHsgY28yS2c6IDAuMDAzLCB3YXRlckw6IDAuNSwgZW5lcmd5S3doOiAwLjAxMiB9LFxuICAgICAgbWF4UmV1c2VzOiAxNTAsXG4gICAgICBkZWZhdWx0UmV1c2VzOiAxMixcbiAgICB9LFxuICAgIGFsdGVybmF0aXZlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3BhcGVyX2JhZycsXG4gICAgICAgIG5hbWU6ICdSZWN5Y2xlZCBQYXBlciBCYWcnLFxuICAgICAgICBzaG9ydE5hbWU6ICdQYXBlciBCYWcnLFxuICAgICAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcGFwZXJfYmFnLnBuZycsXG4gICAgICAgIHR5cGljYWxVc2VzOiAnMyB1c2VzJyxcbiAgICAgICAgY28yUGVyVXNlS2c6IDAuMDQyLFxuICAgICAgICB3YXRlclBlclVzZUw6IDIuNCxcbiAgICAgICAgZW5lcmd5UGVyVXNlS3doOiAwLjE2LFxuICAgICAgICBjaXJjdWxhcml0eVBjdDogNDgsXG4gICAgICAgIHRhZ2xpbmU6ICdNZWRpdW0gdXBmcm9udCBlbmVyZ3ksIHRlYXJzIGFmdGVyIH4zIHRyaXBzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3BsYXN0aWNfYmFnJyxcbiAgICAgICAgbmFtZTogJ1RoaW4gUGxhc3RpYyBCYWcnLFxuICAgICAgICBzaG9ydE5hbWU6ICdQbGFzdGljIEJhZycsXG4gICAgICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9wbGFzdGljX2JhZy5wbmcnLFxuICAgICAgICB0eXBpY2FsVXNlczogJzFcdTIwMTMyIHVzZXMnLFxuICAgICAgICBjbzJQZXJVc2VLZzogMC4wMzQsXG4gICAgICAgIHdhdGVyUGVyVXNlTDogMC42LFxuICAgICAgICBlbmVyZ3lQZXJVc2VLd2g6IDAuMTQsXG4gICAgICAgIGNpcmN1bGFyaXR5UGN0OiAxMixcbiAgICAgICAgdGFnbGluZTogJ1RpbnkgdXBmcm9udCBmb290cHJpbnQsIGJ1dCBzaW5nbGUtdXNlIHdhc3RlLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIGJvdHRsZXM6IHtcbiAgICBpZDogJ2JvdHRsZXMnLFxuICAgIHRpdGxlOiAnV2F0ZXIgQm90dGxlcyBBdWRpdCcsXG4gICAgc2hvcnRUaXRsZTogJ1dhdGVyIEJvdHRsZXMnLFxuICAgIHF1ZXN0aW9uOiAnQ2FuIGEgUmV1c2FibGUgU3RlZWwgQm90dGxlIHBheSBiYWNrIGl0cyBoZWF2eSBzbWVsdGluZyBmb290cHJpbnQ/JyxcbiAgICBoZXJvOiB7XG4gICAgICBpZDogJ3N0ZWVsX2JvdHRsZScsXG4gICAgICBuYW1lOiAnUmV1c2FibGUgU3RlZWwgQm90dGxlJyxcbiAgICAgIHNob3J0TmFtZTogJ1N0ZWVsIEJvdHRsZScsXG4gICAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvc3RlZWxfYm90dGxlLnBuZycsXG4gICAgICBleHRyYWN0aW9uTGFiZWw6ICdSZWN5Y2xlZCBTdGFpbmxlc3MgU2NyYXAgJScsXG4gICAgICB3YXRlckxhYmVsOiAnQ2xvc2VkLUxvb3AgQ29vbGluZyBXYXRlciAlJyxcbiAgICAgIG1hbnVmYWN0dXJpbmdMYWJlbDogJ1NtZWx0ZXIgJiBGb3JtaW5nIEdyaWQnLFxuICAgICAgdXNlUGhhc2VMYWJlbDogJ1JlZmlsbHMgUmV1c2VkJyxcbiAgICAgIGVvbExhYmVsOiAnRW5kLW9mLUxpZmUgQm90dGxlIFBhdGh3YXknLFxuICAgICAgYmFzZUV4dHJhY3Rpb246IHsgY28yS2c6IDIuNDUsIHdhdGVyTDogNjgwLCBlbmVyZ3lLd2g6IDcuMiB9LFxuICAgICAgYmFzZU1hbnVmYWN0dXJpbmc6IHsgY28yS2c6IDIuODUsIHdhdGVyTDogMjkwLCBlbmVyZ3lLd2g6IDkuNCB9LFxuICAgICAgYmFzZVNoaXBwaW5nOiB7IGNvMktnOiAwLjU4LCB3YXRlckw6IDgsIGVuZXJneUt3aDogMS41IH0sXG4gICAgICB1c2VQaGFzZVBlclVzZTogeyBjbzJLZzogMC4wMDIsIHdhdGVyTDogMC40LCBlbmVyZ3lLd2g6IDAuMDA4IH0sXG4gICAgICBtYXhSZXVzZXM6IDE1MCxcbiAgICAgIGRlZmF1bHRSZXVzZXM6IDE1LFxuICAgIH0sXG4gICAgYWx0ZXJuYXRpdmVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZ2xhc3NfYm90dGxlJyxcbiAgICAgICAgbmFtZTogJ1JldXNhYmxlIEdsYXNzIEJvdHRsZScsXG4gICAgICAgIHNob3J0TmFtZTogJ0dsYXNzIEJvdHRsZScsXG4gICAgICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9nbGFzc19ib3R0bGUucG5nJyxcbiAgICAgICAgdHlwaWNhbFVzZXM6ICc0MCB1c2VzJyxcbiAgICAgICAgY28yUGVyVXNlS2c6IDAuMDY4LFxuICAgICAgICB3YXRlclBlclVzZUw6IDUuNSxcbiAgICAgICAgZW5lcmd5UGVyVXNlS3doOiAwLjIxLFxuICAgICAgICBjaXJjdWxhcml0eVBjdDogNjIsXG4gICAgICAgIHRhZ2xpbmU6ICdSZWN5Y2xhYmxlLCBidXQgaGVhdmllciB0byBzaGlwIGFuZCBmcmFnaWxlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3BsYXN0aWNfYm90dGxlJyxcbiAgICAgICAgbmFtZTogJ1NpbmdsZS1Vc2UgUGxhc3RpYyBCb3R0bGUnLFxuICAgICAgICBzaG9ydE5hbWU6ICdQbGFzdGljIEJvdHRsZScsXG4gICAgICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9wbGFzdGljX2JvdHRsZS5wbmcnLFxuICAgICAgICB0eXBpY2FsVXNlczogJzEgdXNlJyxcbiAgICAgICAgY28yUGVyVXNlS2c6IDAuMDg1LFxuICAgICAgICB3YXRlclBlclVzZUw6IDMuOCxcbiAgICAgICAgZW5lcmd5UGVyVXNlS3doOiAwLjM0LFxuICAgICAgICBjaXJjdWxhcml0eVBjdDogMTgsXG4gICAgICAgIHRhZ2xpbmU6ICdDaGVhcCB0byBtb2xkLCBodWdlIGRhaWx5IHBsYXN0aWMgd2FzdGUgc3RyZWFtLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIGN1cHM6IHtcbiAgICBpZDogJ2N1cHMnLFxuICAgIHRpdGxlOiAnQ29mZmVlIEN1cHMgQXVkaXQnLFxuICAgIHNob3J0VGl0bGU6ICdDb2ZmZWUgQ3VwcycsXG4gICAgcXVlc3Rpb246ICdEb2VzIGEgQ2VyYW1pYyBNdWcgYmVhdCBDb21wb3N0YWJsZSBhbmQgRm9hbSBjdXBzIG9uY2UgZGlzaHdhc2hpbmcgY291bnRzPycsXG4gICAgaGVybzoge1xuICAgICAgaWQ6ICdjZXJhbWljX211ZycsXG4gICAgICBuYW1lOiAnUmV1c2FibGUgQ2VyYW1pYyBNdWcnLFxuICAgICAgc2hvcnROYW1lOiAnQ2VyYW1pYyBNdWcnLFxuICAgICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NlcmFtaWNfbXVnLnBuZycsXG4gICAgICBleHRyYWN0aW9uTGFiZWw6ICdSZWNsYWltZWQgQ2xheSAmIEdyb2cgJScsXG4gICAgICB3YXRlckxhYmVsOiAnTG93LVdhdGVyIFNsaXAgQ2FzdGluZyAlJyxcbiAgICAgIG1hbnVmYWN0dXJpbmdMYWJlbDogJ0NlcmFtaWMgS2lsbiBQb3dlciBHcmlkJyxcbiAgICAgIHVzZVBoYXNlTGFiZWw6ICdEcmlua3MgUmV1c2VkJyxcbiAgICAgIGVvbExhYmVsOiAnRW5kLW9mLUxpZmUgTXVnIFBhdGh3YXknLFxuICAgICAgYmFzZUV4dHJhY3Rpb246IHsgY28yS2c6IDAuNTIsIHdhdGVyTDogMjEwLCBlbmVyZ3lLd2g6IDEuNSB9LFxuICAgICAgYmFzZU1hbnVmYWN0dXJpbmc6IHsgY28yS2c6IDEuNDgsIHdhdGVyTDogMTQwLCBlbmVyZ3lLd2g6IDQuOCB9LFxuICAgICAgYmFzZVNoaXBwaW5nOiB7IGNvMktnOiAwLjQ0LCB3YXRlckw6IDYsIGVuZXJneUt3aDogMS4xIH0sXG4gICAgICB1c2VQaGFzZVBlclVzZTogeyBjbzJLZzogMC4wMDksIHdhdGVyTDogMC45LCBlbmVyZ3lLd2g6IDAuMDI1IH0sXG4gICAgICBtYXhSZXVzZXM6IDE1MCxcbiAgICAgIGRlZmF1bHRSZXVzZXM6IDE0LFxuICAgIH0sXG4gICAgYWx0ZXJuYXRpdmVzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29tcG9zdGFibGVfY3VwJyxcbiAgICAgICAgbmFtZTogJ0NvbXBvc3RhYmxlIFBsYW50IEN1cCcsXG4gICAgICAgIHNob3J0TmFtZTogJ0NvbXBvc3RhYmxlJyxcbiAgICAgICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2NvbXBvc3RhYmxlX2N1cC5wbmcnLFxuICAgICAgICB0eXBpY2FsVXNlczogJzEgdXNlJyxcbiAgICAgICAgY28yUGVyVXNlS2c6IDAuMDUyLFxuICAgICAgICB3YXRlclBlclVzZUw6IDIuOCxcbiAgICAgICAgZW5lcmd5UGVyVXNlS3doOiAwLjE4LFxuICAgICAgICBjaXJjdWxhcml0eVBjdDogNDQsXG4gICAgICAgIHRhZ2xpbmU6ICdQbGFudC1iYXNlZCwgYnV0IG5lZWRzIGluZHVzdHJpYWwgY29tcG9zdGluZy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmb2FtX2N1cCcsXG4gICAgICAgIG5hbWU6ICdQb2x5c3R5cmVuZSBGb2FtIEN1cCcsXG4gICAgICAgIHNob3J0TmFtZTogJ0ZvYW0gQ3VwJyxcbiAgICAgICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2ZvYW1fY3VwLnBuZycsXG4gICAgICAgIHR5cGljYWxVc2VzOiAnMSB1c2UnLFxuICAgICAgICBjbzJQZXJVc2VLZzogMC4wNDYsXG4gICAgICAgIHdhdGVyUGVyVXNlTDogMS41LFxuICAgICAgICBlbmVyZ3lQZXJVc2VLd2g6IDAuMTksXG4gICAgICAgIGNpcmN1bGFyaXR5UGN0OiA2LFxuICAgICAgICB0YWdsaW5lOiAnRmVhdGhlci1saWdodCwgeWV0IGxhc3RzIGNlbnR1cmllcyBpbiBsYW5kZmlsbHMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBBVURJVF9PUkRFUjogQXVkaXRJZFtdID0gWydiYWdzJywgJ2JvdHRsZXMnLCAnY3VwcyddO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlRGVmYXVsdENvbnRyb2xzKGF1ZGl0SWQ6IEF1ZGl0SWQpOiBBdWRpdENvbnRyb2xzU3RhdGUge1xuICBjb25zdCBzcGVjID0gUFJPRFVDVF9BVURJVFNbYXVkaXRJZF07XG4gIHJldHVybiB7XG4gICAgcmVjeWNsZWRQY3Q6IDE1LFxuICAgIHdhdGVyRWZmaWNpZW5jeTogMjAsXG4gICAgZW5lcmd5U291cmNlOiAnY29hbCcsXG4gICAgc2hpcHBpbmdNb2RlOiAnZ2xvYmFsJyxcbiAgICByZXVzZXM6IHNwZWMuaGVyby5kZWZhdWx0UmV1c2VzLFxuICAgIGVvbE1vZGU6ICdsYW5kZmlsbCcsXG4gICAgY29tcGFyZUluZGV4OiAxLCAvLyBDb21wYXJlIGFnYWluc3QgdGhpbiBwbGFzdGljIC8gc2luZ2xlLXVzZSBmaXJzdCBmb3IgdGhlIGNsYXNzaWMgYWhhISBtb21lbnRcbiAgfTtcbn1cblxuZXhwb3J0IGNvbnN0IEJBREdFUzogQmFkZ2VEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnd2F0ZXJfZ3VhcmRpYW4nLFxuICAgIHRpdGxlOiAnV2F0ZXIgR3VhcmRpYW4nLFxuICAgIHNob3J0VGl0bGU6ICdXYXRlciBTYXZlcicsXG4gICAgZGVzY3JpcHRpb246ICdFbGltaW5hdGUgd2F0ZXIgZGVwbGV0aW9uIHdhcm5pbmdzIGFuZCBjdXQgZXh0cmFjdGlvbiB3YXRlciBiZWxvdyAyNSUgc3RyZXNzLicsXG4gICAgaWNvbjogJ1x1RDgzRFx1RENBNycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NsZWFuX2dyaWQnLFxuICAgIHRpdGxlOiAnQ2xlYW4gR3JpZCBQaW9uZWVyJyxcbiAgICBzaG9ydFRpdGxlOiAnQ2xlYW4gR3JpZCcsXG4gICAgZGVzY3JpcHRpb246ICdTd2l0Y2ggdGhlIGZhY3RvcnkgZmxvb3IgZW5lcmd5IGRpYWwgdG8gU29sYXIgJiBXaW5kIFJlbmV3YWJsZXMuJyxcbiAgICBpY29uOiAnXHUyNjAwXHVGRTBGJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYnJlYWtfZXZlbicsXG4gICAgdGl0bGU6ICdCcmVhay1FdmVuIENoYW1waW9uJyxcbiAgICBzaG9ydFRpdGxlOiAnQnJlYWstRXZlbicsXG4gICAgZGVzY3JpcHRpb246ICdUaXAgdGhlIEJhbGFuY2UgU2NhbGUgdG8gYmVhdCBib3RoIHNpbmdsZS11c2UgYWx0ZXJuYXRpdmVzIHBlciB1c2UhJyxcbiAgICBpY29uOiAnXHUyNjk2XHVGRTBGJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2lyY3VsYXJfbWFzdGVyJyxcbiAgICB0aXRsZTogJ0NyYWRsZS10by1DcmFkbGUgTWFzdGVyJyxcbiAgICBzaG9ydFRpdGxlOiAnQ2lyY3VsYXInLFxuICAgIGRlc2NyaXB0aW9uOiAnQWN0aXZhdGUgTW9kdWxhciBSZWN5Y2xpbmcgJiBSZXBhaXIgdG8gYWNoaWV2ZSA4MCUrIGNpcmN1bGFyaXR5LicsXG4gICAgaWNvbjogJ1x1MjY3Qlx1RkUwRicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhcmJvbl96ZXJvJyxcbiAgICB0aXRsZTogJ0NhcmJvbi1aZXJvIElubm92YXRvcicsXG4gICAgc2hvcnRUaXRsZTogJ0NhcmJvbi1aZXJvJyxcbiAgICBkZXNjcmlwdGlvbjogJ0Vhcm4gYW4gQSsgQ2FyYm9uLVplcm8gQ2VydGlmaWNhdGlvbiBvbiBhbnkgcHJvZHVjdCBhdWRpdC4nLFxuICAgIGljb246ICdcdUQ4M0NcdURGM0YnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmdWxsX2xhYicsXG4gICAgdGl0bGU6ICdDaGllZiBMQ0EgRW5naW5lZXInLFxuICAgIHNob3J0VGl0bGU6ICdGdWxsIExhYicsXG4gICAgZGVzY3JpcHRpb246ICdFYXJuIEEgb3IgQSsgc2NvcmVzIGFjcm9zcyBhbGwgdGhyZWUgZXZlcnlkYXkgcHJvZHVjdCBhdWRpdHMuJyxcbiAgICBpY29uOiAnXHVEODNDXHVERkM2JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUX1BPUFVQUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdFBvcHVwPiA9IHtcbiAgd2F0ZXJfZGVwbGV0aW9uOiB7XG4gICAgaWQ6ICd3YXRlcl9kZXBsZXRpb24nLFxuICAgIHRpdGxlOiAnV2F0ZXIgRGVwbGV0aW9uIFdhcm5pbmchJyxcbiAgICBiYWRnZVRleHQ6ICdFeHRyYWN0aW9uIEFsZXJ0JyxcbiAgICBib2R5OiAnVXNpbmcgbW9zdGx5IHZpcmdpbiByYXcgbWF0ZXJpYWxzIHdpdGggaGVhdnkgd2F0ZXIgZXh0cmFjdGlvbiBkcmFpbnMgbG9jYWwgcml2ZXJzIGFuZCBhcXVpZmVyc1x1MjAxNGdpdmluZyB5b3VyIGF1ZGl0IGEgLTE1IHNjb3JlIHBlbmFsdHkuJyxcbiAgICB0YWtlYXdheTogJ1NsaWRlIFJlY3ljbGVkIE1hdGVyaWFsICUgYW5kIFdhdGVyLVNhdmluZyBFZmZpY2llbmN5IGhpZ2hlciB0byBwcm90ZWN0IGVjb3N5c3RlbXMgYW5kIHJlc3RvcmUgeW91ciBzY29yZSEnLFxuICB9LFxuICBlbmVyZ3lfZGlhbDoge1xuICAgIGlkOiAnZW5lcmd5X2RpYWwnLFxuICAgIHRpdGxlOiAnRW1ib2RpZWQgQ2FyYm9uICYgQ2xlYW4gR3JpZHMnLFxuICAgIGJhZGdlVGV4dDogJ0ZhY3RvcnkgRmxvb3InLFxuICAgIGJvZHk6ICdFdmVyeSBwcm9kdWN0IGNhcnJpZXMgXCJlbWJvZGllZCBjYXJib25cIlx1MjAxNHRoZSBncmVlbmhvdXNlIGdhc2VzIHJlbGVhc2VkIHdoaWxlIG1pbmluZywgc3Bpbm5pbmcsIHNtZWx0aW5nLCBvciBmaXJpbmcgaXQgaW4gYSBmYWN0b3J5LicsXG4gICAgdGFrZWF3YXk6ICdUdXJuaW5nIHRoZSBGYWN0b3J5IEVuZXJneSBEaWFsIGZyb20gQ29hbCB0byBTb2xhciAmIFdpbmQgc2xhc2hlcyBlbWJvZGllZCBjYXJib24gYmVmb3JlIHRoZSBwcm9kdWN0IGV2ZW4gbGVhdmVzIHRoZSBkb29yIScsXG4gIH0sXG4gIGJyZWFrX2V2ZW46IHtcbiAgICBpZDogJ2JyZWFrX2V2ZW4nLFxuICAgIHRpdGxlOiAnQnJlYWstRXZlbiBQb2ludCBSZWFjaGVkIScsXG4gICAgYmFkZ2VUZXh0OiAnQWhhISBNb21lbnQnLFxuICAgIGJvZHk6ICdSZXVzYWJsZSBpdGVtcyBjb3N0IG1vcmUgd2F0ZXIgYW5kIGVuZXJneSB1cGZyb250LCBzbyB0aGV5IHN0YXJ0IGhlYXZpZXIgb24gdGhlIEJhbGFuY2UgU2NhbGUuIEVhY2ggcmV1c2UgZGl2aWRlcyB0aGF0IHVwZnJvbnQgZm9vdHByaW50IGludG8gYSBzbWFsbGVyIHNsaWNlLicsXG4gICAgdGFrZWF3YXk6ICdZb3UganVzdCBjcm9zc2VkIHRoZSBCcmVhay1FdmVuIFBvaW50ISBGcm9tIGhlcmUgb24sIGV2ZXJ5IGV4dHJhIHJldXNlIG1ha2VzIHlvdXIgY2lyY3VsYXIgcHJvZHVjdCBncmVlbmVyIHRoYW4gZGlzcG9zYWJsZXMuJyxcbiAgfSxcbiAgY3JhZGxlX3RvX2NyYWRsZToge1xuICAgIGlkOiAnY3JhZGxlX3RvX2NyYWRsZScsXG4gICAgdGl0bGU6ICdDcmFkbGUtdG8tQ3JhZGxlIFVubG9ja2VkIScsXG4gICAgYmFkZ2VUZXh0OiAnQ2lyY3VsYXIgRGVzaWduJyxcbiAgICBib2R5OiAnVHJhZGl0aW9uYWwgXCJDcmFkbGUtdG8tR3JhdmVcIiBwcm9kdWN0cyBlbmQgdXAgaW4gbGFuZGZpbGxzLiBcIkNyYWRsZS10by1DcmFkbGVcIiBwcm9kdWN0cyBhcmUgYnVpbHQgd2l0aCBtb2R1bGFyLCByZXBhaXJhYmxlIHBhcnRzIHRoYXQgZmVlZCByaWdodCBiYWNrIGludG8gbmV3IHByb2R1Y3RzLicsXG4gICAgdGFrZWF3YXk6ICdSZWNsYWltaW5nIGVtYm9kaWVkIG1hdGVyaWFscyBjdXRzIHdhc3RlIGFuZCBkcmFtYXRpY2FsbHkgbG93ZXJzIHRoZSBCcmVhay1FdmVuIFJldXNlIG51bWJlciEnLFxuICB9LFxufTtcblxuZXhwb3J0IGludGVyZmFjZSBUdXRvcmlhbFN0ZXAge1xuICB0aXRsZTogc3RyaW5nO1xuICBib2R5OiBzdHJpbmc7XG4gIGhpbnQ6IHN0cmluZztcbiAgaGlnaGxpZ2h0Wm9uZTogJ3doZWVsJyB8ICdzY2FsZScgfCAnY29udHJvbHMnIHwgJ3JldXNlJztcbn1cblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIHRpdGxlOiAnV2VsY29tZSB0byBDaXJjdWxhciBEZXNpZ24gTGFiIScsXG4gICAgYm9keTogJ1lvdSBhcmUgYSBzdXN0YWluYWJpbGl0eSBlbmdpbmVlciBhdWRpdGluZyBldmVyeWRheSBwcm9kdWN0cy4gRmlyc3QgY2hhbGxlbmdlOiBJcyBhIFJldXNhYmxlIENvdHRvbiBUb3RlIGFsd2F5cyBncmVlbmVyIHRoYW4gYSBQYXBlciBvciBUaGluIFBsYXN0aWMgYmFnPycsXG4gICAgaGludDogJ1N1cnByaXNlOiBSaWdodCBub3csIHRoZSBDb3R0b24gVG90ZSBpcyBIRUFWSUVSIG9uIHRoZSBCYWxhbmNlIFNjYWxlIGJlY2F1c2UgZ3Jvd2luZyBhbmQgd2VhdmluZyB2aXJnaW4gY290dG9uIHVzZXMgaHVnZSB3YXRlciBhbmQgZW5lcmd5IScsXG4gICAgaGlnaGxpZ2h0Wm9uZTogJ3NjYWxlJyxcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnRXhwbG9yZSB0aGUgNS1TdGFnZSBMaWZlY3ljbGUgV2hlZWwnLFxuICAgIGJvZHk6ICdDbGljayBhbnkgd2VkZ2Ugb24gdGhlIExpZmVjeWNsZSBXaGVlbCAoMS4gRXh0cmFjdGlvbiwgMi4gTWFudWZhY3R1cmluZywgMy4gU2hpcHBpbmcsIDQuIFVzZSAmIFJldXNlLCA1LiBFbmQtb2YtTGlmZSkgdG8gaW5zcGVjdCBhbmQgcmVkZXNpZ24gaG93IHRoZSBwcm9kdWN0IGlzIG1hZGUuJyxcbiAgICBoaW50OiAnQmlnZ2VyIHdlZGdlcyBtZWFuIGJpZ2dlciBjYXJib24gZm9vdHByaW50c1x1MjAxNHNocmluayB0aGVtIHRvIGRlc2lnbiBhIGNpcmN1bGFyIHdpbm5lciEnLFxuICAgIGhpZ2hsaWdodFpvbmU6ICd3aGVlbCcsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ1JlZGVzaWduIE1hdGVyaWFscyAmIENsZWFuIEVuZXJneScsXG4gICAgYm9keTogJ1VzZSB0aGUgUmVzb3VyY2UgU2xpZGVycyB0byBhZGQgcmVjeWNsZWQgZmliZXJzIGFuZCBzYXZlIHdhdGVyIChhdm9pZGluZyBXYXRlciBEZXBsZXRpb24gcGVuYWx0aWVzISksIHRoZW4gdHVybiB0aGUgRmFjdG9yeSBFbmVyZ3kgRGlhbCB0byBTb2xhciAmIFdpbmQuJyxcbiAgICBoaW50OiAnV2F0Y2ggdGhlIGxpdmUgQ2FyYm9uLCBXYXRlciwgRW5lcmd5LCBhbmQgQ2lyY3VsYXJpdHkgYmFycyByZXNwb25kIGluc3RhbnRseS4nLFxuICAgIGhpZ2hsaWdodFpvbmU6ICdjb250cm9scycsXG4gIH0sXG4gIHtcbiAgICB0aXRsZTogJ0JlYXQgdGhlIEJyZWFrLUV2ZW4gUG9pbnQhJyxcbiAgICBib2R5OiAnSW4gU3RhZ2UgNCAoVXNlICYgUmV1c2UpLCBzbGlkZSB0aGUgUmV1c2UgQ291bnRlciBwYXN0IHRoZSBCcmVhay1FdmVuIG1hcmtlciBzbyB0aGUgQ290dG9uIFRvdGUgdGlwcyB0aGUgQmFsYW5jZSBTY2FsZSBhbmQgYmVhdHMgYm90aCBQYXBlciBhbmQgUGxhc3RpYyEnLFxuICAgIGhpbnQ6ICdBY3RpdmF0ZSBDcmFkbGUtdG8tQ3JhZGxlIE1vZHVsYXIgUmVjeWNsaW5nIGluIFN0YWdlIDUgdG8gZWFybiBDYXJib24tWmVybyBCYWRnZXMuJyxcbiAgICBoaWdobGlnaHRab25lOiAncmV1c2UnLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBQUk9EVUNUX0FVRElUUyB9IGZyb20gJy4uL2RhdGEvcHJvZHVjdHMnO1xuaW1wb3J0IHR5cGUgeyBBdWRpdENvbnRyb2xzU3RhdGUsIEF1ZGl0SWQsIEF1ZGl0UmVzdWx0LCBTdGFnZUlkIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBTVEFHRV9PUkRFUjogU3RhZ2VJZFtdID0gWydleHRyYWN0aW9uJywgJ21hbnVmYWN0dXJpbmcnLCAnc2hpcHBpbmcnLCAndXNlJywgJ2VvbCddO1xuXG5jb25zdCBTVEFHRV9NRVRBOiBSZWNvcmQ8XG4gIFN0YWdlSWQsXG4gIHsgbnVtOiBzdHJpbmc7IGxhYmVsOiBzdHJpbmc7IGNvbG9yOiBzdHJpbmc7IGFjdGl2ZUNvbG9yOiBzdHJpbmc7IGRhcmtDb2xvcjogc3RyaW5nIH1cbj4gPSB7XG4gIGV4dHJhY3Rpb246IHtcbiAgICBudW06ICcxJyxcbiAgICBsYWJlbDogJ0V4dHJhY3QnLFxuICAgIGNvbG9yOiAnI0NCRTRENScsXG4gICAgYWN0aXZlQ29sb3I6ICcjNkJCODhGJyxcbiAgICBkYXJrQ29sb3I6ICcjMkQ2QjRCJyxcbiAgfSxcbiAgbWFudWZhY3R1cmluZzoge1xuICAgIG51bTogJzInLFxuICAgIGxhYmVsOiAnRmFjdG9yeScsXG4gICAgY29sb3I6ICcjRkJFNUM4JyxcbiAgICBhY3RpdmVDb2xvcjogJyNFNTlGNEUnLFxuICAgIGRhcmtDb2xvcjogJyM4QjU0MTYnLFxuICB9LFxuICBzaGlwcGluZzoge1xuICAgIG51bTogJzMnLFxuICAgIGxhYmVsOiAnU2hpcCcsXG4gICAgY29sb3I6ICcjQ0ZFNkY3JyxcbiAgICBhY3RpdmVDb2xvcjogJyM1QjlGRDQnLFxuICAgIGRhcmtDb2xvcjogJyMyNDVCODcnLFxuICB9LFxuICB1c2U6IHtcbiAgICBudW06ICc0JyxcbiAgICBsYWJlbDogJ1JldXNlJyxcbiAgICBjb2xvcjogJyNFM0Q4RjUnLFxuICAgIGFjdGl2ZUNvbG9yOiAnIzhFNzNDQycsXG4gICAgZGFya0NvbG9yOiAnIzRFMzc4NScsXG4gIH0sXG4gIGVvbDoge1xuICAgIG51bTogJzUnLFxuICAgIGxhYmVsOiAnQ3ljbGUnLFxuICAgIGNvbG9yOiAnI0NCRUNFNicsXG4gICAgYWN0aXZlQ29sb3I6ICcjM0ZBODlBJyxcbiAgICBkYXJrQ29sb3I6ICcjMUU2MzVBJyxcbiAgfSxcbn07XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICByb3Q6IG51bWJlcjtcbiAgdnJvdDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgV2hlZWxHZW9tIHtcbiAgY3g6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbiAgaW5uZXJSOiBudW1iZXI7XG4gIGJhc2VPdXRlclI6IG51bWJlcjtcbiAgbWF4RXh0cmFSOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTY2FsZUdlb20ge1xuICBjeDogbnVtYmVyO1xuICBiYXNlWTogbnVtYmVyO1xuICBiZWFtWTogbnVtYmVyO1xuICBoYWxmQmVhbTogbnVtYmVyO1xuICByaWdodFBhblg6IG51bWJlcjtcbiAgcmlnaHRQYW5ZOiBudW1iZXI7XG4gIHBhblI6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYkNhbnZhc1JlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHNwcml0ZXMgPSBuZXcgTWFwPHN0cmluZywgSFRNTEltYWdlRWxlbWVudD4oKTtcbiAgcHJpdmF0ZSBiYWNrZHJvcDogSFRNTEltYWdlRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgd2lkdGggPSA2NDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNDIwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgcHJpdmF0ZSBhdWRpdElkOiBBdWRpdElkID0gJ2JhZ3MnO1xuICBwcml2YXRlIGFjdGl2ZVN0YWdlOiBTdGFnZUlkID0gJ2V4dHJhY3Rpb24nO1xuICBwcml2YXRlIGhvdmVyZWRTdGFnZTogU3RhZ2VJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNvbnRyb2xzITogQXVkaXRDb250cm9sc1N0YXRlO1xuICBwcml2YXRlIHJlc3VsdCE6IEF1ZGl0UmVzdWx0O1xuXG4gIC8vIEFuaW1hdGVkIHN0YXRlXG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgYmVhbUFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBiZWFtVmVsID0gMDtcbiAgcHJpdmF0ZSBhbmltYXRlZFNoYXJlczogUmVjb3JkPFN0YWdlSWQsIG51bWJlcj4gPSB7XG4gICAgZXh0cmFjdGlvbjogMC4yNSxcbiAgICBtYW51ZmFjdHVyaW5nOiAwLjMsXG4gICAgc2hpcHBpbmc6IDAuMTUsXG4gICAgdXNlOiAwLjE1LFxuICAgIGVvbDogMC4xNSxcbiAgfTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcblxuICBwcml2YXRlIHdoZWVsR2VvbTogV2hlZWxHZW9tID0geyBjeDogMTgwLCBjeTogMjAwLCBpbm5lclI6IDQ4LCBiYXNlT3V0ZXJSOiAxMDAsIG1heEV4dHJhUjogMjYgfTtcbiAgcHJpdmF0ZSBzY2FsZUdlb206IFNjYWxlR2VvbSA9IHtcbiAgICBjeDogNDgwLFxuICAgIGJhc2VZOiAzMjAsXG4gICAgYmVhbVk6IDE4NSxcbiAgICBoYWxmQmVhbTogMTA1LFxuICAgIHJpZ2h0UGFuWDogNTg1LFxuICAgIHJpZ2h0UGFuWTogMjMwLFxuICAgIHBhblI6IDQ4LFxuICB9O1xuXG4gIHByaXZhdGUgb25TdGFnZUNsaWNrOiAoc3RhZ2U6IFN0YWdlSWQpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25Db21wYXJlVG9nZ2xlOiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kUG9pbnRlckRvd246IChlOiBQb2ludGVyRXZlbnQpID0+IHZvaWQ7XG4gIHByaXZhdGUgYm91bmRQb2ludGVyTW92ZTogKGU6IFBvaW50ZXJFdmVudCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZFBvaW50ZXJMZWF2ZTogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihcbiAgICBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LFxuICAgIG9uU3RhZ2VDbGljazogKHN0YWdlOiBTdGFnZUlkKSA9PiB2b2lkLFxuICAgIG9uQ29tcGFyZVRvZ2dsZTogKCkgPT4gdm9pZCxcbiAgKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLm9uU3RhZ2VDbGljayA9IG9uU3RhZ2VDbGljaztcbiAgICB0aGlzLm9uQ29tcGFyZVRvZ2dsZSA9IG9uQ29tcGFyZVRvZ2dsZTtcblxuICAgIHRoaXMuYm91bmRQb2ludGVyRG93biA9IChlKSA9PiB0aGlzLmhhbmRsZVBvaW50ZXJEb3duKGUpO1xuICAgIHRoaXMuYm91bmRQb2ludGVyTW92ZSA9IChlKSA9PiB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKGUpO1xuICAgIHRoaXMuYm91bmRQb2ludGVyTGVhdmUgPSAoKSA9PiB7XG4gICAgICB0aGlzLmhvdmVyZWRTdGFnZSA9IG51bGw7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZGVmYXVsdCc7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5ib3VuZFBvaW50ZXJEb3duKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMuYm91bmRQb2ludGVyTW92ZSk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgdGhpcy5ib3VuZFBvaW50ZXJMZWF2ZSk7XG5cbiAgICB0aGlzLnByZWxvYWRJbWFnZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcHJlbG9hZEltYWdlcygpOiB2b2lkIHtcbiAgICBjb25zdCBiZyA9IG5ldyBJbWFnZSgpO1xuICAgIGJnLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2JhY2tkcm9wLnBuZyc7XG4gICAgYmcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5iYWNrZHJvcCA9IGJnO1xuICAgIH07XG5cbiAgICBjb25zdCBwYXRocyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICAgIGZvciAoY29uc3QgYXVkaXQgb2YgT2JqZWN0LnZhbHVlcyhQUk9EVUNUX0FVRElUUykpIHtcbiAgICAgIHBhdGhzLmFkZChhdWRpdC5oZXJvLnNwcml0ZVBhdGgpO1xuICAgICAgYXVkaXQuYWx0ZXJuYXRpdmVzLmZvckVhY2goKGEpID0+IHBhdGhzLmFkZChhLnNwcml0ZVBhdGgpKTtcbiAgICB9XG4gICAgcGF0aHMuZm9yRWFjaCgocGF0aCkgPT4ge1xuICAgICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgICBpbWcuc3JjID0gcGF0aDtcbiAgICAgIHRoaXMuc3ByaXRlcy5zZXQocGF0aCwgaW1nKTtcbiAgICB9KTtcbiAgfVxuXG4gIHNldERhdGEoYXVkaXRJZDogQXVkaXRJZCwgYWN0aXZlU3RhZ2U6IFN0YWdlSWQsIGNvbnRyb2xzOiBBdWRpdENvbnRyb2xzU3RhdGUsIHJlc3VsdDogQXVkaXRSZXN1bHQpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGl0SWQgPSBhdWRpdElkO1xuICAgIHRoaXMuYWN0aXZlU3RhZ2UgPSBhY3RpdmVTdGFnZTtcbiAgICB0aGlzLmNvbnRyb2xzID0gY29udHJvbHM7XG4gICAgdGhpcy5yZXN1bHQgPSByZXN1bHQ7XG4gIH1cblxuICBidXJzdENvbmZldHRpKG9yaWdpbjogJ3NjYWxlJyB8ICd3aGVlbCcgPSAnc2NhbGUnKTogdm9pZCB7XG4gICAgY29uc3Qgb3ggPSBvcmlnaW4gPT09ICdzY2FsZScgPyB0aGlzLnNjYWxlR2VvbS5jeCA6IHRoaXMud2hlZWxHZW9tLmN4O1xuICAgIGNvbnN0IG95ID0gb3JpZ2luID09PSAnc2NhbGUnID8gdGhpcy5zY2FsZUdlb20uYmVhbVkgLSAxMCA6IHRoaXMud2hlZWxHZW9tLmN5O1xuICAgIGNvbnN0IGNvbG9ycyA9IFsnIzU5QTk3RScsICcjNUI5RkQ0JywgJyNGMEI2NTEnLCAnIzk1NzdEMScsICcjNDhCNUEzJywgJyNFODdBNkYnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyAzNCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzU7XG4gICAgICBjb25zdCBzcGVlZCA9IDc1ICsgTWF0aC5yYW5kb20oKSAqIDE0MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBveCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDMwLFxuICAgICAgICB5OiBveSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIwLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDY1LFxuICAgICAgICBzaXplOiA1ICsgTWF0aC5yYW5kb20oKSAqIDUsXG4gICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAxLjEgKyBNYXRoLnJhbmRvbSgpICogMC42LFxuICAgICAgICByb3Q6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKHJlY3Qud2lkdGggPCAxMCB8fCByZWN0LmhlaWdodCA8IDEwKSByZXR1cm47XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gcmVjdC53aWR0aDtcbiAgICB0aGlzLmhlaWdodCA9IHJlY3QuaGVpZ2h0O1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVMYXlvdXQoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuICAgIGNvbnN0IHN0YWNrZWQgPSB3IDwgNTIwICYmIGggPiB3ICogMC45NTtcblxuICAgIGlmIChzdGFja2VkKSB7XG4gICAgICBjb25zdCB3aGVlbEFyZWFIID0gaCAqIDAuNDg7XG4gICAgICBjb25zdCByU2NhbGUgPSBNYXRoLm1pbih3ICogMC4zNiwgd2hlZWxBcmVhSCAqIDAuNDEpO1xuICAgICAgdGhpcy53aGVlbEdlb20gPSB7XG4gICAgICAgIGN4OiB3ICogMC41LFxuICAgICAgICBjeTogd2hlZWxBcmVhSCAqIDAuNTIsXG4gICAgICAgIGlubmVyUjogTWF0aC5tYXgoMzAsIHJTY2FsZSAqIDAuNDYpLFxuICAgICAgICBiYXNlT3V0ZXJSOiBNYXRoLm1heCg1OCwgclNjYWxlICogMC44NiksXG4gICAgICAgIG1heEV4dHJhUjogTWF0aC5tYXgoMTIsIHJTY2FsZSAqIDAuMjIpLFxuICAgICAgfTtcblxuICAgICAgY29uc3Qgc2NhbGVUb3AgPSB3aGVlbEFyZWFIICsgODtcbiAgICAgIGNvbnN0IHNjYWxlSCA9IGggLSBzY2FsZVRvcDtcbiAgICAgIGNvbnN0IGhhbGZCZWFtID0gTWF0aC5taW4odyAqIDAuMzEsIDExMCk7XG4gICAgICB0aGlzLnNjYWxlR2VvbSA9IHtcbiAgICAgICAgY3g6IHcgKiAwLjUsXG4gICAgICAgIGJhc2VZOiBzY2FsZVRvcCArIHNjYWxlSCAqIDAuODYsXG4gICAgICAgIGJlYW1ZOiBzY2FsZVRvcCArIHNjYWxlSCAqIDAuMzQsXG4gICAgICAgIGhhbGZCZWFtLFxuICAgICAgICByaWdodFBhblg6IHcgKiAwLjUgKyBoYWxmQmVhbSxcbiAgICAgICAgcmlnaHRQYW5ZOiBzY2FsZVRvcCArIHNjYWxlSCAqIDAuNTYsXG4gICAgICAgIHBhblI6IE1hdGgubWF4KDMwLCBoYWxmQmVhbSAqIDAuNDIpLFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbGVmdFcgPSB3ICogMC40NTtcbiAgICAgIGNvbnN0IHJTY2FsZSA9IE1hdGgubWluKGxlZnRXICogMC4zOSwgaCAqIDAuMzMpO1xuICAgICAgdGhpcy53aGVlbEdlb20gPSB7XG4gICAgICAgIGN4OiBsZWZ0VyAqIDAuNTIsXG4gICAgICAgIGN5OiBoICogMC40OSxcbiAgICAgICAgaW5uZXJSOiBNYXRoLm1heCgyOCwgclNjYWxlICogMC40NiksXG4gICAgICAgIGJhc2VPdXRlclI6IE1hdGgubWF4KDU0LCByU2NhbGUgKiAwLjg2KSxcbiAgICAgICAgbWF4RXh0cmFSOiBNYXRoLm1heCgxMCwgclNjYWxlICogMC4yMiksXG4gICAgICB9O1xuXG4gICAgICBjb25zdCByaWdodENlbnRlclggPSBsZWZ0VyArICh3IC0gbGVmdFcpICogMC41MjtcbiAgICAgIGNvbnN0IGhhbGZCZWFtID0gTWF0aC5taW4oKHcgLSBsZWZ0VykgKiAwLjMzLCBoICogMC4zMSwgMTIyKTtcbiAgICAgIHRoaXMuc2NhbGVHZW9tID0ge1xuICAgICAgICBjeDogcmlnaHRDZW50ZXJYLFxuICAgICAgICBiYXNlWTogaCAqIDAuNzcsXG4gICAgICAgIGJlYW1ZOiBoICogMC4zOSxcbiAgICAgICAgaGFsZkJlYW0sXG4gICAgICAgIHJpZ2h0UGFuWDogcmlnaHRDZW50ZXJYICsgaGFsZkJlYW0sXG4gICAgICAgIHJpZ2h0UGFuWTogaCAqIDAuNTQsXG4gICAgICAgIHBhblI6IE1hdGgubWF4KDI2LCBoYWxmQmVhbSAqIDAuNCksXG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0U3RhZ2VBdFBvaW50KHg6IG51bWJlciwgeTogbnVtYmVyKTogU3RhZ2VJZCB8IG51bGwge1xuICAgIGNvbnN0IGR4ID0geCAtIHRoaXMud2hlZWxHZW9tLmN4O1xuICAgIGNvbnN0IGR5ID0geSAtIHRoaXMud2hlZWxHZW9tLmN5O1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgaWYgKGRpc3QgPCB0aGlzLndoZWVsR2VvbS5pbm5lclIgKiAwLjg1IHx8IGRpc3QgPiB0aGlzLndoZWVsR2VvbS5iYXNlT3V0ZXJSICsgdGhpcy53aGVlbEdlb20ubWF4RXh0cmFSICsgMjgpIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICBsZXQgYW5nbGUgPSBNYXRoLmF0YW4yKGR5LCBkeCkgKyBNYXRoLlBJIC8gMjtcbiAgICBpZiAoYW5nbGUgPCAwKSBhbmdsZSArPSBNYXRoLlBJICogMjtcbiAgICBjb25zdCBpZHggPSBNYXRoLmZsb29yKChhbmdsZSAvIChNYXRoLlBJICogMikpICogNSkgJSA1O1xuICAgIHJldHVybiBTVEFHRV9PUkRFUltpZHhdID8/IG51bGw7XG4gIH1cblxuICBwcml2YXRlIGlzT3ZlclJpZ2h0UGFuKHg6IG51bWJlciwgeTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZHggPSB4IC0gdGhpcy5zY2FsZUdlb20ucmlnaHRQYW5YO1xuICAgIGNvbnN0IGR5ID0geSAtIHRoaXMuc2NhbGVHZW9tLnJpZ2h0UGFuWTtcbiAgICByZXR1cm4gTWF0aC5oeXBvdChkeCwgZHkpIDw9IHRoaXMuc2NhbGVHZW9tLnBhblIgKiAxLjM1O1xuICB9XG5cbiAgcHJpdmF0ZSB0b0xvY2FsKGU6IFBvaW50ZXJFdmVudCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHJldHVybiB7IHg6IGUuY2xpZW50WCAtIHJlY3QubGVmdCwgeTogZS5jbGllbnRZIC0gcmVjdC50b3AgfTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgY29uc3QgeyB4LCB5IH0gPSB0aGlzLnRvTG9jYWwoZSk7XG4gICAgY29uc3Qgc3RhZ2UgPSB0aGlzLmdldFN0YWdlQXRQb2ludCh4LCB5KTtcbiAgICB0aGlzLmhvdmVyZWRTdGFnZSA9IHN0YWdlO1xuICAgIGNvbnN0IG92ZXJQYW4gPSB0aGlzLmlzT3ZlclJpZ2h0UGFuKHgsIHkpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IHN0YWdlIHx8IG92ZXJQYW4gPyAncG9pbnRlcicgOiAnZGVmYXVsdCc7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJEb3duKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGNvbnN0IHsgeCwgeSB9ID0gdGhpcy50b0xvY2FsKGUpO1xuICAgIGNvbnN0IHN0YWdlID0gdGhpcy5nZXRTdGFnZUF0UG9pbnQoeCwgeSk7XG4gICAgaWYgKHN0YWdlKSB7XG4gICAgICB0aGlzLm9uU3RhZ2VDbGljayhzdGFnZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmlzT3ZlclJpZ2h0UGFuKHgsIHkpKSB7XG4gICAgICB0aGlzLm9uQ29tcGFyZVRvZ2dsZSgpO1xuICAgIH1cbiAgfVxuXG4gIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAuMDAxLCBkdCkpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBjbGFtcGVkRHQ7XG5cbiAgICBpZiAodGhpcy5yZXN1bHQpIHtcbiAgICAgIC8vIFNtb290aGx5IGFuaW1hdGUgd2hlZWwgd2VkZ2Ugc2hhcmVzXG4gICAgICBmb3IgKGNvbnN0IHN0YWdlIG9mIFNUQUdFX09SREVSKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMucmVzdWx0LnN0YWdlU2hhcmVzW3N0YWdlXTtcbiAgICAgICAgdGhpcy5hbmltYXRlZFNoYXJlc1tzdGFnZV0gKz0gKHRhcmdldCAtIHRoaXMuYW5pbWF0ZWRTaGFyZXNbc3RhZ2VdKSAqIE1hdGgubWluKDEsIGNsYW1wZWREdCAqIDgpO1xuICAgICAgfVxuXG4gICAgICAvLyBTcHJpbmctZGFtcGVyIHBoeXNpY3MgZm9yIHRoZSBCYWxhbmNlIFNjYWxlIEZ1bGNydW1cbiAgICAgIC8vIFBvc2l0aXZlIGFuZ2xlID0gcmlnaHQgcGFuIGxvd2VyIChoZXJvIGlzIGxpZ2h0ZXIvZ3JlZW5lciAtPiBoZXJvIHJpc2VzISlcbiAgICAgIC8vIE5lZ2F0aXZlIGFuZ2xlID0gbGVmdCBwYW4gbG93ZXIgKGhlcm8gaXMgaGVhdmllci93b3JzZSBpbXBhY3QgLT4gaGVybyBzaW5rcyEpXG4gICAgICBjb25zdCBhbHRJZHggPSB0aGlzLmNvbnRyb2xzLmNvbXBhcmVJbmRleDtcbiAgICAgIGNvbnN0IGRpZmYgPSB0aGlzLnJlc3VsdC5hbHRJbXBhY3RJbmRpY2VzW2FsdElkeF0gLSB0aGlzLnJlc3VsdC5oZXJvSW1wYWN0SW5kZXg7XG4gICAgICBjb25zdCB0YXJnZXRBbmdsZSA9IE1hdGgubWF4KC0wLjI5LCBNYXRoLm1pbigwLjI5LCBkaWZmICogMC4yOCkpO1xuXG4gICAgICBjb25zdCBzdGlmZm5lc3MgPSA0MjtcbiAgICAgIGNvbnN0IGRhbXBpbmcgPSA3LjU7XG4gICAgICBjb25zdCBmb3JjZSA9ICh0YXJnZXRBbmdsZSAtIHRoaXMuYmVhbUFuZ2xlKSAqIHN0aWZmbmVzcyAtIHRoaXMuYmVhbVZlbCAqIGRhbXBpbmc7XG4gICAgICB0aGlzLmJlYW1WZWwgKz0gZm9yY2UgKiBjbGFtcGVkRHQ7XG4gICAgICB0aGlzLmJlYW1BbmdsZSArPSB0aGlzLmJlYW1WZWwgKiBjbGFtcGVkRHQ7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGNvbmZldHRpIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnZ5ICs9IDI2MCAqIGNsYW1wZWREdDtcbiAgICAgIHAueCArPSBwLnZ4ICogY2xhbXBlZER0O1xuICAgICAgcC55ICs9IHAudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBwLnJvdCArPSBwLnZyb3QgKiBjbGFtcGVkRHQ7XG4gICAgfVxuICB9XG5cbiAgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBEcmF3IHN1YnRsZSBkcmFmdGluZyBiYWNrZHJvcFxuICAgIGlmICh0aGlzLmJhY2tkcm9wICYmIHRoaXMuYmFja2Ryb3AuY29tcGxldGUpIHtcbiAgICAgIGNvbnN0IGltZ0FzcGVjdCA9IHRoaXMuYmFja2Ryb3Aud2lkdGggLyB0aGlzLmJhY2tkcm9wLmhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdBc3BlY3QgPSB0aGlzLndpZHRoIC8gdGhpcy5oZWlnaHQ7XG4gICAgICBsZXQgZHJhd1cgPSB0aGlzLndpZHRoO1xuICAgICAgbGV0IGRyYXdIID0gdGhpcy5oZWlnaHQ7XG4gICAgICBsZXQgZHggPSAwO1xuICAgICAgbGV0IGR5ID0gMDtcbiAgICAgIGlmICh2aWV3QXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRyYXdIID0gdGhpcy53aWR0aCAvIGltZ0FzcGVjdDtcbiAgICAgICAgZHkgPSAodGhpcy5oZWlnaHQgLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3VyA9IHRoaXMuaGVpZ2h0ICogaW1nQXNwZWN0O1xuICAgICAgICBkeCA9ICh0aGlzLndpZHRoIC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC43MjtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iYWNrZHJvcCwgZHgsIGR5LCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkFGN0YwJztcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucmVzdWx0ICYmIHRoaXMuY29udHJvbHMpIHtcbiAgICAgIHRoaXMuZHJhd0xpZmVjeWNsZVdoZWVsKGN0eCk7XG4gICAgICB0aGlzLmRyYXdCYWxhbmNlU2NhbGUoY3R4KTtcbiAgICAgIHRoaXMuZHJhd1BhcnRpY2xlcyhjdHgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdMaWZlY3ljbGVXaGVlbChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3gsIGN5LCBpbm5lclIsIGJhc2VPdXRlclIsIG1heEV4dHJhUiB9ID0gdGhpcy53aGVlbEdlb207XG4gICAgY29uc3Qgc3BlYyA9IFBST0RVQ1RfQVVESVRTW3RoaXMuYXVkaXRJZF07XG4gICAgY29uc3QgaXNDaXJjdWxhciA9IHRoaXMuY29udHJvbHMuZW9sTW9kZSA9PT0gJ21vZHVsYXInO1xuXG4gICAgLy8gU2VjdGlvbiBoZWFkZXIgYWJvdmUgd2hlZWxcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzNCNTI0Nic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnNS1TVEFHRSBMSUZFQ1lDTEUgV0hFRUwnLCBjeCwgTWF0aC5tYXgoMTgsIGN5IC0gYmFzZU91dGVyUiAtIG1heEV4dHJhUiAtIDE0KSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIE91dGVyIGNpcmN1bGFyIGZsb3cgcmluZyAoZ2xvd3MgZW1lcmFsZCB3aGVuIENyYWRsZS10by1DcmFkbGUgaXMgYWN0aXZlKVxuICAgIGNvbnN0IGZsb3dSID0gYmFzZU91dGVyUiArIG1heEV4dHJhUiArIDEwO1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCBmbG93UiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzQ2lyY3VsYXIgPyAncmdiYSg2MywgMTY4LCAxNTQsIDAuNDUpJyA6ICdyZ2JhKDEzMCwgMTU1LCAxNDIsIDAuMjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gaXNDaXJjdWxhciA/IDQgOiAyO1xuICAgIGN0eC5zZXRMaW5lRGFzaChpc0NpcmN1bGFyID8gW10gOiBbNSwgNV0pO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gQW5pbWF0ZWQgYmVhZHMgZmxvd2luZyBjbG9ja3dpc2UgYWxvbmcgbGlmZWN5Y2xlIHJpbmdcbiAgICBjb25zdCBiZWFkQ291bnQgPSBpc0NpcmN1bGFyID8gOCA6IDU7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBiZWFkQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHRoaXMuZWxhcHNlZCAqIChpc0NpcmN1bGFyID8gMC43NSA6IDAuNCkgKyAoaSAqIE1hdGguUEkgKiAyKSAvIGJlYWRDb3VudDtcbiAgICAgIGNvbnN0IGJ4ID0gY3ggKyBNYXRoLmNvcyhhKSAqIGZsb3dSO1xuICAgICAgY29uc3QgYnkgPSBjeSArIE1hdGguc2luKGEpICogZmxvd1I7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGJ4LCBieSwgaXNDaXJjdWxhciA/IDQuMiA6IDMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0NpcmN1bGFyID8gJyMzRkE4OUEnIDogJyM4QkE5OUEnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDUgSW50ZXJhY3RpdmUgV2VkZ2VzXG4gICAgY29uc3Qgc2xpY2VBbmdsZSA9IChNYXRoLlBJICogMikgLyA1O1xuICAgIGNvbnN0IGdhcCA9IDAuMDQ1O1xuXG4gICAgU1RBR0VfT1JERVIuZm9yRWFjaCgoc3RhZ2UsIGkpID0+IHtcbiAgICAgIGNvbnN0IG1ldGEgPSBTVEFHRV9NRVRBW3N0YWdlXTtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzdGFnZSA9PT0gdGhpcy5hY3RpdmVTdGFnZTtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHN0YWdlID09PSB0aGlzLmhvdmVyZWRTdGFnZTtcbiAgICAgIGNvbnN0IHN0YXJ0QSA9IC1NYXRoLlBJIC8gMiArIGkgKiBzbGljZUFuZ2xlICsgZ2FwO1xuICAgICAgY29uc3QgZW5kQSA9IC1NYXRoLlBJIC8gMiArIChpICsgMSkgKiBzbGljZUFuZ2xlIC0gZ2FwO1xuICAgICAgY29uc3QgbWlkQSA9IChzdGFydEEgKyBlbmRBKSAqIDAuNTtcblxuICAgICAgY29uc3Qgc2hhcmUgPSB0aGlzLmFuaW1hdGVkU2hhcmVzW3N0YWdlXTtcbiAgICAgIGNvbnN0IHB1bHNlID0gaXNTZWxlY3RlZCA/IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDQuMikgKiAyLjUgOiAwO1xuICAgICAgY29uc3Qgb3V0ZXJSID0gYmFzZU91dGVyUiArIE1hdGgubWluKDEsIHNoYXJlICogMi4xKSAqIG1heEV4dHJhUiArIChpc1NlbGVjdGVkID8gNSA6IGlzSG92ZXJlZCA/IDMgOiAwKSArIHB1bHNlO1xuXG4gICAgICAvLyBXYXRlciBkZXBsZXRpb24gYWxlcnQgaGlnaGxpZ2h0IG9uIEV4dHJhY3Rpb24gd2VkZ2VcbiAgICAgIGNvbnN0IGlzV2FybmluZ1dlZGdlID0gc3RhZ2UgPT09ICdleHRyYWN0aW9uJyAmJiB0aGlzLnJlc3VsdC53YXRlckRlcGxldGlvbldhcm5pbmc7XG5cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgb3V0ZXJSLCBzdGFydEEsIGVuZEEpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIGlubmVyUiArIDQsIGVuZEEsIHN0YXJ0QSwgdHJ1ZSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG5cbiAgICAgIGlmIChpc1dhcm5pbmdXZWRnZSkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gaXNTZWxlY3RlZCA/ICcjRTA2ODVFJyA6ICcjRjRDNUJGJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc1NlbGVjdGVkID8gbWV0YS5hY3RpdmVDb2xvciA6IG1ldGEuY29sb3I7XG4gICAgICB9XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHgubGluZVdpZHRoID0gaXNTZWxlY3RlZCA/IDIuOCA6IDEuNTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzV2FybmluZ1dlZGdlID8gJyNBOTM2MkUnIDogaXNTZWxlY3RlZCA/ICcjMjQzMjJCJyA6ICcjNTg3MDYzJztcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gTGFiZWwgaW5zaWRlIHdlZGdlXG4gICAgICBjb25zdCBsYWJlbFIgPSAoaW5uZXJSICsgNCArIG91dGVyUikgKiAwLjUyO1xuICAgICAgY29uc3QgbHggPSBjeCArIE1hdGguY29zKG1pZEEpICogbGFiZWxSO1xuICAgICAgY29uc3QgbHkgPSBjeSArIE1hdGguc2luKG1pZEEpICogbGFiZWxSO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNTZWxlY3RlZCB8fCBpc1dhcm5pbmdXZWRnZSA/ICcjRkZGRkZGJyA6ICcjMjQzMjJCJztcbiAgICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGAke21ldGEubnVtfS4gJHttZXRhLmxhYmVsfWAsIGx4LCBseSAtIDUpO1xuXG4gICAgICBjdHguZm9udCA9ICc3MDAgMTBweCBcIlZhcmVsYSBSb3VuZFwiLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuOTtcbiAgICAgIGN0eC5maWxsVGV4dChgJHtNYXRoLnJvdW5kKHNoYXJlICogMTAwKX0lYCwgbHgsIGx5ICsgOCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gQ2VudGVyIGh1YiBjaXJjbGUgd2l0aCBIZXJvIFByb2R1Y3Qgc3ByaXRlICYgR3JhZGVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKGN4LCBjeSwgaW5uZXJSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkZGRkZGJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5yZXN1bHQuY2FyYm9uWmVyb0NlcnRpZmllZCA/ICcjM0ZBODlBJyA6ICcjNUM3NzY5JztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjb25zdCBoZXJvSW1nID0gdGhpcy5zcHJpdGVzLmdldChzcGVjLmhlcm8uc3ByaXRlUGF0aCk7XG4gICAgaWYgKGhlcm9JbWcgJiYgaGVyb0ltZy5jb21wbGV0ZSAmJiBoZXJvSW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IHNwcml0ZVNpemUgPSBpbm5lclIgKiAxLjI1O1xuICAgICAgY29uc3QgYXNwZWN0ID0gaGVyb0ltZy5uYXR1cmFsV2lkdGggLyBoZXJvSW1nLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCBkcmF3SCA9IHNwcml0ZVNpemU7XG4gICAgICBjb25zdCBkcmF3VyA9IHNwcml0ZVNpemUgKiBhc3BlY3Q7XG4gICAgICBjdHguZHJhd0ltYWdlKGhlcm9JbWcsIGN4IC0gZHJhd1cgKiAwLjUsIGN5IC0gZHJhd0ggKiAwLjU2LCBkcmF3VywgZHJhd0gpO1xuICAgIH1cblxuICAgIC8vIEdyYWRlIHBpbGwgYXQgYm90dG9tIG9mIGh1YlxuICAgIGNvbnN0IGdyYWRlQmcgPVxuICAgICAgdGhpcy5yZXN1bHQuZ3JhZGUgPT09ICdBKydcbiAgICAgICAgPyAnIzNGQTg5QSdcbiAgICAgICAgOiB0aGlzLnJlc3VsdC5ncmFkZSA9PT0gJ0EnXG4gICAgICAgICAgPyAnIzU5QTk3RSdcbiAgICAgICAgICA6IHRoaXMucmVzdWx0LmdyYWRlID09PSAnQidcbiAgICAgICAgICAgID8gJyNFMkE4M0InXG4gICAgICAgICAgICA6ICcjRDk1QjUyJztcbiAgICB0aGlzLmRyYXdQaWxsKGN0eCwgY3gsIGN5ICsgaW5uZXJSIC0gNCwgNDgsIDIwLCBncmFkZUJnLCAnI0ZGRkZGRicsIGAke3RoaXMucmVzdWx0LmdyYWRlfSBcdTAwQjcgJHt0aGlzLnJlc3VsdC5zY29yZX1gKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmFsYW5jZVNjYWxlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgeyBjeCwgYmFzZVksIGJlYW1ZLCBoYWxmQmVhbSwgcGFuUiB9ID0gdGhpcy5zY2FsZUdlb207XG4gICAgY29uc3Qgc3BlYyA9IFBST0RVQ1RfQVVESVRTW3RoaXMuYXVkaXRJZF07XG4gICAgY29uc3QgYWx0ID0gc3BlYy5hbHRlcm5hdGl2ZXNbdGhpcy5jb250cm9scy5jb21wYXJlSW5kZXhdO1xuICAgIGNvbnN0IGhlcm9XaW5zID0gdGhpcy5yZXN1bHQuYmVhdHNBbHRbdGhpcy5jb250cm9scy5jb21wYXJlSW5kZXhdO1xuXG4gICAgLy8gU2VjdGlvbiB0aXRsZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDEzcHggXCJWYXJlbGEgUm91bmRcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjM0I1MjQ2JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdGT09UUFJJTlQgQkFMQU5DRSBGVUxDUlVNJywgY3gsIE1hdGgubWF4KDE4LCBiZWFtWSAtIDk0KSk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEJhc2UgcGVkZXN0YWwgJiB2ZXJ0aWNhbCBwaWxsYXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0U0RDhDNCc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM0QjVCNTMnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuXG4gICAgLy8gUGVkZXN0YWxcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LnJvdW5kUmVjdChjeCAtIDU2LCBiYXNlWSAtIDEyLCAxMTIsIDE2LCA4KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFBpbGxhclxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KGN4IC0gOCwgYmVhbVksIDE2LCBiYXNlWSAtIGJlYW1ZIC0gMTAsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gVHJpYW5nbGUgZnVsY3J1bSBoZWFkXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIGJlYW1ZIC0gMTYpO1xuICAgIGN0eC5saW5lVG8oY3ggLSAxOCwgYmVhbVkgKyAxMik7XG4gICAgY3R4LmxpbmVUbyhjeCArIDE4LCBiZWFtWSArIDEyKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGhlcm9XaW5zID8gJyM2QkI4OEYnIDogJyNFMkE4M0InO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gQmVhbSBlbmRwb2ludHMgcm90YXRlZCBieSBzcHJpbmcgYW5nbGVcbiAgICBjb25zdCBjb3MgPSBNYXRoLmNvcyh0aGlzLmJlYW1BbmdsZSk7XG4gICAgY29uc3Qgc2luID0gTWF0aC5zaW4odGhpcy5iZWFtQW5nbGUpO1xuICAgIGNvbnN0IGxlZnRYID0gY3ggLSBjb3MgKiBoYWxmQmVhbTtcbiAgICBjb25zdCBsZWZ0WSA9IGJlYW1ZIC0gc2luICogaGFsZkJlYW07XG4gICAgY29uc3QgcmlnaHRYID0gY3ggKyBjb3MgKiBoYWxmQmVhbTtcbiAgICBjb25zdCByaWdodFkgPSBiZWFtWSArIHNpbiAqIGhhbGZCZWFtO1xuXG4gICAgLy8gU2F2ZSByaWdodCBwYW4gcG9zaXRpb24gZm9yIGNsaWNrIGhpdC10ZXN0aW5nXG4gICAgdGhpcy5zY2FsZUdlb20ucmlnaHRQYW5YID0gcmlnaHRYO1xuICAgIHRoaXMuc2NhbGVHZW9tLnJpZ2h0UGFuWSA9IHJpZ2h0WSArIDQ2O1xuXG4gICAgLy8gRHJhdyBiZWFtXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGN4LCBiZWFtWSk7XG4gICAgY3R4LnJvdGF0ZSh0aGlzLmJlYW1BbmdsZSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoLWhhbGZCZWFtIC0gOCwgLTUsIChoYWxmQmVhbSArIDgpICogMiwgMTAsIDUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBoZXJvV2lucyA/ICcjNEI5QjczJyA6ICcjNTg2RTYyJztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMjQzMjJCJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIENlbnRlciBwaXZvdCBwaW5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgYmVhbVksIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGQUY3RjAnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRHJhdyBMZWZ0IFBhbiAoSGVybyBQcm9kdWN0KSAmIFJpZ2h0IFBhbiAoQWx0ZXJuYXRpdmUpXG4gICAgY29uc3QgbGVmdFBhblkgPSBsZWZ0WSArIDUyO1xuICAgIGNvbnN0IHJpZ2h0UGFuWSA9IHJpZ2h0WSArIDUyO1xuXG4gICAgdGhpcy5kcmF3U2NhbGVQYW4oXG4gICAgICBjdHgsXG4gICAgICBsZWZ0WCxcbiAgICAgIGxlZnRZLFxuICAgICAgbGVmdFBhblksXG4gICAgICBwYW5SLFxuICAgICAgc3BlYy5oZXJvLnNwcml0ZVBhdGgsXG4gICAgICBzcGVjLmhlcm8uc2hvcnROYW1lLFxuICAgICAgYCR7TWF0aC5yb3VuZCh0aGlzLnJlc3VsdC5jbzJQZXJVc2VLZyAqIDEwMDApfWcgQ09cdTIwODIvdXNlYCxcbiAgICAgIGhlcm9XaW5zID8gJyNEN0YxRTInIDogJyNGQ0U1REMnLFxuICAgICAgaGVyb1dpbnMgPyAnIzJFN0Q1NScgOiAnI0I4NEIzRScsXG4gICAgICBoZXJvV2lucyA/ICdHUkVFTkVSIScgOiAnSEVBVklFUicsXG4gICAgKTtcblxuICAgIHRoaXMuZHJhd1NjYWxlUGFuKFxuICAgICAgY3R4LFxuICAgICAgcmlnaHRYLFxuICAgICAgcmlnaHRZLFxuICAgICAgcmlnaHRQYW5ZLFxuICAgICAgcGFuUixcbiAgICAgIGFsdC5zcHJpdGVQYXRoLFxuICAgICAgYWx0LnNob3J0TmFtZSxcbiAgICAgIGAke01hdGgucm91bmQoYWx0LmNvMlBlclVzZUtnICogMTAwMCl9ZyBDT1x1MjA4Mi91c2VgLFxuICAgICAgJyNFMkVGRjknLFxuICAgICAgJyMzNTZEOTknLFxuICAgICAgJ1RBUCBUTyBTV0FQJyxcbiAgICApO1xuXG4gICAgLy8gU3RhdHVzIHZlcmRpY3QgYmFubmVyIGJlbG93IHBlZGVzdGFsXG4gICAgY29uc3QgdmVyZGljdFRleHQgPSB0aGlzLnJlc3VsdC5iZWF0c0JvdGhcbiAgICAgID8gJ1x1MjcxMyBCZWF0cyBCT1RIIGFsdGVybmF0aXZlcyBwZXIgdXNlISdcbiAgICAgIDogaGVyb1dpbnNcbiAgICAgICAgPyBgXHUyNzEzIEJlYXRzICR7YWx0LnNob3J0TmFtZX0hIENoZWNrIHRoZSBvdGhlciBiYWcvY3VwIHRvby5gXG4gICAgICAgIDogYE5lZWQgJHt0aGlzLnJlc3VsdC5icmVha0V2ZW5SZXVzZXNbdGhpcy5jb250cm9scy5jb21wYXJlSW5kZXhdfSByZXVzZXMgdG8gYnJlYWsgZXZlbiB2cyAke2FsdC5zaG9ydE5hbWV9YDtcblxuICAgIHRoaXMuZHJhd1BpbGwoXG4gICAgICBjdHgsXG4gICAgICBjeCxcbiAgICAgIE1hdGgubWluKHRoaXMuaGVpZ2h0IC0gMTYsIGJhc2VZICsgMjQpLFxuICAgICAgTWF0aC5taW4odGhpcy53aWR0aCAqIDAuNDgsIDI4NSksXG4gICAgICAyNCxcbiAgICAgIHRoaXMucmVzdWx0LmJlYXRzQm90aCA/ICcjM0ZBODlBJyA6IGhlcm9XaW5zID8gJyM1OUE5N0UnIDogJyNGNEU1QzgnLFxuICAgICAgdGhpcy5yZXN1bHQuYmVhdHNCb3RoIHx8IGhlcm9XaW5zID8gJyNGRkZGRkYnIDogJyM1QjQzMTgnLFxuICAgICAgdmVyZGljdFRleHQsXG4gICAgKTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTY2FsZVBhbihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBhbmNob3JYOiBudW1iZXIsXG4gICAgYW5jaG9yWTogbnVtYmVyLFxuICAgIHBhblk6IG51bWJlcixcbiAgICBwYW5SOiBudW1iZXIsXG4gICAgc3ByaXRlUGF0aDogc3RyaW5nLFxuICAgIHRpdGxlOiBzdHJpbmcsXG4gICAgbWV0cmljOiBzdHJpbmcsXG4gICAgYmdUaW50OiBzdHJpbmcsXG4gICAgYWNjZW50Q29sb3I6IHN0cmluZyxcbiAgICB0YWc6IHN0cmluZyxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi42ICsgYW5jaG9yWCAqIDAuMDIpICogMjtcbiAgICBjb25zdCBweSA9IHBhblkgKyBib2I7XG5cbiAgICAvLyBIYW5naW5nIHN0cmluZ3NcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNkI3RTc0JztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGFuY2hvclgsIGFuY2hvclkgKyAzKTtcbiAgICBjdHgubGluZVRvKGFuY2hvclggLSBwYW5SICogMC43OCwgcHkpO1xuICAgIGN0eC5tb3ZlVG8oYW5jaG9yWCwgYW5jaG9yWSArIDMpO1xuICAgIGN0eC5saW5lVG8oYW5jaG9yWCArIHBhblIgKiAwLjc4LCBweSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU29mdCBoYWxvIGJlaGluZCBwcm9kdWN0XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoYW5jaG9yWCwgcHkgLSBwYW5SICogMC40OCwgcGFuUiAqIDAuNzIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdUaW50O1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBQcm9kdWN0IHNwcml0ZSByZXN0aW5nIG9uIHBhblxuICAgIGNvbnN0IGltZyA9IHRoaXMuc3ByaXRlcy5nZXQoc3ByaXRlUGF0aCk7XG4gICAgaWYgKGltZyAmJiBpbWcuY29tcGxldGUgJiYgaW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IHRhcmdldEggPSBwYW5SICogMS4zODtcbiAgICAgIGNvbnN0IGFzcGVjdCA9IGltZy5uYXR1cmFsV2lkdGggLyBpbWcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IGRyYXdIID0gdGFyZ2V0SDtcbiAgICAgIGNvbnN0IGRyYXdXID0gdGFyZ2V0SCAqIGFzcGVjdDtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCBhbmNob3JYIC0gZHJhd1cgKiAwLjUsIHB5IC0gZHJhd0ggKyA0LCBkcmF3VywgZHJhd0gpO1xuICAgIH1cblxuICAgIC8vIFBhbiB0cmF5IGFyY1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGFuY2hvclggLSBwYW5SICogMC44OCwgcHkpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGFuY2hvclgsIHB5ICsgMTUsIGFuY2hvclggKyBwYW5SICogMC44OCwgcHkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNFNkRBQzYnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyMzRTUwNDcnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFRhZyBwaWxsIGFib3ZlIHNwcml0ZVxuICAgIHRoaXMuZHJhd1BpbGwoY3R4LCBhbmNob3JYLCBweSAtIHBhblIgKiAxLjQ4LCA3OCwgMTcsIGFjY2VudENvbG9yLCAnI0ZGRkZGRicsIHRhZyk7XG5cbiAgICAvLyBQcm9kdWN0IG5hbWUgJiBDTzIgcmVhZG91dCBiZWxvdyBwYW5cbiAgICBjdHguZmlsbFN0eWxlID0gJyMyNDMyMkInO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMnB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQodGl0bGUsIGFuY2hvclgsIHB5ICsgMjQpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGFjY2VudENvbG9yO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsVGV4dChtZXRyaWMsIGFuY2hvclgsIHB5ICsgMzgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQaWxsKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGJnOiBzdHJpbmcsXG4gICAgZmc6IHN0cmluZyxcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yb3VuZFJlY3QoY3ggLSB3ICogMC41LCBjeSAtIGggKiAwLjUsIHcsIGgsIGggKiAwLjUpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiZztcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGZnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiVmFyZWxhIFJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHRleHQsIGN4LCBjeSArIDAuNSwgdyAtIDEyKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UGFydGljbGVzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgY3R4LnRyYW5zbGF0ZShwLngsIHAueSk7XG4gICAgICBjdHgucm90YXRlKHAucm90KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmZpbGxSZWN0KC1wLnNpemUgKiAwLjUsIC1wLnNpemUgKiAwLjM1LCBwLnNpemUsIHAuc2l6ZSAqIDAuNyk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5jYW52YXMucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLmJvdW5kUG9pbnRlckRvd24pO1xuICAgIHRoaXMuY2FudmFzLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5ib3VuZFBvaW50ZXJNb3ZlKTtcbiAgICB0aGlzLmNhbnZhcy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCB0aGlzLmJvdW5kUG9pbnRlckxlYXZlKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFBST0RVQ1RfQVVESVRTIH0gZnJvbSAnLi4vZGF0YS9wcm9kdWN0cyc7XG5pbXBvcnQgdHlwZSB7IEF1ZGl0Q29udHJvbHNTdGF0ZSwgQXVkaXRJZCwgQXVkaXRSZXN1bHQsIFN0YWdlSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQXVkaXQoYXVkaXRJZDogQXVkaXRJZCwgY29udHJvbHM6IEF1ZGl0Q29udHJvbHNTdGF0ZSk6IEF1ZGl0UmVzdWx0IHtcbiAgY29uc3Qgc3BlYyA9IFBST0RVQ1RfQVVESVRTW2F1ZGl0SWRdO1xuICBjb25zdCBoZXJvID0gc3BlYy5oZXJvO1xuXG4gIGNvbnN0IHJlY3ljbGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBjb250cm9scy5yZWN5Y2xlZFBjdCkpIC8gMTAwO1xuICBjb25zdCB3YXRlckVmZiA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgY29udHJvbHMud2F0ZXJFZmZpY2llbmN5KSkgLyAxMDA7XG4gIGNvbnN0IHJldXNlcyA9IE1hdGgubWF4KDEsIE1hdGgubWluKGhlcm8ubWF4UmV1c2VzLCBNYXRoLnJvdW5kKGNvbnRyb2xzLnJldXNlcykpKTtcblxuICAvLyAxLiBFeHRyYWN0aW9uXG4gIGNvbnN0IGV4dENvMiA9IGhlcm8uYmFzZUV4dHJhY3Rpb24uY28yS2cgKiAoMSAtIDAuNjggKiByZWN5Y2xlZCkgKiAoMSAtIDAuMSAqIHdhdGVyRWZmKTtcbiAgY29uc3QgZXh0V2F0ZXIgPSBoZXJvLmJhc2VFeHRyYWN0aW9uLndhdGVyTCAqICgxIC0gMC43NiAqIHJlY3ljbGVkKSAqICgxIC0gMC42OCAqIHdhdGVyRWZmKTtcbiAgY29uc3QgZXh0RW5lcmd5ID0gaGVyby5iYXNlRXh0cmFjdGlvbi5lbmVyZ3lLd2ggKiAoMSAtIDAuNjIgKiByZWN5Y2xlZCkgKiAoMSAtIDAuMTQgKiB3YXRlckVmZik7XG5cbiAgLy8gV2F0ZXIgc3RyZXNzICgwLi4xMDApXG4gIGNvbnN0IHdhdGVyU3RyZXNzUGN0ID0gTWF0aC5yb3VuZChcbiAgICBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIChleHRXYXRlciAvIE1hdGgubWF4KDEsIGhlcm8uYmFzZUV4dHJhY3Rpb24ud2F0ZXJMKSkgKiAxMDApKSxcbiAgKTtcbiAgY29uc3Qgd2F0ZXJEZXBsZXRpb25XYXJuaW5nID0gd2F0ZXJTdHJlc3NQY3QgPj0gNjYgfHwgKGNvbnRyb2xzLnJlY3ljbGVkUGN0IDwgMjAgJiYgY29udHJvbHMud2F0ZXJFZmZpY2llbmN5IDwgMjUpO1xuICBjb25zdCBkZXBsZXRpb25QZW5hbHR5ID0gd2F0ZXJEZXBsZXRpb25XYXJuaW5nID8gMTUgOiAwO1xuXG4gIC8vIDIuIE1hbnVmYWN0dXJpbmcgKEZhY3RvcnkgRmxvb3IgRW5lcmd5IERpYWwpXG4gIGNvbnN0IGVuZXJneU11bHQgPVxuICAgIGNvbnRyb2xzLmVuZXJneVNvdXJjZSA9PT0gJ3JlbmV3YWJsZSdcbiAgICAgID8geyBjbzI6IDAuMTQsIGVuZXJneTogMC41NSwgd2F0ZXI6IDAuNjUgfVxuICAgICAgOiBjb250cm9scy5lbmVyZ3lTb3VyY2UgPT09ICdnYXMnXG4gICAgICAgID8geyBjbzI6IDAuNTYsIGVuZXJneTogMC44Miwgd2F0ZXI6IDAuODUgfVxuICAgICAgICA6IHsgY28yOiAxLjAsIGVuZXJneTogMS4wLCB3YXRlcjogMS4wIH07XG5cbiAgY29uc3QgbWZnQ28yID0gaGVyby5iYXNlTWFudWZhY3R1cmluZy5jbzJLZyAqIGVuZXJneU11bHQuY28yICogKDEgLSAwLjIyICogcmVjeWNsZWQpO1xuICBjb25zdCBtZmdXYXRlciA9IGhlcm8uYmFzZU1hbnVmYWN0dXJpbmcud2F0ZXJMICogZW5lcmd5TXVsdC53YXRlciAqICgxIC0gMC4yNSAqIHdhdGVyRWZmKTtcbiAgY29uc3QgbWZnRW5lcmd5ID0gaGVyby5iYXNlTWFudWZhY3R1cmluZy5lbmVyZ3lLd2ggKiBlbmVyZ3lNdWx0LmVuZXJneTtcblxuICAvLyAzLiBTaGlwcGluZ1xuICBjb25zdCBzaGlwTXVsdCA9XG4gICAgY29udHJvbHMuc2hpcHBpbmdNb2RlID09PSAnbG9jYWxfZXYnXG4gICAgICA/IDAuMTJcbiAgICAgIDogY29udHJvbHMuc2hpcHBpbmdNb2RlID09PSAncmFpbCdcbiAgICAgICAgPyAwLjM2XG4gICAgICAgIDogMS4wO1xuXG4gIGNvbnN0IHNoaXBDbzIgPSBoZXJvLmJhc2VTaGlwcGluZy5jbzJLZyAqIHNoaXBNdWx0O1xuICBjb25zdCBzaGlwV2F0ZXIgPSBoZXJvLmJhc2VTaGlwcGluZy53YXRlckwgKiBzaGlwTXVsdDtcbiAgY29uc3Qgc2hpcEVuZXJneSA9IGhlcm8uYmFzZVNoaXBwaW5nLmVuZXJneUt3aCAqIHNoaXBNdWx0O1xuXG4gIGNvbnN0IHRvdGFsVXBmcm9udENvMktnID0gZXh0Q28yICsgbWZnQ28yICsgc2hpcENvMjtcbiAgY29uc3QgdG90YWxVcGZyb250V2F0ZXJMID0gZXh0V2F0ZXIgKyBtZmdXYXRlciArIHNoaXBXYXRlcjtcbiAgY29uc3QgdG90YWxVcGZyb250RW5lcmd5S3doID0gZXh0RW5lcmd5ICsgbWZnRW5lcmd5ICsgc2hpcEVuZXJneTtcblxuICAvLyA1LiBFbmQtb2YtTGlmZSByZWNvdmVyeSAvIHBlbmFsdHlcbiAgbGV0IGVvbFJlY292ZXJ5ID0gMDtcbiAgbGV0IGVvbFBlbmFsdHlDbzIgPSAwO1xuICBsZXQgYmFzZUNpcmN1bGFyaXR5ID0gMTU7XG5cbiAgc3dpdGNoIChjb250cm9scy5lb2xNb2RlKSB7XG4gICAgY2FzZSAnbGFuZGZpbGwnOlxuICAgICAgZW9sUmVjb3ZlcnkgPSAwO1xuICAgICAgZW9sUGVuYWx0eUNvMiA9IDAuMDg7XG4gICAgICBiYXNlQ2lyY3VsYXJpdHkgPSAxNDtcbiAgICAgIGJyZWFrO1xuICAgIGNhc2UgJ2luY2luZXJhdGlvbic6XG4gICAgICBlb2xSZWNvdmVyeSA9IDAuMTtcbiAgICAgIGVvbFBlbmFsdHlDbzIgPSAwLjE4O1xuICAgICAgYmFzZUNpcmN1bGFyaXR5ID0gMjI7XG4gICAgICBicmVhaztcbiAgICBjYXNlICdkb3duY3ljbGluZyc6XG4gICAgICBlb2xSZWNvdmVyeSA9IDAuMzY7XG4gICAgICBlb2xQZW5hbHR5Q28yID0gMC4wMjtcbiAgICAgIGJhc2VDaXJjdWxhcml0eSA9IDU0O1xuICAgICAgYnJlYWs7XG4gICAgY2FzZSAnbW9kdWxhcic6XG4gICAgICBlb2xSZWNvdmVyeSA9IDAuNzI7XG4gICAgICBlb2xQZW5hbHR5Q28yID0gMDtcbiAgICAgIGJhc2VDaXJjdWxhcml0eSA9IDg0O1xuICAgICAgYnJlYWs7XG4gIH1cblxuICBjb25zdCBlb2xDbzJEZWx0YSA9IGVvbFBlbmFsdHlDbzIgLSB0b3RhbFVwZnJvbnRDbzJLZyAqIGVvbFJlY292ZXJ5ICogMC42NTtcbiAgY29uc3QgbmV0VXBmcm9udENvMktnID0gTWF0aC5tYXgoMC4wOCwgdG90YWxVcGZyb250Q28yS2cgKyBlb2xDbzJEZWx0YSk7XG4gIGNvbnN0IG5ldFVwZnJvbnRXYXRlckwgPSBNYXRoLm1heCg0LCB0b3RhbFVwZnJvbnRXYXRlckwgKiAoMSAtIGVvbFJlY292ZXJ5ICogMC40NSkpO1xuICBjb25zdCBuZXRVcGZyb250RW5lcmd5S3doID0gTWF0aC5tYXgoMC4yNSwgdG90YWxVcGZyb250RW5lcmd5S3doICogKDEgLSBlb2xSZWNvdmVyeSAqIDAuNTUpKTtcblxuICAvLyA0LiBVc2UtUGhhc2UgcGVyIHVzZVxuICBjb25zdCB1c2VDbzJQZXJVc2UgPSBoZXJvLnVzZVBoYXNlUGVyVXNlLmNvMktnICogKGNvbnRyb2xzLmVuZXJneVNvdXJjZSA9PT0gJ3JlbmV3YWJsZScgPyAwLjY1IDogMS4wKTtcbiAgY29uc3QgdXNlV2F0ZXJQZXJVc2UgPSBoZXJvLnVzZVBoYXNlUGVyVXNlLndhdGVyTCAqICgxIC0gMC4zNSAqIHdhdGVyRWZmKTtcbiAgY29uc3QgdXNlRW5lcmd5UGVyVXNlID0gaGVyby51c2VQaGFzZVBlclVzZS5lbmVyZ3lLd2ggKiAoY29udHJvbHMuZW5lcmd5U291cmNlID09PSAncmVuZXdhYmxlJyA/IDAuNyA6IDEuMCk7XG5cbiAgY29uc3QgY28yUGVyVXNlS2cgPSBuZXRVcGZyb250Q28yS2cgLyByZXVzZXMgKyB1c2VDbzJQZXJVc2U7XG4gIGNvbnN0IHdhdGVyUGVyVXNlTCA9IG5ldFVwZnJvbnRXYXRlckwgLyByZXVzZXMgKyB1c2VXYXRlclBlclVzZTtcbiAgY29uc3QgZW5lcmd5UGVyVXNlS3doID0gbmV0VXBmcm9udEVuZXJneUt3aCAvIHJldXNlcyArIHVzZUVuZXJneVBlclVzZTtcblxuICBjb25zdCBjaXJjdWxhcml0eVBjdCA9IE1hdGgucm91bmQoXG4gICAgTWF0aC5tYXgoXG4gICAgICA1LFxuICAgICAgTWF0aC5taW4oXG4gICAgICAgIDEwMCxcbiAgICAgICAgYmFzZUNpcmN1bGFyaXR5ICtcbiAgICAgICAgICByZWN5Y2xlZCAqIDExICtcbiAgICAgICAgICAoY29udHJvbHMuZW5lcmd5U291cmNlID09PSAncmVuZXdhYmxlJyA/IDUgOiAwKSArXG4gICAgICAgICAgKHJldXNlcyA+PSA0MCA/IDQgOiAwKSAtXG4gICAgICAgICAgKHdhdGVyRGVwbGV0aW9uV2FybmluZyA/IDggOiAwKSxcbiAgICAgICksXG4gICAgKSxcbiAgKTtcblxuICAvLyBCcmVhay1ldmVuIHJldXNlcyBhZ2FpbnN0IGVhY2ggYWx0ZXJuYXRpdmUgKG9uIENPMiBwZXIgdXNlKVxuICBjb25zdCBicmVha0V2ZW5SZXVzZXM6IFtudW1iZXIsIG51bWJlcl0gPSBbMCwgMV0ubWFwKChpZHgpID0+IHtcbiAgICBjb25zdCBhbHQgPSBzcGVjLmFsdGVybmF0aXZlc1tpZHhdO1xuICAgIGNvbnN0IG1hcmdpbiA9IGFsdC5jbzJQZXJVc2VLZyAtIHVzZUNvMlBlclVzZTtcbiAgICBpZiAobWFyZ2luIDw9IDAuMDAxKSByZXR1cm4gOTk5O1xuICAgIHJldHVybiBNYXRoLm1heCgxLCBNYXRoLmNlaWwobmV0VXBmcm9udENvMktnIC8gbWFyZ2luKSk7XG4gIH0pIGFzIFtudW1iZXIsIG51bWJlcl07XG5cbiAgLy8gVW5pZmllZCBJbXBhY3QgSW5kZXggZm9yIHRoZSBCYWxhbmNlIFNjYWxlIEZ1bGNydW0gKGxvd2VyID0gZ3JlZW5lcilcbiAgY29uc3QgY29tcHV0ZUltcGFjdEluZGV4ID0gKGNvMjogbnVtYmVyLCB3YXRlcjogbnVtYmVyLCBlbmVyZ3k6IG51bWJlciwgY2lyY3VsYXJpdHk6IG51bWJlcik6IG51bWJlciA9PiB7XG4gICAgY29uc3QgY28yTm9ybSA9IGNvMiAvIDAuMDQ7ICAgICAgICAgLy8gfjEuMCBhcm91bmQgNDBnIENPMmVcbiAgICBjb25zdCB3YXRlck5vcm0gPSB3YXRlciAvIDQuMDsgICAgICAvLyB+MS4wIGFyb3VuZCA0TCB3YXRlclxuICAgIGNvbnN0IGVuZXJneU5vcm0gPSBlbmVyZ3kgLyAwLjE2OyAgIC8vIH4xLjAgYXJvdW5kIDE2MFdoXG4gICAgY29uc3Qgd2FzdGVQZW5hbHR5ID0gKDEwMCAtIGNpcmN1bGFyaXR5KSAvIDEwMDsgLy8gMC4uMVxuICAgIHJldHVybiBjbzJOb3JtICogMC40NSArIHdhdGVyTm9ybSAqIDAuMjIgKyBlbmVyZ3lOb3JtICogMC4xOCArIHdhc3RlUGVuYWx0eSAqIDAuMzU7XG4gIH07XG5cbiAgY29uc3QgaGVyb0ltcGFjdEluZGV4ID0gY29tcHV0ZUltcGFjdEluZGV4KGNvMlBlclVzZUtnLCB3YXRlclBlclVzZUwsIGVuZXJneVBlclVzZUt3aCwgY2lyY3VsYXJpdHlQY3QpO1xuICBjb25zdCBhbHRJbXBhY3RJbmRpY2VzOiBbbnVtYmVyLCBudW1iZXJdID0gW1xuICAgIGNvbXB1dGVJbXBhY3RJbmRleChcbiAgICAgIHNwZWMuYWx0ZXJuYXRpdmVzWzBdLmNvMlBlclVzZUtnLFxuICAgICAgc3BlYy5hbHRlcm5hdGl2ZXNbMF0ud2F0ZXJQZXJVc2VMLFxuICAgICAgc3BlYy5hbHRlcm5hdGl2ZXNbMF0uZW5lcmd5UGVyVXNlS3doLFxuICAgICAgc3BlYy5hbHRlcm5hdGl2ZXNbMF0uY2lyY3VsYXJpdHlQY3QsXG4gICAgKSxcbiAgICBjb21wdXRlSW1wYWN0SW5kZXgoXG4gICAgICBzcGVjLmFsdGVybmF0aXZlc1sxXS5jbzJQZXJVc2VLZyxcbiAgICAgIHNwZWMuYWx0ZXJuYXRpdmVzWzFdLndhdGVyUGVyVXNlTCxcbiAgICAgIHNwZWMuYWx0ZXJuYXRpdmVzWzFdLmVuZXJneVBlclVzZUt3aCxcbiAgICAgIHNwZWMuYWx0ZXJuYXRpdmVzWzFdLmNpcmN1bGFyaXR5UGN0LFxuICAgICksXG4gIF07XG5cbiAgY29uc3QgYmVhdHNBbHQ6IFtib29sZWFuLCBib29sZWFuXSA9IFtcbiAgICBoZXJvSW1wYWN0SW5kZXggPCBhbHRJbXBhY3RJbmRpY2VzWzBdICYmIGNvMlBlclVzZUtnIDw9IHNwZWMuYWx0ZXJuYXRpdmVzWzBdLmNvMlBlclVzZUtnICogMS4wNSxcbiAgICBoZXJvSW1wYWN0SW5kZXggPCBhbHRJbXBhY3RJbmRpY2VzWzFdICYmIGNvMlBlclVzZUtnIDw9IHNwZWMuYWx0ZXJuYXRpdmVzWzFdLmNvMlBlclVzZUtnICogMS4wNSxcbiAgXTtcbiAgY29uc3QgYmVhdHNCb3RoID0gYmVhdHNBbHRbMF0gJiYgYmVhdHNBbHRbMV07XG5cbiAgLy8gU3RhZ2Ugc2hhcmVzIGZvciB0aGUgNS1zdGFnZSBMaWZlY3ljbGUgV2hlZWwgdmlzdWFsaXphdGlvblxuICBjb25zdCByYXdTdGFnZXM6IFJlY29yZDxTdGFnZUlkLCBudW1iZXI+ID0ge1xuICAgIGV4dHJhY3Rpb246IE1hdGgubWF4KDAuMDUsIGV4dENvMiksXG4gICAgbWFudWZhY3R1cmluZzogTWF0aC5tYXgoMC4wNSwgbWZnQ28yKSxcbiAgICBzaGlwcGluZzogTWF0aC5tYXgoMC4wMywgc2hpcENvMiksXG4gICAgdXNlOiBNYXRoLm1heCgwLjA0LCB1c2VDbzJQZXJVc2UgKiByZXVzZXMpLFxuICAgIGVvbDogTWF0aC5tYXgoMC4wNSwgY29udHJvbHMuZW9sTW9kZSA9PT0gJ21vZHVsYXInID8gMC4wOCA6IDAuMjIgKyBlb2xQZW5hbHR5Q28yKSxcbiAgfTtcbiAgY29uc3Qgc3RhZ2VTdW0gPVxuICAgIHJhd1N0YWdlcy5leHRyYWN0aW9uICsgcmF3U3RhZ2VzLm1hbnVmYWN0dXJpbmcgKyByYXdTdGFnZXMuc2hpcHBpbmcgKyByYXdTdGFnZXMudXNlICsgcmF3U3RhZ2VzLmVvbDtcbiAgY29uc3Qgc3RhZ2VTaGFyZXM6IFJlY29yZDxTdGFnZUlkLCBudW1iZXI+ID0ge1xuICAgIGV4dHJhY3Rpb246IHJhd1N0YWdlcy5leHRyYWN0aW9uIC8gc3RhZ2VTdW0sXG4gICAgbWFudWZhY3R1cmluZzogcmF3U3RhZ2VzLm1hbnVmYWN0dXJpbmcgLyBzdGFnZVN1bSxcbiAgICBzaGlwcGluZzogcmF3U3RhZ2VzLnNoaXBwaW5nIC8gc3RhZ2VTdW0sXG4gICAgdXNlOiByYXdTdGFnZXMudXNlIC8gc3RhZ2VTdW0sXG4gICAgZW9sOiByYXdTdGFnZXMuZW9sIC8gc3RhZ2VTdW0sXG4gIH07XG5cbiAgLy8gU3VzdGFpbmFiaWxpdHkgRW5naW5lZXIgU2NvcmUgKDAuLjEwMClcbiAgbGV0IHJhd1Njb3JlID0gMTg7XG4gIHJhd1Njb3JlICs9IE1hdGgucm91bmQocmVjeWNsZWQgKiAxNCk7XG4gIHJhd1Njb3JlICs9IE1hdGgucm91bmQod2F0ZXJFZmYgKiAxMik7XG4gIHJhd1Njb3JlICs9IGNvbnRyb2xzLmVuZXJneVNvdXJjZSA9PT0gJ3JlbmV3YWJsZScgPyAxOCA6IGNvbnRyb2xzLmVuZXJneVNvdXJjZSA9PT0gJ2dhcycgPyA4IDogMDtcbiAgcmF3U2NvcmUgKz0gY29udHJvbHMuc2hpcHBpbmdNb2RlID09PSAnbG9jYWxfZXYnID8gMTAgOiBjb250cm9scy5zaGlwcGluZ01vZGUgPT09ICdyYWlsJyA/IDUgOiAwO1xuICByYXdTY29yZSArPVxuICAgIGNvbnRyb2xzLmVvbE1vZGUgPT09ICdtb2R1bGFyJ1xuICAgICAgPyAxNlxuICAgICAgOiBjb250cm9scy5lb2xNb2RlID09PSAnZG93bmN5Y2xpbmcnXG4gICAgICAgID8gOFxuICAgICAgICA6IGNvbnRyb2xzLmVvbE1vZGUgPT09ICdpbmNpbmVyYXRpb24nXG4gICAgICAgICAgPyAyXG4gICAgICAgICAgOiAwO1xuICBpZiAoYmVhdHNBbHRbMF0pIHJhd1Njb3JlICs9IDY7XG4gIGlmIChiZWF0c0FsdFsxXSkgcmF3U2NvcmUgKz0gNjtcbiAgcmF3U2NvcmUgLT0gZGVwbGV0aW9uUGVuYWx0eTtcblxuICBjb25zdCBzY29yZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgcmF3U2NvcmUpKTtcbiAgY29uc3QgZ3JhZGU6IEF1ZGl0UmVzdWx0WydncmFkZSddID1cbiAgICBzY29yZSA+PSA5MiAmJiBiZWF0c0JvdGggJiYgIXdhdGVyRGVwbGV0aW9uV2FybmluZ1xuICAgICAgPyAnQSsnXG4gICAgICA6IHNjb3JlID49IDgwXG4gICAgICAgID8gJ0EnXG4gICAgICAgIDogc2NvcmUgPj0gNjRcbiAgICAgICAgICA/ICdCJ1xuICAgICAgICAgIDogc2NvcmUgPj0gNDVcbiAgICAgICAgICAgID8gJ0MnXG4gICAgICAgICAgICA6ICdEJztcblxuICBjb25zdCBjYXJib25aZXJvQ2VydGlmaWVkID1cbiAgICBncmFkZSA9PT0gJ0ErJyAmJlxuICAgIGNvbnRyb2xzLmVuZXJneVNvdXJjZSA9PT0gJ3JlbmV3YWJsZScgJiZcbiAgICBjb250cm9scy5lb2xNb2RlID09PSAnbW9kdWxhcicgJiZcbiAgICBiZWF0c0JvdGggJiZcbiAgICAhd2F0ZXJEZXBsZXRpb25XYXJuaW5nO1xuXG4gIHJldHVybiB7XG4gICAgdG90YWxVcGZyb250Q28yS2csXG4gICAgbmV0VXBmcm9udENvMktnLFxuICAgIGNvMlBlclVzZUtnLFxuICAgIHdhdGVyUGVyVXNlTCxcbiAgICBlbmVyZ3lQZXJVc2VLd2gsXG4gICAgY2lyY3VsYXJpdHlQY3QsXG4gICAgd2F0ZXJEZXBsZXRpb25XYXJuaW5nLFxuICAgIHdhdGVyU3RyZXNzUGN0LFxuICAgIGRlcGxldGlvblBlbmFsdHksXG4gICAgc3RhZ2VTaGFyZXMsXG4gICAgYnJlYWtkb3duOiB7XG4gICAgICBleHRyYWN0aW9uQ28yOiBleHRDbzIsXG4gICAgICBtYW51ZmFjdHVyaW5nQ28yOiBtZmdDbzIsXG4gICAgICBzaGlwcGluZ0NvMjogc2hpcENvMixcbiAgICAgIHVzZUNvMjogdXNlQ28yUGVyVXNlICogcmV1c2VzLFxuICAgICAgZW9sQ28yRGVsdGEsXG4gICAgfSxcbiAgICBicmVha0V2ZW5SZXVzZXMsXG4gICAgaGVyb0ltcGFjdEluZGV4LFxuICAgIGFsdEltcGFjdEluZGljZXMsXG4gICAgYmVhdHNBbHQsXG4gICAgYmVhdHNCb3RoLFxuICAgIHNjb3JlLFxuICAgIGdyYWRlLFxuICAgIGNhcmJvblplcm9DZXJ0aWZpZWQsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRFbmdpbmVlclJhbmsodG90YWxTY29yZTogbnVtYmVyLCBiYWRnZXNDb3VudDogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKGJhZGdlc0NvdW50ID49IDYgfHwgdG90YWxTY29yZSA+PSAyNzApIHJldHVybiAnQ2hpZWYgU3VzdGFpbmFiaWxpdHkgRW5naW5lZXInO1xuICBpZiAoYmFkZ2VzQ291bnQgPj0gNCB8fCB0b3RhbFNjb3JlID49IDE5MCkgcmV0dXJuICdDaXJjdWxhciBEZXNpZ24gTGVhZCc7XG4gIGlmIChiYWRnZXNDb3VudCA+PSAyIHx8IHRvdGFsU2NvcmUgPj0gMTEwKSByZXR1cm4gJ0xDQSBFY28tQXVkaXRvcic7XG4gIHJldHVybiAnSnVuaW9yIExhYiBBbmFseXN0Jztcbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQVVESVRfT1JERVIsIGNyZWF0ZURlZmF1bHRDb250cm9scyB9IGZyb20gJy4uL2RhdGEvcHJvZHVjdHMnO1xuaW1wb3J0IHR5cGUgeyBBdWRpdENvbnRyb2xzU3RhdGUsIEF1ZGl0SWQsIFNhdmVkTGFiUHJvZ3Jlc3MgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IFNUT1JBR0VfS0VZID0gJ2NpcmN1bGFyX2Rlc2lnbl9sYWJfdjEnO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlRGVmYXVsdFByb2dyZXNzKCk6IFNhdmVkTGFiUHJvZ3Jlc3Mge1xuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgY29tcGxldGVkQXVkaXRzOiBbXSxcbiAgICBiZXN0U2NvcmVzOiB7IGJhZ3M6IDAsIGJvdHRsZXM6IDAsIGN1cHM6IDAgfSxcbiAgICB1bmxvY2tlZEJhZGdlczogW10sXG4gICAgc2VlblBvcHVwczogW10sXG4gICAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxuICAgIGNvbnRyb2xzQnlBdWRpdDoge1xuICAgICAgYmFnczogY3JlYXRlRGVmYXVsdENvbnRyb2xzKCdiYWdzJyksXG4gICAgICBib3R0bGVzOiBjcmVhdGVEZWZhdWx0Q29udHJvbHMoJ2JvdHRsZXMnKSxcbiAgICAgIGN1cHM6IGNyZWF0ZURlZmF1bHRDb250cm9scygnY3VwcycpLFxuICAgIH0sXG4gIH07XG59XG5cbmZ1bmN0aW9uIHNhbml0aXplQ29udHJvbHMoYXVkaXRJZDogQXVkaXRJZCwgcmF3OiB1bmtub3duKTogQXVkaXRDb250cm9sc1N0YXRlIHtcbiAgY29uc3QgZGVmID0gY3JlYXRlRGVmYXVsdENvbnRyb2xzKGF1ZGl0SWQpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIGRlZjtcbiAgY29uc3Qgb2JqID0gcmF3IGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICBjb25zdCBlbmVyZ3lTb3VyY2UgPVxuICAgIG9iai5lbmVyZ3lTb3VyY2UgPT09ICdjb2FsJyB8fCBvYmouZW5lcmd5U291cmNlID09PSAnZ2FzJyB8fCBvYmouZW5lcmd5U291cmNlID09PSAncmVuZXdhYmxlJ1xuICAgICAgPyBvYmouZW5lcmd5U291cmNlXG4gICAgICA6IGRlZi5lbmVyZ3lTb3VyY2U7XG4gIGNvbnN0IHNoaXBwaW5nTW9kZSA9XG4gICAgb2JqLnNoaXBwaW5nTW9kZSA9PT0gJ2dsb2JhbCcgfHwgb2JqLnNoaXBwaW5nTW9kZSA9PT0gJ3JhaWwnIHx8IG9iai5zaGlwcGluZ01vZGUgPT09ICdsb2NhbF9ldidcbiAgICAgID8gb2JqLnNoaXBwaW5nTW9kZVxuICAgICAgOiBkZWYuc2hpcHBpbmdNb2RlO1xuICBjb25zdCBlb2xNb2RlID1cbiAgICBvYmouZW9sTW9kZSA9PT0gJ2xhbmRmaWxsJyB8fFxuICAgIG9iai5lb2xNb2RlID09PSAnaW5jaW5lcmF0aW9uJyB8fFxuICAgIG9iai5lb2xNb2RlID09PSAnZG93bmN5Y2xpbmcnIHx8XG4gICAgb2JqLmVvbE1vZGUgPT09ICdtb2R1bGFyJ1xuICAgICAgPyBvYmouZW9sTW9kZVxuICAgICAgOiBkZWYuZW9sTW9kZTtcbiAgcmV0dXJuIHtcbiAgICByZWN5Y2xlZFBjdDogTnVtYmVyLmlzRmluaXRlKG9iai5yZWN5Y2xlZFBjdCkgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIE51bWJlcihvYmoucmVjeWNsZWRQY3QpKSkgOiBkZWYucmVjeWNsZWRQY3QsXG4gICAgd2F0ZXJFZmZpY2llbmN5OiBOdW1iZXIuaXNGaW5pdGUob2JqLndhdGVyRWZmaWNpZW5jeSlcbiAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBOdW1iZXIob2JqLndhdGVyRWZmaWNpZW5jeSkpKVxuICAgICAgOiBkZWYud2F0ZXJFZmZpY2llbmN5LFxuICAgIGVuZXJneVNvdXJjZSxcbiAgICBzaGlwcGluZ01vZGUsXG4gICAgcmV1c2VzOiBOdW1iZXIuaXNGaW5pdGUob2JqLnJldXNlcykgPyBNYXRoLm1heCgxLCBNYXRoLm1pbigxNTAsIE1hdGgucm91bmQoTnVtYmVyKG9iai5yZXVzZXMpKSkpIDogZGVmLnJldXNlcyxcbiAgICBlb2xNb2RlLFxuICAgIGNvbXBhcmVJbmRleDogb2JqLmNvbXBhcmVJbmRleCA9PT0gMCA/IDAgOiAxLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZExhYlByb2dyZXNzKCk6IFByb21pc2U8U2F2ZWRMYWJQcm9ncmVzcz4ge1xuICBjb25zdCBkZWZhdWx0cyA9IGNyZWF0ZURlZmF1bHRQcm9ncmVzcygpO1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlZExhYlByb2dyZXNzPiB8IG51bGw+KFNUT1JBR0VfS0VZLCBudWxsKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybiBkZWZhdWx0cztcblxuICBjb25zdCBiZXN0U2NvcmVzID0geyAuLi5kZWZhdWx0cy5iZXN0U2NvcmVzIH07XG4gIGlmIChyYXcuYmVzdFNjb3JlcyAmJiB0eXBlb2YgcmF3LmJlc3RTY29yZXMgPT09ICdvYmplY3QnKSB7XG4gICAgZm9yIChjb25zdCBpZCBvZiBBVURJVF9PUkRFUikge1xuICAgICAgY29uc3QgdmFsID0gKHJhdy5iZXN0U2NvcmVzIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVtpZF07XG4gICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKHZhbCkpIGJlc3RTY29yZXNbaWRdID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBOdW1iZXIodmFsKSkpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGNvbnRyb2xzQnlBdWRpdCA9IHsgLi4uZGVmYXVsdHMuY29udHJvbHNCeUF1ZGl0IH07XG4gIGlmIChyYXcuY29udHJvbHNCeUF1ZGl0ICYmIHR5cGVvZiByYXcuY29udHJvbHNCeUF1ZGl0ID09PSAnb2JqZWN0Jykge1xuICAgIGZvciAoY29uc3QgaWQgb2YgQVVESVRfT1JERVIpIHtcbiAgICAgIGNvbnRyb2xzQnlBdWRpdFtpZF0gPSBzYW5pdGl6ZUNvbnRyb2xzKGlkLCAocmF3LmNvbnRyb2xzQnlBdWRpdCBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilbaWRdKTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgY29tcGxldGVkQXVkaXRzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRBdWRpdHMpXG4gICAgICA/IHJhdy5jb21wbGV0ZWRBdWRpdHMuZmlsdGVyKCh4KTogeCBpcyBBdWRpdElkID0+IEFVRElUX09SREVSLmluY2x1ZGVzKHggYXMgQXVkaXRJZCkpXG4gICAgICA6IFtdLFxuICAgIGJlc3RTY29yZXMsXG4gICAgdW5sb2NrZWRCYWRnZXM6IEFycmF5LmlzQXJyYXkocmF3LnVubG9ja2VkQmFkZ2VzKVxuICAgICAgPyByYXcudW5sb2NrZWRCYWRnZXMuZmlsdGVyKCh4KTogeCBpcyBzdHJpbmcgPT4gdHlwZW9mIHggPT09ICdzdHJpbmcnKVxuICAgICAgOiBbXSxcbiAgICBzZWVuUG9wdXBzOiBBcnJheS5pc0FycmF5KHJhdy5zZWVuUG9wdXBzKVxuICAgICAgPyByYXcuc2VlblBvcHVwcy5maWx0ZXIoKHgpOiB4IGlzIHN0cmluZyA9PiB0eXBlb2YgeCA9PT0gJ3N0cmluZycpXG4gICAgICA6IFtdLFxuICAgIHR1dG9yaWFsQ29tcGxldGVkOiBCb29sZWFuKHJhdy50dXRvcmlhbENvbXBsZXRlZCksXG4gICAgY29udHJvbHNCeUF1ZGl0LFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcGVyc2lzdExhYlByb2dyZXNzKHByb2dyZXNzOiBTYXZlZExhYlByb2dyZXNzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwgcHJvZ3Jlc3MpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYmluZExhYkF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlZExhYlByb2dyZXNzKTogKCkgPT4gdm9pZCB7XG4gIHJldHVybiByZWdpc3RlckF1dG9TYXZlKCgpID0+IGdldFNuYXBzaG90KCksIHsga2V5OiBTVE9SQUdFX0tFWSwgaW50ZXJ2YWxNczogMTIwMDAgfSk7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBHbG9zc2FyeUVudHJ5IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR0xPU1NBUllfRU5UUklFUzogR2xvc3NhcnlFbnRyeVtdID0gW1xuICB7XG4gICAgdGVybTogJ0xpZmUtQ3ljbGUgQXNzZXNzbWVudCAoTENBKScsXG4gICAgY2F0ZWdvcnk6ICdDb3JlIE1ldGhvZCcsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgZnVsbCBlbnZpcm9ubWVudGFsIHJlcG9ydCBjYXJkIHRoYXQgbWVhc3VyZXMgYSBwcm9kdWN0XHUyMDE5cyBpbXBhY3QgZnJvbSByYXcgbWF0ZXJpYWxzIGFsbCB0aGUgd2F5IHRvIGRpc3Bvc2FsIG9yIHJlY3ljbGluZy4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnRW5naW5lZXJzIHVzZSBMQ0EgdG8gY29tcGFyZSB3aGV0aGVyIGEgY290dG9uIHRvdGUsIHBhcGVyIGJhZywgb3IgcGxhc3RpYyBiYWcgY3JlYXRlcyBsZXNzIHRvdGFsIHBvbGx1dGlvbiBvdmVyIGl0cyBsaWZldGltZS4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0VtYm9kaWVkIENhcmJvbicsXG4gICAgY2F0ZWdvcnk6ICdNYW51ZmFjdHVyaW5nJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQWxsIHRoZSBncmVlbmhvdXNlIGdhc2VzIChtZWFzdXJlZCBpbiBDT1x1MjA4MmUpIGVtaXR0ZWQgd2hpbGUgZXh0cmFjdGluZyBtYXRlcmlhbHMsIG1ha2luZyBwYXJ0cyBpbiBmYWN0b3JpZXMsIGFuZCBzaGlwcGluZyBhIHByb2R1Y3QgYmVmb3JlIHlvdSBldmVuIHVzZSBpdC4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnQSBzdGFpbmxlc3Mgc3RlZWwgYm90dGxlIGhhcyBoaWdoIGVtYm9kaWVkIGNhcmJvbiBmcm9tIHNtZWx0aW5nIG1ldGFsXHUyMDE0c3dpdGNoaW5nIHRoZSBmYWN0b3J5IHRvIHNvbGFyIHBvd2VyIHNsYXNoZXMgdGhhdCB1cGZyb250IGNhcmJvbi4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0JyZWFrLUV2ZW4gUmV1c2UgUG9pbnQnLFxuICAgIGNhdGVnb3J5OiAnVXNlIFBoYXNlJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnVGhlIGV4YWN0IG51bWJlciBvZiB0aW1lcyB5b3UgbXVzdCByZXVzZSBhIGR1cmFibGUgcHJvZHVjdCBzbyBpdHMgZm9vdHByaW50IHBlciB1c2UgYmVjb21lcyBzbWFsbGVyIHRoYW4gYSBzaW5nbGUtdXNlIGRpc3Bvc2FibGUuJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0lmIGEgY290dG9uIHRvdGUgdGFrZXMgMzBcdTAwRDcgbW9yZSBjYXJib24gdG8gbWFrZSB0aGFuIGEgcGxhc3RpYyBiYWcsIHJldXNpbmcgaXQgMzErIHRpbWVzIG1ha2VzIHRoZSB0b3RlIHRoZSBncmVlbmVyIGNob2ljZSEnLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0NyYWRsZS10by1HcmF2ZSB2cy4gQ3JhZGxlLXRvLUNyYWRsZScsXG4gICAgY2F0ZWdvcnk6ICdDaXJjdWxhciBEZXNpZ24nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdDcmFkbGUtdG8tR3JhdmUgbWVhbnMgXCJtYWtlLCB1c2UsIGFuZCB0aHJvdyBhd2F5IGluIGEgbGFuZGZpbGwuXCIgQ3JhZGxlLXRvLUNyYWRsZSBkZXNpZ25zIHByb2R1Y3RzIHNvIG9sZCBtYXRlcmlhbHMgYmVjb21lIG51dHJpZW50cyBvciBwYXJ0cyBmb3IgYnJhbmQtbmV3IHByb2R1Y3RzLicsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdBIG1vZHVsYXIgc3RlZWwgYm90dGxlIHdpdGggcmVwbGFjZWFibGUgc2VhbHMgYW5kIDEwMCUgcmVjeWNsYWJsZSBtZXRhbCBrZWVwcyBtYXRlcmlhbHMgbG9vcGluZyBmb3JldmVyLicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnV2F0ZXIgRm9vdHByaW50ICYgRGVwbGV0aW9uJyxcbiAgICBjYXRlZ29yeTogJ0V4dHJhY3Rpb24nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgdG90YWwgZnJlc2ggd2F0ZXIgdXNlZCB0byBncm93IGNyb3BzLCBjb29sIG1hY2hpbmVyeSwgb3IgcHJvY2VzcyByYXcgbWF0ZXJpYWxzLiBQdWxsaW5nIHdhdGVyIGZhc3RlciB0aGFuIG5hdHVyZSByZWZpbGxzIGl0IGNhdXNlcyB3YXRlciBkZXBsZXRpb24uJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ1ZpcmdpbiBpcnJpZ2F0ZWQgY290dG9uIGlzIHZlcnkgdGhpcnN0eTsgdXNpbmcgcmVjeWNsZWQgY290dG9uIGFuZCBkcmlwIGlycmlnYXRpb24gY2FuIHNhdmUgb3ZlciA3MCUgb2YgdGhhdCB3YXRlci4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0Rvd25jeWNsaW5nIHZzLiBNb2R1bGFyIFJlY3ljbGluZycsXG4gICAgY2F0ZWdvcnk6ICdFbmQtb2YtTGlmZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0Rvd25jeWNsaW5nIHR1cm5zIHdhc3RlIGludG8gYSBsb3dlci1xdWFsaXR5IG1hdGVyaWFsIHRoYXQgZXZlbnR1YWxseSBiZWNvbWVzIHRyYXNoLiBNb2R1bGFyIHJlY3ljbGluZyBjbGVhbmx5IHNlcGFyYXRlcyBwYXJ0cyB0byByZWJ1aWxkIGhpZ2gtcXVhbGl0eSBwcm9kdWN0cy4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnVHVybmluZyBwbGFzdGljIGJvdHRsZXMgaW50byBvbmUtd2F5IHN0dWZmaW5nIGlzIGRvd25jeWNsaW5nOyBtZWx0aW5nIGNsZWFuIGFsdW1pbnVtIGNhbnMgYmFjayBpbnRvIG5ldyBjYW5zIGlzIGNsb3NlZC1sb29wIHJlY3ljbGluZy4nLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBHTE9TU0FSWV9FTlRSSUVTIH0gZnJvbSAnLi4vZGF0YS9nbG9zc2FyeSc7XG5pbXBvcnQgeyBBVURJVF9PUkRFUiwgQkFER0VTLCBQUk9EVUNUX0FVRElUUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuLi9kYXRhL3Byb2R1Y3RzJztcbmltcG9ydCB7IGdldEVuZ2luZWVyUmFuayB9IGZyb20gJy4uL3NpbS9sY2FFbmdpbmUnO1xuaW1wb3J0IHR5cGUge1xuICBBdWRpdENvbnRyb2xzU3RhdGUsXG4gIEF1ZGl0SWQsXG4gIEF1ZGl0UmVzdWx0LFxuICBDb25jZXB0UG9wdXAsXG4gIEVuZXJneVNvdXJjZSxcbiAgRW9sTW9kZSxcbiAgU2F2ZWRMYWJQcm9ncmVzcyxcbiAgU2hpcHBpbmdNb2RlLFxuICBTdGFnZUlkLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGFiVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0TGFiOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdEF1ZGl0OiAoaWQ6IEF1ZGl0SWQpID0+IHZvaWQ7XG4gIG9uU2VsZWN0U3RhZ2U6IChzdGFnZTogU3RhZ2VJZCkgPT4gdm9pZDtcbiAgb25VcGRhdGVDb250cm9sczogKHBhdGNoOiBQYXJ0aWFsPEF1ZGl0Q29udHJvbHNTdGF0ZT4sIHNvdXJjZT86ICdzbGlkZXInIHwgJ2RpYWwnIHwgJ2Nob2ljZScpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlQ29tcGFyZTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblR1dG9yaWFsTmV4dDogKCkgPT4gdm9pZDtcbiAgb25UdXRvcmlhbFByZXY6ICgpID0+IHZvaWQ7XG4gIG9uVHV0b3JpYWxTa2lwOiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnRUdXRvcmlhbDogKCkgPT4gdm9pZDtcbiAgb25EaXNtaXNzUG9wdXA6ICgpID0+IHZvaWQ7XG59XG5cbmNvbnN0IFNUQUdFX0xJU1Q6IEFycmF5PHsgaWQ6IFN0YWdlSWQ7IG51bTogc3RyaW5nOyBsYWJlbDogc3RyaW5nIH0+ID0gW1xuICB7IGlkOiAnZXh0cmFjdGlvbicsIG51bTogJzEnLCBsYWJlbDogJ0V4dHJhY3QnIH0sXG4gIHsgaWQ6ICdtYW51ZmFjdHVyaW5nJywgbnVtOiAnMicsIGxhYmVsOiAnRmFjdG9yeScgfSxcbiAgeyBpZDogJ3NoaXBwaW5nJywgbnVtOiAnMycsIGxhYmVsOiAnU2hpcCcgfSxcbiAgeyBpZDogJ3VzZScsIG51bTogJzQnLCBsYWJlbDogJ1JldXNlJyB9LFxuICB7IGlkOiAnZW9sJywgbnVtOiAnNScsIGxhYmVsOiAnQ3ljbGUnIH0sXG5dO1xuXG5leHBvcnQgY2xhc3MgTGFiVUkge1xuICBwcml2YXRlIGNiOiBMYWJVSUNhbGxiYWNrcztcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0UmVuZGVyZWRTdGFnZTogU3RhZ2VJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RSZW5kZXJlZEF1ZGl0OiBBdWRpdElkIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByYW5rVGV4dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYXVkaXRUYWJzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJhZGdlc0J0bkNvdW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBxdWVzdGlvblJpYmJvbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGVwbGV0aW9uQmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmb290cHJpbnRTdHJpcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VUYWJzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGluc3BlY3RvckJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbXBhcmVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG5leHRTdGFnZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbERvY2s6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsU3RlcExhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsSGludDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0b3JpYWxQcmV2QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbE5leHRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0QmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29uY2VwdEJvZHk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmNlcHRUYWtlYXdheTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnbG9zc2FyeU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYWRnZXNNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFkZ2VzR3JpZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFkZ2VUb2FzdDogSFRNTEVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBMYWJVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMubXVzdCgnI3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLnJhbmtUZXh0ID0gdGhpcy5tdXN0KCcjcmFuay10ZXh0Jyk7XG4gICAgdGhpcy5hdWRpdFRhYnNFbCA9IHRoaXMubXVzdCgnI2F1ZGl0LXRhYnMnKTtcbiAgICB0aGlzLmJhZGdlc0J0bkNvdW50ID0gdGhpcy5tdXN0KCcjYmFkZ2VzLWNvdW50Jyk7XG4gICAgdGhpcy5tdXRlQnRuID0gdGhpcy5tdXN0KCcjbXV0ZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnF1ZXN0aW9uUmliYm9uID0gdGhpcy5tdXN0KCcjcXVlc3Rpb24tcmliYm9uJyk7XG4gICAgdGhpcy5kZXBsZXRpb25CYW5uZXIgPSB0aGlzLm11c3QoJyNkZXBsZXRpb24tYmFubmVyJyk7XG4gICAgdGhpcy5mb290cHJpbnRTdHJpcCA9IHRoaXMubXVzdCgnI2Zvb3RwcmludC1zdHJpcCcpO1xuICAgIHRoaXMuc3RhZ2VUYWJzRWwgPSB0aGlzLm11c3QoJyNzdGFnZS10YWJzJyk7XG4gICAgdGhpcy5pbnNwZWN0b3JCb2R5ID0gdGhpcy5tdXN0KCcjaW5zcGVjdG9yLWJvZHknKTtcbiAgICB0aGlzLmNvbXBhcmVCdG4gPSB0aGlzLm11c3QoJyNjb21wYXJlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubmV4dFN0YWdlQnRuID0gdGhpcy5tdXN0KCcjbmV4dC1zdGFnZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMudHV0b3JpYWxEb2NrID0gdGhpcy5tdXN0KCcjdHV0b3JpYWwtZG9jaycpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwTGFiZWwgPSB0aGlzLm11c3QoJyN0dXRvcmlhbC1zdGVwLWxhYmVsJyk7XG4gICAgdGhpcy50dXRvcmlhbFRpdGxlID0gdGhpcy5tdXN0KCcjdHV0b3JpYWwtdGl0bGUnKTtcbiAgICB0aGlzLnR1dG9yaWFsQm9keSA9IHRoaXMubXVzdCgnI3R1dG9yaWFsLWJvZHknKTtcbiAgICB0aGlzLnR1dG9yaWFsSGludCA9IHRoaXMubXVzdCgnI3R1dG9yaWFsLWhpbnQnKTtcbiAgICB0aGlzLnR1dG9yaWFsUHJldkJ0biA9IHRoaXMubXVzdCgnI3R1dG9yaWFsLXByZXYtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50dXRvcmlhbE5leHRCdG4gPSB0aGlzLm11c3QoJyN0dXRvcmlhbC1uZXh0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5jb25jZXB0TW9kYWwgPSB0aGlzLm11c3QoJyNjb25jZXB0LW1vZGFsJyk7XG4gICAgdGhpcy5jb25jZXB0QmFkZ2UgPSB0aGlzLm11c3QoJyNjb25jZXB0LWJhZGdlJyk7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUgPSB0aGlzLm11c3QoJyNjb25jZXB0LXRpdGxlJyk7XG4gICAgdGhpcy5jb25jZXB0Qm9keSA9IHRoaXMubXVzdCgnI2NvbmNlcHQtYm9keScpO1xuICAgIHRoaXMuY29uY2VwdFRha2Vhd2F5ID0gdGhpcy5tdXN0KCcjY29uY2VwdC10YWtlYXdheScpO1xuXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsID0gdGhpcy5tdXN0KCcjZ2xvc3NhcnktbW9kYWwnKTtcbiAgICB0aGlzLmJhZGdlc01vZGFsID0gdGhpcy5tdXN0KCcjYmFkZ2VzLW1vZGFsJyk7XG4gICAgdGhpcy5iYWRnZXNHcmlkID0gdGhpcy5tdXN0KCcjYmFkZ2VzLWdyaWQnKTtcbiAgICB0aGlzLmJhZGdlVG9hc3QgPSB0aGlzLm11c3QoJyNiYWRnZS10b2FzdCcpO1xuXG4gICAgdGhpcy5iaW5kU3RhdGljRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXJHbG9zc2FyeU9uY2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgbXVzdChzZWxlY3Rvcjogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oc2VsZWN0b3IpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyByZXF1aXJlZCBET00gZWxlbWVudDogJHtzZWxlY3Rvcn1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTdGF0aWNFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5tdXN0KCcjc3RhcnQtbGFiLWJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblN0YXJ0TGFiKCkpO1xuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMuY29tcGFyZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVDb21wYXJlKCkpO1xuXG4gICAgdGhpcy5uZXh0U3RhZ2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBjdXJyZW50ID0gdGhpcy5sYXN0UmVuZGVyZWRTdGFnZSA/PyAnZXh0cmFjdGlvbic7XG4gICAgICBjb25zdCBpZHggPSBTVEFHRV9MSVNULmZpbmRJbmRleCgocykgPT4gcy5pZCA9PT0gY3VycmVudCk7XG4gICAgICBjb25zdCBuZXh0ID0gU1RBR0VfTElTVFsoaWR4ICsgMSkgJSBTVEFHRV9MSVNULmxlbmd0aF0uaWQ7XG4gICAgICB0aGlzLmNiLm9uU2VsZWN0U3RhZ2UobmV4dCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11c3QoJyNoZWxwLXR1dG9yaWFsLWJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJlc3RhcnRUdXRvcmlhbCgpKTtcbiAgICB0aGlzLm11c3QoJyNnbG9zc2FyeS1idG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKSk7XG4gICAgdGhpcy5tdXN0KCcjY2xvc2UtZ2xvc3NhcnktYnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJykpO1xuICAgIHRoaXMubXVzdCgnI2JhZGdlcy1idG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYmFkZ2VzTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJykpO1xuICAgIHRoaXMubXVzdCgnI2Nsb3NlLWJhZGdlcy1idG4nKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYmFkZ2VzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJykpO1xuXG4gICAgdGhpcy50dXRvcmlhbFByZXZCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVHV0b3JpYWxQcmV2KCkpO1xuICAgIHRoaXMudHV0b3JpYWxOZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblR1dG9yaWFsTmV4dCgpKTtcbiAgICB0aGlzLm11c3QoJyN0dXRvcmlhbC1za2lwLWJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblR1dG9yaWFsU2tpcCgpKTtcbiAgICB0aGlzLm11c3QoJyNjb25jZXB0LW9rLWJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkRpc21pc3NQb3B1cCgpKTtcblxuICAgIC8vIENsb3NlIG1vZGFscyB3aGVuIGNsaWNraW5nIGJhY2tkcm9wXG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5nbG9zc2FyeU1vZGFsKSB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgdGhpcy5iYWRnZXNNb2RhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMuYmFkZ2VzTW9kYWwpIHRoaXMuYmFkZ2VzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckdsb3NzYXJ5T25jZSgpOiB2b2lkIHtcbiAgICBjb25zdCBsaXN0ID0gdGhpcy5tdXN0KCcjZ2xvc3NhcnktbGlzdCcpO1xuICAgIGxpc3QuaW5uZXJIVE1MID0gR0xPU1NBUllfRU5UUklFUy5tYXAoXG4gICAgICAoZW50cnkpID0+IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+XG4gICAgICAgICAgPHNwYW4+JHtlbnRyeS50ZXJtfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImdsb3NzYXJ5LWNhdFwiPiR7ZW50cnkuY2F0ZWdvcnl9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2VudHJ5LnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgIDxwIGNsYXNzPVwiZ2xvc3NhcnktZXhcIj5FeGFtcGxlOiAke2VudHJ5LnJlYWxXb3JsZEV4YW1wbGV9PC9wPlxuICAgICAgPC9kaXY+YCxcbiAgICApLmpvaW4oJycpO1xuICB9XG5cbiAgc2V0VGl0bGVWaXNpYmxlKHZpc2libGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdmlzaWJsZSk7XG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLmFwcC1zaGVsbCcpPy5jbGFzc0xpc3QudG9nZ2xlKCd0aXRsZS1tb2RlJywgdmlzaWJsZSk7XG4gIH1cblxuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNyBNdXRlZCcgOiAnXHVEODNEXHVERDBBIEF1ZGlvJztcbiAgICB0aGlzLm11dGVCdG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcobXV0ZWQpKTtcbiAgfVxuXG4gIHNob3dDb25jZXB0UG9wdXAocG9wdXA6IENvbmNlcHRQb3B1cCB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIXBvcHVwKSB7XG4gICAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5jb25jZXB0QmFkZ2UudGV4dENvbnRlbnQgPSBwb3B1cC5iYWRnZVRleHQ7XG4gICAgdGhpcy5jb25jZXB0VGl0bGUudGV4dENvbnRlbnQgPSBwb3B1cC50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gcG9wdXAuYm9keTtcbiAgICB0aGlzLmNvbmNlcHRUYWtlYXdheS50ZXh0Q29udGVudCA9IHBvcHVwLnRha2Vhd2F5O1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuYmFkZ2VUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5iYWRnZVRvYXN0LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5iYWRnZVRvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9LCAzNDAwKTtcbiAgfVxuXG4gIHJlbmRlclR1dG9yaWFsKHN0ZXBJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHN0ZXBJbmRleCA8IDAgfHwgc3RlcEluZGV4ID49IFRVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy50dXRvcmlhbERvY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHN0ZXAgPSBUVVRPUklBTF9TVEVQU1tzdGVwSW5kZXhdO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwTGFiZWwudGV4dENvbnRlbnQgPSBgTGFiIEd1aWRlIFx1MDBCNyBTdGVwICR7c3RlcEluZGV4ICsgMX0gb2YgJHtUVVRPUklBTF9TVEVQUy5sZW5ndGh9YDtcbiAgICB0aGlzLnR1dG9yaWFsVGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMudHV0b3JpYWxCb2R5LnRleHRDb250ZW50ID0gc3RlcC5ib2R5O1xuICAgIHRoaXMudHV0b3JpYWxIaW50LnRleHRDb250ZW50ID0gc3RlcC5oaW50O1xuICAgIHRoaXMudHV0b3JpYWxQcmV2QnRuLnN0eWxlLmRpc3BsYXkgPSBzdGVwSW5kZXggPT09IDAgPyAnbm9uZScgOiAnaW5saW5lLWZsZXgnO1xuICAgIHRoaXMudHV0b3JpYWxOZXh0QnRuLnRleHRDb250ZW50ID0gc3RlcEluZGV4ID09PSBUVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxID8gJ1N0YXJ0IEF1ZGl0aW5nIScgOiAnTmV4dCBcdTIxOTInO1xuICAgIHRoaXMudHV0b3JpYWxEb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcmVuZGVyQWxsKFxuICAgIGF1ZGl0SWQ6IEF1ZGl0SWQsXG4gICAgYWN0aXZlU3RhZ2U6IFN0YWdlSWQsXG4gICAgY29udHJvbHM6IEF1ZGl0Q29udHJvbHNTdGF0ZSxcbiAgICByZXN1bHQ6IEF1ZGl0UmVzdWx0LFxuICAgIHByb2dyZXNzOiBTYXZlZExhYlByb2dyZXNzLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzcGVjID0gUFJPRFVDVF9BVURJVFNbYXVkaXRJZF07XG4gICAgY29uc3QgdG90YWxTY29yZSA9IHByb2dyZXNzLmJlc3RTY29yZXMuYmFncyArIHByb2dyZXNzLmJlc3RTY29yZXMuYm90dGxlcyArIHByb2dyZXNzLmJlc3RTY29yZXMuY3VwcztcbiAgICBjb25zdCByYW5rID0gZ2V0RW5naW5lZXJSYW5rKHRvdGFsU2NvcmUsIHByb2dyZXNzLnVubG9ja2VkQmFkZ2VzLmxlbmd0aCk7XG4gICAgdGhpcy5yYW5rVGV4dC50ZXh0Q29udGVudCA9IGAke3Jhbmt9IFx1MDBCNyAke3RvdGFsU2NvcmV9IHB0c2A7XG4gICAgdGhpcy5iYWRnZXNCdG5Db3VudC50ZXh0Q29udGVudCA9IGAke3Byb2dyZXNzLnVubG9ja2VkQmFkZ2VzLmxlbmd0aH0vJHtCQURHRVMubGVuZ3RofWA7XG5cbiAgICAvLyBBdWRpdCBTd2l0Y2hlciBUYWJzXG4gICAgdGhpcy5hdWRpdFRhYnNFbC5pbm5lckhUTUwgPSBBVURJVF9PUkRFUi5tYXAoKGlkKSA9PiB7XG4gICAgICBjb25zdCBhID0gUFJPRFVDVF9BVURJVFNbaWRdO1xuICAgICAgY29uc3QgZG9uZSA9IHByb2dyZXNzLmNvbXBsZXRlZEF1ZGl0cy5pbmNsdWRlcyhpZCk7XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9IGlkID09PSBhdWRpdElkO1xuICAgICAgcmV0dXJuIGA8YnV0dG9uIGNsYXNzPVwiYXVkaXQtdGFiICR7aXNBY3RpdmUgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtYXVkaXQ9XCIke2lkfVwiPlxuICAgICAgICA8c3Bhbj4ke2Euc2hvcnRUaXRsZX08L3NwYW4+XG4gICAgICAgICR7ZG9uZSA/ICc8c3BhbiBjbGFzcz1cImNoZWNrLWRvdFwiPlx1MjYwNTwvc3Bhbj4nIDogJyd9XG4gICAgICA8L2J1dHRvbj5gO1xuICAgIH0pLmpvaW4oJycpO1xuICAgIHRoaXMuYXVkaXRUYWJzRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWF1ZGl0XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblNlbGVjdEF1ZGl0KGJ0bi5kYXRhc2V0LmF1ZGl0IGFzIEF1ZGl0SWQpKTtcbiAgICB9KTtcblxuICAgIHRoaXMucXVlc3Rpb25SaWJib24udGV4dENvbnRlbnQgPSBzcGVjLnF1ZXN0aW9uO1xuXG4gICAgLy8gRGVwbGV0aW9uIHdhcm5pbmcgYmFubmVyXG4gICAgdGhpcy5kZXBsZXRpb25CYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIHJlc3VsdC53YXRlckRlcGxldGlvbldhcm5pbmcpO1xuXG4gICAgLy8gTGl2ZSBGb290cHJpbnQgQmFyc1xuICAgIHRoaXMucmVuZGVyRm9vdHByaW50QmFycyhhdWRpdElkLCBjb250cm9scywgcmVzdWx0KTtcblxuICAgIC8vIFN0YWdlIFRhYnNcbiAgICB0aGlzLnN0YWdlVGFic0VsLmlubmVySFRNTCA9IFNUQUdFX0xJU1QubWFwKFxuICAgICAgKHMpID0+IGA8YnV0dG9uIGNsYXNzPVwic3RhZ2UtdGFiICR7cy5pZCA9PT0gYWN0aXZlU3RhZ2UgPyAnYWN0aXZlJyA6ICcnfVwiIGRhdGEtc3RhZ2U9XCIke3MuaWR9XCI+XG4gICAgICAgIDxzcGFuPiR7cy5udW19PC9zcGFuPlxuICAgICAgICA8c3Bhbj4ke3MubGFiZWx9PC9zcGFuPlxuICAgICAgPC9idXR0b24+YCxcbiAgICApLmpvaW4oJycpO1xuICAgIHRoaXMuc3RhZ2VUYWJzRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXN0YWdlXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblNlbGVjdFN0YWdlKGJ0bi5kYXRhc2V0LnN0YWdlIGFzIFN0YWdlSWQpKTtcbiAgICB9KTtcblxuICAgIC8vIENvbXBhcmUgZm9vdGVyIGJ1dHRvblxuICAgIGNvbnN0IGFsdCA9IHNwZWMuYWx0ZXJuYXRpdmVzW2NvbnRyb2xzLmNvbXBhcmVJbmRleF07XG4gICAgY29uc3Qgb3RoZXJBbHQgPSBzcGVjLmFsdGVybmF0aXZlc1tjb250cm9scy5jb21wYXJlSW5kZXggPT09IDAgPyAxIDogMF07XG4gICAgdGhpcy5jb21wYXJlQnRuLnRleHRDb250ZW50ID0gYENvbXBhcmU6IHZzICR7YWx0LnNob3J0TmFtZX0gKFN3YXAgdG8gJHtvdGhlckFsdC5zaG9ydE5hbWV9KWA7XG5cbiAgICAvLyBSZWJ1aWxkIEluc3BlY3RvciBCb2R5IGlmIHN0YWdlL2F1ZGl0IGNoYW5nZWQsIG9yIHVwZGF0ZSBsaXZlIHZhbHVlcyBjbGVhbmx5XG4gICAgY29uc3QgbmVlZHNSZWJ1aWxkID0gdGhpcy5sYXN0UmVuZGVyZWRTdGFnZSAhPT0gYWN0aXZlU3RhZ2UgfHwgdGhpcy5sYXN0UmVuZGVyZWRBdWRpdCAhPT0gYXVkaXRJZDtcbiAgICB0aGlzLmxhc3RSZW5kZXJlZFN0YWdlID0gYWN0aXZlU3RhZ2U7XG4gICAgdGhpcy5sYXN0UmVuZGVyZWRBdWRpdCA9IGF1ZGl0SWQ7XG5cbiAgICBpZiAobmVlZHNSZWJ1aWxkKSB7XG4gICAgICB0aGlzLmJ1aWxkU3RhZ2VJbnNwZWN0b3IoYXVkaXRJZCwgYWN0aXZlU3RhZ2UsIGNvbnRyb2xzLCByZXN1bHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBhdGNoU3RhZ2VJbnNwZWN0b3IoYXVkaXRJZCwgYWN0aXZlU3RhZ2UsIGNvbnRyb2xzLCByZXN1bHQpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBCYWRnZXMgTW9kYWwgR3JpZFxuICAgIHRoaXMuYmFkZ2VzR3JpZC5pbm5lckhUTUwgPSBCQURHRVMubWFwKChiKSA9PiB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHByb2dyZXNzLnVubG9ja2VkQmFkZ2VzLmluY2x1ZGVzKGIuaWQpO1xuICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwiYmFkZ2UtY2FyZCAke3VubG9ja2VkID8gJ3VubG9ja2VkJyA6ICcnfVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtaGVhZFwiPjxzcGFuPiR7Yi5pY29ufTwvc3Bhbj48c3Bhbj4ke2IudGl0bGV9PC9zcGFuPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2UtZGVzY1wiPiR7Yi5kZXNjcmlwdGlvbn08L2Rpdj5cbiAgICAgIDwvZGl2PmA7XG4gICAgfSkuam9pbignJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZvb3RwcmludEJhcnMoYXVkaXRJZDogQXVkaXRJZCwgY29udHJvbHM6IEF1ZGl0Q29udHJvbHNTdGF0ZSwgcmVzdWx0OiBBdWRpdFJlc3VsdCk6IHZvaWQge1xuICAgIGNvbnN0IGFsdCA9IFBST0RVQ1RfQVVESVRTW2F1ZGl0SWRdLmFsdGVybmF0aXZlc1tjb250cm9scy5jb21wYXJlSW5kZXhdO1xuXG4gICAgY29uc3QgY28yRyA9IE1hdGgucm91bmQocmVzdWx0LmNvMlBlclVzZUtnICogMTAwMCk7XG4gICAgY29uc3QgYWx0Q28yRyA9IE1hdGgucm91bmQoYWx0LmNvMlBlclVzZUtnICogMTAwMCk7XG4gICAgY29uc3QgY28yTWF4ID0gTWF0aC5tYXgoMTIwLCBhbHRDbzJHICogMi4yLCBjbzJHICogMS4xKTtcbiAgICBjb25zdCBjbzJQY3QgPSBNYXRoLm1pbigxMDAsIChjbzJHIC8gY28yTWF4KSAqIDEwMCk7XG4gICAgY29uc3QgYWx0Q28yUGN0ID0gTWF0aC5taW4oOTgsIChhbHRDbzJHIC8gY28yTWF4KSAqIDEwMCk7XG5cbiAgICBjb25zdCB3YXRlclZhbCA9IHJlc3VsdC53YXRlclBlclVzZUw7XG4gICAgY29uc3Qgd2F0ZXJNYXggPSBNYXRoLm1heCgxMiwgYWx0LndhdGVyUGVyVXNlTCAqIDIuNCwgd2F0ZXJWYWwgKiAxLjEpO1xuICAgIGNvbnN0IHdhdGVyUGN0ID0gTWF0aC5taW4oMTAwLCAod2F0ZXJWYWwgLyB3YXRlck1heCkgKiAxMDApO1xuICAgIGNvbnN0IGFsdFdhdGVyUGN0ID0gTWF0aC5taW4oOTgsIChhbHQud2F0ZXJQZXJVc2VMIC8gd2F0ZXJNYXgpICogMTAwKTtcblxuICAgIGNvbnN0IGVuZXJneVdoID0gTWF0aC5yb3VuZChyZXN1bHQuZW5lcmd5UGVyVXNlS3doICogMTAwMCk7XG4gICAgY29uc3QgYWx0RW5lcmd5V2ggPSBNYXRoLnJvdW5kKGFsdC5lbmVyZ3lQZXJVc2VLd2ggKiAxMDAwKTtcbiAgICBjb25zdCBlbmVyZ3lNYXggPSBNYXRoLm1heCg0MDAsIGFsdEVuZXJneVdoICogMi4yLCBlbmVyZ3lXaCAqIDEuMSk7XG4gICAgY29uc3QgZW5lcmd5UGN0ID0gTWF0aC5taW4oMTAwLCAoZW5lcmd5V2ggLyBlbmVyZ3lNYXgpICogMTAwKTtcbiAgICBjb25zdCBhbHRFbmVyZ3lQY3QgPSBNYXRoLm1pbig5OCwgKGFsdEVuZXJneVdoIC8gZW5lcmd5TWF4KSAqIDEwMCk7XG5cbiAgICBjb25zdCBjaXJjUGN0ID0gcmVzdWx0LmNpcmN1bGFyaXR5UGN0O1xuXG4gICAgdGhpcy5mb290cHJpbnRTdHJpcC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLWhlYWRcIj48c3Bhbj5DYXJib24gLyB1c2U8L3NwYW4+PHNwYW4gY2xhc3M9XCJtZXRyaWMtdmFsXCI+JHtjbzJHfWcgQ09cdTIwODJlPC9zcGFuPjwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLXRyYWNrXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke2NvMlBjdC50b0ZpeGVkKDEpfSU7YmFja2dyb3VuZDoke2NvMkcgPD0gYWx0Q28yRyA/ICcjNEVBMTc4JyA6ICcjRTA3OTVFJ31cIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLW1hcmtlclwiIHN0eWxlPVwibGVmdDoke2FsdENvMlBjdC50b0ZpeGVkKDEpfSVcIiB0aXRsZT1cIiR7YWx0LnNob3J0TmFtZX06ICR7YWx0Q28yR31nXCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXN1YlwiPiR7YWx0LnNob3J0TmFtZX06ICR7YWx0Q28yR31nPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtaGVhZFwiPjxzcGFuPldhdGVyIC8gdXNlPC9zcGFuPjxzcGFuIGNsYXNzPVwibWV0cmljLXZhbFwiPiR7d2F0ZXJWYWwudG9GaXhlZCgxKX0gTDwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJhci10cmFja1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHt3YXRlclBjdC50b0ZpeGVkKDEpfSU7YmFja2dyb3VuZDoke3Jlc3VsdC53YXRlckRlcGxldGlvbldhcm5pbmcgPyAnI0Q5NUI1MicgOiAnIzVCOUZENCd9XCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJhci1tYXJrZXJcIiBzdHlsZT1cImxlZnQ6JHthbHRXYXRlclBjdC50b0ZpeGVkKDEpfSVcIiB0aXRsZT1cIiR7YWx0LnNob3J0TmFtZX06ICR7YWx0LndhdGVyUGVyVXNlTH1MXCI+PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibWV0cmljLXN1YlwiPiR7YWx0LnNob3J0TmFtZX06ICR7YWx0LndhdGVyUGVyVXNlTC50b0ZpeGVkKDEpfSBMPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtYm94XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtaGVhZFwiPjxzcGFuPkVuZXJneSAvIHVzZTwvc3Bhbj48c3BhbiBjbGFzcz1cIm1ldHJpYy12YWxcIj4ke2VuZXJneVdofSBXaDwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJhci10cmFja1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHtlbmVyZ3lQY3QudG9GaXhlZCgxKX0lO2JhY2tncm91bmQ6JHtlbmVyZ3lXaCA8PSBhbHRFbmVyZ3lXaCA/ICcjNEVBMTc4JyA6ICcjRTJBODNCJ31cIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLW1hcmtlclwiIHN0eWxlPVwibGVmdDoke2FsdEVuZXJneVBjdC50b0ZpeGVkKDEpfSVcIiB0aXRsZT1cIiR7YWx0LnNob3J0TmFtZX06ICR7YWx0RW5lcmd5V2h9V2hcIj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtc3ViXCI+JHthbHQuc2hvcnROYW1lfTogJHthbHRFbmVyZ3lXaH0gV2g8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1ib3hcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1ldHJpYy1oZWFkXCI+PHNwYW4+Q2lyY3VsYXJpdHk8L3NwYW4+PHNwYW4gY2xhc3M9XCJtZXRyaWMtdmFsXCI+JHtjaXJjUGN0fSU8L3NwYW4+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJiYXItdHJhY2tcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFyLWZpbGxcIiBzdHlsZT1cIndpZHRoOiR7Y2lyY1BjdH0lO2JhY2tncm91bmQ6JHtjaXJjUGN0ID49IDc1ID8gJyMzRkE4OUEnIDogJyM4RTczQ0MnfVwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJiYXItbWFya2VyXCIgc3R5bGU9XCJsZWZ0OiR7YWx0LmNpcmN1bGFyaXR5UGN0fSVcIiB0aXRsZT1cIiR7YWx0LnNob3J0TmFtZX06ICR7YWx0LmNpcmN1bGFyaXR5UGN0fSVcIj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtZXRyaWMtc3ViXCI+JHthbHQuc2hvcnROYW1lfTogJHthbHQuY2lyY3VsYXJpdHlQY3R9JTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTdGFnZUluc3BlY3RvcihcbiAgICBhdWRpdElkOiBBdWRpdElkLFxuICAgIHN0YWdlOiBTdGFnZUlkLFxuICAgIGNvbnRyb2xzOiBBdWRpdENvbnRyb2xzU3RhdGUsXG4gICAgcmVzdWx0OiBBdWRpdFJlc3VsdCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlYyA9IFBST0RVQ1RfQVVESVRTW2F1ZGl0SWRdO1xuICAgIGNvbnN0IGhlcm8gPSBzcGVjLmhlcm87XG5cbiAgICBpZiAoc3RhZ2UgPT09ICdleHRyYWN0aW9uJykge1xuICAgICAgdGhpcy5pbnNwZWN0b3JCb2R5LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YWdlLXRpdGxlLXJvd1wiPlxuICAgICAgICAgIDxoMiBjbGFzcz1cInN0YWdlLWhlYWRpbmdcIj4xLiBSYXcgTWF0ZXJpYWwgRXh0cmFjdGlvbjwvaDI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGFnZS10YWdcIj5SZXNvdXJjZSBTbGlkZXJzPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJzdGFnZS1kZXNjXCI+QWRqdXN0IGZhcm1pbmcgJiBtaW5pbmcgaW5wdXRzIGZvciB5b3VyIDxzdHJvbmc+JHtoZXJvLnNob3J0TmFtZX08L3N0cm9uZz4uIEhlYXZ5IHZpcmdpbiBleHRyYWN0aW9uIGRyYWlucyBmcmVzaCB3YXRlciE8L3A+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtZ3JvdXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1sYWJlbC1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuPiR7aGVyby5leHRyYWN0aW9uTGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjb250cm9sLXZhbHVlLXBpbGxcIiBpZD1cInZhbC1yZWN5Y2xlZFwiPiR7Y29udHJvbHMucmVjeWNsZWRQY3R9JTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJzbGlkZXItcmVjeWNsZWRcIiBjbGFzcz1cImxhYi1zbGlkZXJcIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIwXCIgbWF4PVwiMTAwXCIgc3RlcD1cIjVcIiB2YWx1ZT1cIiR7Y29udHJvbHMucmVjeWNsZWRQY3R9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1zY2FsZS1oaW50c1wiPjxzcGFuPjAlIFZpcmdpbiBSYXc8L3NwYW4+PHNwYW4+MTAwJSBSZWN5Y2xlZDwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtZ3JvdXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29udHJvbC1sYWJlbC1yb3dcIj5cbiAgICAgICAgICAgIDxzcGFuPiR7aGVyby53YXRlckxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29udHJvbC12YWx1ZS1waWxsXCIgaWQ9XCJ2YWwtd2F0ZXItZWZmXCI+JHtjb250cm9scy53YXRlckVmZmljaWVuY3l9JTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW5wdXQgaWQ9XCJzbGlkZXItd2F0ZXItZWZmXCIgY2xhc3M9XCJsYWItc2xpZGVyXCIgdHlwZT1cInJhbmdlXCIgbWluPVwiMFwiIG1heD1cIjEwMFwiIHN0ZXA9XCI1XCIgdmFsdWU9XCIke2NvbnRyb2xzLndhdGVyRWZmaWNpZW5jeX1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLXNjYWxlLWhpbnRzXCI+PHNwYW4+Rmxvb2QgLyBIaWdoLVdhdGVyPC9zcGFuPjxzcGFuPkRyaXAgLyBDbG9zZWQtTG9vcDwvc3Bhbj48L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJyZWFrZXZlbi1ib3hcIiBpZD1cImV4dHJhY3Rpb24tc3RhdHVzXCI+PC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBjb25zdCByZWN5Y2xlZElucHV0ID0gdGhpcy5tdXN0KCcjc2xpZGVyLXJlY3ljbGVkJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICAgIGNvbnN0IHdhdGVySW5wdXQgPSB0aGlzLm11c3QoJyNzbGlkZXItd2F0ZXItZWZmJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICAgIHJlY3ljbGVkSW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25VcGRhdGVDb250cm9scyh7IHJlY3ljbGVkUGN0OiBOdW1iZXIocmVjeWNsZWRJbnB1dC52YWx1ZSkgfSwgJ3NsaWRlcicpO1xuICAgICAgfSk7XG4gICAgICB3YXRlcklucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgICB0aGlzLmNiLm9uVXBkYXRlQ29udHJvbHMoeyB3YXRlckVmZmljaWVuY3k6IE51bWJlcih3YXRlcklucHV0LnZhbHVlKSB9LCAnc2xpZGVyJyk7XG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnbWFudWZhY3R1cmluZycpIHtcbiAgICAgIHRoaXMuaW5zcGVjdG9yQm9keS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGFnZS10aXRsZS1yb3dcIj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJzdGFnZS1oZWFkaW5nXCI+Mi4gRmFjdG9yeSBGbG9vciBFbmVyZ3k8L2gyPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhZ2UtdGFnXCI+RW5lcmd5IERpYWw8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cInN0YWdlLWRlc2NcIj5UdXJuIHRoZSA8c3Ryb25nPiR7aGVyby5tYW51ZmFjdHVyaW5nTGFiZWx9PC9zdHJvbmc+IGRpYWwgdG8gc3dpdGNoIHBvd2VyIHNvdXJjZXMgYW5kIGN1dCBlbWJvZGllZCBjYXJib24gaW4gcmVhbCB0aW1lLjwvcD5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGlhbC1jb250YWluZXJcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGlhbC12aXN1YWxcIiBpZD1cImVuZXJneS1kaWFsLXN2Z1wiIHRpdGxlPVwiVGFwIGRpYWwgdG8gY3ljbGUgcG93ZXIgc291cmNlXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRpYWwtb3B0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG5cIiBkYXRhLWVuZXJneT1cImNvYWxcIj5cbiAgICAgICAgICAgICAgPHNwYW4+XHVEODNDXHVERkVEIENvYWwgLyBGb3NzaWwgR3JpZDxzcGFuIGNsYXNzPVwiY2hvaWNlLXN1YlwiPkhpZ2hlc3QgZmFjdG9yeSBDT1x1MjA4Mjwvc3Bhbj48L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWJhZGdlXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiNGQ0UwREM7Y29sb3I6I0E4M0EzMVwiPjEwMCUgQ09cdTIwODI8L3NwYW4+XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuXCIgZGF0YS1lbmVyZ3k9XCJnYXNcIj5cbiAgICAgICAgICAgICAgPHNwYW4+XHVEODNEXHVERDI1IE5hdHVyYWwgR2FzIEdyaWQ8c3BhbiBjbGFzcz1cImNob2ljZS1zdWJcIj5NZWRpdW0gZW1ib2RpZWQgY2FyYm9uPC9zcGFuPjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtYmFkZ2VcIiBzdHlsZT1cImJhY2tncm91bmQ6I0ZERjBENTtjb2xvcjojOEY1QzE0XCI+NTYlIENPXHUyMDgyPC9zcGFuPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0blwiIGRhdGEtZW5lcmd5PVwicmVuZXdhYmxlXCI+XG4gICAgICAgICAgICAgIDxzcGFuPlx1MjYwMFx1RkUwRiBTb2xhciAmIFdpbmQgR3JpZDxzcGFuIGNsYXNzPVwiY2hvaWNlLXN1YlwiPkNsZWFuIHJlbmV3YWJsZSBmYWN0b3J5PC9zcGFuPjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtYmFkZ2VcIiBzdHlsZT1cImJhY2tncm91bmQ6I0Q5RjJFNDtjb2xvcjojMjU2QjQ5XCI+MTQlIENPXHUyMDgyPC9zcGFuPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJicmVha2V2ZW4tYm94XCIgaWQ9XCJtZmctc3RhdHVzXCI+PC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBjb25zdCBjeWNsZUVuZXJneSA9ICgpID0+IHtcbiAgICAgICAgY29uc3Qgb3JkZXI6IEVuZXJneVNvdXJjZVtdID0gWydjb2FsJywgJ2dhcycsICdyZW5ld2FibGUnXTtcbiAgICAgICAgY29uc3QgY3VyID0gdGhpcy5pbnNwZWN0b3JCb2R5LnF1ZXJ5U2VsZWN0b3I8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1lbmVyZ3ldLmFjdGl2ZScpPy5kYXRhc2V0XG4gICAgICAgICAgLmVuZXJneSBhcyBFbmVyZ3lTb3VyY2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGNvbnN0IG5leHQgPSBvcmRlclsob3JkZXIuaW5kZXhPZihjdXIgPz8gJ2NvYWwnKSArIDEpICUgb3JkZXIubGVuZ3RoXTtcbiAgICAgICAgdGhpcy5jYi5vblVwZGF0ZUNvbnRyb2xzKHsgZW5lcmd5U291cmNlOiBuZXh0IH0sICdkaWFsJyk7XG4gICAgICB9O1xuICAgICAgdGhpcy5tdXN0KCcjZW5lcmd5LWRpYWwtc3ZnJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjeWNsZUVuZXJneSk7XG5cbiAgICAgIHRoaXMuaW5zcGVjdG9yQm9keS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZW5lcmd5XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5jYi5vblVwZGF0ZUNvbnRyb2xzKHsgZW5lcmd5U291cmNlOiBidG4uZGF0YXNldC5lbmVyZ3kgYXMgRW5lcmd5U291cmNlIH0sICdkaWFsJyk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmIChzdGFnZSA9PT0gJ3NoaXBwaW5nJykge1xuICAgICAgdGhpcy5pbnNwZWN0b3JCb2R5LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YWdlLXRpdGxlLXJvd1wiPlxuICAgICAgICAgIDxoMiBjbGFzcz1cInN0YWdlLWhlYWRpbmdcIj4zLiBTaGlwcGluZyAmIEZyZWlnaHQ8L2gyPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhZ2UtdGFnXCI+TG9naXN0aWNzPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJzdGFnZS1kZXNjXCI+Q29tcGFyZSBnbG9iYWwgc3VwcGx5IGNoYWlucyB2cy4gcmVnaW9uYWwgcmFpbCBhbmQgbG9jYWwgZWxlY3RyaWMgZGVsaXZlcnkgdHJ1Y2tzLjwvcD5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGlhbC1vcHRpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG5cIiBkYXRhLXNoaXA9XCJnbG9iYWxcIj5cbiAgICAgICAgICAgIDxzcGFuPlx1RDgzRFx1REVBMiBHbG9iYWwgQWlyICYgU2VhIEZyZWlnaHQ8c3BhbiBjbGFzcz1cImNob2ljZS1zdWJcIj5Mb25nLWRpc3RhbmNlIG92ZXJzZWFzIHRyYW5zcG9ydDwvc3Bhbj48L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS1iYWRnZVwiIHN0eWxlPVwiYmFja2dyb3VuZDojRkNFMERDO2NvbG9yOiNBODNBMzFcIj5IaWdoPC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuXCIgZGF0YS1zaGlwPVwicmFpbFwiPlxuICAgICAgICAgICAgPHNwYW4+XHVEODNEXHVERTg2IFJlZ2lvbmFsIEVsZWN0cmljIFJhaWw8c3BhbiBjbGFzcz1cImNob2ljZS1zdWJcIj5FZmZpY2llbnQgYnVsayByZWdpb25hbCBmcmVpZ2h0PC9zcGFuPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hvaWNlLWJhZGdlXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiNGREYwRDU7Y29sb3I6IzhGNUMxNFwiPi02NCUgQ09cdTIwODI8L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG5cIiBkYXRhLXNoaXA9XCJsb2NhbF9ldlwiPlxuICAgICAgICAgICAgPHNwYW4+XHUyNkExIExvY2FsIEVsZWN0cmljIFRydWNrPHNwYW4gY2xhc3M9XCJjaG9pY2Utc3ViXCI+U2hvcnQtaGF1bCByZW5ld2FibGUgZGVsaXZlcnk8L3NwYW4+PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtYmFkZ2VcIiBzdHlsZT1cImJhY2tncm91bmQ6I0Q5RjJFNDtjb2xvcjojMjU2QjQ5XCI+LTg4JSBDT1x1MjA4Mjwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImJyZWFrZXZlbi1ib3hcIiBpZD1cInNoaXAtc3RhdHVzXCI+PC9kaXY+XG4gICAgICBgO1xuXG4gICAgICB0aGlzLmluc3BlY3RvckJvZHkucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXNoaXBdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmNiLm9uVXBkYXRlQ29udHJvbHMoeyBzaGlwcGluZ01vZGU6IGJ0bi5kYXRhc2V0LnNoaXAgYXMgU2hpcHBpbmdNb2RlIH0sICdjaG9pY2UnKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAndXNlJykge1xuICAgICAgdGhpcy5pbnNwZWN0b3JCb2R5LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YWdlLXRpdGxlLXJvd1wiPlxuICAgICAgICAgIDxoMiBjbGFzcz1cInN0YWdlLWhlYWRpbmdcIj40LiBVc2UgJiBSZXVzZSBDb3VudGVyPC9oMj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YWdlLXRhZ1wiPkJyZWFrLUV2ZW4gTGFiPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJzdGFnZS1kZXNjXCI+RGl2aWRlIHRoZSB1cGZyb250IGZvb3RwcmludCBhY3Jvc3MgcmVhbC1saWZlIHJldXNlcyB0byBmaW5kIHRoZSBleGFjdCA8c3Ryb25nPkJyZWFrLUV2ZW4gUG9pbnQ8L3N0cm9uZz4hPC9wPlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWdyb3VwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnRyb2wtbGFiZWwtcm93XCI+XG4gICAgICAgICAgICA8c3Bhbj4ke2hlcm8udXNlUGhhc2VMYWJlbH08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNvbnRyb2wtdmFsdWUtcGlsbFwiIGlkPVwidmFsLXJldXNlc1wiPiR7Y29udHJvbHMucmV1c2VzfSB1c2VzPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxpbnB1dCBpZD1cInNsaWRlci1yZXVzZXNcIiBjbGFzcz1cImxhYi1zbGlkZXJcIiB0eXBlPVwicmFuZ2VcIiBtaW49XCIxXCIgbWF4PVwiJHtoZXJvLm1heFJldXNlc31cIiBzdGVwPVwiMVwiIHZhbHVlPVwiJHtjb250cm9scy5yZXVzZXN9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNsaWRlci1zY2FsZS1oaW50c1wiPjxzcGFuPjEgdXNlPC9zcGFuPjxzcGFuPjc1IHVzZXM8L3NwYW4+PHNwYW4+JHtoZXJvLm1heFJldXNlc30gdXNlczwvc3Bhbj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RlcHBlci1yb3dcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJzdGVwLWJ0blwiIGRhdGEtZGVsdGE9XCItMTBcIj5cdTIyMTIxMDwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN0ZXAtYnRuXCIgZGF0YS1kZWx0YT1cIi0xXCI+XHUyMjEyMTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN0ZXAtYnRuXCIgZGF0YS1kZWx0YT1cIjFcIj4rMTwvYnV0dG9uPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInN0ZXAtYnRuXCIgZGF0YS1kZWx0YT1cIjEwXCI+KzEwPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJicmVha2V2ZW4tYm94XCIgaWQ9XCJyZXVzZS1zdGF0dXNcIj48L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IHJldXNlSW5wdXQgPSB0aGlzLm11c3QoJyNzbGlkZXItcmV1c2VzJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICAgIHJldXNlSW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25VcGRhdGVDb250cm9scyh7IHJldXNlczogTnVtYmVyKHJldXNlSW5wdXQudmFsdWUpIH0sICdzbGlkZXInKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5pbnNwZWN0b3JCb2R5LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1kZWx0YV0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGRlbHRhID0gTnVtYmVyKGJ0bi5kYXRhc2V0LmRlbHRhKTtcbiAgICAgICAgICBjb25zdCBjdXIgPSBOdW1iZXIocmV1c2VJbnB1dC52YWx1ZSk7XG4gICAgICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWF4KDEsIE1hdGgubWluKGhlcm8ubWF4UmV1c2VzLCBjdXIgKyBkZWx0YSkpO1xuICAgICAgICAgIHJldXNlSW5wdXQudmFsdWUgPSBTdHJpbmcobmV4dCk7XG4gICAgICAgICAgdGhpcy5jYi5vblVwZGF0ZUNvbnRyb2xzKHsgcmV1c2VzOiBuZXh0IH0sICdjaG9pY2UnKTtcbiAgICAgICAgfSk7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5pbnNwZWN0b3JCb2R5LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YWdlLXRpdGxlLXJvd1wiPlxuICAgICAgICAgIDxoMiBjbGFzcz1cInN0YWdlLWhlYWRpbmdcIj41LiBFbmQtb2YtTGlmZSBQYXRod2F5PC9oMj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YWdlLXRhZ1wiPkNyYWRsZS10by1DcmFkbGU8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBjbGFzcz1cInN0YWdlLWRlc2NcIj5EZWNpZGUgd2hhdCBoYXBwZW5zIHdoZW4geW91ciA8c3Ryb25nPiR7aGVyby5zaG9ydE5hbWV9PC9zdHJvbmc+IHdlYXJzIG91dFx1MjAxNGxhbmRmaWxsIHdhc3RlIG9yIG1vZHVsYXIgY2lyY3VsYXJpdHk/PC9wPlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJkaWFsLW9wdGlvbnNcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0blwiIGRhdGEtZW9sPVwibGFuZGZpbGxcIj5cbiAgICAgICAgICAgIDxzcGFuPlx1RDgzRFx1REREMVx1RkUwRiBMYW5kZmlsbCAoQ3JhZGxlLXRvLUdyYXZlKTxzcGFuIGNsYXNzPVwiY2hvaWNlLXN1YlwiPjAlIHJlY2xhaW1lZCBcdTAwQjcgbWV0aGFuZSB3YXN0ZTwvc3Bhbj48L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNob2ljZS1iYWRnZVwiIHN0eWxlPVwiYmFja2dyb3VuZDojRkNFMERDO2NvbG9yOiNBODNBMzFcIj5MaW5lYXI8L3NwYW4+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNob2ljZS1idG5cIiBkYXRhLWVvbD1cImluY2luZXJhdGlvblwiPlxuICAgICAgICAgICAgPHNwYW4+XHVEODNEXHVERDI1IEluY2luZXJhdGlvbjxzcGFuIGNsYXNzPVwiY2hvaWNlLXN1YlwiPlNtYWxsIGhlYXQgcmVjb3ZlcnkgXHUwMEI3IGhpZ2ggc21va2UgQ09cdTIwODI8L3NwYW4+PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtYmFkZ2VcIiBzdHlsZT1cImJhY2tncm91bmQ6I0ZERjBENTtjb2xvcjojOEY1QzE0XCI+MTAlIFJlY292PC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuXCIgZGF0YS1lb2w9XCJkb3duY3ljbGluZ1wiPlxuICAgICAgICAgICAgPHNwYW4+XHVEODNEXHVERDA0IERvd25jeWNsaW5nPHNwYW4gY2xhc3M9XCJjaG9pY2Utc3ViXCI+U2hyZWRkZWQgaW50byBsb3dlci1ncmFkZSBmaWxsZXI8L3NwYW4+PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtYmFkZ2VcIiBzdHlsZT1cImJhY2tncm91bmQ6I0RGRjBGQjtjb2xvcjojMkM2RDk5XCI+MzYlIFJlY292PC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjaG9pY2UtYnRuXCIgZGF0YS1lb2w9XCJtb2R1bGFyXCI+XG4gICAgICAgICAgICA8c3Bhbj5cdTI2N0JcdUZFMEYgQ3JhZGxlLXRvLUNyYWRsZSBNb2R1bGFyIFJlcGFpcjxzcGFuIGNsYXNzPVwiY2hvaWNlLXN1YlwiPlJlY2xhaW1zIDcyJSBlbWJvZGllZCB2YWx1ZSE8L3NwYW4+PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjaG9pY2UtYmFkZ2VcIiBzdHlsZT1cImJhY2tncm91bmQ6I0Q5RjJFNDtjb2xvcjojMjU2QjQ5XCI+Q2lyY3VsYXIhPC9zcGFuPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiYnJlYWtldmVuLWJveFwiIGlkPVwiZW9sLXN0YXR1c1wiPjwvZGl2PlxuICAgICAgYDtcblxuICAgICAgdGhpcy5pbnNwZWN0b3JCb2R5LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1lb2xdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmNiLm9uVXBkYXRlQ29udHJvbHMoeyBlb2xNb2RlOiBidG4uZGF0YXNldC5lb2wgYXMgRW9sTW9kZSB9LCAnY2hvaWNlJyk7XG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5wYXRjaFN0YWdlSW5zcGVjdG9yKGF1ZGl0SWQsIHN0YWdlLCBjb250cm9scywgcmVzdWx0KTtcbiAgfVxuXG4gIHByaXZhdGUgcGF0Y2hTdGFnZUluc3BlY3RvcihcbiAgICBhdWRpdElkOiBBdWRpdElkLFxuICAgIHN0YWdlOiBTdGFnZUlkLFxuICAgIGNvbnRyb2xzOiBBdWRpdENvbnRyb2xzU3RhdGUsXG4gICAgcmVzdWx0OiBBdWRpdFJlc3VsdCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlYyA9IFBST0RVQ1RfQVVESVRTW2F1ZGl0SWRdO1xuXG4gICAgaWYgKHN0YWdlID09PSAnZXh0cmFjdGlvbicpIHtcbiAgICAgIGNvbnN0IHJFbCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3I8SFRNTElucHV0RWxlbWVudD4oJyNzbGlkZXItcmVjeWNsZWQnKTtcbiAgICAgIGNvbnN0IHdFbCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3I8SFRNTElucHV0RWxlbWVudD4oJyNzbGlkZXItd2F0ZXItZWZmJyk7XG4gICAgICBpZiAockVsICYmIE51bWJlcihyRWwudmFsdWUpICE9PSBjb250cm9scy5yZWN5Y2xlZFBjdCkgckVsLnZhbHVlID0gU3RyaW5nKGNvbnRyb2xzLnJlY3ljbGVkUGN0KTtcbiAgICAgIGlmICh3RWwgJiYgTnVtYmVyKHdFbC52YWx1ZSkgIT09IGNvbnRyb2xzLndhdGVyRWZmaWNpZW5jeSkgd0VsLnZhbHVlID0gU3RyaW5nKGNvbnRyb2xzLndhdGVyRWZmaWNpZW5jeSk7XG5cbiAgICAgIGNvbnN0IHZhbFIgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcjdmFsLXJlY3ljbGVkJyk7XG4gICAgICBjb25zdCB2YWxXID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignI3ZhbC13YXRlci1lZmYnKTtcbiAgICAgIGlmICh2YWxSKSB2YWxSLnRleHRDb250ZW50ID0gYCR7Y29udHJvbHMucmVjeWNsZWRQY3R9JWA7XG4gICAgICBpZiAodmFsVykgdmFsVy50ZXh0Q29udGVudCA9IGAke2NvbnRyb2xzLndhdGVyRWZmaWNpZW5jeX0lYDtcblxuICAgICAgY29uc3Qgc3RhdHVzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignI2V4dHJhY3Rpb24tc3RhdHVzJyk7XG4gICAgICBpZiAoc3RhdHVzKSB7XG4gICAgICAgIHN0YXR1cy5jbGFzc0xpc3QudG9nZ2xlKCd3b24nLCAhcmVzdWx0LndhdGVyRGVwbGV0aW9uV2FybmluZyAmJiByZXN1bHQud2F0ZXJTdHJlc3NQY3QgPD0gMzApO1xuICAgICAgICBzdGF0dXMuaW5uZXJIVE1MID0gcmVzdWx0LndhdGVyRGVwbGV0aW9uV2FybmluZ1xuICAgICAgICAgID8gYDxzdHJvbmc+XHUyNkEwXHVGRTBGIFdhdGVyIERlcGxldGlvbiBSaXNrICgke3Jlc3VsdC53YXRlclN0cmVzc1BjdH0lIHN0cmVzcyk6PC9zdHJvbmc+IFx1MjIxMjE1IHB0cyBwZW5hbHR5IGFjdGl2ZSEgSW5jcmVhc2UgcmVjeWNsZWQgZmliZXIgb3Igd2F0ZXIgZWZmaWNpZW5jeS5gXG4gICAgICAgICAgOiBgPHN0cm9uZz5FeHRyYWN0aW9uIFdhdGVyIFN0cmVzczogJHtyZXN1bHQud2F0ZXJTdHJlc3NQY3R9JTwvc3Ryb25nPiBcdTAwQjcgRXh0cmFjdGlvbiBDT1x1MjA4MjogJHsocmVzdWx0LmJyZWFrZG93bi5leHRyYWN0aW9uQ28yICogMTAwMCkudG9GaXhlZCgwKX1nIHVwZnJvbnQuYDtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnbWFudWZhY3R1cmluZycpIHtcbiAgICAgIHRoaXMuaW5zcGVjdG9yQm9keS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtZW5lcmd5XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYnRuLmRhdGFzZXQuZW5lcmd5ID09PSBjb250cm9scy5lbmVyZ3lTb3VyY2UpO1xuICAgICAgfSk7XG4gICAgICBjb25zdCBkaWFsRWwgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcjZW5lcmd5LWRpYWwtc3ZnJyk7XG4gICAgICBpZiAoZGlhbEVsKSB7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gY29udHJvbHMuZW5lcmd5U291cmNlID09PSAnY29hbCcgPyAtNTUgOiBjb250cm9scy5lbmVyZ3lTb3VyY2UgPT09ICdnYXMnID8gMCA6IDU1O1xuICAgICAgICBjb25zdCBjb2xvciA9XG4gICAgICAgICAgY29udHJvbHMuZW5lcmd5U291cmNlID09PSAnY29hbCcgPyAnI0Q5NUI1MicgOiBjb250cm9scy5lbmVyZ3lTb3VyY2UgPT09ICdnYXMnID8gJyNFMkE4M0InIDogJyMzRkE4OUEnO1xuICAgICAgICBkaWFsRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxzdmcgdmlld0JveD1cIjAgMCAxMTAgMTEwXCIgd2lkdGg9XCIxMDhcIiBoZWlnaHQ9XCIxMDhcIj5cbiAgICAgICAgICAgIDxjaXJjbGUgY3g9XCI1NVwiIGN5PVwiNTVcIiByPVwiNDZcIiBmaWxsPVwiI0ZGRkZGRlwiIHN0cm9rZT1cIiNENUUyREFcIiBzdHJva2Utd2lkdGg9XCI0XCIvPlxuICAgICAgICAgICAgPHBhdGggZD1cIk0gMjIgNzIgQSAzOCAzOCAwIDAgMSA4OCA3MlwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI0U4RUZFQVwiIHN0cm9rZS13aWR0aD1cIjlcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIvPlxuICAgICAgICAgICAgPHBhdGggZD1cIk0gMjIgNzIgQSAzOCAzOCAwIDAgMSA1NSAxN1wiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI0YwQTM5QVwiIHN0cm9rZS13aWR0aD1cIjlcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIvPlxuICAgICAgICAgICAgPHBhdGggZD1cIk0gNTUgMTcgQSAzOCAzOCAwIDAgMSA4OCA3MlwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiIzc4QzlBMlwiIHN0cm9rZS13aWR0aD1cIjlcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIvPlxuICAgICAgICAgICAgPGcgdHJhbnNmb3JtPVwidHJhbnNsYXRlKDU1LDU1KSByb3RhdGUoJHthbmdsZX0pXCI+XG4gICAgICAgICAgICAgIDxsaW5lIHgxPVwiMFwiIHkxPVwiNlwiIHgyPVwiMFwiIHkyPVwiLTMwXCIgc3Ryb2tlPVwiJHtjb2xvcn1cIiBzdHJva2Utd2lkdGg9XCI1XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiLz5cbiAgICAgICAgICAgICAgPGNpcmNsZSBjeD1cIjBcIiBjeT1cIjBcIiByPVwiOVwiIGZpbGw9XCIke2NvbG9yfVwiIHN0cm9rZT1cIiNGRkZGRkZcIiBzdHJva2Utd2lkdGg9XCIzXCIvPlxuICAgICAgICAgICAgPC9nPlxuICAgICAgICAgICAgPHRleHQgeD1cIjU1XCIgeT1cIjkyXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgZmlsbD1cIiM0QTVENTRcIj5UQVAgRElBTDwvdGV4dD5cbiAgICAgICAgICA8L3N2Zz5cbiAgICAgICAgYDtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHN0YXR1cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJyNtZmctc3RhdHVzJyk7XG4gICAgICBpZiAoc3RhdHVzKSB7XG4gICAgICAgIHN0YXR1cy5jbGFzc0xpc3QudG9nZ2xlKCd3b24nLCBjb250cm9scy5lbmVyZ3lTb3VyY2UgPT09ICdyZW5ld2FibGUnKTtcbiAgICAgICAgc3RhdHVzLmlubmVySFRNTCA9IGA8c3Ryb25nPkZhY3RvcnkgRW1ib2RpZWQgQ2FyYm9uOjwvc3Ryb25nPiAkeyhyZXN1bHQuYnJlYWtkb3duLm1hbnVmYWN0dXJpbmdDbzIgKiAxMDAwKS50b0ZpeGVkKDApfWcgQ09cdTIwODJlIHVwZnJvbnQgKCR7Y29udHJvbHMuZW5lcmd5U291cmNlID09PSAncmVuZXdhYmxlJyA/ICdDbGVhbiBTb2xhci9XaW5kIScgOiAnVHJ5IFNvbGFyICYgV2luZCB0byBzbGFzaCBDT1x1MjA4MiEnfSkuYDtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAnc2hpcHBpbmcnKSB7XG4gICAgICB0aGlzLmluc3BlY3RvckJvZHkucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXNoaXBdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC5zaGlwID09PSBjb250cm9scy5zaGlwcGluZ01vZGUpO1xuICAgICAgfSk7XG4gICAgICBjb25zdCBzdGF0dXMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKCcjc2hpcC1zdGF0dXMnKTtcbiAgICAgIGlmIChzdGF0dXMpIHtcbiAgICAgICAgc3RhdHVzLmNsYXNzTGlzdC50b2dnbGUoJ3dvbicsIGNvbnRyb2xzLnNoaXBwaW5nTW9kZSA9PT0gJ2xvY2FsX2V2Jyk7XG4gICAgICAgIHN0YXR1cy5pbm5lckhUTUwgPSBgPHN0cm9uZz5TaGlwcGluZyBGb290cHJpbnQ6PC9zdHJvbmc+ICR7KHJlc3VsdC5icmVha2Rvd24uc2hpcHBpbmdDbzIgKiAxMDAwKS50b0ZpeGVkKDApfWcgQ09cdTIwODJlIHVwZnJvbnQuYDtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAndXNlJykge1xuICAgICAgY29uc3QgckVsID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MSW5wdXRFbGVtZW50PignI3NsaWRlci1yZXVzZXMnKTtcbiAgICAgIGlmIChyRWwgJiYgTnVtYmVyKHJFbC52YWx1ZSkgIT09IGNvbnRyb2xzLnJldXNlcykgckVsLnZhbHVlID0gU3RyaW5nKGNvbnRyb2xzLnJldXNlcyk7XG4gICAgICBjb25zdCB2YWxSID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignI3ZhbC1yZXVzZXMnKTtcbiAgICAgIGlmICh2YWxSKSB2YWxSLnRleHRDb250ZW50ID0gYCR7Y29udHJvbHMucmV1c2VzfSB1c2VzYDtcblxuICAgICAgY29uc3Qgc3RhdHVzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignI3JldXNlLXN0YXR1cycpO1xuICAgICAgaWYgKHN0YXR1cykge1xuICAgICAgICBjb25zdCBbYWx0MCwgYWx0MV0gPSBzcGVjLmFsdGVybmF0aXZlcztcbiAgICAgICAgY29uc3QgW2JlMCwgYmUxXSA9IHJlc3VsdC5icmVha0V2ZW5SZXVzZXM7XG4gICAgICAgIHN0YXR1cy5jbGFzc0xpc3QudG9nZ2xlKCd3b24nLCByZXN1bHQuYmVhdHNCb3RoKTtcbiAgICAgICAgc3RhdHVzLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2PjxzdHJvbmc+QnJlYWstRXZlbiB2cyAke2FsdDAuc2hvcnROYW1lfTo8L3N0cm9uZz4gJHtiZTB9IHVzZXMgJHtyZXN1bHQuYmVhdHNBbHRbMF0gPyAnXHUyNzEzIEJlYXRlbiEnIDogYChuZWVkICske01hdGgubWF4KDAsIGJlMCAtIGNvbnRyb2xzLnJldXNlcyl9KWB9PC9kaXY+XG4gICAgICAgICAgPGRpdj48c3Ryb25nPkJyZWFrLUV2ZW4gdnMgJHthbHQxLnNob3J0TmFtZX06PC9zdHJvbmc+ICR7YmUxfSB1c2VzICR7cmVzdWx0LmJlYXRzQWx0WzFdID8gJ1x1MjcxMyBCZWF0ZW4hJyA6IGAobmVlZCArJHtNYXRoLm1heCgwLCBiZTEgLSBjb250cm9scy5yZXVzZXMpfSlgfTwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmluc3BlY3RvckJvZHkucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWVvbF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGJ0bi5kYXRhc2V0LmVvbCA9PT0gY29udHJvbHMuZW9sTW9kZSk7XG4gICAgICB9KTtcbiAgICAgIGNvbnN0IHN0YXR1cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJyNlb2wtc3RhdHVzJyk7XG4gICAgICBpZiAoc3RhdHVzKSB7XG4gICAgICAgIHN0YXR1cy5jbGFzc0xpc3QudG9nZ2xlKCd3b24nLCBjb250cm9scy5lb2xNb2RlID09PSAnbW9kdWxhcicpO1xuICAgICAgICBjb25zdCBzYXZlZEcgPSBNYXRoLnJvdW5kKE1hdGgubWF4KDAsIC1yZXN1bHQuYnJlYWtkb3duLmVvbENvMkRlbHRhICogMTAwMCkpO1xuICAgICAgICBzdGF0dXMuaW5uZXJIVE1MID1cbiAgICAgICAgICBjb250cm9scy5lb2xNb2RlID09PSAnbW9kdWxhcidcbiAgICAgICAgICAgID8gYDxzdHJvbmc+Q3JhZGxlLXRvLUNyYWRsZSBBY3RpdmUhPC9zdHJvbmc+IFJlY2xhaW1lZCAke3NhdmVkR31nIGVtYm9kaWVkIENPXHUyMDgyZSBcdTAwQjcgQ2lyY3VsYXJpdHk6ICR7cmVzdWx0LmNpcmN1bGFyaXR5UGN0fSVgXG4gICAgICAgICAgICA6IGA8c3Ryb25nPkxpbmVhciAvIFBhcnRpYWwgTG9vcDo8L3N0cm9uZz4gQ2lyY3VsYXJpdHkgaXMgJHtyZXN1bHQuY2lyY3VsYXJpdHlQY3R9JS4gU3dpdGNoIHRvIE1vZHVsYXIgUmVwYWlyIHRvIGNsb3NlIHRoZSBsb29wIWA7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgTGFiU291bmRCYW5rIH0gZnJvbSAnLi9hdWRpby9zb3VuZEJhbmsnO1xuaW1wb3J0IHsgQVVESVRfT1JERVIsIEJBREdFUywgQ09OQ0VQVF9QT1BVUFMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9kYXRhL3Byb2R1Y3RzJztcbmltcG9ydCB7IExhYkNhbnZhc1JlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXIvbGFiQ2FudmFzJztcbmltcG9ydCB7IGNvbXB1dGVBdWRpdCB9IGZyb20gJy4vc2ltL2xjYUVuZ2luZSc7XG5pbXBvcnQgeyBiaW5kTGFiQXV0b1NhdmUsIGNyZWF0ZURlZmF1bHRQcm9ncmVzcywgbG9hZExhYlByb2dyZXNzLCBwZXJzaXN0TGFiUHJvZ3Jlc3MgfSBmcm9tICcuL3N0YXRlL3BlcnNpc3RlbmNlJztcbmltcG9ydCB0eXBlIHsgQXVkaXRDb250cm9sc1N0YXRlLCBBdWRpdElkLCBBdWRpdFJlc3VsdCwgU2F2ZWRMYWJQcm9ncmVzcywgU2NyZWVuTW9kZSwgU3RhZ2VJZCB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgTGFiVUkgfSBmcm9tICcuL3VpL2xhYlVpJztcblxuY2xhc3MgQ2lyY3VsYXJEZXNpZ25MYWJBcHAge1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgYWN0aXZlQXVkaXQ6IEF1ZGl0SWQgPSAnYmFncyc7XG4gIHByaXZhdGUgYWN0aXZlU3RhZ2U6IFN0YWdlSWQgPSAnZXh0cmFjdGlvbic7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gLTE7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBwcm9ncmVzczogU2F2ZWRMYWJQcm9ncmVzcyA9IGNyZWF0ZURlZmF1bHRQcm9ncmVzcygpO1xuICBwcml2YXRlIHJlc3VsdDogQXVkaXRSZXN1bHQ7XG4gIHByaXZhdGUgcHJldkJlYXRzQm90aCA9IGZhbHNlO1xuICBwcml2YXRlIHByZXZXYXRlcldhcm5pbmcgPSBmYWxzZTtcblxuICBwcml2YXRlIHNvdW5kID0gbmV3IExhYlNvdW5kQmFuaygpO1xuICBwcml2YXRlIGNhbnZhc1JlbmRlcmVyOiBMYWJDYW52YXNSZW5kZXJlcjtcbiAgcHJpdmF0ZSB1aTogTGFiVUk7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RGcmFtZVRzID0gMDtcbiAgcHJpdmF0ZSB1bmJpbmRBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5yZXN1bHQgPSBjb21wdXRlQXVkaXQodGhpcy5hY3RpdmVBdWRpdCwgdGhpcy5wcm9ncmVzcy5jb250cm9sc0J5QXVkaXRbdGhpcy5hY3RpdmVBdWRpdF0pO1xuXG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcjxIVE1MQ2FudmFzRWxlbWVudD4oJyNsYWItY2FudmFzJyk7XG4gICAgaWYgKCFjYW52YXMpIHRocm93IG5ldyBFcnJvcignTWlzc2luZyAjbGFiLWNhbnZhcyBlbGVtZW50Jyk7XG5cbiAgICB0aGlzLmNhbnZhc1JlbmRlcmVyID0gbmV3IExhYkNhbnZhc1JlbmRlcmVyKFxuICAgICAgY2FudmFzLFxuICAgICAgKHN0YWdlKSA9PiB0aGlzLnNlbGVjdFN0YWdlKHN0YWdlKSxcbiAgICAgICgpID0+IHRoaXMudG9nZ2xlQ29tcGFyZSgpLFxuICAgICk7XG5cbiAgICB0aGlzLnVpID0gbmV3IExhYlVJKHtcbiAgICAgIG9uU3RhcnRMYWI6ICgpID0+IHRoaXMuc3RhcnRMYWIoKSxcbiAgICAgIG9uU2VsZWN0QXVkaXQ6IChpZCkgPT4gdGhpcy5zZWxlY3RBdWRpdChpZCksXG4gICAgICBvblNlbGVjdFN0YWdlOiAoc3RhZ2UpID0+IHRoaXMuc2VsZWN0U3RhZ2Uoc3RhZ2UpLFxuICAgICAgb25VcGRhdGVDb250cm9sczogKHBhdGNoLCBzb3VyY2UpID0+IHRoaXMudXBkYXRlQ29udHJvbHMocGF0Y2gsIHNvdXJjZSksXG4gICAgICBvblRvZ2dsZUNvbXBhcmU6ICgpID0+IHRoaXMudG9nZ2xlQ29tcGFyZSgpLFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB0aGlzLnRvZ2dsZU11dGUoKSxcbiAgICAgIG9uVHV0b3JpYWxOZXh0OiAoKSA9PiB0aGlzLmFkdmFuY2VUdXRvcmlhbCgxKSxcbiAgICAgIG9uVHV0b3JpYWxQcmV2OiAoKSA9PiB0aGlzLmFkdmFuY2VUdXRvcmlhbCgtMSksXG4gICAgICBvblR1dG9yaWFsU2tpcDogKCkgPT4gdGhpcy5za2lwVHV0b3JpYWwoKSxcbiAgICAgIG9uUmVzdGFydFR1dG9yaWFsOiAoKSA9PiB0aGlzLnJlc3RhcnRUdXRvcmlhbCgpLFxuICAgICAgb25EaXNtaXNzUG9wdXA6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy51aS5zaG93Q29uY2VwdFBvcHVwKG51bGwpO1xuICAgICAgfSxcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLmNhbnZhc1JlbmRlcmVyLnJlc2l6ZSgpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB0aGlzLmhhbmRsZUtleURvd24oZSkpO1xuXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHZvaWQgdGhpcy5ib290c3RyYXAoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHVuZGVmaW5lZCk7XG4gICAgfVxuXG4gICAgY29uc3QgW3NhdmVkXSA9IGF3YWl0IFByb21pc2UuYWxsKFtsb2FkTGFiUHJvZ3Jlc3MoKSwgdGhpcy5zb3VuZC5pbml0KCldKTtcbiAgICB0aGlzLnByb2dyZXNzID0gc2F2ZWQ7XG4gICAgdGhpcy5yZWNvbXB1dGUoZmFsc2UpO1xuICAgIHRoaXMudWkuc2V0TXV0ZWQodGhpcy5zb3VuZC5pc011dGVkKCkpO1xuICAgIHRoaXMudWkuc2V0VGl0bGVWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMuY2FudmFzUmVuZGVyZXIucmVzaXplKCk7XG4gICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcblxuICAgIHRoaXMudW5iaW5kQXV0b1NhdmUgPSBiaW5kTGFiQXV0b1NhdmUoKCkgPT4gdGhpcy5wcm9ncmVzcyk7XG5cbiAgICB0aGlzLmxhc3RGcmFtZVRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSAobm93IC0gdGhpcy5sYXN0RnJhbWVUcykgLyAxMDAwO1xuICAgICAgdGhpcy5sYXN0RnJhbWVUcyA9IG5vdztcbiAgICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgdGhpcy5jYW52YXNSZW5kZXJlci5zdGVwKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FudmFzUmVuZGVyZXIucmVuZGVyKCk7XG4gICAgICB0aGlzLnJhZklkID0gd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgY29uc3QgdG90YWxTY29yZSA9XG4gICAgICAgICAgc2VsZi5wcm9ncmVzcy5iZXN0U2NvcmVzLmJhZ3MgKyBzZWxmLnByb2dyZXNzLmJlc3RTY29yZXMuYm90dGxlcyArIHNlbGYucHJvZ3Jlc3MuYmVzdFNjb3Jlcy5jdXBzO1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogc2VsZi5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHRvdGFsU2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgICAgYWN0aXZlQXVkaXQ6IHNlbGYuYWN0aXZlQXVkaXQsXG4gICAgICAgICAgYWN0aXZlU3RhZ2U6IHNlbGYuYWN0aXZlU3RhZ2UsXG4gICAgICAgICAgdHV0b3JpYWxTdGVwOiBzZWxmLnR1dG9yaWFsU3RlcCxcbiAgICAgICAgICBiYWRnZXNDb3VudDogc2VsZi5wcm9ncmVzcy51bmxvY2tlZEJhZGdlcy5sZW5ndGgsXG4gICAgICAgICAgYmVhdHNCb3RoOiBzZWxmLnJlc3VsdC5iZWF0c0JvdGgsXG4gICAgICAgICAgd2F0ZXJXYXJuaW5nOiBzZWxmLnJlc3VsdC53YXRlckRlcGxldGlvbldhcm5pbmcsXG4gICAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgICAgfTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5jYW52YXNSZW5kZXJlci5zdGVwKDEgLyA2MCk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5jYW52YXNSZW5kZXJlci5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RBdWRpdChpZDogQXVkaXRJZCkge1xuICAgICAgICBzZWxmLnNlbGVjdEF1ZGl0KGlkKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RTdGFnZShzdGFnZTogU3RhZ2VJZCkge1xuICAgICAgICBzZWxmLnNlbGVjdFN0YWdlKHN0YWdlKTtcbiAgICAgIH0sXG4gICAgICBzdGFydExhYigpIHtcbiAgICAgICAgc2VsZi5zdGFydExhYigpO1xuICAgICAgfSxcbiAgICAgIHNraXBUdXRvcmlhbCgpIHtcbiAgICAgICAgc2VsZi5za2lwVHV0b3JpYWwoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlS2V5RG93bihlOiBLZXlib2FyZEV2ZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zdGFydExhYigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3Qgc3RhZ2VLZXlzOiBSZWNvcmQ8c3RyaW5nLCBTdGFnZUlkPiA9IHtcbiAgICAgICcxJzogJ2V4dHJhY3Rpb24nLFxuICAgICAgJzInOiAnbWFudWZhY3R1cmluZycsXG4gICAgICAnMyc6ICdzaGlwcGluZycsXG4gICAgICAnNCc6ICd1c2UnLFxuICAgICAgJzUnOiAnZW9sJyxcbiAgICB9O1xuICAgIGlmIChzdGFnZUtleXNbZS5rZXldKSB7XG4gICAgICB0aGlzLnNlbGVjdFN0YWdlKHN0YWdlS2V5c1tlLmtleV0pO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICB0aGlzLnRvZ2dsZU11dGUoKTtcbiAgICB9XG4gIH1cblxuICBzdGFydExhYigpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLnNldFRpdGxlVmlzaWJsZShmYWxzZSk7XG5cbiAgICBpZiAoIXRoaXMucHJvZ3Jlc3MudHV0b3JpYWxDb21wbGV0ZWQpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIHRoaXMudWkucmVuZGVyVHV0b3JpYWwodGhpcy50dXRvcmlhbFN0ZXApO1xuICAgIH1cbiAgICB0aGlzLnN5bmNBbGxWaWV3cygpO1xuICAgIHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5jYW52YXNSZW5kZXJlci5yZXNpemUoKSk7XG4gIH1cblxuICBzZWxlY3RBdWRpdChpZDogQXVkaXRJZCk6IHZvaWQge1xuICAgIGlmICghQVVESVRfT1JERVIuaW5jbHVkZXMoaWQpKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgdGhpcy5hY3RpdmVBdWRpdCA9IGlkO1xuICAgIHRoaXMucmVjb21wdXRlKGZhbHNlKTtcbiAgICB0aGlzLnN5bmNBbGxWaWV3cygpO1xuICB9XG5cbiAgc2VsZWN0U3RhZ2Uoc3RhZ2U6IFN0YWdlSWQpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3Qgb3JkZXI6IFN0YWdlSWRbXSA9IFsnZXh0cmFjdGlvbicsICdtYW51ZmFjdHVyaW5nJywgJ3NoaXBwaW5nJywgJ3VzZScsICdlb2wnXTtcbiAgICB0aGlzLnNvdW5kLnBsYXlTdGFnZVNlbGVjdChvcmRlci5pbmRleE9mKHN0YWdlKSk7XG4gICAgdGhpcy5hY3RpdmVTdGFnZSA9IHN0YWdlO1xuICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gIH1cblxuICB0b2dnbGVDb21wYXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN1ciA9IHRoaXMucHJvZ3Jlc3MuY29udHJvbHNCeUF1ZGl0W3RoaXMuYWN0aXZlQXVkaXRdO1xuICAgIHRoaXMudXBkYXRlQ29udHJvbHMoeyBjb21wYXJlSW5kZXg6IGN1ci5jb21wYXJlSW5kZXggPT09IDAgPyAxIDogMCB9LCAnY2hvaWNlJyk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy51aS5zZXRNdXRlZChtdXRlZCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbChkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy50dXRvcmlhbFN0ZXAgKyBkZWx0YTtcbiAgICBpZiAobmV4dCA+PSBUVVRPUklBTF9TVEVQUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuc2tpcFR1dG9yaWFsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gTWF0aC5tYXgoMCwgbmV4dCk7XG4gICAgLy8gR3VpZGUgcGxheWVyIHRvIHRoZSBtYXRjaGluZyBzdGFnZSBvbiBzdGVwIDMvNFxuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMikgdGhpcy5hY3RpdmVTdGFnZSA9ICdleHRyYWN0aW9uJztcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDMpIHRoaXMuYWN0aXZlU3RhZ2UgPSAndXNlJztcbiAgICB0aGlzLnVpLnJlbmRlclR1dG9yaWFsKHRoaXMudHV0b3JpYWxTdGVwKTtcbiAgICB0aGlzLnN5bmNBbGxWaWV3cygpO1xuICAgIHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5jYW52YXNSZW5kZXJlci5yZXNpemUoKSk7XG4gIH1cblxuICBza2lwVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IC0xO1xuICAgIHRoaXMucHJvZ3Jlc3MudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgIHRoaXMudWkucmVuZGVyVHV0b3JpYWwoLTEpO1xuICAgIHZvaWQgcGVyc2lzdExhYlByb2dyZXNzKHRoaXMucHJvZ3Jlc3MpO1xuICAgIHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5jYW52YXNSZW5kZXJlci5yZXNpemUoKSk7XG4gIH1cblxuICBwcml2YXRlIHJlc3RhcnRUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB0aGlzLnVpLnJlbmRlclR1dG9yaWFsKDApO1xuICAgIHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5jYW52YXNSZW5kZXJlci5yZXNpemUoKSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNvbnRyb2xzKHBhdGNoOiBQYXJ0aWFsPEF1ZGl0Q29udHJvbHNTdGF0ZT4sIHNvdXJjZT86ICdzbGlkZXInIHwgJ2RpYWwnIHwgJ2Nob2ljZScpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgY29udHJvbHMgPSB0aGlzLnByb2dyZXNzLmNvbnRyb2xzQnlBdWRpdFt0aGlzLmFjdGl2ZUF1ZGl0XTtcbiAgICBjb25zdCBwcmV2RW5lcmd5ID0gY29udHJvbHMuZW5lcmd5U291cmNlO1xuICAgIGNvbnN0IHByZXZFb2wgPSBjb250cm9scy5lb2xNb2RlO1xuXG4gICAgT2JqZWN0LmFzc2lnbihjb250cm9scywgcGF0Y2gpO1xuXG4gICAgaWYgKHNvdXJjZSA9PT0gJ3NsaWRlcicpIHtcbiAgICAgIGNvbnN0IG5vcm0gPVxuICAgICAgICBwYXRjaC5yZWN5Y2xlZFBjdCAhPT0gdW5kZWZpbmVkXG4gICAgICAgICAgPyBwYXRjaC5yZWN5Y2xlZFBjdCAvIDEwMFxuICAgICAgICAgIDogcGF0Y2gud2F0ZXJFZmZpY2llbmN5ICE9PSB1bmRlZmluZWRcbiAgICAgICAgICAgID8gcGF0Y2gud2F0ZXJFZmZpY2llbmN5IC8gMTAwXG4gICAgICAgICAgICA6IChjb250cm9scy5yZXVzZXMgLSAxKSAvIDE1MDtcbiAgICAgIHRoaXMuc291bmQucGxheVNsaWRlclRpY2sobm9ybSk7XG4gICAgfSBlbHNlIGlmIChzb3VyY2UgPT09ICdkaWFsJykge1xuICAgICAgY29uc3QgaWR4ID0gY29udHJvbHMuZW5lcmd5U291cmNlID09PSAnY29hbCcgPyAwIDogY29udHJvbHMuZW5lcmd5U291cmNlID09PSAnZ2FzJyA/IDEgOiAyO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5RGlhbENsaWNrKGlkeCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWNvbXB1dGUodHJ1ZSk7XG5cbiAgICAvLyBDb250ZXh0dWFsIEstMTIgY29uY2VwdCBwb3B1cHMgKG9uY2UgZWFjaCwgb25seSB3aGVuIHR1dG9yaWFsIGlzIGNsb3NlZClcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPCAwKSB7XG4gICAgICBpZiAodGhpcy5yZXN1bHQud2F0ZXJEZXBsZXRpb25XYXJuaW5nICYmICF0aGlzLnByZXZXYXRlcldhcm5pbmcpIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5V2FybmluZygpO1xuICAgICAgICB0aGlzLm1heWJlVHJpZ2dlckNvbmNlcHQoJ3dhdGVyX2RlcGxldGlvbicpO1xuICAgICAgfSBlbHNlIGlmIChwYXRjaC5lbmVyZ3lTb3VyY2UgJiYgcGF0Y2guZW5lcmd5U291cmNlICE9PSBwcmV2RW5lcmd5ICYmIHBhdGNoLmVuZXJneVNvdXJjZSAhPT0gJ2NvYWwnKSB7XG4gICAgICAgIHRoaXMubWF5YmVUcmlnZ2VyQ29uY2VwdCgnZW5lcmd5X2RpYWwnKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5yZXN1bHQuYmVhdHNCb3RoICYmICF0aGlzLnByZXZCZWF0c0JvdGgpIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5QnJlYWtFdmVuKCk7XG4gICAgICAgIHRoaXMuY2FudmFzUmVuZGVyZXIuYnVyc3RDb25mZXR0aSgnc2NhbGUnKTtcbiAgICAgICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0KCdicmVha19ldmVuJyk7XG4gICAgICB9IGVsc2UgaWYgKHBhdGNoLmVvbE1vZGUgPT09ICdtb2R1bGFyJyAmJiBwcmV2RW9sICE9PSAnbW9kdWxhcicpIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5QnJlYWtFdmVuKCk7XG4gICAgICAgIHRoaXMuY2FudmFzUmVuZGVyZXIuYnVyc3RDb25mZXR0aSgnd2hlZWwnKTtcbiAgICAgICAgdGhpcy5tYXliZVRyaWdnZXJDb25jZXB0KCdjcmFkbGVfdG9fY3JhZGxlJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnJlc3VsdC5iZWF0c0JvdGggJiYgIXRoaXMucHJldkJlYXRzQm90aCkge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5QnJlYWtFdmVuKCk7XG4gICAgICB0aGlzLmNhbnZhc1JlbmRlcmVyLmJ1cnN0Q29uZmV0dGkoJ3NjYWxlJyk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgbWF5YmVUcmlnZ2VyQ29uY2VwdChpZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucHJvZ3Jlc3Muc2VlblBvcHVwcy5pbmNsdWRlcyhpZCkpIHJldHVybjtcbiAgICBjb25zdCBwb3B1cCA9IENPTkNFUFRfUE9QVVBTW2lkXTtcbiAgICBpZiAoIXBvcHVwKSByZXR1cm47XG4gICAgdGhpcy5wcm9ncmVzcy5zZWVuUG9wdXBzLnB1c2goaWQpO1xuICAgIHRoaXMudWkuc2hvd0NvbmNlcHRQb3B1cChwb3B1cCk7XG4gICAgdm9pZCBwZXJzaXN0TGFiUHJvZ3Jlc3ModGhpcy5wcm9ncmVzcyk7XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZShjaGVja01pbGVzdG9uZXM6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnByZXZCZWF0c0JvdGggPSB0aGlzLnJlc3VsdD8uYmVhdHNCb3RoID8/IGZhbHNlO1xuICAgIHRoaXMucHJldldhdGVyV2FybmluZyA9IHRoaXMucmVzdWx0Py53YXRlckRlcGxldGlvbldhcm5pbmcgPz8gZmFsc2U7XG5cbiAgICBjb25zdCBjb250cm9scyA9IHRoaXMucHJvZ3Jlc3MuY29udHJvbHNCeUF1ZGl0W3RoaXMuYWN0aXZlQXVkaXRdO1xuICAgIHRoaXMucmVzdWx0ID0gY29tcHV0ZUF1ZGl0KHRoaXMuYWN0aXZlQXVkaXQsIGNvbnRyb2xzKTtcblxuICAgIGxldCBkaXJ0eSA9IGZhbHNlO1xuICAgIGlmICh0aGlzLnJlc3VsdC5zY29yZSA+IHRoaXMucHJvZ3Jlc3MuYmVzdFNjb3Jlc1t0aGlzLmFjdGl2ZUF1ZGl0XSkge1xuICAgICAgdGhpcy5wcm9ncmVzcy5iZXN0U2NvcmVzW3RoaXMuYWN0aXZlQXVkaXRdID0gdGhpcy5yZXN1bHQuc2NvcmU7XG4gICAgICBkaXJ0eSA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKFxuICAgICAgKHRoaXMucmVzdWx0LmdyYWRlID09PSAnQScgfHwgdGhpcy5yZXN1bHQuZ3JhZGUgPT09ICdBKycpICYmXG4gICAgICAhdGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRBdWRpdHMuaW5jbHVkZXModGhpcy5hY3RpdmVBdWRpdClcbiAgICApIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MuY29tcGxldGVkQXVkaXRzLnB1c2godGhpcy5hY3RpdmVBdWRpdCk7XG4gICAgICBkaXJ0eSA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKGNoZWNrTWlsZXN0b25lcykge1xuICAgICAgY29uc3QgbmV3bHlVbmxvY2tlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGdyYW50ID0gKGJhZGdlSWQ6IHN0cmluZywgY29uZDogYm9vbGVhbikgPT4ge1xuICAgICAgICBpZiAoY29uZCAmJiAhdGhpcy5wcm9ncmVzcy51bmxvY2tlZEJhZGdlcy5pbmNsdWRlcyhiYWRnZUlkKSkge1xuICAgICAgICAgIHRoaXMucHJvZ3Jlc3MudW5sb2NrZWRCYWRnZXMucHVzaChiYWRnZUlkKTtcbiAgICAgICAgICBuZXdseVVubG9ja2VkLnB1c2goYmFkZ2VJZCk7XG4gICAgICAgICAgZGlydHkgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9O1xuXG4gICAgICBncmFudCgnd2F0ZXJfZ3VhcmRpYW4nLCAhdGhpcy5yZXN1bHQud2F0ZXJEZXBsZXRpb25XYXJuaW5nICYmIHRoaXMucmVzdWx0LndhdGVyU3RyZXNzUGN0IDw9IDI1KTtcbiAgICAgIGdyYW50KCdjbGVhbl9ncmlkJywgY29udHJvbHMuZW5lcmd5U291cmNlID09PSAncmVuZXdhYmxlJyk7XG4gICAgICBncmFudCgnYnJlYWtfZXZlbicsIHRoaXMucmVzdWx0LmJlYXRzQm90aCk7XG4gICAgICBncmFudCgnY2lyY3VsYXJfbWFzdGVyJywgY29udHJvbHMuZW9sTW9kZSA9PT0gJ21vZHVsYXInICYmIHRoaXMucmVzdWx0LmNpcmN1bGFyaXR5UGN0ID49IDgwKTtcbiAgICAgIGdyYW50KCdjYXJib25femVybycsIHRoaXMucmVzdWx0LmNhcmJvblplcm9DZXJ0aWZpZWQpO1xuICAgICAgZ3JhbnQoJ2Z1bGxfbGFiJywgdGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRBdWRpdHMubGVuZ3RoID49IDMpO1xuXG4gICAgICBpZiAobmV3bHlVbmxvY2tlZC5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNvbnN0IGZpcnN0ID0gQkFER0VTLmZpbmQoKGIpID0+IGIuaWQgPT09IG5ld2x5VW5sb2NrZWRbMF0pO1xuICAgICAgICBpZiAoZmlyc3QpIHtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlCYWRnZUZhbmZhcmUoKTtcbiAgICAgICAgICB0aGlzLmNhbnZhc1JlbmRlcmVyLmJ1cnN0Q29uZmV0dGkoJ3doZWVsJyk7XG4gICAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoYCR7Zmlyc3QuaWNvbn0gQmFkZ2UgVW5sb2NrZWQ6ICR7Zmlyc3QudGl0bGV9IWApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGRpcnR5KSB7XG4gICAgICB2b2lkIHBlcnNpc3RMYWJQcm9ncmVzcyh0aGlzLnByb2dyZXNzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNBbGxWaWV3cygpOiB2b2lkIHtcbiAgICBjb25zdCBjb250cm9scyA9IHRoaXMucHJvZ3Jlc3MuY29udHJvbHNCeUF1ZGl0W3RoaXMuYWN0aXZlQXVkaXRdO1xuICAgIHRoaXMuY2FudmFzUmVuZGVyZXIuc2V0RGF0YSh0aGlzLmFjdGl2ZUF1ZGl0LCB0aGlzLmFjdGl2ZVN0YWdlLCBjb250cm9scywgdGhpcy5yZXN1bHQpO1xuICAgIHRoaXMudWkucmVuZGVyQWxsKHRoaXMuYWN0aXZlQXVkaXQsIHRoaXMuYWN0aXZlU3RhZ2UsIGNvbnRyb2xzLCB0aGlzLnJlc3VsdCwgdGhpcy5wcm9ncmVzcyk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5jYW5jZWxBbmltYXRpb25GcmFtZSh0aGlzLnJhZklkKTtcbiAgICB0aGlzLnVuYmluZEF1dG9TYXZlPy4oKTtcbiAgICB0aGlzLmNhbnZhc1JlbmRlcmVyLmRpc3Bvc2UoKTtcbiAgICB0aGlzLnNvdW5kLmRpc3Bvc2UoKTtcbiAgfVxufVxuXG53aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgbmV3IENpcmN1bGFyRGVzaWduTGFiQXBwKCk7XG59KTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVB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
