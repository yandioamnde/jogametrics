# Jogametrics 2.0: multi-sport analytics with live databases

The original single-file Jogametrics app, plus a **Live Data Hub** (`#data`) that pulls real data for every sport through a protected gateway.

## Live databases per sport

| Sport | Competitions | Source |
|---|---|---|
| Football | Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, Champions/Europa/Conference League, Eredivisie, Primeira Liga, Süper Lig, Scottish Prem, Championship, MLS, Brasileirão, Liga Profesional, Liga MX, Saudi Pro League, WSL (19) | ESPN |
| Basketball | NBA, WNBA, NCAA men's and women's | ESPN |
| Ice hockey | NHL, NCAA men's (ESPN) · Swedish Hockey League (TheSportsDB) | ESPN + TSDB |
| Tennis | ATP, WTA: live draws, set scores, rankings | ESPN |
| Volleyball | Italian SuperLega (TheSportsDB) · NCAA women's and men's (ESPN) | TSDB + ESPN |

Also used: **Wikidata** for current head coaches of 180 football, NBA and NHL teams, with appointment dates and photos; **Wikipedia** for verified player photos; and the original **embedded dataset** with fixtures, results, Transfermarkt players and coaches.

What the hub shows for each competition:
- **Matches**: fixtures, live scores and results, with a date picker.
- **Standings / rankings**: tables, including qualification zones.
- **Teams**: squad lists with player photos, the coach, results and fixtures.
- **Match pages**: score by period, the line-up on a pitch drawn from the real formation, key events (goals, cards, subs), team stats and full player box scores.
- **Player pages**: photo, bio and season or career stats.
- **Player search**: works across all sports and shows TheSportsDB cut-out images.

The site also still has the embedded offline dataset: 2,204 fixtures, 8,734 results, 500 Transfermarkt players and 61 coaches.

The catalog is in `lib/catalog.mjs`. To add a league, add one line there. `npm run check-sources` health-checks every league.

## Protection

| Layer | What it does |
|---|---|
| Content-Security-Policy | `script-src` allows only the sha256 hash of the app's own inline script (no `unsafe-inline`, no `eval`). Inline `on*=` handlers are rewritten at build time to `data-on*` attributes handled by `src/00-csp-shim.js`. |
| Anti-clickjacking / hardening | `frame-ancestors 'none'`, `X-Frame-Options: DENY`, HSTS (2 years, preload), `nosniff`, strict Referrer-Policy, Permissions-Policy (camera, mic, geolocation and payment off), COOP/CORP same-origin. |
| Gateway allowlist | `/api/*` only accepts fixed route names, catalogued sport/league pairs, numeric IDs and `YYYYMMDD` dates. Unknown params are rejected, so it can't act as an open proxy or SSRF hop. |
| Abuse limits | Per-IP token bucket (~90 req/min, `429` with `Retry-After`), a global upstream concurrency cap, and a TheSportsDB budget of 25 requests/min. |
| Caching | Per-route TTLs (30 s for live scores, up to 12 h for squads). Edge caching uses `s-maxage` and `stale-while-revalidate`. Identical requests are coalesced, and stale data is served if a source goes down. |
| Cross-site refusal | Requests with a foreign `Origin` or `Sec-Fetch-Site: cross-site` get `403`. No CORS headers are sent. |
| Output safety | Every upstream string is HTML-escaped. Image/link URLs must be `https` on an allowlisted host. External links use `noopener noreferrer`. |
| Static server | Blocks path traversal and dotfiles, serves only known file types, and sets request timeouts. |

Run `npm test` to exercise all of this (61 checks).

## Run locally

```bash
npm run dev          # build + serve on http://localhost:8080
```

No dependencies are needed (Node 22+).

## Put it online (public URL)

### Option A: Vercel (recommended; free tier works)
```bash
npm i -g vercel
vercel login
node build.mjs        # regenerates public/index.html and vercel.json (CSP hash)
vercel --prod
```
`vercel.json` already sets the security headers and routes `/api/*` to the gateway function (`api/proxy.mjs`).

Optional extra hardening in the Vercel dashboard: Firewall → enable **Bot Protection** and add a rate-limit rule on `/api/`.

### Option B: any Node host (Render, Railway, Fly.io, a VPS)
Start command: `node server.mjs`. Set `PORT` if needed. Set `TRUST_PROXY=1` when the host is behind a load balancer, so rate limits use the real client IP.

