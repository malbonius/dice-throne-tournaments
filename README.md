# Dice Throne Tournament Manager — 0.1.0

Foundation / playtest release. A separate, mobile-first, offline-capable PWA for personal Dice Throne tournaments. No backend, account, build step or external runtime dependencies.

## Deploy on GitHub Pages

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Included

- 45 characters in seven catalogue sets; original six blocks preset (Outcasts + Vanguard combined).
- Individual, set, all and random entrant selection.
- Original-block, separate-set, single-group, random equal-size (as close as possible), and manual allocation, with arbitrary group names and individual round counts.
- Configurable win/draw/loss/bye points and saved bye-allocation preference. Draws optional. No-repeat round limit validation and workload preview.
- Drafts, finalised configurations, archive/restore, multiple tournaments and automatic saving on confirmed input changes.
- Versioned IndexedDB snapshot; full JSON export and confirmed replacement restore, with validation. Export before replacing data. No cloud sync or merge.
- PWA manifest, locally cached shell and generic dice icon. No external artwork included; character IDs are provisional pending comparison with the game app.

**Not yet playable:** match generation, results, standings, bye execution, cross-group pairings, qualification and championship stages are upcoming milestones. “Configured” means saved and validated, not that fixtures have been generated. No statistical records are fabricated. Current import validator intentionally accepts foundation-only data.

## Playtest checklist

1. Create a tournament, name it, select characters and choose original blocks. Verify sizes 8/8/8/8/8/5.
2. Try random groups (5 groups with all 45 characters gives 9 each). Manually move one character and verify it occurs only once. Try separate sets or a single group. Try different round counts.
3. Set custom points, e.g. win 3, bye 1.5. Review the projected matches and byes. Confirm invalid configurations cannot be finalised.
4. Finalise, reload, and confirm the configuration is unchanged. Create a second tournament. Reopen or archive a configuration.
5. Export a full backup, restore it, and verify both records. Invalid JSON must not overwrite data.
6. After the cache is installed, disable internet and reload, create another draft, reload again and verify it survives. Test on Android and Windows.

## Developer checks

`npm test` runs the dependency-free Node domain tests. `node --check src/app.js` and `node --check sw.js` check syntax. Optional browser smoke test: install Python Playwright and its Chromium (`pip install playwright; python -m playwright install chromium`), then run `python tests/browser_smoke.py`. Set `CHROMIUM_PATH` if using a system Chromium. Browser verification was blocked by the execution environment's navigation policy; it must be completed on a normal browser before the 0.1 acceptance gate is closed.

## Architecture

`src/catalogue.js`: character and set records. `src/domain.js`: versioned data shape, selection, grouping, validation and workload. `src/storage.js`: atomic IndexedDB persistence. `src/app.js`: rendering and interactions. `sw.js`: versioned offline cache. `system.md`: living specification. Future pairing, results, standings and advancement logic will be separate modules.

Use the same GitHub Pages origin on later releases to retain saves; export backups regularly. Only use one open editing tab at a time in this release (concurrent tab edits are not reconciled). Data is device-specific and clearing site data may erase it.
