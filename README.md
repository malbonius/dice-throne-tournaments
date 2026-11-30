# Dice Throne Tournament Manager — 0.7.7

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.7.7: independent match-up filters

- Match-up matrix has independent row character set and column opponent set selectors. Choose any set or the full roster on either axis. Same set on both axes and Show all sets shortcuts, with visible matrix dimensions. Existing match filters still apply; rankings retain their own set selection.
- Character profiles have an independent Head-to-head opponent set filter and specific opponent selector (recorded opponents within the chosen set). Clear opponent filters restores the full table. Other profile totals, ratings and achievements are unaffected.
- The matrix's head-to-head CSV export respects both selected axes and the existing match filters. Settings CSV exports retain their existing scope behaviour. No database or calculation changes. Patch requires 0.7.6; offline cache bumped to 0.7.7. Filters are session-only; profile opponent filters reset when opening a character.

### Acceptance checklist

1. Open Statistics → Match-up matrix. Set both axes to Season One; verify an 8 × 8 matrix. Change columns to Marvel, then Outcasts or Individual releases; verify the row list stays fixed and the column list changes.
2. Test either axis independently, Same set on both axes, Show all sets, and a populated cell. Check mobile horizontal scrolling and that hidden cell details clear when the axes change.
3. Open a character profile with opponents from multiple sets. Filter Head-to-head by set and individual opponent, then clear. Verify other profile metrics stay unchanged and empty selections display a clear message.
4. Export head-to-head CSV from the matrix with both axes restricted; verify only the selected directional match-ups appear. Verify existing match filters and ranking selection continue to work independently.
5. Verify the app version and offline reload. Complete outstanding artwork acceptance checks from 0.7.6 if not already done.

### Developer checks

`npm test` (149 tests: 144 regression and five new filter tests), JavaScript syntax and incremental overlay checks passed. Browser smoke (`tests/matchup_filters_smoke.py`) blocked at localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); device acceptance remains required.

## Previous releases — brief history

| Version | Summary |
|---|---|
| 0.7.6 | Supplied character portraits, logo and offline artwork. |
| 0.7.5 | Individual tournament JSON import/export with replacement safeguards. |
| 0.7.4 | Searchable, paginated tournament pickers for CSV and statistics. |
| 0.7.3 | CSV exports for match records, standings, byes and statistics. |
| 0.7.2 | Multiple character moves/swaps; changed-files-only patches. |
| 0.7.1 | Outstanding fixtures first, collapsible completed history and status colours. |
| 0.7.0 | Touch-first group allocation and tournament status filters. |
| 0.6.1 | Format-aware stage advancement and concise README. |
| 0.6.0 | Historical statistics, match-up matrix, Elo, rated stages and seeding. |
| 0.5.1 | Format-sensitive setup and progressive knockout bracket. |
| 0.5.0 | Round-robin, knockout and tournament templates. |
| 0.4.1 | Planned and parallel stages, points carry-over and seeding. |
| 0.4.0 | Sequential multi-stage tournaments and qualification. |
| 0.3.2 | Individual and bulk deletion of tournaments and standalone matches. |
| 0.3.1 | Cross-group Swiss and clearer pairing adjustment controls. |
| 0.3.0 | Advanced Swiss tiebreakers, series and pairing overrides. |
| 0.2.1 | Independent Swiss pairings, byes and standings. |
| 0.2.0 | Shared match engine and standalone match recording. |
| 0.1.0 | Character catalogue, tournament creation, offline saves and backups. |
