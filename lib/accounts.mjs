/* Accounts, sessions, private data sync and the small social layer.
   Security choices:
   - passwords and recovery codes: scrypt with a random salt, constant-time comparison
   - sessions: 256-bit random token in an HttpOnly, Secure, SameSite=Strict cookie; only its SHA-256 is stored
   - writes require a same-origin Origin header and a JSON body (CSRF)
   - limits are kept in the database, so they hold across server instances
   - sign-in by username: no email addresses are collected
   - public profiles, offers and messages are for accounts aged 18+, with block and report
   - member profiles are private until the owner turns them on */
import { scrypt, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { storeFromEnv } from './kv.mjs';
import { BASE_HEADERS } from './security.mjs';
import { cleanClip, rateClip } from './video.mjs';
import { aiProvider } from './gemini.mjs';

const kdf = promisify(scrypt);
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const COOKIE = '__Host-jm_session';
const SESSION_S = 14 * 86400;
const AI_PER_USER = 5; // AI clip ratings per account per day (each one costs money)
const MAX_CLIP_BODY = 3_000_000; // the only route that carries images
const MAX_BODY = 400_000, MAX_SYNC = 300_000;
const ROLES = ['player', 'scout', 'coach'];
const OFFER_TYPES = ['Trial Invite', 'Academy Spot', 'Semi-Pro Contract', 'Pro Contract'];
const SPORTS = ['soccer', 'basketball', 'hockey', 'tennis', 'volleyball'];
const AVAIL = ['Free Agent', 'Open to Trials', 'Under Contract'];
const TAGS = ['#Finishing', '#PressResistance', '#1v1Defending', '#Passing', '#Pace', '#Goalkeeping', '#SetPieces', '#Other'];
const RESERVED = new Set(['admin', 'administrator', 'support', 'jogametrics', 'moderator', 'system', 'root']);
const COMMON = new Set(['password12', 'password123', '1234567890', 'qwerty12345', 'qwertyuiop', 'iloveyou123', '123456789a', 'football123', 'letmein1234']);
const ATTRS = ['finishing', 'passing', 'dribbling', 'defending', 'positioning', 'decisions', 'pressing', 'speed', 'strength', 'stamina', 'agility', 'composure', 'leadership', 'workrate'];

class Fail extends Error { constructor(code, msg, extra) { super(msg); this.code = code; this.extra = extra; } }
const str = (v, n) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, n);
const int = (v, lo, hi) => { if (v === '' || v == null) return ''; const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : ''; };
const num = (v, lo, hi) => { if (v === '' || v == null) return ''; const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 10) / 10 : ''; };
const sha = s => createHash('sha256').update(s).digest('hex');
const parse = s => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const ID = /^u_[0-9a-f]{16}$/;

export function ageOf(birth, now = Date.now()) {
  const b = new Date(birth + 'T00:00:00Z'), n = new Date(now);
  let a = n.getUTCFullYear() - b.getUTCFullYear();
  if (n.getUTCMonth() < b.getUTCMonth() || (n.getUTCMonth() === b.getUTCMonth() && n.getUTCDate() < b.getUTCDate())) a--;
  return a;
}
async function hashSecret(secret, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: (await kdf(secret.normalize('NFKC'), salt, 32, SCRYPT)).toString('hex') };
}
async function checkSecret(secret, rec) {
  const got = Buffer.from((await hashSecret(String(secret), rec.salt)).hash, 'hex');
  return timingSafeEqual(got, Buffer.from(rec.hash, 'hex'));
}
const DUMMY = { salt: '00'.repeat(16), hash: '00'.repeat(32) }; // same work for unknown users
export function passwordProblem(pw, username) {
  if (typeof pw !== 'string' || pw.length < 10) return 'Use a password of at least 10 characters.';
  if (pw.length > 128) return 'The password is too long.';
  if (COMMON.has(pw.toLowerCase()) || /^(.)\1+$/.test(pw)) return 'That password is too easy to guess.';
  if (username && pw.toLowerCase().includes(username.toLowerCase())) return 'The password must not contain your username.';
  return '';
}
const newRecovery = () => randomBytes(10).toString('hex').toUpperCase().match(/.{5}/g).join('-');

