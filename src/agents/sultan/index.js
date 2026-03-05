/**
 * ═══════════════════════════════════════════════════════════════════
 *  SULTAN AGENT — The Financial Gatekeeper
 * ═══════════════════════════════════════════════════════════════════
 *
 * Core Function:
 *   Completely removes human emotion from subcontractor payment
 *   approvals. Links physical evidence directly to the payment
 *   certificate.
 *
 * Data Inputs:
 *   - Bill of Quantities line items
 *   - Geo-tagged photo uploads from site foremen
 *   - SANS pressure test results
 *   - Inspection sign-offs
 *
 * Execution Logic:
 *   1. Subcontractor submits payment application
 *   2. For each BoQ line item → check Evidence Gate
 *   3. Missing evidence → BLOCK the payment line item
 *   4. Complete evidence → release for human approval
 *   5. Human approves on dashboard → money moves
 *
 * No verified evidence = no money moves.
 */

const eventBus = require('../../core/event-bus');
const { createLogger } = require('../../utils/logger');
const evidenceGate = require('./evidence-gate');
const boqMatcher = require('./boq-matcher');
const paymentController = require('./payment-controller');

const log = createLogger('SULTAN');

/**
 * Initialise the Sultan agent.
 */
function init() {
  log.info('Sultan agent initialising...');

  // Listen for BoQ data updates
  eventBus.on('integration:boq-updated', (payload) => {
    boqMatcher.loadBoQ(payload.lineItems || []);
  });

  // Listen for evidence requirement updates
  eventBus.on('integration:evidence-requirements-updated', (payload) => {
    evidenceGate.registerRequirements(payload.requirements || []);
  });

  log.info('Sultan agent ready ✓');
}

/**
 * Get agent status for dashboard.
 */
function getStatus() {
  const apps = paymentController.getApplications();
  const boqItems = boqMatcher.getAllLineItems();

  return {
    agent: 'SULTAN',
    totalBoQItems: boqItems.length,
    totalContractValue: boqMatcher.getTotalContractValue(),
    paymentApplications: {
      total: apps.length,
      fullyBlocked: apps.filter((a) => a.status === 'FULLY_BLOCKED').length,
      partiallyBlocked: apps.filter((a) => a.status === 'PARTIALLY_BLOCKED').length,
      readyForApproval: apps.filter((a) => a.status === 'READY_FOR_APPROVAL').length,
      approved: apps.filter((a) => a.status === 'APPROVED').length,
    },
  };
}

module.exports = {
  init,
  getStatus,
  loadBoQ: boqMatcher.loadBoQ,
  registerEvidenceRequirements: evidenceGate.registerRequirements,
  submitEvidence: evidenceGate.submitEvidence,
  checkEvidenceCompleteness: evidenceGate.checkCompleteness,
  processPaymentApplication: paymentController.processApplication,
  getPaymentApplications: paymentController.getApplications,
  getPaymentApplication: paymentController.getApplication,
  getBoQLineItems: boqMatcher.getAllLineItems,
};
