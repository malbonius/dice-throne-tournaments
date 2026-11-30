# Dice Throne Tournament Manager — 0.7.4

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.7.4: searchable tournament pickers

- Settings → CSV exports now has three fixed scope options: All records, Standalone matches only, and Specific tournament. The latter opens a collapsible searchable picker with eight tournaments per page, newest updated first. Search by name or updated date; page through all results. Names, update dates and entrant counts help identify events; duplicate names also show an ID prefix.
- The chosen tournament stays visible when the picker closes. Download is disabled until a valid specific tournament is selected. Export type and scope remain selected during the session; changing scope does not alter records. Missing specific selections never fall back to all records.
- Statistics uses the same bounded picker, with an All tournaments choice; standalone scope hides the tournament selector. Existing CSV calculations, statistical filters and JSON backups are unchanged.
- No schema migration (schema 8). Incremental patch requires 0.7.3; overwrite included files only. Offline cache bumped to 0.7.4.

### Acceptance checklist

1. Verify the three CSV scopes. Choose Specific tournament and confirm Download CSV is disabled until a tournament is selected.
2. Open the picker, search by name, try a search with no results and clear it. With more than eight tournaments, test Previous/Next and selecting an older tournament. Check the selected name and export type persist when the picker closes.
3. Download a specific tournament CSV and verify only that tournament's records are included; test all records and standalone again.
4. Open Statistics → Match filters, choose a tournament using the picker, clear it with All tournaments, and switch to Standalone. Check filtered exports and offline reload.

### Developer checks

`npm test` (132 automated tests), JavaScript syntax and incremental overlay checks passed. Browser smoke (`tests/csv_smoke.py`) blocked at localhost navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`; live interactions and downloads require device acceptance.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
