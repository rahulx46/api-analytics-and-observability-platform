import { BaseRepository } from "./BaseRepository.js";

export class ApiHitRepository extends BaseRepository {
  /**
   * Initializes the ApiHitRepository with a Mongoose model and logger.
   * @param {Object} dependencies - Repository dependencies.
   * @param {Object} dependencies.model - Mongoose model for API hits.
   * @param {Object} [dependencies.logger] - Optional logger instance.
   */
  constructor({ model, logger: l } = {}) {
    super({ logger: l });
    if (!model) {
      throw new Error("ApiHitRepository required mongoose model");
    }
    this.model = model;
  }

  /**
   * Saves an API hit event to MongoDB. Skips duplicate events identified by a unique key.
   * @param {Object} eventData - API hit event data.
   * @returns {Promise<Object | null>} Saved documents, or null for duplicates.
   */
  async save(eventData) {
    try {
      const doc = new this.model(eventData);
      await doc.save();

      this.logger.info("API hit saved to MongoDB", {
        eventId: eventData.eventId,
      });

      return doc;
    } catch (error) {
      // 11000 => MongoDB duplicate key error code
      if (error && error.code === 11000) {
        this.logger.warn("Duplicate eventID, skipping save", {
          eventId: eventData.eventId,
        });
        return null;
      }

      this.logger.error("Error saving API Hit: ", error);
      throw error;
    }
  }

  /**
   * Retrieves API hits matching the supplied filter.
   * @param {Object} [filter={}] - MongoDB query filter.
   * @param {*} [options={}] - Sorting and pagination options.
   * @returns {Promise<Array>} Matching API hit records.
   */
  async find(filter = {}, options = {}) {
    try {
      const { limit = 100, skip = 0, sort = { timestamp: -1 } } = options;
      const hits = await this.model
        .find(filter)
        .sort(sort)
        .limit(limit)
        .skip(skip)
        .lean();

      return hits;
    } catch (error) {
      this.logger.error("Error finding API Hits", error);
      throw error;
    }
  }

  /**
   * Counts API hit documents matching the provided filter.
   * @param {Object} [filters={}] - MongoDB query filter.
   * @returns {Promise<number>} Number of matching documents.
   */
  async count(filters = {}) {
    try {
      const count = await this.model.countDocuments(filters);
      return count;
    } catch (error) {
      this.logger.error("Error counting API hits: ", error);
      throw error;
    }
  }

  /**
   * Deletes API hit records older than the specified date.
   * @param {Date} beforeDate - Cutoff date for deletion.
   * @returns {Promise<number>} Number of deleted records.
   */
  async deleteOldHits(beforeDate) {
    try {
      const result = await this.model.deleteMany({
        timestamp: { $lt: beforeDate },
      });
      this.logger.info("Deleted old API Hits", { count: result.deletedCount });
      return result.deletedCount;
    } catch (error) {
      this.logger.error("Error deleting old API Hits", error);
      throw error;
    }
  }
}
