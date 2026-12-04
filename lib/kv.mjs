/* Small key-value store used by accounts.
   - Redis over HTTPS (Upstash REST protocol) when KV_REST_API_URL/TOKEN or UPSTASH_REDIS_REST_URL/TOKEN are set
   - a local JSON file for development (never on Vercel, whose disk is not persistent)
   - memory only, for tests */
import { readFileSync, writeFileSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export function redisStore(url, token, fetchImpl = fetch) {
  const cmd = async (...args) => {
    let r, j;
    try {
      r = await fetchImpl(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(args.map(String)), signal: AbortSignal.timeout(8000) });
      j = await r.json();
    } catch (e) { throw Object.assign(new Error('database unreachable: ' + e.message), { code: 503 }); }
    if (!r.ok || j.error) throw Object.assign(new Error('database error: ' + (j.error || r.status)), { code: 503 });
    return j.result;
  };
  return {
    kind: 'redis',
    get: k => cmd('GET', k),
    set: async (k, v, { ex, nx } = {}) => (await cmd('SET', k, v, ...(ex ? ['EX', ex] : []), ...(nx ? ['NX'] : []))) === 'OK',
    del: (...k) => cmd('DEL', ...k),
    incr: async (k, ex) => { const n = Number(await cmd('INCR', k)); if (n === 1 && ex) await cmd('EXPIRE', k, ex); return n; },
    sadd: (k, v) => cmd('SADD', k, v),
    srem: (k, v) => cmd('SREM', k, v),
    smembers: async k => (await cmd('SMEMBERS', k)) || [],
    push: async (k, v, max) => { await cmd('RPUSH', k, v); await cmd('LTRIM', k, -max, -1); },
    list: async k => (await cmd('LRANGE', k, 0, -1)) || [],
  };
}

export function localStore(file) {
  let db = { kv: {}, sets: {}, lists: {} };
  if (file) { try { db = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run */ } }
  const save = () => {
    if (!file) return;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file + '.tmp', JSON.stringify(db));
    try { renameSync(file + '.tmp', file); }
    catch (e) { /* Windows: a sync tool such as OneDrive can hold the file for a moment; write it in place */
      if (!['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e;
      writeFileSync(file, JSON.stringify(db));
      rmSync(file + '.tmp', { force: true });
    }
  };
  const live = k => { const e = db.kv[k]; if (e && e.exp && e.exp < Date.now()) { delete db.kv[k]; return null; } return e || null; };
  return {
    kind: file ? 'file' : 'memory',
    get: async k => (live(k) || {}).v ?? null,
    set: async (k, v, { ex, nx } = {}) => { if (nx && live(k)) return false; db.kv[k] = { v: String(v), exp: ex ? Date.now() + ex * 1000 : 0 }; save(); return true; },
    del: async (...keys) => { for (const k of keys) { delete db.kv[k]; delete db.sets[k]; delete db.lists[k]; } save(); },
    incr: async (k, ex) => { const e = live(k); const n = Number(e ? e.v : 0) + 1; db.kv[k] = { v: String(n), exp: e ? e.exp : ex ? Date.now() + ex * 1000 : 0 }; save(); return n; },
    sadd: async (k, v) => { const s = db.sets[k] || (db.sets[k] = []); if (!s.includes(v)) s.push(v); save(); },
    srem: async (k, v) => { db.sets[k] = (db.sets[k] || []).filter(x => x !== v); save(); },
    smembers: async k => [...(db.sets[k] || [])],
    push: async (k, v, max) => { const l = db.lists[k] || (db.lists[k] = []); l.push(String(v)); if (l.length > max) l.splice(0, l.length - max); save(); },
    list: async k => [...(db.lists[k] || [])],
  };
}

let cached;
export function storeFromEnv(env = process.env) {
  if (cached !== undefined) return cached;
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) cached = redisStore(url, token);
  else if (env.VERCEL) cached = null; // no database connected: accounts stay off
  else cached = localStore(env.JM_DATA_FILE || fileURLToPath(new URL('../data/accounts.json', import.meta.url)));
  return cached;
}
