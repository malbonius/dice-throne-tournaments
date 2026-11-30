# Dice Throne Tournament Manager — 0.7.5

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.7.5: individual tournament transfer

- Settings → Individual tournament transfer: select one event with the existing searchable eight-per-page picker and Export tournament JSON. The file contains all its stages, groups, rounds, byes, qualification plans, fixtures, recorded games and revision history, including unfinished matches. Standalone matches, other tournaments and templates are excluded.
- Import tournament JSON validates the file before any save. An unfamiliar tournament ID is added without disturbing other records; an identical existing tournament is ignored. For a differing copy with the same ID, compare the local and incoming summaries (updated date, stages, match and completion counts) and explicitly confirm replacement or cancel. Replacement removes local-only progress for that event, even if newer; no merging or automatic synchronisation. Same-name events with different IDs remain distinct. Unrelated record ID collisions and invalid references are rejected.
- Individual transfer files are separate from full backups and CSV. Imported rated results participate in the existing derived statistics/Elo. Preserve record IDs and original timestamps. No schema migration (schema 8); transfer format version 1. Patch requires 0.7.4; offline cache bumped to 0.7.5.

### Acceptance checklist

1. In Settings, verify export is disabled until an event is selected. Search/select an event and export it, preferably an in-progress multi-stage event with recorded results.
2. Import the file on another device or in a separate browser profile with unrelated tournaments and standalone matches. Check stages, fixtures, byes, results, unfinished games and standings; resume play.
3. Import the same file again; verify there are no duplicate matches or statistics. Import a differing copy with the same ID, cancel and confirm nothing changes, then explicitly replace a test event. Verify unrelated records remain unchanged.
4. Try importing a full backup or invalid JSON via the individual import control; verify rejection and unchanged data. Verify full backup/restore and CSV still work.
5. Test export/import and reload offline after the new cache has installed.

### Developer checks

`npm test` (138 automated tests), JavaScript syntax and incremental overlay checks passed. Browser smoke (`tests/transfer_smoke.py`) blocked at localhost navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`; device acceptance remains required.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
