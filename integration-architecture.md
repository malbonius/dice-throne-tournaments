# Dice Throne — two-way application integration

**Integration foundation / protocol v1 — 30 November 2026**

Status: manager RC1 and game 0.53.57 accepted; stable manager 1.0.0 prepared. The latest implementation and recovery notes supersede conflicting historical proposals.

## Implemented phase 0.8.1 — authoritative update

- Bridge v1 adds `result` and `ack` types. Result includes unique `resultId`, exact launch envelope or null for standalone, ordered hero IDs, outcome, starter ID, completion timestamp, health, CP, turn counter, Test-mode usage, promo state and game version. Launch now contains `matchUpdatedAt` and `revisionCount`; manager checks both alongside game index and eligibility. Old launch tickets lack this revision evidence and require manual recording. No fixed initiative override.
- Game creates stable ID at new setup; state metadata `uiResultId`, `uiTestUsed`, `uiCapturedResult` supplements prior starter and link fields. Capture only when engine finished and no pending roll display. Completed result outbox stored under `dt-offline-result-outbox-v1`, independent of gameplay slot. Retain pending until manager acknowledgement or explicit discard; retry identical packet after lost receipt. Storage failures warn, and multiple independent concurrent game windows are not a supported workflow (localStorage outbox read/write is not a cross-tab transaction).
- Manager preview confirms exact result, then uses `withGames` and existing optimistic IndexedDB transaction. Optional validated `bridgeReceipts` ledger and per-game `bridgeResultId` metadata in schema 8; receipt and match update atomic. Duplicate packets return receipt, even if original match deleted. Existing result IDs survive revisions and individual tournament transfers; full backup restoration preserves local receipt tombstones. No automatic replay after restoring an older backup. Receipt links identify handled result ID; no server or authentication, intended for personal local use, not trusted third-party competition.
- Standalone imports default casual with opt-in rated; Test-mode use blocks rated imports. Prohibited draws rejected without scoring; user may discard and replay. No mirror support; no ultimate or duration estimate. Acknowledgement explicitly returns to game; next-fixture sequencing deferred. User must keep both apps updated and cached.
- All 170 manager tests and game regression suite with new UI-harness checks passed; live PWA handover requires device acceptance. No core engine edits.

## Implemented phase 0.8.0 — authoritative update

**Agreed initiative decision:** Dice Throne Offline performs the ordinary initiative roll on every linked game, including each game of a series. Ties are rerolled as usual. The initial `state.active` is captured in `uiStartSeat` immediately after `createMatch`; subsequent changes to `state.active` never overwrite the starter. The future result envelope will use the actual starter. No predetermined initiative is imposed by the manager.

Deployment addresses supplied by the user:
- Manager: `https://malbonius.github.io/dice-throne-tournaments/`
- Game: `https://malbonius.github.io/dice-throne/`

The identical `integration.js` in each repo exposes a frozen `DTBridge` v1 API and the explicit 45-ID roster adapter. Both URLs are configured as fixed trusted defaults for this personal deployment, not editable in this release. The implemented wire format is percent-encoded JSON in `#dt-bridge=…` (not the earlier proposed base64 encoding). Current launch payload:

```json
{"v":1,"type":"launch","ticketId":"uuid","matchId":"uuid","gameIndex":0,"heroes":["barbarian","paladin"],"health":[50,50],"initiative":"game-roll"}
```

The return navigation message has `v`, `type:"return"`, `ticketId`, `matchId`, `gameIndex`, `heroes`. It is **navigation only**, not a result or receipt; all future result/receipt envelopes remain unimplemented. Launch tickets are stored locally under `dt-tournament-bridge-v1:<ticketId>` before navigating. Each attempt has its own read-only navigation reference so a refused replacement does not invalidate the earlier game's ability to return. The manager validates the ticket and exact ordered heroes against the current fixture on return; deleted fixtures are never recreated. Tickets are local to the browser profile and not included in schema-8 backups. Later result recording must additionally enforce current game slot, revision, receipt/idempotency and fixture eligibility; do not treat navigation tickets as result authorisation. No match is marked completed or written on launch or return.

