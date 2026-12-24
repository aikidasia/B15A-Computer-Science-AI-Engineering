import type { ExplanationPopup, GlossaryEntry, StageConfig, TutorialStep } from './types';

export const STAGES: StageConfig[] = [
  {
    id: 0,
    code: 'SHIFT 01',
    name: 'Coastal Brackish',
    subtitle: 'Estuary water with moderate salt (14 g/L)',
    baseSalinity: 14,
    targetYield: 75,
    foulingRate: 1.5,
    eventIntervalSec: 26,
    allowedEvents: ['valve_drop', 'salinity_spike'],
    targetEnergyKwh: 2.6,
    introPopupId: 'stage_0_intro',
  },
  {
    id: 1,
    code: 'SHIFT 02',
    name: 'Open Ocean',
    subtitle: 'Full seawater salinity (35 g/L)',
    baseSalinity: 35,
    targetYield: 105,
    foulingRate: 2.3,
    eventIntervalSec: 21,
    allowedEvents: ['valve_drop', 'salinity_spike', 'fouling_surge', 'erx_trip'],
    targetEnergyKwh: 3.4,
    introPopupId: 'stage_1_intro',
  },
  {
    id: 2,
    code: 'SHIFT 03',
    name: 'High-Salinity Brine',
    subtitle: 'Dense hypersaline feed (46 g/L)',
    baseSalinity: 46,
    targetYield: 130,
    foulingRate: 3.1,
    eventIntervalSec: 17,
    allowedEvents: ['valve_drop', 'salinity_spike', 'fouling_surge', 'erx_trip'],
    targetEnergyKwh: 4.3,
    introPopupId: 'stage_2_intro',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'tut_osmosis',
    stepNumber: 1,
    title: 'Watch Natural Osmosis',
    body: 'Look at the Membrane Chamber! Fresh water naturally drifts toward salty water across a semi-permeable membrane. That natural pull is called Osmotic Pressure.',
    highlightTarget: 'membrane',
    actionHint: 'Tap "Next Step" to begin reversing the flow',
  },
  {
    id: 'tut_valve',
    stepNumber: 2,
    title: 'Open the Feed Flow Valve',
    body: 'First, let seawater into the system. Slide the Feed Valve up to at least 60% so the high-pressure pump has steady water to push.',
    highlightTarget: 'valve',
    actionHint: 'Raise Feed Valve to 60% or higher',
  },
  {
    id: 'tut_pump',
    stepNumber: 3,
    title: 'Beat the Osmotic Threshold!',
    body: 'Now increase Pump Pressure above the Osmotic Threshold (marked in amber on the slider and balance scale). Pure water squeezes through while salt ions stay behind!',
    highlightTarget: 'pump',
    actionHint: 'Push Pump Pressure into the green Optimal Zone (~20–28 bar)',
  },
  {
    id: 'tut_erx',
    stepNumber: 4,
    title: 'Turn On Energy Recovery (ERX)',
    body: 'Leftover salty brine still carries huge pressure! Engage the Pressure Exchanger (ERX) loop to recycle that pressure and cut electricity use (kWh/m³) by ~42%.',
    highlightTarget: 'erx',
    actionHint: 'Click the Energy Recovery (ERX) button to turn it ON',
  },
  {
    id: 'tut_backwash',
    stepNumber: 5,
    title: 'Clear Membrane Fouling',
    body: 'Minerals and tiny particles slowly clog the membrane (Fouling %). We simulated 45% fouling—press Backwash to flush the membrane clean!',
    highlightTarget: 'backwash',
    actionHint: 'Press Backwash to clean the membrane',
  },
];

