// Scoring tests: hard caps, status thresholds, missing-data behaviour.
// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreSubnet, enrich, summarize, filterSubnets } from '../src/scope.mjs';

// A subnet that maxes every component: score 100 before caps.
const strong = {
  emissionPercent: 3,
  depthDown2Usd: 500_000,
  volume24hUsd: 200_000,
  holders: 10_000,
  top10Share: 0,
  change7d: 10,
  deregRisk: 'low',
  activeMiners: 32,
};

test('strong subnet scores 100 and is healthy', () => {
  const r = scoreSubnet(strong);
  assert.equal(r.score, 100);
  assert.equal(r.status, 'healthy');
  assert.equal(r.parts.length, 7);
  assert.equal(r.parts.reduce((a, p) => a + p.max, 0), 100);
});

test('hard cap: high/critical deregistration risk caps at 44 (at risk)', () => {
  for (const deregRisk of ['high', 'critical']) {
    const r = scoreSubnet({ ...strong, deregRisk });
    assert.equal(r.score, 44);
    assert.equal(r.status, 'risk');
    assert.ok(r.reasons.some((x) => x.includes('capped')));
  }
});

test('hard cap: zero emission caps at 64 (watch, never healthy)', () => {
  const r = scoreSubnet({ ...strong, emissionPercent: 0 });
  assert.equal(r.score, 64);
  assert.equal(r.status, 'watch');
});

test('hard cap: pool depth under $2k caps at 54', () => {
  const r = scoreSubnet({ ...strong, depthDown2Usd: 1_999 });
  assert.equal(r.score, 54);
  assert.equal(r.status, 'watch');
});

test('status thresholds: 65 healthy, 64 watch, 45 watch, 44 risk', () => {
  // Sweep volume to land exactly on each boundary score, then check status.
  const byScore = new Map();
  const bases = [
    // Mid-strength subnet: volume sweep crosses the 64/65 boundary.
    { emissionPercent: 0.2, depthDown2Usd: 20_000, holders: 500, top10Share: 0.5, change7d: 0, deregRisk: 'low', activeMiners: 16 },
    // Weaker subnet: volume sweep crosses the 44/45 boundary.
    { emissionPercent: 0.05, depthDown2Usd: 5_000, holders: 100, top10Share: 0.7, change7d: -10, deregRisk: 'medium', activeMiners: 9 },
  ];
  for (const base of bases) {
    for (let v = 100; v <= 200_000; v = Math.ceil(v * 1.01)) {
      const r = scoreSubnet({ ...base, volume24hUsd: v });
      if (!byScore.has(r.score)) byScore.set(r.score, r.status);
    }
  }
  for (const [score, status] of [[65, 'healthy'], [64, 'watch'], [45, 'watch'], [44, 'risk']]) {
    assert.equal(byScore.get(score), status, `score ${score} should be ${status}`);
  }
});

test('missing fields score conservatively and never read as healthy', () => {
  const r = scoreSubnet({
    emissionPercent: null, depthDown2Usd: null, volume24hUsd: null,
    holders: null, top10Share: null, change7d: null,
    deregRisk: null, activeMiners: null,
  });
  assert.equal(r.status, 'risk');
  assert.ok(r.score < 45);
  assert.ok(r.parts.every((p) => typeof p.detail === 'string' && p.detail.length > 0));
});

test('weak subnet is at risk with explanatory reasons', () => {
  const r = scoreSubnet({
    emissionPercent: 0.01, depthDown2Usd: 3_000, volume24hUsd: 500,
    holders: 50, top10Share: 0.9, change7d: -25,
    deregRisk: 'medium', activeMiners: 1,
  });
  assert.equal(r.status, 'risk');
  assert.ok(r.reasons.length >= 2);
});

test('enrich excludes root subnet SN0; summarize and filter agree', () => {
  const raw = (id, extra = {}) => ({
    id, name: `Subnet ${id}`, price: 1, emission_percent: 3,
    volume_24h_usd: 200_000, holders_count: 10_000, top10_share: 0,
    price_evolution_d_7: 10, active_miners: 32,
    depth_down_2pct_usd: 500_000, dereg: { risk_level: 'low' }, ...extra,
  });
  const list = enrich([raw(0), raw(64), raw(43, { dereg: { risk_level: 'critical' } })]);
  assert.deepEqual(list.map((s) => s.netuid), [64, 43]);
  const sum = summarize(list);
  assert.equal(sum.count, 2);
  assert.equal(sum.healthy, 1);
  assert.equal(sum.risk, 1);
  assert.deepEqual(filterSubnets(list, { status: 'risk' }).map((s) => s.netuid), [43]);
  assert.deepEqual(filterSubnets(list, { q: '64' }).map((s) => s.netuid), [64]);
});
