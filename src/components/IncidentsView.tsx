import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { IncidentRecord, IncidentStatus, RiskLevel } from '../types/rdrs';
import { getRiskTextClass } from '../utils/detection';
import { formatShortTimestamp } from '../utils/export';

interface IncidentsViewProps {
  incidents: IncidentRecord[];
  onUpdateIncidentStatus: (incidentId: string, status: IncidentStatus) => void;
  onAddIncidentNote: (incidentId: string, message: string) => void;
  onCreateIncident: (payload: {
    title: string;
    description: string;
    severity: RiskLevel;
    owner: string;
  }) => void;
}

const STATUS_FILTERS: Array<'All' | IncidentStatus> = [
  'All',
  'Open',
  'Investigating',
  'Contained',
  'Resolved',
];

const STATUS_OPTIONS: IncidentStatus[] = ['Open', 'Investigating', 'Contained', 'Resolved'];
const SEVERITY_OPTIONS: RiskLevel[] = ['Low', 'Medium', 'High', 'Critical'];

function getIncidentStatusClass(status: IncidentStatus): string {
  switch (status) {
    case 'Open':
      return 'text-[#F87171]';
    case 'Investigating':
      return 'text-[#FBBF24]';
    case 'Contained':
      return 'text-[#7DD3FC]';
    case 'Resolved':
      return 'text-[#34D399]';
  }
}

