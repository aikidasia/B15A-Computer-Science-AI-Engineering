import type { GlossaryEntry, LevelDef } from './types';

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    shortTitle: '1. Perceptron',
    title: 'Level 1: Garden Sensor',
    subtitle: 'Tune one artificial neuron (Perceptron) to separate thriving plants from dry ones.',
    realWorldContext: 'Smart greenhouses use simple sensors to decide when to water plants automatically.',
    x1Label: 'Sunlight (x₁)',
    x2Label: 'Water (x₂)',
    class1Label: 'Thriving',
    class0Label: 'Needs Care',
    mode: 'single',
    parSeconds: 35,
    initialSingle: { w1: -0.6, w2: 0.4, b: 0.1 },
    points: [
      // Class 1 (Cyan Circles - high sunlight & water)
      { x1: 0.55, x2: 0.65, label: 1, name: 'Fern A' },
      { x1: 0.78, x2: 0.35, label: 1, name: 'Basil B' },
      { x1: 0.35, x2: 0.78, label: 1, name: 'Mint C' },
      { x1: 0.82, x2: 0.75, label: 1, name: 'Tomato D' },
      // Class 0 (Coral Diamonds - low sunlight or low water)
      { x1: -0.65, x2: -0.55, label: 0, name: 'Cactus E' },
      { x1: -0.35, x2: -0.72, label: 0, name: 'Sprout F' },
      { x1: -0.75, x2: -0.15, label: 0, name: 'Clover G' },
      { x1: -0.15, x2: -0.45, label: 0, name: 'Moss H' },
    ],
  },
  {
    id: 2,
    shortTitle: '2. Tight Margin',
    title: 'Level 2: Study & Sleep Balance',
    subtitle: 'Separate the two clusters cleanly across a tighter diagonal boundary.',
    realWorldContext: 'Real classifiers aim for a wide safety margin so new data points get predicted accurately.',
    x1Label: 'Study Focus (x₁)',
    x2Label: 'Sleep Hours (x₂)',
    class1Label: 'Test Ready',
    class0Label: 'Need Rest',
    mode: 'single',
    parSeconds: 40,
    initialSingle: { w1: 1.5, w2: -1.2, b: -0.4 },
    conceptPopup: {
      term: 'Decision Boundary & Margin',
      headline: 'Center the Line for a Clean Margin!',
      body: 'In Level 2, the two groups sit closer together along a slanted angle. Remember: Weights (w₁, w₂) act like a balance fulcrum that tilts the line, and Bias (b) slides it across the grid.',
      tip: 'Aim to place the glowing boundary evenly between the two groups for a higher Margin Bonus!',
    },
    points: [
      // Class 1: above line x2 > -0.65*x1 + 0.12
      { x1: -0.55, x2: 0.75, label: 1 },
      { x1: -0.15, x2: 0.55, label: 1 },
      { x1: 0.25, x2: 0.32, label: 1 },
      { x1: 0.65, x2: 0.05, label: 1 },
      { x1: 0.82, x2: 0.55, label: 1 },
      { x1: 0.15, x2: 0.82, label: 1 },
      // Class 0: below line
      { x1: -0.82, x2: 0.35, label: 0 },
      { x1: -0.45, x2: 0.12, label: 0 },
      { x1: -0.05, x2: -0.18, label: 0 },
      { x1: 0.38, x2: -0.45, label: 0 },
      { x1: 0.72, x2: -0.68, label: 0 },
      { x1: -0.55, x2: -0.65, label: 0 },
    ],
  },
  {
    id: 3,
    shortTitle: '3. XOR Paradox',
    title: 'Level 3: The XOR Challenge',
    subtitle: 'Try to separate opposite-corner clusters using a single straight-line neuron.',
    realWorldContext: 'In 1969, AI researchers famously proved a single Perceptron cannot solve XOR—sparking multi-layer neural networks!',
    x1Label: 'Sensor A (x₁)',
    x2Label: 'Sensor B (x₂)',
    class1Label: 'Alert ON',
    class0Label: 'Standby',
    mode: 'single',
    parSeconds: 45,
    initialSingle: { w1: 1.4, w2: 1.4, b: 0.0 },
    conceptPopup: {
      term: 'The XOR Problem',
      headline: 'Can One Straight Line Split a Checkerboard?',
      body: 'Here, a robot triggers Alert ON when Sensor A OR Sensor B is high—but NOT both! Notice how the Cyan Circles sit in opposite corners (top-left & bottom-right).',
      tip: 'Give it a real try with the sliders! Watch what happens to your accuracy and error ripples.',
    },
    points: [
      // Top-left (Class 1)
      { x1: -0.65, x2: 0.65, label: 1 },
      { x1: -0.42, x2: 0.58, label: 1 },
      { x1: -0.72, x2: 0.38, label: 1 },
      // Bottom-right (Class 1)
      { x1: 0.65, x2: -0.65, label: 1 },
      { x1: 0.42, x2: -0.58, label: 1 },
      { x1: 0.72, x2: -0.38, label: 1 },
      // Top-right (Class 0)
      { x1: 0.65, x2: 0.65, label: 0 },
      { x1: 0.44, x2: 0.55, label: 0 },
      { x1: 0.74, x2: 0.38, label: 0 },
      // Bottom-left (Class 0)
      { x1: -0.65, x2: -0.65, label: 0 },
      { x1: -0.44, x2: -0.55, label: 0 },
      { x1: -0.74, x2: -0.38, label: 0 },
    ],
  },
  {
    id: 4,
    shortTitle: '4. Hidden Layer',
    title: 'Level 4: Stack a Hidden Layer!',
    subtitle: 'Combine two hidden neurons with a nonlinear activation function to carve a curved XOR boundary.',
    realWorldContext: 'Deep Learning stacks hidden layers just like this to recognize speech, images, and medical scans!',
    x1Label: 'Sensor A (x₁)',
    x2Label: 'Sensor B (x₂)',
    class1Label: 'Alert ON',
    class0Label: 'Standby',
    mode: 'hidden',
    parSeconds: 60,
    initialSingle: { w1: 1.0, w2: 1.0, b: 0.0 },
    // Start with h1 partially aligned (one diagonal cut) and h2/output needing tuning to carve the band!
    initialHidden: {
      h1w1: 2.6,
      h1w2: 2.6,
      h1b: 1.5,
      h2w1: -2.2,
      h2w2: -1.0,
      h2b: 0.4,
      ow1: 2.8,
      ow2: 2.2,
      ob: -1.8,
      activation: 'sigmoid',
    },
    conceptPopup: {
      term: 'Hidden Layer + Activation Function',
      headline: 'Two Straight Lines Bend Into a Curved Region!',
      body: 'Each Hidden Neuron (h₁ and h₂) draws its own straight cut. A nonlinear Activation Function (Sigmoid, Tanh, or ReLU) squashes their outputs so the Output Neuron (ŷ) can combine both cuts into a curved ribbon!',
      tip: 'Tune h₁ and h₂ so each cuts off one Coral corner—or tap "AI Step" to watch real gradient descent nudge the weights!',
    },
    points: [
      // Top-left (Class 1)
      { x1: -0.65, x2: 0.65, label: 1 },
      { x1: -0.42, x2: 0.58, label: 1 },
      { x1: -0.72, x2: 0.38, label: 1 },
      // Bottom-right (Class 1)
      { x1: 0.65, x2: -0.65, label: 1 },
      { x1: 0.42, x2: -0.58, label: 1 },
      { x1: 0.72, x2: -0.38, label: 1 },
      // Top-right (Class 0)
      { x1: 0.65, x2: 0.65, label: 0 },
      { x1: 0.44, x2: 0.55, label: 0 },
      { x1: 0.74, x2: 0.38, label: 0 },
      // Bottom-left (Class 0)
      { x1: -0.65, x2: -0.65, label: 0 },
      { x1: -0.44, x2: -0.55, label: 0 },
      { x1: -0.74, x2: -0.38, label: 0 },
    ],
  },
];

