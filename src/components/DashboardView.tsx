import { ArrowRight } from 'lucide-react';
import type { NavView, RdrsState } from '../types/rdrs';
import { getRiskTextClass } from '../utils/detection';
import { formatShortTimestamp } from '../utils/export';
import { ActivityBarChart, RiskDonutChart, type RiskSlice, type TimeSeriesPoint } from './Charts';

interface DashboardViewProps {
  state: RdrsState;
  onNavigate: (view: NavView) => void;
  onInspectEvent: (eventId: string) => void;
}

export function DashboardView({
  state,
  onNavigate,
  onInspectEvent,
}: DashboardViewProps) {
  const totalEvents = state.events.length;
  const normalEvents = state.events.filter((e) => !e.isSuspicious).length;
  const suspiciousEvents = state.events.filter((e) => e.isSuspicious).length;
  const activeAlerts = state.alerts.filter((a) => a.status !== 'Resolved').length;
  const openAlerts = state.alerts.filter((a) => a.status === 'Open').length;

  // Group events into ordered time buckets for the bar chart
  const bucketMap = new Map<string, { normal: number; suspicious: number }>();
  state.events.forEach((ev) => {
    const existing = bucketMap.get(ev.timeBucket) ?? { normal: 0, suspicious: 0 };
    if (ev.isSuspicious) {
      existing.suspicious += 1;
    } else {
      existing.normal += 1;
    }
    bucketMap.set(ev.timeBucket, existing);
  });
  const activityData: TimeSeriesPoint[] = Array.from(bucketMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucket, counts]) => ({ bucket, ...counts }));

  const riskSlices: RiskSlice[] = [
    {
      level: 'Low',
      count: state.events.filter((e) => e.riskLevel === 'Low').length,
      color: '#34D399',
    },
    {
      level: 'Medium',
      count: state.events.filter((e) => e.riskLevel === 'Medium').length,
      color: '#FBBF24',
    },
    {
      level: 'High',
      count: state.events.filter((e) => e.riskLevel === 'High').length,
      color: '#FB923C',
    },
    {
      level: 'Critical',
      count: state.events.filter((e) => e.riskLevel === 'Critical').length,
      color: '#F87171',
    },
  ];

  const recentFlagged = state.events
    .filter((e) => e.isSuspicious)
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const summaryCards = [
    {
      label: 'Total File Events',
      value: totalEvents,
      detail: 'Simulated monitoring dataset',
      accentClass: 'text-[#E8F1FA]',
    },
    {
      label: 'Normal Activities',
      value: normalEvents,
      detail: `${totalEvents > 0 ? Math.round((normalEvents / totalEvents) * 100) : 0}% within baseline score`,
      accentClass: 'text-[#34D399]',
    },
    {
      label: 'Suspicious Activities',
      value: suspiciousEvents,
      detail: 'Score 25 or higher flagged',
      accentClass: 'text-[#FB923C]',
    },
    {
      label: 'Threat Alerts',
      value: activeAlerts,
      detail: `${openAlerts} open · ${state.alerts.length} total recorded`,
      accentClass: 'text-[#7DD3FC]',
    },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold tracking-tight text-[#E8F1FA]">
            Security Overview
          </h2>
          <p className="text-sm text-[#A4B8D3] max-w-2xl">
            Simulated demonstration metrics summarizing sample file events, rule-based detections, and active alerts. RDRS does not access your real filesystem or running processes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('analysis')}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#080D1A] transition-colors hover:bg-[#7DD3FC] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Analyze Local File
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      <section
        aria-label="Key security metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5 flex flex-col justify-between gap-3"
          >
            <p className="text-sm text-[#A4B8D3]">{card.label}</p>
            <div className="space-y-1">
              <p className={`font-mono text-3xl font-semibold tabular-nums ${card.accentClass}`}>
                {card.value}
              </p>
              <p className="text-xs text-[#849BB8] tabular-nums">{card.detail}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-7 rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#E8F1FA]">
                Simulated Event Activity
              </h3>
              <p className="text-xs text-[#849BB8] mt-0.5">
                Hourly count of baseline versus flagged demonstration events
              </p>
            </div>
          </div>
          <ActivityBarChart data={activityData} />
        </div>

        <div className="xl:col-span-5 rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-6 flex flex-col gap-5">
          <div>
            <h3 className="text-base font-semibold text-[#E8F1FA]">
              Risk Level Breakdown
            </h3>
            <p className="text-xs text-[#849BB8] mt-0.5">
              Classification from the 0–100 rule-based detection score
            </p>
          </div>
          <div className="flex-1 flex items-center">
            <div className="w-full">
              <RiskDonutChart slices={riskSlices} />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#1E2E4A] bg-[#111A2E]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2E4A] px-6 py-4">
          <div>
            <h3 className="text-base font-semibold text-[#E8F1FA]">
              Highest-Scoring Flagged Events
            </h3>
            <p className="text-xs text-[#849BB8] mt-0.5">
              Select any row to inspect the triggered detection rules
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('detection')}
            className="text-xs font-medium text-[#7DD3FC] hover:text-[#22D3EE] transition-colors whitespace-nowrap"
          >
            View all events
          </button>
        </div>

        {recentFlagged.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2">
            <p className="text-sm text-[#A4B8D3]">No suspicious events currently flagged.</p>
            <button
              type="button"
              onClick={() => onNavigate('detection')}
              className="text-xs font-medium text-[#7DD3FC] hover:underline"
            >
              Simulate an event in Threat Detection
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1E2E4A] text-xs font-medium text-[#849BB8]">
                  <th className="px-6 py-3">Event ID</th>
                  <th className="px-4 py-3">Filename</th>
                  <th className="px-4 py-3">Primary Reason</th>
                  <th className="px-4 py-3">Risk</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-6 py-3 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2E4A]/70 text-sm">
                {recentFlagged.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => onInspectEvent(ev.id)}
                    className="cursor-pointer transition-colors hover:bg-[#16223B]/70"
                  >
                    <td className="px-6 py-3 font-mono text-xs text-[#7DD3FC] whitespace-nowrap">
                      {ev.id}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#E8F1FA] max-w-[220px] truncate">
                      {ev.fileName}
                    </td>
                    <td className="px-4 py-3 text-[#A4B8D3]">{ev.primaryReason}</td>
                    <td className={`px-4 py-3 font-medium whitespace-nowrap ${getRiskTextClass(ev.riskLevel)}`}>
                      {ev.riskLevel}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#E8F1FA] tabular-nums">
                      {ev.score}/100
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs text-[#849BB8] tabular-nums whitespace-nowrap">
                      {formatShortTimestamp(ev.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
