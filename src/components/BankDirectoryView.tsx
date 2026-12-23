import { useState, type FormEvent } from 'react';
import { Search, Plus, Trash2, RotateCcw, ArrowRight } from 'lucide-react';
import { type BankRecord, extractDomainInfo, generateLookalike } from '../lib/bankShield';

interface BankDirectoryViewProps {
  banks: BankRecord[];
  onTestLink: (url: string) => void;
  onAddBank: (bank: BankRecord) => void;
  onRemoveBank: (domain: string) => void;
  onResetBanks: () => void;
}

export function BankDirectoryView({
  banks,
  onTestLink,
  onAddBank,
  onRemoveBank,
  onResetBanks,
}: BankDirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [formError, setFormError] = useState('');

  const filtered = banks.filter((b) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      b.shortName.toLowerCase().includes(q) ||
      b.domain.toLowerCase().includes(q)
    );
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanName = newName.trim();
    const { domain } = extractDomainInfo(newDomain);
    if (!cleanName || !domain || !domain.includes('.')) {
      setFormError('Enter a bank name and a valid domain such as canarabank.com.');
      return;
    }
    if (banks.some((b) => b.domain.toLowerCase() === domain)) {
      setFormError(`${domain} is already registered in the directory.`);
      return;
    }
    onAddBank({
      domain,
      name: cleanName,
      shortName: cleanName,
      isDefault: false,
      commonLure: 'Custom registered domain protected by BankShield rules',
    });
    setNewName('');
    setNewDomain('');
  };

  const hasCustomBanks = banks.some((b) => !b.isDefault);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0B1E3A]">
            Official Bank Directory
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verified domains trusted by BankShield CS04. Test any official URL or simulate a lookalike phishing domain.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search banks or domains"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E1E6EF] rounded-lg w-60 focus:border-[#1F4073] focus:outline-none"
            />
          </div>
          {hasCustomBanks && (
            <button
              type="button"
              onClick={onResetBanks}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-[#E1E6EF] rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Defaults
            </button>
          )}
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white border border-[#E1E6EF] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E1E6EF] bg-[#F8FAFC] text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Bank Name</th>
                <th className="py-3 px-4">Official Domain</th>
                <th className="py-3 px-4">Common Phishing Lure</th>
                <th className="py-3 px-6 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E6EF] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-slate-500 text-sm">
                    No registered banks match “{query}”.
                  </td>
                </tr>
              ) : (
                filtered.map((bank) => {
                  const fakeExample = generateLookalike(bank);
                  return (
                    <tr key={bank.domain} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <div className="font-semibold text-[#0B1E3A]">{bank.shortName}</div>
                        <div className="text-xs text-slate-500">
                          {bank.name}
                          {!bank.isDefault && ' · Custom'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-medium text-emerald-800 whitespace-nowrap">
                        {bank.domain}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-sm">
                        {bank.commonLure}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onTestLink(bank.domain)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4073] hover:text-[#0B1E3A] transition-colors cursor-pointer"
                          >
                            Test Official
                          </button>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <button
                            type="button"
                            onClick={() => onTestLink(fakeExample)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-900 transition-colors cursor-pointer"
                          >
                            Simulate Spoof
                            <ArrowRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                          {!bank.isDefault && (
                            <button
                              type="button"
                              onClick={() => onRemoveBank(bank.domain)}
                              title={`Remove ${bank.domain}`}
                              className="p-1.5 text-slate-400 hover:text-red-700 transition-colors cursor-pointer"
                              aria-label={`Remove ${bank.domain}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Custom Official Bank */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E1E6EF] rounded-xl p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-[#0B1E3A]">
            Add a Custom Official Bank Domain
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Protect additional banks or regional credit unions in this browser. Custom entries persist locally.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-start">
          <div>
            <label htmlFor="bank-name" className="sr-only">
              Bank name
            </label>
            <input
              id="bank-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Bank name (e.g. Canara Bank)"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E1E6EF] rounded-lg focus:border-[#1F4073] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="bank-domain" className="sr-only">
              Official domain
            </label>
            <input
              id="bank-domain"
              type="text"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="Official domain (e.g. canarabank.com)"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-[#E1E6EF] rounded-lg focus:border-[#1F4073] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[#0B1E3A] rounded-lg hover:bg-[#132C52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Bank
          </button>
        </div>

        {formError && (
          <p className="text-xs text-red-700 font-medium">{formError}</p>
        )}
      </form>
    </div>
  );
}
