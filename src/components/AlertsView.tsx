import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { AlertStatus, SecurityAlert } from '../types/rdrs';
import { getRiskTextClass } from '../utils/detection';
import { formatShortTimestamp } from '../utils/export';

interface AlertsViewProps {
  alerts: SecurityAlert[];
  onUpdateAlertStatus: (alertId: string, status: AlertStatus) => void;
  onEscalateToIncident: (alert: SecurityAlert) => void;
}

const STATUS_TABS: Array<'All' | AlertStatus> = ['All', 'Open', 'Acknowledged', 'Resolved'];

function getAlertStatusClass(status: AlertStatus): string {
  switch (status) {
    case 'Open':
      return 'text-[#F87171]';
    case 'Acknowledged':
      return 'text-[#FBBF24]';
    case 'Resolved':
      return 'text-[#34D399]';
  }
}

export function AlertsView({
  alerts,
  onUpdateAlertStatus,
  onEscalateToIncident,
}: AlertsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | AlertStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(alerts[0]?.id ?? null);

  const counts = useMemo(
    () => ({
      open: alerts.filter((a) => a.status === 'Open').length,
      acknowledged: alerts.filter((a) => a.status === 'Acknowledged').length,
      resolved: alerts.filter((a) => a.status === 'Resolved').length,
    }),
    [alerts]
  );

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((alert) => {
      const matchesStatus = statusFilter === 'All' || alert.status === statusFilter;
      const matchesQuery =
        !q ||
        alert.id.toLowerCase().includes(q) ||
        alert.eventId.toLowerCase().includes(q) ||
        alert.title.toLowerCase().includes(q) ||
        alert.severity.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [alerts, statusFilter, searchQuery]);

  const selectedAlert =
    filteredAlerts.find((a) => a.id === selectedId) ??
    alerts.find((a) => a.id === selectedId) ??
    filteredAlerts[0] ??
    null;

  return (
    <div className="space-y-8">
      <section className="space-y-1.5">
        <h2 className="text-2xl font-semibold tracking-tight text-[#E8F1FA]">
          Security Alerts
        </h2>
        <p className="text-sm text-[#A4B8D3] max-w-2xl">
          Review simulated security alerts, acknowledge items under investigation, or mark them resolved. No files are automatically quarantined, modified, or deleted.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Open Alerts</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#F87171] tabular-nums">
            {counts.open}
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Acknowledged</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#FBBF24] tabular-nums">
            {counts.acknowledged}
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Resolved</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#34D399] tabular-nums">
            {counts.resolved}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#0E1628] p-1 border border-[#1E2E4A]"
          role="group"
          aria-label="Filter alerts by status"
        >
          {STATUS_TABS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-[#16223B] text-[#7DD3FC]'
                  : 'text-[#A4B8D3] hover:text-[#E8F1FA]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <label className="relative w-full md:w-72">
          <span className="sr-only">Search alerts</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#849BB8]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alert ID or title..."
            className="w-full rounded-lg border border-[#1E2E4A] bg-[#111A2E] py-2 pl-9 pr-3 text-sm text-[#E8F1FA] placeholder:text-[#849BB8] focus:border-[#22D3EE]"
          />
        </label>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-7 space-y-3">
          {filteredAlerts.length === 0 ? (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] px-6 py-12 text-center space-y-2">
              <p className="text-sm font-medium text-[#E8F1FA]">No alerts match this filter</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('All');
                  setSearchQuery('');
                }}
                className="text-xs font-medium text-[#7DD3FC] hover:underline"
              >
                Show all alerts
              </button>
            </div>
          ) : (
            filteredAlerts.map((alert) => {
              const isSelected = selectedAlert?.id === alert.id;
              return (
                <article
                  key={alert.id}
                  onClick={() => setSelectedId(alert.id)}
                  className={`cursor-pointer rounded-xl border p-5 transition-colors space-y-3 ${
                    isSelected
                      ? 'border-[#22D3EE]/70 bg-[#16223B]'
                      : 'border-[#1E2E4A] bg-[#111A2E] hover:border-[#293E63]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-[#849BB8]">
                      <span className="font-mono text-[#7DD3FC]">{alert.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{alert.eventId}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${getRiskTextClass(alert.severity)}`}>
                        {alert.severity}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Score {alert.score}</span>
                    </div>
                    <span className={`font-medium ${getAlertStatusClass(alert.status)}`}>
                      {alert.status}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[#E8F1FA]">
                      {alert.title}
                    </h3>
                    <p className="text-sm text-[#A4B8D3]">{alert.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="font-mono text-xs text-[#849BB8] tabular-nums">
                      Updated {formatShortTimestamp(alert.updatedAt)}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {alert.status === 'Open' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateAlertStatus(alert.id, 'Acknowledged');
                          }}
                          className="rounded-md border border-[#293E63] bg-[#0E1628] px-3 py-1.5 text-xs font-medium text-[#FBBF24] transition-colors hover:bg-[#111A2E]"
                        >
                          Acknowledge
                        </button>
                      )}
                      {alert.status !== 'Resolved' ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateAlertStatus(alert.id, 'Resolved');
                          }}
                          className="rounded-md border border-[#293E63] bg-[#0E1628] px-3 py-1.5 text-xs font-medium text-[#34D399] transition-colors hover:bg-[#111A2E]"
                        >
                          Resolve
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateAlertStatus(alert.id, 'Open');
                          }}
                          className="rounded-md border border-[#293E63] bg-[#0E1628] px-3 py-1.5 text-xs font-medium text-[#A4B8D3] transition-colors hover:text-[#E8F1FA]"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="xl:col-span-5">
          {!selectedAlert ? (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-8 text-center text-sm text-[#849BB8]">
              Select an alert to inspect response guidance.
            </div>
          ) : (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-6 space-y-5">
              <div className="space-y-1.5 border-b border-[#1E2E4A] pb-4">
                <p className="text-xs text-[#849BB8]">
                  <span className="font-mono text-[#7DD3FC]">{selectedAlert.id}</span> · Linked event{' '}
                  <span className="font-mono">{selectedAlert.eventId}</span>
                </p>
                <h3 className="text-base font-semibold text-[#E8F1FA]">
                  {selectedAlert.title}
                </h3>
                <p className="text-xs text-[#A4B8D3]">
                  Severity:{' '}
                  <span className={`font-medium ${getRiskTextClass(selectedAlert.severity)}`}>
                    {selectedAlert.severity}
                  </span>
                  {' · '}Status:{' '}
                  <span className={`font-medium ${getAlertStatusClass(selectedAlert.status)}`}>
                    {selectedAlert.status}
                  </span>
                  {' · '}Score:{' '}
                  <span className="font-mono tabular-nums text-[#E8F1FA]">
                    {selectedAlert.score}/100
                  </span>
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-[#E8F1FA]">
                  Recommended Manual Response Steps
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-sm leading-relaxed text-[#A4B8D3]">
                  {selectedAlert.recommendedSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-[#1E2E4A] pt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#849BB8]">
                  {selectedAlert.linkedIncidentId
                    ? `Linked to ${selectedAlert.linkedIncidentId}`
                    : 'Not yet escalated to an incident'}
                </span>
                <button
                  type="button"
                  disabled={Boolean(selectedAlert.linkedIncidentId)}
                  onClick={() => onEscalateToIncident(selectedAlert)}
                  className="rounded-lg bg-[#22D3EE] px-3.5 py-2 text-xs font-semibold text-[#080D1A] transition-colors hover:bg-[#7DD3FC] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {selectedAlert.linkedIncidentId ? 'Incident Linked' : 'Create Incident'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
