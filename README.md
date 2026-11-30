# Dice Throne Tournament Manager — 0.7.6

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.7.6: character artwork and visual identity

- Reuses the supplied 45 Hero Faces portraits and Dice Throne logo. Character IDs are unchanged; portraits are local WebP assets named by the existing IDs. Alchemist's unusually large source file is downscaled to the same resolution as the others. All other portrait files are byte-for-byte copies. The logo is optimised for the header, and the two install icons now use it on the existing dark background.
- Small rounded thumbnails accompany names in the catalogue, tournament entrant selection, bulk group allocation, qualification selection/history, Swiss/round-robin standings, fixture lists and independent pairing previews, standalone match history and statistical character links. Larger uncropped artwork appears in match creation, match details and character profiles; result choices have medium thumbnails. Names, controls, status colours and the knockout bracket layout are retained. The native match character dropdowns remain text-only; selected portraits update above them.
- Every portrait, the logo and the portrait helper are included in the offline installation cache. No external images, new dependencies or database schema changes. Patch requires 0.7.5; offline cache bumped to 0.7.6. Upload the new `assets/` folder as well as the changed source files. Existing installed home-screen icons may refresh on the browser's own schedule.

### Acceptance checklist

1. Verify the header logo and version 0.7.6 in Settings. Check all 45 character portraits in Characters, including Treant, Pyromancer, Headless Horseman, Vampire Lord and Rogue.
2. Select tournament entrants; move and swap multiple characters in group allocation. Verify selection colours and names remain legible on mobile.
3. Generate Swiss/round-robin fixtures; verify portraits match character names in standings, previews and match lists. Completed history and status colours should still behave normally; knockout brackets retain their prior layout.
4. Create a standalone match; select and randomise entrants, check portraits above the selectors, record a result and view the match. Open a character profile and check rankings.
5. After the new cache has installed, reload offline and check artwork in the catalogue and match screens. Check portrait/landscape layout, existing records and backup/restore.

### Developer checks

`npm test` (144 automated tests), JavaScript syntax, image decoding, cache path and incremental overlay checks passed. Browser smoke (`tests/artwork_smoke.py`) blocked at local navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); device acceptance remains required.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
