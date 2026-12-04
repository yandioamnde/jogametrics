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
    /* Top-flight European leagues */
    { id: 'eng.1',                 name: 'Premier League',          country: 'England',        src: 'espn' },
    { id: 'esp.1',                 name: 'LaLiga',                  country: 'Spain',          src: 'espn' },
    { id: 'ita.1',                 name: 'Serie A',                 country: 'Italy',          src: 'espn' },
    { id: 'ger.1',                 name: 'Bundesliga',              country: 'Germany',        src: 'espn' },
    { id: 'fra.1',                 name: 'Ligue 1',                 country: 'France',         src: 'espn' },
    { id: 'ned.1',                 name: 'Eredivisie',              country: 'Netherlands',    src: 'espn' },
    { id: 'por.1',                 name: 'Primeira Liga',           country: 'Portugal',       src: 'espn' },
    { id: 'bel.1',                 name: 'Belgian Pro League',      country: 'Belgium',        src: 'espn' },
    { id: 'tur.1',                 name: 'Süper Lig',               country: 'Türkiye',        src: 'espn' },
    { id: 'sco.1',                 name: 'Scottish Premiership',    country: 'Scotland',       src: 'espn' },
    { id: 'aut.1',                 name: 'Austrian Bundesliga',     country: 'Austria',        src: 'espn' },
    { id: 'sui.1',                 name: 'Swiss Super League',      country: 'Switzerland',    src: 'espn' },
    { id: 'gre.1',                 name: 'Greek Super League',      country: 'Greece',         src: 'espn' },
    { id: 'den.1',                 name: 'Danish Superliga',        country: 'Denmark',        src: 'espn' },
    { id: 'nor.1',                 name: 'Eliteserien',             country: 'Norway',         src: 'espn' },
    { id: 'swe.1',                 name: 'Allsvenskan',             country: 'Sweden',         src: 'espn' },
    { id: 'rus.1',                 name: 'Russian Premier League',  country: 'Russia',         src: 'espn' },
    { id: 'rou.1',                 name: 'Romanian Liga 1',         country: 'Romania',        src: 'espn' },
    { id: 'isr.1',                 name: 'Israeli Premier League',  country: 'Israel',         src: 'espn' },
    /* UEFA & International */
    { id: 'uefa.champions',        name: 'Champions League',        country: 'Europe',         src: 'espn' },
    { id: 'uefa.europa',           name: 'Europa League',           country: 'Europe',         src: 'espn' },
    { id: 'uefa.europa.conf',      name: 'Conference League',       country: 'Europe',         src: 'espn' },
    { id: 'uefa.nations',          name: 'UEFA Nations League',     country: 'Europe',         src: 'espn' },
    { id: 'fifa.world',            name: 'FIFA World Cup',          country: 'World',          src: 'espn' },
    /* Americas */
    { id: 'usa.1',                 name: 'MLS',                     country: 'USA / Canada',   src: 'espn' },
    { id: 'mex.1',                 name: 'Liga MX',                 country: 'Mexico',         src: 'espn' },
    { id: 'bra.1',                 name: 'Brasileirão',             country: 'Brazil',         src: 'espn' },
    { id: 'arg.1',                 name: 'Liga Profesional',        country: 'Argentina',      src: 'espn' },
    { id: 'col.1',                 name: 'Categoría Primera A',     country: 'Colombia',       src: 'espn' },
    { id: 'chi.1',                 name: 'Campeonato Nacional',     country: 'Chile',          src: 'espn' },
    { id: 'uru.1',                 name: 'Liga AUF Uruguaya',       country: 'Uruguay',        src: 'espn' },
    { id: 'ecu.1',                 name: 'LigaPro Ecuador',         country: 'Ecuador',        src: 'espn' },
    { id: 'per.1',                 name: 'Liga 1 Peru',             country: 'Peru',           src: 'espn' },
    { id: 'conmebol.libertadores', name: 'Copa Libertadores',       country: 'South America',  src: 'espn' },
    { id: 'conmebol.sudamericana', name: 'Copa Sudamericana',       country: 'South America',  src: 'espn' },
    { id: 'concacaf.champions',    name: 'Concacaf Champions Cup',  country: 'North America',  src: 'espn' },
    /* Asia, Middle East, Oceania & Africa */
    { id: 'ksa.1',                 name: 'Saudi Pro League',        country: 'Saudi Arabia',   src: 'espn' },
    { id: 'jpn.1',                 name: 'J1 League',               country: 'Japan',          src: 'espn' },
    { id: 'aus.1',                 name: 'A-League Men',            country: 'Australia',      src: 'espn' },
    { id: 'chn.1',                 name: 'Chinese Super League',    country: 'China',          src: 'espn' },
    { id: 'ind.1',                 name: 'Indian Super League',     country: 'India',          src: 'espn' },
    { id: 'rsa.1',                 name: 'South African Premiership', country: 'South Africa', src: 'espn' },
    { id: 'afc.champions',         name: 'AFC Champions League',    country: 'Asia',           src: 'espn' },
    /* Women's top flight & major cups / 2nd tiers */
    { id: 'eng.w.1',               name: "Women's Super League",    country: 'England',        src: 'espn' },
    { id: 'usa.nwsl',              name: 'NWSL',                    country: 'USA',            src: 'espn' },
    { id: 'eng.2',                 name: 'Championship',            country: 'England',        src: 'espn' },
    { id: 'eng.fa',                name: 'FA Cup',                  country: 'England',        src: 'espn' },
    { id: 'esp.copa_del_rey',      name: 'Copa del Rey',            country: 'Spain',          src: 'espn' },
  ],
  basketball: [
    { id: 'nba',                       name: 'NBA',                  country: 'USA / Canada', src: 'espn' },
    { id: 'wnba',                      name: 'WNBA',                 country: 'USA',          src: 'espn' },
    { id: 'mens-college-basketball',   name: "NCAA Men's",           country: 'USA',          src: 'espn' },
    { id: 'womens-college-basketball', name: "NCAA Women's",         country: 'USA',          src: 'espn' },
    { id: 'nba-development',           name: 'NBA G League',         country: 'USA',          src: 'espn' },
    { id: 'fiba',                      name: 'FIBA World Cup',       country: 'World',        src: 'espn' },
  ],
  hockey: [
    { id: 'nhl',                   name: 'NHL',                   country: 'USA / Canada', src: 'espn' },
    { id: 'mens-college-hockey',   name: "NCAA Men's Hockey",     country: 'USA',          src: 'espn' },
    { id: 'womens-college-hockey', name: "NCAA Women's Hockey",   country: 'USA',          src: 'espn' },
    { id: 'tsdb-4419',             name: 'Swedish Hockey League', country: 'Sweden',       src: 'tsdb', tsdb: { id: '4419', name: 'Swedish Hockey League' } },
    { id: 'tsdb-4931',             name: 'Finnish Liiga',         country: 'Finland',      src: 'tsdb', tsdb: { id: '4931', name: 'Finnish Liiga' } },
    { id: 'tsdb-4925',             name: 'German DEL',            country: 'Germany',      src: 'tsdb', tsdb: { id: '4925', name: 'German DEL' } },
    { id: 'tsdb-4934',             name: 'Swiss National League', country: 'Switzerland',  src: 'tsdb', tsdb: { id: '4934', name: 'Swiss National League' } },
  ],
  tennis: [
    { id: 'atp', name: 'ATP Tour', country: 'World', src: 'espn' },
    { id: 'wta', name: 'WTA Tour', country: 'World', src: 'espn' },
  ],
  volleyball: [
    { id: 'tsdb-4544',                 name: 'SuperLega (Italy)',       country: 'Italy',  src: 'tsdb', tsdb: { id: '4544', name: 'Italian Volleyball League' } },
    { id: 'tsdb-5619',                 name: 'PlusLiga (Poland)',       country: 'Poland', src: 'tsdb', tsdb: { id: '5619', name: 'Polish PlusLiga' } },
    { id: 'womens-college-volleyball', name: "NCAA Women's Volleyball", country: 'USA',    src: 'espn' },
    { id: 'mens-college-volleyball',   name: "NCAA Men's Volleyball",   country: 'USA',    src: 'espn' },
  ],
};

export const SOURCES = [
  { id: 'espn', name: 'ESPN public site API', url: 'https://www.espn.com', covers: '60+ live competitions: fixtures, live scores, results, standings, teams, rosters, coaches, line-ups & formations, box scores, key events, athlete bios & 2026-27 season stats, headshots, crests (football, basketball, hockey, tennis, NCAA volleyball)' },
  { id: 'tsdb', name: 'TheSportsDB (open tier)', url: 'https://www.thesportsdb.com', covers: 'Pro European volleyball (SuperLega, PlusLiga) & hockey (SHL, Liiga, DEL, NL) teams, squads, badges, player cut-outs and recent results' },
  { id: 'embedded', name: 'Jogametrics expanded dataset', url: '#home', covers: '2,204 fixtures, 8,734 historical results, 1,200+ top-flight football players + 200+ players per other sport (basketball, hockey, tennis, volleyball) with 2026-27 stats, 300+ coaches, 403 crests' },
];

export const leagueOf = (sport, id) => (LEAGUES[sport] || []).find(l => l.id === id) || null;
