// Build public/index.html (single-file app) + vercel.json security headers.
//   node build.mjs           build and write everything
//   node build.mjs --check   build, then fail if vercel.json's CSP is stale (used by the Vercel build)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPORTS, LEAGUES, SOURCES } from './lib/catalog.mjs';
import { ROUTES, IMG_HOSTS } from './lib/routes.mjs';
import { RUBRICS } from './lib/rubrics.mjs';
import { BASE_HEADERS, buildCsp } from './lib/security.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const CHECK = process.argv.includes('--check');
const rd = p => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n?/g, '\n');

const JS = [
  '00-csp-shim.js', '01-core.js', '02-components.js', '02b-logos.js', '02c-player-photos.js', '02d-coaches.js', '02g-coaches-live.js',
  '02e-multisport.js', '02f-league-logos.js', '02h-expanded-db.js', '03-data.js', '04-home.js', '04b-frontpage.js', '05-match-team.js',
  '05b-lineups.js', '06-player-news.js', '07-forum.js', '08-ratings-pred-profile.js', '08b-analytics.js',
  '10-datahub.js', '10b-live-lineups.js', '10c-photos.js', '10d-fresh.js', '10e-sport-dash.js', '10f-store.js', '10g-autorefresh.js', '10h-playerstats.js', '11-tactics.js', '12-scout.js', '13-lab.js', '15-health.js', '16-videolab.js', '17-skills.js', '18-social.js', '19-accounts.js', '20-profiles.js', '21-console.js', '22-coach.js', '14-i18n.js', '09-router-events.js',
];
const CSS = ['addon.css', 'datahub.css', 'modules.css', 'theme.css'];

/* 1. recover the base template (the original app + its embedded JSON datasets) */
let html = rd('legacy/Jogametrics.built.html');
const CSS_MARK = '\n/* === SportHub Add-on CSS === */\n', JS_MARK = '\n/* === SportHub Add-on JS === */\n';
const ci = html.indexOf(CSS_MARK), ce = html.indexOf('</style>', ci);
if (ci < 0 || ce < 0) throw new Error('add-on CSS block not found in legacy template');
html = html.slice(0, ci) + html.slice(ce);
const ji = html.indexOf(JS_MARK), je = html.lastIndexOf('</script>');
if (ji < 0 || je < ji) throw new Error('add-on JS block not found in legacy template');
html = html.slice(0, ji) + html.slice(je);

/* 2. inject current sources */
const css = CSS.map(f => `\n/* === ${f} === */\n` + rd('src/' + f)).join('\n');
const catalog = JSON.stringify({ SPORTS, LEAGUES, SOURCES, ROUTES, IMG_HOSTS })
  .split('</').join('<' + String.fromCharCode(92) + '/')
  .split(String.fromCharCode(0x2028)).join(String.fromCharCode(92) + 'u2028')
  .split(String.fromCharCode(0x2029)).join(String.fromCharCode(92) + 'u2029');
let js = JS.map(f => `\n/* === ${f} === */\n` + rd('src/' + f)).join('\n')
  .replace(/Fieldglass Elo/g, 'Jogametrics Elo').replace(/SportHub bot/g, 'Jogametrics Bot');
const CAT_RE = /\/\*@DH_CATALOG@\*\/\{[^\n]*?\};/;
if (!CAT_RE.test(js)) throw new Error('DH_CATALOG placeholder missing');
js = js.replace(CAT_RE, () => `/*@DH_CATALOG@*/${catalog};`);
if (!js.includes('/*@VL_RUBRICS@*/{}')) throw new Error('VL_RUBRICS placeholder missing');
js = js.replace('/*@VL_RUBRICS@*/{}', () => JSON.stringify(RUBRICS));
if (js.includes('</script')) throw new Error('JS source contains </script — would break the page');

const sc = html.indexOf('</style>', html.indexOf('</style>') + 8);
html = html.slice(0, sc) + '\n/* === Jogametrics CSS === */\n' + css + '\n' + html.slice(sc);
const lc = html.lastIndexOf('</script>');
html = html.slice(0, lc) + '\n/* === Jogametrics JS === */\n' + js + '\n' + html.slice(lc);

