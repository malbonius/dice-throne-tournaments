# Dice Throne Tournament Manager

## System specification and development roadmap

| Field | Value |
|---|---|
| Document status | Manager 1.0.47 Knockout seeding and comparison rates |
| Document revision | 1.75 |
| Application version | 1.0.47 |
| Date | 25 December 2026 |
| Target platforms | Android and Windows; mobile-first progressive web app (PWA) |
| Deployment | GitHub Pages; offline after initial installation and asset caching |

This document is the living technical and functional reference for the project. Update it as features are implemented, decisions change, defects are discovered and releases are prepared. Planned functionality must not be described as implemented until it has been built and tested.

## 1.0.47 Knockout seeding and comparison rates

Stage advance plans can set first-round bye priority and opening-round
separation of group winners independently. The seed order supplies any
required byes by default. The other options prioritise group winners, the top
two places, or points across all qualifiers. Within each tier they use total
points, followed by complete final Health differential and the existing seed
order. Shared ranks receive the same priority. Once byes are assigned, swaps
separate winners in as many opening fixtures as the field allows. The pending
stage shows the resulting fixtures and byes alongside its manual seed list.

Character and head-to-head comparisons support per-game and per-own-turn
gameplay measures. Rates divide each metric’s total by the own turns from
games with that metric and a positive turn count. Health extrema are per-game
measures. The Performance page groups averages and results under descriptive
headings.

Least-paired group allocation minimises the count of previous completed
fixtures among group members through balanced assignment and swaps. The
opening-pair method uses the same historical count. Entry-pool selection
retains its separate unexplored match-up criterion.

## 1.0.46 Result statistics and group fixtures

Character performance reports the winning opponent’s final Health for losses
from completed series. It needs the winner’s Health only. Winning Health
covers the win side. The same metrics are available in rankings and
comparisons. Existing CSV columns retain their historical definitions.

Stage progress counts one completed series per fixture and uses the planned
match total for the stage. A bye does not count as a match, and a shared
cross-group fixture counts once.

The stage overview’s group selector offers both the next and a random ready
fixture in that group. Both actions use the existing editable fixture queue.

## 1.0.45 Compact match record button

The button beneath each record source uses a compact text style with a
visible keyboard focus indicator. It opens the corresponding match from
both the overall records and character personal bests.

## 1.0.44 Match pace records

Results and pace shows the longest and shortest completed match by total
turns. Every game in the match must have a positive turn count. Both records
use a single source per match ID, including when distinct matches tie on
total turns. Character profiles use the same calculation for matches involving
the selected character. Fewest turns to win or lose still uses individual
decisive games.

Each record displays its first three sources and places any remaining ties
in a collapsed disclosure. Its open state is restored when returning from a
match record.

## 1.0.43 Shared match and game records

The records calculation retains every character tied for the best eligible
score and uses the latest source when a character reaches the same record more
than once. Match-up records retain each distinct pairing tied on both the
result and the average final Health differential. The view displays the
score once and lists the holders alphabetically with their sources. Schema 8
continues to supply the records from stored results.

## 1.0.42 Grouped statistics navigation

The overall and character statistics dashboards use expandable groups above
the existing subject pages. Character profiles open directly from Statistics
home, and Match-ups opens directly from a character profile.
Gameplay has three inline headings for Combat & abilities, Cards & effects,
and Dice & CP. The route history restores the expanded group and scroll
position on Back.

The overall and character achievement views are labelled Match & game records
and Personal bests respectively. Tournament results shows tournament
participation, titles and placements. The update uses schema version 8 and
the existing match and game records.

## 1.0.41 Healing and token achievements

Overall and character records include credited opponent inflictions,
beneficial status gains on the holder, and actual Health healed. Match
totals require telemetry for the measure in every game of the series.
Existing mechanic data supplies earlier totals. The optional healing
fields in the v1 achievement packet supply new game totals and single-turn
peaks. Health steals and resurrection are excluded.

The achievement views omit rows without a qualifying score and any
sections left empty. Fewest turns to lose appears on character profiles,
and the overall page shows the equivalent win-side record. Winning
Health covers the winning margin because a defeated character finishes
on zero Health.

## 1.0.40 Achievements layout and Health records

Achievement sections stack independently within each column and can be
collapsed. The columns stack on narrow screens. Character loss records use
the winning opponent’s final Health. Overall records retain the winning
Health and best opponent rows, which represent the same results as their
loss-side counterparts across the full roster.

## 1.0.39 Achievements and character comparison

Match records are derived from the completed matches selected by Statistics
filters. Streaks and opponent records use match outcomes. Final Health,
fastest finishes and damage peaks use individual games. Match totals require
the corresponding value for every game of the series. Match-up ties use
average signed final Health differential across games with both values known.

Optional v1 achievement peaks pass through result import, saved records and
backups. They record three exact peaks per participant and their turn numbers.
Historical results supply any other metrics they cover. Opening a match from
Achievements preserves the current statistics view for the return action.

## 1.0.38 match-up initiative and streaks

Matrix initiative cells show the row character’s first-versus-second win-rate
gap in percentage points when both positions are represented. A single known
position supplies its own labelled win rate. Initiative cell details show the
starter-specific records and coverage. Full game performance is available from
character Match-ups and from the head-to-head subject in Compare characters.

Current match streaks distinguish consecutive wins, losses and draws. An
unbeaten run counts wins and draws and a winless run counts losses and draws.
Recent form ranks these match streaks using historical opponent Elo for ties.
Profiles also show streaks for individual games ordered by play time within the
selected completed matches. CSV exports include the starter groups and the
expanded match and game streak figures.

## 1.0.37 statistics table alignment

Statistics tables and the match-up matrix left-align the first column heading
and row labels. Buttons in the first column sit flush with the cell’s text inset.

## 1.0.36 character tile widths

The Characters list wraps tiles using their intrinsic minimum width. Each tile
uses the same sizing rules regardless of how many tiles share its row. Names
can wrap between words, and compact portraits leave more space for labels on
phones.

## 1.0.34 head-to-head game performance

Matrix cells and selected opponents in character profiles show side-by-side
game averages within the active match filters. Base telemetry supplies primary
damage, prevention and Health changes. Detailed telemetry supplies total
attributed damage to the opponent. Status data uses known grant records and
reason-specific deliberate removals, split by the holder of the status. Each
metric uses its own covered-game count, including recorded zeroes. Excluded
telemetry and games without a packet contribute to the record only. Comparisons
are derived from stored games in completed matches.

## 1.0.33 fixture shortcuts and recent form

The selected stage’s overview offers the next ready fixture, a uniform
random pick, or the next ready fixture in a specified group. The queue
uses confirmed editable rounds, prioritises the earliest round and then
in-progress fixtures, and deduplicates shared cross-group fixtures.
Postponed fixtures remain accessible in the group. Shortcuts open the
existing match screen and return to the stage overview. Tournament
options and the stage switcher use compact disclosures on the overview.

General Statistics ranks current consecutive series wins and losses
within the active filter. Average opponent Elo immediately before each
series uses all rated history and breaks ties in opposite directions for
win and loss streaks. Draws reset the streak. The existing offline result
import uses a labelled button to open the file picker. These features
require no change to the stored records or data schema.

## 1.0.11 normalised group finish

Character profiles replace mean raw group rank with the mean of (group size − final rank) ÷ (group size − 1) × 100 for completed groups. Each group contributes one equally weighted sample regardless of roster size or number of fixtures; the existing standings determine ranks, including ties. Valid groups contain at least two entrants. All-time achievement scope is unchanged, including completed groups in ongoing tournaments; empty samples display a dash. Character statistics CSV exports include the new percentage and sample count. Derived from authoritative saved fixtures, so the change applies retroactively without a schema migration or altering any results, wins or titles.

## 1.0.10 group rounds layout

Each Swiss group card gives the rounds input its own row. The suggested count and **Use suggested** button sit underneath and can wrap on narrow screens.

## 1.0.9 matrix character picker

Both matrix axes support all sets, a complete set or a custom roster drawn from any sets. Custom selections are kept for the current app session when the user switches filter modes. Copying rows to columns copies the row set or custom roster. The matrix and its head-to-head CSV use the same selected row and opponent IDs with the current match filters.

## 1.0.8 tiebreaker explanations

The scoring step describes the active tiebreakers in their configured order and explains the selected bye adjustment beneath them. Changing the bye adjustment refreshes the summary after the local save.

## 1.0.7 settings and match actions

Settings provides collapsible groups for local backups and storage, Google Drive backups, and transfers and CSV exports. Open groups stay expanded during redraws on the Settings screen. Match details distinguish the main Play in Dice Throne Offline action from manual recording, which remains available for editable, playable fixtures.

## 1.0.6 Drive sync backup retention

- Settings lists all sync snapshots for the connected Drive account and offers an opt-in limit of ten. Enabling shows the number of eligible snapshots and asks for confirmation because Drive app-data deletion is permanent.
- All current copies are kept. Older versions are removed in ancestor-first order so interrupted trimming cannot turn an old snapshot into an apparent current copy. A browser whose last sync checkpoint was trimmed may need to review the next sync as a conflict.
- The preference is scoped to the connected Google account and browser. Only sync snapshots are eligible. Rolling automatic backups can be retrieved through **Show automatic backups**.

## 1.0.5 automatic Drive backup

- The automatic backup is opt-in for one Google account on each browser installation. Each confirmed new game queues a backup of the latest saved data. When connected, the app writes to the same Drive file each time. Pending work resumes online or on reconnection.
- A reserved Drive file ID is stored before uploading. Retries reuse it, and browser locks serialise writes across tabs. Automatic backups have their own file name and recovery control. Manual sync continues to compare the shared Drive history.

## 1.0.4 storage protection and backup sync

- Settings requests storage persistence through the browser. Confirmed new results can request an automatic, timestamped full JSON download after the IndexedDB save succeeds.
- Optional Drive sync uses the Google Identity Services token model with access limited to the app’s private Drive data. The user provides the web OAuth client ID. Access tokens stay in memory and each device syncs on demand.
- Each Drive upload is a full snapshot with parent IDs. Concurrent uploads remain separate copies for review. A conflict choice writes a snapshot that supersedes the reviewed copies and keeps their files available for recovery. A changed local or Drive copy invalidates the review.
- Replacing local records preserves unrelated integration receipts. The chosen copy owns overlapping results, preventing a previously imported game from being replayed into another match. The previous local copy is saved in the same IndexedDB transaction. The database and backup schema remain version-compatible with 1.0.3.

## 1. Purpose and scope

Build a standalone, offline-capable tournament manager for Dice Throne in which the characters, rather than human players, are tournament entrants. The initial use case is a personal tournament played manually, with the user recording the results. The engine must support different tournament sizes and structures, including independent qualifying Swiss tournaments feeding into a championship tournament.

The application should be a general configurable tournament engine with a Dice Throne-specific presentation layer and character catalogue. It must not be hardcoded to one tournament involving all 45 characters.

Standalone matches outside tournaments are a first-class use case. They use the same match entity and outcome logic as future tournament fixtures, with a null tournament context.

### Design principles

- Mobile-first, responsive interface; usable on Android and desktop Windows.
- Offline operation without an account, backend or internet dependency after initial installation.
- Fast manual result entry, with optional detailed statistics.
- Configurable points, byes, pairings, rounds, tiebreakers and advancement.
- Independent modules for tournament orchestration, pairing, standings, advancement, statistics, persistence and UI.
- Historical records preserved across releases and application updates.
- Standalone initially; future integration with the existing Dice Throne game application must not be required for ordinary operation.
- The match and bye records are authoritative. Standings and statistics are derived, not independent mutable totals.

## 2. Character catalogue

Include the following 45 characters at launch. Each character has a stable unique ID, display name, set identifier and optional portrait/artwork reference. Reuse existing Dice Throne assets and identifiers where practical, after inspecting the source project. Do not invent compatibility with identifiers that have not yet been inspected.

| Set | Characters | Count |
|---|---|---:|
| Season One Rerolled | Barbarian, Moon Elf, Pyromancer, Shadow Thief, Monk, Paladin, Ninja, Treant | 8 |
| Season Two | Gunslinger, Samurai, Tactician, Huntress, Cursed Pirate, Artificer, Seraph, Vampire Lord | 8 |
| Outcasts | Headless Horseman, Necromancer, Pale Lady, Raveness | 4 |
| Vanguard | Druid, Duelist, Forgemaster, Sun Elf | 4 |
| Marvel | Black Panther, Black Widow, Captain Marvel, Doctor Strange, Loki, Scarlet Witch, Spider-Man, Thor | 8 |
| X-Men | Cyclops, Gambit, Iceman, Jean Grey, Psylocke, Rogue, Storm, Wolverine | 8 |
| Individual releases | Alchemist, Deadpool, Krampus, Mystic Brawler, Santa | 5 |
| **Total** | | **45** |

Outcasts and Vanguard remain separate catalogue sets but may be combined into a single qualifying block of eight. Tournament groups must be independent of catalogue sets. The catalogue should be extensible for future character releases without invalidating existing records.

## 3. Tournament lifecycle and creation

A tournament may be in draft, active, completed or archived state. Support multiple concurrent tournaments. The user can create a tournament, choose characters, configure its stages, review the expected workload, generate pairings, record results, advance qualifiers and archive the finished competition.

Creation settings:

| Setting | Options |
|---|---|
| Name | Custom tournament name |
| Entrants | Select individually, by set, all, or random subset |
| Stages | One or multiple; configurable independently |
| Formats | Swiss first; round-robin and knockout in later versions |
| Groups | Custom number, sizes, names and assignments |
| Group allocation | Manual, random, by set or combined sets |
| Rounds | Recommended or manual; different values per group permitted |
| Match length | Best of 1, 3 or 5 |
| Draws | Allowed or disallowed per stage |
| Points and byes | Per-stage defaults with explicit group overrides if supported |
| Tiebreakers | Ordered configurable list |
| Seeding | Random, manual or historical performance |
| Qualification | Configurable rules and destinations |
| Optional statistics | Select which fields appear during result entry |

Preview the configuration before activation, including validation warnings, expected matches and byes, estimated play time and proposed advancement. Allow reusable templates once the relevant feature is implemented. Templates copy rules, not historical results.

### 3.1 Stage model

A tournament contains stages, stages contain groups (a single group for an unpartitioned stage), and groups contain rounds and participating character IDs. Advancement connects stages; a championship and a consolation stage can both follow qualification. Stage/group membership is separate from the character catalogue. Prevent duplicate entry into a single stage unless an explicitly supported future format requires it.

Stages progress independently where their dependencies allow. A stage requiring qualifiers cannot start until its relevant source groups are complete and qualification is confirmed. No new Swiss round in a group may be committed until the previous round is resolved. Cross-group matches introduce dependencies between the affected groups.

### 3.2 Example configurations for the original 45-character tournament

These are examples, not mandatory templates or fixed rules.

| Format | Groups | Qualifying rounds | Advancement | Championship | Total matches* | Qualifying byes* |
|---|---|---|---|---|---:|---:|
| Six independent groups | 8, 8, 8, 8, 8, 5 | 3 in each eight; 4 in five | 3 per eight, 1 from five | 16 entrants, 4 rounds | 100 | 4 |
| Five equal groups | 9, 9, 9, 9, 9 | 4 each | Top 3 each + 1 wildcard | 16 entrants, 4 rounds | 112 | 20 |
| Five equal groups with cross-group matches | 9, 9, 9, 9, 9 | 4 each | Top 3 each + 1 wildcard | 16 entrants, 4 rounds | 120 | 4 |
| Three larger groups | 16, 16, 13 | 4 each | 6, 6, 4 | 16 entrants, 4 rounds | 120 | 4 |

