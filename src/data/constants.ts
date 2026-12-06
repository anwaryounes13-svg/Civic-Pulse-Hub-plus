import {
  DemoRole,
  DistrictId,
  DistrictMeta,
  MapProviderAdapter,
  ReportCategory,
  ReportPriority,
  ReportStatus,
} from '../types/civic';

export const CATEGORY_LABELS: Record<ReportCategory, string> = {
  water: 'المياه والصرف',
  lighting: 'الإنارة والسلامة',
  waste: 'النظافة والنفايات',
  education: 'التعليم والدعم المدرسي',
  infrastructure: 'البنية التحتية والطرق',
  social_support: 'الدعم المجتمعي والأسر',
};

export const PRIORITY_LABELS: Record<ReportPriority, string> = {
  critical: 'حرجة',
  high: 'عالية',
  medium: 'متوسطة',
  low: 'منخفضة',
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
  open: 'مفتوح',
  verifying: 'قيد التحقق',
  in_progress: 'قيد المعالجة',
  closed: 'مغلق',
};

export const ROLE_LABELS: Record<DemoRole, { title: string; subtitle: string }> = {
  coordinator: {
    title: 'منسق بلدي وميداني',
    subtitle: 'تحديث الحالات وتعيين الفرق ومطابقة الموارد',
  },
  citizen: {
    title: 'مواطن مُبلِّغ',
    subtitle: 'رفع البلاغات ومتابعة مسار الاستجابة',
  },
  initiative_lead: {
    title: 'قائد مبادرة مجتمعية',
    subtitle: 'إدارة المبادرات وتخصيص الموارد التطوعية',
  },
  admin: {
    title: 'مشرف النظام (عرض تحكيمي)',
    subtitle: 'صلاحيات عرض شاملة لإدارة البيانات التجريبية',
  },
};

export const DISTRICT_META: Record<DistrictId, DistrictMeta> = {
  salam: {
    id: 'salam',
    nameAr: 'حي السلام',
    zonePolygon: '8,10 38,10 42,42 10,44',
    center: { x: 24, y: 26 },
    populationBand: 'كثافة سكانية عالية',
  },
  east: {
    id: 'east',
    nameAr: 'القطاع الشرقي',
    zonePolygon: '42,10 92,12 90,44 45,42',
    center: { x: 67, y: 27 },
    populationBand: 'كثافة متوسطة - توسع عمراني',
  },
  university: {
    id: 'university',
    nameAr: 'الحي الجامعي',
    zonePolygon: '10,47 39,45 41,72 8,72',
    center: { x: 24, y: 59 },
    populationBand: 'منطقة تعليمية وطلابية',
  },
  downtown: {
    id: 'downtown',
    nameAr: 'وسط المدينة',
    zonePolygon: '43,45 72,46 70,73 43,72',
    center: { x: 57, y: 59 },
    populationBand: 'نشاط تجاري وخدمي مركزي',
  },
  west: {
    id: 'west',
    nameAr: 'القطاع الغربي',
    zonePolygon: '74,46 92,47 91,75 72,73',
    center: { x: 82, y: 60 },
    populationBand: 'أحياء سكنية ومدارس مجتمعية',
  },
  south: {
    id: 'south',
    nameAr: 'القطاع الجنوبي',
    zonePolygon: '10,76 90,77 88,94 12,94',
    center: { x: 50, y: 85 },
    populationBand: 'أسر أولى بالرعاية ومرافق ناشئة',
  },
};

export const MAP_ADAPTER_INFO: MapProviderAdapter = {
  providerId: 'experimental_schematic_svg',
  isLiveGeoConnected: false,
  descriptionAr:
    'مخطط جغرافي تجريبي للعرض التفاعلي (إحداثيات تمثيلية داخل الأحياء — بدون اتصال GPS أو خدمة خرائط خارجية).',
};

export const STAGE_LABELS: Record<
  'intake' | 'analysis' | 'verification' | 'matching' | 'coordination' | 'closure',
  string
> = {
  intake: '1. الاستلام والتوثيق',
  analysis: '2. التحليل الذكي وكشف التكرار',
  verification: '3. التحقق الميداني وتحديد الأولوية',
  matching: '4. المطابقة مع المبادرات والموارد',
  coordination: '5. التنسيق والتنفيذ الميداني',
  closure: '6. الإغلاق والتحقق من الأثر',
};
