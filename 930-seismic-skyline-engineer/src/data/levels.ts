import { ConceptEntry, ConceptId, LevelConfig } from '../types';

export const TOOL_COSTS = {
  rebar: 60,
  isolator: 90,
  tmd: 140,
} as const;

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Oakwood Annex',
    subtitle: '2-Story Classroom Wing · Magnitude 5.5',
    magnitude: 5.5,
    stories: 2,
    budget: 360,
    codeDriftLimitPct: 2.0,
    quakeDurationSec: 9.0,
    peakGroundAccel: 0.42,
    dominantFreqHz: 2.1,
    resonantPulseFreqHz: 2.2,
    resonantPulseTimeSec: 4.5,
    buildingNaturalFreqHz: 2.2,
    unlockedTools: ['rebar', 'remove'],
    introConcepts: ['compression_tension'],
    objectiveText:
      'Place Steel Rebar Grids in glowing orange tension zones so the concrete columns do not snap!',
  },
  {
    id: 2,
    name: 'Harbor Middle School',
    subtitle: '3-Story Concrete Frame · Magnitude 6.8',
    magnitude: 6.8,
    stories: 3,
    budget: 600,
    codeDriftLimitPct: 1.9,
    quakeDurationSec: 10.0,
    peakGroundAccel: 0.68,
    dominantFreqHz: 1.85,
    resonantPulseFreqHz: 1.8,
    resonantPulseTimeSec: 5.0,
    buildingNaturalFreqHz: 1.8,
    unlockedTools: ['rebar', 'isolator', 'remove'],
    introConcepts: ['base_isolator'],
    objectiveText:
      'Install Rubber-Lead Base Isolators under the foundation and reinforce lower tension zones!',
  },
  {
    id: 3,
    name: 'Skyline Science Wing',
    subtitle: '4-Story Tower · Magnitude 7.4 + Resonant Pulse',
    magnitude: 7.4,
    stories: 4,
    budget: 820,
    codeDriftLimitPct: 1.8,
    quakeDurationSec: 10.5,
    peakGroundAccel: 0.86,
    dominantFreqHz: 1.55,
    resonantPulseFreqHz: 1.5,
    resonantPulseTimeSec: 4.8,
    buildingNaturalFreqHz: 1.5,
    unlockedTools: ['rebar', 'isolator', 'tmd', 'remove'],
    introConcepts: ['resonance_tmd'],
    objectiveText:
      'Add a Roof Tuned Mass Damper (TMD) matched to 1.5 Hz to cancel the resonant tremor pulse!',
  },
  {
    id: 4,
    name: 'Grand Academy Megathrust',
    subtitle: '5-Story Flagship School · Magnitude 8.0 Quake',
    magnitude: 8.0,
    stories: 5,
    budget: 1050,
    codeDriftLimitPct: 1.7,
    quakeDurationSec: 11.5,
    peakGroundAccel: 1.08,
    dominantFreqHz: 1.35,
    resonantPulseFreqHz: 1.3,
    resonantPulseTimeSec: 5.2,
    buildingNaturalFreqHz: 1.3,
    unlockedTools: ['rebar', 'isolator', 'tmd', 'remove'],
    introConcepts: ['mag8_megathrust'],
    objectiveText:
      'Survive a Magnitude 8.0 Megathrust! Combine Rebar Grids, Balanced/Soft Isolators, and a 1.3 Hz Roof Damper.',
  },
];

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  compression_tension: {
    id: 'compression_tension',
    shortName: 'Compression & Tension',
    tag: 'CORE PHYSICS · CONCRETE VS. STEEL',
    title: 'Concrete Loves Compression, Steel Loves Tension',
    body: 'When a heavy building stands still or leans to one side, one edge of a concrete beam is squeezed together (Compression — shown in cool blue) and the opposite edge is stretched apart (Tension — shown in glowing orange-red). Plain concrete is super strong when squeezed, like a stack of rocks, but it snaps easily when stretched!',
    tip: 'Engineering Rule: Embed Steel Rebar Grids in glowing orange tension zones! Steel stretches safely like a strong cable, turning brittle concrete into tough Reinforced Concrete.',
    svg: `<svg viewBox="0 0 440 120" width="440" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="120" rx="8" fill="#0f172a"/>
      <text x="110" y="20" fill="#38bdf8" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">COMPRESSION (Squeeze)</text>
      <rect x="45" y="34" width="130" height="44" rx="5" fill="#475569" stroke="#3b82f6" stroke-width="3"/>
      <path d="M18 56 H38 M38 56 L30 49 M38 56 L30 63" stroke="#60a5fa" stroke-width="3" fill="none"/>
      <path d="M202 56 H182 M182 56 L190 49 M182 56 L190 63" stroke="#60a5fa" stroke-width="3" fill="none"/>
      <text x="110" y="61" fill="#e0f2fe" font-family="Space Mono, monospace" font-size="12" font-weight="700" text-anchor="middle">STRONG!</text>
      <text x="110" y="102" fill="#94a3b8" font-family="Chakra Petch, sans-serif" font-size="12" text-anchor="middle">Concrete handles heavy weight</text>

      <line x1="220" y1="12" x2="220" y2="108" stroke="#334155" stroke-width="1.5" stroke-dasharray="4 4"/>

      <text x="330" y="20" fill="#f97316" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">TENSION (Stretch)</text>
      <rect x="265" y="34" width="130" height="44" rx="5" fill="#475569" stroke="#f97316" stroke-width="3"/>
      <path d="M324 34 L334 54 L322 66 L332 78" stroke="#ef4444" stroke-width="3" fill="none"/>
      <line x1="274" y1="67" x2="386" y2="67" stroke="#94a3b8" stroke-width="4" stroke-dasharray="6 3"/>
      <path d="M258 56 H238 M238 56 L246 49 M238 56 L246 63" stroke="#fb923c" stroke-width="3" fill="none"/>
      <path d="M402 56 H422 M422 56 L414 49 M422 56 L414 63" stroke="#fb923c" stroke-width="3" fill="none"/>
      <text x="330" y="102" fill="#fed7aa" font-family="Chakra Petch, sans-serif" font-size="12" text-anchor="middle">Add Steel Rebar to stop cracks!</text>
    </svg>`,
  },
  steel_rebar: {
    id: 'steel_rebar',
    shortName: 'Steel Rebar Grids',
    tag: 'REINFORCEMENT · TENSION PROTECTION',
    title: 'How Steel Rebar Saves Concrete Frames',
    body: 'Rebar ("reinforcing bar") has textured steel ribs that grip tightly inside poured concrete. During an earthquake, the school columns bend left and right. The steel rebar absorbs the pulling tension forces so the concrete stays intact instead of cracking open.',
    tip: 'Where to place it: Bottom stories carry the largest earthquake shear forces! Reinforce lower columns and central beams first.',
    svg: `<svg viewBox="0 0 440 110" width="440" height="110" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="110" rx="8" fill="#0f172a"/>
      <rect x="60" y="22" width="320" height="58" rx="6" fill="#64748b" fill-opacity="0.35" stroke="#94a3b8" stroke-width="2"/>
      <g stroke="#cbd5e1" stroke-width="3">
        <line x1="78" y1="36" x2="362" y2="36"/>
        <line x1="78" y1="51" x2="362" y2="51"/>
        <line x1="78" y1="66" x2="362" y2="66"/>
        <line x1="100" y1="28" x2="100" y2="74"/>
        <line x1="155" y1="28" x2="155" y2="74"/>
        <line x1="210" y1="28" x2="210" y2="74"/>
        <line x1="265" y1="28" x2="265" y2="74"/>
        <line x1="320" y1="28" x2="320" y2="74"/>
      </g>
      <circle cx="155" cy="51" r="4" fill="#f59e0b"/>
      <circle cx="210" cy="51" r="4" fill="#f59e0b"/>
      <circle cx="265" cy="51" r="4" fill="#f59e0b"/>
      <text x="220" y="98" fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="12" text-anchor="middle">Ribbed steel mesh locks into concrete &amp; carries 3× more tension</text>
    </svg>`,
  },
  story_drift: {
    id: 'story_drift',
    shortName: 'Inter-Story Drift',
    tag: 'BUILDING CODE · SAFETY LIMIT',
    title: 'Inter-Story Drift & Building Codes',
    body: 'Inter-story drift measures how far the ceiling of a floor shifts sideways compared to its own floor, divided by the floor height. If a classroom leans too far (above the red Building Code Limit, like 2.0%), windows shatter, walls buckle, and students are in danger.',
    tip: 'Watch the Story Drift meters on the right during every Shake-Table test! Green = Safe, Amber = Close to Limit, Red = Code Violation!',
    svg: `<svg viewBox="0 0 440 115" width="440" height="115" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="115" rx="8" fill="#0f172a"/>
      <rect x="90" y="28" width="110" height="66" fill="none" stroke="#475569" stroke-width="2" stroke-dasharray="5 4"/>
      <polygon points="122,28 232,28 200,94 90,94" fill="#38bdf8" fill-opacity="0.18" stroke="#38bdf8" stroke-width="3"/>
      <line x1="90" y1="20" x2="122" y2="20" stroke="#f59e0b" stroke-width="3"/>
      <text x="106" y="14" fill="#f59e0b" font-family="Space Mono, monospace" font-size="11" text-anchor="middle">Δ Drift</text>
      <text x="330" y="45" fill="#22c55e" font-family="Space Mono, monospace" font-size="13" font-weight="700" text-anchor="middle">≤ 2.0% = SAFE</text>
      <text x="330" y="70" fill="#ef4444" font-family="Space Mono, monospace" font-size="13" font-weight="700" text-anchor="middle">&gt; 2.0% = UNSAFE</text>
      <text x="330" y="92" fill="#94a3b8" font-family="Chakra Petch, sans-serif" font-size="11" text-anchor="middle">Keep every floor inside code!</text>
    </svg>`,
  },
  base_isolator: {
    id: 'base_isolator',
    shortName: 'Base Isolators',
    tag: 'NEW SYSTEM · SEISMIC DECOUPLING',
    title: 'Rubber-Lead Base Isolators',
    body: 'Instead of bolting a school rigidly to solid bedrock, engineers mount the whole building on layered rubber-and-steel pads with a soft lead core. When the bedrock shakes violently, the rubber pads flex sideways like shock absorbers while the lead core turns shaking energy into harmless heat!',
    tip: 'Install Base Isolators on all 3 foundation pads beneath the ground floor, and tune their flexibility (Balanced or Soft) to let the building glide smoothly.',
    svg: `<svg viewBox="0 0 440 120" width="440" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="120" rx="8" fill="#0f172a"/>
      <rect x="85" y="16" width="270" height="22" rx="4" fill="#94a3b8"/>
      <text x="220" y="31" fill="#0f172a" font-family="Chakra Petch, sans-serif" font-size="12" font-weight="700" text-anchor="middle">SCHOOL FOUNDATION (Stays Calm)</text>
      <polygon points="120,38 175,38 195,78 140,78" fill="#334155" stroke="#38bdf8" stroke-width="2"/>
      <polygon points="142,38 154,38 174,78 162,78" fill="#cbd5e1"/>
      <polygon points="245,38 300,38 320,78 265,78" fill="#334155" stroke="#38bdf8" stroke-width="2"/>
      <polygon points="267,38 279,38 299,78 287,78" fill="#cbd5e1"/>
      <rect x="55" y="78" width="330" height="24" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
      <text x="220" y="94" fill="#fbbf24" font-family="Chakra Petch, sans-serif" font-size="12" font-weight="700" text-anchor="middle">← SHAKING BEDROCK &amp; SHAKE TABLE →</text>
    </svg>`,
  },
  resonance_tmd: {
    id: 'resonance_tmd',
    shortName: 'Resonance & Roof Damper',
    tag: 'NEW SYSTEM · COUNTER-SWAY PHYSICS',
    title: 'Resonant Frequency & Tuned Mass Dampers',
    body: 'Every building has a natural rhythm (Natural Frequency, measured in Hz). If earthquake waves push at that exact rhythm — called Resonance — the building swings wildly higher and higher, just like pushing someone on a playground swing at the exact right moment! A Roof Tuned Mass Damper (TMD) is a giant counterweight on springs that swings in the OPPOSITE direction to cancel the sway.',
    tip: 'Place the Roof Damper on top of the school, then slide its Tuning Hz to match the Building Natural Frequency shown in the top-right meter!',
    svg: `<svg viewBox="0 0 440 120" width="440" height="120" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="120" rx="8" fill="#0f172a"/>
      <rect x="120" y="18" width="200" height="58" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
      <path d="M132 47 L146 39 L156 55 L166 39 L176 47" stroke="#38bdf8" stroke-width="2.5" fill="none"/>
      <rect x="176" y="30" width="68" height="34" rx="5" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/>
      <text x="210" y="51" fill="#0f172a" font-family="Space Mono, monospace" font-size="11" font-weight="700" text-anchor="middle">MASS</text>
      <path d="M244 47 L258 39 L268 55 L278 39 L292 47" stroke="#38bdf8" stroke-width="2.5" fill="none"/>
      <text x="112" y="96" fill="#f97316" font-family="Chakra Petch, sans-serif" font-size="12" font-weight="700" text-anchor="middle">Building sways →</text>
      <text x="328" y="96" fill="#22c55e" font-family="Chakra Petch, sans-serif" font-size="12" font-weight="700" text-anchor="middle">← Damper pulls back!</text>
    </svg>`,
  },
  mag8_megathrust: {
    id: 'mag8_megathrust',
    shortName: 'Magnitude 8.0 Strategy',
    tag: 'FINAL CHALLENGE · MEGATHRUST',
    title: 'Surviving a Magnitude 8.0 Earthquake',
    body: 'A Magnitude 8.0 quake releases over 30× more energy than a Magnitude 7.0 quake! No single tool is enough on its own. Real seismic engineers layer three defenses together: (1) Base Isolators to block ground shock, (2) Steel Rebar Grids in high-tension columns, and (3) a Roof Tuned Mass Damper matched to the tower’s resonant rhythm.',
    tip: 'Final Checklist: All 3 Base Isolators (Balanced or Soft), Rebar in the lower 3 stories’ columns & beams, and Roof Damper tuned to 1.3 Hz!',
    svg: `<svg viewBox="0 0 440 115" width="440" height="115" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="440" height="115" rx="8" fill="#0f172a"/>
      <rect x="30" y="20" width="115" height="72" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
      <text x="87" y="48" fill="#38bdf8" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">1. ISOLATE</text>
      <text x="87" y="68" fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="11" text-anchor="middle">Rubber-Lead Pads</text>

      <rect x="162" y="20" width="115" height="72" rx="8" fill="#1e293b" stroke="#f97316" stroke-width="2"/>
      <text x="220" y="48" fill="#f97316" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">2. REINFORCE</text>
      <text x="220" y="68" fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="11" text-anchor="middle">Steel Rebar Grids</text>

      <rect x="295" y="20" width="115" height="72" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
      <text x="352" y="48" fill="#f59e0b" font-family="Chakra Petch, sans-serif" font-size="13" font-weight="700" text-anchor="middle">3. DAMPEN</text>
      <text x="352" y="68" fill="#cbd5e1" font-family="Chakra Petch, sans-serif" font-size="11" text-anchor="middle">1.3 Hz Roof TMD</text>
    </svg>`,
  },
};

export const TUTORIAL_STEPS = [
  {
    step: 'STEP 1/4',
    text: 'Look at the glowing orange-red zones on the school’s lower concrete columns. That is TENSION stress — plain concrete snaps when pulled!',
    action: 'Next',
  },
  {
    step: 'STEP 2/4',
    text: 'Select "Steel Rebar" below and tap/click the glowing orange slots on Floor 1 & Floor 2 to embed steel rebar grids.',
    action: 'Got It',
  },
  {
    step: 'STEP 3/4',
    text: 'Watch the "STORY DRIFT" meters on the right. Every story must stay below the red 2.0% Building Code line to keep students safe!',
    action: 'Next',
  },
  {
    step: 'STEP 4/4',
    text: 'Ready to test? Press "RUN QUAKE TEST" to fire up the hydraulic shake table and watch your reinforced school handle the tremor!',
    action: 'Start Building',
  },
];
