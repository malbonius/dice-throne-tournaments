# Dice Throne Tournament Manager — 0.6.0

Advanced Swiss tournaments / playtest release. A separate, mobile-first, offline-capable PWA for personal Dice Throne tournaments. No backend, account, build step or external runtime dependencies.

## Deploy on GitHub Pages

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Included

- 45 characters in seven catalogue sets; original six blocks preset (Outcasts + Vanguard combined).
- Individual, set, all and random entrant selection.
- Original-block, separate-set, single-group, random equal-size (as close as possible), and manual allocation, with arbitrary group names and individual round counts.
- Configurable win/draw/loss/bye points and saved bye-allocation preference. Draws optional. No-repeat round limit validation and workload preview.
- Drafts, finalised configurations, archive/restore, multiple tournaments and automatic saving on confirmed input changes.
- Versioned IndexedDB snapshot; full JSON export and confirmed replacement restore, with validation. Export before replacing data. No cloud sync or merge.
- PWA manifest, locally cached shell and generic dice icon. No external artwork included; character IDs are provisional pending comparison with the game app.

**Swiss play is now available:** independent groups, round previews, fixtures, byes, live standings and shared match recording. Cross-group pairings, advanced tiebreakers, advancement and championship stages remain future milestones. See the latest release notes below for current instructions.

## Playtest checklist

1. Create a tournament, name it, select characters and choose original blocks. Verify sizes 8/8/8/8/8/5.
2. Try random groups (5 groups with all 45 characters gives 9 each). Manually move one character and verify it occurs only once. Try separate sets or a single group. Try different round counts.
3. Set custom points, e.g. win 3, bye 1.5. Review the projected matches and byes. Confirm invalid configurations cannot be finalised.
4. Finalise, reload, and confirm the configuration is unchanged. Create a second tournament. Reopen or archive a configuration.
5. Export a full backup, restore it, and verify both records. Invalid JSON must not overwrite data.
6. After the cache is installed, disable internet and reload, create another draft, reload again and verify it survives. Test on Android and Windows.

## Developer checks

`npm test` runs the dependency-free Node domain tests. `node --check src/app.js` and `node --check sw.js` check syntax. Optional browser smoke test: install Python Playwright and its Chromium (`pip install playwright; python -m playwright install chromium`), then run `python tests/browser_smoke.py`. Set `CHROMIUM_PATH` if using a system Chromium. Browser verification was blocked by the execution environment's navigation policy; the user subsequently confirmed the 0.1 acceptance tests passed.

## Architecture

`src/catalogue.js`: character and set records. `src/domain.js`: versioned data shape, selection, grouping, validation and workload. `src/storage.js`: atomic IndexedDB persistence. `src/app.js`: rendering and interactions. `sw.js`: versioned offline cache. `system.md`: living specification. `src/matches.js`: shared match domain; `src/match-ui.js`: standalone match UI. `src/swiss.js`: pairing, bye allocation, standings, round integrity and fixture locks. `src/swiss-ui.js`: tournament and group displays. Future advancement logic will be a separate module.

Use the same GitHub Pages origin on later releases to retain saves; export backups regularly. Only use one open editing tab at a time in this release (concurrent tab edits are not reconciled). Data is device-specific and clearing site data may erase it.

## Historical release: 0.2.0 — Shared match engine and standalone matches (accepted)

Foundation acceptance: user reported all tests passed. Manual group reallocation refinement remains on the backlog. This update keeps the same IndexedDB database and Pages scope. Before updating, export your existing backup; extract and overwrite the existing repository contents, including `sw.js` and the two new `src/` modules. Do not create a new repository. Reload after deployment until Settings shows 0.2.0 (the first reload may still show the previous cached version). Do not clear site data. Schema-1 snapshots migrate to schema 2 with existing tournaments unchanged; the migrated schema is saved with the next change. A full backup now contains both tournaments and matches. Restoring an old backup replaces all local data and will remove newer match records, so export first.

