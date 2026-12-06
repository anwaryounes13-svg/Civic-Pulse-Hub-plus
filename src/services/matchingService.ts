import {
  CivicReport,
  CivicResource,
  Initiative,
  ResourceMatchSuggestion,
} from '../types/civic';
import { CATEGORY_LABELS, DISTRICT_META } from '../data/constants';

/**
 * Generates explainable match suggestions between non-closed reports and available resources/initiatives
 * based on category alignment, district proximity, and resource availability.
 */
export function computeResourceMatchSuggestions(
  reports: CivicReport[],
  resources: CivicResource[],
  initiatives: Initiative[]
): ResourceMatchSuggestion[] {
  const suggestions: ResourceMatchSuggestion[] = [];
  const activeReports = reports.filter((r) => r.status !== 'closed' && !r.duplicateOfId);

  for (const report of activeReports) {
    for (const resource of resources) {
      if (resource.availability === 'allocated' && !report.linkedResourceIds.includes(resource.id)) {
        continue;
      }

      const sameCategory = report.category === resource.category;
      if (!sameCategory) continue;

      const sameDistrict = report.district === resource.district;
      const isAvailable = resource.availability === 'available';

      let score = 50;
      if (sameCategory) score += 22;
      if (sameDistrict) score += 18;
      if (isAvailable) score += 10;
      else if (resource.availability === 'partial') score += 4;

      const matchingInitiative = initiatives.find(
        (init) =>
          init.status !== 'completed' &&
          init.category === report.category &&
          (init.district === report.district || score >= 75)
      );

      const reasons: string[] = [
        `تطابق التخصص (${CATEGORY_LABELS[report.category]})`,
        sameDistrict
          ? `نطاق جغرافي متطابق (${DISTRICT_META[report.district].nameAr})`
          : `إمكانية إسناد من ${DISTRICT_META[resource.district].nameAr}`,
        isAvailable
          ? `متوفر بالكامل (${resource.quantityAvailable} ${resource.unitLabel})`
          : `توفر جزئي (${resource.quantityAvailable} ${resource.unitLabel})`,
      ];

      if (matchingInitiative) {
        reasons.push(`مواءمة مع مبادرة «${matchingInitiative.title}»`);
      }

      suggestions.push({
        id: `${report.id}__${resource.id}`,
        reportId: report.id,
        resourceId: resource.id,
        initiativeId: matchingInitiative?.id,
        matchScore: Math.min(99, score),
        reason: reasons.join(' · '),
        alreadyLinked: report.linkedResourceIds.includes(resource.id),
      });
    }
  }

  return suggestions.sort((a, b) => b.matchScore - a.matchScore);
}

export interface UnmetNeedGap {
  id: string;
  district: CivicReport['district'];
  category: CivicReport['category'];
  reportIds: string[];
  reportCodes: string[];
  gapReason: string;
  suggestedInitiativeTitle: string;
  suggestedInitiativeDescription: string;
}

/**
 * Identifies active need clusters (district + category) that have no active initiative
 * or lack an available resource in the same district, suggesting a new initiative.
 */
export function detectUnmetNeedGaps(
  reports: CivicReport[],
  resources: CivicResource[],
  initiatives: Initiative[]
): UnmetNeedGap[] {
  const activeReports = reports.filter((r) => r.status !== 'closed' && !r.duplicateOfId);
  const buckets = new Map<string, CivicReport[]>();

  for (const rep of activeReports) {
    const key = `${rep.district}__${rep.category}`;
    const existing = buckets.get(key) ?? [];
    existing.push(rep);
    buckets.set(key, existing);
  }

  const gaps: UnmetNeedGap[] = [];
  for (const [key, group] of buckets.entries()) {
    const sample = group[0];
    const hasActiveInitiative = initiatives.some(
      (i) => i.status === 'active' && i.category === sample.category && i.district === sample.district
    );
    const hasLocalAvailableResource = resources.some(
      (r) =>
        r.availability === 'available' &&
        r.category === sample.category &&
        r.district === sample.district
    );

    if (!hasActiveInitiative || !hasLocalAvailableResource) {
      const reasons: string[] = [];
      if (!hasActiveInitiative) reasons.push('لا توجد مبادرة نشطة لهذا التخصص في الحي');
      if (!hasLocalAvailableResource) reasons.push('لا يتوفر مورد مخصص بالكامل داخل نفس القطاع');

      gaps.push({
        id: `gap_${key}`,
        district: sample.district,
        category: sample.category,
        reportIds: group.map((g) => g.id),
        reportCodes: group.map((g) => g.code),
        gapReason: reasons.join(' · '),
        suggestedInitiativeTitle: `مبادرة استجابة ${CATEGORY_LABELS[sample.category]} — ${DISTRICT_META[sample.district].nameAr}`,
        suggestedInitiativeDescription: `مبادرة مقترحة لمعالجة ${group.length} بلاغ(ات) قائمة (${group.map((g) => g.code).join('، ')}) في ${DISTRICT_META[sample.district].nameAr}.`,
      });
    }
  }

  return gaps.sort((a, b) => b.reportIds.length - a.reportIds.length);
}

