/**
 * ═══════════════════════════════════════════════════════════════════
 *  ENGINEER AGENT — Blueprint Version Control
 * ═══════════════════════════════════════════════════════════════════
 *
 * Core Function:
 *   Prevents physical clashes and rework by strictly controlling
 *   what drawings the site teams can see.
 *
 * Data Inputs:
 *   - Central cloud drive (architects, MEP engineers drop drawings)
 *
 * Execution Logic:
 *   1. Monitor cloud drive for new drawing uploads
 *   2. When a new revision arrives → lock & archive the old one
 *   3. Digitally wipe the superseded revision from every site tablet
 *   4. If anyone tries to open the old PDF → HARD STOP
 */

const eventBus = require('../../core/event-bus');
const { createLogger } = require('../../utils/logger');
const drawingMonitor = require('./drawing-monitor');
const versionController = require('./version-controller');
const hardStop = require('./hard-stop');

const log = createLogger('ENGINEER');

/**
 * Initialise the Engineer agent.
 */
function init() {
  log.info('Engineer agent initialising...');

  // When a drawing is superseded, trigger version control actions
  eventBus.on('engineer:drawing-superseded', (payload) => {
    versionController.handleSuperseded(payload);
  });

  // Listen for cloud drive upload events from the integration layer
  eventBus.on('integration:drawing-uploaded', (payload) => {
    drawingMonitor.processUpload(payload);
  });

  log.info('Engineer agent ready ✓');
}

/**
 * Get agent status for dashboard.
 */
function getStatus() {
  const drawings = drawingMonitor.getAllDrawings();
  const pendingWipes = versionController.getPendingWipes();
  const archived = versionController.getArchive();

  return {
    agent: 'ENGINEER',
    currentDrawings: drawings.length,
    archivedRevisions: archived.length,
    pendingWipes: pendingWipes.length,
    drawingsByDiscipline: drawings.reduce((acc, d) => {
      acc[d.discipline] = (acc[d.discipline] || 0) + 1;
      return acc;
    }, {}),
  };
}

module.exports = {
  init,
  getStatus,
  processUpload: drawingMonitor.processUpload,
  checkAccess: hardStop.checkAccess,
  getCurrentRevision: drawingMonitor.getCurrentRevision,
  getAllDrawings: drawingMonitor.getAllDrawings,
  getRevisionHistory: drawingMonitor.getRevisionHistory,
  confirmWipe: versionController.confirmWipe,
};
