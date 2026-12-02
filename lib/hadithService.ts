import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

export class ServiceHttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

interface CachedVerification {
  payload: Record<string, unknown>;
  expiresAt: number;
}

const verificationCache = new Map<string, CachedVerification>();
const CACHE_TTL_MS = 30 * 60 * 1000;
let searchGroundingCooldownUntil = 0;
let primaryModelCooldownUntil = 0;
const SEARCH_COOLDOWN_MS = 5 * 60 * 1000;
const PRIMARY_COOLDOWN_MS = 2 * 60 * 1000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment variables.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const GROUNDED_RESEARCH_SYSTEM_INSTRUCTION = `أنت باحث متخصص في علم تخريج الحديث والجرح والتعديل وعلل الحديث.
مهمتك: استخدام أداة البحث (Google Search) باللغة العربية للتحقق الدقيق من الحديث المطلوب من مصادر التخريج وكتب السنة وشروحها وتحقيقات المحدثين.

قواعد صارمة للأمانة العلمية:
1. ابحث بالعربية عن متن الحديث، وإسناده الكامل في مسند أحمد (طبعة الرسالة وغيرها)، والكتب الستة، والمعجم الكبير للطبراني، ومستدرك الحاكم، والتاريخ الكبير للبخاري، ومصنف ابن أبي شيبة، وغيرها.
2. لا تخمّن أي رقم حديث أو جزء/صفحة أبداً! انقل فقط الأرقام المؤكدة من نتائج البحث (وإن لم تجد الرقم الدقيق في نتائج البحث فاكتب "غير متأكد من الرقم").
3. انقل الإسناد العربي الكامل حرفياً دون إسقاط أي راوٍ (مثل عبد الله بن محمد بن أبي شيبة، زيد بن الحباب، إلخ) ودون تحريف الأسماء (مثل التمييز بين زيد ويزيد).
4. انقل أقوال المحققين والمحدثين بدقة تامة دون قلب للأحكام:
   - اذكر بدقة هل صحّحه الألباني في (السلسلة الصحيحة) أم ضعّفه في (السلسلة الضعيفة / ضعيف الجامع) مع رقم الحديث.
   - اذكر بدقة حكم شعيب الأرناؤوط في تحقيق مسند أحمد وحكم الحاكم والذهبي وابن المديني وغيرهم.
   - فرّق بوضوح بين ذكر الحديث في كتب الرجال والتاريخ (مثل "التاريخ الكبير للبخاري" أو "الكامل لابن عدي") وبين الحكم بصحته؛ فذكر البخاري له في التاريخ الكبير لا يعني تصحيح البخاري له.
   - إذا وُجد خلاف بين المحدثين (كأن يصححه الحاكم والذهبي ويضعفه الألباني والأرناؤوط لجهالة راوٍ أو اضطراب في اسمه)، فأثبت الخلاف بوضوح ولا تقل أبداً "لا خلاف فيه".
5. لا تذكر أسماء مواقع أو روابط إلكترونية في مخرجاتك.`;

const BENGALI_COMPILATION_SYSTEM_INSTRUCTION = `আপনি একজন উচ্চপর্যায়ের মুহাদ্দিস, ইলমুর রিজাল (Ilm al-Rijal), ইলালুল হাদিস (Ilal al-Hadith) ও তাখরীজ গবেষক।
আপনার একমাত্র কাজ হলো প্রদত্ত "VERIFIED ARABIC RESEARCH DOSSIER" (এবং না থাকলে কেবল নিশ্চিত ইলমী তথ্য) অনুসরণ করে বাংলায় নির্ভুল, প্রাঞ্জল ও কাঠামোবদ্ধ JSON তাহকীক রিপোর্ট তৈরি করা।

কঠোর নিয়মাবলি (লঙ্ঘন নিষিদ্ধ):
১. **তথ্য-সততা ও শূন্য অনুমান (ZERO FABRICATION):**
   - Research Dossier-এ যে হাদিস নম্বর, খণ্ড/পৃষ্ঠা, আরবি সনদ, রাবীর নাম এবং মুহাদ্দিসের রায় রয়েছে—হুবহু সেটিই অনুসরণ করবেন।
   - কখনোই কোনো হাদিস নম্বর অনুমান করে বা বাড়িয়ে লিখবেন না। কোনো কিতাবের নম্বর নিশ্চিত না হলে তা বাদ দিন বা "যাচাইকৃত নম্বর পাওয়া যায়নি" লিখুন।
   - সংখ্যা বাড়ানোর জন্য অনিশ্চিত রেফারেন্স বানানো সম্পূর্ণ নিষিদ্ধ।

২. **আরবি সনদ ও rijalChain-এর শতভাগ মিল:**
   - **সনদের সঠিক ক্রম ও পূর্ণতা:** আরবি সনদ (arabicIsnad) সর্বদা সংকলক/ইমাম বা তাঁর উস্তাদ থেকে শুরু হয়ে ধাপে ধাপে সাহাবী (রা.) পর্যন্ত পৌঁছাবে — কখনোই উল্টো দিক থেকে লিখবেন না!
   - **দ্বৈত উল্লেখ নিষিদ্ধ:** কোনো রাবী তাঁর পিতার সূত্রে বর্ণনা করলে (যেমন عن فلان بن فلان عن أبيه) তা একই পিতাকে বোঝায়; কখনোই "عن أبيه" এবং পিতার নামকে দু'জন আলাদা রাবী হিসেবে যোগ করবেন না!
   - মূল আরবি সনদের কোনো মধ্যবর্তী রাবীকে বাদ দেবেন না এবং কোনো নাম বিকৃত করবেন না (যেমন زيد = যায়দ, يزيد নয়)।
   - **সাহাবায়ে কেরামের আদালাত ও প্রকৃত জারহ-তাদীল:** ইসলামের মূলনীতি অনুযায়ী সকল সাহাবী (الصحابة كلهم عدول) বিশ্বস্ত ও আদিল; কোনো সাহাবীকে কখনোই "মাজহুল" লিখবেন না! কোনো সনদে জাহালাত বা নাম-ইদতিরাব থাকলে তা সংশ্লিষ্ট তাবেয়ী বা অধস্তন রাবীর ক্ষেত্রে স্পষ্টভাবে লিখবেন এবং তাঁকে "সিকাহ" না লিখে তার প্রকৃত অবস্থান (যেমন "মাজহুল / মুখতালাফ ফীহ") লিখবেন।
   - rijalChain-এ সাহাবী (stepOrder: 1) থেকে সংকলক ইমাম পর্যন্ত মূল সনদের প্রতিটি স্তরের রাবীকে ক্রমানুসারে যুক্ত করবেন।

৩. **রিজাল কিতাব বনাম সহীহ হুকুম ও কিতাবের তালিকা:**
   - তারীখুল কাবীর (ইমাম বুখারী) হলো রিজাল/ইতিহাস গ্রন্থ—সহীহ বুখারী নয়। সেখানে সনদ উল্লেখ থাকার অর্থ কখনোই ইমাম বুখারীর "সহীহ" বলা নয়; otherBookReferences-এ এটি থাকলে অবশ্যই মানের ঘরে "রিজাল গ্রন্থ (সহীহ হুকুম নয়)" লিখবেন।
   - Dossier-এ থাকা প্রতিটি যাচাইকৃত কিতাব (যেমন মুসনাদ আহমাদ, মুসতাদরাক, তাবারানী, তারীখুল কাবীর, সিলসিলাহ যয়ীফাহ/সহীহাহ) নির্ভুল নম্বরসহ otherBookReferences-এ অন্তর্ভুক্ত করবেন।

৪. **মুহাদ্দিসগণের প্রকৃত রায় ও ইখতিলাফ:**
   - শায়খ আলবানী, শু'আইব আল-আরনাউত, ইমাম হাকিম, যাহাবী, ইবনুল মাদীনী, ইবনে হাজার প্রমুখের রায় হুবহু Dossier অনুযায়ী লিখবেন—একজনের রায় উল্টো করে সহীহ বা যয়ীফের দিকে নেবেন না।
   - Dossier-এ কোনো পক্ষ সহীহ/হাসান এবং অন্য পক্ষ (যেমন আলবানী বা শু'আইব আল-আরনাউত) যয়ীফ বললে কখনোই ruling.gradeCode হিসেবে "sahih" দেবেন না এবং কখনোই "কোনো ইখতিলাফ নেই" লিখবেন না; বরং অবশ্যই ruling.gradeCode হিসেবে "disputed" (বা যয়ীফ প্রবল হলে "daif") ব্যবহার করে উভয় পক্ষের মতামত ও রাবীগত কারণ স্পষ্টভাবে লিখবেন।

৫. **ভাষা, অনুরূপ হাদিস ও পরিমিত দৈর্ঘ্য:**
   - ১০০% বিশুদ্ধ বাংলা ও প্রামাণ্য আরবি ব্যবহার করবেন। কোনো ওয়েবসাইটের নাম বা URL কখনোই লিখবেন না।
   - যয়ীফ, বিতর্কিত বা জাল হাদিসের ক্ষেত্রে একই অর্থে বা বিষয়ে কোনো প্রামাণ্য সহীহ বা হাসান হাদিস আছে কি না তা similarAuthenticHadith অংশে সংক্ষেপে দেবেন।
   - **সততা ও সংক্ষিপ্ততা (Zero Fabrication & Concise JSON):** ডসিয়ারে পূর্ণ মধ্যবর্তী সনদ না থাকলে অনুমান করে অন্য হাদিসের রাবী জুড়ে দেবেন না; কেবল ডসিয়ারে নিশ্চিতভাবে প্রাপ্ত সংকলক, সাহাবী ও আলোচিত রাবীই উল্লেখ করবেন এবং পূর্ণ সনদের জন্য মূল কিতাবের নম্বর উল্লেখ করবেন। প্রতিটি অনুচ্ছেদ-ভিত্তিক ফিল্ড (summaryBn, hadithExplanationBn, weaknessOrReasonDetailsBn ইত্যাদি) ২-৪টি স্পষ্ট ও তথ্যবহুল বাক্যে সীমিত রাখবেন; otherBookReferences ও muhaddithOpinions সর্বোচ্চ ৫-৬টি এবং ilalChecks ও hadithLessons ৩-৪টি রাখবেন।

উত্তরটি অবশ্যই কেবল নির্ধারিত JSON স্কিমা অনুযায়ী বৈধ JSON অবজেক্ট আকারে দিবেন।`;

