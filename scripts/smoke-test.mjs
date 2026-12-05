// Starts the server on a spare port and checks the data gateway + protections end to end.
// Usage: node scripts/smoke-test.mjs   (needs network access to ESPN / TheSportsDB)
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const PORT = 18000 + Math.floor(Math.random() * 1000);
const B = `http://localhost:${PORT}`;
const DATA = join(tmpdir(), `jm-test-${PORT}.json`);
const srv = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], { env: { ...process.env, PORT: String(PORT), ANTHROPIC_API_KEY: '', GEMINI_API_KEY: '', JM_DATA_FILE: DATA, KV_REST_API_URL: '', UPSTASH_REDIS_REST_URL: '', VERCEL: '' } /* tests never call a paid model or a real database */, stdio: 'pipe' });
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
const FINISHED = { header: { competitions: [{ status: { type: { state: 'post' } }, competitors: [{ homeAway: 'home', score: '1', team: { displayName: 'A' } }, { homeAway: 'away', score: '0', team: { displayName: 'B' } }] }] } };
const PRE_NBA = { header: { competitions: [{ status: { type: { state: 'pre' } }, competitors: [{ homeAway: 'home', score: '0', team: { displayName: 'Lakers' } }, { homeAway: 'away', score: '0', team: { displayName: 'Celtics' } }] }] } };
await t('player statistics route validates its parameters', async () => { eq((await get('/api/playerstats?id=abc')).status, 400, 'id'); eq((await get('/api/playerstats')).status, 400, 'missing'); eq((await get('/api/playerstats?id=1&url=x')).status, 400, 'extra param'); });
await t('player statistics add up match records per competition (fake source)', async () => {
  const { playerStats } = await import('../lib/playerstats.mjs'); const asked = [];
  const ref = (lg, ev, who = 77) => ({ played: true, statistics: { $ref: `http://sports.core.api.espn.com/v2/sports/soccer/leagues/${lg}/events/${ev}/competitions/${ev}/competitors/5/roster/${who}/statistics/0?lang=en` } });
  const items = [ref('esp.1', 1), ref('esp.1', 2), ref('fifa.friendly', 3), ref('esp.1', 4), ref('esp.1', 5, 88), { played: false }];
  const rec = o => ({ splits: { categories: [{ stats: Object.entries(o).map(([name, value]) => ({ name, value })) }] } });
  const records = { 1: rec({ appearances: 1, totalGoals: 1, touches: 40, wonContest: 2, expectedGoals: 0.5, expectedAssists: 0.1 }), 2: rec({ appearances: 1, touches: 30, expectedGoals: 0.25 }), 3: rec({ appearances: 1, totalGoals: 2, touches: 20, goalsPrevented: -3 }), 4: rec({ appearances: 1, totalGoals: 9 }) };
  const fake = async url => { asked.push(url); let body;
    if (url.includes('eventlog')) body = { events: { items } };
    else { const ev = +url.match(/events\/(\d+)/)[1]; body = url.includes('/statistics/') ? records[ev] : { date: ev === 4 ? '2026-05-01T18:00Z' : '2026-09-0' + ev + 'T18:00Z' }; }
    return new Response(JSON.stringify(body), { status: 200 }); };
  const r = await playerStats('77', { fetchImpl: fake, now: Date.parse('2026-12-05T00:00Z') });
  eq(r.status, 200, 'status'); eq(r.body.season, '2026-27', 'season');
  const [liga, friendly] = r.body.comps; eq(liga.name, 'LaLiga', 'name'); eq(liga.games, 2, 'last season left out'); eq(liga.inTotal, true, 'counts');
  eq(liga.stats.totalGoals.join(), '1,2', 'an omitted zero still counts the match'); eq(liga.stats.wonContest.join(), '2,2', 'dribbles'); eq(liga.stats.expectedGoals.join(), '0.75,2', 'xG');
  eq(friendly.inTotal, false, 'friendlies apart'); eq(friendly.stats.expectedGoals, undefined, 'unmeasured xG is not zero'); eq(friendly.stats.goalsPrevented, undefined, 'no model, no goals prevented');
  if (asked.some(u => !u.startsWith('https://sports.core.api.espn.com/') || u.includes('/roster/88/'))) throw new Error('unexpected upstream address');
  eq((await playerStats('1; x', { fetchImpl: fake })).status, 400, 'bad id');
});
await t('player statistics via gateway (live)', async () => { const r = await get('/api/playerstats?id=252107'); eq(r.status, 200, 'status'); const j = await r.json(); if (!Array.isArray(j.comps) || !j.comps.length) throw new Error('no competitions'); });
await t('AI route is off without a server key', async () => eq((await get('/api/aireport?sport=soccer&league=eng.1&id=401879225')).status, 501, 'status'));
await t('AI route validates its parameters', async () => { eq((await get('/api/aireport?sport=curling&league=nba&id=1')).status, 400, 'sport'); eq((await get('/api/aireport?sport=soccer&league=eng.1&id=abc')).status, 400, 'id'); eq((await get('/api/aireport?sport=soccer&league=eng.1&id=1&prompt=hi')).status, 400, 'extra param'); eq((await get('/api/aireport?sport=basketball&league=nba&id=1')).status, 501, 'basketball allowed'); });
await t('AI request shape, caching, multi-sport and pre-match handling (fake model)', async () => {
  const { aiReport } = await import('../lib/ai.mjs'); const sent = [];
  const fake = reply => async (url, init) => { sent.push({ url, init }); return new Response(JSON.stringify(reply), { status: 200 }); };
  const env = { ANTHROPIC_API_KEY: 'test-key' };
  const ok = await aiReport('k1', async () => FINISHED, { env, fetchImpl: fake({ stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: 'Report' }] }) });
  eq(ok.status, 200, 'status'); eq(ok.body.text, 'Report', 'text');
  const body = JSON.parse(sent[0].init.body); eq(body.model, 'claude-opus-5-5', 'model'); eq(sent[0].init.headers['x-api-key'], 'test-key', 'key header');
  await aiReport('k1', async () => FINISHED, { env, fetchImpl: fake({}) }); eq(sent.length, 1, 'second call served from cache');
  const preOk = await aiReport('k_nba_pre', async () => PRE_NBA, { env, sport: 'basketball', fetchImpl: fake({ stop_reason: 'end_turn', model: 'm', content: [{ type: 'text', text: 'Overview: Lakers vs Celtics' }] }) });
  eq(preOk.status, 200, 'pre-match basketball'); eq(preOk.body.state, 'pre', 'state');
  eq((await aiReport('k2', async () => FINISHED, { env, fetchImpl: fake({ stop_reason: 'refusal', content: [] }) })).status, 502, 'refusal');
  eq((await aiReport('k3', async () => ({ header: {} }), { env, fetchImpl: fake({}) })).status, 409, 'empty match');
});
await t('expanded database serves 1,000+ soccer, 200+ per other sport, 50+ leagues, and current 2026-27 Yamal stats', async () => {
  const { LEAGUES } = await import('../lib/catalog.mjs');
  const totalLeagues = Object.values(LEAGUES).flat().length;
  if (totalLeagues < 50) throw new Error('only ' + totalLeagues + ' leagues');
  const r = await get('/db-expanded.json');
  eq(r.status, 200, 'status');
  const d = await r.json();
  if (d.counts.soccerTotal < 1000) throw new Error('soccerTotal ' + d.counts.soccerTotal);
  for (const k of ['basketball', 'hockey', 'tennis', 'volleyball']) if (d.counts[k] < 200) throw new Error(k + ' ' + d.counts[k]);
  if (d.counts.coachesNew < 200) throw new Error('coachesNew ' + d.counts.coachesNew);
  const y = d.rpPatch['937958'];
  if (!y || !y.rows.length) throw new Error('missing Lamine Yamal 26/27 stats');
  const ga = y.rows.reduce((s, row) => s + row[3] + row[4], 0);
  if (ga < 25) throw new Error('Yamal G+A too low: ' + ga);
});
const gemini = (text, extra = {}, seen = []) => async (url, init) => { seen.push({ url, init }); return new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'plan', thought: true }, { text }] }, ...extra }] }), { status: 200 }); };
await t('a Google key takes precedence and is sent only to Google (fake model)', async () => {
  const { aiReport } = await import('../lib/ai.mjs'); const sent = [];
  const env = { GEMINI_API_KEY: 'google-test', ANTHROPIC_API_KEY: 'test-key' };
  const ok = await aiReport('g1', async () => FINISHED, { env, fetchImpl: gemini('Report', {}, sent) });
  eq(ok.status, 200, 'status'); eq(ok.body.text, 'Report', 'thoughts left out'); eq(ok.body.model, 'gemini-3.5-flash-lite', 'model');
  eq(new URL(sent[0].url).host, 'generativelanguage.googleapis.com', 'host'); eq(sent[0].init.headers['x-goog-api-key'], 'google-test', 'key header'); eq(sent[0].init.headers['x-api-key'], undefined, 'no other key');
  eq((await aiReport('g2', async () => FINISHED, { env, fetchImpl: gemini('x', { finishReason: 'SAFETY' }) })).status, 502, 'blocked');
});
await t('a slow model gives a clean error, and Gemini is asked to think briefly', async () => {
  const { aiReport } = await import('../lib/ai.mjs'); const seen = [];
  const env = { GEMINI_API_KEY: 'google-test' };
  const slow = async () => { throw new DOMException('The operation was aborted due to timeout', 'TimeoutError'); };
  eq((await aiReport('t1', async () => FINISHED, { env, fetchImpl: slow })).status, 502, 'status');
  await aiReport('t2', async () => FINISHED, { env, fetchImpl: gemini('Report', {}, seen) });
  eq(JSON.parse(seen[0].init.body).generationConfig.thinkingConfig.thinkingLevel, 'low', 'thinking level');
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
/* member profiles: called in-process with a memory database, so each call can use its own address */
const { handleAccounts } = await import('../lib/accounts.mjs');
const { localStore } = await import('../lib/kv.mjs');
const mem = localStore(null); let calls = 0;
const api = async (route, { body, cookie, query = '' } = {}) => {
  const url = new URL(`http://t.test/api/acc-${route}${query}`);
  const r = await handleAccounts(new Request(url, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json', origin: 'http://t.test' } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined }), url, { route: 'acc-' + route, ip: 'ip' + calls++, store: mem });
  return { s: r.status, j: await r.json(), c: (r.headers.getSetCookie()[0] || '').split(';')[0] };
};
const join18 = async (username, role = 'player', birth = '2000-01-01') => { const password = secret(); const r = await api('register', { body: { username, name: username.replace('_', ' '), role, birth, password, consent: true } }); eq(r.s, 201, 'register ' + username); return { cookie: r.c, id: r.j.user.id, password }; };
const view = (who, name) => api('profile', { cookie: who.cookie, query: name ? '?u=' + name : '' });
const saveAs = (who, body) => api('saveprofile', { cookie: who.cookie, body: { name: 'Pat Player', ...body } });
const PHOTO = 'data:image/jpeg;base64,' + 'A'.repeat(200);
let P, Q, K;
await t('profiles: private until the member turns it on', async () => {
  P = await join18('pat_player'); Q = await join18('quinn_scout', 'scout', '1990-01-01'); K = await join18('kim_junior', 'player', new Date(Date.now() - 17 * 365.25 * 864e5).toISOString().slice(0, 10));
  const own = await view(P); eq(own.s, 200, 'own'); eq(own.j.self, true, 'self'); eq(own.j.settings.visible, false, 'default hidden');
  const hidden = await view(Q, 'pat_player'), unknown = await view(Q, 'nobody_here'); eq(hidden.s, 404, 'hidden'); eq(unknown.s, 404, 'unknown'); eq(hidden.j.error, unknown.j.error, 'same answer');
  eq((await api('profile', { query: '?u=pat_player' })).s, 401, 'anonymous');
});
await t('profiles: saved fields are validated and only shared ones are shown', async () => {
  eq((await saveAs(P, { photo: 'javascript:alert(1)' })).s, 400, 'bad photo');
  eq((await saveAs(P, { photo: 'data:image/jpeg;base64,' + 'A'.repeat(50000) })).s, 400, 'big photo');
  eq((await saveAs(P, { photo: PHOTO, bio: 'Left winger', city: 'Almaty', country: 'Kazakhstan', sport: 'soccer', team: 'Arsenal', visible: true })).s, 200, 'save');
  const r = await view(Q, 'PAT_PLAYER'); eq(r.s, 200, 'visible'); eq(r.j.profile.bio, 'Left winger', 'bio'); eq(r.j.profile.photo, PHOTO, 'photo'); eq(r.j.profile.activity, null, 'activity off');
  if (/birth|pass|recovery|settings/.test(JSON.stringify(r.j))) throw new Error('private fields exposed');
  eq((await api('members', { cookie: Q.cookie, query: '?q=almaty' })).j.members.map(m => m.username).join(), 'pat_player', 'search');
  eq((await api('members', { cookie: Q.cookie, query: '?q=zzz' })).j.members.length, 0, 'no match');
});
await t('profiles: diary activity is opt-in and never includes review text or health', async () => {
  eq((await api('sync', { cookie: P.cookie, body: { rev: 0, data: { diary: [{ title: 'A v B', sport: 'soccer', rating: 4.5, date: '2026-11-30', review: 'SECRETREVIEW' }], sd: { subs: { teams: ['Arsenal'] }, pts: 6 }, db: { injuries: [{ note: 'SECRETKNEE' }] } } } })).s, 200, 'sync');
  eq((await view(P)).j.profile.activity.matches, 1, 'owner preview');
  eq((await saveAs(P, { visible: true, activity: true })).s, 200, 'share');
  const r = await view(Q, 'pat_player'); const a = r.j.profile.activity; eq(a.matches, 1, 'count'); eq(a.average, 4.5, 'average'); eq(a.recent[0].title, 'A v B', 'recent'); eq(a.teams[0], 'Arsenal', 'team'); eq(a.points, 6, 'points');
  eq(r.j.profile.photo, PHOTO, 'photo kept when not resent');
  if (/SECRET/.test(JSON.stringify(r.j))) throw new Error('private text exposed');
});
await t('profiles: follow, opt-in messages and blocking', async () => {
  eq((await api('message', { cookie: Q.cookie, body: { to: P.id, text: 'hello' } })).s, 403, 'messages off');
  eq((await api('follow', { cookie: Q.cookie, body: { user: P.id } })).s, 200, 'follow');
  const r = await view(Q, 'pat_player'); eq(r.j.profile.followers, 1, 'followers'); eq(r.j.profile.isFollowing, true, 'following'); eq(r.j.profile.canMessage, false, 'no message button');
  eq((await view(P)).j.followers[0].username, 'quinn_scout', 'follower list');
  eq((await saveAs(P, { visible: true, messages: true })).s, 200, 'allow messages');
  eq((await api('message', { cookie: Q.cookie, body: { to: P.id, text: 'hello' } })).s, 201, 'message');
  eq((await api('block', { cookie: P.cookie, body: { user: Q.id } })).s, 200, 'block');
  eq((await view(Q, 'pat_player')).s, 404, 'blocked view'); eq((await view(P)).j.profile.followers, 0, 'follow removed');
  eq((await api('follow', { cookie: Q.cookie, body: { user: P.id } })).s, 404, 'cannot refollow');
});
await t('profiles: accounts under 18 stay private', async () => {
  eq((await saveAs(K, { visible: true })).s, 403, 'cannot publish'); eq((await saveAs(K, { bio: 'mine' })).s, 200, 'can edit own');
  eq((await view(K, 'pat_player')).s, 403, 'cannot browse'); eq((await api('members', { cookie: K.cookie })).s, 403, 'no directory');
  eq((await view(Q, 'kim_junior')).s, 404, 'not visible'); eq((await api('follow', { cookie: Q.cookie, body: { user: K.id } })).s, 404, 'cannot follow');
});
await t('profiles: deleting an account removes its page and follows', async () => {
  const R = await join18('rene_coach', 'coach', '1985-05-05');
  eq((await api('follow', { cookie: R.cookie, body: { user: P.id } })).s, 200, 'follow');
  eq((await api('delete', { cookie: R.cookie, body: { password: R.password } })).s, 200, 'delete');
  eq((await view(P)).j.profile.followers, 0, 'follower gone');
  eq((await saveAs(P, { visible: false })).s, 200, 'hide'); eq((await view(Q, 'pat_player')).s, 404, 'hidden again');
});
await t('every script in the page parses', async () => {
  const html = await (await get('/')).text(); let n = 0;
  for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) { if (/type=.application\/json/.test(m[1] || '') || /\bsrc=/.test(m[1] || '')) continue; new Function(m[2]); n++; }
  if (!n) throw new Error('no script found');
});
await t('coach background file is served and holds only sourced fields', async () => {
  const r = await get('/coach-details.json'); eq(r.status, 200, 'status');
  const j = await r.json(), list = Object.entries(j.coaches || {});
  if (list.length < 150) throw new Error('too few coaches: ' + list.length);
  const known = ['wd', 'wiki', 'bio', 'born', 'birthplace', 'citizenship', 'height', 'position', 'languages', 'managerial', 'playing', 'awards'];
  for (const [key, c] of list) {
    if (!/^(soccer|basketball|hockey|tennis|volleyball)\|/.test(key) || !/^Q\d+$/.test(c.wd)) throw new Error('bad entry ' + key);
    for (const k of Object.keys(c)) if (!known.includes(k)) throw new Error('unknown field ' + k);
    if (c.bio && !c.wiki) throw new Error('biography without an article to credit: ' + key);
  }
});
await t('biographies drop pronunciation guides and stay short', async () => {
  const { lead } = await import('../lib/wikilead.mjs');
  eq(lead('Ann Lee (Basque: [an li]; born 1 May 1980) is a coach.'), 'Ann Lee (born 1 May 1980) is a coach.', 'guide removed');
  eq(lead('Ann Lee (pronounced [an li]; born 1 May 1980) is a coach.'), 'Ann Lee (born 1 May 1980) is a coach.', 'leftover word removed');
  const long = lead(Array.from({ length: 40 }, () => 'This is one more sentence about the coach.').join(' ') + '\n' + 'Second paragraph. '.repeat(200));
  if (long.length > 1700 || !long.endsWith('.')) throw new Error('not cut cleanly: ' + long.length);
});
/* automatic refreshing: the module is run on its own with the page functions it calls stubbed */
const src = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
function loadRefresh() {
  const box = { setInterval() {}, setTimeout() {}, document: { addEventListener() {} }, clock: () => 'base', seedWP() {}, dhYmd: d => { const x = new Date(d); return x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0'); } };
  runInNewContext(src('10g-autorefresh.js') + '\n;this.fn={arEvery,arApply,clock}', box);
  return box.fn;
}
const NOW = Date.parse('2026-12-04T15:00:00Z');
const board = (state, date) => ({ events: [{ competitions: [{ date, status: { type: { state } } }] }] });
await t('scores refresh: often while a game is on, never for a finished past day', async () => {
  const { arEvery } = loadRefresh(); const every = (d, p = {}) => arEvery([['scoreboard', p]], [d], NOW);
  eq(every(board('in', '2026-12-04T14:30Z')), 30000, 'live');
  eq(every(board('pre', '2026-12-04T15:05Z')), 30000, 'about to start');
  eq(every(board('pre', '2026-12-06T15:00Z')), 300000, 'later');
  eq(every(board('post', '2026-12-04T12:00Z')), 300000, 'current slate stays watched');
  eq(every(board('post', '2026-11-20T12:00Z'), { dates: '20261120' }), 0, 'finished past day');
  eq(every({ __err: 'x' }), 30000, 'failed load retries');
  eq(arEvery([['summary', {}]], [{ header: { competitions: [{ date: '2026-12-01T20:00Z', status: { type: { state: 'post' } } }] } }], NOW), 0, 'old match page');
});
await t('scores refresh: a built-in fixture goes live, then final; postponed games get no score', async () => {
  const { arApply, clock } = loadRefresh(); const m = { st: 'ns', hs: 0, as: 0, time: 'In play' };
  const hit = (type, h, a, minute) => ({ hId: '1', aId: '2', e: { competitions: [{ status: { type, displayClock: minute }, competitors: [{ team: { id: '1' }, score: h }, { team: { id: '2' }, score: a }] }] } });
  eq(arApply(m, hit({ state: 'in', shortDetail: "37'" }, '1', '0', "37'")), true, 'changed'); eq(m.st, 'live', 'state'); eq(m.hs, 1, 'home'); eq(m.el, 37, 'minute'); eq(clock(m), "37'", 'clock');
  eq(arApply(m, hit({ state: 'in', shortDetail: "37'" }, '1', '0', "37'")), false, 'nothing new');
  arApply(m, hit({ state: 'post', completed: true }, '2', '1')); eq(m.st, 'ft', 'full time'); eq(m.as, 1, 'away');
  const p = { st: 'ns', hs: 0, as: 0, time: 'In play' };
  arApply(p, hit({ state: 'post', completed: false, shortDetail: 'Postponed' }, '0', '0')); eq(p.st, 'ns', 'not finished'); eq(p.time, 'Postponed', 'label');
});
await t('coach list: recent national team and Real Madrid basketball changes are applied', async () => {
  const fold = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); const box = { fold, cn: s => s };
  runInNewContext(src('02d-coaches.js') + '\n' + src('02g-coaches-live.js') + '\n;this.of=coachOf', box);
  for (const [team, name] of [['Germany', 'Jürgen Klopp'], ['Netherlands', 'Xavi Hernández'], ['Real Madrid Baloncesto', 'Pedro Martínez']]) {
    eq(box.of(team).name, name, team); if (!box.of(team).verified) throw new Error('not marked as checked: ' + team);
  }
});
await t('gateway: a whole month of results can be asked for', async () => {
  eq((await get('/api/scoreboard?sport=soccer&league=eng.1&dates=202611&limit=300')).status, 200, 'month');
  eq((await get('/api/scoreboard?sport=soccer&league=eng.1&dates=2026')).status, 400, 'year only');
});
await t('results keep arriving for old fixtures, one request per league and month', async () => {
  const ko = Date.now() - 40 * 864e5, m = { src: 'fx', st: 'ns', comp: 'ligue-1', h: 'Havre Athletic Club', a: 'RC Strasbourg Alsace', ko, hs: 0, as: 0 }, asked = [];
  const side = (homeAway, id, name, score) => ({ homeAway, score, team: { id, displayName: name } });
  const event = { date: new Date(ko).toISOString(), competitions: [{ status: { type: { state: 'post', completed: true } }, competitors: [side('home', '1', 'Le Havre AC', '2'), side('away', '2', 'Strasbourg', '1')] }] };
  const box = { setTimeout() {}, render() {}, renderSoccerLineups() {}, MATCHES: [m], cn: s => s, strip: s => String(s).toLowerCase().trim(),
    dhEv: e => { const c = e.competitions[0]; return { date: e.date, state: c.status.type.state, h: c.competitors[0], a: c.competitors[1] }; },
    dhGet: async (route, p) => { asked.push(p.dates); return { events: [event] }; } };
  runInNewContext(src('10b-live-lineups.js') + ';this.run=llSyncResults', box);
  await box.run();
  eq(m.st, 'ft', 'finished'); eq(m.hs, 2, 'home'); eq(m.as, 1, 'away, clubs matched despite different spelling');
  if (!asked.length || asked.length > 2 || !asked.every(d => /^\d{6}$/.test(d))) throw new Error('expected month requests, got ' + asked.join(','));
});
await t('shared links show a preview picture', async () => {
  const html = await (await get('/')).text();
  if (!/property="og:image" content="https:\/\/jogametrics\.vercel\.app\/og\.png"/.test(html)) throw new Error('no og:image');
  const r = await get('/og.png'); eq(r.status, 200, 'status'); eq(r.headers.get('content-type'), 'image/png', 'type');
});
/* whole-clip skill rating: a fake model stands in, so tests never spend money */
const JPG = 'data:image/jpeg;base64,/9j/' + 'A'.repeat(400);
const clip = (over = {}) => ({ sport: 'soccer', player: 'blue shirt, number 10', consent: true, duration: 42, frames: Array.from({ length: 8 }, (_, i) => ({ t: i * 5, image: JPG })), ...over });
const modelSays = (reply, seen = []) => async (url, init) => { seen.push({ url, init }); return new Response(JSON.stringify(reply), { status: 200 }); };
const answer = obj => ({ stop_reason: 'end_turn', model: 'claude-opus-5-5', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(obj) }] });
const GOOD = answer({ subject_found: true, summary: 'Quick on the ball.', skills: [
  { key: 'dribbling', observed: true, score: 140, confidence: 'high', evidence: 'Beats a defender at 5 s', tip: 'Use the weaker foot' },
  { key: 'shooting', observed: false, score: 55, confidence: 'low', evidence: '', tip: '' },
  { key: 'positioning', observed: true, score: 60, confidence: 'medium', evidence: 'Finds space at 20 s', tip: 'Scan earlier' },
  { key: 'invented', observed: true, score: 99, confidence: 'high', evidence: 'x', tip: 'y' }],
  actions: [{ key: 'dribbles', seen: 3, successful: 9 }, { key: 'passes', seen: 999, successful: 2 }, { key: 'invented', seen: 4, successful: 4 }],
  role: 'Left winger', strengths: ['Beats players 1v1', 'Quick feet', 'Uses both feet', 'one too many'], improve: ['Final ball'] });
let coach = 0;
const rate = async (body, ai, who) => { const url = new URL('http://t.test/api/acc-ratevideo'); const r = await handleAccounts(new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://t.test', ...(who ? { cookie: who.cookie } : {}) }, body: JSON.stringify(body) }), url, { route: 'acc-ratevideo', ip: 'clip' + coach++, store: mem, ai }); return { s: r.status, j: await r.json() }; };
const KEY = { env: { ANTHROPIC_API_KEY: 'test-key' } };
let V;
await t('video rating: needs sign-in, an adult, consent and a server key', async () => {
  V = await join18('vic_player');
  eq((await rate(clip(), { ...KEY, fetchImpl: modelSays(GOOD) })).s, 401, 'anonymous');
  eq((await rate(clip(), { ...KEY, fetchImpl: modelSays(GOOD) }, K)).s, 403, 'under 18');
  eq((await rate(clip(), { env: {} }, V)).s, 501, 'no key');
  eq((await rate(clip({ consent: false }), { ...KEY, fetchImpl: modelSays(GOOD) }, V)).s, 400, 'consent');
  eq((await api('videostatus', { cookie: V.cookie })).s, 200, 'status route');
});
await t('video rating: rejects bad clips before calling the model', async () => {
  const seen = []; const ai = { ...KEY, fetchImpl: modelSays(GOOD, seen) };
  for (const bad of [{ sport: 'chess' }, { player: '' }, { frames: [] }, { frames: Array.from({ length: 40 }, () => ({ t: 1, image: JPG })) }, { frames: clip().frames.map(f => ({ ...f, image: 'https://evil.example/x.jpg' })) }]) eq((await rate(clip(bad), ai, V)).s, 400, JSON.stringify(Object.keys(bad)));
  eq(seen.length, 0, 'model not called');
});
await t('video rating: sends the frames and cleans the answer', async () => {
  const seen = []; const r = await rate(clip(), { ...KEY, fetchImpl: modelSays(GOOD, seen) }, V); eq(r.s, 200, 'status');
  const body = JSON.parse(seen[0].init.body); eq(body.model, 'claude-opus-5-5', 'model'); eq(body.output_config.format.type, 'json_schema', 'structured'); eq(body.fallbacks, 'default', 'fallbacks');
  eq(body.messages[0].content.filter(c => c.type === 'image').length, 8, 'frames'); eq(seen[0].init.headers['x-api-key'], 'test-key', 'key header');
  const by = Object.fromEntries(r.j.skills.map(s => [s.key, s])); eq(r.j.skills.length, 6, 'one row per skill'); eq(by.dribbling.score, 100, 'clamped'); eq(by.shooting.score, null, 'unseen has no score'); eq(by.passing.score, null, 'missing has no score'); if (by.invented) throw new Error('unknown skill kept'); eq(r.j.overall, 80, 'average of observed');
  const act = Object.fromEntries(r.j.actions.map(a => [a.key, a])); eq(r.j.actions.length, 5, 'one row per action'); eq(act.dribbles.successful, 3, 'successful never above seen'); eq(act.passes.seen, 24, 'count capped by frames'); eq(act.shots.seen, 0, 'missing action is zero'); if (act.invented) throw new Error('unknown action kept');
  eq(r.j.role, 'Left winger', 'role'); eq(r.j.strengths.length, 3, 'at most three strengths'); if (!/scout/i.test(body.system) || !/Actions to count/.test(body.messages[0].content[0].text)) throw new Error('scout prompt missing');
});
await t('video rating: refusals fail cleanly and each account has a daily limit', async () => {
  eq((await rate(clip(), { ...KEY, fetchImpl: modelSays({ stop_reason: 'refusal', content: [] }) }, V)).s, 502, 'refusal');
  let last = 0; for (let i = 0; i < 6; i++) last = (await rate(clip(), { ...KEY, fetchImpl: modelSays(GOOD) }, V)).s;
  eq(last, 429, 'daily limit');
});
await t('video rating: works with a Google key and cleans the answer', async () => {
  const W = await join18('wes_player'); const seen = [];
  const ai = { env: { GEMINI_API_KEY: 'google-test' }, fetchImpl: gemini(JSON.stringify({ subject_found: true, summary: 'ok', skills: [{ key: 'dribbling', observed: true, score: 140, confidence: 'high', evidence: 'e', tip: 't' }] }), {}, seen) };
  const r = await rate(clip(), ai, W); eq(r.s, 200, 'status'); eq(r.j.overall, 100, 'clamped');
  const body = JSON.parse(seen[0].init.body); eq(body.contents[0].parts.filter(p => p.inlineData).length, 8, 'frames'); eq(body.generationConfig.responseFormat.text.mimeType, 'APPLICATION_JSON', 'structured');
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
