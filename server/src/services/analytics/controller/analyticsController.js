import ResponseFormatter from "../../../shared/utils/responseFormatter.js";
import AppError from "../../../shared/utils/AppError.js";
import logger from "../../../shared/config/logger.js";
import { APPLICATION_ROLES } from "../../../shared/constants/roles.js";

export class AnalyticsController {
  /**
   * Initializes AnalyticsController with the required dependencies.
   * @param {Object} dependencies - Controller dependencies.
   * @param {Object} dependencies.analyticsService - Service for retrieving analytics.
   * @param {Object} dependencies.authService - Authentication service
   * @param {Object} dependencies.clientRepository - Repository for client data.
   * @throws {Error} If any required dependency is missing.
   */
  constructor({
    analyticsService: analyticsSvc,
    authService: authSvc,
    clientRepository: clientRepo,
  } = {}) {
    // Require explicit dependencies to enforce DI and deterministic graphs
    if (!analyticsSvc || !authSvc || !clientRepo) {
      throw new Error(
        "AnalyticsController requires analyticsService, authService and clientRepository",
      );
    }

    this.analyticsService = analyticsSvc;
    this.authService = authSvc;
    this.clientRepository = clientRepo;
  }

  /**
   * Handles requests to retrieve overall API analytics statistics.
   * @param {Object} req - Express request object.
   * @param {Object} res - Express response object.
   * @param {Function} next - Express next middleware function.
   * @returns {Promise<void>} Sends analytics statistics in HTTP response.
   */
  async getStats(req, res, next) {
    try {
      const { startTime, endTime } = req.query;

      const isAdmin = await this.ensureCanViewAnalytics(req);
      const finalClientId = await this.resolveFinalClientId(req, isAdmin);
      const timeRange = this.validateTimeRange(startTime, endTime);

      const stats = await this.analyticsService.getOverallStats(
        finalClientId,
        timeRange,
      );

      res
        .status(200)
        .json(
          ResponseFormatter.success(
            stats,
            "Statistics retrieved successfully",
            200,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Validates and parses the requested analytics time range.
   * @param {string} startTime - Requested start date.
   * @param {string} endTime - Requested end date.
   * @returns {{startTime: number|null, endTime: number|null}} Parsed timestamps.
   * @throws {AppError} If the date format or time range is invalid.
   */
  validateTimeRange(startTime, endTime) {
    const parseValue = (v) => {
      if (v === undefined || v === null || v === "") return null;

      if (/^\d+$/.test(String(v))) return Number(v);
      const parsed = Date.parse(String(v));
      return Number.isNaN(parsed) ? NaN : parsed;
    };

    const start = parseValue(startTime);
    const end = parseValue(endTime);

    if ((startTime && Number.isNaN(start)) || (endTime && Number.isNaN(end))) {
      throw new AppError("Invalid time format", 400);
    }

    if (start != null && end != null && start > end) {
      throw new AppError("Invalid time range: start > end", 400);
    }

    return { startTime: start, endTime: end };
  }

  /**
   * Checks whether authenticated user has permission to view analytics.
   * @param {Object} req  - Express request containing authenticated user details.
   * @returns {Promise<boolean>} True if the user is a Super Admin, otherwise false.
   * @throws {AppError} If authentication or analytics permission is missing.
   */
  async ensureCanViewAnalytics(req) {
    if (!req.user || !req.user.userId) {
      throw new AppError("Authentication required", 401);
    }

    if (req.user.role === APPLICATION_ROLES.SUPER_ADMIN) {
      return true;
    }

    if (!req.user.permissions?.canViewAnalytics) {
      throw new AppError("Insufficient permissions to view analytics", 403);
    }

    return false;
  }

  /**
   * Resolves the client ID that the authenticated user is allowed to access.
   * @param {Object} req - Express request containing user and query information.
   * @param {boolean} isSuperAdmin - Indicates whethes user is a Super Admin.
   * @returns {Promise<string|null>} Authorized client ID, or null for all clients.
   * @throws {AppError} If clientId is invalid, inaccessible, or not found.
   */
  async resolveFinalClientId(req, isSuperAdmin) { // Multi-tenancy & tenant isolation
    const queryClientId = req.query.clientId;
    const userClientId = req.user?.clientId;

    if (isSuperAdmin) {
      if (queryClientId) {
        if (!this.isValidObjectId(queryClientId)) {
          throw new AppError("Invalid clientId format", 400);
        }

        const clientId = await this.clientRepository.findById(queryClientId);

        if (!clientId) throw new AppError("Client not found", 404);

        return queryClientId;
      }

      return null;
    }

    if (!userClientId) {
      throw new AppError("Access denied - no client association", 403);
    }

    if (!this.isValidObjectId(userClientId)) {
      throw new AppError("Invalid client association", 400);
    }

    const client = await this.clientRepository.findById(userClientId);

    if (!client) throw new AppError("Client not found", 404);

    return userClientId;
  }

  /**
   * Checks whether a value has a valid MongoDB ObjectId string format as MongoDB ObjectIds are represented as 24-character hexadecimal strings.
   * @param {string} id - ID to validate.
   * @returns {boolean} True if the ID has a valid format, otherwise false.
   */
  isValidObjectId(id) {
    return typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id);
  }

  /**
   * Retrieves combined analytics data for the dashboard. Fetches overall statistics, top endpoints, recent time-series activity concurrently.
   * @param {Object} req - Express request object.
   * @param {Object} res - Express response object.
   * @param {Function} next - Express next middleware function.
   * @returns {Promise<void>} Sends combined dashboard analytics in the HTTP response.
   */
  async getDashboard(req, res, next) {
    try {
      const { startTime, endTime, serviceName, endpoint } = req.query;

      const isSuperAdmin = await this.ensureCanViewAnalytics(req);
      const finalClientId = await this.resolveFinalClientId(req, isSuperAdmin);
      const timeRange = this.validateTimeRange(startTime, endTime);

      const result = await Promise.allSettled([
        this.analyticsService.getOverallStats(finalClientId, timeRange),
        this.analyticsService.getTopEndpoints(finalClientId, {
          limit: 5,
          startTime: timeRange.startTime,
          endTime: timeRange.endTime,
        }),
        this.analyticsService.getTimeSeries(finalClientId, {
          ...timeRange,
          serviceName,
          endpoint,
          limit: 24,
        }),
      ]);

      result.forEach((item, index) => {
        if (item.status === "rejected") {
          logger.error(`Dashboard query ${index} failed:`, item.reason);
        }
      });

      const [stats, topEndpoints, recentTimeSeries] = result.map((item) =>
        item.status === "fulfilled" ? item.value : null,
      );

      const dashboard = {
        stats,
        topEndpoints,
        recentActivity: recentTimeSeries,
      };

      res
        .status(200)
        .json(
          ResponseFormatter.success(
            dashboard,
            "Dashboard data retrieved successfully",
            200,
          ),
        );
    } catch (error) {
      next(error);
    }
  }
}
