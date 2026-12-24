import { ConceptCard, ConceptId, Developer, ScheduledEvent, SprintConfig, TutorialStep } from './types';

export const DEVELOPERS: Developer[] = [
  { id: 'maya', name: 'Maya Lin', handle: '@maya', initials: 'ML', role: 'UI & Theme', color: '#38bdf8' },
  { id: 'devon', name: 'Devon Brooks', handle: '@devon', initials: 'DB', role: 'Audio & Haptics', color: '#34d399' },
  { id: 'priya', name: 'Priya Patel', handle: '@priya', initials: 'PP', role: 'Save & Sync', color: '#a78bfa' },
  { id: 'leo', name: 'Leo Morales', handle: '@leo', initials: 'LM', role: 'Touch & Controls', color: '#fbbf24' },
  { id: 'hana', name: 'Hana Sato', handle: '@hana', initials: 'HS', role: 'Chat & Emoji', color: '#f472b6' },
  { id: 'samir', name: 'Samir Haddad', handle: '@samir', initials: 'SH', role: 'Search & Filter', color: '#2dd4bf' },
  { id: 'chloe', name: 'Chloe Novak', handle: '@chloe', initials: 'CN', role: 'Notifications', color: '#fb7185' },
  { id: 'toby', name: 'Toby Okafor', handle: '@toby', initials: 'TO', role: 'Performance', color: '#a3e635' },
  { id: 'nora', name: 'Nora Lind', handle: '@nora', initials: 'NL', role: 'Languages', color: '#fb923c' },
  { id: 'eli', name: 'Eli Chen', handle: '@eli', initials: 'EC', role: 'Security & CI', color: '#818cf8' },
];

export const DEV_MAP: Record<string, Developer> = Object.fromEntries(
  DEVELOPERS.map((d) => [d.id, d]),
);

