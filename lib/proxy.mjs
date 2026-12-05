/* Hardened, allowlist-only data proxy.
   GET /api/<route>?sport=..&league=..&id=..&dates=..
   Protection layers:
     1. method allowlist (GET/HEAD) and same-origin only (Sec-Fetch-Site / Origin checks)
     2. route + parameter allowlist (no free-form upstream URLs -> no SSRF / open proxy)
     3. per-IP token-bucket rate limit + global upstream concurrency cap + TheSportsDB budget
     4. in-memory cache with request coalescing, stale-if-error, and CDN cache headers
     5. upstream timeout, JSON content check, size cap, header scrubbing */
import { ROUTES, PARAM } from './routes.mjs';
import { SPORTS, leagueOf } from './catalog.mjs';
import { BASE_HEADERS } from './security.mjs';
import { aiReport } from './ai.mjs';
import { playerStats } from './playerstats.mjs';
import { handleAccounts } from './accounts.mjs';

const CFG = {
  ipCapacity: 90,          // burst size per IP
  ipRefillPerSec: 1.5,     // sustained ~90 requests/minute per IP
  maxConcurrentUpstream: 12,
  tsdbPerMinute: 25,       // TheSportsDB open tier allows ~30/min
  upstreamTimeoutMs: 9000,
  maxBodyBytes: 4_000_000, // Vercel response limit is 4.5 MB
  cacheEntries: 800,
  staleIfErrorSec: 86400,
};

/* ---------- rate limiting ---------- */
const buckets = new Map();
function takeToken(ip) {
  const now = Date.now();
  let b = buckets.get(ip);
  if (!b) { b = { t: CFG.ipCapacity, at: now }; buckets.set(ip, b); }
  b.t = Math.min(CFG.ipCapacity, b.t + ((now - b.at) / 1000) * CFG.ipRefillPerSec);
  b.at = now;
  if (buckets.size > 20000) for (const [k, v] of buckets) { if (now - v.at > 600000) buckets.delete(k); }
  if (b.t < 1) return { ok: false, retry: Math.ceil((1 - b.t) / CFG.ipRefillPerSec), left: 0 };
  b.t -= 1;
  return { ok: true, left: Math.floor(b.t) };
}

let inFlightUpstream = 0;
const tsdbStamps = [];
function tsdbBudget() {
  const now = Date.now();
  while (tsdbStamps.length && now - tsdbStamps[0] > 60000) tsdbStamps.shift();
  if (tsdbStamps.length >= CFG.tsdbPerMinute) return false;
  tsdbStamps.push(now);
  return true;
}

/* ---------- cache ---------- */
const cache = new Map();      // url -> { at, body, ttl }
const pending = new Map();    // url -> Promise
function cacheGet(url) { const e = cache.get(url); if (e) { cache.delete(url); cache.set(url, e); } return e; }
function cacheSet(url, e) {
  cache.set(url, e);
  while (cache.size > CFG.cacheEntries) cache.delete(cache.keys().next().value);
}

/* ---------- helpers ---------- */
const json = (status, obj, extra = {}) => new Response(JSON.stringify(obj), {
  status,
  headers: { ...BASE_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...extra },
});

export function clientIp(req, fallback = '0.0.0.0') {
  const h = req.headers;
  return (h.get('x-real-ip') || (h.get('x-forwarded-for') || '').split(',')[0] || fallback).trim().slice(0, 64);
}

function sameOriginOk(req, url) {
  const sfs = req.headers.get('sec-fetch-site');
  if (sfs && sfs !== 'same-origin' && sfs !== 'none') return false;
  const origin = req.headers.get('origin');
  if (origin) { try { if (new URL(origin).host !== url.host) return false; } catch { return false; } }
  return true;
}

