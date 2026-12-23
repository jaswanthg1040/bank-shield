import { useMemo, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import {
  HIGH_RISK_TLDS,
  SUSPICIOUS_KEYWORDS,
  levenshteinMatrix,
} from '../lib/bankShield';
import { FASTAPI_APP_PY } from '../lib/fastapiReference';

export function RulesView() {
  const [wordA, setWordA] = useState('sbi-bannk');
  const [wordB, setWordB] = useState('sbi');
  const [copiedCode, setCopiedCode] = useState(false);

  const safeA = wordA.trim().toLowerCase().slice(0, 14);
  const safeB = wordB.trim().toLowerCase().slice(0, 14);

  const matrix = useMemo(() => levenshteinMatrix(safeA, safeB), [safeA, safeB]);
  const distance = matrix[safeA.length][safeB.length];

  const handleCopyPython = async () => {
    try {
      await navigator.clipboard.writeText(FASTAPI_APP_PY);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const handleDownloadPython = () => {
    const blob = new Blob([FASTAPI_APP_PY], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'app.py');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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

      {/* Interactive Levenshtein Matrix Explorer */}
      <section className="bg-white border border-[#E1E6EF] rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0B1E3A]">
              Live Levenshtein Distance Calculator
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare any two domain labels (up to 14 characters) to inspect the dynamic programming cost matrix.
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <div className="text-xs text-slate-500">Minimum Edit Distance</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#0B1E3A]">
              {distance}
              <span className="text-xs font-normal text-slate-500 ml-1.5">
                {distance <= 3 ? 'Triggers lookalike alert (≤ 3)' : 'Above threshold (> 3)'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="lev-a" className="block text-xs font-medium text-slate-600 mb-1.5">
              Suspicious Domain Label
            </label>
            <input
              id="lev-a"
              type="text"
              value={wordA}
              maxLength={14}
              onChange={(e) => setWordA(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono border border-[#E1E6EF] rounded-lg focus:border-[#1F4073] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="lev-b" className="block text-xs font-medium text-slate-600 mb-1.5">
              Real Bank Label
            </label>
            <input
              id="lev-b"
              type="text"
              value={wordB}
              maxLength={14}
              onChange={(e) => setWordB(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono border border-[#E1E6EF] rounded-lg focus:border-[#1F4073] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <table className="border-collapse font-mono text-xs tabular-nums">
            <thead>
              <tr>
                <th className="w-8 h-8 border border-[#E1E6EF] bg-[#F8FAFC] text-slate-400"></th>
                <th className="w-8 h-8 border border-[#E1E6EF] bg-[#F8FAFC] text-slate-400">ε</th>
                {safeB.split('').map((ch, idx) => (
                  <th
                    key={`col-${idx}`}
                    className="w-8 h-8 border border-[#E1E6EF] bg-[#F8FAFC] text-[#0B1E3A] font-semibold"
                  >
                    {ch}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, i) => (
                <tr key={`row-${i}`}>
                  <th className="w-8 h-8 border border-[#E1E6EF] bg-[#F8FAFC] text-[#0B1E3A] font-semibold">
                    {i === 0 ? 'ε' : safeA[i - 1]}
                  </th>
                  {row.map((cell, j) => {
                    const isResult = i === safeA.length && j === safeB.length;
                    return (
                      <td
                        key={`c-${i}-${j}`}
                        className={`w-8 h-8 text-center border border-[#E1E6EF] ${
                          isResult
                            ? 'bg-[#0B1E3A] text-white font-bold'
                            : i === j
                              ? 'bg-slate-50 text-slate-800'
                              : 'text-slate-600'
                        }`}
                      >
                        {cell}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FastAPI app.py Reference */}
      <section className="bg-white border border-[#E1E6EF] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E1E6EF] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0B1E3A]">
              FastAPI Reference Script (app.py)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Copy or download the matching Python FastAPI backend if you also want to run BankShield CS04 locally in VS Code.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyPython}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B1E3A] bg-white border border-[#E1E6EF] rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Code
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadPython}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0B1E3A] rounded-lg hover:bg-[#132C52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download app.py
            </button>
          </div>
        </div>
        <pre className="p-6 text-xs font-mono text-slate-200 bg-[#0B1E3A] overflow-x-auto max-h-80 leading-relaxed">
          <code>{FASTAPI_APP_PY}</code>
        </pre>
        <div className="px-6 py-3 bg-[#F8FAFC] border-t border-[#E1E6EF] text-xs text-slate-600 font-mono">
          Run locally: pip install fastapi uvicorn &nbsp;·&nbsp; uvicorn app:app --reload &nbsp;·&nbsp; http://127.0.0.1:8000
        </div>
      </section>
    </div>
  );
}
