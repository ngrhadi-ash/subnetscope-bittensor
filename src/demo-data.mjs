// Invented sample subnets for clearly labelled demo mode (API unreachable
// or SUBNETSCOPE_DEMO=1). Names and numbers are fictional.
const mk = (id, name, o) => ({
  id, name, symbol: 'α', registered_at: o.reg || '2025-01-01T00:00:00Z',
  identity: { name, description: o.desc || 'Demo subnet', url: '', github: '' },
  price: o.price, price_evolution_h_24: o.c24, price_evolution_d_7: o.c7, price_evolution_d_30: o.c30 ?? null,
  market_cap: o.mcap, fdv_usd: o.fdvUsd ?? null, emission_percent: o.emission,
  volume_24h: o.volTao, volume_24h_usd: o.volUsd, holders_count: o.holders,
  top10_share: o.top10, hhi_normalized: o.hhi ?? 0.05, nakamoto_coefficient: o.naka ?? 5,
  active_miners: o.miners, root_in_pool: o.pool, depth_down_2pct_usd: o.depth,
  depth_up_2pct_usd: o.depth, depth_down_5pct_usd: o.depth * 2.4,
  dereg: { risk_level: o.risk, is_immune: o.risk === 'immune', prune_rank: o.prune ?? null },
  sparkline_7d: o.spark,
});
const spark = (a, b) => Array.from({ length: 24 }, (_, i) => a + ((b - a) * i) / 23);

export const DEMO_SUBNETS = [
  mk(901, 'Demo Compute', { price: 0.052, c24: 1.2, c7: 4.5, mcap: 310000, emission: 5.8, volTao: 420, volUsd: 63000, holders: 10400, top10: 0.31, miners: 28, pool: 175000, depth: 260000, risk: 'low', spark: spark(0.05, 0.052) }),
  mk(902, 'Demo Inference', { price: 0.031, c24: -0.8, c7: -3.1, mcap: 180000, emission: 3.4, volTao: 260, volUsd: 39000, holders: 7200, top10: 0.38, miners: 22, pool: 98000, depth: 140000, risk: 'low', spark: spark(0.032, 0.031) }),
  mk(903, 'Demo Storage', { price: 0.018, c24: 0.4, c7: -8.2, mcap: 92000, emission: 1.6, volTao: 110, volUsd: 16500, holders: 3900, top10: 0.47, miners: 16, pool: 41000, depth: 58000, risk: 'low', spark: spark(0.0196, 0.018) }),
  mk(904, 'Demo Data', { price: 0.009, c24: -2.1, c7: -14.0, mcap: 44000, emission: 0.7, volTao: 55, volUsd: 8200, holders: 1800, top10: 0.58, miners: 9, pool: 19000, depth: 24000, risk: 'low', spark: spark(0.0105, 0.009) }),
  mk(905, 'Demo Agents', { price: 0.006, c24: 3.9, c7: -22.5, mcap: 26000, emission: 0.35, volTao: 38, volUsd: 5700, holders: 950, top10: 0.66, miners: 6, pool: 11000, depth: 13000, risk: 'medium', prune: 18, spark: spark(0.0077, 0.006) }),
  mk(906, 'Demo Vision', { price: 0.004, c24: -1.4, c7: -6.0, mcap: 15000, emission: 0.18, volTao: 14, volUsd: 2100, holders: 520, top10: 0.71, miners: 4, pool: 6200, depth: 6800, risk: 'medium', prune: 9, spark: spark(0.0043, 0.004) }),
  mk(907, 'Demo Signals', { price: 0.0025, c24: -4.2, c7: -31.0, mcap: 7000, emission: 0.05, volTao: 4, volUsd: 600, holders: 210, top10: 0.82, miners: 2, pool: 2600, depth: 2400, risk: 'high', prune: 2, spark: spark(0.0036, 0.0025) }),
  mk(908, 'Demo Newcomer', { price: 0.0044, c24: 9.1, c7: null, mcap: 900, emission: 0, volTao: 22, volUsd: 3300, holders: 140, top10: 0.78, miners: 0, pool: 700, depth: 900, risk: 'immune', reg: '2026-12-10T00:00:00Z', spark: spark(0.004, 0.0044) }),
  mk(909, 'Demo Research', { price: 0.022, c24: 0.9, c7: 2.2, mcap: 125000, emission: 2.2, volTao: 150, volUsd: 22500, holders: 5100, top10: 0.42, miners: 19, pool: 63000, depth: 86000, risk: 'low', spark: spark(0.0215, 0.022) }),
  mk(910, 'Demo Gaming', { price: 0.011, c24: -0.3, c7: -11.5, mcap: 38000, emission: 0.9, volTao: 70, volUsd: 10500, holders: 2600, top10: 0.52, miners: 11, pool: 23000, depth: 31000, risk: 'low', spark: spark(0.0124, 0.011) }),
];