/* ---------- plumbing ---------- */
const reply = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...BASE_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...extra } });
const cookieHeader = (token, age) => ({ 'Set-Cookie': `${COOKIE}=${token}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
const readCookie = req => { const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([A-Za-z0-9_-]{20,100})')); return m ? m[1] : ''; };
async function limit(db, key, max, windowS) { if (await db.incr('lim:' + key, windowS) > max) throw new Fail(429, 'Too many attempts. Wait a while and try again.', { 'Retry-After': String(windowS) }); }
const getUser = async (db, id) => parse(await db.get('u:' + id));
const putUser = (db, u) => db.set('u:' + u.id, JSON.stringify(u));
const summary = u => ({ id: u.id, username: u.username, name: u.name, role: u.role, org: u.org || '' });
const me = (u, extra = {}) => ({ ...summary(u), username: u.username, age: ageOf(u.birth), adult: ageOf(u.birth) >= 18, created: u.created, ...extra });
async function openSession(db, u) {
  const token = randomBytes(32).toString('base64url');
  await db.set('s:' + sha(token), JSON.stringify({ uid: u.id, sv: u.sv }), { ex: SESSION_S });
  return cookieHeader(token, SESSION_S);
}
async function sessionUser(db, req) {
  const token = readCookie(req);
  if (!token) throw new Fail(401, 'Sign in to continue.');
  const s = parse(await db.get('s:' + sha(token)));
  const u = s && await getUser(db, s.uid);
  if (!u || u.sv !== s.sv) throw new Fail(401, 'Your session has ended. Sign in again.', cookieHeader('', 0));
  return u;
}
const adultOnly = u => { if (ageOf(u.birth) < 18) throw new Fail(403, 'Public profiles, offers and messages are for accounts aged 18 or over.'); };
const blockedBetween = async (db, a, b) => (await db.smembers('bl:' + a)).includes(b) || (await db.smembers('bl:' + b)).includes(a);
const threadKey = (a, b) => 't:' + [a, b].sort().join('~');

/* ---------- public profile: only known fields, all re-validated ---------- */
export function cleanProfile(p, u) {
  p = p && typeof p === 'object' ? p : {};
  const st = p.stats || {};
  const photo = typeof p.photo === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p.photo) && p.photo.length <= 60_000 ? p.photo : '';
  const link = x => { try { const l = new URL(String(x)); const h = l.hostname.replace(/^www\.|^m\./, ''); return l.protocol === 'https:' && ['youtube.com', 'youtu.be', 'tiktok.com', 'vm.tiktok.com'].includes(h) ? l.href.slice(0, 200) : ''; } catch { return ''; } };
  return {
    id: u.id, username: u.username, role: 'player', name: str(p.name, 40) || u.name, age: ageOf(u.birth), sport: SPORTS.includes(p.sport) ? p.sport : 'soccer',
    nationality: str(p.nationality, 40), pos: str(p.pos, 40), pos2: str(p.pos2, 40), city: str(p.city, 40), country: str(p.country, 40), club: str(p.club, 60),
    avail: AVAIL.includes(p.avail) ? p.avail : 'Open to Trials', height: int(p.height, 120, 240), weight: int(p.weight, 35, 180),
    foot: ['right', 'left', 'both'].includes(p.foot) ? p.foot : 'right',
    stats: { apps: int(st.apps, 0, 200), goals: int(st.goals, 0, 500), assists: int(st.assists, 0, 500), yc: int(st.yc, 0, 100), injDays: '' },
    topSpeed: num(p.topSpeed, 5, 38), topSpeedSrc: p.topSpeedSrc === 'timed' ? 'timed on device' : 'self-reported',
    history: (Array.isArray(p.history) ? p.history : []).slice(0, 12).map(h => ({ club: str(h && h.club, 60), from: str(h && h.from, 10), to: str(h && h.to, 10), level: str(h && h.level, 30), apps: int(h && h.apps, 0, 500), goals: int(h && h.goals, 0, 999) })).filter(h => h.club),
    bio: str(p.bio, 400), photo,
    attrs: Object.fromEntries(ATTRS.map(k => [k, int((p.attrs || {})[k], 1, 99) || 50])),
    links: (Array.isArray(p.links) ? p.links : []).slice(0, 6).map(l => ({ title: str(l && l.title, 60), tag: TAGS.includes(l && l.tag) ? l.tag : '#Other', url: link(l && l.url) })).filter(l => l.url),
    selfVideoScore: int(p.selfVideoScore, 0, 100),
    created: u.created,
  };
}
async function cleanCard(db, card, from, to) {
  if (!card || typeof card !== 'object') return null;
  if (card.type === 'cv') {
    const ref = card.ref === 'me' ? from.id : String(card.ref);
    if (!ID.test(ref) || !await db.get('p:' + ref)) throw new Fail(400, 'Only published profiles can be attached.');
    return { type: 'cv', ref };
  }
  if (card.type === 'offer') {
    const o = parse(await db.get('o:' + str(card.ref, 40)));
    if (!o || ![o.from, o.to].includes(from.id) || ![o.from, o.to].includes(to.id)) throw new Fail(400, 'That offer cannot be attached here.');
    return { type: 'offer', ref: o.id };
  }
  if (card.type === 'tactics') {
    if (!/^[a-z0-9.]{3,30}\/\d{1,12}$/.test(String(card.ref))) throw new Fail(400, 'Unknown match.');
    return { type: 'tactics', ref: String(card.ref), title: str(card.title, 120) };
  }
  throw new Fail(400, 'Unknown card.');
}
async function peer(db, u, id) {
  if (!ID.test(String(id)) || id === u.id) throw new Fail(400, 'Unknown recipient.');
  const t = await getUser(db, id);
  if (!t) throw new Fail(404, 'That account no longer exists.');
  adultOnly(u);
  if (ageOf(t.birth) < 18 || await blockedBetween(db, u.id, t.id)) throw new Fail(403, 'This account cannot be contacted.');
  return t;
}
async function connect(db, a, b) { await db.sadd('tm:' + a, b); await db.sadd('tm:' + b, a); }

/* ---------- member profiles ---------- */
const MAX_PHOTO = 40_000; // keeps a page of 60 members well under the response limit
const HIDDEN = 'This profile is private or does not exist.'; // one answer, so usernames cannot be probed
const BLANK = { photo: '', bio: '', city: '', country: '', sport: '', team: '', visible: false, activity: false, messages: false };
const getProfile = async (db, id) => ({ ...BLANK, ...parse(await db.get('pf:' + id)) });
/* open: the member turned their profile on. listed: there is something another adult may see. */
async function exposure(db, t) {
  const adult = ageOf(t.birth) >= 18, pf = await getProfile(db, t.id), card = adult ? parse(await db.get('p:' + t.id)) : null;
  return { adult, pf, card, open: adult && pf.visible, listed: (adult && pf.visible) || !!card };
}
function memberCard(t, x) {
  const from = x.open ? x.pf : x.card || BLANK;
  return { id: t.id, username: t.username, name: t.name, role: t.role, org: t.org || '', photo: from.photo || '', city: from.city || '', country: from.country || '', sport: from.sport || '', team: x.open ? x.pf.team : '', player: !!x.card, listed: x.listed };
}
async function people(db, viewer, ids) {
  const out = [];
  for (const id of ids.slice(-50)) {
    const t = await getUser(db, id);
    if (t && !await blockedBetween(db, viewer.id, id)) out.push(memberCard(t, await exposure(db, t)));
  }
  return out;
}
/* a summary of the match diary, built from the synced copy; review text, health and messages are never read out */
async function activityOf(db, id) {
  const data = (parse(await db.get('d:' + id)) || {}).data || {};
  const diary = (Array.isArray(data.diary) ? data.diary : []).filter(e => e && typeof e === 'object' && str(e.title, 120));
  const sd = data.sd || {}, teams = sd.subs && Array.isArray(sd.subs.teams) ? sd.subs.teams : [];
  const ratings = diary.map(e => num(e.rating, 0.5, 5)).filter(n => n !== '');
  const date = e => (/^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : '');
  return {
    matches: diary.length,
    average: ratings.length ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length * 10) / 10 : '',
    recent: [...diary].sort((a, b) => date(b).localeCompare(date(a))).slice(0, 5).map(e => ({ title: str(e.title, 120), sport: SPORTS.includes(e.sport) ? e.sport : '', rating: num(e.rating, 0.5, 5), date: date(e) })),
    teams: teams.map(t => str(t, 60)).filter(Boolean).slice(0, 12),
    points: int(sd.pts, 0, 1_000_000) || 0,
  };
}
async function unfollowBoth(db, a, b) { for (const [x, y] of [[a, b], [b, a]]) { await db.srem('fg:' + x, y); await db.srem('fr:' + y, x); } }

/* ---------- routes ---------- */
const GET = {
  async videostatus(db, req, b, ip, url, ai) {
    const u = await sessionUser(db, req);
    const provider = aiProvider(ai.env || process.env);
    return reply(200, { configured: !!provider, provider, adult: ageOf(u.birth) >= 18, perDay: AI_PER_USER });
  },
  async me(db, req) {
    const u = await sessionUser(db, req);
    const blocked = (await Promise.all((await db.smembers('bl:' + u.id)).map(id => getUser(db, id)))).filter(Boolean).map(summary);
    return reply(200, { user: me(u, { published: !!await db.get('p:' + u.id), photo: (await getProfile(db, u.id)).photo }), blocked });
  },
  async profile(db, req, b, ip, url) {
    const u = await sessionUser(db, req); await limit(db, 'view:' + u.id, 240, 600);
    const wanted = str(url.searchParams.get('u'), 24).toLowerCase();
    let t = u;
    if (wanted && wanted !== u.username.toLowerCase()) {
      adultOnly(u);
      const id = await db.get('un:' + wanted); t = id && await getUser(db, id);
      if (!t || await blockedBetween(db, u.id, t.id)) throw new Fail(404, HIDDEN);
    }
    const self = t.id === u.id, x = await exposure(db, t);
    if (!self && !x.listed) throw new Fail(404, HIDDEN);
    const followers = await db.smembers('fr:' + t.id), following = await db.smembers('fg:' + t.id);
    const shown = self || x.open ? x.pf : x.card;
    const c = x.card;
    const profile = {
      id: t.id, username: t.username, name: t.name, role: t.role, org: t.org || '', joined: t.created, open: x.open,
      photo: shown.photo || '', bio: shown.bio || '', city: shown.city || '', country: shown.country || '', sport: shown.sport || '', team: self || x.open ? x.pf.team : '',
      followers: followers.length, following: following.length,
      isFollowing: followers.includes(u.id), followsYou: following.includes(u.id),
      canMessage: !self && x.adult && ageOf(u.birth) >= 18 && (!!c || (x.open && x.pf.messages) || (await db.smembers('tm:' + u.id)).includes(t.id)),
      player: c ? { pos: c.pos, age: ageOf(t.birth), sport: c.sport, club: c.club, avail: c.avail, apps: c.stats.apps, goals: c.stats.goals, assists: c.stats.assists } : null,
      activity: self || (x.open && x.pf.activity) ? await activityOf(db, t.id) : null,
    };
    if (!self) return reply(200, { self, profile });
    return reply(200, {
      self, profile, adult: x.adult, settings: { visible: x.pf.visible, activity: x.pf.activity, messages: x.pf.messages },
      followers: await people(db, u, followers), following: await people(db, u, following),
    });
  },
  async members(db, req, b, ip, url) {
    const u = await sessionUser(db, req); adultOnly(u); await limit(db, 'mem:' + u.id, 60, 600);
    const q = str(url.searchParams.get('q'), 40).toLowerCase();
    const ids = [...new Set([...await db.smembers('pdir'), ...await db.smembers('dir')])].filter(id => id !== u.id).slice(-200);
    const members = [];
    for (const id of ids.reverse()) {
      const t = await getUser(db, id); if (!t) continue;
      const x = await exposure(db, t); if (!x.listed) continue;
      const card = memberCard(t, x);
      if (q && ![card.name, card.username, card.org, card.city, card.country, card.team].join(' ').toLowerCase().includes(q)) continue;
      if (await blockedBetween(db, u.id, id)) continue;
      members.push(card);
      if (members.length === 60) break;
    }
    return reply(200, { members });
  },
  async sync(db, req) {
    const u = await sessionUser(db, req);
    return reply(200, parse(await db.get('d:' + u.id)) || { rev: 0, data: null });
  },
  async directory(db, req) {
    const u = await sessionUser(db, req); adultOnly(u);
    const ids = (await db.smembers('dir')).filter(id => id !== u.id).slice(-200);
    const out = [];
    for (const id of ids) { if (await blockedBetween(db, u.id, id)) continue; const p = parse(await db.get('p:' + id)); if (p) out.push(p); }
    return reply(200, { profiles: out });
  },
  async inbox(db, req) {
    const u = await sessionUser(db, req);
    if (ageOf(u.birth) < 18) return reply(200, { offers: [], messages: [], people: [] });
    const partners = (await db.smembers('tm:' + u.id)).slice(-60);
    const people = [], messages = [], offers = [];
    for (const id of partners) {
      if (await blockedBetween(db, u.id, id)) continue;
      const t = await getUser(db, id); if (!t) continue;
      people.push(summary(t));
      for (const m of (await db.list(threadKey(u.id, id))).slice(-100)) { const j = parse(m); if (j) messages.push(j); }
    }
    for (const id of (await db.smembers('om:' + u.id)).slice(-100)) { const o = parse(await db.get('o:' + id)); if (o && !await blockedBetween(db, o.from, o.to)) offers.push(o); }
    return reply(200, { offers, messages, people });
  },
};

const POST = {
  async ratevideo(db, req, b, ip, url, ai) {
    const u = await sessionUser(db, req); const env = ai.env || process.env;
    if (ageOf(u.birth) < 18) throw new Fail(403, 'AI rating is for accounts aged 18 or over. You can still use the scorecard.');
    if (!aiProvider(env)) throw new Fail(501, 'AI rating is switched off on this server: no AI key is set.');
    if (b.consent !== true) throw new Fail(400, 'Confirm that frames from the clip may be sent to the AI service.');
    const { clip, error } = cleanClip(b); if (error) throw new Fail(400, error);
    if (await db.incr('lim:vid:' + u.id, 86400) > AI_PER_USER) throw new Fail(429, `You have used today's ${AI_PER_USER} AI ratings. Try again tomorrow.`);
    if (await db.incr('lim:vid-all:' + new Date().toISOString().slice(0, 10), 86400) > Number(env.AI_VIDEO_DAILY_LIMIT || 30)) throw new Fail(429, 'The site has reached its AI rating limit for today.');
    try { return reply(200, await rateClip(clip, { env, fetchImpl: ai.fetchImpl || fetch })); }
    catch (e) { console.error('[video]', e.message); throw new Fail(e.code === 503 ? 503 : 502, 'The AI service could not rate this clip. Try again later.'); }
  },
  async register(db, req, b, ip) {
    await limit(db, 'reg:' + ip, 5, 3600);
    const username = str(b.username, 24), name = str(b.name, 40), org = str(b.org, 60), birth = str(b.birth, 10);
    if (!/^[A-Za-z0-9_.-]{3,24}$/.test(username)) throw new Fail(400, 'Usernames are 3–24 letters, digits, dot, dash or underscore.');
    if (RESERVED.has(username.toLowerCase())) throw new Fail(409, 'That username is not available.');
    if (name.length < 2) throw new Fail(400, 'Enter your name.');
    if (!ROLES.includes(b.role)) throw new Fail(400, 'Choose a role.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || Number.isNaN(Date.parse(birth))) throw new Fail(400, 'Enter your date of birth.');
    const age = ageOf(birth);
    if (age < 16 || age > 90) throw new Fail(400, 'Accounts are for people aged 16 or over.');
    if (b.role !== 'player' && age < 18) throw new Fail(400, 'Scout and coach accounts are for people aged 18 or over.');
    if (b.consent !== true) throw new Fail(400, 'Confirm that you agree to your data being stored.');
    const bad = passwordProblem(b.password, username); if (bad) throw new Fail(400, bad);
    const id = 'u_' + randomBytes(8).toString('hex');
    if (!await db.set('un:' + username.toLowerCase(), id, { nx: true })) throw new Fail(409, 'That username is not available.');
    const recoveryCode = newRecovery();
    const u = { id, username, name, role: b.role, org, birth, created: Date.now(), sv: 1, pass: await hashSecret(b.password), recovery: await hashSecret(recoveryCode) };
    await putUser(db, u);
    return reply(201, { user: me(u, { published: false }), recoveryCode }, await openSession(db, u));
  },
  async login(db, req, b, ip) {
    const username = str(b.username, 24).toLowerCase();
    await limit(db, 'login-ip:' + ip, 40, 3600);
    await limit(db, 'login:' + ip + ':' + username, 8, 900);
    const id = await db.get('un:' + username);
    const u = id && await getUser(db, id);
    const ok = await checkSecret(String(b.password || '').slice(0, 128), u ? u.pass : DUMMY);
    if (!u || !ok) throw new Fail(401, 'Wrong username or password.');
    return reply(200, { user: me(u, { published: !!await db.get('p:' + u.id) }) }, await openSession(db, u));
  },
  async logout(db, req) {
    const t = readCookie(req); if (t) await db.del('s:' + sha(t));
    return reply(200, { ok: true }, cookieHeader('', 0));
  },
  async recover(db, req, b, ip) {
    await limit(db, 'rec:' + ip, 6, 3600);
    const username = str(b.username, 24).toLowerCase();
    const id = await db.get('un:' + username); const u = id && await getUser(db, id);
    const ok = await checkSecret(str(b.code, 40).toUpperCase(), u ? u.recovery : DUMMY);
    if (!u || !ok) throw new Fail(401, 'That username and recovery code do not match.');
    const bad = passwordProblem(b.password, u.username); if (bad) throw new Fail(400, bad);
    const recoveryCode = newRecovery();
    u.pass = await hashSecret(b.password); u.recovery = await hashSecret(recoveryCode); u.sv++;
    await putUser(db, u);
    return reply(200, { user: me(u, { published: !!await db.get('p:' + u.id) }), recoveryCode }, await openSession(db, u));
  },
  async password(db, req, b, ip) {
    const u = await sessionUser(db, req); await limit(db, 'pw:' + u.id, 10, 3600);
    if (!await checkSecret(String(b.current || '').slice(0, 128), u.pass)) throw new Fail(403, 'Your current password is wrong.');
    const bad = passwordProblem(b.password, u.username); if (bad) throw new Fail(400, bad);
    u.pass = await hashSecret(b.password); u.sv++; await putUser(db, u); // signs out every other session
    return reply(200, { ok: true }, await openSession(db, u));
  },
  async update(db, req, b) {
    const u = await sessionUser(db, req); const name = str(b.name, 40);
    if (name.length < 2) throw new Fail(400, 'Enter your name.');
    u.name = name; u.org = str(b.org, 60); await putUser(db, u);
    return reply(200, { user: me(u, { published: !!await db.get('p:' + u.id) }) });
  },
  async saveprofile(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'prof:' + u.id, 40, 3600);
    const name = str(b.name, 40); if (name.length < 2) throw new Fail(400, 'Enter your name.');
    const old = await getProfile(db, u.id);
    let photo = old.photo;
    if (b.photo !== undefined) {
      if (b.photo !== '' && !(typeof b.photo === 'string' && b.photo.length <= MAX_PHOTO && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(b.photo))) throw new Fail(400, 'That photo is too large, or is not a JPEG or PNG.');
      photo = b.photo;
    }
    const pf = { photo, bio: str(b.bio, 400), city: str(b.city, 40), country: str(b.country, 40), sport: SPORTS.includes(b.sport) ? b.sport : '', team: str(b.team, 60), visible: b.visible === true, activity: b.activity === true, messages: b.messages === true };
    if (pf.visible || pf.activity || pf.messages) adultOnly(u);
    u.name = name; u.org = str(b.org, 60);
    await putUser(db, u);
    await db.set('pf:' + u.id, JSON.stringify(pf));
    await db[pf.visible ? 'sadd' : 'srem']('pdir', u.id);
    return reply(200, { user: me(u, { published: !!await db.get('p:' + u.id), photo }) });
  },
  async follow(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'fol:' + u.id, 60, 3600);
    const id = String(b.user);
    if (!ID.test(id) || id === u.id) throw new Fail(400, 'Unknown account.');
    if (b.follow === false) { await db.srem('fg:' + u.id, id); await db.srem('fr:' + id, u.id); return reply(200, { following: false }); }
    adultOnly(u);
    const t = await getUser(db, id);
    if (!t || await blockedBetween(db, u.id, id) || !(await exposure(db, t)).listed) throw new Fail(404, HIDDEN);
    await db.sadd('fg:' + u.id, id); await db.sadd('fr:' + id, u.id);
    return reply(200, { following: true });
  },
  async delete(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'del:' + u.id, 8, 3600);
    if (!await checkSecret(String(b.password || '').slice(0, 128), u.pass)) throw new Fail(403, 'Your password is wrong.');
    for (const other of await db.smembers('tm:' + u.id)) { await db.del(threadKey(u.id, other)); await db.srem('tm:' + other, u.id); }
    for (const oid of await db.smembers('om:' + u.id)) { const o = parse(await db.get('o:' + oid)); if (o) await db.srem('om:' + (o.from === u.id ? o.to : o.from), oid); await db.del('o:' + oid); }
    for (const other of await db.smembers('fg:' + u.id)) await db.srem('fr:' + other, u.id);
    for (const other of await db.smembers('fr:' + u.id)) await db.srem('fg:' + other, u.id);
    await db.srem('dir', u.id); await db.srem('pdir', u.id);
    await db.del('pf:' + u.id, 'fg:' + u.id, 'fr:' + u.id);
    await db.del('u:' + u.id, 'un:' + u.username.toLowerCase(), 'd:' + u.id, 'p:' + u.id, 'tm:' + u.id, 'om:' + u.id, 'bl:' + u.id);
    const t = readCookie(req); if (t) await db.del('s:' + sha(t));
    return reply(200, { ok: true }, cookieHeader('', 0));
  },
  async sync(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'sync:' + u.id, 120, 600);
    if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) throw new Fail(400, 'Nothing to save.');
    const cur = parse(await db.get('d:' + u.id)) || { rev: 0, data: null };
    if (Number(b.rev) !== cur.rev) return reply(409, { error: 'A newer copy exists.', ...cur });
    const next = JSON.stringify({ rev: cur.rev + 1, data: b.data });
    if (next.length > MAX_SYNC) throw new Fail(413, 'Your saved data is too large. Remove the profile photo or old entries.');
    await db.set('d:' + u.id, next);
    return reply(200, { rev: cur.rev + 1 });
  },
  async publish(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'pub:' + u.id, 40, 3600);
    if (b.profile === null) { await db.del('p:' + u.id); await db.srem('dir', u.id); return reply(200, { published: false }); }
    adultOnly(u);
    if (u.role !== 'player') throw new Fail(403, 'Only player accounts can publish a player profile.');
    const p = cleanProfile(b.profile, u);
    if (!p.pos) throw new Fail(400, 'Add your position before publishing.');
    await db.set('p:' + u.id, JSON.stringify(p)); await db.sadd('dir', u.id);
    return reply(200, { published: true, profile: p });
  },
  async message(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'msg:' + u.id, 20, 60); await limit(db, 'msgd:' + u.id, 300, 86400);
    const t = await peer(db, u, b.to);
    const open = await getProfile(db, t.id);
    if (!await db.get('p:' + t.id) && !(open.visible && open.messages) && !(await db.smembers('tm:' + u.id)).includes(t.id)) throw new Fail(403, 'This member does not accept new messages.');
    const text = str(b.text, 600), card = await cleanCard(db, b.card, u, t);
    if (!text && !card) throw new Fail(400, 'Write a message or attach a card.');
    const m = { id: 'm_' + randomBytes(8).toString('hex'), from: u.id, to: t.id, text, card, ts: Date.now() };
    await db.push(threadKey(u.id, t.id), JSON.stringify(m), 200); await connect(db, u.id, t.id);
    return reply(201, { message: m });
  },
  async offer(db, req, b) {
    const u = await sessionUser(db, req);
    if (u.role === 'player') throw new Fail(403, 'Offers are sent by scout and coach accounts.');
    await limit(db, 'off:' + u.id, 20, 86400);
    const t = await peer(db, u, b.to);
    if (t.role !== 'player' || !await db.get('p:' + t.id)) throw new Fail(403, 'Offers go to published player profiles.');
    const o = { id: 'o_' + randomBytes(8).toString('hex'), from: u.id, to: t.id, club: str(b.club, 60), type: OFFER_TYPES.includes(b.type) ? b.type : OFFER_TYPES[0], role: str(b.role, 60), start: str(b.start, 10), duration: str(b.duration, 40), location: str(b.location, 60), terms: str(b.terms, 300), note: str(b.note, 400), status: 'Pending', ts: Date.now() };
    if (!o.club || !o.role) throw new Fail(400, 'Club and role are required.');
    await db.set('o:' + o.id, JSON.stringify(o)); await db.sadd('om:' + u.id, o.id); await db.sadd('om:' + t.id, o.id); await connect(db, u.id, t.id);
    return reply(201, { offer: o });
  },
  async offerstatus(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'ofs:' + u.id, 60, 600);
    const o = parse(await db.get('o:' + str(b.id, 40)));
    if (!o || ![o.from, o.to].includes(u.id)) throw new Fail(404, 'Offer not found.');
    const allowed = u.id === o.to ? ['Accepted', 'Declined', 'Negotiating'] : ['Withdrawn'];
    if (!allowed.includes(b.status)) throw new Fail(403, 'You cannot set that status.');
    if (!['Pending', 'Negotiating'].includes(o.status)) throw new Fail(409, 'This offer is already closed.');
    o.status = b.status; await db.set('o:' + o.id, JSON.stringify(o));
    return reply(200, { offer: o });
  },
  async block(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'blk:' + u.id, 60, 3600);
    if (!ID.test(String(b.user)) || b.user === u.id) throw new Fail(400, 'Unknown account.');
    await db[b.blocked === false ? 'srem' : 'sadd']('bl:' + u.id, b.user);
    if (b.blocked !== false) await unfollowBoth(db, u.id, b.user);
    return reply(200, { ok: true });
  },
  async report(db, req, b) {
    const u = await sessionUser(db, req); await limit(db, 'rep:' + u.id, 10, 86400);
    const reason = str(b.reason, 500);
    if (!ID.test(String(b.user)) || reason.length < 5) throw new Fail(400, 'Say briefly what happened.');
    await db.push('reports', JSON.stringify({ by: u.id, about: b.user, reason, ts: Date.now() }), 1000);
    await db.sadd('bl:' + u.id, b.user); await unfollowBoth(db, u.id, b.user); // reporting also blocks
    return reply(201, { ok: true });
  },
};

