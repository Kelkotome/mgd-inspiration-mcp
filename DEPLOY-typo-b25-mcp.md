# typo-b25 MCP change set: deploy and rollback

Branch `typo-b25-mcp` (worktree `~/Downloads/EtiennAubertBonn/mgd-inspiration-typo-b25`), cut 30-Nov-2026 from **typo-b24-mcp at 3e9189b**
(B24 data + prefix rule + B5 catch-up, not yet pushed/deployed when B25 was cut; origin/museum-collection-2026-10 was 362a959 and did not contain it), so B25 stacks on B24.
Local commit only. Not pushed, nothing deployed; no D1, R2 or vars change.

**Do not deploy until fonts-b25 is published** (`livecheck_typo.py fonts-b25` 35/35) **and typo-b24-mcp is deployed** (typo_b24.log "mcp-b24: deployed").
Runner: `deploy-bundle-2026-11-09/mcp_b25_after.sh` (background; waits for "b25: end" + 35/35 in typo_b25.log and "mcp-b24: deployed" in typo_b24.log;
merge origin, abort on conflict, tests, ff push, rollback id to deploy-bundle-2026-11-25/typo_b25_prev_version, deploy, live check Rochester -> rochester-font-pairings).

## Commit
- `src/font_pairings.json`: **887 -> 922 guide fonts, 4,584 -> 4,759 pairs**. Adds the 35 B25 pairing guides (deploy-bundle-2026-11-25/fonts-b25), each citing
  `https://madegooddesigns.com/<slug>/`. Lines only added. Built offline: `typo_publish/build_typo_mcp.py fonts-b25 <3e9189b font_pairings.json> <out>`.
- `src/font_pairing.js`: one alias line for the fold-in named in the Wix Madefor Display guide: Wix Madefor Text -> Wix Madefor Display.
- `tests/typo_b25.test.mjs` (new): ok, 1,758 assertions (BASE 3e9189b). Changed vs BASE: 35 new exact guides, 1 new alias; no BASE guide answer changes.
- `tests/fp_partner.test.mjs`: Gowun Dodum now has its own B25 guide, so the partner fixture moves to Noto Naskh Arabic (same pattern as B2/B6/B13).
- Other tests: fp_r2 ok 29,078 (922 fonts / 4,759 pairs); fp_partner ok; app_feed 41 ok.
- Expected failure: `tests/typo_b24.test.mjs` (pins the B24 font_pairing.js diff; flags the new alias line), same pattern as earlier batch tests.

## Rollback
`npx wrangler rollback $(cat ../deploy-bundle-2026-11-25/typo_b25_prev_version)`; locally `git revert -m 1 <merge sha>`.
