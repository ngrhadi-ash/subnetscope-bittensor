# Screenshots

Captured 13 December 2026 from live Taoswap data (UI badge "Live · Taoswap",
no demo banner), 1600x1000:

1. `screenshot-overview.png` — summary cards (137 subnets, 34 Healthy,
   49 Watch, 54 At risk, market cap 4,207,391 TAO, 24h volume $6,803,760)
   plus the subnet table sorted by health score; lium.io SN51 top at 91.
2. `screenshot-detail.png` — `?netuid=64` Chutes detail: score 87/100
   Healthy, emission 6.766%, 11,890 holders, top-10 share 32.9%, pool
   depth, 7-day sparkline, status reasons, score breakdown.
3. `screenshot-at-risk.png` — `?status=risk` filter with Graphite SN43
   selected: score 36/100 At risk, emission 0.000%, 24h volume $44,
   top-10 share 91.5%.

`demo-narrated.mp4` — 85-second 1920x1080 narrated demo (English
voice-over + captions) built from these screenshots.

## Recapture

```bash
npm start   # live mode is the default; do not set SUBNETSCOPE_DEMO
```

Open http://localhost:3000 at 1600x1000 and capture `/`, `/?netuid=64`,
and `/?status=risk` (click an at-risk row so the detail panel matches the
filter). Check each shot: "Live · Taoswap" badge visible, numbers readable,
no demo banner. Live figures will differ from the capture above.
