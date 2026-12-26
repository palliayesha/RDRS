import {
  AlertTriangle,
  FileBarChart2,
  FileSearch,
  LayoutDashboard,
  RotateCcw,
  Shield,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import type { NavView } from '../types/rdrs';

interface SidebarProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  openAlertsCount: number;
  openIncidentsCount: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onResetDemoData: () => void;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analysis', label: 'File Analysis', icon: FileSearch },
  { id: 'detection', label: 'Threat Detection', icon: ShieldAlert },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
  { id: 'incidents', label: 'Incidents', icon: Siren },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
];

export function Sidebar({
  activeView,
  onNavigate,
  openAlertsCount,
  openIncidentsCount,
  isMobileOpen,
  onCloseMobile,
  onResetDemoData,
}: SidebarProps) {
  const handleSelect = (view: NavView) => {
    onNavigate(view);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-[#0E1628] border-r border-[#1E2E4A]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-[#1E2E4A]">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:rounded"
        >
          <Shield className="h-5 w-5 text-[#22D3EE] shrink-0" aria-hidden="true" />
          <span className="font-display text-lg font-semibold tracking-tight text-[#E8F1FA] whitespace-nowrap">
            RDRS
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-md p-2 text-[#849BB8] hover:bg-[#16223B] hover:text-[#E8F1FA]"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          const count =
            item.id === 'alerts'
              ? openAlertsCount
              : item.id === 'incidents'
                ? openIncidentsCount
                : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#16223B] text-[#7DD3FC]'
                  : 'text-[#A4B8D3] hover:bg-[#111A2E] hover:text-[#E8F1FA]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#22D3EE]' : 'text-[#849BB8]'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count > 0 && (
                <span className="font-mono text-xs text-[#7DD3FC] tabular-nums">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#1E2E4A] p-4 space-y-3">
        <p className="text-xs leading-relaxed text-[#849BB8]">
          Simulation mode · Local browser data only. No host files or processes are monitored.
        </p>
        <button
          type="button"
          onClick={onResetDemoData}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#1E2E4A] bg-[#111A2E] px-3 py-2 text-xs font-medium text-[#A4B8D3] transition-colors hover:border-[#293E63] hover:text-[#E8F1FA] whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Reset Demo Data
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#040812]/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
