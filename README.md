# Dice Throne Tournament Manager — 0.2.0

Shared match engine / playtest release. A separate, mobile-first, offline-capable PWA for personal Dice Throne tournaments. No backend, account, build step or external runtime dependencies.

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

**Tournament play not yet implemented:** Swiss match generation, tournament results, standings, bye execution, cross-group pairings, qualification and championship stages are upcoming milestones. Standalone matches are playable in the Matches tab. “Configured” means saved and validated, not that fixtures have been generated. No statistical records are fabricated. Current import validator accepts foundation tournaments and standalone match records.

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

`src/catalogue.js`: character and set records. `src/domain.js`: versioned data shape, selection, grouping, validation and workload. `src/storage.js`: atomic IndexedDB persistence. `src/app.js`: rendering and interactions. `sw.js`: versioned offline cache. `system.md`: living specification. `src/matches.js`: shared match domain; `src/match-ui.js`: standalone match UI. Future pairing, standings and advancement logic will be separate modules.

Use the same GitHub Pages origin on later releases to retain saves; export backups regularly. Only use one open editing tab at a time in this release (concurrent tab edits are not reconciled). Data is device-specific and clearing site data may erase it.

## 0.2.0 — Shared match engine and standalone matches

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
