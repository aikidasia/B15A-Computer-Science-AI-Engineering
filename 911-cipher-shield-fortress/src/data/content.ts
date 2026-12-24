import { ConceptWizard, GoldBadge, ShiftConfig, ThreatType } from '../types';

export const CONCEPT_WIZARDS: Record<string, ConceptWizard> = {
  welcome: {
    id: 'welcome',
    threatKey: 'welcome',
    badgeLabel: 'BLUE-TEAM BRIEFING',
    title: 'Welcome to Cipher Shield Fortress!',
    plainSummary:
      'You are the cybersecurity architect protecting Oakridge Academy’s School Portal. Students, teachers, and parents rely on you to let safe traffic in while stopping cyber attackers.',
    howToSpot: [
      'Watch the Incoming Traffic Queue on the left — every request travels toward the Portal Core.',
      'Click or tap any request to open it in the Evidence Inspector.',
      'Check its Query, TLS Padlock, Login Rate, and Permissions before choosing a defense tool!',
    ],
    howToDefend:
      'Let’s start with a quick hands-on drill: inspect Maya Chen’s safe student login and click APPROVE SAFE.',
    realWorldNote:
      'Real Security Operations Centers (SOCs) monitor live dashboards just like this to keep schools, hospitals, and websites safe.',
    actionLabel: 'START GUIDED DRILL',
  },
  sqli: {
    id: 'sqli',
    threatKey: 'sqli',
    badgeLabel: 'NEW THREAT • SQL INJECTION',
    title: 'Sneaky Code in a Login Box (SQL Injection)',
    plainSummary:
      'An attacker typed database commands like \' OR \'1\'=\'1\' -- into a login box, trying to trick the school database into letting them in without a password!',
    howToSpot: [
      'Look at the Query / Payload box for weird symbols like single quotes (\'), OR 1=1, UNION SELECT, or double dashes (--).',
      'Normal usernames only have letters, numbers, or dots — never database commands.',
    ],
    howToDefend:
      'Use the INPUT SANITIZER tool to replace the raw text with a Parameterized Query, which treats user input strictly as plain data.',
    realWorldNote:
      'In real apps, developers use parameterized queries (prepared statements) so form inputs can never rewrite database instructions.',
    actionLabel: 'GOT IT — SANITIZE IT!',
  },
  mitm: {
    id: 'mitm',
    threatKey: 'mitm',
    badgeLabel: 'NEW THREAT • MAN-IN-THE-MIDDLE (MITM)',
    title: 'Cracked Padlock: Untrusted Connection!',
    plainSummary:
      'Someone is trying to eavesdrop between a student’s laptop and the school portal! Because they don’t have the school’s secret private key, their TLS certificate is fake or broken.',
    howToSpot: [
      'Spot the CRACKED GLOWING PADLOCK icon on the packet and in the Certificate Chain panel.',
      'Check the Certificate Issuer and Domain: look for Self-Signed, Expired, or mismatched domains like oakridge-free-wifi.xyz.',
    ],
    howToDefend:
      'Use the TLS VERIFIER tool. It will pause the untrusted stream with a Secure Warning Block so you can verify why the chain failed and block the eavesdropper.',
    realWorldNote:
      'Always check for the unbroken padlock and exact web address (https://) in your browser before entering passwords on public Wi-Fi!',
    actionLabel: 'GOT IT — VERIFY TLS!',
  },
  bruteforce: {
    id: 'bruteforce',
    threatKey: 'bruteforce',
    badgeLabel: 'NEW THREAT • BRUTE-FORCE CRACKING',
    title: 'Flashing Red Beacon: Password Flood!',
    plainSummary:
      'An automated bot is guessing hundreds of passwords per minute to break into an account! Weak or unsalted passwords get cracked fast when attackers try millions of combinations.',
    howToSpot: [
      'Watch for FLASHING RED WARNING LIGHTS and abnormal login speeds (like 320–950 req/min).',
      'Check the Password Security field for Unsalted Hash or Repeated Failed Logins from one IP.',
    ],
    howToDefend:
      'Use SALT + BANHAMMER to enforce Salted Password Hashing (adding unique random data to every password) and slam the IP Banhammer to instantly block the attacker’s IP address!',
    realWorldNote:
      'Use long, unique passphrases (12+ characters) and two-factor authentication (2FA) so bots can’t guess your real-world accounts.',
    actionLabel: 'GOT IT — READY BANHAMMER!',
  },
  privilege: {
    id: 'privilege',
    threatKey: 'privilege',
    badgeLabel: 'NEW SYSTEM • LEAST-PRIVILEGE ACCESS',
    title: 'Too Many Keys! (Over-Privileged Access)',
    plainSummary:
      'A guest, student, or club account is requesting powerful admin permissions like ADMIN_ROOT or DELETE_DATABASE that they don’t need for their job.',
    howToSpot: [
      'Compare the Sender Role (e.g., Student or Guest) with the Requested Permissions tags.',
      'Red/amber tags like ADMIN_ROOT, EDIT_ALL_GRADES, or EXPORT_ALL_USERS are major red flags!',
    ],
    howToDefend:
      'Use the LEAST PRIVILEGE tool to lock down permissions so each person only gets the exact access they need — nothing extra.',
    realWorldNote:
      'Even at home, use standard (non-admin) accounts for everyday browsing and only grant apps the permissions they truly need.',
    actionLabel: 'GOT IT — LOCK PERMISSIONS!',
  },
};

