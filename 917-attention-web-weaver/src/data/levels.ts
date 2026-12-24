import { StageConfig } from '../types';

export interface TutorialStep {
  kicker: string;
  title: string;
  body: string;
  tip: string;
  vocabIds: string[];
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    kicker: 'Step 1 of 3 • Welcome, Linguist-Engineer!',
    title: 'How Do AI Models Understand Words?',
    body: 'Computers cannot read words the way people do. First, an AI splits sentences into Tokens and places every word onto a glowing star map called a Vector Embedding—where words with similar meanings live close together.',
    tip: 'Your mission: illuminate semantic maps and weave glowing Self-Attention webs so the AI understands every word accurately!',
    vocabIds: ['token', 'vector_embedding'],
  },
  {
    kicker: 'Step 2 of 3 • Reading the Distance Meter',
    title: 'Drag Synonyms Close, Avoid Opposites!',
    body: 'In Level 1, drag each glowing word node next to its closest meaning partner. Watch the live Distance Meter: it shines green when you are on target, and turns RED with an alert if you drift near a semantic opposite!',
    tip: 'Stay sharp—the coordinate grid gently drifts over time, just like real AI models continuously nudging word positions during training.',
    vocabIds: ['semantic_distance', 'vector_math'],
  },
  {
    kicker: 'Step 3 of 3 • Weaving Self-Attention',
    title: 'Connect Context Clues in Levels 2 & 3',
    body: 'Later, you will tackle tricky words with double meanings (Polysemy) and pronouns like "it". Drag glowing Attention Arcs between words to boost their Attention Weight and illuminate the true meaning!',
    tip: 'Tap any cyan Vocabulary Chip or the "Vocab" button anytime for plain-English definitions.',
    vocabIds: ['self_attention', 'polysemy'],
  },
];

