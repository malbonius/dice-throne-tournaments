# Dice Throne Tournament Manager — 0.7.3

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.7.3: CSV data exports

- Settings → CSV exports: choose all records, standalone matches or one tournament, then export match records, individual game records, standings/knockout ranks, byes/automatic advances, character statistics or directional head-to-head records. Standings and byes require a tournament scope or all records.
- Statistics → Export rankings CSV / Export head-to-head CSV honours the match filters and selected character set. CSV rows are in catalogue order; Elo and tournament achievements remain all-time, consistent with the displayed statistics.
- Match exports include all statuses; game exports include recorded games within unfinished series. Statistics include completed series only. Cross-group fixtures export once with both group references. Byes and automatic advances are separate; knockout rank exports omit scored fields. Standings are marked provisional or final by group completion.
- UTF-8 with BOM, comma-separated, spreadsheet-safe escaping and blank unknown values. CSV is for analysis, not restoration; full JSON backup/restore is unchanged. No schema migration (schema 8). Offline cache bumped to 0.7.3.
- Incremental patch requires 0.7.2. Overwrite included files only.

### Acceptance checklist

1. In Settings export all six CSV types; open them in a spreadsheet and check headers, Unicode, notes containing commas/quotes, and blank versus zero values.
2. Export a selected tournament and standalone matches; verify scope, outstanding matches and games within unfinished series. Check a cross-group fixture appears once and bye/automatic advance records are separate.
3. Compare exported standings with the on-screen standings. Test knockout ranks and check they contain no points. Compare character stats and head-to-head with the Statistics screen, including rated/casual and set filters.
4. Check version 0.7.3, CSV download offline, and existing JSON backup/restore. Verify exports do not alter records.

### Developer checks

`npm test` (126 automated tests), JavaScript syntax and incremental overlay checks passed. Browser smoke (`tests/csv_smoke.py`) blocked at localhost navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`; actual downloads and offline browser operation require device acceptance.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
