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
  var LabAudio = class {
    audio;
    bgmStarted = false;
    bgmLoaded = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "cluster_quest_muted"
      });
    }
    async initAndUnlock() {
      try {
        await this.audio.unlock();
        if (!this.bgmLoaded) {
          this.bgmLoaded = true;
          const res = await this.audio.load({
            bgm: "assets/audio/bgm_lab.mp3"
          });
          if (res.loaded.includes("bgm") && !this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
          }
        } else if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 400 });
        }
      } catch {
      }
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playTone(freq, endFreq, duration, type = "sine", gainPeak = 0.22, delay = 0) {
      const ctx = this.audio.context;
      const bus = this.audio.sfxGain;
      if (!ctx || !bus || this.audio.isMuted()) return;
      try {
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }
        gain.gain.setValueAtTime(1e-4, now);
        gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {
      }
    }
    playDotDrop(pitchIndex = 0) {
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const base = pentatonic[Math.abs(pitchIndex) % pentatonic.length];
      this.playTone(base * 0.85, base, 0.12, "triangle", 0.2);
    }
    playPlaceCentroids() {
      this.playTone(392, 523.25, 0.14, "triangle", 0.22, 0);
      this.playTone(523.25, 659.25, 0.16, "sine", 0.18, 0.06);
    }
    playStepGlide() {
      this.playTone(440, 587.33, 0.22, "sine", 0.18, 0);
      this.playTone(659.25, 783.99, 0.18, "triangle", 0.12, 0.05);
    }
    playStabilized() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, n, 0.26, "triangle", 0.2, i * 0.065);
      });
    }
    playPopup() {
      this.playTone(480, 640, 0.11, "sine", 0.15, 0);
    }
    playOutlierAlert() {
      this.playTone(330, 293.66, 0.16, "triangle", 0.22, 0);
      this.playTone(293.66, 261.63, 0.22, "triangle", 0.2, 0.12);
    }
    playDensitySuccess() {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((n, i) => {
        this.playTone(n, n, 0.3, "sine", 0.2, i * 0.07);
      });
    }
    playClick() {
      this.playTone(620, 520, 0.06, "sine", 0.12, 0);
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/scenarios.ts
  var CLUSTER_PALETTE = [
    { main: "#EC5F74", pastel: "rgba(255, 189, 200, 0.42)", border: "#EC5F74", name: "Coral" },
    { main: "#3E92D6", pastel: "rgba(176, 220, 255, 0.42)", border: "#3E92D6", name: "Sky" },
    { main: "#2FA880", pastel: "rgba(170, 238, 214, 0.42)", border: "#2FA880", name: "Mint" },
    { main: "#E09132", pastel: "rgba(255, 224, 174, 0.42)", border: "#E09132", name: "Amber" },
    { main: "#8A6AD6", pastel: "rgba(213, 198, 255, 0.42)", border: "#8A6AD6", name: "Lavender" },
    { main: "#E07250", pastel: "rgba(255, 206, 188, 0.42)", border: "#E07250", name: "Peach" }
  ];
  var CONCEPTS = {
    unlabelled_data: {
      id: "unlabelled_data",
      title: "What Is Unlabelled Data?",
      badge: "Core Idea #1",
      summary: "Every gray dot on this radar has NO name tag or category yet!",
      details: "In Unsupervised Learning, nobody tells the computer what groups exist ahead of time. Instead, the algorithm looks at where dots sit on the chart and discovers hidden neighborhoods all by itself.",
      realWorld: "Music apps group songs by tempo and energy without humans sorting millions of tracks by hand."
    },
    centroids: {
      id: "centroids",
      title: "Meet the Centroids!",
      badge: "Core Idea #2",
      summary: "A centroid (the star marker) is the center point of a cluster.",
      details: "K-Means works in two repeating steps: (1) Every dot joins its nearest centroid. (2) Each centroid glides to the average center of its dots. When centroids stop moving, the clusters have stabilized!",
      realWorld: "Delivery companies place warehouses at the centroid of customer neighborhoods to shorten travel time."
    },
    voronoi: {
      id: "voronoi",
      title: "Animated Voronoi Boundaries",
      badge: "Core Idea #3",
      summary: "Those pastel regions show every spot closest to each centroid.",
      details: "Every border line sits halfway between two centroids. As a centroid glides toward its dots, the Voronoi fences shift in real time\u2014showing which territory belongs to which group!",
      realWorld: "City planners use Voronoi zones to assign every home to its closest fire station or library."
    },
    elbow_method: {
      id: "elbow_method",
      title: "Choosing K with the Elbow Method",
      badge: "Core Idea #4",
      summary: "How many groups (K) should we pick? Look for the bend in the curve!",
      details: "Inertia measures how spread out dots are from their centroids. Adding more clusters always lowers inertia\u2014but after the true number of groups, the drop flattens out. That sharp bend looks like an elbow!",
      realWorld: "Data scientists use the Elbow Method to avoid splitting one natural group into too many tiny pieces."
    },
    outliers: {
      id: "outliers",
      title: "Watch Out for Outliers!",
      badge: "Data Detective Alert",
      summary: "One far-away dot can tug a centroid off-center!",
      details: "Because K-Means moves each centroid to the average (mean) of its dots, a single extreme outlier acts like a heavy weight on a seesaw\u2014pulling the star marker away from the real crowd.",
      realWorld: "A single billionaire walking into a coffee shop makes the average customer income look way higher than the typical visitor."
    },
    density_vs_kmeans: {
      id: "density_vs_kmeans",
      title: "When Rings Beat K-Means!",
      badge: "Advanced Discovery",
      summary: "K-Means draws straight fences, so it slices right through rings!",
      details: "K-Means assumes clusters are round, blob-shaped clouds. For nested rings or curved swirls, straight Voronoi borders cannot separate inside from outside. Density Clustering (DBSCAN) connects nearby neighbors step-by-step instead!",
      realWorld: "Astronomers use density clustering to trace curved spiral galaxy arms and ring nebulae."
    }
  };
  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng) {
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
  function makeBlobPoints(seed, blobs, startId = 1) {
    const rng = createRng(seed);
    const pts = [];
    let id = startId;
    for (const b of blobs) {
      for (let i = 0; i < b.count; i++) {
        const x = Math.min(0.93, Math.max(0.07, b.cx + gaussian(rng) * b.rx));
        const y = Math.min(0.93, Math.max(0.07, b.cy + gaussian(rng) * b.ry));
        pts.push({
          id: id++,
          x,
          y,
          cluster: -1,
          spawnAnim: 1,
          pulsePhase: rng() * Math.PI * 2
        });
      }
    }
    return pts;
  }
  function makeConcentricRings(seed) {
    const rng = createRng(seed);
    const pts = [];
    let id = 1;
    const innerCount = 26;
    for (let i = 0; i < innerCount; i++) {
      const angle = i / innerCount * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const r = 0.125 + (rng() - 0.5) * 0.025;
      pts.push({
        id: id++,
        x: 0.5 + Math.cos(angle) * r,
        y: 0.5 + Math.sin(angle) * r,
        cluster: -1,
        spawnAnim: 1,
        pulsePhase: rng() * Math.PI * 2
      });
    }
    const outerCount = 46;
    for (let i = 0; i < outerCount; i++) {
      const angle = i / outerCount * Math.PI * 2 + (rng() - 0.5) * 0.09;
      const r = 0.345 + (rng() - 0.5) * 0.03;
      pts.push({
        id: id++,
        x: 0.5 + Math.cos(angle) * r,
        y: 0.5 + Math.sin(angle) * r,
        cluster: -1,
        spawnAnim: 1,
        pulsePhase: rng() * Math.PI * 2
      });
    }
    return pts;
  }
  var SCENARIOS = [
    {
      id: "tutorial",
      shortName: "1. Tutorial",
      title: "Lab Warm-Up: Dot Drop Basics",
      subtitle: "Drop unlabelled dots and watch K-Means discover two groups.",
      xAxisLabel: "Feature X (Speed)",
      yAxisLabel: "Feature Y (Size)",
      xRange: ["Low", "High"],
      yRange: ["Small", "Large"],
      defaultK: 2,
      optimalK: 2,
      goalText: "Drop 3+ dots, place K=2 centroids, and stabilize!",
      allowDropDots: true,
      introConcept: "unlabelled_data",
      generatePoints: () => makeBlobPoints(101, [
        { cx: 0.27, cy: 0.32, rx: 0.065, ry: 0.065, count: 10 },
        { cx: 0.72, cy: 0.68, rx: 0.065, ry: 0.065, count: 10 }
      ])
    },
    {
      id: "customers",
      shortName: "2. Customers",
      title: "Corner Market: Customer Habits",
      subtitle: "Group shoppers by visits and basket size\u2014then test an outlier!",
      xAxisLabel: "Weekly Store Visits",
      yAxisLabel: "Avg. Basket Size ($)",
      xRange: ["1x/wk", "10x/wk"],
      yRange: ["$10", "$100"],
      defaultK: 2,
      optimalK: 3,
      goalText: "Find optimal K (try Elbow Method) and stabilize the 3 shopper groups!",
      allowDropDots: true,
      introConcept: "elbow_method",
      generatePoints: () => makeBlobPoints(202, [
        { cx: 0.22, cy: 0.26, rx: 0.06, ry: 0.065, count: 14 },
        { cx: 0.74, cy: 0.3, rx: 0.065, ry: 0.06, count: 14 },
        { cx: 0.48, cy: 0.76, rx: 0.07, ry: 0.06, count: 15 }
      ])
    },
    {
      id: "galaxies",
      shortName: "3. Galaxies",
      title: "Deep Space: Galaxy Star Clusters",
      subtitle: "Chart star temperature vs. brightness to spot 4 natural star families.",
      xAxisLabel: "Surface Temperature",
      yAxisLabel: "Star Brightness",
      xRange: ["Cool Red", "Hot Blue"],
      yRange: ["Dim", "Superbright"],
      defaultK: 2,
      optimalK: 4,
      goalText: "Use the Elbow Method to find optimal K=4, then stabilize!",
      allowDropDots: true,
      generatePoints: () => makeBlobPoints(303, [
        { cx: 0.22, cy: 0.25, rx: 0.052, ry: 0.052, count: 12 },
        { cx: 0.76, cy: 0.24, rx: 0.055, ry: 0.052, count: 12 },
        { cx: 0.26, cy: 0.76, rx: 0.052, ry: 0.055, count: 12 },
        { cx: 0.74, cy: 0.77, rx: 0.055, ry: 0.052, count: 13 }
      ])
    },
    {
      id: "music",
      shortName: "4. Music",
      title: "Playlist AI: Music Tracks",
      subtitle: "Cluster unlabelled tracks by Tempo (BPM) and Energy to build moods.",
      xAxisLabel: "Tempo (BPM)",
      yAxisLabel: "Track Energy",
      xRange: ["60 BPM", "180 BPM"],
      yRange: ["Chill", "Hype"],
      defaultK: 2,
      optimalK: 3,
      goalText: "Discover the 3 hidden playlist moods (K=3) and stabilize!",
      allowDropDots: true,
      generatePoints: () => makeBlobPoints(404, [
        { cx: 0.23, cy: 0.28, rx: 0.065, ry: 0.065, count: 15 },
        { cx: 0.54, cy: 0.58, rx: 0.062, ry: 0.062, count: 15 },
        { cx: 0.8, cy: 0.8, rx: 0.055, ry: 0.055, count: 15 }
      ])
    },
    {
      id: "rings",
      shortName: "5. Rings",
      title: "Cosmic Rings: K-Means Limit Test",
      subtitle: "Try K-Means on nested rings\u2014then switch to Density Mode!",
      xAxisLabel: "Orbital X",
      yAxisLabel: "Orbital Y",
      xRange: ["-10 AU", "+10 AU"],
      yRange: ["-10 AU", "+10 AU"],
      defaultK: 2,
      optimalK: 2,
      goalText: "Run K-Means to see it slice the rings, then use Density Mode (DBSCAN)!",
      requiresDensity: true,
      allowDropDots: false,
      introConcept: "density_vs_kmeans",
      generatePoints: () => makeConcentricRings(505)
    },
    {
      id: "sandbox",
      shortName: "Sandbox",
      title: "Free-Play Pattern Sandbox",
      subtitle: "Drop your own dots & outliers, test any K, or compare Density Mode.",
      xAxisLabel: "Custom Feature X",
      yAxisLabel: "Custom Feature Y",
      xRange: ["0", "100"],
      yRange: ["0", "100"],
      defaultK: 3,
      optimalK: -1,
      goalText: "Tap anywhere to drop dots and experiment freely!",
      allowDropDots: true,
      generatePoints: () => []
    }
  ];
  var CORE_SCENARIO_IDS = [
    "tutorial",
    "customers",
    "galaxies",
    "music",
    "rings"
  ];
  function getScenario(id) {
    return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
  }

  // src/clustering.ts
  function distSq(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy;
  }
  function createInitialCentroids(points, k, seed = 17) {
    const centroids = [];
    let s = seed + k * 97 + points.length * 13 >>> 0;
    const rand = () => {
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    let minX = 0.2;
    let maxX = 0.8;
    let minY = 0.2;
    let maxY = 0.8;
    if (points.length >= 2) {
      minX = Math.min(...points.map((p) => p.x));
      maxX = Math.max(...points.map((p) => p.x));
      minY = Math.min(...points.map((p) => p.y));
      maxY = Math.max(...points.map((p) => p.y));
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const rx = Math.max(0.12, (maxX - minX) * 0.28);
    const ry = Math.max(0.12, (maxY - minY) * 0.28);
    const baseAngle = rand() * Math.PI * 2;
    for (let i = 0; i < k; i++) {
      const angle = baseAngle + i / k * Math.PI * 2;
      const jitterX = (rand() - 0.5) * 0.06;
      const jitterY = (rand() - 0.5) * 0.06;
      const x = Math.min(0.9, Math.max(0.1, cx + Math.cos(angle) * rx + jitterX));
      const y = Math.min(0.9, Math.max(0.1, cy + Math.sin(angle) * ry + jitterY));
      const pal = CLUSTER_PALETTE[i % CLUSTER_PALETTE.length];
      centroids.push({
        id: i,
        x,
        y,
        startX: x,
        startY: y,
        targetX: x,
        targetY: y,
        color: pal.main,
        pastel: pal.pastel,
        trail: [{ x, y }],
        assignedCount: 0,
        stabilized: false,
        checkAnim: 0
      });
    }
    return centroids;
  }
  function assignPointsToCentroids(points, centroids) {
    if (centroids.length === 0) return 0;
    for (const c of centroids) {
      c.assignedCount = 0;
    }
    let changed = 0;
    for (const p of points) {
      let bestIdx = 0;
      let bestD = Infinity;
      for (let i = 0; i < centroids.length; i++) {
        const d = distSq(p.x, p.y, centroids[i].x, centroids[i].y);
        if (d < bestD) {
          bestD = d;
          bestIdx = i;
        }
      }
      if (p.cluster !== bestIdx) {
        changed++;
        p.cluster = bestIdx;
      }
      centroids[bestIdx].assignedCount++;
    }
    return changed;
  }
  function computeCentroidTargets(points, centroids) {
    let maxShift = 0;
    for (const c of centroids) {
      c.startX = c.x;
      c.startY = c.y;
      let sx = 0;
      let sy = 0;
      let count = 0;
      for (const p of points) {
        if (p.cluster === c.id) {
          sx += p.x;
          sy += p.y;
          count++;
        }
      }
      c.assignedCount = count;
      if (count > 0) {
        c.targetX = sx / count;
        c.targetY = sy / count;
      } else {
        c.targetX = c.x;
        c.targetY = c.y;
      }
      const shift = Math.hypot(c.targetX - c.x, c.targetY - c.y);
      if (shift > maxShift) maxShift = shift;
    }
    return maxShift;
  }
  function computeInertia(points, centroids) {
    if (points.length === 0 || centroids.length === 0) return 0;
    let sum = 0;
    for (const p of points) {
      if (p.cluster >= 0 && p.cluster < centroids.length) {
        const c = centroids[p.cluster];
        sum += distSq(p.x, p.y, c.x, c.y);
      }
    }
    return Math.round(sum * 1e3) / 10;
  }
  function computeElbowCurve(points, maxK = 6) {
    const entries = [];
    if (points.length === 0) {
      for (let k = 1; k <= maxK; k++) entries.push({ k, inertia: 0 });
      return entries;
    }
    const actualMax = Math.min(maxK, points.length);
    for (let k = 1; k <= actualMax; k++) {
      let bestInertia = Infinity;
      for (let trial = 0; trial < 5; trial++) {
        const clonePts = points.map((p) => ({ ...p, cluster: -1 }));
        const cents = seedKMeansPlusPlus(clonePts, k, 77 + trial * 31 + k * 19);
        for (let iter = 0; iter < 25; iter++) {
          assignPointsToCentroids(clonePts, cents);
          const shift = computeCentroidTargets(clonePts, cents);
          for (const c of cents) {
            c.x = c.targetX;
            c.y = c.targetY;
          }
          if (shift < 5e-4) break;
        }
        assignPointsToCentroids(clonePts, cents);
        const inertia = computeInertia(clonePts, cents);
        if (inertia < bestInertia) bestInertia = inertia;
      }
      entries.push({ k, inertia: bestInertia });
    }
    return entries;
  }
  function seedKMeansPlusPlus(points, k, seed) {
    let s = seed >>> 0;
    const rand = () => {
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const chosen = [];
    const first = points[Math.floor(rand() * points.length)];
    chosen.push({ x: first.x, y: first.y });
    while (chosen.length < k) {
      const dists = points.map((p) => {
        let minD = Infinity;
        for (const c of chosen) {
          const d = distSq(p.x, p.y, c.x, c.y);
          if (d < minD) minD = d;
        }
        return minD;
      });
      const total = dists.reduce((a, b) => a + b, 0);
      if (total <= 1e-9) {
        const pick = points[Math.floor(rand() * points.length)];
        chosen.push({ x: pick.x, y: pick.y });
        continue;
      }
      let r = rand() * total;
      let idx = points.length - 1;
      for (let i = 0; i < dists.length; i++) {
        r -= dists[i];
        if (r <= 0) {
          idx = i;
          break;
        }
      }
      chosen.push({ x: points[idx].x, y: points[idx].y });
    }
    return chosen.map((pos, i) => {
      const pal = CLUSTER_PALETTE[i % CLUSTER_PALETTE.length];
      return {
        id: i,
        x: pos.x,
        y: pos.y,
        startX: pos.x,
        startY: pos.y,
        targetX: pos.x,
        targetY: pos.y,
        color: pal.main,
        pastel: pal.pastel,
        trail: [{ x: pos.x, y: pos.y }],
        assignedCount: 0,
        stabilized: false,
        checkAnim: 0
      };
    });
  }
  function estimateElbowK(entries) {
    if (entries.length <= 2) return entries.length;
    const first = entries[0];
    const last = entries[entries.length - 1];
    const dx = last.k - first.k;
    const dy = last.inertia - first.inertia;
    const len = Math.hypot(dx, dy) || 1;
    let bestK = entries[0].k;
    let bestDist = -1;
    for (let i = 1; i < entries.length - 1; i++) {
      const e = entries[i];
      const dist = Math.abs(dy * e.k - dx * e.inertia + last.k * first.inertia - last.inertia * first.k) / len;
      if (dist > bestDist) {
        bestDist = dist;
        bestK = e.k;
      }
    }
    return bestK;
  }
  function detectOutlierPull(points, centroids) {
    for (const c of centroids) {
      const members = points.filter((p) => p.cluster === c.id);
      if (members.length < 4) continue;
      const sortedX = members.map((p) => p.x).sort((a, b) => a - b);
      const sortedY = members.map((p) => p.y).sort((a, b) => a - b);
      const medX = sortedX[Math.floor(sortedX.length / 2)];
      const medY = sortedY[Math.floor(sortedY.length / 2)];
      const dists = members.map((p) => Math.hypot(p.x - medX, p.y - medY));
      const sortedD = [...dists].sort((a, b) => a - b);
      const medD = Math.max(0.035, sortedD[Math.floor(sortedD.length / 2)]);
      let worstPoint = null;
      let worstDist = 0;
      for (let i = 0; i < members.length; i++) {
        if (dists[i] > worstDist) {
          worstDist = dists[i];
          worstPoint = members[i];
        }
      }
      const pull = Math.hypot(c.x - medX, c.y - medY);
      if (worstPoint && (worstPoint.isOutlier || worstDist > medD * 2.75) && worstDist > 0.2 && pull > 0.018) {
        return {
          pointId: worstPoint.id,
          centroidId: c.id,
          pullDistance: pull
        };
      }
    }
    return null;
  }
  function runDBSCAN(points, eps = 0.095, minPts = 3) {
    const epsSq = eps * eps;
    const visited = /* @__PURE__ */ new Set();
    for (const p of points) {
      p.cluster = -1;
    }
    const regionQuery = (idx) => {
      const res = [];
      const pi = points[idx];
      for (let j = 0; j < points.length; j++) {
        if (distSq(pi.x, pi.y, points[j].x, points[j].y) <= epsSq) {
          res.push(j);
        }
      }
      return res;
    };
    let clusterId = 0;
    for (let i = 0; i < points.length; i++) {
      if (visited.has(i)) continue;
      visited.add(i);
      const neighbors = regionQuery(i);
      if (neighbors.length < minPts) {
        points[i].cluster = -1;
        continue;
      }
      points[i].cluster = clusterId;
      const queue = [...neighbors];
      for (let q = 0; q < queue.length; q++) {
        const nIdx = queue[q];
        if (!visited.has(nIdx)) {
          visited.add(nIdx);
          const nNeighbors = regionQuery(nIdx);
          if (nNeighbors.length >= minPts) {
            for (const nn of nNeighbors) {
              if (!queue.includes(nn)) queue.push(nn);
            }
          }
        }
        if (points[nIdx].cluster === -1) {
          points[nIdx].cluster = clusterId;
        }
      }
      clusterId++;
    }
    return clusterId;
  }
  function computeVoronoiPolygon(centroids, index) {
    let poly = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 }
    ];
    const ci = centroids[index];
    for (let j = 0; j < centroids.length; j++) {
      if (j === index) continue;
      const cj = centroids[j];
      const nx = cj.x - ci.x;
      const ny = cj.y - ci.y;
      if (nx * nx + ny * ny < 1e-10) continue;
      const mx = (ci.x + cj.x) * 0.5;
      const my = (ci.y + cj.y) * 0.5;
      poly = clipPolygonHalfPlane(poly, mx, my, nx, ny);
      if (poly.length === 0) break;
    }
    return poly;
  }
  function clipPolygonHalfPlane(poly, mx, my, nx, ny) {
    const out = [];
    const len = poly.length;
    if (len === 0) return out;
    const evalPt = (p) => (p.x - mx) * nx + (p.y - my) * ny;
    let prev = poly[len - 1];
    let prevVal = evalPt(prev);
    for (let i = 0; i < len; i++) {
      const curr = poly[i];
      const currVal = evalPt(curr);
      const currInside = currVal <= 0;
      const prevInside = prevVal <= 0;
      if (currInside) {
        if (!prevInside) {
          const t = prevVal / (prevVal - currVal);
          out.push({
            x: prev.x + (curr.x - prev.x) * t,
            y: prev.y + (curr.y - prev.y) * t
          });
        }
        out.push(curr);
      } else if (prevInside) {
        const t = prevVal / (prevVal - currVal);
        out.push({
          x: prev.x + (curr.x - prev.x) * t,
          y: prev.y + (curr.y - prev.y) * t
        });
      }
      prev = curr;
      prevVal = currVal;
    }
    return out;
  }

  // src/renderer.ts
  var RadarRenderer = class {
    canvas;
    ctx;
    width = 800;
    height = 600;
    dpr = 1;
    plotRect = { x: 64, y: 40, w: 680, h: 500 };
    // Ambient title-screen demo centroids & dots
    demoDots = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.seedDemoDots();
    }
    seedDemoDots() {
      const centers = [
        { cx: 0.24, cy: 0.3 },
        { cx: 0.75, cy: 0.34 },
        { cx: 0.48, cy: 0.74 },
        { cx: 0.78, cy: 0.76 }
      ];
      let s = 42;
      const rand = () => {
        s = s * 1664525 + 1013904223 >>> 0;
        return s / 4294967296;
      };
      for (const c of centers) {
        for (let i = 0; i < 14; i++) {
          const a = rand() * Math.PI * 2;
          const r = Math.sqrt(rand()) * 0.11;
          this.demoDots.push({
            x: Math.min(0.95, Math.max(0.05, c.cx + Math.cos(a) * r)),
            y: Math.min(0.95, Math.max(0.05, c.cy + Math.sin(a) * r))
          });
        }
      }
    }
    resize(cssWidth, cssHeight) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(120, Math.floor(cssWidth));
      this.height = Math.max(120, Math.floor(cssHeight));
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const compact = this.width < 460 || this.height < 360;
      const padLeft = compact ? 38 : 54;
      const padRight = compact ? 16 : 24;
      const padTop = compact ? 16 : 24;
      const padBottom = compact ? 36 : 48;
      this.plotRect = {
        x: padLeft,
        y: padTop,
        w: Math.max(80, this.width - padLeft - padRight),
        h: Math.max(80, this.height - padTop - padBottom)
      };
    }
    getPlotRect() {
      return this.plotRect;
    }
    /** Converts normalized [0,1] radar coords (y=0 bottom, y=1 top) to canvas px */
    toPx(nx, ny) {
      const r = this.plotRect;
      return {
        x: r.x + nx * r.w,
        y: r.y + (1 - ny) * r.h
      };
    }
    /** Converts canvas CSS px to normalized [0,1] radar coords, or null if outside */
    fromPx(px, py) {
      const r = this.plotRect;
      if (px < r.x || px > r.x + r.w || py < r.y || py > r.y + r.h) {
        return null;
      }
      return {
        x: Math.min(0.97, Math.max(0.03, (px - r.x) / r.w)),
        y: Math.min(0.97, Math.max(0.03, 1 - (py - r.y) / r.h))
      };
    }
    render(state) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.fillStyle = "#F3EFE6";
      ctx.fillRect(0, 0, this.width, this.height);
      if (state.screen === "title") {
        this.renderTitleBackdrop(state.time);
        return;
      }
      const r = this.plotRect;
      ctx.save();
      ctx.shadowColor = "rgba(44, 58, 78, 0.08)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      this.roundRectPath(r.x, r.y, r.w, r.h, 16);
      ctx.fillStyle = "#FCFBF7";
      ctx.fill();
      ctx.restore();
      ctx.save();
      this.roundRectPath(r.x, r.y, r.w, r.h, 16);
      ctx.clip();
      if (state.mode === "kmeans" && state.showVoronoi && state.centroids.length > 0) {
        this.drawVoronoiCells(state.centroids);
      }
      this.drawRadarGrid(state.time);
      if (state.mode === "dbscan") {
        this.drawDensityConnections(state.points);
      }
      if (state.mode === "kmeans" && state.centroids.length > 0) {
        this.drawTethers(state.points, state.centroids, state.outlierInfo, state.time);
      }
      if (state.mode === "kmeans" && state.centroids.length > 0) {
        this.drawCentroidTrails(state.centroids);
      }
      this.drawDataPoints(state.points, state.outlierInfo, state.time);
      if (state.mode === "kmeans" && state.centroids.length > 0) {
        this.drawCentroids(state.centroids, state.time);
      }
      if (state.canDropDots && state.hoverPos) {
        const p = this.toPx(state.hoverPos.x, state.hoverPos.y);
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, state.dropMode === "outlier" ? 10 : 8, 0, Math.PI * 2);
        ctx.fillStyle = state.dropMode === "outlier" ? "rgba(236, 95, 116, 0.28)" : "rgba(62, 146, 214, 0.25)";
        ctx.fill();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = state.dropMode === "outlier" ? "#EC5F74" : "#3E92D6";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      this.drawSparkles(state.sparkles);
      ctx.restore();
      this.roundRectPath(r.x, r.y, r.w, r.h, 16);
      ctx.strokeStyle = "#D5CFC1";
      ctx.lineWidth = 2;
      ctx.stroke();
      this.drawAxisLabels(state.scenario);
    }
    renderTitleBackdrop(time) {
      const ctx = this.ctx;
      const prevPlot = this.plotRect;
      this.plotRect = { x: 0, y: 0, w: this.width, h: this.height };
      const demoCentroids = [
        {
          id: 0,
          x: 0.25 + Math.cos(time * 0.45) * 0.05,
          y: 0.32 + Math.sin(time * 0.55) * 0.04,
          startX: 0,
          startY: 0,
          targetX: 0,
          targetY: 0,
          color: CLUSTER_PALETTE[0].main,
          pastel: CLUSTER_PALETTE[0].pastel,
          trail: [],
          assignedCount: 0,
          stabilized: false,
          checkAnim: 0
        },
        {
          id: 1,
          x: 0.74 + Math.sin(time * 0.4) * 0.05,
          y: 0.34 + Math.cos(time * 0.5) * 0.05,
          startX: 0,
          startY: 0,
          targetX: 0,
          targetY: 0,
          color: CLUSTER_PALETTE[1].main,
          pastel: CLUSTER_PALETTE[1].pastel,
          trail: [],
          assignedCount: 0,
          stabilized: false,
          checkAnim: 0
        },
        {
          id: 2,
          x: 0.46 + Math.cos(time * 0.38 + 1.5) * 0.06,
          y: 0.74 + Math.sin(time * 0.48 + 1.1) * 0.04,
          startX: 0,
          startY: 0,
          targetX: 0,
          targetY: 0,
          color: CLUSTER_PALETTE[2].main,
          pastel: CLUSTER_PALETTE[2].pastel,
          trail: [],
          assignedCount: 0,
          stabilized: false,
          checkAnim: 0
        },
        {
          id: 3,
          x: 0.8 + Math.sin(time * 0.36 + 2.4) * 0.04,
          y: 0.76 + Math.cos(time * 0.44 + 2) * 0.04,
          startX: 0,
          startY: 0,
          targetX: 0,
          targetY: 0,
          color: CLUSTER_PALETTE[3].main,
          pastel: CLUSTER_PALETTE[3].pastel,
          trail: [],
          assignedCount: 0,
          stabilized: false,
          checkAnim: 0
        }
      ];
      ctx.fillStyle = "#FCFBF7";
      ctx.fillRect(0, 0, this.width, this.height);
      this.drawVoronoiCells(demoCentroids);
      this.drawRadarGrid(time);
      for (const d of this.demoDots) {
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < demoCentroids.length; i++) {
          const dx = d.x - demoCentroids[i].x;
          const dy = d.y - demoCentroids[i].y;
          const dd = dx * dx + dy * dy;
          if (dd < bestD) {
            bestD = dd;
            best = i;
          }
        }
        const p = this.toPx(d.x, d.y);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = CLUSTER_PALETTE[best].main;
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      this.drawCentroids(demoCentroids, time);
      this.plotRect = prevPlot;
    }
    drawVoronoiCells(centroids) {
      const ctx = this.ctx;
      for (let i = 0; i < centroids.length; i++) {
        const poly = computeVoronoiPolygon(centroids, i);
        if (poly.length < 3) continue;
        ctx.beginPath();
        for (let k = 0; k < poly.length; k++) {
          const p = this.toPx(poly[k].x, poly[k].y);
          if (k === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        ctx.fillStyle = centroids[i].pastel;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = "rgba(65, 82, 104, 0.25)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }
    drawRadarGrid(time) {
      const ctx = this.ctx;
      const r = this.plotRect;
      const cx = r.x + r.w * 0.5;
      const cy = r.y + r.h * 0.5;
      const maxR = Math.min(r.w, r.h) * 0.46;
      ctx.save();
      ctx.strokeStyle = "rgba(92, 108, 128, 0.11)";
      ctx.lineWidth = 1;
      const steps = 4;
      for (let i = 1; i < steps; i++) {
        const gx = r.x + r.w * i / steps;
        const gy = r.y + r.h * i / steps;
        ctx.beginPath();
        ctx.moveTo(gx, r.y);
        ctx.lineTo(gx, r.y + r.h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r.x, gy);
        ctx.lineTo(r.x + r.w, gy);
        ctx.stroke();
      }
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = "rgba(72, 102, 132, 0.17)";
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * i / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const sweepAngle = time * 0.35 % (Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, sweepAngle - 0.18, sweepAngle);
      ctx.closePath();
      ctx.fillStyle = "rgba(62, 146, 214, 0.045)";
      ctx.fill();
      ctx.strokeStyle = "rgba(72, 102, 132, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy);
      ctx.lineTo(cx + 7, cy);
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx, cy + 7);
      ctx.stroke();
      ctx.restore();
    }
    drawDensityConnections(points) {
      const ctx = this.ctx;
      const epsSq = 0.098 * 0.098;
      ctx.save();
      ctx.lineWidth = 2;
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        if (a.cluster < 0) continue;
        const pa = this.toPx(a.x, a.y);
        const col = CLUSTER_PALETTE[a.cluster % CLUSTER_PALETTE.length];
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j];
          if (b.cluster !== a.cluster) continue;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (dx * dx + dy * dy <= epsSq) {
            const pb = this.toPx(b.x, b.y);
            ctx.strokeStyle = col.main;
            ctx.globalAlpha = 0.38;
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
    drawTethers(points, centroids, outlierInfo, time) {
      const ctx = this.ctx;
      ctx.save();
      for (const p of points) {
        if (p.cluster < 0 || p.cluster >= centroids.length) continue;
        const c = centroids[p.cluster];
        const pp = this.toPx(p.x, p.y);
        const cp = this.toPx(c.x, c.y);
        const isOutlierTether = outlierInfo && outlierInfo.pointId === p.id;
        if (isOutlierTether) {
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.lineDashOffset = -time * 28;
          ctx.strokeStyle = "#E0485A";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(pp.x, pp.y);
          ctx.lineTo(cp.x, cp.y);
          ctx.stroke();
          const mx = (pp.x + cp.x) * 0.5;
          const my = (pp.y + cp.y) * 0.5;
          ctx.fillStyle = "#E0485A";
          this.roundRectPath(mx - 48, my - 11, 96, 22, 11);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.font = 'bold 10px "VarelaRound", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("OUTLIER PULL!", mx, my + 0.5);
          ctx.restore();
        } else {
          ctx.strokeStyle = c.color;
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pp.x, pp.y);
          ctx.lineTo(cp.x, cp.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    drawCentroidTrails(centroids) {
      const ctx = this.ctx;
      ctx.save();
      for (const c of centroids) {
        if (c.trail.length < 2) continue;
        ctx.beginPath();
        for (let i = 0; i < c.trail.length; i++) {
          const p = this.toPx(c.trail[i].x, c.trail[i].y);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        const cur = this.toPx(c.x, c.y);
        ctx.lineTo(cur.x, cur.y);
        ctx.strokeStyle = c.color;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < c.trail.length; i++) {
          const p = this.toPx(c.trail[i].x, c.trail[i].y);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = c.color;
          ctx.globalAlpha = 0.35;
          ctx.fill();
        }
      }
      ctx.restore();
    }
    drawDataPoints(points, outlierInfo, time) {
      const ctx = this.ctx;
      for (const p of points) {
        const pos = this.toPx(p.x, p.y);
        const scale = this.easeOutBack(Math.min(1, p.spawnAnim));
        const baseR = p.isOutlier ? 8.5 : 7;
        const radius = Math.max(1, baseR * scale);
        const isFlaggedOutlier = p.isOutlier || outlierInfo && outlierInfo.pointId === p.id;
        if (isFlaggedOutlier) {
          const pulse = 1 + Math.sin(time * 5 + p.pulsePhase) * 0.2;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, radius * 1.75 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(224, 72, 90, 0.22)";
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        if (p.cluster >= 0) {
          ctx.fillStyle = CLUSTER_PALETTE[p.cluster % CLUSTER_PALETTE.length].main;
        } else {
          ctx.fillStyle = "#738295";
        }
        ctx.fill();
        ctx.strokeStyle = isFlaggedOutlier ? "#E0485A" : "#FFFFFF";
        ctx.lineWidth = isFlaggedOutlier ? 2.5 : 2;
        ctx.stroke();
      }
    }
    drawCentroids(centroids, time) {
      const ctx = this.ctx;
      for (const c of centroids) {
        const p = this.toPx(c.x, c.y);
        const pulse = 1 + Math.sin(time * 3.5 + c.id) * 0.06;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.shadowColor = "rgba(35, 48, 66, 0.18)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = c.color;
        ctx.stroke();
        this.drawStar(ctx, 0, 0, 5, 10, 4.8);
        ctx.fillStyle = c.color;
        ctx.fill();
        ctx.font = 'bold 10px "SpaceMono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#2B3A4E";
        ctx.fillText(`C${c.id + 1}`, 0, 26);
        if (c.stabilized && c.checkAnim > 0.01) {
          const s = this.easeOutBack(Math.min(1, c.checkAnim));
          ctx.save();
          ctx.translate(14, -14);
          ctx.scale(s, s);
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fillStyle = "#25A86E";
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-4.2, 0.4);
          ctx.lineTo(-1.2, 3.6);
          ctx.lineTo(4.6, -3.2);
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2.2;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }
    drawSparkles(sparkles) {
      const ctx = this.ctx;
      for (const s of sparkles) {
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        const p = this.toPx(s.x, s.y);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(s.rotation);
        ctx.globalAlpha = alpha;
        this.drawStar(ctx, 0, 0, 4, s.size, s.size * 0.36);
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.restore();
      }
    }
    drawAxisLabels(scenario) {
      const ctx = this.ctx;
      const r = this.plotRect;
      const compact = this.width < 460;
      ctx.save();
      ctx.fillStyle = "#4B5B70";
      ctx.font = compact ? 'bold 11px "VarelaRound", sans-serif' : 'bold 13px "VarelaRound", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(scenario.xAxisLabel, r.x + r.w * 0.5, r.y + r.h + (compact ? 22 : 28));
      ctx.font = '11px "SpaceMono", monospace';
      ctx.fillStyle = "#738295";
      ctx.textAlign = "left";
      ctx.fillText(scenario.xRange[0], r.x + 4, r.y + r.h + (compact ? 12 : 16));
      ctx.textAlign = "right";
      ctx.fillText(scenario.xRange[1], r.x + r.w - 4, r.y + r.h + (compact ? 12 : 16));
      ctx.save();
      ctx.translate(compact ? 14 : 18, r.y + r.h * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.font = compact ? 'bold 11px "VarelaRound", sans-serif' : 'bold 13px "VarelaRound", sans-serif';
      ctx.fillStyle = "#4B5B70";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(scenario.yAxisLabel, 0, 0);
      ctx.restore();
      ctx.restore();
    }
    drawStar(ctx, cx, cy, spikes, outerR, innerR) {
      let rot = Math.PI / 2 * 3;
      const step = Math.PI / spikes;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerR);
      for (let i = 0; i < spikes; i++) {
        ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
        rot += step;
        ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
        rot += step;
      }
      ctx.closePath();
    }
    roundRectPath(x, y, w, h, radius) {
      const ctx = this.ctx;
      const r = Math.min(radius, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    easeOutBack(t) {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
  };

  // src/ui.ts
  var LabUI = class {
    cb;
    // DOM references
    appEl = document.getElementById("app");
    titleOverlay = document.getElementById("title-overlay");
    startBtn = document.getElementById("btn-start-game");
    tabsEl = document.getElementById("scenario-tabs");
    btnGlossary = document.getElementById("btn-glossary");
    btnCert = document.getElementById("btn-cert");
    btnMute = document.getElementById("btn-mute");
    missionTitle = document.getElementById("mission-title");
    missionGoal = document.getElementById("mission-goal");
    missionStatus = document.getElementById("mission-status");
    kDisplay = document.getElementById("k-display");
    optimalHint = document.getElementById("optimal-hint");
    modePill = document.getElementById("mode-pill");
    voronoiLabel = document.getElementById("voronoi-label");
    btnKMinus = document.getElementById("btn-k-minus");
    btnKPlus = document.getElementById("btn-k-plus");
    btnElbow = document.getElementById("btn-elbow");
    btnInit = document.getElementById("btn-init");
    btnStep = document.getElementById("btn-step");
    btnAuto = document.getElementById("btn-auto");
    btnDensity = document.getElementById("btn-density");
    btnReset = document.getElementById("btn-reset");
    btnToolDot = document.getElementById("btn-tool-dot");
    btnToolOutlier = document.getElementById("btn-tool-outlier");
    btnToggleVoronoi = document.getElementById("btn-toggle-voronoi");
    statDots = document.getElementById("stat-dots");
    statIter = document.getElementById("stat-iter");
    statInertia = document.getElementById("stat-inertia");
    statScore = document.getElementById("stat-score");
    // Modals
    wizardModal = document.getElementById("wizard-modal");
    wizardBadge = document.getElementById("wizard-badge");
    wizardTitle = document.getElementById("wizard-title");
    wizardSummary = document.getElementById("wizard-summary");
    wizardDetails = document.getElementById("wizard-details");
    wizardRealworld = document.getElementById("wizard-realworld");
    btnWizardOk = document.getElementById("btn-wizard-ok");
    elbowModal = document.getElementById("elbow-modal");
    elbowCanvas = document.getElementById("elbow-chart-canvas");
    elbowKRow = document.getElementById("elbow-k-row");
    btnElbowClose = document.getElementById("btn-elbow-close");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryGrid = document.getElementById("glossary-grid");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    certModal = document.getElementById("cert-modal");
    certStatusText = document.getElementById("cert-status-text");
    certSkills = document.getElementById("cert-skills");
    certMeta = document.getElementById("cert-meta");
    btnCertPrint = document.getElementById("btn-cert-print");
    btnCertClose = document.getElementById("btn-cert-close");
    toastEl = document.getElementById("toast");
    toastTimer = 0;
    elbowEntries = [];
    elbowOptimalK = 2;
    constructor(callbacks) {
      this.cb = callbacks;
      this.buildScenarioTabs();
      this.buildGlossary();
      this.bindEvents();
    }
    buildScenarioTabs() {
      this.tabsEl.innerHTML = "";
      for (const s of SCENARIOS) {
        const btn = document.createElement("button");
        btn.className = "tab-btn";
        btn.dataset.scenario = s.id;
        btn.textContent = s.shortName;
        btn.addEventListener("click", () => this.cb.onSelectScenario(s.id));
        this.tabsEl.appendChild(btn);
      }
    }
    buildGlossary() {
      this.glossaryGrid.innerHTML = "";
      for (const card of Object.values(CONCEPTS)) {
        const btn = document.createElement("button");
        btn.className = "glossary-card";
        btn.innerHTML = `<strong>${card.title}</strong><span>${card.badge}</span>`;
        btn.addEventListener("click", () => {
          this.glossaryModal.classList.add("hidden");
          this.showConcept(card.id);
        });
        this.glossaryGrid.appendChild(btn);
      }
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => this.cb.onStartGame());
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) this.cb.onStartGame();
      });
      this.btnKMinus.addEventListener("click", () => this.cb.onChangeK(-1));
      this.btnKPlus.addEventListener("click", () => this.cb.onChangeK(1));
      this.btnElbow.addEventListener("click", () => this.cb.onOpenElbow());
      this.btnInit.addEventListener("click", () => this.cb.onInitCentroids());
      this.btnStep.addEventListener("click", () => this.cb.onStep());
      this.btnAuto.addEventListener("click", () => this.cb.onToggleAuto());
      this.btnDensity.addEventListener("click", () => this.cb.onRunDensity());
      this.btnReset.addEventListener("click", () => this.cb.onReset());
      this.btnToolDot.addEventListener("click", () => this.cb.onSetTool("dot"));
      this.btnToolOutlier.addEventListener("click", () => this.cb.onSetTool("outlier"));
      this.btnToggleVoronoi.addEventListener("click", () => this.cb.onToggleVoronoi());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.btnGlossary.addEventListener("click", () => {
        this.glossaryModal.classList.remove("hidden");
        this.updateModalState();
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.glossaryModal.classList.add("hidden");
        this.updateModalState();
      });
      this.btnCert.addEventListener("click", () => this.cb.onOpenCertificate());
      this.btnCertClose.addEventListener("click", () => {
        this.certModal.classList.add("hidden");
        this.updateModalState();
      });
      this.btnCertPrint.addEventListener("click", () => {
        window.print();
      });
      this.btnWizardOk.addEventListener("click", () => {
        this.wizardModal.classList.add("hidden");
        this.updateModalState();
        this.cb.onDismissConcept();
      });
      this.btnElbowClose.addEventListener("click", () => {
        this.elbowModal.classList.add("hidden");
        this.updateModalState();
      });
    }
    updateModalState() {
      const anyOpen = !this.wizardModal.classList.contains("hidden") || !this.elbowModal.classList.contains("hidden") || !this.glossaryModal.classList.contains("hidden") || !this.certModal.classList.contains("hidden");
      this.appEl.classList.toggle("modal-open", anyOpen);
    }
    hideTitle() {
      this.titleOverlay.classList.add("hidden");
      this.appEl.classList.remove("title-mode");
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.appEl.classList.add("title-mode");
    }
    dismissAllModals() {
      this.wizardModal.classList.add("hidden");
      this.elbowModal.classList.add("hidden");
      this.glossaryModal.classList.add("hidden");
      this.certModal.classList.add("hidden");
      this.updateModalState();
    }
    showConcept(id) {
      const card = CONCEPTS[id];
      this.wizardBadge.textContent = card.badge;
      this.wizardTitle.textContent = card.title;
      this.wizardSummary.textContent = card.summary;
      this.wizardDetails.textContent = card.details;
      this.wizardRealworld.textContent = card.realWorld;
      this.wizardModal.classList.remove("hidden");
      this.updateModalState();
    }
    openElbowChart(points, currentK, scenarioOptimalK) {
      this.elbowEntries = computeElbowCurve(points, 6);
      this.elbowOptimalK = scenarioOptimalK > 0 ? scenarioOptimalK : estimateElbowK(this.elbowEntries);
      this.renderElbowChart(currentK);
      this.renderElbowChips(currentK);
      this.elbowModal.classList.remove("hidden");
      this.updateModalState();
    }
    renderElbowChips(selectedK) {
      this.elbowKRow.innerHTML = "";
      for (const entry of this.elbowEntries) {
        const chip = document.createElement("button");
        chip.className = "elbow-k-chip";
        if (entry.k === this.elbowOptimalK) chip.classList.add("optimal");
        if (entry.k === selectedK) chip.classList.add("selected");
        chip.textContent = entry.k === this.elbowOptimalK ? `K=${entry.k} \u2605` : `K=${entry.k}`;
        chip.addEventListener("click", () => {
          this.cb.onSetKDirect(entry.k);
          this.renderElbowChart(entry.k);
          this.renderElbowChips(entry.k);
        });
        this.elbowKRow.appendChild(chip);
      }
    }
    renderElbowChart(selectedK) {
      const canvas = this.elbowCanvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const padL = 50;
      const padR = 24;
      const padT = 26;
      const padB = 42;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      ctx.strokeStyle = "#C9C1B0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, h - padB);
      ctx.lineTo(w - padR, h - padB);
      ctx.stroke();
      ctx.fillStyle = "#5B6B80";
      ctx.font = 'bold 11px "VarelaRound", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("Number of Clusters (K)", padL + plotW * 0.5, h - 8);
      ctx.save();
      ctx.translate(15, padT + plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText("Inertia (WCSS)", 0, 0);
      ctx.restore();
      if (this.elbowEntries.length === 0) return;
      const maxInertia = Math.max(1, ...this.elbowEntries.map((e) => e.inertia));
      const maxK = Math.max(2, this.elbowEntries[this.elbowEntries.length - 1].k);
      const getPt = (e) => ({
        x: padL + (e.k - 1) / (maxK - 1) * plotW,
        y: padT + (1 - e.inertia / (maxInertia * 1.1)) * plotH
      });
      ctx.strokeStyle = "rgba(91, 107, 128, 0.14)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const gy = padT + plotH * i / 4;
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(w - padR, gy);
        ctx.stroke();
      }
      ctx.beginPath();
      this.elbowEntries.forEach((e, idx) => {
        const p = getPt(e);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = "#3E92D6";
      ctx.lineWidth = 3;
      ctx.stroke();
      for (const e of this.elbowEntries) {
        const p = getPt(e);
        const isOptimal = e.k === this.elbowOptimalK;
        const isSelected = e.k === selectedK;
        if (isOptimal) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(47, 168, 128, 0.22)";
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, isSelected ? 7.5 : 6, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? "#3E92D6" : isOptimal ? "#2FA880" : "#FFFFFF";
        ctx.fill();
        ctx.strokeStyle = isSelected ? "#253347" : isOptimal ? "#1C7859" : "#3E92D6";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#253347";
        ctx.font = 'bold 11px "SpaceMono", monospace';
        ctx.textAlign = "center";
        ctx.fillText(`K=${e.k}`, p.x, h - padB + 15);
        if (isOptimal) {
          ctx.fillStyle = "#1E8562";
          ctx.font = 'bold 11px "VarelaRound", sans-serif';
          ctx.fillText("Elbow \u2605", p.x, p.y - 16);
        }
      }
    }
    openCertificate(completedScenarios, score, unlocked) {
      const totalCore = CORE_SCENARIO_IDS.length;
      const doneCore = CORE_SCENARIO_IDS.filter(
        (id) => completedScenarios.includes(id)
      ).length;
      if (unlocked) {
        this.certStatusText.textContent = "Official Recognition: You mastered Unsupervised Clustering, the Elbow Method, Outlier Detection, and Density Clustering!";
        this.btnCertPrint.disabled = false;
      } else {
        this.certStatusText.textContent = `Complete all ${totalCore} core challenges (${doneCore}/${totalCore} done) to unlock your printable certificate!`;
        this.btnCertPrint.disabled = true;
      }
      const skills = [
        { id: "tutorial", label: "K-Means Basics" },
        { id: "customers", label: "Customer Segmentation" },
        { id: "galaxies", label: "Elbow Method (Optimal K)" },
        { id: "music", label: "Audio Feature Clustering" },
        { id: "rings", label: "Density vs. K-Means" }
      ];
      this.certSkills.innerHTML = "";
      for (const sk of skills) {
        const pill = document.createElement("span");
        pill.className = "cert-skill-pill";
        const isDone = completedScenarios.includes(sk.id);
        pill.textContent = isDone ? `\u2713 ${sk.label}` : `\u25CB ${sk.label}`;
        if (!isDone) {
          pill.style.background = "#F3EFE6";
          pill.style.borderColor = "#DFD8C8";
          pill.style.color = "#7A8696";
        }
        this.certSkills.appendChild(pill);
      }
      const today = (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
      this.certMeta.textContent = `Lab Score: ${score} pts  \u2022  Issued: ${today}`;
      this.certModal.classList.remove("hidden");
      this.updateModalState();
    }
    showToast(message) {
      this.toastEl.textContent = message;
      this.toastEl.classList.add("visible");
      window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.remove("visible");
      }, 3e3);
    }
    syncState(params) {
      const { scenario, completedScenarios } = params;
      const buttons = this.tabsEl.querySelectorAll(".tab-btn");
      buttons.forEach((btn) => {
        const sid = btn.dataset.scenario;
        btn.classList.toggle("active", sid === scenario.id);
        btn.classList.toggle("completed", completedScenarios.includes(sid));
      });
      const doneCore = CORE_SCENARIO_IDS.filter(
        (id) => completedScenarios.includes(id)
      ).length;
      this.btnCert.textContent = params.certificateUnlocked ? "Certificate \u2605" : `Award ${doneCore}/${CORE_SCENARIO_IDS.length}`;
      this.btnCert.classList.toggle("cert-ready", params.certificateUnlocked);
      this.btnMute.textContent = params.muted ? "SFX Off" : "SFX On";
      this.missionTitle.textContent = scenario.title;
      if (scenario.id === "tutorial" && !completedScenarios.includes("tutorial")) {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const tapVerb = coarse ? "Tap" : "Click";
        if (params.tutorialStep === 0) {
          this.missionGoal.textContent = `Step 1/4: ${tapVerb} the radar grid to drop 3 unlabelled dots (${params.tutorialDotsDropped}/3).`;
        } else if (params.tutorialStep === 1) {
          this.missionGoal.textContent = `Step 2/4: Press "Place Centroids" to drop K=2 star markers.`;
        } else if (params.tutorialStep === 2) {
          this.missionGoal.textContent = `Step 3/4: Press "Next Step" (or Auto-Run) to watch centroids glide!`;
        } else {
          this.missionGoal.textContent = `Step 4/4: Keep stepping until centroids stabilize with green checkmarks!`;
        }
      } else if (scenario.id === "rings") {
        if (params.mode === "dbscan") {
          this.missionGoal.textContent = "Density Mode (DBSCAN) cleanly traced both concentric rings!";
        } else if (params.ringsTriedKMeans) {
          this.missionGoal.textContent = 'See how straight Voronoi lines sliced the rings? Click "Switch to Density Mode"!';
        } else {
          this.missionGoal.textContent = scenario.goalText;
        }
      } else {
        this.missionGoal.textContent = scenario.goalText;
      }
      let statusText = "Unlabelled";
      let isDone = false;
      if (params.mode === "dbscan") {
        statusText = "Density Found \u2713";
        isDone = true;
      } else if (params.phase === "converged") {
        statusText = "Stabilized \u2713";
        isDone = true;
      } else if (params.phase === "gliding") {
        statusText = "Gliding...";
      } else if (params.phase === "assigned") {
        statusText = "Ready to Step";
      }
      this.missionStatus.textContent = statusText;
      this.missionStatus.classList.toggle("done", isDone);
      this.kDisplay.textContent = `K = ${params.k}`;
      this.btnKMinus.disabled = params.k <= 1;
      this.btnKPlus.disabled = params.k >= 6;
      this.modePill.textContent = params.mode === "dbscan" ? "DBSCAN" : "K-Means";
      this.voronoiLabel.textContent = params.showVoronoi ? "Voronoi On" : "Voronoi Off";
      if (scenario.optimalK > 0 && completedScenarios.includes(scenario.id)) {
        this.optimalHint.textContent = `Optimal K = ${scenario.optimalK}`;
      } else {
        this.optimalHint.textContent = "";
      }
      this.btnStep.disabled = params.mode === "dbscan" || params.phase === "uninitialized" || params.phase === "converged";
      this.btnAuto.textContent = params.autoRunning ? "Pause Auto" : "Auto-Run";
      this.btnAuto.disabled = params.mode === "dbscan" || params.dotCount === 0 || params.phase === "converged";
      const showDensity = scenario.id === "rings" || scenario.id === "sandbox";
      this.btnDensity.style.display = showDensity ? "inline-flex" : "none";
      this.btnDensity.textContent = params.mode === "dbscan" ? "Back to K-Means" : "Switch to Density Mode";
      this.btnToolDot.disabled = !scenario.allowDropDots;
      this.btnToolOutlier.disabled = !scenario.allowDropDots;
      this.btnToolDot.classList.toggle(
        "active",
        scenario.allowDropDots && params.dropMode === "dot"
      );
      this.btnToolOutlier.classList.toggle(
        "outlier-active",
        scenario.allowDropDots && params.dropMode === "outlier"
      );
      this.statDots.textContent = String(params.dotCount);
      this.statIter.textContent = String(params.iteration);
      this.statInertia.textContent = params.mode === "kmeans" && params.phase !== "uninitialized" ? params.inertia.toFixed(1) : "--";
      this.statScore.textContent = String(params.score);
    }
  };

  // src/main.ts
  var SAVE_KEY = "cluster_quest_progress_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedScenarios: [],
    seenConcepts: [],
    score: 0,
    certificateUnlocked: false,
    totalDotsDropped: 0
  };
  var ClusterQuestApp = class {
    renderer;
    audio;
    ui;
    canvas;
    canvasWrap;
    // Game state
    screen = "title";
    scenario = getScenario("tutorial");
    mode = "kmeans";
    phase = "uninitialized";
    k = 2;
    iteration = 0;
    points = [];
    centroids = [];
    sparkles = [];
    outlierInfo = null;
    inertia = 0;
    // Animation & timing
    time = 0;
    glideProgress = 1;
    glideDuration = 0.45;
    autoRunning = false;
    autoTimer = 0;
    paused = false;
    rafId = 0;
    lastTimestamp = 0;
    // Interactive controls & tutorial
    dropMode = "dot";
    showVoronoi = true;
    hoverPos = null;
    nextPointId = 1e3;
    centroidSeed = 17;
    tutorialDotsDropped = 0;
    tutorialStep = 0;
    ringsTriedKMeans = false;
    activeConcept = null;
    outlierPopupShownThisRun = false;
    // Persistent progress
    progress = { ...DEFAULT_SAVE };
    constructor() {
      this.canvas = document.getElementById("radar-canvas");
      this.canvasWrap = document.getElementById("canvas-wrap");
      this.renderer = new RadarRenderer(this.canvas);
      this.audio = new LabAudio();
      this.ui = new LabUI({
        onStartGame: () => this.startGame(),
        onSelectScenario: (id) => this.selectScenario(id),
        onChangeK: (delta) => this.setK(this.k + delta),
        onSetKDirect: (k) => this.setK(k),
        onInitCentroids: () => this.initCentroids(),
        onStep: () => this.stepKMeans(),
        onToggleAuto: () => this.toggleAutoRun(),
        onRunDensity: () => this.toggleDensityMode(),
        onReset: () => this.resetScenario(),
        onSetTool: (tool) => {
          this.audio.playClick();
          this.dropMode = tool;
          this.syncUI();
        },
        onToggleVoronoi: () => {
          this.audio.playClick();
          this.showVoronoi = !this.showVoronoi;
          this.syncUI();
        },
        onToggleMute: () => {
          this.audio.toggleMute();
          this.syncUI();
        },
        onOpenElbow: () => this.openElbowModal(),
        onOpenCertificate: () => this.openCertificate(),
        onDismissConcept: () => {
          this.activeConcept = null;
          this.audio.playClick();
        }
      });
      this.bindCanvasInput();
      this.bindKeyboard();
      this.bindResize();
      this.registerWindowHandle();
      this.loadScenarioData("tutorial", false);
      this.handleResize();
      this.syncUI();
      void this.hydrateProgress();
      this.startLoop();
    }
    async hydrateProgress() {
      try {
        const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.progress = {
            ...DEFAULT_SAVE,
            ...loaded,
            completedScenarios: Array.isArray(loaded.completedScenarios) ? loaded.completedScenarios : [],
            seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
            score: Number.isFinite(loaded.score) ? loaded.score : 0,
            totalDotsDropped: Number.isFinite(loaded.totalDotsDropped) ? loaded.totalDotsDropped : 0,
            certificateUnlocked: Boolean(loaded.certificateUnlocked)
          };
        }
      } catch {
        this.progress = { ...DEFAULT_SAVE };
      }
      registerAutoSave(() => ({ [SAVE_KEY]: this.progress }), {
        intervalMs: 12e3
      });
      this.syncUI();
    }
    persistProgress() {
      void saveState(SAVE_KEY, this.progress);
    }
    bindResize() {
      const onResize = () => this.handleResize();
      window.addEventListener("resize", onResize);
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => this.handleResize());
        ro.observe(this.canvasWrap);
      }
    }
    handleResize() {
      if (this.screen === "title") {
        this.renderer.resize(window.innerWidth, window.innerHeight);
      } else {
        const rect = this.canvasWrap.getBoundingClientRect();
        this.renderer.resize(
          Math.max(200, rect.width || window.innerWidth),
          Math.max(200, rect.height || window.innerHeight - 120)
        );
      }
    }
    bindCanvasInput() {
      const getLocalPos = (ev) => {
        const rect = this.canvas.getBoundingClientRect();
        return this.renderer.fromPx(ev.clientX - rect.left, ev.clientY - rect.top);
      };
      this.canvas.addEventListener("pointermove", (ev) => {
        if (this.screen !== "playing") return;
        this.hoverPos = getLocalPos(ev);
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.hoverPos = null;
      });
      this.canvas.addEventListener("pointerdown", (ev) => {
        if (this.screen !== "playing") return;
        void this.audio.initAndUnlock();
        const pos = getLocalPos(ev);
        if (!pos) return;
        if (!this.scenario.allowDropDots) {
          this.ui.showToast("This challenge uses fixed ring data\u2014try K-Means then Density Mode!");
          return;
        }
        this.dropDotAt(pos.x, pos.y, this.dropMode === "outlier");
      });
    }
    bindKeyboard() {
      window.addEventListener("keydown", (ev) => {
        if (this.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
          ev.preventDefault();
          this.startGame();
          return;
        }
        if (this.screen !== "playing") return;
        if (ev.key === " ") {
          ev.preventDefault();
          if (this.phase === "uninitialized") this.initCentroids();
          else this.stepKMeans();
        } else if (ev.key === "r" || ev.key === "R") {
          this.resetScenario();
        } else if (ev.key === "a" || ev.key === "A") {
          this.toggleAutoRun();
        } else if (ev.key >= "1" && ev.key <= "6") {
          this.setK(Number(ev.key));
        } else if (ev.key === "Escape") {
          this.dismissModal();
        }
      });
    }
    startGame() {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.screen = "playing";
      this.ui.hideTitle();
      this.handleResize();
      this.loadScenarioData("tutorial", false);
      this.syncUI();
    }
    selectScenario(id) {
      void this.audio.initAndUnlock();
      this.audio.playClick();
      this.loadScenarioData(id, true);
      this.syncUI();
    }
    loadScenarioData(id, triggerConcept) {
      this.scenario = getScenario(id);
      this.mode = "kmeans";
      this.phase = "uninitialized";
      this.k = this.scenario.defaultK;
      this.iteration = 0;
      this.autoRunning = false;
      this.autoTimer = 0;
      this.centroids = [];
      this.sparkles = [];
      this.outlierInfo = null;
      this.inertia = 0;
      this.dropMode = "dot";
      this.tutorialDotsDropped = 0;
      this.tutorialStep = 0;
      this.ringsTriedKMeans = false;
      this.outlierPopupShownThisRun = false;
      this.points = this.scenario.generatePoints();
      this.nextPointId = this.points.length + 100;
      if (triggerConcept && this.scenario.introConcept) {
        this.triggerConceptIfUnseen(this.scenario.introConcept);
      }
    }
    resetScenario() {
      this.audio.playClick();
      this.loadScenarioData(this.scenario.id, false);
      this.syncUI();
    }
    setK(newK) {
      const clamped = Math.max(1, Math.min(6, Math.round(newK)));
      if (clamped === this.k) return;
      this.audio.playClick();
      this.k = clamped;
      this.mode = "kmeans";
      this.autoRunning = false;
      this.centroids = [];
      this.phase = "uninitialized";
      this.iteration = 0;
      this.outlierInfo = null;
      for (const p of this.points) p.cluster = -1;
      this.syncUI();
    }
    dropDotAt(nx, ny, asOutlier = false) {
      if (this.points.length >= 160) {
        this.ui.showToast("Radar is full (160 dots max). Reset to clear!");
        return;
      }
      const pt = {
        id: this.nextPointId++,
        x: Math.min(0.96, Math.max(0.04, nx)),
        y: Math.min(0.96, Math.max(0.04, ny)),
        cluster: -1,
        isOutlier: asOutlier,
        isUserDropped: true,
        spawnAnim: 0,
        pulsePhase: Math.random() * Math.PI * 2
      };
      this.points.push(pt);
      this.progress.totalDotsDropped++;
      this.audio.playDotDrop(this.points.length);
      if (this.scenario.id === "tutorial" && this.tutorialStep === 0) {
        this.tutorialDotsDropped++;
        if (this.tutorialDotsDropped === 1) {
          this.triggerConceptIfUnseen("unlabelled_data");
        } else if (this.tutorialDotsDropped >= 3) {
          this.tutorialStep = 1;
          this.ui.showToast('Nice! Now click "Place Centroids" to start K-Means!');
        }
      }
      if (this.mode === "kmeans" && this.centroids.length > 0) {
        assignPointsToCentroids(this.points, this.centroids);
        this.inertia = computeInertia(this.points, this.centroids);
        if (this.phase === "converged") {
          this.phase = "assigned";
          for (const c of this.centroids) c.stabilized = false;
        }
        this.checkOutliers();
      }
      this.syncUI();
    }
    initCentroids() {
      void this.audio.initAndUnlock();
      if (this.points.length === 0) {
        this.ui.showToast("Drop a few dots onto the radar grid first!");
        return;
      }
      this.mode = "kmeans";
      this.autoRunning = false;
      this.iteration = 0;
      this.centroidSeed += 13;
      this.centroids = createInitialCentroids(this.points, this.k, this.centroidSeed);
      assignPointsToCentroids(this.points, this.centroids);
      this.inertia = computeInertia(this.points, this.centroids);
      this.phase = "assigned";
      this.glideProgress = 1;
      this.audio.playPlaceCentroids();
      if (this.scenario.id === "tutorial" && this.tutorialStep <= 1) {
        this.tutorialStep = 2;
      }
      this.triggerConceptIfUnseen("centroids");
      this.checkOutliers();
      this.syncUI();
    }
    stepKMeans() {
      void this.audio.initAndUnlock();
      if (this.mode !== "kmeans") return;
      if (this.phase === "uninitialized" || this.centroids.length === 0) {
        this.initCentroids();
        return;
      }
      if (this.phase === "converged") return;
      if (this.phase === "gliding") {
        if (this.finishGlide()) return;
      }
      assignPointsToCentroids(this.points, this.centroids);
      const maxShift = computeCentroidTargets(this.points, this.centroids);
      this.iteration++;
      if (this.scenario.id === "tutorial" && this.tutorialStep === 2) {
        this.tutorialStep = 3;
      }
      if (maxShift < 4e-3) {
        this.handleConvergence();
      } else {
        for (const c of this.centroids) {
          c.trail.push({ x: c.x, y: c.y });
          if (c.trail.length > 10) c.trail.shift();
        }
        this.phase = "gliding";
        this.glideProgress = 0;
        this.audio.playStepGlide();
        if (this.iteration === 1) {
          this.triggerConceptIfUnseen("voronoi");
        }
      }
      this.syncUI();
    }
    finishGlide() {
      for (const c of this.centroids) {
        c.x = c.targetX;
        c.y = c.targetY;
      }
      const changed = assignPointsToCentroids(this.points, this.centroids);
      this.inertia = computeInertia(this.points, this.centroids);
      this.checkOutliers();
      if (changed === 0 && this.iteration >= 2) {
        const nextShift = computeCentroidTargets(this.points, this.centroids);
        if (nextShift < 4e-3) {
          this.handleConvergence();
          return true;
        }
      }
      this.phase = "assigned";
      this.syncUI();
      return false;
    }
    handleConvergence() {
      this.phase = "converged";
      this.autoRunning = false;
      this.inertia = computeInertia(this.points, this.centroids);
      for (const c of this.centroids) {
        c.stabilized = true;
        c.checkAnim = 0.02;
        this.spawnSparkles(c.x, c.y, c.color, 14);
      }
      this.audio.playStabilized();
      this.checkOutliers();
      if (this.scenario.id === "rings") {
        this.ringsTriedKMeans = true;
        this.ui.showToast("K-Means sliced the rings! Now try Density Mode (DBSCAN).");
        this.triggerConceptIfUnseen("density_vs_kmeans");
      } else if (this.scenario.optimalK > 0) {
        if (this.k === this.scenario.optimalK) {
          this.markScenarioComplete(this.scenario.id);
        } else {
          this.ui.showToast(
            `Stabilized with K=${this.k}! Try the Elbow Method to find the optimal K.`
          );
        }
      } else {
        this.ui.showToast("Clusters stabilized with green checkmarks!");
      }
      this.syncUI();
    }
    toggleAutoRun() {
      void this.audio.initAndUnlock();
      if (this.mode !== "kmeans") return;
      if (this.phase === "uninitialized") {
        this.initCentroids();
      }
      if (this.phase === "converged") return;
      this.autoRunning = !this.autoRunning;
      this.autoTimer = 0.1;
      this.audio.playClick();
      this.syncUI();
    }
    toggleDensityMode() {
      void this.audio.initAndUnlock();
      if (this.mode === "dbscan") {
        this.mode = "kmeans";
        this.phase = "uninitialized";
        this.centroids = [];
        for (const p of this.points) p.cluster = -1;
        this.audio.playClick();
        this.syncUI();
        return;
      }
      this.runDensityMode();
    }
    runDensityMode() {
      this.mode = "dbscan";
      this.autoRunning = false;
      this.centroids = [];
      this.outlierInfo = null;
      this.phase = "converged";
      const found = runDBSCAN(this.points, 0.098, 3);
      this.audio.playDensitySuccess();
      for (let c = 0; c < Math.min(found, 4); c++) {
        const members = this.points.filter((p) => p.cluster === c);
        if (members.length > 0) {
          const sample = members[Math.floor(members.length / 2)];
          const col = CLUSTER_PALETTE[c % CLUSTER_PALETTE.length].main;
          this.spawnSparkles(sample.x, sample.y, col, 14);
        }
      }
      if (this.scenario.id === "rings" && found >= 2) {
        this.markScenarioComplete("rings");
        this.ui.showToast("Awesome! Density Clustering cleanly separated both rings!");
      } else {
        this.ui.showToast(`Density Mode found ${found} natural neighborhood(s)!`);
      }
      this.syncUI();
    }
    markScenarioComplete(id) {
      if (!this.progress.completedScenarios.includes(id)) {
        this.progress.completedScenarios.push(id);
        this.progress.score += 100;
        this.ui.showToast(`Challenge Complete: ${this.scenario.shortName}! (+100 pts)`);
        const allDone = CORE_SCENARIO_IDS.every(
          (cid) => this.progress.completedScenarios.includes(cid)
        );
        if (allDone && !this.progress.certificateUnlocked) {
          this.progress.certificateUnlocked = true;
          this.progress.score += 250;
          this.ui.showToast("All Challenges Mastered! Certificate Unlocked!");
          window.setTimeout(() => this.openCertificate(), 900);
        }
        this.persistProgress();
      } else {
        this.ui.showToast(`Stabilized at optimal K=${this.k}!`);
      }
    }
    checkOutliers() {
      if (this.mode !== "kmeans" || this.centroids.length === 0) {
        this.outlierInfo = null;
        return;
      }
      const info = detectOutlierPull(this.points, this.centroids);
      this.outlierInfo = info;
      if (info && !this.outlierPopupShownThisRun) {
        this.outlierPopupShownThisRun = true;
        this.audio.playOutlierAlert();
        this.ui.showToast("Outlier Alert! See how that lone dot tugs the centroid?");
        this.triggerConceptIfUnseen("outliers");
      }
    }
    triggerConceptIfUnseen(id) {
      if (this.progress.seenConcepts.includes(id)) return;
      this.progress.seenConcepts.push(id);
      this.activeConcept = id;
      this.audio.playPopup();
      this.ui.showConcept(id);
      this.persistProgress();
    }
    openElbowModal() {
      void this.audio.initAndUnlock();
      this.audio.playPopup();
      this.ui.openElbowChart(this.points, this.k, this.scenario.optimalK);
    }
    openCertificate() {
      void this.audio.initAndUnlock();
      this.audio.playPopup();
      this.ui.openCertificate(
        this.progress.completedScenarios,
        this.progress.score,
        this.progress.certificateUnlocked
      );
    }
    dismissModal() {
      this.activeConcept = null;
      this.ui.dismissAllModals();
    }
    spawnSparkles(nx, ny, color, count) {
      const palette = [color, "#FFD166", "#2FA880", "#FFFFFF"];
      for (let i = 0; i < count; i++) {
        const a = i / count * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const speed = 0.08 + Math.random() * 0.14;
        this.sparkles.push({
          x: nx,
          y: ny,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          size: 5 + Math.random() * 6,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 0.65 + Math.random() * 0.45,
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 6
        });
      }
    }
    syncUI() {
      this.ui.syncState({
        scenario: this.scenario,
        completedScenarios: this.progress.completedScenarios,
        k: this.k,
        mode: this.mode,
        phase: this.phase,
        autoRunning: this.autoRunning,
        iteration: this.iteration,
        dotCount: this.points.length,
        inertia: this.inertia,
        score: this.progress.score,
        dropMode: this.dropMode,
        showVoronoi: this.showVoronoi,
        muted: this.audio.isMuted(),
        tutorialStep: this.tutorialStep,
        tutorialDotsDropped: this.tutorialDotsDropped,
        ringsTriedKMeans: this.ringsTriedKMeans,
        certificateUnlocked: this.progress.certificateUnlocked
      });
    }
    stepSimulation(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.time += clampedDt;
      for (const p of this.points) {
        if (p.spawnAnim < 1) {
          p.spawnAnim = Math.min(1, p.spawnAnim + clampedDt * 4.5);
        }
      }
      if (this.phase === "gliding") {
        this.glideProgress = Math.min(1, this.glideProgress + clampedDt / this.glideDuration);
        const t = 1 - Math.pow(1 - this.glideProgress, 3);
        for (const c of this.centroids) {
          c.x = c.startX + (c.targetX - c.startX) * t;
          c.y = c.startY + (c.targetY - c.startY) * t;
        }
        if (this.glideProgress >= 1) {
          this.finishGlide();
        }
      }
      for (const c of this.centroids) {
        if (c.stabilized && c.checkAnim < 1) {
          c.checkAnim = Math.min(1, c.checkAnim + clampedDt * 3.5);
        }
      }
      if (this.autoRunning && this.phase === "assigned") {
        this.autoTimer -= clampedDt;
        if (this.autoTimer <= 0) {
          this.autoTimer = 0.55;
          this.stepKMeans();
        }
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.life += clampedDt;
        s.x += s.vx * clampedDt;
        s.y += s.vy * clampedDt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.rotation += s.vRot * clampedDt;
        if (s.life >= s.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }
    }
    renderFrame() {
      this.renderer.render({
        screen: this.screen,
        scenario: this.scenario,
        mode: this.mode,
        phase: this.phase,
        points: this.points,
        centroids: this.centroids,
        sparkles: this.sparkles,
        outlierInfo: this.outlierInfo,
        showVoronoi: this.showVoronoi,
        time: this.time,
        hoverPos: this.hoverPos,
        dropMode: this.dropMode,
        canDropDots: this.scenario.allowDropDots
      });
    }
    startLoop() {
      const tick = (ts) => {
        this.rafId = window.requestAnimationFrame(tick);
        if (this.lastTimestamp === 0) this.lastTimestamp = ts;
        const dt = (ts - this.lastTimestamp) / 1e3;
        this.lastTimestamp = ts;
        if (!this.paused) {
          this.stepSimulation(dt);
        }
        this.renderFrame();
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
    getSnapshot() {
      const firstC = this.centroids[0];
      return {
        screen: this.screen,
        scenarioId: this.scenario.id,
        mode: this.mode,
        phase: this.phase,
        k: this.k,
        iteration: this.iteration,
        dotCount: this.points.length,
        inertia: this.inertia,
        score: this.progress.score,
        lives: 3,
        completedCount: this.progress.completedScenarios.length,
        certificateUnlocked: this.progress.certificateUnlocked,
        tutorialStep: this.tutorialStep,
        activeConcept: this.activeConcept,
        player: firstC ? { x: firstC.x, y: firstC.y } : { x: 0.5, y: 0.5 }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds * 60));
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
        startGame: () => self.startGame(),
        selectScenario: (id) => self.selectScenario(id),
        setK: (k) => self.setK(k),
        initCentroids: () => self.initCentroids(),
        stepKMeans: () => self.stepKMeans(),
        toggleAutoRun: () => self.toggleAutoRun(),
        runDensityMode: () => self.runDensityMode(),
        openElbowModal: () => self.openElbowModal(),
        openCertificate: () => self.openCertificate(),
        dismissModal: () => self.dismissModal(),
        dropDotAt: (nx, ny, asOutlier = false) => self.dropDotAt(nx, ny, asOutlier)
      };
    }
    dispose() {
      window.cancelAnimationFrame(this.rafId);
      this.audio.dispose();
    }
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new ClusterQuestApp();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmFyaW9zLnRzIiwgIi4uL3NyYy9jbHVzdGVyaW5nLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjbHVzdGVyX3F1ZXN0X211dGVkJyxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXRBbmRVbmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICAgIHRoaXMuYmdtTG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xhYi5tcDMnLFxuICAgICAgICB9KTtcbiAgICAgICAgaWYgKHJlcy5sb2FkZWQuaW5jbHVkZXMoJ2JnbScpICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA0MDAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXVkaW8gdW5sb2NrIGVycm9ycyBpbiBoZWFkbGVzcyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGF5VG9uZShcbiAgICBmcmVxOiBudW1iZXIsXG4gICAgZW5kRnJlcTogbnVtYmVyLFxuICAgIGR1cmF0aW9uOiBudW1iZXIsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUgPSAnc2luZScsXG4gICAgZ2FpblBlYWsgPSAwLjIyLFxuICAgIGRlbGF5ID0gMCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYnVzIHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZSArIGRlbGF5O1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSB0eXBlO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgICAgaWYgKGVuZEZyZXEgIT09IGZyZXEpIHtcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKE1hdGgubWF4KDQwLCBlbmRGcmVxKSwgbm93ICsgZHVyYXRpb24pO1xuICAgICAgfVxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShnYWluUGVhaywgbm93ICsgMC4wMTIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyBkdXJhdGlvbik7XG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChidXMpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyBkdXJhdGlvbiArIDAuMDIpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU2FmZSBmYWxsYmFja1xuICAgIH1cbiAgfVxuXG4gIHBsYXlEb3REcm9wKHBpdGNoSW5kZXggPSAwKTogdm9pZCB7XG4gICAgY29uc3QgcGVudGF0b25pYyA9IFs1MjMuMjUsIDU4Ny4zMywgNjU5LjI1LCA3ODMuOTksIDg4MC4wLCAxMDQ2LjVdO1xuICAgIGNvbnN0IGJhc2UgPSBwZW50YXRvbmljW01hdGguYWJzKHBpdGNoSW5kZXgpICUgcGVudGF0b25pYy5sZW5ndGhdO1xuICAgIHRoaXMucGxheVRvbmUoYmFzZSAqIDAuODUsIGJhc2UsIDAuMTIsICd0cmlhbmdsZScsIDAuMik7XG4gIH1cblxuICBwbGF5UGxhY2VDZW50cm9pZHMoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgzOTIuMCwgNTIzLjI1LCAwLjE0LCAndHJpYW5nbGUnLCAwLjIyLCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKDUyMy4yNSwgNjU5LjI1LCAwLjE2LCAnc2luZScsIDAuMTgsIDAuMDYpO1xuICB9XG5cbiAgcGxheVN0ZXBHbGlkZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDQ0MC4wLCA1ODcuMzMsIDAuMjIsICdzaW5lJywgMC4xOCwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZSg2NTkuMjUsIDc4My45OSwgMC4xOCwgJ3RyaWFuZ2xlJywgMC4xMiwgMC4wNSk7XG4gIH1cblxuICBwbGF5U3RhYmlsaXplZCgpOiB2b2lkIHtcbiAgICAvLyBDaGVlcmZ1bCBtYWpvci03dGggc3BhcmtsZSBhcnBlZ2dpb1xuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDk4Ny43NywgMTA0Ni41XTtcbiAgICBub3Rlcy5mb3JFYWNoKChuLCBpKSA9PiB7XG4gICAgICB0aGlzLnBsYXlUb25lKG4sIG4sIDAuMjYsICd0cmlhbmdsZScsIDAuMiwgaSAqIDAuMDY1KTtcbiAgICB9KTtcbiAgfVxuXG4gIHBsYXlQb3B1cCgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDQ4MCwgNjQwLCAwLjExLCAnc2luZScsIDAuMTUsIDApO1xuICB9XG5cbiAgcGxheU91dGxpZXJBbGVydCgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDMzMCwgMjkzLjY2LCAwLjE2LCAndHJpYW5nbGUnLCAwLjIyLCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKDI5My42NiwgMjYxLjYzLCAwLjIyLCAndHJpYW5nbGUnLCAwLjIsIDAuMTIpO1xuICB9XG5cbiAgcGxheURlbnNpdHlTdWNjZXNzKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNTU0LjM3LCA2NTkuMjUsIDg4MCwgMTEwOC43M107XG4gICAgbm90ZXMuZm9yRWFjaCgobiwgaSkgPT4ge1xuICAgICAgdGhpcy5wbGF5VG9uZShuLCBuLCAwLjMsICdzaW5lJywgMC4yLCBpICogMC4wNyk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg2MjAsIDUyMCwgMC4wNiwgJ3NpbmUnLCAwLjEyLCAwKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENvbmNlcHRDYXJkLCBDb25jZXB0SWQsIERhdGFQb2ludCwgU2NlbmFyaW9Db25maWcsIFNjZW5hcmlvSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBDbHVzdGVyQ29sb3Ige1xuICBtYWluOiBzdHJpbmc7XG4gIHBhc3RlbDogc3RyaW5nO1xuICBib3JkZXI6IHN0cmluZztcbiAgbmFtZTogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgQ0xVU1RFUl9QQUxFVFRFOiBDbHVzdGVyQ29sb3JbXSA9IFtcbiAgeyBtYWluOiAnI0VDNUY3NCcsIHBhc3RlbDogJ3JnYmEoMjU1LCAxODksIDIwMCwgMC40MiknLCBib3JkZXI6ICcjRUM1Rjc0JywgbmFtZTogJ0NvcmFsJyB9LFxuICB7IG1haW46ICcjM0U5MkQ2JywgcGFzdGVsOiAncmdiYSgxNzYsIDIyMCwgMjU1LCAwLjQyKScsIGJvcmRlcjogJyMzRTkyRDYnLCBuYW1lOiAnU2t5JyB9LFxuICB7IG1haW46ICcjMkZBODgwJywgcGFzdGVsOiAncmdiYSgxNzAsIDIzOCwgMjE0LCAwLjQyKScsIGJvcmRlcjogJyMyRkE4ODAnLCBuYW1lOiAnTWludCcgfSxcbiAgeyBtYWluOiAnI0UwOTEzMicsIHBhc3RlbDogJ3JnYmEoMjU1LCAyMjQsIDE3NCwgMC40MiknLCBib3JkZXI6ICcjRTA5MTMyJywgbmFtZTogJ0FtYmVyJyB9LFxuICB7IG1haW46ICcjOEE2QUQ2JywgcGFzdGVsOiAncmdiYSgyMTMsIDE5OCwgMjU1LCAwLjQyKScsIGJvcmRlcjogJyM4QTZBRDYnLCBuYW1lOiAnTGF2ZW5kZXInIH0sXG4gIHsgbWFpbjogJyNFMDcyNTAnLCBwYXN0ZWw6ICdyZ2JhKDI1NSwgMjA2LCAxODgsIDAuNDIpJywgYm9yZGVyOiAnI0UwNzI1MCcsIG5hbWU6ICdQZWFjaCcgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPENvbmNlcHRJZCwgQ29uY2VwdENhcmQ+ID0ge1xuICB1bmxhYmVsbGVkX2RhdGE6IHtcbiAgICBpZDogJ3VubGFiZWxsZWRfZGF0YScsXG4gICAgdGl0bGU6ICdXaGF0IElzIFVubGFiZWxsZWQgRGF0YT8nLFxuICAgIGJhZGdlOiAnQ29yZSBJZGVhICMxJyxcbiAgICBzdW1tYXJ5OiAnRXZlcnkgZ3JheSBkb3Qgb24gdGhpcyByYWRhciBoYXMgTk8gbmFtZSB0YWcgb3IgY2F0ZWdvcnkgeWV0IScsXG4gICAgZGV0YWlsczpcbiAgICAgICdJbiBVbnN1cGVydmlzZWQgTGVhcm5pbmcsIG5vYm9keSB0ZWxscyB0aGUgY29tcHV0ZXIgd2hhdCBncm91cHMgZXhpc3QgYWhlYWQgb2YgdGltZS4gSW5zdGVhZCwgdGhlIGFsZ29yaXRobSBsb29rcyBhdCB3aGVyZSBkb3RzIHNpdCBvbiB0aGUgY2hhcnQgYW5kIGRpc2NvdmVycyBoaWRkZW4gbmVpZ2hib3Job29kcyBhbGwgYnkgaXRzZWxmLicsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ011c2ljIGFwcHMgZ3JvdXAgc29uZ3MgYnkgdGVtcG8gYW5kIGVuZXJneSB3aXRob3V0IGh1bWFucyBzb3J0aW5nIG1pbGxpb25zIG9mIHRyYWNrcyBieSBoYW5kLicsXG4gIH0sXG4gIGNlbnRyb2lkczoge1xuICAgIGlkOiAnY2VudHJvaWRzJyxcbiAgICB0aXRsZTogJ01lZXQgdGhlIENlbnRyb2lkcyEnLFxuICAgIGJhZGdlOiAnQ29yZSBJZGVhICMyJyxcbiAgICBzdW1tYXJ5OiAnQSBjZW50cm9pZCAodGhlIHN0YXIgbWFya2VyKSBpcyB0aGUgY2VudGVyIHBvaW50IG9mIGEgY2x1c3Rlci4nLFxuICAgIGRldGFpbHM6XG4gICAgICAnSy1NZWFucyB3b3JrcyBpbiB0d28gcmVwZWF0aW5nIHN0ZXBzOiAoMSkgRXZlcnkgZG90IGpvaW5zIGl0cyBuZWFyZXN0IGNlbnRyb2lkLiAoMikgRWFjaCBjZW50cm9pZCBnbGlkZXMgdG8gdGhlIGF2ZXJhZ2UgY2VudGVyIG9mIGl0cyBkb3RzLiBXaGVuIGNlbnRyb2lkcyBzdG9wIG1vdmluZywgdGhlIGNsdXN0ZXJzIGhhdmUgc3RhYmlsaXplZCEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdEZWxpdmVyeSBjb21wYW5pZXMgcGxhY2Ugd2FyZWhvdXNlcyBhdCB0aGUgY2VudHJvaWQgb2YgY3VzdG9tZXIgbmVpZ2hib3Job29kcyB0byBzaG9ydGVuIHRyYXZlbCB0aW1lLicsXG4gIH0sXG4gIHZvcm9ub2k6IHtcbiAgICBpZDogJ3Zvcm9ub2knLFxuICAgIHRpdGxlOiAnQW5pbWF0ZWQgVm9yb25vaSBCb3VuZGFyaWVzJyxcbiAgICBiYWRnZTogJ0NvcmUgSWRlYSAjMycsXG4gICAgc3VtbWFyeTogJ1Rob3NlIHBhc3RlbCByZWdpb25zIHNob3cgZXZlcnkgc3BvdCBjbG9zZXN0IHRvIGVhY2ggY2VudHJvaWQuJyxcbiAgICBkZXRhaWxzOlxuICAgICAgJ0V2ZXJ5IGJvcmRlciBsaW5lIHNpdHMgaGFsZndheSBiZXR3ZWVuIHR3byBjZW50cm9pZHMuIEFzIGEgY2VudHJvaWQgZ2xpZGVzIHRvd2FyZCBpdHMgZG90cywgdGhlIFZvcm9ub2kgZmVuY2VzIHNoaWZ0IGluIHJlYWwgdGltZVx1MjAxNHNob3dpbmcgd2hpY2ggdGVycml0b3J5IGJlbG9uZ3MgdG8gd2hpY2ggZ3JvdXAhJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQ2l0eSBwbGFubmVycyB1c2UgVm9yb25vaSB6b25lcyB0byBhc3NpZ24gZXZlcnkgaG9tZSB0byBpdHMgY2xvc2VzdCBmaXJlIHN0YXRpb24gb3IgbGlicmFyeS4nLFxuICB9LFxuICBlbGJvd19tZXRob2Q6IHtcbiAgICBpZDogJ2VsYm93X21ldGhvZCcsXG4gICAgdGl0bGU6ICdDaG9vc2luZyBLIHdpdGggdGhlIEVsYm93IE1ldGhvZCcsXG4gICAgYmFkZ2U6ICdDb3JlIElkZWEgIzQnLFxuICAgIHN1bW1hcnk6ICdIb3cgbWFueSBncm91cHMgKEspIHNob3VsZCB3ZSBwaWNrPyBMb29rIGZvciB0aGUgYmVuZCBpbiB0aGUgY3VydmUhJyxcbiAgICBkZXRhaWxzOlxuICAgICAgJ0luZXJ0aWEgbWVhc3VyZXMgaG93IHNwcmVhZCBvdXQgZG90cyBhcmUgZnJvbSB0aGVpciBjZW50cm9pZHMuIEFkZGluZyBtb3JlIGNsdXN0ZXJzIGFsd2F5cyBsb3dlcnMgaW5lcnRpYVx1MjAxNGJ1dCBhZnRlciB0aGUgdHJ1ZSBudW1iZXIgb2YgZ3JvdXBzLCB0aGUgZHJvcCBmbGF0dGVucyBvdXQuIFRoYXQgc2hhcnAgYmVuZCBsb29rcyBsaWtlIGFuIGVsYm93IScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0RhdGEgc2NpZW50aXN0cyB1c2UgdGhlIEVsYm93IE1ldGhvZCB0byBhdm9pZCBzcGxpdHRpbmcgb25lIG5hdHVyYWwgZ3JvdXAgaW50byB0b28gbWFueSB0aW55IHBpZWNlcy4nLFxuICB9LFxuICBvdXRsaWVyczoge1xuICAgIGlkOiAnb3V0bGllcnMnLFxuICAgIHRpdGxlOiAnV2F0Y2ggT3V0IGZvciBPdXRsaWVycyEnLFxuICAgIGJhZGdlOiAnRGF0YSBEZXRlY3RpdmUgQWxlcnQnLFxuICAgIHN1bW1hcnk6ICdPbmUgZmFyLWF3YXkgZG90IGNhbiB0dWcgYSBjZW50cm9pZCBvZmYtY2VudGVyIScsXG4gICAgZGV0YWlsczpcbiAgICAgICdCZWNhdXNlIEstTWVhbnMgbW92ZXMgZWFjaCBjZW50cm9pZCB0byB0aGUgYXZlcmFnZSAobWVhbikgb2YgaXRzIGRvdHMsIGEgc2luZ2xlIGV4dHJlbWUgb3V0bGllciBhY3RzIGxpa2UgYSBoZWF2eSB3ZWlnaHQgb24gYSBzZWVzYXdcdTIwMTRwdWxsaW5nIHRoZSBzdGFyIG1hcmtlciBhd2F5IGZyb20gdGhlIHJlYWwgY3Jvd2QuJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnQSBzaW5nbGUgYmlsbGlvbmFpcmUgd2Fsa2luZyBpbnRvIGEgY29mZmVlIHNob3AgbWFrZXMgdGhlIGF2ZXJhZ2UgY3VzdG9tZXIgaW5jb21lIGxvb2sgd2F5IGhpZ2hlciB0aGFuIHRoZSB0eXBpY2FsIHZpc2l0b3IuJyxcbiAgfSxcbiAgZGVuc2l0eV92c19rbWVhbnM6IHtcbiAgICBpZDogJ2RlbnNpdHlfdnNfa21lYW5zJyxcbiAgICB0aXRsZTogJ1doZW4gUmluZ3MgQmVhdCBLLU1lYW5zIScsXG4gICAgYmFkZ2U6ICdBZHZhbmNlZCBEaXNjb3ZlcnknLFxuICAgIHN1bW1hcnk6ICdLLU1lYW5zIGRyYXdzIHN0cmFpZ2h0IGZlbmNlcywgc28gaXQgc2xpY2VzIHJpZ2h0IHRocm91Z2ggcmluZ3MhJyxcbiAgICBkZXRhaWxzOlxuICAgICAgJ0stTWVhbnMgYXNzdW1lcyBjbHVzdGVycyBhcmUgcm91bmQsIGJsb2Itc2hhcGVkIGNsb3Vkcy4gRm9yIG5lc3RlZCByaW5ncyBvciBjdXJ2ZWQgc3dpcmxzLCBzdHJhaWdodCBWb3Jvbm9pIGJvcmRlcnMgY2Fubm90IHNlcGFyYXRlIGluc2lkZSBmcm9tIG91dHNpZGUuIERlbnNpdHkgQ2x1c3RlcmluZyAoREJTQ0FOKSBjb25uZWN0cyBuZWFyYnkgbmVpZ2hib3JzIHN0ZXAtYnktc3RlcCBpbnN0ZWFkIScsXG4gICAgcmVhbFdvcmxkOlxuICAgICAgJ0FzdHJvbm9tZXJzIHVzZSBkZW5zaXR5IGNsdXN0ZXJpbmcgdG8gdHJhY2UgY3VydmVkIHNwaXJhbCBnYWxheHkgYXJtcyBhbmQgcmluZyBuZWJ1bGFlLicsXG4gIH0sXG59O1xuXG4vLyBEZXRlcm1pbmlzdGljIFBSTkcgKE11bGJlcnJ5MzIpIHNvIHNjZW5hcmlvcyBhcmUgY3Jpc3AgYW5kIHJlcGVhdGFibGVcbmZ1bmN0aW9uIGNyZWF0ZVJuZyhzZWVkOiBudW1iZXIpOiAoKSA9PiBudW1iZXIge1xuICBsZXQgcyA9IHNlZWQgPj4+IDA7XG4gIHJldHVybiAoKSA9PiB7XG4gICAgcyA9IChzICsgMHg2ZDJiNzlmNSkgfCAwO1xuICAgIGxldCB0ID0gTWF0aC5pbXVsKHMgXiAocyA+Pj4gMTUpLCAxIHwgcyk7XG4gICAgdCA9ICh0ICsgTWF0aC5pbXVsKHQgXiAodCA+Pj4gNyksIDYxIHwgdCkpIF4gdDtcbiAgICByZXR1cm4gKCh0IF4gKHQgPj4+IDE0KSkgPj4+IDApIC8gNDI5NDk2NzI5NjtcbiAgfTtcbn1cblxuZnVuY3Rpb24gZ2F1c3NpYW4ocm5nOiAoKSA9PiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCB1MSA9IE1hdGgubWF4KDFlLTYsIHJuZygpKTtcbiAgY29uc3QgdTIgPSBybmcoKTtcbiAgcmV0dXJuIE1hdGguc3FydCgtMiAqIE1hdGgubG9nKHUxKSkgKiBNYXRoLmNvcygyICogTWF0aC5QSSAqIHUyKTtcbn1cblxuZnVuY3Rpb24gbWFrZUJsb2JQb2ludHMoXG4gIHNlZWQ6IG51bWJlcixcbiAgYmxvYnM6IEFycmF5PHsgY3g6IG51bWJlcjsgY3k6IG51bWJlcjsgcng6IG51bWJlcjsgcnk6IG51bWJlcjsgY291bnQ6IG51bWJlciB9PixcbiAgc3RhcnRJZCA9IDEsXG4pOiBEYXRhUG9pbnRbXSB7XG4gIGNvbnN0IHJuZyA9IGNyZWF0ZVJuZyhzZWVkKTtcbiAgY29uc3QgcHRzOiBEYXRhUG9pbnRbXSA9IFtdO1xuICBsZXQgaWQgPSBzdGFydElkO1xuICBmb3IgKGNvbnN0IGIgb2YgYmxvYnMpIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGIuY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgeCA9IE1hdGgubWluKDAuOTMsIE1hdGgubWF4KDAuMDcsIGIuY3ggKyBnYXVzc2lhbihybmcpICogYi5yeCkpO1xuICAgICAgY29uc3QgeSA9IE1hdGgubWluKDAuOTMsIE1hdGgubWF4KDAuMDcsIGIuY3kgKyBnYXVzc2lhbihybmcpICogYi5yeSkpO1xuICAgICAgcHRzLnB1c2goe1xuICAgICAgICBpZDogaWQrKyxcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgY2x1c3RlcjogLTEsXG4gICAgICAgIHNwYXduQW5pbTogMSxcbiAgICAgICAgcHVsc2VQaGFzZTogcm5nKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuICByZXR1cm4gcHRzO1xufVxuXG5mdW5jdGlvbiBtYWtlQ29uY2VudHJpY1JpbmdzKHNlZWQ6IG51bWJlcik6IERhdGFQb2ludFtdIHtcbiAgY29uc3Qgcm5nID0gY3JlYXRlUm5nKHNlZWQpO1xuICBjb25zdCBwdHM6IERhdGFQb2ludFtdID0gW107XG4gIGxldCBpZCA9IDE7XG4gIC8vIElubmVyIHJpbmcgKHJhZGl1cyB+MC4xMylcbiAgY29uc3QgaW5uZXJDb3VudCA9IDI2O1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGlubmVyQ291bnQ7IGkrKykge1xuICAgIGNvbnN0IGFuZ2xlID0gKGkgLyBpbm5lckNvdW50KSAqIE1hdGguUEkgKiAyICsgKHJuZygpIC0gMC41KSAqIDAuMTQ7XG4gICAgY29uc3QgciA9IDAuMTI1ICsgKHJuZygpIC0gMC41KSAqIDAuMDI1O1xuICAgIHB0cy5wdXNoKHtcbiAgICAgIGlkOiBpZCsrLFxuICAgICAgeDogMC41ICsgTWF0aC5jb3MoYW5nbGUpICogcixcbiAgICAgIHk6IDAuNSArIE1hdGguc2luKGFuZ2xlKSAqIHIsXG4gICAgICBjbHVzdGVyOiAtMSxcbiAgICAgIHNwYXduQW5pbTogMSxcbiAgICAgIHB1bHNlUGhhc2U6IHJuZygpICogTWF0aC5QSSAqIDIsXG4gICAgfSk7XG4gIH1cbiAgLy8gT3V0ZXIgcmluZyAocmFkaXVzIH4wLjM0KVxuICBjb25zdCBvdXRlckNvdW50ID0gNDY7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgb3V0ZXJDb3VudDsgaSsrKSB7XG4gICAgY29uc3QgYW5nbGUgPSAoaSAvIG91dGVyQ291bnQpICogTWF0aC5QSSAqIDIgKyAocm5nKCkgLSAwLjUpICogMC4wOTtcbiAgICBjb25zdCByID0gMC4zNDUgKyAocm5nKCkgLSAwLjUpICogMC4wMztcbiAgICBwdHMucHVzaCh7XG4gICAgICBpZDogaWQrKyxcbiAgICAgIHg6IDAuNSArIE1hdGguY29zKGFuZ2xlKSAqIHIsXG4gICAgICB5OiAwLjUgKyBNYXRoLnNpbihhbmdsZSkgKiByLFxuICAgICAgY2x1c3RlcjogLTEsXG4gICAgICBzcGF3bkFuaW06IDEsXG4gICAgICBwdWxzZVBoYXNlOiBybmcoKSAqIE1hdGguUEkgKiAyLFxuICAgIH0pO1xuICB9XG4gIHJldHVybiBwdHM7XG59XG5cbmV4cG9ydCBjb25zdCBTQ0VOQVJJT1M6IFNjZW5hcmlvQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ3R1dG9yaWFsJyxcbiAgICBzaG9ydE5hbWU6ICcxLiBUdXRvcmlhbCcsXG4gICAgdGl0bGU6ICdMYWIgV2FybS1VcDogRG90IERyb3AgQmFzaWNzJyxcbiAgICBzdWJ0aXRsZTogJ0Ryb3AgdW5sYWJlbGxlZCBkb3RzIGFuZCB3YXRjaCBLLU1lYW5zIGRpc2NvdmVyIHR3byBncm91cHMuJyxcbiAgICB4QXhpc0xhYmVsOiAnRmVhdHVyZSBYIChTcGVlZCknLFxuICAgIHlBeGlzTGFiZWw6ICdGZWF0dXJlIFkgKFNpemUpJyxcbiAgICB4UmFuZ2U6IFsnTG93JywgJ0hpZ2gnXSxcbiAgICB5UmFuZ2U6IFsnU21hbGwnLCAnTGFyZ2UnXSxcbiAgICBkZWZhdWx0SzogMixcbiAgICBvcHRpbWFsSzogMixcbiAgICBnb2FsVGV4dDogJ0Ryb3AgMysgZG90cywgcGxhY2UgSz0yIGNlbnRyb2lkcywgYW5kIHN0YWJpbGl6ZSEnLFxuICAgIGFsbG93RHJvcERvdHM6IHRydWUsXG4gICAgaW50cm9Db25jZXB0OiAndW5sYWJlbGxlZF9kYXRhJyxcbiAgICBnZW5lcmF0ZVBvaW50czogKCkgPT5cbiAgICAgIG1ha2VCbG9iUG9pbnRzKDEwMSwgW1xuICAgICAgICB7IGN4OiAwLjI3LCBjeTogMC4zMiwgcng6IDAuMDY1LCByeTogMC4wNjUsIGNvdW50OiAxMCB9LFxuICAgICAgICB7IGN4OiAwLjcyLCBjeTogMC42OCwgcng6IDAuMDY1LCByeTogMC4wNjUsIGNvdW50OiAxMCB9LFxuICAgICAgXSksXG4gIH0sXG4gIHtcbiAgICBpZDogJ2N1c3RvbWVycycsXG4gICAgc2hvcnROYW1lOiAnMi4gQ3VzdG9tZXJzJyxcbiAgICB0aXRsZTogJ0Nvcm5lciBNYXJrZXQ6IEN1c3RvbWVyIEhhYml0cycsXG4gICAgc3VidGl0bGU6ICdHcm91cCBzaG9wcGVycyBieSB2aXNpdHMgYW5kIGJhc2tldCBzaXplXHUyMDE0dGhlbiB0ZXN0IGFuIG91dGxpZXIhJyxcbiAgICB4QXhpc0xhYmVsOiAnV2Vla2x5IFN0b3JlIFZpc2l0cycsXG4gICAgeUF4aXNMYWJlbDogJ0F2Zy4gQmFza2V0IFNpemUgKCQpJyxcbiAgICB4UmFuZ2U6IFsnMXgvd2snLCAnMTB4L3drJ10sXG4gICAgeVJhbmdlOiBbJyQxMCcsICckMTAwJ10sXG4gICAgZGVmYXVsdEs6IDIsXG4gICAgb3B0aW1hbEs6IDMsXG4gICAgZ29hbFRleHQ6ICdGaW5kIG9wdGltYWwgSyAodHJ5IEVsYm93IE1ldGhvZCkgYW5kIHN0YWJpbGl6ZSB0aGUgMyBzaG9wcGVyIGdyb3VwcyEnLFxuICAgIGFsbG93RHJvcERvdHM6IHRydWUsXG4gICAgaW50cm9Db25jZXB0OiAnZWxib3dfbWV0aG9kJyxcbiAgICBnZW5lcmF0ZVBvaW50czogKCkgPT5cbiAgICAgIG1ha2VCbG9iUG9pbnRzKDIwMiwgW1xuICAgICAgICB7IGN4OiAwLjIyLCBjeTogMC4yNiwgcng6IDAuMDYsIHJ5OiAwLjA2NSwgY291bnQ6IDE0IH0sXG4gICAgICAgIHsgY3g6IDAuNzQsIGN5OiAwLjMwLCByeDogMC4wNjUsIHJ5OiAwLjA2LCBjb3VudDogMTQgfSxcbiAgICAgICAgeyBjeDogMC40OCwgY3k6IDAuNzYsIHJ4OiAwLjA3LCByeTogMC4wNiwgY291bnQ6IDE1IH0sXG4gICAgICBdKSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ2FsYXhpZXMnLFxuICAgIHNob3J0TmFtZTogJzMuIEdhbGF4aWVzJyxcbiAgICB0aXRsZTogJ0RlZXAgU3BhY2U6IEdhbGF4eSBTdGFyIENsdXN0ZXJzJyxcbiAgICBzdWJ0aXRsZTogJ0NoYXJ0IHN0YXIgdGVtcGVyYXR1cmUgdnMuIGJyaWdodG5lc3MgdG8gc3BvdCA0IG5hdHVyYWwgc3RhciBmYW1pbGllcy4nLFxuICAgIHhBeGlzTGFiZWw6ICdTdXJmYWNlIFRlbXBlcmF0dXJlJyxcbiAgICB5QXhpc0xhYmVsOiAnU3RhciBCcmlnaHRuZXNzJyxcbiAgICB4UmFuZ2U6IFsnQ29vbCBSZWQnLCAnSG90IEJsdWUnXSxcbiAgICB5UmFuZ2U6IFsnRGltJywgJ1N1cGVyYnJpZ2h0J10sXG4gICAgZGVmYXVsdEs6IDIsXG4gICAgb3B0aW1hbEs6IDQsXG4gICAgZ29hbFRleHQ6ICdVc2UgdGhlIEVsYm93IE1ldGhvZCB0byBmaW5kIG9wdGltYWwgSz00LCB0aGVuIHN0YWJpbGl6ZSEnLFxuICAgIGFsbG93RHJvcERvdHM6IHRydWUsXG4gICAgZ2VuZXJhdGVQb2ludHM6ICgpID0+XG4gICAgICBtYWtlQmxvYlBvaW50cygzMDMsIFtcbiAgICAgICAgeyBjeDogMC4yMiwgY3k6IDAuMjUsIHJ4OiAwLjA1Miwgcnk6IDAuMDUyLCBjb3VudDogMTIgfSxcbiAgICAgICAgeyBjeDogMC43NiwgY3k6IDAuMjQsIHJ4OiAwLjA1NSwgcnk6IDAuMDUyLCBjb3VudDogMTIgfSxcbiAgICAgICAgeyBjeDogMC4yNiwgY3k6IDAuNzYsIHJ4OiAwLjA1Miwgcnk6IDAuMDU1LCBjb3VudDogMTIgfSxcbiAgICAgICAgeyBjeDogMC43NCwgY3k6IDAuNzcsIHJ4OiAwLjA1NSwgcnk6IDAuMDUyLCBjb3VudDogMTMgfSxcbiAgICAgIF0pLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtdXNpYycsXG4gICAgc2hvcnROYW1lOiAnNC4gTXVzaWMnLFxuICAgIHRpdGxlOiAnUGxheWxpc3QgQUk6IE11c2ljIFRyYWNrcycsXG4gICAgc3VidGl0bGU6ICdDbHVzdGVyIHVubGFiZWxsZWQgdHJhY2tzIGJ5IFRlbXBvIChCUE0pIGFuZCBFbmVyZ3kgdG8gYnVpbGQgbW9vZHMuJyxcbiAgICB4QXhpc0xhYmVsOiAnVGVtcG8gKEJQTSknLFxuICAgIHlBeGlzTGFiZWw6ICdUcmFjayBFbmVyZ3knLFxuICAgIHhSYW5nZTogWyc2MCBCUE0nLCAnMTgwIEJQTSddLFxuICAgIHlSYW5nZTogWydDaGlsbCcsICdIeXBlJ10sXG4gICAgZGVmYXVsdEs6IDIsXG4gICAgb3B0aW1hbEs6IDMsXG4gICAgZ29hbFRleHQ6ICdEaXNjb3ZlciB0aGUgMyBoaWRkZW4gcGxheWxpc3QgbW9vZHMgKEs9MykgYW5kIHN0YWJpbGl6ZSEnLFxuICAgIGFsbG93RHJvcERvdHM6IHRydWUsXG4gICAgZ2VuZXJhdGVQb2ludHM6ICgpID0+XG4gICAgICBtYWtlQmxvYlBvaW50cyg0MDQsIFtcbiAgICAgICAgeyBjeDogMC4yMywgY3k6IDAuMjgsIHJ4OiAwLjA2NSwgcnk6IDAuMDY1LCBjb3VudDogMTUgfSxcbiAgICAgICAgeyBjeDogMC41NCwgY3k6IDAuNTgsIHJ4OiAwLjA2Miwgcnk6IDAuMDYyLCBjb3VudDogMTUgfSxcbiAgICAgICAgeyBjeDogMC44MCwgY3k6IDAuODAsIHJ4OiAwLjA1NSwgcnk6IDAuMDU1LCBjb3VudDogMTUgfSxcbiAgICAgIF0pLFxuICB9LFxuICB7XG4gICAgaWQ6ICdyaW5ncycsXG4gICAgc2hvcnROYW1lOiAnNS4gUmluZ3MnLFxuICAgIHRpdGxlOiAnQ29zbWljIFJpbmdzOiBLLU1lYW5zIExpbWl0IFRlc3QnLFxuICAgIHN1YnRpdGxlOiAnVHJ5IEstTWVhbnMgb24gbmVzdGVkIHJpbmdzXHUyMDE0dGhlbiBzd2l0Y2ggdG8gRGVuc2l0eSBNb2RlIScsXG4gICAgeEF4aXNMYWJlbDogJ09yYml0YWwgWCcsXG4gICAgeUF4aXNMYWJlbDogJ09yYml0YWwgWScsXG4gICAgeFJhbmdlOiBbJy0xMCBBVScsICcrMTAgQVUnXSxcbiAgICB5UmFuZ2U6IFsnLTEwIEFVJywgJysxMCBBVSddLFxuICAgIGRlZmF1bHRLOiAyLFxuICAgIG9wdGltYWxLOiAyLFxuICAgIGdvYWxUZXh0OiAnUnVuIEstTWVhbnMgdG8gc2VlIGl0IHNsaWNlIHRoZSByaW5ncywgdGhlbiB1c2UgRGVuc2l0eSBNb2RlIChEQlNDQU4pIScsXG4gICAgcmVxdWlyZXNEZW5zaXR5OiB0cnVlLFxuICAgIGFsbG93RHJvcERvdHM6IGZhbHNlLFxuICAgIGludHJvQ29uY2VwdDogJ2RlbnNpdHlfdnNfa21lYW5zJyxcbiAgICBnZW5lcmF0ZVBvaW50czogKCkgPT4gbWFrZUNvbmNlbnRyaWNSaW5ncyg1MDUpLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYW5kYm94JyxcbiAgICBzaG9ydE5hbWU6ICdTYW5kYm94JyxcbiAgICB0aXRsZTogJ0ZyZWUtUGxheSBQYXR0ZXJuIFNhbmRib3gnLFxuICAgIHN1YnRpdGxlOiAnRHJvcCB5b3VyIG93biBkb3RzICYgb3V0bGllcnMsIHRlc3QgYW55IEssIG9yIGNvbXBhcmUgRGVuc2l0eSBNb2RlLicsXG4gICAgeEF4aXNMYWJlbDogJ0N1c3RvbSBGZWF0dXJlIFgnLFxuICAgIHlBeGlzTGFiZWw6ICdDdXN0b20gRmVhdHVyZSBZJyxcbiAgICB4UmFuZ2U6IFsnMCcsICcxMDAnXSxcbiAgICB5UmFuZ2U6IFsnMCcsICcxMDAnXSxcbiAgICBkZWZhdWx0SzogMyxcbiAgICBvcHRpbWFsSzogLTEsXG4gICAgZ29hbFRleHQ6ICdUYXAgYW55d2hlcmUgdG8gZHJvcCBkb3RzIGFuZCBleHBlcmltZW50IGZyZWVseSEnLFxuICAgIGFsbG93RHJvcERvdHM6IHRydWUsXG4gICAgZ2VuZXJhdGVQb2ludHM6ICgpID0+IFtdLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IENPUkVfU0NFTkFSSU9fSURTOiBTY2VuYXJpb0lkW10gPSBbXG4gICd0dXRvcmlhbCcsXG4gICdjdXN0b21lcnMnLFxuICAnZ2FsYXhpZXMnLFxuICAnbXVzaWMnLFxuICAncmluZ3MnLFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNjZW5hcmlvKGlkOiBTY2VuYXJpb0lkKTogU2NlbmFyaW9Db25maWcge1xuICByZXR1cm4gU0NFTkFSSU9TLmZpbmQoKHMpID0+IHMuaWQgPT09IGlkKSA/PyBTQ0VOQVJJT1NbMF07XG59XG4iLCAiaW1wb3J0IHsgQ0xVU1RFUl9QQUxFVFRFIH0gZnJvbSAnLi9zY2VuYXJpb3MnO1xuaW1wb3J0IHR5cGUgeyBDZW50cm9pZCwgRGF0YVBvaW50LCBFbGJvd0VudHJ5LCBPdXRsaWVySW5mbywgVmVjMiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgZnVuY3Rpb24gZGlzdFNxKGF4OiBudW1iZXIsIGF5OiBudW1iZXIsIGJ4OiBudW1iZXIsIGJ5OiBudW1iZXIpOiBudW1iZXIge1xuICBjb25zdCBkeCA9IGF4IC0gYng7XG4gIGNvbnN0IGR5ID0gYXkgLSBieTtcbiAgcmV0dXJuIGR4ICogZHggKyBkeSAqIGR5O1xufVxuXG4vKipcbiAqIENyZWF0ZXMgaW5pdGlhbCBjZW50cm9pZHMgd2VsbC1zcGFjZWQgd2l0aGluIHRoZSBkYXRhIGJvdW5kaW5nIGJveCAoc3ByZWFkIG91dFxuICogc2xpZ2h0bHkgb2ZmLWNlbnRlciBzbyBwbGF5ZXJzIHZpc2libHkgd2F0Y2ggdGhlbSBtaWdyYXRlIHRvIGNsdXN0ZXIgaGVhcnRzISkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsQ2VudHJvaWRzKFxuICBwb2ludHM6IERhdGFQb2ludFtdLFxuICBrOiBudW1iZXIsXG4gIHNlZWQgPSAxNyxcbik6IENlbnRyb2lkW10ge1xuICBjb25zdCBjZW50cm9pZHM6IENlbnRyb2lkW10gPSBbXTtcbiAgbGV0IHMgPSAoc2VlZCArIGsgKiA5NyArIHBvaW50cy5sZW5ndGggKiAxMykgPj4+IDA7XG4gIGNvbnN0IHJhbmQgPSAoKSA9PiB7XG4gICAgcyA9IChzICsgMHg2ZDJiNzlmNSkgfCAwO1xuICAgIGxldCB0ID0gTWF0aC5pbXVsKHMgXiAocyA+Pj4gMTUpLCAxIHwgcyk7XG4gICAgdCA9ICh0ICsgTWF0aC5pbXVsKHQgXiAodCA+Pj4gNyksIDYxIHwgdCkpIF4gdDtcbiAgICByZXR1cm4gKCh0IF4gKHQgPj4+IDE0KSkgPj4+IDApIC8gNDI5NDk2NzI5NjtcbiAgfTtcblxuICAvLyBQbGFjZSBjZW50cm9pZHMgYXJvdW5kIGEgZ2VudGxlIHJpbmcgbmVhciB0aGUgbWlkZGxlIG9mIHRoZSBkYXRhIHNvXG4gIC8vIG1pZ3JhdGlvbiB0b3dhcmQgdGhlIHRydWUgY2x1c3RlcnMgaXMgY2xlYXIgYW5kIGVkdWNhdGlvbmFsLlxuICBsZXQgbWluWCA9IDAuMjtcbiAgbGV0IG1heFggPSAwLjg7XG4gIGxldCBtaW5ZID0gMC4yO1xuICBsZXQgbWF4WSA9IDAuODtcbiAgaWYgKHBvaW50cy5sZW5ndGggPj0gMikge1xuICAgIG1pblggPSBNYXRoLm1pbiguLi5wb2ludHMubWFwKChwKSA9PiBwLngpKTtcbiAgICBtYXhYID0gTWF0aC5tYXgoLi4ucG9pbnRzLm1hcCgocCkgPT4gcC54KSk7XG4gICAgbWluWSA9IE1hdGgubWluKC4uLnBvaW50cy5tYXAoKHApID0+IHAueSkpO1xuICAgIG1heFkgPSBNYXRoLm1heCguLi5wb2ludHMubWFwKChwKSA9PiBwLnkpKTtcbiAgfVxuICBjb25zdCBjeCA9IChtaW5YICsgbWF4WCkgKiAwLjU7XG4gIGNvbnN0IGN5ID0gKG1pblkgKyBtYXhZKSAqIDAuNTtcbiAgY29uc3QgcnggPSBNYXRoLm1heCgwLjEyLCAobWF4WCAtIG1pblgpICogMC4yOCk7XG4gIGNvbnN0IHJ5ID0gTWF0aC5tYXgoMC4xMiwgKG1heFkgLSBtaW5ZKSAqIDAuMjgpO1xuICBjb25zdCBiYXNlQW5nbGUgPSByYW5kKCkgKiBNYXRoLlBJICogMjtcblxuICBmb3IgKGxldCBpID0gMDsgaSA8IGs7IGkrKykge1xuICAgIGNvbnN0IGFuZ2xlID0gYmFzZUFuZ2xlICsgKGkgLyBrKSAqIE1hdGguUEkgKiAyO1xuICAgIGNvbnN0IGppdHRlclggPSAocmFuZCgpIC0gMC41KSAqIDAuMDY7XG4gICAgY29uc3Qgaml0dGVyWSA9IChyYW5kKCkgLSAwLjUpICogMC4wNjtcbiAgICBjb25zdCB4ID0gTWF0aC5taW4oMC45LCBNYXRoLm1heCgwLjEsIGN4ICsgTWF0aC5jb3MoYW5nbGUpICogcnggKyBqaXR0ZXJYKSk7XG4gICAgY29uc3QgeSA9IE1hdGgubWluKDAuOSwgTWF0aC5tYXgoMC4xLCBjeSArIE1hdGguc2luKGFuZ2xlKSAqIHJ5ICsgaml0dGVyWSkpO1xuICAgIGNvbnN0IHBhbCA9IENMVVNURVJfUEFMRVRURVtpICUgQ0xVU1RFUl9QQUxFVFRFLmxlbmd0aF07XG4gICAgY2VudHJvaWRzLnB1c2goe1xuICAgICAgaWQ6IGksXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHN0YXJ0WDogeCxcbiAgICAgIHN0YXJ0WTogeSxcbiAgICAgIHRhcmdldFg6IHgsXG4gICAgICB0YXJnZXRZOiB5LFxuICAgICAgY29sb3I6IHBhbC5tYWluLFxuICAgICAgcGFzdGVsOiBwYWwucGFzdGVsLFxuICAgICAgdHJhaWw6IFt7IHgsIHkgfV0sXG4gICAgICBhc3NpZ25lZENvdW50OiAwLFxuICAgICAgc3RhYmlsaXplZDogZmFsc2UsXG4gICAgICBjaGVja0FuaW06IDAsXG4gICAgfSk7XG4gIH1cbiAgcmV0dXJuIGNlbnRyb2lkcztcbn1cblxuLyoqXG4gKiBBc3NpZ25zIGVhY2ggZG90IHRvIGl0cyBuZWFyZXN0IGNlbnRyb2lkLiBSZXR1cm5zIGhvdyBtYW55IGRvdHMgY2hhbmdlZCBjbHVzdGVycy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGFzc2lnblBvaW50c1RvQ2VudHJvaWRzKFxuICBwb2ludHM6IERhdGFQb2ludFtdLFxuICBjZW50cm9pZHM6IENlbnRyb2lkW10sXG4pOiBudW1iZXIge1xuICBpZiAoY2VudHJvaWRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIDA7XG4gIGZvciAoY29uc3QgYyBvZiBjZW50cm9pZHMpIHtcbiAgICBjLmFzc2lnbmVkQ291bnQgPSAwO1xuICB9XG4gIGxldCBjaGFuZ2VkID0gMDtcbiAgZm9yIChjb25zdCBwIG9mIHBvaW50cykge1xuICAgIGxldCBiZXN0SWR4ID0gMDtcbiAgICBsZXQgYmVzdEQgPSBJbmZpbml0eTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNlbnRyb2lkcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZCA9IGRpc3RTcShwLngsIHAueSwgY2VudHJvaWRzW2ldLngsIGNlbnRyb2lkc1tpXS55KTtcbiAgICAgIGlmIChkIDwgYmVzdEQpIHtcbiAgICAgICAgYmVzdEQgPSBkO1xuICAgICAgICBiZXN0SWR4ID0gaTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHAuY2x1c3RlciAhPT0gYmVzdElkeCkge1xuICAgICAgY2hhbmdlZCsrO1xuICAgICAgcC5jbHVzdGVyID0gYmVzdElkeDtcbiAgICB9XG4gICAgY2VudHJvaWRzW2Jlc3RJZHhdLmFzc2lnbmVkQ291bnQrKztcbiAgfVxuICByZXR1cm4gY2hhbmdlZDtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyBuZXcgdGFyZ2V0IG1lYW5zIGZvciBlYWNoIGNlbnRyb2lkIGJhc2VkIG9uIGN1cnJlbnRseSBhc3NpZ25lZCBkb3RzLlxuICogUmV0dXJucyB0aGUgbWF4aW11bSBjZW50cm9pZCBzaGlmdCBkaXN0YW5jZSAoaW4gbm9ybWFsaXplZCBbMCwgMV0gc3BhY2UpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUNlbnRyb2lkVGFyZ2V0cyhcbiAgcG9pbnRzOiBEYXRhUG9pbnRbXSxcbiAgY2VudHJvaWRzOiBDZW50cm9pZFtdLFxuKTogbnVtYmVyIHtcbiAgbGV0IG1heFNoaWZ0ID0gMDtcbiAgZm9yIChjb25zdCBjIG9mIGNlbnRyb2lkcykge1xuICAgIGMuc3RhcnRYID0gYy54O1xuICAgIGMuc3RhcnRZID0gYy55O1xuICAgIGxldCBzeCA9IDA7XG4gICAgbGV0IHN5ID0gMDtcbiAgICBsZXQgY291bnQgPSAwO1xuICAgIGZvciAoY29uc3QgcCBvZiBwb2ludHMpIHtcbiAgICAgIGlmIChwLmNsdXN0ZXIgPT09IGMuaWQpIHtcbiAgICAgICAgc3ggKz0gcC54O1xuICAgICAgICBzeSArPSBwLnk7XG4gICAgICAgIGNvdW50Kys7XG4gICAgICB9XG4gICAgfVxuICAgIGMuYXNzaWduZWRDb3VudCA9IGNvdW50O1xuICAgIGlmIChjb3VudCA+IDApIHtcbiAgICAgIGMudGFyZ2V0WCA9IHN4IC8gY291bnQ7XG4gICAgICBjLnRhcmdldFkgPSBzeSAvIGNvdW50O1xuICAgIH0gZWxzZSB7XG4gICAgICBjLnRhcmdldFggPSBjLng7XG4gICAgICBjLnRhcmdldFkgPSBjLnk7XG4gICAgfVxuICAgIGNvbnN0IHNoaWZ0ID0gTWF0aC5oeXBvdChjLnRhcmdldFggLSBjLngsIGMudGFyZ2V0WSAtIGMueSk7XG4gICAgaWYgKHNoaWZ0ID4gbWF4U2hpZnQpIG1heFNoaWZ0ID0gc2hpZnQ7XG4gIH1cbiAgcmV0dXJuIG1heFNoaWZ0O1xufVxuXG4vKipcbiAqIENvbXB1dGVzIFdpdGhpbi1DbHVzdGVyIFN1bSBvZiBTcXVhcmVzIChJbmVydGlhKSwgc2NhbGVkIHRvIGZyaWVuZGx5IFswLi4xMDBdIG51bWJlcnMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlSW5lcnRpYShwb2ludHM6IERhdGFQb2ludFtdLCBjZW50cm9pZHM6IENlbnRyb2lkW10pOiBudW1iZXIge1xuICBpZiAocG9pbnRzLmxlbmd0aCA9PT0gMCB8fCBjZW50cm9pZHMubGVuZ3RoID09PSAwKSByZXR1cm4gMDtcbiAgbGV0IHN1bSA9IDA7XG4gIGZvciAoY29uc3QgcCBvZiBwb2ludHMpIHtcbiAgICBpZiAocC5jbHVzdGVyID49IDAgJiYgcC5jbHVzdGVyIDwgY2VudHJvaWRzLmxlbmd0aCkge1xuICAgICAgY29uc3QgYyA9IGNlbnRyb2lkc1twLmNsdXN0ZXJdO1xuICAgICAgc3VtICs9IGRpc3RTcShwLngsIHAueSwgYy54LCBjLnkpO1xuICAgIH1cbiAgfVxuICByZXR1cm4gTWF0aC5yb3VuZChzdW0gKiAxMDAwKSAvIDEwOyAvLyBGcmllbmRseSByZWFkYWJsZSBzY2FsZVxufVxuXG4vKipcbiAqIFJ1bnMgZGV0ZXJtaW5pc3RpYyBtdWx0aS1zdGFydCBLLU1lYW5zIGZvciBLID0gMS4ubWF4SyB0byBidWlsZCB0aGUgRWxib3cgTWV0aG9kIGNoYXJ0LlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUVsYm93Q3VydmUocG9pbnRzOiBEYXRhUG9pbnRbXSwgbWF4SyA9IDYpOiBFbGJvd0VudHJ5W10ge1xuICBjb25zdCBlbnRyaWVzOiBFbGJvd0VudHJ5W10gPSBbXTtcbiAgaWYgKHBvaW50cy5sZW5ndGggPT09IDApIHtcbiAgICBmb3IgKGxldCBrID0gMTsgayA8PSBtYXhLOyBrKyspIGVudHJpZXMucHVzaCh7IGssIGluZXJ0aWE6IDAgfSk7XG4gICAgcmV0dXJuIGVudHJpZXM7XG4gIH1cbiAgY29uc3QgYWN0dWFsTWF4ID0gTWF0aC5taW4obWF4SywgcG9pbnRzLmxlbmd0aCk7XG4gIGZvciAobGV0IGsgPSAxOyBrIDw9IGFjdHVhbE1heDsgaysrKSB7XG4gICAgbGV0IGJlc3RJbmVydGlhID0gSW5maW5pdHk7XG4gICAgZm9yIChsZXQgdHJpYWwgPSAwOyB0cmlhbCA8IDU7IHRyaWFsKyspIHtcbiAgICAgIGNvbnN0IGNsb25lUHRzOiBEYXRhUG9pbnRbXSA9IHBvaW50cy5tYXAoKHApID0+ICh7IC4uLnAsIGNsdXN0ZXI6IC0xIH0pKTtcbiAgICAgIC8vIEstbWVhbnMrKyBzdHlsZSBkZXRlcm1pbmlzdGljIHNlZWRpbmcgZm9yIGFjY3VyYXRlIGVsYm93IGluZXJ0aWFcbiAgICAgIGNvbnN0IGNlbnRzID0gc2VlZEtNZWFuc1BsdXNQbHVzKGNsb25lUHRzLCBrLCA3NyArIHRyaWFsICogMzEgKyBrICogMTkpO1xuICAgICAgZm9yIChsZXQgaXRlciA9IDA7IGl0ZXIgPCAyNTsgaXRlcisrKSB7XG4gICAgICAgIGFzc2lnblBvaW50c1RvQ2VudHJvaWRzKGNsb25lUHRzLCBjZW50cyk7XG4gICAgICAgIGNvbnN0IHNoaWZ0ID0gY29tcHV0ZUNlbnRyb2lkVGFyZ2V0cyhjbG9uZVB0cywgY2VudHMpO1xuICAgICAgICBmb3IgKGNvbnN0IGMgb2YgY2VudHMpIHtcbiAgICAgICAgICBjLnggPSBjLnRhcmdldFg7XG4gICAgICAgICAgYy55ID0gYy50YXJnZXRZO1xuICAgICAgICB9XG4gICAgICAgIGlmIChzaGlmdCA8IDAuMDAwNSkgYnJlYWs7XG4gICAgICB9XG4gICAgICBhc3NpZ25Qb2ludHNUb0NlbnRyb2lkcyhjbG9uZVB0cywgY2VudHMpO1xuICAgICAgY29uc3QgaW5lcnRpYSA9IGNvbXB1dGVJbmVydGlhKGNsb25lUHRzLCBjZW50cyk7XG4gICAgICBpZiAoaW5lcnRpYSA8IGJlc3RJbmVydGlhKSBiZXN0SW5lcnRpYSA9IGluZXJ0aWE7XG4gICAgfVxuICAgIGVudHJpZXMucHVzaCh7IGssIGluZXJ0aWE6IGJlc3RJbmVydGlhIH0pO1xuICB9XG4gIHJldHVybiBlbnRyaWVzO1xufVxuXG5mdW5jdGlvbiBzZWVkS01lYW5zUGx1c1BsdXMocG9pbnRzOiBEYXRhUG9pbnRbXSwgazogbnVtYmVyLCBzZWVkOiBudW1iZXIpOiBDZW50cm9pZFtdIHtcbiAgbGV0IHMgPSBzZWVkID4+PiAwO1xuICBjb25zdCByYW5kID0gKCkgPT4ge1xuICAgIHMgPSAocyArIDB4NmQyYjc5ZjUpIHwgMDtcbiAgICBsZXQgdCA9IE1hdGguaW11bChzIF4gKHMgPj4+IDE1KSwgMSB8IHMpO1xuICAgIHQgPSAodCArIE1hdGguaW11bCh0IF4gKHQgPj4+IDcpLCA2MSB8IHQpKSBeIHQ7XG4gICAgcmV0dXJuICgodCBeICh0ID4+PiAxNCkpID4+PiAwKSAvIDQyOTQ5NjcyOTY7XG4gIH07XG4gIGNvbnN0IGNob3NlbjogVmVjMltdID0gW107XG4gIGNvbnN0IGZpcnN0ID0gcG9pbnRzW01hdGguZmxvb3IocmFuZCgpICogcG9pbnRzLmxlbmd0aCldO1xuICBjaG9zZW4ucHVzaCh7IHg6IGZpcnN0LngsIHk6IGZpcnN0LnkgfSk7XG5cbiAgd2hpbGUgKGNob3Nlbi5sZW5ndGggPCBrKSB7XG4gICAgY29uc3QgZGlzdHMgPSBwb2ludHMubWFwKChwKSA9PiB7XG4gICAgICBsZXQgbWluRCA9IEluZmluaXR5O1xuICAgICAgZm9yIChjb25zdCBjIG9mIGNob3Nlbikge1xuICAgICAgICBjb25zdCBkID0gZGlzdFNxKHAueCwgcC55LCBjLngsIGMueSk7XG4gICAgICAgIGlmIChkIDwgbWluRCkgbWluRCA9IGQ7XG4gICAgICB9XG4gICAgICByZXR1cm4gbWluRDtcbiAgICB9KTtcbiAgICBjb25zdCB0b3RhbCA9IGRpc3RzLnJlZHVjZSgoYSwgYikgPT4gYSArIGIsIDApO1xuICAgIGlmICh0b3RhbCA8PSAxZS05KSB7XG4gICAgICBjb25zdCBwaWNrID0gcG9pbnRzW01hdGguZmxvb3IocmFuZCgpICogcG9pbnRzLmxlbmd0aCldO1xuICAgICAgY2hvc2VuLnB1c2goeyB4OiBwaWNrLngsIHk6IHBpY2sueSB9KTtcbiAgICAgIGNvbnRpbnVlO1xuICAgIH1cbiAgICBsZXQgciA9IHJhbmQoKSAqIHRvdGFsO1xuICAgIGxldCBpZHggPSBwb2ludHMubGVuZ3RoIC0gMTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGRpc3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICByIC09IGRpc3RzW2ldO1xuICAgICAgaWYgKHIgPD0gMCkge1xuICAgICAgICBpZHggPSBpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgY2hvc2VuLnB1c2goeyB4OiBwb2ludHNbaWR4XS54LCB5OiBwb2ludHNbaWR4XS55IH0pO1xuICB9XG5cbiAgcmV0dXJuIGNob3Nlbi5tYXAoKHBvcywgaSkgPT4ge1xuICAgIGNvbnN0IHBhbCA9IENMVVNURVJfUEFMRVRURVtpICUgQ0xVU1RFUl9QQUxFVFRFLmxlbmd0aF07XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiBpLFxuICAgICAgeDogcG9zLngsXG4gICAgICB5OiBwb3MueSxcbiAgICAgIHN0YXJ0WDogcG9zLngsXG4gICAgICBzdGFydFk6IHBvcy55LFxuICAgICAgdGFyZ2V0WDogcG9zLngsXG4gICAgICB0YXJnZXRZOiBwb3MueSxcbiAgICAgIGNvbG9yOiBwYWwubWFpbixcbiAgICAgIHBhc3RlbDogcGFsLnBhc3RlbCxcbiAgICAgIHRyYWlsOiBbeyB4OiBwb3MueCwgeTogcG9zLnkgfV0sXG4gICAgICBhc3NpZ25lZENvdW50OiAwLFxuICAgICAgc3RhYmlsaXplZDogZmFsc2UsXG4gICAgICBjaGVja0FuaW06IDAsXG4gICAgfTtcbiAgfSk7XG59XG5cbi8qKlxuICogRXN0aW1hdGVzIHRoZSBlbGJvdyBLIGZyb20gYW4gRWxib3dFbnRyeSBjdXJ2ZSB1c2luZyBtYXhpbXVtIHBlcnBlbmRpY3VsYXJcbiAqIGRpc3RhbmNlIHRvIHRoZSBjaG9yZCBmcm9tIEs9MSB0byBLPW1heC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGVzdGltYXRlRWxib3dLKGVudHJpZXM6IEVsYm93RW50cnlbXSk6IG51bWJlciB7XG4gIGlmIChlbnRyaWVzLmxlbmd0aCA8PSAyKSByZXR1cm4gZW50cmllcy5sZW5ndGg7XG4gIGNvbnN0IGZpcnN0ID0gZW50cmllc1swXTtcbiAgY29uc3QgbGFzdCA9IGVudHJpZXNbZW50cmllcy5sZW5ndGggLSAxXTtcbiAgY29uc3QgZHggPSBsYXN0LmsgLSBmaXJzdC5rO1xuICBjb25zdCBkeSA9IGxhc3QuaW5lcnRpYSAtIGZpcnN0LmluZXJ0aWE7XG4gIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICBsZXQgYmVzdEsgPSBlbnRyaWVzWzBdLms7XG4gIGxldCBiZXN0RGlzdCA9IC0xO1xuICBmb3IgKGxldCBpID0gMTsgaSA8IGVudHJpZXMubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgY29uc3QgZSA9IGVudHJpZXNbaV07XG4gICAgY29uc3QgZGlzdCA9XG4gICAgICBNYXRoLmFicyhkeSAqIGUuayAtIGR4ICogZS5pbmVydGlhICsgbGFzdC5rICogZmlyc3QuaW5lcnRpYSAtIGxhc3QuaW5lcnRpYSAqIGZpcnN0LmspIC8gbGVuO1xuICAgIGlmIChkaXN0ID4gYmVzdERpc3QpIHtcbiAgICAgIGJlc3REaXN0ID0gZGlzdDtcbiAgICAgIGJlc3RLID0gZS5rO1xuICAgIH1cbiAgfVxuICByZXR1cm4gYmVzdEs7XG59XG5cbi8qKlxuICogRGV0ZWN0cyBpZiBhbiBpc29sYXRlZCBvdXRsaWVyIGRvdCBpcyBub3RpY2VhYmx5IHR1Z2dpbmcgYSBjZW50cm9pZCBvZmYtY2VudGVyLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZGV0ZWN0T3V0bGllclB1bGwoXG4gIHBvaW50czogRGF0YVBvaW50W10sXG4gIGNlbnRyb2lkczogQ2VudHJvaWRbXSxcbik6IE91dGxpZXJJbmZvIHwgbnVsbCB7XG4gIGZvciAoY29uc3QgYyBvZiBjZW50cm9pZHMpIHtcbiAgICBjb25zdCBtZW1iZXJzID0gcG9pbnRzLmZpbHRlcigocCkgPT4gcC5jbHVzdGVyID09PSBjLmlkKTtcbiAgICBpZiAobWVtYmVycy5sZW5ndGggPCA0KSBjb250aW51ZTtcbiAgICBjb25zdCBzb3J0ZWRYID0gbWVtYmVycy5tYXAoKHApID0+IHAueCkuc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuICAgIGNvbnN0IHNvcnRlZFkgPSBtZW1iZXJzLm1hcCgocCkgPT4gcC55KS5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gICAgY29uc3QgbWVkWCA9IHNvcnRlZFhbTWF0aC5mbG9vcihzb3J0ZWRYLmxlbmd0aCAvIDIpXTtcbiAgICBjb25zdCBtZWRZID0gc29ydGVkWVtNYXRoLmZsb29yKHNvcnRlZFkubGVuZ3RoIC8gMildO1xuICAgIGNvbnN0IGRpc3RzID0gbWVtYmVycy5tYXAoKHApID0+IE1hdGguaHlwb3QocC54IC0gbWVkWCwgcC55IC0gbWVkWSkpO1xuICAgIGNvbnN0IHNvcnRlZEQgPSBbLi4uZGlzdHNdLnNvcnQoKGEsIGIpID0+IGEgLSBiKTtcbiAgICBjb25zdCBtZWREID0gTWF0aC5tYXgoMC4wMzUsIHNvcnRlZERbTWF0aC5mbG9vcihzb3J0ZWRELmxlbmd0aCAvIDIpXSk7XG5cbiAgICBsZXQgd29yc3RQb2ludDogRGF0YVBvaW50IHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IHdvcnN0RGlzdCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBtZW1iZXJzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoZGlzdHNbaV0gPiB3b3JzdERpc3QpIHtcbiAgICAgICAgd29yc3REaXN0ID0gZGlzdHNbaV07XG4gICAgICAgIHdvcnN0UG9pbnQgPSBtZW1iZXJzW2ldO1xuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCBwdWxsID0gTWF0aC5oeXBvdChjLnggLSBtZWRYLCBjLnkgLSBtZWRZKTtcbiAgICBpZiAoXG4gICAgICB3b3JzdFBvaW50ICYmXG4gICAgICAod29yc3RQb2ludC5pc091dGxpZXIgfHwgd29yc3REaXN0ID4gbWVkRCAqIDIuNzUpICYmXG4gICAgICB3b3JzdERpc3QgPiAwLjIgJiZcbiAgICAgIHB1bGwgPiAwLjAxOFxuICAgICkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgcG9pbnRJZDogd29yc3RQb2ludC5pZCxcbiAgICAgICAgY2VudHJvaWRJZDogYy5pZCxcbiAgICAgICAgcHVsbERpc3RhbmNlOiBwdWxsLFxuICAgICAgfTtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIG51bGw7XG59XG5cbi8qKlxuICogRGVuc2l0eS1CYXNlZCBDbHVzdGVyaW5nIChEQlNDQU4pIGZvciBub24tc3BoZXJpY2FsIGNvbmNlbnRyaWMgcmluZ3MgJiBzaGFwZXMuXG4gKiBSZXR1cm5zIG51bWJlciBvZiBjbHVzdGVycyBmb3VuZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJ1bkRCU0NBTihcbiAgcG9pbnRzOiBEYXRhUG9pbnRbXSxcbiAgZXBzID0gMC4wOTUsXG4gIG1pblB0cyA9IDMsXG4pOiBudW1iZXIge1xuICBjb25zdCBlcHNTcSA9IGVwcyAqIGVwcztcbiAgY29uc3QgdmlzaXRlZCA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICBmb3IgKGNvbnN0IHAgb2YgcG9pbnRzKSB7XG4gICAgcC5jbHVzdGVyID0gLTE7XG4gIH1cblxuICBjb25zdCByZWdpb25RdWVyeSA9IChpZHg6IG51bWJlcik6IG51bWJlcltdID0+IHtcbiAgICBjb25zdCByZXM6IG51bWJlcltdID0gW107XG4gICAgY29uc3QgcGkgPSBwb2ludHNbaWR4XTtcbiAgICBmb3IgKGxldCBqID0gMDsgaiA8IHBvaW50cy5sZW5ndGg7IGorKykge1xuICAgICAgaWYgKGRpc3RTcShwaS54LCBwaS55LCBwb2ludHNbal0ueCwgcG9pbnRzW2pdLnkpIDw9IGVwc1NxKSB7XG4gICAgICAgIHJlcy5wdXNoKGopO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gcmVzO1xuICB9O1xuXG4gIGxldCBjbHVzdGVySWQgPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHBvaW50cy5sZW5ndGg7IGkrKykge1xuICAgIGlmICh2aXNpdGVkLmhhcyhpKSkgY29udGludWU7XG4gICAgdmlzaXRlZC5hZGQoaSk7XG4gICAgY29uc3QgbmVpZ2hib3JzID0gcmVnaW9uUXVlcnkoaSk7XG4gICAgaWYgKG5laWdoYm9ycy5sZW5ndGggPCBtaW5QdHMpIHtcbiAgICAgIHBvaW50c1tpXS5jbHVzdGVyID0gLTE7IC8vIE5vaXNlXG4gICAgICBjb250aW51ZTtcbiAgICB9XG4gICAgcG9pbnRzW2ldLmNsdXN0ZXIgPSBjbHVzdGVySWQ7XG4gICAgY29uc3QgcXVldWUgPSBbLi4ubmVpZ2hib3JzXTtcbiAgICBmb3IgKGxldCBxID0gMDsgcSA8IHF1ZXVlLmxlbmd0aDsgcSsrKSB7XG4gICAgICBjb25zdCBuSWR4ID0gcXVldWVbcV07XG4gICAgICBpZiAoIXZpc2l0ZWQuaGFzKG5JZHgpKSB7XG4gICAgICAgIHZpc2l0ZWQuYWRkKG5JZHgpO1xuICAgICAgICBjb25zdCBuTmVpZ2hib3JzID0gcmVnaW9uUXVlcnkobklkeCk7XG4gICAgICAgIGlmIChuTmVpZ2hib3JzLmxlbmd0aCA+PSBtaW5QdHMpIHtcbiAgICAgICAgICBmb3IgKGNvbnN0IG5uIG9mIG5OZWlnaGJvcnMpIHtcbiAgICAgICAgICAgIGlmICghcXVldWUuaW5jbHVkZXMobm4pKSBxdWV1ZS5wdXNoKG5uKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChwb2ludHNbbklkeF0uY2x1c3RlciA9PT0gLTEpIHtcbiAgICAgICAgcG9pbnRzW25JZHhdLmNsdXN0ZXIgPSBjbHVzdGVySWQ7XG4gICAgICB9XG4gICAgfVxuICAgIGNsdXN0ZXJJZCsrO1xuICB9XG4gIHJldHVybiBjbHVzdGVySWQ7XG59XG5cbi8qKlxuICogRXhhY3QgMkQgVm9yb25vaSBjZWxsIHBvbHlnb24gZm9yIGNlbnRyb2lkIGBpbmRleGAgY2xpcHBlZCBhZ2FpbnN0IFswLDFdeFswLDFdXG4gKiB1c2luZyBTdXRoZXJsYW5kLUhvZGdtYW4gaGFsZi1wbGFuZSBjbGlwcGluZy4gRmFzdCBhbmQgYXJ0aWZhY3QtZnJlZSBmb3IgSyA8PSA4IVxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVZvcm9ub2lQb2x5Z29uKFxuICBjZW50cm9pZHM6IENlbnRyb2lkW10sXG4gIGluZGV4OiBudW1iZXIsXG4pOiBWZWMyW10ge1xuICBsZXQgcG9seTogVmVjMltdID0gW1xuICAgIHsgeDogMCwgeTogMCB9LFxuICAgIHsgeDogMSwgeTogMCB9LFxuICAgIHsgeDogMSwgeTogMSB9LFxuICAgIHsgeDogMCwgeTogMSB9LFxuICBdO1xuICBjb25zdCBjaSA9IGNlbnRyb2lkc1tpbmRleF07XG4gIGZvciAobGV0IGogPSAwOyBqIDwgY2VudHJvaWRzLmxlbmd0aDsgaisrKSB7XG4gICAgaWYgKGogPT09IGluZGV4KSBjb250aW51ZTtcbiAgICBjb25zdCBjaiA9IGNlbnRyb2lkc1tqXTtcbiAgICBjb25zdCBueCA9IGNqLnggLSBjaS54O1xuICAgIGNvbnN0IG55ID0gY2oueSAtIGNpLnk7XG4gICAgaWYgKG54ICogbnggKyBueSAqIG55IDwgMWUtMTApIGNvbnRpbnVlO1xuICAgIGNvbnN0IG14ID0gKGNpLnggKyBjai54KSAqIDAuNTtcbiAgICBjb25zdCBteSA9IChjaS55ICsgY2oueSkgKiAwLjU7XG4gICAgLy8gS2VlcCBwb2ludHMgUCB3aGVyZSAoUCAtIE0pIC4gKGNqIC0gY2kpIDw9IDBcbiAgICBwb2x5ID0gY2xpcFBvbHlnb25IYWxmUGxhbmUocG9seSwgbXgsIG15LCBueCwgbnkpO1xuICAgIGlmIChwb2x5Lmxlbmd0aCA9PT0gMCkgYnJlYWs7XG4gIH1cbiAgcmV0dXJuIHBvbHk7XG59XG5cbmZ1bmN0aW9uIGNsaXBQb2x5Z29uSGFsZlBsYW5lKFxuICBwb2x5OiBWZWMyW10sXG4gIG14OiBudW1iZXIsXG4gIG15OiBudW1iZXIsXG4gIG54OiBudW1iZXIsXG4gIG55OiBudW1iZXIsXG4pOiBWZWMyW10ge1xuICBjb25zdCBvdXQ6IFZlYzJbXSA9IFtdO1xuICBjb25zdCBsZW4gPSBwb2x5Lmxlbmd0aDtcbiAgaWYgKGxlbiA9PT0gMCkgcmV0dXJuIG91dDtcbiAgY29uc3QgZXZhbFB0ID0gKHA6IFZlYzIpID0+IChwLnggLSBteCkgKiBueCArIChwLnkgLSBteSkgKiBueTtcblxuICBsZXQgcHJldiA9IHBvbHlbbGVuIC0gMV07XG4gIGxldCBwcmV2VmFsID0gZXZhbFB0KHByZXYpO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgY29uc3QgY3VyciA9IHBvbHlbaV07XG4gICAgY29uc3QgY3VyclZhbCA9IGV2YWxQdChjdXJyKTtcbiAgICBjb25zdCBjdXJySW5zaWRlID0gY3VyclZhbCA8PSAwO1xuICAgIGNvbnN0IHByZXZJbnNpZGUgPSBwcmV2VmFsIDw9IDA7XG4gICAgaWYgKGN1cnJJbnNpZGUpIHtcbiAgICAgIGlmICghcHJldkluc2lkZSkge1xuICAgICAgICBjb25zdCB0ID0gcHJldlZhbCAvIChwcmV2VmFsIC0gY3VyclZhbCk7XG4gICAgICAgIG91dC5wdXNoKHtcbiAgICAgICAgICB4OiBwcmV2LnggKyAoY3Vyci54IC0gcHJldi54KSAqIHQsXG4gICAgICAgICAgeTogcHJldi55ICsgKGN1cnIueSAtIHByZXYueSkgKiB0LFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIG91dC5wdXNoKGN1cnIpO1xuICAgIH0gZWxzZSBpZiAocHJldkluc2lkZSkge1xuICAgICAgY29uc3QgdCA9IHByZXZWYWwgLyAocHJldlZhbCAtIGN1cnJWYWwpO1xuICAgICAgb3V0LnB1c2goe1xuICAgICAgICB4OiBwcmV2LnggKyAoY3Vyci54IC0gcHJldi54KSAqIHQsXG4gICAgICAgIHk6IHByZXYueSArIChjdXJyLnkgLSBwcmV2LnkpICogdCxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBwcmV2ID0gY3VycjtcbiAgICBwcmV2VmFsID0gY3VyclZhbDtcbiAgfVxuICByZXR1cm4gb3V0O1xufVxuIiwgImltcG9ydCB7IGNvbXB1dGVWb3Jvbm9pUG9seWdvbiB9IGZyb20gJy4vY2x1c3RlcmluZyc7XG5pbXBvcnQgeyBDTFVTVEVSX1BBTEVUVEUgfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFsZ29yaXRobU1vZGUsXG4gIENlbnRyb2lkLFxuICBDbHVzdGVyUGhhc2UsXG4gIERhdGFQb2ludCxcbiAgT3V0bGllckluZm8sXG4gIFNjZW5hcmlvQ29uZmlnLFxuICBTcGFya2xlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBQbG90UmVjdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJTdGF0ZSB7XG4gIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3Zlcic7XG4gIHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZztcbiAgbW9kZTogQWxnb3JpdGhtTW9kZTtcbiAgcGhhc2U6IENsdXN0ZXJQaGFzZTtcbiAgcG9pbnRzOiBEYXRhUG9pbnRbXTtcbiAgY2VudHJvaWRzOiBDZW50cm9pZFtdO1xuICBzcGFya2xlczogU3BhcmtsZVtdO1xuICBvdXRsaWVySW5mbzogT3V0bGllckluZm8gfCBudWxsO1xuICBzaG93Vm9yb25vaTogYm9vbGVhbjtcbiAgdGltZTogbnVtYmVyO1xuICBob3ZlclBvczogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHwgbnVsbDtcbiAgZHJvcE1vZGU6ICdkb3QnIHwgJ291dGxpZXInO1xuICBjYW5Ecm9wRG90czogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIFJhZGFyUmVuZGVyZXIge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgd2lkdGggPSA4MDA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNjAwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgcGxvdFJlY3Q6IFBsb3RSZWN0ID0geyB4OiA2NCwgeTogNDAsIHc6IDY4MCwgaDogNTAwIH07XG5cbiAgLy8gQW1iaWVudCB0aXRsZS1zY3JlZW4gZGVtbyBjZW50cm9pZHMgJiBkb3RzXG4gIHByaXZhdGUgZGVtb0RvdHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4gPSBbXTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5zZWVkRGVtb0RvdHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VlZERlbW9Eb3RzKCk6IHZvaWQge1xuICAgIGNvbnN0IGNlbnRlcnMgPSBbXG4gICAgICB7IGN4OiAwLjI0LCBjeTogMC4zMCB9LFxuICAgICAgeyBjeDogMC43NSwgY3k6IDAuMzQgfSxcbiAgICAgIHsgY3g6IDAuNDgsIGN5OiAwLjc0IH0sXG4gICAgICB7IGN4OiAwLjc4LCBjeTogMC43NiB9LFxuICAgIF07XG4gICAgbGV0IHMgPSA0MjtcbiAgICBjb25zdCByYW5kID0gKCkgPT4ge1xuICAgICAgcyA9IChzICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgICAgcmV0dXJuIHMgLyA0Mjk0OTY3Mjk2O1xuICAgIH07XG4gICAgZm9yIChjb25zdCBjIG9mIGNlbnRlcnMpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgICBjb25zdCBhID0gcmFuZCgpICogTWF0aC5QSSAqIDI7XG4gICAgICAgIGNvbnN0IHIgPSBNYXRoLnNxcnQocmFuZCgpKSAqIDAuMTE7XG4gICAgICAgIHRoaXMuZGVtb0RvdHMucHVzaCh7XG4gICAgICAgICAgeDogTWF0aC5taW4oMC45NSwgTWF0aC5tYXgoMC4wNSwgYy5jeCArIE1hdGguY29zKGEpICogcikpLFxuICAgICAgICAgIHk6IE1hdGgubWluKDAuOTUsIE1hdGgubWF4KDAuMDUsIGMuY3kgKyBNYXRoLnNpbihhKSAqIHIpKSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmVzaXplKGNzc1dpZHRoOiBudW1iZXIsIGNzc0hlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMTIwLCBNYXRoLmZsb29yKGNzc1dpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgxMjAsIE1hdGguZmxvb3IoY3NzSGVpZ2h0KSk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNDYwIHx8IHRoaXMuaGVpZ2h0IDwgMzYwO1xuICAgIGNvbnN0IHBhZExlZnQgPSBjb21wYWN0ID8gMzggOiA1NDtcbiAgICBjb25zdCBwYWRSaWdodCA9IGNvbXBhY3QgPyAxNiA6IDI0O1xuICAgIGNvbnN0IHBhZFRvcCA9IGNvbXBhY3QgPyAxNiA6IDI0O1xuICAgIGNvbnN0IHBhZEJvdHRvbSA9IGNvbXBhY3QgPyAzNiA6IDQ4O1xuXG4gICAgdGhpcy5wbG90UmVjdCA9IHtcbiAgICAgIHg6IHBhZExlZnQsXG4gICAgICB5OiBwYWRUb3AsXG4gICAgICB3OiBNYXRoLm1heCg4MCwgdGhpcy53aWR0aCAtIHBhZExlZnQgLSBwYWRSaWdodCksXG4gICAgICBoOiBNYXRoLm1heCg4MCwgdGhpcy5oZWlnaHQgLSBwYWRUb3AgLSBwYWRCb3R0b20pLFxuICAgIH07XG4gIH1cblxuICBnZXRQbG90UmVjdCgpOiBQbG90UmVjdCB7XG4gICAgcmV0dXJuIHRoaXMucGxvdFJlY3Q7XG4gIH1cblxuICAvKiogQ29udmVydHMgbm9ybWFsaXplZCBbMCwxXSByYWRhciBjb29yZHMgKHk9MCBib3R0b20sIHk9MSB0b3ApIHRvIGNhbnZhcyBweCAqL1xuICB0b1B4KG54OiBudW1iZXIsIG55OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHIgPSB0aGlzLnBsb3RSZWN0O1xuICAgIHJldHVybiB7XG4gICAgICB4OiByLnggKyBueCAqIHIudyxcbiAgICAgIHk6IHIueSArICgxIC0gbnkpICogci5oLFxuICAgIH07XG4gIH1cblxuICAvKiogQ29udmVydHMgY2FudmFzIENTUyBweCB0byBub3JtYWxpemVkIFswLDFdIHJhZGFyIGNvb3Jkcywgb3IgbnVsbCBpZiBvdXRzaWRlICovXG4gIGZyb21QeChweDogbnVtYmVyLCBweTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHwgbnVsbCB7XG4gICAgY29uc3QgciA9IHRoaXMucGxvdFJlY3Q7XG4gICAgaWYgKHB4IDwgci54IHx8IHB4ID4gci54ICsgci53IHx8IHB5IDwgci55IHx8IHB5ID4gci55ICsgci5oKSB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IE1hdGgubWluKDAuOTcsIE1hdGgubWF4KDAuMDMsIChweCAtIHIueCkgLyByLncpKSxcbiAgICAgIHk6IE1hdGgubWluKDAuOTcsIE1hdGgubWF4KDAuMDMsIDEgLSAocHkgLSByLnkpIC8gci5oKSksXG4gICAgfTtcbiAgfVxuXG4gIHJlbmRlcihzdGF0ZTogUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIC8vIE91dGVyIGRyYWZ0aW5nIHRhYmxlIG1hdHRlIGJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGM0VGRTYnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlQmFja2Ryb3Aoc3RhdGUudGltZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgciA9IHRoaXMucGxvdFJlY3Q7XG5cbiAgICAvLyBTb2Z0IGVsZXZhdGVkIGNhcmQgc2hhZG93IGZvciBDb29yZGluYXRlIFJhZGFyIFBsb3R0ZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDQ0LCA1OCwgNzgsIDAuMDgpJztcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE4O1xuICAgIGN0eC5zaGFkb3dPZmZzZXRZID0gNjtcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoci54LCByLnksIHIudywgci5oLCAxNik7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkNGQkY3JztcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDbGlwIGludGVyaW9yIG9mIHRoZSBDb29yZGluYXRlIFJhZGFyIFBsb3R0ZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0UGF0aChyLngsIHIueSwgci53LCByLmgsIDE2KTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gMS4gQW5pbWF0ZWQgVm9yb25vaSBSZWdpb25zICh3aGVuIEstTWVhbnMgaGFzIGNlbnRyb2lkcylcbiAgICBpZiAoXG4gICAgICBzdGF0ZS5tb2RlID09PSAna21lYW5zJyAmJlxuICAgICAgc3RhdGUuc2hvd1Zvcm9ub2kgJiZcbiAgICAgIHN0YXRlLmNlbnRyb2lkcy5sZW5ndGggPiAwXG4gICAgKSB7XG4gICAgICB0aGlzLmRyYXdWb3Jvbm9pQ2VsbHMoc3RhdGUuY2VudHJvaWRzKTtcbiAgICB9XG5cbiAgICAvLyAyLiBDb29yZGluYXRlIFJhZGFyIEdyaWQgJiBDb25jZW50cmljIFJpbmdzXG4gICAgdGhpcy5kcmF3UmFkYXJHcmlkKHN0YXRlLnRpbWUpO1xuXG4gICAgLy8gMy4gRGVuc2l0eSBSaW5ncyBIaWdobGlnaHQgKHdoZW4gREJTQ0FOIG1vZGUgaXMgYWN0aXZlKVxuICAgIGlmIChzdGF0ZS5tb2RlID09PSAnZGJzY2FuJykge1xuICAgICAgdGhpcy5kcmF3RGVuc2l0eUNvbm5lY3Rpb25zKHN0YXRlLnBvaW50cyk7XG4gICAgfVxuXG4gICAgLy8gNC4gQXNzaWdubWVudCBUZXRoZXJzIChzdWJ0bGUgbGluZXMgZnJvbSBkb3RzIHRvIGNlbnRyb2lkcylcbiAgICBpZiAoc3RhdGUubW9kZSA9PT0gJ2ttZWFucycgJiYgc3RhdGUuY2VudHJvaWRzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZHJhd1RldGhlcnMoc3RhdGUucG9pbnRzLCBzdGF0ZS5jZW50cm9pZHMsIHN0YXRlLm91dGxpZXJJbmZvLCBzdGF0ZS50aW1lKTtcbiAgICB9XG5cbiAgICAvLyA1LiBDZW50cm9pZCBNaWdyYXRpb24gVHJhaWxzXG4gICAgaWYgKHN0YXRlLm1vZGUgPT09ICdrbWVhbnMnICYmIHN0YXRlLmNlbnRyb2lkcy5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLmRyYXdDZW50cm9pZFRyYWlscyhzdGF0ZS5jZW50cm9pZHMpO1xuICAgIH1cblxuICAgIC8vIDYuIFNjYXR0ZXIgRGF0YSBEb3RzXG4gICAgdGhpcy5kcmF3RGF0YVBvaW50cyhzdGF0ZS5wb2ludHMsIHN0YXRlLm91dGxpZXJJbmZvLCBzdGF0ZS50aW1lKTtcblxuICAgIC8vIDcuIENlbnRyb2lkIFN0YXIgTWFya2VycyAmIEdyZWVuIENoZWNrbWFya3NcbiAgICBpZiAoc3RhdGUubW9kZSA9PT0gJ2ttZWFucycgJiYgc3RhdGUuY2VudHJvaWRzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZHJhd0NlbnRyb2lkcyhzdGF0ZS5jZW50cm9pZHMsIHN0YXRlLnRpbWUpO1xuICAgIH1cblxuICAgIC8vIDguIEhvdmVyIGdob3N0IGRvdCB3aGVuIGRyb3BwaW5nIGRvdHNcbiAgICBpZiAoc3RhdGUuY2FuRHJvcERvdHMgJiYgc3RhdGUuaG92ZXJQb3MpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnRvUHgoc3RhdGUuaG92ZXJQb3MueCwgc3RhdGUuaG92ZXJQb3MueSk7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgc3RhdGUuZHJvcE1vZGUgPT09ICdvdXRsaWVyJyA/IDEwIDogOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9XG4gICAgICAgIHN0YXRlLmRyb3BNb2RlID09PSAnb3V0bGllcidcbiAgICAgICAgICA/ICdyZ2JhKDIzNiwgOTUsIDExNiwgMC4yOCknXG4gICAgICAgICAgOiAncmdiYSg2MiwgMTQ2LCAyMTQsIDAuMjUpJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goWzQsIDNdKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmRyb3BNb2RlID09PSAnb3V0bGllcicgPyAnI0VDNUY3NCcgOiAnIzNFOTJENic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gOS4gQ2VsZWJyYXRvcnkgU3BhcmtsZXNcbiAgICB0aGlzLmRyYXdTcGFya2xlcyhzdGF0ZS5zcGFya2xlcyk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQ3Jpc3Agb3V0ZXIgYm9yZGVyIG9mIFJhZGFyIFBsb3R0ZXJcbiAgICB0aGlzLnJvdW5kUmVjdFBhdGgoci54LCByLnksIHIudywgci5oLCAxNik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNENUNGQzEnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIDEwLiBBeGlzIExhYmVscyAmIFJhbmdlIFRpY2tzXG4gICAgdGhpcy5kcmF3QXhpc0xhYmVscyhzdGF0ZS5zY2VuYXJpbyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlQmFja2Ryb3AodGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgcHJldlBsb3QgPSB0aGlzLnBsb3RSZWN0O1xuICAgIC8vIEZ1bGwtYmxlZWQgbGl2ZSBhbmltYXRlZCBWb3Jvbm9pIHJhZGFyIGJlaGluZCB0aGUgdGl0bGUgc2NyZWVuXG4gICAgdGhpcy5wbG90UmVjdCA9IHsgeDogMCwgeTogMCwgdzogdGhpcy53aWR0aCwgaDogdGhpcy5oZWlnaHQgfTtcblxuICAgIGNvbnN0IGRlbW9DZW50cm9pZHM6IENlbnRyb2lkW10gPSBbXG4gICAgICB7XG4gICAgICAgIGlkOiAwLFxuICAgICAgICB4OiAwLjI1ICsgTWF0aC5jb3ModGltZSAqIDAuNDUpICogMC4wNSxcbiAgICAgICAgeTogMC4zMiArIE1hdGguc2luKHRpbWUgKiAwLjU1KSAqIDAuMDQsXG4gICAgICAgIHN0YXJ0WDogMCxcbiAgICAgICAgc3RhcnRZOiAwLFxuICAgICAgICB0YXJnZXRYOiAwLFxuICAgICAgICB0YXJnZXRZOiAwLFxuICAgICAgICBjb2xvcjogQ0xVU1RFUl9QQUxFVFRFWzBdLm1haW4sXG4gICAgICAgIHBhc3RlbDogQ0xVU1RFUl9QQUxFVFRFWzBdLnBhc3RlbCxcbiAgICAgICAgdHJhaWw6IFtdLFxuICAgICAgICBhc3NpZ25lZENvdW50OiAwLFxuICAgICAgICBzdGFiaWxpemVkOiBmYWxzZSxcbiAgICAgICAgY2hlY2tBbmltOiAwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6IDEsXG4gICAgICAgIHg6IDAuNzQgKyBNYXRoLnNpbih0aW1lICogMC40KSAqIDAuMDUsXG4gICAgICAgIHk6IDAuMzQgKyBNYXRoLmNvcyh0aW1lICogMC41KSAqIDAuMDUsXG4gICAgICAgIHN0YXJ0WDogMCxcbiAgICAgICAgc3RhcnRZOiAwLFxuICAgICAgICB0YXJnZXRYOiAwLFxuICAgICAgICB0YXJnZXRZOiAwLFxuICAgICAgICBjb2xvcjogQ0xVU1RFUl9QQUxFVFRFWzFdLm1haW4sXG4gICAgICAgIHBhc3RlbDogQ0xVU1RFUl9QQUxFVFRFWzFdLnBhc3RlbCxcbiAgICAgICAgdHJhaWw6IFtdLFxuICAgICAgICBhc3NpZ25lZENvdW50OiAwLFxuICAgICAgICBzdGFiaWxpemVkOiBmYWxzZSxcbiAgICAgICAgY2hlY2tBbmltOiAwLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6IDIsXG4gICAgICAgIHg6IDAuNDYgKyBNYXRoLmNvcyh0aW1lICogMC4zOCArIDEuNSkgKiAwLjA2LFxuICAgICAgICB5OiAwLjc0ICsgTWF0aC5zaW4odGltZSAqIDAuNDggKyAxLjEpICogMC4wNCxcbiAgICAgICAgc3RhcnRYOiAwLFxuICAgICAgICBzdGFydFk6IDAsXG4gICAgICAgIHRhcmdldFg6IDAsXG4gICAgICAgIHRhcmdldFk6IDAsXG4gICAgICAgIGNvbG9yOiBDTFVTVEVSX1BBTEVUVEVbMl0ubWFpbixcbiAgICAgICAgcGFzdGVsOiBDTFVTVEVSX1BBTEVUVEVbMl0ucGFzdGVsLFxuICAgICAgICB0cmFpbDogW10sXG4gICAgICAgIGFzc2lnbmVkQ291bnQ6IDAsXG4gICAgICAgIHN0YWJpbGl6ZWQ6IGZhbHNlLFxuICAgICAgICBjaGVja0FuaW06IDAsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogMyxcbiAgICAgICAgeDogMC44ICsgTWF0aC5zaW4odGltZSAqIDAuMzYgKyAyLjQpICogMC4wNCxcbiAgICAgICAgeTogMC43NiArIE1hdGguY29zKHRpbWUgKiAwLjQ0ICsgMi4wKSAqIDAuMDQsXG4gICAgICAgIHN0YXJ0WDogMCxcbiAgICAgICAgc3RhcnRZOiAwLFxuICAgICAgICB0YXJnZXRYOiAwLFxuICAgICAgICB0YXJnZXRZOiAwLFxuICAgICAgICBjb2xvcjogQ0xVU1RFUl9QQUxFVFRFWzNdLm1haW4sXG4gICAgICAgIHBhc3RlbDogQ0xVU1RFUl9QQUxFVFRFWzNdLnBhc3RlbCxcbiAgICAgICAgdHJhaWw6IFtdLFxuICAgICAgICBhc3NpZ25lZENvdW50OiAwLFxuICAgICAgICBzdGFiaWxpemVkOiBmYWxzZSxcbiAgICAgICAgY2hlY2tBbmltOiAwLFxuICAgICAgfSxcbiAgICBdO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkNGQkY3JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIHRoaXMuZHJhd1Zvcm9ub2lDZWxscyhkZW1vQ2VudHJvaWRzKTtcbiAgICB0aGlzLmRyYXdSYWRhckdyaWQodGltZSk7XG5cbiAgICAvLyBEcmF3IGRlbW8gZG90cyBjb2xvcmVkIGJ5IG5lYXJlc3QgbW92aW5nIGNlbnRyb2lkXG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZGVtb0RvdHMpIHtcbiAgICAgIGxldCBiZXN0ID0gMDtcbiAgICAgIGxldCBiZXN0RCA9IEluZmluaXR5O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkZW1vQ2VudHJvaWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gZC54IC0gZGVtb0NlbnRyb2lkc1tpXS54O1xuICAgICAgICBjb25zdCBkeSA9IGQueSAtIGRlbW9DZW50cm9pZHNbaV0ueTtcbiAgICAgICAgY29uc3QgZGQgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICAgICAgaWYgKGRkIDwgYmVzdEQpIHtcbiAgICAgICAgICBiZXN0RCA9IGRkO1xuICAgICAgICAgIGJlc3QgPSBpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBjb25zdCBwID0gdGhpcy50b1B4KGQueCwgZC55KTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBDTFVTVEVSX1BBTEVUVEVbYmVzdF0ubWFpbjtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgdGhpcy5kcmF3Q2VudHJvaWRzKGRlbW9DZW50cm9pZHMsIHRpbWUpO1xuXG4gICAgdGhpcy5wbG90UmVjdCA9IHByZXZQbG90O1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Vm9yb25vaUNlbGxzKGNlbnRyb2lkczogQ2VudHJvaWRbXSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY2VudHJvaWRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwb2x5ID0gY29tcHV0ZVZvcm9ub2lQb2x5Z29uKGNlbnRyb2lkcywgaSk7XG4gICAgICBpZiAocG9seS5sZW5ndGggPCAzKSBjb250aW51ZTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGsgPSAwOyBrIDwgcG9seS5sZW5ndGg7IGsrKykge1xuICAgICAgICBjb25zdCBwID0gdGhpcy50b1B4KHBvbHlba10ueCwgcG9seVtrXS55KTtcbiAgICAgICAgaWYgKGsgPT09IDApIGN0eC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgICAgICBlbHNlIGN0eC5saW5lVG8ocC54LCBwLnkpO1xuICAgICAgfVxuICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNlbnRyb2lkc1tpXS5wYXN0ZWw7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTUsIDI1NSwgMjU1LCAwLjg4KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMztcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNjUsIDgyLCAxMDQsIDAuMjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JhZGFyR3JpZCh0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCByID0gdGhpcy5wbG90UmVjdDtcbiAgICBjb25zdCBjeCA9IHIueCArIHIudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHIueSArIHIuaCAqIDAuNTtcbiAgICBjb25zdCBtYXhSID0gTWF0aC5taW4oci53LCByLmgpICogMC40NjtcblxuICAgIC8vIFN1YnRsZSBvcnRob2dvbmFsIGNvb3JkaW5hdGUgZ3JpZFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoOTIsIDEwOCwgMTI4LCAwLjExKSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3Qgc3RlcHMgPSA0O1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgZ3ggPSByLnggKyAoci53ICogaSkgLyBzdGVwcztcbiAgICAgIGNvbnN0IGd5ID0gci55ICsgKHIuaCAqIGkpIC8gc3RlcHM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGd4LCByLnkpO1xuICAgICAgY3R4LmxpbmVUbyhneCwgci55ICsgci5oKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhyLngsIGd5KTtcbiAgICAgIGN0eC5saW5lVG8oci54ICsgci53LCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ29uY2VudHJpYyByYWRhciByaW5nc1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNl0pO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcyLCAxMDIsIDEzMiwgMC4xNyknO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDw9IDM7IGkrKykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIChtYXhSICogaSkgLyAzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBHZW50bGUgcm90YXRpbmcgcmFkYXIgc3dlZXAgaGlnaGxpZ2h0XG4gICAgY29uc3Qgc3dlZXBBbmdsZSA9ICh0aW1lICogMC4zNSkgJSAoTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGN4LCBjeSk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIG1heFIsIHN3ZWVwQW5nbGUgLSAwLjE4LCBzd2VlcEFuZ2xlKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDYyLCAxNDYsIDIxNCwgMC4wNDUpJztcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQ2VudGVyIGNyb3NzaGFpclxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcyLCAxMDIsIDEzMiwgMC4yMiknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3ggLSA3LCBjeSk7XG4gICAgY3R4LmxpbmVUbyhjeCArIDcsIGN5KTtcbiAgICBjdHgubW92ZVRvKGN4LCBjeSAtIDcpO1xuICAgIGN0eC5saW5lVG8oY3gsIGN5ICsgNyk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEZW5zaXR5Q29ubmVjdGlvbnMocG9pbnRzOiBEYXRhUG9pbnRbXSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IGVwc1NxID0gMC4wOTggKiAwLjA5ODtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9pbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gcG9pbnRzW2ldO1xuICAgICAgaWYgKGEuY2x1c3RlciA8IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcGEgPSB0aGlzLnRvUHgoYS54LCBhLnkpO1xuICAgICAgY29uc3QgY29sID0gQ0xVU1RFUl9QQUxFVFRFW2EuY2x1c3RlciAlIENMVVNURVJfUEFMRVRURS5sZW5ndGhdO1xuICAgICAgZm9yIChsZXQgaiA9IGkgKyAxOyBqIDwgcG9pbnRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgIGNvbnN0IGIgPSBwb2ludHNbal07XG4gICAgICAgIGlmIChiLmNsdXN0ZXIgIT09IGEuY2x1c3RlcikgY29udGludWU7XG4gICAgICAgIGNvbnN0IGR4ID0gYS54IC0gYi54O1xuICAgICAgICBjb25zdCBkeSA9IGEueSAtIGIueTtcbiAgICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5IDw9IGVwc1NxKSB7XG4gICAgICAgICAgY29uc3QgcGIgPSB0aGlzLnRvUHgoYi54LCBiLnkpO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbC5tYWluO1xuICAgICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuMzg7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5tb3ZlVG8ocGEueCwgcGEueSk7XG4gICAgICAgICAgY3R4LmxpbmVUbyhwYi54LCBwYi55KTtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RldGhlcnMoXG4gICAgcG9pbnRzOiBEYXRhUG9pbnRbXSxcbiAgICBjZW50cm9pZHM6IENlbnRyb2lkW10sXG4gICAgb3V0bGllckluZm86IE91dGxpZXJJbmZvIHwgbnVsbCxcbiAgICB0aW1lOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBwIG9mIHBvaW50cykge1xuICAgICAgaWYgKHAuY2x1c3RlciA8IDAgfHwgcC5jbHVzdGVyID49IGNlbnRyb2lkcy5sZW5ndGgpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYyA9IGNlbnRyb2lkc1twLmNsdXN0ZXJdO1xuICAgICAgY29uc3QgcHAgPSB0aGlzLnRvUHgocC54LCBwLnkpO1xuICAgICAgY29uc3QgY3AgPSB0aGlzLnRvUHgoYy54LCBjLnkpO1xuXG4gICAgICBjb25zdCBpc091dGxpZXJUZXRoZXIgPSBvdXRsaWVySW5mbyAmJiBvdXRsaWVySW5mby5wb2ludElkID09PSBwLmlkO1xuICAgICAgaWYgKGlzT3V0bGllclRldGhlcikge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc2V0TGluZURhc2goWzYsIDRdKTtcbiAgICAgICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXRpbWUgKiAyODtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNFMDQ4NUEnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocHAueCwgcHAueSk7XG4gICAgICAgIGN0eC5saW5lVG8oY3AueCwgY3AueSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBTbWFsbCBcIk9VVExJRVIgUFVMTFwiIHBpbGwgbmVhciBtaWRwb2ludFxuICAgICAgICBjb25zdCBteCA9IChwcC54ICsgY3AueCkgKiAwLjU7XG4gICAgICAgIGNvbnN0IG15ID0gKHBwLnkgKyBjcC55KSAqIDAuNTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRTA0ODVBJztcbiAgICAgICAgdGhpcy5yb3VuZFJlY3RQYXRoKG14IC0gNDgsIG15IC0gMTEsIDk2LCAyMiwgMTEpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgICBjdHguZm9udCA9ICdib2xkIDEwcHggXCJWYXJlbGFSb3VuZFwiLCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dCgnT1VUTElFUiBQVUxMIScsIG14LCBteSArIDAuNSk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjLmNvbG9yO1xuICAgICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjIyO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8ocHAueCwgcHAueSk7XG4gICAgICAgIGN0eC5saW5lVG8oY3AueCwgY3AueSk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NlbnRyb2lkVHJhaWxzKGNlbnRyb2lkczogQ2VudHJvaWRbXSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgZm9yIChjb25zdCBjIG9mIGNlbnRyb2lkcykge1xuICAgICAgaWYgKGMudHJhaWwubGVuZ3RoIDwgMikgY29udGludWU7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGMudHJhaWwubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMudG9QeChjLnRyYWlsW2ldLngsIGMudHJhaWxbaV0ueSk7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHAueCwgcC55KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHAueCwgcC55KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGN1ciA9IHRoaXMudG9QeChjLngsIGMueSk7XG4gICAgICBjdHgubGluZVRvKGN1ci54LCBjdXIueSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjLmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC41O1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNF0pO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBHaG9zdCBtYXJrZXJzIGF0IGVhcmxpZXIgdHJhaWwgcG9pbnRzXG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjLnRyYWlsLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHAgPSB0aGlzLnRvUHgoYy50cmFpbFtpXS54LCBjLnRyYWlsW2ldLnkpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocC54LCBwLnksIDMuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gYy5jb2xvcjtcbiAgICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC4zNTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RhdGFQb2ludHMoXG4gICAgcG9pbnRzOiBEYXRhUG9pbnRbXSxcbiAgICBvdXRsaWVySW5mbzogT3V0bGllckluZm8gfCBudWxsLFxuICAgIHRpbWU6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgZm9yIChjb25zdCBwIG9mIHBvaW50cykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy50b1B4KHAueCwgcC55KTtcbiAgICAgIGNvbnN0IHNjYWxlID0gdGhpcy5lYXNlT3V0QmFjayhNYXRoLm1pbigxLCBwLnNwYXduQW5pbSkpO1xuICAgICAgY29uc3QgYmFzZVIgPSBwLmlzT3V0bGllciA/IDguNSA6IDc7XG4gICAgICBjb25zdCByYWRpdXMgPSBNYXRoLm1heCgxLCBiYXNlUiAqIHNjYWxlKTtcblxuICAgICAgY29uc3QgaXNGbGFnZ2VkT3V0bGllciA9XG4gICAgICAgIHAuaXNPdXRsaWVyIHx8IChvdXRsaWVySW5mbyAmJiBvdXRsaWVySW5mby5wb2ludElkID09PSBwLmlkKTtcblxuICAgICAgaWYgKGlzRmxhZ2dlZE91dGxpZXIpIHtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgTWF0aC5zaW4odGltZSAqIDUgKyBwLnB1bHNlUGhhc2UpICogMC4yO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCByYWRpdXMgKiAxLjc1ICogcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIyNCwgNzIsIDkwLCAwLjIyKSc7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocG9zLngsIHBvcy55LCByYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGlmIChwLmNsdXN0ZXIgPj0gMCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gQ0xVU1RFUl9QQUxFVFRFW3AuY2x1c3RlciAlIENMVVNURVJfUEFMRVRURS5sZW5ndGhdLm1haW47XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM3MzgyOTUnOyAvLyBVbmxhYmVsbGVkIG5ldXRyYWwgc2xhdGVcbiAgICAgIH1cbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzRmxhZ2dlZE91dGxpZXIgPyAnI0UwNDg1QScgOiAnI0ZGRkZGRic7XG4gICAgICBjdHgubGluZVdpZHRoID0gaXNGbGFnZ2VkT3V0bGllciA/IDIuNSA6IDI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2VudHJvaWRzKGNlbnRyb2lkczogQ2VudHJvaWRbXSwgdGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgZm9yIChjb25zdCBjIG9mIGNlbnRyb2lkcykge1xuICAgICAgY29uc3QgcCA9IHRoaXMudG9QeChjLngsIGMueSk7XG4gICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aW1lICogMy41ICsgYy5pZCkgKiAwLjA2O1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZShwLngsIHAueSk7XG5cbiAgICAgIC8vIFNvZnQgb3V0ZXIgaGFsb1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCAxOCAqIHB1bHNlLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMzUsIDQ4LCA2NiwgMC4xOCknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgIGN0eC5zaGFkb3dPZmZzZXRZID0gMztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjdHguc2hhZG93T2Zmc2V0WSA9IDA7XG5cbiAgICAgIC8vIENvbG9yZWQgcmluZ1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMuNTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGMuY29sb3I7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIC8vIDUtcG9pbnQgc3RhciBpbnNpZGUgY2VudHJvaWRcbiAgICAgIHRoaXMuZHJhd1N0YXIoY3R4LCAwLCAwLCA1LCAxMCwgNC44KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjLmNvbG9yO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgLy8gTGFiZWwgcGlsbCBiZWxvdyBjZW50cm9pZFxuICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxMHB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMyQjNBNEUnO1xuICAgICAgY3R4LmZpbGxUZXh0KGBDJHtjLmlkICsgMX1gLCAwLCAyNik7XG5cbiAgICAgIC8vIEdyZWVuIGNoZWNrbWFyayBiYWRnZSB1cG9uIHN0YWJpbGl6YXRpb25cbiAgICAgIGlmIChjLnN0YWJpbGl6ZWQgJiYgYy5jaGVja0FuaW0gPiAwLjAxKSB7XG4gICAgICAgIGNvbnN0IHMgPSB0aGlzLmVhc2VPdXRCYWNrKE1hdGgubWluKDEsIGMuY2hlY2tBbmltKSk7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC50cmFuc2xhdGUoMTQsIC0xNCk7XG4gICAgICAgIGN0eC5zY2FsZShzLCBzKTtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDAsIDAsIDEwLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzI1QTg2RSc7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjRkZGRkZGJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgICAvLyBDcmlzcCB3aGl0ZSBjaGVja21hcmtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKC00LjIsIDAuNCk7XG4gICAgICAgIGN0eC5saW5lVG8oLTEuMiwgMy42KTtcbiAgICAgICAgY3R4LmxpbmVUbyg0LjYsIC0zLjIpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuXG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NwYXJrbGVzKHNwYXJrbGVzOiBTcGFya2xlW10pOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBmb3IgKGNvbnN0IHMgb2Ygc3BhcmtsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHMubGlmZSAvIHMubWF4TGlmZSk7XG4gICAgICBjb25zdCBwID0gdGhpcy50b1B4KHMueCwgcy55KTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgIGN0eC5yb3RhdGUocy5yb3RhdGlvbik7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIHRoaXMuZHJhd1N0YXIoY3R4LCAwLCAwLCA0LCBzLnNpemUsIHMuc2l6ZSAqIDAuMzYpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHMuY29sb3I7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdBeGlzTGFiZWxzKHNjZW5hcmlvOiBTY2VuYXJpb0NvbmZpZyk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHIgPSB0aGlzLnBsb3RSZWN0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLndpZHRoIDwgNDYwO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM0QjVCNzAnO1xuICAgIGN0eC5mb250ID0gY29tcGFjdFxuICAgICAgPyAnYm9sZCAxMXB4IFwiVmFyZWxhUm91bmRcIiwgc2Fucy1zZXJpZidcbiAgICAgIDogJ2JvbGQgMTNweCBcIlZhcmVsYVJvdW5kXCIsIHNhbnMtc2VyaWYnO1xuXG4gICAgLy8gWC1BeGlzIGxhYmVsIGNlbnRlcmVkIGF0IGJvdHRvbVxuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KHNjZW5hcmlvLnhBeGlzTGFiZWwsIHIueCArIHIudyAqIDAuNSwgci55ICsgci5oICsgKGNvbXBhY3QgPyAyMiA6IDI4KSk7XG5cbiAgICAvLyBYIHJhbmdlIG1pbi9tYXhcbiAgICBjdHguZm9udCA9ICcxMXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNzM4Mjk1JztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dChzY2VuYXJpby54UmFuZ2VbMF0sIHIueCArIDQsIHIueSArIHIuaCArIChjb21wYWN0ID8gMTIgOiAxNikpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsVGV4dChzY2VuYXJpby54UmFuZ2VbMV0sIHIueCArIHIudyAtIDQsIHIueSArIHIuaCArIChjb21wYWN0ID8gMTIgOiAxNikpO1xuXG4gICAgLy8gWS1BeGlzIGxhYmVsIHJvdGF0ZWQgb24gbGVmdFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZShjb21wYWN0ID8gMTQgOiAxOCwgci55ICsgci5oICogMC41KTtcbiAgICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gICAgY3R4LmZvbnQgPSBjb21wYWN0XG4gICAgICA/ICdib2xkIDExcHggXCJWYXJlbGFSb3VuZFwiLCBzYW5zLXNlcmlmJ1xuICAgICAgOiAnYm9sZCAxM3B4IFwiVmFyZWxhUm91bmRcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNEI1QjcwJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChzY2VuYXJpby55QXhpc0xhYmVsLCAwLCAwKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0YXIoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgY3g6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIHNwaWtlczogbnVtYmVyLFxuICAgIG91dGVyUjogbnVtYmVyLFxuICAgIGlubmVyUjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBsZXQgcm90ID0gKE1hdGguUEkgLyAyKSAqIDM7XG4gICAgY29uc3Qgc3RlcCA9IE1hdGguUEkgLyBzcGlrZXM7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oY3gsIGN5IC0gb3V0ZXJSKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNwaWtlczsgaSsrKSB7XG4gICAgICBjdHgubGluZVRvKGN4ICsgTWF0aC5jb3Mocm90KSAqIG91dGVyUiwgY3kgKyBNYXRoLnNpbihyb3QpICogb3V0ZXJSKTtcbiAgICAgIHJvdCArPSBzdGVwO1xuICAgICAgY3R4LmxpbmVUbyhjeCArIE1hdGguY29zKHJvdCkgKiBpbm5lclIsIGN5ICsgTWF0aC5zaW4ocm90KSAqIGlubmVyUik7XG4gICAgICByb3QgKz0gc3RlcDtcbiAgICB9XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3RQYXRoKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByYWRpdXM6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgciA9IE1hdGgubWluKHJhZGl1cywgdyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByKTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHkgKyBoLCB4LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHIpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZWFzZU91dEJhY2sodDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCBjMSA9IDEuNzAxNTg7XG4gICAgY29uc3QgYzMgPSBjMSArIDE7XG4gICAgcmV0dXJuIDEgKyBjMyAqIE1hdGgucG93KHQgLSAxLCAzKSArIGMxICogTWF0aC5wb3codCAtIDEsIDIpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgY29tcHV0ZUVsYm93Q3VydmUsIGVzdGltYXRlRWxib3dLIH0gZnJvbSAnLi9jbHVzdGVyaW5nJztcbmltcG9ydCB7IENPTkNFUFRTLCBDT1JFX1NDRU5BUklPX0lEUywgU0NFTkFSSU9TIH0gZnJvbSAnLi9zY2VuYXJpb3MnO1xuaW1wb3J0IHR5cGUge1xuICBBbGdvcml0aG1Nb2RlLFxuICBDbHVzdGVyUGhhc2UsXG4gIENvbmNlcHRJZCxcbiAgRGF0YVBvaW50LFxuICBFbGJvd0VudHJ5LFxuICBTY2VuYXJpb0NvbmZpZyxcbiAgU2NlbmFyaW9JZCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RTY2VuYXJpbzogKGlkOiBTY2VuYXJpb0lkKSA9PiB2b2lkO1xuICBvbkNoYW5nZUs6IChkZWx0YTogbnVtYmVyKSA9PiB2b2lkO1xuICBvblNldEtEaXJlY3Q6IChrOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uSW5pdENlbnRyb2lkczogKCkgPT4gdm9pZDtcbiAgb25TdGVwOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZUF1dG86ICgpID0+IHZvaWQ7XG4gIG9uUnVuRGVuc2l0eTogKCkgPT4gdm9pZDtcbiAgb25SZXNldDogKCkgPT4gdm9pZDtcbiAgb25TZXRUb29sOiAodG9vbDogJ2RvdCcgfCAnb3V0bGllcicpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlVm9yb25vaTogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5FbGJvdzogKCkgPT4gdm9pZDtcbiAgb25PcGVuQ2VydGlmaWNhdGU6ICgpID0+IHZvaWQ7XG4gIG9uRGlzbWlzc0NvbmNlcHQ6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJVSSB7XG4gIHByaXZhdGUgY2I6IFVJQ2FsbGJhY2tzO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgYXBwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQtZ2FtZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRhYnNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2VuYXJpby10YWJzJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ2VydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2VydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG1pc3Npb25UaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLXRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWlzc2lvbkdvYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1nb2FsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWlzc2lvblN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLXN0YXR1cycpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUga0Rpc3BsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnay1kaXNwbGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3B0aW1hbEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3B0aW1hbC1oaW50JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kZVBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kZS1waWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdm9yb25vaUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Zvcm9ub2ktbGFiZWwnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGJ0bktNaW51cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tay1taW51cycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bktQbHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1rLXBsdXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5FbGJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZWxib3cnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Jbml0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1pbml0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RlcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RlcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkF1dG8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWF1dG8nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5EZW5zaXR5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1kZW5zaXR5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVG9vbERvdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG9vbC1kb3QnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Ub29sT3V0bGllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG9vbC1vdXRsaWVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVG9nZ2xlVm9yb25vaSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdG9nZ2xlLXZvcm9ub2knKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHN0YXREb3RzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZG90cycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRJdGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtaXRlcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRJbmVydGlhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtaW5lcnRpYScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgLy8gTW9kYWxzXG4gIHByaXZhdGUgd2l6YXJkTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLW1vZGFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLWJhZGdlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLXRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd2l6YXJkU3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtc3VtbWFyeScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdpemFyZERldGFpbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLWRldGFpbHMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXphcmRSZWFsd29ybGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLXJlYWx3b3JsZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bldpemFyZE9rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi13aXphcmQtb2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsYm93TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZWxib3ctbW9kYWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbGJvd0NhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbGJvdy1jaGFydC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBlbGJvd0tSb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZWxib3ctay1yb3cnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5FbGJvd0Nsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1lbGJvdy1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5R3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1ncmlkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnlDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNlcnRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjZXJ0LW1vZGFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2VydFN0YXR1c1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2VydC1zdGF0dXMtdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNlcnRTa2lsbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2VydC1za2lsbHMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjZXJ0TWV0YSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjZXJ0LW1ldGEnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DZXJ0UHJpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNlcnQtcHJpbnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DZXJ0Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNlcnQtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcblxuICBwcml2YXRlIGVsYm93RW50cmllczogRWxib3dFbnRyeVtdID0gW107XG4gIHByaXZhdGUgZWxib3dPcHRpbWFsSyA9IDI7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5idWlsZFNjZW5hcmlvVGFicygpO1xuICAgIHRoaXMuYnVpbGRHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNjZW5hcmlvVGFicygpOiB2b2lkIHtcbiAgICB0aGlzLnRhYnNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IHMgb2YgU0NFTkFSSU9TKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAndGFiLWJ0bic7XG4gICAgICBidG4uZGF0YXNldC5zY2VuYXJpbyA9IHMuaWQ7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBzLnNob3J0TmFtZTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TZWxlY3RTY2VuYXJpbyhzLmlkKSk7XG4gICAgICB0aGlzLnRhYnNFbC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5R3JpZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNhcmQgb2YgT2JqZWN0LnZhbHVlcyhDT05DRVBUUykpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1jYXJkJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke2NhcmQudGl0bGV9PC9zdHJvbmc+PHNwYW4+JHtjYXJkLmJhZGdlfTwvc3Bhbj5gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuc2hvd0NvbmNlcHQoY2FyZC5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZ2xvc3NhcnlHcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnRHYW1lKCkpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy50aXRsZU92ZXJsYXkpIHRoaXMuY2Iub25TdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuS01pbnVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNoYW5nZUsoLTEpKTtcbiAgICB0aGlzLmJ0bktQbHVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkNoYW5nZUsoMSkpO1xuICAgIHRoaXMuYnRuRWxib3cuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uT3BlbkVsYm93KCkpO1xuICAgIHRoaXMuYnRuSW5pdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Jbml0Q2VudHJvaWRzKCkpO1xuICAgIHRoaXMuYnRuU3RlcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25TdGVwKCkpO1xuICAgIHRoaXMuYnRuQXV0by5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVBdXRvKCkpO1xuICAgIHRoaXMuYnRuRGVuc2l0eS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25SdW5EZW5zaXR5KCkpO1xuICAgIHRoaXMuYnRuUmVzZXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uUmVzZXQoKSk7XG5cbiAgICB0aGlzLmJ0blRvb2xEb3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2V0VG9vbCgnZG90JykpO1xuICAgIHRoaXMuYnRuVG9vbE91dGxpZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU2V0VG9vbCgnb3V0bGllcicpKTtcbiAgICB0aGlzLmJ0blRvZ2dsZVZvcm9ub2kuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlVm9yb25vaSgpKTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnVwZGF0ZU1vZGFsU3RhdGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bkdsb3NzYXJ5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnVwZGF0ZU1vZGFsU3RhdGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ2VydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25PcGVuQ2VydGlmaWNhdGUoKSk7XG4gICAgdGhpcy5idG5DZXJ0Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNlcnRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudXBkYXRlTW9kYWxTdGF0ZSgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuQ2VydFByaW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgd2luZG93LnByaW50KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bldpemFyZE9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy53aXphcmRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudXBkYXRlTW9kYWxTdGF0ZSgpO1xuICAgICAgdGhpcy5jYi5vbkRpc21pc3NDb25jZXB0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5FbGJvd0Nsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbGJvd01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51cGRhdGVNb2RhbFN0YXRlKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU1vZGFsU3RhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgYW55T3BlbiA9XG4gICAgICAhdGhpcy53aXphcmRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8XG4gICAgICAhdGhpcy5lbGJvd01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMuY2VydE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gICAgdGhpcy5hcHBFbC5jbGFzc0xpc3QudG9nZ2xlKCdtb2RhbC1vcGVuJywgYW55T3Blbik7XG4gIH1cblxuICBoaWRlVGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5hcHBFbC5jbGFzc0xpc3QucmVtb3ZlKCd0aXRsZS1tb2RlJyk7XG4gIH1cblxuICBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5hcHBFbC5jbGFzc0xpc3QuYWRkKCd0aXRsZS1tb2RlJyk7XG4gIH1cblxuICBkaXNtaXNzQWxsTW9kYWxzKCk6IHZvaWQge1xuICAgIHRoaXMud2l6YXJkTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbGJvd01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNlcnRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVwZGF0ZU1vZGFsU3RhdGUoKTtcbiAgfVxuXG4gIHNob3dDb25jZXB0KGlkOiBDb25jZXB0SWQpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkID0gQ09OQ0VQVFNbaWRdO1xuICAgIHRoaXMud2l6YXJkQmFkZ2UudGV4dENvbnRlbnQgPSBjYXJkLmJhZGdlO1xuICAgIHRoaXMud2l6YXJkVGl0bGUudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIHRoaXMud2l6YXJkU3VtbWFyeS50ZXh0Q29udGVudCA9IGNhcmQuc3VtbWFyeTtcbiAgICB0aGlzLndpemFyZERldGFpbHMudGV4dENvbnRlbnQgPSBjYXJkLmRldGFpbHM7XG4gICAgdGhpcy53aXphcmRSZWFsd29ybGQudGV4dENvbnRlbnQgPSBjYXJkLnJlYWxXb3JsZDtcbiAgICB0aGlzLndpemFyZE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMudXBkYXRlTW9kYWxTdGF0ZSgpO1xuICB9XG5cbiAgb3BlbkVsYm93Q2hhcnQocG9pbnRzOiBEYXRhUG9pbnRbXSwgY3VycmVudEs6IG51bWJlciwgc2NlbmFyaW9PcHRpbWFsSzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGJvd0VudHJpZXMgPSBjb21wdXRlRWxib3dDdXJ2ZShwb2ludHMsIDYpO1xuICAgIHRoaXMuZWxib3dPcHRpbWFsSyA9XG4gICAgICBzY2VuYXJpb09wdGltYWxLID4gMCA/IHNjZW5hcmlvT3B0aW1hbEsgOiBlc3RpbWF0ZUVsYm93Syh0aGlzLmVsYm93RW50cmllcyk7XG4gICAgdGhpcy5yZW5kZXJFbGJvd0NoYXJ0KGN1cnJlbnRLKTtcbiAgICB0aGlzLnJlbmRlckVsYm93Q2hpcHMoY3VycmVudEspO1xuICAgIHRoaXMuZWxib3dNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVwZGF0ZU1vZGFsU3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRWxib3dDaGlwcyhzZWxlY3RlZEs6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxib3dLUm93LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgZW50cnkgb2YgdGhpcy5lbGJvd0VudHJpZXMpIHtcbiAgICAgIGNvbnN0IGNoaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gJ2VsYm93LWstY2hpcCc7XG4gICAgICBpZiAoZW50cnkuayA9PT0gdGhpcy5lbGJvd09wdGltYWxLKSBjaGlwLmNsYXNzTGlzdC5hZGQoJ29wdGltYWwnKTtcbiAgICAgIGlmIChlbnRyeS5rID09PSBzZWxlY3RlZEspIGNoaXAuY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgIGNoaXAudGV4dENvbnRlbnQgPVxuICAgICAgICBlbnRyeS5rID09PSB0aGlzLmVsYm93T3B0aW1hbEsgPyBgSz0ke2VudHJ5Lmt9IFx1MjYwNWAgOiBgSz0ke2VudHJ5Lmt9YDtcbiAgICAgIGNoaXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25TZXRLRGlyZWN0KGVudHJ5LmspO1xuICAgICAgICB0aGlzLnJlbmRlckVsYm93Q2hhcnQoZW50cnkuayk7XG4gICAgICAgIHRoaXMucmVuZGVyRWxib3dDaGlwcyhlbnRyeS5rKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5lbGJvd0tSb3cuYXBwZW5kQ2hpbGQoY2hpcCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJFbGJvd0NoYXJ0KHNlbGVjdGVkSzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2FudmFzID0gdGhpcy5lbGJvd0NhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuXG4gICAgY29uc3QgdyA9IGNhbnZhcy53aWR0aDtcbiAgICBjb25zdCBoID0gY2FudmFzLmhlaWdodDtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgY29uc3QgcGFkTCA9IDUwO1xuICAgIGNvbnN0IHBhZFIgPSAyNDtcbiAgICBjb25zdCBwYWRUID0gMjY7XG4gICAgY29uc3QgcGFkQiA9IDQyO1xuICAgIGNvbnN0IHBsb3RXID0gdyAtIHBhZEwgLSBwYWRSO1xuICAgIGNvbnN0IHBsb3RIID0gaCAtIHBhZFQgLSBwYWRCO1xuXG4gICAgLy8gQXhlc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjQzlDMUIwJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRMLCBwYWRUKTtcbiAgICBjdHgubGluZVRvKHBhZEwsIGggLSBwYWRCKTtcbiAgICBjdHgubGluZVRvKHcgLSBwYWRSLCBoIC0gcGFkQik7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNUI2QjgwJztcbiAgICBjdHguZm9udCA9ICdib2xkIDExcHggXCJWYXJlbGFSb3VuZFwiLCBzYW5zLXNlcmlmJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LmZpbGxUZXh0KCdOdW1iZXIgb2YgQ2x1c3RlcnMgKEspJywgcGFkTCArIHBsb3RXICogMC41LCBoIC0gOCk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoMTUsIHBhZFQgKyBwbG90SCAqIDAuNSk7XG4gICAgY3R4LnJvdGF0ZSgtTWF0aC5QSSAvIDIpO1xuICAgIGN0eC5maWxsVGV4dCgnSW5lcnRpYSAoV0NTUyknLCAwLCAwKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgaWYgKHRoaXMuZWxib3dFbnRyaWVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gICAgY29uc3QgbWF4SW5lcnRpYSA9IE1hdGgubWF4KDEsIC4uLnRoaXMuZWxib3dFbnRyaWVzLm1hcCgoZSkgPT4gZS5pbmVydGlhKSk7XG4gICAgY29uc3QgbWF4SyA9IE1hdGgubWF4KDIsIHRoaXMuZWxib3dFbnRyaWVzW3RoaXMuZWxib3dFbnRyaWVzLmxlbmd0aCAtIDFdLmspO1xuXG4gICAgY29uc3QgZ2V0UHQgPSAoZTogRWxib3dFbnRyeSkgPT4gKHtcbiAgICAgIHg6IHBhZEwgKyAoKGUuayAtIDEpIC8gKG1heEsgLSAxKSkgKiBwbG90VyxcbiAgICAgIHk6IHBhZFQgKyAoMSAtIGUuaW5lcnRpYSAvIChtYXhJbmVydGlhICogMS4xKSkgKiBwbG90SCxcbiAgICB9KTtcblxuICAgIC8vIEhvcml6b250YWwgZ3JpZCBsaW5lc1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDkxLCAxMDcsIDEyOCwgMC4xNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDw9IDM7IGkrKykge1xuICAgICAgY29uc3QgZ3kgPSBwYWRUICsgKHBsb3RIICogaSkgLyA0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhwYWRMLCBneSk7XG4gICAgICBjdHgubGluZVRvKHcgLSBwYWRSLCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQ3VydmUgbGluZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmVsYm93RW50cmllcy5mb3JFYWNoKChlLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHAgPSBnZXRQdChlKTtcbiAgICAgIGlmIChpZHggPT09IDApIGN0eC5tb3ZlVG8ocC54LCBwLnkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHAueCwgcC55KTtcbiAgICB9KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzNFOTJENic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUG9pbnRzICYgRWxib3cgQ2FsbG91dFxuICAgIGZvciAoY29uc3QgZSBvZiB0aGlzLmVsYm93RW50cmllcykge1xuICAgICAgY29uc3QgcCA9IGdldFB0KGUpO1xuICAgICAgY29uc3QgaXNPcHRpbWFsID0gZS5rID09PSB0aGlzLmVsYm93T3B0aW1hbEs7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gZS5rID09PSBzZWxlY3RlZEs7XG5cbiAgICAgIGlmIChpc09wdGltYWwpIHtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKHAueCwgcC55LCAxMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoNDcsIDE2OCwgMTI4LCAwLjIyKSc7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIGlzU2VsZWN0ZWQgPyA3LjUgOiA2LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNTZWxlY3RlZCA/ICcjM0U5MkQ2JyA6IGlzT3B0aW1hbCA/ICcjMkZBODgwJyA6ICcjRkZGRkZGJztcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc1NlbGVjdGVkID8gJyMyNTMzNDcnIDogaXNPcHRpbWFsID8gJyMxQzc4NTknIDogJyMzRTkyRDYnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gSyB0aWNrIGxhYmVsXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMyNTMzNDcnO1xuICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxMXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHguZmlsbFRleHQoYEs9JHtlLmt9YCwgcC54LCBoIC0gcGFkQiArIDE1KTtcblxuICAgICAgaWYgKGlzT3B0aW1hbCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMxRTg1NjInO1xuICAgICAgICBjdHguZm9udCA9ICdib2xkIDExcHggXCJWYXJlbGFSb3VuZFwiLCBzYW5zLXNlcmlmJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KCdFbGJvdyBcdTI2MDUnLCBwLngsIHAueSAtIDE2KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBvcGVuQ2VydGlmaWNhdGUoXG4gICAgY29tcGxldGVkU2NlbmFyaW9zOiBTY2VuYXJpb0lkW10sXG4gICAgc2NvcmU6IG51bWJlcixcbiAgICB1bmxvY2tlZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdG90YWxDb3JlID0gQ09SRV9TQ0VOQVJJT19JRFMubGVuZ3RoO1xuICAgIGNvbnN0IGRvbmVDb3JlID0gQ09SRV9TQ0VOQVJJT19JRFMuZmlsdGVyKChpZCkgPT5cbiAgICAgIGNvbXBsZXRlZFNjZW5hcmlvcy5pbmNsdWRlcyhpZCksXG4gICAgKS5sZW5ndGg7XG5cbiAgICBpZiAodW5sb2NrZWQpIHtcbiAgICAgIHRoaXMuY2VydFN0YXR1c1RleHQudGV4dENvbnRlbnQgPVxuICAgICAgICAnT2ZmaWNpYWwgUmVjb2duaXRpb246IFlvdSBtYXN0ZXJlZCBVbnN1cGVydmlzZWQgQ2x1c3RlcmluZywgdGhlIEVsYm93IE1ldGhvZCwgT3V0bGllciBEZXRlY3Rpb24sIGFuZCBEZW5zaXR5IENsdXN0ZXJpbmchJztcbiAgICAgIHRoaXMuYnRuQ2VydFByaW50LmRpc2FibGVkID0gZmFsc2U7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2VydFN0YXR1c1RleHQudGV4dENvbnRlbnQgPSBgQ29tcGxldGUgYWxsICR7dG90YWxDb3JlfSBjb3JlIGNoYWxsZW5nZXMgKCR7ZG9uZUNvcmV9LyR7dG90YWxDb3JlfSBkb25lKSB0byB1bmxvY2sgeW91ciBwcmludGFibGUgY2VydGlmaWNhdGUhYDtcbiAgICAgIHRoaXMuYnRuQ2VydFByaW50LmRpc2FibGVkID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBjb25zdCBza2lsbHM6IEFycmF5PHsgaWQ6IFNjZW5hcmlvSWQ7IGxhYmVsOiBzdHJpbmcgfT4gPSBbXG4gICAgICB7IGlkOiAndHV0b3JpYWwnLCBsYWJlbDogJ0stTWVhbnMgQmFzaWNzJyB9LFxuICAgICAgeyBpZDogJ2N1c3RvbWVycycsIGxhYmVsOiAnQ3VzdG9tZXIgU2VnbWVudGF0aW9uJyB9LFxuICAgICAgeyBpZDogJ2dhbGF4aWVzJywgbGFiZWw6ICdFbGJvdyBNZXRob2QgKE9wdGltYWwgSyknIH0sXG4gICAgICB7IGlkOiAnbXVzaWMnLCBsYWJlbDogJ0F1ZGlvIEZlYXR1cmUgQ2x1c3RlcmluZycgfSxcbiAgICAgIHsgaWQ6ICdyaW5ncycsIGxhYmVsOiAnRGVuc2l0eSB2cy4gSy1NZWFucycgfSxcbiAgICBdO1xuXG4gICAgdGhpcy5jZXJ0U2tpbGxzLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qgc2sgb2Ygc2tpbGxzKSB7XG4gICAgICBjb25zdCBwaWxsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgcGlsbC5jbGFzc05hbWUgPSAnY2VydC1za2lsbC1waWxsJztcbiAgICAgIGNvbnN0IGlzRG9uZSA9IGNvbXBsZXRlZFNjZW5hcmlvcy5pbmNsdWRlcyhzay5pZCk7XG4gICAgICBwaWxsLnRleHRDb250ZW50ID0gaXNEb25lID8gYFx1MjcxMyAke3NrLmxhYmVsfWAgOiBgXHUyNUNCICR7c2subGFiZWx9YDtcbiAgICAgIGlmICghaXNEb25lKSB7XG4gICAgICAgIHBpbGwuc3R5bGUuYmFja2dyb3VuZCA9ICcjRjNFRkU2JztcbiAgICAgICAgcGlsbC5zdHlsZS5ib3JkZXJDb2xvciA9ICcjREZEOEM4JztcbiAgICAgICAgcGlsbC5zdHlsZS5jb2xvciA9ICcjN0E4Njk2JztcbiAgICAgIH1cbiAgICAgIHRoaXMuY2VydFNraWxscy5hcHBlbmRDaGlsZChwaWxsKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b2RheSA9IG5ldyBEYXRlKCkudG9Mb2NhbGVEYXRlU3RyaW5nKCdlbi1VUycsIHtcbiAgICAgIHllYXI6ICdudW1lcmljJyxcbiAgICAgIG1vbnRoOiAnc2hvcnQnLFxuICAgICAgZGF5OiAnbnVtZXJpYycsXG4gICAgfSk7XG4gICAgdGhpcy5jZXJ0TWV0YS50ZXh0Q29udGVudCA9IGBMYWIgU2NvcmU6ICR7c2NvcmV9IHB0cyAgXHUyMDIyICBJc3N1ZWQ6ICR7dG9kYXl9YDtcbiAgICB0aGlzLmNlcnRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVwZGF0ZU1vZGFsU3RhdGUoKTtcbiAgfVxuXG4gIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0RWwudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgfSwgMzAwMCk7XG4gIH1cblxuICBzeW5jU3RhdGUocGFyYW1zOiB7XG4gICAgc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnO1xuICAgIGNvbXBsZXRlZFNjZW5hcmlvczogU2NlbmFyaW9JZFtdO1xuICAgIGs6IG51bWJlcjtcbiAgICBtb2RlOiBBbGdvcml0aG1Nb2RlO1xuICAgIHBoYXNlOiBDbHVzdGVyUGhhc2U7XG4gICAgYXV0b1J1bm5pbmc6IGJvb2xlYW47XG4gICAgaXRlcmF0aW9uOiBudW1iZXI7XG4gICAgZG90Q291bnQ6IG51bWJlcjtcbiAgICBpbmVydGlhOiBudW1iZXI7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBkcm9wTW9kZTogJ2RvdCcgfCAnb3V0bGllcic7XG4gICAgc2hvd1Zvcm9ub2k6IGJvb2xlYW47XG4gICAgbXV0ZWQ6IGJvb2xlYW47XG4gICAgdHV0b3JpYWxTdGVwOiBudW1iZXI7XG4gICAgdHV0b3JpYWxEb3RzRHJvcHBlZDogbnVtYmVyO1xuICAgIHJpbmdzVHJpZWRLTWVhbnM6IGJvb2xlYW47XG4gICAgY2VydGlmaWNhdGVVbmxvY2tlZDogYm9vbGVhbjtcbiAgfSk6IHZvaWQge1xuICAgIGNvbnN0IHsgc2NlbmFyaW8sIGNvbXBsZXRlZFNjZW5hcmlvcyB9ID0gcGFyYW1zO1xuXG4gICAgLy8gVXBkYXRlIHNjZW5hcmlvIHRhYnNcbiAgICBjb25zdCBidXR0b25zID0gdGhpcy50YWJzRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50YWItYnRuJyk7XG4gICAgYnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IHNpZCA9IGJ0bi5kYXRhc2V0LnNjZW5hcmlvIGFzIFNjZW5hcmlvSWQ7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc2lkID09PSBzY2VuYXJpby5pZCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnY29tcGxldGVkJywgY29tcGxldGVkU2NlbmFyaW9zLmluY2x1ZGVzKHNpZCkpO1xuICAgIH0pO1xuXG4gICAgLy8gVG9wIEF3YXJkIGJ1dHRvblxuICAgIGNvbnN0IGRvbmVDb3JlID0gQ09SRV9TQ0VOQVJJT19JRFMuZmlsdGVyKChpZCkgPT5cbiAgICAgIGNvbXBsZXRlZFNjZW5hcmlvcy5pbmNsdWRlcyhpZCksXG4gICAgKS5sZW5ndGg7XG4gICAgdGhpcy5idG5DZXJ0LnRleHRDb250ZW50ID0gcGFyYW1zLmNlcnRpZmljYXRlVW5sb2NrZWRcbiAgICAgID8gJ0NlcnRpZmljYXRlIFx1MjYwNSdcbiAgICAgIDogYEF3YXJkICR7ZG9uZUNvcmV9LyR7Q09SRV9TQ0VOQVJJT19JRFMubGVuZ3RofWA7XG4gICAgdGhpcy5idG5DZXJ0LmNsYXNzTGlzdC50b2dnbGUoJ2NlcnQtcmVhZHknLCBwYXJhbXMuY2VydGlmaWNhdGVVbmxvY2tlZCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gcGFyYW1zLm11dGVkID8gJ1NGWCBPZmYnIDogJ1NGWCBPbic7XG5cbiAgICAvLyBNaXNzaW9uIGJhbm5lclxuICAgIHRoaXMubWlzc2lvblRpdGxlLnRleHRDb250ZW50ID0gc2NlbmFyaW8udGl0bGU7XG4gICAgaWYgKHNjZW5hcmlvLmlkID09PSAndHV0b3JpYWwnICYmICFjb21wbGV0ZWRTY2VuYXJpb3MuaW5jbHVkZXMoJ3R1dG9yaWFsJykpIHtcbiAgICAgIGNvbnN0IGNvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgICBjb25zdCB0YXBWZXJiID0gY29hcnNlID8gJ1RhcCcgOiAnQ2xpY2snO1xuICAgICAgaWYgKHBhcmFtcy50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgICAgdGhpcy5taXNzaW9uR29hbC50ZXh0Q29udGVudCA9IGBTdGVwIDEvNDogJHt0YXBWZXJifSB0aGUgcmFkYXIgZ3JpZCB0byBkcm9wIDMgdW5sYWJlbGxlZCBkb3RzICgke3BhcmFtcy50dXRvcmlhbERvdHNEcm9wcGVkfS8zKS5gO1xuICAgICAgfSBlbHNlIGlmIChwYXJhbXMudHV0b3JpYWxTdGVwID09PSAxKSB7XG4gICAgICAgIHRoaXMubWlzc2lvbkdvYWwudGV4dENvbnRlbnQgPSBgU3RlcCAyLzQ6IFByZXNzIFwiUGxhY2UgQ2VudHJvaWRzXCIgdG8gZHJvcCBLPTIgc3RhciBtYXJrZXJzLmA7XG4gICAgICB9IGVsc2UgaWYgKHBhcmFtcy50dXRvcmlhbFN0ZXAgPT09IDIpIHtcbiAgICAgICAgdGhpcy5taXNzaW9uR29hbC50ZXh0Q29udGVudCA9IGBTdGVwIDMvNDogUHJlc3MgXCJOZXh0IFN0ZXBcIiAob3IgQXV0by1SdW4pIHRvIHdhdGNoIGNlbnRyb2lkcyBnbGlkZSFgO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5taXNzaW9uR29hbC50ZXh0Q29udGVudCA9IGBTdGVwIDQvNDogS2VlcCBzdGVwcGluZyB1bnRpbCBjZW50cm9pZHMgc3RhYmlsaXplIHdpdGggZ3JlZW4gY2hlY2ttYXJrcyFgO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoc2NlbmFyaW8uaWQgPT09ICdyaW5ncycpIHtcbiAgICAgIGlmIChwYXJhbXMubW9kZSA9PT0gJ2Ric2NhbicpIHtcbiAgICAgICAgdGhpcy5taXNzaW9uR29hbC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ0RlbnNpdHkgTW9kZSAoREJTQ0FOKSBjbGVhbmx5IHRyYWNlZCBib3RoIGNvbmNlbnRyaWMgcmluZ3MhJztcbiAgICAgIH0gZWxzZSBpZiAocGFyYW1zLnJpbmdzVHJpZWRLTWVhbnMpIHtcbiAgICAgICAgdGhpcy5taXNzaW9uR29hbC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgJ1NlZSBob3cgc3RyYWlnaHQgVm9yb25vaSBsaW5lcyBzbGljZWQgdGhlIHJpbmdzPyBDbGljayBcIlN3aXRjaCB0byBEZW5zaXR5IE1vZGVcIiEnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5taXNzaW9uR29hbC50ZXh0Q29udGVudCA9IHNjZW5hcmlvLmdvYWxUZXh0O1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1pc3Npb25Hb2FsLnRleHRDb250ZW50ID0gc2NlbmFyaW8uZ29hbFRleHQ7XG4gICAgfVxuXG4gICAgLy8gU3RhdHVzIHBpbGxcbiAgICBsZXQgc3RhdHVzVGV4dCA9ICdVbmxhYmVsbGVkJztcbiAgICBsZXQgaXNEb25lID0gZmFsc2U7XG4gICAgaWYgKHBhcmFtcy5tb2RlID09PSAnZGJzY2FuJykge1xuICAgICAgc3RhdHVzVGV4dCA9ICdEZW5zaXR5IEZvdW5kIFx1MjcxMyc7XG4gICAgICBpc0RvbmUgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAocGFyYW1zLnBoYXNlID09PSAnY29udmVyZ2VkJykge1xuICAgICAgc3RhdHVzVGV4dCA9ICdTdGFiaWxpemVkIFx1MjcxMyc7XG4gICAgICBpc0RvbmUgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAocGFyYW1zLnBoYXNlID09PSAnZ2xpZGluZycpIHtcbiAgICAgIHN0YXR1c1RleHQgPSAnR2xpZGluZy4uLic7XG4gICAgfSBlbHNlIGlmIChwYXJhbXMucGhhc2UgPT09ICdhc3NpZ25lZCcpIHtcbiAgICAgIHN0YXR1c1RleHQgPSAnUmVhZHkgdG8gU3RlcCc7XG4gICAgfVxuICAgIHRoaXMubWlzc2lvblN0YXR1cy50ZXh0Q29udGVudCA9IHN0YXR1c1RleHQ7XG4gICAgdGhpcy5taXNzaW9uU3RhdHVzLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCBpc0RvbmUpO1xuXG4gICAgLy8gSyBQaWNrZXIgJiBDb250cm9sc1xuICAgIHRoaXMua0Rpc3BsYXkudGV4dENvbnRlbnQgPSBgSyA9ICR7cGFyYW1zLmt9YDtcbiAgICB0aGlzLmJ0bktNaW51cy5kaXNhYmxlZCA9IHBhcmFtcy5rIDw9IDE7XG4gICAgdGhpcy5idG5LUGx1cy5kaXNhYmxlZCA9IHBhcmFtcy5rID49IDY7XG4gICAgdGhpcy5tb2RlUGlsbC50ZXh0Q29udGVudCA9IHBhcmFtcy5tb2RlID09PSAnZGJzY2FuJyA/ICdEQlNDQU4nIDogJ0stTWVhbnMnO1xuICAgIHRoaXMudm9yb25vaUxhYmVsLnRleHRDb250ZW50ID0gcGFyYW1zLnNob3dWb3Jvbm9pID8gJ1Zvcm9ub2kgT24nIDogJ1Zvcm9ub2kgT2ZmJztcblxuICAgIGlmIChzY2VuYXJpby5vcHRpbWFsSyA+IDAgJiYgY29tcGxldGVkU2NlbmFyaW9zLmluY2x1ZGVzKHNjZW5hcmlvLmlkKSkge1xuICAgICAgdGhpcy5vcHRpbWFsSGludC50ZXh0Q29udGVudCA9IGBPcHRpbWFsIEsgPSAke3NjZW5hcmlvLm9wdGltYWxLfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMub3B0aW1hbEhpbnQudGV4dENvbnRlbnQgPSAnJztcbiAgICB9XG5cbiAgICB0aGlzLmJ0blN0ZXAuZGlzYWJsZWQgPVxuICAgICAgcGFyYW1zLm1vZGUgPT09ICdkYnNjYW4nIHx8XG4gICAgICBwYXJhbXMucGhhc2UgPT09ICd1bmluaXRpYWxpemVkJyB8fFxuICAgICAgcGFyYW1zLnBoYXNlID09PSAnY29udmVyZ2VkJztcbiAgICB0aGlzLmJ0bkF1dG8udGV4dENvbnRlbnQgPSBwYXJhbXMuYXV0b1J1bm5pbmcgPyAnUGF1c2UgQXV0bycgOiAnQXV0by1SdW4nO1xuICAgIHRoaXMuYnRuQXV0by5kaXNhYmxlZCA9XG4gICAgICBwYXJhbXMubW9kZSA9PT0gJ2Ric2NhbicgfHwgcGFyYW1zLmRvdENvdW50ID09PSAwIHx8IHBhcmFtcy5waGFzZSA9PT0gJ2NvbnZlcmdlZCc7XG5cbiAgICAvLyBTaG93IERlbnNpdHkgTW9kZSBidXR0b24gb24gUmluZ3Mgc2NlbmFyaW8gYW5kIFNhbmRib3hcbiAgICBjb25zdCBzaG93RGVuc2l0eSA9IHNjZW5hcmlvLmlkID09PSAncmluZ3MnIHx8IHNjZW5hcmlvLmlkID09PSAnc2FuZGJveCc7XG4gICAgdGhpcy5idG5EZW5zaXR5LnN0eWxlLmRpc3BsYXkgPSBzaG93RGVuc2l0eSA/ICdpbmxpbmUtZmxleCcgOiAnbm9uZSc7XG4gICAgdGhpcy5idG5EZW5zaXR5LnRleHRDb250ZW50ID1cbiAgICAgIHBhcmFtcy5tb2RlID09PSAnZGJzY2FuJyA/ICdCYWNrIHRvIEstTWVhbnMnIDogJ1N3aXRjaCB0byBEZW5zaXR5IE1vZGUnO1xuXG4gICAgLy8gVG9vbCBidXR0b25zXG4gICAgdGhpcy5idG5Ub29sRG90LmRpc2FibGVkID0gIXNjZW5hcmlvLmFsbG93RHJvcERvdHM7XG4gICAgdGhpcy5idG5Ub29sT3V0bGllci5kaXNhYmxlZCA9ICFzY2VuYXJpby5hbGxvd0Ryb3BEb3RzO1xuICAgIHRoaXMuYnRuVG9vbERvdC5jbGFzc0xpc3QudG9nZ2xlKFxuICAgICAgJ2FjdGl2ZScsXG4gICAgICBzY2VuYXJpby5hbGxvd0Ryb3BEb3RzICYmIHBhcmFtcy5kcm9wTW9kZSA9PT0gJ2RvdCcsXG4gICAgKTtcbiAgICB0aGlzLmJ0blRvb2xPdXRsaWVyLmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAnb3V0bGllci1hY3RpdmUnLFxuICAgICAgc2NlbmFyaW8uYWxsb3dEcm9wRG90cyAmJiBwYXJhbXMuZHJvcE1vZGUgPT09ICdvdXRsaWVyJyxcbiAgICApO1xuXG4gICAgLy8gTGl2ZSBzdGF0c1xuICAgIHRoaXMuc3RhdERvdHMudGV4dENvbnRlbnQgPSBTdHJpbmcocGFyYW1zLmRvdENvdW50KTtcbiAgICB0aGlzLnN0YXRJdGVyLnRleHRDb250ZW50ID0gU3RyaW5nKHBhcmFtcy5pdGVyYXRpb24pO1xuICAgIHRoaXMuc3RhdEluZXJ0aWEudGV4dENvbnRlbnQgPVxuICAgICAgcGFyYW1zLm1vZGUgPT09ICdrbWVhbnMnICYmIHBhcmFtcy5waGFzZSAhPT0gJ3VuaW5pdGlhbGl6ZWQnXG4gICAgICAgID8gcGFyYW1zLmluZXJ0aWEudG9GaXhlZCgxKVxuICAgICAgICA6ICctLSc7XG4gICAgdGhpcy5zdGF0U2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcocGFyYW1zLnNjb3JlKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgYXNzaWduUG9pbnRzVG9DZW50cm9pZHMsXG4gIGNvbXB1dGVDZW50cm9pZFRhcmdldHMsXG4gIGNvbXB1dGVJbmVydGlhLFxuICBjcmVhdGVJbml0aWFsQ2VudHJvaWRzLFxuICBkZXRlY3RPdXRsaWVyUHVsbCxcbiAgcnVuREJTQ0FOLFxufSBmcm9tICcuL2NsdXN0ZXJpbmcnO1xuaW1wb3J0IHsgUmFkYXJSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgQ0xVU1RFUl9QQUxFVFRFLCBDT1JFX1NDRU5BUklPX0lEUywgZ2V0U2NlbmFyaW8gfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFsZ29yaXRobU1vZGUsXG4gIENlbnRyb2lkLFxuICBDbHVzdGVyUGhhc2UsXG4gIENvbmNlcHRJZCxcbiAgRGF0YVBvaW50LFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgT3V0bGllckluZm8sXG4gIFNhdmVkUHJvZ3Jlc3MsXG4gIFNjZW5hcmlvQ29uZmlnLFxuICBTY2VuYXJpb0lkLFxuICBTcGFya2xlLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IExhYlVJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2NsdXN0ZXJfcXVlc3RfcHJvZ3Jlc3NfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVkUHJvZ3Jlc3MgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGNvbXBsZXRlZFNjZW5hcmlvczogW10sXG4gIHNlZW5Db25jZXB0czogW10sXG4gIHNjb3JlOiAwLFxuICBjZXJ0aWZpY2F0ZVVubG9ja2VkOiBmYWxzZSxcbiAgdG90YWxEb3RzRHJvcHBlZDogMCxcbn07XG5cbmNsYXNzIENsdXN0ZXJRdWVzdEFwcCB7XG4gIHByaXZhdGUgcmVuZGVyZXI6IFJhZGFyUmVuZGVyZXI7XG4gIHByaXZhdGUgYXVkaW86IExhYkF1ZGlvO1xuICBwcml2YXRlIHVpOiBMYWJVSTtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGNhbnZhc1dyYXA6IEhUTUxFbGVtZW50O1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY2VuYXJpbzogU2NlbmFyaW9Db25maWcgPSBnZXRTY2VuYXJpbygndHV0b3JpYWwnKTtcbiAgcHJpdmF0ZSBtb2RlOiBBbGdvcml0aG1Nb2RlID0gJ2ttZWFucyc7XG4gIHByaXZhdGUgcGhhc2U6IENsdXN0ZXJQaGFzZSA9ICd1bmluaXRpYWxpemVkJztcbiAgcHJpdmF0ZSBrID0gMjtcbiAgcHJpdmF0ZSBpdGVyYXRpb24gPSAwO1xuICBwcml2YXRlIHBvaW50czogRGF0YVBvaW50W10gPSBbXTtcbiAgcHJpdmF0ZSBjZW50cm9pZHM6IENlbnRyb2lkW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya2xlczogU3BhcmtsZVtdID0gW107XG4gIHByaXZhdGUgb3V0bGllckluZm86IE91dGxpZXJJbmZvIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaW5lcnRpYSA9IDA7XG5cbiAgLy8gQW5pbWF0aW9uICYgdGltaW5nXG4gIHByaXZhdGUgdGltZSA9IDA7XG4gIHByaXZhdGUgZ2xpZGVQcm9ncmVzcyA9IDE7XG4gIHByaXZhdGUgZ2xpZGVEdXJhdGlvbiA9IDAuNDU7XG4gIHByaXZhdGUgYXV0b1J1bm5pbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhdXRvVGltZXIgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VGltZXN0YW1wID0gMDtcblxuICAvLyBJbnRlcmFjdGl2ZSBjb250cm9scyAmIHR1dG9yaWFsXG4gIHByaXZhdGUgZHJvcE1vZGU6ICdkb3QnIHwgJ291dGxpZXInID0gJ2RvdCc7XG4gIHByaXZhdGUgc2hvd1Zvcm9ub2kgPSB0cnVlO1xuICBwcml2YXRlIGhvdmVyUG9zOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBuZXh0UG9pbnRJZCA9IDEwMDA7XG4gIHByaXZhdGUgY2VudHJvaWRTZWVkID0gMTc7XG4gIHByaXZhdGUgdHV0b3JpYWxEb3RzRHJvcHBlZCA9IDA7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDtcbiAgcHJpdmF0ZSByaW5nc1RyaWVkS01lYW5zID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlQ29uY2VwdDogQ29uY2VwdElkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgb3V0bGllclBvcHVwU2hvd25UaGlzUnVuID0gZmFsc2U7XG5cbiAgLy8gUGVyc2lzdGVudCBwcm9ncmVzc1xuICBwcml2YXRlIHByb2dyZXNzOiBTYXZlZFByb2dyZXNzID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyYWRhci1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmNhbnZhc1dyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FudmFzLXdyYXAnKSBhcyBIVE1MRWxlbWVudDtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IFJhZGFyUmVuZGVyZXIodGhpcy5jYW52YXMpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgTGFiQXVkaW8oKTtcblxuICAgIHRoaXMudWkgPSBuZXcgTGFiVUkoe1xuICAgICAgb25TdGFydEdhbWU6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblNlbGVjdFNjZW5hcmlvOiAoaWQpID0+IHRoaXMuc2VsZWN0U2NlbmFyaW8oaWQpLFxuICAgICAgb25DaGFuZ2VLOiAoZGVsdGEpID0+IHRoaXMuc2V0Syh0aGlzLmsgKyBkZWx0YSksXG4gICAgICBvblNldEtEaXJlY3Q6IChrKSA9PiB0aGlzLnNldEsoayksXG4gICAgICBvbkluaXRDZW50cm9pZHM6ICgpID0+IHRoaXMuaW5pdENlbnRyb2lkcygpLFxuICAgICAgb25TdGVwOiAoKSA9PiB0aGlzLnN0ZXBLTWVhbnMoKSxcbiAgICAgIG9uVG9nZ2xlQXV0bzogKCkgPT4gdGhpcy50b2dnbGVBdXRvUnVuKCksXG4gICAgICBvblJ1bkRlbnNpdHk6ICgpID0+IHRoaXMudG9nZ2xlRGVuc2l0eU1vZGUoKSxcbiAgICAgIG9uUmVzZXQ6ICgpID0+IHRoaXMucmVzZXRTY2VuYXJpbygpLFxuICAgICAgb25TZXRUb29sOiAodG9vbCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmRyb3BNb2RlID0gdG9vbDtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZVZvcm9ub2k6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgICAgdGhpcy5zaG93Vm9yb25vaSA9ICF0aGlzLnNob3dWb3Jvbm9pO1xuICAgICAgICB0aGlzLnN5bmNVSSgpO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zeW5jVUkoKTtcbiAgICAgIH0sXG4gICAgICBvbk9wZW5FbGJvdzogKCkgPT4gdGhpcy5vcGVuRWxib3dNb2RhbCgpLFxuICAgICAgb25PcGVuQ2VydGlmaWNhdGU6ICgpID0+IHRoaXMub3BlbkNlcnRpZmljYXRlKCksXG4gICAgICBvbkRpc21pc3NDb25jZXB0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy5iaW5kQ2FudmFzSW5wdXQoKTtcbiAgICB0aGlzLmJpbmRLZXlib2FyZCgpO1xuICAgIHRoaXMuYmluZFJlc2l6ZSgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcblxuICAgIHRoaXMubG9hZFNjZW5hcmlvRGF0YSgndHV0b3JpYWwnLCBmYWxzZSk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlUHJvZ3Jlc3MoKTtcbiAgICB0aGlzLnN0YXJ0TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlUHJvZ3Jlc3MoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5wcm9ncmVzcyA9IHtcbiAgICAgICAgICAuLi5ERUZBVUxUX1NBVkUsXG4gICAgICAgICAgLi4ubG9hZGVkLFxuICAgICAgICAgIGNvbXBsZXRlZFNjZW5hcmlvczogQXJyYXkuaXNBcnJheShsb2FkZWQuY29tcGxldGVkU2NlbmFyaW9zKVxuICAgICAgICAgICAgPyBsb2FkZWQuY29tcGxldGVkU2NlbmFyaW9zXG4gICAgICAgICAgICA6IFtdLFxuICAgICAgICAgIHNlZW5Db25jZXB0czogQXJyYXkuaXNBcnJheShsb2FkZWQuc2VlbkNvbmNlcHRzKSA/IGxvYWRlZC5zZWVuQ29uY2VwdHMgOiBbXSxcbiAgICAgICAgICBzY29yZTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5zY29yZSkgPyBsb2FkZWQuc2NvcmUgOiAwLFxuICAgICAgICAgIHRvdGFsRG90c0Ryb3BwZWQ6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQudG90YWxEb3RzRHJvcHBlZClcbiAgICAgICAgICAgID8gbG9hZGVkLnRvdGFsRG90c0Ryb3BwZWRcbiAgICAgICAgICAgIDogMCxcbiAgICAgICAgICBjZXJ0aWZpY2F0ZVVubG9ja2VkOiBCb29sZWFuKGxvYWRlZC5jZXJ0aWZpY2F0ZVVubG9ja2VkKSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3MgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICAgIH1cbiAgICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTQVZFX0tFWV06IHRoaXMucHJvZ3Jlc3MgfSksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIH0pO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RQcm9ncmVzcygpOiB2b2lkIHtcbiAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5wcm9ncmVzcyk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3Qgb25SZXNpemUgPSAoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgaWYgKHR5cGVvZiBSZXNpemVPYnNlcnZlciAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgIGNvbnN0IHJvID0gbmV3IFJlc2l6ZU9ic2VydmVyKCgpID0+IHRoaXMuaGFuZGxlUmVzaXplKCkpO1xuICAgICAgcm8ub2JzZXJ2ZSh0aGlzLmNhbnZhc1dyYXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZXNpemUod2luZG93LmlubmVyV2lkdGgsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhc1dyYXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZShcbiAgICAgICAgTWF0aC5tYXgoMjAwLCByZWN0LndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoKSxcbiAgICAgICAgTWF0aC5tYXgoMjAwLCByZWN0LmhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQgLSAxMjApLFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRDYW52YXNJbnB1dCgpOiB2b2lkIHtcbiAgICBjb25zdCBnZXRMb2NhbFBvcyA9IChldjogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICByZXR1cm4gdGhpcy5yZW5kZXJlci5mcm9tUHgoZXYuY2xpZW50WCAtIHJlY3QubGVmdCwgZXYuY2xpZW50WSAtIHJlY3QudG9wKTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZXYpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmhvdmVyUG9zID0gZ2V0TG9jYWxQb3MoZXYpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgICAgdGhpcy5ob3ZlclBvcyA9IG51bGw7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChldikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBjb25zdCBwb3MgPSBnZXRMb2NhbFBvcyhldik7XG4gICAgICBpZiAoIXBvcykgcmV0dXJuO1xuICAgICAgaWYgKCF0aGlzLnNjZW5hcmlvLmFsbG93RHJvcERvdHMpIHtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1RoaXMgY2hhbGxlbmdlIHVzZXMgZml4ZWQgcmluZyBkYXRhXHUyMDE0dHJ5IEstTWVhbnMgdGhlbiBEZW5zaXR5IE1vZGUhJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuZHJvcERvdEF0KHBvcy54LCBwb3MueSwgdGhpcy5kcm9wTW9kZSA9PT0gJ291dGxpZXInKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGV2KSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmIChldi5rZXkgPT09ICcgJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3VuaW5pdGlhbGl6ZWQnKSB0aGlzLmluaXRDZW50cm9pZHMoKTtcbiAgICAgICAgZWxzZSB0aGlzLnN0ZXBLTWVhbnMoKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAncicgfHwgZXYua2V5ID09PSAnUicpIHtcbiAgICAgICAgdGhpcy5yZXNldFNjZW5hcmlvKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ2EnIHx8IGV2LmtleSA9PT0gJ0EnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlQXV0b1J1bigpO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPj0gJzEnICYmIGV2LmtleSA8PSAnNicpIHtcbiAgICAgICAgdGhpcy5zZXRLKE51bWJlcihldi5rZXkpKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmRpc21pc3NNb2RhbCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLmhpZGVUaXRsZSgpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgdGhpcy5sb2FkU2NlbmFyaW9EYXRhKCd0dXRvcmlhbCcsIGZhbHNlKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgc2VsZWN0U2NlbmFyaW8oaWQ6IFNjZW5hcmlvSWQpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5sb2FkU2NlbmFyaW9EYXRhKGlkLCB0cnVlKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkU2NlbmFyaW9EYXRhKGlkOiBTY2VuYXJpb0lkLCB0cmlnZ2VyQ29uY2VwdDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2NlbmFyaW8gPSBnZXRTY2VuYXJpbyhpZCk7XG4gICAgdGhpcy5tb2RlID0gJ2ttZWFucyc7XG4gICAgdGhpcy5waGFzZSA9ICd1bmluaXRpYWxpemVkJztcbiAgICB0aGlzLmsgPSB0aGlzLnNjZW5hcmlvLmRlZmF1bHRLO1xuICAgIHRoaXMuaXRlcmF0aW9uID0gMDtcbiAgICB0aGlzLmF1dG9SdW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy5hdXRvVGltZXIgPSAwO1xuICAgIHRoaXMuY2VudHJvaWRzID0gW107XG4gICAgdGhpcy5zcGFya2xlcyA9IFtdO1xuICAgIHRoaXMub3V0bGllckluZm8gPSBudWxsO1xuICAgIHRoaXMuaW5lcnRpYSA9IDA7XG4gICAgdGhpcy5kcm9wTW9kZSA9ICdkb3QnO1xuICAgIHRoaXMudHV0b3JpYWxEb3RzRHJvcHBlZCA9IDA7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgIHRoaXMucmluZ3NUcmllZEtNZWFucyA9IGZhbHNlO1xuICAgIHRoaXMub3V0bGllclBvcHVwU2hvd25UaGlzUnVuID0gZmFsc2U7XG4gICAgdGhpcy5wb2ludHMgPSB0aGlzLnNjZW5hcmlvLmdlbmVyYXRlUG9pbnRzKCk7XG4gICAgdGhpcy5uZXh0UG9pbnRJZCA9IHRoaXMucG9pbnRzLmxlbmd0aCArIDEwMDtcblxuICAgIGlmICh0cmlnZ2VyQ29uY2VwdCAmJiB0aGlzLnNjZW5hcmlvLmludHJvQ29uY2VwdCkge1xuICAgICAgdGhpcy50cmlnZ2VyQ29uY2VwdElmVW5zZWVuKHRoaXMuc2NlbmFyaW8uaW50cm9Db25jZXB0KTtcbiAgICB9XG4gIH1cblxuICByZXNldFNjZW5hcmlvKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5sb2FkU2NlbmFyaW9EYXRhKHRoaXMuc2NlbmFyaW8uaWQsIGZhbHNlKTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgc2V0SyhuZXdLOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oNiwgTWF0aC5yb3VuZChuZXdLKSkpO1xuICAgIGlmIChjbGFtcGVkID09PSB0aGlzLmspIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgIHRoaXMuayA9IGNsYW1wZWQ7XG4gICAgdGhpcy5tb2RlID0gJ2ttZWFucyc7XG4gICAgdGhpcy5hdXRvUnVubmluZyA9IGZhbHNlO1xuICAgIHRoaXMuY2VudHJvaWRzID0gW107XG4gICAgdGhpcy5waGFzZSA9ICd1bmluaXRpYWxpemVkJztcbiAgICB0aGlzLml0ZXJhdGlvbiA9IDA7XG4gICAgdGhpcy5vdXRsaWVySW5mbyA9IG51bGw7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucG9pbnRzKSBwLmNsdXN0ZXIgPSAtMTtcbiAgICB0aGlzLnN5bmNVSSgpO1xuICB9XG5cbiAgZHJvcERvdEF0KG54OiBudW1iZXIsIG55OiBudW1iZXIsIGFzT3V0bGllciA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucG9pbnRzLmxlbmd0aCA+PSAxNjApIHtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdSYWRhciBpcyBmdWxsICgxNjAgZG90cyBtYXgpLiBSZXNldCB0byBjbGVhciEnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcHQ6IERhdGFQb2ludCA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRQb2ludElkKyssXG4gICAgICB4OiBNYXRoLm1pbigwLjk2LCBNYXRoLm1heCgwLjA0LCBueCkpLFxuICAgICAgeTogTWF0aC5taW4oMC45NiwgTWF0aC5tYXgoMC4wNCwgbnkpKSxcbiAgICAgIGNsdXN0ZXI6IC0xLFxuICAgICAgaXNPdXRsaWVyOiBhc091dGxpZXIsXG4gICAgICBpc1VzZXJEcm9wcGVkOiB0cnVlLFxuICAgICAgc3Bhd25BbmltOiAwLFxuICAgICAgcHVsc2VQaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgIH07XG4gICAgdGhpcy5wb2ludHMucHVzaChwdCk7XG4gICAgdGhpcy5wcm9ncmVzcy50b3RhbERvdHNEcm9wcGVkKys7XG4gICAgdGhpcy5hdWRpby5wbGF5RG90RHJvcCh0aGlzLnBvaW50cy5sZW5ndGgpO1xuXG4gICAgaWYgKHRoaXMuc2NlbmFyaW8uaWQgPT09ICd0dXRvcmlhbCcgJiYgdGhpcy50dXRvcmlhbFN0ZXAgPT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxEb3RzRHJvcHBlZCsrO1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxEb3RzRHJvcHBlZCA9PT0gMSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0SWZVbnNlZW4oJ3VubGFiZWxsZWRfZGF0YScpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsRG90c0Ryb3BwZWQgPj0gMykge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdOaWNlISBOb3cgY2xpY2sgXCJQbGFjZSBDZW50cm9pZHNcIiB0byBzdGFydCBLLU1lYW5zIScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIElmIGNlbnRyb2lkcyBhbHJlYWR5IGV4aXN0LCBpbW1lZGlhdGVseSByZS1hc3NpZ24gc28gdXNlciBzZWVzIGxpdmUgVm9yb25vaSBlZmZlY3RcbiAgICBpZiAodGhpcy5tb2RlID09PSAna21lYW5zJyAmJiB0aGlzLmNlbnRyb2lkcy5sZW5ndGggPiAwKSB7XG4gICAgICBhc3NpZ25Qb2ludHNUb0NlbnRyb2lkcyh0aGlzLnBvaW50cywgdGhpcy5jZW50cm9pZHMpO1xuICAgICAgdGhpcy5pbmVydGlhID0gY29tcHV0ZUluZXJ0aWEodGhpcy5wb2ludHMsIHRoaXMuY2VudHJvaWRzKTtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29udmVyZ2VkJykge1xuICAgICAgICB0aGlzLnBoYXNlID0gJ2Fzc2lnbmVkJztcbiAgICAgICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2VudHJvaWRzKSBjLnN0YWJpbGl6ZWQgPSBmYWxzZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2hlY2tPdXRsaWVycygpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBpbml0Q2VudHJvaWRzKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgaWYgKHRoaXMucG9pbnRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ0Ryb3AgYSBmZXcgZG90cyBvbnRvIHRoZSByYWRhciBncmlkIGZpcnN0IScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLm1vZGUgPSAna21lYW5zJztcbiAgICB0aGlzLmF1dG9SdW5uaW5nID0gZmFsc2U7XG4gICAgdGhpcy5pdGVyYXRpb24gPSAwO1xuICAgIHRoaXMuY2VudHJvaWRTZWVkICs9IDEzO1xuICAgIHRoaXMuY2VudHJvaWRzID0gY3JlYXRlSW5pdGlhbENlbnRyb2lkcyh0aGlzLnBvaW50cywgdGhpcy5rLCB0aGlzLmNlbnRyb2lkU2VlZCk7XG4gICAgYXNzaWduUG9pbnRzVG9DZW50cm9pZHModGhpcy5wb2ludHMsIHRoaXMuY2VudHJvaWRzKTtcbiAgICB0aGlzLmluZXJ0aWEgPSBjb21wdXRlSW5lcnRpYSh0aGlzLnBvaW50cywgdGhpcy5jZW50cm9pZHMpO1xuICAgIHRoaXMucGhhc2UgPSAnYXNzaWduZWQnO1xuICAgIHRoaXMuZ2xpZGVQcm9ncmVzcyA9IDE7XG4gICAgdGhpcy5hdWRpby5wbGF5UGxhY2VDZW50cm9pZHMoKTtcblxuICAgIGlmICh0aGlzLnNjZW5hcmlvLmlkID09PSAndHV0b3JpYWwnICYmIHRoaXMudHV0b3JpYWxTdGVwIDw9IDEpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICB9XG5cbiAgICB0aGlzLnRyaWdnZXJDb25jZXB0SWZVbnNlZW4oJ2NlbnRyb2lkcycpO1xuICAgIHRoaXMuY2hlY2tPdXRsaWVycygpO1xuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICBzdGVwS01lYW5zKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgaWYgKHRoaXMubW9kZSAhPT0gJ2ttZWFucycpIHJldHVybjtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3VuaW5pdGlhbGl6ZWQnIHx8IHRoaXMuY2VudHJvaWRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5pbml0Q2VudHJvaWRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29udmVyZ2VkJykgcmV0dXJuO1xuXG4gICAgLy8gRmluaXNoIGFueSBpbi1mbGlnaHQgZ2xpZGUgaW1tZWRpYXRlbHkgYmVmb3JlIGNvbXB1dGluZyB0aGUgbmV4dCBzdGVwXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdnbGlkaW5nJykge1xuICAgICAgaWYgKHRoaXMuZmluaXNoR2xpZGUoKSkgcmV0dXJuO1xuICAgIH1cblxuICAgIGFzc2lnblBvaW50c1RvQ2VudHJvaWRzKHRoaXMucG9pbnRzLCB0aGlzLmNlbnRyb2lkcyk7XG4gICAgY29uc3QgbWF4U2hpZnQgPSBjb21wdXRlQ2VudHJvaWRUYXJnZXRzKHRoaXMucG9pbnRzLCB0aGlzLmNlbnRyb2lkcyk7XG4gICAgdGhpcy5pdGVyYXRpb24rKztcblxuICAgIGlmICh0aGlzLnNjZW5hcmlvLmlkID09PSAndHV0b3JpYWwnICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAyKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgfVxuXG4gICAgaWYgKG1heFNoaWZ0IDwgMC4wMDQpIHtcbiAgICAgIHRoaXMuaGFuZGxlQ29udmVyZ2VuY2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2VudHJvaWRzKSB7XG4gICAgICAgIGMudHJhaWwucHVzaCh7IHg6IGMueCwgeTogYy55IH0pO1xuICAgICAgICBpZiAoYy50cmFpbC5sZW5ndGggPiAxMCkgYy50cmFpbC5zaGlmdCgpO1xuICAgICAgfVxuICAgICAgdGhpcy5waGFzZSA9ICdnbGlkaW5nJztcbiAgICAgIHRoaXMuZ2xpZGVQcm9ncmVzcyA9IDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTdGVwR2xpZGUoKTtcbiAgICAgIGlmICh0aGlzLml0ZXJhdGlvbiA9PT0gMSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJDb25jZXB0SWZVbnNlZW4oJ3Zvcm9ub2knKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoR2xpZGUoKTogYm9vbGVhbiB7XG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2VudHJvaWRzKSB7XG4gICAgICBjLnggPSBjLnRhcmdldFg7XG4gICAgICBjLnkgPSBjLnRhcmdldFk7XG4gICAgfVxuICAgIGNvbnN0IGNoYW5nZWQgPSBhc3NpZ25Qb2ludHNUb0NlbnRyb2lkcyh0aGlzLnBvaW50cywgdGhpcy5jZW50cm9pZHMpO1xuICAgIHRoaXMuaW5lcnRpYSA9IGNvbXB1dGVJbmVydGlhKHRoaXMucG9pbnRzLCB0aGlzLmNlbnRyb2lkcyk7XG4gICAgdGhpcy5jaGVja091dGxpZXJzKCk7XG5cbiAgICBpZiAoY2hhbmdlZCA9PT0gMCAmJiB0aGlzLml0ZXJhdGlvbiA+PSAyKSB7XG4gICAgICAvLyBDaGVjayBpZiB0YXJnZXRzIGFsc28gc3RvcHBlZCBtb3ZpbmdcbiAgICAgIGNvbnN0IG5leHRTaGlmdCA9IGNvbXB1dGVDZW50cm9pZFRhcmdldHModGhpcy5wb2ludHMsIHRoaXMuY2VudHJvaWRzKTtcbiAgICAgIGlmIChuZXh0U2hpZnQgPCAwLjAwNCkge1xuICAgICAgICB0aGlzLmhhbmRsZUNvbnZlcmdlbmNlKCk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnBoYXNlID0gJ2Fzc2lnbmVkJztcbiAgICB0aGlzLnN5bmNVSSgpO1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ29udmVyZ2VuY2UoKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdjb252ZXJnZWQnO1xuICAgIHRoaXMuYXV0b1J1bm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLmluZXJ0aWEgPSBjb21wdXRlSW5lcnRpYSh0aGlzLnBvaW50cywgdGhpcy5jZW50cm9pZHMpO1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNlbnRyb2lkcykge1xuICAgICAgYy5zdGFiaWxpemVkID0gdHJ1ZTtcbiAgICAgIGMuY2hlY2tBbmltID0gMC4wMjtcbiAgICAgIHRoaXMuc3Bhd25TcGFya2xlcyhjLngsIGMueSwgYy5jb2xvciwgMTQpO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnBsYXlTdGFiaWxpemVkKCk7XG4gICAgdGhpcy5jaGVja091dGxpZXJzKCk7XG5cbiAgICAvLyBDaGVjayBzY2VuYXJpbyBjb21wbGV0aW9uIHJ1bGVzXG4gICAgaWYgKHRoaXMuc2NlbmFyaW8uaWQgPT09ICdyaW5ncycpIHtcbiAgICAgIHRoaXMucmluZ3NUcmllZEtNZWFucyA9IHRydWU7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdCgnSy1NZWFucyBzbGljZWQgdGhlIHJpbmdzISBOb3cgdHJ5IERlbnNpdHkgTW9kZSAoREJTQ0FOKS4nKTtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRJZlVuc2VlbignZGVuc2l0eV92c19rbWVhbnMnKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NlbmFyaW8ub3B0aW1hbEsgPiAwKSB7XG4gICAgICBpZiAodGhpcy5rID09PSB0aGlzLnNjZW5hcmlvLm9wdGltYWxLKSB7XG4gICAgICAgIHRoaXMubWFya1NjZW5hcmlvQ29tcGxldGUodGhpcy5zY2VuYXJpby5pZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgICBgU3RhYmlsaXplZCB3aXRoIEs9JHt0aGlzLmt9ISBUcnkgdGhlIEVsYm93IE1ldGhvZCB0byBmaW5kIHRoZSBvcHRpbWFsIEsuYCxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ0NsdXN0ZXJzIHN0YWJpbGl6ZWQgd2l0aCBncmVlbiBjaGVja21hcmtzIScpO1xuICAgIH1cblxuICAgIHRoaXMuc3luY1VJKCk7XG4gIH1cblxuICB0b2dnbGVBdXRvUnVuKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgaWYgKHRoaXMubW9kZSAhPT0gJ2ttZWFucycpIHJldHVybjtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3VuaW5pdGlhbGl6ZWQnKSB7XG4gICAgICB0aGlzLmluaXRDZW50cm9pZHMoKTtcbiAgICB9XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdjb252ZXJnZWQnKSByZXR1cm47XG4gICAgdGhpcy5hdXRvUnVubmluZyA9ICF0aGlzLmF1dG9SdW5uaW5nO1xuICAgIHRoaXMuYXV0b1RpbWVyID0gMC4xO1xuICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHRvZ2dsZURlbnNpdHlNb2RlKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgaWYgKHRoaXMubW9kZSA9PT0gJ2Ric2NhbicpIHtcbiAgICAgIHRoaXMubW9kZSA9ICdrbWVhbnMnO1xuICAgICAgdGhpcy5waGFzZSA9ICd1bmluaXRpYWxpemVkJztcbiAgICAgIHRoaXMuY2VudHJvaWRzID0gW107XG4gICAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wb2ludHMpIHAuY2x1c3RlciA9IC0xO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc3luY1VJKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMucnVuRGVuc2l0eU1vZGUoKTtcbiAgfVxuXG4gIHJ1bkRlbnNpdHlNb2RlKCk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9ICdkYnNjYW4nO1xuICAgIHRoaXMuYXV0b1J1bm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLmNlbnRyb2lkcyA9IFtdO1xuICAgIHRoaXMub3V0bGllckluZm8gPSBudWxsO1xuICAgIHRoaXMucGhhc2UgPSAnY29udmVyZ2VkJztcbiAgICBjb25zdCBmb3VuZCA9IHJ1bkRCU0NBTih0aGlzLnBvaW50cywgMC4wOTgsIDMpO1xuICAgIHRoaXMuYXVkaW8ucGxheURlbnNpdHlTdWNjZXNzKCk7XG5cbiAgICAvLyBDZWxlYnJhdG9yeSBzcGFya2xlcyBhcm91bmQgdGhlIGRpc2NvdmVyZWQgY2x1c3RlcnNcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IE1hdGgubWluKGZvdW5kLCA0KTsgYysrKSB7XG4gICAgICBjb25zdCBtZW1iZXJzID0gdGhpcy5wb2ludHMuZmlsdGVyKChwKSA9PiBwLmNsdXN0ZXIgPT09IGMpO1xuICAgICAgaWYgKG1lbWJlcnMubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBzYW1wbGUgPSBtZW1iZXJzW01hdGguZmxvb3IobWVtYmVycy5sZW5ndGggLyAyKV07XG4gICAgICAgIGNvbnN0IGNvbCA9IENMVVNURVJfUEFMRVRURVtjICUgQ0xVU1RFUl9QQUxFVFRFLmxlbmd0aF0ubWFpbjtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrbGVzKHNhbXBsZS54LCBzYW1wbGUueSwgY29sLCAxNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NlbmFyaW8uaWQgPT09ICdyaW5ncycgJiYgZm91bmQgPj0gMikge1xuICAgICAgdGhpcy5tYXJrU2NlbmFyaW9Db21wbGV0ZSgncmluZ3MnKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdBd2Vzb21lISBEZW5zaXR5IENsdXN0ZXJpbmcgY2xlYW5seSBzZXBhcmF0ZWQgYm90aCByaW5ncyEnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoYERlbnNpdHkgTW9kZSBmb3VuZCAke2ZvdW5kfSBuYXR1cmFsIG5laWdoYm9yaG9vZChzKSFgKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgbWFya1NjZW5hcmlvQ29tcGxldGUoaWQ6IFNjZW5hcmlvSWQpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucHJvZ3Jlc3MuY29tcGxldGVkU2NlbmFyaW9zLmluY2x1ZGVzKGlkKSkge1xuICAgICAgdGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRTY2VuYXJpb3MucHVzaChpZCk7XG4gICAgICB0aGlzLnByb2dyZXNzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBDaGFsbGVuZ2UgQ29tcGxldGU6ICR7dGhpcy5zY2VuYXJpby5zaG9ydE5hbWV9ISAoKzEwMCBwdHMpYCk7XG5cbiAgICAgIGNvbnN0IGFsbERvbmUgPSBDT1JFX1NDRU5BUklPX0lEUy5ldmVyeSgoY2lkKSA9PlxuICAgICAgICB0aGlzLnByb2dyZXNzLmNvbXBsZXRlZFNjZW5hcmlvcy5pbmNsdWRlcyhjaWQpLFxuICAgICAgKTtcbiAgICAgIGlmIChhbGxEb25lICYmICF0aGlzLnByb2dyZXNzLmNlcnRpZmljYXRlVW5sb2NrZWQpIHtcbiAgICAgICAgdGhpcy5wcm9ncmVzcy5jZXJ0aWZpY2F0ZVVubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5wcm9ncmVzcy5zY29yZSArPSAyNTA7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdBbGwgQ2hhbGxlbmdlcyBNYXN0ZXJlZCEgQ2VydGlmaWNhdGUgVW5sb2NrZWQhJyk7XG4gICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRoaXMub3BlbkNlcnRpZmljYXRlKCksIDkwMCk7XG4gICAgICB9XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChgU3RhYmlsaXplZCBhdCBvcHRpbWFsIEs9JHt0aGlzLmt9IWApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tPdXRsaWVycygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tb2RlICE9PSAna21lYW5zJyB8fCB0aGlzLmNlbnRyb2lkcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMub3V0bGllckluZm8gPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBpbmZvID0gZGV0ZWN0T3V0bGllclB1bGwodGhpcy5wb2ludHMsIHRoaXMuY2VudHJvaWRzKTtcbiAgICB0aGlzLm91dGxpZXJJbmZvID0gaW5mbztcbiAgICBpZiAoaW5mbyAmJiAhdGhpcy5vdXRsaWVyUG9wdXBTaG93blRoaXNSdW4pIHtcbiAgICAgIHRoaXMub3V0bGllclBvcHVwU2hvd25UaGlzUnVuID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheU91dGxpZXJBbGVydCgpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ091dGxpZXIgQWxlcnQhIFNlZSBob3cgdGhhdCBsb25lIGRvdCB0dWdzIHRoZSBjZW50cm9pZD8nKTtcbiAgICAgIHRoaXMudHJpZ2dlckNvbmNlcHRJZlVuc2Vlbignb3V0bGllcnMnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJDb25jZXB0SWZVbnNlZW4oaWQ6IENvbmNlcHRJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnByb2dyZXNzLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhpZCkpIHJldHVybjtcbiAgICB0aGlzLnByb2dyZXNzLnNlZW5Db25jZXB0cy5wdXNoKGlkKTtcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHQgPSBpZDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQb3B1cCgpO1xuICAgIHRoaXMudWkuc2hvd0NvbmNlcHQoaWQpO1xuICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gIH1cblxuICBvcGVuRWxib3dNb2RhbCgpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gICAgdGhpcy51aS5vcGVuRWxib3dDaGFydCh0aGlzLnBvaW50cywgdGhpcy5rLCB0aGlzLnNjZW5hcmlvLm9wdGltYWxLKTtcbiAgfVxuXG4gIG9wZW5DZXJ0aWZpY2F0ZSgpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBvcHVwKCk7XG4gICAgdGhpcy51aS5vcGVuQ2VydGlmaWNhdGUoXG4gICAgICB0aGlzLnByb2dyZXNzLmNvbXBsZXRlZFNjZW5hcmlvcyxcbiAgICAgIHRoaXMucHJvZ3Jlc3Muc2NvcmUsXG4gICAgICB0aGlzLnByb2dyZXNzLmNlcnRpZmljYXRlVW5sb2NrZWQsXG4gICAgKTtcbiAgfVxuXG4gIGRpc21pc3NNb2RhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUNvbmNlcHQgPSBudWxsO1xuICAgIHRoaXMudWkuZGlzbWlzc0FsbE1vZGFscygpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNwYXJrbGVzKG54OiBudW1iZXIsIG55OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWxldHRlID0gW2NvbG9yLCAnI0ZGRDE2NicsICcjMkZBODgwJywgJyNGRkZGRkYnXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoaSAvIGNvdW50KSAqIE1hdGguUEkgKiAyICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40O1xuICAgICAgY29uc3Qgc3BlZWQgPSAwLjA4ICsgTWF0aC5yYW5kb20oKSAqIDAuMTQ7XG4gICAgICB0aGlzLnNwYXJrbGVzLnB1c2goe1xuICAgICAgICB4OiBueCxcbiAgICAgICAgeTogbnksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGVlZCxcbiAgICAgICAgc2l6ZTogNSArIE1hdGgucmFuZG9tKCkgKiA2LFxuICAgICAgICBjb2xvcjogcGFsZXR0ZVtpICUgcGFsZXR0ZS5sZW5ndGhdLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjY1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIHJvdGF0aW9uOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSxcbiAgICAgICAgdlJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY1VJKCk6IHZvaWQge1xuICAgIHRoaXMudWkuc3luY1N0YXRlKHtcbiAgICAgIHNjZW5hcmlvOiB0aGlzLnNjZW5hcmlvLFxuICAgICAgY29tcGxldGVkU2NlbmFyaW9zOiB0aGlzLnByb2dyZXNzLmNvbXBsZXRlZFNjZW5hcmlvcyxcbiAgICAgIGs6IHRoaXMuayxcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgYXV0b1J1bm5pbmc6IHRoaXMuYXV0b1J1bm5pbmcsXG4gICAgICBpdGVyYXRpb246IHRoaXMuaXRlcmF0aW9uLFxuICAgICAgZG90Q291bnQ6IHRoaXMucG9pbnRzLmxlbmd0aCxcbiAgICAgIGluZXJ0aWE6IHRoaXMuaW5lcnRpYSxcbiAgICAgIHNjb3JlOiB0aGlzLnByb2dyZXNzLnNjb3JlLFxuICAgICAgZHJvcE1vZGU6IHRoaXMuZHJvcE1vZGUsXG4gICAgICBzaG93Vm9yb25vaTogdGhpcy5zaG93Vm9yb25vaSxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICB0dXRvcmlhbERvdHNEcm9wcGVkOiB0aGlzLnR1dG9yaWFsRG90c0Ryb3BwZWQsXG4gICAgICByaW5nc1RyaWVkS01lYW5zOiB0aGlzLnJpbmdzVHJpZWRLTWVhbnMsXG4gICAgICBjZXJ0aWZpY2F0ZVVubG9ja2VkOiB0aGlzLnByb2dyZXNzLmNlcnRpZmljYXRlVW5sb2NrZWQsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIGR0KSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcblxuICAgIC8vIERvdCBwb3AtaW4gYW5pbWF0aW9uc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBvaW50cykge1xuICAgICAgaWYgKHAuc3Bhd25BbmltIDwgMSkge1xuICAgICAgICBwLnNwYXduQW5pbSA9IE1hdGgubWluKDEsIHAuc3Bhd25BbmltICsgY2xhbXBlZER0ICogNC41KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTbW9vdGggY2VudHJvaWQgZ2xpZGluZyBhbmltYXRpb25cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2dsaWRpbmcnKSB7XG4gICAgICB0aGlzLmdsaWRlUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLmdsaWRlUHJvZ3Jlc3MgKyBjbGFtcGVkRHQgLyB0aGlzLmdsaWRlRHVyYXRpb24pO1xuICAgICAgY29uc3QgdCA9IDEgLSBNYXRoLnBvdygxIC0gdGhpcy5nbGlkZVByb2dyZXNzLCAzKTsgLy8gRWFzZS1vdXQgY3ViaWNcbiAgICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmNlbnRyb2lkcykge1xuICAgICAgICBjLnggPSBjLnN0YXJ0WCArIChjLnRhcmdldFggLSBjLnN0YXJ0WCkgKiB0O1xuICAgICAgICBjLnkgPSBjLnN0YXJ0WSArIChjLnRhcmdldFkgLSBjLnN0YXJ0WSkgKiB0O1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuZ2xpZGVQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuZmluaXNoR2xpZGUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDaGVja21hcmsgcG9wLWluIG9uIHN0YWJpbGl6ZWQgY2VudHJvaWRzXG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2VudHJvaWRzKSB7XG4gICAgICBpZiAoYy5zdGFiaWxpemVkICYmIGMuY2hlY2tBbmltIDwgMSkge1xuICAgICAgICBjLmNoZWNrQW5pbSA9IE1hdGgubWluKDEsIGMuY2hlY2tBbmltICsgY2xhbXBlZER0ICogMy41KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBdXRvLXJ1biB0aW1lclxuICAgIGlmICh0aGlzLmF1dG9SdW5uaW5nICYmIHRoaXMucGhhc2UgPT09ICdhc3NpZ25lZCcpIHtcbiAgICAgIHRoaXMuYXV0b1RpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmF1dG9UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYXV0b1RpbWVyID0gMC41NTtcbiAgICAgICAgdGhpcy5zdGVwS01lYW5zKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3BhcmtsZXMgdXBkYXRlXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrbGVzW2ldO1xuICAgICAgcy5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIHMueCArPSBzLnZ4ICogY2xhbXBlZER0O1xuICAgICAgcy55ICs9IHMudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBzLnZ4ICo9IDAuOTQ7XG4gICAgICBzLnZ5ICo9IDAuOTQ7XG4gICAgICBzLnJvdGF0aW9uICs9IHMudlJvdCAqIGNsYW1wZWREdDtcbiAgICAgIGlmIChzLmxpZmUgPj0gcy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3BhcmtsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnJhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoe1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjZW5hcmlvOiB0aGlzLnNjZW5hcmlvLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBwb2ludHM6IHRoaXMucG9pbnRzLFxuICAgICAgY2VudHJvaWRzOiB0aGlzLmNlbnRyb2lkcyxcbiAgICAgIHNwYXJrbGVzOiB0aGlzLnNwYXJrbGVzLFxuICAgICAgb3V0bGllckluZm86IHRoaXMub3V0bGllckluZm8sXG4gICAgICBzaG93Vm9yb25vaTogdGhpcy5zaG93Vm9yb25vaSxcbiAgICAgIHRpbWU6IHRoaXMudGltZSxcbiAgICAgIGhvdmVyUG9zOiB0aGlzLmhvdmVyUG9zLFxuICAgICAgZHJvcE1vZGU6IHRoaXMuZHJvcE1vZGUsXG4gICAgICBjYW5Ecm9wRG90czogdGhpcy5zY2VuYXJpby5hbGxvd0Ryb3BEb3RzLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydExvb3AoKTogdm9pZCB7XG4gICAgY29uc3QgdGljayA9ICh0czogbnVtYmVyKSA9PiB7XG4gICAgICB0aGlzLnJhZklkID0gd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICAgIGlmICh0aGlzLmxhc3RUaW1lc3RhbXAgPT09IDApIHRoaXMubGFzdFRpbWVzdGFtcCA9IHRzO1xuICAgICAgY29uc3QgZHQgPSAodHMgLSB0aGlzLmxhc3RUaW1lc3RhbXApIC8gMTAwMDtcbiAgICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IHRzO1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgZmlyc3RDID0gdGhpcy5jZW50cm9pZHNbMF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY2VuYXJpb0lkOiB0aGlzLnNjZW5hcmlvLmlkLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBrOiB0aGlzLmssXG4gICAgICBpdGVyYXRpb246IHRoaXMuaXRlcmF0aW9uLFxuICAgICAgZG90Q291bnQ6IHRoaXMucG9pbnRzLmxlbmd0aCxcbiAgICAgIGluZXJ0aWE6IHRoaXMuaW5lcnRpYSxcbiAgICAgIHNjb3JlOiB0aGlzLnByb2dyZXNzLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBjb21wbGV0ZWRDb3VudDogdGhpcy5wcm9ncmVzcy5jb21wbGV0ZWRTY2VuYXJpb3MubGVuZ3RoLFxuICAgICAgY2VydGlmaWNhdGVVbmxvY2tlZDogdGhpcy5wcm9ncmVzcy5jZXJ0aWZpY2F0ZVVubG9ja2VkLFxuICAgICAgdHV0b3JpYWxTdGVwOiB0aGlzLnR1dG9yaWFsU3RlcCxcbiAgICAgIGFjdGl2ZUNvbmNlcHQ6IHRoaXMuYWN0aXZlQ29uY2VwdCxcbiAgICAgIHBsYXllcjogZmlyc3RDID8geyB4OiBmaXJzdEMueCwgeTogZmlyc3RDLnkgfSA6IHsgeDogMC41LCB5OiAwLjUgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYucmVuZGVyRnJhbWUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWU6ICgpID0+IHNlbGYuc3RhcnRHYW1lKCksXG4gICAgICBzZWxlY3RTY2VuYXJpbzogKGlkOiBTY2VuYXJpb0lkKSA9PiBzZWxmLnNlbGVjdFNjZW5hcmlvKGlkKSxcbiAgICAgIHNldEs6IChrOiBudW1iZXIpID0+IHNlbGYuc2V0SyhrKSxcbiAgICAgIGluaXRDZW50cm9pZHM6ICgpID0+IHNlbGYuaW5pdENlbnRyb2lkcygpLFxuICAgICAgc3RlcEtNZWFuczogKCkgPT4gc2VsZi5zdGVwS01lYW5zKCksXG4gICAgICB0b2dnbGVBdXRvUnVuOiAoKSA9PiBzZWxmLnRvZ2dsZUF1dG9SdW4oKSxcbiAgICAgIHJ1bkRlbnNpdHlNb2RlOiAoKSA9PiBzZWxmLnJ1bkRlbnNpdHlNb2RlKCksXG4gICAgICBvcGVuRWxib3dNb2RhbDogKCkgPT4gc2VsZi5vcGVuRWxib3dNb2RhbCgpLFxuICAgICAgb3BlbkNlcnRpZmljYXRlOiAoKSA9PiBzZWxmLm9wZW5DZXJ0aWZpY2F0ZSgpLFxuICAgICAgZGlzbWlzc01vZGFsOiAoKSA9PiBzZWxmLmRpc21pc3NNb2RhbCgpLFxuICAgICAgZHJvcERvdEF0OiAobng6IG51bWJlciwgbnk6IG51bWJlciwgYXNPdXRsaWVyID0gZmFsc2UpID0+XG4gICAgICAgIHNlbGYuZHJvcERvdEF0KG54LCBueSwgYXNPdXRsaWVyKSxcbiAgICB9O1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCB3aXRoIGZhbGxiYWNrIGZvbnRzIGlmIGZvbnQgbG9hZGluZyBmYWlsc1xuICAgIH1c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
