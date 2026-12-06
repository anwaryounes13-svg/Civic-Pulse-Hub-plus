import { CivicReport } from '../types/civic';
import { CATEGORY_LABELS, DISTRICT_META, PRIORITY_LABELS, STATUS_LABELS } from '../data/constants';
import { formatArabicDate } from './arabicText';

function escapeCsvCell(value: string | number | undefined): string {
  const raw = String(value ?? '');
  // Guard against spreadsheet formula injection
  const neutralized = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function exportReportsToCsv(reports: CivicReport[], filename = 'civicpulse-reports-demo.csv'): void {
  const headers = [
    'الرمز',
    'العنوان',
    'الفئة',
    'الحي/القطاع',
    'الموقع النصي',
    'الأولوية',
    'الحالة',
    'الفريق المعين',
    'تاريخ الإنشاء',
    'آخر تحديث',
    'ملاحظة البيانات',
  ];

  const rows = reports.map((r) => [
    r.code,
    r.title,
    CATEGORY_LABELS[r.category],
    DISTRICT_META[r.district].nameAr,
    r.locationText,
    PRIORITY_LABELS[r.priority],
    STATUS_LABELS[r.status],
    r.assignedTeam ?? 'غير معين',
    formatArabicDate(r.createdAt, true),
    formatArabicDate(r.updatedAt, true),
    'بيانات تجريبية — ليست بلاغات حقيقية',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
