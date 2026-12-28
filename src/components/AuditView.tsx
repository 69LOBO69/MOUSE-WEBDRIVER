import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { VERIFIED_BUG_AUDIT } from '../data/db40Spec';
import { getTranslations } from '../data/i18n';
import type { BugCategory, Language } from '../types/driver';

type AuditViewProps = {
  language: Language;
};

const CATEGORIES: Array<'All' | BugCategory> = [
  'All',
  'Lighting',
  'Macros',
  'Protocol',
  'Localization',
  'Crash & Assets',
];

export function AuditView({ language }: AuditViewProps) {
  const t = getTranslations(language);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | BugCategory>('All');
  const [onlyUserReported, setOnlyUserReported] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VERIFIED_BUG_AUDIT.filter((item) => {
      if (onlyUserReported && !item.userReported) return false;
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.originalBehavior.toLowerCase().includes(q) ||
        item.evidenceSnippet.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [query, category, onlyUserReported]);

  const counts = useMemo(() => {
    return {
      total: VERIFIED_BUG_AUDIT.length,
      critical: VERIFIED_BUG_AUDIT.filter((b) => b.severity === 'Critical').length,
      high: VERIFIED_BUG_AUDIT.filter((b) => b.severity === 'High').length,
      reported: VERIFIED_BUG_AUDIT.filter((b) => b.userReported).length,
    };
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t.audit.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl">
          {t.audit.description}
        </p>
      </div>

      {/* Clean summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-4 border-y border-zinc-200 dark:border-white/8">
        <div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Confirmed Bugs</div>
          <div className="mt-1 font-mono text-2xl font-bold text-zinc-900 dark:text-zinc-50 tabular-nums">
            {counts.total}
          </div>
        </div>
        <div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Critical</div>
          <div className="mt-1 font-mono text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums">
            {counts.critical}
          </div>
        </div>
        <div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">High Severity</div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {counts.high}
          </div>
        </div>
        <div>
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Fixed in Rebuild</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {counts.total}
          </div>
        </div>
      </div>

      {/* Search & filter controls */}
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
          />
          <input
            type="search"
            aria-label="Search audit findings"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bugs, symbols, or files..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/10 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-zinc-900 text-white dark:bg-amber-500 dark:text-zinc-950'
                  : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900 dark:bg-white/5 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOnlyUserReported((v) => !v)}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              onlyUserReported
                ? 'border-amber-500 text-amber-600 dark:text-amber-300 bg-amber-500/12'
                : 'border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            {t.audit.filterUser} ({counts.reported})
          </button>
        </div>
      </div>

      {/* Findings List (unboxed hairline rows, clean unboxed metadata) */}
      <div className="bg-white dark:bg-[#14171C] border border-zinc-200 dark:border-white/8 rounded-2xl divide-y divide-zinc-200 dark:divide-white/8">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No matching bugs found. Try clearing your filter.
          </div>
        ) : (
          filtered.map((bug) => (
            <article key={bug.id} className="p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                  {bug.id}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    bug.severity === 'Critical'
                      ? 'font-semibold text-red-600 dark:text-red-400'
                      : bug.severity === 'High'
                      ? 'font-semibold text-amber-600 dark:text-amber-400'
                      : 'text-zinc-600 dark:text-zinc-300'
                  }
                >
                  {bug.severity}
                </span>
                <span aria-hidden="true">·</span>
                <span>{bug.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] break-all">{bug.sourceLocation}</span>
                {bug.userReported && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-600 dark:text-amber-400 font-medium">
                      Matches your report
                    </span>
                  </>
                )}
              </div>

              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {bug.title}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                <div className="space-y-1">
                  <div className="font-semibold text-zinc-500 dark:text-zinc-400">
                    {t.audit.original}
                  </div>
                  <p className="text-zinc-700 dark:text-zinc-300">{bug.originalBehavior}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {t.audit.fixed}
                  </div>
                  <p className="text-zinc-700 dark:text-zinc-300">{bug.fixedBehavior}</p>
                </div>
              </div>

              <pre className="font-mono text-[11px] p-3 rounded-lg bg-zinc-100 dark:bg-[#0D0F12] text-zinc-800 dark:text-amber-300 overflow-x-auto whitespace-pre-wrap break-words">
                {bug.evidenceSnippet}
              </pre>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
