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

  // src/audio/SignalEngine.ts
  function notchMagnitudeAt(f, f0, Q) {
    if (f <= 0 || f0 <= 0) return 1;
    const ratio = f / f0;
    const num = Math.abs(ratio - 1 / ratio);
    const den = Math.sqrt(num * num + 1 / (Q * Q));
    return den > 0 ? num / den : 1;
  }
  function lowPassMagnitudeAt(f, fc) {
    if (fc <= 0) return 0;
    const r = f / fc;
    return 1 / Math.sqrt(1 + Math.pow(r, 4));
  }
  function highPassMagnitudeAt(f, fc) {
    if (f <= 0) return 0;
    const r = fc / f;
    return 1 / Math.sqrt(1 + Math.pow(r, 4));
  }
  function combinedFilterGainAt(f, filters) {
    let g = 1;
    if (filters.notchEnabled) {
      g *= notchMagnitudeAt(f, filters.notchFreq, filters.notchQ);
    }
    if (filters.lowPassEnabled) {
      g *= lowPassMagnitudeAt(f, filters.lowPassFreq);
    }
    if (filters.highPassEnabled) {
      g *= highPassMagnitudeAt(f, filters.highPassFreq);
    }
    return g;
  }
  function ancResidualFactor(filters) {
    if (!filters.ancEnabled) return 1;
    const rad = filters.ancPhaseDeg * Math.PI / 180;
    const re = 1 + filters.ancGain * Math.cos(rad);
    const im = filters.ancGain * Math.sin(rad);
    return Math.sqrt(re * re + im * im);
  }
  function evaluateSignalMetrics(mission, filters, prevHoldProgress, dt) {
    const inf = mission.interference;
    const humFreq = inf.humFreq ?? 60;
    const humGain = combinedFilterGainAt(humFreq, filters);
    const humLevel = inf.hum60Hz * humGain;
    const hissSampleFreqs = [3200, 4200, 5400, 6800];
    let hissGainAvg = 0;
    for (const f of hissSampleFreqs) {
      hissGainAvg += combinedFilterGainAt(f, filters);
    }
    hissGainAvg /= hissSampleFreqs.length;
    const hissLevel = inf.highFreqHiss * hissGainAvg;
    const roarAnc = ancResidualFactor(filters);
    const roarFilter = 0.6 * combinedFilterGainAt(68, filters) + 0.4 * combinedFilterGainAt(108, filters);
    const roarLevel = Math.min(1.4, inf.cabinRoar * roarAnc * roarFilter);
    const initialNoisePower = inf.hum60Hz * inf.hum60Hz + inf.highFreqHiss * inf.highFreqHiss + inf.cabinRoar * inf.cabinRoar;
    const remainingNoisePower = humLevel * humLevel + hissLevel * hissLevel + roarLevel * roarLevel;
    const noiseRatio = initialNoisePower > 1e-4 ? Math.min(1.5, Math.sqrt(remainingNoisePower / initialNoisePower)) : 0;
    const noiseRemaining = Math.round(Math.min(100, noiseRatio * 100));
    const noiseReductionDb = initialNoisePower > 1e-4 ? Math.max(0, Math.min(36, -10 * Math.log10(Math.max(25e-5, remainingNoisePower / initialNoisePower)))) : 0;
    const [fLo, fHi] = mission.signalBandHz;
    let integritySum = 0;
    const samples = 8;
    for (let i = 0; i < samples; i++) {
      const t = i / (samples - 1);
      const freq = fLo * Math.pow(fHi / fLo, t);
      integritySum += combinedFilterGainAt(freq, filters);
    }
    let integrityFrac = integritySum / samples;
    if (filters.notchEnabled && filters.notchQ < 2.2) {
      integrityFrac *= 0.85 + 0.15 * (filters.notchQ / 2.2);
    }
    let ancSelfNoisePenalty = 0;
    if (filters.ancEnabled && inf.cabinRoar < 0.05) {
      ancSelfNoisePenalty = 0.25 * filters.ancGain;
    }
    const signalIntegrity = Math.round(Math.max(0, Math.min(100, integrityFrac * 100)));
    const overCutWarning = signalIntegrity < 68;
    const cleanFactor = Math.max(0, 1 - noiseRatio - ancSelfNoisePenalty);
    const clarityRaw = 100 * (0.65 * cleanFactor + 0.35 * integrityFrac);
    const clarity = Math.round(
      Math.max(0, Math.min(100, overCutWarning ? Math.min(clarityRaw, signalIntegrity * 0.9) : clarityRaw))
    );
    const meetsCriteria = clarity >= mission.passCriteria.minClarity && signalIntegrity >= mission.passCriteria.minIntegrity && noiseRemaining <= mission.passCriteria.maxNoiseRemaining && !overCutWarning;
    let holdProgress = prevHoldProgress;
    if (meetsCriteria) {
      holdProgress = Math.min(1, holdProgress + dt / 1.4);
    } else {
      holdProgress = Math.max(0, holdProgress - dt * 1.5);
    }
    return {
      clarity,
      signalIntegrity,
      noiseReductionDb: Math.round(noiseReductionDb * 10) / 10,
      noiseRemaining,
      humLevel,
      hissLevel,
      roarLevel,
      overCutWarning,
      missionPassed: holdProgress >= 1,
      holdProgress
    };
  }
  var SignalEngine = class {
    audio;
    isUnlocked = false;
    dspRunning = false;
    monitorGain = null;
    bgmStarted = false;
    // Real-time DSP nodes
    cleanOsc1 = null;
    cleanOsc2 = null;
    cleanGain = null;
    humOsc = null;
    humHarmonicOsc = null;
    humGain = null;
    hissSource = null;
    hissHPF = null;
    hissGain = null;
    roarOsc1 = null;
    roarOsc2 = null;
    roarGain = null;
    ancOsc1 = null;
    ancOsc2 = null;
    ancGainNode = null;
    ancDelayNode = null;
    // Player filters
    notchNode = null;
    lowPassNode = null;
    highPassNode = null;
    // Over-cut warning crackle/distortion node
    crackleSource = null;
    crackleGain = null;
    // Melody scheduler clock
    simTime = 0;
    lastNoteStep = -1;
    currentMission = null;
    currentFilters = null;
    currentMetrics = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.16,
        sfxVolume: 0.5,
        muteStorageKey: "fourier_noise_lab_muted"
      });
      void this.audio.load({
        bgm: "assets/audio/lab_ambience.mp3"
      });
    }
    unlockAndStart() {
      if (this.isUnlocked) {
        if (this.audio.context && this.audio.context.state === "suspended") {
          void this.audio.context.resume();
        }
        return;
      }
      this.audio.unlock();
      this.isUnlocked = true;
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.14, fadeMs: 1200 });
      }
      if (this.audio.context && this.audio.sfxGain && !this.dspRunning) {
        this.initDspGraph(this.audio.context, this.audio.sfxGain);
      }
    }
    initDspGraph(ctx, destination) {
      this.dspRunning = true;
      this.monitorGain = ctx.createGain();
      this.monitorGain.gain.value = 0.24;
      this.monitorGain.connect(destination);
      this.notchNode = ctx.createBiquadFilter();
      this.notchNode.type = "allpass";
      this.notchNode.frequency.value = 60;
      this.notchNode.Q.value = 6;
      this.lowPassNode = ctx.createBiquadFilter();
      this.lowPassNode.type = "allpass";
      this.lowPassNode.frequency.value = 8500;
      this.lowPassNode.Q.value = 0.707;
      this.highPassNode = ctx.createBiquadFilter();
      this.highPassNode.type = "allpass";
      this.highPassNode.frequency.value = 25;
      this.highPassNode.Q.value = 0.707;
      this.notchNode.connect(this.lowPassNode);
      this.lowPassNode.connect(this.highPassNode);
      this.highPassNode.connect(this.monitorGain);
      this.cleanGain = ctx.createGain();
      this.cleanGain.gain.value = 0.14;
      this.cleanOsc1 = ctx.createOscillator();
      this.cleanOsc1.type = "triangle";
      this.cleanOsc1.frequency.value = 261.63;
      this.cleanOsc2 = ctx.createOscillator();
      this.cleanOsc2.type = "sine";
      this.cleanOsc2.frequency.value = 523.25;
      const osc2SubGain = ctx.createGain();
      osc2SubGain.gain.value = 0.35;
      this.cleanOsc1.connect(this.cleanGain);
      this.cleanOsc2.connect(osc2SubGain);
      osc2SubGain.connect(this.cleanGain);
      this.cleanGain.connect(this.notchNode);
      this.cleanOsc1.start();
      this.cleanOsc2.start();
      this.humGain = ctx.createGain();
      this.humGain.gain.value = 0;
      this.humOsc = ctx.createOscillator();
      this.humOsc.type = "sine";
      this.humOsc.frequency.value = 60;
      this.humHarmonicOsc = ctx.createOscillator();
      this.humHarmonicOsc.type = "sine";
      this.humHarmonicOsc.frequency.value = 120;
      const humHarmGain = ctx.createGain();
      humHarmGain.gain.value = 0.18;
      this.humOsc.connect(this.humGain);
      this.humHarmonicOsc.connect(humHarmGain);
      humHarmGain.connect(this.humGain);
      this.humGain.connect(this.notchNode);
      this.humOsc.start();
      this.humHarmonicOsc.start();
      const noiseLen = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.hissSource = ctx.createBufferSource();
      this.hissSource.buffer = noiseBuffer;
      this.hissSource.loop = true;
      this.hissHPF = ctx.createBiquadFilter();
      this.hissHPF.type = "highpass";
      this.hissHPF.frequency.value = 2800;
      this.hissGain = ctx.createGain();
      this.hissGain.gain.value = 0;
      this.hissSource.connect(this.hissHPF);
      this.hissHPF.connect(this.hissGain);
      this.hissGain.connect(this.notchNode);
      this.hissSource.start();
      this.roarGain = ctx.createGain();
      this.roarGain.gain.value = 0;
      this.roarOsc1 = ctx.createOscillator();
      this.roarOsc1.type = "sawtooth";
      this.roarOsc1.frequency.value = 68;
      this.roarOsc2 = ctx.createOscillator();
      this.roarOsc2.type = "sine";
      this.roarOsc2.frequency.value = 108;
      const roarLPF = ctx.createBiquadFilter();
      roarLPF.type = "lowpass";
      roarLPF.frequency.value = 210;
      this.roarOsc1.connect(roarLPF);
      this.roarOsc2.connect(roarLPF);
      roarLPF.connect(this.roarGain);
      this.roarGain.connect(this.notchNode);
      this.roarOsc1.start();
      this.roarOsc2.start();
      this.ancGainNode = ctx.createGain();
      this.ancGainNode.gain.value = 0;
      this.ancDelayNode = ctx.createDelay(0.05);
      this.ancDelayNode.delayTime.value = 0;
      this.ancOsc1 = ctx.createOscillator();
      this.ancOsc1.type = "sine";
      this.ancOsc1.frequency.value = 68;
      this.ancOsc2 = ctx.createOscillator();
      this.ancOsc2.type = "sine";
      this.ancOsc2.frequency.value = 108;
      this.ancOsc1.connect(this.ancDelayNode);
      this.ancOsc2.connect(this.ancDelayNode);
      this.ancDelayNode.connect(this.ancGainNode);
      this.ancGainNode.connect(this.notchNode);
      this.ancOsc1.start();
      this.ancOsc2.start();
      const crackleBuffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const cData = crackleBuffer.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        const r = Math.random();
        cData[i] = r > 0.985 ? (Math.random() * 2 - 1) * 0.95 : (Math.random() * 2 - 1) * 0.12;
      }
      this.crackleSource = ctx.createBufferSource();
      this.crackleSource.buffer = crackleBuffer;
      this.crackleSource.loop = true;
      const crackleBPF = ctx.createBiquadFilter();
      crackleBPF.type = "bandpass";
      crackleBPF.frequency.value = 1400;
      crackleBPF.Q.value = 1.2;
      this.crackleGain = ctx.createGain();
      this.crackleGain.gain.value = 0;
      this.crackleSource.connect(crackleBPF);
      crackleBPF.connect(this.crackleGain);
      this.crackleGain.connect(this.monitorGain);
      this.crackleSource.start();
    }
    update(dt, mission, filters, metrics, isPlayingScreen) {
      this.simTime += dt;
      this.currentMission = mission;
      this.currentFilters = filters;
      this.currentMetrics = metrics;
      if (!this.dspRunning || !this.audio.context) return;
      const ctx = this.audio.context;
      const now = ctx.currentTime;
      const smooth = 0.04;
      const targetMonitor = isPlayingScreen && filters.signalMonitorOn ? 0.25 : 0;
      this.monitorGain?.gain.setTargetAtTime(targetMonitor, now, smooth);
      const noteStep = Math.floor(this.simTime * 2.2);
      if (noteStep !== this.lastNoteStep && this.cleanOsc1 && this.cleanOsc2) {
        this.lastNoteStep = noteStep;
        const scales = {
          studio_melody: [261.63, 293.66, 329.63, 392, 440, 392, 329.63, 293.66],
          sensor_chime: [440, 554.37, 659.25, 880, 659.25, 554.37],
          acoustic_pad: [220, 261.63, 329.63, 293.66, 246.94, 293.66],
          space_beacon: [329.63, 493.88, 659.25, 493.88, 392, 587.33],
          master_studio: [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 293.66]
        };
        const notes = scales[mission.signalType];
        const f1 = notes[noteStep % notes.length];
        this.cleanOsc1.frequency.setTargetAtTime(f1, now, 0.03);
        this.cleanOsc2.frequency.setTargetAtTime(f1 * 1.5, now, 0.03);
      }
      const inf = mission.interference;
      this.humGain?.gain.setTargetAtTime(inf.hum60Hz * 0.24, now, smooth);
      if (this.humOsc && inf.humFreq) {
        this.humOsc.frequency.setTargetAtTime(inf.humFreq, now, smooth);
      }
      this.hissGain?.gain.setTargetAtTime(inf.highFreqHiss * 0.16, now, smooth);
      const residualRoar = inf.cabinRoar * ancResidualFactor(filters);
      this.roarGain?.gain.setTargetAtTime(Math.min(0.32, residualRoar * 0.24), now, smooth);
      const ancMisuse = filters.ancEnabled && inf.cabinRoar < 0.05 ? filters.ancGain * 0.12 : 0;
      this.ancGainNode?.gain.setTargetAtTime(ancMisuse, now, smooth);
      if (this.notchNode) {
        this.notchNode.type = filters.notchEnabled ? "notch" : "allpass";
        this.notchNode.frequency.setTargetAtTime(filters.notchFreq, now, smooth);
        this.notchNode.Q.setTargetAtTime(filters.notchQ, now, smooth);
      }
      if (this.lowPassNode) {
        this.lowPassNode.type = filters.lowPassEnabled ? "lowpass" : "allpass";
        this.lowPassNode.frequency.setTargetAtTime(filters.lowPassFreq, now, smooth);
      }
      if (this.highPassNode) {
        this.highPassNode.type = filters.highPassEnabled ? "highpass" : "allpass";
        this.highPassNode.frequency.setTargetAtTime(filters.highPassFreq, now, smooth);
      }
      const crackleLevel = isPlayingScreen && metrics.overCutWarning ? Math.min(0.28, (68 - metrics.signalIntegrity) / 68 * 0.32 + 0.06) : 0;
      this.crackleGain?.gain.setTargetAtTime(crackleLevel, now, 0.05);
    }
    getSimTime() {
      return this.simTime;
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    // --- Procedural UI & Feedback SFX routed through audio.sfxGain ---
    playKnobTick(pitchRatio = 0.5) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520 + pitchRatio * 340, now);
      g.gain.setValueAtTime(0.05, now);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.025);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.03);
    }
    playSwitchClick(enabled) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(enabled ? 420 : 320, now);
      osc.frequency.exponentialRampToValueAtTime(enabled ? 780 : 190, now + 0.065);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(1e-3, now + 0.07);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.08);
    }
    playSuccessFanfare() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        const t0 = now + idx * 0.09;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(1e-3, t0);
        g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.42);
        osc.connect(g);
        g.connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.45);
      });
    }
    playPopupChime() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      [440, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        const t0 = now + idx * 0.07;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.09, t0);
        g.gain.exponentialRampToValueAtTime(1e-3, t0 + 0.2);
        osc.connect(g);
        g.connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.22);
      });
    }
  };

  // src/data/concepts.ts
  var CONCEPTS = {
    time_vs_freq: {
      id: "time_vs_freq",
      title: "Time Domain vs. Frequency Domain",
      subtitle: "Seeing the Hidden Recipe Inside Any Sound",
      keyTerm: "Fourier Transform (FFT)",
      plainDefinition: "Every messy sound is actually a recipe of pure musical waves (sine waves) stacked together. The Time view shows how loud the wave is moment-by-moment. The Frequency view runs a Fourier Transform to separate every pitch into glowing vertical spikes!",
      howItWorks: "Switch between TIME, FREQ, and DUAL views to compare them. In the Time view, background hum makes the smooth melody look wobbly. In the Frequency view, that exact hum stands out like a tall red tower at 60 Hz.",
      realWorldExample: "Audio engineers, song-recognition apps, medical ECG heart monitors, and voice assistants all use Fast Fourier Transforms (FFT) every millisecond to read hidden frequencies.",
      diagramType: "time_vs_freq"
    },
    notch_60hz: {
      id: "notch_60hz",
      title: "Notch Filters & The 60 Hz Power Hum",
      subtitle: "Surgical Frequency Removal",
      keyTerm: "Notch Filter & Q-Factor",
      plainDefinition: "A Notch Filter acts like precision acoustic tweezers: it removes one very specific frequency while leaving all the nearby musical notes untouched.",
      howItWorks: "Turn the Notch Frequency knob to 60 Hz to aim directly at the red hum spike. Use the Q (Width) knob to make the cut narrow and surgical\u2014if Q is too low (too wide), you will accidentally scoop out the warm melody too!",
      realWorldExample: "North American wall outlets alternate electricity at 60 cycles per second (60 Hz). Studio microphones and electric guitars pick up this hum through cables, so sound engineers use a 60 Hz notch filter to erase it cleanly.",
      diagramType: "notch_60hz"
    },
    low_high_pass: {
      id: "low_high_pass",
      title: "Low-Pass & High-Pass Filters",
      subtitle: "Keeping What Matters, Blocking the Edges",
      keyTerm: "Cutoff Frequency",
      plainDefinition: "A Low-Pass Filter lets low pitches pass through while blocking high-pitched static hiss. A High-Pass Filter does the opposite: it lets high pitches pass while blocking deep rumble.",
      howItWorks: "Watch the glowing filter curve on the Frequency scope! Lower the Low-Pass cutoff knob until the red high-frequency static hiss drops away\u2014but stop before you slice into the bright melody peaks, or the signal will crackle and sound muffled.",
      realWorldExample: "Weather sensors, Bluetooth calls, and baby monitors use low-pass and high-pass filters to block wind rumble and electronic radio hiss so voices and sensor chimes stay crystal clear.",
      diagramType: "low_high_pass"
    },
    anc_phase: {
      id: "anc_phase",
      title: "Phase Inversion & Active Noise Cancellation",
      subtitle: "Fighting Sound With Opposite Sound",
      keyTerm: "Destructive Interference (180\xB0 Phase)",
      plainDefinition: "When two identical waves meet completely upside-down (180\xB0 out of phase), the peak of one wave fills the valley of the other\u2014adding up to instant silence!",
      howItWorks: "Enable the ANC (Anti-Noise) switch and watch the cyan inverted wave appear on the Time scope. Dial the Phase knob to 180\xB0 and match the ANC Gain to 1.00 to cancel out the airplane cabin roar without touching the music!",
      realWorldExample: "Modern noise-canceling headphones have tiny outer microphones that listen to airplane engine roar and immediately play an upside-down anti-noise wave into your ears.",
      diagramType: "anc_phase"
    },
    overcut: {
      id: "overcut",
      title: "Signal Integrity & Over-Filtering",
      subtitle: "Why Surgical Precision Matters",
      keyTerm: "Signal Integrity",
      plainDefinition: "Removing noise is only half the job\u2014you also have to protect the real audio! If your filter cuts too deep into the music or sensor tones, the sound distorts and loses important information.",
      howItWorks: "Keep an eye on the Signal Integrity meter. If you hear crackling static fuzz and see the amber warning flash, widen your Low-Pass/High-Pass band or increase your Notch Q so the cut stays tight around the interference.",
      realWorldExample: "In radio astronomy and hospital monitors, over-filtering can accidentally erase a real discovery or a heartbeat signal, so engineers carefully balance noise removal against signal preservation.",
      diagramType: "overcut"
    }
  };
  var INTRO_TUTORIAL_STEPS = [
    {
      id: "step_views",
      title: "Step 1 of 4 \u2014 Explore Time & Frequency",
      instruction: "Look at the dual oscilloscopes! The top/left shows the live Time wave, and the rainbow spectrum shows Frequency (FFT). Tap the FREQ button to zoom in on the sharp red 60 Hz spike, or DUAL to see both.",
      targetSelector: "#view-mode-group",
      checkComplete: ({ viewMode }) => viewMode === "freq" || viewMode === "time"
    },
    {
      id: "step_notch_on",
      title: "Step 2 of 4 \u2014 Activate the Notch Filter",
      instruction: "That tall red tower at 60 Hz is electrical hum from studio power lines. Tap the NOTCH switch to turn on your surgical Notch Filter.",
      targetSelector: "#module-notch",
      checkComplete: ({ filters }) => filters.notchEnabled
    },
    {
      id: "step_notch_tune",
      title: "Step 3 of 4 \u2014 Tune to 60 Hz",
      instruction: "Drag the NOTCH FREQ knob (or tap the \u2212 / + buttons) until it hits ~60 Hz. Watch the sharp red peak flatten into clean background noise!",
      targetSelector: "#knob-notch-freq",
      checkComplete: ({ filters }) => filters.notchEnabled && Math.abs(filters.notchFreq - 60) <= 5
    },
    {
      id: "step_lock",
      title: "Step 4 of 4 \u2014 Lock Clean Signal",
      instruction: "Keep Signal Integrity high (adjust Notch Q around 6\u201312 so you don\u2019t over-cut the melody). Hold clarity above 85% to earn your first Digital Crest Certificate!",
      targetSelector: "#metrics-bar",
      checkComplete: ({ metrics }) => metrics.missionPassed
    }
  ];

  // src/data/missions.ts
  var MISSIONS = [
    {
      id: "studio_60hz_hum",
      number: 1,
      title: "Studio 60 Hz Power Hum",
      shortTitle: "M1: 60Hz Hum",
      realWorldContext: "Recording Studio \u2014 Microphone Cable Interference",
      briefing: "A school band\u2019s acoustic studio track has picked up a loud 60 Hz buzz from a nearby wall outlet. Spot the sharp red spike on the FFT spectrum and surgically notch it out!",
      objectiveSummary: "Enable Notch Filter, tune near 60 Hz, and keep Q narrow (\u2265 4) to protect the melody.",
      signalType: "studio_melody",
      signalBandHz: [210, 1400],
      interference: {
        hum60Hz: 0.92,
        highFreqHiss: 0,
        cabinRoar: 0,
        humFreq: 60
      },
      availableTools: {
        notch: true,
        lowPass: false,
        highPass: false,
        anc: false
      },
      introConceptIds: ["time_vs_freq", "notch_60hz"],
      passCriteria: {
        minClarity: 85,
        minIntegrity: 75,
        maxNoiseRemaining: 18
      },
      crestTitle: "Fourier Frequency Specialist",
      crestSkill: "FFT Spectral Diagnosis & 60 Hz Notch Filtering",
      crestBadgeColor: "#38bdf8",
      hint: "Turn ON the Notch switch, dial Notch Freq to 60 Hz, and set Q between 6 and 14 so the melody stays intact."
    },
    {
      id: "sensor_static_cleanup",
      number: 2,
      title: "Weather Sensor Static Cleanup",
      shortTitle: "M2: Static Hiss",
      realWorldContext: "Rooftop Weather Station \u2014 High-Frequency Radio Hiss",
      briefing: "A rooftop weather station\u2019s chime signal is buried under sharp high-frequency static hiss above 2,800 Hz. Engage the Low-Pass Filter to sweep away the hiss without muffling the chime!",
      objectiveSummary: "Enable Low-Pass Filter and lower the cutoff to ~1,400\u20132,400 Hz to clear the hiss.",
      signalType: "sensor_chime",
      signalBandHz: [320, 1150],
      interference: {
        hum60Hz: 0,
        highFreqHiss: 0.88,
        cabinRoar: 0
      },
      availableTools: {
        notch: true,
        lowPass: true,
        highPass: true,
        anc: false
      },
      introConceptIds: ["low_high_pass"],
      passCriteria: {
        minClarity: 84,
        minIntegrity: 75,
        maxNoiseRemaining: 20
      },
      crestTitle: "Bandpass Signal Architect",
      crestSkill: "Low-Pass & High-Pass Frequency Sculpting",
      crestBadgeColor: "#a855f7",
      hint: "Turn ON Low-Pass and roll the cutoff down to around 1,600\u20132,200 Hz. Don\u2019t go below 1,000 Hz or you\u2019ll over-cut the chime!"
    },
    {
      id: "cabin_roar_anc",
      number: 3,
      title: "Cabin Roar Active Noise Canceling",
      shortTitle: "M3: Cabin ANC",
      realWorldContext: "Passenger Airplane \u2014 Active Noise-Canceling Headphones",
      briefing: "Low-frequency engine roar is flooding a traveler\u2019s headphones. Instead of cutting the bass out of the music, fire an upside-down Anti-Noise wave (180\xB0 phase) to cancel the roar into silence!",
      objectiveSummary: "Enable ANC Phase-Inversion, align Phase to 180\xB0, and match ANC Gain near 1.00.",
      signalType: "acoustic_pad",
      signalBandHz: [180, 1800],
      interference: {
        hum60Hz: 0,
        highFreqHiss: 0,
        cabinRoar: 0.94
      },
      availableTools: {
        notch: true,
        lowPass: true,
        highPass: true,
        anc: true
      },
      introConceptIds: ["anc_phase"],
      passCriteria: {
        minClarity: 86,
        minIntegrity: 78,
        maxNoiseRemaining: 16
      },
      crestTitle: "Active Noise Cancellation Engineer",
      crestSkill: "Phase Inversion & Destructive Wave Interference",
      crestBadgeColor: "#22d3ee",
      hint: "Switch ON ANC Anti-Noise, dial Phase to 180\xB0, and set ANC Gain to 1.00. Watch the cyan wave mirror the roar in Time view!"
    },
    {
      id: "deep_space_telemetry",
      number: 4,
      title: "Dual-Threat Telemetry Rescue",
      shortTitle: "M4: Dual Filter",
      realWorldContext: "Observatory Dish \u2014 Power Hum + Solar Radio Static",
      briefing: "A clean observatory beacon is hit by BOTH a 60 Hz generator hum AND high-frequency solar static hiss! Combine a surgical Notch Filter with a Low-Pass Filter while keeping Signal Integrity high.",
      objectiveSummary: "Notch out 60 Hz hum AND roll off high-frequency hiss with Low-Pass without over-cutting.",
      signalType: "space_beacon",
      signalBandHz: [280, 1200],
      interference: {
        hum60Hz: 0.85,
        highFreqHiss: 0.82,
        cabinRoar: 0,
        humFreq: 60
      },
      availableTools: {
        notch: true,
        lowPass: true,
        highPass: true,
        anc: true
      },
      introConceptIds: ["overcut"],
      passCriteria: {
        minClarity: 85,
        minIntegrity: 74,
        maxNoiseRemaining: 18
      },
      crestTitle: "Spectral Restoration Specialist",
      crestSkill: "Multi-Stage Notch + Low-Pass Signal Cleanup",
      crestBadgeColor: "#f59e0b",
      hint: "Enable Notch at 60 Hz (Q ~ 8) AND enable Low-Pass around 1,700\u20132,200 Hz."
    },
    {
      id: "master_acoustic_lab",
      number: 5,
      title: "Master Acoustic Lab Challenge",
      shortTitle: "M5: Master Lab",
      realWorldContext: "Mobile Broadcast Van \u2014 Full-Spectrum Field Recording",
      briefing: "Final certification! A live broadcast feed from a mobile van has 60 Hz generator hum, high-frequency wireless static, AND engine cabin roar all at once. Deploy every tool in the lab!",
      objectiveSummary: "Combine 60 Hz Notch + Low-Pass Hiss Cut + 180\xB0 ANC Phase Inversion cleanly.",
      signalType: "master_studio",
      signalBandHz: [220, 1500],
      interference: {
        hum60Hz: 0.85,
        highFreqHiss: 0.78,
        cabinRoar: 0.88,
        humFreq: 60
      },
      availableTools: {
        notch: true,
        lowPass: true,
        highPass: true,
        anc: true
      },
      introConceptIds: [],
      passCriteria: {
        minClarity: 86,
        minIntegrity: 72,
        maxNoiseRemaining: 18
      },
      crestTitle: "Master Signal Processing Engineer",
      crestSkill: "Full-Spectrum Fourier Filtering & Active Noise Cancellation",
      crestBadgeColor: "#ec4899",
      hint: "Use all three: Notch at 60 Hz (Q ~ 8), Low-Pass around 1,900\u20132,400 Hz, and ANC at 180\xB0 / Gain 1.00!"
    }
  ];
  function createDefaultFilters() {
    return {
      notchEnabled: false,
      notchFreq: 140,
      notchQ: 6,
      lowPassEnabled: false,
      lowPassFreq: 8500,
      highPassEnabled: false,
      highPassFreq: 25,
      ancEnabled: false,
      ancPhaseDeg: 40,
      ancGain: 0.65,
      signalMonitorOn: true
    };
  }

  // src/render/OscilloscopeRenderer.ts
  var MIN_FREQ = 20;
  var MAX_FREQ = 1e4;
  var LOG_MIN = Math.log10(MIN_FREQ);
  var LOG_MAX = Math.log10(MAX_FREQ);
  function freqToNorm(f) {
    const clamped = Math.max(MIN_FREQ, Math.min(MAX_FREQ, f));
    return (Math.log10(clamped) - LOG_MIN) / (LOG_MAX - LOG_MIN);
  }
  function normToFreq(n) {
    const clamped = Math.max(0, Math.min(1, n));
    return Math.pow(10, LOG_MIN + clamped * (LOG_MAX - LOG_MIN));
  }
  function createRainbowGradient(ctx, x0, x1, alpha = 1) {
    const grad = ctx.createLinearGradient(x0, 0, x1, 0);
    grad.addColorStop(0, `rgba(67, 56, 202, ${alpha})`);
    grad.addColorStop(0.18, `rgba(37, 99, 235, ${alpha})`);
    grad.addColorStop(0.38, `rgba(6, 182, 212, ${alpha})`);
    grad.addColorStop(0.56, `rgba(16, 185, 129, ${alpha})`);
    grad.addColorStop(0.72, `rgba(245, 158, 11, ${alpha})`);
    grad.addColorStop(0.86, `rgba(236, 72, 153, ${alpha})`);
    grad.addColorStop(1, `rgba(192, 132, 252, ${alpha})`);
    return grad;
  }
  var OscilloscopeRenderer = class {
    canvas;
    ctx;
    width = 800;
    height = 400;
    dpr = 1;
    probe = { active: false, x: 0, y: 0 };
    onFreqInspect;
    lastFreqRect = { x: 0, y: 0, w: 0, h: 0 };
    constructor(canvas, onFreqInspect) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D oscilloscope canvas context");
      }
      this.ctx = ctx;
      this.onFreqInspect = onFreqInspect;
      this.bindPointerEvents();
    }
    bindPointerEvents() {
      const updateProbe = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.probe.x = e.clientX - rect.left;
        this.probe.y = e.clientY - rect.top;
        this.probe.active = true;
      };
      this.canvas.addEventListener("pointermove", updateProbe);
      this.canvas.addEventListener("pointerdown", (e) => {
        updateProbe(e);
        const fr = this.lastFreqRect;
        if (fr.w > 0 && this.probe.x >= fr.x && this.probe.x <= fr.x + fr.w && this.probe.y >= fr.y && this.probe.y <= fr.y + fr.h) {
          const norm = (this.probe.x - fr.x) / fr.w;
          const hz = Math.round(normToFreq(norm));
          this.onFreqInspect?.(hz);
        }
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.probe.active = false;
      });
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(180, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (this.canvas.width !== Math.floor(w * this.dpr) || this.canvas.height !== Math.floor(h * this.dpr)) {
        this.canvas.width = Math.floor(w * this.dpr);
        this.canvas.height = Math.floor(h * this.dpr);
      }
      this.width = w;
      this.height = h;
    }
    render(timeSec, viewMode, mission, filters, metrics) {
      const ctx = this.ctx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = "#060916";
      ctx.fillRect(0, 0, this.width, this.height);
      const pad = this.width < 520 ? 8 : 12;
      const gap = this.width < 520 ? 8 : 12;
      if (viewMode === "time") {
        this.lastFreqRect = { x: 0, y: 0, w: 0, h: 0 };
        this.drawTimeScope(
          ctx,
          pad,
          pad,
          this.width - pad * 2,
          this.height - pad * 2,
          timeSec,
          mission,
          filters,
          metrics
        );
      } else if (viewMode === "freq") {
        this.drawFreqScope(
          ctx,
          pad,
          pad,
          this.width - pad * 2,
          this.height - pad * 2,
          timeSec,
          mission,
          filters,
          metrics
        );
      } else {
        const isSideBySide = this.width >= 680;
        if (isSideBySide) {
          const panelW = (this.width - pad * 2 - gap) / 2;
          const panelH = this.height - pad * 2;
          this.drawTimeScope(ctx, pad, pad, panelW, panelH, timeSec, mission, filters, metrics);
          this.drawFreqScope(ctx, pad + panelW + gap, pad, panelW, panelH, timeSec, mission, filters, metrics);
        } else {
          const panelW = this.width - pad * 2;
          const panelH = (this.height - pad * 2 - gap) / 2;
          this.drawTimeScope(ctx, pad, pad, panelW, panelH, timeSec, mission, filters, metrics);
          this.drawFreqScope(ctx, pad, pad + panelH + gap, panelW, panelH, timeSec, mission, filters, metrics);
        }
      }
      ctx.restore();
    }
    drawPanelFrame(ctx, x, y, w, h, title, subtitle, accentColor) {
      const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
      bgGrad.addColorStop(0, "#0a1026");
      bgGrad.addColorStop(1, "#050814");
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fillStyle = bgGrad;
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = "rgba(99, 102, 241, 0.35)";
      ctx.stroke();
      const headerH = 26;
      ctx.fillStyle = "rgba(15, 23, 52, 0.85)";
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, w - 2, headerH, [9, 9, 0, 0]);
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(x + 13, y + headerH / 2 + 1, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = "#e2e8f0";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(title, x + 23, y + headerH / 2 + 1);
      if (w > 440) {
        ctx.font = '400 10px "Space Mono", monospace';
        ctx.fillStyle = "#94a3b8";
        ctx.textAlign = "right";
        ctx.fillText(subtitle, x + w - 10, y + headerH / 2 + 1);
      }
      ctx.restore();
      const mX = 10;
      const mBottom = 22;
      return {
        innerX: x + mX,
        innerY: y + headerH + 6,
        innerW: Math.max(40, w - mX * 2),
        innerH: Math.max(40, h - headerH - mBottom - 6)
      };
    }
    drawTimeScope(ctx, x, y, w, h, timeSec, mission, filters, metrics) {
      const inner = this.drawPanelFrame(
        ctx,
        x,
        y,
        w,
        h,
        "TIME DOMAIN \u2014 OSCILLOSCOPE",
        "Amplitude vs. Time (ms)",
        metrics.overCutWarning ? "#f59e0b" : "#22d3ee"
      );
      ctx.save();
      ctx.beginPath();
      ctx.rect(inner.innerX, inner.innerY, inner.innerW, inner.innerH);
      ctx.clip();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.11)";
      ctx.lineWidth = 1;
      const cols = 8;
      const rows = 4;
      for (let c = 1; c < cols; c++) {
        const gx = inner.innerX + inner.innerW * c / cols;
        ctx.beginPath();
        ctx.moveTo(gx, inner.innerY);
        ctx.lineTo(gx, inner.innerY + inner.innerH);
        ctx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        const gy = inner.innerY + inner.innerH * r / rows;
        ctx.beginPath();
        ctx.moveTo(inner.innerX, gy);
        ctx.lineTo(inner.innerX + inner.innerW, gy);
        ctx.stroke();
      }
      const midY = inner.innerY + inner.innerH * 0.5;
      const ampScale = inner.innerH * 0.38;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(inner.innerX, midY);
      ctx.lineTo(inner.innerX + inner.innerW, midY);
      ctx.stroke();
      ctx.setLineDash([]);
      const samples = Math.min(260, Math.max(120, Math.floor(inner.innerW / 2)));
      const inf = mission.interference;
      const integrityFactor = metrics.signalIntegrity / 100;
      const humFreq = inf.humFreq ?? 60;
      const ancPhaseRad = filters.ancPhaseDeg * Math.PI / 180;
      const cleanWave = (t) => {
        const mod = 0.85 + 0.15 * Math.sin(timeSec * 3.1);
        const baseFreq = mission.signalType === "sensor_chime" ? 380 : 250;
        return mod * (0.55 * Math.sin(2 * Math.PI * baseFreq * t + timeSec * 7.5) + 0.25 * Math.sin(2 * Math.PI * (baseFreq * 1.5) * t + timeSec * 11.2) + 0.12 * Math.sin(2 * Math.PI * (baseFreq * 2) * t + timeSec * 5.4));
      };
      const roarWave = (t) => {
        return 0.72 * Math.sin(2 * Math.PI * 68 * t + timeSec * 12) + 0.28 * Math.sin(2 * Math.PI * 108 * t + timeSec * 16);
      };
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const px = inner.innerX + u * inner.innerW;
        const t = u * 0.042;
        const raw = cleanWave(t) * 0.55 + inf.hum60Hz * 0.52 * Math.sin(2 * Math.PI * humFreq * t + timeSec * 18) + inf.cabinRoar * 0.52 * roarWave(t) + inf.highFreqHiss * 0.28 * Math.sin(2 * Math.PI * 1850 * t + i * 2.7 + timeSec * 90);
        const py = midY - raw * ampScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = "rgba(244, 63, 94, 0.24)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      if (filters.ancEnabled) {
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const px = inner.innerX + u * inner.innerW;
          const t = u * 0.042;
          const antiRoar = filters.ancGain * 0.52 * (0.72 * Math.sin(2 * Math.PI * 68 * t + timeSec * 12 + ancPhaseRad) + 0.28 * Math.sin(2 * Math.PI * 108 * t + timeSec * 16 + ancPhaseRad));
          const py = midY - antiRoar * ampScale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = "rgba(56, 189, 248, 0.78)";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const px = inner.innerX + u * inner.innerW;
        const t = u * 0.042;
        const cleanPart = cleanWave(t) * 0.58 * Math.max(0.18, integrityFactor);
        const humPart = metrics.humLevel * 0.52 * Math.sin(2 * Math.PI * humFreq * t + timeSec * 18);
        const roarPart = metrics.roarLevel * 0.52 * roarWave(t);
        const hissPart = metrics.hissLevel * 0.3 * Math.sin(2 * Math.PI * 1950 * t + i * 3.1 + timeSec * 110);
        const overCutJitter = metrics.overCutWarning ? Math.sin(i * 19.3 + timeSec * 85) * 0.18 : 0;
        const outVal = Math.max(-1.15, Math.min(1.15, cleanPart + humPart + roarPart + hissPart + overCutJitter));
        const py = midY - outVal * ampScale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      const waveStroke = metrics.overCutWarning ? "#f59e0b" : metrics.clarity >= mission.passCriteria.minClarity ? "#34d399" : "#38bdf8";
      ctx.shadowColor = waveStroke;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = waveStroke;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
      ctx.save();
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = "#94a3b8";
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.fillText("0 ms", inner.innerX, inner.innerY + inner.innerH + 5);
      ctx.textAlign = "center";
      ctx.fillText("21 ms", inner.innerX + inner.innerW * 0.5, inner.innerY + inner.innerH + 5);
      ctx.textAlign = "right";
      ctx.fillText("42 ms", inner.innerX + inner.innerW, inner.innerY + inner.innerH + 5);
      ctx.textAlign = "right";
      ctx.font = '600 10px "Chakra Petch", sans-serif';
      ctx.fillStyle = waveStroke;
      ctx.fillText("\u2014 CLEANED OUTPUT", inner.innerX + inner.innerW - 4, inner.innerY + 4);
      if (filters.ancEnabled) {
        ctx.fillStyle = "#38bdf8";
        ctx.fillText("--- ANTI-NOISE WAVE", inner.innerX + inner.innerW - 4, inner.innerY + 18);
      }
      ctx.restore();
    }
    drawFreqScope(ctx, x, y, w, h, timeSec, mission, filters, metrics) {
      const inner = this.drawPanelFrame(
        ctx,
        x,
        y,
        w,
        h,
        "FREQUENCY DOMAIN \u2014 FFT SPECTRUM",
        "20 Hz \u2192 10 kHz (Log Scale)",
        "#a855f7"
      );
      this.lastFreqRect = {
        x: inner.innerX,
        y: inner.innerY,
        w: inner.innerW,
        h: inner.innerH
      };
      ctx.save();
      ctx.beginPath();
      ctx.rect(inner.innerX, inner.innerY, inner.innerW, inner.innerH);
      ctx.clip();
      const gridFreqs = [30, 60, 120, 250, 500, 1e3, 2e3, 4e3, 8e3];
      ctx.strokeStyle = "rgba(139, 92, 246, 0.14)";
      ctx.lineWidth = 1;
      for (const f of gridFreqs) {
        const gx = inner.innerX + freqToNorm(f) * inner.innerW;
        ctx.beginPath();
        ctx.moveTo(gx, inner.innerY);
        ctx.lineTo(gx, inner.innerY + inner.innerH);
        ctx.stroke();
      }
      for (let r = 1; r <= 3; r++) {
        const gy = inner.innerY + inner.innerH * r / 4;
        ctx.beginPath();
        ctx.moveTo(inner.innerX, gy);
        ctx.lineTo(inner.innerX + inner.innerW, gy);
        ctx.stroke();
      }
      const [sigLo, sigHi] = mission.signalBandHz;
      const bandX0 = inner.innerX + freqToNorm(sigLo) * inner.innerW;
      const bandX1 = inner.innerX + freqToNorm(sigHi) * inner.innerW;
      ctx.fillStyle = "rgba(16, 185, 129, 0.06)";
      ctx.fillRect(bandX0, inner.innerY, Math.max(4, bandX1 - bandX0), inner.innerH);
      const bins = Math.min(128, Math.max(64, Math.floor(inner.innerW / 4.2)));
      const barW = inner.innerW / bins;
      const rainbowFill = createRainbowGradient(ctx, inner.innerX, inner.innerX + inner.innerW, 0.92);
      const rainbowGlow = createRainbowGradient(ctx, inner.innerX, inner.innerX + inner.innerW, 0.25);
      const inf = mission.interference;
      const humFreq = inf.humFreq ?? 60;
      const ancResid = ancResidualFactor(filters);
      const activeNote = 260 + 95 * Math.sin(timeSec * 1.9);
      const signalPeaks = mission.signalType === "sensor_chime" ? [
        { f: 440, a: 0.62 },
        { f: 660, a: 0.56 },
        { f: 880, a: 0.5 },
        { f: 1050, a: 0.34 }
      ] : [
        { f: activeNote, a: 0.62 },
        { f: activeNote * 1.5, a: 0.48 },
        { f: activeNote * 2, a: 0.38 },
        { f: activeNote * 3, a: 0.24 }
      ];
      for (let i = 0; i < bins; i++) {
        const u = (i + 0.5) / bins;
        const f = normToFreq(u);
        const gain = combinedFilterGainAt(f, filters);
        const noiseFloor = 0.045 + 0.025 * Math.sin(i * 1.9 + timeSec * 12);
        let cleanEnergy = 0;
        for (const pk of signalPeaks) {
          const octDist = Math.abs(Math.log2(f / pk.f));
          if (octDist < 0.35) {
            cleanEnergy += pk.a * Math.exp(-(octDist * octDist) / 0.012);
          }
        }
        cleanEnergy *= gain;
        let redEnergy = 0;
        if (inf.hum60Hz > 0.01) {
          const humOct = Math.abs(Math.log2(f / humFreq));
          const humPeak = inf.hum60Hz * 0.96 * Math.exp(-(humOct * humOct) / 22e-4) * gain;
          const humHarm = inf.hum60Hz * 0.24 * Math.exp(-Math.pow(Math.log2(f / (humFreq * 2)), 2) / 3e-3) * gain;
          redEnergy += humPeak + humHarm;
        }
        if (inf.highFreqHiss > 0.01 && f > 2200) {
          const ramp = Math.min(1, (f - 2200) / 1100);
          const flicker = 0.65 + 0.35 * Math.abs(Math.sin(i * 4.7 + timeSec * 28));
          redEnergy += inf.highFreqHiss * 0.68 * ramp * flicker * gain;
        }
        if (inf.cabinRoar > 0.01) {
          const roar1 = Math.exp(-Math.pow(Math.log2(f / 68), 2) / 0.045);
          const roar2 = Math.exp(-Math.pow(Math.log2(f / 108), 2) / 0.04);
          const roarAmp = inf.cabinRoar * 0.85 * Math.min(1.2, ancResid) * gain;
          redEnergy += roarAmp * (0.75 * roar1 + 0.45 * roar2);
        }
        const totalAmp = Math.min(0.98, noiseFloor + cleanEnergy + redEnergy);
        const bx = inner.innerX + i * barW;
        const bh = totalAmp * inner.innerH * 0.92;
        const by = inner.innerY + inner.innerH - bh;
        ctx.fillStyle = rainbowGlow;
        ctx.fillRect(bx, by - 3, Math.max(1.5, barW - 1.2), bh + 3);
        if (redEnergy > 0.14 && redEnergy > cleanEnergy * 0.9) {
          const redGrad = ctx.createLinearGradient(0, by, 0, inner.innerY + inner.innerH);
          redGrad.addColorStop(0, "#ff2e55");
          redGrad.addColorStop(0.65, "#ef4444");
          redGrad.addColorStop(1, "#7f1d1d");
          ctx.fillStyle = redGrad;
        } else {
          ctx.fillStyle = rainbowFill;
        }
        ctx.fillRect(bx, by, Math.max(1.5, barW - 1.2), bh);
        ctx.fillStyle = redEnergy > 0.18 ? "#fecdd3" : "#f8fafc";
        ctx.fillRect(bx, by, Math.max(1.5, barW - 1.2), 2);
      }
      const anyFilter = filters.notchEnabled || filters.lowPassEnabled || filters.highPassEnabled;
      if (anyFilter) {
        ctx.beginPath();
        const curvePts = 140;
        for (let i = 0; i <= curvePts; i++) {
          const u = i / curvePts;
          const f = normToFreq(u);
          const g = combinedFilterGainAt(f, filters);
          const px = inner.innerX + u * inner.innerW;
          const py = inner.innerY + inner.innerH * (0.14 + (1 - g) * 0.78);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = "rgba(250, 204, 21, 0.92)";
        ctx.lineWidth = 2;
        ctx.shadowColor = "rgba(250, 204, 21, 0.6)";
        ctx.shadowBlur = 6;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      if (inf.hum60Hz > 0.1 && metrics.humLevel > 0.18) {
        const hx = inner.innerX + freqToNorm(humFreq) * inner.innerW;
        ctx.fillStyle = "rgba(239, 68, 68, 0.92)";
        ctx.fillText(`\u25BC ${humFreq} Hz HUM`, Math.max(inner.innerX + 42, hx), inner.innerY + 5);
      }
      if (inf.highFreqHiss > 0.1 && metrics.hissLevel > 0.2) {
        const sx = inner.innerX + freqToNorm(4800) * inner.innerW;
        ctx.fillStyle = "rgba(248, 113, 113, 0.92)";
        ctx.fillText("\u25BC STATIC HISS", Math.min(inner.innerX + inner.innerW - 44, sx), inner.innerY + 5);
      }
      if (inf.cabinRoar > 0.1 && metrics.roarLevel > 0.22) {
        const rx = inner.innerX + freqToNorm(85) * inner.innerW;
        ctx.fillStyle = "rgba(251, 146, 60, 0.95)";
        ctx.fillText("\u25BC CABIN ROAR", Math.max(inner.innerX + 46, rx), inner.innerY + 19);
      }
      if (this.probe.active && this.probe.x >= inner.innerX && this.probe.x <= inner.innerX + inner.innerW && this.probe.y >= inner.innerY && this.probe.y <= inner.innerY + inner.innerH) {
        const norm = (this.probe.x - inner.innerX) / inner.innerW;
        const hz = Math.round(normToFreq(norm));
        const label = hz >= 1e3 ? `${(hz / 1e3).toFixed(1)} kHz` : `${hz} Hz`;
        ctx.strokeStyle = "rgba(226, 232, 240, 0.55)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(this.probe.x, inner.innerY);
        ctx.lineTo(this.probe.x, inner.innerY + inner.innerH);
        ctx.stroke();
        ctx.setLineDash([]);
        const tagW = 58;
        const tagX = Math.min(inner.innerX + inner.innerW - tagW - 4, Math.max(inner.innerX + 4, this.probe.x - tagW / 2));
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.8)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(tagX, inner.innerY + inner.innerH - 22, tagW, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, tagX + tagW / 2, inner.innerY + inner.innerH - 13);
      }
      ctx.restore();
      ctx.save();
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillStyle = "#94a3b8";
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      const labelFreqs = inner.innerW < 340 ? [60, 250, 1e3, 4e3] : [30, 60, 150, 500, 1e3, 3e3, 8e3];
      for (const f of labelFreqs) {
        const lx = inner.innerX + freqToNorm(f) * inner.innerW;
        const text = f >= 1e3 ? `${f / 1e3}k` : `${f}`;
        ctx.fillStyle = f === 60 ? "#fca5a5" : "#94a3b8";
        ctx.fillText(text, lx, inner.innerY + inner.innerH + 5);
      }
      ctx.restore();
    }
  };

  // src/ui/Modals.ts
  function renderConceptDiagramSvg(type) {
    switch (type) {
      case "time_vs_freq":
        return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="148" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <text x="12" y="18" fill="#38bdf8" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">TIME WAVE</text>
          <path d="M12 48 Q24 22 36 48 T60 48 T84 48 T108 48 T136 48" fill="none" stroke="#38bdf8" stroke-width="2.2"/>
          <text x="155" y="45" fill="#94a3b8" font-size="14" font-weight="700">\u2192</text>
          <rect x="170" y="2" width="148" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <text x="180" y="18" fill="#c084fc" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">FFT FREQUENCY</text>
          <rect x="188" y="24" width="8" height="46" rx="2" fill="#ef4444"/>
          <text x="182" y="76" fill="#fca5a5" font-size="8" font-family="Space Mono, monospace">60Hz</text>
          <rect x="218" y="38" width="10" height="32" rx="2" fill="#06b6d4"/>
          <rect x="242" y="44" width="10" height="26" rx="2" fill="#10b981"/>
          <rect x="266" y="50" width="10" height="20" rx="2" fill="#a855f7"/>
        </svg>`;
      case "notch_60hz":
        return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="316" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <rect x="78" y="20" width="10" height="50" rx="2" fill="rgba(239,68,68,0.35)" stroke="#ef4444" stroke-dasharray="3 2"/>
          <path d="M18 28 L64 28 Q83 72 102 28 L302 28" fill="none" stroke="#facc15" stroke-width="2.5"/>
          <rect x="150" y="36" width="14" height="34" rx="2" fill="#22d3ee"/>
          <rect x="195" y="42" width="14" height="28" rx="2" fill="#10b981"/>
          <text x="83" y="15" text-anchor="middle" fill="#facc15" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">NOTCH DIP @ 60 Hz</text>
          <text x="235" y="20" fill="#34d399" font-size="9" font-family="Chakra Petch, sans-serif">MELODY UNTOUCHED \u2713</text>
        </svg>`;
      case "low_high_pass":
        return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="316" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <rect x="46" y="34" width="14" height="36" rx="2" fill="#38bdf8"/>
          <rect x="86" y="40" width="14" height="30" rx="2" fill="#10b981"/>
          <rect x="220" y="46" width="8" height="24" rx="2" fill="rgba(239,68,68,0.4)"/>
          <rect x="242" y="42" width="8" height="28" rx="2" fill="rgba(239,68,68,0.4)"/>
          <rect x="264" y="48" width="8" height="22" rx="2" fill="rgba(239,68,68,0.4)"/>
          <path d="M18 24 L175 24 Q205 24 225 68 L302 68" fill="none" stroke="#a855f7" stroke-width="2.5"/>
          <text x="95" y="16" text-anchor="middle" fill="#34d399" font-size="9" font-family="Chakra Petch, sans-serif" font-weight="700">LOWS PASS \u2713</text>
          <text x="256" y="16" text-anchor="middle" fill="#fca5a5" font-size="9" font-family="Chakra Petch, sans-serif" font-weight="700">HISS BLOCKED \u2715</text>
        </svg>`;
      case "anc_phase":
        return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="316" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <path d="M18 42 Q48 12 78 42 T138 42" fill="none" stroke="#f97316" stroke-width="2.2"/>
          <path d="M18 42 Q48 72 78 42 T138 42" fill="none" stroke="#22d3ee" stroke-width="2.2" stroke-dasharray="4 3"/>
          <text x="158" y="46" fill="#e2e8f0" font-size="14" font-weight="700">=</text>
          <line x1="184" y1="42" x2="298" y2="42" stroke="#34d399" stroke-width="3"/>
          <text x="78" y="16" text-anchor="middle" fill="#fb923c" font-size="9" font-family="Chakra Petch, sans-serif">NOISE + 180\xB0 ANTI-NOISE</text>
          <text x="242" y="28" text-anchor="middle" fill="#34d399" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">INSTANT SILENCE!</text>
        </svg>`;
      case "overcut":
      default:
        return `
        <svg viewBox="0 0 320 82" class="concept-svg" aria-hidden="true">
          <rect x="2" y="2" width="316" height="78" rx="8" fill="#091025" stroke="#334155"/>
          <rect x="90" y="26" width="18" height="44" rx="2" fill="#34d399"/>
          <rect x="135" y="34" width="18" height="36" rx="2" fill="#22d3ee"/>
          <path d="M18 65 L82 65 L120 22 L170 22 L210 65 L302 65" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="5 3"/>
          <text x="160" y="15" text-anchor="middle" fill="#fbbf24" font-size="10" font-family="Chakra Petch, sans-serif" font-weight="700">KEEP SIGNAL BAND SAFE (\u2265 75% INTEGRITY)</text>
        </svg>`;
    }
  }
  var ModalManager = class {
    root;
    conceptQueue = [];
    activeConcept = null;
    isOpen = false;
    certificateOpen = false;
    onModalChange;
    constructor(container, onModalChange) {
      this.root = document.createElement("div");
      this.root.id = "modal-layer";
      this.root.className = "modal-layer hidden";
      container.appendChild(this.root);
      this.onModalChange = onModalChange;
    }
    isConceptOpen() {
      return this.isOpen && !this.certificateOpen;
    }
    isCertificateOpen() {
      return this.certificateOpen;
    }
    queueConcepts(conceptIds) {
      for (const id of conceptIds) {
        const card = CONCEPTS[id];
        if (card && !this.conceptQueue.some((c) => c.id === id) && this.activeConcept?.id !== id) {
          this.conceptQueue.push(card);
        }
      }
      if (!this.isOpen && this.conceptQueue.length > 0) {
        this.showNextConcept();
      }
    }
    showNextConcept() {
      const next = this.conceptQueue.shift();
      if (!next) {
        this.closeAll();
        return;
      }
      this.activeConcept = next;
      this.isOpen = true;
      this.certificateOpen = false;
      this.root.classList.remove("hidden");
      const remainingCount = this.conceptQueue.length;
      const btnLabel = remainingCount > 0 ? "Next Concept \u2192" : "Got It \u2014 Back to Lab";
      this.root.innerHTML = `
      <div class="modal-card concept-modal" role="dialog" aria-modal="true" aria-labelledby="concept-title">
        <div class="modal-eyebrow">NEW ENGINEERING CONCEPT \u2022 ${next.keyTerm}</div>
        <h2 id="concept-title" class="modal-title">${next.title}</h2>
        <div class="modal-subtitle">${next.subtitle}</div>
        <div class="concept-diagram-wrap">
          ${renderConceptDiagramSvg(next.diagramType)}
        </div>
        <div class="concept-blocks">
          <div class="concept-block">
            <div class="concept-block-label">Plain-English Idea</div>
            <p>${next.plainDefinition}</p>
          </div>
          <div class="concept-block">
            <div class="concept-block-label">In the Lab</div>
            <p>${next.howItWorks}</p>
          </div>
          <div class="concept-block real-world">
            <div class="concept-block-label">Real-World Connection</div>
            <p>${next.realWorldExample}</p>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="concept-continue-btn">${btnLabel}</button>
        </div>
      </div>
    `;
      this.root.querySelector("#concept-continue-btn")?.addEventListener("click", () => {
        this.showNextConcept();
      });
      this.onModalChange();
    }
    showGlossary() {
      this.isOpen = true;
      this.certificateOpen = false;
      this.activeConcept = null;
      this.root.classList.remove("hidden");
      const cardsHtml = Object.values(CONCEPTS).map(
        (c) => `
        <div class="glossary-item">
          <div class="glossary-term">${c.keyTerm} \u2014 <span>${c.title}</span></div>
          <p class="glossary-def">${c.plainDefinition}</p>
          <p class="glossary-rw"><strong>Real World:</strong> ${c.realWorldExample}</p>
        </div>`
      ).join("");
      this.root.innerHTML = `
      <div class="modal-card glossary-modal" role="dialog" aria-modal="true">
        <div class="modal-eyebrow">K\u201312 SIGNAL PROCESSING REFERENCE</div>
        <h2 class="modal-title">Lab Engineering Glossary</h2>
        <div class="glossary-list">${cardsHtml}</div>
        <div class="modal-actions">
          <button type="button" class="btn-primary" id="glossary-close-btn">Close Glossary</button>
        </div>
      </div>
    `;
      this.root.querySelector("#glossary-close-btn")?.addEventListener("click", () => this.closeAll());
      this.onModalChange();
    }
    showCertificate(mission, metrics, hasNextMission, onNextMission) {
      this.isOpen = true;
      this.certificateOpen = true;
      this.activeConcept = null;
      this.conceptQueue = [];
      this.root.classList.remove("hidden");
      const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
      this.root.innerHTML = `
      <div class="modal-card certificate-modal" role="dialog" aria-modal="true" aria-labelledby="cert-title">
        <div class="cert-frame" style="--crest-accent: ${mission.crestBadgeColor}">
          <div class="cert-header-tag">FOURIER NOISE LAB \u2022 OFFICIAL DIGITAL CREST</div>
          <div class="cert-badge-row">
            <img src="assets/crest_badge.png" alt="Digital Engineering Crest Badge" class="cert-badge-img" />
            <div class="cert-title-col">
              <div class="cert-award-label">CERTIFIED SIGNAL ENGINEER</div>
              <h2 id="cert-title" class="cert-crest-title">${mission.crestTitle}</h2>
              <div class="cert-mission-name">Mission ${mission.number}: ${mission.title}</div>
            </div>
          </div>

          <div class="cert-skill-box">
            <div class="cert-skill-label">REAL-WORLD SKILL MASTERED</div>
            <div class="cert-skill-val">${mission.crestSkill}</div>
            <div class="cert-context">${mission.realWorldContext}</div>
          </div>

          <div class="cert-stats-grid">
            <div class="cert-stat">
              <span class="cert-stat-label">Signal Clarity</span>
              <span class="cert-stat-value">${metrics.clarity}%</span>
            </div>
            <div class="cert-stat">
              <span class="cert-stat-label">Noise Cut</span>
              <span class="cert-stat-value">-${metrics.noiseReductionDb.toFixed(1)} dB</span>
            </div>
            <div class="cert-stat">
              <span class="cert-stat-label">Signal Integrity</span>
              <span class="cert-stat-value">${metrics.signalIntegrity}%</span>
            </div>
            <div class="cert-stat">
              <span class="cert-stat-label">Certified On</span>
              <span class="cert-stat-value cert-date">${dateStr}</span>
            </div>
          </div>
        </div>

        <div class="modal-actions cert-actions">
          <button type="button" class="btn-secondary" id="cert-print-btn">Print / Save Crest</button>
          <button type="button" class="btn-secondary" id="cert-stay-btn">Keep Experimenting</button>
          ${hasNextMission ? '<button type="button" class="btn-primary" id="cert-next-btn">Next Lab Mission \u2192</button>' : '<button type="button" class="btn-primary" id="cert-next-btn">Lab Complete! Replay</button>'}
        </div>
      </div>
    `;
      this.root.querySelector("#cert-print-btn")?.addEventListener("click", () => {
        window.print();
      });
      this.root.querySelector("#cert-stay-btn")?.addEventListener("click", () => {
        this.closeAll();
      });
      this.root.querySelector("#cert-next-btn")?.addEventListener("click", () => {
        this.closeAll();
        onNextMission();
      });
      this.onModalChange();
    }
    closeAll() {
      this.isOpen = false;
      this.certificateOpen = false;
      this.activeConcept = null;
      this.conceptQueue = [];
      this.root.classList.add("hidden");
      this.root.innerHTML = "";
      this.onModalChange();
    }
  };

  // src/ui/RotaryKnob.ts
  var RotaryKnob = class {
    el;
    opts;
    value;
    dialGroup;
    arcPath;
    valueEl;
    dragging = false;
    startY = 0;
    startX = 0;
    startNorm = 0;
    lastTickBucket = -1;
    constructor(opts) {
      this.opts = opts;
      this.value = opts.value;
      this.el = document.createElement("div");
      this.el.className = "rotary-knob";
      this.el.id = opts.id;
      const labelEl = document.createElement("div");
      labelEl.className = "knob-label";
      labelEl.textContent = opts.label;
      const dialWrap = document.createElement("div");
      dialWrap.className = "knob-dial-wrap";
      dialWrap.tabIndex = 0;
      dialWrap.setAttribute("role", "slider");
      dialWrap.setAttribute("aria-label", opts.label);
      dialWrap.setAttribute("aria-valuemin", String(opts.min));
      dialWrap.setAttribute("aria-valuemax", String(opts.max));
      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 80 80");
      svg.classList.add("knob-svg");
      const trackPath = document.createElementNS(svgNS, "path");
      trackPath.setAttribute("d", this.describeArc(40, 40, 32, -135, 135));
      trackPath.setAttribute("fill", "none");
      trackPath.setAttribute("stroke", "rgba(148, 163, 184, 0.22)");
      trackPath.setAttribute("stroke-width", "5");
      trackPath.setAttribute("stroke-linecap", "round");
      svg.appendChild(trackPath);
      this.arcPath = document.createElementNS(svgNS, "path");
      this.arcPath.setAttribute("fill", "none");
      this.arcPath.setAttribute("stroke", opts.accentColor);
      this.arcPath.setAttribute("stroke-width", "5");
      this.arcPath.setAttribute("stroke-linecap", "round");
      svg.appendChild(this.arcPath);
      const capOuter = document.createElementNS(svgNS, "circle");
      capOuter.setAttribute("cx", "40");
      capOuter.setAttribute("cy", "40");
      capOuter.setAttribute("r", "23");
      capOuter.setAttribute("fill", "#11182f");
      capOuter.setAttribute("stroke", "rgba(148, 163, 184, 0.45)");
      capOuter.setAttribute("stroke-width", "1.5");
      svg.appendChild(capOuter);
      const capInner = document.createElementNS(svgNS, "circle");
      capInner.setAttribute("cx", "40");
      capInner.setAttribute("cy", "40");
      capInner.setAttribute("r", "18");
      capInner.setAttribute("fill", "#1b2646");
      svg.appendChild(capInner);
      this.dialGroup = document.createElementNS(svgNS, "g");
      const needle = document.createElementNS(svgNS, "line");
      needle.setAttribute("x1", "40");
      needle.setAttribute("y1", "40");
      needle.setAttribute("x2", "40");
      needle.setAttribute("y2", "21");
      needle.setAttribute("stroke", opts.accentColor);
      needle.setAttribute("stroke-width", "3");
      needle.setAttribute("stroke-linecap", "round");
      this.dialGroup.appendChild(needle);
      const centerDot = document.createElementNS(svgNS, "circle");
      centerDot.setAttribute("cx", "40");
      centerDot.setAttribute("cy", "40");
      centerDot.setAttribute("r", "3");
      centerDot.setAttribute("fill", "#e2e8f0");
      this.dialGroup.appendChild(centerDot);
      svg.appendChild(this.dialGroup);
      dialWrap.appendChild(svg);
      const footer = document.createElement("div");
      footer.className = "knob-footer";
      const btnMinus = document.createElement("button");
      btnMinus.type = "button";
      btnMinus.className = "knob-step-btn";
      btnMinus.textContent = "\u2212";
      btnMinus.setAttribute("aria-label", `Decrease ${opts.label}`);
      btnMinus.addEventListener("click", (e) => {
        e.stopPropagation();
        this.nudge(-0.04);
      });
      this.valueEl = document.createElement("span");
      this.valueEl.className = "knob-value";
      const btnPlus = document.createElement("button");
      btnPlus.type = "button";
      btnPlus.className = "knob-step-btn";
      btnPlus.textContent = "+";
      btnPlus.setAttribute("aria-label", `Increase ${opts.label}`);
      btnPlus.addEventListener("click", (e) => {
        e.stopPropagation();
        this.nudge(0.04);
      });
      footer.append(btnMinus, this.valueEl, btnPlus);
      this.el.append(labelEl, dialWrap, footer);
      this.bindInteraction(dialWrap);
      this.renderVisual();
    }
    valueToNorm(v) {
      const { min, max, logarithmic } = this.opts;
      const clamped = Math.max(min, Math.min(max, v));
      if (logarithmic && min > 0) {
        return (Math.log(clamped) - Math.log(min)) / (Math.log(max) - Math.log(min));
      }
      return (clamped - min) / (max - min);
    }
    normToValue(n) {
      const { min, max, logarithmic, step } = this.opts;
      const clamped = Math.max(0, Math.min(1, n));
      let raw;
      if (logarithmic && min > 0) {
        raw = min * Math.pow(max / min, clamped);
      } else {
        raw = min + clamped * (max - min);
      }
      if (step && step > 0) {
        raw = Math.round(raw / step) * step;
      }
      return Math.max(min, Math.min(max, raw));
    }
    nudge(deltaNorm) {
      const nextNorm = Math.max(0, Math.min(1, this.valueToNorm(this.value) + deltaNorm));
      const nextVal = this.normToValue(nextNorm);
      if (nextVal !== this.value) {
        this.value = nextVal;
        this.renderVisual();
        this.opts.onChange(this.value);
        this.opts.onTick?.(nextNorm);
      }
    }
    bindInteraction(dialWrap) {
      dialWrap.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        dialWrap.setPointerCapture(e.pointerId);
        this.dragging = true;
        this.startY = e.clientY;
        this.startX = e.clientX;
        this.startNorm = this.valueToNorm(this.value);
        this.el.classList.add("is-dragging");
      });
      dialWrap.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        const dy = this.startY - e.clientY;
        const dx = e.clientX - this.startX;
        const delta = (dy + dx * 0.5) / 150;
        const nextNorm = Math.max(0, Math.min(1, this.startNorm + delta));
        const nextVal = this.normToValue(nextNorm);
        if (nextVal !== this.value) {
          this.value = nextVal;
          this.renderVisual();
          this.opts.onChange(this.value);
          const bucket = Math.floor(nextNorm * 24);
          if (bucket !== this.lastTickBucket) {
            this.lastTickBucket = bucket;
            this.opts.onTick?.(nextNorm);
          }
        }
      });
      const stopDrag = () => {
        this.dragging = false;
        this.el.classList.remove("is-dragging");
      };
      dialWrap.addEventListener("pointerup", stopDrag);
      dialWrap.addEventListener("pointercancel", stopDrag);
      dialWrap.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          this.nudge(e.deltaY < 0 ? 0.025 : -0.025);
        },
        { passive: false }
      );
      dialWrap.addEventListener("keydown", (e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") {
          e.preventDefault();
          this.nudge(0.03);
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
          e.preventDefault();
          this.nudge(-0.03);
        }
      });
    }
    setValue(v) {
      this.value = Math.max(this.opts.min, Math.min(this.opts.max, v));
      this.renderVisual();
    }
    setDisabled(disabled) {
      this.el.classList.toggle("is-disabled", disabled);
    }
    renderVisual() {
      const norm = this.valueToNorm(this.value);
      const angle = -135 + norm * 270;
      this.dialGroup.setAttribute("transform", `rotate(${angle} 40 40)`);
      if (norm > 5e-3) {
        this.arcPath.setAttribute("d", this.describeArc(40, 40, 32, -135, angle));
      } else {
        this.arcPath.setAttribute("d", "");
      }
      this.valueEl.textContent = this.opts.formatValue(this.value);
    }
    polarToCartesian(cx, cy, r, angleDeg) {
      const rad = (angleDeg - 90) * Math.PI / 180;
      return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad)
      };
    }
    describeArc(cx, cy, r, startAngle, endAngle) {
      const start = this.polarToCartesian(cx, cy, r, endAngle);
      const end = this.polarToCartesian(cx, cy, r, startAngle);
      const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
      return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
    }
  };

  // src/main.ts
  var SAVE_KEY = "fourier_noise_lab_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    currentMissionIndex: 0,
    completedTutorial: false,
    seenConcepts: [],
    missions: {},
    totalScore: 0
  };
  function sanitizeSave(raw) {
    if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_SAVE);
    const obj = raw;
    const idx = typeof obj.currentMissionIndex === "number" && Number.isFinite(obj.currentMissionIndex) ? Math.max(0, Math.min(MISSIONS.length - 1, Math.floor(obj.currentMissionIndex))) : 0;
    return {
      schemaVersion: 1,
      currentMissionIndex: idx,
      completedTutorial: Boolean(obj.completedTutorial),
      seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts.filter((s) => typeof s === "string") : [],
      missions: obj.missions && typeof obj.missions === "object" ? { ...obj.missions } : {},
      totalScore: typeof obj.totalScore === "number" && Number.isFinite(obj.totalScore) ? Math.max(0, Math.floor(obj.totalScore)) : 0
    };
  }
  var FourierNoiseLabApp = class {
    screen = "title";
    saveData = structuredClone(DEFAULT_SAVE);
    missionIndex = 0;
    viewMode = "dual";
    filters = createDefaultFilters();
    metrics;
    engine;
    renderer;
    modals;
    paused = false;
    rafId = 0;
    lastFrameMs = 0;
    missionAwardedThisRun = false;
    tutorialActive = false;
    tutorialStepIndex = 0;
    overCutConceptTriggered = false;
    // UI elements
    titleOverlay;
    labShell;
    missionStrip;
    briefingTitle;
    briefingText;
    briefingContext;
    tutorialBar;
    warningBanner;
    clarityValueEl;
    clarityBarEl;
    integrityValueEl;
    integrityBarEl;
    noiseCutValueEl;
    lockProgressEl;
    lockLabelEl;
    monitorBtn;
    muteBtn;
    viewButtons = {};
    // Filter modules & knobs
    moduleEls = {};
    toggleBtns = {};
    knobs;
    constructor() {
      this.engine = new SignalEngine();
      this.metrics = evaluateSignalMetrics(this.getMission(), this.filters, 0, 0);
      const canvas = document.getElementById("oscilloscope-canvas");
      this.renderer = new OscilloscopeRenderer(canvas, (hz) => {
        if (this.screen === "playing" && this.filters.notchEnabled && hz >= 20 && hz <= 500) {
          this.engine.playKnobTick(0.6);
        }
      });
      const appRoot = document.getElementById("app-root");
      this.modals = new ModalManager(appRoot, () => {
        const open = this.modals.isConceptOpen() || this.modals.isCertificateOpen();
        this.labShell?.classList.toggle("is-modal-open", open);
        this.syncWindowGameState();
      });
      this.buildDomRefs();
      this.buildControls();
      this.bindGlobalEvents();
      this.exposeWindowHandle();
      void this.initAsync();
    }
    getMission() {
      return MISSIONS[this.missionIndex] ?? MISSIONS[0];
    }
    async initAsync() {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
      this.saveData = sanitizeSave(loaded);
      this.missionIndex = this.saveData.currentMissionIndex;
      registerAutoSave(() => ({ [SAVE_KEY]: this.saveData }), { intervalMs: 12e3 });
      this.renderMissionStrip();
      this.applyMissionToUi(false);
      this.renderer.resize();
      this.syncWindowGameState();
      this.lastFrameMs = performance.now();
      this.loop(this.lastFrameMs);
    }
    buildDomRefs() {
      this.titleOverlay = document.getElementById("title-overlay");
      this.labShell = document.getElementById("lab-shell");
      this.missionStrip = document.getElementById("mission-strip");
      this.briefingTitle = document.getElementById("briefing-title");
      this.briefingText = document.getElementById("briefing-text");
      this.briefingContext = document.getElementById("briefing-context");
      this.tutorialBar = document.getElementById("tutorial-bar");
      this.warningBanner = document.getElementById("overcut-warning");
      this.clarityValueEl = document.getElementById("metric-clarity-val");
      this.clarityBarEl = document.getElementById("metric-clarity-bar");
      this.integrityValueEl = document.getElementById("metric-integrity-val");
      this.integrityBarEl = document.getElementById("metric-integrity-bar");
      this.noiseCutValueEl = document.getElementById("metric-noisecut-val");
      this.lockProgressEl = document.getElementById("lock-progress-fill");
      this.lockLabelEl = document.getElementById("lock-status-label");
      this.monitorBtn = document.getElementById("btn-monitor");
      this.muteBtn = document.getElementById("btn-mute");
      this.viewButtons = {
        dual: document.getElementById("view-dual"),
        time: document.getElementById("view-time"),
        freq: document.getElementById("view-freq")
      };
      this.moduleEls = {
        notch: document.getElementById("module-notch"),
        lowPass: document.getElementById("module-lowpass"),
        highPass: document.getElementById("module-highpass"),
        anc: document.getElementById("module-anc")
      };
      this.toggleBtns = {
        notch: document.getElementById("toggle-notch"),
        lowPass: document.getElementById("toggle-lowpass"),
        highPass: document.getElementById("toggle-highpass"),
        anc: document.getElementById("toggle-anc")
      };
    }
    buildControls() {
      const tick = (n) => {
        this.engine.unlockAndStart();
        this.engine.playKnobTick(n);
      };
      this.knobs = {
        notchFreq: new RotaryKnob({
          id: "knob-notch-freq",
          label: "Notch Freq",
          min: 20,
          max: 500,
          value: this.filters.notchFreq,
          step: 1,
          logarithmic: true,
          accentColor: "#facc15",
          formatValue: (v) => `${Math.round(v)} Hz`,
          onChange: (v) => {
            this.filters.notchFreq = Math.round(v);
            this.checkTutorialProgress();
          },
          onTick: tick
        }),
        notchQ: new RotaryKnob({
          id: "knob-notch-q",
          label: "Q (Width)",
          min: 0.8,
          max: 18,
          value: this.filters.notchQ,
          step: 0.2,
          accentColor: "#facc15",
          formatValue: (v) => `Q ${v.toFixed(1)}`,
          onChange: (v) => {
            this.filters.notchQ = Number(v.toFixed(1));
          },
          onTick: tick
        }),
        lowPassFreq: new RotaryKnob({
          id: "knob-lowpass-freq",
          label: "LP Cutoff",
          min: 350,
          max: 1e4,
          value: this.filters.lowPassFreq,
          step: 25,
          logarithmic: true,
          accentColor: "#a855f7",
          formatValue: (v) => v >= 1e3 ? `${(v / 1e3).toFixed(2)}k` : `${Math.round(v)} Hz`,
          onChange: (v) => {
            this.filters.lowPassFreq = Math.round(v);
          },
          onTick: tick
        }),
        highPassFreq: new RotaryKnob({
          id: "knob-highpass-freq",
          label: "HP Cutoff",
          min: 20,
          max: 1400,
          value: this.filters.highPassFreq,
          step: 5,
          logarithmic: true,
          accentColor: "#38bdf8",
          formatValue: (v) => `${Math.round(v)} Hz`,
          onChange: (v) => {
            this.filters.highPassFreq = Math.round(v);
          },
          onTick: tick
        }),
        ancPhase: new RotaryKnob({
          id: "knob-anc-phase",
          label: "Phase",
          min: 0,
          max: 360,
          value: this.filters.ancPhaseDeg,
          step: 2,
          accentColor: "#22d3ee",
          formatValue: (v) => `${Math.round(v)}\xB0`,
          onChange: (v) => {
            this.filters.ancPhaseDeg = Math.round(v);
          },
          onTick: tick
        }),
        ancGain: new RotaryKnob({
          id: "knob-anc-gain",
          label: "ANC Gain",
          min: 0,
          max: 1.5,
          value: this.filters.ancGain,
          step: 0.05,
          accentColor: "#22d3ee",
          formatValue: (v) => `${v.toFixed(2)}\xD7`,
          onChange: (v) => {
            this.filters.ancGain = Number(v.toFixed(2));
          },
          onTick: tick
        })
      };
      document.getElementById("knobs-notch").append(this.knobs.notchFreq.el, this.knobs.notchQ.el);
      document.getElementById("knobs-lowpass").append(this.knobs.lowPassFreq.el);
      document.getElementById("knobs-highpass").append(this.knobs.highPassFreq.el);
      document.getElementById("knobs-anc").append(this.knobs.ancPhase.el, this.knobs.ancGain.el);
      const bindSwitch = (key, prop) => {
        this.toggleBtns[key].addEventListener("click", () => {
          this.engine.unlockAndStart();
          this.filters[prop] = !this.filters[prop];
          this.engine.playSwitchClick(this.filters[prop]);
          this.syncFilterUi();
          this.checkTutorialProgress();
        });
      };
      bindSwitch("notch", "notchEnabled");
      bindSwitch("lowPass", "lowPassEnabled");
      bindSwitch("highPass", "highPassEnabled");
      bindSwitch("anc", "ancEnabled");
      document.getElementById("btn-anc-invert")?.addEventListener("click", () => {
        this.engine.unlockAndStart();
        this.filters.ancEnabled = true;
        this.filters.ancPhaseDeg = 180;
        this.engine.playSwitchClick(true);
        this.syncFilterUi();
      });
      ["dual", "time", "freq"].forEach((mode) => {
        this.viewButtons[mode].addEventListener("click", () => {
          this.engine.unlockAndStart();
          this.setViewMode(mode);
          this.engine.playSwitchClick(true);
        });
      });
      this.monitorBtn.addEventListener("click", () => {
        this.engine.unlockAndStart();
        this.filters.signalMonitorOn = !this.filters.signalMonitorOn;
        this.engine.playSwitchClick(this.filters.signalMonitorOn);
        this.syncTopBarUi();
      });
      this.muteBtn.addEventListener("click", () => {
        this.engine.unlockAndStart();
        this.engine.toggleMute();
        this.syncTopBarUi();
      });
      document.getElementById("btn-glossary")?.addEventListener("click", () => {
        this.engine.unlockAndStart();
        this.engine.playPopupChime();
        this.modals.showGlossary();
      });
      document.getElementById("btn-hint")?.addEventListener("click", () => {
        this.engine.unlockAndStart();
        this.engine.playPopupChime();
        this.showHintToast(this.getMission().hint);
      });
      document.getElementById("btn-reset-knobs")?.addEventListener("click", () => {
        this.engine.unlockAndStart();
        this.filters = createDefaultFilters();
        this.engine.playSwitchClick(false);
        this.syncFilterUi();
      });
      const startBtn = document.getElementById("btn-start-lab");
      startBtn.addEventListener("click", () => {
        this.startLab();
      });
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) {
          this.startLab();
        }
      });
    }
    bindGlobalEvents() {
      window.addEventListener("resize", () => {
        this.renderer.resize();
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startLab();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "Escape" && (this.modals.isConceptOpen() || this.modals.isCertificateOpen())) {
          this.modals.closeAll();
        } else if (e.key === "1") {
          this.setViewMode("dual");
        } else if (e.key === "2") {
          this.setViewMode("time");
        } else if (e.key === "3") {
          this.setViewMode("freq");
        } else if (e.key === " ") {
          e.preventDefault();
          this.engine.unlockAndStart();
          this.filters.notchEnabled = !this.filters.notchEnabled;
          this.engine.playSwitchClick(this.filters.notchEnabled);
          this.syncFilterUi();
          this.checkTutorialProgress();
        } else if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
          this.engine.unlockAndStart();
          this.filters.notchEnabled = true;
          this.filters.notchFreq = Math.max(20, this.filters.notchFreq - 5);
          this.engine.playKnobTick(0.4);
          this.syncFilterUi();
          this.checkTutorialProgress();
        } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
          this.engine.unlockAndStart();
          this.filters.notchEnabled = true;
          this.filters.notchFreq = Math.min(500, this.filters.notchFreq + 5);
          this.engine.playKnobTick(0.6);
          this.syncFilterUi();
          this.checkTutorialProgress();
        } else if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
          this.engine.unlockAndStart();
          this.filters.notchQ = Math.min(18, Number((this.filters.notchQ + 0.5).toFixed(1)));
          this.syncFilterUi();
        } else if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") {
          this.engine.unlockAndStart();
          this.filters.notchQ = Math.max(0.8, Number((this.filters.notchQ - 0.5).toFixed(1)));
          this.syncFilterUi();
        } else if (e.key.toLowerCase() === "m") {
          this.engine.toggleMute();
          this.syncTopBarUi();
        }
      });
    }
    startLab() {
      if (this.screen === "playing") return;
      this.engine.unlockAndStart();
      this.engine.playSwitchClick(true);
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.labShell.classList.remove("is-behind-title");
      this.renderer.resize();
      if (!this.saveData.completedTutorial && this.missionIndex === 0) {
        this.tutorialActive = true;
        this.tutorialStepIndex = 0;
        this.renderTutorialBanner();
      } else {
        this.triggerMissionIntroConcepts();
      }
      this.syncTopBarUi();
      this.syncWindowGameState();
    }
    setViewMode(mode) {
      this.viewMode = mode;
      ["dual", "time", "freq"].forEach((m) => {
        this.viewButtons[m].classList.toggle("is-active", m === mode);
      });
      this.checkTutorialProgress();
      this.syncWindowGameState();
    }
    selectMission(index) {
      const clamped = Math.max(0, Math.min(MISSIONS.length - 1, index));
      this.missionIndex = clamped;
      this.saveData.currentMissionIndex = clamped;
      this.filters = createDefaultFilters();
      this.missionAwardedThisRun = false;
      this.overCutConceptTriggered = false;
      this.metrics = evaluateSignalMetrics(this.getMission(), this.filters, 0, 0);
      if (clamped !== 0) {
        this.tutorialActive = false;
        this.tutorialBar.classList.add("hidden");
      }
      this.renderMissionStrip();
      this.applyMissionToUi(true);
      void saveState(SAVE_KEY, this.saveData);
      this.syncWindowGameState();
    }
    renderMissionStrip() {
      this.missionStrip.innerHTML = "";
      MISSIONS.forEach((m, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const done = Boolean(this.saveData.missions[m.id]?.completed);
        btn.className = `mission-pill${idx === this.missionIndex ? " is-current" : ""}${done ? " is-done" : ""}`;
        btn.innerHTML = `<span class="pill-num">${done ? "\u2605" : m.number}</span><span class="pill-label">${m.shortTitle}</span>`;
        btn.addEventListener("click", () => {
          this.engine.unlockAndStart();
          this.engine.playSwitchClick(true);
          this.selectMission(idx);
        });
        this.missionStrip.appendChild(btn);
      });
    }
    applyMissionToUi(triggerPopups) {
      const mission = this.getMission();
      this.briefingTitle.textContent = `Mission ${mission.number}: ${mission.title}`;
      this.briefingContext.textContent = mission.realWorldContext;
      this.briefingText.textContent = mission.objectiveSummary;
      this.moduleEls.notch.classList.toggle("is-locked", !mission.availableTools.notch);
      this.moduleEls.lowPass.classList.toggle("is-locked", !mission.availableTools.lowPass);
      this.moduleEls.highPass.classList.toggle("is-locked", !mission.availableTools.highPass);
      this.moduleEls.anc.classList.toggle("is-locked", !mission.availableTools.anc);
      this.syncFilterUi();
      this.syncTopBarUi();
      if (triggerPopups && this.screen === "playing") {
        this.triggerMissionIntroConcepts();
      }
    }
    triggerMissionIntroConcepts() {
      const mission = this.getMission();
      const unseen = mission.introConceptIds.filter(
        (id) => !this.saveData.seenConcepts.includes(id)
      );
      if (unseen.length > 0) {
        unseen.forEach((id) => this.saveData.seenConcepts.push(id));
        void saveState(SAVE_KEY, this.saveData);
        this.engine.playPopupChime();
        this.modals.queueConcepts(unseen);
      }
    }
    syncFilterUi() {
      this.knobs.notchFreq.setValue(this.filters.notchFreq);
      this.knobs.notchQ.setValue(this.filters.notchQ);
      this.knobs.lowPassFreq.setValue(this.filters.lowPassFreq);
      this.knobs.highPassFreq.setValue(this.filters.highPassFreq);
      this.knobs.ancPhase.setValue(this.filters.ancPhaseDeg);
      this.knobs.ancGain.setValue(this.filters.ancGain);
      const setToggle = (key, enabled) => {
        const btn = this.toggleBtns[key];
        btn.classList.toggle("is-on", enabled);
        btn.textContent = enabled ? "ACTIVE" : "BYPASS";
        btn.setAttribute("aria-pressed", String(enabled));
        this.moduleEls[key].classList.toggle("is-active", enabled);
      };
      setToggle("notch", this.filters.notchEnabled);
      setToggle("lowPass", this.filters.lowPassEnabled);
      setToggle("highPass", this.filters.highPassEnabled);
      setToggle("anc", this.filters.ancEnabled);
    }
    syncTopBarUi() {
      this.monitorBtn.classList.toggle("is-on", this.filters.signalMonitorOn);
      this.monitorBtn.textContent = this.filters.signalMonitorOn ? "Audio: ON" : "Audio: OFF";
      const muted = this.engine.isMuted();
      this.muteBtn.classList.toggle("is-muted", muted);
      this.muteBtn.textContent = muted ? "Muted" : "Sound";
    }
    renderTutorialBanner() {
      if (!this.tutorialActive || this.tutorialStepIndex >= INTRO_TUTORIAL_STEPS.length) {
        this.tutorialBar.classList.add("hidden");
        this.clearTutorialHighlights();
        return;
      }
      const step = INTRO_TUTORIAL_STEPS[this.tutorialStepIndex];
      this.tutorialBar.classList.remove("hidden");
      this.tutorialBar.innerHTML = `
      <div class="tut-content">
        <div class="tut-title">${step.title}</div>
        <div class="tut-text">${step.instruction}</div>
      </div>
      <div class="tut-actions">
        <button type="button" class="btn-tut-skip" id="btn-tut-concept">Learn Concept</button>
        <button type="button" class="btn-tut-skip" id="btn-tut-skip">Skip Guide</button>
        <button type="button" class="btn-tut-next" id="btn-tut-next">${this.tutorialStepIndex === INTRO_TUTORIAL_STEPS.length - 1 ? "Done" : "Next \u2192"}</button>
      </div>
    `;
      this.clearTutorialHighlights();
      if (step.targetSelector) {
        document.querySelector(step.targetSelector)?.classList.add("tutorial-highlight");
      }
      this.tutorialBar.querySelector("#btn-tut-concept")?.addEventListener("click", () => {
        this.engine.unlockAndStart();
        this.engine.playPopupChime();
        this.modals.queueConcepts(this.getMission().introConceptIds);
      });
      this.tutorialBar.querySelector("#btn-tut-skip")?.addEventListener("click", () => {
        this.finishTutorial();
      });
      this.tutorialBar.querySelector("#btn-tut-next")?.addEventListener("click", () => {
        this.advanceTutorial();
      });
    }
    clearTutorialHighlights() {
      document.querySelectorAll(".tutorial-highlight").forEach((el) => {
        el.classList.remove("tutorial-highlight");
      });
    }
    checkTutorialProgress() {
      if (!this.tutorialActive || this.tutorialStepIndex >= INTRO_TUTORIAL_STEPS.length) return;
      const step = INTRO_TUTORIAL_STEPS[this.tutorialStepIndex];
      if (step.checkComplete && step.checkComplete({
        viewMode: this.viewMode,
        filters: this.filters,
        metrics: this.metrics
      })) {
        this.advanceTutorial();
      }
    }
    advanceTutorial() {
      this.tutorialStepIndex++;
      if (this.tutorialStepIndex >= INTRO_TUTORIAL_STEPS.length) {
        this.finishTutorial();
      } else {
        this.renderTutorialBanner();
      }
    }
    finishTutorial() {
      this.tutorialActive = false;
      this.saveData.completedTutorial = true;
      this.tutorialBar.classList.add("hidden");
      this.clearTutorialHighlights();
      void saveState(SAVE_KEY, this.saveData);
      this.syncWindowGameState();
    }
    showHintToast(msg) {
      const toast = document.getElementById("hint-toast");
      toast.textContent = `Lab Hint: ${msg}`;
      toast.classList.remove("hidden");
      window.clearTimeout(Number(toast.dataset.timerId || 0));
      const id = window.setTimeout(() => {
        toast.classList.add("hidden");
      }, 6500);
      toast.dataset.timerId = String(id);
    }
    updateMetricsUi() {
      const m = this.metrics;
      const mission = this.getMission();
      this.clarityValueEl.textContent = `${m.clarity}%`;
      this.clarityBarEl.style.width = `${m.clarity}%`;
      this.clarityBarEl.dataset.state = m.clarity >= mission.passCriteria.minClarity ? "good" : m.clarity >= 60 ? "mid" : "low";
      this.integrityValueEl.textContent = `${m.signalIntegrity}%`;
      this.integrityBarEl.style.width = `${m.signalIntegrity}%`;
      this.integrityBarEl.dataset.state = m.overCutWarning ? "warn" : "good";
      this.noiseCutValueEl.textContent = `-${m.noiseReductionDb.toFixed(1)} dB`;
      const pct = Math.round(m.holdProgress * 100);
      this.lockProgressEl.style.width = `${pct}%`;
      if (this.missionAwardedThisRun) {
        this.lockLabelEl.textContent = "CREST EARNED \u2713";
        this.lockLabelEl.dataset.state = "locked";
      } else if (m.holdProgress > 0.02) {
        this.lockLabelEl.textContent = `LOCKING CLEAN SIGNAL\u2026 ${pct}%`;
        this.lockLabelEl.dataset.state = "locking";
      } else {
        this.lockLabelEl.textContent = `TARGET: \u2265${mission.passCriteria.minClarity}% CLARITY`;
        this.lockLabelEl.dataset.state = "idle";
      }
      this.warningBanner.classList.toggle("hidden", !m.overCutWarning);
    }
    handleMissionComplete() {
      if (this.missionAwardedThisRun) return;
      this.missionAwardedThisRun = true;
      const mission = this.getMission();
      this.engine.playSuccessFanfare();
      if (this.tutorialActive) {
        this.finishTutorial();
      }
      const prev = this.saveData.missions[mission.id];
      this.saveData.missions[mission.id] = {
        completed: true,
        bestClarity: Math.max(prev?.bestClarity ?? 0, this.metrics.clarity),
        bestIntegrity: Math.max(prev?.bestIntegrity ?? 0, this.metrics.signalIntegrity),
        earnedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.saveData.totalScore = Object.values(this.saveData.missions).reduce(
        (sum, rec) => sum + (rec.completed ? rec.bestClarity * 10 : 0),
        0
      );
      void saveState(SAVE_KEY, this.saveData);
      this.renderMissionStrip();
      const hasNext = this.missionIndex < MISSIONS.length - 1;
      this.modals.showCertificate(mission, this.metrics, hasNext, () => {
        this.selectMission(hasNext ? this.missionIndex + 1 : 0);
      });
    }
    stepSimulation(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      const mission = this.getMission();
      const canLock = this.screen === "playing" && !this.modals.isConceptOpen() && !this.modals.isCertificateOpen();
      this.metrics = evaluateSignalMetrics(
        mission,
        this.filters,
        canLock ? this.metrics.holdProgress : 0,
        canLock ? clampedDt : 0
      );
      this.engine.update(
        clampedDt,
        mission,
        this.filters,
        this.metrics,
        this.screen === "playing"
      );
      if (canLock && this.metrics.overCutWarning && !this.overCutConceptTriggered && !this.saveData.seenConcepts.includes("overcut")) {
        this.overCutConceptTriggered = true;
        this.saveData.seenConcepts.push("overcut");
        void saveState(SAVE_KEY, this.saveData);
        this.engine.playPopupChime();
        this.modals.queueConcepts(["overcut"]);
      }
      if (canLock && this.metrics.missionPassed && !this.missionAwardedThisRun) {
        this.handleMissionComplete();
      }
      if (this.tutorialActive) {
        this.checkTutorialProgress();
      }
      this.updateMetricsUi();
      this.renderer.render(
        this.engine.getSimTime(),
        this.viewMode,
        mission,
        this.filters,
        this.metrics
      );
      this.syncWindowGameState();
    }
    loop = (nowMs) => {
      const dt = (nowMs - this.lastFrameMs) / 1e3;
      this.lastFrameMs = nowMs;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.rafId = requestAnimationFrame(this.loop);
    };
    syncWindowGameState() {
      if (!window.game) return;
      const mission = this.getMission();
      window.game.state = {
        screen: this.screen,
        score: this.saveData.totalScore,
        missionIndex: this.missionIndex,
        missionId: mission.id,
        viewMode: this.viewMode,
        clarity: this.metrics.clarity,
        integrity: this.metrics.signalIntegrity,
        noiseRemaining: this.metrics.noiseRemaining,
        overCutWarning: this.metrics.overCutWarning,
        tutorialActive: this.tutorialActive,
        conceptModalOpen: this.modals.isConceptOpen(),
        certificateOpen: this.modals.isCertificateOpen(),
        filters: { ...this.filters }
      };
    }
    exposeWindowHandle() {
      const handle = {
        state: {
          screen: this.screen,
          score: this.saveData.totalScore,
          missionIndex: this.missionIndex,
          missionId: this.getMission().id,
          viewMode: this.viewMode,
          clarity: this.metrics.clarity,
          integrity: this.metrics.signalIntegrity,
          noiseRemaining: this.metrics.noiseRemaining,
          overCutWarning: this.metrics.overCutWarning,
          tutorialActive: this.tutorialActive,
          conceptModalOpen: false,
          certificateOpen: false,
          filters: { ...this.filters }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastFrameMs = performance.now();
        },
        setFilter: (patch) => {
          Object.assign(this.filters, patch);
          this.syncFilterUi();
          this.stepSimulation(0.016);
        },
        selectMission: (index) => {
          this.selectMission(index);
        },
        setViewMode: (mode) => {
          this.setViewMode(mode);
        },
        startLab: () => {
          this.startLab();
        },
        dismissModals: () => {
          this.modals.closeAll();
        }
      };
      window.game = handle;
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new FourierNoiseLabApp();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9TaWduYWxFbmdpbmUudHMiLCAiLi4vc3JjL2RhdGEvY29uY2VwdHMudHMiLCAiLi4vc3JjL2RhdGEvbWlzc2lvbnMudHMiLCAiLi4vc3JjL3JlbmRlci9Pc2NpbGxvc2NvcGVSZW5kZXJlci50cyIsICIuLi9zcmMvdWkvTW9kYWxzLnRzIiwgIi4uL3NyYy91aS9Sb3RhcnlLbm9iLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IEZpbHRlclN0YXRlLCBNaXNzaW9uQ29uZmlnLCBTaWduYWxNZXRyaWNzIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG4vKipcbiAqIEV2YWx1YXRlcyB0aGUgZnJlcXVlbmN5LWRvbWFpbiBtYWduaXR1ZGUgcmVzcG9uc2UgKDAuLjEpIG9mIGEgQmlxdWFkIE5vdGNoIGZpbHRlclxuICogYXQgZnJlcXVlbmN5IGYgKEh6KSBnaXZlbiBjZW50ZXIgZnJlcXVlbmN5IGYwIGFuZCBxdWFsaXR5IGZhY3RvciBRLlxuICovXG5leHBvcnQgZnVuY3Rpb24gbm90Y2hNYWduaXR1ZGVBdChmOiBudW1iZXIsIGYwOiBudW1iZXIsIFE6IG51bWJlcik6IG51bWJlciB7XG4gIGlmIChmIDw9IDAgfHwgZjAgPD0gMCkgcmV0dXJuIDE7XG4gIGNvbnN0IHJhdGlvID0gZiAvIGYwO1xuICBjb25zdCBudW0gPSBNYXRoLmFicyhyYXRpbyAtIDEgLyByYXRpbyk7XG4gIGNvbnN0IGRlbiA9IE1hdGguc3FydChudW0gKiBudW0gKyAxIC8gKFEgKiBRKSk7XG4gIHJldHVybiBkZW4gPiAwID8gbnVtIC8gZGVuIDogMTtcbn1cblxuLyoqXG4gKiBFdmFsdWF0ZXMgYSAybmQtb3JkZXIgQnV0dGVyd29ydGggTG93LVBhc3MgbWFnbml0dWRlIHJlc3BvbnNlICgwLi4xKSBhdCBmcmVxdWVuY3kgZi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGxvd1Bhc3NNYWduaXR1ZGVBdChmOiBudW1iZXIsIGZjOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAoZmMgPD0gMCkgcmV0dXJuIDA7XG4gIGNvbnN0IHIgPSBmIC8gZmM7XG4gIHJldHVybiAxIC8gTWF0aC5zcXJ0KDEgKyBNYXRoLnBvdyhyLCA0KSk7XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIGEgMm5kLW9yZGVyIEJ1dHRlcndvcnRoIEhpZ2gtUGFzcyBtYWduaXR1ZGUgcmVzcG9uc2UgKDAuLjEpIGF0IGZyZXF1ZW5jeSBmLlxuICovXG5leHBvcnQgZnVuY3Rpb24gaGlnaFBhc3NNYWduaXR1ZGVBdChmOiBudW1iZXIsIGZjOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAoZiA8PSAwKSByZXR1cm4gMDtcbiAgY29uc3QgciA9IGZjIC8gZjtcbiAgcmV0dXJuIDEgLyBNYXRoLnNxcnQoMSArIE1hdGgucG93KHIsIDQpKTtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyBjb21iaW5lZCBmaWx0ZXIgbWFnbml0dWRlIHJlc3BvbnNlIGF0IGZyZXF1ZW5jeSBmIChIeikgZm9yIHRoZSBwbGF5ZXIncyBjdXJyZW50IHNldHRpbmdzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gY29tYmluZWRGaWx0ZXJHYWluQXQoZjogbnVtYmVyLCBmaWx0ZXJzOiBGaWx0ZXJTdGF0ZSk6IG51bWJlciB7XG4gIGxldCBnID0gMS4wO1xuICBpZiAoZmlsdGVycy5ub3RjaEVuYWJsZWQpIHtcbiAgICBnICo9IG5vdGNoTWFnbml0dWRlQXQoZiwgZmlsdGVycy5ub3RjaEZyZXEsIGZpbHRlcnMubm90Y2hRKTtcbiAgfVxuICBpZiAoZmlsdGVycy5sb3dQYXNzRW5hYmxlZCkge1xuICAgIGcgKj0gbG93UGFzc01hZ25pdHVkZUF0KGYsIGZpbHRlcnMubG93UGFzc0ZyZXEpO1xuICB9XG4gIGlmIChmaWx0ZXJzLmhpZ2hQYXNzRW5hYmxlZCkge1xuICAgIGcgKj0gaGlnaFBhc3NNYWduaXR1ZGVBdChmLCBmaWx0ZXJzLmhpZ2hQYXNzRnJlcSk7XG4gIH1cbiAgcmV0dXJuIGc7XG59XG5cbi8qKlxuICogUmVzaWR1YWwgZmFjdG9yICgwLi4xLjgpIG9mIHRoZSBjYWJpbiByb2FyIGFmdGVyIEFjdGl2ZSBOb2lzZSBDYW5jZWxsYXRpb24gKEFOQykgcGhhc2Ugc3VwZXJwb3NpdGlvbi5cbiAqIEF0IGFuY1BoYXNlRGVnID0gMTgwIGFuZCBhbmNHYWluID0gMS4wLCByZXNpZHVhbCA9IDAgKGV4YWN0IGRlc3RydWN0aXZlIGludGVyZmVyZW5jZSEpLlxuICovXG5leHBvcnQgZnVuY3Rpb24gYW5jUmVzaWR1YWxGYWN0b3IoZmlsdGVyczogRmlsdGVyU3RhdGUpOiBudW1iZXIge1xuICBpZiAoIWZpbHRlcnMuYW5jRW5hYmxlZCkgcmV0dXJuIDEuMDtcbiAgY29uc3QgcmFkID0gKGZpbHRlcnMuYW5jUGhhc2VEZWcgKiBNYXRoLlBJKSAvIDE4MDtcbiAgLy8gVmVjdG9yIHN1bSBvZiAoMSwgMCkgKyAoYW5jR2FpbiAqIGNvcyhyYWQpLCBhbmNHYWluICogc2luKHJhZCkpXG4gIGNvbnN0IHJlID0gMSArIGZpbHRlcnMuYW5jR2FpbiAqIE1hdGguY29zKHJhZCk7XG4gIGNvbnN0IGltID0gZmlsdGVycy5hbmNHYWluICogTWF0aC5zaW4ocmFkKTtcbiAgcmV0dXJuIE1hdGguc3FydChyZSAqIHJlICsgaW0gKiBpbSk7XG59XG5cbi8qKlxuICogQ29tcHV0ZXMgYW5hbHl0aWNhbCBzaWduYWwgbWV0cmljcyAoY2xhcml0eSwgaW50ZWdyaXR5LCBub2lzZSByZWR1Y3Rpb24gZEIsIG92ZXItY3V0IHdhcm5pbmcpXG4gKiBmb3IgdGhlIGN1cnJlbnQgbWlzc2lvbiBhbmQgZmlsdGVyIHNldHRpbmdzLiBEZXRlcm1pbmlzdGljIGFuZCBmYXN0IGF0IDYwSHouXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZVNpZ25hbE1ldHJpY3MoXG4gIG1pc3Npb246IE1pc3Npb25Db25maWcsXG4gIGZpbHRlcnM6IEZpbHRlclN0YXRlLFxuICBwcmV2SG9sZFByb2dyZXNzOiBudW1iZXIsXG4gIGR0OiBudW1iZXJcbik6IFNpZ25hbE1ldHJpY3Mge1xuICBjb25zdCBpbmYgPSBtaXNzaW9uLmludGVyZmVyZW5jZTtcbiAgY29uc3QgaHVtRnJlcSA9IGluZi5odW1GcmVxID8/IDYwO1xuXG4gIC8vIDEuIFJlc2lkdWFsIGludGVyZmVyZW5jZSBjb21wb25lbnRzXG4gIGNvbnN0IGh1bUdhaW4gPSBjb21iaW5lZEZpbHRlckdhaW5BdChodW1GcmVxLCBmaWx0ZXJzKTtcbiAgY29uc3QgaHVtTGV2ZWwgPSBpbmYuaHVtNjBIeiAqIGh1bUdhaW47XG5cbiAgLy8gSGlnaC1mcmVxdWVuY3kgaGlzcyBldmFsdWF0ZWQgYWNyb3NzIDMyMDBIeiAtIDc1MDBIelxuICBjb25zdCBoaXNzU2FtcGxlRnJlcXMgPSBbMzIwMCwgNDIwMCwgNTQwMCwgNjgwMF07XG4gIGxldCBoaXNzR2FpbkF2ZyA9IDA7XG4gIGZvciAoY29uc3QgZiBvZiBoaXNzU2FtcGxlRnJlcXMpIHtcbiAgICBoaXNzR2FpbkF2ZyArPSBjb21iaW5lZEZpbHRlckdhaW5BdChmLCBmaWx0ZXJzKTtcbiAgfVxuICBoaXNzR2FpbkF2ZyAvPSBoaXNzU2FtcGxlRnJlcXMubGVuZ3RoO1xuICBjb25zdCBoaXNzTGV2ZWwgPSBpbmYuaGlnaEZyZXFIaXNzICogaGlzc0dhaW5Bdmc7XG5cbiAgLy8gQ2FiaW4gcm9hciBldmFsdWF0ZWQgYXJvdW5kIDY4SHogJiAxMDVIeiwgYWZmZWN0ZWQgYnkgQU5DICsgSFBGL05vdGNoXG4gIGNvbnN0IHJvYXJBbmMgPSBhbmNSZXNpZHVhbEZhY3RvcihmaWx0ZXJzKTtcbiAgY29uc3Qgcm9hckZpbHRlciA9XG4gICAgMC42ICogY29tYmluZWRGaWx0ZXJHYWluQXQoNjgsIGZpbHRlcnMpICsgMC40ICogY29tYmluZWRGaWx0ZXJHYWluQXQoMTA4LCBmaWx0ZXJzKTtcbiAgY29uc3Qgcm9hckxldmVsID0gTWF0aC5taW4oMS40LCBpbmYuY2FiaW5Sb2FyICogcm9hckFuYyAqIHJvYXJGaWx0ZXIpO1xuXG4gIGNvbnN0IGluaXRpYWxOb2lzZVBvd2VyID1cbiAgICBpbmYuaHVtNjBIeiAqIGluZi5odW02MEh6ICtcbiAgICBpbmYuaGlnaEZyZXFIaXNzICogaW5mLmhpZ2hGcmVxSGlzcyArXG4gICAgaW5mLmNhYmluUm9hciAqIGluZi5jYWJpblJvYXI7XG4gIGNvbnN0IHJlbWFpbmluZ05vaXNlUG93ZXIgPVxuICAgIGh1bUxldmVsICogaHVtTGV2ZWwgKyBoaXNzTGV2ZWwgKiBoaXNzTGV2ZWwgKyByb2FyTGV2ZWwgKiByb2FyTGV2ZWw7XG5cbiAgY29uc3Qgbm9pc2VSYXRpbyA9XG4gICAgaW5pdGlhbE5vaXNlUG93ZXIgPiAwLjAwMDFcbiAgICAgID8gTWF0aC5taW4oMS41LCBNYXRoLnNxcnQocmVtYWluaW5nTm9pc2VQb3dlciAvIGluaXRpYWxOb2lzZVBvd2VyKSlcbiAgICAgIDogMDtcbiAgY29uc3Qgbm9pc2VSZW1haW5pbmcgPSBNYXRoLnJvdW5kKE1hdGgubWluKDEwMCwgbm9pc2VSYXRpbyAqIDEwMCkpO1xuXG4gIGNvbnN0IG5vaXNlUmVkdWN0aW9uRGIgPVxuICAgIGluaXRpYWxOb2lzZVBvd2VyID4gMC4wMDAxXG4gICAgICA/IE1hdGgubWF4KDAsIE1hdGgubWluKDM2LCAtMTAgKiBNYXRoLmxvZzEwKE1hdGgubWF4KDAuMDAwMjUsIHJlbWFpbmluZ05vaXNlUG93ZXIgLyBpbml0aWFsTm9pc2VQb3dlcikpKSlcbiAgICAgIDogMDtcblxuICAvLyAyLiBTaWduYWwgSW50ZWdyaXR5OiBzYW1wbGUgOCBmcmVxdWVuY2llcyBhY3Jvc3MgdGhlIG1pc3Npb24ncyB1c2VmdWwgYWNvdXN0aWMgc2lnbmFsIGJhbmRcbiAgY29uc3QgW2ZMbywgZkhpXSA9IG1pc3Npb24uc2lnbmFsQmFuZEh6O1xuICBsZXQgaW50ZWdyaXR5U3VtID0gMDtcbiAgY29uc3Qgc2FtcGxlcyA9IDg7XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgc2FtcGxlczsgaSsrKSB7XG4gICAgY29uc3QgdCA9IGkgLyAoc2FtcGxlcyAtIDEpO1xuICAgIGNvbnN0IGZyZXEgPSBmTG8gKiBNYXRoLnBvdyhmSGkgLyBmTG8sIHQpO1xuICAgIGludGVncml0eVN1bSArPSBjb21iaW5lZEZpbHRlckdhaW5BdChmcmVxLCBmaWx0ZXJzKTtcbiAgfVxuICBsZXQgaW50ZWdyaXR5RnJhYyA9IGludGVncml0eVN1bSAvIHNhbXBsZXM7XG5cbiAgLy8gUGVuYWxpemUgd2lkZSBOb3RjaCBRIGlmIGl0J3Mgb3Zlcmx5IGJyb2FkICg8IDIuMikgd2hpbGUgZW5hYmxlZFxuICBpZiAoZmlsdGVycy5ub3RjaEVuYWJsZWQgJiYgZmlsdGVycy5ub3RjaFEgPCAyLjIpIHtcbiAgICBpbnRlZ3JpdHlGcmFjICo9IDAuODUgKyAwLjE1ICogKGZpbHRlcnMubm90Y2hRIC8gMi4yKTtcbiAgfVxuXG4gIC8vIElmIEFOQyBpcyBlbmFibGVkIG9uIGEgbWlzc2lvbiB3aXRoIE5PIGNhYmluIHJvYXIsIGl0IGluamVjdHMgdW53YW50ZWQgYW50aS1ub2lzZSBydW1ibGUhXG4gIGxldCBhbmNTZWxmTm9pc2VQZW5hbHR5ID0gMDtcbiAgaWYgKGZpbHRlcnMuYW5jRW5hYmxlZCAmJiBpbmYuY2FiaW5Sb2FyIDwgMC4wNSkge1xuICAgIGFuY1NlbGZOb2lzZVBlbmFsdHkgPSAwLjI1ICogZmlsdGVycy5hbmNHYWluO1xuICB9XG5cbiAgY29uc3Qgc2lnbmFsSW50ZWdyaXR5ID0gTWF0aC5yb3VuZChNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIGludGVncml0eUZyYWMgKiAxMDApKSk7XG4gIGNvbnN0IG92ZXJDdXRXYXJuaW5nID0gc2lnbmFsSW50ZWdyaXR5IDwgNjg7XG5cbiAgLy8gMy4gT3ZlcmFsbCBDbGFyaXR5IHNjb3JlICgwLi4xMDApXG4gIGNvbnN0IGNsZWFuRmFjdG9yID0gTWF0aC5tYXgoMCwgMSAtIG5vaXNlUmF0aW8gLSBhbmNTZWxmTm9pc2VQZW5hbHR5KTtcbiAgY29uc3QgY2xhcml0eVJhdyA9IDEwMCAqICgwLjY1ICogY2xlYW5GYWN0b3IgKyAwLjM1ICogaW50ZWdyaXR5RnJhYyk7XG4gIC8vIElmIHNpZ25hbCBpcyBiYWRseSBvdmVyLWN1dCwgY2FwIGNsYXJpdHkgc28gcGxheWVyIGNhbm5vdCBicnV0ZS1mb3JjZSBieSBtdXRpbmcgZXZlcnl0aGluZ1xuICBjb25zdCBjbGFyaXR5ID0gTWF0aC5yb3VuZChcbiAgICBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIG92ZXJDdXRXYXJuaW5nID8gTWF0aC5taW4oY2xhcml0eVJhdywgc2lnbmFsSW50ZWdyaXR5ICogMC45KSA6IGNsYXJpdHlSYXcpKVxuICApO1xuXG4gIGNvbnN0IG1lZXRzQ3JpdGVyaWEgPVxuICAgIGNsYXJpdHkgPj0gbWlzc2lvbi5wYXNzQ3JpdGVyaWEubWluQ2xhcml0eSAmJlxuICAgIHNpZ25hbEludGVncml0eSA+PSBtaXNzaW9uLnBhc3NDcml0ZXJpYS5taW5JbnRlZ3JpdHkgJiZcbiAgICBub2lzZVJlbWFpbmluZyA8PSBtaXNzaW9uLnBhc3NDcml0ZXJpYS5tYXhOb2lzZVJlbWFpbmluZyAmJlxuICAgICFvdmVyQ3V0V2FybmluZztcblxuICBsZXQgaG9sZFByb2dyZXNzID0gcHJldkhvbGRQcm9ncmVzcztcbiAgaWYgKG1lZXRzQ3JpdGVyaWEpIHtcbiAgICBob2xkUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCBob2xkUHJvZ3Jlc3MgKyBkdCAvIDEuNCk7XG4gIH0gZWxzZSB7XG4gICAgaG9sZFByb2dyZXNzID0gTWF0aC5tYXgoMCwgaG9sZFByb2dyZXNzIC0gZHQgKiAxLjUpO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBjbGFyaXR5LFxuICAgIHNpZ25hbEludGVncml0eSxcbiAgICBub2lzZVJlZHVjdGlvbkRiOiBNYXRoLnJvdW5kKG5vaXNlUmVkdWN0aW9uRGIgKiAxMCkgLyAxMCxcbiAgICBub2lzZVJlbWFpbmluZyxcbiAgICBodW1MZXZlbCxcbiAgICBoaXNzTGV2ZWwsXG4gICAgcm9hckxldmVsLFxuICAgIG92ZXJDdXRXYXJuaW5nLFxuICAgIG1pc3Npb25QYXNzZWQ6IGhvbGRQcm9ncmVzcyA+PSAxLFxuICAgIGhvbGRQcm9ncmVzcyxcbiAgfTtcbn1cblxuLyoqXG4gKiBNYW5hZ2VzIHJlYWwtdGltZSBXZWIgQXVkaW8gRFNQIHN5bnRoZXNpcywgYW1iaWVudCBiYWNrZ3JvdW5kIG11c2ljLCBVSSBTRlgsXG4gKiBhbmQgZGV0ZXJtaW5pc3RpYyB0aW1lL2ZyZXF1ZW5jeSBidWZmZXJzIGZvciB0aGUgZHVhbCBvc2NpbGxvc2NvcGVzLlxuICovXG5leHBvcnQgY2xhc3MgU2lnbmFsRW5naW5lIHtcbiAgcHVibGljIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgaXNVbmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGRzcFJ1bm5pbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSBtb25pdG9yR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgLy8gUmVhbC10aW1lIERTUCBub2Rlc1xuICBwcml2YXRlIGNsZWFuT3NjMTogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjbGVhbk9zYzI6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2xlYW5HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgaHVtT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1bUhhcm1vbmljT3NjOiBPc2NpbGxhdG9yTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGh1bUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBoaXNzU291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBoaXNzSFBGOiBCaXF1YWRGaWx0ZXJOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGlzc0dhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSByb2FyT3NjMTogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByb2FyT3NjMjogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByb2FyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGFuY09zYzE6IE9zY2lsbGF0b3JOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYW5jT3NjMjogT3NjaWxsYXRvck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhbmNHYWluTm9kZTogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhbmNEZWxheU5vZGU6IERlbGF5Tm9kZSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFBsYXllciBmaWx0ZXJzXG4gIHByaXZhdGUgbm90Y2hOb2RlOiBCaXF1YWRGaWx0ZXJOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbG93UGFzc05vZGU6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBoaWdoUGFzc05vZGU6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcblxuICAvLyBPdmVyLWN1dCB3YXJuaW5nIGNyYWNrbGUvZGlzdG9ydGlvbiBub2RlXG4gIHByaXZhdGUgY3JhY2tsZVNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3JhY2tsZUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gTWVsb2R5IHNjaGVkdWxlciBjbG9ja1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIGxhc3ROb3RlU3RlcCA9IC0xO1xuICBwcml2YXRlIGN1cnJlbnRNaXNzaW9uOiBNaXNzaW9uQ29uZmlnIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3VycmVudEZpbHRlcnM6IEZpbHRlclN0YXRlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3VycmVudE1ldHJpY3M6IFNpZ25hbE1ldHJpY3MgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjE2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2ZvdXJpZXJfbm9pc2VfbGFiX211dGVkJyxcbiAgICB9KTtcbiAgICB2b2lkIHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2FtYmllbmNlLm1wMycsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaXNVbmxvY2tlZCkge1xuICAgICAgaWYgKHRoaXMuYXVkaW8uY29udGV4dCAmJiB0aGlzLmF1ZGlvLmNvbnRleHQuc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHZvaWQgdGhpcy5hdWRpby5jb250ZXh0LnJlc3VtZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuaXNVbmxvY2tlZCA9IHRydWU7XG5cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMTQsIGZhZGVNczogMTIwMCB9KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hdWRpby5jb250ZXh0ICYmIHRoaXMuYXVkaW8uc2Z4R2FpbiAmJiAhdGhpcy5kc3BSdW5uaW5nKSB7XG4gICAgICB0aGlzLmluaXREc3BHcmFwaCh0aGlzLmF1ZGlvLmNvbnRleHQsIHRoaXMuYXVkaW8uc2Z4R2Fpbik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpbml0RHNwR3JhcGgoY3R4OiBBdWRpb0NvbnRleHQsIGRlc3RpbmF0aW9uOiBBdWRpb05vZGUpOiB2b2lkIHtcbiAgICB0aGlzLmRzcFJ1bm5pbmcgPSB0cnVlO1xuXG4gICAgLy8gTWFzdGVyIG1vbml0b3IgZ2FpbiAodG9nZ2xlZCBieSBzaWduYWxNb25pdG9yT24pXG4gICAgdGhpcy5tb25pdG9yR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgdGhpcy5tb25pdG9yR2Fpbi5nYWluLnZhbHVlID0gMC4yNDtcbiAgICB0aGlzLm1vbml0b3JHYWluLmNvbm5lY3QoZGVzdGluYXRpb24pO1xuXG4gICAgLy8gRmlsdGVyIGNoYWluOiBbc2lnbmFsU3VtXSAtPiBub3RjaCAtPiBsb3dQYXNzIC0+IGhpZ2hQYXNzIC0+IG1vbml0b3JHYWluXG4gICAgdGhpcy5ub3RjaE5vZGUgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgdGhpcy5ub3RjaE5vZGUudHlwZSA9ICdhbGxwYXNzJztcbiAgICB0aGlzLm5vdGNoTm9kZS5mcmVxdWVuY3kudmFsdWUgPSA2MDtcbiAgICB0aGlzLm5vdGNoTm9kZS5RLnZhbHVlID0gNjtcblxuICAgIHRoaXMubG93UGFzc05vZGUgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgdGhpcy5sb3dQYXNzTm9kZS50eXBlID0gJ2FsbHBhc3MnO1xuICAgIHRoaXMubG93UGFzc05vZGUuZnJlcXVlbmN5LnZhbHVlID0gODUwMDtcbiAgICB0aGlzLmxvd1Bhc3NOb2RlLlEudmFsdWUgPSAwLjcwNztcblxuICAgIHRoaXMuaGlnaFBhc3NOb2RlID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIHRoaXMuaGlnaFBhc3NOb2RlLnR5cGUgPSAnYWxscGFzcyc7XG4gICAgdGhpcy5oaWdoUGFzc05vZGUuZnJlcXVlbmN5LnZhbHVlID0gMjU7XG4gICAgdGhpcy5oaWdoUGFzc05vZGUuUS52YWx1ZSA9IDAuNzA3O1xuXG4gICAgdGhpcy5ub3RjaE5vZGUuY29ubmVjdCh0aGlzLmxvd1Bhc3NOb2RlKTtcbiAgICB0aGlzLmxvd1Bhc3NOb2RlLmNvbm5lY3QodGhpcy5oaWdoUGFzc05vZGUpO1xuICAgIHRoaXMuaGlnaFBhc3NOb2RlLmNvbm5lY3QodGhpcy5tb25pdG9yR2Fpbik7XG5cbiAgICAvLyAxLiBDbGVhbiBhY291c3RpYyBzaWduYWwgb3NjaWxsYXRvcnMgKHdhcm0gZHVhbC1vc2Mgc3ludGgpXG4gICAgdGhpcy5jbGVhbkdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHRoaXMuY2xlYW5HYWluLmdhaW4udmFsdWUgPSAwLjE0O1xuICAgIHRoaXMuY2xlYW5Pc2MxID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICB0aGlzLmNsZWFuT3NjMS50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICB0aGlzLmNsZWFuT3NjMS5mcmVxdWVuY3kudmFsdWUgPSAyNjEuNjM7XG4gICAgdGhpcy5jbGVhbk9zYzIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIHRoaXMuY2xlYW5Pc2MyLnR5cGUgPSAnc2luZSc7XG4gICAgdGhpcy5jbGVhbk9zYzIuZnJlcXVlbmN5LnZhbHVlID0gNTIzLjI1O1xuICAgIGNvbnN0IG9zYzJTdWJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MyU3ViR2Fpbi5nYWluLnZhbHVlID0gMC4zNTtcbiAgICB0aGlzLmNsZWFuT3NjMS5jb25uZWN0KHRoaXMuY2xlYW5HYWluKTtcbiAgICB0aGlzLmNsZWFuT3NjMi5jb25uZWN0KG9zYzJTdWJHYWluKTtcbiAgICBvc2MyU3ViR2Fpbi5jb25uZWN0KHRoaXMuY2xlYW5HYWluKTtcbiAgICB0aGlzLmNsZWFuR2Fpbi5jb25uZWN0KHRoaXMubm90Y2hOb2RlKTtcbiAgICB0aGlzLmNsZWFuT3NjMS5zdGFydCgpO1xuICAgIHRoaXMuY2xlYW5Pc2MyLnN0YXJ0KCk7XG5cbiAgICAvLyAyLiA2MEh6IFBvd2VyIEdyaWQgSHVtXG4gICAgdGhpcy5odW1HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICB0aGlzLmh1bUdhaW4uZ2Fpbi52YWx1ZSA9IDA7XG4gICAgdGhpcy5odW1Pc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIHRoaXMuaHVtT3NjLnR5cGUgPSAnc2luZSc7XG4gICAgdGhpcy5odW1Pc2MuZnJlcXVlbmN5LnZhbHVlID0gNjA7XG4gICAgdGhpcy5odW1IYXJtb25pY09zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgdGhpcy5odW1IYXJtb25pY09zYy50eXBlID0gJ3NpbmUnO1xuICAgIHRoaXMuaHVtSGFybW9uaWNPc2MuZnJlcXVlbmN5LnZhbHVlID0gMTIwO1xuICAgIGNvbnN0IGh1bUhhcm1HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBodW1IYXJtR2Fpbi5nYWluLnZhbHVlID0gMC4xODtcbiAgICB0aGlzLmh1bU9zYy5jb25uZWN0KHRoaXMuaHVtR2Fpbik7XG4gICAgdGhpcy5odW1IYXJtb25pY09zYy5jb25uZWN0KGh1bUhhcm1HYWluKTtcbiAgICBodW1IYXJtR2Fpbi5jb25uZWN0KHRoaXMuaHVtR2Fpbik7XG4gICAgdGhpcy5odW1HYWluLmNvbm5lY3QodGhpcy5ub3RjaE5vZGUpO1xuICAgIHRoaXMuaHVtT3NjLnN0YXJ0KCk7XG4gICAgdGhpcy5odW1IYXJtb25pY09zYy5zdGFydCgpO1xuXG4gICAgLy8gMy4gSGlnaC1GcmVxdWVuY3kgU3RhdGljIEhpc3MgKHdoaXRlIG5vaXNlIGJ1ZmZlciAtPiBoaWdocGFzcyA+IDI4MDBIeilcbiAgICBjb25zdCBub2lzZUxlbiA9IGN0eC5zYW1wbGVSYXRlICogMjtcbiAgICBjb25zdCBub2lzZUJ1ZmZlciA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgbm9pc2VMZW4sIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBkYXRhID0gbm9pc2VCdWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBub2lzZUxlbjsgaSsrKSB7XG4gICAgICBkYXRhW2ldID0gTWF0aC5yYW5kb20oKSAqIDIgLSAxO1xuICAgIH1cbiAgICB0aGlzLmhpc3NTb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgdGhpcy5oaXNzU291cmNlLmJ1ZmZlciA9IG5vaXNlQnVmZmVyO1xuICAgIHRoaXMuaGlzc1NvdXJjZS5sb29wID0gdHJ1ZTtcbiAgICB0aGlzLmhpc3NIUEYgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgdGhpcy5oaXNzSFBGLnR5cGUgPSAnaGlnaHBhc3MnO1xuICAgIHRoaXMuaGlzc0hQRi5mcmVxdWVuY3kudmFsdWUgPSAyODAwO1xuICAgIHRoaXMuaGlzc0dhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHRoaXMuaGlzc0dhaW4uZ2Fpbi52YWx1ZSA9IDA7XG4gICAgdGhpcy5oaXNzU291cmNlLmNvbm5lY3QodGhpcy5oaXNzSFBGKTtcbiAgICB0aGlzLmhpc3NIUEYuY29ubmVjdCh0aGlzLmhpc3NHYWluKTtcbiAgICB0aGlzLmhpc3NHYWluLmNvbm5lY3QodGhpcy5ub3RjaE5vZGUpO1xuICAgIHRoaXMuaGlzc1NvdXJjZS5zdGFydCgpO1xuXG4gICAgLy8gNC4gQ2FiaW4gUm9hciAobG93IGVuZ2luZSBkcm9uZSA2OEh6ICsgMTA4SHopICsgQU5DIEFudGktTm9pc2UgdHdpblxuICAgIHRoaXMucm9hckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHRoaXMucm9hckdhaW4uZ2Fpbi52YWx1ZSA9IDA7XG4gICAgdGhpcy5yb2FyT3NjMSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgdGhpcy5yb2FyT3NjMS50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICB0aGlzLnJvYXJPc2MxLmZyZXF1ZW5jeS52YWx1ZSA9IDY4O1xuICAgIHRoaXMucm9hck9zYzIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIHRoaXMucm9hck9zYzIudHlwZSA9ICdzaW5lJztcbiAgICB0aGlzLnJvYXJPc2MyLmZyZXF1ZW5jeS52YWx1ZSA9IDEwODtcbiAgICBjb25zdCByb2FyTFBGID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIHJvYXJMUEYudHlwZSA9ICdsb3dwYXNzJztcbiAgICByb2FyTFBGLmZyZXF1ZW5jeS52YWx1ZSA9IDIxMDtcbiAgICB0aGlzLnJvYXJPc2MxLmNvbm5lY3Qocm9hckxQRik7XG4gICAgdGhpcy5yb2FyT3NjMi5jb25uZWN0KHJvYXJMUEYpO1xuICAgIHJvYXJMUEYuY29ubmVjdCh0aGlzLnJvYXJHYWluKTtcbiAgICB0aGlzLnJvYXJHYWluLmNvbm5lY3QodGhpcy5ub3RjaE5vZGUpO1xuICAgIHRoaXMucm9hck9zYzEuc3RhcnQoKTtcbiAgICB0aGlzLnJvYXJPc2MyLnN0YXJ0KCk7XG5cbiAgICAvLyBBTkMgQW50aS1Ob2lzZSBwYXRoIChhZGRzIGRpcmVjdGx5IHRvIHJvYXIgYmVmb3JlIGZpbHRlciBjaGFpbiB3aXRoIGNvbnRyb2xsZWQgcGhhc2UgdmlhIGFtcGxpdHVkZS9kZWxheSlcbiAgICB0aGlzLmFuY0dhaW5Ob2RlID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICB0aGlzLmFuY0dhaW5Ob2RlLmdhaW4udmFsdWUgPSAwO1xuICAgIHRoaXMuYW5jRGVsYXlOb2RlID0gY3R4LmNyZWF0ZURlbGF5KDAuMDUpO1xuICAgIHRoaXMuYW5jRGVsYXlOb2RlLmRlbGF5VGltZS52YWx1ZSA9IDA7XG4gICAgdGhpcy5hbmNPc2MxID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICB0aGlzLmFuY09zYzEudHlwZSA9ICdzaW5lJztcbiAgICB0aGlzLmFuY09zYzEuZnJlcXVlbmN5LnZhbHVlID0gNjg7XG4gICAgdGhpcy5hbmNPc2MyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICB0aGlzLmFuY09zYzIudHlwZSA9ICdzaW5lJztcbiAgICB0aGlzLmFuY09zYzIuZnJlcXVlbmN5LnZhbHVlID0gMTA4O1xuICAgIHRoaXMuYW5jT3NjMS5jb25uZWN0KHRoaXMuYW5jRGVsYXlOb2RlKTtcbiAgICB0aGlzLmFuY09zYzIuY29ubmVjdCh0aGlzLmFuY0RlbGF5Tm9kZSk7XG4gICAgdGhpcy5hbmNEZWxheU5vZGUuY29ubmVjdCh0aGlzLmFuY0dhaW5Ob2RlKTtcbiAgICB0aGlzLmFuY0dhaW5Ob2RlLmNvbm5lY3QodGhpcy5ub3RjaE5vZGUpO1xuICAgIHRoaXMuYW5jT3NjMS5zdGFydCgpO1xuICAgIHRoaXMuYW5jT3NjMi5zdGFydCgpO1xuXG4gICAgLy8gNS4gT3Zlci1jdXQgd2FybmluZyBjcmFja2xlIHN0YXRpYyBmdXp6IChwbGF5cyB3aGVuIHNpZ25hbCBpbnRlZ3JpdHkgaXMgYmFkbHkgb3Zlci1jdXQpXG4gICAgY29uc3QgY3JhY2tsZUJ1ZmZlciA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgbm9pc2VMZW4sIGN0eC5zYW1wbGVSYXRlKTtcbiAgICBjb25zdCBjRGF0YSA9IGNyYWNrbGVCdWZmZXIuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBub2lzZUxlbjsgaSsrKSB7XG4gICAgICAvLyBTcGFyc2UgY3JhY2tsZSBpbXB1bHNlcyArIGdyaXR0eSBmdXp6XG4gICAgICBjb25zdCByID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIGNEYXRhW2ldID0gciA+IDAuOTg1ID8gKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiAwLjk1IDogKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiAwLjEyO1xuICAgIH1cbiAgICB0aGlzLmNyYWNrbGVTb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgdGhpcy5jcmFja2xlU291cmNlLmJ1ZmZlciA9IGNyYWNrbGVCdWZmZXI7XG4gICAgdGhpcy5jcmFja2xlU291cmNlLmxvb3AgPSB0cnVlO1xuICAgIGNvbnN0IGNyYWNrbGVCUEYgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgY3JhY2tsZUJQRi50eXBlID0gJ2JhbmRwYXNzJztcbiAgICBjcmFja2xlQlBGLmZyZXF1ZW5jeS52YWx1ZSA9IDE0MDA7XG4gICAgY3JhY2tsZUJQRi5RLnZhbHVlID0gMS4yO1xuICAgIHRoaXMuY3JhY2tsZUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIHRoaXMuY3JhY2tsZUdhaW4uZ2Fpbi52YWx1ZSA9IDA7XG4gICAgdGhpcy5jcmFja2xlU291cmNlLmNvbm5lY3QoY3JhY2tsZUJQRik7XG4gICAgY3JhY2tsZUJQRi5jb25uZWN0KHRoaXMuY3JhY2tsZUdhaW4pO1xuICAgIHRoaXMuY3JhY2tsZUdhaW4uY29ubmVjdCh0aGlzLm1vbml0b3JHYWluKTtcbiAgICB0aGlzLmNyYWNrbGVTb3VyY2Uuc3RhcnQoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoXG4gICAgZHQ6IG51bWJlcixcbiAgICBtaXNzaW9uOiBNaXNzaW9uQ29uZmlnLFxuICAgIGZpbHRlcnM6IEZpbHRlclN0YXRlLFxuICAgIG1ldHJpY3M6IFNpZ25hbE1ldHJpY3MsXG4gICAgaXNQbGF5aW5nU2NyZWVuOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICB0aGlzLmN1cnJlbnRNaXNzaW9uID0gbWlzc2lvbjtcbiAgICB0aGlzLmN1cnJlbnRGaWx0ZXJzID0gZmlsdGVycztcbiAgICB0aGlzLmN1cnJlbnRNZXRyaWNzID0gbWV0cmljcztcblxuICAgIGlmICghdGhpcy5kc3BSdW5uaW5nIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQpIHJldHVybjtcblxuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgc21vb3RoID0gMC4wNDtcblxuICAgIC8vIE1vbml0b3Igdm9sdW1lIChxdWlldCBvbiB0aXRsZSBzY3JlZW4sIGFjdGl2ZSBkdXJpbmcgZ2FtZXBsYXkgaWYgbW9uaXRvciBpcyBvbilcbiAgICBjb25zdCB0YXJnZXRNb25pdG9yID0gaXNQbGF5aW5nU2NyZWVuICYmIGZpbHRlcnMuc2lnbmFsTW9uaXRvck9uID8gMC4yNSA6IDAuMDtcbiAgICB0aGlzLm1vbml0b3JHYWluPy5nYWluLnNldFRhcmdldEF0VGltZSh0YXJnZXRNb25pdG9yLCBub3csIHNtb290aCk7XG5cbiAgICAvLyBVcGRhdGUgY2xlYW4gdGFyZ2V0IG1lbG9keSBub3Rlc1xuICAgIGNvbnN0IG5vdGVTdGVwID0gTWF0aC5mbG9vcih0aGlzLnNpbVRpbWUgKiAyLjIpO1xuICAgIGlmIChub3RlU3RlcCAhPT0gdGhpcy5sYXN0Tm90ZVN0ZXAgJiYgdGhpcy5jbGVhbk9zYzEgJiYgdGhpcy5jbGVhbk9zYzIpIHtcbiAgICAgIHRoaXMubGFzdE5vdGVTdGVwID0gbm90ZVN0ZXA7XG4gICAgICBjb25zdCBzY2FsZXM6IFJlY29yZDxNaXNzaW9uQ29uZmlnWydzaWduYWxUeXBlJ10sIG51bWJlcltdPiA9IHtcbiAgICAgICAgc3R1ZGlvX21lbG9keTogWzI2MS42MywgMjkzLjY2LCAzMjkuNjMsIDM5Mi4wLCA0NDAuMCwgMzkyLjAsIDMyOS42MywgMjkzLjY2XSxcbiAgICAgICAgc2Vuc29yX2NoaW1lOiBbNDQwLjAsIDU1NC4zNywgNjU5LjI1LCA4ODAuMCwgNjU5LjI1LCA1NTQuMzddLFxuICAgICAgICBhY291c3RpY19wYWQ6IFsyMjAuMCwgMjYxLjYzLCAzMjkuNjMsIDI5My42NiwgMjQ2Ljk0LCAyOTMuNjZdLFxuICAgICAgICBzcGFjZV9iZWFjb246IFszMjkuNjMsIDQ5My44OCwgNjU5LjI1LCA0OTMuODgsIDM5Mi4wLCA1ODcuMzNdLFxuICAgICAgICBtYXN0ZXJfc3R1ZGlvOiBbMjYxLjYzLCAzMjkuNjMsIDM5Mi4wLCA1MjMuMjUsIDQ0MC4wLCAzOTIuMCwgMzI5LjYzLCAyOTMuNjZdLFxuICAgICAgfTtcbiAgICAgIGNvbnN0IG5vdGVzID0gc2NhbGVzW21pc3Npb24uc2lnbmFsVHlwZV07XG4gICAgICBjb25zdCBmMSA9IG5vdGVzW25vdGVTdGVwICUgbm90ZXMubGVuZ3RoXTtcbiAgICAgIHRoaXMuY2xlYW5Pc2MxLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoZjEsIG5vdywgMC4wMyk7XG4gICAgICB0aGlzLmNsZWFuT3NjMi5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGYxICogMS41LCBub3csIDAuMDMpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBpbnRlcmZlcmVuY2UgbGV2ZWxzXG4gICAgY29uc3QgaW5mID0gbWlzc2lvbi5pbnRlcmZlcmVuY2U7XG4gICAgdGhpcy5odW1HYWluPy5nYWluLnNldFRhcmdldEF0VGltZShpbmYuaHVtNjBIeiAqIDAuMjQsIG5vdywgc21vb3RoKTtcbiAgICBpZiAodGhpcy5odW1Pc2MgJiYgaW5mLmh1bUZyZXEpIHtcbiAgICAgIHRoaXMuaHVtT3NjLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoaW5mLmh1bUZyZXEsIG5vdywgc21vb3RoKTtcbiAgICB9XG4gICAgdGhpcy5oaXNzR2Fpbj8uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoaW5mLmhpZ2hGcmVxSGlzcyAqIDAuMTYsIG5vdywgc21vb3RoKTtcblxuICAgIC8vIEZvciBjYWJpbiByb2FyLCB3ZSBkaXJlY3RseSBtb2R1bGF0ZSB0aGUgYXVkaWJsZSByb2FyIGxldmVsIGJ5IGFuY1Jlc2lkdWFsRmFjdG9yXG4gICAgLy8gc28gdGhlIHBsYXllciBoZWFycyB0cnVlIHNtb290aCBjYW5jZWxsYXRpb24gdG8gc2lsZW5jZSBhdCAxODBcdTAwQjAgLyBHYWluIDEuMDAhXG4gICAgY29uc3QgcmVzaWR1YWxSb2FyID0gaW5mLmNhYmluUm9hciAqIGFuY1Jlc2lkdWFsRmFjdG9yKGZpbHRlcnMpO1xuICAgIHRoaXMucm9hckdhaW4/LmdhaW4uc2V0VGFyZ2V0QXRUaW1lKE1hdGgubWluKDAuMzIsIHJlc2lkdWFsUm9hciAqIDAuMjQpLCBub3csIHNtb290aCk7XG4gICAgLy8gS2VlcCBhdXhpbGlhcnkgQU5DIG9zYyBxdWlldCB1bmxlc3MgQU5DIGlzIG1pc3VzZWQgb24gYSBub24tcm9hciBtaXNzaW9uXG4gICAgY29uc3QgYW5jTWlzdXNlID0gZmlsdGVycy5hbmNFbmFibGVkICYmIGluZi5jYWJpblJvYXIgPCAwLjA1ID8gZmlsdGVycy5hbmNHYWluICogMC4xMiA6IDA7XG4gICAgdGhpcy5hbmNHYWluTm9kZT8uZ2Fpbi5zZXRUYXJnZXRBdFRpbWUoYW5jTWlzdXNlLCBub3csIHNtb290aCk7XG5cbiAgICAvLyBVcGRhdGUgQmlxdWFkIGZpbHRlcnNcbiAgICBpZiAodGhpcy5ub3RjaE5vZGUpIHtcbiAgICAgIHRoaXMubm90Y2hOb2RlLnR5cGUgPSBmaWx0ZXJzLm5vdGNoRW5hYmxlZCA/ICdub3RjaCcgOiAnYWxscGFzcyc7XG4gICAgICB0aGlzLm5vdGNoTm9kZS5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGZpbHRlcnMubm90Y2hGcmVxLCBub3csIHNtb290aCk7XG4gICAgICB0aGlzLm5vdGNoTm9kZS5RLnNldFRhcmdldEF0VGltZShmaWx0ZXJzLm5vdGNoUSwgbm93LCBzbW9vdGgpO1xuICAgIH1cbiAgICBpZiAodGhpcy5sb3dQYXNzTm9kZSkge1xuICAgICAgdGhpcy5sb3dQYXNzTm9kZS50eXBlID0gZmlsdGVycy5sb3dQYXNzRW5hYmxlZCA/ICdsb3dwYXNzJyA6ICdhbGxwYXNzJztcbiAgICAgIHRoaXMubG93UGFzc05vZGUuZnJlcXVlbmN5LnNldFRhcmdldEF0VGltZShmaWx0ZXJzLmxvd1Bhc3NGcmVxLCBub3csIHNtb290aCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmhpZ2hQYXNzTm9kZSkge1xuICAgICAgdGhpcy5oaWdoUGFzc05vZGUudHlwZSA9IGZpbHRlcnMuaGlnaFBhc3NFbmFibGVkID8gJ2hpZ2hwYXNzJyA6ICdhbGxwYXNzJztcbiAgICAgIHRoaXMuaGlnaFBhc3NOb2RlLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoZmlsdGVycy5oaWdoUGFzc0ZyZXEsIG5vdywgc21vb3RoKTtcbiAgICB9XG5cbiAgICAvLyBPdmVyLWN1dCBkaXN0b3J0aW9uIGNyYWNrbGUgd2FybmluZyFcbiAgICBjb25zdCBjcmFja2xlTGV2ZWwgPVxuICAgICAgaXNQbGF5aW5nU2NyZWVuICYmIG1ldHJpY3Mub3ZlckN1dFdhcm5pbmdcbiAgICAgICAgPyBNYXRoLm1pbigwLjI4LCAoKDY4IC0gbWV0cmljcy5zaWduYWxJbnRlZ3JpdHkpIC8gNjgpICogMC4zMiArIDAuMDYpXG4gICAgICAgIDogMDtcbiAgICB0aGlzLmNyYWNrbGVHYWluPy5nYWluLnNldFRhcmdldEF0VGltZShjcmFja2xlTGV2ZWwsIG5vdywgMC4wNSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U2ltVGltZSgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnNpbVRpbWU7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIC8vIC0tLSBQcm9jZWR1cmFsIFVJICYgRmVlZGJhY2sgU0ZYIHJvdXRlZCB0aHJvdWdoIGF1ZGlvLnNmeEdhaW4gLS0tXG5cbiAgcHVibGljIHBsYXlLbm9iVGljayhwaXRjaFJhdGlvID0gMC41KTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg1MjAgKyBwaXRjaFJhdGlvICogMzQwLCBub3cpO1xuICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA1LCBub3cpO1xuICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAyNSk7XG4gICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgZy5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgMC4wMyk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN3aXRjaENsaWNrKGVuYWJsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShlbmFibGVkID8gNDIwIDogMzIwLCBub3cpO1xuICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZShlbmFibGVkID8gNzgwIDogMTkwLCBub3cgKyAwLjA2NSk7XG4gICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMTQsIG5vdyk7XG4gICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDcpO1xuICAgIG9zYy5jb25uZWN0KGcpO1xuICAgIGcuY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDgpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTdWNjZXNzRmFuZmFyZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIGNvbnN0IHQwID0gbm93ICsgaWR4ICogMC4wOTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdDApO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0MCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiwgdDAgKyAwLjAyKTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0MCArIDAuNDIpO1xuICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0MCk7XG4gICAgICBvc2Muc3RvcCh0MCArIDAuNDUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQb3B1cENoaW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBbNDQwLCA2NTkuMjVdLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBjb25zdCB0MCA9IG5vdyArIGlkeCAqIDAuMDc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQwKTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA5LCB0MCk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdDAgKyAwLjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0MCk7XG4gICAgICBvc2Muc3RvcCh0MCArIDAuMjIpO1xuICAgIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0Q2FyZCwgVHV0b3JpYWxTdGVwIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxzdHJpbmcsIENvbmNlcHRDYXJkPiA9IHtcbiAgdGltZV92c19mcmVxOiB7XG4gICAgaWQ6ICd0aW1lX3ZzX2ZyZXEnLFxuICAgIHRpdGxlOiAnVGltZSBEb21haW4gdnMuIEZyZXF1ZW5jeSBEb21haW4nLFxuICAgIHN1YnRpdGxlOiAnU2VlaW5nIHRoZSBIaWRkZW4gUmVjaXBlIEluc2lkZSBBbnkgU291bmQnLFxuICAgIGtleVRlcm06ICdGb3VyaWVyIFRyYW5zZm9ybSAoRkZUKScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ0V2ZXJ5IG1lc3N5IHNvdW5kIGlzIGFjdHVhbGx5IGEgcmVjaXBlIG9mIHB1cmUgbXVzaWNhbCB3YXZlcyAoc2luZSB3YXZlcykgc3RhY2tlZCB0b2dldGhlci4gVGhlIFRpbWUgdmlldyBzaG93cyBob3cgbG91ZCB0aGUgd2F2ZSBpcyBtb21lbnQtYnktbW9tZW50LiBUaGUgRnJlcXVlbmN5IHZpZXcgcnVucyBhIEZvdXJpZXIgVHJhbnNmb3JtIHRvIHNlcGFyYXRlIGV2ZXJ5IHBpdGNoIGludG8gZ2xvd2luZyB2ZXJ0aWNhbCBzcGlrZXMhJyxcbiAgICBob3dJdFdvcmtzOlxuICAgICAgJ1N3aXRjaCBiZXR3ZWVuIFRJTUUsIEZSRVEsIGFuZCBEVUFMIHZpZXdzIHRvIGNvbXBhcmUgdGhlbS4gSW4gdGhlIFRpbWUgdmlldywgYmFja2dyb3VuZCBodW0gbWFrZXMgdGhlIHNtb290aCBtZWxvZHkgbG9vayB3b2JibHkuIEluIHRoZSBGcmVxdWVuY3kgdmlldywgdGhhdCBleGFjdCBodW0gc3RhbmRzIG91dCBsaWtlIGEgdGFsbCByZWQgdG93ZXIgYXQgNjAgSHouJyxcbiAgICByZWFsV29ybGRFeGFtcGxlOlxuICAgICAgJ0F1ZGlvIGVuZ2luZWVycywgc29uZy1yZWNvZ25pdGlvbiBhcHBzLCBtZWRpY2FsIEVDRyBoZWFydCBtb25pdG9ycywgYW5kIHZvaWNlIGFzc2lzdGFudHMgYWxsIHVzZSBGYXN0IEZvdXJpZXIgVHJhbnNmb3JtcyAoRkZUKSBldmVyeSBtaWxsaXNlY29uZCB0byByZWFkIGhpZGRlbiBmcmVxdWVuY2llcy4nLFxuICAgIGRpYWdyYW1UeXBlOiAndGltZV92c19mcmVxJyxcbiAgfSxcbiAgbm90Y2hfNjBoejoge1xuICAgIGlkOiAnbm90Y2hfNjBoeicsXG4gICAgdGl0bGU6ICdOb3RjaCBGaWx0ZXJzICYgVGhlIDYwIEh6IFBvd2VyIEh1bScsXG4gICAgc3VidGl0bGU6ICdTdXJnaWNhbCBGcmVxdWVuY3kgUmVtb3ZhbCcsXG4gICAga2V5VGVybTogJ05vdGNoIEZpbHRlciAmIFEtRmFjdG9yJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBOb3RjaCBGaWx0ZXIgYWN0cyBsaWtlIHByZWNpc2lvbiBhY291c3RpYyB0d2VlemVyczogaXQgcmVtb3ZlcyBvbmUgdmVyeSBzcGVjaWZpYyBmcmVxdWVuY3kgd2hpbGUgbGVhdmluZyBhbGwgdGhlIG5lYXJieSBtdXNpY2FsIG5vdGVzIHVudG91Y2hlZC4nLFxuICAgIGhvd0l0V29ya3M6XG4gICAgICAnVHVybiB0aGUgTm90Y2ggRnJlcXVlbmN5IGtub2IgdG8gNjAgSHogdG8gYWltIGRpcmVjdGx5IGF0IHRoZSByZWQgaHVtIHNwaWtlLiBVc2UgdGhlIFEgKFdpZHRoKSBrbm9iIHRvIG1ha2UgdGhlIGN1dCBuYXJyb3cgYW5kIHN1cmdpY2FsXHUyMDE0aWYgUSBpcyB0b28gbG93ICh0b28gd2lkZSksIHlvdSB3aWxsIGFjY2lkZW50YWxseSBzY29vcCBvdXQgdGhlIHdhcm0gbWVsb2R5IHRvbyEnLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnTm9ydGggQW1lcmljYW4gd2FsbCBvdXRsZXRzIGFsdGVybmF0ZSBlbGVjdHJpY2l0eSBhdCA2MCBjeWNsZXMgcGVyIHNlY29uZCAoNjAgSHopLiBTdHVkaW8gbWljcm9waG9uZXMgYW5kIGVsZWN0cmljIGd1aXRhcnMgcGljayB1cCB0aGlzIGh1bSB0aHJvdWdoIGNhYmxlcywgc28gc291bmQgZW5naW5lZXJzIHVzZSBhIDYwIEh6IG5vdGNoIGZpbHRlciB0byBlcmFzZSBpdCBjbGVhbmx5LicsXG4gICAgZGlhZ3JhbVR5cGU6ICdub3RjaF82MGh6JyxcbiAgfSxcbiAgbG93X2hpZ2hfcGFzczoge1xuICAgIGlkOiAnbG93X2hpZ2hfcGFzcycsXG4gICAgdGl0bGU6ICdMb3ctUGFzcyAmIEhpZ2gtUGFzcyBGaWx0ZXJzJyxcbiAgICBzdWJ0aXRsZTogJ0tlZXBpbmcgV2hhdCBNYXR0ZXJzLCBCbG9ja2luZyB0aGUgRWRnZXMnLFxuICAgIGtleVRlcm06ICdDdXRvZmYgRnJlcXVlbmN5JyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnQSBMb3ctUGFzcyBGaWx0ZXIgbGV0cyBsb3cgcGl0Y2hlcyBwYXNzIHRocm91Z2ggd2hpbGUgYmxvY2tpbmcgaGlnaC1waXRjaGVkIHN0YXRpYyBoaXNzLiBBIEhpZ2gtUGFzcyBGaWx0ZXIgZG9lcyB0aGUgb3Bwb3NpdGU6IGl0IGxldHMgaGlnaCBwaXRjaGVzIHBhc3Mgd2hpbGUgYmxvY2tpbmcgZGVlcCBydW1ibGUuJyxcbiAgICBob3dJdFdvcmtzOlxuICAgICAgJ1dhdGNoIHRoZSBnbG93aW5nIGZpbHRlciBjdXJ2ZSBvbiB0aGUgRnJlcXVlbmN5IHNjb3BlISBMb3dlciB0aGUgTG93LVBhc3MgY3V0b2ZmIGtub2IgdW50aWwgdGhlIHJlZCBoaWdoLWZyZXF1ZW5jeSBzdGF0aWMgaGlzcyBkcm9wcyBhd2F5XHUyMDE0YnV0IHN0b3AgYmVmb3JlIHlvdSBzbGljZSBpbnRvIHRoZSBicmlnaHQgbWVsb2R5IHBlYWtzLCBvciB0aGUgc2lnbmFsIHdpbGwgY3JhY2tsZSBhbmQgc291bmQgbXVmZmxlZC4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnV2VhdGhlciBzZW5zb3JzLCBCbHVldG9vdGggY2FsbHMsIGFuZCBiYWJ5IG1vbml0b3JzIHVzZSBsb3ctcGFzcyBhbmQgaGlnaC1wYXNzIGZpbHRlcnMgdG8gYmxvY2sgd2luZCBydW1ibGUgYW5kIGVsZWN0cm9uaWMgcmFkaW8gaGlzcyBzbyB2b2ljZXMgYW5kIHNlbnNvciBjaGltZXMgc3RheSBjcnlzdGFsIGNsZWFyLicsXG4gICAgZGlhZ3JhbVR5cGU6ICdsb3dfaGlnaF9wYXNzJyxcbiAgfSxcbiAgYW5jX3BoYXNlOiB7XG4gICAgaWQ6ICdhbmNfcGhhc2UnLFxuICAgIHRpdGxlOiAnUGhhc2UgSW52ZXJzaW9uICYgQWN0aXZlIE5vaXNlIENhbmNlbGxhdGlvbicsXG4gICAgc3VidGl0bGU6ICdGaWdodGluZyBTb3VuZCBXaXRoIE9wcG9zaXRlIFNvdW5kJyxcbiAgICBrZXlUZXJtOiAnRGVzdHJ1Y3RpdmUgSW50ZXJmZXJlbmNlICgxODBcdTAwQjAgUGhhc2UpJyxcbiAgICBwbGFpbkRlZmluaXRpb246XG4gICAgICAnV2hlbiB0d28gaWRlbnRpY2FsIHdhdmVzIG1lZXQgY29tcGxldGVseSB1cHNpZGUtZG93biAoMTgwXHUwMEIwIG91dCBvZiBwaGFzZSksIHRoZSBwZWFrIG9mIG9uZSB3YXZlIGZpbGxzIHRoZSB2YWxsZXkgb2YgdGhlIG90aGVyXHUyMDE0YWRkaW5nIHVwIHRvIGluc3RhbnQgc2lsZW5jZSEnLFxuICAgIGhvd0l0V29ya3M6XG4gICAgICAnRW5hYmxlIHRoZSBBTkMgKEFudGktTm9pc2UpIHN3aXRjaCBhbmQgd2F0Y2ggdGhlIGN5YW4gaW52ZXJ0ZWQgd2F2ZSBhcHBlYXIgb24gdGhlIFRpbWUgc2NvcGUuIERpYWwgdGhlIFBoYXNlIGtub2IgdG8gMTgwXHUwMEIwIGFuZCBtYXRjaCB0aGUgQU5DIEdhaW4gdG8gMS4wMCB0byBjYW5jZWwgb3V0IHRoZSBhaXJwbGFuZSBjYWJpbiByb2FyIHdpdGhvdXQgdG91Y2hpbmcgdGhlIG11c2ljIScsXG4gICAgcmVhbFdvcmxkRXhhbXBsZTpcbiAgICAgICdNb2Rlcm4gbm9pc2UtY2FuY2VsaW5nIGhlYWRwaG9uZXMgaGF2ZSB0aW55IG91dGVyIG1pY3JvcGhvbmVzIHRoYXQgbGlzdGVuIHRvIGFpcnBsYW5lIGVuZ2luZSByb2FyIGFuZCBpbW1lZGlhdGVseSBwbGF5IGFuIHVwc2lkZS1kb3duIGFudGktbm9pc2Ugd2F2ZSBpbnRvIHlvdXIgZWFycy4nLFxuICAgIGRpYWdyYW1UeXBlOiAnYW5jX3BoYXNlJyxcbiAgfSxcbiAgb3ZlcmN1dDoge1xuICAgIGlkOiAnb3ZlcmN1dCcsXG4gICAgdGl0bGU6ICdTaWduYWwgSW50ZWdyaXR5ICYgT3Zlci1GaWx0ZXJpbmcnLFxuICAgIHN1YnRpdGxlOiAnV2h5IFN1cmdpY2FsIFByZWNpc2lvbiBNYXR0ZXJzJyxcbiAgICBrZXlUZXJtOiAnU2lnbmFsIEludGVncml0eScsXG4gICAgcGxhaW5EZWZpbml0aW9uOlxuICAgICAgJ1JlbW92aW5nIG5vaXNlIGlzIG9ubHkgaGFsZiB0aGUgam9iXHUyMDE0eW91IGFsc28gaGF2ZSB0byBwcm90ZWN0IHRoZSByZWFsIGF1ZGlvISBJZiB5b3VyIGZpbHRlciBjdXRzIHRvbyBkZWVwIGludG8gdGhlIG11c2ljIG9yIHNlbnNvciB0b25lcywgdGhlIHNvdW5kIGRpc3RvcnRzIGFuZCBsb3NlcyBpbXBvcnRhbnQgaW5mb3JtYXRpb24uJyxcbiAgICBob3dJdFdvcmtzOlxuICAgICAgJ0tlZXAgYW4gZXllIG9uIHRoZSBTaWduYWwgSW50ZWdyaXR5IG1ldGVyLiBJZiB5b3UgaGVhciBjcmFja2xpbmcgc3RhdGljIGZ1enogYW5kIHNlZSB0aGUgYW1iZXIgd2FybmluZyBmbGFzaCwgd2lkZW4geW91ciBMb3ctUGFzcy9IaWdoLVBhc3MgYmFuZCBvciBpbmNyZWFzZSB5b3VyIE5vdGNoIFEgc28gdGhlIGN1dCBzdGF5cyB0aWdodCBhcm91bmQgdGhlIGludGVyZmVyZW5jZS4nLFxuICAgIHJlYWxXb3JsZEV4YW1wbGU6XG4gICAgICAnSW4gcmFkaW8gYXN0cm9ub215IGFuZCBob3NwaXRhbCBtb25pdG9ycywgb3Zlci1maWx0ZXJpbmcgY2FuIGFjY2lkZW50YWxseSBlcmFzZSBhIHJlYWwgZGlzY292ZXJ5IG9yIGEgaGVhcnRiZWF0IHNpZ25hbCwgc28gZW5naW5lZXJzIGNhcmVmdWxseSBiYWxhbmNlIG5vaXNlIHJlbW92YWwgYWdhaW5zdCBzaWduYWwgcHJlc2VydmF0aW9uLicsXG4gICAgZGlhZ3JhbVR5cGU6ICdvdmVyY3V0JyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBJTlRST19UVVRPUklBTF9TVEVQUzogVHV0b3JpYWxTdGVwW10gPSBbXG4gIHtcbiAgICBpZDogJ3N0ZXBfdmlld3MnLFxuICAgIHRpdGxlOiAnU3RlcCAxIG9mIDQgXHUyMDE0IEV4cGxvcmUgVGltZSAmIEZyZXF1ZW5jeScsXG4gICAgaW5zdHJ1Y3Rpb246XG4gICAgICAnTG9vayBhdCB0aGUgZHVhbCBvc2NpbGxvc2NvcGVzISBUaGUgdG9wL2xlZnQgc2hvd3MgdGhlIGxpdmUgVGltZSB3YXZlLCBhbmQgdGhlIHJhaW5ib3cgc3BlY3RydW0gc2hvd3MgRnJlcXVlbmN5IChGRlQpLiBUYXAgdGhlIEZSRVEgYnV0dG9uIHRvIHpvb20gaW4gb24gdGhlIHNoYXJwIHJlZCA2MCBIeiBzcGlrZSwgb3IgRFVBTCB0byBzZWUgYm90aC4nLFxuICAgIHRhcmdldFNlbGVjdG9yOiAnI3ZpZXctbW9kZS1ncm91cCcsXG4gICAgY2hlY2tDb21wbGV0ZTogKHsgdmlld01vZGUgfSkgPT4gdmlld01vZGUgPT09ICdmcmVxJyB8fCB2aWV3TW9kZSA9PT0gJ3RpbWUnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGVwX25vdGNoX29uJyxcbiAgICB0aXRsZTogJ1N0ZXAgMiBvZiA0IFx1MjAxNCBBY3RpdmF0ZSB0aGUgTm90Y2ggRmlsdGVyJyxcbiAgICBpbnN0cnVjdGlvbjpcbiAgICAgICdUaGF0IHRhbGwgcmVkIHRvd2VyIGF0IDYwIEh6IGlzIGVsZWN0cmljYWwgaHVtIGZyb20gc3R1ZGlvIHBvd2VyIGxpbmVzLiBUYXAgdGhlIE5PVENIIHN3aXRjaCB0byB0dXJuIG9uIHlvdXIgc3VyZ2ljYWwgTm90Y2ggRmlsdGVyLicsXG4gICAgdGFyZ2V0U2VsZWN0b3I6ICcjbW9kdWxlLW5vdGNoJyxcbiAgICBjaGVja0NvbXBsZXRlOiAoeyBmaWx0ZXJzIH0pID0+IGZpbHRlcnMubm90Y2hFbmFibGVkLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdGVwX25vdGNoX3R1bmUnLFxuICAgIHRpdGxlOiAnU3RlcCAzIG9mIDQgXHUyMDE0IFR1bmUgdG8gNjAgSHonLFxuICAgIGluc3RydWN0aW9uOlxuICAgICAgJ0RyYWcgdGhlIE5PVENIIEZSRVEga25vYiAob3IgdGFwIHRoZSBcdTIyMTIgLyArIGJ1dHRvbnMpIHVudGlsIGl0IGhpdHMgfjYwIEh6LiBXYXRjaCB0aGUgc2hhcnAgcmVkIHBlYWsgZmxhdHRlbiBpbnRvIGNsZWFuIGJhY2tncm91bmQgbm9pc2UhJyxcbiAgICB0YXJnZXRTZWxlY3RvcjogJyNrbm9iLW5vdGNoLWZyZXEnLFxuICAgIGNoZWNrQ29tcGxldGU6ICh7IGZpbHRlcnMgfSkgPT5cbiAgICAgIGZpbHRlcnMubm90Y2hFbmFibGVkICYmIE1hdGguYWJzKGZpbHRlcnMubm90Y2hGcmVxIC0gNjApIDw9IDUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0ZXBfbG9jaycsXG4gICAgdGl0bGU6ICdTdGVwIDQgb2YgNCBcdTIwMTQgTG9jayBDbGVhbiBTaWduYWwnLFxuICAgIGluc3RydWN0aW9uOlxuICAgICAgJ0tlZXAgU2lnbmFsIEludGVncml0eSBoaWdoIChhZGp1c3QgTm90Y2ggUSBhcm91bmQgNlx1MjAxMzEyIHNvIHlvdSBkb25cdTIwMTl0IG92ZXItY3V0IHRoZSBtZWxvZHkpLiBIb2xkIGNsYXJpdHkgYWJvdmUgODUlIHRvIGVhcm4geW91ciBmaXJzdCBEaWdpdGFsIENyZXN0IENlcnRpZmljYXRlIScsXG4gICAgdGFyZ2V0U2VsZWN0b3I6ICcjbWV0cmljcy1iYXInLFxuICAgIGNoZWNrQ29tcGxldGU6ICh7IG1ldHJpY3MgfSkgPT4gbWV0cmljcy5taXNzaW9uUGFzc2VkLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IE1pc3Npb25Db25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBNSVNTSU9OUzogTWlzc2lvbkNvbmZpZ1tdID0gW1xuICB7XG4gICAgaWQ6ICdzdHVkaW9fNjBoel9odW0nLFxuICAgIG51bWJlcjogMSxcbiAgICB0aXRsZTogJ1N0dWRpbyA2MCBIeiBQb3dlciBIdW0nLFxuICAgIHNob3J0VGl0bGU6ICdNMTogNjBIeiBIdW0nLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6ICdSZWNvcmRpbmcgU3R1ZGlvIFx1MjAxNCBNaWNyb3Bob25lIENhYmxlIEludGVyZmVyZW5jZScsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnQSBzY2hvb2wgYmFuZFx1MjAxOXMgYWNvdXN0aWMgc3R1ZGlvIHRyYWNrIGhhcyBwaWNrZWQgdXAgYSBsb3VkIDYwIEh6IGJ1enogZnJvbSBhIG5lYXJieSB3YWxsIG91dGxldC4gU3BvdCB0aGUgc2hhcnAgcmVkIHNwaWtlIG9uIHRoZSBGRlQgc3BlY3RydW0gYW5kIHN1cmdpY2FsbHkgbm90Y2ggaXQgb3V0IScsXG4gICAgb2JqZWN0aXZlU3VtbWFyeTogJ0VuYWJsZSBOb3RjaCBGaWx0ZXIsIHR1bmUgbmVhciA2MCBIeiwgYW5kIGtlZXAgUSBuYXJyb3cgKFx1MjI2NSA0KSB0byBwcm90ZWN0IHRoZSBtZWxvZHkuJyxcbiAgICBzaWduYWxUeXBlOiAnc3R1ZGlvX21lbG9keScsXG4gICAgc2lnbmFsQmFuZEh6OiBbMjEwLCAxNDAwXSxcbiAgICBpbnRlcmZlcmVuY2U6IHtcbiAgICAgIGh1bTYwSHo6IDAuOTIsXG4gICAgICBoaWdoRnJlcUhpc3M6IDAuMCxcbiAgICAgIGNhYmluUm9hcjogMC4wLFxuICAgICAgaHVtRnJlcTogNjAsXG4gICAgfSxcbiAgICBhdmFpbGFibGVUb29sczoge1xuICAgICAgbm90Y2g6IHRydWUsXG4gICAgICBsb3dQYXNzOiBmYWxzZSxcbiAgICAgIGhpZ2hQYXNzOiBmYWxzZSxcbiAgICAgIGFuYzogZmFsc2UsXG4gICAgfSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsndGltZV92c19mcmVxJywgJ25vdGNoXzYwaHonXSxcbiAgICBwYXNzQ3JpdGVyaWE6IHtcbiAgICAgIG1pbkNsYXJpdHk6IDg1LFxuICAgICAgbWluSW50ZWdyaXR5OiA3NSxcbiAgICAgIG1heE5vaXNlUmVtYWluaW5nOiAxOCxcbiAgICB9LFxuICAgIGNyZXN0VGl0bGU6ICdGb3VyaWVyIEZyZXF1ZW5jeSBTcGVjaWFsaXN0JyxcbiAgICBjcmVzdFNraWxsOiAnRkZUIFNwZWN0cmFsIERpYWdub3NpcyAmIDYwIEh6IE5vdGNoIEZpbHRlcmluZycsXG4gICAgY3Jlc3RCYWRnZUNvbG9yOiAnIzM4YmRmOCcsXG4gICAgaGludDogJ1R1cm4gT04gdGhlIE5vdGNoIHN3aXRjaCwgZGlhbCBOb3RjaCBGcmVxIHRvIDYwIEh6LCBhbmQgc2V0IFEgYmV0d2VlbiA2IGFuZCAxNCBzbyB0aGUgbWVsb2R5IHN0YXlzIGludGFjdC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzZW5zb3Jfc3RhdGljX2NsZWFudXAnLFxuICAgIG51bWJlcjogMixcbiAgICB0aXRsZTogJ1dlYXRoZXIgU2Vuc29yIFN0YXRpYyBDbGVhbnVwJyxcbiAgICBzaG9ydFRpdGxlOiAnTTI6IFN0YXRpYyBIaXNzJyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnUm9vZnRvcCBXZWF0aGVyIFN0YXRpb24gXHUyMDE0IEhpZ2gtRnJlcXVlbmN5IFJhZGlvIEhpc3MnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0Egcm9vZnRvcCB3ZWF0aGVyIHN0YXRpb25cdTIwMTlzIGNoaW1lIHNpZ25hbCBpcyBidXJpZWQgdW5kZXIgc2hhcnAgaGlnaC1mcmVxdWVuY3kgc3RhdGljIGhpc3MgYWJvdmUgMiw4MDAgSHouIEVuZ2FnZSB0aGUgTG93LVBhc3MgRmlsdGVyIHRvIHN3ZWVwIGF3YXkgdGhlIGhpc3Mgd2l0aG91dCBtdWZmbGluZyB0aGUgY2hpbWUhJyxcbiAgICBvYmplY3RpdmVTdW1tYXJ5OiAnRW5hYmxlIExvdy1QYXNzIEZpbHRlciBhbmQgbG93ZXIgdGhlIGN1dG9mZiB0byB+MSw0MDBcdTIwMTMyLDQwMCBIeiB0byBjbGVhciB0aGUgaGlzcy4nLFxuICAgIHNpZ25hbFR5cGU6ICdzZW5zb3JfY2hpbWUnLFxuICAgIHNpZ25hbEJhbmRIejogWzMyMCwgMTE1MF0sXG4gICAgaW50ZXJmZXJlbmNlOiB7XG4gICAgICBodW02MEh6OiAwLjAsXG4gICAgICBoaWdoRnJlcUhpc3M6IDAuODgsXG4gICAgICBjYWJpblJvYXI6IDAuMCxcbiAgICB9LFxuICAgIGF2YWlsYWJsZVRvb2xzOiB7XG4gICAgICBub3RjaDogdHJ1ZSxcbiAgICAgIGxvd1Bhc3M6IHRydWUsXG4gICAgICBoaWdoUGFzczogdHJ1ZSxcbiAgICAgIGFuYzogZmFsc2UsXG4gICAgfSxcbiAgICBpbnRyb0NvbmNlcHRJZHM6IFsnbG93X2hpZ2hfcGFzcyddLFxuICAgIHBhc3NDcml0ZXJpYToge1xuICAgICAgbWluQ2xhcml0eTogODQsXG4gICAgICBtaW5JbnRlZ3JpdHk6IDc1LFxuICAgICAgbWF4Tm9pc2VSZW1haW5pbmc6IDIwLFxuICAgIH0sXG4gICAgY3Jlc3RUaXRsZTogJ0JhbmRwYXNzIFNpZ25hbCBBcmNoaXRlY3QnLFxuICAgIGNyZXN0U2tpbGw6ICdMb3ctUGFzcyAmIEhpZ2gtUGFzcyBGcmVxdWVuY3kgU2N1bHB0aW5nJyxcbiAgICBjcmVzdEJhZGdlQ29sb3I6ICcjYTg1NWY3JyxcbiAgICBoaW50OiAnVHVybiBPTiBMb3ctUGFzcyBhbmQgcm9sbCB0aGUgY3V0b2ZmIGRvd24gdG8gYXJvdW5kIDEsNjAwXHUyMDEzMiwyMDAgSHouIERvblx1MjAxOXQgZ28gYmVsb3cgMSwwMDAgSHogb3IgeW91XHUyMDE5bGwgb3Zlci1jdXQgdGhlIGNoaW1lIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhYmluX3JvYXJfYW5jJyxcbiAgICBudW1iZXI6IDMsXG4gICAgdGl0bGU6ICdDYWJpbiBSb2FyIEFjdGl2ZSBOb2lzZSBDYW5jZWxpbmcnLFxuICAgIHNob3J0VGl0bGU6ICdNMzogQ2FiaW4gQU5DJyxcbiAgICByZWFsV29ybGRDb250ZXh0OiAnUGFzc2VuZ2VyIEFpcnBsYW5lIFx1MjAxNCBBY3RpdmUgTm9pc2UtQ2FuY2VsaW5nIEhlYWRwaG9uZXMnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0xvdy1mcmVxdWVuY3kgZW5naW5lIHJvYXIgaXMgZmxvb2RpbmcgYSB0cmF2ZWxlclx1MjAxOXMgaGVhZHBob25lcy4gSW5zdGVhZCBvZiBjdXR0aW5nIHRoZSBiYXNzIG91dCBvZiB0aGUgbXVzaWMsIGZpcmUgYW4gdXBzaWRlLWRvd24gQW50aS1Ob2lzZSB3YXZlICgxODBcdTAwQjAgcGhhc2UpIHRvIGNhbmNlbCB0aGUgcm9hciBpbnRvIHNpbGVuY2UhJyxcbiAgICBvYmplY3RpdmVTdW1tYXJ5OiAnRW5hYmxlIEFOQyBQaGFzZS1JbnZlcnNpb24sIGFsaWduIFBoYXNlIHRvIDE4MFx1MDBCMCwgYW5kIG1hdGNoIEFOQyBHYWluIG5lYXIgMS4wMC4nLFxuICAgIHNpZ25hbFR5cGU6ICdhY291c3RpY19wYWQnLFxuICAgIHNpZ25hbEJhbmRIejogWzE4MCwgMTgwMF0sXG4gICAgaW50ZXJmZXJlbmNlOiB7XG4gICAgICBodW02MEh6OiAwLjAsXG4gICAgICBoaWdoRnJlcUhpc3M6IDAuMCxcbiAgICAgIGNhYmluUm9hcjogMC45NCxcbiAgICB9LFxuICAgIGF2YWlsYWJsZVRvb2xzOiB7XG4gICAgICBub3RjaDogdHJ1ZSxcbiAgICAgIGxvd1Bhc3M6IHRydWUsXG4gICAgICBoaWdoUGFzczogdHJ1ZSxcbiAgICAgIGFuYzogdHJ1ZSxcbiAgICB9LFxuICAgIGludHJvQ29uY2VwdElkczogWydhbmNfcGhhc2UnXSxcbiAgICBwYXNzQ3JpdGVyaWE6IHtcbiAgICAgIG1pbkNsYXJpdHk6IDg2LFxuICAgICAgbWluSW50ZWdyaXR5OiA3OCxcbiAgICAgIG1heE5vaXNlUmVtYWluaW5nOiAxNixcbiAgICB9LFxuICAgIGNyZXN0VGl0bGU6ICdBY3RpdmUgTm9pc2UgQ2FuY2VsbGF0aW9uIEVuZ2luZWVyJyxcbiAgICBjcmVzdFNraWxsOiAnUGhhc2UgSW52ZXJzaW9uICYgRGVzdHJ1Y3RpdmUgV2F2ZSBJbnRlcmZlcmVuY2UnLFxuICAgIGNyZXN0QmFkZ2VDb2xvcjogJyMyMmQzZWUnLFxuICAgIGhpbnQ6ICdTd2l0Y2ggT04gQU5DIEFudGktTm9pc2UsIGRpYWwgUGhhc2UgdG8gMTgwXHUwMEIwLCBhbmQgc2V0IEFOQyBHYWluIHRvIDEuMDAuIFdhdGNoIHRoZSBjeWFuIHdhdmUgbWlycm9yIHRoZSByb2FyIGluIFRpbWUgdmlldyEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkZWVwX3NwYWNlX3RlbGVtZXRyeScsXG4gICAgbnVtYmVyOiA0LFxuICAgIHRpdGxlOiAnRHVhbC1UaHJlYXQgVGVsZW1ldHJ5IFJlc2N1ZScsXG4gICAgc2hvcnRUaXRsZTogJ000OiBEdWFsIEZpbHRlcicsXG4gICAgcmVhbFdvcmxkQ29udGV4dDogJ09ic2VydmF0b3J5IERpc2ggXHUyMDE0IFBvd2VyIEh1bSArIFNvbGFyIFJhZGlvIFN0YXRpYycsXG4gICAgYnJpZWZpbmc6XG4gICAgICAnQSBjbGVhbiBvYnNlcnZhdG9yeSBiZWFjb24gaXMgaGl0IGJ5IEJPVEggYSA2MCBIeiBnZW5lcmF0b3IgaHVtIEFORCBoaWdoLWZyZXF1ZW5jeSBzb2xhciBzdGF0aWMgaGlzcyEgQ29tYmluZSBhIHN1cmdpY2FsIE5vdGNoIEZpbHRlciB3aXRoIGEgTG93LVBhc3MgRmlsdGVyIHdoaWxlIGtlZXBpbmcgU2lnbmFsIEludGVncml0eSBoaWdoLicsXG4gICAgb2JqZWN0aXZlU3VtbWFyeTogJ05vdGNoIG91dCA2MCBIeiBodW0gQU5EIHJvbGwgb2ZmIGhpZ2gtZnJlcXVlbmN5IGhpc3Mgd2l0aCBMb3ctUGFzcyB3aXRob3V0IG92ZXItY3V0dGluZy4nLFxuICAgIHNpZ25hbFR5cGU6ICdzcGFjZV9iZWFjb24nLFxuICAgIHNpZ25hbEJhbmRIejogWzI4MCwgMTIwMF0sXG4gICAgaW50ZXJmZXJlbmNlOiB7XG4gICAgICBodW02MEh6OiAwLjg1LFxuICAgICAgaGlnaEZyZXFIaXNzOiAwLjgyLFxuICAgICAgY2FiaW5Sb2FyOiAwLjAsXG4gICAgICBodW1GcmVxOiA2MCxcbiAgICB9LFxuICAgIGF2YWlsYWJsZVRvb2xzOiB7XG4gICAgICBub3RjaDogdHJ1ZSxcbiAgICAgIGxvd1Bhc3M6IHRydWUsXG4gICAgICBoaWdoUGFzczogdHJ1ZSxcbiAgICAgIGFuYzogdHJ1ZSxcbiAgICB9LFxuICAgIGludHJvQ29uY2VwdElkczogWydvdmVyY3V0J10sXG4gICAgcGFzc0NyaXRlcmlhOiB7XG4gICAgICBtaW5DbGFyaXR5OiA4NSxcbiAgICAgIG1pbkludGVncml0eTogNzQsXG4gICAgICBtYXhOb2lzZVJlbWFpbmluZzogMTgsXG4gICAgfSxcbiAgICBjcmVzdFRpdGxlOiAnU3BlY3RyYWwgUmVzdG9yYXRpb24gU3BlY2lhbGlzdCcsXG4gICAgY3Jlc3RTa2lsbDogJ011bHRpLVN0YWdlIE5vdGNoICsgTG93LVBhc3MgU2lnbmFsIENsZWFudXAnLFxuICAgIGNyZXN0QmFkZ2VDb2xvcjogJyNmNTllMGInLFxuICAgIGhpbnQ6ICdFbmFibGUgTm90Y2ggYXQgNjAgSHogKFEgfiA4KSBBTkQgZW5hYmxlIExvdy1QYXNzIGFyb3VuZCAxLDcwMFx1MjAxMzIsMjAwIEh6LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21hc3Rlcl9hY291c3RpY19sYWInLFxuICAgIG51bWJlcjogNSxcbiAgICB0aXRsZTogJ01hc3RlciBBY291c3RpYyBMYWIgQ2hhbGxlbmdlJyxcbiAgICBzaG9ydFRpdGxlOiAnTTU6IE1hc3RlciBMYWInLFxuICAgIHJlYWxXb3JsZENvbnRleHQ6ICdNb2JpbGUgQnJvYWRjYXN0IFZhbiBcdTIwMTQgRnVsbC1TcGVjdHJ1bSBGaWVsZCBSZWNvcmRpbmcnLFxuICAgIGJyaWVmaW5nOlxuICAgICAgJ0ZpbmFsIGNlcnRpZmljYXRpb24hIEEgbGl2ZSBicm9hZGNhc3QgZmVlZCBmcm9tIGEgbW9iaWxlIHZhbiBoYXMgNjAgSHogZ2VuZXJhdG9yIGh1bSwgaGlnaC1mcmVxdWVuY3kgd2lyZWxlc3Mgc3RhdGljLCBBTkQgZW5naW5lIGNhYmluIHJvYXIgYWxsIGF0IG9uY2UuIERlcGxveSBldmVyeSB0b29sIGluIHRoZSBsYWIhJyxcbiAgICBvYmplY3RpdmVTdW1tYXJ5OiAnQ29tYmluZSA2MCBIeiBOb3RjaCArIExvdy1QYXNzIEhpc3MgQ3V0ICsgMTgwXHUwMEIwIEFOQyBQaGFzZSBJbnZlcnNpb24gY2xlYW5seS4nLFxuICAgIHNpZ25hbFR5cGU6ICdtYXN0ZXJfc3R1ZGlvJyxcbiAgICBzaWduYWxCYW5kSHo6IFsyMjAsIDE1MDBdLFxuICAgIGludGVyZmVyZW5jZToge1xuICAgICAgaHVtNjBIejogMC44NSxcbiAgICAgIGhpZ2hGcmVxSGlzczogMC43OCxcbiAgICAgIGNhYmluUm9hcjogMC44OCxcbiAgICAgIGh1bUZyZXE6IDYwLFxuICAgIH0sXG4gICAgYXZhaWxhYmxlVG9vbHM6IHtcbiAgICAgIG5vdGNoOiB0cnVlLFxuICAgICAgbG93UGFzczogdHJ1ZSxcbiAgICAgIGhpZ2hQYXNzOiB0cnVlLFxuICAgICAgYW5jOiB0cnVlLFxuICAgIH0sXG4gICAgaW50cm9Db25jZXB0SWRzOiBbXSxcbiAgICBwYXNzQ3JpdGVyaWE6IHtcbiAgICAgIG1pbkNsYXJpdHk6IDg2LFxuICAgICAgbWluSW50ZWdyaXR5OiA3MixcbiAgICAgIG1heE5vaXNlUmVtYWluaW5nOiAxOCxcbiAgICB9LFxuICAgIGNyZXN0VGl0bGU6ICdNYXN0ZXIgU2lnbmFsIFByb2Nlc3NpbmcgRW5naW5lZXInLFxuICAgIGNyZXN0U2tpbGw6ICdGdWxsLVNwZWN0cnVtIEZvdXJpZXIgRmlsdGVyaW5nICYgQWN0aXZlIE5vaXNlIENhbmNlbGxhdGlvbicsXG4gICAgY3Jlc3RCYWRnZUNvbG9yOiAnI2VjNDg5OScsXG4gICAgaGludDogJ1VzZSBhbGwgdGhyZWU6IE5vdGNoIGF0IDYwIEh6IChRIH4gOCksIExvdy1QYXNzIGFyb3VuZCAxLDkwMFx1MjAxMzIsNDAwIEh6LCBhbmQgQU5DIGF0IDE4MFx1MDBCMCAvIEdhaW4gMS4wMCEnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZURlZmF1bHRGaWx0ZXJzKCk6IHtcbiAgbm90Y2hFbmFibGVkOiBib29sZWFuO1xuICBub3RjaEZyZXE6IG51bWJlcjtcbiAgbm90Y2hROiBudW1iZXI7XG4gIGxvd1Bhc3NFbmFibGVkOiBib29sZWFuO1xuICBsb3dQYXNzRnJlcTogbnVtYmVyO1xuICBoaWdoUGFzc0VuYWJsZWQ6IGJvb2xlYW47XG4gIGhpZ2hQYXNzRnJlcTogbnVtYmVyO1xuICBhbmNFbmFibGVkOiBib29sZWFuO1xuICBhbmNQaGFzZURlZzogbnVtYmVyO1xuICBhbmNHYWluOiBudW1iZXI7XG4gIHNpZ25hbE1vbml0b3JPbjogYm9vbGVhbjtcbn0ge1xuICByZXR1cm4ge1xuICAgIG5vdGNoRW5hYmxlZDogZmFsc2UsXG4gICAgbm90Y2hGcmVxOiAxNDAsXG4gICAgbm90Y2hROiA2LjAsXG4gICAgbG93UGFzc0VuYWJsZWQ6IGZhbHNlLFxuICAgIGxvd1Bhc3NGcmVxOiA4NTAwLFxuICAgIGhpZ2hQYXNzRW5hYmxlZDogZmFsc2UsXG4gICAgaGlnaFBhc3NGcmVxOiAyNSxcbiAgICBhbmNFbmFibGVkOiBmYWxzZSxcbiAgICBhbmNQaGFzZURlZzogNDAsXG4gICAgYW5jR2FpbjogMC42NSxcbiAgICBzaWduYWxNb25pdG9yT246IHRydWUsXG4gIH07XG59XG4iLCAiaW1wb3J0IHtcbiAgYW5jUmVzaWR1YWxGYWN0b3IsXG4gIGNvbWJpbmVkRmlsdGVyR2FpbkF0LFxufSBmcm9tICcuLi9hdWRpby9TaWduYWxFbmdpbmUnO1xuaW1wb3J0IHR5cGUgeyBGaWx0ZXJTdGF0ZSwgTWlzc2lvbkNvbmZpZywgU2lnbmFsTWV0cmljcywgVmlld01vZGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IE1JTl9GUkVRID0gMjA7XG5jb25zdCBNQVhfRlJFUSA9IDEwMDAwO1xuY29uc3QgTE9HX01JTiA9IE1hdGgubG9nMTAoTUlOX0ZSRVEpO1xuY29uc3QgTE9HX01BWCA9IE1hdGgubG9nMTAoTUFYX0ZSRVEpO1xuXG5mdW5jdGlvbiBmcmVxVG9Ob3JtKGY6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heChNSU5fRlJFUSwgTWF0aC5taW4oTUFYX0ZSRVEsIGYpKTtcbiAgcmV0dXJuIChNYXRoLmxvZzEwKGNsYW1wZWQpIC0gTE9HX01JTikgLyAoTE9HX01BWCAtIExPR19NSU4pO1xufVxuXG5mdW5jdGlvbiBub3JtVG9GcmVxKG46IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBuKSk7XG4gIHJldHVybiBNYXRoLnBvdygxMCwgTE9HX01JTiArIGNsYW1wZWQgKiAoTE9HX01BWCAtIExPR19NSU4pKTtcbn1cblxuLyoqXG4gKiBSYWluYm93IGZyZXF1ZW5jeSBncmFkaWVudCBzcGFubmluZyBmcm9tIGRlZXAgaW5kaWdvIGxvd3MgdG8gYnJpZ2h0IHZpb2xldCBoaWdocy5cbiAqL1xuZnVuY3Rpb24gY3JlYXRlUmFpbmJvd0dyYWRpZW50KFxuICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgeDA6IG51bWJlcixcbiAgeDE6IG51bWJlcixcbiAgYWxwaGEgPSAxXG4pOiBDYW52YXNHcmFkaWVudCB7XG4gIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoeDAsIDAsIHgxLCAwKTtcbiAgZ3JhZC5hZGRDb2xvclN0b3AoMC4wLCBgcmdiYSg2NywgNTYsIDIwMiwgJHthbHBoYX0pYCk7ICAgLy8gRGVlcCBJbmRpZ28gKGxvd3MpXG4gIGdyYWQuYWRkQ29sb3JTdG9wKDAuMTgsIGByZ2JhKDM3LCA5OSwgMjM1LCAke2FscGhhfSlgKTsgIC8vIEVsZWN0cmljIEJsdWVcbiAgZ3JhZC5hZGRDb2xvclN0b3AoMC4zOCwgYHJnYmEoNiwgMTgyLCAyMTIsICR7YWxwaGF9KWApOyAgLy8gTHVtaW5vdXMgQ3lhblxuICBncmFkLmFkZENvbG9yU3RvcCgwLjU2LCBgcmdiYSgxNiwgMTg1LCAxMjksICR7YWxwaGF9KWApOyAvLyBFbWVyYWxkXG4gIGdyYWQuYWRkQ29sb3JTdG9wKDAuNzIsIGByZ2JhKDI0NSwgMTU4LCAxMSwgJHthbHBoYX0pYCk7IC8vIEFtYmVyIEdvbGRcbiAgZ3JhZC5hZGRDb2xvclN0b3AoMC44NiwgYHJnYmEoMjM2LCA3MiwgMTUzLCAke2FscGhhfSlgKTsgLy8gTWFnZW50YVxuICBncmFkLmFkZENvbG9yU3RvcCgxLjAsIGByZ2JhKDE5MiwgMTMyLCAyNTIsICR7YWxwaGF9KWApOyAvLyBCcmlnaHQgVmlvbGV0IChoaWdocylcbiAgcmV0dXJuIGdyYWQ7XG59XG5cbmludGVyZmFjZSBQcm9iZVN0YXRlIHtcbiAgYWN0aXZlOiBib29sZWFuO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE9zY2lsbG9zY29wZVJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gODAwO1xuICBwcml2YXRlIGhlaWdodCA9IDQwMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIHByb2JlOiBQcm9iZVN0YXRlID0geyBhY3RpdmU6IGZhbHNlLCB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgb25GcmVxSW5zcGVjdD86IChmcmVxSHo6IG51bWJlcikgPT4gdm9pZDtcbiAgcHJpdmF0ZSBsYXN0RnJlcVJlY3QgPSB7IHg6IDAsIHk6IDAsIHc6IDAsIGg6IDAgfTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCBvbkZyZXFJbnNwZWN0PzogKGZyZXFIejogbnVtYmVyKSA9PiB2b2lkKSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgb3NjaWxsb3Njb3BlIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMub25GcmVxSW5zcGVjdCA9IG9uRnJlcUluc3BlY3Q7XG4gICAgdGhpcy5iaW5kUG9pbnRlckV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kUG9pbnRlckV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCB1cGRhdGVQcm9iZSA9IChlOiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIHRoaXMucHJvYmUueCA9IGUuY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIHRoaXMucHJvYmUueSA9IGUuY2xpZW50WSAtIHJlY3QudG9wO1xuICAgICAgdGhpcy5wcm9iZS5hY3RpdmUgPSB0cnVlO1xuICAgIH07XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHVwZGF0ZVByb2JlKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICB1cGRhdGVQcm9iZShlKTtcbiAgICAgIGNvbnN0IGZyID0gdGhpcy5sYXN0RnJlcVJlY3Q7XG4gICAgICBpZiAoXG4gICAgICAgIGZyLncgPiAwICYmXG4gICAgICAgIHRoaXMucHJvYmUueCA+PSBmci54ICYmXG4gICAgICAgIHRoaXMucHJvYmUueCA8PSBmci54ICsgZnIudyAmJlxuICAgICAgICB0aGlzLnByb2JlLnkgPj0gZnIueSAmJlxuICAgICAgICB0aGlzLnByb2JlLnkgPD0gZnIueSArIGZyLmhcbiAgICAgICkge1xuICAgICAgICBjb25zdCBub3JtID0gKHRoaXMucHJvYmUueCAtIGZyLngpIC8gZnIudztcbiAgICAgICAgY29uc3QgaHogPSBNYXRoLnJvdW5kKG5vcm1Ub0ZyZXEobm9ybSkpO1xuICAgICAgICB0aGlzLm9uRnJlcUluc3BlY3Q/Lihoeik7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmxlYXZlJywgKCkgPT4ge1xuICAgICAgdGhpcy5wcm9iZS5hY3RpdmUgPSBmYWxzZTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgyNjAsIE1hdGguZmxvb3IocmVjdC53aWR0aCkpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgxODAsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQpKTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGlmICh0aGlzLmNhbnZhcy53aWR0aCAhPT0gTWF0aC5mbG9vcih3ICogdGhpcy5kcHIpIHx8IHRoaXMuY2FudmFzLmhlaWdodCAhPT0gTWF0aC5mbG9vcihoICogdGhpcy5kcHIpKSB7XG4gICAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodyAqIHRoaXMuZHByKTtcbiAgICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IoaCAqIHRoaXMuZHByKTtcbiAgICB9XG4gICAgdGhpcy53aWR0aCA9IHc7XG4gICAgdGhpcy5oZWlnaHQgPSBoO1xuICB9XG5cbiAgcHVibGljIHJlbmRlcihcbiAgICB0aW1lU2VjOiBudW1iZXIsXG4gICAgdmlld01vZGU6IFZpZXdNb2RlLFxuICAgIG1pc3Npb246IE1pc3Npb25Db25maWcsXG4gICAgZmlsdGVyczogRmlsdGVyU3RhdGUsXG4gICAgbWV0cmljczogU2lnbmFsTWV0cmljc1xuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gRGVlcCBsdW1pbm91cyBvYnNpZGlhbi1pbmRpZ28gbGFiIHNjcmVlbiBiYWNrZ3JvdW5kXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDYwOTE2JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgY29uc3QgcGFkID0gdGhpcy53aWR0aCA8IDUyMCA/IDggOiAxMjtcbiAgICBjb25zdCBnYXAgPSB0aGlzLndpZHRoIDwgNTIwID8gOCA6IDEyO1xuXG4gICAgaWYgKHZpZXdNb2RlID09PSAndGltZScpIHtcbiAgICAgIHRoaXMubGFzdEZyZXFSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiAwLCBoOiAwIH07XG4gICAgICB0aGlzLmRyYXdUaW1lU2NvcGUoXG4gICAgICAgIGN0eCxcbiAgICAgICAgcGFkLFxuICAgICAgICBwYWQsXG4gICAgICAgIHRoaXMud2lkdGggLSBwYWQgKiAyLFxuICAgICAgICB0aGlzLmhlaWdodCAtIHBhZCAqIDIsXG4gICAgICAgIHRpbWVTZWMsXG4gICAgICAgIG1pc3Npb24sXG4gICAgICAgIGZpbHRlcnMsXG4gICAgICAgIG1ldHJpY3NcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmICh2aWV3TW9kZSA9PT0gJ2ZyZXEnKSB7XG4gICAgICB0aGlzLmRyYXdGcmVxU2NvcGUoXG4gICAgICAgIGN0eCxcbiAgICAgICAgcGFkLFxuICAgICAgICBwYWQsXG4gICAgICAgIHRoaXMud2lkdGggLSBwYWQgKiAyLFxuICAgICAgICB0aGlzLmhlaWdodCAtIHBhZCAqIDIsXG4gICAgICAgIHRpbWVTZWMsXG4gICAgICAgIG1pc3Npb24sXG4gICAgICAgIGZpbHRlcnMsXG4gICAgICAgIG1ldHJpY3NcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERVQUwgbW9kZTogc2lkZS1ieS1zaWRlIG9uIHdpZGUgc2NyZWVucywgc3RhY2tlZCB2ZXJ0aWNhbGx5IG9uIG5hcnJvdy9wb3J0cmFpdCBzY3JlZW5zXG4gICAgICBjb25zdCBpc1NpZGVCeVNpZGUgPSB0aGlzLndpZHRoID49IDY4MDtcbiAgICAgIGlmIChpc1NpZGVCeVNpZGUpIHtcbiAgICAgICAgY29uc3QgcGFuZWxXID0gKHRoaXMud2lkdGggLSBwYWQgKiAyIC0gZ2FwKSAvIDI7XG4gICAgICAgIGNvbnN0IHBhbmVsSCA9IHRoaXMuaGVpZ2h0IC0gcGFkICogMjtcbiAgICAgICAgdGhpcy5kcmF3VGltZVNjb3BlKGN0eCwgcGFkLCBwYWQsIHBhbmVsVywgcGFuZWxILCB0aW1lU2VjLCBtaXNzaW9uLCBmaWx0ZXJzLCBtZXRyaWNzKTtcbiAgICAgICAgdGhpcy5kcmF3RnJlcVNjb3BlKGN0eCwgcGFkICsgcGFuZWxXICsgZ2FwLCBwYWQsIHBhbmVsVywgcGFuZWxILCB0aW1lU2VjLCBtaXNzaW9uLCBmaWx0ZXJzLCBtZXRyaWNzKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHBhbmVsVyA9IHRoaXMud2lkdGggLSBwYWQgKiAyO1xuICAgICAgICBjb25zdCBwYW5lbEggPSAodGhpcy5oZWlnaHQgLSBwYWQgKiAyIC0gZ2FwKSAvIDI7XG4gICAgICAgIHRoaXMuZHJhd1RpbWVTY29wZShjdHgsIHBhZCwgcGFkLCBwYW5lbFcsIHBhbmVsSCwgdGltZVNlYywgbWlzc2lvbiwgZmlsdGVycywgbWV0cmljcyk7XG4gICAgICAgIHRoaXMuZHJhd0ZyZXFTY29wZShjdHgsIHBhZCwgcGFkICsgcGFuZWxIICsgZ2FwLCBwYW5lbFcsIHBhbmVsSCwgdGltZVNlYywgbWlzc2lvbiwgZmlsdGVycywgbWV0cmljcyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhbmVsRnJhbWUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHRpdGxlOiBzdHJpbmcsXG4gICAgc3VidGl0bGU6IHN0cmluZyxcbiAgICBhY2NlbnRDb2xvcjogc3RyaW5nXG4gICk6IHsgaW5uZXJYOiBudW1iZXI7IGlubmVyWTogbnVtYmVyOyBpbm5lclc6IG51bWJlcjsgaW5uZXJIOiBudW1iZXIgfSB7XG4gICAgLy8gUGFuZWwgZ2xhc3MgYmFja2Ryb3BcbiAgICBjb25zdCBiZ0dyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoeCwgeSwgeCwgeSArIGgpO1xuICAgIGJnR3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwYTEwMjYnKTtcbiAgICBiZ0dyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDUwODE0Jyk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHgsIHksIHcsIGgsIDEwKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmdHcmFkO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoOTksIDEwMiwgMjQxLCAwLjM1KSc7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gSGVhZGVyIGJhclxuICAgIGNvbnN0IGhlYWRlckggPSAyNjtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTUsIDIzLCA1MiwgMC44NSknO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucm91bmRSZWN0KHggKyAxLCB5ICsgMSwgdyAtIDIsIGhlYWRlckgsIFs5LCA5LCAwLCAwXSk7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIFN0YXR1cyBMRUQgZG90XG4gICAgY3R4LmZpbGxTdHlsZSA9IGFjY2VudENvbG9yO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHggKyAxMywgeSArIGhlYWRlckggLyAyICsgMSwgMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2UyZThmMCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LmZpbGxUZXh0KHRpdGxlLCB4ICsgMjMsIHkgKyBoZWFkZXJIIC8gMiArIDEpO1xuXG4gICAgaWYgKHcgPiA0NDApIHtcbiAgICAgIGN0eC5mb250ID0gJzQwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjOTRhM2I4JztcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgY3R4LmZpbGxUZXh0KHN1YnRpdGxlLCB4ICsgdyAtIDEwLCB5ICsgaGVhZGVySCAvIDIgKyAxKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY29uc3QgbVggPSAxMDtcbiAgICBjb25zdCBtQm90dG9tID0gMjI7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlubmVyWDogeCArIG1YLFxuICAgICAgaW5uZXJZOiB5ICsgaGVhZGVySCArIDYsXG4gICAgICBpbm5lclc6IE1hdGgubWF4KDQwLCB3IC0gbVggKiAyKSxcbiAgICAgIGlubmVySDogTWF0aC5tYXgoNDAsIGggLSBoZWFkZXJIIC0gbUJvdHRvbSAtIDYpLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaW1lU2NvcGUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHRpbWVTZWM6IG51bWJlcixcbiAgICBtaXNzaW9uOiBNaXNzaW9uQ29uZmlnLFxuICAgIGZpbHRlcnM6IEZpbHRlclN0YXRlLFxuICAgIG1ldHJpY3M6IFNpZ25hbE1ldHJpY3NcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgaW5uZXIgPSB0aGlzLmRyYXdQYW5lbEZyYW1lKFxuICAgICAgY3R4LFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB3LFxuICAgICAgaCxcbiAgICAgICdUSU1FIERPTUFJTiBcdTIwMTQgT1NDSUxMT1NDT1BFJyxcbiAgICAgICdBbXBsaXR1ZGUgdnMuIFRpbWUgKG1zKScsXG4gICAgICBtZXRyaWNzLm92ZXJDdXRXYXJuaW5nID8gJyNmNTllMGInIDogJyMyMmQzZWUnXG4gICAgKTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgLy8gQ2xpcCB0byBzY29wZSBhcmVhXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yZWN0KGlubmVyLmlubmVyWCwgaW5uZXIuaW5uZXJZLCBpbm5lci5pbm5lclcsIGlubmVyLmlubmVySCk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIC8vIFJldGljbGUgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC4xMSknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IGNvbHMgPSA4O1xuICAgIGNvbnN0IHJvd3MgPSA0O1xuICAgIGZvciAobGV0IGMgPSAxOyBjIDwgY29sczsgYysrKSB7XG4gICAgICBjb25zdCBneCA9IGlubmVyLmlubmVyWCArIChpbm5lci5pbm5lclcgKiBjKSAvIGNvbHM7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGd4LCBpbm5lci5pbm5lclkpO1xuICAgICAgY3R4LmxpbmVUbyhneCwgaW5uZXIuaW5uZXJZICsgaW5uZXIuaW5uZXJIKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgciA9IDE7IHIgPCByb3dzOyByKyspIHtcbiAgICAgIGNvbnN0IGd5ID0gaW5uZXIuaW5uZXJZICsgKGlubmVyLmlubmVySCAqIHIpIC8gcm93cztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oaW5uZXIuaW5uZXJYLCBneSk7XG4gICAgICBjdHgubGluZVRvKGlubmVyLmlubmVyWCArIGlubmVyLmlubmVyVywgZ3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIENlbnRlciAwViBiYXNlbGluZVxuICAgIGNvbnN0IG1pZFkgPSBpbm5lci5pbm5lclkgKyBpbm5lci5pbm5lckggKiAwLjU7XG4gICAgY29uc3QgYW1wU2NhbGUgPSBpbm5lci5pbm5lckggKiAwLjM4O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMjgpJztcbiAgICBjdHguc2V0TGluZURhc2goWzQsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhpbm5lci5pbm5lclgsIG1pZFkpO1xuICAgIGN0eC5saW5lVG8oaW5uZXIuaW5uZXJYICsgaW5uZXIuaW5uZXJXLCBtaWRZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgIGNvbnN0IHNhbXBsZXMgPSBNYXRoLm1pbigyNjAsIE1hdGgubWF4KDEyMCwgTWF0aC5mbG9vcihpbm5lci5pbm5lclcgLyAyKSkpO1xuICAgIGNvbnN0IGluZiA9IG1pc3Npb24uaW50ZXJmZXJlbmNlO1xuICAgIGNvbnN0IGludGVncml0eUZhY3RvciA9IG1ldHJpY3Muc2lnbmFsSW50ZWdyaXR5IC8gMTAwO1xuICAgIGNvbnN0IGh1bUZyZXEgPSBpbmYuaHVtRnJlcSA/PyA2MDtcbiAgICBjb25zdCBhbmNQaGFzZVJhZCA9IChmaWx0ZXJzLmFuY1BoYXNlRGVnICogTWF0aC5QSSkgLyAxODA7XG5cbiAgICAvLyBIZWxwZXIgZm9yIGNsZWFuIG1lbG9keSB3YXZlZm9ybSBhdCBwaGFzZSB0IChpbiB3aW5kb3cgMC4uMC4wNDVzKVxuICAgIGNvbnN0IGNsZWFuV2F2ZSA9ICh0OiBudW1iZXIpOiBudW1iZXIgPT4ge1xuICAgICAgY29uc3QgbW9kID0gMC44NSArIDAuMTUgKiBNYXRoLnNpbih0aW1lU2VjICogMy4xKTtcbiAgICAgIGNvbnN0IGJhc2VGcmVxID0gbWlzc2lvbi5zaWduYWxUeXBlID09PSAnc2Vuc29yX2NoaW1lJyA/IDM4MCA6IDI1MDtcbiAgICAgIHJldHVybiAoXG4gICAgICAgIG1vZCAqXG4gICAgICAgICgwLjU1ICogTWF0aC5zaW4oMiAqIE1hdGguUEkgKiBiYXNlRnJlcSAqIHQgKyB0aW1lU2VjICogNy41KSArXG4gICAgICAgICAgMC4yNSAqIE1hdGguc2luKDIgKiBNYXRoLlBJICogKGJhc2VGcmVxICogMS41KSAqIHQgKyB0aW1lU2VjICogMTEuMikgK1xuICAgICAgICAgIDAuMTIgKiBNYXRoLnNpbigyICogTWF0aC5QSSAqIChiYXNlRnJlcSAqIDIuMCkgKiB0ICsgdGltZVNlYyAqIDUuNCkpXG4gICAgICApO1xuICAgIH07XG5cbiAgICBjb25zdCByb2FyV2F2ZSA9ICh0OiBudW1iZXIpOiBudW1iZXIgPT4ge1xuICAgICAgcmV0dXJuIChcbiAgICAgICAgMC43MiAqIE1hdGguc2luKDIgKiBNYXRoLlBJICogNjggKiB0ICsgdGltZVNlYyAqIDEyKSArXG4gICAgICAgIDAuMjggKiBNYXRoLnNpbigyICogTWF0aC5QSSAqIDEwOCAqIHQgKyB0aW1lU2VjICogMTYpXG4gICAgICApO1xuICAgIH07XG5cbiAgICAvLyAxLiBEaW0gR2hvc3QgVHJhY2U6IFJhdyBVbmZpbHRlcmVkIFNpZ25hbCAoc2hvd3Mgd2hhdCBub2lzZSBsb29rcyBsaWtlIGJlZm9yZSBmaWx0ZXJpbmcpXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgY29uc3QgdSA9IGkgLyBzYW1wbGVzO1xuICAgICAgY29uc3QgcHggPSBpbm5lci5pbm5lclggKyB1ICogaW5uZXIuaW5uZXJXO1xuICAgICAgY29uc3QgdCA9IHUgKiAwLjA0MjtcbiAgICAgIGNvbnN0IHJhdyA9XG4gICAgICAgIGNsZWFuV2F2ZSh0KSAqIDAuNTUgK1xuICAgICAgICBpbmYuaHVtNjBIeiAqIDAuNTIgKiBNYXRoLnNpbigyICogTWF0aC5QSSAqIGh1bUZyZXEgKiB0ICsgdGltZVNlYyAqIDE4KSArXG4gICAgICAgIGluZi5jYWJpblJvYXIgKiAwLjUyICogcm9hcldhdmUodCkgK1xuICAgICAgICBpbmYuaGlnaEZyZXFIaXNzICogMC4yOCAqIE1hdGguc2luKDIgKiBNYXRoLlBJICogMTg1MCAqIHQgKyBpICogMi43ICsgdGltZVNlYyAqIDkwKTtcbiAgICAgIGNvbnN0IHB5ID0gbWlkWSAtIHJhdyAqIGFtcFNjYWxlO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNDQsIDYzLCA5NCwgMC4yNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxLjI1O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIDIuIElmIEFOQyBpcyBlbmFibGVkLCBkcmF3IHRoZSBjeWFuIGRhc2hlZCBBbnRpLU5vaXNlIFdhdmUgc28gcGxheWVycyBzZWUgcGhhc2UgaW52ZXJzaW9uIVxuICAgIGlmIChmaWx0ZXJzLmFuY0VuYWJsZWQpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgICBjb25zdCB1ID0gaSAvIHNhbXBsZXM7XG4gICAgICAgIGNvbnN0IHB4ID0gaW5uZXIuaW5uZXJYICsgdSAqIGlubmVyLmlubmVyVztcbiAgICAgICAgY29uc3QgdCA9IHUgKiAwLjA0MjtcbiAgICAgICAgY29uc3QgYW50aVJvYXIgPVxuICAgICAgICAgIGZpbHRlcnMuYW5jR2FpbiAqXG4gICAgICAgICAgMC41MiAqXG4gICAgICAgICAgKDAuNzIgKiBNYXRoLnNpbigyICogTWF0aC5QSSAqIDY4ICogdCArIHRpbWVTZWMgKiAxMiArIGFuY1BoYXNlUmFkKSArXG4gICAgICAgICAgICAwLjI4ICogTWF0aC5zaW4oMiAqIE1hdGguUEkgKiAxMDggKiB0ICsgdGltZVNlYyAqIDE2ICsgYW5jUGhhc2VSYWQpKTtcbiAgICAgICAgY29uc3QgcHkgPSBtaWRZIC0gYW50aVJvYXIgKiBhbXBTY2FsZTtcbiAgICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBjdHgubGluZVRvKHB4LCBweSk7XG4gICAgICB9XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg1NiwgMTg5LCAyNDgsIDAuNzgpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBjdHguc2V0TGluZURhc2goWzUsIDRdKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG4gICAgfVxuXG4gICAgLy8gMy4gUHJpbWFyeSBMdW1pbm91cyBGaWx0ZXJlZCBPdXRwdXQgV2F2ZWZvcm1cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc2FtcGxlczsgaSsrKSB7XG4gICAgICBjb25zdCB1ID0gaSAvIHNhbXBsZXM7XG4gICAgICBjb25zdCBweCA9IGlubmVyLmlubmVyWCArIHUgKiBpbm5lci5pbm5lclc7XG4gICAgICBjb25zdCB0ID0gdSAqIDAuMDQyO1xuXG4gICAgICBjb25zdCBjbGVhblBhcnQgPSBjbGVhbldhdmUodCkgKiAwLjU4ICogTWF0aC5tYXgoMC4xOCwgaW50ZWdyaXR5RmFjdG9yKTtcbiAgICAgIGNvbnN0IGh1bVBhcnQgPSBtZXRyaWNzLmh1bUxldmVsICogMC41MiAqIE1hdGguc2luKDIgKiBNYXRoLlBJICogaHVtRnJlcSAqIHQgKyB0aW1lU2VjICogMTgpO1xuICAgICAgY29uc3Qgcm9hclBhcnQgPSBtZXRyaWNzLnJvYXJMZXZlbCAqIDAuNTIgKiByb2FyV2F2ZSh0KTtcbiAgICAgIGNvbnN0IGhpc3NQYXJ0ID1cbiAgICAgICAgbWV0cmljcy5oaXNzTGV2ZWwgKiAwLjMgKiBNYXRoLnNpbigyICogTWF0aC5QSSAqIDE5NTAgKiB0ICsgaSAqIDMuMSArIHRpbWVTZWMgKiAxMTApO1xuXG4gICAgICAvLyBWaXN1YWwgY3JhY2tsZS9jbGlwcGluZyB3aGVuIG92ZXItY3V0dGluZyBkZXNpcmVkIHNpZ25hbFxuICAgICAgY29uc3Qgb3ZlckN1dEppdHRlciA9IG1ldHJpY3Mub3ZlckN1dFdhcm5pbmdcbiAgICAgICAgPyAoTWF0aC5zaW4oaSAqIDE5LjMgKyB0aW1lU2VjICogODUpICogMC4xOClcbiAgICAgICAgOiAwO1xuXG4gICAgICBjb25zdCBvdXRWYWwgPSBNYXRoLm1heCgtMS4xNSwgTWF0aC5taW4oMS4xNSwgY2xlYW5QYXJ0ICsgaHVtUGFydCArIHJvYXJQYXJ0ICsgaGlzc1BhcnQgKyBvdmVyQ3V0Sml0dGVyKSk7XG4gICAgICBjb25zdCBweSA9IG1pZFkgLSBvdXRWYWwgKiBhbXBTY2FsZTtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8ocHgsIHB5KTtcbiAgICB9XG5cbiAgICAvLyBHbG93IHBhc3NcbiAgICBjb25zdCB3YXZlU3Ryb2tlID0gbWV0cmljcy5vdmVyQ3V0V2FybmluZ1xuICAgICAgPyAnI2Y1OWUwYidcbiAgICAgIDogbWV0cmljcy5jbGFyaXR5ID49IG1pc3Npb24ucGFzc0NyaXRlcmlhLm1pbkNsYXJpdHlcbiAgICAgICAgPyAnIzM0ZDM5OSdcbiAgICAgICAgOiAnIzM4YmRmOCc7XG5cbiAgICBjdHguc2hhZG93Q29sb3IgPSB3YXZlU3Ryb2tlO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gd2F2ZVN0cm9rZTtcbiAgICBjdHgubGluZVdpZHRoID0gMi40O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gQm90dG9tIGF4aXMgbGFiZWxzICYgbGVnZW5kXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9ICc0MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsVGV4dCgnMCBtcycsIGlubmVyLmlubmVyWCwgaW5uZXIuaW5uZXJZICsgaW5uZXIuaW5uZXJIICsgNSk7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC5maWxsVGV4dCgnMjEgbXMnLCBpbm5lci5pbm5lclggKyBpbm5lci5pbm5lclcgKiAwLjUsIGlubmVyLmlubmVyWSArIGlubmVyLmlubmVySCArIDUpO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5maWxsVGV4dCgnNDIgbXMnLCBpbm5lci5pbm5lclggKyBpbm5lci5pbm5lclcsIGlubmVyLmlubmVyWSArIGlubmVyLmlubmVySCArIDUpO1xuXG4gICAgLy8gQ29tcGFjdCBsZWdlbmQgdG9wLXJpZ2h0IGluc2lkZSBzY29wZVxuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC5mb250ID0gJzYwMCAxMHB4IFwiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnO1xuICAgIGN0eC5maWxsU3R5bGUgPSB3YXZlU3Ryb2tlO1xuICAgIGN0eC5maWxsVGV4dCgnXHUyMDE0IENMRUFORUQgT1VUUFVUJywgaW5uZXIuaW5uZXJYICsgaW5uZXIuaW5uZXJXIC0gNCwgaW5uZXIuaW5uZXJZICsgNCk7XG4gICAgaWYgKGZpbHRlcnMuYW5jRW5hYmxlZCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMzhiZGY4JztcbiAgICAgIGN0eC5maWxsVGV4dCgnLS0tIEFOVEktTk9JU0UgV0FWRScsIGlubmVyLmlubmVyWCArIGlubmVyLmlubmVyVyAtIDQsIGlubmVyLmlubmVyWSArIDE4KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0ZyZXFTY29wZShcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgdGltZVNlYzogbnVtYmVyLFxuICAgIG1pc3Npb246IE1pc3Npb25Db25maWcsXG4gICAgZmlsdGVyczogRmlsdGVyU3RhdGUsXG4gICAgbWV0cmljczogU2lnbmFsTWV0cmljc1xuICApOiB2b2lkIHtcbiAgICBjb25zdCBpbm5lciA9IHRoaXMuZHJhd1BhbmVsRnJhbWUoXG4gICAgICBjdHgsXG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHcsXG4gICAgICBoLFxuICAgICAgJ0ZSRVFVRU5DWSBET01BSU4gXHUyMDE0IEZGVCBTUEVDVFJVTScsXG4gICAgICAnMjAgSHogXHUyMTkyIDEwIGtIeiAoTG9nIFNjYWxlKScsXG4gICAgICAnI2E4NTVmNydcbiAgICApO1xuICAgIHRoaXMubGFzdEZyZXFSZWN0ID0ge1xuICAgICAgeDogaW5uZXIuaW5uZXJYLFxuICAgICAgeTogaW5uZXIuaW5uZXJZLFxuICAgICAgdzogaW5uZXIuaW5uZXJXLFxuICAgICAgaDogaW5uZXIuaW5uZXJILFxuICAgIH07XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgucmVjdChpbm5lci5pbm5lclgsIGlubmVyLmlubmVyWSwgaW5uZXIuaW5uZXJXLCBpbm5lci5pbm5lckgpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICAvLyBGcmVxdWVuY3kgZ3JpZGxpbmVzIChsb2cgc2NhbGUpXG4gICAgY29uc3QgZ3JpZEZyZXFzID0gWzMwLCA2MCwgMTIwLCAyNTAsIDUwMCwgMTAwMCwgMjAwMCwgNDAwMCwgODAwMF07XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTM5LCA5MiwgMjQ2LCAwLjE0KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgZm9yIChjb25zdCBmIG9mIGdyaWRGcmVxcykge1xuICAgICAgY29uc3QgZ3ggPSBpbm5lci5pbm5lclggKyBmcmVxVG9Ob3JtKGYpICogaW5uZXIuaW5uZXJXO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhneCwgaW5uZXIuaW5uZXJZKTtcbiAgICAgIGN0eC5saW5lVG8oZ3gsIGlubmVyLmlubmVyWSArIGlubmVyLmlubmVySCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IHIgPSAxOyByIDw9IDM7IHIrKykge1xuICAgICAgY29uc3QgZ3kgPSBpbm5lci5pbm5lclkgKyAoaW5uZXIuaW5uZXJIICogcikgLyA0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhpbm5lci5pbm5lclgsIGd5KTtcbiAgICAgIGN0eC5saW5lVG8oaW5uZXIuaW5uZXJYICsgaW5uZXIuaW5uZXJXLCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gSGlnaGxpZ2h0IHVzZWZ1bCB0YXJnZXQgc2lnbmFsIGJhbmQgc29mdGx5XG4gICAgY29uc3QgW3NpZ0xvLCBzaWdIaV0gPSBtaXNzaW9uLnNpZ25hbEJhbmRIejtcbiAgICBjb25zdCBiYW5kWDAgPSBpbm5lci5pbm5lclggKyBmcmVxVG9Ob3JtKHNpZ0xvKSAqIGlubmVyLmlubmVyVztcbiAgICBjb25zdCBiYW5kWDEgPSBpbm5lci5pbm5lclggKyBmcmVxVG9Ob3JtKHNpZ0hpKSAqIGlubmVyLmlubmVyVztcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjA2KSc7XG4gICAgY3R4LmZpbGxSZWN0KGJhbmRYMCwgaW5uZXIuaW5uZXJZLCBNYXRoLm1heCg0LCBiYW5kWDEgLSBiYW5kWDApLCBpbm5lci5pbm5lckgpO1xuXG4gICAgLy8gRHJhdyBjcmlzcCBGRlQgc3BlY3RydW0gc3Bpa2VzIHdpdGggcmFpbmJvdyBpbmRpZ28tdG8tdmlvbGV0IGdyYWRpZW50IVxuICAgIGNvbnN0IGJpbnMgPSBNYXRoLm1pbigxMjgsIE1hdGgubWF4KDY0LCBNYXRoLmZsb29yKGlubmVyLmlubmVyVyAvIDQuMikpKTtcbiAgICBjb25zdCBiYXJXID0gaW5uZXIuaW5uZXJXIC8gYmlucztcbiAgICBjb25zdCByYWluYm93RmlsbCA9IGNyZWF0ZVJhaW5ib3dHcmFkaWVudChjdHgsIGlubmVyLmlubmVyWCwgaW5uZXIuaW5uZXJYICsgaW5uZXIuaW5uZXJXLCAwLjkyKTtcbiAgICBjb25zdCByYWluYm93R2xvdyA9IGNyZWF0ZVJhaW5ib3dHcmFkaWVudChjdHgsIGlubmVyLmlubmVyWCwgaW5uZXIuaW5uZXJYICsgaW5uZXIuaW5uZXJXLCAwLjI1KTtcblxuICAgIGNvbnN0IGluZiA9IG1pc3Npb24uaW50ZXJmZXJlbmNlO1xuICAgIGNvbnN0IGh1bUZyZXEgPSBpbmYuaHVtRnJlcSA/PyA2MDtcbiAgICBjb25zdCBhbmNSZXNpZCA9IGFuY1Jlc2lkdWFsRmFjdG9yKGZpbHRlcnMpO1xuXG4gICAgLy8gVXNlZnVsIGFjb3VzdGljIG1lbG9keSBoYXJtb25pYyBwZWFrc1xuICAgIGNvbnN0IGFjdGl2ZU5vdGUgPSAyNjAgKyA5NSAqIE1hdGguc2luKHRpbWVTZWMgKiAxLjkpO1xuICAgIGNvbnN0IHNpZ25hbFBlYWtzID1cbiAgICAgIG1pc3Npb24uc2lnbmFsVHlwZSA9PT0gJ3NlbnNvcl9jaGltZSdcbiAgICAgICAgPyBbXG4gICAgICAgICAgICB7IGY6IDQ0MCwgYTogMC42MiB9LFxuICAgICAgICAgICAgeyBmOiA2NjAsIGE6IDAuNTYgfSxcbiAgICAgICAgICAgIHsgZjogODgwLCBhOiAwLjUgfSxcbiAgICAgICAgICAgIHsgZjogMTA1MCwgYTogMC4zNCB9LFxuICAgICAgICAgIF1cbiAgICAgICAgOiBbXG4gICAgICAgICAgICB7IGY6IGFjdGl2ZU5vdGUsIGE6IDAuNjIgfSxcbiAgICAgICAgICAgIHsgZjogYWN0aXZlTm90ZSAqIDEuNSwgYTogMC40OCB9LFxuICAgICAgICAgICAgeyBmOiBhY3RpdmVOb3RlICogMi4wLCBhOiAwLjM4IH0sXG4gICAgICAgICAgICB7IGY6IGFjdGl2ZU5vdGUgKiAzLjAsIGE6IDAuMjQgfSxcbiAgICAgICAgICBdO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBiaW5zOyBpKyspIHtcbiAgICAgIGNvbnN0IHUgPSAoaSArIDAuNSkgLyBiaW5zO1xuICAgICAgY29uc3QgZiA9IG5vcm1Ub0ZyZXEodSk7XG4gICAgICBjb25zdCBnYWluID0gY29tYmluZWRGaWx0ZXJHYWluQXQoZiwgZmlsdGVycyk7XG5cbiAgICAgIC8vIEJhc2UgZ2VudGxlIG5vaXNlIGZsb29yXG4gICAgICBjb25zdCBub2lzZUZsb29yID0gMC4wNDUgKyAwLjAyNSAqIE1hdGguc2luKGkgKiAxLjkgKyB0aW1lU2VjICogMTIpO1xuXG4gICAgICAvLyBDbGVhbiBhY291c3RpYyBzaWduYWwgZW5lcmd5XG4gICAgICBsZXQgY2xlYW5FbmVyZ3kgPSAwO1xuICAgICAgZm9yIChjb25zdCBwayBvZiBzaWduYWxQZWFrcykge1xuICAgICAgICBjb25zdCBvY3REaXN0ID0gTWF0aC5hYnMoTWF0aC5sb2cyKGYgLyBway5mKSk7XG4gICAgICAgIGlmIChvY3REaXN0IDwgMC4zNSkge1xuICAgICAgICAgIGNsZWFuRW5lcmd5ICs9IHBrLmEgKiBNYXRoLmV4cCgtKG9jdERpc3QgKiBvY3REaXN0KSAvIDAuMDEyKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgY2xlYW5FbmVyZ3kgKj0gZ2FpbjtcblxuICAgICAgLy8gSW50ZXJmZXJlbmNlIGVuZXJnaWVzIChjb2xvcmVkIGNyaW1zb24tcmVkIHdoZW4gcHJvbWluZW50ISlcbiAgICAgIGxldCByZWRFbmVyZ3kgPSAwO1xuXG4gICAgICAvLyAxKSBTaGFycCA2MEh6IHBvd2VyIGdyaWQgaHVtIHNwaWtlXG4gICAgICBpZiAoaW5mLmh1bTYwSHogPiAwLjAxKSB7XG4gICAgICAgIGNvbnN0IGh1bU9jdCA9IE1hdGguYWJzKE1hdGgubG9nMihmIC8gaHVtRnJlcSkpO1xuICAgICAgICBjb25zdCBodW1QZWFrID0gaW5mLmh1bTYwSHogKiAwLjk2ICogTWF0aC5leHAoLShodW1PY3QgKiBodW1PY3QpIC8gMC4wMDIyKSAqIGdhaW47XG4gICAgICAgIGNvbnN0IGh1bUhhcm0gPSBpbmYuaHVtNjBIeiAqIDAuMjQgKiBNYXRoLmV4cCgtTWF0aC5wb3coTWF0aC5sb2cyKGYgLyAoaHVtRnJlcSAqIDIpKSwgMikgLyAwLjAwMykgKiBnYWluO1xuICAgICAgICByZWRFbmVyZ3kgKz0gaHVtUGVhayArIGh1bUhhcm07XG4gICAgICB9XG5cbiAgICAgIC8vIDIpIEhpZ2gtZnJlcXVlbmN5IHN0YXRpYyBoaXNzICg+IDI2MDAgSHopXG4gICAgICBpZiAoaW5mLmhpZ2hGcmVxSGlzcyA+IDAuMDEgJiYgZiA+IDIyMDApIHtcbiAgICAgICAgY29uc3QgcmFtcCA9IE1hdGgubWluKDEsIChmIC0gMjIwMCkgLyAxMTAwKTtcbiAgICAgICAgY29uc3QgZmxpY2tlciA9IDAuNjUgKyAwLjM1ICogTWF0aC5hYnMoTWF0aC5zaW4oaSAqIDQuNyArIHRpbWVTZWMgKiAyOCkpO1xuICAgICAgICByZWRFbmVyZ3kgKz0gaW5mLmhpZ2hGcmVxSGlzcyAqIDAuNjggKiByYW1wICogZmxpY2tlciAqIGdhaW47XG4gICAgICB9XG5cbiAgICAgIC8vIDMpIExvdy1mcmVxdWVuY3kgY2FiaW4gcm9hciAoNTBIeiAtIDE0MEh6KVxuICAgICAgaWYgKGluZi5jYWJpblJvYXIgPiAwLjAxKSB7XG4gICAgICAgIGNvbnN0IHJvYXIxID0gTWF0aC5leHAoLU1hdGgucG93KE1hdGgubG9nMihmIC8gNjgpLCAyKSAvIDAuMDQ1KTtcbiAgICAgICAgY29uc3Qgcm9hcjIgPSBNYXRoLmV4cCgtTWF0aC5wb3coTWF0aC5sb2cyKGYgLyAxMDgpLCAyKSAvIDAuMDQpO1xuICAgICAgICBjb25zdCByb2FyQW1wID0gaW5mLmNhYmluUm9hciAqIDAuODUgKiBNYXRoLm1pbigxLjIsIGFuY1Jlc2lkKSAqIGdhaW47XG4gICAgICAgIHJlZEVuZXJneSArPSByb2FyQW1wICogKDAuNzUgKiByb2FyMSArIDAuNDUgKiByb2FyMik7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHRvdGFsQW1wID0gTWF0aC5taW4oMC45OCwgbm9pc2VGbG9vciArIGNsZWFuRW5lcmd5ICsgcmVkRW5lcmd5KTtcbiAgICAgIGNvbnN0IGJ4ID0gaW5uZXIuaW5uZXJYICsgaSAqIGJhclc7XG4gICAgICBjb25zdCBiaCA9IHRvdGFsQW1wICogaW5uZXIuaW5uZXJIICogMC45MjtcbiAgICAgIGNvbnN0IGJ5ID0gaW5uZXIuaW5uZXJZICsgaW5uZXIuaW5uZXJIIC0gYmg7XG5cbiAgICAgIC8vIFN1YnRsZSB1bmRlci1nbG93IGJhclxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHJhaW5ib3dHbG93O1xuICAgICAgY3R4LmZpbGxSZWN0KGJ4LCBieSAtIDMsIE1hdGgubWF4KDEuNSwgYmFyVyAtIDEuMiksIGJoICsgMyk7XG5cbiAgICAgIC8vIE1haW4gY3Jpc3AgRkZUIGJhcjogYnJpZ2h0IGNyaW1zb24tcmVkIGlmIGludGVyZmVyZW5jZSBkb21pbmF0ZXMgdGhpcyBiaW4sIGVsc2UgcmFpbmJvdyBncmFkaWVudCFcbiAgICAgIGlmIChyZWRFbmVyZ3kgPiAwLjE0ICYmIHJlZEVuZXJneSA+IGNsZWFuRW5lcmd5ICogMC45KSB7XG4gICAgICAgIGNvbnN0IHJlZEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgYnksIDAsIGlubmVyLmlubmVyWSArIGlubmVyLmlubmVySCk7XG4gICAgICAgIHJlZEdyYWQuYWRkQ29sb3JTdG9wKDAsICcjZmYyZTU1Jyk7XG4gICAgICAgIHJlZEdyYWQuYWRkQ29sb3JTdG9wKDAuNjUsICcjZWY0NDQ0Jyk7XG4gICAgICAgIHJlZEdyYWQuYWRkQ29sb3JTdG9wKDEsICcjN2YxZDFkJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSByZWRHcmFkO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHJhaW5ib3dGaWxsO1xuICAgICAgfVxuICAgICAgY3R4LmZpbGxSZWN0KGJ4LCBieSwgTWF0aC5tYXgoMS41LCBiYXJXIC0gMS4yKSwgYmgpO1xuXG4gICAgICAvLyBMdW1pbm91cyBwZWFrIGNhcCBwaXhlbFxuICAgICAgY3R4LmZpbGxTdHlsZSA9IHJlZEVuZXJneSA+IDAuMTggPyAnI2ZlY2RkMycgOiAnI2Y4ZmFmYyc7XG4gICAgICBjdHguZmlsbFJlY3QoYngsIGJ5LCBNYXRoLm1heCgxLjUsIGJhclcgLSAxLjIpLCAyKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGxpdmUgRmlsdGVyIFJlc3BvbnNlIEN1cnZlIG92ZXJsYXkgKHNob3dzIE5vdGNoIGRpcCwgTG93LVBhc3MgJiBIaWdoLVBhc3Mgc2xvcGVzISlcbiAgICBjb25zdCBhbnlGaWx0ZXIgPSBmaWx0ZXJzLm5vdGNoRW5hYmxlZCB8fCBmaWx0ZXJzLmxvd1Bhc3NFbmFibGVkIHx8IGZpbHRlcnMuaGlnaFBhc3NFbmFibGVkO1xuICAgIGlmIChhbnlGaWx0ZXIpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGNvbnN0IGN1cnZlUHRzID0gMTQwO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gY3VydmVQdHM7IGkrKykge1xuICAgICAgICBjb25zdCB1ID0gaSAvIGN1cnZlUHRzO1xuICAgICAgICBjb25zdCBmID0gbm9ybVRvRnJlcSh1KTtcbiAgICAgICAgY29uc3QgZyA9IGNvbWJpbmVkRmlsdGVyR2FpbkF0KGYsIGZpbHRlcnMpO1xuICAgICAgICBjb25zdCBweCA9IGlubmVyLmlubmVyWCArIHUgKiBpbm5lci5pbm5lclc7XG4gICAgICAgIGNvbnN0IHB5ID0gaW5uZXIuaW5uZXJZICsgaW5uZXIuaW5uZXJIICogKDAuMTQgKyAoMSAtIGcpICogMC43OCk7XG4gICAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHB4LCBweSk7XG4gICAgICAgIGVsc2UgY3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMjUwLCAyMDQsIDIxLCAwLjkyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDI1MCwgMjA0LCAyMSwgMC42KSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDY7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgfVxuXG4gICAgLy8gQ2FsbG91dCBiYWRnZXMgZm9yIGFjdGl2ZSBpbnRlcmZlcmVuY2Ugc3Bpa2VzIHNvIEstMTIgbGVhcm5lcnMgaW1tZWRpYXRlbHkgc3BvdCB0aGVtXG4gICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBpZiAoaW5mLmh1bTYwSHogPiAwLjEgJiYgbWV0cmljcy5odW1MZXZlbCA+IDAuMTgpIHtcbiAgICAgIGNvbnN0IGh4ID0gaW5uZXIuaW5uZXJYICsgZnJlcVRvTm9ybShodW1GcmVxKSAqIGlubmVyLmlubmVyVztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMzksIDY4LCA2OCwgMC45MiknO1xuICAgICAgY3R4LmZpbGxUZXh0KGBcdTI1QkMgJHtodW1GcmVxfSBIeiBIVU1gLCBNYXRoLm1heChpbm5lci5pbm5lclggKyA0MiwgaHgpLCBpbm5lci5pbm5lclkgKyA1KTtcbiAgICB9XG4gICAgaWYgKGluZi5oaWdoRnJlcUhpc3MgPiAwLjEgJiYgbWV0cmljcy5oaXNzTGV2ZWwgPiAwLjIpIHtcbiAgICAgIGNvbnN0IHN4ID0gaW5uZXIuaW5uZXJYICsgZnJlcVRvTm9ybSg0ODAwKSAqIGlubmVyLmlubmVyVztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNDgsIDExMywgMTEzLCAwLjkyKSc7XG4gICAgICBjdHguZmlsbFRleHQoJ1x1MjVCQyBTVEFUSUMgSElTUycsIE1hdGgubWluKGlubmVyLmlubmVyWCArIGlubmVyLmlubmVyVyAtIDQ0LCBzeCksIGlubmVyLmlubmVyWSArIDUpO1xuICAgIH1cbiAgICBpZiAoaW5mLmNhYmluUm9hciA+IDAuMSAmJiBtZXRyaWNzLnJvYXJMZXZlbCA+IDAuMjIpIHtcbiAgICAgIGNvbnN0IHJ4ID0gaW5uZXIuaW5uZXJYICsgZnJlcVRvTm9ybSg4NSkgKiBpbm5lci5pbm5lclc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjUxLCAxNDYsIDYwLCAwLjk1KSc7XG4gICAgICBjdHguZmlsbFRleHQoJ1x1MjVCQyBDQUJJTiBST0FSJywgTWF0aC5tYXgoaW5uZXIuaW5uZXJYICsgNDYsIHJ4KSwgaW5uZXIuaW5uZXJZICsgMTkpO1xuICAgIH1cblxuICAgIC8vIEludGVyYWN0aXZlIGZyZXF1ZW5jeSBwcm9iZSBjcm9zc2hhaXJcbiAgICBpZiAoXG4gICAgICB0aGlzLnByb2JlLmFjdGl2ZSAmJlxuICAgICAgdGhpcy5wcm9iZS54ID49IGlubmVyLmlubmVyWCAmJlxuICAgICAgdGhpcy5wcm9iZS54IDw9IGlubmVyLmlubmVyWCArIGlubmVyLmlubmVyVyAmJlxuICAgICAgdGhpcy5wcm9iZS55ID49IGlubmVyLmlubmVyWSAmJlxuICAgICAgdGhpcy5wcm9iZS55IDw9IGlubmVyLmlubmVyWSArIGlubmVyLmlubmVySFxuICAgICkge1xuICAgICAgY29uc3Qgbm9ybSA9ICh0aGlzLnByb2JlLnggLSBpbm5lci5pbm5lclgpIC8gaW5uZXIuaW5uZXJXO1xuICAgICAgY29uc3QgaHogPSBNYXRoLnJvdW5kKG5vcm1Ub0ZyZXEobm9ybSkpO1xuICAgICAgY29uc3QgbGFiZWwgPSBoeiA+PSAxMDAwID8gYCR7KGh6IC8gMTAwMCkudG9GaXhlZCgxKX0ga0h6YCA6IGAke2h6fSBIemA7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIyNiwgMjMyLCAyNDAsIDAuNTUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFszLCAzXSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHRoaXMucHJvYmUueCwgaW5uZXIuaW5uZXJZKTtcbiAgICAgIGN0eC5saW5lVG8odGhpcy5wcm9iZS54LCBpbm5lci5pbm5lclkgKyBpbm5lci5pbm5lckgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgY29uc3QgdGFnVyA9IDU4O1xuICAgICAgY29uc3QgdGFnWCA9IE1hdGgubWluKGlubmVyLmlubmVyWCArIGlubmVyLmlubmVyVyAtIHRhZ1cgLSA0LCBNYXRoLm1heChpbm5lci5pbm5lclggKyA0LCB0aGlzLnByb2JlLnggLSB0YWdXIC8gMikpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuOTIpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAxODksIDI0OCwgMC44KSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5yb3VuZFJlY3QodGFnWCwgaW5uZXIuaW5uZXJZICsgaW5uZXIuaW5uZXJIIC0gMjIsIHRhZ1csIDE4LCA0KTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNmOGZhZmMnO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQobGFiZWwsIHRhZ1ggKyB0YWdXIC8gMiwgaW5uZXIuaW5uZXJZICsgaW5uZXIuaW5uZXJIIC0gMTMpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyBGcmVxdWVuY3kgYXhpcyBsYWJlbHMgYWxvbmcgYm90dG9tXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZm9udCA9ICc0MDAgMTBweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjdHguZmlsbFN0eWxlID0gJyM5NGEzYjgnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY29uc3QgbGFiZWxGcmVxcyA9IGlubmVyLmlubmVyVyA8IDM0MCA/IFs2MCwgMjUwLCAxMDAwLCA0MDAwXSA6IFszMCwgNjAsIDE1MCwgNTAwLCAxMDAwLCAzMDAwLCA4MDAwXTtcbiAgICBmb3IgKGNvbnN0IGYgb2YgbGFiZWxGcmVxcykge1xuICAgICAgY29uc3QgbHggPSBpbm5lci5pbm5lclggKyBmcmVxVG9Ob3JtKGYpICogaW5uZXIuaW5uZXJXO1xuICAgICAgY29uc3QgdGV4dCA9IGYgPj0gMTAwMCA/IGAke2YgLyAxMDAwfWtgIDogYCR7Zn1gO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGYgPT09IDYwID8gJyNmY2E1YTUnIDogJyM5NGEzYjgnO1xuICAgICAgY3R4LmZpbGxUZXh0KHRleHQsIGx4LCBpbm5lci5pbm5lclkgKyBpbm5lci5pbm5lckggKyA1KTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENPTkNFUFRTIH0gZnJvbSAnLi4vZGF0YS9jb25jZXB0cyc7XG5pbXBvcnQgdHlwZSB7IENvbmNlcHRDYXJkLCBNaXNzaW9uQ29uZmlnLCBTaWduYWxNZXRyaWNzIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5mdW5jdGlvbiByZW5kZXJDb25jZXB0RGlhZ3JhbVN2Zyh0eXBlOiBDb25jZXB0Q2FyZFsnZGlhZ3JhbVR5cGUnXSk6IHN0cmluZyB7XG4gIHN3aXRjaCAodHlwZSkge1xuICAgIGNhc2UgJ3RpbWVfdnNfZnJlcSc6XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8c3ZnIHZpZXdCb3g9XCIwIDAgMzIwIDgyXCIgY2xhc3M9XCJjb25jZXB0LXN2Z1wiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPlxuICAgICAgICAgIDxyZWN0IHg9XCIyXCIgeT1cIjJcIiB3aWR0aD1cIjE0OFwiIGhlaWdodD1cIjc4XCIgcng9XCI4XCIgZmlsbD1cIiMwOTEwMjVcIiBzdHJva2U9XCIjMzM0MTU1XCIvPlxuICAgICAgICAgIDx0ZXh0IHg9XCIxMlwiIHk9XCIxOFwiIGZpbGw9XCIjMzhiZGY4XCIgZm9udC1zaXplPVwiMTBcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+VElNRSBXQVZFPC90ZXh0PlxuICAgICAgICAgIDxwYXRoIGQ9XCJNMTIgNDggUTI0IDIyIDM2IDQ4IFQ2MCA0OCBUODQgNDggVDEwOCA0OCBUMTM2IDQ4XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjMzhiZGY4XCIgc3Ryb2tlLXdpZHRoPVwiMi4yXCIvPlxuICAgICAgICAgIDx0ZXh0IHg9XCIxNTVcIiB5PVwiNDVcIiBmaWxsPVwiIzk0YTNiOFwiIGZvbnQtc2l6ZT1cIjE0XCIgZm9udC13ZWlnaHQ9XCI3MDBcIj5cdTIxOTI8L3RleHQ+XG4gICAgICAgICAgPHJlY3QgeD1cIjE3MFwiIHk9XCIyXCIgd2lkdGg9XCIxNDhcIiBoZWlnaHQ9XCI3OFwiIHJ4PVwiOFwiIGZpbGw9XCIjMDkxMDI1XCIgc3Ryb2tlPVwiIzMzNDE1NVwiLz5cbiAgICAgICAgICA8dGV4dCB4PVwiMTgwXCIgeT1cIjE4XCIgZmlsbD1cIiNjMDg0ZmNcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC13ZWlnaHQ9XCI3MDBcIj5GRlQgRlJFUVVFTkNZPC90ZXh0PlxuICAgICAgICAgIDxyZWN0IHg9XCIxODhcIiB5PVwiMjRcIiB3aWR0aD1cIjhcIiBoZWlnaHQ9XCI0NlwiIHJ4PVwiMlwiIGZpbGw9XCIjZWY0NDQ0XCIvPlxuICAgICAgICAgIDx0ZXh0IHg9XCIxODJcIiB5PVwiNzZcIiBmaWxsPVwiI2ZjYTVhNVwiIGZvbnQtc2l6ZT1cIjhcIiBmb250LWZhbWlseT1cIlNwYWNlIE1vbm8sIG1vbm9zcGFjZVwiPjYwSHo8L3RleHQ+XG4gICAgICAgICAgPHJlY3QgeD1cIjIxOFwiIHk9XCIzOFwiIHdpZHRoPVwiMTBcIiBoZWlnaHQ9XCIzMlwiIHJ4PVwiMlwiIGZpbGw9XCIjMDZiNmQ0XCIvPlxuICAgICAgICAgIDxyZWN0IHg9XCIyNDJcIiB5PVwiNDRcIiB3aWR0aD1cIjEwXCIgaGVpZ2h0PVwiMjZcIiByeD1cIjJcIiBmaWxsPVwiIzEwYjk4MVwiLz5cbiAgICAgICAgICA8cmVjdCB4PVwiMjY2XCIgeT1cIjUwXCIgd2lkdGg9XCIxMFwiIGhlaWdodD1cIjIwXCIgcng9XCIyXCIgZmlsbD1cIiNhODU1ZjdcIi8+XG4gICAgICAgIDwvc3ZnPmA7XG4gICAgY2FzZSAnbm90Y2hfNjBoeic6XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8c3ZnIHZpZXdCb3g9XCIwIDAgMzIwIDgyXCIgY2xhc3M9XCJjb25jZXB0LXN2Z1wiIGFyaWEtaGlkZGVuPVwidHJ1ZVwiPlxuICAgICAgICAgIDxyZWN0IHg9XCIyXCIgeT1cIjJcIiB3aWR0aD1cIjMxNlwiIGhlaWdodD1cIjc4XCIgcng9XCI4XCIgZmlsbD1cIiMwOTEwMjVcIiBzdHJva2U9XCIjMzM0MTU1XCIvPlxuICAgICAgICAgIDxyZWN0IHg9XCI3OFwiIHk9XCIyMFwiIHdpZHRoPVwiMTBcIiBoZWlnaHQ9XCI1MFwiIHJ4PVwiMlwiIGZpbGw9XCJyZ2JhKDIzOSw2OCw2OCwwLjM1KVwiIHN0cm9rZT1cIiNlZjQ0NDRcIiBzdHJva2UtZGFzaGFycmF5PVwiMyAyXCIvPlxuICAgICAgICAgIDxwYXRoIGQ9XCJNMTggMjggTDY0IDI4IFE4MyA3MiAxMDIgMjggTDMwMiAyOFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI2ZhY2MxNVwiIHN0cm9rZS13aWR0aD1cIjIuNVwiLz5cbiAgICAgICAgICA8cmVjdCB4PVwiMTUwXCIgeT1cIjM2XCIgd2lkdGg9XCIxNFwiIGhlaWdodD1cIjM0XCIgcng9XCIyXCIgZmlsbD1cIiMyMmQzZWVcIi8+XG4gICAgICAgICAgPHJlY3QgeD1cIjE5NVwiIHk9XCI0MlwiIHdpZHRoPVwiMTRcIiBoZWlnaHQ9XCIyOFwiIHJ4PVwiMlwiIGZpbGw9XCIjMTBiOTgxXCIvPlxuICAgICAgICAgIDx0ZXh0IHg9XCI4M1wiIHk9XCIxNVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZmlsbD1cIiNmYWNjMTVcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC13ZWlnaHQ9XCI3MDBcIj5OT1RDSCBESVAgQCA2MCBIejwvdGV4dD5cbiAgICAgICAgICA8dGV4dCB4PVwiMjM1XCIgeT1cIjIwXCIgZmlsbD1cIiMzNGQzOTlcIiBmb250LXNpemU9XCI5XCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIj5NRUxPRFkgVU5UT1VDSEVEIFx1MjcxMzwvdGV4dD5cbiAgICAgICAgPC9zdmc+YDtcbiAgICBjYXNlICdsb3dfaGlnaF9wYXNzJzpcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxzdmcgdmlld0JveD1cIjAgMCAzMjAgODJcIiBjbGFzcz1cImNvbmNlcHQtc3ZnXCIgYXJpYS1oaWRkZW49XCJ0cnVlXCI+XG4gICAgICAgICAgPHJlY3QgeD1cIjJcIiB5PVwiMlwiIHdpZHRoPVwiMzE2XCIgaGVpZ2h0PVwiNzhcIiByeD1cIjhcIiBmaWxsPVwiIzA5MTAyNVwiIHN0cm9rZT1cIiMzMzQxNTVcIi8+XG4gICAgICAgICAgPHJlY3QgeD1cIjQ2XCIgeT1cIjM0XCIgd2lkdGg9XCIxNFwiIGhlaWdodD1cIjM2XCIgcng9XCIyXCIgZmlsbD1cIiMzOGJkZjhcIi8+XG4gICAgICAgICAgPHJlY3QgeD1cIjg2XCIgeT1cIjQwXCIgd2lkdGg9XCIxNFwiIGhlaWdodD1cIjMwXCIgcng9XCIyXCIgZmlsbD1cIiMxMGI5ODFcIi8+XG4gICAgICAgICAgPHJlY3QgeD1cIjIyMFwiIHk9XCI0NlwiIHdpZHRoPVwiOFwiIGhlaWdodD1cIjI0XCIgcng9XCIyXCIgZmlsbD1cInJnYmEoMjM5LDY4LDY4LDAuNClcIi8+XG4gICAgICAgICAgPHJlY3QgeD1cIjI0MlwiIHk9XCI0MlwiIHdpZHRoPVwiOFwiIGhlaWdodD1cIjI4XCIgcng9XCIyXCIgZmlsbD1cInJnYmEoMjM5LDY4LDY4LDAuNClcIi8+XG4gICAgICAgICAgPHJlY3QgeD1cIjI2NFwiIHk9XCI0OFwiIHdpZHRoPVwiOFwiIGhlaWdodD1cIjIyXCIgcng9XCIyXCIgZmlsbD1cInJnYmEoMjM5LDY4LDY4LDAuNClcIi8+XG4gICAgICAgICAgPHBhdGggZD1cIk0xOCAyNCBMMTc1IDI0IFEyMDUgMjQgMjI1IDY4IEwzMDIgNjhcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiNhODU1ZjdcIiBzdHJva2Utd2lkdGg9XCIyLjVcIi8+XG4gICAgICAgICAgPHRleHQgeD1cIjk1XCIgeT1cIjE2XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmaWxsPVwiIzM0ZDM5OVwiIGZvbnQtc2l6ZT1cIjlcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+TE9XUyBQQVNTIFx1MjcxMzwvdGV4dD5cbiAgICAgICAgICA8dGV4dCB4PVwiMjU2XCIgeT1cIjE2XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmaWxsPVwiI2ZjYTVhNVwiIGZvbnQtc2l6ZT1cIjlcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+SElTUyBCTE9DS0VEIFx1MjcxNTwvdGV4dD5cbiAgICAgICAgPC9zdmc+YDtcbiAgICBjYXNlICdhbmNfcGhhc2UnOlxuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwIDMyMCA4MlwiIGNsYXNzPVwiY29uY2VwdC1zdmdcIiBhcmlhLWhpZGRlbj1cInRydWVcIj5cbiAgICAgICAgICA8cmVjdCB4PVwiMlwiIHk9XCIyXCIgd2lkdGg9XCIzMTZcIiBoZWlnaHQ9XCI3OFwiIHJ4PVwiOFwiIGZpbGw9XCIjMDkxMDI1XCIgc3Ryb2tlPVwiIzMzNDE1NVwiLz5cbiAgICAgICAgICA8cGF0aCBkPVwiTTE4IDQyIFE0OCAxMiA3OCA0MiBUMTM4IDQyXCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjZjk3MzE2XCIgc3Ryb2tlLXdpZHRoPVwiMi4yXCIvPlxuICAgICAgICAgIDxwYXRoIGQ9XCJNMTggNDIgUTQ4IDcyIDc4IDQyIFQxMzggNDJcIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiMyMmQzZWVcIiBzdHJva2Utd2lkdGg9XCIyLjJcIiBzdHJva2UtZGFzaGFycmF5PVwiNCAzXCIvPlxuICAgICAgICAgIDx0ZXh0IHg9XCIxNThcIiB5PVwiNDZcIiBmaWxsPVwiI2UyZThmMFwiIGZvbnQtc2l6ZT1cIjE0XCIgZm9udC13ZWlnaHQ9XCI3MDBcIj49PC90ZXh0PlxuICAgICAgICAgIDxsaW5lIHgxPVwiMTg0XCIgeTE9XCI0MlwiIHgyPVwiMjk4XCIgeTI9XCI0MlwiIHN0cm9rZT1cIiMzNGQzOTlcIiBzdHJva2Utd2lkdGg9XCIzXCIvPlxuICAgICAgICAgIDx0ZXh0IHg9XCI3OFwiIHk9XCIxNlwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZmlsbD1cIiNmYjkyM2NcIiBmb250LXNpemU9XCI5XCIgZm9udC1mYW1pbHk9XCJDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWZcIj5OT0lTRSArIDE4MFx1MDBCMCBBTlRJLU5PSVNFPC90ZXh0PlxuICAgICAgICAgIDx0ZXh0IHg9XCIyNDJcIiB5PVwiMjhcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiIGZpbGw9XCIjMzRkMzk5XCIgZm9udC1zaXplPVwiMTBcIiBmb250LWZhbWlseT1cIkNoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCI+SU5TVEFOVCBTSUxFTkNFITwvdGV4dD5cbiAgICAgICAgPC9zdmc+YDtcbiAgICBjYXNlICdvdmVyY3V0JzpcbiAgICBkZWZhdWx0OlxuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwIDMyMCA4MlwiIGNsYXNzPVwiY29uY2VwdC1zdmdcIiBhcmlhLWhpZGRlbj1cInRydWVcIj5cbiAgICAgICAgICA8cmVjdCB4PVwiMlwiIHk9XCIyXCIgd2lkdGg9XCIzMTZcIiBoZWlnaHQ9XCI3OFwiIHJ4PVwiOFwiIGZpbGw9XCIjMDkxMDI1XCIgc3Ryb2tlPVwiIzMzNDE1NVwiLz5cbiAgICAgICAgICA8cmVjdCB4PVwiOTBcIiB5PVwiMjZcIiB3aWR0aD1cIjE4XCIgaGVpZ2h0PVwiNDRcIiByeD1cIjJcIiBmaWxsPVwiIzM0ZDM5OVwiLz5cbiAgICAgICAgICA8cmVjdCB4PVwiMTM1XCIgeT1cIjM0XCIgd2lkdGg9XCIxOFwiIGhlaWdodD1cIjM2XCIgcng9XCIyXCIgZmlsbD1cIiMyMmQzZWVcIi8+XG4gICAgICAgICAgPHBhdGggZD1cIk0xOCA2NSBMODIgNjUgTDEyMCAyMiBMMTcwIDIyIEwyMTAgNjUgTDMwMiA2NVwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiI2Y1OWUwYlwiIHN0cm9rZS13aWR0aD1cIjIuMlwiIHN0cm9rZS1kYXNoYXJyYXk9XCI1IDNcIi8+XG4gICAgICAgICAgPHRleHQgeD1cIjE2MFwiIHk9XCIxNVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCIgZmlsbD1cIiNmYmJmMjRcIiBmb250LXNpemU9XCIxMFwiIGZvbnQtZmFtaWx5PVwiQ2hha3JhIFBldGNoLCBzYW5zLXNlcmlmXCIgZm9udC13ZWlnaHQ9XCI3MDBcIj5LRUVQIFNJR05BTCBCQU5EIFNBRkUgKFx1MjI2NSA3NSUgSU5URUdSSVRZKTwvdGV4dD5cbiAgICAgICAgPC9zdmc+YDtcbiAgfVxufVxuXG5leHBvcnQgY2xhc3MgTW9kYWxNYW5hZ2VyIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBjb25jZXB0UXVldWU6IENvbmNlcHRDYXJkW10gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVDb25jZXB0OiBDb25jZXB0Q2FyZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIGNlcnRpZmljYXRlT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIG9uTW9kYWxDaGFuZ2U6ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoY29udGFpbmVyOiBIVE1MRWxlbWVudCwgb25Nb2RhbENoYW5nZTogKCkgPT4gdm9pZCkge1xuICAgIHRoaXMucm9vdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMucm9vdC5pZCA9ICdtb2RhbC1sYXllcic7XG4gICAgdGhpcy5yb290LmNsYXNzTmFtZSA9ICdtb2RhbC1sYXllciBoaWRkZW4nO1xuICAgIGNvbnRhaW5lci5hcHBlbmRDaGlsZCh0aGlzLnJvb3QpO1xuICAgIHRoaXMub25Nb2RhbENoYW5nZSA9IG9uTW9kYWxDaGFuZ2U7XG4gIH1cblxuICBwdWJsaWMgaXNDb25jZXB0T3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5pc09wZW4gJiYgIXRoaXMuY2VydGlmaWNhdGVPcGVuO1xuICB9XG5cbiAgcHVibGljIGlzQ2VydGlmaWNhdGVPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmNlcnRpZmljYXRlT3BlbjtcbiAgfVxuXG4gIHB1YmxpYyBxdWV1ZUNvbmNlcHRzKGNvbmNlcHRJZHM6IHN0cmluZ1tdKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBpZCBvZiBjb25jZXB0SWRzKSB7XG4gICAgICBjb25zdCBjYXJkID0gQ09OQ0VQVFNbaWRdO1xuICAgICAgaWYgKGNhcmQgJiYgIXRoaXMuY29uY2VwdFF1ZXVlLnNvbWUoKGMpID0+IGMuaWQgPT09IGlkKSAmJiB0aGlzLmFjdGl2ZUNvbmNlcHQ/LmlkICE9PSBpZCkge1xuICAgICAgICB0aGlzLmNvbmNlcHRRdWV1ZS5wdXNoKGNhcmQpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoIXRoaXMuaXNPcGVuICYmIHRoaXMuY29uY2VwdFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuc2hvd05leHRDb25jZXB0KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93TmV4dENvbmNlcHQoKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMuY29uY2VwdFF1ZXVlLnNoaWZ0KCk7XG4gICAgaWYgKCFuZXh0KSB7XG4gICAgICB0aGlzLmNsb3NlQWxsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG5leHQ7XG4gICAgdGhpcy5pc09wZW4gPSB0cnVlO1xuICAgIHRoaXMuY2VydGlmaWNhdGVPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5yb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgcmVtYWluaW5nQ291bnQgPSB0aGlzLmNvbmNlcHRRdWV1ZS5sZW5ndGg7XG4gICAgY29uc3QgYnRuTGFiZWwgPSByZW1haW5pbmdDb3VudCA+IDAgPyAnTmV4dCBDb25jZXB0IFx1MjE5MicgOiAnR290IEl0IFx1MjAxNCBCYWNrIHRvIExhYic7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgY29uY2VwdC1tb2RhbFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiIGFyaWEtbGFiZWxsZWRieT1cImNvbmNlcHQtdGl0bGVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV5ZWJyb3dcIj5ORVcgRU5HSU5FRVJJTkcgQ09OQ0VQVCBcdTIwMjIgJHtuZXh0LmtleVRlcm19PC9kaXY+XG4gICAgICAgIDxoMiBpZD1cImNvbmNlcHQtdGl0bGVcIiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtuZXh0LnRpdGxlfTwvaDI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1zdWJ0aXRsZVwiPiR7bmV4dC5zdWJ0aXRsZX08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtZGlhZ3JhbS13cmFwXCI+XG4gICAgICAgICAgJHtyZW5kZXJDb25jZXB0RGlhZ3JhbVN2ZyhuZXh0LmRpYWdyYW1UeXBlKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJsb2Nrc1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJsb2NrXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29uY2VwdC1ibG9jay1sYWJlbFwiPlBsYWluLUVuZ2xpc2ggSWRlYTwvZGl2PlxuICAgICAgICAgICAgPHA+JHtuZXh0LnBsYWluRGVmaW5pdGlvbn08L3A+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbmNlcHQtYmxvY2tcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJsb2NrLWxhYmVsXCI+SW4gdGhlIExhYjwvZGl2PlxuICAgICAgICAgICAgPHA+JHtuZXh0Lmhvd0l0V29ya3N9PC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJsb2NrIHJlYWwtd29ybGRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb25jZXB0LWJsb2NrLWxhYmVsXCI+UmVhbC1Xb3JsZCBDb25uZWN0aW9uPC9kaXY+XG4gICAgICAgICAgICA8cD4ke25leHQucmVhbFdvcmxkRXhhbXBsZX08L3A+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImNvbmNlcHQtY29udGludWUtYnRuXCI+JHtidG5MYWJlbH08L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNjb25jZXB0LWNvbnRpbnVlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2hvd05leHRDb25jZXB0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5vbk1vZGFsQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuaXNPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmNlcnRpZmljYXRlT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuYWN0aXZlQ29uY2VwdCA9IG51bGw7XG4gICAgdGhpcy5yb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgY2FyZHNIdG1sID0gT2JqZWN0LnZhbHVlcyhDT05DRVBUUylcbiAgICAgIC5tYXAoXG4gICAgICAgIChjKSA9PiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRlcm1cIj4ke2Mua2V5VGVybX0gXHUyMDE0IDxzcGFuPiR7Yy50aXRsZX08L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJnbG9zc2FyeS1kZWZcIj4ke2MucGxhaW5EZWZpbml0aW9ufTwvcD5cbiAgICAgICAgICA8cCBjbGFzcz1cImdsb3NzYXJ5LXJ3XCI+PHN0cm9uZz5SZWFsIFdvcmxkOjwvc3Ryb25nPiAke2MucmVhbFdvcmxkRXhhbXBsZX08L3A+XG4gICAgICAgIDwvZGl2PmBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBnbG9zc2FyeS1tb2RhbFwiIHJvbGU9XCJkaWFsb2dcIiBhcmlhLW1vZGFsPVwidHJ1ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZXllYnJvd1wiPktcdTIwMTMxMiBTSUdOQUwgUFJPQ0VTU0lORyBSRUZFUkVOQ0U8L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5MYWIgRW5naW5lZXJpbmcgR2xvc3Nhcnk8L2gyPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktbGlzdFwiPiR7Y2FyZHNIdG1sfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImdsb3NzYXJ5LWNsb3NlLWJ0blwiPkNsb3NlIEdsb3NzYXJ5PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2dsb3NzYXJ5LWNsb3NlLWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VBbGwoKSk7XG4gICAgdGhpcy5vbk1vZGFsQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0NlcnRpZmljYXRlKFxuICAgIG1pc3Npb246IE1pc3Npb25Db25maWcsXG4gICAgbWV0cmljczogU2lnbmFsTWV0cmljcyxcbiAgICBoYXNOZXh0TWlzc2lvbjogYm9vbGVhbixcbiAgICBvbk5leHRNaXNzaW9uOiAoKSA9PiB2b2lkXG4gICk6IHZvaWQge1xuICAgIHRoaXMuaXNPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmNlcnRpZmljYXRlT3BlbiA9IHRydWU7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICB0aGlzLmNvbmNlcHRRdWV1ZSA9IFtdO1xuICAgIHRoaXMucm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IGRhdGVTdHIgPSBuZXcgRGF0ZSgpLnRvTG9jYWxlRGF0ZVN0cmluZygnZW4tVVMnLCB7XG4gICAgICB5ZWFyOiAnbnVtZXJpYycsXG4gICAgICBtb250aDogJ3Nob3J0JyxcbiAgICAgIGRheTogJ251bWVyaWMnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIGNlcnRpZmljYXRlLW1vZGFsXCIgcm9sZT1cImRpYWxvZ1wiIGFyaWEtbW9kYWw9XCJ0cnVlXCIgYXJpYS1sYWJlbGxlZGJ5PVwiY2VydC10aXRsZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC1mcmFtZVwiIHN0eWxlPVwiLS1jcmVzdC1hY2NlbnQ6ICR7bWlzc2lvbi5jcmVzdEJhZGdlQ29sb3J9XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtaGVhZGVyLXRhZ1wiPkZPVVJJRVIgTk9JU0UgTEFCIFx1MjAyMiBPRkZJQ0lBTCBESUdJVEFMIENSRVNUPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtYmFkZ2Utcm93XCI+XG4gICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9jcmVzdF9iYWRnZS5wbmdcIiBhbHQ9XCJEaWdpdGFsIEVuZ2luZWVyaW5nIENyZXN0IEJhZGdlXCIgY2xhc3M9XCJjZXJ0LWJhZGdlLWltZ1wiIC8+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC10aXRsZS1jb2xcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtYXdhcmQtbGFiZWxcIj5DRVJUSUZJRUQgU0lHTkFMIEVOR0lORUVSPC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBpZD1cImNlcnQtdGl0bGVcIiBjbGFzcz1cImNlcnQtY3Jlc3QtdGl0bGVcIj4ke21pc3Npb24uY3Jlc3RUaXRsZX08L2gyPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC1taXNzaW9uLW5hbWVcIj5NaXNzaW9uICR7bWlzc2lvbi5udW1iZXJ9OiAke21pc3Npb24udGl0bGV9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZXJ0LXNraWxsLWJveFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtc2tpbGwtbGFiZWxcIj5SRUFMLVdPUkxEIFNLSUxMIE1BU1RFUkVEPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC1za2lsbC12YWxcIj4ke21pc3Npb24uY3Jlc3RTa2lsbH08L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZXJ0LWNvbnRleHRcIj4ke21pc3Npb24ucmVhbFdvcmxkQ29udGV4dH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZXJ0LXN0YXRzLWdyaWRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZXJ0LXN0YXRcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjZXJ0LXN0YXQtbGFiZWxcIj5TaWduYWwgQ2xhcml0eTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjZXJ0LXN0YXQtdmFsdWVcIj4ke21ldHJpY3MuY2xhcml0eX0lPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC1zdGF0XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2VydC1zdGF0LWxhYmVsXCI+Tm9pc2UgQ3V0PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNlcnQtc3RhdC12YWx1ZVwiPi0ke21ldHJpY3Mubm9pc2VSZWR1Y3Rpb25EYi50b0ZpeGVkKDEpfSBkQjwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNlcnQtc3RhdFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNlcnQtc3RhdC1sYWJlbFwiPlNpZ25hbCBJbnRlZ3JpdHk8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2VydC1zdGF0LXZhbHVlXCI+JHttZXRyaWNzLnNpZ25hbEludGVncml0eX0lPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VydC1zdGF0XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2VydC1zdGF0LWxhYmVsXCI+Q2VydGlmaWVkIE9uPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNlcnQtc3RhdC12YWx1ZSBjZXJ0LWRhdGVcIj4ke2RhdGVTdHJ9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1hY3Rpb25zIGNlcnQtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGlkPVwiY2VydC1wcmludC1idG5cIj5QcmludCAvIFNhdmUgQ3Jlc3Q8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBpZD1cImNlcnQtc3RheS1idG5cIj5LZWVwIEV4cGVyaW1lbnRpbmc8L2J1dHRvbj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgaGFzTmV4dE1pc3Npb25cbiAgICAgICAgICAgICAgPyAnPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tcHJpbWFyeVwiIGlkPVwiY2VydC1uZXh0LWJ0blwiPk5leHQgTGFiIE1pc3Npb24gXHUyMTkyPC9idXR0b24+J1xuICAgICAgICAgICAgICA6ICc8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgaWQ9XCJjZXJ0LW5leHQtYnRuXCI+TGFiIENvbXBsZXRlISBSZXBsYXk8L2J1dHRvbj4nXG4gICAgICAgICAgfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2NlcnQtcHJpbnQtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgd2luZG93LnByaW50KCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNjZXJ0LXN0YXktYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jbG9zZUFsbCgpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjY2VydC1uZXh0LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2xvc2VBbGwoKTtcbiAgICAgIG9uTmV4dE1pc3Npb24oKTtcbiAgICB9KTtcbiAgICB0aGlzLm9uTW9kYWxDaGFuZ2UoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZUFsbCgpOiB2b2lkIHtcbiAgICB0aGlzLmlzT3BlbiA9IGZhbHNlO1xuICAgIHRoaXMuY2VydGlmaWNhdGVPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5hY3RpdmVDb25jZXB0ID0gbnVsbDtcbiAgICB0aGlzLmNvbmNlcHRRdWV1ZSA9IFtdO1xuICAgIHRoaXMucm9vdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gJyc7XG4gICAgdGhpcy5vbk1vZGFsQ2hhbmdlKCk7XG4gIH1cbn1cbiIsICJleHBvcnQgaW50ZXJmYWNlIFJvdGFyeUtub2JPcHRpb25zIHtcbiAgaWQ6IHN0cmluZztcbiAgbGFiZWw6IHN0cmluZztcbiAgbWluOiBudW1iZXI7XG4gIG1heDogbnVtYmVyO1xuICB2YWx1ZTogbnVtYmVyO1xuICBzdGVwPzogbnVtYmVyO1xuICBsb2dhcml0aG1pYz86IGJvb2xlYW47XG4gIGFjY2VudENvbG9yOiBzdHJpbmc7XG4gIGZvcm1hdFZhbHVlOiAodjogbnVtYmVyKSA9PiBzdHJpbmc7XG4gIG9uQ2hhbmdlOiAodmFsdWU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25UaWNrPzogKG5vcm06IG51bWJlcikgPT4gdm9pZDtcbn1cblxuLyoqXG4gKiBUYWN0aWxlIHZpcnR1YWwgcm90YXJ5IGtub2Igc3VwcG9ydGluZyB2ZXJ0aWNhbC9ob3Jpem9udGFsIHBvaW50ZXIgZHJhZyxcbiAqIHRvdWNoIGRyYWcsIHdoZWVsIHNjcm9sbCwga2V5Ym9hcmQgYXJyb3dzLCBhbmQgZmluZS10dW5lICsvLSBidXR0b25zLlxuICovXG5leHBvcnQgY2xhc3MgUm90YXJ5S25vYiB7XG4gIHB1YmxpYyBlbDogSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgb3B0czogUm90YXJ5S25vYk9wdGlvbnM7XG4gIHByaXZhdGUgdmFsdWU6IG51bWJlcjtcbiAgcHJpdmF0ZSBkaWFsR3JvdXA6IFNWR0dFbGVtZW50O1xuICBwcml2YXRlIGFyY1BhdGg6IFNWR1BhdGhFbGVtZW50O1xuICBwcml2YXRlIHZhbHVlRWw6IEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmFnZ2luZyA9IGZhbHNlO1xuICBwcml2YXRlIHN0YXJ0WSA9IDA7XG4gIHByaXZhdGUgc3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBzdGFydE5vcm0gPSAwO1xuICBwcml2YXRlIGxhc3RUaWNrQnVja2V0ID0gLTE7XG5cbiAgY29uc3RydWN0b3Iob3B0czogUm90YXJ5S25vYk9wdGlvbnMpIHtcbiAgICB0aGlzLm9wdHMgPSBvcHRzO1xuICAgIHRoaXMudmFsdWUgPSBvcHRzLnZhbHVlO1xuXG4gICAgdGhpcy5lbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMuZWwuY2xhc3NOYW1lID0gJ3JvdGFyeS1rbm9iJztcbiAgICB0aGlzLmVsLmlkID0gb3B0cy5pZDtcblxuICAgIGNvbnN0IGxhYmVsRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBsYWJlbEVsLmNsYXNzTmFtZSA9ICdrbm9iLWxhYmVsJztcbiAgICBsYWJlbEVsLnRleHRDb250ZW50ID0gb3B0cy5sYWJlbDtcblxuICAgIGNvbnN0IGRpYWxXcmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgZGlhbFdyYXAuY2xhc3NOYW1lID0gJ2tub2ItZGlhbC13cmFwJztcbiAgICBkaWFsV3JhcC50YWJJbmRleCA9IDA7XG4gICAgZGlhbFdyYXAuc2V0QXR0cmlidXRlKCdyb2xlJywgJ3NsaWRlcicpO1xuICAgIGRpYWxXcmFwLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIG9wdHMubGFiZWwpO1xuICAgIGRpYWxXcmFwLnNldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW1pbicsIFN0cmluZyhvcHRzLm1pbikpO1xuICAgIGRpYWxXcmFwLnNldEF0dHJpYnV0ZSgnYXJpYS12YWx1ZW1heCcsIFN0cmluZyhvcHRzLm1heCkpO1xuXG4gICAgY29uc3Qgc3ZnTlMgPSAnaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnO1xuICAgIGNvbnN0IHN2ZyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhzdmdOUywgJ3N2ZycpO1xuICAgIHN2Zy5zZXRBdHRyaWJ1dGUoJ3ZpZXdCb3gnLCAnMCAwIDgwIDgwJyk7XG4gICAgc3ZnLmNsYXNzTGlzdC5hZGQoJ2tub2Itc3ZnJyk7XG5cbiAgICAvLyBUcmFjayBiYWNrZ3JvdW5kIGFyYyAoLTEzNSBkZWcgdG8gKzEzNSBkZWcpXG4gICAgY29uc3QgdHJhY2tQYXRoID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudE5TKHN2Z05TLCAncGF0aCcpO1xuICAgIHRyYWNrUGF0aC5zZXRBdHRyaWJ1dGUoJ2QnLCB0aGlzLmRlc2NyaWJlQXJjKDQwLCA0MCwgMzIsIC0xMzUsIDEzNSkpO1xuICAgIHRyYWNrUGF0aC5zZXRBdHRyaWJ1dGUoJ2ZpbGwnLCAnbm9uZScpO1xuICAgIHRyYWNrUGF0aC5zZXRBdHRyaWJ1dGUoJ3N0cm9rZScsICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMjIpJyk7XG4gICAgdHJhY2tQYXRoLnNldEF0dHJpYnV0ZSgnc3Ryb2tlLXdpZHRoJywgJzUnKTtcbiAgICB0cmFja1BhdGguc2V0QXR0cmlidXRlKCdzdHJva2UtbGluZWNhcCcsICdyb3VuZCcpO1xuICAgIHN2Zy5hcHBlbmRDaGlsZCh0cmFja1BhdGgpO1xuXG4gICAgLy8gQWN0aXZlIGlsbHVtaW5hdGVkIHZhbHVlIGFyY1xuICAgIHRoaXMuYXJjUGF0aCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhzdmdOUywgJ3BhdGgnKTtcbiAgICB0aGlzLmFyY1BhdGguc2V0QXR0cmlidXRlKCdmaWxsJywgJ25vbmUnKTtcbiAgICB0aGlzLmFyY1BhdGguc2V0QXR0cmlidXRlKCdzdHJva2UnLCBvcHRzLmFjY2VudENvbG9yKTtcbiAgICB0aGlzLmFyY1BhdGguc2V0QXR0cmlidXRlKCdzdHJva2Utd2lkdGgnLCAnNScpO1xuICAgIHRoaXMuYXJjUGF0aC5zZXRBdHRyaWJ1dGUoJ3N0cm9rZS1saW5lY2FwJywgJ3JvdW5kJyk7XG4gICAgc3ZnLmFwcGVuZENoaWxkKHRoaXMuYXJjUGF0aCk7XG5cbiAgICAvLyBNZXRhbGxpYyBicnVzaGVkIGtub2IgY2FwXG4gICAgY29uc3QgY2FwT3V0ZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50TlMoc3ZnTlMsICdjaXJjbGUnKTtcbiAgICBjYXBPdXRlci5zZXRBdHRyaWJ1dGUoJ2N4JywgJzQwJyk7XG4gICAgY2FwT3V0ZXIuc2V0QXR0cmlidXRlKCdjeScsICc0MCcpO1xuICAgIGNhcE91dGVyLnNldEF0dHJpYnV0ZSgncicsICcyMycpO1xuICAgIGNhcE91dGVyLnNldEF0dHJpYnV0ZSgnZmlsbCcsICcjMTExODJmJyk7XG4gICAgY2FwT3V0ZXIuc2V0QXR0cmlidXRlKCdzdHJva2UnLCAncmdiYSgxNDgsIDE2MywgMTg0LCAwLjQ1KScpO1xuICAgIGNhcE91dGVyLnNldEF0dHJpYnV0ZSgnc3Ryb2tlLXdpZHRoJywgJzEuNScpO1xuICAgIHN2Zy5hcHBlbmRDaGlsZChjYXBPdXRlcik7XG5cbiAgICBjb25zdCBjYXBJbm5lciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhzdmdOUywgJ2NpcmNsZScpO1xuICAgIGNhcElubmVyLnNldEF0dHJpYnV0ZSgnY3gnLCAnNDAnKTtcbiAgICBjYXBJbm5lci5zZXRBdHRyaWJ1dGUoJ2N5JywgJzQwJyk7XG4gICAgY2FwSW5uZXIuc2V0QXR0cmlidXRlKCdyJywgJzE4Jyk7XG4gICAgY2FwSW5uZXIuc2V0QXR0cmlidXRlKCdmaWxsJywgJyMxYjI2NDYnKTtcbiAgICBzdmcuYXBwZW5kQ2hpbGQoY2FwSW5uZXIpO1xuXG4gICAgLy8gUm90YXRpbmcgcG9pbnRlciBuZWVkbGUgZ3JvdXBcbiAgICB0aGlzLmRpYWxHcm91cCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhzdmdOUywgJ2cnKTtcbiAgICBjb25zdCBuZWVkbGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50TlMoc3ZnTlMsICdsaW5lJyk7XG4gICAgbmVlZGxlLnNldEF0dHJpYnV0ZSgneDEnLCAnNDAnKTtcbiAgICBuZWVkbGUuc2V0QXR0cmlidXRlKCd5MScsICc0MCcpO1xuICAgIG5lZWRsZS5zZXRBdHRyaWJ1dGUoJ3gyJywgJzQwJyk7XG4gICAgbmVlZGxlLnNldEF0dHJpYnV0ZSgneTInLCAnMjEnKTtcbiAgICBuZWVkbGUuc2V0QXR0cmlidXRlKCdzdHJva2UnLCBvcHRzLmFjY2VudENvbG9yKTtcbiAgICBuZWVkbGUuc2V0QXR0cmlidXRlKCdzdHJva2Utd2lkdGgnLCAnMycpO1xuICAgIG5lZWRsZS5zZXRBdHRyaWJ1dGUoJ3N0cm9rZS1saW5lY2FwJywgJ3JvdW5kJyk7XG4gICAgdGhpcy5kaWFsR3JvdXAuYXBwZW5kQ2hpbGQobmVlZGxlKTtcblxuICAgIGNvbnN0IGNlbnRlckRvdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnROUyhzdmdOUywgJ2NpcmNsZScpO1xuICAgIGNlbnRlckRvdC5zZXRBdHRyaWJ1dGUoJ2N4JywgJzQwJyk7XG4gICAgY2VudGVyRG90LnNldEF0dHJpYnV0ZSgnY3knLCAnNDAnKTtcbiAgICBjZW50ZXJEb3Quc2V0QXR0cmlidXRlKCdyJywgJzMnKTtcbiAgICBjZW50ZXJEb3Quc2V0QXR0cmlidXRlKCdmaWxsJywgJyNlMmU4ZjAnKTtcbiAgICB0aGlzLmRpYWxHcm91cC5hcHBlbmRDaGlsZChjZW50ZXJEb3QpO1xuICAgIHN2Zy5hcHBlbmRDaGlsZCh0aGlzLmRpYWxHcm91cCk7XG5cbiAgICBkaWFsV3JhcC5hcHBlbmRDaGlsZChzdmcpO1xuXG4gICAgLy8gUmVhZG91dCArIGZpbmUtc3RlcCArLy0gcm93IGZvciBjcmlzcCBwcmVjaXNpb24gb24gZGVza3RvcCAmIG1vYmlsZVxuICAgIGNvbnN0IGZvb3RlciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGZvb3Rlci5jbGFzc05hbWUgPSAna25vYi1mb290ZXInO1xuXG4gICAgY29uc3QgYnRuTWludXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBidG5NaW51cy50eXBlID0gJ2J1dHRvbic7XG4gICAgYnRuTWludXMuY2xhc3NOYW1lID0gJ2tub2Itc3RlcC1idG4nO1xuICAgIGJ0bk1pbnVzLnRleHRDb250ZW50ID0gJ1x1MjIxMic7XG4gICAgYnRuTWludXMuc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYERlY3JlYXNlICR7b3B0cy5sYWJlbH1gKTtcbiAgICBidG5NaW51cy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5udWRnZSgtMC4wNCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnZhbHVlRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgdGhpcy52YWx1ZUVsLmNsYXNzTmFtZSA9ICdrbm9iLXZhbHVlJztcblxuICAgIGNvbnN0IGJ0blBsdXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBidG5QbHVzLnR5cGUgPSAnYnV0dG9uJztcbiAgICBidG5QbHVzLmNsYXNzTmFtZSA9ICdrbm9iLXN0ZXAtYnRuJztcbiAgICBidG5QbHVzLnRleHRDb250ZW50ID0gJysnO1xuICAgIGJ0blBsdXMuc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYEluY3JlYXNlICR7b3B0cy5sYWJlbH1gKTtcbiAgICBidG5QbHVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0aGlzLm51ZGdlKDAuMDQpO1xuICAgIH0pO1xuXG4gICAgZm9vdGVyLmFwcGVuZChidG5NaW51cywgdGhpcy52YWx1ZUVsLCBidG5QbHVzKTtcbiAgICB0aGlzLmVsLmFwcGVuZChsYWJlbEVsLCBkaWFsV3JhcCwgZm9vdGVyKTtcblxuICAgIHRoaXMuYmluZEludGVyYWN0aW9uKGRpYWxXcmFwKTtcbiAgICB0aGlzLnJlbmRlclZpc3VhbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB2YWx1ZVRvTm9ybSh2OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IHsgbWluLCBtYXgsIGxvZ2FyaXRobWljIH0gPSB0aGlzLm9wdHM7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSk7XG4gICAgaWYgKGxvZ2FyaXRobWljICYmIG1pbiA+IDApIHtcbiAgICAgIHJldHVybiAoTWF0aC5sb2coY2xhbXBlZCkgLSBNYXRoLmxvZyhtaW4pKSAvIChNYXRoLmxvZyhtYXgpIC0gTWF0aC5sb2cobWluKSk7XG4gICAgfVxuICAgIHJldHVybiAoY2xhbXBlZCAtIG1pbikgLyAobWF4IC0gbWluKTtcbiAgfVxuXG4gIHByaXZhdGUgbm9ybVRvVmFsdWUobjogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCB7IG1pbiwgbWF4LCBsb2dhcml0aG1pYywgc3RlcCB9ID0gdGhpcy5vcHRzO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBuKSk7XG4gICAgbGV0IHJhdzogbnVtYmVyO1xuICAgIGlmIChsb2dhcml0aG1pYyAmJiBtaW4gPiAwKSB7XG4gICAgICByYXcgPSBtaW4gKiBNYXRoLnBvdyhtYXggLyBtaW4sIGNsYW1wZWQpO1xuICAgIH0gZWxzZSB7XG4gICAgICByYXcgPSBtaW4gKyBjbGFtcGVkICogKG1heCAtIG1pbik7XG4gICAgfVxuICAgIGlmIChzdGVwICYmIHN0ZXAgPiAwKSB7XG4gICAgICByYXcgPSBNYXRoLnJvdW5kKHJhdyAvIHN0ZXApICogc3RlcDtcbiAgICB9XG4gICAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCByYXcpKTtcbiAgfVxuXG4gIHByaXZhdGUgbnVkZ2UoZGVsdGFOb3JtOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0Tm9ybSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHRoaXMudmFsdWVUb05vcm0odGhpcy52YWx1ZSkgKyBkZWx0YU5vcm0pKTtcbiAgICBjb25zdCBuZXh0VmFsID0gdGhpcy5ub3JtVG9WYWx1ZShuZXh0Tm9ybSk7XG4gICAgaWYgKG5leHRWYWwgIT09IHRoaXMudmFsdWUpIHtcbiAgICAgIHRoaXMudmFsdWUgPSBuZXh0VmFsO1xuICAgICAgdGhpcy5yZW5kZXJWaXN1YWwoKTtcbiAgICAgIHRoaXMub3B0cy5vbkNoYW5nZSh0aGlzLnZhbHVlKTtcbiAgICAgIHRoaXMub3B0cy5vblRpY2s/LihuZXh0Tm9ybSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW50ZXJhY3Rpb24oZGlhbFdyYXA6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgZGlhbFdyYXAuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgZGlhbFdyYXAuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IHRydWU7XG4gICAgICB0aGlzLnN0YXJ0WSA9IGUuY2xpZW50WTtcbiAgICAgIHRoaXMuc3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgdGhpcy5zdGFydE5vcm0gPSB0aGlzLnZhbHVlVG9Ob3JtKHRoaXMudmFsdWUpO1xuICAgICAgdGhpcy5lbC5jbGFzc0xpc3QuYWRkKCdpcy1kcmFnZ2luZycpO1xuICAgIH0pO1xuXG4gICAgZGlhbFdyYXAuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nKSByZXR1cm47XG4gICAgICBjb25zdCBkeSA9IHRoaXMuc3RhcnRZIC0gZS5jbGllbnRZO1xuICAgICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLnN0YXJ0WDtcbiAgICAgIGNvbnN0IGRlbHRhID0gKGR5ICsgZHggKiAwLjUpIC8gMTUwO1xuICAgICAgY29uc3QgbmV4dE5vcm0gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0aGlzLnN0YXJ0Tm9ybSArIGRlbHRhKSk7XG4gICAgICBjb25zdCBuZXh0VmFsID0gdGhpcy5ub3JtVG9WYWx1ZShuZXh0Tm9ybSk7XG4gICAgICBpZiAobmV4dFZhbCAhPT0gdGhpcy52YWx1ZSkge1xuICAgICAgICB0aGlzLnZhbHVlID0gbmV4dFZhbDtcbiAgICAgICAgdGhpcy5yZW5kZXJWaXN1YWwoKTtcbiAgICAgICAgdGhpcy5vcHRzLm9uQ2hhbmdlKHRoaXMudmFsdWUpO1xuICAgICAgICBjb25zdCBidWNrZXQgPSBNYXRoLmZsb29yKG5leHROb3JtICogMjQpO1xuICAgICAgICBpZiAoYnVja2V0ICE9PSB0aGlzLmxhc3RUaWNrQnVja2V0KSB7XG4gICAgICAgICAgdGhpcy5sYXN0VGlja0J1Y2tldCA9IGJ1Y2tldDtcbiAgICAgICAgICB0aGlzLm9wdHMub25UaWNrPy4obmV4dE5vcm0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCBzdG9wRHJhZyA9ICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuZWwuY2xhc3NMaXN0LnJlbW92ZSgnaXMtZHJhZ2dpbmcnKTtcbiAgICB9O1xuICAgIGRpYWxXcmFwLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHN0b3BEcmFnKTtcbiAgICBkaWFsV3JhcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgc3RvcERyYWcpO1xuXG4gICAgZGlhbFdyYXAuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAgICd3aGVlbCcsXG4gICAgICAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMubnVkZ2UoZS5kZWx0YVkgPCAwID8gMC4wMjUgOiAtMC4wMjUpO1xuICAgICAgfSxcbiAgICAgIHsgcGFzc2l2ZTogZmFsc2UgfVxuICAgICk7XG5cbiAgICBkaWFsV3JhcC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAnQXJyb3dSaWdodCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLm51ZGdlKDAuMDMpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdBcnJvd0xlZnQnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5udWRnZSgtMC4wMyk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0VmFsdWUodjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52YWx1ZSA9IE1hdGgubWF4KHRoaXMub3B0cy5taW4sIE1hdGgubWluKHRoaXMub3B0cy5tYXgsIHYpKTtcbiAgICB0aGlzLnJlbmRlclZpc3VhbCgpO1xuICB9XG5cbiAgcHVibGljIHNldERpc2FibGVkKGRpc2FibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5lbC5jbGFzc0xpc3QudG9nZ2xlKCdpcy1kaXNhYmxlZCcsIGRpc2FibGVkKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVmlzdWFsKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vcm0gPSB0aGlzLnZhbHVlVG9Ob3JtKHRoaXMudmFsdWUpO1xuICAgIGNvbnN0IGFuZ2xlID0gLTEzNSArIG5vcm0gKiAyNzA7XG4gICAgdGhpcy5kaWFsR3JvdXAuc2V0QXR0cmlidXRlKCd0cmFuc2Zvcm0nLCBgcm90YXRlKCR7YW5nbGV9IDQwIDQwKWApO1xuICAgIGlmIChub3JtID4gMC4wMDUpIHtcbiAgICAgIHRoaXMuYXJjUGF0aC5zZXRBdHRyaWJ1dGUoJ2QnLCB0aGlzLmRlc2NyaWJlQXJjKDQwLCA0MCwgMzIsIC0xMzUsIGFuZ2xlKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXJjUGF0aC5zZXRBdHRyaWJ1dGUoJ2QnLCAnJyk7XG4gICAgfVxuICAgIHRoaXMudmFsdWVFbC50ZXh0Q29udGVudCA9IHRoaXMub3B0cy5mb3JtYXRWYWx1ZSh0aGlzLnZhbHVlKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sYXJUb0NhcnRlc2lhbihjeDogbnVtYmVyLCBjeTogbnVtYmVyLCByOiBudW1iZXIsIGFuZ2xlRGVnOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHJhZCA9ICgoYW5nbGVEZWcgLSA5MCkgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICByZXR1cm4ge1xuICAgICAgeDogY3ggKyByICogTWF0aC5jb3MocmFkKSxcbiAgICAgIHk6IGN5ICsgciAqIE1hdGguc2luKHJhZCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZGVzY3JpYmVBcmMoY3g6IG51bWJlciwgY3k6IG51bWJlciwgcjogbnVtYmVyLCBzdGFydEFuZ2xlOiBudW1iZXIsIGVuZEFuZ2xlOiBudW1iZXIpOiBzdHJpbmcge1xuICAgIGNvbnN0IHN0YXJ0ID0gdGhpcy5wb2xhclRvQ2FydGVzaWFuKGN4LCBjeSwgciwgZW5kQW5nbGUpO1xuICAgIGNvbnN0IGVuZCA9IHRoaXMucG9sYXJUb0NhcnRlc2lhbihjeCwgY3ksIHIsIHN0YXJ0QW5nbGUpO1xuICAgIGNvbnN0IGxhcmdlQXJjID0gZW5kQW5nbGUgLSBzdGFydEFuZ2xlIDw9IDE4MCA/ICcwJyA6ICcxJztcbiAgICByZXR1cm4gYE0gJHtzdGFydC54LnRvRml4ZWQoMil9ICR7c3RhcnQueS50b0ZpeGVkKDIpfSBBICR7cn0gJHtyfSAwICR7bGFyZ2VBcmN9IDAgJHtlbmQueC50b0ZpeGVkKDIpfSAke2VuZC55LnRvRml4ZWQoMil9YDtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIGxvYWRTdGF0ZSxcbiAgcmVnaXN0ZXJBdXRvU2F2ZSxcbiAgc2F2ZVN0YXRlLFxufSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IGV2YWx1YXRlU2lnbmFsTWV0cmljcywgU2lnbmFsRW5naW5lIH0gZnJvbSAnLi9hdWRpby9TaWduYWxFbmdpbmUnO1xuaW1wb3J0IHsgSU5UUk9fVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuL2RhdGEvY29uY2VwdHMnO1xuaW1wb3J0IHsgY3JlYXRlRGVmYXVsdEZpbHRlcnMsIE1JU1NJT05TIH0gZnJvbSAnLi9kYXRhL21pc3Npb25zJztcbmltcG9ydCB7IE9zY2lsbG9zY29wZVJlbmRlcmVyIH0gZnJvbSAnLi9yZW5kZXIvT3NjaWxsb3Njb3BlUmVuZGVyZXInO1xuaW1wb3J0IHR5cGUge1xuICBGaWx0ZXJTdGF0ZSxcbiAgR2FtZUhhbmRsZSxcbiAgTWlzc2lvbkNvbmZpZyxcbiAgU2F2ZURhdGEsXG4gIFNjcmVlbk1vZGUsXG4gIFNpZ25hbE1ldHJpY3MsXG4gIFZpZXdNb2RlLFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IE1vZGFsTWFuYWdlciB9IGZyb20gJy4vdWkvTW9kYWxzJztcbmltcG9ydCB7IFJvdGFyeUtub2IgfSBmcm9tICcuL3VpL1JvdGFyeUtub2InO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdmb3VyaWVyX25vaXNlX2xhYl9zYXZlX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY3VycmVudE1pc3Npb25JbmRleDogMCxcbiAgY29tcGxldGVkVHV0b3JpYWw6IGZhbHNlLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICBtaXNzaW9uczoge30sXG4gIHRvdGFsU2NvcmU6IDAsXG59O1xuXG5mdW5jdGlvbiBzYW5pdGl6ZVNhdmUocmF3OiB1bmtub3duKTogU2F2ZURhdGEge1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0JykgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBjb25zdCBvYmogPSByYXcgYXMgUGFydGlhbDxTYXZlRGF0YT47XG4gIGNvbnN0IGlkeCA9XG4gICAgdHlwZW9mIG9iai5jdXJyZW50TWlzc2lvbkluZGV4ID09PSAnbnVtYmVyJyAmJlxuICAgIE51bWJlci5pc0Zpbml0ZShvYmouY3VycmVudE1pc3Npb25JbmRleClcbiAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oTUlTU0lPTlMubGVuZ3RoIC0gMSwgTWF0aC5mbG9vcihvYmouY3VycmVudE1pc3Npb25JbmRleCkpKVxuICAgICAgOiAwO1xuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgY3VycmVudE1pc3Npb25JbmRleDogaWR4LFxuICAgIGNvbXBsZXRlZFR1dG9yaWFsOiBCb29sZWFuKG9iai5jb21wbGV0ZWRUdXRvcmlhbCksXG4gICAgc2VlbkNvbmNlcHRzOiBBcnJheS5pc0FycmF5KG9iai5zZWVuQ29uY2VwdHMpID8gb2JqLnNlZW5Db25jZXB0cy5maWx0ZXIoKHMpID0+IHR5cGVvZiBzID09PSAnc3RyaW5nJykgOiBbXSxcbiAgICBtaXNzaW9uczogb2JqLm1pc3Npb25zICYmIHR5cGVvZiBvYmoubWlzc2lvbnMgPT09ICdvYmplY3QnID8geyAuLi5vYmoubWlzc2lvbnMgfSA6IHt9LFxuICAgIHRvdGFsU2NvcmU6XG4gICAgICB0eXBlb2Ygb2JqLnRvdGFsU2NvcmUgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShvYmoudG90YWxTY29yZSlcbiAgICAgICAgPyBNYXRoLm1heCgwLCBNYXRoLmZsb29yKG9iai50b3RhbFNjb3JlKSlcbiAgICAgICAgOiAwLFxuICB9O1xufVxuXG5jbGFzcyBGb3VyaWVyTm9pc2VMYWJBcHAge1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgbWlzc2lvbkluZGV4ID0gMDtcbiAgcHJpdmF0ZSB2aWV3TW9kZTogVmlld01vZGUgPSAnZHVhbCc7XG4gIHByaXZhdGUgZmlsdGVyczogRmlsdGVyU3RhdGUgPSBjcmVhdGVEZWZhdWx0RmlsdGVycygpO1xuICBwcml2YXRlIG1ldHJpY3M6IFNpZ25hbE1ldHJpY3M7XG5cbiAgcHJpdmF0ZSBlbmdpbmU6IFNpZ25hbEVuZ2luZTtcbiAgcHJpdmF0ZSByZW5kZXJlcjogT3NjaWxsb3Njb3BlUmVuZGVyZXI7XG4gIHByaXZhdGUgbW9kYWxzOiBNb2RhbE1hbmFnZXI7XG5cbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuICBwcml2YXRlIG1pc3Npb25Bd2FyZGVkVGhpc1J1biA9IGZhbHNlO1xuICBwcml2YXRlIHR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwSW5kZXggPSAwO1xuICBwcml2YXRlIG92ZXJDdXRDb25jZXB0VHJpZ2dlcmVkID0gZmFsc2U7XG5cbiAgLy8gVUkgZWxlbWVudHNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsYWJTaGVsbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG1pc3Npb25TdHJpcCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJyaWVmaW5nVGl0bGUhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBicmllZmluZ1RleHQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBicmllZmluZ0NvbnRleHQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEJhciE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHdhcm5pbmdCYW5uZXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbGFyaXR5VmFsdWVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsYXJpdHlCYXJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGludGVncml0eVZhbHVlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnRlZ3JpdHlCYXJFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG5vaXNlQ3V0VmFsdWVFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxvY2tQcm9ncmVzc0VsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbG9ja0xhYmVsRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb25pdG9yQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHZpZXdCdXR0b25zOiBSZWNvcmQ8Vmlld01vZGUsIEhUTUxCdXR0b25FbGVtZW50PiA9IHt9IGFzIFJlY29yZDxWaWV3TW9kZSwgSFRNTEJ1dHRvbkVsZW1lbnQ+O1xuXG4gIC8vIEZpbHRlciBtb2R1bGVzICYga25vYnNcbiAgcHJpdmF0ZSBtb2R1bGVFbHM6IFJlY29yZDwnbm90Y2gnIHwgJ2xvd1Bhc3MnIHwgJ2hpZ2hQYXNzJyB8ICdhbmMnLCBIVE1MRWxlbWVudD4gPSB7fSBhcyBSZWNvcmQ8XG4gICAgJ25vdGNoJyB8ICdsb3dQYXNzJyB8ICdoaWdoUGFzcycgfCAnYW5jJyxcbiAgICBIVE1MRWxlbWVudFxuICA+O1xuICBwcml2YXRlIHRvZ2dsZUJ0bnM6IFJlY29yZDwnbm90Y2gnIHwgJ2xvd1Bhc3MnIHwgJ2hpZ2hQYXNzJyB8ICdhbmMnLCBIVE1MQnV0dG9uRWxlbWVudD4gPSB7fSBhcyBSZWNvcmQ8XG4gICAgJ25vdGNoJyB8ICdsb3dQYXNzJyB8ICdoaWdoUGFzcycgfCAnYW5jJyxcbiAgICBIVE1MQnV0dG9uRWxlbWVudFxuICA+O1xuICBwcml2YXRlIGtub2JzIToge1xuICAgIG5vdGNoRnJlcTogUm90YXJ5S25vYjtcbiAgICBub3RjaFE6IFJvdGFyeUtub2I7XG4gICAgbG93UGFzc0ZyZXE6IFJvdGFyeUtub2I7XG4gICAgaGlnaFBhc3NGcmVxOiBSb3RhcnlLbm9iO1xuICAgIGFuY1BoYXNlOiBSb3RhcnlLbm9iO1xuICAgIGFuY0dhaW46IFJvdGFyeUtub2I7XG4gIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5lbmdpbmUgPSBuZXcgU2lnbmFsRW5naW5lKCk7XG4gICAgdGhpcy5tZXRyaWNzID0gZXZhbHVhdGVTaWduYWxNZXRyaWNzKHRoaXMuZ2V0TWlzc2lvbigpLCB0aGlzLmZpbHRlcnMsIDAsIDApO1xuXG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29zY2lsbG9zY29wZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLnJlbmRlcmVyID0gbmV3IE9zY2lsbG9zY29wZVJlbmRlcmVyKGNhbnZhcywgKGh6KSA9PiB7XG4gICAgICAvLyBDbGlja2luZyBhIGZyZXF1ZW5jeSBzcGlrZSBvbiB0aGUgRkZUIGdlbnRseSBzaG93cyBmZWVkYmFjayBhbmQgaWYgTm90Y2ggaXMgZW5hYmxlZCBvbiBNMS9NNC9NNSwgaGludHMgZnJlcXVlbmN5XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmZpbHRlcnMubm90Y2hFbmFibGVkICYmIGh6ID49IDIwICYmIGh6IDw9IDUwMCkge1xuICAgICAgICB0aGlzLmVuZ2luZS5wbGF5S25vYlRpY2soMC42KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IGFwcFJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwLXJvb3QnKSE7XG4gICAgdGhpcy5tb2RhbHMgPSBuZXcgTW9kYWxNYW5hZ2VyKGFwcFJvb3QsICgpID0+IHtcbiAgICAgIGNvbnN0IG9wZW4gPSB0aGlzLm1vZGFscy5pc0NvbmNlcHRPcGVuKCkgfHwgdGhpcy5tb2RhbHMuaXNDZXJ0aWZpY2F0ZU9wZW4oKTtcbiAgICAgIHRoaXMubGFiU2hlbGw/LmNsYXNzTGlzdC50b2dnbGUoJ2lzLW1vZGFsLW9wZW4nLCBvcGVuKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd0dhbWVTdGF0ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idWlsZERvbVJlZnMoKTtcbiAgICB0aGlzLmJ1aWxkQ29udHJvbHMoKTtcbiAgICB0aGlzLmJpbmRHbG9iYWxFdmVudHMoKTtcbiAgICB0aGlzLmV4cG9zZVdpbmRvd0hhbmRsZSgpO1xuXG4gICAgdm9pZCB0aGlzLmluaXRBc3luYygpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRNaXNzaW9uKCk6IE1pc3Npb25Db25maWcge1xuICAgIHJldHVybiBNSVNTSU9OU1t0aGlzLm1pc3Npb25JbmRleF0gPz8gTUlTU0lPTlNbMF07XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGluaXRBc3luYygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cbiAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgIHRoaXMuc2F2ZURhdGEgPSBzYW5pdGl6ZVNhdmUobG9hZGVkKTtcbiAgICB0aGlzLm1pc3Npb25JbmRleCA9IHRoaXMuc2F2ZURhdGEuY3VycmVudE1pc3Npb25JbmRleDtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogdGhpcy5zYXZlRGF0YSB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCB9KTtcblxuICAgIHRoaXMucmVuZGVyTWlzc2lvblN0cmlwKCk7XG4gICAgdGhpcy5hcHBseU1pc3Npb25Ub1VpKGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgIHRoaXMuc3luY1dpbmRvd0dhbWVTdGF0ZSgpO1xuXG4gICAgdGhpcy5sYXN0RnJhbWVNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMubG9vcCh0aGlzLmxhc3RGcmFtZU1zKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGREb21SZWZzKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5sYWJTaGVsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsYWItc2hlbGwnKSE7XG4gICAgdGhpcy5taXNzaW9uU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1zdHJpcCcpITtcbiAgICB0aGlzLmJyaWVmaW5nVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWZpbmctdGl0bGUnKSE7XG4gICAgdGhpcy5icmllZmluZ1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJpZWZpbmctdGV4dCcpITtcbiAgICB0aGlzLmJyaWVmaW5nQ29udGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdicmllZmluZy1jb250ZXh0JykhO1xuICAgIHRoaXMudHV0b3JpYWxCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHV0b3JpYWwtYmFyJykhO1xuICAgIHRoaXMud2FybmluZ0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVyY3V0LXdhcm5pbmcnKSE7XG4gICAgdGhpcy5jbGFyaXR5VmFsdWVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRyaWMtY2xhcml0eS12YWwnKSE7XG4gICAgdGhpcy5jbGFyaXR5QmFyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWV0cmljLWNsYXJpdHktYmFyJykhO1xuICAgIHRoaXMuaW50ZWdyaXR5VmFsdWVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtZXRyaWMtaW50ZWdyaXR5LXZhbCcpITtcbiAgICB0aGlzLmludGVncml0eUJhckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldHJpYy1pbnRlZ3JpdHktYmFyJykhO1xuICAgIHRoaXMubm9pc2VDdXRWYWx1ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21ldHJpYy1ub2lzZWN1dC12YWwnKSE7XG4gICAgdGhpcy5sb2NrUHJvZ3Jlc3NFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NrLXByb2dyZXNzLWZpbGwnKSE7XG4gICAgdGhpcy5sb2NrTGFiZWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NrLXN0YXR1cy1sYWJlbCcpITtcbiAgICB0aGlzLm1vbml0b3JCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vbml0b3InKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMudmlld0J1dHRvbnMgPSB7XG4gICAgICBkdWFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldy1kdWFsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICB0aW1lOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldy10aW1lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBmcmVxOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmlldy1mcmVxJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgfTtcblxuICAgIHRoaXMubW9kdWxlRWxzID0ge1xuICAgICAgbm90Y2g6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2R1bGUtbm90Y2gnKSEsXG4gICAgICBsb3dQYXNzOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kdWxlLWxvd3Bhc3MnKSEsXG4gICAgICBoaWdoUGFzczogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZHVsZS1oaWdocGFzcycpISxcbiAgICAgIGFuYzogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZHVsZS1hbmMnKSEsXG4gICAgfTtcblxuICAgIHRoaXMudG9nZ2xlQnRucyA9IHtcbiAgICAgIG5vdGNoOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9nZ2xlLW5vdGNoJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBsb3dQYXNzOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9nZ2xlLWxvd3Bhc3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIGhpZ2hQYXNzOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9nZ2xlLWhpZ2hwYXNzJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBhbmM6IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2dnbGUtYW5jJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRDb250cm9scygpOiB2b2lkIHtcbiAgICBjb25zdCB0aWNrID0gKG46IG51bWJlcikgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuZW5naW5lLnBsYXlLbm9iVGljayhuKTtcbiAgICB9O1xuXG4gICAgdGhpcy5rbm9icyA9IHtcbiAgICAgIG5vdGNoRnJlcTogbmV3IFJvdGFyeUtub2Ioe1xuICAgICAgICBpZDogJ2tub2Itbm90Y2gtZnJlcScsXG4gICAgICAgIGxhYmVsOiAnTm90Y2ggRnJlcScsXG4gICAgICAgIG1pbjogMjAsXG4gICAgICAgIG1heDogNTAwLFxuICAgICAgICB2YWx1ZTogdGhpcy5maWx0ZXJzLm5vdGNoRnJlcSxcbiAgICAgICAgc3RlcDogMSxcbiAgICAgICAgbG9nYXJpdGhtaWM6IHRydWUsXG4gICAgICAgIGFjY2VudENvbG9yOiAnI2ZhY2MxNScsXG4gICAgICAgIGZvcm1hdFZhbHVlOiAodikgPT4gYCR7TWF0aC5yb3VuZCh2KX0gSHpgLFxuICAgICAgICBvbkNoYW5nZTogKHYpID0+IHtcbiAgICAgICAgICB0aGlzLmZpbHRlcnMubm90Y2hGcmVxID0gTWF0aC5yb3VuZCh2KTtcbiAgICAgICAgICB0aGlzLmNoZWNrVHV0b3JpYWxQcm9ncmVzcygpO1xuICAgICAgICB9LFxuICAgICAgICBvblRpY2s6IHRpY2ssXG4gICAgICB9KSxcbiAgICAgIG5vdGNoUTogbmV3IFJvdGFyeUtub2Ioe1xuICAgICAgICBpZDogJ2tub2Itbm90Y2gtcScsXG4gICAgICAgIGxhYmVsOiAnUSAoV2lkdGgpJyxcbiAgICAgICAgbWluOiAwLjgsXG4gICAgICAgIG1heDogMTgsXG4gICAgICAgIHZhbHVlOiB0aGlzLmZpbHRlcnMubm90Y2hRLFxuICAgICAgICBzdGVwOiAwLjIsXG4gICAgICAgIGFjY2VudENvbG9yOiAnI2ZhY2MxNScsXG4gICAgICAgIGZvcm1hdFZhbHVlOiAodikgPT4gYFEgJHt2LnRvRml4ZWQoMSl9YCxcbiAgICAgICAgb25DaGFuZ2U6ICh2KSA9PiB7XG4gICAgICAgICAgdGhpcy5maWx0ZXJzLm5vdGNoUSA9IE51bWJlcih2LnRvRml4ZWQoMSkpO1xuICAgICAgICB9LFxuICAgICAgICBvblRpY2s6IHRpY2ssXG4gICAgICB9KSxcbiAgICAgIGxvd1Bhc3NGcmVxOiBuZXcgUm90YXJ5S25vYih7XG4gICAgICAgIGlkOiAna25vYi1sb3dwYXNzLWZyZXEnLFxuICAgICAgICBsYWJlbDogJ0xQIEN1dG9mZicsXG4gICAgICAgIG1pbjogMzUwLFxuICAgICAgICBtYXg6IDEwMDAwLFxuICAgICAgICB2YWx1ZTogdGhpcy5maWx0ZXJzLmxvd1Bhc3NGcmVxLFxuICAgICAgICBzdGVwOiAyNSxcbiAgICAgICAgbG9nYXJpdGhtaWM6IHRydWUsXG4gICAgICAgIGFjY2VudENvbG9yOiAnI2E4NTVmNycsXG4gICAgICAgIGZvcm1hdFZhbHVlOiAodikgPT4gKHYgPj0gMTAwMCA/IGAkeyh2IC8gMTAwMCkudG9GaXhlZCgyKX1rYCA6IGAke01hdGgucm91bmQodil9IEh6YCksXG4gICAgICAgIG9uQ2hhbmdlOiAodikgPT4ge1xuICAgICAgICAgIHRoaXMuZmlsdGVycy5sb3dQYXNzRnJlcSA9IE1hdGgucm91bmQodik7XG4gICAgICAgIH0sXG4gICAgICAgIG9uVGljazogdGljayxcbiAgICAgIH0pLFxuICAgICAgaGlnaFBhc3NGcmVxOiBuZXcgUm90YXJ5S25vYih7XG4gICAgICAgIGlkOiAna25vYi1oaWdocGFzcy1mcmVxJyxcbiAgICAgICAgbGFiZWw6ICdIUCBDdXRvZmYnLFxuICAgICAgICBtaW46IDIwLFxuICAgICAgICBtYXg6IDE0MDAsXG4gICAgICAgIHZhbHVlOiB0aGlzLmZpbHRlcnMuaGlnaFBhc3NGcmVxLFxuICAgICAgICBzdGVwOiA1LFxuICAgICAgICBsb2dhcml0aG1pYzogdHJ1ZSxcbiAgICAgICAgYWNjZW50Q29sb3I6ICcjMzhiZGY4JyxcbiAgICAgICAgZm9ybWF0VmFsdWU6ICh2KSA9PiBgJHtNYXRoLnJvdW5kKHYpfSBIemAsXG4gICAgICAgIG9uQ2hhbmdlOiAodikgPT4ge1xuICAgICAgICAgIHRoaXMuZmlsdGVycy5oaWdoUGFzc0ZyZXEgPSBNYXRoLnJvdW5kKHYpO1xuICAgICAgICB9LFxuICAgICAgICBvblRpY2s6IHRpY2ssXG4gICAgICB9KSxcbiAgICAgIGFuY1BoYXNlOiBuZXcgUm90YXJ5S25vYih7XG4gICAgICAgIGlkOiAna25vYi1hbmMtcGhhc2UnLFxuICAgICAgICBsYWJlbDogJ1BoYXNlJyxcbiAgICAgICAgbWluOiAwLFxuICAgICAgICBtYXg6IDM2MCxcbiAgICAgICAgdmFsdWU6IHRoaXMuZmlsdGVycy5hbmNQaGFzZURlZyxcbiAgICAgICAgc3RlcDogMixcbiAgICAgICAgYWNjZW50Q29sb3I6ICcjMjJkM2VlJyxcbiAgICAgICAgZm9ybWF0VmFsdWU6ICh2KSA9PiBgJHtNYXRoLnJvdW5kKHYpfVx1MDBCMGAsXG4gICAgICAgIG9uQ2hhbmdlOiAodikgPT4ge1xuICAgICAgICAgIHRoaXMuZmlsdGVycy5hbmNQaGFzZURlZyA9IE1hdGgucm91bmQodik7XG4gICAgICAgIH0sXG4gICAgICAgIG9uVGljazogdGljayxcbiAgICAgIH0pLFxuICAgICAgYW5jR2FpbjogbmV3IFJvdGFyeUtub2Ioe1xuICAgICAgICBpZDogJ2tub2ItYW5jLWdhaW4nLFxuICAgICAgICBsYWJlbDogJ0FOQyBHYWluJyxcbiAgICAgICAgbWluOiAwLFxuICAgICAgICBtYXg6IDEuNSxcbiAgICAgICAgdmFsdWU6IHRoaXMuZmlsdGVycy5hbmNHYWluLFxuICAgICAgICBzdGVwOiAwLjA1LFxuICAgICAgICBhY2NlbnRDb2xvcjogJyMyMmQzZWUnLFxuICAgICAgICBmb3JtYXRWYWx1ZTogKHYpID0+IGAke3YudG9GaXhlZCgyKX1cdTAwRDdgLFxuICAgICAgICBvbkNoYW5nZTogKHYpID0+IHtcbiAgICAgICAgICB0aGlzLmZpbHRlcnMuYW5jR2FpbiA9IE51bWJlcih2LnRvRml4ZWQoMikpO1xuICAgICAgICB9LFxuICAgICAgICBvblRpY2s6IHRpY2ssXG4gICAgICB9KSxcbiAgICB9O1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2tub2JzLW5vdGNoJykhLmFwcGVuZCh0aGlzLmtub2JzLm5vdGNoRnJlcS5lbCwgdGhpcy5rbm9icy5ub3RjaFEuZWwpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdrbm9icy1sb3dwYXNzJykhLmFwcGVuZCh0aGlzLmtub2JzLmxvd1Bhc3NGcmVxLmVsKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgna25vYnMtaGlnaHBhc3MnKSEuYXBwZW5kKHRoaXMua25vYnMuaGlnaFBhc3NGcmVxLmVsKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgna25vYnMtYW5jJykhLmFwcGVuZCh0aGlzLmtub2JzLmFuY1BoYXNlLmVsLCB0aGlzLmtub2JzLmFuY0dhaW4uZWwpO1xuXG4gICAgLy8gRmlsdGVyIHBvd2VyIHN3aXRjaGVzXG4gICAgY29uc3QgYmluZFN3aXRjaCA9IChcbiAgICAgIGtleTogJ25vdGNoJyB8ICdsb3dQYXNzJyB8ICdoaWdoUGFzcycgfCAnYW5jJyxcbiAgICAgIHByb3A6ICdub3RjaEVuYWJsZWQnIHwgJ2xvd1Bhc3NFbmFibGVkJyB8ICdoaWdoUGFzc0VuYWJsZWQnIHwgJ2FuY0VuYWJsZWQnXG4gICAgKSA9PiB7XG4gICAgICB0aGlzLnRvZ2dsZUJ0bnNba2V5XS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5maWx0ZXJzW3Byb3BdID0gIXRoaXMuZmlsdGVyc1twcm9wXTtcbiAgICAgICAgdGhpcy5lbmdpbmUucGxheVN3aXRjaENsaWNrKHRoaXMuZmlsdGVyc1twcm9wXSk7XG4gICAgICAgIHRoaXMuc3luY0ZpbHRlclVpKCk7XG4gICAgICAgIHRoaXMuY2hlY2tUdXRvcmlhbFByb2dyZXNzKCk7XG4gICAgICB9KTtcbiAgICB9O1xuICAgIGJpbmRTd2l0Y2goJ25vdGNoJywgJ25vdGNoRW5hYmxlZCcpO1xuICAgIGJpbmRTd2l0Y2goJ2xvd1Bhc3MnLCAnbG93UGFzc0VuYWJsZWQnKTtcbiAgICBiaW5kU3dpdGNoKCdoaWdoUGFzcycsICdoaWdoUGFzc0VuYWJsZWQnKTtcbiAgICBiaW5kU3dpdGNoKCdhbmMnLCAnYW5jRW5hYmxlZCcpO1xuXG4gICAgLy8gUXVpY2staW52ZXJ0IDE4MFx1MDBCMCBoZWxwZXIgYnV0dG9uIGluc2lkZSBBTkMgbW9kdWxlXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hbmMtaW52ZXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuZmlsdGVycy5hbmNFbmFibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZmlsdGVycy5hbmNQaGFzZURlZyA9IDE4MDtcbiAgICAgIHRoaXMuZW5naW5lLnBsYXlTd2l0Y2hDbGljayh0cnVlKTtcbiAgICAgIHRoaXMuc3luY0ZpbHRlclVpKCk7XG4gICAgfSk7XG5cbiAgICAvLyBWaWV3IG1vZGUgYnV0dG9uc1xuICAgIChbJ2R1YWwnLCAndGltZScsICdmcmVxJ10gYXMgVmlld01vZGVbXSkuZm9yRWFjaCgobW9kZSkgPT4ge1xuICAgICAgdGhpcy52aWV3QnV0dG9uc1ttb2RlXS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5zZXRWaWV3TW9kZShtb2RlKTtcbiAgICAgICAgdGhpcy5lbmdpbmUucGxheVN3aXRjaENsaWNrKHRydWUpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBUb3AgYmFyIHV0aWxpdHkgYnV0dG9uc1xuICAgIHRoaXMubW9uaXRvckJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW5naW5lLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmZpbHRlcnMuc2lnbmFsTW9uaXRvck9uID0gIXRoaXMuZmlsdGVycy5zaWduYWxNb25pdG9yT247XG4gICAgICB0aGlzLmVuZ2luZS5wbGF5U3dpdGNoQ2xpY2sodGhpcy5maWx0ZXJzLnNpZ25hbE1vbml0b3JPbik7XG4gICAgICB0aGlzLnN5bmNUb3BCYXJVaSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuZW5naW5lLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY1RvcEJhclVpKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdsb3NzYXJ5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuZW5naW5lLnBsYXlQb3B1cENoaW1lKCk7XG4gICAgICB0aGlzLm1vZGFscy5zaG93R2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW5naW5lLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmVuZ2luZS5wbGF5UG9wdXBDaGltZSgpO1xuICAgICAgdGhpcy5zaG93SGludFRvYXN0KHRoaXMuZ2V0TWlzc2lvbigpLmhpbnQpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldC1rbm9icycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZW5naW5lLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmZpbHRlcnMgPSBjcmVhdGVEZWZhdWx0RmlsdGVycygpO1xuICAgICAgdGhpcy5lbmdpbmUucGxheVN3aXRjaENsaWNrKGZhbHNlKTtcbiAgICAgIHRoaXMuc3luY0ZpbHRlclVpKCk7XG4gICAgfSk7XG5cbiAgICAvLyBTdGFydCBDVEEgb24gVGl0bGUgc2NyZWVuXG4gICAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWxhYicpITtcbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRMYWIoKTtcbiAgICB9KTtcblxuICAgIC8vIEFsbG93IHRhcHBpbmcgYW55d2hlcmUgb24gdGl0bGUgY2FyZCBiYWNrZHJvcCB0byBzdGFydCBjbGVhbmx5XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLnRpdGxlT3ZlcmxheSkge1xuICAgICAgICB0aGlzLnN0YXJ0TGFiKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRHbG9iYWxFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKDEvMi8zIGZvciB2aWV3cywgQXJyb3cvQUQgZm9yIE5vdGNoIEZyZXEsIFNwYWNlIGZvciBOb3RjaCB0b2dnbGUsIE0gZm9yIG11dGUpXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRMYWIoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScgJiYgKHRoaXMubW9kYWxzLmlzQ29uY2VwdE9wZW4oKSB8fCB0aGlzLm1vZGFscy5pc0NlcnRpZmljYXRlT3BlbigpKSkge1xuICAgICAgICB0aGlzLm1vZGFscy5jbG9zZUFsbCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzEnKSB7XG4gICAgICAgIHRoaXMuc2V0Vmlld01vZGUoJ2R1YWwnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcyJykge1xuICAgICAgICB0aGlzLnNldFZpZXdNb2RlKCd0aW1lJyk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHtcbiAgICAgICAgdGhpcy5zZXRWaWV3TW9kZSgnZnJlcScpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5maWx0ZXJzLm5vdGNoRW5hYmxlZCA9ICF0aGlzLmZpbHRlcnMubm90Y2hFbmFibGVkO1xuICAgICAgICB0aGlzLmVuZ2luZS5wbGF5U3dpdGNoQ2xpY2sodGhpcy5maWx0ZXJzLm5vdGNoRW5hYmxlZCk7XG4gICAgICAgIHRoaXMuc3luY0ZpbHRlclVpKCk7XG4gICAgICAgIHRoaXMuY2hlY2tUdXRvcmlhbFByb2dyZXNzKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnYScpIHtcbiAgICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5maWx0ZXJzLm5vdGNoRW5hYmxlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZmlsdGVycy5ub3RjaEZyZXEgPSBNYXRoLm1heCgyMCwgdGhpcy5maWx0ZXJzLm5vdGNoRnJlcSAtIDUpO1xuICAgICAgICB0aGlzLmVuZ2luZS5wbGF5S25vYlRpY2soMC40KTtcbiAgICAgICAgdGhpcy5zeW5jRmlsdGVyVWkoKTtcbiAgICAgICAgdGhpcy5jaGVja1R1dG9yaWFsUHJvZ3Jlc3MoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZCcpIHtcbiAgICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5maWx0ZXJzLm5vdGNoRW5hYmxlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZmlsdGVycy5ub3RjaEZyZXEgPSBNYXRoLm1pbig1MDAsIHRoaXMuZmlsdGVycy5ub3RjaEZyZXEgKyA1KTtcbiAgICAgICAgdGhpcy5lbmdpbmUucGxheUtub2JUaWNrKDAuNik7XG4gICAgICAgIHRoaXMuc3luY0ZpbHRlclVpKCk7XG4gICAgICAgIHRoaXMuY2hlY2tUdXRvcmlhbFByb2dyZXNzKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3cnKSB7XG4gICAgICAgIHRoaXMuZW5naW5lLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIHRoaXMuZmlsdGVycy5ub3RjaFEgPSBNYXRoLm1pbigxOCwgTnVtYmVyKCh0aGlzLmZpbHRlcnMubm90Y2hRICsgMC41KS50b0ZpeGVkKDEpKSk7XG4gICAgICAgIHRoaXMuc3luY0ZpbHRlclVpKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJyB8fCBlLmtleS50b0xvd2VyQ2FzZSgpID09PSAncycpIHtcbiAgICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5maWx0ZXJzLm5vdGNoUSA9IE1hdGgubWF4KDAuOCwgTnVtYmVyKCh0aGlzLmZpbHRlcnMubm90Y2hRIC0gMC41KS50b0ZpeGVkKDEpKSk7XG4gICAgICAgIHRoaXMuc3luY0ZpbHRlclVpKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdtJykge1xuICAgICAgICB0aGlzLmVuZ2luZS50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuc3luY1RvcEJhclVpKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRMYWIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmVuZ2luZS51bmxvY2tBbmRTdGFydCgpO1xuICAgIHRoaXMuZW5naW5lLnBsYXlTd2l0Y2hDbGljayh0cnVlKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmxhYlNoZWxsLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWJlaGluZC10aXRsZScpO1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG5cbiAgICAvLyBMYXVuY2ggaW50ZXJhY3RpdmUgaW50cm9kdWN0b3J5IHR1dG9yaWFsIG9uIGZpcnN0IGxhdW5jaCBvZiBNaXNzaW9uIDFcbiAgICBpZiAoIXRoaXMuc2F2ZURhdGEuY29tcGxldGVkVHV0b3JpYWwgJiYgdGhpcy5taXNzaW9uSW5kZXggPT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCA9IDA7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsQmFubmVyKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHJpZ2dlck1pc3Npb25JbnRyb0NvbmNlcHRzKCk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jVG9wQmFyVWkoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dHYW1lU3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRWaWV3TW9kZShtb2RlOiBWaWV3TW9kZSk6IHZvaWQge1xuICAgIHRoaXMudmlld01vZGUgPSBtb2RlO1xuICAgIChbJ2R1YWwnLCAndGltZScsICdmcmVxJ10gYXMgVmlld01vZGVbXSkuZm9yRWFjaCgobSkgPT4ge1xuICAgICAgdGhpcy52aWV3QnV0dG9uc1ttXS5jbGFzc0xpc3QudG9nZ2xlKCdpcy1hY3RpdmUnLCBtID09PSBtb2RlKTtcbiAgICB9KTtcbiAgICB0aGlzLmNoZWNrVHV0b3JpYWxQcm9ncmVzcygpO1xuICAgIHRoaXMuc3luY1dpbmRvd0dhbWVTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdE1pc3Npb24oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihNSVNTSU9OUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIHRoaXMubWlzc2lvbkluZGV4ID0gY2xhbXBlZDtcbiAgICB0aGlzLnNhdmVEYXRhLmN1cnJlbnRNaXNzaW9uSW5kZXggPSBjbGFtcGVkO1xuICAgIHRoaXMuZmlsdGVycyA9IGNyZWF0ZURlZmF1bHRGaWx0ZXJzKCk7XG4gICAgdGhpcy5taXNzaW9uQXdhcmRlZFRoaXNSdW4gPSBmYWxzZTtcbiAgICB0aGlzLm92ZXJDdXRDb25jZXB0VHJpZ2dlcmVkID0gZmFsc2U7XG4gICAgdGhpcy5tZXRyaWNzID0gZXZhbHVhdGVTaWduYWxNZXRyaWNzKHRoaXMuZ2V0TWlzc2lvbigpLCB0aGlzLmZpbHRlcnMsIDAsIDApO1xuXG4gICAgaWYgKGNsYW1wZWQgIT09IDApIHtcbiAgICAgIHRoaXMudHV0b3JpYWxBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMudHV0b3JpYWxCYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJNaXNzaW9uU3RyaXAoKTtcbiAgICB0aGlzLmFwcGx5TWlzc2lvblRvVWkodHJ1ZSk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZURhdGEpO1xuICAgIHRoaXMuc3luY1dpbmRvd0dhbWVTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNaXNzaW9uU3RyaXAoKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uU3RyaXAuaW5uZXJIVE1MID0gJyc7XG4gICAgTUlTU0lPTlMuZm9yRWFjaCgobSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjb25zdCBkb25lID0gQm9vbGVhbih0aGlzLnNhdmVEYXRhLm1pc3Npb25zW20uaWRdPy5jb21wbGV0ZWQpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBtaXNzaW9uLXBpbGwke2lkeCA9PT0gdGhpcy5taXNzaW9uSW5kZXggPyAnIGlzLWN1cnJlbnQnIDogJyd9JHtkb25lID8gJyBpcy1kb25lJyA6ICcnfWA7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwicGlsbC1udW1cIj4ke2RvbmUgPyAnXHUyNjA1JyA6IG0ubnVtYmVyfTwvc3Bhbj48c3BhbiBjbGFzcz1cInBpbGwtbGFiZWxcIj4ke20uc2hvcnRUaXRsZX08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5lbmdpbmUudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgdGhpcy5lbmdpbmUucGxheVN3aXRjaENsaWNrKHRydWUpO1xuICAgICAgICB0aGlzLnNlbGVjdE1pc3Npb24oaWR4KTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5taXNzaW9uU3RyaXAuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlNaXNzaW9uVG9VaSh0cmlnZ2VyUG9wdXBzOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuZ2V0TWlzc2lvbigpO1xuICAgIHRoaXMuYnJpZWZpbmdUaXRsZS50ZXh0Q29udGVudCA9IGBNaXNzaW9uICR7bWlzc2lvbi5udW1iZXJ9OiAke21pc3Npb24udGl0bGV9YDtcbiAgICB0aGlzLmJyaWVmaW5nQ29udGV4dC50ZXh0Q29udGVudCA9IG1pc3Npb24ucmVhbFdvcmxkQ29udGV4dDtcbiAgICB0aGlzLmJyaWVmaW5nVGV4dC50ZXh0Q29udGVudCA9IG1pc3Npb24ub2JqZWN0aXZlU3VtbWFyeTtcblxuICAgIC8vIFNob3cvaGlkZSBvciBsb2NrIHRvb2xzIGJhc2VkIG9uIG1pc3Npb24gYXZhaWxhYmlsaXR5XG4gICAgdGhpcy5tb2R1bGVFbHMubm90Y2guY2xhc3NMaXN0LnRvZ2dsZSgnaXMtbG9ja2VkJywgIW1pc3Npb24uYXZhaWxhYmxlVG9vbHMubm90Y2gpO1xuICAgIHRoaXMubW9kdWxlRWxzLmxvd1Bhc3MuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtbG9ja2VkJywgIW1pc3Npb24uYXZhaWxhYmxlVG9vbHMubG93UGFzcyk7XG4gICAgdGhpcy5tb2R1bGVFbHMuaGlnaFBhc3MuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtbG9ja2VkJywgIW1pc3Npb24uYXZhaWxhYmxlVG9vbHMuaGlnaFBhc3MpO1xuICAgIHRoaXMubW9kdWxlRWxzLmFuYy5jbGFzc0xpc3QudG9nZ2xlKCdpcy1sb2NrZWQnLCAhbWlzc2lvbi5hdmFpbGFibGVUb29scy5hbmMpO1xuXG4gICAgdGhpcy5zeW5jRmlsdGVyVWkoKTtcbiAgICB0aGlzLnN5bmNUb3BCYXJVaSgpO1xuXG4gICAgaWYgKHRyaWdnZXJQb3B1cHMgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy50cmlnZ2VyTWlzc2lvbkludHJvQ29uY2VwdHMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJNaXNzaW9uSW50cm9Db25jZXB0cygpOiB2b2lkIHtcbiAgICBjb25zdCBtaXNzaW9uID0gdGhpcy5nZXRNaXNzaW9uKCk7XG4gICAgY29uc3QgdW5zZWVuID0gbWlzc2lvbi5pbnRyb0NvbmNlcHRJZHMuZmlsdGVyKFxuICAgICAgKGlkKSA9PiAhdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMuaW5jbHVkZXMoaWQpXG4gICAgKTtcbiAgICBpZiAodW5zZWVuLmxlbmd0aCA+IDApIHtcbiAgICAgIHVuc2Vlbi5mb3JFYWNoKChpZCkgPT4gdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMucHVzaChpZCkpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZURhdGEpO1xuICAgICAgdGhpcy5lbmdpbmUucGxheVBvcHVwQ2hpbWUoKTtcbiAgICAgIHRoaXMubW9kYWxzLnF1ZXVlQ29uY2VwdHModW5zZWVuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNGaWx0ZXJVaSgpOiB2b2lkIHtcbiAgICB0aGlzLmtub2JzLm5vdGNoRnJlcS5zZXRWYWx1ZSh0aGlzLmZpbHRlcnMubm90Y2hGcmVxKTtcbiAgICB0aGlzLmtub2JzLm5vdGNoUS5zZXRWYWx1ZSh0aGlzLmZpbHRlcnMubm90Y2hRKTtcbiAgICB0aGlzLmtub2JzLmxvd1Bhc3NGcmVxLnNldFZhbHVlKHRoaXMuZmlsdGVycy5sb3dQYXNzRnJlcSk7XG4gICAgdGhpcy5rbm9icy5oaWdoUGFzc0ZyZXEuc2V0VmFsdWUodGhpcy5maWx0ZXJzLmhpZ2hQYXNzRnJlcSk7XG4gICAgdGhpcy5rbm9icy5hbmNQaGFzZS5zZXRWYWx1ZSh0aGlzLmZpbHRlcnMuYW5jUGhhc2VEZWcpO1xuICAgIHRoaXMua25vYnMuYW5jR2Fpbi5zZXRWYWx1ZSh0aGlzLmZpbHRlcnMuYW5jR2Fpbik7XG5cbiAgICBjb25zdCBzZXRUb2dnbGUgPSAoXG4gICAgICBrZXk6ICdub3RjaCcgfCAnbG93UGFzcycgfCAnaGlnaFBhc3MnIHwgJ2FuYycsXG4gICAgICBlbmFibGVkOiBib29sZWFuXG4gICAgKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLnRvZ2dsZUJ0bnNba2V5XTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy1vbicsIGVuYWJsZWQpO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gZW5hYmxlZCA/ICdBQ1RJVkUnIDogJ0JZUEFTUyc7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoZW5hYmxlZCkpO1xuICAgICAgdGhpcy5tb2R1bGVFbHNba2V5XS5jbGFzc0xpc3QudG9nZ2xlKCdpcy1hY3RpdmUnLCBlbmFibGVkKTtcbiAgICB9O1xuXG4gICAgc2V0VG9nZ2xlKCdub3RjaCcsIHRoaXMuZmlsdGVycy5ub3RjaEVuYWJsZWQpO1xuICAgIHNldFRvZ2dsZSgnbG93UGFzcycsIHRoaXMuZmlsdGVycy5sb3dQYXNzRW5hYmxlZCk7XG4gICAgc2V0VG9nZ2xlKCdoaWdoUGFzcycsIHRoaXMuZmlsdGVycy5oaWdoUGFzc0VuYWJsZWQpO1xuICAgIHNldFRvZ2dsZSgnYW5jJywgdGhpcy5maWx0ZXJzLmFuY0VuYWJsZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVG9wQmFyVWkoKTogdm9pZCB7XG4gICAgdGhpcy5tb25pdG9yQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLW9uJywgdGhpcy5maWx0ZXJzLnNpZ25hbE1vbml0b3JPbik7XG4gICAgdGhpcy5tb25pdG9yQnRuLnRleHRDb250ZW50ID0gdGhpcy5maWx0ZXJzLnNpZ25hbE1vbml0b3JPbiA/ICdBdWRpbzogT04nIDogJ0F1ZGlvOiBPRkYnO1xuXG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmVuZ2luZS5pc011dGVkKCk7XG4gICAgdGhpcy5tdXRlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLW11dGVkJywgbXV0ZWQpO1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCc7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclR1dG9yaWFsQmFubmVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50dXRvcmlhbEFjdGl2ZSB8fCB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID49IElOVFJPX1RVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2xlYXJUdXRvcmlhbEhpZ2hsaWdodHMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBzdGVwID0gSU5UUk9fVFVUT1JJQUxfU1RFUFNbdGhpcy50dXRvcmlhbFN0ZXBJbmRleF07XG4gICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0dXQtY29udGVudFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0LXRpdGxlXCI+JHtzdGVwLnRpdGxlfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHV0LXRleHRcIj4ke3N0ZXAuaW5zdHJ1Y3Rpb259PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJ0dXQtYWN0aW9uc1wiPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi10dXQtc2tpcFwiIGlkPVwiYnRuLXR1dC1jb25jZXB0XCI+TGVhcm4gQ29uY2VwdDwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi10dXQtc2tpcFwiIGlkPVwiYnRuLXR1dC1za2lwXCI+U2tpcCBHdWlkZTwvYnV0dG9uPlxuICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi10dXQtbmV4dFwiIGlkPVwiYnRuLXR1dC1uZXh0XCI+JHtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID09PSBJTlRST19UVVRPUklBTF9TVEVQUy5sZW5ndGggLSAxID8gJ0RvbmUnIDogJ05leHQgXHUyMTkyJ1xuICAgICAgICB9PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5jbGVhclR1dG9yaWFsSGlnaGxpZ2h0cygpO1xuICAgIGlmIChzdGVwLnRhcmdldFNlbGVjdG9yKSB7XG4gICAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKHN0ZXAudGFyZ2V0U2VsZWN0b3IpPy5jbGFzc0xpc3QuYWRkKCd0dXRvcmlhbC1oaWdobGlnaHQnKTtcbiAgICB9XG5cbiAgICB0aGlzLnR1dG9yaWFsQmFyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tdHV0LWNvbmNlcHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmVuZ2luZS51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgdGhpcy5lbmdpbmUucGxheVBvcHVwQ2hpbWUoKTtcbiAgICAgIHRoaXMubW9kYWxzLnF1ZXVlQ29uY2VwdHModGhpcy5nZXRNaXNzaW9uKCkuaW50cm9Db25jZXB0SWRzKTtcbiAgICB9KTtcblxuICAgIHRoaXMudHV0b3JpYWxCYXIucXVlcnlTZWxlY3RvcignI2J0bi10dXQtc2tpcCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICB9KTtcbiAgICB0aGlzLnR1dG9yaWFsQmFyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tdHV0LW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFkdmFuY2VUdXRvcmlhbCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclR1dG9yaWFsSGlnaGxpZ2h0cygpOiB2b2lkIHtcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcudHV0b3JpYWwtaGlnaGxpZ2h0JykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ3R1dG9yaWFsLWhpZ2hsaWdodCcpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1R1dG9yaWFsUHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnR1dG9yaWFsQWN0aXZlIHx8IHRoaXMudHV0b3JpYWxTdGVwSW5kZXggPj0gSU5UUk9fVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSByZXR1cm47XG4gICAgY29uc3Qgc3RlcCA9IElOVFJPX1RVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwSW5kZXhdO1xuICAgIGlmIChcbiAgICAgIHN0ZXAuY2hlY2tDb21wbGV0ZSAmJlxuICAgICAgc3RlcC5jaGVja0NvbXBsZXRlKHtcbiAgICAgICAgdmlld01vZGU6IHRoaXMudmlld01vZGUsXG4gICAgICAgIGZpbHRlcnM6IHRoaXMuZmlsdGVycyxcbiAgICAgICAgbWV0cmljczogdGhpcy5tZXRyaWNzLFxuICAgICAgfSlcbiAgICApIHtcbiAgICAgIHRoaXMuYWR2YW5jZVR1dG9yaWFsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbFN0ZXBJbmRleCsrO1xuICAgIGlmICh0aGlzLnR1dG9yaWFsU3RlcEluZGV4ID49IElOVFJPX1RVVE9SSUFMX1NURVBTLmxlbmd0aCkge1xuICAgICAgdGhpcy5maW5pc2hUdXRvcmlhbCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlbmRlclR1dG9yaWFsQmFubmVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR1dG9yaWFsQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRUdXRvcmlhbCA9IHRydWU7XG4gICAgdGhpcy50dXRvcmlhbEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNsZWFyVHV0b3JpYWxIaWdobGlnaHRzKCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZURhdGEpO1xuICAgIHRoaXMuc3luY1dpbmRvd0dhbWVTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93SGludFRvYXN0KG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC10b2FzdCcpITtcbiAgICB0b2FzdC50ZXh0Q29udGVudCA9IGBMYWIgSGludDogJHttc2d9YDtcbiAgICB0b2FzdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KE51bWJlcih0b2FzdC5kYXRhc2V0LnRpbWVySWQgfHwgMCkpO1xuICAgIGNvbnN0IGlkID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSwgNjUwMCk7XG4gICAgdG9hc3QuZGF0YXNldC50aW1lcklkID0gU3RyaW5nKGlkKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTWV0cmljc1VpKCk6IHZvaWQge1xuICAgIGNvbnN0IG0gPSB0aGlzLm1ldHJpY3M7XG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuZ2V0TWlzc2lvbigpO1xuXG4gICAgdGhpcy5jbGFyaXR5VmFsdWVFbC50ZXh0Q29udGVudCA9IGAke20uY2xhcml0eX0lYDtcbiAgICB0aGlzLmNsYXJpdHlCYXJFbC5zdHlsZS53aWR0aCA9IGAke20uY2xhcml0eX0lYDtcbiAgICB0aGlzLmNsYXJpdHlCYXJFbC5kYXRhc2V0LnN0YXRlID1cbiAgICAgIG0uY2xhcml0eSA+PSBtaXNzaW9uLnBhc3NDcml0ZXJpYS5taW5DbGFyaXR5ID8gJ2dvb2QnIDogbS5jbGFyaXR5ID49IDYwID8gJ21pZCcgOiAnbG93JztcblxuICAgIHRoaXMuaW50ZWdyaXR5VmFsdWVFbC50ZXh0Q29udGVudCA9IGAke20uc2lnbmFsSW50ZWdyaXR5fSVgO1xuICAgIHRoaXMuaW50ZWdyaXR5QmFyRWwuc3R5bGUud2lkdGggPSBgJHttLnNpZ25hbEludGVncml0eX0lYDtcbiAgICB0aGlzLmludGVncml0eUJhckVsLmRhdGFzZXQuc3RhdGUgPSBtLm92ZXJDdXRXYXJuaW5nID8gJ3dhcm4nIDogJ2dvb2QnO1xuXG4gICAgdGhpcy5ub2lzZUN1dFZhbHVlRWwudGV4dENvbnRlbnQgPSBgLSR7bS5ub2lzZVJlZHVjdGlvbkRiLnRvRml4ZWQoMSl9IGRCYDtcblxuICAgIC8vIExvY2sgcHJvZ3Jlc3MgYmFyXG4gICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChtLmhvbGRQcm9ncmVzcyAqIDEwMCk7XG4gICAgdGhpcy5sb2NrUHJvZ3Jlc3NFbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICBpZiAodGhpcy5taXNzaW9uQXdhcmRlZFRoaXNSdW4pIHtcbiAgICAgIHRoaXMubG9ja0xhYmVsRWwudGV4dENvbnRlbnQgPSAnQ1JFU1QgRUFSTkVEIFx1MjcxMyc7XG4gICAgICB0aGlzLmxvY2tMYWJlbEVsLmRhdGFzZXQuc3RhdGUgPSAnbG9ja2VkJztcbiAgICB9IGVsc2UgaWYgKG0uaG9sZFByb2dyZXNzID4gMC4wMikge1xuICAgICAgdGhpcy5sb2NrTGFiZWxFbC50ZXh0Q29udGVudCA9IGBMT0NLSU5HIENMRUFOIFNJR05BTFx1MjAyNiAke3BjdH0lYDtcbiAgICAgIHRoaXMubG9ja0xhYmVsRWwuZGF0YXNldC5zdGF0ZSA9ICdsb2NraW5nJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb2NrTGFiZWxFbC50ZXh0Q29udGVudCA9IGBUQVJHRVQ6IFx1MjI2NSR7bWlzc2lvbi5wYXNzQ3JpdGVyaWEubWluQ2xhcml0eX0lIENMQVJJVFlgO1xuICAgICAgdGhpcy5sb2NrTGFiZWxFbC5kYXRhc2V0LnN0YXRlID0gJ2lkbGUnO1xuICAgIH1cblxuICAgIC8vIE92ZXItY3V0IGRpc3RvcnRpb24gd2FybmluZyBiYW5uZXJcbiAgICB0aGlzLndhcm5pbmdCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIW0ub3ZlckN1dFdhcm5pbmcpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVNaXNzaW9uQ29tcGxldGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWlzc2lvbkF3YXJkZWRUaGlzUnVuKSByZXR1cm47XG4gICAgdGhpcy5taXNzaW9uQXdhcmRlZFRoaXNSdW4gPSB0cnVlO1xuXG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuZ2V0TWlzc2lvbigpO1xuICAgIHRoaXMuZW5naW5lLnBsYXlTdWNjZXNzRmFuZmFyZSgpO1xuXG4gICAgaWYgKHRoaXMudHV0b3JpYWxBY3RpdmUpIHtcbiAgICAgIHRoaXMuZmluaXNoVHV0b3JpYWwoKTtcbiAgICB9XG5cbiAgICBjb25zdCBwcmV2ID0gdGhpcy5zYXZlRGF0YS5taXNzaW9uc1ttaXNzaW9uLmlkXTtcbiAgICB0aGlzLnNhdmVEYXRhLm1pc3Npb25zW21pc3Npb24uaWRdID0ge1xuICAgICAgY29tcGxldGVkOiB0cnVlLFxuICAgICAgYmVzdENsYXJpdHk6IE1hdGgubWF4KHByZXY/LmJlc3RDbGFyaXR5ID8/IDAsIHRoaXMubWV0cmljcy5jbGFyaXR5KSxcbiAgICAgIGJlc3RJbnRlZ3JpdHk6IE1hdGgubWF4KHByZXY/LmJlc3RJbnRlZ3JpdHkgPz8gMCwgdGhpcy5tZXRyaWNzLnNpZ25hbEludGVncml0eSksXG4gICAgICBlYXJuZWRBdDogbmV3IERhdGUoKS50b0lTT1N0cmluZygpLFxuICAgIH07XG4gICAgdGhpcy5zYXZlRGF0YS50b3RhbFNjb3JlID0gT2JqZWN0LnZhbHVlcyh0aGlzLnNhdmVEYXRhLm1pc3Npb25zKS5yZWR1Y2UoXG4gICAgICAoc3VtLCByZWMpID0+IHN1bSArIChyZWMuY29tcGxldGVkID8gcmVjLmJlc3RDbGFyaXR5ICogMTAgOiAwKSxcbiAgICAgIDBcbiAgICApO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmVEYXRhKTtcbiAgICB0aGlzLnJlbmRlck1pc3Npb25TdHJpcCgpO1xuXG4gICAgY29uc3QgaGFzTmV4dCA9IHRoaXMubWlzc2lvbkluZGV4IDwgTUlTU0lPTlMubGVuZ3RoIC0gMTtcbiAgICB0aGlzLm1vZGFscy5zaG93Q2VydGlmaWNhdGUobWlzc2lvbiwgdGhpcy5tZXRyaWNzLCBoYXNOZXh0LCAoKSA9PiB7XG4gICAgICB0aGlzLnNlbGVjdE1pc3Npb24oaGFzTmV4dCA/IHRoaXMubWlzc2lvbkluZGV4ICsgMSA6IDApO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCBkdCkpO1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmdldE1pc3Npb24oKTtcblxuICAgIC8vIE9ubHkgYWR2YW5jZSBtaXNzaW9uIGxvY2sgdGltZXIgZHVyaW5nIGFjdGl2ZSBnYW1lcGxheSB3aGVuIG5vIG1vZGFsIGlzIGJsb2NraW5nXG4gICAgY29uc3QgY2FuTG9jayA9XG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmXG4gICAgICAhdGhpcy5tb2RhbHMuaXNDb25jZXB0T3BlbigpICYmXG4gICAgICAhdGhpcy5tb2RhbHMuaXNDZXJ0aWZpY2F0ZU9wZW4oKTtcblxuICAgIHRoaXMubWV0cmljcyA9IGV2YWx1YXRlU2lnbmFsTWV0cmljcyhcbiAgICAgIG1pc3Npb24sXG4gICAgICB0aGlzLmZpbHRlcnMsXG4gICAgICBjYW5Mb2NrID8gdGhpcy5tZXRyaWNzLmhvbGRQcm9ncmVzcyA6IDAsXG4gICAgICBjYW5Mb2NrID8gY2xhbXBlZER0IDogMFxuICAgICk7XG5cbiAgICB0aGlzLmVuZ2luZS51cGRhdGUoXG4gICAgICBjbGFtcGVkRHQsXG4gICAgICBtaXNzaW9uLFxuICAgICAgdGhpcy5maWx0ZXJzLFxuICAgICAgdGhpcy5tZXRyaWNzLFxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJ1xuICAgICk7XG5cbiAgICAvLyBBdXRvbWF0aWNhbGx5IGV4cGxhaW4gU2lnbmFsIEludGVncml0eSBpZiBwbGF5ZXIgdHJpZ2dlcnMgT3Zlci1DdXQgZm9yIHRoZSBmaXJzdCB0aW1lXG4gICAgaWYgKFxuICAgICAgY2FuTG9jayAmJlxuICAgICAgdGhpcy5tZXRyaWNzLm92ZXJDdXRXYXJuaW5nICYmXG4gICAgICAhdGhpcy5vdmVyQ3V0Q29uY2VwdFRyaWdnZXJlZCAmJlxuICAgICAgIXRoaXMuc2F2ZURhdGEuc2VlbkNvbmNlcHRzLmluY2x1ZGVzKCdvdmVyY3V0JylcbiAgICApIHtcbiAgICAgIHRoaXMub3ZlckN1dENvbmNlcHRUcmlnZ2VyZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zYXZlRGF0YS5zZWVuQ29uY2VwdHMucHVzaCgnb3ZlcmN1dCcpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuc2F2ZURhdGEpO1xuICAgICAgdGhpcy5lbmdpbmUucGxheVBvcHVwQ2hpbWUoKTtcbiAgICAgIHRoaXMubW9kYWxzLnF1ZXVlQ29uY2VwdHMoWydvdmVyY3V0J10pO1xuICAgIH1cblxuICAgIGlmIChjYW5Mb2NrICYmIHRoaXMubWV0cmljcy5taXNzaW9uUGFzc2VkICYmICF0aGlzLm1pc3Npb25Bd2FyZGVkVGhpc1J1bikge1xuICAgICAgdGhpcy5oYW5kbGVNaXNzaW9uQ29tcGxldGUoKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50dXRvcmlhbEFjdGl2ZSkge1xuICAgICAgdGhpcy5jaGVja1R1dG9yaWFsUHJvZ3Jlc3MoKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZU1ldHJpY3NVaSgpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKFxuICAgICAgdGhpcy5lbmdpbmUuZ2V0U2ltVGltZSgpLFxuICAgICAgdGhpcy52aWV3TW9kZSxcbiAgICAgIG1pc3Npb24sXG4gICAgICB0aGlzLmZpbHRlcnMsXG4gICAgICB0aGlzLm1ldHJpY3NcbiAgICApO1xuICAgIHRoaXMuc3luY1dpbmRvd0dhbWVTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb29wID0gKG5vd01zOiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IChub3dNcyAtIHRoaXMubGFzdEZyYW1lTXMpIC8gMTAwMDtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gbm93TXM7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgfVxuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwcml2YXRlIHN5bmNXaW5kb3dHYW1lU3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmdldE1pc3Npb24oKTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zYXZlRGF0YS50b3RhbFNjb3JlLFxuICAgICAgbWlzc2lvbkluZGV4OiB0aGlzLm1pc3Npb25JbmRleCxcbiAgICAgIG1pc3Npb25JZDogbWlzc2lvbi5pZCxcbiAgICAgIHZpZXdNb2RlOiB0aGlzLnZpZXdNb2RlLFxuICAgICAgY2xhcml0eTogdGhpcy5tZXRyaWNzLmNsYXJpdHksXG4gICAgICBpbnRlZ3JpdHk6IHRoaXMubWV0cmljcy5zaWduYWxJbnRlZ3JpdHksXG4gICAgICBub2lzZVJlbWFpbmluZzogdGhpcy5tZXRyaWNzLm5vaXNlUmVtYWluaW5nLFxuICAgICAgb3ZlckN1dFdhcm5pbmc6IHRoaXMubWV0cmljcy5vdmVyQ3V0V2FybmluZyxcbiAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgY29uY2VwdE1vZGFsT3BlbjogdGhpcy5tb2RhbHMuaXNDb25jZXB0T3BlbigpLFxuICAgICAgY2VydGlmaWNhdGVPcGVuOiB0aGlzLm1vZGFscy5pc0NlcnRpZmljYXRlT3BlbigpLFxuICAgICAgZmlsdGVyczogeyAuLi50aGlzLmZpbHRlcnMgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgc3RhdGU6IHtcbiAgICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgICAgc2NvcmU6IHRoaXMuc2F2ZURhdGEudG90YWxTY29yZSxcbiAgICAgICAgbWlzc2lvbkluZGV4OiB0aGlzLm1pc3Npb25JbmRleCxcbiAgICAgICAgbWlzc2lvbklkOiB0aGlzLmdldE1pc3Npb24oKS5pZCxcbiAgICAgICAgdmlld01vZGU6IHRoaXMudmlld01vZGUsXG4gICAgICAgIGNsYXJpdHk6IHRoaXMubWV0cmljcy5jbGFyaXR5LFxuICAgICAgICBpbnRlZ3JpdHk6IHRoaXMubWV0cmljcy5zaWduYWxJbnRlZ3JpdHksXG4gICAgICAgIG5vaXNlUmVtYWluaW5nOiB0aGlzLm1ldHJpY3Mubm9pc2VSZW1haW5pbmcsXG4gICAgICAgIG92ZXJDdXRXYXJuaW5nOiB0aGlzLm1ldHJpY3Mub3ZlckN1dFdhcm5pbmcsXG4gICAgICAgIHR1dG9yaWFsQWN0aXZlOiB0aGlzLnR1dG9yaWFsQWN0aXZlLFxuICAgICAgICBjb25jZXB0TW9kYWxPcGVuOiBmYWxzZSxcbiAgICAgICAgY2VydGlmaWNhdGVPcGVuOiBmYWxzZSxcbiAgICAgICAgZmlsdGVyczogeyAuLi50aGlzLmZpbHRlcnMgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgICAgc2V0RmlsdGVyOiAocGF0Y2g6IFBhcnRpYWw8RmlsdGVyU3RhdGU+KSA9PiB7XG4gICAgICAgIE9iamVjdC5hc3NpZ24odGhpcy5maWx0ZXJzLCBwYXRjaCk7XG4gICAgICAgIHRoaXMuc3luY0ZpbHRlclVpKCk7XG4gICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oMC4wMTYpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdE1pc3Npb246IChpbmRleDogbnVtYmVyKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0TWlzc2lvbihpbmRleCk7XG4gICAgICB9LFxuICAgICAgc2V0Vmlld01vZGU6IChtb2RlOiBWaWV3TW9kZSkgPT4ge1xuICAgICAgICB0aGlzLnNldFZpZXdNb2RlKG1vZGUpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0TGFiOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc3RhcnRMYWIoKTtcbiAgICAgIH0sXG4gICAgICBkaXNtaXNzTW9kYWxzOiAoKSA9PiB7XG4gICAgICAgIHRoaXMubW9kYWxzLmNsb3NlQWxsKCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBGb3VyaWVyTm9pc2VMYWJBcHAoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUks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
