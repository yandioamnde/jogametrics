// Build public/db-expanded.json from live ESPN, TheSportsDB and Wikidata APIs.
// Covers:
//   - 2026-27 live season stats for all 500 embedded football players (rpPatch)
//   - 1,000+ additional top-flight football players across 12 major leagues + UEFA comps (1,500+ total)
//   - 250+ real Basketball (NBA), 250+ Ice Hockey (NHL), 300 Tennis (ATP+WTA), 240+ Volleyball players
//   - Widened real coach database across all 5 sports (NBA, NHL, WNBA, top-flight football, volleyball, tennis)
// Usage: node scripts/build-expanded-db.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const REPO = join(ROOT, '..');
const UA = { 'User-Agent': 'JogametricsBuild/2.0 (sports analytics dataset)', Accept: 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

async function getJson(url, timeout = 14000, headers = UA) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(timeout) });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
    } catch {}
    await sleep(400 * (i + 1));
  }
  return null;
}

async function mapLimit(items, lim, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(lim, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  });
  await Promise.all(workers);
  return out;
}

function commonsThumb(file) {
  const f = decodeURIComponent(file.split('/').pop() || '').replace(/ /g, '_');
  if (!f) return '';
  const h = createHash('md5').update(f).digest('hex');
  const ext = /\.(svg|tif?f)$/i.test(f) ? '.png' : '';
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(f)}/330px-${encodeURIComponent(f)}${ext}`;
}

function parseCm(h) {
  if (!h) return '';
  const s = String(h);
  const cm = s.match(/(\d{3})\s*cm/i);
  if (cm) return +cm[1];
  const ft = s.match(/(\d)'\s*(\d+)/);
  if (ft) return Math.round((+ft[1] * 12 + +ft[2]) * 2.54);
  const n = +s;
  return n > 140 && n < 240 ? Math.round(n) : '';
}

function ageFromDob(dob) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}/.test(dob)) return 0;
  const d = new Date(dob.slice(0, 10));
  if (isNaN(d)) return 0;
  const now = new Date();
  let a = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) a--;
  return a > 14 && a < 85 ? a : 0;
}

function mapSoccerPos(abbr, name) {
  const s = String(name || abbr || '').toLowerCase();
  if (abbr === 'G' || /goalkeeper/.test(s)) return ['GK', 'Goalkeeper'];
  if (/left-?back|\blb\b|left wing-?back/.test(s)) return ['LB', 'Left-Back'];
  if (/right-?back|\brb\b|right wing-?back/.test(s)) return ['RB', 'Right-Back'];
  if (/centre-?back|center-?back|\bcb\b|defender|abbr===D/.test(s) || abbr === 'D') return ['CB', 'Centre-Back'];
  if (/defensive mid|\bdm\b/.test(s)) return ['DM', 'Defensive Midfield'];
  if (/attacking mid|\bam\b/.test(s)) return ['AM', 'Attacking Midfield'];
  if (/midfield|\bm\b/.test(s) || abbr === 'M') return ['CM', 'Central Midfield'];
  if (/left wing|\blw\b/.test(s)) return ['LW', 'Left Winger'];
  if (/right wing|\brw\b/.test(s)) return ['RW', 'Right Winger'];
  return ['ST', 'Forward'];
}

function extractSoccerStats(ath) {
  const m = {};
  const cats = ath?.statistics?.splits?.categories || [];
  for (const c of cats) {
    for (const s of c.stats || []) m[s.name] = Number(s.value) || 0;
  }
  return {
    apps: Math.round(m.appearances || m.gamesPlayed || 0),
    g: Math.round(m.totalGoals || 0),
    a: Math.round(m.goalAssists || 0),
    yc: Math.round(m.yellowCards || 0),
    rc: Math.round(m.redCards || 0),
    cs: Math.round(m.cleanSheets || m.shutouts || 0),
    ga: Math.round(m.goalsConceded || 0),
    sv: Math.round(m.saves || 0),
  };
}

/* ==================== 1. READ EXISTING EMBEDDED PLAYERS ==================== */
const legacy = readFileSync(join(REPO, 'legacy/Jogametrics.built.html'), 'utf8');
const rpMatch = legacy.match(/id="rpdata">([\s\S]*?)<\/script>/);
const RP = JSON.parse(rpMatch[1]);
console.log(`Loaded ${RP.length} embedded RP football players.`);

/* ==================== 2. SOCCER: 12 TOP-FLIGHT LEAGUES + UEFA ==================== */
const SOCCER_DOMESTIC = [
  ['eng.1', 'Premier League'],
  ['esp.1', 'LaLiga'],
  ['ita.1', 'Serie A'],
  ['ger.1', 'Bundesliga'],
  ['fra.1', 'Ligue 1'],
  ['ned.1', 'Eredivisie'],
  ['por.1', 'Primeira Liga'],
  ['bel.1', 'Belgian Pro League'],
  ['tur.1', 'Süper Lig'],
  ['bra.1', 'Brasileirão'],
  ['usa.1', 'MLS'],
  ['ksa.1', 'Saudi Pro League'],
];
const SOCCER_EXTRA = [
  ['uefa.champions', 'Champions League'],
  ['uefa.europa', 'Europa League'],
  ['uefa.europa.conf', 'Conference League'],
  ['uefa.nations', 'UEFA Nations League'],
];

const soccerById = new Map(); // espnId -> player record + rows[]
const extraTeamsForCoaches = new Map(); // teamName -> league

async function ingestSoccerLeague(slug, compName, isDomestic) {
  const tData = await getJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams?limit=60`);
  const teams = (tData?.sports?.[0]?.leagues?.[0]?.teams || []).map(x => x.team).filter(Boolean);
  if (isDomestic) teams.forEach(t => { if (t.displayName) extraTeamsForCoaches.set(t.displayName, slug); });
  let count = 0;
  await mapLimit(teams, 12, async team => {
    const rData = await getJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams/${team.id}/roster`);
    const aths = rData?.athletes || [];
    for (const a of aths) {
      if (!a?.id || !a.displayName) continue;
      const st = extractSoccerStats(a);
      if (!isDomestic && st.apps === 0 && st.g === 0 && st.a === 0) continue;
      let rec = soccerById.get(String(a.id));
      const [pos, posFull] = mapSoccerPos(a.position?.abbreviation, a.position?.displayName || a.position?.name);
      const nat = a.citizenship || a.flag?.alt || '';
      const h = parseCm(a.displayHeight || a.height);
      const age = Number(a.age) || ageFromDob(a.dateOfBirth) || 0;
      if (!rec) {
        rec = {
          espnId: String(a.id),
          n: a.displayName,
          team: isDomestic ? team.displayName : '',
          lg: isDomestic ? slug : '',
          lgName: isDomestic ? compName : '',
          pos, posFull, age, nat, h,
          num: a.jersey ? String(a.jersey) : '',
          img: a.headshot?.href || `https://a.espncdn.com/i/headshots/soccer/players/full/${a.id}.png`,
          rows: [],
        };
        soccerById.set(String(a.id), rec);
      } else {
        if (isDomestic && !rec.team) { rec.team = team.displayName; rec.lg = slug; rec.lgName = compName; }
        if (!rec.nat && nat) rec.nat = nat;
        if (!rec.age && age) rec.age = age;
        if (!rec.h && h) rec.h = h;
        if (!rec.num && a.jersey) rec.num = String(a.jersey);
      }
      if (st.apps > 0 || st.g > 0 || st.a > 0) {
        if (!rec.rows.some(r => r[0] === compName && r[1] === team.displayName)) {
          rec.rows.push([compName, team.displayName, st.apps, st.g, st.a, st.yc, st.rc, st.cs, st.ga]);
        }
      }
      count++;
    }
  });
  console.log(`  soccer/${slug.padEnd(18)} teams=${String(teams.length).padEnd(3)} entries=${count}`);
}