export function IncidentsView({
  incidents,
  onUpdateIncidentStatus,
  onAddIncidentNote,
  onCreateIncident,
}: IncidentsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | IncidentStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(incidents[0]?.id ?? null);
  const [noteInput, setNoteInput] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSeverity, setNewSeverity] = useState<RiskLevel>('Medium');
  const [newOwner, setNewOwner] = useState('Student Analyst');
  const [formError, setFormError] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      open: incidents.filter((i) => i.status === 'Open').length,
      investigating: incidents.filter((i) => i.status === 'Investigating').length,
      contained: incidents.filter((i) => i.status === 'Contained').length,
      resolved: incidents.filter((i) => i.status === 'Resolved').length,
    }),
    [incidents]
  );

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incidents.filter((inc) => {
      const matchesStatus = statusFilter === 'All' || inc.status === statusFilter;
      const matchesSearch =
        !q ||
        inc.id.toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        inc.description.toLowerCase().includes(q) ||
        inc.owner.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [incidents, statusFilter, searchQuery]);

  const selectedIncident =
    filteredIncidents.find((i) => i.id === selectedId) ??
    incidents.find((i) => i.id === selectedId) ??
    filteredIncidents[0] ??
    null;

  const handleSubmitNote = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !noteInput.trim()) return;
    onAddIncidentNote(selectedIncident.id, noteInput.trim());
    setNoteInput('');
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) {
      setFormError('Please enter both a title and description for the simulated incident.');
      return;
    }
    setFormError(null);
    onCreateIncident({
      title: newTitle.trim(),
      description: newDesc.trim(),
      severity: newSeverity,
      owner: newOwner.trim() || 'Student Analyst',
    });
    setNewTitle('');
    setNewDesc('');
    setNewSeverity('Medium');
    setShowCreateForm(false);
    setStatusFilter('All');
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold tracking-tight text-[#E8F1FA]">
            Incident Management
          </h2>
          <p className="text-sm text-[#A4B8D3] max-w-2xl">
            Track simulated ransomware response incidents from initial triage through containment and resolution.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#080D1A] transition-colors hover:bg-[#7DD3FC] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {showCreateForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Cancel
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Incident
            </>
          )}
        </button>
      </section>

      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl border border-[#293E63] bg-[#111A2E] p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-[#E8F1FA]">
            Log Simulated Incident
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="md:col-span-2 space-y-1.5 text-xs text-[#A4B8D3]">
              <span>Title</span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Lab workstation ransomware drill"
                className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] focus:border-[#22D3EE]"
              />
            </label>
            <label className="space-y-1.5 text-xs text-[#A4B8D3]">
              <span>Severity</span>
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value as RiskLevel)}
                className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] focus:border-[#22D3EE]"
              >
                {SEVERITY_OPTIONS.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="md:col-span-2 space-y-1.5 text-xs text-[#A4B8D3]">
              <span>Description</span>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Summarize the simulated scenario, affected folder, and initial observations."
                className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] focus:border-[#22D3EE]"
              />
            </label>
            <label className="space-y-1.5 text-xs text-[#A4B8D3]">
              <span>Assigned Owner</span>
              <input
                type="text"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] focus:border-[#22D3EE]"
              />
            </label>
          </div>

          {formError && (
            <p className="text-xs text-[#F87171]" role="alert">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-[#1E2E4A] px-4 py-2 text-xs font-medium text-[#A4B8D3] hover:text-[#E8F1FA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080D1A] hover:bg-[#7DD3FC]"
            >
              Save Incident
            </button>
          </div>
        </form>
      )}

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Open</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#F87171] tabular-nums">
            {counts.open}
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Investigating</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#FBBF24] tabular-nums">
            {counts.investigating}
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Contained</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#7DD3FC] tabular-nums">
            {counts.contained}
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Resolved</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#34D399] tabular-nums">
            {counts.resolved}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#0E1628] p-1 border border-[#1E2E4A]"
          role="group"
          aria-label="Filter incidents by status"
        >
          {STATUS_FILTERS.map((status) => (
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
          <span className="sr-only">Search incidents</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#849BB8]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search incident ID or description..."
            className="w-full rounded-lg border border-[#1E2E4A] bg-[#111A2E] py-2 pl-9 pr-3 text-sm text-[#E8F1FA] placeholder:text-[#849BB8] focus:border-[#22D3EE]"
          />
        </label>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-7 rounded-xl border border-[#1E2E4A] bg-[#111A2E] overflow-hidden">
          {filteredIncidents.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <p className="text-sm font-medium text-[#E8F1FA]">No incidents match this filter</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('All');
                  setSearchQuery('');
                }}
                className="text-xs font-medium text-[#7DD3FC] hover:underline"
              >
                Show all incidents
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1E2E4A] text-xs font-medium text-[#849BB8]">
                    <th className="px-5 py-3">ID</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2E4A]/70 text-sm">
                  {filteredIncidents.map((inc) => {
                    const isSelected = selectedIncident?.id === inc.id;
                    return (
                      <tr
                        key={inc.id}
                        onClick={() => setSelectedId(inc.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#16223B]' : 'hover:bg-[#16223B]/60'
                        }`}
                      >
                        <td className="px-5 py-3.5 font-mono text-xs text-[#7DD3FC] whitespace-nowrap align-top">
                          {inc.id}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-medium text-[#E8F1FA]">{inc.title}</p>
                          <p className="mt-0.5 text-xs text-[#849BB8] line-clamp-2">
                            {inc.description}
                          </p>
                        </td>
                        <td className={`px-4 py-3.5 text-xs font-medium whitespace-nowrap align-top ${getRiskTextClass(inc.severity)}`}>
                          {inc.severity}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap align-top">
                          <select
                            aria-label={`Update status for ${inc.id}`}
                            value={inc.status}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              onUpdateIncidentStatus(inc.id, e.target.value as IncidentStatus)
                            }
                            className={`rounded-md border border-[#293E63] bg-[#0B1120] px-2.5 py-1.5 text-xs font-medium focus:border-[#22D3EE] ${getIncidentStatusClass(inc.status)}`}
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st} className="text-[#E8F1FA]">
                                {st}
                              </option>
                            ))}
                          </select>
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
          {!selectedIncident ? (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-8 text-center text-sm text-[#849BB8]">
              Select an incident to view details and response notes.
            </div>
          ) : (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-6 space-y-5">
              <div className="space-y-1.5 border-b border-[#1E2E4A] pb-4">
                <p className="text-xs text-[#849BB8]">
                  <span className="font-mono text-[#7DD3FC]">{selectedIncident.id}</span>
                  {' · '}Owner: {selectedIncident.owner}
                  {selectedIncident.relatedAlertId ? ` · From ${selectedIncident.relatedAlertId}` : ''}
                </p>
                <h3 className="text-base font-semibold text-[#E8F1FA]">
                  {selectedIncident.title}
                </h3>
                <p className="text-sm text-[#A4B8D3]">{selectedIncident.description}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[#849BB8]">Severity: </span>
                  <span className={`font-medium ${getRiskTextClass(selectedIncident.severity)}`}>
                    {selectedIncident.severity}
                  </span>
                </div>
                <div>
                  <span className="text-[#849BB8]">Updated: </span>
                  <span className="font-mono text-[#A4B8D3] tabular-nums">
                    {formatShortTimestamp(selectedIncident.updatedAt)}
                  </span>
                </div>
              </div>

              <div className="space-y-3 border-t border-[#1E2E4A] pt-4">
                <h4 className="text-sm font-semibold text-[#E8F1FA]">Activity Log</h4>
                <ul className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {selectedIncident.notes.map((entry, idx) => (
                    <li
                      key={`${entry.timestamp}-${idx}`}
                      className="border-b border-[#1E2E4A]/70 pb-2.5 last:border-b-0 last:pb-0 text-xs"
                    >
                      <p className="font-mono text-[#849BB8] tabular-nums">
                        {formatShortTimestamp(entry.timestamp)}
                      </p>
                      <p className="mt-1 text-sm text-[#A4B8D3]">{entry.message}</p>
                    </li>
                  ))}
                </ul>

                <form onSubmit={handleSubmitNote} className="space-y-2 pt-2">
                  <label className="sr-only" htmlFor="incident-note-input">
                    Add response note
                  </label>
                  <input
                    id="incident-note-input"
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add a brief response note..."
                    className="w-full rounded-lg border border-[#1E2E4A] bg-[#0B1120] px-3 py-2 text-sm text-[#E8F1FA] placeholder:text-[#849BB8] focus:border-[#22D3EE]"
                  />
                  <button
                    type="submit"
                    disabled={!noteInput.trim()}
                    className="rounded-lg border border-[#293E63] bg-[#16223B] px-3.5 py-1.5 text-xs font-medium text-[#7DD3FC] hover:bg-[#1E2E4A] disabled:opacity-50"
                  >
                    Add Note
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
