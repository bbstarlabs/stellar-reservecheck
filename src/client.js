export class RateLimitError extends Error {
  constructor(message = 'Rate limit reached (HTTP 429). Wait a moment and retry.') {
    super(message);
    this.name = 'RateLimitError';
  }
}

export async function fetchWithBackoff(url, { fetchImpl = fetch, maxRetries = 3, baseDelayMs = 250, sleep = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  let attempt = 0;
  while (true) {
    const res = await fetchImpl(url);
    if (res.status !== 429) return res;
    if (attempt >= maxRetries) {
      throw new RateLimitError('Horizon/RPC rate limit exceeded (HTTP 429). Try again shortly.');
    }
    const retryAfter = Number(res.headers?.get?.('Retry-After'));
    const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : baseDelayMs * (2 ** attempt);
    attempt += 1;
    await sleep(waitMs);
  }
}

export class ResponseCache {
  constructor(ttlMs = 30_000, nowFn = () => Date.now()) {
    this.ttlMs = ttlMs;
    this.nowFn = nowFn;
    this.entries = new Map();
  }

  get(key) {
    const hit = this.entries.get(key);
    if (!hit) return undefined;
    if (this.nowFn() - hit.storedAt >= this.ttlMs) {
      this.entries.delete(key);
      return undefined;
    }
    return hit.value;
  }

  set(key, value) {
    this.entries.set(key, { value, storedAt: this.nowFn() });
    return value;
  }

  invalidate(key) {
    if (key === undefined) this.entries.clear();
    else this.entries.delete(key);
  }
}