export async function handleAccounts(req, url, { route, ip, store = storeFromEnv(), ai = {} }) {
  const name = route.slice(4);
  const table = req.method === 'GET' || req.method === 'HEAD' ? GET : req.method === 'POST' ? POST : null;
  if (!table) return reply(405, { error: 'method not allowed' }, { Allow: 'GET, POST' });
  if (!Object.hasOwn(table, name)) return reply(404, { error: 'unknown account route' });
  if (!store) return reply(503, { error: 'Accounts are not set up on this server yet: no database is connected.' });
  try {
    let body = {};
    if (table === POST) {
      const origin = req.headers.get('origin');
      let same = false; try { same = !!origin && new URL(origin).host === url.host; } catch { /* bad origin */ }
      if (!same) throw new Fail(403, 'Cross-site requests are not allowed.');
      if (!/^application\/json\b/i.test(req.headers.get('content-type') || '')) throw new Fail(415, 'JSON is required.');
      const text = await req.text();
      if (text.length > (name === 'ratevideo' ? MAX_CLIP_BODY : MAX_BODY)) throw new Fail(413, 'Request too large.');
      body = parse(text || '{}');
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Fail(400, 'Invalid JSON.');
    }
    return await table[name](store, req, body, ip, url, ai);
  } catch (e) {
    if (e instanceof Fail) return reply(e.code, { error: e.message }, e.extra);
    console.error('[accounts]', e.message);
    return reply(e.code === 503 ? 503 : 500, { error: 'The account service is unavailable. Try again shortly.' });
  }
}
