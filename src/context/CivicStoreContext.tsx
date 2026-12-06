import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  CivicReport,
  CivicResource,
  ClosureVerification,
  DemoRole,
  DistrictId,
  Initiative,
  PageRoute,
  ParticipatingEntity,
  ReportAttachment,
  ReportCategory,
  ReportPriority,
  ReportStatus,
  TimelineEvent,
} from '../types/civic';
import { DISTRICT_META, STAGE_LABELS, STATUS_LABELS } from '../data/constants';
import { localDemoRepository } from '../services/storageRepository';
import { computeAverageResolutionHours, sanitizePlainText } from '../utils/arabicText';
import { analyzeReportText } from '../services/aiAnalysisService';

export interface NewReportInput {
  title: string;
  description: string;
  category: ReportCategory;
  district: DistrictId;
  locationText: string;
  priority: ReportPriority;
  status: ReportStatus;
  attachment?: ReportAttachment;
}

export interface NewInitiativeInput {
  title: string;
  description: string;
  category: ReportCategory;
  district: DistrictId;
  leadEntity: string;
  status: 'active' | 'planning' | 'completed';
  beneficiariesTarget: number;
  progressPercent: number;
}

export interface NewResourceInput {
  name: string;
  category: ReportCategory;
  district: DistrictId;
  providerEntity: string;
  quantityAvailable: number;
  unitLabel: string;
  availability: 'available' | 'partial' | 'allocated';
  notes: string;
}

interface CivicStoreContextValue {
  reports: CivicReport[];
  initiatives: Initiative[];
  resources: CivicResource[];
  entities: ParticipatingEntity[];
  duplicateDecisions: Record<string, 'confirmed' | 'dismissed'>;
  activeRoute: PageRoute;
  setActiveRoute: (route: PageRoute) => void;
  demoRole: DemoRole;
  setDemoRole: (role: DemoRole) => void;
  isLoading: boolean;
  errorMessage: string | null;
  clearError: () => void;
  selectedReportId: string | null;
  setSelectedReportId: (id: string | null) => void;
  journeyReportId: string;
  setJourneyReportId: (id: string) => void;
  isNewReportOpen: boolean;
  setIsNewReportOpen: (open: boolean) => void;
  editingReport: CivicReport | null;
  setEditingReport: (report: CivicReport | null) => void;

  // Report CRUD
  createReport: (input: NewReportInput) => CivicReport;
  updateReport: (id: string, patch: Partial<NewReportInput>) => void;
  deleteReport: (id: string) => void;
  updateReportStatus: (
    id: string,
    nextStatus: ReportStatus,
    note?: string,
    actorLabel?: string
  ) => void;
  verifyReportClosure: (
    id: string,
    verification: Omit<ClosureVerification, 'verifiedAt'>
  ) => void;
  assignReportTeam: (id: string, teamName: string, note?: string) => void;
  addReportTimelineNote: (
    id: string,
    stage: TimelineEvent['stage'],
    title: string,
    note: string,
    actorLabel: string
  ) => void;

  // Duplicate handling
  resolveDuplicatePair: (
    pairKey: string,
    primaryId: string,
    candidateId: string,
    decision: 'confirmed' | 'dismissed'
  ) => void;

  // Initiative & Resource CRUD + Matching
  createInitiative: (input: NewInitiativeInput, linkReportIds?: string[]) => void;
  updateInitiative: (id: string, patch: Partial<NewInitiativeInput>) => void;
  deleteInitiative: (id: string) => void;
  createResource: (input: NewResourceInput) => void;
  updateResource: (id: string, patch: Partial<NewResourceInput>) => void;
  deleteResource: (id: string) => void;
  linkResourceToReport: (reportId: string, resourceId: string, initiativeId?: string) => void;

  // Demo & Backup helpers
  simulateRefresh: () => void;
  resetDemoData: () => void;
  exportScenarioJson: () => string;
  importScenarioJson: (jsonText: string) => { ok: boolean; error?: string };