Manager match detail exposes **Play in Dice Throne Offline** for available editable fixtures/standalone matches with standard 50/50 HP and no fixed first-game starter. Launch re-reads IndexedDB before constructing the ticket. Manual recording remains available. Settings links to the game home. Game header **Tournament Manager** opens the manager; linked game banner shows both characters, game number, actual starter once rolled, and **Return to fixture**. No full gameplay save feature is required: game linkage and actual starter use the existing optional local autosave metadata; storage errors display a warning rather than promising recovery. If a launch would replace an unfinished game, confirm first. Reopening the exact same active ticket preserves the current game. Ordinary new games clear the ticket. Linked games currently disable promos and initially disable Test mode, for standard rules; gameplay developer controls are otherwise unchanged. A future result-import release must record any test mode use and protect rated fixtures. Mirror matches, custom HP and preselected initiative remain outside automatic launch compatibility.

Manager writes now use a read/compare/write IndexedDB transaction comparing the previously loaded records with the authoritative current records (ignoring the app-version label). If another window changed the data, the stale write aborts with a reload instruction. No database schema change. Both offline caches include the bridge script and are versioned separately. No gameplay engine, hero, damage or rule code changes.

**Verification:** all 158 manager tests passed (149 prior + nine integration tests), including fresh launch lookup, exact ticket validation, game indexing, roster compatibility, manual recording fallback and stale snapshot comparison. Recovered 0.53.48 game architecture regression suite (updated mock browser APIs and added bridge checks) passed on the actual uploaded game code, including all 45 IDs, refused replacement, tie rerolls, starter-specific Samurai setup, actual starter retention, reload, duplicate active launch, return and standalone reset. Browser navigation is blocked in this environment (`ERR_BLOCKED_BY_ADMINISTRATOR`), so cross-PWA window behaviour, IndexedDB transaction behaviour in actual browsers and offline end-to-end handover require device acceptance. The GitHub Pages URLs were supplied, not independently deployed or tested here.

**Next:** 0.8.1 result capture, durable independent outbox, import preview, atomic result append and idempotent receipts, actual starting character transfer, manual standalone result capture. 0.8.2 next-fixture sequencing. Do not promise auto-recording in 0.8.0.

## 1. Scope and evidence

Goal: start in either PWA, launch a tournament fixture or standalone game, return the actual outcome to Tournament Manager, and choose the next fixture without re-entering participants or scores. Keep both PWAs separately usable, offline and manually operable. Do not introduce a full gameplay save manager, cloud service, gameplay rule changes or a shared database as part of this milestone.

Reviewed directly:

- Tournament Manager 0.7.7 assembled source (`dtt078`): `src/catalogue.js`, `matches.js`, `match-ui.js`, `app.js`, `storage.js`, `domain.js`, `swiss.js`, `stages.js`, `manifest.webmanifest`, `sw.js`. `npm test` run during this review: 149 passed, 0 failed.
- Dice Throne Offline 0.53.48 incremental archive: `overlay/docs/app.js`, `index.html`, `service-worker.js`, `match-ui.css`, `overlay/tests/architecture.test.cjs`, `overlay/SYSTEM.md`. Actual code inspected, not just release notes.
- Game engine `engine.js` from 0.53.46; `turn.js` from 0.53.44; all 45 hero modules from 0.53.10; shared defeat function `damage.js` from 0.51.1 Architecture Preview 4. These are recovered historical copies, not a fully reconstructed 0.53.48 repository. Latest overlay does not include unchanged dependencies; intervening changes must be reconciled before implementation.
- The deployment URLs and actual browser/PWA storage context have not been verified. No complete game regression suite or cross-PWA device test was run.

## 2. Compatibility findings

