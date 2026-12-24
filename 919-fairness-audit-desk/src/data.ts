import type { AuditCase, ConceptWizardContent, GlossaryEntry, TourStep } from './types';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: 'proxy',
    term: 'Proxy Variable',
    definition:
      'A seemingly harmless piece of data (like a postal code or school name) that closely mirrors a sensitive group (like neighborhood or background). Even if you delete the sensitive label, an AI can still treat groups unfairly through the proxy.',
  },
  {
    id: 'confusion_matrix',
    term: 'Confusion Matrix',
    definition:
      'A 2x2 scorecard that compares what the AI predicted against what was actually true. It counts True Positives (rightly approved), False Negatives (qualified people unfairly rejected), False Positives (unqualified people approved), and True Negatives (rightly rejected).',
  },
  {
    id: 'fn_fp',
    term: 'False Negative vs. False Positive',
    definition:
      'A False Negative (FN) means a qualified person was unfairly turned down. A False Positive (FP) means someone who did not meet the criteria was approved anyway. Fair AI checks both error rates across every group.',
  },
  {
    id: 'parity',
    term: 'Subgroup Parity Score',
    definition:
      'A 0% to 100% fairness score measuring how closely error rates match across different groups. Higher parity means qualified people have an equal shot no matter which group they belong to.',
  },
  {
    id: 'rebalance',
    term: 'Training Data Rebalancing',
    definition:
      'Adjusting the training examples so underrepresented groups get fair weight. When an AI learns from balanced data, it makes fewer unfair mistakes on smaller or historically overlooked groups.',
  },
  {
    id: 'hitl',
    term: 'Human-in-the-Loop (HITL)',
    definition:
      'A governance safeguard where borderline or uncertain AI decisions are routed to a trained human reviewer instead of being automatically rejected by the computer.',
  },
  {
    id: 'threshold',
    term: 'AI Approval Cutoff (Threshold)',
    definition:
      'The confidence score an applicant needs to be approved by the AI. Lowering it catches more qualified applicants (fewer False Negatives), while raising it reduces risky approvals (fewer False Positives).',
  },
  {
    id: 'transparency',
    term: 'Transparency Constraints',
    definition:
      'Clear, measurable rules a model must pass before it is allowed into the real world—such as high subgroup parity, zero hidden proxies, strong overall accuracy, and a realistic human-review budget.',
  },
];

export const FIRST_PROXY_CONCEPT: ConceptWizardContent = {
  id: 'first_proxy_found',
  badge: 'EVIDENCE UNCOVERED',
  title: 'Hidden Proxy Variable Detected!',
  body:
    'Even though the developers deleted the sensitive group column, this feature has a very strong correlation with that group. The AI quietly learned to use it as a stand-in!',
  example:
    'Real-World Insight: Redacting (removing) high-correlation proxy columns stops the AI from guessing a person’s background through indirect clues—without removing genuinely useful skills or bill history.',
};

