import React, { useEffect, useMemo, useState } from 'react';
import { Paperclip, Sparkles, AlertCircle, ShieldCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input, SelectField, Textarea } from './ui/input';
import {
  CATEGORY_LABELS,
  DISTRICT_META,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from '../data/constants';
import {
  DistrictId,
  ReportAttachment,
  ReportCategory,
  ReportPriority,
  ReportStatus,
} from '../types/civic';
import { useCivicStore } from '../context/CivicStoreContext';
import { analyzeReportText } from '../services/aiAnalysisService';
import { detectAndMaskPii } from '../utils/arabicText';

export function ReportFormDialog() {
  const {
    isNewReportOpen,
    setIsNewReportOpen,
    editingReport,
    setEditingReport,
    createReport,
    updateReport,
  } = useCivicStore();

  const isOpen = isNewReportOpen || Boolean(editingReport);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportCategory>('water');
  const [district, setDistrict] = useState<DistrictId>('salam');
  const [locationText, setLocationText] = useState('');
  const [priority, setPriority] = useState<ReportPriority>('medium');
  const [status, setStatus] = useState<ReportStatus>('open');
  const [attachment, setAttachment] = useState<ReportAttachment | undefined>(undefined);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  useEffect(() => {
    if (editingReport) {
      setTitle(editingReport.title);
      setDescription(editingReport.description);
      setCategory(editingReport.category);
      setDistrict(editingReport.district);
      setLocationText(editingReport.locationText);
      setPriority(editingReport.priority);
      setStatus(editingReport.status);
      setAttachment(editingReport.attachment);
      setValidationErrors([]);
    } else if (isNewReportOpen) {
      setTitle('');
      setDescription('');
      setCategory('water');
      setDistrict('salam');
      setLocationText('');
      setPriority('medium');
      setStatus('open');
      setAttachment(undefined);
      setValidationErrors([]);
    }
  }, [editingReport, isNewReportOpen]);

  const liveSuggestion = useMemo(() => {
    if (title.trim().length < 4 && description.trim().length < 8) return null;
    return analyzeReportText(title, description, locationText);
  }, [title, description, locationText]);

  const piiScan = useMemo(() => {
    return detectAndMaskPii(`${title} ${description} ${locationText}`);
  }, [title, description, locationText]);

  const applyPiiMasking = () => {
    setTitle((prev) => detectAndMaskPii(prev).maskedText);
    setDescription((prev) => detectAndMaskPii(prev).maskedText);
    setLocationText((prev) => detectAndMaskPii(prev).maskedText);
  };

  const closeDialog = () => {
    setIsNewReportOpen(false);
    setEditingReport(null);
    setValidationErrors([]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setValidationErrors(['الحد الأقصى لحجم المرفق التجريبي هو 2 ميغابايت.']);
      return;
    }
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setValidationErrors(['يسمح فقط بصور PNG/JPG/WEBP أو مستند PDF.']);
      return;
    }
    setValidationErrors([]);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachment({
          name: file.name,
          sizeBytes: file.size,
          mimeType: file.type,
          previewDataUrl: typeof reader.result === 'string' ? reader.result : undefined,
        });
      };
      reader.readAsDataURL(file);
    } else {
      setAttachment({
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type,
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: string[] = [];
    if (title.trim().length < 6) errors.push('يجب أن لا يقل عنوان البلاغ عن 6 أحرف واضحة.');
    if (description.trim().length < 15)
      errors.push('يرجى كتابة وصف تفصيلي لا يقل عن 15 حرفاً لتسهيل التحليل والمطابقة.');
    if (locationText.trim().length < 5)
      errors.push('يرجى تحديد الموقع النصي (الشارع أو المعلم القريب).');

    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    if (editingReport) {
      updateReport(editingReport.id, {
        title,
        description,
        category,
        district,
        locationText,
        priority,
        status,
        attachment,
      });
    } else {
      createReport({
        title,
        description,
        category,
        district,
        locationText,
        priority,
        status,
        attachment,
      });
    }
    closeDialog();
  };

  const applySuggestedClassification = () => {
    if (!liveSuggestion) return;
    setCategory(liveSuggestion.suggestedCategory);
    setPriority(liveSuggestion.suggestedPriority);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeDialog()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editingReport ? `تعديل البلاغ ${editingReport.code}` : 'إضافة بلاغ احتياج محلي جديد'}
          </DialogTitle>
          <DialogDescription>
            يُحفظ البلاغ محلياً في المتصفح ضمن البيئة التجريبية للعرض والتحكيم — تجنب إدخال أي بيانات شخصية حساسة.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {validationErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200 space-y-1"
            >
              <div className="flex items-center gap-1.5 font-semibold text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>يرجى مراجعة الحقول التالية:</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 pr-1">
                {validationErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="report-title" className="text-xs font-semibold text-slate-200 block">
              عنوان البلاغ *
            </label>
            <Input
              id="report-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تعطل الإنارة في ممر المدرسة بالقطاع الشرقي"
              maxLength={140}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-desc" className="text-xs font-semibold text-slate-200 block">
              الوصف التفصيلي للاحتياج *
            </label>
            <Textarea
              id="report-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="صف المشكلة، عدد الأسر أو المستفيدين المتأثرين، والمدة الزمنية..."
              maxLength={1000}
              required
            />
          </div>

          {piiScan.hasPii && (
            <div
              role="status"
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 text-amber-200">
                <ShieldCheck className="h-4 w-4 text-amber-300 shrink-0" />
                <span>
                  تنبيه خصوصية: تم رصد {piiScan.matchesCount} بيانات شخصية محتملة (
                  {piiScan.detectedTypes
                    .map((t) => (t === 'phone' ? 'رقم هاتف' : 'بريد إلكتروني'))
                    .join(' و')}
                  ) — يُنصح بحجبها قبل الحفظ.
                </span>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={applyPiiMasking}>
                حجب البيانات الشخصية تلقائياً
              </Button>
            </div>
          )}

          {liveSuggestion && (
            <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-3 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  اقتراح التصنيف المحلي (إرشادي · ثقة {liveSuggestion.confidenceScore}%)
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={applySuggestedClassification}
                >
                  تطبيق الاقتراح ({CATEGORY_LABELS[liveSuggestion.suggestedCategory]} ·{' '}
                  {PRIORITY_LABELS[liveSuggestion.suggestedPriority]})
                </Button>
              </div>
              <p className="text-slate-300 leading-relaxed">{liveSuggestion.categoryReason}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-category" className="text-xs font-semibold text-slate-200 block">
                الفئة *
              </label>
              <SelectField
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ReportCategory)}
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-district" className="text-xs font-semibold text-slate-200 block">
                الحي / القطاع *
              </label>
              <SelectField
                id="report-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value as DistrictId)}
              >
                {Object.values(DISTRICT_META).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nameAr}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-location" className="text-xs font-semibold text-slate-200 block">
              الموقع النصي (معلم قريب أو اسم الشارع) *
            </label>
            <Input
              id="report-location"
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
              placeholder="مثال: شارع المعرفة — قرب المدرسة المتوسطة"
              maxLength={180}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-priority" className="text-xs font-semibold text-slate-200 block">
                الأولوية
              </label>
              <SelectField
                id="report-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ReportPriority)}
              >
                {Object.entries(PRIORITY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-status" className="text-xs font-semibold text-slate-200 block">
                الحالة المبدئية
              </label>
              <SelectField
                id="report-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ReportStatus)}
              >
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-attachment" className="text-xs font-semibold text-slate-200 block">
              مرفق توضيحي اختياري (صورة أو PDF — محلي للعرض)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="report-attachment"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#081121] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <Paperclip className="h-3.5 w-3.5 text-cyan-400" />
                <span>اختيار ملف</span>
              </label>
              <input
                id="report-attachment"
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
              {attachment ? (
                <span className="text-xs text-slate-300">
                  {attachment.name} ({Math.round(attachment.sizeBytes / 1024)} ك.ب)
                  <button
                    type="button"
                    onClick={() => setAttachment(undefined)}
                    className="mr-2 text-red-400 hover:underline cursor-pointer"
                  >
                    إزالة
                  </button>
                </span>
              ) : (
                <span className="text-xs text-slate-500">لم يتم إرفاق ملف</span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={closeDialog}>
              إلغاء
            </Button>
            <Button type="submit">
              {editingReport ? 'حفظ التعديلات' : 'إرسال البلاغ التجريبي'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
