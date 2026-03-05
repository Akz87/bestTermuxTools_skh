/**
 * Sentinel Agent — Claim Generator
 *
 * Automatically drafts JBCC or FIDIC weather delay claims when
 * external variables threaten the critical path.
 *
 * Every claim is held in PENDING_APPROVAL — a human must review
 * and approve before it is submitted to the principal agent.
 *
 * The claim includes:
 *   - Exact weather data as evidence
 *   - Affected programme activities
 *   - Contractual clause references
 *   - Requested extension of time
 */

const approvalGate = require('../../core/approval-gate');
const eventBus = require('../../core/event-bus');
const auditLog = require('../../core/audit-log');
const { createLogger } = require('../../utils/logger');

const log = createLogger('SENTINEL:CLAIMS');

/**
 * @typedef {Object} DelayClaim
 * @property {string} claimNumber
 * @property {string} claimType       — 'WEATHER_DELAY' | 'SUBCONTRACTOR_DELAY'
 * @property {string} contractForm    — 'JBCC' | 'FIDIC'
 * @property {string} clauseReference
 * @property {string} subject
 * @property {string} narrative
 * @property {object} evidence
 * @property {number} requestedExtensionDays
 * @property {string} draftedAt
 */

let claimCounter = 100;

/**
 * Draft a weather delay claim based on weather alert data.
 *
 * @param {object} weatherAlert — from sentinel:weather-alert event
 * @param {string} contractForm — 'JBCC' or 'FIDIC'
 * @param {string[]} affectedActivities — list of affected programme activities
 * @param {number} requestedExtensionDays
 * @returns {object} audit entry
 */
function draftWeatherClaim(weatherAlert, contractForm = 'JBCC', affectedActivities = [], requestedExtensionDays = 1) {
  claimCounter += 1;
  const claimNumber = `CLM-W-${claimCounter}`;

  const clauseRef = contractForm === 'JBCC'
    ? 'JBCC 2000 Clause 29.1 — Extension of the Construction Period (Inclement Weather)'
    : 'FIDIC 1999 Clause 8.4 — Extension of Time for Completion';

  const alertTypes = weatherAlert.alerts.map((a) => a.type).join(', ');
  const snapshot = weatherAlert.snapshot;

  const claim = {
    claimNumber,
    claimType: 'WEATHER_DELAY',
    contractForm,
    clauseReference: clauseRef,
    subject: `Weather Delay Claim ${claimNumber}: ${alertTypes}`,
    narrative: [
      `CLAIM FOR EXTENSION OF TIME — ${contractForm}`,
      `Claim Reference: ${claimNumber}`,
      `Date: ${new Date().toISOString().split('T')[0]}`,
      ``,
      `1. CONTRACTUAL BASIS`,
      `   This claim is submitted in terms of ${clauseRef}.`,
      ``,
      `2. WEATHER EVENT`,
      `   Date/Time: ${snapshot.ts}`,
      `   Location: ${snapshot.city}`,
      `   Conditions: ${snapshot.description}`,
      `   Rainfall: ${snapshot.rainfallMm} mm`,
      `   Wind Speed: ${snapshot.windSpeedKmh} km/h`,
      `   Temperature: ${snapshot.tempC}°C`,
      `   Humidity: ${snapshot.humidity}%`,
      ``,
      `3. IMPACT ON PROGRAMME`,
      `   The following critical path activities were directly affected:`,
      ...affectedActivities.map((a) => `   - ${a}`),
      ``,
      `4. EXTENSION REQUESTED`,
      `   ${requestedExtensionDays} working day(s)`,
      ``,
      `5. EVIDENCE`,
      `   Weather data sourced from ${snapshot.source} (attached).`,
      `   Site photographs and daily diary entries to follow.`,
    ].join('\n'),
    evidence: {
      weatherSnapshot: snapshot,
      alerts: weatherAlert.alerts,
      affectedActivities,
    },
    requestedExtensionDays,
    draftedAt: new Date().toISOString(),
    summary: `Weather Delay Claim ${claimNumber}: ${alertTypes} — requesting ${requestedExtensionDays} day(s) extension`,
  };

  log.info(`Drafting weather claim: ${claimNumber}`);

  const entry = approvalGate.submit(
    'SENTINEL',
    'WEATHER_DELAY_CLAIM',
    claim,
    (approved) => {
      log.info(`Claim APPROVED — submitting to principal agent: ${approved.claimNumber}`);
      eventBus.emit('sentinel:claim-submitted', { claimNumber: approved.claimNumber, type: 'WEATHER_DELAY' });
      return { submitted: true, claimNumber: approved.claimNumber };
    }
  );

  eventBus.emit('sentinel:claim-drafted', { claimNumber, type: 'WEATHER_DELAY', entryId: entry.id });
  return entry;
}

module.exports = { draftWeatherClaim };