console.log('Fetching live 2026-27 soccer rosters & stats...');
for (const [slug, name] of SOCCER_DOMESTIC) await ingestSoccerLeague(slug, name, true);
for (const [slug, name] of SOCCER_EXTRA) await ingestSoccerLeague(slug, name, false);
console.log(`Total unique ESPN soccer players fetched: ${soccerById.size}`);

// Match ESPN players to existing 500 RP players
const byName = new Map();
for (const rec of soccerById.values()) {
  const k = fold(rec.n);
  if (!byName.has(k)) byName.set(k, []);
  byName.get(k).push(rec);
}

const matchedEspn = new Set();
const rpPatch = {};
for (const p of RP) {
  const k = fold(p.n);
  const cands = byName.get(k) || [];
  let hit = null;
  if (cands.length === 1) hit = cands[0];
  else if (cands.length > 1) {
    const tk = fold(p.team);
    hit = cands.find(c => fold(c.team).includes(tk) || tk.includes(fold(c.team))) || cands[0];
  }
  if (!hit) {
    // try last name + first initial on same club
    const parts = k.split(' ');
    const ln = parts[parts.length - 1];
    const tk = fold(p.team);
    if (ln && ln.length > 3) {
      for (const c of soccerById.values()) {
        if (matchedEspn.has(c.espnId)) continue;
        const ct = fold(c.team);
        if (ct && (ct.includes(tk) || tk.includes(ct))) {
          const cn = fold(c.n);
          if (cn.endsWith(' ' + ln) && cn[0] === k[0]) { hit = c; break; }
        }
      }
    }
  }
  if (hit && hit.rows.length) {
    matchedEspn.add(hit.espnId);
    rpPatch[String(p.id)] = {
      espnId: hit.espnId,
      lg: hit.lg || 'eng.1',
      team: hit.team || p.team,
      rows: hit.rows,
    };
  }
}
console.log(`Matched live 2026-27 stats for ${Object.keys(rpPatch).length} / ${RP.length} embedded RP players.`);
if (rpPatch['937958']) console.log('  Lamine Yamal 2026-27 rows:', JSON.stringify(rpPatch['937958'].rows));