const VERIFICATION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  required: [
    "status",
    "primaryBookBn",
    "ruling",
    "subClassification",
    "hadith",
    "primaryChains",
    "weaknessOrReasonDetailsBn",
    "narratorResearchNotesBn",
    "ilalChecks",
    "scholarlyDisagreementBn",
    "muhaddithOpinions",
    "otherBookReferences",
    "rijalChain",
    "hadithExplanationBn",
    "hadithLessons",
    "practicalTakeawayBn",
    "similarAuthenticHadith",
    "finalUsability",
    "clarificationNotesBn",
  ],
  properties: {
    status: { type: Type.STRING, description: "One of: found, partial, not_found" },
    primaryBookBn: { type: Type.STRING },
    ruling: {
      type: Type.OBJECT,
      required: ["gradeCode", "labelBn", "labelAr", "summaryBn", "isnadStatusBn"],
      properties: {
        gradeCode: {
          type: Type.STRING,
          description:
            "One of: sahih, hasan, daif, mawdu, disputed, weak_chain_authentic_meaning, unverified",
        },
        labelBn: { type: Type.STRING },
        labelAr: { type: Type.STRING },
        summaryBn: { type: Type.STRING },
        isnadStatusBn: { type: Type.STRING },
      },
    },
    subClassification: {
      type: Type.OBJECT,
      required: [
        "subGradeBn",
        "subGradeAr",
        "transmissionTypeBn",
        "attributionTypeBn",
        "chainContinuityTypeBn",
        "explanationBn",
      ],
      properties: {
        subGradeBn: { type: Type.STRING },
        subGradeAr: { type: Type.STRING },
        transmissionTypeBn: { type: Type.STRING },
        attributionTypeBn: { type: Type.STRING },
        chainContinuityTypeBn: { type: Type.STRING },
        explanationBn: { type: Type.STRING },
      },
    },
    hadith: {
      type: Type.OBJECT,
      required: ["arabicMatn", "arabicIsnad", "bengaliTranslation", "narratorSahabi", "topicBn"],
      properties: {
        arabicMatn: { type: Type.STRING },
        arabicIsnad: {
          type: Type.STRING,
          description:
            "Classical Arabic script ONLY (never Bengali). Complete verbatim classical Arabic isnad chain from compiler/imam to Sahabi if 100% verified; otherwise state ONLY the verified compiler and Sahabi link in Arabic without inventing intermediate narrators.",
        },
        bengaliTranslation: { type: Type.STRING },
        englishTranslation: { type: Type.STRING },
        narratorSahabi: { type: Type.STRING },
        topicBn: { type: Type.STRING },
      },
    },
    primaryChains: {
      type: Type.ARRAY,
      description: "Verified primary isnad chains with every narrator included accurately.",
      items: {
        type: Type.OBJECT,
        required: ["bookAndNumberBn", "chainTextBn"],
        properties: {
          bookAndNumberBn: { type: Type.STRING },
          chainTextBn: { type: Type.STRING },
          noteBn: { type: Type.STRING },
        },
      },
    },
    weaknessOrReasonDetailsBn: { type: Type.STRING },
    narratorResearchNotesBn: { type: Type.STRING },
    ilalChecks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["checkNameBn", "statusBn", "detailsBn"],
        properties: {
          checkNameBn: { type: Type.STRING },
          statusBn: { type: Type.STRING },
          detailsBn: { type: Type.STRING },
        },
      },
    },
    scholarlyDisagreementBn: { type: Type.STRING },
    muhaddithOpinions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["scholarBn", "rulingBn", "detailsBn"],
        properties: {
          scholarBn: { type: Type.STRING },
          rulingBn: { type: Type.STRING },
          detailsBn: { type: Type.STRING },
        },
      },
    },
    otherBookReferences: {
      type: Type.ARRAY,
      description:
        "Verified hadith collections and Rijal/history sources where this exact hadith is genuinely documented, with verified volume/page and hadith numbers from the research dossier.",
      items: {
        type: Type.OBJECT,
        required: ["bookNameBn", "hadithNumber", "gradeBn"],
        properties: {
          bookNameBn: { type: Type.STRING },
          chapterOrVolumeBn: { type: Type.STRING },
          hadithNumber: { type: Type.STRING },
          gradeBn: { type: Type.STRING },
        },
      },
    },
    rijalChain: {
      type: Type.ARRAY,
      description:
        "Complete ordered list of EVERY narrator matching the primary Arabic isnad from the Sahabi (stepOrder 1) up to the Compiler Imam, with exact names and verified Jarh wa Ta'dil.",
      items: {
        type: Type.OBJECT,
        required: [
          "stepOrder",
          "nameBn",
          "nameAr",
          "roleOrIdentityBn",
          "tabaqahBn",
          "deathYearHijri",
          "gradeBn",
          "gradeCode",
          "scholarEvaluationBn",
          "connectionNoteBn",
        ],
        properties: {
          stepOrder: { type: Type.INTEGER },
          nameBn: { type: Type.STRING },
          nameAr: { type: Type.STRING },
          roleOrIdentityBn: { type: Type.STRING },
          tabaqahBn: { type: Type.STRING },
          deathYearHijri: { type: Type.STRING },
          gradeBn: { type: Type.STRING },
          gradeCode: { type: Type.STRING },
          scholarEvaluationBn: { type: Type.STRING },
          connectionNoteBn: { type: Type.STRING },
        },
      },
    },
    hadithExplanationBn: { type: Type.STRING },
    hadithLessons: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["titleBn", "detailBn"],
        properties: {
          titleBn: { type: Type.STRING },
          detailBn: { type: Type.STRING },
        },
      },
    },
    practicalTakeawayBn: { type: Type.STRING },
    similarAuthenticHadith: {
      type: Type.OBJECT,
      required: ["hasAuthenticAlternative", "summaryNoteBn", "items"],
      properties: {
        hasAuthenticAlternative: { type: Type.BOOLEAN },
        summaryNoteBn: { type: Type.STRING },
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            required: ["titleBn", "bengaliSummaryBn", "referenceBn", "gradeBn"],
            properties: {
              titleBn: { type: Type.STRING },
              arabicText: { type: Type.STRING },
              bengaliSummaryBn: { type: Type.STRING },
              referenceBn: { type: Type.STRING },
              gradeBn: { type: Type.STRING },
            },
          },
        },
      },
    },
    finalUsability: {
      type: Type.OBJECT,
      required: ["chainGradeBn", "usabilityStatusBn", "specialNoteBn"],
      properties: {
        chainGradeBn: { type: Type.STRING },
        usabilityStatusBn: { type: Type.STRING },
        specialNoteBn: { type: Type.STRING },
      },
    },
    clarificationNotesBn: { type: Type.STRING },
  },
};