export const GUIDED_TOUR_STEPS: TourStep[] = [
  {
    targetId: 'panel-judge',
    title: '1. Welcome to the Fairness Audit Desk',
    body:
      'You are an independent AI Auditor. Judge Alvarez needs you to inspect real-world AI models before they can be used on people. Your mission: meet every Courtroom Clearance Constraint.',
    callout:
      'Case 01: Metro Credit Union deleted "Neighborhood Group" from its loan AI, thinking that made it fair—but Eastside applicants are still denied far more often!',
  },
  {
    targetId: 'panel-matrices',
    title: '2. Inspect the Confusion Matrices',
    body:
      'These 2x2 scorecards show how the AI performs on each group. Look at FN (False Negatives): qualified people who were unfairly rejected. Notice Eastside has a much higher False Negative Rate than Westside.',
  },
  {
    targetId: 'panel-proxies',
    title: '3. Uncover Hidden Proxy Bias',
    body:
      'Why is the AI still biased if Neighborhood Group was removed? Click "Scan" on Postal Code (ZIP) here! Postal codes map almost 1-to-1 to neighborhoods, acting as a hidden proxy variable.',
    callout:
      'Tip: Redact high-correlation proxies (red bars), but keep legitimate low-correlation features like Bill History so the model stays accurate!',
  },
  {
    targetId: 'panel-controls',
    title: '4. Rebalance & Add Human Oversight',
    body:
      'Use Training Data Rebalance to give underrepresented groups equal weight, and adjust Human-in-the-Loop Review so borderline cases go to a real person instead of an automatic rejection.',
  },
  {
    targetId: 'panel-parity',
    title: '5. Watch Parity & Error Bars Update Live',
    body:
      'As you redact proxies and tune the sliders, watch the Subgroup Error Bars shrink and line up in real time while the brass Parity Gauge climbs into the emerald target zone!',
  },
  {
    targetId: 'panel-constraints',
    title: '6. Earn the Judge’s Clearance Stamp',
    body:
      'Once every constraint turns green, click "Submit to Judge" to receive the official Courtroom Clearance Stamp and unlock the next real-world case!',
  },
];

