# Statistics overhaul — phase 1–2 (1.0.12)
Derived from 1.0.11. No database migration, storage key, scoring, rating, bridge, backup or Google Drive change. All match series remain authoritative; only completed series count. Game statistics include all recorded games in those series. No missing measurement is treated as zero.

- Historical margins: signed final health difference; winning/losing margins, conditional on two known final health values. Winning/draw/loss rates remain distinct. Group win rate is unique group wins / completed groups, including tied groups in the denominator. All-time group finish remains unchanged.
- Match-up coverage: distinct opponents / 44. Initiative: first-player win rate minus second-player win rate, known starters only. Ultimate rate: known games with one or more Ultimates. 
- Expected score: pre-series all-time Elo, rated series only; actual score uses win=1, draw=.5, loss=0. Filtering never resets the historical expectation. Ratings and tournament achievements shown all-time.
- Overview, rankings, matrix and up-to-four-character comparison; minimum matches selector, additional ranking metrics, alternate directional matrix measures, rolling last-ten-series win rate, winner health distribution, format and set records, scatter plot, CSV additions.
- No CDN or network needed. Install by overlaying this patch on 1.0.11; keep the existing browser profile and do not clear app storage. Back up before installing.

Next phases: game telemetry schema, combat and per-turn health, then ability/card/CP and dice instrumentation; expose coverage/sample sizes rather than backfilling missing old values.