export const CONCEPT_CARDS: Record<ConceptId, ConceptCard> = {
  branch: {
    id: 'branch',
    title: 'What is a Branch?',
    tag: 'VERSION CONTROL',
    plainEnglish:
      'A Branch is like a safe side-notebook copied from the official "main" app. Developers build new features on their own branch so 10 teammates can code at once without overwriting each other.',
    realWorld:
      'Real-World Link: Almost every app and video game you use is built on separate branches before changes join the main release.',
  },
  commit: {
    id: 'commit',
    title: 'Commits & Diffs',
    tag: 'CODE SNAPSHOTS',
    plainEnglish:
      'A Commit is a saved checkpoint with a short note explaining what changed. The Diff shows the exact green (+) lines added and red (-) lines removed.',
    realWorld:
      'Real-World Link: If a bug sneaks in, engineers inspect the commit history and diff to see exactly when and why a line changed.',
  },
  unit_test: {
    id: 'unit_test',
    title: 'Automated Unit Tests (CI)',
    tag: 'QUALITY GATE',
    plainEnglish:
      'Unit Tests are tiny automated robot checks that verify each piece of code works as promised. Continuous Integration (CI) runs them before code is allowed onto main.',
    realWorld:
      'Real-World Link: Running CI tests catches typos and crashes in seconds—long before players or students ever see the update.',
  },
  branch_lock: {
    id: 'branch_lock',
    title: 'Branch Locking on Failed Tests',
    tag: 'BUILD PROTECTION',
    plainEnglish:
      'When a branch fails its unit tests, you lock it! Locking blocks broken code from merging into main until the developer pushes a new fix commit and passes tests.',
    realWorld:
      'Real-World Link: Open-source maintainers use "branch protection rules" to keep the main app healthy and crash-free.',
  },
  cherry_pick: {
    id: 'cherry_pick',
    title: 'Cherry-Pick a Bugfix',
    tag: 'SURGICAL FIX',
    plainEnglish:
      'Sometimes an urgent bugfix sits inside an unfinished branch. Cherry-Picking copies just that single bugfix commit onto main—leaving the unfinished work behind!',
    realWorld:
      'Real-World Link: Teams use cherry-pick to rush critical crash fixes to users without shipping half-built features.',
  },
  merge_conflict: {
    id: 'merge_conflict',
    title: 'Resolving a Merge Conflict',
    tag: 'TEAM COORDINATION',
    plainEnglish:
      'A Merge Conflict happens when two teammates edit the exact same lines of a file. Instead of guessing, Git asks a human to compare both sides and combine their logic intentionally.',
    realWorld:
      'Real-World Link: Careful conflict resolution ensures nobody\'s hard work gets accidentally erased during a team merge.',
  },
  green_release: {
    id: 'green_release',
    title: 'Shipping a Green-Build Release',
    tag: 'CI/CD RELEASE',
    plainEnglish:
      'When all planned features and bugfixes are merged onto main and every automated test is green, you tag and ship the release! Clean releases boost team morale.',
    realWorld:
      'Real-World Link: Version tags like v1.0 and v1.1 let teams track every published update cleanly.',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'select_maya',
    title: 'Step 1 of 6 — Inspect a Branch',
    instruction:
      'Click Maya\'s glowing blue commit node on <strong>feat/dark-mode</strong> to inspect her code diff.',
    highlightBranchName: 'feat/dark-mode',
    highlightAction: 'select',
  },
  {
    id: 'test_and_merge_maya',
    title: 'Step 2 of 6 — Run Unit Tests & Merge',
    instruction:
      'Click <strong>Run Unit Tests</strong> in the Inspector. Once it turns emerald green, click <strong>Merge to Main</strong>!',
    highlightBranchName: 'feat/dark-mode',
    highlightAction: 'test',
  },
  {
    id: 'lock_devon',
    title: 'Step 3 of 6 — Catch a Failing Build',
    instruction:
      'Select Devon\'s <strong>feat/sound-fx</strong> branch and run tests. It has a bug and will <strong>Lock</strong> until Devon pushes a fix—then re-test & merge his fix!',
    highlightBranchName: 'feat/sound-fx',
    highlightAction: 'test',
  },
  {
    id: 'cherry_pick_priya',
    title: 'Step 4 of 6 — Cherry-Pick an Urgent Hotfix',
    instruction:
      'Priya\'s <strong>feat/auto-save</strong> is still WIP, but her amber-starred commit fixes a crash! Click that star commit and press <strong>Cherry-Pick to Main</strong>.',
    highlightBranchName: 'feat/auto-save',
    highlightAction: 'cherry_pick',
  },
  {
    id: 'resolve_leo',
    title: 'Step 5 of 6 — Resolve a Merge Conflict',
    instruction:
      'Test Leo\'s <strong>feat/touch-gestures</strong> branch, then click <strong>Merge to Main</strong> to open the Side-by-Side Conflict Resolver and combine both teammates\' code!',
    highlightBranchName: 'feat/touch-gestures',
    highlightAction: 'resolve_conflict',
  },
  {
    id: 'ship_release',
    title: 'Step 6 of 6 — Ship Green-Build v1.0!',
    instruction:
      'All Sprint 1 goals are green on <strong>main</strong>! Click the glowing <strong>Ship Release v1.0</strong> button in the top bar to celebrate!',
    highlightAction: 'ship',
  },
];

