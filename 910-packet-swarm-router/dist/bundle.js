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

  // ../tmp/pf-build-phaser-shim-8j4gkZ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-8j4gkZ/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/MeshScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/levels.ts
  var CONCEPT_CARDS = {
    welcome: {
      id: "welcome",
      tag: "STEP 1 OF 3 \u2022 PACKET SLICING",
      title: "How the Internet Sends a Photo",
      body: "Instead of sending a whole photo in one giant piece, your computer slices it into small numbered IP packets (#1, #2, #3...). Each packet travels across global routers and gets stitched back together at the destination!",
      takeaway: "Plain-English Tip: Think of packets like numbered postcards from one big puzzle. Even if they take different roads or arrive out of order, the receiver puts them back in order!",
      nextLabel: "NEXT: DNS LOOKUP"
    },
    dns: {
      id: "dns",
      tag: "STEP 2 OF 3 \u2022 DOMAIN NAME SYSTEM",
      title: "DNS: The Internet\u2019s Phonebook",
      body: "Humans remember names like ocean-cam.org, but internet routers only read numeric IP addresses like 198.51.100.42. Before sending packets, your device asks a DNS server to translate the name into an IP address.",
      takeaway: "Real-World Link: Every time you open a website, DNS looks up its IP address in milliseconds so your packets know where to go.",
      nextLabel: "NEXT: STEER & SEND"
    },
    routing: {
      id: "routing",
      tag: "STEP 3 OF 3 \u2022 MESH ROUTING",
      title: "Steer Packets Across Routers",
      body: "Tap or click any glowing fiber-optic cable (or router) to switch your preferred route. Packets hop router-to-router and automatically shift to backup paths if a cable gets crowded or breaks!",
      takeaway: "Your Goal: Resolve the DNS name, keep links green/cyan, and watch every photo tile light up as TCP acknowledgments (ACKs) return!",
      nextLabel: "START MISSION 1"
    },
    cable_cut: {
      id: "cable_cut",
      tag: "NETWORK ALERT \u2022 BGP REROUTING",
      title: "Undersea Cable Cut!",
      body: "A ship anchor just severed a major undersea fiber-optic cable! Real internet routers use BGP (Border Gateway Protocol) to announce outages and automatically steer traffic around broken links.",
      takeaway: "What To Do: Tap alternate healthy cables (like Reykjavik or Madrid) to brighten a clean detour path. Dropped packets will retry after a brief TCP timeout!",
      nextLabel: "REROUTE TRAFFIC"
    },
    tcp_window: {
      id: "tcp_window",
      tag: "CONGESTION CONTROL \u2022 TCP WINDOW",
      title: "Prevent Congestion Collapse",
      body: "The TCP Window sets how many packets can fly through the internet at once. Sending too many packets into a narrow cable causes traffic jams (red links) and dropped packets!",
      takeaway: "Pro Strategy: Lower the TCP Window (2\u20134) when links turn amber/red, or activate multiple parallel routes to spread the swarm safely.",
      nextLabel: "BEGIN RELAY"
    }
  };
  var LEVELS = [
    {
      id: 1,
      code: "MISSION 01",
      title: "Coral Reef Live Feed",
      shortName: "1. Reef Feed",
      domain: "ocean-cam.org",
      ip: "198.51.100.42",
      dnsHint: "Clue: Look for the .org Marine Observatory record matching ocean-cam.org.",
      dnsOptions: [
        { ip: "198.51.100.42", domain: "ocean-cam.org", org: "Pacific Marine Reef Cam (.org)", isCorrect: true },
        { ip: "198.51.100.19", domain: "ocean-maps.net", org: "Nautical Chart Network (.net)", isCorrect: false },
        { ip: "203.0.113.77", domain: "coral-shop.com", org: "Souvenir Storefront (.com)", isCorrect: false },
        { ip: "192.0.2.64", domain: "weather-buoy.gov", org: "Coast Weather Sensor (.gov)", isCorrect: false }
      ],
      photoKey: "photo_reef",
      photoPath: "assets/photos/coral_reef.png",
      photoTitle: "Coral Reef Cam (6 Packets)",
      gridCols: 3,
      gridRows: 2,
      packetCount: 6,
      defaultTcpWindow: 3,
      backgroundTrafficRate: 0.15,
      nodes: [
        { id: "sf", label: "San Francisco", role: "source", nx: 0.12, ny: 0.44 },
        { id: "chi", label: "Chicago", role: "router", nx: 0.3, ny: 0.32 },
        { id: "mia", label: "Miami", role: "router", nx: 0.33, ny: 0.6 },
        { id: "rek", label: "Reykjavik", role: "router", nx: 0.56, ny: 0.24 },
        { id: "lon", label: "London", role: "router", nx: 0.64, ny: 0.48 },
        { id: "lis", label: "Lisbon Lab", role: "dest", nx: 0.85, ny: 0.5 }
      ],
      links: [
        { id: "sf-chi", from: "sf", to: "chi", capacity: 4, latency: 1, defaultPreferred: true },
        { id: "sf-mia", from: "sf", to: "mia", capacity: 4, latency: 1.15 },
        { id: "chi-rek", from: "chi", to: "rek", capacity: 4, latency: 1.15, defaultPreferred: true, isUndersea: true },
        { id: "chi-lon", from: "chi", to: "lon", capacity: 4, latency: 1.1, isUndersea: true },
        { id: "mia-lon", from: "mia", to: "lon", capacity: 4, latency: 1.2, isUndersea: true },
        { id: "rek-lis", from: "rek", to: "lis", capacity: 4, latency: 1.15, defaultPreferred: true },
        { id: "lon-lis", from: "lon", to: "lis", capacity: 5, latency: 0.9 }
      ],
      cableCuts: [],
      winTakeaway: "Mission 1 Complete! You resolved a domain with DNS, sent 6 numbered IP packets across global routers, and reassembled the reef photo with TCP ACKs."
    },
    {
      id: 2,
      code: "MISSION 02",
      title: "Aurora Observatory Uplink",
      shortName: "2. Cable Cut",
      domain: "sky-watch.edu",
      ip: "203.0.113.88",
      dnsHint: "Clue: University observatories use the .edu top-level domain.",
      dnsOptions: [
        { ip: "203.0.113.14", domain: "sky-news.com", org: "Daily Broadcast News (.com)", isCorrect: false },
        { ip: "203.0.113.88", domain: "sky-watch.edu", org: "Alpine Astronomy Institute (.edu)", isCorrect: true },
        { ip: "198.51.100.91", domain: "aurora-art.org", org: "Northern Lights Gallery (.org)", isCorrect: false },
        { ip: "192.0.2.12", domain: "star-link.net", org: "Regional ISP Backbone (.net)", isCorrect: false }
      ],
      photoKey: "photo_observatory",
      photoPath: "assets/photos/alpine_observatory.png",
      photoTitle: "Aurora Dome (9 Packets)",
      gridCols: 3,
      gridRows: 3,
      packetCount: 9,
      defaultTcpWindow: 3,
      backgroundTrafficRate: 0.35,
      nodes: [
        { id: "den", label: "Denver", role: "source", nx: 0.1, ny: 0.46 },
        { id: "tor", label: "Toronto", role: "router", nx: 0.27, ny: 0.28 },
        { id: "nyc", label: "New York", role: "router", nx: 0.29, ny: 0.56 },
        { id: "rek", label: "Reykjavik", role: "router", nx: 0.52, ny: 0.2 },
        { id: "lon", label: "London", role: "router", nx: 0.57, ny: 0.48 },
        { id: "mad", label: "Madrid", role: "router", nx: 0.54, ny: 0.72 },
        { id: "cai", label: "Cairo", role: "router", nx: 0.74, ny: 0.72 },
        { id: "zur", label: "Zurich Dome", role: "dest", nx: 0.87, ny: 0.42 }
      ],
      links: [
        { id: "den-tor", from: "den", to: "tor", capacity: 4, latency: 1 },
        { id: "den-nyc", from: "den", to: "nyc", capacity: 4, latency: 0.95, defaultPreferred: true },
        { id: "tor-rek", from: "tor", to: "rek", capacity: 4, latency: 1.1, isUndersea: true },
        { id: "nyc-lon", from: "nyc", to: "lon", capacity: 4, latency: 1, defaultPreferred: true, isUndersea: true },
        { id: "nyc-mad", from: "nyc", to: "mad", capacity: 4, latency: 1.15, isUndersea: true },
        { id: "rek-zur", from: "rek", to: "zur", capacity: 4, latency: 1.15 },
        { id: "lon-zur", from: "lon", to: "zur", capacity: 4, latency: 0.9, defaultPreferred: true },
        { id: "mad-zur", from: "mad", to: "zur", capacity: 3, latency: 1 },
        { id: "mad-cai", from: "mad", to: "cai", capacity: 4, latency: 0.9 },
        { id: "cai-zur", from: "cai", to: "zur", capacity: 4, latency: 1.05 }
      ],
      cableCuts: [
        {
          linkId: "nyc-lon",
          triggerAfterSec: 2.8,
          triggerAfterAcked: 1,
          headline: "UNDERSEA CABLE CUT: New York \u2194 London!",
          description: "BGP detour needed! Activate Reykjavik or Madrid hops to route around the cut."
        }
      ],
      winTakeaway: "BGP Resilience Mastered! When the main Atlantic cable snapped, you rerouted packets through healthy mesh hops and TCP retransmitted any lost pieces."
    },
    {
      id: 3,
      code: "MISSION 03",
      title: "Mars Rover Deep-Space Relay",
      shortName: "3. Congestion",
      domain: "rover-feed.gov",
      ip: "192.0.2.150",
      dnsHint: "Clue: Space agency ground stations use the .gov top-level domain.",
      dnsOptions: [
        { ip: "198.51.100.15", domain: "mars-game.com", org: "Arcade Space Sim (.com)", isCorrect: false },
        { ip: "203.0.113.50", domain: "rover-club.edu", org: "Robotics Club Portal (.edu)", isCorrect: false },
        { ip: "192.0.2.150", domain: "rover-feed.gov", org: "Deep Space Antenna Network (.gov)", isCorrect: true },
        { ip: "192.0.2.99", domain: "red-planet.org", org: "Planetary Society Blog (.org)", isCorrect: false }
      ],
      photoKey: "photo_mars",
      photoPath: "assets/photos/mars_rover.png",
      photoTitle: "Mars Rover Photo (9 Packets)",
      gridCols: 3,
      gridRows: 3,
      packetCount: 9,
      defaultTcpWindow: 6,
      // Intentionally high so player sees congestion and tunes it down!
      backgroundTrafficRate: 0.85,
      nodes: [
        { id: "can", label: "Canberra Dish", role: "source", nx: 0.1, ny: 0.64 },
        { id: "sin", label: "Singapore", role: "router", nx: 0.25, ny: 0.44 },
        { id: "tok", label: "Tokyo", role: "router", nx: 0.3, ny: 0.24 },
        { id: "hon", label: "Honolulu", role: "router", nx: 0.54, ny: 0.3 },
        { id: "mum", label: "Mumbai", role: "router", nx: 0.44, ny: 0.62 },
        { id: "fra", label: "Frankfurt", role: "router", nx: 0.63, ny: 0.52 },
        { id: "sao", label: "Sao Paulo", role: "router", nx: 0.68, ny: 0.74 },
        { id: "nyc", label: "New York", role: "router", nx: 0.76, ny: 0.32 },
        { id: "hou", label: "Houston NASA", role: "dest", nx: 0.89, ny: 0.52 }
      ],
      links: [
        { id: "can-tok", from: "can", to: "tok", capacity: 3, latency: 1.05, defaultPreferred: true, isUndersea: true },
        { id: "can-sin", from: "can", to: "sin", capacity: 3, latency: 0.95 },
        { id: "tok-hon", from: "tok", to: "hon", capacity: 2, latency: 1, defaultPreferred: true, isUndersea: true },
        { id: "sin-mum", from: "sin", to: "mum", capacity: 3, latency: 0.95 },
        { id: "sin-hon", from: "sin", to: "hon", capacity: 3, latency: 1.2, isUndersea: true },
        { id: "hon-nyc", from: "hon", to: "nyc", capacity: 2, latency: 1.05, defaultPreferred: true },
        { id: "hon-hou", from: "hon", to: "hou", capacity: 3, latency: 1.15 },
        { id: "mum-fra", from: "mum", to: "fra", capacity: 3, latency: 1 },
        { id: "mum-sao", from: "mum", to: "sao", capacity: 3, latency: 1.2, isUndersea: true },
        { id: "fra-nyc", from: "fra", to: "nyc", capacity: 3, latency: 0.95, isUndersea: true },
        { id: "fra-hou", from: "fra", to: "hou", capacity: 3, latency: 1.15, isUndersea: true },
        { id: "sao-hou", from: "sao", to: "hou", capacity: 4, latency: 1.05 },
        { id: "nyc-hou", from: "nyc", to: "hou", capacity: 4, latency: 0.85, defaultPreferred: true }
      ],
      cableCuts: [
        {
          linkId: "tok-hon",
          triggerAfterSec: 3.4,
          triggerAfterAcked: 2,
          headline: "PACIFIC CABLE CUT: Tokyo \u2194 Honolulu!",
          description: "Shift traffic through Singapore \u2192 Mumbai \u2192 Frankfurt/Sao Paulo and tune TCP Window!"
        }
      ],
      introConcept: "tcp_window",
      winTakeaway: "Congestion Collapse Defeated! By balancing your TCP Window size and spreading packets across healthy global routers, the Mars Rover photo arrived intact."
    }
  ];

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
  var GameAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "packet_swarm_muted",
        defaultSfxMinGapMs: 55
      });
    }
    unlockAndStart() {
      this.manager.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load({
          bgm: "assets/audio/bgm_mesh.mp3",
          hop: "assets/audio/sfx_hop.wav",
          dns_ok: "assets/audio/sfx_dns_ok.wav",
          dns_err: "assets/audio/sfx_dns_err.wav",
          cable_cut: "assets/audio/sfx_cable_cut.wav",
          drop: "assets/audio/sfx_drop.wav",
          resend: "assets/audio/sfx_resend.wav",
          ack: "assets/audio/sfx_ack.wav",
          win: "assets/audio/sfx_win.wav",
          click: "assets/audio/sfx_click.wav"
        }).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var gameAudio = new GameAudio();

  // src/MeshScene.ts
  var PACKET_COLORS = [
    2282478,
    3718648,
    3462041,
    16498468,
    10980346,
    3003583,
    16020150,
    6333946,
    16096779
  ];
  var MeshScene = class extends import_phaser.default.Scene {
    callbacks;
    bgImage;
    linkGraphics;
    packetGraphics;
    fxGraphics;
    nodeVisuals = /* @__PURE__ */ new Map();
    links = /* @__PURE__ */ new Map();
    activePackets = [];
    sparks = [];
    ripples = [];
    currentLevel = LEVELS[0];
    levelIndex = 0;
    screen = "title";
    phase = "tutorial";
    simPaused = false;
    dnsResolved = false;
    swarmRunning = false;
    tcpWindow = 3;
    tileStates = [];
    dropTimers = [];
    // per packet (0-indexed), seconds until auto-resend
    ackedCount = 0;
    droppedCount = 0;
    score = 0;
    elapsedRoutingSec = 0;
    sendCooldown = 0;
    nextPacketUid = 1;
    animTime = 0;
    triggeredCuts = /* @__PURE__ */ new Set();
    shownCableConcept = false;
    demoTimer = 0;
    playfield = { x: 40, y: 80, w: 800, h: 420 };
    handleResizeBound = () => this.layoutWorld();
    constructor() {
      super({ key: "MeshScene" });
    }
    setCallbacks(cb) {
      this.callbacks = cb;
    }
    preload() {
      this.load.image("world_map", "assets/backgrounds/world_map.png");
      this.load.image("router_node", "assets/sprites/router_node.png");
      this.load.image("source_node", "assets/sprites/source_node.png");
      this.load.image("dest_node", "assets/sprites/dest_node.png");
    }
    create() {
      this.nodeVisuals.clear();
      this.links.clear();
      this.clearPackets();
      this.sparks = [];
      this.ripples = [];
      this.simPaused = false;
      this.bgImage = this.add.image(0, 0, "world_map").setOrigin(0.5, 0.5).setDepth(0);
      this.linkGraphics = this.add.graphics().setDepth(2);
      this.fxGraphics = this.add.graphics().setDepth(5);
      this.packetGraphics = this.add.graphics().setDepth(6);
      this.buildTopology(LEVELS[0]);
      this.layoutWorld();
      this.input.on("pointerdown", (pointer) => {
        gameAudio.unlockAndStart();
        if (this.screen !== "playing" || this.simPaused) return;
        if (this.phase !== "routing") return;
        this.handleWorldTap(pointer.x, pointer.y);
      });
      this.scale.on("resize", this.handleResizeBound);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResizeBound);
      });
    }
    loadMission(levelIdx, startPhase) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
      this.currentLevel = LEVELS[this.levelIndex];
      this.screen = "playing";
      this.phase = startPhase;
      this.simPaused = false;
      this.dnsResolved = false;
      this.swarmRunning = false;
      this.tcpWindow = this.currentLevel.defaultTcpWindow;
      this.ackedCount = 0;
      this.droppedCount = 0;
      this.score = 0;
      this.elapsedRoutingSec = 0;
      this.sendCooldown = 0;
      this.triggeredCuts.clear();
      this.tileStates = Array.from({ length: this.currentLevel.packetCount }, () => "queued");
      this.dropTimers = Array.from({ length: this.currentLevel.packetCount }, () => 0);
      this.clearPackets();
      this.buildTopology(this.currentLevel);
      this.layoutWorld();
      this.emitState();
    }
    showTitleDemo() {
      this.screen = "title";
      this.phase = "tutorial";
      this.simPaused = false;
      this.swarmRunning = false;
      this.clearPackets();
      this.buildTopology(LEVELS[0]);
      this.layoutWorld();
      this.emitState();
    }
    setPhase(phase) {
      this.phase = phase;
      this.emitState();
    }
    setPaused(paused) {
      this.simPaused = paused;
    }
    markDnsResolved() {
      this.dnsResolved = true;
      this.phase = "routing";
      this.swarmRunning = true;
      this.score += 150;
      this.sendCooldown = 0.15;
      this.emitState();
    }
    setTcpWindow(size) {
      this.tcpWindow = Math.max(1, Math.min(8, Math.round(size)));
      this.emitState();
    }
    manualResendDropped() {
      let count = 0;
      for (let i = 0; i < this.tileStates.length; i++) {
        if (this.tileStates[i] === "dropped") {
          this.tileStates[i] = "queued";
          this.dropTimers[i] = 0;
          count++;
        }
      }
      if (count > 0) {
        this.score += count * 25;
        gameAudio.playSfx("resend");
        this.emitState();
      }
      return count;
    }
    triggerNextCableCutNow() {
      for (const cut of this.currentLevel.cableCuts) {
        if (!this.triggeredCuts.has(cut.linkId)) {
          this.executeCableCut(cut.linkId, cut.headline, cut.description);
          break;
        }
      }
    }
    getRuntimeState() {
      const srcNode = this.currentLevel.nodes.find((n) => n.role === "source");
      const srcVis = srcNode ? this.nodeVisuals.get(srcNode.id) : void 0;
      const inFlight = this.activePackets.filter((p) => !p.packet.isAck).length;
      return {
        screen: this.screen,
        phase: this.phase,
        levelIndex: this.levelIndex,
        levelId: this.currentLevel.id,
        score: this.score,
        lives: 3,
        dnsResolved: this.dnsResolved,
        tcpWindow: this.tcpWindow,
        ackedCount: this.ackedCount,
        totalPackets: this.currentLevel.packetCount,
        droppedCount: this.droppedCount,
        inFlightCount: inFlight,
        cutLinks: Array.from(this.triggeredCuts),
        player: {
          x: srcVis ? Math.round(srcVis.x) : 0,
          y: srcVis ? Math.round(srcVis.y) : 0,
          tcpWindow: this.tcpWindow
        }
      };
    }
    sim(seconds) {
      const step = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / step));
      for (let i = 0; i < steps; i++) {
        this.stepSimulation(step);
      }
      this.renderDynamicLayers();
    }
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.stepSimulation(dt);
      this.renderDynamicLayers();
    }
    buildTopology(level) {
      for (const nv of this.nodeVisuals.values()) {
        nv.sprite.destroy();
        nv.label.destroy();
        nv.labelBg.destroy();
      }
      this.nodeVisuals.clear();
      this.links.clear();
      for (const n of level.nodes) {
        const texKey = n.role === "source" ? "source_node" : n.role === "dest" ? "dest_node" : "router_node";
        const sprite = this.add.image(0, 0, texKey).setDepth(4);
        const labelBg = this.add.graphics().setDepth(7);
        const label = this.add.text(0, 0, n.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "13px",
          fontStyle: "bold",
          color: n.role === "source" ? "#fde68a" : n.role === "dest" ? "#a7f3d0" : "#e0f2fe",
          align: "center"
        }).setOrigin(0.5, 0.5).setDepth(8);
        this.nodeVisuals.set(n.id, { def: n, x: 0, y: 0, sprite, label, labelBg });
      }
      for (const l of level.links) {
        this.links.set(l.id, {
          def: l,
          preferred: Boolean(l.defaultPreferred),
          cut: false,
          load: 0,
          bgPulse: 0
        });
      }
    }
    layoutWorld() {
      const w = this.scale.width;
      const h = this.scale.height;
      if (!this.bgImage || w <= 0 || h <= 0) return;
      const texW = 2048;
      const texH = 1024;
      const scale = Math.max(w / texW, h / texH);
      this.bgImage.setPosition(w / 2, h / 2).setScale(scale).setAlpha(0.92);
      const isPortrait = h > w;
      const isShortLandscape = h < 460;
      const padTop = isShortLandscape ? 64 : isPortrait ? 188 : 98;
      const padBottom = isShortLandscape ? 104 : isPortrait ? 206 : 146;
      const padX = Math.max(36, Math.min(84, w * 0.065));
      this.playfield = {
        x: padX,
        y: padTop,
        w: Math.max(200, w - padX * 2),
        h: Math.max(150, h - padTop - padBottom)
      };
      const nodeDisplaySize = Math.max(34, Math.min(54, Math.min(this.playfield.w, this.playfield.h) * 0.13));
      for (const nv of this.nodeVisuals.values()) {
        nv.x = this.playfield.x + nv.def.nx * this.playfield.w;
        nv.y = this.playfield.y + nv.def.ny * this.playfield.h;
        const roleBoost = nv.def.role === "router" ? 1 : 1.15;
        nv.sprite.setPosition(nv.x, nv.y).setDisplaySize(nodeDisplaySize * roleBoost, nodeDisplaySize * roleBoost);
        const labelY = nv.y + nodeDisplaySize * roleBoost * 0.56 + 11;
        const fontSize = w < 640 ? "11px" : "13px";
        nv.label.setFontSize(fontSize).setPosition(nv.x, labelY);
        const bounds = nv.label.getBounds();
        nv.labelBg.clear();
        nv.labelBg.fillStyle(397348, 0.84);
        nv.labelBg.lineStyle(1, 2282478, 0.32);
        nv.labelBg.fillRoundedRect(bounds.x - 6, bounds.y - 2, bounds.width + 12, bounds.height + 4, 5);
        nv.labelBg.strokeRoundedRect(bounds.x - 6, bounds.y - 2, bounds.width + 12, bounds.height + 4, 5);
      }
      this.renderDynamicLayers();
    }
    handleWorldTap(px, py) {
      for (const nv of this.nodeVisuals.values()) {
        const dist = import_phaser.default.Math.Distance.Between(px, py, nv.x, nv.y);
        if (dist <= 32) {
          this.cycleRouterPreferredLink(nv.def.id);
          this.spawnRipple(nv.x, nv.y, 2282478, 44);
          gameAudio.playSfx("click");
          return;
        }
      }
      let bestLink = null;
      let bestDist = 28;
      for (const link of this.links.values()) {
        if (link.cut) continue;
        const a = this.nodeVisuals.get(link.def.from);
        const b = this.nodeVisuals.get(link.def.to);
        if (!a || !b) continue;
        const d = this.pointToSegmentDistance(px, py, a.x, a.y, b.x, b.y);
        if (d < bestDist) {
          bestDist = d;
          bestLink = link;
        }
      }
      if (bestLink) {
        bestLink.preferred = !bestLink.preferred;
        const a = this.nodeVisuals.get(bestLink.def.from);
        const b = this.nodeVisuals.get(bestLink.def.to);
        this.spawnRipple((a.x + b.x) / 2, (a.y + b.y) / 2, bestLink.preferred ? 2282478 : 6583435, 36);
        gameAudio.playSfx("click");
        this.emitState();
      }
    }
    cycleRouterPreferredLink(nodeId) {
      const outgoing = Array.from(this.links.values()).filter(
        (l) => !l.cut && (l.def.from === nodeId || l.def.to === nodeId)
      );
      if (outgoing.length === 0) return;
      const prefIdx = outgoing.findIndex((l) => l.preferred);
      if (prefIdx === -1) {
        outgoing[0].preferred = true;
      } else {
        outgoing[prefIdx].preferred = false;
        outgoing[(prefIdx + 1) % outgoing.length].preferred = true;
      }
      this.emitState();
    }
    stepSimulation(dt) {
      this.animTime += dt;
      this.updateEffects(dt);
      if (this.screen === "title") {
        this.demoTimer -= dt;
        if (this.demoTimer <= 0 && this.activePackets.length < 5) {
          this.demoTimer = 0.9;
          this.spawnDemoPacket();
        }
        this.stepPackets(dt, true);
        return;
      }
      if (this.simPaused || this.phase !== "routing" || !this.swarmRunning) {
        return;
      }
      this.elapsedRoutingSec += dt;
      for (const cut of this.currentLevel.cableCuts) {
        if (!this.triggeredCuts.has(cut.linkId) && (this.elapsedRoutingSec >= cut.triggerAfterSec || this.ackedCount >= cut.triggerAfterAcked)) {
          this.executeCableCut(cut.linkId, cut.headline, cut.description);
          return;
        }
      }
      const bgRate = this.currentLevel.backgroundTrafficRate;
      let idx = 0;
      for (const link of this.links.values()) {
        if (link.cut) {
          link.bgPulse = 0;
        } else {
          const wave = 0.5 + 0.5 * Math.sin(this.animTime * 1.1 + idx * 1.7);
          link.bgPulse = bgRate * (link.def.capacity <= 2 ? 1.15 : 0.65) * wave;
        }
        idx++;
      }
      let stateChanged = false;
      for (let i = 0; i < this.tileStates.length; i++) {
        if (this.tileStates[i] === "dropped") {
          this.dropTimers[i] -= dt;
          if (this.dropTimers[i] <= 0) {
            this.tileStates[i] = "queued";
            this.dropTimers[i] = 0;
            gameAudio.playSfx("resend", { volume: 0.45 });
            stateChanged = true;
          }
        }
      }
      this.sendCooldown -= dt;
      const inFlightData = this.activePackets.filter((p) => !p.packet.isAck).length;
      if (this.sendCooldown <= 0 && inFlightData < this.tcpWindow) {
        const nextQueuedIdx = this.tileStates.findIndex((s) => s === "queued");
        if (nextQueuedIdx !== -1) {
          const launched = this.launchDataPacket(nextQueuedIdx + 1);
          if (launched) {
            this.tileStates[nextQueuedIdx] = "in_flight";
            this.sendCooldown = Math.max(0.22, 0.72 - this.tcpWindow * 0.06);
            stateChanged = true;
          }
        }
      }
      const packetChanged = this.stepPackets(dt, false);
      if (stateChanged || packetChanged) {
        this.emitState();
      }
    }
    executeCableCut(linkId, headline, description) {
      this.triggeredCuts.add(linkId);
      const link = this.links.get(linkId);
      if (link) {
        link.cut = true;
        link.preferred = false;
        const a = this.nodeVisuals.get(link.def.from);
        const b = this.nodeVisuals.get(link.def.to);
        if (a && b) {
          this.spawnBurst((a.x + b.x) / 2, (a.y + b.y) / 2, 16007006, 18);
          this.spawnRipple((a.x + b.x) / 2, (a.y + b.y) / 2, 16007006, 70);
        }
      }
      for (let i = this.activePackets.length - 1; i >= 0; i--) {
        const pv = this.activePackets[i];
        if (pv.packet.linkId === linkId) {
          if (!pv.packet.isAck) {
            this.markPacketDropped(pv.packet.seqNum);
          }
          pv.badge.destroy();
          this.activePackets.splice(i, 1);
        }
      }
      gameAudio.playSfx("cable_cut");
      const showPopup = !this.shownCableConcept;
      this.shownCableConcept = true;
      this.emitState();
      this.callbacks?.onCableCut(headline, description, showPopup);
    }
    launchDataPacket(seqNum) {
      const src = this.currentLevel.nodes.find((n) => n.role === "source");
      const dst = this.currentLevel.nodes.find((n) => n.role === "dest");
      if (!src || !dst) return false;
      const chosen = this.chooseNextHop(src.id, dst.id, [src.id]);
      if (!chosen) return false;
      const color = PACKET_COLORS[(seqNum - 1) % PACKET_COLORS.length];
      const pkt = {
        id: this.nextPacketUid++,
        seqNum,
        isAck: false,
        currentNodeId: src.id,
        nextNodeId: chosen.nextNodeId,
        linkId: chosen.link.def.id,
        progress: 0,
        visited: [src.id],
        color
      };
      this.addPacketVisual(pkt);
      gameAudio.playSfx("hop", { rate: 0.95 + seqNum % 4 * 0.08 });
      return true;
    }
    launchAckPacket(seqNum) {
      const src = this.currentLevel.nodes.find((n) => n.role === "source");
      const dst = this.currentLevel.nodes.find((n) => n.role === "dest");
      if (!src || !dst) return;
      const chosen = this.chooseNextHop(dst.id, src.id, [dst.id]);
      if (!chosen) return;
      const pkt = {
        id: this.nextPacketUid++,
        seqNum,
        isAck: true,
        currentNodeId: dst.id,
        nextNodeId: chosen.nextNodeId,
        linkId: chosen.link.def.id,
        progress: 0,
        visited: [dst.id],
        color: 3462041
      };
      this.addPacketVisual(pkt);
    }
    spawnDemoPacket() {
      const src = this.currentLevel.nodes.find((n) => n.role === "source");
      const dst = this.currentLevel.nodes.find((n) => n.role === "dest");
      if (!src || !dst) return;
      const chosen = this.chooseNextHop(src.id, dst.id, [src.id]);
      if (!chosen) return;
      const seq = (this.nextPacketUid - 1) % 6 + 1;
      const pkt = {
        id: this.nextPacketUid++,
        seqNum: seq,
        isAck: false,
        currentNodeId: src.id,
        nextNodeId: chosen.nextNodeId,
        linkId: chosen.link.def.id,
        progress: 0,
        visited: [src.id],
        color: PACKET_COLORS[seq % PACKET_COLORS.length]
      };
      this.addPacketVisual(pkt);
    }
    addPacketVisual(pkt) {
      const badge = this.add.text(0, 0, pkt.isAck ? "ACK" : `#${pkt.seqNum}`, {
        fontFamily: '"Space Mono", monospace',
        fontSize: pkt.isAck ? "9px" : "11px",
        fontStyle: "bold",
        color: "#04101f",
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(9);
      this.activePackets.push({ packet: pkt, badge });
    }
    stepPackets(dt, isDemo) {
      let changed = false;
      for (const link of this.links.values()) {
        link.load = link.bgPulse;
      }
      for (const pv of this.activePackets) {
        if (!pv.packet.isAck) {
          const link = this.links.get(pv.packet.linkId);
          if (link) link.load += 1;
        }
      }
      const src = this.currentLevel.nodes.find((n) => n.role === "source");
      const dst = this.currentLevel.nodes.find((n) => n.role === "dest");
      if (!src || !dst) return false;
      for (let i = this.activePackets.length - 1; i >= 0; i--) {
        const pv = this.activePackets[i];
        const pkt = pv.packet;
        const link = this.links.get(pkt.linkId);
        if (!link || link.cut) {
          if (!isDemo && !pkt.isAck) {
            this.markPacketDropped(pkt.seqNum);
            changed = true;
          }
          pv.badge.destroy();
          this.activePackets.splice(i, 1);
          continue;
        }
        const overload = link.load - link.def.capacity;
        const speedMult = pkt.isAck ? 1.85 : overload > 0 ? Math.max(0.45, 1 - overload * 0.2) : 1;
        pkt.progress += dt / link.def.latency * speedMult;
        if (!isDemo && !pkt.isAck && overload > 0.35 && pkt.progress > 0.48 && pkt.progress < 0.62) {
          const dropChance = Math.min(0.9, overload * 0.55) * dt * 4.5;
          if (Math.random() < dropChance) {
            const pos = this.getPacketWorldPos(pkt);
            this.spawnBurst(pos.x, pos.y, 16007006, 12);
            this.markPacketDropped(pkt.seqNum);
            gameAudio.playSfx("drop");
            pv.badge.destroy();
            this.activePackets.splice(i, 1);
            changed = true;
            continue;
          }
        }
        if (pkt.progress >= 1) {
          pkt.currentNodeId = pkt.nextNodeId;
          pkt.visited.push(pkt.currentNodeId);
          const targetId = pkt.isAck ? src.id : dst.id;
          if (pkt.currentNodeId === targetId) {
            const nodeVis = this.nodeVisuals.get(targetId);
            if (nodeVis) {
              this.spawnRipple(nodeVis.x, nodeVis.y, pkt.isAck ? 3462041 : 2282478, 42);
            }
            pv.badge.destroy();
            this.activePackets.splice(i, 1);
            if (!isDemo && !pkt.isAck) {
              this.handleDataPacketArrived(pkt.seqNum);
              changed = true;
            }
          } else {
            const next = this.chooseNextHop(pkt.currentNodeId, targetId, pkt.visited);
            if (!next) {
              if (!isDemo && !pkt.isAck) {
                this.markPacketDropped(pkt.seqNum);
                changed = true;
              }
              pv.badge.destroy();
              this.activePackets.splice(i, 1);
            } else {
              pkt.nextNodeId = next.nextNodeId;
              pkt.linkId = next.link.def.id;
              pkt.progress = 0;
              if (!isDemo && !pkt.isAck) {
                gameAudio.playSfx("hop", { volume: 0.35, jitter: 0.08 });
              }
            }
          }
        }
      }
      return changed;
    }
    handleDataPacketArrived(seqNum) {
      const idx = seqNum - 1;
      if (this.tileStates[idx] === "acked") return;
      this.tileStates[idx] = "buffered";
      this.launchAckPacket(seqNum);
      let newlyAcked = 0;
      for (let i = 0; i < this.tileStates.length; i++) {
        if (this.tileStates[i] === "acked") continue;
        if (this.tileStates[i] === "buffered") {
          this.tileStates[i] = "acked";
          newlyAcked++;
        } else {
          break;
        }
      }
      if (newlyAcked > 0) {
        this.ackedCount = this.tileStates.filter((s) => s === "acked").length;
        this.score += newlyAcked * 120;
        gameAudio.playSfx("ack");
      } else {
        gameAudio.playSfx("hop", { rate: 1.3 });
      }
      if (this.ackedCount >= this.currentLevel.packetCount) {
        this.phase = "complete";
        this.swarmRunning = false;
        const bonus = Math.max(0, 300 - this.droppedCount * 40);
        this.score += bonus;
        gameAudio.playSfx("win");
        this.emitState();
        this.callbacks?.onMissionComplete(this.currentLevel, this.score, this.droppedCount);
      }
    }
    markPacketDropped(seqNum) {
      const idx = seqNum - 1;
      if (this.tileStates[idx] === "acked" || this.tileStates[idx] === "buffered") return;
      this.tileStates[idx] = "dropped";
      this.dropTimers[idx] = 1.8;
      this.droppedCount++;
    }
    /**
     * BGP dynamic hop selector:
     * Computes shortest-hop distances to targetId on healthy links, then scores outgoing links
     * favoring player-preferred links AND automatically shifting away from congested links!
     */
    chooseNextHop(fromId, targetId, visited) {
      const distMap = this.computeHopDistances(targetId);
      const candidates = [];
      for (const link of this.links.values()) {
        if (link.cut) continue;
        let nextNodeId = null;
        if (link.def.from === fromId) nextNodeId = link.def.to;
        else if (link.def.to === fromId) nextNodeId = link.def.from;
        if (!nextNodeId || visited.includes(nextNodeId)) continue;
        const distToGoal = distMap.get(nextNodeId);
        if (distToGoal === void 0) continue;
        let cost = distToGoal * 2 + link.def.latency * 0.4;
        if (link.preferred) {
          cost -= 1.85;
        }
        const util = link.load / Math.max(1, link.def.capacity);
        if (util >= 0.85) {
          cost += 2.6 * util;
        } else {
          cost += util * 0.7;
        }
        candidates.push({ link, nextNodeId, cost });
      }
      if (candidates.length === 0) return null;
      candidates.sort((a, b) => a.cost - b.cost);
      return { link: candidates[0].link, nextNodeId: candidates[0].nextNodeId };
    }
    computeHopDistances(targetId) {
      const dist = /* @__PURE__ */ new Map();
      dist.set(targetId, 0);
      const queue = [targetId];
      while (queue.length > 0) {
        const cur = queue.shift();
        const curD = dist.get(cur);
        for (const link of this.links.values()) {
          if (link.cut) continue;
          let nbr = null;
          if (link.def.from === cur) nbr = link.def.to;
          else if (link.def.to === cur) nbr = link.def.from;
          if (nbr && !dist.has(nbr)) {
            dist.set(nbr, curD + 1);
            queue.push(nbr);
          }
        }
      }
      return dist;
    }
    getPacketWorldPos(pkt) {
      const a = this.nodeVisuals.get(pkt.currentNodeId);
      const b = this.nodeVisuals.get(pkt.nextNodeId);
      if (!a || !b) return { x: 0, y: 0 };
      return {
        x: import_phaser.default.Math.Linear(a.x, b.x, pkt.progress),
        y: import_phaser.default.Math.Linear(a.y, b.y, pkt.progress)
      };
    }
    renderDynamicLayers() {
      if (!this.linkGraphics || !this.packetGraphics || !this.fxGraphics) return;
      this.linkGraphics.clear();
      this.packetGraphics.clear();
      this.fxGraphics.clear();
      for (const link of this.links.values()) {
        const a = this.nodeVisuals.get(link.def.from);
        const b = this.nodeVisuals.get(link.def.to);
        if (!a || !b) continue;
        if (link.cut) {
          this.drawDashedLine(this.linkGraphics, a.x, a.y, b.x, b.y, 16007006, 3, 10, 8);
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const pulse = 1 + 0.16 * Math.sin(this.animTime * 7);
          this.linkGraphics.fillStyle(4982041, 0.95);
          this.linkGraphics.lineStyle(2.5, 16007006, 1);
          this.linkGraphics.fillCircle(mx, my, 13 * pulse);
          this.linkGraphics.strokeCircle(mx, my, 13 * pulse);
          this.linkGraphics.lineStyle(2.5, 16770278, 1);
          this.linkGraphics.lineBetween(mx - 5, my - 5, mx + 5, my + 5);
          this.linkGraphics.lineBetween(mx + 5, my - 5, mx - 5, my + 5);
          continue;
        }
        const util = link.load / Math.max(1, link.def.capacity);
        let coreColor = link.preferred ? 2282478 : 1989760;
        let glowColor = link.preferred ? 440020 : 932444;
        let width = link.preferred ? 4.2 : 2.4;
        if (util > 1.05) {
          coreColor = 16007006;
          glowColor = 16007006;
          width = 5.2;
        } else if (util >= 0.72) {
          coreColor = 16096779;
          glowColor = 16096779;
          width = 4.4;
        }
        this.linkGraphics.lineStyle(width + 6, glowColor, link.preferred || util >= 0.72 ? 0.25 : 0.12);
        this.linkGraphics.lineBetween(a.x, a.y, b.x, b.y);
        this.linkGraphics.lineStyle(width, coreColor, link.preferred ? 0.96 : 0.65);
        this.linkGraphics.lineBetween(a.x, a.y, b.x, b.y);
        if (link.preferred) {
          const t = this.animTime * 0.55 % 1;
          const px = import_phaser.default.Math.Linear(a.x, b.x, t);
          const py = import_phaser.default.Math.Linear(a.y, b.y, t);
          this.linkGraphics.fillStyle(14742270, 0.9);
          this.linkGraphics.fillCircle(px, py, 3.5);
        }
      }
      for (const nv of this.nodeVisuals.values()) {
        if (nv.def.role !== "router") {
          const pulseR = 30 + Math.sin(this.animTime * 3.5) * 4;
          const color = nv.def.role === "source" ? 16096779 : 3462041;
          this.fxGraphics.lineStyle(2, color, 0.45);
          this.fxGraphics.strokeCircle(nv.x, nv.y, pulseR);
        }
      }
      for (const pv of this.activePackets) {
        const pos = this.getPacketWorldPos(pv.packet);
        const r = pv.packet.isAck ? 11 : 14;
        const pulse = 1 + 0.1 * Math.sin(this.animTime * 10 + pv.packet.seqNum);
        this.packetGraphics.fillStyle(pv.packet.color, 0.28);
        this.packetGraphics.fillCircle(pos.x, pos.y, (r + 6) * pulse);
        this.packetGraphics.fillStyle(pv.packet.color, 0.98);
        this.packetGraphics.lineStyle(2, 16777215, 0.9);
        this.packetGraphics.fillCircle(pos.x, pos.y, r);
        this.packetGraphics.strokeCircle(pos.x, pos.y, r);
        pv.badge.setPosition(pos.x, pos.y);
      }
      for (const rp of this.ripples) {
        const alpha = Math.max(0, rp.life / rp.maxLife);
        this.fxGraphics.lineStyle(2.5, rp.color, alpha * 0.85);
        this.fxGraphics.strokeCircle(rp.x, rp.y, rp.radius);
      }
      for (const sp of this.sparks) {
        const alpha = Math.max(0, sp.life / sp.maxLife);
        this.fxGraphics.fillStyle(sp.color, alpha);
        this.fxGraphics.fillCircle(sp.x, sp.y, sp.radius * alpha);
      }
    }
    drawDashedLine(g, x1, y1, x2, y2, color, width, dashLen, gapLen) {
      const dist = import_phaser.default.Math.Distance.Between(x1, y1, x2, y2);
      const steps = Math.max(1, Math.floor(dist / (dashLen + gapLen)));
      const dx = (x2 - x1) / dist;
      const dy = (y2 - y1) / dist;
      g.lineStyle(width, color, 0.9);
      for (let i = 0; i <= steps; i++) {
        const start = i * (dashLen + gapLen);
        const end = Math.min(dist, start + dashLen);
        if (end > start) {
          g.lineBetween(x1 + dx * start, y1 + dy * start, x1 + dx * end, y1 + dy * end);
        }
      }
    }
    spawnRipple(x, y, color, maxRadius) {
      this.ripples.push({ x, y, radius: 10, maxRadius, life: 0.45, maxLife: 0.45, color });
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + Math.random() * 0.4;
        const speed = 45 + Math.random() * 90;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          color,
          radius: 3 + Math.random() * 2.5
        });
      }
    }
    updateEffects(dt) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.life -= dt;
        rp.radius = import_phaser.default.Math.Linear(rp.maxRadius, 10, Math.max(0, rp.life / rp.maxLife));
        if (rp.life <= 0) this.ripples.splice(i, 1);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        if (sp.life <= 0) this.sparks.splice(i, 1);
      }
    }
    clearPackets() {
      for (const pv of this.activePackets) {
        pv.badge.destroy();
      }
      this.activePackets = [];
    }
    getCongestionStatus() {
      let maxUtil = 0;
      for (const link of this.links.values()) {
        if (link.cut) continue;
        maxUtil = Math.max(maxUtil, link.load / Math.max(1, link.def.capacity));
      }
      if (maxUtil > 1) return "high";
      if (maxUtil >= 0.7) return "busy";
      return "clear";
    }
    emitState() {
      this.callbacks?.onStateChange(
        this.getRuntimeState(),
        [...this.tileStates],
        this.getCongestionStatus()
      );
    }
    pointToSegmentDistance(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return import_phaser.default.Math.Distance.Between(px, py, x1, y1);
      let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      return import_phaser.default.Math.Distance.Between(px, py, x1 + t * dx, y1 + t * dy);
    }
  };

  // src/ui.ts
  var UIController = class {
    actions;
    selectedLevelIndex = 0;
    currentLevel = LEVELS[0];
    tutorialQueue = [];
    inTutorial = false;
    // DOM refs
    titleScreen = document.getElementById("title-screen");
    btnStartPlay = document.getElementById("btn-start-play");
    btnTitleMute = document.getElementById("btn-title-mute");
    levelPillsEl = document.getElementById("title-level-pills");
    uiLayer = document.getElementById("ui-layer");
    hudLevel = document.getElementById("hud-level");
    hudDns = document.getElementById("hud-dns");
    hudAcked = document.getElementById("hud-acked");
    hudScore = document.getElementById("hud-score");
    statusBanner = document.getElementById("status-banner");
    btnGlossary = document.getElementById("btn-glossary");
    btnHudMute = document.getElementById("btn-hud-mute");
    btnMenu = document.getElementById("btn-menu");
    photoGrid = document.getElementById("photo-grid");
    photoTitle = document.getElementById("photo-title");
    photoSub = document.getElementById("photo-sub");
    btnResend = document.getElementById("btn-resend");
    tcpVal = document.getElementById("tcp-window-val");
    tcpSlider = document.getElementById("tcp-window-slider");
    btnWinDec = document.getElementById("btn-win-dec");
    btnWinInc = document.getElementById("btn-win-inc");
    congestionBadge = document.getElementById("congestion-badge");
    btnLaunchSwarm = document.getElementById("btn-launch-swarm");
    dnsModal = document.getElementById("dns-modal");
    dnsTargetDomain = document.getElementById("dns-target-domain");
    dnsHintText = document.getElementById("dns-hint-text");
    dnsOptionsGrid = document.getElementById("dns-options-grid");
    dnsFeedback = document.getElementById("dns-feedback");
    conceptModal = document.getElementById("concept-modal");
    conceptTag = document.getElementById("concept-tag");
    conceptTitle = document.getElementById("concept-title");
    conceptBody = document.getElementById("concept-body");
    conceptTakeaway = document.getElementById("concept-takeaway");
    btnConceptSkip = document.getElementById("btn-concept-skip");
    btnConceptNext = document.getElementById("btn-concept-next");
    winModal = document.getElementById("win-modal");
    winTitle = document.getElementById("win-title");
    winPhotoImg = document.getElementById("win-photo-img");
    winPackets = document.getElementById("win-packets");
    winDrops = document.getElementById("win-drops");
    winScore = document.getElementById("win-score");
    winStars = document.getElementById("win-stars");
    winTakeaway = document.getElementById("win-takeaway");
    btnWinReplay = document.getElementById("btn-win-replay");
    btnWinNext = document.getElementById("btn-win-next");
    constructor(actions) {
      this.actions = actions;
      this.bindEvents();
      this.syncMuteLabels();
    }
    bindEvents() {
      this.btnStartPlay.addEventListener("click", () => {
        gameAudio.unlockAndStart();
        gameAudio.playSfx("click");
        this.actions.onStartMission(this.selectedLevelIndex);
      });
      const onToggleMute = () => {
        gameAudio.toggleMute();
        this.syncMuteLabels();
      };
      this.btnTitleMute.addEventListener("click", onToggleMute);
      this.btnHudMute.addEventListener("click", onToggleMute);
      this.btnMenu.addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.actions.onReturnToTitle();
      });
      this.btnGlossary.addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.showConcept("routing", false);
      });
      this.btnLaunchSwarm.addEventListener("click", () => {
        gameAudio.unlockAndStart();
        gameAudio.playSfx("click");
        this.actions.onOpenDns();
      });
      this.btnResend.addEventListener("click", () => {
        gameAudio.unlockAndStart();
        this.actions.onResendDropped();
      });
      this.tcpSlider.addEventListener("input", () => {
        const val = Number(this.tcpSlider.value);
        this.actions.onTcpWindowChange(val);
      });
      this.btnWinDec.addEventListener("click", () => {
        const next = Math.max(1, Number(this.tcpSlider.value) - 1);
        this.tcpSlider.value = String(next);
        gameAudio.playSfx("click");
        this.actions.onTcpWindowChange(next);
      });
      this.btnWinInc.addEventListener("click", () => {
        const next = Math.min(8, Number(this.tcpSlider.value) + 1);
        this.tcpSlider.value = String(next);
        gameAudio.playSfx("click");
        this.actions.onTcpWindowChange(next);
      });
      this.btnConceptSkip.addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.tutorialQueue = [];
        this.inTutorial = false;
        this.conceptModal.classList.add("hidden");
        this.actions.onTutorialComplete(true);
      });
      this.btnConceptNext.addEventListener("click", () => {
        gameAudio.playSfx("click");
        if (this.inTutorial && this.tutorialQueue.length > 0) {
          const nextId = this.tutorialQueue.shift();
          this.renderConceptCard(nextId, true);
        } else {
          const wasTutorial = this.inTutorial;
          this.inTutorial = false;
          this.conceptModal.classList.add("hidden");
          if (wasTutorial) {
            this.actions.onTutorialComplete(false);
          } else {
            this.actions.onConceptClosed();
          }
        }
      });
      this.btnWinReplay.addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.winModal.classList.add("hidden");
        this.actions.onStartMission(this.selectedLevelIndex);
      });
      this.btnWinNext.addEventListener("click", () => {
        gameAudio.playSfx("click");
        this.winModal.classList.add("hidden");
        const nextIdx = (this.selectedLevelIndex + 1) % LEVELS.length;
        this.selectedLevelIndex = nextIdx;
        this.actions.onStartMission(nextIdx);
      });
    }
    syncMuteLabels() {
      const muted = gameAudio.isMuted();
      this.btnTitleMute.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
      this.btnHudMute.textContent = muted ? "UNMUTE" : "MUTE";
    }
    showTitle(progress) {
      this.titleScreen.classList.remove("hidden");
      this.uiLayer.classList.add("hidden");
      this.dnsModal.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.winModal.classList.add("hidden");
      this.levelPillsEl.innerHTML = "";
      LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= progress.unlockedLevel || idx === 0;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `level-pill${idx === this.selectedLevelIndex ? " selected" : ""}${unlocked ? "" : " locked"}`;
        btn.textContent = unlocked ? lvl.shortName : `\u{1F512} ${lvl.shortName}`;
        btn.disabled = !unlocked;
        btn.addEventListener("click", () => {
          if (!unlocked) return;
          gameAudio.unlockAndStart();
          gameAudio.playSfx("click");
          this.selectedLevelIndex = idx;
          this.showTitle(progress);
        });
        this.levelPillsEl.appendChild(btn);
      });
    }
    prepareMissionUI(level) {
      this.currentLevel = level;
      this.selectedLevelIndex = LEVELS.findIndex((l) => l.id === level.id);
      this.titleScreen.classList.add("hidden");
      this.winModal.classList.add("hidden");
      this.dnsModal.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.uiLayer.classList.remove("hidden");
      this.hudLevel.textContent = `${level.id}/${LEVELS.length}`;
      this.hudDns.textContent = "UNRESOLVED";
      this.hudDns.className = "hud-val amber";
      this.photoTitle.textContent = level.photoTitle;
      this.photoSub.textContent = "Step 1: Resolve DNS to begin";
      this.btnLaunchSwarm.textContent = "RESOLVE DNS";
      this.btnLaunchSwarm.classList.remove("hidden");
      this.btnResend.classList.add("hidden");
      this.tcpSlider.value = String(level.defaultTcpWindow);
      this.tcpVal.textContent = String(level.defaultTcpWindow);
      this.photoGrid.style.gridTemplateColumns = `repeat(${level.gridCols}, 1fr)`;
      this.photoGrid.style.gridTemplateRows = `repeat(${level.gridRows}, 1fr)`;
      this.photoGrid.innerHTML = "";
      for (let i = 0; i < level.packetCount; i++) {
        const col = i % level.gridCols;
        const row = Math.floor(i / level.gridCols);
        const tile = document.createElement("div");
        tile.className = "photo-tile";
        tile.dataset.seq = String(i + 1);
        tile.textContent = `#${i + 1}`;
        const posX = level.gridCols > 1 ? col / (level.gridCols - 1) * 100 : 0;
        const posY = level.gridRows > 1 ? row / (level.gridRows - 1) * 100 : 0;
        tile.dataset.bgPos = `${posX}% ${posY}%`;
        tile.dataset.bgSize = `${level.gridCols * 100}% ${level.gridRows * 100}%`;
        this.photoGrid.appendChild(tile);
      }
      this.setBanner(`Tap RESOLVE DNS to look up ${level.domain}`, false);
    }
    setModalVisibility(modalEl, visible) {
      modalEl.classList.toggle("hidden", !visible);
      const anyModalOpen = !this.dnsModal.classList.contains("hidden") || !this.conceptModal.classList.contains("hidden") || !this.winModal.classList.contains("hidden");
      const titleOpen = !this.titleScreen.classList.contains("hidden");
      this.uiLayer.classList.toggle("hidden", anyModalOpen || titleOpen);
    }
    startOnboardingTutorial() {
      this.inTutorial = true;
      this.tutorialQueue = ["dns", "routing"];
      this.renderConceptCard("welcome", true);
    }
    showConcept(id, allowSkip) {
      this.inTutorial = false;
      this.tutorialQueue = [];
      this.renderConceptCard(id, allowSkip);
    }
    renderConceptCard(id, showSkip) {
      const card = CONCEPT_CARDS[id];
      this.conceptTag.textContent = card.tag;
      this.conceptTitle.textContent = card.title;
      this.conceptBody.textContent = card.body;
      this.conceptTakeaway.textContent = card.takeaway;
      this.btnConceptNext.textContent = card.nextLabel || "GOT IT!";
      this.btnConceptSkip.classList.toggle("hidden", !showSkip);
      this.setModalVisibility(this.conceptModal, true);
    }
    openDnsPuzzle(level) {
      this.dnsTargetDomain.textContent = level.domain;
      this.dnsHintText.textContent = level.dnsHint;
      this.dnsFeedback.textContent = "";
      this.dnsOptionsGrid.innerHTML = "";
      for (const opt of level.dnsOptions) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dns-option";
        btn.innerHTML = `<span class="dns-opt-ip">${opt.ip}</span><span class="dns-opt-record">${opt.domain} \u2014 ${opt.org}</span>`;
        btn.addEventListener("click", () => {
          gameAudio.unlockAndStart();
          if (opt.isCorrect) {
            btn.classList.add("correct");
            this.dnsFeedback.style.color = "#34d399";
            this.dnsFeedback.textContent = `DNS Resolved! ${level.domain} \u2192 ${opt.ip}. Launching packet swarm!`;
            gameAudio.playSfx("dns_ok");
            setTimeout(() => {
              this.setModalVisibility(this.dnsModal, false);
              this.actions.onDnsSolved();
            }, 420);
          } else {
            btn.classList.add("wrong");
            this.dnsFeedback.style.color = "#fda4af";
            this.dnsFeedback.textContent = `Not quite! That record belongs to ${opt.domain}. Check the domain name & clue.`;
            gameAudio.playSfx("dns_err");
          }
        });
        this.dnsOptionsGrid.appendChild(btn);
      }
      this.setModalVisibility(this.dnsModal, true);
    }
    closeAllModals() {
      this.dnsModal.classList.add("hidden");
      this.conceptModal.classList.add("hidden");
      this.winModal.classList.add("hidden");
      if (this.titleScreen.classList.contains("hidden")) {
        this.uiLayer.classList.remove("hidden");
      }
    }
    setBanner(text, isAlert) {
      this.statusBanner.textContent = text;
      this.statusBanner.classList.remove("hidden");
      this.statusBanner.classList.toggle("alert", isAlert);
    }
    updateHud(state, tiles, congestion) {
      this.hudAcked.textContent = `${state.ackedCount}/${state.totalPackets}`;
      this.hudScore.textContent = String(state.score);
      this.tcpVal.textContent = String(state.tcpWindow);
      this.tcpSlider.value = String(state.tcpWindow);
      if (state.dnsResolved) {
        this.hudDns.textContent = this.currentLevel.ip;
        this.hudDns.className = "hud-val cyan";
        this.btnLaunchSwarm.classList.add("hidden");
        this.photoSub.textContent = state.ackedCount >= state.totalPackets ? "All TCP ACKs received!" : `In Flight: ${state.inFlightCount} \u2022 Reassembling...`;
      } else {
        this.hudDns.textContent = "UNRESOLVED";
        this.hudDns.className = "hud-val amber";
        this.btnLaunchSwarm.classList.remove("hidden");
      }
      this.congestionBadge.className = `congestion-badge${congestion === "clear" ? "" : " " + congestion}`;
      this.congestionBadge.textContent = congestion === "high" ? "CONGESTED!" : congestion === "busy" ? "BUSY" : "CLEAR";
      const hasDropped = tiles.includes("dropped");
      this.btnResend.classList.toggle("hidden", !hasDropped);
      const tileEls = this.photoGrid.querySelectorAll(".photo-tile");
      tileEls.forEach((el, idx) => {
        const st = tiles[idx] || "queued";
        el.className = "photo-tile";
        if (st === "in_flight") {
          el.classList.add("in-flight");
          el.style.backgroundImage = "none";
          el.textContent = `#${idx + 1}`;
        } else if (st === "dropped") {
          el.classList.add("dropped");
          el.style.backgroundImage = "none";
          el.textContent = "!";
        } else if (st === "buffered") {
          el.classList.add("buffered");
          el.style.backgroundImage = "none";
          el.textContent = `\u2713${idx + 1}`;
        } else if (st === "acked") {
          el.classList.add("acked");
          el.style.backgroundImage = `url('${this.currentLevel.photoPath}')`;
          el.style.backgroundPosition = el.dataset.bgPos || "0% 0%";
          el.style.backgroundSize = el.dataset.bgSize || "300% 300%";
          el.textContent = "";
        } else {
          el.style.backgroundImage = "none";
          el.textContent = `#${idx + 1}`;
        }
      });
    }
    showMissionComplete(level, score, droppedCount) {
      this.winTitle.textContent = `${level.title} Complete!`;
      this.winPhotoImg.src = level.photoPath;
      this.winPackets.textContent = `${level.packetCount}/${level.packetCount}`;
      this.winDrops.textContent = String(droppedCount);
      this.winScore.textContent = String(score);
      const stars = droppedCount === 0 ? "\u2605\u2605\u2605" : droppedCount <= 2 ? "\u2605\u2605\u2606" : "\u2605\u2606\u2606";
      this.winStars.textContent = stars;
      this.winTakeaway.textContent = level.winTakeaway;
      const isLast = level.id >= LEVELS.length;
      this.btnWinNext.textContent = isLast ? "PLAY AGAIN (MISSION 1)" : `NEXT: MISSION ${level.id + 1}`;
      this.setModalVisibility(this.winModal, true);
    }
  };

  // src/storage.ts
  var SAVE_KEY = "packet_swarm_progress_v1";
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    unlockedLevel: 1,
    highScore: 0,
    bestScores: {},
    tutorialCompleted: false
  };
  async function loadProgress() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_PROGRESS);
      if (!raw || typeof raw !== "object") {
        return { ...DEFAULT_PROGRESS, bestScores: {} };
      }
      return {
        schemaVersion: 1,
        unlockedLevel: typeof raw.unlockedLevel === "number" && Number.isFinite(raw.unlockedLevel) ? Math.max(1, Math.min(3, Math.floor(raw.unlockedLevel))) : 1,
        highScore: typeof raw.highScore === "number" && Number.isFinite(raw.highScore) ? Math.max(0, Math.floor(raw.highScore)) : 0,
        bestScores: raw.bestScores && typeof raw.bestScores === "object" ? { ...raw.bestScores } : {},
        tutorialCompleted: Boolean(raw.tutorialCompleted)
      };
    } catch {
      return { ...DEFAULT_PROGRESS, bestScores: {} };
    }
  }
  async function saveProgress(progress) {
    try {
      await saveState(SAVE_KEY, progress);
    } catch {
    }
  }

  // src/main.ts
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const progress = await loadProgress();
    const meshScene = new MeshScene();
    let ui;
    const startMission = (levelIndex) => {
      const idx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
      const level = LEVELS[idx];
      const shouldShowTutorial = idx === 0 && !progress.tutorialCompleted;
      const initialPhase = shouldShowTutorial ? "tutorial" : "dns";
      meshScene.loadMission(idx, initialPhase);
      ui.prepareMissionUI(level);
      if (shouldShowTutorial) {
        meshScene.setPaused(true);
        ui.startOnboardingTutorial();
      } else if (level.introConcept) {
        meshScene.setPaused(true);
        ui.showConcept(level.introConcept, false);
      } else {
        ui.openDnsPuzzle(level);
      }
    };
    ui = new UIController({
      onStartMission: (levelIndex) => startMission(levelIndex),
      onReturnToTitle: () => {
        meshScene.showTitleDemo();
        ui.showTitle(progress);
      },
      onOpenDns: () => {
        const state = meshScene.getRuntimeState();
        if (!state.dnsResolved) {
          ui.openDnsPuzzle(LEVELS[state.levelIndex]);
        }
      },
      onDnsSolved: () => {
        meshScene.setPaused(false);
        meshScene.markDnsResolved();
        const lvl = LEVELS[meshScene.getRuntimeState().levelIndex];
        const isTouch = window.matchMedia("(pointer: coarse)").matches;
        const verb = isTouch ? "Tap" : "Click";
        ui.setBanner(
          `${verb} glowing fiber cables or routers to steer ${lvl.domain} packets!`,
          false
        );
      },
      onTcpWindowChange: (size) => {
        meshScene.setTcpWindow(size);
      },
      onResendDropped: () => {
        meshScene.manualResendDropped();
      },
      onTutorialComplete: (_skipped) => {
        progress.tutorialCompleted = true;
        void saveProgress(progress);
        meshScene.setPaused(false);
        meshScene.setPhase("dns");
        const lvl = LEVELS[meshScene.getRuntimeState().levelIndex];
        ui.openDnsPuzzle(lvl);
      },
      onConceptClosed: () => {
        meshScene.setPaused(false);
        const state = meshScene.getRuntimeState();
        if (!state.dnsResolved) {
          ui.openDnsPuzzle(LEVELS[state.levelIndex]);
        }
      }
    });
    meshScene.setCallbacks({
      onStateChange: (state, tiles, congestion) => {
        if (state.screen === "playing") {
          ui.updateHud(state, tiles, congestion);
        }
      },
      onCableCut: (headline, description, showConceptPopup) => {
        ui.setBanner(`${headline} ${description}`, true);
        if (showConceptPopup) {
          meshScene.setPaused(true);
          ui.showConcept("cable_cut", false);
        }
      },
      onMissionComplete: (level, score, droppedCount) => {
        progress.unlockedLevel = Math.max(progress.unlockedLevel, Math.min(LEVELS.length, level.id + 1));
        progress.highScore = Math.max(progress.highScore, score);
        progress.bestScores[level.id] = Math.max(progress.bestScores[level.id] || 0, score);
        void saveProgress(progress);
        ui.setBanner(`Transfer Complete! ${level.photoTitle} reassembled cleanly.`, false);
        ui.showMissionComplete(level, score, droppedCount);
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      backgroundColor: "#060e1f",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [meshScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          meshScene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          meshScene.setPaused(false);
        });
      }
      ui.showTitle(progress);
    });
    window.addEventListener("keydown", (e) => {
      const conceptModal = document.getElementById("concept-modal");
      if (conceptModal && !conceptModal.classList.contains("hidden")) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          document.getElementById("btn-concept-next")?.click();
        }
        return;
      }
      const state = meshScene.getRuntimeState();
      if (state.screen !== "playing" || state.phase !== "routing") return;
      if (e.key >= "1" && e.key <= "8") {
        meshScene.setTcpWindow(Number(e.key));
      } else if (e.key === "r" || e.key === "R") {
        meshScene.manualResendDropped();
      }
    });
    const handle = {
      get state() {
        return meshScene.getRuntimeState();
      },
      sim(seconds) {
        meshScene.sim(seconds);
      },
      pause() {
        meshScene.setPaused(true);
      },
      resume() {
        meshScene.setPaused(false);
      },
      startLevel(levelIndex) {
        progress.tutorialCompleted = true;
        startMission(levelIndex);
      },
      solveDns() {
        ui.closeAllModals();
        meshScene.setPaused(false);
        meshScene.markDnsResolved();
        const lvl = LEVELS[meshScene.getRuntimeState().levelIndex];
        ui.setBanner(`Routing ${lvl.domain} (${lvl.ip}) packets across the global mesh!`, false);
      },
      setTcpWindow(size) {
        meshScene.setTcpWindow(size);
      },
      skipTutorial() {
        progress.tutorialCompleted = true;
        ui.closeAllModals();
        meshScene.setPaused(false);
        meshScene.setPhase("dns");
        ui.openDnsPuzzle(LEVELS[meshScene.getRuntimeState().levelIndex]);
      },
      triggerCableCutNow() {
        meshScene.triggerNextCableCutNow();
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLThqNGdrWi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9NZXNoU2NlbmUudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi9zcmMvc3RvcmFnZS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBNZXNoU2NlbmUgfSBmcm9tICcuL01lc2hTY2VuZSc7XG5pbXBvcnQgeyBVSUNvbnRyb2xsZXIgfSBmcm9tICcuL3VpJztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7IGxvYWRQcm9ncmVzcywgc2F2ZVByb2dyZXNzIH0gZnJvbSAnLi9zdG9yYWdlJztcbmltcG9ydCB7IEdhbWVIYW5kbGUsIFNhdmVkUHJvZ3Jlc3MgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBGYWxsYmFjayBpZiBmb250cyBBUEkgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGNvbnN0IHByb2dyZXNzOiBTYXZlZFByb2dyZXNzID0gYXdhaXQgbG9hZFByb2dyZXNzKCk7XG4gIGNvbnN0IG1lc2hTY2VuZSA9IG5ldyBNZXNoU2NlbmUoKTtcblxuICBsZXQgdWkhOiBVSUNvbnRyb2xsZXI7XG5cbiAgY29uc3Qgc3RhcnRNaXNzaW9uID0gKGxldmVsSW5kZXg6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBsZXZlbEluZGV4KSk7XG4gICAgY29uc3QgbGV2ZWwgPSBMRVZFTFNbaWR4XTtcbiAgICBjb25zdCBzaG91bGRTaG93VHV0b3JpYWwgPSBpZHggPT09IDAgJiYgIXByb2dyZXNzLnR1dG9yaWFsQ29tcGxldGVkO1xuICAgIGNvbnN0IGluaXRpYWxQaGFzZSA9IHNob3VsZFNob3dUdXRvcmlhbCA/ICd0dXRvcmlhbCcgOiAnZG5zJztcblxuICAgIG1lc2hTY2VuZS5sb2FkTWlzc2lvbihpZHgsIGluaXRpYWxQaGFzZSk7XG4gICAgdWkucHJlcGFyZU1pc3Npb25VSShsZXZlbCk7XG5cbiAgICBpZiAoc2hvdWxkU2hvd1R1dG9yaWFsKSB7XG4gICAgICBtZXNoU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgdWkuc3RhcnRPbmJvYXJkaW5nVHV0b3JpYWwoKTtcbiAgICB9IGVsc2UgaWYgKGxldmVsLmludHJvQ29uY2VwdCkge1xuICAgICAgbWVzaFNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICAgIHVpLnNob3dDb25jZXB0KGxldmVsLmludHJvQ29uY2VwdCwgZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICB1aS5vcGVuRG5zUHV6emxlKGxldmVsKTtcbiAgICB9XG4gIH07XG5cbiAgdWkgPSBuZXcgVUlDb250cm9sbGVyKHtcbiAgICBvblN0YXJ0TWlzc2lvbjogKGxldmVsSW5kZXgpID0+IHN0YXJ0TWlzc2lvbihsZXZlbEluZGV4KSxcbiAgICBvblJldHVyblRvVGl0bGU6ICgpID0+IHtcbiAgICAgIG1lc2hTY2VuZS5zaG93VGl0bGVEZW1vKCk7XG4gICAgICB1aS5zaG93VGl0bGUocHJvZ3Jlc3MpO1xuICAgIH0sXG4gICAgb25PcGVuRG5zOiAoKSA9PiB7XG4gICAgICBjb25zdCBzdGF0ZSA9IG1lc2hTY2VuZS5nZXRSdW50aW1lU3RhdGUoKTtcbiAgICAgIGlmICghc3RhdGUuZG5zUmVzb2x2ZWQpIHtcbiAgICAgICAgdWkub3BlbkRuc1B1enpsZShMRVZFTFNbc3RhdGUubGV2ZWxJbmRleF0pO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25EbnNTb2x2ZWQ6ICgpID0+IHtcbiAgICAgIG1lc2hTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgbWVzaFNjZW5lLm1hcmtEbnNSZXNvbHZlZCgpO1xuICAgICAgY29uc3QgbHZsID0gTEVWRUxTW21lc2hTY2VuZS5nZXRSdW50aW1lU3RhdGUoKS5sZXZlbEluZGV4XTtcbiAgICAgIGNvbnN0IGlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgICAgY29uc3QgdmVyYiA9IGlzVG91Y2ggPyAnVGFwJyA6ICdDbGljayc7XG4gICAgICB1aS5zZXRCYW5uZXIoXG4gICAgICAgIGAke3ZlcmJ9IGdsb3dpbmcgZmliZXIgY2FibGVzIG9yIHJvdXRlcnMgdG8gc3RlZXIgJHtsdmwuZG9tYWlufSBwYWNrZXRzIWAsXG4gICAgICAgIGZhbHNlLFxuICAgICAgKTtcbiAgICB9LFxuICAgIG9uVGNwV2luZG93Q2hhbmdlOiAoc2l6ZSkgPT4ge1xuICAgICAgbWVzaFNjZW5lLnNldFRjcFdpbmRvdyhzaXplKTtcbiAgICB9LFxuICAgIG9uUmVzZW5kRHJvcHBlZDogKCkgPT4ge1xuICAgICAgbWVzaFNjZW5lLm1hbnVhbFJlc2VuZERyb3BwZWQoKTtcbiAgICB9LFxuICAgIG9uVHV0b3JpYWxDb21wbGV0ZTogKF9za2lwcGVkKSA9PiB7XG4gICAgICBwcm9ncmVzcy50dXRvcmlhbENvbXBsZXRlZCA9IHRydWU7XG4gICAgICB2b2lkIHNhdmVQcm9ncmVzcyhwcm9ncmVzcyk7XG4gICAgICBtZXNoU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIG1lc2hTY2VuZS5zZXRQaGFzZSgnZG5zJyk7XG4gICAgICBjb25zdCBsdmwgPSBMRVZFTFNbbWVzaFNjZW5lLmdldFJ1bnRpbWVTdGF0ZSgpLmxldmVsSW5kZXhdO1xuICAgICAgdWkub3BlbkRuc1B1enpsZShsdmwpO1xuICAgIH0sXG4gICAgb25Db25jZXB0Q2xvc2VkOiAoKSA9PiB7XG4gICAgICBtZXNoU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIGNvbnN0IHN0YXRlID0gbWVzaFNjZW5lLmdldFJ1bnRpbWVTdGF0ZSgpO1xuICAgICAgaWYgKCFzdGF0ZS5kbnNSZXNvbHZlZCkge1xuICAgICAgICB1aS5vcGVuRG5zUHV6emxlKExFVkVMU1tzdGF0ZS5sZXZlbEluZGV4XSk7XG4gICAgICB9XG4gICAgfSxcbiAgfSk7XG5cbiAgbWVzaFNjZW5lLnNldENhbGxiYWNrcyh7XG4gICAgb25TdGF0ZUNoYW5nZTogKHN0YXRlLCB0aWxlcywgY29uZ2VzdGlvbikgPT4ge1xuICAgICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHVpLnVwZGF0ZUh1ZChzdGF0ZSwgdGlsZXMsIGNvbmdlc3Rpb24pO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25DYWJsZUN1dDogKGhlYWRsaW5lLCBkZXNjcmlwdGlvbiwgc2hvd0NvbmNlcHRQb3B1cCkgPT4ge1xuICAgICAgdWkuc2V0QmFubmVyKGAke2hlYWRsaW5lfSAke2Rlc2NyaXB0aW9ufWAsIHRydWUpO1xuICAgICAgaWYgKHNob3dDb25jZXB0UG9wdXApIHtcbiAgICAgICAgbWVzaFNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICAgICAgdWkuc2hvd0NvbmNlcHQoJ2NhYmxlX2N1dCcsIGZhbHNlKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIG9uTWlzc2lvbkNvbXBsZXRlOiAobGV2ZWwsIHNjb3JlLCBkcm9wcGVkQ291bnQpID0+IHtcbiAgICAgIHByb2dyZXNzLnVubG9ja2VkTGV2ZWwgPSBNYXRoLm1heChwcm9ncmVzcy51bmxvY2tlZExldmVsLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoLCBsZXZlbC5pZCArIDEpKTtcbiAgICAgIHByb2dyZXNzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHByb2dyZXNzLmhpZ2hTY29yZSwgc2NvcmUpO1xuICAgICAgcHJvZ3Jlc3MuYmVzdFNjb3Jlc1tsZXZlbC5pZF0gPSBNYXRoLm1heChwcm9ncmVzcy5iZXN0U2NvcmVzW2xldmVsLmlkXSB8fCAwLCBzY29yZSk7XG4gICAgICB2b2lkIHNhdmVQcm9ncmVzcyhwcm9ncmVzcyk7XG4gICAgICB1aS5zZXRCYW5uZXIoYFRyYW5zZmVyIENvbXBsZXRlISAke2xldmVsLnBob3RvVGl0bGV9IHJlYXNzZW1ibGVkIGNsZWFubHkuYCwgZmFsc2UpO1xuICAgICAgdWkuc2hvd01pc3Npb25Db21wbGV0ZShsZXZlbCwgc2NvcmUsIGRyb3BwZWRDb3VudCk7XG4gICAgfSxcbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDYwZTFmJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW21lc2hTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEd1YXJkIFdlYkdMIGNvbnRleHQgbG9zcyBjbGVhbmx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBtZXNoU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIG1lc2hTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfSk7XG4gICAgfVxuICAgIHVpLnNob3dUaXRsZShwcm9ncmVzcyk7XG4gIH0pO1xuXG4gIC8vIEtleWJvYXJkIHNob3J0Y3V0cyBmb3IgZGVza3RvcCBjb252ZW5pZW5jZSAoU3BhY2UvRW50ZXIgYWR2YW5jZXMgdHV0b3JpYWwsIDEtOCBzZXRzIFRDUCB3aW5kb3csIFIgcmVzZW5kcyBkcm9wcGVkKVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgY29uc3QgY29uY2VwdE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtbW9kYWwnKTtcbiAgICBpZiAoY29uY2VwdE1vZGFsICYmICFjb25jZXB0TW9kYWwuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb25jZXB0LW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGwpPy5jbGljaygpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzdGF0ZSA9IG1lc2hTY2VuZS5nZXRSdW50aW1lU3RhdGUoKTtcbiAgICBpZiAoc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgc3RhdGUucGhhc2UgIT09ICdyb3V0aW5nJykgcmV0dXJuO1xuICAgIGlmIChlLmtleSA+PSAnMScgJiYgZS5rZXkgPD0gJzgnKSB7XG4gICAgICBtZXNoU2NlbmUuc2V0VGNwV2luZG93KE51bWJlcihlLmtleSkpO1xuICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSB7XG4gICAgICBtZXNoU2NlbmUubWFudWFsUmVzZW5kRHJvcHBlZCgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBwZi1wbGF5dGVzdCAmIGF1dG9tYXRlZCBpbnNwZWN0aW9uXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gbWVzaFNjZW5lLmdldFJ1bnRpbWVTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgbWVzaFNjZW5lLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgbWVzaFNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIG1lc2hTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRMZXZlbChsZXZlbEluZGV4OiBudW1iZXIpIHtcbiAgICAgIHByb2dyZXNzLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHN0YXJ0TWlzc2lvbihsZXZlbEluZGV4KTtcbiAgICB9LFxuICAgIHNvbHZlRG5zKCkge1xuICAgICAgdWkuY2xvc2VBbGxNb2RhbHMoKTtcbiAgICAgIG1lc2hTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgbWVzaFNjZW5lLm1hcmtEbnNSZXNvbHZlZCgpO1xuICAgICAgY29uc3QgbHZsID0gTEVWRUxTW21lc2hTY2VuZS5nZXRSdW50aW1lU3RhdGUoKS5sZXZlbEluZGV4XTtcbiAgICAgIHVpLnNldEJhbm5lcihgUm91dGluZyAke2x2bC5kb21haW59ICgke2x2bC5pcH0pIHBhY2tldHMgYWNyb3NzIHRoZSBnbG9iYWwgbWVzaCFgLCBmYWxzZSk7XG4gICAgfSxcbiAgICBzZXRUY3BXaW5kb3coc2l6ZTogbnVtYmVyKSB7XG4gICAgICBtZXNoU2NlbmUuc2V0VGNwV2luZG93KHNpemUpO1xuICAgIH0sXG4gICAgc2tpcFR1dG9yaWFsKCkge1xuICAgICAgcHJvZ3Jlc3MudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgdWkuY2xvc2VBbGxNb2RhbHMoKTtcbiAgICAgIG1lc2hTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgbWVzaFNjZW5lLnNldFBoYXNlKCdkbnMnKTtcbiAgICAgIHVpLm9wZW5EbnNQdXp6bGUoTEVWRUxTW21lc2hTY2VuZS5nZXRSdW50aW1lU3RhdGUoKS5sZXZlbEluZGV4XSk7XG4gICAgfSxcbiAgICB0cmlnZ2VyQ2FibGVDdXROb3coKSB7XG4gICAgICBtZXNoU2NlbmUudHJpZ2dlck5leHRDYWJsZUN1dE5vdygpO1xuICAgIH0sXG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgQWN0aXZlUGFja2V0LFxuICBHYW1lUnVudGltZVN0YXRlLFxuICBMZXZlbENvbmZpZyxcbiAgTGlua1J1bnRpbWUsXG4gIE1pc3Npb25QaGFzZSxcbiAgUGFja2V0VGlsZVN0YXRlLFxuICBSb3V0ZXJOb2RlRGVmLFxuICBTY3JlZW5TdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBMRVZFTFMgfSBmcm9tICcuL2xldmVscyc7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcblxuZXhwb3J0IGludGVyZmFjZSBTY2VuZUNhbGxiYWNrcyB7XG4gIG9uU3RhdGVDaGFuZ2U6IChzdGF0ZTogR2FtZVJ1bnRpbWVTdGF0ZSwgdGlsZXM6IFBhY2tldFRpbGVTdGF0ZVtdLCBjb25nZXN0aW9uTGV2ZWw6ICdjbGVhcicgfCAnYnVzeScgfCAnaGlnaCcpID0+IHZvaWQ7XG4gIG9uQ2FibGVDdXQ6IChoZWFkbGluZTogc3RyaW5nLCBkZXNjcmlwdGlvbjogc3RyaW5nLCBzaG93Q29uY2VwdFBvcHVwOiBib29sZWFuKSA9PiB2b2lkO1xuICBvbk1pc3Npb25Db21wbGV0ZTogKGxldmVsOiBMZXZlbENvbmZpZywgc2NvcmU6IG51bWJlciwgZHJvcHBlZENvdW50OiBudW1iZXIpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBOb2RlVmlzdWFsIHtcbiAgZGVmOiBSb3V0ZXJOb2RlRGVmO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgbGFiZWxCZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xufVxuXG5pbnRlcmZhY2UgUGFja2V0VmlzdWFsIHtcbiAgcGFja2V0OiBBY3RpdmVQYWNrZXQ7XG4gIGJhZGdlOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbn1cblxuaW50ZXJmYWNlIFNwYXJrRWZmZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFJpcHBsZUVmZmVjdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5jb25zdCBQQUNLRVRfQ09MT1JTID0gW1xuICAweDIyZDNlZSwgMHgzOGJkZjgsIDB4MzRkMzk5LCAweGZiYmYyNCwgMHhhNzhiZmEsIDB4MmRkNGJmLCAweGY0NzJiNiwgMHg2MGE1ZmEsIDB4ZjU5ZTBiLFxuXTtcblxuZXhwb3J0IGNsYXNzIE1lc2hTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgY2FsbGJhY2tzITogU2NlbmVDYWxsYmFja3M7XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsaW5rR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGFja2V0R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIG5vZGVWaXN1YWxzID0gbmV3IE1hcDxzdHJpbmcsIE5vZGVWaXN1YWw+KCk7XG4gIHByaXZhdGUgbGlua3MgPSBuZXcgTWFwPHN0cmluZywgTGlua1J1bnRpbWU+KCk7XG4gIHByaXZhdGUgYWN0aXZlUGFja2V0czogUGFja2V0VmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IFNwYXJrRWZmZWN0W10gPSBbXTtcbiAgcHJpdmF0ZSByaXBwbGVzOiBSaXBwbGVFZmZlY3RbXSA9IFtdO1xuXG4gIHByaXZhdGUgY3VycmVudExldmVsOiBMZXZlbENvbmZpZyA9IExFVkVMU1swXTtcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwaGFzZTogTWlzc2lvblBoYXNlID0gJ3R1dG9yaWFsJztcbiAgcHJpdmF0ZSBzaW1QYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkbnNSZXNvbHZlZCA9IGZhbHNlO1xuICBwcml2YXRlIHN3YXJtUnVubmluZyA9IGZhbHNlO1xuXG4gIHByaXZhdGUgdGNwV2luZG93ID0gMztcbiAgcHJpdmF0ZSB0aWxlU3RhdGVzOiBQYWNrZXRUaWxlU3RhdGVbXSA9IFtdO1xuICBwcml2YXRlIGRyb3BUaW1lcnM6IG51bWJlcltdID0gW107IC8vIHBlciBwYWNrZXQgKDAtaW5kZXhlZCksIHNlY29uZHMgdW50aWwgYXV0by1yZXNlbmRcbiAgcHJpdmF0ZSBhY2tlZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBkcm9wcGVkQ291bnQgPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcblxuICBwcml2YXRlIGVsYXBzZWRSb3V0aW5nU2VjID0gMDtcbiAgcHJpdmF0ZSBzZW5kQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIG5leHRQYWNrZXRVaWQgPSAxO1xuICBwcml2YXRlIGFuaW1UaW1lID0gMDtcbiAgcHJpdmF0ZSB0cmlnZ2VyZWRDdXRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgc2hvd25DYWJsZUNvbmNlcHQgPSBmYWxzZTtcblxuICBwcml2YXRlIGRlbW9UaW1lciA9IDA7XG4gIHByaXZhdGUgcGxheWZpZWxkID0geyB4OiA0MCwgeTogODAsIHc6IDgwMCwgaDogNDIwIH07XG4gIHByaXZhdGUgaGFuZGxlUmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLmxheW91dFdvcmxkKCk7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdNZXNoU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHNldENhbGxiYWNrcyhjYjogU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNiO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd3b3JsZF9tYXAnLCAnYXNzZXRzL2JhY2tncm91bmRzL3dvcmxkX21hcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JvdXRlcl9ub2RlJywgJ2Fzc2V0cy9zcHJpdGVzL3JvdXRlcl9ub2RlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc291cmNlX25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvc291cmNlX25vZGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkZXN0X25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvZGVzdF9ub2RlLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIHN0YXRlIHNhZmVseVxuICAgIHRoaXMubm9kZVZpc3VhbHMuY2xlYXIoKTtcbiAgICB0aGlzLmxpbmtzLmNsZWFyKCk7XG4gICAgdGhpcy5jbGVhclBhY2tldHMoKTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMucmlwcGxlcyA9IFtdO1xuICAgIHRoaXMuc2ltUGF1c2VkID0gZmFsc2U7XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnd29ybGRfbWFwJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmxpbmtHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5meEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLnBhY2tldEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIExvYWQgTGV2ZWwgMCB0b3BvbG9neSBpbW1lZGlhdGVseSBzbyB0aGUgdGl0bGUgc2NyZWVuIHNpdHMgb3ZlciBhIGxpdmUgYW5pbWF0ZWQgbWVzaFxuICAgIHRoaXMuYnVpbGRUb3BvbG9neShMRVZFTFNbMF0pO1xuICAgIHRoaXMubGF5b3V0V29ybGQoKTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc2ltUGF1c2VkKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3JvdXRpbmcnKSByZXR1cm47XG4gICAgICB0aGlzLmhhbmRsZVdvcmxkVGFwKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplQm91bmQpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplQm91bmQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGxvYWRNaXNzaW9uKGxldmVsSWR4OiBudW1iZXIsIHN0YXJ0UGhhc2U6IE1pc3Npb25QaGFzZSk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBsZXZlbElkeCkpO1xuICAgIHRoaXMuY3VycmVudExldmVsID0gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF07XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5waGFzZSA9IHN0YXJ0UGhhc2U7XG4gICAgdGhpcy5zaW1QYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRuc1Jlc29sdmVkID0gZmFsc2U7XG4gICAgdGhpcy5zd2FybVJ1bm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnRjcFdpbmRvdyA9IHRoaXMuY3VycmVudExldmVsLmRlZmF1bHRUY3BXaW5kb3c7XG4gICAgdGhpcy5hY2tlZENvdW50ID0gMDtcbiAgICB0aGlzLmRyb3BwZWRDb3VudCA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5lbGFwc2VkUm91dGluZ1NlYyA9IDA7XG4gICAgdGhpcy5zZW5kQ29vbGRvd24gPSAwO1xuICAgIHRoaXMudHJpZ2dlcmVkQ3V0cy5jbGVhcigpO1xuXG4gICAgdGhpcy50aWxlU3RhdGVzID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogdGhpcy5jdXJyZW50TGV2ZWwucGFja2V0Q291bnQgfSwgKCkgPT4gJ3F1ZXVlZCcpO1xuICAgIHRoaXMuZHJvcFRpbWVycyA9IEFycmF5LmZyb20oeyBsZW5ndGg6IHRoaXMuY3VycmVudExldmVsLnBhY2tldENvdW50IH0sICgpID0+IDApO1xuXG4gICAgdGhpcy5jbGVhclBhY2tldHMoKTtcbiAgICB0aGlzLmJ1aWxkVG9wb2xvZ3kodGhpcy5jdXJyZW50TGV2ZWwpO1xuICAgIHRoaXMubGF5b3V0V29ybGQoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZURlbW8oKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMucGhhc2UgPSAndHV0b3JpYWwnO1xuICAgIHRoaXMuc2ltUGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zd2FybVJ1bm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLmNsZWFyUGFja2V0cygpO1xuICAgIHRoaXMuYnVpbGRUb3BvbG9neShMRVZFTFNbMF0pO1xuICAgIHRoaXMubGF5b3V0V29ybGQoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFBoYXNlKHBoYXNlOiBNaXNzaW9uUGhhc2UpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gcGhhc2U7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zaW1QYXVzZWQgPSBwYXVzZWQ7XG4gIH1cblxuICBwdWJsaWMgbWFya0Ruc1Jlc29sdmVkKCk6IHZvaWQge1xuICAgIHRoaXMuZG5zUmVzb2x2ZWQgPSB0cnVlO1xuICAgIHRoaXMucGhhc2UgPSAncm91dGluZyc7XG4gICAgdGhpcy5zd2FybVJ1bm5pbmcgPSB0cnVlO1xuICAgIHRoaXMuc2NvcmUgKz0gMTUwO1xuICAgIHRoaXMuc2VuZENvb2xkb3duID0gMC4xNTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFRjcFdpbmRvdyhzaXplOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRjcFdpbmRvdyA9IE1hdGgubWF4KDEsIE1hdGgubWluKDgsIE1hdGgucm91bmQoc2l6ZSkpKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIG1hbnVhbFJlc2VuZERyb3BwZWQoKTogbnVtYmVyIHtcbiAgICBsZXQgY291bnQgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy50aWxlU3RhdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAodGhpcy50aWxlU3RhdGVzW2ldID09PSAnZHJvcHBlZCcpIHtcbiAgICAgICAgdGhpcy50aWxlU3RhdGVzW2ldID0gJ3F1ZXVlZCc7XG4gICAgICAgIHRoaXMuZHJvcFRpbWVyc1tpXSA9IDA7XG4gICAgICAgIGNvdW50Kys7XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChjb3VudCA+IDApIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gY291bnQgKiAyNTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdyZXNlbmQnKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICAgIHJldHVybiBjb3VudDtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTmV4dENhYmxlQ3V0Tm93KCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgY3V0IG9mIHRoaXMuY3VycmVudExldmVsLmNhYmxlQ3V0cykge1xuICAgICAgaWYgKCF0aGlzLnRyaWdnZXJlZEN1dHMuaGFzKGN1dC5saW5rSWQpKSB7XG4gICAgICAgIHRoaXMuZXhlY3V0ZUNhYmxlQ3V0KGN1dC5saW5rSWQsIGN1dC5oZWFkbGluZSwgY3V0LmRlc2NyaXB0aW9uKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFJ1bnRpbWVTdGF0ZSgpOiBHYW1lUnVudGltZVN0YXRlIHtcbiAgICBjb25zdCBzcmNOb2RlID0gdGhpcy5jdXJyZW50TGV2ZWwubm9kZXMuZmluZCgobikgPT4gbi5yb2xlID09PSAnc291cmNlJyk7XG4gICAgY29uc3Qgc3JjVmlzID0gc3JjTm9kZSA/IHRoaXMubm9kZVZpc3VhbHMuZ2V0KHNyY05vZGUuaWQpIDogdW5kZWZpbmVkO1xuICAgIGNvbnN0IGluRmxpZ2h0ID0gdGhpcy5hY3RpdmVQYWNrZXRzLmZpbHRlcigocCkgPT4gIXAucGFja2V0LmlzQWNrKS5sZW5ndGg7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsSWQ6IHRoaXMuY3VycmVudExldmVsLmlkLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGRuc1Jlc29sdmVkOiB0aGlzLmRuc1Jlc29sdmVkLFxuICAgICAgdGNwV2luZG93OiB0aGlzLnRjcFdpbmRvdyxcbiAgICAgIGFja2VkQ291bnQ6IHRoaXMuYWNrZWRDb3VudCxcbiAgICAgIHRvdGFsUGFja2V0czogdGhpcy5jdXJyZW50TGV2ZWwucGFja2V0Q291bnQsXG4gICAgICBkcm9wcGVkQ291bnQ6IHRoaXMuZHJvcHBlZENvdW50LFxuICAgICAgaW5GbGlnaHRDb3VudDogaW5GbGlnaHQsXG4gICAgICBjdXRMaW5rczogQXJyYXkuZnJvbSh0aGlzLnRyaWdnZXJlZEN1dHMpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IHNyY1ZpcyA/IE1hdGgucm91bmQoc3JjVmlzLngpIDogMCxcbiAgICAgICAgeTogc3JjVmlzID8gTWF0aC5yb3VuZChzcmNWaXMueSkgOiAwLFxuICAgICAgICB0Y3BXaW5kb3c6IHRoaXMudGNwV2luZG93LFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gc3RlcCkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihzdGVwKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJEeW5hbWljTGF5ZXJzKCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhTXM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGFNcyAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyRHluYW1pY0xheWVycygpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRvcG9sb2d5KGxldmVsOiBMZXZlbENvbmZpZyk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgbnYgb2YgdGhpcy5ub2RlVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgbnYuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIG52LmxhYmVsLmRlc3Ryb3koKTtcbiAgICAgIG52LmxhYmVsQmcuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLm5vZGVWaXN1YWxzLmNsZWFyKCk7XG4gICAgdGhpcy5saW5rcy5jbGVhcigpO1xuXG4gICAgZm9yIChjb25zdCBuIG9mIGxldmVsLm5vZGVzKSB7XG4gICAgICBjb25zdCB0ZXhLZXkgPVxuICAgICAgICBuLnJvbGUgPT09ICdzb3VyY2UnID8gJ3NvdXJjZV9ub2RlJyA6IG4ucm9sZSA9PT0gJ2Rlc3QnID8gJ2Rlc3Rfbm9kZScgOiAncm91dGVyX25vZGUnO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgdGV4S2V5KS5zZXREZXB0aCg0KTtcbiAgICAgIGNvbnN0IGxhYmVsQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBuLmxhYmVsLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6IG4ucm9sZSA9PT0gJ3NvdXJjZScgPyAnI2ZkZTY4YScgOiBuLnJvbGUgPT09ICdkZXN0JyA/ICcjYTdmM2QwJyA6ICcjZTBmMmZlJyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCg4KTtcblxuICAgICAgdGhpcy5ub2RlVmlzdWFscy5zZXQobi5pZCwgeyBkZWY6IG4sIHg6IDAsIHk6IDAsIHNwcml0ZSwgbGFiZWwsIGxhYmVsQmcgfSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBsIG9mIGxldmVsLmxpbmtzKSB7XG4gICAgICB0aGlzLmxpbmtzLnNldChsLmlkLCB7XG4gICAgICAgIGRlZjogbCxcbiAgICAgICAgcHJlZmVycmVkOiBCb29sZWFuKGwuZGVmYXVsdFByZWZlcnJlZCksXG4gICAgICAgIGN1dDogZmFsc2UsXG4gICAgICAgIGxvYWQ6IDAsXG4gICAgICAgIGJnUHVsc2U6IDAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dFdvcmxkKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCB3IDw9IDAgfHwgaCA8PSAwKSByZXR1cm47XG5cbiAgICAvLyBDb3Zlci1maXQgYmFja2dyb3VuZCB3b3JsZCBtYXBcbiAgICBjb25zdCB0ZXhXID0gMjA0ODtcbiAgICBjb25zdCB0ZXhIID0gMTAyNDtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHcgLyB0ZXhXLCBoIC8gdGV4SCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2NhbGUoc2NhbGUpLnNldEFscGhhKDAuOTIpO1xuXG4gICAgY29uc3QgaXNQb3J0cmFpdCA9IGggPiB3O1xuICAgIGNvbnN0IGlzU2hvcnRMYW5kc2NhcGUgPSBoIDwgNDYwO1xuICAgIGNvbnN0IHBhZFRvcCA9IGlzU2hvcnRMYW5kc2NhcGUgPyA2NCA6IGlzUG9ydHJhaXQgPyAxODggOiA5ODtcbiAgICBjb25zdCBwYWRCb3R0b20gPSBpc1Nob3J0TGFuZHNjYXBlID8gMTA0IDogaXNQb3J0cmFpdCA/IDIwNiA6IDE0NjtcbiAgICBjb25zdCBwYWRYID0gTWF0aC5tYXgoMzYsIE1hdGgubWluKDg0LCB3ICogMC4wNjUpKTtcblxuICAgIHRoaXMucGxheWZpZWxkID0ge1xuICAgICAgeDogcGFkWCxcbiAgICAgIHk6IHBhZFRvcCxcbiAgICAgIHc6IE1hdGgubWF4KDIwMCwgdyAtIHBhZFggKiAyKSxcbiAgICAgIGg6IE1hdGgubWF4KDE1MCwgaCAtIHBhZFRvcCAtIHBhZEJvdHRvbSksXG4gICAgfTtcblxuICAgIGNvbnN0IG5vZGVEaXNwbGF5U2l6ZSA9IE1hdGgubWF4KDM0LCBNYXRoLm1pbig1NCwgTWF0aC5taW4odGhpcy5wbGF5ZmllbGQudywgdGhpcy5wbGF5ZmllbGQuaCkgKiAwLjEzKSk7XG5cbiAgICBmb3IgKGNvbnN0IG52IG9mIHRoaXMubm9kZVZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIG52LnggPSB0aGlzLnBsYXlmaWVsZC54ICsgbnYuZGVmLm54ICogdGhpcy5wbGF5ZmllbGQudztcbiAgICAgIG52LnkgPSB0aGlzLnBsYXlmaWVsZC55ICsgbnYuZGVmLm55ICogdGhpcy5wbGF5ZmllbGQuaDtcbiAgICAgIGNvbnN0IHJvbGVCb29zdCA9IG52LmRlZi5yb2xlID09PSAncm91dGVyJyA/IDEuMCA6IDEuMTU7XG4gICAgICBudi5zcHJpdGUuc2V0UG9zaXRpb24obnYueCwgbnYueSkuc2V0RGlzcGxheVNpemUobm9kZURpc3BsYXlTaXplICogcm9sZUJvb3N0LCBub2RlRGlzcGxheVNpemUgKiByb2xlQm9vc3QpO1xuXG4gICAgICBjb25zdCBsYWJlbFkgPSBudi55ICsgKG5vZGVEaXNwbGF5U2l6ZSAqIHJvbGVCb29zdCkgKiAwLjU2ICsgMTE7XG4gICAgICBjb25zdCBmb250U2l6ZSA9IHcgPCA2NDAgPyAnMTFweCcgOiAnMTNweCc7XG4gICAgICBudi5sYWJlbC5zZXRGb250U2l6ZShmb250U2l6ZSkuc2V0UG9zaXRpb24obnYueCwgbGFiZWxZKTtcbiAgICAgIGNvbnN0IGJvdW5kcyA9IG52LmxhYmVsLmdldEJvdW5kcygpO1xuICAgICAgbnYubGFiZWxCZy5jbGVhcigpO1xuICAgICAgbnYubGFiZWxCZy5maWxsU3R5bGUoMHgwNjEwMjQsIDAuODQpO1xuICAgICAgbnYubGFiZWxCZy5saW5lU3R5bGUoMSwgMHgyMmQzZWUsIDAuMzIpO1xuICAgICAgbnYubGFiZWxCZy5maWxsUm91bmRlZFJlY3QoYm91bmRzLnggLSA2LCBib3VuZHMueSAtIDIsIGJvdW5kcy53aWR0aCArIDEyLCBib3VuZHMuaGVpZ2h0ICsgNCwgNSk7XG4gICAgICBudi5sYWJlbEJnLnN0cm9rZVJvdW5kZWRSZWN0KGJvdW5kcy54IC0gNiwgYm91bmRzLnkgLSAyLCBib3VuZHMud2lkdGggKyAxMiwgYm91bmRzLmhlaWdodCArIDQsIDUpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyRHluYW1pY0xheWVycygpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVXb3JsZFRhcChweDogbnVtYmVyLCBweTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gMS4gQ2hlY2sgaWYgdGFwcGluZyBhIHJvdXRlciBub2RlIChjeWNsZXMgaXRzIHByZWZlcnJlZCBvdXRnb2luZyBsaW5rKVxuICAgIGZvciAoY29uc3QgbnYgb2YgdGhpcy5ub2RlVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocHgsIHB5LCBudi54LCBudi55KTtcbiAgICAgIGlmIChkaXN0IDw9IDMyKSB7XG4gICAgICAgIHRoaXMuY3ljbGVSb3V0ZXJQcmVmZXJyZWRMaW5rKG52LmRlZi5pZCk7XG4gICAgICAgIHRoaXMuc3Bhd25SaXBwbGUobnYueCwgbnYueSwgMHgyMmQzZWUsIDQ0KTtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBDaGVjayBpZiB0YXBwaW5nIGEgZmliZXIgbGluayAodG9nZ2xlcyBwcmVmZXJyZWQgc3RhdGUpXG4gICAgbGV0IGJlc3RMaW5rOiBMaW5rUnVudGltZSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IDI4O1xuICAgIGZvciAoY29uc3QgbGluayBvZiB0aGlzLmxpbmtzLnZhbHVlcygpKSB7XG4gICAgICBpZiAobGluay5jdXQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYSA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KGxpbmsuZGVmLmZyb20pO1xuICAgICAgY29uc3QgYiA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KGxpbmsuZGVmLnRvKTtcbiAgICAgIGlmICghYSB8fCAhYikgY29udGludWU7XG4gICAgICBjb25zdCBkID0gdGhpcy5wb2ludFRvU2VnbWVudERpc3RhbmNlKHB4LCBweSwgYS54LCBhLnksIGIueCwgYi55KTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0TGluayA9IGxpbms7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGJlc3RMaW5rKSB7XG4gICAgICBiZXN0TGluay5wcmVmZXJyZWQgPSAhYmVzdExpbmsucHJlZmVycmVkO1xuICAgICAgY29uc3QgYSA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KGJlc3RMaW5rLmRlZi5mcm9tKSE7XG4gICAgICBjb25zdCBiID0gdGhpcy5ub2RlVmlzdWFscy5nZXQoYmVzdExpbmsuZGVmLnRvKSE7XG4gICAgICB0aGlzLnNwYXduUmlwcGxlKChhLnggKyBiLngpIC8gMiwgKGEueSArIGIueSkgLyAyLCBiZXN0TGluay5wcmVmZXJyZWQgPyAweDIyZDNlZSA6IDB4NjQ3NDhiLCAzNik7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjeWNsZVJvdXRlclByZWZlcnJlZExpbmsobm9kZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBvdXRnb2luZyA9IEFycmF5LmZyb20odGhpcy5saW5rcy52YWx1ZXMoKSkuZmlsdGVyKFxuICAgICAgKGwpID0+ICFsLmN1dCAmJiAobC5kZWYuZnJvbSA9PT0gbm9kZUlkIHx8IGwuZGVmLnRvID09PSBub2RlSWQpLFxuICAgICk7XG4gICAgaWYgKG91dGdvaW5nLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHByZWZJZHggPSBvdXRnb2luZy5maW5kSW5kZXgoKGwpID0+IGwucHJlZmVycmVkKTtcbiAgICBpZiAocHJlZklkeCA9PT0gLTEpIHtcbiAgICAgIG91dGdvaW5nWzBdLnByZWZlcnJlZCA9IHRydWU7XG4gICAgfSBlbHNlIHtcbiAgICAgIG91dGdvaW5nW3ByZWZJZHhdLnByZWZlcnJlZCA9IGZhbHNlO1xuICAgICAgb3V0Z29pbmdbKHByZWZJZHggKyAxKSAlIG91dGdvaW5nLmxlbmd0aF0ucHJlZmVycmVkID0gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYW5pbVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBVcGRhdGUgRlggZXZlbiB3aGVuIHBhdXNlZCBsaWdodGx5XG4gICAgdGhpcy51cGRhdGVFZmZlY3RzKGR0KTtcblxuICAgIC8vIEFtYmllbnQgdGl0bGUgc2NyZWVuIHRyYWZmaWNcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuZGVtb1RpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuZGVtb1RpbWVyIDw9IDAgJiYgdGhpcy5hY3RpdmVQYWNrZXRzLmxlbmd0aCA8IDUpIHtcbiAgICAgICAgdGhpcy5kZW1vVGltZXIgPSAwLjk7XG4gICAgICAgIHRoaXMuc3Bhd25EZW1vUGFja2V0KCk7XG4gICAgICB9XG4gICAgICB0aGlzLnN0ZXBQYWNrZXRzKGR0LCB0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zaW1QYXVzZWQgfHwgdGhpcy5waGFzZSAhPT0gJ3JvdXRpbmcnIHx8ICF0aGlzLnN3YXJtUnVubmluZykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuZWxhcHNlZFJvdXRpbmdTZWMgKz0gZHQ7XG5cbiAgICAvLyBDaGVjayBzY2hlZHVsZWQgY2FibGUgY3V0c1xuICAgIGZvciAoY29uc3QgY3V0IG9mIHRoaXMuY3VycmVudExldmVsLmNhYmxlQ3V0cykge1xuICAgICAgaWYgKFxuICAgICAgICAhdGhpcy50cmlnZ2VyZWRDdXRzLmhhcyhjdXQubGlua0lkKSAmJlxuICAgICAgICAodGhpcy5lbGFwc2VkUm91dGluZ1NlYyA+PSBjdXQudHJpZ2dlckFmdGVyU2VjIHx8IHRoaXMuYWNrZWRDb3VudCA+PSBjdXQudHJpZ2dlckFmdGVyQWNrZWQpXG4gICAgICApIHtcbiAgICAgICAgdGhpcy5leGVjdXRlQ2FibGVDdXQoY3V0LmxpbmtJZCwgY3V0LmhlYWRsaW5lLCBjdXQuZGVzY3JpcHRpb24pO1xuICAgICAgICByZXR1cm47IC8vIFBhdXNlIHNpbXVsYXRpb24gaWYgcG9wdXAgdHJpZ2dlcmVkXG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHN5bnRoZXRpYyBiYWNrZ3JvdW5kIGludGVybmV0IHRyYWZmaWMgd2F2ZXMgb24gbmFycm93L2J1c3kgbGlua3NcbiAgICBjb25zdCBiZ1JhdGUgPSB0aGlzLmN1cnJlbnRMZXZlbC5iYWNrZ3JvdW5kVHJhZmZpY1JhdGU7XG4gICAgbGV0IGlkeCA9IDA7XG4gICAgZm9yIChjb25zdCBsaW5rIG9mIHRoaXMubGlua3MudmFsdWVzKCkpIHtcbiAgICAgIGlmIChsaW5rLmN1dCkge1xuICAgICAgICBsaW5rLmJnUHVsc2UgPSAwO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgd2F2ZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAxLjEgKyBpZHggKiAxLjcpO1xuICAgICAgICBsaW5rLmJnUHVsc2UgPSBiZ1JhdGUgKiAobGluay5kZWYuY2FwYWNpdHkgPD0gMiA/IDEuMTUgOiAwLjY1KSAqIHdhdmU7XG4gICAgICB9XG4gICAgICBpZHgrKztcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgVENQIHRpbWVvdXQgdGltZXJzIGZvciBkcm9wcGVkIHBhY2tldHNcbiAgICBsZXQgc3RhdGVDaGFuZ2VkID0gZmFsc2U7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnRpbGVTdGF0ZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmICh0aGlzLnRpbGVTdGF0ZXNbaV0gPT09ICdkcm9wcGVkJykge1xuICAgICAgICB0aGlzLmRyb3BUaW1lcnNbaV0gLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLmRyb3BUaW1lcnNbaV0gPD0gMCkge1xuICAgICAgICAgIHRoaXMudGlsZVN0YXRlc1tpXSA9ICdxdWV1ZWQnO1xuICAgICAgICAgIHRoaXMuZHJvcFRpbWVyc1tpXSA9IDA7XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3Jlc2VuZCcsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgICAgIHN0YXRlQ2hhbmdlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBMYXVuY2ggbmV3IHBhY2tldHMgdXAgdG8gdGNwV2luZG93XG4gICAgdGhpcy5zZW5kQ29vbGRvd24gLT0gZHQ7XG4gICAgY29uc3QgaW5GbGlnaHREYXRhID0gdGhpcy5hY3RpdmVQYWNrZXRzLmZpbHRlcigocCkgPT4gIXAucGFja2V0LmlzQWNrKS5sZW5ndGg7XG4gICAgaWYgKHRoaXMuc2VuZENvb2xkb3duIDw9IDAgJiYgaW5GbGlnaHREYXRhIDwgdGhpcy50Y3BXaW5kb3cpIHtcbiAgICAgIGNvbnN0IG5leHRRdWV1ZWRJZHggPSB0aGlzLnRpbGVTdGF0ZXMuZmluZEluZGV4KChzKSA9PiBzID09PSAncXVldWVkJyk7XG4gICAgICBpZiAobmV4dFF1ZXVlZElkeCAhPT0gLTEpIHtcbiAgICAgICAgY29uc3QgbGF1bmNoZWQgPSB0aGlzLmxhdW5jaERhdGFQYWNrZXQobmV4dFF1ZXVlZElkeCArIDEpO1xuICAgICAgICBpZiAobGF1bmNoZWQpIHtcbiAgICAgICAgICB0aGlzLnRpbGVTdGF0ZXNbbmV4dFF1ZXVlZElkeF0gPSAnaW5fZmxpZ2h0JztcbiAgICAgICAgICAvLyBTbGlnaHRseSB0aWdodGVyIGxhdW5jaCBzcGFjaW5nIHdoZW4gd2luZG93IGlzIGxhcmdlXG4gICAgICAgICAgdGhpcy5zZW5kQ29vbGRvd24gPSBNYXRoLm1heCgwLjIyLCAwLjcyIC0gdGhpcy50Y3BXaW5kb3cgKiAwLjA2KTtcbiAgICAgICAgICBzdGF0ZUNoYW5nZWQgPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTW92ZSBwYWNrZXRzIGFsb25nIGxpbmtzICYgZXZhbHVhdGUgY29uZ2VzdGlvbiAvIGFycml2YWxcbiAgICBjb25zdCBwYWNrZXRDaGFuZ2VkID0gdGhpcy5zdGVwUGFja2V0cyhkdCwgZmFsc2UpO1xuXG4gICAgaWYgKHN0YXRlQ2hhbmdlZCB8fCBwYWNrZXRDaGFuZ2VkKSB7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZXhlY3V0ZUNhYmxlQ3V0KGxpbmtJZDogc3RyaW5nLCBoZWFkbGluZTogc3RyaW5nLCBkZXNjcmlwdGlvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy50cmlnZ2VyZWRDdXRzLmFkZChsaW5rSWQpO1xuICAgIGNvbnN0IGxpbmsgPSB0aGlzLmxpbmtzLmdldChsaW5rSWQpO1xuICAgIGlmIChsaW5rKSB7XG4gICAgICBsaW5rLmN1dCA9IHRydWU7XG4gICAgICBsaW5rLnByZWZlcnJlZCA9IGZhbHNlO1xuICAgICAgY29uc3QgYSA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KGxpbmsuZGVmLmZyb20pO1xuICAgICAgY29uc3QgYiA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KGxpbmsuZGVmLnRvKTtcbiAgICAgIGlmIChhICYmIGIpIHtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KChhLnggKyBiLngpIC8gMiwgKGEueSArIGIueSkgLyAyLCAweGY0M2Y1ZSwgMTgpO1xuICAgICAgICB0aGlzLnNwYXduUmlwcGxlKChhLnggKyBiLngpIC8gMiwgKGEueSArIGIueSkgLyAyLCAweGY0M2Y1ZSwgNzApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERyb3AgYW55IGRhdGEgcGFja2V0cyBjdXJyZW50bHkgb24gdGhlIHNldmVyZWQgbGlua1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmFjdGl2ZVBhY2tldHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHB2ID0gdGhpcy5hY3RpdmVQYWNrZXRzW2ldO1xuICAgICAgaWYgKHB2LnBhY2tldC5saW5rSWQgPT09IGxpbmtJZCkge1xuICAgICAgICBpZiAoIXB2LnBhY2tldC5pc0Fjaykge1xuICAgICAgICAgIHRoaXMubWFya1BhY2tldERyb3BwZWQocHYucGFja2V0LnNlcU51bSk7XG4gICAgICAgIH1cbiAgICAgICAgcHYuYmFkZ2UuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmFjdGl2ZVBhY2tldHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdjYWJsZV9jdXQnKTtcbiAgICBjb25zdCBzaG93UG9wdXAgPSAhdGhpcy5zaG93bkNhYmxlQ29uY2VwdDtcbiAgICB0aGlzLnNob3duQ2FibGVDb25jZXB0ID0gdHJ1ZTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNhYmxlQ3V0KGhlYWRsaW5lLCBkZXNjcmlwdGlvbiwgc2hvd1BvcHVwKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF1bmNoRGF0YVBhY2tldChzZXFOdW06IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHNyYyA9IHRoaXMuY3VycmVudExldmVsLm5vZGVzLmZpbmQoKG4pID0+IG4ucm9sZSA9PT0gJ3NvdXJjZScpO1xuICAgIGNvbnN0IGRzdCA9IHRoaXMuY3VycmVudExldmVsLm5vZGVzLmZpbmQoKG4pID0+IG4ucm9sZSA9PT0gJ2Rlc3QnKTtcbiAgICBpZiAoIXNyYyB8fCAhZHN0KSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBjaG9zZW4gPSB0aGlzLmNob29zZU5leHRIb3Aoc3JjLmlkLCBkc3QuaWQsIFtzcmMuaWRdKTtcbiAgICBpZiAoIWNob3NlbikgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgY29sb3IgPSBQQUNLRVRfQ09MT1JTWyhzZXFOdW0gLSAxKSAlIFBBQ0tFVF9DT0xPUlMubGVuZ3RoXTtcbiAgICBjb25zdCBwa3Q6IEFjdGl2ZVBhY2tldCA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRQYWNrZXRVaWQrKyxcbiAgICAgIHNlcU51bSxcbiAgICAgIGlzQWNrOiBmYWxzZSxcbiAgICAgIGN1cnJlbnROb2RlSWQ6IHNyYy5pZCxcbiAgICAgIG5leHROb2RlSWQ6IGNob3Nlbi5uZXh0Tm9kZUlkLFxuICAgICAgbGlua0lkOiBjaG9zZW4ubGluay5kZWYuaWQsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIHZpc2l0ZWQ6IFtzcmMuaWRdLFxuICAgICAgY29sb3IsXG4gICAgfTtcbiAgICB0aGlzLmFkZFBhY2tldFZpc3VhbChwa3QpO1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdob3AnLCB7IHJhdGU6IDAuOTUgKyAoc2VxTnVtICUgNCkgKiAwLjA4IH0pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXVuY2hBY2tQYWNrZXQoc2VxTnVtOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzcmMgPSB0aGlzLmN1cnJlbnRMZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLnJvbGUgPT09ICdzb3VyY2UnKTtcbiAgICBjb25zdCBkc3QgPSB0aGlzLmN1cnJlbnRMZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLnJvbGUgPT09ICdkZXN0Jyk7XG4gICAgaWYgKCFzcmMgfHwgIWRzdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY2hvc2VuID0gdGhpcy5jaG9vc2VOZXh0SG9wKGRzdC5pZCwgc3JjLmlkLCBbZHN0LmlkXSk7XG4gICAgaWYgKCFjaG9zZW4pIHJldHVybjtcblxuICAgIGNvbnN0IHBrdDogQWN0aXZlUGFja2V0ID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dFBhY2tldFVpZCsrLFxuICAgICAgc2VxTnVtLFxuICAgICAgaXNBY2s6IHRydWUsXG4gICAgICBjdXJyZW50Tm9kZUlkOiBkc3QuaWQsXG4gICAgICBuZXh0Tm9kZUlkOiBjaG9zZW4ubmV4dE5vZGVJZCxcbiAgICAgIGxpbmtJZDogY2hvc2VuLmxpbmsuZGVmLmlkLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICB2aXNpdGVkOiBbZHN0LmlkXSxcbiAgICAgIGNvbG9yOiAweDM0ZDM5OSxcbiAgICB9O1xuICAgIHRoaXMuYWRkUGFja2V0VmlzdWFsKHBrdCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduRGVtb1BhY2tldCgpOiB2b2lkIHtcbiAgICBjb25zdCBzcmMgPSB0aGlzLmN1cnJlbnRMZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLnJvbGUgPT09ICdzb3VyY2UnKTtcbiAgICBjb25zdCBkc3QgPSB0aGlzLmN1cnJlbnRMZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLnJvbGUgPT09ICdkZXN0Jyk7XG4gICAgaWYgKCFzcmMgfHwgIWRzdCkgcmV0dXJuO1xuICAgIGNvbnN0IGNob3NlbiA9IHRoaXMuY2hvb3NlTmV4dEhvcChzcmMuaWQsIGRzdC5pZCwgW3NyYy5pZF0pO1xuICAgIGlmICghY2hvc2VuKSByZXR1cm47XG4gICAgY29uc3Qgc2VxID0gKCh0aGlzLm5leHRQYWNrZXRVaWQgLSAxKSAlIDYpICsgMTtcbiAgICBjb25zdCBwa3Q6IEFjdGl2ZVBhY2tldCA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRQYWNrZXRVaWQrKyxcbiAgICAgIHNlcU51bTogc2VxLFxuICAgICAgaXNBY2s6IGZhbHNlLFxuICAgICAgY3VycmVudE5vZGVJZDogc3JjLmlkLFxuICAgICAgbmV4dE5vZGVJZDogY2hvc2VuLm5leHROb2RlSWQsXG4gICAgICBsaW5rSWQ6IGNob3Nlbi5saW5rLmRlZi5pZCxcbiAgICAgIHByb2dyZXNzOiAwLFxuICAgICAgdmlzaXRlZDogW3NyYy5pZF0sXG4gICAgICBjb2xvcjogUEFDS0VUX0NPTE9SU1tzZXEgJSBQQUNLRVRfQ09MT1JTLmxlbmd0aF0sXG4gICAgfTtcbiAgICB0aGlzLmFkZFBhY2tldFZpc3VhbChwa3QpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRQYWNrZXRWaXN1YWwocGt0OiBBY3RpdmVQYWNrZXQpOiB2b2lkIHtcbiAgICBjb25zdCBiYWRnZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCBwa3QuaXNBY2sgPyAnQUNLJyA6IGAjJHtwa3Quc2VxTnVtfWAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogcGt0LmlzQWNrID8gJzlweCcgOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMwNDEwMWYnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg5KTtcbiAgICB0aGlzLmFjdGl2ZVBhY2tldHMucHVzaCh7IHBhY2tldDogcGt0LCBiYWRnZSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFBhY2tldHMoZHQ6IG51bWJlciwgaXNEZW1vOiBib29sZWFuKTogYm9vbGVhbiB7XG4gICAgbGV0IGNoYW5nZWQgPSBmYWxzZTtcblxuICAgIC8vIFJlY2FsY3VsYXRlIGFjdGl2ZSBwYWNrZXQgbG9hZCBwZXIgbGlua1xuICAgIGZvciAoY29uc3QgbGluayBvZiB0aGlzLmxpbmtzLnZhbHVlcygpKSB7XG4gICAgICBsaW5rLmxvYWQgPSBsaW5rLmJnUHVsc2U7XG4gICAgfVxuICAgIGZvciAoY29uc3QgcHYgb2YgdGhpcy5hY3RpdmVQYWNrZXRzKSB7XG4gICAgICBpZiAoIXB2LnBhY2tldC5pc0Fjaykge1xuICAgICAgICBjb25zdCBsaW5rID0gdGhpcy5saW5rcy5nZXQocHYucGFja2V0LmxpbmtJZCk7XG4gICAgICAgIGlmIChsaW5rKSBsaW5rLmxvYWQgKz0gMTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBzcmMgPSB0aGlzLmN1cnJlbnRMZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLnJvbGUgPT09ICdzb3VyY2UnKTtcbiAgICBjb25zdCBkc3QgPSB0aGlzLmN1cnJlbnRMZXZlbC5ub2Rlcy5maW5kKChuKSA9PiBuLnJvbGUgPT09ICdkZXN0Jyk7XG4gICAgaWYgKCFzcmMgfHwgIWRzdCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYWN0aXZlUGFja2V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcHYgPSB0aGlzLmFjdGl2ZVBhY2tldHNbaV07XG4gICAgICBjb25zdCBwa3QgPSBwdi5wYWNrZXQ7XG4gICAgICBjb25zdCBsaW5rID0gdGhpcy5saW5rcy5nZXQocGt0LmxpbmtJZCk7XG4gICAgICBpZiAoIWxpbmsgfHwgbGluay5jdXQpIHtcbiAgICAgICAgaWYgKCFpc0RlbW8gJiYgIXBrdC5pc0Fjaykge1xuICAgICAgICAgIHRoaXMubWFya1BhY2tldERyb3BwZWQocGt0LnNlcU51bSk7XG4gICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgICAgcHYuYmFkZ2UuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmFjdGl2ZVBhY2tldHMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ29uZ2VzdGlvbiBzbG93cyBwYWNrZXRzIHNsaWdodGx5IGFuZCBjYW4gZHJvcCB0aGVtIHdoZW4gbG9hZCA+IGNhcGFjaXR5XG4gICAgICBjb25zdCBvdmVybG9hZCA9IGxpbmsubG9hZCAtIGxpbmsuZGVmLmNhcGFjaXR5O1xuICAgICAgY29uc3Qgc3BlZWRNdWx0ID0gcGt0LmlzQWNrID8gMS44NSA6IG92ZXJsb2FkID4gMCA/IE1hdGgubWF4KDAuNDUsIDEgLSBvdmVybG9hZCAqIDAuMikgOiAxLjA7XG4gICAgICBwa3QucHJvZ3Jlc3MgKz0gKGR0IC8gbGluay5kZWYubGF0ZW5jeSkgKiBzcGVlZE11bHQ7XG5cbiAgICAgIC8vIENvbmdlc3Rpb24gZHJvcCBjaGVjayBuZWFyIG1pZC1saW5rIHdoZW4gaGVhdmlseSBvdmVybG9hZGVkXG4gICAgICBpZiAoIWlzRGVtbyAmJiAhcGt0LmlzQWNrICYmIG92ZXJsb2FkID4gMC4zNSAmJiBwa3QucHJvZ3Jlc3MgPiAwLjQ4ICYmIHBrdC5wcm9ncmVzcyA8IDAuNjIpIHtcbiAgICAgICAgLy8gRGV0ZXJtaW5pc3RpYy1mZWVsaW5nIGRyb3AgcHJvYmFiaWxpdHkgc2NhbGVkIGJ5IG92ZXJsb2FkXG4gICAgICAgIGNvbnN0IGRyb3BDaGFuY2UgPSBNYXRoLm1pbigwLjksIG92ZXJsb2FkICogMC41NSkgKiBkdCAqIDQuNTtcbiAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBkcm9wQ2hhbmNlKSB7XG4gICAgICAgICAgY29uc3QgcG9zID0gdGhpcy5nZXRQYWNrZXRXb3JsZFBvcyhwa3QpO1xuICAgICAgICAgIHRoaXMuc3Bhd25CdXJzdChwb3MueCwgcG9zLnksIDB4ZjQzZjVlLCAxMik7XG4gICAgICAgICAgdGhpcy5tYXJrUGFja2V0RHJvcHBlZChwa3Quc2VxTnVtKTtcbiAgICAgICAgICBnYW1lQXVkaW8ucGxheVNmeCgnZHJvcCcpO1xuICAgICAgICAgIHB2LmJhZGdlLmRlc3Ryb3koKTtcbiAgICAgICAgICB0aGlzLmFjdGl2ZVBhY2tldHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChwa3QucHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICBwa3QuY3VycmVudE5vZGVJZCA9IHBrdC5uZXh0Tm9kZUlkO1xuICAgICAgICBwa3QudmlzaXRlZC5wdXNoKHBrdC5jdXJyZW50Tm9kZUlkKTtcblxuICAgICAgICBjb25zdCB0YXJnZXRJZCA9IHBrdC5pc0FjayA/IHNyYy5pZCA6IGRzdC5pZDtcbiAgICAgICAgaWYgKHBrdC5jdXJyZW50Tm9kZUlkID09PSB0YXJnZXRJZCkge1xuICAgICAgICAgIC8vIEFycml2ZWQhXG4gICAgICAgICAgY29uc3Qgbm9kZVZpcyA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KHRhcmdldElkKTtcbiAgICAgICAgICBpZiAobm9kZVZpcykge1xuICAgICAgICAgICAgdGhpcy5zcGF3blJpcHBsZShub2RlVmlzLngsIG5vZGVWaXMueSwgcGt0LmlzQWNrID8gMHgzNGQzOTkgOiAweDIyZDNlZSwgNDIpO1xuICAgICAgICAgIH1cbiAgICAgICAgICBwdi5iYWRnZS5kZXN0cm95KCk7XG4gICAgICAgICAgdGhpcy5hY3RpdmVQYWNrZXRzLnNwbGljZShpLCAxKTtcblxuICAgICAgICAgIGlmICghaXNEZW1vICYmICFwa3QuaXNBY2spIHtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlRGF0YVBhY2tldEFycml2ZWQocGt0LnNlcU51bSk7XG4gICAgICAgICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gSG9wIHRvIG5leHQgcm91dGVyXG4gICAgICAgICAgY29uc3QgbmV4dCA9IHRoaXMuY2hvb3NlTmV4dEhvcChwa3QuY3VycmVudE5vZGVJZCwgdGFyZ2V0SWQsIHBrdC52aXNpdGVkKTtcbiAgICAgICAgICBpZiAoIW5leHQpIHtcbiAgICAgICAgICAgIGlmICghaXNEZW1vICYmICFwa3QuaXNBY2spIHtcbiAgICAgICAgICAgICAgdGhpcy5tYXJrUGFja2V0RHJvcHBlZChwa3Quc2VxTnVtKTtcbiAgICAgICAgICAgICAgY2hhbmdlZCA9IHRydWU7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBwdi5iYWRnZS5kZXN0cm95KCk7XG4gICAgICAgICAgICB0aGlzLmFjdGl2ZVBhY2tldHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBwa3QubmV4dE5vZGVJZCA9IG5leHQubmV4dE5vZGVJZDtcbiAgICAgICAgICAgIHBrdC5saW5rSWQgPSBuZXh0LmxpbmsuZGVmLmlkO1xuICAgICAgICAgICAgcGt0LnByb2dyZXNzID0gMDtcbiAgICAgICAgICAgIGlmICghaXNEZW1vICYmICFwa3QuaXNBY2spIHtcbiAgICAgICAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2hvcCcsIHsgdm9sdW1lOiAwLjM1LCBqaXR0ZXI6IDAuMDggfSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIGNoYW5nZWQ7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZURhdGFQYWNrZXRBcnJpdmVkKHNlcU51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gc2VxTnVtIC0gMTtcbiAgICBpZiAodGhpcy50aWxlU3RhdGVzW2lkeF0gPT09ICdhY2tlZCcpIHJldHVybjtcblxuICAgIC8vIE91dC1vZi1vcmRlciBwYWNrZXRzIHNpdCBpbiAnYnVmZmVyZWQnIHVudGlsIGFsbCBwcmlvciBwYWNrZXRzIGFyZSBkZWxpdmVyZWQhXG4gICAgdGhpcy50aWxlU3RhdGVzW2lkeF0gPSAnYnVmZmVyZWQnO1xuICAgIHRoaXMubGF1bmNoQWNrUGFja2V0KHNlcU51bSk7XG5cbiAgICAvLyBQcm9tb3RlIGNvbnRpZ3VvdXMgYnVmZmVyZWQgcGFja2V0cyB0byAnYWNrZWQnIGluIG9yZGVyXG4gICAgbGV0IG5ld2x5QWNrZWQgPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy50aWxlU3RhdGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAodGhpcy50aWxlU3RhdGVzW2ldID09PSAnYWNrZWQnKSBjb250aW51ZTtcbiAgICAgIGlmICh0aGlzLnRpbGVTdGF0ZXNbaV0gPT09ICdidWZmZXJlZCcpIHtcbiAgICAgICAgdGhpcy50aWxlU3RhdGVzW2ldID0gJ2Fja2VkJztcbiAgICAgICAgbmV3bHlBY2tlZCsrO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKG5ld2x5QWNrZWQgPiAwKSB7XG4gICAgICB0aGlzLmFja2VkQ291bnQgPSB0aGlzLnRpbGVTdGF0ZXMuZmlsdGVyKChzKSA9PiBzID09PSAnYWNrZWQnKS5sZW5ndGg7XG4gICAgICB0aGlzLnNjb3JlICs9IG5ld2x5QWNrZWQgKiAxMjA7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnYWNrJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdob3AnLCB7IHJhdGU6IDEuMyB9KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5hY2tlZENvdW50ID49IHRoaXMuY3VycmVudExldmVsLnBhY2tldENvdW50KSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ2NvbXBsZXRlJztcbiAgICAgIHRoaXMuc3dhcm1SdW5uaW5nID0gZmFsc2U7XG4gICAgICBjb25zdCBib251cyA9IE1hdGgubWF4KDAsIDMwMCAtIHRoaXMuZHJvcHBlZENvdW50ICogNDApO1xuICAgICAgdGhpcy5zY29yZSArPSBib251cztcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCd3aW4nKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25NaXNzaW9uQ29tcGxldGUodGhpcy5jdXJyZW50TGV2ZWwsIHRoaXMuc2NvcmUsIHRoaXMuZHJvcHBlZENvdW50KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG1hcmtQYWNrZXREcm9wcGVkKHNlcU51bTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gc2VxTnVtIC0gMTtcbiAgICBpZiAodGhpcy50aWxlU3RhdGVzW2lkeF0gPT09ICdhY2tlZCcgfHwgdGhpcy50aWxlU3RhdGVzW2lkeF0gPT09ICdidWZmZXJlZCcpIHJldHVybjtcbiAgICB0aGlzLnRpbGVTdGF0ZXNbaWR4XSA9ICdkcm9wcGVkJztcbiAgICB0aGlzLmRyb3BUaW1lcnNbaWR4XSA9IDEuODtcbiAgICB0aGlzLmRyb3BwZWRDb3VudCsrO1xuICB9XG5cbiAgLyoqXG4gICAqIEJHUCBkeW5hbWljIGhvcCBzZWxlY3RvcjpcbiAgICogQ29tcHV0ZXMgc2hvcnRlc3QtaG9wIGRpc3RhbmNlcyB0byB0YXJnZXRJZCBvbiBoZWFsdGh5IGxpbmtzLCB0aGVuIHNjb3JlcyBvdXRnb2luZyBsaW5rc1xuICAgKiBmYXZvcmluZyBwbGF5ZXItcHJlZmVycmVkIGxpbmtzIEFORCBhdXRvbWF0aWNhbGx5IHNoaWZ0aW5nIGF3YXkgZnJvbSBjb25nZXN0ZWQgbGlua3MhXG4gICAqL1xuICBwcml2YXRlIGNob29zZU5leHRIb3AoXG4gICAgZnJvbUlkOiBzdHJpbmcsXG4gICAgdGFyZ2V0SWQ6IHN0cmluZyxcbiAgICB2aXNpdGVkOiBzdHJpbmdbXSxcbiAgKTogeyBsaW5rOiBMaW5rUnVudGltZTsgbmV4dE5vZGVJZDogc3RyaW5nIH0gfCBudWxsIHtcbiAgICBjb25zdCBkaXN0TWFwID0gdGhpcy5jb21wdXRlSG9wRGlzdGFuY2VzKHRhcmdldElkKTtcbiAgICBjb25zdCBjYW5kaWRhdGVzOiB7IGxpbms6IExpbmtSdW50aW1lOyBuZXh0Tm9kZUlkOiBzdHJpbmc7IGNvc3Q6IG51bWJlciB9W10gPSBbXTtcblxuICAgIGZvciAoY29uc3QgbGluayBvZiB0aGlzLmxpbmtzLnZhbHVlcygpKSB7XG4gICAgICBpZiAobGluay5jdXQpIGNvbnRpbnVlO1xuICAgICAgbGV0IG5leHROb2RlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICAgICAgaWYgKGxpbmsuZGVmLmZyb20gPT09IGZyb21JZCkgbmV4dE5vZGVJZCA9IGxpbmsuZGVmLnRvO1xuICAgICAgZWxzZSBpZiAobGluay5kZWYudG8gPT09IGZyb21JZCkgbmV4dE5vZGVJZCA9IGxpbmsuZGVmLmZyb207XG4gICAgICBpZiAoIW5leHROb2RlSWQgfHwgdmlzaXRlZC5pbmNsdWRlcyhuZXh0Tm9kZUlkKSkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGRpc3RUb0dvYWwgPSBkaXN0TWFwLmdldChuZXh0Tm9kZUlkKTtcbiAgICAgIGlmIChkaXN0VG9Hb2FsID09PSB1bmRlZmluZWQpIGNvbnRpbnVlO1xuXG4gICAgICAvLyBCYXNlIGNvc3QgPSByZW1haW5pbmcgaG9wcyB0byBkZXN0aW5hdGlvblxuICAgICAgbGV0IGNvc3QgPSBkaXN0VG9Hb2FsICogMi4wICsgbGluay5kZWYubGF0ZW5jeSAqIDAuNDtcbiAgICAgIC8vIFBsYXllci1wcmVmZXJyZWQgQkdQIHJvdXRlcyBnZXQgYSBzdHJvbmcgYm9udXMgdW5sZXNzIGhlYXZpbHkgY29uZ2VzdGVkXG4gICAgICBpZiAobGluay5wcmVmZXJyZWQpIHtcbiAgICAgICAgY29zdCAtPSAxLjg1O1xuICAgICAgfVxuICAgICAgLy8gQXV0b21hdGljIGNvbmdlc3Rpb24gYXZvaWRhbmNlIHNoaWZ0cyBwYWNrZXRzIG9udG8gYWx0ZXJuYXRlIGhlYWx0aHkgbGlua3MhXG4gICAgICBjb25zdCB1dGlsID0gbGluay5sb2FkIC8gTWF0aC5tYXgoMSwgbGluay5kZWYuY2FwYWNpdHkpO1xuICAgICAgaWYgKHV0aWwgPj0gMC44NSkge1xuICAgICAgICBjb3N0ICs9IDIuNiAqIHV0aWw7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb3N0ICs9IHV0aWwgKiAwLjc7XG4gICAgICB9XG5cbiAgICAgIGNhbmRpZGF0ZXMucHVzaCh7IGxpbmssIG5leHROb2RlSWQsIGNvc3QgfSk7XG4gICAgfVxuXG4gICAgaWYgKGNhbmRpZGF0ZXMubGVuZ3RoID09PSAwKSByZXR1cm4gbnVsbDtcbiAgICBjYW5kaWRhdGVzLnNvcnQoKGEsIGIpID0+IGEuY29zdCAtIGIuY29zdCk7XG4gICAgcmV0dXJuIHsgbGluazogY2FuZGlkYXRlc1swXS5saW5rLCBuZXh0Tm9kZUlkOiBjYW5kaWRhdGVzWzBdLm5leHROb2RlSWQgfTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUhvcERpc3RhbmNlcyh0YXJnZXRJZDogc3RyaW5nKTogTWFwPHN0cmluZywgbnVtYmVyPiB7XG4gICAgY29uc3QgZGlzdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG4gICAgZGlzdC5zZXQodGFyZ2V0SWQsIDApO1xuICAgIGNvbnN0IHF1ZXVlOiBzdHJpbmdbXSA9IFt0YXJnZXRJZF07XG5cbiAgICB3aGlsZSAocXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgY3VyID0gcXVldWUuc2hpZnQoKSE7XG4gICAgICBjb25zdCBjdXJEID0gZGlzdC5nZXQoY3VyKSE7XG4gICAgICBmb3IgKGNvbnN0IGxpbmsgb2YgdGhpcy5saW5rcy52YWx1ZXMoKSkge1xuICAgICAgICBpZiAobGluay5jdXQpIGNvbnRpbnVlO1xuICAgICAgICBsZXQgbmJyOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgICAgICAgaWYgKGxpbmsuZGVmLmZyb20gPT09IGN1cikgbmJyID0gbGluay5kZWYudG87XG4gICAgICAgIGVsc2UgaWYgKGxpbmsuZGVmLnRvID09PSBjdXIpIG5iciA9IGxpbmsuZGVmLmZyb207XG4gICAgICAgIGlmIChuYnIgJiYgIWRpc3QuaGFzKG5icikpIHtcbiAgICAgICAgICBkaXN0LnNldChuYnIsIGN1ckQgKyAxKTtcbiAgICAgICAgICBxdWV1ZS5wdXNoKG5icik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGRpc3Q7XG4gIH1cblxuICBwcml2YXRlIGdldFBhY2tldFdvcmxkUG9zKHBrdDogQWN0aXZlUGFja2V0KTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBjb25zdCBhID0gdGhpcy5ub2RlVmlzdWFscy5nZXQocGt0LmN1cnJlbnROb2RlSWQpO1xuICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVWaXN1YWxzLmdldChwa3QubmV4dE5vZGVJZCk7XG4gICAgaWYgKCFhIHx8ICFiKSByZXR1cm4geyB4OiAwLCB5OiAwIH07XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IFBoYXNlci5NYXRoLkxpbmVhcihhLngsIGIueCwgcGt0LnByb2dyZXNzKSxcbiAgICAgIHk6IFBoYXNlci5NYXRoLkxpbmVhcihhLnksIGIueSwgcGt0LnByb2dyZXNzKSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEeW5hbWljTGF5ZXJzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5saW5rR3JhcGhpY3MgfHwgIXRoaXMucGFja2V0R3JhcGhpY3MgfHwgIXRoaXMuZnhHcmFwaGljcykgcmV0dXJuO1xuXG4gICAgdGhpcy5saW5rR3JhcGhpY3MuY2xlYXIoKTtcbiAgICB0aGlzLnBhY2tldEdyYXBoaWNzLmNsZWFyKCk7XG4gICAgdGhpcy5meEdyYXBoaWNzLmNsZWFyKCk7XG5cbiAgICAvLyAxLiBEcmF3IGZpYmVyLW9wdGljIGxpbmtzXG4gICAgZm9yIChjb25zdCBsaW5rIG9mIHRoaXMubGlua3MudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLm5vZGVWaXN1YWxzLmdldChsaW5rLmRlZi5mcm9tKTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVWaXN1YWxzLmdldChsaW5rLmRlZi50byk7XG4gICAgICBpZiAoIWEgfHwgIWIpIGNvbnRpbnVlO1xuXG4gICAgICBpZiAobGluay5jdXQpIHtcbiAgICAgICAgLy8gUmVkIGRhc2hlZCBjdXQgY2FibGUgKyBwdWxzaW5nIHdhcm5pbmcgWFxuICAgICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKHRoaXMubGlua0dyYXBoaWNzLCBhLngsIGEueSwgYi54LCBiLnksIDB4ZjQzZjVlLCAzLCAxMCwgOCk7XG4gICAgICAgIGNvbnN0IG14ID0gKGEueCArIGIueCkgLyAyO1xuICAgICAgICBjb25zdCBteSA9IChhLnkgKyBiLnkpIC8gMjtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAxICsgMC4xNiAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA3KTtcbiAgICAgICAgdGhpcy5saW5rR3JhcGhpY3MuZmlsbFN0eWxlKDB4NGMwNTE5LCAwLjk1KTtcbiAgICAgICAgdGhpcy5saW5rR3JhcGhpY3MubGluZVN0eWxlKDIuNSwgMHhmNDNmNWUsIDEpO1xuICAgICAgICB0aGlzLmxpbmtHcmFwaGljcy5maWxsQ2lyY2xlKG14LCBteSwgMTMgKiBwdWxzZSk7XG4gICAgICAgIHRoaXMubGlua0dyYXBoaWNzLnN0cm9rZUNpcmNsZShteCwgbXksIDEzICogcHVsc2UpO1xuICAgICAgICB0aGlzLmxpbmtHcmFwaGljcy5saW5lU3R5bGUoMi41LCAweGZmZTRlNiwgMSk7XG4gICAgICAgIHRoaXMubGlua0dyYXBoaWNzLmxpbmVCZXR3ZWVuKG14IC0gNSwgbXkgLSA1LCBteCArIDUsIG15ICsgNSk7XG4gICAgICAgIHRoaXMubGlua0dyYXBoaWNzLmxpbmVCZXR3ZWVuKG14ICsgNSwgbXkgLSA1LCBteCAtIDUsIG15ICsgNSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB1dGlsID0gbGluay5sb2FkIC8gTWF0aC5tYXgoMSwgbGluay5kZWYuY2FwYWNpdHkpO1xuICAgICAgbGV0IGNvcmVDb2xvciA9IGxpbmsucHJlZmVycmVkID8gMHgyMmQzZWUgOiAweDFlNWM4MDtcbiAgICAgIGxldCBnbG93Q29sb3IgPSBsaW5rLnByZWZlcnJlZCA/IDB4MDZiNmQ0IDogMHgwZTNhNWM7XG4gICAgICBsZXQgd2lkdGggPSBsaW5rLnByZWZlcnJlZCA/IDQuMiA6IDIuNDtcblxuICAgICAgaWYgKHV0aWwgPiAxLjA1KSB7XG4gICAgICAgIGNvcmVDb2xvciA9IDB4ZjQzZjVlO1xuICAgICAgICBnbG93Q29sb3IgPSAweGY0M2Y1ZTtcbiAgICAgICAgd2lkdGggPSA1LjI7XG4gICAgICB9IGVsc2UgaWYgKHV0aWwgPj0gMC43Mikge1xuICAgICAgICBjb3JlQ29sb3IgPSAweGY1OWUwYjtcbiAgICAgICAgZ2xvd0NvbG9yID0gMHhmNTllMGI7XG4gICAgICAgIHdpZHRoID0gNC40O1xuICAgICAgfVxuXG4gICAgICAvLyBPdXRlciBsdW1pbm91cyBhdXJhXG4gICAgICB0aGlzLmxpbmtHcmFwaGljcy5saW5lU3R5bGUod2lkdGggKyA2LCBnbG93Q29sb3IsIGxpbmsucHJlZmVycmVkIHx8IHV0aWwgPj0gMC43MiA/IDAuMjUgOiAwLjEyKTtcbiAgICAgIHRoaXMubGlua0dyYXBoaWNzLmxpbmVCZXR3ZWVuKGEueCwgYS55LCBiLngsIGIueSk7XG4gICAgICAvLyBJbm5lciBmaWJlciBjb3JlXG4gICAgICB0aGlzLmxpbmtHcmFwaGljcy5saW5lU3R5bGUod2lkdGgsIGNvcmVDb2xvciwgbGluay5wcmVmZXJyZWQgPyAwLjk2IDogMC42NSk7XG4gICAgICB0aGlzLmxpbmtHcmFwaGljcy5saW5lQmV0d2VlbihhLngsIGEueSwgYi54LCBiLnkpO1xuXG4gICAgICAvLyBBbmltYXRlZCBsaWdodCBwdWxzZSB0cmF2ZWxpbmcgYWxvbmcgcHJlZmVycmVkIGxpbmtzXG4gICAgICBpZiAobGluay5wcmVmZXJyZWQpIHtcbiAgICAgICAgY29uc3QgdCA9ICh0aGlzLmFuaW1UaW1lICogMC41NSkgJSAxO1xuICAgICAgICBjb25zdCBweCA9IFBoYXNlci5NYXRoLkxpbmVhcihhLngsIGIueCwgdCk7XG4gICAgICAgIGNvbnN0IHB5ID0gUGhhc2VyLk1hdGguTGluZWFyKGEueSwgYi55LCB0KTtcbiAgICAgICAgdGhpcy5saW5rR3JhcGhpY3MuZmlsbFN0eWxlKDB4ZTBmMmZlLCAwLjkpO1xuICAgICAgICB0aGlzLmxpbmtHcmFwaGljcy5maWxsQ2lyY2xlKHB4LCBweSwgMy41KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAyLiBTdWJ0bGUgYnJlYXRoaW5nIGF1cmEgYXJvdW5kIHNvdXJjZSAmIGRlc3Qgbm9kZXNcbiAgICBmb3IgKGNvbnN0IG52IG9mIHRoaXMubm9kZVZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChudi5kZWYucm9sZSAhPT0gJ3JvdXRlcicpIHtcbiAgICAgICAgY29uc3QgcHVsc2VSID0gMzAgKyBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogMy41KSAqIDQ7XG4gICAgICAgIGNvbnN0IGNvbG9yID0gbnYuZGVmLnJvbGUgPT09ICdzb3VyY2UnID8gMHhmNTllMGIgOiAweDM0ZDM5OTtcbiAgICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVTdHlsZSgyLCBjb2xvciwgMC40NSk7XG4gICAgICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VDaXJjbGUobnYueCwgbnYueSwgcHVsc2VSKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLiBEcmF3IGFjdGl2ZSBudW1iZXJlZCBwYWNrZXRzICYgQUNLIHB1bHNlc1xuICAgIGZvciAoY29uc3QgcHYgb2YgdGhpcy5hY3RpdmVQYWNrZXRzKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmdldFBhY2tldFdvcmxkUG9zKHB2LnBhY2tldCk7XG4gICAgICBjb25zdCByID0gcHYucGFja2V0LmlzQWNrID8gMTEgOiAxNDtcbiAgICAgIGNvbnN0IHB1bHNlID0gMSArIDAuMSAqIE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiAxMCArIHB2LnBhY2tldC5zZXFOdW0pO1xuXG4gICAgICAvLyBHbG93IGhhbG9cbiAgICAgIHRoaXMucGFja2V0R3JhcGhpY3MuZmlsbFN0eWxlKHB2LnBhY2tldC5jb2xvciwgMC4yOCk7XG4gICAgICB0aGlzLnBhY2tldEdyYXBoaWNzLmZpbGxDaXJjbGUocG9zLngsIHBvcy55LCAociArIDYpICogcHVsc2UpO1xuICAgICAgLy8gU29saWQgbHVtaW5vdXMgYm9keVxuICAgICAgdGhpcy5wYWNrZXRHcmFwaGljcy5maWxsU3R5bGUocHYucGFja2V0LmNvbG9yLCAwLjk4KTtcbiAgICAgIHRoaXMucGFja2V0R3JhcGhpY3MubGluZVN0eWxlKDIsIDB4ZmZmZmZmLCAwLjkpO1xuICAgICAgdGhpcy5wYWNrZXRHcmFwaGljcy5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgcik7XG4gICAgICB0aGlzLnBhY2tldEdyYXBoaWNzLnN0cm9rZUNpcmNsZShwb3MueCwgcG9zLnksIHIpO1xuXG4gICAgICBwdi5iYWRnZS5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpO1xuICAgIH1cblxuICAgIC8vIDQuIERyYXcgcmlwcGxlcyAmIHNwYXJrc1xuICAgIGZvciAoY29uc3QgcnAgb2YgdGhpcy5yaXBwbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHJwLmxpZmUgLyBycC5tYXhMaWZlKTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5saW5lU3R5bGUoMi41LCBycC5jb2xvciwgYWxwaGEgKiAwLjg1KTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VDaXJjbGUocnAueCwgcnAueSwgcnAucmFkaXVzKTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBzcCBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBzcC5saWZlIC8gc3AubWF4TGlmZSk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MuZmlsbFN0eWxlKHNwLmNvbG9yLCBhbHBoYSk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MuZmlsbENpcmNsZShzcC54LCBzcC55LCBzcC5yYWRpdXMgKiBhbHBoYSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGFzaGVkTGluZShcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgeDE6IG51bWJlcixcbiAgICB5MTogbnVtYmVyLFxuICAgIHgyOiBudW1iZXIsXG4gICAgeTI6IG51bWJlcixcbiAgICBjb2xvcjogbnVtYmVyLFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICAgZGFzaExlbjogbnVtYmVyLFxuICAgIGdhcExlbjogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih4MSwgeTEsIHgyLCB5Mik7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKGRpc3QgLyAoZGFzaExlbiArIGdhcExlbikpKTtcbiAgICBjb25zdCBkeCA9ICh4MiAtIHgxKSAvIGRpc3Q7XG4gICAgY29uc3QgZHkgPSAoeTIgLSB5MSkgLyBkaXN0O1xuICAgIGcubGluZVN0eWxlKHdpZHRoLCBjb2xvciwgMC45KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCBzdGFydCA9IGkgKiAoZGFzaExlbiArIGdhcExlbik7XG4gICAgICBjb25zdCBlbmQgPSBNYXRoLm1pbihkaXN0LCBzdGFydCArIGRhc2hMZW4pO1xuICAgICAgaWYgKGVuZCA+IHN0YXJ0KSB7XG4gICAgICAgIGcubGluZUJldHdlZW4oeDEgKyBkeCAqIHN0YXJ0LCB5MSArIGR5ICogc3RhcnQsIHgxICsgZHggKiBlbmQsIHkxICsgZHkgKiBlbmQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25SaXBwbGUoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIG1heFJhZGl1czogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yaXBwbGVzLnB1c2goeyB4LCB5LCByYWRpdXM6IDEwLCBtYXhSYWRpdXMsIGxpZmU6IDAuNDUsIG1heExpZmU6IDAuNDUsIGNvbG9yIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyBNYXRoLnJhbmRvbSgpICogMC40O1xuICAgICAgY29uc3Qgc3BlZWQgPSA0NSArIE1hdGgucmFuZG9tKCkgKiA5MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgbGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjI1LFxuICAgICAgICBtYXhMaWZlOiAwLjcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICByYWRpdXM6IDMgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVFZmZlY3RzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5yaXBwbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBycCA9IHRoaXMucmlwcGxlc1tpXTtcbiAgICAgIHJwLmxpZmUgLT0gZHQ7XG4gICAgICBycC5yYWRpdXMgPSBQaGFzZXIuTWF0aC5MaW5lYXIocnAubWF4UmFkaXVzLCAxMCwgTWF0aC5tYXgoMCwgcnAubGlmZSAvIHJwLm1heExpZmUpKTtcbiAgICAgIGlmIChycC5saWZlIDw9IDApIHRoaXMucmlwcGxlcy5zcGxpY2UoaSwgMSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHNwLmxpZmUgLT0gZHQ7XG4gICAgICBzcC54ICs9IHNwLnZ4ICogZHQ7XG4gICAgICBzcC55ICs9IHNwLnZ5ICogZHQ7XG4gICAgICBzcC52eCAqPSAwLjk0O1xuICAgICAgc3AudnkgKj0gMC45NDtcbiAgICAgIGlmIChzcC5saWZlIDw9IDApIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyUGFja2V0cygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHB2IG9mIHRoaXMuYWN0aXZlUGFja2V0cykge1xuICAgICAgcHYuYmFkZ2UuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmFjdGl2ZVBhY2tldHMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q29uZ2VzdGlvblN0YXR1cygpOiAnY2xlYXInIHwgJ2J1c3knIHwgJ2hpZ2gnIHtcbiAgICBsZXQgbWF4VXRpbCA9IDA7XG4gICAgZm9yIChjb25zdCBsaW5rIG9mIHRoaXMubGlua3MudmFsdWVzKCkpIHtcbiAgICAgIGlmIChsaW5rLmN1dCkgY29udGludWU7XG4gICAgICBtYXhVdGlsID0gTWF0aC5tYXgobWF4VXRpbCwgbGluay5sb2FkIC8gTWF0aC5tYXgoMSwgbGluay5kZWYuY2FwYWNpdHkpKTtcbiAgICB9XG4gICAgaWYgKG1heFV0aWwgPiAxLjApIHJldHVybiAnaGlnaCc7XG4gICAgaWYgKG1heFV0aWwgPj0gMC43KSByZXR1cm4gJ2J1c3knO1xuICAgIHJldHVybiAnY2xlYXInO1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uU3RhdGVDaGFuZ2UoXG4gICAgICB0aGlzLmdldFJ1bnRpbWVTdGF0ZSgpLFxuICAgICAgWy4uLnRoaXMudGlsZVN0YXRlc10sXG4gICAgICB0aGlzLmdldENvbmdlc3Rpb25TdGF0dXMoKSxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2ludFRvU2VnbWVudERpc3RhbmNlKFxuICAgIHB4OiBudW1iZXIsXG4gICAgcHk6IG51bWJlcixcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICApOiBudW1iZXIge1xuICAgIGNvbnN0IGR4ID0geDIgLSB4MTtcbiAgICBjb25zdCBkeSA9IHkyIC0geTE7XG4gICAgY29uc3QgbGVuU3EgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICBpZiAobGVuU3EgPT09IDApIHJldHVybiBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHB4LCBweSwgeDEsIHkxKTtcbiAgICBsZXQgdCA9ICgocHggLSB4MSkgKiBkeCArIChweSAtIHkxKSAqIGR5KSAvIGxlblNxO1xuICAgIHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCB0KSk7XG4gICAgcmV0dXJuIFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocHgsIHB5LCB4MSArIHQgKiBkeCwgeTEgKyB0ICogZHkpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ29uY2VwdENhcmQsIENvbmNlcHRJZCwgTGV2ZWxDb25maWcgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkNFUFRfQ0FSRFM6IFJlY29yZDxDb25jZXB0SWQsIENvbmNlcHRDYXJkPiA9IHtcbiAgd2VsY29tZToge1xuICAgIGlkOiAnd2VsY29tZScsXG4gICAgdGFnOiAnU1RFUCAxIE9GIDMgXHUyMDIyIFBBQ0tFVCBTTElDSU5HJyxcbiAgICB0aXRsZTogJ0hvdyB0aGUgSW50ZXJuZXQgU2VuZHMgYSBQaG90bycsXG4gICAgYm9keTpcbiAgICAgICdJbnN0ZWFkIG9mIHNlbmRpbmcgYSB3aG9sZSBwaG90byBpbiBvbmUgZ2lhbnQgcGllY2UsIHlvdXIgY29tcHV0ZXIgc2xpY2VzIGl0IGludG8gc21hbGwgbnVtYmVyZWQgSVAgcGFja2V0cyAoIzEsICMyLCAjMy4uLikuIEVhY2ggcGFja2V0IHRyYXZlbHMgYWNyb3NzIGdsb2JhbCByb3V0ZXJzIGFuZCBnZXRzIHN0aXRjaGVkIGJhY2sgdG9nZXRoZXIgYXQgdGhlIGRlc3RpbmF0aW9uIScsXG4gICAgdGFrZWF3YXk6XG4gICAgICAnUGxhaW4tRW5nbGlzaCBUaXA6IFRoaW5rIG9mIHBhY2tldHMgbGlrZSBudW1iZXJlZCBwb3N0Y2FyZHMgZnJvbSBvbmUgYmlnIHB1enpsZS4gRXZlbiBpZiB0aGV5IHRha2UgZGlmZmVyZW50IHJvYWRzIG9yIGFycml2ZSBvdXQgb2Ygb3JkZXIsIHRoZSByZWNlaXZlciBwdXRzIHRoZW0gYmFjayBpbiBvcmRlciEnLFxuICAgIG5leHRMYWJlbDogJ05FWFQ6IEROUyBMT09LVVAnLFxuICB9LFxuICBkbnM6IHtcbiAgICBpZDogJ2RucycsXG4gICAgdGFnOiAnU1RFUCAyIE9GIDMgXHUyMDIyIERPTUFJTiBOQU1FIFNZU1RFTScsXG4gICAgdGl0bGU6ICdETlM6IFRoZSBJbnRlcm5ldFx1MjAxOXMgUGhvbmVib29rJyxcbiAgICBib2R5OlxuICAgICAgJ0h1bWFucyByZW1lbWJlciBuYW1lcyBsaWtlIG9jZWFuLWNhbS5vcmcsIGJ1dCBpbnRlcm5ldCByb3V0ZXJzIG9ubHkgcmVhZCBudW1lcmljIElQIGFkZHJlc3NlcyBsaWtlIDE5OC41MS4xMDAuNDIuIEJlZm9yZSBzZW5kaW5nIHBhY2tldHMsIHlvdXIgZGV2aWNlIGFza3MgYSBETlMgc2VydmVyIHRvIHRyYW5zbGF0ZSB0aGUgbmFtZSBpbnRvIGFuIElQIGFkZHJlc3MuJyxcbiAgICB0YWtlYXdheTpcbiAgICAgICdSZWFsLVdvcmxkIExpbms6IEV2ZXJ5IHRpbWUgeW91IG9wZW4gYSB3ZWJzaXRlLCBETlMgbG9va3MgdXAgaXRzIElQIGFkZHJlc3MgaW4gbWlsbGlzZWNvbmRzIHNvIHlvdXIgcGFja2V0cyBrbm93IHdoZXJlIHRvIGdvLicsXG4gICAgbmV4dExhYmVsOiAnTkVYVDogU1RFRVIgJiBTRU5EJyxcbiAgfSxcbiAgcm91dGluZzoge1xuICAgIGlkOiAncm91dGluZycsXG4gICAgdGFnOiAnU1RFUCAzIE9GIDMgXHUyMDIyIE1FU0ggUk9VVElORycsXG4gICAgdGl0bGU6ICdTdGVlciBQYWNrZXRzIEFjcm9zcyBSb3V0ZXJzJyxcbiAgICBib2R5OlxuICAgICAgJ1RhcCBvciBjbGljayBhbnkgZ2xvd2luZyBmaWJlci1vcHRpYyBjYWJsZSAob3Igcm91dGVyKSB0byBzd2l0Y2ggeW91ciBwcmVmZXJyZWQgcm91dGUuIFBhY2tldHMgaG9wIHJvdXRlci10by1yb3V0ZXIgYW5kIGF1dG9tYXRpY2FsbHkgc2hpZnQgdG8gYmFja3VwIHBhdGhzIGlmIGEgY2FibGUgZ2V0cyBjcm93ZGVkIG9yIGJyZWFrcyEnLFxuICAgIHRha2Vhd2F5OlxuICAgICAgJ1lvdXIgR29hbDogUmVzb2x2ZSB0aGUgRE5TIG5hbWUsIGtlZXAgbGlua3MgZ3JlZW4vY3lhbiwgYW5kIHdhdGNoIGV2ZXJ5IHBob3RvIHRpbGUgbGlnaHQgdXAgYXMgVENQIGFja25vd2xlZGdtZW50cyAoQUNLcykgcmV0dXJuIScsXG4gICAgbmV4dExhYmVsOiAnU1RBUlQgTUlTU0lPTiAxJyxcbiAgfSxcbiAgY2FibGVfY3V0OiB7XG4gICAgaWQ6ICdjYWJsZV9jdXQnLFxuICAgIHRhZzogJ05FVFdPUksgQUxFUlQgXHUyMDIyIEJHUCBSRVJPVVRJTkcnLFxuICAgIHRpdGxlOiAnVW5kZXJzZWEgQ2FibGUgQ3V0IScsXG4gICAgYm9keTpcbiAgICAgICdBIHNoaXAgYW5jaG9yIGp1c3Qgc2V2ZXJlZCBhIG1ham9yIHVuZGVyc2VhIGZpYmVyLW9wdGljIGNhYmxlISBSZWFsIGludGVybmV0IHJvdXRlcnMgdXNlIEJHUCAoQm9yZGVyIEdhdGV3YXkgUHJvdG9jb2wpIHRvIGFubm91bmNlIG91dGFnZXMgYW5kIGF1dG9tYXRpY2FsbHkgc3RlZXIgdHJhZmZpYyBhcm91bmQgYnJva2VuIGxpbmtzLicsXG4gICAgdGFrZWF3YXk6XG4gICAgICAnV2hhdCBUbyBEbzogVGFwIGFsdGVybmF0ZSBoZWFsdGh5IGNhYmxlcyAobGlrZSBSZXlramF2aWsgb3IgTWFkcmlkKSB0byBicmlnaHRlbiBhIGNsZWFuIGRldG91ciBwYXRoLiBEcm9wcGVkIHBhY2tldHMgd2lsbCByZXRyeSBhZnRlciBhIGJyaWVmIFRDUCB0aW1lb3V0IScsXG4gICAgbmV4dExhYmVsOiAnUkVST1VURSBUUkFGRklDJyxcbiAgfSxcbiAgdGNwX3dpbmRvdzoge1xuICAgIGlkOiAndGNwX3dpbmRvdycsXG4gICAgdGFnOiAnQ09OR0VTVElPTiBDT05UUk9MIFx1MjAyMiBUQ1AgV0lORE9XJyxcbiAgICB0aXRsZTogJ1ByZXZlbnQgQ29uZ2VzdGlvbiBDb2xsYXBzZScsXG4gICAgYm9keTpcbiAgICAgICdUaGUgVENQIFdpbmRvdyBzZXRzIGhvdyBtYW55IHBhY2tldHMgY2FuIGZseSB0aHJvdWdoIHRoZSBpbnRlcm5ldCBhdCBvbmNlLiBTZW5kaW5nIHRvbyBtYW55IHBhY2tldHMgaW50byBhIG5hcnJvdyBjYWJsZSBjYXVzZXMgdHJhZmZpYyBqYW1zIChyZWQgbGlua3MpIGFuZCBkcm9wcGVkIHBhY2tldHMhJyxcbiAgICB0YWtlYXdheTpcbiAgICAgICdQcm8gU3RyYXRlZ3k6IExvd2VyIHRoZSBUQ1AgV2luZG93ICgyXHUyMDEzNCkgd2hlbiBsaW5rcyB0dXJuIGFtYmVyL3JlZCwgb3IgYWN0aXZhdGUgbXVsdGlwbGUgcGFyYWxsZWwgcm91dGVzIHRvIHNwcmVhZCB0aGUgc3dhcm0gc2FmZWx5LicsXG4gICAgbmV4dExhYmVsOiAnQkVHSU4gUkVMQVknLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIGNvZGU6ICdNSVNTSU9OIDAxJyxcbiAgICB0aXRsZTogJ0NvcmFsIFJlZWYgTGl2ZSBGZWVkJyxcbiAgICBzaG9ydE5hbWU6ICcxLiBSZWVmIEZlZWQnLFxuICAgIGRvbWFpbjogJ29jZWFuLWNhbS5vcmcnLFxuICAgIGlwOiAnMTk4LjUxLjEwMC40MicsXG4gICAgZG5zSGludDogJ0NsdWU6IExvb2sgZm9yIHRoZSAub3JnIE1hcmluZSBPYnNlcnZhdG9yeSByZWNvcmQgbWF0Y2hpbmcgb2NlYW4tY2FtLm9yZy4nLFxuICAgIGRuc09wdGlvbnM6IFtcbiAgICAgIHsgaXA6ICcxOTguNTEuMTAwLjQyJywgZG9tYWluOiAnb2NlYW4tY2FtLm9yZycsIG9yZzogJ1BhY2lmaWMgTWFyaW5lIFJlZWYgQ2FtICgub3JnKScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgeyBpcDogJzE5OC41MS4xMDAuMTknLCBkb21haW46ICdvY2Vhbi1tYXBzLm5ldCcsIG9yZzogJ05hdXRpY2FsIENoYXJ0IE5ldHdvcmsgKC5uZXQpJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgeyBpcDogJzIwMy4wLjExMy43NycsIGRvbWFpbjogJ2NvcmFsLXNob3AuY29tJywgb3JnOiAnU291dmVuaXIgU3RvcmVmcm9udCAoLmNvbSknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICB7IGlwOiAnMTkyLjAuMi42NCcsIGRvbWFpbjogJ3dlYXRoZXItYnVveS5nb3YnLCBvcmc6ICdDb2FzdCBXZWF0aGVyIFNlbnNvciAoLmdvdiknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBwaG90b0tleTogJ3Bob3RvX3JlZWYnLFxuICAgIHBob3RvUGF0aDogJ2Fzc2V0cy9waG90b3MvY29yYWxfcmVlZi5wbmcnLFxuICAgIHBob3RvVGl0bGU6ICdDb3JhbCBSZWVmIENhbSAoNiBQYWNrZXRzKScsXG4gICAgZ3JpZENvbHM6IDMsXG4gICAgZ3JpZFJvd3M6IDIsXG4gICAgcGFja2V0Q291bnQ6IDYsXG4gICAgZGVmYXVsdFRjcFdpbmRvdzogMyxcbiAgICBiYWNrZ3JvdW5kVHJhZmZpY1JhdGU6IDAuMTUsXG4gICAgbm9kZXM6IFtcbiAgICAgIHsgaWQ6ICdzZicsIGxhYmVsOiAnU2FuIEZyYW5jaXNjbycsIHJvbGU6ICdzb3VyY2UnLCBueDogMC4xMiwgbnk6IDAuNDQgfSxcbiAgICAgIHsgaWQ6ICdjaGknLCBsYWJlbDogJ0NoaWNhZ28nLCByb2xlOiAncm91dGVyJywgbng6IDAuMzAsIG55OiAwLjMyIH0sXG4gICAgICB7IGlkOiAnbWlhJywgbGFiZWw6ICdNaWFtaScsIHJvbGU6ICdyb3V0ZXInLCBueDogMC4zMywgbnk6IDAuNjAgfSxcbiAgICAgIHsgaWQ6ICdyZWsnLCBsYWJlbDogJ1JleWtqYXZpaycsIHJvbGU6ICdyb3V0ZXInLCBueDogMC41Niwgbnk6IDAuMjQgfSxcbiAgICAgIHsgaWQ6ICdsb24nLCBsYWJlbDogJ0xvbmRvbicsIHJvbGU6ICdyb3V0ZXInLCBueDogMC42NCwgbnk6IDAuNDggfSxcbiAgICAgIHsgaWQ6ICdsaXMnLCBsYWJlbDogJ0xpc2JvbiBMYWInLCByb2xlOiAnZGVzdCcsIG54OiAwLjg1LCBueTogMC41MCB9LFxuICAgIF0sXG4gICAgbGlua3M6IFtcbiAgICAgIHsgaWQ6ICdzZi1jaGknLCBmcm9tOiAnc2YnLCB0bzogJ2NoaScsIGNhcGFjaXR5OiA0LCBsYXRlbmN5OiAxLjAsIGRlZmF1bHRQcmVmZXJyZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdzZi1taWEnLCBmcm9tOiAnc2YnLCB0bzogJ21pYScsIGNhcGFjaXR5OiA0LCBsYXRlbmN5OiAxLjE1IH0sXG4gICAgICB7IGlkOiAnY2hpLXJlaycsIGZyb206ICdjaGknLCB0bzogJ3JlaycsIGNhcGFjaXR5OiA0LCBsYXRlbmN5OiAxLjE1LCBkZWZhdWx0UHJlZmVycmVkOiB0cnVlLCBpc1VuZGVyc2VhOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnY2hpLWxvbicsIGZyb206ICdjaGknLCB0bzogJ2xvbicsIGNhcGFjaXR5OiA0LCBsYXRlbmN5OiAxLjEsIGlzVW5kZXJzZWE6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdtaWEtbG9uJywgZnJvbTogJ21pYScsIHRvOiAnbG9uJywgY2FwYWNpdHk6IDQsIGxhdGVuY3k6IDEuMiwgaXNVbmRlcnNlYTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3Jlay1saXMnLCBmcm9tOiAncmVrJywgdG86ICdsaXMnLCBjYXBhY2l0eTogNCwgbGF0ZW5jeTogMS4xNSwgZGVmYXVsdFByZWZlcnJlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2xvbi1saXMnLCBmcm9tOiAnbG9uJywgdG86ICdsaXMnLCBjYXBhY2l0eTogNSwgbGF0ZW5jeTogMC45IH0sXG4gICAgXSxcbiAgICBjYWJsZUN1dHM6IFtdLFxuICAgIHdpblRha2Vhd2F5OlxuICAgICAgJ01pc3Npb24gMSBDb21wbGV0ZSEgWW91IHJlc29sdmVkIGEgZG9tYWluIHdpdGggRE5TLCBzZW50IDYgbnVtYmVyZWQgSVAgcGFja2V0cyBhY3Jvc3MgZ2xvYmFsIHJvdXRlcnMsIGFuZCByZWFzc2VtYmxlZCB0aGUgcmVlZiBwaG90byB3aXRoIFRDUCBBQ0tzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBjb2RlOiAnTUlTU0lPTiAwMicsXG4gICAgdGl0bGU6ICdBdXJvcmEgT2JzZXJ2YXRvcnkgVXBsaW5rJyxcbiAgICBzaG9ydE5hbWU6ICcyLiBDYWJsZSBDdXQnLFxuICAgIGRvbWFpbjogJ3NreS13YXRjaC5lZHUnLFxuICAgIGlwOiAnMjAzLjAuMTEzLjg4JyxcbiAgICBkbnNIaW50OiAnQ2x1ZTogVW5pdmVyc2l0eSBvYnNlcnZhdG9yaWVzIHVzZSB0aGUgLmVkdSB0b3AtbGV2ZWwgZG9tYWluLicsXG4gICAgZG5zT3B0aW9uczogW1xuICAgICAgeyBpcDogJzIwMy4wLjExMy4xNCcsIGRvbWFpbjogJ3NreS1uZXdzLmNvbScsIG9yZzogJ0RhaWx5IEJyb2FkY2FzdCBOZXdzICguY29tKScsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgIHsgaXA6ICcyMDMuMC4xMTMuODgnLCBkb21haW46ICdza3ktd2F0Y2guZWR1Jywgb3JnOiAnQWxwaW5lIEFzdHJvbm9teSBJbnN0aXR1dGUgKC5lZHUpJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICB7IGlwOiAnMTk4LjUxLjEwMC45MScsIGRvbWFpbjogJ2F1cm9yYS1hcnQub3JnJywgb3JnOiAnTm9ydGhlcm4gTGlnaHRzIEdhbGxlcnkgKC5vcmcpJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgeyBpcDogJzE5Mi4wLjIuMTInLCBkb21haW46ICdzdGFyLWxpbmsubmV0Jywgb3JnOiAnUmVnaW9uYWwgSVNQIEJhY2tib25lICgubmV0KScsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICBdLFxuICAgIHBob3RvS2V5OiAncGhvdG9fb2JzZXJ2YXRvcnknLFxuICAgIHBob3RvUGF0aDogJ2Fzc2V0cy9waG90b3MvYWxwaW5lX29ic2VydmF0b3J5LnBuZycsXG4gICAgcGhvdG9UaXRsZTogJ0F1cm9yYSBEb21lICg5IFBhY2tldHMpJyxcbiAgICBncmlkQ29sczogMyxcbiAgICBncmlkUm93czogMyxcbiAgICBwYWNrZXRDb3VudDogOSxcbiAgICBkZWZhdWx0VGNwV2luZG93OiAzLFxuICAgIGJhY2tncm91bmRUcmFmZmljUmF0ZTogMC4zNSxcbiAgICBub2RlczogW1xuICAgICAgeyBpZDogJ2RlbicsIGxhYmVsOiAnRGVudmVyJywgcm9sZTogJ3NvdXJjZScsIG54OiAwLjEwLCBueTogMC40NiB9LFxuICAgICAgeyBpZDogJ3RvcicsIGxhYmVsOiAnVG9yb250bycsIHJvbGU6ICdyb3V0ZXInLCBueDogMC4yNywgbnk6IDAuMjggfSxcbiAgICAgIHsgaWQ6ICdueWMnLCBsYWJlbDogJ05ldyBZb3JrJywgcm9sZTogJ3JvdXRlcicsIG54OiAwLjI5LCBueTogMC41NiB9LFxuICAgICAgeyBpZDogJ3JlaycsIGxhYmVsOiAnUmV5a2phdmlrJywgcm9sZTogJ3JvdXRlcicsIG54OiAwLjUyLCBueTogMC4yMCB9LFxuICAgICAgeyBpZDogJ2xvbicsIGxhYmVsOiAnTG9uZG9uJywgcm9sZTogJ3JvdXRlcicsIG54OiAwLjU3LCBueTogMC40OCB9LFxuICAgICAgeyBpZDogJ21hZCcsIGxhYmVsOiAnTWFkcmlkJywgcm9sZTogJ3JvdXRlcicsIG54OiAwLjU0LCBueTogMC43MiB9LFxuICAgICAgeyBpZDogJ2NhaScsIGxhYmVsOiAnQ2Fpcm8nLCByb2xlOiAncm91dGVyJywgbng6IDAuNzQsIG55OiAwLjcyIH0sXG4gICAgICB7IGlkOiAnenVyJywgbGFiZWw6ICdadXJpY2ggRG9tZScsIHJvbGU6ICdkZXN0Jywgbng6IDAuODcsIG55OiAwLjQyIH0sXG4gICAgXSxcbiAgICBsaW5rczogW1xuICAgICAgeyBpZDogJ2Rlbi10b3InLCBmcm9tOiAnZGVuJywgdG86ICd0b3InLCBjYXBhY2l0eTogNCwgbGF0ZW5jeTogMS4wIH0sXG4gICAgICB7IGlkOiAnZGVuLW55YycsIGZyb206ICdkZW4nLCB0bzogJ255YycsIGNhcGFjaXR5OiA0LCBsYXRlbmN5OiAwLjk1LCBkZWZhdWx0UHJlZmVycmVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAndG9yLXJlaycsIGZyb206ICd0b3InLCB0bzogJ3JlaycsIGNhcGFjaXR5OiA0LCBsYXRlbmN5OiAxLjEsIGlzVW5kZXJzZWE6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdueWMtbG9uJywgZnJvbTogJ255YycsIHRvOiAnbG9uJywgY2FwYWNpdHk6IDQsIGxhdGVuY3k6IDEuMCwgZGVmYXVsdFByZWZlcnJlZDogdHJ1ZSwgaXNVbmRlcnNlYTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ255Yy1tYWQnLCBmcm9tOiAnbnljJywgdG86ICdtYWQnLCBjYXBhY2l0eTogNCwgbGF0ZW5jeTogMS4xNSwgaXNVbmRlcnNlYTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3Jlay16dXInLCBmcm9tOiAncmVrJywgdG86ICd6dXInLCBjYXBhY2l0eTogNCwgbGF0ZW5jeTogMS4xNSB9LFxuICAgICAgeyBpZDogJ2xvbi16dXInLCBmcm9tOiAnbG9uJywgdG86ICd6dXInLCBjYXBhY2l0eTogNCwgbGF0ZW5jeTogMC45LCBkZWZhdWx0UHJlZmVycmVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbWFkLXp1cicsIGZyb206ICdtYWQnLCB0bzogJ3p1cicsIGNhcGFjaXR5OiAzLCBsYXRlbmN5OiAxLjAgfSxcbiAgICAgIHsgaWQ6ICdtYWQtY2FpJywgZnJvbTogJ21hZCcsIHRvOiAnY2FpJywgY2FwYWNpdHk6IDQsIGxhdGVuY3k6IDAuOSB9LFxuICAgICAgeyBpZDogJ2NhaS16dXInLCBmcm9tOiAnY2FpJywgdG86ICd6dXInLCBjYXBhY2l0eTogNCwgbGF0ZW5jeTogMS4wNSB9LFxuICAgIF0sXG4gICAgY2FibGVDdXRzOiBbXG4gICAgICB7XG4gICAgICAgIGxpbmtJZDogJ255Yy1sb24nLFxuICAgICAgICB0cmlnZ2VyQWZ0ZXJTZWM6IDIuOCxcbiAgICAgICAgdHJpZ2dlckFmdGVyQWNrZWQ6IDEsXG4gICAgICAgIGhlYWRsaW5lOiAnVU5ERVJTRUEgQ0FCTEUgQ1VUOiBOZXcgWW9yayBcdTIxOTQgTG9uZG9uIScsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQkdQIGRldG91ciBuZWVkZWQhIEFjdGl2YXRlIFJleWtqYXZpayBvciBNYWRyaWQgaG9wcyB0byByb3V0ZSBhcm91bmQgdGhlIGN1dC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHdpblRha2Vhd2F5OlxuICAgICAgJ0JHUCBSZXNpbGllbmNlIE1hc3RlcmVkISBXaGVuIHRoZSBtYWluIEF0bGFudGljIGNhYmxlIHNuYXBwZWQsIHlvdSByZXJvdXRlZCBwYWNrZXRzIHRocm91Z2ggaGVhbHRoeSBtZXNoIGhvcHMgYW5kIFRDUCByZXRyYW5zbWl0dGVkIGFueSBsb3N0IHBpZWNlcy4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgY29kZTogJ01JU1NJT04gMDMnLFxuICAgIHRpdGxlOiAnTWFycyBSb3ZlciBEZWVwLVNwYWNlIFJlbGF5JyxcbiAgICBzaG9ydE5hbWU6ICczLiBDb25nZXN0aW9uJyxcbiAgICBkb21haW46ICdyb3Zlci1mZWVkLmdvdicsXG4gICAgaXA6ICcxOTIuMC4yLjE1MCcsXG4gICAgZG5zSGludDogJ0NsdWU6IFNwYWNlIGFnZW5jeSBncm91bmQgc3RhdGlvbnMgdXNlIHRoZSAuZ292IHRvcC1sZXZlbCBkb21haW4uJyxcbiAgICBkbnNPcHRpb25zOiBbXG4gICAgICB7IGlwOiAnMTk4LjUxLjEwMC4xNScsIGRvbWFpbjogJ21hcnMtZ2FtZS5jb20nLCBvcmc6ICdBcmNhZGUgU3BhY2UgU2ltICguY29tKScsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgIHsgaXA6ICcyMDMuMC4xMTMuNTAnLCBkb21haW46ICdyb3Zlci1jbHViLmVkdScsIG9yZzogJ1JvYm90aWNzIENsdWIgUG9ydGFsICguZWR1KScsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgIHsgaXA6ICcxOTIuMC4yLjE1MCcsIGRvbWFpbjogJ3JvdmVyLWZlZWQuZ292Jywgb3JnOiAnRGVlcCBTcGFjZSBBbnRlbm5hIE5ldHdvcmsgKC5nb3YpJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICB7IGlwOiAnMTkyLjAuMi45OScsIGRvbWFpbjogJ3JlZC1wbGFuZXQub3JnJywgb3JnOiAnUGxhbmV0YXJ5IFNvY2lldHkgQmxvZyAoLm9yZyknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgXSxcbiAgICBwaG90b0tleTogJ3Bob3RvX21hcnMnLFxuICAgIHBob3RvUGF0aDogJ2Fzc2V0cy9waG90b3MvbWFyc19yb3Zlci5wbmcnLFxuICAgIHBob3RvVGl0bGU6ICdNYXJzIFJvdmVyIFBob3RvICg5IFBhY2tldHMpJyxcbiAgICBncmlkQ29sczogMyxcbiAgICBncmlkUm93czogMyxcbiAgICBwYWNrZXRDb3VudDogOSxcbiAgICBkZWZhdWx0VGNwV2luZG93OiA2LCAvLyBJbnRlbnRpb25hbGx5IGhpZ2ggc28gcGxheWVyIHNlZXMgY29uZ2VzdGlvbiBhbmQgdHVuZXMgaXQgZG93biFcbiAgICBiYWNrZ3JvdW5kVHJhZmZpY1JhdGU6IDAuODUsXG4gICAgbm9kZXM6IFtcbiAgICAgIHsgaWQ6ICdjYW4nLCBsYWJlbDogJ0NhbmJlcnJhIERpc2gnLCByb2xlOiAnc291cmNlJywgbng6IDAuMTAsIG55OiAwLjY0IH0sXG4gICAgICB7IGlkOiAnc2luJywgbGFiZWw6ICdTaW5nYXBvcmUnLCByb2xlOiAncm91dGVyJywgbng6IDAuMjUsIG55OiAwLjQ0IH0sXG4gICAgICB7IGlkOiAndG9rJywgbGFiZWw6ICdUb2t5bycsIHJvbGU6ICdyb3V0ZXInLCBueDogMC4zMCwgbnk6IDAuMjQgfSxcbiAgICAgIHsgaWQ6ICdob24nLCBsYWJlbDogJ0hvbm9sdWx1Jywgcm9sZTogJ3JvdXRlcicsIG54OiAwLjU0LCBueTogMC4zMCB9LFxuICAgICAgeyBpZDogJ211bScsIGxhYmVsOiAnTXVtYmFpJywgcm9sZTogJ3JvdXRlcicsIG54OiAwLjQ0LCBueTogMC42MiB9LFxuICAgICAgeyBpZDogJ2ZyYScsIGxhYmVsOiAnRnJhbmtmdXJ0Jywgcm9sZTogJ3JvdXRlcicsIG54OiAwLjYzLCBueTogMC41MiB9LFxuICAgICAgeyBpZDogJ3NhbycsIGxhYmVsOiAnU2FvIFBhdWxvJywgcm9sZTogJ3JvdXRlcicsIG54OiAwLjY4LCBueTogMC43NCB9LFxuICAgICAgeyBpZDogJ255YycsIGxhYmVsOiAnTmV3IFlvcmsnLCByb2xlOiAncm91dGVyJywgbng6IDAuNzYsIG55OiAwLjMyIH0sXG4gICAgICB7IGlkOiAnaG91JywgbGFiZWw6ICdIb3VzdG9uIE5BU0EnLCByb2xlOiAnZGVzdCcsIG54OiAwLjg5LCBueTogMC41MiB9LFxuICAgIF0sXG4gICAgbGlua3M6IFtcbiAgICAgIHsgaWQ6ICdjYW4tdG9rJywgZnJvbTogJ2NhbicsIHRvOiAndG9rJywgY2FwYWNpdHk6IDMsIGxhdGVuY3k6IDEuMDUsIGRlZmF1bHRQcmVmZXJyZWQ6IHRydWUsIGlzVW5kZXJzZWE6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdjYW4tc2luJywgZnJvbTogJ2NhbicsIHRvOiAnc2luJywgY2FwYWNpdHk6IDMsIGxhdGVuY3k6IDAuOTUgfSxcbiAgICAgIHsgaWQ6ICd0b2staG9uJywgZnJvbTogJ3RvaycsIHRvOiAnaG9uJywgY2FwYWNpdHk6IDIsIGxhdGVuY3k6IDEuMCwgZGVmYXVsdFByZWZlcnJlZDogdHJ1ZSwgaXNVbmRlcnNlYTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3Npbi1tdW0nLCBmcm9tOiAnc2luJywgdG86ICdtdW0nLCBjYXBhY2l0eTogMywgbGF0ZW5jeTogMC45NSB9LFxuICAgICAgeyBpZDogJ3Npbi1ob24nLCBmcm9tOiAnc2luJywgdG86ICdob24nLCBjYXBhY2l0eTogMywgbGF0ZW5jeTogMS4yLCBpc1VuZGVyc2VhOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnaG9uLW55YycsIGZyb206ICdob24nLCB0bzogJ255YycsIGNhcGFjaXR5OiAyLCBsYXRlbmN5OiAxLjA1LCBkZWZhdWx0UHJlZmVycmVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnaG9uLWhvdScsIGZyb206ICdob24nLCB0bzogJ2hvdScsIGNhcGFjaXR5OiAzLCBsYXRlbmN5OiAxLjE1IH0sXG4gICAgICB7IGlkOiAnbXVtLWZyYScsIGZyb206ICdtdW0nLCB0bzogJ2ZyYScsIGNhcGFjaXR5OiAzLCBsYXRlbmN5OiAxLjAgfSxcbiAgICAgIHsgaWQ6ICdtdW0tc2FvJywgZnJvbTogJ211bScsIHRvOiAnc2FvJywgY2FwYWNpdHk6IDMsIGxhdGVuY3k6IDEuMiwgaXNVbmRlcnNlYTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2ZyYS1ueWMnLCBmcm9tOiAnZnJhJywgdG86ICdueWMnLCBjYXBhY2l0eTogMywgbGF0ZW5jeTogMC45NSwgaXNVbmRlcnNlYTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2ZyYS1ob3UnLCBmcm9tOiAnZnJhJywgdG86ICdob3UnLCBjYXBhY2l0eTogMywgbGF0ZW5jeTogMS4xNSwgaXNVbmRlcnNlYTogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3Nhby1ob3UnLCBmcm9tOiAnc2FvJywgdG86ICdob3UnLCBjYXBhY2l0eTogNCwgbGF0ZW5jeTogMS4wNSB9LFxuICAgICAgeyBpZDogJ255Yy1ob3UnLCBmcm9tOiAnbnljJywgdG86ICdob3UnLCBjYXBhY2l0eTogNCwgbGF0ZW5jeTogMC44NSwgZGVmYXVsdFByZWZlcnJlZDogdHJ1ZSB9LFxuICAgIF0sXG4gICAgY2FibGVDdXRzOiBbXG4gICAgICB7XG4gICAgICAgIGxpbmtJZDogJ3Rvay1ob24nLFxuICAgICAgICB0cmlnZ2VyQWZ0ZXJTZWM6IDMuNCxcbiAgICAgICAgdHJpZ2dlckFmdGVyQWNrZWQ6IDIsXG4gICAgICAgIGhlYWRsaW5lOiAnUEFDSUZJQyBDQUJMRSBDVVQ6IFRva3lvIFx1MjE5NCBIb25vbHVsdSEnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1NoaWZ0IHRyYWZmaWMgdGhyb3VnaCBTaW5nYXBvcmUgXHUyMTkyIE11bWJhaSBcdTIxOTIgRnJhbmtmdXJ0L1NhbyBQYXVsbyBhbmQgdHVuZSBUQ1AgV2luZG93IScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgaW50cm9Db25jZXB0OiAndGNwX3dpbmRvdycsXG4gICAgd2luVGFrZWF3YXk6XG4gICAgICAnQ29uZ2VzdGlvbiBDb2xsYXBzZSBEZWZlYXRlZCEgQnkgYmFsYW5jaW5nIHlvdXIgVENQIFdpbmRvdyBzaXplIGFuZCBzcHJlYWRpbmcgcGFja2V0cyBhY3Jvc3MgaGVhbHRoeSBnbG9iYWwgcm91dGVycywgdGhlIE1hcnMgUm92ZXIgcGhvdG8gYXJyaXZlZCBpbnRhY3QuJyxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdob3AnXG4gIHwgJ2Ruc19vaydcbiAgfCAnZG5zX2VycidcbiAgfCAnY2FibGVfY3V0J1xuICB8ICdkcm9wJ1xuICB8ICdyZXNlbmQnXG4gIHwgJ2FjaydcbiAgfCAnd2luJ1xuICB8ICdjbGljayc7XG5cbmNsYXNzIEdhbWVBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRpbmdQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncGFja2V0X3N3YXJtX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNTUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMubWFuYWdlclxuICAgICAgICAubG9hZCh7XG4gICAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9tZXNoLm1wMycsXG4gICAgICAgICAgaG9wOiAnYXNzZXRzL2F1ZGlvL3NmeF9ob3Aud2F2JyxcbiAgICAgICAgICBkbnNfb2s6ICdhc3NldHMvYXVkaW8vc2Z4X2Ruc19vay53YXYnLFxuICAgICAgICAgIGRuc19lcnI6ICdhc3NldHMvYXVkaW8vc2Z4X2Ruc19lcnIud2F2JyxcbiAgICAgICAgICBjYWJsZV9jdXQ6ICdhc3NldHMvYXVkaW8vc2Z4X2NhYmxlX2N1dC53YXYnLFxuICAgICAgICAgIGRyb3A6ICdhc3NldHMvYXVkaW8vc2Z4X2Ryb3Aud2F2JyxcbiAgICAgICAgICByZXNlbmQ6ICdhc3NldHMvYXVkaW8vc2Z4X3Jlc2VuZC53YXYnLFxuICAgICAgICAgIGFjazogJ2Fzc2V0cy9hdWRpby9zZnhfYWNrLndhdicsXG4gICAgICAgICAgd2luOiAnYXNzZXRzL2F1ZGlvL3NmeF93aW4ud2F2JyxcbiAgICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgICAgfSlcbiAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIC8vIEF1ZGlvIGxvYWQgZmFpbHVyZSBzaG91bGQgbmV2ZXIgY3Jhc2ggZ2FtZXBsYXlcbiAgICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMubG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogMzAwIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgZ2FtZUF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuIiwgImltcG9ydCB7IENPTkNFUFRfQ0FSRFMsIExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7XG4gIENvbmNlcHRJZCxcbiAgR2FtZVJ1bnRpbWVTdGF0ZSxcbiAgTGV2ZWxDb25maWcsXG4gIFBhY2tldFRpbGVTdGF0ZSxcbiAgU2F2ZWRQcm9ncmVzcyxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUFjdGlvbnMge1xuICBvblN0YXJ0TWlzc2lvbjogKGxldmVsSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25SZXR1cm5Ub1RpdGxlOiAoKSA9PiB2b2lkO1xuICBvbk9wZW5EbnM6ICgpID0+IHZvaWQ7XG4gIG9uRG5zU29sdmVkOiAoKSA9PiB2b2lkO1xuICBvblRjcFdpbmRvd0NoYW5nZTogKHNpemU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25SZXNlbmREcm9wcGVkOiAoKSA9PiB2b2lkO1xuICBvblR1dG9yaWFsQ29tcGxldGU6IChza2lwcGVkOiBib29sZWFuKSA9PiB2b2lkO1xuICBvbkNvbmNlcHRDbG9zZWQ6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBVSUNvbnRyb2xsZXIge1xuICBwcml2YXRlIGFjdGlvbnM6IFVJQWN0aW9ucztcbiAgcHJpdmF0ZSBzZWxlY3RlZExldmVsSW5kZXggPSAwO1xuICBwcml2YXRlIGN1cnJlbnRMZXZlbDogTGV2ZWxDb25maWcgPSBMRVZFTFNbMF07XG4gIHByaXZhdGUgdHV0b3JpYWxRdWV1ZTogQ29uY2VwdElkW10gPSBbXTtcbiAgcHJpdmF0ZSBpblR1dG9yaWFsID0gZmFsc2U7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSB0aXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSE7XG4gIHByaXZhdGUgYnRuU3RhcnRQbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1wbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVGl0bGVNdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbGV2ZWxQaWxsc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWxldmVsLXBpbGxzJykhO1xuXG4gIHByaXZhdGUgdWlMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1sYXllcicpITtcbiAgcHJpdmF0ZSBodWRMZXZlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwnKSE7XG4gIHByaXZhdGUgaHVkRG5zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1kbnMnKSE7XG4gIHByaXZhdGUgaHVkQWNrZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWFja2VkJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBzdGF0dXNCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBidG5HbG9zc2FyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ2xvc3NhcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5IdWRNdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1odWQtbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk1lbnUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1lbnUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHBob3RvR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaG90by1ncmlkJykhO1xuICBwcml2YXRlIHBob3RvVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhvdG8tdGl0bGUnKSE7XG4gIHByaXZhdGUgcGhvdG9TdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhvdG8tc3ViJykhO1xuICBwcml2YXRlIGJ0blJlc2VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZW5kJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0Y3BWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGNwLXdpbmRvdy12YWwnKSE7XG4gIHByaXZhdGUgdGNwU2xpZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RjcC13aW5kb3ctc2xpZGVyJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBidG5XaW5EZWMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdpbi1kZWMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5XaW5JbmMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdpbi1pbmMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25nZXN0aW9uQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uZ2VzdGlvbi1iYWRnZScpITtcbiAgcHJpdmF0ZSBidG5MYXVuY2hTd2FybSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGF1bmNoLXN3YXJtJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBkbnNNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkbnMtbW9kYWwnKSE7XG4gIHByaXZhdGUgZG5zVGFyZ2V0RG9tYWluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rucy10YXJnZXQtZG9tYWluJykhO1xuICBwcml2YXRlIGRuc0hpbnRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rucy1oaW50LXRleHQnKSE7XG4gIHByaXZhdGUgZG5zT3B0aW9uc0dyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG5zLW9wdGlvbnMtZ3JpZCcpITtcbiAgcHJpdmF0ZSBkbnNGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkbnMtZmVlZGJhY2snKSE7XG5cbiAgcHJpdmF0ZSBjb25jZXB0TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC1tb2RhbCcpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtdGFnJykhO1xuICBwcml2YXRlIGNvbmNlcHRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb25jZXB0LXRpdGxlJykhO1xuICBwcml2YXRlIGNvbmNlcHRCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbmNlcHQtYm9keScpITtcbiAgcHJpdmF0ZSBjb25jZXB0VGFrZWF3YXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2VwdC10YWtlYXdheScpITtcbiAgcHJpdmF0ZSBidG5Db25jZXB0U2tpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29uY2VwdC1za2lwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29uY2VwdE5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbmNlcHQtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgd2luTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2luLW1vZGFsJykhO1xuICBwcml2YXRlIHdpblRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpbi10aXRsZScpITtcbiAgcHJpdmF0ZSB3aW5QaG90b0ltZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aW4tcGhvdG8taW1nJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSB3aW5QYWNrZXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpbi1wYWNrZXRzJykhO1xuICBwcml2YXRlIHdpbkRyb3BzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpbi1kcm9wcycpITtcbiAgcHJpdmF0ZSB3aW5TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aW4tc2NvcmUnKSE7XG4gIHByaXZhdGUgd2luU3RhcnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2luLXN0YXJzJykhO1xuICBwcml2YXRlIHdpblRha2Vhd2F5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dpbi10YWtlYXdheScpITtcbiAgcHJpdmF0ZSBidG5XaW5SZXBsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXdpbi1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5XaW5OZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi13aW4tbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jTXV0ZUxhYmVscygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnRQbGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblN0YXJ0TWlzc2lvbih0aGlzLnNlbGVjdGVkTGV2ZWxJbmRleCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBvblRvZ2dsZU11dGUgPSAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUxhYmVscygpO1xuICAgIH07XG4gICAgdGhpcy5idG5UaXRsZU11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBvblRvZ2dsZU11dGUpO1xuICAgIHRoaXMuYnRuSHVkTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9uVG9nZ2xlTXV0ZSk7XG5cbiAgICB0aGlzLmJ0bk1lbnUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblJldHVyblRvVGl0bGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuR2xvc3NhcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd0NvbmNlcHQoJ3JvdXRpbmcnLCBmYWxzZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkxhdW5jaFN3YXJtLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vbk9wZW5EbnMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUmVzZW5kLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICB0aGlzLmFjdGlvbnMub25SZXNlbmREcm9wcGVkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRjcFNsaWRlci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IHZhbCA9IE51bWJlcih0aGlzLnRjcFNsaWRlci52YWx1ZSk7XG4gICAgICB0aGlzLmFjdGlvbnMub25UY3BXaW5kb3dDaGFuZ2UodmFsKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bldpbkRlYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgxLCBOdW1iZXIodGhpcy50Y3BTbGlkZXIudmFsdWUpIC0gMSk7XG4gICAgICB0aGlzLnRjcFNsaWRlci52YWx1ZSA9IFN0cmluZyhuZXh0KTtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5hY3Rpb25zLm9uVGNwV2luZG93Q2hhbmdlKG5leHQpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuV2luSW5jLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWluKDgsIE51bWJlcih0aGlzLnRjcFNsaWRlci52YWx1ZSkgKyAxKTtcbiAgICAgIHRoaXMudGNwU2xpZGVyLnZhbHVlID0gU3RyaW5nKG5leHQpO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmFjdGlvbnMub25UY3BXaW5kb3dDaGFuZ2UobmV4dCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNvbmNlcHRTa2lwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnR1dG9yaWFsUXVldWUgPSBbXTtcbiAgICAgIHRoaXMuaW5UdXRvcmlhbCA9IGZhbHNlO1xuICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmFjdGlvbnMub25UdXRvcmlhbENvbXBsZXRlKHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db25jZXB0TmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgaWYgKHRoaXMuaW5UdXRvcmlhbCAmJiB0aGlzLnR1dG9yaWFsUXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICBjb25zdCBuZXh0SWQgPSB0aGlzLnR1dG9yaWFsUXVldWUuc2hpZnQoKSE7XG4gICAgICAgIHRoaXMucmVuZGVyQ29uY2VwdENhcmQobmV4dElkLCB0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHdhc1R1dG9yaWFsID0gdGhpcy5pblR1dG9yaWFsO1xuICAgICAgICB0aGlzLmluVHV0b3JpYWwgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5jb25jZXB0TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIGlmICh3YXNUdXRvcmlhbCkge1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vblR1dG9yaWFsQ29tcGxldGUoZmFsc2UpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYWN0aW9ucy5vbkNvbmNlcHRDbG9zZWQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5XaW5SZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMud2luTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmFjdGlvbnMub25TdGFydE1pc3Npb24odGhpcy5zZWxlY3RlZExldmVsSW5kZXgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5XaW5OZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLndpbk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLnNlbGVjdGVkTGV2ZWxJbmRleCArIDEpICUgTEVWRUxTLmxlbmd0aDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRMZXZlbEluZGV4ID0gbmV4dElkeDtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblN0YXJ0TWlzc2lvbihuZXh0SWR4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jTXV0ZUxhYmVscygpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IGdhbWVBdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5UaXRsZU11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTT1VORDogT0ZGJyA6ICdTT1VORDogT04nO1xuICAgIHRoaXMuYnRuSHVkTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1VOTVVURScgOiAnTVVURSc7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKHByb2dyZXNzOiBTYXZlZFByb2dyZXNzKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kbnNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLndpbk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5sZXZlbFBpbGxzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgTEVWRUxTLmZvckVhY2goKGx2bCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IGx2bC5pZCA8PSBwcm9ncmVzcy51bmxvY2tlZExldmVsIHx8IGlkeCA9PT0gMDtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgbGV2ZWwtcGlsbCR7aWR4ID09PSB0aGlzLnNlbGVjdGVkTGV2ZWxJbmRleCA/ICcgc2VsZWN0ZWQnIDogJyd9JHt1bmxvY2tlZCA/ICcnIDogJyBsb2NrZWQnfWA7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSB1bmxvY2tlZCA/IGx2bC5zaG9ydE5hbWUgOiBgXHVEODNEXHVERDEyICR7bHZsLnNob3J0TmFtZX1gO1xuICAgICAgYnRuLmRpc2FibGVkID0gIXVubG9ja2VkO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXVubG9ja2VkKSByZXR1cm47XG4gICAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZExldmVsSW5kZXggPSBpZHg7XG4gICAgICAgIHRoaXMuc2hvd1RpdGxlKHByb2dyZXNzKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5sZXZlbFBpbGxzRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVwYXJlTWlzc2lvblVJKGxldmVsOiBMZXZlbENvbmZpZyk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudExldmVsID0gbGV2ZWw7XG4gICAgdGhpcy5zZWxlY3RlZExldmVsSW5kZXggPSBMRVZFTFMuZmluZEluZGV4KChsKSA9PiBsLmlkID09PSBsZXZlbC5pZCk7XG5cbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMud2luTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5kbnNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmh1ZExldmVsLnRleHRDb250ZW50ID0gYCR7bGV2ZWwuaWR9LyR7TEVWRUxTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkRG5zLnRleHRDb250ZW50ID0gJ1VOUkVTT0xWRUQnO1xuICAgIHRoaXMuaHVkRG5zLmNsYXNzTmFtZSA9ICdodWQtdmFsIGFtYmVyJztcbiAgICB0aGlzLnBob3RvVGl0bGUudGV4dENvbnRlbnQgPSBsZXZlbC5waG90b1RpdGxlO1xuICAgIHRoaXMucGhvdG9TdWIudGV4dENvbnRlbnQgPSAnU3RlcCAxOiBSZXNvbHZlIEROUyB0byBiZWdpbic7XG4gICAgdGhpcy5idG5MYXVuY2hTd2FybS50ZXh0Q29udGVudCA9ICdSRVNPTFZFIEROUyc7XG4gICAgdGhpcy5idG5MYXVuY2hTd2FybS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0blJlc2VuZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIHRoaXMudGNwU2xpZGVyLnZhbHVlID0gU3RyaW5nKGxldmVsLmRlZmF1bHRUY3BXaW5kb3cpO1xuICAgIHRoaXMudGNwVmFsLnRleHRDb250ZW50ID0gU3RyaW5nKGxldmVsLmRlZmF1bHRUY3BXaW5kb3cpO1xuXG4gICAgLy8gQnVpbGQgcGhvdG8gcmVhc3NlbWJseSBncmlkXG4gICAgdGhpcy5waG90b0dyaWQuc3R5bGUuZ3JpZFRlbXBsYXRlQ29sdW1ucyA9IGByZXBlYXQoJHtsZXZlbC5ncmlkQ29sc30sIDFmcilgO1xuICAgIHRoaXMucGhvdG9HcmlkLnN0eWxlLmdyaWRUZW1wbGF0ZVJvd3MgPSBgcmVwZWF0KCR7bGV2ZWwuZ3JpZFJvd3N9LCAxZnIpYDtcbiAgICB0aGlzLnBob3RvR3JpZC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbGV2ZWwucGFja2V0Q291bnQ7IGkrKykge1xuICAgICAgY29uc3QgY29sID0gaSAlIGxldmVsLmdyaWRDb2xzO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihpIC8gbGV2ZWwuZ3JpZENvbHMpO1xuICAgICAgY29uc3QgdGlsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgdGlsZS5jbGFzc05hbWUgPSAncGhvdG8tdGlsZSc7XG4gICAgICB0aWxlLmRhdGFzZXQuc2VxID0gU3RyaW5nKGkgKyAxKTtcbiAgICAgIHRpbGUudGV4dENvbnRlbnQgPSBgIyR7aSArIDF9YDtcbiAgICAgIGNvbnN0IHBvc1ggPSBsZXZlbC5ncmlkQ29scyA+IDEgPyAoY29sIC8gKGxldmVsLmdyaWRDb2xzIC0gMSkpICogMTAwIDogMDtcbiAgICAgIGNvbnN0IHBvc1kgPSBsZXZlbC5ncmlkUm93cyA+IDEgPyAocm93IC8gKGxldmVsLmdyaWRSb3dzIC0gMSkpICogMTAwIDogMDtcbiAgICAgIHRpbGUuZGF0YXNldC5iZ1BvcyA9IGAke3Bvc1h9JSAke3Bvc1l9JWA7XG4gICAgICB0aWxlLmRhdGFzZXQuYmdTaXplID0gYCR7bGV2ZWwuZ3JpZENvbHMgKiAxMDB9JSAke2xldmVsLmdyaWRSb3dzICogMTAwfSVgO1xuICAgICAgdGhpcy5waG90b0dyaWQuYXBwZW5kQ2hpbGQodGlsZSk7XG4gICAgfVxuXG4gICAgdGhpcy5zZXRCYW5uZXIoYFRhcCBSRVNPTFZFIEROUyB0byBsb29rIHVwICR7bGV2ZWwuZG9tYWlufWAsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0TW9kYWxWaXNpYmlsaXR5KG1vZGFsRWw6IEhUTUxFbGVtZW50LCB2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgbW9kYWxFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhdmlzaWJsZSk7XG4gICAgY29uc3QgYW55TW9kYWxPcGVuID1cbiAgICAgICF0aGlzLmRuc01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHxcbiAgICAgICF0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpIHx8XG4gICAgICAhdGhpcy53aW5Nb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpO1xuICAgIGNvbnN0IHRpdGxlT3BlbiA9ICF0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gICAgdGhpcy51aUxheWVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGFueU1vZGFsT3BlbiB8fCB0aXRsZU9wZW4pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0T25ib2FyZGluZ1R1dG9yaWFsKCk6IHZvaWQge1xuICAgIHRoaXMuaW5UdXRvcmlhbCA9IHRydWU7XG4gICAgdGhpcy50dXRvcmlhbFF1ZXVlID0gWydkbnMnLCAncm91dGluZyddO1xuICAgIHRoaXMucmVuZGVyQ29uY2VwdENhcmQoJ3dlbGNvbWUnLCB0cnVlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q29uY2VwdChpZDogQ29uY2VwdElkLCBhbGxvd1NraXA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmluVHV0b3JpYWwgPSBmYWxzZTtcbiAgICB0aGlzLnR1dG9yaWFsUXVldWUgPSBbXTtcbiAgICB0aGlzLnJlbmRlckNvbmNlcHRDYXJkKGlkLCBhbGxvd1NraXApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDb25jZXB0Q2FyZChpZDogQ29uY2VwdElkLCBzaG93U2tpcDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGNhcmQgPSBDT05DRVBUX0NBUkRTW2lkXTtcbiAgICB0aGlzLmNvbmNlcHRUYWcudGV4dENvbnRlbnQgPSBjYXJkLnRhZztcbiAgICB0aGlzLmNvbmNlcHRUaXRsZS50ZXh0Q29udGVudCA9IGNhcmQudGl0bGU7XG4gICAgdGhpcy5jb25jZXB0Qm9keS50ZXh0Q29udGVudCA9IGNhcmQuYm9keTtcbiAgICB0aGlzLmNvbmNlcHRUYWtlYXdheS50ZXh0Q29udGVudCA9IGNhcmQudGFrZWF3YXk7XG4gICAgdGhpcy5idG5Db25jZXB0TmV4dC50ZXh0Q29udGVudCA9IGNhcmQubmV4dExhYmVsIHx8ICdHT1QgSVQhJztcbiAgICB0aGlzLmJ0bkNvbmNlcHRTa2lwLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93U2tpcCk7XG4gICAgdGhpcy5zZXRNb2RhbFZpc2liaWxpdHkodGhpcy5jb25jZXB0TW9kYWwsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIG9wZW5EbnNQdXp6bGUobGV2ZWw6IExldmVsQ29uZmlnKTogdm9pZCB7XG4gICAgdGhpcy5kbnNUYXJnZXREb21haW4udGV4dENvbnRlbnQgPSBsZXZlbC5kb21haW47XG4gICAgdGhpcy5kbnNIaW50VGV4dC50ZXh0Q29udGVudCA9IGxldmVsLmRuc0hpbnQ7XG4gICAgdGhpcy5kbnNGZWVkYmFjay50ZXh0Q29udGVudCA9ICcnO1xuICAgIHRoaXMuZG5zT3B0aW9uc0dyaWQuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBmb3IgKGNvbnN0IG9wdCBvZiBsZXZlbC5kbnNPcHRpb25zKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2Rucy1vcHRpb24nO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImRucy1vcHQtaXBcIj4ke29wdC5pcH08L3NwYW4+PHNwYW4gY2xhc3M9XCJkbnMtb3B0LXJlY29yZFwiPiR7b3B0LmRvbWFpbn0gXHUyMDE0ICR7b3B0Lm9yZ308L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIGlmIChvcHQuaXNDb3JyZWN0KSB7XG4gICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2NvcnJlY3QnKTtcbiAgICAgICAgICB0aGlzLmRuc0ZlZWRiYWNrLnN0eWxlLmNvbG9yID0gJyMzNGQzOTknO1xuICAgICAgICAgIHRoaXMuZG5zRmVlZGJhY2sudGV4dENvbnRlbnQgPSBgRE5TIFJlc29sdmVkISAke2xldmVsLmRvbWFpbn0gXHUyMTkyICR7b3B0LmlwfS4gTGF1bmNoaW5nIHBhY2tldCBzd2FybSFgO1xuICAgICAgICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdkbnNfb2snKTtcbiAgICAgICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuc2V0TW9kYWxWaXNpYmlsaXR5KHRoaXMuZG5zTW9kYWwsIGZhbHNlKTtcbiAgICAgICAgICAgIHRoaXMuYWN0aW9ucy5vbkRuc1NvbHZlZCgpO1xuICAgICAgICAgIH0sIDQyMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3dyb25nJyk7XG4gICAgICAgICAgdGhpcy5kbnNGZWVkYmFjay5zdHlsZS5jb2xvciA9ICcjZmRhNGFmJztcbiAgICAgICAgICB0aGlzLmRuc0ZlZWRiYWNrLnRleHRDb250ZW50ID0gYE5vdCBxdWl0ZSEgVGhhdCByZWNvcmQgYmVsb25ncyB0byAke29wdC5kb21haW59LiBDaGVjayB0aGUgZG9tYWluIG5hbWUgJiBjbHVlLmA7XG4gICAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2Ruc19lcnInKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLmRuc09wdGlvbnNHcmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgdGhpcy5zZXRNb2RhbFZpc2liaWxpdHkodGhpcy5kbnNNb2RhbCwgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VBbGxNb2RhbHMoKTogdm9pZCB7XG4gICAgdGhpcy5kbnNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbmNlcHRNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLndpbk1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlmICh0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0QmFubmVyKHRleHQ6IHN0cmluZywgaXNBbGVydDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdhbGVydCcsIGlzQWxlcnQpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUh1ZChcbiAgICBzdGF0ZTogR2FtZVJ1bnRpbWVTdGF0ZSxcbiAgICB0aWxlczogUGFja2V0VGlsZVN0YXRlW10sXG4gICAgY29uZ2VzdGlvbjogJ2NsZWFyJyB8ICdidXN5JyB8ICdoaWdoJyxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5odWRBY2tlZC50ZXh0Q29udGVudCA9IGAke3N0YXRlLmFja2VkQ291bnR9LyR7c3RhdGUudG90YWxQYWNrZXRzfWA7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG4gICAgdGhpcy50Y3BWYWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUudGNwV2luZG93KTtcbiAgICB0aGlzLnRjcFNsaWRlci52YWx1ZSA9IFN0cmluZyhzdGF0ZS50Y3BXaW5kb3cpO1xuXG4gICAgaWYgKHN0YXRlLmRuc1Jlc29sdmVkKSB7XG4gICAgICB0aGlzLmh1ZERucy50ZXh0Q29udGVudCA9IHRoaXMuY3VycmVudExldmVsLmlwO1xuICAgICAgdGhpcy5odWREbnMuY2xhc3NOYW1lID0gJ2h1ZC12YWwgY3lhbic7XG4gICAgICB0aGlzLmJ0bkxhdW5jaFN3YXJtLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5waG90b1N1Yi50ZXh0Q29udGVudCA9XG4gICAgICAgIHN0YXRlLmFja2VkQ291bnQgPj0gc3RhdGUudG90YWxQYWNrZXRzXG4gICAgICAgICAgPyAnQWxsIFRDUCBBQ0tzIHJlY2VpdmVkISdcbiAgICAgICAgICA6IGBJbiBGbGlnaHQ6ICR7c3RhdGUuaW5GbGlnaHRDb3VudH0gXHUyMDIyIFJlYXNzZW1ibGluZy4uLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkRG5zLnRleHRDb250ZW50ID0gJ1VOUkVTT0xWRUQnO1xuICAgICAgdGhpcy5odWREbnMuY2xhc3NOYW1lID0gJ2h1ZC12YWwgYW1iZXInO1xuICAgICAgdGhpcy5idG5MYXVuY2hTd2FybS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBDb25nZXN0aW9uIGJhZGdlXG4gICAgdGhpcy5jb25nZXN0aW9uQmFkZ2UuY2xhc3NOYW1lID0gYGNvbmdlc3Rpb24tYmFkZ2Uke2Nvbmdlc3Rpb24gPT09ICdjbGVhcicgPyAnJyA6ICcgJyArIGNvbmdlc3Rpb259YDtcbiAgICB0aGlzLmNvbmdlc3Rpb25CYWRnZS50ZXh0Q29udGVudCA9XG4gICAgICBjb25nZXN0aW9uID09PSAnaGlnaCcgPyAnQ09OR0VTVEVEIScgOiBjb25nZXN0aW9uID09PSAnYnVzeScgPyAnQlVTWScgOiAnQ0xFQVInO1xuXG4gICAgLy8gU2hvdyBxdWljayBSZXNlbmQgYnV0dG9uIHdoZW5ldmVyIGFueSBwYWNrZXQgaXMgaW4gZHJvcHBlZCB0aW1lb3V0IHN0YXRlXG4gICAgY29uc3QgaGFzRHJvcHBlZCA9IHRpbGVzLmluY2x1ZGVzKCdkcm9wcGVkJyk7XG4gICAgdGhpcy5idG5SZXNlbmQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWhhc0Ryb3BwZWQpO1xuXG4gICAgLy8gVXBkYXRlIHBob3RvIHRpbGVzXG4gICAgY29uc3QgdGlsZUVscyA9IHRoaXMucGhvdG9HcmlkLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcucGhvdG8tdGlsZScpO1xuICAgIHRpbGVFbHMuZm9yRWFjaCgoZWwsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgc3QgPSB0aWxlc1tpZHhdIHx8ICdxdWV1ZWQnO1xuICAgICAgZWwuY2xhc3NOYW1lID0gJ3Bob3RvLXRpbGUnO1xuICAgICAgaWYgKHN0ID09PSAnaW5fZmxpZ2h0Jykge1xuICAgICAgICBlbC5jbGFzc0xpc3QuYWRkKCdpbi1mbGlnaHQnKTtcbiAgICAgICAgZWwuc3R5bGUuYmFja2dyb3VuZEltYWdlID0gJ25vbmUnO1xuICAgICAgICBlbC50ZXh0Q29udGVudCA9IGAjJHtpZHggKyAxfWA7XG4gICAgICB9IGVsc2UgaWYgKHN0ID09PSAnZHJvcHBlZCcpIHtcbiAgICAgICAgZWwuY2xhc3NMaXN0LmFkZCgnZHJvcHBlZCcpO1xuICAgICAgICBlbC5zdHlsZS5iYWNrZ3JvdW5kSW1hZ2UgPSAnbm9uZSc7XG4gICAgICAgIGVsLnRleHRDb250ZW50ID0gJyEnO1xuICAgICAgfSBlbHNlIGlmIChzdCA9PT0gJ2J1ZmZlcmVkJykge1xuICAgICAgICBlbC5jbGFzc0xpc3QuYWRkKCdidWZmZXJlZCcpO1xuICAgICAgICBlbC5zdHlsZS5iYWNrZ3JvdW5kSW1hZ2UgPSAnbm9uZSc7XG4gICAgICAgIGVsLnRleHRDb250ZW50ID0gYFx1MjcxMyR7aWR4ICsgMX1gO1xuICAgICAgfSBlbHNlIGlmIChzdCA9PT0gJ2Fja2VkJykge1xuICAgICAgICBlbC5jbGFzc0xpc3QuYWRkKCdhY2tlZCcpO1xuICAgICAgICBlbC5zdHlsZS5iYWNrZ3JvdW5kSW1hZ2UgPSBgdXJsKCcke3RoaXMuY3VycmVudExldmVsLnBob3RvUGF0aH0nKWA7XG4gICAgICAgIGVsLnN0eWxlLmJhY2tncm91bmRQb3NpdGlvbiA9IGVsLmRhdGFzZXQuYmdQb3MgfHwgJzAlIDAlJztcbiAgICAgICAgZWwuc3R5bGUuYmFja2dyb3VuZFNpemUgPSBlbC5kYXRhc2V0LmJnU2l6ZSB8fCAnMzAwJSAzMDAlJztcbiAgICAgICAgZWwudGV4dENvbnRlbnQgPSAnJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGVsLnN0eWxlLmJhY2tncm91bmRJbWFnZSA9ICdub25lJztcbiAgICAgICAgZWwudGV4dENvbnRlbnQgPSBgIyR7aWR4ICsgMX1gO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dNaXNzaW9uQ29tcGxldGUobGV2ZWw6IExldmVsQ29uZmlnLCBzY29yZTogbnVtYmVyLCBkcm9wcGVkQ291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMud2luVGl0bGUudGV4dENvbnRlbnQgPSBgJHtsZXZlbC50aXRsZX0gQ29tcGxldGUhYDtcbiAgICB0aGlzLndpblBob3RvSW1nLnNyYyA9IGxldmVsLnBob3RvUGF0aDtcbiAgICB0aGlzLndpblBhY2tldHMudGV4dENvbnRlbnQgPSBgJHtsZXZlbC5wYWNrZXRDb3VudH0vJHtsZXZlbC5wYWNrZXRDb3VudH1gO1xuICAgIHRoaXMud2luRHJvcHMudGV4dENvbnRlbnQgPSBTdHJpbmcoZHJvcHBlZENvdW50KTtcbiAgICB0aGlzLndpblNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNjb3JlKTtcbiAgICBjb25zdCBzdGFycyA9IGRyb3BwZWRDb3VudCA9PT0gMCA/ICdcdTI2MDVcdTI2MDVcdTI2MDUnIDogZHJvcHBlZENvdW50IDw9IDIgPyAnXHUyNjA1XHUyNjA1XHUyNjA2JyA6ICdcdTI2MDVcdTI2MDZcdTI2MDYnO1xuICAgIHRoaXMud2luU3RhcnMudGV4dENvbnRlbnQgPSBzdGFycztcbiAgICB0aGlzLndpblRha2Vhd2F5LnRleHRDb250ZW50ID0gbGV2ZWwud2luVGFrZWF3YXk7XG4gICAgY29uc3QgaXNMYXN0ID0gbGV2ZWwuaWQgPj0gTEVWRUxTLmxlbmd0aDtcbiAgICB0aGlzLmJ0bldpbk5leHQudGV4dENvbnRlbnQgPSBpc0xhc3QgPyAnUExBWSBBR0FJTiAoTUlTU0lPTiAxKScgOiBgTkVYVDogTUlTU0lPTiAke2xldmVsLmlkICsgMX1gO1xuICAgIHRoaXMuc2V0TW9kYWxWaXNpYmlsaXR5KHRoaXMud2luTW9kYWwsIHRydWUpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNhdmVkUHJvZ3Jlc3MgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAncGFja2V0X3N3YXJtX3Byb2dyZXNzX3YxJztcblxuY29uc3QgREVGQVVMVF9QUk9HUkVTUzogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgdW5sb2NrZWRMZXZlbDogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U2NvcmVzOiB7fSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRQcm9ncmVzcygpOiBQcm9taXNlPFNhdmVkUHJvZ3Jlc3M+IHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlZFByb2dyZXNzPj4oU0FWRV9LRVksIERFRkFVTFRfUFJPR1JFU1MpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgICByZXR1cm4geyAuLi5ERUZBVUxUX1BST0dSRVNTLCBiZXN0U2NvcmVzOiB7fSB9O1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIHVubG9ja2VkTGV2ZWw6XG4gICAgICAgIHR5cGVvZiByYXcudW5sb2NrZWRMZXZlbCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZExldmVsKVxuICAgICAgICAgID8gTWF0aC5tYXgoMSwgTWF0aC5taW4oMywgTWF0aC5mbG9vcihyYXcudW5sb2NrZWRMZXZlbCkpKVxuICAgICAgICAgIDogMSxcbiAgICAgIGhpZ2hTY29yZTpcbiAgICAgICAgdHlwZW9mIHJhdy5oaWdoU2NvcmUgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKVxuICAgICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihyYXcuaGlnaFNjb3JlKSlcbiAgICAgICAgICA6IDAsXG4gICAgICBiZXN0U2NvcmVzOlxuICAgICAgICByYXcuYmVzdFNjb3JlcyAmJiB0eXBlb2YgcmF3LmJlc3RTY29yZXMgPT09ICdvYmplY3QnID8geyAuLi5yYXcuYmVzdFNjb3JlcyB9IDoge30sXG4gICAgICB0dXRvcmlhbENvbXBsZXRlZDogQm9vbGVhbihyYXcudHV0b3JpYWxDb21wbGV0ZWQpLFxuICAgIH07XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiB7IC4uLkRFRkFVTFRfUFJPR1JFU1MsIGJlc3RTY29yZXM6IHt9IH07XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVQcm9ncmVzcyhwcm9ncmVzczogU2F2ZWRQcm9ncmVzcyk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgcHJvZ3Jlc3MpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgc3RvcmFnZSBmYWlsdXJlcyBncmFjZWZ1bGx5XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDRVosTUFBTSxnQkFBZ0Q7QUFBQSxJQUMzRCxTQUFTO0FBQUEsTUFDUCxJQUFJO0FBQUEsTUFDSixLQUFLO0FBQUEsTUFDTCxPQUFPO0FBQUEsTUFDUCxNQUNFO0FBQUEsTUFDRixVQUNFO0FBQUEsTUFDRixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0EsS0FBSztBQUFBLE1BQ0gsSUFBSTtBQUFBLE1BQ0osS0FBSztBQUFBLE1BQ0wsT0FBTztBQUFBLE1BQ1AsTUFDRTtBQUFBLE1BQ0YsVUFDRTtBQUFBLE1BQ0YsV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLElBQUk7QUFBQSxNQUNKLEtBQUs7QUFBQSxNQUNMLE9BQU87QUFBQSxNQUNQLE1BQ0U7QUFBQSxNQUNGLFVBQ0U7QUFBQSxNQUNGLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxXQUFXO0FBQUEsTUFDVCxJQUFJO0FBQUEsTUFDSixLQUFLO0FBQUEsTUFDTCxPQUFPO0FBQUEsTUFDUCxNQUNFO0FBQUEsTUFDRixVQUNFO0FBQUEsTUFDRixXQUFXO0FBQUEsSUFDYjtBQUFBLElBQ0EsWUFBWTtBQUFBLE1BQ1YsSUFBSTtBQUFBLE1BQ0osS0FBSztBQUFBLE1BQ0wsT0FBTztBQUFBLE1BQ1AsTUFDRTtBQUFBLE1BQ0YsVUFDRTtBQUFBLE1BQ0YsV0FBVztBQUFBLElBQ2I7QUFBQSxFQUNGO0FBRU8sTUFBTSxTQUF3QjtBQUFBLElBQ25DO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixJQUFJO0FBQUEsTUFDSixTQUFTO0FBQUEsTUFDVCxZQUFZO0FBQUEsUUFDVixFQUFFLElBQUksaUJBQWlCLFFBQVEsaUJBQWlCLEtBQUssa0NBQWtDLFdBQVcsS0FBSztBQUFBLFFBQ3ZHLEVBQUUsSUFBSSxpQkFBaUIsUUFBUSxrQkFBa0IsS0FBSyxpQ0FBaUMsV0FBVyxNQUFNO0FBQUEsUUFDeEcsRUFBRSxJQUFJLGdCQUFnQixRQUFRLGtCQUFrQixLQUFLLDhCQUE4QixXQUFXLE1BQU07QUFBQSxRQUNwRyxFQUFFLElBQUksY0FBYyxRQUFRLG9CQUFvQixLQUFLLCtCQUErQixXQUFXLE1BQU07QUFBQSxNQUN2RztBQUFBLE1BQ0EsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2Isa0JBQWtCO0FBQUEsTUFDbEIsdUJBQXVCO0FBQUEsTUFDdkIsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sT0FBTyxpQkFBaUIsTUFBTSxVQUFVLElBQUksTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUN2RSxFQUFFLElBQUksT0FBTyxPQUFPLFdBQVcsTUFBTSxVQUFVLElBQUksS0FBTSxJQUFJLEtBQUs7QUFBQSxRQUNsRSxFQUFFLElBQUksT0FBTyxPQUFPLFNBQVMsTUFBTSxVQUFVLElBQUksTUFBTSxJQUFJLElBQUs7QUFBQSxRQUNoRSxFQUFFLElBQUksT0FBTyxPQUFPLGFBQWEsTUFBTSxVQUFVLElBQUksTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUNwRSxFQUFFLElBQUksT0FBTyxPQUFPLFVBQVUsTUFBTSxVQUFVLElBQUksTUFBTSxJQUFJLEtBQUs7QUFBQSxRQUNqRSxFQUFFLElBQUksT0FBTyxPQUFPLGNBQWMsTUFBTSxRQUFRLElBQUksTUFBTSxJQUFJLElBQUs7QUFBQSxNQUNyRTtBQUFBLE1BQ0EsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLFVBQVUsTUFBTSxNQUFNLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxHQUFLLGtCQUFrQixLQUFLO0FBQUEsUUFDekYsRUFBRSxJQUFJLFVBQVUsTUFBTSxNQUFNLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxLQUFLO0FBQUEsUUFDbEUsRUFBRSxJQUFJLFdBQVcsTUFBTSxPQUFPLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxNQUFNLGtCQUFrQixNQUFNLFlBQVksS0FBSztBQUFBLFFBQzlHLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsS0FBSyxZQUFZLEtBQUs7QUFBQSxRQUNyRixFQUFFLElBQUksV0FBVyxNQUFNLE9BQU8sSUFBSSxPQUFPLFVBQVUsR0FBRyxTQUFTLEtBQUssWUFBWSxLQUFLO0FBQUEsUUFDckYsRUFBRSxJQUFJLFdBQVcsTUFBTSxPQUFPLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxNQUFNLGtCQUFrQixLQUFLO0FBQUEsUUFDNUYsRUFBRSxJQUFJLFdBQVcsTUFBTSxPQUFPLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxJQUFJO0FBQUEsTUFDckU7QUFBQSxNQUNBLFdBQVcsQ0FBQztBQUFBLE1BQ1osYUFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixJQUFJO0FBQUEsTUFDSixTQUFTO0FBQUEsTUFDVCxZQUFZO0FBQUEsUUFDVixFQUFFLElBQUksZ0JBQWdCLFFBQVEsZ0JBQWdCLEtBQUssK0JBQStCLFdBQVcsTUFBTTtBQUFBLFFBQ25HLEVBQUUsSUFBSSxnQkFBZ0IsUUFBUSxpQkFBaUIsS0FBSyxxQ0FBcUMsV0FBVyxLQUFLO0FBQUEsUUFDekcsRUFBRSxJQUFJLGlCQUFpQixRQUFRLGtCQUFrQixLQUFLLGtDQUFrQyxXQUFXLE1BQU07QUFBQSxRQUN6RyxFQUFFLElBQUksY0FBYyxRQUFRLGlCQUFpQixLQUFLLGdDQUFnQyxXQUFXLE1BQU07QUFBQSxNQUNyRztBQUFBLE1BQ0EsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2Isa0JBQWtCO0FBQUEsTUFDbEIsdUJBQXVCO0FBQUEsTUFDdkIsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE9BQU8sT0FBTyxVQUFVLE1BQU0sVUFBVSxJQUFJLEtBQU0sSUFBSSxLQUFLO0FBQUEsUUFDakUsRUFBRSxJQUFJLE9BQU8sT0FBTyxXQUFXLE1BQU0sVUFBVSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDbEUsRUFBRSxJQUFJLE9BQU8sT0FBTyxZQUFZLE1BQU0sVUFBVSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDbkUsRUFBRSxJQUFJLE9BQU8sT0FBTyxhQUFhLE1BQU0sVUFBVSxJQUFJLE1BQU0sSUFBSSxJQUFLO0FBQUEsUUFDcEUsRUFBRSxJQUFJLE9BQU8sT0FBTyxVQUFVLE1BQU0sVUFBVSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDakUsRUFBRSxJQUFJLE9BQU8sT0FBTyxVQUFVLE1BQU0sVUFBVSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDakUsRUFBRSxJQUFJLE9BQU8sT0FBTyxTQUFTLE1BQU0sVUFBVSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsUUFDaEUsRUFBRSxJQUFJLE9BQU8sT0FBTyxlQUFlLE1BQU0sUUFBUSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDdEU7QUFBQSxNQUNBLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsRUFBSTtBQUFBLFFBQ25FLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsTUFBTSxrQkFBa0IsS0FBSztBQUFBLFFBQzVGLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsS0FBSyxZQUFZLEtBQUs7QUFBQSxRQUNyRixFQUFFLElBQUksV0FBVyxNQUFNLE9BQU8sSUFBSSxPQUFPLFVBQVUsR0FBRyxTQUFTLEdBQUssa0JBQWtCLE1BQU0sWUFBWSxLQUFLO0FBQUEsUUFDN0csRUFBRSxJQUFJLFdBQVcsTUFBTSxPQUFPLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxNQUFNLFlBQVksS0FBSztBQUFBLFFBQ3RGLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsS0FBSztBQUFBLFFBQ3BFLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsS0FBSyxrQkFBa0IsS0FBSztBQUFBLFFBQzNGLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsRUFBSTtBQUFBLFFBQ25FLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsSUFBSTtBQUFBLFFBQ25FLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsS0FBSztBQUFBLE1BQ3RFO0FBQUEsTUFDQSxXQUFXO0FBQUEsUUFDVDtBQUFBLFVBQ0UsUUFBUTtBQUFBLFVBQ1IsaUJBQWlCO0FBQUEsVUFDakIsbUJBQW1CO0FBQUEsVUFDbkIsVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxhQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFdBQVc7QUFBQSxNQUNYLFFBQVE7QUFBQSxNQUNSLElBQUk7QUFBQSxNQUNKLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxRQUNWLEVBQUUsSUFBSSxpQkFBaUIsUUFBUSxpQkFBaUIsS0FBSywyQkFBMkIsV0FBVyxNQUFNO0FBQUEsUUFDakcsRUFBRSxJQUFJLGdCQUFnQixRQUFRLGtCQUFrQixLQUFLLCtCQUErQixXQUFXLE1BQU07QUFBQSxRQUNyRyxFQUFFLElBQUksZUFBZSxRQUFRLGtCQUFrQixLQUFLLHFDQUFxQyxXQUFXLEtBQUs7QUFBQSxRQUN6RyxFQUFFLElBQUksY0FBYyxRQUFRLGtCQUFrQixLQUFLLGlDQUFpQyxXQUFXLE1BQU07QUFBQSxNQUN2RztBQUFBLE1BQ0EsVUFBVTtBQUFBLE1BQ1YsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2Isa0JBQWtCO0FBQUE7QUFBQSxNQUNsQix1QkFBdUI7QUFBQSxNQUN2QixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksT0FBTyxPQUFPLGlCQUFpQixNQUFNLFVBQVUsSUFBSSxLQUFNLElBQUksS0FBSztBQUFBLFFBQ3hFLEVBQUUsSUFBSSxPQUFPLE9BQU8sYUFBYSxNQUFNLFVBQVUsSUFBSSxNQUFNLElBQUksS0FBSztBQUFBLFFBQ3BFLEVBQUUsSUFBSSxPQUFPLE9BQU8sU0FBUyxNQUFNLFVBQVUsSUFBSSxLQUFNLElBQUksS0FBSztBQUFBLFFBQ2hFLEVBQUUsSUFBSSxPQUFPLE9BQU8sWUFBWSxNQUFNLFVBQVUsSUFBSSxNQUFNLElBQUksSUFBSztBQUFBLFFBQ25FLEVBQUUsSUFBSSxPQUFPLE9BQU8sVUFBVSxNQUFNLFVBQVUsSUFBSSxNQUFNLElBQUksS0FBSztBQUFBLFFBQ2pFLEVBQUUsSUFBSSxPQUFPLE9BQU8sYUFBYSxNQUFNLFVBQVUsSUFBSSxNQUFNLElBQUksS0FBSztBQUFBLFFBQ3BFLEVBQUUsSUFBSSxPQUFPLE9BQU8sYUFBYSxNQUFNLFVBQVUsSUFBSSxNQUFNLElBQUksS0FBSztBQUFBLFFBQ3BFLEVBQUUsSUFBSSxPQUFPLE9BQU8sWUFBWSxNQUFNLFVBQVUsSUFBSSxNQUFNLElBQUksS0FBSztBQUFBLFFBQ25FLEVBQUUsSUFBSSxPQUFPLE9BQU8sZ0JBQWdCLE1BQU0sUUFBUSxJQUFJLE1BQU0sSUFBSSxLQUFLO0FBQUEsTUFDdkU7QUFBQSxNQUNBLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsTUFBTSxrQkFBa0IsTUFBTSxZQUFZLEtBQUs7QUFBQSxRQUM5RyxFQUFFLElBQUksV0FBVyxNQUFNLE9BQU8sSUFBSSxPQUFPLFVBQVUsR0FBRyxTQUFTLEtBQUs7QUFBQSxRQUNwRSxFQUFFLElBQUksV0FBVyxNQUFNLE9BQU8sSUFBSSxPQUFPLFVBQVUsR0FBRyxTQUFTLEdBQUssa0JBQWtCLE1BQU0sWUFBWSxLQUFLO0FBQUEsUUFDN0csRUFBRSxJQUFJLFdBQVcsTUFBTSxPQUFPLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxLQUFLO0FBQUEsUUFDcEUsRUFBRSxJQUFJLFdBQVcsTUFBTSxPQUFPLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxLQUFLLFlBQVksS0FBSztBQUFBLFFBQ3JGLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsTUFBTSxrQkFBa0IsS0FBSztBQUFBLFFBQzVGLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsS0FBSztBQUFBLFFBQ3BFLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsRUFBSTtBQUFBLFFBQ25FLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsS0FBSyxZQUFZLEtBQUs7QUFBQSxRQUNyRixFQUFFLElBQUksV0FBVyxNQUFNLE9BQU8sSUFBSSxPQUFPLFVBQVUsR0FBRyxTQUFTLE1BQU0sWUFBWSxLQUFLO0FBQUEsUUFDdEYsRUFBRSxJQUFJLFdBQVcsTUFBTSxPQUFPLElBQUksT0FBTyxVQUFVLEdBQUcsU0FBUyxNQUFNLFlBQVksS0FBSztBQUFBLFFBQ3RGLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsS0FBSztBQUFBLFFBQ3BFLEVBQUUsSUFBSSxXQUFXLE1BQU0sT0FBTyxJQUFJLE9BQU8sVUFBVSxHQUFHLFNBQVMsTUFBTSxrQkFBa0IsS0FBSztBQUFBLE1BQzlGO0FBQUEsTUFDQSxXQUFXO0FBQUEsUUFDVDtBQUFBLFVBQ0UsUUFBUTtBQUFBLFVBQ1IsaUJBQWlCO0FBQUEsVUFDakIsbUJBQW1CO0FBQUEsVUFDbkIsVUFBVTtBQUFBLFVBQ1YsYUFBYTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBQUEsTUFDQSxjQUFjO0FBQUEsTUFDZCxhQUNFO0FBQUEsSUFDSjtBQUFBLEVBQ0Y7OztBQzVKQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5QyxhQUFPLEtBQUssTUFBTSxHQUFHO0FBQUEsSUFDdkIsUUFBUTtBQUNOLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUVBLFdBQVMsa0JBQWtCLEtBQWEsT0FBc0I7QUFDNUQsUUFBSTtBQUNGLFVBQUksVUFBVSxRQUFXO0FBQ3ZCLG1CQUFXLGNBQWMsV0FBVyxHQUFHO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFlBQU0sYUFBYSxLQUFLLFVBQVUsS0FBSztBQUN2QyxVQUFJLGVBQWUsUUFBVztBQUM1QixtQkFBVyxjQUFjLFFBQVEsS0FBSyxVQUFVO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQU1BLGlCQUFzQixVQUFhLEtBQWEsY0FBNkI7QUFDM0UsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU07QUFBQSxVQUFnQjtBQUFBLFVBQVMsTUFDM0MsUUFBUSxJQUFPLEtBQUssWUFBWTtBQUFBLFFBQ2xDO0FBQ0EsZUFBTyxVQUFVLFFBQVEsVUFBVSxTQUFZLGVBQWU7QUFBQSxNQUNoRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxXQUFPLGlCQUFpQixLQUFLLFlBQVk7QUFBQSxFQUMzQztBQU1BLGlCQUFzQixVQUFhLEtBQWEsT0FBc0I7QUFDcEUsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsZUFBTyxNQUFNLGdCQUFnQixTQUFTLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDckUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0Esc0JBQWtCLEtBQUssS0FBSztBQUM1QixXQUFPO0FBQUEsRUFDVDs7O0FDeEZBLFdBQVMsUUFBUSxHQUFtQjtBQUNsQyxXQUFPLE9BQU8sU0FBUyxDQUFDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDLElBQUk7QUFBQSxFQUM1RDtBQUVBLGlCQUFlLGNBQWMsS0FBc0M7QUFDakUsVUFBTSxNQUFNLE1BQU0sVUFBMEIsS0FBSyxJQUFJO0FBQ3JELFdBQU8sT0FBTyxRQUFRLFlBQVksTUFBTTtBQUFBLEVBQzFDO0FBRUEsV0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsU0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLEVBQzNCO0FBR08sV0FBUyxZQUFZLFVBQXdCLENBQUMsR0FBaUI7QUFDcEUsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxTQUFTLEtBQUs7QUFDMUMsVUFBTSxpQkFBaUIsUUFBUTtBQUMvQixVQUFNLHFCQUFxQixLQUFLLElBQUksR0FBRyxRQUFRLHNCQUFzQixFQUFFO0FBQ3ZFLFVBQU0sTUFBTSxRQUFRLFFBQVEsTUFBTSxZQUFZLElBQUk7QUFFbEQsUUFBSSxNQUEyQjtBQUMvQixRQUFJLGFBQThCO0FBQ2xDLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFdBQVc7QUFDZixRQUFJLG9CQUFvQjtBQUV4QixVQUFNLFdBQVcsb0JBQUksSUFBeUI7QUFDOUMsVUFBTSxVQUFVLG9CQUFJLElBQXlCO0FBQzdDLFVBQU0sZUFBZSxvQkFBSSxJQUEyQjtBQUNwRCxVQUFNLGlCQUFpQixvQkFBSSxJQUFZO0FBQ3ZDLFVBQU0saUJBQWlCLG9CQUFJLElBQXlDO0FBQ3BFLFVBQU0sWUFBWSxvQkFBSSxJQUFvQjtBQUUxQyxRQUFJLGFBSU87QUFDWCxRQUFJLGFBQXlEO0FBQzdELFFBQUksZ0JBQStCO0FBQ25DLFFBQUksZ0JBQWdCO0FBRXBCLFFBQUksZ0JBQWdCO0FBQ2xCLFdBQUssY0FBYyxjQUFjLEVBQUUsS0FBSyxDQUFDLFVBQVU7QUFDakQsWUFBSSxDQUFDLFlBQVksQ0FBQyxxQkFBcUIsVUFBVSxNQUFNO0FBQ3JELGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsWUFBa0I7QUFDekIsVUFBSSxXQUFZLFlBQVcsS0FBSyxRQUFRLFFBQVEsSUFBSTtBQUNwRCxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFDbEMsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQUEsSUFDcEM7QUFFQSxhQUFTLGdCQUFxQztBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUNyQixVQUFJLElBQUssUUFBTztBQUNoQixZQUFNLE9BQ0osUUFBUSxrQkFDUCxNQUFNO0FBQ0wsY0FBTSxXQUNKLFdBQVcsZ0JBQ1YsV0FDRTtBQUNMLFlBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLDBCQUEwQjtBQUN6RCxlQUFPLElBQUksU0FBUztBQUFBLE1BQ3RCO0FBQ0YsVUFBSTtBQUNGLGNBQU0sS0FBSztBQUNYLHFCQUFhLElBQUksV0FBVztBQUM1QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsbUJBQVcsUUFBUSxJQUFJLFdBQVc7QUFDbEMsa0JBQVU7QUFDVixlQUFPO0FBQUEsTUFDVCxRQUFRO0FBQ04sY0FBTTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLFdBQVcsS0FBZ0Q7QUFDeEUsVUFBSTtBQUVGLGNBQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxHQUFHLENBQUM7QUFDbkMsWUFBSSxDQUFDLElBQUksR0FBSSxRQUFPO0FBQ3BCLGVBQU8sTUFBTSxJQUFJLFlBQVk7QUFBQSxNQUMvQixRQUFRO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsY0FBYyxVQUErQztBQUMxRSxVQUFJLFNBQVUsUUFBTztBQUNyQixZQUFNLFNBQVMsUUFBUSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxPQUFRLFFBQU87QUFDbkIsWUFBTSxXQUFXLGVBQWUsSUFBSSxRQUFRO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBRXJCLFlBQU0sUUFBUSxZQUFZO0FBQ3hCLFlBQUk7QUFDRixnQkFBTSxjQUFjLGFBQWEsSUFBSSxRQUFRO0FBQzdDLGNBQUksYUFBYTtBQUNmLGtCQUFNO0FBQ04sZ0JBQUksU0FBVSxRQUFPO0FBQ3JCLGtCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsZ0JBQUksVUFBVyxRQUFPO0FBQUEsVUFDeEI7QUFDQSxnQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBSSxDQUFDLFNBQVUsUUFBTztBQUN0QixjQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVE7QUFDakMsY0FBSSxDQUFDLE9BQU87QUFDVixnQkFBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsa0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxnQkFBSSxDQUFDLFdBQVcsU0FBVSxRQUFPO0FBQ2pDLG9CQUFRO0FBQUEsVUFDVjtBQUVBLGdCQUFNLE1BQU0sTUFBTSxTQUFTLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3pELGNBQUksU0FBVSxRQUFPO0FBQ3JCLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixrQkFBUSxJQUFJLFVBQVUsR0FBRztBQUN6QixpQkFBTztBQUFBLFFBQ1QsUUFBUTtBQUNOLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixpQkFBTztBQUFBLFFBQ1QsVUFBRTtBQUNBLHlCQUFlLE9BQU8sUUFBUTtBQUFBLFFBQ2hDO0FBQUEsTUFDRixHQUFHO0FBQ0gscUJBQWUsSUFBSSxVQUFVLElBQUk7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFFQSxhQUFTLFFBQVEsU0FBUyxHQUFTO0FBQ2pDO0FBQ0EsbUJBQWE7QUFDYixzQkFBZ0I7QUFDaEIsVUFBSSxDQUFDLFdBQVk7QUFDakIsWUFBTSxTQUFTO0FBQ2YsbUJBQWE7QUFDYixVQUFJO0FBQ0YsWUFBSSxTQUFTLEtBQUssT0FBTyxPQUFPLEtBQUssS0FBSyx5QkFBeUI7QUFDakUsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGlCQUFPLEtBQUssS0FBSyxpQkFBaUIsT0FBTyxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQzNELGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsR0FBRyxJQUFJLFNBQVMsR0FBSTtBQUM3RCxpQkFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUN0QyxPQUFPO0FBQ0wsaUJBQU8sT0FBTyxLQUFLO0FBQUEsUUFDckI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLGFBQVMsWUFBWSxLQUFhLE1BQXNCLEtBQW1CO0FBQ3pFLHNCQUFnQjtBQUNoQixXQUFLLGNBQWMsR0FBRyxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxpQkFBaUIsa0JBQWtCLEtBQUs7QUFDbEQsMEJBQWdCO0FBQUEsUUFDbEI7QUFDQSxZQUFJLFlBQVksUUFBUSxpQkFBaUIsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFNBQVM7QUFDcEU7QUFBQSxRQUNGO0FBQ0EsWUFBSSxJQUFJLFVBQVUsYUFBYTtBQUM3Qix1QkFBYSxFQUFDLEtBQUssS0FBSTtBQUN2QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFlBQVksUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxlQUFPLFNBQVM7QUFDaEIsZUFBTyxPQUFPLEtBQUssUUFBUTtBQUMzQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDM0MsWUFBSSxTQUFTLEtBQUssS0FBSyxLQUFLLHlCQUF5QjtBQUNuRCxnQkFBTSxJQUFJLElBQUk7QUFDZCxlQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUMvQixlQUFLLEtBQUssd0JBQXdCLFdBQVcsSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUNoRSxPQUFPO0FBQ0wsZUFBSyxLQUFLLFFBQVE7QUFBQSxRQUNwQjtBQUNBLGVBQU8sVUFBVSxNQUFNO0FBQ3JCLGNBQUksWUFBWSxXQUFXLFFBQVE7QUFDakMseUJBQWE7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUNBLGVBQU8sTUFBTTtBQUNiLHFCQUFhLEVBQUMsS0FBSyxRQUFRLEtBQUk7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsUUFBUSxVQUFrQixPQUF1QixDQUFDLEdBQVM7QUFDbEUsVUFBSSxTQUFVO0FBQ2QsVUFBSSxZQUFZLFFBQVEsWUFBWSxrQkFBa0IsU0FBVTtBQUNoRSxjQUFRLEtBQUssVUFBVSxDQUFDO0FBQ3hCLFlBQU0sTUFBTSxFQUFFO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGFBQWE7QUFDL0MscUJBQWEsRUFBQyxLQUFLLFVBQVUsS0FBSTtBQUNqQztBQUFBLE1BQ0Y7QUFDQSxrQkFBWSxVQUFVLE1BQU0sR0FBRztBQUFBLElBQ2pDO0FBRUEsbUJBQWUsU0FBd0I7QUFDckMsVUFBSSxTQUFVO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFNBQVU7QUFDZixVQUFJLFNBQVMsVUFBVSxhQUFhO0FBQ2xDLFlBQUk7QUFDRixnQkFBTSxTQUFTLE9BQU87QUFBQSxRQUN4QixRQUFRO0FBQ047QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsY0FBTSxNQUFNO0FBQ1osWUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixnQkFBTSxFQUFDLEtBQUssS0FBSSxJQUFJO0FBQ3BCLHVCQUFhO0FBQ2Isc0JBQVksS0FBSyxNQUFNLGFBQWE7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sTUFBTyxXQUFpQztBQUM5QyxRQUFJLEtBQUssa0JBQWtCO0FBQ3pCLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFDQSxVQUFJLGlCQUFpQixlQUFlLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQ3JFLFVBQUksaUJBQWlCLFdBQVcsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFBQSxJQUNuRTtBQUVBLFdBQU87QUFBQSxNQUNMLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBO0FBQUEsTUFDQSxNQUFNLEtBQUssUUFBUTtBQUNqQixZQUFJLFNBQVUsUUFBTyxFQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBQztBQUM3RCxjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLHFCQUFPLEtBQUssR0FBRztBQUFBLFlBQ2pCLEdBQUc7QUFDSCxrQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGtCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQyw2QkFBYSxPQUFPLEdBQUc7QUFBQSxjQUN6QjtBQUFBLFlBQ0YsQ0FBQztBQUNELHlCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSDtBQUNBLGVBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsWUFBSSxZQUFZLE1BQU87QUFDdkIsY0FBTSxXQUFXLGNBQWM7QUFDL0IsWUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsWUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGtCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLGFBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsY0FBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixpQkFBTyxTQUFTO0FBQ2hCLGdCQUFNLFdBQVcsS0FBSyxRQUFRO0FBQzlCLGdCQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLG1CQUFPLGFBQWEsUUFDbEIsU0FBUyxJQUNMLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLE1BQU0sSUFDMUQ7QUFBQSxVQUNSO0FBQ0EsZUFBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxpQkFBTyxRQUFRLElBQUk7QUFDbkIsZUFBSyxRQUFRLE9BQU87QUFDcEIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLDRCQUFvQjtBQUNwQixnQkFBUSxRQUFRLElBQUk7QUFDcEIsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQUEsTUFDMUQ7QUFBQSxNQUNBLGFBQWE7QUFDWCw0QkFBb0I7QUFDcEIsZ0JBQVEsQ0FBQztBQUNULGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQUEsTUFDZixhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFVBQVU7QUFDUixtQkFBVztBQUNYLGdCQUFRO0FBQ1IsY0FBTSxNQUFNO0FBQ1osY0FBTSxVQUFVO0FBQ2hCLGNBQU07QUFDTixxQkFBYTtBQUNiLGtCQUFVO0FBQ1Ysa0JBQVU7QUFDVixhQUFLLFNBQVMsUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQy9hQSxNQUFNLFlBQU4sTUFBZ0I7QUFBQSxJQUNOO0FBQUEsSUFDQSxTQUFTO0FBQUEsSUFDVCxpQkFBdUM7QUFBQSxJQUN2QyxhQUFhO0FBQUEsSUFFckIsY0FBYztBQUNaLFdBQUssVUFBVSxZQUFZO0FBQUEsUUFDekIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsZ0JBQWdCO0FBQUEsUUFDaEIsb0JBQW9CO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGlCQUF1QjtBQUM1QixXQUFLLFFBQVEsT0FBTztBQUNwQixVQUFJLENBQUMsS0FBSyxnQkFBZ0I7QUFDeEIsYUFBSyxpQkFBaUIsS0FBSyxRQUN4QixLQUFLO0FBQUEsVUFDSixLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQUEsVUFDTCxRQUFRO0FBQUEsVUFDUixTQUFTO0FBQUEsVUFDVCxXQUFXO0FBQUEsVUFDWCxNQUFNO0FBQUEsVUFDTixRQUFRO0FBQUEsVUFDUixLQUFLO0FBQUEsVUFDTCxLQUFLO0FBQUEsVUFDTCxPQUFPO0FBQUEsUUFDVCxDQUFDLEVBQ0EsS0FBSyxNQUFNO0FBQ1YsZUFBSyxTQUFTO0FBQ2QsY0FBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixpQkFBSyxhQUFhO0FBQ2xCLGlCQUFLLFFBQVEsUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLFVBQ3ZFO0FBQUEsUUFDRixDQUFDLEVBQ0EsTUFBTSxNQUFNO0FBQUEsUUFFYixDQUFDO0FBQUEsTUFDTCxXQUFXLEtBQUssVUFBVSxDQUFDLEtBQUssWUFBWTtBQUMxQyxhQUFLLGFBQWE7QUFDbEIsYUFBSyxRQUFRLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUN2RTtBQUFBLElBQ0Y7QUFBQSxJQUVPLFFBQVEsS0FBYSxNQUFrRTtBQUM1RixVQUFJLENBQUMsS0FBSyxPQUFRO0FBQ2xCLFdBQUssUUFBUSxRQUFRLEtBQUssSUFBSTtBQUFBLElBQ2hDO0FBQUEsSUFFTyxhQUFzQjtBQUMzQixXQUFLLFFBQVEsT0FBTztBQUNwQixZQUFNLFFBQVEsS0FBSyxRQUFRLFdBQVc7QUFDdEMsVUFBSSxDQUFDLFNBQVMsS0FBSyxVQUFVLENBQUMsS0FBSyxZQUFZO0FBQzdDLGFBQUssYUFBYTtBQUNsQixhQUFLLFFBQVEsUUFBUSxPQUFPLEVBQUUsTUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksQ0FBQztBQUFBLE1BQ3ZFO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLFVBQW1CO0FBQ3hCLGFBQU8sS0FBSyxRQUFRLFFBQVE7QUFBQSxJQUM5QjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLFlBQVksSUFBSSxVQUFVOzs7QUp6QnZDLE1BQU0sZ0JBQWdCO0FBQUEsSUFDcEI7QUFBQSxJQUFVO0FBQUEsSUFBVTtBQUFBLElBQVU7QUFBQSxJQUFVO0FBQUEsSUFBVTtBQUFBLElBQVU7QUFBQSxJQUFVO0FBQUEsSUFBVTtBQUFBLEVBQ2xGO0FBRU8sTUFBTSxZQUFOLGNBQXdCLGNBQUFDLFFBQU8sTUFBTTtBQUFBLElBQ2xDO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsY0FBYyxvQkFBSSxJQUF3QjtBQUFBLElBQzFDLFFBQVEsb0JBQUksSUFBeUI7QUFBQSxJQUNyQyxnQkFBZ0MsQ0FBQztBQUFBLElBQ2pDLFNBQXdCLENBQUM7QUFBQSxJQUN6QixVQUEwQixDQUFDO0FBQUEsSUFFM0IsZUFBNEIsT0FBTyxDQUFDO0FBQUEsSUFDcEMsYUFBYTtBQUFBLElBQ2IsU0FBc0I7QUFBQSxJQUN0QixRQUFzQjtBQUFBLElBQ3RCLFlBQVk7QUFBQSxJQUNaLGNBQWM7QUFBQSxJQUNkLGVBQWU7QUFBQSxJQUVmLFlBQVk7QUFBQSxJQUNaLGFBQWdDLENBQUM7QUFBQSxJQUNqQyxhQUF1QixDQUFDO0FBQUE7QUFBQSxJQUN4QixhQUFhO0FBQUEsSUFDYixlQUFlO0FBQUEsSUFDZixRQUFRO0FBQUEsSUFFUixvQkFBb0I7QUFBQSxJQUNwQixlQUFlO0FBQUEsSUFDZixnQkFBZ0I7QUFBQSxJQUNoQixXQUFXO0FBQUEsSUFDWCxnQkFBZ0Isb0JBQUksSUFBWTtBQUFBLElBQ2hDLG9CQUFvQjtBQUFBLElBRXBCLFlBQVk7QUFBQSxJQUNaLFlBQVksRUFBRSxHQUFHLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSyxHQUFHLElBQUk7QUFBQSxJQUMzQyxvQkFBb0IsTUFBTSxLQUFLLFlBQVk7QUFBQSxJQUVuRCxjQUFjO0FBQ1osWUFBTSxFQUFFLEtBQUssWUFBWSxDQUFDO0FBQUEsSUFDNUI7QUFBQSxJQUVPLGFBQWEsSUFBMEI7QUFDNUMsV0FBSyxZQUFZO0FBQUEsSUFDbkI7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLFdBQUssS0FBSyxNQUFNLGFBQWEsa0NBQWtDO0FBQy9ELFdBQUssS0FBSyxNQUFNLGVBQWUsZ0NBQWdDO0FBQy9ELFdBQUssS0FBSyxNQUFNLGVBQWUsZ0NBQWdDO0FBQy9ELFdBQUssS0FBSyxNQUFNLGFBQWEsOEJBQThCO0FBQUEsSUFDN0Q7QUFBQSxJQUVPLFNBQWU7QUFFcEIsV0FBSyxZQUFZLE1BQU07QUFDdkIsV0FBSyxNQUFNLE1BQU07QUFDakIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssU0FBUyxDQUFDO0FBQ2YsV0FBSyxVQUFVLENBQUM7QUFDaEIsV0FBSyxZQUFZO0FBRWpCLFdBQUssVUFBVSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsV0FBVyxFQUFFLFVBQVUsS0FBSyxHQUFHLEVBQUUsU0FBUyxDQUFDO0FBQy9FLFdBQUssZUFBZSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUNsRCxXQUFLLGFBQWEsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFDaEQsV0FBSyxpQkFBaUIsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFHcEQsV0FBSyxjQUFjLE9BQU8sQ0FBQyxDQUFDO0FBQzVCLFdBQUssWUFBWTtBQUVqQixXQUFLLE1BQU0sR0FBRyxlQUFlLENBQUMsWUFBa0M7QUFDOUQsa0JBQVUsZUFBZTtBQUN6QixZQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssVUFBVztBQUNqRCxZQUFJLEtBQUssVUFBVSxVQUFXO0FBQzlCLGFBQUssZUFBZSxRQUFRLEdBQUcsUUFBUSxDQUFDO0FBQUEsTUFDMUMsQ0FBQztBQUVELFdBQUssTUFBTSxHQUFHLFVBQVUsS0FBSyxpQkFBaUI7QUFDOUMsV0FBSyxPQUFPLEtBQUssWUFBWSxNQUFNO0FBQ2pDLGFBQUssTUFBTSxJQUFJLFVBQVUsS0FBSyxpQkFBaUI7QUFBQSxNQUNqRCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sWUFBWSxVQUFrQixZQUFnQztBQUNuRSxXQUFLLGFBQWEsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLE9BQU8sU0FBUyxHQUFHLFFBQVEsQ0FBQztBQUNuRSxXQUFLLGVBQWUsT0FBTyxLQUFLLFVBQVU7QUFDMUMsV0FBSyxTQUFTO0FBQ2QsV0FBSyxRQUFRO0FBQ2IsV0FBSyxZQUFZO0FBQ2pCLFdBQUssY0FBYztBQUNuQixXQUFLLGVBQWU7QUFDcEIsV0FBSyxZQUFZLEtBQUssYUFBYTtBQUNuQyxXQUFLLGFBQWE7QUFDbEIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssUUFBUTtBQUNiLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssZUFBZTtBQUNwQixXQUFLLGNBQWMsTUFBTTtBQUV6QixXQUFLLGFBQWEsTUFBTSxLQUFLLEVBQUUsUUFBUSxLQUFLLGFBQWEsWUFBWSxHQUFHLE1BQU0sUUFBUTtBQUN0RixXQUFLLGFBQWEsTUFBTSxLQUFLLEVBQUUsUUFBUSxLQUFLLGFBQWEsWUFBWSxHQUFHLE1BQU0sQ0FBQztBQUUvRSxXQUFLLGFBQWE7QUFDbEIsV0FBSyxjQUFjLEtBQUssWUFBWTtBQUNwQyxXQUFLLFlBQVk7QUFDakIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLGdCQUFzQjtBQUMzQixXQUFLLFNBQVM7QUFDZCxXQUFLLFFBQVE7QUFDYixXQUFLLFlBQVk7QUFDakIsV0FBSyxlQUFlO0FBQ3BCLFdBQUssYUFBYTtBQUNsQixXQUFLLGNBQWMsT0FBTyxDQUFDLENBQUM7QUFDNUIsV0FBSyxZQUFZO0FBQ2pCLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFTyxTQUFTLE9BQTJCO0FBQ3pDLFdBQUssUUFBUTtBQUNiLFdBQUssVUFBVTtBQUFBLElBQ2pCO0FBQUEsSUFFTyxVQUFVLFFBQXVCO0FBQ3RDLFdBQUssWUFBWTtBQUFBLElBQ25CO0FBQUEsSUFFTyxrQkFBd0I7QUFDN0IsV0FBSyxjQUFjO0FBQ25CLFdBQUssUUFBUTtBQUNiLFdBQUssZUFBZTtBQUNwQixXQUFLLFNBQVM7QUFDZCxXQUFLLGVBQWU7QUFDcEIsV0FBSyxVQUFVO0FBQUEsSUFDakI7QUFBQSxJQUVPLGFBQWEsTUFBb0I7QUFDdEMsV0FBSyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLENBQUMsQ0FBQztBQUMxRCxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRU8sc0JBQThCO0FBQ25DLFVBQUksUUFBUTtBQUNaLGVBQVMsSUFBSSxHQUFHLElBQUksS0FBSyxXQUFXLFFBQVEsS0FBSztBQUMvQyxZQUFJLEtBQUssV0FBVyxDQUFDLE1BQU0sV0FBVztBQUNwQyxlQUFLLFdBQVcsQ0FBQyxJQUFJO0FBQ3JCLGVBQUssV0FBVyxDQUFDLElBQUk7QUFDckI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksUUFBUSxHQUFHO0FBQ2IsYUFBSyxTQUFTLFFBQVE7QUFDdEIsa0JBQVUsUUFBUSxRQUFRO0FBQzFCLGFBQUssVUFBVTtBQUFBLE1BQ2pCO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVPLHlCQUErQjtBQUNwQyxpQkFBVyxPQUFPLEtBQUssYUFBYSxXQUFXO0FBQzdDLFlBQUksQ0FBQyxLQUFLLGNBQWMsSUFBSSxJQUFJLE1BQU0sR0FBRztBQUN2QyxlQUFLLGdCQUFnQixJQUFJLFFBQVEsSUFBSSxVQUFVLElBQUksV0FBVztBQUM5RDtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRU8sa0JBQW9DO0FBQ3pDLFlBQU0sVUFBVSxLQUFLLGFBQWEsTUFBTSxLQUFLLENBQUMsTUFBTSxFQUFFLFNBQVMsUUFBUTtBQUN2RSxZQUFNLFNBQVMsVUFBVSxLQUFLLFlBQVksSUFBSSxRQUFRLEVBQUUsSUFBSTtBQUM1RCxZQUFNLFdBQVcsS0FBSyxjQUFjLE9BQU8sQ0FBQyxNQUFNLENBQUMsRUFBRSxPQUFPLEtBQUssRUFBRTtBQUNuRSxhQUFPO0FBQUEsUUFDTCxRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osWUFBWSxLQUFLO0FBQUEsUUFDakIsU0FBUyxLQUFLLGFBQWE7QUFBQSxRQUMzQixPQUFPLEtBQUs7QUFBQSxRQUNaLE9BQU87QUFBQSxRQUNQLGFBQWEsS0FBSztBQUFBLFFBQ2xCLFdBQVcsS0FBSztBQUFBLFFBQ2hCLFlBQVksS0FBSztBQUFBLFFBQ2pCLGNBQWMsS0FBSyxhQUFhO0FBQUEsUUFDaEMsY0FBYyxLQUFLO0FBQUEsUUFDbkIsZUFBZTtBQUFBLFFBQ2YsVUFBVSxNQUFNLEtBQUssS0FBSyxhQUFhO0FBQUEsUUFDdkMsUUFBUTtBQUFBLFVBQ04sR0FBRyxTQUFTLEtBQUssTUFBTSxPQUFPLENBQUMsSUFBSTtBQUFBLFVBQ25DLEdBQUcsU0FBUyxLQUFLLE1BQU0sT0FBTyxDQUFDLElBQUk7QUFBQSxVQUNuQyxXQUFXLEtBQUs7QUFBQSxRQUNsQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFTyxJQUFJLFNBQXVCO0FBQ2hDLFlBQU0sT0FBTyxJQUFJO0FBQ2pCLFlBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxJQUFJLENBQUM7QUFDcEQsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsYUFBSyxlQUFlLElBQUk7QUFBQSxNQUMxQjtBQUNBLFdBQUssb0JBQW9CO0FBQUEsSUFDM0I7QUFBQSxJQUVPLE9BQU8sT0FBZSxTQUF1QjtBQUNsRCxZQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sVUFBVSxHQUFJO0FBQ3hDLFdBQUssZUFBZSxFQUFFO0FBQ3RCLFdBQUssb0JBQW9CO0FBQUEsSUFDM0I7QUFBQSxJQUVRLGNBQWMsT0FBMEI7QUFDOUMsaUJBQVcsTUFBTSxLQUFLLFlBQVksT0FBTyxHQUFHO0FBQzFDLFdBQUcsT0FBTyxRQUFRO0FBQ2xCLFdBQUcsTUFBTSxRQUFRO0FBQ2pCLFdBQUcsUUFBUSxRQUFRO0FBQUEsTUFDckI7QUFDQSxXQUFLLFlBQVksTUFBTTtBQUN2QixXQUFLLE1BQU0sTUFBTTtBQUVqQixpQkFBVyxLQUFLLE1BQU0sT0FBTztBQUMzQixjQUFNLFNBQ0osRUFBRSxTQUFTLFdBQVcsZ0JBQWdCLEVBQUUsU0FBUyxTQUFTLGNBQWM7QUFDMUUsY0FBTSxTQUFTLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxNQUFNLEVBQUUsU0FBUyxDQUFDO0FBQ3RELGNBQU0sVUFBVSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUM5QyxjQUFNLFFBQVEsS0FBSyxJQUNoQixLQUFLLEdBQUcsR0FBRyxFQUFFLE9BQU87QUFBQSxVQUNuQixZQUFZO0FBQUEsVUFDWixVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxPQUFPLEVBQUUsU0FBUyxXQUFXLFlBQVksRUFBRSxTQUFTLFNBQVMsWUFBWTtBQUFBLFVBQ3pFLE9BQU87QUFBQSxRQUNULENBQUMsRUFDQSxVQUFVLEtBQUssR0FBRyxFQUNsQixTQUFTLENBQUM7QUFFYixhQUFLLFlBQVksSUFBSSxFQUFFLElBQUksRUFBRSxLQUFLLEdBQUcsR0FBRyxHQUFHLEdBQUcsR0FBRyxRQUFRLE9BQU8sUUFBUSxDQUFDO0FBQUEsTUFDM0U7QUFFQSxpQkFBVyxLQUFLLE1BQU0sT0FBTztBQUMzQixhQUFLLE1BQU0sSUFBSSxFQUFFLElBQUk7QUFBQSxVQUNuQixLQUFLO0FBQUEsVUFDTCxXQUFXLFFBQVEsRUFBRSxnQkFBZ0I7QUFBQSxVQUNyQyxLQUFLO0FBQUEsVUFDTCxNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsUUFDWCxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0Y7QUFBQSxJQUVRLGNBQW9CO0FBQzFCLFlBQU0sSUFBSSxLQUFLLE1BQU07QUFDckIsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixVQUFJLENBQUMsS0FBSyxXQUFXLEtBQUssS0FBSyxLQUFLLEVBQUc7QUFHdkMsWUFBTSxPQUFPO0FBQ2IsWUFBTSxPQUFPO0FBQ2IsWUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLE1BQU0sSUFBSSxJQUFJO0FBQ3pDLFdBQUssUUFBUSxZQUFZLElBQUksR0FBRyxJQUFJLENBQUMsRUFBRSxTQUFTLEtBQUssRUFBRSxTQUFTLElBQUk7QUFFcEUsWUFBTSxhQUFhLElBQUk7QUFDdkIsWUFBTSxtQkFBbUIsSUFBSTtBQUM3QixZQUFNLFNBQVMsbUJBQW1CLEtBQUssYUFBYSxNQUFNO0FBQzFELFlBQU0sWUFBWSxtQkFBbUIsTUFBTSxhQUFhLE1BQU07QUFDOUQsWUFBTSxPQUFPLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLElBQUksS0FBSyxDQUFDO0FBRWpELFdBQUssWUFBWTtBQUFBLFFBQ2YsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLFFBQ0gsR0FBRyxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU8sQ0FBQztBQUFBLFFBQzdCLEdBQUcsS0FBSyxJQUFJLEtBQUssSUFBSSxTQUFTLFNBQVM7QUFBQSxNQUN6QztBQUVBLFlBQU0sa0JBQWtCLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLFVBQVUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxJQUFJLElBQUksQ0FBQztBQUV0RyxpQkFBVyxNQUFNLEtBQUssWUFBWSxPQUFPLEdBQUc7QUFDMUMsV0FBRyxJQUFJLEtBQUssVUFBVSxJQUFJLEdBQUcsSUFBSSxLQUFLLEtBQUssVUFBVTtBQUNyRCxXQUFHLElBQUksS0FBSyxVQUFVLElBQUksR0FBRyxJQUFJLEtBQUssS0FBSyxVQUFVO0FBQ3JELGNBQU0sWUFBWSxHQUFHLElBQUksU0FBUyxXQUFXLElBQU07QUFDbkQsV0FBRyxPQUFPLFlBQVksR0FBRyxHQUFHLEdBQUcsQ0FBQyxFQUFFLGVBQWUsa0JBQWtCLFdBQVcsa0JBQWtCLFNBQVM7QUFFekcsY0FBTSxTQUFTLEdBQUcsSUFBSyxrQkFBa0IsWUFBYSxPQUFPO0FBQzdELGNBQU0sV0FBVyxJQUFJLE1BQU0sU0FBUztBQUNwQyxXQUFHLE1BQU0sWUFBWSxRQUFRLEVBQUUsWUFBWSxHQUFHLEdBQUcsTUFBTTtBQUN2RCxjQUFNLFNBQVMsR0FBRyxNQUFNLFVBQVU7QUFDbEMsV0FBRyxRQUFRLE1BQU07QUFDakIsV0FBRyxRQUFRLFVBQVUsUUFBVSxJQUFJO0FBQ25DLFdBQUcsUUFBUSxVQUFVLEdBQUcsU0FBVSxJQUFJO0FBQ3RDLFdBQUcsUUFBUSxnQkFBZ0IsT0FBTyxJQUFJLEdBQUcsT0FBTyxJQUFJLEdBQUcsT0FBTyxRQUFRLElBQUksT0FBTyxTQUFTLEdBQUcsQ0FBQztBQUM5RixXQUFHLFFBQVEsa0JBQWtCLE9BQU8sSUFBSSxHQUFHLE9BQU8sSUFBSSxHQUFHLE9BQU8sUUFBUSxJQUFJLE9BQU8sU0FBUyxHQUFHLENBQUM7QUFBQSxNQUNsRztBQUVBLFdBQUssb0JBQW9CO0FBQUEsSUFDM0I7QUFBQSxJQUVRLGVBQWUsSUFBWSxJQUFrQjtBQUVuRCxpQkFBVyxNQUFNLEtBQUssWUFBWSxPQUFPLEdBQUc7QUFDMUMsY0FBTSxPQUFPLGNBQUFBLFFBQU8sS0FBSyxTQUFTLFFBQVEsSUFBSSxJQUFJLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDNUQsWUFBSSxRQUFRLElBQUk7QUFDZCxlQUFLLHlCQUF5QixHQUFHLElBQUksRUFBRTtBQUN2QyxlQUFLLFlBQVksR0FBRyxHQUFHLEdBQUcsR0FBRyxTQUFVLEVBQUU7QUFDekMsb0JBQVUsUUFBUSxPQUFPO0FBQ3pCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxVQUFJLFdBQStCO0FBQ25DLFVBQUksV0FBVztBQUNmLGlCQUFXLFFBQVEsS0FBSyxNQUFNLE9BQU8sR0FBRztBQUN0QyxZQUFJLEtBQUssSUFBSztBQUNkLGNBQU0sSUFBSSxLQUFLLFlBQVksSUFBSSxLQUFLLElBQUksSUFBSTtBQUM1QyxjQUFNLElBQUksS0FBSyxZQUFZLElBQUksS0FBSyxJQUFJLEVBQUU7QUFDMUMsWUFBSSxDQUFDLEtBQUssQ0FBQyxFQUFHO0FBQ2QsY0FBTSxJQUFJLEtBQUssdUJBQXVCLElBQUksSUFBSSxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFDaEUsWUFBSSxJQUFJLFVBQVU7QUFDaEIscUJBQVc7QUFDWCxxQkFBVztBQUFBLFFBQ2I7QUFBQSxNQUNGO0FBRUEsVUFBSSxVQUFVO0FBQ1osaUJBQVMsWUFBWSxDQUFDLFNBQVM7QUFDL0IsY0FBTSxJQUFJLEtBQUssWUFBWSxJQUFJLFNBQVMsSUFBSSxJQUFJO0FBQ2hELGNBQU0sSUFBSSxLQUFLLFlBQVksSUFBSSxTQUFTLElBQUksRUFBRTtBQUM5QyxhQUFLLGFBQWEsRUFBRSxJQUFJLEVBQUUsS0FBSyxJQUFJLEVBQUUsSUFBSSxFQUFFLEtBQUssR0FBRyxTQUFTLFlBQVksVUFBVyxTQUFVLEVBQUU7QUFDL0Ysa0JBQVUsUUFBUSxPQUFPO0FBQ3pCLGFBQUssVUFBVTtBQUFBLE1BQ2pCO0FBQUEsSUFDRjtBQUFBLElBRVEseUJBQXlCLFFBQXNCO0FBQ3JELFlBQU0sV0FBVyxNQUFNLEtBQUssS0FBSyxNQUFNLE9BQU8sQ0FBQyxFQUFFO0FBQUEsUUFDL0MsQ0FBQyxNQUFNLENBQUMsRUFBRSxRQUFRLEVBQUUsSUFBSSxTQUFTLFVBQVUsRUFBRSxJQUFJLE9BQU87QUFBQSxNQUMxRDtBQUNBLFVBQUksU0FBUyxXQUFXLEVBQUc7QUFDM0IsWUFBTSxVQUFVLFNBQVMsVUFBVSxDQUFDLE1BQU0sRUFBRSxTQUFTO0FBQ3JELFVBQUksWUFBWSxJQUFJO0FBQ2xCLGlCQUFTLENBQUMsRUFBRSxZQUFZO0FBQUEsTUFDMUIsT0FBTztBQUNMLGlCQUFTLE9BQU8sRUFBRSxZQUFZO0FBQzlCLGtCQUFVLFVBQVUsS0FBSyxTQUFTLE1BQU0sRUFBRSxZQUFZO0FBQUEsTUFDeEQ7QUFDQSxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRVEsZUFBZSxJQUFrQjtBQUN2QyxXQUFLLFlBQVk7QUFHakIsV0FBSyxjQUFjLEVBQUU7QUFHckIsVUFBSSxLQUFLLFdBQVcsU0FBUztBQUMzQixhQUFLLGFBQWE7QUFDbEIsWUFBSSxLQUFLLGFBQWEsS0FBSyxLQUFLLGNBQWMsU0FBUyxHQUFHO0FBQ3hELGVBQUssWUFBWTtBQUNqQixlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBQ0EsYUFBSyxZQUFZLElBQUksSUFBSTtBQUN6QjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLEtBQUssYUFBYSxLQUFLLFVBQVUsYUFBYSxDQUFDLEtBQUssY0FBYztBQUNwRTtBQUFBLE1BQ0Y7QUFFQSxXQUFLLHFCQUFxQjtBQUcxQixpQkFBVyxPQUFPLEtBQUssYUFBYSxXQUFXO0FBQzdDLFlBQ0UsQ0FBQyxLQUFLLGNBQWMsSUFBSSxJQUFJLE1BQU0sTUFDakMsS0FBSyxxQkFBcUIsSUFBSSxtQkFBbUIsS0FBSyxjQUFjLElBQUksb0JBQ3pFO0FBQ0EsZUFBSyxnQkFBZ0IsSUFBSSxRQUFRLElBQUksVUFBVSxJQUFJLFdBQVc7QUFDOUQ7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFlBQU0sU0FBUyxLQUFLLGFBQWE7QUFDakMsVUFBSSxNQUFNO0FBQ1YsaUJBQVcsUUFBUSxLQUFLLE1BQU0sT0FBTyxHQUFHO0FBQ3RDLFlBQUksS0FBSyxLQUFLO0FBQ1osZUFBSyxVQUFVO0FBQUEsUUFDakIsT0FBTztBQUNMLGdCQUFNLE9BQU8sTUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLFdBQVcsTUFBTSxNQUFNLEdBQUc7QUFDakUsZUFBSyxVQUFVLFVBQVUsS0FBSyxJQUFJLFlBQVksSUFBSSxPQUFPLFFBQVE7QUFBQSxRQUNuRTtBQUNBO0FBQUEsTUFDRjtBQUdBLFVBQUksZUFBZTtBQUNuQixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssV0FBVyxRQUFRLEtBQUs7QUFDL0MsWUFBSSxLQUFLLFdBQVcsQ0FBQyxNQUFNLFdBQVc7QUFDcEMsZUFBSyxXQUFXLENBQUMsS0FBSztBQUN0QixjQUFJLEtBQUssV0FBVyxDQUFDLEtBQUssR0FBRztBQUMzQixpQkFBSyxXQUFXLENBQUMsSUFBSTtBQUNyQixpQkFBSyxXQUFXLENBQUMsSUFBSTtBQUNyQixzQkFBVSxRQUFRLFVBQVUsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUM1QywyQkFBZTtBQUFBLFVBQ2pCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxXQUFLLGdCQUFnQjtBQUNyQixZQUFNLGVBQWUsS0FBSyxjQUFjLE9BQU8sQ0FBQyxNQUFNLENBQUMsRUFBRSxPQUFPLEtBQUssRUFBRTtBQUN2RSxVQUFJLEtBQUssZ0JBQWdCLEtBQUssZUFBZSxLQUFLLFdBQVc7QUFDM0QsY0FBTSxnQkFBZ0IsS0FBSyxXQUFXLFVBQVUsQ0FBQyxNQUFNLE1BQU0sUUFBUTtBQUNyRSxZQUFJLGtCQUFrQixJQUFJO0FBQ3hCLGdCQUFNLFdBQVcsS0FBSyxpQkFBaUIsZ0JBQWdCLENBQUM7QUFDeEQsY0FBSSxVQUFVO0FBQ1osaUJBQUssV0FBVyxhQUFhLElBQUk7QUFFakMsaUJBQUssZUFBZSxLQUFLLElBQUksTUFBTSxPQUFPLEtBQUssWUFBWSxJQUFJO0FBQy9ELDJCQUFlO0FBQUEsVUFDakI7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUdBLFlBQU0sZ0JBQWdCLEtBQUssWUFBWSxJQUFJLEtBQUs7QUFFaEQsVUFBSSxnQkFBZ0IsZUFBZTtBQUNqQyxhQUFLLFVBQVU7QUFBQSxNQUNqQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGdCQUFnQixRQUFnQixVQUFrQixhQUEyQjtBQUNuRixXQUFLLGNBQWMsSUFBSSxNQUFNO0FBQzdCLFlBQU0sT0FBTyxLQUFLLE1BQU0sSUFBSSxNQUFNO0FBQ2xDLFVBQUksTUFBTTtBQUNSLGFBQUssTUFBTTtBQUNYLGFBQUssWUFBWTtBQUNqQixjQUFNLElBQUksS0FBSyxZQUFZLElBQUksS0FBSyxJQUFJLElBQUk7QUFDNUMsY0FBTSxJQUFJLEtBQUssWUFBWSxJQUFJLEtBQUssSUFBSSxFQUFFO0FBQzFDLFlBQUksS0FBSyxHQUFHO0FBQ1YsZUFBSyxZQUFZLEVBQUUsSUFBSSxFQUFFLEtBQUssSUFBSSxFQUFFLElBQUksRUFBRSxLQUFLLEdBQUcsVUFBVSxFQUFFO0FBQzlELGVBQUssYUFBYSxFQUFFLElBQUksRUFBRSxLQUFLLElBQUksRUFBRSxJQUFJLEVBQUUsS0FBSyxHQUFHLFVBQVUsRUFBRTtBQUFBLFFBQ2pFO0FBQUEsTUFDRjtBQUdBLGVBQVMsSUFBSSxLQUFLLGNBQWMsU0FBUyxHQUFHLEtBQUssR0FBRyxLQUFLO0FBQ3ZELGNBQU0sS0FBSyxLQUFLLGNBQWMsQ0FBQztBQUMvQixZQUFJLEdBQUcsT0FBTyxXQUFXLFFBQVE7QUFDL0IsY0FBSSxDQUFDLEdBQUcsT0FBTyxPQUFPO0FBQ3BCLGlCQUFLLGtCQUFrQixHQUFHLE9BQU8sTUFBTTtBQUFBLFVBQ3pDO0FBQ0EsYUFBRyxNQUFNLFFBQVE7QUFDakIsZUFBSyxjQUFjLE9BQU8sR0FBRyxDQUFDO0FBQUEsUUFDaEM7QUFBQSxNQUNGO0FBRUEsZ0JBQVUsUUFBUSxXQUFXO0FBQzdCLFlBQU0sWUFBWSxDQUFDLEtBQUs7QUFDeEIsV0FBSyxvQkFBb0I7QUFDekIsV0FBSyxVQUFVO0FBQ2YsV0FBSyxXQUFXLFdBQVcsVUFBVSxhQUFhLFNBQVM7QUFBQSxJQUM3RDtBQUFBLElBRVEsaUJBQWlCLFFBQXlCO0FBQ2hELFlBQU0sTUFBTSxLQUFLLGFBQWEsTUFBTSxLQUFLLENBQUMsTUFBTSxFQUFFLFNBQVMsUUFBUTtBQUNuRSxZQUFNLE1BQU0sS0FBSyxhQUFhLE1BQU0sS0FBSyxDQUFDLE1BQU0sRUFBRSxTQUFTLE1BQU07QUFDakUsVUFBSSxDQUFDLE9BQU8sQ0FBQyxJQUFLLFFBQU87QUFFekIsWUFBTSxTQUFTLEtBQUssY0FBYyxJQUFJLElBQUksSUFBSSxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7QUFDMUQsVUFBSSxDQUFDLE9BQVEsUUFBTztBQUVwQixZQUFNLFFBQVEsZUFBZSxTQUFTLEtBQUssY0FBYyxNQUFNO0FBQy9ELFlBQU0sTUFBb0I7QUFBQSxRQUN4QixJQUFJLEtBQUs7QUFBQSxRQUNUO0FBQUEsUUFDQSxPQUFPO0FBQUEsUUFDUCxlQUFlLElBQUk7QUFBQSxRQUNuQixZQUFZLE9BQU87QUFBQSxRQUNuQixRQUFRLE9BQU8sS0FBSyxJQUFJO0FBQUEsUUFDeEIsVUFBVTtBQUFBLFFBQ1YsU0FBUyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQ2hCO0FBQUEsTUFDRjtBQUNBLFdBQUssZ0JBQWdCLEdBQUc7QUFDeEIsZ0JBQVUsUUFBUSxPQUFPLEVBQUUsTUFBTSxPQUFRLFNBQVMsSUFBSyxLQUFLLENBQUM7QUFDN0QsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLGdCQUFnQixRQUFzQjtBQUM1QyxZQUFNLE1BQU0sS0FBSyxhQUFhLE1BQU0sS0FBSyxDQUFDLE1BQU0sRUFBRSxTQUFTLFFBQVE7QUFDbkUsWUFBTSxNQUFNLEtBQUssYUFBYSxNQUFNLEtBQUssQ0FBQyxNQUFNLEVBQUUsU0FBUyxNQUFNO0FBQ2pFLFVBQUksQ0FBQyxPQUFPLENBQUMsSUFBSztBQUVsQixZQUFNLFNBQVMsS0FBSyxjQUFjLElBQUksSUFBSSxJQUFJLElBQUksQ0FBQyxJQUFJLEVBQUUsQ0FBQztBQUMxRCxVQUFJLENBQUMsT0FBUTtBQUViLFlBQU0sTUFBb0I7QUFBQSxRQUN4QixJQUFJLEtBQUs7QUFBQSxRQUNUO0FBQUEsUUFDQSxPQUFPO0FBQUEsUUFDUCxlQUFlLElBQUk7QUFBQSxRQUNuQixZQUFZLE9BQU87QUFBQSxRQUNuQixRQUFRLE9BQU8sS0FBSyxJQUFJO0FBQUEsUUFDeEIsVUFBVTtBQUFBLFFBQ1YsU0FBUyxDQUFDLElBQUksRUFBRTtBQUFBLFFBQ2hCLE9BQU87QUFBQSxNQUNUO0FBQ0EsV0FBSyxnQkFBZ0IsR0FBRztBQUFBLElBQzFCO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsWUFBTSxNQUFNLEtBQUssYUFBYSxNQUFNLEtBQUssQ0FBQyxNQUFNLEVBQUUsU0FBUyxRQUFRO0FBQ25FLFlBQU0sTUFBTSxLQUFLLGFBQWEsTUFBTSxLQUFLLENBQUMsTUFBTSxFQUFFLFNBQVMsTUFBTTtBQUNqRSxVQUFJLENBQUMsT0FBTyxDQUFDLElBQUs7QUFDbEIsWUFBTSxTQUFTLEtBQUssY0FBYyxJQUFJLElBQUksSUFBSSxJQUFJLENBQUMsSUFBSSxFQUFFLENBQUM7QUFDMUQsVUFBSSxDQUFDLE9BQVE7QUFDYixZQUFNLE9BQVEsS0FBSyxnQkFBZ0IsS0FBSyxJQUFLO0FBQzdDLFlBQU0sTUFBb0I7QUFBQSxRQUN4QixJQUFJLEtBQUs7QUFBQSxRQUNULFFBQVE7QUFBQSxRQUNSLE9BQU87QUFBQSxRQUNQLGVBQWUsSUFBSTtBQUFBLFFBQ25CLFlBQVksT0FBTztBQUFBLFFBQ25CLFFBQVEsT0FBTyxLQUFLLElBQUk7QUFBQSxRQUN4QixVQUFVO0FBQUEsUUFDVixTQUFTLENBQUMsSUFBSSxFQUFFO0FBQUEsUUFDaEIsT0FBTyxjQUFjLE1BQU0sY0FBYyxNQUFNO0FBQUEsTUFDakQ7QUFDQSxXQUFLLGdCQUFnQixHQUFHO0FBQUEsSUFDMUI7QUFBQSxJQUVRLGdCQUFnQixLQUF5QjtBQUMvQyxZQUFNLFFBQVEsS0FBSyxJQUNoQixLQUFLLEdBQUcsR0FBRyxJQUFJLFFBQVEsUUFBUSxJQUFJLElBQUksTUFBTSxJQUFJO0FBQUEsUUFDaEQsWUFBWTtBQUFBLFFBQ1osVUFBVSxJQUFJLFFBQVEsUUFBUTtBQUFBLFFBQzlCLFdBQVc7QUFBQSxRQUNYLE9BQU87QUFBQSxRQUNQLE9BQU87QUFBQSxNQUNULENBQUMsRUFDQSxVQUFVLEtBQUssR0FBRyxFQUNsQixTQUFTLENBQUM7QUFDYixXQUFLLGNBQWMsS0FBSyxFQUFFLFFBQVEsS0FBSyxNQUFNLENBQUM7QUFBQSxJQUNoRDtBQUFBLElBRVEsWUFBWSxJQUFZLFFBQTBCO0FBQ3hELFVBQUksVUFBVTtBQUdkLGlCQUFXLFFBQVEsS0FBSyxNQUFNLE9BQU8sR0FBRztBQUN0QyxhQUFLLE9BQU8sS0FBSztBQUFBLE1BQ25CO0FBQ0EsaUJBQVcsTUFBTSxLQUFLLGVBQWU7QUFDbkMsWUFBSSxDQUFDLEdBQUcsT0FBTyxPQUFPO0FBQ3BCLGdCQUFNLE9BQU8sS0FBSyxNQUFNLElBQUksR0FBRyxPQUFPLE1BQU07QUFDNUMsY0FBSSxLQUFNLE1BQUssUUFBUTtBQUFBLFFBQ3pCO0FBQUEsTUFDRjtBQUVBLFlBQU0sTUFBTSxLQUFLLGFBQWEsTUFBTSxLQUFLLENBQUMsTUFBTSxFQUFFLFNBQVMsUUFBUTtBQUNuRSxZQUFNLE1BQU0sS0FBSyxhQUFhLE1BQU0sS0FBSyxDQUFDLE1BQU0sRUFBRSxTQUFTLE1BQU07QUFDakUsVUFBSSxDQUFDLE9BQU8sQ0FBQyxJQUFLLFFBQU87QUFFekIsZUFBUyxJQUFJLEtBQUssY0FBYyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDdkQsY0FBTSxLQUFLLEtBQUssY0FBYyxDQUFDO0FBQy9CLGNBQU0sTUFBTSxHQUFHO0FBQ2YsY0FBTSxPQUFPLEtBQUssTUFBTSxJQUFJLElBQUksTUFBTTtBQUN0QyxZQUFJLENBQUMsUUFBUSxLQUFLLEtBQUs7QUFDckIsY0FBSSxDQUFDLFVBQVUsQ0FBQyxJQUFJLE9BQU87QUFDekIsaUJBQUssa0JBQWtCLElBQUksTUFBTTtBQUNqQyxzQkFBVTtBQUFBLFVBQ1o7QUFDQSxhQUFHLE1BQU0sUUFBUTtBQUNqQixlQUFLLGNBQWMsT0FBTyxHQUFHLENBQUM7QUFDOUI7QUFBQSxRQUNGO0FBR0EsY0FBTSxXQUFXLEtBQUssT0FBTyxLQUFLLElBQUk7QUFDdEMsY0FBTSxZQUFZLElBQUksUUFBUSxPQUFPLFdBQVcsSUFBSSxLQUFLLElBQUksTUFBTSxJQUFJLFdBQVcsR0FBRyxJQUFJO0FBQ3pGLFlBQUksWUFBYSxLQUFLLEtBQUssSUFBSSxVQUFXO0FBRzFDLFlBQUksQ0FBQyxVQUFVLENBQUMsSUFBSSxTQUFTLFdBQVcsUUFBUSxJQUFJLFdBQVcsUUFBUSxJQUFJLFdBQVcsTUFBTTtBQUUxRixnQkFBTSxhQUFhLEtBQUssSUFBSSxLQUFLLFdBQVcsSUFBSSxJQUFJLEtBQUs7QUFDekQsY0FBSSxLQUFLLE9BQU8sSUFBSSxZQUFZO0FBQzlCLGtCQUFNLE1BQU0sS0FBSyxrQkFBa0IsR0FBRztBQUN0QyxpQkFBSyxXQUFXLElBQUksR0FBRyxJQUFJLEdBQUcsVUFBVSxFQUFFO0FBQzFDLGlCQUFLLGtCQUFrQixJQUFJLE1BQU07QUFDakMsc0JBQVUsUUFBUSxNQUFNO0FBQ3hCLGVBQUcsTUFBTSxRQUFRO0FBQ2pCLGlCQUFLLGNBQWMsT0FBTyxHQUFHLENBQUM7QUFDOUIsc0JBQVU7QUFDVjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBRUEsWUFBSSxJQUFJLFlBQVksR0FBRztBQUNyQixjQUFJLGdCQUFnQixJQUFJO0FBQ3hCLGNBQUksUUFBUSxLQUFLLElBQUksYUFBYTtBQUVsQyxnQkFBTSxXQUFXLElBQUksUUFBUSxJQUFJLEtBQUssSUFBSTtBQUMxQyxjQUFJLElBQUksa0JBQWtCLFVBQVU7QUFFbEMsa0JBQU0sVUFBVSxLQUFLLFlBQVksSUFBSSxRQUFRO0FBQzdDLGdCQUFJLFNBQVM7QUFDWCxtQkFBSyxZQUFZLFFBQVEsR0FBRyxRQUFRLEdBQUcsSUFBSSxRQUFRLFVBQVcsU0FBVSxFQUFFO0FBQUEsWUFDNUU7QUFDQSxlQUFHLE1BQU0sUUFBUTtBQUNqQixpQkFBSyxjQUFjLE9BQU8sR0FBRyxDQUFDO0FBRTlCLGdCQUFJLENBQUMsVUFBVSxDQUFDLElBQUksT0FBTztBQUN6QixtQkFBSyx3QkFBd0IsSUFBSSxNQUFNO0FBQ3ZDLHdCQUFVO0FBQUEsWUFDWjtBQUFBLFVBQ0YsT0FBTztBQUVMLGtCQUFNLE9BQU8sS0FBSyxjQUFjLElBQUksZUFBZSxVQUFVLElBQUksT0FBTztBQUN4RSxnQkFBSSxDQUFDLE1BQU07QUFDVCxrQkFBSSxDQUFDLFVBQVUsQ0FBQyxJQUFJLE9BQU87QUFDekIscUJBQUssa0JBQWtCLElBQUksTUFBTTtBQUNqQywwQkFBVTtBQUFBLGNBQ1o7QUFDQSxpQkFBRyxNQUFNLFFBQVE7QUFDakIsbUJBQUssY0FBYyxPQUFPLEdBQUcsQ0FBQztBQUFBLFlBQ2hDLE9BQU87QUFDTCxrQkFBSSxhQUFhLEtBQUs7QUFDdEIsa0JBQUksU0FBUyxLQUFLLEtBQUssSUFBSTtBQUMzQixrQkFBSSxXQUFXO0FBQ2Ysa0JBQUksQ0FBQyxVQUFVLENBQUMsSUFBSSxPQUFPO0FBQ3pCLDBCQUFVLFFBQVEsT0FBTyxFQUFFLFFBQVEsTUFBTSxRQUFRLEtBQUssQ0FBQztBQUFBLGNBQ3pEO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUVBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSx3QkFBd0IsUUFBc0I7QUFDcEQsWUFBTSxNQUFNLFNBQVM7QUFDckIsVUFBSSxLQUFLLFdBQVcsR0FBRyxNQUFNLFFBQVM7QUFHdEMsV0FBSyxXQUFXLEdBQUcsSUFBSTtBQUN2QixXQUFLLGdCQUFnQixNQUFNO0FBRzNCLFVBQUksYUFBYTtBQUNqQixlQUFTLElBQUksR0FBRyxJQUFJLEtBQUssV0FBVyxRQUFRLEtBQUs7QUFDL0MsWUFBSSxLQUFLLFdBQVcsQ0FBQyxNQUFNLFFBQVM7QUFDcEMsWUFBSSxLQUFLLFdBQVcsQ0FBQyxNQUFNLFlBQVk7QUFDckMsZUFBSyxXQUFXLENBQUMsSUFBSTtBQUNyQjtBQUFBLFFBQ0YsT0FBTztBQUNMO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLGFBQWEsR0FBRztBQUNsQixhQUFLLGFBQWEsS0FBSyxXQUFXLE9BQU8sQ0FBQyxNQUFNLE1BQU0sT0FBTyxFQUFFO0FBQy9ELGFBQUssU0FBUyxhQUFhO0FBQzNCLGtCQUFVLFFBQVEsS0FBSztBQUFBLE1BQ3pCLE9BQU87QUFDTCxrQkFBVSxRQUFRLE9BQU8sRUFBRSxNQUFNLElBQUksQ0FBQztBQUFBLE1BQ3hDO0FBRUEsVUFBSSxLQUFLLGNBQWMsS0FBSyxhQUFhLGFBQWE7QUFDcEQsYUFBSyxRQUFRO0FBQ2IsYUFBSyxlQUFlO0FBQ3BCLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxNQUFNLEtBQUssZUFBZSxFQUFFO0FBQ3RELGFBQUssU0FBUztBQUNkLGtCQUFVLFFBQVEsS0FBSztBQUN2QixhQUFLLFVBQVU7QUFDZixhQUFLLFdBQVcsa0JBQWtCLEtBQUssY0FBYyxLQUFLLE9BQU8sS0FBSyxZQUFZO0FBQUEsTUFDcEY7QUFBQSxJQUNGO0FBQUEsSUFFUSxrQkFBa0IsUUFBc0I7QUFDOUMsWUFBTSxNQUFNLFNBQVM7QUFDckIsVUFBSSxLQUFLLFdBQVcsR0FBRyxNQUFNLFdBQVcsS0FBSyxXQUFXLEdBQUcsTUFBTSxXQUFZO0FBQzdFLFdBQUssV0FBVyxHQUFHLElBQUk7QUFDdkIsV0FBSyxXQUFXLEdBQUcsSUFBSTtBQUN2QixXQUFLO0FBQUEsSUFDUDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQU9RLGNBQ04sUUFDQSxVQUNBLFNBQ2tEO0FBQ2xELFlBQU0sVUFBVSxLQUFLLG9CQUFvQixRQUFRO0FBQ2pELFlBQU0sYUFBd0UsQ0FBQztBQUUvRSxpQkFBVyxRQUFRLEtBQUssTUFBTSxPQUFPLEdBQUc7QUFDdEMsWUFBSSxLQUFLLElBQUs7QUFDZCxZQUFJLGFBQTRCO0FBQ2hDLFlBQUksS0FBSyxJQUFJLFNBQVMsT0FBUSxjQUFhLEtBQUssSUFBSTtBQUFBLGlCQUMzQyxLQUFLLElBQUksT0FBTyxPQUFRLGNBQWEsS0FBSyxJQUFJO0FBQ3ZELFlBQUksQ0FBQyxjQUFjLFFBQVEsU0FBUyxVQUFVLEVBQUc7QUFFakQsY0FBTSxhQUFhLFFBQVEsSUFBSSxVQUFVO0FBQ3pDLFlBQUksZUFBZSxPQUFXO0FBRzlCLFlBQUksT0FBTyxhQUFhLElBQU0sS0FBSyxJQUFJLFVBQVU7QUFFakQsWUFBSSxLQUFLLFdBQVc7QUFDbEIsa0JBQVE7QUFBQSxRQUNWO0FBRUEsY0FBTSxPQUFPLEtBQUssT0FBTyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksUUFBUTtBQUN0RCxZQUFJLFFBQVEsTUFBTTtBQUNoQixrQkFBUSxNQUFNO0FBQUEsUUFDaEIsT0FBTztBQUNMLGtCQUFRLE9BQU87QUFBQSxRQUNqQjtBQUVBLG1CQUFXLEtBQUssRUFBRSxNQUFNLFlBQVksS0FBSyxDQUFDO0FBQUEsTUFDNUM7QUFFQSxVQUFJLFdBQVcsV0FBVyxFQUFHLFFBQU87QUFDcEMsaUJBQVcsS0FBSyxDQUFDLEdBQUcsTUFBTSxFQUFFLE9BQU8sRUFBRSxJQUFJO0FBQ3pDLGFBQU8sRUFBRSxNQUFNLFdBQVcsQ0FBQyxFQUFFLE1BQU0sWUFBWSxXQUFXLENBQUMsRUFBRSxXQUFXO0FBQUEsSUFDMUU7QUFBQSxJQUVRLG9CQUFvQixVQUF1QztBQUNqRSxZQUFNLE9BQU8sb0JBQUksSUFBb0I7QUFDckMsV0FBSyxJQUFJLFVBQVUsQ0FBQztBQUNwQixZQUFNLFFBQWtCLENBQUMsUUFBUTtBQUVqQyxhQUFPLE1BQU0sU0FBUyxHQUFHO0FBQ3ZCLGNBQU0sTUFBTSxNQUFNLE1BQU07QUFDeEIsY0FBTSxPQUFPLEtBQUssSUFBSSxHQUFHO0FBQ3pCLG1CQUFXLFFBQVEsS0FBSyxNQUFNLE9BQU8sR0FBRztBQUN0QyxjQUFJLEtBQUssSUFBSztBQUNkLGNBQUksTUFBcUI7QUFDekIsY0FBSSxLQUFLLElBQUksU0FBUyxJQUFLLE9BQU0sS0FBSyxJQUFJO0FBQUEsbUJBQ2pDLEtBQUssSUFBSSxPQUFPLElBQUssT0FBTSxLQUFLLElBQUk7QUFDN0MsY0FBSSxPQUFPLENBQUMsS0FBSyxJQUFJLEdBQUcsR0FBRztBQUN6QixpQkFBSyxJQUFJLEtBQUssT0FBTyxDQUFDO0FBQ3RCLGtCQUFNLEtBQUssR0FBRztBQUFBLFVBQ2hCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsa0JBQWtCLEtBQTZDO0FBQ3JFLFlBQU0sSUFBSSxLQUFLLFlBQVksSUFBSSxJQUFJLGFBQWE7QUFDaEQsWUFBTSxJQUFJLEtBQUssWUFBWSxJQUFJLElBQUksVUFBVTtBQUM3QyxVQUFJLENBQUMsS0FBSyxDQUFDLEVBQUcsUUFBTyxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFDbEMsYUFBTztBQUFBLFFBQ0wsR0FBRyxjQUFBQSxRQUFPLEtBQUssT0FBTyxFQUFFLEdBQUcsRUFBRSxHQUFHLElBQUksUUFBUTtBQUFBLFFBQzVDLEdBQUcsY0FBQUEsUUFBTyxLQUFLLE9BQU8sRUFBRSxHQUFHLEVBQUUsR0FBRyxJQUFJLFFBQVE7QUFBQSxNQUM5QztBQUFBLElBQ0Y7QUFBQSxJQUVRLHNCQUE0QjtBQUNsQyxVQUFJLENBQUMsS0FBSyxnQkFBZ0IsQ0FBQyxLQUFLLGtCQUFrQixDQUFDLEtBQUssV0FBWTtBQUVwRSxXQUFLLGFBQWEsTUFBTTtBQUN4QixXQUFLLGVBQWUsTUFBTTtBQUMxQixXQUFLLFdBQVcsTUFBTTtBQUd0QixpQkFBVyxRQUFRLEtBQUssTUFBTSxPQUFPLEdBQUc7QUFDdEMsY0FBTSxJQUFJLEtBQUssWUFBWSxJQUFJLEtBQUssSUFBSSxJQUFJO0FBQzVDLGNBQU0sSUFBSSxLQUFLLFlBQVksSUFBSSxLQUFLLElBQUksRUFBRTtBQUMxQyxZQUFJLENBQUMsS0FBSyxDQUFDLEVBQUc7QUFFZCxZQUFJLEtBQUssS0FBSztBQUVaLGVBQUssZUFBZSxLQUFLLGNBQWMsRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxHQUFHLFVBQVUsR0FBRyxJQUFJLENBQUM7QUFDN0UsZ0JBQU0sTUFBTSxFQUFFLElBQUksRUFBRSxLQUFLO0FBQ3pCLGdCQUFNLE1BQU0sRUFBRSxJQUFJLEVBQUUsS0FBSztBQUN6QixnQkFBTSxRQUFRLElBQUksT0FBTyxLQUFLLElBQUksS0FBSyxXQUFXLENBQUM7QUFDbkQsZUFBSyxhQUFhLFVBQVUsU0FBVSxJQUFJO0FBQzFDLGVBQUssYUFBYSxVQUFVLEtBQUssVUFBVSxDQUFDO0FBQzVDLGVBQUssYUFBYSxXQUFXLElBQUksSUFBSSxLQUFLLEtBQUs7QUFDL0MsZUFBSyxhQUFhLGFBQWEsSUFBSSxJQUFJLEtBQUssS0FBSztBQUNqRCxlQUFLLGFBQWEsVUFBVSxLQUFLLFVBQVUsQ0FBQztBQUM1QyxlQUFLLGFBQWEsWUFBWSxLQUFLLEdBQUcsS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLENBQUM7QUFDNUQsZUFBSyxhQUFhLFlBQVksS0FBSyxHQUFHLEtBQUssR0FBRyxLQUFLLEdBQUcsS0FBSyxDQUFDO0FBQzVEO0FBQUEsUUFDRjtBQUVBLGNBQU0sT0FBTyxLQUFLLE9BQU8sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLFFBQVE7QUFDdEQsWUFBSSxZQUFZLEtBQUssWUFBWSxVQUFXO0FBQzVDLFlBQUksWUFBWSxLQUFLLFlBQVksU0FBVztBQUM1QyxZQUFJLFFBQVEsS0FBSyxZQUFZLE1BQU07QUFFbkMsWUFBSSxPQUFPLE1BQU07QUFDZixzQkFBWTtBQUNaLHNCQUFZO0FBQ1osa0JBQVE7QUFBQSxRQUNWLFdBQVcsUUFBUSxNQUFNO0FBQ3ZCLHNCQUFZO0FBQ1osc0JBQVk7QUFDWixrQkFBUTtBQUFBLFFBQ1Y7QUFHQSxhQUFLLGFBQWEsVUFBVSxRQUFRLEdBQUcsV0FBVyxLQUFLLGFBQWEsUUFBUSxPQUFPLE9BQU8sSUFBSTtBQUM5RixhQUFLLGFBQWEsWUFBWSxFQUFFLEdBQUcsRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFFaEQsYUFBSyxhQUFhLFVBQVUsT0FBTyxXQUFXLEtBQUssWUFBWSxPQUFPLElBQUk7QUFDMUUsYUFBSyxhQUFhLFlBQVksRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBR2hELFlBQUksS0FBSyxXQUFXO0FBQ2xCLGdCQUFNLElBQUssS0FBSyxXQUFXLE9BQVE7QUFDbkMsZ0JBQU0sS0FBSyxjQUFBQSxRQUFPLEtBQUssT0FBTyxFQUFFLEdBQUcsRUFBRSxHQUFHLENBQUM7QUFDekMsZ0JBQU0sS0FBSyxjQUFBQSxRQUFPLEtBQUssT0FBTyxFQUFFLEdBQUcsRUFBRSxHQUFHLENBQUM7QUFDekMsZUFBSyxhQUFhLFVBQVUsVUFBVSxHQUFHO0FBQ3pDLGVBQUssYUFBYSxXQUFXLElBQUksSUFBSSxHQUFHO0FBQUEsUUFDMUM7QUFBQSxNQUNGO0FBR0EsaUJBQVcsTUFBTSxLQUFLLFlBQVksT0FBTyxHQUFHO0FBQzFDLFlBQUksR0FBRyxJQUFJLFNBQVMsVUFBVTtBQUM1QixnQkFBTSxTQUFTLEtBQUssS0FBSyxJQUFJLEtBQUssV0FBVyxHQUFHLElBQUk7QUFDcEQsZ0JBQU0sUUFBUSxHQUFHLElBQUksU0FBUyxXQUFXLFdBQVc7QUFDcEQsZUFBSyxXQUFXLFVBQVUsR0FBRyxPQUFPLElBQUk7QUFDeEMsZUFBSyxXQUFXLGFBQWEsR0FBRyxHQUFHLEdBQUcsR0FBRyxNQUFNO0FBQUEsUUFDakQ7QUFBQSxNQUNGO0FBR0EsaUJBQVcsTUFBTSxLQUFLLGVBQWU7QUFDbkMsY0FBTSxNQUFNLEtBQUssa0JBQWtCLEdBQUcsTUFBTTtBQUM1QyxjQUFNLElBQUksR0FBRyxPQUFPLFFBQVEsS0FBSztBQUNqQyxjQUFNLFFBQVEsSUFBSSxNQUFNLEtBQUssSUFBSSxLQUFLLFdBQVcsS0FBSyxHQUFHLE9BQU8sTUFBTTtBQUd0RSxhQUFLLGVBQWUsVUFBVSxHQUFHLE9BQU8sT0FBTyxJQUFJO0FBQ25ELGFBQUssZUFBZSxXQUFXLElBQUksR0FBRyxJQUFJLElBQUksSUFBSSxLQUFLLEtBQUs7QUFFNUQsYUFBSyxlQUFlLFVBQVUsR0FBRyxPQUFPLE9BQU8sSUFBSTtBQUNuRCxhQUFLLGVBQWUsVUFBVSxHQUFHLFVBQVUsR0FBRztBQUM5QyxhQUFLLGVBQWUsV0FBVyxJQUFJLEdBQUcsSUFBSSxHQUFHLENBQUM7QUFDOUMsYUFBSyxlQUFlLGFBQWEsSUFBSSxHQUFHLElBQUksR0FBRyxDQUFDO0FBRWhELFdBQUcsTUFBTSxZQUFZLElBQUksR0FBRyxJQUFJLENBQUM7QUFBQSxNQUNuQztBQUdBLGlCQUFXLE1BQU0sS0FBSyxTQUFTO0FBQzdCLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxHQUFHLE9BQU8sR0FBRyxPQUFPO0FBQzlDLGFBQUssV0FBVyxVQUFVLEtBQUssR0FBRyxPQUFPLFFBQVEsSUFBSTtBQUNyRCxhQUFLLFdBQVcsYUFBYSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsTUFBTTtBQUFBLE1BQ3BEO0FBQ0EsaUJBQVcsTUFBTSxLQUFLLFFBQVE7QUFDNUIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEdBQUcsT0FBTyxHQUFHLE9BQU87QUFDOUMsYUFBSyxXQUFXLFVBQVUsR0FBRyxPQUFPLEtBQUs7QUFDekMsYUFBSyxXQUFXLFdBQVcsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLFNBQVMsS0FBSztBQUFBLE1BQzFEO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFDTixHQUNBLElBQ0EsSUFDQSxJQUNBLElBQ0EsT0FDQSxPQUNBLFNBQ0EsUUFDTTtBQUNOLFlBQU0sT0FBTyxjQUFBQSxRQUFPLEtBQUssU0FBUyxRQUFRLElBQUksSUFBSSxJQUFJLEVBQUU7QUFDeEQsWUFBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxRQUFRLFVBQVUsT0FBTyxDQUFDO0FBQy9ELFlBQU0sTUFBTSxLQUFLLE1BQU07QUFDdkIsWUFBTSxNQUFNLEtBQUssTUFBTTtBQUN2QixRQUFFLFVBQVUsT0FBTyxPQUFPLEdBQUc7QUFDN0IsZUFBUyxJQUFJLEdBQUcsS0FBSyxPQUFPLEtBQUs7QUFDL0IsY0FBTSxRQUFRLEtBQUssVUFBVTtBQUM3QixjQUFNLE1BQU0sS0FBSyxJQUFJLE1BQU0sUUFBUSxPQUFPO0FBQzFDLFlBQUksTUFBTSxPQUFPO0FBQ2YsWUFBRSxZQUFZLEtBQUssS0FBSyxPQUFPLEtBQUssS0FBSyxPQUFPLEtBQUssS0FBSyxLQUFLLEtBQUssS0FBSyxHQUFHO0FBQUEsUUFDOUU7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsWUFBWSxHQUFXLEdBQVcsT0FBZSxXQUF5QjtBQUNoRixXQUFLLFFBQVEsS0FBSyxFQUFFLEdBQUcsR0FBRyxRQUFRLElBQUksV0FBVyxNQUFNLE1BQU0sU0FBUyxNQUFNLE1BQU0sQ0FBQztBQUFBLElBQ3JGO0FBQUEsSUFFUSxXQUFXLEdBQVcsR0FBVyxPQUFlLE9BQXFCO0FBQzNFLGVBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGNBQU0sUUFBUyxLQUFLLEtBQUssSUFBSSxJQUFLLFFBQVEsS0FBSyxPQUFPLElBQUk7QUFDMUQsY0FBTSxRQUFRLEtBQUssS0FBSyxPQUFPLElBQUk7QUFDbkMsYUFBSyxPQUFPLEtBQUs7QUFBQSxVQUNmO0FBQUEsVUFDQTtBQUFBLFVBQ0EsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEIsSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDdEIsTUFBTSxPQUFPLEtBQUssT0FBTyxJQUFJO0FBQUEsVUFDN0IsU0FBUztBQUFBLFVBQ1Q7QUFBQSxVQUNBLFFBQVEsSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFFBQzlCLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBYyxJQUFrQjtBQUN0QyxlQUFTLElBQUksS0FBSyxRQUFRLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNqRCxjQUFNLEtBQUssS0FBSyxRQUFRLENBQUM7QUFDekIsV0FBRyxRQUFRO0FBQ1gsV0FBRyxTQUFTLGNBQUFBLFFBQU8sS0FBSyxPQUFPLEdBQUcsV0FBVyxJQUFJLEtBQUssSUFBSSxHQUFHLEdBQUcsT0FBTyxHQUFHLE9BQU8sQ0FBQztBQUNsRixZQUFJLEdBQUcsUUFBUSxFQUFHLE1BQUssUUFBUSxPQUFPLEdBQUcsQ0FBQztBQUFBLE1BQzVDO0FBQ0EsZUFBUyxJQUFJLEtBQUssT0FBTyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEQsY0FBTSxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQ3hCLFdBQUcsUUFBUTtBQUNYLFdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDaEIsV0FBRyxLQUFLLEdBQUcsS0FBSztBQUNoQixXQUFHLE1BQU07QUFDVCxXQUFHLE1BQU07QUFDVCxZQUFJLEdBQUcsUUFBUSxFQUFHLE1BQUssT0FBTyxPQUFPLEdBQUcsQ0FBQztBQUFBLE1BQzNDO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBcUI7QUFDM0IsaUJBQVcsTUFBTSxLQUFLLGVBQWU7QUFDbkMsV0FBRyxNQUFNLFFBQVE7QUFBQSxNQUNuQjtBQUNBLFdBQUssZ0JBQWdCLENBQUM7QUFBQSxJQUN4QjtBQUFBLElBRVEsc0JBQWlEO0FBQ3ZELFVBQUksVUFBVTtBQUNkLGlCQUFXLFFBQVEsS0FBSyxNQUFNLE9BQU8sR0FBRztBQUN0QyxZQUFJLEtBQUssSUFBSztBQUNkLGtCQUFVLEtBQUssSUFBSSxTQUFTLEtBQUssT0FBTyxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksUUFBUSxDQUFDO0FBQUEsTUFDeEU7QUFDQSxVQUFJLFVBQVUsRUFBSyxRQUFPO0FBQzFCLFVBQUksV0FBVyxJQUFLLFFBQU87QUFDM0IsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFdBQUssV0FBVztBQUFBLFFBQ2QsS0FBSyxnQkFBZ0I7QUFBQSxRQUNyQixDQUFDLEdBQUcsS0FBSyxVQUFVO0FBQUEsUUFDbkIsS0FBSyxvQkFBb0I7QUFBQSxNQUMzQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHVCQUNOLElBQ0EsSUFDQSxJQUNBLElBQ0EsSUFDQSxJQUNRO0FBQ1IsWUFBTSxLQUFLLEtBQUs7QUFDaEIsWUFBTSxLQUFLLEtBQUs7QUFDaEIsWUFBTSxRQUFRLEtBQUssS0FBSyxLQUFLO0FBQzdCLFVBQUksVUFBVSxFQUFHLFFBQU8sY0FBQUEsUUFBTyxLQUFLLFNBQVMsUUFBUSxJQUFJLElBQUksSUFBSSxFQUFFO0FBQ25FLFVBQUksTUFBTSxLQUFLLE1BQU0sTUFBTSxLQUFLLE1BQU0sTUFBTTtBQUM1QyxVQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQztBQUM5QixhQUFPLGNBQUFBLFFBQU8sS0FBSyxTQUFTLFFBQVEsSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLEtBQUssSUFBSSxFQUFFO0FBQUEsSUFDdEU7QUFBQSxFQUNGOzs7QUt0L0JPLE1BQU0sZUFBTixNQUFtQjtBQUFBLElBQ2hCO0FBQUEsSUFDQSxxQkFBcUI7QUFBQSxJQUNyQixlQUE0QixPQUFPLENBQUM7QUFBQSxJQUNwQyxnQkFBNkIsQ0FBQztBQUFBLElBQzlCLGFBQWE7QUFBQTtBQUFBLElBR2IsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3ZELGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3ZELGVBQWUsU0FBUyxlQUFlLG1CQUFtQjtBQUFBLElBRTFELFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUM1QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsU0FBUyxTQUFTLGVBQWUsU0FBUztBQUFBLElBQzFDLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxhQUFhLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDbkQsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBRTVDLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDbEQsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUVoRCxTQUFTLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUNqRCxZQUFZLFNBQVMsZUFBZSxtQkFBbUI7QUFBQSxJQUN2RCxZQUFZLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDakQsWUFBWSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2pELGtCQUFrQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFDNUQsaUJBQWlCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUUzRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsa0JBQWtCLFNBQVMsZUFBZSxtQkFBbUI7QUFBQSxJQUM3RCxjQUFjLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDckQsaUJBQWlCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUMzRCxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFFcEQsZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3RELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGtCQUFrQixTQUFTLGVBQWUsa0JBQWtCO0FBQUEsSUFDNUQsaUJBQWlCLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUMzRCxpQkFBaUIsU0FBUyxlQUFlLGtCQUFrQjtBQUFBLElBRTNELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsY0FBYyxTQUFTLGVBQWUsZUFBZTtBQUFBLElBQ3JELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQUEsSUFDcEQsZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQUEsSUFDdkQsYUFBYSxTQUFTLGVBQWUsY0FBYztBQUFBLElBRTNELFlBQVksU0FBb0I7QUFDOUIsV0FBSyxVQUFVO0FBQ2YsV0FBSyxXQUFXO0FBQ2hCLFdBQUssZUFBZTtBQUFBLElBQ3RCO0FBQUEsSUFFUSxhQUFtQjtBQUN6QixXQUFLLGFBQWEsaUJBQWlCLFNBQVMsTUFBTTtBQUNoRCxrQkFBVSxlQUFlO0FBQ3pCLGtCQUFVLFFBQVEsT0FBTztBQUN6QixhQUFLLFFBQVEsZUFBZSxLQUFLLGtCQUFrQjtBQUFBLE1BQ3JELENBQUM7QUFFRCxZQUFNLGVBQWUsTUFBTTtBQUN6QixrQkFBVSxXQUFXO0FBQ3JCLGFBQUssZUFBZTtBQUFBLE1BQ3RCO0FBQ0EsV0FBSyxhQUFhLGlCQUFpQixTQUFTLFlBQVk7QUFDeEQsV0FBSyxXQUFXLGlCQUFpQixTQUFTLFlBQVk7QUFFdEQsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0Msa0JBQVUsUUFBUSxPQUFPO0FBQ3pCLGFBQUssUUFBUSxnQkFBZ0I7QUFBQSxNQUMvQixDQUFDO0FBRUQsV0FBSyxZQUFZLGlCQUFpQixTQUFTLE1BQU07QUFDL0Msa0JBQVUsUUFBUSxPQUFPO0FBQ3pCLGFBQUssWUFBWSxXQUFXLEtBQUs7QUFBQSxNQUNuQyxDQUFDO0FBRUQsV0FBSyxlQUFlLGlCQUFpQixTQUFTLE1BQU07QUFDbEQsa0JBQVUsZUFBZTtBQUN6QixrQkFBVSxRQUFRLE9BQU87QUFDekIsYUFBSyxRQUFRLFVBQVU7QUFBQSxNQUN6QixDQUFDO0FBRUQsV0FBSyxVQUFVLGlCQUFpQixTQUFTLE1BQU07QUFDN0Msa0JBQVUsZUFBZTtBQUN6QixhQUFLLFFBQVEsZ0JBQWdCO0FBQUEsTUFDL0IsQ0FBQztBQUVELFdBQUssVUFBVSxpQkFBaUIsU0FBUyxNQUFNO0FBQzdDLGNBQU0sTUFBTSxPQUFPLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLGFBQUssUUFBUSxrQkFBa0IsR0FBRztBQUFBLE1BQ3BDLENBQUM7QUFDRCxXQUFLLFVBQVUsaUJBQWlCLFNBQVMsTUFBTTtBQUM3QyxjQUFNLE9BQU8sS0FBSyxJQUFJLEdBQUcsT0FBTyxLQUFLLFVBQVUsS0FBSyxJQUFJLENBQUM7QUFDekQsYUFBSyxVQUFVLFFBQVEsT0FBTyxJQUFJO0FBQ2xDLGtCQUFVLFFBQVEsT0FBTztBQUN6QixhQUFLLFFBQVEsa0JBQWtCLElBQUk7QUFBQSxNQUNyQyxDQUFDO0FBQ0QsV0FBSyxVQUFVLGlCQUFpQixTQUFTLE1BQU07QUFDN0MsY0FBTSxPQUFPLEtBQUssSUFBSSxHQUFHLE9BQU8sS0FBSyxVQUFVLEtBQUssSUFBSSxDQUFDO0FBQ3pELGFBQUssVUFBVSxRQUFRLE9BQU8sSUFBSTtBQUNsQyxrQkFBVSxRQUFRLE9BQU87QUFDekIsYUFBSyxRQUFRLGtCQUFrQixJQUFJO0FBQUEsTUFDckMsQ0FBQztBQUVELFdBQUssZUFBZSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xELGtCQUFVLFFBQVEsT0FBTztBQUN6QixhQUFLLGdCQUFnQixDQUFDO0FBQ3RCLGFBQUssYUFBYTtBQUNsQixhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxRQUFRLG1CQUFtQixJQUFJO0FBQUEsTUFDdEMsQ0FBQztBQUVELFdBQUssZUFBZSxpQkFBaUIsU0FBUyxNQUFNO0FBQ2xELGtCQUFVLFFBQVEsT0FBTztBQUN6QixZQUFJLEtBQUssY0FBYyxLQUFLLGNBQWMsU0FBUyxHQUFHO0FBQ3BELGdCQUFNLFNBQVMsS0FBSyxjQUFjLE1BQU07QUFDeEMsZUFBSyxrQkFBa0IsUUFBUSxJQUFJO0FBQUEsUUFDckMsT0FBTztBQUNMLGdCQUFNLGNBQWMsS0FBSztBQUN6QixlQUFLLGFBQWE7QUFDbEIsZUFBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLGNBQUksYUFBYTtBQUNmLGlCQUFLLFFBQVEsbUJBQW1CLEtBQUs7QUFBQSxVQUN2QyxPQUFPO0FBQ0wsaUJBQUssUUFBUSxnQkFBZ0I7QUFBQSxVQUMvQjtBQUFBLFFBQ0Y7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLGFBQWEsaUJBQWlCLFNBQVMsTUFBTTtBQUNoRCxrQkFBVSxRQUFRLE9BQU87QUFDekIsYUFBSyxTQUFTLFVBQVUsSUFBSSxRQUFRO0FBQ3BDLGFBQUssUUFBUSxlQUFlLEtBQUssa0JBQWtCO0FBQUEsTUFDckQsQ0FBQztBQUVELFdBQUssV0FBVyxpQkFBaUIsU0FBUyxNQUFNO0FBQzlDLGtCQUFVLFFBQVEsT0FBTztBQUN6QixhQUFLLFNBQVMsVUFBVSxJQUFJLFFBQVE7QUFDcEMsY0FBTSxXQUFXLEtBQUsscUJBQXFCLEtBQUssT0FBTztBQUN2RCxhQUFLLHFCQUFxQjtBQUMxQixhQUFLLFFBQVEsZUFBZSxPQUFPO0FBQUEsTUFDckMsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLGlCQUF1QjtBQUM1QixZQUFNLFFBQVEsVUFBVSxRQUFRO0FBQ2hDLFdBQUssYUFBYSxjQUFjLFFBQVEsZUFBZTtBQUN2RCxXQUFLLFdBQVcsY0FBYyxRQUFRLFdBQVc7QUFBQSxJQUNuRDtBQUFBLElBRU8sVUFBVSxVQUErQjtBQUM5QyxXQUFLLFlBQVksVUFBVSxPQUFPLFFBQVE7QUFDMUMsV0FBSyxRQUFRLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFdBQUssU0FBUyxVQUFVLElBQUksUUFBUTtBQUNwQyxXQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsV0FBSyxTQUFTLFVBQVUsSUFBSSxRQUFRO0FBRXBDLFdBQUssYUFBYSxZQUFZO0FBQzlCLGFBQU8sUUFBUSxDQUFDLEtBQUssUUFBUTtBQUMzQixjQUFNLFdBQVcsSUFBSSxNQUFNLFNBQVMsaUJBQWlCLFFBQVE7QUFDN0QsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWSxhQUFhLFFBQVEsS0FBSyxxQkFBcUIsY0FBYyxFQUFFLEdBQUcsV0FBVyxLQUFLLFNBQVM7QUFDM0csWUFBSSxjQUFjLFdBQVcsSUFBSSxZQUFZLGFBQU0sSUFBSSxTQUFTO0FBQ2hFLFlBQUksV0FBVyxDQUFDO0FBQ2hCLFlBQUksaUJBQWlCLFNBQVMsTUFBTTtBQUNsQyxjQUFJLENBQUMsU0FBVTtBQUNmLG9CQUFVLGVBQWU7QUFDekIsb0JBQVUsUUFBUSxPQUFPO0FBQ3pCLGVBQUsscUJBQXFCO0FBQzFCLGVBQUssVUFBVSxRQUFRO0FBQUEsUUFDekIsQ0FBQztBQUNELGFBQUssYUFBYSxZQUFZLEdBQUc7QUFBQSxNQUNuQyxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8saUJBQWlCLE9BQTBCO0FBQ2hELFdBQUssZUFBZTtBQUNwQixXQUFLLHFCQUFxQixPQUFPLFVBQVUsQ0FBQyxNQUFNLEVBQUUsT0FBTyxNQUFNLEVBQUU7QUFFbkUsV0FBSyxZQUFZLFVBQVUsSUFBSSxRQUFRO0FBQ3ZDLFdBQUssU0FBUyxVQUFVLElBQUksUUFBUTtBQUNwQyxXQUFLLFNBQVMsVUFBVSxJQUFJLFFBQVE7QUFDcEMsV0FBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLFdBQUssUUFBUSxVQUFVLE9BQU8sUUFBUTtBQUV0QyxXQUFLLFNBQVMsY0FBYyxHQUFHLE1BQU0sRUFBRSxJQUFJLE9BQU8sTUFBTTtBQUN4RCxXQUFLLE9BQU8sY0FBYztBQUMxQixXQUFLLE9BQU8sWUFBWTtBQUN4QixXQUFLLFdBQVcsY0FBYyxNQUFNO0FBQ3BDLFdBQUssU0FBUyxjQUFjO0FBQzVCLFdBQUssZUFBZSxjQUFjO0FBQ2xDLFdBQUssZUFBZSxVQUFVLE9BQU8sUUFBUTtBQUM3QyxXQUFLLFVBQVUsVUFBVSxJQUFJLFFBQVE7QUFFckMsV0FBSyxVQUFVLFFBQVEsT0FBTyxNQUFNLGdCQUFnQjtBQUNwRCxXQUFLLE9BQU8sY0FBYyxPQUFPLE1BQU0sZ0JBQWdCO0FBR3ZELFdBQUssVUFBVSxNQUFNLHNCQUFzQixVQUFVLE1BQU0sUUFBUTtBQUNuRSxXQUFLLFVBQVUsTUFBTSxtQkFBbUIsVUFBVSxNQUFNLFFBQVE7QUFDaEUsV0FBSyxVQUFVLFlBQVk7QUFFM0IsZUFBUyxJQUFJLEdBQUcsSUFBSSxNQUFNLGFBQWEsS0FBSztBQUMxQyxjQUFNLE1BQU0sSUFBSSxNQUFNO0FBQ3RCLGNBQU0sTUFBTSxLQUFLLE1BQU0sSUFBSSxNQUFNLFFBQVE7QUFDekMsY0FBTSxPQUFPLFNBQVMsY0FBYyxLQUFLO0FBQ3pDLGFBQUssWUFBWTtBQUNqQixhQUFLLFFBQVEsTUFBTSxPQUFPLElBQUksQ0FBQztBQUMvQixhQUFLLGNBQWMsSUFBSSxJQUFJLENBQUM7QUFDNUIsY0FBTSxPQUFPLE1BQU0sV0FBVyxJQUFLLE9BQU8sTUFBTSxXQUFXLEtBQU0sTUFBTTtBQUN2RSxjQUFNLE9BQU8sTUFBTSxXQUFXLElBQUssT0FBTyxNQUFNLFdBQVcsS0FBTSxNQUFNO0FBQ3ZFLGFBQUssUUFBUSxRQUFRLEdBQUcsSUFBSSxLQUFLLElBQUk7QUFDckMsYUFBSyxRQUFRLFNBQVMsR0FBRyxNQUFNLFdBQVcsR0FBRyxLQUFLLE1BQU0sV0FBVyxHQUFHO0FBQ3RFLGFBQUssVUFBVSxZQUFZLElBQUk7QUFBQSxNQUNqQztBQUVBLFdBQUssVUFBVSw4QkFBOEIsTUFBTSxNQUFNLElBQUksS0FBSztBQUFBLElBQ3BFO0FBQUEsSUFFUSxtQkFBbUIsU0FBc0IsU0FBd0I7QUFDdkUsY0FBUSxVQUFVLE9BQU8sVUFBVSxDQUFDLE9BQU87QUFDM0MsWUFBTSxlQUNKLENBQUMsS0FBSyxTQUFTLFVBQVUsU0FBUyxRQUFRLEtBQzFDLENBQUMsS0FBSyxhQUFhLFVBQVUsU0FBUyxRQUFRLEtBQzlDLENBQUMsS0FBSyxTQUFTLFVBQVUsU0FBUyxRQUFRO0FBQzVDLFlBQU0sWUFBWSxDQUFDLEtBQUssWUFBWSxVQUFVLFNBQVMsUUFBUTtBQUMvRCxXQUFLLFFBQVEsVUFBVSxPQUFPLFVBQVUsZ0JBQWdCLFNBQVM7QUFBQSxJQUNuRTtBQUFBLElBRU8sMEJBQWdDO0FBQ3JDLFdBQUssYUFBYTtBQUNsQixXQUFLLGdCQUFnQixDQUFDLE9BQU8sU0FBUztBQUN0QyxXQUFLLGtCQUFrQixXQUFXLElBQUk7QUFBQSxJQUN4QztBQUFBLElBRU8sWUFBWSxJQUFlLFdBQTBCO0FBQzFELFdBQUssYUFBYTtBQUNsQixXQUFLLGdCQUFnQixDQUFDO0FBQ3RCLFdBQUssa0JBQWtCLElBQUksU0FBUztBQUFBLElBQ3RDO0FBQUEsSUFFUSxrQkFBa0IsSUFBZSxVQUF5QjtBQUNoRSxZQUFNLE9BQU8sY0FBYyxFQUFFO0FBQzdCLFdBQUssV0FBVyxjQUFjLEtBQUs7QUFDbkMsV0FBSyxhQUFhLGNBQWMsS0FBSztBQUNyQyxXQUFLLFlBQVksY0FBYyxLQUFLO0FBQ3BDLFdBQUssZ0JBQWdCLGNBQWMsS0FBSztBQUN4QyxXQUFLLGVBQWUsY0FBYyxLQUFLLGFBQWE7QUFDcEQsV0FBSyxlQUFlLFVBQVUsT0FBTyxVQUFVLENBQUMsUUFBUTtBQUN4RCxXQUFLLG1CQUFtQixLQUFLLGNBQWMsSUFBSTtBQUFBLElBQ2pEO0FBQUEsSUFFTyxjQUFjLE9BQTBCO0FBQzdDLFdBQUssZ0JBQWdCLGNBQWMsTUFBTTtBQUN6QyxXQUFLLFlBQVksY0FBYyxNQUFNO0FBQ3JDLFdBQUssWUFBWSxjQUFjO0FBQy9CLFdBQUssZUFBZSxZQUFZO0FBRWhDLGlCQUFXLE9BQU8sTUFBTSxZQUFZO0FBQ2xDLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZLDRCQUE0QixJQUFJLEVBQUUsdUNBQXVDLElBQUksTUFBTSxXQUFNLElBQUksR0FBRztBQUNoSCxZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsb0JBQVUsZUFBZTtBQUN6QixjQUFJLElBQUksV0FBVztBQUNqQixnQkFBSSxVQUFVLElBQUksU0FBUztBQUMzQixpQkFBSyxZQUFZLE1BQU0sUUFBUTtBQUMvQixpQkFBSyxZQUFZLGNBQWMsaUJBQWlCLE1BQU0sTUFBTSxXQUFNLElBQUksRUFBRTtBQUN4RSxzQkFBVSxRQUFRLFFBQVE7QUFDMUIsdUJBQVcsTUFBTTtBQUNmLG1CQUFLLG1CQUFtQixLQUFLLFVBQVUsS0FBSztBQUM1QyxtQkFBSyxRQUFRLFlBQVk7QUFBQSxZQUMzQixHQUFHLEdBQUc7QUFBQSxVQUNSLE9BQU87QUFDTCxnQkFBSSxVQUFVLElBQUksT0FBTztBQUN6QixpQkFBSyxZQUFZLE1BQU0sUUFBUTtBQUMvQixpQkFBSyxZQUFZLGNBQWMscUNBQXFDLElBQUksTUFBTTtBQUM5RSxzQkFBVSxRQUFRLFNBQVM7QUFBQSxVQUM3QjtBQUFBLFFBQ0YsQ0FBQztBQUNELGFBQUssZUFBZSxZQUFZLEdBQUc7QUFBQSxNQUNyQztBQUVBLFdBQUssbUJBQW1CLEtBQUssVUFBVSxJQUFJO0FBQUEsSUFDN0M7QUFBQSxJQUVPLGlCQUF1QjtBQUM1QixXQUFLLFNBQVMsVUFBVSxJQUFJLFFBQVE7QUFDcEMsV0FBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLFdBQUssU0FBUyxVQUFVLElBQUksUUFBUTtBQUNwQyxVQUFJLEtBQUssWUFBWSxVQUFVLFNBQVMsUUFBUSxHQUFHO0FBQ2pELGFBQUssUUFBUSxVQUFVLE9BQU8sUUFBUTtBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBVSxNQUFjLFNBQXdCO0FBQ3JELFdBQUssYUFBYSxjQUFjO0FBQ2hDLFdBQUssYUFBYSxVQUFVLE9BQU8sUUFBUTtBQUMzQyxXQUFLLGFBQWEsVUFBVSxPQUFPLFNBQVMsT0FBTztBQUFBLElBQ3JEO0FBQUEsSUFFTyxVQUNMLE9BQ0EsT0FDQSxZQUNNO0FBQ04sV0FBSyxTQUFTLGNBQWMsR0FBRyxNQUFNLFVBQVUsSUFBSSxNQUFNLFlBQVk7QUFDckUsV0FBSyxTQUFTLGNBQWMsT0FBTyxNQUFNLEtBQUs7QUFDOUMsV0FBSyxPQUFPLGNBQWMsT0FBTyxNQUFNLFNBQVM7QUFDaEQsV0FBSyxVQUFVLFFBQVEsT0FBTyxNQUFNLFNBQVM7QUFFN0MsVUFBSSxNQUFNLGFBQWE7QUFDckIsYUFBSyxPQUFPLGNBQWMsS0FBSyxhQUFhO0FBQzVDLGFBQUssT0FBTyxZQUFZO0FBQ3hCLGFBQUssZUFBZSxVQUFVLElBQUksUUFBUTtBQUMxQyxhQUFLLFNBQVMsY0FDWixNQUFNLGNBQWMsTUFBTSxlQUN0QiwyQkFDQSxjQUFjLE1BQU0sYUFBYTtBQUFBLE1BQ3pDLE9BQU87QUFDTCxhQUFLLE9BQU8sY0FBYztBQUMxQixhQUFLLE9BQU8sWUFBWTtBQUN4QixhQUFLLGVBQWUsVUFBVSxPQUFPLFFBQVE7QUFBQSxNQUMvQztBQUdBLFdBQUssZ0JBQWdCLFlBQVksbUJBQW1CLGVBQWUsVUFBVSxLQUFLLE1BQU0sVUFBVTtBQUNsRyxXQUFLLGdCQUFnQixjQUNuQixlQUFlLFNBQVMsZUFBZSxlQUFlLFNBQVMsU0FBUztBQUcxRSxZQUFNLGFBQWEsTUFBTSxTQUFTLFNBQVM7QUFDM0MsV0FBSyxVQUFVLFVBQVUsT0FBTyxVQUFVLENBQUMsVUFBVTtBQUdyRCxZQUFNLFVBQVUsS0FBSyxVQUFVLGlCQUE4QixhQUFhO0FBQzFFLGNBQVEsUUFBUSxDQUFDLElBQUksUUFBUTtBQUMzQixjQUFNLEtBQUssTUFBTSxHQUFHLEtBQUs7QUFDekIsV0FBRyxZQUFZO0FBQ2YsWUFBSSxPQUFPLGFBQWE7QUFDdEIsYUFBRyxVQUFVLElBQUksV0FBVztBQUM1QixhQUFHLE1BQU0sa0JBQWtCO0FBQzNCLGFBQUcsY0FBYyxJQUFJLE1BQU0sQ0FBQztBQUFBLFFBQzlCLFdBQVcsT0FBTyxXQUFXO0FBQzNCLGFBQUcsVUFBVSxJQUFJLFNBQVM7QUFDMUIsYUFBRyxNQUFNLGtCQUFrQjtBQUMzQixhQUFHLGNBQWM7QUFBQSxRQUNuQixXQUFXLE9BQU8sWUFBWTtBQUM1QixhQUFHLFVBQVUsSUFBSSxVQUFVO0FBQzNCLGFBQUcsTUFBTSxrQkFBa0I7QUFDM0IsYUFBRyxjQUFjLFNBQUksTUFBTSxDQUFDO0FBQUEsUUFDOUIsV0FBVyxPQUFPLFNBQVM7QUFDekIsYUFBRyxVQUFVLElBQUksT0FBTztBQUN4QixhQUFHLE1BQU0sa0JBQWtCLFFBQVEsS0FBSyxhQUFhLFNBQVM7QUFDOUQsYUFBRyxNQUFNLHFCQUFxQixHQUFHLFFBQVEsU0FBUztBQUNsRCxhQUFHLE1BQU0saUJBQWlCLEdBQUcsUUFBUSxVQUFVO0FBQy9DLGFBQUcsY0FBYztBQUFBLFFBQ25CLE9BQU87QUFDTCxhQUFHLE1BQU0sa0JBQWtCO0FBQzNCLGFBQUcsY0FBYyxJQUFJLE1BQU0sQ0FBQztBQUFBLFFBQzlCO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sb0JBQW9CLE9BQW9CLE9BQWUsY0FBNEI7QUFDeEYsV0FBSyxTQUFTLGNBQWMsR0FBRyxNQUFNLEtBQUs7QUFDMUMsV0FBSyxZQUFZLE1BQU0sTUFBTTtBQUM3QixXQUFLLFdBQVcsY0FBYyxHQUFHLE1BQU0sV0FBVyxJQUFJLE1BQU0sV0FBVztBQUN2RSxXQUFLLFNBQVMsY0FBYyxPQUFPLFlBQVk7QUFDL0MsV0FBSyxTQUFTLGNBQWMsT0FBTyxLQUFLO0FBQ3hDLFlBQU0sUUFBUSxpQkFBaUIsSUFBSSx1QkFBUSxnQkFBZ0IsSUFBSSx1QkFBUTtBQUN2RSxXQUFLLFNBQVMsY0FBYztBQUM1QixXQUFLLFlBQVksY0FBYyxNQUFNO0FBQ3JDLFlBQU0sU0FBUyxNQUFNLE1BQU0sT0FBTztBQUNsQyxXQUFLLFdBQVcsY0FBYyxTQUFTLDJCQUEyQixpQkFBaUIsTUFBTSxLQUFLLENBQUM7QUFDL0YsV0FBSyxtQkFBbUIsS0FBSyxVQUFVLElBQUk7QUFBQSxJQUM3QztBQUFBLEVBQ0Y7OztBQzNaQSxNQUFNLFdBQVc7QUFFakIsTUFBTSxtQkFBa0M7QUFBQSxJQUN0QyxlQUFlO0FBQUEsSUFDZixlQUFlO0FBQUEsSUFDZixXQUFXO0FBQUEsSUFDWCxZQUFZLENBQUM7QUFBQSxJQUNiLG1CQUFtQjtBQUFBLEVBQ3JCO0FBRUEsaUJBQXNCLGVBQXVDO0FBQzNELFFBQUk7QUFDRixZQUFNLE1BQU0sTUFBTSxVQUFrQyxVQUFVLGdCQUFnQjtBQUM5RSxVQUFJLENBQUMsT0FBTyxPQUFPLFFBQVEsVUFBVTtBQUNuQyxlQUFPLEVBQUUsR0FBRyxrQkFBa0IsWUFBWSxDQUFDLEVBQUU7QUFBQSxNQUMvQztBQUNBLGFBQU87QUFBQSxRQUNMLGVBQWU7QUFBQSxRQUNmLGVBQ0UsT0FBTyxJQUFJLGtCQUFrQixZQUFZLE9BQU8sU0FBUyxJQUFJLGFBQWEsSUFDdEUsS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLElBQUksYUFBYSxDQUFDLENBQUMsSUFDdEQ7QUFBQSxRQUNOLFdBQ0UsT0FBTyxJQUFJLGNBQWMsWUFBWSxPQUFPLFNBQVMsSUFBSSxTQUFTLElBQzlELEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxJQUFJLFNBQVMsQ0FBQyxJQUNyQztBQUFBLFFBQ04sWUFDRSxJQUFJLGNBQWMsT0FBTyxJQUFJLGVBQWUsV0FBVyxFQUFFLEdBQUcsSUFBSSxXQUFXLElBQUksQ0FBQztBQUFBLFFBQ2xGLG1CQUFtQixRQUFRLElBQUksaUJBQWlCO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFDTixhQUFPLEVBQUUsR0FBRyxrQkFBa0IsWUFBWSxDQUFDLEVBQUU7QUFBQSxJQUMvQztBQUFBLEVBQ0Y7QUFFQSxpQkFBc0IsYUFBYSxVQUF3QztBQUN6RSxRQUFJO0FBQ0YsWUFBTSxVQUFVLFVBQVUsUUFBUTtBQUFBLElBQ3BDLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjs7O0FQckNBLGlCQUFlLFlBQTJCO0FBQ3hDLFFBQUk7QUFDRixZQUFNLFNBQVMsTUFBTTtBQUFBLElBQ3ZCLFFBQVE7QUFBQSxJQUVSO0FBRUEsVUFBTSxXQUEwQixNQUFNLGFBQWE7QUFDbkQsVUFBTSxZQUFZLElBQUksVUFBVTtBQUVoQyxRQUFJO0FBRUosVUFBTSxlQUFlLENBQUMsZUFBdUI7QUFDM0MsWUFBTSxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxPQUFPLFNBQVMsR0FBRyxVQUFVLENBQUM7QUFDL0QsWUFBTSxRQUFRLE9BQU8sR0FBRztBQUN4QixZQUFNLHFCQUFxQixRQUFRLEtBQUssQ0FBQyxTQUFTO0FBQ2xELFlBQU0sZUFBZSxxQkFBcUIsYUFBYTtBQUV2RCxnQkFBVSxZQUFZLEtBQUssWUFBWTtBQUN2QyxTQUFHLGlCQUFpQixLQUFLO0FBRXpCLFVBQUksb0JBQW9CO0FBQ3RCLGtCQUFVLFVBQVUsSUFBSTtBQUN4QixXQUFHLHdCQUF3QjtBQUFBLE1BQzdCLFdBQVcsTUFBTSxjQUFjO0FBQzdCLGtCQUFVLFVBQVUsSUFBSTtBQUN4QixXQUFHLFlBQVksTUFBTSxjQUFjLEtBQUs7QUFBQSxNQUMxQyxPQUFPO0FBQ0wsV0FBRyxjQUFjLEtBQUs7QUFBQSxNQUN4QjtBQUFBLElBQ0Y7QUFFQSxTQUFLLElBQUksYUFBYTtBQUFBLE1BQ3BCLGdCQUFnQixDQUFDLGVBQWUsYUFBYSxVQUFVO0FBQUEsTUFDdkQsaUJBQWlCLE1BQU07QUFDckIsa0JBQVUsY0FBYztBQUN4QixXQUFHLFVBQVUsUUFBUTtBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxXQUFXLE1BQU07QUFDZixjQUFNLFFBQVEsVUFBVSxnQkFBZ0I7QUFDeEMsWUFBSSxDQUFDLE1BQU0sYUFBYTtBQUN0QixhQUFHLGNBQWMsT0FBTyxNQUFNLFVBQVUsQ0FBQztBQUFBLFFBQzNDO0FBQUEsTUFDRjtBQUFBLE1BQ0EsYUFBYSxNQUFNO0FBQ2pCLGtCQUFVLFVBQVUsS0FBSztBQUN6QixrQkFBVSxnQkFBZ0I7QUFDMUIsY0FBTSxNQUFNLE9BQU8sVUFBVSxnQkFBZ0IsRUFBRSxVQUFVO0FBQ3pELGNBQU0sVUFBVSxPQUFPLFdBQVcsbUJBQW1CLEVBQUU7QUFDdkQsY0FBTSxPQUFPLFVBQVUsUUFBUTtBQUMvQixXQUFHO0FBQUEsVUFDRCxHQUFHLElBQUksNkNBQTZDLElBQUksTUFBTTtBQUFBLFVBQzlEO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLG1CQUFtQixDQUFDLFNBQVM7QUFDM0Isa0JBQVUsYUFBYSxJQUFJO0FBQUEsTUFDN0I7QUFBQSxNQUNBLGlCQUFpQixNQUFNO0FBQ3JCLGtCQUFVLG9CQUFvQjtBQUFBLE1BQ2hDO0FBQUEsTUFDQSxvQkFBb0IsQ0FBQyxhQUFhO0FBQ2hDLGlCQUFTLG9CQUFvQjtBQUM3QixhQUFLLGFBQWEsUUFBUTtBQUMxQixrQkFBVSxVQUFVLEtBQUs7QUFDekIsa0JBQVUsU0FBUyxLQUFLO0FBQ3hCLGNBQU0sTUFBTSxPQUFPLFVBQVUsZ0JBQWdCLEVBQUUsVUFBVTtBQUN6RCxXQUFHLGNBQWMsR0FBRztBQUFBLE1BQ3RCO0FBQUEsTUFDQSxpQkFBaUIsTUFBTTtBQUNyQixrQkFBVSxVQUFVLEtBQUs7QUFDekIsY0FBTSxRQUFRLFVBQVUsZ0JBQWdCO0FBQ3hDLFlBQUksQ0FBQyxNQUFNLGFBQWE7QUFDdEIsYUFBRyxjQUFjLE9BQU8sTUFBTSxVQUFVLENBQUM7QUFBQSxRQUMzQztBQUFBLE1BQ0Y7QUFBQSxJQUNGLENBQUM7QUFFRCxjQUFVLGFBQWE7QUFBQSxNQUNyQixlQUFlLENBQUMsT0FBTyxPQUFPLGVBQWU7QUFDM0MsWUFBSSxNQUFNLFdBQVcsV0FBVztBQUM5QixhQUFHLFVBQVUsT0FBTyxPQUFPLFVBQVU7QUFBQSxRQUN2QztBQUFBLE1BQ0Y7QUFBQSxNQUNBLFlBQVksQ0FBQyxVQUFVLGFBQWEscUJBQXFCO0FBQ3ZELFdBQUcsVUFBVSxHQUFHLFFBQVEsSUFBSSxXQUFXLElBQUksSUFBSTtBQUMvQyxZQUFJLGtCQUFrQjtBQUNwQixvQkFBVSxVQUFVLElBQUk7QUFDeEIsYUFBRyxZQUFZLGFBQWEsS0FBSztBQUFBLFFBQ25DO0FBQUEsTUFDRjtBQUFBLE1BQ0EsbUJBQW1CLENBQUMsT0FBTyxPQUFPLGlCQUFpQjtBQUNqRCxpQkFBUyxnQkFBZ0IsS0FBSyxJQUFJLFNBQVMsZUFBZSxLQUFLLElBQUksT0FBTyxRQUFRLE1BQU0sS0FBSyxDQUFDLENBQUM7QUFDL0YsaUJBQVMsWUFBWSxLQUFLLElBQUksU0FBUyxXQUFXLEtBQUs7QUFDdkQsaUJBQVMsV0FBVyxNQUFNLEVBQUUsSUFBSSxLQUFLLElBQUksU0FBUyxXQUFXLE1BQU0sRUFBRSxLQUFLLEdBQUcsS0FBSztBQUNsRixhQUFLLGFBQWEsUUFBUTtBQUMxQixXQUFHLFVBQVUsc0JBQXNCLE1BQU0sVUFBVSx5QkFBeUIsS0FBSztBQUNqRixXQUFHLG9CQUFvQixPQUFPLE9BQU8sWUFBWTtBQUFBLE1BQ25EO0FBQUEsSUFDRixDQUFDO0FBRUQsVUFBTSxPQUFPLElBQUksZUFBQUMsUUFBTyxLQUFLO0FBQUEsTUFDM0IsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU8sT0FBTztBQUFBLFFBQ2QsUUFBUSxPQUFPO0FBQUEsTUFDakI7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsT0FBTyxDQUFDLFNBQVM7QUFBQSxJQUNuQixDQUFDO0FBR0QsU0FBSyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQzlCLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFVBQUksUUFBUTtBQUNWLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsWUFBRSxlQUFlO0FBQ2pCLG9CQUFVLFVBQVUsSUFBSTtBQUFBLFFBQzFCLENBQUM7QUFDRCxlQUFPLGlCQUFpQix3QkFBd0IsTUFBTTtBQUNwRCxvQkFBVSxVQUFVLEtBQUs7QUFBQSxRQUMzQixDQUFDO0FBQUEsTUFDSDtBQUNBLFNBQUcsVUFBVSxRQUFRO0FBQUEsSUFDdkIsQ0FBQztBQUdELFdBQU8saUJBQWlCLFdBQVcsQ0FBQyxNQUFNO0FBQ3hDLFlBQU0sZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUM1RCxVQUFJLGdCQUFnQixDQUFDLGFBQWEsVUFBVSxTQUFTLFFBQVEsR0FBRztBQUM5RCxZQUFJLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxLQUFLO0FBQ3RDLFlBQUUsZUFBZTtBQUNqQixVQUFDLFNBQVMsZUFBZSxrQkFBa0IsR0FBZ0MsTUFBTTtBQUFBLFFBQ25GO0FBQ0E7QUFBQSxNQUNGO0FBQ0EsWUFBTSxRQUFRLFVBQVUsZ0JBQWdCO0FBQ3hDLFVBQUksTUFBTSxXQUFXLGFBQWEsTUFBTSxVQUFVLFVBQVc7QUFDN0QsVUFBSSxFQUFFLE9BQU8sT0FBTyxFQUFFLE9BQU8sS0FBSztBQUNoQyxrQkFBVSxhQUFhLE9BQU8sRUFBRSxHQUFHLENBQUM7QUFBQSxNQUN0QyxXQUFXLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ3pDLGtCQUFVLG9CQUFvQjtBQUFBLE1BQ2hDO0FBQUEsSUFDRixDQUFDO0FBR0QsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU8sVUFBVSxnQkFBZ0I7QUFBQSxNQUNuQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixrQkFBVSxJQUFJLE9BQU87QUFBQSxNQUN2QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGtCQUFVLFVBQVUsSUFBSTtBQUFBLE1BQzFCO0FBQUEsTUFDQSxTQUFTO0FBQ1Asa0JBQVUsVUFBVSxLQUFLO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFdBQVcsWUFBb0I7QUFDN0IsaUJBQVMsb0JBQW9CO0FBQzdCLHFCQUFhLFVBQVU7QUFBQSxNQUN6QjtBQUFBLE1BQ0EsV0FBVztBQUNULFdBQUcsZUFBZTtBQUNsQixrQkFBVSxVQUFVLEtBQUs7QUFDekIsa0JBQVUsZ0JBQWdCO0FBQzFCLGNBQU0sTUFBTSxPQUFPLFVBQVUsZ0JBQWdCLEVBQUUsVUFBVTtBQUN6RCxXQUFHLFVBQVUsV0FBVyxJQUFJLE1BQU0sS0FBSyxJQUFJLEVBQUUscUNBQXFDLEtBQUs7QUFBQSxNQUN6RjtBQUFBLE1BQ0EsYUFBYSxNQUFjO0FBQ3pCLGtCQUFVLGFBQWEsSUFBSTtBQUFBLE1BQzdCO0FBQUEsTUFDQSxlQUFlO0FBQ2IsaUJBQVMsb0JBQW9CO0FBQzdCLFdBQUcsZUFBZTtBQUNsQixrQkFBVSxVQUFVLEtBQUs7QUFDekIsa0JBQVUsU0FBUyxLQUFLO0FBQ3hCLFdBQUcsY0FBYyxPQUFPLFVBQVUsZ0JBQWdCLEVBQUUsVUFBVSxDQUFDO0FBQUEsTUFDakU7QUFBQSxNQUNBLHFCQUFxQjtBQUNuQixrQkFBVSx1QkFBdUI7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFBQSxFQUNoQjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
