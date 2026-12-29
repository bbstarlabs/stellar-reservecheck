# Stellar ReserveCheck

**Live demo:** https://stellar-reservecheck.vercel.app/

A free, read-only tool that explains **why part of your XLM balance is locked** on Stellar, and **when Soroban contract data expires**.

Paste a Stellar account address (`G...`) and ReserveCheck shows:

- Total XLM balance vs. spendable balance
- The minimum-balance (reserve) calculation, line by line
- Trustlines, offers, signers and data entries that increase your reserve
- Sponsorships that raise or lower your reserve
- Account flags, sequence number and home domain
- Mainnet and testnet support

Paste a Soroban contract ID (`C...`) and ReserveCheck shows its ledger-entry TTL (time to live), estimated days remaining, and the exact Stellar CLI command to extend it.

## Data analyst dashboard

- Activity chart: operations per day (14 days)
- Operation-type breakdown
- Native XLM payments in vs. out, with net flow
- Trustlines table with balances, limits and liabilities
- Signers and thresholds explainer
- Recent operations in plain English
- Compare two accounts side by side
- Export operations as CSV and the reserve breakdown as JSON
- Shareable links: `?account=G...&network=testnet`
- Transaction view: paste a transaction hash for fee, status and plain-English operations
- Asset view: paste `CODE:G...issuer` for supply, holders and issuer flags

## Public API

`GET https://stellar-reservecheck.vercel.app/api/summary?account=G...&network=mainnet`
returns JSON: balance, base reserve, subentries, minimum balance, locked in sell
offers, spendable XLM, trustline count. CORS-enabled, read-only.

## Safety

ReserveCheck only reads public Horizon / Soroban RPC data.

- It never connects to your wallet
- It never asks for a secret key (`S...`), seed phrase or password
- It never signs or submits transactions

If any site claiming to be ReserveCheck asks for your secret key, it is a scam. Close it.

## How the reserve maths works

Every Stellar account must keep a minimum balance:

```
minimum balance = (2 + subentries + sponsoring - sponsored) x base reserve
```

- **Base reserve** is currently 0.5 XLM, set by validator vote. ReserveCheck reads the live value from Horizon instead of hard-coding it.
- **Subentries** are trustlines, offers, extra signers and data entries. Each adds one base reserve.
- **Sponsoring / sponsored**: if you sponsor entries for another account, your reserve goes up; if another account sponsors yours, it goes down.
- XLM locked in open sell offers (selling liabilities) also cannot be sent until the offer is cancelled or filled.

```
spendable = balance - minimum balance - selling liabilities
```

## Run locally

```bash
npm test          # run the reserve-maths unit tests (Node 18+, no dependencies)
npx serve .       # or any static file server, then open index.html
```

## Roadmap

See [docs/roadmap.md](docs/roadmap.md) for planned features and the contributor issue list.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first, pick an open issue, and comment on it before starting work so effort is not duplicated.

## Licence

MIT — see [LICENSE](LICENSE).


## Rate-limit handling & caching

Horizon account requests retry HTTP `429` with exponential backoff (`Retry-After` honoured when present) and cache responses in memory for 30 seconds (`ResponseCache` TTL expiry; switching networks or clearing the key invalidates cached entries).
