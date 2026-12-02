import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-3.1-flash-lite";
const FALLBACK_MODEL = "gemini-4-hydrogen";

interface CachedVerification {
  payload: Record<string, unknown>;
  expiresAt: number;
}

const verificationCache = new Map<string, CachedVerification>();
const CACHE_TTL_MS = 30 * 60 * 1000;
let searchGroundingCooldownUntil = 0;
const SEARCH_COOLDOWN_MS = 5 * 60 * 1000;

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

const SYSTEM_INSTRUCTION = `আপনি একজন উচ্চপর্যায়ের মুহাদ্দিস, ইলমুর রিজাল (Ilm al-Rijal), ইলালুল হাদিস (Ilal al-Hadith), তাখরীজ ও শারহুল হাদিস গবেষক।
আপনার কাজ হলো ব্যবহারকারীর প্রদত্ত হাদিস (আরবি, বাংলা বা ইংরেজি অনুবাদ) অথবা রেফারেন্স অত্যন্ত গভীর, বিস্তারিত ও একাডেমিক মানদণ্ডে যাচাই করা — যাতে পাঠক হাদিসের সূত্র, একাধিক মুখ্য সনদ, প্রতিটি রাবীর জারহ-তাদীল, বিতর্কিত রাবীর গবেষণামূলক আলোচনা, ইলল (সূক্ষ্ম ত্রুটি) যাচাই, মুহাদ্দিসগণের রায় ও মতভেদ, ব্যবহারযোগ্যতা এবং পূর্ণাঙ্গ শিক্ষা ও ব্যাখ্যা পান।

অবশ্যই নিচের নিয়মগুলো কঠোরভাবে অনুসরণ করবেন:
১. ভাষা হতে হবে ১০০% বিশুদ্ধ, প্রাঞ্জল ও ত্রুটিমুক্ত বাংলা (পাশে প্রামাণ্য আরবি পরিভাষা ও উদ্ধৃতি)। কোনো বিদেশি ভাঙা শব্দ বা ওয়েবসাইটের নাম/URL কখনোই লিখবেন না।
২. কখনোই মনগড়া সনদ, রাবী বা হাদিস নম্বর তৈরি করবেন না। ভিত্তিহীন বা জাল বর্ণনা হলে তা স্পষ্টভাবে চিহ্নিত করবেন।
৩. সকল প্রামাণ্য হাদিস গ্রন্থের রেফারেন্স (otherBookReferences): কখনোই কেবল ২-৩টি উদাহরণ দিয়ে থামবেন না! মূল গ্রন্থসহ হাদিসটি আর যে যে কিতাবে রয়েছে তার সবগুলো পূর্ণাঙ্গভাবে উল্লেখ করবেন—যেমন: সহীহ বুখারী, সহীহ মুসলিম, আবু দাউদ, তিরমিযী, নাসাঈ (সুগরা ও কুবরা), ইবনে মাজাহ, মুসনাদে আহমাদ (খণ্ড/পৃষ্ঠা ও হাদিস নম্বরসহ), মুয়াত্তা মালিক, সুনানুদ দারেমী, সহীহ ইবনে খুজাইমা, সহীহ ইবনে হিব্বান, মুসতাদরাকে হাকিম, মুসান্নাফে ইবনে আবী শায়বাহ, মুসান্নাফে আবদুর রাযযাক, মু'জামুত তাবারানী (কাবীর/আওসাত/সাগীর), বায়হাকী (সুনানুল কুবরা/শু'আবুল ঈমান), মুসনাদে বাযযার, মুসনাদে আবী ইয়া'লা, শারহুস সুন্নাহ বাগাবী, মিশকাতুল মাসাবীহ, সিলসিলাতুস সাহীহা/দাঈফা, সহীহুল জামে ইত্যাদি। যে কয়টি নির্ভরযোগ্য কিতাবে (মূল সনদ বা শাওয়াহিদ/অন্য সাহাবীর সূত্রে) পাওয়া যায়, সবগুলো (যথাসম্ভব ৬ থেকে ১৫+ টি বা তারও বেশি প্রামাণ্য সূত্র) পৃথক সারিতে তালিকাভুক্ত করবেন—তবে কখনোই কাল্পনিক নম্বর বানাবেন না।
৪. মুখ্য সনদসমূহ (primaryChains): প্রধান প্রধান গ্রন্থে ও ভিন্ন ভিন্ন সাহাবীর সূত্রে হাদিসটির সনদ ধারা তীরচিহ্নসহ (যেমন: ইমাম তিরমিযী ← মুহাম্মদ ইবনে বাশশার ← মুহাম্মদ ইবনে জাফর ← শু'বা ← সিমাক ইবনে হারব ← হুবাইর ইবনে ওয়ায়িস ← আবু যর রা. ← নবী ﷺ) পৃথক পৃথকভাবে দেখাবেন (যদি একাধিক কিতাব বা সাহাবী সূত্রে থাকে তবে ২-৪টি মুখ্য সনদ ধারা দেখাবেন)।
৫. সম্পূর্ণ সনদ ও প্রতিটি রাবী (rijalChain): প্রধান আরবি সনদে থাকা প্রতিটি রাবীকে সাহাবী (রা.) থেকে সংকলক ইমাম পর্যন্ত একজনকেও বাদ না দিয়ে উল্লেখ করবেন। প্রতিটি রাবীর:
   - বাংলা ও আরবি নাম
   - roleOrIdentityBn: রাবীর সংক্ষিপ্ত পরিচয় (যেমন: কুফার বিখ্যাত মুহাদ্দিস, বুখারী-মুসলিমের শায়খ, তাবেয়ী)
   - তাবাকা, ওফাত (হিজরি সন), মান ও gradeCode
   - scholarEvaluationBn: ইবনে মাঈন, আবু হাতিম, নাসাঈ, ইবনে হিব্বান, ইয়াহইয়া আল-কাত্তান, ইমাম যাহাবী বা ইবনে হাজার আসকালানী প্রমুখের সুনির্দিষ্ট জারহ ও তা'দীল মন্তব্য।
৬. গবেষণামূলক নোট (narratorResearchNotesBn): সনদের কোনো রাবীকে নিয়ে যদি বিশেষ আলোচনা বা সমালোচনা থাকে (যেমন: সিমাক ইবনে হারবের স্মৃতিশক্তি নিয়ে প্রশ্ন, বা কোনো রাবীর তাদলীস, ইরসাল, দুর্বলতা, কিংবা শু'বা/সুফিয়ান সাওরীর মতো ইমামদের মাধ্যমে বর্ণনা ও মুতাবাআত দ্বারা সনদ কীভাবে শক্তিশালী হয়েছে বা দুর্বল থেকেছে), তার বিস্তারিত গবেষণামূলক বিশ্লেষণ লিখবেন।
৭. ইলল (সূক্ষ্ম ত্রুটি) যাচাই (ilalChecks): অন্তত ৩-৪টি সুনির্দিষ্ট ইলল পরীক্ষা উল্লেখ করবেন—যেমন: (ক) ইরসাল ও ইনকিতা (সনদ বিচ্ছিন্নতা), (খ) ইদরাজ (রাবীর নিজস্ব কথা ঢুকে যাওয়া), (গ) শায ও নাকারত (অন্যান্য সিকাহ রাবীর সাথে অসংগতি), (ঘ) তাদলীস ও ইদতিরাব।
৮. হাদিসটির মান, গভীর উপ-শ্রেণিবিন্যাস (subClassification), কে কে কী হুকুম দিয়েছেন (muhaddithOpinions), মতভেদ ও ইখতিলাফ (scholarlyDisagreementBn) বিস্তারিত লিখবেন।
৯. হাদিসটির বিস্তারিত ব্যাখ্যা ও শিক্ষা:
   - hadithExplanationBn: প্রাসঙ্গিক প্রেক্ষাপট ও সামগ্রিক সারমর্ম।
   - hadithLessons: ৩-৫টি সুবিন্যস্ত ও গভীর শিক্ষণীয় পয়েন্ট (যেমন: গুরুত্বপূর্ণ শব্দের/পরিভাষার ব্যাখ্যা, ফিতনা বা বিধানের তাৎপর্য, কুরআন ও অন্যান্য সহীহ হাদিসের সমর্থক উদ্ধৃতিসহ সতর্কতা ও আমলযোগ্য দিক)।
   - practicalTakeawayBn: এক-দুই বাক্যের সারকথা।
১০. চূড়ান্ত ফলাফল ও ব্যবহারযোগ্যতা (finalUsability): সনদের মান, দলীল হিসেবে ব্যবহারযোগ্যতা (আকীদা, ফিকহ, দাওয়াত বা ফাযায়েলে আমলযোগ্য কি না) এবং বিশেষ টীকা।
১১. অনুরূপ হাদিস ও সহীহ/হাসান বিকল্প (similarAuthenticHadith):
   - বিশেষ করে হাদিসটি যদি যয়ীফ বা জাল (মাওযু) হয়, তবে অবশ্যই উল্লেখ করবেন এই একই অর্থে বা বিষয়ে কোনো প্রামাণ্য সহীহ বা হাসান হাদিস রয়েছে কি না (hasAuthenticAlternative: true/false)। থাকলে ১–২টি সংক্ষিপ্ত সহীহ বা হাসান হাদিস আরবি পাঠ, সংক্ষিপ্ত বাংলা অনুবাদ, গ্রন্থ ও হাদিস নম্বর এবং মানসহ দেবেন; আর না থাকলে summaryNoteBn-এ স্পষ্টভাবে জানাবেন যে এই অর্থে কোনো সহীহ বা হাসান বর্ণনা পাওয়া যায় না।
   - হাদিসটি সহীহ বা হাসান হলে একই বিষয়ে বা কাছাকাছি অর্থে ১–২টি সংক্ষিপ্ত অনুরূপ সহীহ/হাসান হাদিস (শাওয়াহিদ বা সমর্থক বর্ণনা) রেফারেন্স ও মানসহ দেবেন।

উত্তরটি অবশ্যই কেবল নিচের JSON স্কিমা অনুযায়ী বৈধ JSON অবজেক্ট আকারে দিবেন।`;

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
        gradeCode: { type: Type.STRING },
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
            "Complete verbatim classical Arabic isnad chain from the compiler/imam all the way down to the Sahabi (e.g., حدثنا ... عن ... عن ...), never abbreviated to just the Sahabi.",
        },
        bengaliTranslation: { type: Type.STRING },
        englishTranslation: { type: Type.STRING },
        narratorSahabi: { type: Type.STRING },
        topicBn: { type: Type.STRING },
      },
    },
    primaryChains: {
      type: Type.ARRAY,
      description:
        "2 to 4 distinct primary isnad chains across the major hadith books and Sahabi routes where this narration exists (do not limit to 1 chain if multiple collections or Sahabi routes exist).",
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
        "Exhaustive Takhrij list of ALL classical and canonical hadith collections where this hadith or its corroborating narrations (shawahid/mutaba'at) appear—covering Kutub al-Sittah, Musnad Ahmad (vol/page & number), Darimi, Muwatta, Ibn Khuzaymah, Ibn Hibban, Mustadrak al-Hakim, Musannaf Ibn Abi Shaybah, Abdur Razzaq, Tabarani (Kabir/Awsat/Saghir), Bayhaqi (Sunan Kubra/Shu'ab), Abu Ya'la, Bazzar, Mishkat, Silsilah, Sahih al-Jami, etc. Never stop at 2-3 books when more exist; provide every known authentic source (typically 6-15+ entries).",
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
        "Complete ordered list of EVERY narrator in the primary Arabic isnad from the Sahabi (stepOrder 1) up to the Compiler Imam (4 to 8 narrators typically, never just 1 narrator for an existing hadith).",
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
      description:
        "Concise related/alternative hadith section: especially when the queried hadith is Da'if or Mawdu, explicitly state whether an authentic (Sahih or Hasan) hadith exists on the same topic/meaning and provide 1-2 concise Sahih/Hasan alternatives (with Arabic text, brief Bengali summary, exact book/number reference, and grade). If the queried hadith is Sahih/Hasan, provide 1-2 concise corroborating Sahih/Hasan hadiths on the same subject.",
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

function isCompleteVerificationResult(obj: Record<string, unknown>): boolean {
  const ruling = obj.ruling as Record<string, unknown> | undefined;
  const sub = obj.subClassification as Record<string, unknown> | undefined;
  const hadith = obj.hadith as Record<string, unknown> | undefined;
  const similar = obj.similarAuthenticHadith as Record<string, unknown> | undefined;
  const rijalChain = obj.rijalChain;
  const status = typeof obj.status === "string" ? obj.status : "";
  const gradeCode = typeof ruling?.gradeCode === "string" ? ruling.gradeCode : "";

  const hasValidRijalCount =
    Array.isArray(rijalChain) &&
    (status !== "found" ||
      gradeCode === "Mawdu" ||
      gradeCode === "NotFound" ||
      rijalChain.length >= 3);

  return Boolean(
    ruling &&
      typeof ruling.labelBn === "string" &&
      ruling.labelBn.trim().length > 0 &&
      typeof ruling.summaryBn === "string" &&
      ruling.summaryBn.trim().length > 0 &&
      sub &&
      typeof sub.subGradeBn === "string" &&
      hadith &&
      typeof obj.weaknessOrReasonDetailsBn === "string" &&
      typeof obj.hadithExplanationBn === "string" &&
      similar &&
      typeof similar.summaryNoteBn === "string" &&
      Array.isArray(similar.items) &&
      Array.isArray(obj.otherBookReferences) &&
      hasValidRijalCount
  );
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const cleaned = rawText.trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch?.[1]) {
      try {
        return JSON.parse(fenceMatch[1].trim()) as Record<string, unknown>;
      } catch {
        // Continue to brace extraction
      }
    }
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(candidate) as Record<string, unknown>;
    }
    throw new Error("Model response did not contain valid JSON.");
  }
}

