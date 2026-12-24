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

  // src/concepts.ts
  var CONCEPTS = {
    huffman: {
      id: "huffman",
      badge: "LOSSLESS TEXT \u2022 ZIP",
      title: "Huffman Binary Trees",
      subtitle: "Give common letters short bit codes, and rare letters longer ones.",
      summary: 'Normally every letter uses the same number of 0s and 1s (bits). A Huffman tree packs text tighter by combining the two least-common letters first, building a binary tree where frequent letters sit near the top with tiny codes like "0" or "10".',
      realWorld: "Real-world tools like ZIP files, PDFs, and web pages use Huffman coding to shrink text without losing a single character!",
      vocab: [
        { term: "Bit", meaning: "A single binary switch: either 0 or 1." },
        { term: "Lossless", meaning: "Shrinking a file so it unpacks back 100% identical." },
        { term: "Frequency", meaning: "How often a letter appears in the file." }
      ],
      ctaLabel: "Start Building Tree"
    },
    scramble: {
      id: "scramble",
      badge: "SYSTEM ALERT \u2022 BUFFER",
      title: "Panic Scramble & Corrupted Blocks",
      subtitle: "Unassigned letters pile up fast when a live data stream is incoming!",
      summary: "When new files stream into a server, unassigned letters queue up in the memory buffer. Merge the two smallest frequency nodes quickly to clear corrupted blocks before the buffer hits 100% and triggers a system crash.",
      realWorld: "Real network routers and file packers must compress incoming data faster than it arrives, or packets drop and corrupt the transfer.",
      vocab: [
        { term: "Buffer", meaning: "Temporary waiting space for incoming data." },
        { term: "Corrupted Block", meaning: "Unpacked data that got jumbled before encoding." }
      ],
      ctaLabel: "Got It \u2014 Pack Fast!"
    },
    rle: {
      id: "rle",
      badge: "LOSSLESS PIXELS \u2022 PNG",
      title: "Run-Length Encoding (RLE)",
      subtitle: "Group repeated colors into one compact (count \xD7 color) tag.",
      summary: 'Flat blue skies and solid backgrounds repeat the exact same pixel color over and over. Instead of storing "BLUE, BLUE, BLUE, BLUE, BLUE, BLUE", Run-Length Encoding stores "6 \xD7 BLUE"\u2014saving huge amounts of space with zero quality loss!',
      realWorld: "Simple icons, fax machines, BMP, and PNG image compression use run-length patterns to shrink flat color areas cleanly.",
      vocab: [
        { term: "Run", meaning: "A row of identical matching pixels sitting side by side." },
        { term: "Pixel", meaning: "One tiny colored square in a digital picture." }
      ],
      ctaLabel: "Start Swiping Pixels"
    },
    jpeg: {
      id: "jpeg",
      badge: "LOSSY VISUAL \u2022 JPEG",
      title: "Lossy Image Compression (JPEG)",
      subtitle: "Trim tiny details human eyes barely notice to fit tight bandwidth.",
      summary: "Lossless compression can only shrink photos so far. JPEG splits pictures into 8\xD78 pixel blocks and gently smooths out tiny color differences. Push compression too far, though, and blocky artifacts appear!",
      realWorld: "Every smartphone photo and website image uses JPEG-style lossy compression so pictures load in a split second over Wi-Fi or cellular.",
      vocab: [
        { term: "Lossy", meaning: "Permanently removing tiny details to make a file much smaller." },
        { term: "Artifact", meaning: "Visible blur or blocky squares caused by over-compressing." },
        { term: "Bandwidth", meaning: "Maximum file size that can travel across a connection." }
      ],
      ctaLabel: "Dial JPEG Quality"
    },
    mp3: {
      id: "mp3",
      badge: "LOSSY AUDIO \u2022 MP3",
      title: "Psychoacoustic Masking (MP3)",
      subtitle: "Drop frequencies human ears cannot hear to shrink music files.",
      summary: "Human ears hear mid-range voices best, struggle with ultra-high pitches, and miss quiet sounds right next to loud beats (called masking). MP3 removes those hidden sounds to shrink audio by 80%+ while still sounding clear!",
      realWorld: "Music streaming apps, podcasts, and video calls rely on psychoacoustic models (MP3 / AAC) to stream crisp audio without huge downloads.",
      vocab: [
        { term: "Psychoacoustics", meaning: "The science of how human brains perceive sound." },
        { term: "Masking", meaning: "When a loud sound hides a quieter sound nearby in pitch." },
        { term: "Bitrate (kbps)", meaning: "How many thousands of bits describe each second of audio." }
      ],
      ctaLabel: "Open Audio Workbench"
    }
  };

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

  // src/sound.ts
  var SCALE_NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
  var BGM_MELODY = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 5, 7, 5, 4, 2, 3];
  var BGM_BASS = [130.81, 130.81, 164.81, 164.81, 174.61, 174.61, 146.83, 196];
  var StudioSound = class {
    audio;
    bgmTimer = null;
    bgmStep = 0;
    bgmActive = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.5,
        muteStorageKey: "bit_packer_studio_muted"
      });
    }
    unlock() {
      this.audio.unlock();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmActive && this.bgmTimer === null) {
        this.startBgmLoop();
      }
      return muted;
    }
    startBgm() {
      this.bgmActive = true;
      this.audio.unlock();
      if (this.bgmTimer === null) {
        this.startBgmLoop();
      }
    }
    stopBgm() {
      this.bgmActive = false;
      if (this.bgmTimer !== null) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
    startBgmLoop() {
      if (this.bgmTimer !== null) return;
      this.bgmTimer = window.setInterval(() => {
        if (!this.bgmActive || this.audio.isMuted()) return;
        const ctx = this.audio.context;
        const bgmGain = this.audio.bgmGain;
        if (!ctx || !bgmGain || ctx.state !== "running") return;
        const now = ctx.currentTime;
        const noteIdx = BGM_MELODY[this.bgmStep % BGM_MELODY.length];
        const freq = SCALE_NOTES[noteIdx];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(1e-4, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.24);
        osc.connect(gain);
        gain.connect(bgmGain);
        osc.start(now);
        osc.stop(now + 0.26);
        if (this.bgmStep % 2 === 0) {
          const bassFreq = BGM_BASS[Math.floor(this.bgmStep / 2) % BGM_BASS.length];
          const bOsc = ctx.createOscillator();
          const bGain = ctx.createGain();
          bOsc.type = "sine";
          bOsc.frequency.setValueAtTime(bassFreq, now);
          bGain.gain.setValueAtTime(1e-4, now);
          bGain.gain.linearRampToValueAtTime(0.16, now + 0.02);
          bGain.gain.exponentialRampToValueAtTime(1e-4, now + 0.44);
          bOsc.connect(bGain);
          bGain.connect(bgmGain);
          bOsc.start(now);
          bOsc.stop(now + 0.46);
        }
        this.bgmStep = (this.bgmStep + 1) % 64;
      }, 280);
    }
    playTone(freq, duration, type = "triangle", volume = 0.25, delay = 0, endFreq) {
      if (this.audio.isMuted()) return;
      this.audio.unlock();
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain) return;
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== void 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
      }
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + duration);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }
    playClick() {
      this.playTone(580, 0.06, "sine", 0.18, 0, 740);
    }
    playSelect() {
      this.playTone(480, 0.08, "triangle", 0.22, 0, 620);
    }
    playMerge(combo = 1) {
      const base = 360 + Math.min(combo, 6) * 45;
      this.playTone(base, 0.14, "triangle", 0.26, 0);
      this.playTone(base * 1.25, 0.16, "triangle", 0.24, 0.06);
      this.playTone(base * 1.5, 0.2, "sine", 0.22, 0.12);
    }
    playError() {
      this.playTone(210, 0.14, "sawtooth", 0.18, 0, 140);
      this.playTone(160, 0.16, "sawtooth", 0.16, 0.09, 115);
    }
    playWarning() {
      this.playTone(740, 0.08, "square", 0.11, 0);
      this.playTone(580, 0.1, "square", 0.09, 0.09);
    }
    playSwipeTick(runLength) {
      const freq = 340 + Math.min(runLength, 10) * 52;
      this.playTone(freq, 0.055, "sine", 0.16);
    }
    playRlePack(runLength) {
      const base = 420 + Math.min(runLength, 8) * 30;
      this.playTone(base, 0.11, "triangle", 0.24, 0);
      this.playTone(base * 1.5, 0.16, "sine", 0.22, 0.055);
    }
    playProgressFill() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.playTone(n, 0.2, "triangle", 0.24, i * 0.075);
      });
    }
    playCrash() {
      this.playTone(300, 0.25, "sawtooth", 0.25, 0, 80);
      this.playTone(220, 0.35, "square", 0.18, 0.15, 55);
    }
    /**
     * Plays a live musical preview filtered according to the MP3 bitrate/quality slider
     * so students can actually hear high-frequency loss & artifacts at low bitrates.
     */
    playMp3Preview(bitrateKbps) {
      if (this.audio.isMuted()) return;
      this.audio.unlock();
      const ctx = this.audio.context;
      const sfxGain = this.audio.sfxGain;
      if (!ctx || !sfxGain) return;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      const norm = Math.max(0, Math.min(1, (bitrateKbps - 32) / (320 - 32)));
      filter.frequency.value = 900 + Math.pow(norm, 1.5) * 13e3;
      filter.Q.value = bitrateKbps < 96 ? 4.5 : 1;
      filter.connect(sfxGain);
      const chord = [261.63, 329.63, 392, 523.25, 783.99, 1046.5];
      const now = ctx.currentTime;
      chord.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = bitrateKbps < 80 ? "sawtooth" : bitrateKbps < 128 ? "square" : "triangle";
        const detune = bitrateKbps < 80 ? i % 2 === 0 ? 18 : -18 : 0;
        osc.frequency.setValueAtTime(f, now + i * 0.05);
        osc.detune.setValueAtTime(detune, now + i * 0.05);
        g.gain.setValueAtTime(1e-4, now + i * 0.05);
        g.gain.linearRampToValueAtTime(0.11, now + i * 0.05 + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-4, now + i * 0.05 + 0.45);
        osc.connect(g);
        g.connect(filter);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.48);
      });
    }
    dispose() {
      this.stopBgm();
      this.audio.dispose();
    }
  };

  // src/stages/huffman.ts
  var HUFFMAN_FILES = [
    {
      id: "notes",
      filename: "NOTES.TXT",
      subtitle: "Tutorial File \u2022 4 Letters \u2022 Calm Mode",
      timed: false,
      scrambleRate: 0,
      letters: [
        { char: "E", freq: 40, color: "#10B981" },
        { char: "T", freq: 25, color: "#06B6D4" },
        { char: "A", freq: 20, color: "#6366F1" },
        { char: "Z", freq: 15, color: "#F59E0B" }
      ]
    },
    {
      id: "chat",
      filename: "CHAT_LOG.TXT",
      subtitle: "Live Stream \u2022 5 Letters \u2022 Panic Scramble!",
      timed: true,
      scrambleRate: 4.2,
      letters: [
        { char: "E", freq: 34, color: "#10B981" },
        { char: "A", freq: 24, color: "#06B6D4" },
        { char: "R", freq: 18, color: "#6366F1" },
        { char: "S", freq: 14, color: "#F59E0B" },
        { char: "Q", freq: 10, color: "#EC4899" }
      ]
    },
    {
      id: "archive",
      filename: "ARCHIVE.ZIP",
      subtitle: "Final Pack \u2022 6 Letters \u2022 High-Speed Scramble!",
      timed: true,
      scrambleRate: 5,
      letters: [
        { char: "E", freq: 30, color: "#10B981" },
        { char: "T", freq: 22, color: "#06B6D4" },
        { char: "N", freq: 16, color: "#6366F1" },
        { char: "O", freq: 13, color: "#F59E0B" },
        { char: "L", freq: 11, color: "#EC4899" },
        { char: "X", freq: 8, color: "#F43F5E" }
      ]
    }
  ];
  var HuffmanStage = class {
    ctx;
    sound;
    container = null;
    canvas = null;
    c2d = null;
    fileIndex = 0;
    nextNodeId = 1;
    roots = [];
    leaves = [];
    selectedNodeId = null;
    dragNodeId = null;
    dragPointer = { x: 0, y: 0, active: false };
    hoverNodeId = null;
    corruption = 0;
    // 0..100
    corruptedBlocks = [];
    warningCooldown = 0;
    mergeCount = 0;
    fileCompleteTimer = 0;
    crashed = false;
    pausedForConcept = false;
    time = 0;
    particles = [];
    floatTexts = [];
    // DOM refs
    fileLabelEl = null;
    scrambleBarEl = null;
    scrambleFillEl = null;
    scrambleTextEl = null;
    scrambleBlocksEl = null;
    tableBodyEl = null;
    savingsEl = null;
    mergeHintEl = null;
    boundPointerDown = (e) => this.onPointerDown(e);
    boundPointerMove = (e) => this.onPointerMove(e);
    boundPointerUp = (e) => this.onPointerUp(e);
    constructor(ctx, sound) {
      this.ctx = ctx;
      this.sound = sound;
    }
    mount(container) {
      this.container = container;
      this.fileIndex = 0;
      this.crashed = false;
      this.particles = [];
      this.floatTexts = [];
      container.innerHTML = `
      <div class="stage-grid huffman-layout">
        <div class="workbench-panel">
          <div class="panel-header">
            <div>
              <div class="panel-kicker">STAGE 1 \u2022 LOSSLESS TEXT (ZIP)</div>
              <div class="panel-title" id="huff-file-title">NOTES.TXT</div>
            </div>
            <div class="panel-badge" id="huff-hint-pill">Merge 2 smallest nodes</div>
          </div>

          <div class="scramble-strip" id="huff-scramble-strip" style="display:none;">
            <div class="scramble-top">
              <span class="scramble-label">CORRUPTED BLOCK BUFFER</span>
              <span class="scramble-pct" id="huff-scramble-pct">0%</span>
            </div>
            <div class="scramble-track">
              <div class="scramble-fill" id="huff-scramble-fill"></div>
            </div>
            <div class="scramble-blocks" id="huff-scramble-blocks"></div>
          </div>

          <div class="canvas-wrap">
            <canvas id="huff-canvas" class="workbench-canvas"></canvas>
          </div>
        </div>

        <aside class="inspector-panel">
          <div class="inspector-title">LIVE BIT-CODE TABLE</div>
          <div class="inspector-sub">Shorter codes for frequent letters = smaller files!</div>
          <div class="code-table" id="huff-code-table"></div>
          <div class="savings-box" id="huff-savings-box"></div>
        </aside>
      </div>
    `;
      this.canvas = container.querySelector("#huff-canvas");
      this.c2d = this.canvas ? this.canvas.getContext("2d") : null;
      this.fileLabelEl = container.querySelector("#huff-file-title");
      this.scrambleBarEl = container.querySelector("#huff-scramble-strip");
      this.scrambleFillEl = container.querySelector("#huff-scramble-fill");
      this.scrambleTextEl = container.querySelector("#huff-scramble-pct");
      this.scrambleBlocksEl = container.querySelector("#huff-scramble-blocks");
      this.tableBodyEl = container.querySelector("#huff-code-table");
      this.savingsEl = container.querySelector("#huff-savings-box");
      this.mergeHintEl = container.querySelector("#huff-hint-pill");
      if (this.canvas) {
        this.canvas.addEventListener("pointerdown", this.boundPointerDown);
        window.addEventListener("pointermove", this.boundPointerMove);
        window.addEventListener("pointerup", this.boundPointerUp);
      }
      this.resize();
      this.loadFile(0);
      this.pausedForConcept = true;
      this.ctx.showConcept("huffman", () => {
        this.pausedForConcept = false;
        this.updateTutorialText();
      });
    }
    unmount() {
      if (this.canvas) {
        this.canvas.removeEventListener("pointerdown", this.boundPointerDown);
      }
      window.removeEventListener("pointermove", this.boundPointerMove);
      window.removeEventListener("pointerup", this.boundPointerUp);
      this.ctx.setTutorialBanner(null);
      this.container = null;
      this.canvas = null;
      this.c2d = null;
    }
    loadFile(index) {
      this.fileIndex = index;
      const spec = HUFFMAN_FILES[index];
      this.nextNodeId = 1;
      this.roots = [];
      this.leaves = [];
      this.selectedNodeId = null;
      this.dragNodeId = null;
      this.dragPointer.active = false;
      this.corruption = 0;
      this.corruptedBlocks = [];
      this.mergeCount = 0;
      this.fileCompleteTimer = 0;
      this.crashed = false;
      for (const item of spec.letters) {
        const node = {
          id: this.nextNodeId++,
          label: item.char,
          freq: item.freq,
          color: item.color,
          isLeaf: true,
          code: "",
          x: 0,
          y: 0,
          targetX: 0,
          targetY: 0,
          radius: 30,
          shakeTimer: 0,
          popScale: 1.25
        };
        this.roots.push(node);
        this.leaves.push(node);
      }
      if (this.fileLabelEl) {
        this.fileLabelEl.textContent = `${spec.filename} \u2014 ${spec.subtitle}`;
      }
      if (this.scrambleBarEl) {
        this.scrambleBarEl.style.display = spec.timed ? "block" : "none";
      }
      this.computeLayout(true);
      this.updateCodeTable();
      this.updateScrambleUi();
      this.updateTutorialText();
      const basePct = Math.round(index / HUFFMAN_FILES.length * 100);
      this.ctx.setDownloadProgress(basePct, `Stage 1: File ${index + 1}/${HUFFMAN_FILES.length}`);
      if (index === 1) {
        this.pausedForConcept = true;
        this.ctx.showConcept("scramble", () => {
          this.pausedForConcept = false;
        });
      }
    }
    updateTutorialText() {
      const spec = HUFFMAN_FILES[this.fileIndex];
      if (!spec) return;
      if (this.roots.length <= 1) {
        this.ctx.setTutorialBanner(null);
        return;
      }
      if (this.fileIndex === 0) {
        const pair = this.getLowestTwoRoots();
        if (pair) {
          const [a, b] = pair;
          const isCoarse = window.matchMedia("(pointer: coarse)").matches;
          const verb = isCoarse ? "Tap or drag" : "Click or drag";
          this.ctx.setTutorialBanner(
            `Tutorial Step ${this.mergeCount + 1}/3: ${verb} the two lowest-frequency nodes (${a.label} ${a.freq}% + ${b.label} ${b.freq}%) to merge them!`
          );
        }
      } else {
        this.ctx.setTutorialBanner(null);
      }
    }
    getLowestTwoRoots() {
      if (this.roots.length < 2) return null;
      const sorted = [...this.roots].sort((a, b) => a.freq - b.freq || a.id - b.id);
      return [sorted[0], sorted[1]];
    }
    isValidLowestPair(a, b) {
      if (this.roots.length < 2) return false;
      const sorted = [...this.roots].sort((x, y) => x.freq - y.freq);
      const secondMinFreq = sorted[1].freq;
      const sumMin = sorted[0].freq + sorted[1].freq;
      return a.freq <= secondMinFreq && b.freq <= secondMinFreq && a.freq + b.freq === sumMin;
    }
    assignCodes(node, prefix) {
      node.code = prefix;
      if (node.left) this.assignCodes(node.left, prefix + "0");
      if (node.right) this.assignCodes(node.right, prefix + "1");
    }
    getSubtreeLeavesCount(node) {
      if (node.isLeaf) return 1;
      return (node.left ? this.getSubtreeLeavesCount(node.left) : 0) + (node.right ? this.getSubtreeLeavesCount(node.right) : 0);
    }
    getSubtreeHeight(node) {
      if (node.isLeaf) return 1;
      return 1 + Math.max(
        node.left ? this.getSubtreeHeight(node.left) : 0,
        node.right ? this.getSubtreeHeight(node.right) : 0
      );
    }
    computeLayout(snap = false) {
      if (!this.canvas) return;
      const w = this.canvas.clientWidth || 600;
      const h = this.canvas.clientHeight || 360;
      const totalLeaves = this.roots.reduce((acc, r) => acc + this.getSubtreeLeavesCount(r), 0);
      const maxDepth = Math.max(1, ...this.roots.map((r) => this.getSubtreeHeight(r)));
      const padX = Math.max(36, Math.min(64, w * 0.08));
      const usableW = Math.max(180, w - padX * 2);
      const topY = Math.max(46, Math.min(64, h * 0.14));
      const bottomY = h - Math.max(44, Math.min(58, h * 0.14));
      const levelGap = maxDepth > 1 ? Math.min(82, (bottomY - topY) / (maxDepth - 1)) : 0;
      const nodeRadius = Math.max(22, Math.min(31, usableW / (totalLeaves * 2.7)));
      let leafCursor = 0;
      const placeSubtree = (node, depth, rootMaxDepth) => {
        node.radius = nodeRadius;
        const yOffsetFromBottom = (rootMaxDepth - 1 - depth) * levelGap;
        const y = bottomY - yOffsetFromBottom;
        if (node.isLeaf) {
          const x2 = padX + (leafCursor + 0.5) / Math.max(1, totalLeaves) * usableW;
          leafCursor++;
          node.targetX = x2;
          node.targetY = y;
          if (snap) {
            node.x = x2;
            node.y = y;
          }
          return x2;
        }
        const lx = node.left ? placeSubtree(node.left, depth + 1, rootMaxDepth) : padX;
        const rx = node.right ? placeSubtree(node.right, depth + 1, rootMaxDepth) : w - padX;
        const x = (lx + rx) * 0.5;
        node.targetX = x;
        node.targetY = y;
        if (snap) {
          node.x = x;
          node.y = y;
        }
        return x;
      };
      for (const root of this.roots) {
        const hSub = this.getSubtreeHeight(root);
        placeSubtree(root, 0, hSub);
      }
    }
    tryMerge(nodeA, nodeB) {
      if (nodeA.id === nodeB.id) return;
      if (!this.isValidLowestPair(nodeA, nodeB)) {
        nodeA.shakeTimer = 0.4;
        nodeB.shakeTimer = 0.4;
        this.sound.playError();
        const pair = this.getLowestTwoRoots();
        const hint = pair ? `Pick the two smallest percentages first (${pair[0].label} ${pair[0].freq}% & ${pair[1].label} ${pair[1].freq}%)!` : "Pick the two lowest-frequency nodes first!";
        this.ctx.showToast(hint, "warn");
        if (HUFFMAN_FILES[this.fileIndex].timed) {
          this.corruption = Math.min(100, this.corruption + 6);
        }
        this.selectedNodeId = null;
        return;
      }
      const [left, right] = nodeA.freq <= nodeB.freq ? [nodeA, nodeB] : [nodeB, nodeA];
      const parent = {
        id: this.nextNodeId++,
        label: `${left.label}+${right.label}`,
        freq: left.freq + right.freq,
        color: "#38BDF8",
        isLeaf: false,
        left,
        right,
        code: "",
        x: (left.x + right.x) * 0.5,
        y: Math.min(left.y, right.y) - 42,
        targetX: (left.x + right.x) * 0.5,
        targetY: Math.min(left.y, right.y) - 42,
        radius: left.radius,
        shakeTimer: 0,
        popScale: 1.35
      };
      this.roots = this.roots.filter((r) => r.id !== left.id && r.id !== right.id);
      this.roots.push(parent);
      this.selectedNodeId = null;
      this.mergeCount++;
      if (this.corruption > 0) {
        this.corruption = Math.max(0, this.corruption - 26);
        this.corruptedBlocks.splice(0, 2);
      }
      for (const r of this.roots) {
        this.assignCodes(r, "");
      }
      this.computeLayout(false);
      this.updateCodeTable();
      this.updateScrambleUi();
      this.updateTutorialText();
      this.sound.playMerge(this.mergeCount);
      this.spawnBurst(parent.targetX, parent.targetY, "#10B981");
      this.floatTexts.push({
        x: parent.targetX,
        y: parent.targetY - 20,
        text: `Merged ${parent.freq}%!`,
        color: "#34D399",
        life: 1
      });
      this.ctx.addScore(120, parent.freq * 2);
      if (this.roots.length === 1) {
        this.onFileComplete();
      }
    }
    onFileComplete() {
      const spec = HUFFMAN_FILES[this.fileIndex];
      const stats = this.computeCompressionStats();
      this.ctx.addScore(350, Math.round(stats.savedPct * 12));
      this.sound.playProgressFill();
      const pct = Math.round((this.fileIndex + 1) / HUFFMAN_FILES.length * 100);
      this.ctx.setDownloadProgress(pct, `Packed ${spec.filename} (${stats.savedPct}% smaller!)`);
      this.ctx.showToast(
        `${spec.filename} packed! Saved ${stats.savedPct}% bits (${stats.avgBits.toFixed(2)} bits/char).`,
        "success"
      );
      this.fileCompleteTimer = 1.45;
    }
    computeCompressionStats() {
      const n = this.leaves.length;
      const fixedBits = Math.max(2, Math.ceil(Math.log2(n)));
      let totalFreq = 0;
      let weightedBits = 0;
      for (const leaf of this.leaves) {
        totalFreq += leaf.freq;
        const len = leaf.code.length > 0 ? leaf.code.length : fixedBits;
        weightedBits += leaf.freq * len;
      }
      const avgBits = totalFreq > 0 ? weightedBits / totalFreq : fixedBits;
      const savedPct = Math.max(0, Math.round((fixedBits - avgBits) / fixedBits * 100));
      return { fixedBits, avgBits, savedPct };
    }
    updateCodeTable() {
      if (!this.tableBodyEl || !this.savingsEl) return;
      const sorted = [...this.leaves].sort((a, b) => b.freq - a.freq);
      this.tableBodyEl.innerHTML = sorted.map((leaf) => {
        const codeText = leaf.code || "\u2014";
        return `
          <div class="code-row">
            <span class="code-char" style="border-color:${leaf.color};color:${leaf.color}">${leaf.label}</span>
            <div class="code-bar-wrap">
              <div class="code-bar-meta">
                <span>${leaf.freq}%</span>
                <span class="code-bits">${codeText}</span>
              </div>
              <div class="code-bar-track">
                <div class="code-bar-fill" style="width:${Math.min(100, leaf.freq * 2.2)}%;background:${leaf.color}"></div>
              </div>
            </div>
          </div>
        `;
      }).join("");
      const stats = this.computeCompressionStats();
      this.savingsEl.innerHTML = `
      <div class="stat-pair">
        <span>Fixed-Width</span>
        <strong>${stats.fixedBits.toFixed(2)} bits/char</strong>
      </div>
      <div class="stat-pair">
        <span>Huffman Tree</span>
        <strong class="accent-green">${stats.avgBits.toFixed(2)} bits/char</strong>
      </div>
      <div class="stat-pair highlight">
        <span>Space Saved</span>
        <strong class="accent-green">${stats.savedPct}%</strong>
      </div>
    `;
      if (this.mergeHintEl) {
        if (this.roots.length === 1) {
          this.mergeHintEl.textContent = "Tree Complete!";
        } else {
          this.mergeHintEl.textContent = `${this.roots.length} nodes left \u2014 merge 2 smallest`;
        }
      }
    }
    updateScrambleUi() {
      const spec = HUFFMAN_FILES[this.fileIndex];
      if (!spec?.timed || !this.scrambleFillEl || !this.scrambleTextEl || !this.scrambleBlocksEl) return;
      const pct = Math.min(100, Math.round(this.corruption));
      this.scrambleFillEl.style.width = `${pct}%`;
      this.scrambleFillEl.style.background = pct > 75 ? "#F43F5E" : pct > 45 ? "#F59E0B" : "#06B6D4";
      this.scrambleTextEl.textContent = `${pct}%`;
      const targetBlocks = Math.floor(pct / 12);
      while (this.corruptedBlocks.length < targetBlocks) {
        const hex = ["0xBAD", "0xERR", "0xFF?", "0x9A!", "0xCOR"][this.corruptedBlocks.length % 5];
        this.corruptedBlocks.push(hex);
      }
      while (this.corruptedBlocks.length > targetBlocks) {
        this.corruptedBlocks.pop();
      }
      this.scrambleBlocksEl.innerHTML = this.corruptedBlocks.length > 0 ? this.corruptedBlocks.map((b) => `<span class="corrupt-chip">${b}</span>`).join("") : '<span class="corrupt-clean">Buffer clean \u2014 stream nominal</span>';
    }
    spawnBurst(x, y, color) {
      for (let i = 0; i < 16; i++) {
        const angle = Math.PI * 2 * i / 16 + Math.random() * 0.25;
        const speed = 55 + Math.random() * 90;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          life: 0.55,
          maxLife: 0.55,
          size: 3 + Math.random() * 3
        });
      }
    }
    getCanvasPoint(e) {
      if (!this.canvas) return { x: 0, y: 0 };
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }
    hitTestRoot(x, y) {
      for (let i = this.roots.length - 1; i >= 0; i--) {
        const r = this.roots[i];
        const dx = x - r.x;
        const dy = y - r.y;
        const hitR = r.radius + 10;
        if (dx * dx + dy * dy <= hitR * hitR) return r;
      }
      return null;
    }
    onPointerDown(e) {
      if (this.crashed || this.fileCompleteTimer > 0 || this.pausedForConcept) return;
      const pt = this.getCanvasPoint(e);
      const hit = this.hitTestRoot(pt.x, pt.y);
      if (!hit) {
        this.selectedNodeId = null;
        return;
      }
      this.sound.playSelect();
      if (this.selectedNodeId !== null && this.selectedNodeId !== hit.id) {
        const prev = this.roots.find((r) => r.id === this.selectedNodeId);
        if (prev) {
          this.tryMerge(prev, hit);
          return;
        }
      }
      this.selectedNodeId = hit.id;
      this.dragNodeId = hit.id;
      this.dragPointer = { x: pt.x, y: pt.y, active: true };
    }
    onPointerMove(e) {
      if (!this.canvas) return;
      const pt = this.getCanvasPoint(e);
      const hit = this.hitTestRoot(pt.x, pt.y);
      this.hoverNodeId = hit ? hit.id : null;
      this.canvas.style.cursor = hit ? "pointer" : "default";
      if (this.dragPointer.active) {
        this.dragPointer.x = pt.x;
        this.dragPointer.y = pt.y;
      }
    }
    onPointerUp(e) {
      if (!this.dragPointer.active || this.dragNodeId === null) return;
      const pt = this.getCanvasPoint(e);
      const source = this.roots.find((r) => r.id === this.dragNodeId);
      const target = this.hitTestRoot(pt.x, pt.y);
      this.dragPointer.active = false;
      this.dragNodeId = null;
      if (source && target && source.id !== target.id) {
        this.tryMerge(source, target);
      }
    }
    resize() {
      if (!this.canvas) return;
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(220, parent.clientWidth);
      const h = Math.max(120, parent.clientHeight);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      if (this.c2d) {
        this.c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      this.computeLayout(false);
    }
    update(dt) {
      this.time += dt;
      if (this.fileCompleteTimer > 0) {
        this.fileCompleteTimer -= dt;
        if (this.fileCompleteTimer <= 0) {
          if (this.fileIndex + 1 < HUFFMAN_FILES.length) {
            this.loadFile(this.fileIndex + 1);
          } else {
            this.ctx.onStageComplete(1);
          }
        }
      }
      const spec = HUFFMAN_FILES[this.fileIndex];
      if (spec?.timed && !this.crashed && !this.pausedForConcept && this.fileCompleteTimer <= 0 && this.roots.length > 1) {
        this.corruption += spec.scrambleRate * dt;
        this.warningCooldown = Math.max(0, this.warningCooldown - dt);
        if (this.corruption > 72 && this.warningCooldown <= 0) {
          this.sound.playWarning();
          this.warningCooldown = 1.6;
        }
        if (this.corruption >= 100) {
          this.corruption = 100;
          this.crashed = true;
          this.sound.playCrash();
          this.updateScrambleUi();
          this.ctx.onSystemCrash(
            `Too many unassigned letters piled up in ${spec.filename}'s buffer! Merge the two lowest-frequency nodes quickly to keep corrupted blocks cleared.`,
            () => this.loadFile(this.fileIndex)
          );
        } else {
          this.updateScrambleUi();
        }
      }
      const lerpNode = (n) => {
        n.x += (n.targetX - n.x) * Math.min(1, dt * 10);
        n.y += (n.targetY - n.y) * Math.min(1, dt * 10);
        if (n.shakeTimer > 0) n.shakeTimer = Math.max(0, n.shakeTimer - dt);
        if (n.popScale > 1) n.popScale = Math.max(1, n.popScale - dt * 2.2);
        if (n.left) lerpNode(n.left);
        if (n.right) lerpNode(n.right);
      };
      for (const r of this.roots) lerpNode(r);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const f = this.floatTexts[i];
        f.y -= 32 * dt;
        f.life -= dt;
        if (f.life <= 0) this.floatTexts.splice(i, 1);
      }
      this.render();
    }
    render() {
      const g = this.c2d;
      const canvas = this.canvas;
      if (!g || !canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      g.fillStyle = "#0F172A";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(148, 163, 184, 0.08)";
      g.lineWidth = 1;
      const gridStep = 28;
      for (let x = 0; x < w; x += gridStep) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      for (let y = 0; y < h; y += gridStep) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      const tutorialPair = this.fileIndex === 0 ? this.getLowestTwoRoots() : null;
      const tutorialIds = new Set(tutorialPair ? [tutorialPair[0].id, tutorialPair[1].id] : []);
      const drawEdges = (node) => {
        if (node.left) {
          this.drawEdge(g, node, node.left, "0", "#06B6D4");
          drawEdges(node.left);
        }
        if (node.right) {
          this.drawEdge(g, node, node.right, "1", "#10B981");
          drawEdges(node.right);
        }
      };
      for (const r of this.roots) drawEdges(r);
      if (this.dragPointer.active && this.dragNodeId !== null) {
        const src = this.roots.find((r) => r.id === this.dragNodeId);
        if (src) {
          g.save();
          g.strokeStyle = "#38BDF8";
          g.lineWidth = 3;
          g.setLineDash([6, 6]);
          g.beginPath();
          g.moveTo(src.x, src.y);
          g.lineTo(this.dragPointer.x, this.dragPointer.y);
          g.stroke();
          g.restore();
        }
      }
      const rootSet = new Set(this.roots.map((r) => r.id));
      const drawNodes = (node) => {
        if (node.left) drawNodes(node.left);
        if (node.right) drawNodes(node.right);
        const isRoot = rootSet.has(node.id);
        const isSelected = this.selectedNodeId === node.id;
        const isHover = this.hoverNodeId === node.id && isRoot;
        const isTutorialTarget = tutorialIds.has(node.id) && isRoot && this.roots.length > 1;
        const shakeX = node.shakeTimer > 0 ? Math.sin(node.shakeTimer * 45) * 6 : 0;
        const nx = node.x + shakeX;
        const ny = node.y;
        const r = node.radius * node.popScale;
        if (isTutorialTarget || isSelected) {
          const pulse = 1 + Math.sin(this.time * 5.5) * 0.1;
          g.beginPath();
          g.arc(nx, ny, (r + 7) * pulse, 0, Math.PI * 2);
          g.strokeStyle = isSelected ? "#38BDF8" : "#10B981";
          g.lineWidth = 3;
          g.stroke();
        }
        g.beginPath();
        g.arc(nx, ny, r, 0, Math.PI * 2);
        g.fillStyle = node.isLeaf ? "#1E293B" : "#0E2439";
        g.fill();
        g.lineWidth = isSelected || isHover ? 3.5 : 2.5;
        g.strokeStyle = isSelected ? "#38BDF8" : node.color;
        g.stroke();
        g.fillStyle = "#F8FAFC";
        g.textAlign = "center";
        g.textBaseline = "middle";
        if (node.isLeaf) {
          g.font = `700 ${Math.round(r * 0.62)}px "Chakra Petch", sans-serif`;
          g.fillText(node.label, nx, ny - r * 0.22);
          g.font = `700 ${Math.round(r * 0.42)}px "Space Mono", monospace`;
          g.fillStyle = node.color;
          g.fillText(`${node.freq}%`, nx, ny + r * 0.34);
        } else {
          g.font = `700 ${Math.round(r * 0.54)}px "Space Mono", monospace`;
          g.fillStyle = "#38BDF8";
          g.fillText(`${node.freq}%`, nx, ny);
        }
      };
      for (const r of this.roots) drawNodes(r);
      for (const p of this.particles) {
        g.globalAlpha = Math.max(0, p.life / p.maxLife);
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      for (const f of this.floatTexts) {
        g.globalAlpha = Math.max(0, f.life);
        g.font = '700 15px "Chakra Petch", sans-serif';
        g.fillStyle = f.color;
        g.textAlign = "center";
        g.fillText(f.text, f.x, f.y);
      }
      g.globalAlpha = 1;
    }
    drawEdge(g, parent, child, bit, color) {
      g.beginPath();
      g.moveTo(parent.x, parent.y);
      g.lineTo(child.x, child.y);
      g.strokeStyle = "rgba(148, 163, 184, 0.45)";
      g.lineWidth = 2.5;
      g.stroke();
      const mx = (parent.x + child.x) * 0.5;
      const my = (parent.y + child.y) * 0.5;
      g.beginPath();
      g.arc(mx, my, 11, 0, Math.PI * 2);
      g.fillStyle = "#0F172A";
      g.fill();
      g.strokeStyle = color;
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = color;
      g.font = '700 12px "Space Mono", monospace';
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(bit, mx, my + 0.5);
    }
    getStatusSummary() {
      return {
        file: HUFFMAN_FILES[this.fileIndex]?.filename,
        fileIndex: this.fileIndex,
        activeRoots: this.roots.length,
        corruption: Math.round(this.corruption),
        crashed: this.crashed
      };
    }
  };

  // src/stages/lossy.ts
  var LossyStage = class {
    ctx;
    sound;
    container = null;
    canvas = null;
    c2d = null;
    mode = "jpeg";
    jpegQuality = 88;
    // 10..100
    mp3Bitrate = 256;
    // 32..320 kbps
    scanProgress = -1;
    // 0..1 while testing
    scanPassed = false;
    time = 0;
    // Offscreen crisp source scene for JPEG quantization
    sourceCanvas;
    sourceCtx;
    // DOM refs
    titleEl = null;
    badgeEl = null;
    sliderEl = null;
    sliderLabelEl = null;
    sliderValEl = null;
    sizeValEl = null;
    sizeStatusEl = null;
    artifactValEl = null;
    artifactStatusEl = null;
    previewAudioBtn = null;
    testPackBtn = null;
    feedbackEl = null;
    constructor(ctx, sound) {
      this.ctx = ctx;
      this.sound = sound;
      this.sourceCanvas = document.createElement("canvas");
      this.sourceCanvas.width = 256;
      this.sourceCanvas.height = 160;
      this.sourceCtx = this.sourceCanvas.getContext("2d");
      this.paintCoastalSource();
    }
    paintCoastalSource() {
      const g = this.sourceCtx;
      if (!g) return;
      const w = this.sourceCanvas.width;
      const h = this.sourceCanvas.height;
      const sky = g.createLinearGradient(0, 0, 0, h * 0.65);
      sky.addColorStop(0, "#1E3A8A");
      sky.addColorStop(0.5, "#6366F1");
      sky.addColorStop(0.85, "#FB7185");
      sky.addColorStop(1, "#FBBF24");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h * 0.65);
      g.beginPath();
      g.arc(w * 0.34, h * 0.44, 24, 0, Math.PI * 2);
      g.fillStyle = "#FEF08A";
      g.fill();
      g.fillStyle = "rgba(255, 255, 255, 0.85)";
      const drawCloud = (cx, cy, s) => {
        g.beginPath();
        g.arc(cx, cy, 10 * s, 0, Math.PI * 2);
        g.arc(cx + 12 * s, cy - 3 * s, 12 * s, 0, Math.PI * 2);
        g.arc(cx + 24 * s, cy, 9 * s, 0, Math.PI * 2);
        g.fill();
      };
      drawCloud(36, 32, 1);
      drawCloud(165, 28, 1.15);
      const sea = g.createLinearGradient(0, h * 0.62, 0, h);
      sea.addColorStop(0, "#0284C7");
      sea.addColorStop(1, "#0F172A");
      g.fillStyle = sea;
      g.fillRect(0, h * 0.62, w, h * 0.38);
      g.fillStyle = "rgba(254, 240, 138, 0.65)";
      for (let i = 0; i < 6; i++) {
        g.fillRect(w * 0.34 - (18 - i * 2), h * 0.66 + i * 7, 36 - i * 4, 3);
      }
      g.fillStyle = "#065F46";
      g.beginPath();
      g.moveTo(w * 0.62, h);
      g.lineTo(w * 0.72, h * 0.56);
      g.lineTo(w, h * 0.62);
      g.lineTo(w, h);
      g.closePath();
      g.fill();
      const lx = w * 0.77;
      const ly = h * 0.24;
      g.fillStyle = "#F8FAFC";
      g.fillRect(lx, ly, 16, 54);
      g.fillStyle = "#E11D48";
      g.fillRect(lx, ly + 10, 16, 10);
      g.fillRect(lx, ly + 30, 16, 10);
      g.fillStyle = "#0F172A";
      g.fillRect(lx - 2, ly - 5, 20, 6);
      g.fillStyle = "#FDE047";
      g.fillRect(lx + 3, ly - 13, 10, 8);
      g.beginPath();
      g.moveTo(lx - 2, ly - 13);
      g.lineTo(lx + 8, ly - 22);
      g.lineTo(lx + 18, ly - 13);
      g.closePath();
      g.fillStyle = "#E11D48";
      g.fill();
    }
    mount(container) {
      this.container = container;
      this.mode = "jpeg";
      this.jpegQuality = 88;
      this.mp3Bitrate = 256;
      this.scanProgress = -1;
      container.innerHTML = `
      <div class="stage-grid lossy-layout">
        <div class="workbench-panel">
          <div class="panel-header">
            <div>
              <div class="panel-kicker" id="lossy-kicker">STAGE 3A \u2022 LOSSY IMAGE (JPEG)</div>
              <div class="panel-title" id="lossy-title">COASTAL_SUNSET.JPG</div>
            </div>
            <div class="panel-badge" id="lossy-badge">Hit Bandwidth + Keep Crisp</div>
          </div>

          <div class="canvas-wrap">
            <canvas id="lossy-canvas" class="workbench-canvas"></canvas>
          </div>
        </div>

        <aside class="inspector-panel">
          <div class="inspector-title">QUALITY &amp; BANDWIDTH DIAL</div>
          <div class="slider-group">
            <div class="slider-top">
              <span id="lossy-slider-label">JPEG Quality</span>
              <strong id="lossy-slider-val" class="accent-cyan">88%</strong>
            </div>
            <input type="range" id="lossy-slider" class="studio-slider" min="10" max="100" step="2" value="88" />
          </div>

          <div class="meter-card">
            <div class="meter-row">
              <span>File Size</span>
              <strong id="lossy-size-val">182 KB</strong>
            </div>
            <div class="meter-status" id="lossy-size-status">Target: \u2264 120 KB</div>
          </div>

          <div class="meter-card">
            <div class="meter-row">
              <span id="lossy-art-label">Visual Artifacts</span>
              <strong id="lossy-art-val">6%</strong>
            </div>
            <div class="meter-status" id="lossy-art-status">Keep \u2264 32% (Invisible)</div>
          </div>

          <div class="lossy-feedback" id="lossy-feedback">
            Lower quality to shrink file size without creating blocky squares!
          </div>

          <div class="lossy-actions">
            <button type="button" class="btn-secondary" id="lossy-preview-audio" style="display:none;">
              Play Audio Preview
            </button>
            <button type="button" class="btn-primary" id="lossy-test-pack">
              Test &amp; Pack
            </button>
          </div>
        </aside>
      </div>
    `;
      this.canvas = container.querySelector("#lossy-canvas");
      this.c2d = this.canvas ? this.canvas.getContext("2d") : null;
      this.titleEl = container.querySelector("#lossy-title");
      this.badgeEl = container.querySelector("#lossy-badge");
      this.sliderEl = container.querySelector("#lossy-slider");
      this.sliderLabelEl = container.querySelector("#lossy-slider-label");
      this.sliderValEl = container.querySelector("#lossy-slider-val");
      this.sizeValEl = container.querySelector("#lossy-size-val");
      this.sizeStatusEl = container.querySelector("#lossy-size-status");
      this.artifactValEl = container.querySelector("#lossy-art-val");
      this.artifactStatusEl = container.querySelector("#lossy-art-status");
      this.previewAudioBtn = container.querySelector("#lossy-preview-audio");
      this.testPackBtn = container.querySelector("#lossy-test-pack");
      this.feedbackEl = container.querySelector("#lossy-feedback");
      this.sliderEl?.addEventListener("input", () => {
        const val = Number(this.sliderEl?.value || 50);
        if (this.mode === "jpeg") {
          this.jpegQuality = val;
        } else {
          this.mp3Bitrate = val;
        }
        this.updateMetricsUi();
      });
      this.previewAudioBtn?.addEventListener("click", () => {
        this.sound.playMp3Preview(this.mp3Bitrate);
      });
      this.testPackBtn?.addEventListener("click", () => this.onTestAndPack());
      this.resize();
      this.setupMode("jpeg");
    }
    unmount() {
      this.ctx.setTutorialBanner(null);
      this.container = null;
      this.canvas = null;
      this.c2d = null;
    }
    setupMode(mode) {
      this.mode = mode;
      this.scanProgress = -1;
      const kicker = this.container?.querySelector("#lossy-kicker");
      const artLabel = this.container?.querySelector("#lossy-art-label");
      if (mode === "jpeg") {
        if (kicker) kicker.textContent = "STAGE 3A \u2022 LOSSY IMAGE (JPEG)";
        if (this.titleEl) this.titleEl.textContent = "COASTAL_SUNSET.JPG \u2014 Hit \u2264 120 KB";
        if (this.sliderLabelEl) this.sliderLabelEl.textContent = "JPEG Quality";
        if (artLabel) artLabel.textContent = "Visual Blockiness";
        if (this.sliderEl) {
          this.sliderEl.min = "10";
          this.sliderEl.max = "100";
          this.sliderEl.step = "2";
          this.sliderEl.value = String(this.jpegQuality);
        }
        if (this.previewAudioBtn) this.previewAudioBtn.style.display = "none";
        this.ctx.setDownloadProgress(0, "Stage 3A: Dial JPEG Quality");
        this.ctx.showConcept("jpeg");
      } else {
        if (kicker) kicker.textContent = "STAGE 3B \u2022 PSYCHOACOUSTIC AUDIO (MP3)";
        if (this.titleEl) this.titleEl.textContent = "STUDIO_BEAT.MP3 \u2014 Hit \u2264 160 KB";
        if (this.sliderLabelEl) this.sliderLabelEl.textContent = "MP3 Bitrate";
        if (artLabel) artLabel.textContent = "Audible Distortion";
        if (this.sliderEl) {
          this.sliderEl.min = "32";
          this.sliderEl.max = "320";
          this.sliderEl.step = "16";
          this.sliderEl.value = String(this.mp3Bitrate);
        }
        if (this.previewAudioBtn) this.previewAudioBtn.style.display = "inline-flex";
        this.ctx.setDownloadProgress(50, "Stage 3B: Dial MP3 Bitrate");
        this.ctx.showConcept("mp3");
      }
      this.updateMetricsUi();
    }
    computeMetrics() {
      if (this.mode === "jpeg") {
        const q = this.jpegQuality;
        const sizeKb = Math.round(18 + Math.pow(q / 100, 1.45) * 205);
        const artifactPct = Math.round(Math.max(2, Math.min(95, Math.pow((100 - q) / 90, 1.45) * 88)));
        const targetKb = 120;
        const maxArtifactPct = 32;
        return {
          sizeKb,
          targetKb,
          artifactPct,
          maxArtifactPct,
          sizeOk: sizeKb <= targetKb,
          artOk: artifactPct <= maxArtifactPct
        };
      } else {
        const br = this.mp3Bitrate;
        const sizeKb = br;
        const artifactPct = Math.round(Math.max(2, Math.min(92, Math.pow((320 - br) / 288, 1.85) * 86)));
        const targetKb = 160;
        const maxArtifactPct = 30;
        return {
          sizeKb,
          targetKb,
          artifactPct,
          maxArtifactPct,
          sizeOk: sizeKb <= targetKb,
          artOk: artifactPct <= maxArtifactPct
        };
      }
    }
    updateMetricsUi() {
      const m = this.computeMetrics();
      if (this.sliderValEl) {
        this.sliderValEl.textContent = this.mode === "jpeg" ? `${this.jpegQuality}%` : `${this.mp3Bitrate} kbps`;
      }
      if (this.sizeValEl) {
        this.sizeValEl.textContent = `${m.sizeKb} KB`;
        this.sizeValEl.className = m.sizeOk ? "accent-green" : "accent-red";
      }
      if (this.sizeStatusEl) {
        this.sizeStatusEl.textContent = m.sizeOk ? `PASS \u2014 Fits \u2264 ${m.targetKb} KB bandwidth` : `TOO LARGE \u2014 Must be \u2264 ${m.targetKb} KB`;
        this.sizeStatusEl.className = `meter-status ${m.sizeOk ? "ok" : "bad"}`;
      }
      if (this.artifactValEl) {
        this.artifactValEl.textContent = `${m.artifactPct}%`;
        this.artifactValEl.className = m.artOk ? "accent-green" : "accent-red";
      }
      if (this.artifactStatusEl) {
        this.artifactStatusEl.textContent = m.artOk ? `PASS \u2014 Artifacts invisible (\u2264 ${m.maxArtifactPct}%)` : `TOO MUCH LOSS \u2014 Keep \u2264 ${m.maxArtifactPct}%`;
        this.artifactStatusEl.className = `meter-status ${m.artOk ? "ok" : "bad"}`;
      }
      if (this.feedbackEl) {
        if (m.sizeOk && m.artOk) {
          this.feedbackEl.textContent = 'Sweet spot found! Click "Test & Pack" to verify and save.';
        } else if (!m.sizeOk) {
          this.feedbackEl.textContent = this.mode === "jpeg" ? "File is still too big for bandwidth. Dial quality lower!" : "Audio stream exceeds bandwidth. Lower bitrate to trim masked frequencies!";
        } else {
          this.feedbackEl.textContent = this.mode === "jpeg" ? "Too blocky! Raise quality slightly so details stay smooth." : "Audio sounds muddy! Raise bitrate slightly to protect vocals & treble.";
        }
      }
      if (this.badgeEl) {
        this.badgeEl.textContent = m.sizeOk && m.artOk ? "Targets Green!" : "Adjust Slider";
      }
    }
    onTestAndPack() {
      if (this.scanProgress >= 0) return;
      const m = this.computeMetrics();
      this.scanPassed = m.sizeOk && m.artOk;
      this.scanProgress = 0;
      if (this.mode === "mp3") {
        this.sound.playMp3Preview(this.mp3Bitrate);
      } else {
        this.sound.playClick();
      }
    }
    resize() {
      if (!this.canvas) return;
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(220, parent.clientWidth);
      const h = Math.max(120, parent.clientHeight);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      if (this.c2d) {
        this.c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    update(dt) {
      this.time += dt;
      if (this.scanProgress >= 0) {
        this.scanProgress += dt * 1.65;
        if (this.scanProgress >= 1) {
          this.scanProgress = -1;
          if (this.scanPassed) {
            this.sound.playProgressFill();
            this.ctx.addScore(450, 320);
            if (this.mode === "jpeg") {
              this.ctx.showToast("COASTAL_SUNSET.JPG packed cleanly! Opening MP3 workbench...", "success");
              this.setupMode("mp3");
            } else {
              this.ctx.setDownloadProgress(100, "All Studio Files Packed!");
              this.ctx.showToast("STUDIO_BEAT.MP3 packed with psychoacoustic masking!", "success");
              this.ctx.onStageComplete(3);
            }
          } else {
            this.sound.playError();
            this.ctx.showToast("Both File Size and Artifact meters must be green!", "warn");
          }
        }
      }
      this.render();
    }
    render() {
      const g = this.c2d;
      const canvas = this.canvas;
      if (!g || !canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      g.fillStyle = "#0F172A";
      g.fillRect(0, 0, w, h);
      if (this.mode === "jpeg") {
        this.renderJpegPreview(g, w, h);
      } else {
        this.renderMp3Preview(g, w, h);
      }
      if (this.scanProgress >= 0) {
        const sx = this.scanProgress * w;
        g.fillStyle = this.scanPassed ? "rgba(16, 185, 129, 0.2)" : "rgba(244, 63, 94, 0.2)";
        g.fillRect(0, 0, sx, h);
        g.fillStyle = this.scanPassed ? "#10B981" : "#F43F5E";
        g.fillRect(sx - 2, 0, 4, h);
      }
    }
    renderJpegPreview(g, w, h) {
      const pad = 16;
      const aspect = this.sourceCanvas.width / this.sourceCanvas.height;
      let drawW = w - pad * 2;
      let drawH = drawW / aspect;
      if (drawH > h - pad * 2 - 22) {
        drawH = h - pad * 2 - 22;
        drawW = drawH * aspect;
      }
      const dx = Math.floor((w - drawW) * 0.5);
      const dy = Math.floor((h - drawH) * 0.5) - 6;
      const blockFactor = Math.max(1, Math.round(1 + Math.pow((100 - this.jpegQuality) / 90, 1.65) * 14));
      const tinyW = Math.max(16, Math.floor(this.sourceCanvas.width / blockFactor));
      const tinyH = Math.max(10, Math.floor(this.sourceCanvas.height / blockFactor));
      const temp = document.createElement("canvas");
      temp.width = tinyW;
      temp.height = tinyH;
      const tCtx = temp.getContext("2d");
      if (tCtx) {
        tCtx.drawImage(this.sourceCanvas, 0, 0, tinyW, tinyH);
        if (this.jpegQuality < 52) {
          const img = tCtx.getImageData(0, 0, tinyW, tinyH);
          const levels = Math.max(3, Math.round(3 + this.jpegQuality / 52 * 12));
          const step = 255 / levels;
          for (let i = 0; i < img.data.length; i += 4) {
            img.data[i] = Math.round(img.data[i] / step) * step;
            img.data[i + 1] = Math.round(img.data[i + 1] / step) * step;
            img.data[i + 2] = Math.round(img.data[i + 2] / step) * step;
          }
          tCtx.putImageData(img, 0, 0);
        }
        g.save();
        g.imageSmoothingEnabled = this.jpegQuality >= 70;
        g.drawImage(temp, dx, dy, drawW, drawH);
        if (this.jpegQuality < 54) {
          const alpha = Math.min(0.45, (54 - this.jpegQuality) / 44 * 0.45);
          g.strokeStyle = `rgba(244, 63, 94, ${alpha})`;
          g.lineWidth = 1;
          const stepX = drawW / 16;
          const stepY = drawH / 10;
          for (let x = dx; x <= dx + drawW; x += stepX) {
            g.beginPath();
            g.moveTo(x, dy);
            g.lineTo(x, dy + drawH);
            g.stroke();
          }
          for (let y = dy; y <= dy + drawH; y += stepY) {
            g.beginPath();
            g.moveTo(dx, y);
            g.lineTo(dx + drawW, y);
            g.stroke();
          }
        }
        g.strokeStyle = "#334155";
        g.lineWidth = 2;
        g.strokeRect(dx, dy, drawW, drawH);
        g.restore();
      }
      g.fillStyle = "#94A3B8";
      g.font = '700 12px "Space Mono", monospace';
      g.textAlign = "center";
      g.fillText(`LIVE JPEG PREVIEW \u2022 QUALITY ${this.jpegQuality}%`, w * 0.5, dy + drawH + 18);
    }
    renderMp3Preview(g, w, h) {
      const padX = 24;
      const padTop = 32;
      const padBottom = 42;
      const chartW = w - padX * 2;
      const chartH = h - padTop - padBottom;
      g.fillStyle = "#1E293B";
      g.fillRect(padX, padTop, chartW, chartH);
      g.strokeStyle = "#334155";
      g.lineWidth = 1.5;
      g.strokeRect(padX, padTop, chartW, chartH);
      const norm = (this.mp3Bitrate - 32) / (320 - 32);
      const cutoffRatio = 0.25 + norm * 0.72;
      const cutoffX = padX + chartW * cutoffRatio;
      g.fillStyle = "rgba(244, 63, 94, 0.14)";
      g.fillRect(cutoffX, padTop, padX + chartW - cutoffX, chartH);
      const bars = 28;
      const barGap = 4;
      const barW = Math.max(4, (chartW - barGap * (bars + 1)) / bars);
      for (let i = 0; i < bars; i++) {
        const ratio = (i + 0.5) / bars;
        const bx = padX + barGap + i * (barW + barGap);
        const baseEnv = ratio < 0.25 ? 0.75 : ratio < 0.62 ? 0.65 : ratio < 0.8 ? 0.36 : 0.18;
        const wave = 0.55 + 0.45 * Math.sin(this.time * 4.5 + i * 0.7);
        const barH = Math.max(8, chartH * baseEnv * wave * 0.85);
        const isTrimmed = ratio > cutoffRatio;
        const isInaudibleRegion = ratio > 0.72;
        if (isTrimmed) {
          g.fillStyle = isInaudibleRegion ? "rgba(148, 163, 184, 0.28)" : "rgba(244, 63, 94, 0.55)";
        } else {
          g.fillStyle = ratio < 0.25 ? "#06B6D4" : ratio < 0.62 ? "#10B981" : "#F59E0B";
        }
        g.fillRect(bx, padTop + chartH - barH, barW, barH);
      }
      g.save();
      g.beginPath();
      g.setLineDash([6, 4]);
      g.strokeStyle = "#FACC15";
      g.lineWidth = 2;
      g.moveTo(cutoffX, padTop);
      g.lineTo(cutoffX, padTop + chartH);
      g.stroke();
      g.restore();
      g.fillStyle = "#FACC15";
      g.font = '700 11px "Space Mono", monospace';
      g.textAlign = cutoffX > padX + chartW * 0.72 ? "right" : "left";
      const lx = cutoffX > padX + chartW * 0.72 ? cutoffX - 6 : cutoffX + 6;
      g.fillText(`CUTOFF (${this.mp3Bitrate} kbps)`, lx, padTop + 16);
      g.fillStyle = "#94A3B8";
      g.font = '700 11px "Space Mono", monospace';
      g.textAlign = "left";
      g.fillText("BASS", padX, padTop + chartH + 18);
      g.textAlign = "center";
      g.fillText("VOCALS & MELODY", padX + chartW * 0.44, padTop + chartH + 18);
      g.textAlign = "right";
      g.fillText("MASKED ULTRA-HIGH", padX + chartW, padTop + chartH + 18);
    }
    getStatusSummary() {
      const m = this.computeMetrics();
      return {
        mode: this.mode,
        quality: this.mode === "jpeg" ? this.jpegQuality : this.mp3Bitrate,
        sizeKb: m.sizeKb,
        artifactPct: m.artifactPct,
        readyToPack: m.sizeOk && m.artOk
      };
    }
  };

  // src/stages/rle.ts
  var PALETTE = {
    S: { key: "S", name: "SKY", hex: "#38BDF8", textHex: "#0F172A" },
    C: { key: "C", name: "CLOUD", hex: "#F8FAFC", textHex: "#0F172A" },
    U: { key: "U", name: "SUN", hex: "#FACC15", textHex: "#0F172A" },
    G: { key: "G", name: "GRASS", hex: "#10B981", textHex: "#0F172A" },
    D: { key: "D", name: "SPACE", hex: "#1E1B4B", textHex: "#E0E7FF" },
    W: { key: "W", name: "HULL", hex: "#E2E8F0", textHex: "#0F172A" },
    R: { key: "R", name: "FIN", hex: "#F43F5E", textHex: "#FFFFFF" },
    F: { key: "F", name: "FLAME", hex: "#FB923C", textHex: "#0F172A" }
  };
  var RLE_IMAGES = [
    {
      id: "skyline",
      filename: "SKYLINE.PNG",
      subtitle: "Swipe across matching horizontal colors to pack runs!",
      rows: [
        "SSSSSSUU",
        "SCCCContainer".slice(0, 8).replace("Cont", "SSUU"),
        "SSSSSSSS",
        "SSSSCCCS",
        "GGGGGGGG",
        "GGGGGGGG"
      ]
    },
    {
      id: "rocket",
      filename: "ROCKET_ICON.PNG",
      subtitle: "Pack the deep-space backdrop & rocket hull runs!",
      rows: [
        "DDDDDDDD",
        "DDDRRDDD",
        "DDWWWWDD",
        "DRWWWWRD",
        "DDDFFDDD",
        "DDDDDDDD"
      ]
    }
  ];
  RLE_IMAGES[0].rows[1] = "SCCCSSUU";
  var RleStage = class {
    ctx;
    sound;
    container = null;
    canvas = null;
    c2d = null;
    imageIndex = 0;
    grid = [];
    packedRuns = [];
    cellPacked = [];
    dragging = false;
    dragRow = -1;
    dragStartCol = -1;
    dragEndCol = -1;
    dragColorKey = "";
    gridRect = { x: 0, y: 0, cellW: 48, cellH: 48, cols: 8, rows: 6 };
    imageCompleteTimer = 0;
    time = 0;
    // DOM refs
    titleEl = null;
    badgeEl = null;
    tokenListEl = null;
    savingsEl = null;
    boundPointerDown = (e) => this.onPointerDown(e);
    boundPointerMove = (e) => this.onPointerMove(e);
    boundPointerUp = () => this.onPointerUp();
    constructor(ctx, sound) {
      this.ctx = ctx;
      this.sound = sound;
    }
    mount(container) {
      this.container = container;
      this.imageIndex = 0;
      container.innerHTML = `
      <div class="stage-grid rle-layout">
        <div class="workbench-panel">
          <div class="panel-header">
            <div>
              <div class="panel-kicker">STAGE 2 \u2022 RUN-LENGTH ENCODING (PNG)</div>
              <div class="panel-title" id="rle-title">SKYLINE.PNG</div>
            </div>
            <div class="panel-badge" id="rle-badge">Swipe matching rows</div>
          </div>

          <div class="canvas-wrap">
            <canvas id="rle-canvas" class="workbench-canvas"></canvas>
          </div>
        </div>

        <aside class="inspector-panel">
          <div class="inspector-title">RLE PACKED STREAM</div>
          <div class="inspector-sub">Each packed run stores (count \xD7 color) instead of every pixel.</div>
          <div class="rle-token-list" id="rle-token-list"></div>
          <div class="savings-box" id="rle-savings-box"></div>
        </aside>
      </div>
    `;
      this.canvas = container.querySelector("#rle-canvas");
      this.c2d = this.canvas ? this.canvas.getContext("2d") : null;
      this.titleEl = container.querySelector("#rle-title");
      this.badgeEl = container.querySelector("#rle-badge");
      this.tokenListEl = container.querySelector("#rle-token-list");
      this.savingsEl = container.querySelector("#rle-savings-box");
      if (this.canvas) {
        this.canvas.addEventListener("pointerdown", this.boundPointerDown);
        window.addEventListener("pointermove", this.boundPointerMove);
        window.addEventListener("pointerup", this.boundPointerUp);
      }
      this.resize();
      this.loadImage(0);
      this.ctx.showConcept("rle", () => {
        const isCoarse = window.matchMedia("(pointer: coarse)").matches;
        this.ctx.setTutorialBanner(
          isCoarse ? "Swipe horizontally across adjacent matching colored blocks to pack them into (count \xD7 color) runs!" : "Click and drag horizontally across adjacent matching colored blocks to pack them into (count \xD7 color) runs!"
        );
      });
    }
    unmount() {
      if (this.canvas) {
        this.canvas.removeEventListener("pointerdown", this.boundPointerDown);
      }
      window.removeEventListener("pointermove", this.boundPointerMove);
      window.removeEventListener("pointerup", this.boundPointerUp);
      this.ctx.setTutorialBanner(null);
      this.container = null;
      this.canvas = null;
      this.c2d = null;
    }
    loadImage(index) {
      this.imageIndex = index;
      const spec = RLE_IMAGES[index];
      this.grid = spec.rows.map((r) => r.split(""));
      this.cellPacked = this.grid.map((row) => row.map(() => false));
      this.packedRuns = [];
      this.dragging = false;
      this.imageCompleteTimer = 0;
      if (this.titleEl) {
        this.titleEl.textContent = `${spec.filename} \u2014 ${spec.subtitle}`;
      }
      const basePct = Math.round(index / RLE_IMAGES.length * 100);
      this.ctx.setDownloadProgress(basePct, `Stage 2: Image ${index + 1}/${RLE_IMAGES.length}`);
      this.updateInspector();
    }
    countRemainingMultiRuns() {
      let remaining = 0;
      for (let r = 0; r < this.grid.length; r++) {
        let c = 0;
        while (c < this.grid[r].length) {
          if (this.cellPacked[r][c]) {
            c++;
            continue;
          }
          const key = this.grid[r][c];
          let end = c;
          while (end + 1 < this.grid[r].length && !this.cellPacked[r][end + 1] && this.grid[r][end + 1] === key) {
            end++;
          }
          if (end - c + 1 >= 2) remaining++;
          c = end + 1;
        }
      }
      return remaining;
    }
    autoPackSingletons() {
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          if (!this.cellPacked[r][c]) {
            this.cellPacked[r][c] = true;
            this.packedRuns.push({
              row: r,
              startCol: c,
              endCol: c,
              colorKey: this.grid[r][c],
              popAnim: 1
            });
          }
        }
      }
    }
    computeByteStats() {
      const totalPixels = this.grid.length * (this.grid[0]?.length || 8);
      const rawBytes = totalPixels * 3;
      let unpackedPixels = 0;
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          if (!this.cellPacked[r][c]) unpackedPixels++;
        }
      }
      const currentBytes = unpackedPixels * 3 + this.packedRuns.length * 2;
      const savedPct = Math.max(0, Math.round((rawBytes - currentBytes) / rawBytes * 100));
      return { rawBytes, currentBytes, savedPct };
    }
    updateInspector() {
      if (!this.tokenListEl || !this.savingsEl) return;
      const recent = [...this.packedRuns].slice(-10).reverse();
      this.tokenListEl.innerHTML = recent.length === 0 ? '<div class="empty-hint">Swipe across any matching row of pixels to create your first RLE run!</div>' : recent.map((run) => {
        const p = PALETTE[run.colorKey];
        const count = run.endCol - run.startCol + 1;
        return `
                <div class="rle-chip" style="border-left:4px solid ${p.hex}">
                  <span class="rle-swatch" style="background:${p.hex}"></span>
                  <strong>${count} \xD7 ${p.name}</strong>
                  <span class="rle-row-tag">Row ${run.row + 1}</span>
                </div>
              `;
      }).join("");
      const stats = this.computeByteStats();
      const rem = this.countRemainingMultiRuns();
      this.savingsEl.innerHTML = `
      <div class="stat-pair">
        <span>Raw Pixels</span>
        <strong>${stats.rawBytes} bytes</strong>
      </div>
      <div class="stat-pair">
        <span>RLE Packed</span>
        <strong class="accent-green">${stats.currentBytes} bytes</strong>
      </div>
      <div class="stat-pair highlight">
        <span>Space Saved</span>
        <strong class="accent-green">${stats.savedPct}%</strong>
      </div>
    `;
      if (this.badgeEl) {
        this.badgeEl.textContent = rem > 0 ? `${rem} multi-runs left` : "Image Packed!";
      }
    }
    pointToCell(clientX, clientY) {
      if (!this.canvas) return null;
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const { x: gx, y: gy, cellW, cellH, cols, rows } = this.gridRect;
      const col = Math.floor((x - gx) / cellW);
      const row = Math.floor((y - gy) / cellH);
      if (row < 0 || row >= rows || col < 0 || col >= cols) return null;
      return { row, col };
    }
    onPointerDown(e) {
      if (this.imageCompleteTimer > 0) return;
      const cell = this.pointToCell(e.clientX, e.clientY);
      if (!cell) return;
      if (this.cellPacked[cell.row][cell.col]) return;
      this.dragging = true;
      this.dragRow = cell.row;
      this.dragStartCol = cell.col;
      this.dragEndCol = cell.col;
      this.dragColorKey = this.grid[cell.row][cell.col];
      this.sound.playSwipeTick(1);
    }
    onPointerMove(e) {
      if (!this.dragging) return;
      const cell = this.pointToCell(e.clientX, e.clientY);
      if (!cell) return;
      if (cell.row !== this.dragRow) return;
      const step = cell.col >= this.dragStartCol ? 1 : -1;
      let validCol = this.dragStartCol;
      for (let c = this.dragStartCol + step; step > 0 ? c <= cell.col : c >= cell.col; c += step) {
        if (this.cellPacked[this.dragRow][c] || this.grid[this.dragRow][c] !== this.dragColorKey) {
          break;
        }
        validCol = c;
      }
      if (validCol !== this.dragEndCol) {
        this.dragEndCol = validCol;
        const len = Math.abs(this.dragEndCol - this.dragStartCol) + 1;
        this.sound.playSwipeTick(len);
      }
    }
    onPointerUp() {
      if (!this.dragging) return;
      this.dragging = false;
      const startCol = Math.min(this.dragStartCol, this.dragEndCol);
      const endCol = Math.max(this.dragStartCol, this.dragEndCol);
      const runLen = endCol - startCol + 1;
      const hasMatchingNeighbor = startCol > 0 && !this.cellPacked[this.dragRow][startCol - 1] && this.grid[this.dragRow][startCol - 1] === this.dragColorKey || endCol + 1 < this.grid[this.dragRow].length && !this.cellPacked[this.dragRow][endCol + 1] && this.grid[this.dragRow][endCol + 1] === this.dragColorKey;
      if (runLen < 2 && hasMatchingNeighbor) {
        this.sound.playError();
        this.ctx.showToast("Drag across 2 or more matching adjacent pixels to group them!", "info");
        return;
      }
      for (let c = startCol; c <= endCol; c++) {
        this.cellPacked[this.dragRow][c] = true;
      }
      this.packedRuns.push({
        row: this.dragRow,
        startCol,
        endCol,
        colorKey: this.dragColorKey,
        popAnim: 1
      });
      this.sound.playRlePack(runLen);
      this.ctx.addScore(runLen * 35, runLen * 16);
      this.updateInspector();
      const remaining = this.countRemainingMultiRuns();
      if (remaining === 0) {
        this.autoPackSingletons();
        this.updateInspector();
        const stats = this.computeByteStats();
        this.sound.playProgressFill();
        const pct = Math.round((this.imageIndex + 1) / RLE_IMAGES.length * 100);
        this.ctx.setDownloadProgress(pct, `Packed ${RLE_IMAGES[this.imageIndex].filename} (${stats.savedPct}% smaller!)`);
        this.ctx.showToast(
          `${RLE_IMAGES[this.imageIndex].filename} packed! Saved ${stats.savedPct}% bytes with Run-Length Encoding!`,
          "success"
        );
        this.ctx.addScore(300, stats.savedPct * 10);
        this.imageCompleteTimer = 1.4;
      }
    }
    resize() {
      if (!this.canvas) return;
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(220, parent.clientWidth);
      const h = Math.max(120, parent.clientHeight);
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      if (this.c2d) {
        this.c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const cols = 8;
      const rows = 6;
      const pad = 20;
      const cellSize = Math.floor(Math.min((w - pad * 2) / cols, (h - pad * 2) / rows));
      const gridW = cellSize * cols;
      const gridH = cellSize * rows;
      this.gridRect = {
        x: Math.floor((w - gridW) * 0.5),
        y: Math.floor((h - gridH) * 0.5),
        cellW: cellSize,
        cellH: cellSize,
        cols,
        rows
      };
    }
    update(dt) {
      this.time += dt;
      for (const run of this.packedRuns) {
        if (run.popAnim > 0) run.popAnim = Math.max(0, run.popAnim - dt * 3);
      }
      if (this.imageCompleteTimer > 0) {
        this.imageCompleteTimer -= dt;
        if (this.imageCompleteTimer <= 0) {
          if (this.imageIndex + 1 < RLE_IMAGES.length) {
            this.loadImage(this.imageIndex + 1);
          } else {
            this.ctx.onStageComplete(2);
          }
        }
      }
      this.render();
    }
    render() {
      const g = this.c2d;
      const canvas = this.canvas;
      if (!g || !canvas) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      g.fillStyle = "#0F172A";
      g.fillRect(0, 0, w, h);
      const { x: gx, y: gy, cellW, cellH, cols, rows } = this.gridRect;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (this.cellPacked[r]?.[c]) continue;
          const p = PALETTE[this.grid[r][c]];
          const px = gx + c * cellW;
          const py = gy + r * cellH;
          g.fillStyle = p.hex;
          g.fillRect(px + 2, py + 2, cellW - 4, cellH - 4);
          g.strokeStyle = "rgba(15, 23, 42, 0.45)";
          g.lineWidth = 1.5;
          g.strokeRect(px + 2, py + 2, cellW - 4, cellH - 4);
        }
      }
      for (const run of this.packedRuns) {
        const p = PALETTE[run.colorKey];
        const count = run.endCol - run.startCol + 1;
        const rx = gx + run.startCol * cellW + 3;
        const ry = gy + run.row * cellH + 3;
        const rw = count * cellW - 6;
        const rh = cellH - 6;
        g.save();
        const bounce = 1 + Math.sin(run.popAnim * Math.PI) * 0.06;
        const cx = rx + rw * 0.5;
        const cy = ry + rh * 0.5;
        g.translate(cx, cy);
        g.scale(bounce, bounce);
        g.translate(-cx, -cy);
        this.roundRect(g, rx, ry, rw, rh, 10);
        g.fillStyle = p.hex;
        g.fill();
        g.lineWidth = 2.5;
        g.strokeStyle = "#10B981";
        g.stroke();
        g.fillStyle = p.textHex;
        g.textAlign = "center";
        g.textBaseline = "middle";
        const label = count >= 2 ? `${count} \xD7 ${p.name}` : `1\xD7`;
        const fontSize = Math.max(11, Math.min(15, Math.floor(cellH * 0.34)));
        g.font = `700 ${fontSize}px "Space Mono", monospace`;
        g.fillText(label, cx, cy);
        g.restore();
      }
      if (this.dragging) {
        const startCol = Math.min(this.dragStartCol, this.dragEndCol);
        const endCol = Math.max(this.dragStartCol, this.dragEndCol);
        const count = endCol - startCol + 1;
        const rx = gx + startCol * cellW + 2;
        const ry = gy + this.dragRow * cellH + 2;
        const rw = count * cellW - 4;
        const rh = cellH - 4;
        g.save();
        this.roundRect(g, rx, ry, rw, rh, 8);
        g.strokeStyle = "#FACC15";
        g.lineWidth = 3.5;
        g.stroke();
        g.fillStyle = "rgba(250, 204, 21, 0.18)";
        g.fill();
        const p = PALETTE[this.dragColorKey];
        const tag = `${count} \xD7 ${p.name}`;
        g.font = '700 13px "Space Mono", monospace';
        const tw = g.measureText(tag).width + 18;
        const tx = rx + rw * 0.5 - tw * 0.5;
        const ty = Math.max(6, ry - 30);
        this.roundRect(g, tx, ty, tw, 24, 6);
        g.fillStyle = "#0F172A";
        g.fill();
        g.strokeStyle = "#FACC15";
        g.lineWidth = 1.5;
        g.stroke();
        g.fillStyle = "#FACC15";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(tag, tx + tw * 0.5, ty + 12);
        g.restore();
      }
    }
    roundRect(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }
    getStatusSummary() {
      return {
        image: RLE_IMAGES[this.imageIndex]?.filename,
        packedRuns: this.packedRuns.length,
        remainingMultiRuns: this.countRemainingMultiRuns()
      };
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    unlockedStage: 1,
    completedStages: [],
    seenConcepts: [],
    totalBitsSaved: 0
  };
  var BitPackerApp = class {
    sound = new StudioSound();
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    currentStageId = 1;
    activeStage = null;
    score = 0;
    lives = 3;
    downloadProgress = 0;
    bitsSaved = 0;
    paused = false;
    modalOpen = false;
    onModalDismiss = null;
    onCrashRetry = null;
    bgCanvas = null;
    bgCtx = null;
    bgTime = 0;
    lastRafTime = 0;
    toastTimer = null;
    // DOM Elements
    titleOverlay = null;
    appShell = null;
    stageHost = null;
    tutorialBanner = null;
    downloadFill = null;
    downloadLabel = null;
    scoreEl = null;
    muteBtn = null;
    guideBtn = null;
    stageTabs = [];
    conceptModal = null;
    crashModal = null;
    summaryModal = null;
    toastEl = null;
    async init() {
      this.cacheDom();
      this.bindEvents();
      this.resizeBg();
      this.registerWindowHandle();
      try {
        const loaded = await loadState("bit_packer_save", DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.save = {
            ...structuredClone(DEFAULT_SAVE),
            ...loaded,
            highScore: Number.isFinite(loaded.highScore) ? Number(loaded.highScore) : 0,
            unlockedStage: loaded.unlockedStage === 1 || loaded.unlockedStage === 2 || loaded.unlockedStage === 3 ? loaded.unlockedStage : 1,
            completedStages: Array.isArray(loaded.completedStages) ? loaded.completedStages : [],
            seenConcepts: Array.isArray(loaded.seenConcepts) ? loaded.seenConcepts : [],
            totalBitsSaved: Number.isFinite(loaded.totalBitsSaved) ? Number(loaded.totalBitsSaved) : 0
          };
        }
      } catch {
      }
      registerAutoSave(() => ({ bit_packer_save: this.save }), { intervalMs: 12e3 });
      this.updateStageTabs();
      this.updateMuteButton();
      try {
        await document.fonts.ready;
      } catch {
      }
      this.lastRafTime = performance.now();
      requestAnimationFrame((now) => this.loop(now));
    }
    cacheDom() {
      this.bgCanvas = document.getElementById("bg-canvas");
      this.bgCtx = this.bgCanvas ? this.bgCanvas.getContext("2d") : null;
      this.titleOverlay = document.getElementById("title-overlay");
      this.appShell = document.getElementById("app-shell");
      this.stageHost = document.getElementById("stage-host");
      this.tutorialBanner = document.getElementById("tutorial-banner");
      this.downloadFill = document.getElementById("download-fill");
      this.downloadLabel = document.getElementById("download-label");
      this.scoreEl = document.getElementById("hud-score");
      this.muteBtn = document.getElementById("btn-mute");
      this.guideBtn = document.getElementById("btn-guide");
      this.stageTabs = Array.from(document.querySelectorAll(".stage-tab"));
      this.conceptModal = document.getElementById("concept-modal");
      this.crashModal = document.getElementById("crash-modal");
      this.summaryModal = document.getElementById("summary-modal");
      this.toastEl = document.getElementById("studio-toast");
    }
    bindEvents() {
      const startBtn = document.getElementById("btn-start");
      startBtn?.addEventListener("click", () => this.startNewGame());
      this.muteBtn?.addEventListener("click", () => {
        this.sound.toggleMute();
        this.updateMuteButton();
      });
      this.guideBtn?.addEventListener("click", () => {
        this.sound.playClick();
        const map = { 1: "huffman", 2: "rle", 3: "jpeg" };
        this.openConceptModal(map[this.currentStageId], true);
      });
      this.stageTabs.forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number(btn.dataset.stage);
          if (id <= this.save.unlockedStage) {
            this.sound.playClick();
            this.loadStage(id);
          } else {
            this.sound.playError();
            this.showToast(`Complete Stage ${id - 1} to unlock this tool!`, "info");
          }
        });
      });
      document.getElementById("btn-concept-close")?.addEventListener("click", () => {
        this.sound.playClick();
        this.closeConceptModal();
      });
      document.getElementById("btn-crash-retry")?.addEventListener("click", () => {
        this.sound.playClick();
        if (this.crashModal) this.crashModal.style.display = "none";
        this.modalOpen = false;
        const cb = this.onCrashRetry;
        this.onCrashRetry = null;
        cb?.();
      });
      document.getElementById("btn-play-again")?.addEventListener("click", () => {
        this.sound.playClick();
        if (this.summaryModal) this.summaryModal.style.display = "none";
        this.modalOpen = false;
        this.score = 0;
        this.bitsSaved = 0;
        this.lives = 3;
        this.screen = "playing";
        this.updateHudScore();
        this.loadStage(1);
      });
      window.addEventListener("resize", () => {
        this.resizeBg();
        this.activeStage?.resize();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.sound.toggleMute();
          this.updateMuteButton();
        } else if (e.key === "Enter" || e.key === " ") {
          if (this.screen === "title") {
            e.preventDefault();
            this.startNewGame();
          } else if (this.modalOpen && this.conceptModal?.style.display === "flex") {
            e.preventDefault();
            this.closeConceptModal();
          }
        }
      });
    }
    startNewGame() {
      this.sound.unlock();
      this.sound.playProgressFill();
      this.sound.startBgm();
      this.screen = "playing";
      this.score = 0;
      this.bitsSaved = 0;
      this.lives = 3;
      if (this.titleOverlay) this.titleOverlay.style.display = "none";
      if (this.appShell) this.appShell.style.display = "flex";
      if (this.summaryModal) this.summaryModal.style.display = "none";
      this.updateHudScore();
      this.loadStage(1);
    }
    loadStage(stageId) {
      this.activeStage?.unmount();
      this.activeStage = null;
      this.currentStageId = stageId;
      this.updateStageTabs();
      if (!this.stageHost) return;
      const stageCtx = this.createStageContext();
      if (stageId === 1) {
        this.activeStage = new HuffmanStage(stageCtx, this.sound);
      } else if (stageId === 2) {
        this.activeStage = new RleStage(stageCtx, this.sound);
      } else {
        this.activeStage = new LossyStage(stageCtx, this.sound);
      }
      this.activeStage.mount(this.stageHost);
      this.activeStage.resize();
    }
    createStageContext() {
      return {
        addScore: (points, bits = 0) => {
          this.score += points;
          this.bitsSaved += bits;
          if (this.score > this.save.highScore) {
            this.save.highScore = this.score;
          }
          this.save.totalBitsSaved += bits;
          this.updateHudScore();
        },
        setDownloadProgress: (percent, label) => {
          this.downloadProgress = Math.max(0, Math.min(100, percent));
          if (this.downloadFill) {
            this.downloadFill.style.width = `${this.downloadProgress}%`;
          }
          if (this.downloadLabel && label) {
            this.downloadLabel.textContent = label;
          }
        },
        showConcept: (id, onDismiss) => {
          this.openConceptModal(id, false, onDismiss);
        },
        showToast: (message, tone = "info") => {
          this.showToast(message, tone);
        },
        onStageComplete: (stage) => {
          if (!this.save.completedStages.includes(stage)) {
            this.save.completedStages.push(stage);
          }
          if (stage === 1 && this.save.unlockedStage < 2) {
            this.save.unlockedStage = 2;
          } else if (stage === 2 && this.save.unlockedStage < 3) {
            this.save.unlockedStage = 3;
          }
          void saveState("bit_packer_save", this.save);
          this.updateStageTabs();
          if (stage === 1) {
            this.showToast("Stage 1 Complete! Run-Length Encoding Tool Unlocked!", "success");
            this.loadStage(2);
          } else if (stage === 2) {
            this.showToast("Stage 2 Complete! Lossy & Psychoacoustic Workbench Unlocked!", "success");
            this.loadStage(3);
          } else {
            this.showGraduationSummary();
          }
        },
        onSystemCrash: (reason, onRetry) => {
          this.lives = Math.max(0, this.lives - 1);
          this.onCrashRetry = onRetry;
          this.modalOpen = true;
          const msgEl = document.getElementById("crash-reason");
          if (msgEl) msgEl.textContent = reason;
          if (this.crashModal) this.crashModal.style.display = "flex";
        },
        isTutorialActive: () => this.currentStageId === 1,
        setTutorialBanner: (text) => {
          if (!this.tutorialBanner) return;
          if (text) {
            this.tutorialBanner.textContent = text;
            this.tutorialBanner.style.display = "block";
          } else {
            this.tutorialBanner.style.display = "none";
          }
        }
      };
    }
    openConceptModal(id, force, onDismiss) {
      const card = CONCEPTS[id];
      if (!card || !this.conceptModal) {
        onDismiss?.();
        return;
      }
      if (!force && this.save.seenConcepts.includes(id)) {
        onDismiss?.();
        return;
      }
      if (!this.save.seenConcepts.includes(id)) {
        this.save.seenConcepts.push(id);
      }
      const badge = document.getElementById("concept-badge");
      const title = document.getElementById("concept-title");
      const sub = document.getElementById("concept-subtitle");
      const body = document.getElementById("concept-body");
      const real = document.getElementById("concept-realworld");
      const vocab = document.getElementById("concept-vocab");
      const cta = document.getElementById("btn-concept-close");
      if (badge) badge.textContent = card.badge;
      if (title) title.textContent = card.title;
      if (sub) sub.textContent = card.subtitle;
      if (body) body.textContent = card.summary;
      if (real) real.textContent = card.realWorld;
      if (vocab) {
        vocab.innerHTML = card.vocab.map(
          (v) => `<div class="vocab-chip"><strong>${v.term}:</strong> <span>${v.meaning}</span></div>`
        ).join("");
      }
      if (cta) cta.textContent = card.ctaLabel;
      this.onModalDismiss = onDismiss || null;
      this.modalOpen = true;
      this.conceptModal.style.display = "flex";
    }
    closeConceptModal() {
      if (this.conceptModal) this.conceptModal.style.display = "none";
      this.modalOpen = false;
      const cb = this.onModalDismiss;
      this.onModalDismiss = null;
      cb?.();
    }
    showGraduationSummary() {
      this.screen = "gameover";
      this.modalOpen = true;
      this.sound.playProgressFill();
      const scoreEl = document.getElementById("summary-score");
      const bitsEl = document.getElementById("summary-bits");
      const rankEl = document.getElementById("summary-rank");
      if (scoreEl) scoreEl.textContent = String(this.score);
      if (bitsEl) bitsEl.textContent = `${this.bitsSaved.toLocaleString()} bits`;
      if (rankEl) rankEl.textContent = this.getEngineerRank();
      if (this.summaryModal) this.summaryModal.style.display = "flex";
    }
    getEngineerRank() {
      if (this.score >= 2200) return "Lead Compression Architect";
      if (this.score >= 1400) return "Senior Bit Packer";
      return "Junior Compression Engineer";
    }
    showToast(message, tone) {
      if (!this.toastEl) return;
      this.toastEl.textContent = message;
      this.toastEl.className = `studio-toast show tone-${tone}`;
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        if (this.toastEl) this.toastEl.className = "studio-toast";
      }, 3200);
    }
    updateHudScore() {
      if (this.scoreEl) {
        this.scoreEl.textContent = `${this.score.toLocaleString()} PTS`;
      }
    }
    updateStageTabs() {
      this.stageTabs.forEach((btn) => {
        const id = Number(btn.dataset.stage);
        const unlocked = id <= this.save.unlockedStage;
        const active = id === this.currentStageId;
        btn.classList.toggle("active", active);
        btn.classList.toggle("locked", !unlocked);
        btn.setAttribute("aria-disabled", String(!unlocked));
      });
    }
    updateMuteButton() {
      if (!this.muteBtn) return;
      const muted = this.sound.isMuted();
      this.muteBtn.textContent = muted ? "Muted" : "Audio On";
      this.muteBtn.setAttribute("aria-pressed", String(muted));
    }
    resizeBg() {
      if (!this.bgCanvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.bgCanvas.width = Math.round(w * dpr);
      this.bgCanvas.height = Math.round(h * dpr);
      this.bgCanvas.style.width = `${w}px`;
      this.bgCanvas.style.height = `${h}px`;
      if (this.bgCtx) {
        this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    renderAnimatedBackdrop() {
      const g = this.bgCtx;
      const c = this.bgCanvas;
      if (!g || !c) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      g.fillStyle = "#0B1120";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(56, 189, 248, 0.06)";
      g.lineWidth = 1;
      const step = 36;
      for (let x = 0; x < w; x += step) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      for (let y = 0; y < h; y += step) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      if (this.screen === "title") {
        const cx = w * 0.5;
        const topY = h * 0.14;
        const nodes = [
          { x: cx, y: topY, r: 22, col: "#10B981", txt: "100%" },
          { x: cx - 140, y: topY + 95, r: 18, col: "#06B6D4", txt: "0" },
          { x: cx + 140, y: topY + 95, r: 18, col: "#6366F1", txt: "1" },
          { x: cx - 220, y: topY + 185, r: 16, col: "#F59E0B", txt: "E" },
          { x: cx - 60, y: topY + 185, r: 16, col: "#38BDF8", txt: "T" },
          { x: cx + 60, y: topY + 185, r: 16, col: "#EC4899", txt: "A" },
          { x: cx + 220, y: topY + 185, r: 16, col: "#10B981", txt: "Z" }
        ];
        const edges = [
          [0, 1],
          [0, 2],
          [1, 3],
          [1, 4],
          [2, 5],
          [2, 6]
        ];
        g.save();
        g.globalAlpha = 0.28;
        g.strokeStyle = "#38BDF8";
        g.lineWidth = 2;
        for (const [a, b] of edges) {
          const na = nodes[a];
          const nb = nodes[b];
          const bobA = Math.sin(this.bgTime * 1.5 + a) * 5;
          const bobB = Math.sin(this.bgTime * 1.5 + b) * 5;
          g.beginPath();
          g.moveTo(na.x, na.y + bobA);
          g.lineTo(nb.x, nb.y + bobB);
          g.stroke();
        }
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const bob = Math.sin(this.bgTime * 1.5 + i) * 5;
          g.beginPath();
          g.arc(n.x, n.y + bob, n.r, 0, Math.PI * 2);
          g.fillStyle = "#1E293B";
          g.fill();
          g.strokeStyle = n.col;
          g.lineWidth = 2.5;
          g.stroke();
          g.fillStyle = "#F8FAFC";
          g.font = '700 12px "Space Mono", monospace';
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(n.txt, n.x, n.y + bob);
        }
        g.restore();
      }
    }
    step(dt) {
      if (this.paused) return;
      this.bgTime += dt;
      this.renderAnimatedBackdrop();
      if (this.screen === "playing" && this.activeStage) {
        this.activeStage.update(dt);
      }
    }
    loop(now) {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      this.step(dt);
      requestAnimationFrame((t) => this.loop(t));
    }
    getSnapshot() {
      return {
        screen: this.screen,
        stage: this.currentStageId,
        score: this.score,
        lives: this.lives,
        progress: this.downloadProgress,
        bitsSaved: this.bitsSaved,
        modalOpen: this.modalOpen,
        player: {
          rank: this.getEngineerRank(),
          unlockedStage: this.save.unlockedStage,
          tutorialDone: this.save.seenConcepts.includes("huffman")
        },
        stageDetail: this.activeStage ? this.activeStage.getStatusSummary() : {}
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startStage(stage) {
          if (self.screen !== "playing") {
            self.startNewGame();
          }
          self.save.unlockedStage = Math.max(self.save.unlockedStage, stage);
          self.loadStage(stage);
        },
        dismissModal() {
          self.closeConceptModal();
        }
      };
    }
  };
  var app = new BitPackerApp();
  void app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvY29uY2VwdHMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc291bmQudHMiLCAiLi4vc3JjL3N0YWdlcy9odWZmbWFuLnRzIiwgIi4uL3NyYy9zdGFnZXMvbG9zc3kudHMiLCAiLi4vc3JjL3N0YWdlcy9ybGUudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ29uY2VwdENhcmQsIENvbmNlcHRJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09OQ0VQVFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRDYXJkPiA9IHtcbiAgaHVmZm1hbjoge1xuICAgIGlkOiAnaHVmZm1hbicsXG4gICAgYmFkZ2U6ICdMT1NTTEVTUyBURVhUIFx1MjAyMiBaSVAnLFxuICAgIHRpdGxlOiAnSHVmZm1hbiBCaW5hcnkgVHJlZXMnLFxuICAgIHN1YnRpdGxlOiAnR2l2ZSBjb21tb24gbGV0dGVycyBzaG9ydCBiaXQgY29kZXMsIGFuZCByYXJlIGxldHRlcnMgbG9uZ2VyIG9uZXMuJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ05vcm1hbGx5IGV2ZXJ5IGxldHRlciB1c2VzIHRoZSBzYW1lIG51bWJlciBvZiAwcyBhbmQgMXMgKGJpdHMpLiBBIEh1ZmZtYW4gdHJlZSBwYWNrcyB0ZXh0IHRpZ2h0ZXIgYnkgY29tYmluaW5nIHRoZSB0d28gbGVhc3QtY29tbW9uIGxldHRlcnMgZmlyc3QsIGJ1aWxkaW5nIGEgYmluYXJ5IHRyZWUgd2hlcmUgZnJlcXVlbnQgbGV0dGVycyBzaXQgbmVhciB0aGUgdG9wIHdpdGggdGlueSBjb2RlcyBsaWtlIFwiMFwiIG9yIFwiMTBcIi4nLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdSZWFsLXdvcmxkIHRvb2xzIGxpa2UgWklQIGZpbGVzLCBQREZzLCBhbmQgd2ViIHBhZ2VzIHVzZSBIdWZmbWFuIGNvZGluZyB0byBzaHJpbmsgdGV4dCB3aXRob3V0IGxvc2luZyBhIHNpbmdsZSBjaGFyYWN0ZXIhJyxcbiAgICB2b2NhYjogW1xuICAgICAgeyB0ZXJtOiAnQml0JywgbWVhbmluZzogJ0Egc2luZ2xlIGJpbmFyeSBzd2l0Y2g6IGVpdGhlciAwIG9yIDEuJyB9LFxuICAgICAgeyB0ZXJtOiAnTG9zc2xlc3MnLCBtZWFuaW5nOiAnU2hyaW5raW5nIGEgZmlsZSBzbyBpdCB1bnBhY2tzIGJhY2sgMTAwJSBpZGVudGljYWwuJyB9LFxuICAgICAgeyB0ZXJtOiAnRnJlcXVlbmN5JywgbWVhbmluZzogJ0hvdyBvZnRlbiBhIGxldHRlciBhcHBlYXJzIGluIHRoZSBmaWxlLicgfSxcbiAgICBdLFxuICAgIGN0YUxhYmVsOiAnU3RhcnQgQnVpbGRpbmcgVHJlZScsXG4gIH0sXG4gIHNjcmFtYmxlOiB7XG4gICAgaWQ6ICdzY3JhbWJsZScsXG4gICAgYmFkZ2U6ICdTWVNURU0gQUxFUlQgXHUyMDIyIEJVRkZFUicsXG4gICAgdGl0bGU6ICdQYW5pYyBTY3JhbWJsZSAmIENvcnJ1cHRlZCBCbG9ja3MnLFxuICAgIHN1YnRpdGxlOiAnVW5hc3NpZ25lZCBsZXR0ZXJzIHBpbGUgdXAgZmFzdCB3aGVuIGEgbGl2ZSBkYXRhIHN0cmVhbSBpcyBpbmNvbWluZyEnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnV2hlbiBuZXcgZmlsZXMgc3RyZWFtIGludG8gYSBzZXJ2ZXIsIHVuYXNzaWduZWQgbGV0dGVycyBxdWV1ZSB1cCBpbiB0aGUgbWVtb3J5IGJ1ZmZlci4gTWVyZ2UgdGhlIHR3byBzbWFsbGVzdCBmcmVxdWVuY3kgbm9kZXMgcXVpY2tseSB0byBjbGVhciBjb3JydXB0ZWQgYmxvY2tzIGJlZm9yZSB0aGUgYnVmZmVyIGhpdHMgMTAwJSBhbmQgdHJpZ2dlcnMgYSBzeXN0ZW0gY3Jhc2guJyxcbiAgICByZWFsV29ybGQ6XG4gICAgICAnUmVhbCBuZXR3b3JrIHJvdXRlcnMgYW5kIGZpbGUgcGFja2VycyBtdXN0IGNvbXByZXNzIGluY29taW5nIGRhdGEgZmFzdGVyIHRoYW4gaXQgYXJyaXZlcywgb3IgcGFja2V0cyBkcm9wIGFuZCBjb3JydXB0IHRoZSB0cmFuc2Zlci4nLFxuICAgIHZvY2FiOiBbXG4gICAgICB7IHRlcm06ICdCdWZmZXInLCBtZWFuaW5nOiAnVGVtcG9yYXJ5IHdhaXRpbmcgc3BhY2UgZm9yIGluY29taW5nIGRhdGEuJyB9LFxuICAgICAgeyB0ZXJtOiAnQ29ycnVwdGVkIEJsb2NrJywgbWVhbmluZzogJ1VucGFja2VkIGRhdGEgdGhhdCBnb3QganVtYmxlZCBiZWZvcmUgZW5jb2RpbmcuJyB9LFxuICAgIF0sXG4gICAgY3RhTGFiZWw6ICdHb3QgSXQgXHUyMDE0IFBhY2sgRmFzdCEnLFxuICB9LFxuICBybGU6IHtcbiAgICBpZDogJ3JsZScsXG4gICAgYmFkZ2U6ICdMT1NTTEVTUyBQSVhFTFMgXHUyMDIyIFBORycsXG4gICAgdGl0bGU6ICdSdW4tTGVuZ3RoIEVuY29kaW5nIChSTEUpJyxcbiAgICBzdWJ0aXRsZTogJ0dyb3VwIHJlcGVhdGVkIGNvbG9ycyBpbnRvIG9uZSBjb21wYWN0IChjb3VudCBcdTAwRDcgY29sb3IpIHRhZy4nLFxuICAgIHN1bW1hcnk6XG4gICAgICAnRmxhdCBibHVlIHNraWVzIGFuZCBzb2xpZCBiYWNrZ3JvdW5kcyByZXBlYXQgdGhlIGV4YWN0IHNhbWUgcGl4ZWwgY29sb3Igb3ZlciBhbmQgb3Zlci4gSW5zdGVhZCBvZiBzdG9yaW5nIFwiQkxVRSwgQkxVRSwgQkxVRSwgQkxVRSwgQkxVRSwgQkxVRVwiLCBSdW4tTGVuZ3RoIEVuY29kaW5nIHN0b3JlcyBcIjYgXHUwMEQ3IEJMVUVcIlx1MjAxNHNhdmluZyBodWdlIGFtb3VudHMgb2Ygc3BhY2Ugd2l0aCB6ZXJvIHF1YWxpdHkgbG9zcyEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdTaW1wbGUgaWNvbnMsIGZheCBtYWNoaW5lcywgQk1QLCBhbmQgUE5HIGltYWdlIGNvbXByZXNzaW9uIHVzZSBydW4tbGVuZ3RoIHBhdHRlcm5zIHRvIHNocmluayBmbGF0IGNvbG9yIGFyZWFzIGNsZWFubHkuJyxcbiAgICB2b2NhYjogW1xuICAgICAgeyB0ZXJtOiAnUnVuJywgbWVhbmluZzogJ0Egcm93IG9mIGlkZW50aWNhbCBtYXRjaGluZyBwaXhlbHMgc2l0dGluZyBzaWRlIGJ5IHNpZGUuJyB9LFxuICAgICAgeyB0ZXJtOiAnUGl4ZWwnLCBtZWFuaW5nOiAnT25lIHRpbnkgY29sb3JlZCBzcXVhcmUgaW4gYSBkaWdpdGFsIHBpY3R1cmUuJyB9LFxuICAgIF0sXG4gICAgY3RhTGFiZWw6ICdTdGFydCBTd2lwaW5nIFBpeGVscycsXG4gIH0sXG4gIGpwZWc6IHtcbiAgICBpZDogJ2pwZWcnLFxuICAgIGJhZGdlOiAnTE9TU1kgVklTVUFMIFx1MjAyMiBKUEVHJyxcbiAgICB0aXRsZTogJ0xvc3N5IEltYWdlIENvbXByZXNzaW9uIChKUEVHKScsXG4gICAgc3VidGl0bGU6ICdUcmltIHRpbnkgZGV0YWlscyBodW1hbiBleWVzIGJhcmVseSBub3RpY2UgdG8gZml0IHRpZ2h0IGJhbmR3aWR0aC4nLFxuICAgIHN1bW1hcnk6XG4gICAgICAnTG9zc2xlc3MgY29tcHJlc3Npb24gY2FuIG9ubHkgc2hyaW5rIHBob3RvcyBzbyBmYXIuIEpQRUcgc3BsaXRzIHBpY3R1cmVzIGludG8gOFx1MDBENzggcGl4ZWwgYmxvY2tzIGFuZCBnZW50bHkgc21vb3RocyBvdXQgdGlueSBjb2xvciBkaWZmZXJlbmNlcy4gUHVzaCBjb21wcmVzc2lvbiB0b28gZmFyLCB0aG91Z2gsIGFuZCBibG9ja3kgYXJ0aWZhY3RzIGFwcGVhciEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdFdmVyeSBzbWFydHBob25lIHBob3RvIGFuZCB3ZWJzaXRlIGltYWdlIHVzZXMgSlBFRy1zdHlsZSBsb3NzeSBjb21wcmVzc2lvbiBzbyBwaWN0dXJlcyBsb2FkIGluIGEgc3BsaXQgc2Vjb25kIG92ZXIgV2ktRmkgb3IgY2VsbHVsYXIuJyxcbiAgICB2b2NhYjogW1xuICAgICAgeyB0ZXJtOiAnTG9zc3knLCBtZWFuaW5nOiAnUGVybWFuZW50bHkgcmVtb3ZpbmcgdGlueSBkZXRhaWxzIHRvIG1ha2UgYSBmaWxlIG11Y2ggc21hbGxlci4nIH0sXG4gICAgICB7IHRlcm06ICdBcnRpZmFjdCcsIG1lYW5pbmc6ICdWaXNpYmxlIGJsdXIgb3IgYmxvY2t5IHNxdWFyZXMgY2F1c2VkIGJ5IG92ZXItY29tcHJlc3NpbmcuJyB9LFxuICAgICAgeyB0ZXJtOiAnQmFuZHdpZHRoJywgbWVhbmluZzogJ01heGltdW0gZmlsZSBzaXplIHRoYXQgY2FuIHRyYXZlbCBhY3Jvc3MgYSBjb25uZWN0aW9uLicgfSxcbiAgICBdLFxuICAgIGN0YUxhYmVsOiAnRGlhbCBKUEVHIFF1YWxpdHknLFxuICB9LFxuICBtcDM6IHtcbiAgICBpZDogJ21wMycsXG4gICAgYmFkZ2U6ICdMT1NTWSBBVURJTyBcdTIwMjIgTVAzJyxcbiAgICB0aXRsZTogJ1BzeWNob2Fjb3VzdGljIE1hc2tpbmcgKE1QMyknLFxuICAgIHN1YnRpdGxlOiAnRHJvcCBmcmVxdWVuY2llcyBodW1hbiBlYXJzIGNhbm5vdCBoZWFyIHRvIHNocmluayBtdXNpYyBmaWxlcy4nLFxuICAgIHN1bW1hcnk6XG4gICAgICAnSHVtYW4gZWFycyBoZWFyIG1pZC1yYW5nZSB2b2ljZXMgYmVzdCwgc3RydWdnbGUgd2l0aCB1bHRyYS1oaWdoIHBpdGNoZXMsIGFuZCBtaXNzIHF1aWV0IHNvdW5kcyByaWdodCBuZXh0IHRvIGxvdWQgYmVhdHMgKGNhbGxlZCBtYXNraW5nKS4gTVAzIHJlbW92ZXMgdGhvc2UgaGlkZGVuIHNvdW5kcyB0byBzaHJpbmsgYXVkaW8gYnkgODAlKyB3aGlsZSBzdGlsbCBzb3VuZGluZyBjbGVhciEnLFxuICAgIHJlYWxXb3JsZDpcbiAgICAgICdNdXNpYyBzdHJlYW1pbmcgYXBwcywgcG9kY2FzdHMsIGFuZCB2aWRlbyBjYWxscyByZWx5IG9uIHBzeWNob2Fjb3VzdGljIG1vZGVscyAoTVAzIC8gQUFDKSB0byBzdHJlYW0gY3Jpc3AgYXVkaW8gd2l0aG91dCBodWdlIGRvd25sb2Fkcy4nLFxuICAgIHZvY2FiOiBbXG4gICAgICB7IHRlcm06ICdQc3ljaG9hY291c3RpY3MnLCBtZWFuaW5nOiAnVGhlIHNjaWVuY2Ugb2YgaG93IGh1bWFuIGJyYWlucyBwZXJjZWl2ZSBzb3VuZC4nIH0sXG4gICAgICB7IHRlcm06ICdNYXNraW5nJywgbWVhbmluZzogJ1doZW4gYSBsb3VkIHNvdW5kIGhpZGVzIGEgcXVpZXRlciBzb3VuZCBuZWFyYnkgaW4gcGl0Y2guJyB9LFxuICAgICAgeyB0ZXJtOiAnQml0cmF0ZSAoa2JwcyknLCBtZWFuaW5nOiAnSG93IG1hbnkgdGhvdXNhbmRzIG9mIGJpdHMgZGVzY3JpYmUgZWFjaCBzZWNvbmQgb2YgYXVkaW8uJyB9LFxuICAgIF0sXG4gICAgY3RhTGFiZWw6ICdPcGVuIEF1ZGlvIFdvcmtiZW5jaCcsXG4gIH0sXG59O1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgU0NBTEVfTk9URVMgPSBbMjYxLjYzLCAyOTMuNjYsIDMyOS42MywgMzkyLjAsIDQ0MC4wLCA1MjMuMjUsIDU4Ny4zMywgNjU5LjI1XTtcbmNvbnN0IEJHTV9NRUxPRFkgPSBbMCwgMiwgNCwgNSwgNCwgMiwgMywgMSwgMCwgNCwgNSwgNywgNSwgNCwgMiwgM107XG5jb25zdCBCR01fQkFTUyA9IFsxMzAuODEsIDEzMC44MSwgMTY0LjgxLCAxNjQuODEsIDE3NC42MSwgMTc0LjYxLCAxNDYuODMsIDE5Ni4wXTtcblxuZXhwb3J0IGNsYXNzIFN0dWRpb1NvdW5kIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGJnbVRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGVwID0gMDtcbiAgcHJpdmF0ZSBiZ21BY3RpdmUgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2JpdF9wYWNrZXJfc3R1ZGlvX211dGVkJyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMuYmdtQWN0aXZlICYmIHRoaXMuYmdtVGltZXIgPT09IG51bGwpIHtcbiAgICAgIHRoaXMuc3RhcnRCZ21Mb29wKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmJnbUFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAodGhpcy5iZ21UaW1lciA9PT0gbnVsbCkge1xuICAgICAgdGhpcy5zdGFydEJnbUxvb3AoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RvcEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmJnbUFjdGl2ZSA9IGZhbHNlO1xuICAgIGlmICh0aGlzLmJnbVRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJJbnRlcnZhbCh0aGlzLmJnbVRpbWVyKTtcbiAgICAgIHRoaXMuYmdtVGltZXIgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRCZ21Mb29wKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmJnbVRpbWVyICE9PSBudWxsKSByZXR1cm47XG4gICAgdGhpcy5iZ21UaW1lciA9IHdpbmRvdy5zZXRJbnRlcnZhbCgoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYmdtQWN0aXZlIHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG4gICAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgICBjb25zdCBiZ21HYWluID0gdGhpcy5hdWRpby5iZ21HYWluO1xuICAgICAgaWYgKCFjdHggfHwgIWJnbUdhaW4gfHwgY3R4LnN0YXRlICE9PSAncnVubmluZycpIHJldHVybjtcblxuICAgICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgY29uc3Qgbm90ZUlkeCA9IEJHTV9NRUxPRFlbdGhpcy5iZ21TdGVwICUgQkdNX01FTE9EWS5sZW5ndGhdO1xuICAgICAgY29uc3QgZnJlcSA9IFNDQUxFX05PVEVTW25vdGVJZHhdO1xuXG4gICAgICAvLyBDcmlzcCwgY2hpbGwgaW5mb2dyYXBoaWMgcGx1Y2tcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgbm93KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgbm93ICsgMC4wMTUpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjI0KTtcbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjI2KTtcblxuICAgICAgLy8gU29mdCB3YXJtIGJhc3MgcHVsc2UgZXZlcnkgMiBzdGVwc1xuICAgICAgaWYgKHRoaXMuYmdtU3RlcCAlIDIgPT09IDApIHtcbiAgICAgICAgY29uc3QgYmFzc0ZyZXEgPSBCR01fQkFTU1tNYXRoLmZsb29yKHRoaXMuYmdtU3RlcCAvIDIpICUgQkdNX0JBU1MubGVuZ3RoXTtcbiAgICAgICAgY29uc3QgYk9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgYk9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgICBiT3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShiYXNzRnJlcSwgbm93KTtcbiAgICAgICAgYkdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgICAgIGJHYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNiwgbm93ICsgMC4wMik7XG4gICAgICAgIGJHYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuNDQpO1xuICAgICAgICBiT3NjLmNvbm5lY3QoYkdhaW4pO1xuICAgICAgICBiR2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgICBiT3NjLnN0YXJ0KG5vdyk7XG4gICAgICAgIGJPc2Muc3RvcChub3cgKyAwLjQ2KTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5iZ21TdGVwID0gKHRoaXMuYmdtU3RlcCArIDEpICUgNjQ7XG4gICAgfSwgMjgwKTtcbiAgfVxuXG4gIHByaXZhdGUgcGxheVRvbmUoXG4gICAgZnJlcTogbnVtYmVyLFxuICAgIGR1cmF0aW9uOiBudW1iZXIsXG4gICAgdHlwZTogT3NjaWxsYXRvclR5cGUgPSAndHJpYW5nbGUnLFxuICAgIHZvbHVtZSA9IDAuMjUsXG4gICAgZGVsYXkgPSAwLFxuICAgIGVuZEZyZXE/OiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGlmICh0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IHNmeEdhaW4gPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcblxuICAgIGNvbnN0IHN0YXJ0ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBzdGFydCk7XG4gICAgaWYgKGVuZEZyZXEgIT09IHVuZGVmaW5lZCkge1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKE1hdGgubWF4KDIwLCBlbmRGcmVxKSwgc3RhcnQgKyBkdXJhdGlvbik7XG4gICAgfVxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIHN0YXJ0KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodm9sdW1lLCBzdGFydCArIDAuMDEyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIHN0YXJ0ICsgZHVyYXRpb24pO1xuICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgIG9zYy5zdG9wKHN0YXJ0ICsgZHVyYXRpb24gKyAwLjAyKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg1ODAsIDAuMDYsICdzaW5lJywgMC4xOCwgMCwgNzQwKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2VsZWN0KCk6IHZvaWQge1xuICAgIHRoaXMucGxheVRvbmUoNDgwLCAwLjA4LCAndHJpYW5nbGUnLCAwLjIyLCAwLCA2MjApO1xuICB9XG5cbiAgcHVibGljIHBsYXlNZXJnZShjb21ibyA9IDEpOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlID0gMzYwICsgTWF0aC5taW4oY29tYm8sIDYpICogNDU7XG4gICAgdGhpcy5wbGF5VG9uZShiYXNlLCAwLjE0LCAndHJpYW5nbGUnLCAwLjI2LCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKGJhc2UgKiAxLjI1LCAwLjE2LCAndHJpYW5nbGUnLCAwLjI0LCAwLjA2KTtcbiAgICB0aGlzLnBsYXlUb25lKGJhc2UgKiAxLjUsIDAuMiwgJ3NpbmUnLCAwLjIyLCAwLjEyKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSgyMTAsIDAuMTQsICdzYXd0b290aCcsIDAuMTgsIDAsIDE0MCk7XG4gICAgdGhpcy5wbGF5VG9uZSgxNjAsIDAuMTYsICdzYXd0b290aCcsIDAuMTYsIDAuMDksIDExNSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVdhcm5pbmcoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg3NDAsIDAuMDgsICdzcXVhcmUnLCAwLjExLCAwKTtcbiAgICB0aGlzLnBsYXlUb25lKDU4MCwgMC4xLCAnc3F1YXJlJywgMC4wOSwgMC4wOSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVN3aXBlVGljayhydW5MZW5ndGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGZyZXEgPSAzNDAgKyBNYXRoLm1pbihydW5MZW5ndGgsIDEwKSAqIDUyO1xuICAgIHRoaXMucGxheVRvbmUoZnJlcSwgMC4wNTUsICdzaW5lJywgMC4xNik7XG4gIH1cblxuICBwdWJsaWMgcGxheVJsZVBhY2socnVuTGVuZ3RoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBiYXNlID0gNDIwICsgTWF0aC5taW4ocnVuTGVuZ3RoLCA4KSAqIDMwO1xuICAgIHRoaXMucGxheVRvbmUoYmFzZSwgMC4xMSwgJ3RyaWFuZ2xlJywgMC4yNCwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZShiYXNlICogMS41LCAwLjE2LCAnc2luZScsIDAuMjIsIDAuMDU1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UHJvZ3Jlc3NGaWxsKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgbm90ZXMuZm9yRWFjaCgobiwgaSkgPT4ge1xuICAgICAgdGhpcy5wbGF5VG9uZShuLCAwLjIsICd0cmlhbmdsZScsIDAuMjQsIGkgKiAwLjA3NSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNyYXNoKCk6IHZvaWQge1xuICAgIHRoaXMucGxheVRvbmUoMzAwLCAwLjI1LCAnc2F3dG9vdGgnLCAwLjI1LCAwLCA4MCk7XG4gICAgdGhpcy5wbGF5VG9uZSgyMjAsIDAuMzUsICdzcXVhcmUnLCAwLjE4LCAwLjE1LCA1NSk7XG4gIH1cblxuICAvKipcbiAgICogUGxheXMgYSBsaXZlIG11c2ljYWwgcHJldmlldyBmaWx0ZXJlZCBhY2NvcmRpbmcgdG8gdGhlIE1QMyBiaXRyYXRlL3F1YWxpdHkgc2xpZGVyXG4gICAqIHNvIHN0dWRlbnRzIGNhbiBhY3R1YWxseSBoZWFyIGhpZ2gtZnJlcXVlbmN5IGxvc3MgJiBhcnRpZmFjdHMgYXQgbG93IGJpdHJhdGVzLlxuICAgKi9cbiAgcHVibGljIHBsYXlNcDNQcmV2aWV3KGJpdHJhdGVLYnBzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBzZnhHYWluID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgLy8gTWFwIDMyLi4zMjAga2JwcyAtPiA5MDAgSHogLi4gMTQwMDAgSHogY3V0b2ZmXG4gICAgY29uc3Qgbm9ybSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIChiaXRyYXRlS2JwcyAtIDMyKSAvICgzMjAgLSAzMikpKTtcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnZhbHVlID0gOTAwICsgTWF0aC5wb3cobm9ybSwgMS41KSAqIDEzMDAwO1xuICAgIGZpbHRlci5RLnZhbHVlID0gYml0cmF0ZUticHMgPCA5NiA/IDQuNSA6IDEuMDtcbiAgICBmaWx0ZXIuY29ubmVjdChzZnhHYWluKTtcblxuICAgIGNvbnN0IGNob3JkID0gWzI2MS42MywgMzI5LjYzLCAzOTIuMCwgNTIzLjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNob3JkLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIC8vIEFkZCBoYXJzaGVyIHdhdmVmb3JtIGF0IHZlcnkgbG93IGJpdHJhdGVzIHRvIHNpbXVsYXRlIGF1ZGlibGUgYXJ0aWZhY3RzXG4gICAgICBvc2MudHlwZSA9IGJpdHJhdGVLYnBzIDwgODAgPyAnc2F3dG9vdGgnIDogYml0cmF0ZUticHMgPCAxMjggPyAnc3F1YXJlJyA6ICd0cmlhbmdsZSc7XG4gICAgICBjb25zdCBkZXR1bmUgPSBiaXRyYXRlS2JwcyA8IDgwID8gKGkgJSAyID09PSAwID8gMTggOiAtMTgpIDogMDtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgbm93ICsgaSAqIDAuMDUpO1xuICAgICAgb3NjLmRldHVuZS5zZXRWYWx1ZUF0VGltZShkZXR1bmUsIG5vdyArIGkgKiAwLjA1KTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIGkgKiAwLjA1KTtcbiAgICAgIGcuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjExLCBub3cgKyBpICogMC4wNSArIDAuMDIpO1xuICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyBpICogMC4wNSArIDAuNDUpO1xuICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIG9zYy5zdGFydChub3cgKyBpICogMC4wNSk7XG4gICAgICBvc2Muc3RvcChub3cgKyBpICogMC4wNSArIDAuNDgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5zdG9wQmdtKCk7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFN0dWRpb1NvdW5kIH0gZnJvbSAnLi4vc291bmQnO1xuaW1wb3J0IHR5cGUgeyBTdGFnZUNvbnRleHQsIFN0YWdlQ29udHJvbGxlciB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIExldHRlckZyZXEge1xuICBjaGFyOiBzdHJpbmc7XG4gIGZyZXE6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIEh1ZmZtYW5GaWxlU3BlYyB7XG4gIGlkOiBzdHJpbmc7XG4gIGZpbGVuYW1lOiBzdHJpbmc7XG4gIHN1YnRpdGxlOiBzdHJpbmc7XG4gIHRpbWVkOiBib29sZWFuO1xuICBzY3JhbWJsZVJhdGU6IG51bWJlcjsgLy8gY29ycnVwdGlvbiAlIHBlciBzZWNvbmRcbiAgbGV0dGVyczogTGV0dGVyRnJlcVtdO1xufVxuXG5pbnRlcmZhY2UgVHJlZU5vZGUge1xuICBpZDogbnVtYmVyO1xuICBsYWJlbDogc3RyaW5nO1xuICBmcmVxOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGlzTGVhZjogYm9vbGVhbjtcbiAgbGVmdD86IFRyZWVOb2RlO1xuICByaWdodD86IFRyZWVOb2RlO1xuICBjb2RlOiBzdHJpbmc7XG4gIC8vIFZpc3VhbCBsYXlvdXQgY29vcmRpbmF0ZXMgKENTUyBwaXhlbHMgb24gY2FudmFzKVxuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdGFyZ2V0WDogbnVtYmVyO1xuICB0YXJnZXRZOiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBzaGFrZVRpbWVyOiBudW1iZXI7XG4gIHBvcFNjYWxlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRUZXh0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHRleHQ6IHN0cmluZztcbiAgY29sb3I6IHN0cmluZztcbiAgbGlmZTogbnVtYmVyO1xufVxuXG5jb25zdCBIVUZGTUFOX0ZJTEVTOiBIdWZmbWFuRmlsZVNwZWNbXSA9IFtcbiAge1xuICAgIGlkOiAnbm90ZXMnLFxuICAgIGZpbGVuYW1lOiAnTk9URVMuVFhUJyxcbiAgICBzdWJ0aXRsZTogJ1R1dG9yaWFsIEZpbGUgXHUyMDIyIDQgTGV0dGVycyBcdTIwMjIgQ2FsbSBNb2RlJyxcbiAgICB0aW1lZDogZmFsc2UsXG4gICAgc2NyYW1ibGVSYXRlOiAwLFxuICAgIGxldHRlcnM6IFtcbiAgICAgIHsgY2hhcjogJ0UnLCBmcmVxOiA0MCwgY29sb3I6ICcjMTBCOTgxJyB9LFxuICAgICAgeyBjaGFyOiAnVCcsIGZyZXE6IDI1LCBjb2xvcjogJyMwNkI2RDQnIH0sXG4gICAgICB7IGNoYXI6ICdBJywgZnJlcTogMjAsIGNvbG9yOiAnIzYzNjZGMScgfSxcbiAgICAgIHsgY2hhcjogJ1onLCBmcmVxOiAxNSwgY29sb3I6ICcjRjU5RTBCJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NoYXQnLFxuICAgIGZpbGVuYW1lOiAnQ0hBVF9MT0cuVFhUJyxcbiAgICBzdWJ0aXRsZTogJ0xpdmUgU3RyZWFtIFx1MjAyMiA1IExldHRlcnMgXHUyMDIyIFBhbmljIFNjcmFtYmxlIScsXG4gICAgdGltZWQ6IHRydWUsXG4gICAgc2NyYW1ibGVSYXRlOiA0LjIsXG4gICAgbGV0dGVyczogW1xuICAgICAgeyBjaGFyOiAnRScsIGZyZXE6IDM0LCBjb2xvcjogJyMxMEI5ODEnIH0sXG4gICAgICB7IGNoYXI6ICdBJywgZnJlcTogMjQsIGNvbG9yOiAnIzA2QjZENCcgfSxcbiAgICAgIHsgY2hhcjogJ1InLCBmcmVxOiAxOCwgY29sb3I6ICcjNjM2NkYxJyB9LFxuICAgICAgeyBjaGFyOiAnUycsIGZyZXE6IDE0LCBjb2xvcjogJyNGNTlFMEInIH0sXG4gICAgICB7IGNoYXI6ICdRJywgZnJlcTogMTAsIGNvbG9yOiAnI0VDNDg5OScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcmNoaXZlJyxcbiAgICBmaWxlbmFtZTogJ0FSQ0hJVkUuWklQJyxcbiAgICBzdWJ0aXRsZTogJ0ZpbmFsIFBhY2sgXHUyMDIyIDYgTGV0dGVycyBcdTIwMjIgSGlnaC1TcGVlZCBTY3JhbWJsZSEnLFxuICAgIHRpbWVkOiB0cnVlLFxuICAgIHNjcmFtYmxlUmF0ZTogNS4wLFxuICAgIGxldHRlcnM6IFtcbiAgICAgIHsgY2hhcjogJ0UnLCBmcmVxOiAzMCwgY29sb3I6ICcjMTBCOTgxJyB9LFxuICAgICAgeyBjaGFyOiAnVCcsIGZyZXE6IDIyLCBjb2xvcjogJyMwNkI2RDQnIH0sXG4gICAgICB7IGNoYXI6ICdOJywgZnJlcTogMTYsIGNvbG9yOiAnIzYzNjZGMScgfSxcbiAgICAgIHsgY2hhcjogJ08nLCBmcmVxOiAxMywgY29sb3I6ICcjRjU5RTBCJyB9LFxuICAgICAgeyBjaGFyOiAnTCcsIGZyZXE6IDExLCBjb2xvcjogJyNFQzQ4OTknIH0sXG4gICAgICB7IGNoYXI6ICdYJywgZnJlcTogOCwgY29sb3I6ICcjRjQzRjVFJyB9LFxuICAgIF0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY2xhc3MgSHVmZm1hblN0YWdlIGltcGxlbWVudHMgU3RhZ2VDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBjdHg6IFN0YWdlQ29udGV4dDtcbiAgcHJpdmF0ZSBzb3VuZDogU3R1ZGlvU291bmQ7XG4gIHByaXZhdGUgY29udGFpbmVyOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjMmQ6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgZmlsZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBuZXh0Tm9kZUlkID0gMTtcbiAgcHJpdmF0ZSByb290czogVHJlZU5vZGVbXSA9IFtdO1xuICBwcml2YXRlIGxlYXZlczogVHJlZU5vZGVbXSA9IFtdO1xuICBwcml2YXRlIHNlbGVjdGVkTm9kZUlkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnTm9kZUlkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnUG9pbnRlciA9IHsgeDogMCwgeTogMCwgYWN0aXZlOiBmYWxzZSB9O1xuICBwcml2YXRlIGhvdmVyTm9kZUlkOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGNvcnJ1cHRpb24gPSAwOyAvLyAwLi4xMDBcbiAgcHJpdmF0ZSBjb3JydXB0ZWRCbG9ja3M6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgd2FybmluZ0Nvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBtZXJnZUNvdW50ID0gMDtcbiAgcHJpdmF0ZSBmaWxlQ29tcGxldGVUaW1lciA9IDA7XG4gIHByaXZhdGUgY3Jhc2hlZCA9IGZhbHNlO1xuICBwcml2YXRlIHBhdXNlZEZvckNvbmNlcHQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGZsb2F0VGV4dHM6IEZsb2F0VGV4dFtdID0gW107XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSBmaWxlTGFiZWxFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzY3JhbWJsZUJhckVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNjcmFtYmxlRmlsbEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNjcmFtYmxlVGV4dEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNjcmFtYmxlQmxvY2tzRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdGFibGVCb2R5RWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2F2aW5nc0VsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG1lcmdlSGludEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgYm91bmRQb2ludGVyRG93biA9IChlOiBQb2ludGVyRXZlbnQpID0+IHRoaXMub25Qb2ludGVyRG93bihlKTtcbiAgcHJpdmF0ZSBib3VuZFBvaW50ZXJNb3ZlID0gKGU6IFBvaW50ZXJFdmVudCkgPT4gdGhpcy5vblBvaW50ZXJNb3ZlKGUpO1xuICBwcml2YXRlIGJvdW5kUG9pbnRlclVwID0gKGU6IFBvaW50ZXJFdmVudCkgPT4gdGhpcy5vblBvaW50ZXJVcChlKTtcblxuICBjb25zdHJ1Y3RvcihjdHg6IFN0YWdlQ29udGV4dCwgc291bmQ6IFN0dWRpb1NvdW5kKSB7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuICB9XG5cbiAgcHVibGljIG1vdW50KGNvbnRhaW5lcjogSFRNTEVsZW1lbnQpOiB2b2lkIHtcbiAgICB0aGlzLmNvbnRhaW5lciA9IGNvbnRhaW5lcjtcbiAgICB0aGlzLmZpbGVJbmRleCA9IDA7XG4gICAgdGhpcy5jcmFzaGVkID0gZmFsc2U7XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmZsb2F0VGV4dHMgPSBbXTtcblxuICAgIGNvbnRhaW5lci5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhZ2UtZ3JpZCBodWZmbWFuLWxheW91dFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwid29ya2JlbmNoLXBhbmVsXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWtpY2tlclwiPlNUQUdFIDEgXHUyMDIyIExPU1NMRVNTIFRFWFQgKFpJUCk8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLXRpdGxlXCIgaWQ9XCJodWZmLWZpbGUtdGl0bGVcIj5OT1RFUy5UWFQ8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWJhZGdlXCIgaWQ9XCJodWZmLWhpbnQtcGlsbFwiPk1lcmdlIDIgc21hbGxlc3Qgbm9kZXM8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY3JhbWJsZS1zdHJpcFwiIGlkPVwiaHVmZi1zY3JhbWJsZS1zdHJpcFwiIHN0eWxlPVwiZGlzcGxheTpub25lO1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjcmFtYmxlLXRvcFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNjcmFtYmxlLWxhYmVsXCI+Q09SUlVQVEVEIEJMT0NLIEJVRkZFUjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzY3JhbWJsZS1wY3RcIiBpZD1cImh1ZmYtc2NyYW1ibGUtcGN0XCI+MCU8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY3JhbWJsZS10cmFja1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2NyYW1ibGUtZmlsbFwiIGlkPVwiaHVmZi1zY3JhbWJsZS1maWxsXCI+PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY3JhbWJsZS1ibG9ja3NcIiBpZD1cImh1ZmYtc2NyYW1ibGUtYmxvY2tzXCI+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FudmFzLXdyYXBcIj5cbiAgICAgICAgICAgIDxjYW52YXMgaWQ9XCJodWZmLWNhbnZhc1wiIGNsYXNzPVwid29ya2JlbmNoLWNhbnZhc1wiPjwvY2FudmFzPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8YXNpZGUgY2xhc3M9XCJpbnNwZWN0b3ItcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW5zcGVjdG9yLXRpdGxlXCI+TElWRSBCSVQtQ09ERSBUQUJMRTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnNwZWN0b3Itc3ViXCI+U2hvcnRlciBjb2RlcyBmb3IgZnJlcXVlbnQgbGV0dGVycyA9IHNtYWxsZXIgZmlsZXMhPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvZGUtdGFibGVcIiBpZD1cImh1ZmYtY29kZS10YWJsZVwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzYXZpbmdzLWJveFwiIGlkPVwiaHVmZi1zYXZpbmdzLWJveFwiPjwvZGl2PlxuICAgICAgICA8L2FzaWRlPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuY2FudmFzID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNodWZmLWNhbnZhcycpO1xuICAgIHRoaXMuYzJkID0gdGhpcy5jYW52YXMgPyB0aGlzLmNhbnZhcy5nZXRDb250ZXh0KCcyZCcpIDogbnVsbDtcbiAgICB0aGlzLmZpbGVMYWJlbEVsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNodWZmLWZpbGUtdGl0bGUnKTtcbiAgICB0aGlzLnNjcmFtYmxlQmFyRWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2h1ZmYtc2NyYW1ibGUtc3RyaXAnKTtcbiAgICB0aGlzLnNjcmFtYmxlRmlsbEVsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNodWZmLXNjcmFtYmxlLWZpbGwnKTtcbiAgICB0aGlzLnNjcmFtYmxlVGV4dEVsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNodWZmLXNjcmFtYmxlLXBjdCcpO1xuICAgIHRoaXMuc2NyYW1ibGVCbG9ja3NFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjaHVmZi1zY3JhbWJsZS1ibG9ja3MnKTtcbiAgICB0aGlzLnRhYmxlQm9keUVsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNodWZmLWNvZGUtdGFibGUnKTtcbiAgICB0aGlzLnNhdmluZ3NFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjaHVmZi1zYXZpbmdzLWJveCcpO1xuICAgIHRoaXMubWVyZ2VIaW50RWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2h1ZmYtaGludC1waWxsJyk7XG5cbiAgICBpZiAodGhpcy5jYW52YXMpIHtcbiAgICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgdGhpcy5ib3VuZFBvaW50ZXJEb3duKTtcbiAgICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMuYm91bmRQb2ludGVyTW92ZSk7XG4gICAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5ib3VuZFBvaW50ZXJVcCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgICB0aGlzLmxvYWRGaWxlKDApO1xuXG4gICAgdGhpcy5wYXVzZWRGb3JDb25jZXB0ID0gdHJ1ZTtcbiAgICB0aGlzLmN0eC5zaG93Q29uY2VwdCgnaHVmZm1hbicsICgpID0+IHtcbiAgICAgIHRoaXMucGF1c2VkRm9yQ29uY2VwdCA9IGZhbHNlO1xuICAgICAgdGhpcy51cGRhdGVUdXRvcmlhbFRleHQoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bm1vdW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNhbnZhcykge1xuICAgICAgdGhpcy5jYW52YXMucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLmJvdW5kUG9pbnRlckRvd24pO1xuICAgIH1cbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCB0aGlzLmJvdW5kUG9pbnRlck1vdmUpO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCB0aGlzLmJvdW5kUG9pbnRlclVwKTtcbiAgICB0aGlzLmN0eC5zZXRUdXRvcmlhbEJhbm5lcihudWxsKTtcbiAgICB0aGlzLmNvbnRhaW5lciA9IG51bGw7XG4gICAgdGhpcy5jYW52YXMgPSBudWxsO1xuICAgIHRoaXMuYzJkID0gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZEZpbGUoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZmlsZUluZGV4ID0gaW5kZXg7XG4gICAgY29uc3Qgc3BlYyA9IEhVRkZNQU5fRklMRVNbaW5kZXhdO1xuICAgIHRoaXMubmV4dE5vZGVJZCA9IDE7XG4gICAgdGhpcy5yb290cyA9IFtdO1xuICAgIHRoaXMubGVhdmVzID0gW107XG4gICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgdGhpcy5kcmFnTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdQb2ludGVyLmFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuY29ycnVwdGlvbiA9IDA7XG4gICAgdGhpcy5jb3JydXB0ZWRCbG9ja3MgPSBbXTtcbiAgICB0aGlzLm1lcmdlQ291bnQgPSAwO1xuICAgIHRoaXMuZmlsZUNvbXBsZXRlVGltZXIgPSAwO1xuICAgIHRoaXMuY3Jhc2hlZCA9IGZhbHNlO1xuXG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHNwZWMubGV0dGVycykge1xuICAgICAgY29uc3Qgbm9kZTogVHJlZU5vZGUgPSB7XG4gICAgICAgIGlkOiB0aGlzLm5leHROb2RlSWQrKyxcbiAgICAgICAgbGFiZWw6IGl0ZW0uY2hhcixcbiAgICAgICAgZnJlcTogaXRlbS5mcmVxLFxuICAgICAgICBjb2xvcjogaXRlbS5jb2xvcixcbiAgICAgICAgaXNMZWFmOiB0cnVlLFxuICAgICAgICBjb2RlOiAnJyxcbiAgICAgICAgeDogMCxcbiAgICAgICAgeTogMCxcbiAgICAgICAgdGFyZ2V0WDogMCxcbiAgICAgICAgdGFyZ2V0WTogMCxcbiAgICAgICAgcmFkaXVzOiAzMCxcbiAgICAgICAgc2hha2VUaW1lcjogMCxcbiAgICAgICAgcG9wU2NhbGU6IDEuMjUsXG4gICAgICB9O1xuICAgICAgdGhpcy5yb290cy5wdXNoKG5vZGUpO1xuICAgICAgdGhpcy5sZWF2ZXMucHVzaChub2RlKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5maWxlTGFiZWxFbCkge1xuICAgICAgdGhpcy5maWxlTGFiZWxFbC50ZXh0Q29udGVudCA9IGAke3NwZWMuZmlsZW5hbWV9IFx1MjAxNCAke3NwZWMuc3VidGl0bGV9YDtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyYW1ibGVCYXJFbCkge1xuICAgICAgdGhpcy5zY3JhbWJsZUJhckVsLnN0eWxlLmRpc3BsYXkgPSBzcGVjLnRpbWVkID8gJ2Jsb2NrJyA6ICdub25lJztcbiAgICB9XG5cbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQodHJ1ZSk7XG4gICAgdGhpcy51cGRhdGVDb2RlVGFibGUoKTtcbiAgICB0aGlzLnVwZGF0ZVNjcmFtYmxlVWkoKTtcbiAgICB0aGlzLnVwZGF0ZVR1dG9yaWFsVGV4dCgpO1xuXG4gICAgY29uc3QgYmFzZVBjdCA9IE1hdGgucm91bmQoKGluZGV4IC8gSFVGRk1BTl9GSUxFUy5sZW5ndGgpICogMTAwKTtcbiAgICB0aGlzLmN0eC5zZXREb3dubG9hZFByb2dyZXNzKGJhc2VQY3QsIGBTdGFnZSAxOiBGaWxlICR7aW5kZXggKyAxfS8ke0hVRkZNQU5fRklMRVMubGVuZ3RofWApO1xuXG4gICAgaWYgKGluZGV4ID09PSAxKSB7XG4gICAgICB0aGlzLnBhdXNlZEZvckNvbmNlcHQgPSB0cnVlO1xuICAgICAgdGhpcy5jdHguc2hvd0NvbmNlcHQoJ3NjcmFtYmxlJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZEZvckNvbmNlcHQgPSBmYWxzZTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHV0b3JpYWxUZXh0KCk6IHZvaWQge1xuICAgIGNvbnN0IHNwZWMgPSBIVUZGTUFOX0ZJTEVTW3RoaXMuZmlsZUluZGV4XTtcbiAgICBpZiAoIXNwZWMpIHJldHVybjtcbiAgICBpZiAodGhpcy5yb290cy5sZW5ndGggPD0gMSkge1xuICAgICAgdGhpcy5jdHguc2V0VHV0b3JpYWxCYW5uZXIobnVsbCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmZpbGVJbmRleCA9PT0gMCkge1xuICAgICAgY29uc3QgcGFpciA9IHRoaXMuZ2V0TG93ZXN0VHdvUm9vdHMoKTtcbiAgICAgIGlmIChwYWlyKSB7XG4gICAgICAgIGNvbnN0IFthLCBiXSA9IHBhaXI7XG4gICAgICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICAgICAgY29uc3QgdmVyYiA9IGlzQ29hcnNlID8gJ1RhcCBvciBkcmFnJyA6ICdDbGljayBvciBkcmFnJztcbiAgICAgICAgdGhpcy5jdHguc2V0VHV0b3JpYWxCYW5uZXIoXG4gICAgICAgICAgYFR1dG9yaWFsIFN0ZXAgJHt0aGlzLm1lcmdlQ291bnQgKyAxfS8zOiAke3ZlcmJ9IHRoZSB0d28gbG93ZXN0LWZyZXF1ZW5jeSBub2RlcyAoJHthLmxhYmVsfSAke2EuZnJlcX0lICsgJHtiLmxhYmVsfSAke2IuZnJlcX0lKSB0byBtZXJnZSB0aGVtIWAsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY3R4LnNldFR1dG9yaWFsQmFubmVyKG51bGwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0TG93ZXN0VHdvUm9vdHMoKTogW1RyZWVOb2RlLCBUcmVlTm9kZV0gfCBudWxsIHtcbiAgICBpZiAodGhpcy5yb290cy5sZW5ndGggPCAyKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBzb3J0ZWQgPSBbLi4udGhpcy5yb290c10uc29ydCgoYSwgYikgPT4gYS5mcmVxIC0gYi5mcmVxIHx8IGEuaWQgLSBiLmlkKTtcbiAgICByZXR1cm4gW3NvcnRlZFswXSwgc29ydGVkWzFdXTtcbiAgfVxuXG4gIHByaXZhdGUgaXNWYWxpZExvd2VzdFBhaXIoYTogVHJlZU5vZGUsIGI6IFRyZWVOb2RlKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMucm9vdHMubGVuZ3RoIDwgMikgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHNvcnRlZCA9IFsuLi50aGlzLnJvb3RzXS5zb3J0KCh4LCB5KSA9PiB4LmZyZXEgLSB5LmZyZXEpO1xuICAgIGNvbnN0IHNlY29uZE1pbkZyZXEgPSBzb3J0ZWRbMV0uZnJlcTtcbiAgICAvLyBBbGxvdyB0aWUtYnJlYWtpbmcgd2hlbiBmcmVxdWVuY2llcyBhcmUgZXF1YWxcbiAgICBjb25zdCBzdW1NaW4gPSBzb3J0ZWRbMF0uZnJlcSArIHNvcnRlZFsxXS5mcmVxO1xuICAgIHJldHVybiBhLmZyZXEgPD0gc2Vjb25kTWluRnJlcSAmJiBiLmZyZXEgPD0gc2Vjb25kTWluRnJlcSAmJiBhLmZyZXEgKyBiLmZyZXEgPT09IHN1bU1pbjtcbiAgfVxuXG4gIHByaXZhdGUgYXNzaWduQ29kZXMobm9kZTogVHJlZU5vZGUsIHByZWZpeDogc3RyaW5nKTogdm9pZCB7XG4gICAgbm9kZS5jb2RlID0gcHJlZml4O1xuICAgIGlmIChub2RlLmxlZnQpIHRoaXMuYXNzaWduQ29kZXMobm9kZS5sZWZ0LCBwcmVmaXggKyAnMCcpO1xuICAgIGlmIChub2RlLnJpZ2h0KSB0aGlzLmFzc2lnbkNvZGVzKG5vZGUucmlnaHQsIHByZWZpeCArICcxJyk7XG4gIH1cblxuICBwcml2YXRlIGdldFN1YnRyZWVMZWF2ZXNDb3VudChub2RlOiBUcmVlTm9kZSk6IG51bWJlciB7XG4gICAgaWYgKG5vZGUuaXNMZWFmKSByZXR1cm4gMTtcbiAgICByZXR1cm4gKFxuICAgICAgKG5vZGUubGVmdCA/IHRoaXMuZ2V0U3VidHJlZUxlYXZlc0NvdW50KG5vZGUubGVmdCkgOiAwKSArXG4gICAgICAobm9kZS5yaWdodCA/IHRoaXMuZ2V0U3VidHJlZUxlYXZlc0NvdW50KG5vZGUucmlnaHQpIDogMClcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdWJ0cmVlSGVpZ2h0KG5vZGU6IFRyZWVOb2RlKTogbnVtYmVyIHtcbiAgICBpZiAobm9kZS5pc0xlYWYpIHJldHVybiAxO1xuICAgIHJldHVybiAoXG4gICAgICAxICtcbiAgICAgIE1hdGgubWF4KFxuICAgICAgICBub2RlLmxlZnQgPyB0aGlzLmdldFN1YnRyZWVIZWlnaHQobm9kZS5sZWZ0KSA6IDAsXG4gICAgICAgIG5vZGUucmlnaHQgPyB0aGlzLmdldFN1YnRyZWVIZWlnaHQobm9kZS5yaWdodCkgOiAwLFxuICAgICAgKVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVMYXlvdXQoc25hcCA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNhbnZhcykgcmV0dXJuO1xuICAgIGNvbnN0IHcgPSB0aGlzLmNhbnZhcy5jbGllbnRXaWR0aCB8fCA2MDA7XG4gICAgY29uc3QgaCA9IHRoaXMuY2FudmFzLmNsaWVudEhlaWdodCB8fCAzNjA7XG5cbiAgICAvLyBTb3J0IHJvb3RzIHNvIG1lcmdlZCBzdWJ0cmVlcyBzaXQgY2xlYW5seSBzaWRlLWJ5LXNpZGVcbiAgICBjb25zdCB0b3RhbExlYXZlcyA9IHRoaXMucm9vdHMucmVkdWNlKChhY2MsIHIpID0+IGFjYyArIHRoaXMuZ2V0U3VidHJlZUxlYXZlc0NvdW50KHIpLCAwKTtcbiAgICBjb25zdCBtYXhEZXB0aCA9IE1hdGgubWF4KDEsIC4uLnRoaXMucm9vdHMubWFwKChyKSA9PiB0aGlzLmdldFN1YnRyZWVIZWlnaHQocikpKTtcblxuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1heCgzNiwgTWF0aC5taW4oNjQsIHcgKiAwLjA4KSk7XG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDE4MCwgdyAtIHBhZFggKiAyKTtcbiAgICBjb25zdCB0b3BZID0gTWF0aC5tYXgoNDYsIE1hdGgubWluKDY0LCBoICogMC4xNCkpO1xuICAgIGNvbnN0IGJvdHRvbVkgPSBoIC0gTWF0aC5tYXgoNDQsIE1hdGgubWluKDU4LCBoICogMC4xNCkpO1xuICAgIGNvbnN0IGxldmVsR2FwID0gbWF4RGVwdGggPiAxID8gTWF0aC5taW4oODIsIChib3R0b21ZIC0gdG9wWSkgLyAobWF4RGVwdGggLSAxKSkgOiAwO1xuXG4gICAgY29uc3Qgbm9kZVJhZGl1cyA9IE1hdGgubWF4KDIyLCBNYXRoLm1pbigzMSwgdXNhYmxlVyAvICh0b3RhbExlYXZlcyAqIDIuNykpKTtcblxuICAgIGxldCBsZWFmQ3Vyc29yID0gMDtcbiAgICBjb25zdCBwbGFjZVN1YnRyZWUgPSAobm9kZTogVHJlZU5vZGUsIGRlcHRoOiBudW1iZXIsIHJvb3RNYXhEZXB0aDogbnVtYmVyKTogbnVtYmVyID0+IHtcbiAgICAgIG5vZGUucmFkaXVzID0gbm9kZVJhZGl1cztcbiAgICAgIC8vIFBsYWNlIHVubWVyZ2VkIHNpbmdsZSBsZWF2ZXMgYWxvbmcgdGhlIGJvdHRvbSByb3c7IG1lcmdlZCB0cmVlcyBncm93IHVwd2FyZCBmcm9tIGJvdHRvbVxuICAgICAgY29uc3QgeU9mZnNldEZyb21Cb3R0b20gPSAocm9vdE1heERlcHRoIC0gMSAtIGRlcHRoKSAqIGxldmVsR2FwO1xuICAgICAgY29uc3QgeSA9IGJvdHRvbVkgLSB5T2Zmc2V0RnJvbUJvdHRvbTtcblxuICAgICAgaWYgKG5vZGUuaXNMZWFmKSB7XG4gICAgICAgIGNvbnN0IHggPSBwYWRYICsgKChsZWFmQ3Vyc29yICsgMC41KSAvIE1hdGgubWF4KDEsIHRvdGFsTGVhdmVzKSkgKiB1c2FibGVXO1xuICAgICAgICBsZWFmQ3Vyc29yKys7XG4gICAgICAgIG5vZGUudGFyZ2V0WCA9IHg7XG4gICAgICAgIG5vZGUudGFyZ2V0WSA9IHk7XG4gICAgICAgIGlmIChzbmFwKSB7XG4gICAgICAgICAgbm9kZS54ID0geDtcbiAgICAgICAgICBub2RlLnkgPSB5O1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiB4O1xuICAgICAgfVxuXG4gICAgICBjb25zdCBseCA9IG5vZGUubGVmdCA/IHBsYWNlU3VidHJlZShub2RlLmxlZnQsIGRlcHRoICsgMSwgcm9vdE1heERlcHRoKSA6IHBhZFg7XG4gICAgICBjb25zdCByeCA9IG5vZGUucmlnaHQgPyBwbGFjZVN1YnRyZWUobm9kZS5yaWdodCwgZGVwdGggKyAxLCByb290TWF4RGVwdGgpIDogdyAtIHBhZFg7XG4gICAgICBjb25zdCB4ID0gKGx4ICsgcngpICogMC41O1xuICAgICAgbm9kZS50YXJnZXRYID0geDtcbiAgICAgIG5vZGUudGFyZ2V0WSA9IHk7XG4gICAgICBpZiAoc25hcCkge1xuICAgICAgICBub2RlLnggPSB4O1xuICAgICAgICBub2RlLnkgPSB5O1xuICAgICAgfVxuICAgICAgcmV0dXJuIHg7XG4gICAgfTtcblxuICAgIGZvciAoY29uc3Qgcm9vdCBvZiB0aGlzLnJvb3RzKSB7XG4gICAgICBjb25zdCBoU3ViID0gdGhpcy5nZXRTdWJ0cmVlSGVpZ2h0KHJvb3QpO1xuICAgICAgcGxhY2VTdWJ0cmVlKHJvb3QsIDAsIGhTdWIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJ5TWVyZ2Uobm9kZUE6IFRyZWVOb2RlLCBub2RlQjogVHJlZU5vZGUpOiB2b2lkIHtcbiAgICBpZiAobm9kZUEuaWQgPT09IG5vZGVCLmlkKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmlzVmFsaWRMb3dlc3RQYWlyKG5vZGVBLCBub2RlQikpIHtcbiAgICAgIG5vZGVBLnNoYWtlVGltZXIgPSAwLjQ7XG4gICAgICBub2RlQi5zaGFrZVRpbWVyID0gMC40O1xuICAgICAgdGhpcy5zb3VuZC5wbGF5RXJyb3IoKTtcbiAgICAgIGNvbnN0IHBhaXIgPSB0aGlzLmdldExvd2VzdFR3b1Jvb3RzKCk7XG4gICAgICBjb25zdCBoaW50ID0gcGFpclxuICAgICAgICA/IGBQaWNrIHRoZSB0d28gc21hbGxlc3QgcGVyY2VudGFnZXMgZmlyc3QgKCR7cGFpclswXS5sYWJlbH0gJHtwYWlyWzBdLmZyZXF9JSAmICR7cGFpclsxXS5sYWJlbH0gJHtwYWlyWzFdLmZyZXF9JSkhYFxuICAgICAgICA6ICdQaWNrIHRoZSB0d28gbG93ZXN0LWZyZXF1ZW5jeSBub2RlcyBmaXJzdCEnO1xuICAgICAgdGhpcy5jdHguc2hvd1RvYXN0KGhpbnQsICd3YXJuJyk7XG4gICAgICBpZiAoSFVGRk1BTl9GSUxFU1t0aGlzLmZpbGVJbmRleF0udGltZWQpIHtcbiAgICAgICAgdGhpcy5jb3JydXB0aW9uID0gTWF0aC5taW4oMTAwLCB0aGlzLmNvcnJ1cHRpb24gKyA2KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFB1dCBzbWFsbGVyIGZyZXF1ZW5jeSBvbiBsZWZ0ICgwKSwgbGFyZ2VyIG9uIHJpZ2h0ICgxKVxuICAgIGNvbnN0IFtsZWZ0LCByaWdodF0gPSBub2RlQS5mcmVxIDw9IG5vZGVCLmZyZXEgPyBbbm9kZUEsIG5vZGVCXSA6IFtub2RlQiwgbm9kZUFdO1xuICAgIGNvbnN0IHBhcmVudDogVHJlZU5vZGUgPSB7XG4gICAgICBpZDogdGhpcy5uZXh0Tm9kZUlkKyssXG4gICAgICBsYWJlbDogYCR7bGVmdC5sYWJlbH0rJHtyaWdodC5sYWJlbH1gLFxuICAgICAgZnJlcTogbGVmdC5mcmVxICsgcmlnaHQuZnJlcSxcbiAgICAgIGNvbG9yOiAnIzM4QkRGOCcsXG4gICAgICBpc0xlYWY6IGZhbHNlLFxuICAgICAgbGVmdCxcbiAgICAgIHJpZ2h0LFxuICAgICAgY29kZTogJycsXG4gICAgICB4OiAobGVmdC54ICsgcmlnaHQueCkgKiAwLjUsXG4gICAgICB5OiBNYXRoLm1pbihsZWZ0LnksIHJpZ2h0LnkpIC0gNDIsXG4gICAgICB0YXJnZXRYOiAobGVmdC54ICsgcmlnaHQueCkgKiAwLjUsXG4gICAgICB0YXJnZXRZOiBNYXRoLm1pbihsZWZ0LnksIHJpZ2h0LnkpIC0gNDIsXG4gICAgICByYWRpdXM6IGxlZnQucmFkaXVzLFxuICAgICAgc2hha2VUaW1lcjogMCxcbiAgICAgIHBvcFNjYWxlOiAxLjM1LFxuICAgIH07XG5cbiAgICB0aGlzLnJvb3RzID0gdGhpcy5yb290cy5maWx0ZXIoKHIpID0+IHIuaWQgIT09IGxlZnQuaWQgJiYgci5pZCAhPT0gcmlnaHQuaWQpO1xuICAgIHRoaXMucm9vdHMucHVzaChwYXJlbnQpO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMubWVyZ2VDb3VudCsrO1xuXG4gICAgLy8gQ2xlYXIgY29ycnVwdGVkIGJsb2NrcyBvbiBzdWNjZXNzZnVsIG1lcmdlIVxuICAgIGlmICh0aGlzLmNvcnJ1cHRpb24gPiAwKSB7XG4gICAgICB0aGlzLmNvcnJ1cHRpb24gPSBNYXRoLm1heCgwLCB0aGlzLmNvcnJ1cHRpb24gLSAyNik7XG4gICAgICB0aGlzLmNvcnJ1cHRlZEJsb2Nrcy5zcGxpY2UoMCwgMik7XG4gICAgfVxuXG4gICAgLy8gUmVjb21wdXRlIGJpdCBjb2RlcyBvbiBhbGwgY3VycmVudCByb290c1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJvb3RzKSB7XG4gICAgICB0aGlzLmFzc2lnbkNvZGVzKHIsICcnKTtcbiAgICB9XG5cbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQoZmFsc2UpO1xuICAgIHRoaXMudXBkYXRlQ29kZVRhYmxlKCk7XG4gICAgdGhpcy51cGRhdGVTY3JhbWJsZVVpKCk7XG4gICAgdGhpcy51cGRhdGVUdXRvcmlhbFRleHQoKTtcblxuICAgIHRoaXMuc291bmQucGxheU1lcmdlKHRoaXMubWVyZ2VDb3VudCk7XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHBhcmVudC50YXJnZXRYLCBwYXJlbnQudGFyZ2V0WSwgJyMxMEI5ODEnKTtcbiAgICB0aGlzLmZsb2F0VGV4dHMucHVzaCh7XG4gICAgICB4OiBwYXJlbnQudGFyZ2V0WCxcbiAgICAgIHk6IHBhcmVudC50YXJnZXRZIC0gMjAsXG4gICAgICB0ZXh0OiBgTWVyZ2VkICR7cGFyZW50LmZyZXF9JSFgLFxuICAgICAgY29sb3I6ICcjMzREMzk5JyxcbiAgICAgIGxpZmU6IDEuMCxcbiAgICB9KTtcbiAgICB0aGlzLmN0eC5hZGRTY29yZSgxMjAsIHBhcmVudC5mcmVxICogMik7XG5cbiAgICAvLyBDaGVjayBpZiB0cmVlIGlzIGNvbXBsZXRlICgxIHJvb3QgbGVmdClcbiAgICBpZiAodGhpcy5yb290cy5sZW5ndGggPT09IDEpIHtcbiAgICAgIHRoaXMub25GaWxlQ29tcGxldGUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uRmlsZUNvbXBsZXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNwZWMgPSBIVUZGTUFOX0ZJTEVTW3RoaXMuZmlsZUluZGV4XTtcbiAgICBjb25zdCBzdGF0cyA9IHRoaXMuY29tcHV0ZUNvbXByZXNzaW9uU3RhdHMoKTtcbiAgICB0aGlzLmN0eC5hZGRTY29yZSgzNTAsIE1hdGgucm91bmQoc3RhdHMuc2F2ZWRQY3QgKiAxMikpO1xuICAgIHRoaXMuc291bmQucGxheVByb2dyZXNzRmlsbCgpO1xuXG4gICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZCgoKHRoaXMuZmlsZUluZGV4ICsgMSkgLyBIVUZGTUFOX0ZJTEVTLmxlbmd0aCkgKiAxMDApO1xuICAgIHRoaXMuY3R4LnNldERvd25sb2FkUHJvZ3Jlc3MocGN0LCBgUGFja2VkICR7c3BlYy5maWxlbmFtZX0gKCR7c3RhdHMuc2F2ZWRQY3R9JSBzbWFsbGVyISlgKTtcbiAgICB0aGlzLmN0eC5zaG93VG9hc3QoXG4gICAgICBgJHtzcGVjLmZpbGVuYW1lfSBwYWNrZWQhIFNhdmVkICR7c3RhdHMuc2F2ZWRQY3R9JSBiaXRzICgke3N0YXRzLmF2Z0JpdHMudG9GaXhlZCgyKX0gYml0cy9jaGFyKS5gLFxuICAgICAgJ3N1Y2Nlc3MnLFxuICAgICk7XG4gICAgdGhpcy5maWxlQ29tcGxldGVUaW1lciA9IDEuNDU7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVDb21wcmVzc2lvblN0YXRzKCk6IHsgZml4ZWRCaXRzOiBudW1iZXI7IGF2Z0JpdHM6IG51bWJlcjsgc2F2ZWRQY3Q6IG51bWJlciB9IHtcbiAgICBjb25zdCBuID0gdGhpcy5sZWF2ZXMubGVuZ3RoO1xuICAgIGNvbnN0IGZpeGVkQml0cyA9IE1hdGgubWF4KDIsIE1hdGguY2VpbChNYXRoLmxvZzIobikpKTtcbiAgICBsZXQgdG90YWxGcmVxID0gMDtcbiAgICBsZXQgd2VpZ2h0ZWRCaXRzID0gMDtcbiAgICBmb3IgKGNvbnN0IGxlYWYgb2YgdGhpcy5sZWF2ZXMpIHtcbiAgICAgIHRvdGFsRnJlcSArPSBsZWFmLmZyZXE7XG4gICAgICBjb25zdCBsZW4gPSBsZWFmLmNvZGUubGVuZ3RoID4gMCA/IGxlYWYuY29kZS5sZW5ndGggOiBmaXhlZEJpdHM7XG4gICAgICB3ZWlnaHRlZEJpdHMgKz0gbGVhZi5mcmVxICogbGVuO1xuICAgIH1cbiAgICBjb25zdCBhdmdCaXRzID0gdG90YWxGcmVxID4gMCA/IHdlaWdodGVkQml0cyAvIHRvdGFsRnJlcSA6IGZpeGVkQml0cztcbiAgICBjb25zdCBzYXZlZFBjdCA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQoKChmaXhlZEJpdHMgLSBhdmdCaXRzKSAvIGZpeGVkQml0cykgKiAxMDApKTtcbiAgICByZXR1cm4geyBmaXhlZEJpdHMsIGF2Z0JpdHMsIHNhdmVkUGN0IH07XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNvZGVUYWJsZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGFibGVCb2R5RWwgfHwgIXRoaXMuc2F2aW5nc0VsKSByZXR1cm47XG4gICAgY29uc3Qgc29ydGVkID0gWy4uLnRoaXMubGVhdmVzXS5zb3J0KChhLCBiKSA9PiBiLmZyZXEgLSBhLmZyZXEpO1xuICAgIHRoaXMudGFibGVCb2R5RWwuaW5uZXJIVE1MID0gc29ydGVkXG4gICAgICAubWFwKChsZWFmKSA9PiB7XG4gICAgICAgIGNvbnN0IGNvZGVUZXh0ID0gbGVhZi5jb2RlIHx8ICdcdTIwMTQnO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjb2RlLXJvd1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjb2RlLWNoYXJcIiBzdHlsZT1cImJvcmRlci1jb2xvcjoke2xlYWYuY29sb3J9O2NvbG9yOiR7bGVhZi5jb2xvcn1cIj4ke2xlYWYubGFiZWx9PC9zcGFuPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvZGUtYmFyLXdyYXBcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNvZGUtYmFyLW1ldGFcIj5cbiAgICAgICAgICAgICAgICA8c3Bhbj4ke2xlYWYuZnJlcX0lPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY29kZS1iaXRzXCI+JHtjb2RlVGV4dH08L3NwYW4+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29kZS1iYXItdHJhY2tcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY29kZS1iYXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHtNYXRoLm1pbigxMDAsIGxlYWYuZnJlcSAqIDIuMil9JTtiYWNrZ3JvdW5kOiR7bGVhZi5jb2xvcn1cIj48L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBzdGF0cyA9IHRoaXMuY29tcHV0ZUNvbXByZXNzaW9uU3RhdHMoKTtcbiAgICB0aGlzLnNhdmluZ3NFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1wYWlyXCI+XG4gICAgICAgIDxzcGFuPkZpeGVkLVdpZHRoPC9zcGFuPlxuICAgICAgICA8c3Ryb25nPiR7c3RhdHMuZml4ZWRCaXRzLnRvRml4ZWQoMil9IGJpdHMvY2hhcjwvc3Ryb25nPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1wYWlyXCI+XG4gICAgICAgIDxzcGFuPkh1ZmZtYW4gVHJlZTwvc3Bhbj5cbiAgICAgICAgPHN0cm9uZyBjbGFzcz1cImFjY2VudC1ncmVlblwiPiR7c3RhdHMuYXZnQml0cy50b0ZpeGVkKDIpfSBiaXRzL2NoYXI8L3N0cm9uZz5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGFpciBoaWdobGlnaHRcIj5cbiAgICAgICAgPHNwYW4+U3BhY2UgU2F2ZWQ8L3NwYW4+XG4gICAgICAgIDxzdHJvbmcgY2xhc3M9XCJhY2NlbnQtZ3JlZW5cIj4ke3N0YXRzLnNhdmVkUGN0fSU8L3N0cm9uZz5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBpZiAodGhpcy5tZXJnZUhpbnRFbCkge1xuICAgICAgaWYgKHRoaXMucm9vdHMubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIHRoaXMubWVyZ2VIaW50RWwudGV4dENvbnRlbnQgPSAnVHJlZSBDb21wbGV0ZSEnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5tZXJnZUhpbnRFbC50ZXh0Q29udGVudCA9IGAke3RoaXMucm9vdHMubGVuZ3RofSBub2RlcyBsZWZ0IFx1MjAxNCBtZXJnZSAyIHNtYWxsZXN0YDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNjcmFtYmxlVWkoKTogdm9pZCB7XG4gICAgY29uc3Qgc3BlYyA9IEhVRkZNQU5fRklMRVNbdGhpcy5maWxlSW5kZXhdO1xuICAgIGlmICghc3BlYz8udGltZWQgfHwgIXRoaXMuc2NyYW1ibGVGaWxsRWwgfHwgIXRoaXMuc2NyYW1ibGVUZXh0RWwgfHwgIXRoaXMuc2NyYW1ibGVCbG9ja3NFbCkgcmV0dXJuO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCh0aGlzLmNvcnJ1cHRpb24pKTtcbiAgICB0aGlzLnNjcmFtYmxlRmlsbEVsLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuc2NyYW1ibGVGaWxsRWwuc3R5bGUuYmFja2dyb3VuZCA9XG4gICAgICBwY3QgPiA3NSA/ICcjRjQzRjVFJyA6IHBjdCA+IDQ1ID8gJyNGNTlFMEInIDogJyMwNkI2RDQnO1xuICAgIHRoaXMuc2NyYW1ibGVUZXh0RWwudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG5cbiAgICBjb25zdCB0YXJnZXRCbG9ja3MgPSBNYXRoLmZsb29yKHBjdCAvIDEyKTtcbiAgICB3aGlsZSAodGhpcy5jb3JydXB0ZWRCbG9ja3MubGVuZ3RoIDwgdGFyZ2V0QmxvY2tzKSB7XG4gICAgICBjb25zdCBoZXggPSBbJzB4QkFEJywgJzB4RVJSJywgJzB4RkY/JywgJzB4OUEhJywgJzB4Q09SJ11bdGhpcy5jb3JydXB0ZWRCbG9ja3MubGVuZ3RoICUgNV07XG4gICAgICB0aGlzLmNvcnJ1cHRlZEJsb2Nrcy5wdXNoKGhleCk7XG4gICAgfVxuICAgIHdoaWxlICh0aGlzLmNvcnJ1cHRlZEJsb2Nrcy5sZW5ndGggPiB0YXJnZXRCbG9ja3MpIHtcbiAgICAgIHRoaXMuY29ycnVwdGVkQmxvY2tzLnBvcCgpO1xuICAgIH1cbiAgICB0aGlzLnNjcmFtYmxlQmxvY2tzRWwuaW5uZXJIVE1MID1cbiAgICAgIHRoaXMuY29ycnVwdGVkQmxvY2tzLmxlbmd0aCA+IDBcbiAgICAgICAgPyB0aGlzLmNvcnJ1cHRlZEJsb2Nrcy5tYXAoKGIpID0+IGA8c3BhbiBjbGFzcz1cImNvcnJ1cHQtY2hpcFwiPiR7Yn08L3NwYW4+YCkuam9pbignJylcbiAgICAgICAgOiAnPHNwYW4gY2xhc3M9XCJjb3JydXB0LWNsZWFuXCI+QnVmZmVyIGNsZWFuIFx1MjAxNCBzdHJlYW0gbm9taW5hbDwvc3Bhbj4nO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTYgKyBNYXRoLnJhbmRvbSgpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNTUgKyBNYXRoLnJhbmRvbSgpICogOTA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBsaWZlOiAwLjU1LFxuICAgICAgICBtYXhMaWZlOiAwLjU1LFxuICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldENhbnZhc1BvaW50KGU6IFBvaW50ZXJFdmVudCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgaWYgKCF0aGlzLmNhbnZhcykgcmV0dXJuIHsgeDogMCwgeTogMCB9O1xuICAgIGNvbnN0IHJlY3QgPSB0aGlzLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICByZXR1cm4ge1xuICAgICAgeDogZS5jbGllbnRYIC0gcmVjdC5sZWZ0LFxuICAgICAgeTogZS5jbGllbnRZIC0gcmVjdC50b3AsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgaGl0VGVzdFJvb3QoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBUcmVlTm9kZSB8IG51bGwge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJvb3RzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yb290c1tpXTtcbiAgICAgIGNvbnN0IGR4ID0geCAtIHIueDtcbiAgICAgIGNvbnN0IGR5ID0geSAtIHIueTtcbiAgICAgIGNvbnN0IGhpdFIgPSByLnJhZGl1cyArIDEwOyAvLyBnZW5lcm91cyB0b3VjaCB0YXJnZXRcbiAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8PSBoaXRSICogaGl0UikgcmV0dXJuIHI7XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJEb3duKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNyYXNoZWQgfHwgdGhpcy5maWxlQ29tcGxldGVUaW1lciA+IDAgfHwgdGhpcy5wYXVzZWRGb3JDb25jZXB0KSByZXR1cm47XG4gICAgY29uc3QgcHQgPSB0aGlzLmdldENhbnZhc1BvaW50KGUpO1xuICAgIGNvbnN0IGhpdCA9IHRoaXMuaGl0VGVzdFJvb3QocHQueCwgcHQueSk7XG4gICAgaWYgKCFoaXQpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc291bmQucGxheVNlbGVjdCgpO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkTm9kZUlkICE9PSBudWxsICYmIHRoaXMuc2VsZWN0ZWROb2RlSWQgIT09IGhpdC5pZCkge1xuICAgICAgY29uc3QgcHJldiA9IHRoaXMucm9vdHMuZmluZCgocikgPT4gci5pZCA9PT0gdGhpcy5zZWxlY3RlZE5vZGVJZCk7XG4gICAgICBpZiAocHJldikge1xuICAgICAgICB0aGlzLnRyeU1lcmdlKHByZXYsIGhpdCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gaGl0LmlkO1xuICAgIHRoaXMuZHJhZ05vZGVJZCA9IGhpdC5pZDtcbiAgICB0aGlzLmRyYWdQb2ludGVyID0geyB4OiBwdC54LCB5OiBwdC55LCBhY3RpdmU6IHRydWUgfTtcbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyTW92ZShlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY2FudmFzKSByZXR1cm47XG4gICAgY29uc3QgcHQgPSB0aGlzLmdldENhbnZhc1BvaW50KGUpO1xuICAgIGNvbnN0IGhpdCA9IHRoaXMuaGl0VGVzdFJvb3QocHQueCwgcHQueSk7XG4gICAgdGhpcy5ob3Zlck5vZGVJZCA9IGhpdCA/IGhpdC5pZCA6IG51bGw7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuY3Vyc29yID0gaGl0ID8gJ3BvaW50ZXInIDogJ2RlZmF1bHQnO1xuXG4gICAgaWYgKHRoaXMuZHJhZ1BvaW50ZXIuYWN0aXZlKSB7XG4gICAgICB0aGlzLmRyYWdQb2ludGVyLnggPSBwdC54O1xuICAgICAgdGhpcy5kcmFnUG9pbnRlci55ID0gcHQueTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlclVwKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnUG9pbnRlci5hY3RpdmUgfHwgdGhpcy5kcmFnTm9kZUlkID09PSBudWxsKSByZXR1cm47XG4gICAgY29uc3QgcHQgPSB0aGlzLmdldENhbnZhc1BvaW50KGUpO1xuICAgIGNvbnN0IHNvdXJjZSA9IHRoaXMucm9vdHMuZmluZCgocikgPT4gci5pZCA9PT0gdGhpcy5kcmFnTm9kZUlkKTtcbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmhpdFRlc3RSb290KHB0LngsIHB0LnkpO1xuXG4gICAgdGhpcy5kcmFnUG9pbnRlci5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdOb2RlSWQgPSBudWxsO1xuXG4gICAgaWYgKHNvdXJjZSAmJiB0YXJnZXQgJiYgc291cmNlLmlkICE9PSB0YXJnZXQuaWQpIHtcbiAgICAgIHRoaXMudHJ5TWVyZ2Uoc291cmNlLCB0YXJnZXQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNhbnZhcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhcmVudCA9IHRoaXMuY2FudmFzLnBhcmVudEVsZW1lbnQ7XG4gICAgaWYgKCFwYXJlbnQpIHJldHVybjtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMjIwLCBwYXJlbnQuY2xpZW50V2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgxMjAsIHBhcmVudC5jbGllbnRIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKGggKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7d31weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7aH1weGA7XG4gICAgaWYgKHRoaXMuYzJkKSB7XG4gICAgICB0aGlzLmMyZC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuICAgIH1cbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQoZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuXG4gICAgaWYgKHRoaXMuZmlsZUNvbXBsZXRlVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmZpbGVDb21wbGV0ZVRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuZmlsZUNvbXBsZXRlVGltZXIgPD0gMCkge1xuICAgICAgICBpZiAodGhpcy5maWxlSW5kZXggKyAxIDwgSFVGRk1BTl9GSUxFUy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLmxvYWRGaWxlKHRoaXMuZmlsZUluZGV4ICsgMSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jdHgub25TdGFnZUNvbXBsZXRlKDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGFuaWMgc2NyYW1ibGUgcHJvZ3Jlc3Npb24gb24gdGltZWQgZmlsZXNcbiAgICBjb25zdCBzcGVjID0gSFVGRk1BTl9GSUxFU1t0aGlzLmZpbGVJbmRleF07XG4gICAgaWYgKHNwZWM/LnRpbWVkICYmICF0aGlzLmNyYXNoZWQgJiYgIXRoaXMucGF1c2VkRm9yQ29uY2VwdCAmJiB0aGlzLmZpbGVDb21wbGV0ZVRpbWVyIDw9IDAgJiYgdGhpcy5yb290cy5sZW5ndGggPiAxKSB7XG4gICAgICB0aGlzLmNvcnJ1cHRpb24gKz0gc3BlYy5zY3JhbWJsZVJhdGUgKiBkdDtcbiAgICAgIHRoaXMud2FybmluZ0Nvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy53YXJuaW5nQ29vbGRvd24gLSBkdCk7XG4gICAgICBpZiAodGhpcy5jb3JydXB0aW9uID4gNzIgJiYgdGhpcy53YXJuaW5nQ29vbGRvd24gPD0gMCkge1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlXYXJuaW5nKCk7XG4gICAgICAgIHRoaXMud2FybmluZ0Nvb2xkb3duID0gMS42O1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuY29ycnVwdGlvbiA+PSAxMDApIHtcbiAgICAgICAgdGhpcy5jb3JydXB0aW9uID0gMTAwO1xuICAgICAgICB0aGlzLmNyYXNoZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlDcmFzaCgpO1xuICAgICAgICB0aGlzLnVwZGF0ZVNjcmFtYmxlVWkoKTtcbiAgICAgICAgdGhpcy5jdHgub25TeXN0ZW1DcmFzaChcbiAgICAgICAgICBgVG9vIG1hbnkgdW5hc3NpZ25lZCBsZXR0ZXJzIHBpbGVkIHVwIGluICR7c3BlYy5maWxlbmFtZX0ncyBidWZmZXIhIE1lcmdlIHRoZSB0d28gbG93ZXN0LWZyZXF1ZW5jeSBub2RlcyBxdWlja2x5IHRvIGtlZXAgY29ycnVwdGVkIGJsb2NrcyBjbGVhcmVkLmAsXG4gICAgICAgICAgKCkgPT4gdGhpcy5sb2FkRmlsZSh0aGlzLmZpbGVJbmRleCksXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnVwZGF0ZVNjcmFtYmxlVWkoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbmltYXRlIG5vZGUgcG9zaXRpb25zICYgc3ByaW5nc1xuICAgIGNvbnN0IGxlcnBOb2RlID0gKG46IFRyZWVOb2RlKSA9PiB7XG4gICAgICBuLnggKz0gKG4udGFyZ2V0WCAtIG4ueCkgKiBNYXRoLm1pbigxLCBkdCAqIDEwKTtcbiAgICAgIG4ueSArPSAobi50YXJnZXRZIC0gbi55KSAqIE1hdGgubWluKDEsIGR0ICogMTApO1xuICAgICAgaWYgKG4uc2hha2VUaW1lciA+IDApIG4uc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIG4uc2hha2VUaW1lciAtIGR0KTtcbiAgICAgIGlmIChuLnBvcFNjYWxlID4gMSkgbi5wb3BTY2FsZSA9IE1hdGgubWF4KDEsIG4ucG9wU2NhbGUgLSBkdCAqIDIuMik7XG4gICAgICBpZiAobi5sZWZ0KSBsZXJwTm9kZShuLmxlZnQpO1xuICAgICAgaWYgKG4ucmlnaHQpIGxlcnBOb2RlKG4ucmlnaHQpO1xuICAgIH07XG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucm9vdHMpIGxlcnBOb2RlKHIpO1xuXG4gICAgLy8gVXBkYXRlIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5mbG9hdFRleHRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBmID0gdGhpcy5mbG9hdFRleHRzW2ldO1xuICAgICAgZi55IC09IDMyICogZHQ7XG4gICAgICBmLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAoZi5saWZlIDw9IDApIHRoaXMuZmxvYXRUZXh0cy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmMyZDtcbiAgICBjb25zdCBjYW52YXMgPSB0aGlzLmNhbnZhcztcbiAgICBpZiAoIWcgfHwgIWNhbnZhcykgcmV0dXJuO1xuICAgIGNvbnN0IHcgPSBjYW52YXMuY2xpZW50V2lkdGg7XG4gICAgY29uc3QgaCA9IGNhbnZhcy5jbGllbnRIZWlnaHQ7XG5cbiAgICAvLyBDbGVhbiBkYXJrLXNsYXRlIGJsdWVwcmludCBncmlkIGJhY2tncm91bmRcbiAgICBnLmZpbGxTdHlsZSA9ICcjMEYxNzJBJztcbiAgICBnLmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgZy5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuMDgpJztcbiAgICBnLmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3QgZ3JpZFN0ZXAgPSAyODtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHc7IHggKz0gZ3JpZFN0ZXApIHtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4LCAwKTtcbiAgICAgIGcubGluZVRvKHgsIGgpO1xuICAgICAgZy5zdHJva2UoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPCBoOyB5ICs9IGdyaWRTdGVwKSB7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oMCwgeSk7XG4gICAgICBnLmxpbmVUbyh3LCB5KTtcbiAgICAgIGcuc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gSGlnaGxpZ2h0IGxvd2VzdCB0d28gbm9kZXMgZHVyaW5nIHR1dG9yaWFsXG4gICAgY29uc3QgdHV0b3JpYWxQYWlyID0gdGhpcy5maWxlSW5kZXggPT09IDAgPyB0aGlzLmdldExvd2VzdFR3b1Jvb3RzKCkgOiBudWxsO1xuICAgIGNvbnN0IHR1dG9yaWFsSWRzID0gbmV3IFNldCh0dXRvcmlhbFBhaXIgPyBbdHV0b3JpYWxQYWlyWzBdLmlkLCB0dXRvcmlhbFBhaXJbMV0uaWRdIDogW10pO1xuXG4gICAgLy8gRHJhdyBlZGdlcyBmaXJzdFxuICAgIGNvbnN0IGRyYXdFZGdlcyA9IChub2RlOiBUcmVlTm9kZSkgPT4ge1xuICAgICAgaWYgKG5vZGUubGVmdCkge1xuICAgICAgICB0aGlzLmRyYXdFZGdlKGcsIG5vZGUsIG5vZGUubGVmdCwgJzAnLCAnIzA2QjZENCcpO1xuICAgICAgICBkcmF3RWRnZXMobm9kZS5sZWZ0KTtcbiAgICAgIH1cbiAgICAgIGlmIChub2RlLnJpZ2h0KSB7XG4gICAgICAgIHRoaXMuZHJhd0VkZ2UoZywgbm9kZSwgbm9kZS5yaWdodCwgJzEnLCAnIzEwQjk4MScpO1xuICAgICAgICBkcmF3RWRnZXMobm9kZS5yaWdodCk7XG4gICAgICB9XG4gICAgfTtcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yb290cykgZHJhd0VkZ2VzKHIpO1xuXG4gICAgLy8gRHJhdyBkcmFnIGNvbm5lY3RvciBsaW5lXG4gICAgaWYgKHRoaXMuZHJhZ1BvaW50ZXIuYWN0aXZlICYmIHRoaXMuZHJhZ05vZGVJZCAhPT0gbnVsbCkge1xuICAgICAgY29uc3Qgc3JjID0gdGhpcy5yb290cy5maW5kKChyKSA9PiByLmlkID09PSB0aGlzLmRyYWdOb2RlSWQpO1xuICAgICAgaWYgKHNyYykge1xuICAgICAgICBnLnNhdmUoKTtcbiAgICAgICAgZy5zdHJva2VTdHlsZSA9ICcjMzhCREY4JztcbiAgICAgICAgZy5saW5lV2lkdGggPSAzO1xuICAgICAgICBnLnNldExpbmVEYXNoKFs2LCA2XSk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKHNyYy54LCBzcmMueSk7XG4gICAgICAgIGcubGluZVRvKHRoaXMuZHJhZ1BvaW50ZXIueCwgdGhpcy5kcmFnUG9pbnRlci55KTtcbiAgICAgICAgZy5zdHJva2UoKTtcbiAgICAgICAgZy5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBub2Rlc1xuICAgIGNvbnN0IHJvb3RTZXQgPSBuZXcgU2V0KHRoaXMucm9vdHMubWFwKChyKSA9PiByLmlkKSk7XG4gICAgY29uc3QgZHJhd05vZGVzID0gKG5vZGU6IFRyZWVOb2RlKSA9PiB7XG4gICAgICBpZiAobm9kZS5sZWZ0KSBkcmF3Tm9kZXMobm9kZS5sZWZ0KTtcbiAgICAgIGlmIChub2RlLnJpZ2h0KSBkcmF3Tm9kZXMobm9kZS5yaWdodCk7XG5cbiAgICAgIGNvbnN0IGlzUm9vdCA9IHJvb3RTZXQuaGFzKG5vZGUuaWQpO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHRoaXMuc2VsZWN0ZWROb2RlSWQgPT09IG5vZGUuaWQ7XG4gICAgICBjb25zdCBpc0hvdmVyID0gdGhpcy5ob3Zlck5vZGVJZCA9PT0gbm9kZS5pZCAmJiBpc1Jvb3Q7XG4gICAgICBjb25zdCBpc1R1dG9yaWFsVGFyZ2V0ID0gdHV0b3JpYWxJZHMuaGFzKG5vZGUuaWQpICYmIGlzUm9vdCAmJiB0aGlzLnJvb3RzLmxlbmd0aCA+IDE7XG5cbiAgICAgIGNvbnN0IHNoYWtlWCA9IG5vZGUuc2hha2VUaW1lciA+IDAgPyBNYXRoLnNpbihub2RlLnNoYWtlVGltZXIgKiA0NSkgKiA2IDogMDtcbiAgICAgIGNvbnN0IG54ID0gbm9kZS54ICsgc2hha2VYO1xuICAgICAgY29uc3QgbnkgPSBub2RlLnk7XG4gICAgICBjb25zdCByID0gbm9kZS5yYWRpdXMgKiBub2RlLnBvcFNjYWxlO1xuXG4gICAgICAvLyBQdWxzaW5nIHJpbmcgZm9yIHR1dG9yaWFsIHRhcmdldHMgb3Igc2VsZWN0ZWQgbm9kZVxuICAgICAgaWYgKGlzVHV0b3JpYWxUYXJnZXQgfHwgaXNTZWxlY3RlZCkge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLnRpbWUgKiA1LjUpICogMC4xO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLmFyYyhueCwgbnksIChyICsgNykgKiBwdWxzZSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBnLnN0cm9rZVN0eWxlID0gaXNTZWxlY3RlZCA/ICcjMzhCREY4JyA6ICcjMTBCOTgxJztcbiAgICAgICAgZy5saW5lV2lkdGggPSAzO1xuICAgICAgICBnLnN0cm9rZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBOb2RlIGZpbGxcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLmFyYyhueCwgbnksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGcuZmlsbFN0eWxlID0gbm9kZS5pc0xlYWYgPyAnIzFFMjkzQicgOiAnIzBFMjQzOSc7XG4gICAgICBnLmZpbGwoKTtcbiAgICAgIGcubGluZVdpZHRoID0gaXNTZWxlY3RlZCB8fCBpc0hvdmVyID8gMy41IDogMi41O1xuICAgICAgZy5zdHJva2VTdHlsZSA9IGlzU2VsZWN0ZWQgPyAnIzM4QkRGOCcgOiBub2RlLmNvbG9yO1xuICAgICAgZy5zdHJva2UoKTtcblxuICAgICAgLy8gUHJpbWFyeSBsYWJlbFxuICAgICAgZy5maWxsU3R5bGUgPSAnI0Y4RkFGQyc7XG4gICAgICBnLnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgZy50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGlmIChub2RlLmlzTGVhZikge1xuICAgICAgICBnLmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZChyICogMC42Mil9cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZmA7XG4gICAgICAgIGcuZmlsbFRleHQobm9kZS5sYWJlbCwgbngsIG55IC0gciAqIDAuMjIpO1xuICAgICAgICBnLmZvbnQgPSBgNzAwICR7TWF0aC5yb3VuZChyICogMC40Mil9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICAgIGcuZmlsbFN0eWxlID0gbm9kZS5jb2xvcjtcbiAgICAgICAgZy5maWxsVGV4dChgJHtub2RlLmZyZXF9JWAsIG54LCBueSArIHIgKiAwLjM0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGcuZm9udCA9IGA3MDAgJHtNYXRoLnJvdW5kKHIgKiAwLjU0KX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgICAgZy5maWxsU3R5bGUgPSAnIzM4QkRGOCc7XG4gICAgICAgIGcuZmlsbFRleHQoYCR7bm9kZS5mcmVxfSVgLCBueCwgbnkpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yb290cykgZHJhd05vZGVzKHIpO1xuXG4gICAgLy8gUGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBnLmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMCwgcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGcuZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLmFyYyhwLngsIHAueSwgcC5zaXplLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBnLmZpbGwoKTtcbiAgICB9XG4gICAgZy5nbG9iYWxBbHBoYSA9IDE7XG5cbiAgICAvLyBGbG9hdGluZyBmZWVkYmFjayB0ZXh0XG4gICAgZm9yIChjb25zdCBmIG9mIHRoaXMuZmxvYXRUZXh0cykge1xuICAgICAgZy5nbG9iYWxBbHBoYSA9IE1hdGgubWF4KDAsIGYubGlmZSk7XG4gICAgICBnLmZvbnQgPSAnNzAwIDE1cHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBnLmZpbGxTdHlsZSA9IGYuY29sb3I7XG4gICAgICBnLnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgZy5maWxsVGV4dChmLnRleHQsIGYueCwgZi55KTtcbiAgICB9XG4gICAgZy5nbG9iYWxBbHBoYSA9IDE7XG4gIH1cblxuICBwcml2YXRlIGRyYXdFZGdlKFxuICAgIGc6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBwYXJlbnQ6IFRyZWVOb2RlLFxuICAgIGNoaWxkOiBUcmVlTm9kZSxcbiAgICBiaXQ6ICcwJyB8ICcxJyxcbiAgICBjb2xvcjogc3RyaW5nLFxuICApOiB2b2lkIHtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHBhcmVudC54LCBwYXJlbnQueSk7XG4gICAgZy5saW5lVG8oY2hpbGQueCwgY2hpbGQueSk7XG4gICAgZy5zdHJva2VTdHlsZSA9ICdyZ2JhKDE0OCwgMTYzLCAxODQsIDAuNDUpJztcbiAgICBnLmxpbmVXaWR0aCA9IDIuNTtcbiAgICBnLnN0cm9rZSgpO1xuXG4gICAgY29uc3QgbXggPSAocGFyZW50LnggKyBjaGlsZC54KSAqIDAuNTtcbiAgICBjb25zdCBteSA9IChwYXJlbnQueSArIGNoaWxkLnkpICogMC41O1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmMobXgsIG15LCAxMSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGcuZmlsbFN0eWxlID0gJyMwRjE3MkEnO1xuICAgIGcuZmlsbCgpO1xuICAgIGcuc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBnLmxpbmVXaWR0aCA9IDI7XG4gICAgZy5zdHJva2UoKTtcblxuICAgIGcuZmlsbFN0eWxlID0gY29sb3I7XG4gICAgZy5mb250ID0gJzcwMCAxMnB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGcudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgZy50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBnLmZpbGxUZXh0KGJpdCwgbXgsIG15ICsgMC41KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0dXNTdW1tYXJ5KCk6IFJlY29yZDxzdHJpbmcsIHVua25vd24+IHtcbiAgICByZXR1cm4ge1xuICAgICAgZmlsZTogSFVGRk1BTl9GSUxFU1t0aGlzLmZpbGVJbmRleF0/LmZpbGVuYW1lLFxuICAgICAgZmlsZUluZGV4OiB0aGlzLmZpbGVJbmRleCxcbiAgICAgIGFjdGl2ZVJvb3RzOiB0aGlzLnJvb3RzLmxlbmd0aCxcbiAgICAgIGNvcnJ1cHRpb246IE1hdGgucm91bmQodGhpcy5jb3JydXB0aW9uKSxcbiAgICAgIGNyYXNoZWQ6IHRoaXMuY3Jhc2hlZCxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBTdHVkaW9Tb3VuZCB9IGZyb20gJy4uL3NvdW5kJztcbmltcG9ydCB0eXBlIHsgU3RhZ2VDb250ZXh0LCBTdGFnZUNvbnRyb2xsZXIgfSBmcm9tICcuLi90eXBlcyc7XG5cbnR5cGUgTG9zc3lNb2RlID0gJ2pwZWcnIHwgJ21wMyc7XG5cbmV4cG9ydCBjbGFzcyBMb3NzeVN0YWdlIGltcGxlbWVudHMgU3RhZ2VDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBjdHg6IFN0YWdlQ29udGV4dDtcbiAgcHJpdmF0ZSBzb3VuZDogU3R1ZGlvU291bmQ7XG4gIHByaXZhdGUgY29udGFpbmVyOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjMmQ6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgbW9kZTogTG9zc3lNb2RlID0gJ2pwZWcnO1xuICBwcml2YXRlIGpwZWdRdWFsaXR5ID0gODg7IC8vIDEwLi4xMDBcbiAgcHJpdmF0ZSBtcDNCaXRyYXRlID0gMjU2OyAvLyAzMi4uMzIwIGticHNcbiAgcHJpdmF0ZSBzY2FuUHJvZ3Jlc3MgPSAtMTsgLy8gMC4uMSB3aGlsZSB0ZXN0aW5nXG4gIHByaXZhdGUgc2NhblBhc3NlZCA9IGZhbHNlO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIC8vIE9mZnNjcmVlbiBjcmlzcCBzb3VyY2Ugc2NlbmUgZm9yIEpQRUcgcXVhbnRpemF0aW9uXG4gIHByaXZhdGUgc291cmNlQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBzb3VyY2VDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCB8IG51bGw7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSB0aXRsZUVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJhZGdlRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2xpZGVyRWw6IEhUTUxJbnB1dEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzbGlkZXJMYWJlbEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNsaWRlclZhbEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNpemVWYWxFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzaXplU3RhdHVzRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYXJ0aWZhY3RWYWxFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhcnRpZmFjdFN0YXR1c0VsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHByZXZpZXdBdWRpb0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB0ZXN0UGFja0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmZWVkYmFja0VsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGN0eDogU3RhZ2VDb250ZXh0LCBzb3VuZDogU3R1ZGlvU291bmQpIHtcbiAgICB0aGlzLmN0eCA9IGN0eDtcbiAgICB0aGlzLnNvdW5kID0gc291bmQ7XG4gICAgdGhpcy5zb3VyY2VDYW52YXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdjYW52YXMnKTtcbiAgICB0aGlzLnNvdXJjZUNhbnZhcy53aWR0aCA9IDI1NjtcbiAgICB0aGlzLnNvdXJjZUNhbnZhcy5oZWlnaHQgPSAxNjA7XG4gICAgdGhpcy5zb3VyY2VDdHggPSB0aGlzLnNvdXJjZUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIHRoaXMucGFpbnRDb2FzdGFsU291cmNlKCk7XG4gIH1cblxuICBwcml2YXRlIHBhaW50Q29hc3RhbFNvdXJjZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zb3VyY2VDdHg7XG4gICAgaWYgKCFnKSByZXR1cm47XG4gICAgY29uc3QgdyA9IHRoaXMuc291cmNlQ2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNvdXJjZUNhbnZhcy5oZWlnaHQ7XG5cbiAgICAvLyBXYXJtIHN1bnNldCBza3kgZ3JhZGllbnRcbiAgICBjb25zdCBza3kgPSBnLmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGggKiAwLjY1KTtcbiAgICBza3kuYWRkQ29sb3JTdG9wKDAsICcjMUUzQThBJyk7XG4gICAgc2t5LmFkZENvbG9yU3RvcCgwLjUsICcjNjM2NkYxJyk7XG4gICAgc2t5LmFkZENvbG9yU3RvcCgwLjg1LCAnI0ZCNzE4NScpO1xuICAgIHNreS5hZGRDb2xvclN0b3AoMSwgJyNGQkJGMjQnKTtcbiAgICBnLmZpbGxTdHlsZSA9IHNreTtcbiAgICBnLmZpbGxSZWN0KDAsIDAsIHcsIGggKiAwLjY1KTtcblxuICAgIC8vIFN1blxuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5hcmModyAqIDAuMzQsIGggKiAwLjQ0LCAyNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGcuZmlsbFN0eWxlID0gJyNGRUYwOEEnO1xuICAgIGcuZmlsbCgpO1xuXG4gICAgLy8gU29mdCBjbG91ZHNcbiAgICBnLmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuODUpJztcbiAgICBjb25zdCBkcmF3Q2xvdWQgPSAoY3g6IG51bWJlciwgY3k6IG51bWJlciwgczogbnVtYmVyKSA9PiB7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5hcmMoY3gsIGN5LCAxMCAqIHMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGcuYXJjKGN4ICsgMTIgKiBzLCBjeSAtIDMgKiBzLCAxMiAqIHMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGcuYXJjKGN4ICsgMjQgKiBzLCBjeSwgOSAqIHMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGcuZmlsbCgpO1xuICAgIH07XG4gICAgZHJhd0Nsb3VkKDM2LCAzMiwgMS4wKTtcbiAgICBkcmF3Q2xvdWQoMTY1LCAyOCwgMS4xNSk7XG5cbiAgICAvLyBPY2VhblxuICAgIGNvbnN0IHNlYSA9IGcuY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgaCAqIDAuNjIsIDAsIGgpO1xuICAgIHNlYS5hZGRDb2xvclN0b3AoMCwgJyMwMjg0QzcnKTtcbiAgICBzZWEuYWRkQ29sb3JTdG9wKDEsICcjMEYxNzJBJyk7XG4gICAgZy5maWxsU3R5bGUgPSBzZWE7XG4gICAgZy5maWxsUmVjdCgwLCBoICogMC42MiwgdywgaCAqIDAuMzgpO1xuXG4gICAgLy8gU3VuIHJlZmxlY3Rpb24gcmlwcGxlc1xuICAgIGcuZmlsbFN0eWxlID0gJ3JnYmEoMjU0LCAyNDAsIDEzOCwgMC42NSknO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBnLmZpbGxSZWN0KHcgKiAwLjM0IC0gKDE4IC0gaSAqIDIpLCBoICogMC42NiArIGkgKiA3LCAzNiAtIGkgKiA0LCAzKTtcbiAgICB9XG5cbiAgICAvLyBDbGlmZiAmIExpZ2h0aG91c2Ugb24gcmlnaHRcbiAgICBnLmZpbGxTdHlsZSA9ICcjMDY1RjQ2JztcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHcgKiAwLjYyLCBoKTtcbiAgICBnLmxpbmVUbyh3ICogMC43MiwgaCAqIDAuNTYpO1xuICAgIGcubGluZVRvKHcsIGggKiAwLjYyKTtcbiAgICBnLmxpbmVUbyh3LCBoKTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbCgpO1xuXG4gICAgLy8gTGlnaHRob3VzZSB0b3dlclxuICAgIGNvbnN0IGx4ID0gdyAqIDAuNzc7XG4gICAgY29uc3QgbHkgPSBoICogMC4yNDtcbiAgICBnLmZpbGxTdHlsZSA9ICcjRjhGQUZDJztcbiAgICBnLmZpbGxSZWN0KGx4LCBseSwgMTYsIDU0KTtcbiAgICBnLmZpbGxTdHlsZSA9ICcjRTExRDQ4JztcbiAgICBnLmZpbGxSZWN0KGx4LCBseSArIDEwLCAxNiwgMTApO1xuICAgIGcuZmlsbFJlY3QobHgsIGx5ICsgMzAsIDE2LCAxMCk7XG4gICAgZy5maWxsU3R5bGUgPSAnIzBGMTcyQSc7XG4gICAgZy5maWxsUmVjdChseCAtIDIsIGx5IC0gNSwgMjAsIDYpO1xuICAgIGcuZmlsbFN0eWxlID0gJyNGREUwNDcnO1xuICAgIGcuZmlsbFJlY3QobHggKyAzLCBseSAtIDEzLCAxMCwgOCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhseCAtIDIsIGx5IC0gMTMpO1xuICAgIGcubGluZVRvKGx4ICsgOCwgbHkgLSAyMik7XG4gICAgZy5saW5lVG8obHggKyAxOCwgbHkgLSAxMyk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxTdHlsZSA9ICcjRTExRDQ4JztcbiAgICBnLmZpbGwoKTtcbiAgfVxuXG4gIHB1YmxpYyBtb3VudChjb250YWluZXI6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgdGhpcy5jb250YWluZXIgPSBjb250YWluZXI7XG4gICAgdGhpcy5tb2RlID0gJ2pwZWcnO1xuICAgIHRoaXMuanBlZ1F1YWxpdHkgPSA4ODtcbiAgICB0aGlzLm1wM0JpdHJhdGUgPSAyNTY7XG4gICAgdGhpcy5zY2FuUHJvZ3Jlc3MgPSAtMTtcblxuICAgIGNvbnRhaW5lci5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwic3RhZ2UtZ3JpZCBsb3NzeS1sYXlvdXRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIndvcmtiZW5jaC1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1raWNrZXJcIiBpZD1cImxvc3N5LWtpY2tlclwiPlNUQUdFIDNBIFx1MjAyMiBMT1NTWSBJTUFHRSAoSlBFRyk8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLXRpdGxlXCIgaWQ9XCJsb3NzeS10aXRsZVwiPkNPQVNUQUxfU1VOU0VULkpQRzwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtYmFkZ2VcIiBpZD1cImxvc3N5LWJhZGdlXCI+SGl0IEJhbmR3aWR0aCArIEtlZXAgQ3Jpc3A8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYW52YXMtd3JhcFwiPlxuICAgICAgICAgICAgPGNhbnZhcyBpZD1cImxvc3N5LWNhbnZhc1wiIGNsYXNzPVwid29ya2JlbmNoLWNhbnZhc1wiPjwvY2FudmFzPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8YXNpZGUgY2xhc3M9XCJpbnNwZWN0b3ItcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaW5zcGVjdG9yLXRpdGxlXCI+UVVBTElUWSAmYW1wOyBCQU5EV0lEVEggRElBTDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItZ3JvdXBcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbGlkZXItdG9wXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGlkPVwibG9zc3ktc2xpZGVyLWxhYmVsXCI+SlBFRyBRdWFsaXR5PC9zcGFuPlxuICAgICAgICAgICAgICA8c3Ryb25nIGlkPVwibG9zc3ktc2xpZGVyLXZhbFwiIGNsYXNzPVwiYWNjZW50LWN5YW5cIj44OCU8L3N0cm9uZz5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIGlkPVwibG9zc3ktc2xpZGVyXCIgY2xhc3M9XCJzdHVkaW8tc2xpZGVyXCIgbWluPVwiMTBcIiBtYXg9XCIxMDBcIiBzdGVwPVwiMlwiIHZhbHVlPVwiODhcIiAvPlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1yb3dcIj5cbiAgICAgICAgICAgICAgPHNwYW4+RmlsZSBTaXplPC9zcGFuPlxuICAgICAgICAgICAgICA8c3Ryb25nIGlkPVwibG9zc3ktc2l6ZS12YWxcIj4xODIgS0I8L3N0cm9uZz5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1ldGVyLXN0YXR1c1wiIGlkPVwibG9zc3ktc2l6ZS1zdGF0dXNcIj5UYXJnZXQ6IFx1MjI2NCAxMjAgS0I8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtZXRlci1jYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItcm93XCI+XG4gICAgICAgICAgICAgIDxzcGFuIGlkPVwibG9zc3ktYXJ0LWxhYmVsXCI+VmlzdWFsIEFydGlmYWN0czwvc3Bhbj5cbiAgICAgICAgICAgICAgPHN0cm9uZyBpZD1cImxvc3N5LWFydC12YWxcIj42JTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWV0ZXItc3RhdHVzXCIgaWQ9XCJsb3NzeS1hcnQtc3RhdHVzXCI+S2VlcCBcdTIyNjQgMzIlIChJbnZpc2libGUpPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibG9zc3ktZmVlZGJhY2tcIiBpZD1cImxvc3N5LWZlZWRiYWNrXCI+XG4gICAgICAgICAgICBMb3dlciBxdWFsaXR5IHRvIHNocmluayBmaWxlIHNpemUgd2l0aG91dCBjcmVhdGluZyBibG9ja3kgc3F1YXJlcyFcbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJsb3NzeS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBpZD1cImxvc3N5LXByZXZpZXctYXVkaW9cIiBzdHlsZT1cImRpc3BsYXk6bm9uZTtcIj5cbiAgICAgICAgICAgICAgUGxheSBBdWRpbyBQcmV2aWV3XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBpZD1cImxvc3N5LXRlc3QtcGFja1wiPlxuICAgICAgICAgICAgICBUZXN0ICZhbXA7IFBhY2tcbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2FzaWRlPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuY2FudmFzID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNsb3NzeS1jYW52YXMnKTtcbiAgICB0aGlzLmMyZCA9IHRoaXMuY2FudmFzID8gdGhpcy5jYW52YXMuZ2V0Q29udGV4dCgnMmQnKSA6IG51bGw7XG4gICAgdGhpcy50aXRsZUVsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNsb3NzeS10aXRsZScpO1xuICAgIHRoaXMuYmFkZ2VFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjbG9zc3ktYmFkZ2UnKTtcbiAgICB0aGlzLnNsaWRlckVsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNsb3NzeS1zbGlkZXInKTtcbiAgICB0aGlzLnNsaWRlckxhYmVsRWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2xvc3N5LXNsaWRlci1sYWJlbCcpO1xuICAgIHRoaXMuc2xpZGVyVmFsRWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2xvc3N5LXNsaWRlci12YWwnKTtcbiAgICB0aGlzLnNpemVWYWxFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjbG9zc3ktc2l6ZS12YWwnKTtcbiAgICB0aGlzLnNpemVTdGF0dXNFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjbG9zc3ktc2l6ZS1zdGF0dXMnKTtcbiAgICB0aGlzLmFydGlmYWN0VmFsRWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2xvc3N5LWFydC12YWwnKTtcbiAgICB0aGlzLmFydGlmYWN0U3RhdHVzRWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2xvc3N5LWFydC1zdGF0dXMnKTtcbiAgICB0aGlzLnByZXZpZXdBdWRpb0J0biA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjbG9zc3ktcHJldmlldy1hdWRpbycpO1xuICAgIHRoaXMudGVzdFBhY2tCdG4gPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignI2xvc3N5LXRlc3QtcGFjaycpO1xuICAgIHRoaXMuZmVlZGJhY2tFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjbG9zc3ktZmVlZGJhY2snKTtcblxuICAgIHRoaXMuc2xpZGVyRWw/LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgY29uc3QgdmFsID0gTnVtYmVyKHRoaXMuc2xpZGVyRWw/LnZhbHVlIHx8IDUwKTtcbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdqcGVnJykge1xuICAgICAgICB0aGlzLmpwZWdRdWFsaXR5ID0gdmFsO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5tcDNCaXRyYXRlID0gdmFsO1xuICAgICAgfVxuICAgICAgdGhpcy51cGRhdGVNZXRyaWNzVWkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucHJldmlld0F1ZGlvQnRuPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheU1wM1ByZXZpZXcodGhpcy5tcDNCaXRyYXRlKTtcbiAgICB9KTtcblxuICAgIHRoaXMudGVzdFBhY2tCdG4/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5vblRlc3RBbmRQYWNrKCkpO1xuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgICB0aGlzLnNldHVwTW9kZSgnanBlZycpO1xuICB9XG5cbiAgcHVibGljIHVubW91bnQoKTogdm9pZCB7XG4gICAgdGhpcy5jdHguc2V0VHV0b3JpYWxCYW5uZXIobnVsbCk7XG4gICAgdGhpcy5jb250YWluZXIgPSBudWxsO1xuICAgIHRoaXMuY2FudmFzID0gbnVsbDtcbiAgICB0aGlzLmMyZCA9IG51bGw7XG4gIH1cblxuICBwcml2YXRlIHNldHVwTW9kZShtb2RlOiBMb3NzeU1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGUgPSBtb2RlO1xuICAgIHRoaXMuc2NhblByb2dyZXNzID0gLTE7XG4gICAgY29uc3Qga2lja2VyID0gdGhpcy5jb250YWluZXI/LnF1ZXJ5U2VsZWN0b3IoJyNsb3NzeS1raWNrZXInKTtcbiAgICBjb25zdCBhcnRMYWJlbCA9IHRoaXMuY29udGFpbmVyPy5xdWVyeVNlbGVjdG9yKCcjbG9zc3ktYXJ0LWxhYmVsJyk7XG5cbiAgICBpZiAobW9kZSA9PT0gJ2pwZWcnKSB7XG4gICAgICBpZiAoa2lja2VyKSBraWNrZXIudGV4dENvbnRlbnQgPSAnU1RBR0UgM0EgXHUyMDIyIExPU1NZIElNQUdFIChKUEVHKSc7XG4gICAgICBpZiAodGhpcy50aXRsZUVsKSB0aGlzLnRpdGxlRWwudGV4dENvbnRlbnQgPSAnQ09BU1RBTF9TVU5TRVQuSlBHIFx1MjAxNCBIaXQgXHUyMjY0IDEyMCBLQic7XG4gICAgICBpZiAodGhpcy5zbGlkZXJMYWJlbEVsKSB0aGlzLnNsaWRlckxhYmVsRWwudGV4dENvbnRlbnQgPSAnSlBFRyBRdWFsaXR5JztcbiAgICAgIGlmIChhcnRMYWJlbCkgYXJ0TGFiZWwudGV4dENvbnRlbnQgPSAnVmlzdWFsIEJsb2NraW5lc3MnO1xuICAgICAgaWYgKHRoaXMuc2xpZGVyRWwpIHtcbiAgICAgICAgdGhpcy5zbGlkZXJFbC5taW4gPSAnMTAnO1xuICAgICAgICB0aGlzLnNsaWRlckVsLm1heCA9ICcxMDAnO1xuICAgICAgICB0aGlzLnNsaWRlckVsLnN0ZXAgPSAnMic7XG4gICAgICAgIHRoaXMuc2xpZGVyRWwudmFsdWUgPSBTdHJpbmcodGhpcy5qcGVnUXVhbGl0eSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5wcmV2aWV3QXVkaW9CdG4pIHRoaXMucHJldmlld0F1ZGlvQnRuLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgICB0aGlzLmN0eC5zZXREb3dubG9hZFByb2dyZXNzKDAsICdTdGFnZSAzQTogRGlhbCBKUEVHIFF1YWxpdHknKTtcbiAgICAgIHRoaXMuY3R4LnNob3dDb25jZXB0KCdqcGVnJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmIChraWNrZXIpIGtpY2tlci50ZXh0Q29udGVudCA9ICdTVEFHRSAzQiBcdTIwMjIgUFNZQ0hPQUNPVVNUSUMgQVVESU8gKE1QMyknO1xuICAgICAgaWYgKHRoaXMudGl0bGVFbCkgdGhpcy50aXRsZUVsLnRleHRDb250ZW50ID0gJ1NUVURJT19CRUFULk1QMyBcdTIwMTQgSGl0IFx1MjI2NCAxNjAgS0InO1xuICAgICAgaWYgKHRoaXMuc2xpZGVyTGFiZWxFbCkgdGhpcy5zbGlkZXJMYWJlbEVsLnRleHRDb250ZW50ID0gJ01QMyBCaXRyYXRlJztcbiAgICAgIGlmIChhcnRMYWJlbCkgYXJ0TGFiZWwudGV4dENvbnRlbnQgPSAnQXVkaWJsZSBEaXN0b3J0aW9uJztcbiAgICAgIGlmICh0aGlzLnNsaWRlckVsKSB7XG4gICAgICAgIHRoaXMuc2xpZGVyRWwubWluID0gJzMyJztcbiAgICAgICAgdGhpcy5zbGlkZXJFbC5tYXggPSAnMzIwJztcbiAgICAgICAgdGhpcy5zbGlkZXJFbC5zdGVwID0gJzE2JztcbiAgICAgICAgdGhpcy5zbGlkZXJFbC52YWx1ZSA9IFN0cmluZyh0aGlzLm1wM0JpdHJhdGUpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMucHJldmlld0F1ZGlvQnRuKSB0aGlzLnByZXZpZXdBdWRpb0J0bi5zdHlsZS5kaXNwbGF5ID0gJ2lubGluZS1mbGV4JztcbiAgICAgIHRoaXMuY3R4LnNldERvd25sb2FkUHJvZ3Jlc3MoNTAsICdTdGFnZSAzQjogRGlhbCBNUDMgQml0cmF0ZScpO1xuICAgICAgdGhpcy5jdHguc2hvd0NvbmNlcHQoJ21wMycpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlTWV0cmljc1VpKCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVNZXRyaWNzKCk6IHtcbiAgICBzaXplS2I6IG51bWJlcjtcbiAgICB0YXJnZXRLYjogbnVtYmVyO1xuICAgIGFydGlmYWN0UGN0OiBudW1iZXI7XG4gICAgbWF4QXJ0aWZhY3RQY3Q6IG51bWJlcjtcbiAgICBzaXplT2s6IGJvb2xlYW47XG4gICAgYXJ0T2s6IGJvb2xlYW47XG4gIH0ge1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdqcGVnJykge1xuICAgICAgLy8gUXVhbGl0eSAxMC4uMTAwIC0+IFNpemUgfjI0Li4yNDAgS0IsIEFydGlmYWN0cyB+ODYlLi4yJVxuICAgICAgLy8gU3dlZXQgc3BvdDogUXVhbGl0eSA1NC4uNzIgLT4gU2l6ZSA5Mi4uMTE4IEtCICg8PTEyMCksIEFydGlmYWN0cyAxNi4uMzElICg8PTMyJSlcbiAgICAgIGNvbnN0IHEgPSB0aGlzLmpwZWdRdWFsaXR5O1xuICAgICAgY29uc3Qgc2l6ZUtiID0gTWF0aC5yb3VuZCgxOCArIE1hdGgucG93KHEgLyAxMDAsIDEuNDUpICogMjA1KTtcbiAgICAgIGNvbnN0IGFydGlmYWN0UGN0ID0gTWF0aC5yb3VuZChNYXRoLm1heCgyLCBNYXRoLm1pbig5NSwgTWF0aC5wb3coKDEwMCAtIHEpIC8gOTAsIDEuNDUpICogODgpKSk7XG4gICAgICBjb25zdCB0YXJnZXRLYiA9IDEyMDtcbiAgICAgIGNvbnN0IG1heEFydGlmYWN0UGN0ID0gMzI7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzaXplS2IsXG4gICAgICAgIHRhcmdldEtiLFxuICAgICAgICBhcnRpZmFjdFBjdCxcbiAgICAgICAgbWF4QXJ0aWZhY3RQY3QsXG4gICAgICAgIHNpemVPazogc2l6ZUtiIDw9IHRhcmdldEtiLFxuICAgICAgICBhcnRPazogYXJ0aWZhY3RQY3QgPD0gbWF4QXJ0aWZhY3RQY3QsXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBCaXRyYXRlIDMyLi4zMjAga2JwcyAtPiBTaXplIH4zMi4uMzIwIEtCLCBEaXN0b3J0aW9uIH44NCUuLjIlXG4gICAgICAvLyBTd2VldCBzcG90OiBCaXRyYXRlIDExMi4uMTYwIGticHMgLT4gU2l6ZSAxMTIuLjE2MCBLQiAoPD0xNjApLCBEaXN0b3J0aW9uIDE0Li4yOSUgKDw9MzAlKVxuICAgICAgY29uc3QgYnIgPSB0aGlzLm1wM0JpdHJhdGU7XG4gICAgICBjb25zdCBzaXplS2IgPSBicjtcbiAgICAgIGNvbnN0IGFydGlmYWN0UGN0ID0gTWF0aC5yb3VuZChNYXRoLm1heCgyLCBNYXRoLm1pbig5MiwgTWF0aC5wb3coKDMyMCAtIGJyKSAvIDI4OCwgMS44NSkgKiA4NikpKTtcbiAgICAgIGNvbnN0IHRhcmdldEtiID0gMTYwO1xuICAgICAgY29uc3QgbWF4QXJ0aWZhY3RQY3QgPSAzMDtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHNpemVLYixcbiAgICAgICAgdGFyZ2V0S2IsXG4gICAgICAgIGFydGlmYWN0UGN0LFxuICAgICAgICBtYXhBcnRpZmFjdFBjdCxcbiAgICAgICAgc2l6ZU9rOiBzaXplS2IgPD0gdGFyZ2V0S2IsXG4gICAgICAgIGFydE9rOiBhcnRpZmFjdFBjdCA8PSBtYXhBcnRpZmFjdFBjdCxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNZXRyaWNzVWkoKTogdm9pZCB7XG4gICAgY29uc3QgbSA9IHRoaXMuY29tcHV0ZU1ldHJpY3MoKTtcbiAgICBpZiAodGhpcy5zbGlkZXJWYWxFbCkge1xuICAgICAgdGhpcy5zbGlkZXJWYWxFbC50ZXh0Q29udGVudCA9XG4gICAgICAgIHRoaXMubW9kZSA9PT0gJ2pwZWcnID8gYCR7dGhpcy5qcGVnUXVhbGl0eX0lYCA6IGAke3RoaXMubXAzQml0cmF0ZX0ga2Jwc2A7XG4gICAgfVxuICAgIGlmICh0aGlzLnNpemVWYWxFbCkge1xuICAgICAgdGhpcy5zaXplVmFsRWwudGV4dENvbnRlbnQgPSBgJHttLnNpemVLYn0gS0JgO1xuICAgICAgdGhpcy5zaXplVmFsRWwuY2xhc3NOYW1lID0gbS5zaXplT2sgPyAnYWNjZW50LWdyZWVuJyA6ICdhY2NlbnQtcmVkJztcbiAgICB9XG4gICAgaWYgKHRoaXMuc2l6ZVN0YXR1c0VsKSB7XG4gICAgICB0aGlzLnNpemVTdGF0dXNFbC50ZXh0Q29udGVudCA9IG0uc2l6ZU9rXG4gICAgICAgID8gYFBBU1MgXHUyMDE0IEZpdHMgXHUyMjY0ICR7bS50YXJnZXRLYn0gS0IgYmFuZHdpZHRoYFxuICAgICAgICA6IGBUT08gTEFSR0UgXHUyMDE0IE11c3QgYmUgXHUyMjY0ICR7bS50YXJnZXRLYn0gS0JgO1xuICAgICAgdGhpcy5zaXplU3RhdHVzRWwuY2xhc3NOYW1lID0gYG1ldGVyLXN0YXR1cyAke20uc2l6ZU9rID8gJ29rJyA6ICdiYWQnfWA7XG4gICAgfVxuICAgIGlmICh0aGlzLmFydGlmYWN0VmFsRWwpIHtcbiAgICAgIHRoaXMuYXJ0aWZhY3RWYWxFbC50ZXh0Q29udGVudCA9IGAke20uYXJ0aWZhY3RQY3R9JWA7XG4gICAgICB0aGlzLmFydGlmYWN0VmFsRWwuY2xhc3NOYW1lID0gbS5hcnRPayA/ICdhY2NlbnQtZ3JlZW4nIDogJ2FjY2VudC1yZWQnO1xuICAgIH1cbiAgICBpZiAodGhpcy5hcnRpZmFjdFN0YXR1c0VsKSB7XG4gICAgICB0aGlzLmFydGlmYWN0U3RhdHVzRWwudGV4dENvbnRlbnQgPSBtLmFydE9rXG4gICAgICAgID8gYFBBU1MgXHUyMDE0IEFydGlmYWN0cyBpbnZpc2libGUgKFx1MjI2NCAke20ubWF4QXJ0aWZhY3RQY3R9JSlgXG4gICAgICAgIDogYFRPTyBNVUNIIExPU1MgXHUyMDE0IEtlZXAgXHUyMjY0ICR7bS5tYXhBcnRpZmFjdFBjdH0lYDtcbiAgICAgIHRoaXMuYXJ0aWZhY3RTdGF0dXNFbC5jbGFzc05hbWUgPSBgbWV0ZXItc3RhdHVzICR7bS5hcnRPayA/ICdvaycgOiAnYmFkJ31gO1xuICAgIH1cbiAgICBpZiAodGhpcy5mZWVkYmFja0VsKSB7XG4gICAgICBpZiAobS5zaXplT2sgJiYgbS5hcnRPaykge1xuICAgICAgICB0aGlzLmZlZWRiYWNrRWwudGV4dENvbnRlbnQgPSAnU3dlZXQgc3BvdCBmb3VuZCEgQ2xpY2sgXCJUZXN0ICYgUGFja1wiIHRvIHZlcmlmeSBhbmQgc2F2ZS4nO1xuICAgICAgfSBlbHNlIGlmICghbS5zaXplT2spIHtcbiAgICAgICAgdGhpcy5mZWVkYmFja0VsLnRleHRDb250ZW50ID1cbiAgICAgICAgICB0aGlzLm1vZGUgPT09ICdqcGVnJ1xuICAgICAgICAgICAgPyAnRmlsZSBpcyBzdGlsbCB0b28gYmlnIGZvciBiYW5kd2lkdGguIERpYWwgcXVhbGl0eSBsb3dlciEnXG4gICAgICAgICAgICA6ICdBdWRpbyBzdHJlYW0gZXhjZWVkcyBiYW5kd2lkdGguIExvd2VyIGJpdHJhdGUgdG8gdHJpbSBtYXNrZWQgZnJlcXVlbmNpZXMhJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tFbC50ZXh0Q29udGVudCA9XG4gICAgICAgICAgdGhpcy5tb2RlID09PSAnanBlZydcbiAgICAgICAgICAgID8gJ1RvbyBibG9ja3khIFJhaXNlIHF1YWxpdHkgc2xpZ2h0bHkgc28gZGV0YWlscyBzdGF5IHNtb290aC4nXG4gICAgICAgICAgICA6ICdBdWRpbyBzb3VuZHMgbXVkZHkhIFJhaXNlIGJpdHJhdGUgc2xpZ2h0bHkgdG8gcHJvdGVjdCB2b2NhbHMgJiB0cmVibGUuJztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMuYmFkZ2VFbCkge1xuICAgICAgdGhpcy5iYWRnZUVsLnRleHRDb250ZW50ID0gbS5zaXplT2sgJiYgbS5hcnRPayA/ICdUYXJnZXRzIEdyZWVuIScgOiAnQWRqdXN0IFNsaWRlcic7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvblRlc3RBbmRQYWNrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjYW5Qcm9ncmVzcyA+PSAwKSByZXR1cm47XG4gICAgY29uc3QgbSA9IHRoaXMuY29tcHV0ZU1ldHJpY3MoKTtcbiAgICB0aGlzLnNjYW5QYXNzZWQgPSBtLnNpemVPayAmJiBtLmFydE9rO1xuICAgIHRoaXMuc2NhblByb2dyZXNzID0gMDtcblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdtcDMnKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlNcDNQcmV2aWV3KHRoaXMubXAzQml0cmF0ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY2FudmFzKSByZXR1cm47XG4gICAgY29uc3QgcGFyZW50ID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudDtcbiAgICBpZiAoIXBhcmVudCkgcmV0dXJuO1xuICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgyMjAsIHBhcmVudC5jbGllbnRXaWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEyMCwgcGFyZW50LmNsaWVudEhlaWdodCk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHcgKiBkcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQoaCAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt3fXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHtofXB4YDtcbiAgICBpZiAodGhpcy5jMmQpIHtcbiAgICAgIHRoaXMuYzJkLnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIGlmICh0aGlzLnNjYW5Qcm9ncmVzcyA+PSAwKSB7XG4gICAgICB0aGlzLnNjYW5Qcm9ncmVzcyArPSBkdCAqIDEuNjU7XG4gICAgICBpZiAodGhpcy5zY2FuUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLnNjYW5Qcm9ncmVzcyA9IC0xO1xuICAgICAgICBpZiAodGhpcy5zY2FuUGFzc2VkKSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5UHJvZ3Jlc3NGaWxsKCk7XG4gICAgICAgICAgdGhpcy5jdHguYWRkU2NvcmUoNDUwLCAzMjApO1xuICAgICAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdqcGVnJykge1xuICAgICAgICAgICAgdGhpcy5jdHguc2hvd1RvYXN0KCdDT0FTVEFMX1NVTlNFVC5KUEcgcGFja2VkIGNsZWFubHkhIE9wZW5pbmcgTVAzIHdvcmtiZW5jaC4uLicsICdzdWNjZXNzJyk7XG4gICAgICAgICAgICB0aGlzLnNldHVwTW9kZSgnbXAzJyk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuY3R4LnNldERvd25sb2FkUHJvZ3Jlc3MoMTAwLCAnQWxsIFN0dWRpbyBGaWxlcyBQYWNrZWQhJyk7XG4gICAgICAgICAgICB0aGlzLmN0eC5zaG93VG9hc3QoJ1NUVURJT19CRUFULk1QMyBwYWNrZWQgd2l0aCBwc3ljaG9hY291c3RpYyBtYXNraW5nIScsICdzdWNjZXNzJyk7XG4gICAgICAgICAgICB0aGlzLmN0eC5vblN0YWdlQ29tcGxldGUoMyk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheUVycm9yKCk7XG4gICAgICAgICAgdGhpcy5jdHguc2hvd1RvYXN0KCdCb3RoIEZpbGUgU2l6ZSBhbmQgQXJ0aWZhY3QgbWV0ZXJzIG11c3QgYmUgZ3JlZW4hJywgJ3dhcm4nKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5jMmQ7XG4gICAgY29uc3QgY2FudmFzID0gdGhpcy5jYW52YXM7XG4gICAgaWYgKCFnIHx8ICFjYW52YXMpIHJldHVybjtcbiAgICBjb25zdCB3ID0gY2FudmFzLmNsaWVudFdpZHRoO1xuICAgIGNvbnN0IGggPSBjYW52YXMuY2xpZW50SGVpZ2h0O1xuXG4gICAgZy5maWxsU3R5bGUgPSAnIzBGMTcyQSc7XG4gICAgZy5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdqcGVnJykge1xuICAgICAgdGhpcy5yZW5kZXJKcGVnUHJldmlldyhnLCB3LCBoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZW5kZXJNcDNQcmV2aWV3KGcsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIFNjYW5saW5lIHN3ZWVwIGR1cmluZyBUZXN0ICYgUGFja1xuICAgIGlmICh0aGlzLnNjYW5Qcm9ncmVzcyA+PSAwKSB7XG4gICAgICBjb25zdCBzeCA9IHRoaXMuc2NhblByb2dyZXNzICogdztcbiAgICAgIGcuZmlsbFN0eWxlID0gdGhpcy5zY2FuUGFzc2VkID8gJ3JnYmEoMTYsIDE4NSwgMTI5LCAwLjIpJyA6ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjIpJztcbiAgICAgIGcuZmlsbFJlY3QoMCwgMCwgc3gsIGgpO1xuICAgICAgZy5maWxsU3R5bGUgPSB0aGlzLnNjYW5QYXNzZWQgPyAnIzEwQjk4MScgOiAnI0Y0M0Y1RSc7XG4gICAgICBnLmZpbGxSZWN0KHN4IC0gMiwgMCwgNCwgaCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJKcGVnUHJldmlldyhnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcGFkID0gMTY7XG4gICAgY29uc3QgYXNwZWN0ID0gdGhpcy5zb3VyY2VDYW52YXMud2lkdGggLyB0aGlzLnNvdXJjZUNhbnZhcy5oZWlnaHQ7XG4gICAgbGV0IGRyYXdXID0gdyAtIHBhZCAqIDI7XG4gICAgbGV0IGRyYXdIID0gZHJhd1cgLyBhc3BlY3Q7XG4gICAgaWYgKGRyYXdIID4gaCAtIHBhZCAqIDIgLSAyMikge1xuICAgICAgZHJhd0ggPSBoIC0gcGFkICogMiAtIDIyO1xuICAgICAgZHJhd1cgPSBkcmF3SCAqIGFzcGVjdDtcbiAgICB9XG4gICAgY29uc3QgZHggPSBNYXRoLmZsb29yKCh3IC0gZHJhd1cpICogMC41KTtcbiAgICBjb25zdCBkeSA9IE1hdGguZmxvb3IoKGggLSBkcmF3SCkgKiAwLjUpIC0gNjtcblxuICAgIC8vIFNpbXVsYXRlIDh4OCBKUEVHIG1hY3JvYmxvY2sgcXVhbnRpemF0aW9uIHByb3BvcnRpb25hbCB0byAoMTAwIC0gcXVhbGl0eSlcbiAgICBjb25zdCBibG9ja0ZhY3RvciA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoMSArIE1hdGgucG93KCgxMDAgLSB0aGlzLmpwZWdRdWFsaXR5KSAvIDkwLCAxLjY1KSAqIDE0KSk7XG4gICAgY29uc3QgdGlueVcgPSBNYXRoLm1heCgxNiwgTWF0aC5mbG9vcih0aGlzLnNvdXJjZUNhbnZhcy53aWR0aCAvIGJsb2NrRmFjdG9yKSk7XG4gICAgY29uc3QgdGlueUggPSBNYXRoLm1heCgxMCwgTWF0aC5mbG9vcih0aGlzLnNvdXJjZUNhbnZhcy5oZWlnaHQgLyBibG9ja0ZhY3RvcikpO1xuXG4gICAgY29uc3QgdGVtcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2NhbnZhcycpO1xuICAgIHRlbXAud2lkdGggPSB0aW55VztcbiAgICB0ZW1wLmhlaWdodCA9IHRpbnlIO1xuICAgIGNvbnN0IHRDdHggPSB0ZW1wLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKHRDdHgpIHtcbiAgICAgIHRDdHguZHJhd0ltYWdlKHRoaXMuc291cmNlQ2FudmFzLCAwLCAwLCB0aW55VywgdGlueUgpO1xuICAgICAgLy8gQWRkIGNvbG9yIGJhbmRpbmcvcG9zdGVyaXphdGlvbiBhdCBsb3cgcXVhbGl0eVxuICAgICAgaWYgKHRoaXMuanBlZ1F1YWxpdHkgPCA1Mikge1xuICAgICAgICBjb25zdCBpbWcgPSB0Q3R4LmdldEltYWdlRGF0YSgwLCAwLCB0aW55VywgdGlueUgpO1xuICAgICAgICBjb25zdCBsZXZlbHMgPSBNYXRoLm1heCgzLCBNYXRoLnJvdW5kKDMgKyAodGhpcy5qcGVnUXVhbGl0eSAvIDUyKSAqIDEyKSk7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSAyNTUgLyBsZXZlbHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaW1nLmRhdGEubGVuZ3RoOyBpICs9IDQpIHtcbiAgICAgICAgICBpbWcuZGF0YVtpXSA9IE1hdGgucm91bmQoaW1nLmRhdGFbaV0gLyBzdGVwKSAqIHN0ZXA7XG4gICAgICAgICAgaW1nLmRhdGFbaSArIDFdID0gTWF0aC5yb3VuZChpbWcuZGF0YVtpICsgMV0gLyBzdGVwKSAqIHN0ZXA7XG4gICAgICAgICAgaW1nLmRhdGFbaSArIDJdID0gTWF0aC5yb3VuZChpbWcuZGF0YVtpICsgMl0gLyBzdGVwKSAqIHN0ZXA7XG4gICAgICAgIH1cbiAgICAgICAgdEN0eC5wdXRJbWFnZURhdGEoaW1nLCAwLCAwKTtcbiAgICAgIH1cblxuICAgICAgZy5zYXZlKCk7XG4gICAgICBnLmltYWdlU21vb3RoaW5nRW5hYmxlZCA9IHRoaXMuanBlZ1F1YWxpdHkgPj0gNzA7XG4gICAgICBnLmRyYXdJbWFnZSh0ZW1wLCBkeCwgZHksIGRyYXdXLCBkcmF3SCk7XG5cbiAgICAgIC8vIFN1YnRsZSA4eDggYmxvY2sgZ3JpZCBvdmVybGF5IHdoZW4gb3Zlci1jb21wcmVzc2VkXG4gICAgICBpZiAodGhpcy5qcGVnUXVhbGl0eSA8IDU0KSB7XG4gICAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5taW4oMC40NSwgKCg1NCAtIHRoaXMuanBlZ1F1YWxpdHkpIC8gNDQpICogMC40NSk7XG4gICAgICAgIGcuc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNDQsIDYzLCA5NCwgJHthbHBoYX0pYDtcbiAgICAgICAgZy5saW5lV2lkdGggPSAxO1xuICAgICAgICBjb25zdCBzdGVwWCA9IGRyYXdXIC8gMTY7XG4gICAgICAgIGNvbnN0IHN0ZXBZID0gZHJhd0ggLyAxMDtcbiAgICAgICAgZm9yIChsZXQgeCA9IGR4OyB4IDw9IGR4ICsgZHJhd1c7IHggKz0gc3RlcFgpIHtcbiAgICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGcubW92ZVRvKHgsIGR5KTtcbiAgICAgICAgICBnLmxpbmVUbyh4LCBkeSArIGRyYXdIKTtcbiAgICAgICAgICBnLnN0cm9rZSgpO1xuICAgICAgICB9XG4gICAgICAgIGZvciAobGV0IHkgPSBkeTsgeSA8PSBkeSArIGRyYXdIOyB5ICs9IHN0ZXBZKSB7XG4gICAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgICBnLm1vdmVUbyhkeCwgeSk7XG4gICAgICAgICAgZy5saW5lVG8oZHggKyBkcmF3VywgeSk7XG4gICAgICAgICAgZy5zdHJva2UoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBnLnN0cm9rZVN0eWxlID0gJyMzMzQxNTUnO1xuICAgICAgZy5saW5lV2lkdGggPSAyO1xuICAgICAgZy5zdHJva2VSZWN0KGR4LCBkeSwgZHJhd1csIGRyYXdIKTtcbiAgICAgIGcucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGcuZmlsbFN0eWxlID0gJyM5NEEzQjgnO1xuICAgIGcuZm9udCA9ICc3MDAgMTJweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBnLnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGcuZmlsbFRleHQoYExJVkUgSlBFRyBQUkVWSUVXIFx1MjAyMiBRVUFMSVRZICR7dGhpcy5qcGVnUXVhbGl0eX0lYCwgdyAqIDAuNSwgZHkgKyBkcmF3SCArIDE4KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTXAzUHJldmlldyhnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcGFkWCA9IDI0O1xuICAgIGNvbnN0IHBhZFRvcCA9IDMyO1xuICAgIGNvbnN0IHBhZEJvdHRvbSA9IDQyO1xuICAgIGNvbnN0IGNoYXJ0VyA9IHcgLSBwYWRYICogMjtcbiAgICBjb25zdCBjaGFydEggPSBoIC0gcGFkVG9wIC0gcGFkQm90dG9tO1xuXG4gICAgLy8gQmFja2dyb3VuZCBjaGFydCBmcmFtZVxuICAgIGcuZmlsbFN0eWxlID0gJyMxRTI5M0InO1xuICAgIGcuZmlsbFJlY3QocGFkWCwgcGFkVG9wLCBjaGFydFcsIGNoYXJ0SCk7XG4gICAgZy5zdHJva2VTdHlsZSA9ICcjMzM0MTU1JztcbiAgICBnLmxpbmVXaWR0aCA9IDEuNTtcbiAgICBnLnN0cm9rZVJlY3QocGFkWCwgcGFkVG9wLCBjaGFydFcsIGNoYXJ0SCk7XG5cbiAgICAvLyBDdXRvZmYgWCBwb3NpdGlvbiBiYXNlZCBvbiBiaXRyYXRlICgzMi4uMzIwIGticHMpXG4gICAgY29uc3Qgbm9ybSA9ICh0aGlzLm1wM0JpdHJhdGUgLSAzMikgLyAoMzIwIC0gMzIpO1xuICAgIGNvbnN0IGN1dG9mZlJhdGlvID0gMC4yNSArIG5vcm0gKiAwLjcyO1xuICAgIGNvbnN0IGN1dG9mZlggPSBwYWRYICsgY2hhcnRXICogY3V0b2ZmUmF0aW87XG5cbiAgICAvLyBTaGFkZWQgdHJpbW1lZCAvIG1hc2tlZCB6b25lIHRvIHRoZSByaWdodCBvZiBjdXRvZmZcbiAgICBnLmZpbGxTdHlsZSA9ICdyZ2JhKDI0NCwgNjMsIDk0LCAwLjE0KSc7XG4gICAgZy5maWxsUmVjdChjdXRvZmZYLCBwYWRUb3AsIHBhZFggKyBjaGFydFcgLSBjdXRvZmZYLCBjaGFydEgpO1xuXG4gICAgLy8gSHVtYW4gaGVhcmluZyBzd2VldC1zcG90IHpvbmUgKDAuLjcyJSBvZiBzcGVjdHJ1bSlcbiAgICBjb25zdCBiYXJzID0gMjg7XG4gICAgY29uc3QgYmFyR2FwID0gNDtcbiAgICBjb25zdCBiYXJXID0gTWF0aC5tYXgoNCwgKGNoYXJ0VyAtIGJhckdhcCAqIChiYXJzICsgMSkpIC8gYmFycyk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJhcnM7IGkrKykge1xuICAgICAgY29uc3QgcmF0aW8gPSAoaSArIDAuNSkgLyBiYXJzO1xuICAgICAgY29uc3QgYnggPSBwYWRYICsgYmFyR2FwICsgaSAqIChiYXJXICsgYmFyR2FwKTtcbiAgICAgIC8vIE11c2ljYWwgZW5lcmd5IGN1cnZlOiBzdHJvbmcgYmFzcyAmIHZvY2FscywgZ2VudGxlciBoaWdoIGhhcm1vbmljc1xuICAgICAgY29uc3QgYmFzZUVudiA9XG4gICAgICAgIHJhdGlvIDwgMC4yNVxuICAgICAgICAgID8gMC43NVxuICAgICAgICAgIDogcmF0aW8gPCAwLjYyXG4gICAgICAgICAgICA/IDAuNjVcbiAgICAgICAgICAgIDogcmF0aW8gPCAwLjhcbiAgICAgICAgICAgICAgPyAwLjM2XG4gICAgICAgICAgICAgIDogMC4xODtcbiAgICAgIGNvbnN0IHdhdmUgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMudGltZSAqIDQuNSArIGkgKiAwLjcpO1xuICAgICAgY29uc3QgYmFySCA9IE1hdGgubWF4KDgsIGNoYXJ0SCAqIGJhc2VFbnYgKiB3YXZlICogMC44NSk7XG4gICAgICBjb25zdCBpc1RyaW1tZWQgPSByYXRpbyA+IGN1dG9mZlJhdGlvO1xuICAgICAgY29uc3QgaXNJbmF1ZGlibGVSZWdpb24gPSByYXRpbyA+IDAuNzI7XG5cbiAgICAgIGlmIChpc1RyaW1tZWQpIHtcbiAgICAgICAgZy5maWxsU3R5bGUgPSBpc0luYXVkaWJsZVJlZ2lvblxuICAgICAgICAgID8gJ3JnYmEoMTQ4LCAxNjMsIDE4NCwgMC4yOCknIC8vIHNhZmVseSBtYXNrZWQhXG4gICAgICAgICAgOiAncmdiYSgyNDQsIDYzLCA5NCwgMC41NSknOyAvLyBhdWRpYmxlIGxvc3MhXG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnLmZpbGxTdHlsZSA9IHJhdGlvIDwgMC4yNSA/ICcjMDZCNkQ0JyA6IHJhdGlvIDwgMC42MiA/ICcjMTBCOTgxJyA6ICcjRjU5RTBCJztcbiAgICAgIH1cblxuICAgICAgZy5maWxsUmVjdChieCwgcGFkVG9wICsgY2hhcnRIIC0gYmFySCwgYmFyVywgYmFySCk7XG4gICAgfVxuXG4gICAgLy8gUHN5Y2hvYWNvdXN0aWMgTWFza2luZyBDdXJ2ZSAoZGFzaGVkIHllbGxvdyBsaW5lKVxuICAgIGcuc2F2ZSgpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5zZXRMaW5lRGFzaChbNiwgNF0pO1xuICAgIGcuc3Ryb2tlU3R5bGUgPSAnI0ZBQ0MxNSc7XG4gICAgZy5saW5lV2lkdGggPSAyO1xuICAgIGcubW92ZVRvKGN1dG9mZlgsIHBhZFRvcCk7XG4gICAgZy5saW5lVG8oY3V0b2ZmWCwgcGFkVG9wICsgY2hhcnRIKTtcbiAgICBnLnN0cm9rZSgpO1xuICAgIGcucmVzdG9yZSgpO1xuXG4gICAgLy8gQ3V0b2ZmIGxhYmVsXG4gICAgZy5maWxsU3R5bGUgPSAnI0ZBQ0MxNSc7XG4gICAgZy5mb250ID0gJzcwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGcudGV4dEFsaWduID0gY3V0b2ZmWCA+IHBhZFggKyBjaGFydFcgKiAwLjcyID8gJ3JpZ2h0JyA6ICdsZWZ0JztcbiAgICBjb25zdCBseCA9IGN1dG9mZlggPiBwYWRYICsgY2hhcnRXICogMC43MiA/IGN1dG9mZlggLSA2IDogY3V0b2ZmWCArIDY7XG4gICAgZy5maWxsVGV4dChgQ1VUT0ZGICgke3RoaXMubXAzQml0cmF0ZX0ga2JwcylgLCBseCwgcGFkVG9wICsgMTYpO1xuXG4gICAgLy8gQXhpcyBsYWJlbHNcbiAgICBnLmZpbGxTdHlsZSA9ICcjOTRBM0I4JztcbiAgICBnLmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgZy50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgZy5maWxsVGV4dCgnQkFTUycsIHBhZFgsIHBhZFRvcCArIGNoYXJ0SCArIDE4KTtcbiAgICBnLnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGcuZmlsbFRleHQoJ1ZPQ0FMUyAmIE1FTE9EWScsIHBhZFggKyBjaGFydFcgKiAwLjQ0LCBwYWRUb3AgKyBjaGFydEggKyAxOCk7XG4gICAgZy50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGcuZmlsbFRleHQoJ01BU0tFRCBVTFRSQS1ISUdIJywgcGFkWCArIGNoYXJ0VywgcGFkVG9wICsgY2hhcnRIICsgMTgpO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXR1c1N1bW1hcnkoKTogUmVjb3JkPHN0cmluZywgdW5rbm93bj4ge1xuICAgIGNvbnN0IG0gPSB0aGlzLmNvbXB1dGVNZXRyaWNzKCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIHF1YWxpdHk6IHRoaXMubW9kZSA9PT0gJ2pwZWcnID8gdGhpcy5qcGVnUXVhbGl0eSA6IHRoaXMubXAzQml0cmF0ZSxcbiAgICAgIHNpemVLYjogbS5zaXplS2IsXG4gICAgICBhcnRpZmFjdFBjdDogbS5hcnRpZmFjdFBjdCxcbiAgICAgIHJlYWR5VG9QYWNrOiBtLnNpemVPayAmJiBtLmFydE9rLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFN0dWRpb1NvdW5kIH0gZnJvbSAnLi4vc291bmQnO1xuaW1wb3J0IHR5cGUgeyBTdGFnZUNvbnRleHQsIFN0YWdlQ29udHJvbGxlciB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFBhbGV0dGVFbnRyeSB7XG4gIGtleTogc3RyaW5nO1xuICBuYW1lOiBzdHJpbmc7XG4gIGhleDogc3RyaW5nO1xuICB0ZXh0SGV4OiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBSbGVJbWFnZVNwZWMge1xuICBpZDogc3RyaW5nO1xuICBmaWxlbmFtZTogc3RyaW5nO1xuICBzdWJ0aXRsZTogc3RyaW5nO1xuICByb3dzOiBzdHJpbmdbXTsgLy8gOCBjaGFycyBwZXIgcm93LCA2IHJvd3Ncbn1cblxuaW50ZXJmYWNlIFBhY2tlZFJ1biB7XG4gIHJvdzogbnVtYmVyO1xuICBzdGFydENvbDogbnVtYmVyO1xuICBlbmRDb2w6IG51bWJlcjtcbiAgY29sb3JLZXk6IHN0cmluZztcbiAgcG9wQW5pbTogbnVtYmVyO1xufVxuXG5jb25zdCBQQUxFVFRFOiBSZWNvcmQ8c3RyaW5nLCBQYWxldHRlRW50cnk+ID0ge1xuICBTOiB7IGtleTogJ1MnLCBuYW1lOiAnU0tZJywgaGV4OiAnIzM4QkRGOCcsIHRleHRIZXg6ICcjMEYxNzJBJyB9LFxuICBDOiB7IGtleTogJ0MnLCBuYW1lOiAnQ0xPVUQnLCBoZXg6ICcjRjhGQUZDJywgdGV4dEhleDogJyMwRjE3MkEnIH0sXG4gIFU6IHsga2V5OiAnVScsIG5hbWU6ICdTVU4nLCBoZXg6ICcjRkFDQzE1JywgdGV4dEhleDogJyMwRjE3MkEnIH0sXG4gIEc6IHsga2V5OiAnRycsIG5hbWU6ICdHUkFTUycsIGhleDogJyMxMEI5ODEnLCB0ZXh0SGV4OiAnIzBGMTcyQScgfSxcbiAgRDogeyBrZXk6ICdEJywgbmFtZTogJ1NQQUNFJywgaGV4OiAnIzFFMUI0QicsIHRleHRIZXg6ICcjRTBFN0ZGJyB9LFxuICBXOiB7IGtleTogJ1cnLCBuYW1lOiAnSFVMTCcsIGhleDogJyNFMkU4RjAnLCB0ZXh0SGV4OiAnIzBGMTcyQScgfSxcbiAgUjogeyBrZXk6ICdSJywgbmFtZTogJ0ZJTicsIGhleDogJyNGNDNGNUUnLCB0ZXh0SGV4OiAnI0ZGRkZGRicgfSxcbiAgRjogeyBrZXk6ICdGJywgbmFtZTogJ0ZMQU1FJywgaGV4OiAnI0ZCOTIzQycsIHRleHRIZXg6ICcjMEYxNzJBJyB9LFxufTtcblxuY29uc3QgUkxFX0lNQUdFUzogUmxlSW1hZ2VTcGVjW10gPSBbXG4gIHtcbiAgICBpZDogJ3NreWxpbmUnLFxuICAgIGZpbGVuYW1lOiAnU0tZTElORS5QTkcnLFxuICAgIHN1YnRpdGxlOiAnU3dpcGUgYWNyb3NzIG1hdGNoaW5nIGhvcml6b250YWwgY29sb3JzIHRvIHBhY2sgcnVucyEnLFxuICAgIHJvd3M6IFtcbiAgICAgICdTU1NTU1NVVScsXG4gICAgICAnU0NDQ0NvbnRhaW5lcicuc2xpY2UoMCwgOCkucmVwbGFjZSgnQ29udCcsICdTU1VVJyksXG4gICAgICAnU1NTU1NTU1MnLFxuICAgICAgJ1NTU1NDQ0NTJyxcbiAgICAgICdHR0dHR0dHRycsXG4gICAgICAnR0dHR0dHR0cnLFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JvY2tldCcsXG4gICAgZmlsZW5hbWU6ICdST0NLRVRfSUNPTi5QTkcnLFxuICAgIHN1YnRpdGxlOiAnUGFjayB0aGUgZGVlcC1zcGFjZSBiYWNrZHJvcCAmIHJvY2tldCBodWxsIHJ1bnMhJyxcbiAgICByb3dzOiBbXG4gICAgICAnREREREREREQnLFxuICAgICAgJ0RERFJSREREJyxcbiAgICAgICdERFdXV1dERCcsXG4gICAgICAnRFJXV1dXUkQnLFxuICAgICAgJ0REREZGREREJyxcbiAgICAgICdERERERERERCcsXG4gICAgXSxcbiAgfSxcbl07XG5cbi8vIENsZWFuIGV4YWN0IDh4NiBza3lsaW5lIHJvdyAxOiBTIEMgQyBDIFMgUyBVIFVcblJMRV9JTUFHRVNbMF0ucm93c1sxXSA9ICdTQ0NDU1NVVSc7XG5cbmV4cG9ydCBjbGFzcyBSbGVTdGFnZSBpbXBsZW1lbnRzIFN0YWdlQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY3R4OiBTdGFnZUNvbnRleHQ7XG4gIHByaXZhdGUgc291bmQ6IFN0dWRpb1NvdW5kO1xuICBwcml2YXRlIGNvbnRhaW5lcjogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYzJkOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGltYWdlSW5kZXggPSAwO1xuICBwcml2YXRlIGdyaWQ6IHN0cmluZ1tdW10gPSBbXTtcbiAgcHJpdmF0ZSBwYWNrZWRSdW5zOiBQYWNrZWRSdW5bXSA9IFtdO1xuICBwcml2YXRlIGNlbGxQYWNrZWQ6IGJvb2xlYW5bXVtdID0gW107XG5cbiAgcHJpdmF0ZSBkcmFnZ2luZyA9IGZhbHNlO1xuICBwcml2YXRlIGRyYWdSb3cgPSAtMTtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRDb2wgPSAtMTtcbiAgcHJpdmF0ZSBkcmFnRW5kQ29sID0gLTE7XG4gIHByaXZhdGUgZHJhZ0NvbG9yS2V5ID0gJyc7XG5cbiAgcHJpdmF0ZSBncmlkUmVjdCA9IHsgeDogMCwgeTogMCwgY2VsbFc6IDQ4LCBjZWxsSDogNDgsIGNvbHM6IDgsIHJvd3M6IDYgfTtcbiAgcHJpdmF0ZSBpbWFnZUNvbXBsZXRlVGltZXIgPSAwO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgdGl0bGVFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiYWRnZUVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRva2VuTGlzdEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNhdmluZ3NFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIGJvdW5kUG9pbnRlckRvd24gPSAoZTogUG9pbnRlckV2ZW50KSA9PiB0aGlzLm9uUG9pbnRlckRvd24oZSk7XG4gIHByaXZhdGUgYm91bmRQb2ludGVyTW92ZSA9IChlOiBQb2ludGVyRXZlbnQpID0+IHRoaXMub25Qb2ludGVyTW92ZShlKTtcbiAgcHJpdmF0ZSBib3VuZFBvaW50ZXJVcCA9ICgpID0+IHRoaXMub25Qb2ludGVyVXAoKTtcblxuICBjb25zdHJ1Y3RvcihjdHg6IFN0YWdlQ29udGV4dCwgc291bmQ6IFN0dWRpb1NvdW5kKSB7XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuICB9XG5cbiAgcHVibGljIG1vdW50KGNvbnRhaW5lcjogSFRNTEVsZW1lbnQpOiB2b2lkIHtcbiAgICB0aGlzLmNvbnRhaW5lciA9IGNvbnRhaW5lcjtcbiAgICB0aGlzLmltYWdlSW5kZXggPSAwO1xuXG4gICAgY29udGFpbmVyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdGFnZS1ncmlkIHJsZS1sYXlvdXRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIndvcmtiZW5jaC1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1raWNrZXJcIj5TVEFHRSAyIFx1MjAyMiBSVU4tTEVOR1RIIEVOQ09ESU5HIChQTkcpPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC10aXRsZVwiIGlkPVwicmxlLXRpdGxlXCI+U0tZTElORS5QTkc8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLWJhZGdlXCIgaWQ9XCJybGUtYmFkZ2VcIj5Td2lwZSBtYXRjaGluZyByb3dzPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FudmFzLXdyYXBcIj5cbiAgICAgICAgICAgIDxjYW52YXMgaWQ9XCJybGUtY2FudmFzXCIgY2xhc3M9XCJ3b3JrYmVuY2gtY2FudmFzXCI+PC9jYW52YXM+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxhc2lkZSBjbGFzcz1cImluc3BlY3Rvci1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnNwZWN0b3ItdGl0bGVcIj5STEUgUEFDS0VEIFNUUkVBTTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJpbnNwZWN0b3Itc3ViXCI+RWFjaCBwYWNrZWQgcnVuIHN0b3JlcyAoY291bnQgXHUwMEQ3IGNvbG9yKSBpbnN0ZWFkIG9mIGV2ZXJ5IHBpeGVsLjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJybGUtdG9rZW4tbGlzdFwiIGlkPVwicmxlLXRva2VuLWxpc3RcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2F2aW5ncy1ib3hcIiBpZD1cInJsZS1zYXZpbmdzLWJveFwiPjwvZGl2PlxuICAgICAgICA8L2FzaWRlPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMuY2FudmFzID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNybGUtY2FudmFzJyk7XG4gICAgdGhpcy5jMmQgPSB0aGlzLmNhbnZhcyA/IHRoaXMuY2FudmFzLmdldENvbnRleHQoJzJkJykgOiBudWxsO1xuICAgIHRoaXMudGl0bGVFbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcjcmxlLXRpdGxlJyk7XG4gICAgdGhpcy5iYWRnZUVsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNybGUtYmFkZ2UnKTtcbiAgICB0aGlzLnRva2VuTGlzdEVsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNybGUtdG9rZW4tbGlzdCcpO1xuICAgIHRoaXMuc2F2aW5nc0VsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJyNybGUtc2F2aW5ncy1ib3gnKTtcblxuICAgIGlmICh0aGlzLmNhbnZhcykge1xuICAgICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB0aGlzLmJvdW5kUG9pbnRlckRvd24pO1xuICAgICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5ib3VuZFBvaW50ZXJNb3ZlKTtcbiAgICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCB0aGlzLmJvdW5kUG9pbnRlclVwKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICAgIHRoaXMubG9hZEltYWdlKDApO1xuXG4gICAgdGhpcy5jdHguc2hvd0NvbmNlcHQoJ3JsZScsICgpID0+IHtcbiAgICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICAgIHRoaXMuY3R4LnNldFR1dG9yaWFsQmFubmVyKFxuICAgICAgICBpc0NvYXJzZVxuICAgICAgICAgID8gJ1N3aXBlIGhvcml6b250YWxseSBhY3Jvc3MgYWRqYWNlbnQgbWF0Y2hpbmcgY29sb3JlZCBibG9ja3MgdG8gcGFjayB0aGVtIGludG8gKGNvdW50IFx1MDBENyBjb2xvcikgcnVucyEnXG4gICAgICAgICAgOiAnQ2xpY2sgYW5kIGRyYWcgaG9yaXpvbnRhbGx5IGFjcm9zcyBhZGphY2VudCBtYXRjaGluZyBjb2xvcmVkIGJsb2NrcyB0byBwYWNrIHRoZW0gaW50byAoY291bnQgXHUwMEQ3IGNvbG9yKSBydW5zIScsXG4gICAgICApO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubW91bnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY2FudmFzKSB7XG4gICAgICB0aGlzLmNhbnZhcy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIHRoaXMuYm91bmRQb2ludGVyRG93bik7XG4gICAgfVxuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMuYm91bmRQb2ludGVyTW92ZSk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHRoaXMuYm91bmRQb2ludGVyVXApO1xuICAgIHRoaXMuY3R4LnNldFR1dG9yaWFsQmFubmVyKG51bGwpO1xuICAgIHRoaXMuY29udGFpbmVyID0gbnVsbDtcbiAgICB0aGlzLmNhbnZhcyA9IG51bGw7XG4gICAgdGhpcy5jMmQgPSBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkSW1hZ2UoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaW1hZ2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IHNwZWMgPSBSTEVfSU1BR0VTW2luZGV4XTtcbiAgICB0aGlzLmdyaWQgPSBzcGVjLnJvd3MubWFwKChyKSA9PiByLnNwbGl0KCcnKSk7XG4gICAgdGhpcy5jZWxsUGFja2VkID0gdGhpcy5ncmlkLm1hcCgocm93KSA9PiByb3cubWFwKCgpID0+IGZhbHNlKSk7XG4gICAgdGhpcy5wYWNrZWRSdW5zID0gW107XG4gICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuICAgIHRoaXMuaW1hZ2VDb21wbGV0ZVRpbWVyID0gMDtcblxuICAgIGlmICh0aGlzLnRpdGxlRWwpIHtcbiAgICAgIHRoaXMudGl0bGVFbC50ZXh0Q29udGVudCA9IGAke3NwZWMuZmlsZW5hbWV9IFx1MjAxNCAke3NwZWMuc3VidGl0bGV9YDtcbiAgICB9XG5cbiAgICBjb25zdCBiYXNlUGN0ID0gTWF0aC5yb3VuZCgoaW5kZXggLyBSTEVfSU1BR0VTLmxlbmd0aCkgKiAxMDApO1xuICAgIHRoaXMuY3R4LnNldERvd25sb2FkUHJvZ3Jlc3MoYmFzZVBjdCwgYFN0YWdlIDI6IEltYWdlICR7aW5kZXggKyAxfS8ke1JMRV9JTUFHRVMubGVuZ3RofWApO1xuICAgIHRoaXMudXBkYXRlSW5zcGVjdG9yKCk7XG4gIH1cblxuICBwcml2YXRlIGNvdW50UmVtYWluaW5nTXVsdGlSdW5zKCk6IG51bWJlciB7XG4gICAgbGV0IHJlbWFpbmluZyA9IDA7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCB0aGlzLmdyaWQubGVuZ3RoOyByKyspIHtcbiAgICAgIGxldCBjID0gMDtcbiAgICAgIHdoaWxlIChjIDwgdGhpcy5ncmlkW3JdLmxlbmd0aCkge1xuICAgICAgICBpZiAodGhpcy5jZWxsUGFja2VkW3JdW2NdKSB7XG4gICAgICAgICAgYysrO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGtleSA9IHRoaXMuZ3JpZFtyXVtjXTtcbiAgICAgICAgbGV0IGVuZCA9IGM7XG4gICAgICAgIHdoaWxlIChlbmQgKyAxIDwgdGhpcy5ncmlkW3JdLmxlbmd0aCAmJiAhdGhpcy5jZWxsUGFja2VkW3JdW2VuZCArIDFdICYmIHRoaXMuZ3JpZFtyXVtlbmQgKyAxXSA9PT0ga2V5KSB7XG4gICAgICAgICAgZW5kKys7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGVuZCAtIGMgKyAxID49IDIpIHJlbWFpbmluZysrO1xuICAgICAgICBjID0gZW5kICsgMTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIHJlbWFpbmluZztcbiAgfVxuXG4gIHByaXZhdGUgYXV0b1BhY2tTaW5nbGV0b25zKCk6IHZvaWQge1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgdGhpcy5ncmlkLmxlbmd0aDsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IHRoaXMuZ3JpZFtyXS5sZW5ndGg7IGMrKykge1xuICAgICAgICBpZiAoIXRoaXMuY2VsbFBhY2tlZFtyXVtjXSkge1xuICAgICAgICAgIHRoaXMuY2VsbFBhY2tlZFtyXVtjXSA9IHRydWU7XG4gICAgICAgICAgdGhpcy5wYWNrZWRSdW5zLnB1c2goe1xuICAgICAgICAgICAgcm93OiByLFxuICAgICAgICAgICAgc3RhcnRDb2w6IGMsXG4gICAgICAgICAgICBlbmRDb2w6IGMsXG4gICAgICAgICAgICBjb2xvcktleTogdGhpcy5ncmlkW3JdW2NdLFxuICAgICAgICAgICAgcG9wQW5pbTogMS4wLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlQnl0ZVN0YXRzKCk6IHsgcmF3Qnl0ZXM6IG51bWJlcjsgY3VycmVudEJ5dGVzOiBudW1iZXI7IHNhdmVkUGN0OiBudW1iZXIgfSB7XG4gICAgY29uc3QgdG90YWxQaXhlbHMgPSB0aGlzLmdyaWQubGVuZ3RoICogKHRoaXMuZ3JpZFswXT8ubGVuZ3RoIHx8IDgpO1xuICAgIC8vIFJhdzogMyBieXRlcyBwZXIgUkdCIHBpeGVsXG4gICAgY29uc3QgcmF3Qnl0ZXMgPSB0b3RhbFBpeGVscyAqIDM7XG4gICAgbGV0IHVucGFja2VkUGl4ZWxzID0gMDtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHRoaXMuZ3JpZC5sZW5ndGg7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCB0aGlzLmdyaWRbcl0ubGVuZ3RoOyBjKyspIHtcbiAgICAgICAgaWYgKCF0aGlzLmNlbGxQYWNrZWRbcl1bY10pIHVucGFja2VkUGl4ZWxzKys7XG4gICAgICB9XG4gICAgfVxuICAgIC8vIEVhY2ggcGFja2VkIHJ1biA9IDIgYnl0ZXMgKDEgY291bnQgYnl0ZSArIDEgcGFsZXR0ZSBjb2xvciBieXRlKVxuICAgIGNvbnN0IGN1cnJlbnRCeXRlcyA9IHVucGFja2VkUGl4ZWxzICogMyArIHRoaXMucGFja2VkUnVucy5sZW5ndGggKiAyO1xuICAgIGNvbnN0IHNhdmVkUGN0ID0gTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCgoKHJhd0J5dGVzIC0gY3VycmVudEJ5dGVzKSAvIHJhd0J5dGVzKSAqIDEwMCkpO1xuICAgIHJldHVybiB7IHJhd0J5dGVzLCBjdXJyZW50Qnl0ZXMsIHNhdmVkUGN0IH07XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUluc3BlY3RvcigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudG9rZW5MaXN0RWwgfHwgIXRoaXMuc2F2aW5nc0VsKSByZXR1cm47XG4gICAgY29uc3QgcmVjZW50ID0gWy4uLnRoaXMucGFja2VkUnVuc10uc2xpY2UoLTEwKS5yZXZlcnNlKCk7XG4gICAgdGhpcy50b2tlbkxpc3RFbC5pbm5lckhUTUwgPVxuICAgICAgcmVjZW50Lmxlbmd0aCA9PT0gMFxuICAgICAgICA/ICc8ZGl2IGNsYXNzPVwiZW1wdHktaGludFwiPlN3aXBlIGFjcm9zcyBhbnkgbWF0Y2hpbmcgcm93IG9mIHBpeGVscyB0byBjcmVhdGUgeW91ciBmaXJzdCBSTEUgcnVuITwvZGl2PidcbiAgICAgICAgOiByZWNlbnRcbiAgICAgICAgICAgIC5tYXAoKHJ1bikgPT4ge1xuICAgICAgICAgICAgICBjb25zdCBwID0gUEFMRVRURVtydW4uY29sb3JLZXldO1xuICAgICAgICAgICAgICBjb25zdCBjb3VudCA9IHJ1bi5lbmRDb2wgLSBydW4uc3RhcnRDb2wgKyAxO1xuICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJybGUtY2hpcFwiIHN0eWxlPVwiYm9yZGVyLWxlZnQ6NHB4IHNvbGlkICR7cC5oZXh9XCI+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJsZS1zd2F0Y2hcIiBzdHlsZT1cImJhY2tncm91bmQ6JHtwLmhleH1cIj48L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8c3Ryb25nPiR7Y291bnR9IFx1MDBENyAke3AubmFtZX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmxlLXJvdy10YWdcIj5Sb3cgJHtydW4ucm93ICsgMX08L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIGA7XG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3Qgc3RhdHMgPSB0aGlzLmNvbXB1dGVCeXRlU3RhdHMoKTtcbiAgICBjb25zdCByZW0gPSB0aGlzLmNvdW50UmVtYWluaW5nTXVsdGlSdW5zKCk7XG4gICAgdGhpcy5zYXZpbmdzRWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcGFpclwiPlxuICAgICAgICA8c3Bhbj5SYXcgUGl4ZWxzPC9zcGFuPlxuICAgICAgICA8c3Ryb25nPiR7c3RhdHMucmF3Qnl0ZXN9IGJ5dGVzPC9zdHJvbmc+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXBhaXJcIj5cbiAgICAgICAgPHNwYW4+UkxFIFBhY2tlZDwvc3Bhbj5cbiAgICAgICAgPHN0cm9uZyBjbGFzcz1cImFjY2VudC1ncmVlblwiPiR7c3RhdHMuY3VycmVudEJ5dGVzfSBieXRlczwvc3Ryb25nPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1wYWlyIGhpZ2hsaWdodFwiPlxuICAgICAgICA8c3Bhbj5TcGFjZSBTYXZlZDwvc3Bhbj5cbiAgICAgICAgPHN0cm9uZyBjbGFzcz1cImFjY2VudC1ncmVlblwiPiR7c3RhdHMuc2F2ZWRQY3R9JTwvc3Ryb25nPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGlmICh0aGlzLmJhZGdlRWwpIHtcbiAgICAgIHRoaXMuYmFkZ2VFbC50ZXh0Q29udGVudCA9IHJlbSA+IDAgPyBgJHtyZW19IG11bHRpLXJ1bnMgbGVmdGAgOiAnSW1hZ2UgUGFja2VkISc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2ludFRvQ2VsbChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBpZiAoIXRoaXMuY2FudmFzKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgeCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgeSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBjb25zdCB7IHg6IGd4LCB5OiBneSwgY2VsbFcsIGNlbGxILCBjb2xzLCByb3dzIH0gPSB0aGlzLmdyaWRSZWN0O1xuICAgIGNvbnN0IGNvbCA9IE1hdGguZmxvb3IoKHggLSBneCkgLyBjZWxsVyk7XG4gICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcigoeSAtIGd5KSAvIGNlbGxIKTtcbiAgICBpZiAocm93IDwgMCB8fCByb3cgPj0gcm93cyB8fCBjb2wgPCAwIHx8IGNvbCA+PSBjb2xzKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyByb3csIGNvbCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJEb3duKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmltYWdlQ29tcGxldGVUaW1lciA+IDApIHJldHVybjtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5wb2ludFRvQ2VsbChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgaWYgKCFjZWxsKSByZXR1cm47XG4gICAgaWYgKHRoaXMuY2VsbFBhY2tlZFtjZWxsLnJvd11bY2VsbC5jb2xdKSByZXR1cm47XG5cbiAgICB0aGlzLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICB0aGlzLmRyYWdSb3cgPSBjZWxsLnJvdztcbiAgICB0aGlzLmRyYWdTdGFydENvbCA9IGNlbGwuY29sO1xuICAgIHRoaXMuZHJhZ0VuZENvbCA9IGNlbGwuY29sO1xuICAgIHRoaXMuZHJhZ0NvbG9yS2V5ID0gdGhpcy5ncmlkW2NlbGwucm93XVtjZWxsLmNvbF07XG4gICAgdGhpcy5zb3VuZC5wbGF5U3dpcGVUaWNrKDEpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJNb3ZlKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZykgcmV0dXJuO1xuICAgIGNvbnN0IGNlbGwgPSB0aGlzLnBvaW50VG9DZWxsKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICBpZiAoIWNlbGwpIHJldHVybjtcbiAgICBpZiAoY2VsbC5yb3cgIT09IHRoaXMuZHJhZ1JvdykgcmV0dXJuO1xuXG4gICAgLy8gV2FsayBmcm9tIGRyYWdTdGFydENvbCB0b3dhcmQgY2VsbC5jb2wgc3RvcHBpbmcgYXQgZmlyc3QgbWlzbWF0Y2ggb3IgYWxyZWFkeS1wYWNrZWQgdGlsZVxuICAgIGNvbnN0IHN0ZXAgPSBjZWxsLmNvbCA+PSB0aGlzLmRyYWdTdGFydENvbCA/IDEgOiAtMTtcbiAgICBsZXQgdmFsaWRDb2wgPSB0aGlzLmRyYWdTdGFydENvbDtcbiAgICBmb3IgKGxldCBjID0gdGhpcy5kcmFnU3RhcnRDb2wgKyBzdGVwOyBzdGVwID4gMCA/IGMgPD0gY2VsbC5jb2wgOiBjID49IGNlbGwuY29sOyBjICs9IHN0ZXApIHtcbiAgICAgIGlmICh0aGlzLmNlbGxQYWNrZWRbdGhpcy5kcmFnUm93XVtjXSB8fCB0aGlzLmdyaWRbdGhpcy5kcmFnUm93XVtjXSAhPT0gdGhpcy5kcmFnQ29sb3JLZXkpIHtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICB2YWxpZENvbCA9IGM7XG4gICAgfVxuXG4gICAgaWYgKHZhbGlkQ29sICE9PSB0aGlzLmRyYWdFbmRDb2wpIHtcbiAgICAgIHRoaXMuZHJhZ0VuZENvbCA9IHZhbGlkQ29sO1xuICAgICAgY29uc3QgbGVuID0gTWF0aC5hYnModGhpcy5kcmFnRW5kQ29sIC0gdGhpcy5kcmFnU3RhcnRDb2wpICsgMTtcbiAgICAgIHRoaXMuc291bmQucGxheVN3aXBlVGljayhsZW4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyVXAoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nKSByZXR1cm47XG4gICAgdGhpcy5kcmFnZ2luZyA9IGZhbHNlO1xuXG4gICAgY29uc3Qgc3RhcnRDb2wgPSBNYXRoLm1pbih0aGlzLmRyYWdTdGFydENvbCwgdGhpcy5kcmFnRW5kQ29sKTtcbiAgICBjb25zdCBlbmRDb2wgPSBNYXRoLm1heCh0aGlzLmRyYWdTdGFydENvbCwgdGhpcy5kcmFnRW5kQ29sKTtcbiAgICBjb25zdCBydW5MZW4gPSBlbmRDb2wgLSBzdGFydENvbCArIDE7XG5cbiAgICAvLyBSZXF1aXJlIGRyYWdnaW5nIGFjcm9zcyAyKyBtYXRjaGluZyB0aWxlcyB1bmxlc3MgaXQncyB0cnVseSBhbiBpc29sYXRlZCBzaW5nbGUgcGl4ZWxcbiAgICBjb25zdCBoYXNNYXRjaGluZ05laWdoYm9yID1cbiAgICAgIChzdGFydENvbCA+IDAgJiYgIXRoaXMuY2VsbFBhY2tlZFt0aGlzLmRyYWdSb3ddW3N0YXJ0Q29sIC0gMV0gJiYgdGhpcy5ncmlkW3RoaXMuZHJhZ1Jvd11bc3RhcnRDb2wgLSAxXSA9PT0gdGhpcy5kcmFnQ29sb3JLZXkpIHx8XG4gICAgICAoZW5kQ29sICsgMSA8IHRoaXMuZ3JpZFt0aGlzLmRyYWdSb3ddLmxlbmd0aCAmJiAhdGhpcy5jZWxsUGFja2VkW3RoaXMuZHJhZ1Jvd11bZW5kQ29sICsgMV0gJiYgdGhpcy5ncmlkW3RoaXMuZHJhZ1Jvd11bZW5kQ29sICsgMV0gPT09IHRoaXMuZHJhZ0NvbG9yS2V5KTtcblxuICAgIGlmIChydW5MZW4gPCAyICYmIGhhc01hdGNoaW5nTmVpZ2hib3IpIHtcbiAgICAgIHRoaXMuc291bmQucGxheUVycm9yKCk7XG4gICAgICB0aGlzLmN0eC5zaG93VG9hc3QoJ0RyYWcgYWNyb3NzIDIgb3IgbW9yZSBtYXRjaGluZyBhZGphY2VudCBwaXhlbHMgdG8gZ3JvdXAgdGhlbSEnLCAnaW5mbycpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGZvciAobGV0IGMgPSBzdGFydENvbDsgYyA8PSBlbmRDb2w7IGMrKykge1xuICAgICAgdGhpcy5jZWxsUGFja2VkW3RoaXMuZHJhZ1Jvd11bY10gPSB0cnVlO1xuICAgIH1cbiAgICB0aGlzLnBhY2tlZFJ1bnMucHVzaCh7XG4gICAgICByb3c6IHRoaXMuZHJhZ1JvdyxcbiAgICAgIHN0YXJ0Q29sLFxuICAgICAgZW5kQ29sLFxuICAgICAgY29sb3JLZXk6IHRoaXMuZHJhZ0NvbG9yS2V5LFxuICAgICAgcG9wQW5pbTogMS4wLFxuICAgIH0pO1xuXG4gICAgdGhpcy5zb3VuZC5wbGF5UmxlUGFjayhydW5MZW4pO1xuICAgIHRoaXMuY3R4LmFkZFNjb3JlKHJ1bkxlbiAqIDM1LCBydW5MZW4gKiAxNik7XG4gICAgdGhpcy51cGRhdGVJbnNwZWN0b3IoKTtcblxuICAgIGNvbnN0IHJlbWFpbmluZyA9IHRoaXMuY291bnRSZW1haW5pbmdNdWx0aVJ1bnMoKTtcbiAgICBpZiAocmVtYWluaW5nID09PSAwKSB7XG4gICAgICB0aGlzLmF1dG9QYWNrU2luZ2xldG9ucygpO1xuICAgICAgdGhpcy51cGRhdGVJbnNwZWN0b3IoKTtcbiAgICAgIGNvbnN0IHN0YXRzID0gdGhpcy5jb21wdXRlQnl0ZVN0YXRzKCk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlQcm9ncmVzc0ZpbGwoKTtcbiAgICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQoKCh0aGlzLmltYWdlSW5kZXggKyAxKSAvIFJMRV9JTUFHRVMubGVuZ3RoKSAqIDEwMCk7XG4gICAgICB0aGlzLmN0eC5zZXREb3dubG9hZFByb2dyZXNzKHBjdCwgYFBhY2tlZCAke1JMRV9JTUFHRVNbdGhpcy5pbWFnZUluZGV4XS5maWxlbmFtZX0gKCR7c3RhdHMuc2F2ZWRQY3R9JSBzbWFsbGVyISlgKTtcbiAgICAgIHRoaXMuY3R4LnNob3dUb2FzdChcbiAgICAgICAgYCR7UkxFX0lNQUdFU1t0aGlzLmltYWdlSW5kZXhdLmZpbGVuYW1lfSBwYWNrZWQhIFNhdmVkICR7c3RhdHMuc2F2ZWRQY3R9JSBieXRlcyB3aXRoIFJ1bi1MZW5ndGggRW5jb2RpbmchYCxcbiAgICAgICAgJ3N1Y2Nlc3MnLFxuICAgICAgKTtcbiAgICAgIHRoaXMuY3R4LmFkZFNjb3JlKDMwMCwgc3RhdHMuc2F2ZWRQY3QgKiAxMCk7XG4gICAgICB0aGlzLmltYWdlQ29tcGxldGVUaW1lciA9IDEuNDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jYW52YXMpIHJldHVybjtcbiAgICBjb25zdCBwYXJlbnQgPSB0aGlzLmNhbnZhcy5wYXJlbnRFbGVtZW50O1xuICAgIGlmICghcGFyZW50KSByZXR1cm47XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDIyMCwgcGFyZW50LmNsaWVudFdpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMTIwLCBwYXJlbnQuY2xpZW50SGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChoICogZHByKTtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS53aWR0aCA9IGAke3d9cHhgO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLmhlaWdodCA9IGAke2h9cHhgO1xuICAgIGlmICh0aGlzLmMyZCkge1xuICAgICAgdGhpcy5jMmQuc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgICB9XG5cbiAgICBjb25zdCBjb2xzID0gODtcbiAgICBjb25zdCByb3dzID0gNjtcbiAgICBjb25zdCBwYWQgPSAyMDtcbiAgICBjb25zdCBjZWxsU2l6ZSA9IE1hdGguZmxvb3IoTWF0aC5taW4oKHcgLSBwYWQgKiAyKSAvIGNvbHMsIChoIC0gcGFkICogMikgLyByb3dzKSk7XG4gICAgY29uc3QgZ3JpZFcgPSBjZWxsU2l6ZSAqIGNvbHM7XG4gICAgY29uc3QgZ3JpZEggPSBjZWxsU2l6ZSAqIHJvd3M7XG4gICAgdGhpcy5ncmlkUmVjdCA9IHtcbiAgICAgIHg6IE1hdGguZmxvb3IoKHcgLSBncmlkVykgKiAwLjUpLFxuICAgICAgeTogTWF0aC5mbG9vcigoaCAtIGdyaWRIKSAqIDAuNSksXG4gICAgICBjZWxsVzogY2VsbFNpemUsXG4gICAgICBjZWxsSDogY2VsbFNpemUsXG4gICAgICBjb2xzLFxuICAgICAgcm93cyxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lICs9IGR0O1xuICAgIGZvciAoY29uc3QgcnVuIG9mIHRoaXMucGFja2VkUnVucykge1xuICAgICAgaWYgKHJ1bi5wb3BBbmltID4gMCkgcnVuLnBvcEFuaW0gPSBNYXRoLm1heCgwLCBydW4ucG9wQW5pbSAtIGR0ICogMyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuaW1hZ2VDb21wbGV0ZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5pbWFnZUNvbXBsZXRlVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5pbWFnZUNvbXBsZXRlVGltZXIgPD0gMCkge1xuICAgICAgICBpZiAodGhpcy5pbWFnZUluZGV4ICsgMSA8IFJMRV9JTUFHRVMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5sb2FkSW1hZ2UodGhpcy5pbWFnZUluZGV4ICsgMSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jdHgub25TdGFnZUNvbXBsZXRlKDIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmMyZDtcbiAgICBjb25zdCBjYW52YXMgPSB0aGlzLmNhbnZhcztcbiAgICBpZiAoIWcgfHwgIWNhbnZhcykgcmV0dXJuO1xuICAgIGNvbnN0IHcgPSBjYW52YXMuY2xpZW50V2lkdGg7XG4gICAgY29uc3QgaCA9IGNhbnZhcy5jbGllbnRIZWlnaHQ7XG5cbiAgICBnLmZpbGxTdHlsZSA9ICcjMEYxNzJBJztcbiAgICBnLmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgY29uc3QgeyB4OiBneCwgeTogZ3ksIGNlbGxXLCBjZWxsSCwgY29scywgcm93cyB9ID0gdGhpcy5ncmlkUmVjdDtcblxuICAgIC8vIERyYXcgcmF3IHVucGFja2VkIHBpeGVsc1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgcm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IGNvbHM7IGMrKykge1xuICAgICAgICBpZiAodGhpcy5jZWxsUGFja2VkW3JdPy5bY10pIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBwID0gUEFMRVRURVt0aGlzLmdyaWRbcl1bY11dO1xuICAgICAgICBjb25zdCBweCA9IGd4ICsgYyAqIGNlbGxXO1xuICAgICAgICBjb25zdCBweSA9IGd5ICsgciAqIGNlbGxIO1xuICAgICAgICBnLmZpbGxTdHlsZSA9IHAuaGV4O1xuICAgICAgICBnLmZpbGxSZWN0KHB4ICsgMiwgcHkgKyAyLCBjZWxsVyAtIDQsIGNlbGxIIC0gNCk7XG5cbiAgICAgICAgZy5zdHJva2VTdHlsZSA9ICdyZ2JhKDE1LCAyMywgNDIsIDAuNDUpJztcbiAgICAgICAgZy5saW5lV2lkdGggPSAxLjU7XG4gICAgICAgIGcuc3Ryb2tlUmVjdChweCArIDIsIHB5ICsgMiwgY2VsbFcgLSA0LCBjZWxsSCAtIDQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyYXcgcGFja2VkIFJMRSBwaWxsc1xuICAgIGZvciAoY29uc3QgcnVuIG9mIHRoaXMucGFja2VkUnVucykge1xuICAgICAgY29uc3QgcCA9IFBBTEVUVEVbcnVuLmNvbG9yS2V5XTtcbiAgICAgIGNvbnN0IGNvdW50ID0gcnVuLmVuZENvbCAtIHJ1bi5zdGFydENvbCArIDE7XG4gICAgICBjb25zdCByeCA9IGd4ICsgcnVuLnN0YXJ0Q29sICogY2VsbFcgKyAzO1xuICAgICAgY29uc3QgcnkgPSBneSArIHJ1bi5yb3cgKiBjZWxsSCArIDM7XG4gICAgICBjb25zdCBydyA9IGNvdW50ICogY2VsbFcgLSA2O1xuICAgICAgY29uc3QgcmggPSBjZWxsSCAtIDY7XG5cbiAgICAgIGcuc2F2ZSgpO1xuICAgICAgY29uc3QgYm91bmNlID0gMSArIE1hdGguc2luKHJ1bi5wb3BBbmltICogTWF0aC5QSSkgKiAwLjA2O1xuICAgICAgY29uc3QgY3ggPSByeCArIHJ3ICogMC41O1xuICAgICAgY29uc3QgY3kgPSByeSArIHJoICogMC41O1xuICAgICAgZy50cmFuc2xhdGUoY3gsIGN5KTtcbiAgICAgIGcuc2NhbGUoYm91bmNlLCBib3VuY2UpO1xuICAgICAgZy50cmFuc2xhdGUoLWN4LCAtY3kpO1xuXG4gICAgICB0aGlzLnJvdW5kUmVjdChnLCByeCwgcnksIHJ3LCByaCwgMTApO1xuICAgICAgZy5maWxsU3R5bGUgPSBwLmhleDtcbiAgICAgIGcuZmlsbCgpO1xuICAgICAgZy5saW5lV2lkdGggPSAyLjU7XG4gICAgICBnLnN0cm9rZVN0eWxlID0gJyMxMEI5ODEnO1xuICAgICAgZy5zdHJva2UoKTtcblxuICAgICAgLy8gTGFiZWwgaW5zaWRlIHBpbGxcbiAgICAgIGcuZmlsbFN0eWxlID0gcC50ZXh0SGV4O1xuICAgICAgZy50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGcudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjb25zdCBsYWJlbCA9IGNvdW50ID49IDIgPyBgJHtjb3VudH0gXHUwMEQ3ICR7cC5uYW1lfWAgOiBgMVx1MDBEN2A7XG4gICAgICBjb25zdCBmb250U2l6ZSA9IE1hdGgubWF4KDExLCBNYXRoLm1pbigxNSwgTWF0aC5mbG9vcihjZWxsSCAqIDAuMzQpKSk7XG4gICAgICBnLmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBnLmZpbGxUZXh0KGxhYmVsLCBjeCwgY3kpO1xuICAgICAgZy5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBhY3RpdmUgZHJhZyBtYXJxdWVlXG4gICAgaWYgKHRoaXMuZHJhZ2dpbmcpIHtcbiAgICAgIGNvbnN0IHN0YXJ0Q29sID0gTWF0aC5taW4odGhpcy5kcmFnU3RhcnRDb2wsIHRoaXMuZHJhZ0VuZENvbCk7XG4gICAgICBjb25zdCBlbmRDb2wgPSBNYXRoLm1heCh0aGlzLmRyYWdTdGFydENvbCwgdGhpcy5kcmFnRW5kQ29sKTtcbiAgICAgIGNvbnN0IGNvdW50ID0gZW5kQ29sIC0gc3RhcnRDb2wgKyAxO1xuICAgICAgY29uc3QgcnggPSBneCArIHN0YXJ0Q29sICogY2VsbFcgKyAyO1xuICAgICAgY29uc3QgcnkgPSBneSArIHRoaXMuZHJhZ1JvdyAqIGNlbGxIICsgMjtcbiAgICAgIGNvbnN0IHJ3ID0gY291bnQgKiBjZWxsVyAtIDQ7XG4gICAgICBjb25zdCByaCA9IGNlbGxIIC0gNDtcblxuICAgICAgZy5zYXZlKCk7XG4gICAgICB0aGlzLnJvdW5kUmVjdChnLCByeCwgcnksIHJ3LCByaCwgOCk7XG4gICAgICBnLnN0cm9rZVN0eWxlID0gJyNGQUNDMTUnO1xuICAgICAgZy5saW5lV2lkdGggPSAzLjU7XG4gICAgICBnLnN0cm9rZSgpO1xuICAgICAgZy5maWxsU3R5bGUgPSAncmdiYSgyNTAsIDIwNCwgMjEsIDAuMTgpJztcbiAgICAgIGcuZmlsbCgpO1xuXG4gICAgICAvLyBGbG9hdGluZyBjb3VudCBwaWxsXG4gICAgICBjb25zdCBwID0gUEFMRVRURVt0aGlzLmRyYWdDb2xvcktleV07XG4gICAgICBjb25zdCB0YWcgPSBgJHtjb3VudH0gXHUwMEQ3ICR7cC5uYW1lfWA7XG4gICAgICBnLmZvbnQgPSAnNzAwIDEzcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjb25zdCB0dyA9IGcubWVhc3VyZVRleHQodGFnKS53aWR0aCArIDE4O1xuICAgICAgY29uc3QgdHggPSByeCArIHJ3ICogMC41IC0gdHcgKiAwLjU7XG4gICAgICBjb25zdCB0eSA9IE1hdGgubWF4KDYsIHJ5IC0gMzApO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoZywgdHgsIHR5LCB0dywgMjQsIDYpO1xuICAgICAgZy5maWxsU3R5bGUgPSAnIzBGMTcyQSc7XG4gICAgICBnLmZpbGwoKTtcbiAgICAgIGcuc3Ryb2tlU3R5bGUgPSAnI0ZBQ0MxNSc7XG4gICAgICBnLmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgIGcuc3Ryb2tlKCk7XG4gICAgICBnLmZpbGxTdHlsZSA9ICcjRkFDQzE1JztcbiAgICAgIGcudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBnLnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgZy5maWxsVGV4dCh0YWcsIHR4ICsgdHcgKiAwLjUsIHR5ICsgMTIpO1xuICAgICAgZy5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgZzogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oeCArIHIsIHkpO1xuICAgIGcuYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgZy5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCByKTtcbiAgICBnLmFyY1RvKHgsIHkgKyBoLCB4LCB5LCByKTtcbiAgICBnLmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXR1c1N1bW1hcnkoKTogUmVjb3JkPHN0cmluZywgdW5rbm93bj4ge1xuICAgIHJldHVybiB7XG4gICAgICBpbWFnZTogUkxFX0lNQUdFU1t0aGlzLmltYWdlSW5kZXhdPy5maWxlbmFtZSxcbiAgICAgIHBhY2tlZFJ1bnM6IHRoaXMucGFja2VkUnVucy5sZW5ndGgsXG4gICAgICByZW1haW5pbmdNdWx0aVJ1bnM6IHRoaXMuY291bnRSZW1haW5pbmdNdWx0aVJ1bnMoKSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENPTkNFUFRTIH0gZnJvbSAnLi9jb25jZXB0cyc7XG5pbXBvcnQgeyBTdHVkaW9Tb3VuZCB9IGZyb20gJy4vc291bmQnO1xuaW1wb3J0IHsgSHVmZm1hblN0YWdlIH0gZnJvbSAnLi9zdGFnZXMvaHVmZm1hbic7XG5pbXBvcnQgeyBMb3NzeVN0YWdlIH0gZnJvbSAnLi9zdGFnZXMvbG9zc3knO1xuaW1wb3J0IHsgUmxlU3RhZ2UgfSBmcm9tICcuL3N0YWdlcy9ybGUnO1xuaW1wb3J0IHR5cGUge1xuICBDb25jZXB0SWQsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTdGFnZUNvbnRleHQsXG4gIFN0YWdlQ29udHJvbGxlcixcbiAgU3RhZ2VJZCxcbiAgU3R1ZGlvU2F2ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU3R1ZGlvU2F2ZSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICB1bmxvY2tlZFN0YWdlOiAxLFxuICBjb21wbGV0ZWRTdGFnZXM6IFtdLFxuICBzZWVuQ29uY2VwdHM6IFtdLFxuICB0b3RhbEJpdHNTYXZlZDogMCxcbn07XG5cbmNsYXNzIEJpdFBhY2tlckFwcCB7XG4gIHByaXZhdGUgc291bmQgPSBuZXcgU3R1ZGlvU291bmQoKTtcbiAgcHJpdmF0ZSBzYXZlOiBTdHVkaW9TYXZlID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIGN1cnJlbnRTdGFnZUlkOiBTdGFnZUlkID0gMTtcbiAgcHJpdmF0ZSBhY3RpdmVTdGFnZTogU3RhZ2VDb250cm9sbGVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBkb3dubG9hZFByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBiaXRzU2F2ZWQgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIG1vZGFsT3BlbiA9IGZhbHNlO1xuICBwcml2YXRlIG9uTW9kYWxEaXNtaXNzOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBvbkNyYXNoUmV0cnk6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgYmdDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnVGltZSA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZlRpbWUgPSAwO1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIC8vIERPTSBFbGVtZW50c1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhcHBTaGVsbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzdGFnZUhvc3Q6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHV0b3JpYWxCYW5uZXI6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZG93bmxvYWRGaWxsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRvd25sb2FkTGFiZWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NvcmVFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGd1aWRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN0YWdlVGFiczogSFRNTEJ1dHRvbkVsZW1lbnRbXSA9IFtdO1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNyYXNoTW9kYWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3VtbWFyeU1vZGFsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRvYXN0RWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG5cbiAgcHVibGljIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5jYWNoZURvbSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMucmVzaXplQmcoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG5cbiAgICAvLyBIeWRyYXRlIHNhdmVkIHByb2dyZXNzIGRlZmVuc2l2ZWx5XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFN0dWRpb1NhdmU+PignYml0X3BhY2tlcl9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChsb2FkZWQgJiYgdHlwZW9mIGxvYWRlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlID0ge1xuICAgICAgICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgICAgICAgIC4uLmxvYWRlZCxcbiAgICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuaGlnaFNjb3JlKSA/IE51bWJlcihsb2FkZWQuaGlnaFNjb3JlKSA6IDAsXG4gICAgICAgICAgdW5sb2NrZWRTdGFnZTpcbiAgICAgICAgICAgIGxvYWRlZC51bmxvY2tlZFN0YWdlID09PSAxIHx8IGxvYWRlZC51bmxvY2tlZFN0YWdlID09PSAyIHx8IGxvYWRlZC51bmxvY2tlZFN0YWdlID09PSAzXG4gICAgICAgICAgICAgID8gbG9hZGVkLnVubG9ja2VkU3RhZ2VcbiAgICAgICAgICAgICAgOiAxLFxuICAgICAgICAgIGNvbXBsZXRlZFN0YWdlczogQXJyYXkuaXNBcnJheShsb2FkZWQuY29tcGxldGVkU3RhZ2VzKSA/IGxvYWRlZC5jb21wbGV0ZWRTdGFnZXMgOiBbXSxcbiAgICAgICAgICBzZWVuQ29uY2VwdHM6IEFycmF5LmlzQXJyYXkobG9hZGVkLnNlZW5Db25jZXB0cykgPyBsb2FkZWQuc2VlbkNvbmNlcHRzIDogW10sXG4gICAgICAgICAgdG90YWxCaXRzU2F2ZWQ6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQudG90YWxCaXRzU2F2ZWQpID8gTnVtYmVyKGxvYWRlZC50b3RhbEJpdHNTYXZlZCkgOiAwLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbGJhY2sgdG8gZGVmYXVsdCBzYXZlXG4gICAgfVxuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBiaXRfcGFja2VyX3NhdmU6IHRoaXMuc2F2ZSB9KSwgeyBpbnRlcnZhbE1zOiAxMjAwMCB9KTtcbiAgICB0aGlzLnVwZGF0ZVN0YWdlVGFicygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuXG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gQ29udGludWUgd2l0aCBmYWxsYmFjayBmb250cyBpZiBuZWVkZWRcbiAgICB9XG5cbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKChub3cpID0+IHRoaXMubG9vcChub3cpKTtcbiAgfVxuXG4gIHByaXZhdGUgY2FjaGVEb20oKTogdm9pZCB7XG4gICAgdGhpcy5iZ0NhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiZy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gICAgdGhpcy5iZ0N0eCA9IHRoaXMuYmdDYW52YXMgPyB0aGlzLmJnQ2FudmFzLmdldENvbnRleHQoJzJkJykgOiBudWxsO1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmFwcFNoZWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FwcC1zaGVsbCcpO1xuICAgIHRoaXMuc3RhZ2VIb3N0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLWhvc3QnKTtcbiAgICB0aGlzLnR1dG9yaWFsQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R1dG9yaWFsLWJhbm5lcicpO1xuICAgIHRoaXMuZG93bmxvYWRGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rvd25sb2FkLWZpbGwnKTtcbiAgICB0aGlzLmRvd25sb2FkTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG93bmxvYWQtbGFiZWwnKTtcbiAgICB0aGlzLnNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJyk7XG4gICAgdGhpcy5tdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgIHRoaXMuZ3VpZGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWd1aWRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgIHRoaXMuc3RhZ2VUYWJzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuc3RhZ2UtdGFiJykpIGFzIEhUTUxCdXR0b25FbGVtZW50W107XG5cbiAgICB0aGlzLmNvbmNlcHRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW1vZGFsJyk7XG4gICAgdGhpcy5jcmFzaE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NyYXNoLW1vZGFsJyk7XG4gICAgdGhpcy5zdW1tYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1tb2RhbCcpO1xuICAgIHRoaXMudG9hc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdHVkaW8tdG9hc3QnKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKTtcbiAgICBzdGFydEJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0TmV3R2FtZSgpKTtcblxuICAgIHRoaXMubXV0ZUJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5ndWlkZUJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgY29uc3QgbWFwOiBSZWNvcmQ8U3RhZ2VJZCwgQ29uY2VwdElkPiA9IHsgMTogJ2h1ZmZtYW4nLCAyOiAncmxlJywgMzogJ2pwZWcnIH07XG4gICAgICB0aGlzLm9wZW5Db25jZXB0TW9kYWwobWFwW3RoaXMuY3VycmVudFN0YWdlSWRdLCB0cnVlKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3RhZ2VUYWJzLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBpZCA9IE51bWJlcihidG4uZGF0YXNldC5zdGFnZSkgYXMgU3RhZ2VJZDtcbiAgICAgICAgaWYgKGlkIDw9IHRoaXMuc2F2ZS51bmxvY2tlZFN0YWdlKSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgICAgICB0aGlzLmxvYWRTdGFnZShpZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5RXJyb3IoKTtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdChgQ29tcGxldGUgU3RhZ2UgJHtpZCAtIDF9IHRvIHVubG9jayB0aGlzIHRvb2whYCwgJ2luZm8nKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtY2xvc2UnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jbG9zZUNvbmNlcHRNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jcmFzaC1yZXRyeScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheUNsaWNrKCk7XG4gICAgICBpZiAodGhpcy5jcmFzaE1vZGFsKSB0aGlzLmNyYXNoTW9kYWwuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgICBjb25zdCBjYiA9IHRoaXMub25DcmFzaFJldHJ5O1xuICAgICAgdGhpcy5vbkNyYXNoUmV0cnkgPSBudWxsO1xuICAgICAgY2I/LigpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5LWFnYWluJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5Q2xpY2soKTtcbiAgICAgIGlmICh0aGlzLnN1bW1hcnlNb2RhbCkgdGhpcy5zdW1tYXJ5TW9kYWwuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgICB0aGlzLnNjb3JlID0gMDtcbiAgICAgIHRoaXMuYml0c1NhdmVkID0gMDtcbiAgICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZFNjb3JlKCk7XG4gICAgICB0aGlzLmxvYWRTdGFnZSgxKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnJlc2l6ZUJnKCk7XG4gICAgICB0aGlzLmFjdGl2ZVN0YWdlPy5yZXNpemUoKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0TmV3R2FtZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMubW9kYWxPcGVuICYmIHRoaXMuY29uY2VwdE1vZGFsPy5zdHlsZS5kaXNwbGF5ID09PSAnZmxleCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jbG9zZUNvbmNlcHRNb2RhbCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXdHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc291bmQudW5sb2NrKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5UHJvZ3Jlc3NGaWxsKCk7XG4gICAgdGhpcy5zb3VuZC5zdGFydEJnbSgpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5iaXRzU2F2ZWQgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIGlmICh0aGlzLnRpdGxlT3ZlcmxheSkgdGhpcy50aXRsZU92ZXJsYXkuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICBpZiAodGhpcy5hcHBTaGVsbCkgdGhpcy5hcHBTaGVsbC5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuICAgIGlmICh0aGlzLnN1bW1hcnlNb2RhbCkgdGhpcy5zdW1tYXJ5TW9kYWwuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB0aGlzLnVwZGF0ZUh1ZFNjb3JlKCk7XG4gICAgdGhpcy5sb2FkU3RhZ2UoMSk7XG4gIH1cblxuICBwdWJsaWMgbG9hZFN0YWdlKHN0YWdlSWQ6IFN0YWdlSWQpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZVN0YWdlPy51bm1vdW50KCk7XG4gICAgdGhpcy5hY3RpdmVTdGFnZSA9IG51bGw7XG4gICAgdGhpcy5jdXJyZW50U3RhZ2VJZCA9IHN0YWdlSWQ7XG4gICAgdGhpcy51cGRhdGVTdGFnZVRhYnMoKTtcblxuICAgIGlmICghdGhpcy5zdGFnZUhvc3QpIHJldHVybjtcbiAgICBjb25zdCBzdGFnZUN0eCA9IHRoaXMuY3JlYXRlU3RhZ2VDb250ZXh0KCk7XG4gICAgaWYgKHN0YWdlSWQgPT09IDEpIHtcbiAgICAgIHRoaXMuYWN0aXZlU3RhZ2UgPSBuZXcgSHVmZm1hblN0YWdlKHN0YWdlQ3R4LCB0aGlzLnNvdW5kKTtcbiAgICB9IGVsc2UgaWYgKHN0YWdlSWQgPT09IDIpIHtcbiAgICAgIHRoaXMuYWN0aXZlU3RhZ2UgPSBuZXcgUmxlU3RhZ2Uoc3RhZ2VDdHgsIHRoaXMuc291bmQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFjdGl2ZVN0YWdlID0gbmV3IExvc3N5U3RhZ2Uoc3RhZ2VDdHgsIHRoaXMuc291bmQpO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZVN0YWdlLm1vdW50KHRoaXMuc3RhZ2VIb3N0KTtcbiAgICB0aGlzLmFjdGl2ZVN0YWdlLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVTdGFnZUNvbnRleHQoKTogU3RhZ2VDb250ZXh0IHtcbiAgICByZXR1cm4ge1xuICAgICAgYWRkU2NvcmU6IChwb2ludHM6IG51bWJlciwgYml0cyA9IDApID0+IHtcbiAgICAgICAgdGhpcy5zY29yZSArPSBwb2ludHM7XG4gICAgICAgIHRoaXMuYml0c1NhdmVkICs9IGJpdHM7XG4gICAgICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5zYXZlLmhpZ2hTY29yZSkge1xuICAgICAgICAgIHRoaXMuc2F2ZS5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc2F2ZS50b3RhbEJpdHNTYXZlZCArPSBiaXRzO1xuICAgICAgICB0aGlzLnVwZGF0ZUh1ZFNjb3JlKCk7XG4gICAgICB9LFxuICAgICAgc2V0RG93bmxvYWRQcm9ncmVzczogKHBlcmNlbnQ6IG51bWJlciwgbGFiZWw/OiBzdHJpbmcpID0+IHtcbiAgICAgICAgdGhpcy5kb3dubG9hZFByb2dyZXNzID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBwZXJjZW50KSk7XG4gICAgICAgIGlmICh0aGlzLmRvd25sb2FkRmlsbCkge1xuICAgICAgICAgIHRoaXMuZG93bmxvYWRGaWxsLnN0eWxlLndpZHRoID0gYCR7dGhpcy5kb3dubG9hZFByb2dyZXNzfSVgO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLmRvd25sb2FkTGFiZWwgJiYgbGFiZWwpIHtcbiAgICAgICAgICB0aGlzLmRvd25sb2FkTGFiZWwudGV4dENvbnRlbnQgPSBsYWJlbDtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHNob3dDb25jZXB0OiAoaWQ6IENvbmNlcHRJZCwgb25EaXNtaXNzPzogKCkgPT4gdm9pZCkgPT4ge1xuICAgICAgICB0aGlzLm9wZW5Db25jZXB0TW9kYWwoaWQsIGZhbHNlLCBvbkRpc21pc3MpO1xuICAgICAgfSxcbiAgICAgIHNob3dUb2FzdDogKG1lc3NhZ2U6IHN0cmluZywgdG9uZSA9ICdpbmZvJykgPT4ge1xuICAgICAgICB0aGlzLnNob3dUb2FzdChtZXNzYWdlLCB0b25lKTtcbiAgICAgIH0sXG4gICAgICBvblN0YWdlQ29tcGxldGU6IChzdGFnZTogU3RhZ2VJZCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuc2F2ZS5jb21wbGV0ZWRTdGFnZXMuaW5jbHVkZXMoc3RhZ2UpKSB7XG4gICAgICAgICAgdGhpcy5zYXZlLmNvbXBsZXRlZFN0YWdlcy5wdXNoKHN0YWdlKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoc3RhZ2UgPT09IDEgJiYgdGhpcy5zYXZlLnVubG9ja2VkU3RhZ2UgPCAyKSB7XG4gICAgICAgICAgdGhpcy5zYXZlLnVubG9ja2VkU3RhZ2UgPSAyO1xuICAgICAgICB9IGVsc2UgaWYgKHN0YWdlID09PSAyICYmIHRoaXMuc2F2ZS51bmxvY2tlZFN0YWdlIDwgMykge1xuICAgICAgICAgIHRoaXMuc2F2ZS51bmxvY2tlZFN0YWdlID0gMztcbiAgICAgICAgfVxuICAgICAgICB2b2lkIHNhdmVTdGF0ZSgnYml0X3BhY2tlcl9zYXZlJywgdGhpcy5zYXZlKTtcbiAgICAgICAgdGhpcy51cGRhdGVTdGFnZVRhYnMoKTtcblxuICAgICAgICBpZiAoc3RhZ2UgPT09IDEpIHtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdCgnU3RhZ2UgMSBDb21wbGV0ZSEgUnVuLUxlbmd0aCBFbmNvZGluZyBUb29sIFVubG9ja2VkIScsICdzdWNjZXNzJyk7XG4gICAgICAgICAgdGhpcy5sb2FkU3RhZ2UoMik7XG4gICAgICAgIH0gZWxzZSBpZiAoc3RhZ2UgPT09IDIpIHtcbiAgICAgICAgICB0aGlzLnNob3dUb2FzdCgnU3RhZ2UgMiBDb21wbGV0ZSEgTG9zc3kgJiBQc3ljaG9hY291c3RpYyBXb3JrYmVuY2ggVW5sb2NrZWQhJywgJ3N1Y2Nlc3MnKTtcbiAgICAgICAgICB0aGlzLmxvYWRTdGFnZSgzKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob3dHcmFkdWF0aW9uU3VtbWFyeSgpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgb25TeXN0ZW1DcmFzaDogKHJlYXNvbjogc3RyaW5nLCBvblJldHJ5OiAoKSA9PiB2b2lkKSA9PiB7XG4gICAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICAgIHRoaXMub25DcmFzaFJldHJ5ID0gb25SZXRyeTtcbiAgICAgICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgICAgICBjb25zdCBtc2dFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjcmFzaC1yZWFzb24nKTtcbiAgICAgICAgaWYgKG1zZ0VsKSBtc2dFbC50ZXh0Q29udGVudCA9IHJlYXNvbjtcbiAgICAgICAgaWYgKHRoaXMuY3Jhc2hNb2RhbCkgdGhpcy5jcmFzaE1vZGFsLnN0eWxlLmRpc3BsYXkgPSAnZmxleCc7XG4gICAgICB9LFxuICAgICAgaXNUdXRvcmlhbEFjdGl2ZTogKCkgPT4gdGhpcy5jdXJyZW50U3RhZ2VJZCA9PT0gMSxcbiAgICAgIHNldFR1dG9yaWFsQmFubmVyOiAodGV4dDogc3RyaW5nIHwgbnVsbCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMudHV0b3JpYWxCYW5uZXIpIHJldHVybjtcbiAgICAgICAgaWYgKHRleHQpIHtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICAgICAgICB0aGlzLnR1dG9yaWFsQmFubmVyLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudHV0b3JpYWxCYW5uZXIuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuQ29uY2VwdE1vZGFsKGlkOiBDb25jZXB0SWQsIGZvcmNlOiBib29sZWFuLCBvbkRpc21pc3M/OiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgY29uc3QgY2FyZCA9IENPTkNFUFRTW2lkXTtcbiAgICBpZiAoIWNhcmQgfHwgIXRoaXMuY29uY2VwdE1vZGFsKSB7XG4gICAgICBvbkRpc21pc3M/LigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICghZm9yY2UgJiYgdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhpZCkpIHtcbiAgICAgIG9uRGlzbWlzcz8uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcyhpZCkpIHtcbiAgICAgIHRoaXMuc2F2ZS5zZWVuQ29uY2VwdHMucHVzaChpZCk7XG4gICAgfVxuXG4gICAgY29uc3QgYmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1iYWRnZScpO1xuICAgIGNvbnN0IHRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGl0bGUnKTtcbiAgICBjb25zdCBzdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1zdWJ0aXRsZScpO1xuICAgIGNvbnN0IGJvZHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1ib2R5Jyk7XG4gICAgY29uc3QgcmVhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXJlYWx3b3JsZCcpO1xuICAgIGNvbnN0IHZvY2FiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdm9jYWInKTtcbiAgICBjb25zdCBjdGEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtY2xvc2UnKTtcblxuICAgIGlmIChiYWRnZSkgYmFkZ2UudGV4dENvbnRlbnQgPSBjYXJkLmJhZGdlO1xuICAgIGlmICh0aXRsZSkgdGl0bGUudGV4dENvbnRlbnQgPSBjYXJkLnRpdGxlO1xuICAgIGlmIChzdWIpIHN1Yi50ZXh0Q29udGVudCA9IGNhcmQuc3VidGl0bGU7XG4gICAgaWYgKGJvZHkpIGJvZHkudGV4dENvbnRlbnQgPSBjYXJkLnN1bW1hcnk7XG4gICAgaWYgKHJlYWwpIHJlYWwudGV4dENvbnRlbnQgPSBjYXJkLnJlYWxXb3JsZDtcbiAgICBpZiAodm9jYWIpIHtcbiAgICAgIHZvY2FiLmlubmVySFRNTCA9IGNhcmQudm9jYWJcbiAgICAgICAgLm1hcChcbiAgICAgICAgICAodikgPT5cbiAgICAgICAgICAgIGA8ZGl2IGNsYXNzPVwidm9jYWItY2hpcFwiPjxzdHJvbmc+JHt2LnRlcm19Ojwvc3Ryb25nPiA8c3Bhbj4ke3YubWVhbmluZ308L3NwYW4+PC9kaXY+YCxcbiAgICAgICAgKVxuICAgICAgICAuam9pbignJyk7XG4gICAgfVxuICAgIGlmIChjdGEpIGN0YS50ZXh0Q29udGVudCA9IGNhcmQuY3RhTGFiZWw7XG5cbiAgICB0aGlzLm9uTW9kYWxEaXNtaXNzID0gb25EaXNtaXNzIHx8IG51bGw7XG4gICAgdGhpcy5tb2RhbE9wZW4gPSB0cnVlO1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLnN0eWxlLmRpc3BsYXkgPSAnZmxleCc7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VDb25jZXB0TW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY29uY2VwdE1vZGFsKSB0aGlzLmNvbmNlcHRNb2RhbC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgY29uc3QgY2IgPSB0aGlzLm9uTW9kYWxEaXNtaXNzO1xuICAgIHRoaXMub25Nb2RhbERpc21pc3MgPSBudWxsO1xuICAgIGNiPy4oKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0dyYWR1YXRpb25TdW1tYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLm1vZGFsT3BlbiA9IHRydWU7XG4gICAgdGhpcy5zb3VuZC5wbGF5UHJvZ3Jlc3NGaWxsKCk7XG4gICAgY29uc3Qgc2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXNjb3JlJyk7XG4gICAgY29uc3QgYml0c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYml0cycpO1xuICAgIGNvbnN0IHJhbmtFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXJhbmsnKTtcbiAgICBpZiAoc2NvcmVFbCkgc2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICBpZiAoYml0c0VsKSBiaXRzRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLmJpdHNTYXZlZC50b0xvY2FsZVN0cmluZygpfSBiaXRzYDtcbiAgICBpZiAocmFua0VsKSByYW5rRWwudGV4dENvbnRlbnQgPSB0aGlzLmdldEVuZ2luZWVyUmFuaygpO1xuICAgIGlmICh0aGlzLnN1bW1hcnlNb2RhbCkgdGhpcy5zdW1tYXJ5TW9kYWwuc3R5bGUuZGlzcGxheSA9ICdmbGV4JztcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RW5naW5lZXJSYW5rKCk6IHN0cmluZyB7XG4gICAgaWYgKHRoaXMuc2NvcmUgPj0gMjIwMCkgcmV0dXJuICdMZWFkIENvbXByZXNzaW9uIEFyY2hpdGVjdCc7XG4gICAgaWYgKHRoaXMuc2NvcmUgPj0gMTQwMCkgcmV0dXJuICdTZW5pb3IgQml0IFBhY2tlcic7XG4gICAgcmV0dXJuICdKdW5pb3IgQ29tcHJlc3Npb24gRW5naW5lZXInO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnc3VjY2VzcycgfCAnd2FybicgfCAnZXJyb3InKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRvYXN0RWwpIHJldHVybjtcbiAgICB0aGlzLnRvYXN0RWwudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc05hbWUgPSBgc3R1ZGlvLXRvYXN0IHNob3cgdG9uZS0ke3RvbmV9YDtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHRoaXMudG9hc3RFbCkgdGhpcy50b2FzdEVsLmNsYXNzTmFtZSA9ICdzdHVkaW8tdG9hc3QnO1xuICAgIH0sIDMyMDApO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWRTY29yZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY29yZUVsKSB7XG4gICAgICB0aGlzLnNjb3JlRWwudGV4dENvbnRlbnQgPSBgJHt0aGlzLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9IFBUU2A7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdGFnZVRhYnMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZVRhYnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBpZCA9IE51bWJlcihidG4uZGF0YXNldC5zdGFnZSkgYXMgU3RhZ2VJZDtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gaWQgPD0gdGhpcy5zYXZlLnVubG9ja2VkU3RhZ2U7XG4gICAgICBjb25zdCBhY3RpdmUgPSBpZCA9PT0gdGhpcy5jdXJyZW50U3RhZ2VJZDtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBhY3RpdmUpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsICF1bmxvY2tlZCk7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLWRpc2FibGVkJywgU3RyaW5nKCF1bmxvY2tlZCkpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5tdXRlQnRuKSByZXR1cm47XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnQXVkaW8gT24nO1xuICAgIHRoaXMubXV0ZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNpemVCZygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdDYW52YXMpIHJldHVybjtcbiAgICBjb25zdCBkcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gICAgY29uc3QgaCA9IHdpbmRvdy5pbm5lckhlaWdodDtcbiAgICB0aGlzLmJnQ2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh3ICogZHByKTtcbiAgICB0aGlzLmJnQ2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQoaCAqIGRwcik7XG4gICAgdGhpcy5iZ0NhbnZhcy5zdHlsZS53aWR0aCA9IGAke3d9cHhgO1xuICAgIHRoaXMuYmdDYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7aH1weGA7XG4gICAgaWYgKHRoaXMuYmdDdHgpIHtcbiAgICAgIHRoaXMuYmdDdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFuaW1hdGVkQmFja2Ryb3AoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYmdDdHg7XG4gICAgY29uc3QgYyA9IHRoaXMuYmdDYW52YXM7XG4gICAgaWYgKCFnIHx8ICFjKSByZXR1cm47XG4gICAgY29uc3QgdyA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG5cbiAgICBnLmZpbGxTdHlsZSA9ICcjMEIxMTIwJztcbiAgICBnLmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIGVuZ2luZWVyaW5nIGdyaWRcbiAgICBnLnN0cm9rZVN0eWxlID0gJ3JnYmEoNTYsIDE4OSwgMjQ4LCAwLjA2KSc7XG4gICAgZy5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHN0ZXAgPSAzNjtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHc7IHggKz0gc3RlcCkge1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHgsIDApO1xuICAgICAgZy5saW5lVG8oeCwgaCk7XG4gICAgICBnLnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8IGg7IHkgKz0gc3RlcCkge1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKDAsIHkpO1xuICAgICAgZy5saW5lVG8odywgeSk7XG4gICAgICBnLnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIGRlY29yYXRpdmUgYmluYXJ5LXRyZWUgbm9kZXMgJiBwaXhlbCBibG9ja3Mgb24gdGl0bGUgc2NyZWVuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBjb25zdCBjeCA9IHcgKiAwLjU7XG4gICAgICBjb25zdCB0b3BZID0gaCAqIDAuMTQ7XG4gICAgICBjb25zdCBub2RlcyA9IFtcbiAgICAgICAgeyB4OiBjeCwgeTogdG9wWSwgcjogMjIsIGNvbDogJyMxMEI5ODEnLCB0eHQ6ICcxMDAlJyB9LFxuICAgICAgICB7IHg6IGN4IC0gMTQwLCB5OiB0b3BZICsgOTUsIHI6IDE4LCBjb2w6ICcjMDZCNkQ0JywgdHh0OiAnMCcgfSxcbiAgICAgICAgeyB4OiBjeCArIDE0MCwgeTogdG9wWSArIDk1LCByOiAxOCwgY29sOiAnIzYzNjZGMScsIHR4dDogJzEnIH0sXG4gICAgICAgIHsgeDogY3ggLSAyMjAsIHk6IHRvcFkgKyAxODUsIHI6IDE2LCBjb2w6ICcjRjU5RTBCJywgdHh0OiAnRScgfSxcbiAgICAgICAgeyB4OiBjeCAtIDYwLCB5OiB0b3BZICsgMTg1LCByOiAxNiwgY29sOiAnIzM4QkRGOCcsIHR4dDogJ1QnIH0sXG4gICAgICAgIHsgeDogY3ggKyA2MCwgeTogdG9wWSArIDE4NSwgcjogMTYsIGNvbDogJyNFQzQ4OTknLCB0eHQ6ICdBJyB9LFxuICAgICAgICB7IHg6IGN4ICsgMjIwLCB5OiB0b3BZICsgMTg1LCByOiAxNiwgY29sOiAnIzEwQjk4MScsIHR4dDogJ1onIH0sXG4gICAgICBdO1xuICAgICAgY29uc3QgZWRnZXM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gW1xuICAgICAgICBbMCwgMV0sXG4gICAgICAgIFswLCAyXSxcbiAgICAgICAgWzEsIDNdLFxuICAgICAgICBbMSwgNF0sXG4gICAgICAgIFsyLCA1XSxcbiAgICAgICAgWzIsIDZdLFxuICAgICAgXTtcblxuICAgICAgZy5zYXZlKCk7XG4gICAgICBnLmdsb2JhbEFscGhhID0gMC4yODtcbiAgICAgIGcuc3Ryb2tlU3R5bGUgPSAnIzM4QkRGOCc7XG4gICAgICBnLmxpbmVXaWR0aCA9IDI7XG4gICAgICBmb3IgKGNvbnN0IFthLCBiXSBvZiBlZGdlcykge1xuICAgICAgICBjb25zdCBuYSA9IG5vZGVzW2FdO1xuICAgICAgICBjb25zdCBuYiA9IG5vZGVzW2JdO1xuICAgICAgICBjb25zdCBib2JBID0gTWF0aC5zaW4odGhpcy5iZ1RpbWUgKiAxLjUgKyBhKSAqIDU7XG4gICAgICAgIGNvbnN0IGJvYkIgPSBNYXRoLnNpbih0aGlzLmJnVGltZSAqIDEuNSArIGIpICogNTtcbiAgICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgICAgZy5tb3ZlVG8obmEueCwgbmEueSArIGJvYkEpO1xuICAgICAgICBnLmxpbmVUbyhuYi54LCBuYi55ICsgYm9iQik7XG4gICAgICAgIGcuc3Ryb2tlKCk7XG4gICAgICB9XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IG5vZGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG4gPSBub2Rlc1tpXTtcbiAgICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5iZ1RpbWUgKiAxLjUgKyBpKSAqIDU7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcuYXJjKG4ueCwgbi55ICsgYm9iLCBuLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgZy5maWxsU3R5bGUgPSAnIzFFMjkzQic7XG4gICAgICAgIGcuZmlsbCgpO1xuICAgICAgICBnLnN0cm9rZVN0eWxlID0gbi5jb2w7XG4gICAgICAgIGcubGluZVdpZHRoID0gMi41O1xuICAgICAgICBnLnN0cm9rZSgpO1xuICAgICAgICBnLmZpbGxTdHlsZSA9ICcjRjhGQUZDJztcbiAgICAgICAgZy5mb250ID0gJzcwMCAxMnB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgICAgICBnLnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgICBnLnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBnLmZpbGxUZXh0KG4udHh0LCBuLngsIG4ueSArIGJvYik7XG4gICAgICB9XG4gICAgICBnLnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgdGhpcy5iZ1RpbWUgKz0gZHQ7XG4gICAgdGhpcy5yZW5kZXJBbmltYXRlZEJhY2tkcm9wKCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5hY3RpdmVTdGFnZSkge1xuICAgICAgdGhpcy5hY3RpdmVTdGFnZS51cGRhdGUoZHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9vcChub3c6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3cgLSB0aGlzLmxhc3RSYWZUaW1lKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gbm93O1xuICAgIHRoaXMuc3RlcChkdCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCh0KSA9PiB0aGlzLmxvb3AodCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzdGFnZTogdGhpcy5jdXJyZW50U3RhZ2VJZCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBwcm9ncmVzczogdGhpcy5kb3dubG9hZFByb2dyZXNzLFxuICAgICAgYml0c1NhdmVkOiB0aGlzLmJpdHNTYXZlZCxcbiAgICAgIG1vZGFsT3BlbjogdGhpcy5tb2RhbE9wZW4sXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgcmFuazogdGhpcy5nZXRFbmdpbmVlclJhbmsoKSxcbiAgICAgICAgdW5sb2NrZWRTdGFnZTogdGhpcy5zYXZlLnVubG9ja2VkU3RhZ2UsXG4gICAgICAgIHR1dG9yaWFsRG9uZTogdGhpcy5zYXZlLnNlZW5Db25jZXB0cy5pbmNsdWRlcygnaHVmZm1hbicpLFxuICAgICAgfSxcbiAgICAgIHN0YWdlRGV0YWlsOiB0aGlzLmFjdGl2ZVN0YWdlID8gdGhpcy5hY3RpdmVTdGFnZS5nZXRTdGF0dXNTdW1tYXJ5KCkgOiB7fSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydFN0YWdlKHN0YWdlOiBTdGFnZUlkKSB7XG4gICAgICAgIGlmIChzZWxmLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgc2VsZi5zdGFydE5ld0dhbWUoKTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLnNhdmUudW5sb2NrZWRTdGFnZSA9IE1hdGgubWF4KHNlbGYuc2F2ZS51bmxvY2tlZFN0YWdlLCBzdGFnZSkgYXMgU3RhZ2VJZDtcbiAgICAgICAgc2VsZi5sb2FkU3RhZ2Uoc3RhZ2UpO1xuICAgICAgfSxcbiAgICAgIGRpc21pc3NNb2RhbCgpIHtcbiAgICAgICAgc2VsZi5jbG9zZUNvbmNlcHRNb2RhbCgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBCaXRQYWNrZXJBcHAoKTtcbnZvaWQgYXBwLmluaXQoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUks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
