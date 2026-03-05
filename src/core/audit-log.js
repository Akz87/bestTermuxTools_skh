/**
 * i-Sultan OS — Immutable Audit Log
 *
 * Every agent action is recorded here with:
 *   - timestamp
 *   - agent ID
 *   - action type
 *   - payload summary
 *   - approval status (PENDING / APPROVED / REJECTED)
 *
 * In production, this backs onto a write-once database or append-only ledger.
 * For the prototype, we keep an in-memory array.
 */

const { v4: uuidv4 } = require('uuid');
const { createLogger } = require('../utils/logger');
const log = createLogger('AUDIT-LOG');

/** @type {Array<AuditEntry>} */
const entries = [];

/**
 * @typedef {Object} AuditEntry
 * @property {string} id
 * @property {string} ts
 * @property {string} agent
 * @property {string} action
 * @property {object} payload
 * @property {'PENDING_APPROVAL'|'APPROVED'|'REJECTED'|'INFO'} status
 */

/**
 * Record an auditable action.
 * @param {string} agent   — e.g. 'QUARTERMASTER'
 * @param {string} action  — e.g. 'DRAFT_PURCHASE_ORDER'
 * @param {object} payload — action-specific data
 * @param {'PENDING_APPROVAL'|'APPROVED'|'REJECTED'|'INFO'} status
 * @returns {AuditEntry}
 */
function record(agent, action, payload = {}, status = 'INFO') {
  const entry = {
    id: uuidv4(),
    ts: new Date().toISOString(),
    agent,
    action,
    payload,
    status,
  };
  entries.push(entry);
  log.info(`[${status}] ${agent} → ${action}`, { id: entry.id });
  return entry;
}

/**
 * Retrieve audit entries, optionally filtered.
 */
function query({ agent, status, limit = 100 } = {}) {
  let result = entries;
  if (agent) result = result.filter((e) => e.agent === agent);
  if (status) result = result.filter((e) => e.status === status);
  return result.slice(-limit);
}

/**
 * Find a single entry by ID.
 */
function findById(id) {
  return entries.find((e) => e.id === id) || null;
}

/**
 * Update the status of an existing entry (approve / reject).
 */
function updateStatus(id, newStatus) {
  const entry = findById(id);
  if (!entry) return null;
  entry.status = newStatus;
  entry.statusUpdatedAt = new Date().toISOString();
  log.info(`Status updated → ${newStatus}`, { id });
  return entry;
}

module.exports = { record, query, findById, updateStatus };
