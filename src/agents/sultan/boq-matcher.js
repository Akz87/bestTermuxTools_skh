/**
 * Sultan Agent — BoQ Matcher
 *
 * Links Bill of Quantities line items to:
 *   - Evidence requirements (what proof is needed)
 *   - Payment applications (what the subcontractor is claiming)
 *   - Physical progress (what has actually been done)
 *
 * This is the bridge between the financial world and the physical site.
 */

const { createLogger } = require('../../utils/logger');
const log = createLogger('SULTAN:BOQ');

/**
 * @typedef {Object} BoQLineItem
 * @property {string} code          — e.g. "DW-FL12-001"
 * @property {string} description   — e.g. "Drywall ceiling closure — Floor 12"
 * @property {string} unit          — e.g. "m²"
 * @property {number} quantity
 * @property {number} rate          — unit rate in ZAR
 * @property {number} totalValue    — quantity × rate
 * @property {string} trade         — e.g. "DRYWALL"
 * @property {string} subcontractor
 */

/**
 * @typedef {Object} PaymentLineItem
 * @property {string} boqCode
 * @property {number} claimedQuantity
 * @property {number} claimedAmount
 * @property {number} previouslyCertified
 * @property {number} thisCertificate
 * @property {'PENDING_EVIDENCE'|'EVIDENCE_COMPLETE'|'BLOCKED'|'APPROVED'|'PAID'} status
 */

/** @type {Map<string, BoQLineItem>} */
const boqRegister = new Map();

/**
 * Load the Bill of Quantities.
 * @param {BoQLineItem[]} items
 */
function loadBoQ(items) {
  boqRegister.clear();
  for (const item of items) {
    item.totalValue = (item.quantity || 0) * (item.rate || 0);
    boqRegister.set(item.code, item);
  }
  log.info(`Loaded ${items.length} BoQ line items`);
}

/**
 * Get a BoQ line item by code.
 * @param {string} code
 * @returns {BoQLineItem|null}
 */
function getLineItem(code) {
  return boqRegister.get(code) || null;
}

/**
 * Get all BoQ line items.
 */
function getAllLineItems() {
  return Array.from(boqRegister.values());
}

/**
 * Get BoQ items for a specific subcontractor.
 * @param {string} subcontractor
 */
function getBySubcontractor(subcontractor) {
  return Array.from(boqRegister.values()).filter((i) => i.subcontractor === subcontractor);
}

/**
 * Calculate the total contract value.
 */
function getTotalContractValue() {
  let total = 0;
  for (const item of boqRegister.values()) {
    total += item.totalValue;
  }
  return total;
}

module.exports = { loadBoQ, getLineItem, getAllLineItems, getBySubcontractor, getTotalContractValue };
