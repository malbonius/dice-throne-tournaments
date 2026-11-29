# Dice Throne Tournament Manager — 0.6.1

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. No backend or external runtime dependencies.

## Deploy on GitHub Pages

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 0.6.1: format-aware stage advancement

- **Plan next stage** and **Advance to another stage** now include a format selector: Swiss, round-robin or single elimination (knockout).
- Swiss shows configurable planned rounds; round-robin automatically calculates rounds from group sizes; knockout uses one bracket, automatic rounds and automatic advances.
- Knockout only offers default seed order or qualification seeding, not point carry-over or position bonuses. The bonus input appears only when the bonus method is selected. Switching to knockout clears incompatible carried points; switching away restores applicable controls, not discarded values.
- The selected format is saved with the qualification plan, included in backups and reusable templates, and applied when the new stage is created. Existing plans without a format remain Swiss.
- The subsequent configuration wizard opens directly in the chosen format. Qualified membership remains fixed; all existing format-specific rules and the progressive knockout bracket are reused. The format can still be changed before finalisation.
- Historical records and existing active stages are unchanged. Schema remains 8; cache updated to 0.6.1. Export a full JSON backup, replace repository files and verify Settings displays 0.6.1. Do not clear site storage.
- README history condensed; full technical details and historical decisions remain in `system.md`.

### Acceptance checklist

1. Save a knockout next-stage plan before qualification finishes; reopen and verify its format persists.
2. Switch between all three formats and check that Swiss-only rounds and incompatible knockout points/bonus controls disappear. Select qualification seeding. Confirm selected qualifiers remain selected when changing format.
3. Complete qualification and advance directly into knockout. Verify a single bracket, automatic rounds, no group/points controls, and the progressive bracket after finalisation.
4. Advance directly into round-robin and verify automatic rounds and appropriate scoring; test Swiss with a custom round count.
5. Save/restore a backup and create a tournament from a template containing a planned format. Verify existing tournaments and older plans remain usable.
6. Run outstanding 0.6.0 statistics checks if not already done.

### Developer checks

Run `npm test` (106 automated tests); `node --check` on the JS files; `python tests/advance_format_smoke.py` with Playwright/Chromium installed. Browser smoke verification is reported in the system document. The technical specification, architecture, data format and regression history are in `system.md`.

## Previous releases — brief history

| Version | Summary |
|---|---|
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
