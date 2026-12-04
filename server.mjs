// Zero-dependency production server (any Node 22+ host: Render, Railway, Fly, a VPS, or local).
//   node server.mjs            -> http://localhost:8080
//   PORT=3000 node server.mjs
// Behind a reverse proxy set TRUST_PROXY=1 so the real client IP is used for rate limiting.
import './lib/env.mjs';
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { handleApi } from './lib/proxy.mjs';
import { pageHeaders, BASE_HEADERS } from './lib/security.mjs';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const PORT = Number(process.env.PORT || 8080);
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

let indexCache = null;
async function loadIndex() {
  const html = await readFile(join(ROOT, 'index.html'), 'utf8');
  indexCache = { html, gz: gzipSync(html), headers: pageHeaders(html) };
  return indexCache;
}

function send(res, status, headers, body, req) {
  res.writeHead(status, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      const ip = TRUST_PROXY ? undefined : req.socket.remoteAddress;
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
      if (!TRUST_PROXY) { headers.delete('x-forwarded-for'); headers.delete('x-real-ip'); }
      let reqBody;
      if (req.method === 'POST' && url.pathname.startsWith('/api/acc-')) {
        const chunks = []; let size = 0;
        const max = url.pathname === '/api/acc-ratevideo' ? 3_000_000 : 400_000;
        for await (const c of req) { size += c.length; if (size > max) return send(res, 413, { ...BASE_HEADERS, 'Content-Type': 'application/json' }, '{"error":"Request too large."}', req); chunks.push(c); }
        reqBody = Buffer.concat(chunks);
      }
      const r = await handleApi(new Request(url, { method: req.method, headers, body: reqBody }), { ip });
      const out = Object.fromEntries(r.headers);
      const cookies = r.headers.getSetCookie();
      if (cookies.length) out['set-cookie'] = cookies;
      const body = Buffer.from(await r.arrayBuffer());
      return send(res, r.status, out, body, req);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { ...BASE_HEADERS, Allow: 'GET, HEAD' }, 'Method not allowed', req);

    if (url.pathname === '/' || url.pathname === '/index.html') {
      const idx = indexCache && process.env.NODE_ENV === 'production' ? indexCache : await loadIndex();
      const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      return send(res, 200, { ...idx.headers, 'Content-Type': TYPES['.html'], 'Cache-Control': 'public, max-age=0, must-revalidate', ...(gz ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}) }, gz ? idx.gz : idx.html, req);
    }
    // static files — normalised and confined to /public (no path traversal, no dotfiles)
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
    const file = join(ROOT, rel);
    if (!file.startsWith(ROOT + sep) || rel.split(/[/\\]/).some(s => s.startsWith('.')) || !TYPES[extname(file)]) {
      return send(res, 404, { ...BASE_HEADERS, 'Content-Type': 'text/plain' }, 'Not found', req);
    }
    const st = await stat(file).catch(() => null);
    if (!st || !st.isFile()) return send(res, 404, { ...BASE_HEADERS, 'Content-Type': 'text/plain' }, 'Not found', req);
    return send(res, 200, { ...BASE_HEADERS, 'Content-Type': TYPES[extname(file)], 'Cache-Control': 'public, max-age=3600' }, await readFile(file), req);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, 500, { ...BASE_HEADERS, 'Content-Type': 'text/plain' }, 'Server error', req);
  }
});
server.headersTimeout = 15000;
server.requestTimeout = 20000;
server.listen(PORT, () => console.log(`Jogametrics running on http://localhost:${PORT}`));
