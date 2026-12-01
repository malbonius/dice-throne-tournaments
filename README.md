# Dice Throne Tournament Manager — 1.0.0-rc.1

**Accepted baseline:** Manager 0.8.6 / Dice Throne Offline 0.53.57. This is a release candidate, not the stable 1.0 release. See `system.md` and `1.0-readiness-review.md` for test scope and remaining device checks.

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 1.0.0-rc.1: final acceptance candidate

Changed-files-only manager update from 0.8.6. Game 0.53.57 is accepted and unchanged; schema 8 and bridge v1 retained. The only runtime differences are the release version label and service-worker cache name. No changes to tournament rules, Elo, gameplay, artwork or save structure.

- 207/207 automated manager tests pass, including three new release-candidate checks covering metadata/cache completeness, mixed-record full backup/restore and 0.8.6 compatibility with isolated tournament transfer. Synthetic data only.
- 29/29 game offline/artwork/session tests and the recovered game architecture suite pass; shared bridge modules match exactly.
- Corrected two browser scripts' default-group counts and two scripts' fixed version labels. Python syntax checked, but actual Chromium navigation remains blocked by local policy; these changes are not a claim that the full older browser suite passes.
- Export a backup before updating. Test upgrade on both devices, and use a separate browser profile for fresh installation and restoration testing. Keep existing data intact. Follow `1.0-readiness-review.md` for final acceptance gates. Do not clear site data to force updates.
- If accepted, promote to stable 1.0 with a version/cache bump and final packaging. The game app has its own release cycle.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
