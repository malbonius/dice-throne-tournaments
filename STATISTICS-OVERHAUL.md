# Statistics overhaul — phase 1–2 (1.0.12)
Derived from 1.0.11. No database migration, storage key, scoring, rating, bridge, backup or Google Drive change. All match series remain authoritative; only completed series count. Game statistics include all recorded games in those series. No missing measurement is treated as zero.

- Historical margins: signed final health difference; winning/losing margins, conditional on two known final health values. Winning/draw/loss rates remain distinct. Group win rate is unique group wins / completed groups, including tied groups in the denominator. All-time group finish remains unchanged.
- Match-up coverage: distinct opponents / 44. Initiative: first-player win rate minus second-player win rate, known starters only. Ultimate rate: known games with one or more Ultimates. 
- Expected score: pre-series all-time Elo, rated series only; actual score uses win=1, draw=.5, loss=0. Filtering never resets the historical expectation. Ratings and tournament achievements shown all-time.
- Overview, rankings, matrix and up-to-four-character comparison; minimum matches selector, additional ranking metrics, alternate directional matrix measures, rolling last-ten-series win rate, winner health distribution, format and set records, scatter plot, CSV additions.
- No CDN or network needed. Install by overlaying this patch on 1.0.11; keep the existing browser profile and do not clear app storage. Back up before installing.

Next phases: game telemetry schema, combat and per-turn health, then ability/card/CP and dice instrumentation; expose coverage/sample sizes rather than backfilling missing old values.

# Phase 3 and initial phase 4 — Manager 1.0.13 + Offline 0.53.115
Install Manager 1.0.12 first, then 1.0.13, on all devices. Apply the game
patch over exactly 0.53.114. Close other game/app tabs and reopen the existing
installed app without clearing storage. Wait for offline readiness. Export
a full Manager backup first. Never overwrite a newer repository with this patch.

## New data (new non-Test games only)
The optional version-one telemetry object is embedded in bridge-v1 result
packets, game records, revision history, backup/Drive snapshots and CSV.
Older saved games, old packets and manual results remain valid. No backfill
from match outcome is attempted. All detailed averages use their own sample
count. Editing core imported results keeps the original telemetry and excludes
the edited game from detailed aggregates; historical records and receipts
are not deleted. Test-mode results continue to work as before but omit detailed
telemetry. If optional data cannot be validated or fit in the handover, the
ordinary result remains transferable.

- Health loss/gain (actual hero HP changes, including revival; Nyra is separate),
  lowest HP, largest deficit observed at committed action boundaries, primary
  damage dealt/received, return/side/upkeep damage received, recorded prevention.
  Damage values are resolved amounts before health-cap/overkill; primary
  damage includes collateral and excludes redirected Nyra damage. Return damage
  may include status/self damage. Prevention excludes attack reductions and
  Nyra damage; it is counted at the existing prevention-settlement windows.
- Turn-boundary health progression (initial, previous-turn end at turn transition,
  final state). Up to 64 snapshots with initial/final retained and truncation
  explicitly indicated if required by the bounded URL transfer. Very large named
  ability breakdowns can be consolidated to Other abilities, without changing totals.
- Turns started, offensive declarations, ability resolutions started after
  blind/blinding-light checks and failures before resolution, ends without an
  ability; per-name counts and attempt 1/2/3/other distribution. Other/special
  covers non-standard attempts. A declaration is not assumed to be a successful
  activation. Ability names are limited to 40 characters; after 15 unique names
  new names are rolled into Other abilities.
- Actual CP gains/losses, known voluntary payments (base cards and extra
  effects), extra payment CP, standard card plays/costs and upgrades, sales,
  post-setup deck draws. Distinguish forced loss from payments, and note the
  standard play/draw routines do not include every hero's special card movement.
- Main offensive natural die face frequencies, attempts and individual dice
  rerolled on subsequent standard attempts; initial defence-triggered face
  frequencies, including both Duel dice allocated by owner. Not a complete
  die-by-die history: supplementary card/token dice, all reactive rerolls and
  non-random modifications need their own instrumented provenance pass.

## Interface extensions
Separate character summary, game analytics, detailed telemetry, Elo,
tournaments, match-ups and recent form. Selection of recorded game for
health charts. Compare up to four characters with career-indexed Elo overlay.
Selectable scatter axes, distribution measures and secondary ranking column.
Match-up matrix selectable win/score rate, sample count, W–L, winning HP,
duration, turns, initiative advantage and Ultimate frequency, plus recent
head-to-head history. CSV exports add corresponding values/sample sizes;
individual games include raw telemetry JSON and exclusion flag.

## Remaining later work
Complete attribution of opponent-inflicted vs self damage (including specific
status/defence/card sources), all reactive rerolls and non-random face changes,
full card/token events and per-hero special-resource analytics. Audit each
special mechanic rather than deriving false source labels or adding inferred
zeros. The initial collector deliberately distinguishes the precise scopes of
its counters. Phase 5 is dedicated to hero-specific mechanics across the
roster (not a blanket promise of uniform event semantics).

## Checks
Manager 45 automated tests: legacy and current imports, optional telemetry
validation, mixed records/CSV, duplicate receipts, revisions/exclusion,
backup merge, Drive restore and sync-plan round-trip. Game original architecture
and all existing test scripts, plus three targeted telemetry tests.
Game offline manifest regenerated and verified for all 1,584 paths.
Browser/device acceptance and authenticated Drive synchronisation have not
been exercised: the environment's Chromium executable was missing; existing
Drive logic is unchanged and tested with local snapshots.
