import { GlossaryTerm } from '../types';

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'boiling_point',
    title: 'Boiling Point (°C)',
    definition:
      'The temperature where a liquid turns into vapor bubbles. Lighter molecules have lower boiling points, so they evaporate first and climb toward the top of the tower.',
    analogy:
      'Think of a race: light vapors sprint to the top floor while heavier liquids stay on the lower floors.',
  },
  {
    id: 'reboiler_heat',
    title: 'Reboiler Heat (%)',
    definition:
      'The heater at the bottom of the tower that boils the mixed liquid into rising vapor. Too little heat stalls separation; too much heat causes a Vapor Flood.',
    analogy:
      'Like turning up the stove under a pot of soup—enough heat creates a steady simmer, while max heat makes it boil over!',
  },
  {
    id: 'trays',
    title: 'Separation Trays (4–12)',
    definition:
      'Stacked perforated plates inside the tower where rising hot vapor bubbles through cooler liquid. Each tray gives molecules another chance to separate by boiling point.',
    analogy:
      'More trays act like extra sorting filters—great for separating liquids with close boiling points, though they narrow your flood margin slightly.',
  },
  {
    id: 'reflux_ratio',
    title: 'Top Reflux Ratio (R : 1)',
    definition:
      'How much condensed liquid from the top condenser is sent back down the tower compared to how much is collected as product. Higher reflux boosts purity but slows down collection and uses more energy per liter.',
    analogy:
      'Like rinsing dishes a second time: sending some clean liquid back down washes away stray heavy molecules, making the top product extra pure!',
  },
  {
    id: 'vapor_flood',
    title: 'Vapor Flood',
    definition:
      'A hydraulic backup that happens when reboiler heat is too high. Upward vapor rushes so fast through the tray holes that condensed liquid cannot drain downward, causing foam and ruined purity.',
    analogy:
      'Imagine trying to walk down a narrow staircase while a huge crowd sprints upward—everything jams up until you slow the rush!',
  },
  {
    id: 'side_draw',
    title: 'Side-Draw Ports',
    definition:
      'Outlets built into middle trays of the tower. Because the tower is hotter at the bottom and cooler at the top, medium-boiling liquids naturally pool on middle trays where they can be drawn off.',
    analogy:
      'Like elevator stops on different floors—each chemical exits at the exact floor matching its boiling temperature.',
  },
  {
    id: 'purity',
    title: 'Fraction Purity (%)',
    definition:
      'The percentage of the desired chemical inside a collection flask. If contaminated liquid enters a flask early, click "Flush Flasks" after tuning the tower to collect a clean batch.',
    analogy:
      '92% purity means 92 out of every 100 drops in the flask are the exact ingredient you wanted.',
  },
  {
    id: 'crude_refining',
    title: 'Multi-Cut Fractional Refining',
    definition:
      'Real refineries separate complex mixtures into 4 or more cuts at once using 10–12+ theoretical trays, careful heat right below the flood limit, and high reflux to keep neighboring fuels from mixing.',
    analogy:
      'One tall tower acts like a whole factory in a single column—sorting light naphtha, jet fuel, diesel, and heavy oil simultaneously!',
  },
  {
    id: 'energy',
    title: 'Energy Efficiency (kWh)',
    definition:
      'Total electrical energy spent by the reboiler to finish the batch. Higher heat and overly high reflux burn more kWh. Find the sweet spot that hits target purity with the least energy for 3 Stars!',
    analogy:
      'Just like driving at a steady highway speed saves gas compared to flooring the pedal and braking.',
  },
];

export function getGlossaryTerm(id: string): GlossaryTerm {
  return GLOSSARY_TERMS.find((t) => t.id === id) ?? GLOSSARY_TERMS[0];
}
