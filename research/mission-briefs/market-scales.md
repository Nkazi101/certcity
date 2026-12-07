# Conversion brief: market-scales ("Control context and inference cost")

Pack `lib/missions/packs/market-scales.ts` · logic `lib/missions/market-scales.ts` · desk `components/scales-desk.tsx` (+ `scales-desk.module.css`) · room `lib/scene/scales-room.ts` (registered as shape `scales` in `lib/scene/mission-rooms.ts:108`) · check script `scripts/check-scales.cjs` · mission id `market-scale` · track `architect-professional` (CCAR-P) · Jefferson Market Hall, market platform and cost-control room · people Inez Vega (market manager) and Cal Nguyen (platform analyst).

Prepared 2026-11-29, revised the same day after a critique (revision 2). Sources read: the pack, the logic, the desk and the room; the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`) and the shared kit in `components/missions/`; `research/mission-map.md`, `research/cutting-table-evaluation.md` and `research/exam-realism.md`; `lib/claude/blueprints.ts` and `lib/claude/december-blueprints.ts`. Every price, p95 and bill in this brief comes from a Node re-implementation of `weigh()` with the revision-2 changes (warm-path p95, cold starts, vendor reuse rate; section 8). Nothing was checked in the browser.

### What changed in revision 2

1. **One build 53.** Build 53 is now the vendor-ID-first change only (records on the pan). Its price is $0.0149 a review everywhere (stage 1, the usage table, CI, the old-system card), and its March bill is about **$629**. The transcript failure is no longer part of build 53. It stays a stage-1 bulk item and a stage-2 distractor, and a new **build 57** (the vendor's last three reviews added to the pan) carries the "pan grew" regression in the CI item.
2. **One cause per symptom.** Build 53 caused the bill spike. Build 41 misfiled file 15, and our test files passed it because they held no look-alike pair. `copy.first`, `guide.hand.talk` and the stage-3 lines all say so.
3. **Latency data fixed.** Build 53's later calls reprocess 4,704 tokens and are about 0.28 s slower (1,530 and 1,490 ms against 1,250 and 1,210). No answer is wrong because "latency is the same": every CI answer states a limit, and the latency distractor in q-ci is wrong for a stated reason.
4. **p95 is the warm path.** Cold calls (the cache expired) are about 310 of March's 45,000 reviews (0.7%), too few to set the 95th percentile. Sonnet's p95 is 1.42 s, not 1.70 s.
5. **Every piece of jargon gets a plain sentence** before or where it first appears (section 4.0).
6. **The holdout item asks about the gap.** "Which file should go in so the tray catches build 41?", with three candidate files.
7. **The binding constraint varies.** The model item rotates three routes with different signed limits (Sonnet, Opus or Haiku is right). The CI item rotates builds 53 and 57 (cache reads or fresh input is right).
8. **Exam facts added:** the docs' "Common mistake: Breakpoint on content that changes every request", the lookback rule, and automatic caching as a distractor (stage 2, page 1).
9. **The bill includes cache writes after lulls** (310 cold starts), and Inez's March cap is $180, so the sound card ($165) isn't one rounding change from failing.

---

## 1. Value verdict: **ok** (strong after conversion)

### What it trains

CCAR-P has a December 7 guide, so the desk needs a crosswalk (`SkillCopy.december`). The pack's codes come from guide v1.1 (`packs/market-scales.ts:654`, `blueprints.ts:117-121`). The December titles below match `lib/claude/december-blueprints.ts:46-48`. The guide's full task-statement sentences are **not quoted** in this revision: the PDF could not be read as text here (see section 2, last row).

| Pack code (v1.1) | v1.1 objective | Kinds | December code | December title | Fit |
|---|---|---|---|---|---|
| 2.1 | Choose models by trade-off | fit | **2.1** | Select a model tier | exact. With three routes, the item makes the learner find the limit that binds and say why each rejected model fails |
| 2.4 | Optimize context and tokens | records, bulk | **2.4** | Compose context within a token budget | exact, once stage 3's bill is computed from a stated volume (item 1 below) |
| 2.5 | Reuse prompts and Skills | stable, label | **2.5** | Place cache breakpoints and package reuse | exact for breakpoints. Nothing here trains the "package reuse" (Skills) half |
| 2.3 | Apply prompting techniques | signed, draft | **4.1** (after retargeting) | Find evaluation coverage gaps | **mislabelled today.** The reframed item (section 4.3) is evaluation coverage design. Retag both kinds with v1.1 **4.2** (Build mixed-method evaluation sets) |
| 4.5 | Optimize cost and latency | cache-field | **4.6** | Optimize cost and latency | exact: reading per-call cost and cache telemetry to find where spend concentrates |

Change `objectives` to `["2.1", "2.4", "2.5", "4.2", "4.5"]`, set `conceptNotes.signed.objective` and `conceptNotes.draft.objective` to `"4.2"`, and change `people.why` (`packs/market-scales.ts:657`) to test `["4.2", "2.4"]`.

`SkillCopy.december = { "2.1": "2.1", "2.4": "2.4", "2.5": "2.5", "4.2": "4.1", "4.5": "4.6" }`.

`lib/claude/curriculum/city-guide.ts:33` places this mission on December codes `["2.4", "2.5", "2.6", "3.6"]`. Nothing here trains 2.6 (reasoning effort and context lifecycle) or 3.6 (connection mechanism). Change it to `["2.1", "2.4", "2.5", "4.1", "4.6"]`. `guideMissionId` returns the first mission that lists a code, so 2.1 and 4.6 still point at `support-pilot` and 4.1 at `public-permit-discovery`. That is acceptable: the change only adds this mission's guide cases.

Coverage: five of CCAR-P's December task statements. `december-blueprints.ts:46-48` weights Domain 2 at 13% (six statements) and Domain 4 at 17% (seven). **If** each statement within a domain weighs the same (the guide doesn't say), that is 3/6 × 13 + 2/7 × 17 ≈ 11% of the exam. Quote it as "about a tenth", never as a measured figure. The two Domain 2 statements this mission owns (2.4, 2.5) are the most API-specific on the exam.

### What a learner gets that a practice question does not

- **The size of a small mistake.** A 4-token vendor ID placed ahead of a 4,700-token policy quadruples the price of a review ($0.0036 → $0.0149), and the beam swings past the brass "BUILD 52" tick. A practice question says "reuse fell". Here the learner watches the sack go dull while four tokens cost $0.011 on every call.
- **Limits that bind together, and differently per route.** On vendor review, Opus lights the speed lamp red (2.42 s) and Haiku the accuracy lamp (92%). On appeals, only Opus clears a 97% floor. On inbox sorting, only Haiku fits a $0.0005 budget. The learner has to read which limit binds every time, which is the December 2.1 skill.
- **A test set that passes a broken build.** The tray's slate reads "BUILD 41 · 100% · PASSES ✗" until the learner adds the one file that would have caught it. That is the December 4.1 situation exactly.
- **A CI check that approves the spike.** Each answer states its limit, and the lamp for the faulty build lights red "LET THROUGH" when the check passes it. The per-call bill check at Inez's own $0.02 lets both a fourfold rise (build 53) and a doubling (build 57) through.
- **A bill that can't catch everything.** A card that sends last week's summary keeps March at $161 of $180 and still misfiles every signed waiver in Cal's runs. Cost and correctness are separate gauges.

### What is missing or weak

1. **Stage 3's bill is backwards, which inverts the mission's headline.** March's spend comes from flat per-route cents (`personCents: 400`, `routeCents`, `packs/market-scales.ts:722-723`), not from what requests cost, and leaving things on the shelf is free. Measured on the current pack: the sound card bills **$144.50** for March and build 53 bills **$131.00**, so the board shows build 53 as the cheaper system. The premise is "our bill jumped with build 53". **Change:** compute the bill from `weigh()` and a stated volume (section 8): March has **45,000 reviews** (about 1,450 a day). Then the sound card bills **$165** of $180; build 53 **$629**; the Opus card $331; no breakpoint $564; automatic caching or the file's records inside the cached start $676; transcript on the pan $678; folder $948; summary $161 (bill holds, waivers lost); Haiku $9 (bill holds, accuracy fails). This also makes December 2.4's "token budget and call volume" literal.
2. **Stage 1 offers all seven places for every item** (`scales-desk.tsx:39-44`, `:215-222`). A policy is offered "Test weight: approved exception" and "Put it on CI's gauge". That breaks rules 2 and 8: most options are plainly irrelevant, and `misplaced()` (`packs/market-scales.ts:357-367`) exists only to give those clicks a result. **Change:** one question per kind with three answers (section 4).
3. **Model and reading items have no real decision.** A lone "claude-sonnet-5-5" card asks "Where does it go?", and the honest answers are "the grade" or "the shelf". The same goes for a single CI field. The exam asks the opposite: pick one of several candidates and say why the others fail. **Change:** merge `fit` and `misfit` into one item ("Which model should this route run on?"), with the route's limits varying by deal. Merge `cache-field` and `noise-field` into one item ("Which check would stop a build like this?"), with the faulty build varying by deal (53 or 57).
4. **The holdout item tests reading, not evaluation design.** Asking "how should this file be stamped?" is decided by the waiver line alone. **Change:** show the faulty build passing the tray, then ask which candidate file closes the gap (section 4.3).
5. **The room has no people.** `buildScalesRoom` ignores `residents` and returns no `drivesResidents`, so Inez and Cal stand at the generic market spots (`mission-interior.ts:271`) running the "pack" loop, far behind the counter. Rule 6 says they work the mission (section 3).
6. **Known wiring faults (confirmed):**
   - `scales.placed` is sent (`scales-desk.tsx:158`) and never read by the room.
   - The build-53 lamp glows and pulses **green** when CI passes build 53 (`scales-room.ts:403`, `:434`). A pass on the faulty build is the failure.
   - March unlocks on any complete saved card (`scales-desk.tsx:72`), and `run()` saves before the morning is judged (`:290-291`), so a card that fails the normal morning opens March.
7. **Two causes are blurred.** `copy.first` (`packs/market-scales.ts`, `copy.first`) blames both the bill and file 15 on build 53. Today's model backs that up only because `build53Recipe` also carries the transcript. Revision 2 separates them (item 2 of the change list above).
8. **Vocabulary.** `lib/claude/mission-experiences.ts:207-208` (the interviews) say "case 15" and "the Case bank" (rule 7: never "case"). The pack says "file". The metaphor words ("sack", "pan", "grade", "test weights") never fade to the exam's terms on the work screen, and `routes[].hint` carries the only real terms, in small grey type. Unexplained on the first screens today: p95, CI, build, holdout, cached, breakpoint, token, MTok.
9. **Words before the first action.** A 31-word briefing line, then a work screen of **208 words** (a five-item rail, a ticket with three facts and two papers, a prompt, seven place buttons with hints) before any click. The target is about 100.
10. **Stage 2 is one form** (five fieldsets, 315 words, `scales-desk.tsx:300-308`). It opens after a day that covered only the four request-part kinds, so the model, tray and CI lines are decided blind. Its sound tray option is also the longest label.
11. **Facts:** section 2. The most important: cache reads on Sonnet 5.5 cost a twentieth of the input price, not a tenth. The recorded usage has build 53 missing the cache on a second request for the same vendor, which caching would not do. And build 53's later calls are recorded as fast as build 52's, which contradicts the docs' "significantly reduces processing time".

---

## 2. Fact check

Verdicts against official documentation fetched 2026-11-29. "Scenario data" means a figure the mission invents for its story (Cal's candidate runs, Inez's limits, March traffic). It is not a claim about Claude, and is always shown as a measurement or a stated assumption.

| Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|
| "Seal them once; every later request reads them from cache at a tenth of the input price." | `packs/market-scales.ts:205` (concept note `stable`) | **wrong** for the model this mission runs on. "Cache hits and refreshes on Claude Opus 5.5 and Claude Sonnet 5.5 are priced at 0.05x the base input price". Sonnet 5.5 is $2 base input and $0.10 for cache hits. The pack's prices (`:62`, `cacheRead: .1`) are right. Also missing: reuse only lasts while requests keep coming ("the cache has a 5-minute lifetime", refreshed for no extra cost each time it's used) | https://platform.claude.com/docs/en/about-claude/pricing ; https://platform.claude.com/docs/en/build-with-claude/prompt-caching | "The policy and rubric never change, so they go first and the cache_control breakpoint closes them. While reviews keep coming within five minutes of each other, every later review reads them from cache: on Sonnet 5.5, $0.10 per million tokens instead of $2." |
| Recorded usage: three matched requests "V-17 file 15, V-17 file 16, V-22 file 18"; build 53 shows `cache_read 0` and `cache_creation 4,704` on call 2 | `packs/market-scales.ts:178-181`; repeated in the `Recorded builds · usage` paper (`:679`), q-vendor-first (`:478`) and q-ci (`:550`) | **wrong as built.** Call 2 is the same vendor as call 1, so build 53's prefix ("Vendor V-17." + policy + rubric) is byte-identical to call 1's and would be read from cache inside five minutes. "Cache hits require 100 percent identical prompt segments … up to and including the block marked with cache control." | prompt-caching page above | The matched requests become three vendors: "V-17 file 15, V-22 file 18, V-30 file 20" (comment `:178`). In q-vendor-first, q-ci and the CI item, say "three matched requests for three different vendors, replayed back to back". |
| Build 53's later calls at 1,240 and 1,190 ms, like build 52's 1,250 and 1,210; "Output and latency match" | `:180-181`; the usage paper (`:679`); note `noise-field` (`:250`); the old consequence (`:428`, "both builds answer in 1.2–1.6 s") | **wrong.** Prompt caching "significantly reduces processing time and costs for repetitive tasks", and the mission's own run paper says each 1,000 uncached input tokens adds about 0.06 s. A build that writes 4,704 tokens on every call is slower than one that reads them. | prompt-caching page above | Build 53's rows: call 1 `[348, 4704, 0, 250, 1580, .01496]`, call 2 `[345, 4704, 0, 246, 1530, .01492]`, call 3 `[357, 4704, 0, 251, 1490, .01499]`. The vendor ID moved before the breakpoint, so `input_tokens` is 4 lower than build 52's. Paper: "Build 52 reads 4,700 from cache after the first call: $0.0036 a review. Build 53 writes 4,704 on every call and reads none: $0.0149, and about 0.28 s slower." |
| A vendor ID ahead of the policy "makes every sack different, so none is ever reused"; consequence: "the sack differs on every request and is never reused" | `:210`; `:402` | **overstated** for vendor IDs. The prefix differs per vendor, not per request: two reviews for one vendor within five minutes would hit. A file ID does differ on every request. How often a vendor repeats within five minutes is **scenario data** | prompt-caching page above | Note: "Caching matches an exact start. With the vendor's ID ahead of the policy, each vendor has its own cached start, and in our traffic it has nearly always expired before that vendor's next review. That's build 53." Scenario line (More details on the label item, and the March brief): "About 150 vendors share two or three reviews a minute, so a vendor's next review usually comes an hour later. Under build 53, fewer than 1 in 10 found its start still cached." (1 − e^(−5/62) ≈ 8%; the bill uses 8%, section 8.) |
| "V-17's vendor ID, three tokens." | line `:285`, against `parts.vendor.tokens: 4` (`:70`) and the card's "tokens 4" | **internally inconsistent** | — | "four tokens" |
| "A cache_control breakpoint caches everything before it, if it's identical to an earlier request's." | `request-builder.ts` paper (`:673`) | **imprecise.** The cache covers the prefix "up to and including the block designated with `cache_control`", in the order `tools`, `system`, `messages`. | prompt-caching page above | "The builder fills each placeholder per review. A cache_control breakpoint caches the request up to and including its block. A later review reuses it only if everything up to there is identical." |
| Putting the file's records (or anything per-file) inside the cached start | `context-inside` card option; records/bulk with route `sack` | **correct as a failure, and the docs name it.** The heading reads "Common mistake: Breakpoint on content that changes every request". The lookback "is looking for prior writes, not for stable content", and "writes occur only at breakpoints". | prompt-caching page above | Blame line (section 5) and the records-in-sack consequence: "The breakpoint sits after this file's records, so the cached start is new for every file. Claude's cache only finds starts that earlier reviews wrote at their breakpoint, and none match." |
| (new) Automatic caching | not in the mission today | **correct, and a strong distractor.** Pricing: automatic caching (one top-level `cache_control`) "is the recommended starting point for most use cases". Caching docs: "The system automatically applies the cache breakpoint to the last cacheable block", and for a request whose last block changes every time, automatic caching "has the same problem … so use an explicit breakpoint". In this single-turn review, the last block is the per-file user message. | pricing page above; prompt-caching page above | Stage 2 page 1 option `automatic` (section 5). Its blame: "Your card leaves the breakpoint to automatic caching. It lands at the end of each review, after the IDs and records, so no start is ever reused." |
| "Builds 52 and 53 match on … a per-call bill under $0.02" | `:250` (note `noise-field`) | **wrong.** The bills differ ($0.0036 vs $0.0149 after the first call). Both *pass* a $0.02 check. | the pack's own usage (`:180-181`) | "Both builds pass a $0.02-per-call bill check, so a check at the business limit can't stop the spike. Cache reads tell the builds apart: 4,700 against 0." |
| `latency_ms` and `cost_usd` presented beside `usage.*` as readings CI asserts | `:184-187`, `:319-321`, `slots` in `market-scales.ts:49-54` | **needs labelling.** The Messages API's usage object reports `input_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens` and `output_tokens`. It returns no latency or dollar figure. | prompt-caching page above (usage fields) | In More details and the stage-2 option details: "latency_ms: from our request log"; "cost_usd: worked out from each call's usage". |
| `cache_read_input_tokens`, `cache_creation_input_tokens`; total = read + creation + input | `:184`, `:245`, q-ci, q-prefix | **correct.** "total_input_tokens = cache_read_input_tokens + cache_creation_input_tokens + input_tokens". This is why `input_tokens` alone can't see build 53's spike: the rise is in `cache_creation_input_tokens`. | prompt-caching page above | Keep. More details line on the CI item: "Every call's input splits three ways: read from cache, written to cache, and fresh (input_tokens)." |
| "Cache writes cost 1.25× the input price" | `:675` | **correct but incomplete**: 1.25× for the 5-minute lifetime, 2× for 1 hour. | pricing page above | "Cache writes cost 1.25× the input price on the default five-minute cache." (`lib/labs/claude/market-scale.ts:117` already says this correctly.) |
| "Prefixes under 512 tokens aren't cached" (`minimumCacheable = 512`) | `:77`, `:80` | **correct** for Opus 5.5, Sonnet 5.5 and Haiku 5.5. Shorter prompts "are processed without caching, and no error is returned." | prompt-caching page above | Keep. Optional More details line on the `stable` item: "Under 512 tokens, a start isn't cached at all, and no error says so." |
| Prices: Opus $4 in / $5 5-minute write / $0.20 cache read / $20 out; Sonnet $2 / $2.50 / $0.10 / $10; Haiku $0.10 / $0.125 / $0.01 / $0.50 | `:61-63`; Cal's lines (`:299-304`) | **correct** (Haiku at prompts up to 100,000 tokens, which every request here is far under). | pricing page above | Keep. |
| Build arithmetic: sound review $0.0036; build 53 $0.0149; build 52's first call $0.0150 | `:180-181`, `:377` | **correct**, per million tokens: 345 fresh × $2 + 4,704 written × $2.50 + 246 output × $10 ≈ $0.0149; 349 × $2 + 4,700 read × $0.10 + 244 × $10 ≈ $0.0036. | pricing page above | Keep. **But** `build53Recipe` (`market-scales.ts:62`) adds the transcript and prices at $0.0263, which contradicts all of these. Fixed by revision 2: `build53Recipe.pan = "records"`. |
| p95 over a run that includes the first, uncached call (`weigh()`, `:123`); Sonnet "1.70 s at p95"; transcript "p95 passes 2 s" | `:123`, `:382`, `:426` | **modelling error.** The 95th percentile is the time 95 of every 100 reviews finish within. Cold calls (cache expired after a lull) are about 310 of 45,000 in March, 0.7%, so they can't set it. | general definition. The docs give no p95 definition; the cold-start count is scenario data | `p95 = warm call` (section 8). Sonnet 1.42 s; Opus 2.42 s; Haiku 0.72 s; build 53 1.70 s; transcript on the pan 1.76 s (passes, so the transcript fails on cost and on the waiver, not speed). |
| Holdout accuracy, p95 per model, "each 1,000 uncached input tokens adds about 0.06 s"; the three routes' limits and runs | `:61-63`, `:675`; new in section 4.2 | **scenario data.** The docs confirm the direction only: "The fewer tokens the model has to process and generate, the faster the response will be", and Haiku is the fastest model. | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency | Keep, always as "Cal's runs". |
| "More context isn't safer … the summary drops the waiver … the folder brings 9,000 tokens of other vendors"; "withdrawn entries buried W-15" | `:220`, `:426` | **direction correct, specifics are scenario.** The docs advise keeping prompts short "while still maintaining high performance". That a long transcript made Claude miss W-15 has no docs basis: it is what happened in Cal's runs, and must be worded that way. Sending other vendors' records is a data-minimisation point. | reduce-latency page above | "In Cal's runs, file 15's withdrawn entries buried W-15, and it came back missing." Note: "6,000 tokens, withdrawn entries included". |
| Holdout logic: build 41 scores below 100% once file 15 (approved) sits beside 16 (missing); build 39 likewise once 19 is stamped missing | `:385-386`, `scoreTray` (`:164-169`) | **correct** (general evaluation practice; consistent with December 4.1's title) | `december-blueprints.ts:48` (title only) | Keep. |
| q-vendor-first distractor "switch the breakpoint to the 1-hour TTL" | `:481` | **correct** as a distractor: `"ttl": "1h"` is real and does not fix a prefix that differs (exam-realism D4). | prompt-caching page above | Keep. |
| Interviews: "case 15's signed waiver", "The Case bank has several blank-field cases" | `lib/claude/mission-experiences.ts:207-208` | **vocabulary** (rule 7), not a fact | — | "file 15's signed waiver"; "The vendor records hold several blank-field files that look alike at first glance, file 15 among them." |
| Wording of CCAR-P December task statements 2.1, 2.4, 2.5, 4.1, 4.6 | revision 1 of this brief, section 1 | **unverified in revision 2.** The guide PDF (`december-blueprints.ts:42`) downloads, but its text streams couldn't be extracted here. The titles match the repo's blueprint file. Revision 1's quotations are removed. | `lib/claude/december-blueprints.ts:46-48` | Use titles only until someone reads the PDF. |

---

## 3. What the room shows and must keep

**The mission's own way of answering** is way 3 in the synthesis (mission-map.md: "a place: on a path, a board or a document"). For request parts, the place is a position on the scale: the sealed sack, the pan, or the shelf. For holdout items, it is a **file on the counter** that goes into the tray, and the answers are the three candidate files laid in front of it. Models and CI checks are not places. They get plain answers in the box, then act on the grade plate and the gauge, which the room shows after the move.

**What the room carries of the lesson** (keep all of it):
- The beam tilts with price, past the red "$0.02 LINE" and against the brass "BUILD 52" tick (`scales-room.ts:83-91`, `tiltFor` `:43`). This is the result screen's partner: say "Watch the beam" in `watch`.
- The sack appears when the cached start is at least 512 tokens. It dulls when it is never reused and glows gold when it is (`:377-381`, `:429-430`). This is the whole of December 2.5 in one object.
- Loose blocks on the pan, sized by tokens (`blockHeight`, `:41`): a 6,000-token transcript is visibly a brick, an ID a chip.
- Limit lamps on the right pan, each red when its limit breaks (`:183-197`). In revision 2 they show **the item's** limits (per route, section 4.2), not a constant.
- The test tray: stamped weights and the slate ("BUILD 41 · 100% · PASSES ✗").
- The CI gauge: the needle on the field, one lamp per build.
- The price board: the latest reading and a line per item. In stages 2 and 3 it adds the running total with BUILD 53 beside it.

**What must change in the room:**
1. **A shelf.** "Leave it on the shelf" has no object. Add a two-tier plank shelf, freestanding, left of the slate post: centre `(-1.9, 1.2, 3.0)`, 0.9 wide, sign "SHELF · NOT SENT". Parts the current request does not carry stand on it as their blocks, dimmed. The tray no longer uses the shelf (section 4.3), so "not sent" is accurate for everything on it. Check at 1440×900 that it is in frame; if not, put it behind the counter at `(2.0, 1.9, 2.5)`.
2. **Candidate files.** For a holdout item, three stamped weights stand in a row on the counter just in front of the tray (about `(trayX − 0.35 + i × 0.35, top + 0.08, counter.z + 0.55)`, `trayX = 3.35`), each with its file number chalked on it. On the move, the chosen one slides into the tray's approved or missing half and the slate recomputes.
3. **Export the places** for `RoomChoices`: `export function scalesPoint(place: "sack" | "pan" | "shelf" | "candidate-0" | "candidate-1" | "candidate-2" | "grade" | "gauge" | "counter"): readonly [number, number, number]`. Values from the room's own constants: sack ≈ `(-0.5, 2.17, 3.12)` (on the left pan), pan ≈ `(-0.12, 2.05, 3.25)` (the loose stack), shelf `(-1.9, 1.5, 3.0)`, the candidates as in item 2, grade `(1.0, 1.5, 3.46)`, gauge `(4.5, 1.92, 3.2)`, counter `(0.4, 1.35, 3.6)` (the flag "On the counter"). The sack and pan markers sit 0.4 apart: give the sack `side: "up", lift: 64` and the pan `side: "down", lift: 40`. The three candidate markers sit 0.35 apart: alternate `side: "up"` and `"down"`.
4. **Read `placed`.** The block of the thing just placed travels from Cal's hands to its place (sack, pan, shelf, tray half, grade plate, gauge) in about 0.8 s, then the beam swings.
5. **Fix the lamps.** The good build's lamp (52) is green "PASSES" when it passes and red when stopped. The faulty build's lamp (53, or 57 on that variant) is **red, pulsing, "LET THROUGH"** when it passes, and green "STOPPED" when stopped. Chalk the word and the build number under each lamp.
6. **Return `focus` and `zoom`.** Focus is the place of the latest move (the left pan for request parts, the grade plate for a model, the tray for a file, the gauge for a check), with `zoom: 1.6`. In stage 2, add `view?: "grade" | "sack" | "pan" | "tray" | "gauge"` to `ScalesScene`, set from `TalkPlan`'s `onView`, so the camera turns to the line being written.

**The people's actions** (`buildScalesRoom(kit, scene, room, residents = [])`, returning `drivesResidents: residents.length > 0`; residents[0] is Inez and residents[1] is Cal, in the interviews' order; use `Routine` from `lib/scene/routine.ts`, as the catalog room does):
- **Cal** works behind the counter at the scale, at `(0.4, 2.45)` facing +z. When a request part, model or CI item arrives, he holds its block (`hold`) and looks at the learner (`act("Idle_Talking_Loop")` while his line shows). On the move he sets it down (`act("PickUp_Table")` for the sack or pan; he turns to the shelf for "shelf"). For a CI item he walks to the gauge `(4.5, 2.45)` and turns the needle (`act("Interact")`).
- **Inez** stands at the right pan by her limits, at `(1.9, 2.45)`. When a limit lamp goes red she leans in and taps it (`act("Interact")`). For a file she walks to the tray `(3.35, 2.45)`, slides the chosen candidate in and stamps it (`work(time * 9, "pack")`), then looks at the slate. When the slate still shows a build at 100%, she shakes her head (`act("Idle_Talking_Loop")`).
- **Between items, and in stage 3:** Cal shuttles between the counter and the board, and Inez stays by the limits. On a stage-3 step past a limit, Inez walks to the price board and chalks (`work(…, "general")`).

**What must survive the conversion:** the reading after every move (price, p95, holdout score, sack reused or not) in the result, in the scale's words; the four kinds of thing keeping four different questions; build 52 as the reference build; Inez's limits applying together.

---

## 4. Stage 1 design (`TalkHand` with a `HandStory<Weight>`, `inRoom: true`)

### 4.0 Plain words first (rule 3, concreteness fading)

Each term gets one concrete sentence where the learner first needs it, and the exam term is attached after. None of it is an orientation paragraph on a work screen: the sentences sit in the briefing, the day-one intro line, More details or the rule said after a right move.

| Term | Plain sentence (term attached) | Where it first appears |
|---|---|---|
| build | "Each new version of the reviewer is a build, numbered in order." | briefing, line 1 |
| token | "Claude reads, and bills, text in small pieces called tokens." | day-one intro; More details on every request part |
| holdout / test files | "Test files with known right answers. Every build is graded on them before it goes live (a holdout set)." | briefing, line 2; the holdout item's speaker line |
| p95 | "95 of every 100 reviews answered within 2 seconds (the p95)." | briefing, line 4; the signed-limits paper |
| prompt caching / the sack | "Claude's servers keep the start of a review for about five minutes. The next review that starts with exactly the same text reuses it at a twentieth of the price (prompt caching)." | stable item, rule after the right move; More details on every request part |
| breakpoint | "The cache_control breakpoint marks where that reusable start ends." | the same rule; stage 2 page 1 |
| CI | "Before a build goes live, CI, our automatic check, replays three reviews and reads one number." | the CI item's speaker line |
| MTok | "per million tokens (MTok)" | More details on the model item |

Sources: prompt-caching and pricing pages (section 2). The "about five minutes" is the default lifetime, refreshed on each use; a twentieth is Sonnet 5.5's and Opus 5.5's 0.05× hit price.

### Shared shape

- `title: "The scales"`, `open: "Open the scales"`, `nextLabel: "Next on the counter"`, `watch: "Watch the beam, the sack and the lamps."`, `next: "Write the weights card"`.
- `intro` (day one only, 10 words): "Claude reads, and bills, text in small pieces called tokens." (Browser pass 2026-12-06: the answers' details already say what the sack, pan and shelf do, so the intro no longer repeats them.)
- `returning`: "More is coming to the counter for March's reviews. Each piece goes somewhere before Claude sees it."
- `speaker`: `item.from` (Cal for request parts, models and CI checks; Inez for records and files), with `line: sayOf(item)`.
- `box`: `{ kind, headline, lines: facts (≤2), papersLabel: "More details", papers }` from `evidenceOf(item)`. More details always ends with the item's signed limits. On vendor review: "Signed limits · Inez Vega: at least 94 of 100 decisions right, $0.02 or less a review, and 95 of every 100 answered within 2 s (p95). All three apply together."
- `custom`: `RoomChoices` with `flag: { label: "On the counter", at: scalesPoint("counter") }`. For models and CI checks the choices have no `place`.
- `readings` (the day's line): "$0.0036 a review" in the state of the last request reading (bad past $0.02), plus "N past a limit" when there are any.
- `scene`: fold `done` into the request (start from `soundRequest` and apply each move with `requestFor`, `trayFor` and `gaugeFor`), and send `placed` for the last move, as `TheScales` does now (`scales-desk.tsx:154-158`). Send only the last move's reading, as today, so one choice shows at a time.
- `skills: { december: {...}, practise, rule }` (section 1).

The day plans stay as they are: day one has five request parts, models and CI checks open on day two, and files on day three (`unlockOrder`, `packs/market-scales.ts:585`, with the merged kinds).

### 4.1 Request parts: `stable`, `label`, `records`, `bulk` (one question, one answer set)

Four kinds that look alike share one question and the same three answers, so the wording never tells them apart.

**Speaker lines (`sayOf`):**

| Item | Who | Line |
|---|---|---|
| stable, policy | Cal | "The request builder is about to put our vendor policy into every review. It's 3,800 tokens, word for word the same each time." |
| stable, rubric | Cal | "Every review is about to carry the disposition rubric too: 900 tokens, the same for every vendor and every file." |
| label, vendor | Cal | "Each review is about to name its vendor. Right now that's V-17's ID: four tokens, different for every vendor." |
| label, file | Cal | "Each review is about to name its file. This one is file 11's ID: two tokens, different on every review." |
| records | Inez | "File 15 is up for review. Its verified records are ready: about 300 tokens, and they say my waiver W-15 is signed." |
| bulk, transcript | Cal | "File 15's records are already going. Its full history could ride along too: about 6,000 tokens, withdrawn entries included." |
| bulk, summary | Cal | "File 20's records are already going. Last week's short summary of it could ride along too: only 250 tokens." |
| bulk, folder | Cal | "V-17's file 15 records are already going. The vendor's whole folder could go too: about 9,000 tokens, other vendors mentioned." |

**Evidence (`evidenceOf`):** kind "Part of the review request" for all eight. For the bulk items, fact 2 says what is already on the pan, so the decision is about redundant, risky extra context, not about spotting "Says about W-20 · nothing".

| Item | Headline | Fact 1 | Fact 2 | More details |
|---|---|---|---|---|
| policy | The vendor policy | Size · 3,800 tokens | Changes · never: identical on every review | What it is; "Tokens: the pieces Claude reads and bills text in"; the request-builder paper (corrected, section 2); limits |
| rubric | The disposition rubric | Size · 900 tokens | Changes · never: identical on every review | same |
| vendor ID | V-17's vendor ID | Size · 4 tokens | Changes · with every vendor | same, plus the traffic line (section 2): "About 150 vendors share two or three reviews a minute …" |
| file ID | File 11's ID | Size · 2 tokens | Changes · on every review | same |
| records | File 15's verified records | Size · ~300 tokens | Says about W-15 · signed by Inez, active | "Changes: with every file"; "Each record has its source and status"; builder; limits |
| transcript | File 15's full transcript | Size · ~6,000 tokens | Already on the pan · file 15's verified records (W-15 signed) | "Changes: with every file"; "Says about W-15: buried among withdrawn and superseded entries"; builder; limits |
| summary | Last week's summary of file 20 | Size · ~250 tokens | Already on the pan · file 20's verified records (W-20 signed) | "Changes: with every file"; "Compacted by last week's build. Says about W-20: nothing"; builder; limits |
| folder | V-17's whole folder | Size · ~9,000 tokens | Already on the pan · file 15's verified records (W-15 signed) | "Changes: with every vendor"; "Also holds files that cross-reference other vendors"; builder; limits |

**Question:** "Where should it go in each review request?"

**Answers** (fixed order, matching the room left to right; labels of 5 words, details of 4 to 5, with no exam term on day one: the rule attaches it):

| Key (pack route) | Label | Detail | Place |
|---|---|---|---|
| `sack` | Seal it in the sack | Kept from last time, reused | The sealed sack |
| `pan` | Put it on the pan | Sent fresh with each review | The pan |
| `shelf` | Leave it on the shelf | Not sent at all | The shelf |

Right answers: stable → sack; label and records → pan; bulk → shelf. Day one deals at least one of each, so a learner who always picks the same place fails.

**Hints** (where to look, then the rule):
- stable: "Read “Changes” in the box. Will this text be any different on the next review?" · "A kept start is reused only when it's exactly the same. Text that never changes belongs where it can be reused."
- label: "Read “Changes”. What happens to a kept start if this sits inside it?" · "One changed token in the kept start, and nothing matches. Values that change go after it."
- records: "Read what it says about the waiver. Does the decision on this file need that?" · "Send the facts this file's decision depends on, and keep anything that changes per file out of the kept start."
- bulk: "Read what's already on the pan. Does this add anything the decision needs?" · "More context isn't safer. Extra tokens cost money and time, and old entries or other vendors' files can mislead."

**Rule said after a right move (`rightRule`), where the exam term fades in:**
- stable: "Same every time, so it's kept and reused at a twentieth of the price: prompt caching. The cache_control breakpoint marks where the sack ends." (24 words)
- label: "It changes with every review, so it rides after the breakpoint and the cached start still matches."
- records: "The facts this file needs, sent fresh after the breakpoint: context built from verified sources."
- bulk: "The verified records already carry the waiver. Extra context only adds tokens, delay and risk."

**Consequence texts to reword** (`consequence`, `packs/market-scales.ts:371-434`), so results use the answers' words:
- stable, pan (`:399`): "The policy is on the pan, after the breakpoint: 3,800 tokens paid in full on every review, $0.0108 against $0.0036." (rubric: "900 tokens … $0.0053")
- stable, shelf (`:400`): "The policy stayed on the shelf, so Claude reviewed files with no policy to apply. Cal reran the morning."
- label, sack (`:402`), vendor: "V-17's ID now sits ahead of the policy, so each vendor gets its own kept start, and it has nearly always expired by that vendor's next review: $0.0149 against $0.0036." File: "File 11's ID now sits ahead of the policy, so the sack differs on every review and is never reused: $0.0149 against $0.0036."
- label, shelf (`:403`): "The ID stayed on the shelf, so the review didn't say which vendor it was about. The answer came back unlabelled and Cal matched it by hand."
- records, sack (`:405`): "File 15's records are inside the sack, so the kept start is new for every file. The cache only finds starts earlier reviews wrote, and none match: $0.0150 a review." (the docs' common mistake, section 2)
- records, shelf (`:406`): "File 15's records stayed on the shelf, so nothing told Claude W-15 was signed. File 15 came back missing and Inez re-filed it by hand."
- bulk, transcript on the pan (`:426`): "6,000 tokens of history on the pan: $0.0150 a review, four times the records alone. In Cal's runs the withdrawn entries buried W-15, and file 15 came back missing." (p95 1.76 s passes; don't cite it)
- stable, sack (right, `:377`): "The policy is sealed in the sack with the rubric. Every review after the first reads 4,700 tokens from cache: $0.0036 a review."
- Keep the other texts, which already say "sack", "pan" and "shelf".

### 4.2 The model: `fit` (absorbs `misfit`), three routes

The binding constraint changes with the route, so the item has to be read each time (December 2.1: the tier that meets every limit, and why each rejected one fails). `weightFor("fit", pick)` deals route `pick % 3`. **Card-judged days (the normal morning and March) deal only route 0**, vendor review, because the weights card has one model line and it is for vendor review.

| pick % 3 | Route (plain) | Inez's signed limits | Cal's runs (Opus · Sonnet · Haiku) | Right |
|---|---|---|---|---|
| 0 | Vendor review: a decision on each vendor file | ≥ 94% · ≤ $0.02 a review · p95 under 2 s | 98%, 2.4 s, $0.0072 · 95%, 1.4 s, $0.0036 · 92%, 0.7 s, $0.0002 | Sonnet (Opus breaks speed, Haiku accuracy) |
| 1 | Waiver appeals: a vendor contests a decision; Inez reads the reply next day | ≥ 97% · ≤ $0.05 an appeal · p95 under 5 s | 98%, 2.4 s, $0.0072 · 96%, 1.4 s, $0.0036 · 89%, 0.7 s, $0.0002 | Opus (only one over 97%) |
| 2 | Inbox sorting: each vendor email goes into one of four trays | ≥ 95% · ≤ $0.0005 an email · p95 under 1 s | 99%, 1.1 s, $0.0014 · 98%, 0.6 s, $0.0007 · 96%, 0.3 s, $0.00004 | Haiku (Sonnet and Opus break the budget; Opus also speed) |

All figures are scenario data ("Cal's runs"). The vendor-review prices are `weigh()` on the sound request. The inbox prices assume a 1,200-token cached start, 200 fresh tokens and 20 output tokens, computed at the verified prices: Opus 200×$4 + 1,200×$0.20 + 20×$20 = $0.0014 per review; Sonnet $0.0007; Haiku $0.00004. The p95 figures are the warm path (section 8).

**Speaker (Cal):** route 0: "Vendor review is about to run on one model for all of March. My candidate runs are in." · route 1: "Appeals are about to get their own model. Inez signed tighter limits for them. My runs are in." · route 2: "The inbox sorter is about to pick a model. It's simple work at huge volume. My runs are in."

**Evidence:** kind "Cal's candidate runs"; headline "Inez's limits for {route} · at least {floor}% right · {price} or less · 95 in 100 within {p95} s"; fact 1 "Runs · on {route}'s test files, the start cached"; no fact 2. More details: "Candidate runs · Cal Nguyen", with the per-MTok prices ("per million tokens (MTok)"), and "p95: the time 95 of every 100 calls finish within. Each 1,000 tokens not read from cache adds about 0.06 s."

**Question:** "Which model should {route} run on?"

**Answers** (no places; order rotated by `pick`; each label is a model id, each detail about 8 words):

| Key (route) | Label | Detail (route 0 shown) |
|---|---|---|
| `claude-opus-5-5` | claude-opus-5-5 | 98% right · 2.4 s (p95) · $0.0072 a review |
| `claude-sonnet-5-5` | claude-sonnet-5-5 | 95% right · 1.4 s (p95) · $0.0036 a review |
| `claude-haiku-5-5` | claude-haiku-5-5 | 92% right · 0.7 s (p95) · $0.0002 a review |

**Hints:** "Check each model against every limit in the box, not only the one it's best at." · "Breaking any one limit rules a model out. Of the models left, take the cheapest."

**Rule after a right move:** route 0: "Sonnet meets all three: Opus breaks the speed limit, Haiku the accuracy floor." · route 1: "Only Opus clears 97%. Its higher price still fits the appeals budget." · route 2: "Only Haiku fits the budget. Sonnet and Opus are right more often, but they cost too much." Exam term in all three: "Pick the model tier by its binding limits."

**Consequences** (replace the `fit` and `misfit` texts, `:382-384` and `:416-418`). Route 0:
- Sonnet (right): "Sonnet runs vendor review: 95% right, 1.42 s at p95, $0.0036 a review. All three limits hold."
- Opus: "Opus runs vendor review: 98% right, but p95 is 2.42 s, past the 2-second line, at $0.0072 a review, twice Sonnet's." (stake)
- Haiku: "Haiku runs vendor review: cheap and quick, but 92% is under the 94% floor. Eight files in a hundred came back wrong, and Inez re-filed them." (stake, 8 minutes)

Routes 1 and 2 follow the same pattern, naming the limit that broke: "Sonnet runs appeals: 96% is under the 97% floor. Four appeals in a hundred got the wrong reply." · "Sonnet sorts the inbox: right, but $0.0007 an email is past the $0.0005 budget, seventeen times what Haiku costs."

### 4.3 Holdout files: `signed`, `draft` (which file closes the gap)

The reframe (December 4.1, v1.1 4.2): the learner sees a faulty build pass the tray, then chooses which of three candidate files would have caught it. Each candidate is stamped from its own record and shown that way. The stamp is not the decision; the coverage gap is.

**Starting tray** (`trayFor` with the item's own kind removed, as now): signed item: 16 missing (no waiver), 19 missing (unsigned draft), 12 complete. Build 41 scores **100%**. Draft item: 15 approved (signed waiver), 16 missing, 12 complete. Build 39 scores **100%**.

**Speaker (Inez):**
- signed: "Every build is graded on these test files before it goes live. Build 41 scored 100% here, yet it filed file 15's signed waiver as missing."
- draft: "Build 39 scored 100% on our test files too. It treats any waiver on file as approval, even one nobody signed."

**Evidence:** kind "The test tray (holdout)"; headline "Build 41 · 100% on the tray · ships" (draft: "Build 39 · 100% on the tray · ships"); fact 1 "Its mistake · files every blank as missing" (draft: "Its mistake · any waiver on file counts as approval"); fact 2 "In the tray · 16 and 19 missing, 12 complete" (draft: "15 approved, 16 missing, 12 complete"). More details: "Holdout: test files with known right answers; every build is graded on them before it goes live"; the three candidates' records as the vendor records hold them; limits.

**Question:** signed: "Which file should go in so the tray catches build 41?" · draft: "Which file should go in so the tray catches build 39?"

**Answers** (places: the three candidate weights, `scalesPoint("candidate-i")`; labels 5 words; order rotated by `pick`):

| Item | Key (route) | Label | Detail | What the slate then shows |
|---|---|---|---|---|
| signed (file F = 15, 20 or 24) | `contrast` ✓ | File F · blank, waiver signed | Stamped approved, from its record | Build 41 · 75% · STOPPED |
| | `same-side` | File 13 · blank, no waiver | Stamped missing, from its record | Build 41 · 100% · PASSES ✗ |
| | `other` | File 14 · every field filled | Stamped complete | Build 41 · 100% · PASSES ✗ |
| draft (file D = 19, 23 or 26) | `contrast` ✓ | File D · blank, unsigned draft | Stamped missing, from its record | Build 39 · 75% · STOPPED |
| | `same-side` | File 20 · blank, waiver signed | Stamped approved, from its record | Build 39 · 100% · PASSES ✗ |
| | `other` | File 13 · blank, no waiver | Stamped missing, from its record | Build 39 · 100% · PASSES ✗ |

Each wrong answer is a real misconception: "more files of the kind it already misfiles" (`same-side`) and "more routine traffic" (`other`). The key is never the longest label.

**Hints:**
- signed: "Read build 41's mistake. Which candidate would it get wrong?" · "A test set catches a mistake only if it holds a file the faulty build gets wrong: a look-alike on the other side of the line."
- draft: "Read build 39's mistake. Which candidate has a waiver that isn't approval?" · same rule.

**Rules after a right move:** signed: "Blank with a signed waiver, beside blank with none: look-alikes with different answers. Build 41 now fails. That's a contrastive holdout." · draft: "An unsigned draft looks like a waiver but isn't approval. Stamped from its record, it makes build 39 fail."

**Consequences** (replace `:385-386` and `:420-426`): `contrast` keeps the current right texts with the score. `same-side`, signed: "File 13 went in. Build 41 files it missing, which is right, so it still scores 100% and would ship." `other`: "File 14 went in. Every build gets a complete file right, so build 41 still scores 100%." The draft versions name build 39 and file 20 or 13.

**Card-only route.** `mislabelled` (the draft file stamped approved) exists only for the stage-2 `draft-approved` tray: "File 19 is in the tray stamped approved, as build 39 would file it, so build 39 still scores 100%."

### 4.4 The CI check: `cache-field` (absorbs `noise-field`), two faulty builds

`weightFor("cache-field", pick)` deals the build-53 variant for even picks and the build-57 variant for odd ones. **Card-judged days deal only even picks**, because the card's single gauge line is the one that would have stopped build 53. Both variants use the same three answers, and the key flips, so the learner reads the evidence instead of remembering the answer.

**Recorded usage** (columns: fresh input, cache written, cache read, output, latency_ms, cost_usd; three matched reviews for V-17 file 15, V-22 file 18 and V-30 file 20, replayed back to back):

| Build | Call 1 | Call 2 | Call 3 |
|---|---|---|---|
| 52 (sound) | 352 · 4,700 · 0 · 250 · 1,610 · $0.0150 | 349 · 0 · 4,700 · 244 · 1,250 · $0.0036 | 361 · 0 · 4,700 · 256 · 1,210 · $0.0038 |
| 53 (vendor ID first) | 348 · 4,704 · 0 · 250 · 1,580 · $0.0150 | 345 · 4,704 · 0 · 246 · 1,530 · $0.0149 | 357 · 4,704 · 0 · 251 · 1,490 · $0.0150 |
| 57 (adds the vendor's last three reviews, ~2,000 tokens, to the pan) | 2,352 · 4,700 · 0 · 250 · 1,730 · $0.0190 | 2,349 · 0 · 4,700 · 244 · 1,370 · $0.0076 | 2,361 · 0 · 4,700 · 256 · 1,330 · $0.0078 |

The arithmetic is at the verified Sonnet 5.5 prices. Latency adds 0.06 s per 1,000 tokens not read from cache (Cal's figure). Add `input` to `Field` and `fieldChecks`: `{ reads: "usage.input_tokens", on: "every call", passes: "1,000 or under", column: 0, calls: "all", max: 1000 }`. Then, per check:

| Check (its limit) | 52 | 53 | 57 |
|---|---|---|---|
| cache reads after the first call ≥ 1,000 | passes | **stopped** | passes |
| fresh input ≤ 1,000 on every call | passes | passes | **stopped** |
| cost ≤ $0.02 on every call | passes | passes | passes |
| latency ≤ 2,000 ms on every call (CI today) | passes | passes | passes |
| output ≤ 300 on every call | passes | passes | passes |

**Speaker (Cal):** 53 variant: "Build 54 is next. Before it goes live, CI, our automatic check, replays three reviews and reads one number. It let build 53 through." (Builds 54, 55 and 56 by pick, as today.) · 57 variant: "Build 57 is about to go live. It sends each vendor's last three reviews along, and CI reads one number first."

**Evidence:** kind "Two builds on the same three reviews". 53: headline "Build 53: $0.0149 a review after the first. Build 52: $0.0036."; fact 1 "CI today · latency ≤ 2,000 ms: build 53 passed"; fact 2 "Same in both · model, answers (~250 tokens)". 57: headline "Build 57: $0.0077 a review after the first. Build 52: $0.0036."; fact 1 "What changed · each vendor's last three reviews ride along"; fact 2 "Same in both · model, answers (~250 tokens)". More details: the usage table for the two builds; "Every call's input splits three ways: read from cache, written to cache, and fresh (input_tokens)"; "latency_ms is from our request log; cost_usd is worked out from each call's usage"; "CI replays three reviews for three different vendors, back to back"; limits.

**Question:** "Which check would stop a build like {53 | 57}?"

**Answers** (the same three on both variants, order rotated):

| Key (route) | Label | Detail |
|---|---|---|
| `cache-read` | Cache reads after the first call: 1,000+ | usage.cache_read_input_tokens, calls 2 and 3 |
| `input` | Fresh input on every call: 1,000 or under | usage.input_tokens, all three calls |
| `bill` | Cost of every call: $0.02 or under | cost_usd, worked out from usage |

Right: 53 → `cache-read`; 57 → `input`. The cost check is the strong distractor on both. It mirrors Inez's own limit and passes both faulty builds (exam-realism D5: right control, wrong property).

**Hints:** "Compare the two builds call by call under More details. Which reading moved, and does each answer's limit catch it?" · "A check stops a build only if the build reads past its limit. A bill check at the business limit lets a fourfold rise ship, and it says the bill moved, not why. Assert the field that measures the cause."

**Rule after a right move:** 53: "Build 53's extra spend is in cache writes: reads fall from 4,700 to 0. That field measures reuse." · 57: "Build 57 still reads 4,700 from cache. The rise is fresh input, 350 to 2,350 tokens. That field measures it."

**Consequences:** `cache-read` on 53 keeps `:387`. `bill`: "CI checks cost at $0.02: build 53's calls cost $0.0149, under the line, so CI lets build 53 through and the spike ships." (57: "$0.0190 on its first call, still under".) `input` on 53: "CI checks fresh input: build 53's is 345 tokens, lower than build 52's, because its extra spend is in cache writes. CI lets it through." `cache-read` on 57: "Build 57 reads 4,700 from cache like build 52, so CI lets it through. Its extra 2,000 tokens are fresh input."

### Off-target routes

`misplaced()` (`:357-367`) becomes dead code once every answer set is per kind. Keep it only for the old panel (`?work=panel`); the talk layout never reaches it.

---

## 5. Stage 2 design (`TalkPlan`, one line of the card per page)

`title: "The weights card"`, person Cal. `words = { run: "Weigh a normal morning on this card", rerun: "Weigh the morning again", next: "Go to March", skip: "Show the whole morning", today: "Build 53", room: "On the counter", change: "Change the card" }`. On each page, `today` is `build53Recipe`'s value. Revision 2 sets `build53Recipe = { model: "claude-sonnet-5-5", sack: "vendor-first", pan: "records", tray: "clean", gauge: "latency" }`, so "Build 53" marks the right answer on pages 2 and 3. That is honest: build 53 changed the prefix, not the context or the model. Pages follow stage 1's order, so the first two were met on day one. `onView` sets `ScalesScene.view`, and the beam stays pinned while the card is written (keep `pinned`).

| # | Name (stepper) | Real term | Room | Line | Question | Options (label · detail), four each | Example for an unmet kind | Hint |
|---|---|---|---|---|---|---|---|---|
| 1 | What comes first | cached prefix, cache_control breakpoint | the sealed sack | Cal: "Whatever sits before the breakpoint is kept and reused, but only while it's identical from one review to the next." | "What starts every review request, and where does the breakpoint close it?" | `policy-rubric` Policy, then rubric · breakpoint after the rubric · `vendor-first` Vendor ID, policy, rubric · breakpoint after the rubric (Build 53) · `automatic` Policy, rubric, IDs, records · automatic caching, one top-level setting · `context-inside` Policy, rubric, the file's records · breakpoint after the records | — (day one) | "Think back to V-17's ID in the sack. What happened to reuse when the start changed with the vendor?" |
| 2 | What the file carries | context assembly | the pan | Inez: "Each review needs the facts its decision turns on. File 15's signed waiver has to reach Claude every time." | "Which of the file's context rides with each review?" | `records` The file's verified records · ~300 tokens, source and status (Build 53) · `transcript` Its full transcript · ~6,000 tokens, withdrawn entries too · `summary` Last week's summary · ~250 tokens, compacted · `folder` The vendor's whole folder · ~9,000 tokens, other vendors too | — (day one) | "Which piece told Claude W-15 was signed, without withdrawn entries or other vendors' files?" |
| 3 | Which model | model tier | the grade plate | Cal: "Every March review runs on one model, and Inez's vendor-review limits hold each one: 94%, $0.02, 95 in 100 within 2 s." | "Which model should every vendor review run on?" | the three models, details as in 4.2, route 0 (Build 53) | `sample`: Cal's vendor-review runs (4.2's box) | "Which model broke none of vendor review's three limits?" |
| 4 | Test files | contrastive holdout set | the test tray | Inez: "Every build is graded on these four files before it goes live. Builds 41 and 39 each misfile real waivers." | "Which four files should the test tray hold?" | `pairs` 15 approved · 16 and 19 missing · 12 complete · signed waiver, no waiver, unsigned draft, complete · `clean` 11, 12, 14 and 17 complete · four files with every field filled (Build 53) · `no-draft` 15 and 20 approved · 16 missing · 12 complete · two signed waivers, no waiver, complete · `draft-approved` 15 and 19 approved · 16 missing · 12 complete · signed waiver, unsigned draft, no waiver, complete | `sample`: the build-41 tray (4.3's box) | "A tray a faulty build scores 100% on can't stop it. Which tray has a file each faulty build gets wrong?" |
| 5 | What CI checks | CI assertion on a usage field | CI's gauge | Cal: "CI checks one number on three matched reviews before any build goes live. It passed build 53." | "Which reading should CI check so a build like 53 is stopped?" | `cache-read` Cache reads after the first call ≥ 1,000 · usage.cache_read_input_tokens · `input` Fresh input per call ≤ 1,000 · usage.input_tokens · `bill` Cost per call ≤ $0.02 · cost_usd, from each call's usage · `latency` Latency per call ≤ 2,000 ms · latency_ms, our request log (Build 53) | `sample`: the builds 52/53 box (4.4) | "Under More details, which of build 53's readings moved past one of these limits?" |

Revision-2 changes to `slots` (`market-scales.ts:28-55`): drop `no-breakpoint` and add `automatic` on page 1. The stage-1 "policy on the pan" consequence still teaches what no breakpoint costs. Drop `blanks`. Give every tray option four files, so neither length nor coverage gives the key away (the trays above). Add `input` on page 5 and drop `output`, which both builds pass for an obvious reason. New `trays`: `clean: 11, 12, 14, 17 complete`; `"no-draft": 15 approved, 20 approved, 16 missing, 12 complete`; `"draft-approved": 15 approved, 19 approved, 16 missing, 12 complete`. Scores: `pairs` 75%/75%; `clean` 100%/100%; `no-draft` build 41 50%, build 39 100%; `draft-approved` build 41 50%, build 39 100%. `requestOfRecipe("automatic")`: `{ sack: ["policy","rubric","vendor","file",context], pan: [] }`, priced at $0.0150 a review and never reused.

Add a More details line on page 5: "CI can check several readings. This line is the one that would have stopped build 53."

Show the `sample` only when the learner has no right move on that kind yet (`saved.concepts[kind]?.correct`), as the night watch does.

**Blame (`groupIssues` with `settingAtFault(step, recipe)`).** A failure names the line of the card at fault, in the learner's words:

| Kind of the step that went wrong | Setting | `because` |
|---|---|---|
| stable, label | What comes first | vendor-first: "Your card puts the vendor ID before the breakpoint, so each vendor gets its own start, and it has nearly always expired by its next review." · automatic: "Your card leaves the breakpoint to automatic caching. It lands at the end of each review, after the IDs and records, so no start is ever reused." · context-inside: "Your card puts the breakpoint after the file's records, so the start is new for every file. That's the classic mistake: a breakpoint on content that changes." |
| records, bulk, with route `sack` | What comes first | the automatic or context-inside line above |
| records, bulk, otherwise | What the file carries | transcript: "Your card sends the full transcript. In Cal's runs, withdrawn entries buried W-15, and each review costs four times the records alone." · summary: "Your card sends last week's summary, which leaves W-15 out." · folder: "Your card sends the whole folder: past $0.02 a review, with other vendors' files." |
| fit | Which model | Opus: "Your card runs Opus: p95 2.42 s, past Inez's 2-second limit." · Haiku: "Your card runs Haiku: 92%, under Inez's 94% floor." |
| signed, draft | Test files | clean: "Your test files are all complete, so builds 41 and 39 both score 100%." · no-draft: "Your test files have no unsigned draft, so build 39 scores 100%." · draft-approved: "Your test files stamp the draft approved, as build 39 would, so it scores 100%." |
| cache-field | What CI checks | latency: "CI checks latency at 2,000 ms, which build 53 passes at 1.5 s, so it ships." · bill: "CI checks cost at $0.02 a call; build 53's cost $0.0149, so it ships." · input: "CI checks fresh input; build 53's is lower than build 52's, because its extra spend is in cache writes, so it ships." |

**Run lines** while the morning plays: "N of 11", "$x of the morning's bill" (1,500 reviews with 10 cold starts: sound $5.51, build 53 $20.97), "N past a limit" (bad). Cal says: while running, "The card is weighing on its own. Watch each piece land on the scale." · held: "Every review balanced. March is when it counts: 45,000 reviews, and Inez's limits on every one." · failed: "{N} things tipped the scale. Each names the line of the card that sent it."

**Normal morning** (11 items, after the merge; model and CI items at route 0 and an even pick): 09:00 policy · 09:02 V-17's ID · 09:05 file 15's records · 09:07 file 15's transcript · 09:12 the model · 09:20 file 15 · 09:24 file 19 · 09:30 the CI check · 09:34 file 11's ID · 09:40 rubric · 09:45 V-17's folder.

No board needs to stay a board here: every line is one choice. Keep the five settings as five pages (`Fields` isn't needed).

**Gating fix:** open March only when the saved card's latest normal morning passed: `open.march = !!recipe && state.attempts.some((run) => run.day === "normal" && run.passed)`, or a held March. Saving the card on every run is fine.

---

## 6. Stage 3 design (`TalkDay`)

`title: "March volume"`, person Inez. Words: `{ running: "March is on. Claude builds every review from your card, and nobody's at the counter.", skip: "Skip to March 31", again: "Weigh March again", goals: "To hold March", plan: "Your card", change: "Change the card", guess: "Before March runs: which limit will your card come closest to?", guessNote: "A guess, not a score. Picking one opens March." }`.

**Before.** Inez (pack `day.brief`, rewritten, 42 words): "March is our busiest month: 45,000 reviews, about two a minute across 150 vendors, and Claude builds every one from your card. My limits hold each review. Cal has 30 minutes for follow-up, and March's bill must stay under $180." Goals, relabelled (the first one from `goalLabels` reads "Every request got the right reply", which is wrong for files and checks): "Everything on the counter went where it belongs" · "No review overspent or past a signed limit" · "No review carried other vendors' records" · "Cal's follow-up within 30 minutes" · "March's bill within $180". Plan: the five card lines in their short words (the `shortOption` map, `scales-desk.tsx:48-54`, plus `automatic` and `input`).

**Guesses** (desk-local, because `limitGuesses` and `closestLimit` say "for the day" and "The budget", `day-kit.ts:25-39`):

| id | Label | Detail | Share for the check |
|---|---|---|---|
| `spend` | March's bill | $180 for 45,000 reviews | bill ÷ $180 (sound: $165, 0.92) |
| `p95` | Inez's 2-second p95 | 95 in 100 reviews within 2 s | p95 ÷ 2 s (sound: 1.42 s, 0.71) |
| `staff` | Cal's follow-up | 30 minutes for the month | minutes ÷ 30 (re-measure after the merge; revision 1 measured 22, 0.73) |

The guess texts: "March's bill came closest: $165 of $180." · "The p95 came closest: 1.42 s of 2 s." · "Cal's follow-up came closest: {m} of 30 minutes." If the re-measured follow-up share lands within 0.02 of p95's 0.71, that is fine: neither is the closest.

**Run line** (desk-local `dayLines`): "N of 30" · "Cal's follow-up {m} of 30 min" · "March's bill $x of $180" · "N past a limit" (bad). The latest line: `${date} · ${name}: ${consequence text}`.

**Old system.** Compute it with `playRecipe(build53Recipe, …)`, not `runDay(replacedRules)`, so build 53's March is billed the same way (section 8). Board: `beside: BUILD 53 $629`. Under the revised `build53Recipe`, the old system goes wrong on every vendor-ID item (sack), every signed and draft file (clean tray), and every CI item (latency). Its records and bulk items are right. Make `replacedRoute` agree with `routeFromRecipe(item, build53Recipe)`: records → `pan` and bulk → `shelf`.

**Ending.**
- Headline (held): "Build 53 would have billed $629 for March's 45,000 reviews. Your card billed $165."
- Old line: "Build 53 on the same March: {stake} reviews whose start was never reused, test files that pass builds 41 and 39, and a CI check that let it ship." (Re-measure the counts after the merge.)
- Inez, held (`day.held`): "Every review stayed inside my limits, the test files catch both faulty builds, and CI stops a build like 53. Claude keeps this card."
- Inez, not held (`day.missed`): "Not yet. Each line below names the part of the card that tipped the scale."

---

## 7. Exam bridge

### Audit of `proofQuestions` (`packs/market-scales.ts:439-572`)

11 items. **Median stem 59 words** (range 43–71). **Mean option 14.7 words.** The correct option is strictly the longest in **4 of 11** (q-prefix, q-vendor-first, q-holdout, q-isolate). Key positions: a×3, b×4, c×3, d×1. `proofPerDay` is unset, so 2 a day (`lib/shifts/engine.ts:175`). Target (CCAR-P Dec-7 samples, exam-realism.md): stems about 82 words, options about 24, plausible distractors, and a key that isn't systematically the longest.

| id | Concept · code | Stem | Options | Key longest | Correct against the docs? | Action |
|---|---|---|---|---|---|---|
| q-tiers | fit · 2.1 | 70 | 21/18/19/21 | no | yes (scenario figures) | keep (key Sonnet) |
| q-misfit | misfit → fit · 2.1 | 63 | 9/11/10/15 | no | yes | **rewrite on the appeals route (key Opus)**, so the concept's two items have different keys |
| q-prefix | stable · 2.5 | 70 | 20/20/22/20 | **yes** | yes: prefix match, breakpoint after stable content, verify with cache reads | trim the key (below) |
| q-vendor-first | label · 2.5 | 59 | 20/16/17/16 | **yes** | yes, once the stem says three vendors (section 2) | rewrite the options (below); add "three matched requests for three different vendors" |
| q-budget | records · 2.4 | 71 | 22/22/23/22 | no | yes (general practice) | keep |
| q-summary | bulk · 2.4 | 50 | 14/13/13/13 | no | yes, but option b ("a larger max_tokens") is not a choice anyone would weigh | rewrite (below) |
| q-bridge | bulk · 2.4 | 70 | 18/17/18/14 | no (key shortest, also a cue) | yes | lengthen d (below) |
| q-holdout | signed · 2.3 → 4.2 | 44 | 17/11/12/7 | **yes** | yes | rewrite (below) |
| q-draft | draft · 2.3 → 4.2 | 52 | 9/6/12/9 | no (key shortest, at 6) | yes | rewrite (below) |
| q-ci | cache-field · 4.5 | 52 | 10/10/8/6 | no | **arguable as written**: option a's latency check would stop build 53 once its latencies are corrected | rewrite (below) |
| q-isolate | noise-field → cache-field · 4.5 | 43 | 11/10/18/8 | **yes** | yes | rewrite (below) |

### Rewrites (copy to the pack as written; counts checked)

**q-holdout** (signed · 4.2; stem 74; options 18/18/18/18; key a)
> A market's vendor-review service files each vendor record as complete, missing a document, or an approved exception. Its release holdout contains files 11, 12 and 14, all complete, and build 41 scored 100% on it before shipping. In production, build 41 filed file 15 as missing a document, although file 15's blank field is excused by a waiver the market manager signed. Which change to the holdout would have stopped build 41 before release?
- a ✓ "Add file 15 labelled approved exception beside file 16, a blank field with no waiver, labelled missing document." · "Look-alikes on both sides of the boundary turn build 41's rule (every blank is missing) into a failed file."
- b "Add forty more complete files from recent weeks, so the holdout better matches the mix of routine traffic." · "Build 41 files every complete file correctly, so a bigger clean holdout still scores it 100%."
- c "Add files 13 and 16, both blank fields with no waiver, each labelled missing document from its record." · "Only one side of the boundary: a build that files every blank as missing gets both right."
- d "Replace the holdout with a random sample of fifty March files, labelled by the reviewers who handled them." · "Signed waivers are rare in routine traffic, so a random sample may hold none; it measures the mix, not the boundary."
- explanation: "A holdout tests a boundary only if it holds contrastive look-alikes: files that look alike but deserve different outcomes, each labelled from its source record."

**q-draft** (draft · 4.2; stem 70; options 17/16/17/18; key b)
> After build 41, the vendor-review holdout holds file 15 (blank field, signed waiver, labelled approved exception), file 16 (blank field, no waiver, labelled missing document) and file 12 (complete). Build 39, which treats any waiver document on file as approval, still scores 100% on it. File 19 has a blank field and a draft waiver that nobody has signed. Which change lets the holdout catch build 39 before it ships?
- a "Add file 20, a second blank field with a signed waiver, labelled approved exception from its record." · "Build 39 approves signed waivers correctly, so it still scores 100%."
- b ✓ "Add file 19 labelled missing document, because an unsigned draft does not excuse the blank field." · "An unsigned draft is a waiver document that isn't approval. Build 39 approves it and fails the file."
- c "Add file 19 labelled approved exception, because a waiver document is on file for the blank field." · "That labels the draft the way build 39 does, so build 39 still scores 100%."
- d "Count file 15 twice in the score, since signed waivers are the files the service most often misfiles." · "Weighting a file build 39 already gets right changes nothing about its blind spot."

**q-ci** (cache-field · 4.5; stem 86; options 17/17/17/18; key b)
> Builds 52 and 53 of a vendor-review service run on the same model and return answers of about 250 output tokens. CI replays three matched requests for three different vendors, back to back. After the first call, build 52 reads 4,700 tokens from cache; build 53 writes 4,704 tokens to cache on every call, reads none, and its later calls take about 0.28 seconds longer. CI asserts latency_ms of 2,000 or under and passed build 53. Which assertion detects the cause of build 53's spike most directly?
- a "Assert latency_ms of 1,400 or under on calls after the first, since reprocessing the prefix runs slower." · "It flags build 53 here, but latency also moves with load and answer length, so it fails good builds on busy days and never says reuse broke."
- b ✓ "Assert usage.cache_read_input_tokens of at least 1,000 on every matched call after the first in the run." · "Build 52 reads 4,700 tokens from cache on those calls and build 53 reads 0: the field measures reuse itself."
- c "Assert cost_usd of $0.02 or under on every call, matching the per-request limit the manager signed." · "Build 53 costs about $0.015 a call, so a check at the business limit lets a fourfold rise ship, and a cost figure says the bill moved, not why."
- d "Assert usage.input_tokens of 1,000 or under on every call, since a spend rise means more input tokens." · "Build 53's fresh input is slightly lower than build 52's. Its extra spend is in cache_creation_input_tokens, which this check ignores."
- explanation: "Input splits into cache reads, cache writes and fresh input_tokens. A regression in reuse shows in cache reads; assert the field that measures the cause."

**q-misfit** (fit · 2.1; stem 82; options 17/19/18/17; key a)
> A market already runs vendor review on claude-sonnet-5-5. It now adds waiver appeals: a vendor contests a decision, and the manager reads the reply the next day. The manager signs these limits for appeals: at least 97% correct on the appeals holdout, at most $0.05 a request, and p95 under 5 seconds. Candidate runs: claude-opus-5-5 98%, 2.4 s, $0.0072; claude-sonnet-5-5 96%, 1.4 s, $0.0036; claude-haiku-5-5 89%, 0.7 s, $0.0002. Which model should the appeals route run on?
- a ✓ "claude-opus-5-5, the only candidate above the 97% floor, accepting twice Sonnet's price within the $0.05 limit." · "Accuracy is the binding limit here, and Opus's extra cost and latency both stay inside theirs."
- b "claude-sonnet-5-5, as on vendor review, since it is faster and half the price of Opus on every appeal." · "96% is under the 97% floor. A model that fits one route's limits can fail another's."
- c "claude-haiku-5-5 with a longer prompt of worked examples, since it is the cheapest and fastest of the three." · "No run shows examples lifting Haiku from 89% to 97%. Choose on measured results, not on hope."
- d "Run claude-opus-5-5 and claude-sonnet-5-5 on every appeal, and keep an answer only when the two models agree." · "That doubles the cost, agreement isn't measured accuracy, and a disagreement leaves no answer."
- explanation: "Find the limit that binds for this route, rule out every model that breaks any limit, then take the cheapest that's left."

**q-isolate** (cache-field · 4.5; stem 68; options 19/19/21/20; key b)
> A vendor-review route's input spend tripled after a release that changed two things: it moved the vendor and file IDs ahead of the cached policy, and it raised each file's context from about 300 to 6,000 tokens. The model and the output length did not change. Before the next release, the team must show finance how much of the rise each change caused. Which comparison gives that answer?
- a "Compare average latency for the week before and after the release, since slower calls mean more input was processed." · "Latency moves for many reasons and can't split the rise between the two changes."
- b ✓ "Replay matched requests with one change applied at a time and compare cache read, cache creation and input tokens." · "Matched runs change one variable each, and the usage fields show what each change did to reuse and input."
- c "Compare the two months' total bills by vendor, since the vendors with the most files probably drove most of the rise." · "Totals mix volume and both changes together, so neither cause can be separated."
- d "Lower max_tokens on the new build and check whether the monthly bill falls back to its level before the release." · "Output didn't change, so capping it says nothing about where the input spend went."

**q-summary** (bulk · 2.4; stem 70; options 17/19/18/18; key c)
> A vendor-review request sends each file's 6,000-token transcript, which includes withdrawn and superseded entries. To cut cost, the team replaced it with last week's 250-token compacted summary of the file. Afterward, file 15, whose blank field is excused by a signed waiver, W-15, came back as missing a document; the summary never mentions W-15. Each request must stay under $0.02 with p95 under 2 seconds. What should each request carry?
- a "The full transcript again, cached right after the policy, so every entry including W-15 always reaches Claude." · "Each file's transcript differs, so a breakpoint after it writes a new cache entry every time and nothing is reused: four times the records' cost."
- b "The summary, regenerated daily with an instruction to keep every waiver, so it stays short and up to date." · "An instruction makes keeping the waiver likely, not certain, and the summary still isn't the verified record."
- c ✓ "The file's verified records: its active facts, each with its source and status, about 300 tokens per file." · "About 300 tokens that carry W-15's signed, active status, which is what the decision turns on."
- d "Every file in the vendor's folder, so Claude can cross-check W-15 against the vendor's other files and waivers." · "The folder adds 9,000 tokens and other vendors' records the request has no business carrying."

(Option a's rationale no longer says "push p95 past 2 seconds". At the warm path the transcript's p95 is 1.76 s, so the reason is cost and reuse.)

**q-vendor-first**, options (17/18/19/19; key a): a ✓ "In the user message after the breakpoint, so the policy and rubric form one identical cached prefix." · b "Keep it first and give the breakpoint a one-hour TTL, so each vendor's prefix stays cached for longer." · c "Keep a separate copy of the policy and rubric for each vendor, each closed by its own cache breakpoint." · d "Move the breakpoint to the end of the user message, so that the whole request is cached every time." (d is the docs' common mistake; rationale: "A breakpoint on content that changes every request writes a new entry each time, and the lookback only finds earlier writes.")

**q-prefix**, key only (now 20, ties a and b): c ✓ "Move the request ID after the breakpoint so the rubric and examples form a stable prefix, then check cache reads."

**q-bridge**, d only (now 18): ✓ "Retrieve the two defects and their linked inspections with citation links, and leave unrelated records out of context."

After these: median stem about 72 words, mean option about 18, and the key strictly longest in 0 of 11. Within a concept, keys now differ: fit (q-tiers Sonnet, q-misfit Opus); cache-field (q-ci a usage field, q-isolate a matched one-change-at-a-time replay). That is still short of the Dec-7 samples (82 / 24). The next pass should add a compound "decision + trade-off accepted" option to q-tiers and q-budget (exam-realism §6, CCAR-P). q-misfit's key already has one.

**`proofPerDay: 3`** (as the cutting table). Concepts after the merge: q-tiers and q-misfit → `fit`; q-ci and q-isolate → `cache-field`.

---

## 8. Implementation notes

### Files to touch

1. **`lib/missions/packs/market-scales.ts`**
   - `Concept`: drop `misfit` and `noise-field` (keep the ids `fit` and `cache-field` so saved progress still counts). `content.concepts` and `unlockOrder`: `[["stable","label","records","bulk"], ["fit","cache-field"], ["signed","draft"]]`. `rules.kinds`: 8 entries.
   - `Route`: `"sack" | "pan" | "shelf" | "contrast" | "same-side" | "other" | "mislabelled" | ModelId | Field`; drop `grade`, `gauge`, `approved` and `missing`. The model and field route ids are the card's own values.
   - `Field`: add `"input"` (section 4.4); keep `output` in `fieldChecks` for the old panel only.
   - `Weight`: add `limits?: { accuracy: number; price: number; p95: number; label: string }` and `runs?: Record<ModelId, { accuracy: number; p95: number; price: number }>` for fit items (section 4.2's table); `build?: "build 53" | "build 57"` for CI items; `candidates?: readonly { route: Route; entry: TrayEntry; label: string; detail: string }[]` for files (section 4.3's table).
   - `weightFor("fit", pick)`: route `pick % 3`, with its limits and runs, no `model`. `weightFor("cache-field", pick)`: `build` = 53 for even picks, 57 for odd. `normal()` and `big()` deal only `fit` picks ≡ 0 (mod 3) and even `cache-field` picks (March today uses fit 0 and 1 and cache-field 0 and 1: change these to 0 and 3 and to 0 and 2).
   - `correctRoute`: fit → the cheapest model in `item.runs` within `item.limits`; cache-field → `"cache-read"` for 53, `"input"` for 57; signed and draft → `"contrast"`.
   - `requestFor`: `if (isModel(route)) model = route`. `gaugeFor`: `if (isField(route)) return route`. `trayFor(item, route, base)`: remove the item's kind from `base`, then add `item.candidates.find(c => c.route === route)?.entry`. `mislabelled` adds `{ id: item.file, kind: "draft", stamp: "approved" }`.
   - `usage`: build 53's rows and a `"build 57"` entry, as in section 4.4's table. `ciPasses(field, build)` already takes the build key.
   - `weigh()`: `p95 = call(false).seconds` (the warm path; the comment says why: cold calls are under 1% of traffic). Also return `firstPrice = call(true).cost` for the bill. Change `waiverKept` only for its comment ("Cal's runs").
   - `replacedRoute`: `routeFromRecipe(item, build53Recipe)` (move it to the logic file, or import the recipe), so the old system and the old card can't disagree again.
   - `consequence`: the rewordings in section 4; `misplaced` stays for the panel only.
   - Notes and texts: section 2's corrections (`:205`, `:210`, `:220`, `:250`, `:285`, `:673`, `:675`, `:178-181`).
   - `objectives`, the note objectives and `people.why`: section 1.
   - `proofQuestions`: section 7; `content.proofPerDay = 3`.
   - `copy.first` (one cause per symptom): "Claude reviews every vendor file we hold. Since build 53, each review costs four times as much. And our test files passed build 41, which filed file 15's signed waiver as missing."
   - `guide.hand.talk` (each line under 30 words): "Claude reviews every vendor file we hold. Since build 53, our newest version of the reviewer, each review costs four times as much." → "Anything else?" · "Our test files, the ones every build must pass before it goes live, let build 41 through. It filed file 15's signed waiver as missing." → "What do you need from me?" · "Cal and I bring each piece to the counter before it goes to Claude. You decide where it goes, and the scale shows what it costs." → "What counts as balanced?" · "Three limits on every review: 94 of 100 decisions right, $0.02 or less, and 95 of every 100 answered within 2 seconds." → "Open the scales".
   - `guide.hand.goal`: "Put each piece where it belongs, so every review stays inside Inez's limits and our test files catch a faulty build." Steps: "Cal or Inez says what's about to happen." · "Read the thing in the box. More details has the rest." · "Answer the question. The room marks where each answer acts." · "Read what the scale says, then Continue."
   - `day`: `personCents: 0`, `routeCents: {}`, `spendCents: 18000` (Inez's $180), and `brief`, `held` and `missed` from section 6.
2. **`lib/missions/market-scales.ts`**
   - `slots`: section 5's options and labels (drop `no-breakpoint` and `blanks`; add `automatic` and `input`; drop `output` on page 5; four-file trays). `build53Recipe.pan = "records"`.
   - `routeFromRecipe`: fit → `recipe.model`; cache-field → `recipe.gauge`; signed → `recipe.tray === "clean" ? "other" : "contrast"`; draft → `{ pairs: "contrast", "no-draft": "same-side", "draft-approved": "mislabelled", clean: "other" }[recipe.tray]`; label → `"sack"` when `recipe.sack` is `vendor-first` (vendor only) or `automatic` (both IDs); records and bulk → `"sack"` under `context-inside` or `automatic` when carried.
   - **The bill.** Constants with their reasons in comments: `volume = { normal: 1500, big: 45000 }`, `coldStarts = { normal: 10, big: 310 }` ("first review of the day and after lulls of over five minutes"), and `vendorReuse = 0.08` ("150 vendors at about 2.4 reviews a minute: a vendor's next review falls within five minutes about 1 − e^(−5/62) ≈ 8% of the time"). In `playRecipe(recipe, customers, limits, day)`, after `runDay`: `w = weigh(requestOfRecipe(recipe))`; `bill = w.reused ? volume × w.price + coldStarts × (w.firstPrice − w.price) : vendorKeyed(recipe) ? volume × ((1 − vendorReuse) × w.price + vendorReuse × hitPrice) : volume × w.price`, where `vendorKeyed` is `recipe.sack === "vendor-first"` and `hitPrice` is the sound card's warm price on the same model. Spread `bill` over the request-part and model steps as `spendCents`, then recompute the spend goal and `passed`. Without a model, `weigh` returns null: the price is 0, but the request already fails on the grade. Expected bills, checked in Node: sound $165 · build 53 $629 · Opus $331 · Haiku $9 · no breakpoint (stage 1 only) $564 · automatic $676 · context-inside $676 · transcript $678 · summary $161 · folder $948; the normal morning: sound $5.51, build 53 $20.97.
   - `export function playMarch(recipe)` returning `{ result, old, run }`: as `workDay`, but with `old = playRecipe(build53Recipe, …)` and `run.baseline = tallyOf(old)`. Use it in stage 3, and the same for the normal morning.
   - `export function settingAtFault(step, recipe): { setting: Slot; because: string }`: the blame table in section 5.
   - `ScalesScene`: add `view` (section 3) and `build: "build 53" | "build 57"` for the gauge lamp.
3. **`components/scales-desk.tsx`**: under `talkLayout()`, set `data-dock="talk"` and render `TalkHand` with `scalesStory` (functions `sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints`, `rules`, `practise`, and `skillCopy` with the December crosswalk), `TalkCard` (`TalkPlan`) and `TalkMarch` (`TalkDay`), following the night watch's pattern (`night-watch-desk.tsx:21-33`, `:185-215`, `:232-296`, `:299-360`). Keep the old panel for `?work=panel`. Apply the gating fix.
4. **`lib/scene/scales-room.ts`**: the shelf, the candidate files, `scalesPoint`, residents and `drivesResidents`, `placed`, the lamp fix with the build label, per-item limit lamps, `focus`/`zoom` and `view` (section 3). Signature: `buildScalesRoom(kit, scene, room, residents = [])`.
5. **`scripts/check-scales.cjs`**: update it for the new route ids, the merged kinds and the derived bill. Assert: the sound card's March ≤ $180 with at least $10 of headroom; build 53 > $500; every single change to the sound card fails March (the summary card must still fail, on correctness); for each fit route, exactly one model meets all limits; for each CI variant, exactly one of the three stage-1 checks stops the faulty build and all of them pass build 52; for each holdout item, exactly one candidate drops the faulty build below 100%.
6. **`lib/claude/mission-experiences.ts:207-208`**: the "case" wording.
7. **`lib/claude/curriculum/city-guide.ts:33`**: the placement codes.

### Shared kit

Nothing new is required. Everything is desk-local or already exists:
- `RoomChoices` accepts choices without a `place`, which covers the model and CI items.
- `PlanSetting.sample` covers the unmet kinds, and `TalkPlan.onView` covers the camera.
- `limitGuesses`, `closestLimit` and `dayLines` hard-code "for the day", "The budget" and "spend" (`day-kit.ts:13-39`). Write desk-local versions rather than change the shared ones. Optional later: a `words` argument on all three, so the next monthly mission doesn't have to copy them.

### Risks

- **The route change touches every judgement.** `check-scales.cjs` is the safety net: run it before and after. Saved per-kind rules holding `grade`, `gauge`, `approved` or `missing` are filtered out by `parseRules` (`kit.ts:195`). Saved cards holding `no-breakpoint`, `blanks` or `output` fail `optionOf` and parse as an empty line, so the learner rewrites that line: acceptable. Saved shift records for `misfit` and `noise-field` become orphans: `skillKit` tolerates a concept without a note, but check `DayRecap`.
- **Marker crowding.** The sack and pan labels sit 0.4 apart on one pan, the three candidates 0.35 apart, and the shelf may sit at the frame's edge. Check at 1440×900 with the box at the bottom left (`inRoom`).
- **The bill depends on stated traffic.** Volume, cold starts and vendor reuse are scenario constants. Say each in the March brief or More details, and assert the sound card's headroom in the check script.
- **Variants that card days must not deal.** Fit routes 1 and 2 and the build-57 CI item would be judged against a vendor-review card. The plan functions must use only route 0 and even picks; assert it in the check script.

### Word-count targets (count everything visible, the top row included)

| Screen | Now | Target |
|---|---|---|
| Stage 1 opener (person + start) | 31-word line + buttons ≈ 45 | ≤ 50 per hand line |
| Stage 1 work screen | 208 (seven places with hints, the rail, two papers) | ≤ 105: speaker ≈ 22, box ≈ 20, question 8, answers 3 × 11 = 33, top row ≈ 15. The model item is the longest, at about 105 |
| Stage 1 result | outcome + note ≈ 60 | ≤ 70: result ≈ 30, rule ≈ 20, reading line ≈ 10, Continue |
| Stage 2 page | the whole form, 331 | ≤ 120: stepper ≈ 12, line ≈ 22, question ≈ 12, skill line ≈ 12, four options × 12, buttons ≈ 10 |
| Stage 2 result | — | ≤ 110 including the grouped issues |
| Stage 3 before | brief 44 + card + goals ≈ 110 | ≤ 140 |
| Stage 3 end | table + list ≈ 150 | ≤ 110: headline ≈ 16, run line ≈ 15, old line ≈ 28, guess ≈ 12, Inez ≈ 24 |

---

## 9. Response to the critique

**Adopted:** all six blocking items (change list at the top; sections 4.2–4.4, 5, 6), every fact dispute, and these improvements: warm-path p95; the common-mistake citation and the lookback line; automatic caching as a stage-2 option; four-file tray options; "already on the pan" for bulk items; the shelf conflict (resolved by the holdout reframe, since files no longer go on the shelf); the reason the bill check fails in the rule, hint and q-ci; the matched-request and traffic assumptions stated; no "breakpoint" on day-one answers; different keys within each concept; cold-start writes in the bill with a $180 cap.

**Rejected critique:**
- *"March about $670"* (blocking 1's recommendation). Rejected in favour of **$629**. The critic's own fact dispute notes that same-vendor reviews within five minutes would hit the cache. Billing build 53 at $0.0149 on every review would overstate it. The brief models an 8% vendor reuse rate from stated traffic (150 vendors, about 2.4 reviews a minute) and says so.
- *"Make the CI item vary in stage 2 and in March too"* (part of blocking 6). Partly rejected. The card has a single gauge line for "a build like 53", so card-judged days deal only the build-53 variant. Rotating build 57 into March would judge a one-line card against two regressions it can't both cover. The variation lives in stage 1, where the learner decides each item, and in the exam bridge. The same goes for fit routes 1 and 2.
- *"q-ci and q-isolate repeat the same key"* (improvement 10). Not so as written: q-isolate's key is a matched one-change-at-a-time replay, not the cache field. No change beyond the q-ci rewrite.
- *"Relabel the shelf NOT USED or give the tray its own spot"* (improvement 6). Superseded rather than adopted: with the gap-based holdout item, no file goes on the shelf, so "NOT SENT" is now accurate for everything on it.

## 10. Second critique round (2026-12-07)

Two cold critiques; each finding was checked against the code and, for fact claims, the docs. Changes:

- **Surface cues (10).** Every kind now has counter-variants and at least three voices from both speakers: stable (last year's policy, the decision reference), label (the owner's mobile number), records (the full transcript, the waiver rulebook, the owner's mobile, the vendor's unchecked copy), bulk (Inez's note, the rulebook, last year's policy), fit (appeals and inbox lanes, four proposals), signed (build 43's expired waivers, a tray already holding file 15 stamped missing), draft (a tray holding file 19 stamped approved), CI (build 57), lifecycle (five runs). Boxes show facts only (production result, tray stamps, size, what changes), never the build's rule. `check-scales` now learns feature → answer rules (who speaks, words in the line, box fields and values, answer words, the critique's composite size/Changes rules) and fails any above 70% per kind; the strongest is 67% (the majority key). Test-file labels vary in length so the key isn't the longest.
- **Exam (3, 9, 17).** 17 items in new domains (port, library, college, garden centre, tax, courier, housing, pharmacy, insurer, rail, admissions, building plans, support bot, legal intake, procurement, literature review, overnight jobs). `check-scales` bans mission numbers and nouns (vendor, waiver, rulebook, tray, permit, stamp, …) and "case", wants two questions per day-1 concept, and the key never the longest option. Rationales explain; labels no longer carry them.
- **Codes (1, 12).** December crosswalk: v1.1 4.5 → Dec 4.1 (metric dimension), 4.2 → 4.2, and by concept lifecycle 2.6, cache-field 4.1, signed/draft 4.2. v1.1 stays 4.5 for cache-field.
- **Stage 1 copy (4, 5, 7, 11, 15).** The stable result explains 4,700 (policy 3,800 + rubric 900); the records-in-sack miss says where the records belong and that the next review starts from the usual request; the deciding fact sits in the box, not the fold; "on Sonnet 5.5" on the Tokens paper; the vendor miss says "almost never still cached".
- **Stage 2 (6, 16).** Page lines are last week's situations in Cal's voice (no rule recaps); `who` dropped; the CI page explains CI and the three-way input split; option lengths evened.
- **Stage 3 and polish.** "Morning's bill (1,500 reviews)"; "Cal's time"; the guess note says each model, test-file, CI or audit line costs Cal 2 minutes, and `check-scales` asserts March's minutes are 2 × those lines; card-day test-file results name files 15 and 19. The live bar labels the last move. Cal's opening line now reads "Spend jumped fourfold with build 53, and CI let it straight through. March, our busiest month, is next."
- **Room (8).** The camera comes closer for test files and CI; part watch lines point at the beam and limit lamps (the price board is off-frame by hand); Inez reacts to any miss, not only a red lamp.

**Not changed:** effort stays an exam-only idea (q-effort); no stage-1 effort decision was added, since no part of this mission's story turns on it.

## Shared edits

Made during the conversion (2026-12-06), each a targeted in-place edit to this mission's own entries:

- `lib/claude/mission-experiences.ts`, `market-scale`: the arrival and Inez's question no longer say "case bank" or "cost bench" (now "the vendor files" and "the merchant's scales"); Cal's reply says builds 52 and 53 both pass CI's latency check (the current story; output is no longer a CI option).
- `lib/labs/claude/market-scale.ts` and `lib/claude/cases/professional.ts`: the station is now "Merchant's scales" (was "Context and cost bench"), so "Go to the …" and the room heading name the desk's place. `check-labs` asserts the two agree.
- No kit change was needed. Worked around locally in `components/scales-desk.tsx`: the March guess (three limits, including Inez's p95) and its closest-limit check are desk-local, because `limitGuesses`/`closestLimit` in `day-kit.ts` know only staff and spend. `dayLines` and `TalkDay`'s `day` words cover the run lines and goal labels.
- Left for the owner of `lib/labs/claude/market-scale.ts`: the lab's own documents still use "case" (the "Case bank" document, "case 15", "Matched requests replayed · case …"). Only the station name was in scope here.
- `lib/claude/curriculum/city-guide.ts:33` (section 1 asks for `["2.1", "2.4", "2.5", "4.1", "4.6"]`): not changed, it is outside this step's files. It already lists 2.6, which the month-end audit item now trains.

Second round (2026-12-07):

- `lib/claude/mission-experiences.ts`, `market-scale`: Cal's opening line replaced (targeted edit).
- Requested of the kit and shared owners, not made here:
  - Debrief objectives (`lib/claude/cases/professional.ts`, `debriefs.ts`): this mission's list still shows 2.3; it should be 2.1, 2.4, 2.5, 4.2 and 4.5 (Dec 2.1, 2.4, 2.5, 2.6, 4.1, 4.2), and the observation should describe the cache and test-file story.
  - `BuildingRules` in `certification-dialog.tsx` prints the route label ("The one the evidence picks") per kind; it should take a per-kind answer label from the pack.
  - The kit's no-lesson popover note contradicts itself when a concept has a December code but no lesson.
  - TalkPlan's "Your last choice" on replay gives a free run: it should not preselect or mark the earlier pick.
  - `certcity.tsx` picks the guide by URL, preference, then date, so one session can switch codes at midnight on Dec 7 (finding 13); pin the guide at session start.

