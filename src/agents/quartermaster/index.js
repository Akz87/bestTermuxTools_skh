/**
 * ═══════════════════════════════════════════════════════════════════
 *  QUARTERMASTER AGENT — Supply Chain Logic
 * ═══════════════════════════════════════════════════════════════════
 *
 * Core Function:
 *   Controls the master schedule and long-lead procurement.
 *   Runs a digital simulation exactly 40 days ahead of the physical site.
 *
 * Data Inputs:
 *   - MS Project master schedule
 *   - Bill of Quantities (BoQ)
 *   - Vendor lead times
 *
 * Execution Logic:
 *   1. Parse the master schedule
 *   2. Filter tasks within the 40-day lookahead window
 *   3. Calculate procurement trigger dates (install date − lead time)
 *   4. Auto-draft purchase orders for urgent items
 *   5. Hold all POs in PENDING_APPROVAL until human approves
 */

const config = require('../../config');
const eventBus = require('../../core/event-bus');
const { createLogger } = require('../../utils/logger');
const { parseSchedule, filterLookaheadWindow } = require('./schedule-parser');
const { loadLeadTimes, calculateTriggers } = require('./lead-time-engine');
const { batchDraftUrgent } = require('./procurement-drafter');

const log = createLogger('QUARTERMASTER');

/** In-memory state */
let currentTasks = [];
let currentTriggers = [];
let taskMaterialMappings = [];

/**
 * Initialise the Quartermaster agent.
 * Subscribes to relevant events and loads initial data.
 */
function init() {
  log.info('Quartermaster agent initialising...', {
    lookaheadDays: config.quartermaster.lookaheadDays,
  });

  // Listen for schedule updates from the MS Project integration
  eventBus.on('integration:schedule-updated', (payload) => {
    log.info('Received updated master schedule');
    runCycle(payload.schedule, payload.taskMaterials);
  });

  // Listen for lead-time data updates
  eventBus.on('integration:lead-times-updated', (payload) => {
    loadLeadTimes(payload.leadTimes);
  });

  log.info('Quartermaster agent ready ✓');
}

/**
 * Run a full procurement cycle:
 *   parse → filter → calculate → draft
 *
 * @param {object} rawSchedule
 * @param {Array<{taskId: string, materialCode: string}>} materials
 */
function runCycle(rawSchedule, materials) {
  log.info('── Running procurement cycle ──');

  // 1. Parse the schedule
  currentTasks = parseSchedule(rawSchedule);

  // 2. Filter to lookahead window
  const upcoming = filterLookaheadWindow(currentTasks, config.quartermaster.lookaheadDays);

  // 3. Store material mappings
  if (materials) taskMaterialMappings = materials;

  // 4. Calculate procurement triggers
  currentTriggers = calculateTriggers(upcoming, taskMaterialMappings);

  // 5. Auto-draft POs for overdue/urgent items
  const entries = batchDraftUrgent(currentTriggers);

  eventBus.emit('quartermaster:cycle-complete', {
    tasksAnalysed: upcoming.length,
    triggersFound: currentTriggers.length,
    posDrafted: entries.length,
  });

  log.info('── Procurement cycle complete ──');
  return { tasks: upcoming, triggers: currentTriggers, entries };
}

/**
 * Get current state (for dashboard).
 */
function getStatus() {
  return {
    agent: 'QUARTERMASTER',
    lookaheadDays: config.quartermaster.lookaheadDays,
    tasksLoaded: currentTasks.length,
    activeTriggers: currentTriggers.length,
    overdue: currentTriggers.filter((t) => t.urgency === 'OVERDUE').length,
    urgent: currentTriggers.filter((t) => t.urgency === 'URGENT').length,
    onTrack: currentTriggers.filter((t) => t.urgency === 'ON_TRACK').length,
  };
}

module.exports = { init, runCycle, getStatus, getCurrentTriggers: () => currentTriggers };