| Area | Observed code | Required adapter |
|---|---|---|
| Character IDs | Manager has lowercase hyphenated string IDs; game `heroRoster` and `HEROES` use numeric positions, accessed by `heroId(state,seat)` | Stable explicit ID mapping; do not use catalogue order |
| Match setup | Game `createMatch(roll,options)` accepts `options.heroes`, `promo`, `random`; starting health hardcoded 50, CP 2; initiative rolled before hero-specific setup | Populate existing initiative flow. Do not bypass initialisation; custom HP and forced initiative require engine support |
| Starter | Game `active` changes over time; initial active seat determined by dice | Capture actual starter once at creation, not current active seat at completion |
| Completion | Game `stage==='finished'`, `winner` display string; shared defeat helper and isolated-damage paths, with simultaneous draw covered by tests | Extract structured outcome only from final settled state, verify HP and eventual winner contract; never scrape screen/log as primary source |
| Game state | `app.js` reads/writes `localStorage['dice-throne-card-pilot-v2']` on render, including state version 2 and selected roll UI state. Reset may replace current state. No dedicated user-facing multi-save manager assumed. | Preserve existing single-slot behaviour; explicit protection from replacement, independent durable integration outbox. User reports no save feature; deployed persistence needs checking |
| Series | Manager `newMatch`, `blankGame`, `withGames`, `seriesResult`, `validateMatch`; game plays one physical game at a time | Hand over one game index, append exactly one game using existing series rules |
| Result locks | Manager `fixtureEditable` rejects earlier-round, dependent-stage, configuration-pending and inactive tournament fixtures | Check at launch and again at import; no bypass of result locking |
| Persistence | Manager `storage.js` uses IndexedDB `dice-throne-tournament-manager`/`state`/`main`; schema 8; `change` serialises writes only in current JS instance | Guard against stale tabs and concurrent imports with fresh transactional read/validate/write, revision compare or equivalent |
| Offline | Both service workers cache app shells. Game worker 0.53.48 scopes cache names to registration scope; manager worker uses `dt-tournament-0.7.7` prefix. | Use configured app entry URLs within their service-worker scopes. Cache bridge assets. Both apps must already be installed/cached for offline navigation. |

### Verified roster mapping (all 45 names match)

Catalogue order differs in Season Two and Singles. Game roster positions and historical hero board names were compared with the current manager catalogue; all 45 names match with no extras. Mapping below is based on recovered game roster, to be asserted against assembled current source. Public handover identifiers are the manager's slugs; numeric identifiers never cross app boundary.

| Game IDs | Manager IDs, in game ID order |
|---|---|
| 0–7 | barbarian, moon-elf, pyromancer, shadow-thief, monk, paladin, ninja, treant |
| 8–15 | cursed-pirate, artificer, seraph, vampire-lord, gunslinger, samurai, tactician, huntress |
| 16–19 | headless-horseman, necromancer, pale-lady, raveness |
| 20–23 | druid, duelist, forgemaster, sun-elf |
| 24–31 | black-panther, black-widow, captain-marvel, doctor-strange, loki, scarlet-witch, spider-man, thor |
| 32–39 | cyclops, gambit, iceman, jean-grey, psylocke, rogue, storm, wolverine |
| 40–44 | alchemist, krampus, mystic-brawler, santa, deadpool |

A mirror match (same hero twice) can be played in game app but manager `validateMatch` requires two distinct entrants. V1 excludes mirror-match import; report clearly, never collapse two seats into one ID.

## 3. Ownership and transport

- Game app owns live gameplay, dice, abilities, turn engine, result capture and a small durable transfer outbox. It never writes tournament scores, pairings, Elo or IndexedDB manager data.
- Tournament Manager owns fixtures, game results, series status, points, ratings, stage progression, launch reservations and receipt ledger. It never stores decks, dice, status effects or full game state.
- Proposed transport: browser navigation to the configured entry URL of the other PWA with a compact versioned JSON envelope in a URL fragment, encoded as UTF-8/base64url. Fragments are not sent in HTTP requests. This works independently of whether the sites share an origin, unlike sharing IndexedDB, localStorage or relying on a window opener. No network API/server required.
- Fragments are not encryption or authentication. Validate types, bounds, known IDs, protocol, intended message type, ticket and local context. No secrets, full logs, arbitrary URLs or raw HTML in a payload. Both apps use a locally configured trusted HTTPS base URL for each other, not a return URL provided by payload. For local dev only permit explicitly configured localhost. Treat this as a trusted personal workflow, not an adversarial competitive reporting service.
- Use explicit user-initiated same-window navigation as default. Operating systems/browser settings may open another installed PWA or a browser tab; do not promise native app switching. Do not depend on custom protocol handlers, `window.opener`, popups, BroadcastChannel or remote fetching. A game handover must work even when manager was closed.
- Parse only once initialisation and storage are ready. Persist valid inbound message before clearing fragment via history replacement; leave a visible error/recovery option for malformed or unprocessable messages. Limit payload size (proposed 8 KiB decoded) and never put unrelated gameplay/save data in it.
- Optional fallback: copy/export compact result JSON and import on manager, same validator and receipt logic. Useful across browsers/profiles or if navigation fails. Cross-device sync and sharing of full saves remain out of scope.

## 4. Proposed protocol (version 1)

All names below proposed, not implemented. A single shared contract with matching test fixtures in both repos; a version independent of the two app versions.

