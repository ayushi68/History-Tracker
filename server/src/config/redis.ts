import Redis from "ioredis";

/**
 * 🚀 For BullMQ: return plain connection options
 */
export function getRedisConnection() {
  const port = process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : 6379;
  
  return {
    host: process.env.REDIS_HOST || 'localhost',
    port: isNaN(port) ? 6379 : port,
    username: process.env.REDIS_USERNAME,
    password: process.env.REDIS_PASSWORD,

    // REQUIRED for Redis Cloud + BullMQ
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };
}

/**
 * 🚀 For manual Redis usage: return a Redis client instance
 */
let redisClient: Redis | null = null;

// export function getRedisConnection(): Redis {
//   if (!redisClient) {
//     redisClient = new Redis({
//       host: process.env.REDIS_HOST,
//       port: Number(process.env.REDIS_PORT),
//       username: process.env.REDIS_USERNAME,
//       password: process.env.REDIS_PASSWORD,

//       // Required for Redis Cloud (must disable built-in retry handling)
//       maxRetriesPerRequest: null,
//       enableReadyCheck: false,
//     });

//     redisClient.on("connect", () => {
//       console.log("✅ Redis connected successfully");
//     });

//     redisClient.on("error", (err) => {
//       console.error("❌ Redis connection error:", err);
//     });
//   }

//   return redisClient;
// }

/**
 * Close Redis connection
 */
export async function closeRedisConnection(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    console.log("🔌 Redis connection closed");
  }
}
