// typo-b23 (30-Nov-2026): DATA-ONLY update of the get_font_pairing alternatives answers (typo-b22 code, deployed a80a9971) for the
//  B23 free-alternatives pages (32 planned: Brittany Signature, Frankfurter, Editorial New ... Kunstler Script). B23 has no pairing guides.
//  0. Scope: every src file used by font_pairing.js is unchanged since BASE except font_pairing.js (one prefixIsOtherFont rule: a query that
//     is exactly an alternatives entry and a shorter start of a guide name, e.g. "Gordita" vs the Gorditas guide, "Museo" vs MuseoModerno, is another typeface);
//     src/font_alternatives.js equals a fresh fonts-b23/src/build_mcp_alts.py run over the typography batches (B1-B23).
//  1-4: as typo_b22 (data, positives incl. B23 aliases, negatives, regression vs BASE: only B23 alternatives fonts may change).
//     Changed kinds allowed: zero / fuzzy / partner / prefix (Gordita, Museo only) -> alternatives.
// Run: node --no-warnings tests/typo_b23.test.mjs   (BASE = 362a959 = origin/museum-collection-2026-10 with typo-b22 deployed)
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert"; import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process"; import os from "node:os";
const BASE = process.env.TB23_BASE || "362a959";
const BUNDLE = process.env.TB23_BUNDLE || path.join(process.env.HOME, "Downloads/EtiennAubertBonn/deploy-bundle-2026-11-25");
const src = path.resolve("src"), tmp = path.join(src, "_typo_b23_test.mjs"), baseFile = path.join(src, "_typo_b23_base.mjs");
const PAIR_TEXT = fs.readFileSync(path.join(src, "font_pairings.json"), "utf8");
const ALT_TEXT = fs.readFileSync(path.join(src, "font_alternatives.js"), "utf8");
const ALT = JSON.parse(ALT_TEXT.replace(/^\/\/.*\n/, "").replace(/^export default /, "").replace(/;\s*$/, "")), DATA = JSON.parse(PAIR_TEXT);
const git = (f) => execFileSync("git", ["show", `${BASE}:src/${f}`], { encoding: "utf8", maxBuffer: 64 << 20 });
for (const f of ["font_pairings.json", "font_pairings_curated.js", "gf_meta.js", "search_extras.js", "arg_alias.js"])
  assert.equal(git(f), fs.readFileSync(path.join(src, f), "utf8"), `${f} changed since ${BASE} (B23 changes only font_alternatives.js + one prefixIsOtherFont rule in font_pairing.js)`);
// fresh build of the data from the batches must equal the committed file
const fresh = path.join(os.tmpdir(), `typo_b23_alts_${process.pid}.js`);
execFileSync("python3", ["-I", path.join(BUNDLE, "fonts-b23", "src", "build_mcp_alts.py"), fresh], { encoding: "utf8" });
assert.equal(fs.readFileSync(fresh, "utf8"), ALT_TEXT, "src/font_alternatives.js differs from a fresh build_mcp_alts.py run (rebuild it)");
fs.unlinkSync(fresh);
const inline = (code, pj, aj) => code.replace('import PAIRINGS from "./font_pairings.json";', "const PAIRINGS = " + pj + ";")
  .replace('import ALTERNATIVES from "./font_alternatives.js";', "const ALTERNATIVES = " + aj + ";");
