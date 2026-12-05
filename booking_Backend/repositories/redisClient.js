import "dotenv/config";
import { Redis } from "@upstash/redis";

const CACHE_PREFIX = "dauhotel:cache:";
const TIMEOUT_MS = 800;
const COOLDOWN_MS = 30_000;
let client;
let retryAt = 0;

function getClient() {
  if (client !== undefined) return client;
  const endpoint = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  let url;

  try {
    if (endpoint?.startsWith("https://") && !endpoint.includes("\\")) {
      url = new URL(endpoint);
    }
  } catch {
    // Địa chỉ sai định dạng được xử lý như cấu hình chưa có.
  }

  if (!token || /\s/.test(token) || !url || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    console.warn("[Redis] Kiểm tra UPSTASH_REDIS_REST_URL và UPSTASH_REDIS_REST_TOKEN. Đang dùng chế độ dự phòng.");
    client = null;
    return client;
  }

  client = new Redis({
    url: url.origin,
    token,
    signal: () => AbortSignal.timeout(TIMEOUT_MS),
    retry: { retries: 0 },
    automaticDeserialization: false,
    enableAutoPipelining: false,
  });
  return client;
}

export async function withRedis(operation) {
  if (Date.now() < retryAt) return null;
  const connection = getClient();
  if (!connection) return null;

  try {
    return await operation(connection);
  } catch (error) {
    if (Date.now() >= retryAt) {
      retryAt = Date.now() + COOLDOWN_MS;
      const authError = /WRONGPASS|NOAUTH|NOPERM|unauthorized|forbidden|invalid.*token|read.only/i.test(
        error instanceof Error ? error.message : "",
      );
      console.warn(authError
        ? "[Redis] Kiểm tra lại quyền của token Upstash REST. Đang dùng chế độ dự phòng."
        : "[Redis] Upstash REST không phản hồi hoặc đang lỗi. Đang dùng chế độ dự phòng.");
    }
    return null;
  }
}

const redisClient = {
  get: (key) => withRedis((redis) => redis.get(CACHE_PREFIX + key)),
  setEx: (key, seconds, value) =>
    withRedis((redis) => redis.set(CACHE_PREFIX + key, value, { ex: seconds })),
  del: (key) => withRedis((redis) => redis.del(CACHE_PREFIX + key)),
};

export default redisClient;