*Assumes all entrants remain active, best-of-one matches, no additional play-offs and feasible pairings. In cross-group mode, the figures assume two cross-group matches per qualifying round. A fifth championship round adds eight matches in these examples. The first format has unequal qualification rates; the second has many byes; the third changes the independent Swiss format; the fourth combines original blocks. The user will select the actual format at tournament creation.

## 4. Swiss tournament engine

### 4.1 Scoring

Allow numeric points for a victory, draw, defeat and bye. Support fractional values. Default: win 1, loss 0, bye 1; draws disabled. If enabled, propose 0.5 points for a draw, editable by the user. Match points, actual wins, losses, draws and byes are distinct values. A bye never counts as a played match or career victory.

Snapshot the rules used by each active stage. Changes to rules after play has begun require an explicit warning and recalculation/review; do not silently rewrite past results.

### 4.2 Round recommendations

| Entrants | Suggested Swiss rounds |
|---|---|
| 2–3 | 1–3, subject to group size and bye policy |
| 4 | 2–3 |
| 5–6 | 3–4 |
| 7–8 | 3–4 |
| 9–12 | 4–5 |
| 13–16 | 4–5 |
| 17–24 | 5–6 |
| 25–32 | 5–6 |
| 33–45 | 6–7 |

The lower end favours efficiency; the upper end gives more opportunity to distinguish entrants. Recommendations are heuristics, not guarantees of unique standings or feasible future pairings. For independent groups, the theoretical no-repeat scheduling limit is n−1 rounds for even n, or n rounds for odd n with one bye per round and a full rotation. This is not a guarantee that every Swiss pairing sequence can reach that limit. Offer a five-round round-robin alternative for five entrants when that format is implemented.

### 4.3 Pairing priorities

1. No self-pairings, duplicate appearances in a round or pairings involving ineligible entrants.
2. Enforce the configured repeat-opponent and bye eligibility rules.
3. Prefer pairing entrants with equal tournament points; minimise score differences when necessary.
4. Apply stage-specific preferences and seeded/random ordering as appropriate.
5. Evaluate complete group pairings rather than greedily pairing until the final match is impossible.

Pairings must be reproducible from recorded rules, relevant standings and a saved random seed or pairing-generation record. Support random, manual-seeded and top-half-versus-bottom-half opening rounds. Allow same-set pairing preferences, avoidance of opponents from a previous stage, and random, balanced or manual initiative assignment. Starting-player allocation must be optional so the physical game's initiative roll can still determine who starts.

Repeat policy: prohibit within the current stage, allow only as a last resort, or unrestricted. Recommended default is no repeats within a stage, with a clear exception workflow if no valid solution exists. If a legal pairing cannot be found, report the reason and offer explicit resolution options; never silently relax a hard rule.

Preview pairings before commitment. Manual rearrangement must validate all participants and constraints; hard invariants cannot be overridden. Record deliberate overrides and their reasons. Do not regenerate completed or in-progress matches automatically.

## 5. Byes and cross-group matches

### 5.1 Bye policy

Award full-win points, half-win points, a fixed custom value or zero. Bye points may affect standings, but not games played, head-to-head records, win percentage, streaks or Elo.

Allocation options: lowest-ranked eligible character (default), highest-ranked eligible, random, lowest initial seed, manual, or rotation. Opening-round default when unseeded is random; subsequent defaults use current standings. Avoid a second bye until all eligible characters have had one, unless the user explicitly overrides the rule or the configured constraints require a different policy. Record bye type, recipient, points, round, allocation method and any override.

### 5.2 Modified Swiss cross-group pairing

Optional mode: odd-sized groups may nominate their otherwise unpaired characters for cross-group matches rather than awarding each a bye. Pair nominees across different groups where feasible; award ordinary match points to both characters' respective standings. Any remaining unmatched nominee receives a normal bye under the selected policy.

For five groups of nine, a fully feasible synchronised round consists of 20 internal matches, two cross-group matches and one bye. A cross-group match is stored once with both group references; it contributes to both groups without being counted twice in overall workload or career statistics. Enforce stage-wide repeat constraints. A shared round coordinator manages dependencies and prevents an affected group advancing before its external match is resolved. If rounds differ by group, only groups eligible for a shared pairing cycle participate; warn when the expected cross-group reduction cannot be achieved.

This is a custom tournament format, not a claim of conformity with any official Swiss pairing standard. The choice of cross-group nominees should account for prior nominations and actual byes, as these are not the same event.

## 6. Matches and result entry

Allow matches to be played in any order within an available round. Match states: unplayed, in progress, completed, postponed and cancelled. A bye is an explicit separate outcome, not a fake match against an unnamed opponent. Cancelled or unresolved matches require an explicit resolution before advancing a round.

The result screen should show both character portraits, names, current records and large touch-friendly winner controls. A winner is the only mandatory manual entry for a decisive best-of-one match. Draws, where allowed, and individual game results in multi-game matches must also be supported. Do not preselect a winner or invent optional values in the real application.

| Data | Requirement |
|---|---|
| Tournament, stage, round, group(s), match ID and character IDs | Automatic |
| Outcome, winner/loser or draw | Required to resolve a played match |
| Tournament points | Derived from applicable rules |
| Result timestamp / date played | Automatic and editable where appropriate |
| Starting player | Optional; unknown allowed |
| Starting health | Configurable, recorded if known |
| Final health of both characters | Optional |
| Final combat points of both | Optional |
| Turns and match duration | Optional |
| Ultimate abilities activated | Optional |
| Notes | Optional |
| Individual game results | Required where a series is being recorded game by game |

For best-of-three/five, distinguish series-level match results from individual game results. Stop a decisive series once the necessary number of victories is reached; define drawn-game handling before enabling draws in a multi-game format. Unknown statistics must be stored as null/unrecorded, not zero. Optional health and CP inputs must accommodate actual recorded values rather than arbitrarily restrict them to a misleading maximum.

### 6.1 Standalone matches (implemented in 0.2.0)

The Matches screen supports manual character selection, independent or paired randomisation from all characters, one set or a custom pool, and random or manual first-game initiative. Default starting health is 50 per character (editable or unknown); the default format is best of one, draws disabled, rated enabled. Rated/casual is metadata for future statistics and Elo, not a rating calculation in this release. A match can be created before play or created and immediately recorded. Dates are editable per game, stored as ISO timestamps. All optional numeric statistics are null when unrecorded; numeric zero is a genuine observation.

Best-of-one, three and five use a common series result function. For a series with draws enabled, drawn games consume one of the allotted games. A majority of wins ends the series immediately; otherwise the series ends at the game limit, most wins determines the result, and equal wins gives a draw. This is a proposed house rule, not an assertion about official Dice Throne tournament policy. When draws are disabled, only a decisive result is accepted. No automatic win selection. Changing an earlier game so that later games would be after the decisive result is rejected; undo the later games explicitly before making that correction. Character identities, series settings and starting health lock after a game is recorded; rated status and match notes remain editable. Game notes and optional statistics are editable through the result form.

The match list includes status and character search, match detail, rematch (new ID, same rules and entrants, no results or preassigned starter), postponement, cancellation, resume, editing and confirmed permanent deletion. Undo removes the last game from the live result but preserves the previous snapshot in the match revision history. Cancelled or postponed incomplete matches retain existing game results; resume to add more games. Series outcome is derived rather than duplicated. No bye is represented as a match. Historical statistics and rating filters remain planned for 0.6.

## 7. Standings and tiebreakers

Display rank, character, matches played, wins, losses, draws where enabled, byes, points and selected tiebreakers. Indicate current qualification positions and provisional standings whilst a round is incomplete. Clicking a character opens its tournament record and calculation details.

Configurable ordered tiebreakers:

