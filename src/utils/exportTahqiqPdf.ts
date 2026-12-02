import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import type { HadithVerificationResult } from '../types/hadith';

function escapeHtml(value: string | undefined | null): string {
  if (!value) return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getStanceMeta(result: HadithVerificationResult): {
  stanceText: string;
  accentHex: string;
  tintHex: string;
  borderHex: string;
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
      stanceText: 'সুস্পষ্ট মিথ্যা ও বানোয়াট — সম্পূর্ণ অগ্রহণযোগ্য ও বর্জনীয় (সতর্ক করা ছাড়া বর্ণনা করা হারাম)',
      accentHex: '#991B1B',
      tintHex: '#FEF2F2',
      borderHex: '#FECACA',
    };
  }

  if (isVeryWeak) {
    return {
      stanceText: 'অত্যন্ত দুর্বল ও অগ্রহণযোগ্য — দলীল বা আমল কোনো ক্ষেত্রেই গ্রহণযোগ্য নয়',
      accentHex: '#991B1B',
      tintHex: '#FEF2F2',
      borderHex: '#FECACA',
    };
  }

  if (code === 'weak_chain_authentic_meaning') {
    return {
      stanceText: 'সনদ দুর্বল হলেও মূল অর্থ প্রামাণ্য — সতর্কতাসহ ফাযায়েল ও জানার জন্য নেওয়া যেতে পারে',
      accentHex: '#9A6B25',
      tintHex: '#FFFBEB',
      borderHex: '#FDE68A',
    };
  }

  if (code === 'daif' || code.includes('daif') || label.includes('যয়ীফ') || label.includes('দুর্বল')) {
    return {
      stanceText: 'দলীল হিসেবে অগ্রহণযোগ্য — তবে কঠোর শর্তসাপেক্ষে ফাযায়েলে আমল ও জানার জন্য নেওয়া যেতে পারে',
      accentHex: '#9A6B25',
      tintHex: '#FFFBEB',
      borderHex: '#FDE68A',
    };
  }

  if (code === 'disputed' || label.includes('বিতর্কিত') || label.includes('মতভেদ')) {
    return {
      stanceText: 'মান নিয়ে আলেমদের মতভেদ রয়েছে — দলীল হিসেবে গ্রহণের আগে সতর্কতা অবলম্বন জরুরি',
      accentHex: '#9A6B25',
      tintHex: '#FFFBEB',
      borderHex: '#FDE68A',
    };
  }

  if (isMutawatir && (code === 'sahih' || code.includes('sahih') || label.includes('সহীহ'))) {
    return {
      stanceText: 'সুনিশ্চিত ও অকাট্য প্রামাণ্য — বিশ্বাস করা বাধ্যতামূলক এবং আমল ও দলীল হিসেবে চূড়ান্ত গ্রহণযোগ্য',
      accentHex: '#115E46',
      tintHex: '#ECFDF5',
      borderHex: '#A7F3D0',
    };
  }

  if (code === 'sahih' || code.includes('sahih') || label.includes('সহীহ')) {
    return {
      stanceText: 'পূর্ণ গ্রহণযোগ্য ও প্রামাণ্য — বিশ্বাস, শরয়ী দলীল ও আমলের জন্য চূড়ান্তভাবে উপযুক্ত',
      accentHex: '#115E46',
      tintHex: '#ECFDF5',
      borderHex: '#A7F3D0',
    };
  }

  if (code === 'hasan' || code.includes('hasan') || label.includes('হাসান')) {
    return {
      stanceText: 'গ্রহণযোগ্য ও আমলযোগ্য — শরয়ী দলীল ও আমলের ক্ষেত্রে প্রামাণ্য হিসেবে বিবেচিত',
      accentHex: '#0F766E',
      tintHex: '#F0FDFA',
      borderHex: '#99F6E4',
    };
  }

  return {
    stanceText: 'প্রামাণ্য সনদ পাওয়া যায়নি — নির্ভরযোগ্য দলীল হিসেবে অগ্রহণযোগ্য',
    accentHex: '#57534E',
    tintHex: '#F5F5F4',
    borderHex: '#E7E5E4',
  };
}

