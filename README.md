# Dice Throne Tournament Manager — 0.8.5

**Accepted baseline:** 0.8.4 / game 0.53.56. Manager 0.8.5 awaits acceptance. See system.md for test scope and limitations.

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.8.5: data integrity and recovery

Manager-only incremental patch from 0.8.4. Game 0.53.56 is accepted; no game update needed. Schema 8 and bridge v1 unchanged.

- Reject duplicate imported result IDs within a series or across distinct matches, including revision history and retained receipt tombstones. Repeated snapshots of the same original match remain valid.
- Validate full historical match snapshots and their immutable identity/context; malformed revisions are rejected before writes. Defensive duplicate lookup avoids malformed-history type errors.
- Full restore validates the combined snapshot and receipt ledger before committing; conflicting receipts are rejected. Local receipts survive restoration of older backups. Export current data first: previously processed packets cannot be used to replay results lost by restoring an older backup.
- If local validation fails, show the error and offer a read-only raw recovery export where stored records are accessible. This is diagnostic data, not a validated backup; no reset or automatic repair.
- Refuse a new incoming winner result when both characters have zero health. Historical v1 receipts remain readable; shared protocol is unchanged.

Verification: 202/202 manager Node tests pass (189 existing, 13 new), source syntax and cache paths checked. Actual IndexedDB/browser recovery, offline and cross-app device tests remain necessary. Game multi-window writes and standalone autosave warning improvements are separate outstanding game-side work. Back up before installing.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