- Actual match victories (exclude byes).
- Buchholz (sum of opponents' tournament points).
- Median Buchholz (remove highest and lowest opponent contributions, with defined behaviour for too few opponents).
- Sonneborn–Berger (opponent score weighted by the result).
- Opponent win percentage.
- Head-to-head, where relevant and sufficiently complete for the tied group.
- Health differential and average winning health.
- Game differential for multi-game matches.
- Fewest byes.
- Additional play-off or recorded random draw to resolve remaining ties.

Recommended order: points, Buchholz, actual victories, head-to-head when applicable; unresolved qualification/championship ties require an explicit resolution. Display shared ranks where the chosen rules do not distinguish entrants. Stable display ordering must not silently determine advancement.

Health-based tiebreakers are opt-in because healing and other character mechanics can bias them. Missing optional data must not be mistaken for zero health. Define a consistent missing-data policy or reject a tiebreaker for an affected comparison.

Before implementing advanced opponent-based tiebreakers, settle and document their precise bye adjustments, handling of incomplete rounds and cross-group opponent scores. Do not treat an unplayed bye as a real opponent with zero points. If cross-group groups have unequal schedules, show a comparability warning and use a defined normalisation method where configured. Display actual calculation details and the selected policy.

## 8. Qualification and advancement

Support fixed qualifiers per group, individually specified group quotas, percentages with an explicit rounding policy, minimum points, minimum wins, wildcards, manual selection and inverse qualification for consolation stages. Combine methods without duplicate entrants. Validate that the destination stage can accommodate the result.

For cross-group wildcards, allow normalised points per scheduled round and configured strength-of-schedule measures rather than simply comparing raw points from unequal schedules. Warn that independent groups cannot be compared perfectly. Resolve cutoff ties before confirming advancement. Show source group, final rank, selection reason, points and tiebreakers.

Carry-over options: full reset (default), retain points, retain relevant previous results, qualification bonuses, or seeding only. Keep the original result records intact; inherited results/bonuses must be referenced or separately identified, never duplicated as newly played career matches. Separate rules governing whether inherited results affect opponent history and standings must be explicit.

## 9. Tournament workload calculator

Preview number of entrants, rounds, real matches, byes, potential series games, estimated play time and validation warnings. For an independent Swiss group of n active entrants, a full round contains floor(n/2) matches and n mod 2 byes. Sum across all groups and their configured round counts. In a shared cycle with k eligible odd groups, the theoretical additional cross-group matches are floor(k/2), leaving k mod 2 byes; actual numbers depend on legal pairings.

For single-game matches, estimated play time equals total matches multiplied by the user-selected average game duration. For series, show a range or clearly labelled assumption about games per match. Exclude unknown play-offs and future conditional entrants from exact totals; identify estimates as such. Show per-stage and tournament totals. Warn about impossible sizes, invalid quotas, repeat limits and incomparable wildcard records.

## 10. Historical statistics

All completed played matches contribute once to historical statistics. Keep current tournament standings separate from career statistics. Provide character profiles, overall rankings and filtering by tournament, stage, date and set where applicable.

Planned statistics: played, won, lost, drawn, win percentage; tournaments entered, qualifications, titles, placement; average recorded health, turns and duration; starting-player win rate; recent form and streaks; opponent strength; results against sets and individual characters. Use explicit sample counts for statistics based on optional data. Report draws separately and define win percentage as actual wins divided by played matches including draws.

A 45-character head-to-head matrix should show results, win percentages and sample sizes for each pairing. No data is distinct from 0% wins. Avoid interpreting personal play records as objective character balance.

Optional Elo: initial rating 1500; configurable or documented K factor and update formula; no changes from byes. Apply each rated match once, using stable chronological ordering (with a deterministic tie-break key). Define whether series or individual games are the unit of rating before enabling the feature. Correcting a result must replay affected rating history. Ratings may optionally seed later tournaments; historical seeds already committed should not be retroactively changed.

## 11. Mobile interface

Four principal navigation sections: **Tournaments**, **Matches**, **Characters**, **Statistics**. Settings and backup controls should be readily accessible. The home screen shows active tournaments, stage/group progress, outstanding matches and the ability to resume. Tournament detail shows its configuration, stages, standings, rounds and advancement.

- Large touch targets, responsive cards, compact tables and readable typography.
- No essential actions dependent on hover; desktop may provide supplementary hover details.
- Character artwork and consistent visual identity, subject to supplied assets.
- Filter pending/completed matches by tournament, stage, group or character.
- Random Next Match: select an available unplayed match from the chosen scope, not a locked future round.
- Confirmation for destructive changes and clear errors for invalid configurations.
- Provide textual indicators alongside colour for standings and status.

## 12. Architecture and data model

The proposed module boundaries below are logical responsibilities, not a final file tree. Select exact technology and paths during the foundation phase.

| Module | Responsibility |
|---|---|
| Character catalogue | Stable IDs, set metadata, artwork references |
| Tournament domain | Tournament, stage and group lifecycle; configuration validation |
| Pairing engine | Swiss matching, constraints, seeding, byes and cross-group pairing |
| Results service | Match lifecycle, result entry, corrections and validation |
| Standings engine | Pure derived points, ranks and tiebreaker calculations |
| Advancement engine | Qualifier selection, tie resolution and stage dependencies |
| Statistics engine | Career records, match-up matrix, ratings and filters |
| Persistence | IndexedDB, schema migrations, import/export, atomic writes |
| PWA shell | Offline assets, installability, cache/version management |
| UI | Mobile-first views and interaction; no embedded tournament business logic |

### 12.1 Persisted entities

| Entity | Core fields |
|---|---|
| Character | ID, display name, set ID, artwork reference, metadata |
| Tournament | ID, name, status, timestamps, entrant IDs, stage IDs, rules/template provenance |
| Stage | ID, tournament ID, format, ordering/dependencies, rules snapshot, group IDs, status |
| Group | ID, stage ID, name, entrant IDs, round count, optional rule overrides |
| Round | ID, stage/group scope, index, state, pairing-generation metadata, match and bye references |
| Match | ID, nullable tournament context (tournament/stage/group/round IDs for future fixtures), two entrant IDs, status, rules, rated/casual flag, starting health/initiative, timestamps, notes, games, revision history; derived series outcome |
| Bye | ID, stage/group/round, recipient, points, allocation metadata |
| Qualification | Source stage/group, destination stage, character ID, rank, criteria, resolution details |
| Template | ID, name, version, reusable configuration |
| Rating history | Character/match reference, before/after ratings, calculation version (derived or rebuildable) |
| Audit/revision | Entity, operation, timestamps, previous/new values or equivalent recoverable revision |
| App metadata | Schema version, app version, preferences and migration status |

Use stable IDs and reference integrity; store one record per real match. Persist confirmed pairings, results, bye allocations and advancement decisions. Derived standings/statistical caches are optional and must be rebuildable. Preserve the rules relevant to each recorded result. Avoid mutable duplicate truth across modules.

### 12.2 Corrections and progression

Allow undo/edit of previous results. Recalculate affected standings and historical statistics. If a correction changes the basis of later committed pairings, qualification or seeding, flag the affected downstream records. Offer explicit choices to preserve existing fixtures with an audit warning or roll back eligible unplayed downstream records and regenerate. Never silently discard completed matches, change historical seeds or replace a completed championship. The exact rollback UI will be refined during development.

## 13. Persistence and portability

Use IndexedDB for structured local data. Automatically persist every confirmed change; use atomic transactions for related updates. Use a service worker to cache the application and required assets for offline use. Version caches and implement schema migrations so ordinary releases preserve records.

Support full JSON backup/restore, individual tournament JSON export/import, CSV export for standings/matches/statistics, reusable template export where appropriate, tournament duplication and archive management. Include schema version and stable IDs in exports. Validate imported data before changing existing records; preview collisions and make replace/merge behaviour explicit. Back up before destructive restore or migration where feasible.

Browser data is device- and origin-specific. Clearing site data, uninstall behaviour or storage eviction can lose records; backups are essential. Cloud synchronisation is out of initial scope. Android/Windows transfer will use exports and imports until a separate synchronisation design is agreed.

## 14. Future integration with existing Dice Throne app

Keep the tournament manager independently usable. Later, an outstanding tournament match could launch the existing game app with both character IDs and a unique tournament-match identifier. On completion, a result payload could return the winner and available statistics for confirmation/import. Maintain manual result entry for physical games and non-integrated matches.

Investigate integration only after examining the existing application's source, IDs, offline deployment and save model. Separate web origins do not automatically share IndexedDB; define a versioned exchange mechanism and validate results. Repeated result imports must be idempotent and must not overwrite an existing conflicting result silently. No integration protocol has yet been selected.

## 15. Development roadmap

| Release target | Deliverable | Acceptance gate |
|---|---|---|
| **0.1 – Foundation** | Character database; mobile PWA shell; tournament creation; group allocation; domain model; local persistence | All 45 characters selectable, configurable groups saved and restored; offline launch after caching; no data loss on reload |
| **0.2.0 – Shared match engine** | Standalone matches, selection, game and series records, corrections, rematches, schema migration | Standalone BO1/3/5 work, existing configurations survive, backups contain both kinds of records, browser acceptance |
| **0.2.1 – Swiss engine** | Basic Swiss pairings, points, byes, rounds, tournament match creation, standings | Even and odd groups run end-to-end; constraints enforced; byes and points correct; completed rounds persist; result corrections recalculate standings |
| **0.3 – Advanced Swiss** | Configurable tiebreakers, advanced pairing policies, manual overrides, cross-group matches | No duplicate fixtures or double-counted external matches; tie/bye calculations tested; no silent constraint relaxation |
| **0.4.0 – Sequential multi-stage Swiss** | Qualification rules, wildcards, advancement, championship stages, fresh points | 45-character qualifying scenario can feed a 16-character final; cutoff ties handled explicitly; downstream dependencies respected |
| **0.4.1 – Extended advancement** | Preconfigured stage plans, branching/consolation, points carry-over and bonus/seeding options | Explicit policies before play; multiple dependent branches; valid tie/wildcard combinations; no silent score transfer |
| **0.5 – Additional formats** | Round-robin, knockout, consolation stages, templates, further match-format support as needed | Complete competitions in each supported format; reusable configurations contain no previous results |
| **0.6 – Statistics** | Character profiles, historical records, head-to-head matrix, Elo, filters | Aggregates rebuild from records; corrections propagate; byes excluded from played-match metrics; unknown data handled correctly |
| **0.7 – UI refinement** | Artwork, mobile polish, filters, workload calculator, full export/import and portability | Android and Windows workflows checked; backup round-trip and CSV outputs verified; offline update preserves data |
| **0.8 – Integration** | Optional connection to the existing Dice Throne app | Matched character IDs, validated result exchange, no duplicate imports, standalone operation unchanged |

These are planned milestone targets rather than committed release dates. Establish persistence, basic backup protection and migration strategy in 0.1 rather than postponing data safety to 0.7. Introduce lightweight validation and workload estimates as early as useful; later releases complete the feature set. Test each increment before moving on.

## 16. Test strategy and release discipline

Maintain automated tests for pure pairing, scoring, standings, qualification and statistics logic, plus persistence and offline smoke tests. Include regression cases for:

- Groups of 2, 5, 8, 9, 13, 16 and 45; uneven group configurations and multiple simultaneous tournaments.
- Equal scores, odd score groups, blocked repeat pairings and impossible constraints.
- Bye allocation, custom scoring including fractional points, and no repeated bye where feasible.
- Five odd groups in cross-group mode, external-match dependencies and exact-once counting.
- Draws, series, cancelled/postponed results, ties at qualification cutoffs and unresolved rankings.
- Corrections before and after generation of subsequent rounds; no silent fixture loss.
- Backup/restore, migrations, import collisions, app reload and offline updates.
- Small-screen result entry and desktop usability.

Maintain a README for installation/deployment and a version/changelog record as the codebase evolves. Update this document with implementation status, known limitations and decisions after each milestone. Verify test results rather than claiming completion solely because code was written.

## 17. Agreed defaults and outstanding design decisions

| Item | Proposed default / status |
|---|---|
| Application | Standalone offline PWA |
| Entrants | Dice Throne characters; any subset of the catalogue |
| Multiple active tournaments / stages | Supported |
| Scoring | Win 1, loss 0, bye 1; draws disabled |
| Bye allocation | Lowest-ranked eligible after the opening round |
| Repeat opponents | Avoid within stage; explicit resolution if impossible |
| Opening pairings | Random unless seeding chosen |
| Tiebreakers | Points, Buchholz, actual victories, applicable head-to-head |
| Cross-group matches | Optional; disabled by default |
| Pairing overrides | Allowed subject to invariant validation |
| Advancement | Configurable; points reset by default |
| Statistics | Career records enabled; optional detailed fields and Elo |
| Match format | Best of one by default |
| Storage | Local IndexedDB; backup/export |
| Cloud sync | Not initially planned |
| Initial tournament configuration | User choice; no fixed format selected |

Decisions deferred until the relevant implementation milestone: exact pairing algorithm and constraint solver, formal tiebreaker and bye-adjustment formulas, wildcard normalisation, multi-game draws, Elo K factor and rating unit, exact cross-group scheduling policy, import merge semantics and integration protocol. The existing game application's source and assets have not been inspected for this project. The named catalogue and platform plan are based on the agreed discussion; exact character IDs and artwork files remain to be verified.

## 18. Current project status and handover

**Version 0.1.0 – Foundation playtest.** User confirmed all acceptance tests passed on 29 November 2026. Manual reallocation works but is messy; defer tap-to-move/swapping UI to refinement (0.7).

Implemented: 45-character catalogue with stable local slug IDs (not verified against existing game app); separate sets and original six-block allocation; manual and random grouping; editable round counts, scoring and bye preferences; one draft Swiss stage per tournament; multiple tournament configurations; validation and match/bye workload preview; finalise/reopen/archive; responsive PWA shell; IndexedDB single-snapshot persistence with version 1 validation and atomic transaction; full JSON backup/replace restore; local service-worker cache; generic dice icon. Future stage entities are accommodated by the nested stages array; the current validator deliberately restricts imports to one Swiss stage with no played rounds. Finalisation locks configuration until reopened; it does not create fixtures. Draft input changes persist on confirmation/blur. No cross-tab concurrency reconciliation or merge restore in this release. No original character artwork supplied for this project.

Files: `index.html`, `style.css`, `src/catalogue.js`, `src/domain.js`, `src/storage.js`, `src/app.js`, `manifest.webmanifest`, `sw.js`, `icons/`, `tests/`, `README.md`. Plain ES modules; no build process or runtime dependencies. The release includes the full living specification.

Verification: eight Node domain tests passed, including original blocks, random allocation, manual reassignment, validation, workload estimates, fractional points and backup schema round trip. JavaScript syntax checked. Actual browser smoke test was attempted but local navigation was blocked by the environment (ERR_BLOCKED_BY_ADMINISTRATOR); installation, IndexedDB reload, backup UI, mobile rendering and offline behaviour are not yet browser-verified. A runnable Playwright smoke test and manual acceptance checklist are included. The user subsequently completed the acceptance checklist and confirmed all tests passed.

**Version 0.2.0 – Shared match engine and standalone matches.** Implemented as a separate domain module (`src/matches.js`) and match UI controller (`src/match-ui.js`), integrated into the existing Matches tab. `data.matches` is the authoritative shared match collection. The context field is null for standalone records. The schema-2 validator currently rejects tournament-linked records until fixture reference integrity is implemented in 0.2.1. Schema-1 migration creates an empty matches array and retains all tournament records unchanged; the migrated snapshot is persisted on the next save. No database name, IndexedDB store, or Pages scope changes. Full backup includes both tournaments and matches; restoring any backup explicitly replaces both collections, including restoring an old backup with no match data. Export before restoring or updating. No cloud sync, no merge. Cache updated to 0.2.0 and includes both new modules.

Verification: 18 automated Node domain tests pass (eight foundation regression tests, ten match/migration tests). Browser smoke test still blocked by local navigation policy (`ERR_BLOCKED_BY_ADMINISTRATOR`), so browser UI, real IndexedDB upgrade, and offline reload must be verified by the user. A new Playwright smoke script `tests/match_smoke.py` and README acceptance checklist are included. No actual user tournament or match data was accessed or changed.

Next step: deploy 0.2.0 over the existing tournament-manager Pages repository, confirm the updated version and existing configuration preservation, then test standalone recording, series progression, random selection, edits, rematch, and backup/offline behaviour. Once accepted, proceed to 0.2.1: Swiss fixture generation, bye execution, tournament match recording through the shared match model and derived standings. Cross-group pairing and advanced tiebreakers remain 0.3; qualification and championship progression remain 0.4. No existing game app files were changed.


**Version 0.2.0 acceptance:** The user confirmed all acceptance tests passed. Manual group reallocation remains on the existing UI refinement backlog.

**Version 0.2.1 – Independent Swiss engine.** Implementation adds `src/swiss.js` (round generation, standings, integrity validation) and `src/swiss-ui.js` (group overview, live standings, preview/confirmation and round history). The existing match UI handles both fixture and standalone results. Matches have a source filter and display tournament, group and round context. The single-stage restriction remains. The tournament completion label is derived rather than stored; stage status remains active once rounds exist. Groups progress independently.

Schema 3 retains the previous entities and adds round records `{id, number, byeId, matchIds, createdAt}`. Fixture `context` holds tournament, stage, group and round IDs. A round stores a bye recipient separately, never a synthetic victory record. Atomic snapshot validation checks membership, references, no repeat matches, bye eligibility, round order, rule agreement, earlier completed rounds and no orphan fixtures. Schema 1/2 migration preserves existing records and commits on next save. A preview is ephemeral; confirmation saves fixtures and round together. Discard is limited to an entirely untouched latest round and removes its bye and fixtures together. Corrections to the latest round use shared match revisions; earlier fixtures are locked until later untouched rounds are discarded. Archived fixtures are read-only. No individual fixture cancellation/deletion/reconfiguration; postponement and resumption are supported. Standalone behaviour remains unchanged.

Algorithm decision: randomly order opening entrants, prefer adjacent score groups afterwards, use minimum-remaining-degree backtracking with a 150,000-node cap. Equal ranks are shuffled for pairing; standings retain stable display order for unresolved ties. For groups of up to 10 near the round-robin limit, feasibility lookahead avoids stranding later rounds. Not a globally optimal pairing solver; large-group long schedules can encounter an impossible or search-limited pairing, with explicit error and no silent repeats. Six bye policies are supported; least prior byes first. Rotation and lowest initial seed share reverse-seed priority in this release. Automatic bye choices may float to another eligible entrant if necessary. Manual bye selection is validated. Manual pairing swaps and override/repair workflows remain 0.3.

Interim standings formula: points, Buchholz, actual wins, then decisive head-to-head for exactly two otherwise tied entrants. Buchholz sums completed actual opponents' current points and adds one mean-opponent-points contribution per bye (zero until actual opponents exist). This is a documented provisional house rule, not a claim of compliance with a federation standard. Unresolved ties share ranks. Tiny floating-point differences below 1e-9 are treated as equal for ranking; display rounds to five decimal places. Full configurable tiebreakers and cross-group calculations remain 0.3. Tournament matches are BO1 and rated by default, with 50 starting health each. Draw permission follows stage rules; standalone BO1/3/5 remains available. No advancement or second stage yet.

Verification: 29 automated tests pass, including the 18 previous domain/regression cases and 11 Swiss cases (round generation, custom scoring/byes, manual bye, no repeat, draft isolation, result locks, integrity, migration, 45 entrants, independent groups, lookahead and Buchholz). JS syntax checks passed. Browser navigation is still blocked (`ERR_BLOCKED_BY_ADMINISTRATOR`), so the supplied `tests/swiss_smoke.py` and README manual checklist require user/browser execution. No actual user saves or original game-app files were accessed. Next after acceptance: 0.3 advanced Swiss settings, tiebreakers, pairing overrides and cross-group bye matches; 0.4 multi-stage advancement and championship.

**Version 0.2.1 acceptance:** All tests confirmed passed by the user, including manual bye selection after clarification of its conditional placement. The user had difficulty finding the selector, so automatic-policy manual override and clear policy labelling have been brought forward to 0.3.0.

**Version 0.3.0 – Advanced Swiss, independent groups.** Split the original 0.3 milestone into 0.3.0 (independent-group rules and manual pairing) and 0.3.1 (cross-group matches). This isolates shared-fixture and synchronisation changes from the tested independent Swiss engine. Multi-stage tournaments remain 0.4. No change to the original game application or manual group allocation UI.

Implemented: configurable ordered tiebreakers (points always first; Buchholz, median Buchholz, actual wins, two-entrant head-to-head, Sonneborn–Berger, opponent win rate, fewest byes, game differential, health differential); explicit bye score adjustment policies; manual bye override for any automatic policy, restricted to eligible recipients; preview-only character swaps with repeat and points-difference warnings; pairing metadata in committed rounds (manual bye override, swaps, repeated fixtures); random and two seed-order opening options; repeat policies (prohibit, last resort, unrestricted); best-of-one/three/five tournament fixtures via the existing series engine. Tied ranks remain unresolved when all configured criteria are exhausted. The standings table displays enabled numerical tiebreakers; head-to-head is a contextual criterion rather than a static score.

Rules: preserve existing defaults and calculations for schema 3 records. Bye adjustment defaults to mean actual opponent points (zero when no completed opponents); optional zero or own current points. This is a set of explicit house rules rather than federation compliance. Median Buchholz drops one highest and lowest adjusted opponent score if at least three scores exist, otherwise equals Buchholz. Sonneborn–Berger uses each actual opponent's current points weighted by match outcome (1 for win, 0.5 draw, 0 loss), plus the chosen bye adjustment for each bye. Opponent win rate averages actual opponents' (wins + 0.5 draws) / completed matches, excluding byes. Health differential is summed across games of completed matches, and the criterion is skipped for an entire otherwise tied subset if a member lacks any required health field. Game differential is wins minus losses across games of completed matches. Head-to-head applies to exactly two remaining tied entrants; repeat encounters use net decisive wins. Opening seed order is group entrant order, not an Elo ranking; top-half distance is a pairing preference, not a hard constraint. Repeats as last resort uses a strict current-round search first, does not automatically relax on a search timeout, and blocks an attempted manual repeated pairing when a repeat-free solution is found for the applicable bye policy/override. Unrestricted repeats are allowed and visibly flagged. Manual swaps can affect future round feasibility; current-round legality remains mandatory, and no global optimisation is promised.

Data: schema 4 is additive; schema 1–3 snapshots migrate by changing version metadata and retaining original records. An optional `rules.byeAdjustment` defaults to mean when absent. Existing rounds have no required `pairingMeta`; newly confirmed rounds include `{manualBye, swaps, repeatPairs}`. Backup validation checks permitted rule values, unique tiebreaker keys, round membership, bye eligibility, match format, repeat policy and recorded repeat audit consistency. No destructive changes to existing saves; export backups before updating. Old app versions cannot read new schema-4 backups. Cache version updated; no runtime dependencies added.

Verification: 41 automated Node tests pass (29 original regression tests plus 12 advanced cases), including schema-3 migration, BO3 series completion, seeded pairings, manual bye overrides, swap audit, repeat restrictions, missing health data, tie ordering and rendered group-screen controls. JavaScript syntax checks pass. Browser smoke navigation remains blocked by ERR_BLOCKED_BY_ADMINISTRATOR; real browser interaction, IndexedDB migration and offline behaviour require acceptance testing. The advanced smoke script is provided but not browser-verified here.

Next after 0.3.0 acceptance: **0.3.1 cross-group bye-reduction**. It must coordinate participating group rounds, store each cross-group match exactly once and link to both group rounds, preserve separate group standings, calculate opponent strength across the stage, validate shared fixture ownership, ensure safe result locks/discard, account for true byes versus cross-group participants and update workload previews. Ordinary independent groups must retain independent progression. Then proceed to 0.4 multi-stage qualification and championships.

**Version 0.3.0 acceptance:** User confirmed all acceptance tests passed. Requested a visual distinction between ordinary pairings and the expandable manual pairing adjustment text. Fixed in 0.3.1 with a gold bordered disclosure panel, a rotating arrow and preservation of the open state after swaps. All native details sections now have a clear disclosure indicator. Manual group reallocation remains a separate refinement backlog item.

**Version 0.3.1 – Coordinated cross-group Swiss.** Optional `rules.crossGroup` (false by default) now enables stage-level generation. Each coordinated round includes all groups with rounds remaining, allowing unequal round counts but requiring all existing stage fixtures to be completed before the next batch. Each even group pairs internally. Each odd group contributes one participant to either an external match against another odd group or, if the number of active odd groups is odd, one actual bye. The total workload per round is floor(active entrants/2) matches and active entrants modulo 2 actual byes. Five nine-character groups over four rounds produce 88 actual fixtures and four byes rather than 80 fixtures and 20 byes. True bye selection respects least prior actual byes among active odd groups, the configured allocation method and explicit eligible manual override. Cross-group candidates prefer fewer previous external fixtures, then lower points; matching prefers close scores. Internal pairing uses existing Swiss search with forced float selection; cross-group search checks repeat restrictions stage-wide, with a bounded search and explicit failure. Last-resort repeat mode tries the strict search first. No globally optimal or future-round feasibility guarantee; conservative independent no-repeat limits retained. Independent mode unaffected.

Data: schema 5; schema 1–4 migration preserves prior records, settings and results. Each cross-group match is one shared match with primary `groupId`/`roundId` and additional `crossGroupId`/`crossRoundId` in context, referenced by both relevant round records. Validation enforces coordinated round sequence, ownership, unique fixtures, exact group membership, correct external/bye counts, repeat restrictions, actual bye eligibility, and no orphan matches. Round batch creation and discard are atomic at snapshot boundary; discard is permitted only if every fixture in the latest batch is untouched. Earlier stage rounds are locked, including fixtures of groups that finish earlier. Match histories count the record once. Group standings count only their own members; stage-wide actual opponent points and win records feed opponent-based tiebreakers, without treating external participants as byes. Raw opponent points are not normalised for different round counts. No changes to the game app. Coordinated preview supports regeneration and manual actual bye override; pair swaps are currently independent-mode only. Cross-group rounds record manual bye and repeat metadata; no manual swap metadata until that feature is supported.

Verification: 51 Node tests passed (41 prior regression cases, 10 new cross-group cases), including the full 45-character five-group four-round simulation, shared-record scoring and Buchholz, actual bye eligibility, unequal round counts, result locks, batch discard, corrupt references, atomic rejection, migration and rendered controls. All JS syntax checks passed. Local Chromium smoke test remains blocked by ERR_BLOCKED_BY_ADMINISTRATOR; `tests/cross_smoke.py` is supplied for browser acceptance but not verified live. Next after acceptance: 0.4 multi-stage tournament qualification and championship progression. No actual user saves accessed or modified.


**Version 0.3.1 acceptance:** User confirmed all tests passed and requested a quick way to delete tournaments and matches because test records were cluttering the lists.

**Version 0.3.2 – List cleanup patch.** Every tournament card has a direct Delete action, regardless of draft, active, completed or archived status. Standalone match cards have a direct Delete action regardless of status. Both lists offer Select multiple, then Delete selected; only visible eligible records can be selected. Match source/status filters can narrow the list before selection. Confirmation is mandatory for each deletion or batch. Tournament confirmation states the number of associated match records that will also be deleted. Deleting a tournament permanently removes the tournament, all nested stages/groups/rounds/byes and all linked matches (including results, revisions and shared cross-group fixtures, counted once), in a single validated IndexedDB snapshot transaction. Unrelated tournaments and standalone matches are retained. Individual tournament fixtures remain protected from deletion; their tournament may be deleted as a whole, or an untouched latest round discarded under existing rules. Archive remains a non-destructive alternative to deletion. Standalone match deletion removes games and revision history. Deletion is irreversible except by restoring a prior backup. No automatic deletion or cleanup of existing records. No schema changes (schema 5); version and offline cache bumped to 0.3.2. Manual allocation UI unchanged. Multi-stage tournaments remain the next feature release, 0.4.

Verification: 56 Node tests passed (51 regression, five deletion tests including cross-group cascade, unrelated data preservation, bulk operations, invalid selection rejection and standalone match controls/confirmation). JavaScript syntax checks passed. Mobile browser smoke test `tests/deletion_smoke.py` supplied; local Chromium navigation still blocked by ERR_BLOCKED_BY_ADMINISTRATOR. Actual browser UI, persistence and offline deletion remain for acceptance testing.


**Version 0.3.2 acceptance:** User confirmed all acceptance tests passed. No further deletion or UI changes requested.

**Version 0.4.0 – Sequential multi-stage Swiss.** The active tournament may now progress through an arbitrary sequence of Swiss stages. When all groups in the current stage finish, the overview displays an advancement panel. Select the next stage name and qualification policy: individually specified top or bottom counts per group, percentage per group (rounded up), minimum tournament points, minimum actual wins, or manual selection. Counts can be zero. At least two unique entrants are required in the next stage. Optional wildcards rank non-qualifiers by points per scheduled round, allowing different group round counts; this is a house rule, not a guarantee of comparable strength. If a group cutoff is unresolved, wildcard selection is blocked until the user chooses a manual combined selection; wildcard boundary ties themselves can be resolved manually. Equal cutoff ranks are never resolved by seed or randomness without explicit selection. The preview identifies automatic qualifiers and the number of characters to select from each tied subset. Confirming advancement creates a saved pending stage and locks the source stage results. No fixtures are created until setup is finalised and the user generates the first round. Qualified membership is fixed; group allocation, round counts, scoring, bye policies, tiebreakers and match formats remain configurable with the existing setup UI. The default is one group with a recommended round count, inherited source rules except cross-group coordination defaults off, and a complete reset of points, byes, results and repeat-opponent history. Source group order and rank determine the initial entrant order, usable for existing seed-order options. The stage can be reopened before any fixtures are generated, then cancelled while pending to unlock the source; completed or started stages are never silently removed. Earlier stages are visible in stage navigation with read-only standings and results. Match context now displays stage name. Tournament workload aggregates configured stages; stage overview estimates its own workload. An overall tournament is shown as completed when all configured stages finish, but may be extended until archived. No future stage is automatically created.

Data architecture: schema 6, additive migration from versions 1–5. Existing tournaments and match records are preserved; initial stages retain their original structure. Each additional stage has a unique ID, `dependencies:[sourceStageId]`, `configurationPending` and a `qualification` record containing source stage ID, policy, selected IDs, source rank/points/wins/group/round-count snapshot and timestamp. Group membership must match the qualification record when finalised. Validation recalculates qualification from source results, rejects altered snapshots and invalid dependencies, validates every stage's fixture graph, and rejects orphan or duplicate IDs in multi-stage data. The existing Swiss engine operates through a stage-scoped projection to keep prior-stage fixtures out of pairing history; the shared match store retains one record per match. Earlier-stage fixtures are locked after advancement even if their last round would otherwise be editable. Stage changes are saved in the same validated snapshot transaction as other data changes. Deleting the whole tournament still cascades through every stage, preserving unrelated records.

Scope decisions: 0.4.0 implements fresh-score sequential advancement, not parallel championship/consolation branches, upfront stage planning, points carry-over, bonus points, avoiding earlier-stage opponents, or play-off fixtures for cutoff ties. Those remain planned for 0.4.1 or later format releases. Qualification rules can be chosen after finishing the source stage; it is advisable to decide them beforehand for fairness. Manual group reallocation UI remains on refinement backlog. No original game-app files or user saves were accessed or altered.

Verification: 66 Node tests pass (56 prior regression cases, 10 new advancement tests), including simulated 45-character qualification (66 matches, three byes) feeding a four-round 16-character championship (32 matches), exact cutoff choices, wildcard ties, percentage/threshold/manual policies, pending-stage cancellation and result locks, cross-stage cross-group fixtures and discard, schema 5 migration, corrupted snapshots, cascade deletion, and rendered controls. The 45-character simulation uses three qualifying rounds for every group; per-group round counts remain configurable. Browser smoke test `tests/stage_smoke.py` was attempted with local Chromium and failed at initial navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`), so actual mobile UI, IndexedDB persistence and offline operation require acceptance testing. No user data used in tests.


## Revision 1.8 — Playtest 0.4.1 (extended advancement)

**0.4.0 acceptance:** user confirmed all tests passed. 0.4.1 implements dependency-tree stages, persistent next-stage planning and four carry-over modes. Schema 7 (backwards migration from schema 1–6); PWA cache dt-tournament-0.4.1. No changes to IndexedDB store name.

### Stage dependency and integrity

Each new stage references one previously completed source via `qualification.sourceStageId` and `dependencies`. Creation order is topological, not necessarily chronological play order. Sibling stages cannot share an entrant; a source is locked as long as it has any child. Any leaf stage may run independently. Fixture edits and round changes target the selected stage ID, not the last stage. A pending stage can be cancelled if it has no fixtures or children; only cancelling the last child unlocks its source. Validation checks unique IDs, snapshots, source completion, dependencies, disjoint sibling membership and carry points. Shared matches are still stored once within their own stage. All materialised stages must finish for completion.

### Plans and consolation

`stage.advancePlan` optionally holds `{name, policy, carry, rounds}`. Available once the stage is finalised and before it completes. `rounds=0` means automatic; a positive count initially applies to a single group. Save and reload, preview at source completion, confirm manually. One saved plan per source; stage allocation and scoring are configured after advancement. Plans do not generate matches. A completed leaf with a saved plan is labelled Awaiting advancement in the home list. Remove a plan before reopening source configuration. On a completed source with children, the remaining-character action preselects unassigned entrants for a new manual qualification branch. Further advancement from each branch is supported; merging different source stages is not.

### Carry modes

`qualification.carry = {mode, bonus}`; historical stages with no carry metadata default to reset. `reset`: zero points; `points`: raw source total; `bonus`: (worst numerical qualifying rank − own source rank) × bonus; `seeding`: zero points, group order by source rank then points per scheduled round, seeded-halves opening. Rules contain `startingPoints` only for points/bonus, validated against the immutable qualification snapshot. Standings include these values in total points, opponent-score calculations and pairing; win/loss/bye/game histories stay fresh. Wildcard comparison still divides total points (including carry) by scheduled rounds. No previous-stage fixtures are copied, and carry of relevant prior results remains outstanding. Random/manual reallocation can change seed order. Default remains reset.

### Tests and roadmap

75 automated tests pass (66 regression + 9 branching/plan/carry tests), including schema-6 migration, disjoint parallel stages, source locks, non-latest stage cancellation and snapshot tamper rejection. JavaScript syntax checked. Chromium local navigation blocked (`ERR_BLOCKED_BY_ADMINISTRATOR`), so browser/offline acceptance is outstanding. 0.5 additional formats is next after acceptance; 0.6 statistics, 0.7 UI refinement, 0.8 integration remain planned. Manual group reallocation backlog retained.

## Revision 1.9 — Playtest 0.5.0 (additional formats and templates)

**0.4.1 acceptance:** user confirmed all tests passed. 0.5.0 adds round-robin, single-elimination knockout and reusable first-stage templates. Schema 8 migrates versions 1–7; IndexedDB store unchanged; cache dt-tournament-0.5.0. Existing Swiss defaults and historical fixtures are preserved.

### Fixed-format stages

The Groups setup screen selects `stage.format` (`swiss`, `roundRobin`, `knockout`). Fixed formats mirror the format in `rules.format` for standings calculations; Swiss retains its original rule shape. `formats.js` is the fixed scheduling engine; all played fixtures use existing match records, edit locks and round progression. Format is per stage, not per group. No cross-group pairings or manual fixture swaps in fixed formats; no changes once fixtures exist. Round counts are recalculated whenever group membership changes. Each group advances independently. Format may change between stages of the same tournament; qualification continues to use the previous stage's authoritative standings. A new stage defaults to Swiss and can be changed during setup.

Round-robin: circle rotation in group seed order, each unordered pair exactly once, N−1 rounds for even N, N rounds for odd N. Odd groups each receive exactly one actual bye per character; existing configurable bye points and tiebreaker adjustment apply. Normal points standings, draws and series settings apply. No double round-robin yet.

Knockout: single-elimination seeded bracket, initial bracket size next power of two, highest seeds receive automatic first-round advancement as needed. Group membership order is seed order; random group allocation can randomise it. Initial non-playing advances stored in `round.advanceIds`, not as matches or scored byes. Subsequent bracket slots determined by the actual previous-round winners, with decisive series required (draws disabled). N−1 played matches, ceil(log2(N)) rounds; workload's bye count represents automatic advances in this format. Final rank is bracket progress rather than points, tied elimination rounds share rank, and surviving characters share first place until elimination separates them. Points/carry-over data remain stored if configured but do not determine knockout ranks or bracket advancement. No third-place fixture, double-elimination or graphical bracket yet. Next stages may use knockout ranks for qualification; wildcard points comparison across unequal groups remains a house rule. No automatic overall champion across separate knockout groups.

Validation reconstructs fixed schedules from the original group order and completed prior results, rejects altered pairings, missing/duplicated fixtures, invalid automatic advances and incomplete earlier rounds. Existing discard and result-lock protections also apply to fixed stages. Stage format and all fixtures share the existing local snapshot save transaction.

### Templates

Top-level `templates` array, each `{id,name,config}`. A template stores a cloned, valid draft first stage, with selected entrants, group order, format, rules, round counts and optional next-stage plan. Group quota keys remapped to fresh IDs. No matches, scores, historical qualification records, later materialised stages or prior tournament identifiers. Creating from a template generates another fresh draft with unique tournament, stage and group IDs. Template deletion affects no tournament. Backups and imports include templates; older backups acquire an empty array. Changing draft format/group membership clears a copied next-stage plan to avoid stale quotas. Configuration may be saved via Review or the first-stage overview; invalid drafts cannot become templates. Template UI is a collapsible section on the tournaments list. Full multi-stage plan templates, entrant-free templates and separate template editing are deferred.

### Verification and roadmap

84 automated tests passed (75 regression tests, with schema expectations updated from 7 to 8, plus nine format/template tests). Schedule coverage and full knockout simulations exercise every participant count from 2 to 45. Tests include mixed-format advancement, no duplicate round-robin fixtures, odd byes, seeded advances, tampered schedule rejection, untouched round discard, template remapping, migration and rendered controls. Syntax and archive integrity checks pass. Browser navigation attempted and blocked (`ERR_BLOCKED_BY_ADMINISTRATOR`), so UI, IndexedDB and offline behaviour require user acceptance. Manual allocation refinement remains on backlog. Next 0.6: historical character statistics, filters, matchup matrix and optional Elo; 0.7 UI refinements/exports; 0.8 integration.


## Revision 1.10 — Playtest 0.5.1 (format-sensitive UI and knockout bracket)

**User feedback:** single elimination must not present irrelevant group configuration or league standings. 0.5.0 acceptance is not yet complete. 0.5.1 is the replacement playtest. Schema remains 8; cache dt-tournament-0.5.1.

- New knockout drafts use one internal group record (the bracket) covering all selected entrants; internal shape is retained for fixture validation, qualification and backwards compatibility. Switching to knockout consolidates existing allocations, retains seed order where possible, and adds missing entrants. Switching away restores group controls but does not restore former allocations. Existing activated multi-bracket stages remain separate and unmodified; legacy drafts can explicitly convert before finalisation.
- Format-dependent setup: Bracket step instead of Format & groups, automatic counts, seed order and randomisation, match series rules only, no scored bye or tiebreaker controls. Round-robin retains grouping but hides Swiss-only controls. Review reflects the selected format. Single-bracket qualification labels refer to finishers rather than groups.
- `bracketProgress` in formats.js is a read-only projection of seeded slots and existing shared fixture results, using null for empty seeds and undefined for unresolved feeders. The UI shows automatic advancements, each completed winner, undecided feeders, clickable committed fixtures and the final champion. The stage overview shows the single bracket directly; older multi-bracket stages allow choosing a bracket. No league table is shown. Bracket scroll is local to the panel, with connected columns, full names, explicit status text and winner/loser styling. A subsequent round still requires preview and confirmation; its known entrants appear before confirmation. No changes to fixture locks or result recording.
- 88 automated tests passed (84 regression plus 4 covering format-specific setup, all 2–45 entrant bracket projections including partial results, overview rendering and legacy compatibility). Syntax checks passed. Browser smoke attempted and blocked by ERR_BLOCKED_BY_ADMINISTRATOR; actual mobile scroll, interaction and persistence require acceptance. No data migration is needed. Next after acceptance: 0.6 statistics and ratings.


## Revision 1.11 — Playtest 0.6.0 (historical statistics and ratings)

**Acceptance:** user confirmed all 0.5.0/0.5.1 tests passed. This release adds the independent derived statistics module (`src/statistics.js`) and its UI (`src/statistics-ui.js`). No persistent aggregate, rating cache or schema migration; schema remains 8, offline cache dt-tournament-0.6.0. All original match and tournament records retained. Statistics are rebuilt on demand from the live snapshot, not revisions. The new optional stage rule `rated` defaults to true when absent, is validated as a boolean when present, and is inherited by generated fixtures across all formats including cross-group matches. Fixture validation checks agreement; existing rated fixtures remain valid.

- One completed series equals one match in W/L/D, Elo, form, set and opponent totals. Games within completed series contribute individually to game results, initiative, health/CP/turns/duration/ultimate statistics. Incomplete/cancelled series excluded even when some games recorded. Zero is a valid measurement; null is omitted. Each average includes its sample count. Win percentage = W/(W+L+D); opponent score rate for matrix colour counts draws as half. Unknown starter excluded from first/second comparisons. Draw breaks winning/losing streak. Byes and automatic advances never enter match statistics. Cross-group match record counted once.
- Elo initial 1500, fixed K 32, no rating floors, no rounding during calculation; display rounds to whole points. Two-player expected score logistic base 10, scale 400. A draw is half a win. Rated completed series only, replay chronologically by latest recorded game date, then match ID. History includes pre-match opponent rating for averages and post-match ratings/changes. Corrections, deletion and import rebuild all affected later ratings. Unrated characters display dash until first rated series. Rated/casual control available per standalone match or stage; not retroactively applied to established tournament stages.
- Statistics filters: match source, rated/casual, local inclusive date range, individual tournament, and character set for rankings/matrix rows. Elo and tournament achievements deliberately remain all-time and are labelled; filters affect other match-based statistics. Rankings sort by Elo, win percentage, victories or matches played. Character profiles accessible from catalogue and rankings, with individual head-to-head, set results, initiative, optional game metrics, recent ten results, rating trend and latest ten rating movements. Scrollable matrix has all 45 opponent columns and selectable populated cells, sample counts, sticky headers/row labels. No fabricated zero-sample percentages.
- Tournament statistics: entered (non-draft), completed (all created stages complete and no unfulfilled saved advancement), number of advancement records, outright completed group wins, mean completed group rank. Overall title requires one terminal stage, one group and a unique winner; parallel branches/ties have no inferred overall title, but group wins are tracked. No claim of objective hero strength; reflects this user's recorded matches.
- Explicit seed by Elo action in knockout bracket configuration and Swiss scoring. Sorts within groups, maintains membership, retains order for equal ratings, sets Swiss opening to seededHalves. Seed order persists as part of configuration; later results cannot reseed existing rounds. Changing allocation/order may invalidate saved advancement plan as in earlier releases. Ratings remain optional via rated/casual, fixed K for this release. Historical statistics are not exported as CSV until 0.7; full JSON already contains the authoritative records.

**Verification:** 102 automated tests passed (88 regression + 14 new: empty data, Elo arithmetic/ordering, series vs games, missing measurements, exclusion of unfinished series, filters, correction/deletion, streaks, byes, cross-group deduplication, knockout advances/title/deletion, Elo seeding, stage rated flags, UI output, branching and casual cross-group). JS syntax checks passed. Browser smoke `tests/statistics_smoke.py` attempted but Chromium blocked localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`), so real mobile interaction, offline reload and persistence await acceptance. Next 0.7 UI and portability; retain manual allocation refinement backlog. 0.8 external game app integration remains planned.


