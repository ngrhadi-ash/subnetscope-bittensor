// SubnetScope core: normalization, health score, status, filtering.
// The health score is this project's own transparent calculation,
// not a Taoswap or Bittensor field.

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const logScore = (value, lo, hi, max) => {
  if (value === null || value <= 0) return 0;
  return clamp(((Math.log10(value) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * max, 0, max);
};

export function normalizeSubnet(raw) {
  const dereg = raw.dereg || null;
  return {
    netuid: raw.id,
    name: raw.name || raw.identity?.name || `Subnet ${raw.id}`,
    symbol: raw.symbol || '',
    description: raw.identity?.description || '',
    website: raw.identity?.url || '',
    github: raw.identity?.github || '',
    registeredAt: raw.registered_at || null,
    priceTao: num(raw.price),
    change1h: num(raw.price_evolution_h_1),
    change24h: num(raw.price_evolution_h_24),
    change7d: num(raw.price_evolution_d_7),
    change30d: num(raw.price_evolution_d_30),
    marketCapTao: num(raw.market_cap),
    fdvUsd: num(raw.fdv_usd),
    emissionPercent: num(raw.emission_percent),
    emissionChange30d: num(raw.emission_evolution_d_30),
    volume24hTao: num(raw.volume_24h),
    volume24hUsd: num(raw.volume_24h_usd),
    holders: num(raw.holders_count),
    top10Share: num(raw.top10_share),
    hhi: num(raw.hhi_normalized),
    nakamoto: num(raw.nakamoto_coefficient),
    activeMiners: num(raw.active_miners),
    rootInPoolTao: num(raw.root_in_pool),
    depthDown2Usd: num(raw.depth_down_2pct_usd),
    depthUp2Usd: num(raw.depth_up_2pct_usd),
    depthDown5Usd: num(raw.depth_down_5pct_usd),
    deregRisk: dereg?.risk_level || null,
    deregImmune: dereg?.is_immune ?? null,
    pruneRank: dereg?.prune_rank ?? null,
    sparkline7d: Array.isArray(raw.sparkline_7d) ? raw.sparkline_7d.filter((v) => typeof v === 'number') : [],
  };
}

const DEREG_POINTS = { low: 10, immune: 6, medium: 5, high: 2, critical: 0 };

export function scoreSubnet(s) {
  const parts = [];
  const add = (key, label, points, max, detail) =>
    parts.push({ key, label, points: Math.round(points * 10) / 10, max, detail });

  add('emission', 'Emission share', logScore(s.emissionPercent, 0.01, 3, 20), 20,
    s.emissionPercent === null ? 'emission not reported' : `${s.emissionPercent.toFixed(3)}% of network emission`);
  add('liquidity', 'Pool depth (sell 2%)', logScore(s.depthDown2Usd, 1000, 500000, 20), 20,
    s.depthDown2Usd === null ? 'depth not reported' : `$${Math.round(s.depthDown2Usd).toLocaleString('en-US')} to move price 2% down`);
  add('volume', 'Trading volume 24h', logScore(s.volume24hUsd, 100, 200000, 15), 15,
    s.volume24hUsd === null ? 'volume not reported' : `$${Math.round(s.volume24hUsd).toLocaleString('en-US')} in 24h`);
  const holderPts = logScore(s.holders, 10, 10000, 7.5);
  const concPts = s.top10Share === null ? 0 : clamp(1 - s.top10Share, 0, 1) * 7.5;
  add('holders', 'Holders & concentration', holderPts + concPts, 15,
    `${s.holders ?? 'unknown'} holders, top-10 share ${s.top10Share === null ? 'unknown' : (s.top10Share * 100).toFixed(1) + '%'}`);
  const trend = s.change7d === null ? 3 : clamp(((s.change7d + 30) / 40) * 10, 0, 10);
  add('trend', 'Alpha price trend 7d', trend, 10,
    s.change7d === null ? 'less than 7 days of price history' : `${s.change7d >= 0 ? '+' : ''}${s.change7d.toFixed(1)}% over 7 days`);
  add('dereg', 'Deregistration risk', DEREG_POINTS[s.deregRisk] ?? 4, 10,
    s.deregRisk ? `Taoswap deregistration risk: ${s.deregRisk}` : 'deregistration risk not reported');
  add('miners', 'Active miners', s.activeMiners === null ? 0 : clamp(Math.sqrt(s.activeMiners / 32), 0, 1) * 10, 10,
    s.activeMiners === null ? 'active miners not reported' : `${s.activeMiners} active miners`);

  let score = Math.round(parts.reduce((a, p) => a + p.points, 0));
  const caps = [];
  if (s.deregRisk === 'high' || s.deregRisk === 'critical') { score = Math.min(score, 44); caps.push('capped: high deregistration risk'); }
  if ((s.emissionPercent ?? 0) === 0) { score = Math.min(score, 64); caps.push('capped: no emission share yet'); }
  if ((s.depthDown2Usd ?? 0) < 2000) { score = Math.min(score, 54); caps.push('capped: very thin pool depth'); }

  const status = score >= 65 ? 'healthy' : score >= 45 ? 'watch' : 'risk';
  const reasons = [];
  if (s.emissionPercent !== null && s.emissionPercent >= 1) reasons.push(`strong emission share (${s.emissionPercent.toFixed(2)}%)`);
  if (s.emissionPercent !== null && s.emissionPercent < 0.05) reasons.push(`tiny emission share (${s.emissionPercent.toFixed(3)}%)`);
  if (s.depthDown2Usd !== null && s.depthDown2Usd >= 100000) reasons.push('deep alpha pool');
  if (s.depthDown2Usd !== null && s.depthDown2Usd < 5000) reasons.push('thin alpha pool, exits move the price');
  if (s.top10Share !== null && s.top10Share > 0.6) reasons.push(`concentrated: top 10 hold ${(s.top10Share * 100).toFixed(0)}%`);
  if (s.top10Share !== null && s.top10Share < 0.35) reasons.push('well distributed holder base');
  if (s.change7d !== null && s.change7d <= -20) reasons.push(`alpha down ${Math.abs(s.change7d).toFixed(0)}% in 7 days`);
  if (s.deregRisk === 'immune') reasons.push('new subnet, still in immunity period');
  if (s.deregRisk === 'high' || s.deregRisk === 'critical') reasons.push('near deregistration prune zone');
  if (s.activeMiners !== null && s.activeMiners <= 2) reasons.push(`only ${s.activeMiners} active miner(s)`);
  reasons.push(...caps);
  return { score, status, parts, reasons: reasons.slice(0, 5) };
}

export function enrich(rawList) {
  return rawList
    .filter((r) => r && typeof r.id === 'number' && r.id !== 0) // root subnet excluded
    .map((r) => {
      const s = normalizeSubnet(r);
      return { ...s, ...scoreSubnet(s) };
    });
}

export function summarize(subnets) {
  const sum = (k) => subnets.reduce((a, s) => a + (s[k] || 0), 0);
  return {
    count: subnets.length,
    healthy: subnets.filter((s) => s.status === 'healthy').length,
    watch: subnets.filter((s) => s.status === 'watch').length,
    risk: subnets.filter((s) => s.status === 'risk').length,
    totalMarketCapTao: Math.round(sum('marketCapTao')),
    totalVolume24hUsd: Math.round(sum('volume24hUsd')),
    totalEmissionPercent: Math.round(sum('emissionPercent') * 100) / 100,
  };
}

const SORTERS = {
  score: (s) => s.score, netuid: (s) => s.netuid, emission: (s) => s.emissionPercent ?? -1,
  volume: (s) => s.volume24hUsd ?? -1, marketcap: (s) => s.marketCapTao ?? -1,
  change24h: (s) => s.change24h ?? -999, holders: (s) => s.holders ?? -1,
};

export function filterSubnets(subnets, q = {}) {
  let out = [...subnets];
  if (q.status) out = out.filter((s) => s.status === q.status);
  if (q.q) {
    const needle = String(q.q).toLowerCase();
    out = out.filter((s) => s.name.toLowerCase().includes(needle) || String(s.netuid) === needle);
  }
  if (q.minEmission) out = out.filter((s) => (s.emissionPercent ?? 0) >= Number(q.minEmission));
  if (q.minVolume) out = out.filter((s) => (s.volume24hUsd ?? 0) >= Number(q.minVolume));
  const key = SORTERS[q.sort] ? q.sort : 'score';
  const dir = q.order === 'asc' ? 1 : -1;
  out.sort((a, b) => (SORTERS[key](a) - SORTERS[key](b)) * dir);
  return out;
}