export const SPRINT_CONFIGS: SprintConfig[] = [
  {
    sprintNumber: 1,
    title: 'First Release (Guided Onboarding)',
    releaseVersion: 'v1.0',
    subtitle: 'Learn branches, CI unit tests, branch locks, cherry-picking, and conflict resolution.',
    activeDevCount: 4,
    targetMerges: 3,
    targetHotfixes: 1,
    isTutorial: true,
    events: [
      {
        id: 's1_maya',
        triggerTime: 0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/dark-mode',
        developerId: 'maya',
        commitMessage: 'Add high-contrast dark theme tokens',
        filePath: 'src/themeConfig.ts',
        diff: [
          { type: 'ctx', text: 'export const theme = {' },
          { type: 'add', text: '  darkMode: true,' },
          { type: 'add', text: '  accentColor: "#22d3ee",' },
          { type: 'ctx', text: '};' },
        ],
      },
      {
        id: 's1_devon',
        triggerTime: 1.5,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/sound-fx',
        developerId: 'devon',
        commitMessage: 'Add chime on flashcard match',
        filePath: 'src/soundPlayer.ts',
        isBuggy: true,
        diff: [
          { type: 'ctx', text: 'export function playChime(vol) {' },
          { type: 'add', text: '  audio.volume = vol * 20; // BUG: exceeds 1.0!' },
          { type: 'add', text: '  audio.play();' },
          { type: 'ctx', text: '}' },
        ],
        fixMessage: 'Fix: clamp chime volume safely to 0..1',
        fixDiff: [
          { type: 'ctx', text: 'export function playChime(vol) {' },
          { type: 'del', text: '  audio.volume = vol * 20;' },
          { type: 'add', text: '  audio.volume = Math.min(1, Math.max(0, vol));' },
          { type: 'add', text: '  audio.play();' },
          { type: 'ctx', text: '}' },
        ],
      },
      {
        id: 's1_priya_wip',
        triggerTime: 3.0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/auto-save',
        developerId: 'priya',
        commitMessage: 'WIP: draft cloud backup sync',
        filePath: 'src/cloudSync.ts',
        isWip: true,
        diff: [
          { type: 'add', text: '// TODO: finish retry queue before merging' },
          { type: 'add', text: 'export const syncDraft = true;' },
        ],
      },
      {
        id: 's1_priya_hotfix',
        triggerTime: 4.5,
        triggered: false,
        type: 'push_commit',
        branchName: 'feat/auto-save',
        developerId: 'priya',
        commitMessage: 'HOTFIX: prevent crash on empty note',
        filePath: 'src/noteSaver.ts',
        isHotfix: true,
        diff: [
          { type: 'ctx', text: 'export function saveNote(text) {' },
          { type: 'add', text: '  if (!text) return false; // Prevents null crash' },
          { type: 'ctx', text: '  return storage.write(text);' },
          { type: 'ctx', text: '}' },
        ],
      },
      {
        id: 's1_leo',
        triggerTime: 6.0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/touch-gestures',
        developerId: 'leo',
        commitMessage: 'Add large tap buttons for tablet mode',
        filePath: 'src/themeConfig.ts',
        diff: [
          { type: 'ctx', text: 'export const theme = {' },
          { type: 'add', text: '  touchButtonPx: 48,' },
          { type: 'add', text: '  swipeEnabled: true,' },
          { type: 'ctx', text: '};' },
        ],
        conflict: {
          filePath: 'src/themeConfig.ts',
          goalSummary:
            'Maya added Dark Mode colors on main, while Leo added Large Touch Buttons. Combine BOTH so every student gets dark mode AND easy touch controls!',
          hunks: [
            {
              id: 'h1',
              title: 'Hunk 1 — App Theme & Touch Settings',
              leftAuthor: 'Maya Lin',
              leftLabel: 'Current (main)',
              leftLines: ['  darkMode: true,', '  accentColor: "#22d3ee",'],
              rightAuthor: 'Leo Morales',
              rightLabel: 'Incoming (feat/touch-gestures)',
              rightLines: ['  touchButtonPx: 48,', '  swipeEnabled: true,'],
              combinedLines: [
                '  darkMode: true,',
                '  accentColor: "#22d3ee",',
                '  touchButtonPx: 48,',
                '  swipeEnabled: true,',
              ],
              correctChoice: 'both',
              wrongHintLeft: 'Wait! Keeping only Current (main) would erase Leo\'s touch button settings.',
              wrongHintRight: 'Wait! Keeping only Incoming would erase Maya\'s dark mode colors.',
              wrongHintBoth: '',
            },
          ],
        },
      },
    ],
  },
  {
    sprintNumber: 2,
    title: 'Midterm Rush',
    releaseVersion: 'v1.1',
    subtitle: 'Six developers push features, urgent fixes, and overlapping study-timer edits.',
    activeDevCount: 6,
    targetMerges: 4,
    targetHotfixes: 1,
    isTutorial: false,
    events: [
      {
        id: 's2_hana',
        triggerTime: 0.4,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/emoji-picker',
        developerId: 'hana',
        commitMessage: 'Add study-group reaction emojis',
        filePath: 'src/chatBar.ts',
        diff: [
          { type: 'add', text: 'export const reactions = ["🚀", "✅", "💡", "🎉"];' },
        ],
      },
      {
        id: 's2_samir',
        triggerTime: 2.0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/quick-search',
        developerId: 'samir',
        commitMessage: 'Add instant flashcard keyword filter',
        filePath: 'src/search.ts',
        isBuggy: true,
        diff: [
          { type: 'add', text: 'return cards.filter(c => c.title.includes(q)); // Case-sensitive bug' },
        ],
        fixMessage: 'Fix: normalize search query to lowercase',
        fixDiff: [
          { type: 'del', text: 'return cards.filter(c => c.title.includes(q));' },
          { type: 'add', text: 'return cards.filter(c => c.title.toLowerCase().includes(q.toLowerCase()));' },
        ],
      },
      {
        id: 's2_chloe_wip',
        triggerTime: 4.5,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/study-reminders',
        developerId: 'chloe',
        commitMessage: 'WIP: draft weekly study planner UI',
        filePath: 'src/planner.ts',
        isWip: true,
        diff: [
          { type: 'add', text: '// WIP: calendar drag-and-drop still in progress' },
        ],
      },
      {
        id: 's2_chloe_hotfix',
        triggerTime: 6.5,
        triggered: false,
        type: 'push_commit',
        branchName: 'feat/study-reminders',
        developerId: 'chloe',
        commitMessage: 'HOTFIX: clear stuck notification badge',
        filePath: 'src/badge.ts',
        isHotfix: true,
        diff: [
          { type: 'del', text: 'unreadCount = unreadCount - 1;' },
          { type: 'add', text: 'unreadCount = Math.max(0, unreadCount - 1);' },
        ],
      },
      {
        id: 's2_maya',
        triggerTime: 8.0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/focus-timer',
        developerId: 'maya',
        commitMessage: 'Add 25-minute focus timer ring',
        filePath: 'src/studyTimer.ts',
        diff: [
          { type: 'add', text: 'export const FOCUS_MINUTES = 25;' },
          { type: 'add', text: 'export const showProgressRing = true;' },
        ],
      },
      {
        id: 's2_devon',
        triggerTime: 11.5,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/timer-chime',
        developerId: 'devon',
        commitMessage: 'Add gentle chime when timer finishes',
        filePath: 'src/studyTimer.ts',
        diff: [
          { type: 'add', text: 'export const playEndChime = true;' },
          { type: 'add', text: 'export const breakMinutes = 5;' },
        ],
        conflict: {
          filePath: 'src/studyTimer.ts',
          goalSummary:
            'Maya added the Focus Timer Ring and Devon added the Break Timer & Chime in the same file. Combine BOTH features!',
          hunks: [
            {
              id: 's2_h1',
              title: 'Hunk 1 — Study Timer Config',
              leftAuthor: 'Maya Lin',
              leftLabel: 'Current (main)',
              leftLines: ['export const FOCUS_MINUTES = 25;', 'export const showProgressRing = true;'],
              rightAuthor: 'Devon Brooks',
              rightLabel: 'Incoming (feat/timer-chime)',
              rightLines: ['export const playEndChime = true;', 'export const breakMinutes = 5;'],
              combinedLines: [
                'export const FOCUS_MINUTES = 25;',
                'export const showProgressRing = true;',
                'export const playEndChime = true;',
                'export const breakMinutes = 5;',
              ],
              correctChoice: 'both',
              wrongHintLeft: 'Keeping only Current drops Devon\'s break timer and finish chime.',
              wrongHintRight: 'Keeping only Incoming drops Maya\'s 25-minute focus ring.',
              wrongHintBoth: '',
            },
          ],
        },
      },
    ],
  },
  {
    sprintNumber: 3,
    title: 'Open-Source Launch',
    releaseVersion: 'v1.5',
    subtitle: 'Eight developers coordinate performance caching, localization, and a 2-hunk conflict.',
    activeDevCount: 8,
    targetMerges: 5,
    targetHotfixes: 1,
    isTutorial: false,
    events: [
      {
        id: 's3_toby',
        triggerTime: 0.4,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/image-cache',
        developerId: 'toby',
        commitMessage: 'Cache diagram thumbnails in memory',
        filePath: 'src/cache.ts',
        isBuggy: true,
        diff: [
          { type: 'add', text: 'cache.set(id, blob); // BUG: never evicts old entries' },
        ],
        fixMessage: 'Fix: cap cache at 64 entries (LRU)',
        fixDiff: [
          { type: 'add', text: 'if (cache.size >= 64) cache.delete(oldestKey);' },
          { type: 'add', text: 'cache.set(id, blob);' },
        ],
      },
      {
        id: 's3_nora',
        triggerTime: 2.2,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/spanish-pack',
        developerId: 'nora',
        commitMessage: 'Add Spanish UI translation strings',
        filePath: 'src/i18n.ts',
        diff: [
          { type: 'add', text: 'locales.es = { start: "Comenzar", ship: "Publicar" };' },
        ],
      },
      {
        id: 's3_priya_wip',
        triggerTime: 4.5,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/offline-mode',
        developerId: 'priya',
        commitMessage: 'WIP: draft service worker sync',
        filePath: 'src/offline.ts',
        isWip: true,
        diff: [{ type: 'add', text: '// WIP: testing background sync queue' }],
      },
      {
        id: 's3_priya_hotfix',
        triggerTime: 6.5,
        triggered: false,
        type: 'push_commit',
        branchName: 'feat/offline-mode',
        developerId: 'priya',
        commitMessage: 'HOTFIX: prevent duplicate deck export',
        filePath: 'src/exporter.ts',
        isHotfix: true,
        diff: [
          { type: 'add', text: 'if (isExporting) return; // Guard double-click' },
        ],
      },
      {
        id: 's3_leo',
        triggerTime: 8.5,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/keyboard-nav',
        developerId: 'leo',
        commitMessage: 'Add arrow-key deck navigation',
        filePath: 'src/inputMap.ts',
        diff: [
          { type: 'add', text: 'keys.nextCard = "ArrowRight";' },
          { type: 'add', text: 'keys.flipCard = "Space";' },
        ],
      },
      {
        id: 's3_hana',
        triggerTime: 11.5,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/accessibility',
        developerId: 'hana',
        commitMessage: 'Add screen-reader labels & high-contrast focus',
        filePath: 'src/inputMap.ts',
        diff: [
          { type: 'add', text: 'a11y.announceCardFlip = true;' },
          { type: 'add', text: 'keys.flipCard = "Enter"; // supports both Enter & Space' },
        ],
        conflict: {
          filePath: 'src/inputMap.ts',
          goalSummary:
            'Two hunks! Keep BOTH keyboard navigation and screen-reader announcements in Hunk 1, and in Hunk 2 keep the fixed security timeout from Incoming!',
          hunks: [
            {
              id: 's3_h1',
              title: 'Hunk 1 — Controls & Accessibility',
              leftAuthor: 'Leo Morales',
              leftLabel: 'Current (main)',
              leftLines: ['keys.nextCard = "ArrowRight";', 'keys.flipCard = "Space";'],
              rightAuthor: 'Hana Sato',
              rightLabel: 'Incoming (feat/accessibility)',
              rightLines: ['a11y.announceCardFlip = true;', 'a11y.focusRingWidth = 3;'],
              combinedLines: [
                'keys.nextCard = "ArrowRight";',
                'keys.flipCard = "Space";',
                'a11y.announceCardFlip = true;',
                'a11y.focusRingWidth = 3;',
              ],
              correctChoice: 'both',
              wrongHintLeft: 'Don\'t drop Hana\'s accessibility announcements!',
              wrongHintRight: 'Don\'t drop Leo\'s arrow-key deck navigation!',
              wrongHintBoth: '',
            },
            {
              id: 's3_h2',
              title: 'Hunk 2 — Focus Delay Bugfix (Replace Old Bug)',
              leftAuthor: 'Legacy Code',
              leftLabel: 'Current (main — slow 900ms lag)',
              leftLines: ['const focusDelayMs = 900; // Too sluggish'],
              rightAuthor: 'Hana Sato',
              rightLabel: 'Incoming (snappy 50ms fix)',
              rightLines: ['const focusDelayMs = 50; // Crisp response'],
              combinedLines: ['const focusDelayMs = 900;', 'const focusDelayMs = 50; // Duplicate const!'],
              correctChoice: 'right',
              wrongHintLeft: '900ms is the old sluggish bug—pick Incoming (50ms) to fix it!',
              wrongHintRight: '',
              wrongHintBoth: 'Combining both creates a duplicate `const focusDelayMs` error! Pick Incoming (50ms).',
            },
          ],
        },
      },
      {
        id: 's3_samir',
        triggerTime: 14.0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/tag-filters',
        developerId: 'samir',
        commitMessage: 'Filter decks by subject tag',
        filePath: 'src/tags.ts',
        diff: [{ type: 'add', text: 'export const filterByTag = (d, t) => d.filter(x => x.tags.includes(t));' }],
      },
    ],
  },
  {
    sprintNumber: 4,
    title: 'All-Hands v2.0 Launch',
    releaseVersion: 'v2.0',
    subtitle: 'All 10 developers edit the app simultaneously! Keep main green and ship v2.0.',
    activeDevCount: 10,
    targetMerges: 6,
    targetHotfixes: 2,
    isTutorial: false,
    events: [
      {
        id: 's4_eli',
        triggerTime: 0.4,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/rate-limiter',
        developerId: 'eli',
        commitMessage: 'Protect quiz API from spam clicks',
        filePath: 'src/security.ts',
        diff: [{ type: 'add', text: 'export const maxRequestsPerMin = 60;' }],
      },
      {
        id: 's4_toby',
        triggerTime: 2.0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/fast-boot',
        developerId: 'toby',
        commitMessage: 'Preload core fonts and study icons',
        filePath: 'src/boot.ts',
        isBuggy: true,
        diff: [{ type: 'add', text: 'loadFont(null); // BUG: missing font path' }],
        fixMessage: 'Fix: pass valid ChakraPetch font URL',
        fixDiff: [{ type: 'add', text: 'loadFont("assets/fonts/ChakraPetch-Bold.ttf");' }],
      },
      {
        id: 's4_chloe_wip',
        triggerTime: 3.8,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/daily-streak',
        developerId: 'chloe',
        commitMessage: 'WIP: animated streak trophy drawer',
        filePath: 'src/streak.ts',
        isWip: true,
        diff: [{ type: 'add', text: '// WIP: trophy particle animation pending' }],
      },
      {
        id: 's4_chloe_hotfix',
        triggerTime: 5.5,
        triggered: false,
        type: 'push_commit',
        branchName: 'feat/daily-streak',
        developerId: 'chloe',
        commitMessage: 'HOTFIX: timezone midnight streak reset',
        filePath: 'src/streakDate.ts',
        isHotfix: true,
        diff: [{ type: 'add', text: 'const today = new Date().toLocaleDateString();' }],
      },
      {
        id: 's4_nora',
        triggerTime: 7.0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/rtl-layout',
        developerId: 'nora',
        commitMessage: 'Support right-to-left language layouts',
        filePath: 'src/layout.ts',
        diff: [{ type: 'add', text: 'document.dir = locale.isRtl ? "rtl" : "ltr";' }],
      },
      {
        id: 's4_maya',
        triggerTime: 9.2,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/dashboard-v2',
        developerId: 'maya',
        commitMessage: 'Add neon progress ring to home screen',
        filePath: 'src/dashboard.ts',
        diff: [{ type: 'add', text: 'export const showNeonRing = true;' }],
      },
      {
        id: 's4_devon',
        triggerTime: 11.5,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/celebration-sfx',
        developerId: 'devon',
        commitMessage: 'Add synth fanfare on 100% quiz score',
        filePath: 'src/dashboard.ts',
        diff: [{ type: 'add', text: 'export const playQuizFanfare = true;' }],
        conflict: {
          filePath: 'src/dashboard.ts',
          goalSummary:
            'Maya added the Neon Progress Ring and Devon added the Quiz Fanfare in dashboard.ts. Combine BOTH!',
          hunks: [
            {
              id: 's4_h1',
              title: 'Hunk 1 — Dashboard Rewards',
              leftAuthor: 'Maya Lin',
              leftLabel: 'Current (main)',
              leftLines: ['export const showNeonRing = true;'],
              rightAuthor: 'Devon Brooks',
              rightLabel: 'Incoming (feat/celebration-sfx)',
              rightLines: ['export const playQuizFanfare = true;'],
              combinedLines: [
                'export const showNeonRing = true;',
                'export const playQuizFanfare = true;',
              ],
              correctChoice: 'both',
              wrongHintLeft: 'Keeping only Current drops Devon\'s celebration fanfare!',
              wrongHintRight: 'Keeping only Incoming drops Maya\'s neon progress ring!',
              wrongHintBoth: '',
            },
          ],
        },
      },
      {
        id: 's4_eli_wip',
        triggerTime: 13.5,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/oauth-v2',
        developerId: 'eli',
        commitMessage: 'WIP: classroom SSO prototype',
        filePath: 'src/sso.ts',
        isWip: true,
        diff: [{ type: 'add', text: '// WIP: awaiting school sandbox credentials' }],
      },
      {
        id: 's4_eli_hotfix',
        triggerTime: 15.2,
        triggered: false,
        type: 'push_commit',
        branchName: 'feat/oauth-v2',
        developerId: 'eli',
        commitMessage: 'HOTFIX: expire stale session token',
        filePath: 'src/session.ts',
        isHotfix: true,
        diff: [{ type: 'add', text: 'if (Date.now() > token.expiresAt) return logout();' }],
      },
      {
        id: 's4_hana',
        triggerTime: 17.0,
        triggered: false,
        type: 'spawn_branch',
        branchName: 'feat/study-badges',
        developerId: 'hana',
        commitMessage: 'Add Team Helper & Bug Hunter badges',
        filePath: 'src/badges.ts',
        isBuggy: true,
        diff: [{ type: 'add', text: 'badge.points = "100"; // BUG: string instead of number' }],
        fixMessage: 'Fix: store badge points as numeric value',
        fixDiff: [{ type: 'add', text: 'badge.points = 100;' }],
      },
    ],
  },
];