## Revision 1.12 — Playtest 0.6.1 (format-aware stage advancement and concise README)

**User feedback:** shorten README so that only the latest release is explained in full; prior release notes should be very brief summaries. Next-stage configuration must offer the available formats and react immediately to the selected type. User has not explicitly confirmed all 0.6.0 acceptance tests; these remain outstanding alongside this patch. UI refinement remains next after acceptance.

- Both advance planning and completed-stage qualification now expose a format selector (Swiss, round-robin, single elimination/knockout). `advancePlan.format` is optional for backward compatibility; omitted format defaults to Swiss. Plans persist, survive backup validation and template copying, and are passed directly to `addStage`. The new pending stage is created in the specified format before its setup wizard opens. No separate knockout format is introduced: single elimination and knockout are synonymous here.
- Format-specific fields: Swiss allows a planned round count (0 for automatic), round-robin calculates rounds from group sizes, single elimination calculates its bracket from all selected qualifiers and does not offer scoring carry-over. Only point-based formats offer starting points/position bonuses; the bonus input is conditional on choosing bonus mode. Knockout offers default entrant order or qualification seeding. Switching to knockout clears incompatible point carry-over (also when changing format in the pending setup wizard); switching back restores applicable controls, not cleared values. The format selector and seeding selector preserve checked qualifiers and do not invalidate the qualification preview. Qualification method and cutoff ties continue to derive from the source stage, not the destination format.
- `addStage` validates the requested format and initialises its round counts and rules through the existing fixed-format helpers; knockout uses `configureBracket` and disables draws. Swiss alone accepts explicit planned rounds. Plan validation rejects unknown formats, nonzero planned fixed-format rounds and knockout points/bonus carry-over. Existing saved plans remain valid, as do previously created active stages. No schema migration (schema 8); service worker cache updated to 0.6.1. Existing match records and results are unchanged.
- README shortened from 32,483 bytes to 4,746 bytes; standing deployment instructions, full latest update and its acceptance checklist, and one-line summaries of older versions. Detailed technical history stays in this document. Keep the same README structure in future releases.

