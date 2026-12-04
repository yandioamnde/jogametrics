// Collect real background for every listed head coach and write public/coach-details.json.
// Facts come from Wikidata (CC0); the short biography is the lead of the English Wikipedia article
// (CC BY-SA 4.0, attributed and linked on the page). Nothing is guessed: a field is left out when
// the sources do not state it.
//   node scripts/update-coach-details.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { lead } from '../lib/wikilead.mjs';

const UA = { 'User-Agent': 'JogametricsBuild/1.0 (sports analytics coach refresh)', Accept: 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* one request at a time, with a pause, and a long wait whenever the source asks us to slow down */
async function api(base, params) {
  const url = base + '?' + new URLSearchParams({ format: 'json', ...params });
  for (let i = 0; i < 6; i++) {
    let wait = 3000 * (i + 1);
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) });
      if (r.ok) return await r.json();
      if (r.status === 429) wait = Math.min(120, Number(r.headers.get('retry-after')) || 20 * (i + 1)) * 1000;
      console.log('  http', r.status, 'waiting', wait / 1000, 's');
    } catch (e) { console.log('  ', e.message); }
    await sleep(wait);
  }
  throw new Error('source not reachable: ' + base);
}
const wd = p => api('https://www.wikidata.org/w/api.php', p);
const wp = p => api('https://en.wikipedia.org/w/api.php', p);
const fold = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const clean = (s, n = 90) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, (i + 1) * n));

/* 1. the coaches the site lists */
const src = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const a = src('02d-coaches.js'), b = src('02g-coaches-live.js');
const embedded = JSON.parse(a.slice(a.indexOf('['), a.indexOf('}];') + 2));
const live = JSON.parse(b.slice(b.indexOf('items:') + 6, b.indexOf('};\n')));
const people = new Map();
for (const c of [...embedded, ...live]) {
  const key = c.sport + '|' + fold(c.name);
  const p = people.get(key) || { key, name: c.name, sport: c.sport, wd: '' };
  if (c.wd) p.wd = c.wd;
  people.set(key, p);
}
console.log(people.size, 'coaches listed');

/* 2. find the Wikidata item for coaches that have none yet: exact name, a human, and the right sport.
   One query for all of them; a name that matches no or several suitable people is left alone. */
const SPORT_WORD = { soccer: /football|soccer/i, basketball: /basketball/i, hockey: /hockey/i, tennis: /tennis/i, volleyball: /volleyball/i };
const missing = [...people.values()].filter(p => !p.wd);
if (missing.length) {
  const names = [...new Set(missing.map(p => p.name))].flatMap(n => [JSON.stringify(n) + '@en', JSON.stringify(n) + '@mul']);
  const q = `SELECT DISTINCT ?name ?p ?desc WHERE { VALUES ?name { ${names.join(' ')} } { ?p rdfs:label ?name } UNION { ?p skos:altLabel ?name } ?p wdt:P31 wd:Q5 ; schema:description ?desc FILTER(LANG(?desc) = "en") }`;
  const rows = (await api('https://query.wikidata.org/sparql', { query: q })).results.bindings;
  for (const p of missing) {
    const hits = [...new Set(rows.filter(r => fold(r.name.value) === fold(p.name) && SPORT_WORD[p.sport].test(r.desc.value)).map(r => r.p.value.split('/').pop()))];
    if (hits.length === 1) p.wd = hits[0]; else console.log('  no single safe match:', p.name, '(' + p.sport + ',', hits.length, 'candidates)');
  }
}

/* 3. claims and article titles */
const found = [...people.values()].filter(p => p.wd);
const entity = {};
for (const group of chunks([...new Set(found.map(p => p.wd))], 40)) {
  Object.assign(entity, (await wd({ action: 'wbgetentities', ids: group.join('|'), props: 'claims|sitelinks', sitefilter: 'enwiki' })).entities || {});
}
const good = (claims, id) => (claims[id] || []).filter(c => c.rank !== 'deprecated' && c.mainsnak?.datavalue);
const val = snak => snak?.datavalue?.value;
const qid = c => val(c.mainsnak)?.id;
const date = snak => { const v = val(snak); if (!v?.time) return ''; const t = v.time.replace(/^[+]/, ''); return v.precision >= 11 ? t.slice(0, 10) : v.precision === 10 ? t.slice(0, 7) : t.slice(0, 4); };
const qual = (c, id) => c.qualifiers?.[id]?.[0];
const amount = snak => { const v = val(snak); return v?.amount != null ? Math.round(Number(v.amount)) : null; };

