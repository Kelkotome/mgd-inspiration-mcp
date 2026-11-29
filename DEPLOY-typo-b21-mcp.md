# typo-b21 MCP change set: deploy and rollback

Branch `typo-b21-mcp` (worktree `~/Downloads/EtiennAubertBonn/mgd-inspiration-typo-b21`), cut 29-Nov-2026 from **origin/museum-collection-2026-10 at 85ee45b**
(carries typo-b20, deployed as Worker 475b93c1). Local commit only. Not pushed, nothing deployed; no D1, R2 or vars change.

**Do not deploy until fonts-b21 is published** (`livecheck_typo.py fonts-b21` 35/35). typo-b20 is already deployed (typo_b20.log "mcp-b20: deployed").

## What changes
B21 has no single-font pairing guides (7 script/language hubs + 28 free-alternatives pages), so `font_pairings.json` is unchanged.
- `src/font_alternatives.js` (regenerated): 110 free-alternatives pages B3-B21 (82 up to B20 + 28 B21), built by
  `deploy-bundle-2026-11-25/fonts-b21/src/build_mcp_alts.py src/font_alternatives.js` (B21 copy: adds aliases ITC Avant Garde Gothic, Twentieth Century,
  Arial Rounded MT Bold, Berlin Sans FB, Bradley Hand ITC, ITC Souvenir, Plantin MT, Centaur MT, Snap).
- `src/font_pairing.js`: one rule (`prefixIsOtherFont`). A prefix guide match gives way to an exact alternatives entry when the rest of the name is
  not an edition word. Before: "Interstate" answered with the Inter guide (key starts with "inter"). After: its alternatives page. "Sofia Pro"
  (rest "pro") keeps the Sofia guide answer, as typo-b20 decided.
- Changed vs BASE (all Google families + every guide/partner font + the 110 names): 25 zero -> alternatives, 1 fuzzy -> alternatives (Gabriola),
  1 partner -> partner + look-alikes (Plantin), 1 prefix -> alternatives (Interstate). Nothing else.

## Tests (local, 29-Nov)
- `tests/typo_b21.test.mjs`: ok, 2,178 assertions (BASE 85ee45b; re-runs build_mcp_alts.py and requires an identical file).
- `tests/fp_r2.test.mjs` ok 25,605; `tests/fp_partner.test.mjs` ok; `tests/app_feed.test.mjs` 41 ok.
- Expected failure: `tests/typo_b20.test.mjs` pins font_alternatives.js to the B20 build (same pattern as earlier batches).

## Deploy (after fonts-b21 publishes): `deploy-bundle-2026-11-09/mcp_b21_after.sh` in the background (waits for "b21: end" + 35/35 in typo_b21.log
and "mcp-b20: deployed" in typo_b20.log; merge origin, abort on conflict, tests, ff push, rollback id to deploy-bundle-2026-11-25/typo_b21_prev_version,
deploy, live check: get_font_pairing Whitney -> whitney-font-alternatives).
## Rollback
`npx wrangler rollback $(cat ../deploy-bundle-2026-11-25/typo_b21_prev_version)` (expected 475b93c1 unless something deployed since); locally `git revert <sha>`.
