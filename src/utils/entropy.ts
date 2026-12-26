import type { FileAnalysisResult, RiskLevel } from '../types/rdrs';

const MAX_SAMPLE_BYTES = 5 * 1024 * 1024; // 5 MB read cap to keep browser responsive

const COMPRESSED_EXTENSIONS = new Set([
  '.zip',
  '.gz',
  '.tgz',
  '.tar',
  '.7z',
  '.rar',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.avif',
  '.mp4',
  '.webm',
  '.mov',
  '.mp3',
  '.aac',
  '.ogg',
  '.pdf',
  '.docx',
  '.xlsx',
  '.pptx',
  '.woff',
  '.woff2',
]);

const SUSPICIOUS_EXTENSIONS = new Set([
  '.locked',
  '.enc',
  '.encrypted',
  '.crypt',
  '.crypto',
  '.crypted',
  '.lockbit',
  '.ryuk',
  '.rnsm',
]);

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, index);
  return `${value >= 100 || index === 0 ? value.toFixed(0) : value.toFixed(2)} ${units[index]}`;
}

export function extractExtension(fileName: string): string {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === fileName.length - 1) return '';
  return fileName.slice(lastDot).toLowerCase();
}

export function calculateShannonEntropy(bytes: Uint8Array): {
  entropy: number;
  byteBuckets: number[];
} {
  const byteBuckets = new Array<number>(16).fill(0);
  if (bytes.length === 0) {
    return { entropy: 0, byteBuckets };
  }

  const freq = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i++) {
    const val = bytes[i];
    freq[val]++;
    byteBuckets[val >> 4]++;
  }

  let entropy = 0;
  const total = bytes.length;
  for (let i = 0; i < 256; i++) {
    if (freq[i] === 0) continue;
    const p = freq[i] / total;
    entropy -= p * Math.log2(p);
  }

  const normalizedBuckets = byteBuckets.map((count) =>
    Number(((count / total) * 100).toFixed(2))
  );

  return {
    entropy: Math.min(8, Math.max(0, entropy)),
    byteBuckets: normalizedBuckets,
  };
}

function buildEducationalInterpretation(
  fileName: string,
  extension: string,
  entropy: number,
  totalBytes: number
): {
  categoryLabel: string;
  riskLevel: RiskLevel;
  summaryTitle: string;
  educationalExplanation: string;
  caveat: string;
} {
  if (totalBytes === 0) {
    return {
      categoryLabel: 'Empty file',
      riskLevel: 'Low',
      summaryTitle: 'Zero bytes analyzed — no randomness present',
      educationalExplanation:
        'An empty file contains no byte symbols to measure, so its Shannon entropy is exactly 0.000 bits/byte. In cybersecurity labs, entropy measurement is only meaningful when a file holds actual content.',
      caveat:
        'Empty placeholder files are harmless on their own, though unusually empty logs can occasionally indicate truncation.',
    };
  }

  const isSuspiciousExt = SUSPICIOUS_EXTENSIONS.has(extension);
  const isCompressedExt = COMPRESSED_EXTENSIONS.has(extension);

  if (entropy >= 7.5) {
    if (isSuspiciousExt) {
      return {
        categoryLabel: 'Encrypted-like data with flagged extension',
        riskLevel: 'Critical',
        summaryTitle: 'Very high randomness combined with a suspicious extension',
        educationalExplanation: `This file scores ${entropy.toFixed(3)} bits/byte, very close to the theoretical maximum of 8.000 for perfectly uniform random bytes. When combined with "${extension}", this pattern strongly resembles encrypted ransomware output.`,
        caveat:
          'Reminder: RDRS analyzes bytes locally in your browser without modifying, executing, or quarantining the file. Verify the file source before trusting it.',
      };
    }
    if (isCompressedExt) {
      return {
        categoryLabel: 'Expected compressed or media format',
        riskLevel: 'Medium',
        summaryTitle: 'High entropy is normal for this file type',
        educationalExplanation: `This file measures ${entropy.toFixed(3)} bits/byte because compressed formats like "${extension}" remove repeating patterns to save disk space. That makes their bytes look mathematically random even though the file is completely benign.`,
        caveat:
          'Important lesson: High Shannon entropy alone does NOT mean a file is ransomware. Analysts always combine entropy with file extensions, write speed, and process behavior.',
      };
    }
    return {
      categoryLabel: 'High randomness / Encrypted-like',
      riskLevel: 'High',
      summaryTitle: 'Unusually uniform byte distribution detected',
      educationalExplanation: `This file reached ${entropy.toFixed(3)} bits/byte, close to the 8.000 ceiling. Plain text, logs, and source code rarely exceed 5.5 bits/byte because some characters appear much more often than others. Values above 7.5 suggest strong compression, packed binaries, or encryption.`,
      caveat:
        'Before assuming malware, check whether the file is actually a password-protected archive, encrypted backup, or renamed media asset.',
    };
  }

  if (entropy >= 6.0) {
    return {
      categoryLabel: 'Dense binary or mixed content',
      riskLevel: isSuspiciousExt ? 'High' : 'Low',
      summaryTitle: 'Moderately high entropy — typical of compiled or mixed data',
      educationalExplanation: `At ${entropy.toFixed(3)} bits/byte, this file uses a fairly wide spread of byte values. Executable programs, fonts, spreadsheets, and serialized binary assets frequently land in the 6.0–7.4 range.`,
      caveat:
        'Combine entropy with behavioral indicators (like mass renaming or unexpected extension changes) for reliable ransomware detection.',
    };
  }

  if (entropy >= 4.0) {
    return {
      categoryLabel: 'Structured text or source code',
      riskLevel: isSuspiciousExt ? 'Medium' : 'Low',
      summaryTitle: 'Normal entropy range for everyday text and code',
      educationalExplanation: `At ${entropy.toFixed(3)} bits/byte, this file shows natural repetition typical of English prose, JSON, CSV, HTML, or programming source code. Encrypted payloads almost always score much higher than this.`,
      caveat:
        isSuspiciousExt
          ? `Even though the content looks unencrypted, the extension "${extension}" warrants a quick manual check.`
          : 'Shannon entropy measures randomness, not intent—normal-entropy scripts can still contain risky logic if untrusted.',
    };
  }

  return {
    categoryLabel: 'Low-entropy / Highly repetitive data',
    riskLevel: 'Low',
    summaryTitle: 'Very predictable byte pattern detected',
    educationalExplanation: `At ${entropy.toFixed(3)} bits/byte, a small number of byte values repeat heavily (for example, spaces, zeros, simple logs, or repeated configuration entries). This looks completely different from encrypted data.`,
    caveat: `Filename "${fileName}" is read strictly in memory; RDRS never uploads or alters your file.`,
  };
}

