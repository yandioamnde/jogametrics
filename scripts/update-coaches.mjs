// Refresh current head coaches from Wikidata (property P286 "head coach", no end date).
// Covers every football club in the embedded fixtures plus all NBA and NHL teams (ESPN team lists).
// Writes src/02g-coaches-live.js, which the page merges over the embedded coach list.
//   node scripts/update-coaches.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { BY_ITEM, CHECKED } from './coaches-checked.mjs';

const UA = { 'User-Agent': 'JogametricsBuild/1.0 (sports analytics coach refresh)', Accept: 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WD = 'https://www.wikidata.org/w/api.php';
async function wd(params) {
  const u = WD + '?' + new URLSearchParams({ format: 'json', ...params });
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(15000) }); if (r.ok) return r.json(); } catch {}
    await sleep(800 * (i + 1));
  }
  return {};
}

/* nicknames used in the fixture data -> Wikipedia-style names */
const ALIAS = {
  'Man Utd': 'Manchester United F.C.', 'Man City': 'Manchester City F.C.', 'Spurs': 'Tottenham Hotspur F.C.', "Nott'm Forest": 'Nottingham Forest F.C.',
  'Newcastle': 'Newcastle United F.C.', 'Brighton': 'Brighton & Hove Albion F.C.', 'Hull': 'Hull City A.F.C.', 'Coventry': 'Coventry City F.C.',
  'Ipswich': 'Ipswich Town F.C.', 'Leeds': 'Leeds United F.C.', 'Wolves': 'Wolverhampton Wanderers F.C.', 'West Ham': 'West Ham United F.C.',
  'Bournemouth': 'AFC Bournemouth', 'Celta': 'RC Celta de Vigo', 'Milan': 'AC Milan', 'Internazionale': 'Inter Milan', 'Roma': 'AS Roma',
  'Napoli': 'SSC Napoli', 'R. Racing Club': 'Racing de Santander', 'RC Deportivo': 'Deportivo de La Coruña', 'Lazio': 'SS Lazio',
  'Sunderland': 'Sunderland A.F.C.', 'Everton': 'Everton F.C.', 'Fulham': 'Fulham F.C.', 'Chelsea': 'Chelsea F.C.', 'Liverpool': 'Liverpool F.C.',
  'Arsenal': 'Arsenal F.C.', 'Brentford': 'Brentford F.C.', 'Crystal Palace': 'Crystal Palace F.C.', 'Aston Villa': 'Aston Villa F.C.',
  'Juventus': 'Juventus FC', 'Atalanta': 'Atalanta BC', 'Torino': 'Torino FC', 'Bologna': 'Bologna FC 1909', 'Fiorentina': 'ACF Fiorentina',
  'Genoa': 'Genoa CFC', 'Parma': 'Parma Calcio 1913', 'Como': 'Como 1907', 'Lecce': 'US Lecce', 'Udinese': 'Udinese Calcio', 'Cagliari': 'Cagliari Calcio',
};
const KIND = {
  soccer: { ok: /(association )?football (club|team)|soccer (club|team)/i, bad: /women|youth|reserve|under-?\d|\bU-?\d|season|futsal|basketball|national/i },
  basketball: { ok: /basketball (team|club|franchise)/i, bad: /women|season|g league|college/i },
  hockey: { ok: /ice hockey (team|club|franchise)/i, bad: /women|season|junior|college/i },
};