fs.writeFileSync(tmp, inline(fs.readFileSync(path.join(src, "font_pairing.js"), "utf8"), PAIR_TEXT, JSON.stringify(ALT)));
const BASE_ALT = git("font_alternatives.js");
fs.writeFileSync(baseFile, inline(git("font_pairing.js"), git("font_pairings.json"), JSON.stringify(JSON.parse(BASE_ALT.replace(/^\/\/.*\n/, "").replace(/^export default /, "").replace(/;\s*$/, "")))));
let n = 0;
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); n++; };
try {
  const { fontPairing } = await import(pathToFileURL(tmp));
  const { fontPairing: baseFP } = await import(pathToFileURL(baseFile));
  const { GF_META } = await import(pathToFileURL(path.join(src, "gf_meta.js")));
  const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const GFK = new Set(GF_META.split("\n").filter(Boolean).map((l) => key(l.split("|")[0])));
  const GUIDE = new Set(Object.values(DATA).filter((v) => v.page).map((v) => key(v.font)));
  const sc = (f) => fontPairing({ font: f }).structuredContent;

  // 1. data
  const rows = [];
  for (let b = 1; b <= 23; b++) {
    const pf = path.join(BUNDLE, `fonts-b${b}`, "src", "plan.json");
    if (!fs.existsSync(pf)) continue;
    for (const r of JSON.parse(fs.readFileSync(pf, "utf8"))) if (r.vtype === "alternatives" && !("held" in r) && r.paid && r.paid.length) rows.push({ ...r, b });
  }
  const N23 = Number(process.env.TB23_N || 32);
  ok(rows.filter((r) => r.b === 23).length === N23, `${N23} B23 alternatives rows (got ${rows.filter((r) => r.b === 23).length})`);
  ok(ALT.length === rows.length, `${rows.length} entries (got ${ALT.length})`);
  for (const r of rows) {
    const e = ALT.find((x) => x.font === r.paid[0]);
    ok(e && e.page === `https://madegooddesigns.com/${r.slug}/`, `${r.paid[0]}: page ${r.slug}`);
    if (!e) continue;
    ok(e.lookalikes.length >= 5 && e.lookalikes.every((x) => GFK.has(key(x))), `${e.font}: 5+ Google Fonts look-alikes`);
    ok(!GFK.has(key(e.font)), `${e.font}: not a Google family`);
  }

  // 2. positives. A font answered by a guide in BASE (exact / alias / prefix / variant) keeps that guide answer: Georgia has its own
  //    guide, and BASE answers "Sofia Pro" with the Sofia guide by prefix. Listed so that a new one fails loudly.
  const GUIDED = new Set(["Georgia", "Sofia Pro"]);
  const PREFIX_FIX = new Set(["Gordita", "Museo"]);   // BASE: forward prefix to the Gorditas / MuseoModerno guides; B23: their alternatives pages (typo-b23 rule)
  for (const e of ALT) {
    const bs = baseFP({ font: e.font }).structuredContent;
    const guided = !!(bs.page && ["exact", "alias", "prefix", "variant"].includes(bs.match));
    ok(guided === (GUIDED.has(e.font) || PREFIX_FIX.has(e.font)), `${e.font}: guide-answered in BASE = ${guided} (expected ${GUIDED.has(e.font) || PREFIX_FIX.has(e.font)})`);
    if (guided && PREFIX_FIX.has(e.font)) ok(bs.match === "prefix", `${e.font}: BASE prefix match (got ${bs.match})`);
    if (guided && !PREFIX_FIX.has(e.font)) { ok(JSON.stringify(baseFP({ font: e.font })) === JSON.stringify(fontPairing({ font: e.font })), `${e.font}: guide answer unchanged`); continue; }
    for (const q of [e.font, e.font.toUpperCase(), `${e.font} font`, ...(e.aliases || [])]) {
      const s = sc(q);
      ok((s.match === "alternatives" || s.match === "partner") && s.alternatives_page === e.page, `${q}: cites ${e.page} (got ${s.match} ${s.alternatives_page})`);
      if (s.match !== "alternatives") continue;
      ok(s.font === e.font && s.page === null && JSON.stringify(s.lookalikes) === JSON.stringify(e.lookalikes), `${q}: font + look-alikes`);
      ok(s.pairs.every((p) => p.page && e.lookalikes.includes(p.lookalike) && (p.heading === p.lookalike || p.body === p.lookalike)), `${q}: pairs only from look-alike guides`);
      const t = fontPairing({ font: q }).content[0].text;
      ok(t.startsWith(`No pairing guide for ${e.font}. Free Google Fonts look-alikes for ${e.font}`) && t.includes(e.page), `${q}: first line cites the page`);
      ok(!/^0 [^\n]*result/.test(t), `${q}: not a zero answer`);
    }
  }
  for (const [q, want] of [["ITC Kabel", "Kabel"], ["OCR A Extended", "OCR-A"], ["OCR-B", "OCR-A"], ["Bauhaus 93", "ITC Bauhaus"], ["Edwardian Script", "Edwardian Script ITC"],
    ["Kristen", "Kristen ITC"], ["Curlz", "Curlz MT"], ["Neue Haas Grotesk Display", "Neue Haas Grotesk"], ["Trade Gothic LT Std", "Trade Gothic"], ["Sabon Next", "Sabon"]]) {
    const s = sc(q);
    ok(s.font === want || (s.alternatives_page && ALT.find((x) => x.font === want)?.page === s.alternatives_page), `${q} -> ${want} (got ${s.match} ${s.font})`);
  }

  // 2b. B23 aliases / edition names
  for (const [q, want] of [["PP Editorial New", "Editorial New"], ["PP Monument Extended", "Monument Extended"], ["ITC Frankfurter", "Frankfurter"],
    ["ITC Eras", "Eras"], ["Kunstler Script ITC", "Kunstler Script"], ["Clearview Hwy", "Clearview"], ["Tekton Pro", "Tekton"], ["Data70", "Data 70"],
    ["Lucida Console", "Lucida Console"], ["Berkeley Mono", "Berkeley Mono"], ["Big Caslon", "Big Caslon"], ["Hoefler Text", "Hoefler Text"], ["Museo", "Museo"]]) {
    if (!ALT.find((x) => x.font === want)) continue;   // a held B23 row
    const s = sc(q);
    ok(s.font === want || (s.alternatives_page && ALT.find((x) => x.font === want)?.page === s.alternatives_page), `${q} -> ${want} (got ${s.match} ${s.font})`);
  }
  for (const q of ["Museo Sans", "Caslon", "Lucida Grande", "Lucida Handwriting", "Lucida Calligraphy", "Arial", "Inter", "Gotham", "Consolas", "Menlo", "MuseoModerno", "Libre Caslon Text", "Gill Sans"]) {
    const s = sc(q), b23 = new Set(rows.filter((r) => r.b === 23).map((r) => `https://madegooddesigns.com/${r.slug}/`));
    ok(!b23.has(s.alternatives_page), `${q}: must not cite a B23 page (got ${s.alternatives_page})`);
  }

  // 3. negatives
  for (const q of ["Hobonichi", "Courier", "Seasonal", "Poppins", "Inter", "Georgia", "Trajan", "Garamond", "Montserrat", "Anton", "Cinzel", "Fraunces", "Gotham", "Helvetica"]) {
    const s = sc(q);
    ok(s.match !== "alternatives" && !s.alternatives_page, `${q}: no alternatives answer (got ${s.match} ${s.alternatives_page})`);
  }
  for (const l of GF_META.split("\n").filter(Boolean)) {
    const fam = l.split("|")[0], s = sc(fam);
    if (s.match === "alternatives" || s.alternatives_page) ok(false, `${fam} (Google family) got an alternatives answer`);
  }

  // 4. regression vs BASE
  const altKeys = new Set(ALT.flatMap((e) => [e.font, ...(e.aliases || [])]).map(key));
  const names = new Set([...GF_META.split("\n").filter(Boolean).map((l) => l.split("|")[0]), ...Object.values(DATA).flatMap((v) => [v.font, ...v.pairs.flatMap((p) => [p.heading, p.body])]),
    ...ALT.map((e) => e.font)]);
  const changed = {};
  for (const q of names) {
    const b = baseFP({ font: q }), c = fontPairing({ font: q });
    if (JSON.stringify(b) === JSON.stringify(c)) continue;
    const bs = b.structuredContent, cs = c.structuredContent;
    const kind = `${bs.match || "zero"} -> ${cs.match || "zero"}${cs.alternatives_page ? " + alternatives" : ""}`;
    ok(altKeys.has(key(q)) || cs.alternatives_page, `${q}: changed (${kind}) but is not an alternatives font`);
    ok(!(bs.page && ["exact", "alias", "prefix", "variant"].includes(bs.match)) || (PREFIX_FIX.has(q) && bs.match === "prefix"), `${q}: BASE cited guide ${bs.page} (${bs.match}); must not change`);
    (changed[kind] = changed[kind] || []).push(q);
  }
  const b23fonts = new Set(rows.filter((r) => r.b === 23).flatMap((r) => { const e = ALT.find((x) => x.font === r.paid[0]); return [r.paid[0], ...((e && e.aliases) || [])]; }).map(key));
  for (const v of Object.values(changed)) for (const q of v) ok(b23fonts.has(key(q)), `${q}: changed vs BASE but is not a B23 font`);
  const allowed = (k) => /^(zero|fuzzy|similar|partner|prefix|undefined) -> (alternatives|partner) \+ alternatives$/.test(k);
  for (const [k, v] of Object.entries(changed)) ok(allowed(k), `unexpected change kind "${k}": ${v.slice(0, 8).join(", ")}`);
  console.log("changed vs BASE:", Object.entries(changed).map(([k, v]) => `${k}: ${v.length}${v.length <= 12 ? " (" + v.join(", ") + ")" : ""}`).join("; "));
} finally {
  fs.unlinkSync(tmp); fs.unlinkSync(baseFile);
}
if (fails.length) { console.log(fails.slice(0, 40).join("\n")); assert.fail(`${fails.length} of ${n} assertions failed`); }
console.log(`ok ${n} assertions, ${ALT.length} alternatives pages`);