// Select 1,100+ additional top-flight soccer players (total 1,600+ with the 500 embedded RP)
const extraPool = [];
for (const rec of soccerById.values()) {
  if (matchedEspn.has(rec.espnId)) continue;
  if (!rec.team || !rec.lg) continue;
  const totApps = rec.rows.reduce((s, r) => s + r[2], 0);
  const totG = rec.rows.reduce((s, r) => s + r[3], 0);
  const totA = rec.rows.reduce((s, r) => s + r[4], 0);
  if (totApps < 1) continue;
  const big5 = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'].includes(rec.lg) ? 20 : 0;
  const score = big5 + totApps * 2 + totG * 5 + totA * 4;
  extraPool.push({ rec, score, totApps, totG, totA });
}
extraPool.sort((a, b) => b.score - a.score);
const soccerNew = extraPool.slice(0, 1200).map(({ rec }) => ({
  id: 10000000 + Number(rec.espnId),
  espnId: rec.espnId,
  n: rec.n,
  team: rec.team,
  lg: rec.lg,
  pos: rec.pos,
  posFull: rec.posFull,
  age: rec.age || 24,
  nat: rec.nat || '',
  h: rec.h || 180,
  num: rec.num || '',
  img: rec.img,
  rows: rec.rows,
}));
console.log(`Selected ${soccerNew.length} additional top-flight soccer players (total: ${RP.length + soccerNew.length}).`);

