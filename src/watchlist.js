import { looksLikeAccountAddress } from './reserve.js';

export const WATCHLIST_STORAGE_KEY = 'reservecheck.watchlist.v1';

export function isSecretKeyLike(value) {
  return typeof value === 'string' && /^S[A-Z2-7]{10,}$/i.test(value.trim());
}

export function loadWatchlist(storage) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(item =>
      item && typeof item.address === 'string' && looksLikeAccountAddress(item.address) && !isSecretKeyLike(item.address),
    );
  } catch {
    return [];
  }
}

export function saveWatchlistEntry(storage, { address, label = '', network = 'mainnet' }) {
  const cleanAddr = String(address || '').trim();
  if (isSecretKeyLike(cleanAddr) || !looksLikeAccountAddress(cleanAddr)) {
    throw new Error('Only valid G... public account addresses can be saved to the watchlist.');
  }
  const cleanLabel = String(label || '').trim().slice(0, 64);
  if (isSecretKeyLike(cleanLabel)) {
    throw new Error('Secret-key-shaped values cannot be saved as a watchlist label.');
  }
  const cleanNet = network === 'testnet' ? 'testnet' : 'mainnet';
  const list = loadWatchlist(storage).filter(
    item => !(item.address === cleanAddr && item.network === cleanNet),
  );
  const next = [{ address: cleanAddr, label: cleanLabel, network: cleanNet }, ...list];
  if (storage) storage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function removeWatchlistEntry(storage, { address, network = 'mainnet' }) {
  const cleanNet = network === 'testnet' ? 'testnet' : 'mainnet';
  const next = loadWatchlist(storage).filter(
    item => !(item.address === address && item.network === cleanNet),
  );
  if (storage) storage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(next));
  return next;
}
