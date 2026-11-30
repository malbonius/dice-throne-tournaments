# Dice Throne Tournament Manager — 0.8.4

**Accepted baseline:** 0.8.3 / game 0.53.52. Recovered verification: 178 manager tests and the recovered game suite passed; see system.md for scope and limitations.

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.8.4: pre-release refinements

Manager-only incremental update from 0.8.3. Dice Throne Offline remains at the accepted 0.53.52; bridge v1 and schema 8 are unchanged.

- Rankings: collapsible multi-select character filter with whole-set toggles, all/none and individual selection; rankings CSV follows the same selection. Character profile tournament pickers show only non-draft tournaments the character entered.
- New group setup: one group per fully selected catalogue set; partial sets are distributed among those groups, or all entrants go into one group when no whole set is selected. Manual group allocations, templates and existing tournaments are preserved.
- Swiss only: build manual pairings from a pool in independent or coordinated Swiss rounds; reserve the chosen bye, add/remove pairs, validate through the existing engine and confirm before saving. Existing repeat policies and coordinated group parity rules apply. Round-robin scheduling and later knockout rounds remain unchanged.
- Knockout: **Redraw first round** in the bracket view randomly changes the seed order, pairings and eligible automatic advances. Before confirmation only seed order changes; after confirmation, only a wholly untouched opening round may be replaced. Replacement creates fresh round and fixture IDs; previous fixture launch tickets become invalid. Confirmation warns that original seed order is replaced. No redraw for two entrants, archived/locked brackets or later rounds.
- Single-stage tournaments: default name Main stage; legacy single-stage Qualification labels are displayed as Main stage without rewriting stored names. Advancement options are collapsed unless explicitly opened or a plan is already saved. Tournament completion requires no next-stage plan.

Verification: 189 recovered/extended automated manager tests passed (178 accepted baseline checks, 11 new refinement checks); syntax and patch integrity checked. Live browser/device acceptance remains outstanding. Back up before installing. The supplied repositories omitted tests; this patch includes the recovered manager test directory so the test suite can run independently.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