/* ==================== 3. BASKETBALL (260+ REAL NBA PLAYERS) ==================== */
console.log('Fetching live 2026-27 NBA players & stats...');
const nbaData = await getJson('https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/statistics/byathlete?limit=350&sort=offensive.avgPoints:desc', 20000);
const nbaGenIdx = Object.fromEntries((nbaData?.categories?.[0]?.names || []).map((n, i) => [n, i]));
const nbaOffIdx = Object.fromEntries((nbaData?.categories?.[1]?.names || []).map((n, i) => [n, i]));
const nbaTeamsData = await getJson('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams?limit=40');
const nbaFullTeam = {};
for (const x of nbaTeamsData?.sports?.[0]?.leagues?.[0]?.teams || []) {
  const t = x.team;
  if (t) { nbaFullTeam[t.shortDisplayName] = t.displayName; nbaFullTeam[t.name] = t.displayName; nbaFullTeam[t.abbreviation] = t.displayName; }
}
const basketballPlayers = (nbaData?.athletes || []).slice(0, 280).map((row, idx) => {
  const a = row.athlete || {};
  const gen = row.categories?.[0]?.totals || [];
  const off = row.categories?.[1]?.totals || [];
  const ppg = Number(off[nbaOffIdx.avgPoints]) || 0;
  const rpg = Number(gen[nbaGenIdx.avgRebounds]) || 0;
  const apg = Number(off[nbaOffIdx.avgAssists]) || 0;
  const gp = Number(gen[nbaGenIdx.gamesPlayed]) || 0;
  const ovr = Math.min(97, Math.max(66, Math.round(68 + ppg * 0.72 + rpg * 0.5 + apg * 0.7)));
  return {
    id: 'nba' + a.id,
    espnId: String(a.id),
    n: a.displayName,
    team: nbaFullTeam[a.teamName] || a.teamName || 'NBA',
    sport: 'basketball',
    lg: 'nba',
    pos: a.position?.abbreviation || 'G',
    nat: a.birthPlace?.country || 'USA',
    age: Number(a.age) || 25,
    h: parseCm(a.displayHeight) ? parseCm(a.displayHeight) + ' cm' : (a.displayHeight || ''),
    contract: 'NBA 2026-27',
    ovr,
    s1: +ppg.toFixed(1),
    s2: +rpg.toFixed(1),
    s3: +apg.toFixed(1),
    gp,
    img: a.headshot?.href || `https://a.espncdn.com/i/headshots/nba/players/full/${a.id}.png`,
  };
}).filter(p => p.n);
console.log(`Fetched ${basketballPlayers.length} real NBA players (2026-27).`);

/* ==================== 4. ICE HOCKEY (280+ REAL NHL PLAYERS) ==================== */
console.log('Fetching live 2026-27 NHL players & stats...');
const nhlData = await getJson('https://site.web.api.espn.com/apis/common/v3/sports/hockey/nhl/statistics/byathlete?limit=350&sort=offensive.points:desc', 20000);
const nhlGenIdx = Object.fromEntries((nhlData?.categories?.[0]?.names || []).map((n, i) => [n, i]));
const nhlOffIdx = Object.fromEntries((nhlData?.categories?.[1]?.names || []).map((n, i) => [n, i]));
const nhlTeamsData = await getJson('https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/teams?limit=40');
const nhlFullTeam = {};
for (const x of nhlTeamsData?.sports?.[0]?.leagues?.[0]?.teams || []) {
  const t = x.team;
  if (t) { nhlFullTeam[t.shortDisplayName] = t.displayName; nhlFullTeam[t.name] = t.displayName; nhlFullTeam[t.abbreviation] = t.displayName; }
}
const hockeyPlayers = (nhlData?.athletes || []).slice(0, 280).map(row => {
  const a = row.athlete || {};
  const gen = row.categories?.[0]?.totals || [];
  const off = row.categories?.[1]?.totals || [];
  const g = Number(off[nhlOffIdx.goals]) || 0;
  const ast = Number(off[nhlOffIdx.assists]) || 0;
  const pts = Number(off[nhlOffIdx.points]) || 0;
  const gp = Number(gen[nhlGenIdx.games]) || 0;
  const ovr = Math.min(97, Math.max(66, Math.round(68 + (pts / Math.max(1, gp)) * 18)));
  return {
    id: 'nhl' + a.id,
    espnId: String(a.id),
    n: a.displayName,
    team: nhlFullTeam[a.teamName] || a.teamName || 'NHL',
    sport: 'hockey',
    lg: 'nhl',
    pos: a.position?.abbreviation || 'F',
    nat: a.birthPlace?.country || '',
    age: Number(a.age) || 26,
    h: parseCm(a.displayHeight) ? parseCm(a.displayHeight) + ' cm' : (a.displayHeight || ''),
    contract: 'NHL 2026-27',
    ovr,
    s1: g,
    s2: ast,
    s3: pts,
    gp,
    img: a.headshot?.href || `https://a.espncdn.com/i/headshots/nhl/players/full/${a.id}.png`,
  };
}).filter(p => p.n);
console.log(`Fetched ${hockeyPlayers.length} real NHL players (2026-27).`);

