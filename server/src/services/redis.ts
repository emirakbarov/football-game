// server/src/services/redis.ts
import { Redis } from '@upstash/redis';
import { env } from '../config/env';

let redisClient: Redis | null = null;

export function getRedis(): Redis | null {
  if (!env.upstashRedisUrl?.startsWith('https://') || !env.upstashRedisToken) {
    return null;
  }
  if (!redisClient) {
    try {
      redisClient = new Redis({
        url: env.upstashRedisUrl,
        token: env.upstashRedisToken,
      });
    } catch {
      return null;
    }
  }
  return redisClient;
}

export async function redisGet<T>(key: string): Promise<T | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    return await redis.get<T>(key);
  } catch {
    return null;
  }
}

export async function redisSet(
  key: string,
  value: unknown,
  ttlSeconds?: number
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    if (ttlSeconds) {
      await redis.set(key, value, { ex: ttlSeconds });
    } else {
      await redis.set(key, value);
    }
  } catch {
    // silent fallback
  }
}

export async function redisZadd(
  key: string,
  score: number,
  member: string
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.zadd(key, { score, member });
  } catch {
    // silent fallback
  }
}

export async function redisZrange(
  key: string,
  start: number,
  stop: number,
  options?: { rev?: boolean }
): Promise<string[]> {
  const redis = getRedis();
  if (!redis) return [];
  try {
    if (options?.rev) {
      return (await redis.zrange(key, start, stop, { rev: true })) as string[];
    }
    return (await redis.zrange(key, start, stop)) as string[];
  } catch {
    return [];
  }
}

export async function redisZscore(
  key: string,
  member: string
): Promise<number | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    return await redis.zscore(key, member);
  } catch {
    return null;
  }
}

export async function redisHset(
  key: string,
  field: string,
  value: unknown
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.hset(key, { [field]: value });
  } catch {
    // silent fallback
  }
}

export async function redisHget<T>(
  key: string,
  field: string
): Promise<T | null> {
  const redis = getRedis();
  if (!redis) return null;
  try {
    return await redis.hget<T>(key, field);
  } catch {
    return null;
  }
}
