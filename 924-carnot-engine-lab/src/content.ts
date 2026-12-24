import type { ChallengeMission, DialogueCard, GlossaryEntry } from './types';

export const PHASE_INFO = [
  {
    index: 0 as const,
    name: 'Isothermal Expansion',
    shortName: '1. Hot Expand',
    badge: 'HEAT IN (Q_in)',
    color: '#E65B28',
    plainSummary: 'Gas absorbs heat from the hot plate and pushes the piston outward at steady temperature.',
  },
  {
    index: 1 as const,
    name: 'Adiabatic Expansion',
    shortName: '2. Cool Expand',
    badge: 'INSULATED',
    color: '#C78A2B',
    plainSummary: 'No heat enters or leaves. The gas keeps expanding, spending its own energy and cooling down.',
  },
  {
    index: 2 as const,
    name: 'Isothermal Compression',
    shortName: '3. Cold Compress',
    badge: 'HEAT OUT (Q_out)',
    color: '#2A7DA8',
    plainSummary: 'The piston pushes down while touching the cold sink, releasing leftover heat at steady temperature.',
  },
  {
    index: 3 as const,
    name: 'Adiabatic Compression',
    shortName: '4. Heat Compress',
    badge: 'INSULATED',
    color: '#7E5FA8',
    plainSummary: 'Insulated again! Squeezing the gas raises its temperature back up to T_hot to close the loop.',
  },
];

export const TUTORIAL_STEPS: {
  step: number;
  title: string;
  goalText: string;
  introCard: DialogueCard;
}[] = [
  {
    step: 0,
    title: 'Step 1/4: Trace Your First Heat Loop',
    goalText: 'Complete 1 full Carnot cycle (drag the piston or hold Drive Cycle).',
    introCard: {
      id: 'tut_1',
      speaker: 'Chief Engineer Maya',
      title: 'Welcome to the Carnot Engine Lab!',
      body: 'Hi! I am Maya. Together we will run a real heat engine—turning thermal energy into spinning mechanical work. Watch how the piston on the left traces a glowing loop on the Pressure-Volume (PV) graph on the right!',
      term: {
        word: 'Isothermal vs. Adiabatic',
        definition:
          'Isothermal means temperature stays steady while heat flows in or out. Adiabatic means the cylinder is insulated so zero heat crosses the walls.',
      },
      tip: 'Hold "Drive Cycle", press SPACE, or drag the brass piston handle to guide the gas through all 4 phases!',
      buttonLabel: 'Let’s Run It!',
    },
  },
  {
    step: 1,
    title: 'Step 2/4: Push the Carnot Limit',
    goalText: 'Adjust T_hot & T_cold until Carnot Limit >= 60%, then finish 1 cycle.',
    introCard: {
      id: 'tut_2',
      speaker: 'Chief Engineer Maya',
      title: 'The Second Law & The Carnot Limit',
      body: 'Nice loop! The shaded area inside your PV loop is the Net Work (W) your engine produced. Notice that some heat ALWAYS flows into the cold sink—no heat engine can ever be 100% efficient!',
      term: {
        word: 'Carnot Limit (1 - T_cold / T_hot)',
        definition:
          'Nature’s strict speed limit on heat-engine efficiency, measured in Kelvin (K). A bigger temperature gap between hot and cold raises your maximum possible efficiency.',
      },
      tip: 'Use the Hot Reservoir and Cold Sink sliders to reach at least 60% Carnot Limit, then complete a cycle.',
      buttonLabel: 'Adjust Temps',
    },
  },
  {
    step: 2,
    title: 'Step 3/4: Seal the Valve Leak',
    goalText: 'Click "Tighten Seal" (or tap the hissing valve) and finish a clean cycle.',
    introCard: {
      id: 'tut_3',
      speaker: 'Chief Engineer Maya',
      title: 'Heads Up — Valve Seal Bleed-Off!',
      body: 'Real power plants battle tiny pressure leaks! When a valve seal loosens, gas pressure bleeds below the ideal curve—shrinking your PV loop area and dropping efficiency below the Carnot Limit.',
      term: {
        word: 'PV-Loop Work Area',
        definition:
          'On a Pressure-Volume graph, the area enclosed by the loop equals the mechanical work extracted each cycle. Pressure leaks pinch that area smaller!',
      },
      tip: 'Hit "Tighten Seal" (key F) or tap the glowing hissing valve directly to snap it back onto the ideal curve!',
      buttonLabel: 'Fix the Leak!',
    },
  },
  {
    step: 3,
    title: 'Step 4/4: Recover Waste Heat (Cogeneration)',
    goalText: 'Switch Cogeneration ON and complete a cycle with >= 75% Plant Efficiency.',
    introCard: {
      id: 'tut_4',
      speaker: 'Chief Engineer Maya',
      title: 'Smart Engineering: Cogeneration!',
      body: 'Even a perfect Carnot engine must reject waste heat to the cold sink because of Entropy. Real-world Combined Heat & Power (CHP) plants route that warm exhaust through a heat exchanger to heat nearby buildings!',
      term: {
        word: 'Entropy & Cogeneration',
        definition:
          'Entropy is nature’s tendency for energy to spread out. Cogeneration does not break the Carnot limit for electricity, but it reuses leftover thermal energy to boost total plant efficiency!',
      },
      tip: 'Toggle "Cogeneration Loop" ON and run one more cycle to see Combined Plant Efficiency soar!',
      buttonLabel: 'Enable Recovery',
    },
  },
];