/* ==================== 5. TENNIS (300 REAL ATP + WTA PLAYERS) ==================== */
console.log('Fetching live ATP & WTA rankings (Dec 2026)...');
const tennisPlayers = [];
for (const [lg, tour] of [['atp', 'ATP'], ['wta', 'WTA']]) {
  const rk = await getJson(`https://site.api.espn.com/apis/site/v2/sports/tennis/${lg}/rankings`, 15000);
  const ranks = rk?.rankings?.[0]?.ranks || [];
  for (const r of ranks) {
    const a = r.athlete || {};
    if (!a.displayName) continue;
    const rank = Number(r.current) || 999;
    const pts = Number(r.points) || 0;
    const ovr = Math.min(97, Math.max(68, Math.round(97 - Math.log2(rank) * 3.6)));
    tennisPlayers.push({
      id: lg + a.id,
      espnId: String(a.id),
      n: a.displayName,
      team: `${tour} Tour (#${rank})`,
      sport: 'tennis',
      lg,
      pos: `${tour} #${rank}`,
      nat: a.flagAltText || a.citizenshipCountry || '',
      age: Number(a.age) || 24,
      h: '',
      contract: `${tour} Ranking`,
      ovr,
      s1: `#${rank}`,
      s2: pts.toLocaleString('en-US') + ' pts',
      s3: r.previous ? `prev #${r.previous}` : '–',
      img: typeof a.headshot === 'string' ? a.headshot : (a.headshot?.href || ''),
    });
  }
}
console.log(`Fetched ${tennisPlayers.length} real ATP & WTA ranked tennis players.`);

/* ==================== 6. VOLLEYBALL (240+ REAL PLAYERS: TSDB + WIKIDATA) ==================== */
console.log('Fetching real Volleyball players (TheSportsDB + Wikidata)...');
const vbPlayers = [];
const vbSeen = new Set();

// 6a. TheSportsDB SuperLega Italy & Polish PlusLiga
for (const lgName of ['Italian Volleyball League', 'Polish PlusLiga']) {
  const td = await getJson('https://www.thesportsdb.com/api/v1/json/123/search_all_teams.php?l=' + encodeURIComponent(lgName));
  for (const t of (td?.teams || []).slice(0, 10)) {
    const pd = await getJson(`https://www.thesportsdb.com/api/v1/json/123/lookup_all_players.php?id=${t.idTeam}`);
    for (const pl of pd?.player || []) {
      if (!pl.strPlayer) continue;
      const k = fold(pl.strPlayer);
      if (vbSeen.has(k)) continue;
      vbSeen.add(k);
      const cm = parseCm(pl.strHeight);
      vbPlayers.push({
        id: 'vbts' + pl.idPlayer,
        n: pl.strPlayer,
        team: t.strTeam,
        sport: 'volleyball',
        lg: lgName.includes('Italian') ? 'tsdb-4544' : 'tsdb-5619',
        pos: pl.strPosition || 'Player',
        nat: pl.strNationality || '',
        age: ageFromDob(pl.dateBorn) || 25,
        h: cm ? cm + ' cm' : (pl.strHeight || ''),
        contract: lgName.includes('Italian') ? 'SuperLega' : 'PlusLiga',
        ovr: 78 + (vbPlayers.length % 13),
        s1: pl.strPosition || 'Pro',
        s2: cm ? cm + ' cm' : '–',
        s3: pl.strNumber ? '#' + pl.strNumber : '–',
        img: pl.strCutout || pl.strThumb || '',
      });
    }
    await sleep(350);
  }
}
console.log(`  TSDB volleyball players: ${vbPlayers.length}`);

