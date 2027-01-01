import logger from "../../../shared/config/logger.js";

/**
 * Processes API hit events by storing raw events in MongoDB and updating aggregated endpoint metrics in PostgreSQL.
 */
export class ProcessorService {
  /**
   * Initializes processor with API hit and metrics repositories.
   * @param {Object} dependencies - Repository dependencies.
   * @param {Object} dependencies.apiHitRepository - Repository for raw API hits.
   * @param {Object} dependencies.metricsRepository - Repository for aggregated metrics.
   */
  constructor({ apiHitRepository, metricsRepository }) {
    if (!apiHitRepository || !metricsRepository)
      throw new Error(
        "ProcessorService requires apiHitRepository and metricsRepository",
      );
    this.apiHitRepository = apiHitRepository;
    this.metricsRepository = metricsRepository;
  }

  /**
   * Converts an event timestamp into time bucket for metric aggregation.
   * @param {Date | string | number} timestamp - Event timestamp.
   * @param {string} [interval="hour"] - Aggregation interval (hr, day or min).
   * @returns {Date} Timestamp rounded down to selected interval.
   */
  getTimeBucket(timestamp, interval = "hour") {
    const date = new Date(timestamp);
    // Time based aggregation.
    switch (interval) {
      case "hour":
        date.setMinutes(0, 0, 0);
        break;
      case "day":
        date.setHours(0, 0, 0, 0);
        break;
      case "minute":
        date.setSeconds(0, 0);
        break;
      default:
        date.setMinutes(0, 0, 0);
    }

    return date;
  }

  /**
   * Processes an API hit event by saving raw event to MongoDB and attempting to update its aggregated metrics in PostgreSQL.
   * @param {Object} eventData - API hit event data.
   * @returns {Promise<void>} - Resolved when event is saved to MongoDB and is processed successfully.
   * @throws {Error} If saving raw event to MongoDB fails.
   */
  async processEvent(eventData) {
    let rawEventSaved = false;

    try {
      logger.info("Processing event data: ", {
        eventId: eventData.eventId,
        clientId: eventData.clientId,
        serviceName: eventData.serviceName,
        endpoint: eventData.endpoint,
        method: eventData.method,
      });

      // Step 1: save data to MongoDB
      // this will succeed or else whole operation will fail
      await this.apiHitRepository.save(eventData);
      rawEventSaved = true;

      logger.info("Raw event saved to MongoDB: ", {
        eventId: eventData.eventId,
      });

      // Step 2: Data is upserted in PG main
      // If this fails, the whole operation will not fail
      await this._updateMetricsWithFallback(eventData);

      logger.info("Event processed successfully: ", {
        eventId: eventData.eventId,
      });
    } catch (error) {
      if (!rawEventSaved) {
        logger.error("Critical: Failed to save raw event to MongoDB: ", {
          error: error.message,
          eventId: eventData.eventId,
        });
        throw error;
      }

      logger.error(
        "Non-critical: Raw event saved but metrics update failed: ",
        {
          error: error.message,
          eventId: eventData.eventId,
        },
      );
    }
  }

  /**
   * Converts an API hit event into an aggregated metrics record and upserts it into PosgreSQL.
   * @param {Object} eventData - API hit event data.
   * @returns {Promise<void>} Resolved when metrics are updated successfully.
   * @throws {Error} If metrics update fails.
   */
  async _updateMetricsWithFallback(eventData) {
    // add retry mechanism
    try {
      // Calculate time bucket
      const timeBucket = this.getTimeBucket(eventData.timestamp, "hour");

      // prepare data
      const metricsData = {
        clientId: eventData.clientId.toString(),
        serviceName: eventData.serviceName,
        endpoint: eventData.endpoint,
        method: eventData.method,
        totalHits: 1,
        errorHits: eventData.statusCode >= 400 ? 1 : 0,
        avgLatency: eventData.latencyMs,
        minLatency: eventData.latencyMs,
        maxLatency: eventData.latencyMs,
        timeBucket,
      };

      await this.metricsRepository.upsertEndpointMetrics(metricsData);

      logger.info("Metrics updated successfully", {
        eventId: eventData.eventId,
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Deletes raw API events older than specified retention period.
   * @param {number} [daysToKeep=30] - Number of days to retain events.
   * @returns {Promise<number>} Number of deleted events.
   * @throws {Error} If cleanup operation fails.
   */
  async cleanupOldEvents(daysToKeep = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const deletedCount =
        await this.apiHitRepository.deleteOldHits(cutoffDate);
      return deletedCount;
    } catch (error) {
      logger.error("Error during cleanup: ", error);
      throw error;
    }
  }
}