**Verification:** 106 automated tests passed (102 regression plus 4 covering format-specific advancement UI output, creation of each format, correct round counts and knockout rules, plan/template/backup persistence, rejection of incompatible settings, and legacy defaults). JavaScript syntax checks passed. Added `tests/advance_format_smoke.py` for mobile browser interaction, including preserving manual qualifier selections and direct knockout configuration. Execution with system Chromium failed at localhost navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`; live UI and persistence require user acceptance. Next: 0.7 UI refinement and portability, then 0.8 integration.


## Revision 1.13 — Playtest 0.7.0 (touch-first allocation and tournament filtering)

**Acceptance:** user confirmed all tests pass following 0.6.1. Treat 0.6.x as accepted and proceed with the first focused UI refinement. Manual group reallocation was identified as awkward in the 0.1.0 acceptance and deliberately deferred until this phase. No schema migration; schema remains 8. Offline cache dt-tournament-0.7.0.

- Replace the long per-character allocation dropdown list with full-name character buttons within each group and a separate Unassigned section. Select a character, then Move here on a destination group (including Unassigned), or use the shared destination picker and Move. Picker defaults to the current allocation, so it does not accidentally unassign by default. Selected character highlighted; Cancel deselects. Selection is transient and stage-scoped; leaving allocation, changing stage or switching to knockout clears it. Group names, round fields, recommendations, original-block/set/single presets and random allocation remain available. On sufficiently tall displays the toolbar is sticky below the app header; on short landscape displays it is static to avoid obscuring content.
- Explicit Swap mode exchanges the selected character with a second character from another group, including an unassigned character. Same-group targets disabled; same-group, identical and unknown IDs rejected by the atomic `swapGroupEntrants` domain helper. Existing seed positions and group sizes are preserved. No new persistent fields. Moves use existing `move`; the existing transactional `edit`/`change` path applies to initial and pending later stages, saves through IndexedDB, recalculates fixed-format rounds, and clears invalidated advancement plans. Swiss configured round counts remain user-controlled. Knockout configuration is unchanged.
- Tournament list supports all/active/draft/completed/archived filters, including derived awaiting-advancement and pending-setup states. Order newest updated first. Filter is session-only and resets to all on creating a new draft (including from a template). Changing filters exits bulk selection so hidden records cannot be accidentally selected for deletion. No record is removed by filtering. Main nav marks the current page with aria-current.
- Keep README concise: full latest release only, one-line older summaries. Future 0.7 work: character portraits require the source artwork (not present in this tournament release); CSV data export, match entry, standings and broader layout review remain separate work. 0.8 integration remains planned. No new assets or runtime dependencies introduced.

**Verification:** 110 automated tests passed (106 regressions plus 4 covering atomic swaps, seed positions, unassigned exchanges, invalid inputs, allocation UI markup, round-robin recalculation and knockout exclusion). Updated foundation browser smoke for the new controls and added `tests/allocation_smoke.py` for mobile moves, swaps, filtering and reload. Execution with system Chromium failed at localhost navigation with ERR_BLOCKED_BY_ADMINISTRATOR; real mobile interaction, IndexedDB persistence and offline behaviour require device acceptance. JavaScript syntax and archive integrity checks pass.


## Revision 1.14 — Playtest 0.7.1 (outstanding fixtures and completed history)

**Acceptance:** User reported everything else looked good in 0.7.0, with a request for fixture ordering, collapsible completed matches and status colours. Treat 0.7.0 as accepted. User explicitly excluded knockout from this change. Schema remains 8; cache dt-tournament-0.7.1.

- Swiss and round-robin group views partition generated fixtures into outstanding and completed. Unplayed fixtures precede other outstanding statuses, retaining original order within each priority. All completed results appear in one native details disclosure per group, organised by round (newest first) with a result count; closed by default during an ongoing stage and open by default once the displayed stage is complete. The disclosure resets to its default on rerender; no saved data changes. Active round metadata remains visible, and finished round metadata is in history. Existing bye, cross-group badge, round discard and match navigation behaviour retained.
- Explicit textual status labels: Unplayed uses theme red, Postponed/In progress gold, Completed (with winner/draw) green, Cancelled neutral. Colour is supplementary to text. Completed history summary uses green and existing disclosure arrow. Knockout renderer and bracket CSS untouched; standalone matches and global Matches list untouched. No engine, save schema, dependencies or artwork changes.
- README retains only full current release details and short prior release summaries. Further UI refinements, artwork, exports and integration remain on roadmap.

**Verification:** 114 automated tests passed (110 regression + 4 fixture display tests: status order/classes and no data mutation, grouped history and byes, round-robin/knockout isolation, shared cross-group match display). Updated Swiss browser smoke to expand history before selecting old results; attempted with system Chromium and blocked by localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`). Live mobile/browser checks remain outstanding. JS syntax and ZIP integrity checked.


## Revision 1.15 — Playtest 0.7.2 (bulk allocation and incremental release packages)

**Acceptance:** User confirmed all 0.7.1 tests passed and requested multi-character moves and swaps, with future releases containing changed files only. Schema remains 8; app/cache version 0.7.2.

- Allocation selection is now a transient list of character IDs, rather than one ID. Tap to toggle, with selected count and gold source highlighting. Move selected characters from one or several sources to a destination group or Unassigned. Existing destination members retain positions; incoming members append in selection order. The destination picker starts with an explicit placeholder, preventing accidental unassignment. A per-group Move here / Move N selected here shortcut remains available.
- Swap is available when the source selection belongs to a single group, including Unassigned. Select the same number of targets from one other group; target chips turn green. Source selection is frozen during swap; Back returns to selection; Cancel clears both sides. Explicit Confirm swap is required, including single-character exchanges. Existing group sizes and seed positions are retained, replacing selected slots in existing order, not tap order.
- Domain helpers validate all selected IDs and group constraints before mutation. The existing edit transaction saves the whole operation once, refreshes round-robin counts and invalidates obsolete advancement plans. Swiss rounds remain manually controlled. Selections clear when changing stage/format/membership, leaving setup or completing an operation. Pending-stage setup starts on allocation before selection state is initialised. No change to match records, knockout rendering or tournament engines.
- **Release policy:** subsequent updates are changed-files-only ZIP overlays against the immediately preceding release, with relative paths preserved and the base version stated. Include modified source, styles, version/cache metadata, tests and documentation only. Never remove untouched repository files; a clean installation requires a full baseline plus patches in order. README remains concise (full current notes, one-line older summaries).

**Verification:** 120 automated tests passed (114 previous tests including updated allocation markup expectations, plus six bulk allocation tests: multi-source moves, ordered equal-sized swap, unassigned exchange, atomic rejection, selection controls, fixed-format behaviour). JS syntax checked. Updated mobile browser smoke attempted but blocked at localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`). Real touch interactions, IndexedDB and offline reload require acceptance. Patch overlay verified against 0.7.1.


## Revision 1.16 — Playtest 0.7.3 (CSV portability)

**Acceptance:** User confirmed all 0.7.2 tests passed. Proceed with outstanding CSV export milestone before further UI/artwork work. Schema remains 8; app/cache version 0.7.3. Changed-files-only overlay against 0.7.2.

- New pure `src/csv.js` module produces six read-only exports: match records (one row per fixture, all statuses), individual recorded games (including games in unfinished series), group standings/knockout ranks (provisional/final marker), separate byes and automatic advances, character statistics and directional head-to-head records. Preserve stable IDs, context names, stage/round references and current results; shared cross-group matches appear once with both groups. Byes do not become matches; knockout automatic advances have blank scored points and knockout rank exports omit scored standing metrics. Existing engines remain authoritative. Statistics use completed series only, existing filters and catalogue order; all-time Elo and achievements explicitly labelled. Unknown values remain blank, numeric zeros preserved. Head-to-head rows are directional, not a square matrix.
- Settings export type and scope selectors allow all records, standalone matches, or a particular tournament. Standings/bye exports reject standalone scope. Statistics rankings and matrix views provide direct CSV exports using existing filters and row character set. CSV uses comma delimiter, CRLF records, UTF-8 BOM, quote escaping and apostrophe prefix on formula-like user text for spreadsheet safety. Files downloaded locally via Blob URLs; no server or persistence writes. CSV is analysis-only, not a substitute for full JSON backup. Individual tournament JSON import/export and artwork integration remain outstanding.
- No database changes, no new dependencies. Service worker precaches the new module. README uses full notes for current release only.

**Verification:** 126 automated tests passed (120 regression plus 6 CSV tests covering escaping, partial series, null versus zero, cross-group deduplication, standings, bye/advance separation, filters, ratings, read-only behaviour and empty data). JavaScript syntax checks passed. Added browser download and offline smoke; attempted with system Chromium and blocked by localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`). Actual device download and offline checks remain outstanding. Patch overlay verified.