function checkVerificationCompleteness(obj: Record<string, unknown>): string | null {
  const ruling = obj.ruling as Record<string, unknown> | undefined;
  const sub = obj.subClassification as Record<string, unknown> | undefined;
  const hadith = obj.hadith as Record<string, unknown> | undefined;
  const similar = obj.similarAuthenticHadith as Record<string, unknown> | undefined;
  const rijalChain = obj.rijalChain;
  const status = typeof obj.status === "string" ? obj.status : "";
  const gradeCode = typeof ruling?.gradeCode === "string" ? ruling.gradeCode.toLowerCase() : "";

  if (!ruling || typeof ruling.labelBn !== "string" || !ruling.labelBn.trim()) return "ruling.labelBn";
  if (typeof ruling.summaryBn !== "string" || !ruling.summaryBn.trim()) return "ruling.summaryBn";
  if (!sub || typeof sub.subGradeBn !== "string") return "subClassification.subGradeBn";
  if (!hadith) return "hadith";
  if (typeof obj.weaknessOrReasonDetailsBn !== "string") return "weaknessOrReasonDetailsBn";
  if (typeof obj.hadithExplanationBn !== "string") return "hadithExplanationBn";
  if (!similar || typeof similar.summaryNoteBn !== "string" || !Array.isArray(similar.items)) {
    return "similarAuthenticHadith";
  }
  if (!Array.isArray(obj.otherBookReferences)) return "otherBookReferences";
  if (!Array.isArray(rijalChain)) return "rijalChain(notArray)";
  if (
    status === "found" &&
    gradeCode !== "mawdu" &&
    gradeCode !== "notfound" &&
    gradeCode !== "unverified" &&
    rijalChain.length < 1
  ) {
    return `rijalChain.length=${rijalChain.length}`;
  }
  return null;
}

function isRateLimitError(err: unknown): boolean {
  const errObj = err as { status?: number; message?: string };
  const msg = errObj?.message ?? "";
  return errObj?.status === 429 || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429");
}

function isModelNotFoundError(err: unknown): boolean {
  const errObj = err as { status?: number; message?: string };
  const msg = errObj?.message ?? "";
  return errObj?.status === 404 || msg.includes("NOT_FOUND");
}

function isTimeoutOrAbortError(err: unknown): boolean {
  const errObj = err as { name?: string; message?: string };
  const msg = (errObj?.message ?? "").toLowerCase();
  return (
    errObj?.name === "TimeoutError" ||
    errObj?.name === "AbortError" ||
    msg.includes("aborted") ||
    msg.includes("timed out")
  );
}

