import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Eraser,
  History,
  Loader2,
  Search,
} from 'lucide-react';
import { AboutPage } from './components/AboutPage';
import { Header, NAV_ITEMS, type AppPage } from './components/Header';
import { HistoryPage } from './components/HistoryPage';
import { TerminologyDictionaryPage } from './components/TerminologyDictionaryPage';
import { VerificationReport } from './components/VerificationReport';
import type { HadithVerificationResult, HistoryEntry } from './types/hadith';
import { parseApiJsonResponse } from './utils/safeFetchJson';

const HISTORY_STORAGE_KEY = 'rijal_checker_history_v1';
const THEME_STORAGE_KEY = 'rijal_checker_theme_v1';

function parseHashPage(hasResult: boolean): AppPage {
  const hash = window.location.hash.replace('#', '').trim();
  if (hash === 'history' || hash === 'terminology' || hash === 'about') {
    return hash;
  }
  if (hash === 'result' && hasResult) {
    return 'result';
  }
  return 'home';
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HadithVerificationResult | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as HistoryEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [activePage, setActivePage] = useState<AppPage>(() => parseHashPage(false));
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultRef = useRef<HadithVerificationResult | null>(result);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage failures
    }
  }, [history]);

  useEffect(() => {
    function handleHashChange() {
      setActivePage(parseHashPage(Boolean(resultRef.current)));
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function navigateTo(page: AppPage, options?: { focusInput?: boolean }) {
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.location.hash = page;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (options?.focusInput && page === 'home') {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 120);
    }
  }

  async function runVerification(inputQuery: string) {
    const trimmed = inputQuery.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 70000);

    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
        signal: controller.signal,
      });

      const data = await parseApiJsonResponse<HadithVerificationResult>(response);

      resultRef.current = data;
      setResult(data);

      const newEntry: HistoryEntry = {
        id: `${Date.now()}`,
        query: trimmed,
        timestamp: new Date().toISOString(),
        result: data,
      };
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.query !== trimmed);
        return [newEntry, ...filtered].slice(0, 20);
      });

      navigateTo('result');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('যাচাই করতে নির্ধারিত সময়ের বেশি লেগেছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runVerification(query);
  }

  function handleHistorySelect(entry: HistoryEntry) {
    setQuery(entry.query);
    resultRef.current = entry.result;
    setResult(entry.result);
    setError(null);
    navigateTo('result');
  }

  function handleRemoveHistoryEntry(id: string) {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }

  function handleClearHistory() {
    setHistory([]);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917] dark:bg-[#121110] dark:text-[#EAE6DF]">
      <Header
        activePage={activePage}
        onNavigate={(p) => navigateTo(p)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      {/* Non-sticky Mobile Page Switcher */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="flex md:hidden items-center gap-5 overflow-x-auto border-b border-[#E5DFD3] bg-[#FBF9F5] px-4 py-2.5 text-xs font-medium dark:border-[#2C2925] dark:bg-[#121110]"
      >
        {NAV_ITEMS.map((item) => {
          const isCurrent =
            activePage === item.id || (item.id === 'home' && activePage === 'result');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              aria-current={isCurrent ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 cursor-pointer underline-offset-4 ${
                isCurrent
                  ? 'text-[#115E46] underline font-semibold dark:text-[#34D399]'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <main className="flex-1">
        {/* 1. HOMEPAGE / SEARCH PAGE */}
        {activePage === 'home' && (
          <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-20">
            <div className="mx-auto max-w-3xl text-center space-y-4">
              <p className="text-xs font-medium tracking-wide text-[#57534E] dark:text-[#A8A29E]">
                <span>ইলমুর রিজাল</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>সনদ ও মতন বিশ্লেষণ</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>তাখরীজ ও ব্যাখ্যা</span>
              </p>

              <h1 className="font-display text-balance text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.22] tracking-tight text-[#1C1917] dark:text-[#F5F2EB]">
                হাদিস ও সনদের প্রামাণিকতা যাচাই
              </h1>

              <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                যেকোনো আরবি হাদিস, বাংলা বা ইংরেজি অনুবাদ কিংবা কিতাবের রেফারেন্স দিন। যাচাই শেষে স্বতন্ত্র রিপোর্ট পেজে সনদ, রাবী পরম্পরা, তাখরীজ, মতভেদ ও বিস্তারিত ব্যাখ্যা দেখুন।
              </p>
            </div>

            {/* Primary Search Form */}
            <form
              onSubmit={handleSubmit}
              className="mx-auto mt-9 max-w-3xl rounded-2xl border border-[#E5DFD3] bg-white p-4 sm:p-5 shadow-xs dark:border-[#2C2925] dark:bg-[#1B1917]"
            >
              <label htmlFor="hadith-input" className="sr-only">
                হাদিস, অনুবাদ অথবা রেফারেন্স লিখুন
              </label>
              <textarea
                ref={textareaRef}
                id="hadith-input"
                rows={4}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    void runVerification(query);
                  }
                }}
                placeholder="এখানে হাদিসের আরবি মূল পাঠ, বাংলা/ইংরেজি অনুবাদ, অথবা কিতাবের রেফারেন্স (যেমন: সহীহ বুখারী ১, সুনানে তিরমিযী ২৬৪১) লিখুন..."
                className="w-full resize-y bg-transparent text-base leading-relaxed text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none dark:text-[#F5F2EB] dark:placeholder:text-[#78716C]"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-4 dark:border-[#2C2925]">
                <span className="text-xs text-[#78716C] dark:text-[#A8A29E]">
                  Ctrl + Enter চেপেও সরাসরি যাচাই করতে পারেন
                </span>

                <div className="flex items-center gap-2.5">
                  {query.trim().length > 0 && !loading && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setError(null);
                        textareaRef.current?.focus();
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium text-[#57534E] hover:bg-[#F5F1E8] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#25221E] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>মুছুন</span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={loading || !query.trim()}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#115E46] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0D4A37] disabled:opacity-50 dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E46]"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>যাচাই চলছে...</span>
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4" aria-hidden="true" />
                        <span>যাচাই করুন</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Quick Return to Last Result */}
            {result && !loading && (
              <div className="mx-auto mt-4 max-w-3xl flex justify-end">
                <button
                  type="button"
                  onClick={() => navigateTo('result')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#115E46] hover:underline dark:text-[#34D399] cursor-pointer"
                >
                  <span>সর্বশেষ যাচাইকৃত রিপোর্ট দেখুন</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Loading Progress Feedback */}
            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="mx-auto mt-6 max-w-3xl rounded-2xl border border-[#E5DFD3] bg-white p-6 text-center dark:border-[#2C2925] dark:bg-[#1B1917]"
              >
                <p className="text-sm font-medium text-[#1C1917] dark:text-[#F5F2EB]">
                  প্রামাণ্য হাদিস গ্রন্থ ও রিজাল শাস্ত্র থেকে সনদ, তাখরীজ, মতভেদ এবং ব্যাখ্যা সংকলন করা হচ্ছে...
                </p>
                <p className="mt-1 text-xs text-[#78716C] dark:text-[#A8A29E]">
                  তৈরি হলেই আপনাকে পূর্ণাঙ্গ ফলাফল পেজে নিয়ে যাওয়া হবে।
                </p>
              </div>
            )}

            {/* Error Banner */}
            {error && !loading && (
              <div
                role="alert"
                className="mx-auto mt-6 max-w-3xl rounded-2xl border border-[#991B1B]/30 bg-[#991B1B]/[0.05] p-5 text-sm text-[#991B1B] dark:border-[#F87171]/30 dark:bg-[#F87171]/[0.06] dark:text-[#FCA5A5]"
              >
                {error}
              </div>
            )}

            {/* Quiet 3-Column Feature Guide & Quick Page Links */}
            <div className="mx-auto mt-14 max-w-4xl border-t border-[#E5DFD3] pt-10 dark:border-[#2C2925]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                <div>
                  <p className="font-mono-tabular text-xs font-semibold text-[#115E46] dark:text-[#34D399]">
                    ০১
                  </p>
                  <h2 className="mt-1.5 font-display text-base font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    মান, উপ-মান ও অবস্থান
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                    সহীহ লিযাতিহি থেকে মাওযু—উপ-স্তরসহ হাদিসটি গ্রহণযোগ্য, শর্তসাপেক্ষ নাকি বর্জনীয় তা স্পষ্টভাবে জানুন।
                  </p>
                </div>

                <div>
                  <p className="font-mono-tabular text-xs font-semibold text-[#115E46] dark:text-[#34D399]">
                    ০২
                  </p>
                  <h2 className="mt-1.5 font-display text-base font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    পূর্ণ রাবী সনদ ও তাখরীজ
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                    আরবি সনদ, মুখ্য সনদসমূহ, প্রতিটি রাবীর জারহ-তাদীল এবং সবগুলো প্রামাণ্য কিতাবের রেফারেন্স দেখুন।
                  </p>
                </div>

                <div>
                  <p className="font-mono-tabular text-xs font-semibold text-[#115E46] dark:text-[#34D399]">
                    ০৩
                  </p>
                  <h2 className="mt-1.5 font-display text-base font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    ব্যাখ্যা ও সহীহ বিকল্প
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                    গভীর ব্যাখ্যা ও শিক্ষার পাশাপাশি যয়ীফ বা জাল বর্ণনার ক্ষেত্রে প্রামাণ্য সহীহ/হাসান বিকল্প হাদিস পান।
                  </p>
                </div>
              </div>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-4 border-t border-[#EFEAE0] pt-6 text-xs dark:border-[#2C2925]">
                <button
                  type="button"
                  onClick={() => navigateTo('terminology')}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#E5DFD3] bg-white px-4 font-medium text-[#1C1917] hover:bg-[#F5F1E8] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#EAE6DF] dark:hover:bg-[#25221E] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#115E46] dark:text-[#34D399]" aria-hidden="true" />
                  <span>হাদিসের পরিভাষা ও মূলনীতি জানুন</span>
                </button>

                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => navigateTo('history')}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-[#E5DFD3] bg-white px-4 font-medium text-[#1C1917] hover:bg-[#F5F1E8] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#EAE6DF] dark:hover:bg-[#25221E] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5 text-[#115E46] dark:text-[#34D399]" aria-hidden="true" />
                    <span>পূর্বের যাচাই ইতিহাস ({history.length})</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* 2. DEDICATED VERIFICATION RESULT PAGE */}
        {activePage === 'result' && result && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-7">
            {/* Result Page Top Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] pb-5 dark:border-[#2C2925]">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo('home', { focusInput: true })}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5DFD3] bg-white px-4 text-xs font-semibold text-[#1C1917] hover:bg-[#F5F1E8] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#EAE6DF] dark:hover:bg-[#25221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>নতুন হাদিস যাচাই</span>
                </button>

                <p className="hidden sm:block truncate max-w-md text-xs text-[#78716C] dark:text-[#A8A29E]">
                  অনুসন্ধান: <span className="text-[#1C1917] dark:text-[#EAE6DF]">{result.queryText}</span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('terminology')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#57534E] hover:bg-[#EFEAE0] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#1B1917] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>পরিভাষা ও মূলনীতি</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('history')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#57534E] hover:bg-[#EFEAE0] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#1B1917] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ইতিহাস</span>
                </button>
              </div>
            </div>

            <VerificationReport result={result} />
          </div>
        )}

        {/* 3. HISTORY PAGE */}
        {activePage === 'history' && (
          <HistoryPage
            history={history}
            onSelectEntry={handleHistorySelect}
            onRemoveEntry={handleRemoveHistoryEntry}
            onClearHistory={handleClearHistory}
            onGoToSearch={() => navigateTo('home', { focusInput: true })}
          />
        )}

        {/* 4. TERMINOLOGY OF HADITH DICTIONARY & RULES PAGE */}
        {activePage === 'terminology' && (
          <TerminologyDictionaryPage onGoToSearch={() => navigateTo('home', { focusInput: true })} />
        )}

        {/* 5. ABOUT PAGE */}
        {activePage === 'about' && (
          <AboutPage
            onGoToSearch={() => navigateTo('home', { focusInput: true })}
            onGoToCourse={() => navigateTo('terminology')}
          />
        )}
      </main>

      <footer className="border-t border-[#E5DFD3] dark:border-[#2C2925]">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-6 text-xs text-[#78716C] dark:text-[#A8A29E]">
          <p>তাহকীকুল হাদিস (Tahqiqul Hadith) · হাদিস, সনদ, রাবী বিশ্লেষণ ও পরিভাষা অভিধান</p>
          <div className="flex flex-wrap items-center gap-4">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className="hover:text-[#1C1917] dark:hover:text-[#F5F2EB] hover:underline underline-offset-4 transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
