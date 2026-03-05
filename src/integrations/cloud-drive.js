/**
 * i-Sultan OS — Cloud Drive Integration Adapter
 *
 * Monitors the central cloud drive (Google Drive, SharePoint, Dropbox)
 * where architects and MEP engineers upload their drawings.
 *
 * When a new file is detected, it emits an event for the Engineer agent.
 *
 * In production, this uses the cloud provider's webhook/watch API.
 * For the prototype, it polls a local directory.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config');
const eventBus = require('../core/event-bus');
const { createLogger } = require('../utils/logger');

const log = createLogger('INT:CLOUD-DRIVE');

/** @type {Map<string, string>} filePath → checksum */
const knownFiles = new Map();

/** Polling interval handle */
let pollInterval = null;

/**
 * Extract drawing metadata from filename.
 * Convention: DISCIPLINE-DRAWINGNUM-RevX.pdf
 * Example: HVAC-FL12-001-RevC.pdf
 *
 * @param {string} filename
 * @returns {object}
 */
function parseDrawingFilename(filename) {
  const base = path.basename(filename, path.extname(filename));
  const parts = base.split('-');

  // Try to extract revision (last part starting with "Rev")
  let revision = 'Rev A';
  const revIdx = parts.findIndex((p) => p.toLowerCase().startsWith('rev'));
  if (revIdx >= 0) {
    revision = parts.splice(revIdx, 1)[0];
  }

  const discipline = parts[0] || 'UNKNOWN';
  const drawingNumber = parts.join('-') || base;

  return { drawingNumber, revision, discipline };
}

/**
 * Calculate file checksum for change detection.
 * @param {string} filePath
 * @returns {string}
 */
function fileChecksum(filePath) {
  const content = fs.readFileSync(filePath);
  return crypto.createHash('md5').update(content).digest('hex');
}

/**
 * Scan the cloud drive directory for new or changed drawings.
 * Emits 'integration:drawing-uploaded' for each new file.
 */
function scanDirectory() {
  const basePath = config.integrations.cloudDriveBasePath;

  if (!fs.existsSync(basePath)) {
    log.debug(`Cloud drive path does not exist: ${basePath}`);
    return;
  }

  const files = fs.readdirSync(basePath).filter((f) => {
    const ext = path.extname(f).toLowerCase();
    return ['.pdf', '.dwg', '.dxf', '.png', '.jpg'].includes(ext);
  });

  for (const file of files) {
    const fullPath = path.join(basePath, file);
    const checksum = fileChecksum(fullPath);

    if (knownFiles.get(fullPath) === checksum) continue; // unchanged

    knownFiles.set(fullPath, checksum);
    const meta = parseDrawingFilename(file);

    log.info(`New/changed drawing detected: ${file}`);

    eventBus.emit('integration:drawing-uploaded', {
      id: `DWG-${Date.now()}`,
      drawingNumber: meta.drawingNumber,
      revision: meta.revision,
      discipline: meta.discipline,
      filePath: fullPath,
      checksum,
      uploadedBy: 'CLOUD_DRIVE_SYNC',
    });
  }
}

/**
 * Start polling the cloud drive directory.
 */
function startPolling() {
  const intervalMs = config.engineer.cloudDrivePollIntervalMs;
  log.info(`Starting cloud drive polling (every ${intervalMs / 1000}s)`);
  scanDirectory(); // initial scan
  pollInterval = setInterval(scanDirectory, intervalMs);
}

/**
 * Stop polling.
 */
function stopPolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
    log.info('Cloud drive polling stopped');
  }
}

/**
 * Manually trigger a drawing upload event (for API-based uploads).
 * @param {object} drawingData
 */
function ingestDrawing(drawingData) {
  eventBus.emit('integration:drawing-uploaded', drawingData);
}

module.exports = { scanDirectory, startPolling, stopPolling, ingestDrawing, parseDrawingFilename };
