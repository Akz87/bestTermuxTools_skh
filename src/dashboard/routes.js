/**
 * i-Sultan OS — Dashboard REST API Routes
 *
 * Central API for the dashboard to:
 *   - View agent statuses
 *   - Review and approve/reject pending actions (Shadow Mode)
 *   - View audit log
 *   - View event history
 *   - Interact with each agent
 */

const { Router } = require('express');
const multer = require('multer');
const path = require('path');

const approvalGate = require('../core/approval-gate');
const auditLog = require('../core/audit-log');
const eventBus = require('../core/event-bus');
const config = require('../config');

const quartermaster = require('../agents/quartermaster');
const engineer = require('../agents/engineer');
const sentinel = require('../agents/sentinel');
const sultan = require('../agents/sultan');

const msProject = require('../integrations/ms-project');
const weatherApi = require('../integrations/weather-api');
const cloudDrive = require('../integrations/cloud-drive');

const router = Router();

// ── File upload for evidence photos ──
const upload = multer({
  dest: config.sultan.uploadDir,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
});

// ═══════════════════════════════════════════════════════════════════
//  SYSTEM OVERVIEW
// ═══════════════════════════════════════════════════════════════════

router.get('/status', (req, res) => {
  res.json({
    system: 'i-Sultan OS',
    version: '1.0.0',
    shadowMode: config.shadowMode,
    uptime: process.uptime(),
    agents: {
      quartermaster: quartermaster.getStatus(),
      engineer: engineer.getStatus(),
      sentinel: sentinel.getStatus(),
      sultan: sultan.getStatus(),
    },
    pendingApprovals: approvalGate.listPending().length,
  });
});

// ═══════════════════════════════════════════════════════════════════
//  APPROVAL GATE (Shadow Mode)
// ═══════════════════════════════════════════════════════════════════

router.get('/approvals', (req, res) => {
  res.json({ pending: approvalGate.listPending() });
});

router.post('/approvals/:id/approve', (req, res) => {
  const entry = approvalGate.approve(req.params.id);
  if (!entry) return res.status(404).json({ error: 'Pending action not found' });
  res.json({ message: 'Action approved and executed', entry });
});

router.post('/approvals/:id/reject', (req, res) => {
  const entry = approvalGate.reject(req.params.id, req.body.reason || '');
  if (!entry) return res.status(404).json({ error: 'Pending action not found' });
  res.json({ message: 'Action rejected', entry });
});

// ═══════════════════════════════════════════════════════════════════
//  AUDIT LOG
// ═══════════════════════════════════════════════════════════════════

router.get('/audit', (req, res) => {
  const { agent, status, limit } = req.query;
  const entries = auditLog.query({
    agent,
    status,
    limit: parseInt(limit, 10) || 100,
  });
  res.json({ entries, total: entries.length });
});

// ═══════════════════════════════════════════════════════════════════
//  EVENT BUS
// ═══════════════════════════════════════════════════════════════════

router.get('/events', (req, res) => {
  const n = parseInt(req.query.limit, 10) || 50;
  res.json({ events: eventBus.recentEvents(n) });
});

// ═══════════════════════════════════════════════════════════════════
//  QUARTERMASTER AGENT
// ═══════════════════════════════════════════════════════════════════

router.get('/quartermaster/status', (req, res) => {
  res.json(quartermaster.getStatus());
});

router.get('/quartermaster/triggers', (req, res) => {
  res.json({ triggers: quartermaster.getCurrentTriggers() });
});

router.post('/quartermaster/schedule', (req, res) => {
  const result = quartermaster.runCycle(req.body.schedule, req.body.taskMaterials);
  res.json({
    message: 'Procurement cycle executed',
    tasks: result.tasks.length,
    triggers: result.triggers.length,
    posDrafted: result.entries.length,
  });
});

router.post('/quartermaster/schedule/upload', (req, res) => {
  const schedule = msProject.ingestSchedule(req.body);
  res.json({ message: 'Schedule ingested', taskCount: schedule.tasks?.length || 0 });
});

// ═══════════════════════════════════════════════════════════════════
//  ENGINEER AGENT
// ═══════════════════════════════════════════════════════════════════

router.get('/engineer/status', (req, res) => {
  res.json(engineer.getStatus());
});

