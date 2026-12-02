import { useMemo, useState } from 'react';
import { ArrowRight, History, Search, Trash2, X } from 'lucide-react';
import type { HistoryEntry } from '../types/hadith';

interface HistoryPageProps {
  history: HistoryEntry[];
  onSelectEntry: (entry: HistoryEntry) => void;
  onRemoveEntry: (id: string) => void;
  onClearHistory: () => void;
  onGoToSearch: () => void;
}

type HistoryFilter = 'all' | 'authentic' | 'weak' | 'fabricated';

function classifyHistoryGrade(entry: HistoryEntry): Exclude<HistoryFilter, 'all'> {
  const code = (entry.result.ruling?.gradeCode || '').toLowerCase();
  const label = (entry.result.ruling?.labelBn || '').toLowerCase();
  if (
    code.includes('mawdu') ||
    code === 'unverified' ||
    label.includes('জাল') ||
    label.includes('মাওযু') ||
    label.includes('বানোয়াট')
  ) {
    return 'fabricated';
  }
  if (
    code.includes('daif') ||
    code.includes('weak') ||
    code.includes('disputed') ||
    label.includes('যয়ীফ') ||
    label.includes('বিতর্কিত')
  ) {
    return 'weak';
  }
  return 'authentic';
}

function getGradeTextColor(entry: HistoryEntry): string {
  const bucket = classifyHistoryGrade(entry);
  if (bucket === 'authentic') return 'text-[#115E46] dark:text-[#34D399]';
  if (bucket === 'weak') return 'text-[#9A6B25] dark:text-[#FBBF24]';
  return 'text-[#991B1B] dark:text-[#F87171]';
}

function formatDateTimeBn(iso: string): string {
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function HistoryPage({
  history,
  onSelectEntry,
  onRemoveEntry,
  onClearHistory,
  onGoToSearch,
}: HistoryPageProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredHistory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return history.filter((entry) => {
      if (filter !== 'all' && classifyHistoryGrade(entry) !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.query.toLowerCase().includes(q) ||
        (entry.result.primaryBookBn || '').toLowerCase().includes(q) ||
        (entry.result.ruling?.labelBn || '').toLowerCase().includes(q)
      );
    });
  }, [history, filter, searchTerm]);

  return (
    <section className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-6 dark:border-[#2C2925]">
        <div>
          <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
            সংরক্ষিত যাচাই তালিকা
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            ইতিহাস ({history.length}টি)
          </h1>
          <p className="mt-1.5 text-sm text-[#57534E] dark:text-[#A8A29E]">
            যেকোনো যাচাইকৃত হাদিসে ক্লিক করলে স্বতন্ত্র ফলাফল পেজে পূর্ণাঙ্গ রিপোর্ট খুলবে।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGoToSearch}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#115E46] px-4 text-xs font-medium text-white hover:bg-[#0D4A37] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>নতুন হাদিস যাচাই</span>
          </button>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 text-xs font-medium text-[#57534E] hover:text-[#991B1B] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#A8A29E] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>সব ইতিহাস মুছুন</span>
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-8 sm:p-10 text-center space-y-4 dark:border-[#2C2925] dark:bg-[#1B1917]">
          <History className="mx-auto h-7 w-7 text-[#78716C] dark:text-[#A8A29E]" aria-hidden="true" />
          <div className="space-y-1.5">
            <h2 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
              এখনো কোনো ইতিহাস সংরক্ষিত নেই
            </h2>
            <p className="mx-auto max-w-md text-sm text-[#57534E] dark:text-[#A8A29E]">
              আপনি কোনো হাদিস, অনুবাদ বা কিতাবের রেফারেন্স যাচাই করলে সেটি স্বয়ংক্রিয়ভাবে এখানে সংরক্ষিত থাকবে।
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSearch}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#115E46] px-5 text-sm font-medium text-white hover:bg-[#0D4A37] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>হাদিস যাচাই শুরু করুন</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div
              role="group"
              aria-label="ইতিহাস শ্রেণি ফিল্টার"
              className="inline-flex flex-wrap items-center rounded-lg bg-[#EFEAE0] p-1 dark:bg-[#1B1917]"
            >
              {[
                { key: 'all' as const, label: 'সবগুলো' },
                { key: 'authentic' as const, label: 'সহীহ ও হাসান' },
                { key: 'weak' as const, label: 'যয়ীফ ও বিতর্কিত' },
                { key: 'fabricated' as const, label: 'জাল ও অপ্রমাণিত' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.key
                      ? 'bg-white text-[#1C1917] shadow-2xs dark:bg-[#2A2622] dark:text-[#F5F2EB]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {history.length >= 2 && (
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#78716C]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ইতিহাস খুঁজুন..."
                  className="min-h-[38px] w-full rounded-xl border border-[#E5DFD3] bg-white pl-9 pr-3 text-xs text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#115E46] focus:outline-none dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#EAE6DF] dark:focus:border-[#34D399]"
                />
              </div>
            )}
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-6 text-sm text-[#57534E] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#A8A29E]">
              নির্বাচিত ফিল্টারে কোনো যাচাইকৃত হাদিস পাওয়া যায়নি।
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAE0] rounded-2xl border border-[#E5DFD3] bg-white dark:divide-[#2C2925] dark:border-[#2C2925] dark:bg-[#1B1917]">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-[#FBF9F5] dark:hover:bg-[#221F1C] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectEntry(item)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm sm:text-base font-medium text-[#1C1917] dark:text-[#F5F2EB]">
                        {item.query}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#78716C] dark:text-[#A8A29E]">
                        <span className={`font-semibold ${getGradeTextColor(item)}`}>
                          {item.result.ruling?.labelBn || 'যাচাইকৃত'}
                        </span>
                        {item.result.primaryBookBn && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.result.primaryBookBn}</span>
                          </>
                        )}
                        {item.timestamp && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{formatDateTimeBn(item.timestamp)}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#78716C] dark:text-[#A8A29E]" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveEntry(item.id)}
                    aria-label="এই ইতিহাসটি মুছুন"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#78716C] hover:bg-[#EFEAE0] hover:text-[#991B1B] dark:text-[#A8A29E] dark:hover:bg-[#2A2622] dark:hover:text-[#F87171] transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