### Option C: static only (GitHub Pages, Netlify drop)
Upload `public/`. The app detects that there is no gateway and calls ESPN and TheSportsDB directly from the browser (both allow CORS). Live data still works, but you lose the server-side rate limiting and caching.

## Project layout
```
build.mjs              builds public/index.html + vercel.json
server.mjs             zero-dependency production server
api/proxy.mjs          Vercel function entry
lib/catalog.mjs        sports, competitions, sources (single source of truth)
lib/routes.mjs         allowlisted upstream routes, param validators, image hosts
lib/proxy.mjs          gateway: validation, rate limits, cache
lib/playerstats.mjs    footballer season statistics added up from ESPN match records
lib/security.mjs       CSP (script hashing) + security headers
src/*.js, src/*.css    app modules (10-datahub.js = Live Data Hub)
legacy/                original built file (base template with embedded datasets)
scripts/               smoke tests + source health check
```

## Data notes
- ESPN's public site API is unofficial and undocumented, and could change without notice. The gateway's stale-if-error cache softens outages.
- TheSportsDB's open tier returns partial squads and only the latest events for some leagues. A paid key (set in `lib/routes.mjs`) unlocks full squads, line-ups and event stats.
- For football, ESPN's coach field is outdated, so football coaches come from the embedded coach database. Coaches for other sports come from ESPN.

## Keeping data fresh
- **Results:** on page load and every 5 minutes, fixtures from the last 200 days that should be finished are matched to ESPN (one request per league and month) and given their real scores. Tables, form and the coach market update without a rebuild.
- **Live scores (`src/10g-autorefresh.js`):** while the tab is visible, Live Data Hub blocks built from `scoreboard` or `summary` are re-fetched in place (every 30 s while a game is on or about to start, otherwise every 5 min, never for a finished past day), and built-in football fixtures in play pick up the live score and minute. A block is not redrawn while the visitor is typing in it or playing a video in it.
- **Coaches:** run `node scripts/update-coaches.mjs`, `node scripts/update-coach-details.mjs` and then `node build.mjs` to pull current head coaches from Wikidata. Coach cards show a "✓ Checked" mark and the appointment date. `scripts/coaches-checked.mjs` lists teams read from their own Wikidata item (national sides and some clubs) and hand-checked appointments Wikidata lacks; each of those carries a source link, shown on `#sources`.
- **Season stats:** the Best performers and Player of the season blocks read ESPN's live 2026-27 league leaders.
- **Footballer statistics (`lib/playerstats.mjs`, `src/10h-playerstats.js`):** `GET /api/playerstats?id=<ESPN athlete id>` reads the athlete's match log for every competition on `sports.core.api.espn.com`, then each match record, and adds them up per competition (cached 30 minutes; it costs four rate-limit tokens). "All competitions" leaves out friendlies and the 2026 World Cup. ESPN omits many zeroes, so a missing value counts as 0 unless the record has nothing of that kind (friendlies have no xG, which shows as "–"). The route needs the Node or Vercel server; on static hosting the page shows the saved totals.
- **Goal cards (`src/10b-live-lineups.js`):** on a played match's line-up pitch, clicking a player who scored, scored an own goal or assisted opens a card with the minute, type, how it was scored, the assist and the score at that moment, taken from the ESPN summary's key events, plus a diagram: the last 31 m of the pitch seen from behind the scorer with the shot spot and path to where it crossed the goal line (`fieldPositionX/Y`, `goalPositionY`), and a front view of the goal whose height comes from the report's words ("bottom left corner"), since the source gives no height. The source records no pass or dribble positions, so the build-up (pass from a corner, cross, through ball, fast break or plain assist; a dribble for a solo goal) is **sketched** from the report's words around the real shot spot (`llSketch`) and labelled as an illustration in the legend, caption and screen-reader text. Penalties, direct free kicks and own goals get no sketch; the card links on to the player page. Other players still open their page directly.
- **Photos:** missing player photos are looked up on TheSportsDB, which needs the same name, sport and club, then on Wikipedia, which needs the same name and the sport in the page description, and last through a Wikipedia search (route `wikifind`), which also needs the club named in the article's opening paragraph, or a single matching article when the club is unknown. Results are cached in the browser.

