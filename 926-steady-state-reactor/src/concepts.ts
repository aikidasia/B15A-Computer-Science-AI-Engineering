import type { ConceptEntry, ConceptId, TutorialStepDef } from './types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  scale_up: {
    id: 'scale_up',
    tag: 'Scale-Up Physics',
    title: 'Why 10,000 Liters Overheats Faster Than a Beaker',
    body:
      'In a small glass beaker on a lab desk, heat escapes easily through the walls. When you scale up to a 10,000-liter factory vat, the liquid volume grows much faster than the outside wall area! Because there is less wall surface per liter of chemical, heat gets trapped inside—so engineers wrap the tank in a pressurized Cooling Jacket.',
    realWorld:
      'This is called the Surface-Area-to-Volume Ratio. Real chemical plants cannot simply build a giant copy of a lab flask—they must design active cooling jackets, baffles, and sensors to prevent meltdowns.',
    shortDef: 'Big tanks hold way more heat per unit of wall area than small lab beakers, so they need active cooling jackets.'
  },
  mass_balance: {
    id: 'mass_balance',
    tag: 'Core Principle',
    title: 'Mass Balance: What Goes In Must Come Out',
    body:
      'A Continuous Stirred-Tank Reactor (CSTR) runs non-stop. If Reactant Inflow is higher than Outflow, the tank fills up and risks overflowing. If Outflow is higher than Inflow, the tank drains dry! Keeping Inflow equal to Outflow achieves Steady-State Mass Balance.',
    realWorld:
      'Chemical engineers write this as: In − Out = Accumulation. At steady state, accumulation is zero so the factory produces steady, reliable batches 24/7.',
    shortDef: 'Matching Reactant Inflow to Product Outflow keeps the 10,000L tank level steady without overflowing or running dry.'
  },
  residence_time: {
    id: 'residence_time',
    tag: 'Reaction Timing',
    title: 'Residence Time: Giving Molecules Time to React',
    body:
      'Residence Time (τ) is the average number of minutes each drop of chemical spends inside the reactor before flowing out. Formula: Volume ÷ Flow Rate. If chemicals rush through too fast, they leave before turning into 98% pure product!',
    realWorld:
      'Pharmaceutical and clean-fuel plants carefully tune residence time so every drop reacts completely without wasting energy or factory hours.',
    shortDef: 'Average time (Volume ÷ Outflow) chemicals stay inside the vat to finish reacting into pure product.'
  },
  catalyst: {
    id: 'catalyst',
    tag: 'Reaction Chemistry',
    title: 'The Catalyst Bed',
    body:
      'A catalyst is a special material sitting at the bottom of the reactor that speeds up the chemical reaction without getting used up itself. Warming the Catalyst Bed boosts product purity toward 98%—but faster reactions also release more heat!',
    realWorld:
      'Catalysts are used in everything from car catalytic converters (cleaning exhaust) to making fertilizer, medicine, and recyclable plastics.',
    shortDef: 'A helper surface that speeds up chemical reactions so you can hit 98% purity at safer temperatures.'
  },
  exothermic_runaway: {
    id: 'exothermic_runaway',
    tag: 'Safety Warning',
    title: 'Exothermic Thermal Runaway!',
    body:
      'This reaction is exothermic—it releases heat as chemicals bond. If the core gets too hot (above 210°C), the heat speeds up the reaction, which creates EVEN MORE heat! That runaway feedback loop spikes pressure fast. Crank up Cooling Jacket flow or pull the Vent Lever immediately!',
    realWorld:
      'Preventing thermal runaway is the #1 safety job of a process engineer. Plants use automated alarms, cooling loops, and pressure relief valves (PRVs) as backup layers of safety.',
    shortDef: 'A dangerous chain reaction where heat speeds up the reaction, creating even more heat and pressure.'
  },
  coolant_clog: {
    id: 'coolant_clog',
    tag: 'Emergency Event',
    title: 'Coolant Pump Clog & Manual Relief Valves',
    body:
      'Mineral scale just clogged the Coolant Pump! Cold water can barely reach the cooling jacket, so temperature and pressure are spiking. Pull the VENT LEVER to safely release steam pressure, and hit FLUSH PUMP (or click the flashing red pump on the diagram) to clear the clog!',
    realWorld:
      'Industrial cooling pipes build up rust and mineral scale over time. Operators monitor pump flow gauges and use manual pressure relief valves (PRVs) and backflush cycles to stay safe.',
    shortDef: 'Blocked cooling pipes starve the jacket of cold water. Vent pressure with the PRV lever and flush the pump to recover.'
  },
  purity_surge: {
    id: 'purity_surge',
    tag: 'Mastery Bonus',
    title: 'Stabilization Bonus: High-Grade Yield Surge!',
    body:
      'Awesome engineering! By safely venting pressure, clearing the clog, and bringing the overheating vat back into the green zone, you protected the catalyst bed. The reactor responds with a temporary Purity Bonus and 2× High-Grade Yield Surge!',
    realWorld:
      'Smoothly recovering from an upset without triggering an emergency shutdown saves factories hours of downtime and prevents wasted off-spec chemical batches.',
    shortDef: 'Recovering safely from an overheating crisis earns a temporary purity boost and double Grade-A yield.'
  }
};

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'step_mass_balance',
    title: '1. Balance Inflow & Outflow',
    body:
      'Welcome to the 10,000L CSTR! Right now Inflow is higher than Outflow, so the tank is filling up. Drag Outflow to match Inflow (within ±15 L/min) for Steady Mass Balance.',
    goalText: 'Goal: Match Outflow close to Inflow (±15 L/min)',
    highlightControl: 'outflow',
    checkComplete: (s) => Math.abs(s.controls.inflow - s.controls.outflow) <= 15
  },
  {
    id: 'step_catalyst',
    title: '2. Warm Up the Catalyst Bed',
    body:
      'Now let’s boost product purity toward our 98% target! Raise Catalyst Temp to at least 175°C so reactants convert quickly inside the stirred vat.',
    goalText: 'Goal: Set Catalyst Temp to 175°C or higher',
    highlightControl: 'catalyst',
    checkComplete: (s) => s.controls.catalystTemp >= 175
  },
  {
    id: 'step_cooling',
    title: '3. Open the Cooling Jacket',
    body:
      'Because this 10,000L factory vat traps far more heat than a tabletop beaker, the exothermic reaction is heating up! Raise Cooling Jacket flow to at least 65% to hold a safe green temperature.',
    goalText: 'Goal: Raise Cooling Jacket to 65% or higher',
    highlightControl: 'coolant',
    checkComplete: (s) => s.controls.coolantFlow >= 65
  },
  {
    id: 'step_purity',
    title: '4. Hit 98% Product Purity!',
    body:
      'Watch the Purity gauge at the top! Keep tank volume steady (around 6,000–8,000 L), Residence Time near 22–32 min, and core temp in the green zone until Purity reaches 98.0%.',
    goalText: 'Goal: Reach 98.0% Purity safely (Core Temp < 210°C)',
    highlightControl: 'inflow',
    checkComplete: (s) => s.purity >= 98.0 && s.coreTemp < 210
  },
  {
    id: 'step_emergency',
    title: '5. Test the Manual Vent Lever',
    body:
      'Last safety check before live operations: if a coolant pump ever clogs, pull the VENT LEVER to release steam pressure safely, then press FLUSH PUMP. Pull and release the Vent Lever once to begin your shift!',
    goalText: 'Goal: Click/Tap PULL VENT LEVER once to test it',
    highlightControl: 'vent',
    checkComplete: (s) => s.controls.ventOpen
  }
];
