import { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Copy,
  Check,
  RotateCcw,
  ArrowRight,
  Info,
} from 'lucide-react';
import type { CheckResult } from '../lib/bankShield';

interface ResultReportProps {
  result: CheckResult;
  onReset: () => void;
  onRecheck: (url: string) => void;
}

export function ResultReport({ result, onReset, onRecheck }: ResultReportProps) {
  const [copied, setCopied] = useState(false);

  const isSafe = result.verdict === 'SAFE';
  const isFake = result.verdict === 'FAKE';

  const verdictLabel = isSafe
    ? 'Safe Link'
    : isFake
      ? 'Fake — Do Not Click'
      : 'Suspicious Link';

  const verdictColor = isSafe
    ? 'text-emerald-700'
    : isFake
      ? 'text-red-700'
      : 'text-amber-700';

  const barColor = isSafe
    ? 'bg-emerald-600'
    : isFake
      ? 'bg-red-600'
      : 'bg-amber-500';

  const bannerBg = isSafe
    ? 'bg-emerald-50/70 border-emerald-200'
    : isFake
      ? 'bg-red-50/70 border-red-200'
      : 'bg-amber-50/70 border-amber-200';

  const handleCopyReport = async () => {
    const lines = [
      `BankShield CS04 Scan Report`,
      `Domain: ${result.domain}`,
      `Verdict: ${verdictLabel.toUpperCase()}`,
      `Risk Score: ${result.score}/100`,
      `Closest Real Bank: ${result.closestDomain || 'None'} (Edit Distance: ${result.minDistance})`,
      `Reason: ${result.reason}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <section
      aria-label="Scan Result"
      className="bg-white border border-[#E1E6EF] rounded-xl overflow-hidden"
    >
      {/* Top Verdict Band */}
      <div className={`px-6 py-6 md:px-8 md:py-7 border-b ${bannerBg}`}>
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <span className="font-mono">{result.domain || result.rawInput}</span>
              <span aria-hidden="true">·</span>
              <span>Scanned {new Date(result.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>

            <div className="flex items-center gap-3">
              {isSafe ? (
                <ShieldCheck className="w-8 h-8 text-emerald-700 shrink-0" aria-hidden="true" />
              ) : isFake ? (
                <ShieldAlert className="w-8 h-8 text-red-700 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangle className="w-8 h-8 text-amber-700 shrink-0" aria-hidden="true" />
              )}
              <h2 className={`text-2xl md:text-3xl font-bold tracking-tight ${verdictColor}`}>
                {verdictLabel}
              </h2>
            </div>

            <p className="text-sm md:text-base text-slate-700 leading-relaxed pt-1">
              {isSafe
                ? result.reason
                : isFake
                  ? 'Multiple lookalike or phishing signals were detected. Do not enter your password, OTP, UPI PIN, or card details on this site.'
                  : 'This domain is not on the verified bank list and shows cautious warning signs. Verify it manually before proceeding.'}
            </p>
          </div>

          <div className="shrink-0 md:text-right flex md:flex-col items-baseline md:items-end justify-between gap-1 pt-1">
            <span className="text-xs font-medium text-slate-600">Risk Score</span>
            <div className="flex items-baseline gap-1 font-mono tabular-nums">
              <span className={`text-4xl font-bold tracking-tight ${verdictColor}`}>
                {result.score}
              </span>
              <span className="text-sm text-slate-500">/ 100</span>
            </div>
            <div className="hidden md:block w-44 mt-2">
              <div className="h-2 w-full bg-slate-200/80 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${Math.min(100, Math.max(4, result.score))}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-500 font-mono mt-1 tabular-nums">
                <span>0 Safe</span>
                <span>70+ Fake</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile progress bar */}
        <div className="md:hidden mt-4">
          <div className="h-2 w-full bg-slate-200/80 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${barColor}`}
              style={{ width: `${Math.min(100, Math.max(4, result.score))}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500 font-mono mt-1 tabular-nums">
            <span>0 Safe</span>
            <span>40–69 Suspicious</span>
            <span>70+ Fake</span>
          </div>
        </div>
      </div>

      {/* Key Domain Metadata Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E1E6EF] border-b border-[#E1E6EF]">
        <div className="px-6 py-4">
          <div className="text-xs text-slate-500 mb-1">Submitted Host</div>
          <div className="font-mono text-sm font-medium text-[#0B1E3A] break-all">
            {result.domain || '—'}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="text-xs text-slate-500 mb-1">Closest Official Domain</div>
          <div className="font-mono text-sm font-medium text-[#0B1E3A] break-all">
            {result.closestDomain || 'None'}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="text-xs text-slate-500 mb-1">Matched Bank</div>
          <div className="text-sm font-medium text-[#0B1E3A]">
            {result.closestBankName || 'Unrecognized'}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="text-xs text-slate-500 mb-1">Edit Distance</div>
          <div className="font-mono text-sm font-medium text-[#0B1E3A] tabular-nums">
            {result.minDistance === 0
              ? '0 edits (Exact match)'
              : `${result.minDistance} ${result.minDistance === 1 ? 'edit' : 'edits'}`}
          </div>
        </div>
      </div>

      {/* Character-by-Character Alignment Diff */}
      <div className="px-6 py-6 md:px-8 border-b border-[#E1E6EF]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1E3A]">
              Character Spelling Comparison
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Side-by-side Levenshtein alignment between your link label and the closest official bank label.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-100 border border-emerald-300" />
              Match
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-red-100 border border-red-300" />
              Changed
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-100 border border-amber-300" />
              Extra / Missing
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="inline-grid gap-y-2 min-w-max">
            <div className="flex items-center gap-1.5">
              <span className="w-24 text-xs text-slate-500 shrink-0">Your link</span>
              {result.alignment.map((op, idx) => {
                const bg =
                  op.type === 'match'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : op.type === 'sub'
                      ? 'bg-red-50 border-red-300 text-red-900 font-semibold'
                      : op.type === 'ins'
                        ? 'bg-amber-50 border-amber-300 text-amber-900 font-semibold'
                        : 'bg-slate-50 border-dashed border-slate-300 text-slate-400';
                return (
                  <span
                    key={`in-${idx}`}
                    title={
                      op.type === 'match'
                        ? 'Exact match'
                        : op.type === 'sub'
                          ? `Replaced "${op.targetChar}" with "${op.inputChar}"`
                          : op.type === 'ins'
                            ? `Extra character "${op.inputChar}"`
                            : `Missing "${op.targetChar}"`
                    }
                    className={`w-8 h-9 flex items-center justify-center font-mono text-sm border rounded ${bg}`}
                  >
                    {op.inputChar ?? '·'}
                  </span>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="w-24 text-xs text-slate-500 shrink-0">Real bank</span>
              {result.alignment.map((op, idx) => {
                const bg =
                  op.type === 'match'
                    ? 'bg-slate-50 border-slate-200 text-slate-700'
                    : op.type === 'sub'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                      : op.type === 'del'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                        : 'bg-slate-50 border-dashed border-slate-300 text-slate-400';
                return (
                  <span
                    key={`tg-${idx}`}
                    className={`w-8 h-9 flex items-center justify-center font-mono text-sm border rounded ${bg}`}
                  >
                    {op.targetChar ?? '·'}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Risk Factors Breakdown */}
      <div className="px-6 py-6 md:px-8 border-b border-[#E1E6EF]">
        <h3 className="text-base font-semibold text-[#0B1E3A] mb-4">
          Why BankShield Assigned {result.score}/100
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E6EF] text-xs font-medium text-slate-500">
                <th className="pb-2.5 pr-4">Signal Checked</th>
                <th className="pb-2.5 pr-4">Finding</th>
                <th className="pb-2.5 text-right whitespace-nowrap">Score Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E6EF] text-sm">
              {result.factors.map((factor) => (
                <tr key={factor.id}>
                  <td className="py-3 pr-4 font-medium text-[#0B1E3A] whitespace-nowrap align-top">
                    {factor.label}
                  </td>
                  <td className="py-3 pr-4 text-slate-600 align-top">
                    {factor.detail}
                  </td>
                  <td
                    className={`py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap align-top ${
                      factor.severity === 'safe'
                        ? 'text-emerald-700'
                        : factor.severity === 'high'
                          ? 'text-red-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {factor.id === 'exact-match' || factor.id === 'base-unknown' || factor.id === 'unlisted'
                      ? `${factor.points}`
                      : factor.points > 0
                        ? `+${factor.points}`
                        : '0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-slate-500 mt-3 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            {isSafe
              ? 'Exact matches in the official registry receive a baseline score of 10/100.'
              : 'Scores start at 30 for unrecognized domains, add points per risk signal, and cap at 95/100 when total weight exceeds 100.'}
          </span>
        </p>
      </div>

      {/* Similarity Ranking Against All Banks */}
      <div className="px-6 py-6 md:px-8 border-b border-[#E1E6EF]">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1E3A]">
              Nearest Official Banks Ranking
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Edit distance measured across all {result.comparisons.length} registered official domains.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E6EF] text-xs font-medium text-slate-500">
                <th className="pb-2.5 pr-4">Bank</th>
                <th className="pb-2.5 pr-4">Official Domain</th>
                <th className="pb-2.5 pr-4 text-right whitespace-nowrap">Edit Distance</th>
                <th className="pb-2.5 pr-4 text-right whitespace-nowrap">Similarity</th>
                <th className="pb-2.5 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E6EF] text-sm">
              {result.comparisons.slice(0, 5).map((comp) => (
                <tr key={comp.domain} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 pr-4 font-medium text-[#0B1E3A] whitespace-nowrap">
                    {comp.shortName}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {comp.domain}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                    {comp.distance}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                    {comp.similarity}%
                  </td>
                  <td className="py-2.5 text-right whitespace-nowrap">
                    {comp.isExact ? (
                      <span className="text-xs font-medium text-emerald-700">Matched</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onRecheck(comp.domain)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4073] hover:text-[#0B1E3A] transition-colors cursor-pointer"
                      >
                        Verify real
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-6 py-4 md:px-8 bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-xs text-slate-600">
          {!isSafe && result.closestDomain
            ? `Recommended: type ${result.closestDomain} directly in your browser address bar instead of clicking the received link.`
            : 'Always double-check the padlock icon and exact spelling before signing in.'}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0B1E3A] bg-white border border-[#E1E6EF] rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                Copied Report
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Report
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0B1E3A] rounded-lg hover:bg-[#132C52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Check Another Link
          </button>
        </div>
      </div>
    </section>
  );
}