In Matches, create a standalone match, select either character manually or randomise from all characters, a set or custom pool. Configure best of 1/3/5, optional draws, starting health (default 50 each), rated/casual, first-game starter, notes. Create now or create and record. Record each individual game's winner or draw, date, optional starter and health/CP/turns/duration/ultimates/notes. Unknown optional fields are blank, not zero. Series finish on majority or at game limit; if draws enabled, drawn games use one slot and equal wins at the limit is a series draw. Completed series cannot acquire further games. Result corrections that would leave extra games after a majority are rejected; undo later games first. Completed records have no impact on tournament standings. Rated status is stored but Elo and career statistics are not yet implemented. Rematch creates a fresh unplayed record. Tournament fixtures remain 0.2.1.

### New acceptance checklist

1. Update over 0.1.0; verify Settings version and prior tournament configurations. Export backup and confirm both `tournaments` and `matches` arrays exist.
2. Create a standalone BO1 manually; record winner only, verify completed and optional values remain blank. Create another with both randomised in one set; test custom pool and exclusion of same character. Try a pool with one eligible character when randomising both; verify an error without duplicate characters.
3. Create a BO3, record two wins by the same character. Verify the series completes and no third game can be added. Undo the last game, record the opposite winner, then game 3. Edit a game and verify outcome. Try a BO5 and a draw-enabled series (win/loss/draw → drawn BO3).
4. Check first-player selection, starting health and optional result statistics; change rated/casual and notes. Confirm match search and status filters, postpone/resume, cancellation, rematch and confirmed deletion.
5. Close/reopen, ensure results and tournament records persist. Export full backup, restore it, verify both collections. Test offline reload and creation/recording. Do not restore an old backup over important new matches without exporting first.
6. Check phone layout, especially the character selectors and result buttons. No actual browser validation could be completed in the development environment; local navigation remains blocked.

Run `npm test` (18 automated domain tests) and `python tests/match_smoke.py` on a normal machine with Playwright/Chromium installed. Existing `tests/browser_smoke.py` is the foundation regression smoke test. Both are developer tools, not application dependencies.


## 0.2.1 — Current release: Swiss engine

0.2.0 acceptance: all user tests passed. Export a full backup before updating the existing Pages repository. Overwrite all release files, including the new Swiss modules and service worker. Keep the same origin; do not clear site data. Settings should report 0.2.1 after the new cache takes effect. Schema 1 and 2 snapshots migrate to schema 3 without changing existing tournament configurations or match records. The next save persists the migrated version. Restoring a backup replaces both collections. A schema 3 backup is not supported by earlier app versions.

Open a finalised tournament, select a group, generate and review pairings, then confirm. Confirmation atomically creates the round, shared fixture records and any bye; the preview does not save anything. Group standings recalculate from completed fixtures and committed byes. Open a match, record its result and optional game statistics, and return to the same group. Groups progress independently. The next round is blocked until every fixture in the current group round is completed. A bye is not a match. Both tournament and standalone records are available in Matches via the source filter.

Rules in this release: BO1 tournament fixtures, random opening pairings, later score-proximity pairing with no-repeat constraints, and backtracking with a finite node limit (150,000). Small groups of at most 10 entrants with longer schedules get a feasibility lookahead. All six bye policies execute; no second bye while another eligible entrant has fewer. Rotation follows reverse original seed order; lowest initial seed uses the same fixed priority in this release. For automatic policies the engine may try another eligible bye recipient if the first cannot be paired legally. Default lowest/highest choice uses a random ordering of unresolved ties in pairing. Manual selection is explicit. Regeneration may yield the same pairings if constraints leave no alternative.

Tiebreakers: points, simplified Buchholz, actual victories, then decisive head-to-head for exactly two otherwise tied entrants. Each bye contributes the mean of that entrant's completed actual opponents' current points to Buchholz (zero if there are no such opponents). This is an interim house rule, not a FIDE implementation. Unresolved ties share a rank; seed is display order only. Tables display up to five decimal places. Points and byes are configurable and separate from real win/loss statistics.

Latest-round results are editable/undoable until another round in that group is committed. A completely untouched latest round can be discarded (including its bye); started, postponed or revised fixtures cannot be silently removed. Earlier rounds and archived tournaments are read-only. Tournament fixtures cannot be deleted, cancelled or reconfigured individually; postponement/resumption is supported. A tournament is shown as completed when all its groups finish; archive is explicit. Only tournaments without rounds may be reopened for configuration. A legal future pairing cannot always be guaranteed by a simple no-repeat round limit, particularly for very long schedules in large groups. The engine reports a blocked or search-limited round rather than creating a repeat. Manual swaps, policy overrides and stronger scheduling/repair are deferred to 0.3. Qualification and additional stages are deferred to 0.4.

