/**
 * Quartermaster Agent — Lead Time Engine
 *
 * Calculates procurement trigger dates by working backwards from the
 * scheduled installation date, subtracting vendor lead times.
 *
 * Example:
 *   Fire pump manifold install date = Day 80
 *   Fabrication lead time = 56 days (8 weeks)
 *   → PO must be issued by Day 24 at the latest
 *   → If today is Day 20, this is URGENT
 */

const { createLogger } = require('../../utils/logger');
const log = createLogger('QM:LEAD-TIME');

/**
 * @typedef {Object} VendorLeadTime
 * @property {string} materialCode — BoQ item code
 * @property {string} description
 * @property {number} leadTimeDays — fabrication + delivery time
 * @property {string} vendorName
 */

/**
 * @typedef {Object} ProcurementTrigger
 * @property {string} taskId
 * @property {string} taskName
 * @property {string} materialCode
 * @property {string} description
 * @property {string} installDate     — when the item must be on site
 * @property {string} orderByDate     — latest date to issue PO
 * @property {number} leadTimeDays
 * @property {string} vendorName
 * @property {'OVERDUE'|'URGENT'|'ON_TRACK'} urgency
 * @property {number} daysUntilDeadline
 */

/**
 * In-memory vendor lead-time database.
 * In production, this reads from the BoQ / ERP system.
 * @type {VendorLeadTime[]}
 */
const vendorLeadTimes = [];

/**
 * Register vendor lead times (loaded from BoQ or manual entry).
 * @param {VendorLeadTime[]} items
 */
function loadLeadTimes(items) {
  vendorLeadTimes.length = 0;
  vendorLeadTimes.push(...items);
  log.info(`Loaded ${items.length} vendor lead-time records`);
}

/**
 * Get the lead time for a specific material code.
 * @param {string} materialCode
 * @returns {VendorLeadTime|null}
 */
function getLeadTime(materialCode) {
  return vendorLeadTimes.find((v) => v.materialCode === materialCode) || null;
}

/**
 * Calculate procurement triggers for a set of schedule tasks.
 *
 * For each task, look up the required materials in the lead-time DB,
 * subtract the lead time from the install date, and flag urgency.
 *
 * @param {import('./schedule-parser').ScheduleTask[]} tasks
 * @param {Array<{taskId: string, materialCode: string}>} taskMaterials — mapping of tasks to required materials
 * @returns {ProcurementTrigger[]}
 */
function calculateTriggers(tasks, taskMaterials) {
  const now = new Date();
  const triggers = [];

  for (const mapping of taskMaterials) {
    const task = tasks.find((t) => t.id === mapping.taskId);
    const lead = getLeadTime(mapping.materialCode);
    if (!task || !lead || !task.startDate) continue;

    const installDate = new Date(task.startDate);
    const orderByDate = new Date(installDate.getTime() - lead.leadTimeDays * 24 * 60 * 60 * 1000);
    const daysUntilDeadline = Math.ceil((orderByDate.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));

    let urgency = 'ON_TRACK';
    if (daysUntilDeadline < 0) urgency = 'OVERDUE';
    else if (daysUntilDeadline <= 7) urgency = 'URGENT';

    triggers.push({
      taskId: task.id,
      taskName: task.name,
      materialCode: mapping.materialCode,
      description: lead.description,
      installDate: installDate.toISOString(),
      orderByDate: orderByDate.toISOString(),
      leadTimeDays: lead.leadTimeDays,
      vendorName: lead.vendorName,
      urgency,
      daysUntilDeadline,
    });
  }

  const overdue = triggers.filter((t) => t.urgency === 'OVERDUE').length;
  const urgent = triggers.filter((t) => t.urgency === 'URGENT').length;
  log.info(`Calculated ${triggers.length} procurement triggers (${overdue} overdue, ${urgent} urgent)`);

  return triggers;
}

module.exports = { loadLeadTimes, getLeadTime, calculateTriggers };
