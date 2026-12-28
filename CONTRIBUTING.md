# Contributing to Stellar ReserveCheck

Thanks for helping. This project is small on purpose: a read-only tool that explains Stellar reserves and Soroban TTL in plain language.

## Before you start

1. Pick an open issue and comment that you are taking it, so work is not duplicated.
2. For anything bigger than a small fix, open an issue first and describe the change.

## Setup

```bash
git clone <repo-url>
cd stellar-reservecheck
npm test
```

Node 18+ is enough. There are no runtime dependencies yet; please keep it that way unless an issue agrees otherwise.

## Rules that keep users safe

- **Read-only forever.** Never add wallet connection, transaction signing, or anything that asks for a secret key or seed phrase.
- **Never hard-code the base reserve.** Read it live from Horizon; 0.5 XLM is only a fallback.
- **Show your maths.** Any number shown to a user must be explainable line by line.
- **Tests for maths.** Changes to `src/reserve.js` need unit tests with known values.

## Pull requests

- One issue per PR, small and focused.
- Describe what changed, how you tested it, and link the issue (`Closes #123`).
- CI (tests) must pass.
- Be kind in reviews; maintainers aim to respond within a few days, faster during a Drips Wave.
