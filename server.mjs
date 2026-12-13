import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { enrich, summarize, filterSubnets } from './src/scope.mjs';
import { fetchSubnets } from './src/taoswap.mjs';
import { DEMO_SUBNETS } from './src/demo-data.mjs';

const ROOT = fileURLToPath(new URL('./public/', import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const CACHE_MS = 5 * 60 * 1000;
const FORCE_DEMO = process.env.SUBNETSCOPE_DEMO === '1';
let cache = null; // { at, mode, subnets, source, context, note }

async function loadData() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache;
  if (!FORCE_DEMO) {
    try {
      const { results, source, context } = await fetchSubnets();
      cache = { at: Date.now(), mode: 'live', subnets: enrich(results), source, context, note: null };
      return cache;
    } catch (err) {
      if (cache?.mode === 'live') { cache.note = `refresh failed (${err.message}); showing last live snapshot`; return cache; }
      cache = { at: Date.now(), mode: 'demo', subnets: enrich(DEMO_SUBNETS), source: 'demo sample data', context: null, note: `Taoswap unreachable (${err.message}); showing labelled demo data` };
      return cache;
    }
  }
  cache = { at: Date.now(), mode: 'demo', subnets: enrich(DEMO_SUBNETS), source: 'demo sample data', context: null, note: 'demo mode forced by SUBNETSCOPE_DEMO=1' };
  return cache;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/health') {
      const d = await loadData();
      return json(res, 200, { ok: true, mode: d.mode, subnets: d.subnets.length, fetchedAt: new Date(d.at).toISOString() });
    }
    if (url.pathname === '/api/subnets') {
      if (req.method !== 'GET') return json(res, 405, { error: 'method not allowed' });
      const d = await loadData();
      const q = Object.fromEntries(url.searchParams);
      const filtered = filterSubnets(d.subnets, q);
      return json(res, 200, {
        mode: d.mode, note: d.note, source: d.source, fetchedAt: new Date(d.at).toISOString(),
        context: d.context, summary: summarize(d.subnets), count: filtered.length, subnets: filtered,
      });
    }
    if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'not found' });
    const rel = url.pathname === '/' ? 'index.html' : normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
    const file = join(ROOT, rel);
    if (!file.startsWith(ROOT)) { res.writeHead(404); return res.end('not found'); }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
});

server.listen(PORT, () => console.log(`SubnetScope on http://localhost:${PORT} (${FORCE_DEMO ? 'demo' : 'live Taoswap, 5-minute cache'})`));