export interface TutorialStep {
  step: number;
  title: string;
  body: string;
  highlightControl?: 'w1' | 'w2' | 'b' | 'test';
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    step: 0,
    title: 'Step 1 of 4: Tilt with Weight 1 (w₁)',
    body: 'This glowing line is your Perceptron\'s Decision Boundary. Drag the Weight 1 (w₁) slider to change how much Sunlight matters and tilt the line!',
    highlightControl: 'w1',
  },
  {
    step: 1,
    title: 'Step 2 of 4: Angle with Weight 2 (w₂)',
    body: 'Nice! Now adjust Weight 2 (w₂) to balance Water vs. Sunlight until the Cyan Circles sit on the cyan side and Coral Diamonds on the coral side.',
    highlightControl: 'w2',
  },
  {
    step: 2,
    title: 'Step 3 of 4: Shift with Bias (b)',
    body: 'Weights tilt the line—Bias (b) slides it! Nudge the Bias slider to center the boundary cleanly between both groups.',
    highlightControl: 'b',
  },
  {
    step: 3,
    title: 'Step 4 of 4: Fire a Data Wave!',
    body: 'Reach 100% accuracy and tap "Test Network" to verify your boundary and trigger a celebratory Data Wave!',
    highlightControl: 'test',
  },
];

