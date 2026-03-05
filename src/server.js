/**
 * ═══════════════════════════════════════════════════════════════════
 *  i-Sultan OS — Construction Control Operating System
 * ═══════════════════════════════════════════════════════════════════
 *
 *  "The user does not need to learn new software."
 *
 *  i-Sultan integrates with existing tools (MS Project, Excel,
 *  accounting software). It sits on top, reads the perfect digital
 *  plan in the cloud, and enforces it on the physical site.
 *
 *  SHADOW MODE (default: ON):
 *    AI agents draft everything — POs, claims, payments, notices.
 *    A human must click APPROVE before anything leaves the system.
 *    This is non-negotiable. i-Sultan controls real money and
 *    legal JBCC/FIDIC contracts.
 *
 *  AGENTS:
 *    1. Quartermaster — Supply chain & procurement (40-day lookahead)
 *    2. Engineer      — Blueprint version control (hard stop on old drawings)
 *    3. Sentinel      — Site risk & contract compliance (weather + turnstile)
 *    4. Sultan        — Financial gatekeeper (evidence-gated payments)
 *
 * ═══════════════════════════════════════════════════════════════════
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');

const config = require('./config');
const { createLogger } = require('./utils/logger');
const { requireAuth } = require('./middleware/auth');
const dashboardRoutes = require('./dashboard/routes');

// Agents
const quartermaster = require('./agents/quartermaster');
const engineer = require('./agents/engineer');
const sentinel = require('./agents/sentinel');
const sultan = require('./agents/sultan');

const log = createLogger('SERVER');

// ── Express App ──
const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Health check (no auth) ──
app.get('/health', (req, res) => {
  res.json({ status: 'ok', system: 'i-Sultan OS', shadowMode: config.shadowMode });
});

// ── Dashboard API (auth protected in production) ──
app.use('/api', requireAuth, dashboardRoutes);

// ── 404 handler ──
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.path });
});

// ── Error handler ──
app.use((err, req, res, _next) => {
  log.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

// ── Ensure upload directory exists ──
if (!fs.existsSync(config.sultan.uploadDir)) {
  fs.mkdirSync(config.sultan.uploadDir, { recursive: true });
}

// ── Initialise Agents ──
function initAgents() {
  log.info('═══ Initialising i-Sultan OS Agents ═══');
  log.info(`Shadow Mode: ${config.shadowMode ? 'ON ✓ (human approval required)' : 'OFF ⚠ (auto-execute)'}`);

  quartermaster.init();
  engineer.init();
  sentinel.init();
  sultan.init();

  log.info('═══ All agents initialised ═══');
}

// ── Start Server ──
const PORT = config.port;

app.listen(PORT, () => {
  log.info(`═══════════════════════════════════════════════════════`);
  log.info(`  i-Sultan OS — Construction Control Operating System`);
  log.info(`  Server running on port ${PORT}`);
  log.info(`  Environment: ${config.env}`);
  log.info(`  Shadow Mode: ${config.shadowMode ? 'ENABLED' : 'DISABLED'}`);
  log.info(`  Dashboard API: http://localhost:${PORT}/api/status`);
  log.info(`═══════════════════════════════════════════════════════`);

  initAgents();
});

module.exports = app;