router.get('/engineer/drawings', (req, res) => {
  res.json({ drawings: engineer.getAllDrawings() });
});

router.get('/engineer/drawings/:drawingNumber/history', (req, res) => {
  res.json({ history: engineer.getRevisionHistory(req.params.drawingNumber) });
});

router.post('/engineer/drawings', (req, res) => {
  const drawing = engineer.processUpload(req.body);
  res.json({ message: 'Drawing processed', drawing });
});

router.post('/engineer/access-check', (req, res) => {
  const { drawingNumber, revision, requestedBy, deviceId } = req.body;
  const result = engineer.checkAccess(drawingNumber, revision, requestedBy, deviceId);
  const status = result.allowed ? 200 : 403;
  res.status(status).json(result);
});

router.post('/engineer/wipe-confirm', (req, res) => {
  const { wipeId, deviceId } = req.body;
  const result = engineer.confirmWipe(wipeId, deviceId);
  if (!result) return res.status(404).json({ error: 'Wipe command not found' });
  res.json({ message: 'Wipe confirmed', result });
});

// ═══════════════════════════════════════════════════════════════════
//  SENTINEL AGENT
// ═══════════════════════════════════════════════════════════════════

router.get('/sentinel/status', (req, res) => {
  res.json(sentinel.getStatus());
});

router.get('/sentinel/weather', (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 50;
  res.json({ history: sentinel.getWeatherHistory(limit) });
});

router.post('/sentinel/weather/fetch', async (req, res) => {
  const data = await weatherApi.fetchAndEmit();
  res.json({ message: 'Weather data fetched', data });
});

router.get('/sentinel/attendance', (req, res) => {
  res.json(sentinel.getAttendanceSummary());
});

router.post('/sentinel/turnstile', (req, res) => {
  const result = sentinel.processClockIns(req.body.records || []);
  res.json({ message: 'Turnstile data processed', result });
});

router.post('/sentinel/critical-trades', (req, res) => {
  sentinel.registerCriticalTrades(req.body.trades || []);
  res.json({ message: 'Critical trades registered' });
});

// ═══════════════════════════════════════════════════════════════════
//  SULTAN AGENT
// ═══════════════════════════════════════════════════════════════════

router.get('/sultan/status', (req, res) => {
  res.json(sultan.getStatus());
});

router.post('/sultan/boq', (req, res) => {
  sultan.loadBoQ(req.body.lineItems || []);
  res.json({ message: 'BoQ loaded' });
});

router.get('/sultan/boq', (req, res) => {
  res.json({ lineItems: sultan.getBoQLineItems() });
});

router.post('/sultan/evidence-requirements', (req, res) => {
  sultan.registerEvidenceRequirements(req.body.requirements || []);
  res.json({ message: 'Evidence requirements registered' });
});

router.post('/sultan/evidence', upload.single('photo'), (req, res) => {
  const submission = {
    boqLineItem: req.body.boqLineItem,
    type: req.body.type || 'PHOTO',
    description: req.body.description || '',
    submittedBy: req.body.submittedBy || '',
    geoTag: req.body.lat && req.body.lng ? { lat: parseFloat(req.body.lat), lng: parseFloat(req.body.lng) } : null,
    filePath: req.file?.path || '',
  };

  const siteCoords = req.body.siteLat && req.body.siteLng
    ? { lat: parseFloat(req.body.siteLat), lng: parseFloat(req.body.siteLng) }
    : null;

  const item = sultan.submitEvidence(submission, siteCoords);
  res.json({ message: 'Evidence submitted', item });
});

router.get('/sultan/evidence/:boqCode', (req, res) => {
  const completeness = sultan.checkEvidenceCompleteness(req.params.boqCode);
  res.json(completeness);
});

router.post('/sultan/payment-application', (req, res) => {
  const app = sultan.processPaymentApplication(req.body);
  res.json({ message: 'Payment application processed', application: app });
});

router.get('/sultan/payments', (req, res) => {
  res.json({ applications: sultan.getPaymentApplications() });
});

router.get('/sultan/payments/:id', (req, res) => {
  const app = sultan.getPaymentApplication(req.params.id);
  if (!app) return res.status(404).json({ error: 'Payment application not found' });
  res.json(app);
});

module.exports = router;
