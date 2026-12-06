import React, { useMemo, useRef, useState } from 'react';
import { Download, FileJson, Printer, Upload } from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import {
  CATEGORY_LABELS,
  DISTRICT_META,
  STATUS_LABELS,
} from '../data/constants';
import { DistrictId, ReportCategory, ReportStatus } from '../types/civic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { exportReportsToCsv } from '../utils/csvExport';
import { formatArabicDate, formatNumberLatin } from '../utils/arabicText';

export function AnalyticsReportsPage() {
  const {
    reports,
    initiatives,
    resources,
    metrics,
    exportScenarioJson,
    importScenarioJson,
  } = useCivicStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleDownloadJson = () => {
    const content = exportScenarioJson();
    const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'civicpulse-scenario-demo.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = importScenarioJson(text);
      if (result.ok) {
        setImportFeedback({ type: 'ok', text: 'تم استيراد بيانات السيناريو بنجاح.' });
      } else {
        setImportFeedback({ type: 'err', text: result.error ?? 'فشل استيراد الملف.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const categoryStats = useMemo(() => {
    const counts = new Map<ReportCategory, number>();
    for (const key of Object.keys(CATEGORY_LABELS) as ReportCategory[]) {
      counts.set(key, 0);
    }
    for (const r of reports) {
      counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([category, count]) => ({
        category,
        label: CATEGORY_LABELS[category],
        count,
        percent: reports.length ? Math.round((count / reports.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [reports]);

  const districtStats = useMemo(() => {
    const counts = new Map<DistrictId, number>();
    for (const key of Object.keys(DISTRICT_META) as DistrictId[]) {
      counts.set(key, 0);
    }
    for (const r of reports) {
      counts.set(r.district, (counts.get(r.district) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([district, count]) => ({
        district,
        label: DISTRICT_META[district].nameAr,
        count,
        percent: reports.length ? Math.round((count / reports.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [reports]);

  const statusStats = useMemo(() => {
    const order: ReportStatus[] = ['open', 'verifying', 'in_progress', 'closed'];
    const colors: Record<ReportStatus, string> = {
      open: 'bg-cyan-400',
      verifying: 'bg-amber-400',
      in_progress: 'bg-sky-400',
      closed: 'bg-emerald-400',
    };
    return order.map((status) => {
      const count = reports.filter((r) => r.status === status).length;
      return {
        status,
        label: STATUS_LABELS[status],
        count,
        percent: reports.length ? Math.round((count / reports.length) * 100) : 0,
        barClass: colors[status],
      };
    });
  }, [reports]);

  const timelineTrend = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const r of reports) {
      const day = r.createdAt.slice(0, 10);
      byDay.set(day, (byDay.get(day) ?? 0) + 1);
    }
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, count]) => ({ day, count }));
  }, [reports]);

  const maxTrendCount = Math.max(1, ...timelineTrend.map((d) => d.count));

  return (
    <div className="space-y-6 print-only-container">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-cyan-300">
            تحليلات وتقارير تنفيذية — بيانات تجريبية محسوبة من السجل الحالي
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            التقارير والمؤشرات التحليلية
          </h1>
          <p className="text-sm text-slate-400">
            توزيع البلاغات حسب الفئة والحي والحالة والزمن، مع تصدير CSV وطباعة ملخص تنفيذي.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
          <Button variant="outline" size="sm" onClick={() => exportReportsToCsv(reports)}>
            <Download className="h-4 w-4" />
            <span>تصدير CSV</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadJson}>
            <FileJson className="h-4 w-4" />
            <span>تصدير JSON</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            <span>استيراد JSON</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="sr-only"
          />
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>طباعة ملخص</span>
          </Button>
        </div>
      </div>

      {importFeedback && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            importFeedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {importFeedback.text}
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-400">إجمالي البلاغات</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white">
            {formatNumberLatin(metrics.totalReports)}
          </div>
        </Card>
        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-400">نسبة الاستجابة (جاري + مغلق)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400">
            {metrics.responseRatePercent}%
          </div>
        </Card>
        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-400">متوسط زمن الإغلاق المحسوب</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-cyan-300">
            {metrics.avgResolutionHours !== null
              ? `${formatNumberLatin(metrics.avgResolutionHours)} س`
              : '—'}
          </div>
        </Card>
        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-400">المبادرات المسجلة</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-cyan-300">
            {formatNumberLatin(initiatives.length)}
          </div>
        </Card>
        <Card className="p-4 space-y-1">
          <div className="text-xs text-slate-400">الموارد المتاحة</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-100">
            {formatNumberLatin(resources.length)}
          </div>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Chart */}
        <Card>
          <CardHeader className="border-b border-slate-800/80 pb-3">
            <CardTitle>توزيع البلاغات حسب الفئة</CardTitle>
            <CardDescription>النسب والأعداد المحسوبة من جميع البلاغات المسجلة</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3.5">
            {categoryStats.map((item) => (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">{item.label}</span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {formatNumberLatin(item.count)} ({item.percent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 transition-all"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* District Chart */}
        <Card>
          <CardHeader className="border-b border-slate-800/80 pb-3">
            <CardTitle>توزيع البلاغات حسب الحي / القطاع</CardTitle>
            <CardDescription>تحديد القطاعات الأعلى طلباً للخدمات والمبادرات</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3.5">
            {districtStats.map((item) => (
              <div key={item.district} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">{item.label}</span>
                  <span className="font-mono text-emerald-300 tabular-nums">
                    {formatNumberLatin(item.count)} ({item.percent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader className="border-b border-slate-800/80 pb-3">
            <CardTitle>توزيع البلاغات حسب الحالة</CardTitle>
            <CardDescription>حالة التقدم من الاستلام حتى الإغلاق</CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-3.5">
            {statusStats.map((item) => (
              <div key={item.status} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">{item.label}</span>
                  <span className="font-mono text-slate-200 tabular-nums">
                    {formatNumberLatin(item.count)} ({item.percent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${item.barClass} transition-all`}
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Time Trend */}
        <Card>
          <CardHeader className="border-b border-slate-800/80 pb-3">
            <CardTitle>التدفق الزمني لتسجيل البلاغات</CardTitle>
            <CardDescription>توزيع تواريخ إنشاء البلاغات المسجلة في العينة التجريبية</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex items-end justify-between gap-2 h-44 border-b border-slate-800 pb-2">
              {timelineTrend.map((point) => {
                const heightPercent = Math.round((point.count / maxTrendCount) * 100);
                return (
                  <div
                    key={point.day}
                    className="flex-1 flex flex-col items-center justify-end gap-2 h-full min-w-0"
                  >
                    <span className="text-xs font-mono text-cyan-300 tabular-nums">
                      {point.count}
                    </span>
                    <div
                      className="w-full max-w-[36px] rounded-t-md bg-cyan-500/80 border border-cyan-400/50 transition-all"
                      style={{ height: `${Math.max(12, heightPercent)}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 text-[10px] text-slate-400">
              {timelineTrend.map((point) => (
                <span key={point.day} className="flex-1 text-center truncate tabular-nums">
                  {formatArabicDate(point.day)}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
