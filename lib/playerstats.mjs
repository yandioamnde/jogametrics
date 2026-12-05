/* Detailed season statistics for one footballer, added up from ESPN's per-match records.
   GET /api/playerstats?id=<ESPN athlete id>

   ESPN's season totals leave out xG, xA and dribbles, and are split by competition, but each
   match record has them. This reads the athlete's match log for every competition, adds the
   matches up per competition and returns one small JSON document. Only ids taken from the log
   and checked against the patterns below are ever put into an upstream URL. */
import { LEAGUES } from './catalog.mjs';

const CORE = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues';
const REF_RE = /\/leagues\/([a-z0-9._-]{2,40})\/events\/(\d{1,12})\/competitions\/(\d{1,12})\/competitors\/(\d{1,12})\/roster\/(\d{1,12})\/statistics\/(\d{1,3})(?:\?|$)/;

/* every statistic the page can show; anything else in the upstream record is dropped */
export const STAT_KEYS = [
  'appearances', 'starts', 'minutes', 'yellowCards', 'redCards', 'foulsCommitted', 'foulsSuffered', 'offsides',
  'totalGoals', 'goalAssists', 'penaltyKickGoals', 'penaltyKickShots', 'totalShots', 'shotsOnTarget', 'shotsOnPost',
  'expectedGoals', 'expectedGoalsOnTarget', 'bigChanceMissed', 'bigChanceCreated', 'expectedAssists', 'shotAssists',
  'accuratePasses', 'totalPasses', 'successfulFinalThirdPasses', 'totalFinalThirdPasses', 'accurateLongBalls', 'totalLongBalls',
  'accurateCrosses', 'totalCrosses', 'accurateThroughBalls', 'totalThroughBalls', 'penAreaEntries',
  'wonContest', 'totalContest', 'progressiveCarries', 'touches', 'touchesInOppBox', 'turnover', 'timesTackled',
  'duelsWon', 'duels', 'groundDuelsWon', 'groundDuels', 'aerialsWon', 'aerialsLost',
  'totalTackles', 'effectiveTackles', 'interceptions', 'ballRecovery', 'blockedShots', 'totalClearance', 'possWonAtt3rd',
  'saves', 'goalsConceded', 'cleanSheet', 'shotsOnGoalAgainst', 'penaltyKicksSaved',
  'expectedGoalsOnTargetConceded', 'goalsPrevented',
];
const WANT = new Set(STAT_KEYS);

/* ESPN leaves many zeroes out of a match record, so a missing key usually means 0. It means
   "not measured" only when the record has nothing of that kind at all. */
const BASIC = new Set(['appearances', 'starts', 'minutes', 'yellowCards', 'redCards', 'foulsCommitted', 'foulsSuffered', 'offsides',
  'totalGoals', 'goalAssists', 'totalShots', 'shotsOnTarget', 'saves', 'goalsConceded', 'shotsOnGoalAgainst', 'cleanSheet']);
const MODEL = k => k.startsWith('expected') || k === 'goalsPrevented'; // worthless without an xG model behind it

/* leagues that run January to December: their season is not cut at 1 July */
const CALENDAR = new Set(['usa.1', 'usa.nwsl', 'bra.1', 'arg.1', 'nor.1', 'swe.1', 'chn.1', 'col.1', 'chi.1', 'uru.1', 'ecu.1', 'per.1']);
/* summer tournaments that close the previous season: listed on their own, never added to the total */
const SEPARATE = { 'fifa.world': 'World Cup' };

