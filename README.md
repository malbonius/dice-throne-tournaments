# Dice Throne Tournament Manager — 1.0.18

**Stable release:** RC1 accepted by the user; Dice Throne Offline 0.53.57 remains the compatible accepted game release. See `system.md` and `1.0-readiness-review.md` for the verification scope.

Mobile-first, offline-capable PWA for personal Dice Throne tournaments and standalone matches. Includes all 45 characters, Swiss, round-robin and single-elimination knockout stages, qualification, templates, historical statistics and Elo. Local play runs without an account. Optional Google Drive sync requires an internet connection.

## Deploy on GitHub Pages

For updates from 0.7.2 onwards, release ZIPs are **changed-files-only patches**. Extract over the specified previous release or upload the changed files into the existing repository, preserving relative paths. Do not remove unchanged files. The 1.0.0 complete installation ZIP can be deployed directly; no previous patches are needed. Export a backup before updating.

1. Create a **separate repository** from the Dice Throne game app (e.g. `dice-throne-tournaments`).
2. Extract the release ZIP. Upload the contents of the extracted folder to the repository root, preserving `src/`, `icons/`, `assets/` and `tests/`. `index.html` must be at the root.
3. In repository Settings → Pages, select Deploy from a branch, `main`, `/ (root)`, and save.
4. Open the published HTTPS Pages URL. On Android Chrome, use the browser menu → Add to Home screen / Install app. On Windows Chrome or Edge, use Install app if available.
5. Allow the initial online load and check Settings for offline cache status. Then test a reload without internet.

Do not open `index.html` by double-clicking; the browser needs an HTTP(S) origin for ES modules, IndexedDB and service workers. For local testing, run `python -m http.server 8000` in the extracted directory and visit `http://localhost:8000`.

## Latest update — 1.0.18 (profile data filters and set browser)

Apply over 1.0.17. Offline 0.53.119 is unchanged. Character profile
criteria now derive from the recorded data for the selected hero, match
filters and result. Card ranking only offers recorded movement types and
shows cards with that movement. Other profile selectors likewise avoid
unavailable data; invalid inherited selections fall back to valid options.
Measured zeroes (for example no failed abilities in a recorded sample) remain
valid. The character profile browser uses collapsible set groups with
portrait/name buttons for all 45 heroes, searchable by hero or set. Global
comparison criteria and stored data are unchanged.

## 1.0.17 (reason-specific token removals)

Apply over 1.0.16, then update Offline to 0.53.119. Individual status pages
separate confirmed spends, natural resolution/expiry, removals by self and
opponent, transfers and unclassified decreases. The Removal actions page
compares deliberate removals by token or source (card/effect), including
actor credit. Reason-specific coverage is independent of previous Phase 5
games; old Shared removals are retained in the legacy detail and raw data.
Raw game CSV, reason-specific removal CSV, backup/restore and sync retain
the new optional packet.

## 1.0.16 (Phase 6)

Apply over 1.0.15. Dice Throne Offline 0.53.118 does not need updating.
The statistics workspace now uses a mobile-first subject dashboard and separate
character/detail pages, searchable selection sheets, limited lists, focused
source comparisons, and match filters in a bottom sheet. Status statistics
separate native held effects, opponent-side infliction/benefit, received
effects and non-native or uncertain effects. Earlier Phase 5 packets are
reanalysed at display time; no stored results or schemas are changed.
See STATISTICS-OVERHAUL.md for interpretation and testing scope.

## 1.0.15 (Phase 5)

Apply over 1.0.14 and use Dice Throne Offline 0.53.118 for new Phase 5 games.
New Status effects & sources sections in global statistics and character
profiles compare settled source outcomes, token/resource activity, roll
success and covered-game/own-turn rates. CSV and raw game exports include the
optional mechanic packet. Existing records, ratings, filters and backup/Drive
protocol remain compatible; no migration or historical reconstruction.

## 1.0.14

Phase 4 event statistics paired with Dice Throne Offline 0.53.116. Adds profile
Event statistics, selectable complete per-game dice histories, named damage
and card movement summaries, CP payments, event CSV exports and result-file
import for unusually long event histories. Apply over 1.0.13.
See [STATISTICS-OVERHAUL.md](STATISTICS-OVERHAUL.md).

## 1.0.13