### Acceptance tests for 0.2.1

1. Update over 0.2.0; verify old tournament configurations and standalone match history. Check Settings version and backup.
2. Create or finalise an eight-character, three-round group. Generate preview, discard or regenerate it, then confirm. Verify four fixtures and no bye; no character occurs twice.
3. Record two results, then check live standings and that round 2 cannot be generated. Finish the other two; generate round 2. Verify no repeat opponents and scores are used. Complete three rounds.
4. Test a five- or nine-character group, fractional bye points and manual bye selection. Verify one bye per round, no real match for the bye, and no repeat bye whilst other eligible characters remain.
5. Test draws if enabled. Change/undo a latest-round result and check points recalculate. Confirm the next round and verify older results are locked. Discard an untouched latest round; earlier results unlock. Attempt discard after a result and ensure it is not offered.
6. Run two independent groups, advancing one before the other. Check the tournament completion label only appears when all groups finish. Archive/restore.
7. In Matches, switch between Standalone, Tournament and All; verify records and context. Create another standalone match.
8. Export and restore a backup with played Swiss rounds and standalone matches. Reload, test offline result entry and phone layout.

Developer checks: `npm test` (29 domain/regression tests), `node --check` for each JS file, and `python tests/swiss_smoke.py` with Playwright/Chromium installed. Live browser verification was attempted but local navigation failed with ERR_BLOCKED_BY_ADMINISTRATOR; the new smoke script is supplied for independent execution.

## 0.3.0 – Advanced Swiss (independent groups)

This supersedes 0.2.1. All 0.2.1 acceptance tests passed. Cross-group matches have been split into 0.3.1 for dedicated shared-fixture testing. The previous sections are retained as release history; where they conflict, this section describes the current release.

**Update:** export a full backup, replace repository files, retain site storage and check Settings reports 0.3.0. Schema 1–3 snapshots migrate to schema 4 without modifying previous matches or tournament configurations. New backups require 0.3.0 or later. Cache version 0.3.0; no new dependencies. Existing active configurations remain locked if fixtures exist.

New controls in tournament creation → Scoring:

- Best of one, three or five; draws follow the existing series policy.
- Opening pairings: random, seeded top-half preference or seeded adjacent (group entrant order is seed order).
- Repeat policy: prohibit, only if no repeat-free pairing is found, or unrestricted. A search timeout is not permission to repeat.
- Tiebreaker list: add, remove and reorder criteria. Points always first. Unresolved ties share ranks. Bye adjustment: mean completed opponent points, zero or own current points. See system.md for house-rule formulas.

On an odd group's next-round panel, the bye allocation policy is always visible. Choose an eligible recipient to override automatic allocation, or leave Automatic selected. Manual policy requires a selection. Generate pairings, open Manually adjust pairings, select two paired characters and press Swap characters. Preview warnings identify different point totals and repeated opponents. Prohibited repeat pairings cannot be confirmed. Regenerate or discard the preview without affecting saved fixtures. Manual overrides are stored with committed round metadata. Manual swaps may make later long schedules harder to pair; use with care.

### 0.3.0 acceptance tests

1. Update and verify existing matches, tournament standings and fixtures are unchanged; backup/restore and offline reload still work.
2. Create a new tournament, add/remove/reorder tiebreakers, change bye adjustment and reopen the saved draft to verify settings persist.
3. Set a five-character group with automatic bye allocation; override its recipient in the group round panel and confirm the selected bye. In the next round the recipient must not be eligible again while others remain without a bye.
4. Generate a four- or eight-character preview, swap characters between fixtures and verify the swapped pairs before confirming. Discard preview and regenerate; check nothing was saved prematurely.
5. After finishing round one, deliberately swap into a repeat under Prohibit repeats; confirmation must be disabled and a warning shown.
6. Configure a two-character group for two rounds with last-resort repeats. Finish the first round, then generate and confirm the required rematch. Try forcing a repeat in a four-character group with a legal repeat-free alternative: confirmation must fail.
7. Test a best-of-three tournament fixture: one game must not count as a completed match; two wins must decide the series and update standings.
8. Enable health differential with incomplete health records; missing data must not be treated as zero. Check the configured numerical tiebreaker columns.
9. Try seeded openings in separate new tournaments and check pairings match the selected group-order strategy.
10. Verify standalone matches and previous Swiss behaviours remain functional.

