# SubnetScope — Bittensor Subnet Health Monitor

SubnetScope gives Bittensor developers and operators one screen to see which
subnets are healthy, which are weakening, and which are at risk: emission
share, alpha pool depth, trading volume, holder concentration, price trend,
active miners, and deregistration risk, combined into a transparent 0–100
health score with plain-language reasons.

Built for the **2026 Bittensor Global Hackathon, Developer Tools &
Infrastructure track** (monitoring and analytics). This is a new project,
built from scratch during the hackathon window (December 2026); no
pre-existing code was reused.

![SubnetScope overview: 137 subnets monitored live](docs/screenshot-overview.png)

![Subnet detail: Chutes SN64 health score breakdown](docs/screenshot-detail.png)

![At-risk subnet filter with Graphite SN43 detail](docs/screenshot-at-risk.png)

A short narrated demo video (85 seconds, English voice-over with captions)
is in [`docs/demo-narrated.mp4`](docs/demo-narrated.mp4). Screenshots were
captured on 13 December 2026 from live Taoswap data: 137 subnets monitored,
34 Healthy, 49 Watch, 54 At risk.

## Features

- Network summary: subnets monitored, Healthy / Watch / At risk counts,
  total market cap (TAO) and 24h volume (USD).
- Full subnet table (root subnet SN0 excluded): alpha price, 24h/7d change,
  emission share, 24h volume, holders, top-10 concentration,
  deregistration risk, health score and status.
- Filters: status, name/netuid search, minimum emission, minimum volume;
  sorting by score, emission, volume, market cap, price change, holders.
- Detail panel per subnet: score component breakdown with the raw figure
  behind every component, status reasons, pool depth at −2%/−5%, 7-day
  alpha price sparkline, identity links.
- Local watchlist (browser storage) with CSV export.
- Deep links: `?netuid=64`, `?status=risk`.
- Clearly labelled demo mode with invented sample subnets when the API is
  unreachable or `SUBNETSCOPE_DEMO=1` is set. Demo figures are never
  presented as live.

## Setup

Requires Node.js >= 20.12. No dependencies, no API key, no account.

```bash
npm start          # http://localhost:3000
PORT=8080 npm start
SUBNETSCOPE_DEMO=1 npm start   # force labelled demo data
npm run check      # syntax-check all source files
```

## How Bittensor data is used

SubnetScope reads the **Taoswap public API** (no key required,
https://docs.taoswap.org/developers/api-quickstart/):

- `GET https://api.taoswap.org/v2/subnets/` — one request returns every
  subnet: identity, alpha price and price evolution, market cap, emission
  share, 24h volume, holder count, top-10 share and HHI, active miners,
  alpha pool depth, deregistration risk/prune rank, and a 7-day sparkline.
- The server caches the response for 5 minutes and strips it to the fields
  the UI needs, so browser traffic never hits Taoswap directly and usage
  stays far below Taoswap's published per-IP rate limits.
- Every screen shows the source endpoint and fetch time, with attribution
  to Taoswap. If a refresh fails, the last live snapshot is served with a
  visible note; if no live snapshot exists, labelled demo data is shown.

## Health score methodology

The score is SubnetScope's own calculation, labelled as such in the UI —
it is not a Taoswap or Bittensor field:

| Component | Max | Basis |
| --- | --- | --- |
| Emission share | 20 | log scale, full at ≥ 3% of network emission |
| Pool depth | 20 | USD to move alpha price −2%, log scale to $500k |
| Volume 24h | 15 | USD volume, log scale to $200k |
| Holders & concentration | 15 | holder count (log) + inverse top-10 share |
| Price trend 7d | 10 | −30% → 0, +10% → full |
| Deregistration risk | 10 | Taoswap risk level (low / immune / medium / high / critical) |
| Active miners | 10 | square-root scale, full at 32 |

Hard caps: high/critical deregistration risk caps at 44, zero emission caps
at 64, pool depth under $2k caps at 54. Status: Healthy ≥ 65, Watch 45–64,
At risk < 45. Every component shows its raw input in the detail panel so
any score can be audited by hand.

## Guardrails

- Read-only monitoring. No wallet connection, no staking, no trading, no
  transaction signing.
- Not financial or staking advice. A high score is not a recommendation;
  alpha prices and emissions change every block.
- Missing source fields are shown as unknown, never invented.

## Limitations

- Single data source (Taoswap). Figures are as fresh as the 5-minute cache.
- The score is a heuristic summary, not an audit of subnet quality,
  incentive design, or team credibility.
- New subnets in their immunity period have little history; trend and
  emission components will read low until data accumulates.
- Root subnet (SN0) is excluded because it has no alpha pool or emission
  share comparable to the others.

## License

MIT — see [LICENSE](LICENSE).
