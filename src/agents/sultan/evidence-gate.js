/**
 * Sultan Agent — Evidence Gate
 *
 * Validates that physical evidence exists before a payment line item
 * can be released. Evidence types:
 *
 *   - Geo-tagged photos from site foremen
 *   - SANS pressure test results
 *   - Inspection sign-offs
 *   - Hold-point clearance certificates
 *
 * If the required evidence is missing → the payment line item is
 * PHYSICALLY BLOCKED. No verified evidence = no money moves.
 */

const { isWithinSiteRadius } = require('../../utils/geo');
const auditLog = require('../../core/audit-log');
const eventBus = require('../../core/event-bus');
const { createLogger } = require('../../utils/logger');

const log = createLogger('SULTAN:EVIDENCE');

/**
 * @typedef {Object} EvidenceItem
 * @property {string} id
 * @property {string} boqLineItem    — BoQ reference
 * @property {string} type           — 'PHOTO' | 'TEST_RESULT' | 'INSPECTION' | 'HOLD_POINT'
 * @property {string} description
 * @property {string} submittedBy
 * @property {string} submittedAt
 * @property {object} geoTag         — { lat, lng } for photos
 * @property {string} filePath       — path to uploaded file
 * @property {'PENDING_REVIEW'|'ACCEPTED'|'REJECTED'} status
 */

/**
 * @typedef {Object} EvidenceRequirement
 * @property {string} boqLineItem
 * @property {string} description
 * @property {Array<{type: string, description: string}>} requiredEvidence
 */

/** @type {Map<string, EvidenceItem[]>} keyed by boqLineItem */
const evidenceStore = new Map();

/** @type {Map<string, EvidenceRequirement>} keyed by boqLineItem */
const requirementRegistry = new Map();

/**
 * Register evidence requirements for BoQ line items.
 * @param {EvidenceRequirement[]} requirements
 */
function registerRequirements(requirements) {
  for (const req of requirements) {
    requirementRegistry.set(req.boqLineItem, req);
  }
  log.info(`Registered evidence requirements for ${requirements.length} BoQ line items`);
}

/**
 * Submit evidence for a BoQ line item.
 *
 * @param {object} submission
 * @param {object} siteCoords — { lat, lng } of the project site
 * @returns {EvidenceItem}
 */
function submitEvidence(submission, siteCoords = null) {
  const item = {
    id: `EV-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    boqLineItem: submission.boqLineItem,
    type: submission.type || 'PHOTO',
    description: submission.description || '',
    submittedBy: submission.submittedBy || 'UNKNOWN',
    submittedAt: new Date().toISOString(),
    geoTag: submission.geoTag || null,
    filePath: submission.filePath || '',
    status: 'PENDING_REVIEW',
  };

  // Validate geo-tag if it's a photo and site coords are provided
  if (item.type === 'PHOTO' && item.geoTag && siteCoords) {
    const check = isWithinSiteRadius(
      item.geoTag.lat, item.geoTag.lng,
      siteCoords.lat, siteCoords.lng
    );
    if (!check.withinRadius) {
      item.status = 'REJECTED';
      item.rejectionReason = `Photo geo-tag is ${check.distanceKm} km from site (max 0.5 km)`;
      log.warn(`Evidence rejected — geo-tag out of range: ${check.distanceKm} km`);
    }
  }

  // Store the evidence
  if (!evidenceStore.has(item.boqLineItem)) {
    evidenceStore.set(item.boqLineItem, []);
  }
  evidenceStore.get(item.boqLineItem).push(item);

  auditLog.record('SULTAN', 'EVIDENCE_SUBMITTED', {
    id: item.id,
    boqLineItem: item.boqLineItem,
    type: item.type,
    status: item.status,
  }, 'INFO');

  eventBus.emit('sultan:evidence-submitted', { id: item.id, boqLineItem: item.boqLineItem });
  log.info(`Evidence submitted: ${item.id} for BoQ ${item.boqLineItem} (${item.type})`);

  return item;
}

/**
 * Check if all required evidence is present and accepted for a BoQ line item.
 *
 * @param {string} boqLineItem
 * @returns {{ complete: boolean, missing: string[], submitted: string[] }}
 */
function checkCompleteness(boqLineItem) {
  const requirement = requirementRegistry.get(boqLineItem);
  if (!requirement) {
    // No requirements registered — allow by default
    return { complete: true, missing: [], submitted: [] };
  }

  const evidence = (evidenceStore.get(boqLineItem) || []).filter((e) => e.status !== 'REJECTED');
  const submittedTypes = evidence.map((e) => e.type);
  const requiredTypes = requirement.requiredEvidence.map((r) => r.type);

  const missing = requiredTypes.filter((t) => !submittedTypes.includes(t));
  const complete = missing.length === 0;

  return {
    complete,
    missing: missing.map((t) => {
      const req = requirement.requiredEvidence.find((r) => r.type === t);
      return `${t}: ${req?.description || 'Required'}`;
    }),
    submitted: submittedTypes,
  };
}

/**
 * Get all evidence for a BoQ line item.
 */
function getEvidence(boqLineItem) {
  return evidenceStore.get(boqLineItem) || [];
}

module.exports = { registerRequirements, submitEvidence, checkCompleteness, getEvidence };
