/**
 * i-Sultan OS — Structured Logger
 *
 * Lightweight logger that prefixes every line with ISO timestamp + agent tag.
 * In production, swap this for a transport to your SIEM / log aggregator.
 */

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const CURRENT_LEVEL = LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;

function fmt(level, agent, msg, meta) {
  const ts = new Date().toISOString();
  const base = `[${ts}] [${level.toUpperCase()}] [${agent}] ${msg}`;
  return meta ? `${base} ${JSON.stringify(meta)}` : base;
}

function createLogger(agent = 'SYSTEM') {
  return {
    debug(msg, meta) {
      if (CURRENT_LEVEL <= LEVELS.debug) console.debug(fmt('debug', agent, msg, meta));
    },
    info(msg, meta) {
      if (CURRENT_LEVEL <= LEVELS.info) console.log(fmt('info', agent, msg, meta));
    },
    warn(msg, meta) {
      if (CURRENT_LEVEL <= LEVELS.warn) console.warn(fmt('warn', agent, msg, meta));
    },
    error(msg, meta) {
      if (CURRENT_LEVEL <= LEVELS.error) console.error(fmt('error', agent, msg, meta));
    },
  };
}

module.exports = { createLogger };
