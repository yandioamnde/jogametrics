// Starts the server on a spare port and checks the data gateway + protections end to end.
// Usage: node scripts/smoke-test.mjs   (needs network access to ESPN / TheSportsDB)
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 18000 + Math.floor(Math.random() * 1000);
const B = `http://localhost:${PORT}`;
const DATA = join(tmpdir(), `jm-test-${PORT}.json`);
const srv = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], { env: { ...process.env, PORT: String(PORT), ANTHROPIC_API_KEY: '', JM_DATA_FILE: DATA, KV_REST_API_URL: '', UPSTASH_REDIS_REST_URL: '', VERCEL: '' } /* tests never call a paid model or a real database */, stdio: 'pipe' });
await new Promise(r => srv.stdout.once('data', r));

let fails = 0;
const t = async (name, fn) => { try { await fn(); console.log('PASS', name); } catch (e) { fails++; console.log('FAIL', name, '-', e.message); } };
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: expected ${b}, got ${a}`); };
const get = (p, o = {}) => fetch(B + p, o);

await t('page served with strict CSP', async () => {
  const r = await get('/');
  eq(r.status, 200, 'status');
  const csp = r.headers.get('content-security-policy') || '';
  if (!/script-src 'sha256-/.test(csp) || /unsafe-inline'[^;]*;/.test(csp.split('script-src')[1].split(';')[0])) throw new Error('script-src not hash-only');
  for (const h of ['strict-transport-security', 'x-frame-options', 'x-content-type-options', 'referrer-policy', 'permissions-policy']) if (!r.headers.get(h)) throw new Error('missing ' + h);
});
await t('scoreboard (football) via gateway', async () => { const r = await get('/api/scoreboard?sport=soccer&league=eng.1'); eq(r.status, 200, 'status'); const j = await r.json(); if (!j.leagues) throw new Error('no leagues'); });
await t('second call is cached', async () => { const r = await get('/api/scoreboard?sport=soccer&league=eng.1'); eq(r.headers.get('x-cache'), 'HIT', 'x-cache'); });
await t('standings (NBA)', async () => { const r = await get('/api/standings?sport=basketball&league=nba'); eq(r.status, 200, 'status'); });
await t('roster with coach (NHL)', async () => { const j = await (await get('/api/roster?sport=hockey&league=nhl&id=1')).json(); if (!j.athletes || !j.coach) throw new Error('missing athletes/coach'); });
await t('tennis rankings', async () => { const j = await (await get('/api/rankings?sport=tennis&league=wta')).json(); if (!j.rankings) throw new Error('no rankings'); });
await t('volleyball teams (TheSportsDB)', async () => { const r = await get('/api/tsdbteams?sport=volleyball&league=tsdb-4544'); if (r.status !== 200 && r.status !== 503) throw new Error('status ' + r.status); });
await t('league leaders (2026-27 stats)', async () => { const j = await (await get('/api/leaders?sport=soccer&league=eng.1')).json(); if (!j.stats) throw new Error('no stats'); });
await t('NBA transactions', async () => { const j = await (await get('/api/transactions?sport=basketball&league=nba')).json(); if (!j.transactions) throw new Error('no transactions'); });
await t('Wikipedia photo lookup', async () => { const r = await get('/api/wikisum?title=Erling%20Haaland'); eq(r.status, 200, 'status'); });
await t('rejects unsafe Wikipedia titles', async () => { eq((await get('/api/wikisum?title=%3Cscript%3E')).status, 400, 'markup'); eq((await get('/api/wikisum?title=a%2F..%2Fb')).status, 400, 'path'); });
await t('page has language, head metadata and favicon', async () => { const h = await (await get('/')).text(); if (!h.startsWith('<!doctype html><html lang="en"><head>')) throw new Error('bad document start'); const head = h.slice(0, h.indexOf('</head>')); for (const x of ['<title>', 'name="description"', 'rel="icon"', 'og:title']) if (!head.includes(x)) throw new Error('head missing ' + x); });
await t('frames limited to the privacy-friendly YouTube host', async () => { const csp = (await get('/')).headers.get('content-security-policy'); for (const x of ['frame-src https://www.youtube-nocookie.com;', "frame-ancestors 'none'"]) if (!csp.includes(x)) throw new Error('missing ' + x); });
const FINISHED = { header: { competitions: [{ status: { type: { state: 'post' } }, competitors: [{ homeAway: 'home', score: '1', team: { displayName: 'A' } }] }] } };
await t('AI route is off without a server key', async () => eq((await get('/api/aireport?sport=soccer&league=eng.1&id=401879225')).status, 501, 'status'));
await t('AI route validates its parameters', async () => { eq((await get('/api/aireport?sport=basketball&league=nba&id=1')).status, 400, 'sport'); eq((await get('/api/aireport?sport=soccer&league=eng.1&id=abc')).status, 400, 'id'); eq((await get('/api/aireport?sport=soccer&league=eng.1&id=1&prompt=hi')).status, 400, 'extra param'); });
await t('AI request shape, caching and refusal handling (fake model)', async () => {
  const { aiReport } = await import('../lib/ai.mjs'); const sent = [];
  const fake = reply => async (url, init) => { sent.push({ url, init }); return new Response(JSON.stringify(reply), { status: 200 }); };
  const env = { ANTHROPIC_API_KEY: 'test-key' };
  const ok = await aiReport('k1', async () => FINISHED, { env, fetchImpl: fake({ stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: 'Report' }] }) });
  eq(ok.status, 200, 'status'); eq(ok.body.text, 'Report', 'text');
  const body = JSON.parse(sent[0].init.body); eq(body.model, 'claude-opus-5-5', 'model'); eq(sent[0].init.headers['x-api-key'], 'test-key', 'key header');
  await aiReport('k1', async () => FINISHED, { env, fetchImpl: fake({}) }); eq(sent.length, 1, 'second call served from cache');
  eq((await aiReport('k2', async () => FINISHED, { env, fetchImpl: fake({ stop_reason: 'refusal', content: [] }) })).status, 502, 'refusal');
  eq((await aiReport('k3', async () => ({ header: {} }), { env, fetchImpl: fake({}) })).status, 409, 'unfinished match');
});
await t('video playback limited to local files', async () => { const csp = (await get('/')).headers.get('content-security-policy'); if (!csp.includes("media-src 'self' blob:;")) throw new Error('unexpected media-src'); });
await t('rejects unknown league', async () => eq((await get('/api/scoreboard?sport=soccer&league=evil.com')).status, 400, 'status'));
await t('rejects non-numeric id', async () => eq((await get('/api/roster?sport=hockey&league=nhl&id=1%2F..%2F..')).status, 400, 'status'));
await t('rejects unknown route', async () => eq((await get('/api/http%3A%2F%2Fexample.com')).status, 400, 'status'));
await t('rejects unexpected params', async () => eq((await get('/api/scoreboard?sport=soccer&league=eng.1&url=http://x')).status, 400, 'status'));
await t('rejects cross-site browser requests', async () => eq((await get('/api/scoreboard?sport=soccer&league=eng.1', { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403, 'status'));
await t('rejects foreign Origin', async () => eq((await get('/api/scoreboard?sport=soccer&league=eng.1', { headers: { origin: 'https://evil.example' } })).status, 403, 'status'));
await t('rejects POST', async () => eq((await get('/api/scoreboard?sport=soccer&league=eng.1', { method: 'POST' })).status, 405, 'status'));
await t('no path traversal', async () => { const r = await get('/..%2f..%2fserver.mjs'); eq(r.status, 404, 'status'); });
await t('no dotfiles / source files', async () => { eq((await get('/.env')).status, 404, '.env'); eq((await get('/server.mjs')).status, 404, 'server.mjs'); });
/* accounts: throwaway users in a temporary data file */
const secret = () => 'T-' + randomBytes(9).toString('base64url');
const acc = async (route, body, cookie, origin = B) => { const r = await get('/api/acc-' + route, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json', origin } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }); const set = r.headers.getSetCookie()[0] || ''; return { s: r.status, j: await r.json(), c: set.split(';')[0], set }; };
const pw = { a: secret(), b: secret(), n: secret() }; let A, S;
await t('accounts: register sets a protected session cookie', async () => {
  A = await acc('register', { username: 'smoke_player', name: 'Smoke Player', role: 'player', birth: '2000-01-01', password: pw.a, consent: true });
  S = await acc('register', { username: 'smoke_scout', name: 'Smoke Scout', role: 'scout', birth: '1990-01-01', password: pw.b, consent: true });
  eq(A.s, 201, 'player'); eq(S.s, 201, 'scout');
  for (const x of ['__Host-', 'HttpOnly', 'Secure', 'SameSite=Strict']) if (!A.set.includes(x)) throw new Error('cookie missing ' + x);
});
await t('accounts: weak passwords, duplicates, minors as scouts refused', async () => {
  eq((await acc('register', { username: 'smoke_weak', name: 'W W', role: 'player', birth: '2000-01-01', password: 'short', consent: true })).s, 400, 'weak');
  eq((await acc('register', { username: 'SMOKE_PLAYER', name: 'W W', role: 'player', birth: '2000-01-01', password: secret(), consent: true })).s, 409, 'duplicate');
  eq((await acc('register', { username: 'smoke_kid', name: 'K K', role: 'scout', birth: new Date(Date.now() - 17 * 365.25 * 864e5).toISOString().slice(0, 10), password: secret(), consent: true })).s, 400, 'minor scout');
});
await t('accounts: wrong password, no session and cross-site writes refused', async () => {
  eq((await acc('login', { username: 'smoke_player', password: secret() })).s, 401, 'password');
  eq((await acc('sync')).s, 401, 'anonymous');
  eq((await acc('logout', {}, A.c, 'https://evil.example')).s, 403, 'cross-site');
});
await t('accounts: private sync detects stale writes', async () => {
  eq((await acc('sync', { rev: 0, data: { v: 1 } }, A.c)).s, 200, 'first');
  eq((await acc('sync', { rev: 0, data: { v: 2 } }, A.c)).s, 409, 'stale');
  eq((await acc('sync', null, S.c)).j.data, null, 'other account sees nothing');
});
await t('accounts: publish, offer, reply and block between two users', async () => {
  eq((await acc('publish', { profile: { pos: 'Winger', photo: 'javascript:alert(1)', links: [{ url: 'http://x.test' }] } }, A.c)).s, 200, 'publish');
  const p = (await acc('directory', null, S.c)).j.profiles.find(x => x.id === A.j.user.id); if (!p || p.photo || p.links.length || 'birth' in p) throw new Error('profile not sanitised');
  const o = await acc('offer', { to: A.j.user.id, club: 'Smoke FC', role: 'Winger' }, S.c); eq(o.s, 201, 'offer');
  eq((await acc('offerstatus', { id: o.j.offer.id, status: 'Accepted' }, S.c)).s, 403, 'sender cannot accept');
  eq((await acc('offerstatus', { id: o.j.offer.id, status: 'Accepted' }, A.c)).s, 200, 'recipient accepts');
  eq((await acc('message', { to: S.j.user.id, text: 'hi' }, A.c)).s, 201, 'reply');
  eq((await acc('block', { user: S.j.user.id }, A.c)).s, 200, 'block');
  eq((await acc('message', { to: A.j.user.id, text: 'again' }, S.c)).s, 403, 'blocked');
});
await t('accounts: recovery ends old sessions, secrets are never stored in clear', async () => {
  eq((await acc('recover', { username: 'smoke_player', code: A.j.recoveryCode, password: pw.n })).s, 200, 'recover');
  eq((await acc('me', null, A.c)).s, 401, 'old session');
  const disk = readFileSync(DATA, 'utf8'); for (const x of [pw.a, pw.b, pw.n, A.j.recoveryCode, S.c.split('=')[1]]) if (disk.includes(x)) throw new Error('a secret is stored in clear text');
});
await t('accounts: delete removes the account', async () => {
  const l = await acc('login', { username: 'smoke_player', password: pw.n }); eq((await acc('delete', { password: pw.n }, l.c)).s, 200, 'delete');
  eq((await acc('login', { username: 'smoke_player', password: pw.n })).s, 401, 'gone');
});
await t('accounts: sign-in attempts are throttled', async () => { let last = 0; for (let i = 0; i < 10; i++) last = (await acc('login', { username: 'smoke_scout', password: secret() })).s; eq(last, 429, 'status'); });
await t('per-IP rate limit kicks in', async () => {
  const rs = await Promise.all(Array.from({ length: 140 }, () => get('/api/scoreboard?sport=soccer&league=eng.1')));
  const n429 = rs.filter(r => r.status === 429).length;
  if (n429 < 1) throw new Error('no 429 after 140 rapid requests');
  if (!rs.find(r => r.status === 429).headers.get('retry-after')) throw new Error('429 without Retry-After');
});

srv.kill();
rmSync(DATA, { force: true });
console.log(fails ? `\n${fails} check(s) failed` : '\nAll checks passed');
process.exitCode = fails ? 1 : 0;
