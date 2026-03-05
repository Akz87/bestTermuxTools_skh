/**
 * Engineer Agent — Drawing Monitor
 *
 * Watches the central cloud drive for new drawing uploads from
 * architects, structural engineers, and MEP consultants.
 *
 * When a new revision is detected, it emits an event so the
 * Version Controller can lock/archive the superseded drawing.
 */

const eventBus = require('../../core/event-bus');
const auditLog = require('../../core/audit-log');
const { createLogger } = require('../../utils/logger');

const log = createLogger('ENG:DRAWING-MONITOR');

/**
 * @typedef {Object} Drawing
 * @property {string} id
 * @property {string} drawingNumber  — e.g. "HVAC-FL12-001"
 * @property {string} revision       — e.g. "Rev C"
 * @property {string} discipline     — ARCH | STRUCT | MECH | ELEC | PLUMB | FIRE
 * @property {string} uploadedBy
 * @property {string} uploadedAt     — ISO timestamp
 * @property {string} filePath       — cloud drive path
 * @property {string} checksum       — file hash for integrity
 * @property {'CURRENT'|'SUPERSEDED'|'ARCHIVED'} status
 */

/** @type {Map<string, Drawing>} keyed by drawingNumber */
const drawingRegistry = new Map();

/** @type {Drawing[]} full history */
const drawingHistory = [];

/**
 * Process a newly uploaded drawing.
 * If a previous revision exists, emit superseded event.
 *
 * @param {object} uploadEvent — raw event from cloud drive watcher
 * @returns {Drawing}
 */
function processUpload(uploadEvent) {
  const drawing = {
    id: uploadEvent.id || `DWG-${Date.now()}`,
    drawingNumber: uploadEvent.drawingNumber,
    revision: uploadEvent.revision,
    discipline: uploadEvent.discipline || 'UNKNOWN',
    uploadedBy: uploadEvent.uploadedBy || 'UNKNOWN',
    uploadedAt: new Date().toISOString(),
    filePath: uploadEvent.filePath,
    checksum: uploadEvent.checksum || '',
    status: 'CURRENT',
  };

  // Check for existing revision
  const existing = drawingRegistry.get(drawing.drawingNumber);
  if (existing) {
    log.warn(`Superseding ${existing.drawingNumber} ${existing.revision} → ${drawing.revision}`);

    // Mark old as superseded
    existing.status = 'SUPERSEDED';
    existing.supersededAt = new Date().toISOString();
    existing.supersededBy = drawing.revision;

    eventBus.emit('engineer:drawing-superseded', {
      drawingNumber: existing.drawingNumber,
      oldRevision: existing.revision,
      newRevision: drawing.revision,
      discipline: drawing.discipline,
      oldFilePath: existing.filePath,
    });

    auditLog.record('ENGINEER', 'DRAWING_SUPERSEDED', {
      drawingNumber: existing.drawingNumber,
      oldRevision: existing.revision,
      newRevision: drawing.revision,
    }, 'INFO');
  }

  // Register the new current revision
  drawingRegistry.set(drawing.drawingNumber, drawing);
  drawingHistory.push({ ...drawing });

  eventBus.emit('engineer:drawing-registered', {
    drawingNumber: drawing.drawingNumber,
    revision: drawing.revision,
    discipline: drawing.discipline,
  });

  log.info(`Registered: ${drawing.drawingNumber} ${drawing.revision} (${drawing.discipline})`);
  return drawing;
}

/**
 * Get the current revision of a drawing.
 * @param {string} drawingNumber
 * @returns {Drawing|null}
 */
function getCurrentRevision(drawingNumber) {
  return drawingRegistry.get(drawingNumber) || null;
}

/**
 * Get all registered drawings.
 */
function getAllDrawings() {
  return Array.from(drawingRegistry.values());
}

/**
 * Get full revision history for a drawing number.
 */
function getRevisionHistory(drawingNumber) {
  return drawingHistory.filter((d) => d.drawingNumber === drawingNumber);
}

module.exports = { processUpload, getCurrentRevision, getAllDrawings, getRevisionHistory };
