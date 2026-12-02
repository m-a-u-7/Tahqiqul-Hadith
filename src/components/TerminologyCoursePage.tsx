import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Search,
  XCircle,
} from 'lucide-react';
import { TERMINOLOGY_COURSE_MODULES } from '../data/terminologyCourse';

const COURSE_PROGRESS_KEY = 'rijal_checker_course_progress_v1';

interface TerminologyCoursePageProps {
  onGoToSearch: () => void;
}

export function TerminologyCoursePage({ onGoToSearch }: TerminologyCoursePageProps) {
  const [activeModuleId, setActiveModuleId] = useState<string>(TERMINOLOGY_COURSE_MODULES[0].id);
  const [searchTerm, setSearchTerm] = useState('');
  const [completedModules, setCompletedModules] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(COURSE_PROGRESS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      localStorage.setItem(COURSE_PROGRESS_KEY, JSON.stringify(completedModules));
    } catch {
      // Ignore storage failures
    }
  }, [completedModules]);

  const activeIndex = TERMINOLOGY_COURSE_MODULES.findIndex((m) => m.id === activeModuleId);
  const activeModule = TERMINOLOGY_COURSE_MODULES[activeIndex] ?? TERMINOLOGY_COURSE_MODULES[0];

  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{
      moduleId: string;
      moduleLabel: string;
      termBn: string;
      termAr: string;
      definitionBn: string;
      usageInReportBn: string;
    }> = [];
    for (const mod of TERMINOLOGY_COURSE_MODULES) {
      for (const t of mod.terms) {
        if (
          t.termBn.toLowerCase().includes(q) ||
          t.termAr.toLowerCase().includes(q) ||
          t.definitionBn.toLowerCase().includes(q) ||
          t.usageInReportBn.toLowerCase().includes(q)
        ) {
          matches.push({
            moduleId: mod.id,
            moduleLabel: `অধ্যায় ${mod.numberLabel}: ${mod.titleBn}`,
            termBn: t.termBn,
            termAr: t.termAr,
            definitionBn: t.definitionBn,
            usageInReportBn: t.usageInReportBn,
          });
        }
      }
    }
    return matches;
  }, [searchTerm]);

  function toggleModuleComplete(moduleId: string) {
    setCompletedModules((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId]
    );
  }

  function handleSelectAnswer(questionKey: string, optionIdx: number) {
    setSelectedAnswers((prev) => ({ ...prev, [questionKey]: optionIdx }));
  }

  const completedCount = completedModules.length;
  const totalCount = TERMINOLOGY_COURSE_MODULES.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DFD3] pb-6 dark:border-[#2C2925]">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
            মুসতালাহুল হাদিস ও ইলমুর রিজাল
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            হাদিসের পরিভাষা ও আরবি শব্দাবলির সংক্ষিপ্ত কোর্স
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            যাচাই রিপোর্টে ব্যবহৃত প্রতিটি আরবি ও বাংলা পরিভাষার অর্থ, স্তর এবং রিপোর্টে তার ব্যবহার ৬টি সহজ অধ্যায়ে শিখে নিন।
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

      {/* Two-Zone Course Layout */}
      <div className="lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-9 space-y-6 lg:space-y-0">
        {/* Left Sidebar: Progress, Search & Module List */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          {/* Course Progress Card */}
          <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#2C2925] dark:bg-[#1B1917]">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#57534E] dark:text-[#A8A29E]">কোর্স অগ্রগতি</span>
              <span className="font-mono-tabular font-semibold text-[#115E46] dark:text-[#34D399]">
                {completedCount}/{totalCount} অধ্যায় ({progressPercent}%)
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EFEAE0] dark:bg-[#2C2925]">
              <div
                className={`h-full bg-[#115E46] dark:bg-[#10B981] transition-all duration-300 ${
                  (['w-0', 'w-1/6', 'w-2/6', 'w-3/6', 'w-4/6', 'w-5/6', 'w-full'][
                    Math.min(completedCount, 6)
                  ] ?? 'w-0')
                }`}
              />
            </div>

            {/* Term Search */}
            <div className="relative mt-4">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#78716C]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="যেকোনো পরিভাষা বা আরবি খুঁজুন..."
                className="min-h-[38px] w-full rounded-xl border border-[#E5DFD3] bg-[#FBF9F5] pl-9 pr-3 text-xs text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#115E46] focus:outline-none dark:border-[#2C2925] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#34D399]"
              />
            </div>
          </div>

          {/* Module List */}
          <nav
            aria-label="কোর্সের অধ্যায়সমূহ"
            className="rounded-2xl border border-[#E5DFD3] bg-white p-3 dark:border-[#2C2925] dark:bg-[#1B1917]"
          >
            <p className="px-2.5 pb-2 text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
              অধ্যায় তালিকা
            </p>
            <ul className="space-y-1">
              {TERMINOLOGY_COURSE_MODULES.map((mod) => {
                const isSelected = !searchTerm.trim() && mod.id === activeModule.id;
                const isDone = completedModules.includes(mod.id);
                return (
                  <li key={mod.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setActiveModuleId(mod.id);
                      }}
                      className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#115E46]/[0.08] text-[#115E46] dark:bg-[#34D399]/[0.12] dark:text-[#34D399]'
                          : 'text-[#44403C] hover:bg-[#FBF9F5] dark:text-[#D6D3CD] dark:hover:bg-[#221F1C]'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {isDone ? (
                          <CheckCircle2
                            className="h-4 w-4 text-[#115E46] dark:text-[#34D399]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle className="h-4 w-4 text-[#A8A29E]" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold leading-snug">
                          {mod.numberLabel}. {mod.titleBn}
                        </span>
                        <span
                          dir="rtl"
                          lang="ar"
                          className="mt-0.5 block font-arabic text-sm text-[#78716C] dark:text-[#A8A29E]"
                        >
                          {mod.titleAr}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        {/* Right Canvas: Search Results OR Active Module Lesson */}
        <div className="min-w-0">
          {searchTerm.trim() ? (
            <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4 dark:border-[#2C2925]">
                <h2 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                  খোঁজার ফলাফল ({searchResults.length}টি)
                </h2>
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="text-xs font-medium text-[#115E46] hover:underline dark:text-[#34D399] cursor-pointer"
                >
                  অনুসন্ধান মুছুন
                </button>
              </div>

              {searchResults.length === 0 ? (
                <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                  &ldquo;{searchTerm}&rdquo; অনুযায়ী কোনো পরিভাষা পাওয়া যায়নি। অন্য বাংলা বা আরবি শব্দ দিয়ে খুঁজুন।
                </p>
              ) : (
                <div className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                  {searchResults.map((item, idx) => (
                    <div key={`${item.termBn}-${idx}`} className="py-5 first:pt-1 last:pb-0 space-y-2">
                      <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">{item.moduleLabel}</p>
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <h3 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                          {item.termBn}
                        </h3>
                        <span dir="rtl" lang="ar" className="font-arabic text-xl text-[#115E46] dark:text-[#34D399]">
                          {item.termAr}
                        </span>
                      </div>
                      <p className="max-w-3xl text-sm sm:text-base leading-[1.75] text-[#292524] dark:text-[#E7E5E4]">
                        {item.definitionBn}
                      </p>
                      <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                        <span className="font-semibold">রিপোর্টে ব্যবহার: </span>
                        {item.usageInReportBn}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-7">
              {/* Module Terms Lesson */}
              <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-6">
                <div className="border-b border-[#EFEAE0] pb-5 dark:border-[#2C2925]">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <span className="text-xs font-semibold text-[#115E46] dark:text-[#34D399]">
                      অধ্যায় {activeModule.numberLabel} / {totalCount}
                    </span>
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-xl text-[#57534E] dark:text-[#A8A29E]"
                    >
                      {activeModule.titleAr}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    {activeModule.titleBn}
                  </h2>
                  <p className="mt-2 max-w-3xl text-sm sm:text-base leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                    {activeModule.summaryBn}
                  </p>
                </div>

                <div className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                  {activeModule.terms.map((term, idx) => (
                    <div key={term.termBn} className="py-5 first:pt-1 last:pb-0 space-y-2.5">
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

                      <div className="rounded-xl bg-[#FBF9F5] px-4 py-2.5 text-xs leading-relaxed text-[#57534E] dark:bg-[#141311] dark:text-[#A8A29E]">
                        <span className="font-semibold text-[#115E46] dark:text-[#34D399]">
                          রিপোর্টে যেখানে দেখবেন:{' '}
                        </span>
                        {term.usageInReportBn}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Module Quiz */}
              <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-6">
                <div className="flex items-center gap-2 border-b border-[#EFEAE0] pb-4 dark:border-[#2C2925]">
                  <BookOpenCheck className="h-5 w-5 text-[#115E46] dark:text-[#34D399]" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                      অধ্যায় অনুশীলন (নিজেকে যাচাই করুন)
                    </h3>
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                      সঠিক উত্তরটি বেছে নিয়ে তাৎক্ষণিক ব্যাখ্যা দেখুন
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  {activeModule.quiz.map((q, qIdx) => {
                    const qKey = `${activeModule.id}-${qIdx}`;
                    const picked = selectedAnswers[qKey];
                    const hasPicked = typeof picked === 'number';
                    const isCorrect = picked === q.correctIndex;

                    return (
                      <div key={qKey} className="space-y-3">
                        <p className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                          <span className="font-mono-tabular text-[#115E46] dark:text-[#34D399] mr-2">
                            প্রশ্ন {qIdx + 1}:
                          </span>
                          {q.questionBn}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {q.options.map((opt, optIdx) => {
                            const isThisPicked = picked === optIdx;
                            const isThisCorrect = optIdx === q.correctIndex;
                            let btnClass =
                              'border-[#E5DFD3] bg-[#FBF9F5] text-[#1C1917] hover:bg-[#EFEAE0] dark:border-[#2C2925] dark:bg-[#141311] dark:text-[#EAE6DF] dark:hover:bg-[#221F1C]';

                            if (hasPicked) {
                              if (isThisCorrect) {
                                btnClass =
                                  'border-[#115E46]/40 bg-[#115E46]/[0.09] text-[#115E46] font-semibold dark:border-[#34D399]/40 dark:bg-[#34D399]/[0.12] dark:text-[#6EE7B7]';
                              } else if (isThisPicked) {
                                btnClass =
                                  'border-[#991B1B]/40 bg-[#991B1B]/[0.09] text-[#991B1B] dark:border-[#F87171]/40 dark:bg-[#F87171]/[0.12] dark:text-[#FCA5A5]';
                              }
                            }

                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleSelectAnswer(qKey, optIdx)}
                                className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${btnClass}`}
                              >
                                <span>{opt}</span>
                                {hasPicked && isThisCorrect && (
                                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                )}
                                {hasPicked && isThisPicked && !isThisCorrect && (
                                  <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {hasPicked && (
                          <p
                            className={`text-xs sm:text-sm leading-relaxed ${
                              isCorrect
                                ? 'text-[#115E46] dark:text-[#6EE7B7]'
                                : 'text-[#991B1B] dark:text-[#FCA5A5]'
                            }`}
                          >
                            {isCorrect ? 'সঠিক উত্তর! ' : 'সঠিক নয় — '}
                            {q.explanationBn}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Module Footer Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-5 dark:border-[#2C2925]">
                  <button
                    type="button"
                    onClick={() => toggleModuleComplete(activeModule.id)}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      completedModules.includes(activeModule.id)
                        ? 'border-[#115E46]/30 bg-[#115E46]/[0.09] text-[#115E46] dark:border-[#34D399]/30 dark:bg-[#34D399]/[0.12] dark:text-[#6EE7B7]'
                        : 'border-[#E5DFD3] bg-[#FBF9F5] text-[#1C1917] hover:bg-[#EFEAE0] dark:border-[#2C2925] dark:bg-[#141311] dark:text-[#EAE6DF] dark:hover:bg-[#221F1C]'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {completedModules.includes(activeModule.id)
                        ? 'অধ্যায়টি সম্পন্ন হয়েছে'
                        : 'অধ্যায় সম্পন্ন চিহ্নিত করুন'}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    {activeIndex > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveModuleId(TERMINOLOGY_COURSE_MODULES[activeIndex - 1].id)
                        }
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E5DFD3] bg-white px-3.5 text-xs font-medium text-[#57534E] hover:bg-[#FBF9F5] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#D6D3CD] dark:hover:bg-[#221F1C] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>পূর্ববর্তী</span>
                      </button>
                    )}

                    {activeIndex < TERMINOLOGY_COURSE_MODULES.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!completedModules.includes(activeModule.id)) {
                            toggleModuleComplete(activeModule.id);
                          }
                          setActiveModuleId(TERMINOLOGY_COURSE_MODULES[activeIndex + 1].id);
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#115E46] px-4 text-xs font-medium text-white hover:bg-[#0D4A37] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>পরবর্তী অধ্যায়</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
