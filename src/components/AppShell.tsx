import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BrainCircuit,
  ClipboardList,
  Compass,
  GitCommitHorizontal,
  HandHeart,
  Info,
  LayoutDashboard,
  Menu,
  Plus,
  Presentation,
  Radar,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCog,
  X,
} from 'lucide-react';
import { useCivicStore } from '../context/CivicStoreContext';
import { PageRoute, DemoRole } from '../types/civic';
import { ROLE_LABELS } from '../data/constants';
import { Button } from './ui/button';
import { Input, SelectField } from './ui/input';

interface NavItem {
  id: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
  { id: 'radar', label: 'رادار الاحتياجات', icon: Radar },
  { id: 'reports', label: 'البلاغات', icon: ClipboardList },
  { id: 'journey', label: 'رحلة البلاغ', icon: GitCommitHorizontal },
  { id: 'ai-analysis', label: 'التحليل الذكي', icon: BrainCircuit },
  { id: 'initiatives', label: 'المبادرات والموارد', icon: HandHeart },
  { id: 'coordination', label: 'الاستجابة والتنسيق', icon: ShieldAlert },
  { id: 'analytics', label: 'التقارير', icon: BarChart3 },
  { id: 'pitch-deck', label: 'العرض التقديمي (PDF)', icon: Presentation },
  { id: 'about', label: 'حول المشروع', icon: Info },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeRoute,
    setActiveRoute,
    demoRole,
    setDemoRole,
    reports,
    initiatives,
    resources,
    setIsNewReportOpen,
    setSelectedReportId,
    resetDemoData,
  } = useCivicStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeRoute) ?? NAV_ITEMS[0];

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (q.length < 2) return { reports: [], initiatives: [], resources: [] };
    return {
      reports: reports
        .filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.code.toLowerCase().includes(q) ||
            r.locationText.toLowerCase().includes(q)
        )
        .slice(0, 4),
      initiatives: initiatives
        .filter((i) => i.title.toLowerCase().includes(q) || i.leadEntity.toLowerCase().includes(q))
        .slice(0, 3),
      resources: resources
        .filter((res) => res.name.toLowerCase().includes(q) || res.providerEntity.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [globalQuery, reports, initiatives, resources]);

  const hasSearchResults =
    searchResults.reports.length > 0 ||
    searchResults.initiatives.length > 0 ||
    searchResults.resources.length > 0;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#060D1A] text-slate-100" dir="rtl">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-slate-800/90 bg-[#081121]/95 backdrop-blur px-4 py-2.5 no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <Compass className="h-5 w-5 text-cyan-400 shrink-0" aria-hidden="true" />
          <span className="font-display text-base font-bold text-white whitespace-nowrap truncate">
            CivicPulse Hub
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" onClick={() => setIsNewReportOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>بلاغ جديد</span>
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح قائمة التنقل'}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/70 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Right Sidebar Navigation (RTL) */}
      <aside
        aria-label="التنقل الرئيسي"
        className={`fixed inset-y-0 right-0 z-40 w-[264px] shrink-0 border-l border-slate-800/90 bg-[#081121] flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Brand Block */}
          <div className="flex items-center gap-3 pb-4 border-b border-slate-800/80">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shrink-0">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-bold text-white leading-tight whitespace-nowrap">
                CivicPulse Hub
              </div>
              <div className="text-xs text-slate-400 mt-0.5 truncate">
                رادار المبادرات والاحتياجات
              </div>
            </div>
          </div>

          {/* Primary Nav */}
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveRoute(item.id);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-300 hover:bg-[#111F38] hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Demo Controls & Transparency Footer */}
        <div className="p-4 border-t border-slate-800/80 space-y-3 bg-[#070E1C]">
          <div className="space-y-1.5">
            <label
              htmlFor="demo-role-select"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-400"
            >
              <UserCog className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              <span>معاينة الدور (توضيحي فقط)</span>
            </label>
            <SelectField
              id="demo-role-select"
              value={demoRole}
              onChange={(e) => setDemoRole(e.target.value as DemoRole)}
              className="min-h-[36px] text-xs"
            >
              {Object.entries(ROLE_LABELS).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.title}
                </option>
              ))}
            </SelectField>
            <p className="text-[11px] text-slate-500 leading-snug">
              {ROLE_LABELS[demoRole].subtitle} · بدون مصادقة فعلية
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetDemoData}
            className="w-full justify-center text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>استعادة البيانات التجريبية</span>
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Persistent Prototype Notice Bar */}
        <div className="border-b border-amber-500/20 bg-amber-500/5 px-4 lg:px-8 py-2 text-xs text-amber-200/90 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
            <span>
              نموذج أولي تجريبي (بيانات محلية في المتصفح — ليست بلاغات حقيقية) · تكامل الخرائط الحية والذكاء الاصطناعي الخارجي وقاعدة PostgreSQL يتطلب تهيئة خدماتها.
            </span>
          </div>
          <span className="text-slate-400 whitespace-nowrap">نسخة عرض هاكتون شراع 2026</span>
        </div>

        {/* Desktop Workspace Top Bar */}
        <div className="hidden lg:flex items-center justify-between gap-8 border-b border-slate-800/80 bg-[#081121]/70 px-8 py-3.5 no-print">
          <div className="min-w-0">
            <div className="text-xs text-slate-400">
              <span>CivicPulse Hub</span>
              <span className="mx-1.5" aria-hidden="true">/</span>
              <span className="text-cyan-300 font-medium">{activeNav.label}</span>
            </div>
          </div>

          {/* Global Search */}
          <div className="relative w-full max-w-md">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="بحث عام في البلاغات والمبادرات والموارد"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              placeholder="بحث عام: رمز البلاغ، الحي، المبادرة أو المورد..."
              className="pr-9 min-h-[38px] text-xs"
            />

            {searchFocused && globalQuery.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-slate-700 bg-[#0C172B] p-2 shadow-2xl space-y-2 text-xs">
                {!hasSearchResults ? (
                  <div className="p-3 text-slate-400 text-center">لا توجد نتائج مطابقة</div>
                ) : (
                  <>
                    {searchResults.reports.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-slate-400 font-semibold">البلاغات</div>
                        {searchResults.reports.map((rep) => (
                          <button
                            key={rep.id}
                            type="button"
                            onMouseDown={() => {
                              setSelectedReportId(rep.id);
                              setGlobalQuery('');
                            }}
                            className="w-full text-right rounded-lg px-2.5 py-2 hover:bg-slate-800/80 flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="truncate text-slate-100">{rep.title}</span>
                            <span className="font-mono text-cyan-300 shrink-0">{rep.code}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.initiatives.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-slate-400 font-semibold">المبادرات</div>
                        {searchResults.initiatives.map((init) => (
                          <button
                            key={init.id}
                            type="button"
                            onMouseDown={() => {
                              setActiveRoute('initiatives');
                              setGlobalQuery('');
                            }}
                            className="w-full text-right rounded-lg px-2.5 py-2 hover:bg-slate-800/80 text-slate-200 truncate cursor-pointer"
                          >
                            {init.title}
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.resources.length > 0 && (
                      <div>
                        <div className="px-2 py-1 text-slate-400 font-semibold">الموارد</div>
                        {searchResults.resources.map((res) => (
                          <button
                            key={res.id}
                            type="button"
                            onMouseDown={() => {
                              setActiveRoute('initiatives');
                              setGlobalQuery('');
                            }}
                            className="w-full text-right rounded-lg px-2.5 py-2 hover:bg-slate-800/80 text-slate-200 truncate cursor-pointer"
                          >
                            {res.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <Button onClick={() => setIsNewReportOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>إضافة بلاغ</span>
          </Button>
        </div>

        {/* Viewport Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
