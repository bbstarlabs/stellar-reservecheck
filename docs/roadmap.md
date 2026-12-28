# Roadmap and contributor issue list

Genuine planned work, graded honestly for a future Drips Wave application.
100 = small/docs/tests · 150 = new check or edge cases · 200 = bigger feature

## v0.1 — Account reserve checker (done in scaffold)
- [x] Reserve maths library with unit tests
- [x] Account lookup UI (mainnet/testnet, live base reserve)

## Issues to open on GitHub
1. (100) Add full StrKey checksum validation for G/C addresses with tests
2. (100) Explain each account flag in plain English in the UI
3. (100) Docs page: "How to free locked XLM" (remove trustlines/offers safely)
4. (100) Copy-address and share-link buttons
5. (100) Loading and error states polish, mobile layout check
6. (150) List trustlines with balances, limits and liabilities per asset
7. (150) List open offers and how much XLM each one locks
8. (150) Signers and thresholds explainer (who can sign, weight vs threshold)
9. (150) Recent operations in plain English (last 10)
10. (150) Liquidity pool shares in the reserve breakdown
11. (150) Sponsorship detail: which entries are sponsored, by/for whom
12. (150) "What if" simulator: add/remove a trustline, see new minimum balance
13. (200) Soroban contract TTL checker via RPC getLedgerEntries (C... input)
14. (200) TTL expiry estimator: ledgers remaining to estimated date, extend-TTL CLI command generator
15. (200) Public JSON API endpoint for the reserve breakdown
16. (200) CLI tool: `reservecheck G... --network testnet`
17. (150) Muxed account (M...) support: decode to base G account
18. (100) Accessibility pass: labels, focus states, colour contrast

## Later
- Asset issuer checks (flags, home domain, stellar.toml link)
- Claimable balances owned by the account
- Embeddable widget for wallets and tutorials
