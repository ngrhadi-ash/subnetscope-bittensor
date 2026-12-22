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

## Try it in two minutes, no wallet needed

1. `npm start`, then open http://localhost:3000 — live data loads from the
   public Taoswap API, no key or account required. The header shows the
   source endpoint and fetch time.
2. Click the **At risk** filter (or open `/?status=risk`) and pick any
   subnet: the detail panel shows every score component with the raw
   figure behind it, plus plain-language status reasons.
3. Open `/?netuid=64` for a large, established subnet and compare its
   component breakdown with the at-risk one.
4. Star two or three subnets into the watchlist and export it as CSV —
   that file is the shareable artefact an analyst can send to a team.
5. No network? `SUBNETSCOPE_DEMO=1 npm start` runs the same UI on clearly
   labelled invented sample data.

## Short pitch and go-to-market

SubnetScope is a read-only health monitor for Bittensor developers, subnet
operators, and TAO holders who need to understand subnet conditions without
manually comparing raw explorer metrics. It combines emission share, alpha
pool depth, trading volume, holder concentration, seven-day price trend,
deregistration risk, and active miners into a transparent 0–100 health
score. Every score component shows the raw figure behind it, so users can
audit the result instead of trusting a black box.

The first users are subnet teams checking whether their market and
participation signals are weakening, developers evaluating which subnets to
build on, and community analysts who need a fast watchlist with CSV export.
Distribution starts with the open-source repository, Bittensor community
channels, and direct outreach to subnet teams whose public metrics are
already covered. The core monitor can remain free and open source;
sustainability can come from hosted alerts, historical snapshots, API
access, and team dashboards. The roadmap is alerting for score and
deregistration-risk changes, historical health trends, and additional
independent data sources to reduce reliance on a single API.

SubnetScope does not connect a wallet, stake, trade, or provide financial
advice. Its value is operational visibility: helping Bittensor participants
notice weakening subnets earlier and investigate the underlying figures
before making their own decisions.

## Why Bittensor — differentiation

Explorers and subnet lists already show the raw numbers: price, emission,
holders, volume. What they do not give is a verdict with reasons. A subnet
can look fine on price while its pool is too thin to exit, its emission is
near zero, its top 10 holders own most of the alpha, or it is drifting
toward the deregistration prune zone — and each of those facts lives in a
different column.

SubnetScope's differentiation is the layer on top of the raw data:

- **One auditable score, not a black box.** Seven components, each showing
  its raw input, weight, and points, so any score can be recomputed by
  hand from the detail panel.
- **Hard caps for fatal signals.** High/critical deregistration risk caps
  the score at 44, zero emission at 64, pool depth under $2k at 54 — a
  single dangerous signal cannot be averaged away by good marketing
  numbers. Data that is missing or stale never reads as healthy.
- **Status with plain-language reasons** (Healthy / Watch / At risk), so a
  subnet operator sees *why* their subnet is weakening, not just a number.
- **An artefact, not just a screen.** Watchlist plus CSV export turns a
  check into something a team can share and track over time.
- **Honest by construction.** Read-only, no wallet, demo data labelled,
  missing fields shown as unknown, and the score explicitly labelled as
  this project's calculation — never a staking recommendation.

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
npm test           # scoring unit tests (hard caps, status thresholds)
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

## For judges: where each deliverable lives

| Official deliverable | Where to verify it |
| --- | --- |
| Project overview and track | Top of this README; Developer Tools & Infrastructure (monitoring/analytics) |
| Open-source repo with setup and technical docs | This repo: Setup, How Bittensor data is used, Health score methodology; MIT license |
| Working prototype | `npm start` (live Taoswap data, no key); screenshots above; labelled demo mode offline |
| Demo video / walkthrough | [`docs/demo-narrated.mp4`](docs/demo-narrated.mp4), 85 seconds, English narration |
| Short pitch / go-to-market | "Short pitch and go-to-market" section above |
| Testnet deployment and NetUID | Not applicable — required only for Track 1 (Build a Subnet); this is Track 2 |

## What is known, estimated, and unknown

- **Known (reported by the source):** emission share, alpha price and
  changes, market cap, 24h volume, holder count, top-10 share, active
  miners, pool depth, and deregistration risk come from the Taoswap public
  API response; the UI shows the endpoint and fetch time, and every score
  component displays its raw input.
- **Estimated (this project's calculation):** the 0–100 health score, its
  component weights, hard caps, and Healthy / Watch / At risk status are
  SubnetScope heuristics, labelled as such in the UI. They summarise the
  reported figures; they are not Taoswap or Bittensor fields and not a
  staking recommendation.
- **Unknown (shown as unknown, never invented):** any field Taoswap does
  not report for a subnet — for example deregistration risk, active
  miners, or price history for very new subnets — is displayed as unknown
  and scores conservatively instead of being filled in. Subnet quality,
  incentive design, and team credibility are not assessed at all.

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
