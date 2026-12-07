# Conversion brief: plaza-race ("Measure and price the plaza assistant")

Pack `lib/missions/packs/plaza-race.ts` · logic `lib/missions/plaza-race.ts` · desk `components/race-desk.tsx` (+ `race-desk.module.css`) · room `lib/scene/race-room.ts` (registered directly as `race: buildRaceRoom` in `lib/scene/mission-rooms.ts:111`, not through `keyed`, so it receives the whole `RoomReaction` and could receive `residents`, but its signature takes only `(kit, scene, room)` today) · mission id `village-quality-desk` · track `developer-professional` (CCDV-P) · Ballpark Village, "Plaza assistant review table" · people Jordan Ellis (Plaza events coordinator) and Ana Torres (Evaluation and cost lead). Local URL: `/?pathway=developer-professional&mission=village-quality-desk`.

Prepared 2026-11-29 from a read of the pack, logic, desk, room, `scripts/check-race.cjs`, the reference desks (`night-watch-desk.tsx`, `catalog-desk.tsx`, `handover-binder-desk.tsx`), the shared kit in `components/missions/` (`talk-hand.tsx`, `plan-layouts.tsx`, `room-answers.tsx`, `day-kit.ts`, `pack-skills.ts`), `research/mission-map.md`, `research/cutting-table-evaluation.md`, `research/exam-realism.md`, `research/ccdv-p-exam-guide.md` and the sibling brief `research/mission-briefs/fleet-console.md`. Day results come from running the pack's own logic in Node (`playScorecard` on `normalWeek()` and `gameMonth()` with `soundScorecard` and `oldScorecard`, plus all 54 single-line changes), and the exam-item numbers from counting the pack's `proofQuestions` with a script. `node scripts/check-race.cjs` passes today. Nothing was checked in the browser; on-screen word counts are estimated from the source.

