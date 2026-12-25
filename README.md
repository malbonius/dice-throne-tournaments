# Dice Throne Tournament Manager — 1.0.47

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

## Latest update — 1.0.47 (Knockout seeding and comparison rates)

Apply over 1.0.46.

- When advancing to a knockout stage, choose who gets first-round byes and
  whether to keep group winners apart in the opening round. Stage setup shows
  the resulting fixtures and byes beside the editable seed order.
- Compare recorded gameplay per game or per own turn.
- Least-paired allocation favours fewer historical matches between
  prospective opponents.
- The Performance page groups statistics under descriptive headings.

## Optional Google Drive backup

1. In a Google Cloud project, enable the Google Drive API and configure Google Auth Platform. Add the `https://www.googleapis.com/auth/drive.appdata` scope and add your Google account to **Test users** if the app is in testing.
2. Create an OAuth client of type **Web application**. Under **Authorised JavaScript origins**, add the Manager's origin, for example `https://malbonius.github.io`. Use the scheme and host without the repository path. The app only needs the public client ID.
3. In **Settings → Google Drive backup**, save the client ID. Select **Load Google sign-in**, then **Connect Google Drive** and **Sync now**. Use the same client ID and Google account on both devices. Connect again after closing the tab or when Google access expires.
4. If the copies differ and both contain changes, review the summaries or download the copies before choosing which one to keep. A successful choice updates this device and Drive. Run **Sync now** on the other device to bring it up to date. If it has also changed, it will ask you to review the conflict.

Drive versions live in the app’s private Drive storage. Recent versions can be downloaded from Settings after syncing. When a Drive copy replaces local records, **Download previous local copy** exports the displaced data.

**Back up to Drive after each game** updates one automatic file per browser and Google account. Use **Show automatic backups** to retrieve it. Google access expires, and the app keeps its token in memory for the open page. Connect on reopening or after expiration to resume pending uploads.

## Previous releases — brief history

For detailed statistics changes and interpretation, see [STATISTICS-OVERHAUL.md](STATISTICS-OVERHAUL.md).

<!-- Release-note maintenance: keep only the current release in full above; move previous release notes into this table as concise summaries. -->

| Version | Summary |
|---|---|
| 1.0.46 | Simplified Health metrics and added random ready fixtures by group. |
| 1.0.45 | Made the View match record button compact in records and personal bests. |
| 1.0.44 | Ranked total turns by completed match, listed each match once and collapsed tied entries beyond the first three. |
| 1.0.43 | Showed every character tied for a record, with each character’s latest qualifying source. |
| 1.0.42 | Grouped Statistics navigation and separated match records, personal bests and tournament results. |
| 1.0.41 | Added healing and token records, with single-turn healing tracked from Dice Throne Offline 0.53.146. |
| 1.0.40 | Stacked the collapsible achievement sections and used the opponent’s remaining Health for loss records. |
| 1.0.39 | Added match and game achievements with record links, aligned head-to-head comparison cards and removed the repeated streak block. |
| 1.0.38 | Added initiative gaps to the match-up matrix, pair performance views and expanded recent form. |
| 1.0.37 | Left-aligned first-column headings and labels throughout Statistics. |
| 1.0.36 | Kept character tile widths consistent on incomplete rows. |
| 1.0.35 | Improved wrapping for long character names and used compact catalogue portraits on narrow screens. |
| 1.0.34 | Added head-to-head damage, prevention, Health and status comparisons in the matrix and character profiles. |
| 1.0.33 | Added tournament fixture shortcuts, a compact mobile overview, current streak rankings and a styled Offline result import button. |
| 1.0.32 | Added sortable character match-ups and general hero mechanic outcome rankings. |
| 1.0.31 | Added general and character ability performance rankings, exact named outcome coverage and optional defence prevention frequency. |
| 1.0.30 | Added card effectiveness, dice and CP outcomes, affected-token breakdowns, collapsible comparisons and optional final card-roll telemetry. |
| 1.0.29 | Added source-specific token removal comparisons and historical unconfirmed transfer receipt reporting, with compact token/source lists. |
| 1.0.28 | Streamlined tournament setup, consolidated allocation, responsive navigation and five Swiss opening-pairing choices with explicit Elo seeding. |
| 1.0.27 | Separated confirmation of the automatic entry pool from format and allocation; preserved previews and added contextual rule descriptions. |
| 1.0.26 | Added automatic entry pools with ordered quotas, locks, eligibility, selection explanations in previews, and Swiss/round-robin group or knockout seeding algorithms. |
| 1.0.25 | Added separate offensive/defensive ability statistics, form and upgrade comparisons, settled-return/prevention rates, coverage and defence CSVs. |
| 1.0.24 | Paginated tournament and match lists in batches of ten, hid archived tournaments by default and preserved selection on expansion. |
| 1.0.23 | Added board-form comparisons for Cursed Pirate, Pale Lady, Jean Grey and Druid, exposure-based rates, transitions, ability breakdowns and CSV exports. |
| 1.0.22 | Added a separately covered damage reduction metric for Wither, Shame and Decrep-ify, with beneficiary and affected-attacker views. |
| 1.0.21 | Corrected historical token labels and separated audited outcome coverage, rate numerators and Alpha classification; retained Artificer Nanite in Hero mechanics. |
| 1.0.20 | Made token gain, spend and transfer summaries explicit; exposed card transfer actor data and prioritised status outcomes, with historic Wind Shear damage recovery and prevention-specific coverage. |
| 1.0.19 | Added Forgemaster material-specific armour outcomes in Hero mechanics and Own effects, with matching coverage, non-duplicated combat totals and historical endpoint tiers. |
| 1.0.18 | Filtered profile criteria to recorded data and grouped all 45 portrait buttons into searchable collapsible character sets. |
| 1.0.17 | Separated confirmed spends, natural resolution/expiry, deliberate removals, transfers and unclassified decreases; added removal-source comparisons and CSV coverage with Offline 0.53.119. |
| 1.0.16 | Phase 6 mobile-first statistics redesign: subject dashboard, focused detail pages, searchable selectors and filters, and separate native, inflicted, received and uncertain effects. |
| 1.0.15 | Phase 5 status, resource and source-outcome comparisons, token roll success, covered-game/turn rates and mechanic CSV exports; paired with Offline 0.53.118. |
| 1.0.14 | Phase 4 per-game dice histories, named damage/card/CP events, event CSV and large-result file import; paired with Offline 0.53.116. |
| 1.0.13 | Added optional detailed telemetry, character profile navigation and expanded visualisations; paired with Offline 0.53.115. |
| 1.0.12 | Statistics overhaul phases 1–2: historical analytics and a partitioned statistics workspace. |
| 1.0.11 | Normalised average group finish: (group size − rank) ÷ (group size − 1) × 100, retroactive per completed group with shared ranks, and CSV sample counts. |
| 1.0.10 | Made the Swiss rounds input span its group card so it remains readable in three-column group allocation. |
| 1.0.9 | Added custom row/column character selection and copy-rows-to-columns in the match-up matrix; exported the visible selection to CSV. |
| 1.0.8 | Added live tiebreaker order and bye-adjustment explanations to tournament setup. |
| 1.0.7 | Grouped backup, Drive and export settings into collapsible sections and separated launch and record-result match actions. |
| 1.0.6 | Added Drive sync-version browsing/downloads and optional per-browser rolling retention of the latest ten, preserving unresolved conflicts. |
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
