import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  Compass,
  CopyCheck,
  Database,
  Download,
  FileCheck2,
  GitCommitHorizontal,
  HandHeart,
  LayoutDashboard,
  Map,
  Moon,
  Package,
  Printer,
  Radar,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import {
  CATEGORY_LABELS,
  DISTRICT_META,
  STAGE_LABELS,
  STATUS_LABELS,
} from '../data/constants';
import { analyzeReportText, detectDuplicateReports } from '../services/aiAnalysisService';
import {
  computeResourceMatchSuggestions,
  detectUnmetNeedGaps,
} from '../services/matchingService';
import { PageRoute, ReportCategory, ReportStatus } from '../types/civic';
import { formatArabicDate, formatNumberLatin } from '../utils/arabicText';
import { Button } from '../components/ui/button';
import { CategoryText, PriorityText, StatusText } from '../components/StatusIndicator';

const SLIDE_INDEX = [
  { num: 1, title: 'الغلاف والمشكلة والحل' },
  { num: 2, title: 'لوحة القيادة' },
  { num: 3, title: 'رادار الاحتياجات' },
  { num: 4, title: 'إدارة البلاغات' },
  { num: 5, title: 'رحلة البلاغ والإثبات' },
  { num: 6, title: 'التحليل الذكي والتكرار' },
  { num: 7, title: 'المبادرات والمطابقة' },
  { num: 8, title: 'الاستجابة والطوارئ' },
  { num: 9, title: 'التقارير والتحليلات' },
  { num: 10, title: 'البنية وخارطة الطريق' },
];

