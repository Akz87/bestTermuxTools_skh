/**
 * Sentinel Agent — Weather Monitor
 *
 * Plugs into the Cape Town weather API (OpenWeatherMap) and monitors
 * for conditions that threaten the critical path:
 *   - Heavy rain (concrete pours, earthworks)
 *   - High winds (crane operations, scaffolding)
 *   - Extreme heat (worker safety, concrete curing)
 *
 * When a threshold is breached, it emits an event so the
 * Claim Generator can auto-draft a JBCC/FIDIC weather delay claim.
 */

const config = require('../../config');
const eventBus = require('../../core/event-bus');
const auditLog = require('../../core/audit-log');
const { createLogger } = require('../../utils/logger');

const log = createLogger('SENTINEL:WEATHER');

/**
 * @typedef {Object} WeatherSnapshot
 * @property {string} ts
 * @property {string} city
 * @property {number} tempC
 * @property {number} humidity
 * @property {number} windSpeedKmh
 * @property {number} rainfallMm
 * @property {string} description
 * @property {string} source
 */

/** @type {WeatherSnapshot[]} rolling history */
const weatherHistory = [];

/**
 * Process a weather data payload (from the weather API integration).
 *
 * @param {object} rawWeather — normalised weather data
 * @returns {WeatherSnapshot}
 */
function processWeatherData(rawWeather) {
  const snapshot = {
    ts: new Date().toISOString(),
    city: rawWeather.city || config.sentinel.weatherCity,
    tempC: rawWeather.tempC ?? 0,
    humidity: rawWeather.humidity ?? 0,
    windSpeedKmh: rawWeather.windSpeedKmh ?? 0,
    rainfallMm: rawWeather.rainfallMm ?? 0,
    description: rawWeather.description || '',
    source: 'OpenWeatherMap',
  };

  weatherHistory.push(snapshot);

  // Keep last 500 snapshots
  if (weatherHistory.length > 500) weatherHistory.shift();

  // ── Check thresholds ──
  const alerts = [];

  if (snapshot.rainfallMm >= config.sentinel.rainfallThresholdMm) {
    alerts.push({
      type: 'HEAVY_RAIN',
      value: snapshot.rainfallMm,
      threshold: config.sentinel.rainfallThresholdMm,
      unit: 'mm',
      impact: 'Concrete pours, earthworks, waterproofing at risk',
    });
  }

  if (snapshot.windSpeedKmh >= 60) {
    alerts.push({
      type: 'HIGH_WIND',
      value: snapshot.windSpeedKmh,
      threshold: 60,
      unit: 'km/h',
      impact: 'Crane operations suspended, scaffolding unsafe',
    });
  }

  if (snapshot.tempC >= 40) {
    alerts.push({
      type: 'EXTREME_HEAT',
      value: snapshot.tempC,
      threshold: 40,
      unit: '°C',
      impact: 'Worker safety risk, concrete curing compromised',
    });
  }

  if (alerts.length > 0) {
    log.warn(`Weather alerts triggered: ${alerts.map((a) => a.type).join(', ')}`, snapshot);

    auditLog.record('SENTINEL', 'WEATHER_ALERT', {
      snapshot,
      alerts,
    }, 'INFO');

    eventBus.emit('sentinel:weather-alert', {
      snapshot,
      alerts,
    });
  }

  return snapshot;
}

/**
 * Get weather history for dashboard / claim evidence.
 * @param {number} limit
 */
function getHistory(limit = 50) {
  return weatherHistory.slice(-limit);
}

/**
 * Get the latest snapshot.
 */
function getLatest() {
  return weatherHistory[weatherHistory.length - 1] || null;
}

module.exports = { processWeatherData, getHistory, getLatest };
