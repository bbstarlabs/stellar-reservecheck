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

test('StrKey checksum validation for G and C addresses', () => {
  const validG = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7';
  const badChecksumG = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWNA';
  const validC = 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC4';
  const badChecksumC = 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABSC5';
  const muxedM = 'MAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4232';

  assert.equal(looksLikeAccountAddress(validG), true);
  assert.equal(looksLikeAccountAddress(badChecksumG), false);
  assert.equal(looksLikeAccountAddress('S' + validG.slice(1)), false);
  assert.equal(looksLikeAccountAddress(validC), false);
  assert.equal(looksLikeAccountAddress(muxedM), false);

  assert.equal(looksLikeContractId(validC), true);
  assert.equal(looksLikeContractId(badChecksumC), false);
  assert.equal(looksLikeContractId(validG), false);
  assert.equal(looksLikeContractId(muxedM), false);
});
