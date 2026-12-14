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

# Phase 4 — Manager 1.0.14 + Offline 0.53.116

Install the 1.0.14 changed-files patch over 1.0.13, then the game 0.53.116 patch
over 0.53.115. Keep the browser profile and origin. Make a normal backup before
updating; update both devices before editing/synchronising new event records.

## Full event statistics
- New non-Test matches have a versioned optional event packet. The existing
  summary telemetry (and previous game records) remains unchanged. A resumed
  pre-update game continues recording its original summary only.
- Dice history: chronological individual events with action turn, event kind,
  die owner, actor, previous face, new face, slot when known, and source.
  Natural main rolls, standard rerolls, initial defence, supplementary and
  reactive rolls are separated. Same-face rerolls count. Explicit deterministic
  changes including Manifest exchange do not contribute to natural face
  distributions. Initiative rolls, non-dice random choices and mere symbol
  interpretation (e.g. Hex) are not die-face changes. Unknown provenance is
  labelled rather than guessed.
- Damage: named settled primary, return, side and upkeep damage, actual
  hero HP lost and separate health transfer rows. Known self/opponent source
  ownership and unknown ownership are separate. Gross component records for
  combined pools are descriptive, NOT extra damage or an arbitrary allocation
  of shared prevention. If different owners contribute to mitigated mixed
  pools the precise net attribution remains unknown. Overkill HP loss is
  pooled where splitting it by source would be fictional. The status-origin
  ledger records known grant/transfer paths; absent or mixed provenance stays
  unknown. This preserves reliable statistics rather than assuming every
  negative status was inflicted by the opponent.
- Card movements: named cards and IDs, standard draw/play/sale, forced
  discards, deck search, retrieval, actual upgrade installation, store/release
  and deck return/recycle/reveal events; separate spell casts and Krampus
  Reject activities. These are event counts by card/category, not interchangeable
  with cards played. The standard card draw count excludes opening hand.
- CP: actual CP gains, base card prices, separately identified direct dice/roll
  payments, other voluntary payments, and forced loss. CP paid for dice-changing
  cards remains in base card costs, not additional direct dice-effect spending.

## Interface and transport
Character profile > Event statistics has Summary, Dice history (per game,
owner/type filters and 50-event pages), Damage sources, Card movements and
CP payments. New ranking and comparison fields show Phase 4 coverage; all
historical match and original telemetry metrics continue independently.
Settings > Transfers and CSV exports includes separate dice-event, settled
damage, gross damage component, card movement and CP CSV exports. Game CSV
also carries the packed event data. Correcting core game results preserves
original event data in revisions while excluding the changed result from
detailed statistics.

Bridge v1 and database schema 8 remain unchanged; event detail is an optional
field. Natural histories are compactly encoded without truncation. If the
full result exceeds the safe 8,192-character hash size, the game keeps the
result pending and provides Download full game result. Open Tournament
Manager on the original fixture-launch device/profile, then Settings >
Transfers and CSV exports > Import Offline game result, select the file and
confirm normally. Standalone files do not require a fixture ticket. Duplicate
receipts are handled by the existing protections; do not confirm the same
game manually as well. Return via acknowledgement to clear the outbox. No
network is needed for file transfer between the apps.

## Validation
48 Manager automated tests pass, including data round-trips, old saves,
unique receipts, corrections, event statistics and CSV projections, simulated
Drive restore and long-file result validation. All original game tests and
four additional Phase 4 tests pass; 45 characters checked for main roll and
same-face reroll collection. All 1,584 runtime manifest entries verified.
Live browser/device rendering and authenticated Drive synchronisation were
not exercised in this environment (browser executable unavailable).

Next: Phase 5 hero-specific resource/status analytics, with individual hero
mechanics audited separately. Authoritative event source attribution remains
unknown wherever the rules engine does not expose an unambiguous owner or
shared mitigation allocation.

# Phase 5 — Manager 1.0.15 + Offline 0.53.118

Install Manager first over 1.0.14, then Offline over 0.53.117. New non-Test
games include a compact, optional mechanic packet alongside Phase 3 and
Phase 4 data. Previous games remain counted in ordinary statistics, but not
in Phase 5 denominators. Pre-update in-progress games remain Phase 4 only.

- Global Statistics → Status effects & sources: per-character source totals
  per covered game, individual token/mechanic selection, result/set filters,
  game/turn rates and known roll-success rates.
- Character profile → Status effects & sources: source table and individual
  status/resource metrics, totals, game/turn rates and exported CSV.
- Starting/ending resources and observed net increases/decreases are distinct
  from explicit shared grants/removals and confirmed spends. Known inflictions
  use only a supplied grant owner. Missing owner is not inferred. A universal
  utilisation percentage is deliberately withheld because not all paths have
  transaction-level provenance. Negative token success means the adverse
  effect triggered against its holder.
- Confirmed outcome hooks include Blind, Blinding Light, Evasive, Smoke Bomb,
  Flight, Mesmerize, Cleanse, Status Effect/Support rerolls, Blood Power,
  Wellspring, Regenerate, Egg Nog, Donut, Strength of the Ocean, plus audited
  bonuses and separate hero resources. Unknown/custom paths remain labelled
  unclassified. Combined damage includes modifiers; nominal bonuses must not
  be added to settled damage. Side damage retains its existing broader name.
- File transfer fallback and outbox retain the complete validated packet. Game
  CSV contains the raw mechanic JSON; mechanic CSV gives derived metrics.
  Existing backup schema, sync and results remain unchanged. Corrections
  exclude the whole telemetry packet where appropriate, retaining it in
  revision history.

Verification: game engine test suite including all-hero packet, cap, grant,
settlement, avoidance and old-save tests; Manager import, validation,
duplicate, results, CSV, UI, backup/merge and offline asset tests. Live Drive
and installed browser/PWA behaviour still require a real-device smoke test.

