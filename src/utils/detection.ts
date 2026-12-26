import type { FileEventInput, RiskLevel, RuleTrigger, ThreatEvent } from '../types/rdrs';

const SUSPICIOUS_EXTENSIONS = new Set([
  '.locked',
  '.enc',
  '.encrypted',
  '.crypt',
  '.crypto',
  '.crypted',
  '.ryuk',
  '.lockbit',
  '.wannacry',
  '.rnsm',
  '.zepto',
]);

const NATURALLY_COMPRESSED_EXTENSIONS = new Set([
  '.zip',
  '.gz',
  '.tar',
  '.7z',
  '.rar',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.mp4',
  '.mp3',
  '.pdf',
  '.docx',
  '.xlsx',
  '.pptx',
]);

export function getRiskLevel(score: number): RiskLevel {
  if (score >= 75) return 'Critical';
  if (score >= 50) return 'High';
  if (score >= 25) return 'Medium';
  return 'Low';
}

export function evaluateEvent(input: FileEventInput): ThreatEvent {
  const triggeredRules: RuleTrigger[] = [];
  const normalizedExt = input.extension.trim().toLowerCase();
  const extWithDot = normalizedExt
    ? normalizedExt.startsWith('.')
      ? normalizedExt
      : `.${normalizedExt}`
    : '';

  if (SUSPICIOUS_EXTENSIONS.has(extWithDot)) {
    triggeredRules.push({
      id: 'rule-ext',
      name: 'Suspicious file extension',
      points: 30,
      explanation: `Extension "${extWithDot}" is commonly associated with ransomware encryption routines renaming victim files.`,
    });
  }

  if (input.containsRansomNoteName) {
    triggeredRules.push({
      id: 'rule-note',
      name: 'Ransom note filename pattern',
      points: 30,
      explanation:
        'Filename matches known ransom instruction patterns (such as README_DECRYPT.txt or HOW_TO_RESTORE.html) left after encryption.',
    });
  }

  if (input.suspiciousCommandPattern) {
    triggeredRules.push({
      id: 'rule-cmd',
      name: 'Backup interference command pattern',
      points: 25,
      explanation:
        'Event metadata contains a simulated pattern resembling shadow-copy deletion or recovery-disable commands often run before encryption.',
    });
  }

  if (input.massRenameDetected) {
    triggeredRules.push({
      id: 'rule-rename',
      name: 'Mass rename behavior',
      points: 20,
      explanation:
        'Multiple unrelated files were renamed in rapid succession within the same folder, a typical indicator of automated file encryption.',
    });
  }

  if (input.entropy >= 7.5) {
    const isCompressed = NATURALLY_COMPRESSED_EXTENSIONS.has(extWithDot);
    if (isCompressed) {
      triggeredRules.push({
        id: 'rule-entropy-compressed',
        name: 'High entropy in compressed format',
        points: 8,
        explanation: `Shannon entropy is ${input.entropy.toFixed(2)} bits/byte. Because "${extWithDot}" files are normally compressed, only a minor score is added to reduce false positives.`,
      });
    } else {
      triggeredRules.push({
        id: 'rule-entropy-high',
        name: 'Unusually high Shannon entropy',
        points: 25,
        explanation: `Entropy reached ${input.entropy.toFixed(2)} bits/byte (near the 8.00 maximum). High randomness in a non-compressed file can signal encrypted payload data.`,
      });
    }
  } else if (input.entropy >= 6.8 && !NATURALLY_COMPRESSED_EXTENSIONS.has(extWithDot)) {
    triggeredRules.push({
      id: 'rule-entropy-elevated',
      name: 'Elevated Shannon entropy',
      points: 12,
      explanation: `Entropy is ${input.entropy.toFixed(2)} bits/byte, higher than typical plain text (3.5–5.0). Worth monitoring alongside write-rate behavior.`,
    });
  }

  if (input.filesPerMinute >= 120) {
    triggeredRules.push({
      id: 'rule-rate-extreme',
      name: 'Very high modification rate',
      points: 25,
      explanation: `${input.filesPerMinute} file operations per minute far exceeds normal human editing speed and matches bulk file processing.`,
    });
  } else if (input.filesPerMinute >= 45) {
    triggeredRules.push({
      id: 'rule-rate-elevated',
      name: 'Elevated modification rate',
      points: 12,
      explanation: `${input.filesPerMinute} file operations per minute is higher than routine usage. This can happen during builds, backups, or early-stage encryption.`,
    });
  }

  if (input.action === 'Delete' && input.filesPerMinute >= 45) {
    triggeredRules.push({
      id: 'rule-delete-burst',
      name: 'Rapid file deletion burst',
      points: 15,
      explanation:
        'A high rate of file deletions can occur when ransomware removes original plaintext copies after writing encrypted replacements.',
    });
  }

  const rawScore = triggeredRules.reduce((sum, rule) => sum + rule.points, 0);
  const score = Math.min(100, Math.max(0, rawScore));
  const riskLevel = getRiskLevel(score);
  const isSuspicious = score >= 25;

  const primaryReason =
    triggeredRules.length > 0
      ? triggeredRules
          .slice()
          .sort((a, b) => b.points - a.points)[0].name
      : 'Matches baseline normal activity';

  return {
    ...input,
    extension: extWithDot,
    score,
    riskLevel,
    triggeredRules,
    isSuspicious,
    primaryReason,
  };
}

export function getRiskTextClass(level: RiskLevel): string {
  switch (level) {
    case 'Critical':
      return 'text-[#F87171]';
    case 'High':
      return 'text-[#FB923C]';
    case 'Medium':
      return 'text-[#FBBF24]';
    case 'Low':
      return 'text-[#34D399]';
  }
}

export function getRiskBarClass(level: RiskLevel): string {
  switch (level) {
    case 'Critical':
      return 'bg-[#F87171]';
    case 'High':
      return 'bg-[#FB923C]';
    case 'Medium':
      return 'bg-[#FBBF24]';
    case 'Low':
      return 'bg-[#34D399]';
  }
}

export function getRecommendedSteps(level: RiskLevel): string[] {
  if (level === 'Critical') {
    return [
      'Educational step: Disconnect the affected workstation from Wi-Fi and Ethernet to limit lateral spread.',
      'Do not delete or overwrite evidence files; document timestamps, filenames, and visible messages.',
      'Verify that offline or immutable backups are healthy before planning any recovery.',
      'Escalate immediately to the incident response team or course lab supervisor.',
    ];
  }
  if (level === 'High') {
    return [
      'Confirm whether a legitimate backup, archive, or build script triggered the file burst.',
      'Inspect the reported folder manually without executing unknown files.',
      'Review recent alerts for matching command patterns or ransom note names.',
      'Escalate to an incident record if the activity was not authorized.',
    ];
  }
  if (level === 'Medium') {
    return [
      'Verify the process label and folder match an expected user or system task.',
      'Keep an eye on subsequent events for rising modification rates or extension changes.',
      'Acknowledge once reviewed to keep the alert queue clear.',
    ];
  }
  return [
    'No urgent response needed. Activity falls within expected educational baseline values.',
    'Resolve after routine inspection if reviewed as part of a demonstration.',
  ];
}

export const KNOWN_SUSPICIOUS_EXTENSIONS = Array.from(SUSPICIOUS_EXTENSIONS);
