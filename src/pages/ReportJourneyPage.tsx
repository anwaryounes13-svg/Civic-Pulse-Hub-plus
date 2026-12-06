import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock3,
  FileCheck2,
  GitCommitHorizontal,
  HandHeart,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import { DISTRICT_META, STAGE_LABELS, STATUS_LABELS } from '../data/constants';
import { TimelineEvent } from '../types/civic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input, SelectField, Textarea } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { CategoryText, PriorityText, StatusText } from '../components/StatusIndicator';
import { formatArabicDate } from '../utils/arabicText';

const ORDERED_STAGES: {
  stage: TimelineEvent['stage'];
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    stage: 'intake',
    description: 'توثيق الاحتياج من المواطن أو لجنة الحي مع تحديد القطاع والموقع النصي.',
    icon: FileCheck2,
  },
  {
    stage: 'analysis',
    description: 'تصنيف مبدئي إرشادي، استخراج الكلمات المفتاحية، وفحص التكرار مع البلاغات القائمة.',
    icon: Sparkles,
  },
  {
    stage: 'verification',
    description: 'التحقق البشري من صحة البلاغ وتقدير الأثر الفعلي وتأكيد الأولوية.',
    icon: Clock3,
  },
  {
    stage: 'matching',
    description: 'ربط الاحتياج بالمبادرات المجتمعية والموارد المتوفرة وفق الفئة والنطاق الجغرافي.',
    icon: HandHeart,
  },
  {
    stage: 'coordination',
    description: 'تعيين فريق المتابعة وتوثيق خطوات التنفيذ الميداني في السجل الزمني.',
    icon: Users,
  },
  {
    stage: 'closure',
    description: 'التحقق من اكتمال المعالجة وإغلاق البلاغ مع حفظ سجل الأثر.',
    icon: CheckCircle2,
  },
];