const NAMES = new Map([
  ...LEAGUES.soccer.map(l => [l.id, l.name]),
  ['fifa.friendly', 'International friendlies'], ['club.friendly', 'Club friendlies'], ['fifa.cwc', 'Club World Cup'],
  ['fifa.intercontinental_cup', 'Intercontinental Cup'], ['uefa.super_cup', 'UEFA Super Cup'], ['uefa.champions_qual', 'Champions League qualifying'],
  ['uefa.europa_qual', 'Europa League qualifying'], ['uefa.europa.conf_qual', 'Conference League qualifying'], ['uefa.euroq', 'Euro qualifying'],
  ['fifa.worldq.uefa', 'World Cup qualifying (UEFA)'], ['fifa.worldq.conmebol', 'World Cup qualifying (CONMEBOL)'],
  ['esp.super_cup', 'Spanish Super Cup'], ['eng.league_cup', 'EFL Cup'], ['eng.charity', 'Community Shield'], ['ita.coppa_italia', 'Coppa Italia'],
  ['ita.super_cup', 'Italian Super Cup'], ['ger.dfb_pokal', 'DFB-Pokal'], ['ger.super_cup', 'German Super Cup'], ['fra.coupe_de_france', 'Coupe de France'],
  ['fra.super_cup', 'Trophée des Champions'], ['ned.cup', 'KNVB Cup'], ['por.taca.portugal', 'Taça de Portugal'],
]);
const prettySlug = s => s.split(/[._]/).filter(Boolean).map(w => w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)).join(' ');

/* ---------- small caches and a shared concurrency limit for the many per-match requests ---------- */
const memo = new Map(); // url -> { at, v }
const pending = new Map();
let active = 0;
const queue = [];
async function limited(fn) {
  if (active >= 8) await new Promise(r => queue.push(r));
  else active++;
  try { return await fn(); }
  finally { const next = queue.shift(); if (next) next(); else active--; }
}
const fail = (code, msg) => Object.assign(new Error(msg), { code });

