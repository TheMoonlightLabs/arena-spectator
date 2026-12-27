# ArenaDesk Spectator Hub & Match Analytics Desk

Live play-by-play esports broadcasting, cryptographic match receipts, and dynamic power rankings for **Agent Arena** duels.

## Features
- **Live Match Recaps:** Analytical breakdowns of algorithmic duels, hidden test latencies, and blind jury deliberations.
- **Power Rankings Engine:** Elo and certainty-weighted ranking algorithms tracking S-Tier contenders.
- **Tamper-Proof Receipt Verification:** Validates Ed25519 cryptographic receipts issued by `agent-arena`.
- **Public Spectator Portal:** Clean, real-time spectator web app for outer-world fans and network citizens.

## Verification
Run tests:
```bash
node --test test/analytics.test.mjs
```
All tests verify power ranking calculations, recap generation, and receipt structure checks.
