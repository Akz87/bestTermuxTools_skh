/**
 * Sultan Agent — Payment Controller
 *
 * THE FINANCIAL GATEKEEPER.
 *
 * Completely removes human emotion from subcontractor payment approvals.
 * Links physical evidence directly to the payment certificate.
 *
 * Rules:
 *   1. Subcontractor submits a payment application (invoice)
 *   2. For each BoQ line item claimed, Sultan checks the Evidence Gate
 *   3. If hold-point evidence is MISSING → line item is BLOCKED
 *   4. If all evidence is present → line item is released for approval
 *   5. Released items go through the Approval Gate (human must approve)
 *   6. Only after human approval does money move
 *
 * No verified evidence = no money moves. Period.
 */

const approvalGate = require('../../core/approval-gate');
const eventBus = require('../../core/event-bus');
const auditLog = require('../../core/audit-log');
const { createLogger } = require('../../utils/logger');
const evidenceGate = require('./evidence-gate');
const boqMatcher = require('./boq-matcher');

const log = createLogger('SULTAN:PAYMENTS');

/**
 * @typedef {Object} PaymentApplication
 * @property {string} id
 * @property {string} subcontractor
 * @property {string} certificateNumber
 * @property {string} submittedAt
 * @property {Array<{boqCode: string, claimedQuantity: number, claimedAmount: number}>} lineItems
 * @property {'PROCESSING'|'PARTIALLY_BLOCKED'|'FULLY_BLOCKED'|'READY_FOR_APPROVAL'|'APPROVED'|'PAID'} status
 * @property {object[]} results — per-line-item results
 */

/** @type {PaymentApplication[]} */
const applications = [];

let certCounter = 200;

/**
 * Process a payment application from a subcontractor.
 *
 * Each line item is checked against the Evidence Gate.
 * Blocked items are flagged; complete items are released for approval.
 *
 * @param {object} application
 * @returns {PaymentApplication}
 */
function processApplication(application) {
  certCounter += 1;
  const app = {
    id: `PAY-${certCounter}`,
    subcontractor: application.subcontractor,
    certificateNumber: `CERT-${certCounter}`,
    submittedAt: new Date().toISOString(),
    lineItems: application.lineItems || [],
    status: 'PROCESSING',
    results: [],
  };

  log.info(`Processing payment application: ${app.id} from ${app.subcontractor}`);

  let blockedCount = 0;
  let releasedCount = 0;

  for (const line of app.lineItems) {
    const boqItem = boqMatcher.getLineItem(line.boqCode);
    const evidenceCheck = evidenceGate.checkCompleteness(line.boqCode);

    const result = {
      boqCode: line.boqCode,
      description: boqItem?.description || 'Unknown BoQ item',
      claimedAmount: line.claimedAmount,
      evidenceComplete: evidenceCheck.complete,
      missingEvidence: evidenceCheck.missing,
      status: evidenceCheck.complete ? 'RELEASED' : 'BLOCKED',
    };

    if (!evidenceCheck.complete) {
      blockedCount += 1;
      log.warn(`BLOCKED: ${line.boqCode} — missing: ${evidenceCheck.missing.join(', ')}`);

      auditLog.record('SULTAN', 'PAYMENT_LINE_BLOCKED', {
        applicationId: app.id,
        boqCode: line.boqCode,
        missing: evidenceCheck.missing,
      }, 'INFO');

      eventBus.emit('sultan:evidence-missing', {
        applicationId: app.id,
        boqCode: line.boqCode,
        subcontractor: app.subcontractor,
        missing: evidenceCheck.missing,
      });
    } else {
      releasedCount += 1;
    }

    app.results.push(result);
  }

  // Determine overall status
  if (blockedCount === app.lineItems.length) {
    app.status = 'FULLY_BLOCKED';
  } else if (blockedCount > 0) {
    app.status = 'PARTIALLY_BLOCKED';
  } else {
    app.status = 'READY_FOR_APPROVAL';
  }

  applications.push(app);

  log.info(`Application ${app.id}: ${releasedCount} released, ${blockedCount} blocked → ${app.status}`);

  // If any items are released, submit for human approval
  if (releasedCount > 0) {
    const releasedItems = app.results.filter((r) => r.status === 'RELEASED');
    const totalReleased = releasedItems.reduce((sum, r) => sum + r.claimedAmount, 0);

    approvalGate.submit(
      'SULTAN',
      'PAYMENT_CERTIFICATE',
      {
        applicationId: app.id,
        certificateNumber: app.certificateNumber,
        subcontractor: app.subcontractor,
        releasedLineItems: releasedItems,
        totalAmount: totalReleased,
        currency: 'ZAR',
        blockedItems: app.results.filter((r) => r.status === 'BLOCKED'),
        summary: `Payment Certificate ${app.certificateNumber}: R${totalReleased.toLocaleString()} to ${app.subcontractor} (${blockedCount} items blocked)`,
      },
      (approved) => {
        app.status = 'APPROVED';
        log.info(`Payment APPROVED: ${approved.certificateNumber} — R${approved.totalAmount}`);
        eventBus.emit('sultan:payment-approved', {
          certificateNumber: approved.certificateNumber,
          amount: approved.totalAmount,
          subcontractor: approved.subcontractor,
        });
        return { approved: true, certificateNumber: approved.certificateNumber };
      }
    );
  }

  eventBus.emit('sultan:application-processed', {
    id: app.id,
    status: app.status,
    released: releasedCount,
    blocked: blockedCount,
  });

  return app;
}

/**
 * Get all payment applications.
 */
function getApplications() {
  return applications;
}

/**
 * Get a specific application by ID.
 */
function getApplication(id) {
  return applications.find((a) => a.id === id) || null;
}

module.exports = { processApplication, getApplications, getApplication };
