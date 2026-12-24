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
  var VaultAudio = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.7,
        muteStorageKey: "mmv_muted"
      });
    }
    async initAndUnlock() {
      this.audio.unlock();
      if (!this.bgmLoaded) {
        this.bgmLoaded = true;
        try {
          await this.audio.load({ bgm: "assets/audio/bgm_synth.mp3" });
        } catch {
        }
      }
      if (!this.bgmStarted && !this.audio.isMuted()) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.9, fadeMs: 600 });
      }
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      if (!muted && this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.9, fadeMs: 300 });
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playTone(freqStart, freqEnd, duration, type, gainPeak, delay = 0) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
        });
      }
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.012, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
    playSelect() {
      this.playTone(720, 960, 0.045, "triangle", 0.16);
    }
    playBitToggle(bit) {
      if (bit === 1) {
        this.playTone(540, 810, 0.055, "sine", 0.18);
      } else {
        this.playTone(580, 390, 0.055, "sine", 0.16);
      }
    }
    playWriteEnable(on) {
      if (on) {
        this.playTone(320, 640, 0.08, "sawtooth", 0.12);
        this.playTone(640, 960, 0.07, "triangle", 0.14, 0.04);
      } else {
        this.playTone(620, 340, 0.08, "triangle", 0.14);
      }
    }
    playWritePulse(isOverwrite) {
      if (isOverwrite) {
        this.playTone(440, 660, 0.09, "sawtooth", 0.12);
        this.playTone(880, 1320, 0.13, "triangle", 0.18, 0.05);
      } else {
        this.playTone(380, 760, 0.11, "triangle", 0.18);
        this.playTone(760, 1140, 0.12, "sine", 0.16, 0.045);
      }
    }
    playReadPulse(bit) {
      const base = bit === 1 ? 880 : 587;
      this.playTone(base, base * 1.5, 0.12, "sine", 0.2);
      this.playTone(base * 2, base * 2, 0.09, "triangle", 0.09, 0.04);
    }
    playStepComplete() {
      this.playTone(659.25, 659.25, 0.09, "triangle", 0.18, 0);
      this.playTone(880, 880, 0.14, "triangle", 0.2, 0.07);
    }
    playMissionComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        this.playTone(freq, freq, 0.18, "triangle", 0.2, i * 0.085);
        this.playTone(freq * 2, freq * 2, 0.14, "sine", 0.07, i * 0.085);
      });
    }
    playGentleHint() {
      this.playTone(260, 210, 0.11, "sine", 0.14);
    }
  };

  // src/data/curriculum.ts
  var CONCEPTS = {
    latch: {
      id: "latch",
      kicker: "CONCEPT \xB7 FEEDBACK-LOOP LATCH",
      title: "How Electricity Remembers a 1 or 0",
      body: "Inside every memory cell is a tiny circuit called a feedback-loop latch. It feeds its own electrical output right back into its input\u2014like a switch that holds itself ON or OFF\u2014so it keeps remembering a 1 or 0 for as long as the chip has power.",
      realWorld: "Real-World Link: Static RAM (SRAM) inside modern CPUs uses feedback-loop latches to store data in just a few nanoseconds!"
    },
    decoder: {
      id: "decoder",
      kicker: "CONCEPT \xB7 ROW & COLUMN DECODER",
      title: "Pinpointing One Cell in a 2D Matrix",
      body: "Wiring 64 cells individually would take too many wires. Instead, a 2D RAM grid uses 8 Row wires and 8 Column wires. Only the single cell where the glowing Row beam and Column beam cross wakes up\u2014leaving every neighbor untouched.",
      realWorld: "Real-World Link: A single 16 GB RAM stick uses gigantic 2D matrices with thousands of rows and columns to find any byte instantly."
    },
    writeEnable: {
      id: "writeEnable",
      kicker: "CONCEPT \xB7 WRITE-ENABLE GATE",
      title: "Safe Reads vs. Clean Overwrites",
      body: "The Write-Enable wire acts like a security gate. When Write-Enable is ON, pulsing sends new electricity into the latch and cleanly overwrites the old bit. When Write-Enable is OFF, the gate stays locked so you can safely read the cell without changing it.",
      realWorld: "Real-World Link: Without a Write-Enable signal, simply checking your score or opening a file could accidentally erase it!"
    },
    dataBus: {
      id: "dataBus",
      kicker: "CONCEPT \xB7 DATA BUS",
      title: "The Shared Highway for Bits",
      body: "All memory cells share a common highway called the Data Bus. When you read a cell, its latch pushes its stored 1 or 0 out onto the Data Bus so the processor can use it.",
      realWorld: "Real-World Link: Modern computers use 64-bit Data Buses that carry 64 glowing bits side by side in a single clock tick."
    },
    byteEncoding: {
      id: "byteEncoding",
      kicker: "CONCEPT \xB7 8-BIT BYTES",
      title: "Turning 8 Latches into Letters & Colors",
      body: "One latch holds a single bit (0 or 1). Eight latches lined up in a row form 1 Byte (256 possible patterns). Computers use bytes to encode letters (ASCII), pixel colors (RGB), and game coordinates.",
      realWorld: "Real-World Link: Every letter you type in a text message is stored in your phone\u2019s RAM as an 8-bit byte!"
    }
  };
  var TUTORIAL_STEPS = [
    {
      id: "select_cell",
      title: "1. Aim the Row & Column Decoders",
      body: "Select cell R2, C3 to cross the glowing Row 2 and Column 3 decoder beams right on top of that latch.",
      tip: "Tap cell R2, C3 directly on the neon grid (or use the Row/Col +/\u2212 buttons).",
      highlightTarget: "grid",
      targetCell: { row: 2, col: 3 }
    },
    {
      id: "set_data_in",
      title: '2. Load a "1" onto Data Input',
      body: "Before writing to memory, set the Data Input wire to 1 so high voltage is ready at the latch gate.",
      tip: 'Press the "1" button under DATA IN (or press key 1).',
      highlightTarget: "dataIn",
      targetCell: { row: 2, col: 3 }
    },
    {
      id: "enable_write",
      title: "3. Flip Write-Enable ON",
      body: "Right now the memory vault is in safe READ mode. Turn WRITE-ENABLE ON to unlock the target cell for writing.",
      tip: "Click WRITE-ENABLE so it switches to ON \xB7 WRITE (or press W).",
      highlightTarget: "writeEnable",
      targetCell: { row: 2, col: 3 }
    },
    {
      id: "pulse_write",
      title: "4. Pulse the Wire to Store the Bit",
      body: "Send an electrical pulse down the Row & Column wires. Watch the latch loop at R2, C3 lock in the 1 and flash cyan!",
      tip: "Press PULSE WIRE (or Space / Enter).",
      highlightTarget: "pulse",
      targetCell: { row: 2, col: 3 }
    },
    {
      id: "safe_read",
      title: "5. Turn Write-Enable OFF & Safe-Read",
      body: "Now flip WRITE-ENABLE back OFF and press PULSE WIRE again. The latch outputs its stored 1 to the Data Bus without changing!",
      tip: "Switch WRITE-ENABLE OFF, then press PULSE WIRE.",
      highlightTarget: "writeEnable",
      targetCell: { row: 2, col: 3 }
    }
  ];
  var MISSIONS = [
    {
      id: "m1_overwrite",
      index: 0,
      title: "Clean Overwrite & Safe Read",
      shortDesc: "Practice updating a live memory cell without disturbing its neighbors.",
      conceptId: "writeEnable",
      sequence: [
        {
          op: "write",
          row: 1,
          col: 4,
          bit: 1,
          hint: "Write 1 into cell R1, C4 (Write-Enable ON, Data In = 1, then Pulse)."
        },
        {
          op: "overwrite",
          row: 1,
          col: 4,
          bit: 0,
          hint: "Clean Overwrite: Keep Write-Enable ON, set Data In = 0, and Pulse R1, C4 to replace the 1 with 0."
        },
        {
          op: "read",
          row: 1,
          col: 4,
          bit: 0,
          hint: "Safe Retrieval: Turn Write-Enable OFF and Pulse R1, C4 to read 0 onto the Data Bus."
        }
      ],
      completionTitle: "Clean Overwrite Mastered!",
      completionBody: "You replaced a stored 1 with a 0 inside the exact same feedback-loop latch, then read it safely onto the Data Bus\u2014all in a few dozen nanoseconds.",
      completionRealWorld: "Every time your score changes in a video game, RAM performs a clean overwrite just like that!"
    },
    {
      id: "m2_ascii_a",
      index: 1,
      title: "Store ASCII Letter 'A'",
      shortDesc: "Program Row R0 with the 8-bit ASCII byte 01000001 (65 = 'A'), then safely read R0, C7.",
      conceptId: "byteEncoding",
      targetRow: 0,
      targetBits: [0, 1, 0, 0, 0, 0, 0, 1],
      targetLabel: "ASCII 'A' (65)",
      verifyRead: { row: 0, col: 7, expectedBit: 1 },
      completionTitle: "Byte Stored: Letter 'A'!",
      completionBody: "Row R0 now holds 01000001\u2014the universal ASCII code for uppercase 'A'. Only two latches needed to be flipped to 1!",
      completionRealWorld: "When you type a document or chat message, each character sits in RAM as an 8-bit row of latches."
    },
    {
      id: "m3_ascii_hi",
      index: 2,
      title: "Store ASCII Letter 'H'",
      shortDesc: "Write 01001000 (72 = 'H') into Row R2 without altering Row R0, then safely read R2, C4.",
      conceptId: "decoder",
      targetRow: 2,
      targetBits: [0, 1, 0, 0, 1, 0, 0, 0],
      targetLabel: "ASCII 'H' (72)",
      verifyRead: { row: 2, col: 4, expectedBit: 1 },
      completionTitle: "Neighboring Rows Protected!",
      completionBody: "Because the Row & Column decoders only energize one intersection at a time, Row R0 kept 'A' safely intact while you stored 'H' in Row R2.",
      completionRealWorld: "Address isolation is why opening a new browser tab never scrambles the data in your other tabs."
    },
    {
      id: "m4_pixel_cyan",
      index: 3,
      title: "Program a Neon Pixel Byte",
      shortDesc: "Store brightness value 214 (11010110) in Row R4 to power a cyan screen pixel, then read R4, C0.",
      conceptId: "dataBus",
      targetRow: 4,
      targetBits: [1, 1, 0, 1, 0, 1, 1, 0],
      targetLabel: "CYAN PIXEL (214)",
      swatchColor: "#1ad6eb",
      verifyRead: { row: 4, col: 0, expectedBit: 1 },
      completionTitle: "Video RAM Pixel Lit!",
      completionBody: "You encoded brightness 214 (128+64+16+4+2) across 8 latches in Row R4 and sent a verification bit out on the Data Bus.",
      completionRealWorld: "Graphics cards use Video RAM (VRAM) matrices storing millions of RGB pixel bytes refreshed 60+ times every second."
    },
    {
      id: "m5_patch_sensor",
      index: 4,
      title: "Patch Corrupted Sensor Byte",
      shortDesc: "Row R6 holds 10110011. Cleanly overwrite just 2 bits to repair it to 10010111 (151), then read R6, C5.",
      seedCells: [
        { row: 6, col: 0, bit: 1 },
        { row: 6, col: 1, bit: 0 },
        { row: 6, col: 2, bit: 1 },
        { row: 6, col: 3, bit: 1 },
        { row: 6, col: 4, bit: 0 },
        { row: 6, col: 5, bit: 0 },
        { row: 6, col: 6, bit: 1 },
        { row: 6, col: 7, bit: 1 }
      ],
      targetRow: 6,
      targetBits: [1, 0, 0, 1, 0, 1, 1, 1],
      targetLabel: "SENSOR OK (151)",
      verifyRead: { row: 6, col: 5, expectedBit: 1 },
      completionTitle: "Memory Vault Architect Certified!",
      completionBody: "You repaired the sensor byte by overwriting only R6, C2 (1\u21920) and R6, C5 (0\u21921) while keeping all 6 healthy bits untouched. Free Lab Mode is now unlocked!",
      completionRealWorld: "Spacecraft and servers use Error-Correcting Code (ECC) RAM to detect and overwrite single flipped bits in nanoseconds."
    }
  ];

  // src/renderer.ts
  var RamMatrixRenderer = class {
    canvas;
    ctx;
    bgImage = null;
    bgLoaded = false;
    width = 640;
    height = 480;
    dpr = 1;
    geom = {
      originX: 80,
      originY: 60,
      cellSize: 48,
      gap: 6,
      step: 54,
      gridSize: 432,
      decoderLeft: 20,
      decoderTop: 14,
      byteColX: 520,
      showByteCol: true
    };
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      const img = new Image();
      img.src = "assets/bg_circuit.png";
      img.onload = () => {
        this.bgImage = img;
        this.bgLoaded = true;
      };
    }
    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      this.width = Math.max(240, Math.floor(rect.width));
      this.height = Math.max(200, Math.floor(rect.height));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.computeGeometry();
    }
    computeGeometry() {
      const compact = this.width < 460 || this.height < 340;
      const showByteCol = this.width >= 430;
      const leftPad = compact ? 42 : 66;
      const topPad = compact ? 38 : 58;
      const rightPad = showByteCol ? compact ? 74 : 96 : 14;
      const bottomPad = compact ? 24 : 38;
      const availW = Math.max(160, this.width - leftPad - rightPad);
      const availH = Math.max(160, this.height - topPad - bottomPad);
      const maxGrid = Math.min(availW, availH, 560);
      const gap = maxGrid < 280 ? 3 : maxGrid < 380 ? 5 : 7;
      const cellSize = Math.max(20, Math.floor((maxGrid - gap * 7) / 8));
      const step = cellSize + gap;
      const gridSize = cellSize * 8 + gap * 7;
      const totalW = leftPad + gridSize + rightPad;
      const totalH = topPad + gridSize + bottomPad;
      const offsetX = Math.floor((this.width - totalW) * 0.5);
      const offsetY = Math.floor((this.height - totalH) * 0.5);
      this.geom = {
        originX: offsetX + leftPad,
        originY: offsetY + topPad,
        cellSize,
        gap,
        step,
        gridSize,
        decoderLeft: offsetX + leftPad - (compact ? 36 : 56),
        decoderTop: offsetY + topPad - (compact ? 26 : 38),
        byteColX: offsetX + leftPad + gridSize + (compact ? 10 : 14),
        showByteCol
      };
    }
    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const g = this.geom;
      if (x >= g.originX - 4 && x <= g.originX + g.gridSize + 4 && y >= g.originY - 4 && y <= g.originY + g.gridSize + 4) {
        const col = Math.max(0, Math.min(7, Math.floor((x - g.originX) / g.step)));
        const row = Math.max(0, Math.min(7, Math.floor((y - g.originY) / g.step)));
        return { type: "cell", row, col };
      }
      if (x >= g.decoderLeft - 8 && x < g.originX && y >= g.originY && y <= g.originY + g.gridSize) {
        const row = Math.max(0, Math.min(7, Math.floor((y - g.originY) / g.step)));
        return { type: "row", row, col: 0 };
      }
      if (y >= g.decoderTop - 8 && y < g.originY && x >= g.originX && x <= g.originX + g.gridSize) {
        const col = Math.max(0, Math.min(7, Math.floor((x - g.originX) / g.step)));
        return { type: "col", row: 0, col };
      }
      return null;
    }
    render(state) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const g = this.geom;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#050914";
      ctx.fillRect(0, 0, w, h);
      if (this.bgLoaded && this.bgImage) {
        const imgRatio = this.bgImage.width / this.bgImage.height;
        const viewRatio = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = 0;
        let drawY = 0;
        if (viewRatio > imgRatio) {
          drawH = w / imgRatio;
          drawY = (h - drawH) * 0.5;
        } else {
          drawW = h * imgRatio;
          drawX = (w - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
        ctx.restore();
      }
      const centerX = g.originX + g.gridSize * 0.5;
      const centerY = g.originY + g.gridSize * 0.5;
      const rad = Math.max(g.gridSize * 0.85, 220);
      const vignette = ctx.createRadialGradient(centerX, centerY, g.gridSize * 0.15, centerX, centerY, rad);
      vignette.addColorStop(0, "rgba(14, 34, 68, 0.25)");
      vignette.addColorStop(1, "rgba(3, 6, 15, 0.72)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);
      const framePad = Math.max(8, Math.floor(g.gap * 1.4));
      ctx.save();
      ctx.fillStyle = "rgba(7, 14, 29, 0.86)";
      ctx.strokeStyle = "rgba(45, 212, 255, 0.25)";
      ctx.lineWidth = 1.5;
      this.roundRect(
        ctx,
        g.originX - framePad,
        g.originY - framePad,
        g.gridSize + framePad * 2,
        g.gridSize + framePad * 2,
        10
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "rgba(38, 86, 148, 0.35)";
      ctx.lineWidth = 1.25;
      for (let i = 0; i < 8; i++) {
        const cy = g.originY + i * g.step + g.cellSize * 0.5;
        ctx.beginPath();
        ctx.moveTo(g.originX - framePad - 8, cy);
        ctx.lineTo(g.originX + g.gridSize + framePad, cy);
        ctx.stroke();
        const cx = g.originX + i * g.step + g.cellSize * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, g.originY - framePad - 8);
        ctx.lineTo(cx, g.originY + g.gridSize + framePad + 6);
        ctx.stroke();
      }
      ctx.restore();
      if (state.targetRow !== null && !state.isTitle) {
        const ry = g.originY + state.targetRow * g.step - 3;
        ctx.save();
        ctx.fillStyle = "rgba(255, 184, 48, 0.08)";
        ctx.strokeStyle = "rgba(255, 184, 48, 0.36)";
        ctx.lineWidth = 1;
        this.roundRect(ctx, g.originX - 4, ry, g.gridSize + 8, g.cellSize + 6, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      const beamColor = state.writeEnable ? "#ff3b9a" : "#22f2ff";
      const beamGlow = state.writeEnable ? "rgba(255, 59, 154, 0.24)" : "rgba(34, 242, 255, 0.22)";
      const pulseAlpha = 0.68 + 0.32 * Math.sin(state.time * 5.2);
      const activeRowY = g.originY + state.selectedRow * g.step + g.cellSize * 0.5;
      const activeColX = g.originX + state.selectedCol * g.step + g.cellSize * 0.5;
      ctx.save();
      ctx.fillStyle = beamGlow;
      ctx.fillRect(g.originX - framePad, g.originY + state.selectedRow * g.step, g.gridSize + framePad * 2, g.cellSize);
      ctx.fillRect(g.originX + state.selectedCol * g.step, g.originY - framePad, g.cellSize, g.gridSize + framePad * 2);
      ctx.strokeStyle = beamColor;
      ctx.globalAlpha = pulseAlpha;
      ctx.lineWidth = 2.4;
      ctx.shadowColor = beamColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(g.originX - framePad - 10, activeRowY);
      ctx.lineTo(g.originX + g.gridSize + framePad, activeRowY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(activeColX, g.originY - framePad - 10);
      ctx.lineTo(activeColX, g.originY + g.gridSize + framePad + 8);
      ctx.stroke();
      ctx.restore();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const cell = state.cells[r][c];
          const x = g.originX + c * g.step;
          const y = g.originY + r * g.step;
          const isSelected = r === state.selectedRow && c === state.selectedCol;
          const isTarget = !state.isTitle && state.targetCells.some((t) => t.row === r && t.col === c);
          this.drawLatchCell(ctx, cell, x, y, g.cellSize, isSelected, isTarget, state.writeEnable, state.time);
        }
      }
      this.drawCrosshair(
        ctx,
        g.originX + state.selectedCol * g.step,
        g.originY + state.selectedRow * g.step,
        g.cellSize,
        beamColor,
        state.time
      );
      this.drawDecodersAndBytes(ctx, state, g);
      this.drawSignalPackets(ctx, state.packets, g);
      const busY = g.originY + g.gridSize + framePad + 10;
      if (busY < h - 6) {
        ctx.save();
        ctx.strokeStyle = state.busBannerTimer > 0 ? "#22f2ff" : "rgba(34, 242, 255, 0.34)";
        ctx.lineWidth = state.busBannerTimer > 0 ? 2.4 : 1.5;
        if (state.busBannerTimer > 0) {
          ctx.shadowColor = "#22f2ff";
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        ctx.moveTo(g.originX, busY);
        ctx.lineTo(g.originX + g.gridSize, busY);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.font = '700 11px "Space Mono", monospace';
        ctx.fillStyle = state.busBannerTimer > 0 ? "#22f2ff" : "#7ea2c9";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        const label = state.busBannerTimer > 0 && state.busBanner ? state.busBanner : "SHARED DATA BUS \xB7 8-BIT PARALLEL HIGHWAY";
        ctx.fillText(label, g.originX + g.gridSize * 0.5, busY + 4);
        ctx.restore();
      }
    }
    drawLatchCell(ctx, cell, x, y, size, isSelected, isTarget, writeEnable, time) {
      const cx = x + size * 0.5;
      const cy = y + size * 0.5;
      const radius = Math.max(4, Math.floor(size * 0.14));
      const isOne = cell.bit === 1;
      ctx.save();
      if (isOne) {
        ctx.fillStyle = isSelected ? "rgba(18, 66, 108, 0.96)" : "rgba(11, 42, 78, 0.92)";
        ctx.strokeStyle = isSelected ? "#66f7ff" : "rgba(34, 242, 255, 0.72)";
      } else {
        ctx.fillStyle = isSelected ? "rgba(18, 32, 60, 0.94)" : "rgba(9, 18, 36, 0.9)";
        ctx.strokeStyle = isSelected ? "rgba(130, 200, 255, 0.8)" : "rgba(56, 110, 178, 0.38)";
      }
      ctx.lineWidth = isSelected ? 1.8 : 1.1;
      this.roundRect(ctx, x, y, size, size, radius);
      ctx.fill();
      ctx.stroke();
      const loopR = size * 0.36;
      ctx.beginPath();
      ctx.arc(cx, cy, loopR, 0, Math.PI * 2);
      ctx.strokeStyle = isOne ? "rgba(34, 242, 255, 0.45)" : "rgba(72, 115, 175, 0.24)";
      ctx.lineWidth = isOne ? 1.8 : 1.1;
      ctx.stroke();
      const speed = isOne ? 2.8 : 0.7;
      const angle = time * speed + cell.orbitPhase;
      const sparkX = cx + Math.cos(angle) * loopR;
      const sparkY = cy + Math.sin(angle) * loopR;
      ctx.beginPath();
      ctx.arc(sparkX, sparkY, isOne ? Math.max(1.8, size * 0.055) : Math.max(1.2, size * 0.035), 0, Math.PI * 2);
      ctx.fillStyle = isOne ? "#5cf6ff" : "rgba(110, 155, 215, 0.48)";
      if (isOne) {
        ctx.shadowColor = "#22f2ff";
        ctx.shadowBlur = 6;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      if (isOne) {
        const sparkX2 = cx + Math.cos(angle + Math.PI) * loopR;
        const sparkY2 = cy + Math.sin(angle + Math.PI) * loopR;
        ctx.beginPath();
        ctx.arc(sparkX2, sparkY2, Math.max(1.5, size * 0.045), 0, Math.PI * 2);
        ctx.fillStyle = "#38b6ff";
        ctx.fill();
      }
      if (isTarget) {
        const pulse = 0.55 + 0.45 * Math.sin(time * 6.5);
        ctx.strokeStyle = `rgba(255, 184, 48, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 2;
        this.roundRect(ctx, x - 1.5, y - 1.5, size + 3, size + 3, radius + 1);
        ctx.stroke();
      }
      const fontSize = Math.max(12, Math.floor(size * 0.44));
      ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (isOne) {
        ctx.fillStyle = "#e8ffff";
        ctx.shadowColor = "#22f2ff";
        ctx.shadowBlur = 8;
      } else {
        ctx.fillStyle = isSelected ? "#b2d4f5" : "#5878a3";
        ctx.shadowBlur = 0;
      }
      ctx.fillText(String(cell.bit), cx, cy + 1);
      ctx.shadowBlur = 0;
      if (cell.flashTimer > 0) {
        const t = cell.flashTimer;
        ctx.fillStyle = `rgba(34, 242, 255, ${(t * 0.62).toFixed(3)})`;
        this.roundRect(ctx, x, y, size, size, radius);
        ctx.fill();
        const expand = (1 - t) * (size * 0.42);
        ctx.strokeStyle = `rgba(110, 252, 255, ${t.toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = "#22f2ff";
        ctx.shadowBlur = 16;
        this.roundRect(ctx, x - expand, y - expand, size + expand * 2, size + expand * 2, radius + 3);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      if (isSelected && writeEnable) {
        ctx.fillStyle = "rgba(255, 59, 154, 0.14)";
        this.roundRect(ctx, x, y, size, size, radius);
        ctx.fill();
      }
      ctx.restore();
    }
    drawCrosshair(ctx, x, y, size, color, time) {
      const pad = 4 + Math.sin(time * 7) * 1.5;
      const arm = Math.max(7, size * 0.24);
      const x0 = x - pad;
      const y0 = y - pad;
      const x1 = x + size + pad;
      const y1 = y + size + pad;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + arm);
      ctx.lineTo(x0, y0);
      ctx.lineTo(x0 + arm, y0);
      ctx.moveTo(x1 - arm, y0);
      ctx.lineTo(x1, y0);
      ctx.lineTo(x1, y0 + arm);
      ctx.moveTo(x1, y1 - arm);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1 - arm, y1);
      ctx.moveTo(x0 + arm, y1);
      ctx.lineTo(x0, y1);
      ctx.lineTo(x0, y1 - arm);
      ctx.stroke();
      ctx.restore();
    }
    drawDecodersAndBytes(ctx, state, g) {
      const compact = g.cellSize < 38;
      const labelFont = compact ? '700 10px "Space Mono", monospace' : '700 12px "Space Mono", monospace';
      const subFont = '700 9px "Space Mono", monospace';
      const activeColor = state.writeEnable ? "#ff69b4" : "#22f2ff";
      ctx.save();
      ctx.textBaseline = "middle";
      for (let r = 0; r < 8; r++) {
        const cy = g.originY + r * g.step + g.cellSize * 0.5;
        const isAct = r === state.selectedRow;
        ctx.font = labelFont;
        ctx.textAlign = "right";
        ctx.fillStyle = isAct ? activeColor : "#89a7ca";
        if (isAct) {
          ctx.shadowColor = activeColor;
          ctx.shadowBlur = 8;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fillText(`R${r}`, g.originX - (compact ? 10 : 14), compact ? cy : cy - 5);
        if (!compact) {
          ctx.font = subFont;
          ctx.fillStyle = isAct ? "#ffffff" : "#536f94";
          ctx.shadowBlur = 0;
          ctx.fillText(r.toString(2).padStart(3, "0"), g.originX - 14, cy + 8);
        }
      }
      for (let c = 0; c < 8; c++) {
        const cx = g.originX + c * g.step + g.cellSize * 0.5;
        const isAct = c === state.selectedCol;
        ctx.font = labelFont;
        ctx.textAlign = "center";
        ctx.fillStyle = isAct ? activeColor : "#89a7ca";
        if (isAct) {
          ctx.shadowColor = activeColor;
          ctx.shadowBlur = 8;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fillText(`C${c}`, cx, g.originY - (compact ? 14 : 24));
        if (!compact) {
          ctx.font = subFont;
          ctx.fillStyle = isAct ? "#ffffff" : "#536f94";
          ctx.shadowBlur = 0;
          ctx.fillText(c.toString(2).padStart(3, "0"), cx, g.originY - 12);
        }
      }
      if (g.showByteCol) {
        ctx.shadowBlur = 0;
        ctx.textAlign = "left";
        ctx.font = '700 10px "Chakra Petch", sans-serif';
        ctx.fillStyle = "#6f8fb6";
        ctx.fillText("BYTE", g.byteColX, g.originY - (compact ? 14 : 20));
        for (let r = 0; r < 8; r++) {
          let val = 0;
          for (let c = 0; c < 8; c++) {
            val = val << 1 | state.cells[r][c].bit;
          }
          const cy = g.originY + r * g.step + g.cellSize * 0.5;
          const isAct = r === state.selectedRow || r === state.targetRow;
          const printable = val >= 32 && val <= 126 ? ` '${String.fromCharCode(val)}'` : "";
          ctx.font = compact ? '700 10px "Space Mono", monospace' : '700 11.5px "Space Mono", monospace';
          ctx.fillStyle = val > 0 ? isAct ? "#34f5a3" : "#7ae7ff" : "#4a6486";
          ctx.fillText(`${val.toString().padStart(3, " ")}${printable}`, g.byteColX, cy);
        }
      }
      ctx.restore();
    }
    drawSignalPackets(ctx, packets, g) {
      if (packets.length === 0) return;
      ctx.save();
      for (const p of packets) {
        const targetX = g.originX + p.col * g.step + g.cellSize * 0.5;
        const targetY = g.originY + p.row * g.step + g.cellSize * 0.5;
        let px = targetX;
        let py = targetY;
        if (p.kind === "row") {
          const startX = g.originX - 18;
          px = startX + (targetX - startX) * p.progress;
          py = targetY;
        } else if (p.kind === "col") {
          const startY = g.originY - 18;
          px = targetX;
          py = startY + (targetY - startY) * p.progress;
        } else {
          const endY = g.originY + g.gridSize + 18;
          px = targetX;
          py = targetY + (endY - targetY) * p.progress;
        }
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 16;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  };

  // src/ui.ts
  var VaultUI = class {
    shell = document.getElementById("app");
    topHud = document.getElementById("top-hud");
    consolePanel = document.getElementById("console-panel");
    titleOverlay = document.getElementById("title-overlay");
    titleHint = document.getElementById("title-hint");
    hudModeBadge = document.getElementById("hud-mode-badge");
    statNs = document.getElementById("stat-ns");
    statOps = document.getElementById("stat-ops");
    statScore = document.getElementById("stat-score");
    missionCard = document.getElementById("mission-card");
    missionTag = document.getElementById("mission-tag");
    missionProgress = document.getElementById("mission-progress");
    missionTitle = document.getElementById("mission-title");
    missionDesc = document.getElementById("mission-desc");
    missionBytePreview = document.getElementById("mission-byte-preview");
    readoutRow = document.getElementById("readout-row");
    readoutCol = document.getElementById("readout-col");
    btnBit0 = document.getElementById("btn-bit-0");
    btnBit1 = document.getElementById("btn-bit-1");
    btnWeToggle = document.getElementById("btn-we-toggle");
    weLabel = document.getElementById("we-label");
    btnPulse = document.getElementById("btn-pulse");
    pulseSub = document.getElementById("pulse-sub");
    busBit = document.getElementById("bus-bit");
    busStatus = document.getElementById("bus-status");
    ctrlDataIn = document.getElementById("ctrl-data-in");
    ctrlWriteEnable = document.getElementById("ctrl-write-enable");
    ctrlDataBus = document.getElementById("ctrl-data-bus");
    wizardCard = document.getElementById("wizard-card");
    wizardStepBadge = document.getElementById("wizard-step-badge");
    wizardTitle = document.getElementById("wizard-title");
    wizardBody = document.getElementById("wizard-body");
    wizardTip = document.getElementById("wizard-tip");
    conceptModal = document.getElementById("concept-modal");
    modalKicker = document.getElementById("modal-kicker");
    modalTitle = document.getElementById("modal-title");
    modalBody = document.getElementById("modal-body");
    modalRealWorld = document.getElementById("modal-realworld");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnMute = document.getElementById("btn-mute");
    muteIcon = document.getElementById("mute-icon");
    busFlashTimeout = null;
    constructor(callbacks) {
      this.shell.classList.add("title-mode");
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      this.titleHint.textContent = isCoarse ? "Tap any memory cell to aim decoders \xB7 Tap PULSE WIRE to read or write" : "Click cells or use Arrow Keys + Space to pulse memory wires";
      document.getElementById("btn-start").addEventListener("click", callbacks.onStartVault);
      document.getElementById("btn-start-lab").addEventListener("click", callbacks.onStartFreeLab);
      document.getElementById("btn-row-dec").addEventListener("click", () => callbacks.onStepRow(-1));
      document.getElementById("btn-row-inc").addEventListener("click", () => callbacks.onStepRow(1));
      document.getElementById("btn-col-dec").addEventListener("click", () => callbacks.onStepCol(-1));
      document.getElementById("btn-col-inc").addEventListener("click", () => callbacks.onStepCol(1));
      this.btnBit0.addEventListener("click", () => callbacks.onSetDataIn(0));
      this.btnBit1.addEventListener("click", () => callbacks.onSetDataIn(1));
      this.btnWeToggle.addEventListener("click", callbacks.onToggleWriteEnable);
      this.btnPulse.addEventListener("click", callbacks.onPulse);
      document.getElementById("btn-skip-tutorial").addEventListener("click", callbacks.onSkipTutorial);
      document.getElementById("btn-modal-ok").addEventListener("click", callbacks.onDismissModal);
      this.btnMute.addEventListener("click", callbacks.onToggleMute);
      document.getElementById("btn-glossary").addEventListener("click", () => this.openGlossary());
      document.getElementById("btn-glossary-close").addEventListener("click", () => this.closeGlossary());
      this.glossaryModal.addEventListener("click", (e) => {
        if (e.target === this.glossaryModal) this.closeGlossary();
      });
      this.populateGlossary();
    }
    populateGlossary() {
      this.glossaryList.innerHTML = "";
      for (const key of Object.keys(CONCEPTS)) {
        const c = CONCEPTS[key];
        const item = document.createElement("div");
        item.className = "glossary-item";
        item.innerHTML = `<h3>${c.title}</h3><p>${c.body}</p>`;
        this.glossaryList.appendChild(item);
      }
    }
    setScreen(isTitle) {
      if (isTitle) {
        this.shell.classList.add("title-mode");
        this.titleOverlay.classList.remove("hidden");
        this.topHud.classList.add("hidden");
        this.consolePanel.classList.add("hidden");
        this.wizardCard.classList.add("hidden");
      } else {
        this.shell.classList.remove("title-mode");
        this.titleOverlay.classList.add("hidden");
        this.topHud.classList.remove("hidden");
        this.consolePanel.classList.remove("hidden");
      }
    }
    updateTelemetry(ns, ops, score, phase, missionIndex) {
      this.statNs.textContent = `${ns} ns`;
      this.statOps.textContent = String(ops);
      this.statScore.textContent = String(score);
      if (phase === "tutorial") {
        this.hudModeBadge.textContent = "TUTORIAL";
      } else if (phase === "mission") {
        this.hudModeBadge.textContent = `MISSION ${missionIndex + 1}/5`;
      } else {
        this.hudModeBadge.textContent = "FREE LAB";
      }
    }
    updateControls(row, col, dataIn, writeEnable) {
      this.readoutRow.innerHTML = `R${row} <small>${row.toString(2).padStart(3, "0")}</small>`;
      this.readoutCol.innerHTML = `C${col} <small>${col.toString(2).padStart(3, "0")}</small>`;
      this.btnBit0.classList.toggle("active", dataIn === 0);
      this.btnBit1.classList.toggle("active", dataIn === 1);
      this.btnWeToggle.classList.toggle("on", writeEnable);
      this.btnWeToggle.classList.toggle("off", !writeEnable);
      this.btnWeToggle.setAttribute("aria-pressed", String(writeEnable));
      this.weLabel.textContent = writeEnable ? "ON \xB7 WRITE" : "OFF \xB7 READ";
      this.btnPulse.classList.toggle("write-mode", writeEnable);
      this.btnPulse.classList.toggle("read-mode", !writeEnable);
      this.pulseSub.textContent = writeEnable ? `WRITE ${dataIn} TO R${row}, C${col}` : `SAFE READ FROM R${row}, C${col}`;
    }
    updateDataBus(bit, statusText, flash = false) {
      this.busBit.textContent = bit === null ? "\u2014" : String(bit);
      this.busStatus.textContent = statusText;
      if (flash) {
        this.busBit.classList.add("flash");
        if (this.busFlashTimeout !== null) window.clearTimeout(this.busFlashTimeout);
        this.busFlashTimeout = window.setTimeout(() => {
          this.busBit.classList.remove("flash");
        }, 360);
      }
    }
    updateTutorial(active, stepIndex, writeEnable) {
      this.clearHighlights();
      if (!active || stepIndex >= TUTORIAL_STEPS.length) {
        this.wizardCard.classList.add("hidden");
        return;
      }
      const step = TUTORIAL_STEPS[stepIndex];
      this.wizardCard.classList.remove("hidden");
      this.wizardStepBadge.textContent = `STEP ${stepIndex + 1} OF ${TUTORIAL_STEPS.length}`;
      this.wizardTitle.textContent = step.title;
      this.wizardBody.textContent = step.body;
      this.wizardTip.textContent = step.tip;
      if (step.highlightTarget === "dataIn") {
        this.ctrlDataIn.classList.add("wizard-highlight");
      } else if (step.highlightTarget === "writeEnable") {
        if (step.id === "safe_read" && !writeEnable) {
          this.btnPulse.classList.add("wizard-highlight");
        } else {
          this.ctrlWriteEnable.classList.add("wizard-highlight");
        }
      } else if (step.highlightTarget === "pulse") {
        this.btnPulse.classList.add("wizard-highlight");
      } else if (step.highlightTarget === "dataBus") {
        this.ctrlDataBus.classList.add("wizard-highlight");
      }
    }
    clearHighlights() {
      this.ctrlDataIn.classList.remove("wizard-highlight");
      this.ctrlWriteEnable.classList.remove("wizard-highlight");
      this.btnPulse.classList.remove("wizard-highlight");
      this.ctrlDataBus.classList.remove("wizard-highlight");
    }
    updateMissionPanel(phase, mission, seqIndex, cells, readVerified) {
      if (phase === "tutorial") {
        this.missionCard.classList.add("hidden");
        return;
      }
      this.missionCard.classList.remove("hidden");
      if (phase === "freelab" || !mission) {
        this.missionTag.textContent = "FREE LAB \xB7 64-BIT RAM";
        this.missionProgress.textContent = "OPEN";
        this.missionTitle.textContent = "Memory Vault Sandbox";
        this.missionDesc.textContent = "Write any 8-bit ASCII letters or binary numbers into Rows R0\u2013R7 and read them back across the Data Bus!";
        this.missionBytePreview.classList.add("hidden");
        return;
      }
      this.missionTag.textContent = `MISSION ${mission.index + 1} / 5`;
      this.missionTitle.textContent = mission.title;
      if (mission.sequence) {
        const total = mission.sequence.length;
        const pct = Math.round(seqIndex / total * 100);
        this.missionProgress.textContent = `${seqIndex}/${total}`;
        const cur = mission.sequence[Math.min(seqIndex, total - 1)];
        this.missionDesc.textContent = cur ? cur.hint : mission.shortDesc;
        this.missionBytePreview.classList.add("hidden");
        void pct;
        return;
      }
      if (mission.targetRow !== void 0 && mission.targetBits) {
        const row = mission.targetRow;
        let matched = 0;
        for (let c = 0; c < 8; c++) {
          if (cells[row][c].bit === mission.targetBits[c]) matched++;
        }
        const allWritten = matched === 8;
        const doneCount = matched + (readVerified ? 1 : 0);
        this.missionProgress.textContent = `${Math.round(doneCount / 9 * 100)}%`;
        if (!allWritten) {
          this.missionDesc.textContent = mission.shortDesc;
        } else if (mission.verifyRead && !readVerified) {
          this.missionDesc.innerHTML = `Byte complete! Now turn <strong>WRITE-ENABLE OFF</strong> and safely read <strong>R${mission.verifyRead.row}, C${mission.verifyRead.col}</strong>.`;
        } else {
          this.missionDesc.textContent = "Verification complete!";
        }
        this.missionBytePreview.classList.remove("hidden");
        const chips = mission.targetBits.map((targetBit, col) => {
          const isMatch = cells[row][col].bit === targetBit;
          return `<div class="byte-bit-chip ${isMatch ? "matched" : "needed"}"><span>${targetBit}</span><small>C${col}</small></div>`;
        }).join("");
        const swatchHtml = mission.swatchColor ? `<div class="pixel-swatch-row"><span class="pixel-swatch" style="background:${allWritten ? mission.swatchColor : "#102438"}"></span><span>${allWritten ? "Pixel Output: ACTIVE CYAN (214)" : "Pixel Output: Waiting for byte..."}</span></div>` : "";
        this.missionBytePreview.innerHTML = `
        <div class="byte-preview-header">
          <span>ROW R${row} TARGET</span>
          <span>${mission.targetLabel ?? ""}</span>
        </div>
        <div class="byte-bits-row">${chips}</div>
        ${swatchHtml}
      `;
      }
    }
    showConceptModal(concept) {
      this.modalKicker.textContent = concept.kicker;
      this.modalTitle.textContent = concept.title;
      this.modalBody.textContent = concept.body;
      this.modalRealWorld.textContent = concept.realWorld;
      this.conceptModal.classList.remove("hidden");
    }
    hideConceptModal() {
      this.conceptModal.classList.add("hidden");
    }
    isConceptModalOpen() {
      return !this.conceptModal.classList.contains("hidden");
    }
    openGlossary() {
      this.glossaryModal.classList.remove("hidden");
    }
    closeGlossary() {
      this.glossaryModal.classList.add("hidden");
    }
    isGlossaryOpen() {
      return !this.glossaryModal.classList.contains("hidden");
    }
    updateMuteButton(muted) {
      this.btnMute.classList.toggle("muted", muted);
      this.muteIcon.textContent = muted ? "MUTE" : "SFX";
    }
  };

  // src/main.ts
  var MatrixMemoryVaultGame = class {
    canvas;
    renderer;
    ui;
    audio;
    screen = "title";
    phase = "tutorial";
    paused = false;
    cells = [];
    selectedRow = 0;
    selectedCol = 0;
    dataIn = 0;
    writeEnable = false;
    dataBusOut = null;
    score = 0;
    bestScore = 0;
    nanoseconds = 0;
    operations = 0;
    cleanOperations = 0;
    tutorialStep = 0;
    missionIndex = 0;
    missionSeqIndex = 0;
    missionReadVerified = false;
    missionsCompleted = 0;
    seenConcepts = /* @__PURE__ */ new Set();
    modalQueue = [];
    modalOpen = false;
    packets = [];
    nextPacketId = 1;
    time = 0;
    titleDemoTimer = 0;
    busBanner = "";
    busBannerTimer = 0;
    lastTimestamp = 0;
    rafId = 0;
    gamepadCooldown = 0;
    stateSnapshot;
    constructor() {
      this.canvas = document.getElementById("ram-canvas");
      this.renderer = new RamMatrixRenderer(this.canvas);
      this.audio = new VaultAudio();
      this.initCells();
      this.seedTitleDemoPattern();
      this.ui = new VaultUI({
        onStartVault: () => this.startGame(false),
        onStartFreeLab: () => this.startGame(true),
        onStepRow: (d) => this.stepAddress(d, 0),
        onStepCol: (d) => this.stepAddress(0, d),
        onSetDataIn: (b) => this.setDataIn(b),
        onToggleWriteEnable: () => this.setWriteEnable(!this.writeEnable),
        onPulse: () => this.pulse(),
        onSkipTutorial: () => this.skipTutorial(),
        onDismissModal: () => this.dismissModal(),
        onToggleMute: () => this.toggleMute()
      });
      this.stateSnapshot = this.buildSnapshot();
      this.bindEvents();
      this.registerWindowHandle();
      this.hydrateSave();
      this.renderer.resize();
      this.ui.updateMuteButton(this.audio.isMuted());
      document.fonts?.ready.then(() => {
        this.renderer.resize();
      });
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    initCells() {
      this.cells = [];
      for (let r = 0; r < 8; r++) {
        const row = [];
        for (let c = 0; c < 8; c++) {
          row.push({
            row: r,
            col: c,
            bit: 0,
            flashTimer: 0,
            lastOp: "none",
            orbitPhase: (r * 0.7 + c * 1.1) % (Math.PI * 2)
          });
        }
        this.cells.push(row);
      }
    }
    seedTitleDemoPattern() {
      const rows = [82, 65, 77, 33, 24, 60, 36, 129];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          this.cells[r][c].bit = rows[r] >> 7 - c & 1;
        }
      }
      this.selectedRow = 2;
      this.selectedCol = 3;
    }
    clearAllCells() {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          this.cells[r][c].bit = 0;
          this.cells[r][c].flashTimer = 0;
          this.cells[r][c].lastOp = "none";
        }
      }
    }
    async hydrateSave() {
      try {
        const saved = await loadState("mmv_progress_v1", {
          bestScore: 0,
          missionsCompleted: 0
        });
        this.bestScore = saved.bestScore || 0;
        this.missionsCompleted = saved.missionsCompleted || 0;
        this.syncSnapshot();
      } catch {
      }
    }
    persistSave() {
      this.bestScore = Math.max(this.bestScore, this.score);
      saveState("mmv_progress_v1", {
        bestScore: this.bestScore,
        missionsCompleted: this.missionsCompleted
      }).catch(() => {
      });
    }
    bindEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing" || this.modalOpen || this.ui.isGlossaryOpen()) return;
        this.audio.initAndUnlock();
        const hit = this.renderer.hitTest(e.clientX, e.clientY);
        if (!hit) return;
        if (hit.type === "cell") {
          this.setAddress(hit.row, hit.col);
        } else if (hit.type === "row") {
          this.setAddress(hit.row, this.selectedCol);
        } else if (hit.type === "col") {
          this.setAddress(this.selectedRow, hit.col);
        }
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.startGame(false);
          }
          return;
        }
        if (this.ui.isGlossaryOpen()) {
          if (e.key === "Escape" || e.key === "g" || e.key === "G") {
            this.ui.closeGlossary();
          }
          return;
        }
        if (this.modalOpen) {
          if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
            e.preventDefault();
            this.dismissModal();
          }
          return;
        }
        switch (e.key) {
          case "ArrowUp":
            e.preventDefault();
            this.stepAddress(-1, 0);
            break;
          case "ArrowDown":
            e.preventDefault();
            this.stepAddress(1, 0);
            break;
          case "ArrowLeft":
            e.preventDefault();
            this.stepAddress(0, -1);
            break;
          case "ArrowRight":
            e.preventDefault();
            this.stepAddress(0, 1);
            break;
          case "0":
            this.setDataIn(0);
            break;
          case "1":
            this.setDataIn(1);
            break;
          case "w":
          case "W":
          case "e":
          case "E":
            this.setWriteEnable(!this.writeEnable);
            break;
          case " ":
          case "Enter":
            e.preventDefault();
            this.pulse();
            break;
          case "m":
          case "M":
            this.toggleMute();
            break;
          case "g":
          case "G":
            this.ui.openGlossary();
            break;
        }
      });
    }
    startGame(freeLab = false) {
      this.audio.initAndUnlock();
      this.screen = "playing";
      this.clearAllCells();
      this.packets = [];
      this.score = 0;
      this.nanoseconds = 0;
      this.operations = 0;
      this.cleanOperations = 0;
      this.selectedRow = 0;
      this.selectedCol = 0;
      this.dataIn = 0;
      this.writeEnable = false;
      this.dataBusOut = null;
      this.modalQueue = [];
      this.modalOpen = false;
      this.ui.hideConceptModal();
      if (freeLab) {
        this.phase = "freelab";
        this.tutorialStep = TUTORIAL_STEPS.length;
      } else {
        this.phase = "tutorial";
        this.tutorialStep = 0;
      }
      this.ui.setScreen(false);
      this.renderer.resize();
      this.ui.updateDataBus(null, "READY");
      this.refreshUI();
      this.audio.playStepComplete();
    }
    skipTutorial() {
      this.audio.initAndUnlock();
      this.startMission(0);
      this.audio.playSelect();
    }
    startMission(index) {
      if (index >= MISSIONS.length) {
        this.phase = "freelab";
        this.refreshUI();
        return;
      }
      this.phase = "mission";
      this.missionIndex = index;
      this.missionSeqIndex = 0;
      this.missionReadVerified = false;
      const m = MISSIONS[index];
      if (m.seedCells) {
        for (const s of m.seedCells) {
          this.cells[s.row][s.col].bit = s.bit;
        }
      }
      if (m.conceptId && !this.seenConcepts.has(m.conceptId)) {
        this.seenConcepts.add(m.conceptId);
        const concept = CONCEPTS[m.conceptId];
        if (concept) this.enqueueModal(concept);
      }
      this.refreshUI();
    }
    enqueueModal(def) {
      if (!this.modalOpen) {
        this.modalOpen = true;
        this.ui.showConceptModal(def);
        this.syncSnapshot();
      } else {
        this.modalQueue.push(def);
      }
    }
    dismissModal() {
      if (!this.modalOpen) return;
      this.audio.playSelect();
      if (this.modalQueue.length > 0) {
        const next = this.modalQueue.shift();
        this.ui.showConceptModal(next);
      } else {
        this.modalOpen = false;
        this.ui.hideConceptModal();
      }
      this.syncSnapshot();
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      this.ui.updateMuteButton(muted);
      this.syncSnapshot();
    }
    stepAddress(dRow, dCol) {
      const nr = (this.selectedRow + dRow + 8) % 8;
      const nc = (this.selectedCol + dCol + 8) % 8;
      this.setAddress(nr, nc);
    }
    setAddress(row, col) {
      const r = Math.max(0, Math.min(7, Math.floor(row)));
      const c = Math.max(0, Math.min(7, Math.floor(col)));
      if (r === this.selectedRow && c === this.selectedCol) return;
      this.audio.initAndUnlock();
      this.selectedRow = r;
      this.selectedCol = c;
      this.audio.playSelect();
      if (this.phase === "tutorial" && this.tutorialStep === 0 && r === 2 && c === 3) {
        this.tutorialStep = 1;
        this.audio.playStepComplete();
      }
      this.refreshUI();
    }
    setDataIn(bit) {
      this.audio.initAndUnlock();
      this.dataIn = bit;
      this.audio.playBitToggle(bit);
      if (this.phase === "tutorial" && this.tutorialStep === 1 && bit === 1) {
        this.tutorialStep = 2;
        this.audio.playStepComplete();
      }
      this.refreshUI();
    }
    setWriteEnable(on) {
      this.audio.initAndUnlock();
      this.writeEnable = on;
      this.audio.playWriteEnable(on);
      if (this.phase === "tutorial" && this.tutorialStep === 2 && on) {
        this.tutorialStep = 3;
        this.audio.playStepComplete();
      }
      this.refreshUI();
    }
    pulse() {
      this.audio.initAndUnlock();
      const cell = this.cells[this.selectedRow][this.selectedCol];
      const prevBit = cell.bit;
      let op = "read";
      let resultBit = cell.bit;
      this.operations += 1;
      this.nanoseconds += this.writeEnable ? 15 : 12;
      const wireColor = this.writeEnable ? "#ff3b9a" : "#22f2ff";
      this.packets.push(
        { id: this.nextPacketId++, kind: "row", row: this.selectedRow, col: this.selectedCol, progress: 0, color: wireColor, bit: this.dataIn },
        { id: this.nextPacketId++, kind: "col", row: this.selectedRow, col: this.selectedCol, progress: 0, color: wireColor, bit: this.dataIn }
      );
      if (this.writeEnable) {
        const isOverwrite = prevBit === 1 || prevBit === 0 && this.dataIn === 0 && cell.lastOp !== "none";
        op = isOverwrite ? "overwrite" : "write";
        cell.bit = this.dataIn;
        cell.lastOp = op;
        cell.flashTimer = 1;
        resultBit = cell.bit;
        this.cleanOperations += 1;
        this.score += 10;
        const status = isOverwrite ? `OVERWROTE ${prevBit}\u2192${cell.bit}` : `STORED ${cell.bit} AT R${cell.row}C${cell.col}`;
        this.busBanner = `LATCH R${cell.row},C${cell.col} \u2190 ${cell.bit} (${isOverwrite ? "CLEAN OVERWRITE" : "BIT STORED"})`;
        this.busBannerTimer = 2.4;
        this.ui.updateDataBus(this.dataBusOut, status, false);
        this.audio.playWritePulse(isOverwrite);
        navigator.vibrate?.(12);
      } else {
        op = "read";
        resultBit = cell.bit;
        cell.lastOp = "read";
        cell.flashTimer = 1;
        this.dataBusOut = resultBit;
        this.packets.push({
          id: this.nextPacketId++,
          kind: "bus",
          row: this.selectedRow,
          col: this.selectedCol,
          progress: 0,
          color: "#22f2ff",
          bit: resultBit
        });
        this.cleanOperations += 1;
        this.score += 10;
        this.busBanner = `SAFE READ R${cell.row},C${cell.col} \u2192 DATA BUS = ${resultBit}`;
        this.busBannerTimer = 2.4;
        this.ui.updateDataBus(resultBit, `SAFE READ: ${resultBit}`, true);
        this.audio.playReadPulse(resultBit);
        navigator.vibrate?.(8);
      }
      this.evaluateProgress(op, this.selectedRow, this.selectedCol, resultBit);
      this.refreshUI();
      return { ok: true, op, bit: resultBit };
    }
    evaluateProgress(op, row, col, bit) {
      if (this.phase === "tutorial") {
        if (this.tutorialStep === 3 && this.writeEnable && row === 2 && col === 3 && bit === 1) {
          this.tutorialStep = 4;
          this.score += 40;
          this.audio.playStepComplete();
        } else if (this.tutorialStep === 4 && op === "read" && row === 2 && col === 3 && bit === 1) {
          this.tutorialStep = 5;
          this.score += 100;
          this.audio.playMissionComplete();
          this.seenConcepts.add("latch");
          this.enqueueModal(CONCEPTS.latch);
          this.startMission(0);
        }
        return;
      }
      if (this.phase === "mission") {
        const m = MISSIONS[this.missionIndex];
        if (!m) return;
        if (m.sequence) {
          const expected = m.sequence[this.missionSeqIndex];
          if (expected && row === expected.row && col === expected.col && bit === expected.bit) {
            const opMatches = expected.op === "read" ? op === "read" : op === "write" || op === "overwrite";
            if (opMatches) {
              this.missionSeqIndex += 1;
              this.score += 50;
              if (this.missionSeqIndex >= m.sequence.length) {
                this.completeCurrentMission(m);
              } else {
                this.audio.playStepComplete();
              }
            }
          }
          return;
        }
        if (m.targetRow !== void 0 && m.targetBits) {
          const allMatch = m.targetBits.every((tb, c) => this.cells[m.targetRow][c].bit === tb);
          if (allMatch && m.verifyRead) {
            if (op === "read" && row === m.verifyRead.row && col === m.verifyRead.col && bit === m.verifyRead.expectedBit) {
              this.missionReadVerified = true;
              this.completeCurrentMission(m);
            }
          } else if (allMatch && !m.verifyRead) {
            this.completeCurrentMission(m);
          }
        }
      }
    }
    completeCurrentMission(m) {
      this.score += 150;
      this.missionsCompleted = Math.max(this.missionsCompleted, m.index + 1);
      this.persistSave();
      this.audio.playMissionComplete();
      this.enqueueModal({
        id: `complete_${m.id}`,
        kicker: `MISSION ${m.index + 1} COMPLETE`,
        title: m.completionTitle,
        body: m.completionBody,
        realWorld: m.completionRealWorld
      });
      this.startMission(m.index + 1);
    }
    getCurrentTargetCells() {
      if (this.phase === "tutorial") {
        const step = TUTORIAL_STEPS[this.tutorialStep];
        return step?.targetCell ? [step.targetCell] : [];
      }
      if (this.phase === "mission") {
        const m = MISSIONS[this.missionIndex];
        if (!m) return [];
        if (m.sequence) {
          const cur = m.sequence[this.missionSeqIndex];
          return cur ? [{ row: cur.row, col: cur.col, expectedBit: cur.bit }] : [];
        }
        if (m.targetRow !== void 0 && m.targetBits) {
          const needed = [];
          for (let c = 0; c < 8; c++) {
            if (this.cells[m.targetRow][c].bit !== m.targetBits[c]) {
              needed.push({ row: m.targetRow, col: c, expectedBit: m.targetBits[c] });
            }
          }
          if (needed.length === 0 && m.verifyRead && !this.missionReadVerified) {
            return [{ row: m.verifyRead.row, col: m.verifyRead.col, expectedBit: m.verifyRead.expectedBit }];
          }
          return needed;
        }
      }
      return [];
    }
    refreshUI() {
      const mission = this.phase === "mission" ? MISSIONS[this.missionIndex] ?? null : null;
      this.ui.updateTelemetry(this.nanoseconds, this.operations, this.score, this.phase, this.missionIndex);
      this.ui.updateControls(this.selectedRow, this.selectedCol, this.dataIn, this.writeEnable);
      this.ui.updateTutorial(this.phase === "tutorial", this.tutorialStep, this.writeEnable);
      this.ui.updateMissionPanel(this.phase, mission, this.missionSeqIndex, this.cells, this.missionReadVerified);
      this.syncSnapshot();
    }
    buildSnapshot() {
      const accuracy = this.operations > 0 ? Math.round(this.cleanOperations / this.operations * 100) : 100;
      return {
        screen: this.screen,
        phase: this.phase,
        score: this.score,
        lives: 3,
        player: { row: this.selectedRow, col: this.selectedCol },
        row: this.selectedRow,
        col: this.selectedCol,
        dataIn: this.dataIn,
        writeEnable: this.writeEnable,
        dataBusOut: this.dataBusOut,
        nanoseconds: this.nanoseconds,
        operations: this.operations,
        accuracy,
        tutorialStep: this.tutorialStep,
        missionIndex: this.missionIndex,
        missionsCompleted: this.missionsCompleted,
        modalOpen: this.modalOpen,
        muted: this.audio.isMuted()
      };
    }
    syncSnapshot() {
      Object.assign(this.stateSnapshot, this.buildSnapshot());
    }
    pollGamepad(dt) {
      if (this.screen !== "playing" || this.modalOpen) return;
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const axX = pad.axes[0] || 0;
      const axY = pad.axes[1] || 0;
      if (axY < -0.5 || pad.buttons[12]?.pressed) {
        this.stepAddress(-1, 0);
        this.gamepadCooldown = 0.18;
      } else if (axY > 0.5 || pad.buttons[13]?.pressed) {
        this.stepAddress(1, 0);
        this.gamepadCooldown = 0.18;
      } else if (axX < -0.5 || pad.buttons[14]?.pressed) {
        this.stepAddress(0, -1);
        this.gamepadCooldown = 0.18;
      } else if (axX > 0.5 || pad.buttons[15]?.pressed) {
        this.stepAddress(0, 1);
        this.gamepadCooldown = 0.18;
      } else if (pad.buttons[0]?.pressed) {
        this.pulse();
        this.gamepadCooldown = 0.24;
      } else if (pad.buttons[1]?.pressed) {
        this.setWriteEnable(!this.writeEnable);
        this.gamepadCooldown = 0.24;
      } else if (pad.buttons[2]?.pressed) {
        this.setDataIn(this.dataIn === 1 ? 0 : 1);
        this.gamepadCooldown = 0.24;
      }
    }
    update(dt) {
      if (this.paused) return;
      this.time += dt;
      if (this.screen === "title") {
        this.titleDemoTimer += dt;
        if (this.titleDemoTimer >= 1.15) {
          this.titleDemoTimer = 0;
          this.selectedCol = (this.selectedCol + 1) % 8;
          if (this.selectedCol === 0) {
            this.selectedRow = (this.selectedRow + 1) % 8;
          }
          this.cells[this.selectedRow][this.selectedCol].flashTimer = 0.75;
        }
      }
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const cell = this.cells[r][c];
          if (cell.flashTimer > 0) {
            cell.flashTimer = Math.max(0, cell.flashTimer - dt * 2.1);
          }
        }
      }
      for (let i = this.packets.length - 1; i >= 0; i--) {
        this.packets[i].progress += dt * 4.4;
        if (this.packets[i].progress >= 1) {
          this.packets.splice(i, 1);
        }
      }
      if (this.busBannerTimer > 0) {
        this.busBannerTimer = Math.max(0, this.busBannerTimer - dt);
      }
      this.pollGamepad(dt);
    }
    render() {
      const activeMission = this.phase === "mission" ? MISSIONS[this.missionIndex] : null;
      this.renderer.render({
        cells: this.cells,
        selectedRow: this.selectedRow,
        selectedCol: this.selectedCol,
        writeEnable: this.writeEnable,
        dataIn: this.dataIn,
        dataBusOut: this.dataBusOut,
        packets: this.packets,
        time: this.time,
        isTitle: this.screen === "title",
        targetCells: this.getCurrentTargetCells(),
        targetRow: activeMission?.targetRow ?? null,
        busBanner: this.busBanner,
        busBannerTimer: this.busBannerTimer
      });
    }
    loop(ts) {
      const dt = Math.min(0.05, Math.max(1e-3, (ts - this.lastTimestamp) / 1e3));
      this.lastTimestamp = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame((next) => this.loop(next));
    }
    sim(seconds) {
      const steps = Math.max(1, Math.ceil(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.update(dt);
      }
      this.render();
      this.syncSnapshot();
    }
    registerWindowHandle() {
      const handle = {
        state: this.stateSnapshot,
        sim: (seconds) => this.sim(seconds),
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        startGame: (skipTutorial) => this.startGame(Boolean(skipTutorial)),
        setAddress: (r, c) => this.setAddress(r, c),
        setDataIn: (bit) => this.setDataIn(bit),
        setWriteEnable: (on) => this.setWriteEnable(on),
        pulse: () => this.pulse(),
        dismissModal: () => this.dismissModal(),
        getCellBit: (r, c) => this.cells[r]?.[c]?.bit ?? 0
      };
      window.game = handle;
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new MatrixMemoryVaultGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9jdXJyaWN1bHVtLnRzIiwgIi4uL3NyYy9yZW5kZXJlci50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFZhdWx0QXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjQsXG4gICAgICBzZnhWb2x1bWU6IDAuNyxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbW12X211dGVkJ1xuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdEFuZFVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21Mb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gdHJ1ZTtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7IGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc3ludGgubXAzJyB9KTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgaWYgYXVkaW8gZmlsZSBjYW5ub3QgYmUgZGVjb2RlZCBpbiBoZWFkbGVzcyBtb2RlXG4gICAgICB9XG4gICAgfVxuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuOSwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuOSwgZmFkZU1zOiAzMDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGF5VG9uZShcbiAgICBmcmVxU3RhcnQ6IG51bWJlcixcbiAgICBmcmVxRW5kOiBudW1iZXIsXG4gICAgZHVyYXRpb246IG51bWJlcixcbiAgICB0eXBlOiBPc2NpbGxhdG9yVHlwZSxcbiAgICBnYWluUGVhazogbnVtYmVyLFxuICAgIGRlbGF5ID0gMFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgY3R4LnJlc3VtZSgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lICsgZGVsYXk7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9IHR5cGU7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxU3RhcnQsIG5vdyk7XG4gICAgaWYgKGZyZXFFbmQgIT09IGZyZXFTdGFydCkge1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKE1hdGgubWF4KDQwLCBmcmVxRW5kKSwgbm93ICsgZHVyYXRpb24pO1xuICAgIH1cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZShnYWluUGVhaywgbm93ICsgTWF0aC5taW4oMC4wMTIsIGR1cmF0aW9uICogMC4yNSkpO1xuICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgbm93ICsgZHVyYXRpb24pO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3NjLnN0b3Aobm93ICsgZHVyYXRpb24gKyAwLjAyKTtcbiAgfVxuXG4gIHBsYXlTZWxlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg3MjAsIDk2MCwgMC4wNDUsICd0cmlhbmdsZScsIDAuMTYpO1xuICB9XG5cbiAgcGxheUJpdFRvZ2dsZShiaXQ6IDAgfCAxKTogdm9pZCB7XG4gICAgaWYgKGJpdCA9PT0gMSkge1xuICAgICAgdGhpcy5wbGF5VG9uZSg1NDAsIDgxMCwgMC4wNTUsICdzaW5lJywgMC4xOCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheVRvbmUoNTgwLCAzOTAsIDAuMDU1LCAnc2luZScsIDAuMTYpO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlXcml0ZUVuYWJsZShvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChvbikge1xuICAgICAgdGhpcy5wbGF5VG9uZSgzMjAsIDY0MCwgMC4wOCwgJ3Nhd3Rvb3RoJywgMC4xMik7XG4gICAgICB0aGlzLnBsYXlUb25lKDY0MCwgOTYwLCAwLjA3LCAndHJpYW5nbGUnLCAwLjE0LCAwLjA0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wbGF5VG9uZSg2MjAsIDM0MCwgMC4wOCwgJ3RyaWFuZ2xlJywgMC4xNCk7XG4gICAgfVxuICB9XG5cbiAgcGxheVdyaXRlUHVsc2UoaXNPdmVyd3JpdGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoaXNPdmVyd3JpdGUpIHtcbiAgICAgIC8vIENyaXNwIGR1YWwtc3RhZ2Ugb3ZlcndyaXRlIGxvY2tcbiAgICAgIHRoaXMucGxheVRvbmUoNDQwLCA2NjAsIDAuMDksICdzYXd0b290aCcsIDAuMTIpO1xuICAgICAgdGhpcy5wbGF5VG9uZSg4ODAsIDEzMjAsIDAuMTMsICd0cmlhbmdsZScsIDAuMTgsIDAuMDUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBsYXlUb25lKDM4MCwgNzYwLCAwLjExLCAndHJpYW5nbGUnLCAwLjE4KTtcbiAgICAgIHRoaXMucGxheVRvbmUoNzYwLCAxMTQwLCAwLjEyLCAnc2luZScsIDAuMTYsIDAuMDQ1KTtcbiAgICB9XG4gIH1cblxuICBwbGF5UmVhZFB1bHNlKGJpdDogMCB8IDEpOiB2b2lkIHtcbiAgICAvLyBHbGFzc3kgc2FmZS1yZWFkIHNvbmFyIHBpbmcgb250byB0aGUgZGF0YSBidXNcbiAgICBjb25zdCBiYXNlID0gYml0ID09PSAxID8gODgwIDogNTg3O1xuICAgIHRoaXMucGxheVRvbmUoYmFzZSwgYmFzZSAqIDEuNSwgMC4xMiwgJ3NpbmUnLCAwLjIpO1xuICAgIHRoaXMucGxheVRvbmUoYmFzZSAqIDIsIGJhc2UgKiAyLCAwLjA5LCAndHJpYW5nbGUnLCAwLjA5LCAwLjA0KTtcbiAgfVxuXG4gIHBsYXlTdGVwQ29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5VG9uZSg2NTkuMjUsIDY1OS4yNSwgMC4wOSwgJ3RyaWFuZ2xlJywgMC4xOCwgMCk7XG4gICAgdGhpcy5wbGF5VG9uZSg4ODAsIDg4MCwgMC4xNCwgJ3RyaWFuZ2xlJywgMC4yLCAwLjA3KTtcbiAgfVxuXG4gIHBsYXlNaXNzaW9uQ29tcGxldGUoKTogdm9pZCB7XG4gICAgY29uc3Qgbm90ZXMgPSBbNTIzLjI1LCA2NTkuMjUsIDc4My45OSwgMTA0Ni41XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICB0aGlzLnBsYXlUb25lKGZyZXEsIGZyZXEsIDAuMTgsICd0cmlhbmdsZScsIDAuMiwgaSAqIDAuMDg1KTtcbiAgICAgIHRoaXMucGxheVRvbmUoZnJlcSAqIDIsIGZyZXEgKiAyLCAwLjE0LCAnc2luZScsIDAuMDcsIGkgKiAwLjA4NSk7XG4gICAgfSk7XG4gIH1cblxuICBwbGF5R2VudGxlSGludCgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlUb25lKDI2MCwgMjEwLCAwLjExLCAnc2luZScsIDAuMTQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0RGVmLCBNaXNzaW9uRGVmLCBUdXRvcmlhbFN0ZXBEZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdERlZj4gPSB7XG4gIGxhdGNoOiB7XG4gICAgaWQ6ICdsYXRjaCcsXG4gICAga2lja2VyOiAnQ09OQ0VQVCBcdTAwQjcgRkVFREJBQ0stTE9PUCBMQVRDSCcsXG4gICAgdGl0bGU6ICdIb3cgRWxlY3RyaWNpdHkgUmVtZW1iZXJzIGEgMSBvciAwJyxcbiAgICBib2R5OiAnSW5zaWRlIGV2ZXJ5IG1lbW9yeSBjZWxsIGlzIGEgdGlueSBjaXJjdWl0IGNhbGxlZCBhIGZlZWRiYWNrLWxvb3AgbGF0Y2guIEl0IGZlZWRzIGl0cyBvd24gZWxlY3RyaWNhbCBvdXRwdXQgcmlnaHQgYmFjayBpbnRvIGl0cyBpbnB1dFx1MjAxNGxpa2UgYSBzd2l0Y2ggdGhhdCBob2xkcyBpdHNlbGYgT04gb3IgT0ZGXHUyMDE0c28gaXQga2VlcHMgcmVtZW1iZXJpbmcgYSAxIG9yIDAgZm9yIGFzIGxvbmcgYXMgdGhlIGNoaXAgaGFzIHBvd2VyLicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBMaW5rOiBTdGF0aWMgUkFNIChTUkFNKSBpbnNpZGUgbW9kZXJuIENQVXMgdXNlcyBmZWVkYmFjay1sb29wIGxhdGNoZXMgdG8gc3RvcmUgZGF0YSBpbiBqdXN0IGEgZmV3IG5hbm9zZWNvbmRzISdcbiAgfSxcbiAgZGVjb2Rlcjoge1xuICAgIGlkOiAnZGVjb2RlcicsXG4gICAga2lja2VyOiAnQ09OQ0VQVCBcdTAwQjcgUk9XICYgQ09MVU1OIERFQ09ERVInLFxuICAgIHRpdGxlOiAnUGlucG9pbnRpbmcgT25lIENlbGwgaW4gYSAyRCBNYXRyaXgnLFxuICAgIGJvZHk6ICdXaXJpbmcgNjQgY2VsbHMgaW5kaXZpZHVhbGx5IHdvdWxkIHRha2UgdG9vIG1hbnkgd2lyZXMuIEluc3RlYWQsIGEgMkQgUkFNIGdyaWQgdXNlcyA4IFJvdyB3aXJlcyBhbmQgOCBDb2x1bW4gd2lyZXMuIE9ubHkgdGhlIHNpbmdsZSBjZWxsIHdoZXJlIHRoZSBnbG93aW5nIFJvdyBiZWFtIGFuZCBDb2x1bW4gYmVhbSBjcm9zcyB3YWtlcyB1cFx1MjAxNGxlYXZpbmcgZXZlcnkgbmVpZ2hib3IgdW50b3VjaGVkLicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBMaW5rOiBBIHNpbmdsZSAxNiBHQiBSQU0gc3RpY2sgdXNlcyBnaWdhbnRpYyAyRCBtYXRyaWNlcyB3aXRoIHRob3VzYW5kcyBvZiByb3dzIGFuZCBjb2x1bW5zIHRvIGZpbmQgYW55IGJ5dGUgaW5zdGFudGx5LidcbiAgfSxcbiAgd3JpdGVFbmFibGU6IHtcbiAgICBpZDogJ3dyaXRlRW5hYmxlJyxcbiAgICBraWNrZXI6ICdDT05DRVBUIFx1MDBCNyBXUklURS1FTkFCTEUgR0FURScsXG4gICAgdGl0bGU6ICdTYWZlIFJlYWRzIHZzLiBDbGVhbiBPdmVyd3JpdGVzJyxcbiAgICBib2R5OiAnVGhlIFdyaXRlLUVuYWJsZSB3aXJlIGFjdHMgbGlrZSBhIHNlY3VyaXR5IGdhdGUuIFdoZW4gV3JpdGUtRW5hYmxlIGlzIE9OLCBwdWxzaW5nIHNlbmRzIG5ldyBlbGVjdHJpY2l0eSBpbnRvIHRoZSBsYXRjaCBhbmQgY2xlYW5seSBvdmVyd3JpdGVzIHRoZSBvbGQgYml0LiBXaGVuIFdyaXRlLUVuYWJsZSBpcyBPRkYsIHRoZSBnYXRlIHN0YXlzIGxvY2tlZCBzbyB5b3UgY2FuIHNhZmVseSByZWFkIHRoZSBjZWxsIHdpdGhvdXQgY2hhbmdpbmcgaXQuJyxcbiAgICByZWFsV29ybGQ6ICdSZWFsLVdvcmxkIExpbms6IFdpdGhvdXQgYSBXcml0ZS1FbmFibGUgc2lnbmFsLCBzaW1wbHkgY2hlY2tpbmcgeW91ciBzY29yZSBvciBvcGVuaW5nIGEgZmlsZSBjb3VsZCBhY2NpZGVudGFsbHkgZXJhc2UgaXQhJ1xuICB9LFxuICBkYXRhQnVzOiB7XG4gICAgaWQ6ICdkYXRhQnVzJyxcbiAgICBraWNrZXI6ICdDT05DRVBUIFx1MDBCNyBEQVRBIEJVUycsXG4gICAgdGl0bGU6ICdUaGUgU2hhcmVkIEhpZ2h3YXkgZm9yIEJpdHMnLFxuICAgIGJvZHk6ICdBbGwgbWVtb3J5IGNlbGxzIHNoYXJlIGEgY29tbW9uIGhpZ2h3YXkgY2FsbGVkIHRoZSBEYXRhIEJ1cy4gV2hlbiB5b3UgcmVhZCBhIGNlbGwsIGl0cyBsYXRjaCBwdXNoZXMgaXRzIHN0b3JlZCAxIG9yIDAgb3V0IG9udG8gdGhlIERhdGEgQnVzIHNvIHRoZSBwcm9jZXNzb3IgY2FuIHVzZSBpdC4nLFxuICAgIHJlYWxXb3JsZDogJ1JlYWwtV29ybGQgTGluazogTW9kZXJuIGNvbXB1dGVycyB1c2UgNjQtYml0IERhdGEgQnVzZXMgdGhhdCBjYXJyeSA2NCBnbG93aW5nIGJpdHMgc2lkZSBieSBzaWRlIGluIGEgc2luZ2xlIGNsb2NrIHRpY2suJ1xuICB9LFxuICBieXRlRW5jb2Rpbmc6IHtcbiAgICBpZDogJ2J5dGVFbmNvZGluZycsXG4gICAga2lja2VyOiAnQ09OQ0VQVCBcdTAwQjcgOC1CSVQgQllURVMnLFxuICAgIHRpdGxlOiAnVHVybmluZyA4IExhdGNoZXMgaW50byBMZXR0ZXJzICYgQ29sb3JzJyxcbiAgICBib2R5OiAnT25lIGxhdGNoIGhvbGRzIGEgc2luZ2xlIGJpdCAoMCBvciAxKS4gRWlnaHQgbGF0Y2hlcyBsaW5lZCB1cCBpbiBhIHJvdyBmb3JtIDEgQnl0ZSAoMjU2IHBvc3NpYmxlIHBhdHRlcm5zKS4gQ29tcHV0ZXJzIHVzZSBieXRlcyB0byBlbmNvZGUgbGV0dGVycyAoQVNDSUkpLCBwaXhlbCBjb2xvcnMgKFJHQiksIGFuZCBnYW1lIGNvb3JkaW5hdGVzLicsXG4gICAgcmVhbFdvcmxkOiAnUmVhbC1Xb3JsZCBMaW5rOiBFdmVyeSBsZXR0ZXIgeW91IHR5cGUgaW4gYSB0ZXh0IG1lc3NhZ2UgaXMgc3RvcmVkIGluIHlvdXIgcGhvbmVcdTIwMTlzIFJBTSBhcyBhbiA4LWJpdCBieXRlISdcbiAgfVxufTtcblxuZXhwb3J0IGNvbnN0IFRVVE9SSUFMX1NURVBTOiBUdXRvcmlhbFN0ZXBEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnc2VsZWN0X2NlbGwnLFxuICAgIHRpdGxlOiAnMS4gQWltIHRoZSBSb3cgJiBDb2x1bW4gRGVjb2RlcnMnLFxuICAgIGJvZHk6ICdTZWxlY3QgY2VsbCBSMiwgQzMgdG8gY3Jvc3MgdGhlIGdsb3dpbmcgUm93IDIgYW5kIENvbHVtbiAzIGRlY29kZXIgYmVhbXMgcmlnaHQgb24gdG9wIG9mIHRoYXQgbGF0Y2guJyxcbiAgICB0aXA6ICdUYXAgY2VsbCBSMiwgQzMgZGlyZWN0bHkgb24gdGhlIG5lb24gZ3JpZCAob3IgdXNlIHRoZSBSb3cvQ29sICsvXHUyMjEyIGJ1dHRvbnMpLicsXG4gICAgaGlnaGxpZ2h0VGFyZ2V0OiAnZ3JpZCcsXG4gICAgdGFyZ2V0Q2VsbDogeyByb3c6IDIsIGNvbDogMyB9XG4gIH0sXG4gIHtcbiAgICBpZDogJ3NldF9kYXRhX2luJyxcbiAgICB0aXRsZTogJzIuIExvYWQgYSBcIjFcIiBvbnRvIERhdGEgSW5wdXQnLFxuICAgIGJvZHk6ICdCZWZvcmUgd3JpdGluZyB0byBtZW1vcnksIHNldCB0aGUgRGF0YSBJbnB1dCB3aXJlIHRvIDEgc28gaGlnaCB2b2x0YWdlIGlzIHJlYWR5IGF0IHRoZSBsYXRjaCBnYXRlLicsXG4gICAgdGlwOiAnUHJlc3MgdGhlIFwiMVwiIGJ1dHRvbiB1bmRlciBEQVRBIElOIChvciBwcmVzcyBrZXkgMSkuJyxcbiAgICBoaWdobGlnaHRUYXJnZXQ6ICdkYXRhSW4nLFxuICAgIHRhcmdldENlbGw6IHsgcm93OiAyLCBjb2w6IDMgfVxuICB9LFxuICB7XG4gICAgaWQ6ICdlbmFibGVfd3JpdGUnLFxuICAgIHRpdGxlOiAnMy4gRmxpcCBXcml0ZS1FbmFibGUgT04nLFxuICAgIGJvZHk6ICdSaWdodCBub3cgdGhlIG1lbW9yeSB2YXVsdCBpcyBpbiBzYWZlIFJFQUQgbW9kZS4gVHVybiBXUklURS1FTkFCTEUgT04gdG8gdW5sb2NrIHRoZSB0YXJnZXQgY2VsbCBmb3Igd3JpdGluZy4nLFxuICAgIHRpcDogJ0NsaWNrIFdSSVRFLUVOQUJMRSBzbyBpdCBzd2l0Y2hlcyB0byBPTiBcdTAwQjcgV1JJVEUgKG9yIHByZXNzIFcpLicsXG4gICAgaGlnaGxpZ2h0VGFyZ2V0OiAnd3JpdGVFbmFibGUnLFxuICAgIHRhcmdldENlbGw6IHsgcm93OiAyLCBjb2w6IDMgfVxuICB9LFxuICB7XG4gICAgaWQ6ICdwdWxzZV93cml0ZScsXG4gICAgdGl0bGU6ICc0LiBQdWxzZSB0aGUgV2lyZSB0byBTdG9yZSB0aGUgQml0JyxcbiAgICBib2R5OiAnU2VuZCBhbiBlbGVjdHJpY2FsIHB1bHNlIGRvd24gdGhlIFJvdyAmIENvbHVtbiB3aXJlcy4gV2F0Y2ggdGhlIGxhdGNoIGxvb3AgYXQgUjIsIEMzIGxvY2sgaW4gdGhlIDEgYW5kIGZsYXNoIGN5YW4hJyxcbiAgICB0aXA6ICdQcmVzcyBQVUxTRSBXSVJFIChvciBTcGFjZSAvIEVudGVyKS4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ3B1bHNlJyxcbiAgICB0YXJnZXRDZWxsOiB7IHJvdzogMiwgY29sOiAzIH1cbiAgfSxcbiAge1xuICAgIGlkOiAnc2FmZV9yZWFkJyxcbiAgICB0aXRsZTogJzUuIFR1cm4gV3JpdGUtRW5hYmxlIE9GRiAmIFNhZmUtUmVhZCcsXG4gICAgYm9keTogJ05vdyBmbGlwIFdSSVRFLUVOQUJMRSBiYWNrIE9GRiBhbmQgcHJlc3MgUFVMU0UgV0lSRSBhZ2Fpbi4gVGhlIGxhdGNoIG91dHB1dHMgaXRzIHN0b3JlZCAxIHRvIHRoZSBEYXRhIEJ1cyB3aXRob3V0IGNoYW5naW5nIScsXG4gICAgdGlwOiAnU3dpdGNoIFdSSVRFLUVOQUJMRSBPRkYsIHRoZW4gcHJlc3MgUFVMU0UgV0lSRS4nLFxuICAgIGhpZ2hsaWdodFRhcmdldDogJ3dyaXRlRW5hYmxlJyxcbiAgICB0YXJnZXRDZWxsOiB7IHJvdzogMiwgY29sOiAzIH1cbiAgfVxuXTtcblxuZXhwb3J0IGNvbnN0IE1JU1NJT05TOiBNaXNzaW9uRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ20xX292ZXJ3cml0ZScsXG4gICAgaW5kZXg6IDAsXG4gICAgdGl0bGU6ICdDbGVhbiBPdmVyd3JpdGUgJiBTYWZlIFJlYWQnLFxuICAgIHNob3J0RGVzYzogJ1ByYWN0aWNlIHVwZGF0aW5nIGEgbGl2ZSBtZW1vcnkgY2VsbCB3aXRob3V0IGRpc3R1cmJpbmcgaXRzIG5laWdoYm9ycy4nLFxuICAgIGNvbmNlcHRJZDogJ3dyaXRlRW5hYmxlJyxcbiAgICBzZXF1ZW5jZTogW1xuICAgICAge1xuICAgICAgICBvcDogJ3dyaXRlJyxcbiAgICAgICAgcm93OiAxLFxuICAgICAgICBjb2w6IDQsXG4gICAgICAgIGJpdDogMSxcbiAgICAgICAgaGludDogJ1dyaXRlIDEgaW50byBjZWxsIFIxLCBDNCAoV3JpdGUtRW5hYmxlIE9OLCBEYXRhIEluID0gMSwgdGhlbiBQdWxzZSkuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgb3A6ICdvdmVyd3JpdGUnLFxuICAgICAgICByb3c6IDEsXG4gICAgICAgIGNvbDogNCxcbiAgICAgICAgYml0OiAwLFxuICAgICAgICBoaW50OiAnQ2xlYW4gT3ZlcndyaXRlOiBLZWVwIFdyaXRlLUVuYWJsZSBPTiwgc2V0IERhdGEgSW4gPSAwLCBhbmQgUHVsc2UgUjEsIEM0IHRvIHJlcGxhY2UgdGhlIDEgd2l0aCAwLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIG9wOiAncmVhZCcsXG4gICAgICAgIHJvdzogMSxcbiAgICAgICAgY29sOiA0LFxuICAgICAgICBiaXQ6IDAsXG4gICAgICAgIGhpbnQ6ICdTYWZlIFJldHJpZXZhbDogVHVybiBXcml0ZS1FbmFibGUgT0ZGIGFuZCBQdWxzZSBSMSwgQzQgdG8gcmVhZCAwIG9udG8gdGhlIERhdGEgQnVzLidcbiAgICAgIH1cbiAgICBdLFxuICAgIGNvbXBsZXRpb25UaXRsZTogJ0NsZWFuIE92ZXJ3cml0ZSBNYXN0ZXJlZCEnLFxuICAgIGNvbXBsZXRpb25Cb2R5OiAnWW91IHJlcGxhY2VkIGEgc3RvcmVkIDEgd2l0aCBhIDAgaW5zaWRlIHRoZSBleGFjdCBzYW1lIGZlZWRiYWNrLWxvb3AgbGF0Y2gsIHRoZW4gcmVhZCBpdCBzYWZlbHkgb250byB0aGUgRGF0YSBCdXNcdTIwMTRhbGwgaW4gYSBmZXcgZG96ZW4gbmFub3NlY29uZHMuJyxcbiAgICBjb21wbGV0aW9uUmVhbFdvcmxkOiAnRXZlcnkgdGltZSB5b3VyIHNjb3JlIGNoYW5nZXMgaW4gYSB2aWRlbyBnYW1lLCBSQU0gcGVyZm9ybXMgYSBjbGVhbiBvdmVyd3JpdGUganVzdCBsaWtlIHRoYXQhJ1xuICB9LFxuICB7XG4gICAgaWQ6ICdtMl9hc2NpaV9hJyxcbiAgICBpbmRleDogMSxcbiAgICB0aXRsZTogXCJTdG9yZSBBU0NJSSBMZXR0ZXIgJ0EnXCIsXG4gICAgc2hvcnREZXNjOiBcIlByb2dyYW0gUm93IFIwIHdpdGggdGhlIDgtYml0IEFTQ0lJIGJ5dGUgMDEwMDAwMDEgKDY1ID0gJ0EnKSwgdGhlbiBzYWZlbHkgcmVhZCBSMCwgQzcuXCIsXG4gICAgY29uY2VwdElkOiAnYnl0ZUVuY29kaW5nJyxcbiAgICB0YXJnZXRSb3c6IDAsXG4gICAgdGFyZ2V0Qml0czogWzAsIDEsIDAsIDAsIDAsIDAsIDAsIDFdLFxuICAgIHRhcmdldExhYmVsOiBcIkFTQ0lJICdBJyAoNjUpXCIsXG4gICAgdmVyaWZ5UmVhZDogeyByb3c6IDAsIGNvbDogNywgZXhwZWN0ZWRCaXQ6IDEgfSxcbiAgICBjb21wbGV0aW9uVGl0bGU6IFwiQnl0ZSBTdG9yZWQ6IExldHRlciAnQSchXCIsXG4gICAgY29tcGxldGlvbkJvZHk6IFwiUm93IFIwIG5vdyBob2xkcyAwMTAwMDAwMVx1MjAxNHRoZSB1bml2ZXJzYWwgQVNDSUkgY29kZSBmb3IgdXBwZXJjYXNlICdBJy4gT25seSB0d28gbGF0Y2hlcyBuZWVkZWQgdG8gYmUgZmxpcHBlZCB0byAxIVwiLFxuICAgIGNvbXBsZXRpb25SZWFsV29ybGQ6ICdXaGVuIHlvdSB0eXBlIGEgZG9jdW1lbnQgb3IgY2hhdCBtZXNzYWdlLCBlYWNoIGNoYXJhY3RlciBzaXRzIGluIFJBTSBhcyBhbiA4LWJpdCByb3cgb2YgbGF0Y2hlcy4nXG4gIH0sXG4gIHtcbiAgICBpZDogJ20zX2FzY2lpX2hpJyxcbiAgICBpbmRleDogMixcbiAgICB0aXRsZTogXCJTdG9yZSBBU0NJSSBMZXR0ZXIgJ0gnXCIsXG4gICAgc2hvcnREZXNjOiBcIldyaXRlIDAxMDAxMDAwICg3MiA9ICdIJykgaW50byBSb3cgUjIgd2l0aG91dCBhbHRlcmluZyBSb3cgUjAsIHRoZW4gc2FmZWx5IHJlYWQgUjIsIEM0LlwiLFxuICAgIGNvbmNlcHRJZDogJ2RlY29kZXInLFxuICAgIHRhcmdldFJvdzogMixcbiAgICB0YXJnZXRCaXRzOiBbMCwgMSwgMCwgMCwgMSwgMCwgMCwgMF0sXG4gICAgdGFyZ2V0TGFiZWw6IFwiQVNDSUkgJ0gnICg3MilcIixcbiAgICB2ZXJpZnlSZWFkOiB7IHJvdzogMiwgY29sOiA0LCBleHBlY3RlZEJpdDogMSB9LFxuICAgIGNvbXBsZXRpb25UaXRsZTogJ05laWdoYm9yaW5nIFJvd3MgUHJvdGVjdGVkIScsXG4gICAgY29tcGxldGlvbkJvZHk6IFwiQmVjYXVzZSB0aGUgUm93ICYgQ29sdW1uIGRlY29kZXJzIG9ubHkgZW5lcmdpemUgb25lIGludGVyc2VjdGlvbiBhdCBhIHRpbWUsIFJvdyBSMCBrZXB0ICdBJyBzYWZlbHkgaW50YWN0IHdoaWxlIHlvdSBzdG9yZWQgJ0gnIGluIFJvdyBSMi5cIixcbiAgICBjb21wbGV0aW9uUmVhbFdvcmxkOiAnQWRkcmVzcyBpc29sYXRpb24gaXMgd2h5IG9wZW5pbmcgYSBuZXcgYnJvd3NlciB0YWIgbmV2ZXIgc2NyYW1ibGVzIHRoZSBkYXRhIGluIHlvdXIgb3RoZXIgdGFicy4nXG4gIH0sXG4gIHtcbiAgICBpZDogJ200X3BpeGVsX2N5YW4nLFxuICAgIGluZGV4OiAzLFxuICAgIHRpdGxlOiAnUHJvZ3JhbSBhIE5lb24gUGl4ZWwgQnl0ZScsXG4gICAgc2hvcnREZXNjOiAnU3RvcmUgYnJpZ2h0bmVzcyB2YWx1ZSAyMTQgKDExMDEwMTEwKSBpbiBSb3cgUjQgdG8gcG93ZXIgYSBjeWFuIHNjcmVlbiBwaXhlbCwgdGhlbiByZWFkIFI0LCBDMC4nLFxuICAgIGNvbmNlcHRJZDogJ2RhdGFCdXMnLFxuICAgIHRhcmdldFJvdzogNCxcbiAgICB0YXJnZXRCaXRzOiBbMSwgMSwgMCwgMSwgMCwgMSwgMSwgMF0sXG4gICAgdGFyZ2V0TGFiZWw6ICdDWUFOIFBJWEVMICgyMTQpJyxcbiAgICBzd2F0Y2hDb2xvcjogJyMxYWQ2ZWInLFxuICAgIHZlcmlmeVJlYWQ6IHsgcm93OiA0LCBjb2w6IDAsIGV4cGVjdGVkQml0OiAxIH0sXG4gICAgY29tcGxldGlvblRpdGxlOiAnVmlkZW8gUkFNIFBpeGVsIExpdCEnLFxuICAgIGNvbXBsZXRpb25Cb2R5OiAnWW91IGVuY29kZWQgYnJpZ2h0bmVzcyAyMTQgKDEyOCs2NCsxNis0KzIpIGFjcm9zcyA4IGxhdGNoZXMgaW4gUm93IFI0IGFuZCBzZW50IGEgdmVyaWZpY2F0aW9uIGJpdCBvdXQgb24gdGhlIERhdGEgQnVzLicsXG4gICAgY29tcGxldGlvblJlYWxXb3JsZDogJ0dyYXBoaWNzIGNhcmRzIHVzZSBWaWRlbyBSQU0gKFZSQU0pIG1hdHJpY2VzIHN0b3JpbmcgbWlsbGlvbnMgb2YgUkdCIHBpeGVsIGJ5dGVzIHJlZnJlc2hlZCA2MCsgdGltZXMgZXZlcnkgc2Vjb25kLidcbiAgfSxcbiAge1xuICAgIGlkOiAnbTVfcGF0Y2hfc2Vuc29yJyxcbiAgICBpbmRleDogNCxcbiAgICB0aXRsZTogJ1BhdGNoIENvcnJ1cHRlZCBTZW5zb3IgQnl0ZScsXG4gICAgc2hvcnREZXNjOiAnUm93IFI2IGhvbGRzIDEwMTEwMDExLiBDbGVhbmx5IG92ZXJ3cml0ZSBqdXN0IDIgYml0cyB0byByZXBhaXIgaXQgdG8gMTAwMTAxMTEgKDE1MSksIHRoZW4gcmVhZCBSNiwgQzUuJyxcbiAgICBzZWVkQ2VsbHM6IFtcbiAgICAgIHsgcm93OiA2LCBjb2w6IDAsIGJpdDogMSB9LFxuICAgICAgeyByb3c6IDYsIGNvbDogMSwgYml0OiAwIH0sXG4gICAgICB7IHJvdzogNiwgY29sOiAyLCBiaXQ6IDEgfSxcbiAgICAgIHsgcm93OiA2LCBjb2w6IDMsIGJpdDogMSB9LFxuICAgICAgeyByb3c6IDYsIGNvbDogNCwgYml0OiAwIH0sXG4gICAgICB7IHJvdzogNiwgY29sOiA1LCBiaXQ6IDAgfSxcbiAgICAgIHsgcm93OiA2LCBjb2w6IDYsIGJpdDogMSB9LFxuICAgICAgeyByb3c6IDYsIGNvbDogNywgYml0OiAxIH1cbiAgICBdLFxuICAgIHRhcmdldFJvdzogNixcbiAgICB0YXJnZXRCaXRzOiBbMSwgMCwgMCwgMSwgMCwgMSwgMSwgMV0sXG4gICAgdGFyZ2V0TGFiZWw6ICdTRU5TT1IgT0sgKDE1MSknLFxuICAgIHZlcmlmeVJlYWQ6IHsgcm93OiA2LCBjb2w6IDUsIGV4cGVjdGVkQml0OiAxIH0sXG4gICAgY29tcGxldGlvblRpdGxlOiAnTWVtb3J5IFZhdWx0IEFyY2hpdGVjdCBDZXJ0aWZpZWQhJyxcbiAgICBjb21wbGV0aW9uQm9keTogJ1lvdSByZXBhaXJlZCB0aGUgc2Vuc29yIGJ5dGUgYnkgb3ZlcndyaXRpbmcgb25seSBSNiwgQzIgKDFcdTIxOTIwKSBhbmQgUjYsIEM1ICgwXHUyMTkyMSkgd2hpbGUga2VlcGluZyBhbGwgNiBoZWFsdGh5IGJpdHMgdW50b3VjaGVkLiBGcmVlIExhYiBNb2RlIGlzIG5vdyB1bmxvY2tlZCEnLFxuICAgIGNvbXBsZXRpb25SZWFsV29ybGQ6ICdTcGFjZWNyYWZ0IGFuZCBzZXJ2ZXJzIHVzZSBFcnJvci1Db3JyZWN0aW5nIENvZGUgKEVDQykgUkFNIHRvIGRldGVjdCBhbmQgb3ZlcndyaXRlIHNpbmdsZSBmbGlwcGVkIGJpdHMgaW4gbmFub3NlY29uZHMuJ1xuICB9XG5dO1xuIiwgImltcG9ydCB0eXBlIHsgQml0LCBSYW1DZWxsLCBTaWduYWxQYWNrZXQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBNYXRyaXhIaXRSZXN1bHQge1xuICB0eXBlOiAnY2VsbCcgfCAncm93JyB8ICdjb2wnO1xuICByb3c6IG51bWJlcjtcbiAgY29sOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgUmVuZGVyU3RhdGUge1xuICBjZWxsczogUmFtQ2VsbFtdW107XG4gIHNlbGVjdGVkUm93OiBudW1iZXI7XG4gIHNlbGVjdGVkQ29sOiBudW1iZXI7XG4gIHdyaXRlRW5hYmxlOiBib29sZWFuO1xuICBkYXRhSW46IEJpdDtcbiAgZGF0YUJ1c091dDogQml0IHwgbnVsbDtcbiAgcGFja2V0czogU2lnbmFsUGFja2V0W107XG4gIHRpbWU6IG51bWJlcjtcbiAgaXNUaXRsZTogYm9vbGVhbjtcbiAgLyoqIE9wdGlvbmFsIGNlbGxzIHRvIGhpZ2hsaWdodCBhcyBtaXNzaW9uL3R1dG9yaWFsIHRhcmdldHMgKi9cbiAgdGFyZ2V0Q2VsbHM6IEFycmF5PHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyOyBleHBlY3RlZEJpdD86IEJpdCB9PjtcbiAgLyoqIE9wdGlvbmFsIHRhcmdldCByb3cgdG8gZW1waGFzaXplICovXG4gIHRhcmdldFJvdzogbnVtYmVyIHwgbnVsbDtcbiAgLyoqIExhc3Qgc3RhdHVzIHRleHQgc2hvd24gbmVhciBkYXRhIGJ1cyBvbiBjYW52YXMgKi9cbiAgYnVzQmFubmVyOiBzdHJpbmc7XG4gIGJ1c0Jhbm5lclRpbWVyOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBHcmlkR2VvbWV0cnkge1xuICBvcmlnaW5YOiBudW1iZXI7XG4gIG9yaWdpblk6IG51bWJlcjtcbiAgY2VsbFNpemU6IG51bWJlcjtcbiAgZ2FwOiBudW1iZXI7XG4gIHN0ZXA6IG51bWJlcjtcbiAgZ3JpZFNpemU6IG51bWJlcjtcbiAgZGVjb2RlckxlZnQ6IG51bWJlcjtcbiAgZGVjb2RlclRvcDogbnVtYmVyO1xuICBieXRlQ29sWDogbnVtYmVyO1xuICBzaG93Qnl0ZUNvbDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIFJhbU1hdHJpeFJlbmRlcmVyIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gNjQwO1xuICBwcml2YXRlIGhlaWdodCA9IDQ4MDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIGdlb206IEdyaWRHZW9tZXRyeSA9IHtcbiAgICBvcmlnaW5YOiA4MCxcbiAgICBvcmlnaW5ZOiA2MCxcbiAgICBjZWxsU2l6ZTogNDgsXG4gICAgZ2FwOiA2LFxuICAgIHN0ZXA6IDU0LFxuICAgIGdyaWRTaXplOiA0MzIsXG4gICAgZGVjb2RlckxlZnQ6IDIwLFxuICAgIGRlY29kZXJUb3A6IDE0LFxuICAgIGJ5dGVDb2xYOiA1MjAsXG4gICAgc2hvd0J5dGVDb2w6IHRydWVcbiAgfTtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50KSB7XG4gICAgdGhpcy5jYW52YXMgPSBjYW52YXM7XG4gICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjdHgpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICBpbWcuc3JjID0gJ2Fzc2V0cy9iZ19jaXJjdWl0LnBuZyc7XG4gICAgaW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdJbWFnZSA9IGltZztcbiAgICAgIHRoaXMuYmdMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcGFyZW50ID0gdGhpcy5jYW52YXMucGFyZW50RWxlbWVudDtcbiAgICBpZiAoIXBhcmVudCkgcmV0dXJuO1xuICAgIGNvbnN0IHJlY3QgPSBwYXJlbnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDI0MCwgTWF0aC5mbG9vcihyZWN0LndpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyMDAsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQpKTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuXG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcblxuICAgIHRoaXMuY29tcHV0ZUdlb21ldHJ5KCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVHZW9tZXRyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy53aWR0aCA8IDQ2MCB8fCB0aGlzLmhlaWdodCA8IDM0MDtcbiAgICBjb25zdCBzaG93Qnl0ZUNvbCA9IHRoaXMud2lkdGggPj0gNDMwO1xuICAgIGNvbnN0IGxlZnRQYWQgPSBjb21wYWN0ID8gNDIgOiA2NjtcbiAgICBjb25zdCB0b3BQYWQgPSBjb21wYWN0ID8gMzggOiA1ODtcbiAgICBjb25zdCByaWdodFBhZCA9IHNob3dCeXRlQ29sID8gKGNvbXBhY3QgPyA3NCA6IDk2KSA6IDE0O1xuICAgIGNvbnN0IGJvdHRvbVBhZCA9IGNvbXBhY3QgPyAyNCA6IDM4O1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMTYwLCB0aGlzLndpZHRoIC0gbGVmdFBhZCAtIHJpZ2h0UGFkKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNjAsIHRoaXMuaGVpZ2h0IC0gdG9wUGFkIC0gYm90dG9tUGFkKTtcbiAgICBjb25zdCBtYXhHcmlkID0gTWF0aC5taW4oYXZhaWxXLCBhdmFpbEgsIDU2MCk7XG5cbiAgICBjb25zdCBnYXAgPSBtYXhHcmlkIDwgMjgwID8gMyA6IG1heEdyaWQgPCAzODAgPyA1IDogNztcbiAgICBjb25zdCBjZWxsU2l6ZSA9IE1hdGgubWF4KDIwLCBNYXRoLmZsb29yKChtYXhHcmlkIC0gZ2FwICogNykgLyA4KSk7XG4gICAgY29uc3Qgc3RlcCA9IGNlbGxTaXplICsgZ2FwO1xuICAgIGNvbnN0IGdyaWRTaXplID0gY2VsbFNpemUgKiA4ICsgZ2FwICogNztcblxuICAgIGNvbnN0IHRvdGFsVyA9IGxlZnRQYWQgKyBncmlkU2l6ZSArIHJpZ2h0UGFkO1xuICAgIGNvbnN0IHRvdGFsSCA9IHRvcFBhZCArIGdyaWRTaXplICsgYm90dG9tUGFkO1xuICAgIGNvbnN0IG9mZnNldFggPSBNYXRoLmZsb29yKCh0aGlzLndpZHRoIC0gdG90YWxXKSAqIDAuNSk7XG4gICAgY29uc3Qgb2Zmc2V0WSA9IE1hdGguZmxvb3IoKHRoaXMuaGVpZ2h0IC0gdG90YWxIKSAqIDAuNSk7XG5cbiAgICB0aGlzLmdlb20gPSB7XG4gICAgICBvcmlnaW5YOiBvZmZzZXRYICsgbGVmdFBhZCxcbiAgICAgIG9yaWdpblk6IG9mZnNldFkgKyB0b3BQYWQsXG4gICAgICBjZWxsU2l6ZSxcbiAgICAgIGdhcCxcbiAgICAgIHN0ZXAsXG4gICAgICBncmlkU2l6ZSxcbiAgICAgIGRlY29kZXJMZWZ0OiBvZmZzZXRYICsgbGVmdFBhZCAtIChjb21wYWN0ID8gMzYgOiA1NiksXG4gICAgICBkZWNvZGVyVG9wOiBvZmZzZXRZICsgdG9wUGFkIC0gKGNvbXBhY3QgPyAyNiA6IDM4KSxcbiAgICAgIGJ5dGVDb2xYOiBvZmZzZXRYICsgbGVmdFBhZCArIGdyaWRTaXplICsgKGNvbXBhY3QgPyAxMCA6IDE0KSxcbiAgICAgIHNob3dCeXRlQ29sXG4gICAgfTtcbiAgfVxuXG4gIGhpdFRlc3QoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBNYXRyaXhIaXRSZXN1bHQgfCBudWxsIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgeCA9IGNsaWVudFggLSByZWN0LmxlZnQ7XG4gICAgY29uc3QgeSA9IGNsaWVudFkgLSByZWN0LnRvcDtcbiAgICBjb25zdCBnID0gdGhpcy5nZW9tO1xuXG4gICAgLy8gSW5zaWRlIDh4OCBjZWxsIG1hdHJpeFxuICAgIGlmIChcbiAgICAgIHggPj0gZy5vcmlnaW5YIC0gNCAmJlxuICAgICAgeCA8PSBnLm9yaWdpblggKyBnLmdyaWRTaXplICsgNCAmJlxuICAgICAgeSA+PSBnLm9yaWdpblkgLSA0ICYmXG4gICAgICB5IDw9IGcub3JpZ2luWSArIGcuZ3JpZFNpemUgKyA0XG4gICAgKSB7XG4gICAgICBjb25zdCBjb2wgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig3LCBNYXRoLmZsb29yKCh4IC0gZy5vcmlnaW5YKSAvIGcuc3RlcCkpKTtcbiAgICAgIGNvbnN0IHJvdyA9IE1hdGgubWF4KDAsIE1hdGgubWluKDcsIE1hdGguZmxvb3IoKHkgLSBnLm9yaWdpblkpIC8gZy5zdGVwKSkpO1xuICAgICAgcmV0dXJuIHsgdHlwZTogJ2NlbGwnLCByb3csIGNvbCB9O1xuICAgIH1cblxuICAgIC8vIExlZnQgUm93IGRlY29kZXIgaGVhZGVyXG4gICAgaWYgKFxuICAgICAgeCA+PSBnLmRlY29kZXJMZWZ0IC0gOCAmJlxuICAgICAgeCA8IGcub3JpZ2luWCAmJlxuICAgICAgeSA+PSBnLm9yaWdpblkgJiZcbiAgICAgIHkgPD0gZy5vcmlnaW5ZICsgZy5ncmlkU2l6ZVxuICAgICkge1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oNywgTWF0aC5mbG9vcigoeSAtIGcub3JpZ2luWSkgLyBnLnN0ZXApKSk7XG4gICAgICByZXR1cm4geyB0eXBlOiAncm93Jywgcm93LCBjb2w6IDAgfTtcbiAgICB9XG5cbiAgICAvLyBUb3AgQ29sdW1uIGRlY29kZXIgaGVhZGVyXG4gICAgaWYgKFxuICAgICAgeSA+PSBnLmRlY29kZXJUb3AgLSA4ICYmXG4gICAgICB5IDwgZy5vcmlnaW5ZICYmXG4gICAgICB4ID49IGcub3JpZ2luWCAmJlxuICAgICAgeCA8PSBnLm9yaWdpblggKyBnLmdyaWRTaXplXG4gICAgKSB7XG4gICAgICBjb25zdCBjb2wgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig3LCBNYXRoLmZsb29yKCh4IC0gZy5vcmlnaW5YKSAvIGcuc3RlcCkpKTtcbiAgICAgIHJldHVybiB7IHR5cGU6ICdjb2wnLCByb3c6IDAsIGNvbCB9O1xuICAgIH1cblxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcmVuZGVyKHN0YXRlOiBSZW5kZXJTdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcbiAgICBjb25zdCBnID0gdGhpcy5nZW9tO1xuXG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIDEuIERhcmsgc2lsaWNvbiBjaXJjdWl0LWJvYXJkIGJhY2tkcm9wXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMDUwOTE0JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG4gICAgaWYgKHRoaXMuYmdMb2FkZWQgJiYgdGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCBpbWdSYXRpbyA9IHRoaXMuYmdJbWFnZS53aWR0aCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICBjb25zdCB2aWV3UmF0aW8gPSB3IC8gaDtcbiAgICAgIGxldCBkcmF3VyA9IHc7XG4gICAgICBsZXQgZHJhd0ggPSBoO1xuICAgICAgbGV0IGRyYXdYID0gMDtcbiAgICAgIGxldCBkcmF3WSA9IDA7XG4gICAgICBpZiAodmlld1JhdGlvID4gaW1nUmF0aW8pIHtcbiAgICAgICAgZHJhd0ggPSB3IC8gaW1nUmF0aW87XG4gICAgICAgIGRyYXdZID0gKGggLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3VyA9IGggKiBpbWdSYXRpbztcbiAgICAgICAgZHJhd1ggPSAodyAtIGRyYXdXKSAqIDAuNTtcbiAgICAgIH1cbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjQyO1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1hZ2UsIGRyYXdYLCBkcmF3WSwgZHJhd1csIGRyYXdIKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHJhZGlhbCBzcG90bGlnaHQgdmlnbmV0dGUgYmVoaW5kIHRoZSBSQU0gbWF0cml4XG4gICAgY29uc3QgY2VudGVyWCA9IGcub3JpZ2luWCArIGcuZ3JpZFNpemUgKiAwLjU7XG4gICAgY29uc3QgY2VudGVyWSA9IGcub3JpZ2luWSArIGcuZ3JpZFNpemUgKiAwLjU7XG4gICAgY29uc3QgcmFkID0gTWF0aC5tYXgoZy5ncmlkU2l6ZSAqIDAuODUsIDIyMCk7XG4gICAgY29uc3QgdmlnbmV0dGUgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoY2VudGVyWCwgY2VudGVyWSwgZy5ncmlkU2l6ZSAqIDAuMTUsIGNlbnRlclgsIGNlbnRlclksIHJhZCk7XG4gICAgdmlnbmV0dGUuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDE0LCAzNCwgNjgsIDAuMjUpJyk7XG4gICAgdmlnbmV0dGUuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDMsIDYsIDE1LCAwLjcyKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSB2aWduZXR0ZTtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyAyLiBTaWxpY29uIGRpZSBvdXRlciBmcmFtZSBhcm91bmQgdGhlIDh4OCBtYXRyaXhcbiAgICBjb25zdCBmcmFtZVBhZCA9IE1hdGgubWF4KDgsIE1hdGguZmxvb3IoZy5nYXAgKiAxLjQpKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSg3LCAxNCwgMjksIDAuODYpJztcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSg0NSwgMjEyLCAyNTUsIDAuMjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIHRoaXMucm91bmRSZWN0KFxuICAgICAgY3R4LFxuICAgICAgZy5vcmlnaW5YIC0gZnJhbWVQYWQsXG4gICAgICBnLm9yaWdpblkgLSBmcmFtZVBhZCxcbiAgICAgIGcuZ3JpZFNpemUgKyBmcmFtZVBhZCAqIDIsXG4gICAgICBnLmdyaWRTaXplICsgZnJhbWVQYWQgKiAyLFxuICAgICAgMTBcbiAgICApO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAzLiBCYWNrZ3JvdW5kIHdpcmUgYnVzIHRyYWNlcyAoOCByb3dzICYgOCBjb2x1bW5zKVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzgsIDg2LCAxNDgsIDAuMzUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgY29uc3QgY3kgPSBnLm9yaWdpblkgKyBpICogZy5zdGVwICsgZy5jZWxsU2l6ZSAqIDAuNTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZy5vcmlnaW5YIC0gZnJhbWVQYWQgLSA4LCBjeSk7XG4gICAgICBjdHgubGluZVRvKGcub3JpZ2luWCArIGcuZ3JpZFNpemUgKyBmcmFtZVBhZCwgY3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjb25zdCBjeCA9IGcub3JpZ2luWCArIGkgKiBnLnN0ZXAgKyBnLmNlbGxTaXplICogMC41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhjeCwgZy5vcmlnaW5ZIC0gZnJhbWVQYWQgLSA4KTtcbiAgICAgIGN0eC5saW5lVG8oY3gsIGcub3JpZ2luWSArIGcuZ3JpZFNpemUgKyBmcmFtZVBhZCArIDYpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNC4gVGFyZ2V0IHJvdyBzdWJ0bGUgaGlnaGxpZ2h0IGZvciA4LWJpdCBieXRlIG1pc3Npb25zXG4gICAgaWYgKHN0YXRlLnRhcmdldFJvdyAhPT0gbnVsbCAmJiAhc3RhdGUuaXNUaXRsZSkge1xuICAgICAgY29uc3QgcnkgPSBnLm9yaWdpblkgKyBzdGF0ZS50YXJnZXRSb3cgKiBnLnN0ZXAgLSAzO1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsIDE4NCwgNDgsIDAuMDgpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMTg0LCA0OCwgMC4zNiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGcub3JpZ2luWCAtIDQsIHJ5LCBnLmdyaWRTaXplICsgOCwgZy5jZWxsU2l6ZSArIDYsIDYpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNS4gUHVsc2luZyBSb3cgJiBDb2x1bW4gRGVjb2RlciBCZWFtc1xuICAgIGNvbnN0IGJlYW1Db2xvciA9IHN0YXRlLndyaXRlRW5hYmxlID8gJyNmZjNiOWEnIDogJyMyMmYyZmYnO1xuICAgIGNvbnN0IGJlYW1HbG93ID0gc3RhdGUud3JpdGVFbmFibGUgPyAncmdiYSgyNTUsIDU5LCAxNTQsIDAuMjQpJyA6ICdyZ2JhKDM0LCAyNDIsIDI1NSwgMC4yMiknO1xuICAgIGNvbnN0IHB1bHNlQWxwaGEgPSAwLjY4ICsgMC4zMiAqIE1hdGguc2luKHN0YXRlLnRpbWUgKiA1LjIpO1xuXG4gICAgY29uc3QgYWN0aXZlUm93WSA9IGcub3JpZ2luWSArIHN0YXRlLnNlbGVjdGVkUm93ICogZy5zdGVwICsgZy5jZWxsU2l6ZSAqIDAuNTtcbiAgICBjb25zdCBhY3RpdmVDb2xYID0gZy5vcmlnaW5YICsgc3RhdGUuc2VsZWN0ZWRDb2wgKiBnLnN0ZXAgKyBnLmNlbGxTaXplICogMC41O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBXaWRlIHNvZnQgbmVvbiBiZWFtIGJhbmRcbiAgICBjdHguZmlsbFN0eWxlID0gYmVhbUdsb3c7XG4gICAgY3R4LmZpbGxSZWN0KGcub3JpZ2luWCAtIGZyYW1lUGFkLCBnLm9yaWdpblkgKyBzdGF0ZS5zZWxlY3RlZFJvdyAqIGcuc3RlcCwgZy5ncmlkU2l6ZSArIGZyYW1lUGFkICogMiwgZy5jZWxsU2l6ZSk7XG4gICAgY3R4LmZpbGxSZWN0KGcub3JpZ2luWCArIHN0YXRlLnNlbGVjdGVkQ29sICogZy5zdGVwLCBnLm9yaWdpblkgLSBmcmFtZVBhZCwgZy5jZWxsU2l6ZSwgZy5ncmlkU2l6ZSArIGZyYW1lUGFkICogMik7XG5cbiAgICAvLyBDb3JlIGhpZ2gtZW5lcmd5IGRlY29kZXIgd2lyZSBiZWFtXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYmVhbUNvbG9yO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IHB1bHNlQWxwaGE7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNDtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBiZWFtQ29sb3I7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGcub3JpZ2luWCAtIGZyYW1lUGFkIC0gMTAsIGFjdGl2ZVJvd1kpO1xuICAgIGN0eC5saW5lVG8oZy5vcmlnaW5YICsgZy5ncmlkU2l6ZSArIGZyYW1lUGFkLCBhY3RpdmVSb3dZKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhhY3RpdmVDb2xYLCBnLm9yaWdpblkgLSBmcmFtZVBhZCAtIDEwKTtcbiAgICBjdHgubGluZVRvKGFjdGl2ZUNvbFgsIGcub3JpZ2luWSArIGcuZ3JpZFNpemUgKyBmcmFtZVBhZCArIDgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNi4gRHJhdyA2NCBGZWVkYmFjay1Mb29wIExhdGNoIE1lbW9yeSBDZWxsc1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgODsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDg7IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gc3RhdGUuY2VsbHNbcl1bY107XG4gICAgICAgIGNvbnN0IHggPSBnLm9yaWdpblggKyBjICogZy5zdGVwO1xuICAgICAgICBjb25zdCB5ID0gZy5vcmlnaW5ZICsgciAqIGcuc3RlcDtcbiAgICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHIgPT09IHN0YXRlLnNlbGVjdGVkUm93ICYmIGMgPT09IHN0YXRlLnNlbGVjdGVkQ29sO1xuICAgICAgICBjb25zdCBpc1RhcmdldCA9ICFzdGF0ZS5pc1RpdGxlICYmIHN0YXRlLnRhcmdldENlbGxzLnNvbWUoKHQpID0+IHQucm93ID09PSByICYmIHQuY29sID09PSBjKTtcbiAgICAgICAgdGhpcy5kcmF3TGF0Y2hDZWxsKGN0eCwgY2VsbCwgeCwgeSwgZy5jZWxsU2l6ZSwgaXNTZWxlY3RlZCwgaXNUYXJnZXQsIHN0YXRlLndyaXRlRW5hYmxlLCBzdGF0ZS50aW1lKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA3LiBCcmlnaHQgTmVvbiBDcm9zc2hhaXIgYXQgdGhlIEV4YWN0IChSb3csIENvbCkgSW50ZXJzZWN0aW9uXG4gICAgdGhpcy5kcmF3Q3Jvc3NoYWlyKFxuICAgICAgY3R4LFxuICAgICAgZy5vcmlnaW5YICsgc3RhdGUuc2VsZWN0ZWRDb2wgKiBnLnN0ZXAsXG4gICAgICBnLm9yaWdpblkgKyBzdGF0ZS5zZWxlY3RlZFJvdyAqIGcuc3RlcCxcbiAgICAgIGcuY2VsbFNpemUsXG4gICAgICBiZWFtQ29sb3IsXG4gICAgICBzdGF0ZS50aW1lXG4gICAgKTtcblxuICAgIC8vIDguIFJvdyAmIENvbHVtbiBEZWNvZGVyIExhYmVscyArIFJpZ2h0LVNpZGUgOC1CaXQgQnl0ZSBSZWFkb3V0XG4gICAgdGhpcy5kcmF3RGVjb2RlcnNBbmRCeXRlcyhjdHgsIHN0YXRlLCBnKTtcblxuICAgIC8vIDkuIEFuaW1hdGVkIEVsZWN0cmljYWwgU2lnbmFsIFBhY2tldHMgKFJvdy9Db2wgd2lyZXMgKyBEYXRhIEJ1cylcbiAgICB0aGlzLmRyYXdTaWduYWxQYWNrZXRzKGN0eCwgc3RhdGUucGFja2V0cywgZyk7XG5cbiAgICAvLyAxMC4gQm90dG9tIERhdGEgQnVzIFRyYWNlIExpbmVcbiAgICBjb25zdCBidXNZID0gZy5vcmlnaW5ZICsgZy5ncmlkU2l6ZSArIGZyYW1lUGFkICsgMTA7XG4gICAgaWYgKGJ1c1kgPCBoIC0gNikge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IHN0YXRlLmJ1c0Jhbm5lclRpbWVyID4gMCA/ICcjMjJmMmZmJyA6ICdyZ2JhKDM0LCAyNDIsIDI1NSwgMC4zNCknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHN0YXRlLmJ1c0Jhbm5lclRpbWVyID4gMCA/IDIuNCA6IDEuNTtcbiAgICAgIGlmIChzdGF0ZS5idXNCYW5uZXJUaW1lciA+IDApIHtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmYyZmYnO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDEwO1xuICAgICAgfVxuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyhnLm9yaWdpblgsIGJ1c1kpO1xuICAgICAgY3R4LmxpbmVUbyhnLm9yaWdpblggKyBnLmdyaWRTaXplLCBidXNZKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc3RhdGUuYnVzQmFubmVyVGltZXIgPiAwID8gJyMyMmYyZmYnIDogJyM3ZWEyYzknO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICd0b3AnO1xuICAgICAgY29uc3QgbGFiZWwgPVxuICAgICAgICBzdGF0ZS5idXNCYW5uZXJUaW1lciA+IDAgJiYgc3RhdGUuYnVzQmFubmVyXG4gICAgICAgICAgPyBzdGF0ZS5idXNCYW5uZXJcbiAgICAgICAgICA6ICdTSEFSRUQgREFUQSBCVVMgXHUwMEI3IDgtQklUIFBBUkFMTEVMIEhJR0hXQVknO1xuICAgICAgY3R4LmZpbGxUZXh0KGxhYmVsLCBnLm9yaWdpblggKyBnLmdyaWRTaXplICogMC41LCBidXNZICsgNCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xhdGNoQ2VsbChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBjZWxsOiBSYW1DZWxsLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgc2l6ZTogbnVtYmVyLFxuICAgIGlzU2VsZWN0ZWQ6IGJvb2xlYW4sXG4gICAgaXNUYXJnZXQ6IGJvb2xlYW4sXG4gICAgd3JpdGVFbmFibGU6IGJvb2xlYW4sXG4gICAgdGltZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN4ID0geCArIHNpemUgKiAwLjU7XG4gICAgY29uc3QgY3kgPSB5ICsgc2l6ZSAqIDAuNTtcbiAgICBjb25zdCByYWRpdXMgPSBNYXRoLm1heCg0LCBNYXRoLmZsb29yKHNpemUgKiAwLjE0KSk7XG4gICAgY29uc3QgaXNPbmUgPSBjZWxsLmJpdCA9PT0gMTtcblxuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBCYXNlIHNpbGljb24gY2VsbCBib2R5XG4gICAgaWYgKGlzT25lKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNTZWxlY3RlZCA/ICdyZ2JhKDE4LCA2NiwgMTA4LCAwLjk2KScgOiAncmdiYSgxMSwgNDIsIDc4LCAwLjkyKSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBpc1NlbGVjdGVkID8gJyM2NmY3ZmYnIDogJ3JnYmEoMzQsIDI0MiwgMjU1LCAwLjcyKSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc1NlbGVjdGVkID8gJ3JnYmEoMTgsIDMyLCA2MCwgMC45NCknIDogJ3JnYmEoOSwgMTgsIDM2LCAwLjkpJztcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlzU2VsZWN0ZWQgPyAncmdiYSgxMzAsIDIwMCwgMjU1LCAwLjgpJyA6ICdyZ2JhKDU2LCAxMTAsIDE3OCwgMC4zOCknO1xuICAgIH1cbiAgICBjdHgubGluZVdpZHRoID0gaXNTZWxlY3RlZCA/IDEuOCA6IDEuMTtcblxuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgeCwgeSwgc2l6ZSwgc2l6ZSwgcmFkaXVzKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEludGVybmFsIEZlZWRiYWNrLUxvb3AgTGF0Y2ggUmluZyAodmlzdWFsaXppbmcgZWxlY3RyaWNpdHkgbG9vcGluZyB0byByZW1lbWJlciEpXG4gICAgY29uc3QgbG9vcFIgPSBzaXplICogMC4zNjtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhjeCwgY3ksIGxvb3BSLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNPbmUgPyAncmdiYSgzNCwgMjQyLCAyNTUsIDAuNDUpJyA6ICdyZ2JhKDcyLCAxMTUsIDE3NSwgMC4yNCknO1xuICAgIGN0eC5saW5lV2lkdGggPSBpc09uZSA/IDEuOCA6IDEuMTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBPcmJpdGluZyBlbGVjdHJpY2FsIGNoYXJnZSBzcGFyayBvbiB0aGUgZmVlZGJhY2sgbG9vcFxuICAgIGNvbnN0IHNwZWVkID0gaXNPbmUgPyAyLjggOiAwLjc7XG4gICAgY29uc3QgYW5nbGUgPSB0aW1lICogc3BlZWQgKyBjZWxsLm9yYml0UGhhc2U7XG4gICAgY29uc3Qgc3BhcmtYID0gY3ggKyBNYXRoLmNvcyhhbmdsZSkgKiBsb29wUjtcbiAgICBjb25zdCBzcGFya1kgPSBjeSArIE1hdGguc2luKGFuZ2xlKSAqIGxvb3BSO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHNwYXJrWCwgc3BhcmtZLCBpc09uZSA/IE1hdGgubWF4KDEuOCwgc2l6ZSAqIDAuMDU1KSA6IE1hdGgubWF4KDEuMiwgc2l6ZSAqIDAuMDM1KSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBpc09uZSA/ICcjNWNmNmZmJyA6ICdyZ2JhKDExMCwgMTU1LCAyMTUsIDAuNDgpJztcbiAgICBpZiAoaXNPbmUpIHtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICcjMjJmMmZmJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gNjtcbiAgICB9XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG5cbiAgICAvLyBTZWNvbmQgb3Bwb3NpdGUgY2hhcmdlIHNwYXJrIGZvciBhY3RpdmUgJzEnIGxhdGNoZXNcbiAgICBpZiAoaXNPbmUpIHtcbiAgICAgIGNvbnN0IHNwYXJrWDIgPSBjeCArIE1hdGguY29zKGFuZ2xlICsgTWF0aC5QSSkgKiBsb29wUjtcbiAgICAgIGNvbnN0IHNwYXJrWTIgPSBjeSArIE1hdGguc2luKGFuZ2xlICsgTWF0aC5QSSkgKiBsb29wUjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoc3BhcmtYMiwgc3BhcmtZMiwgTWF0aC5tYXgoMS41LCBzaXplICogMC4wNDUpLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMzOGI2ZmYnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBUYXJnZXQgYmVhY29uIChhbWJlciBkYXNoZWQgcHVsc2UgZm9yIGd1aWRlZCB0dXRvcmlhbCAvIG5lZWRlZCBtaXNzaW9uIGJpdClcbiAgICBpZiAoaXNUYXJnZXQpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aW1lICogNi41KTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMTg0LCA0OCwgJHtwdWxzZS50b0ZpeGVkKDIpfSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggLSAxLjUsIHkgLSAxLjUsIHNpemUgKyAzLCBzaXplICsgMywgcmFkaXVzICsgMSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gU3RvcmVkIEJpdCBWYWx1ZSAoXCIxXCIgb3IgXCIwXCIpXG4gICAgY29uc3QgZm9udFNpemUgPSBNYXRoLm1heCgxMiwgTWF0aC5mbG9vcihzaXplICogMC40NCkpO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2ZvbnRTaXplfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgaWYgKGlzT25lKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNlOGZmZmYnO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyMyMmYyZmYnO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSA4O1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNTZWxlY3RlZCA/ICcjYjJkNGY1JyA6ICcjNTg3OGEzJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICB9XG4gICAgY3R4LmZpbGxUZXh0KFN0cmluZyhjZWxsLmJpdCksIGN4LCBjeSArIDEpO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcblxuICAgIC8vIEJyaWdodCBDeWFuIE5lb24gUHVsc2Ugb24gU3VjY2Vzc2Z1bCBSZWFkIG9yIFdyaXRlIVxuICAgIGlmIChjZWxsLmZsYXNoVGltZXIgPiAwKSB7XG4gICAgICBjb25zdCB0ID0gY2VsbC5mbGFzaFRpbWVyO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDM0LCAyNDIsIDI1NSwgJHsodCAqIDAuNjIpLnRvRml4ZWQoMyl9KWA7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHgsIHksIHNpemUsIHNpemUsIHJhZGl1cyk7XG4gICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAvLyBFeHBhbmRpbmcgYnJpZ2h0IGN5YW4gbmVvbiBzaG9ja3dhdmUgcmluZ1xuICAgICAgY29uc3QgZXhwYW5kID0gKDEgLSB0KSAqIChzaXplICogMC40Mik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgxMTAsIDI1MiwgMjU1LCAke3QudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzIyZjJmZic7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4IC0gZXhwYW5kLCB5IC0gZXhwYW5kLCBzaXplICsgZXhwYW5kICogMiwgc2l6ZSArIGV4cGFuZCAqIDIsIHJhZGl1cyArIDMpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSB3cml0ZS1tb2RlIGNvcm5lciB0aW50IHdoZW4gc2VsZWN0ZWQgJiBXcml0ZS1FbmFibGUgaXMgT05cbiAgICBpZiAoaXNTZWxlY3RlZCAmJiB3cml0ZUVuYWJsZSkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI1NSwgNTksIDE1NCwgMC4xNCknO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5LCBzaXplLCBzaXplLCByYWRpdXMpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q3Jvc3NoYWlyKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgc2l6ZTogbnVtYmVyLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgdGltZTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHBhZCA9IDQgKyBNYXRoLnNpbih0aW1lICogNykgKiAxLjU7XG4gICAgY29uc3QgYXJtID0gTWF0aC5tYXgoNywgc2l6ZSAqIDAuMjQpO1xuICAgIGNvbnN0IHgwID0geCAtIHBhZDtcbiAgICBjb25zdCB5MCA9IHkgLSBwYWQ7XG4gICAgY29uc3QgeDEgPSB4ICsgc2l6ZSArIHBhZDtcbiAgICBjb25zdCB5MSA9IHkgKyBzaXplICsgcGFkO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMi42O1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuXG4gICAgLy8gNCBnbG93aW5nIGNvcm5lciBicmFja2V0c1xuICAgIC8vIFRvcC1sZWZ0XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeDAsIHkwICsgYXJtKTtcbiAgICBjdHgubGluZVRvKHgwLCB5MCk7XG4gICAgY3R4LmxpbmVUbyh4MCArIGFybSwgeTApO1xuICAgIC8vIFRvcC1yaWdodFxuICAgIGN0eC5tb3ZlVG8oeDEgLSBhcm0sIHkwKTtcbiAgICBjdHgubGluZVRvKHgxLCB5MCk7XG4gICAgY3R4LmxpbmVUbyh4MSwgeTAgKyBhcm0pO1xuICAgIC8vIEJvdHRvbS1yaWdodFxuICAgIGN0eC5tb3ZlVG8oeDEsIHkxIC0gYXJtKTtcbiAgICBjdHgubGluZVRvKHgxLCB5MSk7XG4gICAgY3R4LmxpbmVUbyh4MSAtIGFybSwgeTEpO1xuICAgIC8vIEJvdHRvbS1sZWZ0XG4gICAgY3R4Lm1vdmVUbyh4MCArIGFybSwgeTEpO1xuICAgIGN0eC5saW5lVG8oeDAsIHkxKTtcbiAgICBjdHgubGluZVRvKHgwLCB5MSAtIGFybSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RlY29kZXJzQW5kQnl0ZXMoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHN0YXRlOiBSZW5kZXJTdGF0ZSwgZzogR3JpZEdlb21ldHJ5KTogdm9pZCB7XG4gICAgY29uc3QgY29tcGFjdCA9IGcuY2VsbFNpemUgPCAzODtcbiAgICBjb25zdCBsYWJlbEZvbnQgPSBjb21wYWN0ID8gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnIDogJzcwMCAxMnB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGNvbnN0IHN1YkZvbnQgPSAnNzAwIDlweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCBhY3RpdmVDb2xvciA9IHN0YXRlLndyaXRlRW5hYmxlID8gJyNmZjY5YjQnIDogJyMyMmYyZmYnO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG5cbiAgICAvLyBSb3cgRGVjb2RlciBMYWJlbHMgKExlZnQpXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCA4OyByKyspIHtcbiAgICAgIGNvbnN0IGN5ID0gZy5vcmlnaW5ZICsgciAqIGcuc3RlcCArIGcuY2VsbFNpemUgKiAwLjU7XG4gICAgICBjb25zdCBpc0FjdCA9IHIgPT09IHN0YXRlLnNlbGVjdGVkUm93O1xuICAgICAgY3R4LmZvbnQgPSBsYWJlbEZvbnQ7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdCA/IGFjdGl2ZUNvbG9yIDogJyM4OWE3Y2EnO1xuICAgICAgaWYgKGlzQWN0KSB7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGFjdGl2ZUNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICB9XG4gICAgICBjdHguZmlsbFRleHQoYFIke3J9YCwgZy5vcmlnaW5YIC0gKGNvbXBhY3QgPyAxMCA6IDE0KSwgY29tcGFjdCA/IGN5IDogY3kgLSA1KTtcbiAgICAgIGlmICghY29tcGFjdCkge1xuICAgICAgICBjdHguZm9udCA9IHN1YkZvbnQ7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdCA/ICcjZmZmZmZmJyA6ICcjNTM2Zjk0JztcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuICAgICAgICBjdHguZmlsbFRleHQoci50b1N0cmluZygyKS5wYWRTdGFydCgzLCAnMCcpLCBnLm9yaWdpblggLSAxNCwgY3kgKyA4KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDb2x1bW4gRGVjb2RlciBMYWJlbHMgKFRvcClcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IDg7IGMrKykge1xuICAgICAgY29uc3QgY3ggPSBnLm9yaWdpblggKyBjICogZy5zdGVwICsgZy5jZWxsU2l6ZSAqIDAuNTtcbiAgICAgIGNvbnN0IGlzQWN0ID0gYyA9PT0gc3RhdGUuc2VsZWN0ZWRDb2w7XG4gICAgICBjdHguZm9udCA9IGxhYmVsRm9udDtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc0FjdCA/IGFjdGl2ZUNvbG9yIDogJyM4OWE3Y2EnO1xuICAgICAgaWYgKGlzQWN0KSB7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9IGFjdGl2ZUNvbG9yO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICB9XG4gICAgICBjdHguZmlsbFRleHQoYEMke2N9YCwgY3gsIGcub3JpZ2luWSAtIChjb21wYWN0ID8gMTQgOiAyNCkpO1xuICAgICAgaWYgKCFjb21wYWN0KSB7XG4gICAgICAgIGN0eC5mb250ID0gc3ViRm9udDtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGlzQWN0ID8gJyNmZmZmZmYnIDogJyM1MzZmOTQnO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICAgIGN0eC5maWxsVGV4dChjLnRvU3RyaW5nKDIpLnBhZFN0YXJ0KDMsICcwJyksIGN4LCBnLm9yaWdpblkgLSAxMik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTGl2ZSA4LUJpdCBCeXRlIFJlYWRvdXRzIChSaWdodCBzaWRlIG9mIGVhY2ggcm93KVxuICAgIGlmIChnLnNob3dCeXRlQ29sKSB7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgY3R4LmZvbnQgPSAnNzAwIDEwcHggXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZic7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM2ZjhmYjYnO1xuICAgICAgY3R4LmZpbGxUZXh0KCdCWVRFJywgZy5ieXRlQ29sWCwgZy5vcmlnaW5ZIC0gKGNvbXBhY3QgPyAxNCA6IDIwKSk7XG5cbiAgICAgIGZvciAobGV0IHIgPSAwOyByIDwgODsgcisrKSB7XG4gICAgICAgIGxldCB2YWwgPSAwO1xuICAgICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDg7IGMrKykge1xuICAgICAgICAgIHZhbCA9ICh2YWwgPDwgMSkgfCBzdGF0ZS5jZWxsc1tyXVtjXS5iaXQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgY3kgPSBnLm9yaWdpblkgKyByICogZy5zdGVwICsgZy5jZWxsU2l6ZSAqIDAuNTtcbiAgICAgICAgY29uc3QgaXNBY3QgPSByID09PSBzdGF0ZS5zZWxlY3RlZFJvdyB8fCByID09PSBzdGF0ZS50YXJnZXRSb3c7XG4gICAgICAgIGNvbnN0IHByaW50YWJsZSA9IHZhbCA+PSAzMiAmJiB2YWwgPD0gMTI2ID8gYCAnJHtTdHJpbmcuZnJvbUNoYXJDb2RlKHZhbCl9J2AgOiAnJztcbiAgICAgICAgY3R4LmZvbnQgPSBjb21wYWN0ID8gJzcwMCAxMHB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnIDogJzcwMCAxMS41cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSB2YWwgPiAwID8gKGlzQWN0ID8gJyMzNGY1YTMnIDogJyM3YWU3ZmYnKSA6ICcjNGE2NDg2JztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGAke3ZhbC50b1N0cmluZygpLnBhZFN0YXJ0KDMsICcgJyl9JHtwcmludGFibGV9YCwgZy5ieXRlQ29sWCwgY3kpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTaWduYWxQYWNrZXRzKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBwYWNrZXRzOiBTaWduYWxQYWNrZXRbXSwgZzogR3JpZEdlb21ldHJ5KTogdm9pZCB7XG4gICAgaWYgKHBhY2tldHMubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgcGFja2V0cykge1xuICAgICAgY29uc3QgdGFyZ2V0WCA9IGcub3JpZ2luWCArIHAuY29sICogZy5zdGVwICsgZy5jZWxsU2l6ZSAqIDAuNTtcbiAgICAgIGNvbnN0IHRhcmdldFkgPSBnLm9yaWdpblkgKyBwLnJvdyAqIGcuc3RlcCArIGcuY2VsbFNpemUgKiAwLjU7XG4gICAgICBsZXQgcHggPSB0YXJnZXRYO1xuICAgICAgbGV0IHB5ID0gdGFyZ2V0WTtcblxuICAgICAgaWYgKHAua2luZCA9PT0gJ3JvdycpIHtcbiAgICAgICAgY29uc3Qgc3RhcnRYID0gZy5vcmlnaW5YIC0gMTg7XG4gICAgICAgIHB4ID0gc3RhcnRYICsgKHRhcmdldFggLSBzdGFydFgpICogcC5wcm9ncmVzcztcbiAgICAgICAgcHkgPSB0YXJnZXRZO1xuICAgICAgfSBlbHNlIGlmIChwLmtpbmQgPT09ICdjb2wnKSB7XG4gICAgICAgIGNvbnN0IHN0YXJ0WSA9IGcub3JpZ2luWSAtIDE4O1xuICAgICAgICBweCA9IHRhcmdldFg7XG4gICAgICAgIHB5ID0gc3RhcnRZICsgKHRhcmdldFkgLSBzdGFydFkpICogcC5wcm9ncmVzcztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIERhdGEgYnVzIG91dHB1dCBwYWNrZXQgdHJhdmVscyBkb3duIGZyb20gdGFyZ2V0IGNlbGwgdG8gYm90dG9tIERhdGEgQnVzIHRyYWNlXG4gICAgICAgIGNvbnN0IGVuZFkgPSBnLm9yaWdpblkgKyBnLmdyaWRTaXplICsgMTg7XG4gICAgICAgIHB4ID0gdGFyZ2V0WDtcbiAgICAgICAgcHkgPSB0YXJnZXRZICsgKGVuZFkgLSB0YXJnZXRZKSAqIHAucHJvZ3Jlc3M7XG4gICAgICB9XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZmZmZic7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBwLmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxNjtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocHgsIHB5LCA5LCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJvdW5kUmVjdChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgcjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHJyID0gTWF0aC5taW4ociwgdyAqIDAuNSwgaCAqIDAuNSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeCArIHJyLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcnIpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCBycik7XG4gICAgY3R4LmFyY1RvKHgsIHkgKyBoLCB4LCB5LCBycik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCBycik7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ09OQ0VQVFMsIFRVVE9SSUFMX1NURVBTIH0gZnJvbSAnLi9kYXRhL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHR5cGUgeyBCaXQsIENvbmNlcHREZWYsIE1pc3Npb25EZWYsIFBsYXlQaGFzZSwgUmFtQ2VsbCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQ2FsbGJhY2tzIHtcbiAgb25TdGFydFZhdWx0OiAoKSA9PiB2b2lkO1xuICBvblN0YXJ0RnJlZUxhYjogKCkgPT4gdm9pZDtcbiAgb25TdGVwUm93OiAoZGVsdGE6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TdGVwQ29sOiAoZGVsdGE6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZXREYXRhSW46IChiaXQ6IEJpdCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVXcml0ZUVuYWJsZTogKCkgPT4gdm9pZDtcbiAgb25QdWxzZTogKCkgPT4gdm9pZDtcbiAgb25Ta2lwVHV0b3JpYWw6ICgpID0+IHZvaWQ7XG4gIG9uRGlzbWlzc01vZGFsOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBWYXVsdFVJIHtcbiAgcHJpdmF0ZSBzaGVsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAnKSE7XG4gIHByaXZhdGUgdG9wSHVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1odWQnKSE7XG4gIHByaXZhdGUgY29uc29sZVBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnNvbGUtcGFuZWwnKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdGl0bGVIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWhpbnQnKSE7XG4gIHByaXZhdGUgaHVkTW9kZUJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1tb2RlLWJhZGdlJykhO1xuICBwcml2YXRlIHN0YXROcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LW5zJykhO1xuICBwcml2YXRlIHN0YXRPcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1vcHMnKSE7XG4gIHByaXZhdGUgc3RhdFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc2NvcmUnKSE7XG5cbiAgcHJpdmF0ZSBtaXNzaW9uQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLWNhcmQnKSE7XG4gIHByaXZhdGUgbWlzc2lvblRhZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLXRhZycpITtcbiAgcHJpdmF0ZSBtaXNzaW9uUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1wcm9ncmVzcycpITtcbiAgcHJpdmF0ZSBtaXNzaW9uVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi10aXRsZScpITtcbiAgcHJpdmF0ZSBtaXNzaW9uRGVzYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXNzaW9uLWRlc2MnKSE7XG4gIHByaXZhdGUgbWlzc2lvbkJ5dGVQcmV2aWV3ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21pc3Npb24tYnl0ZS1wcmV2aWV3JykhO1xuXG4gIHByaXZhdGUgcmVhZG91dFJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWFkb3V0LXJvdycpITtcbiAgcHJpdmF0ZSByZWFkb3V0Q29sID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYWRvdXQtY29sJykhO1xuICBwcml2YXRlIGJ0bkJpdDAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJpdC0wJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQml0MSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYml0LTEnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5XZVRvZ2dsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4td2UtdG9nZ2xlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgd2VMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3ZS1sYWJlbCcpITtcbiAgcHJpdmF0ZSBidG5QdWxzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcHVsc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBwdWxzZVN1YiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwdWxzZS1zdWInKSE7XG4gIHByaXZhdGUgYnVzQml0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J1cy1iaXQnKSE7XG4gIHByaXZhdGUgYnVzU3RhdHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J1cy1zdGF0dXMnKSE7XG5cbiAgcHJpdmF0ZSBjdHJsRGF0YUluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N0cmwtZGF0YS1pbicpITtcbiAgcHJpdmF0ZSBjdHJsV3JpdGVFbmFibGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3RybC13cml0ZS1lbmFibGUnKSE7XG4gIHByaXZhdGUgY3RybERhdGFCdXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3RybC1kYXRhLWJ1cycpITtcblxuICBwcml2YXRlIHdpemFyZENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2l6YXJkLWNhcmQnKSE7XG4gIHByaXZhdGUgd2l6YXJkU3RlcEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC1zdGVwLWJhZGdlJykhO1xuICBwcml2YXRlIHdpemFyZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC10aXRsZScpITtcbiAgcHJpdmF0ZSB3aXphcmRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpemFyZC1ib2R5JykhO1xuICBwcml2YXRlIHdpemFyZFRpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXphcmQtdGlwJykhO1xuXG4gIHByaXZhdGUgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKSE7XG4gIHByaXZhdGUgbW9kYWxLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwta2lja2VyJykhO1xuICBwcml2YXRlIG1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgbW9kYWxCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJvZHknKSE7XG4gIHByaXZhdGUgbW9kYWxSZWFsV29ybGQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtcmVhbHdvcmxkJykhO1xuXG4gIHByaXZhdGUgZ2xvc3NhcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnbG9zc2FyeS1tb2RhbCcpITtcbiAgcHJpdmF0ZSBnbG9zc2FyeUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbGlzdCcpITtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUljb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1pY29uJykhO1xuXG4gIHByaXZhdGUgYnVzRmxhc2hUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IFVJQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5zaGVsbC5jbGFzc0xpc3QuYWRkKCd0aXRsZS1tb2RlJyk7XG5cbiAgICAvLyBEZXZpY2UtYXdhcmUgaGludCBjb3B5XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy50aXRsZUhpbnQudGV4dENvbnRlbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnVGFwIGFueSBtZW1vcnkgY2VsbCB0byBhaW0gZGVjb2RlcnMgXHUwMEI3IFRhcCBQVUxTRSBXSVJFIHRvIHJlYWQgb3Igd3JpdGUnXG4gICAgICA6ICdDbGljayBjZWxscyBvciB1c2UgQXJyb3cgS2V5cyArIFNwYWNlIHRvIHB1bHNlIG1lbW9yeSB3aXJlcyc7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2FsbGJhY2tzLm9uU3RhcnRWYXVsdCk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1sYWInKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjYWxsYmFja3Mub25TdGFydEZyZWVMYWIpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcm93LWRlYycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGNhbGxiYWNrcy5vblN0ZXBSb3coLTEpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJvdy1pbmMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25TdGVwUm93KDEpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbC1kZWMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25TdGVwQ29sKC0xKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb2wtaW5jJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uU3RlcENvbCgxKSk7XG4gICAgdGhpcy5idG5CaXQwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gY2FsbGJhY2tzLm9uU2V0RGF0YUluKDApKTtcbiAgICB0aGlzLmJ0bkJpdDEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBjYWxsYmFja3Mub25TZXREYXRhSW4oMSkpO1xuICAgIHRoaXMuYnRuV2VUb2dnbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjYWxsYmFja3Mub25Ub2dnbGVXcml0ZUVuYWJsZSk7XG4gICAgdGhpcy5idG5QdWxzZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNhbGxiYWNrcy5vblB1bHNlKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNraXAtdHV0b3JpYWwnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjYWxsYmFja3Mub25Ta2lwVHV0b3JpYWwpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbW9kYWwtb2snKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjYWxsYmFja3Mub25EaXNtaXNzTW9kYWwpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNhbGxiYWNrcy5vblRvZ2dsZU11dGUpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nbG9zc2FyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMub3Blbkdsb3NzYXJ5KCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlR2xvc3NhcnkoKSk7XG4gICAgdGhpcy5nbG9zc2FyeU1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5nbG9zc2FyeU1vZGFsKSB0aGlzLmNsb3NlR2xvc3NhcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucG9wdWxhdGVHbG9zc2FyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3B1bGF0ZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qga2V5IG9mIE9iamVjdC5rZXlzKENPTkNFUFRTKSkge1xuICAgICAgY29uc3QgYyA9IENPTkNFUFRTW2tleV07XG4gICAgICBjb25zdCBpdGVtID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9ICdnbG9zc2FyeS1pdGVtJztcbiAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYDxoMz4ke2MudGl0bGV9PC9oMz48cD4ke2MuYm9keX08L3A+YDtcbiAgICAgIHRoaXMuZ2xvc3NhcnlMaXN0LmFwcGVuZENoaWxkKGl0ZW0pO1xuICAgIH1cbiAgfVxuXG4gIHNldFNjcmVlbihpc1RpdGxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKGlzVGl0bGUpIHtcbiAgICAgIHRoaXMuc2hlbGwuY2xhc3NMaXN0LmFkZCgndGl0bGUtbW9kZScpO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnRvcEh1ZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29uc29sZVBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy53aXphcmRDYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNoZWxsLmNsYXNzTGlzdC5yZW1vdmUoJ3RpdGxlLW1vZGUnKTtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNvbnNvbGVQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGVUZWxlbWV0cnkobnM6IG51bWJlciwgb3BzOiBudW1iZXIsIHNjb3JlOiBudW1iZXIsIHBoYXNlOiBQbGF5UGhhc2UsIG1pc3Npb25JbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0TnMudGV4dENvbnRlbnQgPSBgJHtuc30gbnNgO1xuICAgIHRoaXMuc3RhdE9wcy50ZXh0Q29udGVudCA9IFN0cmluZyhvcHMpO1xuICAgIHRoaXMuc3RhdFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNjb3JlKTtcbiAgICBpZiAocGhhc2UgPT09ICd0dXRvcmlhbCcpIHtcbiAgICAgIHRoaXMuaHVkTW9kZUJhZGdlLnRleHRDb250ZW50ID0gJ1RVVE9SSUFMJztcbiAgICB9IGVsc2UgaWYgKHBoYXNlID09PSAnbWlzc2lvbicpIHtcbiAgICAgIHRoaXMuaHVkTW9kZUJhZGdlLnRleHRDb250ZW50ID0gYE1JU1NJT04gJHttaXNzaW9uSW5kZXggKyAxfS81YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRNb2RlQmFkZ2UudGV4dENvbnRlbnQgPSAnRlJFRSBMQUInO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZUNvbnRyb2xzKHJvdzogbnVtYmVyLCBjb2w6IG51bWJlciwgZGF0YUluOiBCaXQsIHdyaXRlRW5hYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5yZWFkb3V0Um93LmlubmVySFRNTCA9IGBSJHtyb3d9IDxzbWFsbD4ke3Jvdy50b1N0cmluZygyKS5wYWRTdGFydCgzLCAnMCcpfTwvc21hbGw+YDtcbiAgICB0aGlzLnJlYWRvdXRDb2wuaW5uZXJIVE1MID0gYEMke2NvbH0gPHNtYWxsPiR7Y29sLnRvU3RyaW5nKDIpLnBhZFN0YXJ0KDMsICcwJyl9PC9zbWFsbD5gO1xuXG4gICAgdGhpcy5idG5CaXQwLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGRhdGFJbiA9PT0gMCk7XG4gICAgdGhpcy5idG5CaXQxLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGRhdGFJbiA9PT0gMSk7XG5cbiAgICB0aGlzLmJ0bldlVG9nZ2xlLmNsYXNzTGlzdC50b2dnbGUoJ29uJywgd3JpdGVFbmFibGUpO1xuICAgIHRoaXMuYnRuV2VUb2dnbGUuY2xhc3NMaXN0LnRvZ2dsZSgnb2ZmJywgIXdyaXRlRW5hYmxlKTtcbiAgICB0aGlzLmJ0bldlVG9nZ2xlLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKHdyaXRlRW5hYmxlKSk7XG4gICAgdGhpcy53ZUxhYmVsLnRleHRDb250ZW50ID0gd3JpdGVFbmFibGUgPyAnT04gXHUwMEI3IFdSSVRFJyA6ICdPRkYgXHUwMEI3IFJFQUQnO1xuXG4gICAgdGhpcy5idG5QdWxzZS5jbGFzc0xpc3QudG9nZ2xlKCd3cml0ZS1tb2RlJywgd3JpdGVFbmFibGUpO1xuICAgIHRoaXMuYnRuUHVsc2UuY2xhc3NMaXN0LnRvZ2dsZSgncmVhZC1tb2RlJywgIXdyaXRlRW5hYmxlKTtcbiAgICB0aGlzLnB1bHNlU3ViLnRleHRDb250ZW50ID0gd3JpdGVFbmFibGVcbiAgICAgID8gYFdSSVRFICR7ZGF0YUlufSBUTyBSJHtyb3d9LCBDJHtjb2x9YFxuICAgICAgOiBgU0FGRSBSRUFEIEZST00gUiR7cm93fSwgQyR7Y29sfWA7XG4gIH1cblxuICB1cGRhdGVEYXRhQnVzKGJpdDogQml0IHwgbnVsbCwgc3RhdHVzVGV4dDogc3RyaW5nLCBmbGFzaCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5idXNCaXQudGV4dENvbnRlbnQgPSBiaXQgPT09IG51bGwgPyAnXHUyMDE0JyA6IFN0cmluZyhiaXQpO1xuICAgIHRoaXMuYnVzU3RhdHVzLnRleHRDb250ZW50ID0gc3RhdHVzVGV4dDtcbiAgICBpZiAoZmxhc2gpIHtcbiAgICAgIHRoaXMuYnVzQml0LmNsYXNzTGlzdC5hZGQoJ2ZsYXNoJyk7XG4gICAgICBpZiAodGhpcy5idXNGbGFzaFRpbWVvdXQgIT09IG51bGwpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5idXNGbGFzaFRpbWVvdXQpO1xuICAgICAgdGhpcy5idXNGbGFzaFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRoaXMuYnVzQml0LmNsYXNzTGlzdC5yZW1vdmUoJ2ZsYXNoJyk7XG4gICAgICB9LCAzNjApO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZVR1dG9yaWFsKGFjdGl2ZTogYm9vbGVhbiwgc3RlcEluZGV4OiBudW1iZXIsIHdyaXRlRW5hYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckhpZ2hsaWdodHMoKTtcbiAgICBpZiAoIWFjdGl2ZSB8fCBzdGVwSW5kZXggPj0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLndpemFyZENhcmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3N0ZXBJbmRleF07XG4gICAgdGhpcy53aXphcmRDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMud2l6YXJkU3RlcEJhZGdlLnRleHRDb250ZW50ID0gYFNURVAgJHtzdGVwSW5kZXggKyAxfSBPRiAke1RVVE9SSUFMX1NURVBTLmxlbmd0aH1gO1xuICAgIHRoaXMud2l6YXJkVGl0bGUudGV4dENvbnRlbnQgPSBzdGVwLnRpdGxlO1xuICAgIHRoaXMud2l6YXJkQm9keS50ZXh0Q29udGVudCA9IHN0ZXAuYm9keTtcbiAgICB0aGlzLndpemFyZFRpcC50ZXh0Q29udGVudCA9IHN0ZXAudGlwO1xuXG4gICAgaWYgKHN0ZXAuaGlnaGxpZ2h0VGFyZ2V0ID09PSAnZGF0YUluJykge1xuICAgICAgdGhpcy5jdHJsRGF0YUluLmNsYXNzTGlzdC5hZGQoJ3dpemFyZC1oaWdobGlnaHQnKTtcbiAgICB9IGVsc2UgaWYgKHN0ZXAuaGlnaGxpZ2h0VGFyZ2V0ID09PSAnd3JpdGVFbmFibGUnKSB7XG4gICAgICBpZiAoc3RlcC5pZCA9PT0gJ3NhZmVfcmVhZCcgJiYgIXdyaXRlRW5hYmxlKSB7XG4gICAgICAgIHRoaXMuYnRuUHVsc2UuY2xhc3NMaXN0LmFkZCgnd2l6YXJkLWhpZ2hsaWdodCcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jdHJsV3JpdGVFbmFibGUuY2xhc3NMaXN0LmFkZCgnd2l6YXJkLWhpZ2hsaWdodCcpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoc3RlcC5oaWdobGlnaHRUYXJnZXQgPT09ICdwdWxzZScpIHtcbiAgICAgIHRoaXMuYnRuUHVsc2UuY2xhc3NMaXN0LmFkZCgnd2l6YXJkLWhpZ2hsaWdodCcpO1xuICAgIH0gZWxzZSBpZiAoc3RlcC5oaWdobGlnaHRUYXJnZXQgPT09ICdkYXRhQnVzJykge1xuICAgICAgdGhpcy5jdHJsRGF0YUJ1cy5jbGFzc0xpc3QuYWRkKCd3aXphcmQtaGlnaGxpZ2h0Jyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckhpZ2hsaWdodHMoKTogdm9pZCB7XG4gICAgdGhpcy5jdHJsRGF0YUluLmNsYXNzTGlzdC5yZW1vdmUoJ3dpemFyZC1oaWdobGlnaHQnKTtcbiAgICB0aGlzLmN0cmxXcml0ZUVuYWJsZS5jbGFzc0xpc3QucmVtb3ZlKCd3aXphcmQtaGlnaGxpZ2h0Jyk7XG4gICAgdGhpcy5idG5QdWxzZS5jbGFzc0xpc3QucmVtb3ZlKCd3aXphcmQtaGlnaGxpZ2h0Jyk7XG4gICAgdGhpcy5jdHJsRGF0YUJ1cy5jbGFzc0xpc3QucmVtb3ZlKCd3aXphcmQtaGlnaGxpZ2h0Jyk7XG4gIH1cblxuICB1cGRhdGVNaXNzaW9uUGFuZWwoXG4gICAgcGhhc2U6IFBsYXlQaGFzZSxcbiAgICBtaXNzaW9uOiBNaXNzaW9uRGVmIHwgbnVsbCxcbiAgICBzZXFJbmRleDogbnVtYmVyLFxuICAgIGNlbGxzOiBSYW1DZWxsW11bXSxcbiAgICByZWFkVmVyaWZpZWQ6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgaWYgKHBoYXNlID09PSAndHV0b3JpYWwnKSB7XG4gICAgICB0aGlzLm1pc3Npb25DYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLm1pc3Npb25DYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgaWYgKHBoYXNlID09PSAnZnJlZWxhYicgfHwgIW1pc3Npb24pIHtcbiAgICAgIHRoaXMubWlzc2lvblRhZy50ZXh0Q29udGVudCA9ICdGUkVFIExBQiBcdTAwQjcgNjQtQklUIFJBTSc7XG4gICAgICB0aGlzLm1pc3Npb25Qcm9ncmVzcy50ZXh0Q29udGVudCA9ICdPUEVOJztcbiAgICAgIHRoaXMubWlzc2lvblRpdGxlLnRleHRDb250ZW50ID0gJ01lbW9yeSBWYXVsdCBTYW5kYm94JztcbiAgICAgIHRoaXMubWlzc2lvbkRlc2MudGV4dENvbnRlbnQgPVxuICAgICAgICAnV3JpdGUgYW55IDgtYml0IEFTQ0lJIGxldHRlcnMgb3IgYmluYXJ5IG51bWJlcnMgaW50byBSb3dzIFIwXHUyMDEzUjcgYW5kIHJlYWQgdGhlbSBiYWNrIGFjcm9zcyB0aGUgRGF0YSBCdXMhJztcbiAgICAgIHRoaXMubWlzc2lvbkJ5dGVQcmV2aWV3LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMubWlzc2lvblRhZy50ZXh0Q29udGVudCA9IGBNSVNTSU9OICR7bWlzc2lvbi5pbmRleCArIDF9IC8gNWA7XG4gICAgdGhpcy5taXNzaW9uVGl0bGUudGV4dENvbnRlbnQgPSBtaXNzaW9uLnRpdGxlO1xuXG4gICAgaWYgKG1pc3Npb24uc2VxdWVuY2UpIHtcbiAgICAgIGNvbnN0IHRvdGFsID0gbWlzc2lvbi5zZXF1ZW5jZS5sZW5ndGg7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKChzZXFJbmRleCAvIHRvdGFsKSAqIDEwMCk7XG4gICAgICB0aGlzLm1pc3Npb25Qcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke3NlcUluZGV4fS8ke3RvdGFsfWA7XG4gICAgICBjb25zdCBjdXIgPSBtaXNzaW9uLnNlcXVlbmNlW01hdGgubWluKHNlcUluZGV4LCB0b3RhbCAtIDEpXTtcbiAgICAgIHRoaXMubWlzc2lvbkRlc2MudGV4dENvbnRlbnQgPSBjdXIgPyBjdXIuaGludCA6IG1pc3Npb24uc2hvcnREZXNjO1xuICAgICAgdGhpcy5taXNzaW9uQnl0ZVByZXZpZXcuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB2b2lkIHBjdDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAobWlzc2lvbi50YXJnZXRSb3cgIT09IHVuZGVmaW5lZCAmJiBtaXNzaW9uLnRhcmdldEJpdHMpIHtcbiAgICAgIGNvbnN0IHJvdyA9IG1pc3Npb24udGFyZ2V0Um93O1xuICAgICAgbGV0IG1hdGNoZWQgPSAwO1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCA4OyBjKyspIHtcbiAgICAgICAgaWYgKGNlbGxzW3Jvd11bY10uYml0ID09PSBtaXNzaW9uLnRhcmdldEJpdHNbY10pIG1hdGNoZWQrKztcbiAgICAgIH1cbiAgICAgIGNvbnN0IGFsbFdyaXR0ZW4gPSBtYXRjaGVkID09PSA4O1xuICAgICAgY29uc3QgZG9uZUNvdW50ID0gbWF0Y2hlZCArIChyZWFkVmVyaWZpZWQgPyAxIDogMCk7XG4gICAgICB0aGlzLm1pc3Npb25Qcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQoKGRvbmVDb3VudCAvIDkpICogMTAwKX0lYDtcblxuICAgICAgaWYgKCFhbGxXcml0dGVuKSB7XG4gICAgICAgIHRoaXMubWlzc2lvbkRlc2MudGV4dENvbnRlbnQgPSBtaXNzaW9uLnNob3J0RGVzYztcbiAgICAgIH0gZWxzZSBpZiAobWlzc2lvbi52ZXJpZnlSZWFkICYmICFyZWFkVmVyaWZpZWQpIHtcbiAgICAgICAgdGhpcy5taXNzaW9uRGVzYy5pbm5lckhUTUwgPSBgQnl0ZSBjb21wbGV0ZSEgTm93IHR1cm4gPHN0cm9uZz5XUklURS1FTkFCTEUgT0ZGPC9zdHJvbmc+IGFuZCBzYWZlbHkgcmVhZCA8c3Ryb25nPlIke21pc3Npb24udmVyaWZ5UmVhZC5yb3d9LCBDJHttaXNzaW9uLnZlcmlmeVJlYWQuY29sfTwvc3Ryb25nPi5gO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5taXNzaW9uRGVzYy50ZXh0Q29udGVudCA9ICdWZXJpZmljYXRpb24gY29tcGxldGUhJztcbiAgICAgIH1cblxuICAgICAgdGhpcy5taXNzaW9uQnl0ZVByZXZpZXcuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICBjb25zdCBjaGlwcyA9IG1pc3Npb24udGFyZ2V0Qml0c1xuICAgICAgICAubWFwKCh0YXJnZXRCaXQsIGNvbCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGlzTWF0Y2ggPSBjZWxsc1tyb3ddW2NvbF0uYml0ID09PSB0YXJnZXRCaXQ7XG4gICAgICAgICAgcmV0dXJuIGA8ZGl2IGNsYXNzPVwiYnl0ZS1iaXQtY2hpcCAke2lzTWF0Y2ggPyAnbWF0Y2hlZCcgOiAnbmVlZGVkJ31cIj48c3Bhbj4ke3RhcmdldEJpdH08L3NwYW4+PHNtYWxsPkMke2NvbH08L3NtYWxsPjwvZGl2PmA7XG4gICAgICAgIH0pXG4gICAgICAgIC5qb2luKCcnKTtcblxuICAgICAgY29uc3Qgc3dhdGNoSHRtbCA9IG1pc3Npb24uc3dhdGNoQ29sb3JcbiAgICAgICAgPyBgPGRpdiBjbGFzcz1cInBpeGVsLXN3YXRjaC1yb3dcIj48c3BhbiBjbGFzcz1cInBpeGVsLXN3YXRjaFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke1xuICAgICAgICAgICAgYWxsV3JpdHRlbiA/IG1pc3Npb24uc3dhdGNoQ29sb3IgOiAnIzEwMjQzOCdcbiAgICAgICAgICB9XCI+PC9zcGFuPjxzcGFuPiR7YWxsV3JpdHRlbiA/ICdQaXhlbCBPdXRwdXQ6IEFDVElWRSBDWUFOICgyMTQpJyA6ICdQaXhlbCBPdXRwdXQ6IFdhaXRpbmcgZm9yIGJ5dGUuLi4nfTwvc3Bhbj48L2Rpdj5gXG4gICAgICAgIDogJyc7XG5cbiAgICAgIHRoaXMubWlzc2lvbkJ5dGVQcmV2aWV3LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImJ5dGUtcHJldmlldy1oZWFkZXJcIj5cbiAgICAgICAgICA8c3Bhbj5ST1cgUiR7cm93fSBUQVJHRVQ8L3NwYW4+XG4gICAgICAgICAgPHNwYW4+JHttaXNzaW9uLnRhcmdldExhYmVsID8/ICcnfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJieXRlLWJpdHMtcm93XCI+JHtjaGlwc308L2Rpdj5cbiAgICAgICAgJHtzd2F0Y2hIdG1sfVxuICAgICAgYDtcbiAgICB9XG4gIH1cblxuICBzaG93Q29uY2VwdE1vZGFsKGNvbmNlcHQ6IENvbmNlcHREZWYpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsS2lja2VyLnRleHRDb250ZW50ID0gY29uY2VwdC5raWNrZXI7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gY29uY2VwdC50aXRsZTtcbiAgICB0aGlzLm1vZGFsQm9keS50ZXh0Q29udGVudCA9IGNvbmNlcHQuYm9keTtcbiAgICB0aGlzLm1vZGFsUmVhbFdvcmxkLnRleHRDb250ZW50ID0gY29uY2VwdC5yZWFsV29ybGQ7XG4gICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBoaWRlQ29uY2VwdE1vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgaXNDb25jZXB0TW9kYWxPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAhdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKTtcbiAgfVxuXG4gIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBjbG9zZUdsb3NzYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGlzR2xvc3NhcnlPcGVuKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiAhdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gIH1cblxuICB1cGRhdGVNdXRlQnV0dG9uKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICAgIHRoaXMubXV0ZUljb24udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFJyA6ICdTRlgnO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFZhdWx0QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENPTkNFUFRTLCBNSVNTSU9OUywgVFVUT1JJQUxfU1RFUFMgfSBmcm9tICcuL2RhdGEvY3VycmljdWx1bSc7XG5pbXBvcnQgeyBSYW1NYXRyaXhSZW5kZXJlciB9IGZyb20gJy4vcmVuZGVyZXInO1xuaW1wb3J0IHR5cGUge1xuICBCaXQsXG4gIENvbmNlcHREZWYsXG4gIEdhbWVIYW5kbGUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBNaXNzaW9uRGVmLFxuICBQbGF5UGhhc2UsXG4gIFJhbUNlbGwsXG4gIFNjcmVlbk1vZGUsXG4gIFNpZ25hbFBhY2tldFxufSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFZhdWx0VUkgfSBmcm9tICcuL3VpJztcblxuaW50ZXJmYWNlIFNhdmVkUHJvZ3Jlc3Mge1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbiAgbWlzc2lvbnNDb21wbGV0ZWQ6IG51bWJlcjtcbn1cblxuY2xhc3MgTWF0cml4TWVtb3J5VmF1bHRHYW1lIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlbmRlcmVyOiBSYW1NYXRyaXhSZW5kZXJlcjtcbiAgcHJpdmF0ZSB1aTogVmF1bHRVSTtcbiAgcHJpdmF0ZSBhdWRpbzogVmF1bHRBdWRpbztcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IFBsYXlQaGFzZSA9ICd0dXRvcmlhbCc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjZWxsczogUmFtQ2VsbFtdW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFJvdyA9IDA7XG4gIHByaXZhdGUgc2VsZWN0ZWRDb2wgPSAwO1xuICBwcml2YXRlIGRhdGFJbjogQml0ID0gMDtcbiAgcHJpdmF0ZSB3cml0ZUVuYWJsZSA9IGZhbHNlO1xuICBwcml2YXRlIGRhdGFCdXNPdXQ6IEJpdCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgbmFub3NlY29uZHMgPSAwO1xuICBwcml2YXRlIG9wZXJhdGlvbnMgPSAwO1xuICBwcml2YXRlIGNsZWFuT3BlcmF0aW9ucyA9IDA7XG5cbiAgcHJpdmF0ZSB0dXRvcmlhbFN0ZXAgPSAwO1xuICBwcml2YXRlIG1pc3Npb25JbmRleCA9IDA7XG4gIHByaXZhdGUgbWlzc2lvblNlcUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBtaXNzaW9uUmVhZFZlcmlmaWVkID0gZmFsc2U7XG4gIHByaXZhdGUgbWlzc2lvbnNDb21wbGV0ZWQgPSAwO1xuICBwcml2YXRlIHNlZW5Db25jZXB0cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIG1vZGFsUXVldWU6IENvbmNlcHREZWZbXSA9IFtdO1xuICBwcml2YXRlIG1vZGFsT3BlbiA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcGFja2V0czogU2lnbmFsUGFja2V0W10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0UGFja2V0SWQgPSAxO1xuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIHRpdGxlRGVtb1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBidXNCYW5uZXIgPSAnJztcbiAgcHJpdmF0ZSBidXNCYW5uZXJUaW1lciA9IDA7XG5cbiAgcHJpdmF0ZSBsYXN0VGltZXN0YW1wID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgZ2FtZXBhZENvb2xkb3duID0gMDtcblxuICBwdWJsaWMgc3RhdGVTbmFwc2hvdDogR2FtZVN0YXRlU25hcHNob3Q7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5jYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmFtLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgUmFtTWF0cml4UmVuZGVyZXIodGhpcy5jYW52YXMpO1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgVmF1bHRBdWRpbygpO1xuXG4gICAgdGhpcy5pbml0Q2VsbHMoKTtcbiAgICB0aGlzLnNlZWRUaXRsZURlbW9QYXR0ZXJuKCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IFZhdWx0VUkoe1xuICAgICAgb25TdGFydFZhdWx0OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZShmYWxzZSksXG4gICAgICBvblN0YXJ0RnJlZUxhYjogKCkgPT4gdGhpcy5zdGFydEdhbWUodHJ1ZSksXG4gICAgICBvblN0ZXBSb3c6IChkKSA9PiB0aGlzLnN0ZXBBZGRyZXNzKGQsIDApLFxuICAgICAgb25TdGVwQ29sOiAoZCkgPT4gdGhpcy5zdGVwQWRkcmVzcygwLCBkKSxcbiAgICAgIG9uU2V0RGF0YUluOiAoYikgPT4gdGhpcy5zZXREYXRhSW4oYiksXG4gICAgICBvblRvZ2dsZVdyaXRlRW5hYmxlOiAoKSA9PiB0aGlzLnNldFdyaXRlRW5hYmxlKCF0aGlzLndyaXRlRW5hYmxlKSxcbiAgICAgIG9uUHVsc2U6ICgpID0+IHRoaXMucHVsc2UoKSxcbiAgICAgIG9uU2tpcFR1dG9yaWFsOiAoKSA9PiB0aGlzLnNraXBUdXRvcmlhbCgpLFxuICAgICAgb25EaXNtaXNzTW9kYWw6ICgpID0+IHRoaXMuZGlzbWlzc01vZGFsKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHRoaXMudG9nZ2xlTXV0ZSgpXG4gICAgfSk7XG5cbiAgICB0aGlzLnN0YXRlU25hcHNob3QgPSB0aGlzLmJ1aWxkU25hcHNob3QoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuXG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZU11dGVCdXR0b24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgLy8gV2FpdCBmb3IgT0ZMIGZvbnRzIHRvIGJlIHJlYWR5IGJlZm9yZSBmaXJzdCBjcmlzcCBjYW52YXMgdGV4dCBwYXNzXG4gICAgZG9jdW1lbnQuZm9udHM/LnJlYWR5LnRoZW4oKCkgPT4ge1xuICAgICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubGFzdFRpbWVzdGFtcCA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHRzKSA9PiB0aGlzLmxvb3AodHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdENlbGxzKCk6IHZvaWQge1xuICAgIHRoaXMuY2VsbHMgPSBbXTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IDg7IHIrKykge1xuICAgICAgY29uc3Qgcm93OiBSYW1DZWxsW10gPSBbXTtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgODsgYysrKSB7XG4gICAgICAgIHJvdy5wdXNoKHtcbiAgICAgICAgICByb3c6IHIsXG4gICAgICAgICAgY29sOiBjLFxuICAgICAgICAgIGJpdDogMCxcbiAgICAgICAgICBmbGFzaFRpbWVyOiAwLFxuICAgICAgICAgIGxhc3RPcDogJ25vbmUnLFxuICAgICAgICAgIG9yYml0UGhhc2U6IChyICogMC43ICsgYyAqIDEuMSkgJSAoTWF0aC5QSSAqIDIpXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5jZWxscy5wdXNoKHJvdyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZWVkVGl0bGVEZW1vUGF0dGVybigpOiB2b2lkIHtcbiAgICAvLyBBdHRyYWN0aXZlIGdsb3dpbmcgYmluYXJ5IHBhdHRlcm4gKFwiUkFNIVwiIGluIEFTQ0lJKSB2aXNpYmxlIGJlaGluZCB0aGUgVGl0bGUgU2NyZWVuXG4gICAgY29uc3Qgcm93czogbnVtYmVyW10gPSBbMHg1MiwgMHg0MSwgMHg0ZCwgMHgyMSwgMHgxOCwgMHgzYywgMHgyNCwgMHg4MV07XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCA4OyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgODsgYysrKSB7XG4gICAgICAgIHRoaXMuY2VsbHNbcl1bY10uYml0ID0gKChyb3dzW3JdID4+ICg3IC0gYykpICYgMSkgYXMgQml0O1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnNlbGVjdGVkUm93ID0gMjtcbiAgICB0aGlzLnNlbGVjdGVkQ29sID0gMztcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJBbGxDZWxscygpOiB2b2lkIHtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IDg7IHIrKykge1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCA4OyBjKyspIHtcbiAgICAgICAgdGhpcy5jZWxsc1tyXVtjXS5iaXQgPSAwO1xuICAgICAgICB0aGlzLmNlbGxzW3JdW2NdLmZsYXNoVGltZXIgPSAwO1xuICAgICAgICB0aGlzLmNlbGxzW3JdW2NdLmxhc3RPcCA9ICdub25lJztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFByb2dyZXNzPignbW12X3Byb2dyZXNzX3YxJywge1xuICAgICAgICBiZXN0U2NvcmU6IDAsXG4gICAgICAgIG1pc3Npb25zQ29tcGxldGVkOiAwXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gc2F2ZWQuYmVzdFNjb3JlIHx8IDA7XG4gICAgICB0aGlzLm1pc3Npb25zQ29tcGxldGVkID0gc2F2ZWQubWlzc2lvbnNDb21wbGV0ZWQgfHwgMDtcbiAgICAgIHRoaXMuc3luY1NuYXBzaG90KCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsYmFjayBoYW5kbGVkIGJ5IHBsYXRmb3JtIGtpdFxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdGhpcy5iZXN0U2NvcmUgPSBNYXRoLm1heCh0aGlzLmJlc3RTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgc2F2ZVN0YXRlPFNhdmVkUHJvZ3Jlc3M+KCdtbXZfcHJvZ3Jlc3NfdjEnLCB7XG4gICAgICBiZXN0U2NvcmU6IHRoaXMuYmVzdFNjb3JlLFxuICAgICAgbWlzc2lvbnNDb21wbGV0ZWQ6IHRoaXMubWlzc2lvbnNDb21wbGV0ZWRcbiAgICB9KS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHRoaXMucmVuZGVyZXIucmVzaXplKCkpO1xuXG4gICAgLy8gQ2FudmFzIGRpcmVjdCB0YXAvY2xpY2sgdG8gYWltIFJvdyAmIENvbHVtbiBkZWNvZGVyc1xuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMubW9kYWxPcGVuIHx8IHRoaXMudWkuaXNHbG9zc2FyeU9wZW4oKSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLnJlbmRlcmVyLmhpdFRlc3QoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKCFoaXQpIHJldHVybjtcbiAgICAgIGlmIChoaXQudHlwZSA9PT0gJ2NlbGwnKSB7XG4gICAgICAgIHRoaXMuc2V0QWRkcmVzcyhoaXQucm93LCBoaXQuY29sKTtcbiAgICAgIH0gZWxzZSBpZiAoaGl0LnR5cGUgPT09ICdyb3cnKSB7XG4gICAgICAgIHRoaXMuc2V0QWRkcmVzcyhoaXQucm93LCB0aGlzLnNlbGVjdGVkQ29sKTtcbiAgICAgIH0gZWxzZSBpZiAoaGl0LnR5cGUgPT09ICdjb2wnKSB7XG4gICAgICAgIHRoaXMuc2V0QWRkcmVzcyh0aGlzLnNlbGVjdGVkUm93LCBoaXQuY29sKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnVpLmlzR2xvc3NhcnlPcGVuKCkpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyB8fCBlLmtleSA9PT0gJ2cnIHx8IGUua2V5ID09PSAnRycpIHtcbiAgICAgICAgICB0aGlzLnVpLmNsb3NlR2xvc3NhcnkoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLm1vZGFsT3Blbikge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5kaXNtaXNzTW9kYWwoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHN3aXRjaCAoZS5rZXkpIHtcbiAgICAgICAgY2FzZSAnQXJyb3dVcCc6XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RlcEFkZHJlc3MoLTEsIDApO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdBcnJvd0Rvd24nOlxuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0ZXBBZGRyZXNzKDEsIDApO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdBcnJvd0xlZnQnOlxuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0ZXBBZGRyZXNzKDAsIC0xKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnQXJyb3dSaWdodCc6XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RlcEFkZHJlc3MoMCwgMSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJzAnOlxuICAgICAgICAgIHRoaXMuc2V0RGF0YUluKDApO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICcxJzpcbiAgICAgICAgICB0aGlzLnNldERhdGFJbigxKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAndyc6XG4gICAgICAgIGNhc2UgJ1cnOlxuICAgICAgICBjYXNlICdlJzpcbiAgICAgICAgY2FzZSAnRSc6XG4gICAgICAgICAgdGhpcy5zZXRXcml0ZUVuYWJsZSghdGhpcy53cml0ZUVuYWJsZSk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJyAnOlxuICAgICAgICBjYXNlICdFbnRlcic6XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMucHVsc2UoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnbSc6XG4gICAgICAgIGNhc2UgJ00nOlxuICAgICAgICAgIHRoaXMudG9nZ2xlTXV0ZSgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdnJzpcbiAgICAgICAgY2FzZSAnRyc6XG4gICAgICAgICAgdGhpcy51aS5vcGVuR2xvc3NhcnkoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoZnJlZUxhYiA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5jbGVhckFsbENlbGxzKCk7XG4gICAgdGhpcy5wYWNrZXRzID0gW107XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5uYW5vc2Vjb25kcyA9IDA7XG4gICAgdGhpcy5vcGVyYXRpb25zID0gMDtcbiAgICB0aGlzLmNsZWFuT3BlcmF0aW9ucyA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZFJvdyA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZENvbCA9IDA7XG4gICAgdGhpcy5kYXRhSW4gPSAwO1xuICAgIHRoaXMud3JpdGVFbmFibGUgPSBmYWxzZTtcbiAgICB0aGlzLmRhdGFCdXNPdXQgPSBudWxsO1xuICAgIHRoaXMubW9kYWxRdWV1ZSA9IFtdO1xuICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgdGhpcy51aS5oaWRlQ29uY2VwdE1vZGFsKCk7XG5cbiAgICBpZiAoZnJlZUxhYikge1xuICAgICAgdGhpcy5waGFzZSA9ICdmcmVlbGFiJztcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gVFVUT1JJQUxfU1RFUFMubGVuZ3RoO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ3R1dG9yaWFsJztcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICB9XG5cbiAgICB0aGlzLnVpLnNldFNjcmVlbihmYWxzZSk7XG4gICAgLy8gUmVzaXplIGFmdGVyIENTUyBncmlkIHN3aXRjaGVzIGZyb20gdGl0bGUtbW9kZSB0byBwbGF5aW5nIGxheW91dFxuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG4gICAgdGhpcy51aS51cGRhdGVEYXRhQnVzKG51bGwsICdSRUFEWScpO1xuICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U3RlcENvbXBsZXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHNraXBUdXRvcmlhbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICB0aGlzLnN0YXJ0TWlzc2lvbigwKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRNaXNzaW9uKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoaW5kZXggPj0gTUlTU0lPTlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ2ZyZWVsYWInO1xuICAgICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5waGFzZSA9ICdtaXNzaW9uJztcbiAgICB0aGlzLm1pc3Npb25JbmRleCA9IGluZGV4O1xuICAgIHRoaXMubWlzc2lvblNlcUluZGV4ID0gMDtcbiAgICB0aGlzLm1pc3Npb25SZWFkVmVyaWZpZWQgPSBmYWxzZTtcbiAgICBjb25zdCBtID0gTUlTU0lPTlNbaW5kZXhdO1xuXG4gICAgaWYgKG0uc2VlZENlbGxzKSB7XG4gICAgICBmb3IgKGNvbnN0IHMgb2YgbS5zZWVkQ2VsbHMpIHtcbiAgICAgICAgdGhpcy5jZWxsc1tzLnJvd11bcy5jb2xdLmJpdCA9IHMuYml0O1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChtLmNvbmNlcHRJZCAmJiAhdGhpcy5zZWVuQ29uY2VwdHMuaGFzKG0uY29uY2VwdElkKSkge1xuICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKG0uY29uY2VwdElkKTtcbiAgICAgIGNvbnN0IGNvbmNlcHQgPSBDT05DRVBUU1ttLmNvbmNlcHRJZF07XG4gICAgICBpZiAoY29uY2VwdCkgdGhpcy5lbnF1ZXVlTW9kYWwoY29uY2VwdCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5xdWV1ZU1vZGFsKGRlZjogQ29uY2VwdERlZik6IHZvaWQge1xuICAgIGlmICghdGhpcy5tb2RhbE9wZW4pIHtcbiAgICAgIHRoaXMubW9kYWxPcGVuID0gdHJ1ZTtcbiAgICAgIHRoaXMudWkuc2hvd0NvbmNlcHRNb2RhbChkZWYpO1xuICAgICAgdGhpcy5zeW5jU25hcHNob3QoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tb2RhbFF1ZXVlLnB1c2goZGVmKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGlzbWlzc01vZGFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5tb2RhbE9wZW4pIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICBpZiAodGhpcy5tb2RhbFF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IG5leHQgPSB0aGlzLm1vZGFsUXVldWUuc2hpZnQoKSE7XG4gICAgICB0aGlzLnVpLnNob3dDb25jZXB0TW9kYWwobmV4dCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubW9kYWxPcGVuID0gZmFsc2U7XG4gICAgICB0aGlzLnVpLmhpZGVDb25jZXB0TW9kYWwoKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jU25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlTXV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMudWkudXBkYXRlTXV0ZUJ1dHRvbihtdXRlZCk7XG4gICAgdGhpcy5zeW5jU25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcEFkZHJlc3MoZFJvdzogbnVtYmVyLCBkQ29sOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBuciA9ICh0aGlzLnNlbGVjdGVkUm93ICsgZFJvdyArIDgpICUgODtcbiAgICBjb25zdCBuYyA9ICh0aGlzLnNlbGVjdGVkQ29sICsgZENvbCArIDgpICUgODtcbiAgICB0aGlzLnNldEFkZHJlc3MobnIsIG5jKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBZGRyZXNzKHJvdzogbnVtYmVyLCBjb2w6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHIgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig3LCBNYXRoLmZsb29yKHJvdykpKTtcbiAgICBjb25zdCBjID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oNywgTWF0aC5mbG9vcihjb2wpKSk7XG4gICAgaWYgKHIgPT09IHRoaXMuc2VsZWN0ZWRSb3cgJiYgYyA9PT0gdGhpcy5zZWxlY3RlZENvbCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMuc2VsZWN0ZWRSb3cgPSByO1xuICAgIHRoaXMuc2VsZWN0ZWRDb2wgPSBjO1xuICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuXG4gICAgLy8gQWR2YW5jZSBUdXRvcmlhbCBTdGVwIDEgd2hlbiBwbGF5ZXIgYWltcyBhdCBSMiwgQzNcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3R1dG9yaWFsJyAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMCAmJiByID09PSAyICYmIGMgPT09IDMpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN0ZXBDb21wbGV0ZSgpO1xuICAgIH1cblxuICAgIHRoaXMucmVmcmVzaFVJKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0RGF0YUluKGJpdDogQml0KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgdGhpcy5kYXRhSW4gPSBiaXQ7XG4gICAgdGhpcy5hdWRpby5wbGF5Qml0VG9nZ2xlKGJpdCk7XG5cbiAgICAvLyBBZHZhbmNlIFR1dG9yaWFsIFN0ZXAgMiB3aGVuIHBsYXllciBsb2FkcyBEYXRhIEluID0gMVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAndHV0b3JpYWwnICYmIHRoaXMudHV0b3JpYWxTdGVwID09PSAxICYmIGJpdCA9PT0gMSkge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAyO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U3RlcENvbXBsZXRlKCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRXcml0ZUVuYWJsZShvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgIHRoaXMud3JpdGVFbmFibGUgPSBvbjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlXcml0ZUVuYWJsZShvbik7XG5cbiAgICAvLyBBZHZhbmNlIFR1dG9yaWFsIFN0ZXAgMyB3aGVuIHBsYXllciBmbGlwcyBXcml0ZS1FbmFibGUgT05cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3R1dG9yaWFsJyAmJiB0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMiAmJiBvbikge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAzO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U3RlcENvbXBsZXRlKCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWZyZXNoVUkoKTtcbiAgfVxuXG4gIHB1YmxpYyBwdWxzZSgpOiB7IG9rOiBib29sZWFuOyBvcDogJ3JlYWQnIHwgJ3dyaXRlJyB8ICdvdmVyd3JpdGUnOyBiaXQ6IEJpdCB9IHtcbiAgICB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5jZWxsc1t0aGlzLnNlbGVjdGVkUm93XVt0aGlzLnNlbGVjdGVkQ29sXTtcbiAgICBjb25zdCBwcmV2Qml0ID0gY2VsbC5iaXQ7XG4gICAgbGV0IG9wOiAncmVhZCcgfCAnd3JpdGUnIHwgJ292ZXJ3cml0ZScgPSAncmVhZCc7XG4gICAgbGV0IHJlc3VsdEJpdDogQml0ID0gY2VsbC5iaXQ7XG5cbiAgICB0aGlzLm9wZXJhdGlvbnMgKz0gMTtcbiAgICAvLyBSZWFsaXN0aWMgc3RhdGljIFJBTSBhY2Nlc3MgbGF0ZW5jeSAoMTJcdTIwMTMxNiBucylcbiAgICB0aGlzLm5hbm9zZWNvbmRzICs9IHRoaXMud3JpdGVFbmFibGUgPyAxNSA6IDEyO1xuXG4gICAgLy8gU3Bhd24gZ2xvd2luZyBkZWNvZGVyIHdpcmUgcHVsc2VzIGNvbnZlcmdpbmcgb24gKHJvdywgY29sKVxuICAgIGNvbnN0IHdpcmVDb2xvciA9IHRoaXMud3JpdGVFbmFibGUgPyAnI2ZmM2I5YScgOiAnIzIyZjJmZic7XG4gICAgdGhpcy5wYWNrZXRzLnB1c2goXG4gICAgICB7IGlkOiB0aGlzLm5leHRQYWNrZXRJZCsrLCBraW5kOiAncm93Jywgcm93OiB0aGlzLnNlbGVjdGVkUm93LCBjb2w6IHRoaXMuc2VsZWN0ZWRDb2wsIHByb2dyZXNzOiAwLCBjb2xvcjogd2lyZUNvbG9yLCBiaXQ6IHRoaXMuZGF0YUluIH0sXG4gICAgICB7IGlkOiB0aGlzLm5leHRQYWNrZXRJZCsrLCBraW5kOiAnY29sJywgcm93OiB0aGlzLnNlbGVjdGVkUm93LCBjb2w6IHRoaXMuc2VsZWN0ZWRDb2wsIHByb2dyZXNzOiAwLCBjb2xvcjogd2lyZUNvbG9yLCBiaXQ6IHRoaXMuZGF0YUluIH1cbiAgICApO1xuXG4gICAgaWYgKHRoaXMud3JpdGVFbmFibGUpIHtcbiAgICAgIC8vIENsZWFuIHdyaXRlIG9yIGNsZWFuIG92ZXJ3cml0ZSAoYWRqYWNlbnQgY2VsbHMgcmVtYWluIGNvbXBsZXRlbHkgdW50b3VjaGVkKVxuICAgICAgY29uc3QgaXNPdmVyd3JpdGUgPSBwcmV2Qml0ID09PSAxIHx8IChwcmV2Qml0ID09PSAwICYmIHRoaXMuZGF0YUluID09PSAwICYmIGNlbGwubGFzdE9wICE9PSAnbm9uZScpO1xuICAgICAgb3AgPSBpc092ZXJ3cml0ZSA/ICdvdmVyd3JpdGUnIDogJ3dyaXRlJztcbiAgICAgIGNlbGwuYml0ID0gdGhpcy5kYXRhSW47XG4gICAgICBjZWxsLmxhc3RPcCA9IG9wO1xuICAgICAgY2VsbC5mbGFzaFRpbWVyID0gMS4wOyAvLyBCcmlnaHQgY3lhbiBuZW9uIHB1bHNlIG9uIHN1Y2Nlc3MhXG4gICAgICByZXN1bHRCaXQgPSBjZWxsLmJpdDtcblxuICAgICAgdGhpcy5jbGVhbk9wZXJhdGlvbnMgKz0gMTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTA7XG4gICAgICBjb25zdCBzdGF0dXMgPSBpc092ZXJ3cml0ZVxuICAgICAgICA/IGBPVkVSV1JPVEUgJHtwcmV2Qml0fVx1MjE5MiR7Y2VsbC5iaXR9YFxuICAgICAgICA6IGBTVE9SRUQgJHtjZWxsLmJpdH0gQVQgUiR7Y2VsbC5yb3d9QyR7Y2VsbC5jb2x9YDtcbiAgICAgIHRoaXMuYnVzQmFubmVyID0gYExBVENIIFIke2NlbGwucm93fSxDJHtjZWxsLmNvbH0gXHUyMTkwICR7Y2VsbC5iaXR9ICgke2lzT3ZlcndyaXRlID8gJ0NMRUFOIE9WRVJXUklURScgOiAnQklUIFNUT1JFRCd9KWA7XG4gICAgICB0aGlzLmJ1c0Jhbm5lclRpbWVyID0gMi40O1xuICAgICAgdGhpcy51aS51cGRhdGVEYXRhQnVzKHRoaXMuZGF0YUJ1c091dCwgc3RhdHVzLCBmYWxzZSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXcml0ZVB1bHNlKGlzT3ZlcndyaXRlKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTYWZlIHJlYWQgcmV0cmlldmFsOiBvdXRwdXRzIHN0b3JlZCBiaXQgb250byB0aGUgRGF0YSBCdXMgd2l0aG91dCBjaGFuZ2luZyBsYXRjaFxuICAgICAgb3AgPSAncmVhZCc7XG4gICAgICByZXN1bHRCaXQgPSBjZWxsLmJpdDtcbiAgICAgIGNlbGwubGFzdE9wID0gJ3JlYWQnO1xuICAgICAgY2VsbC5mbGFzaFRpbWVyID0gMS4wOyAvLyBCcmlnaHQgY3lhbiBuZW9uIHB1bHNlIG9uIHN1Y2Nlc3MhXG4gICAgICB0aGlzLmRhdGFCdXNPdXQgPSByZXN1bHRCaXQ7XG5cbiAgICAgIHRoaXMucGFja2V0cy5wdXNoKHtcbiAgICAgICAgaWQ6IHRoaXMubmV4dFBhY2tldElkKyssXG4gICAgICAgIGtpbmQ6ICdidXMnLFxuICAgICAgICByb3c6IHRoaXMuc2VsZWN0ZWRSb3csXG4gICAgICAgIGNvbDogdGhpcy5zZWxlY3RlZENvbCxcbiAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgIGNvbG9yOiAnIzIyZjJmZicsXG4gICAgICAgIGJpdDogcmVzdWx0Qml0XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5jbGVhbk9wZXJhdGlvbnMgKz0gMTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTA7XG4gICAgICB0aGlzLmJ1c0Jhbm5lciA9IGBTQUZFIFJFQUQgUiR7Y2VsbC5yb3d9LEMke2NlbGwuY29sfSBcdTIxOTIgREFUQSBCVVMgPSAke3Jlc3VsdEJpdH1gO1xuICAgICAgdGhpcy5idXNCYW5uZXJUaW1lciA9IDIuNDtcbiAgICAgIHRoaXMudWkudXBkYXRlRGF0YUJ1cyhyZXN1bHRCaXQsIGBTQUZFIFJFQUQ6ICR7cmVzdWx0Qml0fWAsIHRydWUpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UmVhZFB1bHNlKHJlc3VsdEJpdCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDgpO1xuICAgIH1cblxuICAgIHRoaXMuZXZhbHVhdGVQcm9ncmVzcyhvcCwgdGhpcy5zZWxlY3RlZFJvdywgdGhpcy5zZWxlY3RlZENvbCwgcmVzdWx0Qml0KTtcbiAgICB0aGlzLnJlZnJlc2hVSSgpO1xuICAgIHJldHVybiB7IG9rOiB0cnVlLCBvcCwgYml0OiByZXN1bHRCaXQgfTtcbiAgfVxuXG4gIHByaXZhdGUgZXZhbHVhdGVQcm9ncmVzcyhvcDogJ3JlYWQnIHwgJ3dyaXRlJyB8ICdvdmVyd3JpdGUnLCByb3c6IG51bWJlciwgY29sOiBudW1iZXIsIGJpdDogQml0KTogdm9pZCB7XG4gICAgLy8gMS4gVHV0b3JpYWwgUHJvZ3Jlc3Npb25cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAzICYmIHRoaXMud3JpdGVFbmFibGUgJiYgcm93ID09PSAyICYmIGNvbCA9PT0gMyAmJiBiaXQgPT09IDEpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSA0O1xuICAgICAgICB0aGlzLnNjb3JlICs9IDQwO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTdGVwQ29tcGxldGUoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDQgJiYgb3AgPT09ICdyZWFkJyAmJiByb3cgPT09IDIgJiYgY29sID09PSAzICYmIGJpdCA9PT0gMSkge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDU7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlNaXNzaW9uQ29tcGxldGUoKTtcbiAgICAgICAgdGhpcy5zZWVuQ29uY2VwdHMuYWRkKCdsYXRjaCcpO1xuICAgICAgICB0aGlzLmVucXVldWVNb2RhbChDT05DRVBUUy5sYXRjaCk7XG4gICAgICAgIHRoaXMuc3RhcnRNaXNzaW9uKDApO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDIuIE1pc3Npb24gUHJvZ3Jlc3Npb25cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ21pc3Npb24nKSB7XG4gICAgICBjb25zdCBtID0gTUlTU0lPTlNbdGhpcy5taXNzaW9uSW5kZXhdO1xuICAgICAgaWYgKCFtKSByZXR1cm47XG5cbiAgICAgIC8vIFNlcXVlbmNlLWJhc2VkIG1pc3Npb24gKE1pc3Npb24gMTogd3JpdGUgLT4gb3ZlcndyaXRlIC0+IHJlYWQpXG4gICAgICBpZiAobS5zZXF1ZW5jZSkge1xuICAgICAgICBjb25zdCBleHBlY3RlZCA9IG0uc2VxdWVuY2VbdGhpcy5taXNzaW9uU2VxSW5kZXhdO1xuICAgICAgICBpZiAoZXhwZWN0ZWQgJiYgcm93ID09PSBleHBlY3RlZC5yb3cgJiYgY29sID09PSBleHBlY3RlZC5jb2wgJiYgYml0ID09PSBleHBlY3RlZC5iaXQpIHtcbiAgICAgICAgICBjb25zdCBvcE1hdGNoZXMgPVxuICAgICAgICAgICAgZXhwZWN0ZWQub3AgPT09ICdyZWFkJyA/IG9wID09PSAncmVhZCcgOiBvcCA9PT0gJ3dyaXRlJyB8fCBvcCA9PT0gJ292ZXJ3cml0ZSc7XG4gICAgICAgICAgaWYgKG9wTWF0Y2hlcykge1xuICAgICAgICAgICAgdGhpcy5taXNzaW9uU2VxSW5kZXggKz0gMTtcbiAgICAgICAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgICAgICAgICBpZiAodGhpcy5taXNzaW9uU2VxSW5kZXggPj0gbS5zZXF1ZW5jZS5sZW5ndGgpIHtcbiAgICAgICAgICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRNaXNzaW9uKG0pO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5U3RlcENvbXBsZXRlKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gOC1CaXQgQnl0ZSBSb3cgbWlzc2lvbnMgKE1pc3Npb25zIDJcdTIwMTM1KVxuICAgICAgaWYgKG0udGFyZ2V0Um93ICE9PSB1bmRlZmluZWQgJiYgbS50YXJnZXRCaXRzKSB7XG4gICAgICAgIGNvbnN0IGFsbE1hdGNoID0gbS50YXJnZXRCaXRzLmV2ZXJ5KCh0YiwgYykgPT4gdGhpcy5jZWxsc1ttLnRhcmdldFJvdyFdW2NdLmJpdCA9PT0gdGIpO1xuICAgICAgICBpZiAoYWxsTWF0Y2ggJiYgbS52ZXJpZnlSZWFkKSB7XG4gICAgICAgICAgaWYgKFxuICAgICAgICAgICAgb3AgPT09ICdyZWFkJyAmJlxuICAgICAgICAgICAgcm93ID09PSBtLnZlcmlmeVJlYWQucm93ICYmXG4gICAgICAgICAgICBjb2wgPT09IG0udmVyaWZ5UmVhZC5jb2wgJiZcbiAgICAgICAgICAgIGJpdCA9PT0gbS52ZXJpZnlSZWFkLmV4cGVjdGVkQml0XG4gICAgICAgICAgKSB7XG4gICAgICAgICAgICB0aGlzLm1pc3Npb25SZWFkVmVyaWZpZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRNaXNzaW9uKG0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmIChhbGxNYXRjaCAmJiAhbS52ZXJpZnlSZWFkKSB7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRNaXNzaW9uKG0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZUN1cnJlbnRNaXNzaW9uKG06IE1pc3Npb25EZWYpOiB2b2lkIHtcbiAgICB0aGlzLnNjb3JlICs9IDE1MDtcbiAgICB0aGlzLm1pc3Npb25zQ29tcGxldGVkID0gTWF0aC5tYXgodGhpcy5taXNzaW9uc0NvbXBsZXRlZCwgbS5pbmRleCArIDEpO1xuICAgIHRoaXMucGVyc2lzdFNhdmUoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlNaXNzaW9uQ29tcGxldGUoKTtcblxuICAgIHRoaXMuZW5xdWV1ZU1vZGFsKHtcbiAgICAgIGlkOiBgY29tcGxldGVfJHttLmlkfWAsXG4gICAgICBraWNrZXI6IGBNSVNTSU9OICR7bS5pbmRleCArIDF9IENPTVBMRVRFYCxcbiAgICAgIHRpdGxlOiBtLmNvbXBsZXRpb25UaXRsZSxcbiAgICAgIGJvZHk6IG0uY29tcGxldGlvbkJvZHksXG4gICAgICByZWFsV29ybGQ6IG0uY29tcGxldGlvblJlYWxXb3JsZFxuICAgIH0pO1xuXG4gICAgdGhpcy5zdGFydE1pc3Npb24obS5pbmRleCArIDEpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50VGFyZ2V0Q2VsbHMoKTogQXJyYXk8eyByb3c6IG51bWJlcjsgY29sOiBudW1iZXI7IGV4cGVjdGVkQml0PzogQml0IH0+IHtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3R1dG9yaWFsJykge1xuICAgICAgY29uc3Qgc3RlcCA9IFRVVE9SSUFMX1NURVBTW3RoaXMudHV0b3JpYWxTdGVwXTtcbiAgICAgIHJldHVybiBzdGVwPy50YXJnZXRDZWxsID8gW3N0ZXAudGFyZ2V0Q2VsbF0gOiBbXTtcbiAgICB9XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdtaXNzaW9uJykge1xuICAgICAgY29uc3QgbSA9IE1JU1NJT05TW3RoaXMubWlzc2lvbkluZGV4XTtcbiAgICAgIGlmICghbSkgcmV0dXJuIFtdO1xuICAgICAgaWYgKG0uc2VxdWVuY2UpIHtcbiAgICAgICAgY29uc3QgY3VyID0gbS5zZXF1ZW5jZVt0aGlzLm1pc3Npb25TZXFJbmRleF07XG4gICAgICAgIHJldHVybiBjdXIgPyBbeyByb3c6IGN1ci5yb3csIGNvbDogY3VyLmNvbCwgZXhwZWN0ZWRCaXQ6IGN1ci5iaXQgfV0gOiBbXTtcbiAgICAgIH1cbiAgICAgIGlmIChtLnRhcmdldFJvdyAhPT0gdW5kZWZpbmVkICYmIG0udGFyZ2V0Qml0cykge1xuICAgICAgICBjb25zdCBuZWVkZWQ6IEFycmF5PHsgcm93OiBudW1iZXI7IGNvbDogbnVtYmVyOyBleHBlY3RlZEJpdD86IEJpdCB9PiA9IFtdO1xuICAgICAgICBmb3IgKGxldCBjID0gMDsgYyA8IDg7IGMrKykge1xuICAgICAgICAgIGlmICh0aGlzLmNlbGxzW20udGFyZ2V0Um93XVtjXS5iaXQgIT09IG0udGFyZ2V0Qml0c1tjXSkge1xuICAgICAgICAgICAgbmVlZGVkLnB1c2goeyByb3c6IG0udGFyZ2V0Um93LCBjb2w6IGMsIGV4cGVjdGVkQml0OiBtLnRhcmdldEJpdHNbY10gfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIGlmIChuZWVkZWQubGVuZ3RoID09PSAwICYmIG0udmVyaWZ5UmVhZCAmJiAhdGhpcy5taXNzaW9uUmVhZFZlcmlmaWVkKSB7XG4gICAgICAgICAgcmV0dXJuIFt7IHJvdzogbS52ZXJpZnlSZWFkLnJvdywgY29sOiBtLnZlcmlmeVJlYWQuY29sLCBleHBlY3RlZEJpdDogbS52ZXJpZnlSZWFkLmV4cGVjdGVkQml0IH1dO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBuZWVkZWQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBbXTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFVJKCk6IHZvaWQge1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLnBoYXNlID09PSAnbWlzc2lvbicgPyBNSVNTSU9OU1t0aGlzLm1pc3Npb25JbmRleF0gPz8gbnVsbCA6IG51bGw7XG4gICAgdGhpcy51aS51cGRhdGVUZWxlbWV0cnkodGhpcy5uYW5vc2Vjb25kcywgdGhpcy5vcGVyYXRpb25zLCB0aGlzLnNjb3JlLCB0aGlzLnBoYXNlLCB0aGlzLm1pc3Npb25JbmRleCk7XG4gICAgdGhpcy51aS51cGRhdGVDb250cm9scyh0aGlzLnNlbGVjdGVkUm93LCB0aGlzLnNlbGVjdGVkQ29sLCB0aGlzLmRhdGFJbiwgdGhpcy53cml0ZUVuYWJsZSk7XG4gICAgdGhpcy51aS51cGRhdGVUdXRvcmlhbCh0aGlzLnBoYXNlID09PSAndHV0b3JpYWwnLCB0aGlzLnR1dG9yaWFsU3RlcCwgdGhpcy53cml0ZUVuYWJsZSk7XG4gICAgdGhpcy51aS51cGRhdGVNaXNzaW9uUGFuZWwodGhpcy5waGFzZSwgbWlzc2lvbiwgdGhpcy5taXNzaW9uU2VxSW5kZXgsIHRoaXMuY2VsbHMsIHRoaXMubWlzc2lvblJlYWRWZXJpZmllZCk7XG4gICAgdGhpcy5zeW5jU25hcHNob3QoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgYWNjdXJhY3kgPSB0aGlzLm9wZXJhdGlvbnMgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5jbGVhbk9wZXJhdGlvbnMgLyB0aGlzLm9wZXJhdGlvbnMpICogMTAwKSA6IDEwMDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBsYXllcjogeyByb3c6IHRoaXMuc2VsZWN0ZWRSb3csIGNvbDogdGhpcy5zZWxlY3RlZENvbCB9LFxuICAgICAgcm93OiB0aGlzLnNlbGVjdGVkUm93LFxuICAgICAgY29sOiB0aGlzLnNlbGVjdGVkQ29sLFxuICAgICAgZGF0YUluOiB0aGlzLmRhdGFJbixcbiAgICAgIHdyaXRlRW5hYmxlOiB0aGlzLndyaXRlRW5hYmxlLFxuICAgICAgZGF0YUJ1c091dDogdGhpcy5kYXRhQnVzT3V0LFxuICAgICAgbmFub3NlY29uZHM6IHRoaXMubmFub3NlY29uZHMsXG4gICAgICBvcGVyYXRpb25zOiB0aGlzLm9wZXJhdGlvbnMsXG4gICAgICBhY2N1cmFjeSxcbiAgICAgIHR1dG9yaWFsU3RlcDogdGhpcy50dXRvcmlhbFN0ZXAsXG4gICAgICBtaXNzaW9uSW5kZXg6IHRoaXMubWlzc2lvbkluZGV4LFxuICAgICAgbWlzc2lvbnNDb21wbGV0ZWQ6IHRoaXMubWlzc2lvbnNDb21wbGV0ZWQsXG4gICAgICBtb2RhbE9wZW46IHRoaXMubW9kYWxPcGVuLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1NuYXBzaG90KCk6IHZvaWQge1xuICAgIE9iamVjdC5hc3NpZ24odGhpcy5zdGF0ZVNuYXBzaG90LCB0aGlzLmJ1aWxkU25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1vZGFsT3BlbikgcmV0dXJuO1xuICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duIC09IGR0O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBheFggPSBwYWQuYXhlc1swXSB8fCAwO1xuICAgIGNvbnN0IGF4WSA9IHBhZC5heGVzWzFdIHx8IDA7XG4gICAgaWYgKGF4WSA8IC0wLjUgfHwgcGFkLmJ1dHRvbnNbMTJdPy5wcmVzc2VkKSB7XG4gICAgICB0aGlzLnN0ZXBBZGRyZXNzKC0xLCAwKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4xODtcbiAgICB9IGVsc2UgaWYgKGF4WSA+IDAuNSB8fCBwYWQuYnV0dG9uc1sxM10/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuc3RlcEFkZHJlc3MoMSwgMCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMTg7XG4gICAgfSBlbHNlIGlmIChheFggPCAtMC41IHx8IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCkge1xuICAgICAgdGhpcy5zdGVwQWRkcmVzcygwLCAtMSk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMTg7XG4gICAgfSBlbHNlIGlmIChheFggPiAwLjUgfHwgcGFkLmJ1dHRvbnNbMTVdPy5wcmVzc2VkKSB7XG4gICAgICB0aGlzLnN0ZXBBZGRyZXNzKDAsIDEpO1xuICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjE4O1xuICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMucHVsc2UoKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yNDtcbiAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzFdPy5wcmVzc2VkKSB7XG4gICAgICB0aGlzLnNldFdyaXRlRW5hYmxlKCF0aGlzLndyaXRlRW5hYmxlKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yNDtcbiAgICB9IGVsc2UgaWYgKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkKSB7XG4gICAgICB0aGlzLnNldERhdGFJbih0aGlzLmRhdGFJbiA9PT0gMSA/IDAgOiAxKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yNDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLnRpbWUgKz0gZHQ7XG5cbiAgICAvLyBHZW50bGUgbGl2ZSBkZW1vIHN3ZWVwIG9uIFRpdGxlIFNjcmVlblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZURlbW9UaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLnRpdGxlRGVtb1RpbWVyID49IDEuMTUpIHtcbiAgICAgICAgdGhpcy50aXRsZURlbW9UaW1lciA9IDA7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRDb2wgPSAodGhpcy5zZWxlY3RlZENvbCArIDEpICUgODtcbiAgICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRDb2wgPT09IDApIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkUm93ID0gKHRoaXMuc2VsZWN0ZWRSb3cgKyAxKSAlIDg7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5jZWxsc1t0aGlzLnNlbGVjdGVkUm93XVt0aGlzLnNlbGVjdGVkQ29sXS5mbGFzaFRpbWVyID0gMC43NTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEZWNheSBjeWFuIG5lb24gZmxhc2ggdGltZXJzIG9uIGNlbGxzXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCA4OyByKyspIHtcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgODsgYysrKSB7XG4gICAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLmNlbGxzW3JdW2NdO1xuICAgICAgICBpZiAoY2VsbC5mbGFzaFRpbWVyID4gMCkge1xuICAgICAgICAgIGNlbGwuZmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIGNlbGwuZmxhc2hUaW1lciAtIGR0ICogMi4xKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2Ugc2lnbmFsIHBhY2tldHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYWNrZXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICB0aGlzLnBhY2tldHNbaV0ucHJvZ3Jlc3MgKz0gZHQgKiA0LjQ7XG4gICAgICBpZiAodGhpcy5wYWNrZXRzW2ldLnByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5wYWNrZXRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5idXNCYW5uZXJUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuYnVzQmFubmVyVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmJ1c0Jhbm5lclRpbWVyIC0gZHQpO1xuICAgIH1cblxuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgYWN0aXZlTWlzc2lvbiA9IHRoaXMucGhhc2UgPT09ICdtaXNzaW9uJyA/IE1JU1NJT05TW3RoaXMubWlzc2lvbkluZGV4XSA6IG51bGw7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoe1xuICAgICAgY2VsbHM6IHRoaXMuY2VsbHMsXG4gICAgICBzZWxlY3RlZFJvdzogdGhpcy5zZWxlY3RlZFJvdyxcbiAgICAgIHNlbGVjdGVkQ29sOiB0aGlzLnNlbGVjdGVkQ29sLFxuICAgICAgd3JpdGVFbmFibGU6IHRoaXMud3JpdGVFbmFibGUsXG4gICAgICBkYXRhSW46IHRoaXMuZGF0YUluLFxuICAgICAgZGF0YUJ1c091dDogdGhpcy5kYXRhQnVzT3V0LFxuICAgICAgcGFja2V0czogdGhpcy5wYWNrZXRzLFxuICAgICAgdGltZTogdGhpcy50aW1lLFxuICAgICAgaXNUaXRsZTogdGhpcy5zY3JlZW4gPT09ICd0aXRsZScsXG4gICAgICB0YXJnZXRDZWxsczogdGhpcy5nZXRDdXJyZW50VGFyZ2V0Q2VsbHMoKSxcbiAgICAgIHRhcmdldFJvdzogYWN0aXZlTWlzc2lvbj8udGFyZ2V0Um93ID8/IG51bGwsXG4gICAgICBidXNCYW5uZXI6IHRoaXMuYnVzQmFubmVyLFxuICAgICAgYnVzQmFubmVyVGltZXI6IHRoaXMuYnVzQmFubmVyVGltZXJcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCh0czogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLjAwMSwgKHRzIC0gdGhpcy5sYXN0VGltZXN0YW1wKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RUaW1lc3RhbXAgPSB0cztcbiAgICB0aGlzLnVwZGF0ZShkdCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKChuZXh0KSA9PiB0aGlzLmxvb3AobmV4dCkpO1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzICogNjApKTtcbiAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHRoaXMudXBkYXRlKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICB0aGlzLnN5bmNTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5zdGF0ZVNuYXBzaG90LFxuICAgICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB0aGlzLnNpbShzZWNvbmRzKSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWU6IChza2lwVHV0b3JpYWw/OiBib29sZWFuKSA9PiB0aGlzLnN0YXJ0R2FtZShCb29sZWFuKHNraXBUdXRvcmlhbCkpLFxuICAgICAgc2V0QWRkcmVzczogKHI6IG51bWJlciwgYzogbnVtYmVyKSA9PiB0aGlzLnNldEFkZHJlc3MociwgYyksXG4gICAgICBzZXREYXRhSW46IChiaXQ6IEJpdCkgPT4gdGhpcy5zZXREYXRhSW4oYml0KSxcbiAgICAgIHNldFdyaXRlRW5hYmxlOiAob246IGJvb2xlYW4pID0+IHRoaXMuc2V0V3JpdGVFbmFibGUob24pLFxuICAgICAgcHVsc2U6ICgpID0+IHRoaXMucHVsc2UoKSxcbiAgICAgIGRpc21pc3NNb2RhbDogKCkgPT4gdGhpcy5kaXNtaXNzTW9kYWwoKSxcbiAgICAgIGdldENlbGxCaXQ6IChyOiBudW1iZXIsIGM6IG51bWJlcikgPT4gdGhpcy5jZWxsc1tyXT8uW2NdPy5iaXQgPz8gMFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBNYXRyaXhNZW1vcnlWYXVsdEdhbWUoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxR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