/* Build the upstream URL from a validated request — returns { up, route } or { err } */
export function resolve(routeName, params) {
  const route = ROUTES[routeName];
  if (!route) return { err: 'unknown route' };
  const vals = {};
  for (const [k, v] of params) {
    if (!['sport', 'league', 'id', 'route', ...(route.up.includes('{title}') ? ['title'] : []), ...Object.values(route.q || {})].includes(k)) return { err: `unexpected parameter: ${k}` };
    if (k === 'sport' || k === 'league' || k === 'route') { vals[k] = v; continue; }
    const re = PARAM[k];
    if (!re || !re.test(v)) return { err: `invalid ${k}` };
    vals[k] = v;
  }
  let up = route.up;
  if (route.src === 'espn') {
    const sport = SPORTS[vals.sport];
    const lg = sport && leagueOf(vals.sport, vals.league);
    if (!sport || !lg || lg.src !== 'espn') return { err: 'unknown sport/league' };
    up = up.replace('{espn}', sport.espn).replace('{league}', lg.id);
  }
  if (up.includes('{title}')) {
    if (!vals.title || !PARAM.title.test(vals.title)) return { err: 'missing title' };
    up = up.replace('{title}', encodeURIComponent(vals.title.trim().replace(/ /g, '_')));
  }
  if (up.includes('{id}')) {
    if (!vals.id || !PARAM.id.test(vals.id)) return { err: 'missing id' };
    up = up.replace('{id}', vals.id);
  }
  const qs = new URLSearchParams(route.fix || {});
  for (const [upKey, ourKey] of Object.entries(route.q || {})) {
    if (ourKey === 'lname') {
      // TheSportsDB league lookups are restricted to leagues in our catalog
      const lg = vals.sport && leagueOf(vals.sport, vals.league);
      if (!lg || lg.src !== 'tsdb') return { err: 'unknown league' };
      qs.set(upKey, lg.tsdb.name);
    } else if (vals[ourKey] != null) qs.set(upKey, vals[ourKey]);
  }
  if ((routeName === 'tsdbpast' || routeName === 'tsdbnext')) {
    const lg = vals.sport && leagueOf(vals.sport, vals.league);
    if (!lg || lg.src !== 'tsdb') return { err: 'unknown league' };
    qs.set('id', lg.tsdb.id);
  }
  if (route.q && Object.values(route.q).includes('id') && !qs.get(Object.keys(route.q).find(k => route.q[k] === 'id'))) return { err: 'missing id' };
  const s = qs.toString();
  return { up: s ? `${up}?${s}` : up, route };
}

async function fetchUpstream(up, route) {
  if (inFlightUpstream >= CFG.maxConcurrentUpstream) throw Object.assign(new Error('busy'), { code: 503 });
  if (route.src === 'tsdb' && !tsdbBudget()) throw Object.assign(new Error('upstream budget'), { code: 503 });
  inFlightUpstream++;
  try {
    const r = await fetch(up, {
      // Wikimedia asks API clients to say where they come from; ESPN refuses that longer form (403)
      headers: { 'Accept': 'application/json', 'User-Agent': route.src === 'wiki' ? 'JogametricsDataProxy/1.0 (+https://jogametrics.vercel.app)' : 'JogametricsDataProxy/1.0' },
      redirect: route.src === 'wiki' ? 'follow' : 'error', // Wikipedia redirects renamed pages within en.wikipedia.org

      signal: AbortSignal.timeout(CFG.upstreamTimeoutMs),
    });
    if (route.src === 'wiki' && new URL(r.url).host !== 'en.wikipedia.org') throw Object.assign(new Error('unexpected redirect'), { code: 502 });
    if (!r.ok) throw Object.assign(new Error(`upstream ${r.status}`), { code: r.status === 404 ? 404 : 502 });
    const text = await r.text();
    if (text.length > CFG.maxBodyBytes) throw Object.assign(new Error('upstream too large'), { code: 502 });
    let data;
    try { data = JSON.parse(text); } catch { throw Object.assign(new Error('upstream not JSON'), { code: 502 }); }
    if (route.drop && data && typeof data === 'object') for (const k of route.drop) delete data[k];
    return JSON.stringify(data);
  } finally { inFlightUpstream--; }
}

/* ---------- optional AI overview & tactical analysis (see lib/ai.mjs) ---------- */
async function handleAi(req, url, rlHeaders) {
  if (req.method !== 'GET') return json(405, { error: 'method not allowed' }, { Allow: 'GET' });
  const params = new URLSearchParams(url.searchParams);
  params.delete('route');
  const sport = params.get('sport');
  if (!SPORTS[sport]) return json(400, { error: 'unknown sport' }, rlHeaders);
  const { up, route, err } = resolve('summary', params);
  if (err) return json(400, { error: err }, rlHeaders);
  const out = await aiReport(up, async () => JSON.parse(await fetchUpstream(up, route)), { sport });
  const maxAge = out.body && out.body.state === 'post' ? 86400 : 120;
  return json(out.status, out.body, out.status === 200
    ? { ...rlHeaders, 'Cache-Control': `public, max-age=60, s-maxage=${maxAge}`, 'Vary': 'Origin, Sec-Fetch-Site' }
    : rlHeaders);
}

