import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { FileActionType, RiskLevel, SecurityAlert, ThreatEvent } from '../types/rdrs';
import { evaluateEvent, getRiskBarClass, getRiskTextClass } from '../utils/detection';
import { formatShortTimestamp } from '../utils/export';

interface ThreatDetectionViewProps {
  events: ThreatEvent[];
  alerts: SecurityAlert[];
  initialSelectedEventId: string | null;
  onAddEvent: (event: ThreatEvent) => void;
  onCreateAlertFromEvent: (event: ThreatEvent) => void;
}

const RISK_FILTERS: Array<'All' | RiskLevel> = ['All', 'Critical', 'High', 'Medium', 'Low'];

const ACTION_OPTIONS: FileActionType[] = [
  'Read',
  'Write',
  'Rename',
  'Batch Modify',
  'Delete',
  'Archive',
  'Command',
];

export function ThreatDetectionView({
  events,
  alerts,
  initialSelectedEventId,
  onAddEvent,
  onCreateAlertFromEvent,
}: ThreatDetectionViewProps) {
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedEventId ?? events[0]?.id ?? null
  );
  const [showSimulator, setShowSimulator] = useState(false);

  // Custom event simulator state
  const [simFileName, setSimFileName] = useState('finance-backup.xlsx.locked');
  const [simDirectory, setSimDirectory] = useState('C:\\Users\\Demo\\Documents\\Lab');
  const [simExtension, setSimExtension] = useState('.locked');
  const [simAction, setSimAction] = useState<FileActionType>('Rename');
  const [simEntropy, setSimEntropy] = useState(7.85);
  const [simRate, setSimRate] = useState(95);
  const [simRansomNote, setSimRansomNote] = useState(false);
  const [simSuspiciousCmd, setSimSuspiciousCmd] = useState(false);
  const [simMassRename, setSimMassRename] = useState(true);

  const previewEvaluation = useMemo(() => {
    const now = new Date();
    const hour = `${String(now.getHours()).padStart(2, '0')}:00`;
    return evaluateEvent({
      id: 'PREVIEW',
      timestamp: now.toISOString(),
      timeBucket: hour,
      fileName: simFileName.trim() || 'sample-file.bin',
      directory: simDirectory.trim() || 'C:\\Users\\Demo\\SimLab',
      action: simAction,
      processLabel: 'simulator_input',
      extension: simExtension,
      entropy: simEntropy,
      filesPerMinute: simRate,
      containsRansomNoteName: simRansomNote,
      suspiciousCommandPattern: simSuspiciousCmd,
      massRenameDetected: simMassRename,
      summary: 'Custom event evaluated through the local RDRS rule-based scoring engine.',
    });
  }, [
    simFileName,
    simDirectory,
    simAction,
    simExtension,
    simEntropy,
    simRate,
    simRansomNote,
    simSuspiciousCmd,
    simMassRename,
  ]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      const matchesRisk = riskFilter === 'All' || ev.riskLevel === riskFilter;
      const matchesSearch =
        !q ||
        ev.id.toLowerCase().includes(q) ||
        ev.fileName.toLowerCase().includes(q) ||
        ev.directory.toLowerCase().includes(q) ||
        ev.primaryReason.toLowerCase().includes(q) ||
        ev.extension.toLowerCase().includes(q);
      return matchesRisk && matchesSearch;
    });
  }, [events, riskFilter, searchQuery]);

  const selectedEvent =
    filteredEvents.find((ev) => ev.id === selectedId) ??
    events.find((ev) => ev.id === selectedId) ??
    filteredEvents[0] ??
    null;

  const hasLinkedAlert = selectedEvent
    ? alerts.some((alert) => alert.eventId === selectedEvent.id)
    : false;

  const handleAddSimulatedEvent = () => {
    const nextNum = 1053 + events.length;
    const now = new Date();
    const hour = `${String(now.getHours()).padStart(2, '0')}:00`;
    const created = evaluateEvent({
      id: `EVT-${nextNum}`,
      timestamp: now.toISOString(),
      timeBucket: hour,
      fileName: simFileName.trim() || 'sample-file.bin',
      directory: simDirectory.trim() || 'C:\\Users\\Demo\\SimLab',
      action: simAction,
      processLabel: 'simulator_input',
      extension: simExtension,
      entropy: simEntropy,
      filesPerMinute: simRate,
      containsRansomNoteName: simRansomNote,
      suspiciousCommandPattern: simSuspiciousCmd,
      massRenameDetected: simMassRename,
      summary: 'User-simulated event added during classroom rule-engine demonstration.',
    });
    onAddEvent(created);
    setSelectedId(created.id);
    setRiskFilter('All');
    setSearchQuery('');
    setShowSimulator(false);
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold tracking-tight text-[#E8F1FA]">
            Rule-Based Threat Detection
          </h2>
          <p className="text-sm text-[#A4B8D3] max-w-2xl">
            Simulated file events scored from 0 to 100 using transparent, beginner-friendly detection rules. Select an event to see why it was flagged.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowSimulator((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#080D1A] transition-colors hover:bg-[#7DD3FC] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {showSimulator ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Close Simulator
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Simulate Event
            </>
          )}
        </button>
      </section>

      {showSimulator && (
        <section className="rounded-xl border border-[#293E63] bg-[#111A2E] p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1E2E4A] pb-4">
            <div>
              <h3 className="text-base font-semibold text-[#E8F1FA]">
                Interactive Event Rule Tester
              </h3>
              <p className="text-xs text-[#849BB8] mt-0.5">
                Adjust simulated attributes to see how the 0–100 threat score responds before adding it to the event log
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#849BB8]">Live Calculated Score</p>
              <p className={`font-mono text-2xl font-semibold tabular-nums ${getRiskTextClass(previewEvaluation.riskLevel)}`}>
                {previewEvaluation.score}/100 · {previewEvaluation.riskLevel}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1.5 text-xs text-[#A4B8D3]">
              <span>Filename</span>
              <input
                type="text"
                value={simFileName}
                onChange={(e) => setSimFileName(e.target.value)}
                className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] focus:border-[#22D3EE]"
              />
            </label>
            <label className="space-y-1.5 text-xs text-[#A4B8D3]">
              <span>Directory (simulated)</span>
              <input
                type="text"
                value={simDirectory}
                onChange={(e) => setSimDirectory(e.target.value)}
                className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] focus:border-[#22D3EE]"
              />
            </label>
            <label className="space-y-1.5 text-xs text-[#A4B8D3]">
              <span>Extension</span>
              <select
                value={simExtension}
                onChange={(e) => setSimExtension(e.target.value)}
                className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] focus:border-[#22D3EE]"
              >
                <option value=".txt">.txt (normal text)</option>
                <option value=".docx">.docx (document)</option>
                <option value=".zip">.zip (compressed archive)</option>
                <option value=".jpg">.jpg (compressed image)</option>
                <option value=".bin">.bin (binary data)</option>
                <option value=".locked">.locked (suspicious)</option>
                <option value=".encrypted">.encrypted (suspicious)</option>
                <option value=".enc">.enc (suspicious)</option>
              </select>
            </label>
            <label className="space-y-1.5 text-xs text-[#A4B8D3]">
              <span>Action Type</span>
              <select
                value={simAction}
                onChange={(e) => setSimAction(e.target.value as FileActionType)}
                className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] focus:border-[#22D3EE]"
              >
                {ACTION_OPTIONS.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="space-y-2 text-xs text-[#A4B8D3]">
              <div className="flex justify-between">
                <span>Shannon Entropy</span>
                <span className="font-mono text-[#7DD3FC] tabular-nums">
                  {simEntropy.toFixed(2)} bits/byte
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={0.05}
                value={simEntropy}
                onChange={(e) => setSimEntropy(Number(e.target.value))}
                className="w-full accent-[#22D3EE]"
              />
            </label>
            <label className="space-y-2 text-xs text-[#A4B8D3]">
              <div className="flex justify-between">
                <span>Files Modified per Minute</span>
                <span className="font-mono text-[#7DD3FC] tabular-nums">
                  {simRate} files/min
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={200}
                step={1}
                value={simRate}
                onChange={(e) => setSimRate(Number(e.target.value))}
                className="w-full accent-[#22D3EE]"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#A4B8D3]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={simMassRename}
                onChange={(e) => setSimMassRename(e.target.checked)}
                className="h-4 w-4 rounded accent-[#22D3EE]"
              />
              Mass rename pattern (+20)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={simRansomNote}
                onChange={(e) => setSimRansomNote(e.target.checked)}
                className="h-4 w-4 rounded accent-[#22D3EE]"
              />
              Ransom note filename (+30)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={simSuspiciousCmd}
                onChange={(e) => setSimSuspiciousCmd(e.target.checked)}
                className="h-4 w-4 rounded accent-[#22D3EE]"
              />
              Backup interference command (+25)
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1E2E4A] pt-4">
            <p className="text-xs text-[#849BB8]">
              {previewEvaluation.triggeredRules.length === 0
                ? 'No rules triggered — event looks normal.'
                : `Triggered rules: ${previewEvaluation.triggeredRules.map((r) => `${r.name} (+${r.points})`).join(', ')}`}
            </p>
            <button
              type="button"
              onClick={handleAddSimulatedEvent}
              className="rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#080D1A] transition-colors hover:bg-[#7DD3FC] whitespace-nowrap"
            >
              Add Event to Log
            </button>
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#0E1628] p-1 border border-[#1E2E4A]"
          role="group"
          aria-label="Filter events by risk level"
        >
          {RISK_FILTERS.map((level) => {
            const active = riskFilter === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => setRiskFilter(level)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#16223B] text-[#7DD3FC]'
                    : 'text-[#A4B8D3] hover:text-[#E8F1FA]'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>

        <label className="relative w-full md:w-72">
          <span className="sr-only">Search events</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#849BB8]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search filename, ID, or rule..."
            className="w-full rounded-lg border border-[#1E2E4A] bg-[#111A2E] py-2 pl-9 pr-3 text-sm text-[#E8F1FA] placeholder:text-[#849BB8] focus:border-[#22D3EE]"
          />
        </label>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-7 rounded-xl border border-[#1E2E4A] bg-[#111A2E] overflow-hidden">
          {filteredEvents.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <p className="text-sm font-medium text-[#E8F1FA]">No matching events found</p>
              <button
                type="button"
                onClick={() => {
                  setRiskFilter('All');
                  setSearchQuery('');
                }}
                className="text-xs font-medium text-[#7DD3FC] hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1E2E4A] text-xs font-medium text-[#849BB8]">
                    <th className="px-5 py-3">ID</th>
                    <th className="px-4 py-3">Filename</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Risk</th>
                    <th className="px-5 py-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2E4A]/70 text-sm">
                  {filteredEvents.map((ev) => {
                    const isSelected = selectedEvent?.id === ev.id;
                    return (
                      <tr
                        key={ev.id}
                        onClick={() => setSelectedId(ev.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#16223B]' : 'hover:bg-[#16223B]/60'
                        }`}
                      >
                        <td className="px-5 py-3 font-mono text-xs text-[#7DD3FC] whitespace-nowrap">
                          {ev.id}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#E8F1FA] max-w-[200px] truncate">
                            {ev.fileName}
                          </p>
                          <p className="text-xs text-[#849BB8] truncate max-w-[220px]">
                            {ev.primaryReason}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#A4B8D3] whitespace-nowrap">
                          {ev.action}
                        </td>
                        <td className={`px-4 py-3 text-xs font-medium whitespace-nowrap ${getRiskTextClass(ev.riskLevel)}`}>
                          {ev.riskLevel}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-sm font-medium text-[#E8F1FA] tabular-nums whitespace-nowrap">
                          {ev.score}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="xl:col-span-5">
          {!selectedEvent ? (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-8 text-center text-sm text-[#849BB8]">
              Select a simulated event to review its rule-based score breakdown.
            </div>
          ) : (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-[#1E2E4A] pb-4">
                <div className="min-w-0 space-y-1">
                  <p className="font-mono text-xs text-[#849BB8]">
                    {selectedEvent.id} · {formatShortTimestamp(selectedEvent.timestamp)}
                  </p>
                  <h3 className="text-base font-semibold text-[#E8F1FA] break-all">
                    {selectedEvent.fileName}
                  </h3>
                  <p className="text-xs text-[#A4B8D3]">{selectedEvent.summary}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-2xl font-semibold text-[#E8F1FA] tabular-nums">
                    {selectedEvent.score}
                    <span className="text-xs font-normal text-[#849BB8]">/100</span>
                  </p>
                  <p className={`text-xs font-semibold ${getRiskTextClass(selectedEvent.riskLevel)}`}>
                    {selectedEvent.riskLevel} risk
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#0E1628] border border-[#1E2E4A]">
                  <div
                    className={`h-full transition-all duration-200 ${getRiskBarClass(selectedEvent.riskLevel)}`}
                    style={{ width: `${selectedEvent.score}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[11px] text-[#849BB8]">
                  <span>0 Low</span>
                  <span>25 Med</span>
                  <span>50 High</span>
                  <span>75 Critical</span>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs border-b border-[#1E2E4A] pb-4">
                <div>
                  <dt className="text-[#849BB8]">Directory</dt>
                  <dd className="mt-0.5 font-mono text-[#E8F1FA] break-all">
                    {selectedEvent.directory}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#849BB8]">Process Label</dt>
                  <dd className="mt-0.5 font-mono text-[#E8F1FA] break-all">
                    {selectedEvent.processLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#849BB8]">Entropy</dt>
                  <dd className="mt-0.5 font-mono text-[#7DD3FC] tabular-nums">
                    {selectedEvent.entropy.toFixed(2)} bits/byte
                  </dd>
                </div>
                <div>
                  <dt className="text-[#849BB8]">Write Rate</dt>
                  <dd className="mt-0.5 font-mono text-[#E8F1FA] tabular-nums">
                    {selectedEvent.filesPerMinute} files/min
                  </dd>
                </div>
              </dl>

              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-[#E8F1FA]">
                  Why was this event scored {selectedEvent.score}?
                </h4>
                {selectedEvent.triggeredRules.length === 0 ? (
                  <p className="text-sm text-[#34D399]">
                    No suspicious rules matched. This activity resembles typical everyday file usage.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {selectedEvent.triggeredRules.map((rule) => (
                      <li
                        key={rule.id}
                        className="border-b border-[#1E2E4A]/70 pb-3 last:border-b-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm font-medium text-[#E8F1FA]">
                            {rule.name}
                          </span>
                          <span className="font-mono text-xs font-medium text-[#7DD3FC] tabular-nums">
                            +{rule.points} pts
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#A4B8D3]">
                          {rule.explanation}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2E4A]">
                <span className="text-xs text-[#849BB8]">
                  {hasLinkedAlert
                    ? 'An alert is already linked to this event.'
                    : 'Raise a reviewable alert in the Alerts queue.'}
                </span>
                <button
                  type="button"
                  disabled={hasLinkedAlert}
                  onClick={() => onCreateAlertFromEvent(selectedEvent)}
                  className="rounded-lg border border-[#293E63] bg-[#16223B] px-3.5 py-2 text-xs font-medium text-[#7DD3FC] transition-colors hover:bg-[#1E2E4A] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {hasLinkedAlert ? 'Alert Created' : 'Create Alert'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
