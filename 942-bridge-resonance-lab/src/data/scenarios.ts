import { ScenarioConfig, TutorialStep } from '../types';

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'tune-stiffness',
    highlightControl: 'stiffness',
    conceptToTrigger: 'natural-frequency',
    mentorTitle: 'STEP 1 OF 3 • SHIFT NATURAL FREQUENCY',
    mentorPrompt:
      'Danger! The cyan Bridge wave matches the amber Wind wave (resonance!). Drag DECK STIFFNESS higher or lower until the two waveforms separate (Δf ≥ 0.30 Hz).',
    checkComplete: (_controls, telemetry) => telemetry.freqSeparationHz >= 0.3,
  },
  {
    id: 'open-vents',
    highlightControl: 'vents',
    conceptToTrigger: 'vortex-shedding',
    mentorTitle: 'STEP 2 OF 3 • OPEN TRUSS WIND-VENTS',
    mentorPrompt:
      'Nice frequency separation! Now slide TRUSS WIND-VENTS to at least 45% Open so wind passes smoothly through the deck slots instead of creating swirling vortices.',
    checkComplete: (controls) => controls.vents >= 45,
  },
  {
    id: 'add-dampers',
    highlightControl: 'dampers',
    conceptToTrigger: 'structural-damping',
    mentorTitle: 'STEP 3 OF 3 • ENGAGE HYDRAULIC DAMPERS',
    mentorPrompt:
      'Great airflow! Finally, raise HYDRAULIC DAMPERS to at least 45% to absorb leftover vibration energy and hold the bridge steady until the test finishes!',
    checkComplete: (controls) => controls.dampers >= 45,
  },
];

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'tutorial-calibration',
    index: 0,
    kicker: 'TEST 1 OF 4 • GUIDED LAB',
    name: 'Wind-Tunnel Calibration',
    shortDesc: 'Guided walkthrough with Dr. Vance: stop resonance in a steady 42 mph coastal wind.',
    targetSeconds: 8,
    isTutorial: true,
    initialControls: {
      stiffness: 40, // ~1.05 Hz -> right on top of 42 mph vortex freq!
      vents: 0,
      dampers: 10,
    },
    windProfile: () => 42,
    introConcept: 'aeroelastic-flutter',
    mentorTip: 'Hold steady! Watch the Stability Test bar fill to 100% while the bridge stays calm.',
    successSummary:
      'Calibration passed! By separating the bridge’s natural frequency from the wind’s vortex frequency, opening truss slots, and adding hydraulic damping, you completely defeated aeroelastic flutter.',
  },
  {
    id: 'steady-crosswind',
    index: 1,
    kicker: 'TEST 2 OF 4 • STEADY GALE',
    name: 'Steady Crosswind',
    shortDesc: 'A strong 56 mph strait wind locks onto the deck. Tune stiffness, vents, and dampers on your own.',
    targetSeconds: 12,
    initialControls: {
      stiffness: 62, // ~1.38 Hz -> close to 56 mph vortex freq
      vents: 10,
      dampers: 15,
    },
    windProfile: (elapsed) => 56 + Math.sin(elapsed * 0.45) * 2.5,
    mentorTip:
      '56 mph steady crosswind! Separate the cyan Bridge wave from the amber Vortex wave, open your wind-vents, and engage dampers.',
    successSummary:
      'Excellent work! Under a steady 56 mph gale, your aerodynamic deck slots cut vortex force in half and your stiffness tuning kept the bridge out of resonance.',
  },
  {
    id: 'gusting-gale',
    index: 2,
    kicker: 'TEST 3 OF 4 • VARIABLE WIND',
    name: 'Gusting Gale',
    shortDesc: 'Storm gusts surge between 34 and 68 mph, shifting the amber vortex wave in real time!',
    targetSeconds: 16,
    initialControls: {
      stiffness: 45,
      vents: 20,
      dampers: 20,
    },
    windProfile: (elapsed) => 51 + Math.sin(elapsed * 0.42) * 17,
    introConcept: 'active-tuning',
    mentorTip:
      'Watch the amber Vortex wave drift as gusts surge! Keep the cyan Bridge wave safely clear and keep vents & dampers high.',
    successSummary:
      'Gusting Gale conquered! You tracked shifting wind frequencies live on the oscilloscope — just like a real suspension-bridge structural monitoring center.',
  },
  {
    id: 'resonance-storm',
    index: 3,
    kicker: 'TEST 4 OF 4 • FINAL EXAM',
    name: 'Resonance Storm',
    shortDesc: 'Violent squall fronts sweep straight across the frequency spectrum. Keep the span intact!',
    targetSeconds: 20,
    initialControls: {
      stiffness: 50,
      vents: 15,
      dampers: 15,
    },
    windProfile: (elapsed) =>
      58 + Math.sin(elapsed * 0.55) * 20 + Math.cos(elapsed * 1.15) * 7,
    mentorTip:
      'Category-4 Resonance Storm! Actively dodge the sweeping amber wave with Deck Stiffness while maximizing vents and dampers!',
    successSummary:
      'Master Structural Engineer! Your bridge survived a full Resonance Storm with zero catastrophic flutter. Free Lab Sandbox is now open for your own experiments!',
  },
  {
    id: 'free-sandbox',
    index: 4,
    kicker: 'OPEN EXPERIMENTATION',
    name: 'Free Lab Sandbox',
    shortDesc: 'Control wind speed yourself! Trigger resonance on purpose or design an indestructible span.',
    targetSeconds: 0,
    isSandbox: true,
    initialControls: {
      stiffness: 42,
      vents: 25,
      dampers: 25,
    },
    windProfile: (_elapsed, sandboxWindMph) => sandboxWindMph,
    mentorTip:
      'Sandbox Mode: Drag Storm Wind Speed to match the cyan wave and watch flutter grow, then rescue the bridge with vents & dampers!',
    successSummary: 'Sandbox experiment complete!',
  },
];
