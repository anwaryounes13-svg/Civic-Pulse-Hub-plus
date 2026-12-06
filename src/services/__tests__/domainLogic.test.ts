import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeAverageResolutionHours,
  detectAndMaskPii,
  normalizeArabicText,
  sanitizePlainText,
} from '../../utils/arabicText.ts';
import { analyzeReportText, detectDuplicateReports, makePairKey } from '../aiAnalysisService.ts';
import {
  computeResourceMatchSuggestions,
  detectUnmetNeedGaps,
} from '../matchingService.ts';
import { SEED_INITIATIVES, SEED_REPORTS, SEED_RESOURCES } from '../../data/seedData.ts';

test('normalizeArabicText removes diacritics and normalizes alef/taa marbuta', () => {
  const normalized = normalizeArabicText('انْقِطَاعُ مِيَاهِ الشُّرْبِ في المَدرَسَة!');
  assert.equal(normalized, 'انقطاع مياه الشرب في المدرسه');
});

test('sanitizePlainText strips angle brackets to prevent unsafe markup injection', () => {
  const safe = sanitizePlainText('<script>alert(1)</script> انقطاع مياه');
  assert.equal(safe.includes('<'), false);
  assert.equal(safe.includes('>'), false);
  assert.ok(safe.includes('انقطاع مياه'));
});

test('detectAndMaskPii masks phone numbers and emails while preserving short numbers', () => {
  const scan = detectAndMaskPii(
    'انقطاع المياه لعدد 40 أسرة، للتواصل 0551234567 أو citizen@example.com'
  );
  assert.equal(scan.hasPii, true);
  assert.equal(scan.matchesCount, 2);
  assert.ok(scan.detectedTypes.includes('phone'));
  assert.ok(scan.detectedTypes.includes('email'));
  assert.ok(scan.maskedText.includes('40'));
  assert.equal(scan.maskedText.includes('0551234567'), false);
  assert.equal(scan.maskedText.includes('citizen@example.com'), false);
});

test('computeAverageResolutionHours calculates positive average hours for closed reports', () => {
  const avg = computeAverageResolutionHours(SEED_REPORTS);
  assert.ok(avg !== null && avg > 0);
});

test('analyzeReportText classifies water outage with high/critical priority and keywords', () => {
  const res = analyzeReportText(
    'انقطاع كامل في مياه الشرب',
    'توقف ضخ المياه في حي السلام منذ أيام وحاجة عاجلة لصهاريج',
    'حي السلام'
  );
  assert.equal(res.suggestedCategory, 'water');
  assert.ok(res.suggestedPriority === 'critical' || res.suggestedPriority === 'high');
  assert.ok(res.confidenceScore >= 50 && res.confidenceScore <= 94);
  assert.ok(res.keywords.length > 0);
  assert.equal(res.providerMode, 'local_heuristic');
});

test('analyzeReportText classifies school support and street lighting accurately', () => {
  const edu = analyzeReportText(
    'حاجة لحقائب وقرطاسية مدرسية',
    'دعم طلبة المرحلة الابتدائية قبل الاختبارات',
    'القطاع الغربي'
  );
  assert.equal(edu.suggestedCategory, 'education');

  const lighting = analyzeReportText(
    'تعطل أعمدة الإنارة في الشارع',
    'الشارع مظلم تماماً ليلاً قرب المدرسة',
    'القطاع الشرقي'
  );
  assert.equal(lighting.suggestedCategory, 'lighting');
});

test('detectDuplicateReports identifies the similar water reports in Al-Salam district', () => {
  const candidates = detectDuplicateReports(SEED_REPORTS, {});
  const waterPair = candidates.find(
    (c) =>
      (c.primaryReportId === 'rep-101' && c.candidateReportId === 'rep-102') ||
      (c.primaryReportId === 'rep-102' && c.candidateReportId === 'rep-101')
  );
  assert.ok(waterPair, 'Expected rep-101 and rep-102 to be flagged as potential duplicates');
  assert.equal(waterPair.sameCategory, true);
  assert.equal(waterPair.sameDistrict, true);
  assert.equal(waterPair.status, 'pending');

  const key = makePairKey('rep-101', 'rep-102');
  const dismissedList = detectDuplicateReports(SEED_REPORTS, { [key]: 'dismissed' });
  const dismissedPair = dismissedList.find((c) => c.pairKey === key);
  assert.equal(dismissedPair?.status, 'dismissed');
});

test('computeResourceMatchSuggestions suggests matching available resources with reasons', () => {
  const suggestions = computeResourceMatchSuggestions(
    SEED_REPORTS,
    SEED_RESOURCES,
    SEED_INITIATIVES
  );
  assert.ok(suggestions.length > 0);
  const lightingMatch = suggestions.find(
    (s) => s.reportId === 'rep-103' && s.resourceId === 'res-302'
  );
  assert.ok(lightingMatch, 'Expected lighting report rep-103 to match LED resource res-302');
  assert.ok(lightingMatch.matchScore >= 85);
  assert.ok(lightingMatch.reason.includes('الإنارة'));
});

test('detectUnmetNeedGaps surfaces uncovered active district/category clusters', () => {
  const gaps = detectUnmetNeedGaps(SEED_REPORTS, SEED_RESOURCES, SEED_INITIATIVES);
  const southSupportGap = gaps.find(
    (g) => g.district === 'south' && g.category === 'social_support'
  );
  assert.ok(southSupportGap, 'Expected uncovered social_support gap in south district');
  assert.ok(southSupportGap.reportIds.includes('rep-108'));
});
