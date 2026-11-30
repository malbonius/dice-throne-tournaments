# Dice Throne Tournament Manager — 0.7.1

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.7.1: tournament fixture lists

- Swiss and round-robin group views show unplayed fixtures before postponed or in-progress matches. The original fixture order is retained within each priority.
- Completed results from all generated rounds appear together in **Completed matches (N)**, grouped by round and collapsed by default whilst the stage is ongoing. The history is open by default when the stage is complete. Winners, draws, round metadata and byes remain accessible. Selecting **View result** retains the existing edit/lock rules.
- Status text is red for Unplayed, gold for Postponed/In progress, green for Completed (including winner or draw), and neutral for Cancelled. Cross-group fixtures remain visible in both relevant groups.
- Knockout brackets, standalone match screens, match records, standings, rules and pairing logic are unchanged. Schema remains 8; cache updated to 0.7.1. Export a full JSON backup, replace repository files and verify Settings displays 0.7.1. Do not clear site storage.

### Acceptance checklist

1. Generate a Swiss round. Record a result and postpone another match. Check unplayed fixtures are first, postponed is gold and unplayed is red.
2. Expand **Completed matches** to see green result text and the winner; open a result and verify the existing edit controls. Complete a best-of-three partially and verify In progress is gold.
3. Generate the next round and verify that results from previous rounds are in the same collapsed history with round headings. Check a cross-group match and a round-robin group. Complete a stage and check history opens by default.
4. Check the knockout bracket and standalone match screens are unchanged; reload to verify existing data and offline operation.

### Developer checks

Run `npm test` (114 automated tests), `node --check` on the JS files, and `python tests/swiss_smoke.py` with Playwright/Chromium installed. Browser smoke navigation was blocked in the development environment; device checks remain outstanding. See `system.md` for the detailed technical history.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