Run `npm test` for 41 automated tests (29 regression + 12 advanced). Run `python tests/advanced_smoke.py` with Playwright/Chromium installed for the focused UI test. Local browser navigation is blocked in the development environment; actual browser behaviour still needs acceptance testing.

## 0.3.1 – Coordinated cross-group Swiss

0.3.0 acceptance passed. The manual pairing adjustment section now has a gold heading, bordered panel and rotating disclosure chevron. It stays open after a swap. Other expandable sections also have a visible chevron.

In Scoring, enable **Pair otherwise unpaired characters across groups**. On the active tournament's group overview, generate, preview and confirm a coordinated round. All groups with remaining configured rounds participate; odd groups contribute one otherwise unpaired character each. Those characters are paired across distinct groups, leaving at most one actual bye. The preview and workload show unique matches, not duplicate group references. Five groups of nine over four rounds produce 88 actual matches and four byes rather than 80 matches and 20 byes. Each cross-group match appears in both group histories but is recorded once. Finish all fixtures before generating the next coordinated round. Actual byes use the configured points and allocation policy; eligible recipients can be manually overridden. Cross-group participants are not bye recipients. Standings remain separate, with opponent-score tiebreakers using current stage-wide opponent records. Independent mode is unchanged and remains the default.

**Update:** back up first; replace repository contents; confirm version 0.3.1. Schema 1–4 backups migrate to schema 5 without rewriting previous records. New backups require 0.3.1 or later. Cache version updated.

### Acceptance checklist
- Open an independent pairing preview; check the gold expandable heading, arrow and that the section stays open after swapping.
- Create five groups of nine, four rounds each. Toggle cross-group mode and verify workload of 88 matches and four byes (80 matches and 20 byes with the toggle off).
- Generate a coordinated round from the tournament overview. Expect 20 internal fixtures, two cross-group fixtures and one actual bye. Preview regeneration and cancellation must not save fixtures.
- Confirm; view the same cross-group match from each group. Record the result once and verify both standings, no bye for either participant and only one record in Matches.
- Test manual actual bye override and eligibility in the next round; try two odd groups (no actual bye).
- Ensure no next round until all current fixtures finish; different configured round counts supported. Earlier stage rounds lock. Discard a wholly untouched latest coordinated round, including all shared fixtures and bye; confirm discard is unavailable after starting any fixture.
- Check backup/export/import, existing independent groups, standalone matches, offline use and reload.

Limitations: coordinated previews can be regenerated and actual byes overridden, but manual two-character swaps are currently limited to independent rounds. Cross-group selection prefers fewer prior external matches, then lower points; it is a bounded search rather than a global optimisation or full future-round feasibility solver. Existing conservative no-repeat round limits remain. Different round counts can make raw opponent-point comparisons unequal; no normalisation has been added. Browser smoke navigation was blocked by the environment; 51 automated domain/rendering tests and syntax checks passed, but live browser behaviour remains for acceptance testing.


## 0.3.2 – Quick list cleanup

0.3.1 acceptance passed. On the Tournaments and Matches lists, use **Delete** on a card, or **Select multiple**, tick the records, and press **Delete selected**. The match list supports deleting standalone records only; tournament fixtures must be removed with their tournament or through the existing untouched-round discard feature. Match filters can be used before bulk selection. All deletions require confirmation. A tournament deletion removes its entire record and all linked match results, including shared cross-group fixtures, but preserves unrelated records. Export a backup first if you may want the results later. Archive is still available for retaining tournament history. No schema migration (schema 5); replace repository files and verify version 0.3.2.

Acceptance checks: cancel a deletion; delete a draft and a standalone match directly from the lists; bulk-delete several selected records without removing unselected ones; delete an expendable tournament with generated fixtures and recorded results, check its fixtures disappear from Matches but other records remain; ensure individual tournament fixtures have no delete control; reload and check deleted records remain gone, including after offline use. Run `npm test` (56 passed in development) and `python tests/deletion_smoke.py` with Playwright/Chromium. Local navigation blocked in development; browser checks outstanding.


## 0.4.0 – Sequential multi-stage Swiss

