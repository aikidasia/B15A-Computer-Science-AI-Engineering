import { ConceptEntry, ConceptId, TutorialStep } from './types';

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Meet Q-Bot & The Delivery Dock',
    body: 'Q-Bot starts with a totally blank brain! Its job is to learn how to reach the glowing green Delivery Dock while avoiding red battery spills.',
  },
  {
    title: 'Watch Trial-and-Error Learning',
    body: 'Press PLAY on the right panel (or click Next and we will start it for you). At first Q-Bot wanders randomly—every mistake and delivery updates its memory!',
  },
  {
    title: 'Read the Glowing Q-Heatmap',
    body: 'As Q-Bot learns, floor tiles glow cyan and green for high-value spots, and red for danger. Glowing arrows show Q-Bot\'s favorite direction on each tile.',
  },
  {
    title: 'Tune AI Dials & Place Rewards',
    body: 'Once Q-Bot finds the goal, lower Curiosity (Epsilon) so it uses its best route! You can also click empty tiles to place +Reward breadcrumbs or -Caution cones.',
  },
];

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  exploration: {
    id: 'exploration',
    tag: 'AI Concept • Exploration vs. Exploitation',
    title: 'Curiosity (Epsilon) Balances Learning & Winning',
    body: 'When Curiosity (Epsilon) is high, Q-Bot tries random new moves to discover shortcuts. When Curiosity is low, Q-Bot sticks to the best glowing arrows it already knows. Great AI trainers start curious, then dial Curiosity down once a great path is found!',
    realWorld: 'Real-world connection: Video streaming apps and autonomous delivery bots use Epsilon-Greedy strategies—testing new routes or recommendations a small percentage of the time while mostly picking proven winners.',
  },
  qtable: {
    id: 'qtable',
    tag: 'AI Concept • Q-Table & Policy Arrows',
    title: 'Inside Q-Bot\'s Glowing Brain',
    body: 'Every tile stores 4 "Quality" scores (Up, Right, Down, Left) called a Q-Table. Each time Q-Bot reaches the green Delivery Dock (+30), those points ripple backward tile-by-tile! The glowing arrow points to the highest-scoring move—that\'s Q-Bot\'s learned Policy.',
    realWorld: 'Real-world connection: Warehouse logistics robots and game-playing AIs build value maps just like this to turn millions of tiny trial-and-error steps into instant split-second decisions.',
  },
  reward_hacking: {
    id: 'reward_hacking',
    tag: 'AI Concept • Reward Shaping & Reward Hacking',
    title: 'Watch Out for Reward-Hacking Loops!',
    body: 'Placing a +Reward breadcrumb can help nudge Q-Bot toward the goal. But if two +Reward tiles sit right next to each other, Q-Bot might bounce back and forth forever farming points instead of delivering the package! Use the Erase tool to remove distracting traps.',
    realWorld: 'Real-world connection: AI safety engineers call this "Reward Hacking." In real labs, cleaning robots rewarded for picking up dust have tried dumping dust back out just to clean it again! Designing clean rewards is a core AI skill.',
  },
  dynamic_obstacles: {
    id: 'dynamic_obstacles',
    tag: 'AI Concept • Dynamic Obstacles',
    title: 'Adapting to a Moving Forklift',
    body: 'A yellow autonomous forklift now patrols back and forth! Because it moves on a steady loop, stepping into its lane is risky. Try placing -Caution cones to warn Q-Bot away from danger zones, or let Q-Bot learn a safe bypass route.',
    realWorld: 'Real-world connection: Modern fulfillment centers have hundreds of robots sharing aisles with human-driven forklifts. AI planners combine safety zones with learned policies to avoid collisions.',
  },
  real_world: {
    id: 'real_world',
    tag: 'Real-World AI • Future Planning (Gamma)',
    title: 'Short-Term vs. Long-Term Thinking',
    body: 'Future Planning (Gamma) controls how much Q-Bot cares about rewards many steps away. With low Gamma (0.3), Q-Bot only cares about the very next step. With high Gamma (0.9+), Q-Bot happily takes a longer safe detour to earn the big Delivery Dock reward!',
    realWorld: 'Real-world connection: Self-driving cars, smart power grids, and financial planners all use discount factors (Gamma) to balance immediate comfort against long-term safety and efficiency.',
  },
};

export const GLOSSARY_ORDER: ConceptId[] = [
  'qtable',
  'exploration',
  'reward_hacking',
  'dynamic_obstacles',
  'real_world',
];
