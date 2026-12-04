/* Allowlisted upstream routes. The proxy ONLY forwards requests that match one of these
   templates with validated parameters, so it can never be used as an open proxy / SSRF hop.
   The same table is injected into the page so the browser can call the upstreams directly
   when the site is opened without the proxy (e.g. as a local file). */

const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/{espn}/{league}';
const ESPN_WEB = 'https://site.web.api.espn.com/apis/common/v3/sports/{espn}/{league}';
const TSDB = 'https://www.thesportsdb.com/api/v1/json/123';

/* ttl = seconds the proxy + CDN may serve a cached copy.
   drop = top-level keys stripped from the upstream JSON to keep payloads small. */
export const ROUTES = {
  scoreboard: { src: 'espn', up: ESPN + '/scoreboard', q: { dates: 'dates', limit: 'limit', groups: 'groups' }, ttl: 30 },
  standings:  { src: 'espn', up: 'https://site.api.espn.com/apis/v2/sports/{espn}/{league}/standings', q: { season: 'season' }, ttl: 600 },
  teams:      { src: 'espn', up: ESPN + '/teams', q: { limit: 'limit' }, ttl: 21600 },
  team:       { src: 'espn', up: ESPN + '/teams/{id}', ttl: 1800 },
  roster:     { src: 'espn', up: ESPN + '/teams/{id}/roster', ttl: 21600 },
  schedule:   { src: 'espn', up: ESPN + '/teams/{id}/schedule', ttl: 900 },
  summary:    { src: 'espn', up: ESPN + '/summary', q: { event: 'id' }, ttl: 30, drop: ['news', 'videos', 'article', 'pickcenter', 'odds', 'againstTheSpread', 'broadcasts', 'ticketsInfo', 'wallclockAvailable', 'meta'] },
  athlete:    { src: 'espn', up: ESPN_WEB + '/athletes/{id}', ttl: 21600, drop: ['videos', 'ticketsInfo', 'quicklinks', 'playerSwitcher'] },
  athstats:   { src: 'espn', up: ESPN_WEB + '/athletes/{id}/stats', ttl: 3600 },
  rankings:   { src: 'espn', up: ESPN + '/rankings', ttl: 3600 },
  news:       { src: 'espn', up: ESPN + '/news', q: { limit: 'limit' }, ttl: 600 },
  leaders:    { src: 'espn', up: ESPN + '/statistics', ttl: 1800 },
  transactions: { src: 'espn', up: ESPN + '/transactions', ttl: 1800 },
  athletestats: { src: 'espn', up: ESPN_WEB + '/statistics/byathlete', q: { limit: 'limit', sort: 'sort' }, ttl: 1800 },

  wikisum:     { src: 'wiki', up: 'https://en.wikipedia.org/api/rest_v1/page/summary/{title}', ttl: 604800, drop: ['content_urls', 'api_urls', 'originalimage', 'extract_html'] },
  /* article search with picture, short description and opening paragraph; used to find a player's photo
     when the article title carries a qualifier such as "(footballer, born 2004)". fix = fixed query values */
  wikifind:    { src: 'wiki', up: 'https://en.wikipedia.org/w/api.php', q: { gsrsearch: 'q' }, ttl: 604800,
    fix: { action: 'query', format: 'json', formatversion: '2', origin: '*', generator: 'search', gsrnamespace: '0', gsrlimit: '6',
      prop: 'pageimages|description|extracts', piprop: 'thumbnail', pithumbsize: '240', exintro: '1', explaintext: '1', exlimit: '6', exchars: '1200' } },

  tsdbteams:   { src: 'tsdb', up: TSDB + '/search_all_teams.php', q: { l: 'lname' }, ttl: 43200 },
  tsdbteam:    { src: 'tsdb', up: TSDB + '/lookupteam.php', q: { id: 'id' }, ttl: 43200 },
  tsdbplayers: { src: 'tsdb', up: TSDB + '/lookup_all_players.php', q: { id: 'id' }, ttl: 43200 },
  tsdbplayer:  { src: 'tsdb', up: TSDB + '/lookupplayer.php', q: { id: 'id' }, ttl: 43200 },
  tsdbpast:    { src: 'tsdb', up: TSDB + '/eventspastleague.php', q: { id: 'id' }, ttl: 1800 },
  tsdbnext:    { src: 'tsdb', up: TSDB + '/eventsnextleague.php', q: { id: 'id' }, ttl: 1800 },
  tsdbteamlast:{ src: 'tsdb', up: TSDB + '/eventslast.php', q: { id: 'id' }, ttl: 1800 },
  tsdbteamnext:{ src: 'tsdb', up: TSDB + '/eventsnext.php', q: { id: 'id' }, ttl: 1800 },
  tsdbsearch:  { src: 'tsdb', up: TSDB + '/searchplayers.php', q: { p: 'q' }, ttl: 43200 },
};

/* parameter validators — anything that fails is rejected with 400 */
export const PARAM = {
  id: /^\d{1,12}$/,
  dates: /^(\d{6}|\d{8}(-\d{8})?)$/, // a month, a day or a range
  limit: /^\d{1,4}$/,
  groups: /^\d{1,4}$/,
  season: /^\d{4}$/,
  lname: /^[A-Za-z0-9 .'-]{3,60}$/,
  q: /^[\p{L}\p{N} .'-]{2,40}$/u,
  title: /^[\p{L}\p{N} .'()-]{2,80}$/u,
  sort: /^[a-zA-Z]{2,20}\.[a-zA-Z]{2,30}:(asc|desc)$/,
};

/* Image / link hosts the page is allowed to render from upstream data. */
export const IMG_HOSTS = [
  'a.espncdn.com', 'a1.espncdn.com', 'a2.espncdn.com', 'a3.espncdn.com', 'a4.espncdn.com',
  'secure.espncdn.com', 'cdn.espn.com', 'stitcher.espn.com',
  'www.thesportsdb.com', 'r2.thesportsdb.com', 'thesportsdb.com',
  'flagcdn.com', 'img.a.transfermarkt.technology', 'upload.wikimedia.org', 'thumb.wikimedia.org',
];