### Launch ticket (manager → game)

```json
{
  "protocol": "dt-handover", "version": 1, "type": "launch",
  "ticketId": "uuid", "matchId": "uuid", "gameIndex": 0,
  "entrantIds": ["barbarian", "paladin"],
  "startingHealth": [50, 50], "starterId": null,
  "allowDraw": false, "rated": true, "bestOf": 3,
  "matchRevision": "local-revision-token", "createdAt": "ISO-8601",
  "context": {"tournamentId":"uuid","stageId":"uuid","groupId":"uuid","roundId":"uuid"}
}
```

Context is nullable for manager-created standalone games; authoritative values are always read locally. Match revision token should identify the exact expected state and game slot (not just a timestamp susceptible to collisions). Ticket ID is unique, one active attempt per slot. Existing record `starterId` is relevant to game 0 only; subsequent games use fresh initiative. Promo policy is a proposed additional launch setting; do not silently override an existing game option. On setup screen display both entrants and originating tournament/series context, using text-safe rendering.

Initial integrated gameplay supports default 50/50 HP and normal rolled initiative. If existing manager rules demand custom HP or a predetermined starter, explicitly block automatic launch with explanation/manual result path until proper engine support lands. Never simulate a predetermined starter with fake dice, nor edit HP after hero setup. Allow normal game promo selection only if the user agrees to record that choice; do not misrepresent manager match rules.

### Result (game → manager)

```json
{
  "protocol": "dt-handover", "version": 1, "type": "result",
  "resultId": "uuid", "ticketId": "uuid", "matchId": "uuid", "gameIndex": 0,
  "entrantIds": ["barbarian", "paladin"],
  "outcome": "paladin", "starterId": "barbarian",
  "playedAt": "ISO-8601", "health": [0, 7], "cp": [2, 4],
  "turns": 17, "minutes": null, "ultimates": [null, null],
  "gameAppVersion": "version", "promo": false, "testModeUsed": false
}
```

Illustrative data only. All paired arrays use launch seat order. Standalone games initiated in game app use null ticket/match IDs and a unique durable result ID; manager creates a new standalone best-of-one record only after preview/confirmation. A result always represents one actual game, not a series. `playedAt` is the recorded completion timestamp. Values not reliably captured remain null, not zero. `state.turn` is a turn counter, not full cycles/rounds; verify semantics. Track initial starter and completion timestamps explicitly. Duration may be elapsed time including pauses; label it or omit until reliable. Ultimates require a real once-per-successful-activation counter, not guesses from pending actions or log text; defer until instrumented. Preserve provenance/game version/promo/test flag in an agreed validated metadata structure or notes initially.

### Receipt and abandonment

A receipt identifies result ID, manager match ID and game index and committed status. Manager emits receipt only after durable successful transaction; it may be carried with next launch or return navigation. Outbox item is acknowledged only on receipt, never merely when link is pressed. Keep pending result immutable and retryable; if browser crashes after commit but before receipt, retry returns same acknowledgement. No duplicate game or Elo event. If abandoning an active linked game, show explicit confirmation; cancel ticket in manager before issuing replacement. No invented defeat or bye.

## 5. Lifecycle and user interface

1. Both apps Settings: optional integration, trusted URL of the other app, Open app and clear connection. No assumption of exact repository name or host. Linking does not erase any data.
2. Manager fixture / standalone detail: Play in Dice Throne Offline. Validate match is editable and not finished/cancelled, identify next game index, persist ticket before navigation. Distinguish outstanding launch from actual game result; if game never opens, it remains recoverable/unplayed or in progress without a result. Pending launch indicator is separate from results.
3. Game opens launch, shows match context and character names/portraits, then existing setup/initiative flow. Reopening identical launch must not reset ongoing game; compare stored active link. A different launch while live game or unsent result exists must prompt and preserve pending data. Existing single-slot autosave remains unchanged except optional integration metadata.
4. Game completion: snapshot settled result and persist to small dedicated outbox before enabling Record result. For ordinary unlinked play, offer Record as standalone and Open Tournament Manager. Do not permit a completed unlinked game to silently attach itself to a similarly named fixture; manual assignment, if later added, requires explicit choice and validation.
5. Manager opens result preview with participants, outcome, HP/CP, starter and any optional metadata. Match by ID/ticket, not names or opponent combination. A single Confirm result calls existing `withGames`/validation and stores receipt atomically with update. This recalculates standings and Elo via existing records. No extra separate result database counted in statistics.
6. If series continues, prioritise Play next game. If series finished, show standings and Next fixture. Default next match: eligible unplayed in originating group/current stage first; then other eligible fixtures in that stage only when user chooses. Preserve cross-group fixture identity and do not duplicate. Never silently jump across tournaments or create new rounds; existing Generate/Confirm or qualification workflow remains authoritative. Knockout bracket unchanged.
7. Game app header can Open Tournament Manager or Choose tournament fixture at any time, with warning if gameplay is ongoing and no verified resume. Manager can open game home without launching a fixture. Manual result entry and physical-game workflows unaffected.

