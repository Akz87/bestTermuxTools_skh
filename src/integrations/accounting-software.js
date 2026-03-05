/**
 * i-Sultan OS — Accounting Software Integration Adapter
 *
 * Interfaces with the existing accounting system to:
 *   - Draft purchase orders (Quartermaster)
 *   - Process payment certificates (Sultan)
 *   - Block/release payment line items
 *
 * The user keeps their existing accounting software.
 * i-Sultan integrates via API — it does NOT replace the system.
 *
 * In production, this adapter is configured for the specific
 * accounting package (Sage, Xero, QuickBooks, Pastel, etc.).
 */

const config = require('../config');
const { createLogger } = require('../utils/logger');

const log = createLogger('INT:ACCOUNTING');

/**
 * Create a purchase order in the accounting system.
 * Called ONLY after human approval via the Approval Gate.
 *
 * @param {object} po — approved purchase order data
 * @returns {object} { success, reference }
 */
async function createPurchaseOrder(po) {
  const url = `${config.integrations.accountingSoftwareBaseUrl}/api/purchase-orders`;

  log.info(`Creating PO in accounting system: ${po.poNumber}`);

  // In production: HTTP POST to accounting API
  // For prototype: simulate the call
  try {
    // const response = await fetch(url, {
    //   method: 'POST',
    //   headers: {
    //     'Content-Type': 'application/json',
    //     'Authorization': `Bearer ${config.integrations.accountingSoftwareApiKey}`,
    //   },
    //   body: JSON.stringify({
    //     vendor: po.vendorName,
    //     reference: po.poNumber,
    //     description: po.description,
    //     amount: po.estimatedCost,
    //     currency: po.currency,
    //     requiredBy: po.requiredByDate,
    //   }),
    // });

    log.info(`PO ${po.poNumber} created in accounting system (simulated)`);
    return { success: true, reference: po.poNumber, system: 'SIMULATED' };
  } catch (err) {
    log.error(`Failed to create PO: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * Submit a payment certificate to the accounting system.
 * Called ONLY after human approval via the Approval Gate.
 *
 * @param {object} certificate
 * @returns {object}
 */
async function submitPaymentCertificate(certificate) {
  log.info(`Submitting payment certificate: ${certificate.certificateNumber}`);

  try {
    log.info(`Certificate ${certificate.certificateNumber} submitted (simulated)`);
    return { success: true, reference: certificate.certificateNumber, system: 'SIMULATED' };
  } catch (err) {
    log.error(`Failed to submit certificate: ${err.message}`);
    return { success: false, error: err.message };
  }
}

/**
 * Block a payment line item in the accounting system.
 *
 * @param {string} invoiceRef
 * @param {string} lineItemCode
 * @param {string} reason
 * @returns {object}
 */
async function blockPaymentLineItem(invoiceRef, lineItemCode, reason) {
  log.info(`Blocking payment line: ${invoiceRef} / ${lineItemCode} — ${reason}`);
  return { success: true, blocked: true, invoiceRef, lineItemCode, reason, system: 'SIMULATED' };
}

/**
 * Release a previously blocked payment line item.
 *
 * @param {string} invoiceRef
 * @param {string} lineItemCode
 * @returns {object}
 */
async function releasePaymentLineItem(invoiceRef, lineItemCode) {
  log.info(`Releasing payment line: ${invoiceRef} / ${lineItemCode}`);
  return { success: true, released: true, invoiceRef, lineItemCode, system: 'SIMULATED' };
}

module.exports = {
  createPurchaseOrder,
  submitPaymentCertificate,
  blockPaymentLineItem,
  releasePaymentLineItem,
};
