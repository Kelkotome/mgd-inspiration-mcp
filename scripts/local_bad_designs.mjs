// Local preview of the Made Bad Designs pages without Cloudflare: node scripts/local_bad_designs.mjs <out dir> [port]
import http from "node:http"; import fs from "node:fs"; import { badDesignsRoute } from "../src/bad_designs.js";
const [dir, port = 8791] = process.argv.slice(2), base = "/inspiration";
const env = { BUCKET: { get: async (k) => { const f = dir + "/" + k.replace(/^bad\//, ""); if (!fs.existsSync(f)) return null; const b = fs.readFileSync(f); return { body: b, httpEtag: '"x"', text: async () => b.toString() }; } } };
const H = { escHtml: (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), GTAG: "", themeify: (x) => x, edgeCache: (r, c, t, f) => f() };
http.createServer(async (q, a) => { const p = new URL(q.url, "http://x").pathname.replace(base, "") || "/"; const r = await badDesignsRoute(p, { method: "GET" }, env, {}, base, H); if (!r) { a.writeHead(404); return a.end(); } a.writeHead(r.status, Object.fromEntries(r.headers)); a.end(Buffer.from(await r.arrayBuffer())); }).listen(+port, "127.0.0.1", () => console.log("ready " + port));
