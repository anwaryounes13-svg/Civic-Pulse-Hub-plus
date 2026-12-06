import React from 'react';
import { CivicStoreProvider, useCivicStore } from './context/CivicStoreContext';
import { AppShell } from './components/AppShell';
import { ReportFormDialog } from './components/ReportFormDialog';
import { ReportDetailDialog } from './components/ReportDetailDialog';
import { DashboardPage } from './pages/DashboardPage';
import { RadarMapPage } from './pages/RadarMapPage';
import { ReportsPage } from './pages/ReportsPage';
import { ReportJourneyPage } from './pages/ReportJourneyPage';
import { AiAnalysisPage } from './pages/AiAnalysisPage';
import { InitiativesResourcesPage } from './pages/InitiativesResourcesPage';
import { CoordinationPage } from './pages/CoordinationPage';
import { AnalyticsReportsPage } from './pages/AnalyticsReportsPage';
import { PitchDeckPage } from './pages/PitchDeckPage';
import { AboutProjectPage } from './pages/AboutProjectPage';

function PageRouter() {
  const { activeRoute } = useCivicStore();

  switch (activeRoute) {
    case 'dashboard':
      return <DashboardPage />;
    case 'radar':
      return <RadarMapPage />;
    case 'reports':
      return <ReportsPage />;
    case 'journey':
      return <ReportJourneyPage />;
    case 'ai-analysis':
      return <AiAnalysisPage />;
    case 'initiatives':
      return <InitiativesResourcesPage />;
    case 'coordination':
      return <CoordinationPage />;
    case 'analytics':
      return <AnalyticsReportsPage />;
    case 'pitch-deck':
      return <PitchDeckPage />;
    case 'about':
      return <AboutProjectPage />;
    default:
      return <DashboardPage />;
  }
}

export default function App() {
  return (
    <CivicStoreProvider>
      <AppShell>
        <PageRouter />
      </AppShell>
      <ReportFormDialog />
      <ReportDetailDialog />
    </CivicStoreProvider>
  );
}