## API key for the AI features
`GEMINI_API_KEY` (a Google AI Studio key; model `GEMINI_MODEL`, default `gemini-3.5-flash-lite`; `lib/gemini.mjs`) or `ANTHROPIC_API_KEY` turns on the AI match narrative and clip rating; the Google key is used first when both are set. Google's terms matter here: on the unpaid plan it may use and human-review what is sent, only paid use is allowed for users in the EEA, Switzerland or the UK, and apps likely to be used by under-18s are not permitted. On Vercel set it under Settings → Environment Variables and redeploy. Locally copy `.env.example` to `.env.local` (read by `lib/env.mjs` from `server.mjs`; ignored by git and by `.vercelignore`). The key stays on the server.

## Share preview
`public/og.png` (1200x630) is the picture shown when the site's link is shared; `build.mjs` points `og:image` at it. Replace the file to change it.

## Typography
The site uses Armata for text and headings, and JetBrains Mono for scores and stat tables.

## Clip skill rating
`lib/rubrics.mjs` holds the skills per sport, each tied to one axis of the player-page radar (ATT, CRE, DEF, TAC, TEC), and the actions counted for scouts (injected into the page at build time). The Video Lab's main output is a scouting report: the radar (average of the observed skills on each axis), skill bars, the likely role, up to three strengths and things to work on, and the actions seen in the frames. The on-device motion numbers and timed sprint are an optional folded section. `POST /api/acc-ratevideo` (`lib/video.mjs`) needs a signed-in adult, explicit consent and `GEMINI_API_KEY` or `ANTHROPIC_API_KEY`; it accepts 4–24 JPEG frames, asks the model for a JSON-schema answer, clamps and filters it (action counts never exceed three per frame, successes never exceed attempts), and enforces 5 ratings per account and `AI_VIDEO_DAILY_LIMIT` (30) per site per day. Without a key the page offers a manual scorecard.

## Coach profiles
`scripts/update-coach-details.mjs` writes `public/coach-details.json` (facts from Wikidata, CC0; biography leads from English Wikipedia, CC BY-SA 4.0, linked on the page). Matches by name only are accepted when exactly one human item fits the sport. `src/22-coach.js` loads the file on demand and computes the record since appointment from the embedded football results.

## Console theme
`src/theme.css` is loaded last and restyles the older components through colour tokens (dark by default, light by toggle), 2px corners and a left navigation rail from 1100px. `src/21-console.js` adds the rail extras, the Ctrl+K search shortcut and the front-page match network, an SVG graph built from the data already embedded in the page.

## Scouting tools
`src/11-tactics.js` (rule-based match report), `src/12-scout.js` (player CV, marketplace, offers; localStorage only), `src/13-lab.js` (benchmark radar, injury and workload hub), `src/14-i18n.js` (EN/RU/KZ labels). The only CSP change is `frame-src https://www.youtube-nocookie.com` for click-to-load highlight videos.

## Deep modules
| File | Contents |
|---|---|
| `src/10f-store.js` | `storageAdapter` (driver interface: load, upsert, remove, replace; IndexedDB for video blobs), roles, fictional seed data |
| `src/11-tactics.js` | Pitch overlay, momentum/xG flow, rule-based report |
| `src/12-scout.js` | CVs, highlights, marketplace, offers |
| `src/13-lab.js` | Benchmark lab |
| `src/15-health.js` | Body map, workload, risk level, prevention checklist |
| `src/16-videolab.js` | Video Lab: AI or self-scored scouting report with skill radar; optional in-browser motion analysis |
| `src/17-skills.js` | Skills insight, pro dossier, comparison |
| `src/18-social.js` | Match reviews and lists, direct messages |
| `lib/ai.mjs` | Optional AI narrative: `GET /api/aireport`, off unless `ANTHROPIC_API_KEY` is set |

CSP changes: `media-src 'self' blob:` (local video preview) and `frame-src https://www.youtube-nocookie.com`.

## Accounts
`lib/accounts.mjs` (routes `/api/acc-*`), `lib/kv.mjs` (Redis REST, local file or memory store), `src/19-accounts.js` (pages, sync, real offers and messages). Environment: `KV_REST_API_URL` + `KV_REST_API_TOKEN` (or the `UPSTASH_REDIS_REST_*` pair). On Vercel without them the account routes answer 503.
