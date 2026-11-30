# Dice Throne Tournament Manager — 0.7.0

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.7.0: touch-first group allocation and tournament filtering

- Select a character directly in its group, then press **Move here** in another group or choose a destination in the allocation toolbar and press **Move**. Unassigned characters have their own panel; moving a character there does not remove it from the tournament.
- To exchange characters without changing group sizes, select one, press **Swap**, then tap a character in another group. This preserves existing seed positions. Cancel clears selection without changing data.
- Groups show full character names as touch-friendly buttons. The selected character is highlighted; valid swap targets are outlined. Group sizes and suggested Swiss rounds update after each change. Existing Swiss round counts are retained; round-robin schedules recalculate automatically. Knockout remains a single bracket and does not show allocation controls.
- Presets and random grouping remain available in an expandable panel. Existing group naming, round settings, and validation are unchanged. Moves and swaps use the existing autosave flow; changed group membership clears stale advancement plans as before.
- Tournament list adds a status filter (all, active/awaiting advancement, draft/stage setup, completed, archived), result count and most-recently-updated ordering. Existing deletion controls act on visible checked records only; changing filters cancels bulk selection. New tournaments return to the all-records filter. Main navigation announces the current page.
- Schema remains 8; cache updated to 0.7.0. Export a full JSON backup, replace repository files and verify Settings displays 0.7.0. Do not clear site storage. Character artwork, CSV export and broader screen refinements are deferred to later 0.7 releases.

### Acceptance checklist

1. Open a Swiss draft, tap a character, move it to another group using **Move here**, and verify both group sizes. Repeat using the toolbar destination picker.
2. Select a character, press **Swap**, then select one in another group. Check that they exchange positions, group sizes stay the same, and Cancel makes no changes.
3. Move a character to Unassigned, assign it again, and verify review rejects missing assignments. Add/remove a group and use the original-block/random presets.
4. Check round-robin automatic round counts after a move, and that single elimination never displays the group controls. Try the same allocation workflow in a pending subsequent stage.
5. Test tournament list filters, most-recent-first order, and bulk selection reset on filter changes. Verify existing records survive reload and backup/restore. Check mobile layout, including landscape.

### Developer checks

Run `npm test` (110 automated tests); `node --check` on the JS files; `python tests/allocation_smoke.py` with Playwright/Chromium installed. Browser smoke verification is reported in `system.md`. The technical specification, architecture, data format and regression history are in that document.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
