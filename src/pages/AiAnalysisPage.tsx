import React, { useMemo, useState } from 'react';
import {
  BrainCircuit,
  Check,
  CopyCheck,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import {
  analyzeReportText,
  detectDuplicateReports,
  localHeuristicClassifier,
} from '../services/aiAnalysisService';
import { CATEGORY_LABELS, DISTRICT_META, PRIORITY_LABELS } from '../data/constants';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Input, SelectField, Textarea } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { CategoryText, PriorityText } from '../components/StatusIndicator';

export function AiAnalysisPage() {
  const { reports, duplicateDecisions, resolveDuplicatePair, setSelectedReportId } = useCivicStore();

  const [selectedExistingId, setSelectedExistingId] = useState<string>(reports[0]?.id ?? '');
  const [customTitle, setCustomTitle] = useState('انقطاع مياه الشرب وضعف الضخ في شارع السلام');
  const [customDescription, setCustomDescription] = useState(
    'تعاني الأسر في الطوابق العليا من انقطاع المياه منذ 3 أيام مع حاجة عاجلة لتوفير صهاريج مياه.'
  );
  const [customLocation, setCustomLocation] = useState('حي السلام — المربع الثالث');

  const loadExistingIntoAnalyzer = (reportId: string) => {
    setSelectedExistingId(reportId);
    const found = reports.find((r) => r.id === reportId);
    if (!found) return;
    setCustomTitle(found.title);
    setCustomDescription(found.description);
    setCustomLocation(found.locationText);
  };

  const analysis = useMemo(
    () => analyzeReportText(customTitle, customDescription, customLocation),
    [customTitle, customDescription, customLocation]
  );

  const duplicateCandidates = useMemo(
    () => detectDuplicateReports(reports, duplicateDecisions),
    [reports, duplicateDecisions]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-cyan-300">
            طبقة تحليل محلية قابلة للتفسير · مفصولة عبر LlmClassifierAdapter
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            التحليل الذكي وكشف الازدواجية
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            تصنيف أولي للنصوص العربية واستخراج الكلمات المفتاحية وتقدير الأولوية مع توضيح السبب ودرجة الثقة بوصفها تقديراً إرشادياً لا قراراً آلياً.
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0C172B] px-3.5 py-2.5 text-xs text-slate-300 max-w-sm">
          <div className="flex items-center gap-1.5 font-semibold text-amber-300 mb-0.5">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>الوضع النشط: محرك قواعد ومعالجة عربية محلي</span>
          </div>
          <p className="text-slate-400 leading-snug">
            {localHeuristicClassifier.isExternalConnected
              ? 'مزود LLM خارجي متصل'
              : 'لا يوجد نموذج LLM خارجي متصل حالياً (لا توجد مفاتيح API) — يمكن توصيل مزود خارجي عبر خدمة الخادم لاحقاً.'}
          </p>
        </div>
      </div>

      <Tabs defaultValue="classifier">
        <TabsList>
          <TabsTrigger value="classifier">
            <BrainCircuit className="h-3.5 w-3.5" />
            <span>تصنيف النصوص وتقدير الأولوية</span>
          </TabsTrigger>
          <TabsTrigger value="duplicates">
            <CopyCheck className="h-3.5 w-3.5" />
            <span>كشف الازدواجية ({duplicateCandidates.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="classifier" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Input Panel */}
          <Card className="lg:col-span-6">
            <CardHeader className="border-b border-slate-800/80 pb-4">
              <CardTitle>اختبار تحليل نص البلاغ</CardTitle>
              <CardDescription>
                اختر بلاغاً مسجلاً أو أدخل نصاً جديداً لمعاينة النتائج وتفسيرها
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="preset-report" className="text-xs font-semibold text-slate-300 block">
                  تعبئة من بلاغ تجريبي قائم:
                </label>
                <SelectField
                  id="preset-report"
                  value={selectedExistingId}
                  onChange={(e) => loadExistingIntoAnalyzer(e.target.value)}
                >
                  {reports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.title}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ai-title" className="text-xs font-semibold text-slate-300 block">
                  عنوان البلاغ
                </label>
                <Input
                  id="ai-title"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  maxLength={140}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ai-desc" className="text-xs font-semibold text-slate-300 block">
                  وصف المشكلة أو الاحتياج
                </label>
                <Textarea
                  id="ai-desc"
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  maxLength={1000}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ai-loc" className="text-xs font-semibold text-slate-300 block">
                  الموقع النصي (اختياري)
                </label>
                <Input
                  id="ai-loc"
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  maxLength={180}
                />
              </div>
            </CardContent>
          </Card>

          {/* Explainable Output Panel */}
          <Card className="lg:col-span-6">
            <CardHeader className="border-b border-slate-800/80 pb-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-cyan-400" />
                  <span>نتيجة التحليل الإرشادي</span>
                </CardTitle>
                <span className="text-xs font-mono text-cyan-300 tabular-nums">
                  ثقة إرشادية: {analysis.confidenceScore}%
                </span>
              </div>
              <CardDescription>
                تقدير إرشادي لدعم الفرز البشري — القرار النهائي يعود لمنسق الحي.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4 space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-800 bg-[#081121] p-4 space-y-1.5">
                  <div className="text-xs text-slate-400">الفئة المقترحة</div>
                  <CategoryText category={analysis.suggestedCategory} />
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#081121] p-4 space-y-1.5">
                  <div className="text-xs text-slate-400">الأولوية المقدرة</div>
                  <PriorityText priority={analysis.suggestedPriority} />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">الكلمات المفتاحية المستخرجة</div>
                {analysis.keywords.length === 0 ? (
                  <p className="text-xs text-slate-500">أدخل نصاً أطول لاستخراج الكلمات المفتاحية.</p>
                ) : (
                  <div className="text-xs text-cyan-200 leading-relaxed">
                    {analysis.keywords.join(' · ')}
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-800 pt-4">
                <div className="text-xs font-semibold text-slate-200">سبب التصنيف المقترح</div>
                <p className="text-xs text-slate-300 leading-relaxed">{analysis.categoryReason}</p>
              </div>

              <div className="space-y-2 border-t border-slate-800 pt-4">
                <div className="text-xs font-semibold text-slate-200">سبب تقدير الأولوية</div>
                <p className="text-xs text-slate-300 leading-relaxed">{analysis.priorityReason}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="duplicates" className="space-y-4">
          {duplicateCandidates.length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-400">
              لم يرصد محرك التشابه أي بلاغات مرشحة للازدواجية في السجل الحالي.
            </Card>
          ) : (
            duplicateCandidates.map((cand) => {
              const primary = reports.find((r) => r.id === cand.primaryReportId);
              const secondary = reports.find((r) => r.id === cand.candidateReportId);
              if (!primary || !secondary) return null;

              return (
                <Card key={cand.pairKey} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-cyan-300 tabular-nums">
                          نسبة التشابه المركب: {cand.similarityScore}%
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-300">{cand.reason}</span>
                      </div>
                    </div>

                    <div className="text-xs font-semibold">
                      {cand.status === 'confirmed' ? (
                        <span className="text-emerald-400">تم تأكيد الربط كمكرر</span>
                      ) : cand.status === 'dismissed' ? (
                        <span className="text-slate-400">تم التجاهل (بلاغان مستقلان)</span>
                      ) : (
                        <span className="text-amber-300">بانتظار مراجعة المنسق</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-[#081121] p-4 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-cyan-300">{primary.code} (المرجعي)</span>
                        <span className="text-slate-400">{DISTRICT_META[primary.district].nameAr}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedReportId(primary.id)}
                        className="text-sm font-semibold text-white hover:text-cyan-300 text-right cursor-pointer"
                      >
                        {primary.title}
                      </button>
                      <p className="text-slate-400 leading-relaxed">{primary.description}</p>
                      <div className="text-slate-500">
                        {CATEGORY_LABELS[primary.category]} · {PRIORITY_LABELS[primary.priority]} · {primary.locationText}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#081121] p-4 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-amber-300">{secondary.code} (المرشح للتكرار)</span>
                        <span className="text-slate-400">{DISTRICT_META[secondary.district].nameAr}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedReportId(secondary.id)}
                        className="text-sm font-semibold text-white hover:text-cyan-300 text-right cursor-pointer"
                      >
                        {secondary.title}
                      </button>
                      <p className="text-slate-400 leading-relaxed">{secondary.description}</p>
                      <div className="text-slate-500">
                        {CATEGORY_LABELS[secondary.category]} · {PRIORITY_LABELS[secondary.priority]} · {secondary.locationText}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        resolveDuplicatePair(cand.pairKey, primary.id, secondary.id, 'dismissed')
                      }
                      disabled={cand.status === 'dismissed'}
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>تجاهل التشابه</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="emerald"
                      onClick={() =>
                        resolveDuplicatePair(cand.pairKey, primary.id, secondary.id, 'confirmed')
                      }
                      disabled={cand.status === 'confirmed'}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>تأكيد الربط كتكرار</span>
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
