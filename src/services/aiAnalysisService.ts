import {
  AnalysisResult,
  CivicReport,
  DuplicateCandidate,
  LlmClassifierAdapter,
  ReportCategory,
  ReportPriority,
} from '../types/civic';
import { normalizeArabicText, tokenizeArabic } from '../utils/arabicText';

interface CategoryRule {
  category: ReportCategory;
  labelAr: string;
  keywords: string[];
  weight: number;
}

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'water',
    labelAr: 'المياه والصرف',
    keywords: [
      'مياه', 'ماء', 'شرب', 'ضخ', 'انقطاع', 'تسرب', 'خزان', 'شبكه', 'انبوب',
      'حنفيه', 'ملوثه', 'صرف', 'مضخه', 'سقيا', 'جفاف',
    ],
    weight: 1.2,
  },
  {
    category: 'lighting',
    labelAr: 'الإنارة والسلامة',
    keywords: [
      'اناره', 'اضاءه', 'عمود', 'اعمده', 'مصباح', 'ظلام', 'مظلم', 'كشاف',
      'ليل', 'انطفاء', 'طريق', 'ممر', 'سلامه', 'رؤيه',
    ],
    weight: 1.15,
  },
  {
    category: 'waste',
    labelAr: 'النظافة والنفايات',
    keywords: [
      'نفايات', 'قمامه', 'حاويه', 'حاويات', 'تراكم', 'نظافه', 'روائح',
      'مخلفات', 'تدوير', 'تنظيف', 'حشرات', 'مكب',
    ],
    weight: 1.1,
  },
  {
    category: 'education',
    labelAr: 'التعليم والدعم المدرسي',
    keywords: [
      'مدرسي', 'مدرسه', 'طلاب', 'طالبات', 'حقائب', 'كتب', 'قرطاسيه',
      'تعليم', 'فصل', 'دروس', 'تقويه', 'ابتدائي', 'ثانوي',
    ],
    weight: 1.15,
  },
  {
    category: 'infrastructure',
    labelAr: 'البنية التحتية والطرق',
    keywords: [
      'حفره', 'حفر', 'رصيف', 'اسفلت', 'طريق', 'شارع', 'تعبيد', 'جسر',
      'مشاه', 'مطب', 'هبوط', 'تصدع', 'اشاره',
    ],
    weight: 1.0,
  },
  {
    category: 'social_support',
    labelAr: 'الدعم المجتمعي والأسر',
    keywords: [
      'اسر', 'متعففه', 'غذائيه', 'سلال', 'كفاله', 'مسنين', 'رعايه',
      'اعانه', 'تطوع', 'شتويه', 'ملابس', 'مبادره',
    ],
    weight: 1.05,
  },
];

const CRITICAL_SIGNALS = [
  'انقطاع كامل', 'تهديد', 'خطر', 'انهيار', 'تسرب كبير', 'تلوث',
  'مظلم تماما', 'عاجل', 'فورا', 'اطفال', 'مستشفى', 'مدرسه', 'لا يوجد ماء',
];

const HIGH_SIGNALS = [
  'تراكم', 'متكرر', 'منذ ايام', 'نقص', 'تعطل', 'اسبوع', 'كثيف', 'معطل',
  'حرمان', 'متعففه', 'حاده',
];

const LOW_SIGNALS = ['تحسين', 'مقترح', 'تجميل', 'طلاء', 'اضافي', 'تطوير'];

/**
 * Local explainable heuristic NLP service.
 * Separated behind LlmClassifierAdapter so an external LLM (e.g. Gemini API via server route)
 * can be plugged in later without changing UI components.
 */
