/**
 * Quartermaster Agent Type Definitions
 * Supply Chain and Procurement Logic
 */

export interface ScheduleItem {
  id: string;
  taskId: string;
  taskName: string;
  floor?: number;
  area?: string;
  startDate: Date;
  endDate: Date;
  dependencies: string[];
  materials: MaterialRequirement[];
}

export interface MaterialRequirement {
  id: string;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  boqReference: string;
  leadTimeDays: number;
  vendorId?: string;
  estimatedCost: number;
  currency: string;
}

export interface Vendor {
  id: string;
  name: string;
  category: string[];
  leadTimeDays: number;
  reliability: number; // 0-100
  contactEmail: string;
  contactPhone: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  materialId: string;
  vendorId: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  currency: string;
  requiredDeliveryDate: Date;
  siteLocation: string;
  scheduleItemId: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'sent' | 'received';
  draftedAt: Date;
  approvedAt?: Date;
  sentAt?: Date;
}

export interface ProcurementCalculation {
  scheduleItemId: string;
  materialId: string;
  installationDate: Date;
  requiredOnSiteDate: Date;
  orderByDate: Date;
  leadTimeDays: number;
  bufferDays: number;
  criticality: 'low' | 'medium' | 'high' | 'critical';
  recommendedPO: Partial<PurchaseOrder>;
}
