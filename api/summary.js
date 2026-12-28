// Public read-only API: GET /api/summary?account=G...&network=mainnet
export default async function handler(req, res) {
  const { account = '', network = 'mainnet' } = req.query;
  if (!/^G[A-Z2-7]{55}$/.test(account)) {
    return res.status(400).json({ error: 'account must be a Stellar G... address' });
  }
  const horizon = network === 'testnet'
    ? 'https://horizon-testnet.stellar.org' : 'https://horizon.stellar.org';
  try {
    const [acctRes, ledgerRes] = await Promise.all([
      fetch(`${horizon}/accounts/${account}`),
      fetch(`${horizon}/ledgers?order=desc&limit=1`),
    ]);
    if (acctRes.status === 404) return res.status(404).json({ error: 'account not found on this network' });
    if (!acctRes.ok) return res.status(502).json({ error: 'Horizon error ' + acctRes.status });
    const acct = await acctRes.json();
    const ledger = await ledgerRes.json();
    const baseReserve = (ledger._embedded.records[0].base_reserve_in_stroops || 5000000) / 1e7;
    const native = acct.balances.find(b => b.asset_type === 'native');
    const balance = parseFloat(native.balance);
    const selling = parseFloat(native.selling_liabilities || '0');
    const units = 2 + acct.subentry_count + acct.num_sponsoring - acct.num_sponsored;
    const minimum = units * baseReserve;
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json({
      account, network, balanceXlm: balance, baseReserveXlm: baseReserve,
      subentries: acct.subentry_count, sponsoring: acct.num_sponsoring,
      sponsored: acct.num_sponsored, reserveUnits: units,
      minimumBalanceXlm: minimum, lockedInSellOffersXlm: selling,
      spendableXlm: Math.max(0, balance - minimum - selling),
      trustlines: acct.balances.filter(b => b.asset_type !== 'native').length,
      homeDomain: acct.home_domain || null,
    });
  } catch (e) {
    return res.status(502).json({ error: 'could not reach Horizon' });
  }
}
