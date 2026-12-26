import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Trash2, Upload } from 'lucide-react';
import type { FileAnalysisResult } from '../types/rdrs';
import { getRiskBarClass, getRiskTextClass } from '../utils/detection';
import {
  analyzeBrowserFile,
  formatBytes,
  generateSampleAnalysis,
  type SamplePresetId,
} from '../utils/entropy';
import { formatShortTimestamp } from '../utils/export';
import { ByteDistributionChart } from './Charts';

interface FileAnalysisViewProps {
  analyses: FileAnalysisResult[];
  onAddAnalysis: (result: FileAnalysisResult) => void;
  onDeleteAnalysis: (id: string) => void;
}

const ENTROPY_BANDS = [
  { range: '0.0 – 4.0', label: 'Repetitive text & logs', color: 'text-[#34D399]' },
  { range: '4.0 – 6.0', label: 'Prose, CSV, source code', color: 'text-[#7DD3FC]' },
  { range: '6.0 – 7.5', label: 'Binaries & mixed data', color: 'text-[#FBBF24]' },
  { range: '7.5 – 8.0', label: 'Compressed or encrypted', color: 'text-[#FB923C]' },
];

export function FileAnalysisView({
  analyses,
  onAddAnalysis,
  onDeleteAnalysis,
}: FileAnalysisViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(analyses[0]?.id ?? null);
  const [isDragging, setIsDragging] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeResult =
    analyses.find((item) => item.id === selectedId) ?? analyses[0] ?? null;

  const processFile = async (file: File) => {
    setErrorMessage(null);
    setIsReading(true);
    try {
      const result = await analyzeBrowserFile(file);
      onAddAnalysis(result);
      setSelectedId(result.id);
    } catch {
      setErrorMessage(
        'Could not read this file in the browser. Please try a smaller or standard local file.'
      );
    } finally {
      setIsReading(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleRunSample = (preset: SamplePresetId) => {
    setErrorMessage(null);
    const result = generateSampleAnalysis(preset);
    onAddAnalysis(result);
    setSelectedId(result.id);
  };

  const entropyPercent = activeResult ? Math.min(100, (activeResult.entropy / 8) * 100) : 0;

  return (
    <div className="space-y-8">
      <section className="space-y-1.5">
        <h2 className="text-2xl font-semibold tracking-tight text-[#E8F1FA]">
          Local File Analysis
        </h2>
        <p className="text-sm text-[#A4B8D3] max-w-2xl">
          Inspect file metadata and compute Shannon entropy directly in your browser. Files are read in memory only and are never uploaded, executed, modified, or deleted.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        <div className="xl:col-span-5 space-y-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border border-dashed p-8 text-center transition-colors ${
              isDragging
                ? 'border-[#22D3EE] bg-[#16223B]'
                : 'border-[#293E63] bg-[#111A2E]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Choose a local file to analyze"
            />
            <Upload
              className="mx-auto h-8 w-8 text-[#7DD3FC]"
              aria-hidden="true"
            />
            <h3 className="mt-4 text-base font-semibold text-[#E8F1FA]">
              Select a file to inspect
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#849BB8]">
              Drag and drop any local file here, or browse from your device. Files over 5 MB sample the first 5 MB for fast, safe calculation.
            </p>
            <button
              type="button"
              disabled={isReading}
              onClick={() => fileInputRef.current?.click()}
              className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#080D1A] transition-colors hover:bg-[#7DD3FC] disabled:opacity-60"
            >
              {isReading ? 'Analyzing...' : 'Select File'}
            </button>
            {errorMessage && (
              <p className="mt-3 text-xs text-[#F87171]" role="alert">
                {errorMessage}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-[#E8F1FA]">
                Built-in Sample Files
              </h3>
              <p className="text-xs text-[#849BB8] mt-0.5">
                Compare low, medium, and high entropy instantly using synthetic bytes
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => handleRunSample('plaintext')}
                className="flex items-center justify-between rounded-lg border border-[#1E2E4A] bg-[#0E1628] px-3.5 py-2.5 text-left text-xs transition-colors hover:border-[#293E63] hover:bg-[#16223B]"
              >
                <span className="font-medium text-[#E8F1FA]">project-notes-sample.txt</span>
                <span className="text-[#34D399]">Low entropy</span>
              </button>
              <button
                type="button"
                onClick={() => handleRunSample('source-csv')}
                className="flex items-center justify-between rounded-lg border border-[#1E2E4A] bg-[#0E1628] px-3.5 py-2.5 text-left text-xs transition-colors hover:border-[#293E63] hover:bg-[#16223B]"
              >
                <span className="font-medium text-[#E8F1FA]">audit-export-sample.csv</span>
                <span className="text-[#7DD3FC]">Structured text</span>
              </button>
              <button
                type="button"
                onClick={() => handleRunSample('simulated-encrypted')}
                className="flex items-center justify-between rounded-lg border border-[#1E2E4A] bg-[#0E1628] px-3.5 py-2.5 text-left text-xs transition-colors hover:border-[#293E63] hover:bg-[#16223B]"
              >
                <span className="font-medium text-[#E8F1FA]">demo-encrypted-blob.locked</span>
                <span className="text-[#F87171]">High entropy</span>
              </button>
            </div>
          </div>
        </div>

        <div className="xl:col-span-7">
          {!activeResult ? (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#E8F1FA]">No file selected yet</p>
              <p className="text-xs text-[#849BB8]">
                Upload a local file or run one of the synthetic samples to inspect Shannon entropy.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#1E2E4A] bg-[#111A2E] p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1E2E4A] pb-5">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-[#849BB8]">
                    {activeResult.id} · {activeResult.source} · {formatShortTimestamp(activeResult.analyzedAt)}
                  </p>
                  <h3 className="text-lg font-semibold text-[#E8F1FA] break-all">
                    {activeResult.fileName}
                  </h3>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-[#849BB8]">Entropy Indicator</p>
                  <p className={`text-sm font-semibold ${getRiskTextClass(activeResult.riskLevel)}`}>
                    {activeResult.riskLevel} risk
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="border-b border-[#1E2E4A]/70 pb-3 sm:border-b-0 sm:pb-0">
                  <dt className="text-xs text-[#849BB8]">File Size</dt>
                  <dd className="mt-1 font-mono text-sm font-medium text-[#E8F1FA] tabular-nums">
                    {formatBytes(activeResult.fileSizeBytes)}
                  </dd>
                  {activeResult.isTruncatedSample && (
                    <dd className="mt-0.5 text-xs text-[#FBBF24]">
                      Sampled first {formatBytes(activeResult.sampledBytes)}
                    </dd>
                  )}
                </div>
                <div className="border-b border-[#1E2E4A]/70 pb-3 sm:border-b-0 sm:pb-0">
                  <dt className="text-xs text-[#849BB8]">File Type</dt>
                  <dd className="mt-1 text-sm font-medium text-[#E8F1FA] break-all">
                    {activeResult.fileType}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#849BB8]">Shannon Entropy</dt>
                  <dd className="mt-1 font-mono text-xl font-semibold text-[#7DD3FC] tabular-nums">
                    {activeResult.entropy.toFixed(3)}{' '}
                    <span className="text-xs font-normal text-[#849BB8]">bits/byte</span>
                  </dd>
                </div>
              </dl>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#A4B8D3]">
                  <span>Entropy Scale (0.000 = predictable, 8.000 = random)</span>
                  <span className="font-mono tabular-nums">{entropyPercent.toFixed(0)}% of max</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0E1628] border border-[#1E2E4A]">
                  <div
                    className={`h-full transition-all duration-200 ${getRiskBarClass(activeResult.riskLevel)}`}
                    style={{ width: `${entropyPercent}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 pt-1">
                  {ENTROPY_BANDS.map((band) => (
                    <div key={band.range} className="text-xs">
                      <p className={`font-mono font-medium tabular-nums ${band.color}`}>
                        {band.range}
                      </p>
                      <p className="text-[#849BB8]">{band.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#1E2E4A] pt-5 space-y-2">
                <h4 className="text-sm font-semibold text-[#E8F1FA]">
                  Byte Value Distribution
                </h4>
                <ByteDistributionChart buckets={activeResult.byteBuckets} />
              </div>

              <div className="border-t border-[#1E2E4A] pt-5 space-y-2">
                <p className="text-xs font-medium text-[#7DD3FC]">
                  Educational Explanation · {activeResult.categoryLabel}
                </p>
                <h4 className="text-sm font-semibold text-[#E8F1FA]">
                  {activeResult.summaryTitle}
                </h4>
                <p className="text-sm leading-relaxed text-[#A4B8D3]">
                  {activeResult.educationalExplanation}
                </p>
                <p className="text-xs leading-relaxed text-[#849BB8] pt-1">
                  {activeResult.caveat}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-[#1E2E4A] bg-[#111A2E]">
        <div className="border-b border-[#1E2E4A] px-6 py-4">
          <h3 className="text-base font-semibold text-[#E8F1FA]">
            Recent Analysis History
          </h3>
          <p className="text-xs text-[#849BB8] mt-0.5">
            Stored locally in this browser for your current session and included in downloadable reports
          </p>
        </div>
        {analyses.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-[#849BB8]">
            No analyzed files recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1E2E4A] text-xs font-medium text-[#849BB8]">
                  <th className="px-6 py-3">Filename</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3 text-right">Size</th>
                  <th className="px-4 py-3 text-right">Entropy</th>
                  <th className="px-4 py-3">Indicator</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2E4A]/70 text-sm">
                {analyses.map((item) => {
                  const isSelected = activeResult?.id === item.id;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#16223B]' : 'hover:bg-[#16223B]/60'
                      }`}
                    >
                      <td className="px-6 py-3 font-medium text-[#E8F1FA] max-w-[240px] truncate">
                        {item.fileName}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#A4B8D3] whitespace-nowrap">
                        {item.source}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#A4B8D3] tabular-nums whitespace-nowrap">
                        {formatBytes(item.fileSizeBytes)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#7DD3FC] tabular-nums whitespace-nowrap">
                        {item.entropy.toFixed(3)}
                      </td>
                      <td className={`px-4 py-3 text-xs font-medium whitespace-nowrap ${getRiskTextClass(item.riskLevel)}`}>
                        {item.riskLevel}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteAnalysis(item.id);
                          }}
                          className="inline-flex items-center justify-center rounded-md p-1.5 text-[#849BB8] transition-colors hover:bg-[#0E1628] hover:text-[#F87171]"
                          aria-label={`Remove ${item.fileName} from history`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
