/**
 * Pure analytics helpers for Stellar account data.
 * Feed them Horizon operation records; no network calls here.
 */

export function operationTypeCounts(operations = []) {
  const counts = {};
  for (const op of operations) {
    const type = op.type || 'unknown';
    counts[type] = (counts[type] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);
}

export function operationsByDay(operations = [], days = 14, now = new Date()) {
  const buckets = [];
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(start.getTime() - i * 86400000);
    buckets.push({ date: d.toISOString().slice(0, 10), count: 0 });
  }
  const index = new Map(buckets.map((b, i) => [b.date, i]));
  for (const op of operations) {
    const day = (op.created_at || '').slice(0, 10);
    if (index.has(day)) buckets[index.get(day)].count += 1;
  }
  return buckets;
}

const PAYMENT_TYPES = new Set(['payment', 'path_payment_strict_receive', 'path_payment_strict_send', 'create_account']);

/** Native XLM payments in/out for one account, from Horizon operation records. */
export function nativePaymentsSummary(operations = [], accountId) {
  let incoming = 0, outgoing = 0, incomingCount = 0, outgoingCount = 0;
  for (const op of operations) {
    if (!PAYMENT_TYPES.has(op.type)) continue;
    const isNative = op.type === 'create_account' || op.asset_type === 'native' ||
      op.source_asset_type === 'native' || op.destination_asset_type === 'native';
    if (!isNative) continue;
    const amount = parseFloat(op.amount || op.starting_balance || '0');
    if (!Number.isFinite(amount)) continue;
    const from = op.from || op.funder || op.source_account;
    const to = op.to || op.account;
    if (to === accountId && from !== accountId) { incoming += amount; incomingCount += 1; }
    if (from === accountId && to !== accountId) { outgoing += amount; outgoingCount += 1; }
  }
  const r7 = v => Math.round(v * 1e7) / 1e7;
  return {
    incoming: r7(incoming), outgoing: r7(outgoing),
    net: r7(incoming - outgoing), incomingCount, outgoingCount,
  };
}

export function trustlineRows(balances = []) {
  return balances
    .filter(b => b.asset_type !== 'native')
    .map(b => ({
      asset: b.asset_type === 'liquidity_pool_shares' ? 'LP shares' : (b.asset_code || '?'),
      issuer: b.asset_issuer || b.liquidity_pool_id || '',
      balance: parseFloat(b.balance || '0'),
      limit: b.limit ? parseFloat(b.limit) : null,
      buyingLiabilities: parseFloat(b.buying_liabilities || '0'),
      sellingLiabilities: parseFloat(b.selling_liabilities || '0'),
      authorized: b.is_authorized !== false,
    }))
    .sort((a, b) => b.balance - a.balance);
}

export function operationsToCsv(operations = []) {
  const header = 'created_at,type,source_account,from,to,amount,asset,transaction_hash';
  const esc = v => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const rows = operations.map(op => [
    op.created_at, op.type, op.source_account, op.from || op.funder || '',
    op.to || op.account || '', op.amount || op.starting_balance || '',
    op.asset_code || (op.asset_type === 'native' ? 'XLM' : ''), op.transaction_hash || '',
  ].map(esc).join(','));
  return [header, ...rows].join('\n');
}

export function describeOperation(op = {}) {
  const amount = op.amount || op.starting_balance;
  const asset = op.asset_code || (op.asset_type === 'native' ? 'XLM' : '');
  switch (op.type) {
    case 'payment': return `Payment of ${amount} ${asset}`.trim();
    case 'create_account': return `Account created with ${amount} XLM`;
    case 'change_trust': return `Trustline ${parseFloat(op.limit || '0') === 0 ? 'removed' : 'added/updated'}: ${asset}`;
    case 'manage_sell_offer': case 'manage_buy_offer': return `DEX offer ${op.offer_id && op.offer_id !== '0' ? 'updated' : 'created'}`;
    case 'set_options': return 'Account options changed (signers/flags/home domain)';
    case 'account_merge': return 'Account merged';
    case 'path_payment_strict_receive': case 'path_payment_strict_send': return `Path payment of ${amount} ${asset}`.trim();
    case 'invoke_host_function': return 'Soroban contract call';
    case 'extend_footprint_ttl': return 'Soroban TTL extended';
    case 'restore_footprint': return 'Soroban entry restored';
    default: return (op.type || 'unknown').replaceAll('_', ' ');
  }
}

export function counterpartyRanking(operations = [], accountId, sortBy = 'count') {
  const map = new Map();
  for (const op of operations) {
    if (!PAYMENT_TYPES.has(op.type)) continue;
    const isNative = op.type === 'create_account' || op.asset_type === 'native' ||
      op.source_asset_type === 'native' || op.destination_asset_type === 'native';
    if (!isNative) continue;
    const amount = parseFloat(op.amount || op.starting_balance || '0');
    if (!Number.isFinite(amount)) continue;
    const from = op.from || op.funder || op.source_account;
    const to = op.to || op.account;
    if (!from || !to || from === to) continue;
    let peer = null, inAmt = 0, outAmt = 0;
    if (to === accountId && from !== accountId) { peer = from; inAmt = amount; }
    else if (from === accountId && to !== accountId) { peer = to; outAmt = amount; }
    else continue;
    const cur = map.get(peer) || { address: peer, count: 0, inCount: 0, outCount: 0, volumeIn: 0, volumeOut: 0 };
    cur.count += 1;
    if (inAmt > 0) { cur.inCount += 1; cur.volumeIn += inAmt; }
    if (outAmt > 0) { cur.outCount += 1; cur.volumeOut += outAmt; }
    map.set(peer, cur);
  }
  const r7 = v => Math.round(v * 1e7) / 1e7;
  const list = [...map.values()].map(c => ({
    ...c,
    volumeIn: r7(c.volumeIn),
    volumeOut: r7(c.volumeOut),
    totalVolume: r7(c.volumeIn + c.volumeOut),
  }));
  if (sortBy === 'volumeIn') list.sort((a, b) => b.volumeIn - a.volumeIn || b.count - a.count);
  else if (sortBy === 'volumeOut') list.sort((a, b) => b.volumeOut - a.volumeOut || b.count - a.count);
  else if (sortBy === 'totalVolume') list.sort((a, b) => b.totalVolume - a.totalVolume || b.count - a.count);
  else list.sort((a, b) => b.count - a.count || b.totalVolume - a.totalVolume);
  return list;
}
