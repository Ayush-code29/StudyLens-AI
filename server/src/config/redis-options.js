import { env } from "./env.js";

const redisUrl = new URL(env.REDIS_URL);

export const bullRedisConnection = {
  host: redisUrl.hostname,
  port: Number(redisUrl.port || 6379),

  username: redisUrl.username
    ? decodeURIComponent(redisUrl.username)
    : undefined,

  password: redisUrl.password
    ? decodeURIComponent(redisUrl.password)
    : undefined,

  db:
    redisUrl.pathname.length > 1
      ? Number(redisUrl.pathname.slice(1))
      : 0,

  ...(redisUrl.protocol === "rediss:" ? { tls: {} } : {}),

  maxRetriesPerRequest: null
};