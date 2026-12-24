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
  var HydraulicsAudio = class {
    audio;
    loaded = false;
    unlocked = false;
    bgmStarted = false;
    // Continuous procedural synth nodes attached to audio.sfxGain
    waterGain = null;
    waterFilter = null;
    turbineOsc = null;
    turbineGain = null;
    ambientStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "surge_spillway_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_hydraulics.mp3",
        click: "assets/audio/sfx_click.wav",
        gate: "assets/audio/sfx_gate_slide.wav",
        alarm: "assets/audio/sfx_alarm.wav",
        crack: "assets/audio/sfx_crack.wav",
        fanfare: "assets/audio/sfx_fanfare.wav"
      });
    }
    unlock() {
      if (!this.unlocked) {
        this.unlocked = true;
        void this.audio.unlock();
        this.initContinuousLoops();
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    initContinuousLoops() {
      if (this.ambientStarted) return;
      const ctx = this.audio.context;
      const bus = this.audio.sfxGain;
      if (!ctx || !bus) return;
      this.ambientStarted = true;
      const bufLen = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.06 * white) / 1.06;
        data[i] = last * 3.2;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 520;
      filter.Q.value = 0.7;
      const waterGain = ctx.createGain();
      waterGain.gain.value = 0;
      noiseSrc.connect(filter);
      filter.connect(waterGain);
      waterGain.connect(bus);
      noiseSrc.start();
      this.waterFilter = filter;
      this.waterGain = waterGain;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = 72;
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = "lowpass";
      humFilter.frequency.value = 220;
      const turbineGain = ctx.createGain();
      turbineGain.gain.value = 0;
      osc.connect(humFilter);
      humFilter.connect(turbineGain);
      turbineGain.connect(bus);
      osc.start();
      this.turbineOsc = osc;
      this.turbineGain = turbineGain;
    }
    /** Modulates continuous water rush & turbine hum smoothly based on simulation flow. */
    updateAmbient(spillwayFlowM3s, powerMW, active) {
      if (!this.ambientStarted || !this.audio.context) return;
      const now = this.audio.context.currentTime;
      const waterNorm = active ? Math.min(1, spillwayFlowM3s / 950) : 0;
      const targetWaterGain = waterNorm > 0.02 ? 0.03 + waterNorm * 0.24 : 0;
      const targetWaterFreq = 340 + waterNorm * 820;
      if (this.waterGain && this.waterFilter) {
        this.waterGain.gain.setTargetAtTime(targetWaterGain, now, 0.12);
        this.waterFilter.frequency.setTargetAtTime(targetWaterFreq, now, 0.12);
      }
      const powerNorm = active ? Math.min(1, powerMW / 160) : 0;
      const targetTurbineGain = powerNorm > 0.04 ? 0.015 + powerNorm * 0.08 : 0;
      const targetTurbineFreq = 64 + powerNorm * 52;
      if (this.turbineGain && this.turbineOsc) {
        this.turbineGain.gain.setTargetAtTime(targetTurbineGain, now, 0.15);
        this.turbineOsc.frequency.setTargetAtTime(targetTurbineFreq, now, 0.15);
      }
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.55, jitter: 0.04, minGapMs: 40 });
    }
    playGateSlide() {
      this.audio.playSfx("gate", { volume: 0.42, jitter: 0.06, minGapMs: 180 });
    }
    playAlarm() {
      this.audio.playSfx("alarm", { volume: 0.5, minGapMs: 1200 });
    }
    playCrack() {
      this.audio.playSfx("crack", { volume: 0.72, jitter: 0.08, minGapMs: 900 });
    }
    playFanfare() {
      this.audio.playSfx("fanfare", { volume: 0.78, minGapMs: 500 });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenarios.ts
  var GLOSSARY = [
    {
      term: "Hydrostatic Pressure",
      plainDefinition: "The push of still water against a wall. It grows steadily with depth \u2014 deep water pushes much harder than shallow water, no matter how wide the lake is!",
      formula: "P = \u03C1 \xB7 g \xB7 h  (Water Density \xD7 Gravity \xD7 Depth)"
    },
    {
      term: "Arch Dam",
      plainDefinition: "A dam curved upstream toward the lake. Instead of holding back water by sheer weight alone, the curve channels water force sideways into the solid canyon rock walls."
    },
    {
      term: "Spillway Gate",
      plainDefinition: "A controllable floodgate near the top of a dam. Opening it releases excess lake water safely downstream before the reservoir overflows."
    },
    {
      term: "Hydrograph",
      plainDefinition: "A storm forecast chart showing how fast rainwater will rush into the reservoir over time. Engineers watch it to lower the lake before big surges hit."
    },
    {
      term: "Flood Stage",
      plainDefinition: "The maximum safe height of the downstream river. Releasing too much water at once pushes the river past its levee and floods the riverside town."
    },
    {
      term: "Hydroelectric Turbine",
      plainDefinition: "A giant spinning waterwheel inside the dam. Flowing lake water spins the turbine to generate clean electricity (measured in megawatts, MW) for the town."
    }
  ];
  var TUTORIAL_STEPS = [
    {
      id: "tut_welcome",
      title: "Welcome, Water-Resources Engineer!",
      term: "Hydrostatic Pressure (P = \u03C1gh)",
      definition: "Water pressure increases linearly with depth \u2014 the deeper the water, the harder it pushes on the dam wall, regardless of how wide the reservoir is.",
      body: "Look at the glowing arrows pressing against the left side of the dam. Short cyan arrows near the top mean light pressure; long amber and red arrows near the bottom mean massive force!",
      tip: "That is why real dams are thicker at the bottom than at the top. Try thickening the Base Wall or adding Arch Curvature to keep stress green.",
      highlightControl: "baseThickness",
      triggerTime: 0.4,
      pauseSim: true
    },
    {
      id: "tut_arch_heatmap",
      title: "Curved Arch Dams & Stress Heat Map",
      term: "Arch Thrust Transfer",
      definition: "Curving a dam into the lake turns water pressure into compression that flows sideways into the solid canyon bedrock \u2014 letting a sleek wall hold back a huge lake!",
      body: "Check the Arch Plan diagram in the upper-right of the canyon view, and toggle the Stress Heat Map button to inspect your wall colors: Green = Safe, Yellow = Caution, Red = Cracking.",
      tip: "Use the Arch Curvature slider to brace your dam against the canyon walls without wasting concrete.",
      highlightControl: "archCurvature",
      triggerTime: 10,
      pauseSim: true
    },
    {
      id: "tut_hydrograph_gate",
      title: "Read the Storm Hydrograph",
      term: "Storm Hydrograph & Spillway",
      definition: "A hydrograph forecasts incoming river surge over time. Opening the Spillway Gate ahead of a storm peak makes room in the reservoir!",
      body: "A gentle spring rain surge is approaching on the Storm Hydrograph chart. Open the Spillway Gate slightly (20\u201345%) to release water smoothly \u2014 without pushing the downstream river over its red Flood Stage line!",
      tip: "Open gates gently before the peak arrives, then close them afterward to save water.",
      highlightControl: "spillwayGate",
      triggerTime: 22,
      pauseSim: true
    },
    {
      id: "tut_turbines",
      title: "Balance Power & Downstream Safety",
      term: "Hydroelectric Power (MW)",
      definition: "Water routed through the Turbine Intake spins generators to power the valley town \u2014 and also helps lower the reservoir safely!",
      body: "Raise the Turbine Intake slider to generate clean electricity and light up the town downstream. Remember: both Spillway + Turbine flows enter the downstream river, so watch the Flood Stage gauge!",
      tip: "Generate your target MWh, keep the town dry, and finish with a healthy reservoir level for an S Grade!",
      highlightControl: "turbineIntake",
      triggerTime: 36,
      pauseSim: true
    }
  ];
  var SCENARIOS = [
    {
      id: "dry_run",
      index: 0,
      name: "Dry-Run Tutorial",
      subtitle: "Gentle Spring Shower \u2014 Learn Hydrostatics & Gates",
      difficulty: "Guided",
      durationSeconds: 65,
      baseInflow: 180,
      peaks: [
        { time: 30, amplitude: 340, spread: 8.5 },
        { time: 50, amplitude: 240, spread: 7 }
      ],
      initialWaterDepth: 40,
      initialDownstreamLevel: 4,
      floodStage: 10,
      targetEnergyMWh: 2.2,
      targetRetainedDepth: 42,
      initialControls: {
        topThickness: 6,
        baseThickness: 16,
        archCurvature: 40,
        spillwayGate: 0,
        turbineIntake: 35,
        showHeatmap: false,
        showPressureArrows: true
      },
      tutorialSteps: TUTORIAL_STEPS
    },
    {
      id: "seasonal_rain",
      index: 1,
      name: "Seasonal Rain",
      subtitle: "Double-Peak Storm \u2014 Proactive Drawdown",
      difficulty: "Moderate",
      durationSeconds: 75,
      baseInflow: 220,
      peaks: [
        { time: 24, amplitude: 580, spread: 7.5 },
        { time: 52, amplitude: 660, spread: 8.5 }
      ],
      initialWaterDepth: 44,
      initialDownstreamLevel: 4.5,
      floodStage: 10,
      targetEnergyMWh: 3.1,
      targetRetainedDepth: 44,
      initialControls: {
        topThickness: 5,
        baseThickness: 14,
        archCurvature: 35,
        spillwayGate: 10,
        turbineIntake: 45
      }
    },
    {
      id: "monsoon_50",
      index: 2,
      name: "50-Year Monsoon",
      subtitle: "Heavy Mountain Surge \u2014 Arch & Levee Mastery",
      difficulty: "Severe",
      durationSeconds: 85,
      baseInflow: 280,
      peaks: [
        { time: 22, amplitude: 740, spread: 7 },
        { time: 48, amplitude: 960, spread: 9 },
        { time: 70, amplitude: 520, spread: 6.5 }
      ],
      initialWaterDepth: 47,
      initialDownstreamLevel: 5,
      floodStage: 10,
      targetEnergyMWh: 3.9,
      targetRetainedDepth: 45,
      initialControls: {
        topThickness: 6,
        baseThickness: 15,
        archCurvature: 40,
        spillwayGate: 15,
        turbineIntake: 50
      }
    },
    {
      id: "monsoon_100",
      index: 3,
      name: "100-Year Super Monsoon",
      subtitle: "Extreme Flood Event \u2014 Full Basin Control",
      difficulty: "Extreme",
      durationSeconds: 95,
      baseInflow: 340,
      peaks: [
        { time: 20, amplitude: 920, spread: 7.5 },
        { time: 46, amplitude: 1260, spread: 9.5 },
        { time: 74, amplitude: 1050, spread: 8 }
      ],
      initialWaterDepth: 50,
      initialDownstreamLevel: 5.2,
      floodStage: 10,
      targetEnergyMWh: 4.8,
      targetRetainedDepth: 46,
      initialControls: {
        topThickness: 6,
        baseThickness: 16,
        archCurvature: 45,
        spillwayGate: 20,
        turbineIntake: 55
      }
    }
  ];
  function evaluateHydrographInflow(scenario, t) {
    let inflow = scenario.baseInflow;
    for (const peak of scenario.peaks) {
      const dt = t - peak.time;
      const gauss = Math.exp(-0.5 * (dt * dt) / (peak.spread * peak.spread));
      inflow += peak.amplitude * gauss;
    }
    return inflow;
  }

  // src/simulation.ts
  var DAM_HEIGHT_M = 60;
  var WATER_DENSITY = 1e3;
  var GRAVITY = 9.81;
  var SLICE_COUNT = 10;
  var RESERVOIR_AREA_FACTOR = 215;
  var MAX_SPILLWAY_FLOW_M3S = 1180;
  var MAX_TURBINE_FLOW_M3S = 390;
  function createDefaultControls(scenario) {
    return {
      topThickness: scenario.initialControls.topThickness ?? 5,
      baseThickness: scenario.initialControls.baseThickness ?? 14,
      archCurvature: scenario.initialControls.archCurvature ?? 35,
      spillwayGate: scenario.initialControls.spillwayGate ?? 0,
      turbineIntake: scenario.initialControls.turbineIntake ?? 40,
      showHeatmap: scenario.initialControls.showHeatmap ?? false,
      showPressureArrows: scenario.initialControls.showPressureArrows ?? true,
      simSpeed: 1
    };
  }
  function createSimState(scenarioIndex, screen = "playing") {
    const idx = Math.max(0, Math.min(SCENARIOS.length - 1, scenarioIndex));
    const scenario = SCENARIOS[idx];
    const controls = createDefaultControls(scenario);
    const inflow = evaluateHydrographInflow(scenario, 0);
    const state = {
      screen,
      scenarioIndex: idx,
      scenario,
      paused: false,
      elapsed: 0,
      waterDepth: scenario.initialWaterDepth,
      inflowM3s: inflow,
      spillwayFlowM3s: 0,
      turbineFlowM3s: 0,
      totalOutflowM3s: 0,
      downstreamLevel: scenario.initialDownstreamLevel,
      powerMW: 0,
      energyMWh: 0,
      damIntegrity: 100,
      townSafety: 100,
      maxStressRatio: 0,
      maxPressureKpa: 0,
      totalThrustMN: 0,
      slices: [],
      crackLevel: 0,
      isHighStress: false,
      isFlooding: false,
      isOvertopping: false,
      peakStressRatio: 0,
      peakDownstreamLevel: scenario.initialDownstreamLevel,
      peakWaterDepth: scenario.initialWaterDepth,
      outflowHistory: [{ t: 0, outflow: 0, inflow }],
      failureReason: "none",
      failureMessage: "",
      report: null,
      activeTutorial: null,
      shownTutorialIds: [],
      score: 0,
      controls,
      turbineAngle: 0,
      wavePhase: 0,
      alarmCooldown: 0,
      crackCooldown: 0
    };
    computeHydraulicsAndStress(state);
    return state;
  }
  function computeHydraulicsAndStress(state) {
    const { controls, waterDepth } = state;
    const effectiveDepth = Math.max(0, Math.min(DAM_HEIGHT_M + 4, waterDepth));
    state.maxPressureKpa = WATER_DENSITY * GRAVITY * effectiveDepth / 1e3;
    state.totalThrustMN = 0.5 * WATER_DENSITY * GRAVITY * effectiveDepth * effectiveDepth / 1e6;
    const archFrac = controls.archCurvature / 100;
    const archResistanceMultiplier = 1 + 0.78 * Math.pow(archFrac, 0.85);
    const slices = [];
    let maxStress = 0;
    for (let i = 0; i < SLICE_COUNT; i++) {
      const fracFromTop = (i + 0.5) / SLICE_COUNT;
      const elevation = DAM_HEIGHT_M * (1 - fracFromTop);
      const waterDepthAtSlice = Math.max(0, effectiveDepth - elevation);
      const pressureKpa = WATER_DENSITY * GRAVITY * waterDepthAtSlice / 1e3;
      const thicknessM = controls.topThickness + (controls.baseThickness - controls.topThickness) * fracFromTop;
      const depthRatio = waterDepthAtSlice / DAM_HEIGHT_M;
      const demand = pressureKpa * (0.72 + 0.58 * depthRatio);
      const archSliceFactor = 1 + (archResistanceMultiplier - 1) * (0.65 + 0.35 * (1 - fracFromTop));
      const capacity = thicknessM * 25.5 * archSliceFactor;
      const stressRatio = waterDepthAtSlice > 0.1 ? demand / Math.max(1, capacity) : 0;
      if (stressRatio > maxStress) {
        maxStress = stressRatio;
      }
      slices.push({
        waterDepthAtSlice,
        elevation,
        pressureKpa,
        thicknessM,
        stressRatio
      });
    }
    state.slices = slices;
    state.maxStressRatio = maxStress;
    const spillwayHead = Math.max(0, effectiveDepth - 12);
    const headFactor = Math.sqrt(spillwayHead / (DAM_HEIGHT_M - 12));
    const gateFrac = controls.spillwayGate / 100;
    const overtopDepth = Math.max(0, waterDepth - DAM_HEIGHT_M);
    const overtopFlow = overtopDepth > 0 ? 480 * Math.pow(overtopDepth, 1.5) : 0;
    state.spillwayFlowM3s = MAX_SPILLWAY_FLOW_M3S * gateFrac * headFactor + overtopFlow;
    const turbineHead = Math.max(0, effectiveDepth - 6);
    const turbineHeadFactor = Math.sqrt(turbineHead / (DAM_HEIGHT_M - 6));
    const turbineFrac = controls.turbineIntake / 100;
    state.turbineFlowM3s = MAX_TURBINE_FLOW_M3S * turbineFrac * turbineHeadFactor;
    state.totalOutflowM3s = state.spillwayFlowM3s + state.turbineFlowM3s;
    const rawMW = 0.88 * WATER_DENSITY * GRAVITY * state.turbineFlowM3s * turbineHead / 1e6;
    state.powerMW = Math.max(0, rawMW);
    state.isHighStress = maxStress >= 0.9;
    state.isOvertopping = overtopDepth > 0.15;
    state.isFlooding = state.downstreamLevel > state.scenario.floodStage;
  }
  function stepSimulation(state, rawDt) {
    const events = {
      triggerAlarm: false,
      triggerCrack: false,
      openedTutorial: false,
      completedStorm: false,
      failedStorm: false
    };
    const animDt = Math.min(0.1, Math.max(0, rawDt));
    state.wavePhase += animDt * 2.4;
    if (state.screen === "title") {
      state.waterDepth = 44 + Math.sin(state.wavePhase * 0.35) * 2.5;
      state.controls.spillwayGate = 22 + Math.sin(state.wavePhase * 0.25) * 10;
      state.controls.turbineIntake = 55;
      computeHydraulicsAndStress(state);
      state.turbineAngle += animDt * (1.8 + state.powerMW / 180 * 6.5);
      return events;
    }
    if (state.screen !== "playing" || state.paused) {
      computeHydraulicsAndStress(state);
      return events;
    }
    const dt = Math.min(0.1, Math.max(0, rawDt)) * state.controls.simSpeed;
    state.elapsed += dt;
    state.alarmCooldown = Math.max(0, state.alarmCooldown - dt);
    state.crackCooldown = Math.max(0, state.crackCooldown - dt);
    if (state.scenario.tutorialSteps && !state.activeTutorial) {
      for (const step of state.scenario.tutorialSteps) {
        if (state.elapsed >= step.triggerTime && !state.shownTutorialIds.includes(step.id)) {
          state.activeTutorial = step;
          state.shownTutorialIds.push(step.id);
          if (step.pauseSim) {
            state.paused = true;
          }
          events.openedTutorial = true;
          break;
        }
      }
    }
    state.inflowM3s = evaluateHydrographInflow(state.scenario, state.elapsed);
    computeHydraulicsAndStress(state);
    state.turbineAngle += dt * (0.4 + state.powerMW / 150 * 8.5);
    const netFlow = state.inflowM3s - state.totalOutflowM3s;
    state.waterDepth = Math.max(8, Math.min(DAM_HEIGHT_M + 3.5, state.waterDepth + netFlow / RESERVOIR_AREA_FACTOR * dt));
    const targetDownstream = 1.6 + state.totalOutflowM3s / 1e3 * 8.4;
    const responseRate = targetDownstream > state.downstreamLevel ? 0.65 : 0.45;
    state.downstreamLevel += (targetDownstream - state.downstreamLevel) * Math.min(1, responseRate * dt);
    state.energyMWh += state.powerMW * dt / 1800;
    state.peakStressRatio = Math.max(state.peakStressRatio, state.maxStressRatio);
    state.peakDownstreamLevel = Math.max(state.peakDownstreamLevel, state.downstreamLevel);
    state.peakWaterDepth = Math.max(state.peakWaterDepth, state.waterDepth);
    const lastHist = state.outflowHistory[state.outflowHistory.length - 1];
    if (!lastHist || state.elapsed - lastHist.t >= 0.5) {
      state.outflowHistory.push({
        t: state.elapsed,
        outflow: state.totalOutflowM3s,
        inflow: state.inflowM3s
      });
    }
    if (state.maxStressRatio >= 0.9) {
      const excess = state.maxStressRatio - 0.88;
      const damageRate = 7.5 + excess * 36;
      state.damIntegrity = Math.max(0, state.damIntegrity - damageRate * dt);
      state.crackLevel = Math.min(1, state.crackLevel + (0.08 + excess * 0.35) * dt);
      if (state.crackCooldown <= 0) {
        events.triggerCrack = true;
        state.crackCooldown = 1.6;
      }
      if (state.alarmCooldown <= 0) {
        events.triggerAlarm = true;
        state.alarmCooldown = 2.4;
      }
    } else if (state.maxStressRatio < 0.75 && state.damIntegrity < 100) {
      state.damIntegrity = Math.min(100, state.damIntegrity + 0.5 * dt);
    }
    if (state.waterDepth > DAM_HEIGHT_M + 0.2) {
      const overtopExcess = state.waterDepth - DAM_HEIGHT_M;
      state.damIntegrity = Math.max(0, state.damIntegrity - (10 + overtopExcess * 12) * dt);
      if (state.alarmCooldown <= 0) {
        events.triggerAlarm = true;
        state.alarmCooldown = 2;
      }
    }
    if (state.downstreamLevel > state.scenario.floodStage) {
      const floodExcess = state.downstreamLevel - state.scenario.floodStage;
      const floodDamage = (8 + floodExcess * 14) * dt;
      state.townSafety = Math.max(0, state.townSafety - floodDamage);
      if (state.alarmCooldown <= 0) {
        events.triggerAlarm = true;
        state.alarmCooldown = 2.2;
      }
    } else if (state.townSafety < 100) {
      state.townSafety = Math.min(100, state.townSafety + 1.2 * dt);
    }
    state.score = Math.round(computeLiveScore(state));
    if (state.damIntegrity <= 0) {
      state.screen = "gameover";
      state.failureReason = state.isOvertopping ? "overtopping" : "dam_collapse";
      state.failureMessage = state.isOvertopping ? "Reservoir water overtopped the dam crest and eroded the foundation! Open the Spillway Gate earlier when you see a storm peak approaching on the hydrograph." : "Hydrostatic water pressure cracked the dam wall! Increase Base Thickness or Arch Curvature to handle deep-water pressure, and check the Stress Heat Map.";
      events.failedStorm = true;
      return events;
    }
    if (state.townSafety <= 0) {
      state.screen = "gameover";
      state.failureReason = "downstream_flood";
      state.failureMessage = "The downstream river surged past Flood Stage and breached the town levee! Release water earlier at a steady pace instead of opening the spillway wide all at once.";
      events.failedStorm = true;
      return events;
    }
    if (state.elapsed >= state.scenario.durationSeconds) {
      state.elapsed = state.scenario.durationSeconds;
      state.report = buildStormReport(state);
      state.score = state.report.totalScore;
      state.screen = "summary";
      events.completedStorm = true;
    }
    return events;
  }
  function computeStructuralEfficiency(controls) {
    const avgThickness = (controls.topThickness + controls.baseThickness) * 0.5;
    const concretePenalty = Math.max(0, (avgThickness - 12.5) * 3.2);
    const taperBonus = controls.baseThickness > controls.topThickness + 3 ? 10 : 0;
    const archBonus = controls.archCurvature / 100 * 14;
    return Math.max(30, Math.min(100, Math.round(86 - concretePenalty + taperBonus + archBonus)));
  }
  function computeLiveScore(state) {
    const energyRatio = Math.min(1.15, state.energyMWh / Math.max(0.1, state.scenario.targetEnergyMWh));
    const safetyRatio = (state.damIntegrity + state.townSafety) / 200;
    const designPct = computeStructuralEfficiency(state.controls) / 100;
    return energyRatio * 400 + safetyRatio * 400 + designPct * 200;
  }
  function buildStormReport(state) {
    const { scenario, energyMWh, waterDepth, damIntegrity, townSafety, controls } = state;
    const energyRatio = Math.min(1.15, energyMWh / Math.max(0.1, scenario.targetEnergyMWh));
    const energyScore = Math.round(Math.min(350, energyRatio * 320));
    const waterSavedPct = Math.max(
      0,
      Math.min(100, Math.round(waterDepth / Math.max(1, scenario.targetRetainedDepth) * 100))
    );
    const waterScore = Math.round(waterSavedPct / 100 * 250);
    const structuralEfficiencyPct = computeStructuralEfficiency(controls);
    const designScore = Math.round(structuralEfficiencyPct / 100 * 150);
    const safetyFrac = (damIntegrity * 0.5 + townSafety * 0.5) / 100;
    const safetyScore = Math.round(safetyFrac * 250);
    const totalScore = energyScore + waterScore + designScore + safetyScore;
    let grade = "C";
    if (totalScore >= 860 && damIntegrity >= 90 && townSafety >= 90) {
      grade = "S";
    } else if (totalScore >= 730) {
      grade = "A";
    } else if (totalScore >= 580) {
      grade = "B";
    }
    let feedback = "";
    if (grade === "S") {
      feedback = "Masterful hydraulic engineering! You tamed the storm surge, powered the valley, conserved reservoir water, and kept stress safely in the green.";
    } else if (grade === "A") {
      feedback = "Great flood control! To reach an S Grade, try trimming excess top-wall concrete with higher arch curvature and keeping turbines humming steadily.";
    } else if (grade === "B") {
      feedback = "The valley survived the storm! Watch the hydrograph earlier to smooth out spillway releases and boost your hydroelectric energy output.";
    } else {
      feedback = "You made it through, though the basin was pushed hard. Use the Stress Heat Map to strengthen weak zones and balance turbine flow with spillway timing.";
    }
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      grade,
      totalScore,
      energyGeneratedMWh: Number(energyMWh.toFixed(2)),
      targetEnergyMWh: scenario.targetEnergyMWh,
      energyScore,
      waterSavedPct,
      waterScore,
      structuralEfficiencyPct,
      designScore,
      safetyScore,
      maxStressPct: Math.round(state.peakStressRatio * 100),
      peakDownstreamM: Number(state.peakDownstreamLevel.toFixed(1)),
      floodStageM: scenario.floodStage,
      feedback
    };
  }

  // src/renderer.ts
  var CanyonRenderer = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    spray = [];
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D canvas context");
      this.ctx = ctx;
      this.resize();
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width || window.innerWidth));
      const h = Math.max(240, Math.floor(rect.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.floor(w * this.dpr);
      this.canvas.height = Math.floor(h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    render(state, dt) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.clearRect(0, 0, w, h);
      const isPortrait = h > w * 1.05;
      const isCompact = w < 720 || h < 480;
      const topPad = isCompact ? 62 : 78;
      const bottomPad = isPortrait ? Math.min(h * 0.42, 330) : isCompact ? 116 : 168;
      const sceneBottom = h - bottomPad;
      const sceneHeight = Math.max(150, sceneBottom - topPad);
      const riverbedY = sceneBottom - Math.min(24, sceneHeight * 0.08);
      const damPxHeight = Math.min(sceneHeight * (isCompact ? 0.68 : 0.76), isPortrait ? 245 : 335);
      const pxPerMeter = damPxHeight / DAM_HEIGHT_M;
      const damCrestY = riverbedY - damPxHeight;
      const damFaceX = Math.round(w * (isPortrait ? 0.4 : 0.42));
      const topThickPx = Math.max(10, state.controls.topThickness * pxPerMeter * 1.35);
      const baseThickPx = Math.max(topThickPx + 6, state.controls.baseThickness * pxPerMeter * 1.35);
      const damCrestRightX = damFaceX + topThickPx;
      const damBaseRightX = damFaceX + baseThickPx;
      this.drawSkyAndGrid(ctx, w, h, state);
      this.drawCanyonBackdrop(ctx, w, h, damFaceX, riverbedY, damCrestY, pxPerMeter);
      this.drawRain(ctx, w, riverbedY, state);
      const waterSurfaceY = riverbedY - state.waterDepth * pxPerMeter;
      this.drawReservoirWater(ctx, damFaceX, waterSurfaceY, riverbedY, damCrestY, pxPerMeter, state);
      this.drawDownstreamBasin(ctx, damBaseRightX, w, riverbedY, pxPerMeter, state);
      this.drawDamStructure(
        ctx,
        damFaceX,
        damCrestRightX,
        damBaseRightX,
        damCrestY,
        riverbedY,
        pxPerMeter,
        state
      );
      this.drawSpillwayCascade(
        ctx,
        damFaceX,
        damCrestRightX,
        damBaseRightX,
        damCrestY,
        riverbedY,
        waterSurfaceY,
        pxPerMeter,
        state,
        dt
      );
      if (state.controls.showPressureArrows) {
        this.drawPressureArrows(ctx, damFaceX, waterSurfaceY, riverbedY, pxPerMeter, state);
      }
      this.drawFoundationBedrock(ctx, w, h, riverbedY);
      if (!isCompact || w >= 620) {
        const insetW = isPortrait ? 132 : 164;
        const insetH = isPortrait ? 86 : 102;
        const insetX = w - insetW - 14;
        const insetY = topPad + 6;
        this.drawArchPlanInset(ctx, insetX, insetY, insetW, insetH, state);
      }
    }
    drawSkyAndGrid(ctx, w, h, state) {
      const stormIntensity = Math.min(1, Math.max(0, (state.inflowM3s - 200) / 1100));
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, stormIntensity > 0.5 ? "#07111c" : "#0b1929");
      grad.addColorStop(0.55, stormIntensity > 0.5 ? "#102031" : "#132a42");
      grad.addColorStop(1, "#09131e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      const minor = 32;
      const major = 128;
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(72, 165, 235, 0.065)";
      ctx.beginPath();
      for (let x = 0; x < w; x += minor) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y < h; y += minor) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(72, 165, 235, 0.13)";
      ctx.beginPath();
      for (let x = 0; x < w; x += major) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = 0; y < h; y += major) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
    }
    drawCanyonBackdrop(ctx, w, _h, damFaceX, riverbedY, damCrestY, pxPerMeter) {
      ctx.fillStyle = "rgba(20, 38, 56, 0.72)";
      ctx.beginPath();
      ctx.moveTo(0, riverbedY);
      ctx.lineTo(0, damCrestY - 26);
      ctx.lineTo(w * 0.16, damCrestY - 52);
      ctx.lineTo(w * 0.34, damCrestY - 14);
      ctx.lineTo(damFaceX + 40, damCrestY + 12);
      ctx.lineTo(w * 0.68, damCrestY - 28);
      ctx.lineTo(w * 0.86, damCrestY - 46);
      ctx.lineTo(w, damCrestY - 18);
      ctx.lineTo(w, riverbedY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1b2c3d";
      ctx.strokeStyle = "rgba(130, 178, 215, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, riverbedY);
      ctx.lineTo(0, damCrestY - 8);
      ctx.lineTo(damFaceX * 0.32, damCrestY + 16);
      ctx.lineTo(damFaceX * 0.68, damCrestY + 34);
      ctx.lineTo(damFaceX + 36, damCrestY + 46);
      ctx.lineTo(w * 0.64, riverbedY - 18 * pxPerMeter);
      ctx.lineTo(w, riverbedY - 14 * pxPerMeter);
      ctx.lineTo(w, riverbedY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    drawRain(ctx, w, riverbedY, state) {
      const intensity = Math.min(1, Math.max(0, (state.inflowM3s - 180) / 900));
      if (intensity < 0.05) return;
      const dropCount = Math.floor(24 + intensity * 78);
      ctx.strokeStyle = `rgba(147, 215, 255, ${0.14 + intensity * 0.28})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < dropCount; i++) {
        const seed = i * 97.31;
        const x = (seed * 13.7 + state.wavePhase * 42) % (w + 60) - 30;
        const y = (seed * 29.1 + state.wavePhase * (180 + intensity * 140)) % riverbedY;
        const len = 10 + intensity * 14;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 3.5, y + len);
      }
      ctx.stroke();
    }
    drawReservoirWater(ctx, damFaceX, waterSurfaceY, riverbedY, damCrestY, pxPerMeter, state) {
      const clampedTopY = Math.min(riverbedY - 4, waterSurfaceY);
      const waterGrad = ctx.createLinearGradient(0, clampedTopY, 0, riverbedY);
      waterGrad.addColorStop(0, "rgba(38, 198, 245, 0.84)");
      waterGrad.addColorStop(0.45, "rgba(18, 118, 196, 0.90)");
      waterGrad.addColorStop(1, "rgba(10, 56, 116, 0.96)");
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.moveTo(0, riverbedY);
      ctx.lineTo(0, clampedTopY);
      const waveAmp = 1.8 + Math.min(3.5, state.inflowM3s / 380);
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const x = i / steps * damFaceX;
        const y = clampedTopY + Math.sin(x * 0.032 + state.wavePhase * 1.4) * waveAmp + Math.cos(x * 0.07 - state.wavePhase * 2.1) * (waveAmp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(damFaceX, riverbedY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = state.isOvertopping ? "#ff6b6b" : "#8cecff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = i / steps * damFaceX;
        const y = clampedTopY + Math.sin(x * 0.032 + state.wavePhase * 1.4) * waveAmp + Math.cos(x * 0.07 - state.wavePhase * 2.1) * (waveAmp * 0.45);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(140, 236, 255, 0.14)";
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      for (let m = 10; m <= 50; m += 10) {
        const y = riverbedY - m * pxPerMeter;
        if (y > clampedTopY + 8) {
          ctx.beginPath();
          ctx.moveTo(42, y);
          ctx.lineTo(damFaceX - 6, y);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(205, 235, 255, 0.85)";
      ctx.font = 'bold 11px "SpaceMono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let m = 10; m <= 60; m += 10) {
        const y = riverbedY - m * pxPerMeter;
        ctx.strokeStyle = m === 60 ? "rgba(255, 196, 86, 0.7)" : "rgba(160, 212, 248, 0.5)";
        ctx.lineWidth = m === 60 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(6, y);
        ctx.lineTo(m === 60 ? 22 : 16, y);
        ctx.stroke();
        ctx.fillStyle = m === 60 ? "#ffd166" : "rgba(195, 228, 250, 0.8)";
        ctx.fillText(m === 60 ? "60m CREST" : `${m}m`, 22, y);
      }
      const badgeY = Math.max(damCrestY - 16, Math.min(riverbedY - 22, clampedTopY - 14));
      const badgeX = Math.min(58, Math.max(14, damFaceX - 146));
      ctx.fillStyle = "rgba(9, 24, 39, 0.86)";
      ctx.strokeStyle = state.isOvertopping ? "#ff5c5c" : "#38bdf8";
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, badgeX, badgeY - 11, 134, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = state.isOvertopping ? "#ff8f8f" : "#e0f7ff";
      ctx.font = 'bold 11px "SpaceMono", monospace';
      ctx.fillText(`LAKE ${state.waterDepth.toFixed(1)}m / 60m`, badgeX + 8, badgeY);
    }
    drawDamStructure(ctx, damFaceX, damCrestRightX, damBaseRightX, damCrestY, riverbedY, pxPerMeter, state) {
      const damHeight = riverbedY - damCrestY;
      if (state.isHighStress || state.isOvertopping) {
        const pulse = 0.45 + 0.45 * Math.sin(state.wavePhase * 4.5);
        ctx.save();
        ctx.shadowColor = `rgba(255, 59, 59, ${0.45 + pulse * 0.45})`;
        ctx.shadowBlur = 24 + pulse * 14;
        ctx.fillStyle = `rgba(255, 59, 59, ${0.18 + pulse * 0.16})`;
        ctx.beginPath();
        ctx.moveTo(damFaceX - 4, damCrestY - 4);
        ctx.lineTo(damCrestRightX + 4, damCrestY - 4);
        ctx.lineTo(damBaseRightX + 6, riverbedY + 2);
        ctx.lineTo(damFaceX - 4, riverbedY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      const concreteGrad = ctx.createLinearGradient(damFaceX, damCrestY, damBaseRightX, riverbedY);
      concreteGrad.addColorStop(0, "#a8bac9");
      concreteGrad.addColorStop(0.5, "#7c91a3");
      concreteGrad.addColorStop(1, "#586c7d");
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(damFaceX, damCrestY);
      ctx.lineTo(damCrestRightX, damCrestY);
      ctx.lineTo(damBaseRightX, riverbedY);
      ctx.lineTo(damFaceX, riverbedY);
      ctx.closePath();
      ctx.fillStyle = concreteGrad;
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = "rgba(22, 36, 48, 0.25)";
      ctx.lineWidth = 1;
      for (let y = damCrestY + 14; y < riverbedY; y += 18) {
        ctx.beginPath();
        ctx.moveTo(damFaceX, y);
        ctx.lineTo(damBaseRightX, y);
        ctx.stroke();
      }
      if (state.controls.archCurvature > 5) {
        const archAlpha = state.controls.archCurvature / 100 * 0.32;
        const archGrad = ctx.createLinearGradient(damFaceX, damCrestY, damFaceX + 26, damCrestY);
        archGrad.addColorStop(0, `rgba(56, 189, 248, ${archAlpha})`);
        archGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = archGrad;
        ctx.fillRect(damFaceX, damCrestY, damBaseRightX - damFaceX, damHeight);
      }
      const sliceH = damHeight / state.slices.length;
      for (let i = 0; i < state.slices.length; i++) {
        const slice = state.slices[i];
        const y0 = damCrestY + i * sliceH;
        if (state.controls.showHeatmap) {
          ctx.fillStyle = this.stressColor(slice.stressRatio, 0.72);
          ctx.fillRect(damFaceX, y0, damBaseRightX - damFaceX, sliceH + 1);
        } else if (slice.stressRatio >= 0.85) {
          const pulse = 0.55 + 0.35 * Math.sin(state.wavePhase * 5);
          const alpha = Math.min(0.75, (slice.stressRatio - 0.82) * 2.2) * pulse;
          ctx.fillStyle = `rgba(255, 52, 52, ${alpha})`;
          ctx.fillRect(damFaceX, y0, damBaseRightX - damFaceX, sliceH + 1);
        }
      }
      if (state.crackLevel > 0.02) {
        ctx.strokeStyle = "#1b0707";
        ctx.lineWidth = 1.6 + state.crackLevel * 1.6;
        const crackCount = Math.max(1, Math.ceil(state.crackLevel * 5));
        for (let c = 0; c < crackCount; c++) {
          const startY = riverbedY - damHeight * (0.14 + c * 0.14);
          const len = (damBaseRightX - damFaceX) * (0.28 + state.crackLevel * 0.55);
          ctx.beginPath();
          ctx.moveTo(damFaceX, startY);
          ctx.lineTo(damFaceX + len * 0.35, startY + 5);
          ctx.lineTo(damFaceX + len * 0.65, startY - 4);
          ctx.lineTo(damFaceX + len, startY + 6);
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.strokeStyle = state.isHighStress ? "#ff6b6b" : "#dbeafe";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(damFaceX, damCrestY);
      ctx.lineTo(damCrestRightX, damCrestY);
      ctx.lineTo(damBaseRightX, riverbedY);
      ctx.lineTo(damFaceX, riverbedY);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.fillRect(damFaceX - 2, damCrestY - 6, damCrestRightX - damFaceX + 4, 6);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1;
      ctx.strokeRect(damFaceX - 2, damCrestY - 6, damCrestRightX - damFaceX + 4, 6);
      const gateTopY = damCrestY + damHeight * 0.14;
      const gateMaxH = Math.max(18, damHeight * 0.13);
      const gateOpenPx = state.controls.spillwayGate / 100 * gateMaxH;
      const gateX = damFaceX + (damCrestRightX - damFaceX) * 0.35;
      const gateW = Math.max(8, (damCrestRightX - damFaceX) * 0.45);
      ctx.fillStyle = "#0f2942";
      ctx.fillRect(damFaceX - 1, gateTopY, damCrestRightX - damFaceX + 12, gateMaxH);
      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 1.4;
      const gateLeafH = Math.max(3, gateMaxH - gateOpenPx);
      ctx.fillRect(gateX, gateTopY, gateW, gateLeafH);
      ctx.strokeRect(gateX, gateTopY, gateW, gateLeafH);
      const penstockY = riverbedY - damHeight * 0.22;
      const turbineX = damBaseRightX - 4;
      const turbineY = riverbedY - 18;
      ctx.strokeStyle = state.turbineFlowM3s > 15 ? "#38bdf8" : "#334155";
      ctx.lineWidth = Math.max(6, pxPerMeter * 1.4);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(damFaceX + 2, penstockY);
      ctx.lineTo(damFaceX + (damBaseRightX - damFaceX) * 0.55, penstockY + 6);
      ctx.lineTo(turbineX, turbineY);
      ctx.stroke();
      if (state.turbineFlowM3s > 10) {
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 7]);
        ctx.lineDashOffset = -state.wavePhase * 28;
        ctx.beginPath();
        ctx.moveTo(damFaceX + 4, penstockY);
        ctx.lineTo(damFaceX + (damBaseRightX - damFaceX) * 0.55, penstockY + 6);
        ctx.lineTo(turbineX, turbineY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const phW = 34;
      const phH = 30;
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = state.powerMW > 20 ? "#fbbf24" : "#64748b";
      ctx.lineWidth = 1.6;
      ctx.fillRect(turbineX - 4, riverbedY - phH, phW, phH);
      ctx.strokeRect(turbineX - 4, riverbedY - phH, phW, phH);
      const cx = turbineX + 13;
      const cy = riverbedY - 15;
      const r = 10;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(state.turbineAngle);
      ctx.strokeStyle = state.powerMW > 15 ? "#fde047" : "#94a3b8";
      ctx.lineWidth = 2;
      for (let b = 0; b < 6; b++) {
        const a = b * Math.PI / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = state.powerMW > 15 ? "#f59e0b" : "#475569";
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (state.controls.showHeatmap || state.isHighStress) {
        const pct = Math.round(state.maxStressRatio * 100);
        const label = `STRESS ${pct}%`;
        const bx = damFaceX + (damCrestRightX - damFaceX) * 0.5;
        const by = damCrestY - 24;
        ctx.fillStyle = "rgba(10, 20, 32, 0.88)";
        ctx.strokeStyle = this.stressColor(state.maxStressRatio, 1);
        ctx.lineWidth = 1.5;
        this.roundRect(ctx, bx - 48, by - 11, 96, 22, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = this.stressColor(state.maxStressRatio, 1);
        ctx.font = 'bold 11px "SpaceMono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, bx, by);
      }
    }
    drawSpillwayCascade(ctx, damFaceX, damCrestRightX, damBaseRightX, damCrestY, riverbedY, waterSurfaceY, pxPerMeter, state, dt) {
      const damHeight = riverbedY - damCrestY;
      const gateTopY = damCrestY + damHeight * 0.14;
      const gateMaxH = Math.max(18, damHeight * 0.13);
      const gateExitX = damCrestRightX + 2;
      const gateExitY = gateTopY + gateMaxH * 0.72;
      const downstreamWaterY = riverbedY - state.downstreamLevel * pxPerMeter * 1.4;
      const flowNorm = Math.min(1, state.spillwayFlowM3s / 1e3);
      if (flowNorm > 0.015) {
        const jetWidth = 4 + flowNorm * 16;
        const landingX = damBaseRightX + 38 + flowNorm * 65;
        const grad = ctx.createLinearGradient(gateExitX, gateExitY, landingX, downstreamWaterY);
        grad.addColorStop(0, "rgba(125, 226, 255, 0.92)");
        grad.addColorStop(0.6, "rgba(56, 189, 248, 0.82)");
        grad.addColorStop(1, "rgba(224, 247, 255, 0.95)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = jetWidth;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(gateExitX, gateExitY);
        ctx.quadraticCurveTo(
          damBaseRightX + 18 + flowNorm * 28,
          gateExitY + (downstreamWaterY - gateExitY) * 0.25,
          landingX,
          downstreamWaterY + 3
        );
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = Math.max(1.5, jetWidth * 0.28);
        ctx.setLineDash([8, 10]);
        ctx.lineDashOffset = -state.wavePhase * 55;
        ctx.beginPath();
        ctx.moveTo(gateExitX, gateExitY);
        ctx.quadraticCurveTo(
          damBaseRightX + 18 + flowNorm * 28,
          gateExitY + (downstreamWaterY - gateExitY) * 0.25,
          landingX,
          downstreamWaterY + 3
        );
        ctx.stroke();
        ctx.setLineDash([]);
        const spawnCount = Math.ceil(flowNorm * 3);
        for (let i = 0; i < spawnCount && this.spray.length < 70; i++) {
          this.spray.push({
            x: landingX + (Math.random() - 0.5) * 18,
            y: downstreamWaterY,
            vx: 15 + Math.random() * 55 * flowNorm,
            vy: -(25 + Math.random() * 55 * flowNorm),
            life: 0,
            maxLife: 0.45 + Math.random() * 0.45,
            size: 2 + Math.random() * 3.5
          });
        }
      }
      if (state.isOvertopping) {
        ctx.strokeStyle = "rgba(186, 230, 253, 0.92)";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(damFaceX, waterSurfaceY);
        ctx.lineTo(damCrestRightX + 4, damCrestY);
        ctx.quadraticCurveTo(damBaseRightX + 20, damCrestY + 40, damBaseRightX + 42, downstreamWaterY);
        ctx.stroke();
      }
      const stepDt = Math.min(0.05, Math.max(1e-3, dt));
      for (let i = this.spray.length - 1; i >= 0; i--) {
        const p = this.spray[i];
        p.life += stepDt;
        if (p.life >= p.maxLife) {
          this.spray.splice(i, 1);
          continue;
        }
        p.x += p.vx * stepDt;
        p.y += p.vy * stepDt;
        p.vy += 120 * stepDt;
        const alpha = (1 - p.life / p.maxLife) * 0.72;
        ctx.fillStyle = `rgba(224, 247, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawDownstreamBasin(ctx, damBaseRightX, w, riverbedY, pxPerMeter, state) {
      const scaleY = pxPerMeter * 1.4;
      const riverTopY = riverbedY - state.downstreamLevel * scaleY;
      const floodStageY = riverbedY - state.scenario.floodStage * scaleY;
      const leveeX = Math.min(w - 115, Math.max(damBaseRightX + 95, w * 0.74));
      const riverGrad = ctx.createLinearGradient(0, riverTopY, 0, riverbedY);
      riverGrad.addColorStop(0, state.isFlooding ? "rgba(248, 113, 113, 0.85)" : "rgba(56, 189, 248, 0.82)");
      riverGrad.addColorStop(1, state.isFlooding ? "rgba(153, 27, 27, 0.92)" : "rgba(12, 74, 110, 0.94)");
      ctx.fillStyle = riverGrad;
      ctx.beginPath();
      ctx.moveTo(damBaseRightX - 4, riverbedY);
      ctx.lineTo(damBaseRightX - 4, riverTopY);
      const span = w - (damBaseRightX - 4);
      for (let i = 0; i <= 20; i++) {
        const x = damBaseRightX - 4 + i / 20 * span;
        const y = riverTopY + Math.sin(x * 0.055 - state.wavePhase * 3.2) * 2.2;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, riverbedY);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = state.isFlooding ? "#ff4d4d" : "rgba(251, 146, 60, 0.8)";
      ctx.lineWidth = state.isFlooding ? 2 : 1.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(damBaseRightX + 24, floodStageY);
      ctx.lineTo(w - 8, floodStageY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = state.isFlooding ? "#ff6b6b" : "#fdba74";
      ctx.font = 'bold 10px "SpaceMono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        `FLOOD STAGE ${state.scenario.floodStage.toFixed(0)}m`,
        damBaseRightX + 34,
        floodStageY - 4
      );
      ctx.restore();
      const townGroundY = floodStageY + 2;
      ctx.fillStyle = "#293b4d";
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(leveeX - 18, riverbedY);
      ctx.lineTo(leveeX, townGroundY);
      ctx.lineTo(w, townGroundY);
      ctx.lineTo(w, riverbedY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const powerGlow = Math.min(1, state.powerMW / 95);
      const houseConfigs = [
        { dx: 12, w: 22, h: 20, roof: 10 },
        { dx: 40, w: 26, h: 28, roof: 12 },
        { dx: 72, w: 20, h: 18, roof: 9 }
      ];
      for (const house of houseConfigs) {
        const hx = leveeX + house.dx;
        if (hx + house.w > w - 6) continue;
        const hy = townGroundY - house.h;
        ctx.fillStyle = state.isFlooding ? "#451a1a" : "#1e293b";
        ctx.strokeStyle = state.isFlooding ? "#f87171" : "#94a3b8";
        ctx.lineWidth = 1.3;
        ctx.fillRect(hx, hy, house.w, house.h);
        ctx.strokeRect(hx, hy, house.w, house.h);
        ctx.fillStyle = state.isFlooding ? "#7f1d1d" : "#334155";
        ctx.beginPath();
        ctx.moveTo(hx - 3, hy);
        ctx.lineTo(hx + house.w * 0.5, hy - house.roof);
        ctx.lineTo(hx + house.w + 3, hy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const winColor = state.isFlooding ? "#ef4444" : powerGlow > 0.1 ? `rgba(253, 224, 71, ${0.35 + powerGlow * 0.65})` : "#334155";
        ctx.fillStyle = winColor;
        ctx.fillRect(hx + 5, hy + 5, 5, 6);
        if (house.w >= 22) {
          ctx.fillRect(hx + house.w - 10, hy + 5, 5, 6);
        }
      }
      ctx.fillStyle = state.isFlooding ? "#fca5a5" : "#cbd5e1";
      ctx.font = 'bold 10px "ChakraPetch", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        state.isFlooding ? "FLOODING!" : "VALLEY TOWN",
        leveeX + 10,
        townGroundY + 5
      );
    }
    drawPressureArrows(ctx, damFaceX, waterSurfaceY, riverbedY, pxPerMeter, state) {
      const waterPx = riverbedY - waterSurfaceY;
      if (waterPx < 24) return;
      const arrowCount = 6;
      const maxArrowLen = Math.min(110, damFaceX * 0.34);
      for (let i = 0; i < arrowCount; i++) {
        const frac = (i + 0.65) / arrowCount;
        const y = waterSurfaceY + frac * waterPx;
        const depthM = (y - waterSurfaceY) / pxPerMeter;
        const pressureKpa = 1e3 * 9.81 * depthM / 1e3;
        const pulse = 1 + 0.06 * Math.sin(state.wavePhase * 3.5 - i * 0.5);
        const len = Math.max(14, depthM / DAM_HEIGHT_M * maxArrowLen * pulse);
        const tipX = damFaceX - 6;
        const startX = tipX - len;
        const norm = Math.min(1, depthM / DAM_HEIGHT_M);
        const color = norm < 0.45 ? "#38bdf8" : norm < 0.78 ? "#fbbf24" : "#fb7185";
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2.2 + norm * 1.4;
        ctx.beginPath();
        ctx.moveTo(startX, y);
        ctx.lineTo(tipX - 7, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tipX, y);
        ctx.lineTo(tipX - 9, y - 4.5);
        ctx.lineTo(tipX - 9, y + 4.5);
        ctx.closePath();
        ctx.fill();
        if (i === arrowCount - 1 || i === 1) {
          ctx.font = 'bold 10px "SpaceMono", monospace';
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "rgba(241, 245, 249, 0.92)";
          ctx.fillText(`${Math.round(pressureKpa)} kPa`, startX - 6, y);
        }
      }
      ctx.save();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(damFaceX - 6, waterSurfaceY);
      ctx.lineTo(damFaceX - 6 - state.waterDepth / DAM_HEIGHT_M * maxArrowLen, riverbedY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    drawFoundationBedrock(ctx, w, h, riverbedY) {
      const rockGrad = ctx.createLinearGradient(0, riverbedY, 0, h);
      rockGrad.addColorStop(0, "#1e2c3a");
      rockGrad.addColorStop(1, "#0c141d");
      ctx.fillStyle = rockGrad;
      ctx.fillRect(0, riverbedY, w, h - riverbedY);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, riverbedY);
      ctx.lineTo(w, riverbedY);
      ctx.stroke();
    }
    /**
     * Draws a crisp blueprint top-down Arch Plan View inset showing how
     * curving the dam into the water channels thrust sideways into canyon rock.
     */
    drawArchPlanInset(ctx, x, y, w, h, state) {
      ctx.save();
      ctx.fillStyle = "rgba(9, 20, 34, 0.84)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#7dd3fc";
      ctx.font = 'bold 10px "ChakraPetch", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("ARCH PLAN (TOP VIEW)", x + 8, y + 6);
      const midY = y + h * 0.56;
      const wallTop = y + 26;
      const wallBot = y + h - 14;
      const damX = x + w * 0.54;
      const bow = state.controls.archCurvature / 100 * 26;
      ctx.fillStyle = "#334155";
      ctx.fillRect(x + 8, wallTop - 4, w - 16, 10);
      ctx.fillRect(x + 8, wallBot - 4, w - 16, 10);
      ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
      ctx.beginPath();
      ctx.moveTo(x + 8, wallTop + 6);
      ctx.lineTo(damX, wallTop + 6);
      ctx.quadraticCurveTo(damX - bow, midY, damX, wallBot - 4);
      ctx.lineTo(x + 8, wallBot - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = state.controls.showHeatmap ? this.stressColor(state.maxStressRatio, 1) : "#e2e8f0";
      ctx.lineWidth = 5 + state.controls.baseThickness / 32 * 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(damX, wallTop + 6);
      ctx.quadraticCurveTo(damX - bow, midY, damX, wallBot - 4);
      ctx.stroke();
      if (state.controls.archCurvature >= 15) {
        const pulse = 0.65 + 0.35 * Math.sin(state.wavePhase * 3);
        ctx.strokeStyle = `rgba(52, 211, 153, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(damX - bow * 0.35, wallTop + 16);
        ctx.lineTo(damX + 8, wallTop + 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(damX - bow * 0.35, wallBot - 14);
        ctx.lineTo(damX + 8, wallBot);
        ctx.stroke();
      }
      ctx.fillStyle = "#cbd5e1";
      ctx.font = 'bold 9px "SpaceMono", monospace';
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      const modeLabel = state.controls.archCurvature < 20 ? "GRAVITY WALL" : state.controls.archCurvature < 65 ? "ARCH-GRAVITY" : "CANYON ARCH";
      ctx.fillText(modeLabel, x + w - 8, y + h - 4);
      ctx.restore();
    }
    stressColor(ratio, alpha) {
      if (ratio < 0.65) {
        return `rgba(34, 197, 94, ${alpha})`;
      }
      if (ratio < 0.9) {
        return `rgba(250, 204, 21, ${alpha})`;
      }
      return `rgba(239, 68, 68, ${alpha})`;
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
  function drawHydrograph(canvas, state) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(180, Math.floor(rect.width || 240));
    const h = Math.max(66, Math.floor(rect.height || 84));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const padL = 6;
    const padR = 6;
    const padT = 12;
    const padB = 14;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const dur = state.scenario.durationSeconds;
    let maxInflow = 650;
    const samples = 64;
    const inflowVals = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples * dur;
      const v = evaluateHydrographInflow(state.scenario, t);
      inflowVals.push(v);
      if (v > maxInflow) maxInflow = v;
    }
    const yMax = maxInflow * 1.12;
    const safeOutflowY = padT + plotH * (1 - Math.min(1, 980 / yMax));
    ctx.strokeStyle = "rgba(251, 146, 60, 0.45)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, safeOutflowY);
    ctx.lineTo(w - padR, safeOutflowY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
    ctx.beginPath();
    ctx.moveTo(padL, padT + plotH);
    for (let i = 0; i <= samples; i++) {
      const x = padL + i / samples * plotW;
      const y = padT + plotH * (1 - inflowVals[i] / yMax);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w - padR, padT + plotH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const x = padL + i / samples * plotW;
      const y = padT + plotH * (1 - inflowVals[i] / yMax);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (state.outflowHistory.length > 1) {
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < state.outflowHistory.length; i++) {
        const pt = state.outflowHistory[i];
        const x = padL + Math.min(1, pt.t / dur) * plotW;
        const y = padT + plotH * (1 - Math.min(1, pt.outflow / yMax));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    const nowX = padL + Math.min(1, state.elapsed / dur) * plotW;
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(nowX, padT - 4);
    ctx.lineTo(nowX, padT + plotH);
    ctx.stroke();
    ctx.font = 'bold 9px "SpaceMono", monospace';
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText(`IN ${Math.round(state.inflowM3s)}`, padL + 2, 1);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fcd34d";
    ctx.fillText(`OUT ${Math.round(state.totalOutflowM3s)} m\xB3/s`, w - padR - 2, 1);
    const rem = Math.max(0, Math.ceil(dur - state.elapsed));
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`${rem}s left`, w - padR - 2, h - 1);
  }

  // src/ui.ts
  var HydraulicsUI = class {
    callbacks;
    // Root overlays
    titleOverlay;
    hudLayer;
    tutorialModal;
    glossaryModal;
    summaryModal;
    gameoverModal;
    // Title controls
    scenarioListEl;
    startPrimaryBtn;
    // Top HUD telemetry
    scenarioTitleEl;
    powerValEl;
    energyValEl;
    integrityBarEl;
    integrityValEl;
    safetyBarEl;
    safetyValEl;
    pauseBtn;
    speedBtn;
    muteBtn;
    glossaryBtn;
    // Control deck sliders & toggles
    topThickSlider;
    topThickVal;
    baseThickSlider;
    baseThickVal;
    archSlider;
    archVal;
    gateSlider;
    gateVal;
    turbineSlider;
    turbineVal;
    heatmapBtn;
    arrowsBtn;
    hydrographCanvas;
    // Tutorial modal elements
    tutTitleEl;
    tutTermBoxEl;
    tutTermEl;
    tutDefEl;
    tutBodyEl;
    tutTipEl;
    tutContinueBtn;
    // Summary modal elements
    sumGradeBadgeEl;
    sumTitleEl;
    sumScoreEl;
    sumBreakdownEl;
    sumFeedbackEl;
    sumNextBtn;
    sumReplayBtn;
    // Game Over modal elements
    goReasonEl;
    goMessageEl;
    goRetryBtn;
    goMenuBtn;
    // Mobile tab toggle (for portrait phones so controls don't crowd the canyon)
    deckTabDesignBtn;
    deckTabOpsBtn;
    designGroupEl;
    opsGroupEl;
    lastTutorialId = null;
    lastScreen = "";
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.titleOverlay = this.el("title-overlay");
      this.hudLayer = this.el("hud-layer");
      this.tutorialModal = this.el("tutorial-modal");
      this.glossaryModal = this.el("glossary-modal");
      this.summaryModal = this.el("summary-modal");
      this.gameoverModal = this.el("gameover-modal");
      this.scenarioListEl = this.el("scenario-list");
      this.startPrimaryBtn = this.el("btn-start-primary");
      this.scenarioTitleEl = this.el("hud-scenario-name");
      this.powerValEl = this.el("hud-power-val");
      this.energyValEl = this.el("hud-energy-val");
      this.integrityBarEl = this.el("hud-integrity-bar");
      this.integrityValEl = this.el("hud-integrity-val");
      this.safetyBarEl = this.el("hud-safety-bar");
      this.safetyValEl = this.el("hud-safety-val");
      this.pauseBtn = this.el("btn-pause");
      this.speedBtn = this.el("btn-speed");
      this.muteBtn = this.el("btn-mute");
      this.glossaryBtn = this.el("btn-glossary");
      this.topThickSlider = this.el("slider-top");
      this.topThickVal = this.el("val-top");
      this.baseThickSlider = this.el("slider-base");
      this.baseThickVal = this.el("val-base");
      this.archSlider = this.el("slider-arch");
      this.archVal = this.el("val-arch");
      this.gateSlider = this.el("slider-gate");
      this.gateVal = this.el("val-gate");
      this.turbineSlider = this.el("slider-turbine");
      this.turbineVal = this.el("val-turbine");
      this.heatmapBtn = this.el("btn-heatmap");
      this.arrowsBtn = this.el("btn-arrows");
      this.hydrographCanvas = this.el("hydrograph-canvas");
      this.tutTitleEl = this.el("tut-title");
      this.tutTermBoxEl = this.el("tut-term-box");
      this.tutTermEl = this.el("tut-term");
      this.tutDefEl = this.el("tut-def");
      this.tutBodyEl = this.el("tut-body");
      this.tutTipEl = this.el("tut-tip");
      this.tutContinueBtn = this.el("btn-tut-continue");
      this.sumGradeBadgeEl = this.el("sum-grade-badge");
      this.sumTitleEl = this.el("sum-title");
      this.sumScoreEl = this.el("sum-score");
      this.sumBreakdownEl = this.el("sum-breakdown");
      this.sumFeedbackEl = this.el("sum-feedback");
      this.sumNextBtn = this.el("btn-sum-next");
      this.sumReplayBtn = this.el("btn-sum-replay");
      this.goReasonEl = this.el("go-reason");
      this.goMessageEl = this.el("go-message");
      this.goRetryBtn = this.el("btn-go-retry");
      this.goMenuBtn = this.el("btn-go-menu");
      this.deckTabDesignBtn = this.el("tab-design");
      this.deckTabOpsBtn = this.el("tab-ops");
      this.designGroupEl = this.el("group-design");
      this.opsGroupEl = this.el("group-ops");
      this.populateGlossary();
      this.bindEvents();
    }
    getHydrographCanvas() {
      return this.hydrographCanvas;
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing required UI element #${id}`);
      return node;
    }
    populateGlossary() {
      const list = this.el("glossary-list");
      list.innerHTML = GLOSSARY.map(
        (g) => `
      <div class="glossary-item">
        <div class="glossary-term">${g.term}</div>
        ${g.formula ? `<div class="glossary-formula">${g.formula}</div>` : ""}
        <div class="glossary-def">${g.plainDefinition}</div>
      </div>`
      ).join("");
    }
    renderScenarioCards(save) {
      this.scenarioListEl.innerHTML = SCENARIOS.map((sc) => {
        const grade = save.bestGrades[sc.id];
        const badgeHtml = grade ? `<span class="sc-grade grade-${grade.toLowerCase()}">${grade}</span>` : `<span class="sc-diff">${sc.difficulty}</span>`;
        return `
        <button class="scenario-card" data-scenario-idx="${sc.index}">
          <div class="sc-card-top">
            <span class="sc-name">${sc.index + 1}. ${sc.name}</span>
            ${badgeHtml}
          </div>
          <div class="sc-sub">${sc.subtitle}</div>
        </button>`;
      }).join("");
      this.scenarioListEl.querySelectorAll(".scenario-card").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.scenarioIdx ?? 0);
          this.callbacks.onStartScenario(idx);
        });
      });
      const recommendedIdx = save.tutorialCompleted ? Math.min(SCENARIOS.length - 1, save.unlockedScenarioIndex) : 0;
      this.startPrimaryBtn.textContent = save.tutorialCompleted ? `Launch: ${SCENARIOS[recommendedIdx].name}` : "Start Dry-Run Tutorial";
      this.startPrimaryBtn.dataset.recommendedIdx = String(recommendedIdx);
    }
    bindEvents() {
      this.startPrimaryBtn.addEventListener("click", () => {
        const idx = Number(this.startPrimaryBtn.dataset.recommendedIdx ?? 0);
        this.callbacks.onStartScenario(idx);
      });
      this.pauseBtn.addEventListener("click", () => this.callbacks.onTogglePause());
      this.muteBtn.addEventListener("click", () => this.callbacks.onToggleMute());
      this.speedBtn.addEventListener("click", () => {
        const cur = Number(this.speedBtn.dataset.speed ?? 1);
        this.callbacks.onControlChange("simSpeed", cur === 1 ? 2 : 1);
      });
      this.el("btn-menu-home").addEventListener("click", () => this.callbacks.onReturnTitle());
      this.glossaryBtn.addEventListener("click", () => {
        this.glossaryModal.classList.remove("hidden");
      });
      this.el("btn-glossary-close").addEventListener("click", () => {
        this.glossaryModal.classList.add("hidden");
      });
      this.topThickSlider.addEventListener("input", () => {
        this.callbacks.onControlChange("topThickness", Number(this.topThickSlider.value));
      });
      this.baseThickSlider.addEventListener("input", () => {
        this.callbacks.onControlChange("baseThickness", Number(this.baseThickSlider.value));
      });
      this.archSlider.addEventListener("input", () => {
        this.callbacks.onControlChange("archCurvature", Number(this.archSlider.value));
      });
      this.gateSlider.addEventListener("input", () => {
        this.callbacks.onControlChange("spillwayGate", Number(this.gateSlider.value));
      });
      this.turbineSlider.addEventListener("input", () => {
        this.callbacks.onControlChange("turbineIntake", Number(this.turbineSlider.value));
      });
      this.heatmapBtn.addEventListener("click", () => {
        const active = this.heatmapBtn.classList.contains("active");
        this.callbacks.onControlChange("showHeatmap", !active);
      });
      this.arrowsBtn.addEventListener("click", () => {
        const active = this.arrowsBtn.classList.contains("active");
        this.callbacks.onControlChange("showPressureArrows", !active);
      });
      this.tutContinueBtn.addEventListener("click", () => this.callbacks.onDismissTutorial());
      this.sumNextBtn.addEventListener("click", () => this.callbacks.onNextScenario());
      this.sumReplayBtn.addEventListener("click", () => this.callbacks.onRestart());
      this.el("btn-sum-menu").addEventListener("click", () => this.callbacks.onReturnTitle());
      this.goRetryBtn.addEventListener("click", () => this.callbacks.onRestart());
      this.goMenuBtn.addEventListener("click", () => this.callbacks.onReturnTitle());
      this.deckTabDesignBtn.addEventListener("click", () => {
        this.deckTabDesignBtn.classList.add("active");
        this.deckTabOpsBtn.classList.remove("active");
        this.designGroupEl.classList.remove("mobile-hidden");
        this.opsGroupEl.classList.add("mobile-hidden");
      });
      this.deckTabOpsBtn.addEventListener("click", () => {
        this.deckTabOpsBtn.classList.add("active");
        this.deckTabDesignBtn.classList.remove("active");
        this.opsGroupEl.classList.remove("mobile-hidden");
        this.designGroupEl.classList.add("mobile-hidden");
      });
    }
    sync(state, muted) {
      if (this.lastScreen !== state.screen) {
        this.lastScreen = state.screen;
        this.titleOverlay.classList.toggle("hidden", state.screen !== "title");
        this.hudLayer.classList.toggle("hidden", state.screen === "title");
        this.summaryModal.classList.toggle("hidden", state.screen !== "summary");
        this.gameoverModal.classList.toggle("hidden", state.screen !== "gameover");
        if (state.screen === "summary" && state.report) {
          this.renderSummary(state);
        } else if (state.screen === "gameover") {
          this.renderGameOver(state);
        }
      }
      this.muteBtn.textContent = muted ? "Sound Off" : "Sound On";
      this.muteBtn.classList.toggle("muted", muted);
      if (state.screen === "title") return;
      this.scenarioTitleEl.textContent = state.scenario.name;
      this.powerValEl.textContent = `${Math.round(state.powerMW)} MW`;
      this.energyValEl.textContent = `${state.energyMWh.toFixed(2)} / ${state.scenario.targetEnergyMWh.toFixed(1)} MWh`;
      const integrityPct = Math.round(state.damIntegrity);
      this.integrityValEl.textContent = `${integrityPct}%`;
      this.integrityBarEl.style.width = `${integrityPct}%`;
      this.integrityBarEl.className = `meter-fill ${integrityPct > 70 ? "ok" : integrityPct > 35 ? "warn" : "crit"}`;
      const safetyPct = Math.round(state.townSafety);
      this.safetyValEl.textContent = `${safetyPct}%`;
      this.safetyBarEl.style.width = `${safetyPct}%`;
      this.safetyBarEl.className = `meter-fill ${safetyPct > 70 ? "ok" : safetyPct > 35 ? "warn" : "crit"}`;
      this.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
      this.speedBtn.textContent = `${state.controls.simSpeed}x`;
      this.speedBtn.dataset.speed = String(state.controls.simSpeed);
      this.topThickSlider.value = String(state.controls.topThickness);
      this.topThickVal.textContent = `${state.controls.topThickness}m`;
      this.baseThickSlider.value = String(state.controls.baseThickness);
      this.baseThickVal.textContent = `${state.controls.baseThickness}m`;
      this.archSlider.value = String(state.controls.archCurvature);
      this.archVal.textContent = `${state.controls.archCurvature}%`;
      this.gateSlider.value = String(Math.round(state.controls.spillwayGate));
      this.gateVal.textContent = `${Math.round(state.controls.spillwayGate)}%`;
      this.turbineSlider.value = String(Math.round(state.controls.turbineIntake));
      this.turbineVal.textContent = `${Math.round(state.controls.turbineIntake)}%`;
      this.heatmapBtn.classList.toggle("active", state.controls.showHeatmap);
      this.heatmapBtn.textContent = state.controls.showHeatmap ? "Heat Map: ON" : "Heat Map: OFF";
      this.arrowsBtn.classList.toggle("active", state.controls.showPressureArrows);
      const effEl = document.getElementById("val-efficiency");
      if (effEl) {
        effEl.textContent = `${computeStructuralEfficiency(state.controls)}%`;
      }
      const tutId = state.activeTutorial ? state.activeTutorial.id : null;
      if (tutId !== this.lastTutorialId) {
        this.lastTutorialId = tutId;
        if (state.activeTutorial) {
          const t = state.activeTutorial;
          this.tutTitleEl.textContent = t.title;
          if (t.term && t.definition) {
            this.tutTermBoxEl.classList.remove("hidden");
            this.tutTermEl.textContent = t.term;
            this.tutDefEl.textContent = t.definition;
          } else {
            this.tutTermBoxEl.classList.add("hidden");
          }
          this.tutBodyEl.textContent = t.body;
          this.tutTipEl.textContent = t.tip;
          this.tutorialModal.classList.remove("hidden");
        } else {
          this.tutorialModal.classList.add("hidden");
        }
      }
    }
    renderSummary(state) {
      const r = state.report;
      if (!r) return;
      this.sumGradeBadgeEl.textContent = r.grade;
      this.sumGradeBadgeEl.className = `grade-badge grade-${r.grade.toLowerCase()}`;
      this.sumTitleEl.textContent = `${r.scenarioName} \u2014 Complete!`;
      this.sumScoreEl.textContent = `${r.totalScore} / 1000 PTS`;
      this.sumBreakdownEl.innerHTML = `
      <div class="stat-row">
        <span>Hydroelectric Energy</span>
        <strong>${r.energyGeneratedMWh} / ${r.targetEnergyMWh} MWh (+${r.energyScore})</strong>
      </div>
      <div class="stat-row">
        <span>Water Conservation</span>
        <strong>${r.waterSavedPct}% Retained (+${r.waterScore})</strong>
      </div>
      <div class="stat-row">
        <span>Dam & Town Safety</span>
        <strong>Max Stress ${r.maxStressPct}% \xB7 Peak River ${r.peakDownstreamM}m (+${r.safetyScore})</strong>
      </div>
      <div class="stat-row">
        <span>Arch & Concrete Efficiency</span>
        <strong>${r.structuralEfficiencyPct}% (+${r.designScore})</strong>
      </div>
    `;
      this.sumFeedbackEl.textContent = r.feedback;
      const hasNext = state.scenarioIndex < SCENARIOS.length - 1;
      this.sumNextBtn.classList.toggle("hidden", !hasNext);
      if (hasNext) {
        this.sumNextBtn.textContent = `Next: ${SCENARIOS[state.scenarioIndex + 1].name}`;
      }
    }
    renderGameOver(state) {
      const titles = {
        dam_collapse: "Structural Wall Fracture!",
        overtopping: "Crest Overtopping Failure!",
        downstream_flood: "Downstream Levee Breached!"
      };
      this.goReasonEl.textContent = titles[state.failureReason] ?? "Basin Emergency!";
      this.goMessageEl.textContent = state.failureMessage;
    }
  };

  // src/main.ts
  var SAVE_KEY = "surge_spillway_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    tutorialCompleted: false,
    unlockedScenarioIndex: 0,
    bestGrades: {},
    bestScores: {},
    highScore: 0
  };
  var GRADE_RANK = { C: 1, B: 2, A: 3, S: 4 };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
    const obj = raw;
    return {
      schemaVersion: 1,
      tutorialCompleted: Boolean(obj.tutorialCompleted),
      unlockedScenarioIndex: Number.isFinite(obj.unlockedScenarioIndex) ? Math.max(0, Math.min(SCENARIOS.length - 1, Number(obj.unlockedScenarioIndex))) : 0,
      bestGrades: obj.bestGrades && typeof obj.bestGrades === "object" ? { ...obj.bestGrades } : {},
      bestScores: obj.bestScores && typeof obj.bestScores === "object" ? { ...obj.bestScores } : {},
      highScore: Number.isFinite(obj.highScore) ? Number(obj.highScore) : 0
    };
  }
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600))
      ]);
    }
    const canvas = document.getElementById("canyon-canvas");
    if (!canvas) throw new Error("Missing #canyon-canvas");
    const renderer = new CanyonRenderer(canvas);
    const audio = new HydraulicsAudio();
    void audio.preload();
    let saveData = hydrateSave(await loadState(SAVE_KEY, DEFAULT_SAVE));
    let state = createSimState(0, "title");
    const persistProgress = async () => {
      await saveState(SAVE_KEY, saveData);
    };
    const recordStormCompletion = () => {
      if (!state.report) return;
      const r = state.report;
      if (state.scenarioIndex === 0) {
        saveData.tutorialCompleted = true;
      }
      if (state.scenarioIndex + 1 > saveData.unlockedScenarioIndex) {
        saveData.unlockedScenarioIndex = Math.min(SCENARIOS.length - 1, state.scenarioIndex + 1);
      }
      const prevGrade = saveData.bestGrades[r.scenarioId];
      if (!prevGrade || GRADE_RANK[r.grade] > GRADE_RANK[prevGrade]) {
        saveData.bestGrades[r.scenarioId] = r.grade;
      }
      saveData.bestScores[r.scenarioId] = Math.max(saveData.bestScores[r.scenarioId] ?? 0, r.totalScore);
      saveData.highScore = Math.max(saveData.highScore, r.totalScore);
      ui.renderScenarioCards(saveData);
      void persistProgress();
    };
    const startScenario = (index) => {
      audio.unlock();
      audio.playClick();
      state = createSimState(index, "playing");
      ui.sync(state, audio.isMuted());
    };
    const setControl = (key, value) => {
      audio.unlock();
      state.controls[key] = value;
      if (key === "spillwayGate" || key === "turbineIntake") {
        audio.playGateSlide();
      } else {
        audio.playClick();
      }
    };
    const ui = new HydraulicsUI({
      onStartScenario: (idx) => startScenario(idx),
      onControlChange: (k, v) => setControl(k, v),
      onTogglePause: () => {
        audio.unlock();
        audio.playClick();
        if (state.screen === "playing" && !state.activeTutorial) {
          state.paused = !state.paused;
        }
      },
      onToggleMute: () => {
        audio.unlock();
        audio.toggleMute();
        ui.sync(state, audio.isMuted());
      },
      onRestart: () => startScenario(state.scenarioIndex),
      onNextScenario: () => startScenario(Math.min(SCENARIOS.length - 1, state.scenarioIndex + 1)),
      onReturnTitle: () => {
        audio.playClick();
        state = createSimState(0, "title");
        ui.renderScenarioCards(saveData);
        ui.sync(state, audio.isMuted());
      },
      onDismissTutorial: () => {
        audio.unlock();
        audio.playClick();
        state.activeTutorial = null;
        state.paused = false;
        ui.sync(state, audio.isMuted());
      }
    });
    ui.renderScenarioCards(saveData);
    ui.sync(state, audio.isMuted());
    const unlockOnce = () => {
      audio.unlock();
    };
    window.addEventListener("pointerdown", unlockOnce, { once: true });
    window.addEventListener("keydown", unlockOnce, { once: true });
    window.addEventListener("keydown", (e) => {
      if (state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        startScenario(saveData.tutorialCompleted ? saveData.unlockedScenarioIndex : 0);
        return;
      }
      if (state.screen !== "playing") return;
      if (state.activeTutorial && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        state.activeTutorial = null;
        state.paused = false;
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        state.paused = !state.paused;
      } else if (e.key.toLowerCase() === "h") {
        setControl("showHeatmap", !state.controls.showHeatmap);
      } else if (e.key.toLowerCase() === "q") {
        setControl("spillwayGate", Math.min(100, state.controls.spillwayGate + 5));
      } else if (e.key.toLowerCase() === "a") {
        setControl("spillwayGate", Math.max(0, state.controls.spillwayGate - 5));
      } else if (e.key.toLowerCase() === "w") {
        setControl("turbineIntake", Math.min(100, state.controls.turbineIntake + 5));
      } else if (e.key.toLowerCase() === "s") {
        setControl("turbineIntake", Math.max(0, state.controls.turbineIntake - 5));
      }
    });
    const onResize = () => {
      renderer.resize();
    };
    window.addEventListener("resize", onResize);
    const unsubscribeAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: saveData }), {
      intervalMs: 15e3
    });
    window.addEventListener("beforeunload", () => unsubscribeAutoSave());
    const processEvents = (events) => {
      if (events.triggerCrack) audio.playCrack();
      else if (events.triggerAlarm) audio.playAlarm();
      if (events.completedStorm) {
        audio.playFanfare();
        recordStormCompletion();
      } else if (events.failedStorm) {
        audio.playCrack();
      }
    };
    const gameHandle = {
      get state() {
        return {
          screen: state.screen,
          score: state.score,
          lives: state.damIntegrity > 0 && state.townSafety > 0 ? 1 : 0,
          player: {
            scenarioIndex: state.scenarioIndex,
            waterDepth: Number(state.waterDepth.toFixed(2)),
            downstreamLevel: Number(state.downstreamLevel.toFixed(2)),
            damIntegrity: Math.round(state.damIntegrity),
            townSafety: Math.round(state.townSafety),
            powerMW: Math.round(state.powerMW),
            energyMWh: Number(state.energyMWh.toFixed(3)),
            maxStressRatio: Number(state.maxStressRatio.toFixed(3)),
            elapsed: Number(state.elapsed.toFixed(2)),
            duration: state.scenario.durationSeconds,
            paused: state.paused,
            activeTutorialId: state.activeTutorial ? state.activeTutorial.id : null
          }
        };
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          const ev = stepSimulation(state, dt);
          if (ev.completedStorm) recordStormCompletion();
        }
        renderer.render(state, 0.016);
        drawHydrograph(ui.getHydrographCanvas(), state);
        ui.sync(state, audio.isMuted());
      },
      pause() {
        state.paused = true;
      },
      resume() {
        state.paused = false;
      },
      startScenario(index = 0) {
        startScenario(index);
      },
      setControl(key, value) {
        setControl(key, value);
        ui.sync(state, audio.isMuted());
      },
      dismissTutorial() {
        state.activeTutorial = null;
        state.paused = false;
        ui.sync(state, audio.isMuted());
      }
    };
    window.game = gameHandle;
    let lastTime = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(1e-3, (now - lastTime) / 1e3));
      lastTime = now;
      const events = stepSimulation(state, dt);
      processEvents(events);
      const activeAudio = state.screen === "playing" && !state.paused;
      audio.updateAmbient(state.spillwayFlowM3s, state.powerMW, activeAudio);
      renderer.render(state, dt);
      if (state.screen !== "title") {
        drawHydrograph(ui.getHydrographCanvas(), state);
      }
      ui.sync(state, audio.isMuted());
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmFyaW9zLnRzIiwgIi4uL3NyYy9zaW11bGF0aW9uLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBIeWRyYXVsaWNzQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgdW5sb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgLy8gQ29udGludW91cyBwcm9jZWR1cmFsIHN5bnRoIG5vZGVzIGF0dGFjaGVkIHRvIGF1ZGlvLnNmeEdhaW5cbiAgcHJpdmF0ZSB3YXRlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd2F0ZXJGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0dXJiaW5lT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHR1cmJpbmVHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFtYmllbnRTdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc3VyZ2Vfc3BpbGx3YXlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2h5ZHJhdWxpY3MubXAzJyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgICAgZ2F0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfZ2F0ZV9zbGlkZS53YXYnLFxuICAgICAgYWxhcm06ICdhc3NldHMvYXVkaW8vc2Z4X2FsYXJtLndhdicsXG4gICAgICBjcmFjazogJ2Fzc2V0cy9hdWRpby9zZnhfY3JhY2sud2F2JyxcbiAgICAgIGZhbmZhcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZhbmZhcmUud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9jaygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgICAgdm9pZCB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdGhpcy5pbml0Q29udGludW91c0xvb3BzKCk7XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbml0Q29udGludW91c0xvb3BzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFtYmllbnRTdGFydGVkKSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhYnVzKSByZXR1cm47XG4gICAgdGhpcy5hbWJpZW50U3RhcnRlZCA9IHRydWU7XG5cbiAgICAvLyAxLiBSdXNoaW5nIHNwaWxsd2F5IHdhdGVyOiBsb29wZWQgZmlsdGVyZWQgcGluay1pc2ggbm9pc2VcbiAgICBjb25zdCBidWZMZW4gPSBjdHguc2FtcGxlUmF0ZSAqIDI7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZMZW4sIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBkYXRhID0gYnVmZmVyLmdldENoYW5uZWxEYXRhKDApO1xuICAgIGxldCBsYXN0ID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZkxlbjsgaSsrKSB7XG4gICAgICBjb25zdCB3aGl0ZSA9IE1hdGgucmFuZG9tKCkgKiAyIC0gMTtcbiAgICAgIGxhc3QgPSAobGFzdCArIDAuMDYgKiB3aGl0ZSkgLyAxLjA2O1xuICAgICAgZGF0YVtpXSA9IGxhc3QgKiAzLjI7XG4gICAgfVxuXG4gICAgY29uc3Qgbm9pc2VTcmMgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgbm9pc2VTcmMuYnVmZmVyID0gYnVmZmVyO1xuICAgIG5vaXNlU3JjLmxvb3AgPSB0cnVlO1xuXG4gICAgY29uc3QgZmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGZpbHRlci50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gNTIwO1xuICAgIGZpbHRlci5RLnZhbHVlID0gMC43O1xuXG4gICAgY29uc3Qgd2F0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICB3YXRlckdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDtcblxuICAgIG5vaXNlU3JjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdCh3YXRlckdhaW4pO1xuICAgIHdhdGVyR2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgbm9pc2VTcmMuc3RhcnQoKTtcblxuICAgIHRoaXMud2F0ZXJGaWx0ZXIgPSBmaWx0ZXI7XG4gICAgdGhpcy53YXRlckdhaW4gPSB3YXRlckdhaW47XG5cbiAgICAvLyAyLiBIeWRyb2VsZWN0cmljIHR1cmJpbmUgaHVtOiBnZW50bGUgd2FybSB0cmlhbmdsZS9zaW5lIGh1bVxuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgIG9zYy5mcmVxdWVuY3kudmFsdWUgPSA3MjtcblxuICAgIGNvbnN0IGh1bUZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBodW1GaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBodW1GaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gMjIwO1xuXG4gICAgY29uc3QgdHVyYmluZUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHR1cmJpbmVHYWluLmdhaW4udmFsdWUgPSAwLjA7XG5cbiAgICBvc2MuY29ubmVjdChodW1GaWx0ZXIpO1xuICAgIGh1bUZpbHRlci5jb25uZWN0KHR1cmJpbmVHYWluKTtcbiAgICB0dXJiaW5lR2Fpbi5jb25uZWN0KGJ1cyk7XG4gICAgb3NjLnN0YXJ0KCk7XG5cbiAgICB0aGlzLnR1cmJpbmVPc2MgPSBvc2M7XG4gICAgdGhpcy50dXJiaW5lR2FpbiA9IHR1cmJpbmVHYWluO1xuICB9XG5cbiAgLyoqIE1vZHVsYXRlcyBjb250aW51b3VzIHdhdGVyIHJ1c2ggJiB0dXJiaW5lIGh1bSBzbW9vdGhseSBiYXNlZCBvbiBzaW11bGF0aW9uIGZsb3cuICovXG4gIHVwZGF0ZUFtYmllbnQoc3BpbGx3YXlGbG93TTNzOiBudW1iZXIsIHBvd2VyTVc6IG51bWJlciwgYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFtYmllbnRTdGFydGVkIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSB0aGlzLmF1ZGlvLmNvbnRleHQuY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCB3YXRlck5vcm0gPSBhY3RpdmUgPyBNYXRoLm1pbigxLCBzcGlsbHdheUZsb3dNM3MgLyA5NTApIDogMDtcbiAgICBjb25zdCB0YXJnZXRXYXRlckdhaW4gPSB3YXRlck5vcm0gPiAwLjAyID8gMC4wMyArIHdhdGVyTm9ybSAqIDAuMjQgOiAwO1xuICAgIGNvbnN0IHRhcmdldFdhdGVyRnJlcSA9IDM0MCArIHdhdGVyTm9ybSAqIDgyMDtcblxuICAgIGlmICh0aGlzLndhdGVyR2FpbiAmJiB0aGlzLndhdGVyRmlsdGVyKSB7XG4gICAgICB0aGlzLndhdGVyR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSh0YXJnZXRXYXRlckdhaW4sIG5vdywgMC4xMik7XG4gICAgICB0aGlzLndhdGVyRmlsdGVyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUodGFyZ2V0V2F0ZXJGcmVxLCBub3csIDAuMTIpO1xuICAgIH1cblxuICAgIGNvbnN0IHBvd2VyTm9ybSA9IGFjdGl2ZSA/IE1hdGgubWluKDEsIHBvd2VyTVcgLyAxNjApIDogMDtcbiAgICBjb25zdCB0YXJnZXRUdXJiaW5lR2FpbiA9IHBvd2VyTm9ybSA+IDAuMDQgPyAwLjAxNSArIHBvd2VyTm9ybSAqIDAuMDggOiAwO1xuICAgIGNvbnN0IHRhcmdldFR1cmJpbmVGcmVxID0gNjQgKyBwb3dlck5vcm0gKiA1MjtcblxuICAgIGlmICh0aGlzLnR1cmJpbmVHYWluICYmIHRoaXMudHVyYmluZU9zYykge1xuICAgICAgdGhpcy50dXJiaW5lR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSh0YXJnZXRUdXJiaW5lR2Fpbiwgbm93LCAwLjE1KTtcbiAgICAgIHRoaXMudHVyYmluZU9zYy5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKHRhcmdldFR1cmJpbmVGcmVxLCBub3csIDAuMTUpO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNCwgbWluR2FwTXM6IDQwIH0pO1xuICB9XG5cbiAgcGxheUdhdGVTbGlkZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2dhdGUnLCB7IHZvbHVtZTogMC40Miwgaml0dGVyOiAwLjA2LCBtaW5HYXBNczogMTgwIH0pO1xuICB9XG5cbiAgcGxheUFsYXJtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYWxhcm0nLCB7IHZvbHVtZTogMC41LCBtaW5HYXBNczogMTIwMCB9KTtcbiAgfVxuXG4gIHBsYXlDcmFjaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NyYWNrJywgeyB2b2x1bWU6IDAuNzIsIGppdHRlcjogMC4wOCwgbWluR2FwTXM6IDkwMCB9KTtcbiAgfVxuXG4gIHBsYXlGYW5mYXJlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmFuZmFyZScsIHsgdm9sdW1lOiAwLjc4LCBtaW5HYXBNczogNTAwIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFNjZW5hcmlvQ29uZmlnLCBUdXRvcmlhbFN0ZXAgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBHbG9zc2FyeUVudHJ5IHtcbiAgdGVybTogc3RyaW5nO1xuICBwbGFpbkRlZmluaXRpb246IHN0cmluZztcbiAgZm9ybXVsYT86IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZOiBHbG9zc2FyeUVudHJ5W10gPSBbXG4gIHtcbiAgICB0ZXJtOiAnSHlkcm9zdGF0aWMgUHJlc3N1cmUnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgcHVzaCBvZiBzdGlsbCB3YXRlciBhZ2FpbnN0IGEgd2FsbC4gSXQgZ3Jvd3Mgc3RlYWRpbHkgd2l0aCBkZXB0aCBcdTIwMTQgZGVlcCB3YXRlciBwdXNoZXMgbXVjaCBoYXJkZXIgdGhhbiBzaGFsbG93IHdhdGVyLCBubyBtYXR0ZXIgaG93IHdpZGUgdGhlIGxha2UgaXMhJyxcbiAgICBmb3JtdWxhOiAnUCA9IFx1MDNDMSBcdTAwQjcgZyBcdTAwQjcgaCAgKFdhdGVyIERlbnNpdHkgXHUwMEQ3IEdyYXZpdHkgXHUwMEQ3IERlcHRoKScsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQXJjaCBEYW0nLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIGRhbSBjdXJ2ZWQgdXBzdHJlYW0gdG93YXJkIHRoZSBsYWtlLiBJbnN0ZWFkIG9mIGhvbGRpbmcgYmFjayB3YXRlciBieSBzaGVlciB3ZWlnaHQgYWxvbmUsIHRoZSBjdXJ2ZSBjaGFubmVscyB3YXRlciBmb3JjZSBzaWRld2F5cyBpbnRvIHRoZSBzb2xpZCBjYW55b24gcm9jayB3YWxscy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ1NwaWxsd2F5IEdhdGUnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIGNvbnRyb2xsYWJsZSBmbG9vZGdhdGUgbmVhciB0aGUgdG9wIG9mIGEgZGFtLiBPcGVuaW5nIGl0IHJlbGVhc2VzIGV4Y2VzcyBsYWtlIHdhdGVyIHNhZmVseSBkb3duc3RyZWFtIGJlZm9yZSB0aGUgcmVzZXJ2b2lyIG92ZXJmbG93cy4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0h5ZHJvZ3JhcGgnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdBIHN0b3JtIGZvcmVjYXN0IGNoYXJ0IHNob3dpbmcgaG93IGZhc3QgcmFpbndhdGVyIHdpbGwgcnVzaCBpbnRvIHRoZSByZXNlcnZvaXIgb3ZlciB0aW1lLiBFbmdpbmVlcnMgd2F0Y2ggaXQgdG8gbG93ZXIgdGhlIGxha2UgYmVmb3JlIGJpZyBzdXJnZXMgaGl0LicsXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnRmxvb2QgU3RhZ2UnLFxuICAgIHBsYWluRGVmaW5pdGlvbjpcbiAgICAgICdUaGUgbWF4aW11bSBzYWZlIGhlaWdodCBvZiB0aGUgZG93bnN0cmVhbSByaXZlci4gUmVsZWFzaW5nIHRvbyBtdWNoIHdhdGVyIGF0IG9uY2UgcHVzaGVzIHRoZSByaXZlciBwYXN0IGl0cyBsZXZlZSBhbmQgZmxvb2RzIHRoZSByaXZlcnNpZGUgdG93bi4nLFxuICB9LFxuICB7XG4gICAgdGVybTogJ0h5ZHJvZWxlY3RyaWMgVHVyYmluZScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0EgZ2lhbnQgc3Bpbm5pbmcgd2F0ZXJ3aGVlbCBpbnNpZGUgdGhlIGRhbS4gRmxvd2luZyBsYWtlIHdhdGVyIHNwaW5zIHRoZSB0dXJiaW5lIHRvIGdlbmVyYXRlIGNsZWFuIGVsZWN0cmljaXR5IChtZWFzdXJlZCBpbiBtZWdhd2F0dHMsIE1XKSBmb3IgdGhlIHRvd24uJyxcbiAgfSxcbl07XG5cbmNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBbXSA9IFtcbiAge1xuICAgIGlkOiAndHV0X3dlbGNvbWUnLFxuICAgIHRpdGxlOiAnV2VsY29tZSwgV2F0ZXItUmVzb3VyY2VzIEVuZ2luZWVyIScsXG4gICAgdGVybTogJ0h5ZHJvc3RhdGljIFByZXNzdXJlIChQID0gXHUwM0MxZ2gpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1dhdGVyIHByZXNzdXJlIGluY3JlYXNlcyBsaW5lYXJseSB3aXRoIGRlcHRoIFx1MjAxNCB0aGUgZGVlcGVyIHRoZSB3YXRlciwgdGhlIGhhcmRlciBpdCBwdXNoZXMgb24gdGhlIGRhbSB3YWxsLCByZWdhcmRsZXNzIG9mIGhvdyB3aWRlIHRoZSByZXNlcnZvaXIgaXMuJyxcbiAgICBib2R5OiAnTG9vayBhdCB0aGUgZ2xvd2luZyBhcnJvd3MgcHJlc3NpbmcgYWdhaW5zdCB0aGUgbGVmdCBzaWRlIG9mIHRoZSBkYW0uIFNob3J0IGN5YW4gYXJyb3dzIG5lYXIgdGhlIHRvcCBtZWFuIGxpZ2h0IHByZXNzdXJlOyBsb25nIGFtYmVyIGFuZCByZWQgYXJyb3dzIG5lYXIgdGhlIGJvdHRvbSBtZWFuIG1hc3NpdmUgZm9yY2UhJyxcbiAgICB0aXA6ICdUaGF0IGlzIHdoeSByZWFsIGRhbXMgYXJlIHRoaWNrZXIgYXQgdGhlIGJvdHRvbSB0aGFuIGF0IHRoZSB0b3AuIFRyeSB0aGlja2VuaW5nIHRoZSBCYXNlIFdhbGwgb3IgYWRkaW5nIEFyY2ggQ3VydmF0dXJlIHRvIGtlZXAgc3RyZXNzIGdyZWVuLicsXG4gICAgaGlnaGxpZ2h0Q29udHJvbDogJ2Jhc2VUaGlja25lc3MnLFxuICAgIHRyaWdnZXJUaW1lOiAwLjQsXG4gICAgcGF1c2VTaW06IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3R1dF9hcmNoX2hlYXRtYXAnLFxuICAgIHRpdGxlOiAnQ3VydmVkIEFyY2ggRGFtcyAmIFN0cmVzcyBIZWF0IE1hcCcsXG4gICAgdGVybTogJ0FyY2ggVGhydXN0IFRyYW5zZmVyJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0N1cnZpbmcgYSBkYW0gaW50byB0aGUgbGFrZSB0dXJucyB3YXRlciBwcmVzc3VyZSBpbnRvIGNvbXByZXNzaW9uIHRoYXQgZmxvd3Mgc2lkZXdheXMgaW50byB0aGUgc29saWQgY2FueW9uIGJlZHJvY2sgXHUyMDE0IGxldHRpbmcgYSBzbGVlayB3YWxsIGhvbGQgYmFjayBhIGh1Z2UgbGFrZSEnLFxuICAgIGJvZHk6ICdDaGVjayB0aGUgQXJjaCBQbGFuIGRpYWdyYW0gaW4gdGhlIHVwcGVyLXJpZ2h0IG9mIHRoZSBjYW55b24gdmlldywgYW5kIHRvZ2dsZSB0aGUgU3RyZXNzIEhlYXQgTWFwIGJ1dHRvbiB0byBpbnNwZWN0IHlvdXIgd2FsbCBjb2xvcnM6IEdyZWVuID0gU2FmZSwgWWVsbG93ID0gQ2F1dGlvbiwgUmVkID0gQ3JhY2tpbmcuJyxcbiAgICB0aXA6ICdVc2UgdGhlIEFyY2ggQ3VydmF0dXJlIHNsaWRlciB0byBicmFjZSB5b3VyIGRhbSBhZ2FpbnN0IHRoZSBjYW55b24gd2FsbHMgd2l0aG91dCB3YXN0aW5nIGNvbmNyZXRlLicsXG4gICAgaGlnaGxpZ2h0Q29udHJvbDogJ2FyY2hDdXJ2YXR1cmUnLFxuICAgIHRyaWdnZXJUaW1lOiAxMCxcbiAgICBwYXVzZVNpbTogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIGlkOiAndHV0X2h5ZHJvZ3JhcGhfZ2F0ZScsXG4gICAgdGl0bGU6ICdSZWFkIHRoZSBTdG9ybSBIeWRyb2dyYXBoJyxcbiAgICB0ZXJtOiAnU3Rvcm0gSHlkcm9ncmFwaCAmIFNwaWxsd2F5JyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0EgaHlkcm9ncmFwaCBmb3JlY2FzdHMgaW5jb21pbmcgcml2ZXIgc3VyZ2Ugb3ZlciB0aW1lLiBPcGVuaW5nIHRoZSBTcGlsbHdheSBHYXRlIGFoZWFkIG9mIGEgc3Rvcm0gcGVhayBtYWtlcyByb29tIGluIHRoZSByZXNlcnZvaXIhJyxcbiAgICBib2R5OiAnQSBnZW50bGUgc3ByaW5nIHJhaW4gc3VyZ2UgaXMgYXBwcm9hY2hpbmcgb24gdGhlIFN0b3JtIEh5ZHJvZ3JhcGggY2hhcnQuIE9wZW4gdGhlIFNwaWxsd2F5IEdhdGUgc2xpZ2h0bHkgKDIwXHUyMDEzNDUlKSB0byByZWxlYXNlIHdhdGVyIHNtb290aGx5IFx1MjAxNCB3aXRob3V0IHB1c2hpbmcgdGhlIGRvd25zdHJlYW0gcml2ZXIgb3ZlciBpdHMgcmVkIEZsb29kIFN0YWdlIGxpbmUhJyxcbiAgICB0aXA6ICdPcGVuIGdhdGVzIGdlbnRseSBiZWZvcmUgdGhlIHBlYWsgYXJyaXZlcywgdGhlbiBjbG9zZSB0aGVtIGFmdGVyd2FyZCB0byBzYXZlIHdhdGVyLicsXG4gICAgaGlnaGxpZ2h0Q29udHJvbDogJ3NwaWxsd2F5R2F0ZScsXG4gICAgdHJpZ2dlclRpbWU6IDIyLFxuICAgIHBhdXNlU2ltOiB0cnVlLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0dXRfdHVyYmluZXMnLFxuICAgIHRpdGxlOiAnQmFsYW5jZSBQb3dlciAmIERvd25zdHJlYW0gU2FmZXR5JyxcbiAgICB0ZXJtOiAnSHlkcm9lbGVjdHJpYyBQb3dlciAoTVcpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1dhdGVyIHJvdXRlZCB0aHJvdWdoIHRoZSBUdXJiaW5lIEludGFrZSBzcGlucyBnZW5lcmF0b3JzIHRvIHBvd2VyIHRoZSB2YWxsZXkgdG93biBcdTIwMTQgYW5kIGFsc28gaGVscHMgbG93ZXIgdGhlIHJlc2Vydm9pciBzYWZlbHkhJyxcbiAgICBib2R5OiAnUmFpc2UgdGhlIFR1cmJpbmUgSW50YWtlIHNsaWRlciB0byBnZW5lcmF0ZSBjbGVhbiBlbGVjdHJpY2l0eSBhbmQgbGlnaHQgdXAgdGhlIHRvd24gZG93bnN0cmVhbS4gUmVtZW1iZXI6IGJvdGggU3BpbGx3YXkgKyBUdXJiaW5lIGZsb3dzIGVudGVyIHRoZSBkb3duc3RyZWFtIHJpdmVyLCBzbyB3YXRjaCB0aGUgRmxvb2QgU3RhZ2UgZ2F1Z2UhJyxcbiAgICB0aXA6ICdHZW5lcmF0ZSB5b3VyIHRhcmdldCBNV2gsIGtlZXAgdGhlIHRvd24gZHJ5LCBhbmQgZmluaXNoIHdpdGggYSBoZWFsdGh5IHJlc2Vydm9pciBsZXZlbCBmb3IgYW4gUyBHcmFkZSEnLFxuICAgIGhpZ2hsaWdodENvbnRyb2w6ICd0dXJiaW5lSW50YWtlJyxcbiAgICB0cmlnZ2VyVGltZTogMzYsXG4gICAgcGF1c2VTaW06IHRydWUsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgU0NFTkFSSU9TOiBTY2VuYXJpb0NvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICdkcnlfcnVuJyxcbiAgICBpbmRleDogMCxcbiAgICBuYW1lOiAnRHJ5LVJ1biBUdXRvcmlhbCcsXG4gICAgc3VidGl0bGU6ICdHZW50bGUgU3ByaW5nIFNob3dlciBcdTIwMTQgTGVhcm4gSHlkcm9zdGF0aWNzICYgR2F0ZXMnLFxuICAgIGRpZmZpY3VsdHk6ICdHdWlkZWQnLFxuICAgIGR1cmF0aW9uU2Vjb25kczogNjUsXG4gICAgYmFzZUluZmxvdzogMTgwLFxuICAgIHBlYWtzOiBbXG4gICAgICB7IHRpbWU6IDMwLCBhbXBsaXR1ZGU6IDM0MCwgc3ByZWFkOiA4LjUgfSxcbiAgICAgIHsgdGltZTogNTAsIGFtcGxpdHVkZTogMjQwLCBzcHJlYWQ6IDcuMCB9LFxuICAgIF0sXG4gICAgaW5pdGlhbFdhdGVyRGVwdGg6IDQwLFxuICAgIGluaXRpYWxEb3duc3RyZWFtTGV2ZWw6IDQuMCxcbiAgICBmbG9vZFN0YWdlOiAxMC4wLFxuICAgIHRhcmdldEVuZXJneU1XaDogMi4yLFxuICAgIHRhcmdldFJldGFpbmVkRGVwdGg6IDQyLFxuICAgIGluaXRpYWxDb250cm9sczoge1xuICAgICAgdG9wVGhpY2tuZXNzOiA2LFxuICAgICAgYmFzZVRoaWNrbmVzczogMTYsXG4gICAgICBhcmNoQ3VydmF0dXJlOiA0MCxcbiAgICAgIHNwaWxsd2F5R2F0ZTogMCxcbiAgICAgIHR1cmJpbmVJbnRha2U6IDM1LFxuICAgICAgc2hvd0hlYXRtYXA6IGZhbHNlLFxuICAgICAgc2hvd1ByZXNzdXJlQXJyb3dzOiB0cnVlLFxuICAgIH0sXG4gICAgdHV0b3JpYWxTdGVwczogVFVUT1JJQUxfU1RFUFMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NlYXNvbmFsX3JhaW4nLFxuICAgIGluZGV4OiAxLFxuICAgIG5hbWU6ICdTZWFzb25hbCBSYWluJyxcbiAgICBzdWJ0aXRsZTogJ0RvdWJsZS1QZWFrIFN0b3JtIFx1MjAxNCBQcm9hY3RpdmUgRHJhd2Rvd24nLFxuICAgIGRpZmZpY3VsdHk6ICdNb2RlcmF0ZScsXG4gICAgZHVyYXRpb25TZWNvbmRzOiA3NSxcbiAgICBiYXNlSW5mbG93OiAyMjAsXG4gICAgcGVha3M6IFtcbiAgICAgIHsgdGltZTogMjQsIGFtcGxpdHVkZTogNTgwLCBzcHJlYWQ6IDcuNSB9LFxuICAgICAgeyB0aW1lOiA1MiwgYW1wbGl0dWRlOiA2NjAsIHNwcmVhZDogOC41IH0sXG4gICAgXSxcbiAgICBpbml0aWFsV2F0ZXJEZXB0aDogNDQsXG4gICAgaW5pdGlhbERvd25zdHJlYW1MZXZlbDogNC41LFxuICAgIGZsb29kU3RhZ2U6IDEwLjAsXG4gICAgdGFyZ2V0RW5lcmd5TVdoOiAzLjEsXG4gICAgdGFyZ2V0UmV0YWluZWREZXB0aDogNDQsXG4gICAgaW5pdGlhbENvbnRyb2xzOiB7XG4gICAgICB0b3BUaGlja25lc3M6IDUsXG4gICAgICBiYXNlVGhpY2tuZXNzOiAxNCxcbiAgICAgIGFyY2hDdXJ2YXR1cmU6IDM1LFxuICAgICAgc3BpbGx3YXlHYXRlOiAxMCxcbiAgICAgIHR1cmJpbmVJbnRha2U6IDQ1LFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21vbnNvb25fNTAnLFxuICAgIGluZGV4OiAyLFxuICAgIG5hbWU6ICc1MC1ZZWFyIE1vbnNvb24nLFxuICAgIHN1YnRpdGxlOiAnSGVhdnkgTW91bnRhaW4gU3VyZ2UgXHUyMDE0IEFyY2ggJiBMZXZlZSBNYXN0ZXJ5JyxcbiAgICBkaWZmaWN1bHR5OiAnU2V2ZXJlJyxcbiAgICBkdXJhdGlvblNlY29uZHM6IDg1LFxuICAgIGJhc2VJbmZsb3c6IDI4MCxcbiAgICBwZWFrczogW1xuICAgICAgeyB0aW1lOiAyMiwgYW1wbGl0dWRlOiA3NDAsIHNwcmVhZDogNy4wIH0sXG4gICAgICB7IHRpbWU6IDQ4LCBhbXBsaXR1ZGU6IDk2MCwgc3ByZWFkOiA5LjAgfSxcbiAgICAgIHsgdGltZTogNzAsIGFtcGxpdHVkZTogNTIwLCBzcHJlYWQ6IDYuNSB9LFxuICAgIF0sXG4gICAgaW5pdGlhbFdhdGVyRGVwdGg6IDQ3LFxuICAgIGluaXRpYWxEb3duc3RyZWFtTGV2ZWw6IDUuMCxcbiAgICBmbG9vZFN0YWdlOiAxMC4wLFxuICAgIHRhcmdldEVuZXJneU1XaDogMy45LFxuICAgIHRhcmdldFJldGFpbmVkRGVwdGg6IDQ1LFxuICAgIGluaXRpYWxDb250cm9sczoge1xuICAgICAgdG9wVGhpY2tuZXNzOiA2LFxuICAgICAgYmFzZVRoaWNrbmVzczogMTUsXG4gICAgICBhcmNoQ3VydmF0dXJlOiA0MCxcbiAgICAgIHNwaWxsd2F5R2F0ZTogMTUsXG4gICAgICB0dXJiaW5lSW50YWtlOiA1MCxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtb25zb29uXzEwMCcsXG4gICAgaW5kZXg6IDMsXG4gICAgbmFtZTogJzEwMC1ZZWFyIFN1cGVyIE1vbnNvb24nLFxuICAgIHN1YnRpdGxlOiAnRXh0cmVtZSBGbG9vZCBFdmVudCBcdTIwMTQgRnVsbCBCYXNpbiBDb250cm9sJyxcbiAgICBkaWZmaWN1bHR5OiAnRXh0cmVtZScsXG4gICAgZHVyYXRpb25TZWNvbmRzOiA5NSxcbiAgICBiYXNlSW5mbG93OiAzNDAsXG4gICAgcGVha3M6IFtcbiAgICAgIHsgdGltZTogMjAsIGFtcGxpdHVkZTogOTIwLCBzcHJlYWQ6IDcuNSB9LFxuICAgICAgeyB0aW1lOiA0NiwgYW1wbGl0dWRlOiAxMjYwLCBzcHJlYWQ6IDkuNSB9LFxuICAgICAgeyB0aW1lOiA3NCwgYW1wbGl0dWRlOiAxMDUwLCBzcHJlYWQ6IDguMCB9LFxuICAgIF0sXG4gICAgaW5pdGlhbFdhdGVyRGVwdGg6IDUwLFxuICAgIGluaXRpYWxEb3duc3RyZWFtTGV2ZWw6IDUuMixcbiAgICBmbG9vZFN0YWdlOiAxMC4wLFxuICAgIHRhcmdldEVuZXJneU1XaDogNC44LFxuICAgIHRhcmdldFJldGFpbmVkRGVwdGg6IDQ2LFxuICAgIGluaXRpYWxDb250cm9sczoge1xuICAgICAgdG9wVGhpY2tuZXNzOiA2LFxuICAgICAgYmFzZVRoaWNrbmVzczogMTYsXG4gICAgICBhcmNoQ3VydmF0dXJlOiA0NSxcbiAgICAgIHNwaWxsd2F5R2F0ZTogMjAsXG4gICAgICB0dXJiaW5lSW50YWtlOiA1NSxcbiAgICB9LFxuICB9LFxuXTtcblxuLyoqIEV2YWx1YXRlcyBpbmNvbWluZyBzdG9ybSBkaXNjaGFyZ2UgKG1cdTAwQjMvcykgYXQgc2NlbmFyaW8gdGltZSB0IChzZWNvbmRzKS4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUh5ZHJvZ3JhcGhJbmZsb3coc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnLCB0OiBudW1iZXIpOiBudW1iZXIge1xuICBsZXQgaW5mbG93ID0gc2NlbmFyaW8uYmFzZUluZmxvdztcbiAgZm9yIChjb25zdCBwZWFrIG9mIHNjZW5hcmlvLnBlYWtzKSB7XG4gICAgY29uc3QgZHQgPSB0IC0gcGVhay50aW1lO1xuICAgIGNvbnN0IGdhdXNzID0gTWF0aC5leHAoLTAuNSAqIChkdCAqIGR0KSAvIChwZWFrLnNwcmVhZCAqIHBlYWsuc3ByZWFkKSk7XG4gICAgaW5mbG93ICs9IHBlYWsuYW1wbGl0dWRlICogZ2F1c3M7XG4gIH1cbiAgcmV0dXJuIGluZmxvdztcbn1cbiIsICJpbXBvcnQgeyBldmFsdWF0ZUh5ZHJvZ3JhcGhJbmZsb3csIFNDRU5BUklPUyB9IGZyb20gJy4vc2NlbmFyaW9zJztcbmltcG9ydCB7XG4gIERhbUNvbnRyb2xzLFxuICBFZmZpY2llbmN5R3JhZGUsXG4gIFNjZW5hcmlvQ29uZmlnLFxuICBTaW1TdGF0ZSxcbiAgU3Rvcm1SZXBvcnQsXG4gIFN0cmVzc1NsaWNlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IERBTV9IRUlHSFRfTSA9IDYwOyAvLyBEYW0gY3Jlc3QgZWxldmF0aW9uIChtKVxuZXhwb3J0IGNvbnN0IFdBVEVSX0RFTlNJVFkgPSAxMDAwOyAvLyBrZy9tXHUwMEIzXG5leHBvcnQgY29uc3QgR1JBVklUWSA9IDkuODE7IC8vIG0vc1x1MDBCMlxuY29uc3QgU0xJQ0VfQ09VTlQgPSAxMDtcblxuLy8gUmVzZXJ2b2lyIHN1cmZhY2UgYXJlYSBzY2FsaW5nIHNvIGluZmxvd3MgcHJvZHVjZSBsaXZlbHksIGludHVpdGl2ZSBsZXZlbCBjaGFuZ2VzIG92ZXIgNjVcdTIwMTM5NXMgc3Rvcm1zXG5jb25zdCBSRVNFUlZPSVJfQVJFQV9GQUNUT1IgPSAyMTU7IC8vIG1cdTAwQjMvcyBwZXIgbWV0ZXItcGVyLXNlY29uZCBvZiBkZXB0aCBjaGFuZ2VcbmNvbnN0IE1BWF9TUElMTFdBWV9GTE9XX00zUyA9IDExODA7IC8vIGF0IDEwMCUgZ2F0ZSAmIGZ1bGwgaGVhZFxuY29uc3QgTUFYX1RVUkJJTkVfRkxPV19NM1MgPSAzOTA7IC8vIGF0IDEwMCUgaW50YWtlICYgZnVsbCBoZWFkXG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVEZWZhdWx0Q29udHJvbHMoc2NlbmFyaW86IFNjZW5hcmlvQ29uZmlnKTogRGFtQ29udHJvbHMge1xuICByZXR1cm4ge1xuICAgIHRvcFRoaWNrbmVzczogc2NlbmFyaW8uaW5pdGlhbENvbnRyb2xzLnRvcFRoaWNrbmVzcyA/PyA1LFxuICAgIGJhc2VUaGlja25lc3M6IHNjZW5hcmlvLmluaXRpYWxDb250cm9scy5iYXNlVGhpY2tuZXNzID8/IDE0LFxuICAgIGFyY2hDdXJ2YXR1cmU6IHNjZW5hcmlvLmluaXRpYWxDb250cm9scy5hcmNoQ3VydmF0dXJlID8/IDM1LFxuICAgIHNwaWxsd2F5R2F0ZTogc2NlbmFyaW8uaW5pdGlhbENvbnRyb2xzLnNwaWxsd2F5R2F0ZSA/PyAwLFxuICAgIHR1cmJpbmVJbnRha2U6IHNjZW5hcmlvLmluaXRpYWxDb250cm9scy50dXJiaW5lSW50YWtlID8/IDQwLFxuICAgIHNob3dIZWF0bWFwOiBzY2VuYXJpby5pbml0aWFsQ29udHJvbHMuc2hvd0hlYXRtYXAgPz8gZmFsc2UsXG4gICAgc2hvd1ByZXNzdXJlQXJyb3dzOiBzY2VuYXJpby5pbml0aWFsQ29udHJvbHMuc2hvd1ByZXNzdXJlQXJyb3dzID8/IHRydWUsXG4gICAgc2ltU3BlZWQ6IDEsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVTaW1TdGF0ZShzY2VuYXJpb0luZGV4OiBudW1iZXIsIHNjcmVlbjogU2ltU3RhdGVbJ3NjcmVlbiddID0gJ3BsYXlpbmcnKTogU2ltU3RhdGUge1xuICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoIC0gMSwgc2NlbmFyaW9JbmRleCkpO1xuICBjb25zdCBzY2VuYXJpbyA9IFNDRU5BUklPU1tpZHhdO1xuICBjb25zdCBjb250cm9scyA9IGNyZWF0ZURlZmF1bHRDb250cm9scyhzY2VuYXJpbyk7XG4gIGNvbnN0IGluZmxvdyA9IGV2YWx1YXRlSHlkcm9ncmFwaEluZmxvdyhzY2VuYXJpbywgMCk7XG5cbiAgY29uc3Qgc3RhdGU6IFNpbVN0YXRlID0ge1xuICAgIHNjcmVlbixcbiAgICBzY2VuYXJpb0luZGV4OiBpZHgsXG4gICAgc2NlbmFyaW8sXG4gICAgcGF1c2VkOiBmYWxzZSxcbiAgICBlbGFwc2VkOiAwLFxuICAgIHdhdGVyRGVwdGg6IHNjZW5hcmlvLmluaXRpYWxXYXRlckRlcHRoLFxuICAgIGluZmxvd00zczogaW5mbG93LFxuICAgIHNwaWxsd2F5Rmxvd00zczogMCxcbiAgICB0dXJiaW5lRmxvd00zczogMCxcbiAgICB0b3RhbE91dGZsb3dNM3M6IDAsXG4gICAgZG93bnN0cmVhbUxldmVsOiBzY2VuYXJpby5pbml0aWFsRG93bnN0cmVhbUxldmVsLFxuICAgIHBvd2VyTVc6IDAsXG4gICAgZW5lcmd5TVdoOiAwLFxuICAgIGRhbUludGVncml0eTogMTAwLFxuICAgIHRvd25TYWZldHk6IDEwMCxcbiAgICBtYXhTdHJlc3NSYXRpbzogMCxcbiAgICBtYXhQcmVzc3VyZUtwYTogMCxcbiAgICB0b3RhbFRocnVzdE1OOiAwLFxuICAgIHNsaWNlczogW10sXG4gICAgY3JhY2tMZXZlbDogMCxcbiAgICBpc0hpZ2hTdHJlc3M6IGZhbHNlLFxuICAgIGlzRmxvb2Rpbmc6IGZhbHNlLFxuICAgIGlzT3ZlcnRvcHBpbmc6IGZhbHNlLFxuICAgIHBlYWtTdHJlc3NSYXRpbzogMCxcbiAgICBwZWFrRG93bnN0cmVhbUxldmVsOiBzY2VuYXJpby5pbml0aWFsRG93bnN0cmVhbUxldmVsLFxuICAgIHBlYWtXYXRlckRlcHRoOiBzY2VuYXJpby5pbml0aWFsV2F0ZXJEZXB0aCxcbiAgICBvdXRmbG93SGlzdG9yeTogW3sgdDogMCwgb3V0ZmxvdzogMCwgaW5mbG93IH1dLFxuICAgIGZhaWx1cmVSZWFzb246ICdub25lJyxcbiAgICBmYWlsdXJlTWVzc2FnZTogJycsXG4gICAgcmVwb3J0OiBudWxsLFxuICAgIGFjdGl2ZVR1dG9yaWFsOiBudWxsLFxuICAgIHNob3duVHV0b3JpYWxJZHM6IFtdLFxuICAgIHNjb3JlOiAwLFxuICAgIGNvbnRyb2xzLFxuICAgIHR1cmJpbmVBbmdsZTogMCxcbiAgICB3YXZlUGhhc2U6IDAsXG4gICAgYWxhcm1Db29sZG93bjogMCxcbiAgICBjcmFja0Nvb2xkb3duOiAwLFxuICB9O1xuXG4gIGNvbXB1dGVIeWRyYXVsaWNzQW5kU3RyZXNzKHN0YXRlKTtcbiAgcmV0dXJuIHN0YXRlO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIGluc3RhbnRhbmVvdXMgaHlkcm9zdGF0aWMgcHJlc3N1cmVzLCB2ZXJ0aWNhbCBzdHJlc3Mgc2xpY2VzLFxuICogc3BpbGx3YXkvdHVyYmluZSBkaXNjaGFyZ2VzLCBhbmQgaHlkcm9lbGVjdHJpYyBvdXRwdXQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlSHlkcmF1bGljc0FuZFN0cmVzcyhzdGF0ZTogU2ltU3RhdGUpOiB2b2lkIHtcbiAgY29uc3QgeyBjb250cm9scywgd2F0ZXJEZXB0aCB9ID0gc3RhdGU7XG4gIGNvbnN0IGVmZmVjdGl2ZURlcHRoID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oREFNX0hFSUdIVF9NICsgNCwgd2F0ZXJEZXB0aCkpO1xuXG4gIC8vIEh5ZHJvc3RhdGljIHByZXNzdXJlIGF0IGJvdHRvbTogUCA9IHJobyAqIGcgKiBoIChpbiBrUGEpXG4gIHN0YXRlLm1heFByZXNzdXJlS3BhID0gKFdBVEVSX0RFTlNJVFkgKiBHUkFWSVRZICogZWZmZWN0aXZlRGVwdGgpIC8gMTAwMDtcbiAgLy8gVG90YWwgaHlkcm9zdGF0aWMgZm9yY2UgcGVyIG1ldGVyIG9mIGRhbSB3aWR0aDogRiA9IDAuNSAqIHJobyAqIGcgKiBoXjIgKGluIE1OL20pXG4gIHN0YXRlLnRvdGFsVGhydXN0TU4gPSAoMC41ICogV0FURVJfREVOU0lUWSAqIEdSQVZJVFkgKiBlZmZlY3RpdmVEZXB0aCAqIGVmZmVjdGl2ZURlcHRoKSAvIDFfMDAwXzAwMDtcblxuICAvLyBBcmNoIGN1cnZhdHVyZSB0cmFuc2ZlcnMgaG9yaXpvbnRhbCB0aHJ1c3QgaW50byBjYW55b24gYWJ1dG1lbnRzLlxuICAvLyBPcHRpbWFsIGNhbnlvbiBhcmNoIGN1cnZhdHVyZSBwcm92aWRlcyB1cCB0byB+MS43MnggcmVzaXN0YW5jZSBib29zdCxcbiAgLy8gd2l0aCBzbGlnaHQgZGltaW5pc2hpbmcgcmV0dXJuIGlmIHRvcCBpcyB1bHRyYS10aGluIGNvbXBhcmVkIHRvIGJhc2UuXG4gIGNvbnN0IGFyY2hGcmFjID0gY29udHJvbHMuYXJjaEN1cnZhdHVyZSAvIDEwMDtcbiAgY29uc3QgYXJjaFJlc2lzdGFuY2VNdWx0aXBsaWVyID0gMSArIDAuNzggKiBNYXRoLnBvdyhhcmNoRnJhYywgMC44NSk7XG5cbiAgY29uc3Qgc2xpY2VzOiBTdHJlc3NTbGljZVtdID0gW107XG4gIGxldCBtYXhTdHJlc3MgPSAwO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgU0xJQ0VfQ09VTlQ7IGkrKykge1xuICAgIC8vIGZyYWNGcm9tVG9wOiAwLjA1IGF0IGNyZXN0LCAwLjk1IGF0IGJhc2VcbiAgICBjb25zdCBmcmFjRnJvbVRvcCA9IChpICsgMC41KSAvIFNMSUNFX0NPVU5UO1xuICAgIGNvbnN0IGVsZXZhdGlvbiA9IERBTV9IRUlHSFRfTSAqICgxIC0gZnJhY0Zyb21Ub3ApO1xuICAgIGNvbnN0IHdhdGVyRGVwdGhBdFNsaWNlID0gTWF0aC5tYXgoMCwgZWZmZWN0aXZlRGVwdGggLSBlbGV2YXRpb24pO1xuXG4gICAgLy8gTG9jYWwgaHlkcm9zdGF0aWMgcHJlc3N1cmUgYXQgdGhpcyBlbGV2YXRpb24gKGtQYSlcbiAgICBjb25zdCBwcmVzc3VyZUtwYSA9IChXQVRFUl9ERU5TSVRZICogR1JBVklUWSAqIHdhdGVyRGVwdGhBdFNsaWNlKSAvIDEwMDA7XG5cbiAgICAvLyBMaW5lYXJseSB0YXBlcmVkIHdhbGwgdGhpY2tuZXNzIGZyb20gY3Jlc3QgdG8gYmFzZVxuICAgIGNvbnN0IHRoaWNrbmVzc00gPVxuICAgICAgY29udHJvbHMudG9wVGhpY2tuZXNzICsgKGNvbnRyb2xzLmJhc2VUaGlja25lc3MgLSBjb250cm9scy50b3BUaGlja25lc3MpICogZnJhY0Zyb21Ub3A7XG5cbiAgICAvLyBDb21iaW5lZCBoeWRyb3N0YXRpYyBzaGVhciArIGNhbnRpbGV2ZXIgYmVuZGluZyBtb21lbnQgZGVtYW5kXG4gICAgLy8gQmVuZGluZyBkZW1hbmQgaW5jcmVhc2VzIHF1YWRyYXRpY2FsbHkgbmVhciB0aGUgYmFzZSBvZiB0aGUgZGFtXG4gICAgY29uc3QgZGVwdGhSYXRpbyA9IHdhdGVyRGVwdGhBdFNsaWNlIC8gREFNX0hFSUdIVF9NO1xuICAgIGNvbnN0IGRlbWFuZCA9IHByZXNzdXJlS3BhICogKDAuNzIgKyAwLjU4ICogZGVwdGhSYXRpbyk7XG5cbiAgICAvLyBTdHJ1Y3R1cmFsIGNhcGFjaXR5IHNjYWxlcyB3aXRoIGxvY2FsIHRoaWNrbmVzcyBhbmQgYXJjaCB0aHJ1c3QgdHJhbnNmZXJcbiAgICAvLyBUdW5lZCBzbzpcbiAgICAvLyAtIEF0IDQwbSB3YXRlciwgYmFzZT0xMm0gJiBhcmNoPTI1JSAtPiB+MC42OCAoYm9yZGVybGluZSB5ZWxsb3csIGVuY291cmFnZXMgdHVuaW5nKVxuICAgIC8vIC0gQXQgNTZtIHdhdGVyLCBiYXNlPTEybSAmIGFyY2g9MjUlIC0+IH4xLjE4IChjcml0aWNhbCByZWQgLT4gY3JhY2tzISlcbiAgICAvLyAtIEF0IDU2bSB3YXRlciwgYmFzZT0yMm0gJiBhcmNoPTcwJSAtPiB+MC42MiAoc29saWQgZ3JlZW4hKVxuICAgIGNvbnN0IGFyY2hTbGljZUZhY3RvciA9IDEgKyAoYXJjaFJlc2lzdGFuY2VNdWx0aXBsaWVyIC0gMSkgKiAoMC42NSArIDAuMzUgKiAoMSAtIGZyYWNGcm9tVG9wKSk7XG4gICAgY29uc3QgY2FwYWNpdHkgPSB0aGlja25lc3NNICogMjUuNSAqIGFyY2hTbGljZUZhY3RvcjtcblxuICAgIGNvbnN0IHN0cmVzc1JhdGlvID0gd2F0ZXJEZXB0aEF0U2xpY2UgPiAwLjEgPyBkZW1hbmQgLyBNYXRoLm1heCgxLCBjYXBhY2l0eSkgOiAwO1xuICAgIGlmIChzdHJlc3NSYXRpbyA+IG1heFN0cmVzcykge1xuICAgICAgbWF4U3RyZXNzID0gc3RyZXNzUmF0aW87XG4gICAgfVxuXG4gICAgc2xpY2VzLnB1c2goe1xuICAgICAgd2F0ZXJEZXB0aEF0U2xpY2UsXG4gICAgICBlbGV2YXRpb24sXG4gICAgICBwcmVzc3VyZUtwYSxcbiAgICAgIHRoaWNrbmVzc00sXG4gICAgICBzdHJlc3NSYXRpbyxcbiAgICB9KTtcbiAgfVxuXG4gIHN0YXRlLnNsaWNlcyA9IHNsaWNlcztcbiAgc3RhdGUubWF4U3RyZXNzUmF0aW8gPSBtYXhTdHJlc3M7XG5cbiAgLy8gT3JpZmljZSBmbG93IHRocm91Z2ggc3BpbGx3YXkgZ2F0ZXMgKGxvY2F0ZWQgYXJvdW5kIDM0bSsgZWxldmF0aW9uLCBhbHdheXMgYXZhaWxhYmxlIHdoZW4gd2F0ZXJEZXB0aCA+IDE0bSlcbiAgY29uc3Qgc3BpbGx3YXlIZWFkID0gTWF0aC5tYXgoMCwgZWZmZWN0aXZlRGVwdGggLSAxMik7XG4gIGNvbnN0IGhlYWRGYWN0b3IgPSBNYXRoLnNxcnQoc3BpbGx3YXlIZWFkIC8gKERBTV9IRUlHSFRfTSAtIDEyKSk7XG4gIGNvbnN0IGdhdGVGcmFjID0gY29udHJvbHMuc3BpbGx3YXlHYXRlIC8gMTAwO1xuICAvLyBPdmVydG9wcGluZyBhZGRzIHVuY29udHJvbGxlZCBjcmVzdCBzcGlsbG92ZXIgaWYgd2F0ZXIgZXhjZWVkcyA2MG1cbiAgY29uc3Qgb3ZlcnRvcERlcHRoID0gTWF0aC5tYXgoMCwgd2F0ZXJEZXB0aCAtIERBTV9IRUlHSFRfTSk7XG4gIGNvbnN0IG92ZXJ0b3BGbG93ID0gb3ZlcnRvcERlcHRoID4gMCA/IDQ4MCAqIE1hdGgucG93KG92ZXJ0b3BEZXB0aCwgMS41KSA6IDA7XG5cbiAgc3RhdGUuc3BpbGx3YXlGbG93TTNzID0gTUFYX1NQSUxMV0FZX0ZMT1dfTTNTICogZ2F0ZUZyYWMgKiBoZWFkRmFjdG9yICsgb3ZlcnRvcEZsb3c7XG5cbiAgLy8gVHVyYmluZSBmbG93IHRocm91Z2ggbG93ZXIgcGVuc3RvY2tcbiAgY29uc3QgdHVyYmluZUhlYWQgPSBNYXRoLm1heCgwLCBlZmZlY3RpdmVEZXB0aCAtIDYpO1xuICBjb25zdCB0dXJiaW5lSGVhZEZhY3RvciA9IE1hdGguc3FydCh0dXJiaW5lSGVhZCAvIChEQU1fSEVJR0hUX00gLSA2KSk7XG4gIGNvbnN0IHR1cmJpbmVGcmFjID0gY29udHJvbHMudHVyYmluZUludGFrZSAvIDEwMDtcbiAgc3RhdGUudHVyYmluZUZsb3dNM3MgPSBNQVhfVFVSQklORV9GTE9XX00zUyAqIHR1cmJpbmVGcmFjICogdHVyYmluZUhlYWRGYWN0b3I7XG5cbiAgc3RhdGUudG90YWxPdXRmbG93TTNzID0gc3RhdGUuc3BpbGx3YXlGbG93TTNzICsgc3RhdGUudHVyYmluZUZsb3dNM3M7XG5cbiAgLy8gSHlkcm9lbGVjdHJpYyBQb3dlcjogUCA9IGV0YSAqIHJobyAqIGcgKiBRICogSCAoY29udmVydGVkIHRvIE1XKVxuICAvLyBFZmZpY2llbmN5IH4gMC44ODsgc2NhbGVkIG5pY2VseSB0byB+MC4uMTg1IE1XXG4gIGNvbnN0IHJhd01XID0gKDAuODggKiBXQVRFUl9ERU5TSVRZICogR1JBVklUWSAqIHN0YXRlLnR1cmJpbmVGbG93TTNzICogdHVyYmluZUhlYWQpIC8gMV8wMDBfMDAwO1xuICBzdGF0ZS5wb3dlck1XID0gTWF0aC5tYXgoMCwgcmF3TVcpO1xuXG4gIHN0YXRlLmlzSGlnaFN0cmVzcyA9IG1heFN0cmVzcyA+PSAwLjk7XG4gIHN0YXRlLmlzT3ZlcnRvcHBpbmcgPSBvdmVydG9wRGVwdGggPiAwLjE1O1xuICBzdGF0ZS5pc0Zsb29kaW5nID0gc3RhdGUuZG93bnN0cmVhbUxldmVsID4gc3RhdGUuc2NlbmFyaW8uZmxvb2RTdGFnZTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTdGVwRXZlbnRzIHtcbiAgdHJpZ2dlckFsYXJtOiBib29sZWFuO1xuICB0cmlnZ2VyQ3JhY2s6IGJvb2xlYW47XG4gIG9wZW5lZFR1dG9yaWFsOiBib29sZWFuO1xuICBjb21wbGV0ZWRTdG9ybTogYm9vbGVhbjtcbiAgZmFpbGVkU3Rvcm06IGJvb2xlYW47XG59XG5cbi8qKlxuICogQWR2YW5jZXMgc2ltdWxhdGlvbiBieSBkdCBzZWNvbmRzIChjbGFtcGVkIGZvciBzdGFiaWxpdHkpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc3RlcFNpbXVsYXRpb24oc3RhdGU6IFNpbVN0YXRlLCByYXdEdDogbnVtYmVyKTogU3RlcEV2ZW50cyB7XG4gIGNvbnN0IGV2ZW50czogU3RlcEV2ZW50cyA9IHtcbiAgICB0cmlnZ2VyQWxhcm06IGZhbHNlLFxuICAgIHRyaWdnZXJDcmFjazogZmFsc2UsXG4gICAgb3BlbmVkVHV0b3JpYWw6IGZhbHNlLFxuICAgIGNvbXBsZXRlZFN0b3JtOiBmYWxzZSxcbiAgICBmYWlsZWRTdG9ybTogZmFsc2UsXG4gIH07XG5cbiAgLy8gQWx3YXlzIGFuaW1hdGUgd2F2ZXMgc29mdGx5IGV2ZW4gb24gdGl0bGUgc2NyZWVuXG4gIGNvbnN0IGFuaW1EdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgcmF3RHQpKTtcbiAgc3RhdGUud2F2ZVBoYXNlICs9IGFuaW1EdCAqIDIuNDtcblxuICBpZiAoc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgLy8gR2VudGxlIGxpdmUgZGVtbyBtb3Rpb24gb24gdGl0bGUgc2NyZWVuXG4gICAgc3RhdGUud2F0ZXJEZXB0aCA9IDQ0ICsgTWF0aC5zaW4oc3RhdGUud2F2ZVBoYXNlICogMC4zNSkgKiAyLjU7XG4gICAgc3RhdGUuY29udHJvbHMuc3BpbGx3YXlHYXRlID0gMjIgKyBNYXRoLnNpbihzdGF0ZS53YXZlUGhhc2UgKiAwLjI1KSAqIDEwO1xuICAgIHN0YXRlLmNvbnRyb2xzLnR1cmJpbmVJbnRha2UgPSA1NTtcbiAgICBjb21wdXRlSHlkcmF1bGljc0FuZFN0cmVzcyhzdGF0ZSk7XG4gICAgc3RhdGUudHVyYmluZUFuZ2xlICs9IGFuaW1EdCAqICgxLjggKyAoc3RhdGUucG93ZXJNVyAvIDE4MCkgKiA2LjUpO1xuICAgIHJldHVybiBldmVudHM7XG4gIH1cblxuICBpZiAoc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgc3RhdGUucGF1c2VkKSB7XG4gICAgY29tcHV0ZUh5ZHJhdWxpY3NBbmRTdHJlc3Moc3RhdGUpO1xuICAgIHJldHVybiBldmVudHM7XG4gIH1cblxuICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgcmF3RHQpKSAqIHN0YXRlLmNvbnRyb2xzLnNpbVNwZWVkO1xuICBzdGF0ZS5lbGFwc2VkICs9IGR0O1xuICBzdGF0ZS5hbGFybUNvb2xkb3duID0gTWF0aC5tYXgoMCwgc3RhdGUuYWxhcm1Db29sZG93biAtIGR0KTtcbiAgc3RhdGUuY3JhY2tDb29sZG93biA9IE1hdGgubWF4KDAsIHN0YXRlLmNyYWNrQ29vbGRvd24gLSBkdCk7XG5cbiAgLy8gQ2hlY2sgdHV0b3JpYWwgdHJpZ2dlcnNcbiAgaWYgKHN0YXRlLnNjZW5hcmlvLnR1dG9yaWFsU3RlcHMgJiYgIXN0YXRlLmFjdGl2ZVR1dG9yaWFsKSB7XG4gICAgZm9yIChjb25zdCBzdGVwIG9mIHN0YXRlLnNjZW5hcmlvLnR1dG9yaWFsU3RlcHMpIHtcbiAgICAgIGlmIChzdGF0ZS5lbGFwc2VkID49IHN0ZXAudHJpZ2dlclRpbWUgJiYgIXN0YXRlLnNob3duVHV0b3JpYWxJZHMuaW5jbHVkZXMoc3RlcC5pZCkpIHtcbiAgICAgICAgc3RhdGUuYWN0aXZlVHV0b3JpYWwgPSBzdGVwO1xuICAgICAgICBzdGF0ZS5zaG93blR1dG9yaWFsSWRzLnB1c2goc3RlcC5pZCk7XG4gICAgICAgIGlmIChzdGVwLnBhdXNlU2ltKSB7XG4gICAgICAgICAgc3RhdGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBldmVudHMub3BlbmVkVHV0b3JpYWwgPSB0cnVlO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvLyBFdmFsdWF0ZSBpbmNvbWluZyBzdG9ybSBoeWRyb2dyYXBoXG4gIHN0YXRlLmluZmxvd00zcyA9IGV2YWx1YXRlSHlkcm9ncmFwaEluZmxvdyhzdGF0ZS5zY2VuYXJpbywgc3RhdGUuZWxhcHNlZCk7XG5cbiAgLy8gQ29tcHV0ZSBmbG93cywgcHJlc3N1cmVzLCBhbmQgc3RyZXNzXG4gIGNvbXB1dGVIeWRyYXVsaWNzQW5kU3RyZXNzKHN0YXRlKTtcblxuICAvLyBTcGluIHR1cmJpbmUgcHJvcG9ydGlvbmFsbHkgdG8gcG93ZXIgb3V0cHV0XG4gIHN0YXRlLnR1cmJpbmVBbmdsZSArPSBkdCAqICgwLjQgKyAoc3RhdGUucG93ZXJNVyAvIDE1MCkgKiA4LjUpO1xuXG4gIC8vIEludGVncmF0ZSByZXNlcnZvaXIgZGVwdGhcbiAgY29uc3QgbmV0RmxvdyA9IHN0YXRlLmluZmxvd00zcyAtIHN0YXRlLnRvdGFsT3V0Zmxvd00zcztcbiAgc3RhdGUud2F0ZXJEZXB0aCA9IE1hdGgubWF4KDgsIE1hdGgubWluKERBTV9IRUlHSFRfTSArIDMuNSwgc3RhdGUud2F0ZXJEZXB0aCArIChuZXRGbG93IC8gUkVTRVJWT0lSX0FSRUFfRkFDVE9SKSAqIGR0KSk7XG5cbiAgLy8gRG93bnN0cmVhbSByaXZlciBiYXNpbiBkeW5hbWljczpcbiAgLy8gUml2ZXIgbGV2ZWwgcmVzcG9uZHMgc21vb3RobHkgdG93YXJkIGVxdWlsaWJyaXVtIHByb3BvcnRpb25hbCB0byB0b3RhbE91dGZsb3dNM3NcbiAgLy8gMTAwMCBtXHUwMEIzL3MgXHUyMjQ4IDEwLjAgbSAoZmxvb2Qgc3RhZ2UpLCBzbyBwbGF5ZXJzIGhhdmUgfjk4MCBtXHUwMEIzL3Mgc2FmZSBkaXNjaGFyZ2UgY2hhbm5lbCBjYXBhY2l0eVxuICBjb25zdCB0YXJnZXREb3duc3RyZWFtID0gMS42ICsgKHN0YXRlLnRvdGFsT3V0Zmxvd00zcyAvIDEwMDApICogOC40O1xuICBjb25zdCByZXNwb25zZVJhdGUgPSB0YXJnZXREb3duc3RyZWFtID4gc3RhdGUuZG93bnN0cmVhbUxldmVsID8gMC42NSA6IDAuNDU7XG4gIHN0YXRlLmRvd25zdHJlYW1MZXZlbCArPSAodGFyZ2V0RG93bnN0cmVhbSAtIHN0YXRlLmRvd25zdHJlYW1MZXZlbCkgKiBNYXRoLm1pbigxLCByZXNwb25zZVJhdGUgKiBkdCk7XG5cbiAgLy8gSW50ZWdyYXRlIGh5ZHJvZWxlY3RyaWMgZW5lcmd5IChjb252ZXJ0ZWQgdG8gYXBwcm9hY2hhYmxlIE1XaCBzY2FsZTogMSBzaW0tc2Vjb25kIFx1MjI0OCAyLjIgcmVhbCBtaW51dGVzIG9mIGdlbmVyYXRpb24pXG4gIHN0YXRlLmVuZXJneU1XaCArPSAoc3RhdGUucG93ZXJNVyAqIGR0KSAvIDE4MDA7XG5cbiAgLy8gVHJhY2sgcGVha3NcbiAgc3RhdGUucGVha1N0cmVzc1JhdGlvID0gTWF0aC5tYXgoc3RhdGUucGVha1N0cmVzc1JhdGlvLCBzdGF0ZS5tYXhTdHJlc3NSYXRpbyk7XG4gIHN0YXRlLnBlYWtEb3duc3RyZWFtTGV2ZWwgPSBNYXRoLm1heChzdGF0ZS5wZWFrRG93bnN0cmVhbUxldmVsLCBzdGF0ZS5kb3duc3RyZWFtTGV2ZWwpO1xuICBzdGF0ZS5wZWFrV2F0ZXJEZXB0aCA9IE1hdGgubWF4KHN0YXRlLnBlYWtXYXRlckRlcHRoLCBzdGF0ZS53YXRlckRlcHRoKTtcblxuICAvLyBSZWNvcmQgaGlzdG9yeSBldmVyeSB+MC41cyBmb3IgaHlkcm9ncmFwaCBjaGFydFxuICBjb25zdCBsYXN0SGlzdCA9IHN0YXRlLm91dGZsb3dIaXN0b3J5W3N0YXRlLm91dGZsb3dIaXN0b3J5Lmxlbmd0aCAtIDFdO1xuICBpZiAoIWxhc3RIaXN0IHx8IHN0YXRlLmVsYXBzZWQgLSBsYXN0SGlzdC50ID49IDAuNSkge1xuICAgIHN0YXRlLm91dGZsb3dIaXN0b3J5LnB1c2goe1xuICAgICAgdDogc3RhdGUuZWxhcHNlZCxcbiAgICAgIG91dGZsb3c6IHN0YXRlLnRvdGFsT3V0Zmxvd00zcyxcbiAgICAgIGluZmxvdzogc3RhdGUuaW5mbG93TTNzLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gU3RydWN0dXJhbCBkYW1hZ2UgZnJvbSBleGNlc3NpdmUgc3RyZXNzIG9yIG92ZXJ0b3BwaW5nXG4gIGlmIChzdGF0ZS5tYXhTdHJlc3NSYXRpbyA+PSAwLjkpIHtcbiAgICBjb25zdCBleGNlc3MgPSBzdGF0ZS5tYXhTdHJlc3NSYXRpbyAtIDAuODg7XG4gICAgY29uc3QgZGFtYWdlUmF0ZSA9IDcuNSArIGV4Y2VzcyAqIDM2O1xuICAgIHN0YXRlLmRhbUludGVncml0eSA9IE1hdGgubWF4KDAsIHN0YXRlLmRhbUludGVncml0eSAtIGRhbWFnZVJhdGUgKiBkdCk7XG4gICAgc3RhdGUuY3JhY2tMZXZlbCA9IE1hdGgubWluKDEsIHN0YXRlLmNyYWNrTGV2ZWwgKyAoMC4wOCArIGV4Y2VzcyAqIDAuMzUpICogZHQpO1xuXG4gICAgaWYgKHN0YXRlLmNyYWNrQ29vbGRvd24gPD0gMCkge1xuICAgICAgZXZlbnRzLnRyaWdnZXJDcmFjayA9IHRydWU7XG4gICAgICBzdGF0ZS5jcmFja0Nvb2xkb3duID0gMS42O1xuICAgIH1cbiAgICBpZiAoc3RhdGUuYWxhcm1Db29sZG93biA8PSAwKSB7XG4gICAgICBldmVudHMudHJpZ2dlckFsYXJtID0gdHJ1ZTtcbiAgICAgIHN0YXRlLmFsYXJtQ29vbGRvd24gPSAyLjQ7XG4gICAgfVxuICB9IGVsc2UgaWYgKHN0YXRlLm1heFN0cmVzc1JhdGlvIDwgMC43NSAmJiBzdGF0ZS5kYW1JbnRlZ3JpdHkgPCAxMDApIHtcbiAgICAvLyBTdWJ0bGUgc3RhYmlsaXphdGlvbiB3aGVuIHByZXNzdXJlIGlzIHJlbGlldmVkIChjcmFja3MgcmVtYWluIHZpc2libGUgYXMgZW5naW5lZXJpbmcgaGlzdG9yeSlcbiAgICBzdGF0ZS5kYW1JbnRlZ3JpdHkgPSBNYXRoLm1pbigxMDAsIHN0YXRlLmRhbUludGVncml0eSArIDAuNSAqIGR0KTtcbiAgfVxuXG4gIGlmIChzdGF0ZS53YXRlckRlcHRoID4gREFNX0hFSUdIVF9NICsgMC4yKSB7XG4gICAgY29uc3Qgb3ZlcnRvcEV4Y2VzcyA9IHN0YXRlLndhdGVyRGVwdGggLSBEQU1fSEVJR0hUX007XG4gICAgc3RhdGUuZGFtSW50ZWdyaXR5ID0gTWF0aC5tYXgoMCwgc3RhdGUuZGFtSW50ZWdyaXR5IC0gKDEwICsgb3ZlcnRvcEV4Y2VzcyAqIDEyKSAqIGR0KTtcbiAgICBpZiAoc3RhdGUuYWxhcm1Db29sZG93biA8PSAwKSB7XG4gICAgICBldmVudHMudHJpZ2dlckFsYXJtID0gdHJ1ZTtcbiAgICAgIHN0YXRlLmFsYXJtQ29vbGRvd24gPSAyLjA7XG4gICAgfVxuICB9XG5cbiAgLy8gRG93bnN0cmVhbSBmbG9vZCBkYW1hZ2UgaWYgcml2ZXIgZXhjZWVkcyBmbG9vZFN0YWdlXG4gIGlmIChzdGF0ZS5kb3duc3RyZWFtTGV2ZWwgPiBzdGF0ZS5zY2VuYXJpby5mbG9vZFN0YWdlKSB7XG4gICAgY29uc3QgZmxvb2RFeGNlc3MgPSBzdGF0ZS5kb3duc3RyZWFtTGV2ZWwgLSBzdGF0ZS5zY2VuYXJpby5mbG9vZFN0YWdlO1xuICAgIGNvbnN0IGZsb29kRGFtYWdlID0gKDggKyBmbG9vZEV4Y2VzcyAqIDE0KSAqIGR0O1xuICAgIHN0YXRlLnRvd25TYWZldHkgPSBNYXRoLm1heCgwLCBzdGF0ZS50b3duU2FmZXR5IC0gZmxvb2REYW1hZ2UpO1xuICAgIGlmIChzdGF0ZS5hbGFybUNvb2xkb3duIDw9IDApIHtcbiAgICAgIGV2ZW50cy50cmlnZ2VyQWxhcm0gPSB0cnVlO1xuICAgICAgc3RhdGUuYWxhcm1Db29sZG93biA9IDIuMjtcbiAgICB9XG4gIH0gZWxzZSBpZiAoc3RhdGUudG93blNhZmV0eSA8IDEwMCkge1xuICAgIHN0YXRlLnRvd25TYWZldHkgPSBNYXRoLm1pbigxMDAsIHN0YXRlLnRvd25TYWZldHkgKyAxLjIgKiBkdCk7XG4gIH1cblxuICAvLyBVcGRhdGUgbGl2ZSBzY29yZSBlc3RpbWF0ZVxuICBzdGF0ZS5zY29yZSA9IE1hdGgucm91bmQoY29tcHV0ZUxpdmVTY29yZShzdGF0ZSkpO1xuXG4gIC8vIENoZWNrIGZhaWx1cmUgY29uZGl0aW9uc1xuICBpZiAoc3RhdGUuZGFtSW50ZWdyaXR5IDw9IDApIHtcbiAgICBzdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHN0YXRlLmZhaWx1cmVSZWFzb24gPSBzdGF0ZS5pc092ZXJ0b3BwaW5nID8gJ292ZXJ0b3BwaW5nJyA6ICdkYW1fY29sbGFwc2UnO1xuICAgIHN0YXRlLmZhaWx1cmVNZXNzYWdlID0gc3RhdGUuaXNPdmVydG9wcGluZ1xuICAgICAgPyAnUmVzZXJ2b2lyIHdhdGVyIG92ZXJ0b3BwZWQgdGhlIGRhbSBjcmVzdCBhbmQgZXJvZGVkIHRoZSBmb3VuZGF0aW9uISBPcGVuIHRoZSBTcGlsbHdheSBHYXRlIGVhcmxpZXIgd2hlbiB5b3Ugc2VlIGEgc3Rvcm0gcGVhayBhcHByb2FjaGluZyBvbiB0aGUgaHlkcm9ncmFwaC4nXG4gICAgICA6ICdIeWRyb3N0YXRpYyB3YXRlciBwcmVzc3VyZSBjcmFja2VkIHRoZSBkYW0gd2FsbCEgSW5jcmVhc2UgQmFzZSBUaGlja25lc3Mgb3IgQXJjaCBDdXJ2YXR1cmUgdG8gaGFuZGxlIGRlZXAtd2F0ZXIgcHJlc3N1cmUsIGFuZCBjaGVjayB0aGUgU3RyZXNzIEhlYXQgTWFwLic7XG4gICAgZXZlbnRzLmZhaWxlZFN0b3JtID0gdHJ1ZTtcbiAgICByZXR1cm4gZXZlbnRzO1xuICB9XG5cbiAgaWYgKHN0YXRlLnRvd25TYWZldHkgPD0gMCkge1xuICAgIHN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgc3RhdGUuZmFpbHVyZVJlYXNvbiA9ICdkb3duc3RyZWFtX2Zsb29kJztcbiAgICBzdGF0ZS5mYWlsdXJlTWVzc2FnZSA9XG4gICAgICAnVGhlIGRvd25zdHJlYW0gcml2ZXIgc3VyZ2VkIHBhc3QgRmxvb2QgU3RhZ2UgYW5kIGJyZWFjaGVkIHRoZSB0b3duIGxldmVlISBSZWxlYXNlIHdhdGVyIGVhcmxpZXIgYXQgYSBzdGVhZHkgcGFjZSBpbnN0ZWFkIG9mIG9wZW5pbmcgdGhlIHNwaWxsd2F5IHdpZGUgYWxsIGF0IG9uY2UuJztcbiAgICBldmVudHMuZmFpbGVkU3Rvcm0gPSB0cnVlO1xuICAgIHJldHVybiBldmVudHM7XG4gIH1cblxuICAvLyBDaGVjayBzdG9ybSBjb21wbGV0aW9uXG4gIGlmIChzdGF0ZS5lbGFwc2VkID49IHN0YXRlLnNjZW5hcmlvLmR1cmF0aW9uU2Vjb25kcykge1xuICAgIHN0YXRlLmVsYXBzZWQgPSBzdGF0ZS5zY2VuYXJpby5kdXJhdGlvblNlY29uZHM7XG4gICAgc3RhdGUucmVwb3J0ID0gYnVpbGRTdG9ybVJlcG9ydChzdGF0ZSk7XG4gICAgc3RhdGUuc2NvcmUgPSBzdGF0ZS5yZXBvcnQudG90YWxTY29yZTtcbiAgICBzdGF0ZS5zY3JlZW4gPSAnc3VtbWFyeSc7XG4gICAgZXZlbnRzLmNvbXBsZXRlZFN0b3JtID0gdHJ1ZTtcbiAgfVxuXG4gIHJldHVybiBldmVudHM7XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgc3RydWN0dXJhbCBjb25jcmV0ZSBlZmZpY2llbmN5ICgwLi4xMDAlKS5cbiAqIFJld2FyZHMgdGFwZXJlZCB3YWxscyAodGhpbm5lciB0b3AsIHRoaWNrZXIgYmFzZSkgYW5kIHNtYXJ0IGFyY2ggY3VydmF0dXJlXG4gKiByYXRoZXIgdGhhbiBicnV0ZS1mb3JjZSBtYXhpbmcgb3V0IGV2ZXJ5IHRoaWNrbmVzcyBzbGlkZXIuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlU3RydWN0dXJhbEVmZmljaWVuY3koY29udHJvbHM6IERhbUNvbnRyb2xzKTogbnVtYmVyIHtcbiAgY29uc3QgYXZnVGhpY2tuZXNzID0gKGNvbnRyb2xzLnRvcFRoaWNrbmVzcyArIGNvbnRyb2xzLmJhc2VUaGlja25lc3MpICogMC41O1xuICAvLyBJZGVhbCBlZmZpY2llbnQgYXJjaCBkYW0gYXZlcmFnZSB0aGlja25lc3MgaXMgYXJvdW5kIDEwLi4xNW1cbiAgY29uc3QgY29uY3JldGVQZW5hbHR5ID0gTWF0aC5tYXgoMCwgKGF2Z1RoaWNrbmVzcyAtIDEyLjUpICogMy4yKTtcbiAgLy8gQm9udXMgZm9yIHVzaW5nIHByb3BlciBoeWRyb3N0YXRpYyB0YXBlciAoYmFzZSB0aGlja2VyIHRoYW4gdG9wKVxuICBjb25zdCB0YXBlckJvbnVzID0gY29udHJvbHMuYmFzZVRoaWNrbmVzcyA+IGNvbnRyb2xzLnRvcFRoaWNrbmVzcyArIDMgPyAxMCA6IDA7XG4gIC8vIEJvbnVzIGZvciBsZXZlcmFnaW5nIGNhbnlvbiBhcmNoIGN1cnZhdHVyZVxuICBjb25zdCBhcmNoQm9udXMgPSAoY29udHJvbHMuYXJjaEN1cnZhdHVyZSAvIDEwMCkgKiAxNDtcbiAgcmV0dXJuIE1hdGgubWF4KDMwLCBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoODYgLSBjb25jcmV0ZVBlbmFsdHkgKyB0YXBlckJvbnVzICsgYXJjaEJvbnVzKSkpO1xufVxuXG5mdW5jdGlvbiBjb21wdXRlTGl2ZVNjb3JlKHN0YXRlOiBTaW1TdGF0ZSk6IG51bWJlciB7XG4gIGNvbnN0IGVuZXJneVJhdGlvID0gTWF0aC5taW4oMS4xNSwgc3RhdGUuZW5lcmd5TVdoIC8gTWF0aC5tYXgoMC4xLCBzdGF0ZS5zY2VuYXJpby50YXJnZXRFbmVyZ3lNV2gpKTtcbiAgY29uc3Qgc2FmZXR5UmF0aW8gPSAoc3RhdGUuZGFtSW50ZWdyaXR5ICsgc3RhdGUudG93blNhZmV0eSkgLyAyMDA7XG4gIGNvbnN0IGRlc2lnblBjdCA9IGNvbXB1dGVTdHJ1Y3R1cmFsRWZmaWNpZW5jeShzdGF0ZS5jb250cm9scykgLyAxMDA7XG4gIHJldHVybiBlbmVyZ3lSYXRpbyAqIDQwMCArIHNhZmV0eVJhdGlvICogNDAwICsgZGVzaWduUGN0ICogMjAwO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRTdG9ybVJlcG9ydChzdGF0ZTogU2ltU3RhdGUpOiBTdG9ybVJlcG9ydCB7XG4gIGNvbnN0IHsgc2NlbmFyaW8sIGVuZXJneU1XaCwgd2F0ZXJEZXB0aCwgZGFtSW50ZWdyaXR5LCB0b3duU2FmZXR5LCBjb250cm9scyB9ID0gc3RhdGU7XG5cbiAgLy8gMS4gUG93ZXIgR2VuZXJhdGlvbiBTY29yZSAoMC4uMzUwKVxuICBjb25zdCBlbmVyZ3lSYXRpbyA9IE1hdGgubWluKDEuMTUsIGVuZXJneU1XaCAvIE1hdGgubWF4KDAuMSwgc2NlbmFyaW8udGFyZ2V0RW5lcmd5TVdoKSk7XG4gIGNvbnN0IGVuZXJneVNjb3JlID0gTWF0aC5yb3VuZChNYXRoLm1pbigzNTAsIGVuZXJneVJhdGlvICogMzIwKSk7XG5cbiAgLy8gMi4gV2F0ZXIgU2F2ZWQgU2NvcmUgKDAuLjI1MCkgXHUyMDE0IGtlZXBpbmcgcmVzZXJ2b2lyIGhlYWx0aHkgbmVhciB0YXJnZXRSZXRhaW5lZERlcHRoIChub3QgZHJhaW5lZCBlbXB0eSEpXG4gIGNvbnN0IHdhdGVyU2F2ZWRQY3QgPSBNYXRoLm1heChcbiAgICAwLFxuICAgIE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgod2F0ZXJEZXB0aCAvIE1hdGgubWF4KDEsIHNjZW5hcmlvLnRhcmdldFJldGFpbmVkRGVwdGgpKSAqIDEwMCkpLFxuICApO1xuICBjb25zdCB3YXRlclNjb3JlID0gTWF0aC5yb3VuZCgod2F0ZXJTYXZlZFBjdCAvIDEwMCkgKiAyNTApO1xuXG4gIC8vIDMuIFN0cnVjdHVyYWwgJiBNYXRlcmlhbCBFZmZpY2llbmN5ICgwLi4xNTApXG4gIGNvbnN0IHN0cnVjdHVyYWxFZmZpY2llbmN5UGN0ID0gY29tcHV0ZVN0cnVjdHVyYWxFZmZpY2llbmN5KGNvbnRyb2xzKTtcbiAgY29uc3QgZGVzaWduU2NvcmUgPSBNYXRoLnJvdW5kKChzdHJ1Y3R1cmFsRWZmaWNpZW5jeVBjdCAvIDEwMCkgKiAxNTApO1xuXG4gIC8vIDQuIFNhZmV0eSAmIEludGVncml0eSBTY29yZSAoMC4uMjUwKVxuICBjb25zdCBzYWZldHlGcmFjID0gKGRhbUludGVncml0eSAqIDAuNSArIHRvd25TYWZldHkgKiAwLjUpIC8gMTAwO1xuICBjb25zdCBzYWZldHlTY29yZSA9IE1hdGgucm91bmQoc2FmZXR5RnJhYyAqIDI1MCk7XG5cbiAgY29uc3QgdG90YWxTY29yZSA9IGVuZXJneVNjb3JlICsgd2F0ZXJTY29yZSArIGRlc2lnblNjb3JlICsgc2FmZXR5U2NvcmU7XG5cbiAgbGV0IGdyYWRlOiBFZmZpY2llbmN5R3JhZGUgPSAnQyc7XG4gIGlmICh0b3RhbFNjb3JlID49IDg2MCAmJiBkYW1JbnRlZ3JpdHkgPj0gOTAgJiYgdG93blNhZmV0eSA+PSA5MCkge1xuICAgIGdyYWRlID0gJ1MnO1xuICB9IGVsc2UgaWYgKHRvdGFsU2NvcmUgPj0gNzMwKSB7XG4gICAgZ3JhZGUgPSAnQSc7XG4gIH0gZWxzZSBpZiAodG90YWxTY29yZSA+PSA1ODApIHtcbiAgICBncmFkZSA9ICdCJztcbiAgfVxuXG4gIGxldCBmZWVkYmFjayA9ICcnO1xuICBpZiAoZ3JhZGUgPT09ICdTJykge1xuICAgIGZlZWRiYWNrID1cbiAgICAgICdNYXN0ZXJmdWwgaHlkcmF1bGljIGVuZ2luZWVyaW5nISBZb3UgdGFtZWQgdGhlIHN0b3JtIHN1cmdlLCBwb3dlcmVkIHRoZSB2YWxsZXksIGNvbnNlcnZlZCByZXNlcnZvaXIgd2F0ZXIsIGFuZCBrZXB0IHN0cmVzcyBzYWZlbHkgaW4gdGhlIGdyZWVuLic7XG4gIH0gZWxzZSBpZiAoZ3JhZGUgPT09ICdBJykge1xuICAgIGZlZWRiYWNrID1cbiAgICAgICdHcmVhdCBmbG9vZCBjb250cm9sISBUbyByZWFjaCBhbiBTIEdyYWRlLCB0cnkgdHJpbW1pbmcgZXhjZXNzIHRvcC13YWxsIGNvbmNyZXRlIHdpdGggaGlnaGVyIGFyY2ggY3VydmF0dXJlIGFuZCBrZWVwaW5nIHR1cmJpbmVzIGh1bW1pbmcgc3RlYWRpbHkuJztcbiAgfSBlbHNlIGlmIChncmFkZSA9PT0gJ0InKSB7XG4gICAgZmVlZGJhY2sgPVxuICAgICAgJ1RoZSB2YWxsZXkgc3Vydml2ZWQgdGhlIHN0b3JtISBXYXRjaCB0aGUgaHlkcm9ncmFwaCBlYXJsaWVyIHRvIHNtb290aCBvdXQgc3BpbGx3YXkgcmVsZWFzZXMgYW5kIGJvb3N0IHlvdXIgaHlkcm9lbGVjdHJpYyBlbmVyZ3kgb3V0cHV0Lic7XG4gIH0gZWxzZSB7XG4gICAgZmVlZGJhY2sgPVxuICAgICAgJ1lvdSBtYWRlIGl0IHRocm91Z2gsIHRob3VnaCB0aGUgYmFzaW4gd2FzIHB1c2hlZCBoYXJkLiBVc2UgdGhlIFN0cmVzcyBIZWF0IE1hcCB0byBzdHJlbmd0aGVuIHdlYWsgem9uZXMgYW5kIGJhbGFuY2UgdHVyYmluZSBmbG93IHdpdGggc3BpbGx3YXkgdGltaW5nLic7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHNjZW5hcmlvSWQ6IHNjZW5hcmlvLmlkLFxuICAgIHNjZW5hcmlvTmFtZTogc2NlbmFyaW8ubmFtZSxcbiAgICBncmFkZSxcbiAgICB0b3RhbFNjb3JlLFxuICAgIGVuZXJneUdlbmVyYXRlZE1XaDogTnVtYmVyKGVuZXJneU1XaC50b0ZpeGVkKDIpKSxcbiAgICB0YXJnZXRFbmVyZ3lNV2g6IHNjZW5hcmlvLnRhcmdldEVuZXJneU1XaCxcbiAgICBlbmVyZ3lTY29yZSxcbiAgICB3YXRlclNhdmVkUGN0LFxuICAgIHdhdGVyU2NvcmUsXG4gICAgc3RydWN0dXJhbEVmZmljaWVuY3lQY3QsXG4gICAgZGVzaWduU2NvcmUsXG4gICAgc2FmZXR5U2NvcmUsXG4gICAgbWF4U3RyZXNzUGN0OiBNYXRoLnJvdW5kKHN0YXRlLnBlYWtTdHJlc3NSYXRpbyAqIDEwMCksXG4gICAgcGVha0Rvd25zdHJlYW1NOiBOdW1iZXIoc3RhdGUucGVha0Rvd25zdHJlYW1MZXZlbC50b0ZpeGVkKDEpKSxcbiAgICBmbG9vZFN0YWdlTTogc2NlbmFyaW8uZmxvb2RTdGFnZSxcbiAgICBmZWVkYmFjayxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBldmFsdWF0ZUh5ZHJvZ3JhcGhJbmZsb3cgfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5pbXBvcnQgeyBEQU1fSEVJR0hUX00gfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgU2ltU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFNwcmF5UGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENhbnlvblJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBzcHJheTogU3ByYXlQYXJ0aWNsZVtdID0gW107XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghY3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgTWF0aC5mbG9vcihyZWN0LndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoKSk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDI0MCwgTWF0aC5mbG9vcihyZWN0LmhlaWdodCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQpKTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSB3O1xuICAgIHRoaXMuaGVpZ2h0ID0gaDtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodyAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICByZW5kZXIoc3RhdGU6IFNpbVN0YXRlLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY29uc3QgdyA9IHRoaXMud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuaGVpZ2h0O1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIENvbXB1dGUgcmVzcG9uc2l2ZSBjYW55b24gc2NlbmUgZ2VvbWV0cnlcbiAgICAvLyBMZWF2ZSBjb21mb3J0YWJsZSBoZWFkcm9vbSBmb3IgdG9wIEhVRCBiYXIgYW5kIGJvdHRvbSBjb250cm9sIGRlY2tcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaCA+IHcgKiAxLjA1O1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IHcgPCA3MjAgfHwgaCA8IDQ4MDtcblxuICAgIGNvbnN0IHRvcFBhZCA9IGlzQ29tcGFjdCA/IDYyIDogNzg7XG4gICAgY29uc3QgYm90dG9tUGFkID0gaXNQb3J0cmFpdCA/IE1hdGgubWluKGggKiAwLjQyLCAzMzApIDogaXNDb21wYWN0ID8gMTE2IDogMTY4O1xuICAgIGNvbnN0IHNjZW5lQm90dG9tID0gaCAtIGJvdHRvbVBhZDtcbiAgICBjb25zdCBzY2VuZUhlaWdodCA9IE1hdGgubWF4KDE1MCwgc2NlbmVCb3R0b20gLSB0b3BQYWQpO1xuXG4gICAgLy8gVmVydGljYWwgc2NhbGU6IDYwbSBkYW0gc3BhbnMgfjcyJSBvZiB1c2FibGUgc2NlbmUgaGVpZ2h0IHNvIGNyZXN0IHN0cmVzcyBiYWRnZSBoYXMgaGVhZHJvb21cbiAgICBjb25zdCByaXZlcmJlZFkgPSBzY2VuZUJvdHRvbSAtIE1hdGgubWluKDI0LCBzY2VuZUhlaWdodCAqIDAuMDgpO1xuICAgIGNvbnN0IGRhbVB4SGVpZ2h0ID0gTWF0aC5taW4oc2NlbmVIZWlnaHQgKiAoaXNDb21wYWN0ID8gMC42OCA6IDAuNzYpLCBpc1BvcnRyYWl0ID8gMjQ1IDogMzM1KTtcbiAgICBjb25zdCBweFBlck1ldGVyID0gZGFtUHhIZWlnaHQgLyBEQU1fSEVJR0hUX007XG4gICAgY29uc3QgZGFtQ3Jlc3RZID0gcml2ZXJiZWRZIC0gZGFtUHhIZWlnaHQ7XG5cbiAgICAvLyBIb3Jpem9udGFsIGxheW91dDpcbiAgICAvLyBMZWZ0IDAuLmRhbUZhY2VYID0gVXBzdHJlYW0gUmVzZXJ2b2lyXG4gICAgLy8gZGFtRmFjZVguLmRhbUJhc2VSaWdodFggPSBDb25jcmV0ZSBEYW0gQ3Jvc3MtU2VjdGlvblxuICAgIC8vIGRhbUJhc2VSaWdodFguLncgPSBQbHVuZ2UgUG9vbCwgRG93bnN0cmVhbSBSaXZlciwgTGV2ZWUgJiBWYWxsZXkgVG93blxuICAgIGNvbnN0IGRhbUZhY2VYID0gTWF0aC5yb3VuZCh3ICogKGlzUG9ydHJhaXQgPyAwLjQwIDogMC40MikpO1xuICAgIGNvbnN0IHRvcFRoaWNrUHggPSBNYXRoLm1heCgxMCwgc3RhdGUuY29udHJvbHMudG9wVGhpY2tuZXNzICogcHhQZXJNZXRlciAqIDEuMzUpO1xuICAgIGNvbnN0IGJhc2VUaGlja1B4ID0gTWF0aC5tYXgodG9wVGhpY2tQeCArIDYsIHN0YXRlLmNvbnRyb2xzLmJhc2VUaGlja25lc3MgKiBweFBlck1ldGVyICogMS4zNSk7XG4gICAgY29uc3QgZGFtQ3Jlc3RSaWdodFggPSBkYW1GYWNlWCArIHRvcFRoaWNrUHg7XG4gICAgY29uc3QgZGFtQmFzZVJpZ2h0WCA9IGRhbUZhY2VYICsgYmFzZVRoaWNrUHg7XG5cbiAgICAvLyAxLiBCbHVlcHJpbnQgU2t5ICYgRW5naW5lZXJpbmcgR3JpZFxuICAgIHRoaXMuZHJhd1NreUFuZEdyaWQoY3R4LCB3LCBoLCBzdGF0ZSk7XG5cbiAgICAvLyAyLiBEaXN0YW50IENhbnlvbiBTaWxob3VldHRlcyAmIEJlZHJvY2tcbiAgICB0aGlzLmRyYXdDYW55b25CYWNrZHJvcChjdHgsIHcsIGgsIGRhbUZhY2VYLCByaXZlcmJlZFksIGRhbUNyZXN0WSwgcHhQZXJNZXRlcik7XG5cbiAgICAvLyAzLiBBbmltYXRlZCBTdG9ybSBSYWluIChzY2FsZXMgd2l0aCBpbmZsb3cpXG4gICAgdGhpcy5kcmF3UmFpbihjdHgsIHcsIHJpdmVyYmVkWSwgc3RhdGUpO1xuXG4gICAgLy8gNC4gVXBzdHJlYW0gUmVzZXJ2b2lyIFdhdGVyICsgRGVwdGggU2NhbGVcbiAgICBjb25zdCB3YXRlclN1cmZhY2VZID0gcml2ZXJiZWRZIC0gc3RhdGUud2F0ZXJEZXB0aCAqIHB4UGVyTWV0ZXI7XG4gICAgdGhpcy5kcmF3UmVzZXJ2b2lyV2F0ZXIoY3R4LCBkYW1GYWNlWCwgd2F0ZXJTdXJmYWNlWSwgcml2ZXJiZWRZLCBkYW1DcmVzdFksIHB4UGVyTWV0ZXIsIHN0YXRlKTtcblxuICAgIC8vIDUuIERvd25zdHJlYW0gUml2ZXIgQmFzaW4sIFBsdW5nZSBQb29sLCBMZXZlZSAmIFRvd25cbiAgICB0aGlzLmRyYXdEb3duc3RyZWFtQmFzaW4oY3R4LCBkYW1CYXNlUmlnaHRYLCB3LCByaXZlcmJlZFksIHB4UGVyTWV0ZXIsIHN0YXRlKTtcblxuICAgIC8vIDYuIERhbSBDcm9zcy1TZWN0aW9uIChDb25jcmV0ZSwgUGVuc3RvY2ssIFR1cmJpbmUsIFNwaWxsd2F5IEdhdGUsIEhlYXRtYXAsIENyYWNrcylcbiAgICB0aGlzLmRyYXdEYW1TdHJ1Y3R1cmUoXG4gICAgICBjdHgsXG4gICAgICBkYW1GYWNlWCxcbiAgICAgIGRhbUNyZXN0UmlnaHRYLFxuICAgICAgZGFtQmFzZVJpZ2h0WCxcbiAgICAgIGRhbUNyZXN0WSxcbiAgICAgIHJpdmVyYmVkWSxcbiAgICAgIHB4UGVyTWV0ZXIsXG4gICAgICBzdGF0ZSxcbiAgICApO1xuXG4gICAgLy8gNy4gQW5pbWF0ZWQgU3BpbGx3YXkgV2F0ZXIgSmV0ICYgU3ByYXkgUGFydGljbGVzXG4gICAgdGhpcy5kcmF3U3BpbGx3YXlDYXNjYWRlKFxuICAgICAgY3R4LFxuICAgICAgZGFtRmFjZVgsXG4gICAgICBkYW1DcmVzdFJpZ2h0WCxcbiAgICAgIGRhbUJhc2VSaWdodFgsXG4gICAgICBkYW1DcmVzdFksXG4gICAgICByaXZlcmJlZFksXG4gICAgICB3YXRlclN1cmZhY2VZLFxuICAgICAgcHhQZXJNZXRlcixcbiAgICAgIHN0YXRlLFxuICAgICAgZHQsXG4gICAgKTtcblxuICAgIC8vIDguIEh5ZHJvc3RhdGljIERlcHRoLVByZXNzdXJlIEFycm93cyAoUCA9IHJobyAqIGcgKiBoKVxuICAgIGlmIChzdGF0ZS5jb250cm9scy5zaG93UHJlc3N1cmVBcnJvd3MpIHtcbiAgICAgIHRoaXMuZHJhd1ByZXNzdXJlQXJyb3dzKGN0eCwgZGFtRmFjZVgsIHdhdGVyU3VyZmFjZVksIHJpdmVyYmVkWSwgcHhQZXJNZXRlciwgc3RhdGUpO1xuICAgIH1cblxuICAgIC8vIDkuIEJlZHJvY2sgRm91bmRhdGlvbiBGbG9vclxuICAgIHRoaXMuZHJhd0ZvdW5kYXRpb25CZWRyb2NrKGN0eCwgdywgaCwgcml2ZXJiZWRZKTtcblxuICAgIC8vIDEwLiBUb3AtRG93biBBcmNoIFBsYW4gSW5zZXQgRGlhZ3JhbSAoc2hvd3MgdGhydXN0IHRyYW5zZmVyIGludG8gY2FueW9uIHdhbGxzISlcbiAgICBpZiAoIWlzQ29tcGFjdCB8fCB3ID49IDYyMCkge1xuICAgICAgY29uc3QgaW5zZXRXID0gaXNQb3J0cmFpdCA/IDEzMiA6IDE2NDtcbiAgICAgIGNvbnN0IGluc2V0SCA9IGlzUG9ydHJhaXQgPyA4NiA6IDEwMjtcbiAgICAgIGNvbnN0IGluc2V0WCA9IHcgLSBpbnNldFcgLSAxNDtcbiAgICAgIGNvbnN0IGluc2V0WSA9IHRvcFBhZCArIDY7XG4gICAgICB0aGlzLmRyYXdBcmNoUGxhbkluc2V0KGN0eCwgaW5zZXRYLCBpbnNldFksIGluc2V0VywgaW5zZXRILCBzdGF0ZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2t5QW5kR3JpZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHN0YXRlOiBTaW1TdGF0ZSxcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3Rvcm1JbnRlbnNpdHkgPSBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCAoc3RhdGUuaW5mbG93TTNzIC0gMjAwKSAvIDExMDApKTtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIHN0b3JtSW50ZW5zaXR5ID4gMC41ID8gJyMwNzExMWMnIDogJyMwYjE5MjknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjU1LCBzdG9ybUludGVuc2l0eSA+IDAuNSA/ICcjMTAyMDMxJyA6ICcjMTMyYTQyJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJyMwOTEzMWUnKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBDcmlzcCBibHVlcHJpbnQgY29vcmRpbmF0ZSBncmlkXG4gICAgY29uc3QgbWlub3IgPSAzMjtcbiAgICBjb25zdCBtYWpvciA9IDEyODtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDcyLCAxNjUsIDIzNSwgMC4wNjUpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCB3OyB4ICs9IG1pbm9yKSB7XG4gICAgICBjdHgubW92ZVRvKHggKyAwLjUsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4ICsgMC41LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCBoOyB5ICs9IG1pbm9yKSB7XG4gICAgICBjdHgubW92ZVRvKDAsIHkgKyAwLjUpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5ICsgMC41KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoNzIsIDE2NSwgMjM1LCAwLjEzKSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDwgdzsgeCArPSBtYWpvcikge1xuICAgICAgY3R4Lm1vdmVUbyh4ICsgMC41LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCArIDAuNSwgaCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgaDsgeSArPSBtYWpvcikge1xuICAgICAgY3R4Lm1vdmVUbygwLCB5ICsgMC41KTtcbiAgICAgIGN0eC5saW5lVG8odywgeSArIDAuNSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NhbnlvbkJhY2tkcm9wKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHc6IG51bWJlcixcbiAgICBfaDogbnVtYmVyLFxuICAgIGRhbUZhY2VYOiBudW1iZXIsXG4gICAgcml2ZXJiZWRZOiBudW1iZXIsXG4gICAgZGFtQ3Jlc3RZOiBudW1iZXIsXG4gICAgcHhQZXJNZXRlcjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICAvLyBGYXIgY2FueW9uIHJpZGdlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIwLCAzOCwgNTYsIDAuNzIpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCByaXZlcmJlZFkpO1xuICAgIGN0eC5saW5lVG8oMCwgZGFtQ3Jlc3RZIC0gMjYpO1xuICAgIGN0eC5saW5lVG8odyAqIDAuMTYsIGRhbUNyZXN0WSAtIDUyKTtcbiAgICBjdHgubGluZVRvKHcgKiAwLjM0LCBkYW1DcmVzdFkgLSAxNCk7XG4gICAgY3R4LmxpbmVUbyhkYW1GYWNlWCArIDQwLCBkYW1DcmVzdFkgKyAxMik7XG4gICAgY3R4LmxpbmVUbyh3ICogMC42OCwgZGFtQ3Jlc3RZIC0gMjgpO1xuICAgIGN0eC5saW5lVG8odyAqIDAuODYsIGRhbUNyZXN0WSAtIDQ2KTtcbiAgICBjdHgubGluZVRvKHcsIGRhbUNyZXN0WSAtIDE4KTtcbiAgICBjdHgubGluZVRvKHcsIHJpdmVyYmVkWSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBTYW5kc3RvbmUgY2FueW9uIGFidXRtZW50IHNpbGhvdWV0dGUgYmVoaW5kIGRhbVxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFiMmMzZCc7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTMwLCAxNzgsIDIxNSwgMC4yOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oMCwgcml2ZXJiZWRZKTtcbiAgICBjdHgubGluZVRvKDAsIGRhbUNyZXN0WSAtIDgpO1xuICAgIGN0eC5saW5lVG8oZGFtRmFjZVggKiAwLjMyLCBkYW1DcmVzdFkgKyAxNik7XG4gICAgY3R4LmxpbmVUbyhkYW1GYWNlWCAqIDAuNjgsIGRhbUNyZXN0WSArIDM0KTtcbiAgICBjdHgubGluZVRvKGRhbUZhY2VYICsgMzYsIGRhbUNyZXN0WSArIDQ2KTtcbiAgICBjdHgubGluZVRvKHcgKiAwLjY0LCByaXZlcmJlZFkgLSAxOCAqIHB4UGVyTWV0ZXIpO1xuICAgIGN0eC5saW5lVG8odywgcml2ZXJiZWRZIC0gMTQgKiBweFBlck1ldGVyKTtcbiAgICBjdHgubGluZVRvKHcsIHJpdmVyYmVkWSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UmFpbihcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB3OiBudW1iZXIsXG4gICAgcml2ZXJiZWRZOiBudW1iZXIsXG4gICAgc3RhdGU6IFNpbVN0YXRlLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBpbnRlbnNpdHkgPSBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCAoc3RhdGUuaW5mbG93TTNzIC0gMTgwKSAvIDkwMCkpO1xuICAgIGlmIChpbnRlbnNpdHkgPCAwLjA1KSByZXR1cm47XG5cbiAgICBjb25zdCBkcm9wQ291bnQgPSBNYXRoLmZsb29yKDI0ICsgaW50ZW5zaXR5ICogNzgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDE0NywgMjE1LCAyNTUsICR7MC4xNCArIGludGVuc2l0eSAqIDAuMjh9KWA7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkcm9wQ291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgc2VlZCA9IGkgKiA5Ny4zMTtcbiAgICAgIGNvbnN0IHggPSAoKHNlZWQgKiAxMy43ICsgc3RhdGUud2F2ZVBoYXNlICogNDIpICUgKHcgKyA2MCkpIC0gMzA7XG4gICAgICBjb25zdCB5ID0gKChzZWVkICogMjkuMSArIHN0YXRlLndhdmVQaGFzZSAqICgxODAgKyBpbnRlbnNpdHkgKiAxNDApKSAlIHJpdmVyYmVkWSk7XG4gICAgICBjb25zdCBsZW4gPSAxMCArIGludGVuc2l0eSAqIDE0O1xuICAgICAgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGN0eC5saW5lVG8oeCAtIDMuNSwgeSArIGxlbik7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Jlc2Vydm9pcldhdGVyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGRhbUZhY2VYOiBudW1iZXIsXG4gICAgd2F0ZXJTdXJmYWNlWTogbnVtYmVyLFxuICAgIHJpdmVyYmVkWTogbnVtYmVyLFxuICAgIGRhbUNyZXN0WTogbnVtYmVyLFxuICAgIHB4UGVyTWV0ZXI6IG51bWJlcixcbiAgICBzdGF0ZTogU2ltU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWRUb3BZID0gTWF0aC5taW4ocml2ZXJiZWRZIC0gNCwgd2F0ZXJTdXJmYWNlWSk7XG5cbiAgICAvLyBEZWVwIHJlc2Vydm9pciBncmFkaWVudCAoYnJpZ2h0IGN5YW4gYXQgdG9wIC0+IGRlZXAgcHJlc3N1cmUgYmx1ZSBhdCBiYXNlKVxuICAgIGNvbnN0IHdhdGVyR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCBjbGFtcGVkVG9wWSwgMCwgcml2ZXJiZWRZKTtcbiAgICB3YXRlckdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDM4LCAxOTgsIDI0NSwgMC44NCknKTtcbiAgICB3YXRlckdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDE4LCAxMTgsIDE5NiwgMC45MCknKTtcbiAgICB3YXRlckdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEwLCA1NiwgMTE2LCAwLjk2KScpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IHdhdGVyR3JhZDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCByaXZlcmJlZFkpO1xuICAgIGN0eC5saW5lVG8oMCwgY2xhbXBlZFRvcFkpO1xuXG4gICAgY29uc3Qgd2F2ZUFtcCA9IDEuOCArIE1hdGgubWluKDMuNSwgc3RhdGUuaW5mbG93TTNzIC8gMzgwKTtcbiAgICBjb25zdCBzdGVwcyA9IDI4O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSAoaSAvIHN0ZXBzKSAqIGRhbUZhY2VYO1xuICAgICAgY29uc3QgeSA9XG4gICAgICAgIGNsYW1wZWRUb3BZICtcbiAgICAgICAgTWF0aC5zaW4oeCAqIDAuMDMyICsgc3RhdGUud2F2ZVBoYXNlICogMS40KSAqIHdhdmVBbXAgK1xuICAgICAgICBNYXRoLmNvcyh4ICogMC4wNyAtIHN0YXRlLndhdmVQaGFzZSAqIDIuMSkgKiAod2F2ZUFtcCAqIDAuNDUpO1xuICAgICAgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LmxpbmVUbyhkYW1GYWNlWCwgcml2ZXJiZWRZKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIENyaXNwIGlsbHVtaW5hdGVkIHN1cmZhY2UgY3Jlc3QgbGluZVxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmlzT3ZlcnRvcHBpbmcgPyAnI2ZmNmI2YicgOiAnIzhjZWNmZic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgeCA9IChpIC8gc3RlcHMpICogZGFtRmFjZVg7XG4gICAgICBjb25zdCB5ID1cbiAgICAgICAgY2xhbXBlZFRvcFkgK1xuICAgICAgICBNYXRoLnNpbih4ICogMC4wMzIgKyBzdGF0ZS53YXZlUGhhc2UgKiAxLjQpICogd2F2ZUFtcCArXG4gICAgICAgIE1hdGguY29zKHggKiAwLjA3IC0gc3RhdGUud2F2ZVBoYXNlICogMi4xKSAqICh3YXZlQW1wICogMC40NSk7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gU3VidGxlIGhvcml6b250YWwgaHlkcm9zdGF0aWMgZGVwdGggc3RyYXRhIGxpbmVzIGluc2lkZSB3YXRlclxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0MCwgMjM2LCAyNTUsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDZdKTtcbiAgICBmb3IgKGxldCBtID0gMTA7IG0gPD0gNTA7IG0gKz0gMTApIHtcbiAgICAgIGNvbnN0IHkgPSByaXZlcmJlZFkgLSBtICogcHhQZXJNZXRlcjtcbiAgICAgIGlmICh5ID4gY2xhbXBlZFRvcFkgKyA4KSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyg0MiwgeSk7XG4gICAgICAgIGN0eC5saW5lVG8oZGFtRmFjZVggLSA2LCB5KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgLy8gRGVwdGggZ2F1Z2UgdGlja3MgYWxvbmcgbGVmdCBlZGdlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIwNSwgMjM1LCAyNTUsIDAuODUpJztcbiAgICBjdHguZm9udCA9ICdib2xkIDExcHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBmb3IgKGxldCBtID0gMTA7IG0gPD0gNjA7IG0gKz0gMTApIHtcbiAgICAgIGNvbnN0IHkgPSByaXZlcmJlZFkgLSBtICogcHhQZXJNZXRlcjtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IG0gPT09IDYwID8gJ3JnYmEoMjU1LCAxOTYsIDg2LCAwLjcpJyA6ICdyZ2JhKDE2MCwgMjEyLCAyNDgsIDAuNSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IG0gPT09IDYwID8gMS41IDogMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oNiwgeSk7XG4gICAgICBjdHgubGluZVRvKG0gPT09IDYwID8gMjIgOiAxNiwgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gbSA9PT0gNjAgPyAnI2ZmZDE2NicgOiAncmdiYSgxOTUsIDIyOCwgMjUwLCAwLjgpJztcbiAgICAgIGN0eC5maWxsVGV4dChtID09PSA2MCA/ICc2MG0gQ1JFU1QnIDogYCR7bX1tYCwgMjIsIHkpO1xuICAgIH1cblxuICAgIC8vIEN1cnJlbnQgcmVzZXJ2b2lyIGVsZXZhdGlvbiBiYWRnZSAocGxhY2VkIGNsZWFyIG9mIGxlZnQgZGVwdGggdGlja3MpXG4gICAgY29uc3QgYmFkZ2VZID0gTWF0aC5tYXgoZGFtQ3Jlc3RZIC0gMTYsIE1hdGgubWluKHJpdmVyYmVkWSAtIDIyLCBjbGFtcGVkVG9wWSAtIDE0KSk7XG4gICAgY29uc3QgYmFkZ2VYID0gTWF0aC5taW4oNTgsIE1hdGgubWF4KDE0LCBkYW1GYWNlWCAtIDE0NikpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5LCAyNCwgMzksIDAuODYpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS5pc092ZXJ0b3BwaW5nID8gJyNmZjVjNWMnIDogJyMzOGJkZjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBiYWRnZVgsIGJhZGdlWSAtIDExLCAxMzQsIDIyLCA1KTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5pc092ZXJ0b3BwaW5nID8gJyNmZjhmOGYnIDogJyNlMGY3ZmYnO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgMTFweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dChgTEFLRSAke3N0YXRlLndhdGVyRGVwdGgudG9GaXhlZCgxKX1tIC8gNjBtYCwgYmFkZ2VYICsgOCwgYmFkZ2VZKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RhbVN0cnVjdHVyZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBkYW1GYWNlWDogbnVtYmVyLFxuICAgIGRhbUNyZXN0UmlnaHRYOiBudW1iZXIsXG4gICAgZGFtQmFzZVJpZ2h0WDogbnVtYmVyLFxuICAgIGRhbUNyZXN0WTogbnVtYmVyLFxuICAgIHJpdmVyYmVkWTogbnVtYmVyLFxuICAgIHB4UGVyTWV0ZXI6IG51bWJlcixcbiAgICBzdGF0ZTogU2ltU3RhdGUsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGRhbUhlaWdodCA9IHJpdmVyYmVkWSAtIGRhbUNyZXN0WTtcblxuICAgIC8vIFJlZCB3YXJuaW5nIGF1cmEgYXJvdW5kIGRhbSB3aGVuIHN0cmVzcyA+PSA5MCVcbiAgICBpZiAoc3RhdGUuaXNIaWdoU3RyZXNzIHx8IHN0YXRlLmlzT3ZlcnRvcHBpbmcpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC40NSArIDAuNDUgKiBNYXRoLnNpbihzdGF0ZS53YXZlUGhhc2UgKiA0LjUpO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGByZ2JhKDI1NSwgNTksIDU5LCAkezAuNDUgKyBwdWxzZSAqIDAuNDV9KWA7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDI0ICsgcHVsc2UgKiAxNDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDU5LCA1OSwgJHswLjE4ICsgcHVsc2UgKiAwLjE2fSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhkYW1GYWNlWCAtIDQsIGRhbUNyZXN0WSAtIDQpO1xuICAgICAgY3R4LmxpbmVUbyhkYW1DcmVzdFJpZ2h0WCArIDQsIGRhbUNyZXN0WSAtIDQpO1xuICAgICAgY3R4LmxpbmVUbyhkYW1CYXNlUmlnaHRYICsgNiwgcml2ZXJiZWRZICsgMik7XG4gICAgICBjdHgubGluZVRvKGRhbUZhY2VYIC0gNCwgcml2ZXJiZWRZICsgMik7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBCYXNlIGNvbmNyZXRlIHRyYXBlem9pZCBwb2x5Z29uXG4gICAgY29uc3QgY29uY3JldGVHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KGRhbUZhY2VYLCBkYW1DcmVzdFksIGRhbUJhc2VSaWdodFgsIHJpdmVyYmVkWSk7XG4gICAgY29uY3JldGVHcmFkLmFkZENvbG9yU3RvcCgwLCAnI2E4YmFjOScpO1xuICAgIGNvbmNyZXRlR3JhZC5hZGRDb2xvclN0b3AoMC41LCAnIzdjOTFhMycpO1xuICAgIGNvbmNyZXRlR3JhZC5hZGRDb2xvclN0b3AoMSwgJyM1ODZjN2QnKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZGFtRmFjZVgsIGRhbUNyZXN0WSk7XG4gICAgY3R4LmxpbmVUbyhkYW1DcmVzdFJpZ2h0WCwgZGFtQ3Jlc3RZKTtcbiAgICBjdHgubGluZVRvKGRhbUJhc2VSaWdodFgsIHJpdmVyYmVkWSk7XG4gICAgY3R4LmxpbmVUbyhkYW1GYWNlWCwgcml2ZXJiZWRZKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGNvbmNyZXRlR3JhZDtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQ2xpcCBpbnNpZGUgZGFtIHBvbHlnb24gZm9yIGNvbmNyZXRlIGpvaW50cywgc3RyZXNzIGhlYXRtYXAsIGFuZCBjcmFja3NcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgLy8gU3VidGxlIGhvcml6b250YWwgY29uY3JldGUgbGlmdCBqb2ludHNcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyMiwgMzYsIDQ4LCAwLjI1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgZm9yIChsZXQgeSA9IGRhbUNyZXN0WSArIDE0OyB5IDwgcml2ZXJiZWRZOyB5ICs9IDE4KSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGRhbUZhY2VYLCB5KTtcbiAgICAgIGN0eC5saW5lVG8oZGFtQmFzZVJpZ2h0WCwgeSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gQXJjaCBjdXJ2YXR1cmUgcmliIHNoYWRpbmcgY3VlIG9uIHRoZSBjcm9zcy1zZWN0aW9uXG4gICAgaWYgKHN0YXRlLmNvbnRyb2xzLmFyY2hDdXJ2YXR1cmUgPiA1KSB7XG4gICAgICBjb25zdCBhcmNoQWxwaGEgPSAoc3RhdGUuY29udHJvbHMuYXJjaEN1cnZhdHVyZSAvIDEwMCkgKiAwLjMyO1xuICAgICAgY29uc3QgYXJjaEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoZGFtRmFjZVgsIGRhbUNyZXN0WSwgZGFtRmFjZVggKyAyNiwgZGFtQ3Jlc3RZKTtcbiAgICAgIGFyY2hHcmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSg1NiwgMTg5LCAyNDgsICR7YXJjaEFscGhhfSlgKTtcbiAgICAgIGFyY2hHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg1NiwgMTg5LCAyNDgsIDApJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gYXJjaEdyYWQ7XG4gICAgICBjdHguZmlsbFJlY3QoZGFtRmFjZVgsIGRhbUNyZXN0WSwgZGFtQmFzZVJpZ2h0WCAtIGRhbUZhY2VYLCBkYW1IZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIFN0cmVzcyBIZWF0IE1hcCBPdmVybGF5IChvciBhdXRvbWF0aWMgcmVkIGdsb3cgaW4gY3JpdGljYWwgc2xpY2VzKVxuICAgIGNvbnN0IHNsaWNlSCA9IGRhbUhlaWdodCAvIHN0YXRlLnNsaWNlcy5sZW5ndGg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGF0ZS5zbGljZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNsaWNlID0gc3RhdGUuc2xpY2VzW2ldO1xuICAgICAgY29uc3QgeTAgPSBkYW1DcmVzdFkgKyBpICogc2xpY2VIO1xuICAgICAgaWYgKHN0YXRlLmNvbnRyb2xzLnNob3dIZWF0bWFwKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSB0aGlzLnN0cmVzc0NvbG9yKHNsaWNlLnN0cmVzc1JhdGlvLCAwLjcyKTtcbiAgICAgICAgY3R4LmZpbGxSZWN0KGRhbUZhY2VYLCB5MCwgZGFtQmFzZVJpZ2h0WCAtIGRhbUZhY2VYLCBzbGljZUggKyAxKTtcbiAgICAgIH0gZWxzZSBpZiAoc2xpY2Uuc3RyZXNzUmF0aW8gPj0gMC44NSkge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjM1ICogTWF0aC5zaW4oc3RhdGUud2F2ZVBoYXNlICogNSk7XG4gICAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMC43NSwgKHNsaWNlLnN0cmVzc1JhdGlvIC0gMC44MikgKiAyLjIpICogcHVsc2U7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDUyLCA1MiwgJHthbHBoYX0pYDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KGRhbUZhY2VYLCB5MCwgZGFtQmFzZVJpZ2h0WCAtIGRhbUZhY2VYLCBzbGljZUggKyAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdHJ1Y3R1cmFsIGNyYWNrcyB3aGVuIGNyYWNrTGV2ZWwgPiAwLjAyXG4gICAgaWYgKHN0YXRlLmNyYWNrTGV2ZWwgPiAwLjAyKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFiMDcwNyc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS42ICsgc3RhdGUuY3JhY2tMZXZlbCAqIDEuNjtcbiAgICAgIGNvbnN0IGNyYWNrQ291bnQgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc3RhdGUuY3JhY2tMZXZlbCAqIDUpKTtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgY3JhY2tDb3VudDsgYysrKSB7XG4gICAgICAgIGNvbnN0IHN0YXJ0WSA9IHJpdmVyYmVkWSAtIGRhbUhlaWdodCAqICgwLjE0ICsgYyAqIDAuMTQpO1xuICAgICAgICBjb25zdCBsZW4gPSAoZGFtQmFzZVJpZ2h0WCAtIGRhbUZhY2VYKSAqICgwLjI4ICsgc3RhdGUuY3JhY2tMZXZlbCAqIDAuNTUpO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oZGFtRmFjZVgsIHN0YXJ0WSk7XG4gICAgICAgIGN0eC5saW5lVG8oZGFtRmFjZVggKyBsZW4gKiAwLjM1LCBzdGFydFkgKyA1KTtcbiAgICAgICAgY3R4LmxpbmVUbyhkYW1GYWNlWCArIGxlbiAqIDAuNjUsIHN0YXJ0WSAtIDQpO1xuICAgICAgICBjdHgubGluZVRvKGRhbUZhY2VYICsgbGVuLCBzdGFydFkgKyA2KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBDcmlzcCBhcmNoaXRlY3R1cmFsIG91dGxpbmUgb2YgZGFtXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuaXNIaWdoU3RyZXNzID8gJyNmZjZiNmInIDogJyNkYmVhZmUnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjI7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZGFtRmFjZVgsIGRhbUNyZXN0WSk7XG4gICAgY3R4LmxpbmVUbyhkYW1DcmVzdFJpZ2h0WCwgZGFtQ3Jlc3RZKTtcbiAgICBjdHgubGluZVRvKGRhbUJhc2VSaWdodFgsIHJpdmVyYmVkWSk7XG4gICAgY3R4LmxpbmVUbyhkYW1GYWNlWCwgcml2ZXJiZWRZKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gRGFtIHJvYWR3YXkgLyBjcmVzdCBwYXJhcGV0XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMzM0MTU1JztcbiAgICBjdHguZmlsbFJlY3QoZGFtRmFjZVggLSAyLCBkYW1DcmVzdFkgLSA2LCBkYW1DcmVzdFJpZ2h0WCAtIGRhbUZhY2VYICsgNCwgNik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2VSZWN0KGRhbUZhY2VYIC0gMiwgZGFtQ3Jlc3RZIC0gNiwgZGFtQ3Jlc3RSaWdodFggLSBkYW1GYWNlWCArIDQsIDYpO1xuXG4gICAgLy8gU3BpbGx3YXkgR2F0ZSBIb3VzaW5nICYgU2xpZGluZyBHYXRlIChuZWFyIHVwcGVyIHRoaXJkIG9mIGRhbSlcbiAgICBjb25zdCBnYXRlVG9wWSA9IGRhbUNyZXN0WSArIGRhbUhlaWdodCAqIDAuMTQ7XG4gICAgY29uc3QgZ2F0ZU1heEggPSBNYXRoLm1heCgxOCwgZGFtSGVpZ2h0ICogMC4xMyk7XG4gICAgY29uc3QgZ2F0ZU9wZW5QeCA9IChzdGF0ZS5jb250cm9scy5zcGlsbHdheUdhdGUgLyAxMDApICogZ2F0ZU1heEg7XG4gICAgY29uc3QgZ2F0ZVggPSBkYW1GYWNlWCArIChkYW1DcmVzdFJpZ2h0WCAtIGRhbUZhY2VYKSAqIDAuMzU7XG4gICAgY29uc3QgZ2F0ZVcgPSBNYXRoLm1heCg4LCAoZGFtQ3Jlc3RSaWdodFggLSBkYW1GYWNlWCkgKiAwLjQ1KTtcblxuICAgIC8vIFNwaWxsd2F5IGNvbmR1aXQgc2xvdFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBmMjk0Mic7XG4gICAgY3R4LmZpbGxSZWN0KGRhbUZhY2VYIC0gMSwgZ2F0ZVRvcFksIGRhbUNyZXN0UmlnaHRYIC0gZGFtRmFjZVggKyAxMiwgZ2F0ZU1heEgpO1xuXG4gICAgLy8gU2xpZGluZyBzdGVlbCBnYXRlIGxlYWYgKG1vdmVzIHVwd2FyZCBhcyBnYXRlIG9wZW5zKVxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y1OWUwYic7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmZWYzYzcnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjQ7XG4gICAgY29uc3QgZ2F0ZUxlYWZIID0gTWF0aC5tYXgoMywgZ2F0ZU1heEggLSBnYXRlT3BlblB4KTtcbiAgICBjdHguZmlsbFJlY3QoZ2F0ZVgsIGdhdGVUb3BZLCBnYXRlVywgZ2F0ZUxlYWZIKTtcbiAgICBjdHguc3Ryb2tlUmVjdChnYXRlWCwgZ2F0ZVRvcFksIGdhdGVXLCBnYXRlTGVhZkgpO1xuXG4gICAgLy8gSW50ZXJuYWwgSHlkcm9lbGVjdHJpYyBQZW5zdG9jayAmIFNwaW5uaW5nIFR1cmJpbmUgbmVhciBiYXNlXG4gICAgY29uc3QgcGVuc3RvY2tZID0gcml2ZXJiZWRZIC0gZGFtSGVpZ2h0ICogMC4yMjtcbiAgICBjb25zdCB0dXJiaW5lWCA9IGRhbUJhc2VSaWdodFggLSA0O1xuICAgIGNvbnN0IHR1cmJpbmVZID0gcml2ZXJiZWRZIC0gMTg7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdGF0ZS50dXJiaW5lRmxvd00zcyA+IDE1ID8gJyMzOGJkZjgnIDogJyMzMzQxNTUnO1xuICAgIGN0eC5saW5lV2lkdGggPSBNYXRoLm1heCg2LCBweFBlck1ldGVyICogMS40KTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZGFtRmFjZVggKyAyLCBwZW5zdG9ja1kpO1xuICAgIGN0eC5saW5lVG8oZGFtRmFjZVggKyAoZGFtQmFzZVJpZ2h0WCAtIGRhbUZhY2VYKSAqIDAuNTUsIHBlbnN0b2NrWSArIDYpO1xuICAgIGN0eC5saW5lVG8odHVyYmluZVgsIHR1cmJpbmVZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBbmltYXRlZCBmbG93IGRhc2hlcyBpbnNpZGUgcGVuc3RvY2sgd2hlbiB0dXJiaW5lIGlzIGFjdGl2ZVxuICAgIGlmIChzdGF0ZS50dXJiaW5lRmxvd00zcyA+IDEwKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2JhZTZmZCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNSwgN10pO1xuICAgICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXN0YXRlLndhdmVQaGFzZSAqIDI4O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhkYW1GYWNlWCArIDQsIHBlbnN0b2NrWSk7XG4gICAgICBjdHgubGluZVRvKGRhbUZhY2VYICsgKGRhbUJhc2VSaWdodFggLSBkYW1GYWNlWCkgKiAwLjU1LCBwZW5zdG9ja1kgKyA2KTtcbiAgICAgIGN0eC5saW5lVG8odHVyYmluZVgsIHR1cmJpbmVZKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgfVxuXG4gICAgLy8gUG93ZXJob3VzZSAmIFNwaW5uaW5nIFR1cmJpbmUgV2hlZWwgYXQgZG93bnN0cmVhbSB0b2VcbiAgICBjb25zdCBwaFcgPSAzNDtcbiAgICBjb25zdCBwaEggPSAzMDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI5M2InO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLnBvd2VyTVcgPiAyMCA/ICcjZmJiZjI0JyA6ICcjNjQ3NDhiJztcbiAgICBjdHgubGluZVdpZHRoID0gMS42O1xuICAgIGN0eC5maWxsUmVjdCh0dXJiaW5lWCAtIDQsIHJpdmVyYmVkWSAtIHBoSCwgcGhXLCBwaEgpO1xuICAgIGN0eC5zdHJva2VSZWN0KHR1cmJpbmVYIC0gNCwgcml2ZXJiZWRZIC0gcGhILCBwaFcsIHBoSCk7XG5cbiAgICAvLyBTcGlubmluZyB0dXJiaW5lIGJsYWRlc1xuICAgIGNvbnN0IGN4ID0gdHVyYmluZVggKyAxMztcbiAgICBjb25zdCBjeSA9IHJpdmVyYmVkWSAtIDE1O1xuICAgIGNvbnN0IHIgPSAxMDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC50cmFuc2xhdGUoY3gsIGN5KTtcbiAgICBjdHgucm90YXRlKHN0YXRlLnR1cmJpbmVBbmdsZSk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUucG93ZXJNVyA+IDE1ID8gJyNmZGUwNDcnIDogJyM5NGEzYjgnO1xuICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgIGZvciAobGV0IGIgPSAwOyBiIDwgNjsgYisrKSB7XG4gICAgICBjb25zdCBhID0gKGIgKiBNYXRoLlBJKSAvIDM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIDApO1xuICAgICAgY3R4LmxpbmVUbyhNYXRoLmNvcyhhKSAqIHIsIE1hdGguc2luKGEpICogcik7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5wb3dlck1XID4gMTUgPyAnI2Y1OWUwYicgOiAnIzQ3NTU2OSc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoMCwgMCwgMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gSGVhdG1hcCBwZWFrIHN0cmVzcyByZWFkb3V0IGJhZGdlIGRpcmVjdGx5IGFib3ZlIGRhbSBjcmVzdFxuICAgIGlmIChzdGF0ZS5jb250cm9scy5zaG93SGVhdG1hcCB8fCBzdGF0ZS5pc0hpZ2hTdHJlc3MpIHtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoc3RhdGUubWF4U3RyZXNzUmF0aW8gKiAxMDApO1xuICAgICAgY29uc3QgbGFiZWwgPSBgU1RSRVNTICR7cGN0fSVgO1xuICAgICAgY29uc3QgYnggPSBkYW1GYWNlWCArIChkYW1DcmVzdFJpZ2h0WCAtIGRhbUZhY2VYKSAqIDAuNTtcbiAgICAgIGNvbnN0IGJ5ID0gZGFtQ3Jlc3RZIC0gMjQ7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTAsIDIwLCAzMiwgMC44OCknO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5zdHJlc3NDb2xvcihzdGF0ZS5tYXhTdHJlc3NSYXRpbywgMSk7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCBieCAtIDQ4LCBieSAtIDExLCA5NiwgMjIsIDUpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMuc3RyZXNzQ29sb3Ioc3RhdGUubWF4U3RyZXNzUmF0aW8sIDEpO1xuICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxMXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWwsIGJ4LCBieSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BpbGx3YXlDYXNjYWRlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGRhbUZhY2VYOiBudW1iZXIsXG4gICAgZGFtQ3Jlc3RSaWdodFg6IG51bWJlcixcbiAgICBkYW1CYXNlUmlnaHRYOiBudW1iZXIsXG4gICAgZGFtQ3Jlc3RZOiBudW1iZXIsXG4gICAgcml2ZXJiZWRZOiBudW1iZXIsXG4gICAgd2F0ZXJTdXJmYWNlWTogbnVtYmVyLFxuICAgIHB4UGVyTWV0ZXI6IG51bWJlcixcbiAgICBzdGF0ZTogU2ltU3RhdGUsXG4gICAgZHQ6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZGFtSGVpZ2h0ID0gcml2ZXJiZWRZIC0gZGFtQ3Jlc3RZO1xuICAgIGNvbnN0IGdhdGVUb3BZID0gZGFtQ3Jlc3RZICsgZGFtSGVpZ2h0ICogMC4xNDtcbiAgICBjb25zdCBnYXRlTWF4SCA9IE1hdGgubWF4KDE4LCBkYW1IZWlnaHQgKiAwLjEzKTtcbiAgICBjb25zdCBnYXRlRXhpdFggPSBkYW1DcmVzdFJpZ2h0WCArIDI7XG4gICAgY29uc3QgZ2F0ZUV4aXRZID0gZ2F0ZVRvcFkgKyBnYXRlTWF4SCAqIDAuNzI7XG5cbiAgICBjb25zdCBkb3duc3RyZWFtV2F0ZXJZID0gcml2ZXJiZWRZIC0gc3RhdGUuZG93bnN0cmVhbUxldmVsICogcHhQZXJNZXRlciAqIDEuNDtcbiAgICBjb25zdCBmbG93Tm9ybSA9IE1hdGgubWluKDEsIHN0YXRlLnNwaWxsd2F5Rmxvd00zcyAvIDEwMDApO1xuXG4gICAgaWYgKGZsb3dOb3JtID4gMC4wMTUpIHtcbiAgICAgIGNvbnN0IGpldFdpZHRoID0gNCArIGZsb3dOb3JtICogMTY7XG4gICAgICBjb25zdCBsYW5kaW5nWCA9IGRhbUJhc2VSaWdodFggKyAzOCArIGZsb3dOb3JtICogNjU7XG5cbiAgICAgIC8vIFBhcmFib2xpYyBydXNoaW5nIHdhdGVyIGNhc2NhZGVcbiAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoZ2F0ZUV4aXRYLCBnYXRlRXhpdFksIGxhbmRpbmdYLCBkb3duc3RyZWFtV2F0ZXJZKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDEyNSwgMjI2LCAyNTUsIDAuOTIpJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjYsICdyZ2JhKDU2LCAxODksIDI0OCwgMC44MiknKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDIyNCwgMjQ3LCAyNTUsIDAuOTUpJyk7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHgubGluZVdpZHRoID0gamV0V2lkdGg7XG4gICAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGdhdGVFeGl0WCwgZ2F0ZUV4aXRZKTtcbiAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKFxuICAgICAgICBkYW1CYXNlUmlnaHRYICsgMTggKyBmbG93Tm9ybSAqIDI4LFxuICAgICAgICBnYXRlRXhpdFkgKyAoZG93bnN0cmVhbVdhdGVyWSAtIGdhdGVFeGl0WSkgKiAwLjI1LFxuICAgICAgICBsYW5kaW5nWCxcbiAgICAgICAgZG93bnN0cmVhbVdhdGVyWSArIDMsXG4gICAgICApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBXaGl0ZSBmb2FtIHN0cmVhayBpbnNpZGUgY2FzY2FkZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjU1LCAyNTUsIDI1NSwgMC42NSknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IE1hdGgubWF4KDEuNSwgamV0V2lkdGggKiAwLjI4KTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbOCwgMTBdKTtcbiAgICAgIGN0eC5saW5lRGFzaE9mZnNldCA9IC1zdGF0ZS53YXZlUGhhc2UgKiA1NTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZ2F0ZUV4aXRYLCBnYXRlRXhpdFkpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oXG4gICAgICAgIGRhbUJhc2VSaWdodFggKyAxOCArIGZsb3dOb3JtICogMjgsXG4gICAgICAgIGdhdGVFeGl0WSArIChkb3duc3RyZWFtV2F0ZXJZIC0gZ2F0ZUV4aXRZKSAqIDAuMjUsXG4gICAgICAgIGxhbmRpbmdYLFxuICAgICAgICBkb3duc3RyZWFtV2F0ZXJZICsgMyxcbiAgICAgICk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuXG4gICAgICAvLyBTcGF3biBtaXN0L3NwcmF5IHBhcnRpY2xlcyBhdCBwbHVuZ2UgcG9vbCBpbXBhY3RcbiAgICAgIGNvbnN0IHNwYXduQ291bnQgPSBNYXRoLmNlaWwoZmxvd05vcm0gKiAzKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3Bhd25Db3VudCAmJiB0aGlzLnNwcmF5Lmxlbmd0aCA8IDcwOyBpKyspIHtcbiAgICAgICAgdGhpcy5zcHJheS5wdXNoKHtcbiAgICAgICAgICB4OiBsYW5kaW5nWCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4LFxuICAgICAgICAgIHk6IGRvd25zdHJlYW1XYXRlclksXG4gICAgICAgICAgdng6IDE1ICsgTWF0aC5yYW5kb20oKSAqIDU1ICogZmxvd05vcm0sXG4gICAgICAgICAgdnk6IC0oMjUgKyBNYXRoLnJhbmRvbSgpICogNTUgKiBmbG93Tm9ybSksXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE92ZXJ0b3BwaW5nIHdhdGVyZmFsbCBpZiByZXNlcnZvaXIgZXhjZWVkcyBjcmVzdCFcbiAgICBpZiAoc3RhdGUuaXNPdmVydG9wcGluZykge1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTg2LCAyMzAsIDI1MywgMC45MiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDc7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGRhbUZhY2VYLCB3YXRlclN1cmZhY2VZKTtcbiAgICAgIGN0eC5saW5lVG8oZGFtQ3Jlc3RSaWdodFggKyA0LCBkYW1DcmVzdFkpO1xuICAgICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8oZGFtQmFzZVJpZ2h0WCArIDIwLCBkYW1DcmVzdFkgKyA0MCwgZGFtQmFzZVJpZ2h0WCArIDQyLCBkb3duc3RyZWFtV2F0ZXJZKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgJiByZW5kZXIgc3ByYXkgcGFydGljbGVzXG4gICAgY29uc3Qgc3RlcER0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIGR0KSk7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3ByYXkubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnNwcmF5W2ldO1xuICAgICAgcC5saWZlICs9IHN0ZXBEdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuc3ByYXkuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogc3RlcER0O1xuICAgICAgcC55ICs9IHAudnkgKiBzdGVwRHQ7XG4gICAgICBwLnZ5ICs9IDEyMCAqIHN0ZXBEdDtcblxuICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIHAubGlmZSAvIHAubWF4TGlmZSkgKiAwLjcyO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIyNCwgMjQ3LCAyNTUsICR7YWxwaGF9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RG93bnN0cmVhbUJhc2luKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGRhbUJhc2VSaWdodFg6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgcml2ZXJiZWRZOiBudW1iZXIsXG4gICAgcHhQZXJNZXRlcjogbnVtYmVyLFxuICAgIHN0YXRlOiBTaW1TdGF0ZSxcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc2NhbGVZID0gcHhQZXJNZXRlciAqIDEuNDsgLy8gRXhhZ2dlcmF0ZSBkb3duc3RyZWFtIHJpdmVyIHNjYWxlIHNsaWdodGx5IGZvciBjcmlzcCB2aXNpYmlsaXR5XG4gICAgY29uc3Qgcml2ZXJUb3BZID0gcml2ZXJiZWRZIC0gc3RhdGUuZG93bnN0cmVhbUxldmVsICogc2NhbGVZO1xuICAgIGNvbnN0IGZsb29kU3RhZ2VZID0gcml2ZXJiZWRZIC0gc3RhdGUuc2NlbmFyaW8uZmxvb2RTdGFnZSAqIHNjYWxlWTtcbiAgICBjb25zdCBsZXZlZVggPSBNYXRoLm1pbih3IC0gMTE1LCBNYXRoLm1heChkYW1CYXNlUmlnaHRYICsgOTUsIHcgKiAwLjc0KSk7XG5cbiAgICAvLyBEb3duc3RyZWFtIHdhdGVyIGNoYW5uZWxcbiAgICBjb25zdCByaXZlckdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgcml2ZXJUb3BZLCAwLCByaXZlcmJlZFkpO1xuICAgIHJpdmVyR3JhZC5hZGRDb2xvclN0b3AoMCwgc3RhdGUuaXNGbG9vZGluZyA/ICdyZ2JhKDI0OCwgMTEzLCAxMTMsIDAuODUpJyA6ICdyZ2JhKDU2LCAxODksIDI0OCwgMC44MiknKTtcbiAgICByaXZlckdyYWQuYWRkQ29sb3JTdG9wKDEsIHN0YXRlLmlzRmxvb2RpbmcgPyAncmdiYSgxNTMsIDI3LCAyNywgMC45MiknIDogJ3JnYmEoMTIsIDc0LCAxMTAsIDAuOTQpJyk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gcml2ZXJHcmFkO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGRhbUJhc2VSaWdodFggLSA0LCByaXZlcmJlZFkpO1xuICAgIGN0eC5saW5lVG8oZGFtQmFzZVJpZ2h0WCAtIDQsIHJpdmVyVG9wWSk7XG4gICAgY29uc3Qgc3BhbiA9IHcgLSAoZGFtQmFzZVJpZ2h0WCAtIDQpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IDIwOyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSBkYW1CYXNlUmlnaHRYIC0gNCArIChpIC8gMjApICogc3BhbjtcbiAgICAgIGNvbnN0IHkgPSByaXZlclRvcFkgKyBNYXRoLnNpbih4ICogMC4wNTUgLSBzdGF0ZS53YXZlUGhhc2UgKiAzLjIpICogMi4yO1xuICAgICAgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgY3R4LmxpbmVUbyh3LCByaXZlcmJlZFkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gRmxvb2QgU3RhZ2UgZGFzaGVkIHdhcm5pbmcgbGluZSBhY3Jvc3MgZG93bnN0cmVhbSBiYXNpblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gc3RhdGUuaXNGbG9vZGluZyA/ICcjZmY0ZDRkJyA6ICdyZ2JhKDI1MSwgMTQ2LCA2MCwgMC44KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHN0YXRlLmlzRmxvb2RpbmcgPyAyIDogMS40O1xuICAgIGN0eC5zZXRMaW5lRGFzaChbNiwgNV0pO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGRhbUJhc2VSaWdodFggKyAyNCwgZmxvb2RTdGFnZVkpO1xuICAgIGN0eC5saW5lVG8odyAtIDgsIGZsb29kU3RhZ2VZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5pc0Zsb29kaW5nID8gJyNmZjZiNmInIDogJyNmZGJhNzQnO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgMTBweCBcIlNwYWNlTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdib3R0b20nO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIGBGTE9PRCBTVEFHRSAke3N0YXRlLnNjZW5hcmlvLmZsb29kU3RhZ2UudG9GaXhlZCgwKX1tYCxcbiAgICAgIGRhbUJhc2VSaWdodFggKyAzNCxcbiAgICAgIGZsb29kU3RhZ2VZIC0gNCxcbiAgICApO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBUb3duIExldmVlIEVtYmFua21lbnQgJiBSaXZlcnNpZGUgVmFsbGV5IFRvd25cbiAgICBjb25zdCB0b3duR3JvdW5kWSA9IGZsb29kU3RhZ2VZICsgMjtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMyOTNiNGQnO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNjQ3NDhiJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGxldmVlWCAtIDE4LCByaXZlcmJlZFkpO1xuICAgIGN0eC5saW5lVG8obGV2ZWVYLCB0b3duR3JvdW5kWSk7XG4gICAgY3R4LmxpbmVUbyh3LCB0b3duR3JvdW5kWSk7XG4gICAgY3R4LmxpbmVUbyh3LCByaXZlcmJlZFkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFZlY3RvciBSaXZlcnNpZGUgVG93biBIb3VzZXMgKHdpbmRvd3MgZ2xvdyBnb2xkIGJhc2VkIG9uIGh5ZHJvZWxlY3RyaWMgTVchKVxuICAgIGNvbnN0IHBvd2VyR2xvdyA9IE1hdGgubWluKDEsIHN0YXRlLnBvd2VyTVcgLyA5NSk7XG4gICAgY29uc3QgaG91c2VDb25maWdzID0gW1xuICAgICAgeyBkeDogMTIsIHc6IDIyLCBoOiAyMCwgcm9vZjogMTAgfSxcbiAgICAgIHsgZHg6IDQwLCB3OiAyNiwgaDogMjgsIHJvb2Y6IDEyIH0sXG4gICAgICB7IGR4OiA3MiwgdzogMjAsIGg6IDE4LCByb29mOiA5IH0sXG4gICAgXTtcblxuICAgIGZvciAoY29uc3QgaG91c2Ugb2YgaG91c2VDb25maWdzKSB7XG4gICAgICBjb25zdCBoeCA9IGxldmVlWCArIGhvdXNlLmR4O1xuICAgICAgaWYgKGh4ICsgaG91c2UudyA+IHcgLSA2KSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGh5ID0gdG93bkdyb3VuZFkgLSBob3VzZS5oO1xuXG4gICAgICAvLyBCdWlsZGluZyBib2R5XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUuaXNGbG9vZGluZyA/ICcjNDUxYTFhJyA6ICcjMWUyOTNiJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmlzRmxvb2RpbmcgPyAnI2Y4NzE3MScgOiAnIzk0YTNiOCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS4zO1xuICAgICAgY3R4LmZpbGxSZWN0KGh4LCBoeSwgaG91c2UudywgaG91c2UuaCk7XG4gICAgICBjdHguc3Ryb2tlUmVjdChoeCwgaHksIGhvdXNlLncsIGhvdXNlLmgpO1xuXG4gICAgICAvLyBQaXRjaGVkIHJvb2ZcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzdGF0ZS5pc0Zsb29kaW5nID8gJyM3ZjFkMWQnIDogJyMzMzQxNTUnO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhoeCAtIDMsIGh5KTtcbiAgICAgIGN0eC5saW5lVG8oaHggKyBob3VzZS53ICogMC41LCBoeSAtIGhvdXNlLnJvb2YpO1xuICAgICAgY3R4LmxpbmVUbyhoeCArIGhvdXNlLncgKyAzLCBoeSk7XG4gICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBJbGx1bWluYXRlZCB3aW5kb3dzXG4gICAgICBjb25zdCB3aW5Db2xvciA9IHN0YXRlLmlzRmxvb2RpbmdcbiAgICAgICAgPyAnI2VmNDQ0NCdcbiAgICAgICAgOiBwb3dlckdsb3cgPiAwLjFcbiAgICAgICAgICA/IGByZ2JhKDI1MywgMjI0LCA3MSwgJHswLjM1ICsgcG93ZXJHbG93ICogMC42NX0pYFxuICAgICAgICAgIDogJyMzMzQxNTUnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHdpbkNvbG9yO1xuICAgICAgY3R4LmZpbGxSZWN0KGh4ICsgNSwgaHkgKyA1LCA1LCA2KTtcbiAgICAgIGlmIChob3VzZS53ID49IDIyKSB7XG4gICAgICAgIGN0eC5maWxsUmVjdChoeCArIGhvdXNlLncgLSAxMCwgaHkgKyA1LCA1LCA2KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBUb3duIGxhYmVsXG4gICAgY3R4LmZpbGxTdHlsZSA9IHN0YXRlLmlzRmxvb2RpbmcgPyAnI2ZjYTVhNScgOiAnI2NiZDVlMSc7XG4gICAgY3R4LmZvbnQgPSAnYm9sZCAxMHB4IFwiQ2hha3JhUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgc3RhdGUuaXNGbG9vZGluZyA/ICdGTE9PRElORyEnIDogJ1ZBTExFWSBUT1dOJyxcbiAgICAgIGxldmVlWCArIDEwLFxuICAgICAgdG93bkdyb3VuZFkgKyA1LFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQcmVzc3VyZUFycm93cyhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBkYW1GYWNlWDogbnVtYmVyLFxuICAgIHdhdGVyU3VyZmFjZVk6IG51bWJlcixcbiAgICByaXZlcmJlZFk6IG51bWJlcixcbiAgICBweFBlck1ldGVyOiBudW1iZXIsXG4gICAgc3RhdGU6IFNpbVN0YXRlLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCB3YXRlclB4ID0gcml2ZXJiZWRZIC0gd2F0ZXJTdXJmYWNlWTtcbiAgICBpZiAod2F0ZXJQeCA8IDI0KSByZXR1cm47XG5cbiAgICBjb25zdCBhcnJvd0NvdW50ID0gNjtcbiAgICBjb25zdCBtYXhBcnJvd0xlbiA9IE1hdGgubWluKDExMCwgZGFtRmFjZVggKiAwLjM0KTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYXJyb3dDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBmcmFjID0gKGkgKyAwLjY1KSAvIGFycm93Q291bnQ7IC8vIDAgbmVhciBzdXJmYWNlIC0+IDEgbmVhciBiYXNlXG4gICAgICBjb25zdCB5ID0gd2F0ZXJTdXJmYWNlWSArIGZyYWMgKiB3YXRlclB4O1xuICAgICAgY29uc3QgZGVwdGhNID0gKHkgLSB3YXRlclN1cmZhY2VZKSAvIHB4UGVyTWV0ZXI7XG4gICAgICBjb25zdCBwcmVzc3VyZUtwYSA9ICgxMDAwICogOS44MSAqIGRlcHRoTSkgLyAxMDAwO1xuXG4gICAgICAvLyBMZW5ndGggc2NhbGVzIGxpbmVhcmx5IHdpdGggZGVwdGggKFAgPSByaG8gKiBnICogaClcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMDYgKiBNYXRoLnNpbihzdGF0ZS53YXZlUGhhc2UgKiAzLjUgLSBpICogMC41KTtcbiAgICAgIGNvbnN0IGxlbiA9IE1hdGgubWF4KDE0LCAoZGVwdGhNIC8gREFNX0hFSUdIVF9NKSAqIG1heEFycm93TGVuICogcHVsc2UpO1xuICAgICAgY29uc3QgdGlwWCA9IGRhbUZhY2VYIC0gNjtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IHRpcFggLSBsZW47XG5cbiAgICAgIC8vIENvbG9yIHNoaWZ0cyBjeWFuIC0+IGFtYmVyIC0+IHJlZCBhcyBwcmVzc3VyZSBjbGltYnMgd2l0aCBkZXB0aFxuICAgICAgY29uc3Qgbm9ybSA9IE1hdGgubWluKDEsIGRlcHRoTSAvIERBTV9IRUlHSFRfTSk7XG4gICAgICBjb25zdCBjb2xvciA9XG4gICAgICAgIG5vcm0gPCAwLjQ1XG4gICAgICAgICAgPyAnIzM4YmRmOCdcbiAgICAgICAgICA6IG5vcm0gPCAwLjc4XG4gICAgICAgICAgICA/ICcjZmJiZjI0J1xuICAgICAgICAgICAgOiAnI2ZiNzE4NSc7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDIuMiArIG5vcm0gKiAxLjQ7XG5cbiAgICAgIC8vIFNoYWZ0XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHN0YXJ0WCwgeSk7XG4gICAgICBjdHgubGluZVRvKHRpcFggLSA3LCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgLy8gQXJyb3doZWFkXG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHRpcFgsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh0aXBYIC0gOSwgeSAtIDQuNSk7XG4gICAgICBjdHgubGluZVRvKHRpcFggLSA5LCB5ICsgNC41KTtcbiAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIExhYmVsIHRvcCAmIGJvdHRvbSBwcmVzc3VyZSB2YWx1ZXMgZm9yIGluc3RhbnQgZWR1Y2F0aW9uYWwgY2xhcml0eVxuICAgICAgaWYgKGkgPT09IGFycm93Q291bnQgLSAxIHx8IGkgPT09IDEpIHtcbiAgICAgICAgY3R4LmZvbnQgPSAnYm9sZCAxMHB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNDEsIDI0NSwgMjQ5LCAwLjkyKSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChgJHtNYXRoLnJvdW5kKHByZXNzdXJlS3BhKX0ga1BhYCwgc3RhcnRYIC0gNiwgeSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTGluZWFyIFAgPSBcdTAzQzFnaCB0cmlhbmdsZSBndWlkZSBsaW5lIGNvbm5lY3RpbmcgYXJyb3cgdGFpbHNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MSwgMTkxLCAzNiwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgY3R4LnNldExpbmVEYXNoKFs0LCA0XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZGFtRmFjZVggLSA2LCB3YXRlclN1cmZhY2VZKTtcbiAgICBjdHgubGluZVRvKGRhbUZhY2VYIC0gNiAtIChzdGF0ZS53YXRlckRlcHRoIC8gREFNX0hFSUdIVF9NKSAqIG1heEFycm93TGVuLCByaXZlcmJlZFkpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGb3VuZGF0aW9uQmVkcm9jayhcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHJpdmVyYmVkWTogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCByb2NrR3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgwLCByaXZlcmJlZFksIDAsIGgpO1xuICAgIHJvY2tHcmFkLmFkZENvbG9yU3RvcCgwLCAnIzFlMmMzYScpO1xuICAgIHJvY2tHcmFkLmFkZENvbG9yU3RvcCgxLCAnIzBjMTQxZCcpO1xuICAgIGN0eC5maWxsU3R5bGUgPSByb2NrR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgcml2ZXJiZWRZLCB3LCBoIC0gcml2ZXJiZWRZKTtcblxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNjQ3NDhiJztcbiAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCByaXZlcmJlZFkpO1xuICAgIGN0eC5saW5lVG8odywgcml2ZXJiZWRZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gIH1cblxuICAvKipcbiAgICogRHJhd3MgYSBjcmlzcCBibHVlcHJpbnQgdG9wLWRvd24gQXJjaCBQbGFuIFZpZXcgaW5zZXQgc2hvd2luZyBob3dcbiAgICogY3VydmluZyB0aGUgZGFtIGludG8gdGhlIHdhdGVyIGNoYW5uZWxzIHRocnVzdCBzaWRld2F5cyBpbnRvIGNhbnlvbiByb2NrLlxuICAgKi9cbiAgcHJpdmF0ZSBkcmF3QXJjaFBsYW5JbnNldChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgc3RhdGU6IFNpbVN0YXRlLFxuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg5LCAyMCwgMzQsIDAuODQpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNDUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCwgeSwgdywgaCwgOCk7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBIZWFkZXJcbiAgICBjdHguZmlsbFN0eWxlID0gJyM3ZGQzZmMnO1xuICAgIGN0eC5mb250ID0gJ2JvbGQgMTBweCBcIkNoYWtyYVBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgIGN0eC5maWxsVGV4dCgnQVJDSCBQTEFOIChUT1AgVklFVyknLCB4ICsgOCwgeSArIDYpO1xuXG4gICAgY29uc3QgbWlkWSA9IHkgKyBoICogMC41NjtcbiAgICBjb25zdCB3YWxsVG9wID0geSArIDI2O1xuICAgIGNvbnN0IHdhbGxCb3QgPSB5ICsgaCAtIDE0O1xuICAgIGNvbnN0IGRhbVggPSB4ICsgdyAqIDAuNTQ7XG4gICAgY29uc3QgYm93ID0gKHN0YXRlLmNvbnRyb2xzLmFyY2hDdXJ2YXR1cmUgLyAxMDApICogMjY7XG5cbiAgICAvLyBDYW55b24gcm9jayBhYnV0bWVudHMgKHRvcCAmIGJvdHRvbSBiYW5rcylcbiAgICBjdHguZmlsbFN0eWxlID0gJyMzMzQxNTUnO1xuICAgIGN0eC5maWxsUmVjdCh4ICsgOCwgd2FsbFRvcCAtIDQsIHcgLSAxNiwgMTApO1xuICAgIGN0eC5maWxsUmVjdCh4ICsgOCwgd2FsbEJvdCAtIDQsIHcgLSAxNiwgMTApO1xuXG4gICAgLy8gUmVzZXJ2b2lyIHdhdGVyIG9uIGxlZnQgb2YgYXJjaFxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjgpJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyh4ICsgOCwgd2FsbFRvcCArIDYpO1xuICAgIGN0eC5saW5lVG8oZGFtWCwgd2FsbFRvcCArIDYpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGRhbVggLSBib3csIG1pZFksIGRhbVgsIHdhbGxCb3QgLSA0KTtcbiAgICBjdHgubGluZVRvKHggKyA4LCB3YWxsQm90IC0gNCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBDdXJ2ZWQgQXJjaCBEYW0gd2FsbFxuICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmNvbnRyb2xzLnNob3dIZWF0bWFwXG4gICAgICA/IHRoaXMuc3RyZXNzQ29sb3Ioc3RhdGUubWF4U3RyZXNzUmF0aW8sIDEpXG4gICAgICA6ICcjZTJlOGYwJztcbiAgICBjdHgubGluZVdpZHRoID0gNSArIChzdGF0ZS5jb250cm9scy5iYXNlVGhpY2tuZXNzIC8gMzIpICogNDtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZGFtWCwgd2FsbFRvcCArIDYpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKGRhbVggLSBib3csIG1pZFksIGRhbVgsIHdhbGxCb3QgLSA0KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBBbmltYXRlZCB0aHJ1c3QgdHJhbnNmZXIgYXJyb3dzIHB1c2hpbmcgaW50byB0b3AgJiBib3R0b20gY2FueW9uIHdhbGxzXG4gICAgaWYgKHN0YXRlLmNvbnRyb2xzLmFyY2hDdXJ2YXR1cmUgPj0gMTUpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC42NSArIDAuMzUgKiBNYXRoLnNpbihzdGF0ZS53YXZlUGhhc2UgKiAzKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDUyLCAyMTEsIDE1MywgJHtwdWxzZX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgLy8gVG9wIGFidXRtZW50IHRocnVzdCBhcnJvd1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhkYW1YIC0gYm93ICogMC4zNSwgd2FsbFRvcCArIDE2KTtcbiAgICAgIGN0eC5saW5lVG8oZGFtWCArIDgsIHdhbGxUb3AgKyAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIC8vIEJvdHRvbSBhYnV0bWVudCB0aHJ1c3QgYXJyb3dcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZGFtWCAtIGJvdyAqIDAuMzUsIHdhbGxCb3QgLSAxNCk7XG4gICAgICBjdHgubGluZVRvKGRhbVggKyA4LCB3YWxsQm90KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBCb3R0b20gY2FwdGlvblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2NiZDVlMSc7XG4gICAgY3R4LmZvbnQgPSAnYm9sZCA5cHggXCJTcGFjZU1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgY29uc3QgbW9kZUxhYmVsID1cbiAgICAgIHN0YXRlLmNvbnRyb2xzLmFyY2hDdXJ2YXR1cmUgPCAyMFxuICAgICAgICA/ICdHUkFWSVRZIFdBTEwnXG4gICAgICAgIDogc3RhdGUuY29udHJvbHMuYXJjaEN1cnZhdHVyZSA8IDY1XG4gICAgICAgICAgPyAnQVJDSC1HUkFWSVRZJ1xuICAgICAgICAgIDogJ0NBTllPTiBBUkNIJztcbiAgICBjdHguZmlsbFRleHQobW9kZUxhYmVsLCB4ICsgdyAtIDgsIHkgKyBoIC0gNCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RyZXNzQ29sb3IocmF0aW86IG51bWJlciwgYWxwaGE6IG51bWJlcik6IHN0cmluZyB7XG4gICAgaWYgKHJhdGlvIDwgMC42NSkge1xuICAgICAgcmV0dXJuIGByZ2JhKDM0LCAxOTcsIDk0LCAke2FscGhhfSlgOyAvLyBTYWZlIGVtZXJhbGRcbiAgICB9XG4gICAgaWYgKHJhdGlvIDwgMC45KSB7XG4gICAgICByZXR1cm4gYHJnYmEoMjUwLCAyMDQsIDIxLCAke2FscGhhfSlgOyAvLyBDYXV0aW9uIHllbGxvd1xuICAgIH1cbiAgICByZXR1cm4gYHJnYmEoMjM5LCA2OCwgNjgsICR7YWxwaGF9KWA7IC8vIENyaXRpY2FsIHJlZFxuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGN0eC5saW5lVG8oeCArIHcgLSByLCB5KTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyh4ICsgdywgeSwgeCArIHcsIHkgKyByKTtcbiAgICBjdHgubGluZVRvKHggKyB3LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHggKyB3LCB5ICsgaCwgeCArIHcgLSByLCB5ICsgaCk7XG4gICAgY3R4LmxpbmVUbyh4ICsgciwgeSArIGgpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHkgKyBoLCB4LCB5ICsgaCAtIHIpO1xuICAgIGN0eC5saW5lVG8oeCwgeSArIHIpO1xuICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKHgsIHksIHggKyByLCB5KTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZW5kZXJzIHRoZSBsaXZlIFN0b3JtIEh5ZHJvZ3JhcGggZm9yZWNhc3QgY2hhcnQgb250byB0aGUgZGVkaWNhdGVkIEhVRCBjYW52YXMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBkcmF3SHlkcm9ncmFwaChjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBzdGF0ZTogU2ltU3RhdGUpOiB2b2lkIHtcbiAgY29uc3QgcmVjdCA9IGNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgY29uc3QgdyA9IE1hdGgubWF4KDE4MCwgTWF0aC5mbG9vcihyZWN0LndpZHRoIHx8IDI0MCkpO1xuICBjb25zdCBoID0gTWF0aC5tYXgoNjYsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQgfHwgODQpKTtcbiAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgaWYgKGNhbnZhcy53aWR0aCAhPT0gTWF0aC5mbG9vcih3ICogZHByKSB8fCBjYW52YXMuaGVpZ2h0ICE9PSBNYXRoLmZsb29yKGggKiBkcHIpKSB7XG4gICAgY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih3ICogZHByKTtcbiAgICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcihoICogZHByKTtcbiAgfVxuXG4gIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICBpZiAoIWN0eCkgcmV0dXJuO1xuICBjdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICBjb25zdCBwYWRMID0gNjtcbiAgY29uc3QgcGFkUiA9IDY7XG4gIGNvbnN0IHBhZFQgPSAxMjtcbiAgY29uc3QgcGFkQiA9IDE0O1xuICBjb25zdCBwbG90VyA9IHcgLSBwYWRMIC0gcGFkUjtcbiAgY29uc3QgcGxvdEggPSBoIC0gcGFkVCAtIHBhZEI7XG4gIGNvbnN0IGR1ciA9IHN0YXRlLnNjZW5hcmlvLmR1cmF0aW9uU2Vjb25kcztcblxuICAvLyBEZXRlcm1pbmUgdmVydGljYWwgc2NhbGUgZnJvbSBzY2VuYXJpbyBtYXggaW5mbG93XG4gIGxldCBtYXhJbmZsb3cgPSA2NTA7XG4gIGNvbnN0IHNhbXBsZXMgPSA2NDtcbiAgY29uc3QgaW5mbG93VmFsczogbnVtYmVyW10gPSBbXTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2FtcGxlczsgaSsrKSB7XG4gICAgY29uc3QgdCA9IChpIC8gc2FtcGxlcykgKiBkdXI7XG4gICAgY29uc3QgdiA9IGV2YWx1YXRlSHlkcm9ncmFwaEluZmxvdyhzdGF0ZS5zY2VuYXJpbywgdCk7XG4gICAgaW5mbG93VmFscy5wdXNoKHYpO1xuICAgIGlmICh2ID4gbWF4SW5mbG93KSBtYXhJbmZsb3cgPSB2O1xuICB9XG4gIGNvbnN0IHlNYXggPSBtYXhJbmZsb3cgKiAxLjEyO1xuXG4gIC8vIFNhZmUgY2hhbm5lbCBvdXRmbG93IGNhcGFjaXR5IGxpbmUgKH45ODAgbVx1MDBCMy9zKVxuICBjb25zdCBzYWZlT3V0Zmxvd1kgPSBwYWRUICsgcGxvdEggKiAoMSAtIE1hdGgubWluKDEsIDk4MCAvIHlNYXgpKTtcbiAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUxLCAxNDYsIDYwLCAwLjQ1KSc7XG4gIGN0eC5saW5lV2lkdGggPSAxO1xuICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKHBhZEwsIHNhZmVPdXRmbG93WSk7XG4gIGN0eC5saW5lVG8odyAtIHBhZFIsIHNhZmVPdXRmbG93WSk7XG4gIGN0eC5zdHJva2UoKTtcbiAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAvLyBGaWxsZWQgZm9yZWNhc3QgaW5mbG93IGN1cnZlXG4gIGN0eC5maWxsU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuMjIpJztcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBjdHgubW92ZVRvKHBhZEwsIHBhZFQgKyBwbG90SCk7XG4gIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgIGNvbnN0IHggPSBwYWRMICsgKGkgLyBzYW1wbGVzKSAqIHBsb3RXO1xuICAgIGNvbnN0IHkgPSBwYWRUICsgcGxvdEggKiAoMSAtIGluZmxvd1ZhbHNbaV0gLyB5TWF4KTtcbiAgICBjdHgubGluZVRvKHgsIHkpO1xuICB9XG4gIGN0eC5saW5lVG8odyAtIHBhZFIsIHBhZFQgKyBwbG90SCk7XG4gIGN0eC5jbG9zZVBhdGgoKTtcbiAgY3R4LmZpbGwoKTtcblxuICAvLyBGb3JlY2FzdCBpbmZsb3cgc3Ryb2tlXG4gIGN0eC5zdHJva2VTdHlsZSA9ICcjMzhiZGY4JztcbiAgY3R4LmxpbmVXaWR0aCA9IDEuODtcbiAgY3R4LmJlZ2luUGF0aCgpO1xuICBmb3IgKGxldCBpID0gMDsgaSA8PSBzYW1wbGVzOyBpKyspIHtcbiAgICBjb25zdCB4ID0gcGFkTCArIChpIC8gc2FtcGxlcykgKiBwbG90VztcbiAgICBjb25zdCB5ID0gcGFkVCArIHBsb3RIICogKDEgLSBpbmZsb3dWYWxzW2ldIC8geU1heCk7XG4gICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICB9XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBBY3R1YWwgb3V0ZmxvdyB0cmFjZSAoYW1iZXIpXG4gIGlmIChzdGF0ZS5vdXRmbG93SGlzdG9yeS5sZW5ndGggPiAxKSB7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmYmJmMjQnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjg7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RhdGUub3V0Zmxvd0hpc3RvcnkubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHB0ID0gc3RhdGUub3V0Zmxvd0hpc3RvcnlbaV07XG4gICAgICBjb25zdCB4ID0gcGFkTCArIE1hdGgubWluKDEsIHB0LnQgLyBkdXIpICogcGxvdFc7XG4gICAgICBjb25zdCB5ID0gcGFkVCArIHBsb3RIICogKDEgLSBNYXRoLm1pbigxLCBwdC5vdXRmbG93IC8geU1heCkpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcbiAgfVxuXG4gIC8vIEN1cnJlbnQgdGltZSBjdXJzb3IgbmVlZGxlXG4gIGNvbnN0IG5vd1ggPSBwYWRMICsgTWF0aC5taW4oMSwgc3RhdGUuZWxhcHNlZCAvIGR1cikgKiBwbG90VztcbiAgY3R4LnN0cm9rZVN0eWxlID0gJyNmOGZhZmMnO1xuICBjdHgubGluZVdpZHRoID0gMS41O1xuICBjdHguYmVnaW5QYXRoKCk7XG4gIGN0eC5tb3ZlVG8obm93WCwgcGFkVCAtIDQpO1xuICBjdHgubGluZVRvKG5vd1gsIHBhZFQgKyBwbG90SCk7XG4gIGN0eC5zdHJva2UoKTtcblxuICAvLyBMZWdlbmQgbGFiZWxzXG4gIGN0eC5mb250ID0gJ2JvbGQgOXB4IFwiU3BhY2VNb25vXCIsIG1vbm9zcGFjZSc7XG4gIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgY3R4LmZpbGxTdHlsZSA9ICcjN2RkM2ZjJztcbiAgY3R4LmZpbGxUZXh0KGBJTiAke01hdGgucm91bmQoc3RhdGUuaW5mbG93TTNzKX1gLCBwYWRMICsgMiwgMSk7XG4gIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICBjdHguZmlsbFN0eWxlID0gJyNmY2QzNGQnO1xuICBjdHguZmlsbFRleHQoYE9VVCAke01hdGgucm91bmQoc3RhdGUudG90YWxPdXRmbG93TTNzKX0gbVx1MDBCMy9zYCwgdyAtIHBhZFIgLSAyLCAxKTtcblxuICAvLyBSZW1haW5pbmcgdGltZSBsYWJlbFxuICBjb25zdCByZW0gPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoZHVyIC0gc3RhdGUuZWxhcHNlZCkpO1xuICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgY3R4LnRleHRCYXNlbGluZSA9ICdib3R0b20nO1xuICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICBjdHguZmlsbFRleHQoYCR7cmVtfXMgbGVmdGAsIHcgLSBwYWRSIC0gMiwgaCAtIDEpO1xufVxuIiwgImltcG9ydCB7IEdMT1NTQVJZLCBTQ0VOQVJJT1MgfSBmcm9tICcuL3NjZW5hcmlvcyc7XG5pbXBvcnQgeyBjb21wdXRlU3RydWN0dXJhbEVmZmljaWVuY3kgfSBmcm9tICcuL3NpbXVsYXRpb24nO1xuaW1wb3J0IHsgRGFtQ29udHJvbHMsIFNhdmVEYXRhLCBTaW1TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQ2FsbGJhY2tzIHtcbiAgb25TdGFydFNjZW5hcmlvKGluZGV4OiBudW1iZXIpOiB2b2lkO1xuICBvbkNvbnRyb2xDaGFuZ2U8SyBleHRlbmRzIGtleW9mIERhbUNvbnRyb2xzPihrZXk6IEssIHZhbHVlOiBEYW1Db250cm9sc1tLXSk6IHZvaWQ7XG4gIG9uVG9nZ2xlUGF1c2UoKTogdm9pZDtcbiAgb25Ub2dnbGVNdXRlKCk6IHZvaWQ7XG4gIG9uUmVzdGFydCgpOiB2b2lkO1xuICBvbk5leHRTY2VuYXJpbygpOiB2b2lkO1xuICBvblJldHVyblRpdGxlKCk6IHZvaWQ7XG4gIG9uRGlzbWlzc1R1dG9yaWFsKCk6IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIeWRyYXVsaWNzVUkge1xuICBwcml2YXRlIGNhbGxiYWNrczogVUlDYWxsYmFja3M7XG5cbiAgLy8gUm9vdCBvdmVybGF5c1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGF5ZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dG9yaWFsTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ2FtZW92ZXJNb2RhbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gVGl0bGUgY29udHJvbHNcbiAgcHJpdmF0ZSBzY2VuYXJpb0xpc3RFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRQcmltYXJ5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBUb3AgSFVEIHRlbGVtZXRyeVxuICBwcml2YXRlIHNjZW5hcmlvVGl0bGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcG93ZXJWYWxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5lcmd5VmFsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGludGVncml0eUJhckVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnRlZ3JpdHlWYWxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2FmZXR5QmFyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNhZmV0eVZhbEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwYXVzZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3BlZWRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGdsb3NzYXJ5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBDb250cm9sIGRlY2sgc2xpZGVycyAmIHRvZ2dsZXNcbiAgcHJpdmF0ZSB0b3BUaGlja1NsaWRlcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSB0b3BUaGlja1ZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmFzZVRoaWNrU2xpZGVyOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGJhc2VUaGlja1ZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYXJjaFNsaWRlcjogSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBhcmNoVmFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnYXRlU2xpZGVyOiBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGdhdGVWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1cmJpbmVTbGlkZXI6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgdHVyYmluZVZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaGVhdG1hcEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYXJyb3dzQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBoeWRyb2dyYXBoQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcblxuICAvLyBUdXRvcmlhbCBtb2RhbCBlbGVtZW50c1xuICBwcml2YXRlIHR1dFRpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR1dFRlcm1Cb3hFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0VGVybUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXREZWZFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0Qm9keUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRUaXBFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdHV0Q29udGludWVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIFN1bW1hcnkgbW9kYWwgZWxlbWVudHNcbiAgcHJpdmF0ZSBzdW1HcmFkZUJhZGdlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVRpdGxlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bUJyZWFrZG93bkVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1GZWVkYmFja0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1OZXh0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1SZXBsYXlCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIEdhbWUgT3ZlciBtb2RhbCBlbGVtZW50c1xuICBwcml2YXRlIGdvUmVhc29uRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvTWVzc2FnZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1JldHJ5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBnb01lbnVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIE1vYmlsZSB0YWIgdG9nZ2xlIChmb3IgcG9ydHJhaXQgcGhvbmVzIHNvIGNvbnRyb2xzIGRvbid0IGNyb3dkIHRoZSBjYW55b24pXG4gIHByaXZhdGUgZGVja1RhYkRlc2lnbkJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZGVja1RhYk9wc0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZGVzaWduR3JvdXBFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3BzR3JvdXBFbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXN0VHV0b3JpYWxJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGFzdFNjcmVlbjogc3RyaW5nID0gJyc7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLmVsKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5odWRMYXllciA9IHRoaXMuZWwoJ2h1ZC1sYXllcicpO1xuICAgIHRoaXMudHV0b3JpYWxNb2RhbCA9IHRoaXMuZWwoJ3R1dG9yaWFsLW1vZGFsJyk7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsID0gdGhpcy5lbCgnZ2xvc3NhcnktbW9kYWwnKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbCA9IHRoaXMuZWwoJ3N1bW1hcnktbW9kYWwnKTtcbiAgICB0aGlzLmdhbWVvdmVyTW9kYWwgPSB0aGlzLmVsKCdnYW1lb3Zlci1tb2RhbCcpO1xuXG4gICAgdGhpcy5zY2VuYXJpb0xpc3RFbCA9IHRoaXMuZWwoJ3NjZW5hcmlvLWxpc3QnKTtcbiAgICB0aGlzLnN0YXJ0UHJpbWFyeUJ0biA9IHRoaXMuZWwoJ2J0bi1zdGFydC1wcmltYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnNjZW5hcmlvVGl0bGVFbCA9IHRoaXMuZWwoJ2h1ZC1zY2VuYXJpby1uYW1lJyk7XG4gICAgdGhpcy5wb3dlclZhbEVsID0gdGhpcy5lbCgnaHVkLXBvd2VyLXZhbCcpO1xuICAgIHRoaXMuZW5lcmd5VmFsRWwgPSB0aGlzLmVsKCdodWQtZW5lcmd5LXZhbCcpO1xuICAgIHRoaXMuaW50ZWdyaXR5QmFyRWwgPSB0aGlzLmVsKCdodWQtaW50ZWdyaXR5LWJhcicpO1xuICAgIHRoaXMuaW50ZWdyaXR5VmFsRWwgPSB0aGlzLmVsKCdodWQtaW50ZWdyaXR5LXZhbCcpO1xuICAgIHRoaXMuc2FmZXR5QmFyRWwgPSB0aGlzLmVsKCdodWQtc2FmZXR5LWJhcicpO1xuICAgIHRoaXMuc2FmZXR5VmFsRWwgPSB0aGlzLmVsKCdodWQtc2FmZXR5LXZhbCcpO1xuICAgIHRoaXMucGF1c2VCdG4gPSB0aGlzLmVsKCdidG4tcGF1c2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnNwZWVkQnRuID0gdGhpcy5lbCgnYnRuLXNwZWVkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5tdXRlQnRuID0gdGhpcy5lbCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmdsb3NzYXJ5QnRuID0gdGhpcy5lbCgnYnRuLWdsb3NzYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnRvcFRoaWNrU2xpZGVyID0gdGhpcy5lbCgnc2xpZGVyLXRvcCcpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgdGhpcy50b3BUaGlja1ZhbCA9IHRoaXMuZWwoJ3ZhbC10b3AnKTtcbiAgICB0aGlzLmJhc2VUaGlja1NsaWRlciA9IHRoaXMuZWwoJ3NsaWRlci1iYXNlJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICB0aGlzLmJhc2VUaGlja1ZhbCA9IHRoaXMuZWwoJ3ZhbC1iYXNlJyk7XG4gICAgdGhpcy5hcmNoU2xpZGVyID0gdGhpcy5lbCgnc2xpZGVyLWFyY2gnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuYXJjaFZhbCA9IHRoaXMuZWwoJ3ZhbC1hcmNoJyk7XG4gICAgdGhpcy5nYXRlU2xpZGVyID0gdGhpcy5lbCgnc2xpZGVyLWdhdGUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMuZ2F0ZVZhbCA9IHRoaXMuZWwoJ3ZhbC1nYXRlJyk7XG4gICAgdGhpcy50dXJiaW5lU2xpZGVyID0gdGhpcy5lbCgnc2xpZGVyLXR1cmJpbmUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIHRoaXMudHVyYmluZVZhbCA9IHRoaXMuZWwoJ3ZhbC10dXJiaW5lJyk7XG4gICAgdGhpcy5oZWF0bWFwQnRuID0gdGhpcy5lbCgnYnRuLWhlYXRtYXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmFycm93c0J0biA9IHRoaXMuZWwoJ2J0bi1hcnJvd3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmh5ZHJvZ3JhcGhDYW52YXMgPSB0aGlzLmVsKCdoeWRyb2dyYXBoLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuXG4gICAgdGhpcy50dXRUaXRsZUVsID0gdGhpcy5lbCgndHV0LXRpdGxlJyk7XG4gICAgdGhpcy50dXRUZXJtQm94RWwgPSB0aGlzLmVsKCd0dXQtdGVybS1ib3gnKTtcbiAgICB0aGlzLnR1dFRlcm1FbCA9IHRoaXMuZWwoJ3R1dC10ZXJtJyk7XG4gICAgdGhpcy50dXREZWZFbCA9IHRoaXMuZWwoJ3R1dC1kZWYnKTtcbiAgICB0aGlzLnR1dEJvZHlFbCA9IHRoaXMuZWwoJ3R1dC1ib2R5Jyk7XG4gICAgdGhpcy50dXRUaXBFbCA9IHRoaXMuZWwoJ3R1dC10aXAnKTtcbiAgICB0aGlzLnR1dENvbnRpbnVlQnRuID0gdGhpcy5lbCgnYnRuLXR1dC1jb250aW51ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5zdW1HcmFkZUJhZGdlRWwgPSB0aGlzLmVsKCdzdW0tZ3JhZGUtYmFkZ2UnKTtcbiAgICB0aGlzLnN1bVRpdGxlRWwgPSB0aGlzLmVsKCdzdW0tdGl0bGUnKTtcbiAgICB0aGlzLnN1bVNjb3JlRWwgPSB0aGlzLmVsKCdzdW0tc2NvcmUnKTtcbiAgICB0aGlzLnN1bUJyZWFrZG93bkVsID0gdGhpcy5lbCgnc3VtLWJyZWFrZG93bicpO1xuICAgIHRoaXMuc3VtRmVlZGJhY2tFbCA9IHRoaXMuZWwoJ3N1bS1mZWVkYmFjaycpO1xuICAgIHRoaXMuc3VtTmV4dEJ0biA9IHRoaXMuZWwoJ2J0bi1zdW0tbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuc3VtUmVwbGF5QnRuID0gdGhpcy5lbCgnYnRuLXN1bS1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZ29SZWFzb25FbCA9IHRoaXMuZWwoJ2dvLXJlYXNvbicpO1xuICAgIHRoaXMuZ29NZXNzYWdlRWwgPSB0aGlzLmVsKCdnby1tZXNzYWdlJyk7XG4gICAgdGhpcy5nb1JldHJ5QnRuID0gdGhpcy5lbCgnYnRuLWdvLXJldHJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5nb01lbnVCdG4gPSB0aGlzLmVsKCdidG4tZ28tbWVudScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5kZWNrVGFiRGVzaWduQnRuID0gdGhpcy5lbCgndGFiLWRlc2lnbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZGVja1RhYk9wc0J0biA9IHRoaXMuZWwoJ3RhYi1vcHMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmRlc2lnbkdyb3VwRWwgPSB0aGlzLmVsKCdncm91cC1kZXNpZ24nKTtcbiAgICB0aGlzLm9wc0dyb3VwRWwgPSB0aGlzLmVsKCdncm91cC1vcHMnKTtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgZ2V0SHlkcm9ncmFwaENhbnZhcygpOiBIVE1MQ2FudmFzRWxlbWVudCB7XG4gICAgcmV0dXJuIHRoaXMuaHlkcm9ncmFwaENhbnZhcztcbiAgfVxuXG4gIHByaXZhdGUgZWwoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBub2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghbm9kZSkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIFVJIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIG5vZGU7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlR2xvc3NhcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbGlzdCA9IHRoaXMuZWwoJ2dsb3NzYXJ5LWxpc3QnKTtcbiAgICBsaXN0LmlubmVySFRNTCA9IEdMT1NTQVJZLm1hcChcbiAgICAgIChnKSA9PiBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybVwiPiR7Zy50ZXJtfTwvZGl2PlxuICAgICAgICAke2cuZm9ybXVsYSA/IGA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktZm9ybXVsYVwiPiR7Zy5mb3JtdWxhfTwvZGl2PmAgOiAnJ31cbiAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7Zy5wbGFpbkRlZmluaXRpb259PC9kaXY+XG4gICAgICA8L2Rpdj5gLFxuICAgICkuam9pbignJyk7XG4gIH1cblxuICByZW5kZXJTY2VuYXJpb0NhcmRzKHNhdmU6IFNhdmVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuYXJpb0xpc3RFbC5pbm5lckhUTUwgPSBTQ0VOQVJJT1MubWFwKChzYykgPT4ge1xuICAgICAgY29uc3QgZ3JhZGUgPSBzYXZlLmJlc3RHcmFkZXNbc2MuaWRdO1xuICAgICAgY29uc3QgYmFkZ2VIdG1sID0gZ3JhZGVcbiAgICAgICAgPyBgPHNwYW4gY2xhc3M9XCJzYy1ncmFkZSBncmFkZS0ke2dyYWRlLnRvTG93ZXJDYXNlKCl9XCI+JHtncmFkZX08L3NwYW4+YFxuICAgICAgICA6IGA8c3BhbiBjbGFzcz1cInNjLWRpZmZcIj4ke3NjLmRpZmZpY3VsdHl9PC9zcGFuPmA7XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwic2NlbmFyaW8tY2FyZFwiIGRhdGEtc2NlbmFyaW8taWR4PVwiJHtzYy5pbmRleH1cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2MtY2FyZC10b3BcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2MtbmFtZVwiPiR7c2MuaW5kZXggKyAxfS4gJHtzYy5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICAgICR7YmFkZ2VIdG1sfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzYy1zdWJcIj4ke3NjLnN1YnRpdGxlfTwvZGl2PlxuICAgICAgICA8L2J1dHRvbj5gO1xuICAgIH0pLmpvaW4oJycpO1xuXG4gICAgdGhpcy5zY2VuYXJpb0xpc3RFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnNjZW5hcmlvLWNhcmQnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnNjZW5hcmlvSWR4ID8/IDApO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0U2NlbmFyaW8oaWR4KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgY29uc3QgcmVjb21tZW5kZWRJZHggPSBzYXZlLnR1dG9yaWFsQ29tcGxldGVkXG4gICAgICA/IE1hdGgubWluKFNDRU5BUklPUy5sZW5ndGggLSAxLCBzYXZlLnVubG9ja2VkU2NlbmFyaW9JbmRleClcbiAgICAgIDogMDtcbiAgICB0aGlzLnN0YXJ0UHJpbWFyeUJ0bi50ZXh0Q29udGVudCA9IHNhdmUudHV0b3JpYWxDb21wbGV0ZWRcbiAgICAgID8gYExhdW5jaDogJHtTQ0VOQVJJT1NbcmVjb21tZW5kZWRJZHhdLm5hbWV9YFxuICAgICAgOiAnU3RhcnQgRHJ5LVJ1biBUdXRvcmlhbCc7XG4gICAgdGhpcy5zdGFydFByaW1hcnlCdG4uZGF0YXNldC5yZWNvbW1lbmRlZElkeCA9IFN0cmluZyhyZWNvbW1lbmRlZElkeCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydFByaW1hcnlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBpZHggPSBOdW1iZXIodGhpcy5zdGFydFByaW1hcnlCdG4uZGF0YXNldC5yZWNvbW1lbmRlZElkeCA/PyAwKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRTY2VuYXJpbyhpZHgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wYXVzZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlUGF1c2UoKSk7XG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCkpO1xuICAgIHRoaXMuc3BlZWRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBjdXIgPSBOdW1iZXIodGhpcy5zcGVlZEJ0bi5kYXRhc2V0LnNwZWVkID8/IDEpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Db250cm9sQ2hhbmdlKCdzaW1TcGVlZCcsIGN1ciA9PT0gMSA/IDIgOiAxKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWwoJ2J0bi1tZW51LWhvbWUnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uUmV0dXJuVGl0bGUoKSk7XG4gICAgdGhpcy5nbG9zc2FyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsKCdidG4tZ2xvc3NhcnktY2xvc2UnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIFByZWNpc2lvbiBzbGlkZXJzXG4gICAgdGhpcy50b3BUaGlja1NsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29udHJvbENoYW5nZSgndG9wVGhpY2tuZXNzJywgTnVtYmVyKHRoaXMudG9wVGhpY2tTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcbiAgICB0aGlzLmJhc2VUaGlja1NsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29udHJvbENoYW5nZSgnYmFzZVRoaWNrbmVzcycsIE51bWJlcih0aGlzLmJhc2VUaGlja1NsaWRlci52YWx1ZSkpO1xuICAgIH0pO1xuICAgIHRoaXMuYXJjaFNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29udHJvbENoYW5nZSgnYXJjaEN1cnZhdHVyZScsIE51bWJlcih0aGlzLmFyY2hTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcbiAgICB0aGlzLmdhdGVTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbnRyb2xDaGFuZ2UoJ3NwaWxsd2F5R2F0ZScsIE51bWJlcih0aGlzLmdhdGVTbGlkZXIudmFsdWUpKTtcbiAgICB9KTtcbiAgICB0aGlzLnR1cmJpbmVTbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbnRyb2xDaGFuZ2UoJ3R1cmJpbmVJbnRha2UnLCBOdW1iZXIodGhpcy50dXJiaW5lU2xpZGVyLnZhbHVlKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmhlYXRtYXBCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmhlYXRtYXBCdG4uY2xhc3NMaXN0LmNvbnRhaW5zKCdhY3RpdmUnKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29udHJvbENoYW5nZSgnc2hvd0hlYXRtYXAnLCAhYWN0aXZlKTtcbiAgICB9KTtcbiAgICB0aGlzLmFycm93c0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuYXJyb3dzQnRuLmNsYXNzTGlzdC5jb250YWlucygnYWN0aXZlJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNvbnRyb2xDaGFuZ2UoJ3Nob3dQcmVzc3VyZUFycm93cycsICFhY3RpdmUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50dXRDb250aW51ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uRGlzbWlzc1R1dG9yaWFsKCkpO1xuXG4gICAgdGhpcy5zdW1OZXh0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25OZXh0U2NlbmFyaW8oKSk7XG4gICAgdGhpcy5zdW1SZXBsYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblJlc3RhcnQoKSk7XG4gICAgdGhpcy5lbCgnYnRuLXN1bS1tZW51JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblJldHVyblRpdGxlKCkpO1xuXG4gICAgdGhpcy5nb1JldHJ5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25SZXN0YXJ0KCkpO1xuICAgIHRoaXMuZ29NZW51QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25SZXR1cm5UaXRsZSgpKTtcblxuICAgIC8vIE1vYmlsZSBwb3J0cmFpdCB0YWIgc3dpdGNoZXJcbiAgICB0aGlzLmRlY2tUYWJEZXNpZ25CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmRlY2tUYWJEZXNpZ25CdG4uY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB0aGlzLmRlY2tUYWJPcHNCdG4uY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgICB0aGlzLmRlc2lnbkdyb3VwRWwuY2xhc3NMaXN0LnJlbW92ZSgnbW9iaWxlLWhpZGRlbicpO1xuICAgICAgdGhpcy5vcHNHcm91cEVsLmNsYXNzTGlzdC5hZGQoJ21vYmlsZS1oaWRkZW4nKTtcbiAgICB9KTtcbiAgICB0aGlzLmRlY2tUYWJPcHNCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmRlY2tUYWJPcHNCdG4uY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgICB0aGlzLmRlY2tUYWJEZXNpZ25CdG4uY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlJyk7XG4gICAgICB0aGlzLm9wc0dyb3VwRWwuY2xhc3NMaXN0LnJlbW92ZSgnbW9iaWxlLWhpZGRlbicpO1xuICAgICAgdGhpcy5kZXNpZ25Hcm91cEVsLmNsYXNzTGlzdC5hZGQoJ21vYmlsZS1oaWRkZW4nKTtcbiAgICB9KTtcbiAgfVxuXG4gIHN5bmMoc3RhdGU6IFNpbVN0YXRlLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIC8vIFNjcmVlbiB0cmFuc2l0aW9uc1xuICAgIGlmICh0aGlzLmxhc3RTY3JlZW4gIT09IHN0YXRlLnNjcmVlbikge1xuICAgICAgdGhpcy5sYXN0U2NyZWVuID0gc3RhdGUuc2NyZWVuO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0YXRlLnNjcmVlbiAhPT0gJ3N1bW1hcnknKTtcbiAgICAgIHRoaXMuZ2FtZW92ZXJNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAnc3VtbWFyeScgJiYgc3RhdGUucmVwb3J0KSB7XG4gICAgICAgIHRoaXMucmVuZGVyU3VtbWFyeShzdGF0ZSk7XG4gICAgICB9IGVsc2UgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnJlbmRlckdhbWVPdmVyKHN0YXRlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBNdXRlIGJ1dHRvbiBzdGF0ZVxuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NvdW5kIE9mZicgOiAnU291bmQgT24nO1xuICAgIHRoaXMubXV0ZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdtdXRlZCcsIG11dGVkKTtcblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHJldHVybjtcblxuICAgIC8vIFRvcCB0ZWxlbWV0cnkgSFVEXG4gICAgdGhpcy5zY2VuYXJpb1RpdGxlRWwudGV4dENvbnRlbnQgPSBzdGF0ZS5zY2VuYXJpby5uYW1lO1xuICAgIHRoaXMucG93ZXJWYWxFbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUucG93ZXJNVyl9IE1XYDtcbiAgICB0aGlzLmVuZXJneVZhbEVsLnRleHRDb250ZW50ID0gYCR7c3RhdGUuZW5lcmd5TVdoLnRvRml4ZWQoMil9IC8gJHtzdGF0ZS5zY2VuYXJpby50YXJnZXRFbmVyZ3lNV2gudG9GaXhlZCgxKX0gTVdoYDtcblxuICAgIGNvbnN0IGludGVncml0eVBjdCA9IE1hdGgucm91bmQoc3RhdGUuZGFtSW50ZWdyaXR5KTtcbiAgICB0aGlzLmludGVncml0eVZhbEVsLnRleHRDb250ZW50ID0gYCR7aW50ZWdyaXR5UGN0fSVgO1xuICAgIHRoaXMuaW50ZWdyaXR5QmFyRWwuc3R5bGUud2lkdGggPSBgJHtpbnRlZ3JpdHlQY3R9JWA7XG4gICAgdGhpcy5pbnRlZ3JpdHlCYXJFbC5jbGFzc05hbWUgPSBgbWV0ZXItZmlsbCAke1xuICAgICAgaW50ZWdyaXR5UGN0ID4gNzAgPyAnb2snIDogaW50ZWdyaXR5UGN0ID4gMzUgPyAnd2FybicgOiAnY3JpdCdcbiAgICB9YDtcblxuICAgIGNvbnN0IHNhZmV0eVBjdCA9IE1hdGgucm91bmQoc3RhdGUudG93blNhZmV0eSk7XG4gICAgdGhpcy5zYWZldHlWYWxFbC50ZXh0Q29udGVudCA9IGAke3NhZmV0eVBjdH0lYDtcbiAgICB0aGlzLnNhZmV0eUJhckVsLnN0eWxlLndpZHRoID0gYCR7c2FmZXR5UGN0fSVgO1xuICAgIHRoaXMuc2FmZXR5QmFyRWwuY2xhc3NOYW1lID0gYG1ldGVyLWZpbGwgJHtcbiAgICAgIHNhZmV0eVBjdCA+IDcwID8gJ29rJyA6IHNhZmV0eVBjdCA+IDM1ID8gJ3dhcm4nIDogJ2NyaXQnXG4gICAgfWA7XG5cbiAgICB0aGlzLnBhdXNlQnRuLnRleHRDb250ZW50ID0gc3RhdGUucGF1c2VkID8gJ1Jlc3VtZScgOiAnUGF1c2UnO1xuICAgIHRoaXMuc3BlZWRCdG4udGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5jb250cm9scy5zaW1TcGVlZH14YDtcbiAgICB0aGlzLnNwZWVkQnRuLmRhdGFzZXQuc3BlZWQgPSBTdHJpbmcoc3RhdGUuY29udHJvbHMuc2ltU3BlZWQpO1xuXG4gICAgLy8gU3luYyBzbGlkZXJzICYgcmVhZG91dHNcbiAgICB0aGlzLnRvcFRoaWNrU2xpZGVyLnZhbHVlID0gU3RyaW5nKHN0YXRlLmNvbnRyb2xzLnRvcFRoaWNrbmVzcyk7XG4gICAgdGhpcy50b3BUaGlja1ZhbC50ZXh0Q29udGVudCA9IGAke3N0YXRlLmNvbnRyb2xzLnRvcFRoaWNrbmVzc31tYDtcblxuICAgIHRoaXMuYmFzZVRoaWNrU2xpZGVyLnZhbHVlID0gU3RyaW5nKHN0YXRlLmNvbnRyb2xzLmJhc2VUaGlja25lc3MpO1xuICAgIHRoaXMuYmFzZVRoaWNrVmFsLnRleHRDb250ZW50ID0gYCR7c3RhdGUuY29udHJvbHMuYmFzZVRoaWNrbmVzc31tYDtcblxuICAgIHRoaXMuYXJjaFNsaWRlci52YWx1ZSA9IFN0cmluZyhzdGF0ZS5jb250cm9scy5hcmNoQ3VydmF0dXJlKTtcbiAgICB0aGlzLmFyY2hWYWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5jb250cm9scy5hcmNoQ3VydmF0dXJlfSVgO1xuXG4gICAgdGhpcy5nYXRlU2xpZGVyLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoc3RhdGUuY29udHJvbHMuc3BpbGx3YXlHYXRlKSk7XG4gICAgdGhpcy5nYXRlVmFsLnRleHRDb250ZW50ID0gYCR7TWF0aC5yb3VuZChzdGF0ZS5jb250cm9scy5zcGlsbHdheUdhdGUpfSVgO1xuXG4gICAgdGhpcy50dXJiaW5lU2xpZGVyLnZhbHVlID0gU3RyaW5nKE1hdGgucm91bmQoc3RhdGUuY29udHJvbHMudHVyYmluZUludGFrZSkpO1xuICAgIHRoaXMudHVyYmluZVZhbC50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoc3RhdGUuY29udHJvbHMudHVyYmluZUludGFrZSl9JWA7XG5cbiAgICB0aGlzLmhlYXRtYXBCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc3RhdGUuY29udHJvbHMuc2hvd0hlYXRtYXApO1xuICAgIHRoaXMuaGVhdG1hcEJ0bi50ZXh0Q29udGVudCA9IHN0YXRlLmNvbnRyb2xzLnNob3dIZWF0bWFwID8gJ0hlYXQgTWFwOiBPTicgOiAnSGVhdCBNYXA6IE9GRic7XG5cbiAgICB0aGlzLmFycm93c0J0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzdGF0ZS5jb250cm9scy5zaG93UHJlc3N1cmVBcnJvd3MpO1xuXG4gICAgLy8gU3RydWN0dXJhbCBlZmZpY2llbmN5IHN1YnRsZSByZWFkb3V0XG4gICAgY29uc3QgZWZmRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWVmZmljaWVuY3knKTtcbiAgICBpZiAoZWZmRWwpIHtcbiAgICAgIGVmZkVsLnRleHRDb250ZW50ID0gYCR7Y29tcHV0ZVN0cnVjdHVyYWxFZmZpY2llbmN5KHN0YXRlLmNvbnRyb2xzKX0lYDtcbiAgICB9XG5cbiAgICAvLyBUdXRvcmlhbCBwb3B1cCBzeW5jXG4gICAgY29uc3QgdHV0SWQgPSBzdGF0ZS5hY3RpdmVUdXRvcmlhbCA/IHN0YXRlLmFjdGl2ZVR1dG9yaWFsLmlkIDogbnVsbDtcbiAgICBpZiAodHV0SWQgIT09IHRoaXMubGFzdFR1dG9yaWFsSWQpIHtcbiAgICAgIHRoaXMubGFzdFR1dG9yaWFsSWQgPSB0dXRJZDtcbiAgICAgIGlmIChzdGF0ZS5hY3RpdmVUdXRvcmlhbCkge1xuICAgICAgICBjb25zdCB0ID0gc3RhdGUuYWN0aXZlVHV0b3JpYWw7XG4gICAgICAgIHRoaXMudHV0VGl0bGVFbC50ZXh0Q29udGVudCA9IHQudGl0bGU7XG4gICAgICAgIGlmICh0LnRlcm0gJiYgdC5kZWZpbml0aW9uKSB7XG4gICAgICAgICAgdGhpcy50dXRUZXJtQm94RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy50dXRUZXJtRWwudGV4dENvbnRlbnQgPSB0LnRlcm07XG4gICAgICAgICAgdGhpcy50dXREZWZFbC50ZXh0Q29udGVudCA9IHQuZGVmaW5pdGlvbjtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnR1dFRlcm1Cb3hFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnR1dEJvZHlFbC50ZXh0Q29udGVudCA9IHQuYm9keTtcbiAgICAgICAgdGhpcy50dXRUaXBFbC50ZXh0Q29udGVudCA9IHQudGlwO1xuICAgICAgICB0aGlzLnR1dG9yaWFsTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnR1dG9yaWFsTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdW1tYXJ5KHN0YXRlOiBTaW1TdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IHIgPSBzdGF0ZS5yZXBvcnQ7XG4gICAgaWYgKCFyKSByZXR1cm47XG5cbiAgICB0aGlzLnN1bUdyYWRlQmFkZ2VFbC50ZXh0Q29udGVudCA9IHIuZ3JhZGU7XG4gICAgdGhpcy5zdW1HcmFkZUJhZGdlRWwuY2xhc3NOYW1lID0gYGdyYWRlLWJhZGdlIGdyYWRlLSR7ci5ncmFkZS50b0xvd2VyQ2FzZSgpfWA7XG4gICAgdGhpcy5zdW1UaXRsZUVsLnRleHRDb250ZW50ID0gYCR7ci5zY2VuYXJpb05hbWV9IFx1MjAxNCBDb21wbGV0ZSFgO1xuICAgIHRoaXMuc3VtU2NvcmVFbC50ZXh0Q29udGVudCA9IGAke3IudG90YWxTY29yZX0gLyAxMDAwIFBUU2A7XG5cbiAgICB0aGlzLnN1bUJyZWFrZG93bkVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPlxuICAgICAgICA8c3Bhbj5IeWRyb2VsZWN0cmljIEVuZXJneTwvc3Bhbj5cbiAgICAgICAgPHN0cm9uZz4ke3IuZW5lcmd5R2VuZXJhdGVkTVdofSAvICR7ci50YXJnZXRFbmVyZ3lNV2h9IE1XaCAoKyR7ci5lbmVyZ3lTY29yZX0pPC9zdHJvbmc+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPlxuICAgICAgICA8c3Bhbj5XYXRlciBDb25zZXJ2YXRpb248L3NwYW4+XG4gICAgICAgIDxzdHJvbmc+JHtyLndhdGVyU2F2ZWRQY3R9JSBSZXRhaW5lZCAoKyR7ci53YXRlclNjb3JlfSk8L3N0cm9uZz5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcm93XCI+XG4gICAgICAgIDxzcGFuPkRhbSAmIFRvd24gU2FmZXR5PC9zcGFuPlxuICAgICAgICA8c3Ryb25nPk1heCBTdHJlc3MgJHtyLm1heFN0cmVzc1BjdH0lIFx1MDBCNyBQZWFrIFJpdmVyICR7ci5wZWFrRG93bnN0cmVhbU19bSAoKyR7ci5zYWZldHlTY29yZX0pPC9zdHJvbmc+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXJvd1wiPlxuICAgICAgICA8c3Bhbj5BcmNoICYgQ29uY3JldGUgRWZmaWNpZW5jeTwvc3Bhbj5cbiAgICAgICAgPHN0cm9uZz4ke3Iuc3RydWN0dXJhbEVmZmljaWVuY3lQY3R9JSAoKyR7ci5kZXNpZ25TY29yZX0pPC9zdHJvbmc+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMuc3VtRmVlZGJhY2tFbC50ZXh0Q29udGVudCA9IHIuZmVlZGJhY2s7XG5cbiAgICBjb25zdCBoYXNOZXh0ID0gc3RhdGUuc2NlbmFyaW9JbmRleCA8IFNDRU5BUklPUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuc3VtTmV4dEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaGFzTmV4dCk7XG4gICAgaWYgKGhhc05leHQpIHtcbiAgICAgIHRoaXMuc3VtTmV4dEJ0bi50ZXh0Q29udGVudCA9IGBOZXh0OiAke1NDRU5BUklPU1tzdGF0ZS5zY2VuYXJpb0luZGV4ICsgMV0ubmFtZX1gO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyR2FtZU92ZXIoc3RhdGU6IFNpbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgdGl0bGVzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICAgICAgZGFtX2NvbGxhcHNlOiAnU3RydWN0dXJhbCBXYWxsIEZyYWN0dXJlIScsXG4gICAgICBvdmVydG9wcGluZzogJ0NyZXN0IE92ZXJ0b3BwaW5nIEZhaWx1cmUhJyxcbiAgICAgIGRvd25zdHJlYW1fZmxvb2Q6ICdEb3duc3RyZWFtIExldmVlIEJyZWFjaGVkIScsXG4gICAgfTtcbiAgICB0aGlzLmdvUmVhc29uRWwudGV4dENvbnRlbnQgPSB0aXRsZXNbc3RhdGUuZmFpbHVyZVJlYXNvbl0gPz8gJ0Jhc2luIEVtZXJnZW5jeSEnO1xuICAgIHRoaXMuZ29NZXNzYWdlRWwudGV4dENvbnRlbnQgPSBzdGF0ZS5mYWlsdXJlTWVzc2FnZTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBIeWRyYXVsaWNzQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENhbnlvblJlbmRlcmVyLCBkcmF3SHlkcm9ncmFwaCB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHsgU0NFTkFSSU9TIH0gZnJvbSAnLi9zY2VuYXJpb3MnO1xuaW1wb3J0IHsgY3JlYXRlU2ltU3RhdGUsIHN0ZXBTaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IERhbUNvbnRyb2xzLCBFZmZpY2llbmN5R3JhZGUsIEdhbWVIYW5kbGUsIFNhdmVEYXRhLCBTaW1TdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgSHlkcmF1bGljc1VJIH0gZnJvbSAnLi91aSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3N1cmdlX3NwaWxsd2F5X3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB0dXRvcmlhbENvbXBsZXRlZDogZmFsc2UsXG4gIHVubG9ja2VkU2NlbmFyaW9JbmRleDogMCxcbiAgYmVzdEdyYWRlczoge30sXG4gIGJlc3RTY29yZXM6IHt9LFxuICBoaWdoU2NvcmU6IDAsXG59O1xuXG5jb25zdCBHUkFERV9SQU5LOiBSZWNvcmQ8RWZmaWNpZW5jeUdyYWRlLCBudW1iZXI+ID0geyBDOiAxLCBCOiAyLCBBOiAzLCBTOiA0IH07XG5cbmZ1bmN0aW9uIGh5ZHJhdGVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgY29uc3Qgb2JqID0gcmF3IGFzIFBhcnRpYWw8U2F2ZURhdGE+O1xuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgdHV0b3JpYWxDb21wbGV0ZWQ6IEJvb2xlYW4ob2JqLnR1dG9yaWFsQ29tcGxldGVkKSxcbiAgICB1bmxvY2tlZFNjZW5hcmlvSW5kZXg6IE51bWJlci5pc0Zpbml0ZShvYmoudW5sb2NrZWRTY2VuYXJpb0luZGV4KVxuICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihTQ0VOQVJJT1MubGVuZ3RoIC0gMSwgTnVtYmVyKG9iai51bmxvY2tlZFNjZW5hcmlvSW5kZXgpKSlcbiAgICAgIDogMCxcbiAgICBiZXN0R3JhZGVzOiBvYmouYmVzdEdyYWRlcyAmJiB0eXBlb2Ygb2JqLmJlc3RHcmFkZXMgPT09ICdvYmplY3QnID8geyAuLi5vYmouYmVzdEdyYWRlcyB9IDoge30sXG4gICAgYmVzdFNjb3Jlczogb2JqLmJlc3RTY29yZXMgJiYgdHlwZW9mIG9iai5iZXN0U2NvcmVzID09PSAnb2JqZWN0JyA/IHsgLi4ub2JqLmJlc3RTY29yZXMgfSA6IHt9LFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKG9iai5oaWdoU2NvcmUpID8gTnVtYmVyKG9iai5oaWdoU2NvcmUpIDogMCxcbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGJyaWVmbHkgZm9yIG9mZmxpbmUgT0ZMIGZvbnRzIHNvIENhbnZhcyB0ZXh0IHVzZXMgQ2hha3JhUGV0Y2ggJiBTcGFjZU1vbm8gY2xlYW5seVxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCA2MDApKSxcbiAgICBdKTtcbiAgfVxuXG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYW55b24tY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBpZiAoIWNhbnZhcykgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICNjYW55b24tY2FudmFzJyk7XG5cbiAgY29uc3QgcmVuZGVyZXIgPSBuZXcgQ2FueW9uUmVuZGVyZXIoY2FudmFzKTtcbiAgY29uc3QgYXVkaW8gPSBuZXcgSHlkcmF1bGljc0F1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGxldCBzYXZlRGF0YSA9IGh5ZHJhdGVTYXZlKGF3YWl0IGxvYWRTdGF0ZShTQVZFX0tFWSwgREVGQVVMVF9TQVZFKSk7XG4gIGxldCBzdGF0ZTogU2ltU3RhdGUgPSBjcmVhdGVTaW1TdGF0ZSgwLCAndGl0bGUnKTtcblxuICBjb25zdCBwZXJzaXN0UHJvZ3Jlc3MgPSBhc3luYyAoKTogUHJvbWlzZTx2b2lkPiA9PiB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBzYXZlRGF0YSk7XG4gIH07XG5cbiAgY29uc3QgcmVjb3JkU3Rvcm1Db21wbGV0aW9uID0gKCk6IHZvaWQgPT4ge1xuICAgIGlmICghc3RhdGUucmVwb3J0KSByZXR1cm47XG4gICAgY29uc3QgciA9IHN0YXRlLnJlcG9ydDtcbiAgICBpZiAoc3RhdGUuc2NlbmFyaW9JbmRleCA9PT0gMCkge1xuICAgICAgc2F2ZURhdGEudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAoc3RhdGUuc2NlbmFyaW9JbmRleCArIDEgPiBzYXZlRGF0YS51bmxvY2tlZFNjZW5hcmlvSW5kZXgpIHtcbiAgICAgIHNhdmVEYXRhLnVubG9ja2VkU2NlbmFyaW9JbmRleCA9IE1hdGgubWluKFNDRU5BUklPUy5sZW5ndGggLSAxLCBzdGF0ZS5zY2VuYXJpb0luZGV4ICsgMSk7XG4gICAgfVxuICAgIGNvbnN0IHByZXZHcmFkZSA9IHNhdmVEYXRhLmJlc3RHcmFkZXNbci5zY2VuYXJpb0lkXTtcbiAgICBpZiAoIXByZXZHcmFkZSB8fCBHUkFERV9SQU5LW3IuZ3JhZGVdID4gR1JBREVfUkFOS1twcmV2R3JhZGVdKSB7XG4gICAgICBzYXZlRGF0YS5iZXN0R3JhZGVzW3Iuc2NlbmFyaW9JZF0gPSByLmdyYWRlO1xuICAgIH1cbiAgICBzYXZlRGF0YS5iZXN0U2NvcmVzW3Iuc2NlbmFyaW9JZF0gPSBNYXRoLm1heChzYXZlRGF0YS5iZXN0U2NvcmVzW3Iuc2NlbmFyaW9JZF0gPz8gMCwgci50b3RhbFNjb3JlKTtcbiAgICBzYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heChzYXZlRGF0YS5oaWdoU2NvcmUsIHIudG90YWxTY29yZSk7XG4gICAgdWkucmVuZGVyU2NlbmFyaW9DYXJkcyhzYXZlRGF0YSk7XG4gICAgdm9pZCBwZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgfTtcblxuICBjb25zdCBzdGFydFNjZW5hcmlvID0gKGluZGV4OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBhdWRpby51bmxvY2soKTtcbiAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgICBzdGF0ZSA9IGNyZWF0ZVNpbVN0YXRlKGluZGV4LCAncGxheWluZycpO1xuICAgIHVpLnN5bmMoc3RhdGUsIGF1ZGlvLmlzTXV0ZWQoKSk7XG4gIH07XG5cbiAgY29uc3Qgc2V0Q29udHJvbCA9IDxLIGV4dGVuZHMga2V5b2YgRGFtQ29udHJvbHM+KGtleTogSywgdmFsdWU6IERhbUNvbnRyb2xzW0tdKTogdm9pZCA9PiB7XG4gICAgYXVkaW8udW5sb2NrKCk7XG4gICAgc3RhdGUuY29udHJvbHNba2V5XSA9IHZhbHVlO1xuICAgIGlmIChrZXkgPT09ICdzcGlsbHdheUdhdGUnIHx8IGtleSA9PT0gJ3R1cmJpbmVJbnRha2UnKSB7XG4gICAgICBhdWRpby5wbGF5R2F0ZVNsaWRlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGF1ZGlvLnBsYXlDbGljaygpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCB1aSA9IG5ldyBIeWRyYXVsaWNzVUkoe1xuICAgIG9uU3RhcnRTY2VuYXJpbzogKGlkeCkgPT4gc3RhcnRTY2VuYXJpbyhpZHgpLFxuICAgIG9uQ29udHJvbENoYW5nZTogKGssIHYpID0+IHNldENvbnRyb2woaywgdiksXG4gICAgb25Ub2dnbGVQYXVzZTogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrKCk7XG4gICAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc3RhdGUuYWN0aXZlVHV0b3JpYWwpIHtcbiAgICAgICAgc3RhdGUucGF1c2VkID0gIXN0YXRlLnBhdXNlZDtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgYXVkaW8udW5sb2NrKCk7XG4gICAgICBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB1aS5zeW5jKHN0YXRlLCBhdWRpby5pc011dGVkKCkpO1xuICAgIH0sXG4gICAgb25SZXN0YXJ0OiAoKSA9PiBzdGFydFNjZW5hcmlvKHN0YXRlLnNjZW5hcmlvSW5kZXgpLFxuICAgIG9uTmV4dFNjZW5hcmlvOiAoKSA9PiBzdGFydFNjZW5hcmlvKE1hdGgubWluKFNDRU5BUklPUy5sZW5ndGggLSAxLCBzdGF0ZS5zY2VuYXJpb0luZGV4ICsgMSkpLFxuICAgIG9uUmV0dXJuVGl0bGU6ICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgc3RhdGUgPSBjcmVhdGVTaW1TdGF0ZSgwLCAndGl0bGUnKTtcbiAgICAgIHVpLnJlbmRlclNjZW5hcmlvQ2FyZHMoc2F2ZURhdGEpO1xuICAgICAgdWkuc3luYyhzdGF0ZSwgYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB9LFxuICAgIG9uRGlzbWlzc1R1dG9yaWFsOiAoKSA9PiB7XG4gICAgICBhdWRpby51bmxvY2soKTtcbiAgICAgIGF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgc3RhdGUuYWN0aXZlVHV0b3JpYWwgPSBudWxsO1xuICAgICAgc3RhdGUucGF1c2VkID0gZmFsc2U7XG4gICAgICB1aS5zeW5jKHN0YXRlLCBhdWRpby5pc011dGVkKCkpO1xuICAgIH0sXG4gIH0pO1xuXG4gIHVpLnJlbmRlclNjZW5hcmlvQ2FyZHMoc2F2ZURhdGEpO1xuICB1aS5zeW5jKHN0YXRlLCBhdWRpby5pc011dGVkKCkpO1xuXG4gIC8vIFVubG9jayBhdWRpbyBvbiBmaXJzdCBwb2ludGVyIG9yIGtleWJvYXJkIGdlc3R1cmUgYW55d2hlcmVcbiAgY29uc3QgdW5sb2NrT25jZSA9ICgpOiB2b2lkID0+IHtcbiAgICBhdWRpby51bmxvY2soKTtcbiAgfTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdW5sb2NrT25jZSwgeyBvbmNlOiB0cnVlIH0pO1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9ja09uY2UsIHsgb25jZTogdHJ1ZSB9KTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgZm9yIGRlc2t0b3AgYWNjZXNzaWJpbGl0eVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHN0YXJ0U2NlbmFyaW8oc2F2ZURhdGEudHV0b3JpYWxDb21wbGV0ZWQgPyBzYXZlRGF0YS51bmxvY2tlZFNjZW5hcmlvSW5kZXggOiAwKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICBpZiAoc3RhdGUuYWN0aXZlVHV0b3JpYWwgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzdGF0ZS5hY3RpdmVUdXRvcmlhbCA9IG51bGw7XG4gICAgICBzdGF0ZS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZS5rZXkgPT09ICcgJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc3RhdGUucGF1c2VkID0gIXN0YXRlLnBhdXNlZDtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdoJykge1xuICAgICAgc2V0Q29udHJvbCgnc2hvd0hlYXRtYXAnLCAhc3RhdGUuY29udHJvbHMuc2hvd0hlYXRtYXApO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3EnKSB7XG4gICAgICBzZXRDb250cm9sKCdzcGlsbHdheUdhdGUnLCBNYXRoLm1pbigxMDAsIHN0YXRlLmNvbnRyb2xzLnNwaWxsd2F5R2F0ZSArIDUpKTtcbiAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdhJykge1xuICAgICAgc2V0Q29udHJvbCgnc3BpbGx3YXlHYXRlJywgTWF0aC5tYXgoMCwgc3RhdGUuY29udHJvbHMuc3BpbGx3YXlHYXRlIC0gNSkpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3cnKSB7XG4gICAgICBzZXRDb250cm9sKCd0dXJiaW5lSW50YWtlJywgTWF0aC5taW4oMTAwLCBzdGF0ZS5jb250cm9scy50dXJiaW5lSW50YWtlICsgNSkpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3MnKSB7XG4gICAgICBzZXRDb250cm9sKCd0dXJiaW5lSW50YWtlJywgTWF0aC5tYXgoMCwgc3RhdGUuY29udHJvbHMudHVyYmluZUludGFrZSAtIDUpKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIFJlc3BvbnNpdmUgcmVzaXplXG4gIGNvbnN0IG9uUmVzaXplID0gKCk6IHZvaWQgPT4ge1xuICAgIHJlbmRlcmVyLnJlc2l6ZSgpO1xuICB9O1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgb25SZXNpemUpO1xuXG4gIC8vIEF1dG8tc2F2ZSBvbiB0YWIgY2xvc2UgLyBpbnRlcnZhbFxuICBjb25zdCB1bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiBzYXZlRGF0YSB9KSwge1xuICAgIGludGVydmFsTXM6IDE1MDAwLFxuICB9KTtcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2JlZm9yZXVubG9hZCcsICgpID0+IHVuc3Vic2NyaWJlQXV0b1NhdmUoKSk7XG5cbiAgY29uc3QgcHJvY2Vzc0V2ZW50cyA9IChldmVudHM6IFJldHVyblR5cGU8dHlwZW9mIHN0ZXBTaW11bGF0aW9uPik6IHZvaWQgPT4ge1xuICAgIGlmIChldmVudHMudHJpZ2dlckNyYWNrKSBhdWRpby5wbGF5Q3JhY2soKTtcbiAgICBlbHNlIGlmIChldmVudHMudHJpZ2dlckFsYXJtKSBhdWRpby5wbGF5QWxhcm0oKTtcbiAgICBpZiAoZXZlbnRzLmNvbXBsZXRlZFN0b3JtKSB7XG4gICAgICBhdWRpby5wbGF5RmFuZmFyZSgpO1xuICAgICAgcmVjb3JkU3Rvcm1Db21wbGV0aW9uKCk7XG4gICAgfSBlbHNlIGlmIChldmVudHMuZmFpbGVkU3Rvcm0pIHtcbiAgICAgIGF1ZGlvLnBsYXlDcmFjaygpO1xuICAgIH1cbiAgfTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBkZWJ1Zy9wbGF5dGVzdCBoYW5kbGVcbiAgY29uc3QgZ2FtZUhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHN0YXRlLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHN0YXRlLnNjb3JlLFxuICAgICAgICBsaXZlczogc3RhdGUuZGFtSW50ZWdyaXR5ID4gMCAmJiBzdGF0ZS50b3duU2FmZXR5ID4gMCA/IDEgOiAwLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBzY2VuYXJpb0luZGV4OiBzdGF0ZS5zY2VuYXJpb0luZGV4LFxuICAgICAgICAgIHdhdGVyRGVwdGg6IE51bWJlcihzdGF0ZS53YXRlckRlcHRoLnRvRml4ZWQoMikpLFxuICAgICAgICAgIGRvd25zdHJlYW1MZXZlbDogTnVtYmVyKHN0YXRlLmRvd25zdHJlYW1MZXZlbC50b0ZpeGVkKDIpKSxcbiAgICAgICAgICBkYW1JbnRlZ3JpdHk6IE1hdGgucm91bmQoc3RhdGUuZGFtSW50ZWdyaXR5KSxcbiAgICAgICAgICB0b3duU2FmZXR5OiBNYXRoLnJvdW5kKHN0YXRlLnRvd25TYWZldHkpLFxuICAgICAgICAgIHBvd2VyTVc6IE1hdGgucm91bmQoc3RhdGUucG93ZXJNVyksXG4gICAgICAgICAgZW5lcmd5TVdoOiBOdW1iZXIoc3RhdGUuZW5lcmd5TVdoLnRvRml4ZWQoMykpLFxuICAgICAgICAgIG1heFN0cmVzc1JhdGlvOiBOdW1iZXIoc3RhdGUubWF4U3RyZXNzUmF0aW8udG9GaXhlZCgzKSksXG4gICAgICAgICAgZWxhcHNlZDogTnVtYmVyKHN0YXRlLmVsYXBzZWQudG9GaXhlZCgyKSksXG4gICAgICAgICAgZHVyYXRpb246IHN0YXRlLnNjZW5hcmlvLmR1cmF0aW9uU2Vjb25kcyxcbiAgICAgICAgICBwYXVzZWQ6IHN0YXRlLnBhdXNlZCxcbiAgICAgICAgICBhY3RpdmVUdXRvcmlhbElkOiBzdGF0ZS5hY3RpdmVUdXRvcmlhbCA/IHN0YXRlLmFjdGl2ZVR1dG9yaWFsLmlkIDogbnVsbCxcbiAgICAgICAgfSxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4wNSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgZXYgPSBzdGVwU2ltdWxhdGlvbihzdGF0ZSwgZHQpO1xuICAgICAgICBpZiAoZXYuY29tcGxldGVkU3Rvcm0pIHJlY29yZFN0b3JtQ29tcGxldGlvbigpO1xuICAgICAgfVxuICAgICAgcmVuZGVyZXIucmVuZGVyKHN0YXRlLCAwLjAxNik7XG4gICAgICBkcmF3SHlkcm9ncmFwaCh1aS5nZXRIeWRyb2dyYXBoQ2FudmFzKCksIHN0YXRlKTtcbiAgICAgIHVpLnN5bmMoc3RhdGUsIGF1ZGlvLmlzTXV0ZWQoKSk7XG4gICAgfSxcbiAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgIHN0YXRlLnBhdXNlZCA9IHRydWU7XG4gICAgfSxcbiAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICBzdGF0ZS5wYXVzZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIHN0YXJ0U2NlbmFyaW8oaW5kZXggPSAwKTogdm9pZCB7XG4gICAgICBzdGFydFNjZW5hcmlvKGluZGV4KTtcbiAgICB9LFxuICAgIHNldENvbnRyb2w8SyBleHRlbmRzIGtleW9mIERhbUNvbnRyb2xzPihrZXk6IEssIHZhbHVlOiBEYW1Db250cm9sc1tLXSk6IHZvaWQge1xuICAgICAgc2V0Q29udHJvbChrZXksIHZhbHVlKTtcbiAgICAgIHVpLnN5bmMoc3RhdGUsIGF1ZGlvLmlzTXV0ZWQoKSk7XG4gICAgfSxcbiAgICBkaXNtaXNzVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgICBzdGF0ZS5hY3RpdmVUdXRvcmlhbCA9IG51bGw7XG4gICAgICBzdGF0ZS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIHVpLnN5bmMoc3RhdGUsIGF1ZGlvLmlzTXV0ZWQoKSk7XG4gICAgfSxcbiAgfTtcbiAgd2luZG93LmdhbWUgPSBnYW1lSGFuZGxlO1xuXG4gIC8vIE1haW4gNjBmcHMgYW5pbWF0aW9uIGxvb3BcbiAgbGV0IGxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIGNvbnN0IGZyYW1lID0gKG5vdzogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKG5vdyAtIGxhc3RUaW1lKSAvIDEwMDApKTtcbiAgICBsYXN0VGltZSA9IG5vdztcblxuICAgIGNvbnN0IGV2ZW50cyA9IHN0ZXBTaW11bGF0aW9uKHN0YXRlLCBkdCk7XG4gICAgcHJvY2Vzc0V2ZW50cyhldmVudHMpO1xuXG4gICAgY29uc3QgYWN0aXZlQXVkaW8gPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhc3RhdGUucGF1c2VkO1xuICAgIGF1ZGlvLnVwZGF0ZUFtYmllbnQoc3RhdGUuc3BpbGx3YXlGbG93TTNzLCBzdGF0ZS5wb3dlck1XLCBhY3RpdmVBdWRpbyk7XG5cbiAgICByZW5kZXJlci5yZW5kZXIoc3RhdGUsIGR0KTtcbiAgICBpZiAoc3RhdGUuc2NyZWVuICE9PSAndGl0bGUnKSB7XG4gICAgICBkcmF3SHlkcm9ncmFwaCh1aS5nZXRIeWRyb2dyYXBoQ2FudmFzKCksIHN0YXRlKTtcbiAgICB9XG4gICAgdWkuc3luYyhzdGF0ZSwgYXVkaW8uaXNNdXRlZCgpKTtcblxuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJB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