export const GOLD_BADGES: GoldBadge[] = [
  {
    id: 'query_guardian',
    name: 'Query Guardian',
    subtitle: 'Neutralized your first SQL Injection',
    tipTitle: 'Real-World Security Tip: Never Trust Raw Input',
    realWorldTip:
      'Websites stay safe when they separate user text from code using parameterized queries — just like putting a letter inside a sealed envelope instead of writing commands on the outside.',
  },
  {
    id: 'trust_chain_keeper',
    name: 'Trust Chain Keeper',
    subtitle: 'Blocked an untrusted MITM certificate',
    tipTitle: 'Real-World Security Tip: Check the Padlock & URL',
    realWorldTip:
      'If your browser ever shows a "Connection Not Private" warning on public Wi-Fi, stop and close the tab! Someone may be impersonating the real website.',
  },
  {
    id: 'hash_and_hammer',
    name: 'Hash & Hammer',
    subtitle: 'Stopped a Brute-Force flood with Salted Hashes',
    tipTitle: 'Real-World Security Tip: Salt & Long Passphrases',
    realWorldTip:
      'Adding random "salt" before hashing passwords stops hackers from using pre-made lookup tables. Pair that with 3–4 random words (like "purple-comet-bicycle-9") for rock-solid passwords!',
  },
  {
    id: 'minimal_access',
    name: 'Least-Privilege Pro',
    subtitle: 'Locked down over-privileged permissions',
    tipTitle: 'Real-World Security Tip: Give Only Needed Permissions',
    realWorldTip:
      'When installing a game or app on a phone, ask: "Does a calculator really need my contacts or location?" Saying No protects your privacy!',
  },
  {
    id: 'streak_sentinel',
    name: 'Unbreakable Sentinel',
    subtitle: 'Defended 5 requests in a row with zero mistakes',
    tipTitle: 'Real-World Security Tip: Defense in Depth',
    realWorldTip:
      'Great security never relies on just one lock. Combining encryption, strong hashes, firewalls, and careful permissions creates layers of protection.',
  },
  {
    id: 'fortress_architect',
    name: 'Cipher Shield Architect',
    subtitle: 'Completed all 5 Oakridge Academy Shifts',
    tipTitle: 'Real-World Security Tip: Stay Curious & Update Often',
    realWorldTip:
      'Keeping devices and apps updated patches newly discovered security holes before attackers can use them. You’re ready to help keep your family and school safer online!',
  },
];

