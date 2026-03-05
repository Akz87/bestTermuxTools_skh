/**
 * Sultan Agent Type Definitions
 * Financial Gatekeeper and Payment Control
 */

export interface PaymentApplication {
  id: string;
  applicationNumber: string;
  subcontractorId: string;
  subcontractorName: string;
  period: string;
  submittedDate: Date;
  lineItems: PaymentLineItem[];
  totalAmount: number;
  currency: string;
  retentionPercentage: number;
  retentionAmount: number;
  netAmount: number;
  status: 'submitted' | 'under_review' | 'evidence_pending' | 'approved' | 'rejected' | 'paid';
}

export interface PaymentLineItem {
  id: string;
  boqReference: string;
  description: string;
  unit: string;
  quantity: number;
  unitRate: number;
  amount: number;
  cumulativeClaimed: number;
  previousClaimed: number;
  thisClaim: number;
  requiredEvidence: EvidenceRequirement[];
  providedEvidence: PhysicalEvidence[];
  evidenceStatus: 'complete' | 'incomplete' | 'pending' | 'rejected';
  paymentStatus: 'blocked' | 'approved' | 'pending';
  blockReason?: string;
}

export interface EvidenceRequirement {
  id: string;
  type: 'photo' | 'test_result' | 'certificate' | 'sign_off' | 'inspection_report';
  description: string;
  standard?: string; // e.g., "SANS 10400", "NHBRC"
  mandatory: boolean;
  holdPoint: boolean; // If true, payment cannot proceed without this
}

export interface PhysicalEvidence {
  id: string;
  requirementId: string;
  type: 'photo' | 'test_result' | 'certificate' | 'sign_off' | 'inspection_report';
  fileReference: string;
  geoTagged: boolean;
  location?: {
    latitude: number;
    longitude: number;
    altitude?: number;
  };
  timestamp: Date;
  uploadedBy: string;
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: Date;
  rejectionReason?: string;
}

export interface HoldPoint {
  id: string;
  boqReference: string;
  description: string;
  requiredEvidence: EvidenceRequirement[];
  status: 'open' | 'satisfied' | 'waived';
  satisfiedAt?: Date;
  waivedBy?: string;
  waiverReason?: string;
}

export interface PaymentCertificate {
  id: string;
  certificateNumber: string;
  applicationId: string;
  subcontractorId: string;
  period: string;
  certifiedAmount: number;
  retentionAmount: number;
  netPayable: number;
  currency: string;
  certifiedBy: string;
  certifiedDate: Date;
  dueDate: Date;
  status: 'draft' | 'pending_approval' | 'approved' | 'issued' | 'paid';
  approvedLineItems: string[];
  rejectedLineItems: RejectedLineItem[];
}

export interface RejectedLineItem {
  lineItemId: string;
  reason: string;
  missingEvidence: string[];
  recommendedAction: string;
}

export interface FinancialIntegration {
  systemType: 'sage' | 'xero' | 'quickbooks' | 'pastel' | 'custom';
  integrationId: string;
  lastSync: Date;
  status: 'connected' | 'error' | 'syncing';
}
