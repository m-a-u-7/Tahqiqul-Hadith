export type GradeCode =
  | 'sahih'
  | 'hasan'
  | 'daif'
  | 'mawdu'
  | 'weak_chain_authentic_meaning'
  | 'disputed'
  | 'unverified';

export type NarratorGradeCode =
  | 'sahabi'
  | 'thiqah'
  | 'saduq'
  | 'daif'
  | 'matruk'
  | 'majhul';

export interface PrimaryChainItem {
  bookAndNumberBn: string;
  chainTextBn: string;
  noteBn?: string;
}

export interface RijalNarrator {
  stepOrder: number;
  nameBn: string;
  nameAr: string;
  roleOrIdentityBn?: string;
  tabaqahBn: string;
  deathYearHijri: string;
  gradeBn: string;
  gradeCode: NarratorGradeCode;
  scholarEvaluationBn: string;
  connectionNoteBn: string;
}

export interface IlalCheckItem {
  checkNameBn: string;
  statusBn: string;
  detailsBn: string;
}

export interface HadithLessonItem {
  titleBn: string;
  detailBn: string;
}

export interface MuhaddithOpinion {
  scholarBn: string;
  rulingBn: string;
  detailsBn: string;
}

export interface BookReference {
  bookNameBn: string;
  chapterOrVolumeBn?: string;
  hadithNumber: string;
  gradeBn: string;
}

export interface SimilarHadithItem {
  titleBn: string;
  arabicText?: string;
  bengaliSummaryBn: string;
  referenceBn: string;
  gradeBn: string;
}

export interface HadithVerificationResult {
  status: 'found' | 'partial' | 'not_found';
  primaryBookBn: string;
  ruling: {
    gradeCode: GradeCode;
    labelBn: string;
    labelAr: string;
    summaryBn: string;
    isnadStatusBn: string;
  };
  subClassification?: {
    subGradeBn: string;
    subGradeAr: string;
    transmissionTypeBn: string;
    attributionTypeBn: string;
    chainContinuityTypeBn: string;
    explanationBn: string;
  };
  hadith: {
    arabicMatn: string;
    arabicIsnad: string;
    bengaliTranslation: string;
    englishTranslation?: string;
    narratorSahabi: string;
    topicBn: string;
  };
  primaryChains?: PrimaryChainItem[];
  weaknessOrReasonDetailsBn: string;
  narratorResearchNotesBn?: string;
  ilalChecks?: IlalCheckItem[];
  scholarlyDisagreementBn: string;
  muhaddithOpinions: MuhaddithOpinion[];
  otherBookReferences: BookReference[];
  rijalChain: RijalNarrator[];
  hadithExplanationBn: string;
  hadithLessons?: HadithLessonItem[];
  practicalTakeawayBn?: string;
  similarAuthenticHadith?: {
    hasAuthenticAlternative: boolean;
    summaryNoteBn: string;
    items: SimilarHadithItem[];
  };
  finalUsability?: {
    chainGradeBn: string;
    usabilityStatusBn: string;
    specialNoteBn: string;
  };
  clarificationNotesBn: string;
  verifiedAt: string;
  queryText: string;
}

export interface HistoryEntry {
  id: string;
  query: string;
  timestamp: string;
  result: HadithVerificationResult;
}
