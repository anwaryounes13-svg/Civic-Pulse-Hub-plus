import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownCircle,
  Info,
  MapPin,
  MinusCircle,
  Search,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import {
  CATEGORY_LABELS,
  DISTRICT_META,
  MAP_ADAPTER_INFO,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from '../data/constants';
import { DistrictId, ReportCategory, ReportPriority } from '../types/civic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input, SelectField } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { CategoryText, PriorityText, StatusText } from '../components/StatusIndicator';
import { formatArabicDate } from '../utils/arabicText';

const PRIORITY_STYLES: Record<
  ReportPriority,
  { fill: string; stroke: string; ring: string; label: string }
> = {
  critical: {
    fill: '#EF4444',
    stroke: '#FCA5A5',
    ring: 'rgba(239, 68, 68, 0.25)',
    label: 'حرجة',
  },
  high: {
    fill: '#F59E0B',
    stroke: '#FDE68A',
    ring: 'rgba(245, 158, 11, 0.22)',
    label: 'عالية',
  },
  medium: {
    fill: '#06B6D4',
    stroke: '#A5F3FC',
    ring: 'rgba(6, 182, 212, 0.22)',
    label: 'متوسطة',
  },
  low: {
    fill: '#64748B',
    stroke: '#CBD5E1',
    ring: 'rgba(100, 116, 139, 0.2)',
    label: 'منخفضة',
  },
};

export function RadarMapPage() {
  const { reports, setSelectedReportId, setJourneyReportId, setActiveRoute } = useCivicStore();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ReportCategory>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | ReportPriority>('all');
  const [districtFilter, setDistrictFilter] = useState<'all' | DistrictId>('all');
  const [focusedReportId, setFocusedReportId] = useState<string>(reports[0]?.id ?? '');

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((rep) => {
      if (categoryFilter !== 'all' && rep.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && rep.priority !== priorityFilter) return false;
      if (districtFilter !== 'all' && rep.district !== districtFilter) return false;
      if (q) {
        const matches =
          rep.title.toLowerCase().includes(q) ||
          rep.locationText.toLowerCase().includes(q) ||
          rep.code.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [reports, query, categoryFilter, priorityFilter, districtFilter]);

  const focusedReport =
    filteredReports.find((r) => r.id === focusedReportId) ?? filteredReports[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header & Honest Map Adapter Notice */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-cyan-300">
            مخطط جغرافي تجريبي مصرح به · إحداثيات تمثيلية (بدون GPS أو مفتاح خرائط خارجي)
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            رادار الاحتياجات المحلية
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            {MAP_ADAPTER_INFO.descriptionAr}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0C172B] px-3.5 py-2.5 text-xs text-slate-300 max-w-sm">
          <div className="flex items-center gap-1.5 font-semibold text-cyan-300 mb-0.5">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>بنية قابلة للاستبدال (MapProviderAdapter)</span>
          </div>
          <p className="text-slate-400 leading-snug">
            الحالة الحالية: مخطط SVG محلي. عند تهيئة Mapbox أو Google Maps API يتم استبدال لوحة الرسم دون تعديل منطق البلاغات.
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <Input
            aria-label="بحث في رادار الاحتياجات"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بالعنوان أو الشارع أو الرمز..."
            className="pr-9"
          />
        </div>

        <SelectField
          aria-label="تصفية حسب الفئة"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | ReportCategory)}
        >
          <option value="all">جميع الفئات</option>
          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </SelectField>

        <SelectField
          aria-label="تصفية حسب الأولوية"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | ReportPriority)}
        >
          <option value="all">جميع الأولويات</option>
          {Object.entries(PRIORITY_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </SelectField>

        <SelectField
          aria-label="تصفية حسب الحي"
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value as 'all' | DistrictId)}
        >
          <option value="all">جميع الأحياء والقطاعات</option>
          {Object.values(DISTRICT_META).map((d) => (
            <option key={d.id} value={d.id}>
              {d.nameAr}
            </option>
          ))}
        </SelectField>
      </div>

      {/* Main Split: Interactive Schematic Map + Searchable Side List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Schematic Map Canvas */}
        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader className="border-b border-slate-800/80 pb-3 flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>المخطط القطاعي التفاعلي (عرض تجريبي)</CardTitle>
              <CardDescription>
                اضغط على أي نقطة لعرض التفاصيل · التمييز باللون والشكل والرمز معاً
              </CardDescription>
            </div>
            <span className="text-xs font-mono text-cyan-300 tabular-nums">
              {filteredReports.length} نقطة معروضة
            </span>
          </CardHeader>

          <CardContent className="pt-4 space-y-4">
            <div className="relative rounded-xl border border-slate-800 bg-[#071020] overflow-hidden">
              <svg
                viewBox="0 0 100 100"
                className="w-full h-[380px] sm:h-[440px] select-none"
                role="img"
                aria-label="مخطط جغرافي تجريبي للأحياء ونقاط البلاغات"
              >
                {/* Subtle Coordinate Grid */}
                <defs>
                  <pattern id="radar-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                    <path
                      d="M 10 0 L 0 0 0 10"
                      fill="none"
                      stroke="rgba(148, 163, 184, 0.08)"
                      strokeWidth="0.3"
                    />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#radar-grid)" />

                {/* Schematic Road Axes */}
                <path
                  d="M 41 6 L 41 96 M 6 44 L 94 45 M 6 74 L 94 75"
                  stroke="rgba(56, 189, 248, 0.14)"
                  strokeWidth="0.6"
                  strokeDasharray="1.5 1.5"
                />

                {/* District Polygons */}
                {Object.values(DISTRICT_META).map((district) => {
                  const isSelected = districtFilter === district.id;
                  return (
                    <g
                      key={district.id}
                      onClick={() =>
                        setDistrictFilter((prev) => (prev === district.id ? 'all' : district.id))
                      }
                      className="cursor-pointer"
                    >
                      <polygon
                        points={district.zonePolygon}
                        fill={isSelected ? 'rgba(6, 182, 212, 0.14)' : 'rgba(15, 29, 54, 0.55)'}
                        stroke={isSelected ? 'rgba(34, 211, 238, 0.65)' : 'rgba(148, 163, 184, 0.22)'}
                        strokeWidth={isSelected ? '0.6' : '0.35'}
                      />
                      <text
                        x={district.center.x}
                        y={district.center.y - 8}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="2.7"
                        fontWeight="600"
                      >
                        {district.nameAr}
                      </text>
                    </g>
                  );
                })}

                {/* Report Markers */}
                {filteredReports.map((rep) => {
                  const style = PRIORITY_STYLES[rep.priority];
                  const isFocused = focusedReport?.id === rep.id;
                  const r = isFocused ? 2.8 : 2.1;
                  return (
                    <g
                      key={rep.id}
                      transform={`translate(${rep.coords.x}, ${rep.coords.y})`}
                      onClick={() => setFocusedReportId(rep.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFocusedReportId(rep.id);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`${rep.code}: ${rep.title} — الأولوية ${PRIORITY_LABELS[rep.priority]}`}
                      className="cursor-pointer focus:outline-none"
                    >
                      <circle r={isFocused ? 5.2 : 3.8} fill={style.ring} />
                      {/* Distinct marker geometry per priority for color-independent accessibility */}
                      {rep.priority === 'critical' ? (
                        <polygon
                          points={`0,-${r + 0.5} ${r + 0.5},${r} -${r + 0.5},${r}`}
                          fill={style.fill}
                          stroke={isFocused ? '#FFFFFF' : style.stroke}
                          strokeWidth="0.45"
                        />
                      ) : rep.priority === 'high' ? (
                        <rect
                          x={-r}
                          y={-r}
                          width={r * 2}
                          height={r * 2}
                          rx="0.4"
                          transform="rotate(45)"
                          fill={style.fill}
                          stroke={isFocused ? '#FFFFFF' : style.stroke}
                          strokeWidth="0.45"
                        />
                      ) : (
                        <circle
                          r={r}
                          fill={style.fill}
                          stroke={isFocused ? '#FFFFFF' : style.stroke}
                          strokeWidth="0.45"
                        />
                      )}
                      {isFocused && (
                        <text
                          y={-4.8}
                          textAnchor="middle"
                          fill="#F8FAFC"
                          fontSize="2.4"
                          fontWeight="700"
                        >
                          {rep.code}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Accessible Legend (Color + Shape + Text) */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 pt-1">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <AlertOctagon className="h-3.5 w-3.5 text-red-400" />
                  <span>مثلث أحمر: حرجة</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                  <span>معين كهرماني: عالية</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MinusCircle className="h-3.5 w-3.5 text-cyan-300" />
                  <span>دائرة سماوية: متوسطة</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ArrowDownCircle className="h-3.5 w-3.5 text-slate-400" />
                  <span>دائرة رمادية: منخفضة</span>
                </span>
              </div>
              {districtFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setDistrictFilter('all')}
                  className="text-cyan-300 hover:underline cursor-pointer"
                >
                  عرض جميع الأحياء
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Side List & Selected Point Inspector */}
        <div className="lg:col-span-5 space-y-4">
          {focusedReport ? (
            <Card className="border-cyan-500/35">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="font-mono text-cyan-300">{focusedReport.code}</span>
                  <span>{DISTRICT_META[focusedReport.district].nameAr}</span>
                </div>
                <CardTitle className="text-base">{focusedReport.title}</CardTitle>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <StatusText status={focusedReport.status} />
                  <PriorityText priority={focusedReport.priority} />
                  <CategoryText category={focusedReport.category} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <p className="text-slate-300 leading-relaxed">{focusedReport.description}</p>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  <span>{focusedReport.locationText}</span>
                </div>
                <div className="text-slate-500 tabular-nums">
                  آخر تحديث: {formatArabicDate(focusedReport.updatedAt, true)}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Button size="sm" onClick={() => setSelectedReportId(focusedReport.id)}>
                    فتح ملف البلاغ وتحديث الحالة
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setJourneyReportId(focusedReport.id);
                      setActiveRoute('journey');
                    }}
                  >
                    رحلة البلاغ
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="border-b border-slate-800/80 pb-3">
              <CardTitle>قائمة نقاط الرادار ({filteredReports.length})</CardTitle>
            </CardHeader>
            <CardContent className="pt-3 max-h-[340px] overflow-y-auto divide-y divide-slate-800/70">
              {filteredReports.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  لا توجد بلاغات مطابقة لخيارات التصفية الحالية.
                </div>
              ) : (
                filteredReports.map((rep) => {
                  const selected = focusedReport?.id === rep.id;
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => setFocusedReportId(rep.id)}
                      className={`w-full text-right py-3 px-2 rounded-lg transition-colors cursor-pointer space-y-1 ${
                        selected ? 'bg-cyan-500/10' : 'hover:bg-[#111F38]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-cyan-300">{rep.code}</span>
                        <span className="text-slate-400">{STATUS_LABELS[rep.status]}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-100 truncate">{rep.title}</div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span>{DISTRICT_META[rep.district].nameAr}</span>
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_LABELS[rep.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{PRIORITY_LABELS[rep.priority]}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
