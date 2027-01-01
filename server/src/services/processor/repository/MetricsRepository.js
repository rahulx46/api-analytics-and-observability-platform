import { BaseRepository } from "./BaseRepository.js";

const MAX_LIMIT = 1000; // Max. no. of rows allowed in analytics platform.
const QUERY_TIMEOUT_MS = 30000; // Intended query execution timeout in milliseconds.

/**
 * Repository for storing and retrieving aggregated API metrics using PostgreSQL.
 */
export class MetricsRepository extends BaseRepository {
  /**
   * Initializes metrics repository with PostgreSQL and logger dependencies.
   * @param {Object} dependencies - Repository dependencies.
   * @param {Object} [dependencies.logger] - Optional logger instance.
   * @param {Object} [dependencies.postgres] - PostgreSQL client or pool.
   */
  constructor({ logger: l, postgres: pg } = {}) {
    super({ logger: l });
    this.postgres = pg;
  }

  /**
   * Inserts endpoint metrics or updates an existing record when the unique metric bucket already exists.
   * @param {Object} metricsData - Aggregated endpoint metrics.
   * @returns {Promise<void>} - Resolves when metrics are upserted successfully.
   */
  async upsertEndpointMetrics(metricsData) {
    try {
      const {
        clientId,
        serviceName,
        endpoint,
        method,
        totalHits,
        errorHits,
        avgLatency,
        minLatency,
        maxLatency,
        timeBucket,
      } = metricsData;

      // total_hits = 1 client_id = 100
      const query = `
      INSERT INTO endpoint_metrics (
      client_id, service_name, endpoint, method, total_hits, error_hits,
      avg_latency, min_latency, max_latency, time_bucket
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (client_id, service_name, endpoint, method, time_bucket)
      DO UPDATE SET
         total_hits = endpoint_metrics.total_hits + EXCLUDED.total_hits,
         error_hits = endpoint_metrics.error_hits + EXCLUDED.error_hits,
         avg_latency = (
          (endpoint_metrics.avg_latency * endpoint_metrics.total_hits + EXCLUDED.avg_latency * EXCLUDED.total_hits) /
          NULLIF(endpoint_metrics.total_hits + EXCLUDED.total_hits, 0)
         ),
         min_latency = LEAST(endpoint_metrics.min_latency, EXCLUDED.min_latency),
         max_latency = GREATEST(endpoint_metrics.max_latency, EXCLUDED.max_latency),
         updated_at = CURRENT_TIMESTAMP
            `;

      await this._query(query, [
        clientId,
        serviceName,
        endpoint,
        method,
        totalHits,
        errorHits,
        avgLatency,
        minLatency,
        maxLatency,
        timeBucket,
      ]);
    } catch (error) {
      this.logger.error("Error upserting endpoint metrics: ", error);
      throw error;
    }
  }

  /**
   * Retrieves aggregated endpoint metrics using optional filters and pagination.
   * @param {Object} [filter={}] - Client, service, endpoint and time filters.
   * @returns {Promise<Array>} Matching aggregated metric records.
   */
  async getMetrics(filter = {}) {
    try {
      const {
        clientId,
        serviceName,
        endpoint,
        startTime,
        endTime,
        limit = 100,
        offset = 0,
      } = filter;

      this._validateClientId(clientId);

      // 1. Pagination limit
      const safeLimit = Math.min(Math.max(1, limit), MAX_LIMIT);
      const safeOffset = Math.max(0, offset);

      // 2. Start building the query
      let query = `
      SELECT
          service_name, 
          endpoint,
          method,
          SUM(total_hits) as total_hits,
          SUM(error_hits) as error_hits,
          SUM(avg_latency * total_hits) / NULLIF(SUM(total_hits), 0) as avg_latency,
          MIN(min_latency) as min_latency,
          MAX(max_latency) as max_latency,
          time_bucket
      FROM endpoint_metrics
      `;

      // 3. Dynamically build WHERE conditions based on provided filters
      const params = [];
      let paramIndex = 1;

      let whereConditions = [];

      whereConditions.push(`client_id = $${paramIndex}`);
      params.push(clientId);
      paramIndex++;

      if (serviceName) {
        whereConditions.push(`service_name = $${paramIndex}`);
        params.push(serviceName);
        paramIndex++;
      }

      if (endpoint) {
        whereConditions.push(`endpoint = $${paramIndex}`);
        params.push(endpoint);
        paramIndex++;
      }

      if (startTime) {
        whereConditions.push(`time_bucket >= $${paramIndex}`);
        params.push(startTime);
        paramIndex++;
      }

      if (endTime) {
        whereConditions.push(`time_bucket <= $${paramIndex}`);
        params.push(endTime);
        paramIndex++;
      }

      if (whereConditions.length > 0) {
        query += ` WHERE ${whereConditions.join(" AND ")}`;
      }

      // 4. Grouping and pagination
      query += `
          GROUP BY service_name, endpoint, method, time_bucket
          ORDER BY time_bucket DESC
          LIMIT $${paramIndex}
          OFFSET $${paramIndex + 1}
      `;

      params.push(safeLimit, safeOffset);

      const result = await this._query(query, params);
      return result.rows;
    } catch (error) {
      this.logger.error("Error getting endpoint metrics: ", error);
      throw error;
    }
  }