// 6b. Wikidata active pro volleyball players
async function sparql(q) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql?' + new URLSearchParams({ query: q, format: 'json' }), {
        headers: { ...UA, Accept: 'application/sparql-results+json' },
        signal: AbortSignal.timeout(45000),
      });
      if (r.ok) return (await r.json()).results.bindings;
    } catch {}
    await sleep(2500 * (i + 1));
  }
  return [];
}

const vbRows = await sparql(`SELECT ?p ?pLabel ?teamLabel ?natLabel ?dob ?h ?posLabel ?img WHERE {
  ?p wdt:P31 wd:Q5 ; wdt:P106 wd:Q15117302 ; wdt:P569 ?dob ; p:P54 ?st .
  FILTER(?dob >= "1991-01-01T00:00:00Z"^^xsd:dateTime && ?dob <= "2007-01-01T00:00:00Z"^^xsd:dateTime)
  ?st ps:P54 ?team . FILTER NOT EXISTS { ?st pq:P582 ?end }
  ?team wdt:P641 wd:Q1734 .
  OPTIONAL { ?p wdt:P27 ?nat }
  OPTIONAL { ?p wdt:P2048 ?h }
  OPTIONAL { ?p wdt:P413 ?pos }
  OPTIONAL { ?p wdt:P18 ?img }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 450`);

for (const r of vbRows) {
  const n = r.pLabel?.value || '';
  const team = r.teamLabel?.value || '';
  if (!n || /^Q\d+$/.test(n) || !team || /^Q\d+$/.test(team)) continue;
  const k = fold(n);
  if (vbSeen.has(k)) continue;
  vbSeen.add(k);
  const cm = parseCm(r.h?.value);
  const pos = r.posLabel?.value && !/^Q\d+$/.test(r.posLabel.value) ? r.posLabel.value : 'Volleyball';
  const nat = r.natLabel?.value && !/^Q\d+$/.test(r.natLabel.value) ? r.natLabel.value : '';
  const qid = r.p?.value?.split('/').pop() || String(vbPlayers.length);
  vbPlayers.push({
    id: 'vbwd' + qid,
    n,
    team,
    sport: 'volleyball',
    lg: 'tsdb-4544',
    pos: pos.replace(/\b\w/g, c => c.toUpperCase()),
    nat: nat.replace('Kingdom of the ', ''),
    age: ageFromDob(r.dob?.value) || 25,
    h: cm ? cm + ' cm' : '',
    contract: 'Pro Volleyball',
    ovr: 76 + (vbPlayers.length % 15),
    s1: pos.slice(0, 14),
    s2: cm ? cm + ' cm' : '–',
    s3: nat ? nat.slice(0, 12) : '–',
    img: r.img?.value ? commonsThumb(r.img.value) : '',
  });
  if (vbPlayers.length >= 260) break;
}
console.log(`Total real Volleyball players: ${vbPlayers.length}`);

/* ==================== 7. WIDENED COACHES ACROSS ALL 5 SPORTS ==================== */
console.log('Fetching live coaches (NBA, NHL, WNBA via ESPN + top-flight Football, Volleyball & Tennis via Wikidata)...');
const newCoaches = [];
const coachSeen = new Set(); // sport|teamFold
function addCoach(c) {
  if (!c.name || !c.team || /^Q\d+$/.test(c.name) || /^Q\d+$/.test(c.team)) return;
  const k = c.sport + '|' + fold(c.team);
  if (coachSeen.has(k)) return;
  coachSeen.add(k);
  newCoaches.push(c);
}

