import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  ClipboardCheck,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import { DISTRICT_META, STAGE_LABELS, STATUS_LABELS } from '../data/constants';
import { ReportStatus, TimelineEvent } from '../types/civic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input, SelectField, Textarea } from '../components/ui/input';
import { StatusText } from '../components/StatusIndicator';
import { formatArabicDate } from '../utils/arabicText';

export function CoordinationPage() {
  const {
    reports,
    entities,
    assignReportTeam,
    updateReportStatus,
    addReportTimelineNote,
    setSelectedReportId,
    rolePermissions,
  } = useCivicStore();

  const [targetReportId, setTargetReportId] = useState<string>(reports[0]?.id ?? '');
  const [selectedTeam, setSelectedTeam] = useState<string>(entities[0]?.name ?? '');
  const [nextStatus, setNextStatus] = useState<ReportStatus>('in_progress');
  const [actionStage, setActionStage] = useState<TimelineEvent['stage']>('coordination');
  const [actionNote, setActionNote] = useState('');
  const [showOfflineSafetyGuide, setShowOfflineSafetyGuide] = useState(false);

  const activeReport = reports.find((r) => r.id === targetReportId) ?? reports[0];

  const allTimelineEvents = reports
    .flatMap((r) =>
      r.timeline.map((ev) => ({
        ...ev,
        reportId: r.id,
        reportCode: r.code,
        reportTitle: r.title,
        district: r.district,
      }))
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const handleAssignAndLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReport) return;
    if (selectedTeam.trim()) {
      assignReportTeam(activeReport.id, selectedTeam.trim());
    }
    if (nextStatus !== activeReport.status) {
      updateReportStatus(
        activeReport.id,
        nextStatus,
        actionNote || `تحديث تنسيقي إلى حالة ${STATUS_LABELS[nextStatus]}`,
        selectedTeam || 'منسق الاستجابة'
      );
    } else if (actionNote.trim()) {
      addReportTimelineNote(
        activeReport.id,
        actionStage,
        'إجراء تنسيقي ميداني',
        actionNote,
        selectedTeam || 'منسق الاستجابة'
      );
    }
    setActionNote('');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800/80 pb-5 space-y-1.5">
        <div className="text-xs font-medium text-cyan-300">
          تنسيق الجهات الميدانية وتوثيق الإجراءات (بيانات تجريبية — بدون تواصل أو إشعارات حية)
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          الاستجابة والتنسيق
        </h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          تعيين الفرق المشاركة، تحديث حالات المعالجة، وتوثيق السجل الزمني للإجراءات لكل بلاغ.
        </p>
      </div>

      {/* Mandatory Emergency Disclaimer & Offline Guidance Box */}
      <section
        aria-label="تنبيه الطوارئ والسلامة"
        className="rounded-xl border border-red-500/40 bg-red-500/10 p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-red-300 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-red-200">
                تنبيه مهم: المنصة ليست خدمة طوارئ أو إسعاف
              </h2>
              <p className="text-xs text-red-100/90 leading-relaxed max-w-3xl">
                CivicPulse Hub أداة للتنسيق المجتمعي والخدمي فقط، ولا تقدم خدمة إسعاف أو إرسالاً طارئاً فورياً (Dispatch) ولا زمن وصول تقديري. في الحالات المهددة للحياة أو الحوادث الخطرة أو الحرائق، يجب الاتصال فوراً بخدمات الطوارئ الرسمية المحلية المعتمدة في بلدك أو مدينتك.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowOfflineSafetyGuide((v) => !v)}
            className="shrink-0 border-red-400/40 text-red-100 hover:bg-red-500/20"
          >
            <BookOpenCheck className="h-4 w-4" />
            <span>{showOfflineSafetyGuide ? 'إخفاء الإرشادات' : 'وحدة التوجيه المعلوماتي (غير متصل)'}</span>
          </Button>
        </div>

        {showOfflineSafetyGuide && (
          <div className="rounded-lg border border-red-400/30 bg-[#081121]/90 p-4 text-xs text-slate-200 space-y-2">
            <div className="font-semibold text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4" />
              <span>إرشادات السلامة المعلوماتية (محتوى ثابت غير متصل بالشبكة):</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-slate-300 leading-relaxed">
              <li>عند الاشتباه في تماس كهربائي أو سقوط كابل إنارة: ابتعد مسافة آمنة وامنع اقتراب الأطفال وتواصل مع الطوارئ الرسمية المختصة فوراً.</li>
              <li>عند تسرب مياه كثيف يهدد أساسيات المباني: أبلغ الجهات الرسمية المختصة أولاً قبل توثيق الحاجة التطوعية في المنصة.</li>
              <li>لا يحتوي هذا النموذج على أي أزرار اتصال مباشر أو أرقام شخصية لحماية الخصوصية ومنع الاعتماد الخاطئ أثناء الطوارئ.</li>
            </ul>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Assignment & Action Form */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-slate-800/80 pb-4">
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-cyan-400" />
              <span>تعيين مسؤول / فريق وتحديث الحالة</span>
            </CardTitle>
            <CardDescription>
              اختر البلاغ وأسند المتابعة لإحدى الجهات المشاركة مع توثيق الإجراء في السجل الزمني.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {!rolePermissions.canManageCoordination && (
              <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                معاينة الدور الحالي لا تتيح تعيين الفرق أو تعديل الحالة (صلاحية توضيحية خاصة بدور المنسق والمشرف).
              </div>
            )}
            <form onSubmit={handleAssignAndLog} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="coord-report" className="text-xs font-semibold text-slate-200 block">
                  البلاغ المستهدف
                </label>
                <SelectField
                  id="coord-report"
                  value={activeReport?.id ?? ''}
                  onChange={(e) => setTargetReportId(e.target.value)}
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.title}
                    </option>
                  ))}
                </SelectField>
              </div>

              {activeReport && (
                <div className="rounded-lg border border-slate-800 bg-[#081121] p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">{DISTRICT_META[activeReport.district].nameAr}</span>
                    <StatusText status={activeReport.status} />
                  </div>
                  <div className="text-slate-300">
                    الفريق الحالي: {activeReport.assignedTeam ?? 'غير معين بعد'}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="coord-team" className="text-xs font-semibold text-slate-200 block">
                  الجهة / الفريق المعين (أدوار تنظيمية بدون بيانات شخصية)
                </label>
                <SelectField
                  id="coord-team"
                  value={selectedTeam}
                  onChange={(e) => setSelectedTeam(e.target.value)}
                >
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.name}>
                      {ent.name}
                    </option>
                  ))}
                  <option value="فريق طوارئ المياه المجتمعي — القطاع الشمالي">
                    فريق طوارئ المياه المجتمعي — القطاع الشمالي
                  </option>
                  <option value="وحدة صيانة الإنارة البلدية — شرق">
                    وحدة صيانة الإنارة البلدية — شرق
                  </option>
                </SelectField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="coord-status" className="text-xs font-semibold text-slate-200 block">
                    الحالة المستهدفة
                  </label>
                  <SelectField
                    id="coord-status"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as ReportStatus)}
                  >
                    {Object.entries(STATUS_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="coord-stage" className="text-xs font-semibold text-slate-200 block">
                    تصنيف المرحلة
                  </label>
                  <SelectField
                    id="coord-stage"
                    value={actionStage}
                    onChange={(e) => setActionStage(e.target.value as TimelineEvent['stage'])}
                  >
                    {Object.entries(STAGE_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="coord-note" className="text-xs font-semibold text-slate-200 block">
                  تفاصيل الإجراء الميداني
                </label>
                <Textarea
                  id="coord-note"
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder="مثال: تم تنسيق جولة المعاينة وتحديد المستلزمات المطلوبة..."
                  maxLength={300}
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={!rolePermissions.canManageCoordination}
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>تثبيت التعيين وتحديث السجل الزمني</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Chronological Coordination Log */}
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-slate-800/80 pb-4">
            <CardTitle>السجل الزمني الموحد للاستجابة والتنسيق</CardTitle>
            <CardDescription>
              عرض تسلسلي لجميع التحديثات والتعيينات الميدانية عبر البلاغات ({allTimelineEvents.length} حدثاً)
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 max-h-[560px] overflow-y-auto">
            <ol className="space-y-3">
              {allTimelineEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-lg border border-slate-800 bg-[#081121] p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedReportId(ev.reportId)}
                        className="font-mono font-semibold text-cyan-300 hover:underline cursor-pointer"
                      >
                        {ev.reportCode}
                      </button>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="font-semibold text-white">{ev.title}</span>
                    </div>
                    <span className="text-slate-400 tabular-nums">
                      {formatArabicDate(ev.timestamp, true)}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{ev.note}</p>
                  <div className="text-[11px] text-slate-500">
                    {STAGE_LABELS[ev.stage]} · {DISTRICT_META[ev.district].nameAr} · {ev.actorLabel}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
