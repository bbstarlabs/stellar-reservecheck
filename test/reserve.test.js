import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minimumBalance, spendableBalance, reserveBreakdown,
         looksLikeAccountAddress, looksLikeContractId } from '../src/reserve.js';

test('bare account needs 1 XLM minimum (2 x 0.5)', () => {
  assert.equal(minimumBalance({}), 1);
});

test('three trustlines and one offer: (2+4) x 0.5 = 3 XLM', () => {
  assert.equal(minimumBalance({ subentries: 4 }), 3);
});

test('sponsoring raises the reserve, being sponsored lowers it', () => {
  assert.equal(minimumBalance({ subentries: 2, sponsoring: 3 }), 3.5);
  assert.equal(minimumBalance({ subentries: 2, sponsored: 2 }), 1);
});

test('spendable = balance - minimum - selling liabilities', () => {
  assert.equal(spendableBalance({ balance: 10, subentries: 4 }), 7);
  assert.equal(spendableBalance({ balance: 10, subentries: 4, sellingLiabilities: 2.5 }), 4.5);
});

test('breakdown adds up', () => {
  const b = reserveBreakdown({ balance: 25, subentries: 6, sponsoring: 1, sponsored: 2, sellingLiabilities: 1 });
  assert.equal(b.reserveUnits, 7);
  assert.equal(b.minimumBalance, 3.5);
  assert.equal(b.spendable, 20.5);
  assert.equal(b.locked, 4.5);
});

test('custom base reserve is honoured (validator vote can change it)', () => {
  assert.equal(minimumBalance({ subentries: 2, baseReserve: 1 }), 4);
});

test('address shape checks', () => {
  assert.equal(looksLikeAccountAddress('G' + 'A'.repeat(55)), true);
  assert.equal(looksLikeAccountAddress('S' + 'A'.repeat(55)), false);
  assert.equal(looksLikeContractId('C' + 'A'.repeat(55)), true);
  assert.equal(looksLikeContractId('G' + 'A'.repeat(55)), false);
});
