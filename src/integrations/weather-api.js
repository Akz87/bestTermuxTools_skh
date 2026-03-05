/**
 * i-Sultan OS — Weather API Integration
 *
 * Connects to OpenWeatherMap to get live Cape Town weather data.
 * Normalises the response and emits it for the Sentinel agent.
 *
 * In production, this runs on a cron schedule.
 * For the prototype, it can be triggered manually or via polling.
 */

const config = require('../config');
const eventBus = require('../core/event-bus');
const { createLogger } = require('../utils/logger');

const log = createLogger('INT:WEATHER');

let pollInterval = null;

/**
 * Fetch current weather from OpenWeatherMap.
 * @returns {object|null} normalised weather data
 */
async function fetchCurrentWeather() {
  const { weatherApiKey, weatherCity } = config.sentinel;
  const baseUrl = config.integrations.weatherApiBaseUrl;

  if (!weatherApiKey) {
    log.debug('No weather API key configured — using simulated data');
    return simulateWeather();
  }

  try {
    const url = `${baseUrl}/weather?q=${encodeURIComponent(weatherCity)}&appid=${weatherApiKey}&units=metric`;
    const response = await fetch(url);

    if (!response.ok) {
      log.error(`Weather API error: ${response.status}`);
      return null;
    }

    const data = await response.json();

    const normalised = {
      city: data.name || weatherCity,
      tempC: data.main?.temp ?? 0,
      humidity: data.main?.humidity ?? 0,
      windSpeedKmh: (data.wind?.speed ?? 0) * 3.6, // m/s → km/h
      rainfallMm: data.rain?.['1h'] ?? data.rain?.['3h'] ?? 0,
      description: data.weather?.[0]?.description || '',
    };

    log.info(`Weather fetched: ${normalised.city} — ${normalised.tempC}°C, ${normalised.rainfallMm}mm rain`);
    return normalised;
  } catch (err) {
    log.error(`Weather fetch failed: ${err.message}`);
    return null;
  }
}

/**
 * Simulate weather data for development/testing.
 * @returns {object}
 */
function simulateWeather() {
  const simulated = {
    city: config.sentinel.weatherCity,
    tempC: 18 + Math.random() * 15,
    humidity: 40 + Math.random() * 40,
    windSpeedKmh: Math.random() * 50,
    rainfallMm: Math.random() > 0.7 ? Math.random() * 40 : 0,
    description: 'simulated weather data',
  };

  // Round values
  simulated.tempC = Math.round(simulated.tempC * 10) / 10;
  simulated.windSpeedKmh = Math.round(simulated.windSpeedKmh * 10) / 10;
  simulated.rainfallMm = Math.round(simulated.rainfallMm * 10) / 10;

  return simulated;
}

/**
 * Fetch weather and emit to the event bus.
 */
async function fetchAndEmit() {
  const data = await fetchCurrentWeather();
  if (data) {
    eventBus.emit('integration:weather-data', data);
  }
  return data;
}

/**
 * Start periodic weather polling.
 */
function startPolling() {
  const intervalMs = config.sentinel.weatherPollIntervalMs;
  log.info(`Starting weather polling (every ${intervalMs / 1000}s)`);
  fetchAndEmit(); // initial fetch
  pollInterval = setInterval(fetchAndEmit, intervalMs);
}

/**
 * Stop polling.
 */
function stopPolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
    log.info('Weather polling stopped');
  }
}

module.exports = { fetchCurrentWeather, fetchAndEmit, startPolling, stopPolling, simulateWeather };