export async function analyzeBrowserFile(file: File): Promise<FileAnalysisResult> {
  const isTruncatedSample = file.size > MAX_SAMPLE_BYTES;
  const slice = isTruncatedSample ? file.slice(0, MAX_SAMPLE_BYTES) : file;
  const buffer = await slice.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const { entropy, byteBuckets } = calculateShannonEntropy(bytes);
  const extension = extractExtension(file.name);
  const interpretation = buildEducationalInterpretation(
    file.name,
    extension,
    entropy,
    file.size
  );

  return {
    id: `ANL-${Date.now().toString().slice(-5)}`,
    analyzedAt: new Date().toISOString(),
    fileName: file.name,
    fileSizeBytes: file.size,
    sampledBytes: bytes.length,
    isTruncatedSample,
    fileType: file.type || (extension ? `${extension.slice(1).toUpperCase()} file` : 'Unknown / Binary'),
    extension,
    entropy: Number(entropy.toFixed(3)),
    byteBuckets,
    ...interpretation,
    source: 'Uploaded File',
  };
}

export type SamplePresetId = 'plaintext' | 'source-csv' | 'simulated-encrypted';

export function generateSampleAnalysis(preset: SamplePresetId): FileAnalysisResult {
  let fileName = 'system-notes-demo.txt';
  let fileType = 'text/plain';
  let bytes: Uint8Array;

  if (preset === 'plaintext') {
    const repeated =
      'RDRS Classroom Demo Log - Normal user saved project notes and reviewed weekly schedule. Everything operates locally.\n';
    const encoder = new TextEncoder();
    bytes = encoder.encode(repeated.repeat(32));
    fileName = 'project-notes-sample.txt';
    fileType = 'text/plain';
  } else if (preset === 'source-csv') {
    const lines: string[] = ['timestamp,user,folder,action,bytes'];
    for (let i = 0; i < 120; i++) {
      lines.push(
        `2026-12-25T10:${String(i % 60).padStart(2, '0')}:00Z,student_${(i % 5) + 1},/docs/lab_${(i % 4) + 1},Write,${1024 + i * 37}`
      );
    }
    bytes = new TextEncoder().encode(lines.join('\n'));
    fileName = 'audit-export-sample.csv';
    fileType = 'text/csv';
  } else {
    // Deterministic pseudo-random bytes so entropy is reliably ~7.95 without malware content
    bytes = new Uint8Array(4096);
    let seed = 0x5f3759df;
    for (let i = 0; i < bytes.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      bytes[i] = (seed >>> 24) & 0xff;
    }
    fileName = 'demo-encrypted-blob.locked';
    fileType = 'application/octet-stream';
  }

  const { entropy, byteBuckets } = calculateShannonEntropy(bytes);
  const extension = extractExtension(fileName);
  const interpretation = buildEducationalInterpretation(
    fileName,
    extension,
    entropy,
    bytes.length
  );

  return {
    id: `SMP-${Date.now().toString().slice(-5)}`,
    analyzedAt: new Date().toISOString(),
    fileName,
    fileSizeBytes: bytes.length,
    sampledBytes: bytes.length,
    isTruncatedSample: false,
    fileType,
    extension,
    entropy: Number(entropy.toFixed(3)),
    byteBuckets,
    ...interpretation,
    source: 'Built-in Sample',
  };
}
