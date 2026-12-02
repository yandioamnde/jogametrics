/* Security headers shared by the Node server, the Vercel config and the build. */
import { createHash } from 'node:crypto';

/* sha256 of every executable inline <script> (JSON data blocks are not executed, so they need no hash) */
export function inlineScriptHashes(html) {
  const out = [];
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1] || '';
    if (/\bsrc\s*=/.test(attrs)) continue;
    const t = attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i);
    if (t && !/^(text|application)\/(javascript|ecmascript)$|^module$/i.test(t[1])) continue;
    out.push(`'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  }
  return out;
}

export function buildCsp(html) {
  return [
    "default-src 'self'",
    `script-src ${inlineScriptHashes(html).join(' ')}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' https: data: blob:",
    "connect-src 'self' https://site.api.espn.com https://site.web.api.espn.com https://www.thesportsdb.com https://en.wikipedia.org",
    "media-src 'self' blob:", // local video previews and analysis; nothing remote
    "object-src 'none'",
    "worker-src 'none'",
    "frame-src https://www.youtube-nocookie.com", // player CV highlight videos, loaded only on click
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
}

export const BASE_HEADERS = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-DNS-Prefetch-Control': 'off',
  'X-Permitted-Cross-Domain-Policies': 'none',
};

export function pageHeaders(html) {
  return { ...BASE_HEADERS, 'Content-Security-Policy': buildCsp(html) };
}
