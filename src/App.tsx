import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { AlertsView } from './components/AlertsView';
import { DashboardView } from './components/DashboardView';
import { FileAnalysisView } from './components/FileAnalysisView';
import { IncidentsView } from './components/IncidentsView';
import { ReportsView } from './components/ReportsView';
import { Sidebar } from './components/Sidebar';
import { ThreatDetectionView } from './components/ThreatDetectionView';
import { createInitialState } from './data/sampleData';
import type {
  AlertStatus,
  FileAnalysisResult,
  IncidentRecord,
  IncidentStatus,
  NavView,
  RdrsState,
  RiskLevel,
  SecurityAlert,
  ThreatEvent,
} from './types/rdrs';
import { getRecommendedSteps } from './utils/detection';

const STORAGE_KEY = 'rdrs_demo_state_v1';

const VIEW_TITLES: Record<NavView, string> = {
  dashboard: 'Dashboard',
  analysis: 'File Analysis',
  detection: 'Threat Detection',
  alerts: 'Alerts',
  incidents: 'Incidents',
  reports: 'Reports',
};

function loadInitialState(): RdrsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<RdrsState>;
    if (
      Array.isArray(parsed.events) &&
      Array.isArray(parsed.alerts) &&
      Array.isArray(parsed.incidents) &&
      Array.isArray(parsed.analyses)
    ) {
      return parsed as RdrsState;
    }
  } catch {
    // Ignore storage read errors and fall back to fresh sample data
  }
  return createInitialState();
}

