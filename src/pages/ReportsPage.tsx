import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Edit3,
  Eye,
  GitCommitHorizontal,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import {
  CATEGORY_LABELS,
  DISTRICT_META,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from '../data/constants';
import { DistrictId, ReportCategory, ReportPriority, ReportStatus } from '../types/civic';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input, SelectField } from '../components/ui/input';
import { CategoryText, PriorityText, StatusText } from '../components/StatusIndicator';
import { formatArabicDate } from '../utils/arabicText';

type SortOption = 'newest' | 'priority' | 'title';

export function ReportsPage() {
  const {
    reports,
    isLoading,
    setIsNewReportOpen,
    setSelectedReportId,
    setEditingReport,
    deleteReport,
    setJourneyReportId,
    setActiveRoute,
    rolePermissions,
  } = useCivicStore();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ReportCategory>('all');
  const [districtFilter, setDistrictFilter] = useState<'all' | DistrictId>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const priorityRank: Record<ReportPriority, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };

  const visibleReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (districtFilter !== 'all' && r.district !== districtFilter) return false;
      if (q) {
        const hit =
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.locationText.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'priority') return priorityRank[a.priority] - priorityRank[b.priority];
      if (sortBy === 'title') return a.title.localeCompare(b.title, 'ar');
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [reports, query, statusFilter, categoryFilter, districtFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-cyan-300">
            سجل البلاغات والاحتياجات (بيانات تجريبية محفوظة محلياً)
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            إدارة البلاغات
          </h1>
          <p className="text-sm text-slate-400">
            إضافة وتعديل وتصفية البلاغات المجتمعية ومتابعة تفاصيلها وتحديث حالاتها.
          </p>
        </div>

        <Button onClick={() => setIsNewReportOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>إضافة بلاغ جديد</span>
        </Button>
      </div>

      {/* Filters & Sort */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
          <Input
            aria-label="البحث في البلاغات"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث في العنوان، الوصف، الرمز، أو الموقع..."
            className="pr-9"
          />
        </div>

        <SelectField
          aria-label="تصفية حسب الحالة"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ReportStatus)}
        >
          <option value="all">كل الحالات</option>
          {Object.entries(STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </SelectField>

        <SelectField
          aria-label="تصفية حسب الفئة"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | ReportCategory)}
        >
          <option value="all">كل الفئات</option>
          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </SelectField>

        <div className="flex items-center gap-2">
          <SelectField
            aria-label="تصفية حسب الحي"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value as 'all' | DistrictId)}
          >
            <option value="all">كل الأحياء</option>
            {Object.values(DISTRICT_META).map((d) => (
              <option key={d.id} value={d.id}>
                {d.nameAr}
              </option>
            ))}
          </SelectField>
          <SelectField
            aria-label="ترتيب البلاغات"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="w-36 shrink-0"
          >
            <option value="newest">الأحدث</option>
            <option value="priority">الأولوية</option>
            <option value="title">الأبجدي</option>
          </SelectField>
        </div>
      </div>

      {/* Table / List */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-slate-800/60 animate-pulse" />
              ))}
            </div>
          ) : visibleReports.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm text-slate-300">لا توجد بلاغات تطابق معايير البحث والتصفية.</p>
              <div className="flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setStatusFilter('all');
                    setCategoryFilter('all');
                    setDistrictFilter('all');
                  }}
                >
                  إعادة ضبط الفلاتر
                </Button>
                <Button size="sm" onClick={() => setIsNewReportOpen(true)}>
                  إضافة بلاغ
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400 bg-[#081121]">
                    <th className="py-3.5 px-4 font-semibold">الرمز</th>
                    <th className="py-3.5 px-4 font-semibold">البلاغ والموقع</th>
                    <th className="py-3.5 px-4 font-semibold">الفئة</th>
                    <th className="py-3.5 px-4 font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <span>الأولوية</span>
                        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </th>
                    <th className="py-3.5 px-4 font-semibold">الحالة</th>
                    <th className="py-3.5 px-4 font-semibold">التاريخ</th>
                    <th className="py-3.5 px-4 font-semibold">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-sm">
                  {visibleReports.map((rep) => (
                    <tr key={rep.id} className="hover:bg-[#111F38]/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs text-cyan-300 whitespace-nowrap tabular-nums">
                        {rep.code}
                      </td>
                      <td className="py-3.5 px-4 min-w-[240px] max-w-md">
                        <button
                          type="button"
                          onClick={() => setSelectedReportId(rep.id)}
                          className="font-semibold text-slate-100 hover:text-cyan-300 text-right cursor-pointer block truncate max-w-full"
                        >
                          {rep.title}
                        </button>
                        <div className="text-xs text-slate-400 mt-0.5 truncate">
                          {DISTRICT_META[rep.district].nameAr} · {rep.locationText}
                          {rep.duplicateOfId ? ' · مرتبط كمكرر' : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <CategoryText category={rep.category} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <PriorityText priority={rep.priority} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusText status={rep.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap tabular-nums">
                        {formatArabicDate(rep.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`عرض تفاصيل ${rep.code}`}
                            title="عرض التفاصيل وتحديث الحالة"
                            onClick={() => setSelectedReportId(rep.id)}
                          >
                            <Eye className="h-4 w-4 text-cyan-300" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`رحلة البلاغ ${rep.code}`}
                            title="رحلة البلاغ"
                            onClick={() => {
                              setJourneyReportId(rep.id);
                              setActiveRoute('journey');
                            }}
                          >
                            <GitCommitHorizontal className="h-4 w-4 text-emerald-400" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`تعديل ${rep.code}`}
                            title={
                              rolePermissions.canEditOrDeleteReport
                                ? 'تعديل'
                                : 'التعديل متاح لدور المنسق أو المشرف (عرض توضيحي)'
                            }
                            disabled={!rolePermissions.canEditOrDeleteReport}
                            onClick={() => setEditingReport(rep)}
                          >
                            <Edit3 className="h-4 w-4 text-slate-300" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`حذف ${rep.code}`}
                            title={
                              rolePermissions.canEditOrDeleteReport
                                ? 'حذف'
                                : 'الحذف متاح لدور المنسق أو المشرف (عرض توضيحي)'
                            }
                            disabled={!rolePermissions.canEditOrDeleteReport}
                            onClick={() => deleteReport(rep.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-400" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
