/**
 * Sentinel Agent Type Definitions
 * Site Risk, Compliance, and Contract Management
 */

export interface WeatherData {
  timestamp: Date;
  location: string;
  temperature: number;
  humidity: number;
  rainfall: number; // mm
  windSpeed: number; // km/h
  conditions: string;
  severity: 'normal' | 'warning' | 'severe';
  source: string;
}

export interface WeatherDelay {
  id: string;
  eventDate: Date;
  startTime: Date;
  endTime: Date;
  weatherData: WeatherData;
  affectedActivities: string[];
  impactHours: number;
  contractClause: string;
  claim: DelayClaimDraft;
}

export interface BiometricEntry {
  id: string;
  userId: string;
  employeeId: string;
  subcontractorId?: string;
  timestamp: Date;
  turnstileId: string;
  entryType: 'in' | 'out';
  location: string;
  biometricType: 'fingerprint' | 'facial' | 'card';
  verified: boolean;
}

export interface AttendanceRecord {
  date: Date;
  subcontractorId: string;
  requiredHeadcount: number;
  actualHeadcount: number;
  criticalPersonnel: CriticalPersonnelStatus[];
  attendanceRate: number; // percentage
  taskImpact: TaskImpact[];
}

export interface CriticalPersonnelStatus {
  personnelId: string;
  name: string;
  role: string;
  required: boolean;
  present: boolean;
  checkInTime?: Date;
  linkedTasks: string[];
}

export interface TaskImpact {
  taskId: string;
  taskName: string;
  scheduledDate: Date;
  criticality: 'low' | 'medium' | 'high' | 'critical';
  onCriticalPath: boolean;
  delayRisk: number; // days
  mitigation?: string;
}

export interface DelayClaimDraft {
  id: string;
  claimNumber: string;
  contractStandard: 'JBCC' | 'FIDIC' | 'NEC';
  claimType: 'weather' | 'variation' | 'delay' | 'disruption';
  relevantClauses: string[];
  eventDescription: string;
  evidenceAttached: EvidenceItem[];
  impactAnalysis: string;
  extensionOfTimeDays: number;
  costImpact?: number;
  draftedAt: Date;
  status: 'draft' | 'pending_approval' | 'approved' | 'submitted';
}

export interface EvidenceItem {
  id: string;
  type: 'weather_data' | 'photo' | 'attendance_log' | 'schedule_update' | 'correspondence';
  description: string;
  fileReference?: string;
  timestamp: Date;
  source: string;
  verified: boolean;
}

export interface EarlyWarningNotice {
  id: string;
  noticeNumber: string;
  recipientId: string;
  recipientRole: 'principal_agent' | 'client' | 'contractor' | 'subcontractor';
  issueDate: Date;
  subject: string;
  description: string;
  potentialImpact: string;
  proposedMitigation: string;
  contractReference: string;
  status: 'draft' | 'pending_approval' | 'issued' | 'acknowledged';
}
