export type NavView =
  | 'dashboard'
  | 'analysis'
  | 'detection'
  | 'alerts'
  | 'incidents'
  | 'reports';

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type AlertStatus = 'Open' | 'Acknowledged' | 'Resolved';

export type IncidentStatus = 'Open' | 'Investigating' | 'Contained' | 'Resolved';

export type FileActionType =
  | 'Read'
  | 'Write'
  | 'Rename'
  | 'Batch Modify'
  | 'Delete'
  | 'Archive'
  | 'Command';

export interface RuleTrigger {
  id: string;
  name: string;
  points: number;
  explanation: string;
}

export interface FileEventInput {
  id: string;
  timestamp: string;
  timeBucket: string;
  fileName: string;
  directory: string;
  action: FileActionType;
  processLabel: string;
  extension: string;
  entropy: number;
  filesPerMinute: number;
  containsRansomNoteName: boolean;
  suspiciousCommandPattern: boolean;
  massRenameDetected: boolean;
  summary: string;
}

export interface ThreatEvent extends FileEventInput {
  score: number;
  riskLevel: RiskLevel;
  triggeredRules: RuleTrigger[];
  isSuspicious: boolean;
  primaryReason: string;
}

export interface SecurityAlert {
  id: string;
  eventId: string;
  title: string;
  description: string;
  severity: RiskLevel;
  score: number;
  status: AlertStatus;
  createdAt: string;
  updatedAt: string;
  recommendedSteps: string[];
  linkedIncidentId?: string;
}

export interface IncidentLogEntry {
  timestamp: string;
  message: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  description: string;
  severity: RiskLevel;
  status: IncidentStatus;
  owner: string;
  relatedAlertId?: string;
  createdAt: string;
  updatedAt: string;
  notes: IncidentLogEntry[];
}

export interface FileAnalysisResult {
  id: string;
  analyzedAt: string;
  fileName: string;
  fileSizeBytes: number;
  sampledBytes: number;
  isTruncatedSample: boolean;
  fileType: string;
  extension: string;
  entropy: number;
  byteBuckets: number[];
  categoryLabel: string;
  riskLevel: RiskLevel;
  summaryTitle: string;
  educationalExplanation: string;
  caveat: string;
  source: 'Uploaded File' | 'Built-in Sample';
}

export interface RdrsState {
  events: ThreatEvent[];
  alerts: SecurityAlert[];
  incidents: IncidentRecord[];
  analyses: FileAnalysisResult[];
}
