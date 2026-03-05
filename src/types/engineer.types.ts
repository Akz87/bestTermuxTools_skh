/**
 * Engineer Agent Type Definitions
 * Blueprint Version Control and Drawing Management
 */

export interface Drawing {
  id: string;
  drawingNumber: string;
  title: string;
  discipline: 'architectural' | 'structural' | 'mechanical' | 'electrical' | 'plumbing' | 'fire';
  revisionNumber: string;
  revisionDate: Date;
  fileReference: string;
  filePath: string;
  fileHash: string;
  uploadedBy: string;
  uploadedAt: Date;
  status: 'active' | 'archived' | 'superseded';
  supersededBy?: string;
  relatedDrawings: string[];
  floor?: number;
  zone?: string;
}

export interface DrawingAccessLog {
  id: string;
  drawingId: string;
  userId: string;
  userRole: string;
  deviceId: string;
  action: 'view' | 'download' | 'blocked';
  timestamp: Date;
  revisionAttempted: string;
  currentRevision: string;
  location?: string;
}

export interface VersionConflict {
  id: string;
  drawingNumber: string;
  oldRevision: string;
  newRevision: string;
  affectedSubcontractors: string[];
  potentialClashes: ClashDetection[];
  detectedAt: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface ClashDetection {
  id: string;
  drawing1Id: string;
  drawing2Id: string;
  clashType: 'hard_clash' | 'soft_clash' | 'workflow_clash';
  description: string;
  location: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  detectedAt: Date;
  resolvedAt?: Date;
}

export interface SubcontractorAccess {
  id: string;
  subcontractorId: string;
  subcontractorName: string;
  authorizedDrawings: string[];
  authorizedRevisions: Map<string, string>; // drawingNumber -> revisionNumber
  accessLevel: 'read' | 'download' | 'print';
  validFrom: Date;
  validUntil?: Date;
}
