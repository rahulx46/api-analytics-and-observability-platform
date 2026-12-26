import logger from "../../../shared/config/logger.js";
import AppError from "../../../shared/utils/AppError.js";

export class AnalyticsService {
  /**
   * Initializes AnalyticsService with metrics repository
   * @param {Object} metricsRepo - Repository for retrieving aggregated API metrics.
   * @throws {Error} If metrics repository is not provided.
   */
  constructor(metricsRepo) {
    if (!metricsRepo)
      throw new Error("AnalyticsService requires a metricsRepository");
    this.metricsRepository = metricsRepo;
  }

  /**
   * Retrieves overall API statistics for a client within a specified time range.
   * Calculates total hits, successful hits, error hits, error rates, average latency, unique services, unique endpoints.
   * @param {string} clientId - ID of the client whose analytics are requested.
   * @param {Object} [filters={}] - Optional time-range filters.
   * @param {string | Date} [filters.startTime] - Start of the time range.
   * @param {string | Date} [filters.endTime] - End of the time range.
   * @returns {Promise<Object>} Overall API statistics and selected time range.
   * @throws {Error} If retrieving or processing overall statistics fails.
   */
  async getOverallStats(clientId, filters = {}) {
    try {
      const { startTime, endTime } = this.parseTimeFilters(filters);

      const stats = await this.metricsRepository.getOverallStats(
        clientId,
        startTime,
        endTime,
      );

      const totalHits = parseInt(stats.total_hits) || 0;
      const errorHits = parseInt(stats.error_hits) || 0;
      const errorRate = totalHits > 0 ? (errorHits / totalHits) * 100 : 0;

      return {
        totalHits,
        errorHits,
        successHits: totalHits - errorHits,
        errorRate: parseFloat(errorRate.toFixed(2)),
        avgLatency: parseFloat(stats.avg_latency) || 0,
        uniqueServices: parseInt(stats.unique_services) || 0,
        uniqueEndpoints: parseInt(stats.unique_endpoints) || 0,
        timeRange: {
          start: startTime,
          end: endTime,
        },
      };
    } catch (error) {
      logger.error("Error getting overall stats: ", error);
      throw error;
    }
  }

  /**
   * Parses and normalizes time-range filters, defaulting to the last 24 hours.
   * @param {Object} [filters={}] - Time-range filter options.
   * @param {string | Date} [filters.startTime] - Start of the time range.
   * @param {string | Date} [filters.endTime] - End of the time range.
   * @returns {{startTime: Date, endTime: Date}} Normalized time range.
   */
  parseTimeFilters(filters = {}) {
    let { startTime, endTime } = filters;

    if (!startTime) {
      startTime = new Date();
      startTime.setHours(startTime.getHours() - 24); // Last 24 hrs
    } else {
      startTime = new Date(startTime);
    }

    if (!endTime) {
      endTime = new Date();
    } else {
      endTime = new Date(endTime);
    }

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      throw new AppError("Invalid time format", 400);
    }

    if (startTime > endTime) {
      throw new AppError("Invalid time range: start > end", 400);
    }

    return { startTime, endTime };
  }

  /**
   * Retrieves the highest-traffic API endpoints for a client within a specified time range.
   * Calculates endpoint-level hit counts, average latency, error rates.
   * @param {string} clientId - ID of the client whose analytics are requested.
   * @param {Object} [options={}] - Query options.
   * @param {number} [options.limit=10] - Maximum number of endpoints to retrieve.
   * @param {string|Date} [options.startTime] - Start of the time range.
   * @param {string|Date} [options.endTime] - End of the time range.
   * @returns {Promise<Array<Object>>} List of endpoints with their traffic and performance statistics.
   * @throws {Error} If retrieving or processing endpoint statistics fails.
   */
  async getTopEndpoints(clientId, options = {}) {
    try {
      const { limit = 10 } = options;

      const { startTime, endTime } = this.parseTimeFilters(options);

      const endpoints = await this.metricsRepository.getTopEndpoints(
        clientId,
        limit,
        startTime,
        endTime,
      );

      return endpoints.map((endpoint) => {
        const totalHits = parseInt(endpoint.total_hits) || 0;
        const errorHits = parseInt(endpoint.error_hits) || 0;

        return {
          serviceName: endpoint.service_name,
          endpoint: endpoint.endpoint,
          method: endpoint.method,
          totalHits,
          avgLatency: parseFloat(endpoint.avg_latency).toFixed(2),
          errorHits,
          errorRate:
            totalHits > 0
              ? parseFloat(((errorHits / totalHits) * 100).toFixed(2))
              : 0,
        };
      });
    } catch (error) {
      logger.error("Error getting top endpoints: ", error);
      throw error;
    }
  }

  /**
   * Retrieves time-series API metrics for a client with optional service and endpoint filters.
   * Transforms aggregated metrics into a time-series response containing hit counts, latency statistics, time buckets.
   * @param {string} clientId - ID of the client whose analytics are requested.
   * @param {Object} [filters={}] - Query filters.
   * @param {string} [filters.serviceName] - Service name to filter metrics by.
   * @param {string} [filters.endpoint] - API endpoint to filter metrics by.
   * @param {string|Date} [filters.startTime] - Start of the time range.
   * @param {string|Date} [filters.endTime] - End of the time range.
   * @param {number} [filters.limit=100] - Maximum number of metric records to retrieve.
   * @returns {Promise<Array<Object>>} Time-series metrics for the requested client and filters.
   * @throws {Error} If retrieving or processing time-series metrics fails.
   */
  async getTimeSeries(clientId, filters = {}) {
    try {
      const {
        serviceName,
        endpoint,
        startTime,
        endTime,
        limit = 100,
      } = filters;

      const { endTime: end_time, startTime: start_time } =
        this.parseTimeFilters({ startTime, endTime });

      const metrics = await this.metricsRepository.getMetrics({
        clientId,
        serviceName,
        endpoint,
        startTime: start_time,
        endTime: end_time,
        limit,
      });

      return metrics.map((metric) => ({
        serviceName: metric.service_name,
        endpoint: metric.endpoint,
        method: metric.method,
        totalHits: parseInt(metric.total_hits),
        errorHits: parseInt(metric.error_hits),
        avgLatency: parseFloat(metric.avg_latency).toFixed(2),
        minLatency: parseFloat(metric.min_latency).toFixed(2),
        maxLatency: parseFloat(metric.max_latency).toFixed(2),
        timeBucket: metric.time_bucket,
      }));
    } catch (error) {
      logger.error("Error getting Time series: ", error);
      throw error;
    }
  }
}
