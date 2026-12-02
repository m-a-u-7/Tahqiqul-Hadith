import { useState } from 'react';
import {
  AlertTriangle,
  BookOpenText,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  HelpCircle,
  Loader2,
  Scale,
  Send,
  ShieldAlert,
} from 'lucide-react';
import type { GradeCode, HadithVerificationResult } from '../types/hadith';
import { exportTahqiqPdf } from '../utils/exportTahqiqPdf';
import { RijalTimeline } from './RijalTimeline';

interface VerificationReportProps {
  result: HadithVerificationResult;
}

function getRulingPresentation(code: GradeCode | string, labelBn = '', subGradeBn = '') {
  const normalized = (code || '').toLowerCase().trim();
  const label = (labelBn || '').toLowerCase();
  const sub = (subGradeBn || '').toLowerCase();

  if (
    normalized === 'mawdu' ||
    normalized.includes('mawdu') ||
    label.includes('জাল') ||
    label.includes('মাওযু') ||
    label.includes('বানোয়াট') ||
    sub.includes('মাওযু') ||
    sub.includes('জাল') ||
    sub.includes('জিদ্দান') ||
    sub.includes('মাতরূক')
  ) {
    return {
      containerClass:
        'border-[#991B1B]/30 bg-[#991B1B]/[0.05] dark:border-[#F87171]/25 dark:bg-[#F87171]/[0.05]',
      accentTextClass: 'text-[#991B1B] dark:text-[#F87171]',
      reasonHeading:
        normalized.includes('mawdu') || label.includes('জাল') || label.includes('মাওযু')
          ? 'কেন হাদিসটি জাল (মাওযু) বা ভিত্তিহীন হলো'
          : 'কেন হাদিসটি অত্যন্ত দুর্বল বা বর্জনীয় হলো',
      Icon: ShieldAlert,
    };
  }
  if (
    normalized === 'daif' ||
    normalized === 'weak_chain_authentic_meaning' ||
    normalized === 'disputed' ||
    normalized.includes('daif') ||
    normalized.includes('weak') ||
    label.includes('যয়ীফ') ||
    label.includes('বিতর্কিত')
  ) {
    return {
      containerClass:
        'border-[#9A6B25]/30 bg-[#9A6B25]/[0.05] dark:border-[#FBBF24]/25 dark:bg-[#FBBF24]/[0.05]',
      accentTextClass: 'text-[#9A6B25] dark:text-[#FBBF24]',
      reasonHeading: 'কেন হাদিসটি যয়ীফ বা বিতর্কিত হলো',
      Icon: AlertTriangle,
    };
  }
  if (
    normalized === 'sahih' ||
    normalized === 'hasan' ||
    normalized.includes('sahih') ||
    normalized.includes('hasan') ||
    label.includes('সহীহ') ||
    label.includes('হাসান')
  ) {
    return {
      containerClass:
        'border-[#115E46]/25 bg-[#115E46]/[0.04] dark:border-[#34D399]/25 dark:bg-[#34D399]/[0.05]',
      accentTextClass: 'text-[#115E46] dark:text-[#34D399]',
      reasonHeading: 'কেন হাদিসটি প্রামাণ্য (সনদ ও মানের কারণ)',
      Icon: CheckCircle2,
    };
  }
  return {
    containerClass:
      'border-[#78716C]/30 bg-[#78716C]/[0.05] dark:border-[#A8A29E]/25 dark:bg-[#A8A29E]/[0.05]',
    accentTextClass: 'text-[#57534E] dark:text-[#A8A29E]',
    reasonHeading: 'সনদ ও প্রামাণ্যতার বিশ্লেষণ',
    Icon: HelpCircle,
  };
}

