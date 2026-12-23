import { HIGH_RISK_TLDS, SUSPICIOUS_KEYWORDS } from '../lib/bankShield';

export function RulesView() {
  const ruleRows = [
    {
      rule: 'Official Registry Exact Match',
      detail: 'Hostname matches one of the verified official bank domains.',
      weight: '10 (Safe)',
      tone: 'text-emerald-700',
    },
    {
      rule: 'Unverified Domain Base Score',
      detail: 'Any domain not found in the verified registry starts at a cautious baseline.',
      weight: '30 Base',
      tone: 'text-amber-700',
    },
    {
      rule: 'Suspicious Phishing Keywords',
      detail: `Flags domains containing ${SUSPICIOUS_KEYWORDS.join(', ')}.`,
      weight: '+25 each',
      tone: 'text-red-700',
    },
    {
      rule: 'High-Risk Domain Endings',
      detail: `Flags non-banking endings: ${HIGH_RISK_TLDS.join(', ')}.`,
      weight: '+25',
      tone: 'text-red-700',
    },
    {
      rule: 'Lookalike Spelling (Levenshtein)',
      detail: 'Edit distance ≤ 3 from any registered official bank name label.',
      weight: '+30',
      tone: 'text-red-700',
    },
    {
      rule: 'Digit Homoglyph Substitution',
      detail: 'Digits 0 or 1 inside the domain label used to impersonate letters O / I / l.',
      weight: '+20',
      tone: 'text-amber-700',
    },
    {
      rule: 'Subdomain Masquerading',
      detail: 'Official bank domain embedded inside a different host (e.g. sbi.co.in.evil.xyz).',
      weight: '+30',
      tone: 'text-red-700',
    },
    {
      rule: 'Credential Redirect (@) Trick',
      detail: 'Uses userinfo@real-host syntax to hide the true destination server.',
      weight: '+35',
      tone: 'text-red-700',
    },
    {
      rule: 'Punycode Encoding (xn--)',
      detail: 'Internationalized ASCII encoding capable of displaying visually identical characters.',
      weight: '+30',
      tone: 'text-red-700',
    },
    {
      rule: 'Unlisted Fallback',
      detail: 'If no specific lure rule triggered, marks unlisted domain as suspicious.',
      weight: '65 Total',
      tone: 'text-amber-700',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0B1E3A]">
          Detection Rules & Levenshtein Engine
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-3xl">
          Every link checked in BankShield CS04 is evaluated deterministically in your browser using the exact Levenshtein distance algorithm and risk weights from the CS04 specification.
        </p>
      </div>

      {/* Scoring Table */}
      <section className="bg-white border border-[#E1E6EF] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E1E6EF] bg-[#F8FAFC]">
          <h2 className="text-base font-semibold text-[#0B1E3A]">Risk Scoring Matrix</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Scores above 100 are capped at 95/100. Verdict thresholds: Safe (exact match), Suspicious (below 70), Fake (70 or higher).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E6EF] text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Rule</th>
                <th className="py-3 px-4">What It Checks</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E6EF] text-sm">
              {ruleRows.map((row) => (
                <tr key={row.rule}>
                  <td className="py-3 px-6 font-medium text-[#0B1E3A] whitespace-nowrap">
                    {row.rule}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{row.detail}</td>
                  <td className={`py-3 px-6 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${row.tone}`}>
                    {row.weight}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  );
}
