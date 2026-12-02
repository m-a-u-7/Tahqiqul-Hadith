import { Moon, Sun } from 'lucide-react';

export type AppPage = 'home' | 'result' | 'history' | 'terminology' | 'about';

interface HeaderProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const NAV_ITEMS: Array<{ id: Exclude<AppPage, 'result'>; label: string }> = [
  { id: 'home', label: 'যাচাই করুন' },
  { id: 'history', label: 'ইতিহাস' },
  { id: 'terminology', label: 'পরিভাষা ও মূলনীতি' },
  { id: 'about', label: 'পরিচিতি' },
];

export function Header({ activePage, onNavigate, isDark, onToggleTheme }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E5DFD3] bg-[#FBF9F5]/95 backdrop-blur-sm dark:border-[#2C2925] dark:bg-[#121110]/95">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5F2EB] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#115E46]"
        >
          তাহকীকুল হাদিস
        </button>

        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isCurrent =
              activePage === item.id || (item.id === 'home' && activePage === 'result');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors underline-offset-4 ${
                  isCurrent
                    ? 'text-[#115E46] underline dark:text-[#34D399]'
                    : 'text-[#57534E] hover:text-[#1C1917] hover:underline dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'লাইট থিম চালু করুন' : 'ডার্ক থিম চালু করুন'}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5DFD3] bg-white px-3.5 text-xs font-medium text-[#1C1917] hover:bg-[#F5F1E8] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#EAE6DF] dark:hover:bg-[#25221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#115E46]"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isDark ? 'দিবা মোড' : 'রাত মোড'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