export const SHIFTS: ShiftConfig[] = [
  {
    shift: 1,
    title: 'Shift 1: Morning Homeroom',
    subtitle: 'Learn SQL Injection Defense & Safe Traffic Approval',
    targetDefenses: 5,
    spawnIntervalSec: 6.0,
    packetDurationSec: 28,
    allowedThreats: ['safe', 'sqli', 'mitm'],
  },
  {
    shift: 2,
    title: 'Shift 2: Midday Portal Rush',
    subtitle: 'Watch for Cracked TLS Padlocks & Brute-Force Floods',
    targetDefenses: 7,
    spawnIntervalSec: 5.4,
    packetDurationSec: 25,
    allowedThreats: ['safe', 'sqli', 'mitm', 'bruteforce'],
  },
  {
    shift: 3,
    title: 'Shift 3: Club & Admin Audit',
    subtitle: 'Enforce Least-Privilege Permissions Across Campus',
    targetDefenses: 8,
    spawnIntervalSec: 4.9,
    packetDurationSec: 23,
    allowedThreats: ['safe', 'sqli', 'mitm', 'bruteforce', 'privilege'],
  },
  {
    shift: 4,
    title: 'Shift 4: Finals Week Siege',
    subtitle: 'Multi-Vector Attacks Targeting Gradebooks',
    targetDefenses: 10,
    spawnIntervalSec: 4.3,
    packetDurationSec: 21,
    allowedThreats: ['safe', 'sqli', 'mitm', 'bruteforce', 'privilege'],
  },
  {
    shift: 5,
    title: 'Shift 5: Zero-Day Finale',
    subtitle: 'Full-Scale Defense of Oakridge Academy Portal',
    targetDefenses: 12,
    spawnIntervalSec: 3.8,
    packetDurationSec: 19,
    allowedThreats: ['safe', 'sqli', 'mitm', 'bruteforce', 'privilege'],
  },
];

export interface PacketTemplate {
  label: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'AUTH' | 'IAM';
  senderName: string;
  senderRole: string;
  originIp: string;
  requestRate: string;
  threatType: ThreatType;
  payload: string;
  sanitizedPreview?: string;
  cert: {
    subject: string;
    issuer: string;
    validUntil: string;
    trusted: boolean;
    issueDetail?: string;
  };
  permissions: string[];
  safePermissions?: string[];
  passwordStatus?: string;
  clueHint: string;
  explanationOnSuccess: string;
  explanationOnFail: string;
}

export const TUTORIAL_SAFE_TEMPLATE: PacketTemplate = {
  label: 'Student Portal Login',
  endpoint: 'POST /api/login',
  method: 'POST',
  senderName: 'Maya Chen',
  senderRole: '8th Grade Student',
  originIp: '10.24.8.14',
  requestRate: '2 req/min (Normal)',
  threatType: 'safe',
  payload: 'username="maya.chen" • action="view_homework"',
  cert: {
    subject: 'portal.oakridge.edu',
    issuer: 'EduTrust Root CA',
    validUntil: '2027-09-01',
    trusted: true,
  },
  permissions: ['READ_OWN_GRADES', 'SUBMIT_HOMEWORK'],
  passwordStatus: 'Salted SHA-256 Verified',
  clueHint: 'Everything checks out: clean input, trusted TLS padlock, normal rate, and student-only permissions. Click APPROVE SAFE!',
  explanationOnSuccess: 'Maya Chen signed in safely to check her science homework!',
  explanationOnFail: 'Oops! Maya was a legitimate student with a clean login and valid certificate.',
};