0.3.2 acceptance passed. Update the existing repository as usual, after exporting a backup. Schema 6 automatically migrates prior snapshots; old app versions cannot read new schema-6 exports. Verify Settings displays 0.4.0.

1. Finish all qualifying groups. From the tournament overview, below the group cards, open **Advance to another stage**.
2. Enter a stage name, then select a qualification policy. Top places per group lets you choose a different quota for each group. For the six original blocks, enter 3, 3, 3, 3, 3, 1 for a 16-character championship.
3. Press **Preview qualifiers**. If the cutoff is tied, tick exactly the requested number of characters from the tied set(s). Wildcards use points per scheduled round; unresolved group cutoffs cannot be combined with wildcards automatically in this release. Use manual selection for that combination.
4. Press **Confirm and configure stage**. This locks previous results and creates a saved pending stage. Allocate the qualified characters into groups (one group is the default), choose round counts and scoring, and finalise. Points, byes and repeat history reset for each stage.
5. Play the stage normally. Use the stage selector to revisit earlier results. Their fixtures remain read-only. You may append further sequential stages. Before generating any fixtures in a new stage you can reopen setup; cancel a pending stage to unlock its source.

Acceptance: test migration, qualification preview and exact cutoff resolution, different quotas, manual/wildcard/threshold selection, fresh points, configurable stage groups/rules, stage completion, earlier-result locks, navigation, cancellation of pending stage, multi-stage deletion, backup/restore and offline reload. `npm test` executes automated tests; `tests/stage_smoke.py` is a mobile browser smoke script (local navigation blocked in the development environment). Parallel branches, advance planning, score carry-over and play-off fixtures are deferred; 0.4.1 is the proposed extended advancement increment.


## 0.4.1 – Planned and parallel stages

0.4.0 acceptance passed. Schema 7 migrates schema 1–6. Export a backup before updating; verify Settings shows 0.4.1.

- Before playing qualification, finalise its configuration, open its overview and use **Plan next stage**. Save its name, qualification rules, starting-points policy and initial single-group round count (0 = automatic). The plan survives reload and is loaded for preview when the stage is finished. One saved plan per source; actual group configuration happens after qualifiers are known. Remove the plan before reopening the source configuration.
- To add a consolation branch, create the championship, then return to the completed qualifying stage using Stages → View. Select **Select remaining characters for consolation**; all characters not already advanced from that source are preselected. Confirm and configure it. Both branches can run simultaneously. Their fixtures and standings remain separate; the source is locked while any child exists. Cancel a pending branch without affecting others.
- Starting points: reset, raw source points, qualification bonus (lowest selected source rank minus own source rank, multiplied by configurable points per rank), or reset with qualification-based seed order (rank, then points per scheduled round). The starting points column is displayed when applicable. Seed order can be altered by subsequent group allocation. Raw points and bonuses are included in score-based pairing and opponent-score tiebreakers; they are not actual wins or matches. Wildcard points per scheduled round includes starting points; comparisons across groups with different rules remain imperfect.
- All branches must be completed for tournament completion. A saved but unrealised plan is labelled Awaiting advancement on the tournament list. A saved plan is advisory, not automatic fixture creation. Relevant-match carry-over is not implemented. Sibling membership must be disjoint; no combining multiple source stages. Earlier results remain read-only once any dependent stage exists.
- Automated tests: 75 passed, including 66 regression and 9 new tests. The browser smoke attempt was blocked by ERR_BLOCKED_BY_ADMINISTRATOR. Test actual UI and offline persistence manually.

Acceptance: save a plan before round one, reload, finish source, apply saved plan, select remaining entrants for a consolation branch, alternate between branches, confirm source stays locked, test cancel with another branch present, test all four carry modes, verify starting points do not inflate wins, confirm prior saves and offline operation.


## 0.5.0 – Round-robin, single elimination and templates

0.4.1 acceptance passed. Before updating, export your backup. Schema 8 adds templates and supports fixed-format fixtures; schema 1–7 migrate without changing match history. Settings should show 0.5.0.

Choose **Stage format** in Groups (Swiss, Round-robin, Single elimination). Format applies to the whole stage; groups may still progress independently. Round-robin generates one fixed rotation, meeting every opponent once; odd groups receive exactly one bye per character over the schedule. Bye points and standings remain configurable. Single elimination uses group order as seeding, fixed bracket, decisive best-of-one/three/five series, first-round automatic advances with no win or points. Equal elimination rounds share rank; the final winner is first. Neither fixed format supports cross-group pairings, manual pairing swaps or editable round counts. Advance a completed stage as usual and choose the next format in Groups.