# Phase 6 — Manager 1.0.16 (mobile statistics workspace)

Apply over 1.0.15; retain Offline 0.53.118. The complete statistics experience
is routed by subject instead of rendering every hidden panel. Global and hero
dashboards lead to separate performance, abilities, combat, status, cards,
dice, CP, character resource, tournament, match-up and game-history views.
Global character selection, card/effect lists and recorded-game pickers are
searchable. Rankings and lists initially show ten results; advanced raw event
tables are paginated. Back retains the list search, pagination and scroll.
Desktop expands the grid; match filters are a sheet with an active count.

Directional status aggregation is a separate *derived* view. In Phase 5
packets, a row can mix holder-side observations and source-side impacts.
Classify each recorded metric independently (not the whole row):
- Native positive/held tokens are identified by the 0.53.118 engine leaflet
  catalogue and supplementary audited non-copyable native tokens.
- Known opponent grants and attributed adverse-token benefits/damage are
  opponent-side; adverse holder changes and received damage go to received.
- Opposite seat confirmed grants are also separate recipient evidence.
  This overlaps shared grants/observed stock and is not additive.
- Positive non-native observed tokens and uncertain origins are separately
  presented. Native token quantities cannot be split by their original
  granting source when the packet did not record it. Received observations
  can include self-infliction or unclear grant origin.
- No reconstruction of missing token events, precise original ownership,
  or Phase 5 information from older games.

Profile effect/card/ability/resource pages display relevant recorded measures,
while global comparisons choose an effect/metric/result/set or custom heroes
before ranking. Phase 4 and Phase 5 samples remain separate, as do nominal
bonuses and actual settled damage. Card types use exact catalogue labels or
recorded installations. Game history uses existing recorded Health trajectories
and Phase 4 events. The detailed audit pages and existing CSV exports remain
available; the new Status effects by direction CSV exposes the derived split.
No game-side changes, new packet fields, backup migration, or Google Drive
protocol change.

Verification: 56 Node tests (including mobile route navigation, direction,
search/return, filters, card/ability/game drill-down, retrospective coverage,
backup/revisions, import and offline asset checks). A live narrow-viewport
browser smoke test could not run in the execution environment because both
installed Chromium and Playwright browser binaries were absent. Verify
installed Android Brave/Windows Firefox rendering and real Drive sync on device.

# Reason-specific removal tracking — Manager 1.0.17 / Offline 0.53.119

Install Manager over 1.0.16 first, then Offline over 0.53.118. New games have
their own validated optional removal packet. All prior telemetry and history
are preserved and older in-progress games continue with their prior coverage.

Status detail shows reason-specific removal counts and covered-game/own-turn
rates. Shared removals is retained only in the legacy detail and original CSV.
The new Removal actions direction offers token and removal source views:
deliberate own-token removals and deliberate opponent-token removals are
credited to the acting hero. The holder's removal by self/opponent and actor
credit describe the same event, not two removed tokens. Transfer receipts
likewise describe the corresponding transfer out. The card page displays
known named removal source outcomes, and global status/card comparisons use
the reason-packet denominator for the new metrics. A separate reason-specific
CSV includes metric and source/token breakdown, and game CSV includes raw JSON.
Conversions and cancelled inflictions are distinguished from actual deliberate
removals. Uninstrumented direct decreases are conservative net observations;
not every custom hero-specific interaction can be precisely attributed. No
retrospective splitting of old counters, no database migration or Drive
protocol change.

Verification: new reason-specific game tests for all-hero initialisation,
actual shared single/bulk card effects, Cleanse, transfers, natural resolution
and expiry, Time Bomb, Regenerate conversion, old saves and no-op removal.
Manager tests cover import, validation, legacy coverage, actor/holder credit,
UI comparisons, CSV, backup revisions and Drive merge/restore. Live PWA and
actual Drive synchronisation are not exercised by the Node tests.

## 1.0.18 — Data-dependent character profile controls

Manager-only incremental update over 1.0.17, compatible with Offline 0.53.119
and older packets. Profile card movement rank and type options derive from
actual card movement records for the hero and current scope, with automatic
fallback and only movement-bearing cards in the ranked list. Outcome-only
cards remain separately accessible. Combat outcome and source category,
dice kind/owner, CP movement, status direction, result, opponent, recorded
event views and game distributions use available evidence; absent metrics
are omitted rather than synthesised. Valid measured zeroes and coverage
information remain visible. Global comparison choices are unchanged; export
uses the effective available profile result filter. The hero browser shows
every hero by set in expandable groups, with the existing portrait artwork;
search expands matching groups and explicit open preferences survive return
navigation. No telemetry, storage schema or Drive protocol changes.

Validation: Node regression and profile-data-filters tests covering Doctor
Strange Spell cast versus Ninja, automatic fallback, filtered combat and dice
sources, empty profiles, valid zeroes, all 45 portraits, disclosure memory,
search, backup compatibility and offline precache. Actual PWA rendering
still requires a device smoke test.


## 1.0.19 — Forgemaster armour

Offline 0.53.123 records new matches with the six material-specific Status
effect stock endpoints (including zeroes as explicit coverage evidence).
Manager derives per-material activity, nominal effects and attributable
settled outcomes, retaining mixed pools. Armour names are native Own
effects; the same rows are projected into Hero mechanics without summing
them twice in Combat or CSV. The opponent sees named received helmet damage.
Outcome denominators use only armour-covered games. Historical numeric tier
rows can supply known starting and ending materials per game, but cannot
supply damage, prevention or upgrade sequence; raw packets remain unchanged.
Zero-only unused materials do not create profile entries.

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
