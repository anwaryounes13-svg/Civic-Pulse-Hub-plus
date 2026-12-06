import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Edit3,
  HandHeart,
  Link2,
  Package,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import {
  computeResourceMatchSuggestions,
  detectUnmetNeedGaps,
} from '../services/matchingService';
import { CATEGORY_LABELS, DISTRICT_META } from '../data/constants';
import { CivicResource, DistrictId, Initiative, ReportCategory } from '../types/civic';
import { Card } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Button } from '../components/ui/button';
import { Input, SelectField, Textarea } from '../components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { CategoryText } from '../components/StatusIndicator';
import { formatNumberLatin } from '../utils/arabicText';

const INIT_STATUS_LABELS = {
  active: 'نشطة',
  planning: 'قيد التخطيط',
  completed: 'مكتملة',
};

const RESOURCE_AVAIL_LABELS = {
  available: 'متوفر بالكامل',
  partial: 'متوفر جزئياً',
  allocated: 'مخصص بالكامل',
};

const ENTITY_TYPE_LABELS = {
  municipal_unit: 'وحدة بلدية شريكة',
  volunteer_team: 'فريق تطوعي',
  charity_partner: 'جمعية / شريك أهلي',
  community_committee: 'لجنة حي مجتمعية',
};

export function InitiativesResourcesPage() {
  const {
    reports,
    initiatives,
    resources,
    entities,
    createInitiative,
    updateInitiative,
    deleteInitiative,
    createResource,
    updateResource,
    deleteResource,
    linkResourceToReport,
    setSelectedReportId,
    rolePermissions,
  } = useCivicStore();

  const [initModalOpen, setInitModalOpen] = useState(false);
  const [editingInitiative, setEditingInitiative] = useState<Initiative | null>(null);
  const [pendingGapReportIds, setPendingGapReportIds] = useState<string[]>([]);

  const [resModalOpen, setResModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<CivicResource | null>(null);

  // Initiative form state
  const [initTitle, setInitTitle] = useState('');
  const [initDesc, setInitDesc] = useState('');
  const [initCat, setInitCat] = useState<ReportCategory>('water');
  const [initDist, setInitDist] = useState<DistrictId>('salam');
  const [initLead, setInitLead] = useState('');
  const [initTarget, setInitTarget] = useState('150');
  const [initStatus, setInitStatus] = useState<'active' | 'planning' | 'completed'>('active');

  // Resource form state
  const [resName, setResName] = useState('');
  const [resCat, setResCat] = useState<ReportCategory>('water');
  const [resDist, setResDist] = useState<DistrictId>('salam');
  const [resProvider, setResProvider] = useState('');
  const [resQty, setResQty] = useState('5');
  const [resUnit, setResUnit] = useState('وحدة');
  const [resAvailability, setResAvailability] = useState<'available' | 'partial' | 'allocated'>(
    'available'
  );
  const [resNotes, setResNotes] = useState('');

  const matchSuggestions = useMemo(
    () => computeResourceMatchSuggestions(reports, resources, initiatives),
    [reports, resources, initiatives]
  );

  const unmetGaps = useMemo(
    () => detectUnmetNeedGaps(reports, resources, initiatives),
    [reports, resources, initiatives]
  );

  const openNewInitiative = (prefill?: {
    title: string;
    description: string;
    category: ReportCategory;
    district: DistrictId;
    reportIds: string[];
  }) => {
    setEditingInitiative(null);
    if (prefill) {
      setInitTitle(prefill.title);
      setInitDesc(prefill.description);
      setInitCat(prefill.category);
      setInitDist(prefill.district);
      setInitLead('فريق التنسيق المحلي بالحي');
      setInitTarget('120');
      setInitStatus('active');
      setPendingGapReportIds(prefill.reportIds);
    } else {
      setInitTitle('');
      setInitDesc('');
      setInitCat('water');
      setInitDist('salam');
      setInitLead('');
      setInitTarget('150');
      setInitStatus('active');
      setPendingGapReportIds([]);
    }
    setInitModalOpen(true);
  };

  const openEditInitiative = (init: Initiative) => {
    setEditingInitiative(init);
    setPendingGapReportIds([]);
    setInitTitle(init.title);
    setInitDesc(init.description);
    setInitCat(init.category);
    setInitDist(init.district);
    setInitLead(init.leadEntity);
    setInitTarget(String(init.beneficiariesTarget));
    setInitStatus(init.status);
    setInitModalOpen(true);
  };

  const handleSaveInitiative = (e: React.FormEvent) => {
    e.preventDefault();
    if (initTitle.trim().length < 4 || initLead.trim().length < 3) return;
    if (editingInitiative) {
      updateInitiative(editingInitiative.id, {
        title: initTitle,
        description: initDesc,
        category: initCat,
        district: initDist,
        leadEntity: initLead,
        status: initStatus,
        beneficiariesTarget: Number(initTarget) || 100,
      });
    } else {
      createInitiative(
        {
          title: initTitle,
          description: initDesc || 'مبادرة مجتمعية تجريبية لتلبية احتياجات الحي.',
          category: initCat,
          district: initDist,
          leadEntity: initLead,
          status: initStatus,
          beneficiariesTarget: Number(initTarget) || 100,
          progressPercent: 15,
        },
        pendingGapReportIds
      );
    }
    setInitModalOpen(false);
    setEditingInitiative(null);
    setPendingGapReportIds([]);
  };

  const openNewResource = () => {
    setEditingResource(null);
    setResName('');
    setResCat('water');
    setResDist('salam');
    setResProvider('');
    setResQty('5');
    setResUnit('وحدة');
    setResAvailability('available');
    setResNotes('');
    setResModalOpen(true);
  };

  const openEditResource = (res: CivicResource) => {
    setEditingResource(res);
    setResName(res.name);
    setResCat(res.category);
    setResDist(res.district);
    setResProvider(res.providerEntity);
    setResQty(String(res.quantityAvailable));
    setResUnit(res.unitLabel);
    setResAvailability(res.availability);
    setResNotes(res.notes);
    setResModalOpen(true);
  };

  const handleSaveResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (resName.trim().length < 3 || resProvider.trim().length < 3) return;
    if (editingResource) {
      updateResource(editingResource.id, {
        name: resName,
        category: resCat,
        district: resDist,
        providerEntity: resProvider,
        quantityAvailable: Number(resQty) || 0,
        unitLabel: resUnit || 'وحدة',
        availability: resAvailability,
        notes: resNotes,
      });
    } else {
      createResource({
        name: resName,
        category: resCat,
        district: resDist,
        providerEntity: resProvider,
        quantityAvailable: Number(resQty) || 1,
        unitLabel: resUnit || 'وحدة',
        availability: resAvailability,
        notes: resNotes || 'مورد مضاف في البيئة التجريبية.',
      });
    }
    setResModalOpen(false);
    setEditingResource(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-cyan-300">
            ربط العرض المجتمعي بالطلب الميداني (بيانات تجريبية)
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            المبادرات والموارد والمطابقة
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            إدارة المبادرات المحلية، الموارد المتاحة، والجهات المشاركة مع رصد فجوات الاحتياج واقتراحات مطابقة مفسَّرة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            disabled={!rolePermissions.canManageInitiativesAndResources}
            onClick={openNewResource}
          >
            <Plus className="h-4 w-4" />
            <span>إضافة مورد</span>
          </Button>
          <Button
            size="sm"
            disabled={!rolePermissions.canManageInitiativesAndResources}
            onClick={() => openNewInitiative()}
          >
            <Plus className="h-4 w-4" />
            <span>إضافة مبادرة</span>
          </Button>
        </div>
      </div>

      {!rolePermissions.canManageInitiativesAndResources && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          معاينة دور «مواطن مُبلِّغ»: يمكنك استعراض المبادرات والموارد والمطابقات؛ الإضافة والتعديل والربط مفعّلة لأدوار المنسق وقائد المبادرة.
        </div>
      )}

      <Tabs defaultValue="matching">
        <TabsList>
          <TabsTrigger value="matching">
            <Sparkles className="h-3.5 w-3.5" />
            <span>المطابقة والفجوات ({matchSuggestions.length + unmetGaps.length})</span>
          </TabsTrigger>
          <TabsTrigger value="initiatives">
            <HandHeart className="h-3.5 w-3.5" />
            <span>المبادرات ({initiatives.length})</span>
          </TabsTrigger>
          <TabsTrigger value="resources">
            <Package className="h-3.5 w-3.5" />
            <span>الموارد ({resources.length})</span>
          </TabsTrigger>
          <TabsTrigger value="entities">
            <Building2 className="h-3.5 w-3.5" />
            <span>الجهات والفرق ({entities.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Suggested Matches + Unmet Need Gaps */}
        <TabsContent value="matching" className="space-y-6">
          {unmetGaps.length > 0 && (
            <section aria-label="فجوات الاحتياج غير المغطاة" className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                <AlertCircle className="h-4 w-4" />
                <span>فجوات احتياج غير مغطاة — مقترح إطلاق مبادرة جديدة ({unmetGaps.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {unmetGaps.map((gap) => (
                  <Card key={gap.id} className="p-4 border-amber-500/30 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <CategoryText category={gap.category} />
                      <span className="font-mono text-amber-300 tabular-nums">
                        {DISTRICT_META[gap.district].nameAr} · {gap.reportIds.length} بلاغ
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-white">
                      {gap.suggestedInitiativeTitle}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <span className="text-slate-400">سبب رصد الفجوة: </span>
                      {gap.gapReason} ({gap.reportCodes.join('، ')})
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!rolePermissions.canManageInitiativesAndResources}
                      onClick={() =>
                        openNewInitiative({
                          title: gap.suggestedInitiativeTitle,
                          description: gap.suggestedInitiativeDescription,
                          category: gap.category,
                          district: gap.district,
                          reportIds: gap.reportIds,
                        })
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>إطلاق مبادرة تغطي الفجوة</span>
                    </Button>
                  </Card>
                ))}
              </div>
            </section>
          )}

          <div className="space-y-4">
            {matchSuggestions.length === 0 ? (
              <Card className="p-10 text-center text-sm text-slate-400">
                لا توجد اقتراحات مطابقة جديدة حالياً بين البلاغات النشطة والموارد المتوفرة.
              </Card>
            ) : (
              matchSuggestions.map((match) => {
                const report = reports.find((r) => r.id === match.reportId);
                const resource = resources.find((r) => r.id === match.resourceId);
                if (!report || !resource) return null;

                return (
                  <Card key={match.id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 pb-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-cyan-300 tabular-nums">
                          مواءمة {match.matchScore}%
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <CategoryText category={report.category} />
                      </div>
                      {match.alreadyLinked ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>مرتبط ومُخصص للبلاغ</span>
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          disabled={!rolePermissions.canManageInitiativesAndResources}
                          onClick={() =>
                            linkResourceToReport(report.id, resource.id, match.initiativeId)
                          }
                        >
                          <Link2 className="h-3.5 w-3.5" />
                          <span>اعتماد ربط المورد بالبلاغ</span>
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="rounded-lg border border-slate-800 bg-[#081121] p-3.5 space-y-1">
                        <div className="text-slate-400">الاحتياج / البلاغ ({report.code})</div>
                        <button
                          type="button"
                          onClick={() => setSelectedReportId(report.id)}
                          className="text-sm font-semibold text-white hover:text-cyan-300 text-right cursor-pointer"
                        >
                          {report.title}
                        </button>
                        <div className="text-slate-400">
                          {DISTRICT_META[report.district].nameAr} — {report.locationText}
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-800 bg-[#081121] p-3.5 space-y-1">
                        <div className="text-slate-400">المورد المقترح ({resource.providerEntity})</div>
                        <div className="text-sm font-semibold text-cyan-200">{resource.name}</div>
                        <div className="text-slate-400 tabular-nums">
                          {DISTRICT_META[resource.district].nameAr} · المتاح:{' '}
                          {formatNumberLatin(resource.quantityAvailable)} {resource.unitLabel}
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-300">
                      <span className="font-semibold text-slate-200">سبب المطابقة: </span>
                      <span>{match.reason}</span>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* Initiatives CRUD */}
        <TabsContent value="initiatives" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {initiatives.map((init) => (
            <Card key={init.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-cyan-300">{init.code}</span>
                  <span className="text-slate-300 font-medium">
                    {INIT_STATUS_LABELS[init.status]}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-white">{init.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{init.description}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 pt-1">
                  <CategoryText category={init.category} />
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>{DISTRICT_META[init.district].nameAr}</span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span>{init.leadEntity}</span>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-800/80 pt-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      المستفيدون المستهدفون: {formatNumberLatin(init.beneficiariesTarget)}
                    </span>
                    <span className="font-mono text-cyan-300 tabular-nums">
                      {init.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-cyan-500"
                      style={{ width: `${init.progressPercent}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!rolePermissions.canManageInitiativesAndResources}
                    onClick={() =>
                      updateInitiative(init.id, {
                        progressPercent: Math.min(100, init.progressPercent + 10),
                        status: init.progressPercent + 10 >= 100 ? 'completed' : 'active',
                      })
                    }
                  >
                    تحديث التقدم +10%
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`تعديل ${init.title}`}
                      disabled={!rolePermissions.canManageInitiativesAndResources}
                      onClick={() => openEditInitiative(init)}
                    >
                      <Edit3 className="h-4 w-4 text-slate-300" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`حذف ${init.title}`}
                      disabled={!rolePermissions.canManageInitiativesAndResources}
                      onClick={() => deleteInitiative(init.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-400" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </TabsContent>

        {/* Resources CRUD */}
        <TabsContent value="resources" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resources.map((res) => (
            <Card key={res.id} className="p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <CategoryText category={res.category} />
                  <span
                    className={
                      res.availability === 'available'
                        ? 'text-emerald-400 font-medium'
                        : res.availability === 'partial'
                          ? 'text-amber-300 font-medium'
                          : 'text-slate-400 font-medium'
                    }
                  >
                    {RESOURCE_AVAIL_LABELS[res.availability]}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-white">{res.name}</h3>
                <p className="text-xs text-slate-400">{res.notes}</p>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs">
                <div className="text-slate-300 tabular-nums">
                  {DISTRICT_META[res.district].nameAr} · {res.providerEntity} ·{' '}
                  <strong className="text-cyan-300">
                    {formatNumberLatin(res.quantityAvailable)} {res.unitLabel}
                  </strong>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`تعديل مورد ${res.name}`}
                    disabled={!rolePermissions.canManageInitiativesAndResources}
                    onClick={() => openEditResource(res)}
                  >
                    <Edit3 className="h-4 w-4 text-slate-300" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`حذف مورد ${res.name}`}
                    disabled={!rolePermissions.canManageInitiativesAndResources}
                    onClick={() => deleteResource(res.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-400" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </TabsContent>

        {/* Participating Entities */}
        <TabsContent value="entities" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entities.map((ent) => (
            <Card key={ent.id} className="p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-cyan-300 font-medium">{ENTITY_TYPE_LABELS[ent.type]}</span>
                <span className="text-slate-400 tabular-nums">
                  مهام نشطة: {formatNumberLatin(ent.activeAssignments)}
                </span>
              </div>
              <h3 className="text-base font-semibold text-white">{ent.name}</h3>
              <div className="text-xs text-slate-300">
                نطاق التغطية: {ent.districtsCovered.map((d) => DISTRICT_META[d].nameAr).join('، ')}
              </div>
              <div className="text-xs text-slate-400">
                التخصصات: {ent.focusCategories.map((c) => CATEGORY_LABELS[c]).join(' · ')}
              </div>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {/* Add / Edit Initiative Modal */}
      <Dialog open={initModalOpen} onOpenChange={setInitModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingInitiative ? `تعديل المبادرة ${editingInitiative.code}` : 'إضافة مبادرة مجتمعية جديدة'}
            </DialogTitle>
            <DialogDescription>
              {pendingGapReportIds.length > 0
                ? 'سيتم ربط المبادرة تلقائياً ببلاغات الفجوة المحددة عند الحفظ.'
                : 'تُحفظ المبادرة محلياً في المتصفح للعرض والتحكيم.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveInitiative} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="init-title" className="text-xs font-semibold block">
                اسم المبادرة *
              </label>
              <Input
                id="init-title"
                value={initTitle}
                onChange={(e) => setInitTitle(e.target.value)}
                placeholder="مثال: مبادرة تظليل ممرات المشاة"
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="init-lead" className="text-xs font-semibold block">
                  الجهة المنفذة *
                </label>
                <Input
                  id="init-lead"
                  value={initLead}
                  onChange={(e) => setInitLead(e.target.value)}
                  placeholder="مثال: فريق شباب أمان الحي"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="init-status" className="text-xs font-semibold block">
                  حالة المبادرة
                </label>
                <SelectField
                  id="init-status"
                  value={initStatus}
                  onChange={(e) =>
                    setInitStatus(e.target.value as 'active' | 'planning' | 'completed')
                  }
                >
                  {Object.entries(INIT_STATUS_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="init-cat" className="text-xs font-semibold block">
                  الفئة
                </label>
                <SelectField
                  id="init-cat"
                  value={initCat}
                  onChange={(e) => setInitCat(e.target.value as ReportCategory)}
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="init-dist" className="text-xs font-semibold block">
                  الحي
                </label>
                <SelectField
                  id="init-dist"
                  value={initDist}
                  onChange={(e) => setInitDist(e.target.value as DistrictId)}
                >
                  {Object.values(DISTRICT_META).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameAr}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="init-target" className="text-xs font-semibold block">
                  المستفيدون المستهدفون
                </label>
                <Input
                  id="init-target"
                  type="number"
                  min={1}
                  value={initTarget}
                  onChange={(e) => setInitTarget(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="init-desc" className="text-xs font-semibold block">
                الوصف
              </label>
              <Textarea
                id="init-desc"
                value={initDesc}
                onChange={(e) => setInitDesc(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setInitModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit">
                {editingInitiative ? 'حفظ التعديلات' : 'حفظ المبادرة'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Resource Modal */}
      <Dialog open={resModalOpen} onOpenChange={setResModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingResource ? 'تعديل بيانات المورد' : 'إضافة مورد مجتمعي جديد'}
            </DialogTitle>
            <DialogDescription>يتاح المورد مباشرة لمحرك المطابقة المقترحة.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveResource} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="res-name" className="text-xs font-semibold block">
                اسم المورد *
              </label>
              <Input
                id="res-name"
                value={resName}
                onChange={(e) => setResName(e.target.value)}
                placeholder="مثال: خزانات مياه متنقلة سعة 2000 لتر"
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="res-provider" className="text-xs font-semibold block">
                  الجهة الموفرة *
                </label>
                <Input
                  id="res-provider"
                  value={resProvider}
                  onChange={(e) => setResProvider(e.target.value)}
                  placeholder="مثال: جمعية سقيا للتنمية المحلية"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="res-avail" className="text-xs font-semibold block">
                  حالة التوفر
                </label>
                <SelectField
                  id="res-avail"
                  value={resAvailability}
                  onChange={(e) =>
                    setResAvailability(e.target.value as 'available' | 'partial' | 'allocated')
                  }
                >
                  {Object.entries(RESOURCE_AVAIL_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="res-cat" className="text-xs font-semibold block">
                  الفئة
                </label>
                <SelectField
                  id="res-cat"
                  value={resCat}
                  onChange={(e) => setResCat(e.target.value as ReportCategory)}
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="res-dist" className="text-xs font-semibold block">
                  الحي
                </label>
                <SelectField
                  id="res-dist"
                  value={resDist}
                  onChange={(e) => setResDist(e.target.value as DistrictId)}
                >
                  {Object.values(DISTRICT_META).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nameAr}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="res-qty" className="text-xs font-semibold block">
                  الكمية المتاحة
                </label>
                <Input
                  id="res-qty"
                  type="number"
                  min={0}
                  value={resQty}
                  onChange={(e) => setResQty(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="res-unit" className="text-xs font-semibold block">
                  وحدة القياس
                </label>
                <Input
                  id="res-unit"
                  value={resUnit}
                  onChange={(e) => setResUnit(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="res-notes" className="text-xs font-semibold block">
                  ملاحظات التوفر
                </label>
                <Input
                  id="res-notes"
                  value={resNotes}
                  onChange={(e) => setResNotes(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setResModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit">
                {editingResource ? 'حفظ التعديلات' : 'حفظ المورد'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
