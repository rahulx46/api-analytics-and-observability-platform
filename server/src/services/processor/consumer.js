import { z } from "zod";
import rabbitmq from "../../shared/config/rabbitmq.js";
import mongodb from "../../shared/config/mongodb.js";
import postgres from "../../shared/config/postgres.js";
import config from "../../shared/config/index.js";
import logger from "../../shared/config/logger.js";
import processorContainer from "./Dependencies/dependencies.js";
import { EVENT_TYPES } from "../../shared/events/eventContracts.js";
import {
  RetryStrategy,
  isRetryable,
} from "../../shared/events/producer/RetryStrategy.js";
import { CircuitBreaker } from "../../shared/events/producer/CircuitBreaker.js";

const messageSchema = z.object({
  type: z.enum([EVENT_TYPES.API_HIT]),
  data: z.record(z.string(), z.unknown()),
  messageId: z.string().optional(),
  timestamp: z.union([z.string(), z.number()]).optional(),
});

/**
 * EventConsumer class handles receiving & processing events from RabbitMQ.
 * It coordinates message consumption, processing, DB connections, retry handling, circuitBreaker protection, message lifecycle management.
 *
 * @class EventConsumer
 * @constructor
 * @param {Object} dependencies - Dependencies required by the consumer.
 * @param {Object} dependencies.processorService - Service responsible for processing events.
 * @param {Object} dependencies.rabbitmq - RabbitMQ connection manager.
 * @param {Object} dependencies.mongodb - MongoDB connection manager.
 * @param {Object} dependencies.postgres - PostgreSQL connection manager.
 * @param {Object} dependencies.config - Application configuration.
 * @param {Object} dependencies.logger - Logger instance.
 * @param {RetryStrategy} dependencies.retryStrategy - Handles retry decisions and delays.
 * @param {CircuitBreaker} dependencies.circuitBreaker - Protects processing from repeated failures.
 */
class EventConsumer {
  constructor({
    processorService,
    rabbitmq,
    mongodb,
    postgres,
    config,
    logger,
    retryStrategy,
    circuitBreaker,
  }) {
    this._processorService = processorService;
    this._rabbitmq = rabbitmq;
    this._mongodb = mongodb;
    this._postgres = postgres;
    this._config = config;
    this._logger = logger;
    this._retryStrategy = retryStrategy;
    this._circuitBreaker = circuitBreaker;

    this.isRunning = false;
    this.channel = null;
    this._stats = {
      processed: 0,
      failed: 0,
      retried: 0,
      dlqRouted: 0,
      lastProcessedAt: null,
    };
    this._processesIds = new Set();
    this._poisonMessages = new Map(); // messageType ==> consecutive failure count
  }

  /**
   * Initializes & starts the EventConsumer.
   * Establishes DB connections, connects to RabbitMQ, configures message prefetch, registers channel event listeners, and starts consuming messages from configured queue.
   * Each message received is passes to _handleMessage() for processing. Manual ACK are enables so consumer controls message ACK and rejection.
   *
   * @async
   * @returns {Promise<void>} Resolves when consumer is registered successfully.
   * @throws {Error} If DB connections or consumer initializations fails.
   */
  async start() {
    try {
      await this._connectDatabases();
      this.channel = await this._rabbitmq.connect();
      const prefetch = this._config.consumer?.prefetch || 10;
      this.channel.prefetch(prefetch);

      this.channel.on("error", (err) => {
        this._logger.error("Consumer channel error: ", err);
        this._circuitBreaker.onFailure();
      });

      this.channel.on("close", () => {
        this._logger.warn("Consumer channel closed unexpectedly");
        if (this.isRunning) this._reconnect();
      });

      this._logger.info(
        `Started consuming from queue: ${this._config.rabbitmq.queue}`,
      );
      this.isRunning = true;

      await this.channel.consume(
        this._config.rabbitmq.queue,
        async (msg) => {
          if (msg != null) await this._handleMessage(msg);
        },
        { noAck: false, consumerTag: `consumer-${Date.now()}` },
      );

      this._logger.info("Event consumer is running");
    } catch (error) {
      this._logger.error("Failed to start consumer: ", error);
      await this._cleanup();
      throw error;
    }
  }