### Draws and developer mode

Dice Throne can draw by simultaneous defeat; manager may have draws disabled, especially knockout. Never convert a draw into a win. V1 return as pending unresolved attempt and show Replay game / Record manually under tournament rules; replay is not a scored series game where draws are disallowed. Store rejected/void attempt separately for audit, exclude from standings/Elo. For permitted draws, append normal draw. Make this policy explicit before implementation. Developer mode changes can manipulate dice/vitals/cards; mark test mode used for the whole game, not only its final toggle state. Do not automatically import test-assisted results into rated fixtures. V1 blocks automatic recording for rated fixtures with test use and offers manual review; casual game can be explicitly recorded. User decides whether casual data is wanted.

## 6. Reliability and integrity

- Atomic launch/receipt store design required. Suggested schema 9 with launch tickets and receipt metadata integrated into validated backup, or separate store with equivalent transaction/backup guarantees. Prefer minimal additional fields plus migration; final decision during implementation. Match deletion and tournament deletion invalidate tickets and preserve enough tombstone/receipt information to prevent delayed results recreating deleted matches. Tournament transfer/backup rules explicitly handle pending tickets and receipts; never resurrect a result merely because an old link exists. Full restore and separate browser profiles may not contain the original ticket; reject unknown linked results, offer import of originating tournament or manual recovery. Do not auto-create standalone from missing linked fixture.
- Before recording: validate protocol, ordered entrants, ticket, game index, expected revision, actual fixture eligibility, allowed outcome, integer nonnegative stats and date; enforce all existing match rules. Current manager's queue is only in one tab. Add transactional latest-state compare/reload to all writes or a robust single-writer policy plus refresh, not just import. Prevent an old open tab overwriting data saved by returning tab. In a same-window navigation, wait for durable writes before leaving.
- Duplicate same result ID and identical payload → acknowledge no-op. Same ID with different payload → reject conflict. Same ticket/slot filled by a different result → preview conflict, never silently overwrite. Locked/cancelled/deleted fixture → reject; keep outbox for user recovery. Manual result edits continue through existing revision history. No double-counting of shared cross-group match or one series in Elo.
- Starting or resetting game cannot clear an unsent result. Store compact result envelope separately from current game's autosave (and don't silently ignore storage failures). If durable storage unavailable, offer copy/export fallback and show not saved. Existing game render autosave catches errors silently; integration requires explicit success for handover metadata/outbox. No requirement for general game resumption across devices or browser profiles.
- Both apps must cache their exact root/index and new scripts for offline use. Version cache on release. Keep service worker scopes separate. Verify links with fragment, offline cold start after initial cache, return navigation, browser vs installed PWA behaviour on Android and Windows. Storage is browser/profile-specific; not all installed contexts share site data, even with same URL. No promise of native window reuse.

## 7. Implementation roadmap and release gates

| Phase | Manager | Game app | Gate |
|---|---|---|---|
| 0.8.0 compatibility/bridge foundation | Connection settings, envelope validation, fixture launch and durable tickets | ID adapter, validated launch preview, existing initiative flow, safe replacement | All 45 mapping assertions, both directions navigation, invalid/version mismatch handling, old behaviour unchanged |
| 0.8.1 return/results | Receipt ledger, preview, atomic result append via `withGames`, standalone result import | Stable result snapshot/outbox, retry/receipt, completion UI, starter capture/test marker | win/draw, both seats, BO1/3/5, unknown stats, idempotency, stale/locked/deleted/conflicting records, browser/profile and offline checks |
| 0.8.2 sequencing | Next game/fixture, return to originating tournament, pending launch recovery, round/stage gates | Linked completion shortcuts, receipt on next launch, app open controls | Complete Swiss and cross-group round, round-robin, knockout, multi-stage, standalone workflow and update/backup tests |
| 0.8.3 expanded match settings / telemetry (if agreed) | Support rules/promo provenance and optional stats | Custom HP through actual setup logic; normal initiative; ultimate counters/duration | Initialisation invariants and hero-specific starter effects, all gameplay regressions and data validation |

