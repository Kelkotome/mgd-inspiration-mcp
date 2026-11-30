// typo-b25 (30-Nov-2026): typography batch B25 (35 pairing guides) in get_font_pairing, plus one alias line in font_pairing.js
//  (fold-in Wix Madefor Text -> Wix Madefor Display, named in the B25 guide's "Also covers" note).
//  1. The B25 pairing guides (deploy-bundle-2026-11-25/fonts-b25, built by typo_publish/build_typo_mcp.py on BASE): exact hits,
//     page = the batch slug, 5 pairs each. Every BASE entry is byte-identical (lines only added), and every BASE answer that cited a
//     guide (exact / alias / prefix / variant) is unchanged.
//  2. Siblings with their own guides stay separate (Kosugi vs Kosugi Maru, Gowun Dodum vs Gowun Batang, Yuji Mai vs Yuji Syuku, Tiro Bangla vs Tiro Devanagari Sanskrit, plus the B24 list).
// Run: node --no-warnings tests/typo_b25.test.mjs   (BASE = 3e9189b = typo-b24-mcp, so B25 stacks on B24)
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert"; import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
const BASE = process.env.TB25_BASE || "3e9189b";
const BUNDLE = process.env.TB25_BUNDLE || path.join(process.env.HOME, "Downloads/EtiennAubertBonn/deploy-bundle-2026-11-25");
const src = path.resolve("src"), tmp = path.join(src, "_typo_b25_test.mjs"), baseFile = path.join(src, "_typo_b25_base.mjs");
const DATA_TEXT = fs.readFileSync(path.join(src, "font_pairings.json"), "utf8");
const DATA = JSON.parse(DATA_TEXT);
const inline = (code, json) => code.replace('import PAIRINGS from "./font_pairings.json";', "const PAIRINGS = " + json + ";");
const git = (f) => execFileSync("git", ["show", `${BASE}:src/${f}`], { encoding: "utf8", maxBuffer: 64 << 20 });
for (const f of ["font_pairings_curated.js", "gf_meta.js", "search_extras.js", "arg_alias.js", "font_alternatives.js"])
  assert.equal(git(f), fs.readFileSync(path.join(src, f), "utf8"), `${f} changed since ${BASE} (only font_pairing.js and the data change)`);
{ // font_pairing.js: only the typo-b25 alias lines are added to BASE (nothing removed)
  const d = execFileSync("git", ["diff", "-U0", BASE, "--", "src/font_pairing.js"], { encoding: "utf8" }).split("\n").filter((l) => /^[+-](?![+-])/.test(l));
  const minus = d.filter((l) => l[0] === "-"), plus = d.filter((l) => l[0] === "+");
  assert.ok(minus.length === 0, "font_pairing.js: no BASE line removed or changed");
  assert.ok(plus.length <= 2 && plus.every((l) => /typo-b25|wixmadefortext: "wixmadefordisplay"/.test(l)), "font_pairing.js: added lines are the typo-b25 alias only");
}
fs.writeFileSync(tmp, inline(fs.readFileSync(path.join(src, "font_pairing.js"), "utf8"), DATA_TEXT));
fs.writeFileSync(baseFile, inline(git("font_pairing.js"), git("font_pairings.json")));
let n = 0;
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); n++; };
try {
  const { fontPairing } = await import(pathToFileURL(tmp));
  const { fontPairing: baseFP } = await import(pathToFileURL(baseFile));
  const { GF_META } = await import(pathToFileURL(path.join(src, "gf_meta.js")));
  const sc = (f, x) => fontPairing({ font: f, ...(x || {}) }).structuredContent;
  const txt = (f, x) => fontPairing({ font: f, ...(x || {}) }).content[0].text;
  const BASE_TEXT = git("font_pairings.json"), BASE_DATA = JSON.parse(BASE_TEXT);
  const key = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const GFM = new Map(GF_META.split("\n").filter(Boolean).map((l) => { const [family, c, stroke, script] = l.split("|"); return [key(family), { family, c, script }]; }));

  // 0. existing entries byte-identical in the file itself: the new file is the old one with lines only added
  const oldLines = BASE_TEXT.split("\n"), newLines = DATA_TEXT.split("\n");
  let j = 0;
  for (const l of newLines) if (j < oldLines.length && l === oldLines[j]) j++;
  ok(j === oldLines.length, `every BASE line is kept in order (matched ${j} of ${oldLines.length})`);
  for (const k of Object.keys(BASE_DATA)) ok(JSON.stringify(DATA[k]) === JSON.stringify(BASE_DATA[k]), `${k}: data unchanged`);

  // 1. the B25 guides (plan rows without "held"). MCP_HELD: published guides kept OUT of this data (none in B25). B8's Waiting for the
  //    Sunrise stays held (fontKey() strips the stop word "for"), so it must still be absent.
  const MCP_HELD = new Set([]);
  ok(!("waiting for the sunrise" in DATA), "Waiting for the Sunrise: still held out of the data");
  const plan = ["fonts-b25"].flatMap((b) => JSON.parse(fs.readFileSync(path.join(BUNDLE, b, "src", "plan.json"), "utf8")).filter((r) => r.kind === "pairing" && !("held" in r) && !MCP_HELD.has(r.title)).map((r) => ({ ...r, batch: b })));
  const NEW = plan.length;
  ok(NEW > 0, `fonts-b25: ${NEW} pairing rows`);
  ok(Object.keys(DATA).length === Object.keys(BASE_DATA).length + NEW, `${Object.keys(BASE_DATA).length} + ${NEW} guide fonts (got ${Object.keys(DATA).length})`);
  ok(Object.keys(DATA).filter((k) => !(k in BASE_DATA)).length === NEW, `${NEW} new keys`);
  const pairs = Object.values(DATA).reduce((a, v) => a + v.pairs.length, 0);
  ok(pairs === Object.values(BASE_DATA).reduce((a, v) => a + v.pairs.length, 0) + 5 * NEW, `${5 * NEW} new pairs (total ${pairs})`);
  for (const row of plan) {
    const page = `https://madegooddesigns.com/${row.slug}/`;
    for (const q of [row.title, row.title.toUpperCase(), `${row.title} font pairings`, `what goes with ${row.title}`]) {
      const s = sc(q);
      ok(s.font === row.title && s.page === page && s.match === "exact" && s.pairs.length === 5, `${q}: exact hit on ${page} (got ${s.match} ${s.font} ${s.page})`);
    }
    ok(txt(row.title).startsWith(`5 pairing(s) for ${row.title}. Source: ${page}`), `${row.title}: first line cites ${page}`);
    const v = DATA[row.title.toLowerCase()];
    ok(v && v.pairs.every((p) => p.heading === row.title || p.body === row.title), `${row.title}: every pair includes the font`);
    ok(v && v.pairs.every((p) => p.why && p.why.length >= 20 && p.why.length <= 262), `${row.title}: why lines present`);
    ok(v && v.pairs.every((p) => p.heading_gf && p.body_gf), `${row.title}: every partner is a Google Fonts family`);
    ok(v && v.about && v.about.category && v.about.designers.length > 0, `${row.title}: about block`);
    ok(v && v.pairs.every((p) => p.heading !== p.body), `${row.title}: no self-pair`);
  }
  ok(!Object.values(DATA).some((v) => /-font-alternatives\/|-vs-|google-fonts\/|typography\/|transitional-serif|what-is-a-glyph|oldstyle-numerals|ascender/.test(v.page || "")), "vein articles never feed get_font_pairing");

    // 2. siblings with their own guides stay separate
  for (const [q, want] of [["Kosugi Maru", "Kosugi Maru"], ["Gowun Batang", "Gowun Batang"], ["Yuji Syuku", "Yuji Syuku"], ["Tiro Devanagari Sanskrit", "Tiro Devanagari Sanskrit"], ["Radio Canada", "Radio Canada"], ["Mali", "Mali"], ["Play", "Play"], ["IBM Plex Sans", "IBM Plex Sans"], ["Red Hat Display", "Red Hat Display"], ["Red Hat Text", "Red Hat Text"], ["IM Fell English", "IM Fell English"], ["IM Fell DW Pica", "IM Fell DW Pica"], ["Libre Caslon Text", "Libre Caslon Text"], ["Dokdo", "Dokdo"], ["Funnel Display", "Funnel Display"], ["Island Moments", "Island Moments"]]) {
    const s = sc(q), b = baseFP({ font: q }).structuredContent;
    ok(s.font === want && s.page === b.page, `${q}: still its own guide (got ${s.match} ${s.font} ${s.page})`);
  }

  // 3. typo-b25 routing: the fold-in by alias; B24 routing unchanged (fold-ins, word-boundary prefix, longest guide first)
  for (const [q, want, how] of [["Wix Madefor Text", "Wix Madefor Display", "alias"], ["Wix Madefor Display", "Wix Madefor Display", "exact"], ["Slabo 13px", "Slabo 27px", "alias"],
                                ["BIZ UDGothic", "BIZ UDPGothic", "alias"], ["Playfair Display SC", "Playfair Display", "prefix"], ["Send Flowers", "Send Flowers", "exact"],
                                ["Kosugi", "Kosugi", "exact"], ["Kosugi Maru", "Kosugi Maru", "exact"], ["Rochester", "Rochester", "exact"]]) {
    const s = sc(q);
    ok(s.font === want && s.match === how, `${q}: want ${how} ${want} (got ${s.match} ${s.font})`);
  }

  // 5. regression vs BASE: every Google family, every BASE partner and guide font
  const names = new Set([...[...GFM.values()].map((m) => m.family), ...Object.values(BASE_DATA).flatMap((v) => [v.font, ...v.pairs.flatMap((p) => [p.heading, p.body])])]);
  const newFonts = new Set(plan.map((r) => r.title));
  // B14: Matemasie was answered by BASE with the Mate guide by prefix (a false fold: different family); its own B14 guide now answers
  const SUPERSEDED = new Set([]);
  // typo-b25: guide answers that change on purpose: none expected (filled in from the run if a BASE prefix answer is superseded by an own guide).
  const INTENDED = {};
  const NEW_NOT_EXACT = new Set(["Wix Madefor Text"]);   // the only queries a new guide may answer by alias / prefix
  const changed = {};
  for (const q of names) {
    const b = baseFP({ font: q }), c = fontPairing({ font: q });
    if (JSON.stringify(b) === JSON.stringify(c)) continue;
    const bs = b.structuredContent, cs = c.structuredContent;
    if (!bs.match && !cs.match && bs.font === null)
      ok(b.content[0].text.replace(/\d+ fonts have pairing guides/, "") === c.content[0].text.replace(/\d+ fonts have pairing guides/, ""), `${q}: zero answer differs beyond the guide count`);
    if (Object.prototype.hasOwnProperty.call(INTENDED, q)) {
      const w = INTENDED[q];
      ok(w.startsWith("!") ? cs.font !== w.slice(1) : `${cs.match} ${cs.font}` === w, `${q}: intended change to ${w} (got ${cs.match} ${cs.font})`);
      (changed["intended (typo-b25)"] = changed["intended (typo-b25)"] || []).push(q); continue;
    }
    if (newFonts.has(cs.font) && cs.match !== "exact") ok(NEW_NOT_EXACT.has(q), `${q}: answered by new guide ${cs.font} via ${cs.match} (not on the list)`);
    const oldGuide = bs.page && ["exact", "alias", "prefix", "variant"].includes(bs.match);
    // a font that BASE folded into a bigger family by prefix (Cormorant Infant -> Cormorant, Lobster Two -> Lobster) and that now has its
    // own B14 guide answers with that guide: the one intended supersession, listed so a new one fails loudly
    const superseded = bs.match === "prefix" && cs.match === "exact" && newFonts.has(cs.font) && SUPERSEDED.has(q);
    ok(!oldGuide || superseded, `${q}: BASE cited ${bs.page} (${bs.match}); the answer must not change`);
    if (superseded) { (changed["own guide supersedes prefix"] = changed["own guide supersedes prefix"] || []).push(q); continue; }
    const why = newFonts.has(cs.font) && cs.page ? `new guide (${cs.match})` : cs.match === "similar" && bs.match === "similar" ? "similar: new guides" : `${bs.match || "zero"} -> ${cs.match || "zero"}`;
    (changed[why] = changed[why] || []).push(q);
  }
  for (const q of ["Poppins", "Montserrat", "Playfair Display", "Trajan", "Onest", "Garamond", "Inter", "Zilla Slab", "Zilla Slab Highlight", "Arvo"])
    ok(JSON.stringify(baseFP({ font: q })) === JSON.stringify(fontPairing({ font: q })), `${q}: unchanged`);
  const allowed = (k) => /^intended \(typo-b25\)$|^own guide supersedes prefix$|^new guide|^similar: |^similar -> partner$|^partner -> partner$|^zero -> zero$|^zero -> partner$|^zero -> similar$/.test(k);
  for (const [k, v] of Object.entries(changed)) ok(allowed(k), `unexpected change kind "${k}": ${v.slice(0, 8).join(", ")}`);
  console.log("changed vs BASE:", Object.entries(changed).map(([k, v]) => `${k}: ${v.length}`).join("; "));
} finally {
  fs.unlinkSync(tmp); fs.unlinkSync(baseFile);
}
if (fails.length) { console.log(fails.slice(0, 40).join("\n")); assert.fail(`${fails.length} of ${n} assertions failed`); }
console.log(`ok ${n} assertions`);
