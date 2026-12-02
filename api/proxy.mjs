// Vercel Function entry: /api/<route> is rewritten here by vercel.json.
import { handleApi, clientIp } from '../lib/proxy.mjs';

export function GET(request) {
  return handleApi(request, { ip: clientIp(request) });
}
export const HEAD = GET;
export const POST = GET; // accounts; the handler checks methods per route
