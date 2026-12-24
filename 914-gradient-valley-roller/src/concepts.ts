import { ConceptCard, ConceptKey } from './types';

export const CONCEPTS: Record<ConceptKey, ConceptCard> = {
  gradient_descent: {
    key: 'gradient_descent',
    title: 'Gradient Descent',
    tag: 'CORE CONCEPT',
    body: 'Training an AI is like rolling a glowing ball downhill on a foggy mountain map. High areas mean big mistakes (high Loss), while deep valleys mean accurate predictions (low Loss).',
    tip: 'Follow the cyan arrow—it points in the steepest downhill direction!',
  },
  learning_rate: {
    key: 'learning_rate',
    title: 'Learning Rate (Step Size)',
    tag: 'HYPERPARAMETER',
    body: 'Learning Rate controls how big each downhill step is. Too high? Your optimizer bounces wildly across the valley walls! Too low? It creeps along and gets stuck in tiny dips.',
    tip: 'Lower Learning Rate into the middle range (0.15–0.35) to stop wild bouncing and roll smoothly.',
  },
  momentum: {
    key: 'momentum',
    title: 'Momentum (Roll Carry)',
    tag: 'HYPERPARAMETER',
    body: 'Momentum acts like a heavy bowling ball: it remembers past speed so you can coast through flat spots and hop out of shallow dips. Too much momentum slides you right past the valley up the opposite slope!',
    tip: 'Use medium Momentum (0.40–0.65) to glide past small bumps without overshooting.',
  },
  regularization: {
    key: 'regularization',
    title: 'Regularization (Smoothness)',
    tag: 'ANTI-OVERFITTING',
    body: 'Regularization rewards simpler AI rules by smoothing out jagged, noisy bumps on the loss map. It keeps your AI focused on the big pattern instead of memorizing random noise.',
    tip: 'Raise Regularization on rugged maps to flatten noisy ridges and delay the overfitting fog!',
  },
  local_minimum: {
    key: 'local_minimum',
    title: 'Local Minimum (Decoy Dip)',
    tag: 'LANDSCAPE TRAP',
    body: 'A Local Minimum is a shallow bowl that feels like the bottom nearby, even though a much deeper Global Minimum lies over the next ridge.',
    tip: 'Boost Learning Rate or Momentum slightly to roll out of a shallow dip and reach the emerald Global Minimum!',
  },
  global_minimum: {
    key: 'global_minimum',
    title: 'Global Minimum (Deepest Valley)',
    tag: 'GOAL TARGET',
    body: 'The Global Minimum is the lowest point on the entire landscape—marked by the glowing emerald beacon. Reaching it gives your AI the best possible accuracy.',
    tip: 'Aim your optimizer into the emerald rings, then watch the Validation Loss curve closely.',
  },
  overfitting: {
    key: 'overfitting',
    title: 'Overfitting & Early Stopping',
    tag: 'CHECKPOINT ALERT',
    body: 'Overfitting happens when an AI memorizes its practice quiz instead of learning real patterns. Training Loss keeps dropping, but Validation Loss (new test data) starts rising and fog rolls in!',
    tip: 'The moment the Validation curve turns upward and the Checkpoint Alert blinks, hit HALT TRAINING to save your best model!',
  },
};

export const CONCEPT_ORDER: ConceptKey[] = [
  'gradient_descent',
  'learning_rate',
  'momentum',
  'regularization',
  'local_minimum',
  'global_minimum',
  'overfitting',
];