## Revision 1.17 — Playtest 0.7.4 (bounded searchable tournament selection)

**Acceptance:** User confirmed all 0.7.3 tests passed and raised the scaling issue of listing every tournament in the CSV dropdown. Schema remains 8; app/cache version 0.7.4. Changed-files-only overlay against 0.7.3.

- CSV scope selector now has only All records, Standalone matches only and Specific tournament. A shared, collapsible tournament picker appears only for Specific tournament. Eight results per page, sorted by most recently updated; search by name/date (case-insensitive, all search terms must match). Results show update date, character count and short ID for duplicate names. The selected ID and name remain visible outside the current page; scope/type/selection are session-only. Download disabled until a valid specific tournament is chosen. Explicit ID validation prevents accidental broadening of an export when an event is removed.
- The same picker is used in Statistics match filters, with All tournaments as a clear-selection option and no picker for standalone scope. Selecting a tournament sets source to Tournament. Existing statistics/CSV algorithms unchanged. Search and paging update only the results container, not the full view. Selection closes the picker. No new persistent fields or dependencies; new module precached.
- README remains concise; future releases contain only changed/new files. Individual tournament JSON import/export and artwork remain outstanding.

**Verification:** 132 automated tests passed (126 regressions plus six picker tests: 101-record pagination, search/no results, escaping and duplicate labels, exact scope and deleted IDs, statistics markup and delegated search/paging/selection). JavaScript syntax checks passed. Browser smoke attempted and blocked at localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); updated smoke includes selection, filtered downloads and statistics. Live browser checks remain outstanding. Incremental overlay verified.


## Revision 1.18 — Playtest 0.7.5 (individual tournament transfer)

**Acceptance:** User confirmed all 0.7.4 tests passed. Implement outstanding individual tournament JSON portability; character artwork/visual identity and any further user-led UI refinements remain pending, followed by optional 0.8 game app integration. Schema remains 8; app/cache version 0.7.5. Changed-files-only overlay against 0.7.4.

- New pure `src/tournament-transfer.js` uses a versioned envelope (`kind: dice-throne-tournament`, `formatVersion: 1`, `schemaVersion: 8`, app version, export time, tournament, matches). Preserve the complete tournament object, IDs, timestamps, stages, groups, rounds, byes, qualification history/plans, settings and linked fixtures (including shared cross-group matches once), results, partial series and revision histories. No standalone matches, other tournaments or templates. Derived standings and historical statistics/Elo recompute from underlying records, not imported totals. JSON export is read-only.
- Import validates the envelope, isolated competition through the existing backup/fixture validators, safe and unique record IDs, date metadata, and unrelated record ID collisions. Validates the prospective merged database before assigning arrays. Use the existing queued clone/save transaction; failed validation or save cannot replace live data. New tournament ID adds a record, irrespective of matching names. Identical record is a no-op (semantic JSON comparison ignores key order and match array order). Differing copies with the same ID require explicit confirmation to replace the entire tournament and all its linked matches. Show local/incoming update times, stage and match/completion counts and warn even newer local-only progress is lost. Recheck the local snapshot at commit to avoid overwriting changes since confirmation. No partial result merge, copy-as-new, automatic conflict resolution or cloud synchronisation. Current-schema files only; full backups remain distinct and use the existing restoration flow.
- Settings has a separate Individual tournament transfer panel with the shared searchable, paginated picker, disabled export until a valid event is selected and separate JSON file input. Import does not alter unrelated tournaments, standalone matches or templates. All code runs locally and is precached; no new dependencies or persistence schema. Existing CSV and full backup controls remain unchanged. README retains full notes for current release only.

**Verification:** 138 automated tests passed (132 regressions plus six transfer tests covering isolated export, saved plans, partial series, mixed-format branches and shared cross-group fixtures, duplicate/same-name imports, explicit replacement and stale preview protection, rejection of malformed/colliding/orphaned data, draft/archived records). JavaScript syntax checks and incremental overlay verification passed. Browser smoke attempted with system Chromium and blocked by localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); device download, file selection, persistence and offline checks remain outstanding.


### Acceptance addendum — 0.7.5

User confirmed all 0.7.5 acceptance tests passed. Individual tournament transfer is accepted. Re-ran the accepted baseline: all 138 automated tests passed. No application or schema changes. Next: character portraits and visual identity, using the existing Dice Throne Hero Faces and logo assets. The original artwork files are listed in the Library but their bytes were not accessible in this session; obtain the source files before implementing the artwork release. Retain the changed-files-only patch and concise README policies.


## Revision 1.19 — Playtest 0.7.6 (supplied character artwork and visual identity)

**Acceptance:** User confirmed all 0.7.5 tests passed and supplied Hero Faces and Dice Throne logo files, then approved the artwork plan. Schema remains 8; app/cache version 0.7.6. Changed-files-only overlay against 0.7.5.

- Keep stable character IDs and add catalogue artwork paths (`./assets/portraits/<id>.webp`). All 45 source images are matched; special filename mappings: pyro → pyromancer, headless → headless-horseman, Teant → treant, vampire → vampire-lord, Rogue → rogue, remaining camelCase names become kebab-case. Preserve original bytes for 44 portraits; downscale the oversized Alchemist image to 179 × 323. Original logo optimised to a local 512-pixel-wide WebP with alpha retained. Updated 192/512 PNG install icons use the logo within the safe central area on the existing dark background. Browser-controlled installed icon refresh may lag.
- Shared `src/portraits.js` supplies decorative, fixed-dimension, rounded artwork with visible character labels and known-ID-only paths. Small thumbnails are cropped toward the face, medium thumbnails used for catalogue and result choices, larger match/detail/profile artwork retains full original aspect ratio. Unknown match slots have a placeholder. Character selection, allocation, qualification, fixtures, Swiss/round-robin standings, independent pairing previews, match history, profiles and statistical character links use the same local portraits. Native dropdowns remain text-only, with larger portraits above the match selectors. Existing knockout bracket markup, scoring, bulk allocation, match logic and data are unchanged. Retain the dark/gold palette with a subtle warm header border and compact logo. No new dependencies, remote assets or schema fields.
- Service worker precaches all 45 portraits, logo, icons and portrait helper. Patch includes the new assets directory. All file paths are relative to the application root, compatible with GitHub Pages project subpaths. README contains current release details and short prior summaries only.

**Verification:** 144 automated tests passed (138 regressions plus six artwork tests covering catalogue coverage, valid cache paths, known-ID rendering and placeholders, allocation, fixture and statistics/match markup). All source images decode, dimensions checked, JavaScript syntax and incremental overlay verified. Browser smoke attempted with system Chromium and blocked by local navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); visual sizing, mobile interaction and actual offline reload require device acceptance. Remaining work: user-led UI refinements as required, optional 0.8 game app integration and stable release.


## Revision 1.20 — Playtest 0.7.7 (independent match-up filters)

**Acceptance:** User requested independent filtering of horizontal and vertical matrix axes and filtering of character head-to-head tables after 0.7.6. No explicit artwork acceptance yet. Schema remains 8; app/cache version 0.7.7. Changed-files-only overlay against 0.7.6.

- Matrix rows and columns each have a separate set selector (all seven catalogue sets plus All sets). Defaults are full roster; same-set shortcut copies row set to columns, reset restores both axes. Show the actual row and column counts. Matrix filters are independent of rankings and global match filters (source, rated/casual, date, tournament). Clear stale selected cell detail on filter changes. Keep fixed labels, existing cell scoring and scrolling.
- Character profile Head-to-head table has separate opponent set and exact opponent selectors. Opponent choices are recorded opponents in the chosen set and current match selection. Show a count and empty-state message; set change clears specific opponent. Clear opponent filters restores all records. Reset these profile filters when opening a character. Other profile sections and totals are not filtered by this table-specific selection. UI filters are session-only, not stored in backups.
- Direct matrix CSV export applies both axes through the existing directional export, preserving global match filters. Settings exports are unchanged. No scoring, rating, data or artwork changes; no schema migration or new dependencies. README retains latest release in full and brief previous summaries.

**Verification:** 149 automated tests passed (144 regression plus five tests for matrix dimensions across set combinations, cell/detail filtering, profile table isolation, directional CSV and controller state/reset behaviour). JavaScript syntax and incremental overlay checks passed. Browser smoke attempted with system Chromium and blocked by local navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); mobile interaction and actual download require device acceptance.


## Revision 1.21 — Acceptance of 0.7.6 and 0.7.7

User explicitly confirmed all acceptance tests for both releases passed. Version 0.7.7 is the accepted standalone baseline, including artwork, offline asset availability and independent matrix and head-to-head filters. All planned standalone milestones through 0.7 are accepted; further refinements are user-led. Re-ran the 0.7.7 automated suite: 149 passed, zero failed. No application, cache or schema changes; schema remains 8. This is a documentation-only revision.

Next optional milestone: 0.8 integration with the existing Dice Throne game app. Inspect its current source, character IDs, match setup, completion and persistence before selecting a versioned exchange protocol. Preserve independent offline operation, avoid duplicate result imports, and require explicit conflict handling. Do not start implementation until the integration scope is agreed and both source baselines are available. Retain the incremental changed-files-only release policy and concise README.


## Revision 1.22 — Integration architecture review (design only)

User confirmed that the intended workflow is bidirectional: open either app, launch the other to start or record a match, and continue to the next fixture. User reports that Dice Throne Offline has no save feature. Recovered game 0.53.48 app.js nevertheless contains a single automatic localStorage state slot (`dice-throne-card-pilot-v2`); this is not a dedicated save manager and deployed behaviour is unverified. No general gameplay save manager is required.

See `integration-architecture.md` for the detailed source review, 45-ID mapping, proposed versioned URL-fragment handover, durable tickets/outbox/receipts, validation, series/fixture sequencing, offline constraints and phased 0.8 implementation. This proposal supersedes the earlier open transport decision in section 14, subject to acceptance and verification against the complete game source. Manager 0.7.7 source inspected and all 149 tests rerun successfully. Game latest 0.53.48 incremental UI source and earlier recovered engine/turn/hero/damage sources inspected; complete assembled current game source and actual deployed app URLs are still required before implementing/testing both sides. No runtime, schema or cache changes; application remains 0.7.7. No patch.


## Release 0.8.0 — integration foundation (revision 1.23)

- Exact game baseline received in `dice-throne-main.zip` (Playtest 0.53.48); paired game patch is 0.53.49. Full deployment URLs supplied by user and recorded in `integration-architecture.md`.
- User explicitly confirmed that initiative must be rolled normally in the game and actual starter returned with future results. Linked launch supports 50/50 HP, no fixed starter, distinct characters, next individual game slot. No predetermined initiative passed into the game. Existing optional autosave metadata captures the real starter independent of later turns.
- Validated URL-fragment launch and return navigation, shared ID mapping, per-attempt local navigation ticket and safe active-game replacement. No fixture/result data modified on navigation. Manual result recording remains available. No database migration. Save compares authoritative records atomically before writing to protect against stale windows.
- Linked setup uses standard non-promo play; test toggle starts off. Game core unchanged. Both service-worker caches include the bridge. Actual result recording, outbox, receipts and continuous next fixture flow are explicitly deferred to 0.8.1–0.8.2.
- 158 manager tests passed (149 regression + 9 integration); recovered game architecture suite with added bridge tests passed. Browser navigation blocked at localhost; mobile and offline device acceptance outstanding. Changed-files-only dual patches; no assets replaced.


## Release 0.8.1 — completed game transfer (revision 1.24)

- User confirmed all 0.8.0 / game 0.53.49 acceptance tests passed. Paired release: manager 0.8.1 and game 0.53.50. Versioned bridge v1 adds `result` and `ack` envelopes while retaining launch/return. Launch ticket snapshots match update timestamp and revision count; old tickets lacking these fields cannot automatically import results.
- Manager previews results before confirmation. `src/result-import.js` verifies exact stored ticket, character order, match revision/next game, fixture editability and draw/rated policy. Uses existing `withGames` so series, standings and Elo continue to derive from the same authoritative match records. Standalone results default casual, with explicit rated opt-in if no Test mode. Duration and ultimate counts are null.
- Atomic receipts: optional `bridgeReceipts` in schema 8 stores result ID, match ID and original envelope in same IndexedDB snapshot as result. Receipts survive deletion and are merged on full restore so stale results cannot resurrect deleted or rolled-back records; restoring an earlier backup does not permit automatic replay of already processed IDs. Individual tournament transfer preserves `bridgeResultId` on game and revision records; no separate global receipt export in individual transfers. Cross-profile transfers of unrecorded linked results need manual recovery, not automatic attachment to a different match.
- Game creates stable result ID at initiative setup; stores starter and Test-mode-used flag with existing single autosave. Result captured after final engine resolution, independent local outbox retained until explicit receipt or discard. No complete gameplay save system added. Older already-started games or mirror matches use manual recording. Storage errors visibly warn; explicit override only after acknowledging loss risk. No shared database or network service.
- 170 manager tests passed (158 + 12); game architecture suite with added completion/reload, receipt, standalone draw and test-use assertions passed. Shared bridge identical and caches versioned. Actual browser/PWA testing remains required. Next 0.8.2 continuous next-game/fixture sequencing; extended settings/stat capture deferred.


## Integration 0.8.2 / game 0.53.51

User accepted all 0.8.1 tests. After receipt, suggest next eligible game in series or fixture in current round; combined launch carries optional validated ackResultId, handled before new game setup. Revalidate target against latest database before launch. Other fixture selection, round generation and advancement use existing screens and remain explicit. No schema or gameplay rules changes. 176 manager tests and game architecture suite passed; browser acceptance pending.


## Integration 0.8.3 / game 0.53.52

User confirmed 0.8.2 functionality and subsequent version refresh. Historical accepted baseline at that point was 0.8.2 / 0.53.51.

Install with Dice Throne Offline 0.53.52. Linked matches accept known starting health of 1–60 per character (including asymmetric values). Configure standalone matches as before, or use the Custom starting health section of an unplayed, editable tournament fixture; it applies to every game of the series. Unknown or above-60 health remains manual. The existing 60-health healing ceiling and normal initiative roll are unchanged. Predetermined first-game starters still require manual recording or clearing the predetermined starter.

New games track ultimate activations once at first actual ability resolution, after Blind succeeds if applicable. Announcements and failed abilities do not count. Elapsed duration is measured from the end of initiative until completed-result capture, rounded to the nearest whole minute; includes pauses and time away. These statistics, actual initial health and existing result metadata transfer through optional v1 fields. Older results and ongoing games without tracking retain unknown values; zero is distinct from unknown. Existing records, CSV and statistics use the same fields, with no schema migration. Manager service worker refreshes HTTP-cache entries during installation.

Original release verification: 181 manager tests passed; the game architecture and UI simulation suite passed, including ultimate activation for all 45 characters and 30,932 baseline comparisons (3,254 transitions), as recorded in the supplied release documentation. The user subsequently confirmed both installed versions had been tested and accepted.

Next: 1.0 readiness review; no other features assumed.

## Baseline recovery and acceptance — 30 November 2026

