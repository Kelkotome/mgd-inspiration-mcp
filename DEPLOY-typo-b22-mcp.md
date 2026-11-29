# typo-b22 MCP change set: deploy and rollback

Branch `typo-b22-mcp` (worktree `~/Downloads/EtiennAubertBonn/mgd-inspiration-typo-b22`), cut 29-Nov-2026 from **origin/museum-collection-2026-10 at a033509**
(carries typo-b21, deployed as Worker 80e19072). Local commit only. Not pushed, nothing deployed; no D1, R2 or vars change.

**Do not deploy until fonts-b22 is published** (`livecheck_typo.py fonts-b22` 37/37). typo-b21 is already deployed (typo_b21.log "mcp-b21: deployed").

## What changes
B22 has no single-font pairing guides (3 script hubs + 34 free-alternatives pages), so `font_pairings.json` is unchanged.
- `src/font_alternatives.js` (regenerated): 144 free-alternatives pages B3-B22 (110 up to B21 + 34 B22), built by
  `deploy-bundle-2026-11-25/fonts-b22/src/build_mcp_alts.py src/font_alternatives.js` (B22 copy: adds aliases Sohne/Soehne, PP Neue Montreal,
  Gill Sans MT Ultra Bold, French Script MT, ITC Serif Gothic, News Gothic MT, Acumin Pro, Lithos Pro, Castellar MT).
- `src/font_pairing.js`: one rule in `altFind` (`ALT_WEIGHT`). A shorter query never lands on an alternatives entry whose extra words are a weight.
  Before (with the B22 data): "Arial" (a partner font) answered with the new Arial Black page. After: Arial keeps its partner answer.
- Changed vs BASE (all Google families + every guide/partner font + the 144 names): 31 zero -> alternatives, 1 fuzzy -> alternatives (Corbel),
  2 prefix -> alternatives (Gill Sans Ultra Bold was the Gill Sans guide, Sentinel was the Sen guide; typo-b21 prefix rule). Nothing else.

## Tests (local, 29-Nov)
- `tests/typo_b22.test.mjs`: ok, 2,900 assertions (BASE a033509; re-runs build_mcp_alts.py and requires an identical file).
- `tests/fp_r2.test.mjs` ok 25,605; `tests/fp_partner.test.mjs` ok; `tests/app_feed.test.mjs` 41 ok.
- Expected failure: `tests/typo_b21.test.mjs` pins font_alternatives.js to the B21 build (same pattern as earlier batches).

## Deploy (after fonts-b22 publishes): `deploy-bundle-2026-11-09/mcp_b22_after.sh` in the background (waits for "b22: end" + 37/37 in typo_b22.log
and "mcp-b21: deployed" in typo_b21.log; merge origin, abort on conflict, tests, ff push, rollback id to deploy-bundle-2026-11-25/typo_b22_prev_version,
deploy, live check: get_font_pairing Arial Narrow -> arial-narrow-font-alternatives).
## Rollback
`npx wrangler rollback $(cat ../deploy-bundle-2026-11-25/typo_b22_prev_version)` (expected 80e19072 unless something deployed since); locally `git revert <sha>`.
