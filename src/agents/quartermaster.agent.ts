/**
 * Quartermaster Agent - Supply Chain and Procurement Logic
 *
 * Core Function: Controls the master schedule and long lead procurement.
 * Runs a digital simulation exactly 40 days ahead of the physical site.
 *
 * Execution Logic:
 * - Reads MS Project master schedule, Bill of Quantities, and vendor lead times
 * - Calculates procurement timing based on installation dates minus lead times
 * - Automatically drafts purchase orders on exact required dates
 * - Triggers orders based on math, not human memory
 */

import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import {
  ScheduleItem,
  MaterialRequirement,
  PurchaseOrder,
  ProcurementCalculation,
  Vendor
} from '../types/quartermaster.types';
import { AgentType, EventType, PriorityLevel, BaseEvent } from '../types/common.types';

export class QuartermasterAgent extends EventEmitter {
  private readonly SIMULATION_DAYS_AHEAD = 40;
  private readonly BUFFER_DAYS = 3; // Safety buffer for procurement
  private scheduleItems: Map<string, ScheduleItem> = new Map();
  private vendors: Map<string, Vendor> = new Map();
  private procurementCalculations: Map<string, ProcurementCalculation> = new Map();
  private draftedPOs: Map<string, PurchaseOrder> = new Map();

  constructor(
    private readonly agentId: string = uuidv4(),
    private readonly enableShadowMode: boolean = true
  ) {
    super();
    this.initialize();
  }

  private async initialize(): Promise<void> {
    console.log(`[Quartermaster Agent ${this.agentId}] Initialized in ${this.enableShadowMode ? 'SHADOW' : 'LIVE'} mode`);
    console.log(`[Quartermaster Agent] Running ${this.SIMULATION_DAYS_AHEAD} days ahead simulation`);
  }

  /**
   * Sync schedule data from MS Project or other scheduling tools
   */
  public async syncSchedule(scheduleItems: ScheduleItem[]): Promise<void> {
    console.log(`[Quartermaster Agent] Syncing ${scheduleItems.length} schedule items`);

    for (const item of scheduleItems) {
      this.scheduleItems.set(item.id, item);
    }

    // Trigger procurement calculations
    await this.runProcurementSimulation();
  }

  /**
   * Register vendors with their lead times
   */
  public registerVendor(vendor: Vendor): void {
    this.vendors.set(vendor.id, vendor);
    console.log(`[Quartermaster Agent] Registered vendor: ${vendor.name} (Lead time: ${vendor.leadTimeDays} days)`);
  }

  /**
   * Core procurement simulation logic
   * Looks ahead 40 days and calculates when materials need to be ordered
   */
  private async runProcurementSimulation(): Promise<void> {
    const today = new Date();
    const simulationEndDate = new Date(today.getTime() + this.SIMULATION_DAYS_AHEAD * 24 * 60 * 60 * 1000);

    console.log(`[Quartermaster Agent] Running procurement simulation from ${today.toISOString()} to ${simulationEndDate.toISOString()}`);

    for (const [scheduleItemId, scheduleItem] of this.scheduleItems) {
      // Only process items within simulation window
      if (scheduleItem.startDate <= simulationEndDate) {
        for (const material of scheduleItem.materials) {
          await this.calculateProcurement(scheduleItem, material);
        }
      }
    }
  }

  /**
   * Calculate exact procurement timing for a material
   * Installation date - lead time - buffer = order date
   */
  private async calculateProcurement(
    scheduleItem: ScheduleItem,
    material: MaterialRequirement
  ): Promise<void> {
    const installationDate = scheduleItem.startDate;
    const leadTimeDays = material.leadTimeDays;
    const totalDaysRequired = leadTimeDays + this.BUFFER_DAYS;

    // Calculate when material must be on site
    const requiredOnSiteDate = new Date(installationDate.getTime() - this.BUFFER_DAYS * 24 * 60 * 60 * 1000);

    // Calculate when order must be placed
    const orderByDate = new Date(requiredOnSiteDate.getTime() - leadTimeDays * 24 * 60 * 60 * 1000);

    const today = new Date();
    const daysUntilOrder = Math.ceil((orderByDate.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));

    // Determine criticality
    let criticality: 'low' | 'medium' | 'high' | 'critical' = 'low';
    if (daysUntilOrder <= 0) criticality = 'critical';
    else if (daysUntilOrder <= 3) criticality = 'high';
    else if (daysUntilOrder <= 7) criticality = 'medium';

    const calculation: ProcurementCalculation = {
      scheduleItemId: scheduleItem.id,
      materialId: material.id,
      installationDate,
      requiredOnSiteDate,
      orderByDate,
      leadTimeDays,
      bufferDays: this.BUFFER_DAYS,
      criticality,
      recommendedPO: {
        materialId: material.id,
        vendorId: material.vendorId,
        quantity: material.quantity,
        unitPrice: material.estimatedCost,
        totalAmount: material.estimatedCost * material.quantity,
        currency: material.currency,
        requiredDeliveryDate: requiredOnSiteDate,
        scheduleItemId: scheduleItem.id
      }
    };

    this.procurementCalculations.set(`${scheduleItem.id}-${material.id}`, calculation);

    // If order date is today or overdue, draft PO immediately
    if (daysUntilOrder <= 0) {
      await this.draftPurchaseOrder(calculation);
    } else if (daysUntilOrder <= 7) {
      // Send lead time alert for upcoming orders
      this.emitEvent({
        id: uuidv4(),
        type: EventType.LEAD_TIME_ALERT,
        agentType: AgentType.QUARTERMASTER,
        timestamp: new Date(),
        priority: criticality === 'high' ? PriorityLevel.HIGH : PriorityLevel.MEDIUM,
        data: {
          material: material.name,
          scheduleItem: scheduleItem.taskName,
          orderByDate,
          daysRemaining: daysUntilOrder,
          criticality
        },
        requiresApproval: false
      });
    }
  }