const wanted = new Set();
for (const p of found) {
  const cl = entity[p.wd]?.claims || {};
  if (!good(cl, 'P31').some(c => qid(c) === 'Q5')) { p.wd = ''; continue; } // people only
  for (const prop of ['P19', 'P27', 'P413', 'P1412', 'P54', 'P6087', 'P166']) for (const c of good(cl, prop)) if (qid(c)) wanted.add(qid(c));
}
const label = {};
for (const group of chunks([...wanted], 50)) {
  const d = await wd({ action: 'wbgetentities', ids: group.join('|'), props: 'labels', languages: 'en|mul' });
  for (const [id, e] of Object.entries(d.entities || {})) label[id] = clean(e.labels?.en?.value || e.labels?.mul?.value || '');
}

/* 4. biographies */
const titles = found.filter(p => p.wd && entity[p.wd]?.sitelinks?.enwiki).map(p => entity[p.wd].sitelinks.enwiki.title);
const bio = {};
for (const group of chunks(titles, 20)) {
  const d = await wp({ action: 'query', prop: 'extracts', exintro: '1', explaintext: '1', exlimit: '20', titles: group.join('|') });
  for (const page of Object.values(d.query?.pages || {})) if (page.extract) bio[page.title] = lead(page.extract);
}

/* 5. assemble */
const spells = (cl, prop) => good(cl, prop).map(c => {
  const s = { team: label[qid(c)] || '', from: date(qual(c, 'P580')), to: date(qual(c, 'P582')) };
  if (prop === 'P54') { const ap = amount(qual(c, 'P1350')), gl = amount(qual(c, 'P1351')); if (ap != null) s.apps = ap; if (gl != null) s.goals = gl; }
  return s;
}).filter(s => s.team).sort((x, y) => (x.from || '9999').localeCompare(y.from || '9999')).slice(0, 40);
const out = {};
for (const p of found) {
  if (!p.wd) continue;
  const cl = entity[p.wd]?.claims || {};
  const names = prop => [...new Set(good(cl, prop).map(c => label[qid(c)]).filter(Boolean))].slice(0, 6);
  const awards = new Map();
  for (const c of good(cl, 'P166')) { const n = label[qid(c)]; if (!n) continue; const y = date(qual(c, 'P585')).slice(0, 4); const row = awards.get(n) || { name: n, years: [] }; if (y && !row.years.includes(y)) row.years.push(y); awards.set(n, row); }
  const h = good(cl, 'P2048')[0] && val(good(cl, 'P2048')[0].mainsnak);
  let height = h ? Number(h.amount) : 0; if (height && height < 3) height *= 100; // metres -> cm
  const title = entity[p.wd]?.sitelinks?.enwiki?.title || '';
  const d = {
    wd: p.wd, wiki: title, bio: bio[title] || '',
    born: date(good(cl, 'P569')[0]?.mainsnak), birthplace: names('P19')[0] || '', citizenship: names('P27'),
    height: height >= 140 && height <= 230 ? Math.round(height) : '', position: names('P413'), languages: names('P1412'),
    managerial: spells(cl, 'P6087'), playing: spells(cl, 'P54'),
    awards: [...awards.values()].map(r => ({ name: r.name, years: r.years.sort() })).sort((x, y) => (y.years.at(-1) || '').localeCompare(x.years.at(-1) || '')).slice(0, 40),
  };
  out[p.key] = Object.fromEntries(Object.entries(d).filter(([, v]) => (Array.isArray(v) ? v.length : v !== '')));
}

const stamp = new Date().toISOString().slice(0, 10);
writeFileSync(new URL('../public/coach-details.json', import.meta.url), JSON.stringify({ updated: stamp, coaches: out }));
const count = f => Object.values(out).filter(f).length;
console.log(`Wrote public/coach-details.json: ${Object.keys(out).length} coaches; biography ${count(d => d.bio)}, born ${count(d => d.born)}, coaching career ${count(d => d.managerial)}, playing career ${count(d => d.playing)}, honours ${count(d => d.awards)}.`);
