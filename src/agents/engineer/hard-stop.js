/**
 * Engineer Agent — Hard Stop
 *
 * When a subcontractor tries to open a superseded drawing on their
 * site tablet, this module throws a HARD STOP.
 *
 * The screen blocks access entirely — you cannot build off yesterday's drawing.
 *
 * This module exposes a validation endpoint that the tablet app calls
 * before rendering any drawing PDF.
 */

const { getCurrentRevision } = require('./drawing-monitor');
const auditLog = require('../../core/audit-log');
const eventBus = require('../../core/event-bus');
const { createLogger } = require('../../utils/logger');

const log = createLogger('ENG:HARD-STOP');

/**
 * @typedef {Object} AccessCheckResult
 * @property {boolean} allowed
 * @property {string} drawingNumber
 * @property {string} requestedRevision
 * @property {string|null} currentRevision
 * @property {string|null} reason
 */

/**
 * Check if a subcontractor is allowed to view a specific drawing revision.
 *
 * Returns allowed:true ONLY if the requested revision matches the
 * current registered revision. Otherwise → HARD STOP.
 *
 * @param {string} drawingNumber
 * @param {string} requestedRevision
 * @param {string} requestedBy — subcontractor / user ID
 * @param {string} deviceId    — tablet device ID
 * @returns {AccessCheckResult}
 */
function checkAccess(drawingNumber, requestedRevision, requestedBy = '', deviceId = '') {
  const current = getCurrentRevision(drawingNumber);

  // Drawing not in registry — allow (may be a non-controlled document)
  if (!current) {
    return {
      allowed: true,
      drawingNumber,
      requestedRevision,
      currentRevision: null,
      reason: 'Drawing not in version control registry',
    };
  }

  // Revision matches current — allow
  if (current.revision === requestedRevision) {
    return {
      allowed: true,
      drawingNumber,
      requestedRevision,
      currentRevision: current.revision,
      reason: null,
    };
  }

  // ═══ HARD STOP ═══
  // Requested revision does NOT match current — block access
  log.warn(`HARD STOP: ${requestedBy} tried to open ${drawingNumber} ${requestedRevision} (current: ${current.revision})`);

  auditLog.record('ENGINEER', 'HARD_STOP_TRIGGERED', {
    drawingNumber,
    requestedRevision,
    currentRevision: current.revision,
    requestedBy,
    deviceId,
  }, 'INFO');

  eventBus.emit('engineer:hard-stop', {
    drawingNumber,
    requestedRevision,
    currentRevision: current.revision,
    requestedBy,
    deviceId,
  });

  return {
    allowed: false,
    drawingNumber,
    requestedRevision,
    currentRevision: current.revision,
    reason: `HARD STOP — This drawing has been superseded. Current revision is ${current.revision}. You cannot build off revision ${requestedRevision}.`,
  };
}

module.exports = { checkAccess };
