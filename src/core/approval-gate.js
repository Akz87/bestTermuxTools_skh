/**
 * i-Sultan OS — Approval Gate (Shadow Mode Enforcement)
 *
 * THE CORE SAFETY MECHANISM.
 *
 * Every outbound action that touches real money, legal contracts, or
 * external systems MUST pass through this gate.
 *
 * Flow:
 *   1. Agent calls `submit(agent, action, payload, executeFn)`
 *   2. Gate creates a PENDING_APPROVAL audit entry
 *   3. Gate emits 'approval:pending' on the event bus (dashboard picks this up)
 *   4. Human reviews on dashboard and clicks APPROVE or REJECT
 *   5. If APPROVED → executeFn() is called and result is logged
 *   6. If REJECTED → action is discarded and logged
 *
 * Nothing leaves the system without a human click.
 */

const config = require('../config');
const auditLog = require('./audit-log');
const eventBus = require('./event-bus');
const { createLogger } = require('../utils/logger');
const log = createLogger('APPROVAL-GATE');

/**
 * Pending actions awaiting human approval.
 * Key: audit entry ID → { executeFn, agent, action, payload }
 * @type {Map<string, object>}
 */
const pendingQueue = new Map();

/**
 * Submit an action for human approval.
 *
 * @param {string}   agent     — originating agent name
 * @param {string}   action    — human-readable action label
 * @param {object}   payload   — all data the human needs to review
 * @param {Function} executeFn — called ONLY after human approves
 * @returns {object} the audit entry (status: PENDING_APPROVAL)
 */
function submit(agent, action, payload, executeFn) {
  if (!config.shadowMode) {
    // Shadow mode disabled (test env only) — execute immediately
    log.warn('Shadow mode OFF — auto-executing action', { agent, action });
    const entry = auditLog.record(agent, action, payload, 'APPROVED');
    try {
      const result = executeFn(payload);
      entry.executionResult = result;
    } catch (err) {
      entry.executionError = err.message;
      log.error(`Execution failed: ${err.message}`);
    }
    return entry;
  }

  // Normal path — hold for human approval
  const entry = auditLog.record(agent, action, payload, 'PENDING_APPROVAL');
  pendingQueue.set(entry.id, { executeFn, agent, action, payload });

  eventBus.emit('approval:pending', {
    id: entry.id,
    agent,
    action,
    summary: payload.summary || `${agent} requests approval for: ${action}`,
  });

  log.info(`Action queued for approval: ${action}`, { id: entry.id, agent });
  return entry;
}

/**
 * Human approves a pending action.
 * @param {string} entryId — the audit entry ID
 * @returns {object|null} updated audit entry, or null if not found
 */
function approve(entryId) {
  const pending = pendingQueue.get(entryId);
  if (!pending) {
    log.warn(`Approve called for unknown/already-processed entry: ${entryId}`);
    return null;
  }

  const entry = auditLog.updateStatus(entryId, 'APPROVED');
  pendingQueue.delete(entryId);

  try {
    const result = pending.executeFn(pending.payload);
    entry.executionResult = result;
    log.info(`Action APPROVED and executed: ${pending.action}`, { id: entryId });
  } catch (err) {
    entry.executionError = err.message;
    log.error(`Approved action failed during execution: ${err.message}`, { id: entryId });
  }

  eventBus.emit('approval:approved', { id: entryId, agent: pending.agent, action: pending.action });
  return entry;
}

/**
 * Human rejects a pending action.
 * @param {string} entryId
 * @param {string} reason — why the human rejected
 * @returns {object|null}
 */
function reject(entryId, reason = '') {
  const pending = pendingQueue.get(entryId);
  if (!pending) {
    log.warn(`Reject called for unknown/already-processed entry: ${entryId}`);
    return null;
  }

  const entry = auditLog.updateStatus(entryId, 'REJECTED');
  entry.rejectionReason = reason;
  pendingQueue.delete(entryId);

  log.info(`Action REJECTED: ${pending.action}`, { id: entryId, reason });
  eventBus.emit('approval:rejected', { id: entryId, agent: pending.agent, action: pending.action, reason });
  return entry;
}

/**
 * List all currently pending approvals (for dashboard).
 */
function listPending() {
  const result = [];
  for (const [id, item] of pendingQueue) {
    const entry = auditLog.findById(id);
    result.push({
      id,
      agent: item.agent,
      action: item.action,
      payload: item.payload,
      submittedAt: entry?.ts,
    });
  }
  return result;
}

module.exports = { submit, approve, reject, listPending };
