import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchWithBackoff, RateLimitError, ResponseCache } from '../src/client.js';

test('fetchWithBackoff retries HTTP 429 and resolves once a 200 arrives', async () => {
  let calls = 0;
  const delays = [];
  const fetchImpl = async () => {
    calls += 1;
    if (calls < 3) return { status: 429, headers: new Map() };
    return { status: 200, ok: true, json: async () => ({ ok: true }) };
  };
  const res = await fetchWithBackoff('https://example.test/acct', {
    fetchImpl,
    baseDelayMs: 10,
    sleep: async ms => delays.push(ms),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(delays, [10, 20]);
});

test('fetchWithBackoff throws RateLimitError after exhausting retries', async () => {
  const fetchImpl = async () => ({ status: 429, headers: new Map() });
  await assert.rejects(
    () => fetchWithBackoff('https://example.test/acct', { fetchImpl, maxRetries: 2, baseDelayMs: 5, sleep: async () => {} }),
    RateLimitError,
  );
});

test('ResponseCache returns cached values before TTL and expires or invalidates cleanly', () => {
  let now = 1000;
  const cache = new ResponseCache(5000, () => now);
  cache.set('k', { balance: 10 });
  assert.deepEqual(cache.get('k'), { balance: 10 });
  now = 5999;
  assert.deepEqual(cache.get('k'), { balance: 10 });
  now = 6000;
  assert.equal(cache.get('k'), undefined);
  cache.set('k', { balance: 20 });
  cache.invalidate('k');
  assert.equal(cache.get('k'), undefined);
});
