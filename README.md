# Dice Throne Tournament Manager — 0.7.2

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.7.2: bulk group allocation

- Tap multiple character buttons to select them; tap again to deselect. Move the selection using the destination dropdown and Move, or the destination group's Move selected here button. Moves can span source groups, including Unassigned; characters already in the destination keep their positions.
- To swap, select one or more characters from one group, press Swap, then select an equal number from one other group (including Unassigned). Source selection is gold; target selection is green. Confirm swap commits the exchange atomically, retaining group sizes and replacing existing seed slots in their order. Back returns to move selection; Cancel clears all selection without changing membership.
- Selections are temporary and clear after a successful operation, leaving setup, changing format or changing allocations. Group membership saves through the existing transaction path. Round-robin counts are recalculated; configured Swiss round counts are retained. Knockout is unchanged. No schema migration (schema 8). Cache/version updated to 0.7.2.
- This patch requires 0.7.1 as its base. Overwrite only the included files; preserve all other files and directories.

### Acceptance checklist

1. Select two characters in one group, move both into another group, and verify counts and membership. Repeat with characters from multiple source groups.
2. Select two from one group, press Swap, select two in a second group, and confirm. Check equal group sizes, seed slots and selection colours. Check confirmation is disabled with too few targets and that a third group cannot be mixed into the swap.
3. Test deselection, Back, Cancel and single-character moves/swaps; move several to Unassigned and back. Check a later-stage setup and round-robin automatic round counts.
4. Check selection clears on format/preset changes, reload after saving, and verify knockout remains unchanged. Check Settings shows 0.7.2 and offline reload works.

### Developer checks

`npm test` (120 automated tests), JS syntax checks, and patch overlay comparison passed. Updated `tests/allocation_smoke.py` for bulk moves and swaps; attempted browser test blocked at localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`). Device interaction and offline persistence remain outstanding.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
