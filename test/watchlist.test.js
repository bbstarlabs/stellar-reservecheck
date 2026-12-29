import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadWatchlist, saveWatchlistEntry, removeWatchlistEntry, WATCHLIST_STORAGE_KEY } from '../src/watchlist.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

const VALID_G = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H';
const SECRET_S = 'SB' + 'A'.repeat(54);

test('watchlist rejects secret keys in address or label and never stores them', () => {
  const storage = memoryStorage();
  assert.throws(() => saveWatchlistEntry(storage, { address: SECRET_S, label: 'unsafe' }));
  assert.throws(() => saveWatchlistEntry(storage, { address: VALID_G, label: SECRET_S }));
  assert.equal(storage.getItem(WATCHLIST_STORAGE_KEY), null);
});

test('watchlist saves, updates, and removes valid G accounts per network', () => {
  const storage = memoryStorage();
  saveWatchlistEntry(storage, { address: VALID_G, label: 'Treasury', network: 'mainnet' });
  saveWatchlistEntry(storage, { address: VALID_G, label: 'Main Treasury', network: 'mainnet' });
  saveWatchlistEntry(storage, { address: VALID_G, label: 'Testnet Treasury', network: 'testnet' });
  let list = loadWatchlist(storage);
  assert.equal(list.length, 2);
  assert.equal(list[0].label, 'Testnet Treasury');
  list = removeWatchlistEntry(storage, { address: VALID_G, network: 'testnet' });
  assert.equal(list.length, 1);
  assert.equal(list[0].label, 'Main Treasury');
});
