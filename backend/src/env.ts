/**
 * Loads environment variables from backend/.env into process.env.
 * Must be imported FIRST (before any module that reads process.env at load time,
 * e.g. the mailer or Prisma). Node >= 20.12 ships process.loadEnvFile().
 */
try {
  process.loadEnvFile();
} catch {
  // No .env file present — fall back to the real environment.
}

type RedisConnection = {
  host: string;
  port: number;
  maxRetriesPerRequest: null;
  username?: string;
  password?: string;
  tls?: Record<string, never>;
};

/**
 * Build a Redis connection config that works both locally and on managed
 * providers (Upstash, Railway, …). Prefers a full REDIS_URL (redis:// or
 * rediss:// with password) and falls back to REDIS_HOST/REDIS_PORT.
 */
function redisConnection(): RedisConnection {
  const conn: RedisConnection = { host: "127.0.0.1", port: 6379, maxRetriesPerRequest: null };

  const url = process.env.REDIS_URL;
  if (url) {
    const u = new URL(url);
    conn.host = u.hostname;
    conn.port = Number(u.port) || 6379;
    if (u.username) conn.username = decodeURIComponent(u.username);
    if (u.password) conn.password = decodeURIComponent(u.password);
    if (u.protocol === "rediss:") conn.tls = {}; // enable TLS
    return conn;
  }

  conn.host = process.env.REDIS_HOST || "127.0.0.1";
  conn.port = Number(process.env.REDIS_PORT) || 6379;
  if (process.env.REDIS_PASSWORD) conn.password = process.env.REDIS_PASSWORD;
  return conn;
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  redis: redisConnection(),
  maxEmailsPerHour: Number(process.env.MAX_EMAILS_PER_HOUR) || 100,
  workerConcurrency: Number(process.env.WORKER_CONCURRENCY) || 5,
  smtpFrom: process.env.SMTP_FROM || "ReachInbox <no-reply@reachinbox.dev>",
};