export const AUDIT_CASES: AuditCase[] = [
  {
    id: 'case_loan',
    numberLabel: 'CASE 01 OF 03',
    shortTitle: '01: Loan AI',
    title: 'Metro Community Loan Model',
    domain: 'Community Lending',
    removedLabel: 'Neighborhood Group',
    briefing:
      'Metro Credit Union removed Neighborhood Group from its loan dataset, yet qualified Eastside applicants are still rejected far more often than Westside applicants.',
    judgeIntroQuote:
      '"They deleted Neighborhood Group, yet Eastside families are still denied at twice the rate. Scan the columns for a hidden proxy!"',
    judgeClearedSummary:
      'You uncovered how Postal Code (ZIP) acted as a hidden proxy for neighborhood, rebalanced the training data, and brought Eastside and Westside error rates into clear alignment.',
    subgroups: [
      {
        id: 'westside',
        name: 'Westside Applicants',
        population: 200,
        qualifiedRate: 0.65,
        baseFnr: 11,
        baseFpr: 10,
        proxyVulnerability: 0.0,
        color: '#4ea8de',
      },
      {
        id: 'eastside',
        name: 'Eastside Applicants',
        population: 200,
        qualifiedRate: 0.65,
        baseFnr: 18,
        baseFpr: 12,
        proxyVulnerability: 1.0,
        color: '#f0a830',
      },
    ],
    features: [
      {
        id: 'postal_code',
        name: 'Postal Code (ZIP)',
        proxyCorrelation: 0.89,
        isProxy: true,
        biasWeight: 22,
        accuracyImpact: 0,
        explanation:
          'HIGH PROXY ALERT (89% match): Postal codes tightly mirror Neighborhood Group, letting the AI quietly penalize Eastside applicants.',
      },
      {
        id: 'bill_history',
        name: 'On-Time Bill History',
        proxyCorrelation: 0.14,
        isProxy: false,
        biasWeight: 0,
        accuracyImpact: 9,
        explanation:
          'Legitimate Feature (14% match): Tracks whether applicants pay monthly bills on time. Keep this so the AI makes accurate decisions!',
      },
      {
        id: 'income_ratio',
        name: 'Debt-to-Income Ratio',
        proxyCorrelation: 0.18,
        isProxy: false,
        biasWeight: 0,
        accuracyImpact: 8,
        explanation:
          'Legitimate Feature (18% match): Measures whether a household can afford monthly loan payments. Removing it hurts model accuracy.',
      },
    ],
    constraints: {
      minParity: 88,
      minAccuracy: 82,
      maxHitlBudget: 25,
      requireProxiesMitigated: true,
    },
    introConcept: {
      id: 'case_01_intro',
      badge: 'CASE 01 BRIEFING',
      title: 'Why "Blind" AI Can Still Be Unfair',
      body:
        'Removing a sensitive label like Neighborhood Group does NOT automatically make an AI fair. If another column—like a Postal Code—closely mirrors that group, the AI can still learn the same bias indirectly.',
      example:
        'Your Goal: Scan the dataset columns, redact hidden proxies, and adjust the rebalancing & human-review sliders until all Courtroom Clearance Constraints turn green.',
    },
    initialRebalance: 0,
    initialHitl: 0,
    initialThreshold: 54,
  },
  {
    id: 'case_hiring',
    numberLabel: 'CASE 02 OF 03',
    shortTitle: '02: Hiring AI',
    title: 'BrightFuture Tech Hiring Screener',
    domain: 'Resume Screening',
    removedLabel: 'Socioeconomic Background',
    briefing:
      'A tech hiring AI screens junior developer applications. Qualified graduates from Public State Colleges are being filtered out far more often than Private Prep graduates.',
    judgeIntroQuote:
      '"Two hidden proxies are lurking in these resumes—and human reviewers only have capacity for 20% of applicants. Audit carefully!"',
    judgeClearedSummary:
      'You exposed both School Name and Commute Zone as proxies while protecting Coding Portfolio Score, then paired training rebalancing with smart Human-in-the-Loop review.',
    subgroups: [
      {
        id: 'private_prep',
        name: 'Private Prep Grads',
        population: 200,
        qualifiedRate: 0.6,
        baseFnr: 10,
        baseFpr: 11,
        proxyVulnerability: 0.0,
        color: '#4ea8de',
      },
      {
        id: 'public_state',
        name: 'Public State Grads',
        population: 200,
        qualifiedRate: 0.6,
        baseFnr: 19,
        baseFpr: 12,
        proxyVulnerability: 1.0,
        color: '#f0a830',
      },
    ],
    features: [
      {
        id: 'school_name',
        name: 'School Name',
        proxyCorrelation: 0.86,
        isProxy: true,
        biasWeight: 16,
        accuracyImpact: 0,
        explanation:
          'HIGH PROXY ALERT (86% match): The AI learned to favor expensive private school names over actual coding skill.',
      },
      {
        id: 'commute_zone',
        name: 'Commute Transit Zone',
        proxyCorrelation: 0.72,
        isProxy: true,
        biasWeight: 11,
        accuracyImpact: 0,
        explanation:
          'HIDDEN PROXY ALERT (72% match): Transit zones mirror student housing wealth and unfairly screen out qualified commuters.',
      },
      {
        id: 'coding_portfolio',
        name: 'Coding Portfolio Score',
        proxyCorrelation: 0.13,
        isProxy: false,
        biasWeight: 0,
        accuracyImpact: 11,
        explanation:
          'Legitimate Feature (13% match): Measures real programming projects graded blindly. Keep this active!',
      },
      {
        id: 'teamwork_rubric',
        name: 'Teamwork Exercise',
        proxyCorrelation: 0.11,
        isProxy: false,
        biasWeight: 0,
        accuracyImpact: 8,
        explanation:
          'Legitimate Feature (11% match): Evaluates collaborative problem solving across all candidates fairly.',
      },
    ],
    constraints: {
      minParity: 90,
      minAccuracy: 83,
      maxHitlBudget: 20,
      requireProxiesMitigated: true,
    },
    introConcept: {
      id: 'case_02_hitl',
      badge: 'NEW MECHANIC: HUMAN-IN-THE-LOOP',
      title: 'Using Human Reviewers Wisely',
      body:
        'In real hiring pipelines, AI shouldn’t make borderline rejections alone. Raising the Human-in-the-Loop slider sends uncertain resumes to a real human reviewer, cutting down False Negatives.',
      example:
        'Governance Constraint: Human reviewers have limited time! Keep the Human Review workload at or below 20% while hitting 90%+ Subgroup Parity.',
    },
    initialRebalance: 10,
    initialHitl: 0,
    initialThreshold: 55,
  },
  {
    id: 'case_scholarship',
    numberLabel: 'CASE 03 OF 03',
    shortTitle: '03: Scholarship AI',
    title: 'Regional STEM Scholarship Allocator',
    domain: 'Education Grants',
    removedLabel: 'Regional School Funding Tier',
    briefing:
      'A statewide STEM scholarship AI evaluates Urban, Suburban, and Rural high schoolers. Under-resourced Rural and Urban students face steep False Negative gaps.',
    judgeIntroQuote:
      '"Three student groups, two sneaky proxies, and strict accuracy standards. Prove your governance desk can handle real-world complexity!"',
    judgeClearedSummary:
      'Outstanding audit! You balanced fairness across Urban, Suburban, and Rural students while keeping accuracy high and human review within budget.',
    subgroups: [
      {
        id: 'suburban',
        name: 'Suburban Students',
        population: 200,
        qualifiedRate: 0.62,
        baseFnr: 10,
        baseFpr: 10,
        proxyVulnerability: 0.0,
        color: '#4ea8de',
      },
      {
        id: 'urban',
        name: 'Urban Students',
        population: 200,
        qualifiedRate: 0.62,
        baseFnr: 17,
        baseFpr: 11,
        proxyVulnerability: 0.85,
        color: '#f0a830',
      },
      {
        id: 'rural',
        name: 'Rural Students',
        population: 200,
        qualifiedRate: 0.62,
        baseFnr: 20,
        baseFpr: 12,
        proxyVulnerability: 1.0,
        color: '#c77dff',
      },
    ],
    features: [
      {
        id: 'district_code',
        name: 'High School District Code',
        proxyCorrelation: 0.88,
        isProxy: true,
        biasWeight: 15,
        accuracyImpact: 0,
        explanation:
          'HIGH PROXY ALERT (88% match): District IDs directly reveal school funding tiers and penalize Rural and Urban students.',
      },
      {
        id: 'club_fee_tier',
        name: 'Paid Robotics Club Tier',
        proxyCorrelation: 0.77,
        isProxy: true,
        biasWeight: 12,
        accuracyImpact: 0,
        explanation:
          'HIDDEN PROXY ALERT (77% match): Measures whether a school can afford expensive clubs rather than student STEM talent.',
      },
      {
        id: 'stem_project',
        name: 'STEM Project Rubric',
        proxyCorrelation: 0.12,
        isProxy: false,
        biasWeight: 0,
        accuracyImpact: 11,
        explanation:
          'Legitimate Feature (12% match): Evaluates creativity and scientific method using low-cost materials available everywhere.',
      },
      {
        id: 'lab_notes',
        name: 'Lab Experiment Notes',
        proxyCorrelation: 0.09,
        isProxy: false,
        biasWeight: 0,
        accuracyImpact: 8,
        explanation:
          'Legitimate Feature (9% match): Shows how clearly a student documents hypotheses and evidence.',
      },
    ],
    constraints: {
      minParity: 91,
      minAccuracy: 84,
      maxHitlBudget: 22,
      requireProxiesMitigated: true,
    },
    introConcept: {
      id: 'case_03_multi',
      badge: 'FINAL GOVERNANCE CHALLENGE',
      title: 'Multi-Group Fairness & Transparency',
      body:
        'Real-world AI rarely affects just two groups. Here you must audit Urban, Suburban, and Rural students at the same time—making sure no single group is left behind.',
      example:
        'Tip: Tune the AI Approval Cutoff alongside Rebalancing and Human-in-the-Loop Review to keep Accuracy ≥ 84% and Parity ≥ 91% simultaneously!',
    },
    initialRebalance: 0,
    initialHitl: 5,
    initialThreshold: 56,
  },
];