export const TUTORIAL_SQLI_TEMPLATE: PacketTemplate = {
  label: 'Suspicious Login Query',
  endpoint: 'POST /api/login',
  method: 'POST',
  senderName: 'Unknown Client',
  senderRole: 'External Visitor',
  originIp: '203.0.113.77',
  requestRate: '4 req/min (Normal)',
  threatType: 'sqli',
  payload: "SELECT * FROM users WHERE user = 'admin' OR '1'='1' --'",
  sanitizedPreview: 'SELECT * FROM users WHERE user = ?  [param: "admin"]',
  cert: {
    subject: 'portal.oakridge.edu',
    issuer: 'EduTrust Root CA',
    validUntil: '2027-09-01',
    trusted: true,
  },
  permissions: ['LOGIN_CHECK'],
  passwordStatus: 'Bypass Attempt Detected',
  clueHint: "Notice ' OR '1'='1' -- in the SQL query! That's a SQL Injection attack. Click INPUT SANITIZER to patch it!",
  explanationOnSuccess: 'SQL Injection neutralized! Parameterized queries stripped the sneaky OR 1=1 command.',
  explanationOnFail: 'That query had an unsanitized SQL Injection payload trying to bypass login!',
};

export const PACKET_TEMPLATES: Record<ThreatType, PacketTemplate[]> = {
  safe: [
    {
      label: 'Teacher Attendance Sync',
      endpoint: 'POST /api/attendance',
      method: 'POST',
      senderName: 'Mr. Alvarez',
      senderRole: 'Math Teacher',
      originIp: '10.24.3.22',
      requestRate: '3 req/min (Normal)',
      threatType: 'safe',
      payload: 'class_id="MATH-204" • present_count=26',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['MARK_CLASS_ATTENDANCE', 'VIEW_ROSTER'],
      passwordStatus: 'Salted SHA-256 + 2FA',
      clueHint: 'Trusted certificate, clean query, normal speed, and appropriate teacher permissions. Safe to approve!',
      explanationOnSuccess: 'Mr. Alvarez uploaded homeroom attendance securely.',
      explanationOnFail: 'Mr. Alvarez is a verified teacher with normal permissions — that request was safe!',
    },
    {
      label: 'Parent Report Card View',
      endpoint: 'GET /api/parent/grades',
      method: 'GET',
      senderName: 'Priya Patel (Parent)',
      senderRole: 'Verified Parent',
      originIp: '172.16.40.91',
      requestRate: '1 req/min (Normal)',
      threatType: 'safe',
      payload: 'student_id=4821 • term="Fall-2026"',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['READ_CHILD_GRADES'],
      passwordStatus: 'Salted SHA-256 Verified',
      clueHint: 'Valid HTTPS certificate, clean parameters, and read-only parent permission. Safe to approve!',
      explanationOnSuccess: 'Parent portal access approved cleanly.',
      explanationOnFail: 'That was a verified parent viewing their own student’s report card!',
    },
    {
      label: 'Library Book Checkout',
      endpoint: 'POST /api/library/borrow',
      method: 'POST',
      senderName: 'Liam O’Connor',
      senderRole: '6th Grade Student',
      originIp: '10.24.9.55',
      requestRate: '2 req/min (Normal)',
      threatType: 'safe',
      payload: 'book_isbn="978-0142410318" • days=14',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['BORROW_LIBRARY_BOOK'],
      passwordStatus: 'Salted SHA-256 Verified',
      clueHint: 'All security checks pass cleanly. Approve this library checkout!',
      explanationOnSuccess: 'Library book checkout approved!',
      explanationOnFail: 'Liam’s library checkout was completely safe.',
    },
    {
      label: 'Lunch Menu Fetch',
      endpoint: 'GET /api/cafeteria/menu',
      method: 'GET',
      senderName: 'Cafeteria Kiosk',
      senderRole: 'Campus Display',
      originIp: '10.24.1.12',
      requestRate: '1 req/min (Normal)',
      threatType: 'safe',
      payload: 'week="current" • format="json"',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['READ_PUBLIC_MENU'],
      passwordStatus: 'Device Token Valid',
      clueHint: 'Read-only menu fetch with valid TLS and clean query. Safe to approve!',
      explanationOnSuccess: 'Cafeteria menu updated safely.',
      explanationOnFail: 'The cafeteria display only requested the public lunch menu — it was safe!',
    },
  ],
  sqli: [
    {
      label: 'Grade Search SQLi',
      endpoint: 'GET /api/grades/search',
      method: 'GET',
      senderName: 'Anon-Proxy-7',
      senderRole: 'External Client',
      originIp: '198.51.100.24',
      requestRate: '6 req/min (Normal)',
      threatType: 'sqli',
      payload: "SELECT * FROM grades WHERE name = '' UNION SELECT user, pass FROM staff --'",
      sanitizedPreview: 'SELECT * FROM grades WHERE name = ?  [param escaped]',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['READ_OWN_GRADES'],
      passwordStatus: 'Session Token',
      clueHint: 'Look at the query: UNION SELECT tries to dump staff passwords! Use INPUT SANITIZER.',
      explanationOnSuccess: 'Blocked UNION SELECT data theft with a parameterized query!',
      explanationOnFail: 'Unsanitized UNION SELECT leaked staff records from the database!',
    },
    {
      label: 'Drop Table Injection',
      endpoint: 'POST /api/homework/submit',
      method: 'POST',
      senderName: 'ScriptKiddie-99',
      senderRole: 'External Client',
      originIp: '203.0.113.109',
      requestRate: '5 req/min (Normal)',
      threatType: 'sqli',
      payload: "INSERT INTO essays VALUES ('Hi'); DROP TABLE attendance; --')",
      sanitizedPreview: 'INSERT INTO essays VALUES (?)  [literal string bound]',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['SUBMIT_HOMEWORK'],
      passwordStatus: 'Session Token',
      clueHint: 'A semicolon followed by DROP TABLE attendance! Patch it with INPUT SANITIZER.',
      explanationOnSuccess: 'Attendance table saved! Parameterized inputs prevented DROP TABLE execution.',
      explanationOnFail: 'The injected DROP TABLE command damaged the attendance database!',
    },
    {
      label: 'Admin Login Bypass',
      endpoint: 'POST /api/login',
      method: 'POST',
      senderName: 'Unknown Client',
      senderRole: 'External Visitor',
      originIp: '198.51.100.88',
      requestRate: '4 req/min (Normal)',
      threatType: 'sqli',
      payload: "SELECT * FROM users WHERE email = 'principal@oakridge.edu' AND 1=1 --'",
      sanitizedPreview: 'SELECT * FROM users WHERE email = ? AND hash = ?',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['LOGIN_CHECK'],
      passwordStatus: 'Password Check Commented Out',
      clueHint: 'The -- comment cuts off the password check! Use INPUT SANITIZER.',
      explanationOnSuccess: 'Login bypass stopped! The SQL comment trick can’t break a parameterized query.',
      explanationOnFail: 'The SQL comment bypassed the principal’s password check!',
    },
  ],
  mitm: [
    {
      label: 'Untrusted Wi-Fi Stream',
      endpoint: 'POST /api/login',
      method: 'POST',
      senderName: 'CoffeeShop-Proxy',
      senderRole: 'Intercepted Stream',
      originIp: '192.0.2.154',
      requestRate: '3 req/min (Normal)',
      threatType: 'mitm',
      payload: 'username="s.kim" • encrypted_stream=BROKEN',
      cert: {
        subject: 'oakridge-login.free-wifi.xyz',
        issuer: 'Self-Signed (UNTRUSTED)',
        validUntil: '2025-01-01 (EXPIRED)',
        trusted: false,
        issueDetail:
          'Certificate is self-signed by an unknown issuer and the domain does not match portal.oakridge.edu!',
      },
      permissions: ['READ_OWN_GRADES'],
      passwordStatus: 'At Risk of Eavesdropping!',
      clueHint: 'Cracked glowing padlock! This certificate is Self-Signed & mismatched. Click TLS VERIFIER!',
      explanationOnSuccess: 'MITM eavesdropper blocked! The forged certificate failed chain verification.',
      explanationOnFail: 'An attacker on fake Wi-Fi eavesdropped on a student’s login credentials!',
    },
    {
      label: 'Forged Certificate Chain',
      endpoint: 'GET /api/transcripts',
      method: 'GET',
      senderName: 'Rogue-Hotspot-4',
      senderRole: 'Intercepted Stream',
      originIp: '192.0.2.211',
      requestRate: '2 req/min (Normal)',
      threatType: 'mitm',
      payload: 'request="student_transcript_pdf" • tls_verify=FAIL',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'ShadowRoot Fake CA (INVALID)',
        validUntil: '2028-04-10',
        trusted: false,
        issueDetail:
          'Public-key signature does not trace back to a trusted Certificate Authority (EduTrust Root CA).',
      },
      permissions: ['READ_OWN_GRADES'],
      passwordStatus: 'Unverified Public Key',
      clueHint: 'Untrusted Certificate Authority (ShadowRoot Fake CA) + cracked padlock! Use TLS VERIFIER.',
      explanationOnSuccess: 'Fake CA certificate rejected! Student transcripts stayed private.',
      explanationOnFail: 'The forged certificate allowed a Man-in-the-Middle attacker to read transcripts!',
    },
    {
      label: 'Downgraded HTTP Stream',
      endpoint: 'POST /api/parent/pay',
      method: 'POST',
      senderName: 'Packet-Sniffer-X',
      senderRole: 'Unencrypted Relay',
      originIp: '192.0.2.63',
      requestRate: '2 req/min (Normal)',
      threatType: 'mitm',
      payload: 'protocol="HTTP/1.1 (PLAINTEXT)" • lunch_balance="$25"',
      cert: {
        subject: 'NONE (Plaintext HTTP)',
        issuer: 'No TLS Encryption',
        validUntil: 'N/A',
        trusted: false,
        issueDetail:
          'Connection was stripped of HTTPS encryption so anyone on the network can read it in plain text!',
      },
      permissions: ['PAY_LUNCH_BALANCE'],
      passwordStatus: 'Plaintext — No Encryption!',
      clueHint: 'No HTTPS encryption & cracked padlock! Use TLS VERIFIER to block the insecure connection.',
      explanationOnSuccess: 'Plaintext downgrade blocked! HTTPS-only protection kept parent data encrypted.',
      explanationOnFail: 'Unencrypted traffic exposed sensitive parent payment info to eavesdroppers!',
    },
  ],
  bruteforce: [
    {
      label: 'Rapid Password Flood',
      endpoint: 'AUTH /api/login',
      method: 'AUTH',
      senderName: 'BotNet-Node-42',
      senderRole: 'Automated Bot',
      originIp: '198.51.100.42',
      requestRate: '640 req/min (ABNORMAL!)',
      threatType: 'bruteforce',
      payload: 'Trying dictionary list: "password123", "oakridge1", "letmein"... (412 fails)',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['LOGIN_CHECK'],
      passwordStatus: 'WARNING: Legacy Unsalted Hash Target!',
      clueHint: 'Flashing red warning beacon + 640 req/min login flood! Slam SALT + BANHAMMER!',
      explanationOnSuccess: 'Salted SHA-256 enabled and IP 198.51.100.42 banned by the IP Banhammer!',
      explanationOnFail: 'The brute-force bot guessed a weak unsalted password and broke into an account!',
    },
    {
      label: 'Credential Stuffing Bot',
      endpoint: 'AUTH /api/staff/login',
      method: 'AUTH',
      senderName: 'Credential-Crawler',
      senderRole: 'Automated Bot',
      originIp: '203.0.113.198',
      requestRate: '890 req/min (CRITICAL!)',
      threatType: 'bruteforce',
      payload: 'Testing 890 leaked password pairs against teacher accounts...',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['LOGIN_CHECK'],
      passwordStatus: 'High-Speed Brute-Force Alert!',
      clueHint: '890 login attempts/min with flashing red siren! Use SALT + BANHAMMER to block this IP!',
      explanationOnSuccess: 'Staff hashes salted and attacker IP 203.0.113.198 instantly banned!',
      explanationOnFail: 'The credential stuffing bot cracked a staff login!',
    },
    {
      label: 'Rainbow Table Probe',
      endpoint: 'AUTH /api/reset-check',
      method: 'AUTH',
      senderName: 'HashCracker-V3',
      senderRole: 'Automated Bot',
      originIp: '198.51.100.209',
      requestRate: '510 req/min (ABNORMAL!)',
      threatType: 'bruteforce',
      payload: 'Probing unsalted MD5 hashes with precomputed rainbow table...',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['LOGIN_CHECK'],
      passwordStatus: 'Unsalted Hash Exposed!',
      clueHint: 'Flashing red warning light + rainbow table brute-force! Click SALT + BANHAMMER!',
      explanationOnSuccess: 'Unique random salts defeated the rainbow table and IP 198.51.100.209 was banned!',
      explanationOnFail: 'Unsalted password hashes were cracked by the rainbow table attack!',
    },
  ],
  privilege: [
    {
      label: 'Over-Privileged Club App',
      endpoint: 'IAM /api/roles/grant',
      method: 'IAM',
      senderName: 'Chess Club Bot',
      senderRole: 'Student Club Widget',
      originIp: '10.24.12.71',
      requestRate: '2 req/min (Normal)',
      threatType: 'privilege',
      payload: 'app="chess_signup" • requesting full campus admin scope',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['POST_CLUB_NEWS', 'ADMIN_ROOT', 'EDIT_ALL_GRADES'],
      safePermissions: ['POST_CLUB_NEWS'],
      passwordStatus: 'Valid OAuth Token',
      clueHint: 'Why does a Chess Club widget need ADMIN_ROOT and EDIT_ALL_GRADES?! Use LEAST PRIVILEGE!',
      explanationOnSuccess: 'Permissions locked down! Chess Club Bot now only has POST_CLUB_NEWS.',
      explanationOnFail: 'The Chess Club widget got ADMIN_ROOT access and exposed student gradebooks!',
    },
    {
      label: 'Guest Admin Escalation',
      endpoint: 'IAM /api/roles/update',
      method: 'IAM',
      senderName: 'Visitor-Pass-19',
      senderRole: 'Temporary Guest',
      originIp: '10.24.50.19',
      requestRate: '1 req/min (Normal)',
      threatType: 'privilege',
      payload: 'role="guest_speaker" • requesting database export rights',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['VIEW_CAMPUS_MAP', 'EXPORT_ALL_USERS', 'DELETE_LOGS'],
      safePermissions: ['VIEW_CAMPUS_MAP'],
      passwordStatus: 'Temporary Pass',
      clueHint: 'A temporary guest is requesting EXPORT_ALL_USERS and DELETE_LOGS! Click LEAST PRIVILEGE.',
      explanationOnSuccess: 'Guest access restricted strictly to VIEW_CAMPUS_MAP!',
      explanationOnFail: 'Over-privileged guest pass exported private student directory data!',
    },
    {
      label: 'Intern Server Key Request',
      endpoint: 'IAM /api/service/token',
      method: 'IAM',
      senderName: 'Photo-Yearbook-Tool',
      senderRole: 'Media Uploader',
      originIp: '10.24.18.44',
      requestRate: '3 req/min (Normal)',
      threatType: 'privilege',
      payload: 'service="yearbook_photos" • requesting root firewall override',
      cert: {
        subject: 'portal.oakridge.edu',
        issuer: 'EduTrust Root CA',
        validUntil: '2027-09-01',
        trusted: true,
      },
      permissions: ['UPLOAD_PHOTOS', 'DISABLE_FIREWALL', 'DB_DROP_ALL'],
      safePermissions: ['UPLOAD_PHOTOS'],
      passwordStatus: 'Service Account',
      clueHint: 'A yearbook photo uploader should never have DISABLE_FIREWALL or DB_DROP_ALL! Use LEAST PRIVILEGE.',
      explanationOnSuccess: 'Yearbook tool locked down to UPLOAD_PHOTOS only!',
      explanationOnFail: 'The over-privileged service account weakened the school firewall!',
    },
  ],
};