export function analyzeReportText(
  title: string,
  description: string,
  locationText = ''
): AnalysisResult {
  const combinedRaw = `${title} ${description} ${locationText}`.trim();
  const normalized = normalizeArabicText(combinedRaw);
  const tokens = tokenizeArabic(combinedRaw);

  const scores = CATEGORY_RULES.map((rule) => {
    const matchedKeywords = new Set<string>();
    let score = 0;

    for (const kw of rule.keywords) {
      const normalizedKw = normalizeArabicText(kw);
      if (normalized.includes(normalizedKw)) {
        matchedKeywords.add(kw);
        // Title matches carry higher weight than body matches
        const inTitle = normalizeArabicText(title).includes(normalizedKw);
        score += (inTitle ? 2.1 : 1.2) * rule.weight;
      }
    }

    return {
      rule,
      score,
      matchedKeywords: Array.from(matchedKeywords),
    };
  }).sort((a, b) => b.score - a.score);

  const top = scores[0];
  const runnerUp = scores[1];
  const hasMatch = top && top.score > 0;

  const suggestedCategory: ReportCategory = hasMatch ? top.rule.category : 'social_support';

  // Extract keywords: matched domain keywords + frequent informative tokens
  const domainKeywords = top ? top.matchedKeywords : [];
  const extraTokens = tokens.filter(
    (t) => !domainKeywords.some((k) => normalizeArabicText(k) === t)
  );
  const keywords = Array.from(new Set([...domainKeywords, ...extraTokens])).slice(0, 6);

  // Estimate priority based on severity signals & category baseline
  let priorityScore = 1;
  const matchedUrgencyTerms: string[] = [];

  for (const sig of CRITICAL_SIGNALS) {
    if (normalized.includes(normalizeArabicText(sig))) {
      priorityScore += 2.2;
      matchedUrgencyTerms.push(sig);
    }
  }
  for (const sig of HIGH_SIGNALS) {
    if (normalized.includes(normalizeArabicText(sig))) {
      priorityScore += 1.1;
      matchedUrgencyTerms.push(sig);
    }
  }
  for (const sig of LOW_SIGNALS) {
    if (normalized.includes(normalizeArabicText(sig))) {
      priorityScore -= 0.9;
    }
  }

  if (suggestedCategory === 'water') {
    priorityScore += 0.8;
  }

  let suggestedPriority: ReportPriority = 'medium';
  if (priorityScore >= 3.4) suggestedPriority = 'critical';
  else if (priorityScore >= 2.2) suggestedPriority = 'high';
  else if (priorityScore < 0.8) suggestedPriority = 'low';

  // Confidence calculation (heuristic calibration, capped 42..94 so it never claims 100% certainty)
  const margin = hasMatch ? top.score - (runnerUp?.score ?? 0) : 0;
  const rawConfidence = hasMatch ? 54 + Math.min(30, top.score * 6) + Math.min(10, margin * 4) : 44;
  const confidenceScore = Math.max(42, Math.min(94, Math.round(rawConfidence)));

  const categoryReason = hasMatch
    ? `تم ترجيح فئة «${top.rule.labelAr}» بناءً على تطابق ${top.matchedKeywords.length} مؤشرات دلالية في العنوان والوصف (${top.matchedKeywords.slice(0, 4).join('، ')}).`
    : 'لم تظهر كلمات مفتاحية حاسمة لفئة خدمية محددة؛ تم اقتراح «الدعم المجتمعي» كتصنيف مبدئي للمراجعة البشرية.';

  const priorityReason =
    matchedUrgencyTerms.length > 0
      ? `تم تقدير الأولوية بناءً على مؤشرات الأثر والإلحاح المرصودة في النص (${matchedUrgencyTerms.slice(0, 3).join('، ')}) — تقدير إرشادي يخضع لمراجعة المنسق.`
      : 'لا توجد إشارات طارئة مباشرة في النص؛ تم ترجيح أولوية قياسية للمراجعة وفق سياق الحي.';

  return {
    suggestedCategory,
    suggestedPriority,
    confidenceScore,
    keywords,
    categoryReason,
    priorityReason,
    providerMode: 'local_heuristic',
  };
}

export const localHeuristicClassifier: LlmClassifierAdapter = {
  providerId: 'local-arabic-heuristic-v1',
  isExternalConnected: false,
  analyze(title, description, locationText) {
    return analyzeReportText(title, description, locationText);
  },
};

function computeJaccard(tokensA: string[], tokensB: string[]): number {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

function buildBigrams(tokens: string[]): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i += 1) {
    bigrams.push(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return bigrams;
}

export function makePairKey(idA: string, idB: string): string {
  return [idA, idB].sort().join('::');
}

/**
 * Detects potential duplicate reports by combining token Jaccard, bigram overlap,
 * category match, district match, and location text similarity.
 */
export function detectDuplicateReports(
  reports: CivicReport[],
  decisions: Record<string, 'confirmed' | 'dismissed'> = {}
): DuplicateCandidate[] {
  const candidates: DuplicateCandidate[] = [];

  for (let i = 0; i < reports.length; i += 1) {
    for (let j = i + 1; j < reports.length; j += 1) {
      const a = reports[i];
      const b = reports[j];

      // Skip comparing if one is already explicitly linked as duplicate of the other in data
      const pairKey = makePairKey(a.id, b.id);

      const tokensA = tokenizeArabic(`${a.title} ${a.description}`);
      const tokensB = tokenizeArabic(`${b.title} ${b.description}`);
      const unigramSim = computeJaccard(tokensA, tokensB);
      const bigramSim = computeJaccard(buildBigrams(tokensA), buildBigrams(tokensB));
      const textSimilarity = Math.round((unigramSim * 0.72 + bigramSim * 0.28) * 100);

      const locTokensA = tokenizeArabic(a.locationText);
      const locTokensB = tokenizeArabic(b.locationText);
      const locationSim = computeJaccard(locTokensA, locTokensB);
      const locationOverlap = locationSim >= 0.25;

      const sameCategory = a.category === b.category;
      const sameDistrict = a.district === b.district;

      const compositeScore = Math.round(
        textSimilarity * 0.58 +
          (sameCategory ? 18 : 0) +
          (sameDistrict ? 16 : 0) +
          (locationOverlap ? 8 : 0)
      );

      // Threshold tuned to surface realistic overlaps without spamming unrelated reports
      const isPotentialDuplicate =
        compositeScore >= 46 ||
        (sameCategory && sameDistrict && textSimilarity >= 24);

      if (isPotentialDuplicate) {
        const reasons: string[] = [];
        if (sameCategory) reasons.push('تطابق الفئة');
        if (sameDistrict) reasons.push('نفس القطاع/الحي');
        if (locationOverlap) reasons.push('تقارب الموقع النصي');
        if (textSimilarity > 0) reasons.push(`تشابه نصي ${textSimilarity}%`);

        const storedDecision =
          a.duplicateOfId === b.id || b.duplicateOfId === a.id
            ? 'confirmed'
            : decisions[pairKey] ?? 'pending';

        candidates.push({
          pairKey,
          primaryReportId: a.id,
          candidateReportId: b.id,
          similarityScore: Math.min(98, compositeScore),
          textSimilarity,
          sameCategory,
          sameDistrict,
          locationOverlap,
          reason: reasons.join(' + '),
          status: storedDecision,
        });
      }
    }
  }

  return candidates.sort((a, b) => b.similarityScore - a.similarityScore);
}
