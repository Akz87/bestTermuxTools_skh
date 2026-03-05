/**
 * Quartermaster Agent — Schedule Parser
 *
 * Reads the MS Project master schedule (XML export or CSV) and extracts
 * tasks with their planned start dates, durations, and dependencies.
 *
 * In production, this integrates with the MS Project adapter.
 * For the prototype, it works with a normalised JSON representation.
 */

const { createLogger } = require('../../utils/logger');
const log = createLogger('QM:SCHEDULE-PARSER');

/**
 * @typedef {Object} ScheduleTask
 * @property {string} id          — unique task ID from MS Project
 * @property {string} name        — task name (e.g. "Install fire pump manifold — Floor 12")
 * @property {string} startDate   — ISO date string
 * @property {number} durationDays
 * @property {string[]} predecessors — IDs of predecessor tasks
 * @property {string} wbsCode     — Work Breakdown Structure code
 * @property {boolean} isCriticalPath
 * @property {object} resources   — assigned resources / trades
 */

/**
 * Parse a normalised schedule payload into ScheduleTask objects.
 * Accepts the output of the MS Project integration adapter.
 *
 * @param {object} rawSchedule — { tasks: [...] }
 * @returns {ScheduleTask[]}
 */
function parseSchedule(rawSchedule) {
  if (!rawSchedule || !Array.isArray(rawSchedule.tasks)) {
    log.warn('Empty or malformed schedule received');
    return [];
  }

  const tasks = rawSchedule.tasks.map((t) => ({
    id: String(t.id || t.uid || t.taskId),
    name: t.name || t.taskName || 'Unnamed Task',
    startDate: t.startDate || t.start || null,
    durationDays: parseInt(t.durationDays || t.duration, 10) || 0,
    predecessors: Array.isArray(t.predecessors) ? t.predecessors.map(String) : [],
    wbsCode: t.wbsCode || t.wbs || '',
    isCriticalPath: Boolean(t.isCriticalPath || t.critical),
    resources: t.resources || {},
  }));

  log.info(`Parsed ${tasks.length} tasks from master schedule`);
  return tasks;
}

/**
 * Filter tasks that fall within the lookahead window.
 *
 * @param {ScheduleTask[]} tasks
 * @param {number} lookaheadDays — e.g. 40
 * @returns {ScheduleTask[]} tasks starting within the window
 */
function filterLookaheadWindow(tasks, lookaheadDays) {
  const now = new Date();
  const horizon = new Date(now.getTime() + lookaheadDays * 24 * 60 * 60 * 1000);

  const upcoming = tasks.filter((t) => {
    if (!t.startDate) return false;
    const start = new Date(t.startDate);
    return start >= now && start <= horizon;
  });

  log.info(`${upcoming.length} tasks within ${lookaheadDays}-day lookahead window`);
  return upcoming;
}

module.exports = { parseSchedule, filterLookaheadWindow };
