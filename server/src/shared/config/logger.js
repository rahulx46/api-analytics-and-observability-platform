import winston from "winston";
import config from "./index.js";

/**
 * Winston logger configuration
 * Development: console + file logging
 * Production: console logging only (Docker captures logs)
 */

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: "YYYY-MM-DD HH:MM:SS" }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json(),
);

const transports = [new winston.transports.Console()];

if (config.node_env !== "production") {
  transports.push(
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
    }),
    new winston.transports.File({
      filename: "logs/combined.log",
    }),
  );
}

const logger = winston.createLogger({
  level: config.node_env === "production" ? "info" : "debug",
  format: logFormat,
  defaultMeta: { service: "api-monitoring" },
  transports,
});

export default logger;
