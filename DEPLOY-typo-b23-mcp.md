# typo-b23 MCP change set: deploy and rollback

Branch `typo-b23-mcp` (worktree `~/Downloads/EtiennAubertBonn/mgd-inspiration-typo-b23`), cut 30-Nov-2026 from **origin/museum-collection-2026-10 at 362a959**
(carries typo-b22, deployed as Worker a80a9971). Local commit only. Not pushed, nothing deployed; no D1, R2 or vars change.

**Do not deploy until fonts-b23 is published** (`livecheck_typo.py fonts-b23` 35/35). typo-b22 is already deployed (typo_b22.log "mcp-b22: deployed").

## What changes
B23 has no single-font pairing guides (3 script hubs + 32 free-alternatives pages), so `font_pairings.json` is unchanged.
- `src/font_alternatives.js` (regenerated): 176 free-alternatives pages (144 up to B22 + 32 B23), built by
  `deploy-bundle-2026-11-25/fonts-b23/src/build_mcp_alts.py src/font_alternatives.js` (B23 copy: adds aliases PP Editorial New, PP Monument Extended,
  PP Migra, ITC Frankfurter, ITC Aachen, ITC Eras / Eras ITC, Kunstler Script ITC, ITC Freestyle Script, Clearview Hwy, Johnston100, Tekton Pro,
  Rosewood Std, Neuland Inline, Memphis LT, Antique Olive Std, Shelley Allegro/Volante Script, Data70).
- `src/font_pairing.js`: one rule in `prefixIsOtherFont`. The forward-prefix case: a query that is exactly an alternatives entry and only a shorter
  start of a guide's name is another typeface. Before (with the B23 data): "Gordita" answered with the Gorditas guide, "Museo" with MuseoModerno.
  After: their alternatives pages. Gorditas and MuseoModerno themselves are unchanged.
- Changed vs BASE (all Google families + every guide/partner font + the 176 names): 27 zero -> alternatives, 1 fuzzy (Tekton), 2 partner + alternatives
  (Akkurat, Big Caslon), 2 prefix -> alternatives (Gordita, Museo). Nothing else.

## Tests (local, 30-Nov)
- `tests/typo_b23.test.mjs`: ok, 3,594 assertions (BASE 362a959; re-runs build_mcp_alts.py and requires an identical file).
- `tests/fp_r2.test.mjs` ok 25,605; `tests/fp_partner.test.mjs` ok; `tests/app_feed.test.mjs` 41 ok.
- Expected failure: `tests/typo_b22.test.mjs` pins font_alternatives.js to the B22 build (same pattern as earlier batches).

## Deploy (after fonts-b23 publishes): `deploy-bundle-2026-11-09/mcp_b23_after.sh` in the background (waits for "b23: end" + 35/35 in typo_b23.log
and "mcp-b22: deployed" in typo_b22.log; merge origin, abort on conflict, tests, ff push, rollback id to deploy-bundle-2026-11-25/typo_b23_prev_version,
deploy, live check: get_font_pairing Frankfurter -> frankfurter-font-alternatives).
## Rollback
`npx wrangler rollback $(cat ../deploy-bundle-2026-11-25/typo_b23_prev_version)` (expected a80a9971 unless something deployed since); locally `git revert <sha>`.
