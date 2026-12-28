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

/** Basic shape check only — full StrKey checksum validation is a roadmap issue. */
export function looksLikeAccountAddress(value) {
  return typeof value === 'string' && /^G[A-Z2-7]{55}$/.test(value.trim());
}

export function looksLikeContractId(value) {
  return typeof value === 'string' && /^C[A-Z2-7]{55}$/.test(value.trim());
}
