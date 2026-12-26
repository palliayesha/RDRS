import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { RdrsState } from '../types/rdrs';
import {
  buildCsvReport,
  buildJsonReport,
  triggerBrowserDownload,
  type ReportScope,
} from '../utils/export';

interface ReportsViewProps {
  state: RdrsState;
}

const SCOPES: Array<{ id: ReportScope; label: string; description: string }> = [
  { id: 'full', label: 'Full Report', description: 'Events, alerts, incidents & analyses' },
  { id: 'events', label: 'Threat Events', description: 'Scores, rules & simulated metadata' },
  { id: 'alerts', label: 'Alerts', description: 'Alert severity, status & timestamps' },
  { id: 'incidents', label: 'Incidents', description: 'Incident IDs, owners & current status' },
  { id: 'analyses', label: 'File Analyses', description: 'Shannon entropy & file metadata' },
];

export function ReportsView({ state }: ReportsViewProps) {
  const [scope, setScope] = useState<ReportScope>('full');
  const [previewFormat, setPreviewFormat] = useState<'json' | 'csv'>('json');
  const [copied, setCopied] = useState(false);
  const [lastDownload, setLastDownload] = useState<string | null>(null);

  const jsonOutput = useMemo(() => buildJsonReport(state, scope), [state, scope]);
  const csvOutput = useMemo(() => buildCsvReport(state, scope), [state, scope]);

  const activePreview = previewFormat === 'json' ? jsonOutput : csvOutput;
  const dateStamp = new Date().toISOString().slice(0, 10);

  const handleDownloadJson = () => {
    const filename = `rdrs-${scope}-report-${dateStamp}.json`;
    triggerBrowserDownload(jsonOutput, filename, 'application/json;charset=utf-8');
    setLastDownload(`Downloaded ${filename}`);
  };

  const handleDownloadCsv = () => {
    const filename = `rdrs-${scope}-report-${dateStamp}.csv`;
    triggerBrowserDownload(csvOutput, filename, 'text/csv;charset=utf-8');
    setLastDownload(`Downloaded ${filename}`);
  };

  const handleCopyPreview = async () => {
    try {
      await navigator.clipboard.writeText(activePreview);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-1.5">
        <h2 className="text-2xl font-semibold tracking-tight text-[#E8F1FA]">
          Reports &amp; Data Export
        </h2>
        <p className="text-sm text-[#A4B8D3] max-w-2xl">
          Generate downloadable JSON and CSV reports directly in your browser using current local session data. No server requests are made.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">File Events</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#E8F1FA] tabular-nums">
            {state.events.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Security Alerts</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#7DD3FC] tabular-nums">
            {state.alerts.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Incidents</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#FBBF24] tabular-nums">
            {state.incidents.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5">
          <p className="text-sm text-[#A4B8D3]">Analyzed Files</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#34D399] tabular-nums">
            {state.analyses.length}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-6 space-y-6">
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-[#E8F1FA]">
            1. Choose report scope
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SCOPES.map((item) => {
              const active = scope === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScope(item.id)}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-[#22D3EE] bg-[#16223B]'
                      : 'border-[#1E2E4A] bg-[#0E1628] hover:border-[#293E63]'
                  }`}
                >
                  <p className={`text-sm font-medium ${active ? 'text-[#7DD3FC]' : 'text-[#E8F1FA]'}`}>
                    {item.label}
                  </p>
                  <p className="mt-1 text-xs text-[#849BB8]">{item.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1E2E4A] pt-5">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#E8F1FA]">
              2. Download report
            </h3>
            <p className="text-xs text-[#849BB8]">
              {lastDownload ?? 'Files are generated locally and clearly marked as simulated data.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#080D1A] transition-colors hover:bg-[#7DD3FC] whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download JSON
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-[#293E63] bg-[#16223B] px-4 py-2 text-sm font-semibold text-[#E8F1FA] transition-colors hover:bg-[#1E2E4A] whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download CSV
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2E4A] px-6 py-4">
          <div
            className="inline-flex items-center gap-1 rounded-lg bg-[#0E1628] p-1 border border-[#1E2E4A]"
            role="group"
            aria-label="Choose preview format"
          >
            <button
              type="button"
              onClick={() => setPreviewFormat('json')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                previewFormat === 'json'
                  ? 'bg-[#16223B] text-[#7DD3FC]'
                  : 'text-[#A4B8D3] hover:text-[#E8F1FA]'
              }`}
            >
              JSON Preview
            </button>
            <button
              type="button"
              onClick={() => setPreviewFormat('csv')}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                previewFormat === 'csv'
                  ? 'bg-[#16223B] text-[#7DD3FC]'
                  : 'text-[#A4B8D3] hover:text-[#E8F1FA]'
              }`}
            >
              CSV Preview
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyPreview()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#1E2E4A] bg-[#0E1628] px-3 py-1.5 text-xs font-medium text-[#A4B8D3] hover:border-[#293E63] hover:text-[#E8F1FA] whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Preview
              </>
            )}
          </button>
        </div>

        <pre className="max-h-96 overflow-auto bg-[#080D1A] p-5 font-mono text-xs leading-relaxed text-[#A4B8D3]">
          {activePreview}
        </pre>
      </section>
    </div>
  );
}