Accepted installed versions: Tournament Manager **0.8.3** and Dice Throne Offline **0.53.52**, as confirmed by the user. The complete repository ZIPs supplied after the conversation reverted to an earlier development point are the authoritative baseline; ignore the older 0.8.2/0.53.51 patch offered in that earlier reply. No application code, schema, cache version or assets have been changed by this recovery.

Fresh recovery verification: version declarations and cache versions agree; shared integration bridge is byte-identical; all 73 manager and 155 game cache entries exist; syntax checks passed for the manager modules/service worker and game non-art scripts. Neither supplied repository includes its test directory. An earlier local test suite was recovered, with obsolete health and sequencing assertions updated to the actual 0.8.3 source, and four new custom-health/statistic result tests. All 178 recovered manager tests passed; the recovered game architecture/UI simulation suite passed without the optional original-engine baseline comparison. The exact 181-test release suite and original 30,932-comparison run were not reproduced; these remain historical verification, not new results. Browser smoke scripts are older and have not been rerun. Actual deployment and device acceptance are based on the user's confirmation.

Current sequencing uses `nextAction`: prioritise the same unfinished series, then an eligible fixture in the originating current round; otherwise offer a group, round, stage or tournament navigation action. Choosing an alternative fixture uses the existing tournament view, not a direct fixture dropdown. Cross-group fixtures listed in the originating round are eligible; other groups are explicitly selected. This supersedes any conflicting earlier mock-ups or proposals.

Next: a focused 1.0 readiness review, not another integration milestone. Preserve existing independent offline operation, schema 8 and bridge v1; review known defects, migration/backup and browser/device behaviour before release. Stable manager 1.0 is not yet issued. Game versioning remains independent.

## 0.8.4 – Pre-release user refinements

Accepted source baseline: manager 0.8.3, game 0.53.52. Only the manager is changed. Schema 8, integration v1 and game release remain unchanged. New cache: dt-tournament-0.8.4.

- Rankings: multiple whole sets and arbitrary individual heroes can be combined; all/none shortcuts; CSV respects selection. Profile-specific tournament picker limits options to entered non-draft tournaments (including entrants awaiting their first fixture); an incompatible prior selection is cleared.
- New tournament allocation: automatic group count equals complete sets selected, minimum one. Partial selections join the smallest existing groups; explicit manual allocation/presets or template groups disable automatic allocation. Existing saved groups are not rewritten.
- Swiss manual pool: available for opening and subsequent independent/coordinated rounds; starts from a legal preview with the chosen bye reserved. Add/remove pairs; no duplicates; retain existing repeat, bye and group parity policies. Preview validation uses the normal commit functions on a clone, then the actual commit validates again. The user corrected scope to Swiss only; round-robin scheduling remains unchanged.
- Knockout opening redraw (separate from manual pairing): randomised bracket seed order, with a different set of pairs or automatic advances guaranteed when possible. Available before opening confirmation or when all first-round fixtures are untouched; replaces confirmed opening round with new IDs after explicit confirmation. No redraw after any recorded or postponed fixture, later rounds, archived/locked stages or for two entrants. A redraw overrides seed order; outstanding game launch tickets for replaced fixtures cannot import. Later rounds remain winner-fed.
- Optional further stages: Main stage is the default name. Legacy single-stage Qualification displayed as Main stage in tournament overview and stage navigation without mutating original data. Next-stage panel only opens by choice or if saved plan exists. Completion without plan is unchanged; existing advancement policies and locks are retained.

Tests: 189 automated manager tests passed, including 11 new tests covering refinements and redraw; recovered baseline assertions adjusted for changed defaults and UI. Browser smoke/device acceptance not rerun. Patch includes recovered tests missing from supplied repository and changed documentation. No game application patch. Next: acceptance of 0.8.4, then 1.0 readiness review.


## 0.8.4 acceptance and 1.0 readiness review

User confirmed all 0.8.4 acceptance tests passed. Current accepted applications: Manager 0.8.4 / Game 0.53.52. Fresh regression checks: 189 manager tests and recovered game suite passed; identical v1 bridge and all listed cache assets present. Browser smoke navigation blocked by administrator policy. See `1.0-readiness-review.md` for evidence, reproducible backup/revision defects, storage and cache limitations, and release gates. Proposed next step is focused 0.8.5 hardening (game release only if needed), then device acceptance before Manager 1.0. No runtime, schema or protocol changes in this review.


## Legacy-code and offline-update audit

User reports crashes during game update preparation, not after successful installation. `offline-and-legacy-audit.md` records confirmed source findings: monolithic reload precache, eagerly parsed Base64 artwork (220.28 MiB of 223.50 MiB total), version-insensitive readiness, and conservative legacy candidates. Prioritise safe staged/bounded caching and verified target-version readiness; separate lossless binary artwork extraction and content-hash reuse from gameplay changes. No runtime changes or version bump. Manager hardening remains 0.8.5; game reliability requires a separate release and real-device acceptance before manager 1.0. Fresh 189 manager tests and recovered game suite passed. Exact crash cause not established.


## Game offline reliability patch — 0.53.53 (pending acceptance)

The manager remains 0.8.4 accepted, schema 8 and bridge v1 unchanged. Game-only incremental patch implements a verified, content-keyed shared asset cache, sequential preparation, progress/retry and natural activation after old windows close. 152 of 155 listed resources are byte-identical to 0.53.52. First migration still needs temporary storage for copied assets and the old UI cannot report the new worker's progress. Later updates reuse matching content keys without copying the entire cache. No artwork extraction or legacy deletion yet; no gameplay rules changed. Recovered game suite and 11 new simulated worker/UI tests passed; actual browser navigation blocked and Android upgrade/offline acceptance still required. Next: lossless artwork extraction after acceptance; manager 0.8.5 data integrity hardening remains separately outstanding.


## Game artwork externalisation — 0.53.54 (pending acceptance)

User confirmed successful installation of 0.53.53; broader device tests were not explicitly reported. 0.53.54 preserves the exact original bytes of all 1,373 WebP images, externalises them from the 47 old Base64 scripts and keeps the original script names as lightweight URL catalogues. All 1,528 resources are verified offline; total listed asset size 168.45 MiB (down 24.63%). The worker can reconstruct original images from the complete verified 0.53.53 cache without network downloads, processing one bundle at a time and checking each new hash; missing or changed resources use normal sequential downloads. The old complete cache is retained until natural activation, so the one-time conversion can temporarily use about 389 MiB before browser overhead. Recovered game suite, 15 simulated worker/UI tests and three actual artwork catalogue/hash tests passed. All original images and rewritten catalogues were directly compared against the supplied source archive; gameplay, hero modules, bridge v1 and manager 0.8.4 are unchanged. Real device upgrade, offline image/gameplay/integration checks are required. No speculative legacy deletions; manager 0.8.5 data integrity hardening remains separately outstanding.


## Game offline retry recovery — 0.53.55

User reports 0.53.54 installed successfully on PC after two preparation failures and manual refreshes; mobile completed quickly with no crashes. The PC may have had a less complete cache, but download counts and the root cause of failures were not captured. Full functional acceptance not explicitly reported. Fixed Retry clearing failure state before replacement worker starts; offer explicit reload-to-resume after unsuccessful update request, handle failed first registration and repair active cache directly. Network failure diagnostics include resource path. No automatic reload, cache clearing, artwork changes, gameplay changes or manager runtime changes. 22 worker/UI/artwork tests and recovered gameplay suite pass; actual browser lifecycle remains unverified. Next: device testing, then conservative legacy cleanup and manager 0.8.5 release hardening.


## Game legacy cleanup — 0.53.56

User confirmed all 0.53.55 acceptance tests passed. Game-only cleanup removes unused card-choice CSS, two unreferenced install icons and Psylocke’s obsolete single Manifest artwork. Six current die faces and their original migration ordinals remain intact. Uncertain artwork and compatibility code retained; no gameplay or manager runtime changes, schema 8 and bridge v1 unchanged. 23 game offline/UI/artwork tests plus recovered gameplay suite passed; 1,527 verified cache entries. Device acceptance outstanding. Manager 0.8.5 backup/data integrity hardening is next; do not remove legacy migration/history code as part of cosmetic cleanup.


## Game 0.53.56 acceptance and manager 0.8.5 hardening — 1 December 2026

User confirmed all 0.53.56 tests passed, with quick updates and no crashes. The offline optimisation and conservative legacy-cleanup releases are accepted. Manager 0.8.5 is a focused incremental update from 0.8.4; game 0.53.56, schema 8 and bridge v1 unchanged.

- R1: unique imported result ID within each snapshot and exclusive ownership by one match across live games, revision snapshots and receipts, including deleted-match tombstones. Repeated IDs across historical snapshots of the original match are valid; manual edits remain supported. Applies to full backup and merged individual tournament imports.
- R2: validate full revision snapshot structure, game statistics, series state and invariant match ID/creation/context; no nested revisions. Defensive lookup does not assume arrays. Invalid input rejected before save; no automatic deletion or rewriting of history.
- R4 manager portion: read-only raw recovery export on validation failure, with diagnostic error and reload; existing invalid record remains untouched. Not a repair/restore operation.
- R5: validate merged full-restore snapshot, reject conflicting immutable receipts; warn that local receipts survive older restore and may prevent resubmission. Export current backup first. No schema migration.
- R7 manager portion: reject new wins with both health values zero at intake, retain legacy receipt compatibility. No change to shared bridge or game rules.
- 202/202 manager tests pass, including 13 new integrity/recovery checks; 74 cache paths including root alias present; JavaScript syntax checked. Raw recovery test uses a mock IndexedDB read. Actual browser/IndexedDB, backup round-trip, offline and integration acceptance remain outstanding. Game concurrent-window localStorage writes (R3) and standalone autosave warnings (game portion of R4) remain open; do not imply concurrent games are supported. No fresh game suite run for this manager-only patch. Next: acceptance of 0.8.5, review remaining game recovery safeguards and final release gates before manager 1.0.


### 0.8.6 – Standalone match setup refinements (1 December 2026)

- Match rating checkbox now reads “Rated match (include in Elo)”; no changes to rating defaults, calculations or saved data.
- Custom random selection pool offers per-set Select set / Clear set controls and selected/total counts, using the same full/partial selection semantics as tournament setup. Individual selection updates the set count, action label and overall pool count immediately. Set actions preserve selections in all other sets and the current match configuration; they affect random selection only, not previously selected participants. Global selection controls are unchanged.
- Manager-only changed-files patch from 0.8.5. Game 0.53.56, schema 8, bridge v1 and cache asset list unchanged; cache version bumped. 204/204 automated manager tests pass, including two new controller tests with a simulated form. Actual browser/device acceptance remains outstanding, including the previous 0.8.5 hardening checks; no game-side regression run for this UI patch. Remaining 1.0 readiness gates unchanged.


### 1 December 2026 — manager 0.8.5/0.8.6 accepted; game 0.53.57 storage safeguards

User confirmed all tests for both manager releases passed. Manager 0.8.6 is accepted; no new manager runtime changes. Fresh manager regression suite 204/204 passed. Game 0.53.57 implements R3 and the game-side R4 using a browser-managed exclusive Web Lock before app initialisation; second windows retain their fixture/receipt fragment and cannot mutate gameplay or the outbox until the original window leaves. Retired history pages require deliberate reload, unsupported lock APIs fail closed. Autosave failures now visible for ordinary games with Retry saving; unreadable records preserved pending explicit replacement. Failed receipt writes retain their handover link. Single game per profile/origin, not independent simultaneous games; older non-cooperating releases and separate profiles outside guarantee. No engine/rules/artwork/bridge/schema changes. 29/29 offline/artwork/session simulations, recovered game suite and 30,932 baseline comparisons (3,254 transitions) against 0.53.56 passed; all 1,528 manifest resources verified. Real browser navigation blocked; Windows/Android lock, history and offline handover acceptance pending. Next: release candidate gates once 0.53.57 accepted.


### 1 December 2026 — game 0.53.57 accepted; manager 1.0.0-rc.1

User confirmed all 0.53.57 acceptance tests passed. Accepted baseline is Manager 0.8.6 and Dice Throne Offline 0.53.57. All planned implementation work for manager 1.0 is complete. RC1 is a manager-only incremental release: the only runtime changes are VERSION in domain.js and the cache label in sw.js; package version matches. Schema 8 and bridge v1 unchanged. 207/207 manager Node tests pass (204 existing and three new release checks). Synthetic mixed backup preserves branch stages, byes, unfinished series, revisions, templates, receipts and Elo; 0.8.6 records compare equal across version labels; individual transfer retains unrelated records. Four browser scripts corrected for current group defaults and dynamic version labels, Python syntax verified. Actual Chromium navigation still blocked by administrator policy; no full browser-suite pass claimed. Fresh game tests: 29/29 offline/artwork/session tests and recovered architecture suite passed; identical shared bridge. All 74 manager precache entries checked, including root alias. No new game update. Final gates: user tests upgrade and preserved data, fresh profile installation, full restore, independent manual tournament workflows and linked offline gameplay on Windows/Android. Mark stable only after final acceptance. Historical game rules defects remain separate; no claim that every possible gameplay case has been audited.


### 1 December 2026 — RC1 acceptance and stable 1.0.0

User confirmed all 19 RC1 acceptance checks passed, with two final requests: timestamped backup filenames and an updated Settings release description. Stable 1.0.0 changes only manager version/cache metadata, the JSON filename helper and callers, Settings text, tests and documentation. Full database backups, individual tournament files and raw recovery exports now include filename-safe UTC ISO dates/times with milliseconds; no change to stored JSON, database schema 8, receipts, old imports or CSV naming. Settings identifies offline tournaments and match management, Elo, statistics and Dice Throne Offline integration. All 209 manager tests pass, including two new filename/Settings checks. Game 0.53.57 and bridge v1 unchanged. Full clean installation and incremental patch from RC1 provided. Real-browser automated execution remains blocked; final minor upgrade/filename/Settings smoke check requested. No new gameplay or tournament features.

Future catalogue extensions: see `adding-characters.md` (source-audited procedure for both repositories). Maintain stable manager slugs and append-only game indices/bridge order; never renumber or recycle existing heroes. Shield Maiden is a possible future addition, not part of this release. Audit fixed roster-size limits and the original six-block allocation preset; update both catalogues, assets, bridge allowlist, UI and tests together. Old records must retain their membership and ratings. Old releases cannot necessarily read backups or packets containing new hero IDs. No database migration or protocol bump is expected for a purely additive hero, subject to verification at that release.

### 2 December 2026 — matchup artwork 1.0.1

The 45 hero card backs appear in the large matchup slots when choosing a standalone pairing or viewing a standalone match or tournament fixture. The catalogue maps each back by its existing hero ID. The service worker precaches all 45 images alongside the existing portraits.

### 2 December 2026 — backup merge 1.0.2

Settings offers an additive merge from a full JSON backup. Standalone matches retain their IDs, game history and statistics. The optional completed-tournament import adds the tournament with all stages, fixtures and results as one unit. Eligibility requires all scheduled rounds and fixtures to be complete and any planned remaining stages to be resolved. Archived tournaments can qualify on the same basis.

The preview shows additions and skipped records. Existing IDs keep their local copies. Conflicting record IDs or imported results skip the affected match or whole tournament. Game receipts linked to the added records travel with them. The merged dataset is validated before saving through the existing IndexedDB transaction. Full restore and schema 8 continue to support the existing backup format.

### 3 December 2026 — game averages and scoring defaults 1.0.3

Character profiles offer Combined, Wins and Losses for game averages within the selected completed matches. Games in a series use their individual outcomes. Combined includes draws. Each metric excludes missing values and reports its sample size. Final health is inapplicable in the Losses view. New tournament scoring defaults to 3 for a win, 0 for a loss, 1 for a draw and 3 for a bye. Stage rules from saved tournaments and templates retain their configured values.

