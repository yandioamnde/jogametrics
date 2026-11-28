// Health-check every league in the catalog against its upstream database.
// Usage: node scripts/check-sources.mjs
import { LEAGUES, SPORTS } from '../lib/catalog.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
for (const [sport, list] of Object.entries(LEAGUES)) {
  for (const l of list) {
    let url;
    if (l.src === 'espn') url = `https://site.api.espn.com/apis/site/v2/sports/${SPORTS[sport].espn}/${l.id}/scoreboard`;
    else url = `https://www.thesportsdb.com/api/v1/json/123/search_all_teams.php?l=${encodeURIComponent(l.tsdb.name)}`;
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
      const j = r.ok ? await r.json() : null;
      const n = j ? (j.events ? j.events.length : (j.teams || []).length) : 0;
      const ok = r.ok && (l.src === 'espn' ? !!j.leagues : n > 0);
      if (!ok) bad++;
      console.log(`${ok ? 'OK ' : 'BAD'} ${sport.padEnd(10)} ${l.id.padEnd(26)} ${r.status} items=${n}`);
    } catch (e) { bad++; console.log(`ERR ${sport} ${l.id} ${e.message}`); }
    if (l.src === 'tsdb') await sleep(2500);
  }
}
process.exitCode = bad ? 1 : 0;
