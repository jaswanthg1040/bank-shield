export interface BankRecord {
  domain: string;
  name: string;
  shortName: string;
  isDefault?: boolean;
  commonLure: string;
}

export type Verdict = 'SAFE' | 'SUSPICIOUS' | 'FAKE';

export interface RiskFactor {
  id: string;
  label: string;
  detail: string;
  points: number;
  severity: 'safe' | 'warn' | 'high';
}

export interface BankComparison {
  domain: string;
  name: string;
  shortName: string;
  distance: number;
  similarity: number; // 0-100
  isExact: boolean;
}

export interface AlignmentOp {
  type: 'match' | 'sub' | 'ins' | 'del';
  inputChar: string | null;
  targetChar: string | null;
}

export interface CheckResult {
  id: string;
  rawInput: string;
  domain: string;
  domainLabel: string;
  tld: string;
  hadHttpOnly: boolean;
  hadUserinfoTrick: boolean;
  hasPunycode: boolean;
  score: number;
  verdict: Verdict;
  reason: string;
  closestDomain: string;
  closestBankName: string;
  minDistance: number;
  factors: RiskFactor[];
  comparisons: BankComparison[];
  alignment: AlignmentOp[];
  targetLabel: string;
  checkedAt: string;
}

export const DEFAULT_BANKS: BankRecord[] = [
  {
    domain: 'sbi.co.in',
    name: 'State Bank of India',
    shortName: 'SBI',
    isDefault: true,
    commonLure: 'YONO KYC update & reward-point expiry SMS links',
  },
  {
    domain: 'hdfcbank.com',
    name: 'HDFC Bank',
    shortName: 'HDFC Bank',
    isDefault: true,
    commonLure: 'Account suspension & PAN re-verification pages',
  },
  {
    domain: 'icicibank.com',
    name: 'ICICI Bank',
    shortName: 'ICICI Bank',
    isDefault: true,
    commonLure: 'Digit-swap spoofs (0/1) & iMobile login prompts',
  },
  {
    domain: 'axisbank.com',
    name: 'Axis Bank',
    shortName: 'Axis Bank',
    isDefault: true,
    commonLure: 'Credit card limit increase & KYC .top/.xyz domains',
  },
  {
    domain: 'pnb.co.in',
    name: 'Punjab National Bank',
    shortName: 'PNB',
    isDefault: true,
    commonLure: 'Hyphenated netbanking login & update domains',
  },
  {
    domain: 'kotak.com',
    name: 'Kotak Mahindra Bank',
    shortName: 'Kotak Mahindra',
    isDefault: true,
    commonLure: 'Fake kotak-secure confirmation portals',
  },
  {
    domain: 'bankofbaroda.in',
    name: 'Bank of Baroda',
    shortName: 'Bank of Baroda',
    isDefault: true,
    commonLure: 'bobworld verification & typoed .online links',
  },
  {
    domain: 'idfcfirstbank.com',
    name: 'IDFC First Bank',
    shortName: 'IDFC First Bank',
    isDefault: true,
    commonLure: 'Instant loan approval & card confirmation traps',
  },
];

export const SUSPICIOUS_KEYWORDS = [
  'login',
  'secure',
  'verify',
  'kyc',
  'update',
  'confirm',
  'bannk',
  'bank-secure',
];

export const HIGH_RISK_TLDS = ['.xyz', '.top', '.online', '.click'];

export interface DemoLink {
  url: string;
  note: string;
  category: 'Real' | 'Fake' | 'Suspicious';
}

export const DEMO_LINKS: DemoLink[] = [
  { url: 'sbi.co.in', note: 'Official SBI portal', category: 'Real' },
  { url: 'sbi-bannk.com', note: 'Brand impersonation with "bannk"', category: 'Fake' },
  { url: 'hdfcbank-login-secure.xyz', note: 'Keyword stuffing + .xyz TLD', category: 'Fake' },
  { url: 'https://icicibank.com', note: 'Official ICICI Bank portal', category: 'Real' },
  { url: 'axisbank-kyc.top', note: 'KYC lure + .top TLD', category: 'Fake' },
  { url: '1cicibank.com', note: 'Digit substitution (1 for i) + dist 1', category: 'Fake' },
  { url: 'https://sbi.co.in@evil-verify.xyz/login', note: 'Userinfo @ redirect trick', category: 'Fake' },
  { url: 'mybank-portal.org', note: 'Unlisted domain not in official registry', category: 'Suspicious' },
];

export function levenshteinMatrix(a: string, b: string): number[][] {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(0));
  for (let i = 0; i < rows; i++) dp[i][0] = i;
  for (let j = 0; j < cols; j++) dp[0][j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp;
}

export function levenshtein(a: string, b: string): number {
  const dp = levenshteinMatrix(a, b);
  return dp[a.length][b.length];
}

