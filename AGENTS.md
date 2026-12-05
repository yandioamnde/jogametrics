# Jogametrics: instructions for coding agents

Multi-sport analytics website (hackathon project). Live: https://jogametrics.vercel.app ·
Repo: https://github.com/yandioamnde/jogametrics
Read `README.md` (Russian) and `docs/TECHNICAL.md` (English) before changing anything.

## Rules
- Plain JavaScript and CSS. **No npm packages.** Node 22+.
- Strict Content-Security-Policy: no inline event handlers, no `eval`, no new outside hosts without
  updating `lib/security.mjs`.
- Edit `src/` and `lib/`. Never edit `public/index.html` or `vercel.json` by hand: `build.mjs` writes them.
- Keep the **Armata** font and the dark console design. Palette tokens are at the top of `src/theme.css`.
- Keep the Wikipedia credits (CC BY-SA 4.0) on the `#sources` page.
- Escape all outside data. Label made-up data as Demo. Leave out facts no source states.
- **Ask the user before committing, pushing or deploying.**
- Never ask for, print, commit or log an API key.

## Work loop
```
node build.mjs      # writes public/index.html and vercel.json (CSP hash)
npm test            # 61 checks; needs network; never calls a paid model or real database
node server.mjs     # http://localhost:8080
```
Commit the rebuilt `public/index.html` and `vercel.json` together with the source change.

## Layout
- `src/*.js`, `src/*.css`: the page. New JS files must be added to the `JS` list in `build.mjs`; order
  matters (`09-router-events.js` stays last). Later files often override earlier functions.
- `legacy/Jogametrics.built.html`: base template with embedded datasets. Override from `src/`.
- `lib/`: data gateway (`proxy.mjs`, `routes.mjs`, `catalog.mjs`), accounts, storage, AI
  (`ai.mjs`, `video.mjs`, `gemini.mjs`). `api/proxy.mjs` is the Vercel function.
- `scripts/update-coaches.mjs`, `scripts/coaches-checked.mjs`, `scripts/update-coach-details.mjs`: coach data.
- `docs/presentation/index.html` and the PDF: slides (Russian). `public/og.png`: link preview picture.

## Gotchas
- `build.mjs` fails if the JS contains `</script`.
- `build.mjs` rewrites text `color:var(--accent)` to `var(--link)` (royal blue is too faint as text).
- Live refresh: `src/10g-autorefresh.js`; past results: `llSyncResults` in `src/10b-live-lineups.js`.
- Local accounts are stored in `data/accounts.json` (ignored by git).
- A fetch timeout has numeric `code` 23: never use an error code as an HTTP status without a range check.

## Deploy (only after the user says yes)
The Vercel project `jogametrics` is **not** connected to GitHub, so pushing does not update the site.
Deploy from a clean, tested `main`: `vercel deploy --prod --project jogametrics`.
First compare the live page with the last pushed build, so nobody else's deploy is overwritten.
Accounts use Upstash Redis variables set in Vercel.

## AI features
`GEMINI_API_KEY` is set in Vercel (default model `gemini-3.5-flash-lite`, override `GEMINI_MODEL`);
`gemini-3.8-flash` returned 503 or timed out on 4 December 2026. `ANTHROPIC_API_KEY` also works but is
not set. Locally use `.env.local` (copy `.env.example`; never commit it).
Google's terms restrict apps likely used by under-18s and require paid use for users in the EEA, UK
and Switzerland; on the unpaid plan people may review what is sent. Accounts here allow age 16+.

## Open items (as of 4 December 2026)
- AI video rating has never run against the real Google API.
- Live score refresh has not been watched during a real match.
- Older written NBA, tennis, hockey and volleyball stories are dated late November; do not invent new facts.
- The built-in fixture list is a 27 November snapshot; no script here regenerates it.
- The "146 screens" and "23 matches" figures in the slides are from an earlier review and unverified.

## Credits
The README and slides list the AI tools used. Keep that record accurate: add a tool only for work it did.
