/**
 * ═══════════════════════════════════════════════════════════════════
 *  SENTINEL AGENT — Site Risk & Contract Compliance
 * ═══════════════════════════════════════════════════════════════════
 *
 * Core Function:
 *   Monitors external variables that threaten the critical path
 *   and automatically drafts the legal paperwork to protect
 *   the profit margin.
 *
 * Data Inputs:
 *   - Live Cape Town weather APIs
 *   - Biometric turnstile data at site gates
 *
 * Execution Logic:
 *   1. Poll weather API → detect rain/wind/heat events
 *   2. Read turnstile data → detect subcontractor absences
 *   3. Auto-draft JBCC/FIDIC delay claims (weather)
 *   4. Auto-draft early warning notices (subcontractor absence)
 *   5. All paperwork held in PENDING_APPROVAL until human approves
 */

const eventBus = require('../../core/event-bus');
const { createLogger } = require('../../utils/logger');
const weatherMonitor = require('./weather-monitor');
const turnstileMonitor = require('./turnstile-monitor');
const claimGenerator = require('./claim-generator');

const log = createLogger('SENTINEL');

/**
 * Initialise the Sentinel agent.
 */
function init() {
  log.info('Sentinel agent initialising...');

  // When weather data arrives from the integration layer
  eventBus.on('integration:weather-data', (payload) => {
    weatherMonitor.processWeatherData(payload);
  });

  // When turnstile data arrives from the integration layer
  eventBus.on('integration:turnstile-data', (payload) => {
    turnstileMonitor.processClockIns(payload.records || []);
  });

  // When a weather alert is triggered, auto-draft a claim
  eventBus.on('sentinel:weather-alert', (payload) => {
    claimGenerator.draftWeatherClaim(
      payload,
      'JBCC', // default contract form
      ['Critical path activities — to be specified by programme manager'],
      1
    );
  });

  log.info('Sentinel agent ready ✓');
}

/**
 * Get agent status for dashboard.
 */
function getStatus() {
  const latest = weatherMonitor.getLatest();
  const attendance = turnstileMonitor.getAttendanceSummary();

  return {
    agent: 'SENTINEL',
    latestWeather: latest,
    attendance,
  };
}

module.exports = {
  init,
  getStatus,
  processWeatherData: weatherMonitor.processWeatherData,
  processClockIns: turnstileMonitor.processClockIns,
  registerCriticalTrades: turnstileMonitor.registerCriticalTrades,
  getWeatherHistory: weatherMonitor.getHistory,
  getAttendanceSummary: turnstileMonitor.getAttendanceSummary,
};
