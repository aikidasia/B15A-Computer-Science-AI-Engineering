import { GlossaryEntry } from '../types';

export const GLOSSARY: Record<string, GlossaryEntry> = {
  token: {
    id: 'token',
    term: 'Token',
    plainDefinition:
      'A single piece of text—usually a word or part of a word—that an AI breaks a sentence into before reading it.',
    example: 'Example: "muddy bank" splits into the tokens ["muddy", "bank"].',
  },
  vector_embedding: {
    id: 'vector_embedding',
    term: 'Vector Embedding',
    plainDefinition:
      'A set of coordinates (like a map address) that represents a word\'s meaning. Words with similar meanings live close together!',
    example: 'Example: "frost" and "ice" sit right next to each other on the map.',
  },
  semantic_distance: {
    id: 'semantic_distance',
    term: 'Semantic Distance',
    plainDefinition:
      'How far apart two words are on a meaning map. Short distance = synonyms; far apart = opposites or unrelated ideas.',
    example: 'Example: "blaze" is close to "sun" and far from "ice".',
  },
  vector_math: {
    id: 'vector_math',
    term: 'Vector Math',
    plainDefinition:
      'Adding or subtracting word coordinates to find analogies—like stepping from one word to another along a shared direction.',
    example: 'Classic AI formula: King − Man + Woman = Queen!',
  },
  self_attention: {
    id: 'self_attention',
    term: 'Self-Attention',
    plainDefinition:
      'A spotlight system inside modern AI that lets every word look at the other words in a sentence to gather context clues.',
    example: 'Example: "bank" pays attention to "river" and "boat" to know it means a shoreline.',
  },
  attention_weight: {
    id: 'attention_weight',
    term: 'Attention Weight',
    plainDefinition:
      'A score from 0.0 to 1.0 showing how strongly one word focuses on another clue word when figuring out meaning.',
    example: 'Example: A 0.90 link from "it" to "trophy" means the AI is 90% focused on "trophy".',
  },
  polysemy: {
    id: 'polysemy',
    term: 'Polysemy',
    plainDefinition:
      'When one spelled word has two or more different meanings depending on the sentence around it.',
    example: 'Example: "bank" (river edge vs. money vault) or "bat" (animal vs. baseball bat).',
  },
  pronoun_resolution: {
    id: 'pronoun_resolution',
    term: 'Pronoun Resolution',
    plainDefinition:
      'Figuring out which earlier person or thing a shortcut word like "it", "she", or "they" is pointing back to.',
    example: 'Example: Changing "too big" to "too small" flips what "it" refers to!',
  },
};

export const GLOSSARY_LIST: GlossaryEntry[] = Object.values(GLOSSARY);