export const EXPLANATION_POPUPS: Record<string, ExplanationPopup> = {
  stage_1_intro: {
    id: 'stage_1_intro',
    badge: 'SHIFT 02 BRIEFING',
    title: 'Open Ocean Desalination',
    summary:
      'Ocean seawater holds about 35 grams of salt per liter—more than double coastal brackish water!',
    scienceFact:
      'Higher salinity creates stronger Osmotic Pressure (~27 bar). Your pump must push harder to squeeze pure water through the membrane.',
    tip: 'Keep Energy Recovery (ERX) ON and stay in the green pressure zone to avoid wasting electricity.',
  },
  stage_2_intro: {
    id: 'stage_2_intro',
    badge: 'SHIFT 03 BRIEFING',
    title: 'High-Salinity Brine Recovery',
    summary:
      'You are now processing concentrated 46 g/L brine! Osmotic pressure starts near 36 bar and minerals clog the membrane faster.',
    scienceFact:
      'Real desalination engineers balance high driving pressure with scheduled backwashes so membranes last years without rupturing.',
    tip: 'Watch for sudden salinity spikes and backwash before fouling passes 55%.',
  },
  first_fouling: {
    id: 'first_fouling',
    badge: 'MEMBRANE CARE',
    title: 'Membrane Fouling Detected',
    summary:
      'Salt crystals and tiny organic particles are sticking to the salty side of the semi-permeable membrane.',
    scienceFact:
      'Fouling blocks microscopic pores, forcing your pump to push harder for less clean water—which spikes energy use per cubic meter.',
    tip: 'Tap BACKWASH whenever fouling climbs above 45–55% to flush the pores clear.',
  },
  event_valve_drop: {
    id: 'event_valve_drop',
    badge: 'MAINTENANCE EVENT',
    title: 'Pressure Drop — Faulty Valve!',
    summary:
      'A sticky intake valve just caused your pump pressure to drop suddenly!',
    scienceFact:
      'If pump pressure falls below the Osmotic Threshold, reverse osmosis stops and clean water can flow backward into the brine.',
    tip: 'Quickly adjust Pump Pressure and Feed Valve back into the glowing green zone for an efficiency bonus!',
  },
  event_salinity_spike: {
    id: 'event_salinity_spike',
    badge: 'MAINTENANCE EVENT',
    title: 'Tidal Salinity Spike!',
    summary:
      'A pocket of extra-salty water just entered the intake pipe, raising the Osmotic Threshold!',
    scienceFact:
      'Every extra 10 g/L of salt adds roughly 7.8 bar of osmotic pressure that the pump must overcome.',
    tip: 'Raise Pump Pressure to stay above the new threshold—then lower it once the spike passes so you save energy!',
  },
  event_fouling_surge: {
    id: 'event_fouling_surge',
    badge: 'MAINTENANCE EVENT',
    title: 'Mineral & Algae Fouling Surge!',
    summary:
      'Cloudy seawater is rapidly coating the membrane surface.',
    scienceFact:
      'Coastal desalination plants run automatic backwash cycles during storms or algae blooms to protect their membranes.',
    tip: 'Trigger a Backwash right away to clear the buildup and restore pure water flow.',
  },
  event_erx_trip: {
    id: 'event_erx_trip',
    badge: 'MAINTENANCE EVENT',
    title: 'Energy Exchanger Offline!',
    summary:
      'A safety sensor tripped the Pressure Exchanger (ERX) bypass, sending pressurized brine straight out without recycling its energy.',
    scienceFact:
      'Without energy recovery, reverse-osmosis plants use nearly twice as much electricity per cubic meter of drinking water.',
    tip: 'Re-engage the ERX toggle to spin the pressure exchanger rotor back up!',
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Osmosis (Natural Flow)',
    plainDefinition:
      'Water naturally moves through a filter from the fresher side toward the saltier side to even out the saltiness.',
    realWorldNote: 'This is how plant roots absorb water from soil.',
  },
  {
    term: 'Osmotic Pressure (bar)',
    plainDefinition:
      'The strength of that natural water pull. Saltier water has a higher osmotic pressure threshold.',
    realWorldNote: 'Ocean seawater (~35 g/L) has an osmotic pressure of about 27 bar—like diving 270 meters underwater!',
  },
  {
    term: 'Reverse Osmosis (RO)',
    plainDefinition:
      'Pushing salty water harder than its osmotic pressure so pure water squeezes through the membrane while salt stays behind.',
    realWorldNote: 'Over 20,000 desalination plants worldwide supply drinking water using reverse osmosis.',
  },
  {
    term: 'Semi-Permeable Membrane',
    plainDefinition:
      'A super-fine barrier with microscopic pores tiny enough to let water molecules pass through while blocking salt ions.',
    realWorldNote: 'Modern RO membranes are wound into tight spiral cartridges.',
  },
  {
    term: 'Energy Recovery (ERX)',
    plainDefinition:
      'A spinning pressure exchanger that captures leftover pressure from exiting brine and uses it to help push incoming seawater.',
    realWorldNote: 'Pressure exchangers cut modern desalination plant energy use by 40% to 60%.',
  },
  {
    term: 'Membrane Fouling & Backwash',
    plainDefinition:
      'When minerals and tiny particles clog membrane pores. A backwash briefly pulses water backward to rinse the filter clean.',
    realWorldNote: 'Keeping membranes clean lowers kWh/m³ and extends filter life.',
  },
  {
    term: 'kWh / m³ (Energy Use)',
    plainDefinition:
      'Kilowatt-hours of electricity spent to make 1 cubic meter (1,000 liters) of clean drinking water. Lower is greener and better!',
    realWorldNote: 'Top real-world seawater RO plants achieve about 2.5–3.5 kWh/m³.',
  },
];