Paired with Dice Throne Offline 0.53.115: optional detailed telemetry, profile navigation, and expanded visualisations. Install over 1.0.12. See [STATISTICS-OVERHAUL.md](STATISTICS-OVERHAUL.md).

## 1.0.12

Statistics overhaul phases 1–2: historical analytics and a partitioned statistics workspace. See [STATISTICS-OVERHAUL.md](STATISTICS-OVERHAUL.md).

## 1.0.11

**Average group finish** in character statistics is now a normalised percentage: (group size − final rank) ÷ (group size − 1) × 100. Each completed group contributes one sample, including earlier tournaments and qualifying or knockout stages. Shared ranks receive the same score. The character statistics CSV includes the percentage and sample count. Saved records, schema and group-win/title rules are unchanged.

Apply this patch over 1.0.10.

## 1.0.10 — Group rounds layout

The **Swiss rounds** input spans its group card in **Allocate groups**. The round count stays readable when three groups share a row.

Apply this patch over 1.0.9.

## 1.0.9 — Matrix character picker

In **Statistics → Match-up matrix**, select **Choose characters…** for rows or columns and tick any characters across the catalogue. **Copy rows to columns** uses the same selection on both axes. The head-to-head CSV follows the visible matrix selection.

Apply this patch over 1.0.8.

## 1.0.8 — Tiebreaker explanations

Tournament setup explains the active tiebreakers in order and shows how the selected bye adjustment is applied. The summary updates as settings change.

Apply this patch over 1.0.7.

## 1.0.7 — Settings and match actions

Settings groups local backups and storage, Google Drive, and tournament and CSV exports into collapsible sections. Match actions have spacing and separate styles for launching Dice Throne Offline and recording a result.

Apply this patch over 1.0.6.

## 1.0.6 — Drive sync backup retention

In **Settings → Google Drive backup → Show sync backups**, see how many sync versions are on Drive and download any of them. **Keep latest 10 sync backups** enables permanent removal of older superseded versions. The limit runs when enabled and after syncs from that browser. Each unresolved copy is kept, so the count can exceed ten until the conflicts are resolved. Enable the limit on each browser you sync from.

Apply this patch over 1.0.5.

### Optional Google Drive backup

1. In a Google Cloud project, enable the Google Drive API and configure Google Auth Platform. Add the `https://www.googleapis.com/auth/drive.appdata` scope and add your Google account to **Test users** if the app is in testing.
2. Create an OAuth client of type **Web application**. Under **Authorised JavaScript origins**, add the Manager's origin, for example `https://malbonius.github.io`. Use the scheme and host without the repository path. The app only needs the public client ID.
3. In **Settings → Google Drive backup**, save the client ID. Select **Load Google sign-in**, then **Connect Google Drive** and **Sync now**. Use the same client ID and Google account on both devices. Connect again after closing the tab or when Google access expires.
4. If the copies differ and both contain changes, review the summaries or download the copies before choosing which one to keep. A successful choice updates this device and Drive. Run **Sync now** on the other device to bring it up to date. If it has also changed, it will ask you to review the conflict.

Drive versions live in the app’s private Drive storage. Recent versions can be downloaded from Settings after syncing. When a Drive copy replaces local records, **Download previous local copy** exports the displaced data.

**Back up to Drive after each game** updates one automatic file per browser and Google account. Use **Show automatic backups** to retrieve it. Google access expires, and the app keeps its token in memory for the open page. Connect on reopening or after expiration to resume pending uploads.

## Previous releases — brief history

| Version | Summary |
|---|---|
| 1.0.5 | Replaced automatic JSON downloads with one rolling Drive backup per browser. |
| 1.0.4 | Added persistent-storage requests, automatic JSON downloads and on-demand Google Drive sync. |
| 1.0.3 | Added game averages for combined results, wins and losses. New tournaments default to 3 for a win, 1 for a draw and 3 for a bye. |
| 1.0.2 | Added an option to merge standalone matches and, optionally, completed tournaments from a full backup. |
| 1.0.1 | Hero card backs in matchup setup and match details, available offline. |
| 1.0.0 | Stable release with timestamped JSON filenames and updated Settings description. |
| 1.0.0-rc.1 | Final device acceptance and mixed-record restoration checks; accepted. |
| 0.8.6 | Standalone Elo wording and custom pool set controls; accepted. |
| 0.8.5 | Backup validation, result integrity and raw recovery export; accepted. |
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