function buildPdfBlocksHtml(result: HadithVerificationResult, stanceOverride?: string): string[] {
  const stance = getStanceMeta(result);
  const effectiveStance = stanceOverride || stance.stanceText;
  const safeRuling = result.ruling;
  const safeHadith = result.hadith;
  const dateStr = (() => {
    try {
      return new Intl.DateTimeFormat('bn-BD', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date(result.verifiedAt || Date.now()));
    } catch {
      return '';
    }
  })();

  const fontSans = `'Hind Siliguri', system-ui, sans-serif`;
  const fontDisplay = `'Tiro Bangla', Georgia, serif`;
  const fontArabic = `'Amiri', 'Traditional Arabic', serif`;
  const fontMono = `'IBM Plex Mono', monospace`;

  const blocks: string[] = [];

  // Block 1: Editorial Masthead & Verdict
  blocks.push(`
    <div style="font-family:${fontSans};color:#1C1917;padding-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #115E46;padding-bottom:12px;margin-bottom:18px;">
        <div>
          <div style="font-size:11px;color:#57534E;letter-spacing:0.04em;">তাহকীকুল হাদিস (Tahqiqul Hadith) · হাদিস ও সনদ তাহকীক প্রতিবেদন</div>
          <div style="font-family:${fontDisplay};font-size:22px;font-weight:700;color:#1C1917;margin-top:3px;">তাহকীক ও রিজাল বিশ্লেষণ</div>
        </div>
        <div style="text-align:right;font-size:11px;color:#78716C;">
          ${dateStr ? `<div>তারিখ: ${escapeHtml(dateStr)}</div>` : ''}
          <div>প্রামাণ্য ইলমুল হাদিস ও রিজাল মূলনীতি</div>
        </div>
      </div>

      ${
        result.queryText
          ? `<div style="background:#FBF9F5;border:1px solid #E5DFD3;border-radius:10px;padding:10px 14px;margin-bottom:16px;font-size:12px;color:#44403C;line-height:1.6;">
               <span style="font-weight:700;color:#1C1917;">যাচাইকৃত অনুসন্ধান: </span>${escapeHtml(result.queryText)}
             </div>`
          : ''
      }

      <div style="background:${stance.tintHex};border:1px solid ${stance.borderHex};border-radius:12px;padding:18px 20px;">
        <div style="font-size:11px;font-weight:700;color:${stance.accentHex};margin-bottom:6px;">০১. হাদিসের মান ও হুকুম</div>
        <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:14px;">
          <span style="font-family:${fontDisplay};font-size:24px;font-weight:700;color:#1C1917;">${escapeHtml(safeRuling?.labelBn)}</span>
          ${
            safeRuling?.labelAr
              ? `<span dir="rtl" lang="ar" style="font-family:${fontArabic};font-size:24px;font-weight:700;color:${stance.accentHex};">${escapeHtml(safeRuling.labelAr)}</span>`
              : ''
          }
        </div>
        <div style="margin-top:10px;background:#FFFFFF;border-radius:8px;padding:8px 12px;font-size:12.5px;font-weight:700;color:${stance.accentHex};line-height:1.5;">
          ${escapeHtml(effectiveStance)}
        </div>
        <div style="margin-top:10px;font-size:12px;color:#57534E;line-height:1.6;">
          সনদ: ${escapeHtml(safeRuling?.isnadStatusBn)}
          ${result.primaryBookBn ? ` · কিতাব: ${escapeHtml(result.primaryBookBn)}` : ''}
          ${safeHadith?.narratorSahabi ? ` · বর্ণনাকারী: ${escapeHtml(safeHadith.narratorSahabi)}` : ''}
        </div>
        ${
          safeRuling?.summaryBn
            ? `<div style="margin-top:10px;font-size:13.5px;color:#292524;line-height:1.75;">${escapeHtml(safeRuling.summaryBn)}</div>`
            : ''
        }
        ${
          result.subClassification
            ? `<div style="margin-top:14px;padding-top:12px;border-top:1px solid ${stance.borderHex};display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px;font-size:12px;">
                 <div>
                   <div style="color:#78716C;font-size:11px;">সুনির্দিষ্ট উপ-মান</div>
                   <div style="font-weight:700;color:#1C1917;margin-top:2px;">${escapeHtml(result.subClassification.subGradeBn)} ${result.subClassification.subGradeAr ? `<span dir="rtl" lang="ar" style="font-family:${fontArabic};font-weight:400;color:#57534E;">(${escapeHtml(result.subClassification.subGradeAr)})</span>` : ''}</div>
                 </div>
                 <div>
                   <div style="color:#78716C;font-size:11px;">বর্ণনাসংখ্যা ও ধারা</div>
                   <div style="font-weight:700;color:#1C1917;margin-top:2px;">${escapeHtml(result.subClassification.transmissionTypeBn)}</div>
                 </div>
                 <div>
                   <div style="color:#78716C;font-size:11px;">উৎস ও নিসবত</div>
                   <div style="font-weight:700;color:#1C1917;margin-top:2px;">${escapeHtml(result.subClassification.attributionTypeBn)}</div>
                 </div>
                 <div>
                   <div style="color:#78716C;font-size:11px;">সনদ সংযোগের প্রকৃতি</div>
                   <div style="font-weight:700;color:#1C1917;margin-top:2px;">${escapeHtml(result.subClassification.chainContinuityTypeBn)}</div>
                 </div>
               </div>`
            : ''
        }
      </div>
    </div>
  `);

  // Block 2: Arabic Isnad, Matn & Translations
  if (safeHadith?.arabicIsnad || safeHadith?.arabicMatn || safeHadith?.bengaliTranslation) {
    blocks.push(`
      <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:12px;padding:18px 20px;margin-bottom:16px;background:#FFFFFF;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #EFEAE0;padding-bottom:8px;margin-bottom:14px;">
          <div style="font-family:${fontDisplay};font-size:17px;font-weight:700;color:#1C1917;">০২. আরবি সনদ, মূল মতন ও অনুবাদ</div>
          ${safeHadith.topicBn ? `<div style="font-size:11px;color:#78716C;">বিষয়: ${escapeHtml(safeHadith.topicBn)}</div>` : ''}
        </div>
        ${
          safeHadith.arabicIsnad
            ? `<div style="background:#FBF9F5;border-radius:8px;padding:12px 14px;margin-bottom:12px;">
                 <div style="font-size:11px;color:#78716C;margin-bottom:5px;">আরবি সনদ (বর্ণনা সূত্র)</div>
                 <div dir="rtl" lang="ar" style="font-family:${fontArabic};font-size:17px;line-height:2;color:#44403C;">${escapeHtml(safeHadith.arabicIsnad)}</div>
               </div>`
            : ''
        }
        ${
          safeHadith.arabicMatn
            ? `<div style="margin-bottom:12px;">
                 <div style="font-size:11px;color:#78716C;margin-bottom:5px;">মূল আরবি মতন (হাদিসের পাঠ)</div>
                 <div dir="rtl" lang="ar" style="font-family:${fontArabic};font-size:21px;line-height:2.15;color:#1C1917;">${escapeHtml(safeHadith.arabicMatn)}</div>
               </div>`
            : ''
        }
        ${
          safeHadith.bengaliTranslation
            ? `<div style="border-top:1px solid #EFEAE0;padding-top:10px;margin-top:10px;">
                 <div style="font-size:11px;color:#78716C;margin-bottom:4px;">বাংলা অনুবাদ</div>
                 <div style="font-size:13.5px;line-height:1.8;color:#292524;">${escapeHtml(safeHadith.bengaliTranslation)}</div>
               </div>`
            : ''
        }
        ${
          safeHadith.englishTranslation
            ? `<div style="border-top:1px solid #EFEAE0;padding-top:8px;margin-top:10px;">
                 <div style="font-size:11px;color:#78716C;margin-bottom:3px;">English Translation</div>
                 <div style="font-size:12px;line-height:1.65;color:#57534E;">${escapeHtml(safeHadith.englishTranslation)}</div>
               </div>`
            : ''
        }
      </div>
    `);
  }

  // Block 3: Book References & Primary Chains
  if (
    (result.otherBookReferences && result.otherBookReferences.length > 0) ||
    (result.primaryChains && result.primaryChains.length > 0)
  ) {
    const refsRows = (result.otherBookReferences || [])
      .map(
        (b, idx) => `
        <tr style="border-top:1px solid #EFEAE0;background:${idx % 2 === 1 ? '#FBF9F5' : '#FFFFFF'};">
          <td style="padding:8px 10px;font-weight:600;color:#1C1917;">${escapeHtml(b.bookNameBn)}</td>
          <td style="padding:8px 10px;color:#57534E;">${escapeHtml(b.chapterOrVolumeBn || '—')}</td>
          <td style="padding:8px 10px;font-family:${fontMono};color:#1C1917;">${escapeHtml(b.hadithNumber || '—')}</td>
          <td style="padding:8px 10px;color:#57534E;">${escapeHtml(b.gradeBn || '—')}</td>
        </tr>`
      )
      .join('');

    blocks.push(`
      <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:12px;overflow:hidden;margin-bottom:16px;background:#FFFFFF;">
        <div style="padding:14px 20px;border-bottom:1px solid #EFEAE0;background:#FBF9F5;">
          <div style="font-family:${fontDisplay};font-size:17px;font-weight:700;color:#1C1917;">০৩. সূত্র ও গ্রন্থপঞ্জি (তাখরীজ)</div>
        </div>
        ${
          refsRows
            ? `<table style="width:100%;border-collapse:collapse;text-align:left;font-size:12px;">
                 <thead>
                   <tr style="border-bottom:1px solid #E5DFD3;color:#78716C;background:#FBF9F5;">
                     <th style="padding:8px 10px;font-weight:600;">হাদিস গ্রন্থ</th>
                     <th style="padding:8px 10px;font-weight:600;">অধ্যায় / খণ্ড ও পৃষ্ঠা</th>
                     <th style="padding:8px 10px;font-weight:600;">হাদিস নম্বর</th>
                     <th style="padding:8px 10px;font-weight:600;">মান</th>
                   </tr>
                 </thead>
                 <tbody>${refsRows}</tbody>
               </table>`
            : ''
        }
      </div>
    `);

    if (result.primaryChains && result.primaryChains.length > 0) {
      blocks.push(`
        <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:12px;padding:16px 20px;margin-bottom:16px;background:#FFFFFF;">
          <div style="font-family:${fontDisplay};font-size:15px;font-weight:700;color:#1C1917;border-bottom:1px solid #EFEAE0;padding-bottom:8px;margin-bottom:12px;">
            মুখ্য সনদ ধারা
          </div>
          ${result.primaryChains
            .map(
              (c, i) => `
              <div style="${i > 0 ? 'border-top:1px solid #EFEAE0;padding-top:10px;margin-top:10px;' : ''}">
                <div style="font-size:11.5px;font-weight:700;color:#115E46;">${escapeHtml(c.bookAndNumberBn)}</div>
                <div style="font-size:12.5px;color:#1C1917;line-height:1.7;margin-top:3px;">${escapeHtml(c.chainTextBn)}</div>
                ${c.noteBn ? `<div style="font-size:11px;color:#78716C;margin-top:3px;">${escapeHtml(c.noteBn)}</div>` : ''}
              </div>`
            )
            .join('')}
        </div>
      `);
    }
  }

  // Block 4: Rijal Chain (Header + Individual Narrators so no narrator is split across pages)
  blocks.push(`
    <div style="font-family:${fontSans};border-bottom:2px solid #EFEAE0;padding-bottom:8px;margin-top:4px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:baseline;">
      <div style="font-family:${fontDisplay};font-size:17px;font-weight:700;color:#1C1917;">০৪. সনদ ও রিজাল (রাবীদের জারহ ও তা'দীল)</div>
      <div style="font-family:${fontMono};font-size:11px;color:#57534E;">মোট ${result.rijalChain?.length ?? 0} জন রাবী</div>
    </div>
  `);

  if (result.rijalChain && result.rijalChain.length > 0) {
    result.rijalChain.forEach((r, idx) => {
      const code = (r.gradeCode || '').toLowerCase();
      const gradeColor =
        code.includes('sahabi') || code.includes('thiqah') || code.includes('saduq')
          ? '#115E46'
          : code.includes('matruk') || code.includes('kazzab')
            ? '#991B1B'
            : '#9A6B25';
      blocks.push(`
        <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:10px;padding:12px 16px;margin-bottom:10px;background:#FFFFFF;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;">
            <div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:10px;">
              <span style="font-family:${fontMono};font-size:11px;font-weight:700;color:${gradeColor};background:#FBF9F5;border:1px solid #E5DFD3;border-radius:999px;padding:2px 8px;">${r.stepOrder || idx + 1}</span>
              <span style="font-size:14px;font-weight:700;color:#1C1917;">${escapeHtml(r.nameBn)}</span>
              ${r.nameAr ? `<span dir="rtl" lang="ar" style="font-family:${fontArabic};font-size:16px;color:#57534E;">${escapeHtml(r.nameAr)}</span>` : ''}
            </div>
            <span style="font-size:11.5px;font-weight:700;color:${gradeColor};white-space:nowrap;">${escapeHtml(r.gradeBn)}</span>
          </div>
          <div style="margin-top:4px;font-size:11px;color:#78716C;">
            ${[
              r.tabaqahBn,
              r.roleOrIdentityBn,
              r.deathYearHijri ? `ওফাত: ${r.deathYearHijri}` : '',
            ]
              .filter(Boolean)
              .map((v) => escapeHtml(v))
              .join(' · ')}
          </div>
          ${r.scholarEvaluationBn ? `<div style="margin-top:6px;font-size:12.5px;line-height:1.7;color:#292524;">${escapeHtml(r.scholarEvaluationBn)}</div>` : ''}
          ${r.connectionNoteBn ? `<div style="margin-top:4px;font-size:11px;color:#57534E;"><span style="font-weight:700;">সনদ সংযোগ: </span>${escapeHtml(r.connectionNoteBn)}</div>` : ''}
        </div>
      `);
    });
  }

  if (result.narratorResearchNotesBn) {
    blocks.push(`
      <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:10px;padding:14px 18px;margin-bottom:16px;background:#FBF9F5;">
        <div style="font-family:${fontDisplay};font-size:14.5px;font-weight:700;color:#1C1917;margin-bottom:6px;">গবেষণামূলক নোট (রাবী পর্যালোচনা ও মুতাবাআত)</div>
        <div style="font-size:12.5px;line-height:1.75;color:#292524;white-space:pre-line;">${escapeHtml(result.narratorResearchNotesBn)}</div>
      </div>
    `);
  }

  // Block 5: Reasons & Ilal
  if (result.weaknessOrReasonDetailsBn || (result.ilalChecks && result.ilalChecks.length > 0)) {
    blocks.push(`
      <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:12px;padding:18px 20px;margin-bottom:16px;background:#FFFFFF;">
        <div style="font-family:${fontDisplay};font-size:17px;font-weight:700;color:#1C1917;border-bottom:1px solid #EFEAE0;padding-bottom:8px;margin-bottom:12px;">
          ০৫. সনদ ও মানের বিশ্লেষণ এবং ইলল যাচাই
        </div>
        ${
          result.weaknessOrReasonDetailsBn
            ? `<div style="font-size:13px;line-height:1.8;color:#292524;white-space:pre-line;margin-bottom:14px;">${escapeHtml(result.weaknessOrReasonDetailsBn)}</div>`
            : ''
        }
        ${
          result.ilalChecks && result.ilalChecks.length > 0
            ? `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
                 ${result.ilalChecks
                   .map(
                     (c) => `
                     <div style="background:#FBF9F5;border-radius:8px;padding:10px 12px;">
                       <div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;">
                         <span style="font-weight:700;color:#1C1917;">${escapeHtml(c.checkNameBn)}</span>
                         <span style="font-weight:700;color:#115E46;">${escapeHtml(c.statusBn)}</span>
                       </div>
                       <div style="margin-top:5px;font-size:11.5px;line-height:1.65;color:#44403C;">${escapeHtml(c.detailsBn)}</div>
                     </div>`
                   )
                   .join('')}
               </div>`
            : ''
        }
      </div>
    `);
  }

  // Block 6: Muhaddith Opinions & Disagreement
  if (
    (result.muhaddithOpinions && result.muhaddithOpinions.length > 0) ||
    result.scholarlyDisagreementBn ||
    result.clarificationNotesBn
  ) {
    blocks.push(`
      <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:12px;padding:18px 20px;margin-bottom:16px;background:#FFFFFF;">
        ${
          result.muhaddithOpinions && result.muhaddithOpinions.length > 0
            ? `<div style="font-family:${fontDisplay};font-size:16px;font-weight:700;color:#1C1917;border-bottom:1px solid #EFEAE0;padding-bottom:8px;margin-bottom:10px;">মুহাদ্দিসগণের রায় ও গ্রেডিং</div>
               ${result.muhaddithOpinions
                 .map(
                   (op, idx) => `
                   <div style="${idx > 0 ? 'border-top:1px solid #EFEAE0;padding-top:9px;margin-top:9px;' : ''}display:grid;grid-template-columns:180px minmax(0,1fr);gap:12px;font-size:12.5px;">
                     <div>
                       <div style="font-weight:700;color:#1C1917;">${escapeHtml(op.scholarBn)}</div>
                       <div style="font-size:11px;font-weight:700;color:#115E46;margin-top:2px;">${escapeHtml(op.rulingBn)}</div>
                     </div>
                     <div style="line-height:1.7;color:#44403C;">${escapeHtml(op.detailsBn)}</div>
                   </div>`
                 )
                 .join('')}`
            : ''
        }
        ${
          result.scholarlyDisagreementBn
            ? `<div style="border-top:1px solid #EFEAE0;padding-top:12px;margin-top:12px;">
                 <div style="font-family:${fontDisplay};font-size:15px;font-weight:700;color:#1C1917;margin-bottom:5px;">মতভেদ ও ইখতিলাফ পর্যালোচনা</div>
                 <div style="font-size:12.5px;line-height:1.75;color:#44403C;white-space:pre-line;">${escapeHtml(result.scholarlyDisagreementBn)}</div>
               </div>`
            : ''
        }
        ${
          result.clarificationNotesBn
            ? `<div style="border-top:1px solid #EFEAE0;padding-top:10px;margin-top:10px;">
                 <div style="font-size:12px;font-weight:700;color:#1C1917;margin-bottom:4px;">অতিরিক্ত তাখরীজ নোট</div>
                 <div style="font-size:12px;line-height:1.7;color:#44403C;">${escapeHtml(result.clarificationNotesBn)}</div>
               </div>`
            : ''
        }
      </div>
    `);
  }

  // Block 7: Explanation & Lessons
  if (result.hadithExplanationBn || (result.hadithLessons && result.hadithLessons.length > 0)) {
    blocks.push(`
      <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:12px;padding:18px 20px;margin-bottom:16px;background:#FFFFFF;">
        <div style="font-family:${fontDisplay};font-size:17px;font-weight:700;color:#1C1917;border-bottom:1px solid #EFEAE0;padding-bottom:8px;margin-bottom:12px;">
          ০৬. হাদিসটির ব্যাখ্যা ও শিক্ষা
        </div>
        ${
          result.hadithExplanationBn
            ? `<div style="font-size:13px;line-height:1.85;color:#292524;white-space:pre-line;margin-bottom:12px;">${escapeHtml(result.hadithExplanationBn)}</div>`
            : ''
        }
        ${
          result.hadithLessons && result.hadithLessons.length > 0
            ? result.hadithLessons
                .map(
                  (l, idx) => `
                  <div style="border-top:1px solid #EFEAE0;padding-top:9px;margin-top:9px;">
                    <div style="font-size:13px;font-weight:700;color:#1C1917;">
                      <span style="font-family:${fontMono};color:#115E46;margin-right:6px;">${idx + 1}.</span>${escapeHtml(l.titleBn)}
                    </div>
                    <div style="font-size:12.5px;line-height:1.75;color:#44403C;margin-top:4px;white-space:pre-line;">${escapeHtml(l.detailBn)}</div>
                  </div>`
                )
                .join('')
            : ''
        }
        ${
          result.practicalTakeawayBn
            ? `<div style="margin-top:12px;background:#FBF9F5;border-radius:8px;padding:10px 14px;font-size:12.5px;line-height:1.7;color:#1C1917;">
                 <span style="font-weight:700;color:#115E46;">সারকথা: </span>${escapeHtml(result.practicalTakeawayBn)}
               </div>`
            : ''
        }
      </div>
    `);
  }

  // Block 8: Similar Authentic / Hasan Hadith
  if (
    result.similarAuthenticHadith &&
    (result.similarAuthenticHadith.summaryNoteBn ||
      (result.similarAuthenticHadith.items && result.similarAuthenticHadith.items.length > 0))
  ) {
    const sim = result.similarAuthenticHadith;
    blocks.push(`
      <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:12px;padding:18px 20px;margin-bottom:16px;background:#FFFFFF;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #EFEAE0;padding-bottom:8px;margin-bottom:10px;">
          <div style="font-family:${fontDisplay};font-size:17px;font-weight:700;color:#1C1917;">০৭. অনুরূপ হাদিস ও সহীহ/হাসান বিকল্প</div>
          <span style="font-size:11px;font-weight:700;color:${sim.hasAuthenticAlternative ? '#115E46' : '#9A6B25'};">
            ${sim.hasAuthenticAlternative ? 'প্রামাণ্য বর্ণনা পাওয়া গেছে' : 'সহীহ বিকল্প পাওয়া যায়নি'}
          </span>
        </div>
        ${sim.summaryNoteBn ? `<div style="font-size:12.5px;line-height:1.75;color:#292524;margin-bottom:10px;">${escapeHtml(sim.summaryNoteBn)}</div>` : ''}
        ${(sim.items || [])
          .map(
            (item, idx) => `
            <div style="border-top:1px solid #EFEAE0;padding-top:10px;margin-top:10px;">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;">
                <div style="font-size:13px;font-weight:700;color:#1C1917;">${idx + 1}. ${escapeHtml(item.titleBn)}</div>
                <div style="font-size:11px;color:#57534E;"><span style="font-weight:700;color:#115E46;">${escapeHtml(item.gradeBn)}</span> · ${escapeHtml(item.referenceBn)}</div>
              </div>
              ${
                item.arabicText
                  ? `<div dir="rtl" lang="ar" style="margin-top:6px;background:#FBF9F5;border-radius:8px;padding:8px 12px;font-family:${fontArabic};font-size:16px;line-height:1.95;color:#1C1917;">${escapeHtml(item.arabicText)}</div>`
                  : ''
              }
              <div style="margin-top:5px;font-size:12px;line-height:1.7;color:#44403C;">${escapeHtml(item.bengaliSummaryBn)}</div>
            </div>`
          )
          .join('')}
      </div>
    `);
  }

  // Block 9: Final Usability & Attribution Footer
  blocks.push(`
    <div style="font-family:${fontSans};border:1px solid #E5DFD3;border-radius:12px;overflow:hidden;background:#FFFFFF;">
      ${
        result.finalUsability
          ? `<div style="padding:12px 20px;border-bottom:1px solid #EFEAE0;background:#FBF9F5;font-family:${fontDisplay};font-size:16px;font-weight:700;color:#1C1917;">
               ০৮. চূড়ান্ত ফলাফল ও আমলযোগ্যতা
             </div>
             <div style="font-size:12.5px;">
               <div style="display:grid;grid-template-columns:160px minmax(0,1fr);gap:10px;padding:10px 20px;border-bottom:1px solid #EFEAE0;">
                 <div style="color:#78716C;font-weight:600;">সনদের অবস্থান</div>
                 <div style="color:#1C1917;font-weight:700;">${escapeHtml(result.finalUsability.chainGradeBn)}</div>
               </div>
               <div style="display:grid;grid-template-columns:160px minmax(0,1fr);gap:10px;padding:10px 20px;border-bottom:1px solid #EFEAE0;">
                 <div style="color:#78716C;font-weight:600;">ব্যবহারযোগ্যতা</div>
                 <div style="color:#292524;">${escapeHtml(result.finalUsability.usabilityStatusBn)}</div>
               </div>
               <div style="display:grid;grid-template-columns:160px minmax(0,1fr);gap:10px;padding:10px 20px;">
                 <div style="color:#78716C;font-weight:600;">বিশেষ টীকা</div>
                 <div style="color:#44403C;">${escapeHtml(result.finalUsability.specialNoteBn)}</div>
               </div>
             </div>`
          : ''
      }
      <div style="border-top:1px solid #E5DFD3;background:#FBF9F5;padding:10px 20px;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#78716C;">
        <span>তাহকীকুল হাদিস (Tahqiqul Hadith) · হাদিস ও সনদ যাচাই প্রতিবেদন</span>
        <span>Created by Muhammad Aslam Uddin</span>
      </div>
    </div>
  `);

  return blocks;
}

