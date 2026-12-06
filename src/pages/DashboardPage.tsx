import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock3,
  HandHeart,
  Plus,
  Radar,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { DISTRICT_META, STAGE_LABELS } from '../data/constants';
import { formatArabicDate, formatNumberLatin } from '../utils/arabicText';
import { CategoryText, PriorityText, StatusText } from '../components/StatusIndicator';

export function DashboardPage() {
  const {
    reports,
    initiatives,
    metrics,
    isLoading,
    simulateRefresh,
    setActiveRoute,
    setSelectedReportId,
    setJourneyReportId,
    setIsNewReportOpen,
  } = useCivicStore();

  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const urgentOpenReports = [...reports]
    .filter((r) => r.status !== 'closed' && !r.duplicateOfId)
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .slice(0, 5);

  const recentEvents = reports
    .flatMap((r) =>
      r.timeline.map((ev) => ({
        ...ev,
        reportId: r.id,
        reportCode: r.code,
        reportTitle: r.title,
      }))
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5);

  const kpiCards = [
    {
      label: 'إجمالي البلاغات',
      value: metrics.totalReports,
      sub: `منها ${metrics.verifyingReports} قيد التحقق`,
      icon: ClipboardList,
      accent: 'text-cyan-300',
    },
    {
      label: 'البلاغات المفتوحة',
      value: metrics.openReports,
      sub: 'بانتظار الفرز والتعيين',
      icon: Clock3,
      accent: 'text-amber-300',
    },
    {
      label: 'قيد المعالجة',
      value: metrics.inProgressReports,
      sub: 'تحت التنفيذ الميداني',
      icon: TrendingUp,
      accent: 'text-sky-300',
    },
    {
      label: 'البلاغات المغلقة',
      value: metrics.closedReports,
      sub: 'مكتملة ومُتحقَّق منها',
      icon: CheckCircle2,
      accent: 'text-emerald-400',
    },
    {
      label: 'المبادرات النشطة',
      value: metrics.activeInitiatives,
      sub: `من أصل ${initiatives.length} مبادرات مسجلة`,
      icon: HandHeart,
      accent: 'text-cyan-300',
    },
    {
      label: 'نسبة الاستجابة',
      value: `${metrics.responseRatePercent}%`,
      sub: 'محسوبة من البلاغات الجارية والمغلقة',
      icon: Radar,
      accent: 'text-emerald-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Hero Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-cyan-300">
            بيانات تجريبية — ليست بلاغات حقيقية · مؤشرات محسوبة مباشرة من حالة التطبيق
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            لوحة قيادة الاحتياجات والمبادرات المحلية
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            متابعة مركزية للبلاغات المجتمعية، تحليل الأولويات، مطابقة الموارد التشاركية، وتوثيق مسار الاستجابة الميدانية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="outline" size="sm" onClick={simulateRefresh} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث العرض</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setActiveRoute('journey')}>
            <span>استعراض رحلة البلاغ</span>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={() => setIsNewReportOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>إضافة بلاغ</span>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <section aria-label="المؤشرات الرئيسية">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {kpiCards.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-400">{item.label}</span>
                  <Icon className={`h-4 w-4 shrink-0 ${item.accent}`} aria-hidden="true" />
                </div>
                {isLoading ? (
                  <div className="h-8 w-16 rounded bg-slate-800 animate-pulse" />
                ) : (
                  <div className="text-2xl font-bold text-white tabular-nums font-mono">
                    {typeof item.value === 'number' ? formatNumberLatin(item.value) : item.value}
                  </div>
                )}
                <div className="text-[11px] text-slate-400 leading-snug">{item.sub}</div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Main 2-Column Executive Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Urgent Needs Queue */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <CardTitle>البلاغات النشطة حسب الأولوية</CardTitle>
              <CardDescription>
                أبرز الاحتياجات المفتوحة وقيد التحقق والمعالجة (بيانات تجريبية)
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setActiveRoute('reports')}>
              <span>كل البلاغات</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="h-16 rounded-lg bg-slate-800/60 animate-pulse" />
                ))}
              </div>
            ) : urgentOpenReports.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-slate-400">لا توجد بلاغات مفتوحة حالياً في السجل التجريبي.</p>
                <Button size="sm" onClick={() => setIsNewReportOpen(true)}>
                  إضافة بلاغ جديد
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {urgentOpenReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono text-cyan-300">{rep.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{DISTRICT_META[rep.district].nameAr}</span>
                        <span aria-hidden="true">·</span>
                        <CategoryText category={rep.category} />
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedReportId(rep.id)}
                        className="text-right font-semibold text-sm text-slate-100 hover:text-cyan-300 transition-colors cursor-pointer block truncate max-w-full"
                      >
                        {rep.title}
                      </button>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <PriorityText priority={rep.priority} />
                      <StatusText status={rep.status} />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setJourneyReportId(rep.id);
                          setActiveRoute('journey');
                        }}
                      >
                        الرحلة
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Initiatives & Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
              <div>
                <CardTitle>تقدم المبادرات المجتمعية</CardTitle>
                <CardDescription>متابعة التنفيذ وربط الاحتياجات الميدانية</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveRoute('initiatives')}>
                <span>المبادرات</span>
                <ArrowLeft className="h-3.5 w-3.5" />
              </Button>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {initiatives.slice(0, 3).map((init) => (
                <div key={init.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-100 truncate">{init.title}</span>
                    <span className="font-mono text-cyan-300 tabular-nums shrink-0">
                      {init.progressPercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-cyan-500 transition-all"
                      style={{ width: `${init.progressPercent}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {init.leadEntity} · مستهدف {formatNumberLatin(init.beneficiariesTarget)} مستفيداً
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-slate-800/80 pb-4">
              <CardTitle>آخر التحديثات الميدانية</CardTitle>
              <CardDescription>أحدث المحطات المسجلة في السجل الزمني</CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <ol className="space-y-3">
                {recentEvents.map((ev) => (
                  <li key={ev.id} className="text-xs space-y-1 border-b border-slate-800/60 pb-2.5 last:border-none last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedReportId(ev.reportId)}
                        className="font-semibold text-cyan-300 hover:underline cursor-pointer truncate"
                      >
                        {ev.reportCode} — {ev.title}
                      </button>
                      <span className="text-slate-500 tabular-nums shrink-0">
                        {formatArabicDate(ev.timestamp)}
                      </span>
                    </div>
                    <p className="text-slate-400 line-clamp-2">{ev.note}</p>
                    <div className="text-[11px] text-slate-500">
                      {STAGE_LABELS[ev.stage]} · {ev.actorLabel}
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
