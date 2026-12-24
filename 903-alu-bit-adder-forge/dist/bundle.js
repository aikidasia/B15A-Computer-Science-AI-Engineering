(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-RUygvL/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-RUygvL/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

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

  // src/scenes/ForgeScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/aluLogic.ts
  function toSigned8(val) {
    const v = val & 255;
    return v >= 128 ? v - 256 : v;
  }
  function toBinary8(val) {
    return (val & 255).toString(2).padStart(8, "0");
  }
  function computeAlu8(aByte, bByte, subMode, carryLinked, poweredMask) {
    const lanes = [];
    let sumByte = 0;
    let cin = subMode ? 1 : 0;
    for (let i = 0; i < 8; i++) {
      const a = aByte >> i & 1;
      const b = bByte >> i & 1;
      const bEff = subMode ? b ^ 1 : b;
      const laneCin = i === 0 ? cin : carryLinked[i - 1] ? lanes[i - 1].cout : 0;
      const powered = poweredMask[i] !== false;
      const rawSum = a ^ bEff ^ laneCin;
      const rawCout = a & bEff | laneCin & (a ^ bEff);
      const sum = powered ? rawSum : 0;
      const cout = powered ? rawCout : 0;
      if (sum) sumByte |= 1 << i;
      lanes.push({ bit: i, a, b, bEff, cin: laneCin, sum, cout });
    }
    const cIn7 = lanes[7].cin;
    const cOut7 = lanes[7].cout;
    const flags = {
      zero: sumByte === 0,
      negative: (sumByte >> 7 & 1) === 1,
      carry: cOut7 === 1,
      overflow: (cIn7 ^ cOut7) === 1
    };
    return {
      lanes,
      unsignedSum: sumByte,
      signedSum: toSigned8(sumByte),
      signedA: toSigned8(aByte),
      signedB: toSigned8(bByte),
      flags,
      binaryStr: toBinary8(sumByte)
    };
  }

  // src/curriculum.ts
  var GLOSSARY_TERMS = [
    {
      term: "Bit (Binary Digit)",
      definition: "The smallest piece of computer data: either 0 (OFF / low voltage) or 1 (ON / high voltage). Eight bits together form 1 Byte."
    },
    {
      term: "XOR Gate (Exclusive OR)",
      definition: "Outputs 1 only when its two inputs are DIFFERENT (0 & 1, or 1 & 0). Perfect for computing the Sum bit of binary addition!"
    },
    {
      term: "AND Gate",
      definition: "Outputs 1 only when BOTH inputs are 1. Used to detect when 1 + 1 = 2 (binary 10) and generate a Carry bit."
    },
    {
      term: "OR Gate",
      definition: "Outputs 1 if EITHER input (or both) is 1. Combines carry signals inside a Full-Adder."
    },
    {
      term: "Half-Adder",
      definition: "A 2-gate circuit (XOR + AND) that adds two single bits (A and B) to produce a Sum bit and a Carry-Out bit."
    },
    {
      term: "Full-Adder (Carry-In & Carry-Out)",
      definition: "Combines two Half-Adders and an OR gate so it can add A, B, AND a Carry-In (Cin) from the previous column, passing Carry-Out (Cout) to the next."
    },
    {
      term: "8-Bit Ripple-Carry Adder",
      definition: "Eight Full-Adders chained side-by-side. Just like carrying a 1 when adding on paper, each lane passes its Carry-Out to the next lane's Carry-In."
    },
    {
      term: "Two's-Complement",
      definition: "How modern CPUs store negative numbers in binary! Flip all bits of B and add 1 (by setting Cin = 1) to turn addition (A + B) into subtraction (A \u2212 B). Bit 7 represents \u2212128."
    },
    {
      term: "Zero Flag (Z) & Negative Flag (N)",
      definition: "Status lights on an ALU. Zero (Z = 1) lights up when every output bit is 0. Negative (N = 1) lights up when the top sign bit (Bit 7) is 1."
    },
    {
      term: "8-Bit Signed Overflow (V Flag)",
      definition: "Happens when a signed answer goes outside \u2212128 to +127 (like +100 + +50 = +150), wrapping around to a wrong negative number! Real rockets check V so guidance computers never crash."
    },
    {
      term: "Backup Power Rerouting",
      definition: "When electrical interference causes a brownout on part of a circuit board, engineers bridge a backup battery line to stabilize voltage to those logic gates."
    }
  ];
  var CONCEPTS = {
    halfAdder: {
      id: "halfAdder",
      eyebrow: "STAGE 1 \u2022 INTERACTIVE TUTORIAL",
      title: "Welcome to the ALU! Build a Half-Adder",
      body: "Every computer CPU has an Arithmetic Logic Unit (ALU) that does math using simple electrical switches: 0 (OFF) and 1 (ON). A Half-Adder adds two bits (A and B) using just two logic gates: an XOR gate for the Sum, and an AND gate for the Carry.",
      exampleHtml: "<strong>XOR Gate (Sum):</strong> 1 when A &ne; B &nbsp;|&nbsp; <strong>AND Gate (Carry):</strong> 1 when A = 1 AND B = 1<br/>Example: <code>1 + 1 = 10</code> in binary &rarr; <strong>SUM = 0</strong>, <strong>CARRY = 1</strong>.<br/><em>Tip: Drag (or tap) from each glowing copper pin to its matching target pin!</em>",
      ctaLabel: "START GUIDED WIRING"
    },
    fullAdder: {
      id: "fullAdder",
      eyebrow: "STAGE 2 \u2022 MULTI-BIT BUILDING BLOCK",
      title: "Upgrade to a Full-Adder (Carry-In & OR Gate)",
      body: "A Half-Adder can only add two bits. What if the column to your right carried a 1 over? A Full-Adder chains two Half-Adders plus an OR gate so it can add A + B + Carry-In (Cin), producing a Sum and a Carry-Out (Cout).",
      exampleHtml: "<strong>Watch out for short circuits!</strong> Connecting the wrong pin triggers a harmless spark and resets the board so you can retry right away.<br/>Goal: Wire HA1, HA2, and the OR gate, then test <code>1 + 1 + 1 = 11</code> (Sum=1, Cout=1).",
      ctaLabel: "WIRE THE FULL-ADDER"
    },
    ripple8Bit: {
      id: "ripple8Bit",
      eyebrow: "STAGE 3 \u2022 8-BIT ARCHITECTURE",
      title: "Chain an 8-Bit Ripple-Carry Adder",
      body: "Now we zoom out to a full 8-bit ALU! Eight Full-Adder lanes sit side by side, from Bit 0 (value 1) on the right to Bit 7 (value 128) on the left. Chain every lane's Carry-Out (Cout) into the next lane's Carry-In (Cin) so carries ripple across the byte!",
      exampleHtml: "<strong>Bit Values:</strong> <code>128 | 64 | 32 | 16 | 8 | 4 | 2 | 1</code><br/>Once wired, watch a glowing carry pulse ripple from Bit 0 up to Bit 4 when computing rocket booster thrust!",
      ctaLabel: "CHAIN THE 8 BIT-LANES"
    },
    twosComplement: {
      id: "twosComplement",
      eyebrow: "STAGE 4 \u2022 SIGNED MATH & FLAGS",
      title: "Two's-Complement & Zero / Negative Flags",
      body: "How do rockets subtract thrust or measure negative velocity using an Adder? With Two's-Complement! By inverting B's bits and feeding 1 into Bit 0's Carry-In (SUB mode), our Adder computes A \u2212 B. We also wire the Zero (Z) and Negative (N) status flags.",
      exampleHtml: "<strong>Zero Flag (Z):</strong> Lights up when result = <code>00000000</code> (0).<br/><strong>Negative Flag (N):</strong> Lights up when Bit 7 (the &minus;128 sign bit) is <code>1</code>.<br/><em>Telemetry Timer Active: Complete both calculations before the countdown ends!</em>",
      ctaLabel: "WIRE SUB & FLAGS"
    },
    overflowHazard: {
      id: "overflowHazard",
      eyebrow: "STAGE 5 \u2022 FLIGHT SAFETY & POWER GRID",
      title: "8-Bit Overflow Bugs & Power Interference",
      body: "An 8-bit signed number can only hold \u2212128 to +127. If two positive numbers sum above +127 (like 80 + 64 = 144), the answer wraps into a negative number \u2014 an Overflow bug that can crash a rocket! Wire the Overflow (V) detector and watch for flickering power grids.",
      exampleHtml: "<strong>Overflow (V):</strong> Happens when Carry-Into-Bit-7 &ne; Carry-Out-of-Bit-7.<br/><strong>Power Flicker Hazard:</strong> If lanes dim and flicker, drag a wire from the <strong>Backup Battery</strong> to the glowing <strong>PWR-IN</strong> pad!",
      ctaLabel: "DEFEND THE ROCKET ALU"
    },
    orbitalFinale: {
      id: "orbitalFinale",
      eyebrow: "STAGE 6 \u2022 ORBITAL INSERTION FINALE",
      title: "Final Burn: Master 8-Bit ALU Challenge",
      body: "This is it \u2014 Final Orbital Insertion! Repair the damaged carry chain, stabilize any electrical interference with your Backup Battery, catch any overflow surge, and transmit the exact final delta-V telemetry to reach stable orbit!",
      exampleHtml: "<strong>Checklist:</strong> 1) Repair carry traces &rarr; 2) Keep backup power online &rarr; 3) Catch Overflow or transmit exact target telemetry before T-0!",
      ctaLabel: "IGNITE FINAL STAGE"
    }
  };
  var STAGES = [
    {
      index: 1,
      mode: "half-adder",
      name: "Half-Adder Lab",
      rocketStageLabel: "PAD CHECK",
      orbitPercent: 10,
      timeLimitSec: 0,
      concept: CONCEPTS.halfAdder,
      goalSummary: "Wire XOR & AND, test 1+1"
    },
    {
      index: 2,
      mode: "full-adder",
      name: "Full-Adder Core",
      rocketStageLabel: "IGNITION",
      orbitPercent: 28,
      timeLimitSec: 0,
      concept: CONCEPTS.fullAdder,
      goalSummary: "Wire Full-Adder, test 1+1+1"
    },
    {
      index: 3,
      mode: "ripple-8bit",
      name: "8-Bit Ripple-Carry",
      rocketStageLabel: "MAX-Q ASCENT",
      orbitPercent: 48,
      timeLimitSec: 0,
      concept: CONCEPTS.ripple8Bit,
      goalSummary: "Chain 8 lanes, calc 15+1=16"
    },
    {
      index: 4,
      mode: "twos-complement",
      name: "Two's-Complement",
      rocketStageLabel: "BOOSTER SEP",
      orbitPercent: 68,
      timeLimitSec: 120,
      concept: CONCEPTS.twosComplement,
      goalSummary: "Trigger Z=1, then N=1"
    },
    {
      index: 5,
      mode: "overflow-hazard",
      name: "Overflow & Power Grid",
      rocketStageLabel: "LOW ORBIT",
      orbitPercent: 85,
      timeLimitSec: 120,
      concept: CONCEPTS.overflowHazard,
      goalSummary: "Catch Overflow + Safe Burn"
    },
    {
      index: 6,
      mode: "orbital-finale",
      name: "Orbital Insertion",
      rocketStageLabel: "FINAL ORBIT",
      orbitPercent: 100,
      timeLimitSec: 130,
      concept: CONCEPTS.orbitalFinale,
      goalSummary: "Repair ALU + Final Burn"
    }
  ];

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

  // src/audioManager.ts
  var GameAudio = class {
    mgr;
    loaded = false;
    unlocked = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "alu_forge_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async initAndUnlock() {
      if (!this.unlocked) {
        await this.mgr.unlock();
        this.unlocked = true;
      }
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load({
          bgm: "assets/audio/bgm_forge.mp3",
          wire_snap: "assets/audio/wire_snap.wav",
          switch_click: "assets/audio/switch_click.wav",
          pulse_hum: "assets/audio/pulse_hum.wav",
          spark_error: "assets/audio/spark_error.wav",
          chime_success: "assets/audio/chime_success.wav",
          stage_launch: "assets/audio/stage_launch.wav",
          power_flicker: "assets/audio/power_flicker.wav"
        });
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key, opts) {
      if (!this.unlocked || !this.loaded) return;
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var gameAudio = new GameAudio();

  // src/scenes/ForgeScene.ts
  var ForgeScene = class extends import_phaser.default.Scene {
    ui;
    saveData;
    onPersist;
    // Game progression state
    screenState = "title";
    stageIndex = 1;
    phase = "wiring";
    subStep = 0;
    // sub-goals in Stage 4, 5, 6
    score = 0;
    lives = 3;
    paused = false;
    timeLeft = 0;
    elapsed = 0;
    // Board geometry & graphics layers
    bgTile;
    boardGfx;
    wireGfx;
    fxGfx;
    labelPool = [];
    spritePool = [];
    switchTexts = /* @__PURE__ */ new Map();
    sumLedTexts = [];
    boardRect = { x: 40, y: 80, w: 800, h: 520 };
    // Interactive circuit elements for current stage
    pins = [];
    requiredWires = [];
    placedWires = [];
    switches = [];
    chips = [];
    // Bit / switch states
    bitA = 0;
    // Stage 1-2 single bit
    bitB = 0;
    bitCin = 0;
    byteA = 0;
    // Stage 3-6 8-bit values
    byteB = 0;
    subMode = false;
    // Power interference hazard (Stage 5 & 6)
    powerOutageActive = false;
    powerRestored = false;
    outageTimer = 0;
    flickerPhase = 0;
    // Overflow trap state (Stage 5 & 6)
    overflowCaught = false;
    // Pointer drag / tap-to-wire state
    draggingPinId = null;
    dragPointerX = 0;
    dragPointerY = 0;
    selectedPinId = null;
    resetFlashTimer = 0;
    stageAdvanceTimer = 0;
    // Particles
    sparks = [];
    // Cached flags
    currentFlags = {
      zero: true,
      negative: false,
      carry: false,
      overflow: false
    };
    constructor(ui, saveData, onPersist) {
      super({ key: "ForgeScene" });
      this.ui = ui;
      this.saveData = saveData;
      this.onPersist = onPersist;
    }
    preload() {
      this.load.image("pcb_board", "assets/backgrounds/pcb_board.png");
      this.load.image("gate_xor", "assets/sprites/gate_xor.png");
      this.load.image("gate_and", "assets/sprites/gate_and.png");
      this.load.image("gate_or", "assets/sprites/gate_or.png");
      this.load.image("battery_module", "assets/sprites/battery_module.png");
      this.load.image("rocket_craft", "assets/sprites/rocket_craft.png");
    }
    create() {
      this.bgTile = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "pcb_board").setOrigin(0, 0).setTint(13358561).setAlpha(0.75);
      this.boardGfx = this.add.graphics();
      this.wireGfx = this.add.graphics();
      this.fxGfx = this.add.graphics();
      this.updateLayout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.updateLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.setupInput();
      this.loadStage(1, false);
      this.screenState = "title";
    }
    setupInput() {
      this.input.on("pointerdown", (pointer) => {
        if (this.screenState !== "playing" || this.ui.isModalBlocking() || this.resetFlashTimer > 0) {
          return;
        }
        void gameAudio.initAndUnlock();
        const sw = this.hitTestSwitch(pointer.x, pointer.y);
        if (sw) {
          sw.toggle();
          gameAudio.play("switch_click", { volume: 0.7, jitter: 0.06 });
          this.selectedPinId = null;
          this.draggingPinId = null;
          this.onCircuitStateChanged();
          return;
        }
        const pin = this.hitTestPin(pointer.x, pointer.y);
        if (pin) {
          if (this.selectedPinId && this.selectedPinId !== pin.id) {
            this.attemptConnectPins(this.selectedPinId, pin.id);
            this.selectedPinId = null;
            this.draggingPinId = null;
            return;
          }
          this.draggingPinId = pin.id;
          this.selectedPinId = pin.id;
          this.dragPointerX = pointer.x;
          this.dragPointerY = pointer.y;
          gameAudio.play("switch_click", { volume: 0.35, rate: 1.35 });
        } else {
          this.selectedPinId = null;
          this.draggingPinId = null;
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (this.draggingPinId) {
          this.dragPointerX = pointer.x;
          this.dragPointerY = pointer.y;
        }
      });
      this.input.on("pointerup", (pointer) => {
        if (!this.draggingPinId) return;
        const startId = this.draggingPinId;
        this.draggingPinId = null;
        const targetPin = this.hitTestPin(pointer.x, pointer.y);
        if (targetPin && targetPin.id !== startId) {
          this.attemptConnectPins(startId, targetPin.id);
          this.selectedPinId = null;
        }
      });
    }
    startCampaign() {
      this.score = 0;
      this.lives = 3;
      this.screenState = "playing";
      this.loadStage(1, true);
    }
    onConceptClosed() {
      this.syncUi();
    }
    getStageIndex() {
      return this.stageIndex;
    }
    getScore() {
      return this.score;
    }
    setPaused(val) {
      this.paused = val;
    }
    getPublicState() {
      const cfg = this.getCurrentStageConfig();
      return {
        screen: this.screenState,
        score: this.score,
        lives: this.lives,
        stage: this.stageIndex,
        stageName: cfg.name,
        phase: this.phase,
        wiresPlaced: this.placedWires.length,
        wiresRequired: this.requiredWires.length,
        powerOutageActive: this.powerOutageActive,
        flags: { ...this.currentFlags },
        player: {
          x: Math.round(this.boardRect.x + this.boardRect.w * 0.5),
          y: Math.round(this.boardRect.y + this.boardRect.h * 0.5)
        }
      };
    }
    stepSim(seconds) {
      const dt = Math.max(0.016, Math.min(seconds, 5));
      const steps = Math.max(1, Math.round(dt / 0.016));
      const stepDt = dt / steps;
      for (let i = 0; i < steps; i++) {
        this.tickSimulation(stepDt);
      }
      this.redrawAll();
    }
    getCurrentStageConfig() {
      return STAGES[Math.max(0, Math.min(STAGES.length - 1, this.stageIndex - 1))];
    }
    loadStage(index, showConceptModal) {
      this.stageIndex = Math.max(1, Math.min(STAGES.length, index));
      const cfg = this.getCurrentStageConfig();
      this.phase = "wiring";
      this.subStep = 0;
      this.placedWires = [];
      this.draggingPinId = null;
      this.selectedPinId = null;
      this.resetFlashTimer = 0;
      this.stageAdvanceTimer = 0;
      this.timeLeft = cfg.timeLimitSec;
      this.powerOutageActive = false;
      this.powerRestored = false;
      this.outageTimer = 0;
      this.overflowCaught = false;
      this.bitA = 0;
      this.bitB = 0;
      this.bitCin = 0;
      this.byteA = 0;
      this.byteB = 0;
      this.subMode = false;
      this.buildStageBoard(cfg);
      this.rebuildStaticVisuals();
      this.onCircuitStateChanged();
      if (showConceptModal && this.screenState === "playing") {
        this.ui.showConcept(cfg.concept);
      }
    }
    resetCurrentBoard(fromError) {
      if (this.stageAdvanceTimer > 0) return;
      if (fromError) {
        this.placedWires = [];
        this.phase = "wiring";
        this.powerRestored = false;
      } else {
        this.placedWires = [];
        this.phase = "wiring";
        this.powerRestored = false;
        this.ui.showToast("Board wires cleared \u2014 ready to rewire!", "warn", 1600);
      }
      this.draggingPinId = null;
      this.selectedPinId = null;
      this.onCircuitStateChanged();
    }
    buildStageBoard(cfg) {
      this.pins = [];
      this.requiredWires = [];
      this.switches = [];
      this.chips = [];
      if (cfg.mode === "half-adder") {
        this.switches = [
          {
            id: "sw_a",
            label: "INPUT A",
            nx: 0.1,
            ny: 0.3,
            nw: 0.13,
            nh: 0.16,
            getValue: () => this.bitA,
            toggle: () => {
              this.bitA = this.bitA ^ 1;
            },
            colorOn: 3718648
          },
          {
            id: "sw_b",
            label: "INPUT B",
            nx: 0.1,
            ny: 0.68,
            nw: 0.13,
            nh: 0.16,
            getValue: () => this.bitB,
            toggle: () => {
              this.bitB = this.bitB ^ 1;
            },
            colorOn: 3718648
          }
        ];
        this.chips = [
          {
            key: "gate_xor",
            label: "XOR GATE",
            sublabel: "Computes SUM",
            nx: 0.5,
            ny: 0.3,
            nw: 0.22,
            nh: 0.28,
            accent: 3718648
          },
          {
            key: "gate_and",
            label: "AND GATE",
            sublabel: "Computes CARRY",
            nx: 0.5,
            ny: 0.7,
            nw: 0.22,
            nh: 0.28,
            accent: 16096779
          },
          {
            key: "box",
            label: "SUM OUT",
            sublabel: "Bit 0",
            nx: 0.86,
            ny: 0.3,
            nw: 0.15,
            nh: 0.18,
            accent: 3718648
          },
          {
            key: "box",
            label: "CARRY OUT",
            sublabel: "Bit 1 (\xD72)",
            nx: 0.86,
            ny: 0.7,
            nw: 0.15,
            nh: 0.18,
            accent: 16096779
          }
        ];
        this.pins = [
          { id: "in_a", label: "A", nx: 0.19, ny: 0.3, dir: "out" },
          { id: "in_b", label: "B", nx: 0.19, ny: 0.68, dir: "out" },
          { id: "xor_in1", label: "IN1", nx: 0.37, ny: 0.24, dir: "in" },
          { id: "xor_in2", label: "IN2", nx: 0.37, ny: 0.36, dir: "in" },
          { id: "xor_out", label: "OUT", nx: 0.63, ny: 0.3, dir: "out" },
          { id: "and_in1", label: "IN1", nx: 0.37, ny: 0.64, dir: "in" },
          { id: "and_in2", label: "IN2", nx: 0.37, ny: 0.76, dir: "in" },
          { id: "and_out", label: "OUT", nx: 0.63, ny: 0.7, dir: "out" },
          { id: "led_sum", label: "SUM", nx: 0.755, ny: 0.3, dir: "in" },
          { id: "led_carry", label: "CARRY", nx: 0.755, ny: 0.7, dir: "in" }
        ];
        this.requiredWires = [
          { from: "in_a", to: "xor_in1", hint: "Step 1/6: Drag a wire from Input A to XOR Gate IN1." },
          { from: "in_b", to: "xor_in2", hint: "Step 2/6: Drag a wire from Input B to XOR Gate IN2." },
          { from: "in_a", to: "and_in1", hint: "Step 3/6: Connect Input A to AND Gate IN1." },
          { from: "in_b", to: "and_in2", hint: "Step 4/6: Connect Input B to AND Gate IN2." },
          { from: "xor_out", to: "led_sum", hint: "Step 5/6: Connect XOR OUT to the SUM Output LED." },
          { from: "and_out", to: "led_carry", hint: "Step 6/6: Connect AND OUT to the CARRY Output LED." }
        ];
      } else if (cfg.mode === "full-adder") {
        this.switches = [
          {
            id: "sw_a",
            label: "INPUT A",
            nx: 0.09,
            ny: 0.22,
            nw: 0.12,
            nh: 0.15,
            getValue: () => this.bitA,
            toggle: () => {
              this.bitA = this.bitA ^ 1;
            },
            colorOn: 3718648
          },
          {
            id: "sw_b",
            label: "INPUT B",
            nx: 0.09,
            ny: 0.5,
            nw: 0.12,
            nh: 0.15,
            getValue: () => this.bitB,
            toggle: () => {
              this.bitB = this.bitB ^ 1;
            },
            colorOn: 3718648
          },
          {
            id: "sw_cin",
            label: "CARRY-IN",
            nx: 0.09,
            ny: 0.78,
            nw: 0.12,
            nh: 0.15,
            getValue: () => this.bitCin,
            toggle: () => {
              this.bitCin = this.bitCin ^ 1;
            },
            colorOn: 16096779
          }
        ];
        this.chips = [
          {
            key: "box",
            label: "HALF-ADDER 1",
            sublabel: "A + B \u2192 S1, C1",
            nx: 0.31,
            ny: 0.36,
            nw: 0.18,
            nh: 0.28,
            accent: 3718648
          },
          {
            key: "box",
            label: "HALF-ADDER 2",
            sublabel: "S1 + Cin \u2192 SUM, C2",
            nx: 0.61,
            ny: 0.3,
            nw: 0.18,
            nh: 0.26,
            accent: 3718648
          },
          {
            key: "gate_or",
            label: "OR GATE",
            sublabel: "C1 OR C2 \u2192 Cout",
            nx: 0.61,
            ny: 0.72,
            nw: 0.2,
            nh: 0.26,
            accent: 1096065
          },
          {
            key: "box",
            label: "SUM",
            sublabel: "Final Bit",
            nx: 0.89,
            ny: 0.3,
            nw: 0.13,
            nh: 0.17,
            accent: 3718648
          },
          {
            key: "box",
            label: "COUT",
            sublabel: "Next Lane",
            nx: 0.89,
            ny: 0.72,
            nw: 0.13,
            nh: 0.17,
            accent: 16096779
          }
        ];
        this.pins = [
          { id: "cin_out", label: "Cin", nx: 0.17, ny: 0.78, dir: "out" },
          { id: "ha1_s1", label: "S1", nx: 0.41, ny: 0.29, dir: "out" },
          { id: "ha1_c1", label: "C1", nx: 0.41, ny: 0.43, dir: "out" },
          { id: "ha2_ina", label: "InA", nx: 0.51, ny: 0.24, dir: "in" },
          { id: "ha2_inb", label: "InB", nx: 0.51, ny: 0.36, dir: "in" },
          { id: "ha2_sum", label: "Sum", nx: 0.71, ny: 0.24, dir: "out" },
          { id: "ha2_c2", label: "C2", nx: 0.71, ny: 0.36, dir: "out" },
          { id: "or_in1", label: "In1", nx: 0.49, ny: 0.66, dir: "in" },
          { id: "or_in2", label: "In2", nx: 0.49, ny: 0.78, dir: "in" },
          { id: "or_out", label: "Out", nx: 0.73, ny: 0.72, dir: "out" },
          { id: "led_sum", label: "SUM", nx: 0.81, ny: 0.3, dir: "in" },
          { id: "led_cout", label: "COUT", nx: 0.81, ny: 0.72, dir: "in" }
        ];
        this.requiredWires = [
          { from: "ha1_s1", to: "ha2_ina", hint: "Wire Half-Adder 1 Sum (S1) into Half-Adder 2 InA." },
          { from: "cin_out", to: "ha2_inb", hint: "Wire Carry-In (Cin) into Half-Adder 2 InB." },
          { from: "ha1_c1", to: "or_in1", hint: "Wire Half-Adder 1 Carry (C1) into OR Gate In1." },
          { from: "ha2_c2", to: "or_in2", hint: "Wire Half-Adder 2 Carry (C2) into OR Gate In2." },
          { from: "ha2_sum", to: "led_sum", hint: "Wire Half-Adder 2 Sum to the SUM Output LED." },
          { from: "or_out", to: "led_cout", hint: "Wire OR Gate Out to the COUT Output LED." }
        ];
      } else {
        this.build8BitBoard(cfg);
      }
    }
    build8BitBoard(cfg) {
      const leftMargin = cfg.mode === "ripple-8bit" ? 0.14 : 0.2;
      const rightMargin = 0.94;
      const span = rightMargin - leftMargin;
      const step = span / 8;
      for (let bit = 0; bit < 8; bit++) {
        const col = 7 - bit;
        const cx = leftMargin + step * (col + 0.5);
        this.switches.push(
          {
            id: `sw_a_${bit}`,
            label: `A${bit}`,
            nx: cx,
            ny: 0.21,
            nw: step * 0.72,
            nh: 0.11,
            getValue: () => this.byteA >> bit & 1,
            toggle: () => {
              this.byteA ^= 1 << bit;
            },
            colorOn: 3718648
          },
          {
            id: `sw_b_${bit}`,
            label: `B${bit}`,
            nx: cx,
            ny: 0.35,
            nw: step * 0.72,
            nh: 0.11,
            getValue: () => this.byteB >> bit & 1,
            toggle: () => {
              this.byteB ^= 1 << bit;
            },
            colorOn: 3718648
          }
        );
        this.chips.push({
          key: "box",
          label: `FA${bit}`,
          sublabel: bit === 7 && cfg.mode !== "ripple-8bit" ? "-128" : `${1 << bit}`,
          nx: cx,
          ny: 0.57,
          nw: step * 0.68,
          nh: 0.18,
          accent: bit >= 4 ? 3718648 : 14256718
        });
        this.pins.push(
          { id: `b${bit}_cin`, label: "Cin", nx: cx + step * 0.35, ny: 0.57, dir: "in", lane: bit },
          { id: `b${bit}_cout`, label: "Co", nx: cx - step * 0.35, ny: 0.57, dir: "out", lane: bit }
        );
      }
      this.pins.push({ id: "flag_c_in", label: "C", nx: leftMargin - 0.06, ny: 0.57, dir: "in" });
      if (cfg.mode === "ripple-8bit") {
        this.byteA = 15;
        this.byteB = 0;
        for (let bit = 0; bit < 7; bit++) {
          this.requiredWires.push({
            from: `b${bit}_cout`,
            to: `b${bit + 1}_cin`,
            hint: `Chain Carry-Out of Bit ${bit} (Co) to Carry-In of Bit ${bit + 1} (Cin).`
          });
        }
        this.requiredWires.push({
          from: "b7_cout",
          to: "flag_c_in",
          hint: "Connect Bit 7 Carry-Out (Co) to the Carry Flag (C) pin on the left."
        });
      } else if (cfg.mode === "twos-complement") {
        for (let bit = 0; bit < 7; bit++) {
          this.placedWires.push({ from: `b${bit}_cout`, to: `b${bit + 1}_cin` });
        }
        this.placedWires.push({ from: "b7_cout", to: "flag_c_in" });
        this.byteA = 12;
        this.byteB = 8;
        this.subMode = true;
        this.switches.push({
          id: "sw_sub",
          label: "SUB",
          nx: 0.93,
          ny: 0.78,
          nw: 0.1,
          nh: 0.12,
          getValue: () => this.subMode ? 1 : 0,
          toggle: () => {
            this.subMode = !this.subMode;
          },
          colorOn: 16096779
        });
        this.pins.push(
          { id: "sub_out", label: "SUB", nx: 0.87, ny: 0.78, dir: "out" },
          { id: "sign_tap", label: "S7", nx: leftMargin + step * 0.5, ny: 0.82, dir: "out" },
          { id: "flag_n_in", label: "N", nx: 0.08, ny: 0.82, dir: "in" },
          { id: "zero_tap", label: "Z-BUS", nx: leftMargin + step * 2.5, ny: 0.91, dir: "out" },
          { id: "flag_z_in", label: "Z", nx: 0.08, ny: 0.91, dir: "in" }
        );
        this.requiredWires = [
          { from: "sub_out", to: "b0_cin", hint: "Wire SUB control into Bit 0 Cin (adds +1 for Two's-Complement)." },
          { from: "sign_tap", to: "flag_n_in", hint: "Wire Bit 7 Sign Tap (S7) to the Negative Flag (N) pin." },
          { from: "zero_tap", to: "flag_z_in", hint: "Wire Zero Bus (Z-BUS) to the Zero Flag (Z) pin." }
        ];
      } else if (cfg.mode === "overflow-hazard" || cfg.mode === "orbital-finale") {
        const brokenSet = cfg.mode === "orbital-finale" ? /* @__PURE__ */ new Set([2, 5]) : /* @__PURE__ */ new Set();
        for (let bit = 0; bit < 7; bit++) {
          if (!brokenSet.has(bit)) {
            this.placedWires.push({ from: `b${bit}_cout`, to: `b${bit + 1}_cin` });
          } else {
            this.requiredWires.push({
              from: `b${bit}_cout`,
              to: `b${bit + 1}_cin`,
              hint: `Repair damaged carry trace: Bit ${bit} Co \u2192 Bit ${bit + 1} Cin.`
            });
          }
        }
        if (cfg.mode === "overflow-hazard") {
          this.placedWires.push({ from: "b7_cout", to: "flag_c_in" });
          this.byteA = 80;
          this.byteB = 64;
          this.subMode = false;
        } else {
          this.requiredWires.push({
            from: "b7_cout",
            to: "flag_c_in",
            hint: "Reconnect Bit 7 Carry-Out (Co) to Flag C."
          });
          this.byteA = 96;
          this.byteB = 64;
          this.subMode = false;
        }
        this.chips.push(
          {
            key: "gate_xor",
            label: "OVF XOR",
            sublabel: "Cin7 \u2295 Cout7",
            nx: 0.075,
            ny: 0.28,
            nw: 0.125,
            nh: 0.15,
            accent: 15680580
          },
          {
            key: "battery_module",
            label: "BACKUP PWR",
            sublabel: "5V Reserve",
            nx: 0.075,
            ny: 0.78,
            nw: 0.125,
            nh: 0.16,
            accent: 1096065
          }
        );
        this.switches.push({
          id: "sw_sub",
          label: "SUB",
          nx: 0.93,
          ny: 0.87,
          nw: 0.1,
          nh: 0.11,
          getValue: () => this.subMode ? 1 : 0,
          toggle: () => {
            this.subMode = !this.subMode;
          },
          colorOn: 16096779
        });
        this.pins.push(
          { id: "ovf_in1", label: "C6", nx: 0.145, ny: 0.24, dir: "in" },
          { id: "ovf_in2", label: "C7", nx: 0.145, ny: 0.34, dir: "in" },
          { id: "ovf_out", label: "V", nx: 0.075, ny: 0.46, dir: "out" },
          { id: "flag_v_in", label: "OVF", nx: 0.075, ny: 0.59, dir: "in" },
          { id: "pwr_out", label: "5V+", nx: 0.145, ny: 0.78, dir: "power-out" },
          { id: "pwr_in", label: "PWR-IN", nx: leftMargin + step * 2, ny: 0.45, dir: "power-in" }
        );
        if (cfg.mode === "overflow-hazard") {
          this.requiredWires.push(
            { from: "b6_cout", to: "ovf_in1", hint: "Wire Bit 6 Carry-Out (into Bit 7) to OVF XOR pin C6." },
            { from: "b7_cout", to: "ovf_in2", hint: "Wire Bit 7 Carry-Out to OVF XOR pin C7." },
            { from: "ovf_out", to: "flag_v_in", hint: "Wire OVF XOR output (V) to the Overflow Flag (OVF) pin." }
          );
        } else {
          this.placedWires.push(
            { from: "b6_cout", to: "ovf_in1" },
            { from: "b7_cout", to: "ovf_in2" }
          );
          this.requiredWires.push({
            from: "ovf_out",
            to: "flag_v_in",
            hint: "Wire OVF XOR output (V) to the Overflow Flag (OVF) pin."
          });
        }
      }
    }
    isWirePlaced(a, b) {
      return this.placedWires.some(
        (w) => w.from === a && w.to === b || w.from === b && w.to === a
      );
    }
    getNextRequiredWire() {
      if (this.powerOutageActive && !this.powerRestored) {
        return {
          from: "pwr_out",
          to: "pwr_in",
          hint: "POWER SURGE! Drag a wire from Backup Battery (5V+) to the flickering PWR-IN pad!",
          isPower: true
        };
      }
      for (const spec of this.requiredWires) {
        if (!this.isWirePlaced(spec.from, spec.to)) {
          return spec;
        }
      }
      return null;
    }
    attemptConnectPins(idA, idB) {
      if (this.powerOutageActive && !this.powerRestored && (idA === "pwr_out" && idB === "pwr_in" || idA === "pwr_in" && idB === "pwr_out")) {
        this.placedWires.push({ from: "pwr_out", to: "pwr_in", isPower: true });
        this.powerRestored = true;
        this.powerOutageActive = false;
        this.score += 150;
        gameAudio.play("chime_success", { volume: 0.7 });
        const p = this.getPinScreenPos("pwr_in");
        this.spawnSparks(p.x, p.y, 1096065, 22);
        this.ui.showToast("Backup power online! Bits 4\u20137 stabilized (+150 pts)", "success", 2200);
        this.onCircuitStateChanged();
        return;
      }
      if (this.isWirePlaced(idA, idB)) {
        return;
      }
      const match = this.requiredWires.find(
        (spec) => spec.from === idA && spec.to === idB || spec.from === idB && spec.to === idA
      );
      if (match) {
        this.placedWires.push({ from: match.from, to: match.to });
        this.score += 50;
        gameAudio.play("wire_snap", { volume: 0.75, jitter: 0.08 });
        const targetPos = this.getPinScreenPos(match.to);
        this.spawnSparks(targetPos.x, targetPos.y, 3718648, 12);
        this.onCircuitStateChanged();
        return;
      }
      const errPos = this.getPinScreenPos(idB);
      this.spawnSparks(errPos.x, errPos.y, 16096779, 28);
      this.spawnSparks(errPos.x, errPos.y, 15680580, 16);
      gameAudio.play("spark_error", { volume: 0.8 });
      this.ui.showToast("Harmless short-circuit spark! Board reset for instant retry.", "error", 2100);
      this.resetFlashTimer = 0.35;
    }
    getCarryLinkedMask() {
      const mask = [];
      for (let i = 0; i < 7; i++) {
        mask.push(this.isWirePlaced(`b${i}_cout`, `b${i + 1}_cin`));
      }
      return mask;
    }
    getPoweredMask() {
      const upperPowered = !this.powerOutageActive || this.powerRestored;
      return [true, true, true, true, upperPowered, upperPowered, upperPowered, upperPowered];
    }
    onCircuitStateChanged() {
      const cfg = this.getCurrentStageConfig();
      const nextWire = this.getNextRequiredWire();
      if (this.phase === "wiring" && !nextWire) {
        this.phase = "testing";
        gameAudio.play("chime_success", { volume: 0.65 });
        if (cfg.mode === "overflow-hazard" || cfg.mode === "orbital-finale") {
          this.outageTimer = 1.4;
        }
      }
      if (cfg.mode === "half-adder") {
        const sumWired = this.isWirePlaced("in_a", "xor_in1") && this.isWirePlaced("in_b", "xor_in2") && this.isWirePlaced("xor_out", "led_sum");
        const carryWired = this.isWirePlaced("in_a", "and_in1") && this.isWirePlaced("in_b", "and_in2") && this.isWirePlaced("and_out", "led_carry");
        const sum = sumWired ? this.bitA ^ this.bitB : 0;
        const carry = carryWired ? this.bitA & this.bitB : 0;
        this.currentFlags = {
          zero: sum === 0 && carry === 0,
          negative: false,
          carry: carry === 1,
          overflow: false
        };
        if (this.phase === "testing" && this.bitA === 1 && this.bitB === 1) {
          this.completeStage("Half-Adder verified! 1 + 1 = 10 (Sum=0, Carry=1).");
        }
      } else if (cfg.mode === "full-adder") {
        const allWired = this.phase === "testing";
        const total = this.bitA + this.bitB + this.bitCin;
        const sum = allWired ? total & 1 : 0;
        const cout = allWired ? total >> 1 & 1 : 0;
        this.currentFlags = {
          zero: sum === 0 && cout === 0,
          negative: false,
          carry: cout === 1,
          overflow: false
        };
        if (this.phase === "testing" && this.bitA === 1 && this.bitB === 1 && this.bitCin === 1) {
          this.completeStage("Full-Adder verified! 1 + 1 + 1 = 11 (Sum=1, Cout=1).");
        }
      } else {
        const alu = computeAlu8(
          this.byteA,
          this.byteB,
          this.subMode && (cfg.mode === "twos-complement" ? this.isWirePlaced("sub_out", "b0_cin") : true),
          this.getCarryLinkedMask(),
          this.getPoweredMask()
        );
        this.currentFlags = { ...alu.flags };
        if (alu.flags.carry) {
          gameAudio.play("pulse_hum", { volume: 0.35 });
        }
      }
      this.syncUi();
    }
    triggerCatchOverflow() {
      const cfg = this.getCurrentStageConfig();
      if (this.phase !== "testing" || !this.currentFlags.overflow || this.powerOutageActive) return;
      this.overflowCaught = true;
      this.score += 250;
      gameAudio.play("chime_success", { volume: 0.8 });
      this.spawnCelebrationBurst(0.5, 0.5, 24);
      this.ui.showToast("8-Bit Overflow Bug Caught! Rocket guidance protected (+250 pts)", "success", 2600);
      if (cfg.mode === "overflow-hazard") {
        this.subStep = 1;
        this.byteA = 80;
        this.byteB = 64;
      } else if (cfg.mode === "orbital-finale") {
        this.subStep = 1;
        this.byteA = 42;
        this.byteB = 2;
        this.subMode = true;
      }
      this.onCircuitStateChanged();
    }
    triggerSubmitTelemetry() {
      if (this.phase !== "testing") return;
      if (this.powerOutageActive) {
        this.ui.showToast("Power grid unstable! Wire Backup Battery (5V+) to PWR-IN first!", "warn");
        gameAudio.play("power_flicker", { volume: 0.7 });
        return;
      }
      const cfg = this.getCurrentStageConfig();
      const alu = computeAlu8(
        this.byteA,
        this.byteB,
        this.subMode,
        this.getCarryLinkedMask(),
        this.getPoweredMask()
      );
      if (cfg.mode === "ripple-8bit") {
        if (alu.unsignedSum === 16 && this.byteA === 15 && this.byteB === 1) {
          this.completeStage("8-Bit Ripple-Carry verified! 15 + 1 = 16 cascaded across 4 bits!");
        } else {
          this.ui.showToast(`Current output is ${alu.unsignedSum}. Set B0 = 1 so 15 + 1 = 16!`, "warn");
        }
      } else if (cfg.mode === "twos-complement") {
        if (this.subStep === 0) {
          if (this.subMode && alu.flags.zero && this.byteA > 0) {
            this.subStep = 1;
            this.score += 200;
            gameAudio.play("chime_success", { volume: 0.8 });
            this.ui.showToast("Zero Flag (Z=1) verified! Now compute a negative burn (5 \u2212 10 = \u22125).", "success", 2600);
            this.byteA = 5;
            this.byteB = 2;
            this.subMode = true;
            this.onCircuitStateChanged();
          } else {
            this.ui.showToast("Enable SUB and match A = B (flip B2 ON for 12 \u2212 12 = 0) so Z = 1!", "warn");
          }
        } else {
          if (this.subMode && alu.flags.negative && alu.signedSum === -5) {
            this.completeStage("Two's-Complement & Negative Flag (N=1) verified! 5 \u2212 10 = \u22125.");
          } else {
            this.ui.showToast(`Output is ${alu.signedSum}. Set B = 10 (flip B3 ON) for 5 \u2212 10 = \u22125!`, "warn");
          }
        }
      } else if (cfg.mode === "overflow-hazard") {
        if (!this.overflowCaught) {
          this.ui.showToast("Overflow detected (V=1)! Click CATCH OVERFLOW first!", "error");
          return;
        }
        if (!alu.flags.overflow && alu.signedSum > 0 && alu.signedSum <= 127) {
          this.completeStage(`Safe thrust (+${alu.signedSum}) transmitted with V = 0! Rocket enters Low Orbit!`);
        } else {
          this.ui.showToast("Still overflowing! Flip B6 OFF so A + B stays <= +127 (V = 0).", "warn");
        }
      } else if (cfg.mode === "orbital-finale") {
        if (!this.overflowCaught) {
          this.ui.showToast("Catch the incoming overflow spike first!", "error");
          return;
        }
        if (this.subMode && alu.signedSum === 32 && !alu.flags.overflow) {
          this.completeStage("Final Orbital Burn (+32 \u0394v) verified! Rocket achieved Stable Orbit!");
        } else {
          this.ui.showToast(`Current \u0394v is ${alu.signedSum}. Keep SUB=1 and set B=10 (flip B3 ON) for 42 \u2212 10 = +32!`, "warn");
        }
      }
    }
    completeStage(message) {
      if (this.phase === "complete") return;
      this.phase = "complete";
      this.score += 300 + Math.round(this.timeLeft * 2);
      this.onPersist(Math.min(STAGES.length, this.stageIndex + 1), this.score);
      gameAudio.play("stage_launch", { volume: 0.85 });
      gameAudio.play("chime_success", { volume: 0.75 });
      this.ui.showToast(message, "success", 2800);
      this.spawnCelebrationBurst(0.5, 0.5, 48);
      this.stageAdvanceTimer = 2;
      this.syncUi();
    }
    syncUi() {
      const cfg = this.getCurrentStageConfig();
      this.ui.updateTopHud(cfg.index, STAGES.length, cfg.name, this.score);
      this.ui.updateTimer(this.timeLeft, cfg.timeLimitSec > 0 && this.screenState === "playing");
      let aText = String(this.bitA);
      let bText = String(this.bitB);
      let outText = "0";
      let goalText = cfg.goalSummary;
      if (cfg.mode === "half-adder") {
        const sum = this.phase === "testing" ? this.bitA ^ this.bitB : 0;
        const carry = this.phase === "testing" ? this.bitA & this.bitB : 0;
        outText = `S:${sum} C:${carry}`;
      } else if (cfg.mode === "full-adder") {
        aText = `${this.bitA} (Cin:${this.bitCin})`;
        const tot = this.bitA + this.bitB + this.bitCin;
        outText = this.phase === "testing" ? `S:${tot & 1} Co:${tot >> 1 & 1}` : "Wiring...";
      } else {
        const alu = computeAlu8(
          this.byteA,
          this.byteB,
          this.subMode,
          this.getCarryLinkedMask(),
          this.getPoweredMask()
        );
        if (cfg.mode === "ripple-8bit") {
          aText = `${this.byteA} (${toBinary8(this.byteA).slice(4)})`;
          bText = `${this.byteB} (${toBinary8(this.byteB).slice(4)})`;
          outText = `${alu.unsignedSum} (${toBinary8(alu.unsignedSum)})`;
          goalText = this.phase === "wiring" ? "Chain 8 Carry Lines" : "Set B0=1 (15+1=16)";
        } else {
          aText = `${alu.signedA} (${toBinary8(this.byteA)})`;
          bText = `${this.subMode ? "\u2212" : "+"}${alu.signedB}`;
          outText = `${alu.signedSum >= 0 ? "+" : ""}${alu.signedSum}`;
          if (cfg.mode === "twos-complement") {
            goalText = this.subStep === 0 ? "12 \u2212 12 = 0 (Z=1)" : "5 \u2212 10 = \u22125 (N=1)";
          } else if (cfg.mode === "overflow-hazard") {
            goalText = !this.overflowCaught ? "Catch V=1 Overflow" : "Safe Burn (V=0)";
          } else if (cfg.mode === "orbital-finale") {
            goalText = !this.overflowCaught ? "Repair + Catch V=1" : "42 \u2212 10 = +32 \u0394v";
          }
        }
      }
      this.ui.updateTelemetry({
        orbitPercent: this.phase === "complete" ? Math.min(100, cfg.orbitPercent + 10) : cfg.orbitPercent,
        rocketStageLabel: cfg.rocketStageLabel,
        goalText,
        aText,
        bText,
        outText,
        flags: this.currentFlags
      });
      const nextWire = this.getNextRequiredWire();
      if (this.phase === "complete") {
        this.ui.setTooltip("LAUNCH", "Rocket telemetry verified! Advancing to next orbital stage...");
        this.ui.setActionButtons(false, false);
      } else if (nextWire) {
        const doneReq = this.requiredWires.filter((spec) => this.isWirePlaced(spec.from, spec.to)).length;
        const badge = nextWire.isPower ? "POWER ALERT" : `WIRE ${doneReq + 1}/${this.requiredWires.length}`;
        this.ui.setTooltip(badge, nextWire.hint);
        this.ui.setActionButtons(false, false);
      } else {
        if (cfg.mode === "half-adder") {
          this.ui.setTooltip("TEST", "Flip both INPUT A and INPUT B to 1 to watch 1 + 1 = 10 light up CARRY!");
          this.ui.setActionButtons(false, false);
        } else if (cfg.mode === "full-adder") {
          this.ui.setTooltip("TEST", "Set A = 1, B = 1, and CARRY-IN = 1 to verify 1 + 1 + 1 = 11!");
          this.ui.setActionButtons(false, false);
        } else if (cfg.mode === "ripple-8bit") {
          this.ui.setTooltip("RIPPLE", "Tap switch B0 to 1 (15 + 1 = 16), watch the carry ripple, then TRANSMIT!");
          this.ui.setActionButtons(false, true, "TRANSMIT TELEMETRY");
        } else if (cfg.mode === "twos-complement") {
          const txt = this.subStep === 0 ? "Goal 1: Keep SUB=1 and tap B2 to 1 (12 \u2212 12 = 0) so Zero Flag Z lights up, then TRANSMIT!" : "Goal 2: Keep SUB=1 and tap B3 to 1 (5 \u2212 10 = \u22125) so Negative Flag N lights up, then TRANSMIT!";
          this.ui.setTooltip("FLAGS", txt);
          this.ui.setActionButtons(false, true, "TRANSMIT TELEMETRY");
        } else if (cfg.mode === "overflow-hazard") {
          if (!this.overflowCaught) {
            this.ui.setTooltip("OVERFLOW", "80 + 64 = 144 overflowed to \u2212112 (Flag V = 1)! Click CATCH OVERFLOW!");
            this.ui.setActionButtons(true, false);
          } else {
            this.ui.setTooltip("SAFE BURN", "Flip B6 OFF (0) so thrust stays <= +127 with V = 0, then TRANSMIT!");
            this.ui.setActionButtons(false, true, "TRANSMIT SAFE BURN");
          }
        } else if (cfg.mode === "orbital-finale") {
          if (!this.overflowCaught) {
            this.ui.setTooltip("OVERFLOW", "96 + 64 triggered an 8-bit Overflow (V = 1)! Click CATCH OVERFLOW!");
            this.ui.setActionButtons(true, false);
          } else {
            this.ui.setTooltip("FINAL BURN", "Keep SUB=1 and tap B3 to 1 (42 \u2212 10 = +32 \u0394v), then TRANSMIT!");
            this.ui.setActionButtons(false, true, "LAUNCH TO ORBIT");
          }
        }
      }
    }
    updateLayout(width, height) {
      if (this.bgTile) {
        this.bgTile.setSize(width, height);
      }
      const isPortraitCompact = width <= 640;
      const isNarrow = width <= 900;
      const topSafe = isPortraitCompact ? 196 : 72;
      const bottomSafe = 74;
      const rightSafe = isPortraitCompact ? 16 : isNarrow ? 216 : 258;
      const leftSafe = 16;
      this.boardRect = {
        x: leftSafe,
        y: topSafe,
        w: Math.max(240, width - leftSafe - rightSafe),
        h: Math.max(220, height - topSafe - bottomSafe)
      };
      this.rebuildStaticVisuals();
      this.redrawAll();
    }
    toScreen(nx, ny) {
      return {
        x: this.boardRect.x + nx * this.boardRect.w,
        y: this.boardRect.y + ny * this.boardRect.h
      };
    }
    getPinScreenPos(pinId) {
      const pin = this.pins.find((p) => p.id === pinId);
      if (!pin) return { x: this.boardRect.x, y: this.boardRect.y };
      return this.toScreen(pin.nx, pin.ny);
    }
    hitTestPin(px, py) {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hitR = isCoarse ? 30 : 24;
      let best = null;
      let bestDist = hitR;
      for (const pin of this.pins) {
        const pos = this.getPinScreenPos(pin.id);
        const d = Math.hypot(px - pos.x, py - pos.y);
        if (d < bestDist) {
          bestDist = d;
          best = pin;
        }
      }
      return best;
    }
    hitTestSwitch(px, py) {
      for (const sw of this.switches) {
        const c = this.toScreen(sw.nx, sw.ny);
        const hw = Math.max(22, sw.nw * this.boardRect.w * 0.5);
        const hh = Math.max(20, sw.nh * this.boardRect.h * 0.5);
        if (px >= c.x - hw && px <= c.x + hw && py >= c.y - hh && py <= c.y + hh) {
          return sw;
        }
      }
      return null;
    }
    rebuildStaticVisuals() {
      for (const img of this.spritePool) img.destroy();
      this.spritePool = [];
      for (const txt of this.labelPool) txt.destroy();
      this.labelPool = [];
      for (const txt of this.switchTexts.values()) txt.destroy();
      this.switchTexts.clear();
      for (const txt of this.sumLedTexts) txt.destroy();
      this.sumLedTexts = [];
      const cfg = this.getCurrentStageConfig();
      const isCompact = this.boardRect.w < 540;
      for (const sw of this.switches) {
        const c = this.toScreen(sw.nx, sw.ny);
        const isSingleBitStage = cfg.mode === "half-adder" || cfg.mode === "full-adder";
        if (isSingleBitStage) {
          const title = this.add.text(c.x, c.y - Math.max(20, sw.nh * this.boardRect.h * 0.5) - 6, sw.label, {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: isCompact ? "11px" : "13px",
            color: "#94a3b8"
          }).setOrigin(0.5, 1).setDepth(6);
          this.labelPool.push(title);
        }
        const valTxt = this.add.text(c.x, c.y, sw.id === "sw_sub" ? "ADD" : "0", {
          fontFamily: "SpaceMono, monospace",
          fontSize: isSingleBitStage ? isCompact ? "18px" : "22px" : isCompact ? "12px" : "15px",
          color: "#f8fafc",
          stroke: "#08101c",
          strokeThickness: 3
        }).setOrigin(0.5).setDepth(7);
        this.switchTexts.set(sw.id, valTxt);
      }
      if (cfg.mode !== "half-adder" && cfg.mode !== "full-adder") {
        const leftMargin = cfg.mode === "ripple-8bit" ? 0.14 : 0.2;
        const step = (0.94 - leftMargin) / 8;
        for (let bit = 0; bit < 8; bit++) {
          const col = 7 - bit;
          const cx = this.boardRect.x + (leftMargin + step * (col + 0.5)) * this.boardRect.w;
          const cy = this.boardRect.y + 0.75 * this.boardRect.h;
          const t = this.add.text(cx, cy, "0", {
            fontFamily: "SpaceMono, monospace",
            fontSize: isCompact ? "11px" : "13px",
            color: "#e2e8f0"
          }).setOrigin(0.5).setDepth(7);
          this.sumLedTexts[bit] = t;
        }
      }
      for (const chip of this.chips) {
        const pos = this.toScreen(chip.nx, chip.ny);
        const cw = chip.nw * this.boardRect.w;
        const ch = chip.nh * this.boardRect.h;
        if (chip.key !== "box" && this.textures.exists(chip.key)) {
          const img = this.add.image(pos.x, pos.y, chip.key);
          const scale = Math.min(cw * 0.96 / img.width, ch * 0.96 / img.height);
          img.setScale(scale).setDepth(3);
          this.spritePool.push(img);
          const lbl = this.add.text(pos.x, pos.y + ch * 0.54, chip.label, {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: isCompact ? "11px" : "13px",
            color: "#e2e8f0",
            stroke: "#08101c",
            strokeThickness: 3
          }).setOrigin(0.5, 0).setDepth(6);
          this.labelPool.push(lbl);
        } else {
          const lbl = this.add.text(pos.x, pos.y - (chip.sublabel ? 7 : 0), chip.label, {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: isCompact ? "11px" : "13px",
            color: "#f1f5f9"
          }).setOrigin(0.5).setDepth(6);
          this.labelPool.push(lbl);
          if (chip.sublabel) {
            const sub = this.add.text(pos.x, pos.y + 10, chip.sublabel, {
              fontFamily: "SpaceMono, monospace",
              fontSize: isCompact ? "9px" : "10px",
              color: "#94a3b8"
            }).setOrigin(0.5).setDepth(6);
            this.labelPool.push(sub);
          }
        }
      }
      if (cfg.mode !== "half-adder" && cfg.mode !== "full-adder") {
        const leftMargin = cfg.mode === "ripple-8bit" ? 0.14 : 0.2;
        const step = (0.94 - leftMargin) / 8;
        for (let bit = 0; bit < 8; bit++) {
          const col = 7 - bit;
          const cx = this.boardRect.x + (leftMargin + step * (col + 0.5)) * this.boardRect.w;
          const hdr = this.add.text(cx, this.boardRect.y + 0.09 * this.boardRect.h, `B${bit}`, {
            fontFamily: "SpaceMono, monospace",
            fontSize: isCompact ? "11px" : "13px",
            color: "#f5b942"
          }).setOrigin(0.5).setDepth(6);
          this.labelPool.push(hdr);
        }
        const rowX = this.boardRect.x + (leftMargin - 0.012) * this.boardRect.w;
        const rows = [
          { y: 0.21, text: "A" },
          { y: 0.35, text: "B" },
          { y: 0.75, text: "S" }
        ];
        for (const r of rows) {
          const t = this.add.text(rowX, this.boardRect.y + r.y * this.boardRect.h, r.text, {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: isCompact ? "12px" : "14px",
            color: "#7dd3fc"
          }).setOrigin(0.5).setDepth(6);
          this.labelPool.push(t);
        }
      }
      for (const pin of this.pins) {
        const pos = this.getPinScreenPos(pin.id);
        const t = this.add.text(pos.x, pos.y - 17, pin.label, {
          fontFamily: "SpaceMono, monospace",
          fontSize: isCompact ? "9px" : "10px",
          color: pin.dir === "power-out" || pin.dir === "power-in" ? "#34d399" : "#cbd5e1",
          stroke: "#08101c",
          strokeThickness: 3
        }).setOrigin(0.5, 1).setDepth(7);
        this.labelPool.push(t);
      }
      this.bgTile.setDepth(0);
      this.boardGfx.setDepth(2);
      this.wireGfx.setDepth(4);
      this.fxGfx.setDepth(8);
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 180;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          color,
          size: 2.5 + Math.random() * 3
        });
      }
    }
    spawnCelebrationBurst(nx, ny, count) {
      const pos = this.toScreen(nx, ny);
      const palette = [3718648, 16103746, 1096065, 8246268];
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.4;
        const spd = 110 + Math.random() * 260;
        this.sparks.push({
          x: pos.x + (Math.random() - 0.5) * 120,
          y: pos.y + (Math.random() - 0.5) * 60,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.8 + Math.random() * 0.7,
          maxLife: 1.5,
          color: palette[i % palette.length],
          size: 3 + Math.random() * 4
        });
      }
    }
    isWireHigh(wire) {
      if (wire.isPower) return true;
      const cfg = this.getCurrentStageConfig();
      if (cfg.mode === "half-adder") {
        if (wire.from === "in_a") return this.bitA === 1;
        if (wire.from === "in_b") return this.bitB === 1;
        if (wire.from === "xor_out") return (this.bitA ^ this.bitB) === 1;
        if (wire.from === "and_out") return (this.bitA & this.bitB) === 1;
        return false;
      }
      if (cfg.mode === "full-adder") {
        const s1 = this.bitA ^ this.bitB;
        const c1 = this.bitA & this.bitB;
        const sum = s1 ^ this.bitCin;
        const c2 = s1 & this.bitCin;
        const cout = c1 | c2;
        if (wire.from === "ha1_s1") return s1 === 1;
        if (wire.from === "ha1_c1") return c1 === 1;
        if (wire.from === "cin_out") return this.bitCin === 1;
        if (wire.from === "ha2_sum") return sum === 1;
        if (wire.from === "ha2_c2") return c2 === 1;
        if (wire.from === "or_out") return cout === 1;
        return false;
      }
      const alu = computeAlu8(
        this.byteA,
        this.byteB,
        this.subMode,
        this.getCarryLinkedMask(),
        this.getPoweredMask()
      );
      const m = /^b(\d)_cout$/.exec(wire.from);
      if (m) {
        const bit = Number(m[1]);
        return alu.lanes[bit]?.cout === 1;
      }
      if (wire.from === "sub_out") return this.subMode;
      if (wire.from === "sign_tap") return alu.flags.negative;
      if (wire.from === "zero_tap") return alu.flags.zero;
      if (wire.from === "ovf_out") return alu.flags.overflow;
      return false;
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.tickSimulation(dt);
      this.redrawAll();
    }
    tickSimulation(dt) {
      if (this.paused) return;
      this.elapsed += dt;
      this.flickerPhase += dt * 18;
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 220 * dt;
        sp.life -= dt;
        if (sp.life <= 0) {
          this.sparks.splice(i, 1);
        }
      }
      if (this.screenState !== "playing") return;
      if (this.resetFlashTimer > 0) {
        this.resetFlashTimer -= dt;
        if (this.resetFlashTimer <= 0) {
          this.resetFlashTimer = 0;
          this.resetCurrentBoard(true);
        }
      }
      if (this.stageAdvanceTimer > 0) {
        this.stageAdvanceTimer -= dt;
        if (this.stageAdvanceTimer <= 0) {
          this.stageAdvanceTimer = 0;
          if (this.stageIndex < STAGES.length) {
            this.loadStage(this.stageIndex + 1, true);
          } else {
            this.screenState = "gameover";
            this.ui.showVictory(this.score, this.saveData.highScore, true);
          }
        }
        return;
      }
      if (this.ui.isModalBlocking()) return;
      if (this.outageTimer > 0 && !this.powerOutageActive && !this.powerRestored) {
        this.outageTimer -= dt;
        if (this.outageTimer <= 0) {
          this.powerOutageActive = true;
          gameAudio.play("power_flicker", { volume: 0.85 });
          this.ui.showToast("ELECTRICAL INTERFERENCE! Bits 4\u20137 losing power \u2014 wire Backup Battery!", "warn", 3200);
          this.onCircuitStateChanged();
        }
      }
      const cfg = this.getCurrentStageConfig();
      if (cfg.timeLimitSec > 0 && this.phase !== "complete") {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        this.ui.updateTimer(this.timeLeft, true);
        if (this.timeLeft <= 0) {
          this.screenState = "gameover";
          gameAudio.play("spark_error", { volume: 0.8 });
          this.ui.showVictory(this.score, this.saveData.highScore, false);
        }
      }
    }
    redrawAll() {
      this.boardGfx.clear();
      this.wireGfx.clear();
      this.fxGfx.clear();
      const r = this.boardRect;
      this.boardGfx.fillStyle(791584, 0.86);
      this.boardGfx.fillRoundedRect(r.x, r.y, r.w, r.h, 14);
      this.boardGfx.lineStyle(2, this.resetFlashTimer > 0 ? 15680580 : 14256718, 0.65);
      this.boardGfx.strokeRoundedRect(r.x, r.y, r.w, r.h, 14);
      const corners = [
        [r.x + 14, r.y + 14],
        [r.x + r.w - 14, r.y + 14],
        [r.x + 14, r.y + r.h - 14],
        [r.x + r.w - 14, r.y + r.h - 14]
      ];
      for (const [cx, cy] of corners) {
        this.boardGfx.fillStyle(14256718, 0.6);
        this.boardGfx.fillCircle(cx, cy, 5);
        this.boardGfx.fillStyle(725274, 1);
        this.boardGfx.fillCircle(cx, cy, 2.2);
      }
      const cfg = this.getCurrentStageConfig();
      const alu8 = cfg.mode !== "half-adder" && cfg.mode !== "full-adder" ? computeAlu8(this.byteA, this.byteB, this.subMode, this.getCarryLinkedMask(), this.getPoweredMask()) : null;
      for (const chip of this.chips) {
        if (chip.key !== "box") continue;
        const pos = this.toScreen(chip.nx, chip.ny);
        const cw = chip.nw * r.w;
        const ch = chip.nh * r.h;
        let alpha = 1;
        if (this.powerOutageActive && !this.powerRestored && /^FA[4-7]$/.test(chip.label)) {
          alpha = 0.25 + 0.25 * Math.abs(Math.sin(this.flickerPhase));
        }
        let lit = false;
        if (cfg.mode === "half-adder" && this.phase === "testing") {
          if (chip.label === "SUM OUT") lit = (this.bitA ^ this.bitB) === 1;
          if (chip.label === "CARRY OUT") lit = (this.bitA & this.bitB) === 1;
        } else if (cfg.mode === "full-adder" && this.phase === "testing") {
          const tot = this.bitA + this.bitB + this.bitCin;
          if (chip.label === "SUM") lit = (tot & 1) === 1;
          if (chip.label === "COUT") lit = (tot >> 1 & 1) === 1;
        }
        this.boardGfx.fillStyle(lit ? chip.accent : 1318962, lit ? 0.28 : 0.92 * alpha);
        this.boardGfx.fillRoundedRect(pos.x - cw * 0.5, pos.y - ch * 0.5, cw, ch, 8);
        this.boardGfx.lineStyle(lit ? 2.5 : 1.5, chip.accent, (lit ? 1 : 0.55) * alpha);
        this.boardGfx.strokeRoundedRect(pos.x - cw * 0.5, pos.y - ch * 0.5, cw, ch, 8);
      }
      if (alu8) {
        const leftMargin = cfg.mode === "ripple-8bit" ? 0.14 : 0.2;
        const step = (0.94 - leftMargin) / 8;
        for (let bit = 0; bit < 8; bit++) {
          const col = 7 - bit;
          const cx = r.x + (leftMargin + step * (col + 0.5)) * r.w;
          const cy = r.y + 0.75 * r.h;
          const isHigh = alu8.lanes[bit].sum === 1;
          const dimmed = this.powerOutageActive && !this.powerRestored && bit >= 4;
          this.boardGfx.lineStyle(1.5, isHigh ? 3718648 : 3359061, dimmed ? 0.2 : 0.7);
          this.boardGfx.lineBetween(cx, r.y + 0.26 * r.h, cx, cy - 12);
          this.boardGfx.fillStyle(isHigh ? 3718648 : 1976635, dimmed ? 0.25 : 1);
          this.boardGfx.fillCircle(cx, cy, 13);
          this.boardGfx.lineStyle(2, isHigh ? 8246268 : 4674921, dimmed ? 0.3 : 1);
          this.boardGfx.strokeCircle(cx, cy, 13);
          const ledTxt = this.sumLedTexts[bit];
          if (ledTxt) {
            ledTxt.setText(isHigh ? "1" : "0");
            ledTxt.setColor(isHigh ? "#06101c" : "#94a3b8");
            ledTxt.setAlpha(dimmed ? 0.3 : 1);
          }
        }
        if (this.powerOutageActive && !this.powerRestored) {
          const zoneX = r.x + leftMargin * r.w;
          const zoneW = step * 4 * r.w;
          const pulse = 0.15 + 0.12 * Math.abs(Math.sin(this.flickerPhase));
          this.boardGfx.fillStyle(16096779, pulse);
          this.boardGfx.fillRoundedRect(zoneX, r.y + 0.44 * r.h, zoneW, 0.36 * r.h, 8);
          this.boardGfx.lineStyle(2, 16096779, 0.75);
          this.boardGfx.strokeRoundedRect(zoneX, r.y + 0.44 * r.h, zoneW, 0.36 * r.h, 8);
        }
      }
      for (const sw of this.switches) {
        const c = this.toScreen(sw.nx, sw.ny);
        const w = Math.max(36, sw.nw * r.w);
        const h = Math.max(30, sw.nh * r.h);
        const val = sw.getValue();
        this.boardGfx.fillStyle(val ? sw.colorOn : 1450548, val ? 0.28 : 0.95);
        this.boardGfx.fillRoundedRect(c.x - w * 0.5, c.y - h * 0.5, w, h, 7);
        this.boardGfx.lineStyle(2, val ? sw.colorOn : 6583435, 0.9);
        this.boardGfx.strokeRoundedRect(c.x - w * 0.5, c.y - h * 0.5, w, h, 7);
        const swTxt = this.switchTexts.get(sw.id);
        if (swTxt) {
          swTxt.setText(sw.id === "sw_sub" ? val ? "SUB" : "ADD" : String(val));
          swTxt.setColor(val ? "#ffffff" : "#94a3b8");
        }
      }
      const nextWire = this.getNextRequiredWire();
      if (nextWire && this.screenState === "playing") {
        const p1 = this.getPinScreenPos(nextWire.from);
        const p2 = this.getPinScreenPos(nextWire.to);
        const pulseAlpha = 0.35 + 0.35 * Math.sin(this.elapsed * 5);
        const guideColor = nextWire.isPower ? 1096065 : 16103746;
        this.drawMiteredTrace(this.wireGfx, p1.x, p1.y, p2.x, p2.y, guideColor, 2.5, pulseAlpha);
        const ringR = 13 + 4 * Math.sin(this.elapsed * 6);
        this.fxGfx.lineStyle(2.5, guideColor, 0.9);
        this.fxGfx.strokeCircle(p1.x, p1.y, ringR);
        this.fxGfx.strokeCircle(p2.x, p2.y, ringR);
      }
      for (const wire of this.placedWires) {
        const p1 = this.getPinScreenPos(wire.from);
        const p2 = this.getPinScreenPos(wire.to);
        const isHigh = this.isWireHigh(wire);
        const isCarry = wire.from.includes("cout") || wire.from.includes("and") || wire.from.includes("c1") || wire.from.includes("c2") || wire.from.includes("or");
        const activeColor = wire.isPower ? 1096065 : isCarry ? 16096779 : 3718648;
        const baseColor = wire.isPower ? 1096065 : isHigh ? activeColor : 14256718;
        this.drawMiteredTrace(this.wireGfx, p1.x, p1.y, p2.x, p2.y, baseColor, isHigh ? 4.5 : 3, isHigh ? 0.95 : 0.72);
        if (isHigh) {
          const t = this.elapsed * 1.15 % 1;
          const pt = this.sampleMiteredTrace(p1.x, p1.y, p2.x, p2.y, t);
          this.fxGfx.fillStyle(activeColor, 0.35);
          this.fxGfx.fillCircle(pt.x, pt.y, 9);
          this.fxGfx.fillStyle(16777215, 0.95);
          this.fxGfx.fillCircle(pt.x, pt.y, 4);
        }
      }
      if (this.draggingPinId) {
        const p1 = this.getPinScreenPos(this.draggingPinId);
        this.drawMiteredTrace(
          this.wireGfx,
          p1.x,
          p1.y,
          this.dragPointerX,
          this.dragPointerY,
          8246268,
          3.5,
          0.95
        );
      }
      for (const pin of this.pins) {
        const pos = this.getPinScreenPos(pin.id);
        const isSelected = this.selectedPinId === pin.id;
        const isPower = pin.dir === "power-out" || pin.dir === "power-in";
        const padColor = isPower ? 1096065 : isSelected ? 3718648 : 16103746;
        this.wireGfx.fillStyle(725274, 1);
        this.wireGfx.fillCircle(pos.x, pos.y, 9);
        this.wireGfx.lineStyle(3, padColor, 1);
        this.wireGfx.strokeCircle(pos.x, pos.y, 8);
        this.wireGfx.fillStyle(padColor, isSelected ? 1 : 0.75);
        this.wireGfx.fillCircle(pos.x, pos.y, 3.5);
      }
      for (const sp of this.sparks) {
        const alpha = Math.max(0, sp.life / sp.maxLife);
        this.fxGfx.fillStyle(sp.color, alpha);
        this.fxGfx.fillCircle(sp.x, sp.y, sp.size * alpha);
      }
    }
    drawMiteredTrace(gfx, x1, y1, x2, y2, color, thickness, alpha) {
      const midX = (x1 + x2) * 0.5;
      gfx.lineStyle(thickness, color, alpha);
      gfx.beginPath();
      gfx.moveTo(x1, y1);
      gfx.lineTo(midX, y1);
      gfx.lineTo(midX, y2);
      gfx.lineTo(x2, y2);
      gfx.strokePath();
    }
    sampleMiteredTrace(x1, y1, x2, y2, t) {
      const midX = (x1 + x2) * 0.5;
      const s1 = Math.abs(midX - x1);
      const s2 = Math.abs(y2 - y1);
      const s3 = Math.abs(x2 - midX);
      const total = Math.max(1, s1 + s2 + s3);
      let d = t * total;
      if (d <= s1) {
        const f2 = s1 > 0 ? d / s1 : 0;
        return { x: x1 + (midX - x1) * f2, y: y1 };
      }
      d -= s1;
      if (d <= s2) {
        const f2 = s2 > 0 ? d / s2 : 0;
        return { x: midX, y: y1 + (y2 - y1) * f2 };
      }
      d -= s2;
      const f = s3 > 0 ? d / s3 : 0;
      return { x: midX + (x2 - midX) * f, y: y2 };
    }
  };

  // src/uiController.ts
  var UiController = class {
    callbacks;
    toastTimer = null;
    conceptOpen = false;
    // Cached DOM refs
    uiLayer = document.getElementById("ui-layer");
    titleOverlay = document.getElementById("title-overlay");
    titleSaveNote = document.getElementById("title-save-note");
    btnStart = document.getElementById("btn-start");
    hudStage = document.getElementById("hud-stage");
    hudStageName = document.getElementById("hud-stage-name");
    hudScore = document.getElementById("hud-score");
    timerPill = document.getElementById("timer-pill");
    hudTimer = document.getElementById("hud-timer");
    btnGlossary = document.getElementById("btn-glossary");
    btnReset = document.getElementById("btn-reset");
    btnMute = document.getElementById("btn-mute");
    telemetryOrbitPct = document.getElementById("telemetry-orbit-pct");
    rocketAltFill = document.getElementById("rocket-alt-fill");
    rocketStageTag = document.getElementById("rocket-stage-tag");
    rocketImg = document.getElementById("rocket-sprite-img");
    telGoal = document.getElementById("tel-goal");
    telA = document.getElementById("tel-a");
    telB = document.getElementById("tel-b");
    telOut = document.getElementById("tel-out");
    flagZ = document.getElementById("flag-z");
    flagN = document.getElementById("flag-n");
    flagC = document.getElementById("flag-c");
    flagV = document.getElementById("flag-v");
    tooltipStep = document.getElementById("tooltip-step");
    tooltipText = document.getElementById("tooltip-text");
    btnCatchOvf = document.getElementById("btn-catch-ovf");
    btnSubmitCalc = document.getElementById("btn-submit-calc");
    conceptModal = document.getElementById("concept-modal");
    conceptEyebrow = document.getElementById("concept-eyebrow");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptBox = document.getElementById("concept-box");
    btnConceptOk = document.getElementById("btn-concept-ok");
    glossaryModal = document.getElementById("glossary-modal");
    glossaryList = document.getElementById("glossary-list");
    btnGlossaryClose = document.getElementById("btn-glossary-close");
    victoryModal = document.getElementById("victory-modal");
    victoryEyebrow = document.getElementById("victory-eyebrow");
    victoryTitle = document.getElementById("victory-title");
    victoryBody = document.getElementById("victory-body");
    victoryStats = document.getElementById("victory-stats");
    btnVictoryNext = document.getElementById("btn-victory-next");
    toastBanner = document.getElementById("toast-banner");
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.populateGlossary();
      this.bindEvents();
    }
    populateGlossary() {
      this.glossaryList.innerHTML = GLOSSARY_TERMS.map(
        (item) => `
        <div class="glossary-item">
          <div class="glossary-term">${item.term}</div>
          <div class="glossary-def">${item.definition}</div>
        </div>
      `
      ).join("");
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.callbacks.onStart();
      });
      this.btnReset.addEventListener("click", () => {
        this.callbacks.onResetBoard();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMuteLabel(muted);
      });
      this.btnGlossary.addEventListener("click", () => {
        this.glossaryModal.classList.remove("hidden");
      });
      this.btnGlossaryClose.addEventListener("click", () => {
        this.glossaryModal.classList.add("hidden");
      });
      this.btnConceptOk.addEventListener("click", () => {
        this.hideConcept();
        this.callbacks.onConceptDismiss();
      });
      this.btnCatchOvf.addEventListener("click", () => {
        this.callbacks.onCatchOverflow();
      });
      this.btnSubmitCalc.addEventListener("click", () => {
        this.callbacks.onSubmitTelemetry();
      });
      this.btnVictoryNext.addEventListener("click", () => {
        this.victoryModal.classList.add("hidden");
        this.callbacks.onReplayAll();
      });
      window.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          if (!this.titleOverlay.classList.contains("hidden")) {
            ev.preventDefault();
            this.callbacks.onStart();
          } else if (this.conceptOpen) {
            ev.preventDefault();
            this.hideConcept();
            this.callbacks.onConceptDismiss();
          }
        } else if (ev.key === "Escape") {
          this.glossaryModal.classList.add("hidden");
        }
      });
    }
    setSaveNote(highestStage, highScore) {
      if (highestStage > 1 || highScore > 0) {
        this.titleSaveNote.textContent = `BEST RECORD: STAGE ${highestStage}/6 \u2022 HIGH SCORE ${highScore}`;
        this.titleSaveNote.style.display = "block";
      }
    }
    setMuteLabel(muted) {
      this.btnMute.textContent = muted ? "Muted" : "SFX On";
    }
    hideTitle() {
      this.titleOverlay.classList.add("hidden");
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
    }
    showConcept(card) {
      this.conceptOpen = true;
      this.conceptEyebrow.textContent = card.eyebrow;
      this.conceptTitle.textContent = card.title;
      this.conceptBody.textContent = card.body;
      this.conceptBox.innerHTML = card.exampleHtml;
      this.btnConceptOk.textContent = card.ctaLabel ?? "GOT IT \u2014 WIRE IT UP";
      this.conceptModal.classList.remove("hidden");
    }
    hideConcept() {
      this.conceptOpen = false;
      this.conceptModal.classList.add("hidden");
    }
    isModalBlocking() {
      return !this.titleOverlay.classList.contains("hidden") || this.conceptOpen || !this.glossaryModal.classList.contains("hidden") || !this.victoryModal.classList.contains("hidden");
    }
    updateTopHud(stage, totalStages, stageName, score) {
      this.hudStage.textContent = `${stage}/${totalStages}`;
      this.hudStageName.textContent = stageName;
      this.hudScore.textContent = String(score);
    }
    updateTimer(secondsLeft, visible) {
      this.timerPill.style.display = visible ? "flex" : "none";
      if (!visible) return;
      const s = Math.max(0, Math.ceil(secondsLeft));
      this.hudTimer.textContent = `${s}s`;
      this.hudTimer.className = "hud-val " + (s <= 15 ? "danger" : s <= 35 ? "amber" : "emerald");
    }
    updateTelemetry(opts) {
      this.telemetryOrbitPct.textContent = `${opts.orbitPercent}%`;
      this.rocketAltFill.style.height = `${Math.max(8, Math.min(100, opts.orbitPercent))}%`;
      this.rocketStageTag.textContent = opts.rocketStageLabel;
      const liftPx = Math.round(opts.orbitPercent / 100 * 42);
      this.rocketImg.style.transform = `translateY(-${liftPx}px)`;
      this.telGoal.textContent = opts.goalText;
      this.telA.textContent = opts.aText;
      this.telB.textContent = opts.bText;
      this.telOut.textContent = opts.outText;
      this.flagZ.className = "flag-led" + (opts.flags.zero ? " active" : "");
      this.flagN.className = "flag-led" + (opts.flags.negative ? " active amber" : "");
      this.flagC.className = "flag-led" + (opts.flags.carry ? " active amber" : "");
      this.flagV.className = "flag-led" + (opts.flags.overflow ? " active warn" : "");
    }
    setTooltip(badge, text) {
      this.tooltipStep.textContent = badge;
      this.tooltipText.textContent = text;
    }
    setActionButtons(showCatchOverflow, showSubmit, submitLabel = "TRANSMIT TELEMETRY") {
      this.btnCatchOvf.style.display = showCatchOverflow ? "inline-flex" : "none";
      this.btnSubmitCalc.style.display = showSubmit ? "inline-flex" : "none";
      this.btnSubmitCalc.textContent = submitLabel;
    }
    showToast(message, kind = "error", durationMs = 2400) {
      this.toastBanner.textContent = message;
      this.toastBanner.className = "show " + (kind === "error" ? "" : kind);
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.className = "";
        this.toastTimer = null;
      }, durationMs);
    }
    showVictory(score, highScore, completedAll) {
      this.victoryEyebrow.textContent = completedAll ? "ALL 6 ALU STAGES COMPLETE" : "TELEMETRY TIMEOUT";
      this.victoryTitle.textContent = completedAll ? "ORBITAL INSERTION ACHIEVED!" : "LAUNCH ABORTED \u2014 RETRY";
      this.victoryBody.textContent = completedAll ? "Outstanding engineering! You built a Half-Adder, Full-Adder, and 8-Bit Ripple-Carry ALU from raw logic gates, mastered Two's-Complement flags, rerouted backup power, and caught 8-bit overflow bugs in flight." : "The rocket telemetry countdown expired before the ALU calculation stabilized. Your hardware is intact \u2014 reset and launch again!";
      this.victoryStats.innerHTML = `<strong>MISSION SCORE:</strong> ${score}<br/><strong>BEST HIGH SCORE:</strong> ${Math.max(score, highScore)}<br/><strong>ALU STATUS:</strong> ${completedAll ? "8-BIT ORBITAL GRADE" : "STANDBY FOR RETRY"}`;
      this.btnVictoryNext.textContent = completedAll ? "FORGE AGAIN" : "RETRY MISSION";
      this.victoryModal.classList.remove("hidden");
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestStage: 1,
    highScore: 0,
    unlockedConcepts: []
  };
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      if (submitter._renderOptions) {
        submitter._renderOptions.wrapFrame = !hwRepeat;
      }
      if (hwRepeat && this.uvMatrix?.quad) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => void 0);
    }
    const loaded = await loadState("alu_forge_save", DEFAULT_SAVE).catch(() => DEFAULT_SAVE);
    const saveData = {
      ...DEFAULT_SAVE,
      ...loaded && typeof loaded === "object" ? loaded : {},
      highestStage: Number.isFinite(loaded?.highestStage) ? loaded.highestStage : 1,
      highScore: Number.isFinite(loaded?.highScore) ? loaded.highScore : 0,
      unlockedConcepts: Array.isArray(loaded?.unlockedConcepts) ? loaded.unlockedConcepts : []
    };
    let sceneRef = null;
    const ui = new UiController({
      onStart: () => {
        void gameAudio.initAndUnlock();
        ui.hideTitle();
        sceneRef?.startCampaign();
      },
      onResetBoard: () => {
        void gameAudio.initAndUnlock();
        sceneRef?.resetCurrentBoard(false);
      },
      onToggleMute: () => {
        void gameAudio.initAndUnlock();
        return gameAudio.toggleMute();
      },
      onConceptDismiss: () => {
        void gameAudio.initAndUnlock();
        sceneRef?.onConceptClosed();
      },
      onCatchOverflow: () => {
        void gameAudio.initAndUnlock();
        sceneRef?.triggerCatchOverflow();
      },
      onSubmitTelemetry: () => {
        void gameAudio.initAndUnlock();
        sceneRef?.triggerSubmitTelemetry();
      },
      onReplayAll: () => {
        void gameAudio.initAndUnlock();
        sceneRef?.startCampaign();
      }
    });
    ui.setSaveNote(saveData.highestStage, saveData.highScore);
    ui.setMuteLabel(gameAudio.isMuted());
    const persistProgress = (stageIndex, score) => {
      saveData.highestStage = Math.max(saveData.highestStage, stageIndex);
      saveData.highScore = Math.max(saveData.highScore, score);
      void saveState("alu_forge_save", saveData);
    };
    const forgeScene = new ForgeScene(ui, saveData, persistProgress);
    sceneRef = forgeScene;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#0b111a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [forgeScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    registerAutoSave(
      () => ({
        alu_forge_save: {
          ...saveData,
          highestStage: Math.max(saveData.highestStage, forgeScene.getStageIndex()),
          highScore: Math.max(saveData.highScore, forgeScene.getScore())
        }
      }),
      { intervalMs: 12e3, key: "alu_forge_save" }
    );
    window.game = {
      get state() {
        return forgeScene.getPublicState();
      },
      sim(seconds) {
        forgeScene.stepSim(seconds);
      },
      pause() {
        forgeScene.setPaused(true);
      },
      resume() {
        forgeScene.setPaused(false);
      },
      startGame() {
        ui.hideTitle();
        forgeScene.startCampaign();
      },
      jumpToStage(stageIndex) {
        ui.hideTitle();
        ui.hideConcept();
        forgeScene.loadStage(stageIndex, false);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVJVeWd2TC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3NjZW5lcy9Gb3JnZVNjZW5lLnRzIiwgIi4uL3NyYy9hbHVMb2dpYy50cyIsICIuLi9zcmMvY3VycmljdWx1bS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpb01hbmFnZXIudHMiLCAiLi4vc3JjL3VpQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRm9yZ2VTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0ZvcmdlU2NlbmUnO1xuaW1wb3J0IHsgVWlDb250cm9sbGVyIH0gZnJvbSAnLi91aUNvbnRyb2xsZXInO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpb01hbmFnZXInO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoZXN0U3RhZ2U6IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgdW5sb2NrZWRDb25jZXB0czogW11cbn07XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIHVua25vd24gYXMgeyByZW5kZXJOb2Rlcz86IHsgZ2V0Tm9kZT86IChuOiBzdHJpbmcpID0+IFJlY29yZDxzdHJpbmcsIHVua25vd24+IH0gfSlcbiAgICA/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHsgX3JlbmRlck9wdGlvbnM/OiB7IHdyYXBGcmFtZT86IGJvb2xlYW4gfSB9XG4gICAgfCB1bmRlZmluZWQ7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHtcbiAgICAgICAgX2h3UmVwZWF0UGF0Y2hlZD86IGJvb2xlYW47XG4gICAgICAgIHJ1bj86IChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICAgIGZyYW1lPzogeyBzb3VyY2U/OiB7IGdsVGV4dHVyZT86IHsgd3JhcFM6IG51bWJlcjsgd3JhcFQ6IG51bWJlciB9IH07IHUwOiBudW1iZXI7IHYwOiBudW1iZXI7IHUxOiBudW1iZXI7IHYxOiBudW1iZXIgfTtcbiAgICAgICAgdXZNYXRyaXg/OiB7IHF1YWQ6IG51bWJlcltdIH07XG4gICAgICB9XG4gICAgfCB1bmRlZmluZWQ7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkIHx8ICF0ZXh0dXJlci5ydW4pIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGYgJiZcbiAgICAgIGYudTAgPT09IDAgJiZcbiAgICAgIGYudjAgPT09IDEgJiZcbiAgICAgIGYudTEgPT09IDEgJiZcbiAgICAgIGYudjEgPT09IDA7XG4gICAgaWYgKHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucykge1xuICAgICAgc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zLndyYXBGcmFtZSA9ICFod1JlcGVhdDtcbiAgICB9XG4gICAgaWYgKGh3UmVwZWF0ICYmIHRoaXMudXZNYXRyaXg/LnF1YWQpIHtcbiAgICAgIGNvbnN0IHEgPSB0aGlzLnV2TWF0cml4LnF1YWQ7XG4gICAgICBxWzFdID0gMSAtIHFbMV07XG4gICAgICBxWzNdID0gMSAtIHFbM107XG4gICAgICBxWzVdID0gMSAtIHFbNV07XG4gICAgICBxWzddID0gMSAtIHFbN107XG4gICAgfVxuICB9O1xufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICB9XG5cbiAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPignYWx1X2ZvcmdlX3NhdmUnLCBERUZBVUxUX1NBVkUpLmNhdGNoKCgpID0+IERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHNhdmVEYXRhOiBTYXZlRGF0YSA9IHtcbiAgICAuLi5ERUZBVUxUX1NBVkUsXG4gICAgLi4uKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkID09PSAnb2JqZWN0JyA/IGxvYWRlZCA6IHt9KSxcbiAgICBoaWdoZXN0U3RhZ2U6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQ/LmhpZ2hlc3RTdGFnZSkgPyBsb2FkZWQuaGlnaGVzdFN0YWdlIDogMSxcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQ/LmhpZ2hTY29yZSkgPyBsb2FkZWQuaGlnaFNjb3JlIDogMCxcbiAgICB1bmxvY2tlZENvbmNlcHRzOiBBcnJheS5pc0FycmF5KGxvYWRlZD8udW5sb2NrZWRDb25jZXB0cykgPyBsb2FkZWQudW5sb2NrZWRDb25jZXB0cyA6IFtdXG4gIH07XG5cbiAgbGV0IHNjZW5lUmVmOiBGb3JnZVNjZW5lIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3QgdWkgPSBuZXcgVWlDb250cm9sbGVyKHtcbiAgICBvblN0YXJ0OiAoKSA9PiB7XG4gICAgICB2b2lkIGdhbWVBdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB1aS5oaWRlVGl0bGUoKTtcbiAgICAgIHNjZW5lUmVmPy5zdGFydENhbXBhaWduKCk7XG4gICAgfSxcbiAgICBvblJlc2V0Qm9hcmQ6ICgpID0+IHtcbiAgICAgIHZvaWQgZ2FtZUF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHNjZW5lUmVmPy5yZXNldEN1cnJlbnRCb2FyZChmYWxzZSk7XG4gICAgfSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgIHZvaWQgZ2FtZUF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHJldHVybiBnYW1lQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIH0sXG4gICAgb25Db25jZXB0RGlzbWlzczogKCkgPT4ge1xuICAgICAgdm9pZCBnYW1lQXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgc2NlbmVSZWY/Lm9uQ29uY2VwdENsb3NlZCgpO1xuICAgIH0sXG4gICAgb25DYXRjaE92ZXJmbG93OiAoKSA9PiB7XG4gICAgICB2b2lkIGdhbWVBdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBzY2VuZVJlZj8udHJpZ2dlckNhdGNoT3ZlcmZsb3coKTtcbiAgICB9LFxuICAgIG9uU3VibWl0VGVsZW1ldHJ5OiAoKSA9PiB7XG4gICAgICB2b2lkIGdhbWVBdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICBzY2VuZVJlZj8udHJpZ2dlclN1Ym1pdFRlbGVtZXRyeSgpO1xuICAgIH0sXG4gICAgb25SZXBsYXlBbGw6ICgpID0+IHtcbiAgICAgIHZvaWQgZ2FtZUF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHNjZW5lUmVmPy5zdGFydENhbXBhaWduKCk7XG4gICAgfVxuICB9KTtcblxuICB1aS5zZXRTYXZlTm90ZShzYXZlRGF0YS5oaWdoZXN0U3RhZ2UsIHNhdmVEYXRhLmhpZ2hTY29yZSk7XG4gIHVpLnNldE11dGVMYWJlbChnYW1lQXVkaW8uaXNNdXRlZCgpKTtcblxuICBjb25zdCBwZXJzaXN0UHJvZ3Jlc3MgPSAoc3RhZ2VJbmRleDogbnVtYmVyLCBzY29yZTogbnVtYmVyKSA9PiB7XG4gICAgc2F2ZURhdGEuaGlnaGVzdFN0YWdlID0gTWF0aC5tYXgoc2F2ZURhdGEuaGlnaGVzdFN0YWdlLCBzdGFnZUluZGV4KTtcbiAgICBzYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heChzYXZlRGF0YS5oaWdoU2NvcmUsIHNjb3JlKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgnYWx1X2ZvcmdlX3NhdmUnLCBzYXZlRGF0YSk7XG4gIH07XG5cbiAgY29uc3QgZm9yZ2VTY2VuZSA9IG5ldyBGb3JnZVNjZW5lKHVpLCBzYXZlRGF0YSwgcGVyc2lzdFByb2dyZXNzKTtcbiAgc2NlbmVSZWYgPSBmb3JnZVNjZW5lO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGIxMTFhJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0XG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJ1xuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0XG4gICAgfSxcbiAgICBzY2VuZTogW2ZvcmdlU2NlbmVdXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKFxuICAgICgpID0+ICh7XG4gICAgICBhbHVfZm9yZ2Vfc2F2ZToge1xuICAgICAgICAuLi5zYXZlRGF0YSxcbiAgICAgICAgaGlnaGVzdFN0YWdlOiBNYXRoLm1heChzYXZlRGF0YS5oaWdoZXN0U3RhZ2UsIGZvcmdlU2NlbmUuZ2V0U3RhZ2VJbmRleCgpKSxcbiAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heChzYXZlRGF0YS5oaWdoU2NvcmUsIGZvcmdlU2NlbmUuZ2V0U2NvcmUoKSlcbiAgICAgIH1cbiAgICB9KSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwLCBrZXk6ICdhbHVfZm9yZ2Vfc2F2ZScgfVxuICApO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZVxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gZm9yZ2VTY2VuZS5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgZm9yZ2VTY2VuZS5zdGVwU2ltKHNlY29uZHMpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBmb3JnZVNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGZvcmdlU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIHVpLmhpZGVUaXRsZSgpO1xuICAgICAgZm9yZ2VTY2VuZS5zdGFydENhbXBhaWduKCk7XG4gICAgfSxcbiAgICBqdW1wVG9TdGFnZShzdGFnZUluZGV4OiBudW1iZXIpIHtcbiAgICAgIHVpLmhpZGVUaXRsZSgpO1xuICAgICAgdWkuaGlkZUNvbmNlcHQoKTtcbiAgICAgIGZvcmdlU2NlbmUubG9hZFN0YWdlKHN0YWdlSW5kZXgsIGZhbHNlKTtcbiAgICB9XG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGNvbXB1dGVBbHU4LCB0b0JpbmFyeTgsIHRvU2lnbmVkOCB9IGZyb20gJy4uL2FsdUxvZ2ljJztcbmltcG9ydCB7IFNUQUdFUyB9IGZyb20gJy4uL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHsgZ2FtZUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW9NYW5hZ2VyJztcbmltcG9ydCB0eXBlIHsgVWlDb250cm9sbGVyIH0gZnJvbSAnLi4vdWlDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHtcbiAgR2FtZUhhbmRsZSxcbiAgUGluRGVmLFxuICBQbGFjZWRXaXJlLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG4gIFN0YWdlQ29uZmlnLFxuICBUZWxlbWV0cnlGbGFncyxcbiAgV2lyZVNwZWNcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQm9hcmRSZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3dpdGNoQnV0dG9uIHtcbiAgaWQ6IHN0cmluZztcbiAgbGFiZWw6IHN0cmluZztcbiAgbng6IG51bWJlcjtcbiAgbnk6IG51bWJlcjtcbiAgbnc6IG51bWJlcjtcbiAgbmg6IG51bWJlcjtcbiAgZ2V0VmFsdWU6ICgpID0+IG51bWJlcjtcbiAgdG9nZ2xlOiAoKSA9PiB2b2lkO1xuICBjb2xvck9uOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBDaGlwVmlzdWFsIHtcbiAga2V5OiBzdHJpbmc7IC8vIHRleHR1cmUga2V5IG9yICdib3gnXG4gIGxhYmVsOiBzdHJpbmc7XG4gIHN1YmxhYmVsPzogc3RyaW5nO1xuICBueDogbnVtYmVyO1xuICBueTogbnVtYmVyO1xuICBudzogbnVtYmVyO1xuICBuaDogbnVtYmVyO1xuICBhY2NlbnQ6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEZvcmdlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHVpOiBVaUNvbnRyb2xsZXI7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhO1xuICBwcml2YXRlIG9uUGVyc2lzdDogKHN0YWdlSW5kZXg6IG51bWJlciwgc2NvcmU6IG51bWJlcikgPT4gdm9pZDtcblxuICAvLyBHYW1lIHByb2dyZXNzaW9uIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuU3RhdGU6IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzdGFnZUluZGV4ID0gMTtcbiAgcHJpdmF0ZSBwaGFzZTogJ3dpcmluZycgfCAndGVzdGluZycgfCAnY29tcGxldGUnID0gJ3dpcmluZyc7XG4gIHByaXZhdGUgc3ViU3RlcCA9IDA7IC8vIHN1Yi1nb2FscyBpbiBTdGFnZSA0LCA1LCA2XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0aW1lTGVmdCA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgLy8gQm9hcmQgZ2VvbWV0cnkgJiBncmFwaGljcyBsYXllcnNcbiAgcHJpdmF0ZSBiZ1RpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBib2FyZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3aXJlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxhYmVsUG9vbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIHNwcml0ZVBvb2w6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgc3dpdGNoVGV4dHM6IE1hcDxzdHJpbmcsIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0PiA9IG5ldyBNYXAoKTtcbiAgcHJpdmF0ZSBzdW1MZWRUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuXG4gIHByaXZhdGUgYm9hcmRSZWN0OiBCb2FyZFJlY3QgPSB7IHg6IDQwLCB5OiA4MCwgdzogODAwLCBoOiA1MjAgfTtcblxuICAvLyBJbnRlcmFjdGl2ZSBjaXJjdWl0IGVsZW1lbnRzIGZvciBjdXJyZW50IHN0YWdlXG4gIHByaXZhdGUgcGluczogUGluRGVmW10gPSBbXTtcbiAgcHJpdmF0ZSByZXF1aXJlZFdpcmVzOiBXaXJlU3BlY1tdID0gW107XG4gIHByaXZhdGUgcGxhY2VkV2lyZXM6IFBsYWNlZFdpcmVbXSA9IFtdO1xuICBwcml2YXRlIHN3aXRjaGVzOiBTd2l0Y2hCdXR0b25bXSA9IFtdO1xuICBwcml2YXRlIGNoaXBzOiBDaGlwVmlzdWFsW10gPSBbXTtcblxuICAvLyBCaXQgLyBzd2l0Y2ggc3RhdGVzXG4gIHByaXZhdGUgYml0QSA9IDA7IC8vIFN0YWdlIDEtMiBzaW5nbGUgYml0XG4gIHByaXZhdGUgYml0QiA9IDA7XG4gIHByaXZhdGUgYml0Q2luID0gMDtcbiAgcHJpdmF0ZSBieXRlQSA9IDA7IC8vIFN0YWdlIDMtNiA4LWJpdCB2YWx1ZXNcbiAgcHJpdmF0ZSBieXRlQiA9IDA7XG4gIHByaXZhdGUgc3ViTW9kZSA9IGZhbHNlO1xuXG4gIC8vIFBvd2VyIGludGVyZmVyZW5jZSBoYXphcmQgKFN0YWdlIDUgJiA2KVxuICBwcml2YXRlIHBvd2VyT3V0YWdlQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgcG93ZXJSZXN0b3JlZCA9IGZhbHNlO1xuICBwcml2YXRlIG91dGFnZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBmbGlja2VyUGhhc2UgPSAwO1xuXG4gIC8vIE92ZXJmbG93IHRyYXAgc3RhdGUgKFN0YWdlIDUgJiA2KVxuICBwcml2YXRlIG92ZXJmbG93Q2F1Z2h0ID0gZmFsc2U7XG5cbiAgLy8gUG9pbnRlciBkcmFnIC8gdGFwLXRvLXdpcmUgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnZ2luZ1BpbklkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnUG9pbnRlclggPSAwO1xuICBwcml2YXRlIGRyYWdQb2ludGVyWSA9IDA7XG4gIHByaXZhdGUgc2VsZWN0ZWRQaW5JZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVzZXRGbGFzaFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzdGFnZUFkdmFuY2VUaW1lciA9IDA7XG5cbiAgLy8gUGFydGljbGVzXG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcblxuICAvLyBDYWNoZWQgZmxhZ3NcbiAgcHJpdmF0ZSBjdXJyZW50RmxhZ3M6IFRlbGVtZXRyeUZsYWdzID0ge1xuICAgIHplcm86IHRydWUsXG4gICAgbmVnYXRpdmU6IGZhbHNlLFxuICAgIGNhcnJ5OiBmYWxzZSxcbiAgICBvdmVyZmxvdzogZmFsc2VcbiAgfTtcblxuICBjb25zdHJ1Y3RvcihcbiAgICB1aTogVWlDb250cm9sbGVyLFxuICAgIHNhdmVEYXRhOiBTYXZlRGF0YSxcbiAgICBvblBlcnNpc3Q6IChzdGFnZUluZGV4OiBudW1iZXIsIHNjb3JlOiBudW1iZXIpID0+IHZvaWRcbiAgKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdGb3JnZVNjZW5lJyB9KTtcbiAgICB0aGlzLnVpID0gdWk7XG4gICAgdGhpcy5zYXZlRGF0YSA9IHNhdmVEYXRhO1xuICAgIHRoaXMub25QZXJzaXN0ID0gb25QZXJzaXN0O1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BjYl9ib2FyZCcsICdhc3NldHMvYmFja2dyb3VuZHMvcGNiX2JvYXJkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2F0ZV94b3InLCAnYXNzZXRzL3Nwcml0ZXMvZ2F0ZV94b3IucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnYXRlX2FuZCcsICdhc3NldHMvc3ByaXRlcy9nYXRlX2FuZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dhdGVfb3InLCAnYXNzZXRzL3Nwcml0ZXMvZ2F0ZV9vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JhdHRlcnlfbW9kdWxlJywgJ2Fzc2V0cy9zcHJpdGVzL2JhdHRlcnlfbW9kdWxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncm9ja2V0X2NyYWZ0JywgJ2Fzc2V0cy9zcHJpdGVzL3JvY2tldF9jcmFmdC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJnVGlsZSA9IHRoaXMuYWRkXG4gICAgICAudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCwgJ3BjYl9ib2FyZCcpXG4gICAgICAuc2V0T3JpZ2luKDAsIDApXG4gICAgICAuc2V0VGludCgweGNiZDVlMSlcbiAgICAgIC5zZXRBbHBoYSgwLjc1KTtcblxuICAgIHRoaXMuYm9hcmRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMud2lyZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICB0aGlzLnVwZGF0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy51cGRhdGVMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgb25SZXNpemUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zZXR1cElucHV0KCk7XG4gICAgdGhpcy5sb2FkU3RhZ2UoMSwgZmFsc2UpO1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cElucHV0KCk6IHZvaWQge1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudWkuaXNNb2RhbEJsb2NraW5nKCkgfHwgdGhpcy5yZXNldEZsYXNoVGltZXIgPiAwKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHZvaWQgZ2FtZUF1ZGlvLmluaXRBbmRVbmxvY2soKTtcblxuICAgICAgLy8gMS4gQ2hlY2sgc3dpdGNoZXMgZmlyc3RcbiAgICAgIGNvbnN0IHN3ID0gdGhpcy5oaXRUZXN0U3dpdGNoKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmIChzdykge1xuICAgICAgICBzdy50b2dnbGUoKTtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ3N3aXRjaF9jbGljaycsIHsgdm9sdW1lOiAwLjcsIGppdHRlcjogMC4wNiB9KTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFBpbklkID0gbnVsbDtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ1BpbklkID0gbnVsbDtcbiAgICAgICAgdGhpcy5vbkNpcmN1aXRTdGF0ZUNoYW5nZWQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyAyLiBDaGVjayBwaW5zXG4gICAgICBjb25zdCBwaW4gPSB0aGlzLmhpdFRlc3RQaW4ocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgaWYgKHBpbikge1xuICAgICAgICBpZiAodGhpcy5zZWxlY3RlZFBpbklkICYmIHRoaXMuc2VsZWN0ZWRQaW5JZCAhPT0gcGluLmlkKSB7XG4gICAgICAgICAgdGhpcy5hdHRlbXB0Q29ubmVjdFBpbnModGhpcy5zZWxlY3RlZFBpbklkLCBwaW4uaWQpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRQaW5JZCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5kcmFnZ2luZ1BpbklkID0gbnVsbDtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5kcmFnZ2luZ1BpbklkID0gcGluLmlkO1xuICAgICAgICB0aGlzLnNlbGVjdGVkUGluSWQgPSBwaW4uaWQ7XG4gICAgICAgIHRoaXMuZHJhZ1BvaW50ZXJYID0gcG9pbnRlci54O1xuICAgICAgICB0aGlzLmRyYWdQb2ludGVyWSA9IHBvaW50ZXIueTtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ3N3aXRjaF9jbGljaycsIHsgdm9sdW1lOiAwLjM1LCByYXRlOiAxLjM1IH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFBpbklkID0gbnVsbDtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ1BpbklkID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ1BpbklkKSB7XG4gICAgICAgIHRoaXMuZHJhZ1BvaW50ZXJYID0gcG9pbnRlci54O1xuICAgICAgICB0aGlzLmRyYWdQb2ludGVyWSA9IHBvaW50ZXIueTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nUGluSWQpIHJldHVybjtcbiAgICAgIGNvbnN0IHN0YXJ0SWQgPSB0aGlzLmRyYWdnaW5nUGluSWQ7XG4gICAgICB0aGlzLmRyYWdnaW5nUGluSWQgPSBudWxsO1xuXG4gICAgICBjb25zdCB0YXJnZXRQaW4gPSB0aGlzLmhpdFRlc3RQaW4ocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgaWYgKHRhcmdldFBpbiAmJiB0YXJnZXRQaW4uaWQgIT09IHN0YXJ0SWQpIHtcbiAgICAgICAgdGhpcy5hdHRlbXB0Q29ubmVjdFBpbnMoc3RhcnRJZCwgdGFyZ2V0UGluLmlkKTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFBpbklkID0gbnVsbDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydENhbXBhaWduKCk6IHZvaWQge1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkU3RhZ2UoMSwgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgb25Db25jZXB0Q2xvc2VkKCk6IHZvaWQge1xuICAgIHRoaXMuc3luY1VpKCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhZ2VJbmRleCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnN0YWdlSW5kZXg7XG4gIH1cblxuICBwdWJsaWMgZ2V0U2NvcmUoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5zY29yZTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQodmFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSB2YWw7XG4gIH1cblxuICBwdWJsaWMgZ2V0UHVibGljU3RhdGUoKTogR2FtZUhhbmRsZVsnc3RhdGUnXSB7XG4gICAgY29uc3QgY2ZnID0gdGhpcy5nZXRDdXJyZW50U3RhZ2VDb25maWcoKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlblN0YXRlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHN0YWdlOiB0aGlzLnN0YWdlSW5kZXgsXG4gICAgICBzdGFnZU5hbWU6IGNmZy5uYW1lLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICB3aXJlc1BsYWNlZDogdGhpcy5wbGFjZWRXaXJlcy5sZW5ndGgsXG4gICAgICB3aXJlc1JlcXVpcmVkOiB0aGlzLnJlcXVpcmVkV2lyZXMubGVuZ3RoLFxuICAgICAgcG93ZXJPdXRhZ2VBY3RpdmU6IHRoaXMucG93ZXJPdXRhZ2VBY3RpdmUsXG4gICAgICBmbGFnczogeyAuLi50aGlzLmN1cnJlbnRGbGFncyB9LFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5ib2FyZFJlY3QueCArIHRoaXMuYm9hcmRSZWN0LncgKiAwLjUpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMuYm9hcmRSZWN0LnkgKyB0aGlzLmJvYXJkUmVjdC5oICogMC41KVxuICAgICAgfVxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWF4KDAuMDE2LCBNYXRoLm1pbihzZWNvbmRzLCA1KSk7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKGR0IC8gMC4wMTYpKTtcbiAgICBjb25zdCBzdGVwRHQgPSBkdCAvIHN0ZXBzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgdGhpcy50aWNrU2ltdWxhdGlvbihzdGVwRHQpO1xuICAgIH1cbiAgICB0aGlzLnJlZHJhd0FsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50U3RhZ2VDb25maWcoKTogU3RhZ2VDb25maWcge1xuICAgIHJldHVybiBTVEFHRVNbTWF0aC5tYXgoMCwgTWF0aC5taW4oU1RBR0VTLmxlbmd0aCAtIDEsIHRoaXMuc3RhZ2VJbmRleCAtIDEpKV07XG4gIH1cblxuICBwdWJsaWMgbG9hZFN0YWdlKGluZGV4OiBudW1iZXIsIHNob3dDb25jZXB0TW9kYWw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YWdlSW5kZXggPSBNYXRoLm1heCgxLCBNYXRoLm1pbihTVEFHRVMubGVuZ3RoLCBpbmRleCkpO1xuICAgIGNvbnN0IGNmZyA9IHRoaXMuZ2V0Q3VycmVudFN0YWdlQ29uZmlnKCk7XG5cbiAgICB0aGlzLnBoYXNlID0gJ3dpcmluZyc7XG4gICAgdGhpcy5zdWJTdGVwID0gMDtcbiAgICB0aGlzLnBsYWNlZFdpcmVzID0gW107XG4gICAgdGhpcy5kcmFnZ2luZ1BpbklkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkUGluSWQgPSBudWxsO1xuICAgIHRoaXMucmVzZXRGbGFzaFRpbWVyID0gMDtcbiAgICB0aGlzLnN0YWdlQWR2YW5jZVRpbWVyID0gMDtcbiAgICB0aGlzLnRpbWVMZWZ0ID0gY2ZnLnRpbWVMaW1pdFNlYztcbiAgICB0aGlzLnBvd2VyT3V0YWdlQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5wb3dlclJlc3RvcmVkID0gZmFsc2U7XG4gICAgdGhpcy5vdXRhZ2VUaW1lciA9IDA7XG4gICAgdGhpcy5vdmVyZmxvd0NhdWdodCA9IGZhbHNlO1xuXG4gICAgdGhpcy5iaXRBID0gMDtcbiAgICB0aGlzLmJpdEIgPSAwO1xuICAgIHRoaXMuYml0Q2luID0gMDtcbiAgICB0aGlzLmJ5dGVBID0gMDtcbiAgICB0aGlzLmJ5dGVCID0gMDtcbiAgICB0aGlzLnN1Yk1vZGUgPSBmYWxzZTtcblxuICAgIHRoaXMuYnVpbGRTdGFnZUJvYXJkKGNmZyk7XG4gICAgdGhpcy5yZWJ1aWxkU3RhdGljVmlzdWFscygpO1xuICAgIHRoaXMub25DaXJjdWl0U3RhdGVDaGFuZ2VkKCk7XG5cbiAgICBpZiAoc2hvd0NvbmNlcHRNb2RhbCAmJiB0aGlzLnNjcmVlblN0YXRlID09PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMudWkuc2hvd0NvbmNlcHQoY2ZnLmNvbmNlcHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByZXNldEN1cnJlbnRCb2FyZChmcm9tRXJyb3I6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGFnZUFkdmFuY2VUaW1lciA+IDApIHJldHVybjtcbiAgICBpZiAoZnJvbUVycm9yKSB7XG4gICAgICB0aGlzLnBsYWNlZFdpcmVzID0gW107XG4gICAgICB0aGlzLnBoYXNlID0gJ3dpcmluZyc7XG4gICAgICB0aGlzLnBvd2VyUmVzdG9yZWQgPSBmYWxzZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wbGFjZWRXaXJlcyA9IFtdO1xuICAgICAgdGhpcy5waGFzZSA9ICd3aXJpbmcnO1xuICAgICAgdGhpcy5wb3dlclJlc3RvcmVkID0gZmFsc2U7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdCgnQm9hcmQgd2lyZXMgY2xlYXJlZCBcdTIwMTQgcmVhZHkgdG8gcmV3aXJlIScsICd3YXJuJywgMTYwMCk7XG4gICAgfVxuICAgIHRoaXMuZHJhZ2dpbmdQaW5JZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFBpbklkID0gbnVsbDtcbiAgICB0aGlzLm9uQ2lyY3VpdFN0YXRlQ2hhbmdlZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YWdlQm9hcmQoY2ZnOiBTdGFnZUNvbmZpZyk6IHZvaWQge1xuICAgIHRoaXMucGlucyA9IFtdO1xuICAgIHRoaXMucmVxdWlyZWRXaXJlcyA9IFtdO1xuICAgIHRoaXMuc3dpdGNoZXMgPSBbXTtcbiAgICB0aGlzLmNoaXBzID0gW107XG5cbiAgICBpZiAoY2ZnLm1vZGUgPT09ICdoYWxmLWFkZGVyJykge1xuICAgICAgdGhpcy5zd2l0Y2hlcyA9IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnc3dfYScsXG4gICAgICAgICAgbGFiZWw6ICdJTlBVVCBBJyxcbiAgICAgICAgICBueDogMC4xLFxuICAgICAgICAgIG55OiAwLjMsXG4gICAgICAgICAgbnc6IDAuMTMsXG4gICAgICAgICAgbmg6IDAuMTYsXG4gICAgICAgICAgZ2V0VmFsdWU6ICgpID0+IHRoaXMuYml0QSxcbiAgICAgICAgICB0b2dnbGU6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYml0QSA9IHRoaXMuYml0QSBeIDE7XG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb2xvck9uOiAweDM4YmRmOFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdzd19iJyxcbiAgICAgICAgICBsYWJlbDogJ0lOUFVUIEInLFxuICAgICAgICAgIG54OiAwLjEsXG4gICAgICAgICAgbnk6IDAuNjgsXG4gICAgICAgICAgbnc6IDAuMTMsXG4gICAgICAgICAgbmg6IDAuMTYsXG4gICAgICAgICAgZ2V0VmFsdWU6ICgpID0+IHRoaXMuYml0QixcbiAgICAgICAgICB0b2dnbGU6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYml0QiA9IHRoaXMuYml0QiBeIDE7XG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb2xvck9uOiAweDM4YmRmOFxuICAgICAgICB9XG4gICAgICBdO1xuXG4gICAgICB0aGlzLmNoaXBzID0gW1xuICAgICAgICB7XG4gICAgICAgICAga2V5OiAnZ2F0ZV94b3InLFxuICAgICAgICAgIGxhYmVsOiAnWE9SIEdBVEUnLFxuICAgICAgICAgIHN1YmxhYmVsOiAnQ29tcHV0ZXMgU1VNJyxcbiAgICAgICAgICBueDogMC41LFxuICAgICAgICAgIG55OiAwLjMsXG4gICAgICAgICAgbnc6IDAuMjIsXG4gICAgICAgICAgbmg6IDAuMjgsXG4gICAgICAgICAgYWNjZW50OiAweDM4YmRmOFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAga2V5OiAnZ2F0ZV9hbmQnLFxuICAgICAgICAgIGxhYmVsOiAnQU5EIEdBVEUnLFxuICAgICAgICAgIHN1YmxhYmVsOiAnQ29tcHV0ZXMgQ0FSUlknLFxuICAgICAgICAgIG54OiAwLjUsXG4gICAgICAgICAgbnk6IDAuNyxcbiAgICAgICAgICBudzogMC4yMixcbiAgICAgICAgICBuaDogMC4yOCxcbiAgICAgICAgICBhY2NlbnQ6IDB4ZjU5ZTBiXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBrZXk6ICdib3gnLFxuICAgICAgICAgIGxhYmVsOiAnU1VNIE9VVCcsXG4gICAgICAgICAgc3VibGFiZWw6ICdCaXQgMCcsXG4gICAgICAgICAgbng6IDAuODYsXG4gICAgICAgICAgbnk6IDAuMyxcbiAgICAgICAgICBudzogMC4xNSxcbiAgICAgICAgICBuaDogMC4xOCxcbiAgICAgICAgICBhY2NlbnQ6IDB4MzhiZGY4XG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBrZXk6ICdib3gnLFxuICAgICAgICAgIGxhYmVsOiAnQ0FSUlkgT1VUJyxcbiAgICAgICAgICBzdWJsYWJlbDogJ0JpdCAxIChcdTAwRDcyKScsXG4gICAgICAgICAgbng6IDAuODYsXG4gICAgICAgICAgbnk6IDAuNyxcbiAgICAgICAgICBudzogMC4xNSxcbiAgICAgICAgICBuaDogMC4xOCxcbiAgICAgICAgICBhY2NlbnQ6IDB4ZjU5ZTBiXG4gICAgICAgIH1cbiAgICAgIF07XG5cbiAgICAgIHRoaXMucGlucyA9IFtcbiAgICAgICAgeyBpZDogJ2luX2EnLCBsYWJlbDogJ0EnLCBueDogMC4xOSwgbnk6IDAuMywgZGlyOiAnb3V0JyB9LFxuICAgICAgICB7IGlkOiAnaW5fYicsIGxhYmVsOiAnQicsIG54OiAwLjE5LCBueTogMC42OCwgZGlyOiAnb3V0JyB9LFxuXG4gICAgICAgIHsgaWQ6ICd4b3JfaW4xJywgbGFiZWw6ICdJTjEnLCBueDogMC4zNywgbnk6IDAuMjQsIGRpcjogJ2luJyB9LFxuICAgICAgICB7IGlkOiAneG9yX2luMicsIGxhYmVsOiAnSU4yJywgbng6IDAuMzcsIG55OiAwLjM2LCBkaXI6ICdpbicgfSxcbiAgICAgICAgeyBpZDogJ3hvcl9vdXQnLCBsYWJlbDogJ09VVCcsIG54OiAwLjYzLCBueTogMC4zLCBkaXI6ICdvdXQnIH0sXG5cbiAgICAgICAgeyBpZDogJ2FuZF9pbjEnLCBsYWJlbDogJ0lOMScsIG54OiAwLjM3LCBueTogMC42NCwgZGlyOiAnaW4nIH0sXG4gICAgICAgIHsgaWQ6ICdhbmRfaW4yJywgbGFiZWw6ICdJTjInLCBueDogMC4zNywgbnk6IDAuNzYsIGRpcjogJ2luJyB9LFxuICAgICAgICB7IGlkOiAnYW5kX291dCcsIGxhYmVsOiAnT1VUJywgbng6IDAuNjMsIG55OiAwLjcsIGRpcjogJ291dCcgfSxcblxuICAgICAgICB7IGlkOiAnbGVkX3N1bScsIGxhYmVsOiAnU1VNJywgbng6IDAuNzU1LCBueTogMC4zLCBkaXI6ICdpbicgfSxcbiAgICAgICAgeyBpZDogJ2xlZF9jYXJyeScsIGxhYmVsOiAnQ0FSUlknLCBueDogMC43NTUsIG55OiAwLjcsIGRpcjogJ2luJyB9XG4gICAgICBdO1xuXG4gICAgICB0aGlzLnJlcXVpcmVkV2lyZXMgPSBbXG4gICAgICAgIHsgZnJvbTogJ2luX2EnLCB0bzogJ3hvcl9pbjEnLCBoaW50OiAnU3RlcCAxLzY6IERyYWcgYSB3aXJlIGZyb20gSW5wdXQgQSB0byBYT1IgR2F0ZSBJTjEuJyB9LFxuICAgICAgICB7IGZyb206ICdpbl9iJywgdG86ICd4b3JfaW4yJywgaGludDogJ1N0ZXAgMi82OiBEcmFnIGEgd2lyZSBmcm9tIElucHV0IEIgdG8gWE9SIEdhdGUgSU4yLicgfSxcbiAgICAgICAgeyBmcm9tOiAnaW5fYScsIHRvOiAnYW5kX2luMScsIGhpbnQ6ICdTdGVwIDMvNjogQ29ubmVjdCBJbnB1dCBBIHRvIEFORCBHYXRlIElOMS4nIH0sXG4gICAgICAgIHsgZnJvbTogJ2luX2InLCB0bzogJ2FuZF9pbjInLCBoaW50OiAnU3RlcCA0LzY6IENvbm5lY3QgSW5wdXQgQiB0byBBTkQgR2F0ZSBJTjIuJyB9LFxuICAgICAgICB7IGZyb206ICd4b3Jfb3V0JywgdG86ICdsZWRfc3VtJywgaGludDogJ1N0ZXAgNS82OiBDb25uZWN0IFhPUiBPVVQgdG8gdGhlIFNVTSBPdXRwdXQgTEVELicgfSxcbiAgICAgICAgeyBmcm9tOiAnYW5kX291dCcsIHRvOiAnbGVkX2NhcnJ5JywgaGludDogJ1N0ZXAgNi82OiBDb25uZWN0IEFORCBPVVQgdG8gdGhlIENBUlJZIE91dHB1dCBMRUQuJyB9XG4gICAgICBdO1xuICAgIH0gZWxzZSBpZiAoY2ZnLm1vZGUgPT09ICdmdWxsLWFkZGVyJykge1xuICAgICAgdGhpcy5zd2l0Y2hlcyA9IFtcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnc3dfYScsXG4gICAgICAgICAgbGFiZWw6ICdJTlBVVCBBJyxcbiAgICAgICAgICBueDogMC4wOSxcbiAgICAgICAgICBueTogMC4yMixcbiAgICAgICAgICBudzogMC4xMixcbiAgICAgICAgICBuaDogMC4xNSxcbiAgICAgICAgICBnZXRWYWx1ZTogKCkgPT4gdGhpcy5iaXRBLFxuICAgICAgICAgIHRvZ2dsZTogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5iaXRBID0gdGhpcy5iaXRBIF4gMTtcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNvbG9yT246IDB4MzhiZGY4XG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3N3X2InLFxuICAgICAgICAgIGxhYmVsOiAnSU5QVVQgQicsXG4gICAgICAgICAgbng6IDAuMDksXG4gICAgICAgICAgbnk6IDAuNSxcbiAgICAgICAgICBudzogMC4xMixcbiAgICAgICAgICBuaDogMC4xNSxcbiAgICAgICAgICBnZXRWYWx1ZTogKCkgPT4gdGhpcy5iaXRCLFxuICAgICAgICAgIHRvZ2dsZTogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5iaXRCID0gdGhpcy5iaXRCIF4gMTtcbiAgICAgICAgICB9LFxuICAgICAgICAgIGNvbG9yT246IDB4MzhiZGY4XG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ3N3X2NpbicsXG4gICAgICAgICAgbGFiZWw6ICdDQVJSWS1JTicsXG4gICAgICAgICAgbng6IDAuMDksXG4gICAgICAgICAgbnk6IDAuNzgsXG4gICAgICAgICAgbnc6IDAuMTIsXG4gICAgICAgICAgbmg6IDAuMTUsXG4gICAgICAgICAgZ2V0VmFsdWU6ICgpID0+IHRoaXMuYml0Q2luLFxuICAgICAgICAgIHRvZ2dsZTogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5iaXRDaW4gPSB0aGlzLmJpdENpbiBeIDE7XG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb2xvck9uOiAweGY1OWUwYlxuICAgICAgICB9XG4gICAgICBdO1xuXG4gICAgICB0aGlzLmNoaXBzID0gW1xuICAgICAgICB7XG4gICAgICAgICAga2V5OiAnYm94JyxcbiAgICAgICAgICBsYWJlbDogJ0hBTEYtQURERVIgMScsXG4gICAgICAgICAgc3VibGFiZWw6ICdBICsgQiBcdTIxOTIgUzEsIEMxJyxcbiAgICAgICAgICBueDogMC4zMSxcbiAgICAgICAgICBueTogMC4zNixcbiAgICAgICAgICBudzogMC4xOCxcbiAgICAgICAgICBuaDogMC4yOCxcbiAgICAgICAgICBhY2NlbnQ6IDB4MzhiZGY4XG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBrZXk6ICdib3gnLFxuICAgICAgICAgIGxhYmVsOiAnSEFMRi1BRERFUiAyJyxcbiAgICAgICAgICBzdWJsYWJlbDogJ1MxICsgQ2luIFx1MjE5MiBTVU0sIEMyJyxcbiAgICAgICAgICBueDogMC42MSxcbiAgICAgICAgICBueTogMC4zLFxuICAgICAgICAgIG53OiAwLjE4LFxuICAgICAgICAgIG5oOiAwLjI2LFxuICAgICAgICAgIGFjY2VudDogMHgzOGJkZjhcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGtleTogJ2dhdGVfb3InLFxuICAgICAgICAgIGxhYmVsOiAnT1IgR0FURScsXG4gICAgICAgICAgc3VibGFiZWw6ICdDMSBPUiBDMiBcdTIxOTIgQ291dCcsXG4gICAgICAgICAgbng6IDAuNjEsXG4gICAgICAgICAgbnk6IDAuNzIsXG4gICAgICAgICAgbnc6IDAuMixcbiAgICAgICAgICBuaDogMC4yNixcbiAgICAgICAgICBhY2NlbnQ6IDB4MTBiOTgxXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBrZXk6ICdib3gnLFxuICAgICAgICAgIGxhYmVsOiAnU1VNJyxcbiAgICAgICAgICBzdWJsYWJlbDogJ0ZpbmFsIEJpdCcsXG4gICAgICAgICAgbng6IDAuODksXG4gICAgICAgICAgbnk6IDAuMyxcbiAgICAgICAgICBudzogMC4xMyxcbiAgICAgICAgICBuaDogMC4xNyxcbiAgICAgICAgICBhY2NlbnQ6IDB4MzhiZGY4XG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBrZXk6ICdib3gnLFxuICAgICAgICAgIGxhYmVsOiAnQ09VVCcsXG4gICAgICAgICAgc3VibGFiZWw6ICdOZXh0IExhbmUnLFxuICAgICAgICAgIG54OiAwLjg5LFxuICAgICAgICAgIG55OiAwLjcyLFxuICAgICAgICAgIG53OiAwLjEzLFxuICAgICAgICAgIG5oOiAwLjE3LFxuICAgICAgICAgIGFjY2VudDogMHhmNTllMGJcbiAgICAgICAgfVxuICAgICAgXTtcblxuICAgICAgdGhpcy5waW5zID0gW1xuICAgICAgICB7IGlkOiAnY2luX291dCcsIGxhYmVsOiAnQ2luJywgbng6IDAuMTcsIG55OiAwLjc4LCBkaXI6ICdvdXQnIH0sXG4gICAgICAgIHsgaWQ6ICdoYTFfczEnLCBsYWJlbDogJ1MxJywgbng6IDAuNDEsIG55OiAwLjI5LCBkaXI6ICdvdXQnIH0sXG4gICAgICAgIHsgaWQ6ICdoYTFfYzEnLCBsYWJlbDogJ0MxJywgbng6IDAuNDEsIG55OiAwLjQzLCBkaXI6ICdvdXQnIH0sXG5cbiAgICAgICAgeyBpZDogJ2hhMl9pbmEnLCBsYWJlbDogJ0luQScsIG54OiAwLjUxLCBueTogMC4yNCwgZGlyOiAnaW4nIH0sXG4gICAgICAgIHsgaWQ6ICdoYTJfaW5iJywgbGFiZWw6ICdJbkInLCBueDogMC41MSwgbnk6IDAuMzYsIGRpcjogJ2luJyB9LFxuICAgICAgICB7IGlkOiAnaGEyX3N1bScsIGxhYmVsOiAnU3VtJywgbng6IDAuNzEsIG55OiAwLjI0LCBkaXI6ICdvdXQnIH0sXG4gICAgICAgIHsgaWQ6ICdoYTJfYzInLCBsYWJlbDogJ0MyJywgbng6IDAuNzEsIG55OiAwLjM2LCBkaXI6ICdvdXQnIH0sXG5cbiAgICAgICAgeyBpZDogJ29yX2luMScsIGxhYmVsOiAnSW4xJywgbng6IDAuNDksIG55OiAwLjY2LCBkaXI6ICdpbicgfSxcbiAgICAgICAgeyBpZDogJ29yX2luMicsIGxhYmVsOiAnSW4yJywgbng6IDAuNDksIG55OiAwLjc4LCBkaXI6ICdpbicgfSxcbiAgICAgICAgeyBpZDogJ29yX291dCcsIGxhYmVsOiAnT3V0Jywgbng6IDAuNzMsIG55OiAwLjcyLCBkaXI6ICdvdXQnIH0sXG5cbiAgICAgICAgeyBpZDogJ2xlZF9zdW0nLCBsYWJlbDogJ1NVTScsIG54OiAwLjgxLCBueTogMC4zLCBkaXI6ICdpbicgfSxcbiAgICAgICAgeyBpZDogJ2xlZF9jb3V0JywgbGFiZWw6ICdDT1VUJywgbng6IDAuODEsIG55OiAwLjcyLCBkaXI6ICdpbicgfVxuICAgICAgXTtcblxuICAgICAgdGhpcy5yZXF1aXJlZFdpcmVzID0gW1xuICAgICAgICB7IGZyb206ICdoYTFfczEnLCB0bzogJ2hhMl9pbmEnLCBoaW50OiAnV2lyZSBIYWxmLUFkZGVyIDEgU3VtIChTMSkgaW50byBIYWxmLUFkZGVyIDIgSW5BLicgfSxcbiAgICAgICAgeyBmcm9tOiAnY2luX291dCcsIHRvOiAnaGEyX2luYicsIGhpbnQ6ICdXaXJlIENhcnJ5LUluIChDaW4pIGludG8gSGFsZi1BZGRlciAyIEluQi4nIH0sXG4gICAgICAgIHsgZnJvbTogJ2hhMV9jMScsIHRvOiAnb3JfaW4xJywgaGludDogJ1dpcmUgSGFsZi1BZGRlciAxIENhcnJ5IChDMSkgaW50byBPUiBHYXRlIEluMS4nIH0sXG4gICAgICAgIHsgZnJvbTogJ2hhMl9jMicsIHRvOiAnb3JfaW4yJywgaGludDogJ1dpcmUgSGFsZi1BZGRlciAyIENhcnJ5IChDMikgaW50byBPUiBHYXRlIEluMi4nIH0sXG4gICAgICAgIHsgZnJvbTogJ2hhMl9zdW0nLCB0bzogJ2xlZF9zdW0nLCBoaW50OiAnV2lyZSBIYWxmLUFkZGVyIDIgU3VtIHRvIHRoZSBTVU0gT3V0cHV0IExFRC4nIH0sXG4gICAgICAgIHsgZnJvbTogJ29yX291dCcsIHRvOiAnbGVkX2NvdXQnLCBoaW50OiAnV2lyZSBPUiBHYXRlIE91dCB0byB0aGUgQ09VVCBPdXRwdXQgTEVELicgfVxuICAgICAgXTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU3RhZ2VzIDMsIDQsIDUsIDY6IEZ1bGwgOC1CaXQgUmlwcGxlLUNhcnJ5IEFMVSBCb2FyZCFcbiAgICAgIHRoaXMuYnVpbGQ4Qml0Qm9hcmQoY2ZnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkOEJpdEJvYXJkKGNmZzogU3RhZ2VDb25maWcpOiB2b2lkIHtcbiAgICAvLyA4IGxhbmVzOiBCaXQgNyBvbiBsZWZ0IChpbmRleCAwIHZpc3VhbGx5KSAtPiBCaXQgMCBvbiByaWdodCAoaW5kZXggNyB2aXN1YWxseSlcbiAgICBjb25zdCBsZWZ0TWFyZ2luID0gY2ZnLm1vZGUgPT09ICdyaXBwbGUtOGJpdCcgPyAwLjE0IDogMC4yO1xuICAgIGNvbnN0IHJpZ2h0TWFyZ2luID0gMC45NDtcbiAgICBjb25zdCBzcGFuID0gcmlnaHRNYXJnaW4gLSBsZWZ0TWFyZ2luO1xuICAgIGNvbnN0IHN0ZXAgPSBzcGFuIC8gODtcblxuICAgIGZvciAobGV0IGJpdCA9IDA7IGJpdCA8IDg7IGJpdCsrKSB7XG4gICAgICBjb25zdCBjb2wgPSA3IC0gYml0OyAvLyBCaXQgNyBpcyBjb2wgMCwgQml0IDAgaXMgY29sIDdcbiAgICAgIGNvbnN0IGN4ID0gbGVmdE1hcmdpbiArIHN0ZXAgKiAoY29sICsgMC41KTtcblxuICAgICAgdGhpcy5zd2l0Y2hlcy5wdXNoKFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6IGBzd19hXyR7Yml0fWAsXG4gICAgICAgICAgbGFiZWw6IGBBJHtiaXR9YCxcbiAgICAgICAgICBueDogY3gsXG4gICAgICAgICAgbnk6IDAuMjEsXG4gICAgICAgICAgbnc6IHN0ZXAgKiAwLjcyLFxuICAgICAgICAgIG5oOiAwLjExLFxuICAgICAgICAgIGdldFZhbHVlOiAoKSA9PiAodGhpcy5ieXRlQSA+PiBiaXQpICYgMSxcbiAgICAgICAgICB0b2dnbGU6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYnl0ZUEgXj0gMSA8PCBiaXQ7XG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb2xvck9uOiAweDM4YmRmOFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6IGBzd19iXyR7Yml0fWAsXG4gICAgICAgICAgbGFiZWw6IGBCJHtiaXR9YCxcbiAgICAgICAgICBueDogY3gsXG4gICAgICAgICAgbnk6IDAuMzUsXG4gICAgICAgICAgbnc6IHN0ZXAgKiAwLjcyLFxuICAgICAgICAgIG5oOiAwLjExLFxuICAgICAgICAgIGdldFZhbHVlOiAoKSA9PiAodGhpcy5ieXRlQiA+PiBiaXQpICYgMSxcbiAgICAgICAgICB0b2dnbGU6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYnl0ZUIgXj0gMSA8PCBiaXQ7XG4gICAgICAgICAgfSxcbiAgICAgICAgICBjb2xvck9uOiAweDM4YmRmOFxuICAgICAgICB9XG4gICAgICApO1xuXG4gICAgICB0aGlzLmNoaXBzLnB1c2goe1xuICAgICAgICBrZXk6ICdib3gnLFxuICAgICAgICBsYWJlbDogYEZBJHtiaXR9YCxcbiAgICAgICAgc3VibGFiZWw6IGJpdCA9PT0gNyAmJiBjZmcubW9kZSAhPT0gJ3JpcHBsZS04Yml0JyA/ICctMTI4JyA6IGAkezEgPDwgYml0fWAsXG4gICAgICAgIG54OiBjeCxcbiAgICAgICAgbnk6IDAuNTcsXG4gICAgICAgIG53OiBzdGVwICogMC42OCxcbiAgICAgICAgbmg6IDAuMTgsXG4gICAgICAgIGFjY2VudDogYml0ID49IDQgPyAweDM4YmRmOCA6IDB4ZDk4YTRlXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5waW5zLnB1c2goXG4gICAgICAgIHsgaWQ6IGBiJHtiaXR9X2NpbmAsIGxhYmVsOiAnQ2luJywgbng6IGN4ICsgc3RlcCAqIDAuMzUsIG55OiAwLjU3LCBkaXI6ICdpbicsIGxhbmU6IGJpdCB9LFxuICAgICAgICB7IGlkOiBgYiR7Yml0fV9jb3V0YCwgbGFiZWw6ICdDbycsIG54OiBjeCAtIHN0ZXAgKiAwLjM1LCBueTogMC41NywgZGlyOiAnb3V0JywgbGFuZTogYml0IH1cbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gQ2FycnkgRmxhZyBDIHBpbiBvbiBmYXIgbGVmdFxuICAgIHRoaXMucGlucy5wdXNoKHsgaWQ6ICdmbGFnX2NfaW4nLCBsYWJlbDogJ0MnLCBueDogbGVmdE1hcmdpbiAtIDAuMDYsIG55OiAwLjU3LCBkaXI6ICdpbicgfSk7XG5cbiAgICBpZiAoY2ZnLm1vZGUgPT09ICdyaXBwbGUtOGJpdCcpIHtcbiAgICAgIHRoaXMuYnl0ZUEgPSAxNTsgLy8gMDAwMDExMTFcbiAgICAgIHRoaXMuYnl0ZUIgPSAwO1xuICAgICAgZm9yIChsZXQgYml0ID0gMDsgYml0IDwgNzsgYml0KyspIHtcbiAgICAgICAgdGhpcy5yZXF1aXJlZFdpcmVzLnB1c2goe1xuICAgICAgICAgIGZyb206IGBiJHtiaXR9X2NvdXRgLFxuICAgICAgICAgIHRvOiBgYiR7Yml0ICsgMX1fY2luYCxcbiAgICAgICAgICBoaW50OiBgQ2hhaW4gQ2FycnktT3V0IG9mIEJpdCAke2JpdH0gKENvKSB0byBDYXJyeS1JbiBvZiBCaXQgJHtiaXQgKyAxfSAoQ2luKS5gXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5yZXF1aXJlZFdpcmVzLnB1c2goe1xuICAgICAgICBmcm9tOiAnYjdfY291dCcsXG4gICAgICAgIHRvOiAnZmxhZ19jX2luJyxcbiAgICAgICAgaGludDogJ0Nvbm5lY3QgQml0IDcgQ2FycnktT3V0IChDbykgdG8gdGhlIENhcnJ5IEZsYWcgKEMpIHBpbiBvbiB0aGUgbGVmdC4nXG4gICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKGNmZy5tb2RlID09PSAndHdvcy1jb21wbGVtZW50Jykge1xuICAgICAgLy8gUHJlLXdpcmUgdGhlIDcgY2FycnkgbGlua3MgKyBDIGZsYWcgc28gcGxheWVyIGZvY3VzZXMgb24gU1VCL1R3bydzLUNvbXBsZW1lbnQgJiBaL04gZmxhZ3NcbiAgICAgIGZvciAobGV0IGJpdCA9IDA7IGJpdCA8IDc7IGJpdCsrKSB7XG4gICAgICAgIHRoaXMucGxhY2VkV2lyZXMucHVzaCh7IGZyb206IGBiJHtiaXR9X2NvdXRgLCB0bzogYGIke2JpdCArIDF9X2NpbmAgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLnBsYWNlZFdpcmVzLnB1c2goeyBmcm9tOiAnYjdfY291dCcsIHRvOiAnZmxhZ19jX2luJyB9KTtcblxuICAgICAgdGhpcy5ieXRlQSA9IDEyO1xuICAgICAgdGhpcy5ieXRlQiA9IDg7XG4gICAgICB0aGlzLnN1Yk1vZGUgPSB0cnVlO1xuXG4gICAgICAvLyBTVUIgc3dpdGNoIG9uIGJvdHRvbSByaWdodFxuICAgICAgdGhpcy5zd2l0Y2hlcy5wdXNoKHtcbiAgICAgICAgaWQ6ICdzd19zdWInLFxuICAgICAgICBsYWJlbDogJ1NVQicsXG4gICAgICAgIG54OiAwLjkzLFxuICAgICAgICBueTogMC43OCxcbiAgICAgICAgbnc6IDAuMSxcbiAgICAgICAgbmg6IDAuMTIsXG4gICAgICAgIGdldFZhbHVlOiAoKSA9PiAodGhpcy5zdWJNb2RlID8gMSA6IDApLFxuICAgICAgICB0b2dnbGU6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnN1Yk1vZGUgPSAhdGhpcy5zdWJNb2RlO1xuICAgICAgICB9LFxuICAgICAgICBjb2xvck9uOiAweGY1OWUwYlxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMucGlucy5wdXNoKFxuICAgICAgICB7IGlkOiAnc3ViX291dCcsIGxhYmVsOiAnU1VCJywgbng6IDAuODcsIG55OiAwLjc4LCBkaXI6ICdvdXQnIH0sXG4gICAgICAgIHsgaWQ6ICdzaWduX3RhcCcsIGxhYmVsOiAnUzcnLCBueDogbGVmdE1hcmdpbiArIHN0ZXAgKiAwLjUsIG55OiAwLjgyLCBkaXI6ICdvdXQnIH0sXG4gICAgICAgIHsgaWQ6ICdmbGFnX25faW4nLCBsYWJlbDogJ04nLCBueDogMC4wOCwgbnk6IDAuODIsIGRpcjogJ2luJyB9LFxuICAgICAgICB7IGlkOiAnemVyb190YXAnLCBsYWJlbDogJ1otQlVTJywgbng6IGxlZnRNYXJnaW4gKyBzdGVwICogMi41LCBueTogMC45MSwgZGlyOiAnb3V0JyB9LFxuICAgICAgICB7IGlkOiAnZmxhZ196X2luJywgbGFiZWw6ICdaJywgbng6IDAuMDgsIG55OiAwLjkxLCBkaXI6ICdpbicgfVxuICAgICAgKTtcblxuICAgICAgdGhpcy5yZXF1aXJlZFdpcmVzID0gW1xuICAgICAgICB7IGZyb206ICdzdWJfb3V0JywgdG86ICdiMF9jaW4nLCBoaW50OiBcIldpcmUgU1VCIGNvbnRyb2wgaW50byBCaXQgMCBDaW4gKGFkZHMgKzEgZm9yIFR3bydzLUNvbXBsZW1lbnQpLlwiIH0sXG4gICAgICAgIHsgZnJvbTogJ3NpZ25fdGFwJywgdG86ICdmbGFnX25faW4nLCBoaW50OiAnV2lyZSBCaXQgNyBTaWduIFRhcCAoUzcpIHRvIHRoZSBOZWdhdGl2ZSBGbGFnIChOKSBwaW4uJyB9LFxuICAgICAgICB7IGZyb206ICd6ZXJvX3RhcCcsIHRvOiAnZmxhZ196X2luJywgaGludDogJ1dpcmUgWmVybyBCdXMgKFotQlVTKSB0byB0aGUgWmVybyBGbGFnIChaKSBwaW4uJyB9XG4gICAgICBdO1xuICAgIH0gZWxzZSBpZiAoY2ZnLm1vZGUgPT09ICdvdmVyZmxvdy1oYXphcmQnIHx8IGNmZy5tb2RlID09PSAnb3JiaXRhbC1maW5hbGUnKSB7XG4gICAgICAvLyBDYXJyeSBjaGFpbjogZnVsbCBpbiBTdGFnZSA1LCAzIGJyb2tlbiBsaW5rcyBpbiBTdGFnZSA2XG4gICAgICBjb25zdCBicm9rZW5TZXQgPSBjZmcubW9kZSA9PT0gJ29yYml0YWwtZmluYWxlJyA/IG5ldyBTZXQoWzIsIDVdKSA6IG5ldyBTZXQ8bnVtYmVyPigpO1xuICAgICAgZm9yIChsZXQgYml0ID0gMDsgYml0IDwgNzsgYml0KyspIHtcbiAgICAgICAgaWYgKCFicm9rZW5TZXQuaGFzKGJpdCkpIHtcbiAgICAgICAgICB0aGlzLnBsYWNlZFdpcmVzLnB1c2goeyBmcm9tOiBgYiR7Yml0fV9jb3V0YCwgdG86IGBiJHtiaXQgKyAxfV9jaW5gIH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMucmVxdWlyZWRXaXJlcy5wdXNoKHtcbiAgICAgICAgICAgIGZyb206IGBiJHtiaXR9X2NvdXRgLFxuICAgICAgICAgICAgdG86IGBiJHtiaXQgKyAxfV9jaW5gLFxuICAgICAgICAgICAgaGludDogYFJlcGFpciBkYW1hZ2VkIGNhcnJ5IHRyYWNlOiBCaXQgJHtiaXR9IENvIFx1MjE5MiBCaXQgJHtiaXQgKyAxfSBDaW4uYFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpZiAoY2ZnLm1vZGUgPT09ICdvdmVyZmxvdy1oYXphcmQnKSB7XG4gICAgICAgIHRoaXMucGxhY2VkV2lyZXMucHVzaCh7IGZyb206ICdiN19jb3V0JywgdG86ICdmbGFnX2NfaW4nIH0pO1xuICAgICAgICB0aGlzLmJ5dGVBID0gODA7IC8vIDAxMDEwMDAwXG4gICAgICAgIHRoaXMuYnl0ZUIgPSA2NDsgLy8gMDEwMDAwMDAgLT4gMTQ0IChvdmVyZmxvdyEpXG4gICAgICAgIHRoaXMuc3ViTW9kZSA9IGZhbHNlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5yZXF1aXJlZFdpcmVzLnB1c2goe1xuICAgICAgICAgIGZyb206ICdiN19jb3V0JyxcbiAgICAgICAgICB0bzogJ2ZsYWdfY19pbicsXG4gICAgICAgICAgaGludDogJ1JlY29ubmVjdCBCaXQgNyBDYXJyeS1PdXQgKENvKSB0byBGbGFnIEMuJ1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5ieXRlQSA9IDk2OyAvLyAwMTEwMDAwMFxuICAgICAgICB0aGlzLmJ5dGVCID0gNjQ7IC8vIDAxMDAwMDAwIC0+IDE2MCAob3ZlcmZsb3chKVxuICAgICAgICB0aGlzLnN1Yk1vZGUgPSBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gT3ZlcmZsb3cgWE9SIGdhdGUgb24gbGVmdC10b3AgJiBCYWNrdXAgQmF0dGVyeSBvbiBsZWZ0LWJvdHRvbVxuICAgICAgdGhpcy5jaGlwcy5wdXNoKFxuICAgICAgICB7XG4gICAgICAgICAga2V5OiAnZ2F0ZV94b3InLFxuICAgICAgICAgIGxhYmVsOiAnT1ZGIFhPUicsXG4gICAgICAgICAgc3VibGFiZWw6ICdDaW43IFx1MjI5NSBDb3V0NycsXG4gICAgICAgICAgbng6IDAuMDc1LFxuICAgICAgICAgIG55OiAwLjI4LFxuICAgICAgICAgIG53OiAwLjEyNSxcbiAgICAgICAgICBuaDogMC4xNSxcbiAgICAgICAgICBhY2NlbnQ6IDB4ZWY0NDQ0XG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBrZXk6ICdiYXR0ZXJ5X21vZHVsZScsXG4gICAgICAgICAgbGFiZWw6ICdCQUNLVVAgUFdSJyxcbiAgICAgICAgICBzdWJsYWJlbDogJzVWIFJlc2VydmUnLFxuICAgICAgICAgIG54OiAwLjA3NSxcbiAgICAgICAgICBueTogMC43OCxcbiAgICAgICAgICBudzogMC4xMjUsXG4gICAgICAgICAgbmg6IDAuMTYsXG4gICAgICAgICAgYWNjZW50OiAweDEwYjk4MVxuICAgICAgICB9XG4gICAgICApO1xuXG4gICAgICB0aGlzLnN3aXRjaGVzLnB1c2goe1xuICAgICAgICBpZDogJ3N3X3N1YicsXG4gICAgICAgIGxhYmVsOiAnU1VCJyxcbiAgICAgICAgbng6IDAuOTMsXG4gICAgICAgIG55OiAwLjg3LFxuICAgICAgICBudzogMC4xLFxuICAgICAgICBuaDogMC4xMSxcbiAgICAgICAgZ2V0VmFsdWU6ICgpID0+ICh0aGlzLnN1Yk1vZGUgPyAxIDogMCksXG4gICAgICAgIHRvZ2dsZTogKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc3ViTW9kZSA9ICF0aGlzLnN1Yk1vZGU7XG4gICAgICAgIH0sXG4gICAgICAgIGNvbG9yT246IDB4ZjU5ZTBiXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5waW5zLnB1c2goXG4gICAgICAgIHsgaWQ6ICdvdmZfaW4xJywgbGFiZWw6ICdDNicsIG54OiAwLjE0NSwgbnk6IDAuMjQsIGRpcjogJ2luJyB9LFxuICAgICAgICB7IGlkOiAnb3ZmX2luMicsIGxhYmVsOiAnQzcnLCBueDogMC4xNDUsIG55OiAwLjM0LCBkaXI6ICdpbicgfSxcbiAgICAgICAgeyBpZDogJ292Zl9vdXQnLCBsYWJlbDogJ1YnLCBueDogMC4wNzUsIG55OiAwLjQ2LCBkaXI6ICdvdXQnIH0sXG4gICAgICAgIHsgaWQ6ICdmbGFnX3ZfaW4nLCBsYWJlbDogJ09WRicsIG54OiAwLjA3NSwgbnk6IDAuNTksIGRpcjogJ2luJyB9LFxuICAgICAgICB7IGlkOiAncHdyX291dCcsIGxhYmVsOiAnNVYrJywgbng6IDAuMTQ1LCBueTogMC43OCwgZGlyOiAncG93ZXItb3V0JyB9LFxuICAgICAgICB7IGlkOiAncHdyX2luJywgbGFiZWw6ICdQV1ItSU4nLCBueDogbGVmdE1hcmdpbiArIHN0ZXAgKiAyLjAsIG55OiAwLjQ1LCBkaXI6ICdwb3dlci1pbicgfVxuICAgICAgKTtcblxuICAgICAgaWYgKGNmZy5tb2RlID09PSAnb3ZlcmZsb3ctaGF6YXJkJykge1xuICAgICAgICB0aGlzLnJlcXVpcmVkV2lyZXMucHVzaChcbiAgICAgICAgICB7IGZyb206ICdiNl9jb3V0JywgdG86ICdvdmZfaW4xJywgaGludDogJ1dpcmUgQml0IDYgQ2FycnktT3V0IChpbnRvIEJpdCA3KSB0byBPVkYgWE9SIHBpbiBDNi4nIH0sXG4gICAgICAgICAgeyBmcm9tOiAnYjdfY291dCcsIHRvOiAnb3ZmX2luMicsIGhpbnQ6ICdXaXJlIEJpdCA3IENhcnJ5LU91dCB0byBPVkYgWE9SIHBpbiBDNy4nIH0sXG4gICAgICAgICAgeyBmcm9tOiAnb3ZmX291dCcsIHRvOiAnZmxhZ192X2luJywgaGludDogJ1dpcmUgT1ZGIFhPUiBvdXRwdXQgKFYpIHRvIHRoZSBPdmVyZmxvdyBGbGFnIChPVkYpIHBpbi4nIH1cbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucGxhY2VkV2lyZXMucHVzaChcbiAgICAgICAgICB7IGZyb206ICdiNl9jb3V0JywgdG86ICdvdmZfaW4xJyB9LFxuICAgICAgICAgIHsgZnJvbTogJ2I3X2NvdXQnLCB0bzogJ292Zl9pbjInIH1cbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5yZXF1aXJlZFdpcmVzLnB1c2goe1xuICAgICAgICAgIGZyb206ICdvdmZfb3V0JyxcbiAgICAgICAgICB0bzogJ2ZsYWdfdl9pbicsXG4gICAgICAgICAgaGludDogJ1dpcmUgT1ZGIFhPUiBvdXRwdXQgKFYpIHRvIHRoZSBPdmVyZmxvdyBGbGFnIChPVkYpIHBpbi4nXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaXNXaXJlUGxhY2VkKGE6IHN0cmluZywgYjogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMucGxhY2VkV2lyZXMuc29tZShcbiAgICAgICh3KSA9PiAody5mcm9tID09PSBhICYmIHcudG8gPT09IGIpIHx8ICh3LmZyb20gPT09IGIgJiYgdy50byA9PT0gYSlcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXROZXh0UmVxdWlyZWRXaXJlKCk6IFdpcmVTcGVjIHwgbnVsbCB7XG4gICAgLy8gSWYgcG93ZXIgb3V0YWdlIGlzIGFjdGl2ZSwgcHJpb3JpdGl6ZSBiYWNrdXAgYmF0dGVyeSB3aXJlIVxuICAgIGlmICh0aGlzLnBvd2VyT3V0YWdlQWN0aXZlICYmICF0aGlzLnBvd2VyUmVzdG9yZWQpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGZyb206ICdwd3Jfb3V0JyxcbiAgICAgICAgdG86ICdwd3JfaW4nLFxuICAgICAgICBoaW50OiAnUE9XRVIgU1VSR0UhIERyYWcgYSB3aXJlIGZyb20gQmFja3VwIEJhdHRlcnkgKDVWKykgdG8gdGhlIGZsaWNrZXJpbmcgUFdSLUlOIHBhZCEnLFxuICAgICAgICBpc1Bvd2VyOiB0cnVlXG4gICAgICB9O1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHNwZWMgb2YgdGhpcy5yZXF1aXJlZFdpcmVzKSB7XG4gICAgICBpZiAoIXRoaXMuaXNXaXJlUGxhY2VkKHNwZWMuZnJvbSwgc3BlYy50bykpIHtcbiAgICAgICAgcmV0dXJuIHNwZWM7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBhdHRlbXB0Q29ubmVjdFBpbnMoaWRBOiBzdHJpbmcsIGlkQjogc3RyaW5nKTogdm9pZCB7XG4gICAgLy8gMS4gQ2hlY2sgYmFja3VwIGJhdHRlcnkgcG93ZXIgd2lyZSBmaXJzdFxuICAgIGlmIChcbiAgICAgIHRoaXMucG93ZXJPdXRhZ2VBY3RpdmUgJiZcbiAgICAgICF0aGlzLnBvd2VyUmVzdG9yZWQgJiZcbiAgICAgICgoaWRBID09PSAncHdyX291dCcgJiYgaWRCID09PSAncHdyX2luJykgfHwgKGlkQSA9PT0gJ3B3cl9pbicgJiYgaWRCID09PSAncHdyX291dCcpKVxuICAgICkge1xuICAgICAgdGhpcy5wbGFjZWRXaXJlcy5wdXNoKHsgZnJvbTogJ3B3cl9vdXQnLCB0bzogJ3B3cl9pbicsIGlzUG93ZXI6IHRydWUgfSk7XG4gICAgICB0aGlzLnBvd2VyUmVzdG9yZWQgPSB0cnVlO1xuICAgICAgdGhpcy5wb3dlck91dGFnZUFjdGl2ZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zY29yZSArPSAxNTA7XG4gICAgICBnYW1lQXVkaW8ucGxheSgnY2hpbWVfc3VjY2VzcycsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICBjb25zdCBwID0gdGhpcy5nZXRQaW5TY3JlZW5Qb3MoJ3B3cl9pbicpO1xuICAgICAgdGhpcy5zcGF3blNwYXJrcyhwLngsIHAueSwgMHgxMGI5ODEsIDIyKTtcbiAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdCYWNrdXAgcG93ZXIgb25saW5lISBCaXRzIDRcdTIwMTM3IHN0YWJpbGl6ZWQgKCsxNTAgcHRzKScsICdzdWNjZXNzJywgMjIwMCk7XG4gICAgICB0aGlzLm9uQ2lyY3VpdFN0YXRlQ2hhbmdlZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDIuIENoZWNrIGlmIGFscmVhZHkgcGxhY2VkXG4gICAgaWYgKHRoaXMuaXNXaXJlUGxhY2VkKGlkQSwgaWRCKSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDMuIENoZWNrIGlmIG1hdGNoZXMgYW55IHJlcXVpcmVkIHdpcmUgc3BlYyAoZWl0aGVyIGRpcmVjdGlvbilcbiAgICBjb25zdCBtYXRjaCA9IHRoaXMucmVxdWlyZWRXaXJlcy5maW5kKFxuICAgICAgKHNwZWMpID0+IChzcGVjLmZyb20gPT09IGlkQSAmJiBzcGVjLnRvID09PSBpZEIpIHx8IChzcGVjLmZyb20gPT09IGlkQiAmJiBzcGVjLnRvID09PSBpZEEpXG4gICAgKTtcblxuICAgIGlmIChtYXRjaCkge1xuICAgICAgdGhpcy5wbGFjZWRXaXJlcy5wdXNoKHsgZnJvbTogbWF0Y2guZnJvbSwgdG86IG1hdGNoLnRvIH0pO1xuICAgICAgdGhpcy5zY29yZSArPSA1MDtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCd3aXJlX3NuYXAnLCB7IHZvbHVtZTogMC43NSwgaml0dGVyOiAwLjA4IH0pO1xuICAgICAgY29uc3QgdGFyZ2V0UG9zID0gdGhpcy5nZXRQaW5TY3JlZW5Qb3MobWF0Y2gudG8pO1xuICAgICAgdGhpcy5zcGF3blNwYXJrcyh0YXJnZXRQb3MueCwgdGFyZ2V0UG9zLnksIDB4MzhiZGY4LCAxMik7XG4gICAgICB0aGlzLm9uQ2lyY3VpdFN0YXRlQ2hhbmdlZCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIDQuIFdpcmluZyBlcnJvciAtPiBoYXJtbGVzcyBncmFwaGljYWwgc3BhcmsgKyBpbnN0YW50IGJvYXJkIHJlc2V0IVxuICAgIGNvbnN0IGVyclBvcyA9IHRoaXMuZ2V0UGluU2NyZWVuUG9zKGlkQik7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhlcnJQb3MueCwgZXJyUG9zLnksIDB4ZjU5ZTBiLCAyOCk7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhlcnJQb3MueCwgZXJyUG9zLnksIDB4ZWY0NDQ0LCAxNik7XG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ3NwYXJrX2Vycm9yJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdCgnSGFybWxlc3Mgc2hvcnQtY2lyY3VpdCBzcGFyayEgQm9hcmQgcmVzZXQgZm9yIGluc3RhbnQgcmV0cnkuJywgJ2Vycm9yJywgMjEwMCk7XG4gICAgdGhpcy5yZXNldEZsYXNoVGltZXIgPSAwLjM1O1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDYXJyeUxpbmtlZE1hc2soKTogYm9vbGVhbltdIHtcbiAgICBjb25zdCBtYXNrOiBib29sZWFuW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDc7IGkrKykge1xuICAgICAgbWFzay5wdXNoKHRoaXMuaXNXaXJlUGxhY2VkKGBiJHtpfV9jb3V0YCwgYGIke2kgKyAxfV9jaW5gKSk7XG4gICAgfVxuICAgIHJldHVybiBtYXNrO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRQb3dlcmVkTWFzaygpOiBib29sZWFuW10ge1xuICAgIGNvbnN0IHVwcGVyUG93ZXJlZCA9ICF0aGlzLnBvd2VyT3V0YWdlQWN0aXZlIHx8IHRoaXMucG93ZXJSZXN0b3JlZDtcbiAgICByZXR1cm4gW3RydWUsIHRydWUsIHRydWUsIHRydWUsIHVwcGVyUG93ZXJlZCwgdXBwZXJQb3dlcmVkLCB1cHBlclBvd2VyZWQsIHVwcGVyUG93ZXJlZF07XG4gIH1cblxuICBwcml2YXRlIG9uQ2lyY3VpdFN0YXRlQ2hhbmdlZCgpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSB0aGlzLmdldEN1cnJlbnRTdGFnZUNvbmZpZygpO1xuICAgIGNvbnN0IG5leHRXaXJlID0gdGhpcy5nZXROZXh0UmVxdWlyZWRXaXJlKCk7XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3dpcmluZycgJiYgIW5leHRXaXJlKSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ3Rlc3RpbmcnO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ2NoaW1lX3N1Y2Nlc3MnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgIGlmIChjZmcubW9kZSA9PT0gJ292ZXJmbG93LWhhemFyZCcgfHwgY2ZnLm1vZGUgPT09ICdvcmJpdGFsLWZpbmFsZScpIHtcbiAgICAgICAgLy8gVHJpZ2dlciBwb3dlciBpbnRlcmZlcmVuY2Ugc2hvcnRseSBhZnRlciB3aXJpbmcgY29tcGxldGVzXG4gICAgICAgIHRoaXMub3V0YWdlVGltZXIgPSAxLjQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ29tcHV0ZSBsaXZlIGxvZ2ljIG91dHB1dHMgJiBmbGFnc1xuICAgIGlmIChjZmcubW9kZSA9PT0gJ2hhbGYtYWRkZXInKSB7XG4gICAgICBjb25zdCBzdW1XaXJlZCA9XG4gICAgICAgIHRoaXMuaXNXaXJlUGxhY2VkKCdpbl9hJywgJ3hvcl9pbjEnKSAmJlxuICAgICAgICB0aGlzLmlzV2lyZVBsYWNlZCgnaW5fYicsICd4b3JfaW4yJykgJiZcbiAgICAgICAgdGhpcy5pc1dpcmVQbGFjZWQoJ3hvcl9vdXQnLCAnbGVkX3N1bScpO1xuICAgICAgY29uc3QgY2FycnlXaXJlZCA9XG4gICAgICAgIHRoaXMuaXNXaXJlUGxhY2VkKCdpbl9hJywgJ2FuZF9pbjEnKSAmJlxuICAgICAgICB0aGlzLmlzV2lyZVBsYWNlZCgnaW5fYicsICdhbmRfaW4yJykgJiZcbiAgICAgICAgdGhpcy5pc1dpcmVQbGFjZWQoJ2FuZF9vdXQnLCAnbGVkX2NhcnJ5Jyk7XG4gICAgICBjb25zdCBzdW0gPSBzdW1XaXJlZCA/IHRoaXMuYml0QSBeIHRoaXMuYml0QiA6IDA7XG4gICAgICBjb25zdCBjYXJyeSA9IGNhcnJ5V2lyZWQgPyB0aGlzLmJpdEEgJiB0aGlzLmJpdEIgOiAwO1xuICAgICAgdGhpcy5jdXJyZW50RmxhZ3MgPSB7XG4gICAgICAgIHplcm86IHN1bSA9PT0gMCAmJiBjYXJyeSA9PT0gMCxcbiAgICAgICAgbmVnYXRpdmU6IGZhbHNlLFxuICAgICAgICBjYXJyeTogY2FycnkgPT09IDEsXG4gICAgICAgIG92ZXJmbG93OiBmYWxzZVxuICAgICAgfTtcblxuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICd0ZXN0aW5nJyAmJiB0aGlzLmJpdEEgPT09IDEgJiYgdGhpcy5iaXRCID09PSAxKSB7XG4gICAgICAgIHRoaXMuY29tcGxldGVTdGFnZSgnSGFsZi1BZGRlciB2ZXJpZmllZCEgMSArIDEgPSAxMCAoU3VtPTAsIENhcnJ5PTEpLicpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoY2ZnLm1vZGUgPT09ICdmdWxsLWFkZGVyJykge1xuICAgICAgY29uc3QgYWxsV2lyZWQgPSB0aGlzLnBoYXNlID09PSAndGVzdGluZyc7XG4gICAgICBjb25zdCB0b3RhbCA9IHRoaXMuYml0QSArIHRoaXMuYml0QiArIHRoaXMuYml0Q2luO1xuICAgICAgY29uc3Qgc3VtID0gYWxsV2lyZWQgPyB0b3RhbCAmIDEgOiAwO1xuICAgICAgY29uc3QgY291dCA9IGFsbFdpcmVkID8gKHRvdGFsID4+IDEpICYgMSA6IDA7XG4gICAgICB0aGlzLmN1cnJlbnRGbGFncyA9IHtcbiAgICAgICAgemVybzogc3VtID09PSAwICYmIGNvdXQgPT09IDAsXG4gICAgICAgIG5lZ2F0aXZlOiBmYWxzZSxcbiAgICAgICAgY2Fycnk6IGNvdXQgPT09IDEsXG4gICAgICAgIG92ZXJmbG93OiBmYWxzZVxuICAgICAgfTtcblxuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICd0ZXN0aW5nJyAmJiB0aGlzLmJpdEEgPT09IDEgJiYgdGhpcy5iaXRCID09PSAxICYmIHRoaXMuYml0Q2luID09PSAxKSB7XG4gICAgICAgIHRoaXMuY29tcGxldGVTdGFnZSgnRnVsbC1BZGRlciB2ZXJpZmllZCEgMSArIDEgKyAxID0gMTEgKFN1bT0xLCBDb3V0PTEpLicpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBhbHUgPSBjb21wdXRlQWx1OChcbiAgICAgICAgdGhpcy5ieXRlQSxcbiAgICAgICAgdGhpcy5ieXRlQixcbiAgICAgICAgdGhpcy5zdWJNb2RlICYmIChjZmcubW9kZSA9PT0gJ3R3b3MtY29tcGxlbWVudCcgPyB0aGlzLmlzV2lyZVBsYWNlZCgnc3ViX291dCcsICdiMF9jaW4nKSA6IHRydWUpLFxuICAgICAgICB0aGlzLmdldENhcnJ5TGlua2VkTWFzaygpLFxuICAgICAgICB0aGlzLmdldFBvd2VyZWRNYXNrKClcbiAgICAgICk7XG4gICAgICB0aGlzLmN1cnJlbnRGbGFncyA9IHsgLi4uYWx1LmZsYWdzIH07XG4gICAgICBpZiAoYWx1LmZsYWdzLmNhcnJ5KSB7XG4gICAgICAgIGdhbWVBdWRpby5wbGF5KCdwdWxzZV9odW0nLCB7IHZvbHVtZTogMC4zNSB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN5bmNVaSgpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJDYXRjaE92ZXJmbG93KCk6IHZvaWQge1xuICAgIGNvbnN0IGNmZyA9IHRoaXMuZ2V0Q3VycmVudFN0YWdlQ29uZmlnKCk7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICd0ZXN0aW5nJyB8fCAhdGhpcy5jdXJyZW50RmxhZ3Mub3ZlcmZsb3cgfHwgdGhpcy5wb3dlck91dGFnZUFjdGl2ZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5vdmVyZmxvd0NhdWdodCA9IHRydWU7XG4gICAgdGhpcy5zY29yZSArPSAyNTA7XG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ2NoaW1lX3N1Y2Nlc3MnLCB7IHZvbHVtZTogMC44IH0pO1xuICAgIHRoaXMuc3Bhd25DZWxlYnJhdGlvbkJ1cnN0KDAuNSwgMC41LCAyNCk7XG4gICAgdGhpcy51aS5zaG93VG9hc3QoJzgtQml0IE92ZXJmbG93IEJ1ZyBDYXVnaHQhIFJvY2tldCBndWlkYW5jZSBwcm90ZWN0ZWQgKCsyNTAgcHRzKScsICdzdWNjZXNzJywgMjYwMCk7XG5cbiAgICBpZiAoY2ZnLm1vZGUgPT09ICdvdmVyZmxvdy1oYXphcmQnKSB7XG4gICAgICB0aGlzLnN1YlN0ZXAgPSAxO1xuICAgICAgLy8gR2l2ZSBwbGF5ZXIgYSBjbGVhbiBmb2xsb3ctdXAgdGFyZ2V0OiBsb3dlciBCIHNvIEErQiBpcyBzYWZlICgrODAgKyArMTYgPSArOTYpXG4gICAgICB0aGlzLmJ5dGVBID0gODA7XG4gICAgICB0aGlzLmJ5dGVCID0gNjQ7XG4gICAgfSBlbHNlIGlmIChjZmcubW9kZSA9PT0gJ29yYml0YWwtZmluYWxlJykge1xuICAgICAgdGhpcy5zdWJTdGVwID0gMTtcbiAgICAgIC8vIFNldCB1cCBmaW5hbCBUd28ncy1Db21wbGVtZW50IG9yYml0YWwgYnVybjogQT00MiwgQj0xMCwgU1VCPTEgLT4gKzMyXG4gICAgICB0aGlzLmJ5dGVBID0gNDI7XG4gICAgICB0aGlzLmJ5dGVCID0gMjsgLy8gcGxheWVyIHNldHMgQjM9MSAoMTApICYgU1VCPTEgLT4gNDIgLSAxMCA9IDMyXG4gICAgICB0aGlzLnN1Yk1vZGUgPSB0cnVlO1xuICAgIH1cbiAgICB0aGlzLm9uQ2lyY3VpdFN0YXRlQ2hhbmdlZCgpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTdWJtaXRUZWxlbWV0cnkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICd0ZXN0aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBvd2VyT3V0YWdlQWN0aXZlKSB7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdCgnUG93ZXIgZ3JpZCB1bnN0YWJsZSEgV2lyZSBCYWNrdXAgQmF0dGVyeSAoNVYrKSB0byBQV1ItSU4gZmlyc3QhJywgJ3dhcm4nKTtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCdwb3dlcl9mbGlja2VyJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBjZmcgPSB0aGlzLmdldEN1cnJlbnRTdGFnZUNvbmZpZygpO1xuICAgIGNvbnN0IGFsdSA9IGNvbXB1dGVBbHU4KFxuICAgICAgdGhpcy5ieXRlQSxcbiAgICAgIHRoaXMuYnl0ZUIsXG4gICAgICB0aGlzLnN1Yk1vZGUsXG4gICAgICB0aGlzLmdldENhcnJ5TGlua2VkTWFzaygpLFxuICAgICAgdGhpcy5nZXRQb3dlcmVkTWFzaygpXG4gICAgKTtcblxuICAgIGlmIChjZmcubW9kZSA9PT0gJ3JpcHBsZS04Yml0Jykge1xuICAgICAgaWYgKGFsdS51bnNpZ25lZFN1bSA9PT0gMTYgJiYgdGhpcy5ieXRlQSA9PT0gMTUgJiYgdGhpcy5ieXRlQiA9PT0gMSkge1xuICAgICAgICB0aGlzLmNvbXBsZXRlU3RhZ2UoJzgtQml0IFJpcHBsZS1DYXJyeSB2ZXJpZmllZCEgMTUgKyAxID0gMTYgY2FzY2FkZWQgYWNyb3NzIDQgYml0cyEnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KGBDdXJyZW50IG91dHB1dCBpcyAke2FsdS51bnNpZ25lZFN1bX0uIFNldCBCMCA9IDEgc28gMTUgKyAxID0gMTYhYCwgJ3dhcm4nKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGNmZy5tb2RlID09PSAndHdvcy1jb21wbGVtZW50Jykge1xuICAgICAgaWYgKHRoaXMuc3ViU3RlcCA9PT0gMCkge1xuICAgICAgICBpZiAodGhpcy5zdWJNb2RlICYmIGFsdS5mbGFncy56ZXJvICYmIHRoaXMuYnl0ZUEgPiAwKSB7XG4gICAgICAgICAgdGhpcy5zdWJTdGVwID0gMTtcbiAgICAgICAgICB0aGlzLnNjb3JlICs9IDIwMDtcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheSgnY2hpbWVfc3VjY2VzcycsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1plcm8gRmxhZyAoWj0xKSB2ZXJpZmllZCEgTm93IGNvbXB1dGUgYSBuZWdhdGl2ZSBidXJuICg1IFx1MjIxMiAxMCA9IFx1MjIxMjUpLicsICdzdWNjZXNzJywgMjYwMCk7XG4gICAgICAgICAgdGhpcy5ieXRlQSA9IDU7XG4gICAgICAgICAgdGhpcy5ieXRlQiA9IDI7XG4gICAgICAgICAgdGhpcy5zdWJNb2RlID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLm9uQ2lyY3VpdFN0YXRlQ2hhbmdlZCgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KCdFbmFibGUgU1VCIGFuZCBtYXRjaCBBID0gQiAoZmxpcCBCMiBPTiBmb3IgMTIgXHUyMjEyIDEyID0gMCkgc28gWiA9IDEhJywgJ3dhcm4nKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaWYgKHRoaXMuc3ViTW9kZSAmJiBhbHUuZmxhZ3MubmVnYXRpdmUgJiYgYWx1LnNpZ25lZFN1bSA9PT0gLTUpIHtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlU3RhZ2UoXCJUd28ncy1Db21wbGVtZW50ICYgTmVnYXRpdmUgRmxhZyAoTj0xKSB2ZXJpZmllZCEgNSBcdTIyMTIgMTAgPSBcdTIyMTI1LlwiKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnVpLnNob3dUb2FzdChgT3V0cHV0IGlzICR7YWx1LnNpZ25lZFN1bX0uIFNldCBCID0gMTAgKGZsaXAgQjMgT04pIGZvciA1IFx1MjIxMiAxMCA9IFx1MjIxMjUhYCwgJ3dhcm4nKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoY2ZnLm1vZGUgPT09ICdvdmVyZmxvdy1oYXphcmQnKSB7XG4gICAgICBpZiAoIXRoaXMub3ZlcmZsb3dDYXVnaHQpIHtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ092ZXJmbG93IGRldGVjdGVkIChWPTEpISBDbGljayBDQVRDSCBPVkVSRkxPVyBmaXJzdCEnLCAnZXJyb3InKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCFhbHUuZmxhZ3Mub3ZlcmZsb3cgJiYgYWx1LnNpZ25lZFN1bSA+IDAgJiYgYWx1LnNpZ25lZFN1bSA8PSAxMjcpIHtcbiAgICAgICAgdGhpcy5jb21wbGV0ZVN0YWdlKGBTYWZlIHRocnVzdCAoKyR7YWx1LnNpZ25lZFN1bX0pIHRyYW5zbWl0dGVkIHdpdGggViA9IDAhIFJvY2tldCBlbnRlcnMgTG93IE9yYml0IWApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ1N0aWxsIG92ZXJmbG93aW5nISBGbGlwIEI2IE9GRiBzbyBBICsgQiBzdGF5cyA8PSArMTI3IChWID0gMCkuJywgJ3dhcm4nKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGNmZy5tb2RlID09PSAnb3JiaXRhbC1maW5hbGUnKSB7XG4gICAgICBpZiAoIXRoaXMub3ZlcmZsb3dDYXVnaHQpIHtcbiAgICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ0NhdGNoIHRoZSBpbmNvbWluZyBvdmVyZmxvdyBzcGlrZSBmaXJzdCEnLCAnZXJyb3InKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3ViTW9kZSAmJiBhbHUuc2lnbmVkU3VtID09PSAzMiAmJiAhYWx1LmZsYWdzLm92ZXJmbG93KSB7XG4gICAgICAgIHRoaXMuY29tcGxldGVTdGFnZSgnRmluYWwgT3JiaXRhbCBCdXJuICgrMzIgXHUwMzk0dikgdmVyaWZpZWQhIFJvY2tldCBhY2hpZXZlZCBTdGFibGUgT3JiaXQhJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdChgQ3VycmVudCBcdTAzOTR2IGlzICR7YWx1LnNpZ25lZFN1bX0uIEtlZXAgU1VCPTEgYW5kIHNldCBCPTEwIChmbGlwIEIzIE9OKSBmb3IgNDIgXHUyMjEyIDEwID0gKzMyIWAsICd3YXJuJyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZVN0YWdlKG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29tcGxldGUnKSByZXR1cm47XG4gICAgdGhpcy5waGFzZSA9ICdjb21wbGV0ZSc7XG4gICAgdGhpcy5zY29yZSArPSAzMDAgKyBNYXRoLnJvdW5kKHRoaXMudGltZUxlZnQgKiAyKTtcbiAgICB0aGlzLm9uUGVyc2lzdChNYXRoLm1pbihTVEFHRVMubGVuZ3RoLCB0aGlzLnN0YWdlSW5kZXggKyAxKSwgdGhpcy5zY29yZSk7XG5cbiAgICBnYW1lQXVkaW8ucGxheSgnc3RhZ2VfbGF1bmNoJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ2NoaW1lX3N1Y2Nlc3MnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdChtZXNzYWdlLCAnc3VjY2VzcycsIDI4MDApO1xuICAgIHRoaXMuc3Bhd25DZWxlYnJhdGlvbkJ1cnN0KDAuNSwgMC41LCA0OCk7XG4gICAgdGhpcy5zdGFnZUFkdmFuY2VUaW1lciA9IDIuMDtcbiAgICB0aGlzLnN5bmNVaSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jVWkoKTogdm9pZCB7XG4gICAgY29uc3QgY2ZnID0gdGhpcy5nZXRDdXJyZW50U3RhZ2VDb25maWcoKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVRvcEh1ZChjZmcuaW5kZXgsIFNUQUdFUy5sZW5ndGgsIGNmZy5uYW1lLCB0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnVpLnVwZGF0ZVRpbWVyKHRoaXMudGltZUxlZnQsIGNmZy50aW1lTGltaXRTZWMgPiAwICYmIHRoaXMuc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJyk7XG5cbiAgICBsZXQgYVRleHQgPSBTdHJpbmcodGhpcy5iaXRBKTtcbiAgICBsZXQgYlRleHQgPSBTdHJpbmcodGhpcy5iaXRCKTtcbiAgICBsZXQgb3V0VGV4dCA9ICcwJztcbiAgICBsZXQgZ29hbFRleHQgPSBjZmcuZ29hbFN1bW1hcnk7XG5cbiAgICBpZiAoY2ZnLm1vZGUgPT09ICdoYWxmLWFkZGVyJykge1xuICAgICAgY29uc3Qgc3VtID0gdGhpcy5waGFzZSA9PT0gJ3Rlc3RpbmcnID8gdGhpcy5iaXRBIF4gdGhpcy5iaXRCIDogMDtcbiAgICAgIGNvbnN0IGNhcnJ5ID0gdGhpcy5waGFzZSA9PT0gJ3Rlc3RpbmcnID8gdGhpcy5iaXRBICYgdGhpcy5iaXRCIDogMDtcbiAgICAgIG91dFRleHQgPSBgUzoke3N1bX0gQzoke2NhcnJ5fWA7XG4gICAgfSBlbHNlIGlmIChjZmcubW9kZSA9PT0gJ2Z1bGwtYWRkZXInKSB7XG4gICAgICBhVGV4dCA9IGAke3RoaXMuYml0QX0gKENpbjoke3RoaXMuYml0Q2lufSlgO1xuICAgICAgY29uc3QgdG90ID0gdGhpcy5iaXRBICsgdGhpcy5iaXRCICsgdGhpcy5iaXRDaW47XG4gICAgICBvdXRUZXh0ID0gdGhpcy5waGFzZSA9PT0gJ3Rlc3RpbmcnID8gYFM6JHt0b3QgJiAxfSBDbzokeyh0b3QgPj4gMSkgJiAxfWAgOiAnV2lyaW5nLi4uJztcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgYWx1ID0gY29tcHV0ZUFsdTgoXG4gICAgICAgIHRoaXMuYnl0ZUEsXG4gICAgICAgIHRoaXMuYnl0ZUIsXG4gICAgICAgIHRoaXMuc3ViTW9kZSxcbiAgICAgICAgdGhpcy5nZXRDYXJyeUxpbmtlZE1hc2soKSxcbiAgICAgICAgdGhpcy5nZXRQb3dlcmVkTWFzaygpXG4gICAgICApO1xuICAgICAgaWYgKGNmZy5tb2RlID09PSAncmlwcGxlLThiaXQnKSB7XG4gICAgICAgIGFUZXh0ID0gYCR7dGhpcy5ieXRlQX0gKCR7dG9CaW5hcnk4KHRoaXMuYnl0ZUEpLnNsaWNlKDQpfSlgO1xuICAgICAgICBiVGV4dCA9IGAke3RoaXMuYnl0ZUJ9ICgke3RvQmluYXJ5OCh0aGlzLmJ5dGVCKS5zbGljZSg0KX0pYDtcbiAgICAgICAgb3V0VGV4dCA9IGAke2FsdS51bnNpZ25lZFN1bX0gKCR7dG9CaW5hcnk4KGFsdS51bnNpZ25lZFN1bSl9KWA7XG4gICAgICAgIGdvYWxUZXh0ID0gdGhpcy5waGFzZSA9PT0gJ3dpcmluZycgPyAnQ2hhaW4gOCBDYXJyeSBMaW5lcycgOiAnU2V0IEIwPTEgKDE1KzE9MTYpJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFUZXh0ID0gYCR7YWx1LnNpZ25lZEF9ICgke3RvQmluYXJ5OCh0aGlzLmJ5dGVBKX0pYDtcbiAgICAgICAgYlRleHQgPSBgJHt0aGlzLnN1Yk1vZGUgPyAnXHUyMjEyJyA6ICcrJ30ke2FsdS5zaWduZWRCfWA7XG4gICAgICAgIG91dFRleHQgPSBgJHthbHUuc2lnbmVkU3VtID49IDAgPyAnKycgOiAnJ30ke2FsdS5zaWduZWRTdW19YDtcbiAgICAgICAgaWYgKGNmZy5tb2RlID09PSAndHdvcy1jb21wbGVtZW50Jykge1xuICAgICAgICAgIGdvYWxUZXh0ID0gdGhpcy5zdWJTdGVwID09PSAwID8gJzEyIFx1MjIxMiAxMiA9IDAgKFo9MSknIDogJzUgXHUyMjEyIDEwID0gXHUyMjEyNSAoTj0xKSc7XG4gICAgICAgIH0gZWxzZSBpZiAoY2ZnLm1vZGUgPT09ICdvdmVyZmxvdy1oYXphcmQnKSB7XG4gICAgICAgICAgZ29hbFRleHQgPSAhdGhpcy5vdmVyZmxvd0NhdWdodCA/ICdDYXRjaCBWPTEgT3ZlcmZsb3cnIDogJ1NhZmUgQnVybiAoVj0wKSc7XG4gICAgICAgIH0gZWxzZSBpZiAoY2ZnLm1vZGUgPT09ICdvcmJpdGFsLWZpbmFsZScpIHtcbiAgICAgICAgICBnb2FsVGV4dCA9ICF0aGlzLm92ZXJmbG93Q2F1Z2h0ID8gJ1JlcGFpciArIENhdGNoIFY9MScgOiAnNDIgXHUyMjEyIDEwID0gKzMyIFx1MDM5NHYnO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51aS51cGRhdGVUZWxlbWV0cnkoe1xuICAgICAgb3JiaXRQZXJjZW50OiB0aGlzLnBoYXNlID09PSAnY29tcGxldGUnID8gTWF0aC5taW4oMTAwLCBjZmcub3JiaXRQZXJjZW50ICsgMTApIDogY2ZnLm9yYml0UGVyY2VudCxcbiAgICAgIHJvY2tldFN0YWdlTGFiZWw6IGNmZy5yb2NrZXRTdGFnZUxhYmVsLFxuICAgICAgZ29hbFRleHQsXG4gICAgICBhVGV4dCxcbiAgICAgIGJUZXh0LFxuICAgICAgb3V0VGV4dCxcbiAgICAgIGZsYWdzOiB0aGlzLmN1cnJlbnRGbGFnc1xuICAgIH0pO1xuXG4gICAgLy8gVG9vbHRpcCAmIENvbnRleHR1YWwgQWN0aW9uIEJ1dHRvbnNcbiAgICBjb25zdCBuZXh0V2lyZSA9IHRoaXMuZ2V0TmV4dFJlcXVpcmVkV2lyZSgpO1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29tcGxldGUnKSB7XG4gICAgICB0aGlzLnVpLnNldFRvb2x0aXAoJ0xBVU5DSCcsICdSb2NrZXQgdGVsZW1ldHJ5IHZlcmlmaWVkISBBZHZhbmNpbmcgdG8gbmV4dCBvcmJpdGFsIHN0YWdlLi4uJyk7XG4gICAgICB0aGlzLnVpLnNldEFjdGlvbkJ1dHRvbnMoZmFsc2UsIGZhbHNlKTtcbiAgICB9IGVsc2UgaWYgKG5leHRXaXJlKSB7XG4gICAgICBjb25zdCBkb25lUmVxID0gdGhpcy5yZXF1aXJlZFdpcmVzLmZpbHRlcigoc3BlYykgPT4gdGhpcy5pc1dpcmVQbGFjZWQoc3BlYy5mcm9tLCBzcGVjLnRvKSkubGVuZ3RoO1xuICAgICAgY29uc3QgYmFkZ2UgPSBuZXh0V2lyZS5pc1Bvd2VyXG4gICAgICAgID8gJ1BPV0VSIEFMRVJUJ1xuICAgICAgICA6IGBXSVJFICR7ZG9uZVJlcSArIDF9LyR7dGhpcy5yZXF1aXJlZFdpcmVzLmxlbmd0aH1gO1xuICAgICAgdGhpcy51aS5zZXRUb29sdGlwKGJhZGdlLCBuZXh0V2lyZS5oaW50KTtcbiAgICAgIHRoaXMudWkuc2V0QWN0aW9uQnV0dG9ucyhmYWxzZSwgZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBUZXN0aW5nIHBoYXNlIHRvb2x0aXBzICYgYnV0dG9uc1xuICAgICAgaWYgKGNmZy5tb2RlID09PSAnaGFsZi1hZGRlcicpIHtcbiAgICAgICAgdGhpcy51aS5zZXRUb29sdGlwKCdURVNUJywgJ0ZsaXAgYm90aCBJTlBVVCBBIGFuZCBJTlBVVCBCIHRvIDEgdG8gd2F0Y2ggMSArIDEgPSAxMCBsaWdodCB1cCBDQVJSWSEnKTtcbiAgICAgICAgdGhpcy51aS5zZXRBY3Rpb25CdXR0b25zKGZhbHNlLCBmYWxzZSk7XG4gICAgICB9IGVsc2UgaWYgKGNmZy5tb2RlID09PSAnZnVsbC1hZGRlcicpIHtcbiAgICAgICAgdGhpcy51aS5zZXRUb29sdGlwKCdURVNUJywgJ1NldCBBID0gMSwgQiA9IDEsIGFuZCBDQVJSWS1JTiA9IDEgdG8gdmVyaWZ5IDEgKyAxICsgMSA9IDExIScpO1xuICAgICAgICB0aGlzLnVpLnNldEFjdGlvbkJ1dHRvbnMoZmFsc2UsIGZhbHNlKTtcbiAgICAgIH0gZWxzZSBpZiAoY2ZnLm1vZGUgPT09ICdyaXBwbGUtOGJpdCcpIHtcbiAgICAgICAgdGhpcy51aS5zZXRUb29sdGlwKCdSSVBQTEUnLCAnVGFwIHN3aXRjaCBCMCB0byAxICgxNSArIDEgPSAxNiksIHdhdGNoIHRoZSBjYXJyeSByaXBwbGUsIHRoZW4gVFJBTlNNSVQhJyk7XG4gICAgICAgIHRoaXMudWkuc2V0QWN0aW9uQnV0dG9ucyhmYWxzZSwgdHJ1ZSwgJ1RSQU5TTUlUIFRFTEVNRVRSWScpO1xuICAgICAgfSBlbHNlIGlmIChjZmcubW9kZSA9PT0gJ3R3b3MtY29tcGxlbWVudCcpIHtcbiAgICAgICAgY29uc3QgdHh0ID1cbiAgICAgICAgICB0aGlzLnN1YlN0ZXAgPT09IDBcbiAgICAgICAgICAgID8gJ0dvYWwgMTogS2VlcCBTVUI9MSBhbmQgdGFwIEIyIHRvIDEgKDEyIFx1MjIxMiAxMiA9IDApIHNvIFplcm8gRmxhZyBaIGxpZ2h0cyB1cCwgdGhlbiBUUkFOU01JVCEnXG4gICAgICAgICAgICA6ICdHb2FsIDI6IEtlZXAgU1VCPTEgYW5kIHRhcCBCMyB0byAxICg1IFx1MjIxMiAxMCA9IFx1MjIxMjUpIHNvIE5lZ2F0aXZlIEZsYWcgTiBsaWdodHMgdXAsIHRoZW4gVFJBTlNNSVQhJztcbiAgICAgICAgdGhpcy51aS5zZXRUb29sdGlwKCdGTEFHUycsIHR4dCk7XG4gICAgICAgIHRoaXMudWkuc2V0QWN0aW9uQnV0dG9ucyhmYWxzZSwgdHJ1ZSwgJ1RSQU5TTUlUIFRFTEVNRVRSWScpO1xuICAgICAgfSBlbHNlIGlmIChjZmcubW9kZSA9PT0gJ292ZXJmbG93LWhhemFyZCcpIHtcbiAgICAgICAgaWYgKCF0aGlzLm92ZXJmbG93Q2F1Z2h0KSB7XG4gICAgICAgICAgdGhpcy51aS5zZXRUb29sdGlwKCdPVkVSRkxPVycsICc4MCArIDY0ID0gMTQ0IG92ZXJmbG93ZWQgdG8gXHUyMjEyMTEyIChGbGFnIFYgPSAxKSEgQ2xpY2sgQ0FUQ0ggT1ZFUkZMT1chJyk7XG4gICAgICAgICAgdGhpcy51aS5zZXRBY3Rpb25CdXR0b25zKHRydWUsIGZhbHNlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnVpLnNldFRvb2x0aXAoJ1NBRkUgQlVSTicsICdGbGlwIEI2IE9GRiAoMCkgc28gdGhydXN0IHN0YXlzIDw9ICsxMjcgd2l0aCBWID0gMCwgdGhlbiBUUkFOU01JVCEnKTtcbiAgICAgICAgICB0aGlzLnVpLnNldEFjdGlvbkJ1dHRvbnMoZmFsc2UsIHRydWUsICdUUkFOU01JVCBTQUZFIEJVUk4nKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChjZmcubW9kZSA9PT0gJ29yYml0YWwtZmluYWxlJykge1xuICAgICAgICBpZiAoIXRoaXMub3ZlcmZsb3dDYXVnaHQpIHtcbiAgICAgICAgICB0aGlzLnVpLnNldFRvb2x0aXAoJ09WRVJGTE9XJywgJzk2ICsgNjQgdHJpZ2dlcmVkIGFuIDgtYml0IE92ZXJmbG93IChWID0gMSkhIENsaWNrIENBVENIIE9WRVJGTE9XIScpO1xuICAgICAgICAgIHRoaXMudWkuc2V0QWN0aW9uQnV0dG9ucyh0cnVlLCBmYWxzZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy51aS5zZXRUb29sdGlwKCdGSU5BTCBCVVJOJywgJ0tlZXAgU1VCPTEgYW5kIHRhcCBCMyB0byAxICg0MiBcdTIyMTIgMTAgPSArMzIgXHUwMzk0diksIHRoZW4gVFJBTlNNSVQhJyk7XG4gICAgICAgICAgdGhpcy51aS5zZXRBY3Rpb25CdXR0b25zKGZhbHNlLCB0cnVlLCAnTEFVTkNIIFRPIE9SQklUJyk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0U2l6ZSh3aWR0aCwgaGVpZ2h0KTtcbiAgICB9XG4gICAgY29uc3QgaXNQb3J0cmFpdENvbXBhY3QgPSB3aWR0aCA8PSA2NDA7XG4gICAgY29uc3QgaXNOYXJyb3cgPSB3aWR0aCA8PSA5MDA7XG5cbiAgICBjb25zdCB0b3BTYWZlID0gaXNQb3J0cmFpdENvbXBhY3QgPyAxOTYgOiA3MjtcbiAgICBjb25zdCBib3R0b21TYWZlID0gNzQ7XG4gICAgY29uc3QgcmlnaHRTYWZlID0gaXNQb3J0cmFpdENvbXBhY3QgPyAxNiA6IGlzTmFycm93ID8gMjE2IDogMjU4O1xuICAgIGNvbnN0IGxlZnRTYWZlID0gMTY7XG5cbiAgICB0aGlzLmJvYXJkUmVjdCA9IHtcbiAgICAgIHg6IGxlZnRTYWZlLFxuICAgICAgeTogdG9wU2FmZSxcbiAgICAgIHc6IE1hdGgubWF4KDI0MCwgd2lkdGggLSBsZWZ0U2FmZSAtIHJpZ2h0U2FmZSksXG4gICAgICBoOiBNYXRoLm1heCgyMjAsIGhlaWdodCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKVxuICAgIH07XG5cbiAgICB0aGlzLnJlYnVpbGRTdGF0aWNWaXN1YWxzKCk7XG4gICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9TY3JlZW4obng6IG51bWJlciwgbnk6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMuYm9hcmRSZWN0LnggKyBueCAqIHRoaXMuYm9hcmRSZWN0LncsXG4gICAgICB5OiB0aGlzLmJvYXJkUmVjdC55ICsgbnkgKiB0aGlzLmJvYXJkUmVjdC5oXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0UGluU2NyZWVuUG9zKHBpbklkOiBzdHJpbmcpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHBpbiA9IHRoaXMucGlucy5maW5kKChwKSA9PiBwLmlkID09PSBwaW5JZCk7XG4gICAgaWYgKCFwaW4pIHJldHVybiB7IHg6IHRoaXMuYm9hcmRSZWN0LngsIHk6IHRoaXMuYm9hcmRSZWN0LnkgfTtcbiAgICByZXR1cm4gdGhpcy50b1NjcmVlbihwaW4ubngsIHBpbi5ueSk7XG4gIH1cblxuICBwcml2YXRlIGhpdFRlc3RQaW4ocHg6IG51bWJlciwgcHk6IG51bWJlcik6IFBpbkRlZiB8IG51bGwge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IGhpdFIgPSBpc0NvYXJzZSA/IDMwIDogMjQ7XG4gICAgbGV0IGJlc3Q6IFBpbkRlZiB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IGhpdFI7XG4gICAgZm9yIChjb25zdCBwaW4gb2YgdGhpcy5waW5zKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdldFBpblNjcmVlblBvcyhwaW4uaWQpO1xuICAgICAgY29uc3QgZCA9IE1hdGguaHlwb3QocHggLSBwb3MueCwgcHkgLSBwb3MueSk7XG4gICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDtcbiAgICAgICAgYmVzdCA9IHBpbjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGJlc3Q7XG4gIH1cblxuICBwcml2YXRlIGhpdFRlc3RTd2l0Y2gocHg6IG51bWJlciwgcHk6IG51bWJlcik6IFN3aXRjaEJ1dHRvbiB8IG51bGwge1xuICAgIGZvciAoY29uc3Qgc3cgb2YgdGhpcy5zd2l0Y2hlcykge1xuICAgICAgY29uc3QgYyA9IHRoaXMudG9TY3JlZW4oc3cubngsIHN3Lm55KTtcbiAgICAgIGNvbnN0IGh3ID0gTWF0aC5tYXgoMjIsIChzdy5udyAqIHRoaXMuYm9hcmRSZWN0LncpICogMC41KTtcbiAgICAgIGNvbnN0IGhoID0gTWF0aC5tYXgoMjAsIChzdy5uaCAqIHRoaXMuYm9hcmRSZWN0LmgpICogMC41KTtcbiAgICAgIGlmIChweCA+PSBjLnggLSBodyAmJiBweCA8PSBjLnggKyBodyAmJiBweSA+PSBjLnkgLSBoaCAmJiBweSA8PSBjLnkgKyBoaCkge1xuICAgICAgICByZXR1cm4gc3c7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkU3RhdGljVmlzdWFscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGltZyBvZiB0aGlzLnNwcml0ZVBvb2wpIGltZy5kZXN0cm95KCk7XG4gICAgdGhpcy5zcHJpdGVQb29sID0gW107XG4gICAgZm9yIChjb25zdCB0eHQgb2YgdGhpcy5sYWJlbFBvb2wpIHR4dC5kZXN0cm95KCk7XG4gICAgdGhpcy5sYWJlbFBvb2wgPSBbXTtcbiAgICBmb3IgKGNvbnN0IHR4dCBvZiB0aGlzLnN3aXRjaFRleHRzLnZhbHVlcygpKSB0eHQuZGVzdHJveSgpO1xuICAgIHRoaXMuc3dpdGNoVGV4dHMuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHR4dCBvZiB0aGlzLnN1bUxlZFRleHRzKSB0eHQuZGVzdHJveSgpO1xuICAgIHRoaXMuc3VtTGVkVGV4dHMgPSBbXTtcblxuICAgIGNvbnN0IGNmZyA9IHRoaXMuZ2V0Q3VycmVudFN0YWdlQ29uZmlnKCk7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gdGhpcy5ib2FyZFJlY3QudyA8IDU0MDtcblxuICAgIC8vIEludGVyYWN0aXZlIHN3aXRjaCBsYWJlbHMgJiBsaXZlIHZhbHVlIGRpZ2l0c1xuICAgIGZvciAoY29uc3Qgc3cgb2YgdGhpcy5zd2l0Y2hlcykge1xuICAgICAgY29uc3QgYyA9IHRoaXMudG9TY3JlZW4oc3cubngsIHN3Lm55KTtcbiAgICAgIGNvbnN0IGlzU2luZ2xlQml0U3RhZ2UgPSBjZmcubW9kZSA9PT0gJ2hhbGYtYWRkZXInIHx8IGNmZy5tb2RlID09PSAnZnVsbC1hZGRlcic7XG4gICAgICBpZiAoaXNTaW5nbGVCaXRTdGFnZSkge1xuICAgICAgICBjb25zdCB0aXRsZSA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoYy54LCBjLnkgLSBNYXRoLm1heCgyMCwgKHN3Lm5oICogdGhpcy5ib2FyZFJlY3QuaCkgKiAwLjUpIC0gNiwgc3cubGFiZWwsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzExcHgnIDogJzEzcHgnLFxuICAgICAgICAgICAgY29sb3I6ICcjOTRhM2I4J1xuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAgICAgLnNldERlcHRoKDYpO1xuICAgICAgICB0aGlzLmxhYmVsUG9vbC5wdXNoKHRpdGxlKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgdmFsVHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoYy54LCBjLnksIHN3LmlkID09PSAnc3dfc3ViJyA/ICdBREQnIDogJzAnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogaXNTaW5nbGVCaXRTdGFnZSA/IChpc0NvbXBhY3QgPyAnMThweCcgOiAnMjJweCcpIDogaXNDb21wYWN0ID8gJzEycHgnIDogJzE1cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2Y4ZmFmYycsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA4MTAxYycsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoNyk7XG4gICAgICB0aGlzLnN3aXRjaFRleHRzLnNldChzdy5pZCwgdmFsVHh0KTtcbiAgICB9XG5cbiAgICAvLyA4LWJpdCBTVU0gb3V0cHV0IExFRCBkaWdpdCB0ZXh0c1xuICAgIGlmIChjZmcubW9kZSAhPT0gJ2hhbGYtYWRkZXInICYmIGNmZy5tb2RlICE9PSAnZnVsbC1hZGRlcicpIHtcbiAgICAgIGNvbnN0IGxlZnRNYXJnaW4gPSBjZmcubW9kZSA9PT0gJ3JpcHBsZS04Yml0JyA/IDAuMTQgOiAwLjI7XG4gICAgICBjb25zdCBzdGVwID0gKDAuOTQgLSBsZWZ0TWFyZ2luKSAvIDg7XG4gICAgICBmb3IgKGxldCBiaXQgPSAwOyBiaXQgPCA4OyBiaXQrKykge1xuICAgICAgICBjb25zdCBjb2wgPSA3IC0gYml0O1xuICAgICAgICBjb25zdCBjeCA9IHRoaXMuYm9hcmRSZWN0LnggKyAobGVmdE1hcmdpbiArIHN0ZXAgKiAoY29sICsgMC41KSkgKiB0aGlzLmJvYXJkUmVjdC53O1xuICAgICAgICBjb25zdCBjeSA9IHRoaXMuYm9hcmRSZWN0LnkgKyAwLjc1ICogdGhpcy5ib2FyZFJlY3QuaDtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQoY3gsIGN5LCAnMCcsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzExcHgnIDogJzEzcHgnLFxuICAgICAgICAgICAgY29sb3I6ICcjZTJlOGYwJ1xuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgICAgLnNldERlcHRoKDcpO1xuICAgICAgICB0aGlzLnN1bUxlZFRleHRzW2JpdF0gPSB0O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBsYWNlIGNoaXAgc3ByaXRlcyAmIGxhYmVsc1xuICAgIGZvciAoY29uc3QgY2hpcCBvZiB0aGlzLmNoaXBzKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnRvU2NyZWVuKGNoaXAubngsIGNoaXAubnkpO1xuICAgICAgY29uc3QgY3cgPSBjaGlwLm53ICogdGhpcy5ib2FyZFJlY3QudztcbiAgICAgIGNvbnN0IGNoID0gY2hpcC5uaCAqIHRoaXMuYm9hcmRSZWN0Lmg7XG5cbiAgICAgIGlmIChjaGlwLmtleSAhPT0gJ2JveCcgJiYgdGhpcy50ZXh0dXJlcy5leGlzdHMoY2hpcC5rZXkpKSB7XG4gICAgICAgIGNvbnN0IGltZyA9IHRoaXMuYWRkLmltYWdlKHBvcy54LCBwb3MueSwgY2hpcC5rZXkpO1xuICAgICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWluKChjdyAqIDAuOTYpIC8gaW1nLndpZHRoLCAoY2ggKiAwLjk2KSAvIGltZy5oZWlnaHQpO1xuICAgICAgICBpbWcuc2V0U2NhbGUoc2NhbGUpLnNldERlcHRoKDMpO1xuICAgICAgICB0aGlzLnNwcml0ZVBvb2wucHVzaChpbWcpO1xuXG4gICAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQocG9zLngsIHBvcy55ICsgY2ggKiAwLjU0LCBjaGlwLmxhYmVsLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICcxMXB4JyA6ICcxM3B4JyxcbiAgICAgICAgICAgIGNvbG9yOiAnI2UyZThmMCcsXG4gICAgICAgICAgICBzdHJva2U6ICcjMDgxMDFjJyxcbiAgICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogM1xuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUsIDApXG4gICAgICAgICAgLnNldERlcHRoKDYpO1xuICAgICAgICB0aGlzLmxhYmVsUG9vbC5wdXNoKGxibCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBsYmwgPSB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KHBvcy54LCBwb3MueSAtIChjaGlwLnN1YmxhYmVsID8gNyA6IDApLCBjaGlwLmxhYmVsLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICcxMXB4JyA6ICcxM3B4JyxcbiAgICAgICAgICAgIGNvbG9yOiAnI2YxZjVmOSdcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAgIC5zZXREZXB0aCg2KTtcbiAgICAgICAgdGhpcy5sYWJlbFBvb2wucHVzaChsYmwpO1xuICAgICAgICBpZiAoY2hpcC5zdWJsYWJlbCkge1xuICAgICAgICAgIGNvbnN0IHN1YiA9IHRoaXMuYWRkXG4gICAgICAgICAgICAudGV4dChwb3MueCwgcG9zLnkgKyAxMCwgY2hpcC5zdWJsYWJlbCwge1xuICAgICAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzlweCcgOiAnMTBweCcsXG4gICAgICAgICAgICAgIGNvbG9yOiAnIzk0YTNiOCdcbiAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgICAgIC5zZXREZXB0aCg2KTtcbiAgICAgICAgICB0aGlzLmxhYmVsUG9vbC5wdXNoKHN1Yik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBMYW5lIGhlYWRlcnMgZm9yIDgtYml0IHN0YWdlc1xuICAgIGlmIChjZmcubW9kZSAhPT0gJ2hhbGYtYWRkZXInICYmIGNmZy5tb2RlICE9PSAnZnVsbC1hZGRlcicpIHtcbiAgICAgIGNvbnN0IGxlZnRNYXJnaW4gPSBjZmcubW9kZSA9PT0gJ3JpcHBsZS04Yml0JyA/IDAuMTQgOiAwLjI7XG4gICAgICBjb25zdCBzdGVwID0gKDAuOTQgLSBsZWZ0TWFyZ2luKSAvIDg7XG4gICAgICBmb3IgKGxldCBiaXQgPSAwOyBiaXQgPCA4OyBiaXQrKykge1xuICAgICAgICBjb25zdCBjb2wgPSA3IC0gYml0O1xuICAgICAgICBjb25zdCBjeCA9IHRoaXMuYm9hcmRSZWN0LnggKyAobGVmdE1hcmdpbiArIHN0ZXAgKiAoY29sICsgMC41KSkgKiB0aGlzLmJvYXJkUmVjdC53O1xuICAgICAgICBjb25zdCBoZHIgPSB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KGN4LCB0aGlzLmJvYXJkUmVjdC55ICsgMC4wOSAqIHRoaXMuYm9hcmRSZWN0LmgsIGBCJHtiaXR9YCwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiBpc0NvbXBhY3QgPyAnMTFweCcgOiAnMTNweCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmNWI5NDInXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgICAgIHRoaXMubGFiZWxQb29sLnB1c2goaGRyKTtcbiAgICAgIH1cblxuICAgICAgLy8gUm93IGxhYmVscyBBIC8gQiAvIFNVTVxuICAgICAgY29uc3Qgcm93WCA9IHRoaXMuYm9hcmRSZWN0LnggKyAobGVmdE1hcmdpbiAtIDAuMDEyKSAqIHRoaXMuYm9hcmRSZWN0Lnc7XG4gICAgICBjb25zdCByb3dzID0gW1xuICAgICAgICB7IHk6IDAuMjEsIHRleHQ6ICdBJyB9LFxuICAgICAgICB7IHk6IDAuMzUsIHRleHQ6ICdCJyB9LFxuICAgICAgICB7IHk6IDAuNzUsIHRleHQ6ICdTJyB9XG4gICAgICBdO1xuICAgICAgZm9yIChjb25zdCByIG9mIHJvd3MpIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQocm93WCwgdGhpcy5ib2FyZFJlY3QueSArIHIueSAqIHRoaXMuYm9hcmRSZWN0LmgsIHIudGV4dCwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiBpc0NvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcsXG4gICAgICAgICAgICBjb2xvcjogJyM3ZGQzZmMnXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgICAgIHRoaXMubGFiZWxQb29sLnB1c2godCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUGluIG1pY3JvLWxhYmVsc1xuICAgIGZvciAoY29uc3QgcGluIG9mIHRoaXMucGlucykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRQaW5TY3JlZW5Qb3MocGluLmlkKTtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChwb3MueCwgcG9zLnkgLSAxNywgcGluLmxhYmVsLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzlweCcgOiAnMTBweCcsXG4gICAgICAgICAgY29sb3I6IHBpbi5kaXIgPT09ICdwb3dlci1vdXQnIHx8IHBpbi5kaXIgPT09ICdwb3dlci1pbicgPyAnIzM0ZDM5OScgOiAnI2NiZDVlMScsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA4MTAxYycsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgICAuc2V0RGVwdGgoNyk7XG4gICAgICB0aGlzLmxhYmVsUG9vbC5wdXNoKHQpO1xuICAgIH1cblxuICAgIC8vIFNldCBkZXB0aCBvcmRlcmluZ1xuICAgIHRoaXMuYmdUaWxlLnNldERlcHRoKDApO1xuICAgIHRoaXMuYm9hcmRHZnguc2V0RGVwdGgoMik7XG4gICAgdGhpcy53aXJlR2Z4LnNldERlcHRoKDQpO1xuICAgIHRoaXMuZnhHZnguc2V0RGVwdGgoOCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA2MCArIE1hdGgucmFuZG9tKCkgKiAxODA7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIG1heExpZmU6IDAuNyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHNpemU6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2VsZWJyYXRpb25CdXJzdChueDogbnVtYmVyLCBueTogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcG9zID0gdGhpcy50b1NjcmVlbihueCwgbnkpO1xuICAgIGNvbnN0IHBhbGV0dGUgPSBbMHgzOGJkZjgsIDB4ZjViOTQyLCAweDEwYjk4MSwgMHg3ZGQzZmNdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gLU1hdGguUEkgKiAwLjUgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBNYXRoLlBJICogMS40O1xuICAgICAgY29uc3Qgc3BkID0gMTEwICsgTWF0aC5yYW5kb20oKSAqIDI2MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBwb3MueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDEyMCxcbiAgICAgICAgeTogcG9zLnkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2MCxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAwLjggKyBNYXRoLnJhbmRvbSgpICogMC43LFxuICAgICAgICBtYXhMaWZlOiAxLjUsXG4gICAgICAgIGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0sXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogNFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBpc1dpcmVIaWdoKHdpcmU6IFBsYWNlZFdpcmUpOiBib29sZWFuIHtcbiAgICBpZiAod2lyZS5pc1Bvd2VyKSByZXR1cm4gdHJ1ZTtcbiAgICBjb25zdCBjZmcgPSB0aGlzLmdldEN1cnJlbnRTdGFnZUNvbmZpZygpO1xuICAgIGlmIChjZmcubW9kZSA9PT0gJ2hhbGYtYWRkZXInKSB7XG4gICAgICBpZiAod2lyZS5mcm9tID09PSAnaW5fYScpIHJldHVybiB0aGlzLmJpdEEgPT09IDE7XG4gICAgICBpZiAod2lyZS5mcm9tID09PSAnaW5fYicpIHJldHVybiB0aGlzLmJpdEIgPT09IDE7XG4gICAgICBpZiAod2lyZS5mcm9tID09PSAneG9yX291dCcpIHJldHVybiAodGhpcy5iaXRBIF4gdGhpcy5iaXRCKSA9PT0gMTtcbiAgICAgIGlmICh3aXJlLmZyb20gPT09ICdhbmRfb3V0JykgcmV0dXJuICh0aGlzLmJpdEEgJiB0aGlzLmJpdEIpID09PSAxO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICBpZiAoY2ZnLm1vZGUgPT09ICdmdWxsLWFkZGVyJykge1xuICAgICAgY29uc3QgczEgPSB0aGlzLmJpdEEgXiB0aGlzLmJpdEI7XG4gICAgICBjb25zdCBjMSA9IHRoaXMuYml0QSAmIHRoaXMuYml0QjtcbiAgICAgIGNvbnN0IHN1bSA9IHMxIF4gdGhpcy5iaXRDaW47XG4gICAgICBjb25zdCBjMiA9IHMxICYgdGhpcy5iaXRDaW47XG4gICAgICBjb25zdCBjb3V0ID0gYzEgfCBjMjtcbiAgICAgIGlmICh3aXJlLmZyb20gPT09ICdoYTFfczEnKSByZXR1cm4gczEgPT09IDE7XG4gICAgICBpZiAod2lyZS5mcm9tID09PSAnaGExX2MxJykgcmV0dXJuIGMxID09PSAxO1xuICAgICAgaWYgKHdpcmUuZnJvbSA9PT0gJ2Npbl9vdXQnKSByZXR1cm4gdGhpcy5iaXRDaW4gPT09IDE7XG4gICAgICBpZiAod2lyZS5mcm9tID09PSAnaGEyX3N1bScpIHJldHVybiBzdW0gPT09IDE7XG4gICAgICBpZiAod2lyZS5mcm9tID09PSAnaGEyX2MyJykgcmV0dXJuIGMyID09PSAxO1xuICAgICAgaWYgKHdpcmUuZnJvbSA9PT0gJ29yX291dCcpIHJldHVybiBjb3V0ID09PSAxO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8vIDgtYml0IHN0YWdlc1xuICAgIGNvbnN0IGFsdSA9IGNvbXB1dGVBbHU4KFxuICAgICAgdGhpcy5ieXRlQSxcbiAgICAgIHRoaXMuYnl0ZUIsXG4gICAgICB0aGlzLnN1Yk1vZGUsXG4gICAgICB0aGlzLmdldENhcnJ5TGlua2VkTWFzaygpLFxuICAgICAgdGhpcy5nZXRQb3dlcmVkTWFzaygpXG4gICAgKTtcbiAgICBjb25zdCBtID0gL15iKFxcZClfY291dCQvLmV4ZWMod2lyZS5mcm9tKTtcbiAgICBpZiAobSkge1xuICAgICAgY29uc3QgYml0ID0gTnVtYmVyKG1bMV0pO1xuICAgICAgcmV0dXJuIGFsdS5sYW5lc1tiaXRdPy5jb3V0ID09PSAxO1xuICAgIH1cbiAgICBpZiAod2lyZS5mcm9tID09PSAnc3ViX291dCcpIHJldHVybiB0aGlzLnN1Yk1vZGU7XG4gICAgaWYgKHdpcmUuZnJvbSA9PT0gJ3NpZ25fdGFwJykgcmV0dXJuIGFsdS5mbGFncy5uZWdhdGl2ZTtcbiAgICBpZiAod2lyZS5mcm9tID09PSAnemVyb190YXAnKSByZXR1cm4gYWx1LmZsYWdzLnplcm87XG4gICAgaWYgKHdpcmUuZnJvbSA9PT0gJ292Zl9vdXQnKSByZXR1cm4gYWx1LmZsYWdzLm92ZXJmbG93O1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMudGlja1NpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gIH1cblxuICBwcml2YXRlIHRpY2tTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG4gICAgdGhpcy5mbGlja2VyUGhhc2UgKz0gZHQgKiAxODtcblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzcC54ICs9IHNwLnZ4ICogZHQ7XG4gICAgICBzcC55ICs9IHNwLnZ5ICogZHQ7XG4gICAgICBzcC52eSArPSAyMjAgKiBkdDtcbiAgICAgIHNwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAoc3AubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBSZXNldCBmbGFzaCB0aW1lciBhZnRlciB3aXJpbmcgc3BhcmsgZXJyb3JcbiAgICBpZiAodGhpcy5yZXNldEZsYXNoVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnJlc2V0Rmxhc2hUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnJlc2V0Rmxhc2hUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMucmVzZXRGbGFzaFRpbWVyID0gMDtcbiAgICAgICAgdGhpcy5yZXNldEN1cnJlbnRCb2FyZCh0cnVlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTdGFnZSBhZHZhbmNlIHRpbWVyIGFmdGVyIHJvY2tldCBsYXVuY2ggY2VsZWJyYXRpb25cbiAgICBpZiAodGhpcy5zdGFnZUFkdmFuY2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3RhZ2VBZHZhbmNlVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zdGFnZUFkdmFuY2VUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3RhZ2VBZHZhbmNlVGltZXIgPSAwO1xuICAgICAgICBpZiAodGhpcy5zdGFnZUluZGV4IDwgU1RBR0VTLmxlbmd0aCkge1xuICAgICAgICAgIHRoaXMubG9hZFN0YWdlKHRoaXMuc3RhZ2VJbmRleCArIDEsIHRydWUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAnZ2FtZW92ZXInO1xuICAgICAgICAgIHRoaXMudWkuc2hvd1ZpY3RvcnkodGhpcy5zY29yZSwgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRydWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudWkuaXNNb2RhbEJsb2NraW5nKCkpIHJldHVybjtcblxuICAgIC8vIEVsZWN0cmljYWwgaW50ZXJmZXJlbmNlIGhhemFyZCB0cmlnZ2VyIGluIFN0YWdlIDUgJiA2XG4gICAgaWYgKHRoaXMub3V0YWdlVGltZXIgPiAwICYmICF0aGlzLnBvd2VyT3V0YWdlQWN0aXZlICYmICF0aGlzLnBvd2VyUmVzdG9yZWQpIHtcbiAgICAgIHRoaXMub3V0YWdlVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5vdXRhZ2VUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMucG93ZXJPdXRhZ2VBY3RpdmUgPSB0cnVlO1xuICAgICAgICBnYW1lQXVkaW8ucGxheSgncG93ZXJfZmxpY2tlcicsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdCgnRUxFQ1RSSUNBTCBJTlRFUkZFUkVOQ0UhIEJpdHMgNFx1MjAxMzcgbG9zaW5nIHBvd2VyIFx1MjAxNCB3aXJlIEJhY2t1cCBCYXR0ZXJ5IScsICd3YXJuJywgMzIwMCk7XG4gICAgICAgIHRoaXMub25DaXJjdWl0U3RhdGVDaGFuZ2VkKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ291bnRkb3duIHRpbWVyIGZvciBTdGFnZXMgNC02XG4gICAgY29uc3QgY2ZnID0gdGhpcy5nZXRDdXJyZW50U3RhZ2VDb25maWcoKTtcbiAgICBpZiAoY2ZnLnRpbWVMaW1pdFNlYyA+IDAgJiYgdGhpcy5waGFzZSAhPT0gJ2NvbXBsZXRlJykge1xuICAgICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudGltZUxlZnQgLSBkdCk7XG4gICAgICB0aGlzLnVpLnVwZGF0ZVRpbWVyKHRoaXMudGltZUxlZnQsIHRydWUpO1xuICAgICAgaWYgKHRoaXMudGltZUxlZnQgPD0gMCkge1xuICAgICAgICB0aGlzLnNjcmVlblN0YXRlID0gJ2dhbWVvdmVyJztcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXkoJ3NwYXJrX2Vycm9yJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICAgICAgdGhpcy51aS5zaG93VmljdG9yeSh0aGlzLnNjb3JlLCB0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSwgZmFsc2UpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3QWxsKCk6IHZvaWQge1xuICAgIHRoaXMuYm9hcmRHZnguY2xlYXIoKTtcbiAgICB0aGlzLndpcmVHZnguY2xlYXIoKTtcbiAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG5cbiAgICBjb25zdCByID0gdGhpcy5ib2FyZFJlY3Q7XG5cbiAgICAvLyAxLiBEYXJrLXNsYXRlIFBDQiBmcmFtZSBwbGF0ZSB3aXRoIGNvcHBlciBib3JkZXJcbiAgICB0aGlzLmJvYXJkR2Z4LmZpbGxTdHlsZSgweDBjMTQyMCwgMC44Nik7XG4gICAgdGhpcy5ib2FyZEdmeC5maWxsUm91bmRlZFJlY3Qoci54LCByLnksIHIudywgci5oLCAxNCk7XG4gICAgdGhpcy5ib2FyZEdmeC5saW5lU3R5bGUoMiwgdGhpcy5yZXNldEZsYXNoVGltZXIgPiAwID8gMHhlZjQ0NDQgOiAweGQ5OGE0ZSwgMC42NSk7XG4gICAgdGhpcy5ib2FyZEdmeC5zdHJva2VSb3VuZGVkUmVjdChyLngsIHIueSwgci53LCByLmgsIDE0KTtcblxuICAgIC8vIFN1YnRsZSBQQ0IgY29ybmVyIG1vdW50aW5nIHNjcmV3c1xuICAgIGNvbnN0IGNvcm5lcnMgPSBbXG4gICAgICBbci54ICsgMTQsIHIueSArIDE0XSxcbiAgICAgIFtyLnggKyByLncgLSAxNCwgci55ICsgMTRdLFxuICAgICAgW3IueCArIDE0LCByLnkgKyByLmggLSAxNF0sXG4gICAgICBbci54ICsgci53IC0gMTQsIHIueSArIHIuaCAtIDE0XVxuICAgIF07XG4gICAgZm9yIChjb25zdCBbY3gsIGN5XSBvZiBjb3JuZXJzKSB7XG4gICAgICB0aGlzLmJvYXJkR2Z4LmZpbGxTdHlsZSgweGQ5OGE0ZSwgMC42KTtcbiAgICAgIHRoaXMuYm9hcmRHZnguZmlsbENpcmNsZShjeCwgY3ksIDUpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoMHgwYjExMWEsIDEpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsQ2lyY2xlKGN4LCBjeSwgMi4yKTtcbiAgICB9XG5cbiAgICAvLyAyLiBEcmF3IGNoaXAgaG91c2luZ3MgKGZvciAnYm94JyBjaGlwcyBhbmQgb3V0cHV0IExFRHMpXG4gICAgY29uc3QgY2ZnID0gdGhpcy5nZXRDdXJyZW50U3RhZ2VDb25maWcoKTtcbiAgICBjb25zdCBhbHU4ID1cbiAgICAgIGNmZy5tb2RlICE9PSAnaGFsZi1hZGRlcicgJiYgY2ZnLm1vZGUgIT09ICdmdWxsLWFkZGVyJ1xuICAgICAgICA/IGNvbXB1dGVBbHU4KHRoaXMuYnl0ZUEsIHRoaXMuYnl0ZUIsIHRoaXMuc3ViTW9kZSwgdGhpcy5nZXRDYXJyeUxpbmtlZE1hc2soKSwgdGhpcy5nZXRQb3dlcmVkTWFzaygpKVxuICAgICAgICA6IG51bGw7XG5cbiAgICBmb3IgKGNvbnN0IGNoaXAgb2YgdGhpcy5jaGlwcykge1xuICAgICAgaWYgKGNoaXAua2V5ICE9PSAnYm94JykgY29udGludWU7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnRvU2NyZWVuKGNoaXAubngsIGNoaXAubnkpO1xuICAgICAgY29uc3QgY3cgPSBjaGlwLm53ICogci53O1xuICAgICAgY29uc3QgY2ggPSBjaGlwLm5oICogci5oO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgaWYgdGhpcyBjaGlwIGlzIGRpbW1lZCBieSBwb3dlciBvdXRhZ2VcbiAgICAgIGxldCBhbHBoYSA9IDE7XG4gICAgICBpZiAodGhpcy5wb3dlck91dGFnZUFjdGl2ZSAmJiAhdGhpcy5wb3dlclJlc3RvcmVkICYmIC9eRkFbNC03XSQvLnRlc3QoY2hpcC5sYWJlbCkpIHtcbiAgICAgICAgYWxwaGEgPSAwLjI1ICsgMC4yNSAqIE1hdGguYWJzKE1hdGguc2luKHRoaXMuZmxpY2tlclBoYXNlKSk7XG4gICAgICB9XG5cbiAgICAgIC8vIEhpZ2hsaWdodCBTVU0gLyBDQVJSWSBvdXRwdXQgTEVEIGJveGVzIHdoZW4gYWN0aXZlXG4gICAgICBsZXQgbGl0ID0gZmFsc2U7XG4gICAgICBpZiAoY2ZnLm1vZGUgPT09ICdoYWxmLWFkZGVyJyAmJiB0aGlzLnBoYXNlID09PSAndGVzdGluZycpIHtcbiAgICAgICAgaWYgKGNoaXAubGFiZWwgPT09ICdTVU0gT1VUJykgbGl0ID0gKHRoaXMuYml0QSBeIHRoaXMuYml0QikgPT09IDE7XG4gICAgICAgIGlmIChjaGlwLmxhYmVsID09PSAnQ0FSUlkgT1VUJykgbGl0ID0gKHRoaXMuYml0QSAmIHRoaXMuYml0QikgPT09IDE7XG4gICAgICB9IGVsc2UgaWYgKGNmZy5tb2RlID09PSAnZnVsbC1hZGRlcicgJiYgdGhpcy5waGFzZSA9PT0gJ3Rlc3RpbmcnKSB7XG4gICAgICAgIGNvbnN0IHRvdCA9IHRoaXMuYml0QSArIHRoaXMuYml0QiArIHRoaXMuYml0Q2luO1xuICAgICAgICBpZiAoY2hpcC5sYWJlbCA9PT0gJ1NVTScpIGxpdCA9ICh0b3QgJiAxKSA9PT0gMTtcbiAgICAgICAgaWYgKGNoaXAubGFiZWwgPT09ICdDT1VUJykgbGl0ID0gKCh0b3QgPj4gMSkgJiAxKSA9PT0gMTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUobGl0ID8gY2hpcC5hY2NlbnQgOiAweDE0MjAzMiwgbGl0ID8gMC4yOCA6IDAuOTIgKiBhbHBoYSk7XG4gICAgICB0aGlzLmJvYXJkR2Z4LmZpbGxSb3VuZGVkUmVjdChwb3MueCAtIGN3ICogMC41LCBwb3MueSAtIGNoICogMC41LCBjdywgY2gsIDgpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5saW5lU3R5bGUobGl0ID8gMi41IDogMS41LCBjaGlwLmFjY2VudCwgKGxpdCA/IDEgOiAwLjU1KSAqIGFscGhhKTtcbiAgICAgIHRoaXMuYm9hcmRHZnguc3Ryb2tlUm91bmRlZFJlY3QocG9zLnggLSBjdyAqIDAuNSwgcG9zLnkgLSBjaCAqIDAuNSwgY3csIGNoLCA4KTtcbiAgICB9XG5cbiAgICAvLyAzLiBEcmF3IDgtYml0IE91dHB1dCBMRURzIHJvdyBmb3IgU3RhZ2VzIDMtNlxuICAgIGlmIChhbHU4KSB7XG4gICAgICBjb25zdCBsZWZ0TWFyZ2luID0gY2ZnLm1vZGUgPT09ICdyaXBwbGUtOGJpdCcgPyAwLjE0IDogMC4yO1xuICAgICAgY29uc3Qgc3RlcCA9ICgwLjk0IC0gbGVmdE1hcmdpbikgLyA4O1xuICAgICAgZm9yIChsZXQgYml0ID0gMDsgYml0IDwgODsgYml0KyspIHtcbiAgICAgICAgY29uc3QgY29sID0gNyAtIGJpdDtcbiAgICAgICAgY29uc3QgY3ggPSByLnggKyAobGVmdE1hcmdpbiArIHN0ZXAgKiAoY29sICsgMC41KSkgKiByLnc7XG4gICAgICAgIGNvbnN0IGN5ID0gci55ICsgMC43NSAqIHIuaDtcbiAgICAgICAgY29uc3QgaXNIaWdoID0gYWx1OC5sYW5lc1tiaXRdLnN1bSA9PT0gMTtcbiAgICAgICAgY29uc3QgZGltbWVkID0gdGhpcy5wb3dlck91dGFnZUFjdGl2ZSAmJiAhdGhpcy5wb3dlclJlc3RvcmVkICYmIGJpdCA+PSA0O1xuXG4gICAgICAgIC8vIFZlcnRpY2FsIGludGVybmFsIGNvcHBlciB0cmFjZSBmcm9tIEEvQiBzd2l0Y2hlcyBkb3duIHRocm91Z2ggRkEgdG8gT3V0cHV0IExFRFxuICAgICAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZSgxLjUsIGlzSGlnaCA/IDB4MzhiZGY4IDogMHgzMzQxNTUsIGRpbW1lZCA/IDAuMiA6IDAuNyk7XG4gICAgICAgIHRoaXMuYm9hcmRHZngubGluZUJldHdlZW4oY3gsIHIueSArIDAuMjYgKiByLmgsIGN4LCBjeSAtIDEyKTtcblxuICAgICAgICB0aGlzLmJvYXJkR2Z4LmZpbGxTdHlsZShpc0hpZ2ggPyAweDM4YmRmOCA6IDB4MWUyOTNiLCBkaW1tZWQgPyAwLjI1IDogMSk7XG4gICAgICAgIHRoaXMuYm9hcmRHZnguZmlsbENpcmNsZShjeCwgY3ksIDEzKTtcbiAgICAgICAgdGhpcy5ib2FyZEdmeC5saW5lU3R5bGUoMiwgaXNIaWdoID8gMHg3ZGQzZmMgOiAweDQ3NTU2OSwgZGltbWVkID8gMC4zIDogMSk7XG4gICAgICAgIHRoaXMuYm9hcmRHZnguc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgMTMpO1xuXG4gICAgICAgIGNvbnN0IGxlZFR4dCA9IHRoaXMuc3VtTGVkVGV4dHNbYml0XTtcbiAgICAgICAgaWYgKGxlZFR4dCkge1xuICAgICAgICAgIGxlZFR4dC5zZXRUZXh0KGlzSGlnaCA/ICcxJyA6ICcwJyk7XG4gICAgICAgICAgbGVkVHh0LnNldENvbG9yKGlzSGlnaCA/ICcjMDYxMDFjJyA6ICcjOTRhM2I4Jyk7XG4gICAgICAgICAgbGVkVHh0LnNldEFscGhhKGRpbW1lZCA/IDAuMyA6IDEpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFBvd2VyIG91dGFnZSB3YXJuaW5nIHpvbmUgb3ZlcmxheSBvdmVyIEJpdHMgNFx1MjAxMzdcbiAgICAgIGlmICh0aGlzLnBvd2VyT3V0YWdlQWN0aXZlICYmICF0aGlzLnBvd2VyUmVzdG9yZWQpIHtcbiAgICAgICAgY29uc3Qgem9uZVggPSByLnggKyBsZWZ0TWFyZ2luICogci53O1xuICAgICAgICBjb25zdCB6b25lVyA9IHN0ZXAgKiA0ICogci53O1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuMTUgKyAwLjEyICogTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5mbGlja2VyUGhhc2UpKTtcbiAgICAgICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoMHhmNTllMGIsIHB1bHNlKTtcbiAgICAgICAgdGhpcy5ib2FyZEdmeC5maWxsUm91bmRlZFJlY3Qoem9uZVgsIHIueSArIDAuNDQgKiByLmgsIHpvbmVXLCAwLjM2ICogci5oLCA4KTtcbiAgICAgICAgdGhpcy5ib2FyZEdmeC5saW5lU3R5bGUoMiwgMHhmNTllMGIsIDAuNzUpO1xuICAgICAgICB0aGlzLmJvYXJkR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHpvbmVYLCByLnkgKyAwLjQ0ICogci5oLCB6b25lVywgMC4zNiAqIHIuaCwgOCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNC4gRHJhdyBpbnRlcmFjdGl2ZSBTd2l0Y2hlcyAoMCAvIDEpXG4gICAgZm9yIChjb25zdCBzdyBvZiB0aGlzLnN3aXRjaGVzKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy50b1NjcmVlbihzdy5ueCwgc3cubnkpO1xuICAgICAgY29uc3QgdyA9IE1hdGgubWF4KDM2LCBzdy5udyAqIHIudyk7XG4gICAgICBjb25zdCBoID0gTWF0aC5tYXgoMzAsIHN3Lm5oICogci5oKTtcbiAgICAgIGNvbnN0IHZhbCA9IHN3LmdldFZhbHVlKCk7XG5cbiAgICAgIHRoaXMuYm9hcmRHZnguZmlsbFN0eWxlKHZhbCA/IHN3LmNvbG9yT24gOiAweDE2MjIzNCwgdmFsID8gMC4yOCA6IDAuOTUpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsUm91bmRlZFJlY3QoYy54IC0gdyAqIDAuNSwgYy55IC0gaCAqIDAuNSwgdywgaCwgNyk7XG4gICAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZSgyLCB2YWwgPyBzdy5jb2xvck9uIDogMHg2NDc0OGIsIDAuOSk7XG4gICAgICB0aGlzLmJvYXJkR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KGMueCAtIHcgKiAwLjUsIGMueSAtIGggKiAwLjUsIHcsIGgsIDcpO1xuXG4gICAgICBjb25zdCBzd1R4dCA9IHRoaXMuc3dpdGNoVGV4dHMuZ2V0KHN3LmlkKTtcbiAgICAgIGlmIChzd1R4dCkge1xuICAgICAgICBzd1R4dC5zZXRUZXh0KHN3LmlkID09PSAnc3dfc3ViJyA/ICh2YWwgPyAnU1VCJyA6ICdBREQnKSA6IFN0cmluZyh2YWwpKTtcbiAgICAgICAgc3dUeHQuc2V0Q29sb3IodmFsID8gJyNmZmZmZmYnIDogJyM5NGEzYjgnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA1LiBHdWlkZWQgZGFzaGVkIGhpbnQgdHJhY2UgZm9yIG5leHQgd2lyZVxuICAgIGNvbnN0IG5leHRXaXJlID0gdGhpcy5nZXROZXh0UmVxdWlyZWRXaXJlKCk7XG4gICAgaWYgKG5leHRXaXJlICYmIHRoaXMuc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgcDEgPSB0aGlzLmdldFBpblNjcmVlblBvcyhuZXh0V2lyZS5mcm9tKTtcbiAgICAgIGNvbnN0IHAyID0gdGhpcy5nZXRQaW5TY3JlZW5Qb3MobmV4dFdpcmUudG8pO1xuICAgICAgY29uc3QgcHVsc2VBbHBoYSA9IDAuMzUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNSk7XG4gICAgICBjb25zdCBndWlkZUNvbG9yID0gbmV4dFdpcmUuaXNQb3dlciA/IDB4MTBiOTgxIDogMHhmNWI5NDI7XG4gICAgICB0aGlzLmRyYXdNaXRlcmVkVHJhY2UodGhpcy53aXJlR2Z4LCBwMS54LCBwMS55LCBwMi54LCBwMi55LCBndWlkZUNvbG9yLCAyLjUsIHB1bHNlQWxwaGEpO1xuXG4gICAgICAvLyBHbG93aW5nIHJpbmdzIG9uIGJvdGggZW5kcG9pbnRzXG4gICAgICBjb25zdCByaW5nUiA9IDEzICsgNCAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDYpO1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi41LCBndWlkZUNvbG9yLCAwLjkpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocDEueCwgcDEueSwgcmluZ1IpO1xuICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUocDIueCwgcDIueSwgcmluZ1IpO1xuICAgIH1cblxuICAgIC8vIDYuIFBsYWNlZCB3aXJlcyArIGlsbHVtaW5hdGVkIHNpZ25hbCBwdWxzZXNcbiAgICBmb3IgKGNvbnN0IHdpcmUgb2YgdGhpcy5wbGFjZWRXaXJlcykge1xuICAgICAgY29uc3QgcDEgPSB0aGlzLmdldFBpblNjcmVlblBvcyh3aXJlLmZyb20pO1xuICAgICAgY29uc3QgcDIgPSB0aGlzLmdldFBpblNjcmVlblBvcyh3aXJlLnRvKTtcbiAgICAgIGNvbnN0IGlzSGlnaCA9IHRoaXMuaXNXaXJlSGlnaCh3aXJlKTtcbiAgICAgIGNvbnN0IGlzQ2FycnkgPSB3aXJlLmZyb20uaW5jbHVkZXMoJ2NvdXQnKSB8fCB3aXJlLmZyb20uaW5jbHVkZXMoJ2FuZCcpIHx8IHdpcmUuZnJvbS5pbmNsdWRlcygnYzEnKSB8fCB3aXJlLmZyb20uaW5jbHVkZXMoJ2MyJykgfHwgd2lyZS5mcm9tLmluY2x1ZGVzKCdvcicpO1xuICAgICAgY29uc3QgYWN0aXZlQ29sb3IgPSB3aXJlLmlzUG93ZXIgPyAweDEwYjk4MSA6IGlzQ2FycnkgPyAweGY1OWUwYiA6IDB4MzhiZGY4O1xuICAgICAgY29uc3QgYmFzZUNvbG9yID0gd2lyZS5pc1Bvd2VyID8gMHgxMGI5ODEgOiBpc0hpZ2ggPyBhY3RpdmVDb2xvciA6IDB4ZDk4YTRlO1xuXG4gICAgICB0aGlzLmRyYXdNaXRlcmVkVHJhY2UodGhpcy53aXJlR2Z4LCBwMS54LCBwMS55LCBwMi54LCBwMi55LCBiYXNlQ29sb3IsIGlzSGlnaCA/IDQuNSA6IDMsIGlzSGlnaCA/IDAuOTUgOiAwLjcyKTtcblxuICAgICAgLy8gVHJhdmVsaW5nIGx1bWlub3VzIHB1bHNlIGJlYWQgd2hlbiBsb2dpYyBzaWduYWwgaXMgMVxuICAgICAgaWYgKGlzSGlnaCkge1xuICAgICAgICBjb25zdCB0ID0gKHRoaXMuZWxhcHNlZCAqIDEuMTUpICUgMTtcbiAgICAgICAgY29uc3QgcHQgPSB0aGlzLnNhbXBsZU1pdGVyZWRUcmFjZShwMS54LCBwMS55LCBwMi54LCBwMi55LCB0KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoYWN0aXZlQ29sb3IsIDAuMzUpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocHQueCwgcHQueSwgOSk7XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjk1KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHB0LngsIHB0LnksIDQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDcuIExpdmUgcnViYmVyLWJhbmQgd2lyZSB3aGlsZSBkcmFnZ2luZ1xuICAgIGlmICh0aGlzLmRyYWdnaW5nUGluSWQpIHtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5nZXRQaW5TY3JlZW5Qb3ModGhpcy5kcmFnZ2luZ1BpbklkKTtcbiAgICAgIHRoaXMuZHJhd01pdGVyZWRUcmFjZShcbiAgICAgICAgdGhpcy53aXJlR2Z4LFxuICAgICAgICBwMS54LFxuICAgICAgICBwMS55LFxuICAgICAgICB0aGlzLmRyYWdQb2ludGVyWCxcbiAgICAgICAgdGhpcy5kcmFnUG9pbnRlclksXG4gICAgICAgIDB4N2RkM2ZjLFxuICAgICAgICAzLjUsXG4gICAgICAgIDAuOTVcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gOC4gRHJhdyBhbGwgY29wcGVyL2dvbGQgc29sZGVyIHBpbnNcbiAgICBmb3IgKGNvbnN0IHBpbiBvZiB0aGlzLnBpbnMpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ2V0UGluU2NyZWVuUG9zKHBpbi5pZCk7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zZWxlY3RlZFBpbklkID09PSBwaW4uaWQ7XG4gICAgICBjb25zdCBpc1Bvd2VyID0gcGluLmRpciA9PT0gJ3Bvd2VyLW91dCcgfHwgcGluLmRpciA9PT0gJ3Bvd2VyLWluJztcbiAgICAgIGNvbnN0IHBhZENvbG9yID0gaXNQb3dlciA/IDB4MTBiOTgxIDogaXNTZWxlY3RlZCA/IDB4MzhiZGY4IDogMHhmNWI5NDI7XG5cbiAgICAgIHRoaXMud2lyZUdmeC5maWxsU3R5bGUoMHgwYjExMWEsIDEpO1xuICAgICAgdGhpcy53aXJlR2Z4LmZpbGxDaXJjbGUocG9zLngsIHBvcy55LCA5KTtcbiAgICAgIHRoaXMud2lyZUdmeC5saW5lU3R5bGUoMywgcGFkQ29sb3IsIDEpO1xuICAgICAgdGhpcy53aXJlR2Z4LnN0cm9rZUNpcmNsZShwb3MueCwgcG9zLnksIDgpO1xuICAgICAgdGhpcy53aXJlR2Z4LmZpbGxTdHlsZShwYWRDb2xvciwgaXNTZWxlY3RlZCA/IDEgOiAwLjc1KTtcbiAgICAgIHRoaXMud2lyZUdmeC5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgMy41KTtcbiAgICB9XG5cbiAgICAvLyA5LiBEcmF3IHNwYXJrcyAmIGNlbGVicmF0aW9uIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3Qgc3Agb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgc3AubGlmZSAvIHNwLm1heExpZmUpO1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoc3AuY29sb3IsIGFscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShzcC54LCBzcC55LCBzcC5zaXplICogYWxwaGEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd01pdGVyZWRUcmFjZShcbiAgICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgdGhpY2tuZXNzOiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBtaWRYID0gKHgxICsgeDIpICogMC41O1xuICAgIGdmeC5saW5lU3R5bGUodGhpY2tuZXNzLCBjb2xvciwgYWxwaGEpO1xuICAgIGdmeC5iZWdpblBhdGgoKTtcbiAgICBnZngubW92ZVRvKHgxLCB5MSk7XG4gICAgZ2Z4LmxpbmVUbyhtaWRYLCB5MSk7XG4gICAgZ2Z4LmxpbmVUbyhtaWRYLCB5Mik7XG4gICAgZ2Z4LmxpbmVUbyh4MiwgeTIpO1xuICAgIGdmeC5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIHNhbXBsZU1pdGVyZWRUcmFjZShcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIHQ6IG51bWJlclxuICApOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IG1pZFggPSAoeDEgKyB4MikgKiAwLjU7XG4gICAgY29uc3QgczEgPSBNYXRoLmFicyhtaWRYIC0geDEpO1xuICAgIGNvbnN0IHMyID0gTWF0aC5hYnMoeTIgLSB5MSk7XG4gICAgY29uc3QgczMgPSBNYXRoLmFicyh4MiAtIG1pZFgpO1xuICAgIGNvbnN0IHRvdGFsID0gTWF0aC5tYXgoMSwgczEgKyBzMiArIHMzKTtcbiAgICBsZXQgZCA9IHQgKiB0b3RhbDtcbiAgICBpZiAoZCA8PSBzMSkge1xuICAgICAgY29uc3QgZiA9IHMxID4gMCA/IGQgLyBzMSA6IDA7XG4gICAgICByZXR1cm4geyB4OiB4MSArIChtaWRYIC0geDEpICogZiwgeTogeTEgfTtcbiAgICB9XG4gICAgZCAtPSBzMTtcbiAgICBpZiAoZCA8PSBzMikge1xuICAgICAgY29uc3QgZiA9IHMyID4gMCA/IGQgLyBzMiA6IDA7XG4gICAgICByZXR1cm4geyB4OiBtaWRYLCB5OiB5MSArICh5MiAtIHkxKSAqIGYgfTtcbiAgICB9XG4gICAgZCAtPSBzMjtcbiAgICBjb25zdCBmID0gczMgPiAwID8gZCAvIHMzIDogMDtcbiAgICByZXR1cm4geyB4OiBtaWRYICsgKHgyIC0gbWlkWCkgKiBmLCB5OiB5MiB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBUZWxlbWV0cnlGbGFncyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEJpdExhbmVSZXN1bHQge1xuICBiaXQ6IG51bWJlcjtcbiAgYTogbnVtYmVyO1xuICBiOiBudW1iZXI7XG4gIGJFZmY6IG51bWJlcjtcbiAgY2luOiBudW1iZXI7XG4gIHN1bTogbnVtYmVyO1xuICBjb3V0OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQWx1OFJlc3VsdCB7XG4gIGxhbmVzOiBCaXRMYW5lUmVzdWx0W107XG4gIHVuc2lnbmVkU3VtOiBudW1iZXI7XG4gIHNpZ25lZFN1bTogbnVtYmVyO1xuICBzaWduZWRBOiBudW1iZXI7XG4gIHNpZ25lZEI6IG51bWJlcjtcbiAgZmxhZ3M6IFRlbGVtZXRyeUZsYWdzO1xuICBiaW5hcnlTdHI6IHN0cmluZztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRvU2lnbmVkOCh2YWw6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IHYgPSB2YWwgJiAweGZmO1xuICByZXR1cm4gdiA+PSAxMjggPyB2IC0gMjU2IDogdjtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRvQmluYXJ5OCh2YWw6IG51bWJlcik6IHN0cmluZyB7XG4gIHJldHVybiAodmFsICYgMHhmZikudG9TdHJpbmcoMikucGFkU3RhcnQoOCwgJzAnKTtcbn1cblxuLyoqXG4gKiBTaW11bGF0ZXMgYW4gOC1iaXQgUmlwcGxlLUNhcnJ5IEFkZGVyL1N1YnRyYWN0b3IuXG4gKiBXaGVuIHN1Yk1vZGUgaXMgdHJ1ZSwgY29tcHV0ZXMgQSArICh+QikgKyAxIChUd28ncy1Db21wbGVtZW50IHN1YnRyYWN0aW9uKS5cbiAqIGBjYXJyeUxpbmtlZFtpXWAgaW5kaWNhdGVzIHdoZXRoZXIgQ291dCBvZiBiaXQgaSBpcyB3aXJlZCBpbnRvIENpbiBvZiBiaXQgaSsxIChmb3IgaT0wLi42KS5cbiAqIGBwb3dlcmVkTWFza1tpXWAgaW5kaWNhdGVzIHdoZXRoZXIgbGFuZSBpIGhhcyBzdGFibGUgcG93ZXIgKHVucG93ZXJlZCBsYW5lcyBvdXRwdXQgMCkuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjb21wdXRlQWx1OChcbiAgYUJ5dGU6IG51bWJlcixcbiAgYkJ5dGU6IG51bWJlcixcbiAgc3ViTW9kZTogYm9vbGVhbixcbiAgY2FycnlMaW5rZWQ6IGJvb2xlYW5bXSxcbiAgcG93ZXJlZE1hc2s6IGJvb2xlYW5bXVxuKTogQWx1OFJlc3VsdCB7XG4gIGNvbnN0IGxhbmVzOiBCaXRMYW5lUmVzdWx0W10gPSBbXTtcbiAgbGV0IHN1bUJ5dGUgPSAwO1xuICBsZXQgY2luID0gc3ViTW9kZSA/IDEgOiAwO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgY29uc3QgYSA9IChhQnl0ZSA+PiBpKSAmIDE7XG4gICAgY29uc3QgYiA9IChiQnl0ZSA+PiBpKSAmIDE7XG4gICAgY29uc3QgYkVmZiA9IHN1Yk1vZGUgPyBiIF4gMSA6IGI7XG4gICAgY29uc3QgbGFuZUNpbiA9IGkgPT09IDAgPyBjaW4gOiAoY2FycnlMaW5rZWRbaSAtIDFdID8gbGFuZXNbaSAtIDFdLmNvdXQgOiAwKTtcbiAgICBjb25zdCBwb3dlcmVkID0gcG93ZXJlZE1hc2tbaV0gIT09IGZhbHNlO1xuXG4gICAgY29uc3QgcmF3U3VtID0gYSBeIGJFZmYgXiBsYW5lQ2luO1xuICAgIGNvbnN0IHJhd0NvdXQgPSAoYSAmIGJFZmYpIHwgKGxhbmVDaW4gJiAoYSBeIGJFZmYpKTtcblxuICAgIGNvbnN0IHN1bSA9IHBvd2VyZWQgPyByYXdTdW0gOiAwO1xuICAgIGNvbnN0IGNvdXQgPSBwb3dlcmVkID8gcmF3Q291dCA6IDA7XG5cbiAgICBpZiAoc3VtKSBzdW1CeXRlIHw9IDEgPDwgaTtcbiAgICBsYW5lcy5wdXNoKHsgYml0OiBpLCBhLCBiLCBiRWZmLCBjaW46IGxhbmVDaW4sIHN1bSwgY291dCB9KTtcbiAgfVxuXG4gIGNvbnN0IGNJbjcgPSBsYW5lc1s3XS5jaW47XG4gIGNvbnN0IGNPdXQ3ID0gbGFuZXNbN10uY291dDtcblxuICBjb25zdCBmbGFnczogVGVsZW1ldHJ5RmxhZ3MgPSB7XG4gICAgemVybzogc3VtQnl0ZSA9PT0gMCxcbiAgICBuZWdhdGl2ZTogKChzdW1CeXRlID4+IDcpICYgMSkgPT09IDEsXG4gICAgY2Fycnk6IGNPdXQ3ID09PSAxLFxuICAgIG92ZXJmbG93OiAoY0luNyBeIGNPdXQ3KSA9PT0gMVxuICB9O1xuXG4gIHJldHVybiB7XG4gICAgbGFuZXMsXG4gICAgdW5zaWduZWRTdW06IHN1bUJ5dGUsXG4gICAgc2lnbmVkU3VtOiB0b1NpZ25lZDgoc3VtQnl0ZSksXG4gICAgc2lnbmVkQTogdG9TaWduZWQ4KGFCeXRlKSxcbiAgICBzaWduZWRCOiB0b1NpZ25lZDgoYkJ5dGUpLFxuICAgIGZsYWdzLFxuICAgIGJpbmFyeVN0cjogdG9CaW5hcnk4KHN1bUJ5dGUpXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDb25jZXB0Q2FyZCwgU3RhZ2VDb25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX1RFUk1TOiBBcnJheTx7IHRlcm06IHN0cmluZzsgZGVmaW5pdGlvbjogc3RyaW5nIH0+ID0gW1xuICB7XG4gICAgdGVybTogJ0JpdCAoQmluYXJ5IERpZ2l0KScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdUaGUgc21hbGxlc3QgcGllY2Ugb2YgY29tcHV0ZXIgZGF0YTogZWl0aGVyIDAgKE9GRiAvIGxvdyB2b2x0YWdlKSBvciAxIChPTiAvIGhpZ2ggdm9sdGFnZSkuIEVpZ2h0IGJpdHMgdG9nZXRoZXIgZm9ybSAxIEJ5dGUuJ1xuICB9LFxuICB7XG4gICAgdGVybTogJ1hPUiBHYXRlIChFeGNsdXNpdmUgT1IpJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ091dHB1dHMgMSBvbmx5IHdoZW4gaXRzIHR3byBpbnB1dHMgYXJlIERJRkZFUkVOVCAoMCAmIDEsIG9yIDEgJiAwKS4gUGVyZmVjdCBmb3IgY29tcHV0aW5nIHRoZSBTdW0gYml0IG9mIGJpbmFyeSBhZGRpdGlvbiEnXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQU5EIEdhdGUnLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnT3V0cHV0cyAxIG9ubHkgd2hlbiBCT1RIIGlucHV0cyBhcmUgMS4gVXNlZCB0byBkZXRlY3Qgd2hlbiAxICsgMSA9IDIgKGJpbmFyeSAxMCkgYW5kIGdlbmVyYXRlIGEgQ2FycnkgYml0LidcbiAgfSxcbiAge1xuICAgIHRlcm06ICdPUiBHYXRlJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ091dHB1dHMgMSBpZiBFSVRIRVIgaW5wdXQgKG9yIGJvdGgpIGlzIDEuIENvbWJpbmVzIGNhcnJ5IHNpZ25hbHMgaW5zaWRlIGEgRnVsbC1BZGRlci4nXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnSGFsZi1BZGRlcicsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdBIDItZ2F0ZSBjaXJjdWl0IChYT1IgKyBBTkQpIHRoYXQgYWRkcyB0d28gc2luZ2xlIGJpdHMgKEEgYW5kIEIpIHRvIHByb2R1Y2UgYSBTdW0gYml0IGFuZCBhIENhcnJ5LU91dCBiaXQuJ1xuICB9LFxuICB7XG4gICAgdGVybTogJ0Z1bGwtQWRkZXIgKENhcnJ5LUluICYgQ2FycnktT3V0KScsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdDb21iaW5lcyB0d28gSGFsZi1BZGRlcnMgYW5kIGFuIE9SIGdhdGUgc28gaXQgY2FuIGFkZCBBLCBCLCBBTkQgYSBDYXJyeS1JbiAoQ2luKSBmcm9tIHRoZSBwcmV2aW91cyBjb2x1bW4sIHBhc3NpbmcgQ2FycnktT3V0IChDb3V0KSB0byB0aGUgbmV4dC4nXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnOC1CaXQgUmlwcGxlLUNhcnJ5IEFkZGVyJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ0VpZ2h0IEZ1bGwtQWRkZXJzIGNoYWluZWQgc2lkZS1ieS1zaWRlLiBKdXN0IGxpa2UgY2FycnlpbmcgYSAxIHdoZW4gYWRkaW5nIG9uIHBhcGVyLCBlYWNoIGxhbmUgcGFzc2VzIGl0cyBDYXJyeS1PdXQgdG8gdGhlIG5leHQgbGFuZVxcJ3MgQ2FycnktSW4uJ1xuICB9LFxuICB7XG4gICAgdGVybTogXCJUd28ncy1Db21wbGVtZW50XCIsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdIb3cgbW9kZXJuIENQVXMgc3RvcmUgbmVnYXRpdmUgbnVtYmVycyBpbiBiaW5hcnkhIEZsaXAgYWxsIGJpdHMgb2YgQiBhbmQgYWRkIDEgKGJ5IHNldHRpbmcgQ2luID0gMSkgdG8gdHVybiBhZGRpdGlvbiAoQSArIEIpIGludG8gc3VidHJhY3Rpb24gKEEgXHUyMjEyIEIpLiBCaXQgNyByZXByZXNlbnRzIFx1MjIxMjEyOC4nXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnWmVybyBGbGFnIChaKSAmIE5lZ2F0aXZlIEZsYWcgKE4pJyxcbiAgICBkZWZpbml0aW9uOlxuICAgICAgJ1N0YXR1cyBsaWdodHMgb24gYW4gQUxVLiBaZXJvIChaID0gMSkgbGlnaHRzIHVwIHdoZW4gZXZlcnkgb3V0cHV0IGJpdCBpcyAwLiBOZWdhdGl2ZSAoTiA9IDEpIGxpZ2h0cyB1cCB3aGVuIHRoZSB0b3Agc2lnbiBiaXQgKEJpdCA3KSBpcyAxLidcbiAgfSxcbiAge1xuICAgIHRlcm06ICc4LUJpdCBTaWduZWQgT3ZlcmZsb3cgKFYgRmxhZyknLFxuICAgIGRlZmluaXRpb246XG4gICAgICAnSGFwcGVucyB3aGVuIGEgc2lnbmVkIGFuc3dlciBnb2VzIG91dHNpZGUgXHUyMjEyMTI4IHRvICsxMjcgKGxpa2UgKzEwMCArICs1MCA9ICsxNTApLCB3cmFwcGluZyBhcm91bmQgdG8gYSB3cm9uZyBuZWdhdGl2ZSBudW1iZXIhIFJlYWwgcm9ja2V0cyBjaGVjayBWIHNvIGd1aWRhbmNlIGNvbXB1dGVycyBuZXZlciBjcmFzaC4nXG4gIH0sXG4gIHtcbiAgICB0ZXJtOiAnQmFja3VwIFBvd2VyIFJlcm91dGluZycsXG4gICAgZGVmaW5pdGlvbjpcbiAgICAgICdXaGVuIGVsZWN0cmljYWwgaW50ZXJmZXJlbmNlIGNhdXNlcyBhIGJyb3dub3V0IG9uIHBhcnQgb2YgYSBjaXJjdWl0IGJvYXJkLCBlbmdpbmVlcnMgYnJpZGdlIGEgYmFja3VwIGJhdHRlcnkgbGluZSB0byBzdGFiaWxpemUgdm9sdGFnZSB0byB0aG9zZSBsb2dpYyBnYXRlcy4nXG4gIH1cbl07XG5cbmV4cG9ydCBjb25zdCBDT05DRVBUUzogUmVjb3JkPHN0cmluZywgQ29uY2VwdENhcmQ+ID0ge1xuICBoYWxmQWRkZXI6IHtcbiAgICBpZDogJ2hhbGZBZGRlcicsXG4gICAgZXllYnJvdzogJ1NUQUdFIDEgXHUyMDIyIElOVEVSQUNUSVZFIFRVVE9SSUFMJyxcbiAgICB0aXRsZTogJ1dlbGNvbWUgdG8gdGhlIEFMVSEgQnVpbGQgYSBIYWxmLUFkZGVyJyxcbiAgICBib2R5OlxuICAgICAgJ0V2ZXJ5IGNvbXB1dGVyIENQVSBoYXMgYW4gQXJpdGhtZXRpYyBMb2dpYyBVbml0IChBTFUpIHRoYXQgZG9lcyBtYXRoIHVzaW5nIHNpbXBsZSBlbGVjdHJpY2FsIHN3aXRjaGVzOiAwIChPRkYpIGFuZCAxIChPTikuIEEgSGFsZi1BZGRlciBhZGRzIHR3byBiaXRzIChBIGFuZCBCKSB1c2luZyBqdXN0IHR3byBsb2dpYyBnYXRlczogYW4gWE9SIGdhdGUgZm9yIHRoZSBTdW0sIGFuZCBhbiBBTkQgZ2F0ZSBmb3IgdGhlIENhcnJ5LicsXG4gICAgZXhhbXBsZUh0bWw6XG4gICAgICAnPHN0cm9uZz5YT1IgR2F0ZSAoU3VtKTo8L3N0cm9uZz4gMSB3aGVuIEEgJm5lOyBCICZuYnNwO3wmbmJzcDsgPHN0cm9uZz5BTkQgR2F0ZSAoQ2FycnkpOjwvc3Ryb25nPiAxIHdoZW4gQSA9IDEgQU5EIEIgPSAxPGJyLz4nICtcbiAgICAgICdFeGFtcGxlOiA8Y29kZT4xICsgMSA9IDEwPC9jb2RlPiBpbiBiaW5hcnkgJnJhcnI7IDxzdHJvbmc+U1VNID0gMDwvc3Ryb25nPiwgPHN0cm9uZz5DQVJSWSA9IDE8L3N0cm9uZz4uPGJyLz4nICtcbiAgICAgICc8ZW0+VGlwOiBEcmFnIChvciB0YXApIGZyb20gZWFjaCBnbG93aW5nIGNvcHBlciBwaW4gdG8gaXRzIG1hdGNoaW5nIHRhcmdldCBwaW4hPC9lbT4nLFxuICAgIGN0YUxhYmVsOiAnU1RBUlQgR1VJREVEIFdJUklORydcbiAgfSxcbiAgZnVsbEFkZGVyOiB7XG4gICAgaWQ6ICdmdWxsQWRkZXInLFxuICAgIGV5ZWJyb3c6ICdTVEFHRSAyIFx1MjAyMiBNVUxUSS1CSVQgQlVJTERJTkcgQkxPQ0snLFxuICAgIHRpdGxlOiAnVXBncmFkZSB0byBhIEZ1bGwtQWRkZXIgKENhcnJ5LUluICYgT1IgR2F0ZSknLFxuICAgIGJvZHk6XG4gICAgICAnQSBIYWxmLUFkZGVyIGNhbiBvbmx5IGFkZCB0d28gYml0cy4gV2hhdCBpZiB0aGUgY29sdW1uIHRvIHlvdXIgcmlnaHQgY2FycmllZCBhIDEgb3Zlcj8gQSBGdWxsLUFkZGVyIGNoYWlucyB0d28gSGFsZi1BZGRlcnMgcGx1cyBhbiBPUiBnYXRlIHNvIGl0IGNhbiBhZGQgQSArIEIgKyBDYXJyeS1JbiAoQ2luKSwgcHJvZHVjaW5nIGEgU3VtIGFuZCBhIENhcnJ5LU91dCAoQ291dCkuJyxcbiAgICBleGFtcGxlSHRtbDpcbiAgICAgICc8c3Ryb25nPldhdGNoIG91dCBmb3Igc2hvcnQgY2lyY3VpdHMhPC9zdHJvbmc+IENvbm5lY3RpbmcgdGhlIHdyb25nIHBpbiB0cmlnZ2VycyBhIGhhcm1sZXNzIHNwYXJrIGFuZCByZXNldHMgdGhlIGJvYXJkIHNvIHlvdSBjYW4gcmV0cnkgcmlnaHQgYXdheS48YnIvPicgK1xuICAgICAgJ0dvYWw6IFdpcmUgSEExLCBIQTIsIGFuZCB0aGUgT1IgZ2F0ZSwgdGhlbiB0ZXN0IDxjb2RlPjEgKyAxICsgMSA9IDExPC9jb2RlPiAoU3VtPTEsIENvdXQ9MSkuJyxcbiAgICBjdGFMYWJlbDogJ1dJUkUgVEhFIEZVTEwtQURERVInXG4gIH0sXG4gIHJpcHBsZThCaXQ6IHtcbiAgICBpZDogJ3JpcHBsZThCaXQnLFxuICAgIGV5ZWJyb3c6ICdTVEFHRSAzIFx1MjAyMiA4LUJJVCBBUkNISVRFQ1RVUkUnLFxuICAgIHRpdGxlOiAnQ2hhaW4gYW4gOC1CaXQgUmlwcGxlLUNhcnJ5IEFkZGVyJyxcbiAgICBib2R5OlxuICAgICAgJ05vdyB3ZSB6b29tIG91dCB0byBhIGZ1bGwgOC1iaXQgQUxVISBFaWdodCBGdWxsLUFkZGVyIGxhbmVzIHNpdCBzaWRlIGJ5IHNpZGUsIGZyb20gQml0IDAgKHZhbHVlIDEpIG9uIHRoZSByaWdodCB0byBCaXQgNyAodmFsdWUgMTI4KSBvbiB0aGUgbGVmdC4gQ2hhaW4gZXZlcnkgbGFuZVxcJ3MgQ2FycnktT3V0IChDb3V0KSBpbnRvIHRoZSBuZXh0IGxhbmVcXCdzIENhcnJ5LUluIChDaW4pIHNvIGNhcnJpZXMgcmlwcGxlIGFjcm9zcyB0aGUgYnl0ZSEnLFxuICAgIGV4YW1wbGVIdG1sOlxuICAgICAgJzxzdHJvbmc+Qml0IFZhbHVlczo8L3N0cm9uZz4gPGNvZGU+MTI4IHwgNjQgfCAzMiB8IDE2IHwgOCB8IDQgfCAyIHwgMTwvY29kZT48YnIvPicgK1xuICAgICAgJ09uY2Ugd2lyZWQsIHdhdGNoIGEgZ2xvd2luZyBjYXJyeSBwdWxzZSByaXBwbGUgZnJvbSBCaXQgMCB1cCB0byBCaXQgNCB3aGVuIGNvbXB1dGluZyByb2NrZXQgYm9vc3RlciB0aHJ1c3QhJyxcbiAgICBjdGFMYWJlbDogJ0NIQUlOIFRIRSA4IEJJVC1MQU5FUydcbiAgfSxcbiAgdHdvc0NvbXBsZW1lbnQ6IHtcbiAgICBpZDogJ3R3b3NDb21wbGVtZW50JyxcbiAgICBleWVicm93OiAnU1RBR0UgNCBcdTIwMjIgU0lHTkVEIE1BVEggJiBGTEFHUycsXG4gICAgdGl0bGU6IFwiVHdvJ3MtQ29tcGxlbWVudCAmIFplcm8gLyBOZWdhdGl2ZSBGbGFnc1wiLFxuICAgIGJvZHk6XG4gICAgICAnSG93IGRvIHJvY2tldHMgc3VidHJhY3QgdGhydXN0IG9yIG1lYXN1cmUgbmVnYXRpdmUgdmVsb2NpdHkgdXNpbmcgYW4gQWRkZXI/IFdpdGggVHdvXFwncy1Db21wbGVtZW50ISBCeSBpbnZlcnRpbmcgQlxcJ3MgYml0cyBhbmQgZmVlZGluZyAxIGludG8gQml0IDBcXCdzIENhcnJ5LUluIChTVUIgbW9kZSksIG91ciBBZGRlciBjb21wdXRlcyBBIFx1MjIxMiBCLiBXZSBhbHNvIHdpcmUgdGhlIFplcm8gKFopIGFuZCBOZWdhdGl2ZSAoTikgc3RhdHVzIGZsYWdzLicsXG4gICAgZXhhbXBsZUh0bWw6XG4gICAgICAnPHN0cm9uZz5aZXJvIEZsYWcgKFopOjwvc3Ryb25nPiBMaWdodHMgdXAgd2hlbiByZXN1bHQgPSA8Y29kZT4wMDAwMDAwMDwvY29kZT4gKDApLjxici8+JyArXG4gICAgICAnPHN0cm9uZz5OZWdhdGl2ZSBGbGFnIChOKTo8L3N0cm9uZz4gTGlnaHRzIHVwIHdoZW4gQml0IDcgKHRoZSAmbWludXM7MTI4IHNpZ24gYml0KSBpcyA8Y29kZT4xPC9jb2RlPi48YnIvPicgK1xuICAgICAgJzxlbT5UZWxlbWV0cnkgVGltZXIgQWN0aXZlOiBDb21wbGV0ZSBib3RoIGNhbGN1bGF0aW9ucyBiZWZvcmUgdGhlIGNvdW50ZG93biBlbmRzITwvZW0+JyxcbiAgICBjdGFMYWJlbDogJ1dJUkUgU1VCICYgRkxBR1MnXG4gIH0sXG4gIG92ZXJmbG93SGF6YXJkOiB7XG4gICAgaWQ6ICdvdmVyZmxvd0hhemFyZCcsXG4gICAgZXllYnJvdzogJ1NUQUdFIDUgXHUyMDIyIEZMSUdIVCBTQUZFVFkgJiBQT1dFUiBHUklEJyxcbiAgICB0aXRsZTogJzgtQml0IE92ZXJmbG93IEJ1Z3MgJiBQb3dlciBJbnRlcmZlcmVuY2UnLFxuICAgIGJvZHk6XG4gICAgICAnQW4gOC1iaXQgc2lnbmVkIG51bWJlciBjYW4gb25seSBob2xkIFx1MjIxMjEyOCB0byArMTI3LiBJZiB0d28gcG9zaXRpdmUgbnVtYmVycyBzdW0gYWJvdmUgKzEyNyAobGlrZSA4MCArIDY0ID0gMTQ0KSwgdGhlIGFuc3dlciB3cmFwcyBpbnRvIGEgbmVnYXRpdmUgbnVtYmVyIFx1MjAxNCBhbiBPdmVyZmxvdyBidWcgdGhhdCBjYW4gY3Jhc2ggYSByb2NrZXQhIFdpcmUgdGhlIE92ZXJmbG93IChWKSBkZXRlY3RvciBhbmQgd2F0Y2ggZm9yIGZsaWNrZXJpbmcgcG93ZXIgZ3JpZHMuJyxcbiAgICBleGFtcGxlSHRtbDpcbiAgICAgICc8c3Ryb25nPk92ZXJmbG93IChWKTo8L3N0cm9uZz4gSGFwcGVucyB3aGVuIENhcnJ5LUludG8tQml0LTcgJm5lOyBDYXJyeS1PdXQtb2YtQml0LTcuPGJyLz4nICtcbiAgICAgICc8c3Ryb25nPlBvd2VyIEZsaWNrZXIgSGF6YXJkOjwvc3Ryb25nPiBJZiBsYW5lcyBkaW0gYW5kIGZsaWNrZXIsIGRyYWcgYSB3aXJlIGZyb20gdGhlIDxzdHJvbmc+QmFja3VwIEJhdHRlcnk8L3N0cm9uZz4gdG8gdGhlIGdsb3dpbmcgPHN0cm9uZz5QV1ItSU48L3N0cm9uZz4gcGFkIScsXG4gICAgY3RhTGFiZWw6ICdERUZFTkQgVEhFIFJPQ0tFVCBBTFUnXG4gIH0sXG4gIG9yYml0YWxGaW5hbGU6IHtcbiAgICBpZDogJ29yYml0YWxGaW5hbGUnLFxuICAgIGV5ZWJyb3c6ICdTVEFHRSA2IFx1MjAyMiBPUkJJVEFMIElOU0VSVElPTiBGSU5BTEUnLFxuICAgIHRpdGxlOiAnRmluYWwgQnVybjogTWFzdGVyIDgtQml0IEFMVSBDaGFsbGVuZ2UnLFxuICAgIGJvZHk6XG4gICAgICAnVGhpcyBpcyBpdCBcdTIwMTQgRmluYWwgT3JiaXRhbCBJbnNlcnRpb24hIFJlcGFpciB0aGUgZGFtYWdlZCBjYXJyeSBjaGFpbiwgc3RhYmlsaXplIGFueSBlbGVjdHJpY2FsIGludGVyZmVyZW5jZSB3aXRoIHlvdXIgQmFja3VwIEJhdHRlcnksIGNhdGNoIGFueSBvdmVyZmxvdyBzdXJnZSwgYW5kIHRyYW5zbWl0IHRoZSBleGFjdCBmaW5hbCBkZWx0YS1WIHRlbGVtZXRyeSB0byByZWFjaCBzdGFibGUgb3JiaXQhJyxcbiAgICBleGFtcGxlSHRtbDpcbiAgICAgICc8c3Ryb25nPkNoZWNrbGlzdDo8L3N0cm9uZz4gMSkgUmVwYWlyIGNhcnJ5IHRyYWNlcyAmcmFycjsgMikgS2VlcCBiYWNrdXAgcG93ZXIgb25saW5lICZyYXJyOyAzKSBDYXRjaCBPdmVyZmxvdyBvciB0cmFuc21pdCBleGFjdCB0YXJnZXQgdGVsZW1ldHJ5IGJlZm9yZSBULTAhJyxcbiAgICBjdGFMYWJlbDogJ0lHTklURSBGSU5BTCBTVEFHRSdcbiAgfVxufTtcblxuZXhwb3J0IGNvbnN0IFNUQUdFUzogU3RhZ2VDb25maWdbXSA9IFtcbiAge1xuICAgIGluZGV4OiAxLFxuICAgIG1vZGU6ICdoYWxmLWFkZGVyJyxcbiAgICBuYW1lOiAnSGFsZi1BZGRlciBMYWInLFxuICAgIHJvY2tldFN0YWdlTGFiZWw6ICdQQUQgQ0hFQ0snLFxuICAgIG9yYml0UGVyY2VudDogMTAsXG4gICAgdGltZUxpbWl0U2VjOiAwLFxuICAgIGNvbmNlcHQ6IENPTkNFUFRTLmhhbGZBZGRlcixcbiAgICBnb2FsU3VtbWFyeTogJ1dpcmUgWE9SICYgQU5ELCB0ZXN0IDErMSdcbiAgfSxcbiAge1xuICAgIGluZGV4OiAyLFxuICAgIG1vZGU6ICdmdWxsLWFkZGVyJyxcbiAgICBuYW1lOiAnRnVsbC1BZGRlciBDb3JlJyxcbiAgICByb2NrZXRTdGFnZUxhYmVsOiAnSUdOSVRJT04nLFxuICAgIG9yYml0UGVyY2VudDogMjgsXG4gICAgdGltZUxpbWl0U2VjOiAwLFxuICAgIGNvbmNlcHQ6IENPTkNFUFRTLmZ1bGxBZGRlcixcbiAgICBnb2FsU3VtbWFyeTogJ1dpcmUgRnVsbC1BZGRlciwgdGVzdCAxKzErMSdcbiAgfSxcbiAge1xuICAgIGluZGV4OiAzLFxuICAgIG1vZGU6ICdyaXBwbGUtOGJpdCcsXG4gICAgbmFtZTogJzgtQml0IFJpcHBsZS1DYXJyeScsXG4gICAgcm9ja2V0U3RhZ2VMYWJlbDogJ01BWC1RIEFTQ0VOVCcsXG4gICAgb3JiaXRQZXJjZW50OiA0OCxcbiAgICB0aW1lTGltaXRTZWM6IDAsXG4gICAgY29uY2VwdDogQ09OQ0VQVFMucmlwcGxlOEJpdCxcbiAgICBnb2FsU3VtbWFyeTogJ0NoYWluIDggbGFuZXMsIGNhbGMgMTUrMT0xNidcbiAgfSxcbiAge1xuICAgIGluZGV4OiA0LFxuICAgIG1vZGU6ICd0d29zLWNvbXBsZW1lbnQnLFxuICAgIG5hbWU6IFwiVHdvJ3MtQ29tcGxlbWVudFwiLFxuICAgIHJvY2tldFN0YWdlTGFiZWw6ICdCT09TVEVSIFNFUCcsXG4gICAgb3JiaXRQZXJjZW50OiA2OCxcbiAgICB0aW1lTGltaXRTZWM6IDEyMCxcbiAgICBjb25jZXB0OiBDT05DRVBUUy50d29zQ29tcGxlbWVudCxcbiAgICBnb2FsU3VtbWFyeTogJ1RyaWdnZXIgWj0xLCB0aGVuIE49MSdcbiAgfSxcbiAge1xuICAgIGluZGV4OiA1LFxuICAgIG1vZGU6ICdvdmVyZmxvdy1oYXphcmQnLFxuICAgIG5hbWU6ICdPdmVyZmxvdyAmIFBvd2VyIEdyaWQnLFxuICAgIHJvY2tldFN0YWdlTGFiZWw6ICdMT1cgT1JCSVQnLFxuICAgIG9yYml0UGVyY2VudDogODUsXG4gICAgdGltZUxpbWl0U2VjOiAxMjAsXG4gICAgY29uY2VwdDogQ09OQ0VQVFMub3ZlcmZsb3dIYXphcmQsXG4gICAgZ29hbFN1bW1hcnk6ICdDYXRjaCBPdmVyZmxvdyArIFNhZmUgQnVybidcbiAgfSxcbiAge1xuICAgIGluZGV4OiA2LFxuICAgIG1vZGU6ICdvcmJpdGFsLWZpbmFsZScsXG4gICAgbmFtZTogJ09yYml0YWwgSW5zZXJ0aW9uJyxcbiAgICByb2NrZXRTdGFnZUxhYmVsOiAnRklOQUwgT1JCSVQnLFxuICAgIG9yYml0UGVyY2VudDogMTAwLFxuICAgIHRpbWVMaW1pdFNlYzogMTMwLFxuICAgIGNvbmNlcHQ6IENPTkNFUFRTLm9yYml0YWxGaW5hbGUsXG4gICAgZ29hbFN1bW1hcnk6ICdSZXBhaXIgQUxVICsgRmluYWwgQnVybidcbiAgfVxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3dpcmVfc25hcCdcbiAgfCAnc3dpdGNoX2NsaWNrJ1xuICB8ICdwdWxzZV9odW0nXG4gIHwgJ3NwYXJrX2Vycm9yJ1xuICB8ICdjaGltZV9zdWNjZXNzJ1xuICB8ICdzdGFnZV9sYXVuY2gnXG4gIHwgJ3Bvd2VyX2ZsaWNrZXInO1xuXG5jbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2FsdV9mb3JnZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1XG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZm9yZ2UubXAzJyxcbiAgICAgICAgd2lyZV9zbmFwOiAnYXNzZXRzL2F1ZGlvL3dpcmVfc25hcC53YXYnLFxuICAgICAgICBzd2l0Y2hfY2xpY2s6ICdhc3NldHMvYXVkaW8vc3dpdGNoX2NsaWNrLndhdicsXG4gICAgICAgIHB1bHNlX2h1bTogJ2Fzc2V0cy9hdWRpby9wdWxzZV9odW0ud2F2JyxcbiAgICAgICAgc3BhcmtfZXJyb3I6ICdhc3NldHMvYXVkaW8vc3BhcmtfZXJyb3Iud2F2JyxcbiAgICAgICAgY2hpbWVfc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9jaGltZV9zdWNjZXNzLndhdicsXG4gICAgICAgIHN0YWdlX2xhdW5jaDogJ2Fzc2V0cy9hdWRpby9zdGFnZV9sYXVuY2gud2F2JyxcbiAgICAgICAgcG93ZXJfZmxpY2tlcjogJ2Fzc2V0cy9hdWRpby9wb3dlcl9mbGlja2VyLndhdidcbiAgICAgIH0pO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4iLCAiaW1wb3J0IHsgR0xPU1NBUllfVEVSTVMgfSBmcm9tICcuL2N1cnJpY3VsdW0nO1xuaW1wb3J0IHR5cGUgeyBDb25jZXB0Q2FyZCwgVGVsZW1ldHJ5RmxhZ3MgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVaUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzZXRCb2FyZDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xuICBvbkNvbmNlcHREaXNtaXNzOiAoKSA9PiB2b2lkO1xuICBvbkNhdGNoT3ZlcmZsb3c6ICgpID0+IHZvaWQ7XG4gIG9uU3VibWl0VGVsZW1ldHJ5OiAoKSA9PiB2b2lkO1xuICBvblJlcGxheUFsbDogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFVpQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBVaUNhbGxiYWNrcztcbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjb25jZXB0T3BlbiA9IGZhbHNlO1xuXG4gIC8vIENhY2hlZCBET00gcmVmc1xuICBwcml2YXRlIHVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdGl0bGVTYXZlTm90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zYXZlLW5vdGUnKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRTdGFnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RhZ2UnKSE7XG4gIHByaXZhdGUgaHVkU3RhZ2VOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFnZS1uYW1lJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSB0aW1lclBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZXItcGlsbCcpITtcbiAgcHJpdmF0ZSBodWRUaW1lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZXInKSE7XG5cbiAgcHJpdmF0ZSBidG5HbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0ZWxlbWV0cnlPcmJpdFBjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWxlbWV0cnktb3JiaXQtcGN0JykhO1xuICBwcml2YXRlIHJvY2tldEFsdEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncm9ja2V0LWFsdC1maWxsJykhO1xuICBwcml2YXRlIHJvY2tldFN0YWdlVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvY2tldC1zdGFnZS10YWcnKSE7XG4gIHByaXZhdGUgcm9ja2V0SW1nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvY2tldC1zcHJpdGUtaW1nJykgYXMgSFRNTEltYWdlRWxlbWVudDtcblxuICBwcml2YXRlIHRlbEdvYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGVsLWdvYWwnKSE7XG4gIHByaXZhdGUgdGVsQSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWwtYScpITtcbiAgcHJpdmF0ZSB0ZWxCID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RlbC1iJykhO1xuICBwcml2YXRlIHRlbE91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZWwtb3V0JykhO1xuXG4gIHByaXZhdGUgZmxhZ1ogPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmxhZy16JykhO1xuICBwcml2YXRlIGZsYWdOID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZsYWctbicpITtcbiAgcHJpdmF0ZSBmbGFnQyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmbGFnLWMnKSE7XG4gIHByaXZhdGUgZmxhZ1YgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmxhZy12JykhO1xuXG4gIHByaXZhdGUgdG9vbHRpcFN0ZXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbHRpcC1zdGVwJykhO1xuICBwcml2YXRlIHRvb2x0aXBUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2x0aXAtdGV4dCcpITtcbiAgcHJpdmF0ZSBidG5DYXRjaE92ZiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2F0Y2gtb3ZmJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3VibWl0Q2FsYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3VibWl0LWNhbGMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGNvbmNlcHRNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LW1vZGFsJykhO1xuICBwcml2YXRlIGNvbmNlcHRFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtZXllYnJvdycpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10aXRsZScpITtcbiAgcHJpdmF0ZSBjb25jZXB0Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJvZHknKSE7XG4gIHByaXZhdGUgY29uY2VwdEJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LWJveCcpITtcbiAgcHJpdmF0ZSBidG5Db25jZXB0T2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtb2snKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGdsb3NzYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2xvc3NhcnktbW9kYWwnKSE7XG4gIHByaXZhdGUgZ2xvc3NhcnlMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dsb3NzYXJ5LWxpc3QnKSE7XG4gIHByaXZhdGUgYnRuR2xvc3NhcnlDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnktY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHZpY3RvcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LW1vZGFsJykhO1xuICBwcml2YXRlIHZpY3RvcnlFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3RvcnktZXllYnJvdycpITtcbiAgcHJpdmF0ZSB2aWN0b3J5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS10aXRsZScpITtcbiAgcHJpdmF0ZSB2aWN0b3J5Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LWJvZHknKSE7XG4gIHByaXZhdGUgdmljdG9yeVN0YXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3Rvcnktc3RhdHMnKSE7XG4gIHByaXZhdGUgYnRuVmljdG9yeU5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXZpY3RvcnktbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtYmFubmVyJykhO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogVWlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLnBvcHVsYXRlR2xvc3NhcnkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcG9wdWxhdGVHbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdsb3NzYXJ5TGlzdC5pbm5lckhUTUwgPSBHTE9TU0FSWV9URVJNUy5tYXAoXG4gICAgICAoaXRlbSkgPT4gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktaXRlbVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS10ZXJtXCI+JHtpdGVtLnRlcm19PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWRlZlwiPiR7aXRlbS5kZWZpbml0aW9ufTwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICApLmpvaW4oJycpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXNldEJvYXJkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HbG9zc2FyeS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnlDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuZ2xvc3NhcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29uY2VwdE9rLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlQ29uY2VwdCgpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Db25jZXB0RGlzbWlzcygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DYXRjaE92Zi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ2F0Y2hPdmVyZmxvdygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdWJtaXRDYWxjLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdWJtaXRUZWxlbWV0cnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuVmljdG9yeU5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnZpY3RvcnlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVwbGF5QWxsKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldikgPT4ge1xuICAgICAgaWYgKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJykge1xuICAgICAgICBpZiAoIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnQoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmNvbmNlcHRPcGVuKSB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmhpZGVDb25jZXB0KCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Db25jZXB0RGlzbWlzcygpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5nbG9zc2FyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgc2V0U2F2ZU5vdGUoaGlnaGVzdFN0YWdlOiBudW1iZXIsIGhpZ2hTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGhpZ2hlc3RTdGFnZSA+IDEgfHwgaGlnaFNjb3JlID4gMCkge1xuICAgICAgdGhpcy50aXRsZVNhdmVOb3RlLnRleHRDb250ZW50ID0gYEJFU1QgUkVDT1JEOiBTVEFHRSAke2hpZ2hlc3RTdGFnZX0vNiBcdTIwMjIgSElHSCBTQ09SRSAke2hpZ2hTY29yZX1gO1xuICAgICAgdGhpcy50aXRsZVNhdmVOb3RlLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgIH1cbiAgfVxuXG4gIHNldE11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTRlggT24nO1xuICB9XG5cbiAgaGlkZVRpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0NvbmNlcHQoY2FyZDogQ29uY2VwdENhcmQpOiB2b2lkIHtcbiAgICB0aGlzLmNvbmNlcHRPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLmNvbmNlcHRFeWVicm93LnRleHRDb250ZW50ID0gY2FyZC5leWVicm93O1xuICAgIHRoaXMuY29uY2VwdFRpdGxlLnRleHRDb250ZW50ID0gY2FyZC50aXRsZTtcbiAgICB0aGlzLmNvbmNlcHRCb2R5LnRleHRDb250ZW50ID0gY2FyZC5ib2R5O1xuICAgIHRoaXMuY29uY2VwdEJveC5pbm5lckhUTUwgPSBjYXJkLmV4YW1wbGVIdG1sO1xuICAgIHRoaXMuYnRuQ29uY2VwdE9rLnRleHRDb250ZW50ID0gY2FyZC5jdGFMYWJlbCA/PyAnR09UIElUIFx1MjAxNCBXSVJFIElUIFVQJztcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGhpZGVDb25jZXB0KCk6IHZvaWQge1xuICAgIHRoaXMuY29uY2VwdE9wZW4gPSBmYWxzZTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIGlzTW9kYWxCbG9ja2luZygpOiBib29sZWFuIHtcbiAgICByZXR1cm4gKFxuICAgICAgIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgIHRoaXMuY29uY2VwdE9wZW4gfHxcbiAgICAgICF0aGlzLmdsb3NzYXJ5TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSB8fFxuICAgICAgIXRoaXMudmljdG9yeU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJylcbiAgICApO1xuICB9XG5cbiAgdXBkYXRlVG9wSHVkKHN0YWdlOiBudW1iZXIsIHRvdGFsU3RhZ2VzOiBudW1iZXIsIHN0YWdlTmFtZTogc3RyaW5nLCBzY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5odWRTdGFnZS50ZXh0Q29udGVudCA9IGAke3N0YWdlfS8ke3RvdGFsU3RhZ2VzfWA7XG4gICAgdGhpcy5odWRTdGFnZU5hbWUudGV4dENvbnRlbnQgPSBzdGFnZU5hbWU7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzY29yZSk7XG4gIH1cblxuICB1cGRhdGVUaW1lcihzZWNvbmRzTGVmdDogbnVtYmVyLCB2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50aW1lclBpbGwuc3R5bGUuZGlzcGxheSA9IHZpc2libGUgPyAnZmxleCcgOiAnbm9uZSc7XG4gICAgaWYgKCF2aXNpYmxlKSByZXR1cm47XG4gICAgY29uc3QgcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzZWNvbmRzTGVmdCkpO1xuICAgIHRoaXMuaHVkVGltZXIudGV4dENvbnRlbnQgPSBgJHtzfXNgO1xuICAgIHRoaXMuaHVkVGltZXIuY2xhc3NOYW1lID0gJ2h1ZC12YWwgJyArIChzIDw9IDE1ID8gJ2RhbmdlcicgOiBzIDw9IDM1ID8gJ2FtYmVyJyA6ICdlbWVyYWxkJyk7XG4gIH1cblxuICB1cGRhdGVUZWxlbWV0cnkob3B0czoge1xuICAgIG9yYml0UGVyY2VudDogbnVtYmVyO1xuICAgIHJvY2tldFN0YWdlTGFiZWw6IHN0cmluZztcbiAgICBnb2FsVGV4dDogc3RyaW5nO1xuICAgIGFUZXh0OiBzdHJpbmc7XG4gICAgYlRleHQ6IHN0cmluZztcbiAgICBvdXRUZXh0OiBzdHJpbmc7XG4gICAgZmxhZ3M6IFRlbGVtZXRyeUZsYWdzO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy50ZWxlbWV0cnlPcmJpdFBjdC50ZXh0Q29udGVudCA9IGAke29wdHMub3JiaXRQZXJjZW50fSVgO1xuICAgIHRoaXMucm9ja2V0QWx0RmlsbC5zdHlsZS5oZWlnaHQgPSBgJHtNYXRoLm1heCg4LCBNYXRoLm1pbigxMDAsIG9wdHMub3JiaXRQZXJjZW50KSl9JWA7XG4gICAgdGhpcy5yb2NrZXRTdGFnZVRhZy50ZXh0Q29udGVudCA9IG9wdHMucm9ja2V0U3RhZ2VMYWJlbDtcblxuICAgIC8vIE1vdmUgcm9ja2V0IHZlcnRpY2FsbHkgYWxvbmcgdGhlIHRyYWNrXG4gICAgY29uc3QgbGlmdFB4ID0gTWF0aC5yb3VuZCgob3B0cy5vcmJpdFBlcmNlbnQgLyAxMDApICogNDIpO1xuICAgIHRoaXMucm9ja2V0SW1nLnN0eWxlLnRyYW5zZm9ybSA9IGB0cmFuc2xhdGVZKC0ke2xpZnRQeH1weClgO1xuXG4gICAgdGhpcy50ZWxHb2FsLnRleHRDb250ZW50ID0gb3B0cy5nb2FsVGV4dDtcbiAgICB0aGlzLnRlbEEudGV4dENvbnRlbnQgPSBvcHRzLmFUZXh0O1xuICAgIHRoaXMudGVsQi50ZXh0Q29udGVudCA9IG9wdHMuYlRleHQ7XG4gICAgdGhpcy50ZWxPdXQudGV4dENvbnRlbnQgPSBvcHRzLm91dFRleHQ7XG5cbiAgICB0aGlzLmZsYWdaLmNsYXNzTmFtZSA9ICdmbGFnLWxlZCcgKyAob3B0cy5mbGFncy56ZXJvID8gJyBhY3RpdmUnIDogJycpO1xuICAgIHRoaXMuZmxhZ04uY2xhc3NOYW1lID0gJ2ZsYWctbGVkJyArIChvcHRzLmZsYWdzLm5lZ2F0aXZlID8gJyBhY3RpdmUgYW1iZXInIDogJycpO1xuICAgIHRoaXMuZmxhZ0MuY2xhc3NOYW1lID0gJ2ZsYWctbGVkJyArIChvcHRzLmZsYWdzLmNhcnJ5ID8gJyBhY3RpdmUgYW1iZXInIDogJycpO1xuICAgIHRoaXMuZmxhZ1YuY2xhc3NOYW1lID0gJ2ZsYWctbGVkJyArIChvcHRzLmZsYWdzLm92ZXJmbG93ID8gJyBhY3RpdmUgd2FybicgOiAnJyk7XG4gIH1cblxuICBzZXRUb29sdGlwKGJhZGdlOiBzdHJpbmcsIHRleHQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudG9vbHRpcFN0ZXAudGV4dENvbnRlbnQgPSBiYWRnZTtcbiAgICB0aGlzLnRvb2x0aXBUZXh0LnRleHRDb250ZW50ID0gdGV4dDtcbiAgfVxuXG4gIHNldEFjdGlvbkJ1dHRvbnMoc2hvd0NhdGNoT3ZlcmZsb3c6IGJvb2xlYW4sIHNob3dTdWJtaXQ6IGJvb2xlYW4sIHN1Ym1pdExhYmVsID0gJ1RSQU5TTUlUIFRFTEVNRVRSWScpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bkNhdGNoT3ZmLnN0eWxlLmRpc3BsYXkgPSBzaG93Q2F0Y2hPdmVyZmxvdyA/ICdpbmxpbmUtZmxleCcgOiAnbm9uZSc7XG4gICAgdGhpcy5idG5TdWJtaXRDYWxjLnN0eWxlLmRpc3BsYXkgPSBzaG93U3VibWl0ID8gJ2lubGluZS1mbGV4JyA6ICdub25lJztcbiAgICB0aGlzLmJ0blN1Ym1pdENhbGMudGV4dENvbnRlbnQgPSBzdWJtaXRMYWJlbDtcbiAgfVxuXG4gIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcsIGtpbmQ6ICdlcnJvcicgfCAnc3VjY2VzcycgfCAnd2FybicgPSAnZXJyb3InLCBkdXJhdGlvbk1zID0gMjQwMCk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RCYW5uZXIudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NOYW1lID0gJ3Nob3cgJyArIChraW5kID09PSAnZXJyb3InID8gJycgOiBraW5kKTtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgfVxuICAgIHRoaXMudG9hc3RUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMudG9hc3RCYW5uZXIuY2xhc3NOYW1lID0gJyc7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBudWxsO1xuICAgIH0sIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgc2hvd1ZpY3Rvcnkoc2NvcmU6IG51bWJlciwgaGlnaFNjb3JlOiBudW1iZXIsIGNvbXBsZXRlZEFsbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMudmljdG9yeUV5ZWJyb3cudGV4dENvbnRlbnQgPSBjb21wbGV0ZWRBbGwgPyAnQUxMIDYgQUxVIFNUQUdFUyBDT01QTEVURScgOiAnVEVMRU1FVFJZIFRJTUVPVVQnO1xuICAgIHRoaXMudmljdG9yeVRpdGxlLnRleHRDb250ZW50ID0gY29tcGxldGVkQWxsID8gJ09SQklUQUwgSU5TRVJUSU9OIEFDSElFVkVEIScgOiAnTEFVTkNIIEFCT1JURUQgXHUyMDE0IFJFVFJZJztcbiAgICB0aGlzLnZpY3RvcnlCb2R5LnRleHRDb250ZW50ID0gY29tcGxldGVkQWxsXG4gICAgICA/ICdPdXRzdGFuZGluZyBlbmdpbmVlcmluZyEgWW91IGJ1aWx0IGEgSGFsZi1BZGRlciwgRnVsbC1BZGRlciwgYW5kIDgtQml0IFJpcHBsZS1DYXJyeSBBTFUgZnJvbSByYXcgbG9naWMgZ2F0ZXMsIG1hc3RlcmVkIFR3b1xcJ3MtQ29tcGxlbWVudCBmbGFncywgcmVyb3V0ZWQgYmFja3VwIHBvd2VyLCBhbmQgY2F1Z2h0IDgtYml0IG92ZXJmbG93IGJ1Z3MgaW4gZmxpZ2h0LidcbiAgICAgIDogJ1RoZSByb2NrZXQgdGVsZW1ldHJ5IGNvdW50ZG93biBleHBpcmVkIGJlZm9yZSB0aGUgQUxVIGNhbGN1bGF0aW9uIHN0YWJpbGl6ZWQuIFlvdXIgaGFyZHdhcmUgaXMgaW50YWN0IFx1MjAxNCByZXNldCBhbmQgbGF1bmNoIGFnYWluISc7XG4gICAgdGhpcy52aWN0b3J5U3RhdHMuaW5uZXJIVE1MID1cbiAgICAgIGA8c3Ryb25nPk1JU1NJT04gU0NPUkU6PC9zdHJvbmc+ICR7c2NvcmV9PGJyLz5gICtcbiAgICAgIGA8c3Ryb25nPkJFU1QgSElHSCBTQ09SRTo8L3N0cm9uZz4gJHtNYXRoLm1heChzY29yZSwgaGlnaFNjb3JlKX08YnIvPmAgK1xuICAgICAgYDxzdHJvbmc+QUxVIFNUQVRVUzo8L3N0cm9uZz4gJHtjb21wbGV0ZWRBbGwgPyAnOC1CSVQgT1JCSVRBTCBHUkFERScgOiAnU1RBTkRCWSBGT1IgUkVUUlknfWA7XG4gICAgdGhpcy5idG5WaWN0b3J5TmV4dC50ZXh0Q29udGVudCA9IGNvbXBsZXRlZEFsbCA/ICdGT1JHRSBBR0FJTicgOiAnUkVUUlkgTUlTU0lPTic7XG4gICAgdGhpcy52aWN0b3J5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFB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