/* 3. strict-CSP compatibility: inline event handlers -> data attributes handled by 00-csp-shim.js */
const HANDLERS = [
  [` onload="this.classList.add('ok');if(this.previousElementSibling)this.previousElementSibling.style.display='none'"`, ' data-onload="okprev"'],
  [` onload="this.classList.add('ok')"`, ' data-onload="ok"'],
  [` onerror="this.style.display='none';this.nextElementSibling.style.display='block'"`, ' data-onerror="swap"'],
  [` onerror="this.parentNode.remove()"`, ' data-onerror="rmparent"'],
  [` onerror="this.remove()"`, ' data-onerror="rm"'],
  [` onclick="this.parentNode.textContent=this.dataset.t"`, ' data-onclick="reveal"'],
];
for (const [a, b] of HANDLERS) html = html.split(a).join(b);
const left = html.match(/\son(error|load|click|change|input|submit|mouse\w+|key\w+|focus|blur)\s*=\s*["']/gi);
if (left) throw new Error('inline handlers remain (blocked by CSP): ' + [...new Set(left)].join(', '));
if (/href\s*=\s*["']\s*javascript:/i.test(html)) throw new Error('javascript: URL found');

/* 3b. typography: Armata everywhere; JetBrains Mono kept for tabular numbers */
const FONT_URL='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap';
if(!html.includes(FONT_URL))throw new Error('Google Fonts link not found');
html=html.replace(FONT_URL,'https://fonts.googleapis.com/css2?family=Armata&family=JetBrains+Mono:wght@400;500;600&display=swap')
  .split('"Space Grotesk"').join('Armata').split("'Space Grotesk'").join('Armata').split('Inter,').join('Armata,').split('Space Grotesk,').join('');

/* 3c. every coloured sport dot becomes a sport icon */
const DOT_RE=/<i class="dot" style="background:\$\{COL\(([^()]*)\)\}"><\/i>/g;
const nDots=(html.match(DOT_RE)||[]).length;
if(nDots<5)throw new Error('expected sport dots to replace, found '+nDots);
html=html.replace(DOT_RE,(_,e)=>'${sportIcon('+e+',14)}');

/* 3d. royal blue is too dark for small text on the dark surfaces: text uses the link colour */
html = html.replace(/(?<![-\w])color:\s*var\(--accent\)/g, 'color:var(--link)');

/* 4. document head: the legacy template put <title> and its <meta> tags inside <body> and had no
   language, favicon or share preview. Move them into <head> and add what was missing. */
const HEAD_OPEN = '<!doctype html><html><head>';
if (!html.startsWith(HEAD_OPEN)) throw new Error('unexpected document start');
html = html.replace('\n<title>Jogametrics · Sports Analytics</title>', '').replace('\n<meta name="claude:viewport-fit-sides" content="cover">', '');
const DESC = 'Multi-sport analytics: live scores, standings, squads, coaches, line-ups, box scores and player stats for football, basketball, ice hockey, tennis and volleyball.';
const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 26 26'%3E%3Crect x='2' y='2' width='22' height='22' rx='2' fill='%23161b26' stroke='%232563eb' stroke-width='2.1'/%3E%3Cpath d='M7 16.5l3.5-4 3 2.5 5-6' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3Ccircle cx='18.5' cy='9' r='2' fill='%2338bdf8'/%3E%3C/svg%3E";
html = '<!doctype html><html lang="en"><head>' + `
<title>Jogametrics · Sports Analytics</title>
<meta name="description" content="${DESC}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="color-scheme" content="dark light">
<meta name="theme-color" content="#0d1017">
<link rel="icon" type="image/svg+xml" href="${ICON}">
<meta property="og:type" content="website">
<meta property="og:title" content="Jogametrics · Sports Analytics">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="https://jogametrics.vercel.app/">
<meta property="og:image" content="https://jogametrics.vercel.app/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Jogametrics: multi-sport analytics">
<meta name="twitter:card" content="summary_large_image">
` + html.slice(HEAD_OPEN.length);

/* consistent naming: the sport is "Football" everywhere (hub, filters, labels) */
html = html.split("soccer:'Soccer'").join("soccer:'Football'").split("}Soccer · ${").join("}Football · ${");

/* 5. outputs */
const csp = buildCsp(html);
const headers = { ...BASE_HEADERS, 'Content-Security-Policy': csp };
const vercel = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  framework: null,
  installCommand: '',
  buildCommand: 'node build.mjs --check',
  outputDirectory: 'public',
  cleanUrls: true,
  rewrites: [{ source: '/api/:route', destination: '/api/proxy?route=:route' }],
  functions: { 'api/proxy.mjs': { maxDuration: 120, memory: 512 } },
  headers: [
    { source: '/(.*)', headers: Object.entries(headers).map(([key, value]) => ({ key, value })) },
    { source: '/api/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
  ],
};

if (CHECK && existsSync(join(ROOT, 'vercel.json'))) {
  const cur = JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8'));
  const curCsp = cur.headers[0].headers.find(h => h.key === 'Content-Security-Policy')?.value;
  if (curCsp !== csp) { console.error('vercel.json CSP is stale — run `node build.mjs` locally and commit vercel.json.'); process.exit(1); }
} else {
  writeFileSync(join(ROOT, 'vercel.json'), JSON.stringify(vercel, null, 2) + '\n');
}
mkdirSync(join(ROOT, 'public'), { recursive: true });
writeFileSync(join(ROOT, 'public/index.html'), html);
writeFileSync(join(ROOT, 'public/robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /api/\n');
console.log(`Built public/index.html (${(html.length / 1024 / 1024).toFixed(2)} MB), ${Object.values(LEAGUES).flat().length} live competitions, CSP script hashes: ${(csp.match(/sha256-/g) || []).length}`);
