const $ = (id) => document.getElementById(id);
const fmtUsd = (v) => v === null || v === undefined ? '—' : '$' + Math.round(v).toLocaleString('en-US');
const fmtPct = (v, d = 1) => v === null || v === undefined ? '—' : `${v >= 0 ? '+' : ''}${v.toFixed(d)}%`;
const cls = (v) => v === null || v === undefined ? '' : v >= 0 ? 'pos' : 'neg';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATUS_LABEL = { healthy: 'Healthy', watch: 'Watch', risk: 'At risk' };

let all = [];
let watch = new Set(JSON.parse(localStorage.getItem('subnetscope-watch') || '[]'));
let selected = null;

function saveWatch() { localStorage.setItem('subnetscope-watch', JSON.stringify([...watch])); }

function sparkline(points) {
  if (!points || points.length < 2) return '<p class="muted">No 7-day sparkline available.</p>';
  const w = 320, h = 70, min = Math.min(...points), max = Math.max(...points), span = max - min || 1;
  const pts = points.map((p, i) => `${(i / (points.length - 1)) * w},${h - 4 - ((p - min) / span) * (h - 8)}`).join(' ');
  const up = points[points.length - 1] >= points[0];
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="7 day alpha price sparkline">
    <polyline points="${pts}" fill="none" stroke="${up ? '#4cc38a' : '#f26d6d'}" stroke-width="2"/></svg>
    <p class="muted" style="font-size:12px;margin:2px 0">Alpha price, last 7 days (TAO)</p>`;
}

function renderDetail(s) {
  selected = s?.netuid ?? null;
  document.querySelectorAll('#rows tr').forEach((tr) => tr.classList.toggle('selected', Number(tr.dataset.netuid) === selected));
  if (!s) { $('detail').innerHTML = '<p class="muted">Select a subnet to see its score breakdown.</p>'; return; }
  const parts = s.parts.map((p) => `
    <div class="partRow"><span>${esc(p.label)}</span><span>${p.points} / ${p.max}</span></div>
    <div class="bar"><i style="width:${(p.points / p.max) * 100}%"></i></div>
    <div class="muted" style="font-size:12px;margin:-5px 0 8px">${esc(p.detail)}</div>`).join('');
  $('detail').innerHTML = `
    <h2>SN${s.netuid} · ${esc(s.name)}</h2>
    <p class="muted" style="margin:0 0 8px">${esc(s.description || 'No identity description published.')}</p>
    <div class="scoreBig">${s.score}<span class="muted" style="font-size:16px"> / 100</span>
      <span class="pill ${s.status}">${STATUS_LABEL[s.status]}</span></div>
    <p class="muted" style="font-size:12px">Health score is SubnetScope's own calculation, not a Taoswap field.</p>
    ${sparkline(s.sparkline7d)}
    <div class="facts">
      <div>Alpha price<b>${s.priceTao ?? '—'} TAO</b></div>
      <div>Market cap<b>${s.marketCapTao === null ? '—' : Math.round(s.marketCapTao).toLocaleString('en-US') + ' TAO'}</b></div>
      <div>Emission share<b>${s.emissionPercent === null ? '—' : s.emissionPercent.toFixed(3) + '%'}</b></div>
      <div>Volume 24h<b>${fmtUsd(s.volume24hUsd)}</b></div>
      <div>Pool depth −2%<b>${fmtUsd(s.depthDown2Usd)}</b></div>
      <div>Pool depth −5%<b>${fmtUsd(s.depthDown5Usd)}</b></div>
      <div>Holders<b>${s.holders ?? '—'}</b></div>
      <div>Top-10 share<b>${s.top10Share === null ? '—' : (s.top10Share * 100).toFixed(1) + '%'}</b></div>
      <div>Active miners<b>${s.activeMiners ?? '—'}</b></div>
      <div>Deregistration<b>${esc(s.deregRisk || 'unknown')}${s.pruneRank ? ` (prune rank ${s.pruneRank})` : ''}</b></div>
    </div>
    <h3>Why this status</h3>
    <ul class="reasons">${s.reasons.map((r) => `<li>${esc(r)}</li>`).join('') || '<li>No standout signals.</li>'}</ul>
    <h3>Score breakdown</h3>${parts}
    <p>${s.website ? `<a href="${esc(s.website)}" rel="noopener">Subnet website</a> · ` : ''}
    ${s.github ? `<a href="${esc(s.github)}" rel="noopener">GitHub</a> · ` : ''}
    <a href="https://taoswap.org" rel="noopener">Taoswap</a></p>`;
}

function visible() {
  let out = all;
  const status = $('status').value, q = $('q').value.trim().toLowerCase();
  const minE = parseFloat($('minEmission').value), minV = parseFloat($('minVolume').value);
  if (status) out = out.filter((s) => s.status === status);
  if (q) out = out.filter((s) => s.name.toLowerCase().includes(q) || String(s.netuid) === q);
  if (!Number.isNaN(minE)) out = out.filter((s) => (s.emissionPercent ?? 0) >= minE);
  if (!Number.isNaN(minV)) out = out.filter((s) => (s.volume24hUsd ?? 0) >= minV);
  if ($('watchOnly').checked) out = out.filter((s) => watch.has(s.netuid));
  const key = { score: 'score', emission: 'emissionPercent', volume: 'volume24hUsd', marketcap: 'marketCapTao', change24h: 'change24h', holders: 'holders', netuid: 'netuid' }[$('sort').value];
  return [...out].sort((a, b) => key === 'netuid' ? a.netuid - b.netuid : (b[key] ?? -Infinity) - (a[key] ?? -Infinity));
}

function renderRows() {
  const rows = visible();
  $('empty').hidden = rows.length > 0;
  $('rows').innerHTML = rows.map((s) => `<tr data-netuid="${s.netuid}" class="${s.netuid === selected ? 'selected' : ''}">
    <td><button class="star ${watch.has(s.netuid) ? 'on' : ''}" data-star="${s.netuid}" aria-label="Toggle watchlist">★</button></td>
    <td><b>SN${s.netuid}</b> ${esc(s.name)}</td>
    <td><b>${s.score}</b></td>
    <td><span class="pill ${s.status}">${STATUS_LABEL[s.status]}</span></td>
    <td>${s.priceTao ?? '—'}</td>
    <td class="${cls(s.change24h)}">${fmtPct(s.change24h)}</td>
    <td class="${cls(s.change7d)}">${fmtPct(s.change7d)}</td>
    <td>${s.emissionPercent === null ? '—' : s.emissionPercent.toFixed(3) + '%'}</td>
    <td>${fmtUsd(s.volume24hUsd)}</td>
    <td>${s.holders ?? '—'}</td>
    <td>${s.top10Share === null ? '—' : (s.top10Share * 100).toFixed(0) + '%'}</td>
    <td>${esc(s.deregRisk || '—')}</td></tr>`).join('');
  document.querySelectorAll('#rows tr').forEach((tr) => tr.addEventListener('click', (e) => {
    if (e.target.dataset.star) return;
    renderDetail(all.find((s) => s.netuid === Number(tr.dataset.netuid)));
  }));
  document.querySelectorAll('[data-star]').forEach((b) => b.addEventListener('click', () => {
    const id = Number(b.dataset.star);
    watch.has(id) ? watch.delete(id) : watch.add(id);
    saveWatch(); renderRows();
  }));
}

function renderSummary(sum) {
  const card = (k, v) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  $('summaryCards').innerHTML =
    card('Subnets monitored', sum.count) +
    card('Healthy', sum.healthy) + card('Watch', sum.watch) + card('At risk', sum.risk) +
    card('Total market cap', Math.round(sum.totalMarketCapTao).toLocaleString('en-US') + ' TAO') +
    card('Volume 24h', fmtUsd(sum.totalVolume24hUsd));
}

async function load() {
  const res = await fetch('/api/subnets');
  const data = await res.json();
  all = data.subnets;
  const badge = $('modeBadge');
  badge.textContent = data.mode === 'live' ? '● Live · Taoswap' : '● Demo data';
  badge.className = 'badge ' + data.mode;
  if (data.mode !== 'live' || data.note) {
    $('demoBanner').hidden = false;
    $('demoBanner').textContent = data.note || 'Demo mode: sample data, not live network figures.';
  }
  $('sourceLine').textContent = `Source: ${data.source} · fetched ${new Date(data.fetchedAt).toLocaleString()} · server cache 5 minutes · root subnet (SN0) excluded.`;
  renderSummary(data.summary);
  renderRows();
  const params = new URLSearchParams(location.search);
  if (params.get('status')) { $('status').value = params.get('status') === 'risk' ? 'risk' : params.get('status'); renderRows(); }
  const wanted = Number(params.get('netuid'));
  renderDetail(all.find((s) => s.netuid === wanted) || all[0] || null);
}

['q', 'status', 'minEmission', 'minVolume', 'sort', 'watchOnly'].forEach((id) =>
  $(id).addEventListener('input', renderRows));

$('exportCsv').addEventListener('click', () => {
  const rows = all.filter((s) => watch.has(s.netuid));
  if (!rows.length) { alert('Watchlist is empty. Star a subnet first.'); return; }
  const head = 'netuid,name,score,status,price_tao,change_24h_pct,change_7d_pct,emission_pct,volume_24h_usd,holders,top10_share,dereg_risk';
  const lines = rows.map((s) => [s.netuid, `"${s.name.replaceAll('"', '""')}"`, s.score, s.status, s.priceTao, s.change24h, s.change7d, s.emissionPercent, s.volume24hUsd, s.holders, s.top10Share, s.deregRisk].join(','));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([[head, ...lines].join('\n')], { type: 'text/csv' }));
  a.download = 'subnetscope-watchlist.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});

load().catch((err) => { $('modeBadge').textContent = 'failed to load: ' + err.message; });
