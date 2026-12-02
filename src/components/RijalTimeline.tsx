import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import type { NarratorGradeCode, RijalNarrator } from '../types/hadith';

interface RijalTimelineProps {
  chain: RijalNarrator[];
}

function getNarratorGradeStyle(code: NarratorGradeCode | string): {
  textClass: string;
  nodeClass: string;
  Icon: typeof CheckCircle2;
} {
  const normalized = (code || '').toLowerCase().trim();
  if (normalized.includes('sahabi') || normalized.includes('thiqah') || normalized.includes('siqah')) {
    return {
      textClass: 'text-[#115E46] dark:text-[#34D399]',
      nodeClass:
        'border-[#115E46]/40 bg-[#115E46]/10 text-[#115E46] dark:border-[#34D399]/40 dark:bg-[#34D399]/10 dark:text-[#34D399]',
      Icon: CheckCircle2,
    };
  }
  if (normalized.includes('saduq')) {
    return {
      textClass: 'text-[#0F766E] dark:text-[#5EEAD4]',
      nodeClass:
        'border-[#0F766E]/40 bg-[#0F766E]/10 text-[#0F766E] dark:border-[#5EEAD4]/40 dark:bg-[#5EEAD4]/10 dark:text-[#5EEAD4]',
      Icon: CheckCircle2,
    };
  }
  if (normalized.includes('daif') || normalized.includes('weak') || normalized.includes('layyin')) {
    return {
      textClass: 'text-[#9A6B25] dark:text-[#FBBF24]',
      nodeClass:
        'border-[#9A6B25]/40 bg-[#9A6B25]/10 text-[#9A6B25] dark:border-[#FBBF24]/40 dark:bg-[#FBBF24]/10 dark:text-[#FBBF24]',
      Icon: AlertTriangle,
    };
  }
  if (
    normalized.includes('matruk') ||
    normalized.includes('kadhdhab') ||
    normalized.includes('kazzab') ||
    normalized.includes('wadda')
  ) {
    return {
      textClass: 'text-[#991B1B] dark:text-[#F87171]',
      nodeClass:
        'border-[#991B1B]/40 bg-[#991B1B]/10 text-[#991B1B] dark:border-[#F87171]/40 dark:bg-[#F87171]/10 dark:text-[#F87171]',
      Icon: ShieldAlert,
    };
  }
  return {
    textClass: 'text-[#57534E] dark:text-[#A8A29E]',
    nodeClass:
      'border-[#78716C]/40 bg-[#78716C]/10 text-[#57534E] dark:border-[#A8A29E]/30 dark:bg-[#A8A29E]/10 dark:text-[#A8A29E]',
    Icon: HelpCircle,
  };
}

export function RijalTimeline({ chain }: RijalTimelineProps) {
  if (!chain || chain.length === 0) {
    return (
      <div className="rounded-xl border border-[#E5DFD3] bg-[#F5F1E8]/60 p-6 text-sm text-[#57534E] dark:border-[#2C2925] dark:bg-[#181614] dark:text-[#A8A29E]">
        এই বক্তব্যের জন্য কোনো সংযুক্ত বা প্রামাণ্য রাবী পরম্পরা (সনদ) পাওয়া যায়নি।
      </div>
    );
  }

  return (
    <ol className="relative space-y-0">
      {chain.map((narrator, idx) => {
        const isLast = idx === chain.length - 1;
        const { textClass, nodeClass, Icon } = getNarratorGradeStyle(narrator.gradeCode);

        return (
          <li
            key={`${narrator.stepOrder}-${narrator.nameBn}-${idx}`}
            className="relative flex gap-4 sm:gap-5 pb-6 last:pb-0"
          >
            {!isLast && (
              <span
                aria-hidden="true"
                className="absolute left-4 top-9 bottom-0 w-px bg-[#DFD8CA] dark:bg-[#2F2B26]"
              />
            )}

            <div
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono-tabular text-xs font-semibold ${nodeClass}`}
            >
              {narrator.stepOrder || idx + 1}
            </div>

            <div
              className={`min-w-0 flex-1 pt-0.5 ${
                !isLast ? 'pb-6 border-b border-[#EFEAE0] dark:border-[#2C2925]' : ''
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <h4 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    {narrator.nameBn}
                  </h4>
                  {narrator.nameAr && (
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-xl text-[#57534E] dark:text-[#A8A29E]"
                    >
                      {narrator.nameAr}
                    </span>
                  )}
                </div>

                <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${textClass}`}>
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{narrator.gradeBn}</span>
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#78716C] dark:text-[#A8A29E]">
                {narrator.tabaqahBn && <span>{narrator.tabaqahBn}</span>}
                {narrator.roleOrIdentityBn && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{narrator.roleOrIdentityBn}</span>
                  </>
                )}
                {narrator.deathYearHijri && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">ওফাত: {narrator.deathYearHijri}</span>
                  </>
                )}
              </div>

              {narrator.scholarEvaluationBn && (
                <p className="mt-2.5 text-sm leading-[1.75] text-[#292524] dark:text-[#E7E5E4]">
                  {narrator.scholarEvaluationBn}
                </p>
              )}

              {narrator.connectionNoteBn && (
                <p className="mt-2 text-xs leading-relaxed text-[#78716C] dark:text-[#A8A29E]">
                  <span className="font-medium text-[#57534E] dark:text-[#D6D3CD]">সনদ সংযোগ: </span>
                  {narrator.connectionNoteBn}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
