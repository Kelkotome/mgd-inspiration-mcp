// MCP r3 (12-Nov-2026): cache for the slow-changing data behind the MCP tools, so a tool call needs fewer D1 round trips.
// Profiled on a local copy of the live D1 (mcp-r3.md): a call's time is mostly D1 round trips from the caller's colo to the D1
// primary in APAC (~0.2 s each from the US or Europe), not SQL time. Per-query search results are NOT cached (only ~4–10 % of
// queries repeat exactly); what is cached is the same for every caller:
//   - shared(): named data sets (UI screen rows for search/flows/patterns, theme counts, newest items per theme, FTS presence,
//     museum category checks). Two levels: module memory (per isolate) and the colo's Cache API (caches.default).
//   - exact(): deterministic by-ID answers (get_ui_screen_code by screen_id + format, get_font_pairing by font).
// Rules: a loader that throws is never cached; an empty value is never cached; every key carries MCP_CACHE_VERSION plus the
// deployed Worker version (CF_VERSION_METADATA, wrangler.jsonc), so each deploy starts with fresh keys and new content is not hidden
// longer than one TTL. env.MCP_CACHE = "0" turns every cache off (tests compare cached against uncached; also a kill switch).
export const MCP_CACHE_VERSION = "r3-1";   // bump by hand to invalidate every entry without a data change
const CACHE_ORIGIN = "https://madegooddesigns.com/inspiration/mcp/_cache";   // on the zone, so a /inspiration/mcp purge reaches it
const MEM = new Map();                      // key -> { at (load time, ms), exp (ms), val }
const MEM_MAX = 400;                        // exact() entries are many and small; shared() entries are few and large
export const CACHE_STATS = { mem: 0, edge: 0, load: 0, skip: 0, put: 0, join: 0 };
// 19-Dec-2026: calls that miss together share ONE load. Before, 4 parallel searches on a cold isolate pulled the ~9 MB of UI rows 4 times.
const INFLIGHT = new Map();                 // key -> { p } (one running load per key)
let JOIN_MS = 10000;                        // a joiner waits this long, then loads itself: if the request that started the load is
                                            // cancelled, its I/O is cancelled too and the promise may never settle
// waitUntil without passing ctx through every caller. Outside the Workers runtime (node tests) there is none: the write is awaited.
let WAIT_UNTIL = null;
try { WAIT_UNTIL = (await import("cloudflare:workers")).waitUntil || null; } catch (_) { WAIT_UNTIL = null; }
function later(p) { if (!WAIT_UNTIL) return false; try { WAIT_UNTIL(p); return true; } catch (_) { return false; } }

export function cacheVersion(env) {
  const v = env && env.CF_VERSION_METADATA && env.CF_VERSION_METADATA.id;
  return MCP_CACHE_VERSION + "." + String(v || "dev").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 40);
}
export const cacheOff = (env) => !!env && String(env.MCP_CACHE || "") === "0";
// "empty" = nothing worth keeping: null/undefined, [], {}, an MCP result with isError or no text. Such values are returned but never stored.
export function isEmptyValue(v) {
  if (v == null || v === false) return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === "object") {
    if ("content" in v) return !!v.isError || !Array.isArray(v.content) || !v.content.some((c) => c && c.type === "text" && String(c.text || "").trim());
    return Object.keys(v).length === 0;
  }
  return v === "";
}
function edge() { try { return typeof caches !== "undefined" && caches && caches.default ? caches.default : null; } catch (_) { return null; } }
const keyUrl = (ver, name) => `${CACHE_ORIGIN}/${encodeURIComponent(ver)}/${encodeURIComponent(name)}`;
function memGet(k, now) {
  const m = MEM.get(k);
  if (!m) return undefined;
  if (now >= m.exp) { MEM.delete(k); return undefined; }
  MEM.delete(k); MEM.set(k, m);   // LRU: most recently used last
  return m.val;
}
function memSet(k, val, at, exp) {
  MEM.set(k, { at, exp, val });
  while (MEM.size > MEM_MAX) MEM.delete(MEM.keys().next().value);
}