Run manager 149 existing regressions plus new bridge tests; run the full current game architecture/gameplay suite before and after each game-side patch. Include mapping verification for all 45, seat swaps, draws/Resist Death/isolated damage, test-mode flag, pending games, reload and retry, cross-group one-record rule, phase guards, wrong/missing ticket, conflicting imports, old tab overwrite, outbox failures and backup transfer. Validate changed-file-only overlays against exact accepted baselines; update both SYSTEM documents and concise READMEs. No gameplay or January 2027 rule update should be included incidentally.

## 8. Outstanding prerequisites and decisions

- Obtain an assembled current game source tree (code-only ZIP is enough: `docs/*.js`, `docs/heroes/*.js`, `docs/index.html`, `docs/*.css`, manifest/service worker/install scripts, tests and `SYSTEM.md`; include any other required test dependencies or build config). The 0.53.48 archive is incremental. Recovered earlier engine/hero/damage files support the review but do not establish that all intervening changes were inspected. Full assets may be needed for running the entire game regression suite, but should not be reuploaded as part of ordinary integration patches.
- Confirm deployed URLs for both apps; no GitHub credentials needed. Test runtime single-slot autosave vs user experience; do not depend on it for durable tournament reporting.
- Proposed initial compatibility limits: normal health and initiative, distinct heroes, no auto-rating developer-assisted results, draw replay when draw forbidden, explicit confirmation before committing result, no automatic round creation. These are proposals, not user-approved implementation decisions yet.
- Historical prerequisite closed by the implementation update above. Phase 0.8.0 is built, but cross-app device acceptance is still required. Remaining result and sequencing features are proposed.


## Integration 0.8.2 / game 0.53.51

User accepted all 0.8.1 tests. After receipt, suggest next eligible game in series or fixture in current round; combined launch carries optional validated ackResultId, handled before new game setup. Revalidate target against latest database before launch. Other fixture selection, round generation and advancement use existing screens and remain explicit. No schema or gameplay rules changes. 176 manager tests and game architecture suite passed; browser acceptance pending.


## Integration 0.8.3 / game 0.53.52 — authoritative update

Install with Dice Throne Offline 0.53.52. Linked matches accept known starting health of 1–60 per character (including asymmetric values). Configure standalone matches as before, or use the Custom starting health section of an unplayed, editable tournament fixture; it applies to every game of the series. Unknown or above-60 health remains manual. The existing 60-health healing ceiling and normal initiative roll are unchanged. Predetermined first-game starters still require manual recording or clearing the predetermined starter.

New games track ultimate activations once at first actual ability resolution, after Blind succeeds if applicable. Announcements and failed abilities do not count. Elapsed duration is measured from the end of initiative until completed-result capture, rounded to the nearest whole minute; includes pauses and time away. These statistics, actual initial health and existing result metadata transfer through optional v1 fields. Older results and ongoing games without tracking retain unknown values; zero is distinct from unknown. Existing records, CSV and statistics use the same fields, with no schema migration. Manager service worker refreshes HTTP-cache entries during installation.

Original release verification: 181 manager tests passed; the game architecture and UI simulation suite passed, including ultimate activation for all 45 characters and 30,932 baseline comparisons (3,254 transitions), as recorded in the supplied release documentation. The user subsequently confirmed both installed versions had been tested and accepted.

Wire contract: launch `health` is an ordered pair of integers from 1 to 60. Result may contain `startingHealth` (same pair), `minutes` (non-negative integer or null), and `ultimates` (ordered pair of non-negative integers or null). Custom-health linked results must report matching actual initial health. Legacy standard-health results without these fields remain accepted. Result validation is shared byte-for-byte; no changes to identity, receipts, stale-ticket protection or acknowledgement flow.

Game state adds `startingHealth`, `ultimateCounts`, `startedAt` for newly tracked games. These are stored in the existing local state slot. Each pending Ultimate has an `ultimateCounted` marker once resolution starts; repeated resolution entry does not increment twice. Tracking does not change ability effects or damage calculations.

## Baseline recovery and acceptance — 30 November 2026

