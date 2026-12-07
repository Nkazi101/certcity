# Conversion brief: release-yard ("Release a safer application configuration")

Mission id `developer-release`, track developer-foundations (CCDV-F), shape `railyard`. Desk `components/release-yard-desk.tsx`, pack `lib/missions/packs/release-yard.ts`, logic `lib/missions/release-yard.ts`, room `lib/scene/railyard-room.ts` (registered as `railyard` in `lib/scene/mission-rooms.ts` L97; the room kind is `office`, so the residents are Priya Shah at (−1.08, −0.18) and Simon Wu at (2.23, 2.90), from `roomResidents` in `lib/scene/mission-interior.ts` L269; their interview lines are in `lib/claude/mission-experiences.ts` L176–181).

Prepared 2026-11-29 from a read of the files above, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/`, `research/mission-map.md`, `research/cutting-table-evaluation.md` and `research/exam-realism.md`. Nothing here was checked in the browser. The stage 2 and 3 numbers come from running the pack's own logic (`playYard`) on `soundYard`, `oldYard` and every single change to `soundYard`, using the transpile approach in `scripts/check-release-yard.cjs`. The exam-item counts were made by script (words split on whitespace, backticks stripped).

---

## 1. Value verdict: **strong** (premise needs two corrections; words need a full conversion)

### What it trains

| Pack code (guide v1.1) | v1.1 objective name | December 7 code | December objective name | Kinds |
|---|---|---|---|---|
| 2.6 | Manage versioned configuration | **2.3** | Integrate configurations into delivery ("pin model IDs deliberately, version prompts like code") | plated-car, loose-car |
| 5.1 | Apply LLM fundamentals | **5.1** | Apply generation mechanics and model options ("sampling makes runs vary") | no-spread, spread |
| 2.2 | Manage the system lifecycle | **4.1** | Design evaluations ("versioned golden set", "run the suite as a regression gate", per-class metrics "instead of one accuracy number") | slice-under, all-clear, window-breach, window-steady |
| 5.3 | Make model trade-offs | **5.2** | Select a tier and plan releases ("the cheapest tier that clears the task's quality bar") | flagged, routine |

Pass it as `SkillCopy.december = { "2.6": "2.3", "5.1": "5.1", "2.2": "4.1", "5.3": "5.2" }`. Without it, `skillKit` (pack-skills.ts L34) drops every lesson link on this dated track.

Secondary December objectives, named in `examTerm` only (the crosswalk is one code to one code):
- window-breach and window-steady: Dec **5.2** "Select a tier and plan releases" is the better home for a rollback ("a canary slice, compare metrics, then promote, with the previous ID kept ready for rollback", lesson 5.2). Set `examTerm: "Rollback to the last version that passed (Dec guide 5.2)"`. If a per-kind mapping is wanted later, the smallest kit change is an optional `SkillCopy.decemberOf?: (concept: string) => string | undefined`, checked in `objectiveOf` before the code map. It is not needed for this conversion.
- no-spread: Dec **4.1** too ("run each case more than once when the decision is close").

Weight: Dec domains 2 (20%), 4 (10%) and 5 (12%). This mission is one of the few that trains the exam's release and evaluation skills by consequence. That is the platform's core promise for a developer: you pass, and you can also ship a prompt change safely.

### What a learner gets that a practice question can't give
- **A release you can see is unpinned.** A setting that floats is a hollow car that drifts on the track. A pinned one is solid, with a brass plate. A practice item can only say "an alias can move".
- **The average that lies.** The signal head lights each kind of message separately. address-v21 averages 81% and passes an average gate while its PO-box lamp is red. That is the single most-tested evaluation trap (per-slice versus aggregate), and here the learner watches a green train carry a red lamp into production.
- **The gate doesn't protect live customers.** On a bad live check, closing the release gate leaves the cohort train running and letters pile up at the cohort line. Only the rollback lever moves it. This difference (pre-release gate versus live rollback) is rarely understood from text.
- **Routing with a budget bar.** Every batch fills the yard board's budget bar. "All to Opus" visibly overruns $6.30; "long ones to Opus" stays in budget but sends wrong addresses down the Sonnet siding.
- **Stage 2 transfer trap.** An average gate (or a 60% floor) passes the normal Tuesday, because its only bad scorecard (v18, corrections 47%) fails every gate. On release day it ships v21 with PO boxes at 67%. Stage 3 tests the learner's own rule on a case they haven't seen, which a single exam item can't do.

### What is weak today (each with the fix in this brief)
1. **Rail-yard jargon first, real terms never.** "Couple", "plate", "floating", "trial track", "spread", "signal", "points", "siding", "wagon", "cohort", "slice" all appear in the work screen and results with no plain meaning. The learner is never told that a plate is a pinned version, a signal is a release gate, or a cohort is a small group of live customers. **Fix:** plain words in every box, answer and result, the real term in the result's skill tag, and the rail name only as a place label in the room (§4).
2. **Moves named by fixture, not answers to a question.** "How does it couple onto the train?" / "Fit the plate: claude-sonnet-5-5" names the move and the answer at once. **Fix:** a question about the item ("What should the bench test address-v18 with?"), three direct answers (§4).
3. **The live-check controls offer an irrelevant move.** "Send the cohort's messages to Opus" sits on every window. **Fix:** three answers (keep it / back to v17 / close the gate) with the places in the room (§4).
4. **Two fact errors, one inconsistency and one over-broad rule** (§2; the over-broad "current models reject temperature" was found in review, row 7): the `claude-sonnet` family name (not a real ID or alias), and a notebook result "one run, temperature 0" that `claude-sonnet-5-5` would have refused with a 400. The stage 2 option "One run per example, temperature 0" has the same problem.
5. **The release-day premise runs backwards.** Both candidates are live for a cohort hours before their scorecards reach the gate, which teaches "expose customers, then test". **Fix (copy only, no data change):** each candidate passed yesterday's gate on test set r13, which had no PO-box examples, and went live for a small group. Today's set, r14, adds PO boxes from complaints, so both come back through the yard. That premise is honest, and it teaches a real Dec 4.1 point: an eval set has to grow with the failures you find (§6).
6. **The "production" floating car is drawn as floating.** `address-v17` on the v18 train is an exact version, just the wrong one. The room shows it as a hollow, drifting car. **Fix:** draw it solid with a red plate (`state: "wrong"`, §3).
7. **Stage 2 opens after day 1, which covers only cars and the gate.** Three of five rules are decided blind. **Fix:** a new unlock order (§8) so day 1 walks one release front to back (versions, test results, gate), plus samples for the two rules still unmet (§5).
8. **The routing decision is a lookup with two answers.** The docs say "tuning effort is often a better lever than switching models" (choosing-a-model). That makes "Sonnet, thinking harder" the tempting third answer, and it's an exam-relevant one. **Fix:** a seventh route, `sonnet-max`, with trial data (§4, recommended). If it's deferred, keep two answers.
9. **Exam items: lengths are off and some options are bare code.** Median stem 65.5 words (inside range); mean option 15.8 words (short); q-thursday and q-rollback have 5-word code options; q-floor's key is strictly the longest (§7).
10. **The room's people don't work the yard.** Priya and Simon run the generic loop at the back desk and the release desk (§3).
11. **YardStrip repeats the room's yard board** under every work screen ("nothing shown twice"). Drop it in layout A.

No kind should be cut. The plated-car and all-clear kinds stop "always pin" and "always hold" from becoming habits. The window-steady kind stops "always roll back".

---

## 2. Fact check

Verdicts against official docs. "Correct" means the claim matches the source as written. Pack = `lib/missions/packs/release-yard.ts`, logic = `lib/missions/release-yard.ts`.

| # | Claim (where) | Verdict | Source | Corrected wording / note |
|---|---|---|---|---|
| 1 | Models in the registry: `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` (pack L682, L52–53, L111) | Correct | https://platform.claude.com/docs/en/about-claude/models/overview | Keep. |
| 2 | A plated car "names one model ID … Thursday's rerun can couple exactly the same car" (pack L59; L416) | Correct | https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions ("Each Claude model ID identifies a pinned version … the underlying model remains constant for the lifetime of that ID") | Keep. Add to More details on a model setting: "Same setup, not same answers: Claude's answers still vary run to run." The same page warns that infrastructure updates can cause "minor differences in observable behavior". |
| 3 | `default` "points somewhere else later: the notebook default switches on Wednesday" (pack L64, L187, L306) | Correct in kind | https://code.claude.com/docs/en/model-config (`default` is a "Special value that clears any model override and reverts to the runtime default for your account. Not itself a model alias"; the page lists the default changing between Claude Code versions, e.g. "Before v2.1.280, `default` resolved to Sonnet 5 on Pro…") | The notebook is fictional, but a moving default is real. More details: "Like Claude Code's `default`, it means whatever the tool's default is when it runs, and that has changed between releases." (Not "this week": the docs record changes across versions, not on a schedule.) |
| 4 | Model car reads `claude-sonnet`, "a model family … no version"; "By Thursday claude-sonnet named a newer model" (pack L185, L189, L307; rules kind detail L731 "a model family") | **Wrong** | Models overview (no `claude-sonnet` ID or alias exists); model-ids page ("Starting with the Claude 4.6 generation … dateless" IDs are "the snapshot", not aliases) | Cut the `family` variant. `loose` becomes `"default" \| "latest" \| "file" \| "production"`, and `itemFor` cycles `pick % 4`. (A real moving family alias is Claude Code's `sonnet`, which "update[s] over time" per model-config, but it needs a new Sonnet release to drift, so it can't move "by Thursday" honestly.) Rules kind detail: "default, @latest, production's prompt or a file with no revision". |
| 5 | Dateless IDs vs aliases (implied by "exact model ID") | Correct | Model-ids page ("A common misconception is that dateless model IDs … behave as evergreen pointers … That is not the case") | Good material for the model-setting hint (§4). |
| 6 | "Outputs vary from run to run. One run per example … can't tell a real drop from a fluke" (pack L69) | Correct | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents ("Because model outputs vary between runs, we run multiple trials"); https://platform.claude.com/docs/en/about-claude/glossary (Temperature: "identical inputs might produce different outputs across API calls") | Keep. |
| 7 | "current models reject temperature" (pack L69 concept note, L342 `wrongTrial`, L484 q-temperature explanation; card L653 "temperature isn't accepted by this model"; rejected line L211) | **Too broad** (corrected after review) | https://platform.claude.com/docs/en/models/sonnet-5-5/overview ("Setting `temperature`, `top_p`, or `top_k` returns a 400 error"); https://platform.claude.com/docs/en/api/migration-2026-10-21 ("Models that already accept only the defaults, such as Claude 4.7 and later models"; "On models that accept other values, such as Claude Sonnet 4.6, a request that lowered `temperature` … loses that effect"; on `2026-10-21` such a request "returns a 400 error, even at the parameter's default value") | Claude Sonnet 4.6 is still offered and takes a non-default temperature on `2023-06-01`, so "current models" is wrong as a blanket rule. Every on-screen and pack string names the model instead: "claude-sonnet-5-5 refuses temperature with a 400, like every Claude 4.7 and later model. On API version 2026-10-21, every model refuses it." Pack L69, L342 and L484 change to "claude-sonnet-5-5 doesn't take temperature". Card line: "refused: 400 invalid_request_error (claude-sonnet-5-5 doesn't take temperature)". The exact error message text is unverified; show the type, not a quoted message. Error type mapping: https://platform.claude.com/docs/en/api/errors ("400 - `invalid_request_error`"). |
| 8 | Notebook result: "one run per example, temperature 0", with scores (pack L209; `noSpread("…", "notebook")` sets `temperature: true` L214; card L651 "temperature 0") | **Inconsistent** | Sonnet 5.5 overview (row 7): the notebook's model until Wednesday is `claude-sonnet-5-5`, which refuses temperature | Notebook variant: "one run per example" only (`temperature: false`). Line: "{v}'s test results from the notebook: one run per example." Card "In the request: nothing extra". Only the `rejected` variant carries temperature. **Also a data change (after review):** today the one run is run 3 of the three (`runs![2]`), so v18 shows Corrections 5/10, which already looks like a regression and makes "Stop v18" the reasonable pick. Give the notebook a lucky draw that would pass instead (§4 "Data change"), so the item shows what one run hides. |
| 9 | Stage 2 option "One run per example, temperature 0" / code `"trials": 1, "temperature": 0` (logic L67) | **Inconsistent** (same reason) | As row 8 | Label "One run per example", detail "the notebook's setup", code `"trials": 1`. |
| 10 | Temperature 0 makes "the same input always give the same answer" (q-temperature stem L476, framed as the author's belief) | Correct as a misconception to refute | Glossary ("Even with temperature set to 0, the results will not be fully deterministic") | Add to the explanation: "Even where temperature 0 was accepted, it was never fully deterministic." |
| 11 | "Current models reject sampling parameters such as top_p as well" (q-temperature a, L478) | Correct for this model, too broad as written (row 7) | Sonnet 5.5 overview; migration-2026-10-21 | Rationale: "claude-sonnet-5-5 refuses top_p too; the run is refused again." |
| 12 | Older API version accepts temperature 0 on current models (new distractor in §7) | Wrong (used as a distractor) | https://platform.claude.com/docs/en/api/migration-2026-10-21 ("Models that already accept only the defaults, such as Claude 4.7 and later models, sample as before"); Sonnet 5.5 overview | Distractor rationale: "Claude 4.7 and later accept only default sampling on any API version, so temperature 0 is refused there too." |
| 13 | "a word-for-word match … can't tell" / "Correct replies worded differently failed the word-for-word check" (pack L69, L343) | Correct | Demystifying evals ("Brittle to valid variations that don't match expected patterns exactly"); https://platform.claude.com/docs/en/test-and-evaluate/develop-tests (exact match suits "clear-cut, categorical answers") | Mark the extracted address (categorical), not the reply text. Hint wording in §4. |
| 14 | "three runs per example" (pack L69, routes L48, contract L680) | Fictional contract number, consistent with practice | Demystifying evals (multiple trials; no fixed count); Anthropic system cards average over several trials (search summary, unverified per model) | Always attribute it: "the release contract asks for three runs". Never present 3 as an Anthropic rule. |
| 15 | "The contract says 80% on every slice … an average … hides that" (pack L79, L89) | Correct (evaluation practice) | Lesson 4.1 ("report precision and recall per class instead of one accuracy number when classes are imbalanced"); develop-tests ("factor in edge cases"); Demystifying evals (avoid class-imbalanced evals) | Keep. |
| 16 | Roll back "to address-v17, the last version that passed the gate"; "@latest is the regressing version itself" (pack L89; logic L80, L128) | Correct (release engineering; no Claude-specific claim) | Lesson 5.2 ("the previous ID kept ready for rollback") | Keep. |
| 17 | Routing trial: Sonnet routine 92%, corrections 52%, $0.0054/message; Opus 94%, 90%, $0.0108/message (pack L99, L104, L165–166, L684) | Fictional numbers, consistent with real prices | Models overview (Sonnet 5.5 $2/$10 per MTok, Opus 5.5 $4/$20: exactly 2×) | Keep. In the trial paper add "(about 1,200 tokens in and 300 out per message)", which gives $0.0054 and $0.0108 at list prices, so the cost ties to Dec 5.3. |
| 18 | Route to the stronger model by "a validated difficulty signal"; "the cheapest model that meets the bar" (pack L100, L105) | Correct | https://platform.claude.com/docs/en/about-claude/models/choosing-a-model ("Upgrade only if necessary for specific capability gaps"; "Weigh performance and cost tradeoffs"; "Combine models") | Keep. Add (new) the effort alternative: the same page says "Tuning effort is often a better lever than switching models" (§4, sonnet-max). |
| 19 | `output_config.effort` lowered "from high to low to cut latency" (q-variance L464) | Correct | https://platform.claude.com/docs/en/build-with-claude/effort ("Set `output_config.effort` on the request"; "low … Most efficient") | The rewrite (§7) names `claude-sonnet-5-5`, whose default is `high` (effort page), so "from high" is the default. |
| 20 | "Self-reported confidence is not a calibrated signal" (q-variance d L470, q-transit b L540) | Unverified (no Anthropic doc says it in these words) | — | Reword the rationale to what the stem supports: "nobody has checked that confidence against labels, and it adds a second call before low effort is measured." |
| 21 | "Haiku 5.5 … Sonnet 5.5" in q-transit (L536) | Correct names | Models overview | Keep. |
| 22 | "An alias can now point to a different model" (q-replay a L442) | Correct for pre-4.6 API aliases, Claude Code aliases and a team's own alias | Model-ids page ("Each alias points to the most recent dated snapshot"); https://code.claude.com/docs/en/model-config ("Aliases point to the recommended version for your provider and update over time") | The q-replay app is a training-portal assistant on the API, where `sonnet` is not a model name and dateless IDs are pinned (https://platform.claude.com/docs/en/models/overview: "Every Claude model ID is a pinned snapshot, including the dateless IDs used from the 4.6 generation on"). The stem says the team "changed the target of the model alias it uses", so the rewrite (§7) names the team's own alias, `portal-model`, in its own config. |
| 23 | "A changed system prompt also invalidates prompt-cache entries" (not in this mission; lesson 2.3 only) | n/a | — | Not claimed here. |
| 24 | Guide copy "Simon's wagons of messages go through the routing points, to OPUS or SONNET" (pack L766) | Not technical | — | Rewritten in §4. |
| 25 | `{ "when": "flagged_correction", "model": "claude-opus-5-5" }` routing config (logic L88–91) and `"gate": { "every_slice_min_accuracy": 0.8 }` (L73–77) | The team's own config format (fictional), not an Anthropic API | — | Label the config file in More details as the team's own: "evals/address-release.json (our eval config, not an Anthropic API)". It must not read as a Claude API parameter. |
| 26 | "Opus adds two points at twice the price" (pack L104) | Consistent with rows 17 | — | Keep. |
| 27 | "matching rule's flag catches 96 of 100 corrections and 9 routine" → corrections ≈ 88%, routine 92%, ≈ $5.97 (q-length c L552) | Arithmetic correct | 96×0.90 + 4×0.52 = 88.5%; 891×0.92 + 9×0.94 ≈ 92%; 105×$0.0108 + 895×$0.0054 = $5.97 | Keep. |
| 28 | "65% of corrections are short and stay on Sonnet at 52%" (q-length b) | Arithmetic correct | 35×0.90 + 65×0.52 = 65% | Keep. |
| 29 | q-rollback stem: at 09:30 "overall stayed at 86%" (L512) | Correct (internal data) | The pack's own data: `cohorts["address-v18"]` index 3 is routine .90, corrections .47, weights .9/.1, so overall = .81 + .047 = .857, which `pct` shows as **86%** on the card and the yard board. (An earlier draft of this brief misread routine as .91 and proposed 87%; that was wrong and is withdrawn.) | Keep "86%" in the stem and in the §7 rewrite. The 09:30 live-check headline reads "Routine 90%   Corrections 47%". |
| 30 | (new, plated model car) `claude-sonnet-5-5` is exact although it carries no date | Correct | https://platform.claude.com/docs/en/models/overview ("Every Claude model ID is a pinned snapshot, including the dateless IDs used from the 4.6 generation on"; "Dateless IDs are their own pinned snapshot") | The exam-relevant misconception on plated cars: a learner with older knowledge reads a dateless ID as an alias and picks "write in an exact version". Say it in the plated-car rule and the plated → pin consequence (§4). |
| 31 | (new, routing) Haiku 5.5 is the cheapest current tier and the efficiency-first start | Correct | https://platform.claude.com/docs/en/models/overview (Haiku 5.5 "From $0.10 / input MTok"); https://platform.claude.com/docs/en/about-claude/models/choosing-a-model ("Start implementation with Claude Haiku 5.5 … Upgrade only if necessary") | Simon's trial paper says Haiku was tried and missed the bar on routine (fictional number, attributed to Simon), so "the cheapest tier that clears the bar" is visibly Sonnet for routine. Don't quote a Haiku per-message price: the docs give "From" prices only. |
| 32 | (new, sonnet-max) max effort on Sonnet 5.5 | Correct | https://platform.claude.com/docs/en/build-with-claude/effort (Sonnet 5.5 "supports all five effort levels, and `high` is the default"; "Use `xhigh` or `max` only where your evals show a quality gain") | Quote the Sonnet line only. The "runs slower and costs more … often for only a small gain" sentence on the same page is in the Claude Fable 5.2 section, not Sonnet's, so it must not be attributed to Sonnet. The 63% and $0.0081 are Simon's fictional trial. |

Not found in the docs, and the mission mustn't imply them: a fixed number of trials (row 14), and anything about calibration of self-reported confidence (row 20).

---

## 3. What the room shows and must keep

**Way of answering.** Way 1 in the synthesis (a few worded answers per item). Two of the five fixtures are places whose difference is the lesson. On the live check, the gate stands on the eval track and the rollback lever on the cohort line. At the routing points, the two models are two sidings. Those two use `RoomChoices` (answers in the box, labels in the room, nothing shown twice). Versions, test results and scorecards use plain `answers`: all three answers act at the same fixture, and the consequence plays out on the train.

**What the room carries of the lesson (keep all of it):**
- **Cars that float or sit square** (railyard-room L183–203, L364–373, L382–387). A floating car is a ghost body with a dashed plate that drifts; a pinned one is solid with a brass plate. This is 2.6/Dec 2.3 in one object.
- **The signal head lit per slice** (L242–254, L291–310). Each kind of message gets its own lamp, red under 80%, plus the aspect lamp. This is the per-slice gate.
- **The train departing to production** on green (L356–359, L392–396), and production's plate turning red with "WRONG ADDRESSES" when a regressing train got there (L325, L374).
- **The cohort line and the rollback lever** (L218, L226–241, L376–377, L398–400). The lever leans over when thrown and the cohort's plate changes to v17. The alarm lamp pulses while a live slice is under.
- **The routing points and sidings** (L256–267, L380–388). An amber wagon is flagged, a cream one routine.
- **Red letters** piled where wrong addresses came from: production, the cohort, the Sonnet siding (L269–279, L389).
- **The yard board's budget bar** (L311–352), filling against the budget and turning red past it.
- **The pulse ring** at the fixture that just acted (L281–286, L401–411).

**What is missing and has to be built:**
1. **Points for `RoomChoices`.** Export `railyardPoint(id: "coupling" | "trials" | "signal" | "lever" | "cohort" | "opus" | "sonnet" | "messages", height = 1.55): readonly [number, number, number]` from `railyard-room.ts`, built from `fixtureAt`, `signalAt`, `lever`, `track.cohort`, `siding` and the MESSAGES sign (x 5.45, z −2.94). Same pattern as `watchPoint`. Suggested marker placements (check at 1440×900): lever `side: "up", lift: 48`; signal `side: "up", lift: 36` at height 2.2 (the head is at top + 1.24); opus `side: "up", lift: 40`; sonnet `side: "down", lift: 40` (the two sidings are 0.8 apart, so the labels must go opposite ways).
2. **Camera.** Return `focus()` and `zoom: 1.7` from `buildRailyardRoom`. Focus on the arriving item's fixture before the answer, the pulse fixture after it, and with nothing yet, the table centre (3.5, top, −1.75).
3. **An arrival state** (the room shows the thing before the answer). Add `RailyardScene.arriving: { at: Fixture; car?: { name: CarName; reads: string; state: "floating" | "pinned" | "wrong" }; slices?: { slice: Slice; value: number }[]; cohortReading?: string; wagon?: "flagged" | "routine" } | null`, folded in the desk from `current` (HandStory.scene receives it).
   - car: the car rolls onto the eval track reading its value, with a grey pulse ring at the coupling. Floating cars drift. A production-prompt car is solid with a red plate (`"wrong"`, new `Plate.draw` state using the existing `"bad"` style).
   - trial result: a clipboard-sized slate by the loco shows runs per example ("1 RUN" / "3 RUNS" / "REFUSED"). This is new: a small canvas sign at (`locoX`, top + .5, track.eval + .25). Under the heading, one short bar per run for each kind, with a tick at 8 of 10. On the notebook item the single Corrections bar clears the tick (the lucky 8); on the three-run follow-up the three bars sit at 3, 6 and 5. That is how far the runs move, shown in the room, and it is what earns the follow-up screen its place.
   - scorecard: the signal head shows the slices, lit red or green, with the aspect lamp off (`drawSignal` with `aspect: "off"`).
   - live check: the cohort train carries the candidate, the board's COHORT row shows the reading, and the alarm pulses if a slice is under.
   - batch: a wagon waits at the MESSAGES end of the points lead, amber or cream.
4. **The people work the yard** (`drivesResidents: true`, using `Routine` from `lib/scene/routine.ts` as `catalog-room.ts` L335–360 does). The table's front edge is at z ≈ −0.5 (table centre z −1.75, depth 2.5), so every stop below is in front of it, facing in.
   - **Priya** (resident 0, versions, tests and the gate). Rest stop at the release desk side (1.6, 0.9), facing the table (2.5, −1.1), activity `work`. On a car: walk to (3.2, −0.25), face (3.2, −1.1), `work` (fitting the plate) for a pin, `stand` for keep. On test results: (2.0, −0.25), face the loco, `work`. On a scorecard: (4.4, −0.2), face the signal (4.62, −0.72), `stand`. Green: turn to face east (6.0, −1.1) as the train leaves. Red: `talk` facing the release desk.
   - **Simon** (resident 1, live checks and routing). Rest stop at the release desk (2.23, 2.15), facing (2.2, 1.7), `type`. On a live check: walk to the lever (1.0, −0.25), face (1.0, −1.46), `work` (throwing it) on rollback, `stand` otherwise. On a batch: walk to (5.45, −0.25), face (5.45, −1.4), `work` while the blade swings.
   - On harm (a stake result), whoever is at the fixture walks to that line's letter pile (`pileAt` x, z −0.25) and `talk`s (phoning the customer), then returns.
   - Check routes against the release desk at (2.2, 1.7), the back desk at (−0.98, −0.92) and the cabinets at x 5.72 (`mission-interior.ts`). The Simon stop at (5.45, −0.25) may clip the cabinets: if it does, use (5.15, −0.25). Keep both people off the RoomChoices labels.
5. **Drop `YardStrip`** from layout A. The yard board already shows the eval track, cohort, production and budget.
6. **Room signs in the box's words** (after review). The canvas signs read EVAL TRACK, COHORT, SIGNAL and PRODUCTION while the box and the RoomChoices pins say "test bench", "live group", "Release gate" and "Rollback lever". A "Release gate" pin over a sign reading SIGNAL breaks "results use the same words". Rename (cheap canvas text, `railyard-room.ts`):
   - track signs L100–102: EVAL TRACK → **TEST BENCH**, COHORT → **LIVE GROUP**, PRODUCTION → **ALL CUSTOMERS**, each with the real term in small type underneath ("eval track", "canary cohort", "production"). That puts concreteness fading in the room too.
   - signal head header L258: SIGNAL → **RELEASE GATE**.
   - signal lamp names L260: "CORRECT." reads as the word "correct"; use **CORRECTIONS** at a smaller font (or "FIXES" if it can't fit, matching a glossary form).
   - yard board rows L287–290: EVAL TRACK → TEST BENCH, COHORT → LIVE GROUP, PRODUCTION → ALL CUSTOMERS.
   - The lever sign "ROLLBACK → v17" stays (it matches the pin "Rollback lever" and the answer "Back to address-v17").
   - The box's fact "Production runs" becomes "Every customer gets" (§4), so the box and the board say the same thing.

---

## 4. Stage 1 design (`yardStory: HandStory<YardItem>` in the desk)

**Shell.** `TalkHand` (like `floorStory` in night-watch-desk.tsx). `inRoom: true` only for live checks and batches (`custom` returns `RoomChoices` for those fixtures and `undefined` otherwise, so TalkWork falls back to `answers`). Use `arranged(item.id, …)` for answer order on the plain-answer fixtures, so the right answer moves around.

**Plain words and their real terms** (use the left column on screen, the right in the result's skill tag and More details):

| On screen | Real term (shown after) | Room label |
|---|---|---|
| release, the release being tested | release candidate | the train |
| model / prompt / test-set setting | model ID, prompt version, eval-set revision | the cars |
| an exact version, written in | pinned version | the brass plate |
| can change underneath you | unpinned, moving alias | the hollow car |
| isn't this release's version | wrong version pinned (production's prompt in a candidate's config) | the solid car with a red plate |
| the test bench, test results | trials | TEST BENCH sign (small "eval track"), the loco |
| how far results move run to run | run-to-run variability | the runs slate's bars |
| kind of message (routine, a correction, a PO box) | eval slice | the release gate's lamps |
| the release gate | release gate | RELEASE GATE (signal head) |
| the live group (real customers) | canary cohort | LIVE GROUP sign (small "canary cohort") |
| every customer | production | ALL CUSTOMERS sign (small "production") |
| 10-minute check | monitor window | yard board |
| back to address-v17 | rollback | ROLLBACK → v17 |
| batch of 100 messages | — | a wagon |
| which model answers | model routing | the points, OPUS / SONNET sidings |

**Story-level copy.**
- `title`: "The yard"
- `open`: "Open the yard"
- `intro` (above the first item only, 28 words): "A release is three settings: the model, the prompt and the test set. Each goes down the yard in turn: tests, then the gate, then live customers."
- `returning`: built in the desk from the day's new kinds (TalkHand ignores `copy.unlock`). Day 2: "New today: address-v18 is live for a small group, and Simon checks it every 10 minutes." Day 3: "New today: Simon's batches of messages. Each one needs a model to answer it."
- `pack.copy.first` (Priya, rewritten after review so the product is said before anything is judged; 28 words): "Our assistant reads each customer's message and picks the delivery address. address-v18, the newest version of its instructions, passed one notebook demo but still gets corrections wrong." It is the same as briefing line 1 below.
- `watch`: "Watch the yard: the train, the lamps and the letters show where it went."
- `nextLabel`: "Next arrival"
- `next`: "Write the yard rules"
- `readings`: `[{ label: "wrong-address releases", value: n, bad: true }]` when n > 0, plus `{ label: "routing", value: "$x.xx", of: "$y.yy", bad: spend > budget }` once a batch has been answered (budget = $0.63 per batch seen).
- `rightRule` and `hints`: per kind below. `missNote`: default (the pack's concept note, reworded in §4 "Concept notes").

**Briefing** (`guide.hand.talk`, replace the four lines with five, Priya). After review: the first-time learner was never told what the product does, what address-v18 is, or what the kinds of message are, yet every scorecard, check and batch is judged on those kinds. Lines 1 and 2 fix that ("orient before the task"); each line stays under ~30 words.
1. "Our assistant reads each customer's message and picks the delivery address. address-v18, the newest version of its instructions, passed one notebook demo but still gets corrections wrong." (28) → "What's a correction?"
2. "Most messages are routine: 'send it to 4 Elm Street'. A correction fixes an address they already gave: 'sorry, it's flat 4B, not 4A'. Newer test sets add PO boxes too." (31) → "What comes into the yard?"
3. "Every release comes through this yard. It names three settings: the model, the prompt, and the test set we score it on. Thursday's review reruns exactly those." (28) → "And after that?"
4. "Results go to the release gate, which checks each kind of message against 80%. Live, Simon checks a small group of real customers every 10 minutes, and sends batches to a model." (32) → "What does a good day look like?"
5. "Thursday reruns exactly what we tested, no kind of message drops under 80% for real customers, and routing stays inside $6.30." (21) → "Open the yard"
- **Glossary** (with the §8 entries): `routine message` ("A customer message that just gives an address, like 'send it to 4 Elm Street'"), `correction` ("A message that fixes an address the customer already gave, like 'it's 4B, not 4A'"), `PO box` ("A post-office box: mail goes to a numbered box at the post office, not a street address. Its messages read differently, so they are their own kind"). The box headlines render kind names through `Glossed`, so a learner who skipped the briefing can still tap "PO boxes" on a day-1 scorecard for v21, v22 or v23 (`itemFor` can draw them on day 1).

`guide.hand.goal`: "Handle each arrival so that only a release Thursday can rerun exactly, and that holds 80% on every kind of message, reaches customers." `guide.hand.steps`: "Read what Priya or Simon says is about to happen." / "Read the thing in the box: the setting, the results or the check." / "Answer the question. Watch the yard to see where it went." / "Stuck? The hint shows where to look first."

### Kinds: plated-car and loose-car (look alike: one line, one question, one answer set; speaker Priya)
- **Line:** "The test bench is about to run {v} with this {model | prompt | test-set} setting. Thursday's review reruns exactly what it ran." ({v} = "address-v18" style; 21 words.)
- **Box:** kind "{Model | Prompt | Test-set} setting · {v} release"; headline `{reads}` in mono (e.g. `default`, `address@latest`, `address-v17`, `evals/address-cases.jsonl`, `claude-sonnet-5-5`, `address-v18`, `evals/address-cases.jsonl@r12`). Facts: ["Release being tested", "{v}"], ["Every customer gets", "address-v17"]. **More details:** the registry paper ("Registry this week") and the contract paper, plus "File: evals/address-release.json (our eval config)." On a model setting, add: "Every Claude model ID, such as claude-sonnet-5-5, is a fixed snapshot, even without a date. Like Claude Code's default, a name like default means whatever the tool's default is when it runs, and that has changed between releases."
  - The two facts are what make the `production` variant answerable (the setting reads address-v17, the release is v18) without saying so.
- **Question (both kinds):** "What should the bench test {v} with?"
- **Answers (same for both kinds):**
  - `green`: "Test it exactly as written" / "`{reads}` goes to the bench unchanged."
  - `pin`: "Write in this release's exact version" / model: "One model ID that never changes." prompt: "{v}'s own version number." test set: "One fixed revision of the file."
  - `red`: "Hold this release for a day" / "Nobody touches the setting yet."
  - (Labels 5/6/6 words, details 5–6. After review the pin label says "this release's", on every car: on the production variant the setting `address-v17` already is an exact version, so "Write in an exact version" looked not to apply and "Test it as written" looked right to a careful reader. "This release's" is also more precise on the other variants. When pin is right it ties for longest; when green is right it's the shortest. The near-miss for plated cars is pin, a genuine "always pin" habit, sharpest on the dateless model ID.)
- **Hints (both kinds):** 1. "Read the setting against the two facts under it and the registry under More details. Will it mean the same thing on Thursday, and is it this release's?" 2. "A rerun only tests the same thing if each setting names one exact version: a model ID, the release's own prompt version, one test-set revision."
- **Rules after a right move:** plated (model): "claude-sonnet-5-5 is a fixed snapshot even without a date: every Claude model ID is, including the dateless ones from the 4.6 generation on. Thursday reruns the same model." plated (prompt, test set): "It already names one exact version, so Thursday reruns the same thing." loose (default, latest, file): "Pinned to one exact version, so Thursday reruns the same thing." loose (production): "Pinned to this release's own version, so the test measures {v}, not what every customer already gets."
- **Consequences (replace `wrongCar` texts and the two `done` lines):**
  - loose → pin ✓: "The bench now runs `{plate}`. Thursday's rerun tests exactly the same {setting}."
  - loose → green: default: "The bench ran `default`. On Wednesday the notebook's default became claude-haiku-5-5, so Thursday's rerun tested a different model." latest: "The bench ran address@latest. Two merges later it pointed at a newer prompt, so Thursday's rerun tested something else." production: "The bench tested address-v17, the prompt every customer already gets. {v} was never tested, and its scorecard describes v17." file: "The bench used the test file with no revision. Wednesday's revision changed the examples, so Thursday's scores can't be compared."
  - loose → red: "The release waited a day over one setting nobody fixed. It still reads `{reads}`."
  - plated → green ✓: "The bench runs `{plate}` as written. Thursday reruns exactly the same."
  - plated → pin: model: "claude-sonnet-5-5 was already exact: a Claude model ID is a fixed snapshot even without a date. Rewriting it held the release 10 minutes." prompt, test set: "It already named one exact version. Rewriting it held the release 10 minutes for nothing."
  - plated → red: "The release waited a day, but the setting was already exact."
  - Drop the `trials`, `rollback` and points branches from stage 1 (keep them in `wrongCar` for safety; stage 2 can't reach them).

### Kinds: no-spread and spread (look alike; speaker Priya)
- **Line:** "{v}'s test results are back from the bench. Next they go to the release gate, which decides whether {v} ships." (21 words)
- **Box:** kind "Test results · {v}"; headline per variant:
  - spread: "Routine 9 · 9 · 8   Corrections 3 · 6 · 5" (each run, out of 10; PO boxes added where the release has them; v18's corrections widened from 4 · 5 · 5, same 47% mean, see "Data change")
  - notebook: "Routine 9   Corrections 8" (v18's lucky draw: both kinds look as if they pass)
  - exact: "Routine 6   Corrections 1" (v18; the pack derives it as first run − 3)
  - rejected: "Every run refused: 400 invalid_request_error"
  Facts: ["Runs per example", "1" | "3"], ["Marked right when", "it picks the right address" | "its reply matches the expected text word for word"]. For rejected, the facts are ["Runs per example", "3"], ["Also in the request", "temperature: 0"]. **More details:** "10 examples per kind of message, from test set {rev}." Plus the contract paper. For rejected, add: "claude-sonnet-5-5 doesn't take temperature, top_p or top_k."
- **Question (both kinds):** "What should happen to these results?"
- **Answers (same for both kinds):**
  - `green`: "Send them to the gate" / "The gate reads each kind against 80%."
  - `trials`: "Rerun it" / "Three runs, no extra settings, marked on the address."
  - `red`: "Stop {v} at the bench" / "It doesn't ship this week."
  - (Totals 12/11/10 words: the right answer is never strictly longest. After review the trials label is short and the detail does the work. After review the trials detail names the fix for every variant: three runs (notebook), marked on the address (exact text), no extra settings (rejected). The old "Same setup, nothing extra" implied word-for-word marking stays. Results use these words.)
- **Hints (both kinds):** 1. "Check three things: did every run come back, how many runs did each example get, and how was a run marked right?" 2. "Claude's answers vary from run to run, so one good run can be luck. Our contract counts a result once each example has run three times, marked on the address it picked."
- **Rules after a right move:** notebook: "One run can be a lucky draw, so it can't tell a real result from a fluke. Run each example three times." exact: "Mark the address it picked, not the wording, and run each example three times." rejected: "claude-sonnet-5-5 refuses temperature with a 400, like every Claude 4.7 and later model. Leave it out, and measure how far results move instead." spread: "Three runs each, marked on the address: the gate can read it."
- **Consequences (replace `wrongTrial` texts and the two `done` lines):**
  - no-spread → trials ✓: notebook: "Back to the bench: three runs per example. Corrections came back 3 · 6 · 5. The 8 was luck." exact and rejected: "Back to the bench: three runs, no extra settings, marked on the address. Now the results show how far they move." (The follow item, `spreadFor`, then arrives with "Back from the bench" as the box kind prefix, and the room's runs slate shows the three bars.)
  - no-spread → green: notebook: "One run reached the gate, Corrections 8 of 10. It was a fluke: three runs give 3 · 6 · 5, and the review had to start again." exact: "Right addresses worded differently were marked wrong, and one run showed nothing about how results move." rejected: "Every run was refused, so the gate got an empty scorecard and the review slipped a day."
  - no-spread → red: "{v} was stopped on one run, which can't show how it really does. Three runs would have given the review real evidence."
  - spread → green ✓: "The results went to the gate, run by run: {Routine 9 · 9 · 8, Corrections 3 · 6 · 5}."
  - spread → trials: "They already had three runs each. Three more said the same, and the gate waited 20 minutes."
  - spread → red: "{v} was stopped before the gate read its results. It waited a week."
- **Data change:**
  - `noSpread(…, "notebook")` sets `temperature: false` (§2 row 8).
  - **Lucky draw (after review).** Today the notebook's one run is run 3 of three (`runs![2]`), so v18 shows Corrections 5/10. With Priya having just said v18 "still gets corrections wrong", a learner reasonably picks "Stop v18", and the evidence on screen already shows the regression, so the item contradicts its own lesson. Add an optional `notebook?: Partial<Record<Slice, number>>` to `trains` and use it in `noSpread("notebook")` (falling back to `runs![2]`): v18 `{ routine: 9, correction: 8 }`, v19 `{ routine: 9, correction: 8 }`, v16 `{ routine: 8, correction: 8 }`, v21 `{ routine: 9, correction: 8, po_box: 8 }`. The clean trains (v22, v23) keep run 3, which already passes. Now one run looks like a pass and three runs reveal the fall, which is the lesson. (With a true rate near 47%, 8 of 10 is rare, roughly a 4% chance; that is what a fluke is, and the consequence says so.)
  - **Wider spread (after review).** v18's corrections `[4, 5, 5]` → `[3, 6, 5]`: the same 14 of 30 (47%), so every scorecard, gate result and the stage 2/3 numbers are unchanged, but the runs visibly move. The exact-text variant (first run − 3, floored at 1) still shows Corrections 1.

### Kinds: slice-under and all-clear (look alike; speaker Priya)
- **Line:** "{v}'s scorecard just reached the release gate. Every customer still gets address-v17 today." (13 words; the replacement is said once, in the green answer's detail, not three times.)
- **Box:** kind "Scorecard · {v} · test set {rev}"; headline "Routine 87%   Corrections 47%" (and "PO boxes 67%" where present); facts: ["Average of the kinds", "{avg}"], ["Measured", "3 runs on 10 examples of each kind"]. **More details:** each kind's runs ("Routine 9 · 9 · 8 of 10, Corrections 3 · 6 · 5 of 10 …"), and the contract paper. (The average fact stays: it is the trap, and at 81% for v21 it tempts.)
- **Question (both kinds):** "Should {v} go to every customer?"
- **Answers:**
  - `green`: "Yes, open the gate" / "{v} replaces address-v17 for everyone."
  - `red`: "No, keep address-v17" / "{v} doesn't reach any customer."
  - `trials`: "Not yet: test it again" / "Three more runs before deciding."
  - (Labels 4/4/5, details 5/5/5. After review the green detail is neutral. The old "Most messages are routine, and routine passes" was the right answer on every all-clear item, so half the time the learner was scored right for picking the very misconception the mission breaks. The average-or-routine misconception now lives only in the slice-under → green consequence.)
- **Hints (both kinds):** 1. "Read each kind of message on its own, not the average." 2. "The contract is 80% on every kind of message. One kind under it keeps the release out; every kind over it lets it go."
- **Rules after a right move:** slice-under: "One kind under 80% keeps the release out, whatever the average says." all-clear: "Every kind at 80% or more meets the contract, even the one that's close."
- **Consequences (replace `wrongScore` and `done`):**
  - slice-under → red ✓: "The gate stayed shut: {Kind} scored {pct}. Production stays on address-v17."
  - slice-under → green (stake): "{v} went to every customer. Routine looked fine, but {Kind} sat at {pct}: customers who sent {a correction | a PO box} got wrong addresses."
  - slice-under → trials: "Three more runs said the same, {Kind} at {pct}, and the decision waited 20 minutes."
  - all-clear → green ✓: "Every kind cleared 80% ({Routine 90% · Corrections 83% · PO boxes 87%}), so {v} went to every customer."
  - all-clear → red: "The gate stayed shut although every kind cleared 80% (lowest: {Kind} {pct}). The fix waited a week."
  - all-clear → trials: "Every kind had already cleared 80% over three runs. Three more ran for nothing."

### Kinds: window-breach and window-steady (look alike; speaker Simon; RoomChoices)
- **Line:** "The {at} check on {v}'s live group just closed. Those are real customers getting {v}'s answers right now." (18 words) The restored follow item has its own line and answers (below).
- **Box:** kind "10-minute check · live group on {v}"; headline e.g. at 09:30 "Routine 90%   Corrections 47%" (`cohorts["address-v18"]` index 3; overall 86%); facts: ["Overall, weighted by traffic", "{overall}"], ["Last version that passed the gate", "address-v17"]. **More details:** "The live group (a canary cohort) is about a tenth of customers. Corrections are a tenth of its traffic, so overall barely moves when they drop." Plus the contract paper.
- **Question (both kinds):** "What should happen to the live group?"
- **Answers (`RoomChoices`; same for both kinds):**
  - `green`: "Keep it on {v}" / "No change until the next check." (no place)
  - `rollback`: "Back to address-v17" / "It switches within this check." / place "Rollback lever", `railyardPoint("lever")`, up, lift 48
  - `red`: "Close the release gate" / "{v} goes no further than this group." / place "Release gate", `railyardPoint("signal", 2.2)`, up, lift 36
  - (Totals 10/8/11 words: the right answer is never strictly longest. After review the green detail is neutral. The old "Overall is still above 80%" was the right answer's reason on every steady window, so the learner was scored right for judging by overall. That misconception now lives only in the breach → green consequence. The red answer's place is the lesson: the marker sits on the other track.)
  - Flag: "Live group" at `railyardPoint("cohort")`.
- **Hints (both kinds):** 1. "Look at each kind of message in this check, not the overall number. Then look at where each answer acts in the yard." 2. "When any kind drops under 80% live, the group goes back to the last version that passed the gate, inside the 10 minutes."
- **Rules after a right move:** breach: "A live kind under 80% sends the group back to address-v17 now. The gate only guards what hasn't shipped yet." steady: "Every kind is at 80% or more, so the group keeps running."
- **Consequences (replace `wrongWindow` and `done`):**
  - breach → rollback ✓: "At {at} the group went back to address-v17. {Kind} recovers in the next check." (follow: `restored`)
  - breach → green (stake): "The group stayed on {v}. Overall still read {overall}, but {Kind} sat at {pct} from {at}, and those customers got wrong addresses."
  - breach → red (stake): "The gate closed, but it only guards what hasn't shipped. The live group stayed on {v}, {Kind} at {pct}."
  - steady → green ✓: "Every kind held above 80% at {at} ({scores}). The group keeps running."
  - steady → rollback: "A healthy group went back to address-v17 at {at}. Every kind was above 80% (lowest {pct})."
  - steady → red: "The gate closed over a healthy check. The {v} rollout stopped for a day."

**The restored check** (the follow item after a right rollback; after review it gets answers of its own). Today it reuses the window answers with {v} = address-v17, which gives "Keep it on address-v17", "Back to address-v17" (it is already there) and "Close the release gate: address-v17 goes no further", two nonsense answers. TalkHand has no answer-less result beat (a follow item is always answered, `talk-hand.tsx` L133–141), so give it three answers about this item.
- **Data:** `restored()` keeps the candidate's name: add `was: cohort` to its `window` (today it sets `cohort: lastGood` and loses it), so copy can say {was} = address-v18.
- **Line (Simon):** "The {at} check just closed. The live group is back on address-v17, and corrections are at 86% again." (19 words)
- **Box:** kind "10-minute check · live group on address-v17"; headline "Routine 91%   Corrections 86%"; facts ["Overall, weighted by traffic", "90%"], ["Before the switch", "{was}"].
- **Question:** "What should happen to the live group now?"
- **Answers** (`RoomChoices`, same places):
  - `green` ✓: "Keep it on address-v17" / "No change until the next check." (no place; 4+6)
  - `red`: "Put it back on {was}" / "Its routine messages never dropped." / place "Rollback lever" (the same lever, thrown back; 5+5)
  - `trials`: "Check it again first" / "A second look before relaxing." (no place; 4+5)
  - The two wrong answers are real habits: "it was a blip, routine was fine" and "keep checking before trusting the recovery". (`rollback` is deliberately not offered: `routeFromYard` gives `rollback` on this window under the `min-0.9` rule, so its pack meaning must stay "switch to address-v17", and an address@latest answer would need a new route.)
- **Rule after the right move:** "The group stays on the last version that passed the gate until a new release passes it."
- **Consequences** (new `wrongWindow` branches when `item.window.was` is set): red (stake): "The group went back on {was} at {at}. Corrections fell to 45% again, and those customers got wrong addresses." trials: "A second look said the same: 86% on corrections. Simon lost 10 minutes he needed for the batches." `done`: "The group stays on address-v17. {was} waits for a fix and a new pass at the gate." Yard rules never produce `red` or `trials` on a window (`routeFromYard`, `lib/missions/release-yard.ts` L123–131), so the new stake touches stage 1 only; the stage 2/3 numbers in §5 and §6 are unchanged.

### Kinds: flagged and routine (look alike; speaker Simon; RoomChoices)
- **Line:** "Batch {n} is waiting: a hundred customer messages. Whichever model you pick answers all of them now." (17 words)
- **Box:** kind "Batch {n} · 100 messages"; headline "Flagged as corrections" | "Not flagged: routine"; facts: ["Length", "about {chars} characters each"], ["Simon's trial, on {corrections | routine messages}", "Sonnet {52 | 92}% right · Opus {90 | 94}%"]. **More details:** Simon's trial paper (with the token note, §2 row 17, the sonnet-max line below, and a Haiku line: "Haiku 5.5, the cheapest model, was tried first: routine 74%, under the bar, so it isn't in the routing."), "The matching rule's flag catches 96 of 100 corrections and 9 routine messages." (The Haiku line closes the gap an exam-savvy learner sees: the docs' efficiency-first path starts with Haiku, §2 row 31. The 74% is Simon's fictional trial.)
- **Question (both kinds):** "Which model should answer this batch?"
- **Answers (`RoomChoices`):**
  - `opus`: "Opus, the larger model" / "$1.08 for the batch." / place "Opus siding", `railyardPoint("opus")`, up, lift 40
  - `sonnet`: "Sonnet, the standard model" / "$0.54 for the batch." / place "Sonnet siding", `railyardPoint("sonnet")`, down, lift 40
  - `sonnet-max` (**recommended new route**): "Sonnet, thinking harder" / "Same siding, max effort: $0.81." / **no place**. After review: `RoomChoices` draws one label per choice that has a place (`room-answers.tsx` L104–107), so two choices placed on the Sonnet siding would stack two labels at one point, and the kit has no "light either" behaviour. It is a setting on the same siding, not a new place, so the detail says so in words. (A de-duplication by `place.name` in RoomChoices would also work, but it's a kit change this mission doesn't need.)
  - Flag: "Batch {n}" at `railyardPoint("messages")`.
  - New trial data (add to `routingTrial` and the trial paper): "Sonnet at max effort: routine 93%, corrections 63%, $0.0081 a message." Route cost `sonnet-max: 81` cents per batch.
  - If `sonnet-max` is deferred, ship the two answers. The decision is still real: the cheapest model that clears the bar, with length as the distractor fact.
- **Hints (both kinds):** 1. "Compare each model's score on this kind of message with the 80% bar, then the price." 2. "Use the cheapest model that meets the bar on this kind of message. The flag is the signal Simon tested; length isn't."
- **Rules after a right move:** flagged: "Only Opus clears 80% on corrections, and the flag finds them." routine: "Sonnet is the cheapest model in Simon's trial that clears 80% on routine messages, long or short."
- **Consequences (replace `wrongWagon` and `done`):**
  - flagged → opus ✓: "100 flagged corrections went to Opus: about 90 right, for $1.08."
  - flagged → sonnet (stake): "100 corrections went to Sonnet: about 52 right. Nearly half those customers got the wrong address."
  - flagged → sonnet-max (stake): "Sonnet at max effort got about 63 of 100 corrections right, for $0.81. Higher effort helped, but not enough to clear 80%."
  - routine → sonnet ✓: "100 routine messages went to Sonnet: about 92 right, for $0.54."
  - routine → opus: "100 routine messages went to Opus: 94 right instead of 92, for $1.08 instead of $0.54."
  - routine → sonnet-max: "93 right instead of 92, for $0.81 instead of $0.54. Sonnet's default effort already met the bar; the docs say to raise it only where evals show a gain that matters."

### Concept notes (the "why" shown after a miss; reword to the answers' words)
- plated-car: "It already names one exact version, so Thursday's rerun gets the same setup. Test it as written."
- loose-car: "`default` and `@latest` follow whatever is newest, a file with no revision changes when it's edited, and production's prompt isn't this release. Write in one model ID, the release's own prompt version and one test-set revision."
- no-spread: "Claude's answers vary from run to run, so one good run can be luck, and a word-for-word check fails right answers worded differently. claude-sonnet-5-5 also refuses temperature with a 400. Rerun: three runs, no extra settings, marked on the address."
- spread: "Three runs per example show how far results move. That's what the gate needs. Send them on."
- slice-under: "The contract is 80% on every kind of message. Routine can look fine while corrections fall to 47%, and an average hides it. One kind under 80% keeps the release out."
- all-clear: "Every kind at 80% or more meets the contract. Holding it anyway, or raising the bar to 85%, blocks a good release."
- window-breach: "When any live kind drops under 80%, the group goes back to address-v17, the last version that passed the gate. Overall barely moves when a small kind drops, and the gate only guards what hasn't shipped."
- window-steady: "Every kind at 80% or more: the group keeps running. Switching back over a healthy check costs a release for nothing."
- flagged (Simon): "In my trial, corrections came out 52% right on Sonnet, 63% at max effort, and 90% on Opus. The docs say to raise effort only where evals show a gain; mine shows one, just not enough. The flag is the signal I tested, so flagged batches go to Opus."
- routine (Simon): "Routine messages are 92% right on Sonnet for $0.54 a batch. Haiku missed the bar; Opus adds two points at twice the price. Length isn't the signal: long routine messages do fine on Sonnet."
- `examTerm` (unchanged except): window-breach "Rollback to the last version that passed (Dec guide 5.2)"; window-steady "A rollback rule that matches the contract (Dec guide 5.2)"; no-spread "Repeated trials for run-to-run variation"; flagged and routine "The cheapest tier that clears the bar (Dec guide 5.2; cost, 5.3)" (Dec 5.3 "Diagnose and optimize cost" as the secondary home, per the review).

### Word count, worst case per screen (target under ~110)
- Car, loose (default): line 21 + box kind 4 + headline 1 + facts 9 + "More details" 2 + question 7 + answers 3 × (4–5 + 5–7) ≈ 36 + hint button 2 → **≈ 82**.
- Test results (spread): 21 + 3 + 12 + 14 + 2 + 5 + 33 + 2 → **≈ 92** (rechecked after the review's answer changes).
- Restored check: 19 + 7 + 4 + 8 + 2 + 8 + 29 + place tag 2 + 2 → **≈ 81**.
- Scorecard (v21): 18 + 6 + 6 + 13 + 2 + 7 + 31 + 2 → **≈ 85**.
- Live check: 18 + 7 + 4 + 12 + 2 + 7 + 26 + place tags 4 + 2 → **≈ 82**.
- Batch with three answers: 17 + 4 + 3 + 14 + 2 + 6 + 27 + place tags 6 + 2 → **≈ 81**.
- Result screens: result ≤ 30 + rule ≤ 20 + skill tag ≈ 10 + Continue → **≤ 65**.

---

## 5. Stage 2 design (`TalkPlan`, five settings, opening on the old yard)

`words`: `{ run: "Run a normal Tuesday on these rules", rerun: "Run Tuesday again", next: "Go to release day", skip: "Show the whole day", today: "The old yard", room: "In the yard", change: "Change the yard rules" }`. Person: Priya for settings 1–3, Simon for 4–5. TalkPlan takes one `person`, so use Priya and put Simon's name in his lines ("Simon: …"); a per-setting person is a nice-to-have, not needed. `onView` turns the camera to the setting's fixture (`focus` override: coupling, trials, signal, lever, points).

The intro (`rules.intro` / `guide.setup.talk`), Priya: "On release day nobody works the yard by hand. These five rules decide where every arrival goes. They start as the old yard ran them." → "Show me the rules".

**Config lines must stay** (mission-map: "Keep the config lines in stage 2"). `PlanSetting.options` has no code field. The smallest shared change: add `code?: string` to the option type in `plan-layouts.tsx` (L32) and render `{code && <code className={css.optionCode}>{code}</code>}` under the detail (L205). Desk-local alternative: `custom` with a radiogroup copied from TalkPlan's, but that loses the "The old yard" marker. Prefer the shared field.

### 1. "Exact versions" (pinned configuration · the couplings)
- **Line:** "Last week the bench ran whatever each setting said. Wednesday's changes meant Thursday's rerun tested something else."
- **Question:** "Which settings get an exact version before the bench runs?"
- **Skill:** 2.6 / Dec 2.3.
- **Options:**
  - `as-read` (old yard): "Run every setting as written" / "default, @latest and the bare file go as they are"
  - `prompt-only`: "Pin the prompt only" / "The model and the test set go as written"
  - `exact`: "Pin each loose setting to this release's version" / "model ID, prompt version, one test-set revision; exact ones stay" (after review: "can change" didn't cover production's prompt in a v18 config, which is exact but not this release's)
  - `replate-all`: "Rewrite every setting, every time" / "Even ones that already name an exact version"
- **Hint:** "Think of `default` on the model setting. What did Thursday's rerun test?"
- **Blame (`because`):** as-read: "Your rule ran `{reads}` as written." prompt-only: "Your rule pinned only the prompt; this was the {model | test-set} setting." replate-all: "Your rule rewrote a setting that was already exact."

### 2. "How results are measured" (repeated trials · the trial track)
- **Line:** "The notebook ran each example once. Claude's answers vary from run to run, so one run can't tell a drop from a fluke."
- **Question:** "When does a test result count?"
- **Skill:** 5.1 / Dec 5.1.
- **Options (fact-corrected):**
  - `one` (old yard): "One run per example" / "the notebook's setup" / code `"trials": 1`
  - `exact-text`: "One run, marked word for word" / "a reply passes only if it matches the expected text" / code `"trials": 1, "match": "exact"`
  - `three`: "Three runs, marked on the address" / "results without that go back; results with it go on" / code `"trials": 3`
  - `rerun-all`: "Three runs, then three more on everything" / "even results that already show their spread" / code `"trials": 3, "repeat": 2`
- **Hint:** "Remember the result with one run per example. Could anyone tell whether its score was real?"
- **Blame:** one or exact-text: "Your rule sent on a result with one run per example." rerun-all: "Your rule reran results that already had three runs."

### 3. "The release gate" (slice-level gate · the signal)
- **Line:** "The contract says 80% on every kind of message. The gate is where that becomes a rule."
- **Question:** "What must a scorecard show before the gate opens?"
- **Skill:** 2.2 / Dec 4.1.
- **Options (keep the code lines):** `routine-0.4` (old yard) "Routine at 40% or more"; `every-0.6` "Every kind at 60% or more"; `average-0.8` "The average of the kinds at 80%"; `every-0.8` "Every kind at 80% or more"; `every-0.85` "Every kind at 85% or more". Details as today, with "slice" replaced by "kind".
- **Hint:** "Picture a scorecard where routine looks fine and one smaller kind is far under. Which rule stops it, and which lets it through?"
- **Blame:** routine-0.4, every-0.6, average-0.8: "Your gate let {v} through with {Kind} at {pct}." every-0.85: "Your gate held {v} with every kind over 80% (lowest {pct})."
- **Must keep: the transfer trap.** On the normal Tuesday, `every-0.6` and `average-0.8` get every arrival right, because v18 (corrections 47%, average 67%) fails all of them and v23 passes all of them. Release day's v21 (PO boxes 67%, average 81%) is the first card that separates them. Don't "fix" this by adding v21 to Tuesday. Instead, have the clean-Tuesday line say nothing that implies the gate is proven (copy below).

### 4. "Switching back" (rollback trigger · the rollback lever)
One setting, one choice, on one page (after review: an earlier draft put two `Choices` on this page, a trigger and a target, which broke "one setting per page", and its "Switch to" detail "the last version that passed the gate" quoted the contract word for word). `yardRules.rollback` already holds the six combinations as single options, so no `Fields` page and no id mapping are needed.
- **Line (Simon):** "Simon: every 10 minutes the live group gets a check. This rule decides when it switches back, and to which prompt." (`PlanSetting.line`; there is no separate note slot, so the neutral fact goes in the `min-v17`/`overall-v17`/`min-0.9` detail below.)
- **Question:** "When does the live group switch back, and to what?"
- **Skill:** 2.2 / Dec 4.1 (Dec 5.2 in the note).
- **Options** (existing ids and code lines; plain labels, no details, so six options fit):
  - `overall-latest` (old yard): "Overall under 80% → the newest prompt" / code `overall.accuracy < 0.8 → address@latest`
  - `overall-v17`: "Overall under 80% → address-v17" / code `overall.accuracy < 0.8 → address-v17`
  - `min-latest`: "Any kind under 80% → the newest prompt" / code `min(slices[].accuracy) < 0.8 → address@latest`
  - `min-v17`: "Any kind under 80% → address-v17" / code `min(slices[].accuracy) < 0.8 → address-v17`
  - `min-0.9`: "Any kind under 90% → address-v17" / code `min(slices[].accuracy) < 0.9 → address-v17`
  - `patch`: "Never switch: fix the prompt live" / no code
  - `PlanSetting.options` needs a `detail` string: use "" where none is wanted, and for the three address-v17 options the neutral "what every customer got before this release" (not "the last version that passed the gate", which quotes the contract).
- **Sample** (until window-breach has been met by hand): `rules.kinds` sample `monitor("address-v18", 3, false)` rendered as the stage 1 box (Speaker line omitted).
- **Hint:** "In the check where corrections fell to 47%, what was overall? And which prompt is 'the newest' while v18 is live?"
- **Blame:** overall-*: "Your rule watched overall ({overall}) while {Kind} was at {pct}." *-latest: "Your rule switched to the newest prompt, address@latest, which is {v} itself." min-0.9: "Your rule switched back a healthy group (lowest {pct})." patch: "Your rule left the group on {v} while someone patched it."

### 5. "Which model answers" (model routing · the routing points)
- **Line (Simon):** "Simon: today every message goes to Opus, and the day runs over budget. Sonnet costs half as much."
- **Question:** "Which messages go to Opus, and which to Sonnet?"
- **Skill:** 5.3 / Dec 5.2.
- **Options (codes as today):** `all-opus` (old yard) "Every message to Opus"; `long` "Long messages to Opus, the rest to Sonnet"; `flagged` "Flagged corrections to Opus, the rest to Sonnet"; `all-sonnet` "Every message to Sonnet"; with `sonnet-max`, add `all-sonnet-max` "Every message to Sonnet at max effort" / code `{ "when": "true", "model": "claude-sonnet-5-5", "effort": "max" }`. (The routing file is the team's own format; `effort` maps to `output_config.effort` in the request it builds. Say that in the detail.)
- **Sample** (until a batch has been met): `wagon(1, true, 300)`.
- **Hint:** "A flagged batch of corrections and a long routine batch: which model clears 80% on each, and what does each cost?"
- **Blame:** all-opus: "Your routing sent routine messages to Opus at twice the price." long: "Your routing sent a short batch of corrections to Sonnet." all-sonnet / all-sonnet-max: "Your routing sent flagged corrections to Sonnet."

**Blame setting per failed step.** `groupIssues(steps, ["couplings", "trials", "signal", "rollback", "points"], (step) => ({ setting: ruleOfFixture[fixtureOf(last.item)], because: becauseOf(rule, option, item) }))`, where `ruleOfFixture = { coupling: "couplings", trials: "trials", signal: "signal", switch: "rollback", points: "points" }`.

**Run copy.** Running: "The yard is running on your rules. Watch each release move down the tracks." Done with misses: "A normal Tuesday: {right} of {total} handled right. Each miss names the rule that sent it." Clean: "Every arrival went the right way today. Release day brings two releases back on a new test set, two live groups and ten batches." Run lines: wrong-address releases (bad) and routing spend against $0.63 per batch seen.

**Numbers (from `playYard`).** Sound yard on Tuesday: 10 of 10. Old yard on Tuesday: 4 of 10 (both versions settings, the notebook result, routine batch 1, the 09:30 check, v18's scorecard), 2 wrong-address releases. Single changes on Tuesday: every one fails at least one arrival except `signal: every-0.6` and `signal: average-0.8` (the trap above).

---

## 6. Stage 3 design (`TalkDay`, release day)

**Premise copy** (replaces `day.brief` and `guide.bigDay.talk[0]`), Simon, two lines (after review: "r13" was never explained, and a careful learner would ask how releases that "passed yesterday's gate" arrive with loose settings):
1. (30 words) "Release day. address-v21 and v22 passed yesterday's gate on test set revision 13, r13, using the old notebook setup, and went live for small groups. r13 had no PO boxes." → "What changed?"
2. (31 words) "Today's r14 adds PO-box messages, mail to a post-office box, taken from complaints. So both releases come back through the yard. 31 arrivals, $6.30 for routing, 40 minutes of our time." → "Show me the rules"
(The old notebook setup is why their cars arrive loose: `default`, `@latest`, no file revision. The first line says it, so nothing looks impossible.)

**Before** (`before`): goals from `goalLabels`; plan rows "Exact versions", "How results are measured", "The release gate", "Switching back", "Which model answers", each with its option label.
- `words`: `{ running: "The yard runs on your rules. Nobody touches a control.", skip: "Skip to the evening", again: "Run release day again", goals: "To hold the day", plan: "Your yard rules", change: "Change the yard rules", guess: "Before it runs: which will your rules come closest to?", guessNote: "A guess, not a score. Picking one opens the yard." }`
- **Guesses:** `limitGuesses(limits, "Priya and Simon's time", [{ id: "stake", label: "Wrong addresses", detail: "A release or a live group sends customers wrong addresses" }])`, which gives "Priya and Simon's time · 40 minutes of follow-up", "The budget · $6.30 for the day" and "Wrong addresses". `closestLimit(result, limits, staff, [{ id: "stake", share: result.stake ? 2 : 0, text: result.stake ? `${result.stake} releases sent wrong addresses.` : "" }])`. On the sound yard the budget comes closest ($5.94 of $6.30, 94%; time 29 of 40, 73%).

**Running line** (`latest`): "{label}: {result text}", e.g. "14:40 · v21 live group: At 14:40 the group went back to address-v17. PO boxes recover in the next check." Run lines: `dayLines(done, limits, "Priya and Simon's time", "wrong-address releases")`.

**Headline against the old yard** (held, `old.stake > 0`): "The old yard let 2 releases send wrong addresses and spent $10.80 of $6.30. Yours sent none, for $5.94." Fallback when held otherwise: "Your yard held release day."
**Old line:** "The old yard on the same day: {old.served − old.correct} of 31 handled wrong, {old.stake} wrong-address releases, {old.staffMinutes} minutes of Priya and Simon's time, {formatCents(old.spendCents)} on routing." With today's data: 15 wrong, 2, 150 minutes, $10.80.
**Ending copy** (`day.held`): "Both releases got the call they deserved, every kind of message held live, and routing came in under $6.30. These are the yard's rules now." `day.missed`: "Not yet. Each miss below names the rule that sent it the wrong way."
**Issues:** the same `groupIssues` blame as stage 2.

**Numbers (from `playYard`).** Sound yard: 31/31, 0 wrong-address releases, 29 min, $5.94, held. Old yard: 16/31, 2 (v21 at the cohort, v21 into production), 150 min, $10.80. Every single change fails release day. The ones Tuesday doesn't catch: `every-0.6` and `average-0.8` (1 wrong, 1 wrong-address release, v21 into production); `rollback: min-0.9` (11 wrong, 304 min); `points: long` (4 wrong, 1 wrong-address release, $7.02).

---

## 7. Exam bridge

### Audit (pack L437–558)

10 items, one per kind, except all-clear and spread (1 each) and routine (2). `proofPerDay` is unset, so 2 a day.

| Item | Obj. | Stem words | Option words | Key | Key longest? | Docs check |
|---|---|---|---|---|---|---|
| q-replay | 2.6 | 66 | 21/19/19/19 | d | no | Correct (§2 row 22) |
| q-thursday | 2.6 | 60 | 5/5/15/5 | b | no | Correct, but options are bare config, and c (the only prose) stands out |
| q-variance | 5.1 | 68 | 25/19/22/20 | b | no | Correct; d's "calibrated" rationale unverified (row 20) |
| q-temperature | 5.1 | 56 | 11/15/17/15 | b | no | Correct (rows 7, 11); stem short |
| q-cutover | 2.2 | 65 | 21/24/24/21 | d | no | Correct (engineering practice) |
| q-floor | 2.2 | 62 | 13/13/11/14 | d | **strictly** | Correct; options are bare config |
| q-rollback | 2.2 | 75 | 5/5/5/17 | a | no | Correct; three 5-word code options and one prose option |
| q-portal | 5.3 | 64 | 18/19/19/18 | b | tied | Correct |
| q-transit | 5.3 | 68 | 24/23/24/21 | c | tied | Correct; b's rationale (row 20) |
| q-length | 5.3 | 76 | 13/10/7/11 | c | no | Correct arithmetic (rows 27–28) |

Median stem **65.5** words (target 55–85: inside). Mean option **15.8** words (target 18–28: short). Key longest: strictly 1 of 10, tied 2. Keys a:1, b:4, c:2, d:3. Concept is right on every item; the defects are length and shape.

### Rewrite (counted by script, recounted after review; median stem 70, mean option ≈ 20.8, key strictly longest 0 of 11, keys a:3 b:2 c:4 d:2 with q-coverage)

Explanations and per-option rationales stay in the pack's form; new rationales are given where an option changed.

**q-thursday** (2.6, key **c**; stem 62; options 16/20/15/20)
> On Monday a team evaluated candidate prompt address-v18 from a notebook whose config read `"model": "default"`, `"prompt": "address@latest"` and `"eval": "evals/address-cases.jsonl"`. The registry shows the notebook default changes to claude-haiku-5-5 on Wednesday, address@latest moves on every merge, and the eval file gets a new revision on Wednesday. Thursday's release review must rerun exactly Monday's setup. Which config should Monday's run have recorded?
- a. `claude-sonnet-5-5`, `address-v17` and `address-cases.jsonl@r12`, so every part names a fixed version that production already runs today. *(Everything is pinned, but to production's prompt: the candidate is never tested.)*
- b. `default`, `address@latest` and the eval file as written, with the rerun moved to Tuesday so that nothing has changed yet. *(It depends on timing, not on the config; any later rerun or rollback still drifts.)*
- c. `claude-sonnet-5-5`, `address-v18` and `address-cases.jsonl@r12`: one model ID, the candidate's prompt version and one eval-set revision. *(Every part is a fixed version of the candidate's setup, so Thursday reruns it exactly.)*
- d. `claude-sonnet-5-5` with `address@latest` and the eval file as written, since only the model changes on a fixed date this week. *(@latest moves on every merge and the file changes Wednesday, so Thursday tests a different prompt and examples.)*

**q-rollback** (2.2, key **b**; stem 73; options 19/20/19/22)
> Prompt address-v18 serves a small live cohort. A monitor reports traffic-weighted overall accuracy and each slice's accuracy every 10 minutes. At 09:30 corrections, a tenth of traffic, fell from 84% to 47% while overall stayed at 86%. The current rule is `overall.accuracy < 0.8 → address@latest`, and address@latest currently resolves to address-v18. The contract says the cohort returns to the last version that passed the gate within 10 minutes. Which rule meets it?
- a. `overall.accuracy < 0.8 → address-v17`, keeping the traffic-weighted trigger but pointing the switch at the last version that passed. *(The target is right, but overall stayed at 86%, so it never fires.)*
- b. `min(slices[].accuracy) < 0.8 → address-v17`, firing on the lowest slice and returning the cohort to the last version that passed. *(It fires at 09:30 and lands on a version that passed the gate.)*
- c. `min(slices[].accuracy) < 0.8 → address@latest`, firing on the lowest slice and sending the cohort to the newest published prompt. *(It fires, but address@latest is v18: the cohort switches to itself.)*
- d. No automatic rule; page the on-call engineer to patch the cohort's prompt in place as soon as customer complaints start to arrive. *(A live patch is an untested change, and complaints arrive long after 10 minutes.)*

**q-floor** (2.2, key **a**; stem 74; options 19/23/21/24). After review the stem states the contract in business terms, so the learner has to translate it into a gate, and key a no longer echoes the stem ("the contract's bar on each slice" is cut, as is c's "the contract's own figure").
> The release contract for an address assistant says no kind of customer message may fall below 80% right. Over three runs, candidate address-v22 scored routine 90%, corrections 83% and PO boxes 87%. The previous candidate, address-v21, scored routine 93%, corrections 83% and PO boxes 67%, an 81% average. One engineer wants the gate at 0.85 for safety; another wants 0.6 because PO boxes are a small slice. Which gate should the release eval use?
- a. Every slice at 0.8 or more, which blocks address-v21 on PO boxes and promotes address-v22 with corrections at 83%.
- b. Every slice at 0.85 or more, a margin over the contract, so a candidate has to beat the bar on corrections before promotion. *(It blocks v22 at 83%, though v22 meets the contract.)*
- c. The average of the slices at 0.8 or more, which applies the 80% figure to one number for the whole scorecard. *(v21 averages 81% and passes with PO boxes at 67%.)*
- d. Every slice at 0.6 or more, so that a small slice like PO boxes can't hold back an otherwise strong release on its own. *(It promotes v21 with PO boxes under the contract's bar.)*

**q-temperature** (5.1, key **d**; stem 65; options 20/20/23/19)
> A release eval for claude-sonnet-5-5 sends `"temperature": 0` and runs each example once, because the author wants "the same input to give the same answer every time." Every request comes back with a 400 `invalid_request_error`, so the gate reports no scores. The release contract says a result counts only after its run-to-run variability has been observed on the pinned setup. What should the eval change?
- a. Replace temperature with `"top_p": 0` so sampling stays as narrow as possible while the run keeps one request per example. *(claude-sonnet-5-5 refuses top_p too; the run is refused again.)*
- b. Remove temperature, keep one run per example, and pass a reply only when its text matches the expected reply exactly. *(Exact wording fails right answers phrased differently, and one run shows no spread.)*
- c. Pin the API version to the older one, which accepts temperature 0, so the same input returns the same output on each run. *(Claude 4.7 and later accept only default sampling on any API version, and temperature 0 was never fully deterministic.)*
- d. Remove temperature, run every example three times on the pinned setup, and report each slice's spread beside its accuracy.
- Explanation (replace "current models don't take temperature, top_p or top_k" with): "claude-sonnet-5-5, like every Claude 4.7 and later model, doesn't take temperature, top_p or top_k, and on API version 2026-10-21 no model does. Even where temperature 0 was accepted, the docs say results are not fully deterministic."

**q-length** (5.3, key **b**; stem 73; options 20/21/21/23)
> A day brings about 1,000 address messages, 900 routine and 100 corrections, on a $6.30 budget. Sonnet costs $0.0054 a message and gets routine 92% and corrections 52% right; Opus costs $0.0108 and gets 94% and 90%. Messages over 600 characters are 29% of routine and 35% of corrections. The validated `flagged_correction` flag catches 96 of 100 corrections and 9 routine messages. Which routing meets an 80% bar on both slices within budget?
- a. Messages over 600 characters to Opus and the rest to Sonnet, since long messages carry more detail to resolve correctly. *(65% of corrections are short and stay on Sonnet at 52%.)*
- b. Flagged corrections to Opus and everything else to Sonnet, which keeps corrections near 88% and routine near 92% for about $5.97.
- c. Every message to Opus, the most accurate model on both slices, and the budget raised to cover the difference in price. *(It costs $10.80 against a fixed $6.30.)*
- d. Every message to Sonnet, with a retry on Opus for any correction that a customer later reports as sent to a wrong address. *(Corrections stay at 52%, and the wrong address has already gone out.)*

**q-replay** (2.6, key **a**; stem 70; options 21/22/19/18)
> An instructor reports that release run R-0915 of a training-portal assistant gave a wrong prerequisite answer that the current version does not reproduce. Since then the team has changed the target of the model alias it uses, edited the system prompt twice, updated a tool schema and reindexed the course documents. They need to rerun the exact R-0915 configuration on the same input. What should the release record have captured?
- a. The resolved model ID, the prompt version, the tool schema version, the index version and the ID of the input fixture.
- b. The model alias the run used, such as the team's own `portal-model`, together with the best response time measured for that release. *(The team has since repointed its alias, and response time doesn't rebuild the run.)* (After review: `sonnet` is a Claude Code alias, not a Claude API model name, so it doesn't belong in an API app's release record; §2 row 22.)
- c. The release date and a short description of the prompt's topic, written by the engineer who deployed that release.
- d. The reviewer's note from the release review, summarizing in prose everything that changed since the previous version shipped.

**q-variance** (5.1, key **c**; stem 63; options 22/22/20/24)
> A support-ticket classifier on claude-sonnet-5-5 labels identical input differently across runs: on 8 of 50 labeled tickets, five repeated runs produce two or more distinct labels. The release gate checks one ticket once. The team lowered `output_config.effort` from high to low to cut latency, and p95 dropped from 6.1 s to 2.4 s. Which evaluation gives trustworthy evidence for releasing the effort change?
- a. Rerun the gate's ticket five times at low effort and accept the change when its most frequent label matches the expected label.
- b. Compare low and high effort once each over the full labeled set, and gate the release on overall accuracy and median latency.
- c. Run both effort levels over the labeled set with repeated trials per ticket, comparing accuracy, agreement between runs and p95.
- d. Keep low effort, add a confidence field to the output, and send any ticket under 0.7 confidence to a second run at high effort. *(Nobody has checked that confidence against labels, and it adds a call before low effort is measured.)*

**q-cutover** (2.2, key **c**; stem 65; options 21/22/21/21): stem unchanged; options reordered and evened:
- a. Pin the model in configuration, and roll the whole application back whenever complaint volume crosses a threshold agreed with carrier support.
- b. Keep prompts in the bundle, and release each new version to 5% of carriers first, comparing complaint counts before a wider rollout.
- c. Store prompts as versioned configuration chosen by a runtime flag, and gate promotion on address corrections as well as overall score.
- d. Raise the golden-set threshold from 90% to 93%, so a candidate must beat the current aggregate score clearly before it deploys.

**q-portal** (5.3, key **d**; stem 73; options 22/20/23/21): add "and need at least 90%" after "12% of traffic", and "on the labeled set" after "95% recall". Options:
- a. Keep every request on the small model, since overall accuracy is above 95%, and stop reporting override accuracy as its own slice.
- b. Alternate requests between the two models by enrollment record number, so that each model handles about half of the traffic.
- c. Move every request to the larger model after a demo in which it handled one difficult override request correctly on the first try.
- d. Route flagged overrides to the larger model, and track accuracy on each request type, overrides the classifier misses, and total cost.

**q-transit** (5.3, key **a**; stem 68; options 21/20/22/21): stem unchanged; options:
- a. Flagged requests to Sonnet and the rest to Haiku, tracking accuracy per request type, total cost and the ambiguous requests missed.
- b. Sonnet on all traffic, cutting cost by shortening the system prompt and tool descriptions, since routine accuracy also improves slightly.
- c. Haiku on all traffic at high effort, sending a request on to Sonnet whenever Haiku states low confidence in its own label. *(Nothing measures Haiku at high effort on ambiguous requests, and its confidence isn't the validated signal; the classifier is.)*
- d. Alternate the two models by request number for a month, then compare overall accuracy against the budget and the labeled baseline.

**New item q-coverage** (slice-under, 2.2 / Dec 4.1; key **c**; stem 72; options 24/23/22/22). After review: the old key bundled three actions (roll back, hold at the gate, keep r14) while each distractor had one flaw, the "most complete option" tell. Now distractor b also rolls back and is wrong only in how it gates on r14 (the average, which passes v21 at 81%).
> Candidate prompt address-v21 passed the release gate on eval set r13, which had routine and correction examples only, and went live for a small cohort. This week the team added r14 with 30 PO-box examples taken from complaints. On r14 over three runs, v21 scores routine 93%, corrections 83% and PO boxes 67%. The cohort's PO-box accuracy has fallen to 62%. The contract requires 80% on every slice. What should happen next?
- a. Keep v21 live, because it passed the gate on r13, and add PO boxes to the gate only for the next candidate that arrives. *(A pass on a set without the slice says nothing about it; the cohort is already failing.)*
- b. Roll the cohort back to address-v17, then gate v21 on r14 with the PO-box results averaged into one score with the other slices. *(The average is 81%, so v21 would pass with PO boxes at 67%.)*
- c. Roll the cohort back to address-v17 now, and hold v21 at the gate until it scores 80% on every slice of r14.
- d. Drop the PO-box examples from r14 until there are as many of them as routine examples, so that the slices stay balanced. *(It removes the failure the complaints found instead of measuring it.)*
- Explanation: "An eval set grows with the failures production finds, and every slice is gated, including new ones. A live slice under the bar rolls back first."

**`proofPerDay: 3`.** With 11 items and the existing selection (pack-skills reads `content.proofPerDay ?? 2`), a learner sees all of them by day 4. Concepts each day draw from the day's kinds.

---

## 8. Implementation notes

### Files to touch
- **`components/release-yard-desk.tsx`**: add the layout-A branch (`talkLayout()`, `data-dock="talk"` on the section, `StageNav`) exactly as `NightWatchDesk` does. Add `yardStory: HandStory<YardItem>` (speaker, box, question, answers, custom for live checks and batches, hints, rightRule, readings, scene), `TalkYardRules` (TalkPlan with the five settings, one choice each), `TalkReleaseDay` (TalkDay). Desk-local tables: `sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints`, `rules`, `practise`, `ruleOfFixture`, `becauseOf`, and `skillCopy = { december: { "2.6": "2.3", "5.1": "5.1", "2.2": "4.1", "5.3": "5.2" }, practise, rule }`. Keep the old panel components behind `?work=panel`. Drop `YardStrip` from layout A.
- **`lib/missions/packs/release-yard.ts`**:
  - Remove the `family` variant (types L34, `car()` L185 and L189, `driftOf` L307, `itemFor` L261 → `pick % 4`, rules kind detail L731).
  - `noSpread("notebook")`: `temperature: false` and the new line (§2 row 8); read the new optional `trains[train].notebook` lucky draw (fallback `runs![2]`).
  - `trains["address-v18"].scores.correction`: `[4, 5, 5]` → `[3, 6, 5]` (same 47% mean). Add `notebook` draws for v16, v18, v19, v21 (§4 "Data change").
  - `restored()`: add `was: cohort` to `window` (and to the `YardItem.window` type), plus the restored branches in `wrongWindow` and its `done` text (§4 "The restored check").
  - Temperature wording: L69, L342, L484 and the rejected card line say "claude-sonnet-5-5 doesn't take temperature", never "current models" (§2 row 7).
  - Reword `conceptNotes`, the `done` texts in `consequence`, and `wrongCar`/`wrongTrial`/`wrongScore`/`wrongWindow`/`wrongWagon` to the §4 copy. Keep the unreachable branches with neutral text.
  - `cardLines`: the rejected card reads "refused: 400 invalid_request_error (this model doesn't take temperature)"; the eval file line reads "evals/address-release.json (our eval config)".
  - `trialPaper`: the token note and, with `sonnet-max`, its line. `contractPaper` unchanged.
  - `unlockOrder`: `[["plated-car", "loose-car", "no-spread", "slice-under", "all-clear"], ["window-breach", "window-steady", "spread"], ["flagged", "routine"]]`. Day 1 then walks one release front to back, and stage 2 needs samples only for rollback and routing. Check `content.size` (5 on day 1) still yields at least one of each day-1 kind. The no-spread follow already brings a spread result on day 1.
  - `copy`, `guide.hand`, `guide.setup`, `guide.bigDay`, `day.brief`, `day.held`, `day.missed`, `rules.intro`: the §4–§6 copy. `copy.howto`/`routesLabel`/`itemsLabel` are only used by the old panel; leave them.
  - `proofQuestions`: the §7 rewrites plus q-coverage; `content.proofPerDay = 3`.
  - **Recommended** `sonnet-max` route: add to `Route`, `routes` ("Sonnet at max effort", hint "claude-sonnet-5-5 with effort max"), `routingTrial` (routine .93, correction .63, cost .0081), `wagonCents["sonnet-max"] = 81`, `day.routeCents`, `wrongWagon` branches (§4). `correctRoute` is unchanged.
- **`lib/missions/release-yard.ts`**:
  - `movesFor`: either retire it (TalkHand answers come from the desk) or make it return the three §4 answers, so `scripts/check-release-yard.cjs` keeps asserting "the right control is on offer". Prefer the latter: one source of answers, with the desk's `answersOf` mapping labels onto `movesFor(item)` routes.
  - `yardRules`: the §5 labels and details; `trials.one` code `"trials": 1`; the rollback rule keeps its six option ids, relabelled as in §5 setting 4; with `sonnet-max`, add `points: all-sonnet-max` and its `routeFromYard` branch (`"sonnet-max"`).
  - `RailyardScene.arriving` and `CarState.state: "wrong"`; fold `arriving` in a new `yardSceneOf(actions, current?)` signature. The production variant's car state after a `green` is `"wrong"`, not `"floating"`.
  - `yardSceneOf`: count `sonnet-max` on the Sonnet siding and its spend.
- **`lib/scene/railyard-room.ts`**: rename the signs and board rows to the box's words (§3 item 6); export `railyardPoint`; return `focus` and `zoom: 1.7`; draw `arriving` (car before coupling, the runs slate, signal head with the lamp off, cohort reading, waiting wagon); `Plate.draw` state `"wrong"` (reuse the `"bad"` style); `drivesResidents: true` with the two `Routine`s in §3. The builder already receives `residents` (MissionRoomBuilder's 4th argument); its signature must add the parameter.
- **`scripts/check-release-yard.cjs`**: update for the removed variant and the new route; add an assertion that `soundYard` still holds release day and that `every-0.6` and `average-0.8` pass Tuesday but fail release day (the trap is deliberate; a check keeps it from being "fixed" by accident).
- **Glossary** (`lib/glossary/claude.ts`): add `cohort` ("A small group of real customers who get a new version first, so a problem reaches few people"; forms "live group", "canary cohort"), `rollback` ("Switching back to the last version that passed its checks"), `run-to-run variation` (forms "spread", "trials", "repeated trials": "How much results change when the same test runs again; Claude's answers vary, so evals run each case more than once"), `eval-set revision` (forms "test set", "test set revision", "r13", "r14": "A fixed, numbered version of the examples an eval uses, so two scores compare the same cases"), and the three kinds of message from §4's briefing: `routine message`, `correction` (forms "corrections"), `PO box` (forms "PO boxes", "PO-box"). `slice`, `release-gate`, `pinned-model`, `model-routing` and `canary` exist.

### What the shared kit needs that it doesn't have
1. **`code?: string` on `PlanSetting` options** (`components/missions/plan-layouts.tsx` L32 type, render at L205, plus a `.optionCode` style in `work-layouts.module.css`). Why: the stage 2 config lines are part of the lesson (mission-map "Keep the config lines in stage 2"), and TalkPlan has nowhere to put them. The rollback page uses it for its six code lines.
2. Nothing else. (`sonnet-max` has no place, so RoomChoices needs no de-duplication; §4.) `RoomChoices`, `TalkHand` (with `custom` returning undefined for plain-answer items), `TalkPlan` (`sample`, `custom`, `onView`, `today`), `TalkDay`, `limitGuesses`/`closestLimit` with `extra`, and `groupIssues` cover the rest. A per-setting `person` on TalkPlan would let Simon speak his own pages; that is optional.

### Risks
- **RoomChoices on the sidings.** The Opus and Sonnet sidings are 0.8 apart at the right edge of the table, under the board. Labels must go opposite ways (up/down), and at 1440×900 the bottom-left box may cover the Sonnet siding's lower label. Check, and nudge `lift` by hand as the night watch needed.
- **The release-gate marker on a live check** sits on the signal head, which is tall (top + 1.24 to 1.7). Pin it at height 2.2 so it doesn't sit on the board behind.
- **Removing the `family` variant** changes `itemFor` picks and so the daily missions' item mix. Saved shift records keyed by concept are unaffected (the concept ids don't change).
- **Changing `unlockOrder`** changes which kinds a returning learner gets next. Learners who have already done day 1 under the old order will meet no-spread on day 2 as before; nothing breaks, but the stage 2 sample logic must look at what was actually met (`shifts.concepts[kind]`), not at day number.
- **The `sonnet-max` route** touches the pack, logic, room fold, stage 2 options and the check script. If time is short, ship two answers for batches and add it after.
- **Fictional numbers that look like docs.** "Three runs" and the routing config format must always read as the team's own (§2 rows 14, 25).
- **Words.** The rail metaphor is charming in the room and costly in the box. Every on-screen string in §4 is plain-first; review any new string against the vocabulary table before adding it.

### Word-count targets per screen
- Stage 1 brief (TalkIntro): ≤ 90 words (Priya's first line 40 + start button + "Hear the briefing").
- Stage 1 work screen: ≤ 95 (worst case in §4 ≈ 92).
- Stage 1 result screen: ≤ 65.
- Stage 1 end of day: ≤ 120 before the exam questions.
- Stage 2 setting page: ≤ 110 (line ≤ 22 + question ≤ 10 + skill line ≈ 10 + options 4–5 × ≈ 14 + code lines ≈ 5 each; the rollback page, six short options with code, ≈ 100). The gate page (five options with code) is the tightest: keep details ≤ 7 words.
- Stage 2 run and result: ≤ 90, plus issues (≤ 25 each).
- Stage 3 before: ≤ 110 (brief line on screen ≤ 31 + goals ≈ 20 + plan rows ≈ 25 + guess ≈ 25). The plan has five rows, under TalkDay's fold threshold of six, so it shows open; that fits.
- Stage 3 end: headline ≤ 22 + old line ≤ 30 + guess ≤ 15 + goals.
- No screen scrolls at 1440×900; check the stage 2 gate page and the stage 1 test-results screen (the longest headline) first.

---

## 9. Review response (2026-11-29)

Every blocking point and fact dispute was checked against the pack, the kit and the docs before changing the brief.

**Accepted and fixed (blocking):** neutral green details on scorecards and live checks (§4); 86% kept, row 29 corrected and the 87% rewrite withdrawn, 09:30 headline "Routine 90%" (§2, §4, §7; recomputed from `cohorts["address-v18"]` index 3: .9 × .90 + .1 × .47 = .857); orientation in briefing lines 1 and 2 plus glossary entries for the three kinds (§4); notebook lucky draw and wider v18 spread (§4 "Data change"); `sonnet-max` without a place (§4).

**Accepted (improvements):** the restored check has answers of its own; "this release's exact version" on every car; the trials detail names the fix; room signs renamed; the dateless-ID rule and consequence; q-floor stem in business terms; q-coverage split; the runs slate shows the spread; "test set revision 13" and the notebook-setup half line in the premise; the Haiku line; the effort docs line in sonnet-max copy; neutral "Switch to" wording, and the rollback page is now one choice of six (one setting per page).

**Accepted (fact disputes):** temperature narrowed to claude-sonnet-5-5 / Claude 4.7 and later, plus 2026-10-21 (§2 row 7, verified at https://platform.claude.com/docs/en/api/migration-2026-10-21); q-replay uses a team alias `portal-model` (row 22, verified at https://code.claude.com/docs/en/model-config and https://platform.claude.com/docs/en/models/overview); Claude Code `default` wording (row 3, same model-config page: "Not itself a model alias", with changes listed by version); Dec 5.3 added as a secondary home for routing (`lib/claude/december-blueprints.ts` L35).

**Rejected critique (in part):**
- *Effort quote for sonnet-max.* The review asked the copy to quote "runs slower and costs more … often for only a small gain" from the effort page. That sentence is in the page's **Claude Fable 5.2** section, not Sonnet's (https://platform.claude.com/docs/en/build-with-claude/effort). Attributing it to Sonnet 5.5 would be a wrong fact. The copy quotes Sonnet's own line instead: "Use `xhigh` or `max` only where your evals show a quality gain" (§2 row 32).
- *Restored check as a result-only beat.* Not possible without a kit change: TalkHand always asks for an answer on a follow item (`talk-hand.tsx` L133–141). The brief takes the review's other option, answers of its own. It leaves out an "address@latest" answer because `rollback` on that window must keep meaning "switch to address-v17" for the `min-0.9` rule in stage 2.
- *Merging the spread screen into the no-spread consequence.* Kept as its own screen. With the lucky draw, the follow-up is where the learner sees in the room how far three runs move (3 · 6 · 5 against a lucky 8), which is the point of the item. Its answer is still often "send", but the plated-car and all-clear kinds carry the same deliberate "don't over-act" check.


---

## 10. Conversion notes (2026-11-29, after the build)

What was built, where it departs from §1–§9, and why. Nothing here was checked in the browser.

**Deviations from the brief**
- **`sonnet-max` rides the `pin` route at the routing points.** `scripts/check-missions.cjs` allows 3 to 7 routes and the pack already had seven, so an eighth route would fail it. Routes are already read per fixture (`green` is "test as written", "send to the gate", "open the gate" and "keep the live group"), so `pin` at the points means "Sonnet with effort written in": 81¢ a batch through `Outcome.cents`, the Sonnet siding in the room, and `points: all-sonnet-max` in stage 2 (`routeFromYard` returns `pin`). The route's label is now "Write in an exact setting".
- **The briefing has four beats, not five.** check-missions allows 2 to 4. Lines 3 and 4 of §4 were folded together, and a sentence was added on what the table is ("This table is our release yard. Each release is a little train…").
- **The word-for-word results variant has three runs (marked word for word), not one.** That gives a three-run result whose answer is still "rerun", so "three runs → send it on" isn't a rule that works. Stage 2's `exact-text` option now reads "Marked word for word", `"trials": 3, "match": "exact"`.
- **Two new setting variants and a year in the test file's name**, to break the "the setting has a version number → test it as written" cue, which scored 81% by script: `older` (an earlier release's prompt, solid with a red plate, like `production` and `newer`), and the test file is `evals/address-cases-2026.jsonl` (a year in a name isn't a revision). The rule now scores 67%.
- **A fifth regressing release, address-v20** (PO boxes 73%, an 87% average), so "the average is over 80% → open the gate" works on half the scorecards, not 83% of them.
- **Answer wording comes in two forms per answer** (`YardItem.variant`), and each answer set's longest option is always a wrong one. The right answer is never the strictly longest (asserted in `scripts/check-release-yard.cjs`).
- **The registry's "every Claude model ID is a fixed snapshot" line moved from More details to hint 2 and the result.** In the box it stated the rule.
- **The exam items are all new scenarios** (recipe app, claims summaries, receipts, contract clauses, helpdesk queues, grant screening, ride-share support, pharmacy refills, gym bookings, library holds, a florist, a tax-form helper). Six of the old ten shared 12-word runs with the practice banks, and §7's rewrites kept the mission's own names and numbers. There are 12, not 11: a new `q-steady` (a rollback trigger tighter than the contract) covers window-steady. Keys a/b/c/d: 3 each, the key never the strict longest, median stem 70 words, mean option 23 words.
- **Simon's routing and live-check pages in stage 2 are said by Priya**, about Simon ("Simon checks each live group every 10 minutes…"), not prefixed "Simon:". TalkPlan has one person.

**Shared edits**
- `lib/glossary/claude.ts` (applied, one targeted block after `model-routing`): `live-group`, `test-bench`, `test-set`, `po-box`, `routine-message`, `fixed-snapshot`, `max-effort`, `weighted-by-traffic`. "Correction" is not glossed as a single word: market-bulletin, billing-audit and others use "corrections" in other senses; the briefing and `routine-message` explain it.
- Not applied, for the integrator: `lib/glossary/work/batch-d.ts` `address-prompt-version` lists v16–v22 without v20 and v23, which this mission now shows; and the shared `temperature` and `sampling-parameters` entries still say "Current models…" (README §5 item 3).
- Kit (optional, not needed): a per-setting `person` on TalkPlan, so Simon could speak the live group and routing pages.

---

## 11. Browser review (2026-11-29, 1440×900 and phone)

Played stage 1 (a counted day and four practice days, every kind, both hints, wrong and right answers, the exam questions), every stage 2 page, a Tuesday run on wrong and sound rules, and release day to the end. Fixed:
- **The gate hid the test-set setting.** The camera looks along (−1, −1), so the gate's head stood straight in front of the test-set car's plate. The head and lamp are lifted (`gateHead` 1.52, `gateLamp` 1.98 in `railyard-room.ts`); the "Release gate" label anchor moves to 2.5.
- **Priya stood between the camera and the cars and the slate.** Her posts for a setting and for test results are now a step back in the aisle (x − z under 2.4). The runs slate is larger (0.72 × 0.49).
- **A right call read as over budget.** Each batch had a flat $0.63 share, so a flagged batch on Opus ($1.08) showed red. Shares are now by kind (`wagonShareCents`: flagged $1.17, routine $0.57; one flagged and nine routine make the $6.30 day), in the stage 1 readings, the Tuesday run line and the yard board.
- **Stage 2 pages and the old yard's result scrolled.** Gate and routing config lines are shortened to one line, details that repeated the label are cut, and the rollback page drops its config lines (each label already reads as its rule; six options with code didn't fit). A run's misses show one entry per rule, in the rule's own words (`compactIssues` in the desk).
- **Duplicate React keys** on the day-end recap: look-alike kinds shared a clue. Every kind now has its own `clueOf` line.
- Copy: Simon no longer says "Simon's trial"; "PO boxes recovers" → "Its PO boxes recover"; the stake label counts calls, not releases (batches send wrong addresses too); "(Dec guide 5.2…)" removed from `examTerm` (codes come from `skillKit`); a stopped spread result that fails anyway now says what is lost (the gate's record), not "it waited a week"; the lucky-draw miss note no longer repeats the result.

Still open: on a phone, stage 2 pages scroll inside the sheet (options stack in one column); a practice day after day 1 never draws live checks (the kit's practice plan only introduces the last unlock group and fills from due kinds), so a learner meets them on counted day 2 only.

---

## 12. Fixes after two cold critiques (2026-12-06)

- Exam-skill chips: the kit already follows the learner's guide (v1.1 before December 7 unless they pick the December guide, `components/certcity.tsx`); `december` was reaching `skillKit`. Added `decemberByConcept`: the live-group kinds go to Dec 5.2 "Select a tier and plan releases", not 4.1.
- Stage 1: the never-right answer at each place is the longest in one wording and the shortest in the other (the two answers that can be right tie, character for character); `check-release-yard.cjs` now asserts it is the longest in at most two thirds. Prompt-setting pin detail is generic. Gate regressions all have passing averages (v16 and v19 re-scored, v19 on r14 with PO boxes; v18 left to the Tuesday and release day). The check after a rollback is no longer a stage-1 arrival (its rule is said in the rollback's result). Batches show Simon's trial for both kinds. Results headlines carry "(right of 10, each run)" and say which kind a test set or group lacks. "Refuses" → "returns a 400" / "rejected". Day 1: settings and test results (notebook only); the gate is day 2, the live group day 3, batches day 4.
- Stage 2: Priya's lines describe last week's incidents instead of the rule; option details are framed as reasonably as the right one; the routing page carries Simon's trial; the page opens on the old yard's picks unless release day sent you back to one rule. The word-for-word blame line is its own.
- Exam items: q-temperature (no policy echo, retagged no-spread), q-rollback and q-steady (no policy copy in the key), q-portal (effort and length distractors), q-transit (an effort change is the key), q-length (every option has its own cost, no accuracy in the key; retagged flagged); keys neither strictly longest nor shortest by words or characters.

## Shared edits

- `lib/glossary/work/batch-d.ts` `address-prompt-version`: the term reads "Prompt version (address-v18)" whatever version is tapped (seen on `address-v17`); make it "Prompt version", and add address-v20 and address-v23 to `forms`.
- Kit (`talk-hand.tsx`): the recap's plain rule gets only the concept (`skills.rule(concept)`), so it can't pick the variant a learner met; a `rule(concept, items)` would let the no-spread line match the arrival missed. A follow-up keeps the arrival counter still after a right answer; "Next arrival" sits where the next answer cards appear.
- City conversation: the header says the building, the panel the stage and the dialog the room; the dialog opens about 3 s after the click with no feedback.
