import type { ConceptDefinition, ConceptId } from './types';

export const CONCEPTS: Record<ConceptId, ConceptDefinition> = {
  bottleneck: {
    id: 'bottleneck',
    eyebrow: 'Theory of Constraints',
    term: 'What is a Bottleneck?',
    plainDefinition:
      'A bottleneck is the single slowest station on your factory floor. Just like the narrow neck of a bottle limits how fast water pours out, the slowest machine sets the top speed of the entire factory.',
    realWorldExample:
      'Real-World Link: In a school cafeteria line, if the cashier takes 30 seconds per student while food servers take 5 seconds, making the food servers faster will not speed up lunch—only helping the cashier does!',
  },
  wip: {
    id: 'wip',
    eyebrow: 'Lean Manufacturing',
    term: 'Work-in-Process (WIP) Inventory',
    plainDefinition:
      'WIP is all the half-built parts sitting in piles between machines. High WIP clogs the floor, hides quality defects, and makes every customer order wait much longer to finish.',
    realWorldExample:
      'Real-World Link: Think of half-finished homework assignments stacked on a desk. Finishing one assignment cleanly beats having 12 half-done pages piling up!',
  },
  non_bottleneck_trap: {
    id: 'non_bottleneck_trap',
    eyebrow: 'Theory of Constraints Alert',
    term: 'Why Speeding Up Fast Machines Backfires',
    plainDefinition:
      'Speeding up a station that is NOT the bottleneck cannot increase total factory output. Instead, it pushes extra half-built parts into the bottleneck, creating huge WIP pileups, jams, and wasted money!',
    realWorldExample:
      'Real-World Link: Always focus improvements on the pulsing red Bottleneck first—shift tasks away from it to faster neighbors instead of rushing non-bottlenecks.',
  },
  kanban_pull: {
    id: 'kanban_pull',
    eyebrow: 'Lean Pull Systems',
    term: 'Push vs. Pull (Kanban Cards)',
    plainDefinition:
      'In a PUSH system, machines keep making parts nonstop even when the next station is jammed. In a PULL system, a Kanban signal card tells the upstream machine to pause until the next station has space.',
    realWorldExample:
      'Real-World Link: Grocery stores use Kanban! Staff only restock a shelf when customers pull items off it and leave an empty spot—keeping stock fresh and uncluttered.',
  },
  takt_time: {
    id: 'takt_time',
    eyebrow: 'Production Pacing',
    term: 'Takt Time (The Factory Heartbeat)',
    plainDefinition:
      'Takt Time is the target pace needed to meet customer orders on time. If every station runs at or faster than the Takt Time, parts glide smoothly without piling up or falling behind.',
    realWorldExample:
      'Real-World Link: Like a metronome in a school band—every musician plays to the same steady beat so the whole song stays in sync.',
  },
  lead_time_defects: {
    id: 'lead_time_defects',
    eyebrow: 'Six Sigma & Quality',
    term: 'Lead Time & Defect Prevention',
    plainDefinition:
      'Lead Time is how long one part takes from start to finish. When buffers overflow, parts get bumped and jammed, causing defects. Tuning station quality and capping WIP slashes both Lead Time and defects!',
    realWorldExample:
      'Real-World Link: Quality engineers use Six Sigma checks right at the source so flawed parts are prevented early instead of scrapped at the end.',
  },
};

export const CONCEPT_ORDER: ConceptId[] = [
  'bottleneck',
  'wip',
  'non_bottleneck_trap',
  'kanban_pull',
  'takt_time',
  'lead_time_defects',
];

export interface TutorialStepInfo {
  step: number;
  badge: string;
  text: string;
  tone: 'info' | 'warning' | 'success';
  highlightAction?: 'shift' | 'kanban' | 'none';
}

export const TUTORIAL_STEPS: TutorialStepInfo[] = [
  {
    step: 0,
    badge: 'STEP 1 / 4',
    text: 'Spot the Bottleneck! Tap the pulsing red ASSEMBLY station—it is the slowest machine on the floor.',
    tone: 'warning',
    highlightAction: 'none',
  },
  {
    step: 1,
    badge: 'STEP 2 / 4',
    text: 'Notice how parts pile up before Assembly! Use "Shift Task ←" or "Shift Task →" to share its workload with faster neighbors.',
    tone: 'info',
    highlightAction: 'shift',
  },
  {
    step: 2,
    badge: 'STEP 3 / 4',
    text: 'Great balance! Now switch stations from PUSH to PULL (Kanban) so upstream machines wait when buffers fill up.',
    tone: 'info',
    highlightAction: 'kanban',
  },
  {
    step: 3,
    badge: 'STEP 4 / 4',
    text: 'Awesome! Hold the green FLOW STATE until the shift progress bar fills to 100%!',
    tone: 'success',
    highlightAction: 'none',
  },
];