export function PitchDeckPage() {
  const {
    reports,
    initiatives,
    resources,
    entities,
    duplicateDecisions,
    metrics,
    setActiveRoute,
  } = useCivicStore();

  const [lightPrintMode, setLightPrintMode] = useState(false);

  useEffect(() => {
    if (lightPrintMode) {
      document.body.classList.add('print-light-deck');
    } else {
      document.body.classList.remove('print-light-deck');
    }
    return () => {
      document.body.classList.remove('print-light-deck');
    };
  }, [lightPrintMode]);

  const sampleAnalysis = useMemo(() => {
    const target = reports[0];
    if (!target) return null;
    return {
      report: target,
      result: analyzeReportText(target.title, target.description, target.locationText),
    };
  }, [reports]);

  const duplicateTop = useMemo(
    () => detectDuplicateReports(reports, duplicateDecisions).slice(0, 2),
    [reports, duplicateDecisions]
  );

  const topMatches = useMemo(
    () => computeResourceMatchSuggestions(reports, resources, initiatives).slice(0, 2),
    [reports, resources, initiatives]
  );

  const topGaps = useMemo(
    () => detectUnmetNeedGaps(reports, resources, initiatives).slice(0, 2),
    [reports, resources, initiatives]
  );

  const closedJourneyReport = useMemo(
    () => reports.find((r) => r.closureVerification) ?? reports[0],
    [reports]
  );

  const categoryDistribution = useMemo(() => {
    return (Object.keys(CATEGORY_LABELS) as ReportCategory[]).map((cat) => {
      const count = reports.filter((r) => r.category === cat).length;
      return {
        cat,
        label: CATEGORY_LABELS[cat],
        count,
        percent: reports.length ? Math.round((count / reports.length) * 100) : 0,
      };
    });
  }, [reports]);

  const statusDistribution = useMemo(() => {
    const order: ReportStatus[] = ['open', 'verifying', 'in_progress', 'closed'];
    return order.map((st) => {
      const count = reports.filter((r) => r.status === st).length;
      return {
        st,
        label: STATUS_LABELS[st],
        count,
        percent: reports.length ? Math.round((count / reports.length) * 100) : 0,
      };
    });
  }, [reports]);

  const slideTheme = lightPrintMode
    ? 'bg-white text-slate-900 border-slate-300'
    : 'bg-[#081224] text-slate-100 border-slate-800';
  const surfaceTheme = lightPrintMode
    ? 'bg-slate-50 border-slate-200 text-slate-800'
    : 'bg-[#0C1830] border-slate-800/90 text-slate-100';
  const subSurfaceTheme = lightPrintMode
    ? 'bg-white border-slate-200 text-slate-700'
    : 'bg-[#070F1F] border-slate-800/80 text-slate-200';
  const mutedText = lightPrintMode ? 'text-slate-600' : 'text-slate-400';
  const accentText = lightPrintMode ? 'text-cyan-700' : 'text-cyan-300';

  const SlideShell = ({
    pageNumber,
    title,
    subtitle,
    route,
    children,
  }: {
    pageNumber: number;
    title: string;
    subtitle: string;
    route?: PageRoute;
    children: React.ReactNode;
  }) => (
    <article
      id={`slide-${String(pageNumber).padStart(2, '0')}`}
      className={`pitch-slide rounded-2xl border p-6 sm:p-8 flex flex-col justify-between gap-4 shadow-xl ${slideTheme}`}
    >
      {/* Slide Header */}
      <header className="flex items-start justify-between gap-4 border-b border-slate-700/30 pb-3.5">
        <div className="space-y-1 min-w-0">
          <div className={`text-xs font-semibold ${accentText}`}>
            CivicPulse Hub — رادار المبادرات والاحتياجات المحلية · {subtitle}
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold truncate">{title}</h2>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {route && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveRoute(route)}
              className="no-print text-xs"
            >
              <span>فتح الواجهة الحية</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          )}
          <div className="font-mono text-xs font-bold tabular-nums px-2.5 py-1 rounded-md border border-cyan-500/30 text-cyan-400">
            {String(pageNumber).padStart(2, '0')} / 10
          </div>
        </div>
      </header>

      {/* Slide Content */}
      <div className="flex-1 min-h-0 flex flex-col justify-center">{children}</div>

      {/* Slide Footer */}
      <footer
        className={`flex items-center justify-between gap-4 border-t border-slate-700/30 pt-2.5 text-[11px] ${mutedText}`}
      >
        <span>عرض تحكيمي — هاكتون شراع 2026 · بيانات تجريبية توضيحية</span>
        <span className="font-mono tabular-nums">صفحة {pageNumber} من 10</span>
      </footer>
    </article>
  );

  return (
    <div className="space-y-6">
      {/* Control Toolbar (Hidden when printing/exporting PDF) */}
      <div className="no-print rounded-xl border border-slate-800 bg-[#0C172B] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-cyan-300">
              ملف العرض التقديمي الشامل — 10 صفحات متكاملة (A4 أفقي)
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              العرض التقديمي للمشروع وتصدير PDF
            </h1>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              توثق هذه الصفحات العشر كل واجهات CivicPulse Hub ببياناتها الحية من التطبيق. عند الضغط على «تصدير PDF (10 صفحات)» اختر «حفظ كملف PDF / Save as PDF» واترك الاتجاه أفقياً مع تفعيل خيار رسومات الخلفية.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLightPrintMode((v) => !v)}
            >
              {lightPrintMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span>{lightPrintMode ? 'استخدام المظهر الداكن' : 'مظهر فاتح لطباعة الورق'}</span>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              <span>طباعة المتصفح (A4)</span>
            </Button>
            <Button asChild>
              <a
                href="/CivicPulse_Hub_Presentation_10Pages.pdf"
                download="CivicPulse_Hub_Presentation_10Pages.pdf"
              >
                <Download className="h-4 w-4" />
                <span>تحميل ملف PDF (10 صفحات)</span>
              </a>
            </Button>
            <Button asChild variant="emerald" size="sm">
              <a
                href="/CivicPulse_Hub_Sheraa_2026.zip"
                download="CivicPulse_Hub_Sheraa_2026.zip"
              >
                <Package className="h-4 w-4" />
                <span>تحميل المشروع كاملاً (ZIP)</span>
              </a>
            </Button>
          </div>
        </div>

        {/* Quick Jump Index */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
          {SLIDE_INDEX.map((s) => (
            <a
              key={s.num}
              href={`#slide-${String(s.num).padStart(2, '0')}`}
              className="rounded-lg border border-slate-800 bg-[#081121] px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
            >
              <span className="font-mono text-cyan-400 ml-1">{String(s.num).padStart(2, '0')}</span>
              <span>{s.title}</span>
            </a>
          ))}
        </div>
      </div>

      {/* 10 Presentation Pages */}
      <div className="pitch-deck-container space-y-8">
        {/* PAGE 1: Cover, Problem & Solution */}
        <SlideShell
          pageNumber={1}
          title="CivicPulse Hub — رادار المبادرات والاحتياجات المحلية"
          subtitle="الملخص التنفيذي والمشكلة والحل"
          route="about"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className={`lg:col-span-5 rounded-xl border p-6 flex flex-col justify-between gap-4 ${surfaceTheme}`}>
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2.5">
                  <div className="h-11 w-11 rounded-xl border border-cyan-500/40 bg-cyan-500/15 flex items-center justify-center text-cyan-400">
                    <Compass className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="font-display text-lg font-bold">هاكتون شراع 2026</div>
                    <div className={`text-xs ${mutedText}`}>منصة تنسيق مجتمعي وبلدي عربية (RTL)</div>
                  </div>
                </div>
                <p className={`text-sm leading-relaxed ${mutedText}`}>
                  تحويل احتياجات الأحياء اليومية المتناثرة إلى سجل ذكي موحد يربط البلاغ بالمبادرة والمورد المناسب حتى الإغلاق والتحقق المجتمعي.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-700/30 text-center">
                <div className={`rounded-lg border p-2.5 ${subSurfaceTheme}`}>
                  <div className="font-mono text-lg font-bold text-cyan-400 tabular-nums">10</div>
                  <div className={`text-[11px] ${mutedText}`}>واجهات متكاملة</div>
                </div>
                <div className={`rounded-lg border p-2.5 ${subSurfaceTheme}`}>
                  <div className="font-mono text-lg font-bold text-emerald-400 tabular-nums">6</div>
                  <div className={`text-[11px] ${mutedText}`}>قطاعات جغرافية</div>
                </div>
                <div className={`rounded-lg border p-2.5 ${subSurfaceTheme}`}>
                  <div className="font-mono text-lg font-bold text-cyan-400 tabular-nums">6</div>
                  <div className={`text-[11px] ${mutedText}`}>مراحل للرحلة</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className={`rounded-xl border p-5 space-y-2 ${surfaceTheme}`}>
                <div className="text-xs font-bold text-amber-400">01. المشكلة الميدانية</div>
                <p className={`text-xs leading-relaxed ${mutedText}`}>
                  تشتت البلاغات الخدمية والمجتمعية عبر قنوات غير منظمة يسبب تكرار الجهود، غياب ترتيب الأولويات، وتأخر مطابقة المبادرات التطوعية مع الحاجة الفعلية.
                </p>
              </div>
              <div className={`rounded-xl border p-5 space-y-2 ${surfaceTheme}`}>
                <div className="text-xs font-bold text-cyan-400">02. الحل عبر المنصة</div>
                <p className={`text-xs leading-relaxed ${mutedText}`}>
                  رادار احتياجات مركزي يصنف البلاغات إرشادياً، يكشف الازدواجية، يرصد الفجوات غير المغطاة، ويطابق الاحتياج مع الموارد المتاحة بسجل زمني شفاف.
                </p>
              </div>
              <div className={`rounded-xl border p-5 space-y-2 sm:col-span-2 ${surfaceTheme}`}>
                <div className="text-xs font-bold text-emerald-400">03. الفئات المستفيدة والقيمة المضافة</div>
                <div className={`grid grid-cols-3 gap-3 text-xs ${mutedText}`}>
                  <div>• سكان الأحياء ولجان التنسيق المحلية لتوصيل الصوت بوضوح.</div>
                  <div>• المبادرات التطوعية والجمعيات الأهلية لتوجيه الموارد بدقة.</div>
                  <div>• الجهات البلدية والتنموية لقياس الأثر ومؤشرات الاستجابة.</div>
                </div>
              </div>
            </div>
          </div>
        </SlideShell>

        {/* PAGE 2: Dashboard Interface */}
        <SlideShell
          pageNumber={2}
          title="واجهة 1: لوحة القيادة والمؤشرات التنفيذية المحسوبة"
          subtitle="نظرة شاملة محسوبة من البيانات الفعلية للتطبيق"
          route="dashboard"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'إجمالي البلاغات', val: metrics.totalReports, color: 'text-cyan-400' },
                { label: 'المفتوحة', val: metrics.openReports, color: 'text-amber-400' },
                { label: 'قيد المعالجة', val: metrics.inProgressReports, color: 'text-sky-400' },
                { label: 'المغلقة', val: metrics.closedReports, color: 'text-emerald-400' },
                { label: 'المبادرات النشطة', val: metrics.activeInitiatives, color: 'text-cyan-400' },
                { label: 'نسبة الاستجابة', val: `${metrics.responseRatePercent}%`, color: 'text-emerald-400' },
              ].map((kpi) => (
                <div key={kpi.label} className={`rounded-xl border p-3.5 space-y-1.5 ${surfaceTheme}`}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className={mutedText}>{kpi.label}</span>
                    <LayoutDashboard className={`h-3.5 w-3.5 ${kpi.color}`} />
                  </div>
                  <div className={`font-mono text-xl font-bold tabular-nums ${kpi.color}`}>
                    {typeof kpi.val === 'number' ? formatNumberLatin(kpi.val) : kpi.val}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className={`lg:col-span-7 rounded-xl border p-4 space-y-2.5 ${surfaceTheme}`}>
                <div className="text-xs font-bold">قائمة الأولويات النشطة (معروضة في اللوحة)</div>
                <div className="divide-y divide-slate-700/30">
                  {reports.slice(0, 4).map((rep) => (
                    <div key={rep.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-mono text-cyan-400 ml-2">{rep.code}</span>
                        <span className="font-medium truncate">{rep.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <PriorityText priority={rep.priority} />
                        <StatusText status={rep.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`lg:col-span-5 rounded-xl border p-4 space-y-3 ${surfaceTheme}`}>
                <div className="text-xs font-bold">نسب تقدم المبادرات الميدانية</div>
                {initiatives.slice(0, 3).map((init) => (
                  <div key={init.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="truncate font-medium">{init.title}</span>
                      <span className="font-mono text-cyan-400 tabular-nums">{init.progressPercent}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-700/40 overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${init.progressPercent}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </SlideShell>

        {/* PAGE 3: Needs Radar Interface */}
        <SlideShell
          pageNumber={3}
          title="واجهة 2: رادار الاحتياجات والمخطط الجغرافي القطاعي"
          subtitle="تمثيل قطاعي تفاعلي مع تمييز بالشكل واللون والنص"
          route="radar"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className={`lg:col-span-7 rounded-xl border p-3 ${subSurfaceTheme}`}>
              <svg
                viewBox="0 0 100 100"
                className="w-full h-[270px]"
                role="img"
                aria-label="لقطة مخطط رادار الاحتياجات القطاعي"
              >
                {Object.values(DISTRICT_META).map((d) => (
                  <g key={d.id}>
                    <polygon
                      points={d.zonePolygon}
                      fill="rgba(6, 182, 212, 0.08)"
                      stroke="rgba(148, 163, 184, 0.3)"
                      strokeWidth="0.4"
                    />
                    <text
                      x={d.center.x}
                      y={d.center.y - 7}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="3"
                      fontWeight="600"
                    >
                      {d.nameAr}
                    </text>
                  </g>
                ))}
                {reports.map((r) => (
                  <g key={r.id} transform={`translate(${r.coords.x}, ${r.coords.y})`}>
                    <circle
                      r="3.2"
                      fill={
                        r.priority === 'critical'
                          ? 'rgba(239,68,68,0.28)'
                          : r.priority === 'high'
                            ? 'rgba(245,158,11,0.25)'
                            : 'rgba(6,182,212,0.25)'
                      }
                    />
                    <circle
                      r="1.7"
                      fill={
                        r.priority === 'critical'
                          ? '#EF4444'
                          : r.priority === 'high'
                            ? '#F59E0B'
                            : '#06B6D4'
                      }
                    />
                  </g>
                ))}
              </svg>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className={`rounded-xl border p-4 space-y-2 ${surfaceTheme}`}>
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                  <Radar className="h-4 w-4" />
                  <span>خصائص واجهة الرادار</span>
                </div>
                <ul className={`text-xs space-y-1.5 leading-relaxed ${mutedText}`}>
                  <li>• تصفية فورية حسب الفئة، الأولوية، والقطاع، مع بحث نصي جانبي.</li>
                  <li>• علامات مميزة بالهندسة واللون معاً (مثلث للحرج، معين للعالي) لدعم إمكانية الوصول.</li>
                  <li>• مصرح بوضوح أنه مخطط تجريبي ومفصول بعقد MapProviderAdapter لربط Mapbox/Google Maps لاحقاً.</li>
                </ul>
              </div>
              <div className={`rounded-xl border p-4 space-y-1.5 ${surfaceTheme}`}>
                <div className="text-xs font-bold">تغطية القطاعات الستة</div>
                <div className={`grid grid-cols-2 gap-1.5 text-[11px] ${mutedText}`}>
                  {Object.values(DISTRICT_META).map((d) => (
                    <div key={d.id}>
                      • {d.nameAr} ({reports.filter((r) => r.district === d.id).length})
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </SlideShell>

        {/* PAGE 4: Reports CRUD & PII Guard */}
        <SlideShell
          pageNumber={4}
          title="واجهة 3: إدارة البلاغات ونموذج الإدخال وحماية الخصوصية"
          subtitle="عمليات CRUD كاملة مع التحقق، التنقية من XSS، وحجب البيانات الشخصية"
          route="reports"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className={`lg:col-span-7 rounded-xl border overflow-hidden ${surfaceTheme}`}>
              <div className="px-4 py-2.5 border-b border-slate-700/30 text-xs font-bold flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-cyan-400" />
                <span>جدول البلاغات التفاعلي (بحث، فرز، وتصفية متعددة)</span>
              </div>
              <table className="w-full text-right text-[11px]">
                <thead>
                  <tr className={`border-b border-slate-700/30 ${mutedText}`}>
                    <th className="py-2 px-3">الرمز</th>
                    <th className="py-2 px-3">البلاغ</th>
                    <th className="py-2 px-3">الفئة</th>
                    <th className="py-2 px-3">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/20">
                  {reports.slice(0, 6).map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 px-3 font-mono text-cyan-400">{r.code}</td>
                      <td className="py-2 px-3 font-medium truncate max-w-[190px]">{r.title}</td>
                      <td className="py-2 px-3">{CATEGORY_LABELS[r.category]}</td>
                      <td className="py-2 px-3">{STATUS_LABELS[r.status]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className={`rounded-xl border p-4 space-y-2 ${surfaceTheme}`}>
                <div className="text-xs font-bold text-cyan-400">نموذج إضافة البلاغ والذكاء الفوري</div>
                <p className={`text-xs leading-relaxed ${mutedText}`}>
                  تحقق فوري من طول العنوان والوصف والموقع، مرفق اختياري، مع اقتراح فوري للفئة والأولوية أثناء الكتابة.
                </p>
              </div>
              <div className={`rounded-xl border border-amber-500/40 p-4 space-y-2 ${subSurfaceTheme}`}>
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <ShieldCheck className="h-4 w-4" />
                  <span>درع الخصوصية وحجب البيانات الشخصية (PII Guard)</span>
                </div>
                <p className={`text-xs leading-relaxed ${mutedText}`}>
                  يكشف النموذج أرقام الهواتف أو البريد الإلكتروني داخل الوصف الحر وينبه المستخدم لحجبها بنقرة واحدة قبل الحفظ، مع تنقية المدخلات ضد ثغرات XSS.
                </p>
              </div>
            </div>
          </div>
        </SlideShell>

        {/* PAGE 5: Report Journey & Proof of Closure */}
        <SlideShell
          pageNumber={5}
          title="واجهة 4: رحلة البلاغ (6 مراحل) وإثبات الإغلاق المجتمعي"
          subtitle="نموذج متكامل للأثر من لحظة الاستلام حتى التحقق بعد التنفيذ"
          route="journey"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(
                ['intake', 'analysis', 'verification', 'matching', 'coordination', 'closure'] as const
              ).map((st) => (
                <div key={st} className={`rounded-xl border p-3 space-y-1.5 ${surfaceTheme}`}>
                  <div className="flex items-center justify-between text-[11px] font-bold text-cyan-400">
                    <FileCheck2 className="h-3.5 w-3.5" />
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  </div>
                  <div className="text-xs font-semibold leading-snug">{STAGE_LABELS[st]}</div>
                </div>
              ))}
            </div>

            {closedJourneyReport && (
              <div className={`rounded-xl border p-4 space-y-3 ${surfaceTheme}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-bold">
                    <GitCommitHorizontal className="h-4 w-4 text-emerald-400" />
                    <span>مثال موثق: {closedJourneyReport.code} — {closedJourneyReport.title}</span>
                  </div>
                  {closedJourneyReport.closureVerification && (
                    <span className="font-mono text-emerald-400 font-bold">
                      تقييم الرضا المجتمعي: {closedJourneyReport.closureVerification.satisfactionRating}/5
                    </span>
                  )}
                </div>

                {closedJourneyReport.closureVerification && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className={`rounded-lg border p-3 ${subSurfaceTheme}`}>
                      <div className="font-bold text-amber-400 mb-1">الوضع قبل المعالجة</div>
                      <p className={mutedText}>{closedJourneyReport.closureVerification.beforeSummary}</p>
                    </div>
                    <div className={`rounded-lg border border-emerald-500/35 p-3 ${subSurfaceTheme}`}>
                      <div className="font-bold text-emerald-400 mb-1">الوضع بعد المعالجة (إثبات الإغلاق)</div>
                      <p className={mutedText}>{closedJourneyReport.closureVerification.afterSummary}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </SlideShell>

        {/* PAGE 6: AI Analysis & Duplicate Detection */}
        <SlideShell
          pageNumber={6}
          title="واجهة 5: التحليل الذكي القابل للتفسير وكشف الازدواجية"
          subtitle="معالجة عربية محلية بشفافية كاملة وطبقة LlmClassifierAdapter"
          route="ai-analysis"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`rounded-xl border p-4 space-y-3 ${surfaceTheme}`}>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold text-cyan-400">
                  <BrainCircuit className="h-4 w-4" />
                  <span>التصنيف الإرشادي واستخراج الكلمات المفتاحية</span>
                </span>
                {sampleAnalysis && (
                  <span className="font-mono text-cyan-400">
                    ثقة إرشادية: {sampleAnalysis.result.confidenceScore}%
                  </span>
                )}
              </div>
              {sampleAnalysis && (
                <div className="space-y-2 text-xs">
                  <div className={`rounded-lg border p-3 ${subSurfaceTheme}`}>
                    <div className="font-semibold mb-1">{sampleAnalysis.report.title}</div>
                    <div className="flex flex-wrap gap-3">
                      <CategoryText category={sampleAnalysis.result.suggestedCategory} />
                      <PriorityText priority={sampleAnalysis.result.suggestedPriority} />
                    </div>
                  </div>
                  <p className={mutedText}>{sampleAnalysis.result.categoryReason}</p>
                  <div className="text-[11px] text-cyan-400">
                    كلمات مفتاحية: {sampleAnalysis.result.keywords.join(' · ')}
                  </div>
                </div>
              )}
            </div>

            <div className={`rounded-xl border p-4 space-y-3 ${surfaceTheme}`}>
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <CopyCheck className="h-4 w-4" />
                <span>محرك كشف الازدواجية (تشابه النص + الفئة + الحي)</span>
              </div>
              {duplicateTop.map((cand) => {
                const p1 = reports.find((r) => r.id === cand.primaryReportId);
                const p2 = reports.find((r) => r.id === cand.candidateReportId);
                if (!p1 || !p2) return null;
                return (
                  <div key={cand.pairKey} className={`rounded-lg border p-3 space-y-1.5 text-xs ${subSurfaceTheme}`}>
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-cyan-400 font-bold">تشابه {cand.similarityScore}%</span>
                      <span className={mutedText}>{cand.reason}</span>
                    </div>
                    <div className="truncate">1) {p1.code}: {p1.title}</div>
                    <div className="truncate">2) {p2.code}: {p2.title}</div>
                    <div className="text-[11px] text-emerald-400">
                      قرار المنسق: تأكيد الربط لتفادي ازدواجية الجهد أو تجاهل التشابه.
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </SlideShell>

        {/* PAGE 7: Initiatives, Resources, Matching & Gap Detection */}
        <SlideShell
          pageNumber={7}
          title="واجهة 6: المبادرات والموارد والمطابقة ورصد الفجوات"
          subtitle="ربط العرض بالطلب واكتشاف الاحتياجات غير المغطاة"
          route="initiatives"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`rounded-xl border p-4 space-y-3 ${surfaceTheme}`}>
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-400">
                <Sparkles className="h-4 w-4" />
                <span>المطابقة المقترحة وتفسير السبب</span>
              </div>
              {topMatches.map((m) => {
                const rep = reports.find((r) => r.id === m.reportId);
                const res = resources.find((r) => r.id === m.resourceId);
                if (!rep || !res) return null;
                return (
                  <div key={m.id} className={`rounded-lg border p-3 space-y-1 text-xs ${subSurfaceTheme}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold truncate">{rep.code} ↔ {res.name}</span>
                      <span className="font-mono text-emerald-400 font-bold">{m.matchScore}%</span>
                    </div>
                    <p className={`text-[11px] ${mutedText}`}>{m.reason}</p>
                  </div>
                );
              })}
            </div>

            <div className={`rounded-xl border p-4 space-y-3 ${surfaceTheme}`}>
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <HandHeart className="h-4 w-4" />
                <span>رصد الفجوات وإطلاق مبادرة تغطية</span>
              </div>
              {topGaps.map((g) => (
                <div key={g.id} className={`rounded-lg border border-amber-500/30 p-3 space-y-1 text-xs ${subSurfaceTheme}`}>
                  <div className="font-semibold">{g.suggestedInitiativeTitle}</div>
                  <p className={`text-[11px] ${mutedText}`}>{g.gapReason}</p>
                  <div className="text-[11px] text-cyan-400">
                    البلاغات المرتبطة: {g.reportCodes.join('، ')} · زر إطلاق مباشر من الواجهة
                  </div>
                </div>
              ))}
              <div className={`text-[11px] pt-1 ${mutedText}`}>
                إجمالي الأصول المسجلة: {initiatives.length} مبادرات · {resources.length} موارد · {entities.length} جهات شريكة.
              </div>
            </div>
          </div>
        </SlideShell>

        {/* PAGE 8: Coordination & Emergency Safety Box */}
        <SlideShell
          pageNumber={8}
          title="واجهة 7: الاستجابة والتنسيق وصندوق توجيه الطوارئ"
          subtitle="تعيين الفرق وسجل زمني موحد مع التزام كامل بحدود السلامة"
          route="coordination"
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <div className="font-bold text-red-300">
                  تنبيه صريح: المنصة أداة تنسيق مجتمعي وليست خدمة طوارئ أو إسعاف
                </div>
                <p className="text-red-200/90 leading-relaxed">
                  لا تقدم المنصة إرسالاً طارئاً (Dispatch) ولا أزرار اتصال وهمية ولا زمن وصول تقديري؛ الحالات المهددة للحياة تتطلب الاتصال فوراً بخدمات الطوارئ الرسمية المحلية، مع وجود وحدة إرشادات سلامة معلوماتية غير متصلة.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={`rounded-xl border p-4 space-y-2 text-xs ${surfaceTheme}`}>
                <div className="font-bold text-cyan-400">لوحة تعيين الجهات وتحديث الحالة</div>
                <p className={mutedText}>
                  إسناد البلاغ لفرق تنظيمية أو لجان أحياء (بدون بيانات شخصية أو أرقام هواتف) مع تحديث الحالة وتوثيق الملاحظة الميدانية.
                </p>
                <div className={`rounded-lg border p-2.5 ${subSurfaceTheme}`}>
                  الجهات المشاركة الجاهزة للتعيين: {entities.map((e) => e.name).slice(0, 3).join(' · ')}
                </div>
              </div>

              <div className={`rounded-xl border p-4 space-y-2 text-xs ${surfaceTheme}`}>
                <div className="font-bold">السجل الزمني الموحد للتنسيق</div>
                {reports[0]?.timeline.slice(-3).map((ev) => (
                  <div key={ev.id} className={`rounded-lg border px-3 py-2 ${subSurfaceTheme}`}>
                    <div className="flex justify-between font-semibold">
                      <span>{ev.title}</span>
                      <span className={`font-mono text-[10px] ${mutedText}`}>
                        {formatArabicDate(ev.timestamp)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </SlideShell>

        {/* PAGE 9: Analytics, Charts & Data Export */}
        <SlideShell
          pageNumber={9}
          title="واجهة 8: التقارير التحليلية وتصدير CSV و JSON"
          subtitle="رسوم بيانية تفاعلية ومؤشرات زمن الاستجابة المحسوبة"
          route="analytics"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={`rounded-xl border p-3 ${surfaceTheme}`}>
                <div className={`text-[11px] ${mutedText}`}>نسبة الاستجابة</div>
                <div className="font-mono text-lg font-bold text-emerald-400">
                  {metrics.responseRatePercent}%
                </div>
              </div>
              <div className={`rounded-xl border p-3 ${surfaceTheme}`}>
                <div className={`text-[11px] ${mutedText}`}>متوسط زمن الإغلاق المحسوب</div>
                <div className="font-mono text-lg font-bold text-cyan-400">
                  {metrics.avgResolutionHours !== null ? `${metrics.avgResolutionHours} س` : '—'}
                </div>
              </div>
              <div className={`rounded-xl border p-3 ${surfaceTheme}`}>
                <div className={`text-[11px] ${mutedText}`}>تصدير الجداول</div>
                <div className="text-xs font-bold mt-1">CSV عربي + طباعة A4</div>
              </div>
              <div className={`rounded-xl border p-3 ${surfaceTheme}`}>
                <div className={`text-[11px] ${mutedText}`}>حفظ السيناريوهات</div>
                <div className="text-xs font-bold mt-1">تصدير واستيراد JSON</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={`rounded-xl border p-4 space-y-2 ${surfaceTheme}`}>
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <BarChart3 className="h-4 w-4 text-cyan-400" />
                  <span>التوزيع حسب الفئة</span>
                </div>
                {categoryDistribution.map((c) => (
                  <div key={c.cat} className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span>{c.label}</span>
                      <span className="font-mono tabular-nums">{c.count} ({c.percent}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-700/40 overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${c.percent}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className={`rounded-xl border p-4 space-y-2.5 ${surfaceTheme}`}>
                <div className="text-xs font-bold">التوزيع حسب الحالة</div>
                {statusDistribution.map((s) => (
                  <div key={s.st} className="space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span>{s.label}</span>
                      <span className="font-mono tabular-nums">{s.count} ({s.percent}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-700/40 overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${s.percent}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </SlideShell>

        {/* PAGE 10: Architecture, Prototype Transparency & Roadmap */}
        <SlideShell
          pageNumber={10}
          title="واجهة 9: البنية الهندسية، الشفافية، وخارطة الطريق"
          subtitle="جاهزية التوسع الإنتاجي بعد هاكتون شراع 2026"
          route="about"
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className={`rounded-xl border p-4 space-y-2.5 ${surfaceTheme}`}>
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                <Database className="h-4 w-4" />
                <span>الهندسة والعقود المفصولة</span>
              </div>
              <ul className={`text-xs space-y-1.5 leading-relaxed ${mutedText}`}>
                <li>• DataRepository جاهز للانتقال من localStorage إلى PostgreSQL/Supabase.</li>
                <li>• LlmClassifierAdapter مفصول لتوصيل نماذج ذكاء اصطناعي خادمية لاحقاً.</li>
                <li>• MapProviderAdapter جاهز لاستبدال المخطط التجريبي بخرائط حية.</li>
                <li>• اختبارات وحدة آلية للتحقق من التصنيف وكشف التكرار والفجوات.</li>
              </ul>
            </div>

            <div className={`rounded-xl border p-4 space-y-2.5 ${surfaceTheme}`}>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                <AlertOctagon className="h-4 w-4" />
                <span>شفافية حدود النموذج الأولي</span>
              </div>
              <ul className={`text-xs space-y-1.5 leading-relaxed ${mutedText}`}>
                <li>• البيانات الحالية تجريبية محفوظة محلياً بالمتصفح وليست بلاغات حقيقية.</li>
                <li>• مبدل الأدوار توضيحي لأغراض العرض ولا يمثل مصادقة خادمية.</li>
                <li>• لا توجد مفاتيح API أو أسرار مخزنة في الواجهة الأمامية.</li>
              </ul>
            </div>

            <div className={`rounded-xl border p-4 space-y-2.5 ${surfaceTheme}`}>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <Rocket className="h-4 w-4" />
                <span>خارطة الطريق بعد الهاكتون</span>
              </div>
              <ul className={`text-xs space-y-1.5 leading-relaxed ${mutedText}`}>
                <li>1. ربط قاعدة بيانات PostgreSQL مع مصادقة RBAC حقيقية.</li>
                <li>2. تفعيل خرائط جغرافية حية بإذن المستخدم ورفع صور عبر تخزين سحابي.</li>
                <li>3. إطلاق واجهة عمل دون اتصال (PWA) وإشعارات موثوقة لشركاء التنفيذ.</li>
              </ul>
              <div className={`pt-2 border-t border-slate-700/30 flex items-center gap-1.5 text-[11px] ${accentText}`}>
                <Map className="h-3.5 w-3.5" />
                <span>جاهز للعرض الميداني والتحكيم — شراع 2026</span>
              </div>
            </div>
          </div>
        </SlideShell>
      </div>
    </div>
  );
}
