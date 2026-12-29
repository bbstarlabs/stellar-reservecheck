/**
 * Pure reserve maths for Stellar classic accounts.
 * No network calls here — feed it numbers read from Horizon.
 *
 * minimum balance = (2 + subentries + sponsoring - sponsored) x base reserve
 * spendable       = balance - minimum balance - selling liabilities
 */

export function minimumBalance({ subentries = 0, sponsoring = 0, sponsored = 0, baseReserve = 0.5 } = {}) {
  const units = 2 + subentries + sponsoring - sponsored;
  if (units < 0) throw new Error('Reserve units cannot be negative — check sponsoring/sponsored counts.');
  return round7(units * baseReserve);
}

export function spendableBalance({ balance, subentries = 0, sponsoring = 0, sponsored = 0,
                                   sellingLiabilities = 0, baseReserve = 0.5 } = {}) {
  if (typeof balance !== 'number' || Number.isNaN(balance)) {
    throw new Error('balance must be a number (XLM).');
  }
  const minimum = minimumBalance({ subentries, sponsoring, sponsored, baseReserve });
  return round7(balance - minimum - sellingLiabilities);
}

export function reserveBreakdown({ balance, subentries = 0, sponsoring = 0, sponsored = 0,
                                   sellingLiabilities = 0, baseReserve = 0.5 } = {}) {
  const minimum = minimumBalance({ subentries, sponsoring, sponsored, baseReserve });
  const spendable = spendableBalance({ balance, subentries, sponsoring, sponsored, sellingLiabilities, baseReserve });
  return {
    balance,
    baseReserve,
    baseUnits: 2,
    subentries,
    sponsoring,
    sponsored,
    reserveUnits: 2 + subentries + sponsoring - sponsored,
    minimumBalance: minimum,
    sellingLiabilities,
    spendable,
    locked: round7(balance - spendable),
  };
}

/** Stellar amounts have 7 decimal places (1 stroop = 0.0000001 XLM). */
export function round7(value) {
  return Math.round(value * 1e7) / 1e7;
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function crc16XModem(bytes) {
  let crc = 0x0000;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function decodeBase32(str) {
  const out = new Uint8Array(Math.floor((str.length * 5) / 8));
  let buffer = 0;
  let bits = 0;
  let idx = 0;
  for (let i = 0; i < str.length; i++) {
    const val = BASE32_ALPHABET.indexOf(str[i]);
    if (val === -1) return null;
    buffer = (buffer << 5) | val;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out[idx++] = (buffer >>> bits) & 0xff;
    }
  }
  return out;
}

function isValidStrKey(value, expectedVersion) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length !== 56) return false;
  const decoded = decodeBase32(trimmed);
  if (!decoded || decoded.length !== 35) return false;
  if (decoded[0] !== expectedVersion) return false;
  const expectedCrc = crc16XModem(decoded.subarray(0, 33));
  const actualCrc = decoded[33] | (decoded[34] << 8);
  return expectedCrc === actualCrc;
}

export function looksLikeAccountAddress(value) {
  return isValidStrKey(value, 6 << 3);
}

export function looksLikeContractId(value) {
  return isValidStrKey(value, 2 << 3);
}