export const STAGES: StageConfig[] = [
  // =========================================================================
  // LEVEL 1A — Semantic Vector Map: Synonyms & Antonyms + Shifting Grid
  // =========================================================================
  {
    id: 'lvl1_synonyms',
    levelNumber: 1,
    badge: 'LVL 1A',
    title: 'Synonyms & Antonyms Map',
    mode: 'vector',
    objectiveDesktop:
      'Click & drag each word node near its closest synonym anchor. Watch the Distance Meter—avoid semantic opposites!',
    objectiveTouch:
      'Drag each word node near its closest synonym anchor. Watch the Distance Meter—avoid semantic opposites!',
    vocabIds: ['vector_embedding', 'semantic_distance'],
    xAxisNegative: 'COLD',
    xAxisPositive: 'HOT',
    yAxisNegative: 'CALM',
    yAxisPositive: 'INTENSE',
    driftAmplitude: 0.055,
    driftSpeed: 0.55,
    anchors: [
      { id: 'anc_ice', word: 'ICE', nx: -0.68, ny: -0.45, orbTint: 'gold', tag: 'Cold • Calm' },
      { id: 'anc_sun', word: 'SUN', nx: 0.68, ny: 0.45, orbTint: 'gold', tag: 'Hot • Bright' },
      { id: 'anc_whisper', word: 'WHISPER', nx: -0.58, ny: 0.52, orbTint: 'gold', tag: 'Gentle • Quiet' },
      { id: 'anc_storm', word: 'STORM', nx: 0.62, ny: -0.50, orbTint: 'gold', tag: 'Fierce • Loud' },
    ],
    draggables: [
      {
        id: 'drag_frost',
        word: 'FROST',
        startNx: 0.08,
        startNy: 0.25,
        targetNx: -0.50,
        targetNy: -0.26,
        targetRadius: 0.34,
        partnerId: 'anc_ice',
        partnerWord: 'ICE',
        oppositeId: 'anc_sun',
        oppositeWord: 'SUN',
        oppositeReason: 'FROST and SUN are semantic opposites (Cold vs. Hot)!',
        successNote: 'FROST clusters near ICE — short semantic distance!',
      },
      {
        id: 'drag_blaze',
        word: 'BLAZE',
        startNx: -0.14,
        startNy: -0.28,
        targetNx: 0.50,
        targetNy: 0.26,
        targetRadius: 0.34,
        partnerId: 'anc_sun',
        partnerWord: 'SUN',
        oppositeId: 'anc_ice',
        oppositeWord: 'ICE',
        oppositeReason: 'BLAZE and ICE are semantic opposites (Hot vs. Cold)!',
        successNote: 'BLAZE aligns right beside SUN!',
      },
      {
        id: 'drag_breeze',
        word: 'BREEZE',
        startNx: 0.16,
        startNy: -0.22,
        targetNx: -0.42,
        targetNy: 0.34,
        targetRadius: 0.34,
        partnerId: 'anc_whisper',
        partnerWord: 'WHISPER',
        oppositeId: 'anc_storm',
        oppositeWord: 'STORM',
        oppositeReason: 'BREEZE and STORM are semantic opposites (Calm vs. Fierce)!',
        successNote: 'BREEZE pairs softly with WHISPER!',
      },
      {
        id: 'drag_thunder',
        word: 'THUNDER',
        startNx: -0.16,
        startNy: 0.22,
        targetNx: 0.44,
        targetNy: -0.32,
        targetRadius: 0.34,
        partnerId: 'anc_storm',
        partnerWord: 'STORM',
        oppositeId: 'anc_whisper',
        oppositeWord: 'WHISPER',
        oppositeReason: 'THUNDER and WHISPER are semantic opposites (Loud vs. Quiet)!',
        successNote: 'THUNDER locks right next to STORM!',
      },
    ],
    completionSummary:
      'You mapped every synonym cluster and steered clear of semantic opposites even as the coordinate grid drifted!',
    realWorldConnection:
      'Search engines and voice assistants use Word Embeddings like this to know that searching for "frost" should also find articles about "ice".',
  },

  // =========================================================================
  // LEVEL 1B — Semantic Vector Map: Vector Math (King - Man + Woman = Queen)
  // =========================================================================
  {
    id: 'lvl1_vector_math',
    levelNumber: 1,
    badge: 'LVL 1B',
    title: 'Vector Math: King − Man + Woman',
    mode: 'vector',
    objectiveDesktop:
      'Follow the glowing Vector Math arrows! Drag QUEEN and AUNT to complete the meaning equations.',
    objectiveTouch:
      'Follow the glowing Vector Math arrows! Drag QUEEN and AUNT to complete the meaning equations.',
    vocabIds: ['vector_math', 'vector_embedding'],
    conceptPopup: {
      id: 'concept_vector_math',
      kicker: 'New Concept Unlocked • Level 1B',
      title: 'Doing Math with Word Meanings!',
      paragraphs: [
        'Because AI stores words as coordinates, directions on the map carry real meaning—like moving UP for "Royalty" or RIGHT for "Feminine".',
        'That means AI can solve analogies with geometry: start at KING, subtract MAN, add WOMAN, and you land directly on QUEEN!',
      ],
      realWorldNote:
        'Real-World AI: Language models use vector geometry to translate languages and answer analogy questions automatically.',
      vocabIds: ['vector_math', 'vector_embedding'],
    },
    xAxisNegative: 'MASCULINE',
    xAxisPositive: 'FEMININE',
    yAxisNegative: 'EVERYDAY',
    yAxisPositive: 'ROYAL',
    driftAmplitude: 0.04,
    driftSpeed: 0.48,
    equationBanner: 'KING  −  MAN  +  WOMAN  =  ?',
    anchors: [
      { id: 'anc_man', word: 'MAN', nx: -0.58, ny: -0.10, orbTint: 'gold', tag: 'Everyday' },
      { id: 'anc_woman', word: 'WOMAN', nx: 0.52, ny: -0.10, orbTint: 'gold', tag: 'Everyday' },
      { id: 'anc_king', word: 'KING', nx: -0.58, ny: 0.56, orbTint: 'gold', tag: 'Royal' },
      { id: 'anc_uncle', word: 'UNCLE', nx: -0.58, ny: -0.62, orbTint: 'gold', tag: 'Family' },
    ],
    vectorArrows: [
      { fromAnchorId: 'anc_man', toAnchorId: 'anc_king', label: '+ ROYALTY', color: 0x5eeaff },
      { fromAnchorId: 'anc_man', toAnchorId: 'anc_woman', label: '− MAN + WOMAN', color: 0xffd369 },
      { fromAnchorId: 'anc_woman', toTargetNodeId: 'drag_queen', label: '+ ROYALTY', color: 0x5eeaff },
      { fromAnchorId: 'anc_uncle', toTargetNodeId: 'drag_aunt', label: '− MAN + WOMAN', color: 0xf472ff },
    ],
    draggables: [
      {
        id: 'drag_queen',
        word: 'QUEEN',
        startNx: 0.0,
        startNy: 0.18,
        targetNx: 0.52,
        targetNy: 0.56,
        targetRadius: 0.34,
        partnerId: 'anc_woman',
        partnerWord: 'WOMAN + ROYALTY',
        oppositeId: 'anc_man',
        oppositeWord: 'MAN',
        oppositeReason: 'QUEEN belongs at the top-right: Feminine + Royal!',
        successNote: 'KING − MAN + WOMAN = QUEEN! Vector parallelogram complete!',
      },
      {
        id: 'drag_aunt',
        word: 'AUNT',
        startNx: 0.02,
        startNy: -0.36,
        targetNx: 0.52,
        targetNy: -0.62,
        targetRadius: 0.34,
        partnerId: 'anc_uncle',
        partnerWord: 'UNCLE → AUNT',
        oppositeId: 'anc_king',
        oppositeWord: 'KING',
        oppositeReason: 'AUNT belongs on the Family row across from UNCLE!',
        successNote: 'UNCLE − MAN + WOMAN = AUNT! Parallel meaning shift solved!',
      },
    ],
    completionSummary:
      'Brilliant! You proved how adding and subtracting word vectors navigates straight to KING − MAN + WOMAN = QUEEN.',
    realWorldConnection:
      'Modern AI embeddings have hundreds of axes (not just 2!), letting them map topics, tone, grammar, and facts simultaneously.',
  },

  // =========================================================================
  // LEVEL 2A — Self-Attention Web: Polysemy ("Bank" = River Edge)
  // =========================================================================
  {
    id: 'lvl2_bank_river',
    levelNumber: 2,
    badge: 'LVL 2A',
    title: 'Self-Attention: River "Bank"',
    mode: 'attention',
    objectiveDesktop:
      'Click & drag glowing attention arcs from BANK to its strongest context clues (RIVER, BOAT, MUDDY). Drag again to boost weight!',
    objectiveTouch:
      'Drag glowing attention arcs from BANK to its strongest context clues (RIVER, BOAT, MUDDY). Tap or drag again to boost!',
    vocabIds: ['self_attention', 'polysemy', 'attention_weight'],
    conceptPopup: {
      id: 'concept_polysemy',
      kicker: 'New Concept Unlocked • Level 2',
      title: 'Self-Attention Solves Double Meanings!',
      paragraphs: [
        'Some words have more than one meaning—linguists call this Polysemy. For example, "bank" can mean a river shoreline OR a money vault!',
        'Transformer AI models use Self-Attention arcs to connect "bank" to nearby clue words. Strong Attention Weights light up the exact meaning that fits the sentence.',
      ],
      realWorldNote:
        'Real-World AI: Every time you ask a chatbot a question, Self-Attention links every word in your prompt to its context partners in milliseconds.',
      vocabIds: ['self_attention', 'polysemy', 'attention_weight'],
    },
    sentenceDisplay: '"The rower steered the boat toward the muddy [BANK] of the river."',
    targetWordId: 'tok_bank',
    unresolvedLabel: 'BANK (?)',
    resolvedLabel: 'BANK = RIVER EDGE',
    requiredClueIds: ['tok_river', 'tok_muddy', 'tok_boat'],
    minRequiredLinks: 2,
    tokens: [
      {
        id: 'tok_bank',
        word: 'BANK',
        role: 'target',
        nx: 0.0,
        ny: 0.02,
        linkFeedback: 'Target ambiguous word: connect context clues to BANK!',
      },
      {
        id: 'tok_river',
        word: 'RIVER',
        role: 'clue',
        nx: 0.62,
        ny: -0.34,
        initialWeight: 0.88,
        linkFeedback: 'Strong clue! "RIVER" points directly to a shoreline bank.',
      },
      {
        id: 'tok_muddy',
        word: 'MUDDY',
        role: 'clue',
        nx: -0.58,
        ny: -0.34,
        initialWeight: 0.82,
        linkFeedback: 'Great context! "MUDDY" describes earth along water.',
      },
      {
        id: 'tok_boat',
        word: 'BOAT',
        role: 'clue',
        nx: -0.60,
        ny: 0.42,
        initialWeight: 0.78,
        linkFeedback: 'Helpful clue! A "BOAT" travels toward a river bank.',
      },
      {
        id: 'tok_vault_distractor',
        word: 'STEERED',
        role: 'neutral',
        nx: 0.0,
        ny: -0.58,
        initialWeight: 0.28,
        linkFeedback: '"STEERED" is an action verb—helpful, but look for stronger nature clues!',
      },
      {
        id: 'tok_tired',
        word: 'TIRED',
        role: 'trap',
        nx: 0.60,
        ny: 0.42,
        initialWeight: 0.12,
        linkFeedback: '"TIRED" describes the rower, not the bank! Look for water or land clues.',
      },
    ],
    completionSummary:
      'Self-Attention illuminated BANK as "RIVER EDGE" by routing high attention weights from RIVER, MUDDY, and BOAT!',
    realWorldConnection:
      'Without Self-Attention, older AI models gave "bank" one blended average meaning—causing funny translation mistakes!',
  },

  // =========================================================================
  // LEVEL 2B — Self-Attention Web: Polysemy ("Bank" = Money Vault)
  // =========================================================================
  {
    id: 'lvl2_bank_vault',
    levelNumber: 2,
    badge: 'LVL 2B',
    title: 'Self-Attention: Vault "Bank"',
    mode: 'attention',
    objectiveDesktop:
      'Same word, brand-new context! Drag attention arcs between BANK and the finance clues (VAULT, SAVINGS, DEPOSITED).',
    objectiveTouch:
      'Same word, new context! Drag attention arcs between BANK and the finance clues (VAULT, SAVINGS, DEPOSITED).',
    vocabIds: ['polysemy', 'self_attention', 'attention_weight'],
    sentenceDisplay: '"Maya deposited her birthday savings inside the locked [BANK] vault."',
    targetWordId: 'tok_bank2',
    unresolvedLabel: 'BANK (?)',
    resolvedLabel: 'BANK = MONEY VAULT',
    requiredClueIds: ['tok_vault', 'tok_savings', 'tok_deposited'],
    minRequiredLinks: 2,
    tokens: [
      {
        id: 'tok_bank2',
        word: 'BANK',
        role: 'target',
        nx: 0.0,
        ny: 0.02,
        linkFeedback: 'Connect finance clues to illuminate this meaning of BANK!',
      },
      {
        id: 'tok_vault',
        word: 'VAULT',
        role: 'clue',
        nx: 0.62,
        ny: -0.32,
        initialWeight: 0.91,
        linkFeedback: 'Direct hit! "VAULT" strongly signals a financial bank.',
      },
      {
        id: 'tok_savings',
        word: 'SAVINGS',
        role: 'clue',
        nx: -0.60,
        ny: -0.32,
        initialWeight: 0.85,
        linkFeedback: 'Strong match! People store "SAVINGS" in a money bank.',
      },
      {
        id: 'tok_deposited',
        word: 'DEPOSITED',
        role: 'clue',
        nx: -0.58,
        ny: 0.44,
        initialWeight: 0.80,
        linkFeedback: 'Spot on! "DEPOSITED" is a classic banking action.',
      },
      {
        id: 'tok_birthday',
        word: 'BIRTHDAY',
        role: 'trap',
        nx: 0.60,
        ny: 0.44,
        initialWeight: 0.14,
        linkFeedback: '"BIRTHDAY" tells us why Maya got money, not what "bank" means!',
      },
      {
        id: 'tok_maya',
        word: 'MAYA',
        role: 'neutral',
        nx: 0.0,
        ny: -0.58,
        initialWeight: 0.22,
        linkFeedback: '"MAYA" is the person—link words directly related to money and vaults!',
      },
    ],
    completionSummary:
      'Same 4 letters—totally different meaning! Self-Attention shifted BANK into "MONEY VAULT" using VAULT, SAVINGS, and DEPOSITED.',
    realWorldConnection:
      'Transformers dynamically shift a word\'s vector depending on its attention links, giving every word a fresh contextual meaning in every sentence.',
  },

  // =========================================================================
  // LEVEL 3A — Self-Attention Web: Pronoun Resolution ("Too Big")
  // =========================================================================
  {
    id: 'lvl3_pronoun_big',
    levelNumber: 3,
    badge: 'LVL 3A',
    title: 'Pronoun Resolution: "Too Big"',
    mode: 'attention',
    objectiveDesktop:
      'What does IT refer to? Drag attention arcs from IT to the clue (TOO BIG) and the matching object!',
    objectiveTouch:
      'What does IT refer to? Drag attention arcs from IT to the clue (TOO BIG) and the matching object!',
    vocabIds: ['pronoun_resolution', 'self_attention', 'attention_weight'],
    conceptPopup: {
      id: 'concept_pronoun',
      kicker: 'New Concept Unlocked • Level 3',
      title: 'Solving Pronoun Mysteries!',
      paragraphs: [
        'Short words like "it", "he", or "they" are called pronouns. They have no meaning by themselves—they borrow meaning from an earlier noun.',
        'Read carefully: "The trophy didn\'t fit in the suitcase because IT was too big." Use Self-Attention to connect IT to both the reason clue and the exact object!',
      ],
      realWorldNote:
        'Real-World AI: This famous test is called a Winograd Schema—a classic benchmark showing how AI uses Self-Attention for common-sense reasoning.',
      vocabIds: ['pronoun_resolution', 'self_attention'],
    },
    sentenceDisplay: '"The trophy didn\'t fit in the suitcase because [IT] was too big."',
    targetWordId: 'tok_it_big',
    unresolvedLabel: 'IT (?)',
    resolvedLabel: 'IT = THE TROPHY',
    requiredClueIds: ['tok_trophy', 'tok_too_big'],
    minRequiredLinks: 2,
    tokens: [
      {
        id: 'tok_it_big',
        word: 'IT',
        role: 'target',
        nx: 0.0,
        ny: 0.04,
        linkFeedback: 'Link IT to the reason clue and the matching noun!',
      },
      {
        id: 'tok_trophy',
        word: 'TROPHY',
        role: 'clue',
        nx: -0.60,
        ny: -0.34,
        initialWeight: 0.92,
        linkFeedback: 'Yes! The TROPHY is the object that was too big to fit inside!',
      },
      {
        id: 'tok_too_big',
        word: 'TOO BIG',
        role: 'clue',
        nx: 0.60,
        ny: -0.34,
        initialWeight: 0.89,
        linkFeedback: 'Key reason clue! Being "TOO BIG" explains why the trophy couldn\'t fit.',
      },
      {
        id: 'tok_suitcase_trap',
        word: 'SUITCASE',
        role: 'trap',
        nx: -0.58,
        ny: 0.44,
        initialWeight: 0.15,
        linkFeedback: 'Wait! If the SUITCASE were too big, the trophy WOULD fit easily! Try the other noun.',
      },
      {
        id: 'tok_fit',
        word: "DIDN'T FIT",
        role: 'neutral',
        nx: 0.58,
        ny: 0.44,
        initialWeight: 0.42,
        linkFeedback: '"DIDN\'T FIT" sets up the puzzle—now link TOO BIG and the object that couldn\'t fit!',
      },
    ],
    completionSummary:
      'Awesome reasoning! By attending to TOO BIG and TROPHY, the Transformer resolved IT = THE TROPHY!',
    realWorldConnection:
      'AI translators rely on Pronoun Resolution so languages with gendered pronouns translate "it" accurately.',
  },

  // =========================================================================
  // LEVEL 3B — Self-Attention Web: Pronoun Resolution ("Too Small")
  // =========================================================================
  {
    id: 'lvl3_pronoun_small',
    levelNumber: 3,
    badge: 'LVL 3B',
    title: 'Pronoun Resolution: "Too Small"',
    mode: 'attention',
    objectiveDesktop:
      'Notice ONE word changed: "too small"! Drag attention arcs from IT to the new clue and matching object.',
    objectiveTouch:
      'Notice ONE word changed: "too small"! Drag attention arcs from IT to the new clue and matching object.',
    vocabIds: ['pronoun_resolution', 'attention_weight', 'self_attention'],
    sentenceDisplay: '"The trophy didn\'t fit in the suitcase because [IT] was too small."',
    targetWordId: 'tok_it_small',
    unresolvedLabel: 'IT (?)',
    resolvedLabel: 'IT = THE SUITCASE',
    requiredClueIds: ['tok_suitcase_good', 'tok_too_small'],
    minRequiredLinks: 2,
    tokens: [
      {
        id: 'tok_it_small',
        word: 'IT',
        role: 'target',
        nx: 0.0,
        ny: 0.04,
        linkFeedback: 'One word changed! Link IT to its new contextual partners.',
      },
      {
        id: 'tok_suitcase_good',
        word: 'SUITCASE',
        role: 'clue',
        nx: -0.60,
        ny: 0.42,
        initialWeight: 0.93,
        linkFeedback: 'Spot on! The SUITCASE is the container that was too small!',
      },
      {
        id: 'tok_too_small',
        word: 'TOO SMALL',
        role: 'clue',
        nx: 0.60,
        ny: -0.34,
        initialWeight: 0.90,
        linkFeedback: 'Key clue! Changing "big" to "TOO SMALL" flips the attention arc!',
      },
      {
        id: 'tok_trophy_trap',
        word: 'TROPHY',
        role: 'trap',
        nx: -0.60,
        ny: -0.34,
        initialWeight: 0.14,
        linkFeedback: 'Hold on! If the TROPHY were too small, it would fit with lots of room to spare!',
      },
      {
        id: 'tok_fit2',
        word: "DIDN'T FIT",
        role: 'neutral',
        nx: 0.58,
        ny: 0.42,
        initialWeight: 0.40,
        linkFeedback: 'Good context—now connect TOO SMALL and the container that ran out of room!',
      },
    ],
    completionSummary:
      'Masterpiece! Changing just one word flipped the entire Self-Attention web from TROPHY to SUITCASE!',
    realWorldConnection:
      'You just practiced the exact core ideas—Word Embeddings and Transformer Self-Attention—that power modern AI assistants!',
  },
];
