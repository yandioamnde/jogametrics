/* Single source of truth for every live database the site talks to.
   Used by the server (as an allowlist) and injected into the page at build time. */

export const SPORTS = {
  soccer:     { name: 'Football',   espn: 'soccer' },
  basketball: { name: 'Basketball', espn: 'basketball' },
  hockey:     { name: 'Ice Hockey', espn: 'hockey' },
  tennis:     { name: 'Tennis',     espn: 'tennis' },
  volleyball: { name: 'Volleyball', espn: 'volleyball' },
};

/* src: 'espn'  -> ESPN public site API (matches, standings, teams, rosters, coaches,
                   line-ups, box scores, athlete profiles & season stats, headshots, logos)
   src: 'tsdb'  -> TheSportsDB open API (teams, squads, managers, badges, cut-out images,
                   latest results / fixtures) for leagues ESPN does not cover. */
export const LEAGUES = {
  soccer: [
    { id: 'eng.1',            name: 'Premier League',        country: 'England',     src: 'espn' },
    { id: 'esp.1',            name: 'LaLiga',                country: 'Spain',       src: 'espn' },
    { id: 'ita.1',            name: 'Serie A',               country: 'Italy',       src: 'espn' },
    { id: 'ger.1',            name: 'Bundesliga',            country: 'Germany',     src: 'espn' },
    { id: 'fra.1',            name: 'Ligue 1',               country: 'France',      src: 'espn' },
    { id: 'uefa.champions',   name: 'Champions League',      country: 'Europe',      src: 'espn' },
    { id: 'uefa.europa',      name: 'Europa League',         country: 'Europe',      src: 'espn' },
    { id: 'uefa.europa.conf', name: 'Conference League',     country: 'Europe',      src: 'espn' },
    { id: 'ned.1',            name: 'Eredivisie',            country: 'Netherlands', src: 'espn' },
    { id: 'por.1',            name: 'Primeira Liga',         country: 'Portugal',    src: 'espn' },
    { id: 'tur.1',            name: 'Süper Lig',             country: 'Türkiye',     src: 'espn' },
    { id: 'sco.1',            name: 'Scottish Premiership',  country: 'Scotland',    src: 'espn' },
    { id: 'eng.2',            name: 'Championship',          country: 'England',     src: 'espn' },
    { id: 'usa.1',            name: 'MLS',                   country: 'USA',         src: 'espn' },
    { id: 'bra.1',            name: 'Brasileirão',           country: 'Brazil',      src: 'espn' },
    { id: 'arg.1',            name: 'Liga Profesional',      country: 'Argentina',   src: 'espn' },
    { id: 'mex.1',            name: 'Liga MX',               country: 'Mexico',      src: 'espn' },
    { id: 'ksa.1',            name: 'Saudi Pro League',      country: 'Saudi Arabia',src: 'espn' },
    { id: 'eng.w.1',          name: "Women's Super League",  country: 'England',     src: 'espn' },
  ],
  basketball: [
    { id: 'nba',                       name: 'NBA',                  country: 'USA', src: 'espn' },
    { id: 'wnba',                      name: 'WNBA',                 country: 'USA', src: 'espn' },
    { id: 'mens-college-basketball',   name: "NCAA Men's",           country: 'USA', src: 'espn' },
    { id: 'womens-college-basketball', name: "NCAA Women's",         country: 'USA', src: 'espn' },
  ],
  hockey: [
    { id: 'nhl',                 name: 'NHL',                   country: 'USA / Canada', src: 'espn' },
    { id: 'mens-college-hockey', name: "NCAA Men's Hockey",     country: 'USA',          src: 'espn' },
    { id: 'tsdb-4419',           name: 'Swedish Hockey League', country: 'Sweden',       src: 'tsdb', tsdb: { id: '4419', name: 'Swedish Hockey League' } },
  ],
  tennis: [
    { id: 'atp', name: 'ATP Tour', country: 'World', src: 'espn' },
    { id: 'wta', name: 'WTA Tour', country: 'World', src: 'espn' },
  ],
  volleyball: [
    { id: 'tsdb-4544',                 name: 'SuperLega (Italy)',       country: 'Italy', src: 'tsdb', tsdb: { id: '4544', name: 'Italian Volleyball League' } },
    { id: 'womens-college-volleyball', name: "NCAA Women's Volleyball", country: 'USA',   src: 'espn' },
    { id: 'mens-college-volleyball',   name: "NCAA Men's Volleyball",   country: 'USA',   src: 'espn' },
  ],
};

export const SOURCES = [
  { id: 'espn', name: 'ESPN public site API', url: 'https://www.espn.com', covers: 'Fixtures, live scores, results, standings, teams, rosters, coaches, line-ups & formations, box scores, key events, athlete bios & season stats, headshots, crests (football, basketball, hockey, tennis, NCAA volleyball)' },
  { id: 'tsdb', name: 'TheSportsDB (open tier)', url: 'https://www.thesportsdb.com', covers: 'Pro volleyball & SHL teams, squads, managers, badges, player cut-outs and recent results' },
  { id: 'embedded', name: 'Jogametrics embedded dataset', url: '#home', covers: '2,204 fixtures, 8,734 historical results, 500 Transfermarkt players, 61 coaches, 403 crests (offline-safe)' },
];

export const leagueOf = (sport, id) => (LEAGUES[sport] || []).find(l => l.id === id) || null;
