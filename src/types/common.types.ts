/**
 * i-Sultan OS - Common Type Definitions
 * Core types used across the entire system
 */

export enum AgentType {
  QUARTERMASTER = 'quartermaster',
  ENGINEER = 'engineer',
  SENTINEL = 'sentinel',
  SULTAN = 'sultan'
}

export enum EventType {
  // Quartermaster events
  PROCUREMENT_CALCULATED = 'procurement_calculated',
  PURCHASE_ORDER_DRAFTED = 'purchase_order_drafted',
  LEAD_TIME_ALERT = 'lead_time_alert',

  // Engineer events
  DRAWING_UPLOADED = 'drawing_uploaded',
  DRAWING_ARCHIVED = 'drawing_archived',
  VERSION_CLASH_DETECTED = 'version_clash_detected',
  DRAWING_ACCESS_BLOCKED = 'drawing_access_blocked',

  // Sentinel events
  WEATHER_DELAY_DETECTED = 'weather_delay_detected',
  ATTENDANCE_FAILURE = 'attendance_failure',
  CRITICAL_PATH_RISK = 'critical_path_risk',
  CLAIM_DRAFTED = 'claim_drafted',

  // Sultan events
  PAYMENT_APPLICATION_RECEIVED = 'payment_application_received',
  EVIDENCE_VALIDATED = 'evidence_validated',
  PAYMENT_BLOCKED = 'payment_blocked',
  PAYMENT_APPROVED = 'payment_approved',

  // System events
  APPROVAL_REQUIRED = 'approval_required',
  APPROVAL_GRANTED = 'approval_granted',
  APPROVAL_DENIED = 'approval_denied'
}

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  DENIED = 'denied',
  EXPIRED = 'expired'
}

export enum PriorityLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface BaseEvent {
  id: string;
  type: EventType;
  agentType: AgentType;
  timestamp: Date;
  priority: PriorityLevel;
  data: any;
  requiresApproval: boolean;
  approvalStatus?: ApprovalStatus;
}

export interface ApprovalRequest {
  id: string;
  eventId: string;
  agentType: AgentType;
  action: string;
  description: string;
  impact: string;
  draftedDocument?: any;
  createdAt: Date;
  expiresAt?: Date;
  status: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: Date;
  denialReason?: string;
}

export interface GeoLocation {
  latitude: number;
  longitude: number;
  address?: string;
  site?: string;
}

export interface FileReference {
  id: string;
  name: string;
  path: string;
  version: string;
  uploadedAt: Date;
  uploadedBy: string;
  hash: string;
  status: 'active' | 'archived' | 'superseded';
}

export interface ContractStandard {
  type: 'JBCC' | 'FIDIC' | 'NEC' | 'GCC';
  version: string;
  specificClauses?: string[];
}
