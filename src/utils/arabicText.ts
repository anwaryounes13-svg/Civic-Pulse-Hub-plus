const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670]/g;
const PUNCTUATION_REGEX = /[^\u0600-\u06FFa-zA-Z0-9\s]/g;

const ARABIC_STOPWORDS = new Set([
  'في', 'من', 'على', 'إلى', 'الى', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'تلك',
  'التي', 'الذي', 'الذين', 'تم', 'يتم', 'قد', 'كما', 'بين', 'عند', 'قرب',
  'أو', 'او', 'ثم', 'أن', 'ان', 'إن', 'كان', 'تكون', 'يكون', 'بسبب', 'خلال',
  'منذ', 'أكثر', 'اكثر', 'حيث', 'لكن', 'ولا', 'لم', 'لن', 'ما', 'هو', 'هي',
  'بشكل', 'جدا', 'جداً', 'وجود', 'حاجة', 'مشكلة', 'بلاغ', 'حي', 'شارع',
]);

/**
 * Normalizes Arabic text for resilient NLP matching and duplicate comparison.
 */
export function normalizeArabicText(input: string): string {
  if (!input) return '';
  return input
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ـ/g, '')
    .replace(PUNCTUATION_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Tokenizes normalized Arabic text while removing short/stop words.
 */
export function tokenizeArabic(input: string): string[] {
  const normalized = normalizeArabicText(input);
  if (!normalized) return [];
  return normalized
    .split(' ')
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !ARABIC_STOPWORDS.has(token));
}

/**
 * Strips angle brackets and control characters to protect against unsafe markup injection.
 * React escapes text nodes by default; this adds an extra input hygiene boundary.
 */
export function sanitizePlainText(input: string, maxLength = 500): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Formats ISO dates consistently in Arabic with Latin digits for crisp tabular scannability.
 */
export function formatArabicDate(isoDate: string, includeTime = false): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const options: Intl.DateTimeFormatOptions = includeTime
    ? {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }
    : {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      };
  return new Intl.DateTimeFormat('ar-SA-u-nu-latn', options).format(date);
}

export function formatNumberLatin(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

const PHONE_PII_REGEX = /(?:\+?\d[\d\s\-]{7,14}\d)/g;
const EMAIL_PII_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

export interface PiiScanResult {
  hasPii: boolean;
  matchesCount: number;
  detectedTypes: Array<'phone' | 'email'>;
  maskedText: string;
}

/**
 * Scans free text for accidental personal phone numbers or email addresses
 * and provides a masked version to protect citizen privacy in public/demo views.
 */
export function detectAndMaskPii(input: string): PiiScanResult {
  if (!input) {
    return { hasPii: false, matchesCount: 0, detectedTypes: [], maskedText: '' };
  }

  let matchesCount = 0;
  const detectedTypes = new Set<'phone' | 'email'>();

  let masked = input.replace(EMAIL_PII_REGEX, () => {
    matchesCount += 1;
    detectedTypes.add('email');
    return '[بريد محجوب للخصوصية]';
  });

  masked = masked.replace(PHONE_PII_REGEX, (match) => {
    const digitsOnly = match.replace(/\D/g, '');
    // Avoid masking short numbers like street numbers or years (e.g., 2026, 40)
    if (digitsOnly.length < 8) return match;
    matchesCount += 1;
    detectedTypes.add('phone');
    return '[رقم محجوب للخصوصية]';
  });

  return {
    hasPii: matchesCount > 0,
    matchesCount,
    detectedTypes: Array.from(detectedTypes),
    maskedText: masked,
  };
}

/**
 * Computes real average resolution hours from createdAt to updatedAt for closed reports.
 */
export function computeAverageResolutionHours(
  reports: Array<{ status: string; createdAt: string; updatedAt: string }>
): number | null {
  const closed = reports.filter((r) => r.status === 'closed');
  if (closed.length === 0) return null;

  let totalHours = 0;
  let validCount = 0;
  for (const rep of closed) {
    const start = new Date(rep.createdAt).getTime();
    const end = new Date(rep.updatedAt).getTime();
    if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
      totalHours += (end - start) / (1000 * 60 * 60);
      validCount += 1;
    }
  }
  if (validCount === 0) return null;
  return Math.round(totalHours / validCount);
}