async function findTeam(name, sport) {
  const qs = [ALIAS[name], name, name + ' F.C.', name + ' FC'].filter(Boolean);
  for (const q of [...new Set(qs)]) {
    const d = await wd({ action: 'wbsearchentities', search: q, language: 'en', type: 'item', limit: '7' });
    const hit = (d.search || []).find(s => KIND[sport].ok.test(s.description || '') && !KIND[sport].bad.test(s.description || ''));
    if (hit) return hit.id;
    await sleep(120);
  }
  return null;
}
const time = v => v && v.datavalue && v.datavalue.value && v.datavalue.value.time ? v.datavalue.value.time.replace(/^\+/, '').slice(0, 10) : null;
function currentCoach(claims) {
  const now = new Date().toISOString().slice(0, 10);
  const c = (claims.P286 || []).filter(x => x.mainsnak && x.mainsnak.datavalue && x.rank !== 'deprecated').map(x => ({
    id: x.mainsnak.datavalue.value.id, rank: x.rank,
    start: time((x.qualifiers && x.qualifiers.P580 || [])[0]), end: time((x.qualifiers && x.qualifiers.P582 || [])[0]),
  })).filter(x => !x.end || x.end > now);
  c.sort((a, b) => (b.rank === 'preferred') - (a.rank === 'preferred') || String(b.start || '').localeCompare(String(a.start || '')));
  return c[0] || null;
}
async function entities(ids, props) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) {
    const d = await wd({ action: 'wbgetentities', ids: ids.slice(i, i + 50).join('|'), props, languages: 'en|mul' });
    Object.assign(out, d.entities || {});
    await sleep(150);
  }
  return out;
}
function commonsThumb(file) {
  const f = file.replace(/ /g, '_'); const h = createHash('md5').update(f).digest('hex');
  const ext = /\.(svg|tif?f)$/i.test(f) ? '.png' : '';
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(f)}/330px-${encodeURIComponent(f)}${ext}`;
}

/* 1. team list */
const html = readFileSync(new URL('../legacy/Jogametrics.built.html', import.meta.url), 'utf8');
const FX = JSON.parse(html.match(/id="fxdata">([\s\S]*?)<\/script>/)[1]);
const teams = FX.teams.map(t => ({ name: t, sport: 'soccer' }));
for (const [sport, lg] of [['basketball', 'nba'], ['hockey', 'nhl']]) {
  const d = await (await fetch(`https://site.api.espn.com/apis/site/v2/sports/${sport}/${lg}/teams`)).json();
  (d.sports[0].leagues[0].teams || []).forEach(({ team }) => teams.push({ name: team.displayName, sport }));
}
console.log(`Querying Wikidata for ${teams.length} teams…`);

/* 2. one SPARQL query per batch: match each team by its exact English label or alias,
   keep only teams of the right sport, and read the head coach (P286) with no past end date */
const SPORT_Q={soccer:'Q2736',basketball:'Q5372',hockey:'Q41466'};
async function sparql(q){for(let i=0;i<4;i++){try{const r=await fetch('https://query.wikidata.org/sparql?'+new URLSearchParams({query:q,format:'json'}),{headers:{...UA,Accept:'application/sparql-results+json'},signal:AbortSignal.timeout(60000)});if(r.ok)return (await r.json()).results.bindings;console.log('  sparql',r.status)}catch(e){console.log('  sparql',e.message)}await sleep(4000*(i+1))}return[]}
const lit=x=>JSON.stringify(x)+'@en';
const byName=new Map();teams.forEach(t=>{[t.name,ALIAS[t.name]].filter(Boolean).forEach(n=>byName.set(n,t))});
const names=[...byName.keys()];const rows=[];
for(let i=0;i<names.length;i+=60){
  const q=`SELECT ?name ?club ?sport ?coach ?coachLabel ?start ?img ?dob ?natLabel WHERE {
    VALUES ?name { ${names.slice(i,i+60).map(lit).join(' ')} }
    { ?club rdfs:label ?name } UNION { ?club skos:altLabel ?name }
    ?club p:P286 ?st . ?st ps:P286 ?coach . ?st wikibase:rank ?rk . FILTER(?rk != wikibase:DeprecatedRank)
    FILTER NOT EXISTS { ?st pq:P582 ?end . FILTER(?end < NOW()) }
    OPTIONAL { ?club wdt:P641 ?sport } OPTIONAL { ?st pq:P580 ?start }
    OPTIONAL { ?coach wdt:P18 ?img } OPTIONAL { ?coach wdt:P569 ?dob } OPTIONAL { ?coach wdt:P27 ?nat }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`;
  const r=await sparql(q);rows.push(...r);console.log(`  batch ${i/60+1}: ${r.length} rows`);await sleep(1500);
}
const best=new Map();
for(const r of rows){const t=byName.get(r.name.value);if(!t)continue;
  const sp=r.sport&&r.sport.value.split('/').pop();if(sp&&sp!==SPORT_Q[t.sport])continue;
  const cand={coach:r.coach.value.split('/').pop(),label:r.coachLabel&&r.coachLabel.value,start:r.start?r.start.value.slice(0,10):'',img:r.img?decodeURIComponent(r.img.value.split('/').pop()):'',dob:r.dob?r.dob.value.slice(0,10):'',nat:r.natLabel?r.natLabel.value:'',exact:r.name.value===t.name||r.name.value===ALIAS[t.name]};
  const k=t.name,cur=best.get(k);
  if(!cur||String(cand.start)>String(cur.start))best.set(k,cand);
}
/* the label service sometimes answers with the bare item id; fetch those names directly */
const unnamed=[...best.values()].filter(c=>!c.label||/^Q\d+$/.test(c.label));
if(unnamed.length){
  const ent=await entities([...new Set(unnamed.map(c=>c.coach))],'labels');
  unnamed.forEach(c=>{const e=ent[c.coach];c.label=e&&e.labels&&e.labels.en?e.labels.en.value:''});
}
for(const [k,c] of best)if(!c.label||/^Q\d+$/.test(c.label))best.delete(k);
const found=teams.filter(t=>best.has(t.name));
/* 3. output */
const country = n => (n === 'Kingdom of the Netherlands' ? 'Netherlands' : n === 'Kingdom of Denmark' ? 'Denmark' : n);
const items = found.map(t => { const c = best.get(t.name);
  return { team: t.name, sport: t.sport, name: c.label, nat: country(c.nat), dob: c.dob, since: c.start, img: c.img ? commonsThumb(c.img) : '', wd: c.coach };
});

