/**
 * i-Sultan OS — Central Event Bus
 *
 * The nervous system of the OS. Every agent publishes domain events here
 * and subscribes to events from other agents.
 *
 * Event naming convention:  <agent>:<action>
 *   quartermaster:po-drafted
 *   engineer:drawing-superseded
 *   sentinel:weather-delay-detected
 *   sentinel:subcontractor-absent
 *   sultan:evidence-missing
 *   sultan:payment-released
 *   approval:approved
 *   approval:rejected
 */

const { createLogger } = require('../utils/logger');
const log = createLogger('EVENT-BUS');

class EventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this._listeners = new Map();
    /** @type {Array<{event: string, payload: object, ts: string}>} */
    this._history = [];
  }

  /**
   * Subscribe to an event channel.
   * @param {string} event
   * @param {Function} handler — receives (payload)
   * @returns {Function} unsubscribe function
   */
  on(event, handler) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(handler);
    log.debug(`Subscribed to "${event}"`);
    return () => this._listeners.get(event)?.delete(handler);
  }

  /**
   * Publish an event to all subscribers.
   * @param {string} event
   * @param {object} payload
   */
  emit(event, payload = {}) {
    const record = { event, payload, ts: new Date().toISOString() };
    this._history.push(record);
    log.info(`Event emitted: ${event}`, payload);

    const handlers = this._listeners.get(event);
    if (handlers) {
      for (const fn of handlers) {
        try {
          fn(payload);
        } catch (err) {
          log.error(`Handler error on "${event}": ${err.message}`);
        }
      }
    }
  }

  /**
   * Return the last N events (for dashboard display).
   * @param {number} n
   */
  recentEvents(n = 50) {
    return this._history.slice(-n);
  }
}

// Singleton — all agents share one bus
module.exports = new EventBus();