export function computeAlignment(input: string, target: string): AlignmentOp[] {
  const dp = levenshteinMatrix(input, target);
  const ops: AlignmentOp[] = [];
  let i = input.length;
  let j = target.length;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && input[i - 1] === target[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      ops.push({ type: 'match', inputChar: input[i - 1], targetChar: target[j - 1] });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      ops.push({ type: 'sub', inputChar: input[i - 1], targetChar: target[j - 1] });
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      ops.push({ type: 'ins', inputChar: input[i - 1], targetChar: null });
      i--;
    } else {
      ops.push({ type: 'del', inputChar: null, targetChar: target[j - 1] });
      j--;
    }
  }

  return ops.reverse();
}

export function extractDomainInfo(raw: string): {
  domain: string;
  domainLabel: string;
  tld: string;
  hadHttpOnly: boolean;
  hadUserinfoTrick: boolean;
  hasPunycode: boolean;
} {
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  const hadHttpOnly = lower.startsWith('http://');

  let cleaned = lower.replace(/^https?:\/\//, '');
  cleaned = cleaned.split('/')[0].split('?')[0].split('#')[0];

  let hadUserinfoTrick = false;
  if (cleaned.includes('@')) {
    hadUserinfoTrick = true;
    const parts = cleaned.split('@');
    cleaned = parts[parts.length - 1];
  }

  // Strip port number if present
  cleaned = cleaned.split(':')[0];
  cleaned = cleaned.replace(/^www\./, '').replace(/\.$/, '');

  const dotParts = cleaned.split('.').filter(Boolean);
  const domainLabel = dotParts[0] ?? cleaned;
  const tld = dotParts.length >= 2 ? `.${dotParts[dotParts.length - 1]}` : '';
  const hasPunycode = cleaned.includes('xn--');

  return { domain: cleaned, domainLabel, tld, hadHttpOnly, hadUserinfoTrick, hasPunycode };
}

export function checkBankLink(rawInput: string, banks: BankRecord[] = DEFAULT_BANKS): CheckResult {
  const { domain, domainLabel, tld, hadHttpOnly, hadUserinfoTrick, hasPunycode } =
    extractDomainInfo(rawInput);

  const now = new Date().toISOString();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const exactBank = banks.find((b) => b.domain.toLowerCase() === domain);

  const comparisons: BankComparison[] = banks
    .map((bank) => {
      const targetLabel = bank.domain.split('.')[0];
      const distance = levenshtein(domainLabel, targetLabel);
      const maxLen = Math.max(domainLabel.length, targetLabel.length, 1);
      const similarity = Math.max(0, Math.round(((maxLen - distance) / maxLen) * 100));
      return {
        domain: bank.domain,
        name: bank.name,
        shortName: bank.shortName,
        distance,
        similarity,
        isExact: bank.domain.toLowerCase() === domain,
      };
    })
    .sort((a, b) => a.distance - b.distance || b.similarity - a.similarity);

  // Prefer explicit brand-token matches (e.g. "sbi-bannk" -> "sbi.co.in") over incidental shorter edit distance
  const brandTokens = domainLabel.split(/[-_]+/).filter(Boolean);
  const brandMatchBank = banks.find((b) => {
    const label = b.domain.split('.')[0];
    return brandTokens.includes(label) || (label.length >= 4 && domainLabel.includes(label));
  });

  const best = comparisons[0] ?? {
    domain: '',
    name: 'Unknown',
    shortName: 'Unknown',
    distance: 99,
    similarity: 0,
    isExact: false,
  };

  const targetComparison =
    brandMatchBank
      ? comparisons.find((c) => c.domain === brandMatchBank.domain) ?? best
      : best;

  if (exactBank && !hadUserinfoTrick) {
    const targetLabel = exactBank.domain.split('.')[0];
    const factors: RiskFactor[] = [
      {
        id: 'exact-match',
        label: 'Verified Official Domain',
        detail: `Exact match found in the BankShield registry for ${exactBank.name} (${exactBank.domain}).`,
        points: 10,
        severity: 'safe',
      },
    ];
    if (hadHttpOnly) {
      factors.push({
        id: 'http-note',
        label: 'Insecure HTTP Prefix Supplied',
        detail: 'Always confirm the browser redirects to HTTPS with a valid certificate before entering credentials.',
        points: 0,
        severity: 'warn',
      });
    }
    return {
      id,
      rawInput: rawInput.trim(),
      domain,
      domainLabel,
      tld,
      hadHttpOnly,
      hadUserinfoTrick,
      hasPunycode,
      score: 10,
      verdict: 'SAFE',
      reason: `This is REAL ${exactBank.shortName} link. You can open safely.`,
      closestDomain: exactBank.domain,
      closestBankName: exactBank.shortName,
      minDistance: 0,
      factors,
      comparisons,
      alignment: computeAlignment(domainLabel, targetLabel),
      targetLabel,
      checkedAt: now,
    };
  }

  // Matches Python check_link scoring baseline
  const factors: RiskFactor[] = [];
  const reasons: string[] = [];
  let score = 30;

  for (const word of SUSPICIOUS_KEYWORDS) {
    if (domain.includes(word)) {
      score += 25;
      const msg = `Extra word '${word}' found - real bank never uses this`;
      reasons.push(msg);
      factors.push({
        id: `kw-${word}`,
        label: `Phishing Keyword: "${word}"`,
        detail: msg,
        points: 25,
        severity: 'high',
      });
    }
  }

  const matchedTld = HIGH_RISK_TLDS.find((ext) => domain.endsWith(ext));
  if (matchedTld) {
    score += 25;
    const msg = `Wrong ending ${matchedTld} - real banks use .com / .co.in only`;
    reasons.push(msg);
    factors.push({
      id: 'tld-risk',
      label: `High-Risk Ending (${matchedTld})`,
      detail: msg,
      points: 25,
      severity: 'high',
    });
  }

  if (best.domain && best.distance <= 3) {
    score += 30;
    const msg = `Looks like ${best.domain} but spelling is different`;
    reasons.push(msg);
    factors.push({
      id: 'levenshtein',
      label: `Lookalike Spelling (Edit Distance ${best.distance})`,
      detail: msg,
      points: 30,
      severity: 'high',
    });
  } else if (brandMatchBank) {
    score += 30;
    const msg = `Uses official bank name '${brandMatchBank.domain.split('.')[0]}' inside an unofficial domain`;
    reasons.push(msg);
    factors.push({
      id: 'brand-impersonation',
      label: `Brand Name Impersonation (${brandMatchBank.shortName})`,
      detail: msg,
      points: 30,
      severity: 'high',
    });
  }

  if (domainLabel.includes('0') || domainLabel.includes('1')) {
    score += 20;
    const msg = 'Fake letters 0/1 used to fool eyes';
    reasons.push(msg);
    factors.push({
      id: 'homoglyph-digit',
      label: 'Digit Homoglyph Detected (0 or 1)',
      detail: msg,
      points: 20,
      severity: 'warn',
    });
  }

  if (hadUserinfoTrick) {
    score += 35;
    const msg = 'Contains @ redirect trick hiding the real destination host';
    reasons.push(msg);
    factors.push({
      id: 'userinfo-at',
      label: 'Credential Redirect (@) Trick',
      detail: msg,
      points: 35,
      severity: 'high',
    });
  }

  const embeddedBank = banks.find(
    (b) => domain !== b.domain && domain.includes(b.domain)
  );
  if (embeddedBank) {
    score += 30;
    const msg = `Real bank domain '${embeddedBank.domain}' is disguised as a subdomain`;
    reasons.push(msg);
    factors.push({
      id: 'subdomain-spoof',
      label: 'Subdomain Masquerading',
      detail: msg,
      points: 30,
      severity: 'high',
    });
  }

  if (hasPunycode) {
    score += 30;
    const msg = 'Contains Punycode (xn--) which can render fake lookalike letters';
    reasons.push(msg);
    factors.push({
      id: 'punycode',
      label: 'Punycode Encoding Detected',
      detail: msg,
      points: 30,
      severity: 'high',
    });
  }

  if (reasons.length === 0) {
    const msg = 'Domain not matching any real bank list';
    reasons.push(msg);
    score = 65;
    factors.push({
      id: 'unlisted',
      label: 'Unregistered Banking Domain',
      detail: msg,
      points: 65,
      severity: 'warn',
    });
  } else {
    factors.unshift({
      id: 'base-unknown',
      label: 'Unverified Domain Base Score',
      detail: 'Domain is not present in the verified BankShield official bank list.',
      points: 30,
      severity: 'warn',
    });
  }

  const finalScore = score > 100 ? 95 : score;
  const verdict: Verdict = finalScore >= 70 ? 'FAKE' : 'SUSPICIOUS';
  const targetLabel = targetComparison.domain ? targetComparison.domain.split('.')[0] : domainLabel;

  return {
    id,
    rawInput: rawInput.trim(),
    domain,
    domainLabel,
    tld,
    hadHttpOnly,
    hadUserinfoTrick,
    hasPunycode,
    score: finalScore,
    verdict,
    reason: reasons.join(' | '),
    closestDomain: targetComparison.domain,
    closestBankName: targetComparison.shortName,
    minDistance: targetComparison.distance,
    factors,
    comparisons,
    alignment: computeAlignment(domainLabel, targetLabel),
    targetLabel,
    checkedAt: now,
  };
}

export function generateLookalike(bank: BankRecord): string {
  const parts = bank.domain.split('.');
  const label = parts[0];
  if (label.length >= 4 && !label.includes('-')) {
    return `${label}-login-secure.xyz`;
  }
  return `${label}-kyc.top`;
}

export function csvEscape(value: string | number): string {
  const str = String(value);
  // Neutralize spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportResultsToCsv(results: CheckResult[], filename = 'bankshield-report.csv') {
  const headers = ['Timestamp', 'Submitted Input', 'Extracted Domain', 'Verdict', 'Risk Score', 'Closest Real Bank', 'Edit Distance', 'Reasons'];
  const rows = results.map((r) => [
    r.checkedAt,
    r.rawInput,
    r.domain,
    r.verdict,
    `${r.score}/100`,
    r.closestDomain,
    r.minDistance,
    r.reason,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
