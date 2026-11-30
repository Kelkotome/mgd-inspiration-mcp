# typo-b24 MCP change set: deploy and rollback

Branch `typo-b24-mcp` (worktree `~/Downloads/EtiennAubertBonn/mgd-inspiration-typo-b24`), cut 30-Nov-2026 from **typo-b23-mcp at 2014386**
(B23 alternatives data, not yet pushed/deployed when B24 was cut; origin/museum-collection-2026-10 was 362a959 and did not contain it), so B24 stacks on B23.
Local commits only. Not pushed, nothing deployed; no D1, R2 or vars change.

**Do not deploy until fonts-b24 is published** (`livecheck_typo.py fonts-b24` 35/35) **and typo-b23-mcp is deployed** (typo_b23.log "mcp-b23: deployed").
Runner: `deploy-bundle-2026-11-09/mcp_b24_after.sh` (background; waits for "b24: end" + 35/35 in typo_b24.log and "mcp-b23: deployed" in typo_b23.log;
merge origin, abort on conflict, tests, ff push, rollback id to deploy-bundle-2026-11-25/typo_b24_prev_version, deploy, live check Play -> play-font-pairings).

## Commit 1: B24 guides + prefix rule
- `src/font_pairings.json`: **810 -> 845 guide fonts, 4,199 -> 4,374 pairs**. Adds the 35 B24 pairing guides (deploy-bundle-2026-11-25/fonts-b24), each citing
  `https://madegooddesigns.com/<slug>/`. Lines only added. Built offline: `typo_publish/build_typo_mcp.py fonts-b24 <2014386 font_pairings.json> <out>`.
- `src/font_pairing.js` (small code change):
  - a Google Fonts family query takes a shorter guide by prefix only at a word boundary (`gfWordPrefix`), and the longest such guide wins.
    Without it the new Play guide would answer 112 Playwrite families and Playfair Display SC. Side effects (all improvements): Geomini no longer
    lands on Geom, Send Flowers no longer on Sen, Bodoni Moda SC goes to Bodoni Moda instead of Bodoni.
  - aliases for the two fold-ins: Slabo 13px -> Slabo 27px, BIZ UDGothic -> BIZ UDPGothic.
- Intended answer change: "Playfair" now hits the Playfair guide (the 2023 family) instead of the Playfair Display alias; the Playfair guide links Playfair Display's guide.
  Radio Canada Big now answers with Radio Canada by prefix.
- Tests: `tests/typo_b24.test.mjs` ok (1,695 assertions, BASE 2014386); `tests/fp_r2.test.mjs` ok (Playfair expectation updated); fp_partner ok; app_feed 41 ok.
- Expected failure: `tests/typo_b23.test.mjs` (pins B23 behaviour: flags the 3 prefix fixes above), same pattern as earlier batch tests.

## Commit 2: B5 catch-up (separate commit, revert it alone if unwanted)
- B5's 42 pairing guides (deploy-bundle-2026-11-25/fonts-b5: Gelasio, Share Tech, Atomic Age, Sriracha, Bagel Fat One...) are live but were never in
  this data (history goes typo-b2b4 7b5afce -> typo-b6 8c54472). Added with the same builder: **845 -> 887 fonts, 4,374 -> 4,584 pairs**; all 42 pages are in site_urls.json.
- New fold-in answers from B5 guides (variant/prefix): Allerta Stencil -> Allerta, Delius Swash Caps / Delius Unicase -> Delius, Oleo Script Swash Caps -> Oleo Script,
  Playpen Sans Arabic / Deva / Hebrew / Thai -> Playpen Sans.
- Tests after commit 2: typo_b24 ok 2,188 assertions (B24 + B5 rows); fp_r2 ok 27,993 (887 fonts / 4,584 pairs); fp_partner ok; app_feed 41 ok.

## Rollback
`npx wrangler rollback $(cat ../deploy-bundle-2026-11-25/typo_b24_prev_version)`; locally `git revert -m 1 <merge sha>`.