export const TUTORIAL_COMPLETE_CARD: DialogueCard = {
  id: 'tut_done',
  speaker: 'Chief Engineer Maya',
  title: 'Certified Thermal Systems Engineer!',
  body: 'You mastered the Carnot Cycle, sealed pressure bleed-offs, and unlocked cogeneration recovery! Ready for real-world plant missions, or want to experiment freely in Sandbox mode?',
  tip: 'You can open the Glossary anytime to review thermodynamics terms and equations.',
  buttonLabel: 'Start Missions!',
};

export const CHALLENGE_MISSIONS: ChallengeMission[] = [
  {
    id: 'mission_geothermal',
    number: 1,
    title: 'Geothermal Steam Plant',
    context: 'Underground geothermal vents cap our boiler at 700 K. Tune the cold cooling tower to maximize efficiency!',
    objectiveText: 'Complete a cycle with Engine Efficiency >= 55% while T_hot <= 700 K.',
    check: (s) =>
      s.lastCycle !== null &&
      s.tHot <= 700 &&
      s.lastCycle.engineEfficiency >= 0.55,
    rewardText: 'Geothermal turbine balanced! Lowering T_cold is just as powerful as raising T_hot.',
  },
  {
    id: 'mission_district',
    number: 2,
    title: 'Campus District Heating (CHP)',
    context: 'Winter has arrived! Use Cogeneration to heat campus dorms while keeping seals leak-free.',
    objectiveText: 'Complete a leak-free cycle with Cogeneration ON and Plant Efficiency >= 82%.',
    check: (s) =>
      s.lastCycle !== null &&
      s.cogeneration &&
      !s.lastCycle.hadLeakThisCycle &&
      s.lastCycle.plantEfficiency >= 0.82,
    rewardText: 'Campus buildings are cozy and warm! Combined Heat & Power captures energy most plants waste.',
  },
  {
    id: 'mission_peak_work',
    number: 3,
    title: 'Peak Grid Output',
    context: 'Evening power demand is spiking! Maximize the PV-loop area to deliver heavy mechanical work.',
    objectiveText: 'Complete a single cycle producing >= 360 J of Net Mechanical Work (W).',
    check: (s) =>
      s.lastCycle !== null &&
      s.lastCycle.netWork >= 360,
    rewardText: 'Grid stabilized! You are now a Master of Thermodynamics—keep experimenting in Sandbox mode!',
  },
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Carnot Limit',
    formula: 'η_max = 1 − (T_cold / T_hot)',
    plainDefinition:
      'The absolute highest efficiency any heat engine can theoretically reach between two temperatures measured in Kelvin.',
    realWorldExample:
      'A coal or nuclear steam turbine running at 600 K with a 300 K river cooling sink can never convert more than 50% of its heat into electricity.',
  },
  {
    term: 'Isothermal Process',
    formula: 'T = constant  (P × V = constant)',
    plainDefinition:
      'A step where gas expands or compresses slowly while staying at the exact same temperature by absorbing or releasing heat.',
    realWorldExample:
      'Heating a metal cylinder on a steady burner so the gas pushes a piston smoothly without cooling off.',
  },
  {
    term: 'Adiabatic Process',
    formula: 'Q = 0  (P × V^γ = constant)',
    plainDefinition:
      'A step with complete thermal insulation—zero heat enters or escapes, so expanding gas cools down and compressed gas heats up.',
    realWorldExample:
      'When you pump up a bicycle tire quickly, the pump barrel gets hot from adiabatic compression!',
  },
  {
    term: 'PV-Loop Work Area',
    formula: 'W = ∮ P dV',
    plainDefinition:
      'The shaded area enclosed by a closed cycle on a Pressure-Volume graph. Bigger enclosed area means more useful mechanical work per turn.',
    realWorldExample:
      'Car engines and steam pistons measure indicator diagrams (PV loops) to tune valve timing and maximize horsepower.',
  },
  {
    term: 'Entropy',
    formula: 'ΔS ≥ Q / T',
    plainDefinition:
      'A measure of how spread-out thermal energy becomes. Because total entropy cannot decrease, some heat must always be rejected to a colder place.',
    realWorldExample:
      'A hot cup of cocoa naturally warms the room around it, never spontaneously freezing to boil itself hotter.',
  },
  {
    term: 'Cogeneration (CHP)',
    formula: 'η_plant = (W + Q_recovered) / Q_in',
    plainDefinition:
      'Combined Heat and Power: capturing the leftover exhaust heat that an engine must reject and piping it to heat water or buildings.',
    realWorldExample:
      'Universities and hospitals use cogeneration turbines to generate electricity while warming classrooms and hot-water tanks at over 80% total efficiency.',
  },
];