  // Demonstrative UI permissions (no real server auth)
  rolePermissions: {
    canCreateReport: boolean;
    canEditOrDeleteReport: boolean;
    canManageCoordination: boolean;
    canManageInitiativesAndResources: boolean;
    canVerifyClosure: boolean;
  };

  // Computed KPIs
  metrics: {
    totalReports: number;
    openReports: number;
    inProgressReports: number;
    verifyingReports: number;
    closedReports: number;
    activeInitiatives: number;
    responseRatePercent: number;
    avgResolutionHours: number | null;
  };
}

const CivicStoreContext = createContext<CivicStoreContextValue | null>(null);

export function CivicStoreProvider({ children }: { children: React.ReactNode }) {
  const [initialState] = useState(() => localDemoRepository.loadState());
  const [reports, setReports] = useState<CivicReport[]>(initialState.reports);
  const [initiatives, setInitiatives] = useState<Initiative[]>(initialState.initiatives);
  const [resources, setResources] = useState<CivicResource[]>(initialState.resources);
  const [entities, setEntities] = useState<ParticipatingEntity[]>(initialState.entities);
  const [duplicateDecisions, setDuplicateDecisions] = useState<
    Record<string, 'confirmed' | 'dismissed'>
  >(initialState.duplicateDecisions);

  const [activeRoute, setActiveRoute] = useState<PageRoute>('dashboard');
  const [demoRole, setDemoRole] = useState<DemoRole>('coordinator');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [journeyReportId, setJourneyReportId] = useState<string>(
    initialState.reports[5]?.id ?? initialState.reports[0]?.id ?? ''
  );
  const [isNewReportOpen, setIsNewReportOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<CivicReport | null>(null);

  useEffect(() => {
    localDemoRepository.saveState({
      reports,
      initiatives,
      resources,
      entities,
      duplicateDecisions,
    });
  }, [reports, initiatives, resources, entities, duplicateDecisions]);

  const createReport = (input: NewReportInput): CivicReport => {
    const now = new Date().toISOString();
    const id = `rep-${Date.now()}`;
    const nextNumber = 100 + reports.length + 1;
    const districtCenter = DISTRICT_META[input.district].center;
    const jitterX = ((reports.length * 7) % 10) - 5;
    const jitterY = ((reports.length * 5) % 8) - 4;

    const cleanTitle = sanitizePlainText(input.title, 140);
    const cleanDescription = sanitizePlainText(input.description, 1000);
    const cleanLocation = sanitizePlainText(input.locationText, 180);

    const analysis = analyzeReportText(cleanTitle, cleanDescription, cleanLocation);

    const newReport: CivicReport = {
      id,
      code: `CP-2026-${nextNumber}`,
      title: cleanTitle,
      description: cleanDescription,
      category: input.category,
      district: input.district,
      locationText: cleanLocation,
      coords: {
        x: Math.max(12, Math.min(88, districtCenter.x + jitterX)),
        y: Math.max(14, Math.min(90, districtCenter.y + jitterY)),
      },
      priority: input.priority,
      status: input.status,
      linkedResourceIds: [],
      attachment: input.attachment,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
      timeline: [
        {
          id: `tl-${Date.now()}-1`,
          timestamp: now,
          stage: 'intake',
          title: 'استلام البلاغ عبر النموذج التجريبي',
          note: `تم تسجيل البلاغ في ${DISTRICT_META[input.district].nameAr}.`,
          actorLabel: 'واجهة الإدخال المحلية',
        },
        {
          id: `tl-${Date.now()}-2`,
          timestamp: now,
          stage: 'analysis',
          title: `تحليل إرشادي أولي (ثقة ${analysis.confidenceScore}%)`,
          note: analysis.categoryReason,
          actorLabel: 'محرك التحليل المحلي القابل للتفسير',
        },
      ],
    };

    setReports((prev) => [newReport, ...prev]);
    return newReport;
  };

  const updateReport = (id: string, patch: Partial<NewReportInput>) => {
    const now = new Date().toISOString();
    setReports((prev) =>
      prev.map((report) => {
        if (report.id !== id) return report;
        return {
          ...report,
          title: patch.title !== undefined ? sanitizePlainText(patch.title, 140) : report.title,
          description:
            patch.description !== undefined
              ? sanitizePlainText(patch.description, 1000)
              : report.description,
          category: patch.category ?? report.category,
          district: patch.district ?? report.district,
          locationText:
            patch.locationText !== undefined
              ? sanitizePlainText(patch.locationText, 180)
              : report.locationText,
          priority: patch.priority ?? report.priority,
          status: patch.status ?? report.status,
          attachment: patch.attachment !== undefined ? patch.attachment : report.attachment,
          updatedAt: now,
        };
      })
    );
  };

  const deleteReport = (id: string) => {
    setReports((prev) => prev.filter((r) => r.id !== id));
    if (selectedReportId === id) setSelectedReportId(null);
  };

  const updateReportStatus = (
    id: string,
    nextStatus: ReportStatus,
    note?: string,
    actorLabel = 'منسق الاستجابة الميدانية'
  ) => {
    const now = new Date().toISOString();
    const stageMap: Record<ReportStatus, TimelineEvent['stage']> = {
      open: 'intake',
      verifying: 'verification',
      in_progress: 'coordination',
      closed: 'closure',
    };

    setReports((prev) =>
      prev.map((report) => {
        if (report.id !== id) return report;
        const cleanNote = note
          ? sanitizePlainText(note, 300)
          : `تم تحديث حالة البلاغ من «${STATUS_LABELS[report.status]}» إلى «${STATUS_LABELS[nextStatus]}».`;

        return {
          ...report,
          status: nextStatus,
          updatedAt: now,
          timeline: [
            ...report.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: now,
              stage: stageMap[nextStatus],
              title: `تحديث الحالة: ${STATUS_LABELS[nextStatus]}`,
              note: cleanNote,
              actorLabel: sanitizePlainText(actorLabel, 80),
            },
          ],
        };
      })
    );
  };

  const verifyReportClosure = (
    id: string,
    verification: Omit<ClosureVerification, 'verifiedAt'>
  ) => {
    const now = new Date().toISOString();
    const cleanBy = sanitizePlainText(verification.verifiedByLabel, 90) || 'ممثل لجنة الحي';
    const cleanBefore = sanitizePlainText(verification.beforeSummary, 250);
    const cleanAfter = sanitizePlainText(verification.afterSummary, 250);
    const cleanNote = sanitizePlainText(verification.note, 300);

    setReports((prev) =>
      prev.map((report) => {
        if (report.id !== id) return report;
        return {
          ...report,
          status: 'closed',
          updatedAt: now,
          closureVerification: {
            verifiedByLabel: cleanBy,
            verifiedAt: now,
            satisfactionRating: verification.satisfactionRating,
            beforeSummary: cleanBefore,
            afterSummary: cleanAfter,
            note: cleanNote,
          },
          timeline: [
            ...report.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: now,
              stage: 'closure',
              title: `تأكيد الإغلاق المجتمعي (تقييم ${verification.satisfactionRating}/5)`,
              note: cleanNote || cleanAfter,
              actorLabel: cleanBy,
            },
          ],
        };
      })
    );
  };

  const assignReportTeam = (id: string, teamName: string, note?: string) => {
    const now = new Date().toISOString();
    const cleanTeam = sanitizePlainText(teamName, 100);
    setReports((prev) =>
      prev.map((report) => {
        if (report.id !== id) return report;
        return {
          ...report,
          assignedTeam: cleanTeam,
          status: report.status === 'open' ? 'verifying' : report.status,
          updatedAt: now,
          timeline: [
            ...report.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: now,
              stage: 'coordination',
              title: `تعيين جهة متابعة: ${cleanTeam}`,
              note: note
                ? sanitizePlainText(note, 300)
                : `تم إسناد التنسيق الميداني إلى «${cleanTeam}».`,
              actorLabel: 'وحدة التنسيق الميداني',
            },
          ],
        };
      })
    );
  };

  const addReportTimelineNote = (
    id: string,
    stage: TimelineEvent['stage'],
    title: string,
    note: string,
    actorLabel: string
  ) => {
    const now = new Date().toISOString();
    setReports((prev) =>
      prev.map((report) => {
        if (report.id !== id) return report;
        return {
          ...report,
          updatedAt: now,
          timeline: [
            ...report.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: now,
              stage,
              title: sanitizePlainText(title, 120) || STAGE_LABELS[stage],
              note: sanitizePlainText(note, 350),
              actorLabel: sanitizePlainText(actorLabel, 80),
            },
          ],
        };
      })
    );
  };

  const resolveDuplicatePair = (
    pairKey: string,
    primaryId: string,
    candidateId: string,
    decision: 'confirmed' | 'dismissed'
  ) => {
    setDuplicateDecisions((prev) => ({ ...prev, [pairKey]: decision }));
    if (decision === 'confirmed') {
      const now = new Date().toISOString();
      setReports((prev) => {
        const primary = prev.find((r) => r.id === primaryId);
        return prev.map((r) => {
          if (r.id !== candidateId) return r;
          return {
            ...r,
            duplicateOfId: primaryId,
            status: r.status === 'open' ? 'verifying' : r.status,
            updatedAt: now,
            timeline: [
              ...r.timeline,
              {
                id: `tl-${Date.now()}`,
                timestamp: now,
                stage: 'analysis',
                title: `تأكيد الارتباط ببلاغ مرجعي (${primary?.code ?? primaryId})`,
                note: 'تم دمج المتابعة الميدانية لتفادي ازدواجية الجهد والموارد.',
                actorLabel: 'مراجعة التحليل والتكرار',
              },
            ],
          };
        });
      });
    }
  };

  const createInitiative = (input: NewInitiativeInput, linkReportIds: string[] = []) => {
    const now = new Date().toISOString();
    const nextCode = `IN-2026-0${initiatives.length + 1}`;
    const newId = `init-${Date.now()}`;
    const item: Initiative = {
      id: newId,
      code: nextCode,
      title: sanitizePlainText(input.title, 140),
      description: sanitizePlainText(input.description, 600),
      category: input.category,
      district: input.district,
      leadEntity: sanitizePlainText(input.leadEntity, 100),
      status: input.status,
      beneficiariesTarget: Math.max(1, Math.round(input.beneficiariesTarget)),
      progressPercent: Math.max(0, Math.min(100, Math.round(input.progressPercent))),
      linkedReportIds: linkReportIds,
      createdAt: now,
      isDemo: true,
    };
    setInitiatives((prev) => [item, ...prev]);

    if (linkReportIds.length > 0) {
      setReports((prev) =>
        prev.map((rep) => {
          if (!linkReportIds.includes(rep.id)) return rep;
          return {
            ...rep,
            linkedInitiativeId: newId,
            status: rep.status === 'open' ? 'verifying' : rep.status,
            updatedAt: now,
            timeline: [
              ...rep.timeline,
              {
                id: `tl-${Date.now()}-${rep.id}`,
                timestamp: now,
                stage: 'matching',
                title: `إطلاق مبادرة تغطية فجوة: ${item.title}`,
                note: 'تم إنشاء مبادرة جديدة وربطها بهذا الاحتياج تلقائياً.',
                actorLabel: 'محرك تغطية الفجوات',
              },
            ],
          };
        })
      );
    }
  };

  const updateInitiative = (id: string, patch: Partial<NewInitiativeInput>) => {
    setInitiatives((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              title: patch.title !== undefined ? sanitizePlainText(patch.title, 140) : item.title,
              description:
                patch.description !== undefined
                  ? sanitizePlainText(patch.description, 600)
                  : item.description,
              leadEntity:
                patch.leadEntity !== undefined
                  ? sanitizePlainText(patch.leadEntity, 100)
                  : item.leadEntity,
            }
          : item
      )
    );
  };

  const deleteInitiative = (id: string) => {
    setInitiatives((prev) => prev.filter((item) => item.id !== id));
  };

  const createResource = (input: NewResourceInput) => {
    const item: CivicResource = {
      id: `res-${Date.now()}`,
      name: sanitizePlainText(input.name, 140),
      category: input.category,
      district: input.district,
      providerEntity: sanitizePlainText(input.providerEntity, 100),
      quantityAvailable: Math.max(0, Math.round(input.quantityAvailable)),
      unitLabel: sanitizePlainText(input.unitLabel, 40),
      availability: input.availability,
      notes: sanitizePlainText(input.notes, 300),
      isDemo: true,
    };
    setResources((prev) => [item, ...prev]);
  };

  const updateResource = (id: string, patch: Partial<NewResourceInput>) => {
    setResources((prev) =>
      prev.map((res) =>
        res.id === id
          ? {
              ...res,
              ...patch,
              name: patch.name !== undefined ? sanitizePlainText(patch.name, 140) : res.name,
              providerEntity:
                patch.providerEntity !== undefined
                  ? sanitizePlainText(patch.providerEntity, 100)
                  : res.providerEntity,
              notes: patch.notes !== undefined ? sanitizePlainText(patch.notes, 300) : res.notes,
            }
          : res
      )
    );
  };

  const deleteResource = (id: string) => {
    setResources((prev) => prev.filter((res) => res.id !== id));
  };

  const linkResourceToReport = (reportId: string, resourceId: string, initiativeId?: string) => {
    const now = new Date().toISOString();
    const targetResource = resources.find((r) => r.id === resourceId);
    const targetInitiative = initiativeId
      ? initiatives.find((i) => i.id === initiativeId)
      : undefined;

    setReports((prev) =>
      prev.map((report) => {
        if (report.id !== reportId) return report;
        const already = report.linkedResourceIds.includes(resourceId);
        return {
          ...report,
          linkedResourceIds: already
            ? report.linkedResourceIds
            : [...report.linkedResourceIds, resourceId],
          linkedInitiativeId: initiativeId ?? report.linkedInitiativeId,
          status: report.status === 'open' || report.status === 'verifying' ? 'in_progress' : report.status,
          updatedAt: now,
          timeline: already
            ? report.timeline
            : [
                ...report.timeline,
                {
                  id: `tl-${Date.now()}`,
                  timestamp: now,
                  stage: 'matching',
                  title: `ربط مورد: ${targetResource?.name ?? resourceId}`,
                  note: targetInitiative
                    ? `تمت المطابقة والتخصيص عبر مبادرة «${targetInitiative.title}».`
                    : 'تم تخصيص المورد لتغطية الاحتياج المسجل.',
                  actorLabel: 'منسق المبادرات والموارد',
                },
              ],
        };
      })
    );

    if (initiativeId) {
      setInitiatives((prev) =>
        prev.map((init) =>
          init.id === initiativeId && !init.linkedReportIds.includes(reportId)
            ? { ...init, linkedReportIds: [...init.linkedReportIds, reportId] }
            : init
        )
      );
    }
  };

  const simulateRefresh = () => {
    setIsLoading(true);
    setErrorMessage(null);
    window.setTimeout(() => {
      setIsLoading(false);
    }, 350);
  };

  const resetDemoData = () => {
    localDemoRepository.resetToSeed();
    const fresh = localDemoRepository.loadState();
    setReports(fresh.reports);
    setInitiatives(fresh.initiatives);
    setResources(fresh.resources);
    setEntities(fresh.entities);
    setDuplicateDecisions(fresh.duplicateDecisions);
    setSelectedReportId(null);
    setErrorMessage(null);
  };

  const exportScenarioJson = () => {
    return JSON.stringify(
      {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        note: 'بيانات تجريبية لسيناريو عرض CivicPulse Hub',
        reports,
        initiatives,
        resources,
        entities,
        duplicateDecisions,
      },
      null,
      2
    );
  };

  const importScenarioJson = (jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as {
        reports?: unknown;
        initiatives?: unknown;
        resources?: unknown;
        entities?: unknown;
        duplicateDecisions?: unknown;
      };
      if (
        !parsed ||
        !Array.isArray(parsed.reports) ||
        !Array.isArray(parsed.initiatives) ||
        !Array.isArray(parsed.resources) ||
        !Array.isArray(parsed.entities)
      ) {
        return { ok: false, error: 'صيغة ملف JSON غير صالحة أو تفتقد المصفوفات الأساسية.' };
      }
      setReports(parsed.reports as CivicReport[]);
      setInitiatives(parsed.initiatives as Initiative[]);
      setResources(parsed.resources as CivicResource[]);
      setEntities(parsed.entities as ParticipatingEntity[]);
      setDuplicateDecisions(
        (parsed.duplicateDecisions as Record<string, 'confirmed' | 'dismissed'>) ?? {}
      );
      setSelectedReportId(null);
      return { ok: true };
    } catch {
      return { ok: false, error: 'تعذر قراءة الملف؛ يرجى التأكد من سلامة تنسيق JSON.' };
    }
  };

  const rolePermissions = useMemo(() => {
    return {
      canCreateReport: true,
      canEditOrDeleteReport: demoRole === 'coordinator' || demoRole === 'admin',
      canManageCoordination: demoRole === 'coordinator' || demoRole === 'admin',
      canManageInitiativesAndResources:
        demoRole === 'coordinator' || demoRole === 'initiative_lead' || demoRole === 'admin',
      canVerifyClosure: true,
    };
  }, [demoRole]);

  const metrics = useMemo(() => {
    const totalReports = reports.length;
    const openReports = reports.filter((r) => r.status === 'open').length;
    const verifyingReports = reports.filter((r) => r.status === 'verifying').length;
    const inProgressReports = reports.filter((r) => r.status === 'in_progress').length;
    const closedReports = reports.filter((r) => r.status === 'closed').length;
    const activeInitiatives = initiatives.filter((i) => i.status === 'active').length;
    const handledCount = inProgressReports + closedReports;
    const responseRatePercent =
      totalReports === 0 ? 0 : Math.round((handledCount / totalReports) * 100);
    const avgResolutionHours = computeAverageResolutionHours(reports);

    return {
      totalReports,
      openReports,
      verifyingReports,
      inProgressReports,
      closedReports,
      activeInitiatives,
      responseRatePercent,
      avgResolutionHours,
    };
  }, [reports, initiatives]);

  return (
    <CivicStoreContext.Provider
      value={{
        reports,
        initiatives,
        resources,
        entities,
        duplicateDecisions,
        activeRoute,
        setActiveRoute,
        demoRole,
        setDemoRole,
        isLoading,
        errorMessage,
        clearError: () => setErrorMessage(null),
        selectedReportId,
        setSelectedReportId,
        journeyReportId,
        setJourneyReportId,
        isNewReportOpen,
        setIsNewReportOpen,
        editingReport,
        setEditingReport,
        createReport,
        updateReport,
        deleteReport,
        updateReportStatus,
        verifyReportClosure,
        assignReportTeam,
        addReportTimelineNote,
        resolveDuplicatePair,
        createInitiative,
        updateInitiative,
        deleteInitiative,
        createResource,
        updateResource,
        deleteResource,
        linkResourceToReport,
        simulateRefresh,
        resetDemoData,
        exportScenarioJson,
        importScenarioJson,
        rolePermissions,
        metrics,
      }}
    >
      {children}
    </CivicStoreContext.Provider>
  );
}

export function useCivicStore() {
  const ctx = useContext(CivicStoreContext);
  if (!ctx) throw new Error('useCivicStore must be used inside CivicStoreProvider');
  return ctx;
}
