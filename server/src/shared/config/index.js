// this consists of global level configurations
import dotenv from "dotenv";

dotenv.config();

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

const jwtSecret = process.env.JWT_SECRET;

if (
  isProduction &&
  (!jwtSecret ||
    jwtSecret === "GENERATE_A_CRYPTO_HASH" ||
    jwtSecret.length < 32)
) {
  throw new Error(
    "A strong JWT_SECRET of at least 32 characters is required in production.",
  );
}

const config = {
  // Server
  node_env: nodeEnv,
  port: parseInt(process.env.PORT || "5000", 10),

  // MongoDB
  mongo: {
    uri: process.env.MONGO_URI || "mongodb://localhost:27017/api_monitoring",
    dbName: process.env.MONGO_DB_NAME || "api_monitoring",
  },

  // PostgreSQL
  postgres: {
    host: process.env.PG_HOST || "localhost",
    port: parseInt(process.env.PG_PORT || "5432", 10),
    database: process.env.PG_DATABASE || "api_monitoring",
    user: process.env.PG_USER || "postgres",
    password: process.env.PG_PASSWORD || "",
  },

  // RabbitMQ
  rabbitmq: {
    url: process.env.RABBITMQ_URL || "amqp://localhost:5672",
    queue: process.env.RABBITMQ_QUEUE || "api_hits",

    publisherConfirms: process.env.RABBITMQ_PUBLISHER_CONFIRMS === "true",

    retryAttempts: parseInt(process.env.RABBITMQ_RETRY_ATTEMPTS || "3", 10),

    retryDelay: parseInt(process.env.RABBITMQ_RETRY_DELAY || "1000", 10),
  },

  // JWT
  jwt: {
    secret: jwtSecret || "GENERATE_A_CRYPTO_HASH",
    expiresIn: process.env.JWT_EXPIRES_IN || "24h",
  },

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),

    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "1000", 10),
  },

  // Cookie Configuration
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    expiresIn: 24 * 60 * 60 * 1000,
  },
};

export default config;