export const GLOSSARY: GlossaryEntry[] = [
  {
    term: 'Perceptron',
    symbol: 'ŷ = σ(w₁x₁ + w₂x₂ + b)',
    simpleDef: 'A single artificial neuron. It multiplies each input by a weight, adds a bias, and draws one straight dividing line.',
    realWorld: 'Used for simple yes/no decisions like spam keyword triggers or greenhouse watering thresholds.',
  },
  {
    term: 'Weight (w)',
    symbol: 'w₁, w₂',
    simpleDef: 'A number that controls how important an input is. Positive weights glow Cyan; negative weights glow Coral. Changing weights tilts the boundary like a balance scale.',
    realWorld: 'In AI training, adjusting weights is literally how a neural network "learns" from examples.',
  },
  {
    term: 'Bias (b)',
    symbol: 'b',
    simpleDef: 'An extra offset added to the neuron\'s sum. Changing the bias slides the boundary line across the grid without changing its tilt.',
    realWorld: 'Acts like a sensitivity threshold—making a sensor easier or harder to trigger.',
  },
  {
    term: 'Decision Boundary',
    symbol: 'p = 0.5',
    simpleDef: 'The glowing border where the network switches its answer from Class 0 (Coral) to Class 1 (Cyan).',
    realWorld: 'Helps engineers visualize where an AI model is confident vs. uncertain.',
  },
  {
    term: 'XOR Problem',
    symbol: 'A ⊕ B',
    simpleDef: 'A checkerboard pattern where opposite corners belong to the same group. No single straight line can ever separate all four corners.',
    realWorld: 'Shows why real-world AI needs multiple layers to understand complex patterns.',
  },
  {
    term: 'Hidden Layer',
    symbol: 'h₁, h₂',
    simpleDef: 'Extra neurons placed between the inputs and the final output. Each hidden neuron learns a simpler pattern, and the output combines them into curves.',
    realWorld: 'Modern image and language models stack dozens of hidden layers to build deep understanding.',
  },
  {
    term: 'Activation Function',
    symbol: 'Sigmoid / Tanh / ReLU',
    simpleDef: 'A curved math rule applied inside each neuron. Without this nonlinear bend, stacking layers would still only make a straight line!',
    realWorld: 'ReLU and Sigmoid are the core building blocks inside almost every real neural network.',
  },
];
