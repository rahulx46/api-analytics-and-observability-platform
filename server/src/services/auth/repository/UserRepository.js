import BaseRepository from "./BaseRepository.js";
import User from "../../../shared/models/User.js";
import logger from "../../../shared/config/logger.js";

/**
 * MongoDB implementation of the UserRepository.
 * This class provides methods to interact with the User collection in MongoDB.
 */

class MongoUserRepository extends BaseRepository {
  constructor() {
    super(User);
  }

  /**
   * Creates a new user in the database.
   * @param {Object} userData - The data of the user to be created.
   * @returns {Promise<Object>} - Returns the created user object.
   */
  async create(userData) {
    try {
      let data = { ...userData };
      if (userData.role === "super_admin" && !data.permissions) {
        data.permissions = {
          canCreateApiKeys: true,
          canManageUsers: true,
          canViewAnalytics: true,
          canExportData: true,
        };
      }

      const user = new this.model(data);
      await user.save();

      logger.info("User created", { username: user.username });
      return user;
    } catch (error) {
      logger.error("Error creating user", error);
      throw error;
    }
  }

  /**
   * Finds a user by their ID.
   * @param {string} userId - The ID of the user.
   * @returns {Promise<Object>} - Returns the user object if found.
   */

  async findById(userId) {
    try {
      const user = await this.model.findById(userId);
      return user;
    } catch (error) {
      logger.error("Error finding user by id", error);
      throw error;
    }
  }

  /**
   * Finds a user by their username.
   * @param {string} username - The username of the user.
   * @returns {Promise<Object>} - Returns the user object if found.
   */

  async findByUsername(username) {
    try {
      const user = await this.model.findOne({ username });
      return user;
    } catch (error) {
      logger.error("Error finding user by username", error);
      throw error;
    }
  }

  /**
   * finds a user by email
   * @param {string} - email of the user
   * @returns {Promise<Object>} - returns the user object if found
   */
  async findByEmail(email) {
    try {
      const user = await this.model.findOne({ email });
      return user;
    } catch (error) {
      logger.error("Error finding user by email", error);
      throw error;
    }
  }

  /**
   * Finds all active users belonging to a specific client.
   * @param {String} clientId - The ID of the client organization.
   * @returns {Promise<Array>} - Returns the active users belonging to the client.
   */
  async findByClientId(clientId) {
    try {
      if (!clientId) {
        throw new Error("Client ID is required");
      }

      const users = await this.model
        .find({ clientId, isActive: true })
        .select("-password");

      return users;
    } catch (error) {
      logger.error("Error finding users by client ID", {
        clientId,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * finds all active users
   * @returns {Promise<Array>} - returns an array of active user objects
   */
  async findAll() {
    try {
      const user = await this.model
        .find({ isActive: true })
        .select("-password");
      return user;
    } catch (error) {
      logger.error("Error finding the user", error);
      throw error;
    }
  }
}

export default new MongoUserRepository();
