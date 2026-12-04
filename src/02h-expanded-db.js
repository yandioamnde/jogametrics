/* =====================================================================
   Expanded live player & coach database loader (public/db-expanded.json).
   Merges 2026-27 season stats (matched to current date) into the 500
   embedded football players, adds 1,200+ top-flight footballers, 250+
   players in each of Basketball, Ice Hockey, Tennis and Volleyball, and
   380+ widened coaches across all 5 sports.
   ===================================================================== */
const DB_EXP = { ready: false, built: '', counts: null };

function dbEnsureIdx(arr, val) {
  let i = arr.indexOf(val);
  if (i < 0) { i = arr.length; arr.push(val); }
  return i;
}

function dbApplyExpanded(data) {
  if (!data || DB_EXP.ready) return;
  DB_EXP.ready = true;
  DB_EXP.built = data.built || '';
  DB_EXP.counts = data.counts || null;

  /* 1. Patch live 2026-27 season statistics onto existing 500 RP football players */
  if (typeof PS !== 'undefined' && PS && Array.isArray(PS.seasons) && data.rpPatch) {
    const sIdx = dbEnsureIdx(PS.seasons, data.season || '26/27');
    for (const [pid, patch] of Object.entries(data.rpPatch)) {
      const p = typeof PLI !== 'undefined' ? PLI[+pid] : null;
      if (!p || !Array.isArray(patch.rows) || !patch.rows.length) continue;
      p.espnId = patch.espnId || p.espnId;
      p.lg = patch.lg || p.lg;
      if (!p.d) p.d = { st: [], tr: [], inj: [], nat: null };
      const kept = (p.d.st || []).filter(r => r[0] !== sIdx);
      const fresh = patch.rows.map(r => [
        sIdx,
        dbEnsureIdx(PS.comps, r[0]),
        dbEnsureIdx(PS.teams, r[1]),
        r[2] || 0, r[3] || 0, r[4] || 0, 0,
        r[5] || 0, r[6] || 0, r[7] || 0, r[8] || 0,
      ]);
      p.d.st = [...fresh, ...kept];
      p._ss = null;
    }
  }

  /* 2. Add 1,200+ additional top-flight football players into RP & PLI */
  if (typeof RP !== 'undefined' && Array.isArray(RP) && typeof PS !== 'undefined' && PS && Array.isArray(data.soccerNew)) {
    const sIdx = dbEnsureIdx(PS.seasons, data.season || '26/27');
    const seenIds = new Set(RP.map(p => p.id));
    for (const x of data.soccerNew) {
      if (!x || !x.id || seenIds.has(x.id)) continue;
      seenIds.add(x.id);
      const st = (x.rows || []).map(r => [
        sIdx,
        dbEnsureIdx(PS.comps, r[0]),
        dbEnsureIdx(PS.teams, r[1]),
        r[2] || 0, r[3] || 0, r[4] || 0, 0,
        r[5] || 0, r[6] || 0, r[7] || 0, r[8] || 0,
      ]);
      const p = {
        i: RP.length,
        sport: 'soccer',
        id: x.id,
        espnId: x.espnId || '',
        n: x.n,
        team: x.team,
        tk: typeof cn === 'function' ? cn(x.team) : x.team,
        lg: x.lg || '',
        pos: x.pos || 'CM',
        posFull: x.posFull || 'Midfielder',
        age: x.age || 24,
        nat: x.nat || '',
        foot: 'right',
        h: x.h || 180,
        contract: '2027',
        val: null,
        asOf: data.built || '2026-12-05',
        ch: null,
        hist: [],
        live: true,
        d: { st, tr: [], inj: [], nat: null },
      };
      RP.push(p);
      if (typeof PLI !== 'undefined') PLI[p.id] = p;
      if (x.img && typeof PLAYER_PHOTOS !== 'undefined' && !PLAYER_PHOTOS[p.id]) PLAYER_PHOTOS[p.id] = x.img;
      if (x.num && typeof PLAYER_NUMS !== 'undefined' && !PLAYER_NUMS[p.id]) PLAYER_NUMS[p.id] = x.num;
    }
  }

  /* 3. Merge 250+ players in each of Basketball, Ice Hockey, Tennis and Volleyball */
  if (typeof MS_PLAYERS !== 'undefined' && Array.isArray(MS_PLAYERS) && Array.isArray(data.msNew)) {
    const byKey = new Map();
    MS_PLAYERS.forEach(p => byKey.set(p.sport + '|' + fold(p.n), p));
    for (const np of data.msNew) {
      if (!np || !np.n || !np.sport) continue;
      const k = np.sport + '|' + fold(np.n);
      const existing = byKey.get(k);
      if (existing) {
        /* update existing star in-place with real Dec 2026 stats while keeping its original id */
        existing.team = np.team || existing.team;
        existing.pos = np.pos || existing.pos;
        if (np.age) existing.age = np.age;
        if (np.h) existing.h = np.h;
        if (np.nat && !existing.nat) existing.nat = np.nat;
        existing.s1 = np.s1; existing.s2 = np.s2; existing.s3 = np.s3;
        existing.gp = np.gp || existing.gp;
        existing.ovr = np.ovr || existing.ovr;
        existing.espnId = np.espnId || existing.espnId;
        existing.lg = np.lg || existing.lg;
        existing.live = true;
        if (np.img && !existing.img) existing.img = np.img;
        if (typeof MS_BY_ID !== 'undefined') MS_BY_ID[np.id] = existing;
      } else {
        const rec = Object.assign({ live: true }, np);
        MS_PLAYERS.push(rec);
        byKey.set(k, rec);
        if (typeof MS_BY_ID !== 'undefined') MS_BY_ID[rec.id] = rec;
      }
    }
  }

  /* 4. Merge widened coaches across all 5 sports (never overwrite hand-checked entries) */
  if (typeof COACH_LIST !== 'undefined' && Array.isArray(COACH_LIST) && Array.isArray(data.coachesNew)) {
    const byTeam = new Map();
    COACH_LIST.forEach(c => byTeam.set(c.sport + '|' + fold(c.team), c));
    for (const c of data.coachesNew) {
      if (!c || !c.name || !c.team) continue;
      const k = c.sport + '|' + fold(c.team);
      const old = byTeam.get(k);
      if (old) {
        if (old.checked) continue;
        if (c.sport === 'basketball' || c.sport === 'hockey') {
          old.name = c.name;
          if (c.img && !old.img) old.img = c.img;
        }
      } else {
        const rec = Object.assign({ age: c.age || 0, form: c.form || '', since: c.since || '', until: c.until || '2027', nat: c.nat || '', img: c.img || '' }, c);
        COACH_LIST.push(rec);
        byTeam.set(k, rec);
        if (typeof COACH_BY_TEAM !== 'undefined') {
          COACH_BY_TEAM[cn(rec.team)] = rec;
          COACH_BY_TEAM[fold(rec.team)] = rec;
        }
      }
    }
  }

  /* Re-render current view if visitor is not typing or watching a video */
  const a = document.activeElement;
  const busy = (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !!document.querySelector('video');
  if (!busy && typeof render === 'function') {
    try { render(); } catch {}
  }
}

/* Boot-time fetch of expanded live database */
if (typeof fetch === 'function' && typeof location !== 'undefined' && /^https?:/.test(location.protocol)) {
  fetch('/db-expanded.json', { headers: { Accept: 'application/json' } })
    .then(r => (r.ok ? r.json() : null))
    .then(d => { if (d) dbApplyExpanded(d); })
    .catch(() => {});
}