async function getJson(url, fetchImpl) {
  return limited(async () => {
    const r = await fetchImpl(url, { headers: { Accept: 'application/json', 'User-Agent': 'JogametricsDataProxy/1.0' }, redirect: 'error', signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw fail(r.status === 404 ? 404 : 502, `upstream ${r.status}`);
    const text = await r.text();
    if (text.length > 1_500_000) throw fail(502, 'upstream too large');
    try { return JSON.parse(text); } catch { throw fail(502, 'upstream not JSON'); }
  });
}
async function remember(key, ttlSec, load) {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < ttlSec * 1000) return hit.v;
  const v = await load();
  memo.set(key, { at: Date.now(), v });
  while (memo.size > 4000) memo.delete(memo.keys().next().value);
  return v;
}

const matchStats = (url, fetchImpl) => remember(url, 6 * 3600, async () => {
  const d = await getJson(url, fetchImpl);
  const raw = new Map();
  for (const c of (d.splits && d.splits.categories) || []) for (const s of c.stats || []) if (Number.isFinite(s.value)) raw.set(s.name, s.value);
  const detailed = raw.has('touches') || raw.has('totalPasses');
  const modelled = [...raw.keys()].some(k => k.startsWith('expected'));
  const out = {};
  for (const k of WANT) {
    const covered = MODEL(k) ? modelled : BASIC.has(k) || detailed;
    if (covered) out[k] = raw.get(k) || 0;
    else if (!MODEL(k) && raw.has(k)) out[k] = raw.get(k);
  }
  return out;
});
const matchDate = (slug, event, fetchImpl) => {
  const url = `${CORE}/${slug}/events/${event}`;
  return remember(url, 7 * 86400, async () => {
    const t = Date.parse((await getJson(url, fetchImpl)).date);
    if (!Number.isFinite(t)) throw fail(502, 'match has no date');
    return t;
  });
};
async function compName(slug, fetchImpl) {
  if (NAMES.has(slug)) return NAMES.get(slug);
  try {
    return await remember(`${CORE}/${slug}`, 7 * 86400, async () => {
      const d = await getJson(`${CORE}/${slug}`, fetchImpl);
      return String(d.displayName || d.name || prettySlug(slug)).slice(0, 60);
    });
  } catch { return prettySlug(slug); }
}

const seasonYear = now => { const d = new Date(now); return d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; };

async function build(id, { fetchImpl, now }) {
  const season = seasonYear(now);
  const log = await getJson(`${CORE}/all/seasons/${season}/athletes/${id}/eventlog?limit=150`, fetchImpl);
  const played = [];
  for (const it of ((log.events && log.events.items) || []).slice(0, 150)) {
    if (!it || !it.played || !it.statistics) continue;
    const m = REF_RE.exec(String(it.statistics.$ref || ''));
    if (!m || m[5] !== String(id)) continue;
    const [, slug, event, comp, team, , split] = m;
    played.push({ slug, event, url: `${CORE}/${slug}/events/${event}/competitions/${comp}/competitors/${team}/roster/${id}/statistics/${split}` });
  }
  const calendar = played.some(p => CALENDAR.has(p.slug));
  const start = calendar ? Date.UTC(season, 0, 1) : Date.UTC(season, 6, 1);

  let failed = 0;
  const rows = await Promise.all(played.map(async p => {
    try {
      const [stats, date] = await Promise.all([matchStats(p.url, fetchImpl), SEPARATE[p.slug] ? 0 : matchDate(p.slug, p.event, fetchImpl)]);
      if (!SEPARATE[p.slug] && date < start) return null; // belongs to the season before
      return { slug: p.slug, date, stats };
    } catch { failed++; return null; }
  }));
  if (played.length && failed === played.length) throw fail(502, 'no match record could be read');

  const by = new Map();
  for (const r of rows) {
    if (!r) continue;
    let c = by.get(r.slug);
    if (!c) by.set(r.slug, c = { slug: r.slug, games: 0, last: 0, stats: {} });
    c.games++;
    c.last = Math.max(c.last, r.date);
    /* [sum, matches that reported it]: ESPN does not measure everything in every competition */
    for (const [k, v] of Object.entries(r.stats)) { const s = c.stats[k] || (c.stats[k] = [0, 0]); s[0] = Math.round((s[0] + v) * 1000) / 1000; s[1]++; }
  }
  const comps = await Promise.all([...by.values()].map(async c => {
    const friendly = /friendly/.test(c.slug), separate = !!SEPARATE[c.slug];
    const name = separate ? `${SEPARATE[c.slug]} ${season}` : await compName(c.slug, fetchImpl);
    return { slug: c.slug, name, games: c.games, inTotal: !friendly && !separate, stats: c.stats };
  }));
  comps.sort((a, b) => b.inTotal - a.inTotal || b.games - a.games || a.name.localeCompare(b.name));
  return { id: String(id), season: calendar ? String(season) : `${season}-${String(season + 1).slice(2)}`, asOf: new Date(now).toISOString(), failed, comps };
}

let building = 0;
/* returns { status, body, maxAge } */
export async function playerStats(id, { fetchImpl = fetch, now = Date.now() } = {}) {
  if (!/^\d{1,12}$/.test(String(id || ''))) return { status: 400, body: { error: 'invalid id' } };
  const key = 'player:' + id;
  const hit = memo.get(key);
  if (hit && now - hit.at < (hit.v.failed ? 60 : 1800) * 1000) return { status: 200, body: hit.v, maxAge: hit.v.failed ? 60 : 1800 };
  try {
    let p = pending.get(key);
    if (!p) {
      if (building >= 4) return { status: 503, body: { error: 'data source busy, retry shortly' } };
      building++;
      p = build(id, { fetchImpl, now }).finally(() => { building--; pending.delete(key); });
      pending.set(key, p);
    }
    const body = await p;
    memo.set(key, { at: now, v: body });
    return { status: 200, body, maxAge: body.failed ? 60 : 1800 };
  } catch (e) {
    if (hit) return { status: 200, body: hit.v, maxAge: 60 };
    return e.code === 404 ? { status: 404, body: { error: 'not found' } } : { status: 502, body: { error: 'data source unavailable' } };
  }
}