  /**
   * Cleans up consumer's active RMQ channel. Marks consumer as not running and closes the channelif one exists. Logs any error encountered during cleanup.
   * @private
   * @async
   * @method _cleanup
   * @returns {Promise<void>} Resolves after cleanup attempt completes.
   * @throws {Error} If channel closure fails, error is logged but not propagated.
   */
  async _cleanup() {
    try {
      this.isRunning = false;
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }
    } catch (error) {
      this._logger.error("Error during cleanup: ", error);
    }
  }

  /**
   * Establishes connection to MongoDB and PostgreSQL.
   * Attempts to connect to both DBs concurrently using Promise.all(). If either connection fails, retries the connection process upto 5 times with an increasing delay between attempts.
   * @async
   * @returns {Promise<void>} Resolves when both DB connections succeed.
   * @throws {Error} If DB connections fail after all retry attempts.
   */
  async _connectDatabases() {
    const maxRetries = 5;
    let retries = 0;

    while (retries < maxRetries) {
      try {
        this._logger.info("Connecting to databases...");
        await Promise.all([
          this._mongodb.connect(),
          this._postgres.testConnection(),
        ]);

        this._logger.info("Database connection established");
        return;
      } catch (error) {
        retries++;
        this._logger.error(
          `Database connection attempt ${retries} failed: `,
          error,
        );
        if (retries >= maxRetries) {
          throw new Error(
            `Failed to connect to databases after ${maxRetries} attempts`,
            { cause: error },
          );
        }
        await new Promise((resolve) => setTimeout(resolve, 5000 * retries));
      }
    }
  }

  /**
   * Attempts to restore RabbitMQ consumer after an unexpected channel disconnection.
   * Waits before reconnecting, obtains a new RMQ channel, reapplies prefetch configuration, registers channel event listeners, subscribes to configures queue again.
   * If reconnection fails, scheduels another attempt while consumer is still runnning.
   *
   * @private
   * @async
   * @method _reconnect
   * @returns {Promise<void>} Resolves after reconnection attempt completes.
   * @throws {Error} Does not explicitly propagate errors, they are logged, handled by scheduling another attempt when applicable.
   */
  async _reconnect() {
    try {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      this.channel = await this._rabbitmq.connect();
      const prefetch = this._config.consumer?.prefetch || 10;
      this.channel.prefetch(prefetch);

      this.channel.on("error", (err) => {
        this._logger.error("Consumer channel error: ", err);
        this._circuitBreaker.onFailure();
      });

      this.channel.on("close", () => {
        this._logger.warn("Consumer channel closed unexpectedly");
        if (this.isRunning) this._reconnect();
      });

      await this.channel.consume(
        this._config.rabbitmq.queue,
        async (msg) => {
          if (msg != null) await this._handleMessage(msg);
        },
        { noAck: false, consumerTag: `consumer-${Date.now()}` },
      );
    } catch (error) {
      this._logger.error("Failed to reconnect: ", error);
      if (this.isRunning) {
        setTimeout(() => this._reconnect(), 10000);
      }
    }
  }

  /**
   * Handles a message delivered by RabbitMQ. Checks whether circuitBreaker allows processing, parses & validates msg, and checks for previously processed messageIDs.
   * If message is new, it delegates event processing to _processesMessage(). On successful processing, it ACKs the message, updates processing statistics.
   * If processing fails, error is delegated to _handleProcessingError() for retry or DLQ routing.
   * @private
   * @async
   * @method _handleMessage
   * @param {Object} msg - RabbitMQ message received by consumer.
   * @returns {Promise<void>} Resolves after message handling flow completes.
   */
  async _handleMessage(msg) {
    if (!this._circuitBreaker.allowRequest()) {
      this._logger.warn("Circuit breaker OPEN, requeing message");
      this.channel.nack(msg, false, true);
      return;
    }

    const startTime = Date.now();
    let messageData = null;

    try {
      messageData = this._parseMessage(msg);

      // Idempotency
      if (this._processesIds.has(messageData.messageId)) {
        this._logger.debug("Duplicate message skipped", {
          messageId: messageData.messageId,
        });
        this.channel.ack(msg);
        return;
      }

      await this._processesMessage(messageData);

      this.channel.ack(msg);
      this._circuitBreaker.onSuccess();
      this._stats.processed++;
      this._stats.lastProcessedAt = new Date();

      this._processesIds.add(messageData.messageId);
      if (this._processesIds.size > 100_00) {
        const first = this._processesIds.values().next().value; // [2, 3, 4]
        this._processesIds.delete(first);
      }

      this._poisonMessages.delete(messageData.type);
    } catch (error) {
      await this._handleProcessingError(error, msg, messageData, startTime);
    }
  }

  /**
   * Parses and validates an incoming RabbitMQ message.
   * Converts msg buffer into a string, parses its JSON content, validates resulting object against message schema.
   * Extracts messageId, retryCount from msg properties and headers, falling back to payload or default values when needed.
   * @private
   * @method _parseMessage
   * @param {Object} msg - Incoming RabbitMQ message.
   * @returns {Object} Validated message data with messageId, retryCount.
   * @throws {Error} If JSON parsing or schema validation fails.
   */
  _parseMessage(msg) {
    try {
      const content = msg.content.toString();
      const messageData = JSON.parse(content);

      const parsed = messageSchema.safeParse(messageData);
      if (!parsed.success) {
        throw new Error(
          `Schema validation failed: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
        );
      }

      return {
        ...parsed.data,
        messageId:
          msg.properties.messageId || messageData.messageId || "unknown",
        retryCount: parseInt(
          msg.properties.headers?.["x-retry-count"] || 0,
          10,
        ),
      };
    } catch (error) {
      throw new Error(`Message parsing failed: ${error.message}`);
    }
  }

  /**
   * Dispatches a validated message to appropriate processing service. Checks msg event type, invokes corresponding processor service method.
   * @private
   * @async
   * @method _processesMessage
   * @param {Object} messageData - Validated message data.
   * @returns {Promise<void>} Resolves after event is processed.
   * @throws {Error} If message type is not supported or processing fails.
   */
  async _processesMessage(messageData) {
    switch (messageData.type) {
      case EVENT_TYPES.API_HIT:
        await this._processorService.processEvent(messageData.data);
        break;

      default:
        throw new Error(`Unknown event type: ${messageData.type}`);
    }
  }

  /**
   * Handles errors encountered while processing a RabbitMQ message. Updates failure statistics and CircuitBreaker state, and tracks consecutive processing failures by event type.
   * Determines whether error is retryable and whether message has remaining retry attempts.
   * Non-retryable msgs or msgs that have exhausted their retry allowance are routed to DLQ. Otherwise. the msg is scheduled for another processing attempt.
   * @private
   * @async
   * @method _handleProcessingError
   * @param {Error} error - Error encountered during message processing.
   * @param {Object} msg - Original RabbitMQ message.
   * @param {Object | null} messageData - Parsed message data, or null if parsing failed.
   * @param {number} startTime - Timestamp when message processing began.
   * @returns {Promise<void>} Resolves after failure handling completes.
   */
  async _handleProcessingError(error, msg, messageData, startTime) {
    const messageId =
      messageData?.messageId || msg.properties?.messageId || "unknown";
    const retryCount = messageData?.retryCount || 0;
    this._circuitBreaker.onFailure();
    this._stats.failed++;

    const eventType = messageData?.type || "unknown";
    const poisonCount = (this._poisonMessages.get(eventType) || 0) + 1;
    this._poisonMessages.set(eventType, poisonCount);
    if (poisonCount >= 10) {
      this._logger.error("Poison message pattern detected", {
        eventType,
        consecutiveFailures: poisonCount,
      });
    }

    // Non-retryable errors go straight to DLQ
    if (!isRetryable(error) || !this._retryStrategy.shouldRetry(retryCount)) {
      await this._sendToDLQ(
        msg,
        error,
        retryCount >= this._retryStrategy.maxRetries
          ? "MAX_RETRIES_EXCEEDED"
          : "NON_RETRYABLE",
      );
      return;
    }

    await this._retryMessage(msg, retryCount);
  }

  // async _sendToDLQ(msg, error, reason) {
  //   try {
  //     const dlqName = `${this._config.rabbitmq.queue}.dlq`;
  //     this.channel.sendToDLQ(dlqName, msg.content, {
  //       ...msg.properties,
  //       persistent: true,
  //       headers: {
  //         ...msg.properties.headers,
  //         "x-dlq-reason": reason,
  //         "x-dlq-error": error.message,
  //         "x-dlq-timestamp": Date.now(),
  //         "x-original-queue": this._config.rabbitmq.queue,
  //       },
  //     });

  //     this.channel.ack(msg);
  //     this._stats.dlqRouted++;
  //   } catch (error) {
  //     this._logger.error("Failed to send message to DLQ: ", error);
  //     this.channel.nack(msg, false, false);
  //   }
  // }

  /**
   * Rejects a msg so RMQ can route it to Dead Letter Queue.
   * Logs messageId, rejection reason, processing error. Rejects msg without requeing it, allowing queue's configured dead-letter routing exchange to handle routing.
   * Increments dead-letter routing statistic after issuing rejection.
   * @private
   * @async
   * @method _sendToDLQ
   * @param {Object} msg - Original RabbitMQ message.
   * @param {Error} error - Error that caused message to be rejected.
   * @param {string} reason - Reason for routing message to DLQ.
   * @returns {Promise<void>} Resolves after rejection handling completes.
   */
  async _sendToDLQ(msg, error, reason) {
    try {
      this._logger.error("Message rejected and routed to DLQ", {
        messageId: msg.properties.messageId,
        reason,
        error: error.message,
      });

      // RabbitMQ automatically routes this message to the DLQ
      // because api_hits has a dead-letter exchange configured.
      this.channel.nack(msg, false, false);

      this._stats.dlqRouted++;
    } catch (dlqError) {
      this._logger.error("Failed to reject message for DLQ", dlqError);
    }
  }

  /**
   * Schedules a failed message for another processing attempt. Calculates retry delay using configured RetryStrategy, updates message headers with retry information, and schedules msg to be republished to original RMQ queue.
   * The original msg is ACKed immediately after retry timer is scheduled, without waiting for republishing operation to complete.
   * @private
   * @async
   * @method _retryMessage
   * @param {Object} msg - Original RabbitMQ message.
   * @param {number} retryCount - Number of previous retry attempts.
   * @returns {Promise<void>} Resolves after scheduling retry & acknowledging the original message.
   */
  async _retryMessage(msg, retryCount) {
    const delay = this._retryStrategy.delay(retryCount);

    const retryHeaders = {
      ...msg.properties.headers,
      "x-retry-count": retryCount + 1,
      "x-retry-timestamp": Date.now(),
      "x-retry-delay": delay,
      "x-original-queue": this._config.rabbitmq.queue,
    };

    setTimeout(() => {
      try {
        this.channel.sendToQueue(this._config.rabbitmq.queue, msg.content, {
          ...msg.properties,
          headers: retryHeaders,
        });
        this._logger.info("Message scheduled for retry", {
          messageId: msg.properties.messageId,
          retryCount: retryCount + 1,
          delay,
        });
      } catch (error) {
        this._logger.error("Failed to schedule retry: ", error);
        this._sendToDLQ(msg, error, "RETRY_FAILED");
      }
    }, delay);

    this.channel.ack(msg);
    this._stats.retried++;
  }

  /**
   * Gracefully shuts down the consumer and releases its resources.
   * Closes consumer channel, shuts down RMQ, MongoDB, PostgreSQL connections concurrently. Logs any error encountered during shutdown process.
   * @public
   * @async
   * @method stop
   * @returns {Promise<void>} Resolves when shutdown completes.
   */
  async stop() {
    try {
      await this._cleanup();

      await Promise.all([
        this._rabbitmq.close(),
        this._mongodb.disconnect(),
        this._postgres.close(),
      ]);
    } catch (error) {
      this._logger.error("Error stopping consumer: ", error);
    }
  }
}

const retryStrategy = new RetryStrategy({
  maxRetries: config.rabbitmq.retryAttempts,
  baseDelayMs: config.rabbitmq.retryDelay,
  maxDelayMs: 30_000,
  jitterFactor: 0.3,
});

const circuitBreaker = new CircuitBreaker({
  failureThreshold: 5,
  cooldownMs: 30_000,
  halfOpenMaxAttempts: 3,
  logger,
});

const consumer = new EventConsumer({
  processorService: processorContainer.services.processorService,
  rabbitmq,
  mongodb,
  postgres,
  config,
  logger,
  retryStrategy,
  circuitBreaker,
});

/**
 * Starts consumer with retry support for startup failures.
 * Attempts to start consumer & retries failed startup attempts using configured exponential backoff strategy.
 * If max. no. of retries is exhausted, the process terminates with a non-zero exit code.
 * @async
 * @function startConsumerWithRetry
 * @returns {Promise<void>} Resolves after customer starts successfully.
 */
async function startConsumerWithRetry() {
  const startupRetry = new RetryStrategy({
    maxRetries: 5,
    baseDelayMs: 5000,
    maxDelayMs: 30_000,
  });
  let attempt = 0;

  while (startupRetry.shouldRetry(attempt) || attempt === 0) {
    try {
      logger.info(`Starting consumer (attempt ${attempt + 1})`);
      await consumer.start();
      logger.info("Consumer started successfully");
      return;
    } catch (error) {
      attempt++;
      logger.error(`Consumer start attempt ${attempt} failed`, error);

      if (!startupRetry.shouldRetry(attempt)) {
        logger.error("Max retries reached, exiting...");
        process.exit(1);
      }

      await startupRetry.wait(attempt - 1);
    }
  }
}

process.on("SIGINT", async () => {
  logger.info("Received SIGINT, shutting down gracefully...");
  await consumer.stop();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  logger.info("Received SIGTERM, shutting down gracefully...");
  await consumer.stop();
  process.exit(0);
});

process.on("uncaughtException", (error) => {
  logger.error("Uncaught exception", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error(
    "Unfinished promise rejection at: ",
    promise,
    "reason: ",
    reason,
  );
  process.exit(1);
});

startConsumerWithRetry();

export default consumer;