Accepted installed versions: Tournament Manager **0.8.3** and Dice Throne Offline **0.53.52**, as confirmed by the user. The complete repository ZIPs supplied after the conversation reverted to an earlier development point are the authoritative baseline; ignore the older 0.8.2/0.53.51 patch offered in that earlier reply. No application code, schema, cache version or assets have been changed by this recovery.

Fresh recovery verification: version declarations and cache versions agree; shared integration bridge is byte-identical; all 73 manager and 155 game cache entries exist; syntax checks passed for the manager modules/service worker and game non-art scripts. Neither supplied repository includes its test directory. An earlier local test suite was recovered, with obsolete health and sequencing assertions updated to the actual 0.8.3 source, and four new custom-health/statistic result tests. All 178 recovered manager tests passed; the recovered game architecture/UI simulation suite passed without the optional original-engine baseline comparison. The exact 181-test release suite and original 30,932-comparison run were not reproduced; these remain historical verification, not new results. Browser smoke scripts are older and have not been rerun. Actual deployment and device acceptance are based on the user's confirmation.

Current sequencing uses `nextAction`: prioritise the same unfinished series, then an eligible fixture in the originating current round; otherwise offer a group, round, stage or tournament navigation action. Choosing an alternative fixture uses the existing tournament view, not a direct fixture dropdown. Cross-group fixtures listed in the originating round are eligible; other groups are explicitly selected. This supersedes any conflicting earlier mock-ups or proposals.

Next: a focused 1.0 readiness review, not another integration milestone. Preserve existing independent offline operation, schema 8 and bridge v1; review known defects, migration/backup and browser/device behaviour before release. Stable manager 1.0 is not yet issued. Game versioning remains independent.

### Manager-only 0.8.4 refinement

Game 0.53.52 and integration protocol v1 are unchanged. Opening knockout redraw replaces untouched confirmed fixtures with fresh round/match IDs, so existing tickets for removed fixtures are rejected by the normal import validation. The user must confirm this action; later rounds are not redrawn. Swiss manual pairing still creates ordinary match records through the existing commit functions. No bridge or schema migration.


### 0.8.4 acceptance and release readiness

User acceptance passed. Fresh manager suite 189/189; recovered game suite passed; shared bridge byte-identical. Review reproduced duplicate live imported IDs accepted by backup validation and malformed revision game arrays accepted by validation but breaking subsequent imports. Multi-window game writes remain unsupported; backup receipt preservation policy and offline cache installation require final device checks. See `1.0-readiness-review.md`. No runtime changes in this review.


### Manager 0.8.5 integrity hardening — 1 December 2026

Game 0.53.56 accepted; user reports rapid crash-free updates. Shared bridge v1 and schema 8 unchanged. Match revision snapshots validated in full, and imported result IDs may belong only to their original match across games, historical snapshots and receipt tombstones. Full restore preserves local receipts, rejects conflicts, and validates the merged state before committing; individual tournament import validates the prospective merged database. New incoming wins with both characters at zero health are rejected at manager intake without invalidating existing v1 receipts. Read-only raw recovery export is available if local validation fails. 202 manager Node tests passed; actual IndexedDB/browser checks still required. Game simultaneous writers remain unsupported and game autosave warnings are outstanding. No game runtime changes.


## Final manager release candidate — 1.0.0-rc.1

Accepted game 0.53.57 retains the exclusive session lock, persistent result queue and explicit recovery warnings. Manager 0.8.6 is accepted. RC1 changes only the manager version/cache label and test/documentation files. Bridge v1 and schema 8 remain unchanged; shared bridge files verified byte-identical. No game patch needed. 207 manager Node tests, 29 game offline/artwork/session tests and recovered architecture suite passed; browser execution remains blocked locally. Final upgrade/fresh profile/restore/offline handover acceptance is required before stable manager 1.0.


## Stable manager 1.0.0 — 1 December 2026

RC1 passed all 19 user acceptance checks. Final manager-only patch updates the version/cache labels, Settings note and UTC timestamped JSON filenames; schema 8 and bridge v1 unchanged. 209 manager tests pass. No game runtime changes. The accepted game 0.53.57 remains compatible. See `adding-characters.md` for the coordinated append-only extension process: preserve numeric game positions and manager string IDs, extend the identical bridge allowlist in both apps, retain old records and test cross-version behaviour. An older app may reject a new character packet; do not substitute a different character. Adding a character does not in itself require changing the packet shape.
