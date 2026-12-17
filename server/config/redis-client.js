import IORedis from "ioredis";
import logger from "./logger.js";

import { env } from "./env.js";

const isLocalDockerRedis =
  env.REDIS_HOST === "redis" ||
  env.REDIS_HOST === "127.0.0.1" ||
  env.REDIS_HOST === "localhost";

const redisClient = new IORedis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  connectTimeout: 2000,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  retryStrategy: (times) => {
    if (process.env.VERCEL && isLocalDockerRedis) return null;
    if (times > 3) return null;
    return Math.min(times * 200, 1000);
  },
});

redisClient.on("connect", () => {
  logger.info("Connected to Redis successfully");
});

redisClient.on("error", (err) => {
  logger.error("Redis connection error: " + err);
});

export default redisClient;