export async function exportTahqiqPdf(
  result: HadithVerificationResult,
  stanceOverride?: string
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-12000px';
  host.style.top = '0';
  host.style.width = '760px';
  host.style.background = '#FFFFFF';
  host.style.color = '#1C1917';
  host.style.zIndex = '-1';
  host.style.pointerEvents = 'none';

  const blocksHtml = buildPdfBlocksHtml(result, stanceOverride);
  host.innerHTML = blocksHtml
    .map((html) => `<div class="pdf-block" style="width:760px;background:#FFFFFF;">${html}</div>`)
    .join('');

  document.body.appendChild(host);

  try {
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidthMm = 210;
    const pageHeightMm = 297;
    const marginX = 12;
    const marginTop = 12;
    const marginBottom = 14;
    const contentWidthMm = pageWidthMm - marginX * 2;
    const maxY = pageHeightMm - marginBottom;

    let currentY = marginTop;
    const blockElements = Array.from(host.querySelectorAll<HTMLElement>('.pdf-block'));

    for (const blockEl of blockElements) {
      const canvas = await html2canvas(blockEl, {
        scale: 2,
        backgroundColor: '#FFFFFF',
        useCORS: true,
        logging: false,
      });

      const imgWidthMm = contentWidthMm;
      const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;
      const maxPageSpanMm = maxY - marginTop;

      if (imgHeightMm <= maxPageSpanMm) {
        if (currentY + imgHeightMm > maxY) {
          pdf.addPage();
          currentY = marginTop;
        }
        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        pdf.addImage(imgData, 'JPEG', marginX, currentY, imgWidthMm, imgHeightMm, undefined, 'FAST');
        currentY += imgHeightMm + 1.5;
      } else {
        // Split unusually tall single blocks cleanly into page-height slices
        if (currentY > marginTop + 8) {
          pdf.addPage();
          currentY = marginTop;
        }
        const pxPerMm = canvas.width / imgWidthMm;
        let offsetPx = 0;
        while (offsetPx < canvas.height) {
          const remainingMm = maxY - currentY;
          const sliceHeightPx = Math.min(
            Math.floor(remainingMm * pxPerMm),
            canvas.height - offsetPx
          );
          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = sliceHeightPx;
          const ctx = sliceCanvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
              canvas,
              0,
              offsetPx,
              canvas.width,
              sliceHeightPx,
              0,
              0,
              canvas.width,
              sliceHeightPx
            );
          }
          const sliceHeightMm = sliceHeightPx / pxPerMm;
          const sliceData = sliceCanvas.toDataURL('image/jpeg', 0.94);
          pdf.addImage(
            sliceData,
            'JPEG',
            marginX,
            currentY,
            imgWidthMm,
            sliceHeightMm,
            undefined,
            'FAST'
          );
          offsetPx += sliceHeightPx;
          if (offsetPx < canvas.height) {
            pdf.addPage();
            currentY = marginTop;
          } else {
            currentY += sliceHeightMm + 1.5;
          }
        }
      }
    }

    // Add clean page numbering at the bottom of every page
    const totalPages = pdf.getNumberOfPages();
    pdf.setFontSize(8.5);
    pdf.setTextColor(120, 113, 108);
    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);
      pdf.text(`Tahqiqul Hadith · Tahqiq Report`, marginX, pageHeightMm - 6);
      pdf.text(`${i} / ${totalPages}`, pageWidthMm - marginX, pageHeightMm - 6, { align: 'right' });
    }

    const safeFileStamp = new Date().toISOString().slice(0, 10);
    pdf.save(`tahqiqul-hadith-report-${safeFileStamp}.pdf`);
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
