/**
 * Sentinel Agent — Turnstile Monitor
 *
 * Reads biometric turnstile data from the site gates.
 * Tracks which subcontractors clocked in and flags absences
 * of critical trades that threaten the critical path.
 *
 * If a critical subcontractor fails to clock in:
 *   1. Flag the delay on the master programme
 *   2. Send an early warning notice to the principal agent
 */

const eventBus = require('../../core/event-bus');
const auditLog = require('../../core/audit-log');
const approvalGate = require('../../core/approval-gate');
const { createLogger } = require('../../utils/logger');

const log = createLogger('SENTINEL:TURNSTILE');

/**
 * @typedef {Object} ClockInRecord
 * @property {string} workerId
 * @property {string} workerName
 * @property {string} subcontractor
 * @property {string} trade          — e.g. "ELECTRICAL", "PLUMBING", "HVAC"
 * @property {string} clockInTime    — ISO timestamp
 * @property {string} gateId
 */

/**
 * @typedef {Object} CriticalTrade
 * @property {string} subcontractor
 * @property {string} trade
 * @property {number} minimumHeadcount — minimum workers expected
 * @property {boolean} isCriticalPath
 */

/** @type {ClockInRecord[]} today's clock-ins */
let todayClockIns = [];

/** @type {CriticalTrade[]} registered critical trades */
const criticalTrades = [];

/**
 * Register critical trades that must be monitored.
 * @param {CriticalTrade[]} trades
 */
function registerCriticalTrades(trades) {
  criticalTrades.length = 0;
  criticalTrades.push(...trades);
  log.info(`Registered ${trades.length} critical trades for monitoring`);
}

/**
 * Process a batch of clock-in records (from turnstile integration).
 * @param {ClockInRecord[]} records
 */
function processClockIns(records) {
  todayClockIns = records;
  log.info(`Processed ${records.length} clock-in records`);

  // Check each critical trade
  const absences = [];

  for (const ct of criticalTrades) {
    const present = todayClockIns.filter(
      (r) => r.subcontractor === ct.subcontractor && r.trade === ct.trade
    );

    if (present.length < ct.minimumHeadcount) {
      const absence = {
        subcontractor: ct.subcontractor,
        trade: ct.trade,
        expected: ct.minimumHeadcount,
        actual: present.length,
        shortfall: ct.minimumHeadcount - present.length,
        isCriticalPath: ct.isCriticalPath,
        detectedAt: new Date().toISOString(),
      };
      absences.push(absence);

      log.warn(`Subcontractor absence: ${ct.subcontractor} (${ct.trade}) — ${present.length}/${ct.minimumHeadcount} workers`);

      auditLog.record('SENTINEL', 'SUBCONTRACTOR_ABSENCE', absence, 'INFO');

      if (ct.isCriticalPath) {
        // Critical path impact — draft early warning notice
        eventBus.emit('sentinel:subcontractor-absent', absence);
        draftEarlyWarningNotice(absence);
      }
    }
  }

  if (absences.length > 0) {
    eventBus.emit('sentinel:attendance-report', {
      date: new Date().toISOString().split('T')[0],
      totalPresent: todayClockIns.length,
      absences,
    });
  }

  return { totalPresent: todayClockIns.length, absences };
}

/**
 * Draft an early warning notice for a critical subcontractor absence.
 * Held in PENDING_APPROVAL — human must approve before it's sent.
 *
 * @param {object} absence
 */
function draftEarlyWarningNotice(absence) {
  const notice = {
    type: 'EARLY_WARNING_NOTICE',
    contractClause: 'JBCC Clause 29.1 / FIDIC Clause 8.3',
    to: 'Principal Agent',
    subject: `Early Warning: ${absence.subcontractor} — Critical Path Delay Risk`,
    body: [
      `This notice is issued in terms of the contract to advise of a potential delay to the critical path.`,
      ``,
      `Subcontractor: ${absence.subcontractor}`,
      `Trade: ${absence.trade}`,
      `Expected workforce: ${absence.expected}`,
      `Actual on site: ${absence.actual}`,
      `Shortfall: ${absence.shortfall} workers`,
      ``,
      `This shortfall directly impacts the critical path programme.`,
      `Immediate remedial action is required.`,
    ].join('\n'),
    evidence: absence,
    summary: `Early Warning Notice: ${absence.subcontractor} (${absence.trade}) — ${absence.shortfall} workers short on critical path activity`,
  };

  approvalGate.submit(
    'SENTINEL',
    'EARLY_WARNING_NOTICE',
    notice,
    (approved) => {
      log.info(`Early warning notice APPROVED and sent: ${approved.subject}`);
      eventBus.emit('sentinel:notice-sent', { type: 'EARLY_WARNING', subcontractor: absence.subcontractor });
      return { sent: true, subject: approved.subject };
    }
  );
}

/**
 * Get today's attendance summary.
 */
function getAttendanceSummary() {
  const bySubcontractor = {};
  for (const r of todayClockIns) {
    const key = `${r.subcontractor}::${r.trade}`;
    bySubcontractor[key] = (bySubcontractor[key] || 0) + 1;
  }
  return {
    date: new Date().toISOString().split('T')[0],
    totalPresent: todayClockIns.length,
    bySubcontractor,
    criticalTradesMonitored: criticalTrades.length,
  };
}

module.exports = { registerCriticalTrades, processClockIns, getAttendanceSummary };
