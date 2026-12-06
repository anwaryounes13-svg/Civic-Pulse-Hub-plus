import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Edit3,
  Link2,
  MapPin,
  Paperclip,
  Trash2,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input, SelectField } from './ui/input';
import { useCivicStore } from '../context/CivicStoreContext';
import { DISTRICT_META, STAGE_LABELS, STATUS_LABELS } from '../data/constants';
import { ReportStatus } from '../types/civic';
import { formatArabicDate } from '../utils/arabicText';
import { CategoryText, PriorityText, StatusText } from './StatusIndicator';

export function ReportDetailDialog() {
  const {
    reports,
    initiatives,
    resources,
    selectedReportId,
    setSelectedReportId,
    updateReportStatus,
    setEditingReport,
    deleteReport,
    setJourneyReportId,
    setActiveRoute,
    rolePermissions,
  } = useCivicStore();

  const report = reports.find((r) => r.id === selectedReportId) ?? null;
  const [nextStatus, setNextStatus] = useState<ReportStatus>('verifying');
  const [statusNote, setStatusNote] = useState('');

  if (!report) return null;

  const linkedInitiative = report.linkedInitiativeId
    ? initiatives.find((i) => i.id === report.linkedInitiativeId)
    : undefined;
  const linkedResources = resources.filter((res) => report.linkedResourceIds.includes(res.id));

  const handleStatusUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    updateReportStatus(report.id, nextStatus, statusNote || undefined);
    setStatusNote('');
  };

  const openJourneyView = () => {
    setJourneyReportId(report.id);
    setSelectedReportId(null);
    setActiveRoute('journey');
  };

  return (
    <Dialog open={Boolean(report)} onOpenChange={(open) => !open && setSelectedReportId(null)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono">
            <span>{report.code}</span>
            <span aria-hidden="true">·</span>
            <span>بيانات تجريبية</span>
            {report.duplicateOfId && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">مرتبط كبلاغ مكرر</span>
              </>
            )}
          </div>
          <DialogTitle>{report.title}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-3 pt-1">
            <StatusText status={report.status} />
            <span aria-hidden="true" className="text-slate-600">·</span>
            <PriorityText priority={report.priority} />
            <span aria-hidden="true" className="text-slate-600">·</span>
            <CategoryText category={report.category} />
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 text-sm">
          <p className="text-slate-200 leading-relaxed bg-[#081121] border border-slate-800 rounded-lg p-4">
            {report.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-slate-400">الحي والموقع النصي</div>
                <div className="font-medium text-slate-100 mt-0.5">
                  {DISTRICT_META[report.district].nameAr} — {report.locationText}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CalendarClock className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-slate-400">التسجيل وآخر تحديث</div>
                <div className="font-medium text-slate-100 mt-0.5 tabular-nums">
                  {formatArabicDate(report.createdAt)} · محدث {formatArabicDate(report.updatedAt)}
                </div>
              </div>
            </div>
          </div>

          {(report.assignedTeam || linkedInitiative || linkedResources.length > 0) && (
            <div className="border-t border-slate-800 pt-4 space-y-2 text-xs">
              {report.assignedTeam && (
                <div className="text-slate-300">
                  <span className="text-slate-400">فريق المتابعة المعين: </span>
                  <span className="font-semibold text-slate-100">{report.assignedTeam}</span>
                </div>
              )}
              {linkedInitiative && (
                <div className="flex items-center gap-1.5 text-cyan-300">
                  <Link2 className="h-3.5 w-3.5" />
                  <span>المبادرة المرتبطة: {linkedInitiative.title}</span>
                </div>
              )}
              {linkedResources.length > 0 && (
                <div className="text-emerald-300">
                  الموارد المخصصة: {linkedResources.map((r) => r.name).join('، ')}
                </div>
              )}
            </div>
          )}

          {report.attachment && (
            <div className="border-t border-slate-800 pt-4 space-y-2 text-xs">
              <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
                <Paperclip className="h-3.5 w-3.5 text-cyan-400" />
                <span>المرفق: {report.attachment.name}</span>
              </div>
              {report.attachment.previewDataUrl && (
                <img
                  src={report.attachment.previewDataUrl}
                  alt={`مرفق توضيحي للبلاغ ${report.code}`}
                  className="max-h-44 rounded-lg border border-slate-800 object-cover"
                />
              )}
            </div>
          )}

          {report.closureVerification && (
            <div className="border-t border-slate-800 pt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-emerald-400">
                  إثبات الإغلاق والتحقق المجتمعي (تقييم {report.closureVerification.satisfactionRating}/5)
                </span>
                <span className="text-slate-400 tabular-nums">
                  {report.closureVerification.verifiedByLabel}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-slate-800 bg-[#081121] p-2.5">
                  <div className="text-slate-400 mb-0.5">قبل المعالجة:</div>
                  <div className="text-slate-200">{report.closureVerification.beforeSummary}</div>
                </div>
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5">
                  <div className="text-emerald-300 mb-0.5">بعد المعالجة:</div>
                  <div className="text-slate-100">{report.closureVerification.afterSummary}</div>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleStatusUpdate} className="border-t border-slate-800 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                تحديث حالة البلاغ في السجل الزمني
              </span>
              {!rolePermissions.canManageCoordination && (
                <span className="text-[11px] text-amber-300">
                  مقيد في معاينة الدور الحالي (توضيحي)
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <SelectField
                aria-label="الحالة الجديدة"
                value={nextStatus}
                disabled={!rolePermissions.canManageCoordination}
                onChange={(e) => setNextStatus(e.target.value as ReportStatus)}
              >
                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </SelectField>
              <Input
                className="sm:col-span-2"
                value={statusNote}
                disabled={!rolePermissions.canManageCoordination}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="ملاحظة ميدانية اختيارية توثق سبب التحديث..."
                maxLength={250}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={openJourneyView}>
                  <span>عرض رحلة البلاغ</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!rolePermissions.canEditOrDeleteReport}
                  onClick={() => {
                    setEditingReport(report);
                    setSelectedReportId(null);
                  }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>تعديل</span>
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={!rolePermissions.canEditOrDeleteReport}
                  onClick={() => deleteReport(report.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>حذف</span>
                </Button>
              </div>
              <Button type="submit" size="sm" disabled={!rolePermissions.canManageCoordination}>
                اعتماد تحديث الحالة
              </Button>
            </div>
          </form>

          <div className="border-t border-slate-800 pt-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-300">
              أحدث محطات السجل الزمني ({report.timeline.length})
            </div>
            <ol className="space-y-2">
              {report.timeline.map((event) => (
                <li
                  key={event.id}
                  className="rounded-lg border border-slate-800/80 bg-[#081121] px-3.5 py-2.5 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">{event.title}</span>
                    <span className="text-slate-400 tabular-nums">
                      {STAGE_LABELS[event.stage]} · {formatArabicDate(event.timestamp, true)}
                    </span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">{event.note}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