## 1.0.12 — Statistics overhaul phases 1–2
See STATISTICS-OVERHAUL.md. All new metrics are derived, no persisted counters. Existing data formats, bridge, storage, Drive, grouping, ratings and scoring retained. 

## 1.0.13 — Statistics overhaul phase 3 and initial phase 4
Optional compact bridge-v1 telemetry, schema remains 8. Detailed game fields and
scope/exclusion semantics specified in STATISTICS-OVERHAUL.md. Existing local
storage, sync, receipt ownership, tournament progression, and rating calculations
unchanged. New statistics derive from completed current match records, not
revisions or persisted counters. Apply over 1.0.12, then update game to 0.53.115.


## 1.0.14 — Phase 4 event analytics
Optional packed event detail retained in game records, receipts, revisions,
exports and backups; schema 8 and bridge v1 remain unchanged. Derived event
metrics, per-game trace drill-down, named source/card/CP breakdowns. Settings
transfer section accepts full result JSON through the existing result review
and ticket/duplicate/receipt logic for records too big for URL handover.
Old summary-only and missing data are excluded from detailed sample counts.
See STATISTICS-OVERHAUL.md. Update Manager before game 0.53.116.

## 1.0.15 — Phase 5 mechanic analytics

Optional telemetryMechanics is copied by result-import and notes-only edit,
validated in match snapshots and retained in revision/backup/Drive flows.
It has its own sample coverage, never inferred from the prior phases. Module
src/mechanic-statistics.js aggregates six-column rows by source, outcome and
hero. Character profile and global Status effects & sources navigation and
CSV are implemented. See STATISTICS-OVERHAUL.md for attribution caveats.

## 1.0.16 — Phase 6 mobile statistics interface
- New statistics-pages.js subject routes and status-statistics.js directional
  classification/aggregation, both included in the service-worker precache.
- Existing historical data, schema 8, bridge v1 and Offline 0.53.118 unchanged.
- Match filters in a responsive sheet; selection/search and route-level scroll
  memory; dedicated source rankings and native/inflicted/received/other lists.
- Directional CSV added. Phase 5 raw mechanic export remains unchanged.
- Derived data is cached per immutable application data snapshot and filters
  in the statistics controller; direct calculation remains pure.
- See STATISTICS-OVERHAUL.md for limitations and tests/statistics-mobile.test.js.

## 1.0.17 — reason-specific token removals

Optional telemetryRemovals is copied and validated alongside mechanic
telemetry in result import, match revisions and backups. Independent derived
removal-statistics.js aggregates holding and acting hero perspectives by
token/source/result, not additive. The status detail hides the old mixed
Shared removals from main metrics, retaining it in a legacy disclosure.
Removal actions, card outcomes, global comparisons and directional/removal CSV
use separate reason-coverage denominators. No storage schema change.

## 1.0.18 — Data-dependent profile choices and hero set groups

Profile-specific filter options omit unrecorded criteria, while covered
zero values remain meaningful. Profile result fallback is used for export
as well as UI. Global criteria and backend records are untouched. Character
profile/history browser groups all heroes into set disclosures with portrait
buttons; search opens matching groups and preserves explicit open state.
See tests/profile-data-filters.test.js.


## 1.0.19 — Forgemaster armour statistics

Named armour stock rows and nominal/settled outcomes are native Status effects.
The Manager derives a Hero mechanics projection of the same own-armour rows;
Combat and the raw mechanic CSV remain single-counted. All six start-stock
rows are the per-game coverage marker, with zero-only unused pieces hidden.
Metric coverage counts armour-aware matches rather than all Phase 5 matches.
Legacy numeric tiers are projected only to exact known start/end materials,
with their original raw data retained. No wire, storage, backup or Drive
format change. See STATISTICS-OVERHAUL.md and tests/phase5-mechanics.test.js.

## 1.0.20 — Token transfers and Wind Shear outcomes

Character status effect lists summarise observed gains, spends and transfer
in/out separately; token details prioritise damage, healing and prevention
and clearly name the source of a transfer, including whether the holder or
opponent initiated it. Actor-side card/effect and token views include
Own tokens transferred and Opponent tokens transferred, separate from
deliberate removals. These perspectives overlap by design and must not be
summed. Existing removal packets support the actor view retroactively.

Named historical Mixed / unclassified Wind Shear damage is reclassified
as Status effect only in aggregation; original packets remain intact.
New Offline 0.53.124 matches carry the dictionary marker
Coverage: Wind Shear prevention v1. Prevention and nominal prevention
rates use only marker-covered games (including games with no Wind Shear
activity), with independent result-filter and CSV denominators.
Unlabelled historical prevention is not attributed retrospectively.
Mixed actual outcomes remain pooled. No changes to record, backup,
Google Drive or bridge schemas.

## 1.0.21 — Status-effect outcome audit

Offline 0.53.125 adds the existing v1 dictionary capability name
Coverage: token outcome audit v1; old and in-progress legacy games lack
the capability. Aggregation retains historical named totals and records
the audited subset separately for affected metrics. Rates use only that
subset and the matching game/turn coverage, including covered games with
no activity; CSVs append the total used for the rate. Total comparisons
include recorded historical values. Older partial source splits are not
treated as complete. Canonicalise exact historical Charged Gem healing
to Sun Marked, Nanobot/Nanites resolved damage to Nanite, and Terrorize
damage to Dreadful at read time. Do not change the original stored packet.
Artificer's Nanite damage is also available in Hero mechanics without
duplicating Combat totals. Sun Marked healing is a benefit from an
opponent-held adverse effect; Alpha is inflicted/received. Settled mixed
damage and prevention remain pooled; nominal bonuses are not additional
settled damage. No record, backup, bridge or synchronisation format changes.

## 1.0.22 — Damage reduction statistics

Offline 0.53.126 supplies an optional four-integer telemetryReductions
v1 packet (attacker, source, actual amount, event count), independent
of the existing mechanic wire indices. The Manager validates, imports,
persists and exports this optional field with the existing non-Test
mechanic telemetry. Empty packets identify covered games without activity.
The read-only mechanic projection adds Damage reduced to the beneficiary's
Inflicted on opponents / benefits view, and Own attack damage reduced
to the holder's Received effects view. Both derive from the single
ledger; never add them together or to damage prevented. Reduction rates
use the dedicated packet coverage. Unattributable capped overlapping
reductions belong to Combined reductions; no historical values are
invented. Earlier bridge readers can import the ordinary result but
will not retain the new field on their game record, so update the
Manager first. Backup schema and other telemetry indices remain stable.

## 1.0.23 — Board form statistics

The optional Offline 0.53.127 telemetryForms packet carries separate
metrics, per-form named ability counters and form-to-form transitions
for Cursed Pirate, Pale Lady, Jean Grey and Druid. The Manager validates
form indices against actual hero IDs, checks unique bounded rows and
coverage, preserves the packet through import, edits/revisions, backup
and synchronisation, and aggregates it independently in form-statistics.js.
The Hero mechanics comparison uses form-specific game/turn denominators,
with unvisited forms shown as not reached, covered zero activity
distinguished from historical missing data, and result filters.
Ability counts follow the form at declaration; outcomes follow the form
active when recorded, including card payments before a transformation.
Game/own-turn presence counts one visit per form per turn and may
overlap; own-turn starts partition the original turn counter. Known
settled damage ownership is retained; self/unknown-source damage is
included in received but not dealt, and health transfers are separate.
Recorded status-effect gains are shared-grant paths only, not all
hero-resource generation. Form metrics are not added to combat/source
totals. Optional packet, existing bridge metrics and backup schema
remain compatible with prior results. Earlier Managers can accept the
result but do not retain the new field; update Manager first.


## 1.0.24 — Record list pagination

The top-level Tournaments and Matches views project the full stored collection
through `src/record-lists.js`: filter, order by last update, then take ten records.
Show more expands that view by ten (or the final smaller batch). Counts and
filter options always refer to the complete matching collection. Selection
survives expansion and is cleared when changing filters; list limits are
view-local. The match source and status filters and explicit character search
remain available. Schedules, brackets, standings and all data processing are
independent of this display limit.

The default tournament filter excludes only archived records. Completion is
derived from completed fixtures and configured advancement, not a separate
stored tournament status. Archive is a reversible tournament-wide lock even
when not complete; restoring returns the tournament to active workflow and
its derived display status. Archiving never excludes completed fixtures from
statistics or Elo. No schema, Drive or bridge format changes are needed.


## 1.0.25 — Defensive ability statistics

An optional `telemetryDefences` packet from Offline 0.53.128 records
roll-start form, ability/upgrade, started/resolved/settled counts and
defence-specific outcomes. `src/defence-statistics.js` derives per-ability
and per-result aggregates and form/upgrade comparisons without modifying
existing combat totals. An empty packet indicates a covered game without
defensive rolls. Absent packets and excluded telemetry do not enter
defence denominators. Marginal return/prevention and no-recorded-outcome
rates use settled attacks; immediate outcome rates use resolved defences.
The profile's Abilities subpage switches to defensive statistics, and
Hero mechanics links from form comparisons. CSV exports include both
defence-specific records and the raw optional game packet. Result import,
revisions, backup validation, merge and Drive sync preserve it.


## 1.0.26 — Automatic tournament entry pools

`src/entry-pool.js` derives selection statistics via the existing completed
series Elo/statistics and tournament achievement functions. A ranked
selection rule never uses an unrated rating unless the provisional option
is explicit. Recent windows require full coverage; group finish requires
an actual completed-group sample. Missing data is not imputed as zero
except genuine no-participation counts. Locks must satisfy the global
eligibility filters. Ordered quotas compete for the remaining distinct
eligible IDs; a final remainder rule can absorb shortages, but the
preview reports each original quota and its actual selection count.

`src/entry-pool-ui.js` holds a transient preview tied to the current
initial draft and data snapshot; locking picks invalidates application
until regenerated, but retains the previous preview so multiple picks
can be locked. A locked generated pick is credited against its own fixed
quota; an unlock restores that quota while the rule exists. Reallocation
does not reroll membership. Only an explicit
apply writes the existing stage/entrant/group fields through the normal
transactional draft update. Manual group creation leaves entrants
unassigned. Allocation algorithms maintain feasible balanced group sizes;
snake Elo and strength grouping assign by ratings and use the starting
value for unrated seeding. Set balancing and unplayed-pair allocation
use capacity-aware heuristics; the latter also improves the grouping
through strictly improving pair swaps. Knockout opening-pair strategies
use the engine's standard seed positions, allocating byes before custom
pairing; manual seeds remain editable. The group/bracket setup also
exposes these methods, including membership-preserving qualified-stage
configuration. Neither statistics nor existing match history is changed;
the stored schema and bridge are unchanged.


## 1.0.27 — Two-step entry pool presentation

The generator now has two explicit transient screens within the existing
initial-draft entrant workflow. `selectEntryPool` returns only membership,
selection reasons, quota reports and coverage independently of format or
allocation. Confirming the complete current pool opens the format and
allocation screen; `allocateEntryPool` operates only on the confirmed
IDs. The combined `generateEntryPool` helper remains available. Preview
state, locks and allocation options survive returning to the first step
without membership changes; changing the selection invalidates allocation.
Changing allocation parameters invalidates only that allocation preview.
Final application still uses the existing transactional draft save.
`criterionSummary` and `allocationSummary` provide short descriptions of
the selected rule, including contextual targets and sample requirements.
The regular group and bracket method selectors use the same descriptions.
No data-format, selection algorithm, scheduling or bridge changes.

## 1.0.28 — Streamlined setup and Swiss opening pairings

The setup wizard retains its existing four steps (three in a qualified
stage), but exposes the main decisions in separate panels with responsive
step navigation. The entry pool generator remains independent. Entrant
sets, quick random selection, catalogue presets, advanced Swiss rules and
tiebreakers use disclosures. The UI retains disclosure and allocation
selector state across renders within a draft. Group and bracket allocation
now use one method selector and one Apply action per format; applying a
method is explicit, not triggered by navigating forward. The final review
summarises all relevant scoring and pairing settings.

The stored opening rule continues to use the legacy random, seededHalves
and seededAdjacent values. The optional rules.openingSeedSource='elo'
distinguishes Elo-seeded choices from the existing allocation-order
choices. setOpeningChoice does not reorder the entrant list. At
finalisation, finaliseOpeningSeeds sorts members within their own group
using the standard all-time Elo calculation, preserving existing order
when Elo is equal. The original order is recorded as optional
group.preEloOrder; restoreOpeningAllocation restores it when an untouched
stage is reopened, and cloneConfiguration uses it for templates when it
is a valid permutation. The engine consumes the frozen entrant order,
so fixtures, byes and historical standings remain stable. Qualification
carry-over seeding clears inherited Elo preference to use qualification
order. The schema version and bridge remain unchanged; legacy records
with no seed source keep their original behaviour.

## 1.0.29 — Transfer receipt and removal source comparisons

Offline 0.53.132 corrects deferred grant receipt accounting, including
Cyclops Support and Battle Plan. Older removal rows with reason
"Unclassified decrease", an identified actor and a source ending in
" (not received)" establish a transfer-caused loss, but not receipt.
removal-statistics.js derives separate holder/actor unconfirmed metrics
and attributes them to the original source without modifying raw data.
No recipient credit or confirmed transfer is fabricated. The global
actor-side removal view aggregates its breakdown by token or source
within the selected filters, showing counts once per event (not adding
holder and recipient lenses). Card comparisons and CSVs include the
unconfirmed metrics. A real synthetic Offline result was captured by the
app's architecture test and imported as the Manager regression fixture.
The existing schema/bridge, historical records and Drive behaviour
are unchanged.

## 1.0.30 — Card effectiveness

The optional telemetryCardRolls v1 packet is validated and retained on each
imported game without a schema migration. Final-face and card-roll modification
metrics use only games with the new packet. The card-statistics module derives
actor-scoped dice, CP, movement, mechanic and reason-specific removal views
from filtered histories without mutating records. Shared card identity requires
the exact shared ID/name. Global and hero profile cards use expandable detail
sections; global character comparisons are separate and retain appropriate
coverage. Nominal modifiers and settled outcomes are not interchangeable.

## 1.0.31 — Ability performance comparisons

The derived ability-performance ledger associates each completed game's exact
declarations with source-matched primary event and mechanic outcomes before
aggregation. Named Ultimates and upgrade aliases are derived from the Offline
roster; ambiguous legacy shared labels are not proportionally split. Summary
rates and outcome-specific denominators remain separate. Global and character
views use the same metric/sample ranking logic and separate defensive/Ultimate
views, retaining ability-specific drilldowns. Optional defence frequency is
validated against the existing defence packet and separately covered; imports,
backup/revision/Drive/CSV preserve it with schema 8 unchanged.

## 1.0.32 — Match-up sorting and hero mechanic performance

Profile head-to-head sorting is a presentation-only projection over the
existing completed-series opponent records. Name and numeric fields can be
sorted in either direction with alphabetical tie-breaks; filtering does not
reorder the opponent selector. The general mechanics list is replaced by a
metric-specific leaderboard keyed by character plus source identity. It ranks
recorded outcomes, nominal modifiers or explicitly labelled resource and
roll activity using the existing mechanic metric coverage/amount helpers.
Roll success uses the matching audited attempts where required; minimum
coverage, search and pagination apply only to display. Starting/ending
resource balances and board form information remain in character profiles,
not global effectiveness ranks. No game-side or persistence schema changes.