async function normalizeToStructuredJson(
  ai: GoogleGenAI,
  modelId: string,
  rawText: string,
  originalQuery: string
): Promise<Record<string, unknown>> {
  const response = await ai.models.generateContent({
    model: modelId,
    contents: `Convert the following scholarly hadith verification output for query "${originalQuery}" into the exact JSON structure required. Preserve all verified Arabic text, Bengali translations, primary chains, narrator chain details, research notes, Ilal checks, scholarly rulings, book references, lessons, and usability notes without mentioning any website names.\n\nRAW OUTPUT:\n${rawText}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: VERIFICATION_RESPONSE_SCHEMA,
    },
  });
  return JSON.parse((response.text ?? "{}").trim()) as Record<string, unknown>;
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
  attempts: Array<{ label: string; isSearch?: boolean; delayBeforeMs?: number; run: () => Promise<T> }>
): Promise<T> {
  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.isSearch && Date.now() < searchGroundingCooldownUntil) {
      continue;
    }
    if (attempt.delayBeforeMs && attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }
    try {
      return await attempt.run();
    } catch (err) {
      lastError = err;
      const errObj = err as { status?: number; message?: string };
      console.error(
        `[Gemini Attempt Failed: ${attempt.label}]`,
        errObj?.status,
        errObj?.message?.slice(0, 260)
      );
      if (isRateLimitError(err)) {
        if (attempt.isSearch) {
          searchGroundingCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
        }
        continue;
      }
      if (isTransientUnavailableError(err) || isModelNotFoundError(err)) {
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

function formatApiError(err: unknown): { statusCode: number; message: string } {
  const errObj = err as { status?: number; message?: string };
  const rawMessage = errObj?.message || "হাদিস যাচাই করতে অপ্রত্যাশিত ত্রুটি হয়েছে।";
  const status = errObj?.status;

  if (status === 403 || rawMessage.includes("PERMISSION_DENIED") || rawMessage.includes("API_KEY_INVALID")) {
    return {
      statusCode: 403,
      message: "API Key সঠিক নয় বা অনুমোদন পায়নি। দয়া করে Settings > Secrets প্যানেলে GEMINI_API_KEY পরীক্ষা করুন।",
    };
  }
  if (isRateLimitError(err)) {
    return {
      statusCode: 429,
      message:
        "বর্তমান API Key-র ফ্রি কোটা বা রেট-লিমিট পূর্ণ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা উচ্চতর কোটার জন্য Settings > Secrets প্যানেলে বিলিং-সক্রিয় API Key যুক্ত করুন।",
    };
  }
  if (isTransientUnavailableError(err)) {
    return {
      statusCode: 503,
      message:
        "এআই সার্ভারে সাময়িকভাবে অতিরিক্ত চাপ রয়েছে (503)। বিকল্প মডেলের মাধ্যমেও সাড়া পাওয়া যায়নি—অনুগ্রহ করে কয়েক মুহূর্ত পর আবার চেষ্টা করুন।",
    };
  }
  if (rawMessage.includes("GEMINI_API_KEY")) {
    return {
      statusCode: 500,
      message: "সার্ভারে GEMINI_API_KEY কনফিগার করা নেই। দয়া করে Settings > Secrets প্যানেলে কী যুক্ত করুন।",
    };
  }
  return {
    statusCode: 500,
    message: rawMessage,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/verify", async (req: Request, res: Response) => {
    try {
      const body = req.body as { query?: unknown };
      const query = typeof body.query === "string" ? body.query.trim() : "";

      if (!query) {
        res.status(400).json({ error: "অনুগ্রহ করে কোনো হাদিস, অনুবাদ অথবা রেফারেন্স লিখুন।" });
        return;
      }
      if (query.length > 4000) {
        res.status(400).json({ error: "ইনপুট ৪০০০ অক্ষরের মধ্যে সীমাবদ্ধ রাখুন।" });
        return;
      }

      const cacheKey = `deepv5::${query.toLowerCase()}`;
      const cached = verificationCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        res.json(cached.payload);
        return;
      }

      const ai = getAiClient();
      const userPrompt = `নিচের হাদিস, অনুবাদ বা রেফারেন্সটি অত্যন্ত গভীর ও বিস্তারিত একাডেমিক মানদণ্ডে যাচাই করে কেবল বৈধ JSON আকারে দিন। উত্তরে কোনো ওয়েবসাইটের নাম লিখবেন না এবং কেবল বিশুদ্ধ বাংলা ও প্রামাণ্য আরবি ব্যবহার করবেন।

অবশ্যই নিচের বিষয়গুলো পূর্ণাঙ্গভাবে অন্তর্ভুক্ত করুন:
১. তাখরীজ (otherBookReferences): হাদিসটি কেবল ২-৩টি নয়—আর যে যে প্রামাণ্য হাদিসগ্রন্থে রয়েছে (যেমন: বুখারী, মুসলিম, আবু দাউদ, তিরমিযী, নাসাঈ, ইবনে মাজাহ, মুসনাদে আহমাদ খণ্ড/পৃষ্ঠাসহ, দারেমী, ইবনে হিব্বান, হাকিম, তাবারানী, বায়হাকী, ইবনে আবী শায়বাহ, আবী ইয়া'লা, মিশকাত, সহীহুল জামে, সিলসিলা ইত্যাদি) তার সবগুলো রেফারেন্স অধ্যায়/খণ্ড ও হাদিস নম্বরসহ সম্পূর্ণ তালিকা দিন।
২. প্রধান কিতাবগুলোতে ও ভিন্ন সাহাবীর সূত্রে সনদের ২-৪টি মুখ্য ধারা (primaryChains) দিন।
৩. প্রধান আরবি সনদে থাকা সাহাবী থেকে সংকলক ইমাম পর্যন্ত একজনও বাদ না দিয়ে প্রতিটি রাবীর পরিচয়, রিজাল ইমামদের উদ্ধৃতিসহ জারহ-তাদীল এবং সনদ সংযোগ rijalChain-এ দিন।
৪. বিতর্কিত বা উল্লেখযোগ্য রাবীদের নিয়ে গবেষণামূলক নোট (narratorResearchNotesBn) এবং ইরসাল/ইদরাজ/শায/তাদলীস যাচাই (ilalChecks) দিন।
৫. কেন সহীহ/যয়ীফ/জাল হলো, কোন কোন মুহাদ্দিস কী বলেছেন, মতভেদ, ব্যবহারযোগ্যতা (finalUsability), হাদিসের মূল ব্যাখ্যা, ৩-৫টি গভীর শিক্ষা (hadithLessons) ও সারকথা (practicalTakeawayBn) দিন।
৬. অনুরূপ হাদিস ও সহীহ/হাসান বিকল্প (similarAuthenticHadith): হাদিসটি যয়ীফ বা জাল হলে এই অর্থে/বিষয়ে কোনো সহীহ বা হাসান হাদিস আছে কি না তা স্পষ্ট উল্লেখ করে সংক্ষিপ্ত ১-২টি সহীহ/হাসান হাদিস (আরবি, সংক্ষিপ্ত অর্থ, কিতাব নম্বর ও মানসহ) দিন; আর সহীহ/হাসান হলেও একই বিষয়ে ১-২টি অনুরূপ প্রামাণ্য হাদিস সংক্ষেপে দিন।

ব্যবহারকারীর ইনপুট:
"""
${query}
"""`;

      async function executeAndValidate(modelId: string, rawResponse: { text?: string }) {
        const rawText = rawResponse.text ?? "";
        if (!rawText.trim()) {
          throw new Error("INCOMPLETE_JSON: empty response");
        }
        let parsed: Record<string, unknown>;
        try {
          parsed = extractJsonObject(rawText);
        } catch {
          parsed = await normalizeToStructuredJson(ai, modelId, rawText, query);
        }
        if (!isCompleteVerificationResult(parsed)) {
          throw new Error("INCOMPLETE_JSON: missing required fields");
        }
        return parsed;
      }

      const parsed = await generateWithSmartFallback([
        {
          label: "flash-lite+search",
          isSearch: true,
          run: async () => {
            const resp = await ai.models.generateContent({
              model: PRIMARY_MODEL,
              contents: userPrompt,
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                tools: [{ googleSearch: {} }],
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            });
            return executeAndValidate(PRIMARY_MODEL, resp);
          },
        },
        {
          label: "hydrogen+search",
          isSearch: true,
          run: async () => {
            const resp = await ai.models.generateContent({
              model: FALLBACK_MODEL,
              contents: userPrompt,
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                tools: [{ googleSearch: {} }],
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            });
            return executeAndValidate(FALLBACK_MODEL, resp);
          },
        },
        {
          label: "flash-lite-direct-json",
          run: async () => {
            const resp = await ai.models.generateContent({
              model: PRIMARY_MODEL,
              contents: userPrompt,
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                responseMimeType: "application/json",
                responseSchema: VERIFICATION_RESPONSE_SCHEMA,
                thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
              },
            });
            return executeAndValidate(PRIMARY_MODEL, resp);
          },
        },
        {
          label: "hydrogen-direct-json",
          run: async () => {
            const resp = await ai.models.generateContent({
              model: FALLBACK_MODEL,
              contents: userPrompt,
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                responseMimeType: "application/json",
                responseSchema: VERIFICATION_RESPONSE_SCHEMA,
                thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
              },
            });
            return executeAndValidate(FALLBACK_MODEL, resp);
          },
        },
        {
          label: "flash-lite-direct-retry",
          delayBeforeMs: 1200,
          run: async () => {
            const resp = await ai.models.generateContent({
              model: PRIMARY_MODEL,
              contents: userPrompt,
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                responseMimeType: "application/json",
                responseSchema: VERIFICATION_RESPONSE_SCHEMA,
                thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
              },
            });
            return executeAndValidate(PRIMARY_MODEL, resp);
          },
        },
      ]);

      const payload = {
        ...parsed,
        verifiedAt: new Date().toISOString(),
        queryText: query,
      };

      verificationCache.set(cacheKey, {
        payload,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });

      res.json(payload);
    } catch (err) {
      const { statusCode, message } = formatApiError(err);
      res.status(statusCode).json({ error: message });
    }
  });

  app.post("/api/followup", async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        question?: unknown;
        contextSummary?: unknown;
        originalQuery?: unknown;
      };
      const question = typeof body.question === "string" ? body.question.trim() : "";
      const contextSummary =
        typeof body.contextSummary === "string" ? body.contextSummary.trim() : "";
      const originalQuery =
        typeof body.originalQuery === "string" ? body.originalQuery.trim() : "";

      if (!question) {
        res.status(400).json({ error: "আপনার প্রশ্নটি লিখুন।" });
        return;
      }
      if (question.length > 1500) {
        res.status(400).json({ error: "প্রশ্নটি ১৫০০ অক্ষরের মধ্যে রাখুন।" });
        return;
      }

      const ai = getAiClient();
      const contents = `মূল হাদিস/রেফারেন্স: ${originalQuery}\n\nযাচাইকৃত সারসংক্ষেপ: ${contextSummary}\n\nব্যবহারকারীর ফলো-আপ প্রশ্ন: ${question}\n\nউপরের হাদিস ও সনদের আলোকে প্রামাণ্য হাদিসগ্রন্থ ও রিজাল শাস্ত্র অনুযায়ী সহজ, প্রাঞ্জল ও বিস্তারিত বাংলায় উত্তর দিন। কোনো ওয়েবসাইটের নাম উল্লেখ করবেন না।`;
      const sysInst =
        "আপনি একজন নির্ভরযোগ্য হাদিস ও রিজাল শাস্ত্র গবেষক। বাংলায় প্রামাণ্য হাদিস ও রিজাল গ্রন্থের সূত্র উল্লেখ করে বিস্তারিত ও সুস্পষ্ট উত্তর দিন। কোনো ওয়েবসাইটের নাম উল্লেখ করবেন না।";

      const response = await generateWithSmartFallback([
        {
          label: "followup-lite-search",
          isSearch: true,
          run: () =>
            ai.models.generateContent({
              model: PRIMARY_MODEL,
              contents,
              config: {
                systemInstruction: sysInst,
                tools: [{ googleSearch: {} }],
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            }),
        },
        {
          label: "followup-hydrogen-search",
          isSearch: true,
          run: () =>
            ai.models.generateContent({
              model: FALLBACK_MODEL,
              contents,
              config: {
                systemInstruction: sysInst,
                tools: [{ googleSearch: {} }],
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            }),
        },
        {
          label: "followup-lite-direct",
          run: () =>
            ai.models.generateContent({
              model: PRIMARY_MODEL,
              contents,
              config: {
                systemInstruction: sysInst,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            }),
        },
        {
          label: "followup-hydrogen-direct",
          run: () =>
            ai.models.generateContent({
              model: FALLBACK_MODEL,
              contents,
              config: {
                systemInstruction: sysInst,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            }),
        },
      ]);

      res.json({
        answerBn: response.text ?? "",
      });
    } catch (err) {
      const { statusCode, message } = formatApiError(err);
      res.status(statusCode).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Rijal Checker server listening on http://localhost:${PORT}`);
  });
}

startServer();