  /**
   * Draft a purchase order based on procurement calculation
   * In shadow mode, this requires human approval before sending
   */
  private async draftPurchaseOrder(calculation: ProcurementCalculation): Promise<void> {
    const po: PurchaseOrder = {
      id: uuidv4(),
      poNumber: `PO-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      materialId: calculation.materialId,
      vendorId: calculation.recommendedPO.vendorId || 'VENDOR-TBD',
      quantity: calculation.recommendedPO.quantity!,
      unitPrice: calculation.recommendedPO.unitPrice!,
      totalAmount: calculation.recommendedPO.totalAmount!,
      currency: calculation.recommendedPO.currency!,
      requiredDeliveryDate: calculation.requiredOnSiteDate,
      siteLocation: 'SITE-LOCATION', // Should come from config
      scheduleItemId: calculation.scheduleItemId,
      status: this.enableShadowMode ? 'pending_approval' : 'draft',
      draftedAt: new Date()
    };

    this.draftedPOs.set(po.id, po);

    console.log(`[Quartermaster Agent] Drafted PO ${po.poNumber} for material ${calculation.materialId}`);
    console.log(`  - Order by: ${calculation.orderByDate.toISOString()}`);
    console.log(`  - Required on site: ${calculation.requiredOnSiteDate.toISOString()}`);
    console.log(`  - Total amount: ${po.currency} ${po.totalAmount}`);

    this.emitEvent({
      id: uuidv4(),
      type: EventType.PURCHASE_ORDER_DRAFTED,
      agentType: AgentType.QUARTERMASTER,
      timestamp: new Date(),
      priority: calculation.criticality === 'critical' ? PriorityLevel.CRITICAL : PriorityLevel.HIGH,
      data: {
        purchaseOrder: po,
        calculation
      },
      requiresApproval: this.enableShadowMode
    });
  }

  /**
   * Approve a purchase order (moves from draft to approved)
   */
  public async approvePurchaseOrder(poId: string, approvedBy: string): Promise<void> {
    const po = this.draftedPOs.get(poId);
    if (!po) {
      throw new Error(`Purchase order ${poId} not found`);
    }

    po.status = 'approved';
    po.approvedAt = new Date();

    console.log(`[Quartermaster Agent] PO ${po.poNumber} approved by ${approvedBy}`);

    // In a real system, this would integrate with accounting software
    await this.sendToAccountingSystem(po);
  }

  /**
   * Integration point for accounting software (Sage, Xero, etc.)
   */
  private async sendToAccountingSystem(po: PurchaseOrder): Promise<void> {
    console.log(`[Quartermaster Agent] Sending PO ${po.poNumber} to accounting system`);
    // This would integrate with external accounting API
    // For now, just mark as sent
    po.status = 'sent';
  }

  /**
   * Get all pending purchase orders requiring approval
   */
  public getPendingApprovals(): PurchaseOrder[] {
    return Array.from(this.draftedPOs.values()).filter(po => po.status === 'pending_approval');
  }

  /**
   * Get procurement calculations for reporting
   */
  public getProcurementForecast(days: number = 30): ProcurementCalculation[] {
    const today = new Date();
    const forecastEndDate = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);

    return Array.from(this.procurementCalculations.values())
      .filter(calc => calc.orderByDate <= forecastEndDate)
      .sort((a, b) => a.orderByDate.getTime() - b.orderByDate.getTime());
  }

  private emitEvent(event: BaseEvent): void {
    this.emit('event', event);
  }
}
