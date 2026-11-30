# Dice Throne Tournament Manager — 0.8.1

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.8.1: automatic result transfer

Install with game Playtest 0.53.50. Complete a new linked or standalone game. Choose **Record result in Tournament Manager** or **Record as standalone match** from the game’s pending results panel. Review the winner/draw, actual starter, final health, CP, turn counter, completion date and provenance, then confirm. Standalone imports default to casual; choose rated explicitly if appropriate. Linked games follow the fixture's existing rules and series length. Unknown duration and ultimate counts stay blank.

- The game stores completed results separately from its single gameplay autosave and retains them across new games/reloads until acknowledged or explicitly discarded. After confirmation, use **Return to Dice Throne Offline and acknowledge result** to clear that pending item. If the receipt is lost, resend the same result; it is recognised without creating duplicate records.
- Result and receipt are saved together in one existing IndexedDB transaction. An optional validated `bridgeReceipts` ledger survives deletion and full backup restore (local receipts are retained); imported tournament games retain result IDs in their records and revisions. Schema version remains 8, with optional compatible metadata. Back up before updating both apps.
- Rated imports with Test mode used are rejected; casual imports are allowed. Disallowed draws, missing tickets, manually changed/deleted/locked matches, stale game slots and unsupported mirror matches cannot be automatically scored. A fixture started before this paired update may require manual recording; relaunch from the updated manager for a new attempt.
- Both apps must already be cached; installed-PWA window behaviour varies. Results are not synced across browser profiles or devices. No change to gameplay rules. Next-fixture sequencing and extended stats remain future releases.

### Acceptance checklist

1. Update both apps and wait for offline caches. Launch a new fixture, roll initiative normally and complete a game; review the imported stats and confirm.
2. Verify cancel does not record; retry, confirm, then acknowledge in the game. Repeat a transferred result and verify no extra games or Elo changes.
3. Close the game or start another game before transferring; confirm the pending result survives reload. Test a best-of-three, recording each game separately.
4. Play a standalone game from the game app; import as casual or explicitly rated. Check that Test-mode use remains marked after turning it off and blocks rated import.
5. Test a permitted draw, a disallowed draw, and an edited/deleted/locked fixture. Check manual recording and normal navigation still work.
6. Repeat offline on both devices; check ordinary tournament progression and statistics.

### Developer checks

170 automated tests passed (158 regression + 12 result-transfer tests); game architecture suite and added UI-harness assertions passed. JavaScript syntax, shared script identity and overlay checks passed. Browser navigation is not verified; actual PWA handovers require device acceptance.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
