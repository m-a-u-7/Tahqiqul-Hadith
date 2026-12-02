import { useMemo, useState } from 'react';
import { BookOpenText, Scale, Search, X } from 'lucide-react';
import {
  HADITH_CORE_RULES,
  TERMINOLOGY_DICTIONARY,
  type DictionaryTerm,
  type HadithRule,
} from '../data/terminologyDictionary';

interface TerminologyDictionaryPageProps {
  onGoToSearch: () => void;
}

type ViewMode = 'all' | 'dictionary' | 'rules';

export function TerminologyDictionaryPage({ onGoToSearch }: TerminologyDictionaryPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const totalTermsCount = useMemo(
    () => TERMINOLOGY_DICTIONARY.reduce((acc, cat) => acc + cat.terms.length, 0),
    []
  );

  const visibleCategories = useMemo(() => {
    if (viewMode === 'rules') return [];
    if (selectedCategoryId === 'all') return TERMINOLOGY_DICTIONARY;
    return TERMINOLOGY_DICTIONARY.filter((cat) => cat.id === selectedCategoryId);
  }, [viewMode, selectedCategoryId]);

  const showRulesSection = viewMode === 'all' || viewMode === 'rules';

  const searchMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return null;

    const termMatches: Array<DictionaryTerm & { categoryTitleBn: string; numberLabel: string }> = [];
    for (const cat of TERMINOLOGY_DICTIONARY) {
      for (const term of cat.terms) {
        const haystack =
          `${term.termBn} ${term.termAr} ${term.definitionBn} ${term.ruleOrImplicationBn} ${term.usageInReportBn}`.toLowerCase();
        if (haystack.includes(q)) {
          termMatches.push({
            ...term,
            categoryTitleBn: cat.titleBn,
            numberLabel: cat.numberLabel,
          });
        }
      }
    }

    const ruleMatches: HadithRule[] = HADITH_CORE_RULES.filter((rule) => {
      const haystack =
        `${rule.titleBn} ${rule.titleAr} ${rule.verdictSummaryBn} ${rule.pointsBn.join(' ')} ${rule.practicalNoteBn}`.toLowerCase();
      return haystack.includes(q);
    });

    return { termMatches, ruleMatches };
  }, [searchTerm]);

  function handleSelectCategory(categoryId: string) {
    setSearchTerm('');
    setViewMode('dictionary');
    setSelectedCategoryId(categoryId);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-6 dark:border-[#2C2925]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
            মুসতালাহুল হাদিস ও ইলমুর রিজাল
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            হাদিসের পরিভাষা অভিধান ও মূলনীতি
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            তাহকীক রিপোর্টে ব্যবহৃত প্রতিটি আরবি ও বাংলা পরিভাষার সহজ সংজ্ঞা এবং সহীহ-যয়ীফ নির্ণয় ও আমলযোগ্যতার মৌলিক নিয়মাবলি একনজরে জেনে নিন।
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToSearch}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#115E46] px-4 text-xs font-medium text-white hover:bg-[#0D4A37] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span>হাদিস যাচাইয়ে ফিরুন</span>
        </button>
      </div>

      {/* Top Search & Mode Toolbar */}
      <div className="rounded-2xl border border-[#E5DFD3] bg-white p-4 sm:p-5 dark:border-[#2C2925] dark:bg-[#1B1917]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-xl">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78716C]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="পরিভাষা, আরবি শব্দ (যেমন: شاذ, মুরসাল) বা মূলনীতি খুঁজুন..."
              className="min-h-[42px] w-full rounded-xl border border-[#E5DFD3] bg-[#FBF9F5] pl-10 pr-9 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#115E46] focus:outline-none dark:border-[#2C2925] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#34D399]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="অনুসন্ধান মুছুন"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#78716C] hover:bg-[#EFEAE0] hover:text-[#1C1917] dark:hover:bg-[#25221E] dark:hover:text-[#F5F2EB] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Mode Segmented Buttons */}
          <div
            role="tablist"
            aria-label="প্রদর্শন মোড"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#FBF9F5] p-1 border border-[#EFEAE0] dark:bg-[#141311] dark:border-[#2C2925]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'all' && !searchTerm}
              onClick={() => {
                setSearchTerm('');
                setViewMode('all');
                setSelectedCategoryId('all');
              }}
              className={`min-h-[36px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'all' && !searchTerm
                  ? 'bg-white text-[#115E46] shadow-xs dark:bg-[#1B1917] dark:text-[#34D399]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
              }`}
            >
              সবগুলো ({totalTermsCount + HADITH_CORE_RULES.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'dictionary' && !searchTerm}
              onClick={() => {
                setSearchTerm('');
                setViewMode('dictionary');
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'dictionary' && !searchTerm
                  ? 'bg-white text-[#115E46] shadow-xs dark:bg-[#1B1917] dark:text-[#34D399]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>অভিধান ({totalTermsCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'rules' && !searchTerm}
              onClick={() => {
                setSearchTerm('');
                setViewMode('rules');
                setSelectedCategoryId('all');
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'rules' && !searchTerm
                  ? 'bg-white text-[#115E46] shadow-xs dark:bg-[#1B1917] dark:text-[#34D399]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
              }`}
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>মূলনীতি ও রুলস ({HADITH_CORE_RULES.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Column Reference Grid */}
      <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-9 space-y-6 lg:space-y-0">
        {/* Left Reference Index Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          <nav
            aria-label="অভিধান ও মূলনীতির বিভাগসমূহ"
            className="rounded-2xl border border-[#E5DFD3] bg-white p-3.5 dark:border-[#2C2925] dark:bg-[#1B1917]"
          >
            <div className="flex items-center justify-between px-2 pb-2.5 text-xs text-[#78716C] dark:text-[#A8A29E]">
              <span className="font-medium">বিষয়ভিত্তিক সূচি</span>
              <span className="font-mono-tabular">{totalTermsCount}টি শব্দ</span>
            </div>

            <ul className="space-y-1">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setViewMode('all');
                    setSelectedCategoryId('all');
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                    !searchTerm && viewMode === 'all' && selectedCategoryId === 'all'
                      ? 'bg-[#115E46]/[0.08] text-[#115E46] dark:bg-[#34D399]/[0.12] dark:text-[#34D399]'
                      : 'text-[#44403C] hover:bg-[#FBF9F5] dark:text-[#D6D3CD] dark:hover:bg-[#221F1C]'
                  }`}
                >
                  <span>সকল বিভাগ ও মূলনীতি</span>
                  <span className="font-mono-tabular text-[11px] opacity-80">
                    {totalTermsCount + HADITH_CORE_RULES.length}
                  </span>
                </button>
              </li>

              {TERMINOLOGY_DICTIONARY.map((cat) => {
                const isSelected =
                  !searchTerm && viewMode === 'dictionary' && selectedCategoryId === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#115E46]/[0.08] text-[#115E46] dark:bg-[#34D399]/[0.12] dark:text-[#34D399]'
                          : 'text-[#44403C] hover:bg-[#FBF9F5] dark:text-[#D6D3CD] dark:hover:bg-[#221F1C]'
                      }`}
                    >
                      <span className="min-w-0 flex-1 text-xs font-medium leading-snug">
                        <span className="font-mono-tabular mr-1.5 opacity-75">
                          {cat.numberLabel}.
                        </span>
                        {cat.titleBn}
                      </span>
                      <span className="font-mono-tabular shrink-0 text-[11px] text-[#78716C] dark:text-[#A8A29E] pt-0.5">
                        {cat.terms.length}
                      </span>
                    </button>
                  </li>
                );
              })}

              <li className="pt-2 mt-2 border-t border-[#EFEAE0] dark:border-[#2C2925]">
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setViewMode('rules');
                    setSelectedCategoryId('all');
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                    !searchTerm && viewMode === 'rules'
                      ? 'bg-[#115E46]/[0.08] text-[#115E46] dark:bg-[#34D399]/[0.12] dark:text-[#34D399]'
                      : 'text-[#44403C] hover:bg-[#FBF9F5] dark:text-[#D6D3CD] dark:hover:bg-[#221F1C]'
                  }`}
                >
                  <span>উসূলে হাদিস ও মূলনীতি</span>
                  <span className="font-mono-tabular text-[11px] opacity-80">
                    {HADITH_CORE_RULES.length}
                  </span>
                </button>
              </li>
            </ul>
          </nav>
        </aside>

        {/* Right Reference Content Canvas */}
        <div className="min-w-0 space-y-8">
          {searchMatches ? (
            <div className="space-y-7">
              {/* Term Search Results */}
              <section className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4 dark:border-[#2C2925]">
                  <h2 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    অভিধান ও মূলনীতি অনুসন্ধান ({searchMatches.termMatches.length + searchMatches.ruleMatches.length}টি)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="text-xs font-medium text-[#115E46] hover:underline dark:text-[#34D399] cursor-pointer"
                  >
                    সবগুলো দেখুন
                  </button>
                </div>

                {searchMatches.termMatches.length === 0 && searchMatches.ruleMatches.length === 0 ? (
                  <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                    &ldquo;{searchTerm}&rdquo; অনুযায়ী কোনো পরিভাষা বা মূলনীতি পাওয়া যায়নি। অন্য বাংলা বা আরবি শব্দ দিয়ে খুঁজুন।
                  </p>
                ) : (
                  <div className="space-y-8">
                    {searchMatches.termMatches.length > 0 && (
                      <div className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                        {searchMatches.termMatches.map((term) => (
                          <div key={term.id} className="py-5 first:pt-1 last:pb-0 space-y-2.5">
                            <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                              {term.numberLabel}. {term.categoryTitleBn}
                            </p>
                            <div className="flex flex-wrap items-baseline justify-between gap-3">
                              <h3 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                                {term.termBn}
                              </h3>
                              <span
                                dir="rtl"
                                lang="ar"
                                className="font-arabic text-2xl text-[#115E46] dark:text-[#34D399]"
                              >
                                {term.termAr}
                              </span>
                            </div>
                            <p className="max-w-3xl text-sm sm:text-base leading-[1.8] text-[#292524] dark:text-[#E7E5E4]">
                              {term.definitionBn}
                            </p>
                            <div className="rounded-xl bg-[#FBF9F5] px-4 py-2.5 text-xs leading-relaxed text-[#44403C] dark:bg-[#141311] dark:text-[#D6D3CD] space-y-1">
                              <p>
                                <span className="font-semibold text-[#115E46] dark:text-[#34D399]">
                                  বিধান ও গুরুত্ব:{' '}
                                </span>
                                {term.ruleOrImplicationBn}
                              </p>
                              <p className="text-[#78716C] dark:text-[#A8A29E]">
                                <span className="font-semibold">রিপোর্টে অবস্থান: </span>
                                {term.usageInReportBn}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {searchMatches.ruleMatches.length > 0 && (
                      <div className="space-y-5 border-t border-[#EFEAE0] pt-6 dark:border-[#2C2925]">
                        <h3 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                          সংশ্লিষ্ট মূলনীতি ও রুলস ({searchMatches.ruleMatches.length}টি)
                        </h3>
                        <div className="space-y-6">
                          {searchMatches.ruleMatches.map((rule) => (
                            <RuleEntryBlock key={rule.id} rule={rule} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <>
              {/* Dictionary Categories */}
              {visibleCategories.map((cat) => (
                <section
                  key={cat.id}
                  className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-6"
                >
                  <div className="border-b border-[#EFEAE0] pb-5 dark:border-[#2C2925]">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <span className="font-mono-tabular text-xs font-semibold text-[#115E46] dark:text-[#34D399]">
                        বিভাগ {cat.numberLabel} · {cat.terms.length}টি পরিভাষা
                      </span>
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-xl text-[#57534E] dark:text-[#A8A29E]"
                      >
                        {cat.titleAr}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                      {cat.titleBn}
                    </h2>
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                      {cat.summaryBn}
                    </p>
                  </div>

                  <div className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                    {cat.terms.map((term, idx) => (
                      <div key={term.id} className="py-5 first:pt-1 last:pb-0 space-y-2.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <h3 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                            <span className="font-mono-tabular text-xs font-semibold text-[#115E46] dark:text-[#34D399] mr-2">
                              {idx + 1}.
                            </span>
                            {term.termBn}
                          </h3>
                          <span
                            dir="rtl"
                            lang="ar"
                            className="font-arabic text-2xl text-[#115E46] dark:text-[#34D399]"
                          >
                            {term.termAr}
                          </span>
                        </div>

                        <p className="max-w-3xl text-sm sm:text-base leading-[1.8] text-[#292524] dark:text-[#E7E5E4]">
                          {term.definitionBn}
                        </p>

                        <div className="rounded-xl bg-[#FBF9F5] px-4 py-3 text-xs leading-relaxed text-[#44403C] dark:bg-[#141311] dark:text-[#D6D3CD] space-y-1">
                          <p>
                            <span className="font-semibold text-[#115E46] dark:text-[#34D399]">
                              বিধান ও তাৎপর্য:{' '}
                            </span>
                            {term.ruleOrImplicationBn}
                          </p>
                          <p className="text-[#78716C] dark:text-[#A8A29E]">
                            <span className="font-semibold">রিপোর্টে অবস্থান: </span>
                            {term.usageInReportBn}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              {/* Core Hadith Rules & Grading Principles */}
              {showRulesSection && (
                <section
                  aria-label="উসূলে হাদিস ও মূলনীতিসমূহ"
                  className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-7"
                >
                  <div className="border-b border-[#EFEAE0] pb-5 dark:border-[#2C2925]">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <span className="font-mono-tabular text-xs font-semibold text-[#115E46] dark:text-[#34D399]">
                        উসূলে হাদিসের নিয়মাবলি · {HADITH_CORE_RULES.length}টি মূলনীতি
                      </span>
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-xl text-[#57534E] dark:text-[#A8A29E]"
                      >
                        قواعد أصول الحديث
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                      হাদিস গ্রহণ ও মান নির্ণয়ের মৌলিক মূলনীতি
                    </h2>
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                      মুহাদ্দিসগণ কোন কোন নিয়মের ওপর ভিত্তি করে হাদিসকে সহীহ, হাসান, যয়ীফ বা মাওযু ঘোষণা করেন এবং কোন স্তরের হাদিস আমল ও দলীল হিসেবে কীভাবে ব্যবহৃত হয়—তা সংক্ষেপে এখানে সংকলিত হয়েছে।
                    </p>
                  </div>

                  <div className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                    {HADITH_CORE_RULES.map((rule) => (
                      <div key={rule.id} className="py-6 first:pt-1 last:pb-0">
                        <RuleEntryBlock rule={rule} />
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function RuleEntryBlock({ rule }: { rule: HadithRule }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
          <span className="font-mono-tabular text-sm text-[#115E46] dark:text-[#34D399] mr-2">
            {rule.numberLabel}.
          </span>
          {rule.titleBn}
        </h3>
        <span dir="rtl" lang="ar" className="font-arabic text-xl text-[#115E46] dark:text-[#34D399]">
          {rule.titleAr}
        </span>
      </div>

      <p className="max-w-3xl text-sm sm:text-base leading-[1.75] text-[#292524] dark:text-[#E7E5E4]">
        {rule.verdictSummaryBn}
      </p>

      <ul className="space-y-2 pt-1">
        {rule.pointsBn.map((point) => (
          <li
            key={point}
            className="max-w-3xl text-sm leading-[1.75] text-[#44403C] dark:text-[#D6D3CD]"
          >
            {point}
          </li>
        ))}
      </ul>

      <div className="rounded-xl bg-[#FBF9F5] px-4 py-3 text-xs leading-relaxed text-[#57534E] dark:bg-[#141311] dark:text-[#A8A29E]">
        <span className="font-semibold text-[#115E46] dark:text-[#34D399]">বাস্তব প্রয়োগ: </span>
        {rule.practicalNoteBn}
      </div>
    </div>
  );
}