export function getSprintConfig(sprintNumber: number): SprintConfig {
  const preset = SPRINT_CONFIGS.find((s) => s.sprintNumber === sprintNumber);
  if (preset) {
    return structuredClone(preset);
  }

  // Procedural endless sprint for Sprint 5+ using all 10 developers
  const versionMajor = 2;
  const versionMinor = sprintNumber - 4;
  const targetMerges = Math.min(7, 4 + (sprintNumber % 3));
  const targetHotfixes = 2;
  const events: ScheduledEvent[] = [];

  const featureTemplates = [
    { slug: 'feat/quiz-timer', msg: 'Add countdown bar to practice quiz', file: 'src/quizUi.ts', line: 'export const quizCountdown = true;' },
    { slug: 'feat/dark-cards', msg: 'Add midnight card borders', file: 'src/cardStyle.ts', line: 'export const borderGlow = "#22d3ee";' },
    { slug: 'feat/voice-read', msg: 'Add read-aloud toggle for notes', file: 'src/speech.ts', line: 'export const readAloud = true;' },
    { slug: 'feat/offline-sync', msg: 'Queue offline flashcard edits', file: 'src/syncQueue.ts', line: 'export const retryDelayMs = 1500;' },
    { slug: 'feat/streak-fire', msg: 'Show 7-day study streak badge', file: 'src/streakUi.ts', line: 'export const streakGoal = 7;' },
    { slug: 'feat/pdf-export', msg: 'Export study guide to printable sheet', file: 'src/print.ts', line: 'export const printMargins = 16;' },
    { slug: 'feat/group-poll', msg: 'Add quick poll to study rooms', file: 'src/poll.ts', line: 'export const maxPollOptions = 4;' },
  ];

  for (let i = 0; i < targetMerges; i++) {
    const dev = DEVELOPERS[(sprintNumber * 3 + i) % DEVELOPERS.length];
    const tpl = featureTemplates[(sprintNumber + i) % featureTemplates.length];
    const isBuggy = i === 1 || i === 4;
    const hasConflict = i === 2;
    const otherDev = DEVELOPERS[(sprintNumber * 3 + i + 1) % DEVELOPERS.length];

    events.push({
      id: `s${sprintNumber}_f${i}`,
      triggerTime: 0.5 + i * 2.8,
      triggered: false,
      type: 'spawn_branch',
      branchName: `${tpl.slug}-${sprintNumber}`,
      developerId: dev.id,
      commitMessage: tpl.msg,
      filePath: tpl.file,
      isBuggy,
      diff: [{ type: 'add', text: isBuggy ? `${tpl.line} // BUG: typo in config` : tpl.line }],
      fixMessage: isBuggy ? `Fix: repair ${tpl.slug} unit test` : undefined,
      fixDiff: isBuggy ? [{ type: 'add', text: tpl.line }] : undefined,
      conflict: hasConflict
        ? {
            filePath: tpl.file,
            goalSummary: `${otherDev.name} and ${dev.name} both updated ${tpl.file}. Combine BOTH settings cleanly!`,
            hunks: [
              {
                id: `s${sprintNumber}_h1`,
                title: 'Hunk 1 — Shared Feature Config',
                leftAuthor: otherDev.name,
                leftLabel: 'Current (main)',
                leftLines: ['export const sharedMode = "active";'],
                rightAuthor: dev.name,
                rightLabel: `Incoming (${tpl.slug}-${sprintNumber})`,
                rightLines: [tpl.line],
                combinedLines: ['export const sharedMode = "active";', tpl.line],
                correctChoice: 'both',
                wrongHintLeft: `Keeping only Current drops ${dev.name}'s feature!`,
                wrongHintRight: `Keeping only Incoming drops ${otherDev.name}'s update!`,
                wrongHintBoth: '',
              },
            ],
          }
        : undefined,
    });
  }

  for (let h = 0; h < targetHotfixes; h++) {
    const dev = DEVELOPERS[(sprintNumber * 5 + h + 2) % DEVELOPERS.length];
    const bName = `feat/wip-lab-${sprintNumber}-${h + 1}`;
    events.push({
      id: `s${sprintNumber}_wip_${h}`,
      triggerTime: 3.0 + h * 6.0,
      triggered: false,
      type: 'spawn_branch',
      branchName: bName,
      developerId: dev.id,
      commitMessage: 'WIP: experimental lab prototype',
      filePath: 'src/lab.ts',
      isWip: true,
      diff: [{ type: 'add', text: '// WIP: do not merge full branch yet' }],
    });
    events.push({
      id: `s${sprintNumber}_hf_${h}`,
      triggerTime: 4.5 + h * 6.0,
      triggered: false,
      type: 'push_commit',
      branchName: bName,
      developerId: dev.id,
      commitMessage: h === 0 ? 'HOTFIX: patch login redirect loop' : 'HOTFIX: guard empty quiz list',
      filePath: h === 0 ? 'src/auth.ts' : 'src/quizList.ts',
      isHotfix: true,
      diff: [{ type: 'add', text: h === 0 ? 'if (redirectCount > 2) return home();' : 'if (!list.length) return emptyState();' }],
    });
  }

  return {
    sprintNumber,
    title: `Continuous Delivery #${sprintNumber}`,
    releaseVersion: `v${versionMajor}.${versionMinor}`,
    subtitle: 'All 10 developers push ongoing updates. Keep main green and ship on schedule!',
    activeDevCount: 10,
    targetMerges,
    targetHotfixes,
    isTutorial: false,
    events,
  };
}