// shared(env, name, ttlSec, loader, opts): the cached value, else loader() (stored unless empty). opts.edge=false keeps it in memory
// only; opts.keep(val) = false also skips storing (e.g. a "0 results" answer or a screen whose HTML was missing).
// MCP r7: opts.global = the key does not carry the deployed Worker version, for data that does not depend on the code (theme counts):
// a deploy no longer makes every colo recount. MCP_CACHE_VERSION still invalidates it by hand.
export const globalVersion = () => MCP_CACHE_VERSION + ".global";
export async function shared(env, name, ttlSec, loader, opts = {}) {
  if (cacheOff(env)) { CACHE_STATS.skip++; return loader(); }
  const ver = opts.global ? globalVersion() : cacheVersion(env), k = ver + "|" + name, now = Date.now();
  const hit = memGet(k, now);
  if (hit !== undefined) { CACHE_STATS.mem++; return hit; }
  const cur = INFLIGHT.get(k);
  if (cur) {
    const r = await joinLoad(cur.p);
    if (r) { CACHE_STATS.join++; return r.val; }
    if (INFLIGHT.get(k) === cur) INFLIGHT.delete(k);   // stuck: stop others from joining it
    const again = memGet(k, Date.now());
    if (again !== undefined) { CACHE_STATS.mem++; return again; }
    const next = INFLIGHT.get(k);                      // another joiner may have started a fresh load already
    const r2 = next && next !== cur ? await joinLoad(next.p) : null;
    if (r2) { CACHE_STATS.join++; return r2.val; }
  }
  const me = { p: null };
  me.p = loadShared(env, ver, k, name, ttlSec, loader, opts, () => INFLIGHT.get(k) === me);
  INFLIGHT.set(k, me);
  later(me.p.catch(() => {}));       // keeps the load alive for the joiners when this caller disconnects
  try { return await me.p; } finally { if (INFLIGHT.get(k) === me) INFLIGHT.delete(k); }
}

// { val } once the running load answers; null when it failed or took longer than JOIN_MS (the caller then loads on its own).
async function joinLoad(p) {
  let timer;
  const late = new Promise((res) => { timer = setTimeout(() => res(null), JOIN_MS); });
  try { return await Promise.race([p.then((val) => ({ val }), () => null), late]); } finally { clearTimeout(timer); }
}

// current() = this load is still the registered one; false after dropShared(), so a load that started before an ingest is not stored.
async function loadShared(env, ver, k, name, ttlSec, loader, opts, current) {
  await null;                          // the caller registers the load first
  const now = Date.now();
  const c = opts.edge === false ? null : edge();
  if (c) {
    try {
      const r = await c.match(keyUrl(ver, name));
      if (r) {
        const box = await r.json();
        if (box && typeof box.at === "number" && now - box.at < ttlSec * 1000 && !isEmptyValue(box.val) && (!opts.keep || opts.keep(box.val))) {
          CACHE_STATS.edge++; if (current()) memSet(k, box.val, box.at, box.at + ttlSec * 1000); return box.val;
        }
      }
    } catch (_) { /* a cache read error is a miss */ }
  }
  const val = await loader();          // throws → nothing stored, the caller handles the error as before
  CACHE_STATS.load++;
  if (isEmptyValue(val) || (opts.keep && !opts.keep(val)) || !current()) return val;
  memSet(k, val, now, now + ttlSec * 1000);
  if (c) {
    const put = async (wait) => {
      try {
        if (wait) await new Promise((r) => setTimeout(r, 0));   // let the answer go out before the (large) stringify
        const m = MEM.get(k); if (wait && (!m || m.val !== val)) return;   // dropped by an ingest meanwhile
        await c.put(keyUrl(ver, name), new Response(JSON.stringify({ at: now, val }), {
          headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${ttlSec}, s-maxage=${ttlSec}` } }));
        CACHE_STATS.put++;
      } catch (_) { /* a cache write error only costs the next caller a reload */ }
    };
    if (WAIT_UNTIL) { const p = put(true); if (!later(p)) await p; } else await put(false);
  }
  return val;
}

// exact(): same as shared(), but the stored value is handed out as a deep copy (callers add UTM tags, next steps etc. in place).
export async function exact(env, name, ttlSec, loader, opts = {}) {
  const v = await shared(env, name, ttlSec, loader, opts);
  return v == null || typeof v !== "object" ? v : structuredClone(v);
}

// In-colo invalidation after an admin write to items (the ingest), so the colo that ran the ingest (and the live checks that
// follow it) sees new rows at once. Other colos see them after one TTL, or at once after the next deploy (new version key).
export async function dropShared(env, names) {
  const ver = cacheVersion(env), c = edge();
  for (const n of names) {
    MEM.delete(ver + "|" + n); INFLIGHT.delete(ver + "|" + n);
    if (c) { try { await c.delete(keyUrl(ver, n)); } catch (_) {} }
  }
}
export function _joinMs(ms) { JOIN_MS = ms; }   // tests only
export function _memClear() { MEM.clear(); INFLIGHT.clear(); for (const k of Object.keys(CACHE_STATS)) CACHE_STATS[k] = 0; }   // tests only
