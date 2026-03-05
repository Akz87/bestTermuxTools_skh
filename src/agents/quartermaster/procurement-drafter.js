/**
 * Quartermaster Agent — Procurement Drafter
 *
 * Takes procurement triggers from the Lead Time Engine and drafts
 * purchase orders. Every PO is held in PENDING_APPROVAL (shadow mode)
 * until a human clicks approve on the dashboard.
 *
 * The PO is then pushed to the accounting software integration.
 */

const approvalGate = require('../../core/approval-gate');
const eventBus = require('../../core/event-bus');
const { createLogger } = require('../../utils/logger');
const log = createLogger('QM:PROCUREMENT');

/**
 * @typedef {Object} DraftPurchaseOrder
 * @property {string} poNumber
 * @property {string} vendorName
 * @property {string} materialCode
 * @property {string} description
 * @property {string} requiredByDate
 * @property {string} taskReference
 * @property {number} estimatedCost
 * @property {string} currency
 */

let poCounter = 1000;

/**
 * Draft a purchase order for a procurement trigger.
 * The PO is NOT sent — it is queued for human approval.
 *
 * @param {import('./lead-time-engine').ProcurementTrigger} trigger
 * @param {number} estimatedCost
 * @param {string} currency
 * @returns {object} audit entry with PENDING_APPROVAL status
 */
function draftPurchaseOrder(trigger, estimatedCost = 0, currency = 'ZAR') {
  poCounter += 1;
  const po = {
    poNumber: `PO-${poCounter}`,
    vendorName: trigger.vendorName,
    materialCode: trigger.materialCode,
    description: trigger.description,
    requiredByDate: trigger.installDate,
    orderByDate: trigger.orderByDate,
    taskReference: `${trigger.taskId} — ${trigger.taskName}`,
    estimatedCost,
    currency,
    urgency: trigger.urgency,
    summary: `Purchase Order ${`PO-${poCounter}`}: ${trigger.description} from ${trigger.vendorName} (${trigger.urgency})`,
  };

  log.info(`Drafting PO: ${po.poNumber} for ${po.description}`);

  // Submit through the approval gate — executeFn runs ONLY after human approves
  const entry = approvalGate.submit(
    'QUARTERMASTER',
    'DRAFT_PURCHASE_ORDER',
    po,
    (approvedPo) => {
      log.info(`PO APPROVED — issuing to accounting system: ${approvedPo.poNumber}`);
      eventBus.emit('quartermaster:po-issued', { poNumber: approvedPo.poNumber, vendor: approvedPo.vendorName });
      // In production: accountingSoftware.createPurchaseOrder(approvedPo)
      return { issued: true, poNumber: approvedPo.poNumber };
    }
  );

  eventBus.emit('quartermaster:po-drafted', { poNumber: po.poNumber, entryId: entry.id });
  return entry;
}

/**
 * Batch-draft POs for all triggers that are OVERDUE or URGENT.
 *
 * @param {import('./lead-time-engine').ProcurementTrigger[]} triggers
 * @returns {object[]} array of audit entries
 */
function batchDraftUrgent(triggers) {
  const urgent = triggers.filter((t) => t.urgency === 'OVERDUE' || t.urgency === 'URGENT');
  log.info(`Batch drafting ${urgent.length} urgent purchase orders`);
  return urgent.map((t) => draftPurchaseOrder(t));
}

module.exports = { draftPurchaseOrder, batchDraftUrgent };
