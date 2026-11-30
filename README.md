# Dice Throne Tournament Manager — 0.8.0

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. A clean installation needs a full earlier release plus subsequent patches in order. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.8.0: integration foundation

Install with game Playtest 0.53.49. From a current 50/50-health fixture or standalone match with normal initiative, choose **Play in Dice Throne Offline**. Both heroes are preselected; roll initiative in the game. The linked game banner displays the real starter and **Return to fixture**. Return opens the same record; **record the result manually in this version**. In Settings, Open Dice Throne Offline opens the ordinary game. From the game header, Tournament Manager opens this app. A launch or return does not change match results or standings.

- Fixed trusted deployment URLs: `https://malbonius.github.io/dice-throne-tournaments/` and `https://malbonius.github.io/dice-throne/`.
- Standard linked games use 50 HP each and no predetermined starter; clear a fixed starter or record manually for unsupported settings. The game initially disables promos and Test mode. Both apps must already be cached for offline handovers.
- Browser/installed PWA may open a different window. A stale manager window's save aborts rather than overwriting newer data; reload before retrying. No database schema change. Export a backup before updating.
- Existing game autosave is not required as a general save manager; return-link and starter metadata are saved when possible. Keep unfinished game open if storage fails. See `integration-architecture.md`.

### Acceptance checklist

1. Install both patches and check Manager 0.8.0 and Game 0.53.49, then let both offline caches finish.
2. Open an available tournament fixture, select Play in Dice Throne Offline, verify the correct two heroes are loaded, roll initiative (ties reroll), start normally and check the banner's actual starter.
3. Return to fixture, confirm it is the same record and no result has been added. Record manually. Launch another fixture; try a later game of a best-of-three series.
4. From the game header open Tournament Manager, and from Settings open the ordinary game. Try rejecting replacement of an unfinished game; confirm it is preserved. Ordinary game setup should remain independent.
5. Custom health or a fixed first-game starter should explain why automatic launch is unavailable; manual record remains possible. Verify completed or locked fixtures cannot launch.
6. With both apps cached, repeat handover offline. Check desktop and mobile window behaviour. If two manager windows are open, a stale write should be rejected rather than overwrite newer records.

### Developer checks

158 automated tests passed (149 + nine integration tests); game architecture regression suite and new bridge assertions passed. JavaScript syntax, shared script identity and overlay checks passed. Browser navigation blocked by `ERR_BLOCKED_BY_ADMINISTRATOR`; end-to-end device acceptance required. Automatic result transfer and next-fixture sequencing are future releases.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
