/**
 * Engineer Agent — Version Controller
 *
 * When a drawing is superseded:
 *   1. Lock the old revision (prevent edits)
 *   2. Archive it to the revision history vault
 *   3. Queue a "wipe" command for all site tablets
 *
 * The wipe ensures no subcontractor can accidentally build
 * off yesterday's drawing.
 */

const auditLog = require('../../core/audit-log');
const eventBus = require('../../core/event-bus');
const { createLogger } = require('../../utils/logger');

const log = createLogger('ENG:VERSION-CTRL');

/**
 * @typedef {Object} WipeCommand
 * @property {string} id
 * @property {string} drawingNumber
 * @property {string} revision
 * @property {string} filePath
 * @property {string} issuedAt
 * @property {'PENDING'|'EXECUTED'|'CONFIRMED'} status
 * @property {string[]} targetDevices — tablet IDs that had the old drawing
 */

/** @type {WipeCommand[]} */
const wipeQueue = [];

/** @type {Map<string, object>} archived drawings */
const archive = new Map();

/**
 * Lock and archive a superseded drawing, then issue wipe commands.
 *
 * @param {object} supersededEvent — from engineer:drawing-superseded
 */
function handleSuperseded(supersededEvent) {
  const { drawingNumber, oldRevision, newRevision, oldFilePath } = supersededEvent;

  // 1. Archive the old revision
  const archiveKey = `${drawingNumber}::${oldRevision}`;
  archive.set(archiveKey, {
    drawingNumber,
    revision: oldRevision,
    filePath: oldFilePath,
    archivedAt: new Date().toISOString(),
    supersededBy: newRevision,
    locked: true,
  });

  log.info(`Archived and locked: ${drawingNumber} ${oldRevision}`);

  // 2. Issue wipe command for site tablets
  const wipeCmd = {
    id: `WIPE-${Date.now()}`,
    drawingNumber,
    revision: oldRevision,
    filePath: oldFilePath,
    issuedAt: new Date().toISOString(),
    status: 'PENDING',
    targetDevices: [], // populated by tablet management system
  };
  wipeQueue.push(wipeCmd);

  auditLog.record('ENGINEER', 'WIPE_COMMAND_ISSUED', {
    drawingNumber,
    revision: oldRevision,
    wipeId: wipeCmd.id,
  }, 'INFO');

  eventBus.emit('engineer:wipe-issued', {
    wipeId: wipeCmd.id,
    drawingNumber,
    revision: oldRevision,
  });

  log.info(`Wipe command issued: ${wipeCmd.id} for ${drawingNumber} ${oldRevision}`);
  return wipeCmd;
}

/**
 * Confirm that a tablet has wiped the superseded drawing.
 * @param {string} wipeId
 * @param {string} deviceId
 */
function confirmWipe(wipeId, deviceId) {
  const cmd = wipeQueue.find((w) => w.id === wipeId);
  if (!cmd) return null;

  if (!cmd.targetDevices.includes(deviceId)) {
    cmd.targetDevices.push(deviceId);
  }
  log.info(`Wipe confirmed: device ${deviceId} for ${cmd.drawingNumber} ${cmd.revision}`);
  return cmd;
}

/**
 * Get the archive for dashboard display.
 */
function getArchive() {
  return Array.from(archive.values());
}

/**
 * Get pending wipe commands.
 */
function getPendingWipes() {
  return wipeQueue.filter((w) => w.status === 'PENDING');
}

module.exports = { handleSuperseded, confirmWipe, getArchive, getPendingWipes };
