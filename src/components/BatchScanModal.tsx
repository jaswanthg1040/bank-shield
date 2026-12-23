import { useState } from 'react';
import {
  X,
  Play,
  Download,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
} from 'lucide-react';
import {
  DEMO_LINKS,
  exportResultsToCsv,
  type CheckResult,
} from '../lib/bankShield';

interface BatchScanModalProps {
  open: boolean;
  onClose: () => void;
  onScanBatch: (urls: string[]) => CheckResult[];
  onInspectResult: (result: CheckResult) => void;
}

export function BatchScanModal({
  open,
  onClose,
  onScanBatch,
  onInspectResult,
}: BatchScanModalProps) {
  const [text, setText] = useState(
    DEMO_LINKS.map((d) => d.url).join('\n')
  );
  const [results, setResults] = useState<CheckResult[] | null>(null);

  if (!open) return null;

  const handleScan = () => {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const scanned = onScanBatch(lines);
    setResults(scanned);
  };

  const handleLoadSamples = () => {
    setText(DEMO_LINKS.map((d) => d.url).join('\n'));
    setResults(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#061224]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="batch-scan-title"
    >
      <div className="bg-white border border-[#E1E6EF] rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E1E6EF] flex items-center justify-between gap-4">
          <div>
            <h2 id="batch-scan-title" className="text-lg font-bold text-[#0B1E3A]">
              Batch Link Scan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Paste one URL or domain per line to verify multiple banking links at once.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close batch scanner"
            className="p-2 text-slate-500 hover:text-[#0B1E3A] rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="batch-urls" className="text-xs font-medium text-slate-700">
                Links to check
              </label>
              <button
                type="button"
                onClick={handleLoadSamples}
                className="text-xs font-medium text-[#1F4073] hover:text-[#0B1E3A] cursor-pointer"
              >
                Load sample links
              </button>
            </div>
            <textarea
              id="batch-urls"
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="sbi.co.in&#10;sbi-bannk.com&#10;hdfcbank-login-secure.xyz"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E1E6EF] rounded-lg focus:border-[#1F4073] focus:outline-none resize-y"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleScan}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0B1E3A] rounded-lg hover:bg-[#132C52] transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Scan All Links
              </button>
              {results && results.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportResultsToCsv(results, 'bankshield-batch-report.csv')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0B1E3A] bg-white border border-[#E1E6EF] rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export CSV
                </button>
              )}
            </div>
          </div>

          {results && (
            <div className="border border-[#E1E6EF] rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E1E6EF] bg-[#F8FAFC] text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Domain</th>
                      <th className="py-2.5 px-4">Verdict</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">Score</th>
                      <th className="py-2.5 px-4 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E6EF] text-sm">
                    {results.map((r) => {
                      const isSafe = r.verdict === 'SAFE';
                      const isFake = r.verdict === 'FAKE';
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono text-xs text-[#0B1E3A] max-w-[260px] truncate">
                            {r.domain}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                isSafe
                                  ? 'text-emerald-700'
                                  : isFake
                                    ? 'text-red-700'
                                    : 'text-amber-700'
                              }`}
                            >
                              {isSafe ? (
                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : isFake ? (
                                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              {r.verdict}
                            </span>
                          </td>
                          <td
                            className={`py-2.5 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                              isSafe
                                ? 'text-emerald-700'
                                : isFake
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {r.score}/100
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                onInspectResult(r);
                                onClose();
                              }}
                              className="text-xs font-medium text-[#1F4073] hover:text-[#0B1E3A] cursor-pointer"
                            >
                              View Report
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