export function ReportJourneyPage() {
  const {
    reports,
    initiatives,
    resources,
    journeyReportId,
    setJourneyReportId,
    updateReportStatus,
    verifyReportClosure,
    setActiveRoute,
  } = useCivicStore();

  const [verifiedByLabel, setVerifiedByLabel] = useState('ممثل لجنة الحي والمستفيدين');
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [beforeSummary, setBeforeSummary] = useState('');
  const [afterSummary, setAfterSummary] = useState('');
  const [verifyNote, setVerifyNote] = useState('');

  const report = reports.find((r) => r.id === journeyReportId) ?? reports[0];

  if (!report) {
    return (
      <Card className="p-10 text-center space-y-3">
        <p className="text-slate-300">لا توجد بلاغات لعرض رحلتها حالياً.</p>
        <Button onClick={() => setActiveRoute('reports')}>الانتقال إلى البلاغات</Button>
      </Card>
    );
  }

  const completedStages = new Set(report.timeline.map((t) => t.stage));
  const linkedInit = initiatives.find((i) => i.id === report.linkedInitiativeId);
  const linkedRes = resources.filter((r) => report.linkedResourceIds.includes(r.id));

  const nextStepAction = () => {
    if (report.status === 'open') {
      updateReportStatus(
        report.id,
        'verifying',
        'تم انتقال البلاغ إلى مرحلة التحقق الميداني ضمن عرض الرحلة التفاعلي.'
      );
    } else if (report.status === 'verifying') {
      updateReportStatus(
        report.id,
        'in_progress',
        'تم اعتماد الاحتياج وتوجيه فريق التنفيذ والموارد المخصصة.'
      );
    } else if (report.status === 'in_progress') {
      updateReportStatus(
        report.id,
        'closed',
        'تم التحقق من اكتمال الاستجابة الميدانية وإغلاق البلاغ بنجاح.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-cyan-300">
            عرض تحكيمي تفاعلي — من الاستلام حتى الاستجابة والإغلاق
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            رحلة البلاغ والقيمة المضافة
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            اختر أي بلاغ تجريبي لاستعراض المراحل الست التي تحول البلاغ الفردي إلى استجابة منسقة قابلة للقياس.
          </p>
        </div>

        <div className="w-full lg:w-96 space-y-1">
          <label htmlFor="journey-select" className="text-xs text-slate-400 block">
            البلاغ قيد الاستعراض:
          </label>
          <SelectField
            id="journey-select"
            value={report.id}
            onChange={(e) => setJourneyReportId(e.target.value)}
          >
            {reports.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} — {r.title} ({STATUS_LABELS[r.status]})
              </option>
            ))}
          </SelectField>
        </div>
      </div>

      {/* Selected Report Summary */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono text-cyan-300">{report.code}</span>
              <span aria-hidden="true">·</span>
              <span>{DISTRICT_META[report.district].nameAr}</span>
              <span aria-hidden="true">·</span>
              <span>{report.locationText}</span>
            </div>
            <CardTitle className="text-lg">{report.title}</CardTitle>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <StatusText status={report.status} />
              <PriorityText priority={report.priority} />
              <CategoryText category={report.category} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {report.status !== 'closed' && (
              <Button size="sm" onClick={nextStepAction}>
                <GitCommitHorizontal className="h-4 w-4" />
                <span>تقديم البلاغ للمرحلة التالية</span>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setActiveRoute('initiatives')}>
              <span>المطابقة والموارد</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg border border-slate-800 bg-[#081121] p-3.5 space-y-1">
            <div className="text-slate-400">فريق المتابعة</div>
            <div className="font-semibold text-slate-100">
              {report.assignedTeam ?? 'لم يتم تعيين فريق بعد'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#081121] p-3.5 space-y-1">
            <div className="text-slate-400">المبادرة المرتبطة</div>
            <div className="font-semibold text-cyan-300">
              {linkedInit ? linkedInit.title : 'غير مربوط بمبادرة بعد'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#081121] p-3.5 space-y-1">
            <div className="text-slate-400">الموارد المخصصة</div>
            <div className="font-semibold text-emerald-300">
              {linkedRes.length > 0 ? linkedRes.map((r) => r.name).join('، ') : 'لا توجد موارد مخصصة بعد'}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 6-Stage Journey Stepper */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ORDERED_STAGES.map((item) => {
          const Icon = item.icon;
          const stageEvents = report.timeline.filter((t) => t.stage === item.stage);
          const isCompleted = completedStages.has(item.stage);

          return (
            <Card
              key={item.stage}
              className={
                isCompleted
                  ? 'border-cyan-500/35 bg-[#0D1C34]'
                  : 'border-slate-800/70 bg-[#091223] opacity-80'
              }
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{STAGE_LABELS[item.stage]}</span>
                  </span>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>منجز</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Circle className="h-3.5 w-3.5" />
                      <span>مرحلة قادمة</span>
                    </span>
                  )}
                </div>
                <CardDescription className="text-xs pt-1">{item.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {stageEvents.length === 0 ? (
                  <div className="text-xs text-slate-500 border-t border-slate-800/70 pt-2.5">
                    لم تُسجل أحداث في هذه المرحلة بعد.
                  </div>
                ) : (
                  stageEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="border-t border-slate-800/70 pt-2.5 text-xs space-y-1"
                    >
                      <div className="font-semibold text-slate-100">{ev.title}</div>
                      <p className="text-slate-300 leading-relaxed">{ev.note}</p>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {ev.actorLabel} · {formatArabicDate(ev.timestamp, true)}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Proof of Closure & Community Verification Section */}
      <Card>
        <CardHeader className="border-b border-slate-800/80 pb-4">
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>إثبات الإغلاق والتحقق المجتمعي (قبل / بعد)</span>
          </CardTitle>
          <CardDescription>
            توثيق الأثر الفعلي بعد انتهاء المعالجة مع تقييم الرضا المجتمعي لإغلاق حلقة المساءلة.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {report.closureVerification ? (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-emerald-400">
                  تم التحقق المجتمعي بواسطة: {report.closureVerification.verifiedByLabel}
                </span>
                <span className="font-mono text-cyan-300 tabular-nums">
                  تقييم الرضا: {report.closureVerification.satisfactionRating} / 5 ·{' '}
                  {formatArabicDate(report.closureVerification.verifiedAt, true)}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-800 bg-[#081121] p-4 space-y-1">
                  <div className="text-slate-400 font-semibold">الوضع قبل المعالجة</div>
                  <p className="text-slate-200 leading-relaxed">
                    {report.closureVerification.beforeSummary}
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-1">
                  <div className="text-emerald-300 font-semibold">الوضع بعد المعالجة</div>
                  <p className="text-slate-100 leading-relaxed">
                    {report.closureVerification.afterSummary}
                  </p>
                </div>
              </div>
              {report.closureVerification.note && (
                <p className="text-slate-300">ملاحظة التحقق: {report.closureVerification.note}</p>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (afterSummary.trim().length < 6) return;
                verifyReportClosure(report.id, {
                  verifiedByLabel,
                  satisfactionRating: rating,
                  beforeSummary: beforeSummary || report.title,
                  afterSummary,
                  note: verifyNote,
                });
                setBeforeSummary('');
                setAfterSummary('');
                setVerifyNote('');
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="verify-by" className="text-xs font-semibold text-slate-200 block">
                    جهة التحقق المجتمعي
                  </label>
                  <Input
                    id="verify-by"
                    value={verifiedByLabel}
                    onChange={(e) => setVerifiedByLabel(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="verify-rating" className="text-xs font-semibold text-slate-200 block">
                    تقييم الرضا بعد الاستجابة
                  </label>
                  <SelectField
                    id="verify-rating"
                    value={String(rating)}
                    onChange={(e) => setRating(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  >
                    <option value="5">5 / 5 — معالجة مكتملة ومرضية</option>
                    <option value="4">4 / 5 — جيدة جداً</option>
                    <option value="3">3 / 5 — مقبولة مع ملاحظات</option>
                    <option value="2">2 / 5 — تحتاج متابعة إضافية</option>
                    <option value="1">1 / 5 — لم تُحل المشكلة</option>
                  </SelectField>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="verify-before" className="text-xs font-semibold text-slate-200 block">
                    ملخص الوضع قبل المعالجة
                  </label>
                  <Textarea
                    id="verify-before"
                    value={beforeSummary}
                    onChange={(e) => setBeforeSummary(e.target.value)}
                    placeholder={`مثال: ${report.title}`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="verify-after" className="text-xs font-semibold text-slate-200 block">
                    ملخص الوضع بعد المعالجة *
                  </label>
                  <Textarea
                    id="verify-after"
                    value={afterSummary}
                    onChange={(e) => setAfterSummary(e.target.value)}
                    placeholder="صف الأثر الملموس بعد تدخل المبادرة أو الفريق..."
                    required
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Input
                  className="flex-1 min-w-[220px]"
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="ملاحظة ختامية اختيارية..."
                />
                <Button type="submit" variant="emerald">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>توثيق التحقق وإغلاق البلاغ</span>
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