/* 4. listings in coaches-checked.mjs: teams read from their own item, then hand-checked appointments.
   Both replace whatever the name search found for the same team. */
const nameOf = e => (e && e.labels && (e.labels.en || e.labels.mul) || {}).value || '';
const claim = (e, p) => { const c = ((e && e.claims || {})[p] || []).filter(x => x.rank !== 'deprecated' && x.mainsnak.datavalue); return (c.find(x => x.rank === 'preferred') || c[0] || {}).mainsnak; };
const teamItems = await entities(BY_ITEM.map(x => x.item), 'claims');
const current = BY_ITEM.map(x => ({ ...x, c: currentCoach((teamItems[x.item] || {}).claims || {}) }));
const persons = await entities([...new Set([...current.filter(x => x.c).map(x => x.c.id), ...CHECKED.map(x => x.wd)])], 'labels|claims');
const countries = await entities([...new Set(current.map(x => x.c && claim(persons[x.c.id], 'P27')).filter(Boolean).map(s => s.datavalue.value.id))], 'labels');
const facts = id => { const e = persons[id], dob = claim(e, 'P569'), img = claim(e, 'P18');
  return { dob: dob ? time(dob) || '' : '', img: img ? commonsThumb(img.datavalue.value) : '' }; };
const put = row => { const i = items.findIndex(x => x.sport === row.sport && x.team === row.team); if (i >= 0) items[i] = row; else items.push(row); };
for (const x of current) {
  const name = x.c && nameOf(persons[x.c.id]);
  if (!name) { console.log('  no current coach on Wikidata item for', x.team); continue; }
  const nat = claim(persons[x.c.id], 'P27');
  put({ team: x.team, sport: x.sport, name, nat: nat ? country(nameOf(countries[nat.datavalue.value.id])) : '', ...facts(x.c.id), since: x.c.start && !x.c.start.includes('-00') ? x.c.start : '', wd: x.c.id });
}
for (const x of CHECKED) put({ team: x.team, sport: x.sport, name: x.name, nat: x.nat, ...facts(x.wd), since: x.since, until: x.until, wd: x.wd, checked: x.checked, source: x.source });

const stamp = new Date().toISOString().slice(0, 10);
const js = `/* Current head coaches — generated ${stamp} by scripts/update-coaches.mjs from Wikidata (P286, no end date).
   ${items.length} listings resolved; scripts/coaches-checked.mjs adds national sides and hand-checked appointments. Merged over the embedded coach list at load. */
const COACH_LIVE={updated:${JSON.stringify(stamp)},items:${JSON.stringify(items)}};
(function(){const now=new Date('${stamp}');
  COACH_LIVE.items.forEach(x=>{
    const age=x.dob?Math.floor((now-new Date(x.dob))/31557600000):null;
    const key=cn(x.team),old=COACH_BY_TEAM[key]||COACH_BY_TEAM[fold(x.team)];
    if(old&&old.sport===x.sport&&fold(old.name)===fold(x.name)){if(!old.img&&x.img)old.img=x.img;if(x.since&&!old.since)old.since=x.since;old.verified=x.checked||COACH_LIVE.updated;return}
    const c={name:x.name,team:old?old.team:x.team,nat:x.nat||'',age:age||'',form:'',since:x.since||'',until:x.until||'',sport:x.sport,img:x.img||'',verified:x.checked||COACH_LIVE.updated,source:x.source||'',replaced:old?old.name:''};
    if(old){const i=COACH_LIST.indexOf(old);if(i>=0)COACH_LIST[i]=c}else COACH_LIST.push(c);
    COACH_BY_TEAM[key]=c;COACH_BY_TEAM[fold(x.team)]=c;COACH_BY_TEAM[fold(c.team)]=c;
  });
})();
`;
writeFileSync(new URL('../src/02g-coaches-live.js', import.meta.url), js);
console.log(`Wrote src/02g-coaches-live.js: ${items.length} coaches (${teams.length} teams searched by name).`);
console.log(items.slice(0, 12).map(x => `${x.team} → ${x.name}`).join('\n'));
