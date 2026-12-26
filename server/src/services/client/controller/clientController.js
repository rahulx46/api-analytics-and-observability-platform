import ResponseFormatter from "../../../shared/utils/responseFormatter.js";

/**
 * ClientController class handles client related requests
 */
export class ClientController {
  /**
   * Constructor for ClientController
   * @param {Object} clientService
   * @param {Object} authService
   */
  constructor(clientService, authService) {
    // Validate dependencies
    if (!clientService) {
      throw new Error("clientService is required");
    }

    if (!authService) {
      throw new Error("authService is required");
    }

    // Assign dependencies to instance variables
    this.clientService = clientService;
    this.authService = authService;
  }

  /**
   *
   * @param {Request} req - Express request object
   * @param {Response} res - Express response object
   * @param {Function} next - Express next function for error handling
   * @returns {Promise<Response>} - JSON response with created client data or error message
   */
  async createClient(req, res, next) {
    try {
      const isSuperAdmin = await this.authService.checkSuperAdminPermissions(
        req.user.userId,
      );

      if (!isSuperAdmin) {
        return res
          .status(403)
          .json(ResponseFormatter.error("Access Denied", 403));
      }

      const client = await this.clientService.createClient(req.body, req.user);

      return res
        .status(201)
        .json(
          ResponseFormatter.success(client, "Client created successfully", 201),
        );
    } catch (error) {
      next(error);
    }
  }

  async getClients(req, res, next) {
    try {
      const isSuperAdmin = await this.authService.checkSuperAdminPermissions(
        req.user.userId,
      );

      if (!isSuperAdmin) {
        return res
          .status(403)
          .json(ResponseFormatter.error("Access Denied", 403));
      }

      const clients = await this.clientService.getClients(req.query);

      return res
        .status(200)
        .json(
          ResponseFormatter.success(
            clients,
            "Clients fetched successfully",
            200,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Gets the organization associated with the authenticated user.
   * @param {Request} req - Express request object.
   * @param {Response} res - Express response object.
   * @param {Function} next - Express next function for error handling.
   * @returns {Promise<Response>} - JSON response containing the current client.
   */
  async getCurrentClient(req, res, next) {
    try {
      const client = await this.clientService.getCurrentClient(req.user);

      return res
        .status(200)
        .json(
          ResponseFormatter.success(
            client,
            "Current client fetched successfully",
            200,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create a new client user for a specific client
   * @param {Request} req - Express request object
   * @param {Response} res - Express response object
   * @param {*} next - Express next function for error handling
   * @returns {Promise<Response>} - JSON response with created clent user data or error message
   */
  async createClientUser(req, res, next) {
    try {
      const { clientId } = req.params;
      const user = await this.clientService.createClientUser(
        clientId,
        req.body,
        req.user,
      );
      return res
        .status(201)
        .json(
          ResponseFormatter.success(
            user,
            "Client user created successfully",
            201,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Gets all users belonging to a specific client.
   * @param {Request} req - Express request object.
   * @param {Response} res - Express response object.
   * @param {Function} next - Express next function for error handling.
   * @returns {Promise<Response>} - JSON response containing client users.
   */
  async getClientUsers(req, res, next) {
    try {
      const { clientId } = req.params;

      const users = await this.clientService.getClientUsers(clientId, req.user);

      return res
        .status(200)
        .json(
          ResponseFormatter.success(
            users,
            "Client users fetched successfully",
            200,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  /**
   *
   * @param {Request} req - Express Request object
   * @param {Response} res - Express Response object
   * @param {Function} next - Express next function for error handling
   * @returns {Promise<Response>} - JSON response with created API key data or error message
   */
  async createApiKey(req, res, next) {
    try {
      const { clientId } = req.params;
      const apiKey = await this.clientService.createApiKey(
        clientId,
        req.body,
        req.user,
      );
      return res
        .status(201)
        .json(
          ResponseFormatter.success(
            apiKey,
            "API key created successfully",
            201,
          ),
        );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all API keys for a specific client
   * @param {Request} req - Express request object
   * @param {Response} res - Express response object
   * @param {Function} next - Express next function for error handling
   * @returns {Promise<Response>} - JSON response with fetched API keys data or error message
   */
  async getClientApiKeys(req, res, next) {
    try {
      const { clientId } = req.params;
      const apiKey = await this.clientService.getClientApiKeys(
        clientId,
        req.user,
      );
      return res
        .status(200)
        .json(
          ResponseFormatter.success(
            apiKey,
            "API Key fetched successfully",
            200,
          ),
        );
    } catch (error) {
      next(error);
    }
  }
}
