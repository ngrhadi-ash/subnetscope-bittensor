// Taoswap public API client. No key or account required.
// Docs: https://docs.taoswap.org/developers/api-quickstart/
// One list request returns every subnet; the server caches it for 5 minutes,
// far below Taoswap's published per-IP rate limits.
const BASE = process.env.TAOSWAP_BASE_URL || 'https://api.taoswap.org';

export async function fetchSubnets() {
  const url = `${BASE}/v2/subnets/`;
  const res = await fetch(url, {
    headers: { accept: 'application/json', 'accept-encoding': 'gzip' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Taoswap HTTP ${res.status}`);
  const body = await res.json();
  const results = Array.isArray(body?.results) ? body.results : null;
  if (!results) throw new Error('Taoswap response had no results array');
  return { results, source: 'GET https://api.taoswap.org/v2/subnets/', context: body.dereg_context || null };
}
