/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Search,
  X,
  ClipboardPaste,
  QrCode,
  ImageUp,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ArrowRight,
  Layers,
} from 'lucide-react';
import {
  DEFAULT_BANKS,
  DEMO_LINKS,
  checkBankLink,
  type BankRecord,
  type CheckResult,
} from './lib/bankShield';
import { ResultReport } from './components/ResultReport';
import { BankDirectoryView } from './components/BankDirectoryView';
import { HistoryView } from './components/HistoryView';
import { RulesView } from './components/RulesView';
import { BatchScanModal } from './components/BatchScanModal';

const QRScannerModal = lazy(() =>
  import('./components/QRScannerModal').then((module) => ({
    default: module.QRScannerModal,
  })),
);

type ViewKey = 'checker' | 'directory' | 'history' | 'rules';

const HISTORY_KEY = 'bankshield_history_v1';
const BANKS_KEY = 'bankshield_banks_v1';

function findLinks(text: string): string[] {
  const matches = text.match(
    /(?:https?:\/\/|www\.)[^\s<>"']+|(?<![@\w.-])(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"']*)?/gi,
  ) ?? [];
  return [...new Set(matches.map((link) => link.replace(/[),.!?;:]+$/g, '')))];
}

function loadStoredHistory(): CheckResult[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredBanks(): BankRecord[] {
  try {
    const raw = localStorage.getItem(BANKS_KEY);
    if (!raw) return DEFAULT_BANKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_BANKS;
  } catch {
    return DEFAULT_BANKS;
  }
}

export default function App() {
  const [view, setView] = useState<ViewKey>('checker');
  const [banks, setBanks] = useState<BankRecord[]>(loadStoredBanks);
  const [history, setHistory] = useState<CheckResult[]>(loadStoredHistory);
  const [inputUrl, setInputUrl] = useState('');
  const [inputError, setInputError] = useState('');
  const [inputMessage, setInputMessage] = useState('');
  const [screenshotLinks, setScreenshotLinks] = useState<string[]>([]);
  const [readingScreenshot, setReadingScreenshot] = useState(false);
  const [activeResult, setActiveResult] = useState<CheckResult | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const resultAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 100)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(BANKS_KEY, JSON.stringify(banks));
    } catch {
      // Ignore storage quota errors
    }
  }, [banks]);

  const runCheck = (raw: string, scrollToResult = false) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setInputError('Paste a bank URL or domain name to check.');
      inputRef.current?.focus();
      return;
    }
    setInputError('');
    setInputUrl(trimmed);
    const result = checkBankLink(trimmed, banks);
    setActiveResult(result);
    setHistory((prev) => [result, ...prev.filter((item) => item.id !== result.id)].slice(0, 100));
    setView('checker');

    if (scrollToResult) {
      requestAnimationFrame(() => {
        resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    setInputMessage('');
    setScreenshotLinks([]);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCheck(inputUrl, true);
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip && clip.trim()) {
        setInputUrl(clip.trim());
        setInputError('');
        setInputMessage('');
        setScreenshotLinks([]);
        inputRef.current?.focus();
      }
    } catch {
      inputRef.current?.focus();
    }
  };

  const handleQRScan = (contents: string) => {
    const links = findLinks(contents);
    if (links.length === 0) {
      setInputError('This QR code did not contain a recognizable link.');
      setInputMessage('');
      return;
    }
    setInputUrl(links[0]);
    setInputError('');
    setInputMessage(
      links.length === 1
        ? 'QR link added. Review it and select Check Link to validate.'
        : `Found ${links.length} links. Select one below, then choose Check Link to validate.`,
    );
    setScreenshotLinks(links.length > 1 ? links : []);
  };

  const handleScreenshot = async (file?: File) => {
    if (!file) return;
    setInputError('');
    setInputMessage('');
    setScreenshotLinks([]);
    if (!file.type.startsWith('image/')) {
      setInputError('Choose an image file containing a WhatsApp screenshot.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setInputError('Choose an image smaller than 15 MB.');
      return;
    }

    setReadingScreenshot(true);
    setInputMessage('Reading screenshot on this device. The first OCR run may take a little longer.');
    let worker: Awaited<ReturnType<(typeof import('tesseract.js'))['createWorker']>> | undefined;
    try {
      const { createWorker } = await import('tesseract.js');
      worker = await createWorker('eng');
      const { data } = await worker.recognize(file);
      const links = findLinks(data.text);
      setScreenshotLinks(links);
      if (links.length === 0) {
        setInputMessage('');
        setInputError('No recognizable link was found in that screenshot. Try a clearer image.');
      } else {
        setInputUrl(links[0]);
        setInputMessage(
          links.length === 1
            ? 'Link found in screenshot. Review it and select Check Link to validate.'
            : `Found ${links.length} links. Select one below, then choose Check Link to validate.`,
        );
      }
    } catch {
      setInputMessage('');
      setInputError('Could not read the screenshot. Try another image.');
    } finally {
      if (worker) await worker.terminate();
      setReadingScreenshot(false);
      if (screenshotInputRef.current) screenshotInputRef.current.value = '';
    }
  };

  const handleReset = () => {
    setInputUrl('');
    setInputError('');
    setInputMessage('');
    setScreenshotLinks([]);
    setActiveResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => inputRef.current?.focus(), 120);
  };

  const handleScanBatch = (urls: string[]): CheckResult[] => {
    const scanned = urls.map((u) => checkBankLink(u, banks));
    setHistory((prev) => [...scanned, ...prev].slice(0, 100));
    return scanned;
  };

  const handleAddBank = (bank: BankRecord) => {
    setBanks((prev) => [...prev, bank]);
  };

  const handleRemoveBank = (domain: string) => {
    setBanks((prev) => prev.filter((b) => b.domain !== domain));
  };

  const handleResetBanks = () => {
    setBanks(DEFAULT_BANKS);
  };

  const navItems: { key: ViewKey; label: string }[] = [
    { key: 'checker', label: 'Link Checker' },
    { key: 'directory', label: 'Bank Directory' },
    { key: 'history', label: 'Scan History' },
    { key: 'rules', label: 'Detection Rules' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA] text-[#0B1E3A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E1E6EF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('checker')}
            className="font-display text-lg font-bold tracking-tight text-[#0B1E3A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            BankShield
          </button>

          {/* Zone 2: 4 single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = view === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setView(item.key)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-[#0B1E3A] font-semibold' : 'text-slate-600 hover:text-[#0B1E3A]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#0B1E3A]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setBatchOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1E3A] rounded-lg hover:bg-[#132C52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              Batch Check
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Bar (non-sticky so sticky chrome stays minimal) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden bg-white border-b border-[#E1E6EF] overflow-x-auto"
      >
        <div className="flex items-center gap-1 px-4 py-2 min-w-max">
          {navItems.map((item) => {
            const active = view === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setView(item.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1E3A] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1E3A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 w-full">
        {view === 'checker' && (
          <>
            {/* Institutional Navy Scanner Band */}
            <section className="bg-[#0B1E3A] text-white border-b border-[#132C52]">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
                <div className="max-w-3xl space-y-3 mb-8">
                  <div className="text-xs font-medium text-slate-300 tracking-wide">
                    BankShield CS04 · Early Warning System for Lookalike Bank Domains
                  </div>
                  <h1 className="text-3xl sm:text-4xl md:text-[42px] font-bold leading-[1.12] tracking-tight text-white [text-wrap:balance]">
                    Check any banking link before you click
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                    Paste a suspicious SMS, email, or web link to compare it against {banks.length} verified official bank domains using Levenshtein spelling distance and phishing heuristics.
                  </p>
                </div>

                <form onSubmit={handleFormSubmit} className="max-w-4xl">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search
                        className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <label htmlFor="link-input" className="sr-only">
                        Bank link or domain to verify
                      </label>
                      <input
                        ref={inputRef}
                        id="link-input"
                        type="text"
                        value={inputUrl}
                        onChange={(e) => {
                          setInputUrl(e.target.value);
                          setInputMessage('');
                          setScreenshotLinks([]);
                          if (inputError) setInputError('');
                        }}
                        placeholder="Paste link here — e.g. sbi-bannk.com or hdfcbank-login-secure.xyz"
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full h-13 pl-12 pr-20 bg-white text-[#0B1E3A] placeholder:text-slate-400 font-mono text-sm rounded-lg border border-transparent focus:border-slate-300 focus:outline-none"
                      />
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        {inputUrl ? (
                          <button
                            type="button"
                            onClick={() => {
                              setInputUrl('');
                              setInputMessage('');
                              setScreenshotLinks([]);
                              inputRef.current?.focus();
                            }}
                            aria-label="Clear input"
                            className="p-1.5 text-slate-400 hover:text-[#0B1E3A] rounded transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handlePaste}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-[#0B1E3A] hover:bg-slate-100 rounded transition-colors cursor-pointer"
                          >
                            <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                            Paste
                          </button>
                        )}
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="h-13 px-7 bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Check Link
                    </button>
                  </div>

                  {inputError && (
                    <p className="mt-2 text-xs font-medium text-red-300">{inputError}</p>
                  )}
                  {inputMessage && (
                    <p className="mt-2 text-xs font-medium text-slate-300" role="status">
                      {inputMessage}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setQrScannerOpen(true)}
                      disabled={readingScreenshot}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-500/60 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-white/10"
                    >
                      <QrCode className="h-4 w-4" aria-hidden="true" />
                      Scan QR code
                    </button>
                    <button
                      type="button"
                      onClick={() => screenshotInputRef.current?.click()}
                      disabled={readingScreenshot}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-500/60 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-white/10 disabled:cursor-wait disabled:opacity-60"
                    >
                      <ImageUp className="h-4 w-4" aria-hidden="true" />
                      {readingScreenshot ? 'Reading screenshot…' : 'Upload WhatsApp screenshot'}
                    </button>
                    <input
                      ref={screenshotInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      aria-label="Choose a WhatsApp screenshot"
                      onChange={(event) => void handleScreenshot(event.target.files?.[0])}
                    />
                  </div>
                  {screenshotLinks.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-2" aria-label="Links found in screenshot">
                      {screenshotLinks.map((link) => (
                        <button
                          key={link}
                          type="button"
                          onClick={() => setInputUrl(link)}
                          className={`max-w-full truncate rounded-md border px-2 py-1 font-mono text-xs ${
                            inputUrl === link
                              ? 'border-sky-300 bg-sky-300/15 text-sky-100'
                              : 'border-slate-500/60 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          {link}
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="mt-2 text-xs text-slate-400">
                    Screenshots are processed on this device. OCR language data may download the first time.
                  </p>
                </form>
              </div>
            </section>

            {/* Results & Demo Showcase */}
            <div
              ref={resultAnchorRef}
              className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10 scroll-mt-20"
            >
              {activeResult && (
                <ResultReport
                  result={activeResult}
                  onReset={handleReset}
                  onRecheck={(url) => runCheck(url, true)}
                />
              )}

              {/* Demo Test Suite Table */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-[#0B1E3A]">
                      {activeResult ? 'Try Another Demo Case' : 'Sample Links to Test Instantly'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Click any row to run the full BankShield verification and inspect the character-by-character comparison.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('directory')}
                    className="text-xs font-medium text-[#1F4073] hover:text-[#0B1E3A] inline-flex items-center gap-1 self-start sm:self-auto cursor-pointer"
                  >
                    View all {banks.length} official banks
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="bg-white border border-[#E1E6EF] rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E1E6EF] bg-[#F8FAFC] text-xs font-medium text-slate-500">
                          <th className="py-3 px-6">Sample Link</th>
                          <th className="py-3 px-4">Expected Outcome</th>
                          <th className="py-3 px-4">Pattern Tested</th>
                          <th className="py-3 px-6 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E1E6EF] text-sm">
                        {DEMO_LINKS.map((demo) => {
                          const isReal = demo.category === 'Real';
                          const isSuspicious = demo.category === 'Suspicious';
                          return (
                            <tr
                              key={demo.url}
                              onClick={() => runCheck(demo.url, true)}
                              className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                            >
                              <td className="py-3 px-6 font-mono text-xs font-medium text-[#0B1E3A] whitespace-nowrap">
                                {demo.url}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                    isReal
                                      ? 'text-emerald-700'
                                      : isSuspicious
                                        ? 'text-amber-700'
                                        : 'text-red-700'
                                  }`}
                                >
                                  {isReal ? (
                                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : isSuspicious ? (
                                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : (
                                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                  {demo.category}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600">
                                {demo.note}
                              </td>
                              <td className="py-3 px-6 text-right whitespace-nowrap">
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4073]">
                                  Scan
                                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}

        {view === 'directory' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <BankDirectoryView
              banks={banks}
              onTestLink={(url) => runCheck(url, true)}
              onAddBank={handleAddBank}
              onRemoveBank={handleRemoveBank}
              onResetBanks={handleResetBanks}
            />
          </div>
        )}

        {view === 'history' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <HistoryView
              history={history}
              onSelectResult={(res) => {
                setActiveResult(res);
                setInputUrl(res.rawInput);
                setView('checker');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onClearHistory={() => setHistory([])}
              onGoToScanner={() => setView('checker')}
            />
          </div>
        )}

        {view === 'rules' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <RulesView />
          </div>
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-[#E1E6EF] bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <div>
            BankShield CS04 · Early warning system for lookalike bank domains. Always verify banking URLs directly with your bank.
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setView('directory')}
              className="hover:text-[#0B1E3A] transition-colors cursor-pointer"
            >
              Bank Directory
            </button>
            <button
              type="button"
              onClick={() => setView('rules')}
              className="hover:text-[#0B1E3A] transition-colors cursor-pointer"
            >
              Detection Rules
            </button>
          </div>
        </div>
      </footer>

      {/* Batch Check Modal */}
      <BatchScanModal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        onScanBatch={handleScanBatch}
        onInspectResult={(res) => {
          setActiveResult(res);
          setInputUrl(res.rawInput);
          setView('checker');
          requestAnimationFrame(() => {
            resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }}
      />
      {qrScannerOpen && (
        <Suspense fallback={<p className="sr-only">Loading QR scanner…</p>}>
          <QRScannerModal
            onClose={() => setQrScannerOpen(false)}
            onScan={handleQRScan}
          />
        </Suspense>
      )}
    </div>
  );
}