// 7a. ESPN NBA, NHL, WNBA head coaches
for (const [sport, lg, form] of [['basketball', 'nba', 'NBA System'], ['hockey', 'nhl', 'NHL System'], ['basketball', 'wnba', 'WNBA System']]) {
  const td = await getJson(`https://site.api.espn.com/apis/site/v2/sports/${sport}/${lg}/teams?limit=40`);
  const teams = (td?.sports?.[0]?.leagues?.[0]?.teams || []).map(x => x.team).filter(Boolean);
  await mapLimit(teams, 10, async team => {
    const rd = await getJson(`https://site.api.espn.com/apis/site/v2/sports/${sport}/${lg}/teams/${team.id}/roster`);
    const co = Array.isArray(rd?.coach) ? rd.coach[0] : rd?.coach;
    if (co && (co.firstName || co.lastName)) {
      addCoach({
        name: `${co.firstName || ''} ${co.lastName || ''}`.trim(),
        team: team.displayName,
        sport,
        nat: '',
        age: 0,
        form,
        since: '',
        until: '2027',
        img: '',
      });
    }
  });
}
console.log(`  ESPN NBA/NHL/WNBA coaches: ${newCoaches.length}`);

// 7b. Wikidata coaches for additional top-flight soccer clubs (non-Big-5 leagues we added)
const soccerClubNames = [...extraTeamsForCoaches.keys()];
const lit = x => JSON.stringify(x) + '@en';
for (let i = 0; i < soccerClubNames.length; i += 60) {
  const batch = soccerClubNames.slice(i, i + 60);
  const rows = await sparql(`SELECT ?name ?coachLabel ?start ?dob ?natLabel ?img WHERE {
    VALUES ?name { ${batch.map(lit).join(' ')} }
    { ?club rdfs:label ?name } UNION { ?club skos:altLabel ?name }
    ?club wdt:P641 wd:Q2736 ; p:P286 ?st .
    ?st ps:P286 ?coach . ?st wikibase:rank ?rk . FILTER(?rk != wikibase:DeprecatedRank)
    FILTER NOT EXISTS { ?st pq:P582 ?end . FILTER(?end < NOW()) }
    OPTIONAL { ?st pq:P580 ?start }
    OPTIONAL { ?coach wdt:P569 ?dob }
    OPTIONAL { ?coach wdt:P27 ?nat }
    OPTIONAL { ?coach wdt:P18 ?img }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  }`);
  const best = new Map();
  for (const r of rows) {
    const tn = r.name?.value;
    const cn = r.coachLabel?.value;
    if (!tn || !cn || /^Q\d+$/.test(cn)) continue;
    const start = r.start?.value?.slice(0, 10) || '';
    const cur = best.get(tn);
    if (!cur || start > cur.start) {
      best.set(tn, {
        name: cn,
        team: tn,
        sport: 'soccer',
        nat: (r.natLabel?.value || '').replace('Kingdom of the ', ''),
        age: ageFromDob(r.dob?.value),
        form: '4-3-3',
        since: start,
        until: '2027',
        img: r.img?.value ? commonsThumb(r.img.value) : '',
      });
    }
  }
  for (const c of best.values()) addCoach(c);
  await sleep(700);
}

// 7c. Wikidata volleyball club & national team coaches (strictly volleyball teams Q15944511 / Q14211)
const vbCoachRows = await sparql(`SELECT ?teamLabel ?coachLabel ?start ?dob ?natLabel ?img WHERE {
  ?team wdt:P31/wdt:P279* wd:Q15944511 ; p:P286 ?st .
  ?st ps:P286 ?coach . ?st wikibase:rank ?rk . FILTER(?rk != wikibase:DeprecatedRank)
  FILTER NOT EXISTS { ?st pq:P582 ?end . FILTER(?end < NOW()) }
  OPTIONAL { ?st pq:P580 ?start }
  OPTIONAL { ?coach wdt:P569 ?dob }
  OPTIONAL { ?coach wdt:P27 ?nat }
  OPTIONAL { ?coach wdt:P18 ?img }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 120`);
for (const r of vbCoachRows) {
  addCoach({
    name: r.coachLabel?.value || '',
    team: r.teamLabel?.value || '',
    sport: 'volleyball',
    nat: (r.natLabel?.value || '').replace('Kingdom of the ', ''),
    age: ageFromDob(r.dob?.value),
    form: '5-1 System',
    since: r.start?.value?.slice(0, 10) || '',
    until: '2027',
    img: r.img?.value ? commonsThumb(r.img.value) : '',
  });
}