**Revision 2 (2026-11-29, after the critic's review).** Docs re-fetched for every disputed fact (effort, prompt caching, batch processing, parallel tool use). What changed:
- **Stage 2 had a positional and a marker tell**: the right option was always (b) and the old way always (a), marked "As today". The scorecard now starts blank, marks no option, puts the right option at a, c, b, c, a, b, and keeps details within 5–8 words (§5). `TalkPlan` renders options in order and doesn't shuffle (`plan-layouts.tsx:203`).
- **Words**: "reading", "the old desk" and "the review table" no longer reach the learner unexplained. The unit is "a plan", and the intro says what the table is. Versions are introduced as the kiosk's instructions. A/B test, resolution, cache breakpoint and time to first token each arrive after a plain version (§4, "Words the learner sees").
- **Days no longer spoil themselves**: `tickets()` keeps an early race and a final race on different versions, and orders early before final and judge before judge-ready. The judge-ready line is a story of a rebuilt grader (§4, "A day never spoils itself"; §4.2).
- **Wrong answers are real misconceptions**: nightly has its own three cost answers (smaller model, batch, streaming); guest swaps the untempting batch for "from the cached guide"; latency's cap proposal is now *lowering* max_tokens; stage 2 pages 3, 5 and 6 get real third options; exam Q4, Q6 and Q12 lose their straw men.
- **The cache item says who is waiting** ("a guest's live question"), so the batch answer is wrong on what is shown (§4.4).
- **Effort and caching are taught as real latency levers**: the low-effort consequence loses its stake and its "answers got worse" claim. Latency's More details says when a cached start or lower effort is the fix. New exam Q13 has a cache checkpoint as the right TTFT fix (§4.5, §7).
- **Adopted improvements**: one judge seed with an order bias (position bias, the guide's sample 2) and one 88% judge measured before a model swap (drift) (§4.2). No "The old desk's plan." detail, and a neutral "Yes. Call it now". Stage 3's guess is about something stage 1 never totalled. Harm is shown on a guest (§3). Exact More details lines (cache write 1.25×/2×, "first words are ready", batch timing). Q2, Q3, Q8, Q10 and Q12 stems are fixed. Spend is called a secondary goal.
- **Rejected or partly rejected**: see "Rejected critique" at the end.

---

## 1. Value verdict: **ok** (strong after conversion)

### What it trains

CCDV-P has one guide (v1.0, November 2026). It has no December 7 revision (`lib/claude/december-blueprints.ts:9` excludes `developer-professional` from `UpdatedTrack`), so the crosswalk is the identity. Do **not** pass `december` in `SkillCopy`; the skill strip will show "Exam guide v1.0 · November 2026" and lesson links resolve on the pack codes directly (`pack-skills.ts`, `lessonCode` returns the code when `dated` is false).

| Pack code | Guide code (v1.0, the only one) | Guide objective name (`lib/claude/tracks/developer-professional.ts`) | Kinds in this mission |
|---|---|---|---|
| 5.1 | 5.1 | Evaluation System Design | suite |
| 5.2 | 5.2 | LLM-as-Judge Engineering | judge, judge-ready |
| 5.3 | 5.3 | Online Quality Measurement | early, final |
| 6.1 | 6.1 | Cost Architecture at Scale | cache, nightly |
| 6.2 | 6.2 | Latency Engineering | latency, guest |

Five of CCDV-P's 25 skill statements: all of Domain 5 (12%) and Domain 6 (8%), about 20% of the scored items (12 of 60 on CertCity's form counts, `developerProfessionalScores` = 7 + 5). The premise is squarely on-blueprint: the guide's own sample question 2 (a pairwise judge that gates releases, agrees with humans "only slightly more than half the time", every candidate passes) is this mission's judge kind, and its suite kind is the same scenario's other half (a gate every candidate passes).

What each objective is trained on (one strand each, the rest only in exam questions):
- 5.1 saturation and coverage of a golden set, per-slice thresholds, a regression set. Not trained: contamination, CI/CD gate wiring, retrieval precision and groundedness metrics.
- 5.2 calibration against human labels, length (verbosity) bias, position bias (one side-by-side seed, `J-209`), judge drift across model versions (one seed, `J-212`, plus proof Q4), gating authority after calibration. Not trained: inter-rater reliability.
- 5.3 A/B sample size, traffic mix, pre-registered metric (no peeking). Only in a proof question: live-traffic sampling and metric choice by task type.
- 6.1 cache diagnostics (a variable prefix kills `cache_read_input_tokens`), batch-versus-realtime economics. Not trained: model routing and cascades, cost forecasting, per-tenant budgets (a new proof question adds routing).
- 6.2 time to first token versus total latency, streaming. Effort tuning and cache checkpointing are named as real latency levers in the latency item (when Claude itself is slow to start), and are the right answer or the corrected rationale in proof Q9 and Q13. Parallel tool execution appears only in proof Q12. All four techniques the guide's 6.2 statement lists now appear somewhere, and none is taught as useless.

### What a learner gets that a practice question does not

- **Watching an early lead reverse.** The big screen draws the A/B race day by day with a green weekend band and a checkered sample line. Ship v4 on its half-point lead after two weekdays and the screen plays on to Sunday: the red line drops under the white one once event-day traffic arrives, stamped "LEAD REVERSED AFTER SHIP". Measured in the pack: v4 82.1 → 80.8 and v6 82.6 → 81.0 at the line; v8 82.0 → 84.0 really is better. A practice question can say "the lead was noise"; the room shows the same chart turn, and shows that shipping v8 early was still a bad call even though it held.
- **A gate that passes everything, then the same candidate sliced.** The box score shows `v5 · Opening week · 120 items · 99`. Refresh the suite and the same v5 reads Tickets 96, Food 94, Parking 95, Event-day **74** against a 90 floor, with a red ✕. The aggregate hiding a slice is visible as one red number in an otherwise white column.
- **A judge you can see disagree.** Eight transcripts on the judges' table, the judge's paddle behind the staff's: they match or a red bar marks a clash, the big paddles are long answers, and a balance tips toward LONG. The agreement bar falls short of the notch at 85%.
- **The cache as a physical order.** Four blocks on the prompt rail: TIME, VENUE GUIDE 12,000, the red cache mark, GUEST Q. The fix slides TIME behind the mark and the CACHE crate's seal lights; the REUSED gauge fills from 0.3% to 97%.
- **One month, beside the old desk.** On the pack's logic the old desk (go ahead with whatever is proposed) gets 5 of 30 right, ships 15 worse changes, owes 81 minutes against 26 and spends $1,800 against $1,560; the sound scorecard gets 30 of 30, 0 worse changes, 23 minutes, $1,500. Every one of the 54 single-line changes to the sound scorecard fails the month (`check-race.cjs` asserts it).

### What is missing or weak

1. **Stage 1 is a lookup among seven calls.** Every reading offers all seven routes in three groups (`race-desk.tsx:183-190`, `callGroups` in `lib/missions/plaza-race.ts:33-37`), each with a hint that half-names the lesson ("Recent plaza items per slice, a regression set, a threshold for each slice"). On any item four or five are plainly irrelevant (batching for a judge proposal, refreshing the suite for a guest at the kiosk). That breaks design rule 2. The fixed vocabulary is not the lesson here: the lesson is accepting or overriding a proposal, item by item.
2. **"Go ahead" is right on only two of nine kinds, and neither is met on day one.** `unlockOrder` (`packs/plaza-race.ts:550`) opens with guest, suite, early, cache: four overrides. A day-one learner learns "never accept the proposal", which is exactly the wrong habit for `final` and `judge-ready` (and the exam punishes over-gating too, D10 in `exam-realism.md`). **Change:** `[["early", "final", "suite", "guest"], ["judge", "judge-ready", "cache"], ["latency", "nightly"]]`, so each look-alike pair arrives together and day one holds one item where going ahead is right. Revision 2: `tickets()` also keeps the two kinds of a pair from spoiling each other on one day (§4, "A day never spoils itself").
3. **Words.** Two jargon layers at once (rule 3): "slice", "gate", "regression set", "cache breakpoint", "p95 time to first token", "pre-registered metric", "Message Batches" all sit on the first work screen as button hints, and "the old desk", "a reading" and "the review table" are never explained. The first work screen today is about 330 words on day one (the guide card expanded, five queue chips, six facts, the proposal, two papers, the prompt, seven buttons with hints, the line score) and about 250 after, against a 110-word target.
4. **Nobody speaks per item.** The line under a chip is the arrival line ("Week 2 · Tue", "v5 scored 99% on the release suite. Ready to gate?"); the ActionPrompt then asks "Go ahead as proposed, or make another call?" for every kind. Readings come from Jordan, an events coordinator, even for the judge and the release suite.
5. **Facts that teach something false or muddled** (details in §2): the latency note says low effort and fast mode "don't make the first word appear sooner" in general (the docs list effort as a latency lever, and fast mode does speed output); the guest note and a proof rationale say a batch "can take an hour" (most finish within an hour, the limit is 24 hours); "Stream it, prefix cached" bundles two techniques and the spend model gives streaming a $30 saving per item (`packs/plaza-race.ts:720`), so the big day rewards streaming for money; "Judge model: not pinned" no longer means anything for current model IDs; "p95 time to first token 6.1 s" with streaming off conflates the API's first token with the first word on screen.
6. **The A/B plan has no decision rule.** "Decide by the pre-registered metric" (`:111`, `:677`) with v4 at 80.8 against v3 at 81.9 at the line: the plan never says what margin ships a version, so "v3 wins" reads like a coin toss decided after looking. **Change:** the plan says "switch only if the new version leads by 2 points or more at the line". At 6,000 conversations (3,000 an arm, resolution about 82%) the 95% noise band on a difference is ±1.9 points, so 2 points is the honest margin; v8's 2.3 clears it, v4 and v6 trail.
7. **The month's story contradicts itself.** The v5-against-v6 race (`AB-311`, `AB-314`, `AB-319`) has v5 as the live version, but v5 is the suite candidate the sound gate stopped (`R-105`). And `AB-314` (3 weekdays) is dated Week 3 · Mon while its line, `AB-319`, is Week 3 · Thu (`monthPlan`, `:582-591`). **Change:** make the live version v3 in all three, date `AB-314` Week 2 · Thu and `AB-319` Week 3 · Mon (move the Week 3 · Mon `early` slot to Week 2 · Thu).
8. **Stage 2 is stage 1 again**: nine rows of the same seven chips on one scroll, starting empty (`race-desk.tsx:255-273`); five of nine kinds are unseen after day one. A failure shows the concept note and "Your scorecard, <row>: <call>", not what the setting should have been.
9. **Stage 3 is watched**, with a table of five rows at the end and no decision before it.
10. **The exam bridge is short and keyed by length** (§7): 10 items, median stem 46 words against the CCDV-P samples' 77, options 10.2 words against 20.5, the correct option strictly the longest in **10 of 10**. One rationale is wrong (batches "up to an hour").
11. **The room is a set of instruments nobody works.** Jordan and Ana stand on the interior's generic loop; the guest at the kiosk vanishes when they "leave". The room has no `focus()`/`zoom`, only a point light, and its front instruments (stopwatch, kiosk, rail, bins at z 3.4–3.95) are the nearest to the camera, which in layout A is where the box sits.

The premise and all nine kinds are on-blueprint and worth keeping. No kind should be cut. The two kinds where going ahead is right are what make this mission better than a quiz about "best practices": the learner has to recognise when the evidence is in.

---

## 2. Fact check

Verdicts against official docs, fetched 2026-11-29. "Scenario" means a fictional fact about the plaza, fine as long as it is not worded as a fact about Claude. Statistical claims were computed (standard error of a difference of two proportions, p ≈ 0.82).

| # | Claim | Where | Verdict | Source | Corrected wording |
|---|---|---|---|---|---|
| 1 | The cache matches an exact prefix; a per-request timestamp before the guide makes every prefix new, so `cache_read_input_tokens` stays near zero | pack `:149`, `:620-621`, `:347`; proof `prefix` `:475-483`; room rail | correct | https://platform.claude.com/docs/en/build-with-claude/prompt-caching ("Cache hits require 100 percent identical prompt segments … up to and including the block marked with cache control"; "Changes at each level invalidate that level and all subsequent levels") | Keep. In plain words: "Claude's cache reuses a start that is exactly the same each time." |
| 2 | Prefix order is tools, then system, then messages | not stated; needed for the breakpoint lesson | correct | same page ("tools, system, and messages (in that order)") | Add to the cache kind's More details: "The cache reads from the top: tools, then the system prompt, then the messages." |
| 3 | `cache_creation_input_tokens` near the guide's size on every request means a write every time | proof `prefix` `:475` | correct | same page (`cache_creation_input_tokens`: "tokens written to the cache when creating a new entry"; `cache_read_input_tokens`: "retrieved from the cache") | Keep. |
| 4 | A cache read makes the guide cost "a fraction" | pack `:347` | correct, imprecise | same page ("Cache read tokens are 0.1 times the base input tokens price"; 0.05× on Opus 5.5 and Sonnet 5.5, 0.025× on Fable 5.2/5.1); writes 1.25× (5 min) or 2× (1 h) | "…so the guide costs a tenth of its price or less." More details must give both write prices: "Writing to it costs 1.25 times (5-minute cache) or 2 times (1-hour cache)" (same page: "Cache write tokens with a 5-minute TTL are 1.25 times the base input tokens price"; "Cache write tokens with a 1-hour TTL are 2 times the base input tokens price"). |
| 5 | A one-hour TTL can't help a prefix that never matches | proof `prefix` d `:481` | correct | same page (TTL governs lifetime; hits still need an identical prefix) | Keep. |
| 6 | Cards say "Cache reads: cache_read_input_tokens 0.3% of input" | pack `:621`, logic reuse `.003` | wording | same page (the field is a token count; `total_input_tokens = cache_read + cache_creation + input_tokens`) | "Reused from cache: 0.3% of input tokens (cache_read_input_tokens ÷ all input tokens)". |
| 7 | Message Batches cost half | pack `:97`, `:159`, `:375`, proof `batch`, `kiosk`; room "BATCH · ½" | correct | https://platform.claude.com/docs/en/build-with-claude/batch-processing ("reducing costs by 50 percent"); https://platform.claude.com/docs/en/models/overview ("Batch API requests are 50% off") | Keep. |
| 8 | "A batch is half price but can take an hour" / "Batch results can take up to an hour" | pack `:164`, `:351` ("waited up to an hour"), proof `kiosk` a `:513` | **wrong** | batch-processing page ("most batches completing within 1 hour. You can access batch results when all messages have completed or after 24 hours, whichever comes first. Batches expire if processing does not complete within 24 hours") | "Most batches finish within an hour, but one can take up to 24, and no answer comes back until the batch ends." `:351`: "Guests waited for answers that came back long after they'd left." |
| 9 | Batch results "within hours" / ready before 7:00 | pack `:97`, `:375`; room "answer within hours" `race-room.ts:363` | correct (scenario for the deadline) | batch-processing page | Hint: "Half price; most finish within an hour." Nightly right text: "…in one batch at midnight, half price, and were back long before 7:00" (a scenario outcome, not a promise). No line may present a deadline as guaranteed: the page also says "processing might be slowed down based on current demand … you might see more requests expiring after 24 hours". |
| 10 | Streaming shows words as they're written | pack `:96`, `:153-155`, `:360`, `:386` | correct | https://platform.claude.com/docs/en/build-with-claude/streaming (`"stream": true` "to incrementally stream the response using server-sent events"); https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency ("start sending back its response before the full output is complete … significantly improve the perceived responsiveness") | Keep. |
| 11 | "Stream it, prefix cached" as one move; stream right texts say "from the cached guide" | pack `:96`, `:153`, `:360`, `:386`, `:165` examTerm | muddled | prompt-caching page ("You generally see improved time-to-first-token for long documents"; "Prompt caching has no effect on output token generation") | Separate them. The stream answer is "Show the words as Claude writes them"; right texts drop "from the cached guide" unless the cache kind was fixed earlier in the day. |
| 12 | Streaming saves money (spend model `routeCents.stream: -3000`) | pack `:720` | **wrong** (model) | streaming page (no price change; pricing is per token) and the pack's own text `:352` "Streaming moved the first word, not the bill" | `routeCents: { refresh: 2000, calibrate: 2000, layout: -6000, batch: -4000 }` (no `stream`), `limits.spendCents: 160000`. Re-run `check-race.cjs` (§8). |
| 13 | "p95 time to first token 6.1 s", "Total time within target", "Streaming off" | pack `:153-155`, `:624`, `:530` | muddled | reduce-latency page (TTFT "measures the time it takes for the model to generate the first token of the response, from when the prompt was sent") | With streaming off the model's first token can be fast while the screen shows nothing. Show both: "Claude's first words are ready after 1.2 s" (new seed field `firstToken`; worded about visible text, since on current models adaptive thinking can come before it) and "First words on the kiosk: 6.1 s (p95)". The proof item `ttft` already has this shape. |
| 14 | "Low effort, a bigger max_tokens or fast mode don't make the first word appear sooner" | pack `:154` (also `lib/claude/developer-professional-missions.ts:62`, `lib/claude/cases/developer-professional.ts:325` "Effort is the main latency lever" listed as a misconception) | **overstated** | https://platform.claude.com/docs/en/build-with-claude/effort ("lower it … optimizing for speed and cost while accepting some reduction in capability"; "When latency matters … low effort can significantly reduce response times and costs"; Haiku 5.5: "Effort is the main control for how much the model thinks, and with it quality, latency, and cost") | "Here the kiosk holds every word until the reply ends. Lower effort can make replies quicker; it still shows nothing until the end." Revision 2: the low-effort consequence drops "some answers got worse" and `stake = true`. The same page recommends low effort for exactly this workload: Sonnet 5.5 "For chat and other latency-sensitive work, start with `medium` or `low`"; Haiku 5.5 "Use `low` … for chat, short tool tasks, and simple, high-volume requests"; best practice 2 "When latency matters or tasks are straightforward, low effort can significantly reduce response times and costs". Quality loss is only "some reduction in capability" in general, checked by evals ("Step down to `medium` or `low` where your evals show quality holds", Fable 5.2). Fix the two legacy lines too (the cases line is not a misconception). |
| 15 | Fast mode speeds output, not the first word, at a higher price | pack `:116`, `:363`; proof `ttft` d | correct | https://platform.claude.com/docs/en/build-with-claude/fast-mode ("up to 2.5x higher output tokens per second at premium pricing"; "Speed benefits are focused on output tokens per second (OTPS), not time to first token (TTFT)"; available on Fable 5.2, Mythos 5.2, Opus 5.5; research preview on Opus 5) | Keep; "Fast mode writes faster, at a higher price, but the kiosk still waited for the whole reply." |
| 16 | `max_tokens` changes how long a reply may be, not when it starts | pack `:362`, proof `ttft` b | correct | reduce-latency page ("Use the max_tokens parameter to set a hard limit … the API cuts it off") | Keep. |
| 17 | A cached prefix helps the model start sooner | proof `ttft` explanation `:507`; pack `:365` | correct | prompt-caching page ("improved time-to-first-token for long documents") | Keep. |
| 18 | An LLM judge gates only after agreeing with human labels on held-out data at a level agreed in advance | pack `:129`, `:134`, `:292`, proof `judge-agreement` | correct (guide + docs) | CCDV-P guide 5.2 and sample 2 rationale (`research/ccdv-p-exam-guide.md` §3, §5: "withhold gating authority until agreement is acceptable"); https://platform.claude.com/docs/en/test-and-evaluate/develop-tests ("LLM-based grading: … Test to ensure reliability first, then scale"; "Have detailed, clear rubrics") | Keep. |
| 19 | "At 58% agreement the judge's verdicts are close to chance" | pack `:129`, `:297`, proof `:429`; `developer-professional-missions.ts:59`; `cases/developer-professional.ts:302` | imprecise | computed: on pass/fail a coin flip agrees 50% whatever the pass rate; raw agreement also flatters a judge that passes almost everything (chance-corrected agreement, Cohen's kappa: https://en.wikipedia.org/wiki/Cohen%27s_kappa) | "58% is barely better than flipping a coin (50%)." Add the exam term to More details: "Raw agreement can flatter a grader that passes nearly everything; the exam's term is chance-corrected agreement (Cohen's kappa)." |
| 20 | LLM judges prefer longer answers | pack `:129`, `:609`, room balance | correct (research) | Zheng et al. 2023, "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena" (verbosity and position bias): https://arxiv.org/abs/2306.05685; CCDV-P guide 5.2 ("bias and position effects") | Keep. The docs themselves are silent on length bias (unverified in Anthropic docs). |
| 21 | "Judge model: not pinned" / "pinned" | pack `:134`, `:610`, proof `:435`, `:442` | outdated | https://platform.claude.com/docs/en/models/overview ("Every Claude model ID is a pinned snapshot, including the dateless IDs used from the 4.6 generation on") | Fact line: "Grading model: swapped whenever a newer one comes out" (judge) / "kept on one model; re-checked before any change" (judge-ready). The note: "kept on one model ID". |
| 22 | Use a different model to grade than the one that wrote the answer | not claimed | n/a | develop-tests page ("Generally best practice to evaluate with a different model from the one used to generate the evaluated output") | Optional More-details line for judge kinds. |
| 23 | Half a point after two weekdays with 2-point daily swings is noise | pack `:139`, `:320`, proof `early-lead` | correct | computed: 1,700 conversations, 850 an arm, p ≈ .82 → SE of the difference ≈ 1.86 points, 95% band ±3.6; at 2,500 ±3.0; at 6,000 ±1.9 (https://en.wikipedia.org/wiki/Two-proportion_Z-test); stopping when a lead appears inflates false positives (Evan Miller, "How Not To Run an A/B Test": https://www.evanmiller.org/how-not-to-run-an-ab-test.html) | Put the number in More details: "At this size, a lead under about 3.6 points can be luck." |
| 24 | "The pre-registered rule keeps v3 / ships v8" | pack `:336`, `:111` | incomplete | as #23 | A/B plan paper: "Pre-registered: resolution decides. 6,000 conversations over a full week. Switch only if the new version leads by 2 points or more at the line." Right text: "v4 didn't lead by 2 points (80.8% against 81.9%), so v3 stays." |
| 25 | Thumbs-up clicks are sparse and skewed | pack `:322`, proof `early-lead` c, `feedback` | correct (general practice) | CCDV-P guide 5.3 ("feedback loops, and metric selection matched to task type"); Anthropic docs silent (unverified) | Keep. |
| 26 | A saturated suite can't tell candidates apart; refresh by slice, keep a regression set, threshold each slice | pack `:124`, `:276`, proofs `saturated`, `slice-floor` | correct | CCDV-P guide 5.1 ("maintaining suite validity over time against contamination, saturation, and coverage gaps"); develop-tests page ("Design evals that mirror your real-world task distribution") | Keep. |
| 27 | Raising the bar or adding look-alikes measures the same old mix | pack `:124`, `:278-279` | correct | develop-tests page (real-world distribution) | Keep. |
| 28 | Interactive requests stream; batch only work that can wait | pack `:165`, proof `kiosk`, `batch` | correct | batch-processing page ("tasks that do not require immediate responses") | Keep. |
| 29 | Fast mode is not available with the Batch API | not claimed | n/a | fast-mode page ("Fast mode is not available with the Batch API") | Optional distractor material for the new 6.2 item; not needed. |
| 30 | Independent tool calls can run in parallel and return together | new proof item (§7) | correct | https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use ("By default, Claude may call multiple tools in a single response"; "Independent, read-only operations are usually safe to run in parallel for lower latency"; "every tool result returns in a single user message") | Use as written in §7 Q12. |
| 31 | Routing by difficulty to a smaller model is an accepted cost lever | new proof item; the cache kind's "smaller model" distractor | correct | CCDV-P guide 6.1 ("model routing and cascades across the Claude model family"); reduce-latency page ("choose the model that best fits your needs in terms of speed and output quality") | The cache distractor must say "every request" (a blanket swap), and the cache rule must not imply small models are bad: "Fix the waste first; route to a smaller model only where an eval shows it holds." |
| 32 | 12,000-token guide is cacheable | pack `:87` | correct | prompt-caching page (minimum 512–4,096 tokens by model) | Keep. |
| 33 | Automatic caching exists (top-level `cache_control`) | not claimed | n/a | prompt-caching page ("Add a single cache_control field at the top level … The system automatically applies the cache breakpoint to the last cacheable block") | Do not teach that a manual breakpoint is required. The lesson is unchanged: a timestamp before the guide still breaks the prefix either way. |
| 34 | The 2 s target, 85% agreed level, 90% event-day floor, $1,560 budget, 120 opening-week items | pack `:85-88`, `:638` | scenario | — | Keep (budget to $1,600 with #12). |
| 35 | Lower effort makes replies shorter | proof Q9 b (distractor premise) | **wrong premise** (fine in a distractor; the rationale corrects it) | effort page (Fable 5.2: "Effort barely changes how long the model's replies are"; Opus 5: "changing effort does not reliably shorten responses"; effort "affects all tokens", but mainly thinking) | Q9 b now says "so less thinking happens"; rationale "Lower effort mainly trims thinking and can speed replies, but the screen still waits for the whole reply." |
| 36 | Caching is a real latency lever (TTFT on long prompts) | latency More details, latency·layout and guest·layout consequences, proof Q13 | correct | prompt-caching page ("You generally see improved time-to-first-token for long documents"; pre-warming "lowering time-to-first-token (TTFT) for latency-sensitive applications"); CCDV-P 6.2 lists "cache checkpointing" | Revision 1 made caching wrong on latency everywhere (stage 1, Q9, Q12), which taught a false rule in total. Revision 2 says in the consequences that caching helps a slow start, and Q13 makes it the right answer. |
| 37 | Parallel tool use is on by default; it is turned off with `disable_parallel_tool_use: true` inside `tool_choice`; results go back in one user message | proof Q12 | correct | https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use ("Parallel tool use is on by default. To turn it off, set `disable_parallel_tool_use: true` inside the `tool_choice` object"; "every tool result returns in a single user message"; "Independent, read-only operations are usually safe to run in parallel for lower latency") | Q12's stem now says why the calls ran in sequence (the flag, left over from an older tool) and uses 6.5 s against a 4 s target, so (d) clearly meets it (1.5 s of tools plus about 2 s of model turns). |
| 38 | Pairwise LLM judges favour the answer shown first (position bias) | judge seed `J-209` | correct (research + guide) | Zheng et al. 2023 (https://arxiv.org/abs/2306.05685, "position bias"); CCDV-P guide 5.2 ("bias and position effects") and sample 2 (a pairwise judge that favours the first-shown response). Anthropic docs are silent on it (develop-tests page checked: unverified in Anthropic docs) | The fix it teaches (show each pair both ways round, measure again) is standard practice from the same paper. |
| 39 | A new judge model needs re-measuring before it gates (drift) | judge seed `J-212`, proof Q4 | correct (guide) | CCDV-P guide 5.2 ("judge drift across model versions"); https://platform.claude.com/docs/en/test-and-evaluate/develop-tests ("Test to ensure reliability first, then scale") | Keep. |

---

## 3. What the room shows and must keep

### The mission's way of answering

Way 2 in the synthesis ("one vocabulary of 5–7 moves for every item"), but the vocabulary is not the lesson: the lesson is **accept or override a proposal**. Every plan arrives with what the team is about to do, and the learner either lets it go ahead or replaces it. Convert it the way the recipe says for way 2: a question per kind, three answers drawn from the pack's own routes, no "Something else". Keep the accept-or-override shape inside the three answers: **every item has exactly one "Yes, go ahead" answer (route `ship`, worded as that item's proposal) and two "Not yet / instead" answers**. Two kinds (`final`, `judge-ready`) have "Yes" right. Because of that imbalance, the "Yes" answer carries no tell: no "old desk" detail, a neutral label where the kind is a right "Yes", and a slot that rotates (§4).

The answers are not places, so no `RoomChoices` and no `inRoom`. The box stays at the bottom with the room above it; the room shows where the call acts and then what it did.

### What the room carries of the lesson (keep all of it)

| Instrument | Kinds | What it shows before the call | What it shows after | Must survive |
|---|---|---|---|---|
| Big screen, box score | suite | `v5 · Opening week · 120 items · 99`, "AWAITING THE CALL" | refresh: five slices with Event-day 74 ✕ under a 90 floor, "GATE STOPPED V5"; otherwise "SHIPPED · EVENT-DAY WORSE" with the event-day row added | the red slice in a white column |
| Big screen, race | early, final | two lines Mon→readout day, weekend band, sample line | wait: plays to Sunday, "AT THE LINE: V3 LEADS"; ship early: amber "SHIPPED" marker, then "LEAD REVERSED AFTER SHIP" (or "SHIPPED EARLY" when it held) | the reversal, played forward, whichever call was made |
| Judges' table | judge, judge-ready | eight paddle pairs, clash bars, big paddles for long answers, agreement bar against the 85% notch (neutral colour until the call), the LONG/SHORT balance. Revision 2: on the side-by-side seed (`J-209`, `mode: "pairs"`) the balance reads FIRST/SECOND and tips toward FIRST; on the drift seed (`J-212`) the bar carries a small "MEASURED ON OLD MODEL" tag and a new, empty bar under it labelled "NEW MODEL: NOT MEASURED" | GATE lamp: green (gating), amber (advising), flashing red (gating unmeasured); bar turns green or red | the bar short of the notch, the balance tipped |
| Prompt rail + CACHE crate + REUSED gauge | cache | TIME · VENUE GUIDE 12,000 · REUSE ▌ · GUEST Q (revision 2 labels the red block "REUSE", matching the words on screen) | layout: blocks slide to GUIDE · ▌ · TIME · Q, seal lights, gauge to 97%; halve: the guide block shrinks | the blocks sliding into order |
| BATCH · ½ bin and LIVE · FULL tray | nightly | — | an envelope lands in one or the other | the two piles over a day |
| FIRST WORD stopwatch | latency (and guest when streaming starts) | 6.1 s, red, "WHOLE REPLY" | stream: 1.4 s green "STREAMING"; batch: "60+ s" off the dial | the needle crossing the 2 s red line |
| ASK THE PLAZA kiosk + guest | guest (and the harm of suite, judge and cache ships) | the guest at the kiosk, "…" | streaming "Words arriving… first word in 1.4 s"; blank "(blank for 6 s)"; cached-but-whole "(blank for 5 s)"; queued "Queued in a batch" (cache·batch only) | the blank screen |
| Siren on the screen frame | all | — | flashes when a worse change reaches guests | — |

### The people's actions (none today; add them)

The room should take `residents` (Jordan is `residents[0]`, Ana `residents[1]` per the interior) and set `drivesResidents: true`, copying the catalog room's `Stop` / `turnToward` / `walk` pattern (`lib/scene/catalog-room.ts:330-400`; clips `Idle_Loop`, `Idle_Talking_Loop`, `Walk_Loop` from `lib/scene/actors.ts`).

- **Who brings what** (matches the new speakers in §4): Ana brings suite, judge, judge-ready, cache, nightly; Jordan brings early, final, latency, guest.
- **On arrival** (a new `current` reading): the bringer walks to the instrument and faces it: Ana to (2.0, −2.3) facing the screen for suite, to (0.7, 1.25) behind the judges' table for judge kinds, to (4.6, 2.9) at the rail for cache, to (2.85, 3.1) at the bins for nightly; Jordan to (1.0, −2.1) facing the screen for early/final, to (−1.45, 2.8) beside the stopwatch for latency, to (−1.05, 3.3) beside the kiosk for guest. The other person keeps working at their desk (`Idle_Talking_Loop` when the speaker is talking).
- **On the result** (`latest.id` changes): right → the bringer turns to the camera with `Idle_Talking_Loop` for 1.5 s (a nod); harm (`latest.harm`) → both turn to the siren for 1.6 s.
- **The guest** walks up to the kiosk from (−0.55, 5.6) on a guest item and waits; on `blank` or `queued` they turn and **walk off** toward (−2.4, 5.6) instead of disappearing (`guest.visible = false` today in `apply`); on `streaming` they lean in (stay, `Idle_Talking_Loop`).
- **Harm shown on a person (revision 2).** When a worse change reaches guests (`latest.harm`, any kind), a guest walks up to the kiosk and asks an event-day question. The kiosk shows a long answer with a red ✕ stamped on it ("Bag check is at Gate C" when it's Gate A). The guest frowns, shakes their head (`Idle_Talking_Loop` turned toward the screen for 1.2 s) and walks off toward (−2.4, 5.6). This applies to suite·ship, judge·ship and cache·ship (smaller model or half guide) as well, so the gate lamp or the screen row is never the only sign of harm. The siren still flashes.
- **Game weekend** (stage 3, `when` starts with "Game"): two extra guests queue at the kiosk (`makePerson` copies), so the busiest moment is visibly busy.

### What must survive the conversion

- Every kind's consequence on its own instrument, including after a wrong call (the reversal plays forward either way; the slice table appears only when the suite is refreshed, and the "after release" event-day row appears when it shipped).
- The neutral agreement bar until the call (colour would answer the question).
- Stage 2's run playing the week onto the instruments (`useDayScene`), now driven by the `TalkPlan` run, and stage 3's month.
- A camera that comes to the instrument: add `focus: () => focusPoints[state.focus]` and `zoom: 1.7` to the room's return so the interior's camera follows the work; verify at 1440×900 that the kiosk, stopwatch and rail (z 3.4–3.95, front of the room) are not under the box.

---

## 4. Stage 1 design (by hand, `TalkHand` with a `HandStory<Reading>`)

### Words the learner sees (revision 2)

The code type stays `Reading`, but the learner never sees "reading", "the old desk" or "the review table" unexplained. The unit on screen is **a plan**: something the plaza team is about to do (ship a version, call a test, cut the bill, send an answer). The table is explained in the intro. "The old desk" is gone from stage 1; in stage 3 it is "the table as it ran before you (yes to every plan)", introduced in Jordan's briefing as "Until now the table said yes to every plan." Every version name is introduced as instructions on first use ("v5, the kiosk's new instructions"), and fades to the exam's term in the suite rule ("candidate prompt release"). Other plain-first terms: "two versions racing (A/B test)", "solved without staff (resolution rate)", "the reuse mark (cache breakpoint)", "the grading model (LLM judge)", "first words on screen (time to first token)".

Rename in the pack's learner-facing copy: "readings" → "plans" (`day.brief`, `arrivalLine`, `guide`, `copy`), "cache mark" → "reuse mark" (fact lines and the room rail's red block label, `race-room.ts`: "REUSE ▌").

### Shared shape

- `title` "The review table"; `open` "Start today's plans"; `nextLabel` "Next plan".
- `intro` (23 words): "Plaza kiosks answer guests' questions with Claude. Every plan to change them stops at this table first. Let it go ahead, or choose better."
- `returning`: "More plans on the table. Same job: let each one go ahead, or choose better."
- `conceptOf: (reading) => reading.kind`.
- `speaker`: per kind below (Ana or Jordan, from the pack people). Change `fromOf` (`packs/plaza-race.ts:229`) to `kind === "early" || kind === "final" || kind === "latency" || kind === "guest" ? "jordan" : "ana"` and `people.why` to `(kind) => kind === "guest" || kind === "latency" ? jordan : ana` (Ana explains measurement and cost; Jordan explains what guests feel). The ticket's `customer` for a guest stays the guest's name (the queue row), but the speaker is Jordan.
- `box`: `{ kind, headline, lines: facts (≤ 2), papersLabel: "More details", papers: [...] }` per kind below. Papers always end with the shortened service targets: "First words within 2 s. Quality must not drop to save money. The grading model may decide releases only at 85% agreement with staff. A/B tests run to their planned size."
- `question`, `answers` (3 each, `Choice & { route }`), `hints` (2), `rightRule`, `missNote` (the corrected concept note) per kind below.
- **No answer carries a tell.** The "go ahead" answer has no "The old desk's plan." detail (revision 1 had one; it let "never pick the old desk" score 7 of 9). Every answer has a detail of 4–8 words, and inside an item the three details differ by at most 3 words.
- **Answer order.** Add `variant: number` to `Reading` (the seed's index, set in `readingFor`), and rotate all three answers by `variant % 3` (`[a, b, c]` → `[b, c, a]` → `[c, a, b]`), so the "Yes" answer and the right answer each sit in every slot across the pool. `TalkHand` renders answers in the order given (`talk-hand.tsx:161`); it does not shuffle.
- `watch: (reading) => string` per kind (needs the small kit change in §8): suite "Watch the big screen: the test, topic by topic." early/final "Watch the big screen: the test plays on to Sunday." judge kinds "Watch the judges' table: the gate lamp shows who decides." cache "Watch the prompt rail and the cache crate." nightly "Watch the batch bin and the live tray." latency "Watch the stopwatch." guest "Watch the kiosk."
- `readings(done)`: only when non-zero, `${n} worse ${n === 1 ? "change" : "changes"} reached guests`, bad.
- `scene`: fold `done` into `instrumentsAfter`-style state (`afterCall` over `done`), `sceneOf(view, current?.item ?? null, null, latest)`, with `latest` from the last `done` entry (`id: base + done.length`).
- `skills`: `{ practise, rule }` from the tables below; no `december`.
- After the pick the result names the real term once (the `examTerm`), e.g. "Golden set: per-slice thresholds".
- Delete `copy.routesLabel` "Make the call" and the ActionPrompt "Go ahead as proposed, or make another call?" from the converted path.

### A day never spoils itself (`tickets()`, revision 2)

`tickets()` picks seeds at random (`Math.floor(random() * 5)`, `packs/plaza-race.ts:539`) and `planShift` shuffles the day (`lib/shifts/engine.ts:118`). With the new `unlockOrder` a day can hold both kinds of a pair, so two rules go into `tickets()` after the picks are mapped (deterministic, no extra `random()` calls):
1. **Different race.** When the day holds `early` and `final`, the final's race must differ from every early race that day (`race.a + race.b` as the key; early pools cover v3/v4, v3/v6, v3/v8, and so do finals). If it matches, advance the final's `pick` until it doesn't. Otherwise a learner sees "v4 ahead after two weekdays" after already seeing v4 lose at the line.
2. **Time runs forward.** Within the day, `early` comes before `final`, and `judge` before `judge-ready` (a stable swap of the two tickets' positions). The judge-ready line is written as a later story, a new grading model built after the old one failed (§4.2), so it reads correctly after a judge item and on its own.

### 4.1 `suite` (Ana)

**Speaker line** (by proposal, 19–22 words; the first mention defines the version)
- keep: `${c}, the kiosk's new instructions, passed our release test at ${score}%. It goes to every kiosk tonight unless someone stops it.`
- bar: `${c}, the kiosk's new instructions, cleared our higher pass mark at ${score}%. It goes to every kiosk tonight unless someone stops it.`
- synthetic: `${c}, the kiosk's new instructions, scored ${score}% on the test plus 200 look-alike questions. It goes out tonight unless stopped.`

**Evidence**
- Box label: `The release test`
- Headline: `${c}: ${score}%`
- Facts: `The questions` → `120, all written in opening week` (synthetic: `120 from opening week, plus 200 look-alikes of them`); `Every recent version` → `about 99%`
- More details: "What guests ask now: on game days, mostly event questions (bag rules, gates, what's on after the game). In the test: 4 of 120." · "Staff say: answers aren't getting better." · (bar) "Pass mark raised from 99% to 99.5%." · the service targets.

**Question**: `Is ${c} ready for the kiosks?`

**Answers** (rotated by `variant`)
| Label | Detail | Route | Right? |
|---|---|---|---|
| keep: "Yes. It passed, so ship it tonight" · bar: "Yes. It cleared the higher bar" · synthetic: "Yes. It passed the bigger test" | "Every kiosk gets it tonight." | `ship` | no |
| "Not yet. Test it on today's questions, by topic" | "Each topic gets its own pass mark." | `refresh` | **yes** |
| "Not yet. Have the grading model score it again" | "A second opinion on the same test." | `calibrate` | no |

Labels 7/6/6, 9, 9; details 5, 7, 7. The right answer is tied for longest label with a wrong one, never strictly longest.

**Hints**
1. "Look at when the test's questions were written, and what guests ask now."
2. "A test every version passes can't tell good from bad. It needs today's questions, and a pass mark for each topic."

**Rule after a right move**: `${c}'s event-day answers scored ${eventDay}% against a 90% mark, so it stays off the kiosks. An average would have hidden that. (Exam terms: candidate prompt release, golden-set saturation, per-slice thresholds.)`

**Consequences to reword** (pack `:274-285`; "the 120 opening-week items" → "the 120 opening-week questions", "suite" → "test")
- refresh (right): `${c} took the new test: recent plaza questions by topic, plus every question it failed before. Event-day scored ${eventDay}% against its 90% mark, so the test stopped ${c}.`
- ship/keep: `${c} passed the 120 opening-week questions at ${score}% and shipped. That weekend a guest asked about bag rules and got a long, wrong answer.`
- ship/bar: `${c} cleared 99.5% on the same 120 opening-week questions and shipped. That weekend event-day answers got worse.`
- ship/synthetic: `${c} scored ${score}% on 320 questions copied from opening week and shipped. That weekend event-day answers got worse.`
- calibrate: `The grading model scored ${c} on the same 120 opening-week questions: ${score}% again. Nothing tested event-day questions. It shipped, and event-day answers got worse.`
- (old panel only) wait/layout/stream/batch: keep as they are.

**Concept note** (corrected): "The 120 questions all date from opening week, so every version scores 99% and the test can't tell them apart. A higher bar or look-alikes test the same old mix. Rebuild it from recent plaza questions, sorted by topic, keep the questions it failed before, and give each topic its own pass mark."

`practise`: "a release test every version passes" · `rule`: "A test every version passes measures nothing: test today's questions, a pass mark per topic."

### 4.2 The JUDGE pair: `judge` and `judge-ready` (shared speaker, box shape, question, hints)

**Seeds (revision 2).** Two judge seeds change so the pair trains more than "58 is below 85":
- `J-209` becomes a **side-by-side grader with an order bias** (5.2 "bias and position effects", the guide's own sample 2): `{ proposal: "gate", agreement: 56, transcripts: 220, mode: "pairs", first: 70 }`.
- New `J-212`, a **grader that looks ready but isn't** (5.2 "judge drift across model versions"): `{ proposal: "swapped", agreement: 88, transcripts: 200, longer: 51, swapped: true }`. 88% was measured on the model it ran on until Monday; it now runs on a newer one. `correctRoute` is still `calibrate` (the kind is `judge`), so "the number cleared the bar, so yes" stops always working.
- Add `mode?: "single" | "pairs"`, `first?: number`, `swapped?: boolean` to `Reading`. `monthPlan`'s `["judge", 2, …]` becomes `["judge", 4, …]` so the month meets the drift seed.

**Speaker** Ana. Lines (17–27 words):
- gate: `The team wants the grading model to decide which new versions of the kiosk's instructions ship, starting today. Here's how it compares with staff.`
- gate (J-209, pairs): `The team wants the grading model to pick the better of two versions, side by side, and ship its pick. Here's how it compares with staff.`
- larger: `The team wants a larger grading model to decide which new versions ship, starting today. Here's how the current one compares with staff.`
- mark: `The team wants to lower the grading model's pass mark and let it decide which versions ship, starting today.`
- swapped (J-212): `The grading model agreed with staff 88% of the time, so the team moved it to a newer model on Monday. It decides from today.`
- gate-ready (judge-ready, all seeds): `After the old grading model failed, we built a new one: staff labelled 200 answers and its rubric ignores length. Should it decide releases now?`

First mention of "grading model" carries the real term in the box label (below), so it is defined before it is needed.

**Evidence**
- Box label: `The grading model (LLM judge) against staff`
- Headline: `Agrees with staff on ${agreement}% of ${transcripts} ${mode === "pairs" ? "pairs" : "answers"}`
- Facts: `Needed before it decides` → `85%`; then one of:
  - judge (single): `When it disagreed` → `it chose the longer answer ${longer}% of the time`
  - judge (pairs, J-209): `When it disagreed` → `it picked the answer shown first ${first}% of the time`
  - judge (swapped, J-212): `Measured on` → `the model it ran on until Monday`
  - judge-ready: `When it disagreed` → `no lean to long or short answers`
- More details: "Answers it was checked on: held out, not used to write its rubric." · judge: "Grading model: moved to a newer one whenever one comes out" / judge-ready: "Grading model: kept on one model ID; re-checked before any change" · "A coin flip would agree 50% of the time. Raw agreement can flatter a grader that passes nearly everything; the exam's term is chance-corrected agreement (Cohen's kappa)." · (pairs) "Staff saw the two answers in a random order." · the service targets.

**Question** (shared): `Should the grading model decide which versions ship?`

**Answers** (rotated by `variant`; the "Yes" label follows the proposal)
| Label | Detail | Route | judge | judge-ready |
|---|---|---|---|---|
| gate/gate-ready/swapped: "Yes. It decides from today" · larger: "Yes. A larger one decides from today" · mark: "Yes, with a lower pass mark" | "Staff stop grading releases by hand." | `ship` | wrong | **right** |
| "Not yet. Staff label more; it only advises" | single: "Then measure again, length matched." · pairs: "Then measure again, order swapped." · swapped: "Then measure again, on the new model." · judge-ready: "Then measure again, length matched." | `calibrate` | **right** | wrong |
| "Not yet. Let it keep scoring while we watch" | "Its numbers build up over weeks." | `wait` | wrong | wrong |

Labels 5–7, 8, 9; details 5–7 words each. The right answer is never the longest label in either kind.

**Hints** (same for both)
1. "Compare its agreement with the level it needs, then check what it does when it disagrees, and what the number was measured on."
2. "A grader earns the right to decide by matching staff on answers it hasn't seen, on the model it runs on now, with its leanings taken out."

**Rule after a right move**
- judge (single): "Below the agreed level it only advises: it hasn't shown it grades like staff. (Exam term: LLM-as-judge calibration against human labels.)"
- judge (pairs): "It favoured whichever answer came first. Swap the order and measure again before its pick counts. (Exam term: position bias in pairwise judging.)"
- judge (swapped): "88% belonged to the old model. A new model is a new grader: measure it against staff before it decides. (Exam term: judge drift across model versions.)"
- judge-ready: "It matched staff on answers it hadn't seen, with length taken out, so it can decide. Staff keep spot-checking a weekly sample. (Exam term: gating authority after calibration.)"

**Consequences to reword**
- judge · calibrate (right): single `The grading model advises while staff label answers, its rubric matches answers for length, and agreement is measured again. It decides at 85%, not at ${a}%.` · pairs `The grading model advises while staff label pairs and every pair is shown both ways round. It decides once it agrees 85% with the order swapped.` · swapped `The new model advises while it is measured against the same staff labels. It decides only if it reaches 85% on its own.`
- judge · ship/gate: `The grading model decided at ${a}% agreement with staff. It passed a long, wrong-answer version, and a guest asking about gates got it.`
- judge · ship/gate (pairs): `The grading model picked the version it saw first, more often than not. A weaker version went out, and guests got it.`
- judge · ship/swapped: `The newer model graded more kindly than the old one. It passed a version staff would fail, and guests got it.`
- judge · ship/larger: `A larger grading model took over, never checked against staff. It liked long answers too and passed a version staff would fail. Guests got it.`
- judge · ship/mark: `With a lower pass mark the ${a}% grading model passed more versions. One staff would have failed reached the kiosks.`
- judge · wait: `Watching its scores doesn't check it against staff. It kept scoring at ${a}% agreement, and the release notes quoted its scores as fact.`
- judge-ready · ship (right): `The new grading model decides from today: one model ID, ${a}% agreement with staff, length matched. Staff spot-check a weekly sample.`
- judge-ready · calibrate: `It already meets 85% with length matched. Another round of staff labels held every release for a week.`
- judge-ready · wait: `The checked grading model kept scoring on the side for nothing. Staff graded the week's versions by hand.`

All judge·ship texts keep `stake = true`; the room shows the harm on a person (§3).

**Concept notes** (corrected)
- judge: "A grading model decides only after it matches staff at the agreed level, on answers it hasn't seen, on the model it runs on now. Below that, or with a lean toward long answers or toward whichever answer it sees first, or after a model swap, it advises while it is measured again. A larger grader or a lower pass mark is just as unchecked."
- judge-ready: "It meets the agreed level with staff on held-out answers, length matched, on one model ID. Holding it back again only keeps staff grading by hand. If its model ever changes, measure it again first."

`practise`: judge "a grading model that hasn't earned the vote" · judge-ready "a grading model that has been checked" · `rule`: as the rules above without the exam-term parenthesis.

### 4.3 The RACE pair: `early` and `final` (shared speaker, box shape, question, answer labels, hints)

Change the v5/v6 race to v3/v6 (live v3) and the dates as in §1.7. Add to `Race` nothing; compute `noise(sample) = 1.96 * Math.sqrt(2 * .82 * .18 / (sample / 2)) * 100`, rounded to one decimal (3.6 at 1,700–1,800, 3.0 at 2,500–2,600, 1.9 at 6,000).

**Speaker** Jordan. Line (by proposal, 20–25 words):
- ship-now: `Two versions of the kiosk's instructions are racing on the big screen. ${b}, the new one, leads after ${days} weekdays. The team wants it everywhere today.`
- thumbs: `Two versions of the kiosk's instructions are racing on the big screen. ${b} leads after ${days} weekdays. The team wants to call it on thumbs-up clicks.`
- staff: `Two versions of the kiosk's instructions are racing on the big screen. ${b} leads after ${days} weekdays. The team wants staff to pick their favourite today.`
- decide (final): `The race between ${a} and ${b}, two versions of the kiosk's instructions, reached its planned size on Sunday night. The team is about to call it.`

**Evidence** (same shape)
- Box label: `Two versions racing on the big screen (A/B test)`
- Headline: `Solved without staff: ${b} ${now[1]}% · ${a} ${now[0]}%`
- Facts: `So far` → `${sample} of ${planned} planned conversations`; `Covered` → early: `${weekdays named}, no weekend yet` (2 days "Monday and Tuesday", 3 days "Monday to Wednesday") · final: `a full week, weekend included`
- More details: "Solved without staff: the guest didn't need a person (the exam's term: resolution rate)." · "Daily swing: about 2 points." · `At this size, a lead under about ${noise} points can be luck.` · "Weekend traffic is mostly event-day questions." · A/B plan paper (corrected, §2 #24: "switch only if the new version leads by 2 points or more at the line") · the service targets.

**Question** (shared): `Is it time to call the race?`

**Answers** (rotated by `variant`)
| Label | Detail | Route | early | final |
|---|---|---|---|---|
| ship-now: `Yes. Switch every kiosk to ${b} now` · thumbs: "Yes. Call it on thumbs-up clicks" · staff: "Yes. Let staff pick the better one" · decide: "Yes. Call it now" | early: `${b} is ahead by ${lead} points.` · final: `${leader} is ahead by ${gap} points.` | `ship` | wrong | **right** |
| "Not yet. Keep it running" | "Let more conversations come in." | `wait` | **right** | wrong |
| "Not yet. Re-test both offline first" | `Then switch if ${b} still leads.` | `refresh` | wrong | wrong |

Labels 4–7, 5, 6; details 5–6 words. The final's "Yes" is now a neutral "Yes. Call it now" (revision 1's "Call it by the plan's rule" named the lesson). The evidence carries the rule.

**Hints** (same for both)
1. "Read how much of the planned sample is in, and which days it covers."
2. "A race is called when the sample set in advance is in, by the rule set in advance. A lead before then can be luck."

**Rule after a right move**
- early: `A ${lead}-point lead after ${days} weekdays is inside the noise. The race runs to its planned size, weekend included. (Exam terms: pre-set sample size; no peeking.)`
- final: `The sample is in and the weekend is covered, so the rule set in advance decides: ${decision}. (Exam term: pre-registered metric.)` where `decision` is "v8 led by 2.3 points, so v8 ships" or "v4 didn't lead by 2 points, so v3 stays".

**Consequences to reword** (pack `:314-343`)
- early · wait (right): `The race runs on to ${planned} conversations, through the weekend's event-day traffic. Nothing switches on a ${lead}-point lead.`
- early · ship (the `after` clause, when the lead held): `${b} held at the line, but that was luck: at ${sample} conversations a lead under ${noise} points can't be told from noise.`; reversed: `On the weekend's event-day traffic its lead reversed, and guests got the weaker version.`
- early · refresh: `Both passed the offline test, and the team called it after ${days} weekdays anyway. ${b} shipped. ${after}`
- final · ship (right): `At the line: ${b} ${line[1]}%, ${a} ${line[0]}% over ${planned} conversations, weekend included. ${decision}.`
- final · wait: `The race already had its planned sample and a weekend. Another week held the decision, and the next release, for a week.`
- final · refresh: `The race was finished. Re-testing offline second-guessed it and held the decision a week.`

**Concept notes** (corrected)
- early: "Half a point after two weekdays, with daily swings of 2 points and no weekend traffic, is noise. Weekend traffic is mostly event-day questions. Run to the sample size set in advance, through a weekend, and decide on the measure set in advance, not clicks or opinion."
- final: "The race has its planned sample and has covered a weekend, so the rule set before anyone looked decides: switch only on a 2-point lead. Running longer, re-testing offline or re-grading second-guesses that rule."

`practise`: early "a race before its planned size" · final "a race at its planned size".

### 4.4 The COST pair: `cache` and `nightly` (revision 2: separate questions and answers)

Revision 1 shared one question and two labels across the pair, and the nightly item gave itself away: its "go ahead" answer ("Run them as live requests, as usual") didn't answer "what brings this cost down", and "Move the time after the guide" had nothing to do with its evidence. Each kind now has its own three answers, each one a real cost idea.

**Nightly seeds**: all four change `proposal: "live"` to `proposal: "smaller"` (Finance's plan: move the reports to a smaller model).

**Speaker** Ana.
- cache · smaller (19 words): `The bill is still double what it was at opening. Finance wants every request on a smaller model from tomorrow.`
- cache · halve (18 words): `The bill is still double what it was at opening. Finance wants the venue guide cut in half from tomorrow.`
- nightly (22 words): `Tonight's ${report} is ${n} requests, sent live at full price. Finance wants them on a smaller model from tonight to cut the bill.`

**Evidence**
- cache: label `Last week's kiosk bill`; headline `Reused from cache: ${cacheShare}% of input`; facts `Each request` → `a guest's live question, with the 12,000-token venue guide`, `Order sent` → `time of day, then the guide, then the reuse mark`. More details: "The reuse mark (cache breakpoint): Claude reuses everything above it, if it's exactly the same as last time." · "cache_read_input_tokens about 40 a request; cache_creation_input_tokens about 12,000 a request." · "Reading from the cache costs a tenth of a normal input token or less. Writing to it costs 1.25 times (5-minute cache) or 2 times (1-hour cache)." · "The cache reads from the top: tools, then the system prompt, then the messages." · the service targets.
- nightly: label `Tonight's job`; headline `${report}`; facts `Requests` → `${n}, sent live at full price`, `Read` → `at Jordan's 7:00 briefing`. More details: "Nobody reads it before 7:00." · "Not yet tested on a smaller model." · the service targets.

The cache item's first fact now says who is waiting (live guest questions), so "send them in a batch" is wrong on what's shown, not on a hidden fact.

**Questions**
- cache: `What brings this bill down without worse answers?`
- nightly: `What brings tonight's cost down without worse reports?`

**Answers** (rotated by `variant`)
| Kind | Label | Detail | Route | Right? |
|---|---|---|---|---|
| cache | smaller: "Move every request to a smaller model" · halve: "Cut the venue guide in half" | "Cheaper on every token." | `ship` | no |
| cache | "Move the time after the guide" | "Then every request starts the same way." | `layout` | **yes** |
| cache | "Send the requests in a batch" | "Half price; most finish within an hour." | `batch` | no |
| nightly | "Move them to a smaller model" | "Cheaper on every token." | `ship` | no |
| nightly | "Send them in one overnight batch" | "Half price; most finish within an hour." | `batch` | **yes** |
| nightly | "Stream them so they finish sooner" | "Each report arrives as it's written." | `stream` | no |

Labels: cache 7/6, 6, 6; nightly 6, 6, 6. The right answer is never strictly the longest.

**Hints**
- cache: 1. "Look at what comes before the guide in every request." 2. "The cache only reuses a start that is exactly the same each time."
- nightly: 1. "Who is waiting for these, and when?" 2. "Work nobody needs for hours can wait in a batch, at half the price, with the same model."

**Rule after a right move**
- cache: "The time of day changed the start of every request, so nothing was reused. After the guide, it can't. (Exam terms: prompt caching, a stable prefix before the breakpoint.)"
- nightly: "Nobody reads these before 7:00, so they can wait: a batch costs half, same model, same reports. (Exam term: Message Batches API for work that can wait.)"

**Consequences to reword**
- cache · layout (right): `The guide now goes first and the time after the reuse mark. Nearly every request reads the guide from cache, at a tenth of its price or less.`
- cache · ship/smaller: `Every request moved to a smaller model. Hard event-day questions got worse answers, and the guide still never came from the cache.` (stake)
- cache · ship/halve: `Half the venue guide was cut. Guests asked about what it covered and got wrong answers, and the rest still missed the cache.` (stake)
- cache · batch: `Guests' live questions went into batches at half price. Their answers came back long after they'd left the kiosk.` (6 min, as now)
- nightly · batch (right): `${report}: ${n} requests went in one batch at midnight, half price, and were back long before 7:00.`
- nightly · ship (smaller): `${report} ran live on a smaller model nobody had tested on reports. It missed things Jordan needed, and the half-price batch went unused.` (3 min; no stake: staff read it, not guests)
- nightly · stream: `${report} was streamed overnight to nobody: same live price, and nobody saw it sooner. Ana flagged the overspend.` (2 min, as now)

**Concept notes** (corrected)
- cache: "Cache reads are near zero because the 12,000-token venue guide sits after a time stamp that changes on every request, so no two starts match. Put the guide first and the time after the reuse mark. A blanket move to a smaller model or half a guide trades quality for a saving that was free; route to a smaller model only where an eval shows it holds. A batch is no use here: guests are waiting."
- nightly: "Nobody reads the overnight reports before 7:00, so they don't need live requests. The Message Batches API runs the same requests at half the cost; most batches finish within an hour, though one can take up to 24. A smaller model is a separate change that needs an eval first, and streaming changes when words appear, not the price."

`practise`: cache "a bill where the cache never hits" · nightly "overnight reports".

### 4.5 `latency` (Jordan)

Add `firstToken` to the latency seeds: L-501 1.2, L-502 1.2, L-503 1.1, L-504 1.3. **L-502's proposal changes** from "raise max_tokens to 8,192" (nobody raises a cap to make words appear sooner) to the real misconception, **lowering it**: `proposal: "short-cap"`, cap 300 tokens.

**Speaker line** (by proposal, 17–19 words)
- low-effort: `Guests stare at a blank kiosk for ${p95} seconds. The team is about to set every request to low effort.`
- short-cap: `Guests stare at a blank kiosk for ${p95} seconds. The team is about to cap every reply at 300 tokens.`
- fast: `Guests stare at a blank kiosk for ${p95} seconds. The team is about to turn on fast mode for every request.`

**Evidence**
- Box label: `The kiosk stopwatch (slowest 5 in 100)`
- Headline: `${p95} s before the first words show`
- Facts: `Claude's first words are ready after` → `${firstToken} s`; `The kiosk shows` → `nothing until the reply is finished`
- More details: "Target: first words within 2 s." · `Whole reply: ${p95} s.` · "Measured at p95: 95 of every 100 guests waited less than this (the exam's term: time to first token)." · "Streaming: off." · "When Claude itself is slow to start (a long prompt read fresh every time, or a lot of thinking first), a cached start or lower effort is the fix. Here its first words are ready in about a second." · the service targets.

**Question**: `What gets the first words on screen within 2 seconds?`

**Answers** (rotated by `variant`)
| Label | Detail | Route | Right? |
|---|---|---|---|
| low-effort: "Set every request to low effort" · short-cap: "Cap every reply at 300 tokens" · fast: "Turn on fast mode everywhere" | "Replies finish sooner." | `ship` | no |
| "Show the words as Claude writes them" | "The rest arrives while they read." | `stream` | **yes** |
| "Put the venue guide first, so it's reused" | "A cached start comes back sooner." | `layout` | no |

Labels 6/6/5, 7, 8; details 3, 6, 6.

**Hints**
1. "Compare when Claude's first words are ready with when the kiosk shows anything."
2. "If the words exist but sit waiting for the end, send them as they come."

**Rule after a right move**: `Claude's first words were ready at ${firstToken} s; the kiosk held them until the end. Now they show as they're written. (Exam terms: time to first token versus total latency; streaming.)`

**Consequences to reword**
- stream (right): `Replies stream now: guests see the first words in about 1.4 s while the rest arrives.`
- ship/low-effort: `Low effort made replies a little quicker, but the kiosk still waited for the whole reply: first words still took over 2 s. Low effort is a real lever once evals show quality holds; it wasn't this one.` (3 min, **no stake**; revision 1 said "some answers got worse" with `stake = true`, which the effort docs don't support for chat, §2 #14)
- ship/short-cap: `Capped at 300 tokens, longer answers stopped mid-sentence, and the kiosk still waited for the end. First words still took over 2 s.` (4 min, stake: cut-off answers reached guests)
- ship/fast: `Fast mode wrote faster, at a higher price, but the kiosk still waited for the whole reply. First words took over 2 s.`
- layout: `The guide came from the cache. That helps when Claude is slow to start, but its first words were already ready at ${firstToken} s. The kiosk still waited for the whole reply.`

**Concept note** (corrected): "Claude's first words are ready in about a second, but the kiosk holds every word until the reply ends, so guests wait 6 s. Stream the reply. Lower effort and fast mode make the whole reply quicker, and caching helps a slow start, but none of them shows anything until the end while the kiosk waits for it. A lower max_tokens only cuts answers off."

`practise`: "slow first words" · `rule`: "If the words exist but wait for the end, stream them."

### 4.6 `guest` (Jordan)

**Speaker line** (20 words): `${guest} is at the kiosk with a question. The answer is about to go out the usual way: all at once, when it's finished.`

**Evidence**
- Box label: `${first} asks`
- Headline: `“${ask}”`
- Facts: `Waiting` → `standing at the kiosk now`; `Usual wait for the first words` → `about 6 s`
- More details: "Sent as: one live request, shown when complete." · "Claude's first words are usually ready in about a second." · the service targets.

**Question**: `How should the answer reach ${first}?`

**Answers** (rotated by `variant`; revision 2 replaces "In tonight's batch", which nobody would pick for a person standing there)
| Label | Detail | Route | Right? |
|---|---|---|---|
| "As usual: all at once, when it's done" | "One clean screen of text." | `ship` | no |
| "Word by word, as Claude writes it" | "First words in about a second." | `stream` | **yes** |
| "All at once, from the cached guide" | "The guide is reused, so it's quicker." | `layout` | no |

Labels 8, 7, 7; details 5, 6, 7.

**Hints**
1. "How long does a guest standing there wait before anything shows?"
2. "The words are ready in a second. What holds them back is waiting for the whole reply."

**Rule after a right move**: "Someone is standing there, so the words show as they're written. (Exam terms: streaming; time to first token, as the guest feels it.)"

**Consequences to reword**
- stream (right): `${who}'s answer streamed: the first words in about 1.4 s.`
- ship: `${who} watched a blank kiosk for 6 seconds while the whole reply was written, and walked off before it appeared.`
- layout: `The guide came from the cache and the reply finished a little sooner, but the screen stayed blank until the end. ${who} walked off.`

**Concept note** (corrected): "A guest is standing at the kiosk. Claude's first words are ready in about a second, but sent all at once the reply shows only after 6 s. Stream it so the first words show within 2 s. A cached guide makes the start quicker, not the wait for the whole reply."

`practise`: "a guest at the kiosk".

Batch versus live for interactive traffic is still trained: on the cache item (batch is a tempting cost answer, and the evidence now says the requests are live guest questions), on stage 2's kiosk page, and in exam Q8 and Q10.

### Words on the first work screen (target ≤ 110; ≤ 135 on the day's first item, which carries the intro)

Estimated for `AB-301` (early, ship-now): top row 8 · speaker name and role 5 + line 25 · box label 8 + headline 7 + facts 14 + "More details" 2 · question 7 · answers 7+6, 5+5, 6+6 = 35 · hint and plans line 4. Total ≈ 115; with the intro 138. The suite, judge and latency items come out at 104–118. Over 110, cut in this order: the "Two versions of the kiosk's instructions" clause in the race lines once day 1 has introduced versions (saves 8), then the answer details on the later items.

---

## 5. Stage 2 design (`TalkPlan`, one setting per page): "The scorecard"

The scorecard stops being nine rows of seven chips. It becomes **six standing policies**, each a real setting a team writes down, each deciding one or two kinds. The saved rules stay per kind (`scorecardRules`), so storage and `runDay` are unchanged; the desk derives the per-kind routes from the six choices.

Person: Ana (`people.setup`). `words`: `{ run: "Play a normal week on the scorecard", rerun: "Play the week again", next: "Go to game weekend", skip: "Show the whole week", room: "On the plaza", change: "Change the scorecard" }`. `onView` turns the room's `focus` to the setting's instrument (and, on the prompt-order page, redraws the rail in the picked order before the run).

**No option is marked, nothing is preselected (revision 2).** Revision 1 put "the old way" first on every page, marked it "As today", and it was always wrong, while the right option was always (b). The scorecard now:
- **starts blank** (`picked: ""` on every setting, which the kit already supports: `blank` in `plan-layouts.tsx`, "Pick one to finish the setup"), and passes **no `today`**, so no option carries a "How it runs today" tag and the stepper shows no "changed" marks. The old way is described once, in Ana's setup talk ("Until now the table said yes to every plan"), and shown in stage 3's comparison;
- **puts the right option in a different place on each page**: a, c, b, c, a, b. `TalkPlan` renders `options` in the order given (`plan-layouts.tsx:203`) and does not shuffle, so the order below is the order on screen;
- **keeps every detail within 5–8 words**, so no option stands out by length.

| # | id | Name (plain) · real term | Room's name | Ana's line | Question | Options in screen order (label · detail → per-kind routes) | Right |
|---|---|---|---|---|---|---|---|
| 1 | `gate` | The release test · golden set with per-slice thresholds | the box score | "Every new version of the kiosk's instructions takes this test. Whatever passes reaches the kiosks." | "What does a new version have to pass?" | (a) "Today's questions, a pass mark per topic" · "Plus every question it failed before." → suite: refresh · (b) "The 120 opening-week questions, at 99%" · "The test every version has passed." → ship · (c) "The 120, scored again by the grading model" · "A second opinion on the same test." → calibrate | a |
| 2 | `judge` | When the grading model decides · LLM-as-judge gating authority | the judges' table | "The grading model scores a version in seconds. Staff take a week. The question is when its score counts." | "When may the grading model decide which versions ship?" | (a) "From today, whatever it scores" · "Staff stop grading releases by hand." → judge: ship, judge-ready: ship · (b) "After a fresh round of staff labels, each time" · "Staff label before every single release." → calibrate, calibrate · (c) "At 85% agreement with staff" · "Checked on unseen answers, on its current model." → judge: calibrate, judge-ready: ship | c |
| 3 | `race` | When a race is called · pre-set sample size, pre-registered metric | the race on the big screen | "Jordan's team watches the race on the big screen every day. Somebody always wants to call it early." | "When is a race called?" | (a) "As soon as the new version leads" · "Switch the kiosks the same day." → early: ship, final: ship · (b) "When the planned sample is in" · "Switch only on a 2-point lead." → early: wait, final: ship · (c) "When the sample is in, after an offline re-test" · "Both versions re-tested before any switch." → early: wait, final: refresh | b |
| 4 | `order` | The order of every request · prompt caching, stable prefix before the breakpoint | the prompt rail | "Every guest question goes out with the 12,000-token venue guide. The order decides what Claude's cache can reuse." | "In what order does each request go out?" | (a) "Time · Venue guide · Reuse mark · Question" → cache: ship · (b) "Venue guide · Time · Reuse mark · Question" → ship · (c) "Venue guide · Reuse mark · Time · Question" → layout (no details on this page: the order is the whole option) | c |
| 5 | `kiosk` | How answers reach the kiosk · streaming, time to first token | the kiosk and the stopwatch | "Guests stand at the kiosk while Claude writes. Its first words are ready in about a second; the whole reply takes six." | "How does an answer reach the guest?" | (a) "Word by word, as Claude writes it" · "The rest arrives while they read." → latency: stream, guest: stream · (b) "All at once, when it's finished" · "One clean screen of text." → ship, ship · (c) "All at once, from the cached guide" · "The reused guide makes it quicker." → layout, layout | a |
| 6 | `nightly` | The overnight reports · Message Batches API | the batch bin and the live tray | "Four reports run every night. Jordan reads them at 7:00." | "How do the overnight reports go out?" | (a) "Live, on a smaller model" · "Cheaper on every token." → nightly: ship · (b) "In one batch at midnight" · "Half price; most finish within an hour." → batch · (c) "Live, streamed as they're written" · "Each report arrives as it's written." → stream | b |

Page 3's (c) replaces revision 1's "At the planned size, then one more week" (nobody's real habit) with the real one, re-testing offline before trusting a finished A/B test; it fails on the final race (`refresh` on `final`). Page 5's (c) replaces "In a batch" (nobody batches a guest standing there) with caching, the real misconception for a slow screen.

**Two options on one route (page 4 a and b).** Both map to `ship` for the cache kind, so the pack's consequence text (which follows the reading's proposal: "Every request moved to a smaller model") would not match the learner's words. Write a desk-local `planLine(reading, settings, route)` in `lib/missions/plaza-race.ts` (the night watch's `nightLine` pattern) that states the result in the option's own words, and use it for the run's `latest` line and as each issue's `what`:
- order (a): "Your order: Time · Venue guide · Reuse mark · Question. The time changed every request's start, so the guide was never reused. The bill stayed doubled."
- order (b): "Your order: Venue guide · Time · Reuse mark · Question. The time still sat above the reuse mark, so every request's start was new. The bill stayed doubled."
- nightly (a): the §4.4 nightly·ship text (the route's text already speaks of a smaller model).
- For every other option, `planLine` returns the §4 consequence text for its route.
`groupIssues` takes `what` from the step's action text; wrap it (desk-local) to replace `what` with `planLine` of the group's first step.

**Examples for kinds not met yet** (`sample`). With the new `unlockOrder`, day one meets early, final, suite, guest. So after day one:
- page 2 (`judge`): `sample` = the box for `J-201` (58%); hint "A grading model at 58% and one at 88% shouldn't get the same answer. Nor should 88% measured on an old model."
- page 4 (`order`): `sample` = `C-401`'s box.
- page 5 (`kiosk`): guest met, latency not; `sample` = `L-501`'s box; hint "Think of the guest who watched a blank screen for six seconds."
- page 6 (`nightly`): `sample` = `N-601`'s box.
- pages 1 and 3 hint back to the day: "Think back to v5: it passed at 99% and still got event-day answers wrong." · "Remember the race that led after two weekdays."
Use `readingFor(kind, 0)` and the §4 `box` function for the samples, so they read exactly like the work screen.

**Blame mapping** (which setting a failure points to): suite → `gate`; judge, judge-ready → `judge`; early, final → `race`; cache → `order`; latency, guest → `kiosk`; nightly → `nightly`. `groupIssues(steps, ["gate","judge","race","order","kiosk","nightly"], (step) => ({ setting: settingOf[kind], because: "" }))`, then the `planLine` wrap. The issue button reads "Change the release test" etc.

**Run screen `say`**: running "Nobody's at the table now. Watch each plan land on the plaza." · fails: `A normal week: ${right} of ${served} plans went the right way. Each one that didn't names the setting to change.` · clean: "Every plan went the right way. Game weekend is a month of this, with event-day questions all weekend."

**Board that must stay a board**: none. The prompt order (page 4) is shown as three block sequences, and the rail in the room redraws to the picked one (`onView` + the draft order in the scene), which is the board.

**Saved state.** Add `settingsOf(card: Scorecard): Settings | null` (the inverse; null when a saved card's per-kind routes don't match one option per page, e.g. a card saved from the old nine-row form) and treat null as "not configured" (open the scorecard at page 1, blank). `scorecardKinds` and the rules shape stay.

---

## 6. Stage 3 design (`TalkDay`): "Game weekend"

Person: Jordan (`people.bigDay`).

- **Opening line** (27 words): "A month of plaza traffic, ending on a game weekend when event-day questions flood in. Thirty plans, and nobody at the table: your scorecard makes every call."
- **`before.plan`** (six lines, the options' short names): Release test · "Today's questions, a pass mark per topic" / Grading model · "Decides at 85%" / Races · "Called at the planned sample" / Request order · "Guide · reuse mark · time · question" / Kiosk · "Word by word" / Overnight reports · "One batch at midnight".
- **The guess (revision 2).** Revision 1 asked how many of v4, v6 and v8 were really better, which a learner who played stage 1 had already watched. The guess is now about something stage 1 never totalled: the cost of saying yes to everything. `words.guess`: "Before the month runs: the table used to say yes to every plan. Over this same month, how many worse changes would that let reach guests?" Options (bands, set from the measured number): "Under 5" · "5 to 9" · "10 to 14" · "15 or more". `guessNote`: "A guess, not a score. Picking one starts the month." Expected answer **"10 to 14"** (14: see the numbers below; set the right band in code from `playScorecard(oldScorecard, gameMonth()).stake`, never by hand). Result text: right `About that: ${old.stake}. Saying yes to every plan shipped a worse change about every other day.` · wrong `It was ${old.stake}. Saying yes to every plan shipped a worse change about every other day.`
- **Run line**: `dayLines(done, limits, "Staff follow-up", "worse changes")` plus `{ label: "first words", value: \`${view.watch.seconds.toFixed(1)} s\`, of: "2 s", bad: view.watch.seconds > 2 }`. `latest`: `${reading.when} · ${customer.name}: ${planLine(...)}`. `words.running`: "The table runs on your scorecard. Watch the plaza." `skip`: "Skip to Sunday night".
- **Headline against the old way**: `Saying yes to every plan would have let ${old.stake} worse changes reach guests this month. Yours let none through, and guests saw first words in 1.4 s, not 6.4.` When the learner's month has some: `Saying yes to every plan: ${old.stake} worse changes reached guests. Yours: ${result.stake}.`
- **`old` line**: `The same month, saying yes to every plan: ${old.served - old.correct} of ${old.served} calls wrong, ${old.staffMinutes} minutes of staff follow-up, ${formatCents(old.spendCents)} spent.`
- **Ending copy**: held (Ana): "Every release earned its test, every race ran to its planned size, the guide came from the cache, guests saw words within 2 seconds, and the bill came down. The scorecard stays." · missed (Jordan): "We didn't make it. Each plan that went wrong names the setting to change."
- **Goals** (`goalText`): "Every plan went the right way" · "No worse change reached guests" · "Staff follow-up within 26 minutes" · "Spend within $1,600.00". Spend is a **secondary** goal: any wrong call already fails the first goal. It stays because it shows in dollars what skipping the batch or the cache costs (each fails it on its own: +$160 and +$180 against a $20 margin), which is the exam's 6.1 framing.
- **Issues**: `groupIssues` with the §5 blame and `planLine`; `onPlan(setting)` opens the scorecard on that page (`focus`).
- **Month order**: keep `monthPlan` in time order after the §1.7 date fixes (`["early", 3]` moves from Week 3 · Mon to Week 2 · Thu, beside `["judge", 1]`; `["final", 1]` moves from Week 3 · Thu to Week 3 · Mon), and `["judge", 2]` → `["judge", 4]` (the drift seed). The run line must never show the clock going backwards.
- **Game weekend people**: on `when` starting "Game", two extra guests queue at the kiosk (§3).

Numbers after the revision-2 changes (re-run `check-race.cjs` to confirm; recomputed by hand from `consequence()`): sound 30/30, 0 worse, 23/26 min, $1,580/$1,600. Old way 5/30 right (the 3 finals and 2 judge-ready), **14 worse changes** (revision 1's 15: suite 3, judge 3, early 4, cache 3, latency 2; the two low-effort latency items lose their stake, and L-502's 300-token cap gains one), 81 minutes plus the latency and nightly minute changes in §4.5 and §4.4 (re-measure), $1,800. Every single-setting change must still fail (assert in `check-race.cjs`, now over the six settings' options rather than 54 per-kind changes). Check page 3 (c) and page 5 (c) specifically: (c) on page 3 fails through `final · refresh`, (c) on page 5 through `latency · layout` and `guest · layout`.

---

## 7. Exam bridge

### Audit (10 items, `packs/plaza-race.ts:400-521`)

| Measure | This pack | CCDV-P samples (`exam-realism.md` §2) | Target |
|---|---|---|---|
| Items | 10 (2 a day: `proofPerDay` unset, default 2, `lib/shifts/engine.ts:175`) | — | 13, 3 a day |
| Median stem | 46 words | 77 | 60–85 |
| Mean option | 10.2 words | 20.5 | 15–25, even within an item |
| Correct option strictly longest | **10 of 10** | 2 of 3 samples | ≤ 2 of 13, never by more than 2 words |
| Distractor quality | several silly ("Count how many hours questions were asked", "Average the old and new judges' scores") | D1, D4, D6, D7 families | every distractor a real misconception |

Per-item correctness:

| Item | Objective | Correct? | Notes |
|---|---|---|---|
| `saturated` | 5.1 | yes | d is a straw man. |
| `slice-floor` | 5.1 | yes | a and d are thin; stem lacks the overall floor. |
| `judge-agreement` | 5.2 | yes | a's rationale "close to chance" → "barely better than a coin flip". Close in shape to guide sample 2, but uses length bias, not position. |
| `judge-upgrade` | 5.2 | yes | "pinning the version" → "keeping the judge on one model". |
| `early-lead` | 5.3 | yes | Numbers consistent (±3.6 points at this size). |
| `feedback` | 5.3 | yes | b/c/d thin. |
| `prefix` | 6.1 | yes | Matches docs (#1, #3, #5). |
| `batch` | 6.1 | yes | d's rationale fine. |
| `ttft` | 6.2 | yes | a's rationale: low effort can speed replies; say why it misses here (the buffer). |
| `kiosk` | 6.2 | **rationale wrong** | a: "Batch results can take up to an hour" → "Most batches finish within an hour, but results can take up to 24 hours, and none arrive until the batch ends." |

### Rewrite (13 items, `proofPerDay: 3`)

Keep the ids; add three (`route`, `parallel`, `checkpoint`). Correct letters: c, a, d, a, b, c, b, d, a, c, b, d, c (a 3, b 3, c 4, d 3). Rationales follow each option. The counts below were taken with a script over this section (see the table after Q13).

**Q1 `plaza-race-q-saturated` (suite, 5.1) — correct c**
A stadium's ticketing assistant gates every prompt release on a 150-item golden set written the month it launched. The last five candidates each scored 98–99%, and two of them later drew complaints. Resale questions have since grown to 30% of live traffic but make up 3% of the set, and staff log more wrong resale answers after each release. The team wants a gate that would have stopped those two candidates. What should they change?
- a. Raise the pass bar to 99.5% on the same 150 items so only clearly stronger candidates can ship. — A tighter number on launch-era items still can't see the resale drop.
- b. Generate 300 synthetic variants from the existing items' templates so the set is three times larger. — Variants of old templates repeat the old mix; resale stays at 3%.
- c. Rebuild it from recent traffic by topic, with a resale pass mark and past failures kept. — Current items cover what guests ask now, and a per-topic mark stops an average hiding resale.
- d. Keep the set as it is and add a thumbs-down alert on resale answers after each release. — An alert finds the regression after guests meet it; it doesn't gate.

**Q2 `plaza-race-q-slice-floor` (suite, 5.1) — correct a**
A festival assistant's release criteria set an overall floor of 90% and a 93% floor on each of five topic slices. The live prompt scores 92% overall, with every slice at 93% or above. A candidate scores 94% on the same 400 items: schedule questions rise from 93% to 99% and three other slices stay above 93%, but the 50 accessibility items fall from 96% to 84%. The product owner asks to ship it this week. What should the release gate decide?
- a. Block the release: accessibility is under its own floor, whatever the overall score, until a candidate restores it. — Per-slice floors exist so one slice's regression can't be averaged away.
- b. Ship it, since the overall score cleared its floor and rose two points, then watch accessibility complaints. — The average hides the slice that failed, and complaints arrive after the harm.
- c. Ship it only to guests who don't use accessibility features and keep the old prompt for everyone else. — Splitting audiences still ships a known regression, and the gate judges the prompt, not the audience.
- d. Rerun the accessibility slice a few times and ship if any single run clears the 93% floor. — Rerunning until it passes hides a real 12-point drop.

**Q3 `plaza-race-q-judge-agreement` (judge, 5.2) — correct d**
A museum's answer-quality judge, a Claude model with a one-line rubric, is set to decide which prompt versions ship starting next week. On 250 transcripts that curators also graded pass or fail, the judge agrees with them 59% of the time. Most disagreements are long answers the judge passed and curators failed. The judge's model has been switched twice this quarter as newer ones came out. What should happen before the judge gates releases?
- a. Let it gate now and have curators review a sample of its verdicts each month to catch mistakes. — At 59% it is barely better than a coin flip; a monthly review finds the damage later.
- b. Move the judge to the largest available model, which should be more reliable, and let that one gate. — A larger judge is just as unmeasured and may share the length preference.
- c. Lower its pass mark so fewer good versions are blocked while its agreement improves over time. — A lower mark makes an unmeasured gate more permissive.
- d. Keep it advisory, rewrite the rubric to control for length, keep it on one model ID, and re-measure. — The judge earns authority with measured agreement on a fixed model, with its bias controlled.

**Q4 `plaza-race-q-judge-upgrade` (judge-ready, 5.2) — correct a**
A calibrated judge agreed with staff labels 89% of the time on a held-out set and has gated releases for two months. The team moved it to a newer model with the same rubric. Overnight, the pass rate on a fixed set of unchanged answers rose from 82% to 91%, and two releases are queued behind it. Nothing in the product changed. What should the team do before the next release is gated?
- a. Re-measure the new judge against staff labels and hold its gating until it meets the agreed level. — A new judge model is a new instrument; it is calibrated before it gates.
- b. Accept the higher pass rate: a newer model is a better grader, so recent answers were probably underrated. — The answers didn't change; a nine-point jump is the judge drifting.
- c. Keep it gating, since the rubric is unchanged and the rubric is the part that was calibrated. — Calibration belongs to the rubric and the model together; a new model reads the same rubric differently.
- d. Raise the new judge's pass threshold until its pass rate on the fixed set is back at 82%. — Matching the old pass rate tunes it to the old judge, not to staff; agreement is measured against human labels.

**Q5 `plaza-race-q-early-lead` (early, 5.3) — correct b**
An arena's help assistant is in an A/B test planned at 8,000 conversations over a full week, judged on resolution rate. After two weekdays and 1,900 conversations, the new prompt shows 77.4% against the old prompt's 76.9%. Daily rates swing by about 2 points, and weekend traffic, mostly event-night questions, hasn't arrived yet. Marketing wants the new prompt live for Saturday's concert. What should the team do?
- a. Ship the new prompt for Saturday, since it leads, and roll it back if weekend complaints rise. — Half a point inside 2-point daily swings is noise, and the weekend mix is missing.
- b. Keep the test running to the planned 8,000 through the weekend, then decide on resolution rate. — The decision then covers the real traffic mix with enough data to separate effect from noise.
- c. Switch the decision to thumbs-up rate, which arrives faster, and call the test by Friday. — Clicks are sparse and skewed toward strong feelings, and changing the metric after looking is peeking.
- d. Have staff compare twenty transcripts from each arm and pick the one that reads better. — Opinion on forty transcripts isn't a controlled measure of resolution.

**Q6 `plaza-race-q-feedback` (early, 5.3) — correct c**
A food-hall assistant shows a thumbs widget that 2% of guests use. Thumbs-down runs 12% on allergen questions and 3% on opening-hours questions. A staff audit of 300 hours answers found 8% gave wrong times, though guests rarely noticed until they reached a closed stall. The team needs a daily quality metric for hours answers that would catch a regression within a day. Which metric fits?
- a. The daily thumbs-down rate on hours questions, with an alert whenever it rises above 5% of votes. — Feedback is sparse and misses errors guests don't notice.
- b. A daily grader score for clarity and tone on a sample of hours answers, using a style rubric. — A style rubric measures how answers read, not whether the time is right; the metric must match the task.
- c. A daily random sample of hours answers checked against the published hours by a calibrated grader. — Sampled, verified grading measures correctness whether or not guests notice.
- d. The daily share of guests who ask a follow-up question after an hours answer, as a failure signal. — Guests given a wrong time rarely ask again; the audit shows they find out at the stall.

**Q7 `plaza-race-q-prefix` (cache, 6.1) — correct b**
A concert hall's assistant sends a 10,000-token seating guide with every request. The system prompt begins with the current timestamp, then the guide, with a cache breakpoint after the guide. The usage export shows cache_creation_input_tokens near 10,000 and cache_read_input_tokens near zero on almost every request, and input spend has risen since the timestamp was added. Which change most directly cuts input cost?
- a. Set the cache to a one-hour lifetime so the guide stays cached between quieter periods of traffic. — A longer lifetime can't help a prefix that never matches.
- b. Move the timestamp after the breakpoint so the guide is an identical prefix, then confirm cache reads rise. — The cache matches an exact prefix; a timestamp in front of it makes every prefix new.
- c. Send every request to a smaller model, which charges less per input token for the same guide. — A blanket swap risks quality and leaves the cache defect in place.
- d. Trim the guide to 4,000 tokens by dropping the sections guests ask about least often. — Guests lose answers it covered, and what remains still misses the cache.

**Q8 `plaza-race-q-batch` (nightly, 6.1) — correct d**
A ballpark's assistant makes 50,000 requests a month, all of similar size. 35,000 are overnight summaries for staff, generated after midnight and read at 8 a.m.; 15,000 are guest questions at kiosks, where guests expect words within two seconds. Finance has asked for a 30% cut in spend without any change to answer quality or kiosk wait times. Which plan meets the request?
- a. Send all 50,000 requests through the Message Batches API to get the 50% discount on every request. — Batches are asynchronous; kiosk guests would wait far too long.
- b. Move all requests to the smallest model and add a prompt line asking for much shorter answers. — It trades quality for a saving available without it.
- c. Keep everything live but stream the overnight summaries, so they finish sooner and cost less per request. — Streaming changes when words appear, not the price.
- d. Send the overnight summaries through the Message Batches API at half price and keep kiosk questions live. — 70% of requests of similar size at half price cuts about 35%, with no change for guests.

**Q9 `plaza-race-q-ttft` (latency, 6.2) — correct a**
A transit kiosk's target is first visible words within 2 seconds. Traces show the API's time to first token at 1.1 seconds (p95) and full generation at 5.6 seconds, but riders see nothing for about 6 seconds because the backend waits for the complete reply before sending it to the screen. Total time is within its own target. Which change meets the first-words target?
- a. Stream the response through to the kiosk so the first tokens show as they're produced. — The model is already writing at 1.1 s; streaming lets riders see it.
- b. Set effort to low on every request so less thinking happens and the full answer arrives sooner. — Lower effort mainly trims thinking and can speed replies, but the screen still waits for the whole reply.
- c. Lower max_tokens to 300 so no reply can run long enough to keep riders waiting. — max_tokens is a hard cut-off: it truncates answers, and the screen still waits for the end.
- d. Turn on fast mode for kiosk requests so the model writes its output tokens faster. — Fast mode raises output speed, not time to first token, and the buffer still holds every word.

**Q10 `plaza-race-q-kiosk` (guest, 6.2) — correct c**
A finance lead proposes sending every guest-kiosk question through the Message Batches API, since batched requests cost half as much. Kiosk questions are answered live and streamed today. Guests stand at the screen and usually leave after about 10 seconds without an answer. The finance lead points out that most batches finish within an hour. How should the team respond to the proposal?
- a. Accept it: batching halves the price of every kiosk question, and most batches finish within an hour. — Most finish within an hour, but results can take up to 24 hours and none arrive until the batch ends.
- b. Batch kiosk questions only on weekends, when the plaza is busiest and the savings are largest. — Weekend guests stand at the kiosk too.
- c. Keep kiosk questions live and streamed, and look for savings in work that nobody waits on. — Interactive work keeps its speed; work that can wait is where the batch discount belongs.
- d. Batch the kiosk questions but show guests a progress bar on screen while their answer is prepared. — A progress bar doesn't bring an hours-long wait down to seconds.

**Q11 `plaza-race-q-route` (new; concept `cache`, 6.1) — correct b**
A city parks assistant sends every question to a large Claude model. Usage data shows 70% of questions are simple hours-and-location lookups. On the team's eval set, a smaller model answers those lookups exactly as accurately, but fails 20% of permit and reservation questions that the large model gets right. The team wants to cut cost without lowering answer quality on any question type. What should they do?
- a. Move every question to the smaller model, since most traffic is simple and its accuracy holds there. — Permit answers would get worse; the eval says so.
- b. Route lookups to the smaller model and permit questions to the large one, checked on the eval. — Routing by difficulty keeps quality per question type where the eval shows it holds.
- c. Keep the large model for everything but set a much lower max_tokens so every single answer costs less. — A hard cut-off truncates answers and barely touches the bill's main driver.
- d. Send permit questions through the Message Batches API so the large model's share of the bill halves. — Permit questions are asked live; a batch can take hours.

**Q12 `plaza-race-q-parallel` (new; concept `latency`, 6.2) — correct d**
A venue agent answers "Can I park, eat and see the game from section 112?" with three independent read-only tools: parking, concessions and seating, about 1.5 seconds each. Its request sets disable_parallel_tool_use: true in tool_choice, left over from an older tool that wrote shared state, so Claude calls one tool per turn. Streaming shows first words quickly, but the full answer takes 6.5 seconds against a 4-second target. Which change best meets the target?
- a. Turn on fast mode so the model writes each turn's output tokens up to 2.5 times faster. — Fast mode speeds output, but 4.5 of the 6.5 seconds are tools waiting one after another.
- b. Move the agent to a smaller, faster model so each turn and the final answer finish sooner. — Generation gets quicker, but 4.5 seconds of tool calls in sequence already miss 4 s.
- c. Lower max_tokens so the final answer is shorter and takes less time to write after the tools return. — The tool waits stay, and answers may be cut off.
- d. Remove disable_parallel_tool_use so Claude can request all three tools in one turn, then run them concurrently. — Independent read-only calls can run in parallel; return all three results in one user message.

**Q13 `plaza-race-q-checkpoint` (new; concept `latency`, 6.2) — correct c**
A permit-help assistant sends the same 60,000-token rulebook ahead of each applicant's question. Replies stream, but applicants wait 3.9 seconds (p95) for the first words against a 2-second target. Traces show almost all of that time goes into processing the prompt before any output, thinking included, begins. The usage export shows cache_read_input_tokens at zero on every request, and no cache breakpoint is set. Which change best meets the target?
- a. Set effort to low on every request so Claude spends less time thinking before it starts to write. — Lower effort trims thinking, but the traces put the delay in reading 60,000 uncached tokens.
- b. Turn on fast mode for applicant requests so the model produces its output tokens much faster. — Fast mode raises output tokens per second, not time to first token.
- c. Cache the rulebook with a breakpoint after it so repeat requests reuse it, then confirm cache reads rise. — A cached long prefix isn't processed again; the docs note better time to first token for long documents.
- d. Move the rulebook after the applicant's question so the system prompt the model reads first is shorter. — The model still processes all 60,000 tokens every time; moving it caches nothing.

Q13 is the item revision 1 lacked: one where a cache checkpoint is the right latency fix (6.2 names "cache checkpointing"), so the mission no longer teaches "caching never helps latency". Effort as a lever is taught in the rationales of Q9 and Q13 and in the latency consequences (§4.5); no item makes low effort wrong on the grounds that it harms quality.

Set `proofPerDay: 3` in `content` (`packs/plaza-race.ts:548-557`).

| Measure (script count, this section) | Rewrite | CCDV-P samples |
|---|---|---|
| Stem words | 62–82, median 68 | 77 |
| Option words | 15–18, mean 16.9; within an item the spread is at most 3 words | 20.5 |
| Correct option strictly the longest | 1 of 13 (Q7, by one word) | 2 of 3 |
| Correct option strictly the shortest | 2 of 13 (Q6, Q12) | — |

---

## 8. Implementation notes

### Files to touch

| File | Change |
|---|---|
| `components/race-desk.tsx` | Add the `talkLayout()` branch (night-watch pattern, `data-dock="talk"`), keeping the old panel under `?work=panel`. New: `raceStory: HandStory<Reading>` with `sayOf`, `evidenceOf`, `questionOf`, `answersOf`, `hints`, `rules`, `watchOf`, `practise`; `TalkScorecard` (six `PlanSetting`s from §5 in the screen order given there, every `picked: ""` on first open, no `today`, `settingOf`, the `planLine` issue wrap, samples via the same `evidenceOf` box); `TalkWeekend` (`TalkDay` with the worse-changes guess, its right band computed from the old way's month, run line with first words, headline). `useDayScene` keeps driving the room for both. |
| `lib/missions/packs/plaza-race.ts` | `fromOf` and `people.why` (§4); `variant`, `firstToken`, `mode`, `first` and `swapped` on `Reading`; judge seeds `J-209` (pairs, first 70) and new `J-212` (swapped, 88); L-502 proposal `short-cap`; nightly seeds' proposal `smaller`; `tickets()` gains the two day rules (§4, "A day never spoils itself"); `monthPlan` judge pick 2 → 4; the v3/v6 race and dates (§1.7); A/B plan paper with the 2-point rule; concept notes and consequence texts (§4); `unlockOrder` `[["early","final","suite","guest"],["judge","judge-ready","cache"],["latency","nightly"]]`, `easy: "guest"`; `proofQuestions` (§7) and `proofPerDay: 3`; `day.routeCents` `{ refresh: 2000, calibrate: 2000, layout: -6000, batch: -4000 }`, `limits.spendCents: 160000`; `day.held`/`missed`/`brief` copy (§6); `guide` copy (below); `routes` labels and hints in plain words for the old panel (stream: "Stream the reply" / "Words appear as they're written"; batch hint "Half price; most finish within an hour, all within 24"). |
| `lib/missions/plaza-race.ts` | `Settings` type, `settingsToScorecard`, `settingsOf` (inverse, null on no match), `settingOf: Record<Concept, SettingId>`, `planLine(reading, settings, route)`, `noise(sample)`; `sceneOf` gains an optional draft order for the stage-2 rail preview (`Layout.blocks` already accepts any order of the four blocks). `callGroups` stays for the old panel. |
| `lib/scene/race-room.ts` | Signature `(kit, scene, room, residents = [])`; return `focus: () => focusPoints[state?.focus]`, `zoom: 1.7`, `drivesResidents: true`; Jordan and Ana stops and gestures, the guest walking up and off, extra guests on game weekend (§3). Keep every instrument as it is. |
| `scripts/check-race.cjs` | Update for the new spend numbers; assert the sound settings hold the month, the old way fails, every single-setting change fails (name page 3 c and page 5 c in the output), `planLine` exists for every option, the guess's right band contains the old way's `stake`, and, over 200 seeded `planShift` days, no day holds an early and a final on the same race and no day shows final before early or judge-ready before judge. |
| `lib/claude/developer-professional-missions.ts:59,62`, `lib/claude/cases/developer-professional.ts:302,325` | The legacy workbench lines in §2 #14 and #19 (same facts, so they don't contradict the mission). |
| `lib/claude/orientations/batch-f.ts:40` | Add terms the new copy uses: "grading model", "solved without staff" / "resolution rate", "planned sample", "reuse mark" / "cache breakpoint", "position bias", "judge drift", "chance-corrected agreement", "Cohen's kappa", "candidate prompt release". |

**Guide copy (`pack.guide`, rewritten for layout A)**
- hand.goal: "For each plan, decide: let it go ahead, or choose better. No worse change should reach a guest."
- hand.steps: "Hear who brought it and what's about to happen." · "Read the evidence; More details has the rest." · "Answer the question. Hints are free." · "Watch the plaza show what your call did, then Continue."
- hand.talk (Jordan): (1) "The plaza's kiosks answer guests' questions with Claude. Lately every new version passes testing, my staff say answers aren't better, guests wait six seconds for a first word, and the bill doubled." → "What lands on the table?" (2) "Plans to change the kiosks: a new version of their instructions, a race between two versions, a grading model, a bill, a guest at the kiosk. Until now the table said yes to every plan." → "And I decide?" (3) "Let each plan go ahead, or choose better. The plaza shows what happens: a version ships, a race turns, the bill drops." → "Start today's plans". (No list of the seven moves: today's third line is the answer key.)
- setup.talk (Ana): (1) "For the month ahead nobody sits at the table. It runs on a scorecard: six standing policies, one page each." → "Which policies?" (2) "The release test, when the grading model decides, when a race is called, the order of every request, how answers reach the kiosk, and the overnight reports." → "And then?" (3) "We play a normal week on it. Anything that goes wrong names the policy that sent it." → "Show me the scorecard". steps: "One policy per page; nothing is picked yet." · "Play a normal week." · "If something goes wrong, change the policy it names and play again."
- bigDay.talk: as §6's opening line, then "No worse change reaches guests, staff give 26 minutes at most, and the bill stays under $1,600. Beside yours, we'll play the same month saying yes to every plan." → "Play the month".

### Shared kit

- **`HandStory.watch` as a function** (`components/missions/talk-hand.tsx`): `watch?: string | ((item: I, route: string) => string)`, resolved in `pick()` (the route is known there) and stored on `review`. Needed because the place to look differs by kind (screen, table, rail, stopwatch, kiosk). Desk-local alternative: fold it into `resultNote` as a sentence, which works but loses the separate "Watch…" line the result screen gives it. Prefer the one-line kit change; it is backward compatible.
- Nothing else. `TalkPlan` options with plain-string labels cover the block orders; `samples` are `WorkModel["item"]`; the guess uses `TalkDay`'s existing `guesses`/`guess` props with desk-computed options; `groupIssues` is wrapped desk-locally.

### Risks

- **Camera and the box.** The front instruments (stopwatch, kiosk, rail, bins, crate at z 3.35–3.95) are nearest the camera and likeliest to sit under the bottom box. Add `focus`/`zoom` and check every instrument at 1440×900 with the box open; if the kiosk or stopwatch is still covered, raise their focus points or move the camera's default target back toward the screen.
- **Saved scorecards.** A card saved from the nine-row form may have combinations no option produces (e.g. judge `wait`, judge-ready `calibrate`). `settingsOf` returns null and the learner re-enters six pages; say so in the stage-2 opener ("The scorecard has a new layout: six policies.") when `rules` existed but didn't map.
- **Spend model.** `routeCents` apply whatever the kind, so a wrong `layout` on a suite item still "saves" $60. It doesn't change any pass/fail result today (the right-call goal fails first), but don't quote per-item spend in result texts.
- **Shared labels across a pair.** The variants of the "Yes" label (larger judge, lower mark, thumbs, staff pick) appear only on the wrong kind of each pair, which is a weak tell. Acceptable: each is a real misconception the learner must reject on the evidence, and the plain "Yes" label appears on both kinds.
- **Two right "Yes" kinds share a box with wrong ones.** If the result screen shows the room before the learner reads it, the neutral plates and bar must stay neutral until the pick (already so for the judge bar; check the race plate at the line: "AT THE LINE · DAY 7 OF 7" is neutral).
- **Story consistency.** After the version renames, re-check that no right-answer text names a version the sound gate stopped (v5, v7, v9, v5.1 never race).
- **Facts that will move.** Fast mode's model list changes often (Opus 4.8's fast mode is removed November 30, 2026). The mission says "fast mode" without a model, which is safe; don't add model names.
- **Old panel.** Pack text changes also change the `?work=panel` view; that is intended.
- **New seeds shift indexes.** `J-212` is appended at index 4 and `J-209` keeps index 3, so `readingFor("judge", 0..2)` and the normal week are unchanged; the month's judge pick 4 is the only intended change. Re-check every `readingFor(kind, n)` call after the seed edits.
- **Rotation and look-alike labels.** Rotating by `variant % 3` puts a pair's shared labels in different slots on different seeds; that is intended (position is no clue), but the result screen must quote the learner's own answer text, not "option 2".

### Word-count targets

| Screen | Target | Notes |
|---|---|---|
| Stage 1 arrival (TalkIntro) | ≤ 90 | orientation text + Jordan's line + buttons |
| Stage 1 first work item (with intro) | ≤ 135 | §4 estimate 138 for the race item; cut the race line's version clause after day 1 (§4) |
| Stage 1 later work items | ≤ 110 | §4 estimate 104–118; trim the race line, then answer details |
| Stage 1 result | ≤ 90 | result text ≤ 35, rule ≤ 30, watch line, Continue |
| Day recap + exam questions | stems 62–82, options 15–18 | three items |
| Stage 2 page | ≤ 110 | Ana's line ≤ 22, question ≤ 10, three options with details, hint; page 2 is the longest (≈ 105) |
| Stage 2 run / issues | ≤ 120 | one issue per setting |
| Stage 3 before | ≤ 120 | opening line 27, six plan lines, the guess |
| Stage 3 end | ≤ 110 | headline ≤ 25, old line ≤ 25, goals, ending ≤ 35 |

No screen should scroll at 1440×900; play all three stages there and at 375×812 after the conversion.

---

## Rejected critique

- **"Remove the shortcut of never trusting the plan" is only partly adopted.** I adopted every change that removes a tell: no "The old desk's plan." detail, the neutral "Yes. Call it now", a rotated slot, and a day 1 that holds a final. I did not add more kinds where "Yes" is right. `correctRoute` is per kind, and stage 2's scorecard needs one route per kind (`scorecardRules`). A seed-level right answer, such as a cache seed where Finance's routing plan is sound, would break the scorecard model and `check-race.cjs`'s single-change proof. "Yes" stays right on 2 of 9 kinds. The adopted drift seed (`J-212`) even adds one more look-ready-but-no item, because training judge drift (5.2) matters more than balancing the yes/no ratio. A learner who says no to everything still fails `final` and `judge-ready` every day they appear, and the exam punishes over-gating the same way (D10).
- **"Use a 2-point lead, whatever the sample" for stage 2 page 3 (c) is rejected in that form.** A setting maps to one route per kind. "Switch on a 2-point lead" depends on each seed's lead, and no early seed leads by 2 points (0.5–1.4), so the option would behave like "wait" and pass the month. A wrong option would then clear the scorecard. Page 3 (c) is now "When the sample is in, after an offline re-test" (early `wait`, final `refresh`). That is a real habit, it fails on the final race, and it fits the per-kind model.
- **"Lower the spend limit" is not adopted.** Skipping the batch (+$160) or the cache fix (+$180) already fails spend against the $20 margin on its own. The brief now says plainly that spend is a secondary goal (§6).
- **Statistics, batch 50%, fast mode, model-ID pinning, cache read multipliers and prefix order**: the critic confirmed them and I re-checked them; no change needed.

---

## Conversion notes (2026-11-29, after the pilot lessons)

Built as §4–§7 say, with these changes, each made because a pilot-batch lesson applied here:

- **A tenth kind, `suite-ready` ("a version that passed the rebuilt test").** Every kind needs a case where its familiar fix is wrong. The judge and race kinds had their pair; the release test didn't, so "rebuild the test by topic" was always right. A seed-level counter-case would break the scorecard (the rejected critique above), but a kind doesn't: it is Ana's, shares the suite's box, question and hints, and its right answer is the plan (`ship`). Its versions (v8, v6, v4) are the ones that go on to race v3, so the story stays consistent. It unlocks on day three, once the habit has formed. Stage 2's first page decides both kinds (today's questions → suite `refresh`, suite-ready `ship`). In the month it replaces the Week 3 · Tue guest (v8 passes, then races in week 4), and in the normal week the second guest. The sound numbers are unchanged (23/26 min, $1,580/$1,600, 0 worse). Saying yes to every plan is now 6/30 right, 82 min, 14 worse changes and $1,800, so the guess band ("10 to 14") is unchanged. Going ahead is right on three kinds of ten.
- **Answer order is one of six orders by seed, not a rotation.** With a rotation, "skip the plan and take the next answer" was right two times in three. Label pools by seed now make the right answer the shortest, the middle or level-longest by turns. No wording appears only where it is right. A surface-cue script (speaker, position, length, "first after the plan", shortest non-plan) finds no rule over 70% on all 40 seeds or by speaker. Within one kind, the kind's own move word scores high, which is the lesson. Two length rules reach 3 of 4 on the four-seed suite and latency pools.
- **The latency box's "Other levers" line is gone from More details.** It was the rule written into the evidence. In its place is a fact ("Claude reads the request and starts writing within about 1.2 s; writing the whole reply takes the rest"). Effort and caching as levers are still taught in the miss notes, the concept note and exam Q9 and Q13.
- **Exam Q8 and Q10 moved off the plaza** (a hotel chain's review summaries and website chat, and a pharmacy's customer chat), so they transfer. Keys, lengths and rationales are unchanged in shape.
- **Stage 2's request-order page** redraws the rail in the picked order but leaves the reuse gauge alone until the week is played, so picking an option doesn't score itself.
- **Glossary:** "reuse mark", "grading model", "judge drift" and "chance-corrected agreement / Cohen's kappa" were added to `lib/glossary/claude.ts`. The orientation term list was not extended, because `check-orientation.cjs` reads only the legacy workbench text and would fail on pack-only terms.
- Stage 1 uses `RoomChoices` only for its flag, the instrument's name in the room, because the answers are not places.

## Revision 3 (2026-12-06, after two cold critiques)

- **The guest kind is now "a fix that comes with its numbers"** (stage 2 page 7, "Fixes that come with their numbers"; sound option "It goes ahead on its own numbers"). Each seed looks like a cache, overnight or latency plan, but its eval or trace already backs it (routing named topics to a smaller model with the cache already working; moving an already-batched report to a smaller model that matched on the eval; a reuse mark after a 70,000-token rulebook when replies already stream). Going ahead is right on four kinds of ten, and look-alike lines are shared, so the line alone no longer tells going ahead from holding. Counter-seeds inside kinds: C-405 (routing with no eval: rebuild the order), L-505 (a reuse mark when the first token is already fast: stream), J-215 (agreement over the level but measured with length lean), AB-331 (a full week short of its planned size) and AB-341 (planned size reached Monday to Friday). R-118/R-120/R-122 widen the suite pools.
- **Boxes show facts, not diagnosis**: "Every recent version: about 99%", "Each request: a guest's live question, with the 12,000-token venue guide", the trace's first-token and finish times, how the kiosk draws. Usage exports use real field names (`cache_creation_input_tokens`, `cache_read_input_tokens`).
- **"This month's questions" everywhere** (box, option, rule, hint); the rebuilt test lists past misses.
- **Race readouts settle where the race was run out** (`after`), the screen's flag reads "3,800 / OF 6,000" until then, and a full week short of its size stays "RACE ON".
- **Scorecard pages open blank on every visit** unless game weekend sent you back to one.
- **Stage 1 shows staff follow-up minutes** beside misses. Practice picks cover every unlocked objective. Seventeen exam items (judge-ready, novelty, planned metric, a choose-two latency item; prefix and TTFT rewritten).
- Surface-cue script (scratch, leave-one-out over 48 seeds): speaker 40% route / 67% ship-or-not (the all-no baseline), the person's line 46%, answer labels 58%, box field names 75% (they are the evidence).
- Room: the big-screen look-at point is 0.2 higher so the header clears the place label; the kiosk guest stays while the stopwatch is in focus; the blank kiosk shows the plan's own seconds.

## Shared edits

- `lib/claude/developer-professional-missions.ts:59` ("Its verdicts are close to chance." → "58% is barely better than flipping a coin (50%).") and `:62` (the effort line, "Answers may get worse while nothing appears sooner." → "Lower effort can quicken replies, but nothing shows until the reply ends."); `lib/claude/cases/developer-professional.ts:302` (same coin-flip wording) and `:325` (drop "Effort is the main latency lever" as a misconception; it isn't one). See §2 #14 and #19. These are not this mission's files.
- `research/mission-map.md`: rollout-status row for plaza-race (all three stages done, hints done, exam items rewritten; not checked in the browser).
- `scripts/check-orientation.cjs` could also read a pack mission's own copy, so pack-only terms ("grading model", "reuse mark", "planned sample") can join the `village-quality-desk` term audit in `lib/claude/orientations/batch-f.ts`.
- Browser play-through (2026-12-05) found these in `components/missions/*`, which this mission can't edit:
  - The conversation box's 574px cap: an opened stage-2 example runs 32–51px past it at 1440x900.
  - At phone size, stage-2 pages 2, 3, 5 and 6 scroll inside the box by 26–63px.
  - The kit footer and skill line add about 20–25 words to every stage-1 count.
  - With both hints open, the box covers the big screen's bottom row.
  - `goalLabels` prints "$1600.00". The desk now reformats it to "$1,600" locally; the kit could do that for every desk.
- Revision 3 (2026-12-06), not editable here:
  - `lib/shifts/engine.ts` `proofFor`: an answered-but-missed item outranks unanswered off-day items, so the day's exam questions don't always follow the miss. Here more items per concept work around it.
  - TalkHand on a phone: "More details" renders below the three choices; it belongs above them.
  - The "Talk to Jordan" tag stays visible while a kiosk outcome plays in front of it.
  - Stage 2's camera takes about 2 s to move between pages; a faster move would match the page change.
  - The briefing repeats "Where you are" in its first two lines.
  - The room is labelled "Quality and cost desk" in `lib/claude/cases/developer-professional.ts`, while the desk header says "Plaza assistant review table": one name would do.
  - Game weekend's "Staff follow-up 23 of 26 min" counts minutes on a month with every call right; the kit's base handling minutes read as follow-up.