Save a valid first-stage configuration from Review or the first stage overview using **Save as template**. In the Tournaments home screen expand **Saved templates**, then Create from template or Delete. Templates copy characters, groups, rules, format and the first stage's optional saved next-stage plan (with new group IDs), not fixtures, results or actual later stages. Editing the format or group membership of the draft clears a copied plan; recreate it after finalising. Template deletion never removes tournaments. Full backups include templates.

Tests: `npm test` (84 passing), including schedules and brackets for 2–45 entrants, mixed-format qualification, template integrity, and migration. Local browser smoke attempted but navigation blocked; test mobile workflow, persistence and offline operation on deployment.


## 0.5.1 – Format-sensitive configuration and progressive knockout bracket

User feedback on 0.5.0: group allocation and league tables are inappropriate for single elimination. New knockout drafts automatically consolidate selected entrants into one seeded bracket. Format selection rerenders the setup step; the bracket step offers seed randomisation, automatic rounds and advance counts instead of group management. Match rules retain series length only. Switching back to Swiss or round-robin restores group controls, but the original group allocation is not restored automatically. Existing multi-bracket knockout drafts require explicit conversion before finalisation; existing activated multi-bracket stages and their fixtures are preserved and displayed separately. Schema remains 8.

The single-bracket stage overview shows an interactive horizontal bracket rather than standings or group navigation. Future slots fill as each result is recorded, including partial rounds; automatic first-round advancement is visible from the start. Match cards open the shared result screen. Next-round preview and confirmation are still required before fixtures become playable; untouched-round discard remains available. On narrow displays scroll horizontally inside the bracket. Qualification rankings are still calculated internally. 88 automated tests pass (84 regression and four new tests); JS syntax checks pass. Browser smoke test blocked by ERR_BLOCKED_BY_ADMINISTRATOR. Acceptance remains outstanding for 0.5.0/0.5.1.


## 0.6.0 – Historical statistics and Elo

0.5.0 and 0.5.1 accepted by the user. Statistics now offers rankings and a scrollable 45-character match-up matrix; tap a character in Characters or rankings to see a profile. Match source, rated/casual, tournament, date and set filters are available. Match statistics count completed series once; game and initiative figures use individual games within completed series. Missing measurements are excluded with sample counts. Win percentage is actual wins divided by completed matches, including draws in the denominator. The matrix colour uses half-credit for draws and each populated cell shows the actual win percentage and match sample size.

Elo is always all-time: 1500 initial, K=32, draws score 0.5, one update per completed rated series. Replay uses latest recorded game date as match completion time, then match ID for timestamp ties. Casual games, incomplete/cancelled matches, byes and automatic advances never adjust ratings. Existing records count retrospectively. Correcting, deleting or importing results rebuilds statistics and rating history without separate stored totals. Unrated characters display a dash until their first rated result. The stage scoring/match-rules screen now includes Rated matches (default true); older stages without the setting remain rated. Seed by Elo sorts the bracket, or Seed groups by Elo sorts within existing Swiss groups and sets seeded top-half opening preference; equal ratings retain order. Seed order is a snapshot and is not changed by subsequent results. As with other allocation edits, a saved next-stage plan may be cleared if the order changes.

Tournament achievements always use all-time records, separate from match filters. Completed tournament entry, advancement, outright group/stage wins and average completed group place are tracked. Overall titles are only awarded for a completed tournament with a single terminal stage, a single group, and an outright winner; branching or tied competitions are not guessed at. All other group/stage wins remain visible. Archive preserves statistics; deletion removes linked records. No schema migration (schema 8); optional stage rated property is backwards-compatible for older saves in the new app. Downgrading is not recommended.

Test: `npm test` (102 tests: 88 regression + 14 statistics tests); `tests/statistics_smoke.py` checks mobile, match entry, ratings, matrix, filters and offline reload in Chromium. Local navigation blocked here by ERR_BLOCKED_BY_ADMINISTRATOR, so browser acceptance remains outstanding. Next: 0.7 UI refinement and portability, then 0.8 integration.