  /**
   * Retrieves the busiest endpoints ranked by total request count.
   * @param {string | null} clientId - Client identifier.
   * @param {number} [limit=10] - Maximum no. of endpoints.
   * @param {Date | null} [startTime=null] - Optional start time filter.
   * @returns {Promise<Array>} Ranked endpoint metrics.
   */
  async getTopEndpoints(clientId, limit = 10, startTime = null) {
    try {
      this._validateClientId(clientId);

      const safeLimit = Math.min(Math.max(1, limit), MAX_LIMIT);

      let query = `
                SELECT
                    service_name,
                    endpoint,
                    method,
                    SUM(total_hits) as total_hits,
                    SUM(avg_latency * total_hits) / NULLIF(SUM(total_hits), 0) as avg_latency,
                    SUM(error_hits) as error_hits
                    FROM endpoint_metrics
        `;

      const params = [];
      let paramIndex = 1;

      query += ` WHERE client_id = $${paramIndex}`;
      params.push(clientId);
      paramIndex++;

      if (startTime) {
        query += clientId != null ? ` AND` : ` WHERE`;
        query += ` time_bucket >= $${paramIndex}`;
        params.push(startTime);
        paramIndex++;
      }

      query += `
            GROUP BY service_name, endpoint, method
            ORDER BY total_hits DESC
            LIMIT $${paramIndex}
        `;

      params.push(safeLimit);

      const result = await this._query(query, params);
      return result.rows;
    } catch (error) {
      this.logger.error("Error getting top endpoints: ", error);
      throw error;
    }
  }

  /**
   * Retrieves overall API usage and latency statistics.
   * @param {string | null} clientId - Client identifier.
   * @param {Date | null} startTime - Optional start time filter.
   * @param {Date | null} endTime - Optional end time filter.
   * @returns {Promise<Object>} Overall aggregated metrics.
   */
  async getOverallStats(clientId, startTime = null, endTime = null) {
    try {
      this._validateClientId(clientId);

      let query = `
                SELECT
                    SUM(total_hits) as total_hits,
                    SUM(error_hits) as error_hits,
                    SUM(avg_latency * total_hits) / NULLIF(SUM(total_hits), 0) as avg_latency,
                    COUNT(DISTINCT service_name) as unique_services,
                    COUNT(DISTINCT endpoint) as unique_endpoints
                FROM endpoint_metrics
        `;

      const params = [];
      let paramIndex = 1;

      query += ` WHERE client_id = $${paramIndex}`;
      params.push(clientId);
      paramIndex++;

      if (startTime) {
        query += clientId != null ? ` AND` : ` WHERE`;
        query += ` time_bucket >= $${paramIndex}`;
        params.push(startTime);
        paramIndex++;
      }

      if (endTime) {
        query += clientId != null || startTime ? ` AND` : ` WHERE`;
        query += ` time_bucket <= $${paramIndex}`;
        params.push(endTime);
        paramIndex++;
      }

      const result = await this._query(query, params);
      return result.rows[0] || {};
    } catch (error) {
      this.logger.error("Error getting overall stats: ", error);
      throw error;
    }
  }

  /**
   * Ensures a clientId is provided before executing tenant-scoped queries.
   * @param {string} clientId - Client identifier.
   * @throws {Error} IF clientId is missing.
   * @private
   */
  _validateClientId(clientId) {
    if (clientId == null || clientId === "") {
      throw new Error("clientId is required");
    }
  }

  /**
   * Executes a parameterized PostgreSQL query using configured client.
   * @param {string} sql - SQL query text.
   * @param {Array} [params=[]] - Query parameter values.
   * @param {Object} [client] - Optional PostgreSQL client override.
   * @returns {Promise<Object>} PostgreSQL query result.
   */
  _query(sql, params = [], client = this.postgres) {
    const target = client || this.postgres;

    if (!target || typeof target.query !== "function") {
      const err = new Error(
        "Postgres client not configured on MetricsRepository",
      );
      this.logger.error("DB query error: Postgres client not configured");
      throw err;
    }

    return target.query({
      text: sql,
      values: params,
      statement_timeout: QUERY_TIMEOUT_MS,
    });
  }
}