export default function App() {
  const [state, setState] = useState<RdrsState>(loadInitialState);
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota or privacy-mode storage errors
    }
  }, [state]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const showNotice = (message: string) => {
    setNotice(message);
  };

  const handleResetDemoData = () => {
    const fresh = createInitialState();
    setState(fresh);
    setSelectedEventId(null);
    setIsMobileOpen(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    showNotice('Demonstration data restored to default values.');
  };

  const handleInspectEvent = (eventId: string) => {
    setSelectedEventId(eventId);
    setActiveView('detection');
  };

  const handleAddEvent = (event: ThreatEvent) => {
    setState((prev) => ({
      ...prev,
      events: [event, ...prev.events],
    }));
    showNotice(`Added simulated event ${event.id} (${event.riskLevel} risk).`);
  };

  const getNextNumericId = (ids: string[], prefix: string, fallbackStart: number) => {
    const maxNum = ids.reduce((max, id) => {
      const match = id.match(new RegExp(`^${prefix}-(\\d+)$`));
      if (!match) return max;
      const n = Number.parseInt(match[1], 10);
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, fallbackStart - 1);
    return `${prefix}-${maxNum + 1}`;
  };

  const handleCreateAlertFromEvent = (event: ThreatEvent) => {
    if (state.alerts.some((a) => a.eventId === event.id)) return;
    setState((prev) => {
      if (prev.alerts.some((a) => a.eventId === event.id)) return prev;
      const now = new Date().toISOString();
      const alertId = getNextNumericId(
        prev.alerts.map((a) => a.id),
        'ALT',
        3001
      );
      const newAlert: SecurityAlert = {
        id: alertId,
        eventId: event.id,
        title: `${event.riskLevel} risk event: ${event.fileName}`,
        description: event.summary,
        severity: event.riskLevel,
        score: event.score,
        status: 'Open',
        createdAt: now,
        updatedAt: now,
        recommendedSteps: getRecommendedSteps(event.riskLevel),
      };
      return {
        ...prev,
        alerts: [newAlert, ...prev.alerts],
      };
    });
    showNotice(`Created alert for ${event.id} in the Alerts queue.`);
  };

  const handleUpdateAlertStatus = (alertId: string, status: AlertStatus) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((alert) =>
        alert.id === alertId ? { ...alert, status, updatedAt: now } : alert
      ),
    }));
    showNotice(`${alertId} marked as ${status}.`);
  };

  const handleEscalateToIncident = (alert: SecurityAlert) => {
    if (alert.linkedIncidentId) return;
    const now = new Date().toISOString();
    const incidentId = getNextNumericId(
      state.incidents.map((i) => i.id),
      'INC',
      205
    );
    const newIncident: IncidentRecord = {
      id: incidentId,
      title: `Escalated: ${alert.title}`,
      description: alert.description,
      severity: alert.severity,
      status: 'Open',
      owner: 'Student Analyst',
      relatedAlertId: alert.id,
      createdAt: now,
      updatedAt: now,
      notes: [
        {
          timestamp: now,
          message: `Escalated manually from ${alert.id} for classroom incident tracking.`,
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      incidents: [newIncident, ...prev.incidents],
      alerts: prev.alerts.map((a) =>
        a.id === alert.id
          ? {
              ...a,
              status: a.status === 'Open' ? 'Acknowledged' : a.status,
              linkedIncidentId: incidentId,
              updatedAt: now,
            }
          : a
      ),
    }));
    showNotice(`Created ${incidentId} from ${alert.id}.`);
  };

  const handleUpdateIncidentStatus = (incidentId: string, status: IncidentStatus) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              status,
              updatedAt: now,
              notes: [
                {
                  timestamp: now,
                  message: `Status updated to ${status}.`,
                },
                ...inc.notes,
              ],
            }
          : inc
      ),
    }));
    showNotice(`${incidentId} updated to ${status}.`);
  };

  const handleAddIncidentNote = (incidentId: string, message: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              updatedAt: now,
              notes: [{ timestamp: now, message }, ...inc.notes],
            }
          : inc
      ),
    }));
  };

  const handleCreateIncident = (payload: {
    title: string;
    description: string;
    severity: RiskLevel;
    owner: string;
  }) => {
    const now = new Date().toISOString();
    const incidentId = getNextNumericId(
      state.incidents.map((i) => i.id),
      'INC',
      205
    );
    const newIncident: IncidentRecord = {
      id: incidentId,
      title: payload.title,
      description: payload.description,
      severity: payload.severity,
      status: 'Open',
      owner: payload.owner,
      createdAt: now,
      updatedAt: now,
      notes: [
        {
          timestamp: now,
          message: 'Incident logged manually in demonstration mode.',
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      incidents: [newIncident, ...prev.incidents],
    }));
    showNotice(`Logged simulated incident ${incidentId}.`);
  };

  const handleAddAnalysis = (result: FileAnalysisResult) => {
    setState((prev) => ({
      ...prev,
      analyses: [result, ...prev.analyses],
    }));
  };

  const handleDeleteAnalysis = (id: string) => {
    setState((prev) => ({
      ...prev,
      analyses: prev.analyses.filter((item) => item.id !== id),
    }));
  };

  const openAlertsCount = state.alerts.filter((a) => a.status !== 'Resolved').length;
  const openIncidentsCount = state.incidents.filter((i) => i.status !== 'Resolved').length;

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#E8F1FA]">
      <Sidebar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        openAlertsCount={openAlertsCount}
        openIncidentsCount={openIncidentsCount}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
        onResetDemoData={handleResetDemoData}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#1E2E4A] bg-[#0B1120]/95 px-4 sm:px-6 lg:px-8 backdrop-blur-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              className="lg:hidden rounded-md p-2 text-[#A4B8D3] hover:bg-[#111A2E] hover:text-[#E8F1FA]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#E8F1FA] truncate">
              <span className="text-[#849BB8] font-normal">RDRS / </span>
              {VIEW_TITLES[activeView]}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setActiveView(activeView === 'reports' ? 'dashboard' : 'reports')}
            className="rounded-lg border border-[#1E2E4A] bg-[#111A2E] px-3.5 py-1.5 text-xs font-medium text-[#7DD3FC] transition-colors hover:border-[#293E63] hover:bg-[#16223B] whitespace-nowrap shrink-0"
          >
            {activeView === 'reports' ? 'Back to Dashboard' : 'Export Reports'}
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="mb-6 rounded-lg border border-[#22D3EE]/40 bg-[#111A2E] px-4 py-2.5 text-xs font-medium text-[#7DD3FC]"
            >
              {notice}
            </div>
          )}

          {activeView === 'dashboard' && (
            <DashboardView
              state={state}
              onNavigate={setActiveView}
              onInspectEvent={handleInspectEvent}
            />
          )}

          {activeView === 'analysis' && (
            <FileAnalysisView
              analyses={state.analyses}
              onAddAnalysis={handleAddAnalysis}
              onDeleteAnalysis={handleDeleteAnalysis}
            />
          )}

          {activeView === 'detection' && (
            <ThreatDetectionView
              events={state.events}
              alerts={state.alerts}
              initialSelectedEventId={selectedEventId}
              onAddEvent={handleAddEvent}
              onCreateAlertFromEvent={handleCreateAlertFromEvent}
            />
          )}

          {activeView === 'alerts' && (
            <AlertsView
              alerts={state.alerts}
              onUpdateAlertStatus={handleUpdateAlertStatus}
              onEscalateToIncident={handleEscalateToIncident}
            />
          )}

          {activeView === 'incidents' && (
            <IncidentsView
              incidents={state.incidents}
              onUpdateIncidentStatus={handleUpdateIncidentStatus}
              onAddIncidentNote={handleAddIncidentNote}
              onCreateIncident={handleCreateIncident}
            />
          )}

          {activeView === 'reports' && <ReportsView state={state} />}
        </main>

        <footer className="border-t border-[#1E2E4A] px-4 py-4 sm:px-6 lg:px-8 text-xs text-[#849BB8] flex flex-wrap items-center justify-between gap-2">
          <span>RDRS · Ransomware Detection and Response System</span>
          <span>Educational simulation · Local browser state only</span>
        </footer>
      </div>
    </div>
  );
}
