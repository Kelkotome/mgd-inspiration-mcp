// 2026-12-01: newspaper paper sizes + image_size_calculator target-only input (from MCP failed-call log).
import { callTools49Tool } from "../src/mcp_tools49.js";
import { callTools45Tool } from "../src/mcp_tools45.js";
let pass = 0, fail = 0;
const t = (name, ok, extra = "") => { console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + extra)); ok ? pass++ : fail++; };
const txt = (r) => (r.content || []).map((c) => c.text || "").join("\n");

let r = await callTools49Tool("get_paper_sizes", { query: "broadsheet" });
t("broadsheet resolves", !r.isError && /597 × 749 mm/.test(txt(r)), txt(r).slice(0, 200));
t("broadsheet says nominal", /Nominal/.test(txt(r)));
r = await callTools49Tool("get_paper_sizes", { query: "berliner" });
t("berliner 315 × 470", !r.isError && /315 × 470 mm/.test(txt(r)), txt(r).slice(0, 200));
r = await callTools49Tool("get_paper_sizes", { family: "Newspaper" });
t("Newspaper family lists 5", !r.isError && ["Broadsheet", "US broadsheet", "Nordic", "Rhenish", "Berliner"].every((n) => txt(r).includes(n)), txt(r).slice(0, 300));
r = await callTools49Tool("get_paper_sizes", { query: "tabloid newspaper" });
t("tabloid newspaper → Tabloid 11x17", !r.isError && /\*\*Tabloid\*\*/.test(txt(r)), txt(r).slice(0, 200));
r = await callTools49Tool("get_paper_sizes", { query: "A4" });
t("A4 unchanged", !r.isError && /210 × 297 mm/.test(txt(r)));
r = await callTools49Tool("get_paper_sizes", { query: "tabloid" });
t("tabloid still exact", !r.isError && /\*\*Tabloid\*\*/.test(txt(r)));

r = await callTools45Tool("image_size_calculator", { width: 960, height: 540, lock_aspect: true });
t("target-only 960x540 → info", !r.isError && /16:9/.test(txt(r)) && /source_width/.test(txt(r)), txt(r).slice(0, 200));
r = await callTools45Tool("image_size_calculator", { width: 1, height: 1 });
t("1x1 → info, no crash", !r.isError, txt(r).slice(0, 200));
r = await callTools45Tool("image_size_calculator", {});
t("nothing → still error", r.isError);
r = await callTools45Tool("image_size_calculator", { source_width: 1920, source_height: 1080, width: 960 });
t("normal resize unchanged", !r.isError && /960 × 540/.test(txt(r)), txt(r).slice(0, 200));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
