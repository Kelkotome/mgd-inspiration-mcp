// 15-Dec-2026: get_mockup_print_area product "business card" (failed call 12-15 from claude.ai)
import { isMockup73Call, callMockup73, extendMockupDefs, normMockupProduct } from "../src/mcp_tools73.js";
let pass = 0, fail = 0; const t = (n, c) => { if (c) pass++; else { fail++; console.log("FAIL", n); } };
const txt = (r) => (r.content || [{}])[0].text || "";
for (const p of ["business card", "Business Cards", "bcard", "card", "name card", "visiting card"]) t("routes " + p, isMockup73Call("get_mockup_print_area", { product: p }) && normMockupProduct(p) === "bcard");
let r = callMockup73({ product: "business card" }); t("all sizes", !r.isError && /US \/ Canada 3\.5 × 2 in: 3\.5 × 2 in/.test(txt(r)) && /Europe 85 × 55 mm/.test(txt(r)) && /Japan/.test(txt(r)) && /Square/.test(txt(r)));
t("px at 300", /1,050 × 600 px at 300 dpi; with bleed 1,125 × 675 px/.test(txt(r)));
t("page link", /business-card-mockup\//.test(txt(r)));
r = callMockup73({ product: "business card", size: "eu", orient: "portrait" }); t("eu portrait", !r.isError && /Europe 85 × 55 mm: 2\.17 × 3\.35 in/.test(txt(r)) && r.structuredContent?.areas?.length === 1 || /2\.17 × 3\.35/.test(txt(r)));
r = callMockup73({ product: "business card", orient: "sideways" }); t("bad orient errors", r.isError);
r = callMockup73({ product: "business card", size: "credit card" }); t("unknown size lists all", !r.isError && /is not one of us, eu, jp, square/.test(txt(r)));
const defs = extendMockupDefs([{ name: "get_mockup_print_area", description: "x.", inputSchema: { properties: { product: { enum: ["tshirt"] }, area: { description: "a. Omit for all." }, size: { description: "s. Omit for all." } } } }]);
t("enum has bcard", defs[0].inputSchema.properties.product.enum.includes("bcard"));
r = callMockup73({ product: "flyer", size: "a5" }); t("flyer unchanged", !r.isError && !/with bleed .* px;/.test(txt(r).split("\n")[1] || ""));
console.log(`${pass}/${pass + fail} passed`); if (fail) process.exit(1);
