/**
 * i-Sultan OS — MS Project Integration Adapter
 *
 * Reads MS Project schedule data and normalises it for the
 * Quartermaster agent. Supports:
 *   - MS Project XML export (.xml)
 *   - CSV export from MS Project / Excel
 *   - Direct JSON (for API-based integrations)
 *
 * The user does NOT need to learn new software.
 * i-Sultan reads their existing MS Project files.
 */

const fs = require('fs');
const path = require('path');
const config = require('../config');
const eventBus = require('../core/event-bus');
const { createLogger } = require('../utils/logger');

const log = createLogger('INT:MS-PROJECT');

/**
 * Parse a CSV schedule file into normalised task objects.
 * Expected columns: ID, Name, Start, Duration, Predecessors, WBS, Critical
 *
 * @param {string} csvContent
 * @returns {object} { tasks: [...] }
 */
function parseCSV(csvContent) {
  const lines = csvContent.trim().split('\n');
  if (lines.length < 2) return { tasks: [] };

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const tasks = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim());
    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });

    tasks.push({
      id: row.id || row.uid || String(i),
      name: row.name || row.taskname || row['task name'] || '',
      startDate: row.start || row.startdate || row['start date'] || '',
      durationDays: parseInt(row.duration || row.durationdays || '0', 10),
      predecessors: (row.predecessors || '').split(';').filter(Boolean),
      wbsCode: row.wbs || row.wbscode || '',
      isCriticalPath: ['true', 'yes', '1'].includes((row.critical || '').toLowerCase()),
      resources: {},
    });
  }

  log.info(`Parsed ${tasks.length} tasks from CSV`);
  return { tasks };
}

/**
 * Parse an MS Project XML export.
 * Simplified parser — extracts Task elements.
 *
 * @param {string} xmlContent
 * @returns {object} { tasks: [...] }
 */
function parseXML(xmlContent) {
  const tasks = [];
  const taskRegex = /<Task>([\s\S]*?)<\/Task>/g;
  let match;

  while ((match = taskRegex.exec(xmlContent)) !== null) {
    const block = match[1];
    const get = (tag) => {
      const m = block.match(new RegExp(`<${tag}>(.*?)<\/${tag}>`));
      return m ? m[1] : '';
    };

    tasks.push({
      id: get('UID') || get('ID'),
      name: get('Name'),
      startDate: get('Start'),
      durationDays: parseInt(get('Duration') || '0', 10),
      predecessors: [],
      wbsCode: get('WBS'),
      isCriticalPath: get('Critical') === '1',
      resources: {},
    });
  }

  log.info(`Parsed ${tasks.length} tasks from XML`);
  return { tasks };
}

/**
 * Load schedule from the configured file path.
 * Auto-detects format by extension.
 *
 * @param {string} [filePath] — override config path
 * @returns {object} { tasks: [...] }
 */
function loadScheduleFromFile(filePath) {
  const fp = filePath || config.integrations.msProjectFilePath;
  if (!fp) {
    log.warn('No MS Project file path configured');
    return { tasks: [] };
  }

  if (!fs.existsSync(fp)) {
    log.error(`File not found: ${fp}`);
    return { tasks: [] };
  }

  const content = fs.readFileSync(fp, 'utf-8');
  const ext = path.extname(fp).toLowerCase();

  let schedule;
  if (ext === '.xml') {
    schedule = parseXML(content);
  } else if (ext === '.csv') {
    schedule = parseCSV(content);
  } else if (ext === '.json') {
    schedule = JSON.parse(content);
  } else {
    log.warn(`Unsupported file format: ${ext}`);
    return { tasks: [] };
  }

  eventBus.emit('integration:schedule-updated', { schedule, source: fp });
  return schedule;
}

/**
 * Accept a schedule payload directly (e.g. from API upload).
 * @param {object} schedule
 */
function ingestSchedule(schedule) {
  eventBus.emit('integration:schedule-updated', { schedule, source: 'API' });
  return schedule;
}

module.exports = { parseCSV, parseXML, loadScheduleFromFile, ingestSchedule };
