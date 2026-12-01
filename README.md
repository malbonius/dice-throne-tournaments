# Dice Throne Tournament Manager — 1.0.0

**Stable release:** RC1 accepted by the user; Dice Throne Offline 0.53.57 remains the compatible accepted game release. See `system.md` and `1.0-readiness-review.md` for the verification scope.

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. The 1.0.0 complete installation ZIP can be deployed directly; no previous patches are needed. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 1.0.0: stable release

RC1 passed all 19 user acceptance checks. The final manager-only update from 1.0.0-rc.1 changes the release/cache labels, Settings description and JSON export filenames. Both a complete installation and changed-files-only patch are provided. Game 0.53.57, schema 8 and bridge v1 are unchanged.

- Full backup, individual tournament and raw recovery filenames include the UTC date and time down to milliseconds, with filename-safe separators. For example, `dt-tournaments-backup-2026-12-01T10-08-21.347Z.json`. JSON structure and restore behaviour are unchanged; old date-only backups remain compatible.
- Settings now describes offline tournaments and match management, Elo, statistics and Dice Throne Offline integration.
- All 209 manager Node tests pass, including the two new release tests for filenames and Settings. Real-browser execution of the automated UI suite remains unavailable locally. RC1 was device-tested by the user; the final small patch still needs a filename/Settings and upgrade smoke check.
- Future heroes are additive, coordinated releases; preserve all existing IDs. See `adding-characters.md` for the onboarding process. No future hero is included in 1.0.0.
- Export a backup before updating. Keep site data and existing application URLs intact. The game app has its own release cycle.

## Previous releases — brief history

| Version | Summary |
|---|---|
| 1.0.0-rc.1 | Final device acceptance and mixed-record restoration checks; accepted. |
| 0.8.6 | Standalone Elo wording and custom pool set controls; accepted. |
| 0.8.5 | Backup validation, result integrity and raw recovery export; accepted. |
| 0.8.4 | Ranking/group filters, manual Swiss pairing, opening knockout redraw and optional stages; accepted. |
| 0.8.3 | Custom health, duration and ultimate statistics; accepted. |
| 0.8.2 | Continuous fixture sequencing; accepted. |
| 0.8.1 | Automatic result transfer; accepted. |
| 0.8.0 | Two-way links, fixture launch and normal initiative; accepted. |
| 0.7.7 | Independent match-up and head-to-head filters. |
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
