// Simple in-memory cache for API responses
const cache = new Map<string, { data: any; timestamp: number }>();

const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

export function getCachedResponse(key: string): any | null {
  const cached = cache.get(key);
  if (!cached) return null;

  // Check if cache is expired
  if (Date.now() - cached.timestamp > CACHE_DURATION) {
    cache.delete(key);
    return null;
  }

  return cached.data;
}

export function setCachedResponse(key: string, data: any): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
  });
}

export function createCacheKey(
  prefix: string,
  params: Record<string, any>
): string {
  return `${prefix}:${JSON.stringify(params)}`;
}
