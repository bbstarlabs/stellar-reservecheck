import { test } from 'node:test';
import assert from 'node:assert/strict';
import { operationTypeCounts, operationsByDay, nativePaymentsSummary,
         trustlineRows, operationsToCsv, counterpartyRanking, describeOperation } from '../src/analytics.js';

const ME = 'G' + 'A'.repeat(55);
const OTHER = 'G' + 'B'.repeat(55);
const ops = [
  { type:'payment', from:OTHER, to:ME, amount:'10', asset_type:'native', created_at:'2026-12-28T01:00:00Z', source_account:OTHER, transaction_hash:'aa' },
  { type:'payment', from:ME, to:OTHER, amount:'3.5', asset_type:'native', created_at:'2026-12-28T02:00:00Z', source_account:ME, transaction_hash:'bb' },
  { type:'change_trust', asset_code:'USDC', limit:'1000', created_at:'2026-12-27T02:00:00Z', source_account:ME },
  { type:'payment', from:OTHER, to:ME, amount:'99', asset_type:'credit_alphanum4', asset_code:'USDC', created_at:'2026-12-28T03:00:00Z', source_account:OTHER },
];

test('operation type counts sorted', () => {
  assert.deepEqual(operationTypeCounts(ops)[0], { type:'payment', count:3 });
});

test('operations by day buckets', () => {
  const days = operationsByDay(ops, 3, new Date('2026-12-28T12:00:00Z'));
  assert.deepEqual(days.map(d => d.count), [0, 1, 3]);
});

test('native payments in/out ignores non-native and self', () => {
  const s = nativePaymentsSummary(ops, ME);
  assert.equal(s.incoming, 10); assert.equal(s.outgoing, 3.5); assert.equal(s.net, 6.5);
});

test('trustline rows exclude native, sorted by balance', () => {
  const rows = trustlineRows([
    { asset_type:'native', balance:'50' },
    { asset_type:'credit_alphanum4', asset_code:'USDC', asset_issuer:OTHER, balance:'20', limit:'1000' },
    { asset_type:'credit_alphanum12', asset_code:'LONGASSET', asset_issuer:OTHER, balance:'5' },
  ]);
  assert.equal(rows.length, 2); assert.equal(rows[0].asset, 'USDC');
});

test('csv export escapes and headers', () => {
  const csv = operationsToCsv(ops);
  assert.ok(csv.startsWith('created_at,type,'));
  assert.equal(csv.split('\n').length, 5);
});

test('describe operations in plain English', () => {
  assert.equal(describeOperation(ops[0]), 'Payment of 10 XLM');
  assert.equal(describeOperation(ops[2]), 'Trustline added/updated: USDC');
  assert.equal(describeOperation({ type:'invoke_host_function' }), 'Soroban contract call');
});

test('counterpartyRanking ranks peers by count and volume and excludes self-payments', () => {
  const sample = [
    { type: 'payment', from: OTHER, to: ME, amount: '25', asset_type: 'native' },
    { type: 'payment', from: ME, to: OTHER, amount: '5', asset_type: 'native' },
    { type: 'payment', from: ME, to: ME, amount: '999', asset_type: 'native' },
    { type: 'payment', from: 'G' + 'C'.repeat(55), to: ME, amount: '50', asset_type: 'native' },
  ];
  const byCount = counterpartyRanking(sample, ME, 'count');
  assert.equal(byCount.length, 2);
  assert.equal(byCount[0].address, OTHER);
  assert.equal(byCount[0].count, 2);
  assert.equal(byCount[0].volumeIn, 25);
  assert.equal(byCount[0].volumeOut, 5);
  const byVol = counterpartyRanking(sample, ME, 'volumeIn');
  assert.equal(byVol[0].address, 'G' + 'C'.repeat(55));
});
