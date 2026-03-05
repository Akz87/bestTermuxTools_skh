/**
 * i-Sultan OS — Central Configuration
 *
 * SHADOW MODE is the foundational safety rule:
 *   AI agents draft everything (POs, claims, payments, notices).
 *   A human must click APPROVE before anything leaves the system.
 *   This is non-negotiable — i-Sultan will control real money and legal contracts.
 */

const config = {
  port: process.env.PORT || 3000,
  env: process.env.NODE_ENV || 'development',

  /** ── Shadow Mode ─────────────────────────────────────────────────
   *  When true (default), every outbound action is held in PENDING_APPROVAL.
   *  Set to false ONLY for automated test suites — never in production.
   */
  shadowMode: process.env.SHADOW_MODE !== 'false',

  /** ── Quartermaster ───────────────────────────────────────────────
   *  lookaheadDays: how far ahead the digital simulation runs (default 40)
   *  cronSchedule:  how often the agent scans the master schedule
   */
  quartermaster: {
    lookaheadDays: parseInt(process.env.QM_LOOKAHEAD_DAYS, 10) || 40,
    cronSchedule: process.env.QM_CRON || '0 */4 * * *', // every 4 hours
  },

  /** ── Engineer ────────────────────────────────────────────────────
   *  cloudDrivePollInterval: ms between cloud-drive polls
   */
  engineer: {
    cloudDrivePollIntervalMs: parseInt(process.env.ENG_POLL_MS, 10) || 60_000,
  },

  /** ── Sentinel ────────────────────────────────────────────────────
   *  weatherApiKey:  OpenWeatherMap API key
   *  weatherCity:    default city for weather monitoring
   *  turnstilePollInterval: ms between turnstile data polls
   */
  sentinel: {
    weatherApiKey: process.env.WEATHER_API_KEY || '',
    weatherCity: process.env.WEATHER_CITY || 'Cape Town',
    weatherPollIntervalMs: parseInt(process.env.SENTINEL_WEATHER_POLL_MS, 10) || 300_000,
    turnstilePollIntervalMs: parseInt(process.env.SENTINEL_TURNSTILE_POLL_MS, 10) || 120_000,
    rainfallThresholdMm: parseFloat(process.env.SENTINEL_RAIN_THRESHOLD_MM) || 20,
  },

  /** ── Sultan ──────────────────────────────────────────────────────
   *  uploadDir: where geo-tagged site photos are stored
   */
  sultan: {
    uploadDir: process.env.SULTAN_UPLOAD_DIR || './uploads',
  },

  /** ── Integrations ────────────────────────────────────────────────*/
  integrations: {
    msProjectFilePath: process.env.MS_PROJECT_FILE || '',
    accountingSoftwareBaseUrl: process.env.ACCOUNTING_API_URL || 'http://localhost:9000',
    accountingSoftwareApiKey: process.env.ACCOUNTING_API_KEY || '',
    cloudDriveBasePath: process.env.CLOUD_DRIVE_PATH || './cloud-drive',
    weatherApiBaseUrl: 'https://api.openweathermap.org/data/2.5',
  },
};

module.exports = config;
