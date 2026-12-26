import type { RdrsState } from '../types/rdrs';

export type ReportScope = 'full' | 'events' | 'alerts' | 'incidents' | 'analyses';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildRowsToCsv(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\n');
}

export function buildJsonReport(state: RdrsState, scope: ReportScope): string {
  const generatedAt = new Date().toISOString();
  const baseMeta = {
    system: 'RDRS - Ransomware Detection and Response System',
    mode: 'Simulated educational demonstration (frontend-only)',
    generatedAt,
    scope,
    summary: {
      totalEvents: state.events.length,
      normalActivities: state.events.filter((e) => !e.isSuspicious).length,
      suspiciousActivities: state.events.filter((e) => e.isSuspicious).length,
      totalAlerts: state.alerts.length,
      openAlerts: state.alerts.filter((a) => a.status === 'Open').length,
      totalIncidents: state.incidents.length,
      analyzedFiles: state.analyses.length,
    },
  };

  if (scope === 'events') {
    return JSON.stringify({ ...baseMeta, events: state.events }, null, 2);
  }
  if (scope === 'alerts') {
    return JSON.stringify({ ...baseMeta, alerts: state.alerts }, null, 2);
  }
  if (scope === 'incidents') {
    return JSON.stringify({ ...baseMeta, incidents: state.incidents }, null, 2);
  }
  if (scope === 'analyses') {
    return JSON.stringify({ ...baseMeta, analyses: state.analyses }, null, 2);
  }
  return JSON.stringify(
    {
      ...baseMeta,
      events: state.events,
      alerts: state.alerts,
      incidents: state.incidents,
      analyses: state.analyses,
    },
    null,
    2
  );
}

export function buildCsvReport(state: RdrsState, scope: ReportScope): string {
  if (scope === 'events') {
    return buildRowsToCsv(
      [
        'ID',
        'Timestamp',
        'FileName',
        'Directory',
        'Action',
        'Extension',
        'Entropy',
        'FilesPerMinute',
        'Score',
        'RiskLevel',
        'TriggeredRules',
      ],
      state.events.map((e) => [
        e.id,
        e.timestamp,
        e.fileName,
        e.directory,
        e.action,
        e.extension,
        e.entropy.toFixed(2),
        e.filesPerMinute,
        e.score,
        e.riskLevel,
        e.triggeredRules.map((r) => `${r.name} (+${r.points})`).join('; '),
      ])
    );
  }

  if (scope === 'alerts') {
    return buildRowsToCsv(
      ['ID', 'EventID', 'Title', 'Severity', 'Score', 'Status', 'CreatedAt', 'UpdatedAt', 'LinkedIncident'],
      state.alerts.map((a) => [
        a.id,
        a.eventId,
        a.title,
        a.severity,
        a.score,
        a.status,
        a.createdAt,
        a.updatedAt,
        a.linkedIncidentId ?? '',
      ])
    );
  }

  if (scope === 'incidents') {
    return buildRowsToCsv(
      ['ID', 'Title', 'Severity', 'Status', 'Owner', 'RelatedAlert', 'CreatedAt', 'UpdatedAt', 'Description'],
      state.incidents.map((i) => [
        i.id,
        i.title,
        i.severity,
        i.status,
        i.owner,
        i.relatedAlertId ?? '',
        i.createdAt,
        i.updatedAt,
        i.description,
      ])
    );
  }

  if (scope === 'analyses') {
    return buildRowsToCsv(
      ['ID', 'AnalyzedAt', 'FileName', 'SizeBytes', 'FileType', 'Entropy', 'RiskLevel', 'Category', 'Source'],
      state.analyses.map((a) => [
        a.id,
        a.analyzedAt,
        a.fileName,
        a.fileSizeBytes,
        a.fileType,
        a.entropy.toFixed(3),
        a.riskLevel,
        a.categoryLabel,
        a.source,
      ])
    );
  }

  // Full combined flat ledger for easy spreadsheet review
  const headers = ['RecordType', 'ID', 'Timestamp', 'TitleOrFile', 'SeverityOrRisk', 'ScoreOrEntropy', 'Status', 'Details'];
  const rows: unknown[][] = [
    ...state.events.map((e) => [
      'Event',
      e.id,
      e.timestamp,
      e.fileName,
      e.riskLevel,
      `Score ${e.score}`,
      e.isSuspicious ? 'Suspicious' : 'Normal',
      e.primaryReason,
    ]),
    ...state.alerts.map((a) => [
      'Alert',
      a.id,
      a.createdAt,
      a.title,
      a.severity,
      `Score ${a.score}`,
      a.status,
      a.description,
    ]),
    ...state.incidents.map((i) => [
      'Incident',
      i.id,
      i.createdAt,
      i.title,
      i.severity,
      '',
      i.status,
      i.description,
    ]),
    ...state.analyses.map((a) => [
      'FileAnalysis',
      a.id,
      a.analyzedAt,
      a.fileName,
      a.riskLevel,
      `Entropy ${a.entropy.toFixed(3)}`,
      a.source,
      a.categoryLabel,
    ]),
  ];

  return buildRowsToCsv(headers, rows);
}

export function triggerBrowserDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatShortTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