function getClearStanceGuidance(result: HadithVerificationResult): {
  labelBn: string;
  boxClass: string;
  textClass: string;
  Icon: typeof CheckCircle2;
} {
  const code = (result.ruling?.gradeCode || '').toLowerCase().trim();
  const label = (result.ruling?.labelBn || '').toLowerCase();
  const subGrade = (result.subClassification?.subGradeBn || '').toLowerCase();
  const transmission = (result.subClassification?.transmissionTypeBn || '').toLowerCase();

  const isMutawatir =
    transmission.includes('মুতাওয়াতির') ||
    transmission.includes('mutawatir') ||
    subGrade.includes('মুতাওয়াতির');

  const isVeryWeak =
    subGrade.includes('জিদ্দান') ||
    subGrade.includes('মাতরূক') ||
    subGrade.includes('মুনকার') ||
    label.includes('জিদ্দান') ||
    label.includes('মাতরূক') ||
    label.includes('মুনকার');

  if (
    code === 'mawdu' ||
    code.includes('mawdu') ||
    label.includes('জাল') ||
    label.includes('মাওযু') ||
    label.includes('বানোয়াট') ||
    subGrade.includes('মাওযু') ||
    subGrade.includes('জাল')
  ) {
    return {
      labelBn: 'সুস্পষ্ট মিথ্যা ও বানোয়াট — সম্পূর্ণ অগ্রহণযোগ্য ও বর্জনীয় (সতর্ক করা ছাড়া বর্ণনা করা হারাম)',
      boxClass: 'bg-[#991B1B]/[0.09] dark:bg-[#F87171]/[0.12]',
      textClass: 'text-[#991B1B] dark:text-[#FCA5A5]',
      Icon: ShieldAlert,
    };
  }

  if (isVeryWeak) {
    return {
      labelBn: 'অত্যন্ত দুর্বল ও অগ্রহণযোগ্য — দলীল বা আমল কোনো ক্ষেত্রেই গ্রহণযোগ্য নয়',
      boxClass: 'bg-[#991B1B]/[0.09] dark:bg-[#F87171]/[0.12]',
      textClass: 'text-[#991B1B] dark:text-[#FCA5A5]',
      Icon: ShieldAlert,
    };
  }

  if (code === 'weak_chain_authentic_meaning') {
    return {
      labelBn: 'সনদ দুর্বল হলেও মূল অর্থ প্রামাণ্য — সতর্কতাসহ ফাযায়েল ও জানার জন্য নেওয়া যেতে পারে',
      boxClass: 'bg-[#9A6B25]/[0.10] dark:bg-[#FBBF24]/[0.12]',
      textClass: 'text-[#854D0E] dark:text-[#FDE68A]',
      Icon: AlertTriangle,
    };
  }

  if (code === 'daif' || code.includes('daif') || label.includes('যয়ীফ') || label.includes('দুর্বল')) {
    return {
      labelBn: 'দলীল হিসেবে অগ্রহণযোগ্য — তবে কঠোর শর্তসাপেক্ষে ফাযায়েলে আমল ও জানার জন্য নেওয়া যেতে পারে',
      boxClass: 'bg-[#9A6B25]/[0.10] dark:bg-[#FBBF24]/[0.12]',
      textClass: 'text-[#854D0E] dark:text-[#FDE68A]',
      Icon: AlertTriangle,
    };
  }

  if (code === 'disputed' || label.includes('বিতর্কিত') || label.includes('মতভেদ')) {
    return {
      labelBn: 'মান নিয়ে আলেমদের মতভেদ রয়েছে — দলীল হিসেবে গ্রহণের আগে সতর্কতা অবলম্বন জরুরি',
      boxClass: 'bg-[#9A6B25]/[0.10] dark:bg-[#FBBF24]/[0.12]',
      textClass: 'text-[#854D0E] dark:text-[#FDE68A]',
      Icon: AlertTriangle,
    };
  }

  if (isMutawatir && (code === 'sahih' || code.includes('sahih') || label.includes('সহীহ'))) {
    return {
      labelBn: 'সুনিশ্চিত ও অকাট্য প্রামাণ্য — বিশ্বাস করা বাধ্যতামূলক এবং আমল ও দলীল হিসেবে চূড়ান্ত গ্রহণযোগ্য',
      boxClass: 'bg-[#115E46]/[0.10] dark:bg-[#34D399]/[0.12]',
      textClass: 'text-[#0F5132] dark:text-[#6EE7B7]',
      Icon: CheckCircle2,
    };
  }

  if (code === 'sahih' || code.includes('sahih') || label.includes('সহীহ')) {
    return {
      labelBn: 'পূর্ণ গ্রহণযোগ্য ও প্রামাণ্য — বিশ্বাস, শরয়ী দলীল ও আমলের জন্য চূড়ান্তভাবে উপযুক্ত',
      boxClass: 'bg-[#115E46]/[0.09] dark:bg-[#34D399]/[0.12]',
      textClass: 'text-[#115E46] dark:text-[#6EE7B7]',
      Icon: CheckCircle2,
    };
  }

  if (code === 'hasan' || code.includes('hasan') || label.includes('হাসান')) {
    return {
      labelBn: 'গ্রহণযোগ্য ও আমলযোগ্য — শরয়ী দলীল ও আমলের ক্ষেত্রে প্রামাণ্য হিসেবে বিবেচিত',
      boxClass: 'bg-[#0F766E]/[0.09] dark:bg-[#5EEAD4]/[0.12]',
      textClass: 'text-[#0F766E] dark:text-[#5EEAD4]',
      Icon: CheckCircle2,
    };
  }

  return {
    labelBn: 'প্রামাণ্য সনদ পাওয়া যায়নি — নির্ভরযোগ্য দলীল হিসেবে অগ্রহণযোগ্য',
    boxClass: 'bg-[#78716C]/[0.10] dark:bg-[#A8A29E]/[0.12]',
    textClass: 'text-[#57534E] dark:text-[#D6D3CD]',
    Icon: HelpCircle,
  };
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function VerificationReport({ result }: VerificationReportProps) {
  const [copiedFull, setCopiedFull] = useState(false);
  const [copiedArabic, setCopiedArabic] = useState(false);
  const [showArabicIsnad, setShowArabicIsnad] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [followupQuestion, setFollowupQuestion] = useState('');
  const [followupLoading, setFollowupLoading] = useState(false);
  const [followupError, setFollowupError] = useState<string | null>(null);
  const [followupHistory, setFollowupHistory] = useState<
    Array<{ question: string; answer: string }>
  >([]);

  const safeRuling = result.ruling ?? {
    gradeCode: 'unverified' as GradeCode,
    labelBn: 'যাচাইকৃত ফলাফল',
    labelAr: '',
    summaryBn: '',
    isnadStatusBn: 'তথ্য অপ্রতুল',
  };
  const safeHadith = result.hadith ?? {
    arabicMatn: '',
    arabicIsnad: '',
    bengaliTranslation: '',
    narratorSahabi: '',
    topicBn: '',
  };

  const rulingStyle = getRulingPresentation(
    safeRuling.gradeCode,
    safeRuling.labelBn,
    result.subClassification?.subGradeBn
  );
  const RulingIcon = rulingStyle.Icon;
  const clearStance = getClearStanceGuidance(result);
  const StanceIcon = clearStance.Icon;

  const hasSources = Boolean(
    (result.otherBookReferences && result.otherBookReferences.length > 0) ||
      (result.primaryChains && result.primaryChains.length > 0)
  );
  const hasAnalysis = Boolean(
    result.weaknessOrReasonDetailsBn ||
      (result.ilalChecks && result.ilalChecks.length > 0) ||
      (result.muhaddithOpinions && result.muhaddithOpinions.length > 0) ||
      result.scholarlyDisagreementBn ||
      result.clarificationNotesBn
  );
  const hasExplanation = Boolean(
    result.hadithExplanationBn ||
      (result.hadithLessons && result.hadithLessons.length > 0)
  );
  const hasSimilar = Boolean(
    result.similarAuthenticHadith &&
      (result.similarAuthenticHadith.summaryNoteBn ||
        (result.similarAuthenticHadith.items && result.similarAuthenticHadith.items.length > 0))
  );

  const navSections = [
    { id: 'sec-verdict', label: '০১. হুকুম ও শ্রেণিবিন্যাস', show: true },
    {
      id: 'sec-hadith',
      label: '০২. আরবি সনদ ও মতন',
      show: Boolean(safeHadith.arabicIsnad || safeHadith.arabicMatn || safeHadith.bengaliTranslation),
    },
    { id: 'sec-sources', label: '০৩. সূত্র ও মুখ্য সনদ', show: hasSources },
    { id: 'sec-rijal', label: '০৪. রাবী পরম্পরা (রিজাল)', show: true },
    { id: 'sec-analysis', label: '০৫. তাহকীক, ইলল ও মতভেদ', show: hasAnalysis },
    { id: 'sec-explanation', label: '০৬. ব্যাখ্যা ও শিক্ষা', show: hasExplanation },
    { id: 'sec-similar', label: '০৭. অনুরূপ হাদিস ও বিকল্প', show: hasSimilar },
    { id: 'sec-usability', label: '০৮. আমলযোগ্যতা ও প্রশ্ন', show: true },
  ].filter((item) => item.show);

  async function handleCopyReport() {
    const sections: string[] = [
      `হাদিস ও সনদ যাচাই রিপোর্ট (তাহকীকুল হাদিস)`,
      `========================================`,
      `মান: ${safeRuling.labelBn}${safeRuling.labelAr ? ` (${safeRuling.labelAr})` : ''}`,
      `সিদ্ধান্ত ও গ্রহণযোগ্যতা: ${clearStance.labelBn}`,
      result.subClassification?.subGradeBn
        ? `উপ-মান: ${result.subClassification.subGradeBn}${
            result.subClassification.subGradeAr ? ` (${result.subClassification.subGradeAr})` : ''
          }`
        : '',
      result.subClassification?.transmissionTypeBn
        ? `বর্ণনাসংখ্যা ও ধারা: ${result.subClassification.transmissionTypeBn}`
        : '',
      result.subClassification?.attributionTypeBn
        ? `উৎস ও নিসবত: ${result.subClassification.attributionTypeBn}`
        : '',
      result.subClassification?.chainContinuityTypeBn
        ? `সনদ সংযোগের প্রকৃতি: ${result.subClassification.chainContinuityTypeBn}`
        : '',
      `সনদের অবস্থা: ${safeRuling.isnadStatusBn}`,
      result.primaryBookBn ? `মূল কিতাব: ${result.primaryBookBn}` : '',
      safeHadith.narratorSahabi ? `বর্ণনাকারী সাহাবী: ${safeHadith.narratorSahabi}` : '',
      safeHadith.topicBn ? `বিষয়: ${safeHadith.topicBn}` : '',
    ];

    if (safeHadith.arabicIsnad) {
      sections.push(`\nমূল আরবি সনদ:\n${safeHadith.arabicIsnad}`);
    }
    if (safeHadith.arabicMatn) {
      sections.push(`\nমূল আরবি মতন:\n${safeHadith.arabicMatn}`);
    }
    if (safeHadith.bengaliTranslation) {
      sections.push(`\nবাংলা অনুবাদ:\n${safeHadith.bengaliTranslation}`);
    }
    if (safeHadith.englishTranslation) {
      sections.push(`\nEnglish Translation:\n${safeHadith.englishTranslation}`);
    }
    if (safeRuling.summaryBn) {
      sections.push(`\nসারসংক্ষেপ:\n${safeRuling.summaryBn}`);
    }
    if (result.primaryChains?.length) {
      sections.push(
        `\nমুখ্য সনদসমূহ:\n${result.primaryChains
          .map(
            (c) =>
              `- ${c.bookAndNumberBn}: ${c.chainTextBn}${c.noteBn ? ` (${c.noteBn})` : ''}`
          )
          .join('\n')}`
      );
    }
    if (result.rijalChain?.length) {
      sections.push(
        `\nরিজাল পরম্পরা (সনদের প্রতিটি রাবী):\n${result.rijalChain
          .map((r, i) => {
            const parts = [
              `${r.stepOrder || i + 1}. ${r.nameBn}${r.nameAr ? ` (${r.nameAr})` : ''}`,
              `মান: ${r.gradeBn}`,
              r.tabaqahBn ? `তাবাকা: ${r.tabaqahBn}` : '',
              r.roleOrIdentityBn ? `পরিচয়: ${r.roleOrIdentityBn}` : '',
              r.deathYearHijri ? `ওফাত: ${r.deathYearHijri}` : '',
            ]
              .filter(Boolean)
              .join(' · ');
            const evalLine = r.scholarEvaluationBn ? `\n   জারহ-তাদীল: ${r.scholarEvaluationBn}` : '';
            const connLine = r.connectionNoteBn ? `\n   সংযোগ: ${r.connectionNoteBn}` : '';
            return `${parts}${evalLine}${connLine}`;
          })
          .join('\n')}`
      );
    }
    if (result.narratorResearchNotesBn) {
      sections.push(`\nগবেষণামূলক রাবী পর্যালোচনা:\n${result.narratorResearchNotesBn}`);
    }
    if (result.weaknessOrReasonDetailsBn) {
      sections.push(`\n${rulingStyle.reasonHeading}:\n${result.weaknessOrReasonDetailsBn}`);
    }
    if (result.ilalChecks?.length) {
      sections.push(
        `\nইলল (সূক্ষ্ম ত্রুটি) যাচাই:\n${result.ilalChecks
          .map((c) => `- ${c.checkNameBn} [${c.statusBn}]: ${c.detailsBn}`)
          .join('\n')}`
      );
    }
    if (result.muhaddithOpinions?.length) {
      sections.push(
        `\nমুহাদ্দিসগণের রায় ও গ্রেডিং:\n${result.muhaddithOpinions
          .map((op) => `- ${op.scholarBn} (${op.rulingBn}): ${op.detailsBn}`)
          .join('\n')}`
      );
    }
    if (result.scholarlyDisagreementBn) {
      sections.push(`\nমতভেদ ও ইখতিলাফ:\n${result.scholarlyDisagreementBn}`);
    }
    if (result.hadithExplanationBn) {
      sections.push(`\nহাদিসটির ব্যাখ্যা:\n${result.hadithExplanationBn}`);
    }
    if (result.hadithLessons?.length) {
      sections.push(
        `\nশিক্ষণীয় দিকসমূহ:\n${result.hadithLessons
          .map((l, i) => `${i + 1}. ${l.titleBn}: ${l.detailBn}`)
          .join('\n')}`
      );
    }
    if (result.practicalTakeawayBn) {
      sections.push(`\nসারকথা: ${result.practicalTakeawayBn}`);
    }
    if (result.similarAuthenticHadith) {
      const sim = result.similarAuthenticHadith;
      const simLines = [
        `\nঅনুরূপ হাদিস ও সহীহ/হাসান বিকল্প:`,
        sim.summaryNoteBn,
        ...(sim.items || []).map(
          (item, i) =>
            `${i + 1}. ${item.titleBn} (${item.gradeBn} · ${item.referenceBn})${
              item.arabicText ? `\n   আরবি: ${item.arabicText}` : ''
            }\n   অর্থ: ${item.bengaliSummaryBn}`
        ),
      ].filter(Boolean);
      sections.push(simLines.join('\n'));
    }
    if (result.finalUsability) {
      sections.push(
        `\nচূড়ান্ত ফলাফল ও আমলযোগ্যতা:\n- সনদের অবস্থান: ${result.finalUsability.chainGradeBn}\n- ব্যবহারযোগ্যতা: ${result.finalUsability.usabilityStatusBn}\n- বিশেষ টীকা: ${result.finalUsability.specialNoteBn}`
      );
    }
    if (result.otherBookReferences?.length) {
      sections.push(
        `\nহাদিস গ্রন্থে রেফারেন্সসমূহ:\n${result.otherBookReferences
          .map(
            (b) =>
              `- ${b.bookNameBn}${b.chapterOrVolumeBn ? ` (${b.chapterOrVolumeBn})` : ''} · হাদিস ${b.hadithNumber} · মান: ${b.gradeBn}`
          )
          .join('\n')}`
      );
    }
    if (result.clarificationNotesBn) {
      sections.push(`\nঅতিরিক্ত তাখরীজ নোট:\n${result.clarificationNotesBn}`);
    }

    const ok = await copyTextToClipboard(sections.filter(Boolean).join('\n'));
    if (ok) {
      setCopiedFull(true);
      setTimeout(() => setCopiedFull(false), 2200);
    }
  }

  async function handleCopyArabicText() {
    const parts = [
      safeHadith.arabicIsnad ? `সনদ:\n${safeHadith.arabicIsnad}` : '',
      safeHadith.arabicMatn ? `মতন:\n${safeHadith.arabicMatn}` : '',
      safeHadith.bengaliTranslation ? `অনুবাদ:\n${safeHadith.bengaliTranslation}` : '',
      result.primaryBookBn ? `সূত্র: ${result.primaryBookBn} (${safeRuling.labelBn})` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const ok = await copyTextToClipboard(parts);
    if (ok) {
      setCopiedArabic(true);
      setTimeout(() => setCopiedArabic(false), 2200);
    }
  }

  async function handleDownloadPdf() {
    if (pdfLoading) return;
    setPdfLoading(true);
    setPdfError(null);
    try {
      await exportTahqiqPdf(result, clearStance.labelBn);
    } catch (err) {
      setPdfError(
        err instanceof Error && err.message
          ? err.message
          : 'পিডিএফ তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      );
    } finally {
      setPdfLoading(false);
    }
  }

  async function handleFollowupSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = followupQuestion.trim();
    if (!trimmed || followupLoading) return;

    setFollowupLoading(true);
    setFollowupError(null);

    try {
      const res = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          originalQuery: result.queryText,
          contextSummary: `${safeRuling.labelBn} — ${safeRuling.summaryBn} (${result.primaryBookBn || ''})`,
        }),
      });
      const data = (await res.json()) as {
        answerBn?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'উত্তর আনতে সমস্যা হয়েছে।');
      }
      setFollowupHistory((prev) => [
        ...prev,
        {
          question: trimmed,
          answer: data.answerBn || '',
        },
      ]);
      setFollowupQuestion('');
    } catch (err) {
      setFollowupError(err instanceof Error ? err.message : 'ত্রুটি ঘটেছে।');
    } finally {
      setFollowupLoading(false);
    }
  }

  return (
    <article
      className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-10"
      aria-label="হাদিস যাচাইয়ের বিস্তারিত ফলাফল"
    >
      {/* Desktop Sticky Index & Snapshot Rail */}
      <aside className="hidden lg:block lg:sticky lg:top-20 space-y-5">
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#2C2925] dark:bg-[#1B1917]">
          <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">একনজরে সারসংক্ষেপ</p>
          <p className={`mt-1.5 font-display text-lg font-semibold ${rulingStyle.accentTextClass}`}>
            {safeRuling.labelBn}
          </p>
          <p className={`mt-1.5 text-xs font-medium leading-relaxed ${clearStance.textClass}`}>
            {clearStance.labelBn}
          </p>
          {result.subClassification?.subGradeBn && (
            <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              {result.subClassification.subGradeBn}
            </p>
          )}

          <dl className="mt-4 pt-4 border-t border-[#EFEAE0] dark:border-[#2C2925] space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#78716C] dark:text-[#A8A29E]">মোট রাবী</dt>
              <dd className="font-mono-tabular font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                {result.rijalChain?.length ?? 0} জন
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#78716C] dark:text-[#A8A29E]">কিতাব সূত্র</dt>
              <dd className="font-mono-tabular font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                {result.otherBookReferences?.length ?? 0} টি
              </dd>
            </div>
            {result.ilalChecks && result.ilalChecks.length > 0 && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#78716C] dark:text-[#A8A29E]">ইলল যাচাই</dt>
                <dd className="font-mono-tabular font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                  {result.ilalChecks.length} টি
                </dd>
              </div>
            )}
          </dl>

          <button
            type="button"
            onClick={handleCopyReport}
            className="mt-5 flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] dark:border-[#2C2925] dark:bg-[#141311] dark:text-[#EAE6DF] dark:hover:bg-[#25221E] transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedFull ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#115E46] dark:text-[#34D399]" aria-hidden="true" />
                <span>সম্পূর্ণ রিপোর্ট কপি হয়েছে</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>সম্পূর্ণ রিপোর্ট কপি</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={pdfLoading}
            className="mt-2.5 flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl bg-[#115E46] px-3 py-2 text-xs font-medium text-white hover:bg-[#0D4A37] disabled:opacity-60 dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap cursor-pointer"
          >
            {pdfLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>পিডিএফ তৈরি হচ্ছে...</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>তাহকীক ডাউনলোড করুন</span>
              </>
            )}
          </button>
        </div>

        <nav
          aria-label="রিপোর্টের অনুচ্ছেদ সূচিপত্র"
          className="rounded-2xl border border-[#E5DFD3] bg-white p-4 dark:border-[#2C2925] dark:bg-[#1B1917]"
        >
          <p className="px-2 pb-2 text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
            রিপোর্টের সূচিপত্র
          </p>
          <ul className="space-y-0.5 text-xs">
            {navSections.map((sec) => (
              <li key={sec.id}>
                <a
                  href={`#${sec.id}`}
                  className="block rounded-lg px-2.5 py-2 font-medium text-[#44403C] hover:bg-[#FBF9F5] hover:text-[#115E46] dark:text-[#D6D3CD] dark:hover:bg-[#25221E] dark:hover:text-[#34D399] transition-colors truncate"
                >
                  {sec.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      {/* Main Editorial Report Column */}
      <div className="min-w-0 space-y-7">
        {/* Mobile Section Jump Strip (static, non-sticky) */}
        <nav
          aria-label="অনুচ্ছেদ নেভিগেশন"
          className="flex lg:hidden items-center gap-4 overflow-x-auto border-b border-[#E5DFD3] pb-3 text-xs font-medium text-[#57534E] dark:border-[#2C2925] dark:text-[#A8A29E]"
        >
          {navSections.map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className="whitespace-nowrap shrink-0 hover:text-[#115E46] dark:hover:text-[#34D399] transition-colors"
            >
              {sec.label}
            </a>
          ))}
        </nav>

        {/* 1. Verdict & Mustalah Sub-classification Header */}
        <section
          id="sec-verdict"
          className={`scroll-mt-20 rounded-2xl border p-6 sm:p-8 ${rulingStyle.containerClass}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className={`inline-flex items-center gap-2 text-sm font-semibold ${rulingStyle.accentTextClass}`}>
                <RulingIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>০১. হাদিসের মান ও হুকুম</span>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                  {safeRuling.labelBn}
                </h2>
                {safeRuling.labelAr && (
                  <span
                    dir="rtl"
                    lang="ar"
                    className={`font-arabic text-2xl sm:text-3xl font-bold ${rulingStyle.accentTextClass}`}
                  >
                    {safeRuling.labelAr}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5DFD3] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F5F1E8] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#EAE6DF] dark:hover:bg-[#25221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedFull ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#115E46] dark:text-[#34D399]" aria-hidden="true" />
                  <span>কপি হয়েছে</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>সম্পূর্ণ রিপোর্ট কপি</span>
                </>
              )}
            </button>
          </div>

          <div
            className={`mt-4 inline-flex items-start sm:items-center gap-2.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold ${clearStance.boxClass} ${clearStance.textClass}`}
          >
            <StanceIcon className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>{clearStance.labelBn}</span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#57534E] dark:text-[#A8A29E]">
            <span>সনদ: {safeRuling.isnadStatusBn}</span>
            {result.primaryBookBn && (
              <>
                <span aria-hidden="true">·</span>
                <span>কিতাব: {result.primaryBookBn}</span>
              </>
            )}
            {safeHadith.narratorSahabi && (
              <>
                <span aria-hidden="true">·</span>
                <span>বর্ণনাকারী: {safeHadith.narratorSahabi}</span>
              </>
            )}
          </div>

          {safeRuling.summaryBn && (
            <p className="mt-4 max-w-3xl text-base leading-[1.75] text-[#292524] dark:text-[#E7E5E4]">
              {safeRuling.summaryBn}
            </p>
          )}

          {result.subClassification && (
            <div className="mt-6 pt-5 border-t border-black/10 dark:border-white/10 space-y-4">
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div>
                  <dt className="text-xs text-[#78716C] dark:text-[#A8A29E]">সুনির্দিষ্ট উপ-মান</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    <span>{result.subClassification.subGradeBn}</span>
                    {result.subClassification.subGradeAr && (
                      <span
                        dir="rtl"
                        lang="ar"
                        className="block font-arabic text-base font-normal text-[#57534E] dark:text-[#A8A29E]"
                      >
                        {result.subClassification.subGradeAr}
                      </span>
                    )}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-[#78716C] dark:text-[#A8A29E]">বর্ণনাসংখ্যা ও ধারা</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    {result.subClassification.transmissionTypeBn}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-[#78716C] dark:text-[#A8A29E]">উৎস ও নিসবত</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    {result.subClassification.attributionTypeBn}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-[#78716C] dark:text-[#A8A29E]">সনদ সংযোগের প্রকৃতি</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    {result.subClassification.chainContinuityTypeBn}
                  </dd>
                </div>
              </dl>

              {result.subClassification.explanationBn && (
                <p className="text-xs sm:text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                  {result.subClassification.explanationBn}
                </p>
              )}
            </div>
          )}
        </section>

        {/* 2. Arabic Isnad, Matn & Translations */}
        {(safeHadith.arabicIsnad || safeHadith.arabicMatn || safeHadith.bengaliTranslation) && (
          <section
            id="sec-hadith"
            className="scroll-mt-20 rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFEAE0] dark:border-[#2C2925]">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                  ০২. আরবি সনদ, মূল মতন ও অনুবাদ
                </h3>
                {safeHadith.topicBn && (
                  <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#A8A29E]">
                    বিষয়: {safeHadith.topicBn}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {safeHadith.arabicIsnad && (
                  <button
                    type="button"
                    onClick={() => setShowArabicIsnad((prev) => !prev)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E5DFD3] px-3 py-1.5 text-xs font-medium text-[#57534E] hover:bg-[#FBF9F5] hover:text-[#1C1917] dark:border-[#2C2925] dark:text-[#A8A29E] dark:hover:bg-[#25221E] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{showArabicIsnad ? 'সনদ ভাঁজ করুন' : 'আরবি সনদ দেখুন'}</span>
                    {showArabicIsnad ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyArabicText}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] dark:border-[#2C2925] dark:bg-[#141311] dark:text-[#EAE6DF] dark:hover:bg-[#25221E] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedArabic ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#115E46] dark:text-[#34D399]" aria-hidden="true" />
                      <span>কপি হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>আরবি সনদ ও মতন কপি</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {safeHadith.arabicIsnad && showArabicIsnad && (
              <div className="mt-5 rounded-xl bg-[#FBF9F5] p-4 sm:p-5 dark:bg-[#141311]">
                <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E] mb-2">
                  আরবি সনদ (বর্ণনা সূত্র)
                </p>
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-lg sm:text-xl leading-[2.05] text-[#44403C] dark:text-[#D6D3CD]"
                >
                  {safeHadith.arabicIsnad}
                </p>
              </div>
            )}

            {safeHadith.arabicMatn && (
              <div className="mt-5">
                <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E] mb-2">
                  মূল আরবি মতন (হাদিসের পাঠ)
                </p>
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic text-2xl sm:text-[1.75rem] leading-[2.3] text-[#1C1917] dark:text-[#F5F2EB]"
                >
                  {safeHadith.arabicMatn}
                </p>
              </div>
            )}

            {safeHadith.bengaliTranslation && (
              <div className="mt-6 pt-5 border-t border-[#EFEAE0] dark:border-[#2C2925]">
                <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E] mb-2">
                  বাংলা অনুবাদ
                </p>
                <p className="max-w-3xl text-base sm:text-[1.0625rem] leading-[1.85] text-[#292524] dark:text-[#E7E5E4]">
                  {safeHadith.bengaliTranslation}
                </p>
              </div>
            )}

            {safeHadith.englishTranslation && (
              <div className="mt-4 pt-4 border-t border-[#EFEAE0] dark:border-[#2C2925]">
                <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E] mb-1.5">
                  English Translation
                </p>
                <p className="max-w-3xl text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                  {safeHadith.englishTranslation}
                </p>
              </div>
            )}
          </section>
        )}

        {/* 3. Book References & Primary Chains */}
        {hasSources && (
          <section
            id="sec-sources"
            className="scroll-mt-20 rounded-2xl border border-[#E5DFD3] bg-white overflow-hidden dark:border-[#2C2925] dark:bg-[#1B1917]"
          >
            <div className="px-6 py-5 border-b border-[#EFEAE0] dark:border-[#2C2925]">
              <h3 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                ০৩. সূত্র, গ্রন্থপঞ্জি ও মুখ্য সনদসমূহ
              </h3>
              <p className="mt-1 text-xs text-[#78716C] dark:text-[#A8A29E]">
                হাদিসটি যে সকল হাদিসগ্রন্থে বর্ণিত হয়েছে এবং প্রধান সনদ ধারা
              </p>
            </div>

            {result.otherBookReferences && result.otherBookReferences.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#EFEAE0] bg-[#FBF9F5]/70 text-xs text-[#78716C] dark:border-[#2C2925] dark:bg-[#141311]/70 dark:text-[#A8A29E]">
                    <tr>
                      <th className="px-6 py-3 font-medium">হাদিস গ্রন্থ</th>
                      <th className="px-6 py-3 font-medium">অধ্যায় / খণ্ড ও পৃষ্ঠা</th>
                      <th className="px-6 py-3 font-medium">হাদিস নম্বর</th>
                      <th className="px-6 py-3 font-medium">মান</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                    {result.otherBookReferences.map((book, idx) => (
                      <tr
                        key={`${book.bookNameBn}-${idx}`}
                        className="hover:bg-[#FBF9F5]/70 dark:hover:bg-[#221F1C]/60 transition-colors"
                      >
                        <td className="px-6 py-3.5 font-medium text-[#1C1917] dark:text-[#F5F2EB]">
                          {book.bookNameBn}
                        </td>
                        <td className="px-6 py-3.5 text-[#57534E] dark:text-[#A8A29E]">
                          {book.chapterOrVolumeBn || '—'}
                        </td>
                        <td className="px-6 py-3.5 font-mono-tabular text-[#1C1917] dark:text-[#EAE6DF]">
                          {book.hadithNumber || '—'}
                        </td>
                        <td className="px-6 py-3.5 text-[#57534E] dark:text-[#A8A29E]">
                          {book.gradeBn || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {result.primaryChains && result.primaryChains.length > 0 && (
              <div className="p-6 sm:p-8 border-t border-[#EFEAE0] dark:border-[#2C2925] space-y-4">
                <h4 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                  মুখ্য সনদ ধারা
                </h4>
                <div className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                  {result.primaryChains.map((chain, idx) => (
                    <div
                      key={`${chain.bookAndNumberBn}-${idx}`}
                      className="py-4 first:pt-1 last:pb-0"
                    >
                      <p className="text-xs font-semibold text-[#115E46] dark:text-[#34D399]">
                        {chain.bookAndNumberBn}
                      </p>
                      <p className="mt-1.5 text-sm sm:text-base leading-relaxed text-[#1C1917] dark:text-[#F5F2EB]">
                        {chain.chainTextBn}
                      </p>
                      {chain.noteBn && (
                        <p className="mt-1.5 text-xs text-[#78716C] dark:text-[#A8A29E]">
                          {chain.noteBn}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 4. Sanad & Rijal Chain + Narrator Research Note */}
        <section
          id="sec-rijal"
          className="scroll-mt-20 rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-[#EFEAE0] dark:border-[#2C2925]">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                ০৪. সনদ ও রিজাল (রাবীদের জারহ ও তা&apos;দীল)
              </h3>
              <p className="mt-1 text-sm text-[#78716C] dark:text-[#A8A29E]">
                সাহাবী থেকে সংকলক ইমাম পর্যন্ত প্রতিটি বর্ণনাকারীর পরিচয়, হিজরি ওফাত ও রিজাল ইমামদের মন্তব্য
              </p>
            </div>
            {result.rijalChain && result.rijalChain.length > 0 && (
              <span className="font-mono-tabular text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                মোট {result.rijalChain.length} জন রাবী
              </span>
            )}
          </div>

          <RijalTimeline chain={result.rijalChain} />

          {result.narratorResearchNotesBn && (
            <div className="pt-6 border-t border-[#EFEAE0] dark:border-[#2C2925]">
              <h4 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB] mb-2">
                গবেষণামূলক নোট (রাবী পর্যালোচনা ও মুতাবাআত)
              </h4>
              <p className="max-w-3xl text-sm sm:text-base leading-[1.8] text-[#292524] dark:text-[#E7E5E4] whitespace-pre-line">
                {result.narratorResearchNotesBn}
              </p>
            </div>
          )}
        </section>

        {/* 5. Detailed Reason, Ilal Checks, Muhaddith Verdicts & Disagreement */}
        {hasAnalysis && (
          <section
            id="sec-analysis"
            className="scroll-mt-20 rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-7"
          >
            {result.weaknessOrReasonDetailsBn && (
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-[#EFEAE0] dark:border-[#2C2925]">
                  <Scale className="h-4 w-4 text-[#115E46] dark:text-[#34D399]" aria-hidden="true" />
                  <h3 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    ০৫. {rulingStyle.reasonHeading}
                  </h3>
                </div>
                <p className="mt-4 max-w-3xl text-base leading-[1.8] text-[#292524] dark:text-[#E7E5E4] whitespace-pre-line">
                  {result.weaknessOrReasonDetailsBn}
                </p>
              </div>
            )}

            {result.ilalChecks && result.ilalChecks.length > 0 && (
              <div className="pt-6 border-t border-[#EFEAE0] dark:border-[#2C2925]">
                <h4 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB] mb-4">
                  ইলল (সূক্ষ্ম ত্রুটি) যাচাই
                </h4>
                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.ilalChecks.map((check, idx) => (
                    <div
                      key={`${check.checkNameBn}-${idx}`}
                      className="rounded-xl bg-[#FBF9F5] p-4 dark:bg-[#141311]"
                    >
                      <dt className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-semibold text-sm text-[#1C1917] dark:text-[#F5F2EB]">
                          {check.checkNameBn}
                        </span>
                        <span className="text-xs font-semibold text-[#115E46] dark:text-[#34D399]">
                          {check.statusBn}
                        </span>
                      </dt>
                      <dd className="mt-2 text-sm leading-relaxed text-[#44403C] dark:text-[#D6D3CD]">
                        {check.detailsBn}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {result.muhaddithOpinions && result.muhaddithOpinions.length > 0 && (
              <div className="pt-6 border-t border-[#EFEAE0] dark:border-[#2C2925]">
                <h4 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB] mb-3">
                  মুহাদ্দিসগণের রায় ও গ্রেডিং
                </h4>
                <dl className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                  {result.muhaddithOpinions.map((op, idx) => (
                    <div
                      key={`${op.scholarBn}-${idx}`}
                      className="grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)] gap-2 sm:gap-5 py-3.5 first:pt-1 last:pb-0"
                    >
                      <dt>
                        <p className="font-semibold text-sm text-[#1C1917] dark:text-[#F5F2EB]">
                          {op.scholarBn}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-[#115E46] dark:text-[#34D399]">
                          {op.rulingBn}
                        </p>
                      </dt>
                      <dd className="text-sm leading-relaxed text-[#44403C] dark:text-[#D6D3CD]">
                        {op.detailsBn}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {result.scholarlyDisagreementBn && (
              <div className="pt-6 border-t border-[#EFEAE0] dark:border-[#2C2925]">
                <h4 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB] mb-2">
                  মতভেদ ও ইখতিলাফ পর্যালোচনা
                </h4>
                <p className="max-w-3xl text-sm sm:text-base leading-[1.8] text-[#44403C] dark:text-[#D6D3CD] whitespace-pre-line">
                  {result.scholarlyDisagreementBn}
                </p>
              </div>
            )}

            {result.clarificationNotesBn && (
              <div className="pt-6 border-t border-[#EFEAE0] dark:border-[#2C2925]">
                <h4 className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB] mb-2">
                  অতিরিক্ত তাখরীজ নোট
                </h4>
                <p className="max-w-3xl text-sm leading-relaxed text-[#44403C] dark:text-[#D6D3CD]">
                  {result.clarificationNotesBn}
                </p>
              </div>
            )}
          </section>
        )}

        {/* 6. Hadith Explanation & Structured Lessons */}
        {hasExplanation && (
          <section
            id="sec-explanation"
            className="scroll-mt-20 rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-6"
          >
            <div className="flex items-center gap-2 pb-4 border-b border-[#EFEAE0] dark:border-[#2C2925]">
              <BookOpenText className="h-5 w-5 text-[#115E46] dark:text-[#34D399]" aria-hidden="true" />
              <h3 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                ০৬. হাদিসটির ব্যাখ্যা ও শিক্ষা
              </h3>
            </div>

            {result.hadithExplanationBn && (
              <div className="max-w-3xl text-base leading-[1.85] text-[#292524] dark:text-[#E7E5E4] whitespace-pre-line">
                {result.hadithExplanationBn}
              </div>
            )}

            {result.hadithLessons && result.hadithLessons.length > 0 && (
              <ol className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925] pt-2">
                {result.hadithLessons.map((lesson, idx) => (
                  <li key={`${lesson.titleBn}-${idx}`} className="py-4 first:pt-1 last:pb-0 max-w-3xl">
                    <h4 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                      <span className="font-mono-tabular text-[#115E46] dark:text-[#34D399] mr-2">
                        {idx + 1}.
                      </span>
                      {lesson.titleBn}
                    </h4>
                    <p className="mt-1.5 text-sm sm:text-base leading-[1.8] text-[#44403C] dark:text-[#D6D3CD] whitespace-pre-line">
                      {lesson.detailBn}
                    </p>
                  </li>
                ))}
              </ol>
            )}

            {result.practicalTakeawayBn && (
              <div className="rounded-xl bg-[#FBF9F5] p-4 sm:p-5 dark:bg-[#141311]">
                <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-[#1C1917] dark:text-[#F5F2EB]">
                  <span className="font-semibold text-[#115E46] dark:text-[#34D399]">সারকথা: </span>
                  {result.practicalTakeawayBn}
                </p>
              </div>
            )}
          </section>
        )}

        {/* 7. Similar / Authentic Alternative Hadith */}
        {hasSimilar && result.similarAuthenticHadith && (
          <section
            id="sec-similar"
            className="scroll-mt-20 rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EFEAE0] dark:border-[#2C2925]">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                  ০৭. অনুরূপ হাদিস ও সহীহ/হাসান বিকল্প
                </h3>
                <p className="mt-1 text-xs text-[#78716C] dark:text-[#A8A29E]">
                  একই বিষয়ে বা কাছাকাছি অর্থে প্রামাণ্য সহীহ ও হাসান বর্ণনার সংক্ষিপ্ত বিবরণ
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  result.similarAuthenticHadith.hasAuthenticAlternative
                    ? 'text-[#115E46] dark:text-[#34D399]'
                    : 'text-[#9A6B25] dark:text-[#FBBF24]'
                }`}
              >
                {result.similarAuthenticHadith.hasAuthenticAlternative ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>প্রামাণ্য বর্ণনা পাওয়া গেছে</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>সহীহ বিকল্প পাওয়া যায়নি</span>
                  </>
                )}
              </span>
            </div>

            {result.similarAuthenticHadith.summaryNoteBn && (
              <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-[#292524] dark:text-[#E7E5E4]">
                {result.similarAuthenticHadith.summaryNoteBn}
              </p>
            )}

            {result.similarAuthenticHadith.items && result.similarAuthenticHadith.items.length > 0 && (
              <div className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
                {result.similarAuthenticHadith.items.map((item, idx) => (
                  <div key={`${item.titleBn}-${idx}`} className="py-4 first:pt-1 last:pb-0 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h4 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                        <span className="font-mono-tabular text-[#115E46] dark:text-[#34D399] mr-2">
                          {idx + 1}.
                        </span>
                        {item.titleBn}
                      </h4>
                      <div className="flex flex-wrap items-center gap-x-2 text-xs">
                        <span className="font-semibold text-[#115E46] dark:text-[#34D399]">
                          {item.gradeBn}
                        </span>
                        <span aria-hidden="true" className="text-[#A8A29E]">·</span>
                        <span className="text-[#57534E] dark:text-[#A8A29E]">{item.referenceBn}</span>
                      </div>
                    </div>

                    {item.arabicText && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="rounded-xl bg-[#FBF9F5] p-3.5 font-arabic text-lg sm:text-xl leading-[2] text-[#1C1917] dark:bg-[#141311] dark:text-[#F5F2EB]"
                      >
                        {item.arabicText}
                      </p>
                    )}

                    <p className="max-w-3xl text-sm leading-[1.75] text-[#44403C] dark:text-[#D6D3CD]">
                      {item.bengaliSummaryBn}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 8. Final Usability Summary Table & Scholarly Follow-up */}
        <div id="sec-usability" className="scroll-mt-20 space-y-7">
          {result.finalUsability && (
            <section className="rounded-2xl border border-[#E5DFD3] bg-white overflow-hidden dark:border-[#2C2925] dark:bg-[#1B1917]">
              <div className="px-6 py-4 border-b border-[#EFEAE0] dark:border-[#2C2925]">
                <h3 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                  ০৮. চূড়ান্ত ফলাফল ও আমলযোগ্যতা
                </h3>
              </div>
              <dl className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925] text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-6 py-3.5">
                  <dt className="font-medium text-[#78716C] dark:text-[#A8A29E]">সনদের অবস্থান</dt>
                  <dd className="sm:col-span-2 font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                    {result.finalUsability.chainGradeBn}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-6 py-3.5">
                  <dt className="font-medium text-[#78716C] dark:text-[#A8A29E]">ব্যবহারযোগ্যতা</dt>
                  <dd className="sm:col-span-2 text-[#292524] dark:text-[#E7E5E4]">
                    {result.finalUsability.usabilityStatusBn}
                  </dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-6 py-3.5">
                  <dt className="font-medium text-[#78716C] dark:text-[#A8A29E]">বিশেষ টীকা</dt>
                  <dd className="sm:col-span-2 text-[#44403C] dark:text-[#D6D3CD]">
                    {result.finalUsability.specialNoteBn}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <section className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917]">
            <h4 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
              এই হাদিস, সনদ বা ব্যাখ্যা নিয়ে আরও কিছু জানতে চান?
            </h4>
            <p className="mt-1 text-xs text-[#78716C] dark:text-[#A8A29E]">
              নির্দিষ্ট কোনো রাবী, শাওয়াহিদ, মতভেদ বা অর্থ সম্পর্কে প্রশ্ন করুন।
            </p>

            {followupHistory.length > 0 && (
              <div className="mt-5 space-y-4 border-t border-[#EFEAE0] pt-4 dark:border-[#2C2925]">
                {followupHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#FBF9F5] p-4 space-y-2 dark:bg-[#141311]"
                  >
                    <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                      প্রশ্ন: {item.question}
                    </p>
                    <p className="text-sm leading-[1.75] text-[#44403C] dark:text-[#D6D3CD] whitespace-pre-line">
                      {item.answer}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleFollowupSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={followupQuestion}
                onChange={(e) => setFollowupQuestion(e.target.value)}
                placeholder="যেমন: এই সনদের দ্বিতীয় রাবীর সম্পর্কে ইমাম যাহাবী কী বলেছেন?"
                className="min-h-[44px] flex-1 rounded-xl border border-[#E5DFD3] bg-[#FBF9F5] px-4 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#115E46] focus:outline-none dark:border-[#2C2925] dark:bg-[#141311] dark:text-[#EAE6DF] dark:focus:border-[#34D399]"
              />
              <button
                type="submit"
                disabled={followupLoading || !followupQuestion.trim()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#115E46] px-5 text-sm font-medium text-white hover:bg-[#0D4A37] disabled:opacity-50 dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {followupLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>খুঁজছে...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>জিজ্ঞাসা করুন</span>
                  </>
                )}
              </button>
            </form>
            {followupError && (
              <p role="alert" className="mt-2 text-xs text-[#991B1B] dark:text-[#F87171]">
                {followupError}
              </p>
            )}
          </section>

          {/* Dedicated End-of-Report Tahqiq PDF Download Card */}
          <section
            aria-label="তাহকীক রিপোর্ট পিডিএফ ডাউনলোড"
            className="rounded-2xl border border-[#115E46]/25 bg-[#F4F1EA] p-6 sm:p-8 dark:border-[#34D399]/25 dark:bg-[#1B1917]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
              <div className="space-y-1.5">
                <h4 className="font-display text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                  সম্পূর্ণ তাহকীক রিপোর্ট সংরক্ষণ করুন
                </h4>
                <p className="text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                  আরবি সনদ ও মতন, তাখরীজ সূত্র, সকল রাবীর জারহ-তাদীল, ইলল ও চূড়ান্ত হুকুমসহ সাজানো-গোছানো A4 পিডিএফ ফাইল ডাউনলোড করুন।
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={pdfLoading}
                className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-[#115E46] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0D4A37] disabled:opacity-60 dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {pdfLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>পিডিএফ তৈরি হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>তাহকীক ডাউনলোড করুন</span>
                  </>
                )}
              </button>
            </div>

            {pdfError && (
              <p role="alert" className="mt-3 text-xs font-medium text-[#991B1B] dark:text-[#F87171]">
                {pdfError}
              </p>
            )}
          </section>
        </div>
      </div>
    </article>
  );
}