/* ---------- footballer season statistics (see lib/playerstats.mjs) ---------- */
async function handlePlayerStats(req, url, rlHeaders) {
  const params = new URLSearchParams(url.searchParams);
  params.delete('route');
  const extra = [...params.keys()].find(k => k !== 'id');
  if (extra) return json(400, { error: `unexpected parameter: ${extra}` }, rlHeaders);
  const out = await playerStats(params.get('id'));
  return json(out.status, out.body, out.status === 200
    ? { ...rlHeaders, 'Cache-Control': `public, max-age=60, s-maxage=${out.maxAge}, stale-while-revalidate=${out.maxAge * 4}`, 'Vary': 'Origin, Sec-Fetch-Site' }
    : out.status === 503 ? { ...rlHeaders, 'Retry-After': '20' } : rlHeaders);
}

/* ---------- main entry ---------- */
export async function handleApi(req, { ip } = {}) {
  const url = new URL(req.url);
  const routeName = url.searchParams.get('route') || url.pathname.replace(/\/+$/, '').split('/').pop();
  const isAccount = routeName.startsWith('acc-');
  if (!isAccount && req.method !== 'GET' && req.method !== 'HEAD') return json(405, { error: 'method not allowed' }, { Allow: 'GET, HEAD' });
  if (!sameOriginOk(req, url)) return json(403, { error: 'cross-site requests are not allowed' });
  if (url.search.length > 300) return json(414, { error: 'query too long' });

  const rl = takeToken(ip || clientIp(req));
  const rlHeaders = { 'RateLimit-Limit': String(CFG.ipCapacity), 'RateLimit-Remaining': String(rl.left) };
  if (!rl.ok) return json(429, { error: 'rate limit exceeded — slow down' }, { ...rlHeaders, 'Retry-After': String(rl.retry) });

  if (isAccount) return handleAccounts(req, url, { route: routeName, ip: ip || clientIp(req) });
  if (routeName === 'aireport') return handleAi(req, url, rlHeaders);
  if (routeName === 'playerstats') {
    for (let i = 0; i < 3; i++) takeToken(ip || clientIp(req)); // one answer costs many upstream requests
    return handlePlayerStats(req, url, rlHeaders);
  }
  const { up, route, err } = resolve(routeName, url.searchParams);
  if (err) return json(400, { error: err }, rlHeaders);

  const hit = cacheGet(up);
  const now = Date.now();
  const okHeaders = (age, state) => ({
    ...BASE_HEADERS, ...rlHeaders,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': `public, max-age=${Math.min(route.ttl, 60)}, s-maxage=${route.ttl}, stale-while-revalidate=${route.ttl * 4}, stale-if-error=${CFG.staleIfErrorSec}`,
    'X-Robots-Tag': 'noindex',
    'X-Cache': state,
    'Vary': 'Origin, Sec-Fetch-Site',
    'Age': String(Math.max(0, Math.floor(age / 1000))),
  });
  if (hit && now - hit.at < route.ttl * 1000) return new Response(req.method === 'HEAD' ? null : hit.body, { status: 200, headers: okHeaders(now - hit.at, 'HIT') });

  try {
    let p = pending.get(up);
    if (!p) { p = fetchUpstream(up, route).finally(() => pending.delete(up)); pending.set(up, p); }
    const body = await p;
    cacheSet(up, { at: Date.now(), body });
    return new Response(req.method === 'HEAD' ? null : body, { status: 200, headers: okHeaders(0, 'MISS') });
  } catch (e) {
    if (hit && now - hit.at < CFG.staleIfErrorSec * 1000) return new Response(hit.body, { status: 200, headers: okHeaders(now - hit.at, 'STALE') });
    const code = e.code >= 400 && e.code < 600 ? e.code : 502; // a timeout's own code (23) is not a status
    return json(code, { error: code === 404 ? 'not found' : code === 503 ? 'data source busy, retry shortly' : 'data source unavailable' }, code === 503 ? { ...rlHeaders, 'Retry-After': '20' } : rlHeaders);
  }
}
