import { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  ArrowUpRight,
} from 'lucide-react';
import { exportResultsToCsv, type CheckResult, type Verdict } from '../lib/bankShield';

interface HistoryViewProps {
  history: CheckResult[];
  onSelectResult: (result: CheckResult) => void;
  onClearHistory: () => void;
  onGoToScanner: () => void;
}

export function HistoryView({
  history,
  onSelectResult,
  onClearHistory,
  onGoToScanner,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<'ALL' | Verdict>('ALL');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => {
    return {
      total: history.length,
      safe: history.filter((h) => h.verdict === 'SAFE').length,
      suspicious: history.filter((h) => h.verdict === 'SUSPICIOUS').length,
      fake: history.filter((h) => h.verdict === 'FAKE').length,
    };
  }, [history]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      if (filter !== 'ALL' && item.verdict !== filter) return false;
      if (!q) return true;
      return (
        item.domain.toLowerCase().includes(q) ||
        item.rawInput.toLowerCase().includes(q) ||
        item.closestDomain.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q)
      );
    });
  }, [history, filter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0B1E3A]">
            Scan History
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Recent banking links verified in this browser. Click any row to reopen its full breakdown.
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportResultsToCsv(filtered, 'bankshield-history.csv')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0B1E3A] bg-white border border-[#E1E6EF] rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear History
            </button>
          </div>
        )}
      </div>

      {/* Unboxed Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 bg-white border border-[#E1E6EF] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E1E6EF]">
        <div className="px-6 py-4">
          <div className="text-xs text-slate-500">Total Scanned</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0B1E3A] mt-1">
            {counts.total}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="text-xs text-slate-500">Safe</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {counts.safe}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="text-xs text-slate-500">Suspicious</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {counts.suspicious}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="text-xs text-slate-500">Fake Blocked</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-red-700 mt-1">
            {counts.fake}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      {history.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {(['ALL', 'SAFE', 'SUSPICIOUS', 'FAKE'] as const).map((tab) => {
              const active = filter === tab;
              const label =
                tab === 'ALL'
                  ? 'All'
                  : tab === 'SAFE'
                    ? 'Safe'
                    : tab === 'SUSPICIOUS'
                      ? 'Suspicious'
                      : 'Fake';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#0B1E3A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1E3A]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by domain or reason"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E1E6EF] rounded-lg w-full sm:w-64 focus:border-[#1F4073] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* History Table / Empty State */}
      <div className="bg-white border border-[#E1E6EF] rounded-xl overflow-hidden">
        {history.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <h2 className="text-base font-semibold text-[#0B1E3A]">
              No links checked yet
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Every banking URL you scan will be logged here so you can compare findings or export a CSV report.
            </p>
            <button
              type="button"
              onClick={onGoToScanner}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0B1E3A] rounded-lg hover:bg-[#132C52] transition-colors cursor-pointer"
            >
              Scan First Link
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500">
            No history entries match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E1E6EF] bg-[#F8FAFC] text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Domain</th>
                  <th className="py-3 px-4">Verdict</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Risk Score</th>
                  <th className="py-3 px-4">Closest Official</th>
                  <th className="py-3 px-4 whitespace-nowrap">Checked</th>
                  <th className="py-3 px-6 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E6EF] text-sm">
                {filtered.map((item) => {
                  const isSafe = item.verdict === 'SAFE';
                  const isFake = item.verdict === 'FAKE';
                  return (
                    <tr
                      key={item.id}
                      onClick={() => onSelectResult(item)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-6 font-mono text-xs font-medium text-[#0B1E3A] max-w-[260px] truncate">
                        {item.domain}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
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
                          {item.verdict}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isSafe
                            ? 'text-emerald-700'
                            : isFake
                              ? 'text-red-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {item.score}/100
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {item.closestDomain || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(item.checkedAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-6 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4073]">
                          Open
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
