# Jogametrics — Handoff Brief for Claude

**Project Name:** Jogametrics  
**Authors:** Iskander Burkutov, Adilet Muratbekov, Asanali Ktanov, Sarsenbayev Tair  
**Season / Date Anchor:** November 2026 (2026–27 Season)  
**Deliverable:** Single-file standalone HTML web app (`Jogametrics.html`) built from modular source files in `sporthub-addon/src/`.

## How to Rebuild
Run from the project root (requires Node.js):
```bash
node sporthub-addon/build.js
```
This injects `sporthub-addon/src/addon.css` and `sporthub-addon/src/01-core.js` … `09-router-events.js` into `sporthub-addon/backup/Fieldglass.original.html` (which holds the embedded JSON datasets: `#rpdata`, `#fxdata`, `#hxdata`, `#psdata`) and outputs `Fieldglass (Copy).html` (copied to `Jogametrics.html`).

## Architecture (`sporthub-addon/src/`)
| File | Responsibility |
|---|---|
| `01-core.js` | Helpers, versioned `localStorage` state (`fieldglass.sh.v1`), team canonicalization, Jogametrics Elo ratings, standings, player derived scores |
| `02-components.js` | Real club/national crests with SVG fallback, match posters, `ATT/CRE/DEF/TAC/TEC` 5-axis pentagon radar, donut rings, avatars, modal |
| `02b-logos.js` | 403 real club, team & national-team logo URLs (ESPN CDN, FlagCDN, TheSportsDB) |
| `02c-player-photos.js` | 500/500 Transfermarkt player portrait URLs + TheSportsDB transparent cutouts + DOB/agent metadata |
| `02d-coaches.js` | 61 real coaches across all 5 sports (Nov 2026) with Wikipedia portraits & tactical formations |
| `02e-multisport.js` | Basketball (NBA, EuroLeague, ACB), Tennis (ATP, WTA), Hockey (NHL, SHL), Volleyball (CEV, SuperLega, PlusLiga) leagues, standings, 42 star players with real photos, and fixtures |
| `02f-league-logos.js` | 17 official league/tour badges (`compBadge()`) |
| `03-data.js` | News feed (Transfermarkt records + Nov 2026 multi-sport dispatches + demo rumours), forum seed threads, community lists, Hall of Fame, creators |
| `04-home.js` | Live Match Dashboard (`#home`), rich Top Trending Wire, Matches (`#matches`), Competitions (`#comps`, `#comp/:id`) |
| `04b-frontpage.js` | Separate Editorial News Showcase Front Page (`#frontpage`) with animated topographic dot-wave canvas, `01`–`06` rail, and Sports Newsroom |
| `05-match-team.js` | Match page (`#match/:id`), Team page (`#team/:name`), Coach page (`#coach/:team`) |
| `05b-lineups.js` | SofaScore-style horizontal active line-ups pitch with circular headshots, color-coded rating pills, event badges, MOTM star, manager bar, and Line-up Predictions mode |
| `06-player-news.js` | Player hero showcase (`#player/:id` for both Football & Multi-Sport stars), News feed & detail (`#news`, `#news/:id`) |
| `07-forum.js` | Forum & community (`#forum`, `#thread/:id`), Dream Team builder, Groundhopping diary, Market Value Lab, FAQ & 11 Rules |
| `08-ratings-pred-profile.js` | Letterboxd-style Ratings (`#ratings`), Log Match modal, Predictions (`#predictions`), Profile (`#profile`), Global Search (`#search`) |
| `08b-analytics.js` | 5-Sport Tactics & Analytics Studio (`#analytics`): interactive tactical whiteboard (formation/phase/team selector), 75 problem-solution playbooks (Injuries, Tactics, Transfers, Funds, Legal), priority/horizon filters, Live Risk Simulator & Case Solver |
| `09-router-events.js` | Hash router, Jogametrics header/footer, sport competition hover dropdowns, event delegation |
| `addon.css` | Human editorial matte dark-slate theme (`#111417` / `#181C21` / `#262C34` / `#E5C158`), light-mode support, and subtle CSS animations |

## Real vs. Demo Data Boundaries
- **Real embedded data:** 2,204 football fixtures/results (2026–27), 8,734 historical football results (2022–26), 500 Transfermarkt players (valuations, season stats, transfers, injuries, portraits), 403 team logos, 17 league badges, 59/61 coach portraits, 42/42 multi-sport star portraits.
- **Demo / local-only:** Match-level stats (xG/possession), transfer rumours, community ratings/forum posts, virtual predictions, and saved case plans (stored in `localStorage`, explicitly tagged `Demo` or `Derived`).