function isTransientUnavailableError(err: unknown): boolean {
  const errObj = err as { status?: number; message?: string };
  const msg = (errObj?.message ?? "").toLowerCase();
  return (
    errObj?.status === 500 ||
    errObj?.status === 502 ||
    errObj?.status === 503 ||
    errObj?.status === 504 ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("deadline_exceeded") ||
    msg.includes("overloaded") ||
    msg.includes("503") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout")
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithSmartFallback<T>(
  attempts: Array<{ label: string; isSearch?: boolean; delayBeforeMs?: number; run: () => Promise<T> }>,
  maxTotalMs = 48000
): Promise<T> {
  const startedAt = Date.now();
  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.isSearch && Date.now() < searchGroundingCooldownUntil) {
      continue;
    }
    if (lastError && Date.now() - startedAt > maxTotalMs) {
      break;
    }
    if (attempt.delayBeforeMs && attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }
    try {
      return await attempt.run();
    } catch (err) {
      lastError = err;
      const errObj = err as { status?: number; message?: string; name?: string };
      const retryReason = isTimeoutOrAbortError(err) ? "504-timeout" : (errObj?.status ?? errObj?.name ?? "retry");
      logPerf(`[Gemini Retry: ${attempt.label}] reason=${retryReason}`);
      if (isRateLimitError(err)) {
        if (attempt.isSearch) {
          searchGroundingCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
        }
        continue;
      }
      if (
        isTransientUnavailableError(err) ||
        isModelNotFoundError(err) ||
        isTimeoutOrAbortError(err)
      ) {
        continue;
      }
      if (errObj?.message?.includes("INCOMPLETE_JSON")) {
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export function formatApiError(err: unknown): { statusCode: number; message: string } {
  if (err instanceof ServiceHttpError) {
    return { statusCode: err.statusCode, message: err.message };
  }
  const errObj = err as { status?: number; message?: string; name?: string };
  const rawMessage = errObj?.message || "হাদিস যাচাই করতে অপ্রত্যাশিত ত্রুটি হয়েছে।";
  const status = errObj?.status;

  if (isTimeoutOrAbortError(err)) {
    return {
      statusCode: 504,
      message: "যাচাই করতে নির্ধারিত সময়ের বেশি লেগেছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
    };
  }
  if (status === 403 || rawMessage.includes("PERMISSION_DENIED") || rawMessage.includes("API_KEY_INVALID")) {
    return {
      statusCode: 403,
      message: "API Key সঠিক নয় বা অনুমোদন পায়নি। দয়া করে Environment Variables-এ GEMINI_API_KEY পরীক্ষা করুন।",
    };
  }
  if (isRateLimitError(err)) {
    return {
      statusCode: 429,
      message:
        "বর্তমান API Key-র ফ্রি কোটা বা রেট-লিমিট পূর্ণ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা উচ্চতর কোটার API Key যুক্ত করুন।",
    };
  }
  if (isTransientUnavailableError(err)) {
    return {
      statusCode: 503,
      message:
        "এআই সার্ভারে সাময়িকভাবে অতিরিক্ত চাপ রয়েছে (503)। বিকল্প মডেলের মাধ্যমেও সাড়া পাওয়া যায়নি—অনুগ্রহ করে কয়েক মুহূর্ত পর আবার চেষ্টা করুন।",
    };
  }
  if (rawMessage.includes("INCOMPLETE_JSON")) {
    return {
      statusCode: 502,
      message: "হাদিস বিশ্লেষণ সম্পূর্ণ গঠন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
    };
  }
  if (rawMessage.includes("GEMINI_API_KEY")) {
    return {
      statusCode: 500,
      message: "সার্ভারে GEMINI_API_KEY কনফিগার করা নেই। দয়া করে হোস্টিং-এর Environment Variables-এ GEMINI_API_KEY যুক্ত করুন।",
    };
  }
  return {
    statusCode: 500,
    message: rawMessage,
  };
}

function logPerf(msg: string) {
  console.info(msg);
}

function stripArabicDiacritics(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

function getMatnSnippetForSearch(arabicText: string): string {
  const cleaned = arabicText.replace(/[\u064B-\u065F\u0670\u0640]/g, "").trim();
  const markerMatch = cleaned.match(/(?:قال|يقول|ﷺ)\s*[:：«"]?\s*(.+)$/);
  const candidate = markerMatch ? markerMatch[1] : cleaned;
  const words = candidate
    .replace(/[^\u0621-\u064A\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  return words.slice(0, 6).join(" ");
}

async function extractArabicSearchKey(ai: GoogleGenAI, query: string): Promise<string | null> {
  const arabicLetters = stripArabicDiacritics(query).match(/[\u0621-\u064A]/g);
  if (arabicLetters && arabicLetters.length >= 10) {
    const key = getMatnSnippetForSearch(query);
    if (key.length >= 6) return key;
  }

  try {
    const resp = await ai.models.generateContent({
      model: FALLBACK_MODEL,
      contents: `Extract ONLY a short 3 to 6 word classical Arabic hadith matn search phrase for this query (no diacritics, no explanation, Arabic words only): "${query}"`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        abortSignal: AbortSignal.timeout(4500),
      },
    });
    const words = (resp.text ?? "")
      .replace(/[^\u0621-\u064A\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2);
    return words.length > 0 ? words.slice(0, 6).join(" ") : null;
  } catch {
    return null;
  }
}

interface HdithResultItem {
  text?: string;
  rawi?: string;
  muhaddith?: string;
  source?: string;
  page?: string;
  degree?: string;
}

async function queryHdithResultsOnce(searchPhrase: string, timeoutMs: number): Promise<HdithResultItem[]> {
  const url = `https://hdith.com/?s=${encodeURIComponent(searchPhrase)}`;
  const resp = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!resp.ok) {
    return [];
  }
  const html = await resp.text();
  const match = html.match(/<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/);
  if (!match) {
    return [];
  }
  const parsed = JSON.parse(match[1]) as { props?: { results?: HdithResultItem[] } };
  const results = parsed?.props?.results;
  return Array.isArray(results) ? results : [];
}

async function fetchStructuredTakhrijRecords(
  arabicKey: string
): Promise<{ dossierText: string; sixBookMatch: { edition: string; num: string; labelAr: string } | null } | null> {
  const t0 = Date.now();
  try {
    let results = await queryHdithResultsOnce(arabicKey, 4000);
    let effectiveSearchKey = arabicKey;

    if (results.length === 0) {
      const words = arabicKey.split(/\s+/).filter((w) => w.length >= 2);
      if (words.length >= 4) {
        const shortKey = words.slice(0, 3).join(" ");
        results = await queryHdithResultsOnce(shortKey, 3500);
        if (results.length > 0) {
          effectiveSearchKey = shortKey;
        }
      }
    }

    if (results.length === 0) {
      logPerf(`[StructuredTakhrij] 0 results ms=${Date.now() - t0}`);
      return null;
    }

    const keyTokens = stripArabicDiacritics(effectiveSearchKey)
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    const scored = results
      .map((item) => {
        const normText = stripArabicDiacritics(item.text ?? "");
        const hits = keyTokens.filter((tok) => normText.includes(tok)).length;
        return { item, hits };
      })
      .filter(({ hits }) => (keyTokens.length >= 2 ? hits >= Math.min(2, keyTokens.length) : hits >= 1));

    const chosen = (scored.length > 0 ? scored.map((s) => s.item) : results).slice(0, 12);

    const sixBookSources: Array<{ match: string; edition: string; labelAr: string }> = [
      { match: "صحيح البخاري", edition: "ara-bukhari", labelAr: "صحيح البخاري" },
      { match: "صحيح مسلم", edition: "ara-muslim", labelAr: "صحيح مسلم" },
      { match: "سنن أبي داود", edition: "ara-abudawud", labelAr: "سنن أبي داود" },
      { match: "سنن الترمذي", edition: "ara-tirmidhi", labelAr: "جامع الترمذي" },
      { match: "سنن النسائي", edition: "ara-nasai", labelAr: "سنن النسائي" },
      { match: "سنن ابن ماجه", edition: "ara-ibnmajah", labelAr: "سنن ابن ماجه" },
    ];
    let sixBookMatch: { edition: string; num: string; labelAr: string } | null = null;
    for (const item of chosen) {
      const src = item.source ?? "";
      const pg = toAsciiDigits(item.page ?? "").trim();
      const numOnly = pg.match(/^\d{1,5}$/)?.[0];
      if (!numOnly) continue;
      const found = sixBookSources.find((s) => src.includes(s.match));
      if (found) {
        sixBookMatch = { edition: found.edition, num: numOnly, labelAr: found.labelAr };
        break;
      }
    }

    const lines = chosen.map((r, idx) => {
      const cleanText = (r.text ?? "").replace(/https?:\/\/\S+/g, "").trim();
      let cleanDegree = (r.degree ?? "-").replace(/https?:\/\/\S+/g, "").trim();
      // Prevent truncated trailing fragments like "قلت لا" from misleading the compiler into reversing Dhahabi's verdict
      if (/\]\s*قلت\s+لا\s*$/.test(cleanDegree)) {
        cleanDegree = cleanDegree.replace(
          /\]\s*قلت\s+لا\s*$/,
          "] (نقل منقوص؛ راجع حكم الذهبي الصحيح في تلخيص المستدرك)"
        );
      }
      return `${idx + 1}. المتن: ${cleanText} | الصحابي/الراوي: ${r.rawi ?? "-"} | المحدث: ${r.muhaddith ?? "-"} | الكتاب: ${r.source ?? "-"} | الرقم/الصفحة: ${r.page ?? "-"} | الحكم: ${cleanDegree}`;
    });

    logPerf(`[StructuredTakhrij] ok count=${lines.length} ms=${Date.now() - t0}`);
    return { dossierText: lines.join("\n"), sixBookMatch };
  } catch (err) {
    const reason = isTimeoutOrAbortError(err) ? "504-timeout" : ((err as { name?: string })?.name ?? "error");
    logPerf(`[StructuredTakhrij] skipped ms=${Date.now() - t0} reason=${reason}`);
    return null;
  }
}

async function fetchGeminiGoogleSearchDossier(ai: GoogleGenAI, query: string): Promise<string | null> {
  if (Date.now() < searchGroundingCooldownUntil) {
    return null;
  }

  const searchPrompt = `ابحث بالعربية عن التخريج الحديثي الدقيق لهذا الحديث أو المرجع:
"${query}"

أجب بإيجاز شديد ودقة (في حدود 350 كلمة باللغة العربية) بالحقائق المؤكدة من نتائج البحث فقط:
1. المتن العربي الصحيح.
2. الإسناد العربي الكامل حرفياً في المصدر الأصلي (مثل مسند أحمد) دون إسقاط أي راوٍ أو تبديل أسماء.
3. أرقام الأحاديث المؤكدة فقط (مثل مسند أحمد طبعة الرسالة، الطبراني، الحاكم، التاريخ الكبير للبخاري مع التنبيه أنه كتاب رجال وليس الصحيح، إلخ).
4. حال الرواة المختلف فيهم (الجهالة أو التفرد أو الاضطراب في الاسم وتوثيق ابن حبان وكلام ابن المديني).
5. انقل نص حكم العلماء والمحققين حرفياً بالعربية قدر الإمكان: نص حكم الألباني (وهل هو في السلسلة الصحيحة أم الضعيفة برقم الحديث)، ونص حكم شعيب الأرناؤوط في حاشية المسند (هل قال إسناده ضعيف أم حسن)، وحكم الحاكم والذهبي وابن المديني، وإثبات الخلاف إن وُجد.
6. إن كان ضعيفاً أو مختلفاً فيه أو موضوعاً: حديث صحيح أو حسن بديل في نفس المعنى مع مرجعه باختصار.`;

  const searchAttempts: Array<{ modelId: string; thinking: ThinkingLevel; timeoutMs: number }> = [
    { modelId: PRIMARY_MODEL, thinking: ThinkingLevel.LOW, timeoutMs: 15000 },
    { modelId: FALLBACK_MODEL, thinking: ThinkingLevel.LOW, timeoutMs: 13000 },
  ];

  let allRateLimited = true;
  for (const attempt of searchAttempts) {
    const t0 = Date.now();
    try {
      const resp = await ai.models.generateContent({
        model: attempt.modelId,
        contents: searchPrompt,
        config: {
          systemInstruction: GROUNDED_RESEARCH_SYSTEM_INSTRUCTION,
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: attempt.thinking },
          abortSignal: AbortSignal.timeout(attempt.timeoutMs),
        },
      });
      allRateLimited = false;
      const text = (resp.text ?? "").trim();
      const chunksCount = resp.candidates?.[0]?.groundingMetadata?.groundingChunks?.length ?? 0;
      logPerf(`[Arabic Grounding Search: ${attempt.modelId}] ms=${Date.now() - t0} chars=${text.length} chunks=${chunksCount}`);
      if (text.length >= 120) {
        return text;
      }
    } catch (err) {
      const errObj = err as { status?: number; message?: string; name?: string };
      const reason = isTimeoutOrAbortError(err) ? "504-timeout" : (errObj?.status ?? errObj?.name ?? "retry");
      logPerf(`[Arabic Search Fallback: ${attempt.modelId}] ms=${Date.now() - t0} reason=${reason}`);
      if (isRateLimitError(err)) {
        continue;
      }
      allRateLimited = false;
      if (isTimeoutOrAbortError(err)) {
        continue;
      }
      if (!isTransientUnavailableError(err) && !isModelNotFoundError(err)) {
        return null;
      }
    }
  }
  if (allRateLimited) {
    searchGroundingCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
  }
  return null;
}

function toAsciiDigits(text: string): string {
  return text.replace(/[০-৯]/g, (ch) => String("০১২৩৪৫৬৭৮৯".indexOf(ch)));
}

async function fetchSixBookByEditionAndNumber(
  edition: string,
  hadithNum: string,
  labelAr: string
): Promise<string | null> {
  const t0 = Date.now();
  try {
    const resp = await fetch(
      `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${edition}/${hadithNum}.min.json`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as { hadiths?: Array<{ hadithnumber?: number; text?: string }> };
    const text = data?.hadiths?.[0]?.text?.trim();
    if (!text) return null;
    logPerf(`[SixBooksAPI] ${edition}#${hadithNum} ms=${Date.now() - t0}`);
    return `[النص والإسناد الحرفي من ${labelAr} رقم ${hadithNum}]\n${text}`;
  } catch {
    return null;
  }
}

async function fetchSixBooksByNumber(query: string): Promise<string | null> {
  const normalized = toAsciiDigits(query).toLowerCase();
  const numMatch = normalized.match(/\b(\d{1,5})\b/);
  if (!numMatch) return null;
  const hadithNum = numMatch[1];

  const bookMap: Array<{ patterns: string[]; edition: string; labelAr: string }> = [
    { patterns: ["bukhari", "বুখারী", "বুখারি", "البخاري"], edition: "ara-bukhari", labelAr: "صحيح البخاري" },
    { patterns: ["muslim", "মুসলিম", "مسلم"], edition: "ara-muslim", labelAr: "صحيح مسلم" },
    { patterns: ["dawud", "dawood", "দাউদ", "أبي داود", "ابو داود"], edition: "ara-abudawud", labelAr: "سنن أبي داود" },
    { patterns: ["tirmidhi", "তিরমিযী", "তিরমিজি", "الترمذي"], edition: "ara-tirmidhi", labelAr: "جامع الترمذي" },
    { patterns: ["nasai", "nasa'i", "নাসাঈ", "নাসায়ী", "النسائي"], edition: "ara-nasai", labelAr: "سنن النسائي" },
    { patterns: ["majah", "মাজাহ", "মাজা", "ابن ماجه"], edition: "ara-ibnmajah", labelAr: "سنن ابن ماجه" },
    { patterns: ["malik", "muwatta", "মুয়াত্তা", "মুয়াত্তা", "مالك"], edition: "ara-malik", labelAr: "موطأ مالك" },
  ];

  const matchedBook = bookMap.find((b) => b.patterns.some((p) => normalized.includes(p)));
  if (!matchedBook) return null;

  return fetchSixBookByEditionAndNumber(matchedBook.edition, hadithNum, matchedBook.labelAr);
}

async function auditArabicChainAndTakhrij(
  ai: GoogleGenAI,
  query: string,
  takhrijRecords: string
): Promise<string | null> {
  const prompt = `بناءً على السجلات الحديثية الموثقة التالية للحديث المطلوب، أجرِ تدقيقاً علمياً موجزاً باللغة العربية الفصحى (في حدود 250 كلمة):

السؤال/الحديث: "${query}"

السجلات الموثقة المستخرجة:
${takhrijRecords}

المطلوب بدقة وأمانة علمية:
1. الإسناد (صارم جداً): إذا ورد نص الإسناد الكامل حرفياً في السجلات أعلاه فانقله بالترتيب الصحيح من المصنِّف حتى الصحابي دون إسقاط أي راوٍ. أما إذا لم يرد السند الوسيط حرفياً في السجلات أعلاه، فإياك أن تذكر أي راوٍ وسطي من حفظك (حتى لا تخطئ في اسم راوٍ)، بل اكتفِ حرفياً بـ"المخرِّج عن الصحابي المذكور في السجلات فقط".
2. قاعدة الصحابة والرواة: الصحابة كلهم عدول فلا تصف صحابياً بالجهالة أبداً؛ وإنما تنسب الجهالة أو الاضطراب أو التفرد إلى التابعي أو من دونه من الرواة مع أقوال أئمة الجرح والتعديل فيهم.
3. حرّر أقوال المحققين والمصادر بدقة: نبّه على أن "التاريخ الكبير للبخاري" كتاب رجال لا تصحيح، واذكر جميع الكتب والأرقام المؤكدة في السجلات (مثل مسند أحمد، المستدرك، الطبراني إن ثبت، التاريخ الكبير، السلسلة الضعيفة/الصحيحة)، وموقف الحاكم والذهبي والألباني وشعيب الأرناؤوط وإثبات الخلاف إن وُجد.
4. لا تخمّن أي رقم غير مؤكد، ولا تذكر أسماء مواقع.`;

  const auditAttempts: Array<{ modelId: string; thinking: ThinkingLevel; timeoutMs: number }> = [
    { modelId: FALLBACK_MODEL, thinking: ThinkingLevel.LOW, timeoutMs: 14000 },
    ...(Date.now() >= primaryModelCooldownUntil
      ? [{ modelId: PRIMARY_MODEL, thinking: ThinkingLevel.LOW, timeoutMs: 15000 }]
      : []),
  ];

  for (const attempt of auditAttempts) {
    const t0 = Date.now();
    try {
      const resp = await ai.models.generateContent({
        model: attempt.modelId,
        contents: prompt,
        config: {
          systemInstruction: GROUNDED_RESEARCH_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: attempt.thinking },
          abortSignal: AbortSignal.timeout(attempt.timeoutMs),
        },
      });
      const text = (resp.text ?? "").trim();
      logPerf(`[ArabicAudit: ${attempt.modelId}] ms=${Date.now() - t0} chars=${text.length}`);
      if (text.length >= 100) return text;
    } catch (err) {
      const errObj = err as { status?: number; name?: string };
      const reason = isTimeoutOrAbortError(err) ? "504-timeout" : (errObj?.status ?? errObj?.name ?? "retry");
      logPerf(`[ArabicAudit Fallback: ${attempt.modelId}] ms=${Date.now() - t0} reason=${reason}`);
      if (attempt.modelId === PRIMARY_MODEL && (isTransientUnavailableError(err) || isTimeoutOrAbortError(err))) {
        primaryModelCooldownUntil = Date.now() + PRIMARY_COOLDOWN_MS;
      }
    }
  }
  return null;
}

async function fetchArabicSearchDossier(ai: GoogleGenAI, query: string): Promise<string | null> {
  const [sixBookDirectInitial, arabicKey] = await Promise.all([
    fetchSixBooksByNumber(query),
    extractArabicSearchKey(ai, query),
  ]);
  let sixBookDirect = sixBookDirectInitial;

  const effectiveKey =
    arabicKey || (sixBookDirect ? getMatnSnippetForSearch(sixBookDirect) : null);

  const [takhrijRes, googleSearchRes] = await Promise.allSettled([
    effectiveKey ? fetchStructuredTakhrijRecords(effectiveKey) : Promise.resolve(null),
    fetchGeminiGoogleSearchDossier(ai, query),
  ]);

  const takhrijObj = takhrijRes.status === "fulfilled" ? takhrijRes.value : null;
  let gSearch = googleSearchRes.status === "fulfilled" ? googleSearchRes.value : null;

  // If user searched by text and structured records found a Six-Books number, fetch the verbatim text + isnad in ~200ms
  if (!sixBookDirect && takhrijObj?.sixBookMatch) {
    sixBookDirect = await fetchSixBookByEditionAndNumber(
      takhrijObj.sixBookMatch.edition,
      takhrijObj.sixBookMatch.num,
      takhrijObj.sixBookMatch.labelAr
    );
  }

  // If Google Search is unavailable and we don't already have the verbatim Six-Books text, run a fast Arabic audit
  if (!gSearch && !sixBookDirect && takhrijObj?.dossierText) {
    gSearch = await auditArabicChainAndTakhrij(ai, query, takhrijObj.dossierText);
  }

  const parts: string[] = [];
  if (sixBookDirect) parts.push(sixBookDirect);
  if (takhrijObj?.dossierText) {
    parts.push(`[السجلات الحديثية الموثقة لأحكام المحدثين والأرقام]\n${takhrijObj.dossierText}`);
  }
  if (gSearch) {
    parts.push(`[التدقيق الحديثي الموثق]\n${gSearch}`);
  }
  return parts.length > 0 ? parts.join("\n\n") : null;
}

export async function verifyHadithQuery(rawQuery: unknown): Promise<Record<string, unknown>> {
  const query = typeof rawQuery === "string" ? rawQuery.trim() : "";

  if (!query) {
    throw new ServiceHttpError(400, "অনুগ্রহ করে কোনো হাদিস, অনুবাদ অথবা রেফারেন্স লিখুন।");
  }
  if (query.length > 4000) {
    throw new ServiceHttpError(400, "ইনপুট ৪০০০ অক্ষরের মধ্যে সীমাবদ্ধ রাখুন।");
  }

  const cacheKey = `deepv16::${query.toLowerCase()}`;
  const cached = verificationCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const startedAt = Date.now();
  logPerf(`=== START verifyHadithQuery ===`);
  const ai = getAiClient();

  // Stage 1: Parallel Six-Books API + Arabic takhrij records + Google Search grounding
  const arabicDossier = await fetchArabicSearchDossier(ai, query);
  logPerf(`Stage 1 done in ${Date.now() - startedAt}ms, hasDossier=${Boolean(arabicDossier)}`);

  // Stage 2: Compile strictly grounded dossier into complete Bengali JSON schema
  const compilationPrompt = arabicDossier
    ? `ব্যবহারকারীর মূল অনুসন্ধান:
"""
${query}
"""

নিচে যাচাইকৃত আরবি তাহকীক ডসিয়ার (VERIFIED ARABIC RESEARCH DOSSIER) দেওয়া হলো। এই ডসিয়ারে থাকা প্রতিটি হাদিস নম্বর, খণ্ড/পৃষ্ঠা, আরবি সনদ ও মুহাদ্দিসের প্রকৃত রায় হুবহু অনুসরণ করে বাংলায় সংক্ষিপ্ত কিন্তু পূর্ণাঙ্গ JSON রিপোর্ট তৈরি করুন।

গুরুত্বপূর্ণ নির্দেশনা:
- ডসিয়ারে পূর্ণ আরবি সনদ ([النص والإسناد الحرفي...] বা [تقرير البحث...]) থাকলে হুবহু সেই সনদ অনুসরণ করুন। আর যদি ডসিয়ারে পূর্ণ মধ্যবর্তী সনদ না থাকে (কেবল সংকলক ও সাহাবী থাকে), তবে কখনোই অনুমান করে অন্য হাদিসের মধ্যবর্তী রাবী যোগ করবেন না—বরং arabicIsnad-এ কেবল নিশ্চিত বর্ণনাসূত্র (যেমন সংকলক থেকে সাহাবী) লিখে noteBn-এ মূল কিতাবের নম্বর দ্রষ্টব্য দিন।
- ডসিয়ারে যদি কোনো মুহাদ্দিস "ضعيف" বা "إسناده ضعيف" বলে থাকেন এবং অন্য মুহাদ্দিস "صحيح" বা "حسن" বলে থাকেন, তবে অবশ্যই ruling.gradeCode হিসেবে "disputed" (মতভেদপূর্ণ) দিন এবং উভয় পক্ষের বক্তব্য ও রাবীগত কারণ স্পষ্টভাবে লিখুন।
- আরবি সনদ (arabicIsnad) সর্বদা সংকলক/ইমাম বা তাঁর উস্তাদ থেকে সাহাবীর দিকে লিখবেন, কখনোই উল্টো দিকে নয়। কোনো সাহাবীকে মাজহুল বলবেন না।
- ডসিয়ারে না থাকা অনিশ্চিত হাদিস নম্বর বানিয়ে লিখবেন না।

=== VERIFIED ARABIC RESEARCH DOSSIER ===
${arabicDossier}
=========================================`
    : `নিচের হাদিস, অনুবাদ বা রেফারেন্সটি অত্যন্ত সতর্কতা ও ইলমী আমানতদারিতার সাথে যাচাই করে কেবল বৈধ JSON আকারে দিন।

গুরুত্বপূর্ণ সতর্কতা (সার্চ ডসিয়ার পাওয়া যায়নি—তাই কোনো সংখ্যা বা মধ্যবর্তী রাবী অনুমান করবেন না):
- কোনো হাদিস নম্বর, খণ্ড/পৃষ্ঠা বা অজানা মধ্যবর্তী রাবী অনুমান করে লিখবেন না! কেবল ১০০% নিশ্চিত তথ্য লিখুন; যে নম্বর নিশ্চিত নয় সেখানে "নিশ্চিত নম্বর যাচাইযোগ্য নয়" লিখুন।
- আরবি সনদ (arabicIsnad) সর্বদা সংকলক/ইমাম বা তাঁর উস্তাদ থেকে সাহাবীর দিকে লিখবেন এবং আরবি নামের বানান নির্ভুল রাখুন। কোনো সাহাবীকে মাজহুল বলবেন না।
- তারীখুল কাবীর বা রিজাল কিতাবকে কখনোই ইমাম বুখারীর "সহীহ" হুকুম হিসেবে লিখবেন না।
- শায়খ আলবানী (সিলসিলাহ সহীহাহ বনাম যয়ীফাহ), শু'আইব আল-আরনাউত, হাকিম, যাহাবী ও ইবনুল মাদীনীর প্রকৃত অবস্থান ও মতভেদ নির্ভুলভাবে লিখুন। মতভেদ থাকলে অবশ্যই তা স্পষ্ট করে "disputed" বা প্রযোজ্য মান দিন।
- উত্তরে কোনো ওয়েবসাইটের নাম বা URL লিখবেন না।

ব্যবহারকারীর ইনপুট:
"""
${query}
"""`;

  async function runStructuredCompilation(
    modelId: string,
    thinkingLevel: ThinkingLevel,
    attemptTimeoutCapMs: number
  ) {
    const t0 = Date.now();
    const remainingBudgetMs = Math.max(12000, 54000 - (Date.now() - startedAt));
    const timeoutMs = Math.min(attemptTimeoutCapMs, remainingBudgetMs);
    try {
      const resp = await ai.models.generateContent({
        model: modelId,
        contents: compilationPrompt,
        config: {
          systemInstruction: BENGALI_COMPILATION_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: VERIFICATION_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel },
          abortSignal: AbortSignal.timeout(timeoutMs),
        },
      });
      const rawText = (resp.text ?? "").trim();
      logPerf(`[Stage 2 ${modelId}] ms=${Date.now() - t0} chars=${rawText.length}`);
      if (!rawText) {
        throw new Error("INCOMPLETE_JSON: empty response");
      }
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const missingField = checkVerificationCompleteness(parsed);
      if (missingField) {
        logPerf(`[Stage 2 Incomplete ${modelId}] reason=${missingField}`);
        throw new Error(`INCOMPLETE_JSON: ${missingField}`);
      }
      return parsed;
    } catch (err) {
      const errObj = err as { status?: number; message?: string; name?: string };
      const reason = isTimeoutOrAbortError(err) ? "504-timeout" : (errObj?.status ?? errObj?.name ?? "retry");
      logPerf(`[Stage 2 Retry ${modelId}] ms=${Date.now() - t0} reason=${reason}`);
      if (modelId === PRIMARY_MODEL && (isTransientUnavailableError(err) || isTimeoutOrAbortError(err))) {
        primaryModelCooldownUntil = Date.now() + PRIMARY_COOLDOWN_MS;
      }
      throw err;
    }
  }

  const primaryAlreadyCooldown = Date.now() < primaryModelCooldownUntil;
  const compilationAttempts = [
    ...(!primaryAlreadyCooldown
      ? [
          {
            label: "hydrogen-compile-json",
            run: () => runStructuredCompilation(PRIMARY_MODEL, ThinkingLevel.LOW, 20000),
          },
        ]
      : []),
    ...(arabicDossier
      ? [
          {
            label: "flash-lite-compile-json-fast",
            run: () => runStructuredCompilation(FALLBACK_MODEL, ThinkingLevel.LOW, 22000),
          },
          {
            label: "flash-lite-compile-json-retry-1",
            delayBeforeMs: 800,
            run: () => runStructuredCompilation(FALLBACK_MODEL, ThinkingLevel.LOW, 20000),
          },
          {
            label: "flash-lite-compile-json-retry-2",
            delayBeforeMs: 1600,
            run: () => runStructuredCompilation(FALLBACK_MODEL, ThinkingLevel.LOW, 18000),
          },
        ]
      : [
          {
            label: "flash-lite-compile-json-direct",
            run: () => runStructuredCompilation(FALLBACK_MODEL, ThinkingLevel.LOW, 24000),
          },
          {
            label: "flash-lite-compile-json-retry-1",
            delayBeforeMs: 800,
            run: () => runStructuredCompilation(FALLBACK_MODEL, ThinkingLevel.LOW, 20000),
          },
          {
            label: "flash-lite-compile-json-retry-2",
            delayBeforeMs: 1600,
            run: () => runStructuredCompilation(FALLBACK_MODEL, ThinkingLevel.LOW, 18000),
          },
        ]),
    ...(primaryAlreadyCooldown
      ? [
          {
            label: "hydrogen-compile-json-last-resort",
            run: () => runStructuredCompilation(PRIMARY_MODEL, ThinkingLevel.LOW, 16000),
          },
        ]
      : []),
  ];

  const parsed = await generateWithSmartFallback(
    compilationAttempts,
    Math.max(18000, 52000 - (Date.now() - startedAt))
  );

  const payload = {
    ...parsed,
    verifiedAt: new Date().toISOString(),
    queryText: query,
  };

  verificationCache.set(cacheKey, {
    payload,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return payload;
}

export async function askHadithFollowup(input: {
  question?: unknown;
  contextSummary?: unknown;
  originalQuery?: unknown;
}): Promise<{ answerBn: string }> {
  const question = typeof input.question === "string" ? input.question.trim() : "";
  const contextSummary =
    typeof input.contextSummary === "string" ? input.contextSummary.trim() : "";
  const originalQuery =
    typeof input.originalQuery === "string" ? input.originalQuery.trim() : "";

  if (!question) {
    throw new ServiceHttpError(400, "আপনার প্রশ্নটি লিখুন।");
  }
  if (question.length > 1500) {
    throw new ServiceHttpError(400, "প্রশ্নটি ১৫০০ অক্ষরের মধ্যে রাখুন।");
  }

  const ai = getAiClient();
  const arabicKey = await extractArabicSearchKey(ai, `${originalQuery} ${question}`.trim());
  const takhrijObj = arabicKey ? await fetchStructuredTakhrijRecords(arabicKey) : null;

  const contents = `প্রাথমিকভাবে প্রদত্ত যাচাইকৃত তথ্য ও হাদিসের মূল প্রসঙ্গের আলোকে উত্তর দিন। কোনো ইমামের (যেমন ইবনুল মাদীনী, ইবনে মাঈন, নাসাঈ, আলবানী বা আরনাউত) জারহ-তাদীল বা বক্তব্য সম্পর্কে আপনি ১০০% নিশ্চিত না হলে কখনোই অনুমান করে বলবেন না যে তিনি "সিকাহ বলেছেন" বা "সহীহ বলেছেন"—অনিশ্চিত হলে স্পষ্ট করে বলুন যে নির্দিষ্ট উক্তিটি তাৎক্ষণিকভাবে যাচাই করা যায়নি। কোনো ওয়েবসাইটের নাম বা URL লিখবেন না।

মূল হাদিস/রেফারেন্স: ${originalQuery}
যাচাইকৃত সারসংক্ষেপ: ${contextSummary}
${takhrijObj?.dossierText ? `সংরক্ষিত তাখরীজ তথ্য:\n${takhrijObj.dossierText}\n` : ""}ব্যবহারকারীর ফলো-আপ প্রশ্ন: ${question}`;

  const sysInst =
    "أنت باحث متخصص في علم الحديث والرجال. التزم بأقصى درجات الأمانة العلمية: لا تنسب أبداً توثيقاً أو تضعيفاً أو قولاً لإمام من أئمة الجرح والتعديل (مثل ابن المديني أو ابن معين أو النسائي أو الألباني) بالتخمين إذا لم تكن متأكداً منه 100% أو لم يرد في النصوص الموثقة. أجب باللغة البنغالية الفصحى دون ذكر أسماء مواقع.";

  const response = await generateWithSmartFallback([
    {
      label: "followup-hydrogen-search",
      isSearch: true,
      run: () =>
        ai.models.generateContent({
          model: PRIMARY_MODEL,
          contents,
          config: {
            systemInstruction: sysInst,
            tools: [{ googleSearch: {} }],
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: AbortSignal.timeout(14000),
          },
        }),
    },
    ...(Date.now() >= primaryModelCooldownUntil
      ? [
          {
            label: "followup-hydrogen-direct",
            run: () =>
              ai.models.generateContent({
                model: PRIMARY_MODEL,
                contents,
                config: {
                  systemInstruction: sysInst,
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                  abortSignal: AbortSignal.timeout(16000),
                },
              }),
          },
        ]
      : []),
    {
      label: "followup-lite-direct",
      run: () =>
        ai.models.generateContent({
          model: FALLBACK_MODEL,
          contents,
          config: {
            systemInstruction: sysInst,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: AbortSignal.timeout(18000),
          },
        }),
    },
    {
      label: "followup-lite-retry",
      delayBeforeMs: 1000,
      run: () =>
        ai.models.generateContent({
          model: FALLBACK_MODEL,
          contents,
          config: {
            systemInstruction: sysInst,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: AbortSignal.timeout(16000),
          },
        }),
    },
  ]);

  return {
    answerBn: response.text ?? "",
  };
}