// 7d. Wikidata ice hockey club coaches (European leagues SHL/Liiga/DEL/NL/KHL)
const hkCoachRows = await sparql(`SELECT ?teamLabel ?coachLabel ?start ?dob ?natLabel ?img WHERE {
  ?team wdt:P31/wdt:P279* wd:Q4498974 ; p:P286 ?st .
  ?st ps:P286 ?coach . ?st wikibase:rank ?rk . FILTER(?rk != wikibase:DeprecatedRank)
  FILTER NOT EXISTS { ?st pq:P582 ?end . FILTER(?end < NOW()) }
  OPTIONAL { ?st pq:P580 ?start }
  OPTIONAL { ?coach wdt:P569 ?dob }
  OPTIONAL { ?coach wdt:P27 ?nat }
  OPTIONAL { ?coach wdt:P18 ?img }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 120`);
for (const r of hkCoachRows) {
  addCoach({
    name: r.coachLabel?.value || '',
    team: r.teamLabel?.value || '',
    sport: 'hockey',
    nat: (r.natLabel?.value || '').replace('Kingdom of the ', ''),
    age: ageFromDob(r.dob?.value),
    form: '1-2-2 Forecheck',
    since: r.start?.value?.slice(0, 10) || '',
    until: '2027',
    img: r.img?.value ? commonsThumb(r.img.value) : '',
  });
}

// 7e. Wikidata tennis coaches (P286 on active tennis players)
const tnCoachRows = await sparql(`SELECT ?plLabel ?coachLabel ?start ?dob ?natLabel ?img WHERE {
  ?pl wdt:P106 wd:Q10833314 ; wdt:P569 ?pdob ; p:P286 ?st .
  FILTER(?pdob >= "1995-01-01T00:00:00Z"^^xsd:dateTime)
  ?st ps:P286 ?coach . ?st wikibase:rank ?rk . FILTER(?rk != wikibase:DeprecatedRank)
  FILTER NOT EXISTS { ?st pq:P582 ?end . FILTER(?end < NOW()) }
  OPTIONAL { ?st pq:P580 ?start }
  OPTIONAL { ?coach wdt:P569 ?dob }
  OPTIONAL { ?coach wdt:P27 ?nat }
  OPTIONAL { ?coach wdt:P18 ?img }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 100`);
for (const r of tnCoachRows) {
  addCoach({
    name: r.coachLabel?.value || '',
    team: (r.plLabel?.value || '') + ' Team',
    sport: 'tennis',
    nat: (r.natLabel?.value || '').replace('Kingdom of the ', ''),
    age: ageFromDob(r.dob?.value),
    form: 'Tour Coaching',
    since: r.start?.value?.slice(0, 10) || '',
    until: '2027',
    img: r.img?.value ? commonsThumb(r.img.value) : '',
  });
}

const byCoachSp = {};
for (const c of newCoaches) byCoachSp[c.sport] = (byCoachSp[c.sport] || 0) + 1;
console.log(`Fetched ${newCoaches.length} widened coaches:`, byCoachSp);

/* ==================== 8. WRITE public/db-expanded.json ==================== */
const payload = {
  built: new Date().toISOString().slice(0, 10),
  season: '26/27',
  counts: {
    soccerPatched: Object.keys(rpPatch).length,
    soccerNew: soccerNew.length,
    soccerTotal: RP.length + soccerNew.length,
    basketball: basketballPlayers.length,
    hockey: hockeyPlayers.length,
    tennis: tennisPlayers.length,
    volleyball: vbPlayers.length,
    coachesNew: newCoaches.length,
  },
  rpPatch,
  soccerNew,
  msNew: [...basketballPlayers, ...hockeyPlayers, ...tennisPlayers, ...vbPlayers],
  coachesNew: newCoaches,
};

const outPath = join(REPO, 'public/db-expanded.json');
writeFileSync(outPath, JSON.stringify(payload));
console.log(`Wrote ${outPath} (${(readFileSync(outPath).length / 1024).toFixed(1)} KB)`);
console.log('Summary counts:', JSON.stringify(payload.counts));
